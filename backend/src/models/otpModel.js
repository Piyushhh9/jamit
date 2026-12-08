import crypto from 'node:crypto';
import { pool } from '../config/database.js';

export const otpModel = {
  // --------------------------------------------------------------------------
  // Email-Only OTP Challenges (authoritative table: email_otp_challenges)
  // --------------------------------------------------------------------------
  async getLatestEmailChallenge(email, purpose) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const [rows] = await pool.execute(
      `SELECT id, pending_registration_id, user_id, email, purpose, otp_hash,
              expires_at, verified_at, consumed_at, attempts, max_attempts, resend_count,
              last_sent_at, metadata, created_at,
              TIMESTAMPDIFF(SECOND, last_sent_at, CURRENT_TIMESTAMP) AS seconds_since_last_sent,
              GREATEST(TIMESTAMPDIFF(SECOND, CURRENT_TIMESTAMP, expires_at), 0) AS seconds_until_expiry,
              expires_at <= CURRENT_TIMESTAMP AS is_expired
       FROM email_otp_challenges
       WHERE LOWER(email) = ? AND purpose = ? AND consumed_at IS NULL AND verified_at IS NULL
       ORDER BY id DESC
       LIMIT 1`,
      [cleanEmail, purpose]
    );
    return rows[0] || null;
  },

  async invalidatePreviousEmailChallenges(email, purpose) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    await pool.execute(
      `UPDATE email_otp_challenges
       SET consumed_at = COALESCE(consumed_at, CURRENT_TIMESTAMP)
       WHERE LOWER(email) = ? AND purpose = ? AND consumed_at IS NULL`,
      [cleanEmail, purpose]
    );
  },

  async createEmailChallenge({
    email,
    purpose,
    otpHash,
    userId = null,
    pendingRegistrationId = null,
    expiresInMinutes = 5,
    maxAttempts = 5,
    resendCount = 0,
    metadata = null,
  }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    await this.invalidatePreviousEmailChallenges(cleanEmail, purpose);

    const [result] = await pool.execute(
      `INSERT INTO email_otp_challenges
        (pending_registration_id, user_id, email, purpose, otp_hash, expires_at,
         attempts, max_attempts, resend_count, metadata, last_sent_at)
       VALUES (?, ?, ?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? MINUTE), 0, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [
        pendingRegistrationId,
        userId,
        cleanEmail,
        purpose,
        otpHash,
        expiresInMinutes,
        maxAttempts,
        resendCount,
        metadata ? JSON.stringify(metadata) : null,
      ]
    );

    return Number(result.insertId);
  },

  async incrementEmailAttempts(challengeId) {
    await pool.execute(
      `UPDATE email_otp_challenges SET attempts = attempts + 1 WHERE id = ?`,
      [challengeId]
    );
  },

  async consumeEmailChallenge(challengeId, conn = pool) {
    await conn.execute(
      `UPDATE email_otp_challenges
       SET verified_at = COALESCE(verified_at, CURRENT_TIMESTAMP),
           consumed_at = COALESCE(consumed_at, CURRENT_TIMESTAMP)
       WHERE id = ?`,
      [challengeId]
    );
  },

  async deleteEmailChallengeById(challengeId) {
    if (!challengeId) return;
    await pool.execute(`DELETE FROM email_otp_challenges WHERE id = ?`, [challengeId]);
  },

  // --------------------------------------------------------------------------
  // password_reset_tokens (cryptographic reset tokens)
  // --------------------------------------------------------------------------
  async createPasswordResetToken(userId, expiresInMinutes = 15) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await pool.execute(
      `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE user_id = ? AND used_at IS NULL`,
      [userId]
    );

    await pool.execute(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? MINUTE))`,
      [userId, tokenHash, expiresInMinutes]
    );

    return rawToken;
  },

  async consumePasswordResetToken(rawToken, conn = pool) {
    const tokenHash = crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
    const [rows] = await conn.execute(
      `SELECT *, expires_at <= CURRENT_TIMESTAMP AS is_expired
       FROM password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL
       LIMIT 1`,
      [tokenHash]
    );
    const record = rows[0];
    if (!record || Boolean(record.is_expired)) {
      return null;
    }
    await conn.execute(
      `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [record.id]
    );
    return record;
  },
};
