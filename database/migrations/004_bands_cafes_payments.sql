-- ==============================================================================
-- Migration 004: Bands, Cafes, Live Gigs, Table Bookings & Razorpay Payments
-- Database: jammit_db (MySQL 8.0+)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- G. Bands and Contact Requests
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bands (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  owner_user_id BIGINT UNSIGNED NOT NULL,
  band_name VARCHAR(180) NOT NULL,
  tagline VARCHAR(255) NULL,
  description TEXT NOT NULL,
  genre_id BIGINT UNSIGNED NOT NULL,
  city_id BIGINT UNSIGNED NOT NULL,
  area_id BIGINT UNSIGNED NULL,
  logo_url VARCHAR(2048) NULL,
  price_per_event DECIMAL(10, 2) NULL DEFAULT 0.00,
  events_played INT UNSIGNED NOT NULL DEFAULT 0,
  performance_experience TEXT NULL,
  social_links JSON NULL,
  availability_notes VARCHAR(255) NULL,
  contact_preferences VARCHAR(255) NULL,
  contact_email_private VARCHAR(254) NULL,
  contact_phone_private VARCHAR(32) NULL,
  average_rating DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
  review_count INT UNSIGNED NOT NULL DEFAULT 0,
  band_status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_bands_city_status (city_id, band_status),
  KEY ix_bands_genre (genre_id),
  KEY ix_bands_owner (owner_user_id),
  CONSTRAINT fk_bands_owner
    FOREIGN KEY (owner_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_bands_genre
    FOREIGN KEY (genre_id) REFERENCES genres(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_bands_city
    FOREIGN KEY (city_id) REFERENCES cities(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_bands_area
    FOREIGN KEY (area_id) REFERENCES areas(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS band_members (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  band_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  member_name VARCHAR(150) NOT NULL,
  member_role VARCHAR(100) NOT NULL,
  instrument_id BIGINT UNSIGNED NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_band_members_band (band_id),
  KEY ix_band_members_user (user_id),
  CONSTRAINT fk_band_members_band
    FOREIGN KEY (band_id) REFERENCES bands(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_band_members_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_band_members_instrument
    FOREIGN KEY (instrument_id) REFERENCES instruments(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS band_media (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  band_id BIGINT UNSIGNED NOT NULL,
  media_type ENUM('video', 'audio', 'image') NOT NULL DEFAULT 'video',
  media_url VARCHAR(2048) NOT NULL,
  title VARCHAR(180) NULL,
  PRIMARY KEY (id),
  KEY ix_band_media_band (band_id),
  CONSTRAINT fk_band_media_band
    FOREIGN KEY (band_id) REFERENCES bands(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS band_contact_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  band_id BIGINT UNSIGNED NOT NULL,
  requester_user_id BIGINT UNSIGNED NOT NULL,
  event_type VARCHAR(120) NULL,
  event_date DATE NULL,
  message TEXT NOT NULL,
  request_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  reviewed_at TIMESTAMP NULL DEFAULT NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_band_contact_band_status (band_id, request_status),
  KEY ix_band_contact_requester (requester_user_id),
  CONSTRAINT fk_band_contact_band
    FOREIGN KEY (band_id) REFERENCES bands(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_band_contact_requester
    FOREIGN KEY (requester_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_band_contact_reviewer
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS band_ratings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  band_id BIGINT UNSIGNED NOT NULL,
  reviewer_user_id BIGINT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  review TEXT NULL,
  completed_performance_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_band_ratings_unique (band_id, reviewer_user_id, completed_performance_id),
  KEY ix_band_ratings_band (band_id),
  CONSTRAINT fk_band_ratings_band
    FOREIGN KEY (band_id) REFERENCES bands(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_band_ratings_user
    FOREIGN KEY (reviewer_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_band_rating_range CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- H. Cafes, Gigs and Table Reservations
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cafes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  owner_user_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(180) NOT NULL,
  description TEXT NULL,
  address VARCHAR(255) NOT NULL,
  city_id BIGINT UNSIGNED NOT NULL,
  area_id BIGINT UNSIGNED NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  facilities JSON NULL,
  cuisine VARCHAR(255) NULL,
  vibe VARCHAR(255) NULL,
  contact_details VARCHAR(255) NULL,
  booking_policy TEXT NULL,
  average_rating DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
  review_count INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_cafes_city_status (city_id, status),
  KEY ix_cafes_area (area_id),
  KEY ix_cafes_owner (owner_user_id),
  CONSTRAINT fk_cafes_owner
    FOREIGN KEY (owner_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cafes_city
    FOREIGN KEY (city_id) REFERENCES cities(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_cafes_area
    FOREIGN KEY (area_id) REFERENCES areas(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cafe_media (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cafe_id BIGINT UNSIGNED NOT NULL,
  media_url VARCHAR(2048) NOT NULL,
  media_type ENUM('image', 'video') NOT NULL DEFAULT 'image',
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY ix_cafe_media_cafe (cafe_id),
  CONSTRAINT fk_cafe_media_cafe
    FOREIGN KEY (cafe_id) REFERENCES cafes(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cafe_gigs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cafe_id BIGINT UNSIGNED NOT NULL,
  band_id BIGINT UNSIGNED NULL,
  performer_name VARCHAR(180) NULL,
  genre_id BIGINT UNSIGNED NULL,
  event_name VARCHAR(200) NOT NULL,
  description TEXT NULL,
  event_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  cover_charge DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  special_offer VARCHAR(255) NULL,
  booking_rules TEXT NULL,
  event_status ENUM('scheduled', 'ongoing', 'completed', 'cancelled') NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_cafe_gigs_date_status (event_date, event_status),
  KEY ix_cafe_gigs_cafe (cafe_id),
  KEY ix_cafe_gigs_band (band_id),
  CONSTRAINT fk_cafe_gigs_cafe
    FOREIGN KEY (cafe_id) REFERENCES cafes(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cafe_gigs_band
    FOREIGN KEY (band_id) REFERENCES bands(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_cafe_gigs_genre
    FOREIGN KEY (genre_id) REFERENCES genres(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cafe_tables (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cafe_id BIGINT UNSIGNED NOT NULL,
  table_name VARCHAR(80) NOT NULL,
  seating_capacity INT UNSIGNED NOT NULL DEFAULT 2,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  PRIMARY KEY (id),
  UNIQUE KEY uq_cafe_tables_name (cafe_id, table_name),
  CONSTRAINT fk_cafe_tables_cafe
    FOREIGN KEY (cafe_id) REFERENCES cafes(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cafe_table_bookings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cafe_gig_id BIGINT UNSIGNED NOT NULL,
  cafe_table_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  booking_date DATE NOT NULL,
  guest_count INT UNSIGNED NOT NULL,
  booking_status ENUM('pending_payment', 'confirmed', 'completed', 'cancelled', 'refunded') NOT NULL DEFAULT 'pending_payment',
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  payment_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_cafe_bookings_gig_table (cafe_gig_id, cafe_table_id, booking_status),
  KEY ix_cafe_bookings_user (user_id),
  CONSTRAINT fk_cafe_bookings_gig
    FOREIGN KEY (cafe_gig_id) REFERENCES cafe_gigs(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cafe_bookings_table
    FOREIGN KEY (cafe_table_id) REFERENCES cafe_tables(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cafe_bookings_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- I. Payments, Webhooks, Refunds & Jam Contributions
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  purpose_type ENUM('studio_booking', 'tutor_booking', 'jam_contribution', 'cafe_table_booking') NOT NULL,
  purpose_id BIGINT UNSIGNED NOT NULL,
  provider VARCHAR(40) NOT NULL DEFAULT 'razorpay',
  provider_order_id VARCHAR(120) NOT NULL,
  provider_payment_id VARCHAR(120) NULL,
  subtotal_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  amount DECIMAL(10, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  payment_status ENUM('created', 'pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'created',
  signature_verified_at DATETIME NULL DEFAULT NULL,
  paid_at DATETIME NULL DEFAULT NULL,
  failure_reason VARCHAR(255) NULL,
  refund_policy_snapshot VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_order_id (provider_order_id),
  UNIQUE KEY uq_payments_payment_id (provider_payment_id),
  KEY ix_payments_purpose (purpose_type, purpose_id),
  KEY ix_payments_user_status (user_id, payment_status),
  CONSTRAINT fk_payments_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  provider VARCHAR(40) NOT NULL DEFAULT 'razorpay',
  event_id VARCHAR(150) NOT NULL,
  event_type VARCHAR(120) NOT NULL,
  payload_reference JSON NULL,
  processing_status ENUM('received', 'processed', 'ignored', 'failed') NOT NULL DEFAULT 'received',
  processed_at DATETIME NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_webhook_provider_event (provider, event_id),
  KEY ix_webhook_event_type (event_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS refunds (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id BIGINT UNSIGNED NOT NULL,
  provider_refund_id VARCHAR(120) NULL,
  amount DECIMAL(10, 2) NOT NULL,
  refund_status ENUM('pending', 'processed', 'failed') NOT NULL DEFAULT 'pending',
  reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_refunds_payment (payment_id),
  CONSTRAINT fk_refunds_payment
    FOREIGN KEY (payment_id) REFERENCES payments(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contribution_records (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  jam_id BIGINT UNSIGNED NOT NULL,
  participant_user_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_id BIGINT UNSIGNED NULL,
  contribution_status ENUM('pending', 'paid', 'waived', 'refunded') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_contrib_jam_user (jam_id, participant_user_id),
  KEY ix_contrib_payment (payment_id),
  CONSTRAINT fk_contrib_jam
    FOREIGN KEY (jam_id) REFERENCES jams(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_contrib_user
    FOREIGN KEY (participant_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_contrib_payment
    FOREIGN KEY (payment_id) REFERENCES payments(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
