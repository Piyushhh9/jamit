# Jammit Platform REST API Documentation

Base URL: `/api` (Authentication via `HttpOnly` cookie `jammit_session` or `Authorization: Bearer <token>`).

## Health & Reference Data
- `GET /api/health` — Service and MySQL connectivity check.
- `GET /api/reference/bootstrap` — Returns cities (Pune active, others coming soon), Pune areas, instruments, genres, and platform settings.
- `GET /api/reference/cities` | `/areas` | `/instruments` | `/genres`

## Authentication & Security (`/api/auth`)
- `GET /api/auth/check-availability?username=&email=&mobile=` — Check uniqueness.
- `POST /api/auth/register` — Validates inputs, enforces active city (Pune), stores hashed data in `pending_registrations`, and sends OTP (`otp_verification_challenges`). Does **not** create an active user until verified.
- `POST /api/auth/verify-registration-otp` — Verifies OTP (and optional email OTP when `EMAIL_VERIFICATION_ENABLED=true`), creates `users` + `musician_profiles` + `user_preferences` + `user_roles` in a transaction, and starts a session.
- `POST /api/auth/login` — Login using username, email, or mobile + password.
- `POST /api/auth/request-otp` / `POST /api/auth/verify-otp` — Passwordless OTP login with cooldown & attempt limits.
- `POST /api/auth/forgot-password` / `POST /api/auth/reset-password` — Reset via OTP or `password_reset_tokens`; revokes all previous sessions.
- `POST /api/auth/resend-otp` — Resends OTP respecting cooldown.
- `GET /api/auth/me` — Current authenticated user.
- `POST /api/auth/logout` / `POST /api/auth/logout-all` — Revokes current or all sessions.
- `GET /api/auth/sessions` / `DELETE /api/auth/sessions/:sessionId` — List & revoke individual sessions.
- `POST /api/auth/deactivate` / `POST /api/auth/reactivate` — Account deactivation & reactivation.

## Musician Profiles (`/api/profile`)
- `GET /api/profile/me` — Authenticated user's full profile + completion progress (`percentage`, `missingRequired`, `missingOptional`).
- `PUT /api/profile/me` — Updates personal info, per-instrument specializations (`experienceYears`, `skillLevel`), genres, availability, social links, portfolio, avatar style, and visibility.
- `GET /api/profile/musicians` — Public musician discovery (respects visibility, omits private contact fields).
- `GET /api/profile/musicians/:idOrUsername` — Public musician profile (bio, specializations, ratings, completed jams, bands, reviews; never leaks email/phone/DOB).

## Studios (`/api/studios`)
- `GET /api/studios` — Filter by `search`, `type`, `areaId`, `city`, `maxPrice`, `minRating`, `sortBy`, `page`, `limit`.
- `GET /api/studios/:id` — Studio details, media, facilities, pricing, availability slots, and reviews.
- `POST /api/studios` — Create a Pune studio (enforces active city).
- `POST /api/studios/:id/availability` — Studio owner manages availability slots.
- `POST /api/studios/:id/bookings` — Transactional slot/time booking with overlap check.
- `POST /api/studios/bookings/:bookingId/cancel` / `complete`
- `GET /api/studios/my/bookings` / `GET /api/studios/my/managed`

## Jam Sessions (`/api/jams`)
- `GET /api/jams` — Discovery with `search`, `genreId`, `instrumentId`, `experience`, `contribution`, `areaId`, `city`, `onlyOpen`, `sortBy` (`date`, `distance`, `newest`, `contribution-low`).
- `GET /api/jams/:id` — Jam details, instrument vacancies, participants, updates (plus applications for host).
- `POST /api/jams` — Host publishes a jam in Pune with per-instrument required counts.
- `PATCH /api/jams/:id` / `POST /api/jams/:id/cancel` / `POST /api/jams/:id/complete`
- `POST /api/jams/:id/apply` — Musician applies for an open instrument vacancy.
- `GET /api/jams/:id/applications` — Host views applicant profiles, specializations, and ratings.
- `POST /api/jams/:id/applications/:applicationId/review` — Concurrency-safe `accept` / `reject` using `FOR UPDATE` transaction lock.
- `GET /api/jams/my/list`

## Tutors (`/api/tutors`)
- `GET /api/tutors` — Filter by `instrumentId`, `maxPrice`, `minExperience`, `areaId`, `format`, `search`.
- `GET /api/tutors/:id` — Tutor profile, qualifications, availability slots, and reviews.
- `POST /api/tutors` — Create/update Pune tutor profile.
- `POST /api/tutors/:id/availability` — Manage available lesson slots.
- `POST /api/tutors/:id/bookings` — Transactional booking preventing tutor & student time overlaps.
- `POST /api/tutors/bookings/:bookingId/cancel` / `reschedule` / `complete`
- `GET /api/tutors/my/bookings`

## Bands (`/api/bands`)
- `GET /api/bands` — Public band discovery (private contact fields excluded).
- `GET /api/bands/:id` — Band profile; returns `privateContact` **only** to owner or approved requester.
- `POST /api/bands` — Register a band in Pune.
- `POST /api/bands/:id/contact-requests` — Send booking/contact request.
- `GET /api/bands/:id/contact-requests` — Band owner lists incoming requests.
- `POST /api/bands/:id/contact-requests/:requestId/review` — Band owner approves/rejects request.

## Cafés & Live Gigs (`/api/cafes`)
- `GET /api/cafes/gigs` — Discover Pune café live gigs.
- `GET /api/cafes/gigs/:gigId` — Gig details, tables with live availability & capacity, and reviews.
- `POST /api/cafes` / `POST /api/cafes/:cafeId/gigs` — Publish Pune café & gig.
- `POST /api/cafes/gigs/:gigId/bookings` — Transactional table reservation enforcing capacity & preventing double-booking.
- `POST /api/cafes/bookings/:bookingId/cancel` / `POST /api/cafes/gigs/:gigId/complete`
- `GET /api/cafes/my/bookings`

## Razorpay Payments (`/api/payments`)
- `POST /api/payments/orders` — Computes authoritative amount + 18% GST + refund policy server-side.
- `POST /api/payments/verify` — Verifies Razorpay HMAC-SHA256 signature and confirms booking atomically.
- `POST /api/payments/webhook` — Verifies `x-razorpay-signature` on raw body and deduplicates via `payment_webhook_events`.
- `POST /api/payments/:paymentId/refund` — Processes refund & releases booked slot.
- `POST /api/payments/mark-failed` / `GET /api/payments/my`

## Reviews, Notifications & Media
- `GET /api/reviews/:targetType/:targetId` / `POST /api/reviews` — Verified completed interaction reviews only.
- `GET /api/notifications` / `PATCH /api/notifications/:id/read` / `PATCH /api/notifications/read-all`
- `POST /api/uploads` — Authenticated multipart upload (`file` field) stored under `/uploads`.
