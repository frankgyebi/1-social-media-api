/**
 * Test setup.
 * Sets env vars before modules load.
 */
process.env.NODE_ENV = 'test';
process.env.PORT = '3099';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/social_media_test?schema=public';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-1234567890';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-123456789';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.CLIENT_URL = 'http://localhost:5173';
