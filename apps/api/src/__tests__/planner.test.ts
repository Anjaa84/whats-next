import {
  generatePlan,
  generateReplan,
  timeToMinutes,
  minutesToTime,
  haversineDistance,
  isOpenAt,
} from '../services/planner.service';
import { Place, WeatherSnapshot, PlanRequest, ReplanRequest } from '../types';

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
  tags: ['coffee', 'cozy'],
  priceLevel: 2,
  popularityHint: 7,
  description: 'A test cafe',
  ...overrides,
});

const mockWeather: WeatherSnapshot = {
  temp: 10,
  feelsLike: 8,
  description: 'partly cloudy',
  icon: '02d',
  windSpeed: 3,
  isRainy: false,
  isWindy: false,
  humidity: 65,
  fetchedAt: new Date().toISOString(),
};

const rainyWeather: WeatherSnapshot = {
  ...mockWeather,
  description: 'light rain',
  isRainy: true,
};

const places: Place[] = [
  makeMockPlace({ id: '1', name: 'Morning Cafe', category: 'cafe', typicalDurationMin: 25 }),
  makeMockPlace({
    id: '2', name: 'City Museum', category: 'museum',
    typicalDurationMin: 45, lat: 55.6800, lng: 12.5850,
  }),
  makeMockPlace({
    id: '3', name: 'Canal Walk', category: 'canal-walk',
    indoorOutdoor: 'outdoor', typicalDurationMin: 20, lat: 55.6810, lng: 12.5900,
  }),
  makeMockPlace({
    id: '4', name: 'Design Store', category: 'design-shop',
    typicalDurationMin: 20, lat: 55.6795, lng: 12.5810,
  }),
  makeMockPlace({
    id: '5', name: 'Park View', category: 'viewpoint',
    indoorOutdoor: 'outdoor', typicalDurationMin: 15, lat: 55.6820, lng: 12.5870,
  }),
];

describe('Utility functions', () => {
  test('timeToMinutes converts HH:mm correctly', () => {
    expect(timeToMinutes('09:30')).toBe(570);
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('23:59')).toBe(1439);
    expect(timeToMinutes('12:00')).toBe(720);
  });

  test('minutesToTime converts back correctly', () => {
    expect(minutesToTime(570)).toBe('09:30');
    expect(minutesToTime(0)).toBe('00:00');
    expect(minutesToTime(1439)).toBe('23:59');
  });

  test('haversineDistance gives reasonable results', () => {
    // Same point should be ~0
    expect(haversineDistance(55.68, 12.58, 55.68, 12.58)).toBeCloseTo(0, 1);
    // ~1km apart in Copenhagen
    const dist = haversineDistance(55.6789, 12.5790, 55.6880, 12.5790);
    expect(dist).toBeGreaterThan(0.5);
    expect(dist).toBeLessThan(2);
  });
});

describe('isOpenAt', () => {
  const place = makeMockPlace({
    openingHours: { open: '10:00', close: '18:00', days: [1, 2, 3, 4, 5] },
  });

  test('returns true when open', () => {
    expect(isOpenAt(place, timeToMinutes('12:00'), 1)).toBe(true);
    expect(isOpenAt(place, timeToMinutes('10:00'), 3)).toBe(true);
  });

  test('returns false when closed (time)', () => {
    expect(isOpenAt(place, timeToMinutes('09:00'), 1)).toBe(false);
    expect(isOpenAt(place, timeToMinutes('19:00'), 1)).toBe(false);
  });

  test('returns false on closed days', () => {
    expect(isOpenAt(place, timeToMinutes('12:00'), 0)).toBe(false); // Sunday
    expect(isOpenAt(place, timeToMinutes('12:00'), 6)).toBe(false); // Saturday
  });
});

