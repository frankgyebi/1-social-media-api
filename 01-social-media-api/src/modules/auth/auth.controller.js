/**
 * Auth controller.
 * Author: Frank Gyebi
 */
import * as authService from './auth.service.js';
import { sendSuccess } from '../../utils/response.js';

export async function register(req, res) {
  const result = await authService.register(req.body);
  return sendSuccess(res, result, 201);
}

export async function login(req, res) {
  const result = await authService.login(req.body);
  return sendSuccess(res, result);
}

export async function refresh(req, res) {
  const result = await authService.refresh(req.body);
  return sendSuccess(res, result);
}

export async function logout(req, res) {
  await authService.logout({ refreshToken: req.body.refreshToken, userId: req.user.id });
  return sendSuccess(res, { message: 'Logged out' });
}

export async function logoutAll(req, res) {
  await authService.logoutAll(req.user.id);
  return sendSuccess(res, { message: 'All sessions revoked' });
}

export async function me(req, res) {
  const user = await authService.getMe(req.user.id);
  return sendSuccess(res, user);
}
