/**
 * Moderation/report validation schemas.
 * Author: Frank Gyebi
 */
import { z } from 'zod';

export const createReportSchema = z.object({
  targetType: z.enum(['POST', 'COMMENT', 'USER']),
  targetId: z.string().uuid(),
  reason: z.string().min(3).max(100),
  details: z.string().max(2000).optional(),
});

export const reviewReportSchema = z.object({
  status: z.enum(['REVIEWED', 'DISMISSED', 'ACTIONED']),
  note: z.string().max(500).optional(),
});

export const listReportsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['OPEN', 'REVIEWED', 'DISMISSED', 'ACTIONED']).optional(),
});

export const reportIdParams = z.object({
  id: z.string().uuid(),
});
