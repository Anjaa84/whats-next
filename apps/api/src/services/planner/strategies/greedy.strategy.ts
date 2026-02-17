import { Vibe, WeatherSnapshot } from '../../../types';
import { PlannerStrategy, ScoredCandidate, Constraints, WalkTimeFn, Solution, FOOD_CATEGORIES, CULTURAL_CATEGORIES } from '../types';
import { validateSolution } from '../constraints';
import { scoreCombination } from '../scoring';
import { buildTimeline } from '../timeline';

/**
 * Greedy strategy: fast baseline that picks best-scoring candidates
 * while trying to satisfy constraints. Used as fallback when exhaustive
 * finds no feasible solution.
 */
export class GreedyStrategy implements PlannerStrategy {
  name = 'greedy';

  solve(
    candidates: ScoredCandidate[],
    constraints: Constraints,
    walkTimeFn: WalkTimeFn,
    _vibe: Vibe,
    _weather: WeatherSnapshot,
  ): Solution[] {
    const sorted = [...candidates].sort((a, b) => b.baseScore - a.baseScore);
    const selected: ScoredCandidate[] = [];
    const usedIds = new Set<string>();
    let hasFood = false;
    let hasCultural = false;

    // First pass: ensure category mix
    for (const candidate of sorted) {
      if (selected.length >= 2 && hasFood && hasCultural) break;
      const cat = candidate.place.category;

      if (!hasFood && (FOOD_CATEGORIES as readonly string[]).includes(cat)) {
        selected.push(candidate);
        usedIds.add(candidate.place.id);
        hasFood = true;
      } else if (!hasCultural && (CULTURAL_CATEGORIES as readonly string[]).includes(cat)) {
        selected.push(candidate);
        usedIds.add(candidate.place.id);
        hasCultural = true;
      }
    }

    // Fill remaining by score
    for (const candidate of sorted) {
      if (selected.length >= constraints.maxStops) break;
      if (usedIds.has(candidate.place.id)) continue;

      const tentativeActivity = selected.reduce((s, c) => s + c.place.typicalDurationMin, 0)
        + candidate.place.typicalDurationMin;
      if (tentativeActivity > constraints.maxTotalMin) continue;

      selected.push(candidate);
      usedIds.add(candidate.place.id);
    }

    // Ensure minimum stops
    if (selected.length < constraints.minStops) {
      for (const candidate of sorted) {
        if (selected.length >= constraints.minStops) break;
        if (usedIds.has(candidate.place.id)) continue;
        selected.push(candidate);
        usedIds.add(candidate.place.id);
      }
    }

    if (selected.length < constraints.minStops) return [];

    const places = selected.map(c => c.place);
    const { stops, totalWalkMin, totalActivityMin } = buildTimeline(
      places, constraints.startTimeMin, walkTimeFn,
    );

    const solution: Solution = {
      stops,
      totalWalkMin,
      totalActivityMin,
      totalMin: totalWalkMin + totalActivityMin,
      score: scoreCombination(selected),
      feasible: validateSolution(
        { stops, totalWalkMin, totalActivityMin, totalMin: totalWalkMin + totalActivityMin, score: 0, feasible: true },
        constraints,
      ),
    };

    return [solution];
  }
}
