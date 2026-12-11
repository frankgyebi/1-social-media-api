/**
 * Centralized error handler.
 * Author: Frank Gyebi
 */
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(err, req, res, _next) {
  const isOperational = err.isOperational === true;
  const statusCode = isOperational ? err.statusCode : 500;
  const code = isOperational ? err.code : 'INTERNAL_ERROR';

  if (!isOperational) {
    logger.error({ err, path: req.originalUrl, method: req.method }, 'Unhandled error');
  } else {
    logger.warn({ code, message: err.message, path: req.originalUrl }, 'Request error');
  }

  const payload = {
    success: false,
    error: {
      code,
      message: isOperational ? err.message : 'An unexpected error occurred',
      ...(err.details ? { details: err.details } : {}),
    },
  };

  if (env.NODE_ENV === 'development' && !isOperational) {
    payload.error.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}
