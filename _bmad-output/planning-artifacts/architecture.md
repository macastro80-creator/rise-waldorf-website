---
name: 'RISE Waldorf School Website & 3-Hub Ecosystem (crwaldorf.org)'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'Static-First Server-Rendered Locked Blueprint & Proactive Event-Driven Hub Architecture'
scope: '5-Chapter Interactive Digital Book, Standalone /faq/, /visit/ Multi-Child Conversion & <60s Lot Routing, 1-Click Proactive Alert Loop, /visit/feedback/, Monthly Aspirational Letters & 3-Hub Ecosystem (/admin-hub/ v1; /parents-hub/ & /teachers-hub/ v2)'
status: final
created: '2026-11-18'
updated: '2026-11-18'
binds:
  - FR-1
  - FR-2
  - FR-3
  - FR-4
  - FR-5
  - FR-6
  - FR-7
  - FR-8
  - FR-9
  - FR-10
  - FR-11
  - FR-12
  - FR-13
  - FR-14
  - FR-15
  - FR-16
  - FR-17
  - FR-18
  - FR-19
  - FR-20
  - FR-20B
  - FR-20C
  - FR-21
  - FR-22
  - FR-23
  - FR-24
  - FR-25
  - SM-1
  - SM-2
  - SM-3
  - SM-4
  - SM-C1
  - SM-C2
  - SM-C3
  - UJ-1
  - UJ-2
  - UJ-3
  - UJ-4
  - UJ-5
sources:
  - '_bmad-output/planning-artifacts/prd.md'
  - '_bmad-output/planning-artifacts/ux-designs/ux-RWS-2026-11-18/DESIGN.md'
  - '_bmad-output/planning-artifacts/ux-designs/ux-RWS-2026-11-18/EXPERIENCE.md'
  - '_bmad-output/planning-artifacts/architecture/architecture-RWS-2026-10-28/ARCHITECTURE-SPINE.md'
companions: []
---

# Architecture Spine — RISE Waldorf School Website & 3-Hub Ecosystem (`crwaldorf.org`)

## Design Paradigm

**Static-First Server-Rendered Locked Blueprint & Proactive Event-Driven Hub Architecture**

Every public page on `crwaldorf.org`—structured as a **5-Chapter Interactive Digital Book** (`/`, `/waldorf-education/`, `/programs/`, `/our-teachers/`, `/rise-community/`, `/admissions-tuition/`) plus standalone `/faq/`, `/visit/`, and `/visit/feedback/`—is authored as a semantic HTML5 + CSS3 (`tokens.css`, `base.css`, `components.css`) + progressive-enhancement vanilla JavaScript document under `src/site/` (`EN` at `/` and `ES` at `/es/`). A thin Node.js + Hono server layer hydrates dynamic entities (active teachers on Chapter 3, public school calendar events on Chapter 4 and `/visit/`, and active grade tuition/trial cost tables on Chapter 5) from PostgreSQL (`local-store.json` mirror in zero-dependency local dev), pre-baking `< 50ms` HTML snapshots on mutation while executing stateful admissions, `< 60s` real-estate lot routing (`sales@risecostarica.com`), post-2:00 p.m. 1-click signed email/banner alerts, monthly aspirational letters, and role-isolated hub sessions (`/admin-hub/` in v1; `/parents-hub/` and `/teachers-hub/` in v2).

```mermaid
flowchart TD
  subgraph Presentation["1. Presentation & Locked Book Templates (src/site, src/components)"]
    Tokens["tokens.css + base.css + components.css\n(Design Tokens, Stacked Mobile Tuition Cards, @media print)"]
    BookHTML["5-Chapter Digital Book + /faq/ + /visit/ + /visit/feedback/\n(Zero-Button Heroes, Chapter Footer Nav, data-slot Markers)"]
    HubHTML["3-Hub Workspaces (/admin-hub/ Left Sidebar, /parents-hub/, /teachers-hub/)\n+ Top-Pinned 1-Click Pending Alerts Banner"]
  end

  subgraph Edge["2. HTTP Routing, Locale & Role Guard Boundary (src/server)"]
    Router["Bilingual Route & hreflang Resolver\n(page_key + locale: / and /es/)"]
    AuthGuard["Role-Isolated Hub Session & Signed Action Token Guard\n(admin, parent, teacher HMAC Cookies + noindex / no-store)"]
    SnapshotCache["Pre-Baked Public HTML Snapshot Cache\n(<50ms Delivery, Auto-Invalidated on Admin Save)"]
  end

  subgraph Domain["3. Domain Engines & Proactive Educator Automation (src/domain)"]
    AdmissionsSvc["Multi-Child Visit Intake & Age/Grade Calculator\n(Cutoff Date Comparison, Waitlist Tagging, Birth-Date Filter)"]
    LotRouter["Real-Estate Lot Lead Dispatcher\n(<60s Async Dispatch to sales@risecostarica.com)"]
    AlertEngine["Post-2:00 p.m. 1-Click Alert & Feedback Engine\n(Visit Confirm, 4-Option Trial Outcome, /visit/feedback/ Token)"]
    LettersEngine["Monthly Rhythm / 10 Aspirational Letters & Broadcast Engine\n(Immediate Carta 1, Feb-Dec Cadence, 1-Click Unsubscribe)"]
    ContentEngine["Dynamic Grade Builder, Teacher Account+Bio, Calendar & Tuition Engine"]
  end

  subgraph Data["4. Persistence & Seed Substrate (src/db, seeds/)"]
    Postgres[("School PostgreSQL 18\n(Isolated rws_prod & rws_staging + local-store.json Dev Mirror)")]
    SeedJSON["Bilingual EN/ES Seeds\n(10 Official FAQs, Teachers, Letters, Calendar, Tuition)"]
  end

  Tokens --> BookHTML
  Tokens --> HubHTML
  Router --> SnapshotCache
  Router --> AuthGuard
  SnapshotCache --> BookHTML
  AuthGuard --> HubHTML
  Router --> AdmissionsSvc
  Router --> AlertEngine
  AuthGuard --> ContentEngine
  AuthGuard --> LettersEngine
  AdmissionsSvc --> LotRouter
  AdmissionsSvc --> LettersEngine
  AdmissionsSvc --> Postgres
  AlertEngine --> Postgres
  AlertEngine --> LotRouter
  LettersEngine --> Postgres
  ContentEngine --> Postgres
  ContentEngine --> SnapshotCache
  SeedJSON --> Postgres
```

## Invariants & Rules

### AD-1 — Dual-Mode Locked-Template Contract & 5-Chapter Digital Book Structural Guardrails [ADOPTED]

