import { GreedyStrategy } from '../../services/planner/strategies/greedy.strategy';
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
  startTimeMin: 600,
  dayOfWeek: 1,
};

const candidates: ScoredCandidate[] = [
  { place: makeMockPlace({ id: '1', category: 'cafe', typicalDurationMin: 25 }), baseScore: 10 },
  { place: makeMockPlace({ id: '2', category: 'museum', typicalDurationMin: 40, lat: 55.6800, lng: 12.5810 }), baseScore: 9 },
  { place: makeMockPlace({ id: '3', category: 'park', typicalDurationMin: 20, indoorOutdoor: 'outdoor', lat: 55.6810, lng: 12.5800 }), baseScore: 7 },
  { place: makeMockPlace({ id: '4', category: 'gallery', typicalDurationMin: 30, lat: 55.6795, lng: 12.5820 }), baseScore: 8 },
  { place: makeMockPlace({ id: '5', category: 'bakery', typicalDurationMin: 20, lat: 55.6805, lng: 12.5795 }), baseScore: 6 },
];

describe('GreedyStrategy', () => {
  const strategy = new GreedyStrategy();

  test('returns at least one solution', () => {
    const solutions = strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    expect(solutions.length).toBeGreaterThanOrEqual(1);
  });

  test('selects at least minStops', () => {
    const solutions = strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    expect(solutions[0].stops.length).toBeGreaterThanOrEqual(3);
  });

  test('ensures category mix when possible', () => {
    const solutions = strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    const categories = solutions[0].stops.map(s => s.place.category);
    const hasFood = categories.some(c => ['cafe', 'bakery', 'restaurant', 'bar'].includes(c));
    const hasCultural = categories.some(c => ['museum', 'gallery', 'viewpoint', 'canal-walk', 'park'].includes(c));
    expect(hasFood).toBe(true);
    expect(hasCultural).toBe(true);
  });

  test('returns empty when not enough candidates', () => {
    const tooFew: ScoredCandidate[] = [
      { place: makeMockPlace({ id: '1', category: 'cafe' }), baseScore: 10 },
    ];
    const solutions = strategy.solve(tooFew, constraints, defaultWalkTimeFn, 'Explore', weather);
    expect(solutions).toHaveLength(0);
  });
});
