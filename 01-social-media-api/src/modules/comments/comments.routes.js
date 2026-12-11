/**
 * Comments routes.
 * Nested under posts for creation/listing, and top-level for replies/delete.
 *
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth, optionalAuth } from '../../middleware/auth.js';
import * as controller from './comments.controller.js';
import { createCommentSchema, commentIdParams, postIdParams, listCommentsQuery } from './comments.schema.js';

export const postCommentsRouter = Router({ mergeParams: true });
postCommentsRouter.get('/', optionalAuth, validate({ params: postIdParams, query: listCommentsQuery }), asyncHandler(controller.listForPost));
postCommentsRouter.post('/', requireAuth, validate({ params: postIdParams, body: createCommentSchema }), asyncHandler(controller.create));

export const commentsRouter = Router();
commentsRouter.get('/:id/replies', optionalAuth, validate({ params: commentIdParams, query: listCommentsQuery }), asyncHandler(controller.listReplies));
commentsRouter.delete('/:id', requireAuth, validate({ params: commentIdParams }), asyncHandler(controller.remove));
