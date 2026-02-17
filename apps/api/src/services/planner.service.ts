import {
  Place, PlanRequest, PlanResponse,
  WeatherSnapshot,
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
