-- ==============================================================================
-- Seed 002: Pune Demo Catalog (6 Studios, 6 Bands, 6 Cafés & Live Gigs)
-- Fully idempotent & safe to re-run across local dev and Railway deploys.
-- ==============================================================================

SET @pune_id := (SELECT id FROM cities WHERE slug = 'pune' LIMIT 1);

-- Non-login curator account owning demo showcase listings
INSERT IGNORE INTO users
  (username, full_name, email, mobile, password_hash, city_id, role, account_status, bio, is_active)
VALUES
  ('jammit_pune_curator', 'Jammit Pune Showcase', 'curator@jammit.io', '+919800000001', NULL, @pune_id, 'musician', 'active', 'Official Jammit Pune demo venue & collective showcase curator.', 1);

SET @curator_id := (SELECT id FROM users WHERE username = 'jammit_pune_curator' LIMIT 1);

-- ==============================================================================
-- 1. DEMO PUNE STUDIOS (6 Bookable Studios with Equipment, Pricing & Open Slots)
-- ==============================================================================

INSERT INTO studios
  (name, studio_type, tagline, description, address, city_id, area_id, opening_hours, booking_rules, sound_profile, contact_details, owner_user_id, average_rating, review_count, status)
SELECT
  'Resonance Analog Rooms', 'Recording Studio', 'Warm Neve consoles & floating hardwood live room',
  'Acoustically treated tracking and rehearsal studio in Koregaon Park featuring a 32-channel analog console, isolated vocal booth, and house drum kit.',
  'Lane 6, Koregaon Park, Pune 411001', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Koregaon Park' LIMIT 1),
  '09:00 AM - 11:30 PM', 'Arrive 10 minutes early for patch check. Free cancellation up to 24 hours before slot.',
  'Warm Analog • Tight Low-End • Isolated Vocal Booth', '+91 20 2615 4100 • studio@resonancepune.in',
  @curator_id, 4.90, 42, 'active'
WHERE NOT EXISTS (SELECT 1 FROM studios WHERE name = 'Resonance Analog Rooms' AND owner_user_id = @curator_id);

INSERT INTO studios
  (name, studio_type, tagline, description, address, city_id, area_id, opening_hours, booking_rules, sound_profile, contact_details, owner_user_id, average_rating, review_count, status)
SELECT
  'Deccan Acoustic Loft', 'Practice Room', 'Sunlit wood-paneled band rehearsal room in Kothrud',
  'Spacious 450 sq ft practice loft built for 3 to 6 piece bands with Marshall & Fender tube amps, Pearl Export drums, and vocal PA.',
  'Paud Road, Near MIT College, Kothrud, Pune 411038', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Kothrud' LIMIT 1),
  '10:00 AM - 11:00 PM', 'Bring your own drumsticks & cables if preferred; house spares provided.',
  'Balanced Live Room • Tube Amps • Vocal PA Ready', '+91 20 2543 8820 • loft@deccanacoustic.in',
  @curator_id, 4.80, 31, 'active'
WHERE NOT EXISTS (SELECT 1 FROM studios WHERE name = 'Deccan Acoustic Loft' AND owner_user_id = @curator_id);

INSERT INTO studios
  (name, studio_type, tagline, description, address, city_id, area_id, opening_hours, booking_rules, sound_profile, contact_details, owner_user_id, average_rating, review_count, status)
SELECT
  'Sahyadri Groove Bunker', 'Live Room & Jam Space', 'Full-band showcase & jam space in Baner',
  'Sound-isolated Baner jam bunker with stage monitoring wedges, dual keyboards, bass stack, and multi-track session recording add-on.',
  'High Street Road, Baner, Pune 411045', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Baner' LIMIT 1),
  '09:00 AM - 12:00 AM', 'No food/drinks near amplifiers. 24-hour refund policy applies.',
  'High Headroom • Stage Wedges • Zero Bleed Isolation', '+91 20 2729 5510 • book@sahyadrigroove.in',
  @curator_id, 4.85, 27, 'active'
WHERE NOT EXISTS (SELECT 1 FROM studios WHERE name = 'Sahyadri Groove Bunker' AND owner_user_id = @curator_id);

INSERT INTO studios
  (name, studio_type, tagline, description, address, city_id, area_id, opening_hours, booking_rules, sound_profile, contact_details, owner_user_id, average_rating, review_count, status)
SELECT
  'Viman Tape & Mastering Lab', 'Mastering & Production', 'Hybrid mastering & vocal overdub suite in Viman Nagar',
  'Precision monitoring room with ATC monitors, Universal Audio Apollo conversion, Rhodes MkII stage piano, and Neumann U87 vocal chain.',
  'Datta Mandir Chowk, Viman Nagar, Pune 411014', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Viman Nagar' LIMIT 1),
  '10:00 AM - 10:00 PM', 'Engineer assisted setup included in hourly booking.',
  'Reference Mastering • UAD Conversion • Ribbon & Condenser Locker', '+91 20 2663 9040 • hello@vimanlab.in',
  @curator_id, 4.95, 19, 'active'
