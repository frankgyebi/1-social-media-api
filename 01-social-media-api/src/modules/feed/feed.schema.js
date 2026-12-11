/**
 * Feed validation schemas.
 * Author: Frank Gyebi
 */
import { z } from 'zod';

export const feedQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
