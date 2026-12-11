/**
 * Moderation controller.
 * Author: Frank Gyebi
 */
import * as service from './moderation.service.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export async function createReport(req, res) {
  const data = await service.createReport(req.user.id, req.body);
  return sendSuccess(res, data, 201);
}

export async function listReports(req, res) {
  const { items, total, page, limit } = await service.listReports(req.query);
  return sendPaginated(res, items, { page, limit, total });
}

export async function reviewReport(req, res) {
  const data = await service.reviewReport(req.params.id, req.user.id, req.body);
  return sendSuccess(res, data);
}
