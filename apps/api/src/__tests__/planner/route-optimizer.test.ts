import { twoOptOptimize, totalWalkTime } from '../../services/planner/route-optimizer';
import { WalkTimeFn } from '../../services/planner/types';
import { Place } from '../../types';

const makeMockPlace = (id: string, lat: number, lng: number): Place => ({
  id,
  name: `Place ${id}`,
  neighborhood: 'Copenhagen Center',
  lat,
  lng,
  category: 'cafe',
  indoorOutdoor: 'indoor',
  typicalDurationMin: 30,
  openingHours: { open: '08:00', close: '22:00', days: [0, 1, 2, 3, 4, 5, 6] },
  tags: [],
  priceLevel: 2,
  popularityHint: 5,
  description: 'Test',
});

// Simple Euclidean distance for deterministic tests
const euclideanWalkTime: WalkTimeFn = (lat1, lng1, lat2, lng2) => {
  const dx = lat2 - lat1;
  const dy = lng2 - lng1;
  return Math.sqrt(dx * dx + dy * dy) * 100; // scale to minutes
};

describe('twoOptOptimize', () => {
  test('returns same order for 2 or fewer places', () => {
    const places = [makeMockPlace('1', 0, 0), makeMockPlace('2', 1, 1)];
    const result = twoOptOptimize(places, euclideanWalkTime);
    expect(result.map(p => p.id)).toEqual(['1', '2']);
  });

  test('improves or maintains route quality', () => {
    // Places in a "zigzag" order that 2-opt should fix
    const places = [
      makeMockPlace('A', 0, 0),
      makeMockPlace('B', 2, 0),
      makeMockPlace('C', 1, 0),
      makeMockPlace('D', 3, 0),
    ];

    const originalTime = totalWalkTime(places, euclideanWalkTime);
    const optimized = twoOptOptimize(places, euclideanWalkTime);
    const optimizedTime = totalWalkTime(optimized, euclideanWalkTime);

    expect(optimizedTime).toBeLessThanOrEqual(originalTime);
  });

  test('preserves all places in result', () => {
    const places = [
      makeMockPlace('1', 0, 0),
      makeMockPlace('2', 1, 1),
      makeMockPlace('3', 2, 0),
      makeMockPlace('4', 3, 1),
    ];

    const result = twoOptOptimize(places, euclideanWalkTime);
    const resultIds = result.map(p => p.id).sort();
    const inputIds = places.map(p => p.id).sort();
    expect(resultIds).toEqual(inputIds);
  });

  test('handles single place', () => {
    const places = [makeMockPlace('1', 0, 0)];
    const result = twoOptOptimize(places, euclideanWalkTime);
    expect(result).toHaveLength(1);
  });

  test('handles empty array', () => {
    const result = twoOptOptimize([], euclideanWalkTime);
    expect(result).toHaveLength(0);
  });
});

describe('totalWalkTime', () => {
  test('sums walk times between consecutive places', () => {
    const places = [
      makeMockPlace('A', 0, 0),
      makeMockPlace('B', 1, 0),
      makeMockPlace('C', 2, 0),
    ];

    const total = totalWalkTime(places, euclideanWalkTime);
    const ab = euclideanWalkTime(0, 0, 1, 0);
    const bc = euclideanWalkTime(1, 0, 2, 0);
    expect(total).toBeCloseTo(ab + bc, 5);
  });

  test('returns 0 for single place', () => {
    expect(totalWalkTime([makeMockPlace('1', 0, 0)], euclideanWalkTime)).toBe(0);
  });
});
