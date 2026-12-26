# Adversarial & Reality-Check Architecture Review — RISE Waldorf School (`crwaldorf.org`)

- **Target Artifact:** `_bmad-output/planning-artifacts/architecture/architecture-RWS-2026-11-18/ARCHITECTURE-SPINE.md`
- **Reviewer Role:** Adversarial & Reality-Check Architecture Reviewer (`bmad-architecture`)
- **Review Date:** 2026-11-18
- **Lenses Executed:**
  - **Lens A:** Reality & Stack Check (Repository fit against `package.json`, `scripts/dev-server.js`, `scripts/validate-blueprints.js`, `src/config/routes.json`, `src/site/`, `src/db/migrations/001_initial_spine.sql`, and 2026 technology versions)
  - **Lens B:** Adversarial Divergence Check (Constructing pairs of downstream stories/epics that obey every `AD` to the letter yet build incompatibly)

---

## Executive Verdict

**Verdict: REVISE BEFORE STORY BREAKDOWN (`6` High-Severity Divergence/Reality Holes, `3` Medium-Severity Contract Gaps).**
While the spine’s domain vision (5-Chapter Interactive Digital Book, standalone `/faq/`, multi-child `/visit/` intake with `< 60s` lot routing, post-2:00 p.m. 1-click signed email alerts, and left-sidebar `/admin-hub/`) is cohesive, **the spine currently sits atop an unacknowledged brownfield repository from the October 2026 spine (`001_initial_spine.sql` + zero-dependency `scripts/dev-server.js`)** and leaves five data/state contracts underspecified such that two compliant implementation stories will build incompatible schemas, forms, and state machines.

---

## Lens A — Reality & Stack Check (Repository & 2026 Version Audit)

### A-1 [HIGH] Unreconciled Brownfield Schema Collision Between `001_initial_spine.sql` and the New ERD (`002_five_chapter_and_admin_hub_spine.sql`)

- **Repository Reality:**
  - `src/db/migrations/001_initial_spine.sql` already exists and defines 12 tables from the prior phase: `media_assets`, `teacher_profiles`, `page_revisions`, `news_items`, `job_openings`, `hub_resources`, `enquiries`, `enquiry_events`, `redirects`, `funnel_events`, `site_config`, and `feature_flags`.
  - In `001_initial_spine.sql`:
    - `teacher_profiles` has columns `(id, slug, name, translations_jsonb, photo_asset_id, review_date, is_active, sort_order, updated_at)`.
    - `hub_resources` has columns `(id, hub_scope, category, grade_band TEXT, translations_jsonb, external_url, owner_name, sort_order, updated_at)`.
    - Admissions records live in `enquiries` (single `child_age_range TEXT`, `visit_focus TEXT`) and `enquiry_events`.
- **Spine Conflict:**
  - The new ERD in `ARCHITECTURE-SPINE.md` redefines `TEACHER_PROFILES` with `full_name` (instead of `name`), `assigned_grade_id UUID FK`, and `photo_url` (instead of `photo_asset_id`), redefines `HUB_RESOURCES` with `grade_id UUID FK` (instead of `grade_band TEXT` and `owner_name NOT NULL`), and replaces `enquiries` / `enquiry_events` with `families`, `family_children`, and `admissions_events`.
  - If a developer writes `002_five_chapter_and_admin_hub_spine.sql` using `CREATE TABLE IF NOT EXISTS teacher_profiles (...)` or `CREATE TABLE IF NOT EXISTS hub_resources (...)`, PostgreSQL will silently keep the `001` column structure and every query referencing `teacher_profiles.full_name`, `teacher_profiles.assigned_grade_id`, `teacher_profiles.photo_url`, or `hub_resources.grade_id` will crash at runtime.
- **Required Spine Fix (`AD-7` & `Structural Seed`):**
  - Explicitly specify the migration contract for `002_five_chapter_and_admin_hub_spine.sql` (and `src/db/local-store.json` schema version bump to `002_five_chapter_and_admin_hub_spine`): `002` MUST `ALTER TABLE teacher_profiles` (add `assigned_grade_id`, `photo_url`, alias or rename `name` → `full_name`, make `review_date` default to `CURRENT_DATE`) and `ALTER TABLE hub_resources` (add `grade_id UUID REFERENCES school_grades(id)`, make `owner_name` default `'admin'`), while migrating any existing rows from `enquiries` into `families` + `family_children`.

