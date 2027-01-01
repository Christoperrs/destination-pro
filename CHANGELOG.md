# Changelog

All notable changes to **Emerald Valley Village (`destination-pro`)** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.1] - 2026-12-29

### Documentation
- Rewrote `README.md` with badges, Deploy-to-Netlify button, Mermaid architecture diagram, feature matrix, repository structure, quick start, and demo credentials.
- Added `docs/ARCHITECTURE.md` covering runtime design, JWT/RBAC matrix, atomic transaction sequence diagrams, complete gap analysis, and accessibility patterns.
- Added `docs/DATABASE.md` with Mermaid ERD, exact 14-table schema reference, reference prefix conventions, seed counts, and migration policy.
- Added `docs/API.md` documenting all 20 Netlify Functions with auth levels, query params, request/response contracts, and `curl` examples.
- Added `docs/DEPLOYMENT.md` covering local development, `verify:backend`, Netlify deployment, preview branch data notice, and troubleshooting.
- Added `CONTRIBUTING.md`, `CHANGELOG.md`, and `.env.example`.

## [1.0.0] - 2026-12-27

### Added
- Rebuilt static `destination-pro.netlify.app` into a full-stack portal using React 18, TypeScript, Vite 6, Tailwind CSS, Leaflet, **20 Netlify Functions (`.mts`)**, and **Netlify Database (`@netlify/database` PostgreSQL)**.
- Created 14-table PostgreSQL schema (`20261227140001_init_schema.sql`) and idempotent seed migration (`20261227140002_seed_data.sql`) preserving all original Emerald Valley content plus recreational attractions/events and demo records.
- Added detail pages & workflows for `/tourism/:id` (tour booking + reviews), `/events/:id` (transactional RSVP with seat locks), and `/directory/:id` (direct inquiries).
- Implemented all 6 interactive village services at `/services/:slug`: Utility Bill Payments, Village ID Application, Business Registration (with admin auto-publish to Directory), Community Hall Booking (advisory-lock conflict prevention), Report an Issue, and Tourist Info Request.
- Added unified public tracker (`/track`), live Emergency Alert Banner, Community Photo Gallery (`/gallery` with native `<dialog>` lightbox, likes, and moderation), AJAX newsletter subscriptions, and legal/sitemap/404 pages.
- Added JWT authentication (`/login`, `/register`, `/forgot-password`), Resident/Visitor Account Portal (`/account`), and 10-section Admin Console (`/admin/*`).
- Added automated embedded PostgreSQL & API integration suite (`scripts/verify-backend.mjs`) passing 13/13 checks.
- Fixed Leaflet default marker icons for Vite production builds (`src/lib/leafletFix.ts`) and added idle `db.pool` error handling in `netlify/functions/_lib/db.mts`.
