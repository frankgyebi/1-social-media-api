/**
 * Moderation routes.
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import * as controller from './moderation.controller.js';
import { createReportSchema, reviewReportSchema, listReportsQuery, reportIdParams } from './moderation.schema.js';

const router = Router();

router.post('/reports', requireAuth, validate({ body: createReportSchema }), asyncHandler(controller.createReport));
router.get('/reports', requireAuth, requireRole('ADMIN', 'MODERATOR'), validate({ query: listReportsQuery }), asyncHandler(controller.listReports));
router.patch('/reports/:id', requireAuth, requireRole('ADMIN', 'MODERATOR'), validate({ params: reportIdParams, body: reviewReportSchema }), asyncHandler(controller.reviewReport));

export default router;
