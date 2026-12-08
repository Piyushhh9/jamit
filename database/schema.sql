-- ==============================================================================
-- Jammit Platform — Complete Authentication Database Schema
-- Database: jammit_db
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS jammit_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jammit_db;

-- ------------------------------------------------------------------------------
-- Table 1: users
-- Core user entity storing musician identity and credentials
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(254) NULL,
  mobile VARCHAR(32) NULL,
  password_hash VARCHAR(255) NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'musician',
  avatar_url VARCHAR(2048) NULL DEFAULT 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop',
  bio TEXT NULL,
  primary_instrument VARCHAR(150) NULL DEFAULT 'Guitar',
  genres JSON NULL,
  email_verified_at TIMESTAMP NULL DEFAULT NULL,
  mobile_verified_at TIMESTAMP NULL DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  auth_version INT UNSIGNED NOT NULL DEFAULT 0,
  last_login_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_mobile (mobile),
  KEY ix_users_active_deleted (is_active, deleted_at),
  KEY ix_users_created_at (created_at),
  CONSTRAINT chk_users_has_identifier CHECK (email IS NOT NULL OR mobile IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Table 2: auth_otp_challenges
-- Purpose-bound OTP challenges for registration, login, and password reset
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auth_otp_challenges (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  identifier VARCHAR(254) NOT NULL,
  purpose ENUM('registration', 'login', 'password_reset') NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempt_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  max_attempts TINYINT UNSIGNED NOT NULL DEFAULT 5,
  consumed_at DATETIME NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  metadata JSON NULL,
  PRIMARY KEY (id),
  KEY ix_auth_otp_identifier_purpose (identifier, purpose),
  KEY ix_auth_otp_expires_at (expires_at),
  KEY ix_auth_otp_user_id (user_id),
  KEY ix_auth_otp_consumed_at (consumed_at),
  CONSTRAINT fk_auth_otp_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- Table 3: auth_sessions
-- Secure database-backed sessions with hashed session tokens
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auth_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  session_token_hash CHAR(64) NOT NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(512) NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL DEFAULT NULL,
  last_used_at DATETIME NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_auth_sessions_token_hash (session_token_hash),
  KEY ix_auth_sessions_user_id (user_id),
  KEY ix_auth_sessions_expires_at (expires_at),
  KEY ix_auth_sessions_revoked_at (revoked_at),
  CONSTRAINT fk_auth_sessions_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