### A-2 [HIGH] Dual-Runtime Drift Between `package.json` / `scripts/dev-server.js` (`node:http`) and Proposed `src/server/` (`Hono`)

- **Repository Reality:**
  - `package.json` currently has **zero `dependencies` or `devDependencies`**, sets `"engines": { "node": ">=20.0.0" }`, and points both `"dev"` and `"start"` to `node scripts/dev-server.js`.
  - `scripts/dev-server.js` is a 1,170-line raw `node:http` server that serves static files directly from disk without `SnapshotCache` hydration, implements `POST /api/visit-enquiry` (not `POST /api/visit`), supports only `parent` and `teacher` shared-password cookies (no `admin` role or `hub_users` table lookup), and redirects `POST /api/hub-lock` to `/?hub_locked=1` (violating `AD-5.4` which requires `303 See Other` to `/hub-gate/`).
- **Spine Conflict:**
  - Line 484 of `ARCHITECTURE-SPINE.md` states: `src/server/ — Hono / Node HTTP runtime (attached in production & mirrored in scripts/dev-server.js)`.
  - Maintaining two separate HTTP server implementations—one in Hono (`src/server/index.js`) and a "mirrored" raw `node:http` server (`scripts/dev-server.js`)—guarantees behavioral divergence across auth, hydration, rate-limiting, and 1-click alert endpoints.
- **Required Spine Fix (`AD-1`, `AD-5`, `Repository Layout`):**
  - Eliminate the dual-server ambiguity: `src/server/app.js` (or `src/server/index.js`) must be the **single canonical HTTP router/handler** using a dual-adapter repository (`src/db/repository.js` reading/writing PostgreSQL when `DATABASE_URL` is set and `src/db/local-store.json` when unset), and `scripts/dev-server.js` must simply boot `src/server/index.js` in local-store mode.

### A-3 [MEDIUM] Existing `src/site/`, `src/config/routes.json`, and `scripts/validate-blueprints.js` Actively Violate `AD-1` and `AD-3`

- **Repository Reality vs. `AD-1` & `AD-3`:**
  1. `src/site/index.html` (lines 157–165) currently renders two `<a class="rws-btn">` elements inside `.rws-scenic-hero` (`Visit the School` and `Explore our story`), directly violating `AD-1.2` (**Zero-Button Hero Invariant**).
  2. `src/site/index.html` (lines 42–86) and `src/site/admissions-tuition/index.html` (lines 18–105) embed `FAQPage` JSON-LD and FAQ sections inside Cover and Chapter 5, directly violating `AD-1.2` (**Standalone FAQ Invariant**).
  3. `src/config/routes.json` is still wired for the old 4-step nav (`01 Our Approach`, `02 A Day at RISE`, `03 Community & Teachers`, `04 Admissions & Tuition`) and includes deprecated routes (`news`, `work-with-us`, `privacy`) while omitting `faq` (`/faq/`, `/es/faq/`), `visit-feedback` (`/visit/feedback/`, `/es/visit/feedback/`), `admin-hub` (`/admin-hub/`), and `hub-gate` (`/hub-gate/`, `/es/hub-gate/`).
  4. `scripts/validate-blueprints.js` does **not** currently check the three `AD-1.2` structural invariants (Zero-Button Hero, Standalone FAQ, Sequential Chapter Footer) nor does it check `noindex` on `/admin-hub/` or `/visit/feedback/`.
- **Required Spine Fix (`AD-1.2` & `AD-3.1`):**
  - Explicitly list the required route-table update in `src/config/routes.json` (including legacy 301 redirects for `/news/` → `/rise-community/` and `/work-with-us/` → `/our-teachers/` if retired) and mandate in `AD-1.2` that `scripts/validate-blueprints.js` fail CI if `.rws-scenic-hero` contains `<a>`/`<button>`, if `.rws-faq-accordion` or `FAQPage` JSON-LD appears outside `/faq/` and `/es/faq/`, or if `.rws-chapter-footer-nav` is missing from Cover or Chapters 1–5.

