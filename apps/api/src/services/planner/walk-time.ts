import { Place } from '../../types';
import { WalkTimeFn } from './types';

const WALKING_SPEED_KMH = 5;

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

/** Returns walking time in minutes between two coords */
export function walkTimeMinutes(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const distKm = haversineDistance(lat1, lng1, lat2, lng2);
  return Math.max(2, Math.round((distKm / WALKING_SPEED_KMH) * 60));
}

/** Creates a WalkTimeFn from the haversine-based calculator */
export const defaultWalkTimeFn: WalkTimeFn = walkTimeMinutes;

/** Check if a place is open at a specific time on a specific day */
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

/** Check if a place is open for the FULL duration of a visit */
export function isOpenForDuration(
  place: Place,
  arrivalMin: number,
  departureMin: number,
  dayOfWeek: number,
): boolean {
  if (!place.openingHours.days.includes(dayOfWeek)) return false;
  const openMin = timeToMinutes(place.openingHours.open);
  const closeMin = timeToMinutes(place.openingHours.close);

  if (closeMin <= openMin) {
    // wraps midnight: open from openMin..2400 and 0..closeMin
    if (arrivalMin >= openMin) {
      // arrival after open, departure could wrap midnight
      return departureMin >= arrivalMin || departureMin <= closeMin;
    }
    // arrival before closeMin (early morning wrap)
    return departureMin <= closeMin;
  }

  // Normal hours
  return arrivalMin >= openMin && departureMin <= closeMin;
}

export function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