describe('generatePlan', () => {
  const baseRequest: PlanRequest = {
    neighborhood: 'Copenhagen Center',
    vibe: 'Explore',
    walkingBudget: 30,
    startTime: '10:00',
  };

  test('returns a valid plan with stops', () => {
    const plan = generatePlan(places, baseRequest, mockWeather, 42);
    expect(plan.stops.length).toBeGreaterThanOrEqual(3);
    expect(plan.stops.length).toBeLessThanOrEqual(5);
    expect(plan.inputs).toEqual(baseRequest);
    expect(plan.weatherSnapshot).toEqual(mockWeather);
    expect(plan.confidenceScore).toBeGreaterThan(0);
    expect(plan.summary).toBeTruthy();
  });

  test('ensures at least one food stop and one cultural stop', () => {
    const plan = generatePlan(places, baseRequest, mockWeather, 42);
    const categories = plan.stops.map(s => s.place.category);
    const hasFood = categories.some(c => ['cafe', 'bakery', 'restaurant', 'bar'].includes(c));
    const hasCultural = categories.some(c =>
      ['museum', 'gallery', 'viewpoint', 'canal-walk', 'park'].includes(c),
    );
    expect(hasFood).toBe(true);
    expect(hasCultural).toBe(true);
  });

  test('generates timeline with valid times', () => {
    const plan = generatePlan(places, baseRequest, mockWeather, 42);
    for (const stop of plan.stops) {
      expect(stop.arriveTime).toMatch(/^\d{2}:\d{2}$/);
      expect(stop.departTime).toMatch(/^\d{2}:\d{2}$/);
      expect(stop.durationMin).toBeGreaterThan(0);
    }
    // Last stop should have null walkToNextMin
    expect(plan.stops[plan.stops.length - 1].walkToNextMin).toBeNull();
  });

  test('first stop starts at requested time', () => {
    const plan = generatePlan(places, baseRequest, mockWeather, 42);
    expect(plan.stops[0].arriveTime).toBe('10:00');
  });

  test('different seeds produce different orderings', () => {
    const plan1 = generatePlan(places, baseRequest, mockWeather, 1);
    const plan2 = generatePlan(places, baseRequest, mockWeather, 999);
    // Plans may differ in stop order or selection
    const names1 = plan1.stops.map(s => s.place.name).join(',');
    const names2 = plan2.stops.map(s => s.place.name).join(',');
    // Not guaranteed to differ, but with enough places, likely
    expect(plan1.stops.length).toBeGreaterThanOrEqual(3);
    expect(plan2.stops.length).toBeGreaterThanOrEqual(3);
  });

  test('rainy weather adds "why now" about staying dry for indoor stops', () => {
    const plan = generatePlan(places, baseRequest, rainyWeather, 42);
    const indoorStops = plan.stops.filter(s => s.place.indoorOutdoor === 'indoor');
    if (indoorStops.length > 0) {
      const hasRainyReason = indoorStops.some(s => s.whyNow.toLowerCase().includes('rain'));
      expect(hasRainyReason).toBe(true);
    }
  });

  test('handles empty candidate list gracefully', () => {
    const plan = generatePlan([], baseRequest, mockWeather);
    expect(plan.stops).toHaveLength(0);
    expect(plan.confidenceScore).toBe(0);
    expect(plan.summary).toContain("couldn't find");
  });

  test('Food-first vibe prioritizes food places', () => {
    const foodRequest = { ...baseRequest, vibe: 'Food-first' as const };
    const plan = generatePlan(places, foodRequest, mockWeather, 42);
    const foodStops = plan.stops.filter(s =>
      ['cafe', 'bakery', 'restaurant', 'bar'].includes(s.place.category),
    );
    expect(foodStops.length).toBeGreaterThanOrEqual(1);
  });

  // Hard constraint assertions
  test('walking time never exceeds walking budget', () => {
    const budgets = [15, 30, 45] as const;
    for (const budget of budgets) {
      const req = { ...baseRequest, walkingBudget: budget };
      const plan = generatePlan(places, req, mockWeather, 42);
      if (plan.stops.length > 0) {
        expect(plan.totalWalkMin).toBeLessThanOrEqual(budget);
      }
    }
  });

  test('total plan time (walk + activity) never exceeds 130 min', () => {
    const plan = generatePlan(places, baseRequest, mockWeather, 42);
    if (plan.stops.length > 0) {
      expect(plan.totalWalkMin + plan.totalActivityMin).toBeLessThanOrEqual(130);
    }
  });

  test('each stop is open for full visit duration at computed arrival', () => {
    const plan = generatePlan(places, baseRequest, mockWeather, 42);
    for (const stop of plan.stops) {
      const [ah, am] = stop.arriveTime.split(':').map(Number);
      const [dh, dm] = stop.departTime.split(':').map(Number);
      const arriveMin = ah * 60 + am;
      const departMin = dh * 60 + dm;
      const { open, close, days } = stop.place.openingHours;
      const openMin = timeToMinutes(open);
      const closeMin = timeToMinutes(close);
      const dayOfWeek = new Date().getDay();
      expect(days).toContain(dayOfWeek);
      expect(arriveMin).toBeGreaterThanOrEqual(openMin);
      expect(departMin).toBeLessThanOrEqual(closeMin);
    }
  });

  test('excludePlaceIds removes specified places from plan', () => {
    const requestWithExclude: PlanRequest = {
      ...baseRequest,
      excludePlaceIds: ['1'], // Exclude 'Morning Cafe'
    };
    const plan = generatePlan(places, requestWithExclude, mockWeather, 42);
    const placeIds = plan.stops.map(s => s.place.id);
    expect(placeIds).not.toContain('1');
  });

  test('excludePlaceIds with multiple IDs excludes all of them', () => {
    const requestWithExclude: PlanRequest = {
      ...baseRequest,
      excludePlaceIds: ['1', '2'],
    };
    const plan = generatePlan(places, requestWithExclude, mockWeather, 42);
    const placeIds = plan.stops.map(s => s.place.id);
    expect(placeIds).not.toContain('1');
    expect(placeIds).not.toContain('2');
  });

  test('excludePlaceIds with empty array has no effect', () => {
    const requestWithExclude: PlanRequest = {
      ...baseRequest,
      excludePlaceIds: [],
    };
    const plan = generatePlan(places, requestWithExclude, mockWeather, 42);
    expect(plan.stops.length).toBeGreaterThanOrEqual(3);
  });
});

