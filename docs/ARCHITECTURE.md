# Architecture Guide — Emerald Valley Village (`destination-pro`)

This document describes the system architecture, authentication and authorization model, transactional integrity guarantees, frontend design patterns, and the gap analysis comparing the rebuilt full-stack portal to the original static `destination-pro.netlify.app` site.

---

## 1. System Architecture

```mermaid
flowchart TD
  subgraph Client["Client (Browser)"]
    UI["React 18 SPA + React Router 6"]
    AuthCtx["AuthContext (JWT in localStorage)"]
    SetCtx["SettingsContext (Live Settings + Alerts)"]
    Map["Leaflet / React-Leaflet Maps"]
  end

  subgraph Netlify["Netlify Platform"]
    CDN["Static CDN (dist/ + /* -> /index.html)"]
    Fn["20 Serverless Functions (netlify/functions/*.mts)"]
    DBLib["Shared _lib/db.mts (Singleton getDatabase())"]
    AuthLib["Shared _lib/auth.mts (JWT / bcryptjs / RBAC)"]
  end

  subgraph Data["Persistence & External"]
    PG[("Netlify Database (PostgreSQL, 14 Tables)")]
    OSM["OpenStreetMap Tile Server"]
  end

  UI --> AuthCtx
  UI --> SetCtx
  UI --> Map
  Map --> OSM
  UI -->|"Initial load"| CDN
  UI -->|"/api/* (JSON + Bearer JWT)"| Fn
  Fn --> AuthLib
  Fn --> DBLib
  DBLib -->|"db.sql / db.pool"| PG
```

### Runtime Highlights
- **Single-page routing without shadowing APIs:** `netlify.toml` defines `[[redirects]]` from `/*` to `/index.html` (`status = 200`) **without** `force = true`, so Netlify Functions registered via `export const config = { path: "/api/..." }` always resolve before the SPA fallback.
- **Module-scope PostgreSQL singleton:** `netlify/functions/_lib/db.mts` calls `getDatabase()` once at module scope and attaches a `db.pool.on("error", ...)` listener so idle connection drops during database scale-to-zero do not crash function containers.
- **Parameterized queries by default:** Standard reads/writes use Waddler tagged templates (`db.sql\`...\``) so every interpolated value is bound as a SQL parameter. Multi-step invariants use dedicated `pg.PoolClient` transactions (`BEGIN` / `COMMIT` / `ROLLBACK` + `client.release()`).
- **Consistent numeric coercion:** PostgreSQL `NUMERIC` and `COUNT(*)` (`bigint`) values arrive as strings; helpers in `_lib/db.mts` normalize them with `toNumber()` and `Number(...)` before arithmetic or JSON serialization.

---

## 2. Authentication, JWT & RBAC

Implemented in [`netlify/functions/_lib/auth.mts`](../netlify/functions/_lib/auth.mts):

- **Password hashing:** `bcryptjs` (pure JS, bundles cleanly with `esbuild`), cost factor `10`.
- **Token format:** HS256 JWT (`jsonwebtoken`) containing `{ id, email, fullName, role }`, expiring in **`7d`**.
- **Secret lookup order:** `Netlify.env.get("JWT_SECRET")` → `process.env.JWT_SECRET` → local-dev SHA-256 fallback (production deployments should always set a strong `JWT_SECRET` environment variable).
- **Password reset:** `POST /api/auth/forgot-password` generates an 8-character uppercase hex token valid for **30 minutes** stored in `users.reset_token` and `users.reset_token_expires_at`. For demonstration without SMTP, the token is returned in the JSON response; in production, send it exclusively via email.
- **Error isolation:** `withErrorHandling()` maps PostgreSQL error codes (`23505` → `409 Conflict`, `23503` → `400 Bad Request`, `22P02` → `400 Bad Request`) and suppresses raw internal stack traces from API responses.

### Role-Based Access Control (RBAC) Matrix

| Capability | Public (Anon) | `visitor` / `resident` | `admin` |
| :--- | :---: | :---: | :---: |
| Browse approved attractions, events, directory, news, gallery, reviews, settings | Yes | Yes | Yes |
| Create tour bookings, event RSVPs, service requests, utility payments, inquiries | Yes | Yes | Yes |
| Submit directory listings, gallery photos, home testimonials (queued as pending) | Yes | Yes | Auto-approved |
| Public lookup via `/api/track?ref=...&email=...` | Yes | Yes | Yes |
| Manage own profile, bookings, RSVPs, tickets, receipts, inquiries (`/api/auth/me`, etc.) | No (`401`) | Own records only | All records |
| CRUD attractions, events, news & toggle emergency alert banner | No (`401`) | No (`403`) | Yes |
| Approve/reject directory listings, reviews, gallery photos, reply to inquiries | No (`401`) | No (`403`) | Yes |
| Approve business registration & auto-publish to directory | No (`401`) | No (`403`) | Yes |
| View `/api/admin/stats`, `/api/newsletter`, `/api/users`, update roles/settings | No (`401`) | No (`403`) | Yes |

---

## 3. Atomic Transactions & Concurrency Flows

### 3.1 Event RSVP Capacity Enforcement (`event-rsvps.mts`)

```mermaid
sequenceDiagram
  actor Guest
  participant Fn as event-rsvps.mts
  participant PG as PostgreSQL

  Guest->>Fn: POST /api/event-rsvps (eventId, ticketsCount)
  Fn->>PG: BEGIN
  Fn->>PG: SELECT * FROM events WHERE id = $1 FOR UPDATE
  alt capacity - registered_count < ticketsCount
    Fn->>PG: ROLLBACK
    Fn-->>Guest: 409 Conflict (Remaining seats message)
  else seats available
    Fn->>PG: INSERT INTO event_rsvps (status='confirmed')
    Fn->>PG: UPDATE events SET registered_count = registered_count + $n
    Fn->>PG: COMMIT
    Fn-->>Guest: 201 Created (rsvpRef EV-EVT-...)
  end
```

