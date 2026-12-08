import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { pool } from './config/database.js';
import { authRoutes } from './routes/authRoutes.js';
import { referenceRoutes } from './routes/referenceRoutes.js';
import { profileRoutes } from './routes/profileRoutes.js';
import { studioRoutes } from './routes/studioRoutes.js';
import { jamRoutes } from './routes/jamRoutes.js';
import { tutorRoutes } from './routes/tutorRoutes.js';
import { bandRoutes } from './routes/bandRoutes.js';
import { cafeRoutes } from './routes/cafeRoutes.js';
import { paymentRoutes } from './routes/paymentRoutes.js';
import { reviewRoutes } from './routes/reviewRoutes.js';
import { notificationRoutes } from './routes/notificationRoutes.js';
import { uploadRoutes } from './routes/uploadRoutes.js';

export function createApp() {
  const app = express();

  const extraOrigins = String(process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const allowedOrigins = new Set([
    env.FRONTEND_URL,
    ...(process.env.RAILWAY_PUBLIC_DOMAIN ? [`https://${process.env.RAILWAY_PUBLIC_DOMAIN}`] : []),
    ...extraOrigins,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  app.set('trust proxy', 1);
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
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        if (req.originalUrl?.startsWith('/api/payments/webhook')) {
          req.rawBody = buf.toString('utf8');
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded media files
  app.use('/uploads', express.static(env.UPLOAD_DIR));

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

  // Core API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/reference', referenceRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/studios', studioRoutes);
  app.use('/api/jams', jamRoutes);
  app.use('/api/tutors', tutorRoutes);
  app.use('/api/bands', bandRoutes);
  app.use('/api/cafes', cafeRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/uploads', uploadRoutes);

  // API 404 Handler (keep SPA routes falling through to Vite build)
  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested API route was not found.',
      },
    });
  });

  // Serve built React frontend in production (single-service deploy support)
  const indexHtmlPath = path.join(env.DIST_DIR, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(env.DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      return res.sendFile(indexHtmlPath);
    });
  }

  // Fallback 404 Handler when frontend build isn't present
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested resource was not found.',
      },
    });
  });

  // Centralized Error Handler
  app.use((err, _req, res, _next) => {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        error: {
          code: 'DUPLICATE_ENTRY',
          message: 'A record with this unique value already exists.',
          details: {},
        },
      });
    }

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
