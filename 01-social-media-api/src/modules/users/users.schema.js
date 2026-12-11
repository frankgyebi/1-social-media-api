/**
 * Users validation schemas.
 * Author: Frank Gyebi
 */
import { z } from 'zod';

export const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(60).optional(),
  bio: z.string().max(300).optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
  location: z.string().max(100).optional().nullable(),
  website: z.string().url().max(200).optional().nullable(),
});

export const updatePrivacySchema = z.object({
  profileVisibility: z.enum(['PUBLIC', 'FOLLOWERS', 'PRIVATE']).optional(),
  messagePermission: z.enum(['PUBLIC', 'FOLLOWERS', 'PRIVATE']).optional(),
  showEmail: z.boolean().optional(),
});

export const userIdParams = z.object({
  id: z.string().uuid(),
});

export const usernameParams = z.object({
  username: z.string().min(1).max(30),
});

export const listUsersQuery = z.object({
  q: z.string().optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
