import { store } from '../data/store.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { assertValid, cleanText, isValidEmail } from '../middleware/validate.js';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  signAuthToken
} from '../utils/jwt.js';

export const register = asyncHandler(async (req, res) => {
  const name = cleanText(req.body?.name, 80);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const phone = cleanText(req.body?.phone || '', 20);

  const errors = [];
  if (name.length < 2) errors.push('Name must be at least 2 characters');
  if (!isValidEmail(email)) errors.push('Valid email address is required');
  if (password.length < 8) errors.push('Password must be at least 8 characters');
  assertValid(errors);

  const user = await store.createUser({
    name,
    email,
    password,
    role: 'customer',
    phone
  });

  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user, token }
  });
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!isValidEmail(email) || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const userWithHash = await store.findUserByEmail(email, { includeHash: true });
  if (!userWithHash) {
    throw new AppError('Invalid email or password', 401);
  }
  if (userWithHash.isActive === false) {
    throw new AppError('This account has been deactivated', 403);
  }

  const matches = await store.verifyUserPassword(userWithHash, password);
  if (!matches) {
    throw new AppError('Invalid email or password', 401);
  }

  const { passwordHash: _removed, ...user } = userWithHash;
  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.json({
    success: true,
    message: 'Signed in successfully',
    data: { user, token }
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax'
  });
  res.json({
    success: true,
    message: 'Signed out successfully'
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user }
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body?.name !== undefined) {
    const name = cleanText(req.body.name, 80);
    if (name.length < 2) {
      throw new AppError('Name must be at least 2 characters', 400);
    }
    updates.name = name;
  }
  if (req.body?.phone !== undefined) {
    updates.phone = cleanText(req.body.phone, 20);
  }

  if (req.body?.newPassword) {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (newPassword.length < 8) {
      throw new AppError('New password must be at least 8 characters', 400);
    }
    const userWithHash = await store.findUserByEmail(req.user.email, { includeHash: true });
    const matches = await store.verifyUserPassword(userWithHash, currentPassword);
    if (!matches) {
      throw new AppError('Current password is incorrect', 400);
    }
    updates.password = newPassword;
  }

  const updated = await store.updateUser(req.user.id, updates);
  res.json({
    success: true,
    message: 'Profile updated',
    data: { user: updated }
  });
});
