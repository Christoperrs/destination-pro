# REST API Reference — Emerald Valley Village (`destination-pro`)

All backend endpoints are implemented as modern **Netlify Functions** (`.mts`) under `netlify/functions/` and routed directly under `/api/*`.

- **Base URL (Production):** `https://destination-pro.netlify.app/api`
- **Base URL (Local Vite + Netlify plugin):** `http://localhost:5173/api`
- **Content-Type:** `application/json`
- **Authentication Header:** `Authorization: Bearer <jwt_token>` (for protected endpoints)

---

## Error Responses & Status Codes

Errors return `{ "error": "<human-readable message>" }`.

| Status | Meaning |
| :--- | :--- |
| `200 OK` | Request succeeded |
| `201 Created` | Resource created |
| `400 Bad Request` | Missing/invalid input, invalid ID, or foreign-key violation |
| `401 Unauthorized` | Missing, invalid, or expired JWT token |
| `403 Forbidden` | Authenticated user lacks required role (e.g., `admin`) or ownership |
| `404 Not Found` | Resource or tracking reference not found |
| `405 Method Not Allowed` | Unsupported HTTP verb |
| `409 Conflict` | Duplicate unique value, event over-capacity, tour daily limit exceeded, or Community Hall slot conflict |
| `500 Internal Server Error` | Unexpected server error |

---

## 1. Authentication (`auth-*.mts`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `visitor` or `resident` account. Returns `{ token, user }` (`201`). |
| `POST` | `/api/auth/login` | Public | Authenticate with `{ email, password }`. Returns `{ token, user }` (`200`). |
| `GET` | `/api/auth/me` | Auth | Fetch current authenticated user profile. |
| `PUT` | `/api/auth/me` | Auth | Update own `{ fullName, phone, address }`. |
| `POST` | `/api/auth/forgot-password` | Public | Generate a 30-minute reset code for `{ email }`. |
| `POST` | `/api/auth/reset-password` | Public | Reset password using `{ email, token, newPassword }`. |

> **Demo note:** `POST /api/auth/forgot-password` returns `resetToken` in the JSON payload so the flow can be tested without SMTP.

---

## 2. Attractions & Tour Bookings (`attractions.mts`, `tour-bookings.mts`)

