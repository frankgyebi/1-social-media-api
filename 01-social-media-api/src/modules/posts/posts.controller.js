/**
 * Posts controller.
 * Author: Frank Gyebi
 */
import * as postsService from './posts.service.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';
import { mediaUrlFor } from '../../middleware/upload.js';

export async function create(req, res) {
  // If a file was uploaded via multipart, prefer it.
  const payload = { ...req.body };
  if (req.file) {
    payload.mediaUrl = `${req.protocol}://${req.get('host')}${mediaUrlFor(req.file)}`;
    payload.mediaType = req.file.mimetype.startsWith('video/') ? 'video' : 'image';
  }
  const post = await postsService.createPost(req.user.id, payload);
  return sendSuccess(res, post, 201);
}

export async function getById(req, res) {
  const post = await postsService.getPostById(req.params.id, req.user?.id);
  return sendSuccess(res, post);
}

export async function list(req, res) {
  const { items, total, page, limit } = await postsService.listPosts(req.query);
  return sendPaginated(res, items, { page, limit, total });
}

export async function update(req, res) {
  const post = await postsService.updatePost(req.params.id, req.user.id, req.body);
  return sendSuccess(res, post);
}

export async function remove(req, res) {
  const result = await postsService.deletePost(req.params.id, req.user);
  return sendSuccess(res, result);
}

export async function like(req, res) {
  const data = await postsService.likePost(req.params.id, req.user.id);
  return sendSuccess(res, data, 201);
}

export async function unlike(req, res) {
  const data = await postsService.unlikePost(req.params.id, req.user.id);
  return sendSuccess(res, data);
}

export async function likes(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Math.min(Number(req.query.limit || 20), 100);
  const { items, total } = await postsService.listLikes(req.params.id, { page, limit });
  return sendPaginated(res, items, { page, limit, total });
}
