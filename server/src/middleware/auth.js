import { store } from '../data/store.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt.js';
import { AppError, asyncHandler } from './errorHandler.js';

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  return null;
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    throw new AppError('Session expired or invalid. Please sign in again.', 401);
  }

  const user = await store.findUserById(payload.sub);
  if (!user) {
    throw new AppError('Account no longer exists.', 401);
  }
  if (user.isActive === false) {
    throw new AppError('Your account has been deactivated. Contact support.', 403);
  }

  req.user = user;
  next();
});

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Admin authorization required for this action.', 403));
  }
  return next();
}
