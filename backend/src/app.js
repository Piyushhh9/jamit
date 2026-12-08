import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { authRoutes } from './routes/authRoutes.js';
import { pool } from './config/database.js';

export function createApp() {
  const app = express();

  const allowedOrigins = new Set([
    env.FRONTEND_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  app.disable('x-powered-by');

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check
  app.get(['/health', '/api/health'], async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({
        success: true,
        service: 'jammit-backend',
        status: 'healthy',
        database: 'connected',
      });
    } catch {
      res.status(503).json({
        success: false,
        service: 'jammit-backend',
        status: 'degraded',
        database: 'disconnected',
      });
    }
  });

  // Auth Routes
  app.use('/api/auth', authRoutes);

  // 404 Handler
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested API route was not found.',
      },
    });
  });

  // Centralized Error Handler
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    const code = err.code || 'INTERNAL_SERVER_ERROR';
    const message = err.message || 'An unexpected error occurred. Please try again.';

    if (env.NODE_ENV !== 'production' && status === 500) {
      console.error('[SERVER ERROR]', err);
    }

    res.status(status).json({
      success: false,
      error: {
        code,
        message,
        details: err.details || {},
      },
    });
  });

  return app;
}

export const app = createApp();

