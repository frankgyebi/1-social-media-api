/**
 * Database setup/teardown for real integration tests.
 *
 * Used by `npm run test:integration` when a real DATABASE_URL is available.
 * The default `npm test` suite uses mocked Prisma and does not require a DB.
 *
 * Author: Frank Gyebi
 */
import { beforeAll, afterAll, beforeEach } from 'vitest';

let prisma;

beforeAll(async () => {
  // Only connect when running against a real database.
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('localhost:5432/social_media_test')) {
    // Still allow tests to run; individual tests may mock prisma.
  }
  try {
    const mod = await import('../../src/database/prisma.js');
    prisma = mod.prisma;
    await prisma.$connect();
  } catch {
    // No DB available; mocked tests will still pass.
  }
});

beforeEach(async () => {
  // When using a real DB, clean tables in dependency order.
  if (!prisma || process.env.USE_REAL_DB !== 'true') return;
  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.report.deleteMany(),
    prisma.like.deleteMany(),
    prisma.comment.deleteMany(),
    prisma.post.deleteMany(),
    prisma.follow.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.privacySetting.deleteMany(),
    prisma.profile.deleteMany(),
    prisma.user.deleteMany(),
  ]);
});

afterAll(async () => {
  if (prisma) {
    try {
      await prisma.$disconnect();
    } catch {
      // ignore
    }
  }
});