### A-4 [LOW/MEDIUM] `## Stack` Pinning vs. 2026 Package Reality

- **Stack Reality Check:**
  - `PostgreSQL 18.6`: PostgreSQL 18 GA shipped in late 2025; minor releases increment quarterly (`18.1`..`18.5` in 2026). Pinning `18.6` as an exact required version rather than `18.x` (`>= 18.1`) will cause false preflight/health mismatches against standard Coolify `postgres:18-alpine` images.
  - `Playwright v1.64.1` & `Sharp v0.33.5`: Playwright 2026 stable releases are in the `^1.5x` line and Sharp is in the `^0.33.x / ^0.34.x` line. Pinning exact fictitious patch versions in the spine table instead of major/minor ranges (`^4.x` for Hono, `18.x` for PostgreSQL, `^3.4.x` for `postgres`, `^1.50+` for Playwright) will cause `npm install` failures when a developer copies versions verbatim into `package.json`.
- **Required Spine Fix (`## Stack`):**
  - Use compatible semver ranges (`Node.js v24 LTS (>=20.0.0)`, `PostgreSQL 18.x`, `Hono ^4.x`, `postgres ^3.4.x`, `Sharp ^0.33.x`, `Nodemailer ^6.10.x`, `Playwright ^1.50.x`) and require all dependencies to be declared in `package.json`.

---

## Lens B — Adversarial Divergence Check (Compliant Stories That Build Incompatibly)

As an adversary, I constructed five pairs of implementation units (stories/epics) where **Unit A and Unit B each obey every `AD` in `ARCHITECTURE-SPINE.md` to the letter**, yet fail at integration time.

---

### B-1 [HIGH] The `translations_jsonb` Inner-Key & `data-slot-field` Divergence
- **Competing Units:**
  - **Unit A:** `/admin-hub/` Sections 3, 4, 5 & 6 Editor Story (`POST /api/admin/teachers`, `POST /api/admin/calendar`, `POST /api/admin/tuition`)
  - **Unit B:** Public Chapters 3, 4, 5 & `/visit/` Hydration Story (`src/domain/hydrator.js` + `<template data-slot-item>` in `src/site/our-teachers/index.html`, `src/site/rise-community/index.html`, `src/site/admissions-tuition/index.html`)
- **How Both Obey the Spine Yet Diverge:**
  - `AD-3.3` only enforces `CHECK (translations_jsonb ? 'en' AND translations_jsonb ? 'es')`, and `Consistency Conventions` only specifies that `translations_jsonb` is keyed by `"en"` and `"es"` first.
  - `AD-7.4` states in prose that `teacher_profiles` contains "`training`/`formación`, `origin`/`origen`, and `inspiration`/`inspiración` in `translations_jsonb`", while existing `src/site/our-teachers/index.html` (lines 126–129) uses `data-slot-field="role"`, `data-slot-field="name"`, `data-slot-field="voice_quote"`, and `data-slot-field="bio"`.
  - **Unit A** implements `AD-7.4` by saving localized inner keys (`translations_jsonb.es = { rol, formacion, origen, inspiracion }`) or `{ training, origin, inspiration }`.
  - **Unit B** implements `AD-1.3` by hydrating `<template data-slot-item>` via `[data-slot-field="<key>"]` expecting canonical English inner keys across both locales (`role_title`, `training`, `origin`, `inspiration`, `quote`).
  - Similarly, for `school_calendar_events.translations_jsonb` and `tuition_schedules.translations_jsonb`, Unit A writes `{ title, summary }` and `{ grade_label, notes }`, while Unit B’s templates look for `data-slot-field="event_title"`, `data-slot-field="description"`, and `data-slot-field="trial_description"`.
  - **Failure Mode:** Both units pass PostgreSQL constraints and unit tests, but public hydration renders blank cards on `/our-teachers/`, `/es/our-teachers/`, `/rise-community/`, `/visit/`, and `/admissions-tuition/`.