WHERE NOT EXISTS (SELECT 1 FROM studios WHERE name = 'Viman Tape & Mastering Lab' AND owner_user_id = @curator_id);

INSERT INTO studios
  (name, studio_type, tagline, description, address, city_id, area_id, opening_hours, booking_rules, sound_profile, contact_details, owner_user_id, average_rating, review_count, status)
SELECT
  'FC Road Jam Quarters', 'Practice Room', 'Central Pune student & indie jam room off FC Road',
  'Affordable, punchy rehearsal room 2 minutes off Fergusson College Road with acoustic drums, twin guitar combos, bass amp, and 3 mics.',
  'Ghole Road, Off FC Road, Pune 411004', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'FC Road' LIMIT 1),
  '08:00 AM - 11:00 PM', 'Ideal for 2-hour band tight-ups and weekend jam meetups.',
  'Punchy Midrange • College Band Friendly • Quick Setup', '+91 20 2553 7711 • jam@fcquarters.in',
  @curator_id, 4.70, 38, 'active'
WHERE NOT EXISTS (SELECT 1 FROM studios WHERE name = 'FC Road Jam Quarters' AND owner_user_id = @curator_id);

INSERT INTO studios
  (name, studio_type, tagline, description, address, city_id, area_id, opening_hours, booking_rules, sound_profile, contact_details, owner_user_id, average_rating, review_count, status)
SELECT
  'Aundh Soundstage Collective', 'Live Room & Jam Space', 'Boutique rehearsal & live-video session space in Aundh',
  'Camera-ready live soundstage with modular acoustic baffles, Nord Electro 6D keyboard, Ampeg bass rig, and warm stage lighting.',
  'ITI Road, Aundh, Pune 411007', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Aundh' LIMIT 1),
  '09:30 AM - 11:00 PM', 'Includes lounge green-room access and filtered water.',
  'Stage Ready Acoustics • Warm Lighting • Multi-Mic Drum Kit', '+91 20 2588 6230 • bookings@aundhsoundstage.in',
  @curator_id, 4.88, 22, 'active'
WHERE NOT EXISTS (SELECT 1 FROM studios WHERE name = 'Aundh Soundstage Collective' AND owner_user_id = @curator_id);

-- Studio Media
INSERT INTO studio_media (studio_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM studios WHERE name = 'Resonance Analog Rooms' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_media WHERE studio_id = studios.id);

INSERT INTO studio_media (studio_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM studios WHERE name = 'Deccan Acoustic Loft' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_media WHERE studio_id = studios.id);

INSERT INTO studio_media (studio_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM studios WHERE name = 'Sahyadri Groove Bunker' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_media WHERE studio_id = studios.id);

INSERT INTO studio_media (studio_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM studios WHERE name = 'Viman Tape & Mastering Lab' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_media WHERE studio_id = studios.id);

INSERT INTO studio_media (studio_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM studios WHERE name = 'FC Road Jam Quarters' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_media WHERE studio_id = studios.id);

INSERT INTO studio_media (studio_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM studios WHERE name = 'Aundh Soundstage Collective' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_media WHERE studio_id = studios.id);

-- Studio Pricing (Hourly rates)
INSERT INTO studio_pricing (studio_id, pricing_type, amount, duration_minutes)
SELECT id, 'hourly', 950.00, 60 FROM studios WHERE name = 'Resonance Analog Rooms' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_pricing WHERE studio_id = studios.id);

INSERT INTO studio_pricing (studio_id, pricing_type, amount, duration_minutes)
SELECT id, 'hourly', 550.00, 60 FROM studios WHERE name = 'Deccan Acoustic Loft' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_pricing WHERE studio_id = studios.id);

INSERT INTO studio_pricing (studio_id, pricing_type, amount, duration_minutes)
SELECT id, 'hourly', 750.00, 60 FROM studios WHERE name = 'Sahyadri Groove Bunker' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_pricing WHERE studio_id = studios.id);

INSERT INTO studio_pricing (studio_id, pricing_type, amount, duration_minutes)
SELECT id, 'hourly', 1200.00, 60 FROM studios WHERE name = 'Viman Tape & Mastering Lab' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_pricing WHERE studio_id = studios.id);

INSERT INTO studio_pricing (studio_id, pricing_type, amount, duration_minutes)
SELECT id, 'hourly', 500.00, 60 FROM studios WHERE name = 'FC Road Jam Quarters' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_pricing WHERE studio_id = studios.id);

INSERT INTO studio_pricing (studio_id, pricing_type, amount, duration_minutes)
SELECT id, 'hourly', 850.00, 60 FROM studios WHERE name = 'Aundh Soundstage Collective' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_pricing WHERE studio_id = studios.id);

