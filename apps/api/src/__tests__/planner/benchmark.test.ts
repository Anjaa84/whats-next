import { ExhaustiveStrategy } from '../../services/planner/strategies/exhaustive.strategy';
import { GreedyStrategy } from '../../services/planner/strategies/greedy.strategy';
import { BacktrackingStrategy } from '../../services/planner/strategies/backtracking.strategy';
import { Constraints, ScoredCandidate } from '../../services/planner/types';
import { defaultWalkTimeFn } from '../../services/planner/walk-time';
import { Place, WeatherSnapshot } from '../../types';

const makeMockPlace = (overrides: Partial<Place> = {}): Place => ({
  id: 'test-1',
  name: 'Test',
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

// 7 candidates — realistic scenario
const candidates: ScoredCandidate[] = [
  { place: makeMockPlace({ id: '1', name: 'Cafe A', category: 'cafe', typicalDurationMin: 25 }), baseScore: 10 },
  { place: makeMockPlace({ id: '2', name: 'Museum B', category: 'museum', typicalDurationMin: 40, lat: 55.6800, lng: 12.5810 }), baseScore: 9 },
  { place: makeMockPlace({ id: '3', name: 'Park C', category: 'park', typicalDurationMin: 20, indoorOutdoor: 'outdoor', lat: 55.6810, lng: 12.5800 }), baseScore: 7 },
  { place: makeMockPlace({ id: '4', name: 'Gallery D', category: 'gallery', typicalDurationMin: 30, lat: 55.6795, lng: 12.5820 }), baseScore: 8 },
  { place: makeMockPlace({ id: '5', name: 'Bakery E', category: 'bakery', typicalDurationMin: 20, lat: 55.6805, lng: 12.5795 }), baseScore: 6 },
  { place: makeMockPlace({ id: '6', name: 'Bar F', category: 'bar', typicalDurationMin: 30, lat: 55.6815, lng: 12.5815 }), baseScore: 5 },
  { place: makeMockPlace({ id: '7', name: 'Viewpoint G', category: 'viewpoint', typicalDurationMin: 15, indoorOutdoor: 'outdoor', lat: 55.6790, lng: 12.5830 }), baseScore: 7 },
];

describe('Strategy benchmark', () => {
  test('exhaustive completes within 50ms for 7 candidates', () => {
    const strategy = new ExhaustiveStrategy();
    const start = performance.now();
    strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(50);
  });

  test('greedy completes within 10ms', () => {
    const strategy = new GreedyStrategy();
    const start = performance.now();
    strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(10);
  });

  test('backtracking completes within 50ms for 7 candidates', () => {
    const strategy = new BacktrackingStrategy();
    const start = performance.now();
    strategy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(50);
  });

  test('exhaustive finds >= greedy quality score among feasible solutions', () => {
    const exhaustive = new ExhaustiveStrategy();
    const greedy = new GreedyStrategy();

    const exhaustiveSolutions = exhaustive.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    const greedySolutions = greedy.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather)
      .filter(s => s.feasible);

    if (exhaustiveSolutions.length > 0 && greedySolutions.length > 0) {
      expect(exhaustiveSolutions[0].score).toBeGreaterThanOrEqual(greedySolutions[0].score);
    } else {
      // Exhaustive should find solutions when greedy can't
      expect(exhaustiveSolutions.length).toBeGreaterThanOrEqual(greedySolutions.length);
    }
  });

  test('exhaustive and backtracking agree on best feasible solution', () => {
    const exhaustive = new ExhaustiveStrategy();
    const backtracking = new BacktrackingStrategy();

    const eSolutions = exhaustive.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);
    const bSolutions = backtracking.solve(candidates, constraints, defaultWalkTimeFn, 'Explore', weather);

    if (eSolutions.length > 0 && bSolutions.length > 0) {
      // Best scores should be equal (both exhaustively search the space)
      expect(eSolutions[0].score).toBeCloseTo(bSolutions[0].score, 1);
    }
  });
});
