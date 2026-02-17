import { ItineraryStop, WeatherSnapshot, Vibe } from '../../types';

export function generateSummary(
  stops: ItineraryStop[],
  weather: WeatherSnapshot,
  neighborhood: string,
  vibe: Vibe,
): string {
  const stopNames = stops.map(s => s.place.name).join(', ');
  const weatherNote = weather.isRainy
    ? 'Since it\'s rainy, we\'ve prioritized cozy indoor spots.'
    : weather.isWindy
      ? 'It\'s a bit windy, so we\'ve balanced indoor and outdoor stops.'
      : `The weather is ${weather.description} at ${weather.temp}°C – a nice mix of indoor and outdoor.`;

  return `Your ${vibe.toLowerCase()} 2-hour plan in ${neighborhood}: ${stopNames}. ${weatherNote}`;
}
