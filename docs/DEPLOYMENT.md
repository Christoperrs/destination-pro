# Deployment & Local Verification Guide — `destination-pro`

This guide covers local development, automated end-to-end verification against embedded PostgreSQL, production deployment on **Netlify**, and common troubleshooting steps.

---

## 1. Prerequisites

- **Node.js** `20.12.2+` (tested on `22.x`)
- **npm** `10+`
- **GitHub account** with access to [`Christoperrs/destination-pro`](https://github.com/Christoperrs/destination-pro)
- **Netlify account** on a plan supporting **Netlify Database** (credit-based plans)

---

## 2. Local Development

```bash
git clone https://github.com/Christoperrs/destination-pro.git
cd destination-pro
npm install
cp .env.example .env
```

Edit `.env` to set a random `JWT_SECRET` (optional locally—if omitted, `auth.mts` uses a local dev fallback). Note that `.env` and `.netlify` are already ignored by `.gitignore`.

### Start the Dev Server
```bash
npm run dev
```
Because `vite.config.ts` includes `@netlify/vite-plugin`, `npm run dev` automatically emulates **Netlify Functions** (`/api/*`) and a local **Netlify Database** instance without requiring the `netlify dev` wrapper.

### Apply Local Migrations
```bash
npm run db:migrate
```
(Runs `netlify database migrations apply` against your **local** dev DB only. Never run `drizzle-kit push` or manual DDL against hosted Netlify databases.)

---

## 3. Automated Backend & Migration Verification

Run the self-contained verification script before pushing changes:

```bash
npm run verify:backend
```

What `scripts/verify-backend.mjs` validates (13 end-to-end checks):
1. Boots an in-memory embedded PostgreSQL server via `@netlify/database-dev`.
2. Applies both SQL migrations in `netlify/database/migrations/` and asserts exact seeded table counts.
3. Bundles all 20 `.mts` Netlify Functions using `esbuild`.
4. Verifies public read APIs (`attractions`, `events`, `directory`, `news?alertsOnly=true`, `gallery`, `reviews`, `settings`).
5. Tests auth: admin login, resident login, new user registration, profile update (`PUT /api/auth/me`), forgot password, reset password, and re-login.
6. Verifies RBAC protection (`401` unauthenticated, `403` non-admin on `/api/admin/stats` and `/api/users`).
7. Tests tour booking creation, online payment transition, and lookup via `/api/track`.
8. Tests event RSVP atomic seat increment, cancellation seat restoration, and `409 Conflict` when exceeding capacity.
9. Tests Community Hall booking `pg_advisory_xact_lock` conflict rejection (`409`) and `checkHallDate` slot flags.
10. Tests utility bill lookup, payment checkout (`EV-PAY-...`), and receipt tracking.
11. Tests business registration approval auto-publishing a new entry to `directory_listings`.
12. Tests newsletter idempotency and gallery photo moderation + public like counter.
13. Tests `/api/admin/stats` aggregation.

### Production Build Check
```bash
npx tsc -p tsconfig.app.json --noEmit && npm run build
```

---

## 4. Production Deployment on Netlify (`destination-pro`)

### Step 1: Connect GitHub Repository
1. Open [Netlify Dashboard → `destination-pro`](https://app.netlify.com/projects/destination-pro).
2. Navigate to **Project configuration → Build & deploy → Continuous deployment → Link repository**.
3. Select **`Christoperrs/destination-pro`** and branch **`main`**.
4. Confirm build settings match [`netlify.toml`](../netlify.toml):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`

### Step 2: Configure `JWT_SECRET`
1. Generate a fresh secret locally:
   ```bash
   node -e 'console.log(require("node:crypto").randomBytes(48).toString("hex"))'
   ```
2. Go to **Project configuration → Environment variables → Add a variable**.
3. Set key `JWT_SECRET` with the generated value:
   - Mark **Contains secret values** (`is_secret: true`).
   - Scopes: select **Builds**, **Functions**, and **Runtime** (do **not** select *Post processing* — Netlify forbids that scope for secret variables).
   - Contexts: **All** (or Production + Deploy Previews).
4. **Trigger a new deploy** — Netlify injects environment variables at build/deploy time, so updated values do not take effect until redeployed.

> **Database provisioning:** No manual Postgres URL configuration is needed. Because `@netlify/database` is in `package.json` `dependencies`, Netlify automatically provisions PostgreSQL, sets `NETLIFY_DB_URL`, and applies all files in `netlify/database/migrations/` before each deploy goes live.

---

## 5. Preview Branches & Security Warning

- Every Pull Request / Deploy Preview automatically gets an isolated **database branch** forked from production.
- **Warning:** Preview branches can contain production data (including user emails and phone numbers), and preview URLs are shareable by link unless Password Protection or Team Login is enabled on non-production deploys.

---

## 6. Troubleshooting

| Symptom | Cause & Fix |
| :--- | :--- |
| **Slow first API call after idle** | Normal **scale-to-zero** behavior for Netlify Database compute. Subsequent queries run at full speed; do not add a keep-alive pinger. |
| **Env var change didn't take effect** | Env vars are frozen per deploy. Trigger a redeploy after adding/updating `JWT_SECRET`. |
| **`has been modified after being applied`** | An already-applied SQL migration was edited. Restore it (`git checkout` or `netlify database migrations pull`) and add a new corrective migration instead. |
| **`added out of order` migration error** | A new migration filename sorts before an applied one. Rename it with a newer timestamp prefix (`netlify database migrations new -d "..."`). |
| **`/api/*` returns HTML `index.html`** | Never add `force = true` to the `/* -> /index.html` redirect in `netlify.toml`, or it will shadow Netlify Functions. |
| **Map markers show broken icons in prod** | Ensure `import "./lib/leafletFix";` remains imported in `src/main.tsx`. |
| **`403` / `422` when setting secret env var via API/CLI on dev plan** | Custom scopes require Pro/Enterprise on some plans, and secret vars reject `post_processing` / `all` scopes. Set `JWT_SECRET` in the Netlify Dashboard UI selecting *Builds*, *Functions*, and *Runtime*. |
