import bcrypt from 'bcryptjs';
import { pool } from '../config/database.js';

export const userModel = {
  toSafeUser(user) {
    if (!user) return null;
    return {
      id: Number(user.id),
      fullName: user.full_name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      avatarUrl: user.avatar_url,
      bio: user.bio,
      primaryInstrument: user.primary_instrument,
      genres: typeof user.genres === 'string' ? JSON.parse(user.genres) : (user.genres || []),
      emailVerified: Boolean(user.email_verified_at),
      mobileVerified: Boolean(user.mobile_verified_at),
      createdAt: user.created_at,
      lastLoginAt: user.last_login_at,
    };
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT * FROM users WHERE id = ? AND is_active = 1 AND deleted_at IS NULL LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findByIdentifier(identifier) {
    const isEmail = identifier.includes('@');
    const field = isEmail ? 'email' : 'mobile';
    const cleanValue = isEmail ? identifier.trim().toLowerCase() : identifier.trim();

    const [rows] = await pool.execute(
      `SELECT * FROM users WHERE ${field} = ? AND is_active = 1 AND deleted_at IS NULL LIMIT 1`,
      [cleanValue]
    );
    return rows[0] || null;
  },

  async findByEmail(email) {
    if (!email) return null;
    const [rows] = await pool.execute(
      `SELECT * FROM users WHERE email = ? AND is_active = 1 AND deleted_at IS NULL LIMIT 1`,
      [email.trim().toLowerCase()]
    );
    return rows[0] || null;
  },

  async findByMobile(mobile) {
    if (!mobile) return null;
    const [rows] = await pool.execute(
      `SELECT * FROM users WHERE mobile = ? AND is_active = 1 AND deleted_at IS NULL LIMIT 1`,
      [mobile.trim()]
    );
    return rows[0] || null;
  },

  async hashPassword(password) {
    if (!password) return null;
    return bcrypt.hash(password, 12);
  },

  async comparePassword(plainPassword, passwordHash) {
    if (!plainPassword || !passwordHash) return false;
    return bcrypt.compare(plainPassword, passwordHash);
  },

  async create({ fullName, email, mobile, password, role = 'musician', bio = null, avatarUrl = null, emailVerified = false, mobileVerified = false }) {
    const passwordHash = password ? await this.hashPassword(password) : null;
    const cleanEmail = email ? email.trim().toLowerCase() : null;
    const cleanMobile = mobile ? mobile.trim() : null;
    const emailVerifiedAt = emailVerified ? new Date() : null;
    const mobileVerifiedAt = mobileVerified ? new Date() : null;

    const [result] = await pool.execute(
      `INSERT INTO users (full_name, email, mobile, password_hash, role, bio, avatar_url, email_verified_at, mobile_verified_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        fullName.trim(),
        cleanEmail,
        cleanMobile,
        passwordHash,
        role,
        bio,
        avatarUrl,
        emailVerifiedAt,
        mobileVerifiedAt,
      ]
    );

    return this.findById(result.insertId);
  },

  async updatePassword(userId, newPassword) {
    const passwordHash = await this.hashPassword(newPassword);
    await pool.execute(
      `UPDATE users 
       SET password_hash = ?, auth_version = auth_version + 1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [passwordHash, userId]
    );
  },

  async updateLastLogin(userId) {
    await pool.execute(
      `UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [userId]
    );
  },

  async markVerified(userId, type) {
    const column = type === 'email' ? 'email_verified_at' : 'mobile_verified_at';
    await pool.execute(
      `UPDATE users SET ${column} = CURRENT_TIMESTAMP WHERE id = ?`,
      [userId]
    );
  },
};

