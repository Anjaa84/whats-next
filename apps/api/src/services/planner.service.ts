import {
  Place, PlanRequest, PlanResponse, ItineraryStop,
  WeatherSnapshot, Category, Vibe,
} from '../types';
import { v4Fallback as generateId } from '../utils/id';

const WALKING_SPEED_KMH = 5;
const TARGET_ACTIVITY_MIN = 120;

const FOOD_CATEGORIES: Category[] = ['cafe', 'bakery', 'restaurant', 'bar'];
const CULTURAL_CATEGORIES: Category[] = ['museum', 'gallery', 'viewpoint', 'canal-walk', 'park'];
const SHOP_CATEGORIES: Category[] = ['design-shop'];

export function generatePlan(
  allPlaces: Place[],
  request: PlanRequest,
  weather: WeatherSnapshot,
  randomSeed?: number,
): PlanResponse {
  const { neighborhood, vibe, walkingBudget, startTime } = request;

  // 1. Filter by neighborhood
  let candidates = allPlaces.filter(p => p.neighborhood === neighborhood);

  // 2. Filter by open at start time
  const startMinutes = timeToMinutes(startTime);
  const dayOfWeek = new Date().getDay();
  candidates = candidates.filter(p => isOpenAt(p, startMinutes, dayOfWeek));

  // 3. Apply weather rules
  if (weather.isRainy || weather.isWindy) {
    candidates = candidates.map(p => ({
      ...p,
      popularityHint: p.indoorOutdoor === 'outdoor'
        ? Math.max(1, p.popularityHint - 4)
        : p.indoorOutdoor === 'indoor'
          ? p.popularityHint + 2
          : p.popularityHint,
    }));
  }

  // 4. Score and sort by vibe preference
  const scored = candidates.map(p => ({
    place: p,
    score: computeScore(p, vibe, weather),
  }));

  // Apply slight randomization for "Regenerate" variety
  const rng = seededRandom(randomSeed ?? Date.now());
  scored.forEach(s => {
    s.score += rng() * 2; // small random bump 0-2
  });

  scored.sort((a, b) => b.score - a.score);

  // 5. Select stops ensuring category mix
  const selected = selectWithMix(scored, vibe, walkingBudget);

  if (selected.length === 0) {
    return emptyPlan(request, weather);
  }

  // 6. Order by nearest-neighbor walking heuristic
  const ordered = orderByNearestNeighbor(selected);

  // 7. Build itinerary timeline
  const stops = buildTimeline(ordered, startMinutes);

  // 8. Calculate totals
  const totalWalkMin = stops.reduce((sum, s) => sum + (s.walkToNextMin ?? 0), 0);
  const totalActivityMin = stops.reduce((sum, s) => sum + s.durationMin, 0);

  // 9. Generate "why now" explanations
  const stopsWithReasons = stops.map(s => ({
    ...s,
    whyNow: generateWhyNow(s.place, weather, vibe, startTime),
  }));

  const confidenceScore = calculateConfidence(stopsWithReasons, totalWalkMin, walkingBudget, totalActivityMin);

  return {
    id: generateId(),
    createdAt: new Date().toISOString(),
    inputs: request,
    weatherSnapshot: weather,
    stops: stopsWithReasons,
    totalWalkMin,
    totalActivityMin,
    confidenceScore,
    summary: generateSummary(stopsWithReasons, weather, neighborhood, vibe),
  };
}

function computeScore(place: Place, vibe: Vibe, weather: WeatherSnapshot): number {
  let score = place.popularityHint;

  switch (vibe) {
    case 'Relaxed':
      if (['cafe', 'bakery', 'park'].includes(place.category)) score += 3;
      if (place.tags.includes('cozy') || place.tags.includes('quiet')) score += 2;
      break;
    case 'Explore':
      if (['museum', 'viewpoint', 'gallery', 'canal-walk'].includes(place.category)) score += 3;
      if (place.tags.includes('historic') || place.tags.includes('unique')) score += 2;
      break;
    case 'Food-first':
      if (['cafe', 'bakery', 'restaurant', 'bar'].includes(place.category)) score += 4;
      if (place.tags.includes('gourmet') || place.tags.includes('local')) score += 2;
      break;
  }

  if (weather.isRainy && place.indoorOutdoor === 'indoor') score += 2;
  if (!weather.isRainy && !weather.isWindy && place.indoorOutdoor === 'outdoor') score += 1;

  return score;
}

function selectWithMix(
  scored: { place: Place; score: number }[],
  vibe: Vibe,
  walkingBudget: number,
): Place[] {
  const selected: Place[] = [];
  let totalDuration = 0;
  const maxStops = 5;
  const usedIds = new Set<string>();

  let hasFood = false;
  let hasCultural = false;

  // First pass: ensure at least 1 food and 1 cultural stop
  for (const { place } of scored) {
    if (selected.length >= 2) break;
    if (!hasFood && FOOD_CATEGORIES.includes(place.category)) {
      selected.push(place);
      usedIds.add(place.id);
      totalDuration += place.typicalDurationMin;
      hasFood = true;
    }
    if (!hasCultural && CULTURAL_CATEGORIES.includes(place.category)) {
      selected.push(place);
      usedIds.add(place.id);
      totalDuration += place.typicalDurationMin;
      hasCultural = true;
    }
  }

  // Fill remaining slots from top-scored, respecting time budget
  for (const { place } of scored) {
    if (selected.length >= maxStops) break;
    if (usedIds.has(place.id)) continue;
    if (totalDuration + place.typicalDurationMin > TARGET_ACTIVITY_MIN + 15) continue;

    selected.push(place);
    usedIds.add(place.id);
    totalDuration += place.typicalDurationMin;
  }

  // Ensure minimum 3 stops
  if (selected.length < 3) {
    for (const { place } of scored) {
      if (selected.length >= 3) break;
      if (usedIds.has(place.id)) continue;
      selected.push(place);
      usedIds.add(place.id);
    }
  }

  return selected;
}

