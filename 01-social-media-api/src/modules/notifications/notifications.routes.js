/**
 * Notifications routes.
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import * as controller from './notifications.controller.js';
import { listNotificationsQuery, notificationIdParams } from './notifications.schema.js';

const router = Router();

router.use(requireAuth);
router.get('/', validate({ query: listNotificationsQuery }), asyncHandler(controller.list));
router.patch('/:id/read', validate({ params: notificationIdParams }), asyncHandler(controller.markRead));
router.post('/read-all', asyncHandler(controller.markAllRead));

export default router;
