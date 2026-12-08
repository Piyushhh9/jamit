import { pool } from '../config/database.js';

export const pendingRegistrationModel = {
  async create({
    username,
    fullName,
    email,
    phone = null,
    passwordHash,
    payload = {},
    expiresInMinutes = 30,
  }) {
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone ? phone.trim() : null;

    // Mark any prior unconsumed pending registration with same username/phone/email as expired
    await pool.execute(
      `UPDATE pending_registrations
       SET consumed_at = CURRENT_TIMESTAMP
       WHERE consumed_at IS NULL
         AND (username = ? OR LOWER(email) = ? OR (? IS NOT NULL AND phone = ?))`,
      [cleanUsername, cleanEmail, cleanPhone, cleanPhone]
    );

    const [result] = await pool.execute(
      `INSERT INTO pending_registrations
        (username, full_name, email, phone, password_hash, registration_payload, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? MINUTE))`,
      [
        cleanUsername,
        fullName.trim(),
        cleanEmail,
        cleanPhone,
        passwordHash,
        JSON.stringify(payload),
        expiresInMinutes,
      ]
    );

    return this.findById(result.insertId);
  },

  async findById(id, conn = pool) {
    const [rows] = await conn.execute(
      `SELECT *, expires_at <= CURRENT_TIMESTAMP AS is_expired
       FROM pending_registrations
       WHERE id = ? AND consumed_at IS NULL
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findLatestByDestination(email, conn = pool) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const [rows] = await conn.execute(
      `SELECT *, expires_at <= CURRENT_TIMESTAMP AS is_expired
       FROM pending_registrations
       WHERE consumed_at IS NULL AND LOWER(email) = ?
       ORDER BY id DESC
       LIMIT 1`,
      [cleanEmail]
    );
    return rows[0] || null;
  },

  async markMobileVerified(id, conn = pool) {
    await conn.execute(
      `UPDATE pending_registrations SET mobile_verified_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );
  },

  async markEmailVerified(id, conn = pool) {
    await conn.execute(
      `UPDATE pending_registrations SET email_verified_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );
  },

  async consume(id, conn = pool) {
    await conn.execute(
      `UPDATE pending_registrations SET consumed_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );
  },
};
