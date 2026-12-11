/**
 * Express app setup.
 * Author: Frank Gyebi
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import path from 'path';

import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { swaggerSpec } from './config/swagger.js';
import routes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';

export const app = express();

app.set('trust proxy', 1);

// Security & parsing
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(
  pinoHttp({
    logger,
    autoLogging: env.NODE_ENV !== 'test',
  })
);

// Static files for local uploads
app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));

// Health
app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', service: 'social-media-api' } });
});

app.get('/health/ready', async (_req, res) => {
  // Readiness check: verify DB is reachable.
  try {
    const { prisma } = await import('./database/prisma.js');
    await prisma.$queryRaw`SELECT 1`;
    res.json({ success: true, data: { status: 'ready' } });
  } catch (err) {
    res.status(503).json({ success: false, error: { code: 'NOT_READY', message: 'Database not ready' } });
  }
});

// Docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));

// API
app.use('/api/v1', apiLimiter, routes);

// Errors
app.use(notFoundHandler);
app.use(errorHandler);
