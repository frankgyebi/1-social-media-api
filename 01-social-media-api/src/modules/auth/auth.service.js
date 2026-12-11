/**
 * Auth service.
 * Handles registration, login, token rotation, logout.
 *
 * Author: Frank Gyebi
 */
import { prisma } from '../../database/prisma.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  newTokenId,
  expiryDateFromJwt,
} from '../../utils/tokens.js';
import { ConflictError, UnauthorizedError, BadRequestError } from '../../utils/errors.js';

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
  };
}

async function issueTokens(user, family = newTokenId()) {
  const jti = newTokenId();
  const refreshToken = signRefreshToken(user, jti, family);
  const tokenHash = hashToken(refreshToken);

  await prisma.refreshToken.create({
    data: {
      id: jti,
      userId: user.id,
      tokenHash,
      family,
      expiresAt: expiryDateFromJwt(refreshToken),
    },
  });

  const accessToken = signAccessToken(user);
  return { accessToken, refreshToken };
}

export async function register({ email, username, password, displayName }) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }] },
    select: { id: true, email: true, username: true },
  });

  if (existing) {
    if (existing.email === email.toLowerCase()) throw new ConflictError('Email is already in use');
    throw new ConflictError('Username is already taken');
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      username: username.toLowerCase(),
      passwordHash,
      profile: { create: { displayName } },
      privacy: { create: {} },
    },
  });

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.isActive) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw new UnauthorizedError('Invalid email or password');

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function refresh({ refreshToken }) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  if (payload.type !== 'refresh' || !payload.jti || !payload.sub) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });

  if (!stored) {
    throw new UnauthorizedError('Refresh token not recognized');
  }

  // Reuse detection: if token was already revoked, revoke the whole family.
  if (stored.revoked) {
    await prisma.refreshToken.updateMany({
      where: { family: stored.family },
      data: { revoked: true },
    });
    throw new UnauthorizedError('Refresh token reuse detected. Please log in again.');
  }

  if (stored.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token expired');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.isActive) throw new UnauthorizedError('Account not found or inactive');

  // Rotate: revoke current token and issue a new one in same family.
  const jti = newTokenId();
  const newRefreshToken = signRefreshToken(user, jti, stored.family);
  const newHash = hashToken(newRefreshToken);

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked: true, replacedBy: jti },
    }),
    prisma.refreshToken.create({
      data: {
        id: jti,
        userId: user.id,
        tokenHash: newHash,
        family: stored.family,
        expiresAt: expiryDateFromJwt(newRefreshToken),
      },
    }),
  ]);

  return {
    accessToken: signAccessToken(user),
    refreshToken: newRefreshToken,
  };
}

export async function logout({ refreshToken, userId }) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new BadRequestError('Invalid refresh token');
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!stored) return;

  if (stored.userId !== userId) {
    throw new UnauthorizedError('Cannot revoke another user\'s token');
  }

  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revoked: true },
  });
}

export async function logoutAll(userId) {
  await prisma.refreshToken.updateMany({
    where: { userId, revoked: false },
    data: { revoked: true },
  });
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true, privacy: true },
  });
  if (!user) throw new UnauthorizedError('User not found');
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    profile: user.profile,
    privacy: user.privacy,
  };
}
