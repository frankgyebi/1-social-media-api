/**
 * Lightweight Prisma mock factory for tests.
 * Each method is a vi.fn() so tests can configure return values.
 */
import { vi } from 'vitest';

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

export function createMockPrisma() {
  return {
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
      // Support array form: await prisma.$transaction([op1, op2])
      if (Array.isArray(ops)) return Promise.all(ops);
      // Support callback form: await prisma.$transaction(async (tx) => ...)
      if (typeof ops === 'function') return ops(this);
      return ops;
    }),
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    $queryRaw: vi.fn(),
  };
}