- **Exact AD Fix (`AD-3.3` & `AD-7.4`):**
  - Define the **exact inner JSONB schema and 1:1 `data-slot-field` names** (always English keys inside both `en` and `es` objects):
    - `school_grades.translations_jsonb.<en|es>`: `{ "name": string, "age_label": string, "description": string }`
    - `teacher_profiles.translations_jsonb.<en|es>`: `{ "role_title": string, "training": string, "origin": string, "inspiration": string, "quote": string, "photo_alt": string }`
    - `school_calendar_events.translations_jsonb.<en|es>`: `{ "title": string, "description": string, "location_label": string }`
    - `tuition_schedules.translations_jsonb.<en|es>`: `{ "schedule_label": string, "materials_description": string, "trial_description": string, "notes": string }`
    - `aspirational_letters.translations_jsonb.<en|es>`: `{ "subject": string, "preview_text": string, "body_markdown": string }`
    - `hub_resources.translations_jsonb.<en|es>`: `{ "title": string, "description": string, "cta_label": string }`

---

### B-2 [HIGH] Missing `teacher_grade_assignments` Table & Ambiguous Child Grade Re-Mapping on Grade Combine/Split
- **Competing Units:**
  - **Unit A:** `/admin-hub/` Section 2 Dynamic Grade Builder Story (`AD-7.2` Combine/Split/Open Grades)
  - **Unit B:** `/admin-hub/` Section 3 Teacher Profile Manager & Chapter 3 `/our-teachers/` Story (`AD-5.2`, `AD-7.4`)
- **How Both Obey the Spine Yet Diverge:**
  - `AD-7.2` explicitly rules: *"Combining two grades (e.g., `[1]` + `[2]` → `[1, 2]` Grados 1–2), splitting a combined group (`[1, 2]` → `[1]` and `[2]`), or opening a new grade (e.g., `[7]` Grado 7) executes a transactional re-mapping of `family_children.assigned_grade_id`, `teacher_grade_assignments`, and `tuition_schedules` without code changes."*
  - However, in the **Core Entity ERD** (lines 298, 385–394), **`teacher_grade_assignments` does not exist**; instead, `TEACHER_PROFILES` has a single scalar `uuid assigned_grade_id FK`.
  - Furthermore, `FAMILY_CHILDREN` has two grade foreign keys (`estimated_grade_id` and `assigned_grade_id`). `AD-4.2` says changing `age_cutoff_date` or `school_grades` recalculates `estimated_grade_id`, while `AD-7.2` says splitting a combined grade transactionally re-maps `assigned_grade_id`.
  - **Unit A** writes SQL against `teacher_grade_assignments` (or fails when splitting `[1, 2]` into `[1]` and `[2]` because a single teacher or specialty teacher needs to map across split grades, and blindly re-maps `assigned_grade_id` by `birth_date`, accidentally demoting/promoting an already-enrolled child whose grade placement was manually overridden by Amanda).
  - **Unit B** follows the ERD and stores only `teacher_profiles.assigned_grade_id`, crashing Unit A’s split transaction and preventing specialty teachers (Music, Handwork, Spanish, Gardening) from being associated with multiple grades.
- **Exact AD Fix (`AD-4.2`, `AD-7.2` & `ERD`):**
  1. Reconcile the ERD and `AD-7.2`: either add `TEACHER_GRADE_ASSIGNMENTS (teacher_profile_id UUID FK, grade_id UUID FK, is_lead BOOLEAN, PRIMARY KEY (teacher_profile_id, grade_id))` to the ERD (while keeping `teacher_profiles.primary_grade_id` optional) OR explicitly rule that `teacher_profiles.assigned_grade_id` is the lead grade and specialty teachers have `assigned_grade_id = NULL`.
  2. Define the exact separation of ownership between `estimated_grade_id` and `assigned_grade_id`:
     - `estimated_grade_id` is **100% system-owned** by `age-grade-calculator.js` and is recalculated automatically for all non-archived children whenever `site_config.age_cutoff_date` or `school_grades` changes.
     - `assigned_grade_id` is **educator-owned** for `enrolled` / `in_trial` children: when combining grades `A + B -> AB`, `assigned_grade_id IN (A, B)` automatically maps to `AB`; when splitting `AB -> A, B`, the split modal in Section 2 pre-selects `A` or `B` using each child's `estimated_grade_id` (age as of cutoff) and lets Amanda confirm in 1 click before committing.

