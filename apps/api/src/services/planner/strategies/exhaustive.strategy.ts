import { Vibe, WeatherSnapshot } from '../../../types';
import { PlannerStrategy, ScoredCandidate, Constraints, WalkTimeFn, Solution } from '../types';
import { hasCategoryMix, activityTimeFits, validateSolution } from '../constraints';
import { scoreCombination } from '../scoring';
import { twoOptOptimize } from '../route-optimizer';
import { buildTimeline } from '../timeline';

/**
 * Exhaustive strategy: enumerate all combinations of 3-5 stops from candidates.
 * For 7 candidates: C(7,3)+C(7,4)+C(7,5) = 35+35+21 = 91 combos — trivial to enumerate.
 */
export class ExhaustiveStrategy implements PlannerStrategy {
  name = 'exhaustive';

  solve(
    candidates: ScoredCandidate[],
    constraints: Constraints,
    walkTimeFn: WalkTimeFn,
    _vibe: Vibe,
    _weather: WeatherSnapshot,
  ): Solution[] {
    const solutions: Solution[] = [];

    for (let k = constraints.minStops; k <= Math.min(constraints.maxStops, candidates.length); k++) {
      for (const combo of combinations(candidates, k)) {
        const places = combo.map(c => c.place);

        // Quick pre-checks before expensive route optimization
        if (!hasCategoryMix(places)) continue;
        if (!activityTimeFits(places, constraints.maxTotalMin)) continue;

        // Route optimize
        const optimizedPlaces = twoOptOptimize(places, walkTimeFn);

        // Build timeline with actual arrival times
        const { stops, totalWalkMin, totalActivityMin } = buildTimeline(
          optimizedPlaces, constraints.startTimeMin, walkTimeFn,
        );

        const totalMin = totalWalkMin + totalActivityMin;

        const solution: Solution = {
          stops,
          totalWalkMin,
          totalActivityMin,
          totalMin,
          score: scoreCombination(combo),
          feasible: true,
        };

        // Validate all hard constraints
        if (!validateSolution(solution, constraints)) {
          solution.feasible = false;
          continue;
        }

        solutions.push(solution);
      }
    }

    // Sort by score descending
    solutions.sort((a, b) => b.score - a.score);
    return solutions;
  }
}

/** Generate all combinations of k items from an array */
function* combinations<T>(arr: T[], k: number): Generator<T[]> {
  if (k === 0) {
    yield [];
    return;
  }
  if (k > arr.length) return;

  for (let i = 0; i <= arr.length - k; i++) {
    for (const rest of combinations(arr.slice(i + 1), k - 1)) {
      yield [arr[i], ...rest];
    }
  }
}
