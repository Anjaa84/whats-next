import { ItineraryStop } from '../../types';
import { Constraints } from './types';

/**
 * 4-axis confidence decomposition:
 * - Constraint satisfaction (0-0.4)
 * - Quality vs theoretical max (0-0.3)
 * - Time budget utilization (0-0.15)
 * - Walk efficiency ratio (0-0.15)
 */
export function calculateConfidence(
  stops: ItineraryStop[],
  totalWalkMin: number,
  totalActivityMin: number,
  constraints: Constraints,
  solutionScore: number,
  theoreticalMaxScore: number,
): number {
  if (stops.length === 0) return 0;

  // 1. Constraint satisfaction (0-0.4)
  let constraintAxis = 0.4;
  if (stops.length < constraints.minStops) constraintAxis -= 0.15;
  if (totalWalkMin > constraints.walkingBudget) constraintAxis -= 0.15;
  const totalMin = totalWalkMin + totalActivityMin;
  if (totalMin > constraints.maxTotalMin) constraintAxis -= 0.1;
  constraintAxis = Math.max(0, constraintAxis);

  // 2. Quality vs theoretical max (0-0.3)
  let qualityAxis = 0;
  if (theoreticalMaxScore > 0) {
    qualityAxis = (solutionScore / theoreticalMaxScore) * 0.3;
  }
  qualityAxis = Math.min(0.3, Math.max(0, qualityAxis));

  // 3. Time budget utilization (0-0.15)
  // Ideal: use 70-100% of the 120min activity target
  const activityTarget = 120;
  const utilization = totalActivityMin / activityTarget;
  let timeAxis: number;
  if (utilization >= 0.7 && utilization <= 1.1) {
    timeAxis = 0.15; // sweet spot
  } else if (utilization < 0.7) {
    timeAxis = utilization * 0.15 / 0.7;
  } else {
    // Over 110% — slight penalty
    timeAxis = Math.max(0, 0.15 - (utilization - 1.1) * 0.15);
  }

  // 4. Walk efficiency (0-0.15)
  // Lower walk time relative to budget = more efficient
  let walkAxis = 0.15;
  if (constraints.walkingBudget > 0) {
    const walkRatio = totalWalkMin / constraints.walkingBudget;
    if (walkRatio > 1) {
      walkAxis = 0; // over budget
    } else if (walkRatio > 0.8) {
      walkAxis = 0.15 * (1 - (walkRatio - 0.8) / 0.2 * 0.5); // slight penalty near limit
    }
  }

  const total = constraintAxis + qualityAxis + timeAxis + walkAxis;
  return Math.max(0.1, Math.min(1.0, parseFloat(total.toFixed(2))));
}
