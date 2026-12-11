/**
 * Socket.IO setup.
 * Handles real-time notification delivery.
 *
 * Author: Frank Gyebi
 */
import { Server } from 'socket.io';
import { logger } from '../config/logger.js';
import { verifyAccessToken } from '../utils/tokens.js';

let io = null;

export function initSocket(httpServer, { corsOrigin }) {
  io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace('Bearer ', '');
      if (!token) return next(new Error('Authentication required'));

      const payload = verifyAccessToken(token);
      if (payload.type !== 'access') return next(new Error('Invalid token'));
      socket.userId = payload.sub;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    // Each user joins their own room so we can target notifications.
    socket.join(`user:${socket.userId}`);
    logger.info({ userId: socket.userId, socketId: socket.id }, 'Socket connected');

    socket.on('disconnect', () => {
      logger.info({ userId: socket.userId, socketId: socket.id }, 'Socket disconnected');
    });
  });

  return io;
}

export function getIO() {
  return io;
}

export function emitToUser(userId, event, payload) {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, payload);
}
