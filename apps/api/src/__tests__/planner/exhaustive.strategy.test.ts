import { ExhaustiveStrategy } from '../../services/planner/strategies/exhaustive.strategy';
import { Constraints, ScoredCandidate } from '../../services/planner/types';
import { defaultWalkTimeFn } from '../../services/planner/walk-time';
import { Place, WeatherSnapshot } from '../../types';

const makeMockPlace = (overrides: Partial<Place> = {}): Place => ({
  id: 'test-1',
  name: 'Test Cafe',
  neighborhood: 'Copenhagen Center',
  lat: 55.6789,
  lng: 12.5790,
  category: 'cafe',
  indoorOutdoor: 'indoor',
  typicalDurationMin: 25,
  openingHours: { open: '08:00', close: '22:00', days: [0, 1, 2, 3, 4, 5, 6] },
  tags: [],
  priceLevel: 2,
  popularityHint: 7,
  description: 'Test',
  ...overrides,
});

const weather: WeatherSnapshot = {
  temp: 15, feelsLike: 13, description: 'sunny', icon: '01d',
  windSpeed: 3, isRainy: false, isWindy: false, humidity: 50,
  fetchedAt: new Date().toISOString(),
};

const constraints: Constraints = {
  maxTotalMin: 130,
  walkingBudget: 30,
  minStops: 3,
  maxStops: 5,
  requireFood: true,
  requireCultural: true,
  startTimeMin: 600, // 10:00
  dayOfWeek: 1,
};

const candidates: ScoredCandidate[] = [
  { place: makeMockPlace({ id: '1', name: 'Cafe A', category: 'cafe', typicalDurationMin: 25 }), baseScore: 10 },
  { place: makeMockPlace({ id: '2', name: 'Museum B', category: 'museum', typicalDurationMin: 40, lat: 55.6800, lng: 12.5810 }), baseScore: 9 },
  { place: makeMockPlace({ id: '3', name: 'Park C', category: 'park', typicalDurationMin: 20, indoorOutdoor: 'outdoor', lat: 55.6810, lng: 12.5800 }), baseScore: 7 },
  { place: makeMockPlace({ id: '4', name: 'Gallery D', category: 'gallery', typicalDurationMin: 30, lat: 55.6795, lng: 12.5820 }), baseScore: 8 },
  { place: makeMockPlace({ id: '5', name: 'Bakery E', category: 'bakery', typicalDurationMin: 20, lat: 55.6805, lng: 12.5795 }), baseScore: 6 },
];

describe('ExhaustiveStrategy', () => {
  const strategy = new ExhaustiveStrategy();

  test('returns feasible solutions', () => {
    const solutions = strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    expect(solutions.length).toBeGreaterThan(0);
    for (const sol of solutions) {
      expect(sol.feasible).toBe(true);
    }
  });

  test('all solutions satisfy hard constraints', () => {
    const solutions = strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    for (const sol of solutions) {
      expect(sol.stops.length).toBeGreaterThanOrEqual(3);
      expect(sol.stops.length).toBeLessThanOrEqual(5);
      expect(sol.totalWalkMin).toBeLessThanOrEqual(constraints.walkingBudget);
      expect(sol.totalMin).toBeLessThanOrEqual(constraints.maxTotalMin);
    }
  });

  test('solutions are sorted by score descending', () => {
    const solutions = strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    for (let i = 1; i < solutions.length; i++) {
      expect(solutions[i - 1].score).toBeGreaterThanOrEqual(solutions[i].score);
    }
  });

  test('best solution has category mix', () => {
    const solutions = strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    const best = solutions[0];
    const categories = best.stops.map(s => s.place.category);
    const hasFood = categories.some(c => ['cafe', 'bakery', 'restaurant', 'bar'].includes(c));
    const hasCultural = categories.some(c => ['museum', 'gallery', 'viewpoint', 'canal-walk', 'park'].includes(c));
    expect(hasFood).toBe(true);
    expect(hasCultural).toBe(true);
  });

  test('returns empty for impossible constraints', () => {
    const impossibleConstraints = { ...constraints, maxTotalMin: 10 };
    const solutions = strategy.solve(candidates, impossibleConstraints, defaultWalkTimeFn, 'Explore', weather);
    expect(solutions).toHaveLength(0);
  });
});
