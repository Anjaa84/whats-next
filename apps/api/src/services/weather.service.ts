import { WeatherSnapshot } from '../types';

const COPENHAGEN_LAT = 55.6761;
const COPENHAGEN_LNG = 12.5683;

let cachedWeather: { data: WeatherSnapshot; expiresAt: number } | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export async function fetchWeather(): Promise<WeatherSnapshot> {
  if (cachedWeather && Date.now() < cachedWeather.expiresAt) {
    return cachedWeather.data;
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;

  if (!apiKey || apiKey === 'your_openweathermap_api_key_here') {
    return getFallbackWeather();
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${COPENHAGEN_LAT}&lon=${COPENHAGEN_LNG}&appid=${apiKey}&units=metric`;
    const response = await fetch(url);

    if (!response.ok) {
      console.warn(`Weather API returned ${response.status}, using fallback`);
      return getFallbackWeather();
    }

    const data = await response.json() as any;
    const weatherMain = data.weather?.[0]?.main?.toLowerCase() ?? '';

    const snapshot: WeatherSnapshot = {
      temp: Math.round(data.main.temp),
      feelsLike: Math.round(data.main.feels_like),
      description: data.weather?.[0]?.description ?? 'unknown',
      icon: data.weather?.[0]?.icon ?? '01d',
      windSpeed: data.wind?.speed ?? 0,
      isRainy: ['rain', 'drizzle', 'thunderstorm'].includes(weatherMain),
      isWindy: (data.wind?.speed ?? 0) > 8,
      humidity: data.main?.humidity ?? 0,
      fetchedAt: new Date().toISOString(),
    };

    cachedWeather = { data: snapshot, expiresAt: Date.now() + CACHE_TTL_MS };
    return snapshot;
  } catch (error) {
    console.warn('Failed to fetch weather, using fallback:', error);
    return getFallbackWeather();
  }
}

function getFallbackWeather(): WeatherSnapshot {
  return {
    temp: 8,
    feelsLike: 5,
    description: 'partly cloudy',
    icon: '02d',
    windSpeed: 4,
    isRainy: false,
    isWindy: false,
    humidity: 70,
    fetchedAt: new Date().toISOString(),
  };
}
