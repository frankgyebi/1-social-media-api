/**
 * Notifications controller.
 * Author: Frank Gyebi
 */
import * as service from './notifications.service.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export async function list(req, res) {
  const { items, total, page, limit, unreadCount } = await service.listNotifications(req.user.id, req.query);
  return res.status(200).json({
    success: true,
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, unreadCount },
  });
}

export async function markRead(req, res) {
  const data = await service.markRead(req.user.id, req.params.id);
  return sendSuccess(res, data);
}

export async function markAllRead(req, res) {
  const data = await service.markAllRead(req.user.id);
  return sendSuccess(res, data);
}
