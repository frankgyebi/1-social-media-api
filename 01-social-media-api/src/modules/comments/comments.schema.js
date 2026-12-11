/**
 * Comment validation schemas.
 * Author: Frank Gyebi
 */
import { z } from 'zod';

export const createCommentSchema = z.object({
  content: z.string().min(1).max(2000),
  parentId: z.string().uuid().optional().nullable(),
});

export const commentIdParams = z.object({
  id: z.string().uuid(),
});

export const postIdParams = z.object({
  postId: z.string().uuid(),
});

export const listCommentsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
