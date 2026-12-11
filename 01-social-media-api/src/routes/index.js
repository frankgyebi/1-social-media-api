/**
 * API route aggregator.
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import userRoutes from '../modules/users/users.routes.js';
import postRoutes from '../modules/posts/posts.routes.js';
import { postCommentsRouter, commentsRouter } from '../modules/comments/comments.routes.js';
import feedRoutes from '../modules/feed/feed.routes.js';
import notificationRoutes from '../modules/notifications/notifications.routes.js';
import moderationRoutes from '../modules/moderation/moderation.routes.js';
import uploadRoutes from '../modules/uploads/uploads.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/posts', postRoutes);
router.use('/posts/:postId/comments', postCommentsRouter);
router.use('/comments', commentsRouter);
router.use('/feed', feedRoutes);
router.use('/notifications', notificationRoutes);
router.use('/moderation', moderationRoutes);
router.use('/uploads', uploadRoutes);

export default router;
