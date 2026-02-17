import { computeBaseScore, scoreCombination } from '../../services/planner/scoring';
import { ScoredCandidate } from '../../services/planner/types';
import { Place, WeatherSnapshot } from '../../types';

const makeMockPlace = (overrides: Partial<Place> = {}): Place => ({
  id: 'test-1',
  name: 'Test Cafe',
  neighborhood: 'Copenhagen Center',
  lat: 55.6789,
  lng: 12.5790,
  category: 'cafe',
  indoorOutdoor: 'indoor',
  typicalDurationMin: 30,
  openingHours: { open: '08:00', close: '22:00', days: [0, 1, 2, 3, 4, 5, 6] },
  tags: [],
  priceLevel: 2,
  popularityHint: 5,
  description: 'Test',
  ...overrides,
});

const clearWeather: WeatherSnapshot = {
  temp: 15, feelsLike: 13, description: 'sunny', icon: '01d',
  windSpeed: 3, isRainy: false, isWindy: false, humidity: 50,
  fetchedAt: new Date().toISOString(),
};

const rainyWeather: WeatherSnapshot = { ...clearWeather, isRainy: true, description: 'rain' };

describe('computeBaseScore', () => {
  test('Explore vibe boosts museums', () => {
    const museum = makeMockPlace({ category: 'museum' });
    const cafe = makeMockPlace({ category: 'cafe' });
    expect(computeBaseScore(museum, 'Explore', clearWeather)).toBeGreaterThan(
      computeBaseScore(cafe, 'Explore', clearWeather)
    );
  });

  test('Food-first vibe boosts food places', () => {
    const restaurant = makeMockPlace({ category: 'restaurant' });
    const museum = makeMockPlace({ category: 'museum' });
    expect(computeBaseScore(restaurant, 'Food-first', clearWeather)).toBeGreaterThan(
      computeBaseScore(museum, 'Food-first', clearWeather)
    );
  });

  test('rainy weather boosts indoor places', () => {
    const indoor = makeMockPlace({ indoorOutdoor: 'indoor' });
    const scoreRainy = computeBaseScore(indoor, 'Relaxed', rainyWeather);
    const scoreClear = computeBaseScore(indoor, 'Relaxed', clearWeather);
    expect(scoreRainy).toBeGreaterThan(scoreClear);
  });
});

describe('scoreCombination', () => {
  test('applies diminishing returns for same category', () => {
    const cafe1: ScoredCandidate = { place: makeMockPlace({ id: '1', category: 'cafe' }), baseScore: 10 };
    const cafe2: ScoredCandidate = { place: makeMockPlace({ id: '2', category: 'cafe' }), baseScore: 10 };

    const singleScore = scoreCombination([cafe1]);
    const doubleScore = scoreCombination([cafe1, cafe2]);
    // Second cafe gets 0.5x, so total should be 10 + 5 = 15 (no variety bonus, same category)
    expect(doubleScore).toBe(15);
    expect(doubleScore).toBeLessThan(singleScore * 2);
  });

  test('variety bonus for unique categories', () => {
    const cafe: ScoredCandidate = { place: makeMockPlace({ id: '1', category: 'cafe' }), baseScore: 10 };
    const museum: ScoredCandidate = { place: makeMockPlace({ id: '2', category: 'museum' }), baseScore: 10 };

    // Two unique categories: 10 + 10 + 2 (variety bonus for 2nd unique)
    const score = scoreCombination([cafe, museum]);
    expect(score).toBe(22);
  });

  test('3rd same-category stop gets 0.25x', () => {
    const c1: ScoredCandidate = { place: makeMockPlace({ id: '1', category: 'cafe' }), baseScore: 10 };
    const c2: ScoredCandidate = { place: makeMockPlace({ id: '2', category: 'cafe' }), baseScore: 10 };
    const c3: ScoredCandidate = { place: makeMockPlace({ id: '3', category: 'cafe' }), baseScore: 10 };

    // 10 * 1 + 10 * 0.5 + 10 * 0.25 = 17.5 (no variety bonus, 1 category)
    expect(scoreCombination([c1, c2, c3])).toBe(17.5);
  });

  test('diverse combo scores higher than monotone', () => {
    const cafe: ScoredCandidate = { place: makeMockPlace({ id: '1', category: 'cafe' }), baseScore: 8 };
    const museum: ScoredCandidate = { place: makeMockPlace({ id: '2', category: 'museum' }), baseScore: 8 };
    const park: ScoredCandidate = { place: makeMockPlace({ id: '3', category: 'park' }), baseScore: 8 };

    const allCafes: ScoredCandidate[] = [
      { place: makeMockPlace({ id: '1', category: 'cafe' }), baseScore: 8 },
      { place: makeMockPlace({ id: '2', category: 'cafe' }), baseScore: 8 },
      { place: makeMockPlace({ id: '3', category: 'cafe' }), baseScore: 8 },
    ];

    const diverseScore = scoreCombination([cafe, museum, park]);
    const monotoneScore = scoreCombination(allCafes);
    expect(diverseScore).toBeGreaterThan(monotoneScore);
  });
});
