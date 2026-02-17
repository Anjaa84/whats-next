import { Place, Vibe, WeatherSnapshot, ItineraryStop, WalkingBudget } from '../../types';

export interface Constraints {
  maxTotalMin: number;        // Hard cap: activity + walking (default 130)
  walkingBudget: WalkingBudget;
  minStops: number;           // 3
  maxStops: number;           // 5
  requireFood: boolean;       // at least 1 food/drink stop
  requireCultural: boolean;   // at least 1 cultural/scenic stop
  startTimeMin: number;       // start time in minutes from midnight
  dayOfWeek: number;          // 0-6
  excludePlaceIds?: string[];
  startLocation?: { lat: number; lng: number }; // for re-plan: walk from here to first stop
}

export interface Solution {
  stops: ItineraryStop[];
  totalWalkMin: number;
  totalActivityMin: number;
  totalMin: number;           // walk + activity
  score: number;
  feasible: boolean;
}

export interface WalkTimeFn {
  (lat1: number, lng1: number, lat2: number, lng2: number): number; // returns minutes
}

export interface PlannerStrategy {
  name: string;
  solve(
    candidates: ScoredCandidate[],
    constraints: Constraints,
    walkTimeFn: WalkTimeFn,
    vibe: Vibe,
    weather: WeatherSnapshot,
  ): Solution[];
}

export interface ScoredCandidate {
  place: Place;
  baseScore: number;
}

export const FOOD_CATEGORIES = ['cafe', 'bakery', 'restaurant', 'bar'] as const;
export const CULTURAL_CATEGORIES = ['museum', 'gallery', 'viewpoint', 'canal-walk', 'park'] as const;