---

### B-3 [HIGH] Two Competing Owners of the `'visited'` → `'in_trial'` Transition & The 60-Second Undo vs. Immediate Email Paradox
- **Competing Units:**
  - **Unit A:** Post-2:00 p.m. 1-Click Alert Engine & Undo Story (`AD-6.1`, `AD-6.2`)
  - **Unit B:** Tokenized `/visit/feedback/` Submission & `/admin-hub/` Section 1 Pipeline Story (`AD-6.3`, `AD-7.1`)
- **How Both Obey the Spine Yet Diverge:**
  1. **The `'visited'` → `'in_trial'` Ghost Transition:**
     - `AD-6.1` defines two scheduled alert triggers:
       - Visit confirmation for `families.status IN ('new', 'visit_scheduled')`
       - Post-trial outcome for `families.status = 'in_trial' AND trial_end_date <= CURRENT_DATE`
     - `AD-6.2` defines the 1-click visit confirmation outcome `visited` (`families.status = 'visited'`), which sends the family the Post-Visita email with the `/visit/feedback/?token=...` link.
     - **Nowhere does `AD-6` define how `families.status` transitions from `'visited'` to `'in_trial'` or how `trial_end_date` gets set!**
     - **Unit B (`/visit/feedback/`)** sees `visit_feedbacks.interested_in_trial = true` and `interested_in_lots = true`, so on `POST /api/visit-feedback` it transitions `families.status = 'in_trial'`, sets `trial_end_date = CURRENT_DATE + 7`, and appends `'community_lots'` to `families.intentions`.
     - **Unit A (Alert Engine / Admin Section 1)** assumes `POST /api/visit-feedback` only writes to `visit_feedbacks` and expects Amanda to click a 1-click `[ Agendar Trial ]` date-picker action in `/admin-hub/` Section 1 (or in the feedback alert email to Amanda) to set `status = 'in_trial'` and `trial_end_date`.
  2. **The 60-Second Undo vs. Immediate SMTP Dispatch Paradox (`AD-6.2`):**
     - `AD-6.2` states that invoking `GET /api/alerts/act?token=<signed_token>` executes the transition, sends the automatic Post-Visita email to the family and lot update to `sales@risecostarica.com`, marks the single-use `action_tokens.consumed_at`, **and** renders a 60-second `[ Deshacer (Undo) ]` grace button.
     - If Unit A sends the family's Post-Visita email and `sales@risecostarica.com` notification at `t = 0s` and consumes the single-use token, clicking `[ Deshacer (Undo) ]` at `t = 15s` cannot un-send the external emails, and re-clicking the email link fails because `consumed_at IS NOT NULL`!
- **Exact AD Fix (`AD-6.2` & `AD-6.3`):**
  1. Define the canonical **`families.status` State Machine**:
     `new` → `visit_scheduled` → `visited` → `in_trial` (requires `trial_end_date DATE`) → `in_conversation` → `enrolled` | `discarded_by_family` | `discarded_by_school`.
  2. Specify the exact `'visited'` → `'in_trial'` transition trigger: when a family submits `POST /api/visit-feedback` with `interested_in_trial = true` (or when Amanda clicks `[ Pasar a Trial ]` in `/admin-hub/` Section 1 or in the feedback notification email), Amanda selects a single `trial_end_date` calendar date (`POST /api/alerts/trial-date`), which sets `families.status = 'in_trial'` and schedules the Post-Trial 1-click alert for `trial_end_date` at `14:15 America/Costa_Rica`. Also specify that if `visit_feedbacks.interested_in_lots = true` and `'community_lots'` is not yet in `families.intentions`, `POST /api/visit-feedback` atomically appends `'community_lots'` to `families.intentions` and triggers `LotRouter` (`< 60s` to `sales@risecostarica.com`).
  3. Fix the 60-second Undo contract in `AD-6.2`: when a 1-click action is invoked (`GET /api/alerts/act` or `POST /api/admin/alerts/act`), the database state mutation (`families.status`, `previous_status` snapshot in `admissions_events`) happens immediately so `/admin-hub/` reflects it, while **outbound side-effect emails triggered by that click (Post-Visita email to family, discard/status update to `sales@risecostarica.com`) are queued in the outbox with a `deliver_after = NOW() + INTERVAL '60 seconds'` hold**. Clicking `[ Deshacer (Undo) ]` (`POST /api/alerts/undo?token=<signed_token>`) within 60 seconds restores `previous_status`, cancels the queued outbox jobs, and clears `action_tokens.consumed_at` so all sibling action links in Amanda's email remain valid.

