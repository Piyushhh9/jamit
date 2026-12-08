import { pool } from '../config/database.js';

export const otpModel = {
  async getLatestChallenge(identifier, purpose) {
    const cleanId = identifier.trim().toLowerCase();
    const [rows] = await pool.execute(
      `SELECT id, user_id, identifier, purpose, otp_hash, expires_at, attempt_count, max_attempts,
              consumed_at, created_at, last_sent_at, metadata,
              TIMESTAMPDIFF(SECOND, last_sent_at, CURRENT_TIMESTAMP) AS seconds_since_last_sent,
              GREATEST(TIMESTAMPDIFF(SECOND, CURRENT_TIMESTAMP, expires_at), 0) AS seconds_until_expiry,
              expires_at <= CURRENT_TIMESTAMP AS is_expired
       FROM auth_otp_challenges
       WHERE identifier = ? AND purpose = ? AND consumed_at IS NULL
       ORDER BY id DESC
       LIMIT 1`,
      [cleanId, purpose]
    );
    return rows[0] || null;
  },

  async invalidatePreviousChallenges(identifier, purpose) {
    const cleanId = identifier.trim().toLowerCase();
    await pool.execute(
      `UPDATE auth_otp_challenges
       SET consumed_at = CURRENT_TIMESTAMP
       WHERE identifier = ? AND purpose = ? AND consumed_at IS NULL`,
      [cleanId, purpose]
    );
  },

  async createChallenge({ identifier, purpose, otpHash, userId = null, expiresInMinutes = 5, metadata = null }) {
    const cleanId = identifier.trim().toLowerCase();
    
    // Invalidate any active previous challenge for this identifier & purpose
    await this.invalidatePreviousChallenges(cleanId, purpose);

    const [result] = await pool.execute(
      `INSERT INTO auth_otp_challenges 
        (user_id, identifier, purpose, otp_hash, expires_at, attempt_count, max_attempts, metadata, last_sent_at)
       VALUES (?, ?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? MINUTE), 0, 5, ?, CURRENT_TIMESTAMP)`,
      [
        userId,
        cleanId,
        purpose,
        otpHash,
        expiresInMinutes,
        metadata ? JSON.stringify(metadata) : null,
      ]
    );

    return result.insertId;
  },

  async incrementAttempts(challengeId) {
    await pool.execute(
      `UPDATE auth_otp_challenges 
       SET attempt_count = attempt_count + 1 
       WHERE id = ?`,
      [challengeId]
    );
  },

  async consumeChallenge(challengeId) {
    await pool.execute(
      `UPDATE auth_otp_challenges 
       SET consumed_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [challengeId]
    );
  },
};