- **Binds:** `FR-1`, `FR-2`, `FR-3`, `FR-5`, `FR-6`, `FR-7`, `FR-8`, `FR-9`, `FR-10`, `FR-11`, `FR-24`, `SM-C1`
- **Prevents:** Visual drift between static HTML5 browser previews (`src/site/`) and hydrated production pages, accidental CTA buttons or outbound links inside `.rws-scenic-hero` on Cover or Chapters 1–5 (`SM-C1`), or FAQ accordions embedded inside storytelling chapters instead of standalone `/faq/`.
- **Rule:**
  1. `src/site/` contains standalone HTML5 templates for Cover (`/`), Chapter 1 (`/waldorf-education/`), Chapter 2 (`/programs/`), Chapter 3 (`/our-teachers/`), Chapter 4 (`/rise-community/`), Chapter 5 (`/admissions-tuition/`), standalone `/faq/`, `/visit/`, `/application/` (native Two-Day Trial registration replacing external form & Google Sheet tabs), `/visit/feedback/`, `/trial/observation/` (native tokenized Teacher Observation Form), `/hub-gate/`, `/parents-hub/`, `/teachers-hub/` (each with 1:1 `/es/*` counterparts), plus the single canonical `/admin-hub/` workspace, all using root-relative assets (`/styles/tokens.css`, `/styles/base.css`, `/styles/components.css`, `/scripts/main.js`, `/scripts/forms.js`).
  2. Automated pre-publish validation (`scripts/validate-blueprints.js`) and server hydration enforce three hard structural invariants:
     - **Zero-Button Hero Invariant (`FR-2`, `SM-C1`):** `.rws-scenic-hero` on Cover (`/`) and Chapters 1–5 contains `0` `<a>` or `<button>` elements exiting to other routes.
     - **Standalone FAQ Invariant (`FR-5`, `FR-11`):** `.rws-faq-accordion` and `FAQPage` JSON-LD exist exclusively on `/faq/` and `/es/faq/`, never inside Cover or Chapters 1–5.
     - **Sequential Chapter Footer Invariant (`FR-3`):** Cover and Chapters 1–5 terminate with `.rws-chapter-footer-nav` linking sequentially (`/` → `/waldorf-education/` → `/programs/` → `/our-teachers/` → `/rise-community/` → `/admissions-tuition/` → `/visit/`) plus secondary links to `/visit/` and `/faq/`.
  3. Dynamic collections on Chapter 3 (`data-slot-list="teacher_profiles"`), Chapter 4 and `/visit/` (`data-slot-list="public_calendar_events"`), and Chapter 5 (`data-slot-list="tuition_schedules"`) clone inline `<template data-slot-item>` nodes and strip any editor-supplied `style="..."` or `<script>` tags. `src/server/` is the single canonical router booted by `scripts/dev-server.js` (backed by a dual-adapter repository reading/writing PostgreSQL in prod/staging or `src/db/local-store.json` in zero-dependency local dev). Any mutation in `/admin-hub/` Sections 2, 3, 5, or 6 immediately invalidates and re-bakes `SnapshotCache` so public `GET` requests serve in `< 50ms` (`LCP <= 2.5s`).

### AD-2 — Single Design Token & Accessibility Floor Source of Truth (`tokens.css` & `DESIGN.md`) [ADOPTED]

- **Binds:** `FR-1`, `FR-2`, `FR-5`, `FR-10`, `FR-22`, `FR-24`
- **Prevents:** Per-page CSS overrides, horizontal overflow on mobile tuition cost tables at `360px`/`390px` or `200%` zoom, inaccessible text contrast with Dusty Rose (`#BD9490`), or navigation chrome leaking onto printed weekly menus/schedules in `/parents-hub/`.
- **Rule:**
  1. All colors (`--color-warm-paper: #F4EFE4`, `--color-forest: #405747`, `--color-sage: #849477`, `--color-ochre: #C89B58`, `--color-terracotta: #B76F58`, `--color-muted-blue: #A7C0BE`, `--color-dusty-rose: #BD9490`), typography (`Cormorant Garamond`, `Inter` at `>= 18px` body copy, `Caveat` for marginalia), focus rings (`3px solid`), and touch targets (`min-width: 48px; min-height: 48px`) live exclusively in `src/site/styles/tokens.css` and `src/site/styles/components.css` (mirroring `DESIGN.md` 1:1). `--color-dusty-rose` (`#BD9490`) is restricted strictly to non-text decorative borders and the closing Chapter Footer Navigation watercolor banner.
  2. On viewports `< 768px` (`360px` and `390px`), `.rws-tuition-card-table` on `/admissions-tuition/` collapses from a multi-column table into stacked per-grade cards with explicit key-value labels (`Anual`, `Semestral`, `Costo de Materiales`, plus the `Costo del Trial` callout banner), guaranteeing `0px` involuntary horizontal scroll across `360px`, `390px`, `768px`, and `1440px` viewports and at `200%` browser zoom (`FR-10`, `FR-24`).
  3. `src/site/styles/base.css` defines a dedicated `@media print` rule set for `/parents-hub/` that hides `.rws-hub-sidebar`, `.rws-hub-lockbar`, grade tabs, and action buttons so the weekly menu and class schedule print on a single high-contrast sheet (`FR-22`).

### AD-3 — One-Language-Per-Page (`page_key` + `locale`) Routing & End-to-End Family Locale Lock [ADOPTED]

- **Binds:** `FR-4`, `FR-11`, `FR-12`, `FR-14`, `FR-19`, `FR-20`, `FR-20B`, `FR-20C`, `FR-22`, `FR-23`
- **Prevents:** Mixing English and Spanish UI chrome or dynamic content in the same view, sending English aspirational letters to a family that registered in Spanish, or publishing a teacher bio, calendar event, or tuition note in one language while leaving the other blank.
- **Rule:**
  1. Every route maps to a canonical `(page_key, locale)` tuple in `src/config/routes.json`. English (`en`) resolves at root paths (`/`, `/waldorf-education/`, `/programs/`, `/our-teachers/`, `/rise-community/`, `/admissions-tuition/`, `/faq/`, `/visit/`, `/application/`, `/visit/feedback/`, `/trial/observation/`, `/parents-hub/`, `/teachers-hub/`) and Spanish (`es`) resolves under `/es/` (`/es/`, `/es/waldorf-education/`, `/es/faq/`, `/es/visit/`, `/es/application/`, `/es/visit/feedback/`, `/es/trial/observation/`, `/es/parents-hub/`, `/es/teachers-hub/`). Every rendered page sets `<html lang="en|es">`, emits bidirectional `hreflang="en|es|x-default"` links, and wires the header language toggle to the exact paired route for the active `page_key`.
  2. The `locale` (`en` or `es`) on which a family submits `/visit/` (`POST /api/visit`) is persisted as `families.preferred_locale` and governs 100% of automated communications for that family: immediate Welcome Letter (Carta 1), the monthly sequence of up to 10 Aspirational / Monthly Rhythm of the Year Letters, the automatic Post-Visit email, and the `/visit/feedback/` link.
  3. All bilingual entities managed in `/admin-hub/` (`teacher_profiles`, `school_grades`, `aspirational_letters`, `school_calendar_events`, `tuition_schedules`, `hub_resources`) enforce a PostgreSQL `CHECK (translations_jsonb ? 'en' AND translations_jsonb ? 'es')` constraint, server-side non-empty validation on active/published rows, and identical canonical English inner keys inside both `en` and `es` objects matching template `data-slot-field` attributes 1:1:
     - `teacher_profiles`: `role_title`, `training`, `origin`, `inspiration`, `quote`, `photo_alt`
     - `school_grades`: `name`, `age_label`, `description`
     - `school_calendar_events`: `title`, `description`, `location_label`
     - `tuition_schedules`: `schedule_label`, `materials_description`, `trial_description`, `notes`
     - `aspirational_letters`: `subject`, `preview_text`, `body_markdown`

