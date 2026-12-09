import { env } from '../config/env.js';
import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { userModel } from '../models/userModel.js';
import { otpModel } from '../models/otpModel.js';
import { sessionModel } from '../models/sessionModel.js';
import { pendingRegistrationModel } from '../models/pendingRegistrationModel.js';
import { referenceModel } from '../models/referenceModel.js';
import { otpService } from '../services/otpService.js';
import { emailOtpService, OTP_PURPOSES } from '../services/emailOtpService.js';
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
  // 1. Registration (Stores ONLY in pending_registrations until Email OTP verified)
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
      } = req.body;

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
        throw new ApiError(400, 'A valid email address is required for registration verification', 'EMAIL_REQUIRED');
      }

      const normalizedEmail = otpService.normalizeEmail(email);

      if (hasExplicitUsername && (!mobile || !String(mobile).trim())) {
        throw new ApiError(400, 'Mobile contact number is required', 'VALIDATION_ERROR');
      }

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

      const existingEmail = await userModel.findByEmail(normalizedEmail);
      if (existingEmail) {
        throw new ApiError(409, 'An account with this email address already exists', 'DUPLICATE_EMAIL');
      }

      let normalizedMobile = null;
      if (mobile && String(mobile).trim()) {
        const norm = otpService.normalizeIdentifier(mobile);
        if (norm.type !== 'mobile') {
          throw new ApiError(400, 'Invalid mobile number format', 'INVALID_MOBILE');
        }
        normalizedMobile = norm.value;
        const existingMobile = await userModel.findByMobile(normalizedMobile);
        if (existingMobile) {
          throw new ApiError(409, 'An account with this mobile number already exists', 'DUPLICATE_MOBILE');
        }
      }

      if (hasExplicitUsername) {
        const existingUser = await userModel.findByUsername(cleanUsername, { includeInactive: true });
        if (existingUser) {
          throw new ApiError(409, 'This username is already taken. Please choose another.', 'DUPLICATE_USERNAME');
        }
      }

      // Verify Resend email configuration before storing pending registration or claiming cooldown
      emailOtpService.assertEmailConfigured();

      const passwordHash = await userModel.hashPassword(password);
      const safeAvatarStyle = avatarStyle === 'feminine' ? 'feminine' : 'masculine';

      const pending = await pendingRegistrationModel.create({
        username: cleanUsername,
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: normalizedMobile,
        passwordHash,
        payload: {
          fullName: fullName.trim(),
          username: cleanUsername,
          email: normalizedEmail,
          mobile: normalizedMobile,
          dateOfBirth: dateOfBirth || null,
          gender: gender || null,
          cityId: Number(activeCity.id),
          avatarStyle: safeAvatarStyle,
          profilePhotoUrl: profilePhotoUrl || null,
        },
        expiresInMinutes: env.PENDING_REGISTRATION_EXPIRY_MINUTES,
      });

      let issued;
      try {
        issued = await emailOtpService.issueOtp({
          email: normalizedEmail,
          purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
          pendingRegistrationId: pending.id,
          recipientName: fullName.trim(),
          metadata: {
            pendingRegistrationId: Number(pending.id),
            username: cleanUsername,
            email: normalizedEmail,
          },
        });
      } catch (err) {
        await pendingRegistrationModel.consume(pending.id);
        throw err;
      }

      return res.status(200).json({
        success: true,
        message: 'Verification code sent to your email address. Verify OTP to activate your Jammit account.',
        data: {
          requiresOtp: true,
          pendingRegistrationId: Number(pending.id),
          identifier: issued.email,
          maskedEmail: issued.maskedEmail,
          verificationType: OTP_PURPOSES.EMAIL_VERIFICATION,
          purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
          expiresIn: issued.expiresIn,
          resendIn: issued.resendIn,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 2. Verify Email Registration OTP (Creates permanent account ONLY after verification)
  // --------------------------------------------------------------------------
  async verifyRegistrationOtp(req, res, next) {
    try {
      const { identifier, email, otp, pendingRegistrationId } = req.body;
      const rawEmail = email || identifier;

      if (!rawEmail || !otp) {
        throw new ApiError(400, 'Registered email address and 6-digit OTP code are required', 'VALIDATION_ERROR');
      }

      const { challenge, email: cleanEmail } = await emailOtpService.verifyOtp({
        email: rawEmail,
        otp,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
      });

      let pending = null;
      if (challenge.pending_registration_id || pendingRegistrationId) {
        pending = await pendingRegistrationModel.findById(challenge.pending_registration_id || pendingRegistrationId);
      }
      if (!pending) {
        pending = await pendingRegistrationModel.findLatestByDestination(cleanEmail);
      }
      if (!pending || Boolean(pending.is_expired)) {
        throw new ApiError(400, 'Registration session expired. Please register again.', 'PENDING_REGISTRATION_EXPIRED');
      }

      await pendingRegistrationModel.markEmailVerified(pending.id);

      const payload =
        typeof pending.registration_payload === 'string'
          ? JSON.parse(pending.registration_payload)
          : (pending.registration_payload || {});

      const { newUser, token } = await withTransaction(async (conn) => {
        const dupEmail = await userModel.findByEmail(pending.email, { conn });
        if (dupEmail) {
          throw new ApiError(409, 'An account with this email address already exists', 'DUPLICATE_EMAIL');
        }
        if (payload.mobile) {
          const dupMob = await userModel.findByMobile(payload.mobile, { conn });
          if (dupMob) {
            throw new ApiError(409, 'An account with this mobile number already exists', 'DUPLICATE_MOBILE');
          }
        }
        const dupUser = await userModel.findByUsername(pending.username, { includeInactive: true, conn });
        if (dupUser) {
          throw new ApiError(409, 'This username is already taken', 'DUPLICATE_USERNAME');
        }

        const created = await userModel.create(
          {
            username: pending.username,
            fullName: pending.full_name,
            email: pending.email,
            mobile: payload.mobile || null,
            passwordHash: pending.password_hash,
            dateOfBirth: payload.dateOfBirth || null,
            gender: payload.gender || null,
            cityId: payload.cityId || 1,
            role: 'musician',
            avatarUrl: payload.profilePhotoUrl || null,
            avatarStyle: payload.avatarStyle || 'masculine',
            emailVerified: true,
            mobileVerified: false,
          },
          conn
        );

        await pendingRegistrationModel.consume(pending.id, conn);

        await notificationService.notify(
          {
            userId: created.id,
            type: 'registration_success',
            title: 'Welcome to Jammit Pune! 🎸',
            message: 'Your email is verified and account is active. Complete your musician profile to start jamming!',
            relatedEntityType: 'user',
            relatedEntityId: created.id,
          },
          conn
        );

        const session = await sessionModel.createSession(
          {
            userId: created.id,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
            expiresInDays: env.SESSION_COOKIE_MAX_AGE_DAYS,
          },
          conn
        );

        return { newUser: created, token: session.token };
      });

      res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions());

      return res.status(201).json({
        success: true,
        message: 'Email verified and account created successfully',
        data: {
          user: userModel.toSafeUser(newUser),
          token,
          nextStep: 'complete_profile',
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 3. Password Login (email, mobile contact, or username)
  // --------------------------------------------------------------------------
  async login(req, res, next) {
    try {
      const { identifier, password } = req.body;

      if (!identifier || !password) {
        throw new ApiError(400, 'Identifier and password are required', 'VALIDATION_ERROR');
      }

      const user = await userModel.findByIdentifier(identifier, { includeInactive: true });
      if (!user || !user.password_hash) {
        throw new ApiError(401, 'Invalid credentials provided. Please try again.', 'INVALID_CREDENTIALS');
      }

      if (user.account_status === 'suspended') {
        throw new ApiError(403, 'This account has been suspended. Please contact support.', 'ACCOUNT_SUSPENDED');
      }

      const match = await userModel.comparePassword(password, user.password_hash);
      if (!match) {
        throw new ApiError(401, 'Invalid credentials provided. Please try again.', 'INVALID_CREDENTIALS');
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
  // 4. Request Email-Only Passwordless Sign-In OTP
  // --------------------------------------------------------------------------
  async requestOtp(req, res, next) {
    try {
      const { identifier, email } = req.body;
      const cleanEmail = otpService.normalizeEmail(email || identifier);

      const user = await userModel.findByEmail(cleanEmail, { includeInactive: false });
      if (!user) {
        throw new ApiError(404, 'No active Jammit musician account found with this email address.', 'USER_NOT_FOUND');
      }

      const issued = await emailOtpService.issueOtp({
        email: cleanEmail,
        purpose: OTP_PURPOSES.LOGIN,
        userId: user.id,
        recipientName: user.full_name,
      });

      return res.status(200).json({
        success: true,
        message: 'Verification code sent to your registered email address',
        data: {
          identifier: issued.email,
          maskedEmail: issued.maskedEmail,
          purpose: issued.purpose,
          expiresIn: issued.expiresIn,
          resendIn: issued.resendIn,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 5. Verify Email-Only Sign-In OTP
  // --------------------------------------------------------------------------
  async verifyOtp(req, res, next) {
    try {
      const { identifier, email, otp } = req.body;
      const rawEmail = email || identifier;

      if (!rawEmail || !otp) {
        throw new ApiError(400, 'Registered email address and OTP code are required', 'VALIDATION_ERROR');
      }

      const { email: cleanEmail } = await emailOtpService.verifyOtp({
        email: rawEmail,
        otp,
        purpose: OTP_PURPOSES.LOGIN,
      });

      const user = await userModel.findByEmail(cleanEmail, { includeInactive: false });
      if (!user) {
        throw new ApiError(404, 'Account not found or inactive', 'USER_NOT_FOUND');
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
        message: 'Authenticated successfully',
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
  // 6. Forgot Password Request (Email-Only OTP)
  // --------------------------------------------------------------------------
  async forgotPassword(req, res, next) {
    try {
      const { identifier, email } = req.body;
      const cleanEmail = otpService.normalizeEmail(email || identifier);

      // Fail visibly if Resend is not configured rather than pretending an email was sent
      emailOtpService.assertEmailConfigured();

      const previous = await otpModel.getLatestEmailChallenge(cleanEmail, OTP_PURPOSES.PASSWORD_RESET);
      if (previous && Number(previous.seconds_since_last_sent) < env.OTP_RESEND_COOLDOWN_SECONDS) {
        const retryAfter = env.OTP_RESEND_COOLDOWN_SECONDS - Number(previous.seconds_since_last_sent);
        throw new ApiError(429, `Please wait ${retryAfter}s before requesting another reset code`, 'OTP_COOLDOWN', {
          retryAfter,
        });
      }

      const user = await userModel.findByEmail(cleanEmail, { includeInactive: false });
      if (user) {
        await emailOtpService.issueOtp({
          email: cleanEmail,
          purpose: OTP_PURPOSES.PASSWORD_RESET,
          userId: user.id,
          recipientName: user.full_name,
        });
      }

      return res.status(200).json({
        success: true,
        message: 'If an account exists with this email, a password reset code has been sent.',
        data: {
          identifier: cleanEmail,
          maskedEmail: otpService.maskEmail(cleanEmail),
          purpose: OTP_PURPOSES.PASSWORD_RESET,
          expiresIn: env.OTP_EXPIRY_MINUTES * 60,
          resendIn: env.OTP_RESEND_COOLDOWN_SECONDS,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 7. Reset Password (with verified PASSWORD_RESET email OTP or resetToken)
  // --------------------------------------------------------------------------
  async resetPassword(req, res, next) {
    try {
      const { identifier, email, otp, resetToken, newPassword, confirmPassword } = req.body;
      const rawEmail = email || identifier;

      if (!newPassword || (!resetToken && (!rawEmail || !otp))) {
        throw new ApiError(400, 'Registered email, OTP code (or reset token), and new password are required', 'VALIDATION_ERROR');
      }

      if (newPassword.length < 8) {
        throw new ApiError(400, 'New password must be at least 8 characters long', 'VALIDATION_ERROR');
      }

      if (confirmPassword && newPassword !== confirmPassword) {
        throw new ApiError(400, 'Passwords do not match', 'PASSWORD_MISMATCH');
      }

      let user = null;

      if (resetToken) {
        const tokenRec = await otpModel.consumePasswordResetToken(resetToken);
        if (!tokenRec) {
          throw new ApiError(400, 'Reset token is invalid or expired.', 'INVALID_RESET_TOKEN');
        }
        user = await userModel.findById(tokenRec.user_id);
      } else {
        const { email: cleanEmail } = await emailOtpService.verifyOtp({
          email: rawEmail,
          otp,
          purpose: OTP_PURPOSES.PASSWORD_RESET,
        });
        user = await userModel.findByEmail(cleanEmail, { includeInactive: false });
      }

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

      if (user.email) {
        await otpModel.invalidatePreviousEmailChallenges(user.email, OTP_PURPOSES.PASSWORD_RESET);
      }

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
  // 8. Resend Email-Only OTP
  // --------------------------------------------------------------------------
  async resendOtp(req, res, next) {
    try {
      const { identifier, email, purpose = OTP_PURPOSES.EMAIL_VERIFICATION, pendingRegistrationId } = req.body;
      const cleanEmail = otpService.normalizeEmail(email || identifier);
      const canonicalPurpose = emailOtpService.resolvePurpose(purpose);

      let userId = null;
      let resolvedPendingId = pendingRegistrationId || null;
      let recipientName = 'Musician';
      let metadata = null;

      if (canonicalPurpose === OTP_PURPOSES.EMAIL_VERIFICATION) {
        const pending = resolvedPendingId
          ? await pendingRegistrationModel.findById(resolvedPendingId)
          : await pendingRegistrationModel.findLatestByDestination(cleanEmail);
        if (pending && !pending.is_expired) {
          resolvedPendingId = Number(pending.id);
          recipientName = pending.full_name || 'Musician';
          metadata = { pendingRegistrationId: Number(pending.id), email: cleanEmail };
        }
      } else {
        const user = await userModel.findByEmail(cleanEmail, { includeInactive: false });
        if (user) {
          userId = user.id;
          recipientName = user.full_name || 'Musician';
        } else if (canonicalPurpose === OTP_PURPOSES.PASSWORD_RESET) {
          emailOtpService.assertEmailConfigured();
          return res.status(200).json({
            success: true,
            message: 'If an account exists with this email, a new verification code has been sent.',
            data: {
              identifier: cleanEmail,
              maskedEmail: otpService.maskEmail(cleanEmail),
              purpose: canonicalPurpose,
              expiresIn: env.OTP_EXPIRY_MINUTES * 60,
              resendIn: env.OTP_RESEND_COOLDOWN_SECONDS,
            },
          });
        } else {
          throw new ApiError(404, 'No active Jammit account found with this email address.', 'USER_NOT_FOUND');
        }
      }

      const issued = await emailOtpService.issueOtp({
        email: cleanEmail,
        purpose: canonicalPurpose,
        userId,
        pendingRegistrationId: resolvedPendingId,
        recipientName,
        metadata,
      });

      return res.status(200).json({
        success: true,
        message: 'A new verification code has been sent to your email address',
        data: {
          identifier: issued.email,
          maskedEmail: issued.maskedEmail,
          purpose: issued.purpose,
          expiresIn: issued.expiresIn,
          resendIn: issued.resendIn,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 9. Current User (/me)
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
  // 10. Logout & Session Management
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
  // 11. Account Deactivation & Reactivation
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
      const { identifier, password } = req.body;
      if (!identifier || !password) {
        throw new ApiError(400, 'Identifier and password are required', 'VALIDATION_ERROR');
      }
      const user = await userModel.findByIdentifier(identifier, { includeInactive: true });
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
