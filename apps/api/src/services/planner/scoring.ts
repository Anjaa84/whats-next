import { Place, Vibe, WeatherSnapshot } from '../../types';
import { ScoredCandidate, FOOD_CATEGORIES, CULTURAL_CATEGORIES } from './types';

/** Compute base score for a single place (used during candidate selection) */
export function computeBaseScore(place: Place, vibe: Vibe, weather: WeatherSnapshot): number {
  let score = place.popularityHint;

  switch (vibe) {
    case 'Relaxed':
      if (['cafe', 'bakery', 'park'].includes(place.category)) score += 3;
      if (place.tags.includes('cozy') || place.tags.includes('quiet')) score += 2;
      break;
    case 'Explore':
      if (['museum', 'viewpoint', 'gallery', 'canal-walk'].includes(place.category)) score += 3;
      if (place.tags.includes('historic') || place.tags.includes('unique')) score += 2;
      break;
    case 'Food-first':
      if (['cafe', 'bakery', 'restaurant', 'bar'].includes(place.category)) score += 4;
      if (place.tags.includes('gourmet') || place.tags.includes('local')) score += 2;
      break;
  }

  if (weather.isRainy && place.indoorOutdoor === 'indoor') score += 2;
  if (!weather.isRainy && !weather.isWindy && place.indoorOutdoor === 'outdoor') score += 1;

  return score;
}

/**
 * Score a combination of places with diminishing returns for same-category repeats.
 * 2nd of same category: 0.5x, 3rd: 0.25x, etc.
 * Variety bonus: +2 per unique category beyond the first.
 */
export function scoreCombination(candidates: ScoredCandidate[]): number {
  const categoryCounts = new Map<string, number>();
  let totalScore = 0;

  for (const { place, baseScore } of candidates) {
    const count = categoryCounts.get(place.category) ?? 0;
    const multiplier = Math.pow(0.5, count); // 1x, 0.5x, 0.25x ...
    totalScore += baseScore * multiplier;
    categoryCounts.set(place.category, count + 1);
  }

  // Variety bonus: +2 per unique category beyond the first
  const uniqueCategories = categoryCounts.size;
  if (uniqueCategories > 1) {
    totalScore += (uniqueCategories - 1) * 2;
  }

  return totalScore;
}

/** Score candidates with randomization for variety */
export function scoreCandidates(
  places: Place[],
  vibe: Vibe,
  weather: WeatherSnapshot,
  rng: () => number,
): ScoredCandidate[] {
  return places.map(place => ({
    place,
    baseScore: computeBaseScore(place, vibe, weather) + rng() * 2,
  }));
}
