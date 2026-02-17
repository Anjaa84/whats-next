import { Place } from '../../types';
import { Constraints, FOOD_CATEGORIES, CULTURAL_CATEGORIES, Solution } from './types';
import { isOpenForDuration } from './walk-time';

/** Validates whether a solution satisfies all hard constraints */
export function validateSolution(solution: Solution, constraints: Constraints): boolean {
  // 1. Stop count bounds
  if (solution.stops.length < constraints.minStops) return false;
  if (solution.stops.length > constraints.maxStops) return false;

  // 2. Total time cap
  if (solution.totalMin > constraints.maxTotalMin) return false;

  // 3. Walking budget
  if (solution.totalWalkMin > constraints.walkingBudget) return false;

  // 4. Category mix
  if (constraints.requireFood && !hasFoodStop(solution.stops.map(s => s.place))) return false;
  if (constraints.requireCultural && !hasCulturalStop(solution.stops.map(s => s.place))) return false;

  // 5. Opening hours — each stop must be open for its full visit
  for (const stop of solution.stops) {
    const arrivalMin = timeStringToMinutes(stop.arriveTime);
    const departureMin = timeStringToMinutes(stop.departTime);
    if (!isOpenForDuration(stop.place, arrivalMin, departureMin, constraints.dayOfWeek)) {
      return false;
    }
  }

  return true;
}

/** Quick pre-check: does a set of places meet the category mix requirement? */
export function hasCategoryMix(places: Place[]): boolean {
  return hasFoodStop(places) && hasCulturalStop(places);
}

export function hasFoodStop(places: Place[]): boolean {
  return places.some(p => (FOOD_CATEGORIES as readonly string[]).includes(p.category));
}

export function hasCulturalStop(places: Place[]): boolean {
  return places.some(p => (CULTURAL_CATEGORIES as readonly string[]).includes(p.category));
}

/** Quick pre-check: can a combo's activity time alone fit in the budget? */
export function activityTimeFits(places: Place[], maxTotalMin: number): boolean {
  const totalActivity = places.reduce((sum, p) => sum + p.typicalDurationMin, 0);
  return totalActivity <= maxTotalMin;
}

function timeStringToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}
