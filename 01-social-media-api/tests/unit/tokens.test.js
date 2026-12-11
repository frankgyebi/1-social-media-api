import { describe, it, expect } from 'vitest';
import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, hashToken, newTokenId } from '../../src/utils/tokens.js';

describe('token utils', () => {
  const user = { id: '11111111-1111-1111-1111-111111111111', role: 'USER' };

  it('signs and verifies an access token', () => {
    const token = signAccessToken(user);
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe(user.id);
    expect(payload.role).toBe('USER');
    expect(payload.type).toBe('access');
  });

  it('signs and verifies a refresh token', () => {
    const jti = newTokenId();
    const family = newTokenId();
    const token = signRefreshToken(user, jti, family);
    const payload = verifyRefreshToken(token);
    expect(payload.sub).toBe(user.id);
    expect(payload.jti).toBe(jti);
    expect(payload.family).toBe(family);
    expect(payload.type).toBe('refresh');
  });

  it('hashToken is deterministic and different for different input', () => {
    const a = hashToken('abc');
    const b = hashToken('abc');
    const c = hashToken('def');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toHaveLength(64);
  });
});
