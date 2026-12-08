import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database.js';
import { env } from '../config/env.js';

export const sessionModel = {
  hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  },

  async createSession({ userId, ipAddress = null, userAgent = null, expiresInDays = 7 }) {
    // Generate a secure raw session token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);

    await pool.execute(
      `INSERT INTO auth_sessions (user_id, session_token_hash, ip_address, user_agent, expires_at, last_used_at)
       VALUES (?, ?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? DAY), CURRENT_TIMESTAMP)`,
      [userId, tokenHash, ipAddress, userAgent, expiresInDays]
    );

    // Sign a compact JWT enclosing the raw session token and user ID
    const signedToken = jwt.sign(
      { sub: String(userId), sid: rawToken },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );

    return { token: signedToken, rawToken };
  },

  async findActiveSession(rawToken) {
    const tokenHash = this.hashToken(rawToken);
    const [rows] = await pool.execute(
      `SELECT s.*, u.id AS user_id, u.full_name, u.email, u.mobile, u.role, u.is_active, u.auth_version
       FROM auth_sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.session_token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > CURRENT_TIMESTAMP
         AND u.is_active = 1
         AND u.deleted_at IS NULL
       LIMIT 1`,
      [tokenHash]
    );
    return rows[0] || null;
  },

  async touchSession(sessionId) {
    await pool.execute(
      `UPDATE auth_sessions SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [sessionId]
    );
  },

  async revokeSession(rawToken) {
    const tokenHash = this.hashToken(rawToken);
    await pool.execute(
      `UPDATE auth_sessions 
       SET revoked_at = CURRENT_TIMESTAMP 
       WHERE session_token_hash = ? AND revoked_at IS NULL`,
      [tokenHash]
    );
  },

  async revokeAllUserSessions(userId) {
    await pool.execute(
      `UPDATE auth_sessions 
       SET revoked_at = CURRENT_TIMESTAMP 
       WHERE user_id = ? AND revoked_at IS NULL`,
      [userId]
    );
  },
};