| Method | Path | Auth | Query / Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/attractions` | Public | `?category=&search=&featured=true&all=true` | List active attractions (`all=true` shows inactive for admins). |
| `GET` | `/api/attractions/:id` | Public | ID or `slug` | Get attraction details plus approved reviews. |
| `POST` | `/api/attractions` | Admin | Attraction fields | Create attraction (`201`). |
| `PUT` | `/api/attractions/:id` | Admin | Attraction fields | Update attraction. |
| `DELETE` | `/api/attractions/:id` | Admin | — | Delete attraction (restricted if bookings exist). |
| `GET` | `/api/tour-bookings` | Auth | — | List own bookings (`admin`: all bookings). |
| `GET` | `/api/tour-bookings/:id` | Owner/Admin | — | Get single booking. |
| `POST` | `/api/tour-bookings` | Public/Auth | `{ attractionId, visitorName, visitorEmail, visitorPhone?, visitDate, timeSlot, visitorsCount, includeGuide?, specialNotes?, payNow?, paymentMethod? }` | Atomic daily capacity check (`409` if full), server-side fee calculation, generates `EV-TOUR-...` (`201`). |
| `PATCH` | `/api/tour-bookings/:id` | Owner/Admin | `{ action: "pay", paymentMethod }` or `{ action: "cancel" }` or Admin `{ status, paymentStatus, adminNotes }` | Pay, cancel (auto-refunds paid bookings), or update status. |

---

## 3. Events & RSVPs (`events.mts`, `event-rsvps.mts`)

| Method | Path | Auth | Query / Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | `?category=&search=&all=true` | List active events ordered by featured & date. |
| `GET` | `/api/events/:id` | Public | ID or `slug` | Get single event details. |
| `POST` | `/api/events` | Admin | Event fields | Create event (`201`). |
| `PUT` | `/api/events/:id` | Admin | Event fields | Update event. |
| `DELETE` | `/api/events/:id` | Admin | — | Delete event (cascades RSVPs). |
| `GET` | `/api/event-rsvps` | Auth | `?eventId=` (admin) | List own RSVPs (`admin`: all or filtered by `eventId`). |
| `POST` | `/api/event-rsvps` | Public/Auth | `{ eventId, attendeeName, attendeeEmail, attendeePhone?, ticketsCount, notes? }` | Atomic `FOR UPDATE` capacity check + increment `registered_count`; returns `EV-EVT-...` (`201`) or `409`. |
| `PATCH` | `/api/event-rsvps/:id` | Owner/Admin | `{ action: "cancel" }` or Admin `{ status }` | Cancelling atomically releases reserved seats; reactivating checks capacity. |

---

## 4. Village Directory & Inquiries (`directory.mts`, `directory-inquiries.mts`)

| Method | Path | Auth | Query / Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/directory` | Public | `?category=&search=&all=true&status=` | List approved listings (`all=true` for admin moderation queue). |
| `GET` | `/api/directory/:id` | Public | ID or `slug` | View listing details (pending visible to owner/admin). |
| `POST` | `/api/directory` | Public/Auth | Listing fields (`products` array or comma string) | Public/resident submissions enter `'pending'` moderation; admin creations publish immediately (`'approved'`). |
| `PUT` | `/api/directory/:id` | Admin | Partial/full listing fields + `approvalStatus` | Update, approve, or reject a listing. |
| `DELETE` | `/api/directory/:id` | Admin | — | Delete listing. |
| `GET` | `/api/directory-inquiries` | Auth | — | List own sent inquiries (`admin`: all inquiries). |
| `POST` | `/api/directory-inquiries` | Public/Auth | `{ listingId, senderName, senderEmail, senderPhone?, subject, message, preferredDate?, website? }` | Send inquiry (includes honeypot field `website`); generates `EV-INQ-...` (`201`). |
| `PATCH` | `/api/directory-inquiries/:id` | Admin | `{ status, adminReply }` | Reply to or close an inquiry. |

---

## 5. Village Services & Utility Payments (`services.mts`, `utility-payments.mts`)

| Method | Path | Auth | Query / Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/services` | Public (`checkHallDate`) / Auth | `?checkHallDate=YYYY-MM-DD` or `?type=&status=` | Check real-time Community Hall slot availability **or** list own/all service tickets. |
| `GET` | `/api/services/:id` | Owner/Admin | — | Get single service request ticket. |
| `POST` | `/api/services` | Public/Auth | `{ serviceType, applicantName, applicantEmail, applicantPhone?, subject, details?, bookingDate?, bookingSlot?, priority?, payNow?, website? }` | Submit any of 5 services (`id_application`, `business_registration`, `hall_booking`, `report_issue`, `tourist_info`). Uses `pg_advisory_xact_lock` on `hall_booking` (`409` on conflict). Prefix `EV-ISS-` for issues, `EV-SRV-` otherwise. |
| `PATCH` | `/api/services/:id` | Owner/Admin | `{ action: "cancel" }` or Admin `{ status, priority, paymentStatus, adminNotes, publishToDirectory? }` | Cancel ticket or update status. Setting `publishToDirectory: true` on approved `business_registration` auto-creates an approved `directory_listings` row. |
| `GET` | `/api/utility-payments` | Public (lookup) / Auth | `?lookupAccount=&utilityType=&billingPeriod=` | Look up estimated bill + `alreadyPaid` status **or** list own/all receipts. |
| `POST` | `/api/utility-payments` | Public/Auth | `{ accountNumber, payerName, payerEmail, payerPhone?, utilityType, billingPeriod, amount?, paymentMethod }` | Process utility payment & issue `EV-PAY-...` receipt (`201`). |
| `PATCH` | `/api/utility-payments/:id` | Admin | `{ status }` | Update payment status (e.g., `refunded`). |

---

## 6. Unified Tracker (`track.mts`)

| Method | Path | Auth | Query | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/track` | Public | `?ref=<CODE>&email=<EMAIL>` | Unified lookup supporting `EV-TOUR-`, `EV-EVT-`, `EV-SRV-`, `EV-ISS-`, `EV-PAY-`, and `EV-INQ-`. Email must match the record owner. |

