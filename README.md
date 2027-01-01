# Emerald Valley Village (`destination-pro`)

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Netlify Functions](https://img.shields.io/badge/Netlify_Functions-20_Endpoints-00C7B7?logo=netlify&logoColor=white)](https://docs.netlify.com/functions/overview/)
[![PostgreSQL](https://img.shields.io/badge/Netlify_Database-PostgreSQL_(14_Tables)-4169E1?logo=postgresql&logoColor=white)](https://docs.netlify.com/build/data-and-storage/netlify-database/)

**Emerald Valley Village** is a full-stack tourism & digital community portal upgraded from the static site [destination-pro.netlify.app](https://destination-pro.netlify.app). It combines public destination discovery, interactive Leaflet maps, online tour & event reservations, a moderated village directory, 6 interactive online village services, a unified public ticket tracker, a resident/visitor account portal, and a complete admin console—all backed by **Netlify Functions (`.mts`)** and managed **PostgreSQL (`@netlify/database`)**.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Christoperrs/destination-pro)

> **Live site:** [https://destination-pro.netlify.app](https://destination-pro.netlify.app) · **Documentation:** [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API Reference](docs/API.md) · [Deployment](docs/DEPLOYMENT.md)

---

## System Overview

```mermaid
flowchart LR
  User["Visitor / Resident / Admin Browser"] --> SPA["React 18 + Vite SPA (dist/)"]
  SPA -->|"REST JSON / Bearer JWT"| API["20 Netlify Functions (/api/*)"]
  API -->|"db.sql / db.pool Transactions"| DB[("Netlify Database (PostgreSQL)")]
  SPA -->|"Tiles & Markers"| Map["OpenStreetMap + Leaflet"]
  GH["GitHub (main)"] -->|"Auto Build + Provision + Migrate"| Netlify["Netlify Deploy Pipeline"]
```

---

## Key Features

### Public Tourism & Community Portal
| Feature | Route | Description |
| :--- | :--- | :--- |
| **Home Page** | `/` | 8-section editorial landing page hydrated live from PostgreSQL (featured attractions, events, directory highlights, testimonials + **Share Your Story** modal). |
| **Tourism & Attractions** | `/tourism`, `/tourism/:id` | Interactive Leaflet map, search & category filters (`natural`, `cultural`, `historical`, `recreational`), **Tour Booking** with daily capacity checks, optional local guide, printable e-ticket (`EV-TOUR-...`), and live visitor reviews. |
| **Village Events** | `/events`, `/events/:id` | Featured festival banner, category/search filters, live remaining seat meter, and transactional **Event RSVP** (`EV-EVT-...`) with atomic seat locking. |
| **Village Directory** | `/directory`, `/directory/:id` | Map-linked directory for local businesses, farms, artisans, and residents; public listing submission (admin moderation queue); and **Direct Business Inquiry** form (`EV-INQ-...`). |
| **News & Emergency Alerts** | `/news` | Filterable announcements, updates, and emergencies with article reader dialog, AJAX newsletter signup, and a real-time **site-wide emergency alert banner** above the navbar. |
| **Photo Gallery** | `/gallery` | Category-filtered gallery, native `<dialog>` lightbox viewer, live like counter, and community photo submission queue. |
| **Unified Public Tracker** | `/track` | Look up real-time status & receipts for any reference prefix (`EV-TOUR-`, `EV-EVT-`, `EV-SRV-`, `EV-ISS-`, `EV-PAY-`, `EV-INQ-`) using reference code + email. |
| **Legal & Utility Pages** | `/privacy`, `/terms`, `/sitemap`, `*` | Privacy Policy, Terms of Service, complete clickable Sitemap, and custom 404 page. |

### 6 Interactive Village Services (`/services/:slug`)
1. **Utility Bill Payments** (`utility-payments`) — Account lookup for electricity, water, sanitation, and village levy; multiple payment methods; instant receipt (`EV-PAY-...`).
2. **Village ID Application** (`id-application`) — New resident ID, renewal, or replacement request (`EV-SRV-...`, fee `$10`).
3. **Business Registration** (`business-registration`) — Business permit application (`EV-SRV-...`, fee `$35`) that admins can **auto-publish directly into the public Village Directory** upon approval.
4. **Community Hall Booking** (`hall-booking`) — Real-time slot availability (`morning`, `afternoon`, `full_day`) protected by PostgreSQL `pg_advisory_xact_lock` to prevent double-booking conflicts (`409 Conflict`).
5. **Report an Issue** (`report-issue`) — Infrastructure/safety reporting with priority level & location (`EV-ISS-...`).
6. **Tourist Information Request** (`tourist-info`) — Tailored itinerary & guide inquiry form (`EV-SRV-...`).

### Accounts, Portal & Admin Console
- **Authentication (`/login`, `/register`, `/forgot-password`):** Salted `bcryptjs` password hashing, 7-day JWT sessions, role-based access control (`visitor`, `resident`, `admin`), and demo self-service password reset code flow.
- **Resident / Visitor Portal (`/account`):** Manage profile, pay or cancel tour bookings, cancel event RSVPs (automatically releasing seats), view service tickets & official admin replies, utility receipts, and business inquiries.
- **Admin Console (`/admin/*`):** Protected sidebar backoffice featuring KPI dashboard & revenue metrics, CRUD for attractions/events/news (including 1-click Emergency Alert Banner toggle), attendee RSVP viewer, tour booking status management, service ticket & refund manager, business-to-directory auto-publish, moderation queues (directory, reviews/home testimonials, gallery photos), inquiry replies, newsletter subscriber list, user role management, and live village settings.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5.9, Vite 6, React Router DOM 6, Tailwind CSS 3, Framer Motion 11, Lucide Icons |
| **Maps** | Leaflet 1.9 + React-Leaflet 4 (OpenStreetMap tiles, bundled marker asset fix in `src/lib/leafletFix.ts`) |
| **Backend** | 20 modern Netlify Functions (`.mts`, Web `Request`/`Response` API, `esbuild` bundler) |
| **Database** | `@netlify/database` (managed PostgreSQL) with timestamped SQL migrations in `netlify/database/migrations/` |
| **Auth & Security** | `jsonwebtoken` (HS256, 7d expiry), `bcryptjs` (pure JS, cost 10), parameterized `db.sql`, honeypot fields |
| **Testing / Local Dev** | `@netlify/vite-plugin`, `@netlify/database-dev` (embedded Postgres), `scripts/verify-backend.mjs` |

---

## Repository Structure

```text
destination-pro/
├── docs/
│   ├── API.md                  # Complete REST API reference (all 20 functions)
│   ├── ARCHITECTURE.md         # System design, RBAC, concurrency & gap analysis
│   ├── DATABASE.md             # ERD, 14-table schema, seed data & migration rules
│   └── DEPLOYMENT.md           # Local dev, Netlify deploy & troubleshooting guide
├── netlify/
│   ├── database/
│   │   └── migrations/
│   │       ├── 20261227140001_init_schema.sql
│   │       └── 20261227140002_seed_data.sql
│   └── functions/
│       ├── _lib/
│       │   ├── auth.mts        # JWT, bcrypt, RBAC guards, error handler
│       │   └── db.mts          # Module-scope singleton DB client + helpers
│       └── *.mts               # 20 endpoint handlers routed under /api/*
├── public/
│   └── favicon.svg
├── scripts/
│   └── verify-backend.mjs      # Embedded Postgres migration + 13-step API test suite
├── src/
│   ├── components/             # Navbar, Footer, ModalDialog (<dialog>), UI primitives
│   ├── context/                # AuthContext & SettingsContext (live alerts/settings)
│   ├── lib/                    # api.ts (JWT fetch wrapper) & leafletFix.ts
│   ├── pages/                  # Public pages, /services/:slug, /track, /account, legal
│   │   └── admin/              # 10 protected admin pages + AdminLayout
│   ├── App.tsx
│   ├── index.css               # Design tokens, <dialog>, :user-invalid, responsive tables
│   ├── main.tsx
│   └── types.ts                # Shared TypeScript domain interfaces
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── index.html
├── netlify.toml
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## Quick Start (Local Development)

**Prerequisites:** Node.js `20.12.2+` (recommended `22+`) and `npm`.

```bash
# 1. Clone and install dependencies
git clone https://github.com/Christoperrs/destination-pro.git
cd destination-pro
npm install

# 2. Optional: configure local JWT secret (see .env.example)
cp .env.example .env

# 3. Start Vite with local Netlify Functions + embedded DB emulation
npm run dev
```

### Useful Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Starts Vite dev server with `@netlify/vite-plugin` (Functions + local DB). |
| `npm run db:migrate` | Applies pending SQL migrations to the local Netlify dev database. |
| `npm run verify:backend` | Boots embedded PostgreSQL, applies both migrations, bundles all 20 `.mts` functions with `esbuild`, and runs all 13 end-to-end API assertions. |
| `npm run build` | Runs `tsc -b` typechecking and builds the production bundle into `dist/`. |
| `npm run preview` | Previews the built `dist/` bundle locally. |

---

## Demo Accounts & Sample Tracking Codes

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@emeraldvalley.com` | `Admin123!` |
| **Resident** | `visitor@emeraldvalley.com` | `Visitor123!` |

Try these seeded codes on **`/track`** using email `visitor@emeraldvalley.com`:
- `EV-TOUR-2026-DEMO01` — Tour booking for Ancient Temple
- `EV-EVT-2026-DEMO01` — Event RSVP for Annual Harvest Festival
- `EV-SRV-2026-DEMO01` — Community Hall booking (approved & paid)
- `EV-PAY-2026-DEMO01` — Water utility bill receipt (`EV-WTR-1042`)

---

## Deploying to Netlify

1. In [Netlify](https://app.netlify.com/), open your site (or click **Deploy to Netlify** above) and link **`Christoperrs/destination-pro`** (`main` branch).
2. Add a strong random **`JWT_SECRET`** under **Project configuration → Environment variables** (mark as secret; select scopes `Builds`, `Functions`, and `Runtime` — do **not** include `Post processing` for secrets).
3. Trigger a deploy. Netlify automatically:
   - detects `@netlify/database` in `dependencies` and provisions PostgreSQL,
   - applies migrations in `netlify/database/migrations/` before publishing,
   - bundles the 20 functions in `netlify/functions/` with `esbuild`, and
   - publishes `dist/` with SPA fallback (`/* -> /index.html`).

See **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** for full instructions and troubleshooting.

---

## Note on Simulated Flows

Payment checkout (`tour_bookings`, `utility_payments`, `hall_booking`) and forgot-password reset codes are implemented end-to-end against PostgreSQL so every workflow can be tested out of the box without external API keys. For live production billing and transactional email, connect a payment provider (e.g., Midtrans, Xendit, Stripe) and an email service (e.g., Resend, SendGrid) inside `netlify/functions/`.

---

## Documentation Index

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — System architecture, RBAC matrix, atomic transaction flows, gap analysis, and UI/accessibility patterns
- **[docs/DATABASE.md](docs/DATABASE.md)** — ERD, full 14-table schema reference, seed data overview, and migration policy
- **[docs/API.md](docs/API.md)** — Full REST API contract for all 20 Netlify Functions + `curl` examples
- **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** — Local dev, automated verification, Netlify deployment, and troubleshooting
- **[CONTRIBUTING.md](CONTRIBUTING.md)** — Coding conventions, DB migration rules, and PR checklist
- **[CHANGELOG.md](CHANGELOG.md)** — Release history
