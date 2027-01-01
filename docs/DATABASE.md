# Database Schema Guide — Emerald Valley Village (`destination-pro`)

The application uses **Netlify Database** (managed PostgreSQL via `@netlify/database`). Migrations live in `netlify/database/migrations/` and are applied automatically on every Netlify deploy before publishing.

- Schema migration: [`netlify/database/migrations/20261227140001_init_schema.sql`](../netlify/database/migrations/20261227140001_init_schema.sql)
- Seed data migration: [`netlify/database/migrations/20261227140002_seed_data.sql`](../netlify/database/migrations/20261227140002_seed_data.sql)

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
  users ||--o{ tour_bookings : places
  users ||--o{ event_rsvps : registers
  users ||--o{ directory_listings : owns
  users ||--o{ directory_inquiries : sends
  users ||--o{ service_requests : submits
  users ||--o{ utility_payments : pays
  users ||--o{ reviews : writes
  users ||--o{ gallery_photos : uploads

  attractions ||--o{ tour_bookings : receives
  attractions ||--o{ reviews : rated_by
  events ||--o{ event_rsvps : has
  directory_listings ||--o{ directory_inquiries : receives
```

Standalone operational tables: `news_articles`, `newsletter_subscribers`, `village_settings`.

---

## 2. Tables Reference (14 Tables)

### `users`
Stores visitor, resident, and administrator accounts.
- **Columns:** `id` (PK), `email` (TEXT UNIQUE NOT NULL), `password_hash` (TEXT NOT NULL), `full_name` (TEXT NOT NULL), `phone`, `address`, `role` (`'visitor' | 'resident' | 'admin'`, default `'visitor'`), `is_active` (BOOLEAN default `TRUE`), `reset_token`, `reset_token_expires_at`, `created_at`, `updated_at`.
- **Security:** `password_hash` and `reset_token` are never returned by list endpoints.

### `attractions`
Destinations displayed on `/`, `/tourism`, and the Leaflet map.
- **Columns:** `id` (PK), `slug` (UNIQUE), `name`, `description`, `highlights` (JSONB array), `image`, `gallery` (JSONB array), `category` (`'natural' | 'cultural' | 'historical' | 'recreational'`), `lat`, `lng` (DOUBLE PRECISION), `opening_hours`, `entry_fee` (NUMERIC 10,2), `guide_fee` (NUMERIC 10,2, default `25`), `max_daily_visitors` (INTEGER default `100`), `featured`, `is_active`, `rating_avg` (NUMERIC 3,2), `review_count`, `created_at`, `updated_at`.

### `tour_bookings`
Reservations for attractions with daily capacity limits.
- **Columns:** `id` (PK), `booking_ref` (UNIQUE, prefix `EV-TOUR-`), `attraction_id` (FK → `attractions`, `ON DELETE RESTRICT`), `user_id` (FK → `users`, `ON DELETE SET NULL`), `visitor_name`, `visitor_email`, `visitor_phone`, `visit_date` (DATE), `time_slot` (`'morning' | 'afternoon'`), `visitors_count` (`1..50`), `include_guide`, `special_notes`, `total_amount` (NUMERIC 10,2), `status` (`'pending' | 'confirmed' | 'completed' | 'cancelled'`), `payment_status` (`'unpaid' | 'paid' | 'refunded'`), `payment_method`, `paid_at`, `admin_notes`, `created_at`, `updated_at`.
- **Indexes:** `idx_tour_bookings_attraction_date (attraction_id, visit_date)`, `idx_tour_bookings_user (user_id)`.

### `events`
Village festivals, council meetings, workshops, and recreational events.
- **Columns:** `id` (PK), `slug` (UNIQUE), `title`, `description`, `event_date` (DATE), `time_range`, `location`, `lat`, `lng`, `image`, `category` (`'cultural' | 'community' | 'religious' | 'recreational'`), `capacity` (default `150`), `registered_count` (default `0`), `ticket_price` (NUMERIC 10,2), `organizer`, `is_featured`, `is_active`, `created_at`, `updated_at`.

### `event_rsvps`
Attendee seat reservations linked to `events`.
- **Columns:** `id` (PK), `rsvp_ref` (UNIQUE, prefix `EV-EVT-`), `event_id` (FK → `events`, `ON DELETE CASCADE`), `user_id` (FK → `users`, `ON DELETE SET NULL`), `attendee_name`, `attendee_email`, `attendee_phone`, `tickets_count` (`1..20`), `total_amount`, `notes`, `status` (`'confirmed' | 'cancelled' | 'attended'`), `created_at`.
- **Indexes:** `idx_event_rsvps_event (event_id)`, `idx_event_rsvps_user (user_id)`.

### `directory_listings`
Local businesses, farms, artisans, and heritage residents.
- **Columns:** `id` (PK), `slug` (UNIQUE), `name`, `category` (`'business' | 'farm' | 'artisan' | 'resident'`), `description`, `phone`, `email`, `address`, `website`, `opening_hours`, `image`, `products` (JSONB array), `lat`, `lng`, `owner_user_id` (FK → `users`), `approval_status` (`'approved' | 'pending' | 'rejected'`), `is_featured`, `created_at`, `updated_at`.

### `directory_inquiries`
Direct messages, farm tour requests, and workshop inquiries sent to listings.
- **Columns:** `id` (PK), `inquiry_ref` (UNIQUE, prefix `EV-INQ-`), `listing_id` (FK → `directory_listings`, `ON DELETE CASCADE`), `user_id` (FK → `users`), `sender_name`, `sender_email`, `sender_phone`, `subject`, `message`, `preferred_date`, `status` (`'new' | 'replied' | 'closed'`), `admin_reply`, `created_at`, `updated_at`.
- **Index:** `idx_directory_inquiries_listing (listing_id)`.

### `news_articles`
Village news, road updates, and active emergency alert banners.
- **Columns:** `id` (PK), `slug` (UNIQUE), `title`, `summary`, `content`, `published_date` (DATE), `category` (`'announcement' | 'update' | 'emergency' | 'general'`), `image`, `author_name`, `is_active_alert` (BOOLEAN), `is_published` (BOOLEAN), `created_at`, `updated_at`.

### `service_requests`
Unified table backing 5 of the 6 online village services (all except utility payments).
- **Columns:** `id` (PK), `ticket_ref` (UNIQUE, prefix `EV-SRV-` or `EV-ISS-`), `service_type` (`'id_application' | 'business_registration' | 'hall_booking' | 'report_issue' | 'tourist_info'`), `user_id` (FK → `users`), `applicant_name`, `applicant_email`, `applicant_phone`, `subject`, `details` (JSONB), `booking_date` (DATE), `booking_slot` (TEXT), `fee_amount` (NUMERIC 10,2), `payment_status` (`'not_required' | 'unpaid' | 'paid'`), `priority` (`'low' | 'normal' | 'high' | 'urgent'`), `status` (`'submitted' | 'in_review' | 'approved' | 'in_progress' | 'completed' | 'rejected' | 'cancelled'`), `admin_notes`, `created_at`, `updated_at`.
- **Indexes:** `idx_service_requests_type_date (service_type, booking_date)`, `idx_service_requests_status (status)`, `idx_service_requests_user (user_id)`.

### `utility_payments`
Electricity, water, sanitation, and village levy bill payments & receipts.
- **Columns:** `id` (PK), `receipt_ref` (UNIQUE, prefix `EV-PAY-`), `user_id` (FK → `users`), `account_number`, `payer_name`, `payer_email`, `payer_phone`, `utility_type` (`'electricity' | 'water' | 'sanitation' | 'village_levy'`), `billing_period`, `amount`, `admin_fee`, `total_paid`, `payment_method` (`'bank_transfer' | 'qris' | 'credit_card' | 'e_wallet'`), `status` (`'paid' | 'pending' | 'failed' | 'refunded'`), `paid_at`, `created_at`.
- **Indexes:** `idx_utility_payments_account (account_number)`, `idx_utility_payments_user (user_id)`.

### `reviews`
Visitor reviews linked to attractions (`attraction_id` set) or homepage testimonials (`attraction_id` NULL, `is_featured_testimonial = TRUE`).
- **Columns:** `id` (PK), `attraction_id` (FK → `attractions`, `ON DELETE CASCADE`), `user_id` (FK → `users`), `author_name`, `author_location`, `author_avatar`, `rating` (`1..5`), `comment`, `is_featured_testimonial`, `is_approved`, `created_at`.
- **Index:** `idx_reviews_attraction (attraction_id)`.

### `gallery_photos`
Curated & community-submitted village photographs.
- **Columns:** `id` (PK), `title`, `caption`, `image_url`, `category` (`'landscape' | 'culture' | 'heritage' | 'community' | 'wildlife'`), `photographer_name`, `photographer_email`, `user_id` (FK → `users`), `likes_count`, `is_approved`, `created_at`.

### `newsletter_subscribers`
Email subscribers with soft unsubscribe & reactivation support.
- **Columns:** `id` (PK), `email` (UNIQUE), `name`, `status` (`'active' | 'unsubscribed'`), `subscribed_at`, `unsubscribed_at`.

### `village_settings`
Key-value configuration rendered live in header, footer, hall booking rates, and utility admin fee calculations.
- **Columns:** `key` (PK), `value`, `updated_at`.
- **Seeded keys (13):** `village_name`, `tagline`, `location_short`, `address`, `phone`, `email`, `support_email`, `office_hours`, `hall_rate_morning` (`75.00`), `hall_rate_afternoon` (`90.00`), `hall_rate_full_day` (`150.00`), `utility_admin_fee` (`1.50`), `established_year` (`1843`).

---

## 3. Reference Code Conventions

Generated via `generateRef(prefix)` in `netlify/functions/_lib/db.mts` (`<PREFIX>-<YEAR>-<6_HEX_CHARS>`):

| Prefix | Table | Example |
| :--- | :--- | :--- |
| `EV-TOUR-` | `tour_bookings` | `EV-TOUR-2026-DEMO01` |
| `EV-EVT-` | `event_rsvps` | `EV-EVT-2026-DEMO01` |
| `EV-SRV-` | `service_requests` (ID, business, hall, info) | `EV-SRV-2026-DEMO01` |
| `EV-ISS-` | `service_requests` (`report_issue`) | `EV-ISS-2027-A1B2C3` |
| `EV-PAY-` | `utility_payments` | `EV-PAY-2026-DEMO01` |
| `EV-INQ-` | `directory_inquiries` | `EV-INQ-2027-D4E5F6` |

---

## 4. Seed Data Summary (`20261227140002_seed_data.sql`)

The seed migration is fully idempotent (`ON CONFLICT ... DO NOTHING` / `WHERE NOT EXISTS`) and inserts:

| Table | Seeded Rows | Notes |
| :--- | :---: | :--- |
| `users` | 2 | `admin@emeraldvalley.com` (`admin`), `visitor@emeraldvalley.com` (`resident`) |
| `attractions` | 8 | 6 original + `River Kayaking Trail` & `Pine Ridge Hiking Loop` |
| `events` | 7 | 6 original + `Emerald Valley Trail Run` (dates in 2027) |
| `directory_listings` | 6 | All original listings with coordinates & products |
| `news_articles` | 5 | `Heavy Rainfall Warning` set `is_active_alert = TRUE` |
| `reviews` | 5 | 3 featured home testimonials + 2 attraction reviews |
| `gallery_photos` | 8 | Spread across all 5 categories |
| `village_settings` | 13 | Village metadata, hours, hall rates, utility fee |
| `tour_bookings` | 1 | `EV-TOUR-2026-DEMO01` |
| `event_rsvps` | 1 | `EV-EVT-2026-DEMO01` |
| `service_requests` | 1 | `EV-SRV-2026-DEMO01` (hall booking) |
| `utility_payments` | 1 | `EV-PAY-2026-DEMO01` (`EV-WTR-1042`) |
| `newsletter_subscribers` | 1 | `visitor@emeraldvalley.com` |

---

## 5. Migration Policy

1. **Never modify, rename, or delete applied migrations.** Netlify tracks checksums; always roll forward with a new timestamped file (`netlify database migrations new -d "<purpose>"`).
2. **Never push DDL directly to hosted databases.** Schema and production DML changes ship exclusively as committed files under `netlify/database/migrations/`.
3. **Use expand → migrate → contract** for breaking column renames or drops so older function instances keep running cleanly during deployment cutover.
