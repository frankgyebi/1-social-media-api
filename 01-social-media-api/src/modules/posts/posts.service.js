/**
 * Posts service.
 * Author: Frank Gyebi
 */
import { prisma } from '../../database/prisma.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../../utils/errors.js';
import { cacheDel } from '../../config/redis.js';
import { createNotification } from '../notifications/notifications.service.js';

const POST_INCLUDE = {
  author: {
    select: {
      id: true,
      username: true,
      profile: { select: { displayName: true, avatarUrl: true } },
    },
  },
  _count: { select: { likes: true, comments: true } },
};

export async function createPost(authorId, data) {
  const post = await prisma.post.create({
    data: {
      authorId,
      content: data.content,
      mediaUrl: data.mediaUrl || null,
      mediaType: data.mediaType || null,
    },
    include: POST_INCLUDE,
  });

  // Invalidate feed caches for followers (best-effort; keys are short-lived anyway).
  await cacheDel(`feed:${authorId}`);
  return post;
}

export async function getPostById(postId, viewerId) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: POST_INCLUDE,
  });
  if (!post || post.isDeleted) throw new NotFoundError('Post not found');

  let likedByMe = false;
  if (viewerId) {
    const like = await prisma.like.findUnique({
      where: { userId_postId: { userId: viewerId, postId } },
      select: { id: true },
    });
    likedByMe = !!like;
  }

  return { ...post, likedByMe };
}

export async function listPosts({ page, limit, authorId, q }) {
  const where = {
    isDeleted: false,
    ...(authorId ? { authorId } : {}),
    ...(q ? { content: { contains: q, mode: 'insensitive' } } : {}),
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.post.findMany({
      where,
      include: POST_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.post.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function updatePost(postId, userId, data) {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post || post.isDeleted) throw new NotFoundError('Post not found');
  if (post.authorId !== userId) throw new ForbiddenError('You can only edit your own posts');

  return prisma.post.update({
    where: { id: postId },
    data,
    include: POST_INCLUDE,
  });
}

export async function deletePost(postId, user) {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post || post.isDeleted) throw new NotFoundError('Post not found');

  const isOwner = post.authorId === user.id;
  const isMod = ['ADMIN', 'MODERATOR'].includes(user.role);
  if (!isOwner && !isMod) throw new ForbiddenError('You cannot delete this post');

  // Soft delete to preserve report/comment integrity.
  await prisma.post.update({ where: { id: postId }, data: { isDeleted: true } });
  return { message: 'Post deleted' };
}

export async function likePost(postId, userId) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true, isDeleted: true },
  });
  if (!post || post.isDeleted) throw new NotFoundError('Post not found');

  try {
    const like = await prisma.like.create({ data: { postId, userId } });

    await createNotification({
      userId: post.authorId,
      actorId: userId,
      type: 'LIKE',
      title: 'New like',
      body: 'Someone liked your post.',
      data: { postId },
    });

    return like;
  } catch (err) {
    if (err.code === 'P2002') throw new ConflictError('You already liked this post');
    throw err;
  }
}

export async function unlikePost(postId, userId) {
  const existing = await prisma.like.findUnique({
    where: { userId_postId: { userId, postId } },
  });
  if (!existing) throw new NotFoundError('Like not found');
  await prisma.like.delete({ where: { id: existing.id } });
  return { message: 'Post unliked' };
}

export async function listLikes(postId, { page, limit }) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) throw new NotFoundError('Post not found');

  const skip = (page - 1) * limit;
  const where = { postId };
  const [items, total] = await Promise.all([
    prisma.like.findMany({
      where,
      include: {
        user: { select: { id: true, username: true, profile: { select: { displayName: true, avatarUrl: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.like.count({ where }),
  ]);

  return { items: items.map((l) => l.user), total, page, limit };
}
