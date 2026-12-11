/**
 * Auth routes.
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import * as controller from './auth.controller.js';
import { registerSchema, loginSchema, refreshSchema, logoutSchema } from './auth.schema.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(controller.register));
router.post('/login', authLimiter, validate({ body: loginSchema }), asyncHandler(controller.login));
router.post('/refresh', authLimiter, validate({ body: refreshSchema }), asyncHandler(controller.refresh));
router.post('/logout', requireAuth, validate({ body: logoutSchema }), asyncHandler(controller.logout));
router.post('/logout-all', requireAuth, asyncHandler(controller.logoutAll));
router.get('/me', requireAuth, asyncHandler(controller.me));

export default router;
