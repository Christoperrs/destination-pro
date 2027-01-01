# Contributing to Emerald Valley Village (`destination-pro`)

Thank you for contributing! Follow these conventions to keep the frontend, Netlify Functions, and PostgreSQL schema reliable and maintainable.

## Development Workflow

1. Create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Install dependencies (`npm install`) and run `npm run dev` (Vite + `@netlify/vite-plugin`).
3. Keep `.env` and `.netlify/` untracked (never commit local database state or secrets).

## Backend & Database Rules

- **Singleton DB client:** Always import `db` from `netlify/functions/_lib/db.mts`. Never call `getDatabase()` inside a request handler.
- **Parameterized SQL:** Always use `db.sql\`...\`` tagged templates or parameterized `client.query($1, [...])`. Never interpolate user input with `sql.raw()` or `sql.unsafe()`.
- **Transactions:** Any check-then-mutate invariant (seat capacity, daily tour limits, hall slot locks) must run on a single `db.pool.connect()` client with `BEGIN` / `COMMIT` / `ROLLBACK` and `client.release()` in `finally`.
- **Migrations:**
  - Place new migrations under `netlify/database/migrations/` using timestamp prefixes (`YYYYMMDDHHMMSS_description.sql`).
  - **Never** edit, rename, or delete a migration that has already been applied.
  - Prefer **expand → migrate → contract** for breaking column renames or drops.
- **Environment variables:** Access runtime variables via `Netlify.env.get()` (with `process.env` fallback). Never put secrets in `VITE_*` variables.

## Frontend Rules

- Use strict TypeScript types shared in `src/types.ts`.
- Keep modal dialogs built with `src/components/ModalDialog.tsx` (native `<dialog>`).
- Use `.table-wrapper` + `.responsive-table` for tabular data so views collapse into stacked cards on narrow screens.
- Use `<label htmlFor>`, `<fieldset>`/`<legend>`, and `:user-invalid` styles rather than raw `:invalid`.

## Pre-PR Verification Checklist

- [ ] `npx tsc -p tsconfig.app.json --noEmit` exits `0`
- [ ] `npm run build` exits `0`
- [ ] `npm run verify:backend` passes all 13 checks
- [ ] Any new endpoint or schema change is updated in `docs/API.md` and `docs/DATABASE.md`
- [ ] No secrets, `.env` files, or `.netlify/` artifacts are staged in `git status`