function orderByNearestNeighbor(places: Place[]): Place[] {
  if (places.length <= 1) return places;

  const remaining = [...places];
  const ordered: Place[] = [remaining.shift()!];

  while (remaining.length > 0) {
    const current = ordered[ordered.length - 1];
    let nearestIdx = 0;
    let nearestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const dist = haversineDistance(current.lat, current.lng, remaining[i].lat, remaining[i].lng);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = i;
      }
    }

    ordered.push(remaining.splice(nearestIdx, 1)[0]);
  }

  return ordered;
}

function buildTimeline(places: Place[], startMinutes: number): ItineraryStop[] {
  const stops: ItineraryStop[] = [];
  let currentTime = startMinutes;

  for (let i = 0; i < places.length; i++) {
    const place = places[i];
    const arriveTime = minutesToTime(currentTime);
    const departMinutes = currentTime + place.typicalDurationMin;
    const departTime = minutesToTime(departMinutes);

    let walkToNextMin: number | null = null;
    if (i < places.length - 1) {
      const next = places[i + 1];
      const distKm = haversineDistance(place.lat, place.lng, next.lat, next.lng);
      walkToNextMin = Math.max(2, Math.round((distKm / WALKING_SPEED_KMH) * 60));
    }

    stops.push({
      place,
      arriveTime,
      departTime,
      durationMin: place.typicalDurationMin,
      whyNow: '',
      walkToNextMin,
    });

    currentTime = departMinutes + (walkToNextMin ?? 0);
  }

  return stops;
}

function generateWhyNow(place: Place, weather: WeatherSnapshot, vibe: Vibe, startTime: string): string {
  const reasons: string[] = [];

  if (weather.isRainy && place.indoorOutdoor === 'indoor') {
    reasons.push('Perfect for a rainy day – stay dry and cozy.');
  }
  if (!weather.isRainy && place.indoorOutdoor === 'outdoor') {
    reasons.push(`Great time to be outside – ${weather.temp}°C and ${weather.description}.`);
  }
  if (place.category === 'cafe' || place.category === 'bakery') {
    const hour = parseInt(startTime.split(':')[0]);
    if (hour < 11) reasons.push('Morning is prime time for coffee and fresh pastries.');
    else if (hour >= 14) reasons.push('Afternoon pick-me-up - you have earned a treat.');
  }
  if (place.category === 'museum' || place.category === 'gallery') {
    reasons.push('Early visits mean fewer crowds and a more personal experience.');
  }
  if (place.category === 'viewpoint') {
    if (!weather.isRainy) reasons.push('Clear enough for good views today.');
    else reasons.push('Worth a visit even on grey days – the architecture is impressive.');
  }
  if (place.tags.includes('food-market') || place.tags.includes('gourmet')) {
    reasons.push('A local food scene highlight – taste your way through Danish flavors.');
  }
  if (place.tags.includes('iconic') || place.tags.includes('colorful')) {
    reasons.push('An iconic Copenhagen experience not to be missed.');
  }
  if (place.tags.includes('hidden-gem')) {
    reasons.push('A hidden gem most tourists walk right past.');
  }

  if (reasons.length === 0) {
    reasons.push(`A great ${place.category.replace('-', ' ')} that fits your ${vibe.toLowerCase()} vibe.`);
  }

  return reasons.slice(0, 2).join(' ');
}

function generateSummary(stops: ItineraryStop[], weather: WeatherSnapshot, neighborhood: string, vibe: Vibe): string {
  const stopNames = stops.map(s => s.place.name).join(', ');
  const weatherNote = weather.isRainy
    ? 'Since it\'s rainy, we\'ve prioritized cozy indoor spots.'
    : weather.isWindy
      ? 'It\'s a bit windy, so we\'ve balanced indoor and outdoor stops.'
      : `The weather is ${weather.description} at ${weather.temp}°C – a nice mix of indoor and outdoor.`;

  return `Your ${vibe.toLowerCase()} 2-hour plan in ${neighborhood}: ${stopNames}. ${weatherNote}`;
}

function calculateConfidence(
  stops: ItineraryStop[],
  totalWalkMin: number,
  walkingBudget: number,
  totalActivityMin: number,
): number {
  let score = 1.0;
  if (stops.length < 3) score -= 0.3;
  if (totalWalkMin > walkingBudget) score -= 0.2;
  if (totalActivityMin < 60) score -= 0.2;
  if (totalActivityMin > 150) score -= 0.1;
  return Math.max(0.1, Math.min(1.0, parseFloat(score.toFixed(2))));
}

function emptyPlan(request: PlanRequest, weather: WeatherSnapshot): PlanResponse {
  return {
    id: generateId(),
    createdAt: new Date().toISOString(),
    inputs: request,
    weatherSnapshot: weather,
    stops: [],
    totalWalkMin: 0,
    totalActivityMin: 0,
    confidenceScore: 0,
    summary: `We couldn't find enough open places in ${request.neighborhood} right now. Try a different neighborhood or time.`,
  };
}

// Utility functions

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function isOpenAt(place: Place, timeMinutes: number, dayOfWeek: number): boolean {
  if (!place.openingHours.days.includes(dayOfWeek)) return false;
  const openMin = timeToMinutes(place.openingHours.open);
  const closeMin = timeToMinutes(place.openingHours.close);
  if (closeMin <= openMin) {
    // wraps midnight
    return timeMinutes >= openMin || timeMinutes <= closeMin;
  }
  return timeMinutes >= openMin && timeMinutes <= closeMin;
}

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
