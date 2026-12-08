import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DATABASE_DIR = path.resolve(__dirname, '../../../database');
const MIGRATIONS_DIR = path.join(ROOT_DATABASE_DIR, 'migrations');
const SEEDS_DIR = path.join(ROOT_DATABASE_DIR, 'seeds');

async function columnExists(conn, tableName, columnName) {
  const [rows] = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [env.DB_NAME, tableName, columnName]
  );
  return rows.length > 0;
}

async function indexExists(conn, tableName, indexName) {
  const [rows] = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [env.DB_NAME, tableName, indexName]
  );
  return rows.length > 0;
}

async function constraintExists(conn, tableName, constraintName) {
  const [rows] = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? LIMIT 1`,
    [env.DB_NAME, tableName, constraintName]
  );
  return rows.length > 0;
}

async function upgradeLegacyUsersTable(conn) {
  const [tables] = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' LIMIT 1`,
    [env.DB_NAME]
  );
  if (tables.length === 0) return;

  const alterColumns = [
    ['username', 'ADD COLUMN username VARCHAR(60) NULL AFTER id'],
    ['phone', 'ADD COLUMN phone VARCHAR(32) GENERATED ALWAYS AS (mobile) VIRTUAL AFTER mobile'],
    ['date_of_birth', 'ADD COLUMN date_of_birth DATE NULL AFTER password_hash'],
    ['gender', "ADD COLUMN gender ENUM('male', 'female', 'non_binary', 'prefer_not_to_say') NULL AFTER date_of_birth"],
    ['city_id', 'ADD COLUMN city_id BIGINT UNSIGNED NULL AFTER gender'],
    ['account_status', "ADD COLUMN account_status ENUM('active', 'deactivated', 'suspended') NOT NULL DEFAULT 'active' AFTER role"],
    ['phone_verified_at', 'ADD COLUMN phone_verified_at TIMESTAMP GENERATED ALWAYS AS (mobile_verified_at) VIRTUAL AFTER mobile_verified_at'],
    ['profile_completed_at', 'ADD COLUMN profile_completed_at TIMESTAMP NULL DEFAULT NULL AFTER mobile_verified_at'],
  ];

  for (const [col, clause] of alterColumns) {
    if (!(await columnExists(conn, 'users', col))) {
      await conn.query(`ALTER TABLE users ${clause}`);
    }
  }

  if (!(await indexExists(conn, 'users', 'uq_users_username'))) {
    await conn.query('ALTER TABLE users ADD UNIQUE KEY uq_users_username (username)');
  }
  if (!(await indexExists(conn, 'users', 'ix_users_city_id'))) {
    await conn.query('ALTER TABLE users ADD KEY ix_users_city_id (city_id)');
  }
  if (!(await indexExists(conn, 'users', 'ix_users_account_status'))) {
    await conn.query('ALTER TABLE users ADD KEY ix_users_account_status (account_status)');
  }
  if (!(await constraintExists(conn, 'users', 'fk_users_city'))) {
    await conn.query(
      'ALTER TABLE users ADD CONSTRAINT fk_users_city FOREIGN KEY (city_id) REFERENCES cities(id) ON DELETE SET NULL ON UPDATE CASCADE'
    );
  }
}

async function upgradeEmailOnlyOtpSchema(conn) {
  const [pendingCols] = await conn.query(
    `SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'pending_registrations' AND COLUMN_NAME = 'phone' LIMIT 1`,
    [env.DB_NAME]
  );
  if (pendingCols[0]?.IS_NULLABLE === 'NO') {
    await conn.query(`ALTER TABLE pending_registrations MODIFY COLUMN phone VARCHAR(32) NULL DEFAULT NULL`);
  }

  // Safely invalidate any stale unverified mobile OTP challenges without touching user accounts
  const [vcTable] = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.TABLES
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'otp_verification_challenges' LIMIT 1`,
    [env.DB_NAME]
  );
  if (vcTable.length > 0) {
    await conn.query(
      `UPDATE otp_verification_challenges
       SET verified_at = COALESCE(verified_at, CURRENT_TIMESTAMP)
       WHERE verification_type IN ('mobile_registration', 'mobile_verify') AND verified_at IS NULL`
    );
  }
}

export async function runMigrations({ withSeeds = false } = {}) {
  const connection = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    multipleStatements: true,
    timezone: 'Z',
  });

  try {
    try {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
    } catch (err) {
      if (err.code !== 'ER_DBACCESS_DENIED_ERROR' && err.code !== 'ER_ACCESS_DENIED_ERROR') {
        throw err;
      }
    }
    await connection.query(`USE \`${env.DB_NAME}\``);

    const files = (await fs.readdir(MIGRATIONS_DIR))
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
      await connection.query(sql);

      if (file === '001_auth_and_users.sql') {
        await upgradeLegacyUsersTable(connection);
      }
      if (file === '006_email_only_otp.sql') {
        await upgradeEmailOnlyOtpSchema(connection);
      }

      await connection.query(
        'INSERT IGNORE INTO schema_migrations (migration_name) VALUES (?)',
        [file]
      );
      console.log(`Applied migration: ${file}`);
    }

    if (withSeeds) {
      const seedFiles = (await fs.readdir(SEEDS_DIR))
        .filter((f) => f.endsWith('.sql'))
        .sort();
      for (const file of seedFiles) {
        const sql = await fs.readFile(path.join(SEEDS_DIR, file), 'utf8');
        await connection.query(sql);
        console.log(`Applied seed: ${file}`);
      }
    }
  } finally {
    await connection.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const withSeeds = process.argv.includes('--seed');
  runMigrations({ withSeeds })
    .then(() => {
      console.log('Database migration complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
