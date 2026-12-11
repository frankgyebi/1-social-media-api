/**
 * Comments service.
 * Author: Frank Gyebi
 */
import { prisma } from '../../database/prisma.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../utils/errors.js';
import { createNotification } from '../notifications/notifications.service.js';

const COMMENT_INCLUDE = {
  author: {
    select: { id: true, username: true, profile: { select: { displayName: true, avatarUrl: true } } },
  },
  _count: { select: { replies: true } },
};

export async function createComment(postId, authorId, { content, parentId = null }) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true, authorId: true, isDeleted: true } });
  if (!post || post.isDeleted) throw new NotFoundError('Post not found');

  let parent = null;
  if (parentId) {
    parent = await prisma.comment.findUnique({ where: { id: parentId }, select: { id: true, postId: true, authorId: true, isDeleted: true } });
    if (!parent || parent.isDeleted) throw new NotFoundError('Parent comment not found');
    if (parent.postId !== postId) throw new BadRequestError('Parent comment does not belong to this post');
  }

  const comment = await prisma.comment.create({
    data: { postId, authorId, parentId, content },
    include: COMMENT_INCLUDE,
  });

  // Notify post author on top-level comments.
  if (!parentId) {
    await createNotification({
      userId: post.authorId,
      actorId: authorId,
      type: 'COMMENT',
      title: 'New comment',
      body: 'Someone commented on your post.',
      data: { postId, commentId: comment.id },
    });
  } else {
    // Notify parent comment author on reply.
    await createNotification({
      userId: parent.authorId,
      actorId: authorId,
      type: 'REPLY',
      title: 'New reply',
      body: 'Someone replied to your comment.',
      data: { postId, commentId: comment.id, parentId },
    });
  }

  return comment;
}

export async function listComments(postId, { page, limit }) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) throw new NotFoundError('Post not found');

  const where = { postId, parentId: null, isDeleted: false };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.comment.findMany({
      where,
      include: {
        ...COMMENT_INCLUDE,
        replies: {
          where: { isDeleted: false },
          include: COMMENT_INCLUDE,
          orderBy: { createdAt: 'asc' },
          take: 5, // preview; clients can fetch more via replies endpoint
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.comment.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function listReplies(commentId, { page, limit }) {
  const parent = await prisma.comment.findUnique({ where: { id: commentId }, select: { id: true } });
  if (!parent) throw new NotFoundError('Comment not found');

  const where = { parentId: commentId, isDeleted: false };
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.comment.findMany({ where, include: COMMENT_INCLUDE, orderBy: { createdAt: 'asc' }, skip, take: limit }),
    prisma.comment.count({ where }),
  ]);
  return { items, total, page, limit };
}

export async function deleteComment(commentId, user) {
  const comment = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!comment || comment.isDeleted) throw new NotFoundError('Comment not found');

  const isOwner = comment.authorId === user.id;
  const isMod = ['ADMIN', 'MODERATOR'].includes(user.role);
  if (!isOwner && !isMod) throw new ForbiddenError('You cannot delete this comment');

  await prisma.comment.update({ where: { id: commentId }, data: { isDeleted: true, content: '[deleted]' } });
  return { message: 'Comment deleted' };
}