-- Studio Facilities & Gear
INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Neve 32-Ch Analog Console', 'equipment' FROM studios WHERE name = 'Resonance Analog Rooms' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Neve 32-Ch Analog Console');
INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Tama Starclassic Drum Kit', 'instrument' FROM studios WHERE name = 'Resonance Analog Rooms' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Tama Starclassic Drum Kit');
INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Isolated Vocal Booth', 'amenity' FROM studios WHERE name = 'Resonance Analog Rooms' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Isolated Vocal Booth');

INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Marshall DSL40C & Fender Twin', 'equipment' FROM studios WHERE name = 'Deccan Acoustic Loft' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Marshall DSL40C & Fender Twin');
INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Pearl Export 5-Piece Drums', 'instrument' FROM studios WHERE name = 'Deccan Acoustic Loft' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Pearl Export 5-Piece Drums');

INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'QSC Stage Monitor Wedges', 'equipment' FROM studios WHERE name = 'Sahyadri Groove Bunker' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'QSC Stage Monitor Wedges');
INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Roland RD-88 Stage Piano', 'instrument' FROM studios WHERE name = 'Sahyadri Groove Bunker' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Roland RD-88 Stage Piano');

INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'ATC SCM25A Monitors & UAD Apollo', 'equipment' FROM studios WHERE name = 'Viman Tape & Mastering Lab' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'ATC SCM25A Monitors & UAD Apollo');
INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Neumann U87 Vocal Chain', 'equipment' FROM studios WHERE name = 'Viman Tape & Mastering Lab' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Neumann U87 Vocal Chain');

INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, '16-Channel Mackie PA Mixer', 'equipment' FROM studios WHERE name = 'FC Road Jam Quarters' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = '16-Channel Mackie PA Mixer');
INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Mapex Tornado Drum Kit', 'instrument' FROM studios WHERE name = 'FC Road Jam Quarters' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Mapex Tornado Drum Kit');

INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Nord Electro 6D & Ampeg SVT', 'instrument' FROM studios WHERE name = 'Aundh Soundstage Collective' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Nord Electro 6D & Ampeg SVT');
INSERT INTO studio_facilities (studio_id, facility_name, facility_type)
SELECT id, 'Live Session Camera Rig Ready', 'amenity' FROM studios WHERE name = 'Aundh Soundstage Collective' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM studio_facilities WHERE studio_id = studios.id AND facility_name = 'Live Session Camera Rig Ready');

-- Studio Open Availability Slots (upcoming 3 days x 3 slots per demo studio = 54 bookable slots)
INSERT IGNORE INTO studio_availability (studio_id, available_date, start_time, end_time, slot_status)
SELECT s.id, DATE_ADD(CURDATE(), INTERVAL d.day_offset DAY), t.start_t, t.end_t, 'available'
FROM studios s
CROSS JOIN (SELECT 1 AS day_offset UNION ALL SELECT 2 UNION ALL SELECT 3) d
CROSS JOIN (
  SELECT '11:00:00' AS start_t, '13:00:00' AS end_t UNION ALL
  SELECT '15:00:00', '17:00:00' UNION ALL
  SELECT '19:00:00', '21:00:00'
) t
WHERE s.owner_user_id = @curator_id;

-- ==============================================================================
-- 2. DEMO PUNE BANDS (6 Available Bands with Members, Media & Privacy Gating)
-- ==============================================================================

INSERT INTO bands
  (owner_user_id, band_name, tagline, description, genre_id, city_id, area_id, logo_url, price_per_event, events_played, performance_experience, availability_notes, contact_preferences, contact_email_private, contact_phone_private, average_rating, review_count, band_status)
SELECT
  @curator_id, 'The Deccan Brass & Funk', '5-piece pocket funk & horn collective',
  'Tight rhythm section paired with live saxophone and keys, bringing high-energy funk and soul grooves to Pune clubs, festivals, and college stages.',
  (SELECT id FROM genres WHERE genre_name = 'Funk' LIMIT 1),
  @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Koregaon Park' LIMIT 1),
  'https://images.unsplash.com/photo-1511192336575-5a79af67a629?q=80&w=1200&auto=format&fit=crop',
  22000.00, 48, '4+ years headlining Koregaon Park & Baner live music venues.',
  'Fridays, Saturdays & Weekend Sundowners', 'In-app contact request approval',
  'deccanbrass@demo.jammit.io', '+919822001101', 4.90, 29, 'active'
WHERE NOT EXISTS (SELECT 1 FROM bands WHERE band_name = 'The Deccan Brass & Funk' AND owner_user_id = @curator_id);

INSERT INTO bands
  (owner_user_id, band_name, tagline, description, genre_id, city_id, area_id, logo_url, price_per_event, events_played, performance_experience, availability_notes, contact_preferences, contact_email_private, contact_phone_private, average_rating, review_count, band_status)
