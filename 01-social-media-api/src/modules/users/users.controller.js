/**
 * Users controller.
 * Author: Frank Gyebi
 */
import * as usersService from './users.service.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export async function getByUsername(req, res) {
  const data = await usersService.getByUsername(req.params.username, req.user?.id);
  return sendSuccess(res, data);
}

export async function updateMe(req, res) {
  const data = await usersService.updateProfile(req.user.id, req.body);
  return sendSuccess(res, data);
}

export async function updateMyPrivacy(req, res) {
  const data = await usersService.updatePrivacy(req.user.id, req.body);
  return sendSuccess(res, data);
}

export async function search(req, res) {
  const { items, total, page, limit } = await usersService.searchUsers(req.query, req.user?.id);
  return sendPaginated(res, items, { page, limit, total });
}

export async function follow(req, res) {
  const data = await usersService.followUser(req.user.id, req.params.id);
  return sendSuccess(res, data, 201);
}

export async function unfollow(req, res) {
  const data = await usersService.unfollowUser(req.user.id, req.params.id);
  return sendSuccess(res, data);
}

export async function followers(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Math.min(Number(req.query.limit || 20), 100);
  const { items, total } = await usersService.listFollowers(req.params.id, { page, limit });
  return sendPaginated(res, items, { page, limit, total });
}

export async function following(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Math.min(Number(req.query.limit || 20), 100);
  const { items, total } = await usersService.listFollowing(req.params.id, { page, limit });
  return sendPaginated(res, items, { page, limit, total });
}
