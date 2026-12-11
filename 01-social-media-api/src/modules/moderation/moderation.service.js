/**
 * Moderation service.
 * Author: Frank Gyebi
 */
import { prisma } from '../../database/prisma.js';
import { NotFoundError, BadRequestError } from '../../utils/errors.js';
import { logger } from '../../config/logger.js';

export async function createReport(reporterId, { targetType, targetId, reason, details }) {
  // Basic target existence check.
  if (targetType === 'POST') {
    const post = await prisma.post.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!post) throw new NotFoundError('Target post not found');
  } else if (targetType === 'COMMENT') {
    const comment = await prisma.comment.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!comment) throw new NotFoundError('Target comment not found');
  } else if (targetType === 'USER') {
    const user = await prisma.user.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!user) throw new NotFoundError('Target user not found');
    if (targetId === reporterId) throw new BadRequestError('You cannot report yourself');
  }

  const report = await prisma.report.create({
    data: {
      reporterId,
      targetType,
      targetId,
      reason,
      details,
      postId: targetType === 'POST' ? targetId : null,
      commentId: targetType === 'COMMENT' ? targetId : null,
    },
  });

  logger.info({ reportId: report.id, targetType, targetId }, 'Content report created');
  return report;
}

export async function listReports({ page, limit, status }) {
  const where = { ...(status ? { status } : {}) };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.report.findMany({
      where,
      include: {
        reporter: { select: { id: true, username: true } },
        reviewer: { select: { id: true, username: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.report.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function reviewReport(reportId, reviewerId, { status, note }) {
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) throw new NotFoundError('Report not found');

  const updated = await prisma.report.update({
    where: { id: reportId },
    data: {
      status,
      reviewedBy: reviewerId,
      details: note ? [report.details, `Moderator note: ${note}`].filter(Boolean).join('\n') : report.details,
    },
  });

  // Simple moderation action: if ACTIONED, soft-delete the target content.
  if (status === 'ACTIONED') {
    if (report.targetType === 'POST') {
      await prisma.post.updateMany({ where: { id: report.targetId }, data: { isDeleted: true } });
    } else if (report.targetType === 'COMMENT') {
      await prisma.comment.updateMany({ where: { id: report.targetId }, data: { isDeleted: true, content: '[removed by moderator]' } });
    } else if (report.targetType === 'USER') {
      // Deactivate user account for actioned user reports (moderation decision).
      await prisma.user.update({ where: { id: report.targetId }, data: { isActive: false } });
    }
    logger.warn({ reportId, targetType: report.targetType, targetId: report.targetId }, 'Moderation action applied');
  }

  return updated;
}
