import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../src/database/prisma.js', () => {
  function modelMock() {
    return {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
      count: vi.fn(),
      upsert: vi.fn(),
    };
  }
  const prisma = {
    user: modelMock(),
    profile: modelMock(),
    privacySetting: modelMock(),
    refreshToken: modelMock(),
    follow: modelMock(),
    post: modelMock(),
    comment: modelMock(),
    like: modelMock(),
    notification: modelMock(),
    report: modelMock(),
    $transaction: vi.fn(async (ops) => {
      if (Array.isArray(ops)) return Promise.all(ops);
      if (typeof ops === 'function') return ops(prisma);
      return ops;
    }),
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    $queryRaw: vi.fn(),
  };
  return { prisma, connectDb: vi.fn(), disconnectDb: vi.fn() };
});

vi.mock('../../src/config/redis.js', () => ({
  connectRedis: vi.fn(),
  disconnectRedis: vi.fn(),
  getRedis: vi.fn(() => null),
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
}));

vi.mock('../../src/sockets/index.js', () => ({
  initSocket: vi.fn(),
  getIO: vi.fn(() => null),
  emitToUser: vi.fn(),
}));

import { prisma as mockPrisma } from '../../src/database/prisma.js';
import { app } from '../../src/app.js';
import { signAccessToken } from '../../src/utils/tokens.js';

const user = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'ama@example.com',
  username: 'ama',
  role: 'USER',
  isActive: true,
};

const admin = {
  id: '22222222-2222-2222-2222-222222222222',
  email: 'admin@example.com',
  username: 'admin',
  role: 'ADMIN',
  isActive: true,
};

const userToken = () => signAccessToken(user);
const adminToken = () => signAccessToken(admin);

const samplePost = {
  id: '33333333-3333-3333-3333-333333333333',
  authorId: user.id,
  content: 'Hello world',
  mediaUrl: null,
  mediaType: null,
  isDeleted: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  author: { id: user.id, username: 'ama', profile: { displayName: 'Ama', avatarUrl: null } },
  _count: { likes: 0, comments: 0 },
};

describe('Posts API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('creates a post', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user); // auth middleware
    mockPrisma.post.create.mockResolvedValue(samplePost);

    const res = await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${userToken()}`)
      .send({ content: 'Hello world' });

    expect(res.status).toBe(201);
    expect(res.body.data.content).toBe('Hello world');
  });

  it('rejects post creation without auth', async () => {
    const res = await request(app).post('/api/v1/posts').send({ content: 'Hello' });
    expect(res.status).toBe(401);
  });

  it('rejects empty post content (validation)', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user);
    const res = await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${userToken()}`)
      .send({ content: '' });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('lists posts', async () => {
    mockPrisma.post.findMany.mockResolvedValue([samplePost]);
    mockPrisma.post.count.mockResolvedValue(1);

    const res = await request(app).get('/api/v1/posts?page=1&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
  });

  it('gets a post by id', async () => {
    mockPrisma.post.findUnique.mockResolvedValue(samplePost);

    const res = await request(app).get(`/api/v1/posts/${samplePost.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(samplePost.id);
  });

  it('returns 404 for missing post', async () => {
    mockPrisma.post.findUnique.mockResolvedValue(null);

    const res = await request(app).get('/api/v1/posts/33333333-3333-3333-3333-333333333333');
    expect(res.status).toBe(404);
  });

  it('likes a post', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user); // auth
    mockPrisma.post.findUnique.mockResolvedValue({ id: samplePost.id, authorId: 'other-user', isDeleted: false });
    mockPrisma.like.create.mockResolvedValue({ id: 'like1', postId: samplePost.id, userId: user.id });
    mockPrisma.notification.create.mockResolvedValue({ id: 'n1', type: 'LIKE', title: 'New like', body: 'Someone liked your post.', data: {}, isRead: false, createdAt: new Date() });

    const res = await request(app)
      .post(`/api/v1/posts/${samplePost.id}/like`)
      .set('Authorization', `Bearer ${userToken()}`);

    expect(res.status).toBe(201);
  });

  it('rejects duplicate like', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user);
    mockPrisma.post.findUnique.mockResolvedValue({ id: samplePost.id, authorId: 'other-user', isDeleted: false });
    mockPrisma.like.create.mockRejectedValue({ code: 'P2002' });

    const res = await request(app)
      .post(`/api/v1/posts/${samplePost.id}/like`)
      .set('Authorization', `Bearer ${userToken()}`);

    expect(res.status).toBe(409);
  });
});

describe('Comments API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('creates a comment on a post', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user);
    mockPrisma.post.findUnique.mockResolvedValue({ id: samplePost.id, authorId: 'other-user', isDeleted: false });
    mockPrisma.comment.create.mockResolvedValue({
      id: '44444444-4444-4444-4444-444444444444',
      postId: samplePost.id,
      authorId: user.id,
      parentId: null,
      content: 'Nice post',
      createdAt: new Date().toISOString(),
      author: { id: user.id, username: 'ama', profile: { displayName: 'Ama', avatarUrl: null } },
      _count: { replies: 0 },
    });
    mockPrisma.notification.create.mockResolvedValue({ id: 'n1' });

    const res = await request(app)
      .post(`/api/v1/posts/${samplePost.id}/comments`)
      .set('Authorization', `Bearer ${userToken()}`)
      .send({ content: 'Nice post' });

    expect(res.status).toBe(201);
    expect(res.body.data.content).toBe('Nice post');
  });
});

describe('Feed API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns feed for authenticated user', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user);
    mockPrisma.follow.findMany.mockResolvedValue([{ followingId: 'other-user' }]);
    mockPrisma.post.findMany.mockResolvedValue([samplePost]);
    mockPrisma.post.count.mockResolvedValue(1);

    const res = await request(app)
      .get('/api/v1/feed')
      .set('Authorization', `Bearer ${userToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('rejects feed without auth', async () => {
    const res = await request(app).get('/api/v1/feed');
    expect(res.status).toBe(401);
  });
});

describe('Moderation API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('allows user to create a report', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user);
    mockPrisma.post.findUnique.mockResolvedValue({ id: samplePost.id });
    mockPrisma.report.create.mockResolvedValue({
      id: '55555555-5555-5555-5555-555555555555',
      reporterId: user.id,
      targetType: 'POST',
      targetId: samplePost.id,
      reason: 'Spam',
      status: 'OPEN',
    });

    const res = await request(app)
      .post('/api/v1/moderation/reports')
      .set('Authorization', `Bearer ${userToken()}`)
      .send({ targetType: 'POST', targetId: samplePost.id, reason: 'Spam' });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('OPEN');
  });

  it('blocks non-admin from listing reports', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user);
    const res = await request(app)
      .get('/api/v1/moderation/reports')
      .set('Authorization', `Bearer ${userToken()}`);

    expect(res.status).toBe(403);
  });

  it('allows admin to list reports', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(admin);
    mockPrisma.report.findMany.mockResolvedValue([]);
    mockPrisma.report.count.mockResolvedValue(0);

    const res = await request(app)
      .get('/api/v1/moderation/reports')
      .set('Authorization', `Bearer ${adminToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});

describe('Error handling', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 404 for unknown route', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
