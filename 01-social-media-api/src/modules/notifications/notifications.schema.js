/**
 * Notifications validation schemas.
 * Author: Frank Gyebi
 */
import { z } from 'zod';

export const listNotificationsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  unreadOnly: z.coerce.boolean().optional().default(false),
});

export const notificationIdParams = z.object({
  id: z.string().uuid(),
});
