import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

export const otpService = {
  generateCode() {
    return String(crypto.randomInt(100000, 1000000));
  },

  hash(otp, purpose, identifier) {
    return crypto
      .createHmac('sha256', env.JWT_SECRET)
      .update(`${purpose}:${identifier.trim().toLowerCase()}:${otp}`)
      .digest('hex');
  },

  verifyHash(otp, purpose, identifier, storedHash) {
    const computed = this.hash(otp, purpose, identifier);
    const expected = Buffer.from(storedHash, 'hex');
    const actual = Buffer.from(computed, 'hex');

    if (expected.length !== actual.length) {
      return false;
    }
    return crypto.timingSafeEqual(expected, actual);
  },

  normalizeIdentifier(raw) {
    const value = String(raw || '').trim();
    if (!value) {
      throw new ApiError(400, 'Identifier is required', 'IDENTIFIER_REQUIRED');
    }
    if (value.includes('@')) {
      const email = value.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ApiError(400, 'Invalid email address format', 'INVALID_EMAIL');
      }
      return { type: 'email', value: email };
    }
    const cleanedMobile = value.replace(/[\s()-]/g, '');
    if (!/^\+?[0-9]{10,15}$/.test(cleanedMobile)) {
      throw new ApiError(400, 'Invalid mobile number format', 'INVALID_MOBILE');
    }
    return { type: 'mobile', value: cleanedMobile };
  },
};

