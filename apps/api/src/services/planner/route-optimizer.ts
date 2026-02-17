import { Place } from '../../types';
import { WalkTimeFn } from './types';

/**
 * 2-opt local search to reduce total walking time.
 * For 3-5 stops, converges in 1-2 iterations.
 * Returns a new array with optimized order.
 */
export function twoOptOptimize(places: Place[], walkTimeFn: WalkTimeFn): Place[] {
  if (places.length <= 2) return [...places];

  let route = [...places];
  let improved = true;

  while (improved) {
    improved = false;
    for (let i = 0; i < route.length - 1; i++) {
      for (let j = i + 2; j < route.length; j++) {
        const delta = twoOptDelta(route, i, j, walkTimeFn);
        if (delta < -0.001) { // negative delta means improvement
          // Reverse the segment between i+1 and j (inclusive)
          route = twoOptSwap(route, i + 1, j);
          improved = true;
        }
      }
    }
  }

  return route;
}

/** Calculate the change in total walk time if we reverse segment [i+1..j] */
function twoOptDelta(route: Place[], i: number, j: number, walkTimeFn: WalkTimeFn): number {
  const n = route.length;

  // Current edges: (i, i+1) and (j, j+1 if exists)
  const currentCost =
    walkTimeFn(route[i].lat, route[i].lng, route[i + 1].lat, route[i + 1].lng) +
    (j + 1 < n
      ? walkTimeFn(route[j].lat, route[j].lng, route[j + 1].lat, route[j + 1].lng)
      : 0);

  // New edges after reversing: (i, j) and (i+1, j+1 if exists)
  const newCost =
    walkTimeFn(route[i].lat, route[i].lng, route[j].lat, route[j].lng) +
    (j + 1 < n
      ? walkTimeFn(route[i + 1].lat, route[i + 1].lng, route[j + 1].lat, route[j + 1].lng)
      : 0);

  return newCost - currentCost;
}

/** Reverse segment [i..j] in the route */
function twoOptSwap(route: Place[], i: number, j: number): Place[] {
  const newRoute = [...route];
  let left = i;
  let right = j;
  while (left < right) {
    [newRoute[left], newRoute[right]] = [newRoute[right], newRoute[left]];
    left++;
    right--;
  }
  return newRoute;
}

/** Calculate total walking time for an ordered route */
export function totalWalkTime(places: Place[], walkTimeFn: WalkTimeFn): number {
  let total = 0;
  for (let i = 0; i < places.length - 1; i++) {
    total += walkTimeFn(places[i].lat, places[i].lng, places[i + 1].lat, places[i + 1].lng);
  }
  return total;
}