---

## 7. News, Reviews, Gallery & Newsletter

| Method | Path | Auth | Query / Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/news` | Public | `?category=&search=&alertsOnly=true&all=true` | List published articles or active emergency alerts. |
| `GET` | `/api/news/:id` | Public | ID or `slug` | Get single article. |
| `POST` / `PUT` / `DELETE` | `/api/news`, `/api/news/:id` | Admin | Article fields + `isActiveAlert` | Manage news articles and toggle site-wide alert banner. |
| `GET` | `/api/reviews` | Public | `?featured=true&attractionId=&all=true` | List approved reviews / featured home testimonials. |
| `POST` | `/api/reviews` | Public/Auth | `{ attractionId?, authorName, authorLocation?, rating, comment, website? }` | Attraction reviews publish immediately & recalculate `rating_avg`; general stories queue for moderation. |
| `PATCH` / `DELETE` | `/api/reviews/:id` | Admin | `{ isApproved?, isFeaturedTestimonial? }` | Moderate/feature review and recalculate attraction rating. |
| `GET` | `/api/gallery` | Public | `?category=&all=true` | List approved photos (`all=true` for admin moderation). |
| `POST` | `/api/gallery` | Public/Auth | `{ title, caption?, imageUrl, category, photographerName, photographerEmail?, website? }` | Submit photo (`isApproved: false` unless admin). |
| `PATCH` | `/api/gallery/:id` | Public (`like`) / Admin | `{ action: "like" }` or `{ isApproved }` | Increment likes publicly or approve photo as admin. |
| `DELETE` | `/api/gallery/:id` | Admin | — | Delete photo. |
| `GET` | `/api/newsletter` | Admin | — | List all newsletter subscribers. |
| `POST` | `/api/newsletter` | Public | `{ email, name? }` | Subscribe (idempotent; reactivates unsubscribed emails). |
| `DELETE` | `/api/newsletter` | Public | `?email=` or JSON `{ email }` | Mark subscriber as `unsubscribed`. |

---

## 8. Settings, Admin Stats & Users (`settings.mts`, `admin-stats.mts`, `users.mts`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/settings` | Public | Returns `{ settings: { [key]: value } }`. |
| `PUT` | `/api/settings` | Admin | Upserts `{ settings: { ... } }` inside a transaction. |
| `GET` | `/api/admin/stats` | Admin | Returns KPI counts, revenue breakdowns (`tourRevenue`, `eventRevenue`, `utilityRevenue`, `hallRevenue`, `totalRevenue`), and latest 6 bookings/services/payments. |
| `GET` | `/api/users` | Admin | Lists all user accounts (never returns `password_hash` or `reset_token`). |
| `PATCH` | `/api/users/:id` | Admin | Updates `{ role, isActive }` (prevents self-deactivation). |

---

## Quick `curl` Examples

```bash
BASE="https://destination-pro.netlify.app"

# 1. Check Community Hall availability for a date
curl -s "$BASE/api/services?checkHallDate=2027-03-10" | jq .

# 2. Track a seeded tour booking
curl -s "$BASE/api/track?ref=EV-TOUR-2026-DEMO01&email=visitor@emeraldvalley.com" | jq .

# 3. Sign in and fetch admin KPI stats
TOKEN=$(curl -s -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@emeraldvalley.com","password":"Admin123!"}' | jq -r .token)

curl -s "$BASE/api/admin/stats" \
  -H "Authorization: Bearer $TOKEN" | jq .stats.totalRevenue
```
