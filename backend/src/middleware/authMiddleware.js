import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import { sessionModel } from '../models/sessionModel.js';
import { userModel } from '../models/userModel.js';

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else if (req.cookies && req.cookies[env.SESSION_COOKIE_NAME]) {
      token = req.cookies[env.SESSION_COOKIE_NAME];
    }

    if (!token) {
      return next(new ApiError(401, 'Authentication required to access this resource', 'AUTH_REQUIRED'));
    }

    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      return next(new ApiError(401, 'Invalid or expired session token', 'INVALID_TOKEN'));
    }

    if (payload.sid) {
      const session = await sessionModel.findActiveSession(payload.sid);
      if (!session) {
        return next(new ApiError(401, 'Session has expired or been revoked', 'SESSION_REVOKED'));
      }
      // Non-blocking update of last_used_at
      sessionModel.touchSession(session.id).catch(() => {});

      const user = await userModel.findById(session.user_id);
      if (!user) {
        return next(new ApiError(401, 'User account is no longer active', 'ACCOUNT_INACTIVE'));
      }

      req.user = userModel.toSafeUser(user);
      req.sessionId = session.id;
      req.rawSessionToken = payload.sid;
      return next();
    }

    // Fallback if token without sid
    const user = await userModel.findById(Number(payload.sub));
    if (!user) {
      return next(new ApiError(401, 'User account is no longer active', 'ACCOUNT_INACTIVE'));
    }

    req.user = userModel.toSafeUser(user);
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else if (req.cookies && req.cookies[env.SESSION_COOKIE_NAME]) {
      token = req.cookies[env.SESSION_COOKIE_NAME];
    }

    if (!token) return next();

    try {
      const payload = jwt.verify(token, env.JWT_SECRET);
      if (payload.sid) {
        const session = await sessionModel.findActiveSession(payload.sid);
        if (session) {
          const user = await userModel.findById(session.user_id);
          if (user) {
            req.user = userModel.toSafeUser(user);
            req.sessionId = session.id;
            req.rawSessionToken = payload.sid;
          }
        }
      }
    } catch {
      // Ignored for optional auth
    }
    next();
  } catch (error) {
    next(error);
  }
}

