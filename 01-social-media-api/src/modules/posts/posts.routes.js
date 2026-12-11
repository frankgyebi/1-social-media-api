/**
 * Posts routes.
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth, optionalAuth } from '../../middleware/auth.js';
import { upload } from '../../middleware/upload.js';
import * as controller from './posts.controller.js';
import { createPostSchema, updatePostSchema, postIdParams, listPostsQuery } from './posts.schema.js';

const router = Router();

router.get('/', optionalAuth, validate({ query: listPostsQuery }), asyncHandler(controller.list));
router.post('/', requireAuth, upload.single('media'), validate({ body: createPostSchema }), asyncHandler(controller.create));
router.get('/:id', optionalAuth, validate({ params: postIdParams }), asyncHandler(controller.getById));
router.patch('/:id', requireAuth, validate({ params: postIdParams, body: updatePostSchema }), asyncHandler(controller.update));
router.delete('/:id', requireAuth, validate({ params: postIdParams }), asyncHandler(controller.remove));
router.post('/:id/like', requireAuth, validate({ params: postIdParams }), asyncHandler(controller.like));
router.delete('/:id/like', requireAuth, validate({ params: postIdParams }), asyncHandler(controller.unlike));
router.get('/:id/likes', optionalAuth, validate({ params: postIdParams }), asyncHandler(controller.likes));

export default router;
