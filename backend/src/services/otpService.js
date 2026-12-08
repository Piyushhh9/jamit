import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const otpService = {
  generateCode() {
    return String(crypto.randomInt(100000, 1000000));
  },

  hash(otp, purpose, email) {
    const cleanPurpose = String(purpose || '').trim().toUpperCase();
    const cleanEmail = String(email || '').trim().toLowerCase();
    return crypto
      .createHmac('sha256', env.JWT_SECRET)
      .update(`${cleanPurpose}:${cleanEmail}:${String(otp || '').trim()}`)
      .digest('hex');
  },

  verifyHash(otp, purpose, email, storedHash) {
    if (!storedHash || typeof storedHash !== 'string') return false;
    const computed = this.hash(otp, purpose, email);
    const expected = Buffer.from(storedHash, 'hex');
    const actual = Buffer.from(computed, 'hex');

    if (expected.length !== actual.length) {
      return false;
    }
    return crypto.timingSafeEqual(expected, actual);
  },

  normalizeEmail(raw) {
    const email = String(raw || '').trim().toLowerCase();
    if (!email) {
      throw new ApiError(400, 'Email address is required', 'EMAIL_REQUIRED');
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new ApiError(
        400,
        'Please enter a valid registered email address. Verification codes are sent via email only.',
        'INVALID_EMAIL'
      );
    }
    return email;
  },

  maskEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    const atIdx = clean.indexOf('@');
    if (atIdx <= 0) return clean;
    const local = clean.slice(0, atIdx);
    const domain = clean.slice(atIdx + 1);
    if (local.length <= 2) {
      return `${local[0]}***@${domain}`;
    }
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
  },

  normalizeMobileDigits(raw) {
    const cleaned = String(raw || '').trim().replace(/[\s()-]/g, '');
    if (/^[0-9]{10}$/.test(cleaned)) {
      return `+91${cleaned}`;
    }
    if (/^0[0-9]{10}$/.test(cleaned)) {
      return `+91${cleaned.slice(1)}`;
    }
    return cleaned;
  },

  /**
   * Used for password login and account/profile lookups where email, mobile contact,
   * or username are accepted. NOT used for OTP delivery targets (which require normalizeEmail).
   */
  normalizeIdentifier(raw) {
    const value = String(raw || '').trim();
    if (!value) {
      throw new ApiError(400, 'Identifier is required', 'IDENTIFIER_REQUIRED');
    }
    if (value.includes('@')) {
      return { type: 'email', value: this.normalizeEmail(value) };
    }
    const cleanedMobile = value.replace(/[\s()-]/g, '');
    if (/^\+?[0-9]{10,15}$/.test(cleanedMobile)) {
      return { type: 'mobile', value: this.normalizeMobileDigits(cleanedMobile) };
    }
    if (/^@?[a-zA-Z0-9_]{3,30}$/.test(value)) {
      return { type: 'username', value: value.replace(/^@/, '').toLowerCase() };
    }
    throw new ApiError(400, 'Invalid email, mobile number, or username format', 'INVALID_IDENTIFIER');
  },
};