SELECT
  @curator_id, 'Pavana Monsoon Collective', 'Original Pune indie & alt-rock quartet',
  'Blending lush guitar delays, Hindi-English songwriting, and driving indie rock dynamics inspired by monsoon nights in the Sahyadris.',
  (SELECT id FROM genres WHERE genre_name = 'Indie / Alt-Rock' LIMIT 1),
  @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Kothrud' LIMIT 1),
  'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?q=80&w=1200&auto=format&fit=crop',
  15000.00, 34, 'Featured at Pune Indie Fest and amphitheater showcases.',
  'Weekends & Evening Acoustic/Electric Sets', 'In-app contact approval required',
  'pavanamonsoon@demo.jammit.io', '+919822001102', 4.82, 21, 'active'
WHERE NOT EXISTS (SELECT 1 FROM bands WHERE band_name = 'Pavana Monsoon Collective' AND owner_user_id = @curator_id);

INSERT INTO bands
  (owner_user_id, band_name, tagline, description, genre_id, city_id, area_id, logo_url, price_per_event, events_played, performance_experience, availability_notes, contact_preferences, contact_email_private, contact_phone_private, average_rating, review_count, band_status)
SELECT
  @curator_id, 'Sufi Strings Pune', 'Classical-infused Sufi rock & tabla ensemble',
  'Soulful Hindustani vocals supported by acoustic guitar, tabla grooves, and soaring violin melodies tailored for intimate cafés and cultural evenings.',
  (SELECT id FROM genres WHERE genre_name = 'Sufi / Fusion' LIMIT 1),
  @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Baner' LIMIT 1),
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=1200&auto=format&fit=crop',
  18000.00, 56, 'Over 50 acoustic & full-stage Sufi fusion performances across Maharashtra.',
  'Evenings (Thu–Sun) & Private Gatherings', 'Approve request via Jammit hub',
  'sufistrings@demo.jammit.io', '+919822001103', 4.94, 37, 'active'
WHERE NOT EXISTS (SELECT 1 FROM bands WHERE band_name = 'Sufi Strings Pune' AND owner_user_id = @curator_id);

INSERT INTO bands
  (owner_user_id, band_name, tagline, description, genre_id, city_id, area_id, logo_url, price_per_event, events_played, performance_experience, availability_notes, contact_preferences, contact_email_private, contact_phone_private, average_rating, review_count, band_status)
SELECT
  @curator_id, 'FC Road Blue Note Quartet', 'Modern jazz fusion & improvisation unit',
  'Conservatory-trained quartet playing crisp jazz standards, Chick Corea-inspired fusion, and improvised late-night instrumental sets.',
  (SELECT id FROM genres WHERE genre_name = 'Jazz Fusion' LIMIT 1),
  @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'FC Road' LIMIT 1),
  'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?q=80&w=1200&auto=format&fit=crop',
  16500.00, 29, 'Resident performers at Pune jazz bistros and listening rooms.',
  'Fri-Sun Nights & Corporate Wine Evenings', 'Contact request approval',
  'bluenotepune@demo.jammit.io', '+919822001104', 4.87, 18, 'active'
WHERE NOT EXISTS (SELECT 1 FROM bands WHERE band_name = 'FC Road Blue Note Quartet' AND owner_user_id = @curator_id);

INSERT INTO bands
  (owner_user_id, band_name, tagline, description, genre_id, city_id, area_id, logo_url, price_per_event, events_played, performance_experience, availability_notes, contact_preferences, contact_email_private, contact_phone_private, average_rating, review_count, band_status)
SELECT
  @curator_id, 'Viman Midnight Groove', 'Neo-soul, R&B & contemporary pop act',
  'Silky dual vocals, Rhodes keyboards, deep pocket bass, and crisp electronic-hybrid percussion built for rooftop lounges.',
  (SELECT id FROM genres WHERE genre_name = 'Neo-Soul' LIMIT 1),
  @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Viman Nagar' LIMIT 1),
  'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?q=80&w=1200&auto=format&fit=crop',
  19000.00, 41, 'Regular live acts across Viman Nagar, Kalyani Nagar & KP lounges.',
  'Fri-Sun Evenings (8 PM onwards)', 'In-app contact request',
  'midnightgroove@demo.jammit.io', '+919822001105', 4.86, 25, 'active'
WHERE NOT EXISTS (SELECT 1 FROM bands WHERE band_name = 'Viman Midnight Groove' AND owner_user_id = @curator_id);

INSERT INTO bands
  (owner_user_id, band_name, tagline, description, genre_id, city_id, area_id, logo_url, price_per_event, events_played, performance_experience, availability_notes, contact_preferences, contact_email_private, contact_phone_private, average_rating, review_count, band_status)