### AD-4 — Multi-Child Family Intake, Automatic Age/Grade Calculation & `< 60s` Lot Lead Routing Pipeline [ADOPTED]

- **Binds:** `FR-12`, `FR-13`, `FR-14`, `FR-16`, `FR-18`, `SM-1`, `SM-2`, `SM-3`
- **Prevents:** Flattening multiple children into a free-text field that cannot be filtered by birth date when a new grade opens, losing a `community_lots` lead on transient SMTP latency, or failing the `< 60s` SLA to `sales@risecostarica.com`.
- **Rule:**
  1. `POST /api/visit` (Path A exploratory visit / lots) and `POST /api/application` (Path B direct Two-Day Trial registration capturing `allergies_dietary` and `student_background_notes` for teacher/Kitchen review) validate parent fields (`parent_names`, `email`, `whatsapp_phone`), repeatable `children[]` rows (each requiring `child_name` and exact `child_birth_date` ISO `YYYY-MM-DD`, minimum 1 child), `intentions[]` (one or more of `visit_school`, `trial_request`, `community_lots`), and optional `tentative_visit_date` (`YYYY-MM-DD`) and `notes`, enforce frictionless spam protection (empty honeypot + `elapsed_ms >= 2000` + IP rate limit), initialize `families.next_alert_at` to `14:15 America/Costa_Rica` on `tentative_visit_date` (or `created_at + INTERVAL '72 hours'` when omitted), and execute an atomic transaction inserting into `families`, `family_children` (1..N rows), and `admissions_events` (`ON CONFLICT (idempotency_key) DO NOTHING`). Both paths include Amanda's Calendly link (`https://calendly.com/director-crwaldorf/45min`) in the Immediate Welcome Email.
  2. On child insertion—and automatically across all non-archived `family_children` rows whenever Amanda updates `site_config.age_cutoff_date` or modifies `school_grades` in `/admin-hub/` Section 2 (`FR-18`)—the domain calculator computes each child's exact age as of `age_cutoff_date`, assigns `estimated_grade_id` when a matching active row in `school_grades` exists, or sets `is_future_grade_waitlist = true` (`Grado Futuro / Lista de Espera por Edad`). `family_children(birth_date, is_future_grade_waitlist)` is B-tree indexed so birth-date range queries in `/admin-hub/` Section 1 complete in `< 50ms` (guaranteeing `< 10s` end-to-end filtering per `SM-3`).
  3. Immediately upon database commit, the server triggers two priority outbox jobs and returns the warm confirmation response (with a direct link to `www.risecostarica.com`):
     - **Real-Estate Lot Lead Dispatch (`FR-13`, `SM-1`):** When `'community_lots' = ANY(families.intentions)`, dispatches the complete family and child birth-date payload to `sales@risecostarica.com` (and Admissions) with exponential retry on a `< 5s` tick loop, completing in `< 60 seconds` and stamping `families.lot_lead_sent_at`.
     - **Immediate Welcome Letter (`FR-14`):** Sends slot `0` (**Carta 1 / Welcome Letter**) from `aspirational_letters` in `families.preferred_locale` and schedules the next undelivered monthly letter (`slots 1..10`) matching the active/upcoming school-year `calendar_month` in `letter_deliveries` according to the configured monthly cadence (continuing up to 10 monthly letters or until `families.unsubscribed_at IS NOT NULL`).

### AD-5 — Role-Isolated 3-Hub Authentication (`admin`, `parent`, `teacher`) & Unified Account Lifecycle [ADOPTED]

- **Binds:** `FR-15`, `FR-18`, `FR-19`, `FR-21`, `FR-22`, `FR-23`, `SM-C2`
- **Prevents:** Cross-role privilege escalation between `/admin-hub/`, `/parents-hub/`, and `/teachers-hub/`, orphaned `/teachers-hub/` access after a departing teacher is deactivated in `/admin-hub/` Section 3, or cached hub screens surviving `"Lock hub"`.
- **Rule:**
  1. The authentication middleware enforces three strictly isolated roles (`admin` for `/admin-hub/*` and `/api/admin/*` — with dedicated team accounts provisioned for **Amanda Easton**, **Jakelin "Jaky" Jiron Arias**, **Anastasia**, and **Justin** — `parent` for `/(es/)?parents-hub/*`, `teacher` for `/(es/)?teachers-hub/*`) backed by the `hub_users` table (`role IN ('admin', 'parent', 'teacher')`, `email`, `password_hash`, `is_active`, `session_version`). `POST /api/hub-unlock` accepts `hub_scope` (`'admin'|'parent'|'teacher'`), `email`, `password`, and `return_to`, and issues distinct HMAC-SHA256 signed cookies at `Path=/` carrying `user_id`, `hub_scope`, `session_version`, `family_id`, `teacher_profile_id`, `iat`, and `exp`:
     - `rws_admin_session` (`hub_scope: "admin"`, `HttpOnly; Secure; SameSite=Lax; Max-Age=43200`)
     - `rws_parent_session` (`hub_scope: "parent"`, `HttpOnly; Secure; SameSite=Lax; Max-Age=43200`)
     - `rws_teacher_session` (`hub_scope: "teacher"`, `HttpOnly; Secure; SameSite=Lax; Max-Age=43200`)
     Every request verifies the HMAC signature, matches `hub_scope` to the target hub route tree, and verifies `hub_users.is_active = true` and `session_version`; cross-role requests return `HTTP 403`.
  2. **Unified Teacher Account + Public Profile Lifecycle (`FR-19`, `UJ-4`):** In `/admin-hub/` Section 3, `teacher_profiles` and the teacher's `hub_users` record (`role = 'teacher'`) are mutated in a single transaction. Setting a teacher to `is_active = false` atomically hides their `Teacher Story Card` from `/our-teachers/` and `/es/our-teachers/` (invalidating `SnapshotCache`) AND sets `hub_users.is_active = false` + increments `session_version`, immediately revoking `/teachers-hub/` access.
  3. **1-Click Parent Account Provisioning (`FR-17`, `FR-18`, `UJ-3`):** When a family transitions to `enrolled` (`Inscrito`), `/admin-hub/` enables a 1-click action (`POST /api/admin/parents/provision`) that creates or activates the family's `hub_users` record (`role = 'parent'`, linked to `families.id` and their children's `school_grades`) and emails their `/parents-hub/` welcome credentials.
  4. Every HTTP response for `/admin-hub/*`, `/(es/)?parents-hub/*`, `/(es/)?teachers-hub/*`, `/hub-gate/*`, `/visit/feedback/*`, and `/trial/observation/*` emits `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store, no-cache, must-revalidate`. Clicking **Lock hub** (`POST /api/hub-lock`) clears the role cookie (`Max-Age=0; Path=/`), increments `session_version`, and redirects `303 See Other` to `/hub-gate/`.