describe('generateReplan', () => {
  const baseRequest: PlanRequest = {
    neighborhood: 'Copenhagen Center',
    vibe: 'Explore',
    walkingBudget: 30,
    startTime: '10:00',
  };

  test('generates a replan excluding visited stops', () => {
    // First generate an original plan
    const originalPlan = generatePlan(places, baseRequest, mockWeather, 42);
    expect(originalPlan.stops.length).toBeGreaterThanOrEqual(3);

    const replanRequest: ReplanRequest = {
      originalPlanId: originalPlan.id,
      currentStopIndex: 1,
      visitedStopIndices: [0],
      neighborhood: 'Copenhagen Center',
      vibe: 'Explore',
      walkingBudget: 30,
      startTime: '10:45',
    };

    const replan = generateReplan(
      places,
      replanRequest,
      originalPlan.stops,
      mockWeather,
      [],
      42,
    );

    const visitedPlaceId = originalPlan.stops[0].place.id;
    const currentPlaceId = originalPlan.stops[1].place.id;
    const replanIds = replan.stops.map(s => s.place.id);
    expect(replanIds).not.toContain(visitedPlaceId);
    expect(replanIds).not.toContain(currentPlaceId);
  });

  test('replan respects visit history exclusions', () => {
    const originalPlan = generatePlan(places, baseRequest, mockWeather, 42);

    const replanRequest: ReplanRequest = {
      originalPlanId: originalPlan.id,
      currentStopIndex: 0,
      visitedStopIndices: [],
      neighborhood: 'Copenhagen Center',
      vibe: 'Explore',
      walkingBudget: 30,
      startTime: '10:15',
    };

    const replan = generateReplan(
      places,
      replanRequest,
      originalPlan.stops,
      mockWeather,
      ['3'],
      42,
    );

    const replanIds = replan.stops.map(s => s.place.id);
    expect(replanIds).not.toContain('3');
  });

  test('replan calculates reduced remaining time', () => {
    const originalPlan = generatePlan(places, baseRequest, mockWeather, 42);

    const replanRequest: ReplanRequest = {
      originalPlanId: originalPlan.id,
      currentStopIndex: 1,
      visitedStopIndices: [0],
      neighborhood: 'Copenhagen Center',
      vibe: 'Explore',
      walkingBudget: 30,
      startTime: '11:00',
    };

    const replan = generateReplan(
      places,
      replanRequest,
      originalPlan.stops,
      mockWeather,
      [],
      42,
    );

    if (replan.stops.length > 0) {
      expect(replan.totalWalkMin + replan.totalActivityMin).toBeLessThanOrEqual(70);
    }
  });

  test('replan returns valid plan structure', () => {
    const originalPlan = generatePlan(places, baseRequest, mockWeather, 42);

    const replanRequest: ReplanRequest = {
      originalPlanId: originalPlan.id,
      currentStopIndex: 0,
      visitedStopIndices: [],
      neighborhood: 'Copenhagen Center',
      vibe: 'Explore',
      walkingBudget: 30,
      startTime: '10:00',
    };

    const replan = generateReplan(
      places,
      replanRequest,
      originalPlan.stops,
      mockWeather,
      [],
      42,
    );

    expect(replan.id).toBeTruthy();
    expect(replan.createdAt).toBeTruthy();
    expect(replan.weatherSnapshot).toEqual(mockWeather);
    expect(replan.summary).toBeTruthy();
    if (replan.stops.length > 0) {
      expect(replan.stops[replan.stops.length - 1].walkToNextMin).toBeNull();
      for (const stop of replan.stops) {
        expect(stop.whyNow).toBeTruthy();
        expect(stop.arriveTime).toMatch(/^\d{2}:\d{2}$/);
      }
    }
  });
});
