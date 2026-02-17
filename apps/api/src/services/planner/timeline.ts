import { Place, ItineraryStop } from '../../types';
import { WalkTimeFn } from './types';
import { minutesToTime } from './walk-time';

/**
 * Build a timeline of itinerary stops from an ordered list of places.
 * Computes actual arrival/departure times including walking between stops.
 * If startLocation is provided, the walk time from that location to the first stop is included.
 */
export function buildTimeline(
  places: Place[],
  startMinutes: number,
  walkTimeFn: WalkTimeFn,
  startLocation?: { lat: number; lng: number },
): { stops: ItineraryStop[]; totalWalkMin: number; totalActivityMin: number } {
  const stops: ItineraryStop[] = [];
  let currentTime = startMinutes;
  let totalWalkMin = 0;
  let totalActivityMin = 0;

  // Walk from startLocation to first stop if provided
  if (startLocation && places.length > 0) {
    const firstPlace = places[0];
    const walkToFirst = walkTimeFn(startLocation.lat, startLocation.lng, firstPlace.lat, firstPlace.lng);
    currentTime += walkToFirst;
    totalWalkMin += walkToFirst;
  }

  for (let i = 0; i < places.length; i++) {
    const place = places[i];
    const arriveTime = minutesToTime(currentTime);
    const departMinutes = currentTime + place.typicalDurationMin;
    const departTime = minutesToTime(departMinutes);
    totalActivityMin += place.typicalDurationMin;

    let walkToNextMin: number | null = null;
    if (i < places.length - 1) {
      const next = places[i + 1];
      walkToNextMin = walkTimeFn(place.lat, place.lng, next.lat, next.lng);
      totalWalkMin += walkToNextMin;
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

  return { stops, totalWalkMin, totalActivityMin };
}
