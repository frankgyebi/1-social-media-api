/**
 * Feed routes.
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import * as controller from './feed.controller.js';
import { feedQuerySchema } from './feed.schema.js';

const router = Router();
router.get('/', requireAuth, validate({ query: feedQuerySchema }), asyncHandler(controller.getFeed));
export default router;