SELECT
  @curator_id, 'Sahyadri Unplugged', '3-piece Bollywood acoustic & sing-along trio',
  'Crowd-favorite trio rearranging timeless Hindi acoustic classics and indie ballads with rich three-part vocal harmonies and cajon.',
  (SELECT id FROM genres WHERE genre_name = 'Bollywood Acoustic' LIMIT 1),
  @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Aundh' LIMIT 1),
  'https://images.unsplash.com/photo-1501612780327-45045538702b?q=80&w=1200&auto=format&fit=crop',
  12500.00, 63, 'Performed 60+ café nights, brunches, and unplugged house concerts in Pune.',
  'All Evenings & Sunday Brunches', 'Approve contact request first',
  'sahyadriunplugged@demo.jammit.io', '+919822001106', 4.79, 44, 'active'
WHERE NOT EXISTS (SELECT 1 FROM bands WHERE band_name = 'Sahyadri Unplugged' AND owner_user_id = @curator_id);

-- Demo Band Members
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Rohan Deshmukh', 'Bandleader & Saxophone', (SELECT id FROM instruments WHERE instrument_name = 'Saxophone' LIMIT 1)
FROM bands WHERE band_name = 'The Deccan Brass & Funk' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Rohan Deshmukh');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Kabir Joshi', 'Lead Guitar', (SELECT id FROM instruments WHERE instrument_name = 'Electric Guitar' LIMIT 1)
FROM bands WHERE band_name = 'The Deccan Brass & Funk' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Kabir Joshi');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Neha Patwardhan', 'Keys & Synth', (SELECT id FROM instruments WHERE instrument_name = 'Keyboard / Piano' LIMIT 1)
FROM bands WHERE band_name = 'The Deccan Brass & Funk' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Neha Patwardhan');

INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Siddharth Gokhale', 'Vocals & Rhythm Guitar', (SELECT id FROM instruments WHERE instrument_name = 'Acoustic Guitar' LIMIT 1)
FROM bands WHERE band_name = 'Pavana Monsoon Collective' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Siddharth Gokhale');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Tanvi Kulkarni', 'Bass Guitar', (SELECT id FROM instruments WHERE instrument_name = 'Bass Guitar' LIMIT 1)
FROM bands WHERE band_name = 'Pavana Monsoon Collective' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Tanvi Kulkarni');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Omkar Naik', 'Drums', (SELECT id FROM instruments WHERE instrument_name = 'Drums' LIMIT 1)
FROM bands WHERE band_name = 'Pavana Monsoon Collective' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Omkar Naik');

INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Farhan Qureshi', 'Lead Vocals & Harmonium', (SELECT id FROM instruments WHERE instrument_name = 'Vocals' LIMIT 1)
FROM bands WHERE band_name = 'Sufi Strings Pune' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Farhan Qureshi');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Ananya Iyer', 'Violin', (SELECT id FROM instruments WHERE instrument_name = 'Violin' LIMIT 1)
FROM bands WHERE band_name = 'Sufi Strings Pune' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Ananya Iyer');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Pranav Bhosale', 'Tabla', (SELECT id FROM instruments WHERE instrument_name = 'Tabla' LIMIT 1)
FROM bands WHERE band_name = 'Sufi Strings Pune' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Pranav Bhosale');

INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Vikramaditya Rao', 'Piano', (SELECT id FROM instruments WHERE instrument_name = 'Keyboard / Piano' LIMIT 1)
FROM bands WHERE band_name = 'FC Road Blue Note Quartet' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Vikramaditya Rao');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Meera Sawant', 'Upright & Electric Bass', (SELECT id FROM instruments WHERE instrument_name = 'Bass Guitar' LIMIT 1)
FROM bands WHERE band_name = 'FC Road Blue Note Quartet' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Meera Sawant');

INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Zoya Merchant', 'Lead Vocals', (SELECT id FROM instruments WHERE instrument_name = 'Vocals' LIMIT 1)
FROM bands WHERE band_name = 'Viman Midnight Groove' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Zoya Merchant');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Arjun Shetty', 'Drums & SPD Pad', (SELECT id FROM instruments WHERE instrument_name = 'Drums' LIMIT 1)
FROM bands WHERE band_name = 'Viman Midnight Groove' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Arjun Shetty');

INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Kunal Phadke', 'Vocals & Guitar', (SELECT id FROM instruments WHERE instrument_name = 'Acoustic Guitar' LIMIT 1)
FROM bands WHERE band_name = 'Sahyadri Unplugged' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Kunal Phadke');
INSERT INTO band_members (band_id, member_name, member_role, instrument_id)
SELECT id, 'Rhea Tendulkar', 'Cajon & Backing Vocals', (SELECT id FROM instruments WHERE instrument_name = 'Percussion / Cajon' LIMIT 1)
FROM bands WHERE band_name = 'Sahyadri Unplugged' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM band_members WHERE band_id = bands.id AND member_name = 'Rhea Tendulkar');

-- ==============================================================================
-- 3. DEMO PUNE CAFES & LIVE GIGS (6 Cafés with Active Tables + Upcoming Gigs)
-- ==============================================================================

INSERT INTO cafes
  (owner_user_id, name, description, address, city_id, area_id, facilities, cuisine, vibe, contact_details, booking_policy, average_rating, review_count, status)
