import { Router, Request, Response } from 'express';
import { PlanRequest, Neighborhood, Vibe, WalkingBudget } from '../types';
import { generatePlan } from '../services/planner.service';
import { getPlaces, savePlan } from '../services/firebase.service';
import { fetchWeather } from '../services/weather.service';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.middleware';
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

export default router;