### AD-6 — Proactive Post-2:00 p.m. 1-Click Alert Engine, Signed Action Tokens & Post-Visit Feedback Loop [ADOPTED]

- **Binds:** `FR-17`, `UJ-3`, `SM-4`
- **Prevents:** Interrupting teachers during the `8:00 a.m. – 2:00 p.m.` school day, requiring educators to log in and fill out multi-field CRM forms, forged status mutations from email links, or continuing to send admissions alerts after a family or the school discards enrollment.
- **Rule:**
  1. The proactive alert scheduler evaluates pending visit confirmations (`families.status IN ('new', 'visit_scheduled')` where `tentative_visit_date <= CURRENT_DATE` or `created_at <= NOW() - INTERVAL '72 hours'`) and post-trial outcomes (`families.status = 'in_trial'` where `trial_end_date <= CURRENT_DATE`) with `admissions_alerts_halted = false`. Outbound alert emails to Director Amanda fire **exclusively after `14:00` (`2:00 p.m.`) `America/Costa_Rica` local time** (default `14:15` batch), while pending alerts appear simultaneously in the top-pinned `Alertas Pendientes` banner of `/admin-hub/`.
  2. Every 1-click option in an alert email or `/admin-hub/` banner is backed by a single-use, HMAC-signed row in `action_tokens` (`token_hash`, `family_id`, `action_category`, `action_value`, `expires_at`, `consumed_at`). Invoking `GET /api/alerts/act?token=<signed_token>` (from Amanda's mobile email client) or `POST /api/admin/alerts/act` executes the database transition idempotently, queues any outbound side-effect emails in the outbox with `deliver_after = NOW() + INTERVAL '60 seconds'`, and renders a mobile confirmation card with a 60-second `[ Deshacer (Undo) ]` grace button (`POST /api/alerts/undo` cancels the queued outbox email, restores `previous_status`, and clears `consumed_at`):
     - **Visit Confirmation (`action_category = 'visit_confirm'`):**
       - `visited` (`[ Sí, ya visitaron ]`): Updates `families.status = 'visited'`, issues a signed `visit_feedback` token, queues the automatic **Post-Visita** email (thanking the family, inviting them to schedule a *Trial*, and linking to `/visit/feedback/?token=<signed_token>`), notifies `sales@risecostarica.com` if `'community_lots' = ANY(intentions)`, and surfaces a 1-click `[ Pasar a Trial ]` single-date picker (`POST /api/alerts/trial-date`) that sets `families.status = 'in_trial'` and `families.trial_end_date` (arming the post-trial alert for `14:15 America/Costa_Rica` on `trial_end_date`).
       - `reschedule` (`[ Aún no / Reprogramaron ]`): Snoozes `families.next_alert_at` by `+3 days`.
       - `no_show` (`[ No asistieron ]`): Dispatches an automatic warm rescheduling email to the family in `families.preferred_locale`.
     - **Post-Trial Outcome (`action_category = 'trial_outcome'`):**
       - `enrolled` (`[ ✅ Se inscribe ]`): Updates `families.status = 'enrolled'`, assigns the family's children to their active `school_grades` in `/admin-hub/` Section 2, and surfaces the 1-click Parent user provisioning button for `/parents-hub/`.
       - `in_conversation` (`[ ⏳ Sigue en conversación ]`): Renders **only a single calendar date picker** (`POST /api/alerts/follow-up-date`) that sets `families.next_alert_at` to the chosen date at `14:15 America/Costa_Rica` (zero mandatory text fields).
       - `discarded_by_family` (`[ 🚫 La familia descartó la escuela ]`) or `discarded_by_school` (`[ 🛑 La escuela descartó el ingreso ]`) (also valid post-visit): Sets `families.status` to the chosen discard state, records `archive_reason`, sets `admissions_alerts_halted = true` (immediately stopping all future admissions reminders), and dispatches a status update to `sales@risecostarica.com` if `'community_lots' = ANY(intentions)`.
  3. `GET /visit/feedback/?token=<signed_token>` and `POST /api/visit-feedback` validate the signed `visit_feedback` token, persist the parents' reflection and *Trial*/lot interest into `visit_feedbacks` linked to `families.id` (rendered inside the family detail drawer in `/admin-hub/` Section 1 and Section 4's Feedback Inbox), atomically append `'community_lots'` to `families.intentions` and trigger `LotRouter` (`< 60s`) if the family newly selects `interested_in_lots = true`, and email the submitted feedback to Amanda & Anastasia (plus `sales@risecostarica.com` when `community_lots` is present).
  4. **Native Two-Day Trial SOP Automation (`FR-16`, `FR-17`, `SOP-NEW-STUDENTS-DIGITAL.md`):** Selecting `trial_start_date` / `trial_end_date` validates against `school_calendar_events` where `event_category IN ('holiday_break', 'field_trip')` to prevent crossovers; approving the visit notifies Anastasia to toggle `[ Invoice Sent ]` while Justin toggles `[ Payment Confirmed ]`; confirming trial dates sends the **Trial Confirmation Email** (CC Anastasia: Calendly link, water bottle, change of clothes, snack & lunch provided, allergies reminder) and notifies Classroom/Subject Teachers and **Kitchen** (with highlighted `allergies_dietary`); every **Thursday** prior to a trial sends the **Faculty Agenda Digest** (flagging unpaid invoices for Jaky); **1 day before** sends the family reminder; **day-of trial** dispatches the signed native **Teacher Observation Form** (`/trial/observation/?token=<signed_token>`, persisted to `teacher_observations`); and **day-after completion** dispatches `/visit/feedback/?token=<signed_token>` (CC Anastasia & Amanda) so Amanda's post-2:00 p.m. 1-click alert displays **both Teacher Observation and Family Feedback**.

### AD-7 — Admin Hub Left-Sidebar Domain Ownership & Dynamic Grade, Monthly Letters, Calendar & Tuition Engines [ADOPTED]

