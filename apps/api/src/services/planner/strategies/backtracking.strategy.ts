import { Vibe, WeatherSnapshot, Place } from '../../../types';
import { PlannerStrategy, ScoredCandidate, Constraints, WalkTimeFn, Solution, FOOD_CATEGORIES, CULTURAL_CATEGORIES } from '../types';
import { validateSolution } from '../constraints';
import { scoreCombination } from '../scoring';
import { twoOptOptimize } from '../route-optimizer';
import { buildTimeline } from '../timeline';

/**
 * Backtracking strategy: depth-first search with pruning.
 * For future use with larger candidate sets where exhaustive would be too slow.
 * Prunes branches that can't satisfy constraints early.
 */
export class BacktrackingStrategy implements PlannerStrategy {
  name = 'backtracking';

  solve(
    candidates: ScoredCandidate[],
    constraints: Constraints,
    walkTimeFn: WalkTimeFn,
    _vibe: Vibe,
    _weather: WeatherSnapshot,
  ): Solution[] {
    const solutions: Solution[] = [];
    const sorted = [...candidates].sort((a, b) => b.baseScore - a.baseScore);

    this.search(sorted, [], 0, constraints, walkTimeFn, solutions);

    solutions.sort((a, b) => b.score - a.score);
    return solutions;
  }

  private search(
    candidates: ScoredCandidate[],
    current: ScoredCandidate[],
    startIdx: number,
    constraints: Constraints,
    walkTimeFn: WalkTimeFn,
    solutions: Solution[],
  ): void {
    // If we have enough stops, try to build a solution
    if (current.length >= constraints.minStops) {
      this.trySolution(current, constraints, walkTimeFn, solutions);
    }

    // If at max stops, stop
    if (current.length >= constraints.maxStops) return;

    for (let i = startIdx; i < candidates.length; i++) {
      const candidate = candidates[i];
      const next = [...current, candidate];

      // Prune: activity time already exceeds budget
      const activityTime = next.reduce((s, c) => s + c.place.typicalDurationMin, 0);
      if (activityTime > constraints.maxTotalMin) continue;

      // Prune: can't possibly satisfy category mix
      const remaining = candidates.length - i - 1;
      const spotsLeft = constraints.maxStops - next.length;
      if (next.length + remaining < constraints.minStops) continue;

      if (next.length === constraints.maxStops) {
        // At max: must have category mix now
        const places = next.map(c => c.place);
        if (!this.hasCategoryMix(places)) continue;
      }

      this.search(candidates, next, i + 1, constraints, walkTimeFn, solutions);
    }
  }

  private trySolution(
    combo: ScoredCandidate[],
    constraints: Constraints,
    walkTimeFn: WalkTimeFn,
    solutions: Solution[],
  ): void {
    const places = combo.map(c => c.place);
    if (!this.hasCategoryMix(places)) return;

    const optimizedPlaces = twoOptOptimize(places, walkTimeFn);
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

    if (validateSolution(solution, constraints)) {
      solutions.push(solution);
    }
  }

  private hasCategoryMix(places: Place[]): boolean {
    const hasFood = places.some(p => (FOOD_CATEGORIES as readonly string[]).includes(p.category));
    const hasCultural = places.some(p => (CULTURAL_CATEGORIES as readonly string[]).includes(p.category));
    return hasFood && hasCultural;
  }
}
