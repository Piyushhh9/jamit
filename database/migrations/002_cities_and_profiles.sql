-- ==============================================================================
-- Migration 002: Musician Profiles, Instruments, Genres, Portfolio & Socials
-- Database: jammit_db (MySQL 8.0+)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS instruments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  instrument_name VARCHAR(100) NOT NULL,
  category VARCHAR(80) NOT NULL,
  icon VARCHAR(16) NULL DEFAULT '🎵',
  PRIMARY KEY (id),
  UNIQUE KEY uq_instruments_name (instrument_name),
  KEY ix_instruments_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS genres (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  genre_name VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_genres_name (genre_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS musician_profiles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  bio TEXT NULL,
  overall_experience_years DECIMAL(4, 1) NULL DEFAULT 0.0,
  skill_level ENUM('Beginner', 'Intermediate', 'Advanced', 'Professional') NOT NULL DEFAULT 'Intermediate',
  profile_photo_url VARCHAR(2048) NULL,
  avatar_style ENUM('masculine', 'feminine') NOT NULL DEFAULT 'masculine',
  preferred_area_id BIGINT UNSIGNED NULL,
  preferred_area VARCHAR(150) NULL,
  preferred_languages JSON NULL,
  preferred_collaboration_type VARCHAR(150) NULL,
  preferred_jam_timings VARCHAR(150) NULL,
  expected_contribution_min DECIMAL(10, 2) NULL,
  expected_contribution_max DECIMAL(10, 2) NULL,
  average_rating DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
  review_count INT UNSIGNED NOT NULL DEFAULT 0,
  completed_jams_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_musician_profiles_user (user_id),
  KEY ix_musician_profiles_skill (skill_level),
  KEY ix_musician_profiles_area (preferred_area_id),
  CONSTRAINT fk_musician_profiles_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_musician_profiles_area
    FOREIGN KEY (preferred_area_id) REFERENCES areas(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS musician_specializations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  musician_profile_id BIGINT UNSIGNED NOT NULL,
  instrument_id BIGINT UNSIGNED NOT NULL,
  experience_years DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
  skill_level ENUM('Beginner', 'Intermediate', 'Advanced', 'Professional') NOT NULL DEFAULT 'Intermediate',
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_musician_spec_pair (musician_profile_id, instrument_id),
  KEY ix_musician_spec_instrument (instrument_id),
  CONSTRAINT fk_musician_spec_profile
    FOREIGN KEY (musician_profile_id) REFERENCES musician_profiles(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_musician_spec_instrument
    FOREIGN KEY (instrument_id) REFERENCES instruments(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS musician_genres (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  musician_profile_id BIGINT UNSIGNED NOT NULL,
  genre_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_musician_genres_pair (musician_profile_id, genre_id),
  KEY ix_musician_genres_genre (genre_id),
  CONSTRAINT fk_musician_genres_profile
    FOREIGN KEY (musician_profile_id) REFERENCES musician_profiles(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_musician_genres_genre
    FOREIGN KEY (genre_id) REFERENCES genres(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS musician_availability (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  musician_profile_id BIGINT UNSIGNED NOT NULL,
  weekday TINYINT UNSIGNED NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  availability_status ENUM('available', 'busy', 'unavailable') NOT NULL DEFAULT 'available',
  PRIMARY KEY (id),
  KEY ix_musician_avail_profile (musician_profile_id, weekday),
  CONSTRAINT fk_musician_avail_profile
    FOREIGN KEY (musician_profile_id) REFERENCES musician_profiles(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_musician_avail_weekday CHECK (weekday <= 6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS musician_portfolio (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  musician_profile_id BIGINT UNSIGNED NOT NULL,
  media_type ENUM('video', 'audio', 'image', 'link') NOT NULL DEFAULT 'video',
  media_url VARCHAR(2048) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_musician_portfolio_profile (musician_profile_id),
  CONSTRAINT fk_musician_portfolio_profile
    FOREIGN KEY (musician_profile_id) REFERENCES musician_profiles(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_social_links (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  platform VARCHAR(60) NOT NULL,
  profile_url VARCHAR(512) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_social_platform (user_id, platform),
  CONSTRAINT fk_user_social_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
