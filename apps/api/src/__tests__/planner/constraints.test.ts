import { validateSolution, hasCategoryMix, hasFoodStop, hasCulturalStop, activityTimeFits } from '../../services/planner/constraints';
import { Constraints, Solution } from '../../services/planner/types';
import { Place, ItineraryStop } from '../../types';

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
  tags: ['coffee'],
  priceLevel: 2,
  popularityHint: 7,
  description: 'A test cafe',
  ...overrides,
});

const makeStop = (place: Place, arriveTime: string, departTime: string): ItineraryStop => ({
  place,
  arriveTime,
  departTime,
  durationMin: place.typicalDurationMin,
  whyNow: '',
  walkToNextMin: null,
});

const defaultConstraints: Constraints = {
  maxTotalMin: 130,
  walkingBudget: 30,
  minStops: 3,
  maxStops: 5,
  requireFood: true,
  requireCultural: true,
  startTimeMin: 600, // 10:00
  dayOfWeek: 1, // Monday
};

describe('hasFoodStop', () => {
  test('detects cafe as food', () => {
    expect(hasFoodStop([makeMockPlace({ category: 'cafe' })])).toBe(true);
  });

  test('detects restaurant as food', () => {
    expect(hasFoodStop([makeMockPlace({ category: 'restaurant' })])).toBe(true);
  });

  test('museum is not food', () => {
    expect(hasFoodStop([makeMockPlace({ category: 'museum' })])).toBe(false);
  });
});

describe('hasCulturalStop', () => {
  test('detects museum as cultural', () => {
    expect(hasCulturalStop([makeMockPlace({ category: 'museum' })])).toBe(true);
  });

  test('detects park as cultural', () => {
    expect(hasCulturalStop([makeMockPlace({ category: 'park' })])).toBe(true);
  });

  test('cafe is not cultural', () => {
    expect(hasCulturalStop([makeMockPlace({ category: 'cafe' })])).toBe(false);
  });
});

describe('hasCategoryMix', () => {
  test('requires both food and cultural', () => {
    const places = [
      makeMockPlace({ id: '1', category: 'cafe' }),
      makeMockPlace({ id: '2', category: 'museum' }),
    ];
    expect(hasCategoryMix(places)).toBe(true);
  });

  test('fails with only food', () => {
    const places = [
      makeMockPlace({ id: '1', category: 'cafe' }),
      makeMockPlace({ id: '2', category: 'restaurant' }),
    ];
    expect(hasCategoryMix(places)).toBe(false);
  });
});

describe('activityTimeFits', () => {
  test('fits when total activity <= maxTotalMin', () => {
    const places = [
      makeMockPlace({ typicalDurationMin: 30 }),
      makeMockPlace({ typicalDurationMin: 40 }),
      makeMockPlace({ typicalDurationMin: 50 }),
    ];
    expect(activityTimeFits(places, 130)).toBe(true);
  });

  test('fails when total activity > maxTotalMin', () => {
    const places = [
      makeMockPlace({ typicalDurationMin: 50 }),
      makeMockPlace({ typicalDurationMin: 50 }),
      makeMockPlace({ typicalDurationMin: 50 }),
    ];
    expect(activityTimeFits(places, 130)).toBe(false);
  });
});

describe('validateSolution', () => {
  const cafe = makeMockPlace({ id: '1', category: 'cafe', typicalDurationMin: 25 });
  const museum = makeMockPlace({ id: '2', category: 'museum', typicalDurationMin: 45 });
  const park = makeMockPlace({ id: '3', category: 'park', typicalDurationMin: 20, indoorOutdoor: 'outdoor' });

  const makeSolution = (overrides: Partial<Solution> = {}): Solution => ({
    stops: [
      makeStop(cafe, '10:00', '10:25'),
      { ...makeStop(museum, '10:30', '11:15'), walkToNextMin: 5 },
      { ...makeStop(park, '11:20', '11:40'), walkToNextMin: 5 },
    ],
    totalWalkMin: 10,
    totalActivityMin: 90,
    totalMin: 100,
    score: 20,
    feasible: true,
    ...overrides,
  });

  test('valid solution passes', () => {
    expect(validateSolution(makeSolution(), defaultConstraints)).toBe(true);
  });

  test('rejects too few stops', () => {
    const sol = makeSolution({
      stops: [makeStop(cafe, '10:00', '10:25'), makeStop(museum, '10:30', '11:15')],
    });
    expect(validateSolution(sol, defaultConstraints)).toBe(false);
  });

  test('rejects total time over cap', () => {
    const sol = makeSolution({ totalMin: 140 });
    expect(validateSolution(sol, defaultConstraints)).toBe(false);
  });

  test('rejects walking over budget', () => {
    const sol = makeSolution({ totalWalkMin: 35 });
    expect(validateSolution(sol, defaultConstraints)).toBe(false);
  });

  test('rejects when stop is closed during visit', () => {
    const closedMuseum = makeMockPlace({
      id: '2', category: 'museum', typicalDurationMin: 45,
      openingHours: { open: '12:00', close: '18:00', days: [1, 2, 3, 4, 5] },
    });
    const sol = makeSolution({
      stops: [
        makeStop(cafe, '10:00', '10:25'),
        { ...makeStop(closedMuseum, '10:30', '11:15'), walkToNextMin: 5 },
        { ...makeStop(park, '11:20', '11:40'), walkToNextMin: 5 },
      ],
    });
    expect(validateSolution(sol, defaultConstraints)).toBe(false);
  });

  test('rejects missing food category', () => {
    const gallery = makeMockPlace({ id: '4', category: 'gallery', typicalDurationMin: 30 });
    const sol = makeSolution({
      stops: [
        makeStop(museum, '10:00', '10:45'),
        { ...makeStop(park, '10:50', '11:10'), walkToNextMin: 5 },
        { ...makeStop(gallery, '11:15', '11:45'), walkToNextMin: 5 },
      ],
    });
    expect(validateSolution(sol, defaultConstraints)).toBe(false);
  });
});
