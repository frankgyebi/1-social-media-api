import { describe, it, expect } from 'vitest';
import { AppError, NotFoundError, ValidationError, UnauthorizedError, ForbiddenError, ConflictError } from '../../src/utils/errors.js';

describe('AppError classes', () => {
  it('sets status and code', () => {
    const err = new NotFoundError('Nope');
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe('NOT_FOUND');
    expect(err.message).toBe('Nope');
    expect(err.isOperational).toBe(true);
  });

  it('covers common error types', () => {
    expect(new ValidationError('x').statusCode).toBe(422);
    expect(new UnauthorizedError().statusCode).toBe(401);
    expect(new ForbiddenError().statusCode).toBe(403);
    expect(new ConflictError().statusCode).toBe(409);
    expect(new AppError('x', 418, 'TEAPOT').statusCode).toBe(418);
  });
});
