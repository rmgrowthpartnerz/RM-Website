# RM Growth Partners — Website + Private CRM

Public marketing website for **RM Growth Partners** (an audit-led growth partner for home and local
service businesses) and, in later phases, a private CRM at `/portal`.

> Specification: _RM Growth Partners Complete Website and CRM Blueprint v2_ (51 pages). It is kept
> outside this repository because it is an internal document. See `docs/` for plan, blockers and QA.

## Stack

- **Astro 7** + TypeScript (strictest) — public pages are prerendered static HTML with minimal JS.
- **Tailwind CSS 4** with brand tokens in `src/styles/tokens.css`; self-hosted Inter.
- **React** islands for interactive CRM screens (later phases).
- **Vercel** via `@astrojs/vercel` (`/portal` and `/api` will be on-demand functions).
- **Supabase** Postgres/Auth/Storage (Phase 3+; local stack for development).

## Commands

| Command                                   | What it does                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                             | Local dev server at http://localhost:4321                                 |
| `npm run build`                           | Production build (`dist/` and `.vercel/output/`)                          |
| `npm run format:check` / `npm run format` | Prettier                                                                  |
| `npm run lint`                            | ESLint (zero warnings allowed)                                            |
| `npm run typecheck`                       | `astro check`                                                             |
| `npm test`                                | Vitest unit tests                                                         |
| `npm run test:e2e`                        | Playwright + axe against the production build (run `npm run build` first) |
| `npm run verify`                          | Everything above except e2e                                               |

Cross-browser run: `ALL_BROWSERS=1 npx playwright test` (after `npx playwright install`).
Against a deployed preview: `E2E_BASE_URL=https://<preview-url> npx playwright test`.

## Git and deployment workflow

- `main` = production. Never push unfinished work to `main`.
- Work on `feat/*`, `fix/*`, `test/*` branches → pull request → CI (`.github/workflows/ci.yml`) →
  Vercel preview review → owner-approved merge.
- Before each push: `npm run verify && npm run build && npx playwright test`.
- Repository: `rmgrowthpartnerz/RM-Website`. The previous static site lives in the old repository
  (`rafaygrowthco-creator/rmgrowthpartners`, tag `legacy-static-site`) and is not part of this one.
- Vercel: project `rm_website`, team "RMGrowthPartners" (Hobby — see B-03), root directory `/`,
  production branch `main`, framework preset Astro, Node 24.x, build settings from `vercel.json`.
  Every push to `main` deploys to production; other branches get protected preview deployments.
  No environment variables are set yet.

## Environment variables

See `.env.example` for names and meaning. Real values live only in a local, git-ignored `.env` or in
Vercel project settings. `SUPABASE_SERVICE_ROLE_KEY` and `WEB3FORMS_ACCESS_KEY` are server-only.
Preview deployments must use a separate (non-production) Supabase project.

## Never commit

`.env*` (except `.env.example`), keys, PDFs, spreadsheets, evidence screenshots, backups, or any
prospect/customer personal data. `.gitignore` enforces these patterns.

## Docs

- `docs/IMPLEMENTATION_PLAN.md` — phases and current status
- `docs/BLOCKERS_AND_DECISIONS.md` — owner decisions and access blockers
- `docs/ISSUE_REGISTER.md` — defects found, root cause, fix and retest