- **Binds:** `FR-8`, `FR-9`, `FR-10`, `FR-14`, `FR-15`, `FR-18`, `FR-19`, `FR-20`, `FR-20B`, `FR-20C`, `FR-23`, `SM-3`, `SM-4`
- **Prevents:** Top-tab navigation sprawl in `/admin-hub/`, hardcoding combined grades (*Grados 1–2*) in code or SQL enums so Amanda cannot split them or open *Grado 7*, or disconnecting the 10 aspirational letters from the school's monthly festival rhythm (*Febrero–Diciembre*).
- **Rule:**
  1. **Left-Sidebar Shell (`FR-15`):** `/admin-hub/` uses a persistent **Left Sidebar** (`260px` fixed on `>= 1024px`, slide-over drawer on `< 1024px`, never top tabs) governing 6 modular v1 sections (`1. Familias y Niños en Proceso de Ingreso`, `2. Familias y Niños en la Escuela por Grados`, `3. Maestros`, `4. Seguimiento y Comunicaciones`, `5. Calendario Escolar`, `6. Costos y Colegiatura`) plus **Section 7** in v2 (`Recursos de Hubs de Padres y Maestros` managing `hub_resources` Google Workspace links while preserving native Google Drive permissions per `FR-23`).
  2. **Dynamic Grade Builder & Brownfield Migration (`school_grades` & `teacher_grade_assignments`, `FR-18`):** `002_five_chapter_and_admin_hub_spine.sql` evolves `001_initial_spine.sql` idempotently (`ALTER TABLE` on `teacher_profiles` and `hub_resources`; migration of `enquiries` into `families` + `family_children`). Grades are database-driven entities (`id`, `slug`, `grade_levels INT[]`, `min_age_years`, `max_age_years`, `translations_jsonb`, `sort_order`, `is_active`). Lead and specialty teachers link to one or multiple grades via `teacher_grade_assignments` (`teacher_profile_id`, `grade_id`, `is_lead`). Combining two grades (e.g., `[1]` + `[2]` → `[1, 2]` *Grados 1–2*), splitting a combined group (`[1, 2]` → `[1]` and `[2]`), or opening a new grade (e.g., `[7]` *Grado 7*) executes a transactional re-mapping of `family_children.assigned_grade_id`, `teacher_grade_assignments`, and `tuition_schedules` without code changes.
  3. **Monthly Rhythm / 10 Aspirational Letters & Segment Broadcast Engine (`aspirational_letters` & `letter_deliveries`, `FR-14`, `FR-20`, `UJ-2`, `UJ-4`):** `aspirational_letters` stores slot `0` (**Carta 1 / Welcome Letter**, triggered immediately on `/visit/`) plus slots `1..10` mapped to the school-year calendar months (*Febrero* through *Noviembre/Diciembre*, highlighting *Maypole Dance, Enchanted Forest, Advent Spiral, Nativity Play*), with bilingual `translations_jsonb` (`subject`, `body_markdown`) and configurable `send_cadence_days` (default `30` days / scheduled day of month). Every outbound letter includes a 1-click signed unsubscribe URL (`GET /api/unsubscribe?token=<signed_token>`) that sets `families.unsubscribed_at = NOW()` and halts future `letter_deliveries`. Section 4 also powers the **Segment Broadcast Composer** (`POST /api/admin/broadcast`) to send targeted announcements (such as a newly opened grade in `UJ-2`) to families matching a birth-date range or pipeline status filter.
  4. **Canonical Public Data Ownership (`FR-8`, `FR-9`, `FR-10`, `FR-20B`, `FR-20C`):**
     - `/our-teachers/` reads exclusively from active rows in `teacher_profiles` (Section 3, containing `training`/`formación`, `origin`/`origen`, and `inspiration`/`inspiración` in `translations_jsonb`).
     - Public school calendars on `/visit/` and `/rise-community/` read from `school_calendar_events` filtered by `visibility = 'public'` (Section 5), while `/parents-hub/` and `/teachers-hub/` read both `'public'` and `'internal_only'` rows.
     - `/admissions-tuition/` reads per-grade tuition and trial costs exclusively from `tuition_schedules` joined to active `school_grades` (Section 6: `annual_tuition`, `semester_tuition`, `materials_fee`, `trial_fee`, and bilingual `translations_jsonb` descriptions).

### AD-8 — School Data Ownership, 1-Click Multi-Entity Export, Tenant Isolation & Operational Health [ADOPTED]

- **Binds:** `FR-21`, `FR-24`, `FR-25`, `SM-C2`, `SM-C3`
- **Prevents:** Vendor lock-in of school admissions/family records, commingling school databases with external real-estate infrastructure, or silent failures in `< 60s` lot lead routing and daily backups.
- **Rule:**
  1. Coolify Production (`rws_prod`) and Protected Staging (`rws_staging`) run on isolated PostgreSQL 18 instances owned by RISE Waldorf School; integration with RISE real estate (`sales@risecostarica.com`) occurs strictly over asynchronous outbound email/webhook dispatches (`AD-4`, `AD-6`), never shared database credentials.
  2. `/admin-hub/` provides a 1-click export action (`GET /api/admin/export?format=csv|json`, `admin` session required, `FR-25`) that streams a complete, timestamped bundle of `families`, `family_children` (with birth dates, calculated ages, and estimated/assigned grades), `visit_feedbacks`, `teacher_profiles`, `aspirational_letters`, `school_calendar_events`, and `tuition_schedules` (also runnable via CLI `scripts/export-data.js`).
  3. Automated daily encrypted `pg_dump` backups (`RTO <= 4 hours`, `RPO <= 24 hours`) and `GET /_health/` monitor database connectivity, backup freshness, any `community_lots` lead unsent after `60 seconds` (`SM-1`), and any post-2:00 p.m. alert or monthly letter failing delivery.

```mermaid
flowchart LR
  subgraph AllowedDependencyDirection["Allowed Dependency Direction (Strict Top-Down)"]
    direction TB
    HTTP["src/server/routes + middleware\n(Hono HTTP Handlers, Role Guard, Signed Action Tokens)"]
    DOM["src/domain\n(Admissions, Age/Grade Calculator, Lot Router, 1-Click Alerts, Letters, Hydrator)"]
    UI["src/site + src/components\n(5-Chapter Digital Book, /faq/, /visit/, /admin-hub/ Left-Sidebar Templates)"]
    DB["src/db + seeds\n(PostgreSQL 18 Migrations, Queries & local-store.json Dev Mirror)"]
    HTTP --> DOM
    HTTP --> UI
    DOM --> UI
    DOM --> DB
  end
```

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming (files, routes, CSS, slots, tables) | URL slugs & directories: `kebab-case` (`/waldorf-education/`, `/admissions-tuition/`, `/admin-hub/`). CSS custom properties: `--<category>-<name>` in `src/site/styles/tokens.css`. Component classes: BEM-lite `.rws-<block>__<element>--<modifier>`. Hydration slots: `data-slot="<section>.<field>"` and `data-slot-list="<collection>"`. PostgreSQL tables & columns: plural `snake_case` (`families`, `family_children`, `school_grades`, `aspirational_letters`). |
| Data & formats (IDs, dates, tokens, JSONB, envelopes) | Primary keys: UUIDv7 / `gen_random_uuid()`. Timestamps: UTC `TIMESTAMPTZ` (`ISO-8601` strings on wire); school-day alert scheduling anchored to `America/Costa_Rica` (`UTC-6`, after `14:00`). Birth dates & cutoff dates: `DATE` (`YYYY-MM-DD`). Signed 1-click action & feedback tokens: URL-safe Base64 HMAC-SHA256 with SHA-256 hash stored in `action_tokens.token_hash`. `translations_jsonb` objects are keyed by locale first (`"en"` and `"es"`). JSON API responses follow `{"ok": true, "data": ...}` or `{"ok": false, "error": {"code": "...", "message": "..."}}`. |
| State & cross-cutting (mutation, audit, privacy, auth) | Every admissions state change (form submit, 1-click visit confirm, 1-click trial outcome, feedback submit, grade assignment, discard) appends an immutable row to `admissions_events`. Public pages never load third-party tracking cookies. Server logs redact child names, birth dates, parent emails, and phone numbers outside PostgreSQL. Secrets load exclusively from `process.env`. |
| Accessibility, print & responsive craft | Mandatory viewport verification at `360px`, `390px`, `768px`, and `1440px` plus `200%` browser zoom (`0px` involuntary horizontal overflow). All interactive controls enforce `>= 48x48px` hit targets and `3px` `:focus-visible` outlines. Status indicators pair color with an explicit icon and text label (`FR-24`). `/parents-hub/` weekly menus and schedules support single-sheet `@media print` (`FR-22`). |

