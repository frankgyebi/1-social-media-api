/**
 * Pino logger.
 * Author: Frank Gyebi
 */
import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : (process.env.LOG_LEVEL || 'info'),
  base: { service: 'social-media-api' },
  timestamp: pino.stdTimeFunctions.isoTime,
});
