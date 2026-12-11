/**
 * Feed service.
 * Fan-out-on-read feed: fetch posts from followed users + self.
 * First page is cached in Redis for a short TTL.
 *
 * Author: Frank Gyebi
 */
import { prisma } from '../../database/prisma.js';
import { cacheGet, cacheSet } from '../../config/redis.js';

const FEED_TTL_SECONDS = 30;

export async function getFeed(userId, { page, limit }) {
  const cacheKey = `feed:${userId}:p${page}:l${limit}`;
  if (page === 1) {
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;
  }

  // Get IDs the user follows (including self).
  const follows = await prisma.follow.findMany({
    where: { followerId: userId },
    select: { followingId: true },
  });
  const authorIds = [userId, ...follows.map((f) => f.followingId)];

  const where = { authorId: { in: authorIds }, isDeleted: false };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.post.findMany({
      where,
      include: {
        author: {
          select: { id: true, username: true, profile: { select: { displayName: true, avatarUrl: true } } },
        },
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.post.count({ where }),
  ]);

  const result = { items, total, page, limit };
  if (page === 1) await cacheSet(cacheKey, result, FEED_TTL_SECONDS);
  return result;
}
