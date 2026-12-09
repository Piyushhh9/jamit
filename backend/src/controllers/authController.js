import { env } from '../config/env.js';
import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { userModel } from '../models/userModel.js';
import { otpModel } from '../models/otpModel.js';
import { sessionModel } from '../models/sessionModel.js';
import { referenceModel } from '../models/referenceModel.js';
import { otpService } from '../services/otpService.js';
import { notificationService } from '../services/notificationService.js';

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: 'lax',
  path: '/',
  maxAge: env.SESSION_COOKIE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
});

const clearCookieOptions = () => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: 'lax',
  path: '/',
});

function sanitizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '');
}

function generateFallbackUsername(fullName) {
  const slug = String(fullName || 'musician')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 16) || 'musician';
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${slug}_${suffix}`;
}

export const authController = {
  // --------------------------------------------------------------------------
  // 0. Check Username / Email / Mobile Availability
  // --------------------------------------------------------------------------
  async checkAvailability(req, res, next) {
    try {
      const { username, email, mobile } = req.query;
      const result = {};

      if (username) {
        const clean = sanitizeUsername(username);
        const validFormat = /^[a-z0-9_]{3,30}$/.test(clean);
        const existing = validFormat ? await userModel.findByUsername(clean, { includeInactive: true }) : null;
        result.username = { validFormat, available: validFormat && !existing };
      }
      if (email) {
        const existing = await userModel.findByEmail(String(email));
        result.email = { available: !existing };
      }
      if (mobile) {
        const normalized = otpService.normalizeIdentifier(String(mobile));
        const existing = await userModel.findByMobile(normalized.value);
        result.mobile = { available: !existing };
      }

      return res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 1. Direct Email + Password Registration (No OTP)
  // --------------------------------------------------------------------------
  async register(req, res, next) {
    try {
      const {
        fullName,
        username,
        email,
        mobile,
        password,
        confirmPassword,
        dateOfBirth,
        gender,
        cityId,
        citySlug,
        city,
        avatarStyle = 'masculine',
        profilePhotoUrl,
        autoLogin = true,
      } = req.body;
      const shouldAutoLogin = autoLogin !== false;

      if (!fullName || fullName.trim().length < 2) {
        throw new ApiError(400, 'Full name must be at least 2 characters', 'VALIDATION_ERROR');
      }

      const hasExplicitUsername = username !== undefined && String(username).trim() !== '';
      const cleanUsername = hasExplicitUsername
        ? sanitizeUsername(username)
        : generateFallbackUsername(fullName);

      if (hasExplicitUsername && !/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
        throw new ApiError(
          400,
          'Username must be 3–30 characters using lowercase letters, numbers, or underscores',
          'VALIDATION_ERROR'
        );
      }

      if (!email || !String(email).trim()) {
        throw new ApiError(400, 'A valid email address is required', 'EMAIL_REQUIRED');
      }

      const normalizedEmail = otpService.normalizeEmail(email);

      if (!password || password.length < 8) {
        throw new ApiError(400, 'Password must be at least 8 characters long', 'VALIDATION_ERROR');
      }

      if (confirmPassword !== undefined && password !== confirmPassword) {
        throw new ApiError(400, 'Passwords do not match', 'PASSWORD_MISMATCH');
      }

      const allowedGenders = new Set(['male', 'female', 'non_binary', 'prefer_not_to_say']);
      if (gender && !allowedGenders.has(gender)) {
        throw new ApiError(400, 'Invalid gender option selected', 'VALIDATION_ERROR');
      }

      // Enforce operational city (Pune only)
      const activeCity = await referenceModel.assertActiveCity(cityId || citySlug || city || 'pune');

      let normalizedMobile = null;
      if (mobile && String(mobile).trim()) {
        const norm = otpService.normalizeIdentifier(mobile);
        if (norm.type !== 'mobile') {
          throw new ApiError(400, 'Invalid mobile number format', 'INVALID_MOBILE');
        }
        normalizedMobile = norm.value;
      }

      const safeAvatarStyle = avatarStyle === 'feminine' ? 'feminine' : 'masculine';

      const { newUser, token } = await withTransaction(async (conn) => {
        const dupEmail = await userModel.findByEmail(normalizedEmail, { conn });
        if (dupEmail) {
          throw new ApiError(409, 'An account with this email address already exists', 'DUPLICATE_EMAIL');
        }
        if (normalizedMobile) {
          const dupMob = await userModel.findByMobile(normalizedMobile, { conn });
          if (dupMob) {
            throw new ApiError(409, 'An account with this mobile number already exists', 'DUPLICATE_MOBILE');
          }
        }
        if (hasExplicitUsername) {
          const dupUser = await userModel.findByUsername(cleanUsername, { includeInactive: true, conn });
          if (dupUser) {
            throw new ApiError(409, 'This username is already taken. Please choose another.', 'DUPLICATE_USERNAME');
          }
        }

        const created = await userModel.create(
          {
            username: cleanUsername,
            fullName: fullName.trim(),
            email: normalizedEmail,
            mobile: normalizedMobile,
            password,
            dateOfBirth: dateOfBirth || null,
            gender: gender || null,
            cityId: Number(activeCity.id),
            role: 'musician',
            avatarUrl: profilePhotoUrl || null,
            avatarStyle: safeAvatarStyle,
            emailVerified: false,
            mobileVerified: false,
          },
          conn
        );

        await notificationService.notify(
          {
            userId: created.id,
            type: 'registration_success',
            title: 'Welcome to Jammit Pune! 🎸',
            message: 'Your Jammit musician account is active. Complete your musician profile to start jamming!',
            relatedEntityType: 'user',
            relatedEntityId: created.id,
          },
          conn
        );

        let token = null;
        if (shouldAutoLogin) {
          const session = await sessionModel.createSession(
            {
              userId: created.id,
              ipAddress: req.ip,
              userAgent: req.get('user-agent'),
              expiresInDays: env.SESSION_COOKIE_MAX_AGE_DAYS,
            },
            conn
          );
          token = session.token;
        }

        return { newUser: created, token };
      });

      if (token) {
        res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions());
      }

      return res.status(201).json({
        success: true,
        message: 'Account created successfully',
        data: {
          user: userModel.toSafeUser(newUser),
          ...(token ? { token } : {}),
          nextStep: shouldAutoLogin ? 'complete_profile' : 'login',
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 2. Password Login (Email + Password; also supports username/mobile lookup)
  // --------------------------------------------------------------------------
  async login(req, res, next) {
    try {
      const { email, identifier, password } = req.body;
      const loginId = email || identifier;

      if (!loginId || !password) {
        throw new ApiError(400, 'Email address and password are required', 'VALIDATION_ERROR');
      }

      const user = await userModel.findByIdentifier(loginId, { includeInactive: true });
      if (!user || !user.password_hash) {
        throw new ApiError(401, 'Invalid email or password provided. Please try again.', 'INVALID_CREDENTIALS');
      }

      if (user.account_status === 'suspended') {
        throw new ApiError(403, 'This account has been suspended. Please contact support.', 'ACCOUNT_SUSPENDED');
      }

      const match = await userModel.comparePassword(password, user.password_hash);
      if (!match) {
        throw new ApiError(401, 'Invalid email or password provided. Please try again.', 'INVALID_CREDENTIALS');
      }

      if (user.account_status === 'deactivated' || !user.is_active) {
        throw new ApiError(
          403,
          'Your account is currently deactivated. Reactivate it to sign back in.',
          'ACCOUNT_DEACTIVATED',
          { canReactivate: true }
        );
      }

      await userModel.updateLastLogin(user.id);

      const { token } = await sessionModel.createSession({
        userId: user.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        expiresInDays: env.SESSION_COOKIE_MAX_AGE_DAYS,
      });

      res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions());

      return res.status(200).json({
        success: true,
        message: 'Signed in successfully',
        data: {
          user: userModel.toSafeUser(user),
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 3. Forgot Password (Verifies Registered Email + Username/Mobile -> Reset Token)
  // --------------------------------------------------------------------------
  async forgotPassword(req, res, next) {
    try {
      const { email, identifier, verificationContact } = req.body;
      const cleanEmail = otpService.normalizeEmail(email || identifier);
      const rawContact = String(verificationContact || '').trim();

      if (!rawContact) {
        throw new ApiError(
          400,
          'Please enter your registered mobile number or username to verify account ownership.',
          'VALIDATION_ERROR'
        );
      }

      const user = await userModel.findByEmail(cleanEmail, { includeInactive: false });
      if (!user) {
        throw new ApiError(404, 'No active account found matching those details.', 'INVALID_RECOVERY_DETAILS');
      }

      const cleanUsernameInput = rawContact.replace(/^@/, '').toLowerCase();
      const normMobileInput = otpService.normalizeMobileDigits(rawContact);
      const userMobNorm = user.mobile ? otpService.normalizeMobileDigits(user.mobile) : '';

      const matchesUsername = Boolean(user.username && user.username.toLowerCase() === cleanUsernameInput);
      const matchesMobile = Boolean(userMobNorm && userMobNorm === normMobileInput);

      if (!matchesUsername && !matchesMobile) {
        throw new ApiError(
          401,
          'The provided email and mobile number / username do not match an active account.',
          'INVALID_RECOVERY_DETAILS'
        );
      }

      const resetToken = await otpModel.createPasswordResetToken(user.id, 15);

      return res.status(200).json({
        success: true,
        message: 'Account verified. Enter your new password to complete reset.',
        data: {
          email: cleanEmail,
          resetToken,
          expiresIn: 15 * 60,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 4. Reset Password (Single-use resetToken -> hashes password & revokes sessions)
  // --------------------------------------------------------------------------
  async resetPassword(req, res, next) {
    try {
      const { resetToken, newPassword, confirmPassword } = req.body;

      if (!resetToken || !newPassword) {
        throw new ApiError(400, 'Reset token and new password are required', 'VALIDATION_ERROR');
      }

      if (newPassword.length < 8) {
        throw new ApiError(400, 'New password must be at least 8 characters long', 'VALIDATION_ERROR');
      }

      if (confirmPassword && newPassword !== confirmPassword) {
        throw new ApiError(400, 'Passwords do not match', 'PASSWORD_MISMATCH');
      }

      const tokenRec = await otpModel.consumePasswordResetToken(resetToken);
      if (!tokenRec) {
        throw new ApiError(400, 'Reset session has expired or is invalid. Please verify your details again.', 'INVALID_RESET_TOKEN');
      }

      const user = await userModel.findById(tokenRec.user_id);
      if (!user) {
        throw new ApiError(404, 'Account not found', 'USER_NOT_FOUND');
      }

      const { token } = await withTransaction(async (conn) => {
        await userModel.updatePassword(user.id, newPassword, conn);
        await sessionModel.revokeAllUserSessions(user.id, conn);

        const session = await sessionModel.createSession(
          {
            userId: user.id,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
            expiresInDays: env.SESSION_COOKIE_MAX_AGE_DAYS,
          },
          conn
        );

        return { token: session.token };
      });

      res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions());

      return res.status(200).json({
        success: true,
        message: 'Password has been reset successfully. Previous sessions have been revoked.',
        data: {
          user: userModel.toSafeUser(user),
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 5. Current User (/me)
  // --------------------------------------------------------------------------
  async me(req, res) {
    return res.status(200).json({
      success: true,
      data: {
        user: req.user,
      },
    });
  },

  // --------------------------------------------------------------------------
  // 6. Logout & Session Management
  // --------------------------------------------------------------------------
  async logout(req, res, next) {
    try {
      if (req.rawSessionToken) {
        await sessionModel.revokeSession(req.rawSessionToken);
      }
      res.clearCookie(env.SESSION_COOKIE_NAME, clearCookieOptions());
      return res.status(200).json({
        success: true,
        message: 'Logged out successfully',
        data: { loggedOut: true },
      });
    } catch (error) {
      next(error);
    }
  },

  async listSessions(req, res, next) {
    try {
      const sessions = await sessionModel.listUserSessions(req.user.id, req.rawSessionToken);
      return res.json({ success: true, data: { sessions } });
    } catch (error) {
      next(error);
    }
  },

  async revokeSession(req, res, next) {
    try {
      const revoked = await sessionModel.revokeSessionById(Number(req.params.sessionId), req.user.id);
      if (!revoked) {
        throw new ApiError(404, 'Session not found', 'SESSION_NOT_FOUND');
      }
      return res.json({ success: true, message: 'Session revoked' });
    } catch (error) {
      next(error);
    }
  },

  async logoutAll(req, res, next) {
    try {
      await sessionModel.revokeAllUserSessions(req.user.id);
      res.clearCookie(env.SESSION_COOKIE_NAME, clearCookieOptions());
      return res.json({ success: true, message: 'All active sessions revoked' });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 7. Account Deactivation & Reactivation
  // --------------------------------------------------------------------------
  async deactivateAccount(req, res, next) {
    try {
      const { password } = req.body;
      const user = await userModel.findById(req.user.id);
      if (!user) throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');

      if (user.password_hash) {
        if (!password) {
          throw new ApiError(400, 'Please confirm your password to deactivate your account', 'VALIDATION_ERROR');
        }
        const ok = await userModel.comparePassword(password, user.password_hash);
        if (!ok) {
          throw new ApiError(401, 'Incorrect password', 'INVALID_CREDENTIALS');
        }
      }

      await userModel.setAccountStatus(user.id, 'deactivated');
      await sessionModel.revokeAllUserSessions(user.id);
      res.clearCookie(env.SESSION_COOKIE_NAME, clearCookieOptions());

      return res.json({
        success: true,
        message: 'Your account has been deactivated. You can reactivate anytime by signing in.',
      });
    } catch (error) {
      next(error);
    }
  },

  async reactivateAccount(req, res, next) {
    try {
      const { email, identifier, password } = req.body;
      const loginId = email || identifier;
      if (!loginId || !password) {
        throw new ApiError(400, 'Email and password are required', 'VALIDATION_ERROR');
      }
      const user = await userModel.findByIdentifier(loginId, { includeInactive: true });
      if (!user || !user.password_hash) {
        throw new ApiError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
      }
      if (user.account_status === 'suspended') {
        throw new ApiError(403, 'Suspended accounts cannot be self-reactivated', 'ACCOUNT_SUSPENDED');
      }
      const ok = await userModel.comparePassword(password, user.password_hash);
      if (!ok) {
        throw new ApiError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
      }

      await userModel.setAccountStatus(user.id, 'active');
      const reactivated = await userModel.findById(user.id);
      const { token } = await sessionModel.createSession({
        userId: user.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        expiresInDays: env.SESSION_COOKIE_MAX_AGE_DAYS,
      });
      res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions());

      return res.json({
        success: true,
        message: 'Account reactivated successfully',
        data: { user: userModel.toSafeUser(reactivated), token },
      });
    } catch (error) {
      next(error);
    }
  },
};
