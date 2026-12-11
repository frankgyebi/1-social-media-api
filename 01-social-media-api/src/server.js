/**
 * Server entry point.
 * Author: Frank Gyebi
 */
import http from 'http';
import { app } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDb, disconnectDb } from './database/prisma.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { initSocket } from './sockets/index.js';

async function start() {
  await connectDb();
  logger.info('Database connected');

  await connectRedis();

  const server = http.createServer(app);
  initSocket(server, { corsOrigin: env.CLIENT_URL });

  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Social Media API running');
    logger.info(`API docs: http://localhost:${env.PORT}/api-docs`);
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down');
    server.close(async () => {
      await disconnectRedis();
      await disconnectDb();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