## Stack

| Name | Version |
| --- | --- |
| HTML5 & CSS3 (Custom Properties, Grid, `@media print`) | Living Standard (2026) |
| Vanilla JavaScript (Progressive Enhancement) | ES2024 |
| Node.js (Active LTS Runtime) | >= 20.18 / v22 LTS |
| Hono (HTTP Server, Routing & Middleware) | ^4.7.0 |
| PostgreSQL (Dedicated Coolify Instance) | 18.x |
| postgres (`porsager/postgres` SQL Client) | ^3.4.5 |
| Sharp (WebP/AVIF Responsive Image Pipeline) | ^0.33.5 |
| Nodemailer (Async SMTP Lot, Alert & Monthly Letter Dispatch) | ^6.10.0 |
| Playwright (Viewport, Zero-Button Hero, A11y & Zoom Verification) | ^1.50.0 |

## Structural Seed

### Deployment & Operational Topology (Coolify)

```mermaid
flowchart LR
  Visitor["Prospective Family (Marco, Laura, Sofia)\n(360px-1440px Browser)"]
  Amanda["Director Amanda\n(Mobile Email 1-Click Alerts & /admin-hub/)"]
  ParentsTeachers["Current Parents & Teachers (v2)\n(/parents-hub/ & /teachers-hub/)"]
  DNS["crwaldorf.org DNS & TLS"]

  subgraph Coolify["RISE School-Owned Coolify Host"]
    subgraph ProdEnv["Production Environment (Isolated)"]
      ProdApp["rws-web-prod\n(Node.js + Hono + <50ms SnapshotCache)"]
      ProdDB[("PostgreSQL 18\nrws_prod")]
      ProdScheduler["Post-2:00 p.m. Alert, <60s Lot Router\n& Monthly Letters Worker"]
    end

    subgraph StageEnv["Protected Staging Environment (Basic Auth + noindex)"]
      StageApp["rws-web-staging"]
      StageDB[("PostgreSQL 18\nrws_staging")]
    end
  end

  SMTP["Transactional SMTP Relay"]
  SalesInbox["RISE Real Estate Sales\n(sales@risecostarica.com)"]
  GWorkspace["Google Workspace Folders\n(Native Drive Permissions for /teachers-hub/)"]
  BackupStore[("Encrypted Daily pg_dump Storage\n(RTO <=4h / RPO <=24h)")]

  Visitor --> DNS --> ProdApp
  Amanda --> DNS
  ParentsTeachers --> DNS
  ProdApp --> ProdDB
  ProdApp --> ProdScheduler
  ProdScheduler --> SMTP
  SMTP -->|"<60s Lot Lead & Trial/Visit Updates"| SalesInbox
  SMTP -->|"Post-2:00 p.m. 1-Click Alerts"| Amanda
  SMTP -->|"Carta 1, Monthly Letters & Post-Visit Feedback Link"| Visitor
  ParentsTeachers -.->|"2-Click Outbound Folder Links (v2)"| GWorkspace
  ProdScheduler --> BackupStore
```

### Core Entity ERD (v1 Admissions, 1-Click Alerts & Admin Hub + v2 Parents/Teachers Hubs)

```mermaid
erDiagram
  FAMILIES ||--|{ FAMILY_CHILDREN : "includes 1..N children"
  FAMILIES ||--o{ ADMISSIONS_EVENTS : "audits lifecycle"
  FAMILIES ||--o{ ACTION_TOKENS : "authorizes 1-click alerts & feedback"
  FAMILIES ||--o{ VISIT_FEEDBACKS : "submits post-visit reflection"
  FAMILIES ||--o{ TEACHER_OBSERVATIONS : "collects trial observations"
  FAMILIES ||--o{ LETTER_DELIVERIES : "receives monthly rhythm letters"
  FAMILIES ||--o{ HUB_USERS : "provisions parent login"
  SCHOOL_GRADES ||--o{ FAMILY_CHILDREN : "assigns or estimates grade"
  SCHOOL_GRADES ||--o{ TUITION_SCHEDULES : "defines annual/semester/materials/trial fees"
  SCHOOL_GRADES ||--o{ TEACHER_GRADE_ASSIGNMENTS : "rosters lead/specialty teachers"
  TEACHER_PROFILES ||--o{ TEACHER_GRADE_ASSIGNMENTS : "accompanies 1..N grades"
  TEACHER_PROFILES ||--o| HUB_USERS : "links unified teacher login"
  ASPIRATIONAL_LETTERS ||--o{ LETTER_DELIVERIES : "schedules slot 0..10"

  FAMILIES {
    uuid id PK
    string reference_code UK
    string idempotency_key UK
    string parent_names
    string email
    string whatsapp_phone
    string_array intentions
    text notes
    string preferred_locale
    string status
    string archive_reason
    boolean admissions_alerts_halted
    date tentative_visit_date
    date trial_start_date
    date trial_end_date
    timestamptz amanda_interview_completed_at
    timestamptz visit_approved_at
    timestamptz invoice_sent_at
    timestamptz payment_confirmed_at
    string payment_confirmed_by
    timestamptz teachers_notified_at
    timestamptz kitchen_notified_at
    timestamptz faculty_agenda_added_at
    jsonb day_of_checklist_jsonb
    timestamptz next_alert_at
    timestamptz lot_lead_sent_at
    timestamptz unsubscribed_at
    timestamptz created_at
  }

  FAMILY_CHILDREN {
    uuid id PK
    uuid family_id FK
    string child_name
    date birth_date
    numeric calculated_age_years
    uuid estimated_grade_id FK
    uuid assigned_grade_id FK
    boolean is_future_grade_waitlist
    text allergies_dietary
    text student_background_notes
    timestamptz application_completed_at
  }

  TEACHER_OBSERVATIONS {
    uuid id PK
    uuid family_id FK
    uuid child_id FK
    string teacher_name
    jsonb observation_jsonb
    timestamptz submitted_at
  }

  SCHOOL_GRADES {
    uuid id PK
    string slug UK
    int_array grade_levels
    numeric min_age_years
    numeric max_age_years
    jsonb translations_jsonb
    int sort_order
    boolean is_active
  }

  ACTION_TOKENS {
    uuid id PK
    string token_hash UK
    uuid family_id FK
    string action_category
    string action_value
    timestamptz expires_at
    timestamptz consumed_at
  }

  VISIT_FEEDBACKS {
    uuid id PK
    uuid family_id FK
    text experience_reflection
    text children_impression
    boolean interested_in_trial
    boolean interested_in_lots
    timestamptz submitted_at
  }

  ASPIRATIONAL_LETTERS {
    uuid id PK
    int slot_number UK
    int calendar_month
    string festival_milestone
    jsonb translations_jsonb
    int send_cadence_days
    boolean is_active
  }

  LETTER_DELIVERIES {
    uuid id PK
    uuid family_id FK
    uuid letter_id FK
    string locale
    string delivery_status
    timestamptz scheduled_for
    timestamptz sent_at
  }

  TEACHER_PROFILES {
    uuid id PK
    string slug UK
    string full_name
    uuid assigned_grade_id FK
    jsonb translations_jsonb
    string photo_url
    boolean is_active
    int sort_order
  }

  TEACHER_GRADE_ASSIGNMENTS {
    uuid teacher_profile_id FK
    uuid grade_id FK
    boolean is_lead
  }

  HUB_USERS {
    uuid id PK
    string email UK
    string password_hash
    string role
    uuid teacher_profile_id FK
    uuid family_id FK
    boolean is_active
    int session_version
  }

  SCHOOL_CALENDAR_EVENTS {
    uuid id PK
    date start_date
    date end_date
    string event_category
    string visibility
    jsonb translations_jsonb
  }

  TUITION_SCHEDULES {
    uuid id PK
    uuid grade_id FK
    numeric annual_tuition
    numeric semester_tuition
    numeric materials_fee
    numeric trial_fee
    jsonb translations_jsonb
    timestamptz updated_at
  }

  HUB_RESOURCES {
    uuid id PK
    string hub_scope
    string category
    uuid grade_id FK
    jsonb translations_jsonb
    string external_url
    int sort_order
  }

  ADMISSIONS_EVENTS {
    uuid id PK
    uuid family_id FK
    string event_type
    string actor
    jsonb metadata_json
    timestamptz occurred_at
  }

  SITE_CONFIG {
    string config_key PK
    jsonb config_value
  }
```

