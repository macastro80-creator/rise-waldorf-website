<!-- bmad:context -->
<!-- Verified 2026-12-26 against 1fe05c4. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## RWS — RISE Waldorf School (`crwaldorf.org`)

Bilingual (`EN` / `ES`) 5-Chapter Digital Book website and `/admin-hub/` admissions operations system for RISE Waldorf School in Costa Rica. Zero-dependency CommonJS Node.js (`>=20`) serving static-first HTML5/CSS3/vanilla JS templates backed by a local JSON mirror (`src/db/local-store.json`) alongside PostgreSQL 18 SQL migrations (`src/db/migrations/`). Product, architecture, and design specs live in `docs/`; the staff admissions handbook lives in `SOP-NEW-STUDENTS-DIGITAL.md`.

## Policy

- **Living English SOP Maintenance (Mandatory):** Whenever you implement, modify, or refactor any flow touching student inquiries, campus visits, Two-Day Trials, `/visit/`, `/es/visit/`, `/application/`, `/es/application/`, `/visit/feedback/`, `/trial/observation/`, automated emails/reminders, Thursday Faculty Agenda digest, post-2:00 p.m. 1-click alerts, Calendly links, School Calendar `holiday_break`/`field_trip` conflict checks, `/admin-hub/` roles (Amanda, Jaky, Anastasia, Justin), Pre-Trial Checklist, Day-of Visit Checklist, invoice/payment toggles, or enrollment transitions, update `SOP-NEW-STUDENTS-DIGITAL.md` in the same task — keep clear, warm, practical English for staff, update affected steps/roles/routes/emails/status (`Planned` -> `Live`), and append a dated row to the Automated Change Log table.
- Never alter or invent approved school facts, tuition numbers, teacher bios, Amanda's FAQs, or contact/Calendly/sales links in `seeds/` or `src/config/site-config.json` without explicit user approval.
- Keep the repo strictly zero-dependency CommonJS Node with `src/db/local-store.json` (do not install Hono, `postgres`, Sharp, Nodemailer, or Playwright listed in `docs/architecture.md`) until the user explicitly requests live PostgreSQL/SMTP and server environment cutover.
- Keep billing as manual Anastasia/Justin toggles and enrollment paperwork marked as pending in v1; do not add online card checkout or external CRM replacements.
- Preserve legacy and v2 handlers in `scripts/dev-server.js` (`src/db/migrations/001_initial_spine.sql`, `POST /api/visit-enquiry`, `/apply/`, `/parents-hub/`, `/teachers-hub/`) while keeping v2 hubs hidden from public navigation; `scripts/preflight-verify.js` exercises them in CI.
- Never push feature work directly to `main`; branch from `main` using `feat/epic-X-...`, `fix/...`, or `chore/...` and merge via Pull Request only after the GitHub Actions `verify` check (`.github/workflows/ci.yml`) passes.

## Where things are

- HTTP server entry point & local store: `scripts/dev-server.js` (mounts `src/server/routes/` and `src/server/middleware/role-auth.js`; `src/server/index.js` from `docs/architecture.md` does not exist).
- Domain logic: `src/domain/` (`age-grade-calculator.js`, `alert-scheduler.js`, `grades-engine.js`, `hydrator.js`, `letters-engine.js`, `lot-router.js`, `trial-sop-engine.js`).
- Static templates, styles & client scripts: `src/site/` (`EN` at root, `ES` under `src/site/es/`; styles in `src/site/styles/{tokens,base,components}.css`).
- Route map, school config & bilingual seeds: `src/config/routes.json`, `src/config/site-config.json`, `seeds/`.
- Architecture, design & product docs: `docs/` (`architecture.md`, `design-system.md`, `product-overview.md`); live staff SOP: `SOP-NEW-STUDENTS-DIGITAL.md`.

## Running and verifying

- Required runtime: Node.js `>=20.0.0` (`package.json`); CI runs Node `22`.
- Run `npm run validate` after editing any template, route, or config file, and run all three checks locally before opening a Pull Request: `npm run validate`, `npm test`, and `node scripts/preflight-verify.js` (not an npm script, required by CI `verify`).
- When running tests directly with `node --test`, pass `--test-concurrency=1` (or run one file at a time) — parallel test files race on shared `src/db/local-store.json`.
- `npm run dev` defaults to `http://localhost:3000/` (falling back to `4321` only if `3000` is busy).

## Conventions that differ from defaults

- **Design System:** Preserve Warm Literary Organicism tokens in `src/site/styles/tokens.css`, `base.css`, and `components.css` (`Warm Paper #F4EFE4`, `Forest #405747`, `Sage #849477`, `Ochre #C89B58`, `Terracotta #B76F58`, `Dusty Rose #BD9490` strictly non-text decorative borders/banners only; `Cormorant Garamond`, `Inter >= 18px` body copy, `Caveat` short marginalia only).
- Maintain 1:1 `EN` (`/`) and `ES` (`/es/`) parity across every public page with zero mixed-language UI chrome and complete `en` + `es` keys in bilingual `translations_jsonb` payloads.
- Keep `.rws-faq-accordion` and `FAQPage` JSON-LD exclusively on `/faq/` and `/es/faq/` (enforced across all HTML pages by `scripts/validate-blueprints.js`).
- Invalidate `publicCache` (`src/server/routes/public.js`) whenever an `/admin-hub/` mutation changes teachers, grades, calendar events, or tuition so `<50ms` snapshots stay fresh.
- Anchor proactive 1-click admissions alerts to after `14:00` (`14:15` default) `America/Costa_Rica` (UTC-6, no DST) and queue alert side-effect emails with a 60-second `deliver_after` Undo window (`src/domain/alert-scheduler.js`).
- `seeds/aspirational-letters.json` and `src/domain/letters-engine.js` use 14 slots (`0` Welcome, `1..12` Jan–Dec monthly letters, `99` post-visit) — follow the code, not the older "10 letters" count in `docs/architecture.md`.

<!-- /bmad:context -->
