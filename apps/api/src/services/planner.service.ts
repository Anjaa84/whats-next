import {
  Place, PlanRequest, PlanResponse,
  WeatherSnapshot, ReplanRequest, ItineraryStop, WalkingBudget,
} from '../types';
import { v4Fallback as generateId } from '../utils/id';
import {
  timeToMinutes as _timeToMinutes,
  minutesToTime as _minutesToTime,
  haversineDistance as _haversineDistance,
  isOpenAt as _isOpenAt,
  seededRandom,
  defaultWalkTimeFn,
  Constraints,
  scoreCandidates,
  scoreCombination,
  ExhaustiveStrategy,
  GreedyStrategy,
  generateWhyNow,
  generateSummary,
  calculateConfidence,
  buildTimeline,
} from './planner/index';

export function generatePlan(
  allPlaces: Place[],
  request: PlanRequest,
  weather: WeatherSnapshot,
  randomSeed?: number,
): PlanResponse {
  const { neighborhood, vibe, walkingBudget, startTime } = request;

  // 1. Filter by neighborhood
  let candidates = allPlaces.filter(p => p.neighborhood === neighborhood);

  // 2. Filter by open at start time
  const startMinutes = _timeToMinutes(startTime);
  const dayOfWeek = new Date().getDay();
  candidates = candidates.filter(p => _isOpenAt(p, startMinutes, dayOfWeek));

  // 2b. Exclude visited places
  if (request.excludePlaceIds?.length) {
    candidates = candidates.filter(p => !request.excludePlaceIds!.includes(p.id));
  }

  // 3. Apply weather rules
  if (weather.isRainy || weather.isWindy) {
    candidates = candidates.map(p => ({
      ...p,
      popularityHint: p.indoorOutdoor === 'outdoor'
        ? Math.max(1, p.popularityHint - 4)
        : p.indoorOutdoor === 'indoor'
          ? p.popularityHint + 2
          : p.popularityHint,
    }));
  }

  if (candidates.length === 0) {
    return emptyPlan(request, weather);
  }

  // 4. Score candidates with randomization
  const rng = seededRandom(randomSeed ?? Date.now());
  const scored = scoreCandidates(candidates, vibe, weather, rng);

  // 5. Build constraints
  const constraints: Constraints = {
    maxTotalMin: 130,
    walkingBudget,
    minStops: 3,
    maxStops: 5,
    requireFood: true,
    requireCultural: true,
    startTimeMin: startMinutes,
    dayOfWeek,
  };

  // 6. Try exhaustive strategy first, fall back to greedy
  const exhaustive = new ExhaustiveStrategy();
  let solutions = exhaustive.solve(scored, constraints, defaultWalkTimeFn, vibe, weather);

  if (solutions.length === 0) {
    const greedy = new GreedyStrategy();
    solutions = greedy.solve(scored, constraints, defaultWalkTimeFn, vibe, weather);
  }

  if (solutions.length === 0) {
    return emptyPlan(request, weather);
  }

  const best = solutions[0];

  // 7. Generate "why now" explanations
  const stopsWithReasons = best.stops.map(s => ({
    ...s,
    whyNow: generateWhyNow(s.place, weather, vibe, startTime),
  }));

  // 8. Calculate theoretical max score for confidence
  const allScored = [...scored].sort((a, b) => b.baseScore - a.baseScore);
  const topN = allScored.slice(0, constraints.maxStops);
  const theoreticalMax = scoreCombination(topN);

  const confidenceScore = calculateConfidence(
    stopsWithReasons,
    best.totalWalkMin,
    best.totalActivityMin,
    constraints,
    best.score,
    theoreticalMax,
  );

  return {
    id: generateId(),
    createdAt: new Date().toISOString(),
    inputs: request,
    weatherSnapshot: weather,
    stops: stopsWithReasons,
    totalWalkMin: best.totalWalkMin,
    totalActivityMin: best.totalActivityMin,
    confidenceScore,
    summary: generateSummary(stopsWithReasons, weather, neighborhood, vibe),
  };
}

