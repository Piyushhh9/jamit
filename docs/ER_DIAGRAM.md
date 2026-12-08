# Jammit Platform — Database ER Diagram & Relationships

Database engine: **MySQL 8.0+** (`jammit_db`, `utf8mb4_unicode_ci`, UTC timestamps).

## Entity Relationship Diagram

```mermaid
erDiagram
    cities ||--o{ areas : has
    cities ||--o{ users : hosts
    cities ||--o{ studios : hosts
    cities ||--o{ jams : hosts
    cities ||--o{ tutor_profiles : hosts
    cities ||--o{ bands : hosts
    cities ||--o{ cafes : hosts

    users ||--o| musician_profiles : owns
    users ||--o| user_preferences : configures
    users ||--o{ user_locations : has
    users ||--o{ user_roles : assigned
    roles ||--o{ user_roles : defines
    users ||--o{ user_sessions : authenticates
    users ||--o{ password_reset_tokens : resets
    users ||--o{ user_social_links : links
    users ||--o{ notifications : receives
    users ||--o{ media_uploads : uploads

    pending_registrations ||--o{ otp_verification_challenges : verifies
    users ||--o{ otp_verification_challenges : verifies

    musician_profiles ||--o{ musician_specializations : plays
    instruments ||--o{ musician_specializations : categorized_as
    musician_profiles ||--o{ musician_genres : prefers
    genres ||--o{ musician_genres : categorized_as
    musician_profiles ||--o{ musician_availability : schedules
    musician_profiles ||--o{ musician_portfolio : showcases

    studios ||--o{ studio_media : displays
    studios ||--o{ studio_facilities : provides
    studios ||--o{ studio_pricing : charges
    studios ||--o{ studio_availability : opens
    studios ||--o{ studio_bookings : books
    studio_availability ||--o{ studio_bookings : reserves

    jams ||--o{ jam_required_instruments : seeks
    jams ||--o{ jam_applications : receives
    jams ||--o{ jam_participants : confirms
    jams ||--o{ jam_updates : logs
    jams ||--o{ contribution_records : tracks
    jam_required_instruments ||--o{ jam_applications : targets
    jam_required_instruments ||--o{ jam_participants : reserves

    tutor_profiles ||--o{ tutor_specializations : teaches
    tutor_profiles ||--o{ tutor_qualifications : holds
    tutor_profiles ||--o{ tutor_availability : opens
    tutor_profiles ||--o{ tutor_bookings : books
    tutor_availability ||--o{ tutor_bookings : reserves

    bands ||--o{ band_members : includes
    bands ||--o{ band_media : showcases
    bands ||--o{ band_contact_requests : receives
    bands ||--o{ band_ratings : rated_by

    cafes ||--o{ cafe_media : displays
    cafes ||--o{ cafe_tables : seats
    cafes ||--o{ cafe_gigs : hosts
    cafe_gigs ||--o{ cafe_table_bookings : books
    cafe_tables ||--o{ cafe_table_bookings : reserves

    payments ||--o{ refunds : refunded_via
    payments ||--o{ contribution_records : settles
    notifications ||--o{ notification_delivery_logs : logs
```

## Key Domain Constraints & Concurrency Rules

- **Pending Registration Security:** Accounts are stored in `pending_registrations` + `otp_verification_challenges` with hashed passwords and HMAC-hashed OTPs. Rows in `users`, `musician_profiles`, `user_preferences`, and `user_roles` are inserted inside one `withTransaction` block only after OTP verification succeeds.
- **Pune-Only Launch Enforcement:** `cities.is_active = 1` and `cities.is_coming_soon = 0` is enabled solely for Pune (`id = 1`). All creation/booking workflows verify `cities.is_active = 1` at the database/service layer.
- **Concurrency-Safe Jam Vacancies:** `jam_applications` approval locks `jams`, `jam_applications`, and `jam_required_instruments` via `SELECT ... FOR UPDATE` and increments `accepted_count` using `WHERE accepted_count < required_count`.
- **Conflict-Free Studio, Tutor & Café Bookings:** Slot rows (`studio_availability`, `tutor_availability`, `cafe_tables`) and overlapping time ranges are locked with `FOR UPDATE` inside transactions.
- **Band Privacy:** `bands.contact_email_private` and `bands.contact_phone_private` are never selected in public queries unless the requester is the band owner or has an `approved` row in `band_contact_requests`.
- **Verified-Only Reviews:** `reviews` enforces `UNIQUE KEY (reviewer_user_id, interaction_type, interaction_id, target_type, target_id)` and checks `completed` status on the referenced jam/booking/gig before insertion.
