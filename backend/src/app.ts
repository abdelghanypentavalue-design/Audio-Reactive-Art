import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import path from 'path';
import { config, validateConfig } from './config/index.js';
import { globalRateLimiter } from './middleware/rateLimit.js';
import { sanitizeInput } from './middleware/validation.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import publicRoutes from './routes/public.routes.js';
import adminRoutes from './routes/admin.routes.js';

export function createApp(): express.Application {
  validateConfig();

  const app = express();

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(compression());
  app.use(cors({
    origin: config.corsOrigins,
    credentials: true,
  }));
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));
  app.use(sanitizeInput);
  app.use(globalRateLimiter);

  app.use('/uploads', express.static(path.resolve('uploads'), {
    maxAge: config.isProduction ? '7d' : 0,
  }));

  app.use('/api', publicRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
