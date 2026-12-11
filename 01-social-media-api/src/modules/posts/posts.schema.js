/**
 * Post validation schemas.
 * Author: Frank Gyebi
 */
import { z } from 'zod';

export const createPostSchema = z.object({
  content: z.string().min(1).max(5000),
  mediaUrl: z.string().url().optional().nullable(),
  mediaType: z.enum(['image', 'video']).optional().nullable(),
});

export const updatePostSchema = z.object({
  content: z.string().min(1).max(5000).optional(),
  mediaUrl: z.string().url().optional().nullable(),
  mediaType: z.enum(['image', 'video']).optional().nullable(),
}).refine((d) => Object.keys(d).length > 0, { message: 'At least one field must be provided' });

export const postIdParams = z.object({
  id: z.string().uuid(),
});

export const listPostsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  authorId: z.string().uuid().optional(),
  q: z.string().max(100).optional(),
});