SELECT
  @curator_id, 'KP Banyan Courtyard',
  'Candlelit open-air banyan courtyard in Koregaon Park hosting live funk, brass, and acoustic sets.',
  'Lane 7, Koregaon Park, Pune 411001', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Koregaon Park' LIMIT 1),
  JSON_ARRAY('Outdoor Courtyard Stage', 'Craft Coffee & Tapas', 'Table Service'),
  'Artisan Coffee, Wood-Fired Pizzas & Tapas', 'Warm Courtyard • Live Music', '+91 20 2615 9901',
  'Full cover charge refund if cancelled at least 6 hours before gig start.', 4.90, 38, 'active'
WHERE NOT EXISTS (SELECT 1 FROM cafes WHERE name = 'KP Banyan Courtyard' AND owner_user_id = @curator_id);

INSERT INTO cafes
  (owner_user_id, name, description, address, city_id, area_id, facilities, cuisine, vibe, contact_details, booking_policy, average_rating, review_count, status)
SELECT
  @curator_id, 'Pagdandi Acoustic Lounge',
  'Cozy book-lined indie café in Baner famed for intimate acoustic storytelling and original songwriting nights.',
  'Regent Plaza, Baner-Pashan Link Road, Baner, Pune 411045', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Baner' LIMIT 1),
  JSON_ARRAY('Intimate Acoustic Stage', 'Filter Coffee Bar', 'Book Library'),
  'Specialty Coffees, Bakes & Sandwiches', 'Cozy Listening Room', '+91 20 2729 3102',
  'Tables held up to 20 minutes after showtime. Full refund 6 hours prior.', 4.85, 45, 'active'
WHERE NOT EXISTS (SELECT 1 FROM cafes WHERE name = 'Pagdandi Acoustic Lounge' AND owner_user_id = @curator_id);

INSERT INTO cafes
  (owner_user_id, name, description, address, city_id, area_id, facilities, cuisine, vibe, contact_details, booking_policy, average_rating, review_count, status)
SELECT
  @curator_id, 'Katakirr Blue Room Café',
  'Vintage-inspired FC Road listening café pairing upright-piano jazz evenings with gourmet small plates.',
  'Fergusson College Road, Near Vaishali, Pune 411004', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'FC Road' LIMIT 1),
  JSON_ARRAY('Acoustic Grand Stage', 'Sound Treated Booths', 'Valet Parking'),
  'Continental Small Plates & Pour-Over Coffee', 'Vintage Jazz Listening Club', '+91 20 2553 6044',
  'Zero booking fee modifications up to 6 hours before curtain.', 4.82, 29, 'active'
WHERE NOT EXISTS (SELECT 1 FROM cafes WHERE name = 'Katakirr Blue Room Café' AND owner_user_id = @curator_id);

INSERT INTO cafes
  (owner_user_id, name, description, address, city_id, area_id, facilities, cuisine, vibe, contact_details, booking_policy, average_rating, review_count, status)
SELECT
  @curator_id, 'Kothrud Chai & Chords',
  'Community terrace café welcoming acoustic trios, college songwriters, and free open-table music nights.',
  'Karve Statue Corner, Kothrud, Pune 411038', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Kothrud' LIMIT 1),
  JSON_ARRAY('Terrace Amphitheater', 'Masala Chai Bar', 'Open Mic PA'),
  'Artisan Chai, Bun Maska & Comfort Bowls', 'Relaxed Acoustic Terrace', '+91 20 2543 1188',
  'Free entry gigs: cancel anytime if plans change so others can grab your table.', 4.78, 33, 'active'
WHERE NOT EXISTS (SELECT 1 FROM cafes WHERE name = 'Kothrud Chai & Chords' AND owner_user_id = @curator_id);

INSERT INTO cafes
  (owner_user_id, name, description, address, city_id, area_id, facilities, cuisine, vibe, contact_details, booking_policy, average_rating, review_count, status)
SELECT
  @curator_id, 'Viman Vinyl Bistro',
  'Modern rooftop bistro in Viman Nagar celebrating neo-soul, R&B, and vinyl-crate live bands.',
  'Clover Park, Viman Nagar, Pune 411014', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Viman Nagar' LIMIT 1),
  JSON_ARRAY('Rooftop Sound System', 'Vinyl Listening Corner', 'Full Bistro Kitchen'),
  'Wood-Fired Flatbreads & Mocktails', 'Rooftop Neo-Soul Lounge', '+91 20 2663 4412',
  'Cover charge redeemable against food & beverages at your reserved table.', 4.91, 24, 'active'
WHERE NOT EXISTS (SELECT 1 FROM cafes WHERE name = 'Viman Vinyl Bistro' AND owner_user_id = @curator_id);

INSERT INTO cafes
  (owner_user_id, name, description, address, city_id, area_id, facilities, cuisine, vibe, contact_details, booking_policy, average_rating, review_count, status)
