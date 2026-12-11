/**
 * Upload routes.
 * Handles direct media uploads and returns a URL.
 *
 * Author: Frank Gyebi
 */
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { upload, mediaUrlFor } from '../../middleware/upload.js';
import { sendSuccess } from '../../utils/response.js';
import { BadRequestError } from '../../utils/errors.js';

const router = Router();

router.post('/media', requireAuth, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new BadRequestError('No file uploaded');
  const url = `${req.protocol}://${req.get('host')}${mediaUrlFor(req.file)}`;
  return sendSuccess(res, {
    url,
    mimeType: req.file.mimetype,
    size: req.file.size,
    filename: req.file.filename,
  }, 201);
}));

export default router;
