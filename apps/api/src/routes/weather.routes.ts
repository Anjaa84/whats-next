import { Router } from 'express';
import { fetchWeather } from '../services/weather.service';

const router = Router();

router.get('/weather', async (_req, res) => {
  try {
    const weather = await fetchWeather();
    res.json(weather);
  } catch (error) {
    console.error('Weather fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

export default router;
