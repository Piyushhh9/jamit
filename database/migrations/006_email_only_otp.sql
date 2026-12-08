-- ==============================================================================
-- Migration 006: Email-Only OTP Challenge Table & Cleanup (Non-Destructive)
-- Database: jammit_db (MySQL 8.0+)
-- Preserves all existing users, profiles, pending registrations, and platform data.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS email_otp_challenges (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  pending_registration_id BIGINT UNSIGNED NULL,
  user_id BIGINT UNSIGNED NULL,
  email VARCHAR(254) NOT NULL,
  purpose ENUM('EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN') NOT NULL,
  otp_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  verified_at DATETIME NULL DEFAULT NULL,
  consumed_at DATETIME NULL DEFAULT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  max_attempts TINYINT UNSIGNED NOT NULL DEFAULT 5,
  resend_count INT UNSIGNED NOT NULL DEFAULT 0,
  last_sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_email_otp_email_purpose (email, purpose),
  KEY ix_email_otp_pending_reg (pending_registration_id),
  KEY ix_email_otp_user_id (user_id),
  KEY ix_email_otp_expires_at (expires_at),
  KEY ix_email_otp_consumed (consumed_at),
  CONSTRAINT fk_email_otp_pending_reg
    FOREIGN KEY (pending_registration_id) REFERENCES pending_registrations(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_email_otp_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
