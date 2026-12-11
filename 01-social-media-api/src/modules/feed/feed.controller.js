/**
 * Feed controller.
 * Author: Frank Gyebi
 */
import * as feedService from './feed.service.js';
import { sendPaginated } from '../../utils/response.js';

export async function getFeed(req, res) {
  const { items, total, page, limit } = await feedService.getFeed(req.user.id, req.query);
  return sendPaginated(res, items, { page, limit, total });
}
