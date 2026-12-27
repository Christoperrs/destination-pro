# Emerald Valley Village (`destination-pro`)

Full-stack tourism & community portal for **Emerald Valley Village**, rebuilt from the static site at [destination-pro.netlify.app](https://destination-pro.netlify.app) with:

- **Frontend:** React 18 + TypeScript + Vite 6 + Tailwind CSS + Framer Motion + Leaflet (`react-leaflet`)
- **Backend:** 20 modern **Netlify Functions** (`.mts`, Request/Response API, custom `/api/*` routing)
- **Database:** **Netlify Database** (managed PostgreSQL via `@netlify/database` + auto-applied migrations in `netlify/database/migrations/`)
- **Auth & Security:** JWT (`jsonwebtoken`), salted `bcryptjs` password hashing, RBAC (`visitor`, `resident`, `admin`), atomic PostgreSQL transactions (`FOR UPDATE` + advisory locks)

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Administrator | `admin@emeraldvalley.com` | `Admin123!` |
| Resident | `visitor@emeraldvalley.com` | `Visitor123!` |

## Sample Tracking References (Seeded)

Use `/track` with email `visitor@emeraldvalley.com`:
- `EV-TOUR-2026-DEMO01` (Tour Booking)
- `EV-EVT-2026-DEMO01` (Event RSVP)
- `EV-SRV-2026-DEMO01` (Community Hall Booking)
- `EV-PAY-2026-DEMO01` (Utility Payment Receipt)

## Database Schema (14 Tables)

Migrations are automatically applied on Netlify deploy:
- `netlify/database/migrations/20261227140001_init_schema.sql` — 14 tables, CHECK constraints, foreign keys, and indexes
- `netlify/database/migrations/20261227140002_seed_data.sql` — Idempotent seed data preserving all original Emerald Valley content

Tables: `users`, `attractions`, `tour_bookings`, `events`, `event_rsvps`, `directory_listings`, `directory_inquiries`, `news_articles`, `service_requests`, `utility_payments`, `reviews`, `gallery_photos`, `newsletter_subscribers`, `village_settings`.

## Local Development

```bash
npm install
npm run dev              # Vite + @netlify/vite-plugin (Functions + local DB)
npm run db:migrate       # Apply local migrations
npm run verify:backend   # Run embedded Postgres + all 20 API integration checks
npm run build            # TypeScript check + production bundle
```

## Netlify Setup

1. Connect this repository (`Christoperrs/destination-pro`) to the Netlify project **`destination-pro`**.
2. Set `JWT_SECRET` in **Project configuration → Environment variables** (marked as secret, scoped to Functions).
3. Deploy — Netlify automatically detects `@netlify/database`, provisions managed PostgreSQL, applies both SQL migrations, bundles the 20 Netlify Functions, and publishes `dist/`.