### Repository Layout (Static-First Book + 3-Hub Server Runtime)

```text
RWS/
  src/
    site/                           # Static-first web root (EN at / and ES at /es/)
      styles/
        tokens.css                  # Canonical design tokens (Warm Paper, Forest, Sage, Ochre, Terracotta, Muted Blue, Dusty Rose)
        base.css                    # Typography (Cormorant Garamond, Inter >=18px, Caveat) & @media print single-sheet rules
        components.css              # 16 canonical components (zero-button hero, chapter footer nav, stacked mobile tuition cards, sidebar shell)
      scripts/
        main.js                     # Mobile nav, 1-click EN/ES route switcher, FAQ accordions, Head/Heart/Hands cards, grade tabs
        forms.js                    # Repeatable child birth-date rows on /visit/, post-visit feedback form, admin 1-click alert & editor actions
      index.html                    # Portada (/) — "Childhood, fully lived" (zero-button hero, Head/Heart/Hands, 6-moment mosaic, 2 ways to join)
      waldorf-education/index.html  # Cap. 1: Nuestro Enfoque (whole child, academic rigor + arts/garden/Spanish, 8-yr progression, narrative reports)
      programs/index.html           # Cap. 2: Un Dia en RISE (8:00 a.m. - 2:00 p.m. rhythm, Kindergarten ~14 vs Grades 1-6 of 4-10)
      our-teachers/index.html       # Cap. 3: Nuestros Maestros (mentorship story + dynamic Teacher Story Cards: formacion, origen, inspiracion)
      rise-community/index.html     # Cap. 4: La Comunidad y Vida en RISE (festivals, parent participation, 15 lots, public calendar)
      admissions-tuition/index.html # Cap. 5: Admisiones y Colegiatura (1. Visitar -> 2. Trial -> 3. Inscripcion + dynamic mobile-safe tuition/trial costs)
      faq/index.html                # Standalone /faq/ (Amanda's 10 official FAQs + Trial & 15 Lots section + FAQPage JSON-LD)
      visit/
        index.html                  # /visit/ (Public School Calendar + Unified Conversion Form with repeatable children & 3 intentions)
        feedback/index.html         # /visit/feedback/?token=... (Tokenized Family Post-Visit / Post-Trial Feedback Form)
      application/index.html        # /application/ (Native Two-Day Trial Registration capturing allergies & background notes)
      trial/
        observation/index.html      # /trial/observation/?token=... (Tokenized Teacher Observation Form saved to Admin Hub)
      hub-gate/index.html           # Role-isolated authentication screen for /admin-hub/, /parents-hub/, /teachers-hub/
      admin-hub/index.html          # Hub 1 (v1): Scalable Left Sidebar (6 v1 sections + Sec. 7 in v2), Top 1-Click Pending Alerts Banner, CSV/JSON Export
      parents-hub/index.html        # Hub 2 (v2): Left sidebar, 4 primary cards, weekly announcements, grade tabs, @media print views
      teachers-hub/index.html       # Hub 3 (v2): Left sidebar, 2-click Google Workspace grade & specialty folders, family hours, materials request
      404/index.html                # Bilingual 404 screen
      es/                           # 1:1 Spanish route tree (/es/, /es/waldorf-education/, ..., /es/faq/, /es/visit/, /es/visit/feedback/, /es/parents-hub/, /es/teachers-hub/)
    config/
      site-config.json              # School parameters, default age_cutoff_date, sales@risecostarica.com routing target
      routes.json                   # Canonical (page_key, locale) route map & legacy 301 redirects
    server/                         # Hono / Node HTTP runtime (attached in production & mirrored in scripts/dev-server.js)
      index.js
      middleware/                   # role-auth.js (admin/parent/teacher), security-headers.js (noindex/no-store), redirects.js
      routes/                       # public.js, visit.js, alerts.js, feedback.js, admin.js, hubs.js, health.js
    domain/                         # age-grade-calculator.js, lot-router.js, alert-scheduler.js, letters-engine.js, hydrator.js
    db/
      migrations/                   # 001_initial_spine.sql, 002_five_chapter_and_admin_hub_spine.sql
      local-store.json              # Zero-dependency local development persistence mirror
  seeds/                            # Bilingual EN/ES seed JSON (director-copy-and-faqs.json, teachers.json, aspirational-letters.json, calendar.json, tuition.json)
  scripts/                          # dev-server.js, validate-blueprints.js, export-data.js, preflight-verify.js
  tests/                            # Playwright tests (zero-button hero, standalone /faq/, 360px/390px tuition overflow, <60s lot routing, 1-click alerts)
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| 5-Chapter Digital Book Structure, Global Header, Zero-Button Heroes & Chapter Footer Nav (`FR-1`, `FR-2`, `FR-3`, `SM-C1`) | `src/site/index.html`, `src/site/*/index.html`, `src/site/styles/components.css`, `scripts/validate-blueprints.js` | `AD-1`, `AD-2` |
| Bilingual `EN`/`ES` Route Parity, 1-Click Language Switcher & `hreflang` (`FR-4`) | `src/config/routes.json`, `src/site/scripts/main.js`, `src/server/routes/public.js` | `AD-3` |
| Portada (`/`), Cap. 1 (`/waldorf-education/`) & Cap. 2 (`/programs/`) Storytelling Pages (`FR-5`, `FR-6`, `FR-7`) | `src/site/index.html`, `src/site/waldorf-education/`, `src/site/programs/` (+ `/es/*`) | `AD-1`, `AD-2`, `AD-3` |
| Cap. 3 (`/our-teachers/`) Dynamic Teacher Profiles & Sec. 3 Unified Teacher Account/Bio Manager (`FR-8`, `FR-19`, `UJ-4`) | `src/site/our-teachers/`, `src/site/admin-hub/`, `src/domain/hydrator.js`, `teacher_profiles`, `hub_users` | `AD-1`, `AD-3`, `AD-5`, `AD-7` |
| Cap. 4 (`/rise-community/`) Festivals, 15 Lots & Sec. 5 Bilingual School Calendar (`FR-9`, `FR-20B`) | `src/site/rise-community/`, `src/site/visit/`, `src/site/admin-hub/`, `school_calendar_events` | `AD-1`, `AD-3`, `AD-7` |
| Cap. 5 (`/admissions-tuition/`) `Visitar -> Trial -> Inscripcion` & Sec. 6 Dynamic Mobile-Safe Tuition/Trial Costs (`FR-10`, `FR-20C`) | `src/site/admissions-tuition/`, `src/site/styles/components.css`, `src/site/admin-hub/`, `tuition_schedules` | `AD-1`, `AD-2`, `AD-3`, `AD-7` |
| Standalone `/faq/` (`/es/faq/`) with Amanda's 10 Official FAQs, Trial/Lots Info & `FAQPage` JSON-LD (`FR-11`) | `src/site/faq/index.html`, `src/site/es/faq/index.html`, `seeds/director-copy-and-faqs.json`, `scripts/validate-blueprints.js` | `AD-1`, `AD-3` |
| `/visit/` Public Calendar, Repeatable Child Birth-Date Form, `< 60s` Lot Routing & Warm Confirmation (`FR-12`, `FR-13`, `SM-1`, `UJ-1`) | `src/site/visit/index.html`, `src/site/scripts/forms.js`, `src/server/routes/visit.js`, `src/domain/lot-router.js`, `families`, `family_children` | `AD-3`, `AD-4` |
| Immediate Welcome Letter (Carta 1), Monthly Rhythm / 10 Aspirational Letters, 1-Click Unsubscribe & Sec. 4 Editor/Broadcast (`FR-14`, `FR-20`, `UJ-2`, `UJ-4`) | `src/domain/letters-engine.js`, `src/site/admin-hub/`, `aspirational_letters`, `letter_deliveries` | `AD-3`, `AD-4`, `AD-7` |
| `/admin-hub/` Scalable Left-Sidebar Shell, Sec. 1 Admissions Pipeline & `< 10s` Birth-Date Range Filter (`FR-15`, `FR-16`, `SM-2`, `SM-3`, `UJ-2`) | `src/site/admin-hub/index.html`, `src/server/routes/admin.js`, `src/domain/age-grade-calculator.js`, `families`, `family_children` | `AD-4`, `AD-5`, `AD-7` |
| Proactive Post-2:00 p.m. 1-Click Visit & 4-Option Post-Trial Alerts + `/visit/feedback/?token=...` Loop (`FR-17`, `SM-4`, `UJ-3`) | `src/domain/alert-scheduler.js`, `src/server/routes/alerts.js`, `src/server/routes/feedback.js`, `src/site/visit/feedback/index.html`, `action_tokens`, `visit_feedbacks` | `AD-6` |
| `/admin-hub/` Sec. 2 Configurable `Age Cutoff Date`, Flexible Grade Combine/Split/Open & 1-Click Parent Account Provisioning (`FR-18`, `UJ-3`) | `src/site/admin-hub/index.html`, `src/domain/age-grade-calculator.js`, `school_grades`, `site_config`, `hub_users` | `AD-4`, `AD-5`, `AD-7` |
| Role-Isolated Auth (`admin`, `parent`, `teacher`), Signed Session Cookies, `noindex`/`no-store` & `"Lock hub"` (`FR-21`, `SM-C2`) | `src/server/middleware/role-auth.js`, `src/server/middleware/security-headers.js`, `src/site/hub-gate/index.html`, `hub_users` | `AD-5` |
| `/parents-hub/` (v2 with Single-Sheet `@media print`) & `/teachers-hub/` (v2 with 2-Click Google Workspace Links) (`FR-22`, `FR-23`, `UJ-5`) | `src/site/parents-hub/`, `src/site/teachers-hub/`, `src/site/styles/base.css`, `hub_resources` | `AD-2`, `AD-5`, `AD-7` |
| Mobile-First Performance (`LCP <= 2.5s`), WCAG AA, `3px` Focus Rings, `>= 48x48px` Targets, `200%` Zoom & Zero Overflow (`FR-24`, `SM-C3`) | `src/site/styles/tokens.css`, `src/site/styles/components.css`, `src/server/routes/public.js` (`SnapshotCache`), `tests/` | `AD-1`, `AD-2` |
| School Data Ownership, 1-Click CSV/JSON Multi-Entity Export, Isolated Coolify DBs & Health Monitoring (`FR-25`) | `src/server/routes/admin.js`, `scripts/export-data.js`, `src/server/routes/health.js` | `AD-8` |

## Deferred

- **Version 2 Live Content Population & Admin Section 7 UI for `/parents-hub/` and `/teachers-hub/` (`FR-22`, `FR-23`, `Section 6.2`):** The role-isolated session boundary (`AD-5`), `@media print` stylesheet (`AD-2`), `hub_resources` table, and bilingual route pairs (`/parents-hub/` ↔ `/es/parents-hub/`, `/teachers-hub/` ↔ `/es/teachers-hub/`) are planted in the architecture spine now so v1's 1-click Parent and Teacher user provisioning in `/admin-hub/` Sections 2 and 3 works seamlessly; the v2 daily operational cards, grade-tab classroom updates, and Section 7 Google Workspace link editor ship in Version 2 once v1 admissions and `/admin-hub/` are live.
- **Online Tuition Checkout, Automated Card Payments & Self-Service Lot Reservation (`Section 5: Non-Goals`):** Intentionally excluded from the architecture. Neither school tuition nor the 15 RISE community lots are transacted via online payment gateways; conversion routes exclusively through human visits, live school *Trials*, and `< 60s` lead handoff to `sales@risecostarica.com` (`AD-4`, `AD-6`).
- **Automated Two-Way Google Drive ACL Provisioning (`FR-23`):** Deferred indefinitely; `/teachers-hub/` opens native Google Workspace folder/document URLs in `<= 2` clicks and relies on Google Workspace's native sharing permissions as the single security authority rather than duplicating Drive ACL management inside RWS.
