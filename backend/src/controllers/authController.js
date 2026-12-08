import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import { userModel } from '../models/userModel.js';
import { otpModel } from '../models/otpModel.js';
import { sessionModel } from '../models/sessionModel.js';
import { otpService } from '../services/otpService.js';
import { deliveryService } from '../services/deliveryService.js';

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

export const authController = {
  // --------------------------------------------------------------------------
  // 1. Password Registration
  // --------------------------------------------------------------------------
  async register(req, res, next) {
    try {
      const { fullName, email, mobile, password, confirmPassword, requireOtp = true } = req.body;

      if (!fullName || fullName.trim().length < 2) {
        throw new ApiError(400, 'Full name must be at least 2 characters', 'VALIDATION_ERROR');
      }

      if (!email && !mobile) {
        throw new ApiError(400, 'Please provide either an email address or mobile number', 'VALIDATION_ERROR');
      }

      if (password && password.length < 8) {
        throw new ApiError(400, 'Password must be at least 8 characters long', 'VALIDATION_ERROR');
      }

      if (password && confirmPassword && password !== confirmPassword) {
        throw new ApiError(400, 'Passwords do not match', 'PASSWORD_MISMATCH');
      }

      // Check for duplicate account
      if (email) {
        const existingEmail = await userModel.findByEmail(email);
        if (existingEmail) {
          throw new ApiError(409, 'An account with this email address already exists', 'DUPLICATE_EMAIL');
        }
      }

      if (mobile) {
        const existingMobile = await userModel.findByMobile(mobile);
        if (existingMobile) {
          throw new ApiError(409, 'An account with this mobile number already exists', 'DUPLICATE_MOBILE');
        }
      }

      const primaryIdentifier = email ? email.trim().toLowerCase() : mobile.trim();

      // If OTP verification for registration is requested/enabled
      if (requireOtp) {
        // Generate registration OTP
        const otp = otpService.generateCode();
        const otpHash = otpService.hash(otp, 'registration', primaryIdentifier);

        await otpModel.createChallenge({
          identifier: primaryIdentifier,
          purpose: 'registration',
          otpHash,
          expiresInMinutes: env.OTP_EXPIRY_MINUTES,
          metadata: { fullName, email, mobile, password },
        });

        await deliveryService.sendOtp({
          identifier: primaryIdentifier,
          otp,
          purpose: 'registration',
        });

        return res.status(200).json({
          success: true,
          message: 'Verification code sent to your registered contact',
          data: {
            requiresOtp: true,
            identifier: primaryIdentifier,
            purpose: 'registration',
            expiresIn: env.OTP_EXPIRY_MINUTES * 60,
            resendIn: env.OTP_RESEND_COOLDOWN_SECONDS,
          },
        });
      }

      // Direct registration without OTP requirement
      const newUser = await userModel.create({
        fullName,
        email,
        mobile,
        password,
        role: 'musician',
      });

      const { token } = await sessionModel.createSession({
        userId: newUser.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        expiresInDays: env.SESSION_COOKIE_MAX_AGE_DAYS,
      });

      res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions());

      return res.status(201).json({
        success: true,
        message: 'Account created successfully',
        data: {
          user: userModel.toSafeUser(newUser),
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 2. Verify Registration OTP
  // --------------------------------------------------------------------------
  async verifyRegistrationOtp(req, res, next) {
    try {
      const { identifier, otp } = req.body;

      if (!identifier || !otp) {
        throw new ApiError(400, 'Identifier and OTP code are required', 'VALIDATION_ERROR');
      }

      const cleanId = identifier.trim().toLowerCase();
      const challenge = await otpModel.getLatestChallenge(cleanId, 'registration');

      if (!challenge || Boolean(challenge.is_expired)) {
        if (challenge) await otpModel.consumeChallenge(challenge.id);
        throw new ApiError(400, 'Verification code has expired or is invalid. Please request a new code.', 'OTP_EXPIRED');
      }

      if (challenge.attempt_count >= challenge.max_attempts) {
        await otpModel.consumeChallenge(challenge.id);
        throw new ApiError(429, 'Too many incorrect attempts. Please request a new code.', 'OTP_ATTEMPTS_EXCEEDED');
      }

      const isValid = otpService.verifyHash(otp, 'registration', cleanId, challenge.otp_hash);
      if (!isValid) {
        await otpModel.incrementAttempts(challenge.id);
        throw new ApiError(401, 'Incorrect verification code. Please check and try again.', 'INVALID_OTP');
      }

      // Valid OTP: consume challenge immediately
      await otpModel.consumeChallenge(challenge.id);

      const metadata = typeof challenge.metadata === 'string'
        ? JSON.parse(challenge.metadata)
        : (challenge.metadata || {});

      // Double-check duplicates before inserting
      if (metadata.email) {
        const existing = await userModel.findByEmail(metadata.email);
        if (existing) {
          throw new ApiError(409, 'An account with this email address already exists', 'DUPLICATE_EMAIL');
        }
      }

      const isEmail = cleanId.includes('@');
      const newUser = await userModel.create({
        fullName: metadata.fullName || 'Musician',
        email: metadata.email || (isEmail ? cleanId : null),
        mobile: metadata.mobile || (!isEmail ? cleanId : null),
        password: metadata.password || null,
        role: 'musician',
        emailVerified: isEmail,
        mobileVerified: !isEmail,
      });

      const { token } = await sessionModel.createSession({
        userId: newUser.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        expiresInDays: env.SESSION_COOKIE_MAX_AGE_DAYS,
      });

      res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions());

      return res.status(201).json({
        success: true,
        message: 'Account verified and created successfully',
        data: {
          user: userModel.toSafeUser(newUser),
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 3. Password Login
  // --------------------------------------------------------------------------
  async login(req, res, next) {
    try {
      const { identifier, password } = req.body;

      if (!identifier || !password) {
        throw new ApiError(400, 'Identifier and password are required', 'VALIDATION_ERROR');
      }

      const user = await userModel.findByIdentifier(identifier);
      if (!user || !user.password_hash) {
        // Generic error to prevent enumeration
        throw new ApiError(401, 'Invalid credentials provided. Please try again.', 'INVALID_CREDENTIALS');
      }

      const match = await userModel.comparePassword(password, user.password_hash);
      if (!match) {
        throw new ApiError(401, 'Invalid credentials provided. Please try again.', 'INVALID_CREDENTIALS');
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
  // 4. Request Passwordless Login OTP
  // --------------------------------------------------------------------------
  async requestOtp(req, res, next) {
    try {
      const { identifier, purpose = 'login' } = req.body;
      const normalized = otpService.normalizeIdentifier(identifier);

      let user = null;
      if (purpose === 'login') {
        user = await userModel.findByIdentifier(normalized.value);
        if (!user) {
          throw new ApiError(404, 'No Jammit musician account found with this contact. Please create an account.', 'USER_NOT_FOUND');
        }
      }

      const previous = await otpModel.getLatestChallenge(normalized.value, purpose);
      if (previous && Number(previous.seconds_since_last_sent) < env.OTP_RESEND_COOLDOWN_SECONDS) {
        const retryAfter = env.OTP_RESEND_COOLDOWN_SECONDS - Number(previous.seconds_since_last_sent);
        throw new ApiError(429, `Please wait ${retryAfter}s before requesting a new code`, 'OTP_COOLDOWN', { retryAfter });
      }

      const otp = otpService.generateCode();
      const otpHash = otpService.hash(otp, purpose, normalized.value);

      await otpModel.createChallenge({
        identifier: normalized.value,
        purpose,
        otpHash,
        userId: user ? user.id : null,
        expiresInMinutes: env.OTP_EXPIRY_MINUTES,
      });

      await deliveryService.sendOtp({
        identifier: normalized.value,
        otp,
        purpose,
        channel: normalized.type,
      });

      return res.status(200).json({
        success: true,
        message: 'Verification code generated and sent',
        data: {
          identifier: normalized.value,
          purpose,
          expiresIn: env.OTP_EXPIRY_MINUTES * 60,
          resendIn: env.OTP_RESEND_COOLDOWN_SECONDS,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 5. Verify Passwordless Login OTP
  // --------------------------------------------------------------------------
  async verifyOtp(req, res, next) {
    try {
      const { identifier, otp, purpose = 'login' } = req.body;

      if (!identifier || !otp) {
        throw new ApiError(400, 'Identifier and OTP code are required', 'VALIDATION_ERROR');
      }

      const cleanId = identifier.trim().toLowerCase();
      const challenge = await otpModel.getLatestChallenge(cleanId, purpose);

      if (!challenge || Boolean(challenge.is_expired)) {
        if (challenge) await otpModel.consumeChallenge(challenge.id);
        throw new ApiError(400, 'Verification code has expired. Please request a new code.', 'OTP_EXPIRED');
      }

      if (challenge.attempt_count >= challenge.max_attempts) {
        await otpModel.consumeChallenge(challenge.id);
        throw new ApiError(429, 'Too many incorrect attempts. Please request a new code.', 'OTP_ATTEMPTS_EXCEEDED');
      }

      const isValid = otpService.verifyHash(otp, purpose, cleanId, challenge.otp_hash);
      if (!isValid) {
        await otpModel.incrementAttempts(challenge.id);
        throw new ApiError(401, 'Incorrect verification code. Please try again.', 'INVALID_OTP');
      }

      // Valid OTP: consume challenge
      await otpModel.consumeChallenge(challenge.id);

      const user = await userModel.findByIdentifier(cleanId);
      if (!user) {
        throw new ApiError(404, 'Account not found', 'USER_NOT_FOUND');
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
  // 6. Forgot Password Request
  // --------------------------------------------------------------------------
  async forgotPassword(req, res, next) {
    try {
      const { identifier } = req.body;
      const normalized = otpService.normalizeIdentifier(identifier);

      // Check if user exists
      const user = await userModel.findByIdentifier(normalized.value);

      // Enforce cooldown if previous challenge exists
      const previous = await otpModel.getLatestChallenge(normalized.value, 'password_reset');
      if (previous && Number(previous.seconds_since_last_sent) < env.OTP_RESEND_COOLDOWN_SECONDS) {
        const retryAfter = env.OTP_RESEND_COOLDOWN_SECONDS - Number(previous.seconds_since_last_sent);
        throw new ApiError(429, `Please wait ${retryAfter}s before requesting another reset code`, 'OTP_COOLDOWN', { retryAfter });
      }

      if (user) {
        const otp = otpService.generateCode();
        const otpHash = otpService.hash(otp, 'password_reset', normalized.value);

        await otpModel.createChallenge({
          identifier: normalized.value,
          purpose: 'password_reset',
          otpHash,
          userId: user.id,
          expiresInMinutes: env.OTP_EXPIRY_MINUTES,
        });

        await deliveryService.sendOtp({
          identifier: normalized.value,
          otp,
          purpose: 'password_reset',
          channel: normalized.type,
        });
      }

      // Generic response to prevent account enumeration
      return res.status(200).json({
        success: true,
        message: 'If an account exists with this contact, a reset code has been sent.',
        data: {
          identifier: normalized.value,
          expiresIn: env.OTP_EXPIRY_MINUTES * 60,
          resendIn: env.OTP_RESEND_COOLDOWN_SECONDS,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // --------------------------------------------------------------------------
  // 7. Reset Password (with verified OTP)
  // --------------------------------------------------------------------------
  async resetPassword(req, res, next) {
    try {
      const { identifier, otp, newPassword, confirmPassword } = req.body;

      if (!identifier || !otp || !newPassword) {
        throw new ApiError(400, 'Identifier, OTP code, and new password are required', 'VALIDATION_ERROR');
      }

      if (newPassword.length < 8) {
        throw new ApiError(400, 'New password must be at least 8 characters long', 'VALIDATION_ERROR');
      }

      if (confirmPassword && newPassword !== confirmPassword) {
        throw new ApiError(400, 'Passwords do not match', 'PASSWORD_MISMATCH');
      }

      const cleanId = identifier.trim().toLowerCase();
      const challenge = await otpModel.getLatestChallenge(cleanId, 'password_reset');

      if (!challenge || Boolean(challenge.is_expired)) {
        if (challenge) await otpModel.consumeChallenge(challenge.id);
        throw new ApiError(400, 'Reset code has expired. Please request a new one.', 'OTP_EXPIRED');
      }

      if (challenge.attempt_count >= challenge.max_attempts) {
        await otpModel.consumeChallenge(challenge.id);
        throw new ApiError(429, 'Too many incorrect attempts. Please request a new code.', 'OTP_ATTEMPTS_EXCEEDED');
      }

      const isValid = otpService.verifyHash(otp, 'password_reset', cleanId, challenge.otp_hash);
      if (!isValid) {
        await otpModel.incrementAttempts(challenge.id);
        throw new ApiError(401, 'Invalid reset code. Please try again.', 'INVALID_OTP');
      }

      // Consume OTP immediately
      await otpModel.consumeChallenge(challenge.id);

      const user = await userModel.findByIdentifier(cleanId);
      if (!user) {
        throw new ApiError(404, 'Account not found', 'USER_NOT_FOUND');
      }

      // Update password & invalidate all previous sessions
      await userModel.updatePassword(user.id, newPassword);
      await sessionModel.revokeAllUserSessions(user.id);

      // Create new session
      const { token } = await sessionModel.createSession({
        userId: user.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        expiresInDays: env.SESSION_COOKIE_MAX_AGE_DAYS,
      });

      res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions());

      return res.status(200).json({
        success: true,
        message: 'Password reset successfully. You are now logged in.',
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
  // 8. Resend OTP
  // --------------------------------------------------------------------------
  async resendOtp(req, res, next) {
    try {
      const { identifier, purpose = 'login' } = req.body;
      const normalized = otpService.normalizeIdentifier(identifier);

      const previous = await otpModel.getLatestChallenge(normalized.value, purpose);
      if (previous && Number(previous.seconds_since_last_sent) < env.OTP_RESEND_COOLDOWN_SECONDS) {
        const retryAfter = env.OTP_RESEND_COOLDOWN_SECONDS - Number(previous.seconds_since_last_sent);
        throw new ApiError(429, `Please wait ${retryAfter}s before requesting a new code`, 'OTP_COOLDOWN', { retryAfter });
      }

      let userId = null;
      let metadata = null;

      if (previous) {
        userId = previous.user_id;
        metadata = previous.metadata;
      } else if (purpose === 'login' || purpose === 'password_reset') {
        const user = await userModel.findByIdentifier(normalized.value);
        if (user) userId = user.id;
      }

      const otp = otpService.generateCode();
      const otpHash = otpService.hash(otp, purpose, normalized.value);

      await otpModel.createChallenge({
        identifier: normalized.value,
        purpose,
        otpHash,
        userId,
        expiresInMinutes: env.OTP_EXPIRY_MINUTES,
        metadata: metadata ? (typeof metadata === 'string' ? JSON.parse(metadata) : metadata) : null,
      });

      await deliveryService.sendOtp({
        identifier: normalized.value,
        otp,
        purpose,
        channel: normalized.type,
      });

      return res.status(200).json({
        success: true,
        message: 'New verification code sent',
        data: {
          identifier: normalized.value,
          purpose,
          expiresIn: env.OTP_EXPIRY_MINUTES * 60,
          resendIn: env.OTP_RESEND_COOLDOWN_SECONDS,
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
  // 10. Logout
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
};