export function generateReplan(
  allPlaces: Place[],
  replanRequest: ReplanRequest,
  originalStops: ItineraryStop[],
  weather: WeatherSnapshot,
  visitedPlaceIds: string[] = [],
  randomSeed?: number,
): PlanResponse {
  const { neighborhood, vibe, walkingBudget, startTime, currentStopIndex, visitedStopIndices } = replanRequest;

  // Current stop is where the user is — use its location as start
  const currentStop = originalStops[currentStopIndex];
  const startLocation = { lat: currentStop.place.lat, lng: currentStop.place.lng };

  // Calculate remaining time: 130 - time already elapsed
  const originalStartMin = _timeToMinutes(originalStops[0].arriveTime);
  const currentMin = _timeToMinutes(startTime);
  const elapsed = currentMin - originalStartMin;
  const remainingTime = Math.max(30, 130 - elapsed); // at least 30 min for a meaningful plan

  // Calculate remaining walk budget: subtract walk time already used
  let walkUsed = 0;
  for (let i = 0; i < currentStopIndex; i++) {
    walkUsed += originalStops[i].walkToNextMin ?? 0;
  }
  const remainingWalk = Math.max(5, walkingBudget - walkUsed);

  // Collect IDs to exclude: visited stops from original plan + user's visit history
  const excludeIds = new Set<string>(visitedPlaceIds);
  for (const idx of visitedStopIndices) {
    excludeIds.add(originalStops[idx].place.id);
  }
  // Also exclude the current stop (user is already there/done)
  excludeIds.add(currentStop.place.id);

  // Build a PlanRequest with adjusted params
  const adjustedRequest: PlanRequest = {
    neighborhood,
    vibe,
    walkingBudget: remainingWalk as WalkingBudget,
    startTime,
    excludePlaceIds: Array.from(excludeIds),
  };

  // Filter candidates
  let candidates = allPlaces.filter(p => p.neighborhood === neighborhood);
  const startMinutes = _timeToMinutes(startTime);
  const dayOfWeek = new Date().getDay();
  candidates = candidates.filter(p => _isOpenAt(p, startMinutes, dayOfWeek));
  candidates = candidates.filter(p => !excludeIds.has(p.id));

  if (weather.isRainy || weather.isWindy) {
    candidates = candidates.map(p => ({
      ...p,
      popularityHint: p.indoorOutdoor === 'outdoor'
        ? Math.max(1, p.popularityHint - 4)
        : p.indoorOutdoor === 'indoor'
          ? p.popularityHint + 2
          : p.popularityHint,
    }));
  }

  if (candidates.length === 0) {
    return emptyPlan(adjustedRequest, weather);
  }

  const rng = seededRandom(randomSeed ?? Date.now());
  const scored = scoreCandidates(candidates, vibe, weather, rng);

  const constraints: Constraints = {
    maxTotalMin: remainingTime,
    walkingBudget: remainingWalk as WalkingBudget,
    minStops: 2, // relaxed for re-plan
    maxStops: 5,
    requireFood: true,
    requireCultural: false, // relaxed for re-plan
    startTimeMin: startMinutes,
    dayOfWeek,
    startLocation,
  };

  const exhaustive = new ExhaustiveStrategy();
  let solutions = exhaustive.solve(scored, constraints, defaultWalkTimeFn, vibe, weather);

  if (solutions.length === 0) {
    const greedy = new GreedyStrategy();
    solutions = greedy.solve(scored, constraints, defaultWalkTimeFn, vibe, weather);
  }

  if (solutions.length === 0) {
    return emptyPlan(adjustedRequest, weather);
  }

  const best = solutions[0];

  // Rebuild timeline with startLocation so first stop includes walk from current position
  const bestPlaces = best.stops.map(s => s.place);
  const timeline = buildTimeline(bestPlaces, startMinutes, defaultWalkTimeFn, startLocation);

  const stopsWithReasons = timeline.stops.map(s => ({
    ...s,
    whyNow: generateWhyNow(s.place, weather, vibe, startTime),
  }));

  const allScored = [...scored].sort((a, b) => b.baseScore - a.baseScore);
  const topN = allScored.slice(0, constraints.maxStops);
  const theoreticalMax = scoreCombination(topN);

  const confidenceScore = calculateConfidence(
    stopsWithReasons,
    timeline.totalWalkMin,
    timeline.totalActivityMin,
    constraints,
    best.score,
    theoreticalMax,
  );

  return {
    id: generateId(),
    createdAt: new Date().toISOString(),
    inputs: adjustedRequest,
    weatherSnapshot: weather,
    stops: stopsWithReasons,
    totalWalkMin: timeline.totalWalkMin,
    totalActivityMin: timeline.totalActivityMin,
    confidenceScore,
    summary: generateSummary(stopsWithReasons, weather, neighborhood, vibe),
  };
}

function emptyPlan(request: PlanRequest, weather: WeatherSnapshot): PlanResponse {
  return {
    id: generateId(),
    createdAt: new Date().toISOString(),
    inputs: request,
    weatherSnapshot: weather,
    stops: [],
    totalWalkMin: 0,
    totalActivityMin: 0,
    confidenceScore: 0,
    summary: `We couldn't find enough open places in ${request.neighborhood} right now. Try a different neighborhood or time.`,
  };
}

// Re-export utilities for backward compatibility (used by tests and other modules)
export const timeToMinutes = _timeToMinutes;
export const minutesToTime = _minutesToTime;
export const haversineDistance = _haversineDistance;
export const isOpenAt = _isOpenAt;