Cancelling an RSVP (`PATCH /api/event-rsvps/:id` with `{ action: "cancel" }`) runs inside a transaction with `FOR UPDATE`, sets `status = 'cancelled'`, and decrements `events.registered_count` atomically with `GREATEST(0, ...)`.

### 3.2 Community Hall Double-Booking Prevention (`services.mts`)

```mermaid
sequenceDiagram
  actor Applicant
  participant Fn as services.mts
  participant PG as PostgreSQL

  Applicant->>Fn: POST /api/services (serviceType='hall_booking', date, slot)
  Fn->>PG: BEGIN
  Fn->>PG: SELECT pg_advisory_xact_lock(hashtext('hall:' || date))
  Fn->>PG: SELECT booking_slot FROM service_requests (active hall bookings on date)
  alt full_day overlaps any slot OR same slot taken
    Fn->>PG: ROLLBACK
    Fn-->>Applicant: 409 Conflict (Slot unavailable)
  else no conflict
    Fn->>PG: SELECT value FROM village_settings (hall_rate_<slot>)
    Fn->>PG: INSERT INTO service_requests (ticketRef EV-SRV-...)
    Fn->>PG: COMMIT
    Fn-->>Applicant: 201 Created
  end
```

### 3.3 Other Key Atomic / Automated Flows
- **Tour Booking daily limit (`tour-bookings.mts`):** Locks the target `attractions` row (`FOR UPDATE`), sums active `visitors_count` for `(attraction_id, visit_date)`, rejects with `409 Conflict` if `booked + requested > max_daily_visitors`, calculates `entry_fee * visitors + guide_fee` server-side, and generates `EV-TOUR-...`.
- **Business Registration → Directory Auto-Publish (`services.mts`):** When an admin sets a `business_registration` ticket to `approved` or `completed` with `publishToDirectory: true`, the backend inserts an approved listing directly into `directory_listings` and returns `{ publishedListing }`.
- **Attraction Rating Recalculation (`reviews.mts`):** Posting an attraction review (or moderating/deleting one) recomputes `AVG(rating)` and `COUNT(*)` and updates `attractions.rating_avg` and `attractions.review_count`.

---

## 4. Gap Analysis & Added Process Flows

Comparison between the original static `destination-pro.netlify.app` deployment and the rebuilt full-stack application:

| Original Static Site Gap | Implemented Full-Stack Flow |
| :--- | :--- |
| Detail routes `/tourism/:id`, `/events/:id`, `/directory/:id` fell back to Home | Dedicated detail pages with Leaflet pin maps, schedules/fees, **Tour Booking**, **Event RSVP**, **Visitor Reviews**, and **Direct Business Inquiries**. |
| All 6 `/services/*` links were dead placeholders | Fully interactive forms at `/services/:slug`: Utility Bill Lookup & Payment, Village ID Application, Business Registration, Community Hall Availability & Booking, Report an Issue, and Tourist Info Request. |
| `Recreational` filter tabs returned zero items | Added `River Kayaking Trail`, `Pine Ridge Hiking Loop`, and `Emerald Valley Trail Run` so every filter category is populated. |
| `/gallery`, `/privacy`, `/terms`, `/sitemap` missing | Added Gallery (category filter, native `<dialog>` lightbox, likes, moderated photo submission), Legal pages, clickable Sitemap, and proper 404 page. |
| Footer/News newsletter forms & Hero CTAs non-functional | Wired AJAX newsletter signup (`POST /api/newsletter`) with duplicate reactivation handling, Hero links to `/tourism` & `/services/tourist-info`, and **Share Your Story** modal on Home. |
| No status or receipt tracking | Added unified **`/track`** page supporting all 6 reference prefixes with email verification. |
| No active emergency notifications | Added database-backed **Emergency Alert Banner** above the Navbar toggled from `/admin/news` (`Heavy Rainfall Warning` seeded active). |
| No auth, resident portal, or admin backoffice | Added JWT auth, password reset, `/account` portal (self-service pay/cancel/profile), and 10-section `/admin/*` console with KPI metrics and moderation queues. |

---

## 5. Frontend Architecture & Accessibility Patterns

- **Brand tokens (`tailwind.config.js`):** Preserves Emerald Valley's original palette (`primary-500: #40916c`, `primary-600: #2d6a4f`, `secondary-700: #1a3a5a`, `accent-500: #d97706`) with *Playfair Display* headings and *Poppins* body text.
- **Leaflet icon fix (`src/lib/leafletFix.ts`):** Explicitly binds `marker-icon.png`, `marker-icon-2x.png`, and `marker-shadow.png` via Vite ES imports so markers never 404 in production bundles.
- **Native `<dialog>` modals (`src/components/ModalDialog.tsx`):** Uses `showModal()`, `overscroll-behavior: contain` on both `dialog:modal` and `dialog::backdrop`, `closedby="any"` with a pointer-bounds fallback for click-outside dismissal, and omits redundant `role="dialog"` / `aria-modal` attributes.
- **Accessible forms (`src/index.css`):** Uses `:user-invalid` validation styling (avoiding premature red borders), `<label htmlFor>`, `<fieldset>`/`<legend>` for small exclusive choice groups, `<search>` filter wrappers, `aria-pressed` password visibility toggles, and `visually-hidden` honeypot fields on public submission forms.
- **Responsive tables (`.table-wrapper`):** Uses sticky headers and `@container (width < 640px)` rules to transform admin and portal tables into stacked cards on narrow screens while keeping keyboard scrolling via `tabIndex={0}` and `role="region"`.
