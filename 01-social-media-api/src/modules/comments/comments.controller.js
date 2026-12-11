/**
 * Comments controller.
 * Author: Frank Gyebi
 */
import * as service from './comments.service.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export async function create(req, res) {
  const comment = await service.createComment(req.params.postId, req.user.id, req.body);
  return sendSuccess(res, comment, 201);
}

export async function listForPost(req, res) {
  const { items, total, page, limit } = await service.listComments(req.params.postId, req.query);
  return sendPaginated(res, items, { page, limit, total });
}

export async function listReplies(req, res) {
  const { items, total, page, limit } = await service.listReplies(req.params.id, req.query);
  return sendPaginated(res, items, { page, limit, total });
}

export async function remove(req, res) {
  const result = await service.deleteComment(req.params.id, req.user);
  return sendSuccess(res, result);
}
