/**
 * Notifications service.
 * Creates notifications and supports listing/marking read.
 *
 * Author: Frank Gyebi
 */
import { prisma } from '../../database/prisma.js';
import { NotFoundError, ForbiddenError } from '../../utils/errors.js';
import { emitToUser } from '../../sockets/index.js';

export async function createNotification({ userId, actorId = null, type, title, body, data = null }) {
  // Don't notify users about their own actions.
  if (actorId && actorId === userId) return null;

  const notification = await prisma.notification.create({
    data: { userId, actorId, type, title, body, data },
  });

  // Real-time push (no-op if sockets not initialized).
  emitToUser(userId, 'notification:new', {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    data: notification.data,
    isRead: notification.isRead,
    createdAt: notification.createdAt,
  });

  return notification;
}

export async function listNotifications(userId, { page, limit, unreadOnly }) {
  const where = { userId, ...(unreadOnly ? { isRead: false } : {}) };
  const skip = (page - 1) * limit;

  const [items, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        actor: { select: { id: true, username: true, profile: { select: { displayName: true, avatarUrl: true } } } },
      },
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return { items, total, page, limit, unreadCount };
}

export async function markRead(userId, notificationId) {
  const notif = await prisma.notification.findUnique({ where: { id: notificationId } });
  if (!notif) throw new NotFoundError('Notification not found');
  if (notif.userId !== userId) throw new ForbiddenError('Cannot modify this notification');

  return prisma.notification.update({ where: { id: notificationId }, data: { isRead: true } });
}

export async function markAllRead(userId) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { updated: result.count };
}
