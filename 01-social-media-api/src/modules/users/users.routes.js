/**
 * Users routes.
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth, optionalAuth } from '../../middleware/auth.js';
import * as controller from './users.controller.js';
import { updateProfileSchema, updatePrivacySchema, userIdParams, usernameParams, listUsersQuery } from './users.schema.js';

const router = Router();

router.get('/search', optionalAuth, validate({ query: listUsersQuery }), asyncHandler(controller.search));
router.patch('/me/profile', requireAuth, validate({ body: updateProfileSchema }), asyncHandler(controller.updateMe));
router.patch('/me/privacy', requireAuth, validate({ body: updatePrivacySchema }), asyncHandler(controller.updateMyPrivacy));
router.get('/:username/profile', optionalAuth, validate({ params: usernameParams }), asyncHandler(controller.getByUsername));
router.post('/:id/follow', requireAuth, validate({ params: userIdParams }), asyncHandler(controller.follow));
router.delete('/:id/follow', requireAuth, validate({ params: userIdParams }), asyncHandler(controller.unfollow));
router.get('/:id/followers', optionalAuth, validate({ params: userIdParams }), asyncHandler(controller.followers));
router.get('/:id/following', optionalAuth, validate({ params: userIdParams }), asyncHandler(controller.following));

export default router;
