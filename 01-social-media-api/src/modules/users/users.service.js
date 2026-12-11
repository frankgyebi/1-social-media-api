/**
 * Users service.
 * Author: Frank Gyebi
 */
import { prisma } from '../../database/prisma.js';
import { NotFoundError, BadRequestError, ConflictError, ForbiddenError } from '../../utils/errors.js';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis.js';
import { createNotification } from '../notifications/notifications.service.js';

const PUBLIC_USER_SELECT = {
  id: true,
  username: true,
  role: true,
  createdAt: true,
  profile: { select: { displayName: true, bio: true, avatarUrl: true, location: true, website: true } },
};

export async function getByUsername(username, viewerId) {
  const user = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    include: {
      profile: true,
      privacy: true,
      _count: { select: { followers: true, following: true, posts: true } },
    },
  });
  if (!user || !user.isActive) throw new NotFoundError('User not found');

  const isOwner = viewerId === user.id;
  const isFollowing = viewerId
    ? !!(await prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: viewerId, followingId: user.id } },
        select: { id: true },
      }))
    : false;

  const visibility = user.privacy?.profileVisibility || 'PUBLIC';
  const canViewFull = isOwner || visibility === 'PUBLIC' || (visibility === 'FOLLOWERS' && isFollowing);

  if (!canViewFull && visibility === 'PRIVATE') {
    return {
      id: user.id,
      username: user.username,
      profile: { displayName: user.profile?.displayName, avatarUrl: user.profile?.avatarUrl },
      isPrivate: true,
      isFollowing,
      counts: user._count,
    };
  }

  return {
    id: user.id,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    profile: user.profile,
    privacy: isOwner ? user.privacy : undefined,
    isFollowing,
    counts: user._count,
  };
}

export async function updateProfile(userId, data) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw new NotFoundError('User not found');

  const profile = await prisma.profile.upsert({
    where: { userId },
    update: data,
    create: { userId, displayName: data.displayName || 'User', ...data },
  });

  await cacheDel(`user:profile:${userId}`);
  return profile;
}

export async function updatePrivacy(userId, data) {
  const privacy = await prisma.privacySetting.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
  });
  return privacy;
}

export async function searchUsers({ q, page, limit }, viewerId) {
  const skip = (page - 1) * limit;
  const where = q
    ? {
        isActive: true,
        OR: [
          { username: { contains: q.toLowerCase(), mode: 'insensitive' } },
          { profile: { displayName: { contains: q, mode: 'insensitive' } } },
        ],
      }
    : { isActive: true };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: PUBLIC_USER_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function followUser(followerId, targetUserId) {
  if (followerId === targetUserId) throw new BadRequestError('You cannot follow yourself');

  const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true, isActive: true } });
  if (!target || !target.isActive) throw new NotFoundError('User not found');

  try {
    const follow = await prisma.follow.create({
      data: { followerId, followingId: targetUserId },
    });

    await createNotification({
      userId: targetUserId,
      actorId: followerId,
      type: 'FOLLOW',
      title: 'New follower',
      body: 'Someone started following you.',
      data: { followerId },
    });

    await cacheDel(`feed:${followerId}`);
    return follow;
  } catch (err) {
    if (err.code === 'P2002') throw new ConflictError('You already follow this user');
    throw err;
  }
}

export async function unfollowUser(followerId, targetUserId) {
  const existing = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId, followingId: targetUserId } },
  });
  if (!existing) throw new NotFoundError('Follow relationship not found');

  await prisma.follow.delete({ where: { id: existing.id } });
  await cacheDel(`feed:${followerId}`);
  return { message: 'Unfollowed' };
}

export async function listFollowers(userId, { page, limit }) {
  const skip = (page - 1) * limit;
  const where = { followingId: userId };
  const [items, total] = await Promise.all([
    prisma.follow.findMany({
      where,
      include: { follower: { select: PUBLIC_USER_SELECT } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.follow.count({ where }),
  ]);
  return { items: items.map((f) => f.follower), total, page, limit };
}

export async function listFollowing(userId, { page, limit }) {
  const skip = (page - 1) * limit;
  const where = { followerId: userId };
  const [items, total] = await Promise.all([
    prisma.follow.findMany({
      where,
      include: { following: { select: PUBLIC_USER_SELECT } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.follow.count({ where }),
  ]);
  return { items: items.map((f) => f.following), total, page, limit };
}
