export type Neighborhood =
  | 'Copenhagen Center'
  | 'Nørrebro'
  | 'Vesterbro'
  | 'Østerbro'
  | 'Frederiksberg';

export type Vibe = 'Relaxed' | 'Explore' | 'Food-first';

export type WalkingBudget = 15 | 30 | 45;

export type Category =
  | 'cafe'
  | 'bakery'
  | 'museum'
  | 'design-shop'
  | 'park'
  | 'canal-walk'
  | 'viewpoint'
  | 'restaurant'
  | 'bar'
  | 'gallery';

export type IndoorOutdoor = 'indoor' | 'outdoor' | 'both';

export interface OpeningHours {
  open: string;  // "HH:mm" format
  close: string; // "HH:mm" format
  days: number[]; // 0=Sunday, 1=Monday, ... 6=Saturday
}

export interface Place {
  id: string;
  name: string;
  neighborhood: Neighborhood;
  lat: number;
  lng: number;
  category: Category;
  indoorOutdoor: IndoorOutdoor;
  typicalDurationMin: number;
  openingHours: OpeningHours;
  tags: string[];
  priceLevel: 1 | 2 | 3;
  popularityHint: number; // 1-10
  description: string;
}

export interface WeatherSnapshot {
  temp: number;        // Celsius
  feelsLike: number;
  description: string; // e.g. "light rain"
  icon: string;        // OWM icon code
  windSpeed: number;   // m/s
  isRainy: boolean;
  isWindy: boolean;    // wind > 8 m/s
  humidity: number;
  fetchedAt: string;   // ISO timestamp
}

export interface PlanRequest {
  neighborhood: Neighborhood;
  vibe: Vibe;
  walkingBudget: WalkingBudget;
  startTime: string; // "HH:mm" format
  excludePlaceIds?: string[];
}

export interface ReplanRequest {
  originalPlanId: string;
  currentStopIndex: number;
  visitedStopIndices: number[];
  neighborhood: Neighborhood;
  vibe: Vibe;
  walkingBudget: WalkingBudget;
  startTime: string; // current time "HH:mm"
}

export interface VisitedPlace {
  placeId: string;
  placeName: string;
  category: string;
  visitedAt: string; // ISO timestamp
}

export interface ItineraryStop {
  place: Place;
  arriveTime: string;   // "HH:mm"
  departTime: string;   // "HH:mm"
  durationMin: number;
  whyNow: string;
  walkToNextMin: number | null; // null for last stop
}

export interface PlanResponse {
  id: string;
  createdAt: string;
  inputs: PlanRequest;
  weatherSnapshot: WeatherSnapshot;
  stops: ItineraryStop[];
  totalWalkMin: number;
  totalActivityMin: number;
  confidenceScore: number; // 0-1
  summary: string;
}

export interface SavedPlan {
  id: string;
  userId: string;
  createdAt: string;
  inputs: PlanRequest;
  weatherSnapshot: WeatherSnapshot;
  stops: ItineraryStop[];
  totalWalkMin: number;
  totalActivityMin: number;
  confidenceScore: number;
  summary: string;
}