SELECT
  @curator_id, 'Kalyani Roastery Stage',
  'Industrial-warm specialty roastery hosting Sufi fusion, folk rock, and Sunday evening sessions.',
  'Central Avenue, Kalyani Nagar, Pune 411006', @pune_id,
  (SELECT id FROM areas WHERE city_id = @pune_id AND area_name = 'Kalyani Nagar' LIMIT 1),
  JSON_ARRAY('Warm Stage Lighting', 'Single-Origin Roastery', 'Indoor Acoustic Hall'),
  'Specialty Roasts, Pastries & Bistro Plates', 'Warm Roastery Showcase', '+91 20 2661 8877',
  'Full refund up to 6 hours before gig start time.', 4.87, 31, 'active'
WHERE NOT EXISTS (SELECT 1 FROM cafes WHERE name = 'Kalyani Roastery Stage' AND owner_user_id = @curator_id);

-- Cafe Media
INSERT INTO cafe_media (cafe_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM cafes WHERE name = 'KP Banyan Courtyard' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_media WHERE cafe_id = cafes.id);

INSERT INTO cafe_media (cafe_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM cafes WHERE name = 'Pagdandi Acoustic Lounge' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_media WHERE cafe_id = cafes.id);

INSERT INTO cafe_media (cafe_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM cafes WHERE name = 'Katakirr Blue Room Café' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_media WHERE cafe_id = cafes.id);

INSERT INTO cafe_media (cafe_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM cafes WHERE name = 'Kothrud Chai & Chords' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_media WHERE cafe_id = cafes.id);

INSERT INTO cafe_media (cafe_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM cafes WHERE name = 'Viman Vinyl Bistro' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_media WHERE cafe_id = cafes.id);

INSERT INTO cafe_media (cafe_id, media_url, media_type, is_primary)
SELECT id, 'https://images.unsplash.com/photo-1559925393-8be0ec4767c8?q=80&w=1200&auto=format&fit=crop', 'image', 1
FROM cafes WHERE name = 'Kalyani Roastery Stage' AND owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_media WHERE cafe_id = cafes.id);

-- Cafe Tables (4 active tables per demo cafe)
INSERT IGNORE INTO cafe_tables (cafe_id, table_name, seating_capacity, status)
SELECT cf.id, tbl.tname, tbl.cap, 'active'
FROM cafes cf
CROSS JOIN (
  SELECT 'Stage Front (2 Seats)' AS tname, 2 AS cap UNION ALL
  SELECT 'Courtyard Duo (2 Seats)', 2 UNION ALL
  SELECT 'Acoustic Booth (4 Seats)', 4 UNION ALL
  SELECT 'Group Lounge (6 Seats)', 6
) tbl
WHERE cf.owner_user_id = @curator_id;

-- Cafe Live Gigs (6 upcoming Pune live gigs!)
INSERT INTO cafe_gigs
  (cafe_id, band_id, performer_name, genre_id, event_name, description, event_date, start_time, end_time, cover_charge, special_offer, booking_rules, event_status)
SELECT
  cf.id,
  (SELECT id FROM bands WHERE band_name = 'The Deccan Brass & Funk' LIMIT 1),
  'The Deccan Brass & Funk',
  (SELECT id FROM genres WHERE genre_name = 'Funk' LIMIT 1),
  'Deccan Funk Live Night',
  'Full 5-piece brass and pocket funk set under the KP banyan trees.',
  DATE_ADD(CURDATE(), INTERVAL 1 DAY), '20:00:00', '22:30:00', 500.00,
  'Cover includes ₹250 craft coffee / tapas credit.', 'Arrive 15 mins early to claim front-row courtyard seating.', 'scheduled'
FROM cafes cf WHERE cf.name = 'KP Banyan Courtyard' AND cf.owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_gigs WHERE cafe_id = cf.id AND event_name = 'Deccan Funk Live Night');

INSERT INTO cafe_gigs
  (cafe_id, band_id, performer_name, genre_id, event_name, description, event_date, start_time, end_time, cover_charge, special_offer, booking_rules, event_status)
SELECT
  cf.id,
  (SELECT id FROM bands WHERE band_name = 'Pavana Monsoon Collective' LIMIT 1),
  'Pavana Monsoon Collective (Unplugged)',
  (SELECT id FROM genres WHERE genre_name = 'Indie / Alt-Rock' LIMIT 1),
  'Saturday Indie Storytelling Night',
  'Original Pune indie songs & acoustic ballads in an intimate bookshop-café setting.',
  DATE_ADD(CURDATE(), INTERVAL 2 DAY), '19:30:00', '21:45:00', 350.00,
  'Complimentary artisanal pour-over or hot chocolate per guest.', 'Intimate listening room etiquette requested during acoustic sets.', 'scheduled'
