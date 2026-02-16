import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { initFirebase } from './services/firebase.service';
import healthRoutes from './routes/health.routes';
import weatherRoutes from './routes/weather.routes';
import planRoutes from './routes/plan.routes';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: ['http://localhost:4200', 'http://localhost:5000'],
  credentials: true,
}));
app.use(express.json());

// Initialize Firebase
try {
  initFirebase();
  console.log('Firebase initialized');
} catch (err) {
  console.warn('Firebase initialization failed, running in local-only mode:', err);
}

// Routes
app.use('/api', healthRoutes);
app.use('/api', weatherRoutes);
app.use('/api', planRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`RightNow API running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});

export default app;