---

### B-4 [HIGH] `/hub-gate/` Shared-Password Legacy Contract vs. `hub_users` Role-Isolated Accounts (`admin`, `parent`, `teacher`)
- **Competing Units:**
  - **Unit A:** `/hub-gate/` & `POST /api/hub-unlock` Auth Middleware Story (`AD-5.1`)
  - **Unit B:** `/admin-hub/` Section 2 1-Click Parent Provisioning (`POST /api/admin/parents/provision`, `AD-5.3`) & Section 3 Unified Teacher Account Manager (`AD-5.2`)
- **How Both Obey the Spine Yet Diverge:**
  - Existing `src/site/hub-gate/index.html` and `scripts/dev-server.js` (`POST /api/hub-unlock`) authenticate using only `{ hub_scope: 'parent' | 'teacher', password }` against static environment variables (`PARENTS_HUB_PASSWORD`, `TEACHERS_HUB_PASSWORD`)—with **no `email` input field** and **no `admin` scope option**.
  - Meanwhile, `AD-5.1`, `AD-5.2`, and `AD-5.3` specify that authentication is backed by the `hub_users` table (`email UK`, `password_hash`, `role IN ('admin', 'parent', 'teacher')`, `is_active`, `session_version`), where deactivating a teacher in Section 3 revokes their `hub_users` row and 1-click Parent provisioning in Section 2 creates a parent `hub_users` row and emails their credentials.
  - **Unit A** updates `/hub-gate/` simply by adding `hub_scope: 'admin'` to the password-only form (`ADMIN_HUB_PASSWORD`), keeping password-only unlock so existing tests pass.
  - **Unit B** provisions individual `(email, password_hash)` rows in `hub_users` with `session_version` per `AD-5.2`/`AD-5.3`. When a teacher is deactivated in Section 3 or a parent is provisioned in Section 2, `/hub-gate/` has no `email` field to identify which `hub_users` row is logging in!
- **Exact AD Fix (`AD-5.1`):**
  - Explicitly define the `POST /api/hub-unlock` request and cookie payload contract in `AD-5.1`:
    - `/hub-gate/` accepts `{ hub_scope: 'admin' | 'parent' | 'teacher', email, password, return_to }` (with a seeded default admin user `amanda@crwaldorf.org` in `hub_users`, plus optional fallback to `ADMIN_HUB_PASSWORD` / `PARENTS_HUB_PASSWORD` / `TEACHERS_HUB_PASSWORD` only when `email` is omitted in local dev preview).
    - Every signed session cookie (`rws_admin_session`, `rws_parent_session`, `rws_teacher_session`) MUST embed `{ user_id, hub_scope, session_version, family_id, teacher_profile_id, iat, exp }` in its HMAC-signed payload so `role-auth.js` can verify `hub_users.is_active = true` and `hub_users.session_version === token.session_version` on every request.

---

### B-5 [MEDIUM] `/visit/` Form Payload & `tentative_visit_date` Mismatch Between `AD-4.1`, `AD-6.1`, and the ERD
- **Competing Units:**
  - **Unit A:** `/visit/` Unified Conversion Form Story (`src/site/visit/index.html` + `src/site/scripts/forms.js`, `AD-4.1`)
  - **Unit B:** `POST /api/visit` Handler & Post-2:00 p.m. Alert Scheduler Story (`src/server/routes/visit.js` + `src/domain/alert-scheduler.js`, `AD-4.1`, `AD-6.1`)
