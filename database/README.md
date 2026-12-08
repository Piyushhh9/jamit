# Jammit Database Setup Guide

## 1. Prerequisites
- MySQL 8.0+ running locally or remotely
- Node.js 20+
- Backend dependencies installed (`npm --prefix backend install`)

## 2. Configure Environment
Copy `backend/.env.example` to `backend/.env` and fill in your MySQL credentials (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) and `JWT_SECRET`.

## 3. Run Migrations & Reference Seed
From the repository root:

```bash
npm run db:seed
```

Or run migrations only (without re-seeding):

```bash
npm run db:migrate
```

### Migration Order (`database/migrations/`)
1. `001_auth_and_users.sql` — `cities`, `areas`, `roles`, `users`, `pending_registrations`, `otp_verification_challenges`, `password_reset_tokens`, `user_sessions`, `user_roles`, `user_preferences`, `user_locations` (plus safe upgrade for legacy `users` tables)
2. `002_cities_and_profiles.sql` — `instruments`, `genres`, `musician_profiles`, `musician_specializations`, `musician_genres`, `musician_availability`, `musician_portfolio`, `user_social_links`
3. `003_studios_jams_tutors.sql` — `studios`, `studio_media`, `studio_facilities`, `studio_pricing`, `studio_availability`, `studio_bookings`, `jams`, `jam_required_instruments`, `jam_applications`, `jam_participants`, `jam_updates`, `tutor_profiles`, `tutor_specializations`, `tutor_availability`, `tutor_bookings`, `tutor_qualifications`
4. `004_bands_cafes_payments.sql` — `bands`, `band_members`, `band_media`, `band_contact_requests`, `band_ratings`, `cafes`, `cafe_media`, `cafe_gigs`, `cafe_tables`, `cafe_table_bookings`, `payments`, `payment_webhook_events`, `refunds`, `contribution_records`
5. `005_reviews_notifications_admin.sql` — `reviews`, `review_reports`, `notifications`, `notification_delivery_logs`, `conversations`, `conversation_participants`, `messages`, `admin_audit_logs`, `platform_settings`, `user_reports`, `media_uploads`

### Reference Seed (`database/seeds/001_reference_data.sql`)
Seeds **essential reference data only**:
- `roles` (`musician`, `studio_owner`, `tutor`, `band_manager`, `cafe_owner`, `admin`)
- `cities` (`Pune` active; Mumbai, Bengaluru, Delhi NCR, Goa, Hyderabad, Chennai marked `Coming Soon`)
- `areas` (12 Pune neighborhoods with coordinates)
- `instruments` (20 instruments)
- `genres` (15 genres)
- `platform_settings` (tax rate, active city, refund policies)

No fake users, fake bookings, fake reviews, or fake payments are seeded.