FROM cafes cf WHERE cf.name = 'Pagdandi Acoustic Lounge' AND cf.owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_gigs WHERE cafe_id = cf.id AND event_name = 'Saturday Indie Storytelling Night');

INSERT INTO cafe_gigs
  (cafe_id, band_id, performer_name, genre_id, event_name, description, event_date, start_time, end_time, cover_charge, special_offer, booking_rules, event_status)
SELECT
  cf.id,
  (SELECT id FROM bands WHERE band_name = 'FC Road Blue Note Quartet' LIMIT 1),
  'FC Road Blue Note Quartet',
  (SELECT id FROM genres WHERE genre_name = 'Jazz Fusion' LIMIT 1),
  'Midnight Jazz & Brew Sessions',
  'Live upright bass, Rhodes & jazz drums performing two crisp sets off FC Road.',
  DATE_ADD(CURDATE(), INTERVAL 3 DAY), '20:30:00', '23:00:00', 450.00,
  '10% off flatbreads for pre-booked Jammit tables.', 'Full cover refund available up to 6 hours prior.', 'scheduled'
FROM cafes cf WHERE cf.name = 'Katakirr Blue Room Café' AND cf.owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_gigs WHERE cafe_id = cf.id AND event_name = 'Midnight Jazz & Brew Sessions');

INSERT INTO cafe_gigs
  (cafe_id, band_id, performer_name, genre_id, event_name, description, event_date, start_time, end_time, cover_charge, special_offer, booking_rules, event_status)
SELECT
  cf.id,
  (SELECT id FROM bands WHERE band_name = 'Sahyadri Unplugged' LIMIT 1),
  'Sahyadri Unplugged',
  (SELECT id FROM genres WHERE genre_name = 'Bollywood Acoustic' LIMIT 1),
  'Terrace Sing-Along & Acoustic Trio',
  'Free-entry community acoustic evening with nostalgic Bollywood and folk harmonies.',
  DATE_ADD(CURDATE(), INTERVAL 4 DAY), '19:00:00', '21:30:00', 0.00,
  'Free Entry • Reserve table to guarantee terrace seating.', 'Please cancel early if your plans change.', 'scheduled'
FROM cafes cf WHERE cf.name = 'Kothrud Chai & Chords' AND cf.owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_gigs WHERE cafe_id = cf.id AND event_name = 'Terrace Sing-Along & Acoustic Trio');

INSERT INTO cafe_gigs
  (cafe_id, band_id, performer_name, genre_id, event_name, description, event_date, start_time, end_time, cover_charge, special_offer, booking_rules, event_status)
SELECT
  cf.id,
  (SELECT id FROM bands WHERE band_name = 'Viman Midnight Groove' LIMIT 1),
  'Viman Midnight Groove',
  (SELECT id FROM genres WHERE genre_name = 'Neo-Soul' LIMIT 1),
  'Neo-Soul Rooftop Sessions',
  'Dual vocals, keys, and pocket R&B grooves under the Viman Nagar skyline.',
  DATE_ADD(CURDATE(), INTERVAL 5 DAY), '20:00:00', '22:45:00', 600.00,
  'Full cover charge redeemable on bistro menu.', 'Table reservation covers your entire group.', 'scheduled'
FROM cafes cf WHERE cf.name = 'Viman Vinyl Bistro' AND cf.owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_gigs WHERE cafe_id = cf.id AND event_name = 'Neo-Soul Rooftop Sessions');

INSERT INTO cafe_gigs
  (cafe_id, band_id, performer_name, genre_id, event_name, description, event_date, start_time, end_time, cover_charge, special_offer, booking_rules, event_status)
SELECT
  cf.id,
  (SELECT id FROM bands WHERE band_name = 'Sufi Strings Pune' LIMIT 1),
  'Sufi Strings Pune',
  (SELECT id FROM genres WHERE genre_name = 'Sufi / Fusion' LIMIT 1),
  'Sufi & Monsoon Originals',
  'Atmospheric Sufi fusion with tabla, violin, and acoustic guitar in Kalyani Nagar.',
  DATE_ADD(CURDATE(), INTERVAL 6 DAY), '19:30:00', '22:00:00', 550.00,
  'Includes signature specialty coffee flight or herbal cooler.', 'Seating allocated in order of table reservation.', 'scheduled'
FROM cafes cf WHERE cf.name = 'Kalyani Roastery Stage' AND cf.owner_user_id = @curator_id
  AND NOT EXISTS (SELECT 1 FROM cafe_gigs WHERE cafe_id = cf.id AND event_name = 'Sufi & Monsoon Originals');

-- Refresh past demo dates safely if database already had older demo gigs/slots
UPDATE cafe_gigs cg
INNER JOIN cafes cf ON cf.id = cg.cafe_id
SET cg.event_date = DATE_ADD(CURDATE(), INTERVAL ((cg.id % 6) + 1) DAY)
WHERE cf.owner_user_id = @curator_id AND cg.event_status = 'scheduled' AND cg.event_date < CURDATE();