- **How Both Obey the Spine Yet Diverge:**
  - `AD-4.1` lists the validated fields of `POST /api/visit` as: `parent_names`, `email`, `whatsapp_phone`, repeatable `children[]` (`child_name`, `child_birth_date` ISO `YYYY-MM-DD`), and `intentions[]` (`visit_school`, `trial_request`, `community_lots`), plus honeypot and `elapsed_ms >= 2000`. Notice that `AD-4.1` does **not** mention `tentative_visit_date` or `notes` in the `POST /api/visit` payload list!
  - Yet `AD-6.1` triggers visit confirmation alerts by querying `families.tentative_visit_date <= CURRENT_DATE` (and the ERD has `FAMILIES.tentative_visit_date DATE` and `FAMILY_CHILDREN.birth_date DATE`).
  - **Unit A** builds `/visit/` with the fields listed in `AD-4.1` (or keeps existing `/visit/`'s free-text `preferred_dates` string), omitting `tentative_visit_date` (`YYYY-MM-DD`).
  - **Unit B** stores `tentative_visit_date = NULL` (or rejects non-ISO date strings), causing `AD-6.1`'s scheduler to fall back to `created_at <= NOW() - INTERVAL '72 hours'` for every family—even when a relocating family scheduled a visit for next month!
- **Exact AD Fix (`AD-4.1`):**
  - Specify the exact `POST /api/visit` JSON contract in `AD-4.1`:
    ```json
    {
      "parent_names": "Marco & Elena",
      "email": "marco@example.com",
      "whatsapp_phone": "+506 8888-1111",
      "children": [
        { "child_name": "Lucía", "child_birth_date": "2019-05-14" },
        { "child_name": "Mateo", "child_birth_date": "2022-08-20" }
      ],
      "intentions": ["visit_school", "community_lots"],
      "tentative_visit_date": "2026-11-25",
      "notes": "Relocating to Santa Elena in January",
      "locale": "en",
      "idempotency_key": "uuid",
      "website_url": "",
      "elapsed_ms": 4200
    }
    ```
  - Rule that `tentative_visit_date` is an optional ISO `YYYY-MM-DD` date (`NULL` if not selected), `children[].child_birth_date` maps to `family_children.birth_date`, and when `tentative_visit_date` is provided, `families.next_alert_at` is initialized to `tentative_visit_date` at `14:15 America/Costa_Rica` (otherwise `created_at + 72 hours` rounded to the next `14:15 America/Costa_Rica` window).

---

### B-6 [MEDIUM] Monthly Rhythm Letters Scheduling Ambiguity: Relative `+30 Days` Drip vs. Fixed Calendar-Month Festival Alignment (`AD-4.3` vs. `AD-7.3`)
- **Competing Units:**
  - **Unit A:** `POST /api/visit` Immediate Welcome Letter & Next-Slot Scheduler Story (`AD-4.3`)
  - **Unit B:** `/admin-hub/` Section 4 Monthly Rhythm / 10 Aspirational Letters Engine (`AD-7.3`)
- **How Both Obey the Spine Yet Diverge:**
  - `AD-4.3` states: *"Sends slot `0` (Carta 1 / Welcome Letter) from `aspirational_letters` in `families.preferred_locale` and schedules slot `1` in `letter_deliveries` according to the configured monthly cadence."*
  - `AD-7.3` states: *"`aspirational_letters` stores slot `0` (Carta 1 / Welcome Letter, triggered immediately on `/visit/`) plus slots `1..10` mapped to the school-year calendar months (Febrero through Noviembre/Diciembre, highlighting Maypole Dance, Enchanted Forest, Advent Spiral, Nativity Play), with bilingual `translations_jsonb` (`subject`, `body_markdown`) and configurable `send_cadence_days` (default `30` days / scheduled day of month)."*
  - **Unit A** schedules slot `1` (*Febrero*) for `NOW() + 30 days` regardless of the current calendar month (so a family inquiring in October receives the *February / Beginning of School Year* letter in November, right during the *Advent Spiral / Nativity Play*!).
  - **Unit B** schedules letters by `aspirational_letters.calendar_month` (`2..11`), skipping slot `1` if `CURRENT_DATE` is in October and queuing the next upcoming calendar month’s letter instead.
- **Exact AD Fix (`AD-4.3` & `AD-7.3`):**
  - Explicitly specify the scheduling rule in `AD-7.3`: Slot `0` (**Carta 1 / Welcome Letter**) always fires immediately (`t = 0`) upon `POST /api/visit`. Subsequent monthly letters (`slots 1..10`, each tagged with `calendar_month IN (2..11)`) follow a deterministic rule controlled by `site_config.letters_schedule_mode` (`"calendar_month"` default vs. `"sequential_drip"`): in `"calendar_month"` mode, the scheduler queues the active slot matching the next upcoming school-year `calendar_month` (spaced by at least `14` days after Slot `0`), whereas in `"sequential_drip"` mode it queues `slot_number + 1` at `+send_cadence_days` (`30` days).

---

## Summary Table of Required Spine Edits

| Finding ID | Severity | Target Section in `ARCHITECTURE-SPINE.md` | Exact Fix Required |
| --- | --- | --- | --- |
| **A-1** | **HIGH** | `AD-7`, `ERD`, `Repository Layout` | Specify that `002_five_chapter_and_admin_hub_spine.sql` alters existing `001` tables (`teacher_profiles`, `hub_resources`) and migrates `enquiries` → `families` + `family_children` so `001` and `002` compose cleanly. |
| **A-2** | **HIGH** | `AD-1`, `AD-5`, `Repository Layout` | Make `src/server/` the single canonical HTTP router backed by a dual-mode repository (PostgreSQL or `local-store.json`), with `scripts/dev-server.js` booting `src/server/` rather than duplicating routes in raw `node:http`. |
| **B-1** | **HIGH** | `AD-3.3`, `AD-7.4`, `Consistency Conventions` | Lock the exact inner `translations_jsonb.<en\|es>` property keys and matching HTML `data-slot-field` names for `school_grades`, `teacher_profiles`, `school_calendar_events`, `tuition_schedules`, `aspirational_letters`, and `hub_resources`. |
| **B-2** | **HIGH** | `AD-4.2`, `AD-7.2`, `ERD` | Reconcile `teacher_grade_assignments` between `AD-7.2` and the ERD, and separate system-owned `estimated_grade_id` (auto-recalculated by age cutoff) from educator-owned `assigned_grade_id` (1-click confirmed on grade split). |
| **B-3** | **HIGH** | `AD-6.2`, `AD-6.3` | Define the explicit `'visited'` → `'in_trial'` transition (setting `trial_end_date`), auto-append `'community_lots'` + trigger `LotRouter` when `visit_feedbacks.interested_in_lots = true`, and hold outbound 1-click alert emails in a 60-second outbox grace window so `[ Deshacer (Undo) ]` cancels them cleanly. |
| **B-4** | **HIGH** | `AD-5.1`, `AD-5.2`, `AD-5.3` | Update `/hub-gate/` (`POST /api/hub-unlock`) to accept `(hub_scope, email, password)` for `admin`, `parent`, and `teacher` roles and embed `{ user_id, hub_scope, session_version }` in the signed cookies. |
| **A-3** | **MEDIUM** | `AD-1.2`, `AD-3.1` | Require `src/config/routes.json` and `scripts/validate-blueprints.js` to enforce the Zero-Button Hero, Standalone `/faq/`, Sequential Chapter Footer, and `/admin-hub/` + `/visit/feedback/` routes. |
| **B-5** | **MEDIUM** | `AD-4.1`, `AD-6.1` | Add optional ISO `tentative_visit_date` (`YYYY-MM-DD`) and `notes` to the `POST /api/visit` payload in `AD-4.1`, mapping `children[].child_birth_date` → `family_children.birth_date` and initializing `families.next_alert_at` to `14:15 America/Costa_Rica`. |
| **B-6** | **MEDIUM** | `AD-4.3`, `AD-7.3` | Disambiguate monthly letter scheduling after immediate Slot `0` (**Carta 1**): define deterministic `"calendar_month"` alignment (Feb–Nov festival rhythm) vs. `"sequential_drip"` (`+30 days`). |
