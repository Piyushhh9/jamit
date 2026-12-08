-- ==============================================================================
-- Seed 001: Essential Reference Data ONLY
-- (Roles, Cities [Pune Active Only], Pune Areas, Instruments, Genres, Settings)
-- No fake users, fake reviews, fake payments, or fake bookings.
-- ==============================================================================

INSERT IGNORE INTO roles (role_name, description) VALUES
  ('musician', 'Verified musician community member'),
  ('studio_owner', 'Authorized recording or rehearsal studio manager'),
  ('tutor', 'Verified music instructor / mentor'),
  ('band_manager', 'Band owner or authorized manager'),
  ('cafe_owner', 'Live music café or venue organizer'),
  ('admin', 'Platform administrator');

-- Cities: Pune is the ONLY active operational city initially
INSERT INTO cities (city_name, slug, state, country, is_active, is_coming_soon) VALUES
  ('Pune', 'pune', 'Maharashtra', 'India', 1, 0),
  ('Mumbai', 'mumbai', 'Maharashtra', 'India', 0, 1),
  ('Bengaluru', 'bengaluru', 'Karnataka', 'India', 0, 1),
  ('Delhi NCR', 'delhi-ncr', 'Delhi', 'India', 0, 1),
  ('Goa', 'goa', 'Goa', 'India', 0, 1),
  ('Hyderabad', 'hyderabad', 'Telangana', 'India', 0, 1),
  ('Chennai', 'chennai', 'Tamil Nadu', 'India', 0, 1)
ON DUPLICATE KEY UPDATE
  state = VALUES(state),
  country = VALUES(country),
  is_active = VALUES(is_active),
  is_coming_soon = VALUES(is_coming_soon);

-- Pune Areas (with coordinates for distance-based sorting)
INSERT IGNORE INTO areas (city_id, area_name, latitude, longitude)
SELECT id, 'Koregaon Park', 18.5362070, 73.8939740 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Kothrud', 18.5073985, 73.8076504 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Viman Nagar', 18.5679146, 73.9143432 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Baner', 18.5590042, 73.7867622 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'FC Road', 18.5236401, 73.8414501 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Shivajinagar', 18.5308225, 73.8474647 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Aundh', 18.5580070, 73.8075190 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Camp', 18.5126790, 73.8789860 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Kalyani Nagar', 18.5463280, 73.9033140 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Wakad', 18.5986760, 73.7618600 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Kharadi', 18.5515370, 73.9347700 FROM cities WHERE slug = 'pune' UNION ALL
SELECT id, 'Hinjewadi', 18.5912716, 73.7389089 FROM cities WHERE slug = 'pune';

-- Essential Instruments Reference Data
INSERT IGNORE INTO instruments (instrument_name, category, icon) VALUES
  ('Guitar', 'Strings', '🎸'),
  ('Acoustic Guitar', 'Strings', '🎸'),
  ('Electric Guitar', 'Strings', '🎸'),
  ('Bass Guitar', 'Strings', '🎸'),
  ('Vocals', 'Vocals', '🎤'),
  ('Drums', 'Percussion', '🥁'),
  ('Percussion / Cajon', 'Percussion', '🪘'),
  ('Keyboard / Piano', 'Keys', '🎹'),
  ('Synthesizer', 'Keys', '🎛️'),
  ('Violin', 'Strings', '🎻'),
  ('Flute', 'Woodwind', '🪈'),
  ('Saxophone', 'Brass & Woodwind', '🎷'),
  ('Trumpet', 'Brass & Woodwind', '🎺'),
  ('Tabla', 'Indian Classical', '🪘'),
  ('Sitar', 'Indian Classical', '🪕'),
  ('Harmonium', 'Indian Classical', '🎹'),
  ('Ukulele', 'Strings', '🎸'),
  ('Cello', 'Strings', '🎻'),
  ('Music Production / DAW', 'Production', '🎛️'),
  ('DJ / Turntables', 'Electronic', '🎧');

-- Essential Genres Reference Data
INSERT IGNORE INTO genres (genre_name) VALUES
  ('Indie / Alt-Rock'),
  ('Rock'),
  ('Pop'),
  ('Jazz'),
  ('Jazz Fusion'),
  ('Neo-Soul'),
  ('Blues'),
  ('Acoustic / Folk'),
  ('Bollywood Acoustic'),
  ('Classical'),
  ('Electronic / Synthwave'),
  ('Funk'),
  ('Metal / Prog-Metal'),
  ('Hip-Hop / R&B'),
  ('Sufi / Fusion');

-- Platform Settings
INSERT INTO platform_settings (setting_key, setting_value) VALUES
  ('active_city_slug', 'pune'),
  ('email_verification_required', 'false'),
  ('platform_tax_percent', '18'),
  ('default_currency', 'INR'),
  ('studio_refund_policy', 'Full refund if cancelled at least 24 hours before the booked slot start time.'),
  ('tutor_refund_policy', 'Full refund or free reschedule up to 12 hours before lesson start time.'),
  ('cafe_refund_policy', 'Full cover charge refund if cancelled at least 6 hours before gig start time.'),
  ('jam_refund_policy', 'Full contribution refund if the jam is cancelled by host or participant withdraws 12 hours prior.')
ON DUPLICATE KEY UPDATE
  setting_value = VALUES(setting_value);
