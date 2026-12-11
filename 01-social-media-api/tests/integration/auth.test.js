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
import { hashPassword } from '../../src/utils/password.js';
import { signAccessToken } from '../../src/utils/tokens.js';

const baseUser = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'ama@example.com',
  username: 'ama',
  role: 'USER',
  isActive: true,
  passwordHash: '',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('Auth API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('registers a new user', async () => {
    mockPrisma.user.findFirst.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({
      ...baseUser,
      profile: { displayName: 'Ama', bio: null, avatarUrl: null, location: null, website: null },
      privacy: { profileVisibility: 'PUBLIC', messagePermission: 'FOLLOWERS', showEmail: false },
    });
    mockPrisma.refreshToken.create.mockResolvedValue({ id: 'rt1' });

    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'ama@example.com',
      username: 'ama',
      password: 'Password123!',
      displayName: 'Ama',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('ama@example.com');
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
  });

  it('rejects registration with invalid payload', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'not-an-email',
      username: 'a',
      password: 'short',
      displayName: '',
    });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects duplicate email on register', async () => {
    mockPrisma.user.findFirst.mockResolvedValue({ id: 'x', email: 'ama@example.com', username: 'other' });

    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'ama@example.com',
      username: 'ama2',
      password: 'Password123!',
      displayName: 'Ama',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('logs in with valid credentials', async () => {
    const passwordHash = await hashPassword('Password123!');
    mockPrisma.user.findUnique.mockResolvedValue({ ...baseUser, passwordHash });
    mockPrisma.refreshToken.create.mockResolvedValue({ id: 'rt1' });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'ama@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
  });

  it('rejects login with wrong password', async () => {
    const passwordHash = await hashPassword('Password123!');
    mockPrisma.user.findUnique.mockResolvedValue({ ...baseUser, passwordHash });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'ama@example.com',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns current user on /auth/me with valid token', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      ...baseUser,
      profile: { displayName: 'Ama', bio: null, avatarUrl: null, location: null, website: null },
      privacy: { profileVisibility: 'PUBLIC', messagePermission: 'FOLLOWERS', showEmail: false },
    });

    const token = signAccessToken(baseUser);
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('ama@example.com');
  });

  it('rejects /auth/me without token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects /auth/me with invalid token', async () => {
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer garbage');
    expect(res.status).toBe(401);
  });
});
