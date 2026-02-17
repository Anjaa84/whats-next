export type Neighborhood =
  | 'Copenhagen Center'
  | 'Nørrebro'
  | 'Vesterbro'
  | 'Østerbro'
  | 'Frederiksberg';

export type Vibe = 'Relaxed' | 'Explore' | 'Food-first';
export type WalkingBudget = 15 | 30 | 45;

export interface PlanRequest {
  neighborhood: Neighborhood;
  vibe: Vibe;
  walkingBudget: WalkingBudget;
  startTime: string;
  excludePlaceIds?: string[];
}

export interface ReplanRequest {
  originalPlanId: string;
  currentStopIndex: number;
  visitedStopIndices: number[];
  neighborhood: Neighborhood;
  vibe: Vibe;
  walkingBudget: WalkingBudget;
  startTime: string;
  originalStops: ItineraryStop[];
}

export interface VisitedPlace {
  placeId: string;
  placeName: string;
  category: string;
  visitedAt: string;
}

export interface Place {
  id: string;
  name: string;
  neighborhood: Neighborhood;
  lat: number;
  lng: number;
  category: string;
  indoorOutdoor: 'indoor' | 'outdoor' | 'both';
  typicalDurationMin: number;
  tags: string[];
  priceLevel: number;
  description: string;
}

export interface WeatherSnapshot {
  temp: number;
  feelsLike: number;
  description: string;
  icon: string;
  windSpeed: number;
  isRainy: boolean;
  isWindy: boolean;
  humidity: number;
  fetchedAt: string;
}

export interface ItineraryStop {
  place: Place;
  arriveTime: string;
  departTime: string;
  durationMin: number;
  whyNow: string;
  walkToNextMin: number | null;
}

export interface PlanResponse {
  id: string;
  createdAt: string;
  inputs: PlanRequest;
  weatherSnapshot: WeatherSnapshot;
  stops: ItineraryStop[];
  totalWalkMin: number;
  totalActivityMin: number;
  confidenceScore: number;
  summary: string;
}
