import { Place, WeatherSnapshot, Vibe } from '../../types';

export function generateWhyNow(place: Place, weather: WeatherSnapshot, vibe: Vibe, startTime: string): string {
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
