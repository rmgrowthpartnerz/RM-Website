# Implementation Plan and Status

Source of truth: `RM_Growth_Partners_Complete_Website_and_CRM_Blueprint_v2.pdf` (51 pages; kept
**outside** this repository because it is an internal document) and the owner's master brief.

Status keys: **Done** (built and verified by tests) · **In progress** · **Blocked** (needs an owner
decision or account access) · **Not started**.

## Phase 0 — Repository and infrastructure audit — Done (5 Dec 2026)

Findings:

| Area           | Finding                                                                                                                                                                                                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project folder | `/Users/apple/Desktop/RM Growth Partners` held only the PDF. The repo is cloned into `rmgrowthpartners/`; the PDF stays outside it.                                                                                                                                                                                                                           |
| GitHub         | `rafaygrowthco-creator/rmgrowthpartners` — **public**, default branch `main`, no branch protection, no CI, no deployment statuses recorded. The active `gh` CLI login on this machine is a _different_ account (`Unknown3130`).                                                                                                                               |
| Existing code  | Hand-written static HTML site (dark/gold "Profit Is A System" theme) plus one Vercel function (`api/autoresponse.js`, Resend). It does not follow the approved bright navy/cobalt design. Preserved untouched on `main` and tagged `legacy-static-site`.                                                                                                      |
| Live site      | `rmgrowthpartners.vercel.app` serves the legacy static site. `rmgrowthpartners.com` does **not** resolve in DNS (no apex record found).                                                                                                                                                                                                                       |
| Vercel         | The Vercel CLI on this machine is logged in to a different account (team "My") that does not contain this project. The Vercel MCP connector is not authorised. Project settings, plan and env vars could **not** be inspected.                                                                                                                                |
| Supabase       | The connected Supabase account belongs to an unrelated business organisation. It was **not** used and must not be used for RM CRM data.                                                                                                                                                                                                                       |
| Workbook       | `~/Downloads/RM_Growth_Partners_Outbound_Operating_System.xlsx` — blank template, as the PDF states: 9 tabs, 12 cities, 30 checks, all dropdowns, gate formula in col AT. Read from a scratch copy only; original untouched. Several _Master Prospect Tracker_ workbooks with real prospect data also exist in `~/Downloads`; none are imported or committed. |
| Local tooling  | Node 24, npm 11, Docker (daemon not running), Postgres client.                                                                                                                                                                                                                                                                                                |

## Phase 1 — Foundation — Done locally, not yet pushed

- Astro 7 + TypeScript (strictest) + Tailwind CSS 4 + React islands; Vercel adapter (static pages,
  on-demand `/portal` and `/api` later).
- Exact brand tokens (`src/styles/tokens.css`), self-hosted Inter, shared header (desktop nav +
  accessible mobile menu), footer, Button primitive, SEO layout, robots, sitemap (portal excluded),
  404, security headers and portal `noindex`/`no-store` headers (`vercel.json`).
- Central route/CTA map (`src/lib/site/config.ts`) matching Blueprint p.19.
- Outreach-gate reference logic with unit tests for every failure case (`src/lib/crm/outreach-gate.ts`).
- ESLint, Prettier, `astro check`, Vitest, Playwright + axe, GitHub Actions CI.

## Phases 2–12

| Phase                   | Scope                                                                           | Status                          | Depends on                                         |
| ----------------------- | ------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------- |
| 2 Public website        | All 13 routes, homepage 7 sections, home-cleaning page, funnel/process diagrams | Not started                     | Licensed photography (B-06), proof sign-off (B-07) |
| 3 Supabase & security   | Schema, migrations, Auth (invite-only), roles, RLS + direct API tests           | Not started — can start locally | RM-owned Supabase project (B-04) for hosted envs   |
| 4 Core CRM              | Organizations, contacts, evidence, competitors, city plan, 30-point checklist   | Not started                     | Phase 3                                            |
| 5 Compliance & outreach | Permission reviews, suppression, DB-computed gate, approvals, manual send log   | Not started                     | Phase 4                                            |
| 6 Tasks & sales         | Tasks, meetings, deals (currency-separated)                                     | Not started                     | Phase 4                                            |
| 7 Website integrations  | Growth Assessment → Supabase → Inbound Inbox; Cal.com embed                     | Not started                     | B-04, B-08, B-09                                   |
| 8 Dashboard & reports   | KPIs, funnel, weekly activity, city scorecard, action queue                     | Not started                     | Phases 4–6                                         |
| 9 Excel migration       | Upload, mapping, dry-run, dedupe, import, rollback, export                      | Not started                     | Phase 4                                            |
| 10 Full QA              | Functional, security, a11y, responsive, cross-browser, performance              | Continuous                      | —                                                  |
| 11 Preview release      | Push branches, verify Vercel previews with synthetic data                       | In progress                     | —                                                  |
| 12 Production release   | Owner-approved only                                                             | Blocked                         | B-03, B-05 and all critical tests                  |
