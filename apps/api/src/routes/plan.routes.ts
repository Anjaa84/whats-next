import { Router, Request, Response } from 'express';
import { PlanRequest, ReplanRequest, Neighborhood, Vibe, WalkingBudget } from '../types';
import { generatePlan, generateReplan } from '../services/planner.service';
import { getPlaces, savePlan, addVisitedPlace, getVisitedPlaceIds, getVisitedPlaces, removeVisitedPlace } from '../services/firebase.service';
import { fetchWeather } from '../services/weather.service';
import { AuthenticatedRequest, requireAuth, optionalAuth } from '../middleware/auth.middleware';
import { COPENHAGEN_PLACES } from '../data/places';

const router = Router();

const VALID_NEIGHBORHOODS: Neighborhood[] = [
  'Copenhagen Center', 'Nørrebro', 'Vesterbro', 'Østerbro', 'Frederiksberg',
];
const VALID_VIBES: Vibe[] = ['Relaxed', 'Explore', 'Food-first'];
const VALID_WALKING_BUDGETS: WalkingBudget[] = [15, 30, 45];

router.post('/plan', async (req: Request, res: Response) => {
  try {
    const { neighborhood, vibe, walkingBudget, startTime } = req.body as PlanRequest;

    // Validate inputs
    if (!VALID_NEIGHBORHOODS.includes(neighborhood)) {
      res.status(400).json({ error: `Invalid neighborhood. Valid: ${VALID_NEIGHBORHOODS.join(', ')}` });
      return;
    }
    if (!VALID_VIBES.includes(vibe)) {
      res.status(400).json({ error: `Invalid vibe. Valid: ${VALID_VIBES.join(', ')}` });
      return;
    }
    if (!VALID_WALKING_BUDGETS.includes(walkingBudget)) {
      res.status(400).json({ error: `Invalid walkingBudget. Valid: ${VALID_WALKING_BUDGETS.join(', ')}` });
      return;
    }
    if (!startTime || !/^\d{2}:\d{2}$/.test(startTime)) {
      res.status(400).json({ error: 'Invalid startTime. Use HH:mm format.' });
      return;
    }

    // Fetch places from Firestore, fallback to local data
    let places;
    try {
      places = await getPlaces();
      if (places.length === 0) throw new Error('No places in Firestore');
    } catch {
      console.warn('Firestore unavailable, using local places data');
      places = COPENHAGEN_PLACES.map((p, i) => ({ ...p, id: `local-${i}` }));
    }

    const weather = await fetchWeather();
    const plan = generatePlan(places, req.body as PlanRequest, weather);

    res.json(plan);
  } catch (error) {
    console.error('Plan generation error:', error);
    res.status(500).json({ error: 'Failed to generate plan' });
  }
});

router.post('/plan/save', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req;
    if (!uid) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const planData = req.body;
    const savedPlan = {
      ...planData,
      userId: uid,
      createdAt: new Date().toISOString(),
    };

    const planId = await savePlan(savedPlan);
    res.json({ id: planId, message: 'Plan saved successfully' });
  } catch (error) {
    console.error('Plan save error:', error);
    res.status(500).json({ error: 'Failed to save plan' });
  }
});

// --- Visited places endpoints ---

router.get('/plan/visited', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req;
    if (!uid) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const places = await getVisitedPlaces(uid);
    res.json({ places });
  } catch (error) {
    console.error('Get visited places error:', error);
    res.status(500).json({ error: 'Failed to get visited places' });
  }
});

router.post('/plan/visited', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req;
    if (!uid) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const { placeId, placeName, category } = req.body;
    if (!placeId || !placeName || !category) {
      res.status(400).json({ error: 'placeId, placeName, and category are required' });
      return;
    }
    await addVisitedPlace(uid, {
      placeId,
      placeName,
      category,
      visitedAt: new Date().toISOString(),
    });
    res.json({ message: 'Place marked as visited' });
  } catch (error) {
    console.error('Add visited place error:', error);
    res.status(500).json({ error: 'Failed to mark place as visited' });
  }
});

router.delete('/plan/visited/:placeId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req;
    if (!uid) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const { placeId } = req.params;
    await removeVisitedPlace(uid, placeId as string);
    res.json({ message: 'Place removed from visited history' });
  } catch (error) {
    console.error('Remove visited place error:', error);
    res.status(500).json({ error: 'Failed to remove visited place' });
  }
});

// --- Re-plan endpoint ---

router.post('/plan/replan', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { originalPlanId, currentStopIndex, visitedStopIndices, neighborhood, vibe, walkingBudget, startTime, originalStops } =
      req.body as ReplanRequest & { originalStops: any[] };

    // Validate inputs
    if (!VALID_NEIGHBORHOODS.includes(neighborhood)) {
      res.status(400).json({ error: `Invalid neighborhood. Valid: ${VALID_NEIGHBORHOODS.join(', ')}` });
      return;
    }
    if (!VALID_VIBES.includes(vibe)) {
      res.status(400).json({ error: `Invalid vibe. Valid: ${VALID_VIBES.join(', ')}` });
      return;
    }
    if (!startTime || !/^\d{2}:\d{2}$/.test(startTime)) {
      res.status(400).json({ error: 'Invalid startTime. Use HH:mm format.' });
      return;
    }
    if (!originalStops || !Array.isArray(originalStops) || originalStops.length === 0) {
      res.status(400).json({ error: 'originalStops array is required' });
      return;
    }
    if (typeof currentStopIndex !== 'number' || currentStopIndex < 0 || currentStopIndex >= originalStops.length) {
      res.status(400).json({ error: 'Invalid currentStopIndex' });
      return;
    }

    let places;
    try {
      places = await getPlaces();
      if (places.length === 0) throw new Error('No places in Firestore');
    } catch {
      console.warn('Firestore unavailable, using local places data');
      places = COPENHAGEN_PLACES.map((p, i) => ({ ...p, id: `local-${i}` }));
    }

    const weather = await fetchWeather();

    // Get visited place IDs if user is authenticated
    let visitedPlaceIds: string[] = [];
    if (req.uid) {
      try {
        visitedPlaceIds = await getVisitedPlaceIds(req.uid);
      } catch {
        // Non-fatal: proceed without visit history
      }
    }

    const plan = generateReplan(
      places,
      { originalPlanId, currentStopIndex, visitedStopIndices: visitedStopIndices || [], neighborhood, vibe, walkingBudget, startTime },
      originalStops,
      weather,
      visitedPlaceIds,
    );

    res.json(plan);
  } catch (error) {
    console.error('Replan error:', error);
    res.status(500).json({ error: 'Failed to generate re-plan' });
  }
});

export default router;
