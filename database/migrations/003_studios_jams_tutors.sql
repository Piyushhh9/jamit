-- ==============================================================================
-- Migration 003: Studios, Jam Sessions, Tutors & Bookings
-- Database: jammit_db (MySQL 8.0+)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- D. Studios and Bookings
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS studios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(180) NOT NULL,
  studio_type VARCHAR(100) NOT NULL DEFAULT 'Recording Studio',
  tagline VARCHAR(255) NULL,
  description TEXT NULL,
  address VARCHAR(255) NOT NULL,
  city_id BIGINT UNSIGNED NOT NULL,
  area_id BIGINT UNSIGNED NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  contact_details VARCHAR(255) NULL,
  opening_hours VARCHAR(150) NULL DEFAULT '09:00 AM - 11:00 PM',
  booking_rules TEXT NULL,
  sound_profile VARCHAR(255) NULL,
  audio_sample_url VARCHAR(2048) NULL,
  audio_sample_title VARCHAR(200) NULL,
  owner_user_id BIGINT UNSIGNED NOT NULL,
  average_rating DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
  review_count INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('active', 'inactive', 'pending') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_studios_city_status (city_id, status),
  KEY ix_studios_area (area_id),
  KEY ix_studios_owner (owner_user_id),
  CONSTRAINT fk_studios_city
    FOREIGN KEY (city_id) REFERENCES cities(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_studios_area
    FOREIGN KEY (area_id) REFERENCES areas(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_studios_owner
    FOREIGN KEY (owner_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS studio_media (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  studio_id BIGINT UNSIGNED NOT NULL,
  media_url VARCHAR(2048) NOT NULL,
  media_type ENUM('image', 'video', 'audio') NOT NULL DEFAULT 'image',
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY ix_studio_media_studio (studio_id),
  CONSTRAINT fk_studio_media_studio
    FOREIGN KEY (studio_id) REFERENCES studios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS studio_facilities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  studio_id BIGINT UNSIGNED NOT NULL,
  facility_name VARCHAR(150) NOT NULL,
  facility_type ENUM('equipment', 'instrument', 'amenity') NOT NULL DEFAULT 'equipment',
  description VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY ix_studio_facilities_studio (studio_id),
  CONSTRAINT fk_studio_facilities_studio
    FOREIGN KEY (studio_id) REFERENCES studios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS studio_pricing (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  studio_id BIGINT UNSIGNED NOT NULL,
  pricing_type VARCHAR(80) NOT NULL DEFAULT 'hourly',
  amount DECIMAL(10, 2) NOT NULL,
  duration_minutes INT UNSIGNED NOT NULL DEFAULT 60,
  PRIMARY KEY (id),
  KEY ix_studio_pricing_studio (studio_id),
  CONSTRAINT fk_studio_pricing_studio
    FOREIGN KEY (studio_id) REFERENCES studios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS studio_availability (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  studio_id BIGINT UNSIGNED NOT NULL,
  available_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  slot_status ENUM('available', 'booked', 'blocked') NOT NULL DEFAULT 'available',
  PRIMARY KEY (id),
  UNIQUE KEY uq_studio_avail_slot (studio_id, available_date, start_time, end_time),
  KEY ix_studio_avail_lookup (studio_id, available_date, slot_status),
  CONSTRAINT fk_studio_avail_studio
    FOREIGN KEY (studio_id) REFERENCES studios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- E. Jam Sessions and Participants
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS jams (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  host_user_id BIGINT UNSIGNED NOT NULL,
  studio_id BIGINT UNSIGNED NULL,
  custom_location VARCHAR(255) NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  genre_id BIGINT UNSIGNED NOT NULL,
  jam_type VARCHAR(80) NOT NULL DEFAULT 'Open Jam',
  city_id BIGINT UNSIGNED NOT NULL,
  area_id BIGINT UNSIGNED NULL,
  scheduled_date DATE NOT NULL,
  start_time TIME NOT NULL,
  duration_minutes INT UNSIGNED NOT NULL DEFAULT 120,
  expected_contribution DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  contribution_enabled TINYINT(1) NOT NULL DEFAULT 0,
  experience_preference VARCHAR(100) NOT NULL DEFAULT 'All Skill Levels',
  additional_requirements TEXT NULL,
  atmosphere VARCHAR(150) NULL,
  reference_tracks JSON NULL,
  jam_status ENUM('draft', 'published', 'full', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'published',
  published_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_jams_discovery (jam_status, city_id, scheduled_date),
  KEY ix_jams_genre (genre_id),
  KEY ix_jams_area (area_id),
  KEY ix_jams_host (host_user_id),
  KEY ix_jams_studio (studio_id),
  CONSTRAINT fk_jams_host
    FOREIGN KEY (host_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jams_studio
    FOREIGN KEY (studio_id) REFERENCES studios(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_jams_genre
    FOREIGN KEY (genre_id) REFERENCES genres(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_jams_city
    FOREIGN KEY (city_id) REFERENCES cities(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_jams_area
    FOREIGN KEY (area_id) REFERENCES areas(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS studio_bookings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  studio_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  jam_id BIGINT UNSIGNED NULL,
  availability_id BIGINT UNSIGNED NULL,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  booking_status ENUM('pending_payment', 'confirmed', 'completed', 'cancelled', 'refunded') NOT NULL DEFAULT 'pending_payment',
  payment_id BIGINT UNSIGNED NULL,
  cancellation_reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_studio_bookings_studio_date (studio_id, booking_date, booking_status),
  KEY ix_studio_bookings_user (user_id),
  KEY ix_studio_bookings_jam (jam_id),
  CONSTRAINT fk_studio_bookings_studio
    FOREIGN KEY (studio_id) REFERENCES studios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_studio_bookings_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_studio_bookings_jam
    FOREIGN KEY (jam_id) REFERENCES jams(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_studio_bookings_avail
    FOREIGN KEY (availability_id) REFERENCES studio_availability(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jam_required_instruments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  jam_id BIGINT UNSIGNED NOT NULL,
  instrument_id BIGINT UNSIGNED NULL,
  custom_instrument_name VARCHAR(100) NULL,
  required_count INT UNSIGNED NOT NULL DEFAULT 1,
  accepted_count INT UNSIGNED NOT NULL DEFAULT 0,
  notes VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY ix_jam_req_inst_jam (jam_id),
  KEY ix_jam_req_inst_instrument (instrument_id),
  CONSTRAINT fk_jam_req_inst_jam
    FOREIGN KEY (jam_id) REFERENCES jams(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jam_req_inst_instrument
    FOREIGN KEY (instrument_id) REFERENCES instruments(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jam_applications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  jam_id BIGINT UNSIGNED NOT NULL,
  applicant_user_id BIGINT UNSIGNED NOT NULL,
  required_instrument_id BIGINT UNSIGNED NULL,
  instrument_id BIGINT UNSIGNED NULL,
  message TEXT NULL,
  application_status ENUM('pending', 'accepted', 'rejected', 'withdrawn') NOT NULL DEFAULT 'pending',
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP NULL DEFAULT NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_jam_app_user_slot (jam_id, applicant_user_id, required_instrument_id),
  KEY ix_jam_apps_status (jam_id, application_status),
  KEY ix_jam_apps_applicant (applicant_user_id),
  CONSTRAINT fk_jam_apps_jam
    FOREIGN KEY (jam_id) REFERENCES jams(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jam_apps_applicant
    FOREIGN KEY (applicant_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jam_apps_req_inst
    FOREIGN KEY (required_instrument_id) REFERENCES jam_required_instruments(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_jam_apps_instrument
    FOREIGN KEY (instrument_id) REFERENCES instruments(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_jam_apps_reviewer
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jam_participants (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  jam_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  required_instrument_id BIGINT UNSIGNED NULL,
  instrument_id BIGINT UNSIGNED NULL,
  participation_status ENUM('confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'confirmed',
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  attendance_status ENUM('pending', 'attended', 'no_show') NOT NULL DEFAULT 'pending',
  PRIMARY KEY (id),
  UNIQUE KEY uq_jam_participant_user (jam_id, user_id),
  KEY ix_jam_participants_user (user_id),
  CONSTRAINT fk_jam_participants_jam
    FOREIGN KEY (jam_id) REFERENCES jams(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jam_participants_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jam_participants_req_inst
    FOREIGN KEY (required_instrument_id) REFERENCES jam_required_instruments(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_jam_participants_instrument
    FOREIGN KEY (instrument_id) REFERENCES instruments(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jam_updates (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  jam_id BIGINT UNSIGNED NOT NULL,
  updated_by BIGINT UNSIGNED NOT NULL,
  update_type VARCHAR(60) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_jam_updates_jam (jam_id),
  CONSTRAINT fk_jam_updates_jam
    FOREIGN KEY (jam_id) REFERENCES jams(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jam_updates_user
    FOREIGN KEY (updated_by) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- F. Tutors and Lessons
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tutor_profiles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  display_name VARCHAR(150) NULL,
  avatar_url VARCHAR(2048) NULL,
  bio TEXT NOT NULL,
  experience_years DECIMAL(4, 1) NOT NULL DEFAULT 1.0,
  teaching_format ENUM('in_person', 'online', 'hybrid') NOT NULL DEFAULT 'hybrid',
  city_id BIGINT UNSIGNED NOT NULL,
  area_id BIGINT UNSIGNED NULL,
  location VARCHAR(180) NULL,
  hourly_rate DECIMAL(10, 2) NOT NULL,
  booking_policy TEXT NULL,
  curriculum JSON NULL,
  average_rating DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
  review_count INT UNSIGNED NOT NULL DEFAULT 0,
  approval_status ENUM('pending', 'approved', 'rejected', 'suspended') NOT NULL DEFAULT 'approved',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tutor_profiles_user (user_id),
  KEY ix_tutor_profiles_city_status (city_id, approval_status),
  KEY ix_tutor_profiles_rate (hourly_rate),
  CONSTRAINT fk_tutor_profiles_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tutor_profiles_city
    FOREIGN KEY (city_id) REFERENCES cities(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_tutor_profiles_area
    FOREIGN KEY (area_id) REFERENCES areas(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tutor_specializations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tutor_profile_id BIGINT UNSIGNED NOT NULL,
  instrument_id BIGINT UNSIGNED NOT NULL,
  skill_level_taught ENUM('Beginner', 'Intermediate', 'Advanced', 'All Levels') NOT NULL DEFAULT 'All Levels',
  PRIMARY KEY (id),
  UNIQUE KEY uq_tutor_spec_pair (tutor_profile_id, instrument_id),
  KEY ix_tutor_spec_instrument (instrument_id),
  CONSTRAINT fk_tutor_spec_profile
    FOREIGN KEY (tutor_profile_id) REFERENCES tutor_profiles(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tutor_spec_instrument
    FOREIGN KEY (instrument_id) REFERENCES instruments(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tutor_availability (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tutor_profile_id BIGINT UNSIGNED NOT NULL,
  available_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  slot_status ENUM('available', 'booked', 'blocked') NOT NULL DEFAULT 'available',
  PRIMARY KEY (id),
  UNIQUE KEY uq_tutor_avail_slot (tutor_profile_id, available_date, start_time, end_time),
  KEY ix_tutor_avail_lookup (tutor_profile_id, available_date, slot_status),
  CONSTRAINT fk_tutor_avail_profile
    FOREIGN KEY (tutor_profile_id) REFERENCES tutor_profiles(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tutor_bookings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tutor_profile_id BIGINT UNSIGNED NOT NULL,
  student_user_id BIGINT UNSIGNED NOT NULL,
  availability_id BIGINT UNSIGNED NULL,
  teaching_format ENUM('in_person', 'online') NOT NULL DEFAULT 'in_person',
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  booking_status ENUM('pending_payment', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'refunded') NOT NULL DEFAULT 'pending_payment',
  payment_id BIGINT UNSIGNED NULL,
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_tutor_bookings_tutor_date (tutor_profile_id, booking_date, booking_status),
  KEY ix_tutor_bookings_student (student_user_id),
  CONSTRAINT fk_tutor_bookings_profile
    FOREIGN KEY (tutor_profile_id) REFERENCES tutor_profiles(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tutor_bookings_student
    FOREIGN KEY (student_user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tutor_bookings_avail
    FOREIGN KEY (availability_id) REFERENCES tutor_availability(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tutor_qualifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tutor_profile_id BIGINT UNSIGNED NOT NULL,
  qualification_name VARCHAR(180) NOT NULL,
  institution VARCHAR(180) NULL,
  verification_status ENUM('pending', 'verified', 'unverified') NOT NULL DEFAULT 'unverified',
  PRIMARY KEY (id),
  KEY ix_tutor_qual_profile (tutor_profile_id),
  CONSTRAINT fk_tutor_qual_profile
    FOREIGN KEY (tutor_profile_id) REFERENCES tutor_profiles(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
