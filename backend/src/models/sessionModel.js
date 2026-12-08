import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database.js';
import { env } from '../config/env.js';

export const sessionModel = {
  hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  },

  async createSession({ userId, ipAddress = null, userAgent = null, expiresInDays = 7 }, conn = pool) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const deviceInfo = userAgent ? String(userAgent).slice(0, 500) : null;

    await conn.execute(
      `INSERT INTO user_sessions (user_id, session_token_hash, device_info, ip_address, expires_at, last_used_at)
       VALUES (?, ?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? DAY), CURRENT_TIMESTAMP)`,
      [userId, tokenHash, deviceInfo, ipAddress, expiresInDays]
    );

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
      `SELECT s.*, u.id AS user_id, u.full_name, u.email, u.mobile, u.role, u.is_active, u.account_status, u.auth_version
       FROM user_sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.session_token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > CURRENT_TIMESTAMP
         AND u.is_active = 1
         AND u.account_status = 'active'
         AND u.deleted_at IS NULL
       LIMIT 1`,
      [tokenHash]
    );
    if (rows[0]) return rows[0];

    // Fallback check against legacy auth_sessions if a legacy session existed
    const [legacyRows] = await pool.execute(
      `SELECT s.*, u.id AS user_id, u.full_name, u.email, u.mobile, u.role, u.is_active, u.account_status, u.auth_version
       FROM auth_sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.session_token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > CURRENT_TIMESTAMP
         AND u.is_active = 1
         AND u.account_status = 'active'
         AND u.deleted_at IS NULL
       LIMIT 1`,
      [tokenHash]
    );
    return legacyRows[0] || null;
  },

  async listUserSessions(userId, currentRawToken = null) {
    const currentHash = currentRawToken ? this.hashToken(currentRawToken) : null;
    const [rows] = await pool.execute(
      `SELECT id, device_info, ip_address, expires_at, last_used_at, created_at,
              (session_token_hash = ?) AS is_current
       FROM user_sessions
       WHERE user_id = ? AND revoked_at IS NULL AND expires_at > CURRENT_TIMESTAMP
       ORDER BY last_used_at DESC, id DESC`,
      [currentHash, userId]
    );
    return rows.map((r) => ({
      id: Number(r.id),
      deviceInfo: r.device_info,
      ipAddress: r.ip_address,
      expiresAt: r.expires_at,
      lastUsedAt: r.last_used_at,
      createdAt: r.created_at,
      isCurrent: Boolean(r.is_current),
    }));
  },

  async touchSession(sessionId) {
    await pool.execute(
      `UPDATE user_sessions SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [sessionId]
    );
  },

  async revokeSession(rawToken) {
    const tokenHash = this.hashToken(rawToken);
    await pool.execute(
      `UPDATE user_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE session_token_hash = ? AND revoked_at IS NULL`,
      [tokenHash]
    );
    await pool.execute(
      `UPDATE auth_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE session_token_hash = ? AND revoked_at IS NULL`,
      [tokenHash]
    );
  },

  async revokeSessionById(sessionId, userId) {
    const [result] = await pool.execute(
      `UPDATE user_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ? AND revoked_at IS NULL`,
      [sessionId, userId]
    );
    return result.affectedRows > 0;
  },

  async revokeAllUserSessions(userId, conn = pool) {
    await conn.execute(
      `UPDATE user_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND revoked_at IS NULL`,
      [userId]
    );
    await conn.execute(
      `UPDATE auth_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND revoked_at IS NULL`,
      [userId]
    );
  },
};
