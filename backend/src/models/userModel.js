import bcrypt from 'bcryptjs';
import { pool } from '../config/database.js';

export const userModel = {
  toSafeUser(user) {
    if (!user) return null;
    let parsedGenres = [];
    if (typeof user.genres === 'string') {
      try {
        parsedGenres = JSON.parse(user.genres);
      } catch {
        parsedGenres = [];
      }
    } else if (Array.isArray(user.genres)) {
      parsedGenres = user.genres;
    }

    return {
      id: Number(user.id),
      username: user.username || null,
      fullName: user.full_name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      accountStatus: user.account_status || (user.is_active ? 'active' : 'deactivated'),
      dateOfBirth: user.date_of_birth || null,
      gender: user.gender || null,
      cityId: user.city_id ? Number(user.city_id) : null,
      cityName: user.city_name || null,
      avatarUrl: user.avatar_url,
      avatarStyle: user.avatar_style || 'masculine',
      bio: user.bio,
      primaryInstrument: user.primary_instrument,
      genres: parsedGenres,
      emailVerified: Boolean(user.email_verified_at),
      mobileVerified: Boolean(user.mobile_verified_at),
      profileCompleted: Boolean(user.profile_completed_at),
      profileCompletedAt: user.profile_completed_at || null,
      createdAt: user.created_at,
      lastLoginAt: user.last_login_at,
    };
  },

  async findById(id, { includeInactive = false, conn = pool } = {}) {
    const activeClause = includeInactive ? 'u.deleted_at IS NULL' : "u.is_active = 1 AND u.account_status = 'active' AND u.deleted_at IS NULL";
    const [rows] = await conn.execute(
      `SELECT u.*, c.city_name, mp.avatar_style
       FROM users u
       LEFT JOIN cities c ON c.id = u.city_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       WHERE u.id = ? AND ${activeClause}
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findByUsername(username, { includeInactive = false, conn = pool } = {}) {
    if (!username) return null;
    const activeClause = includeInactive ? '1=1' : "u.is_active = 1 AND u.account_status = 'active' AND u.deleted_at IS NULL";
    const [rows] = await conn.execute(
      `SELECT u.*, c.city_name, mp.avatar_style
       FROM users u
       LEFT JOIN cities c ON c.id = u.city_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       WHERE LOWER(u.username) = LOWER(?) AND ${activeClause}
       LIMIT 1`,
      [username.trim()]
    );
    return rows[0] || null;
  },

  async findByIdentifier(identifier, { includeInactive = false, conn = pool } = {}) {
    const raw = String(identifier || '').trim();
    if (!raw) return null;
    const activeClause = includeInactive ? 'u.deleted_at IS NULL' : "u.is_active = 1 AND u.account_status = 'active' AND u.deleted_at IS NULL";

    if (raw.includes('@')) {
      const [rows] = await conn.execute(
        `SELECT u.*, c.city_name, mp.avatar_style
         FROM users u
         LEFT JOIN cities c ON c.id = u.city_id
         LEFT JOIN musician_profiles mp ON mp.user_id = u.id
         WHERE LOWER(u.email) = LOWER(?) AND ${activeClause}
         LIMIT 1`,
        [raw]
      );
      return rows[0] || null;
    }

    const cleanedMobile = raw.replace(/[\s()-]/g, '');
    const isPhoneLike = /^\+?[0-9]{10,15}$/.test(cleanedMobile);
    if (isPhoneLike) {
      const stripped10 = cleanedMobile.replace(/^\+?91/, '').replace(/^0+/, '');
      const withPlus91 = cleanedMobile.startsWith('+') ? cleanedMobile : `+91${stripped10}`;
      const [rows] = await conn.execute(
        `SELECT u.*, c.city_name, mp.avatar_style
         FROM users u
         LEFT JOIN cities c ON c.id = u.city_id
         LEFT JOIN musician_profiles mp ON mp.user_id = u.id
         WHERE (u.mobile = ? OR u.mobile = ? OR u.mobile = ?) AND ${activeClause}
         LIMIT 1`,
        [cleanedMobile, withPlus91, stripped10]
      );
      if (rows[0]) return rows[0];
    }

    const [rows] = await conn.execute(
      `SELECT u.*, c.city_name, mp.avatar_style
       FROM users u
       LEFT JOIN cities c ON c.id = u.city_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       WHERE LOWER(u.username) = LOWER(?) AND ${activeClause}
       LIMIT 1`,
      [raw.replace(/^@/, '')]
    );
    return rows[0] || null;
  },

  async findByEmail(email, { includeInactive = true, conn = pool } = {}) {
    if (!email) return null;
    const activeClause = includeInactive ? '1=1' : "is_active = 1 AND account_status = 'active' AND deleted_at IS NULL";
    const [rows] = await conn.execute(
      `SELECT * FROM users WHERE LOWER(email) = LOWER(?) AND ${activeClause} LIMIT 1`,
      [email.trim()]
    );
    return rows[0] || null;
  },

  async findByMobile(mobile, { includeInactive = true, conn = pool } = {}) {
    if (!mobile) return null;
    const cleaned = mobile.trim().replace(/[\s()-]/g, '');
    const stripped10 = cleaned.replace(/^\+?91/, '').replace(/^0+/, '');
    const withPlus91 = cleaned.startsWith('+') ? cleaned : `+91${stripped10}`;
    const activeClause = includeInactive ? '1=1' : "is_active = 1 AND account_status = 'active' AND deleted_at IS NULL";
    const [rows] = await conn.execute(
      `SELECT * FROM users WHERE (mobile = ? OR mobile = ? OR mobile = ?) AND ${activeClause} LIMIT 1`,
      [cleaned, withPlus91, stripped10]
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

  async create(
    {
      username = null,
      fullName,
      email = null,
      mobile = null,
      password = null,
      passwordHash: preHashed = null,
      dateOfBirth = null,
      gender = null,
      cityId = null,
      role = 'musician',
      bio = null,
      avatarUrl = null,
      avatarStyle = 'masculine',
      emailVerified = false,
      mobileVerified = false,
    },
    conn = pool
  ) {
    const passwordHash = preHashed || (password ? await this.hashPassword(password) : null);
    const cleanEmail = email ? email.trim().toLowerCase() : null;
    const cleanMobile = mobile ? mobile.trim() : null;
    const cleanUsername = username ? username.trim().toLowerCase() : null;
    const emailVerifiedAt = emailVerified ? new Date() : null;
    const mobileVerifiedAt = mobileVerified ? new Date() : null;

    const [result] = await conn.execute(
      `INSERT INTO users
        (username, full_name, email, mobile, password_hash, date_of_birth, gender, city_id,
         role, account_status, bio, avatar_url, email_verified_at, mobile_verified_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, 1)`,
      [
        cleanUsername,
        fullName.trim(),
        cleanEmail,
        cleanMobile,
        passwordHash,
        dateOfBirth || null,
        gender || null,
        cityId || null,
        role,
        bio,
        avatarUrl,
        emailVerifiedAt,
        mobileVerifiedAt,
      ]
    );

    const userId = result.insertId;

    // Assign default role in user_roles
    const [roleRows] = await conn.execute(`SELECT id FROM roles WHERE role_name = ? LIMIT 1`, [role]);
    if (roleRows[0]) {
      await conn.execute(
        `INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`,
        [userId, roleRows[0].id]
      );
    }

    // Create default user_preferences & musician_profiles rows
    await conn.execute(
      `INSERT IGNORE INTO user_preferences (user_id, avatar_style, profile_visibility, preferred_language)
       VALUES (?, ?, 'public', 'English')`,
      [userId, avatarStyle === 'feminine' ? 'feminine' : 'masculine']
    );

    await conn.execute(
      `INSERT IGNORE INTO musician_profiles (user_id, bio, profile_photo_url, avatar_style)
       VALUES (?, ?, ?, ?)`,
      [userId, bio, avatarUrl, avatarStyle === 'feminine' ? 'feminine' : 'masculine']
    );

    return this.findById(userId, { conn });
  },

  async updatePassword(userId, newPassword, conn = pool) {
    const passwordHash = await this.hashPassword(newPassword);
    await conn.execute(
      `UPDATE users
       SET password_hash = ?, auth_version = auth_version + 1, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [passwordHash, userId]
    );
  },

  async updateLastLogin(userId) {
    await pool.execute(`UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?`, [userId]);
  },

  async markVerified(userId, type) {
    const column = type === 'email' ? 'email_verified_at' : 'mobile_verified_at';
    await pool.execute(`UPDATE users SET ${column} = CURRENT_TIMESTAMP WHERE id = ?`, [userId]);
  },

  async setAccountStatus(userId, status) {
    const isActive = status === 'active' ? 1 : 0;
    await pool.execute(
      `UPDATE users SET account_status = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [status, isActive, userId]
    );
  },
};
