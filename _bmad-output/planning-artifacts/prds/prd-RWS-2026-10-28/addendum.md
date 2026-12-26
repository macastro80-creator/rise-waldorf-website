---
title: "RISE Waldorf School Website (crwaldorf.org) — Technical & Architectural Addendum"
parent_prd: "prd.md"
status: final
created: 2026-10-28
updated: 2026-10-28
---

# Addendum: Technical Spine, Blueprint CMS & Phase 2–4 Foundations

*This addendum preserves architectural decisions, data-model primitives, operational scripts, and Phase 2–4 roadmap context surfaced in [RISE_Website_Build_Brief.pdf](file:///Users/alejandracastro/Desktop/RWS/RISE_Website_Build_Brief.pdf) and the brainstorming synthesis ([.memlog.md](file:///Users/alejandracastro/Desktop/RWS/_bmad-output/brainstorming/brainstorm-rise-waldorf-website-2026-10-28/.memlog.md)) for downstream use by `bmad-architecture`, `bmad-ux`, and `bmad-create-epics-and-stories`.*

---

## 1. Architectural Spine: Server-Rendered HTML5 + Locked Slot Blueprints

- **Zero Page-Builder / Zero Heavy SPA Lock-In:**
  - The public website is built in semantic HTML5, CSS3 (`tokens.css` custom properties), and progressive-enhancement vanilla JavaScript backed by a lightweight server runtime and Postgres on Coolify.
  - Every **Core Page** is modeled as a deterministic function of `(Locked HTML5 Template + Validated JSONB Slot Record + Locale Code)`.
- **Declarative Page Blueprints:**
  - Each page template defines a declarative slot schema (e.g., `home.blueprint.json` specifies `hero`, `school_story`, `head_heart_hands`, `campus_glimpse`, `teacher_voices`, `community_highlights`, `visit_cta`).
  - In Milestones 1A–1B (Public Website First), pages render directly from seeded JSON/database slot records; in Milestone 1C, a single generic Blueprint Editor renders form fields, character limits, side-by-side EN/ES translation diff badges, and preview controls directly from those blueprints without building 10 separate custom admin screens.
- **Pre-Baked Static Snapshot Caching on Publish:**
  - Public pages are pre-rendered or cached in memory/disk on publish so public requests serve in `< 50ms` with zero database query overhead on page load, easily clearing the `<= 2.5s` mobile LCP target (`FR-25`).
- **Automated Image Ingestion & Derivative Pipeline:**
  - Image uploads are validated against `media_assets` release records and automatically resized into `400w`, `800w`, and `1600w` WebP/AVIF `<picture>` sets with explicit `width`/`height` aspect-ratio boxes so raw DSLR campus photos never degrade mobile LCP or CLS.

---

## 2. Phase 1 Postgres Schema Primitives (Built to Support Phases 2–4 Without Rewrites)

To prevent painful database migrations when Phases 2, 3, and 4 begin—and to support future additional languages (`FR-3`) and full CSV/JSON data exports (`FR-26`)—the Phase 1 Postgres schema plants six clean primitives isolated in the school's dedicated database:

1. **`enquiries` & `enquiry_events` (Supports Phase 1 Visit Capture + Phase 2 CRM Kanban):**
   - **Phase 1 Active Columns:** `id` (UUID), `reference_code` (human-readable receipt code, e.g., `RWS-2026-XXXX`), `idempotency_key` (unique), `parent_name`, `email`, `preferred_dates`, `question`, `child_age_range` (nullable), `locale` (`en` | `es` | extensible), `first_landing_page`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `opt_in_newsletters` (boolean), `consent_version`, `notification_status` (`pending` | `sent` | `failed_retrying`), `acknowledged_at` (nullable), `created_at`.
   - **Pre-Planted Nullable Phase 2 CRM Columns:** `pipeline_stage` (default `'new'`, enum: `new`, `contacted`, `qualified`, `visit`, `application`, `enrolled`, `future`, `closed`), `warmth_rating` (`hot` | `warm` | `cold`), `owner_id`, `next_action_date`, `ai_profile_summary_json`.
   - **`enquiry_events` Ledger:** Append-only timeline (`enquiry_id`, `event_type`, `actor`, `metadata_json`, `occurred_at`) recording submission, email notification dispatch, and future Phase 2 CRM stage movements.
2. **`page_revisions` & `teacher_profiles` (Supports Phase 1 Content + Phase 4 AI Grounding):**
   - `page_revisions`: `id`, `page_key` (e.g., `'home'`, `'waldorf-education'`), `locale` (`'en'` | `'es'` | extensible), `slug`, `slots_jsonb` (structured content blocks with `last_approved_at` metadata), `status` (`'draft'` | `'published'` | `'archived'`), `leadership_approved_by`, `published_by`, `published_at`, `change_summary`.
   - `teacher_profiles`: `id`, `slug`, `name`, `translations_jsonb` (keyed by `locale`: `{ "en": { "role": "...", "bio": "...", "voice_quote": "..." }, "es": { ... } }`), `photo_asset_id` (FK to `media_assets`), `review_date`, `is_active`.
3. **`news_items`, `job_openings` & `media_assets` (Supports Phase 1 Supporting Routes & Governance):**
   - `news_items`: `id`, `slug`, `translations_jsonb` (keyed by `locale`: title, summary, body), `editor_name`, `event_date` (nullable), `archive_at` (timestamp driving automatic transition from Upcoming to Archive per `FR-11`), `status` (`'draft'` | `'published'` | `'archived'`), `published_at`.
   - `job_openings`: `id`, `role_slug` (drives `#role-{slug}` anchor hash per `FR-10`), `department`, `translations_jsonb` (keyed by `locale`: title, summary, full description, application instructions), `status` (`'draft'` | `'held'` | `'approved_live'`), `leadership_approved_by`, `updated_at`.
   - `media_assets`: `id`, `file_key`, `variants_jsonb` (`400w`, `800w`, `1600w` WebP/AVIF URLs, width, height), `alt_translations_jsonb` (keyed by `locale`), `caption_translations_jsonb`, `photo_release_verified` (boolean, required `true` before public page publish per `FR-23`), `photo_release_reference`, `uploaded_by`, `created_at`.
4. **`hub_resources` (Supports Phase 1 Hub Gates + Phase 3 Granular Panels):**
   - `id`, `hub_scope` (`'parent'` | `'teacher'`), `category` (`'quick_task'` | `'look_ahead'` | `'classroom'` | `'subject'` | `'staff_admin'` | `'classroom_needs'` | `'resource_card'`), `grade_band` (`'all'` | `'kindergarten'` | `'grades_1_2'` | `'grades_3_4'` | `'grades_5_6'`), `translations_jsonb` (keyed by `locale`: title, subtitle, badge), `external_url`, `owner_name`, `last_verified_at`.
5. **`redirects` & `funnel_events` (Supports Legacy Migration + Phase 2 Funnel Dashboard):**
   - `redirects`: `source_path` (`/about/`, `/lets-connect/`, `/our-school-2/`, plus audited legacy URLs), `target_path` (`/#story`, `/visit/`), `status_code` (`301`), `is_active`.
   - `funnel_events`: Cookieless, zero-PII append-only counter (`event_date`, `event_type` [`page_view`, `visit_cta_click`, `visit_form_start`, `visit_form_submit`, `apply_outbound_click`], `page_key`, `locale`, `utm_source`, `utm_campaign`, `viewport_class`).
6. **`feature_flags` & `site_config` (Supports Parameterized Brand Tokens & Phased Rollout):**
   - `site_config`: Central key-value store for `school_name`, `logo_svg_light`, `logo_svg_dark`, `visit_recipient_emails`, and `admissions_sla_hours` so leadership decisions update site-wide in seconds (`FR-1`).
   - `feature_flags`: Server-side toggles (`enable_editing_area`, `enable_crm_kanban`, `enable_individual_hub_logins`, `enable_whatsapp_agent`) keeping post-MVP capabilities safely gated.

---

## 3. UX, Craft & Operational Enhancements from Brainstorming

- **Waldorf Sensory Craft & Living Pedagogy:**
  - Use a lightweight `2KB` SVG `feTurbulence` paper-grain overlay (`3%` opacity) over Warm Paper (`#F4EFE4`) and `4` modular SVG/WebP watercolor section dividers in Sage (`#849477`), Ochre (`#C89B58`), and Terracotta (`#B76F58`) placed strictly between sections (never behind body text).
  - Surface a clear *"Grades Currently Offered"* indicator on **Home**, **Waldorf Education**, and **Programs** alongside the Botanical Field Guide-style 8-year Waldorf curriculum progression (`FR-5`).
  - Shift subtle section accents across *Head* (Muted Blue `#A7C0BE`), *Heart* (Terracotta `#B76F58`), and *Hands* (Sage `#849477`) on `/waldorf-education/`.
- **Resilient Mobile Form UX & Admissions Ergonomics on `/visit/`:**
  - Save non-sensitive in-progress form fields (`preferred_dates`, `question`) in `sessionStorage` so a mobile browser refresh on spotty Costa Rica cellular signal never loses a parent's typed message.
  - Include a 1-click pre-filled `mailto:` / WhatsApp quick-reply link in the Admissions notification email alongside the family's browsing `locale`, `first_landing_page`, and UTM source.
- **Hub Gate Ergonomics & Print Readiness:**
  - Preserve the `return_to` deep-link path across `/parents-hub/` and `/teachers-hub/` password unlock.
  - Remember a teacher's last-selected grade tab in `localStorage` on `/teachers-hub/`.
  - Display a reassuring *"Hub locked—your session is closed on this device"* banner when returning to `/` after clicking **Lock hub**.
  - Include an `@media print` stylesheet so weekly menus, calendars, and class schedules print cleanly on a single page.
- **Staging QA & Release Operations:**
  - Ship a `/_specimen/` living component & token specimen page on Protected Staging during Milestone 1A so Jesse can review typography, Warm Paper contrast, and responsive breakpoints early.
  - Provide a private `/_health/` endpoint and admin status card showing last Postgres backup timestamp, disk space, email notification queue health (flagging any enquiry unsent/unacknowledged `> 1 hour`), and SSL status.
  - Maintain a one-way sanitized Prod → Staging content sync script that copies published page/resource tables while stripping family `enquiries` and never pushing database dumps from Staging to Production.

---

## 4. Proposed 18-Week Timeline Reference (From Build Brief Slide 9)

*Working estimates from the Build Brief for Alejandra to confirm or adjust:*

| Phase | Weeks | Alejandra Builds | Jesse / School Delivers | Gate to Move On |
| :--- | :---: | :--- | :--- | :--- |
| **0. Setup** | Wk 1 | Repository, Coolify staging & production, Postgres, scheduled backups, protected staging. | School-owned GitHub, Coolify & DNS access. Final logo and school name. | Sample change reaches staging; restore tested. |
| **1. Prototype** | Wk 2–3 | Design tokens & components. Home, one bilingual content pattern, Visit flow, one hub section. | Final mockups, English copy for Home & Visit, review against design. | Jesse accepts look, editing approach & enquiry behavior. |
| **1. Public Site** | Wk 4–7 | Remaining pages, editing area, language switching, redirect map, Privacy & shared screens (plus static `/c/{slug}/` campaign template `[ASSUMPTION: A6]`). | Approved copy, photography, teacher bios. Translator delivers Spanish. | Content approved by school leadership. |
| **1. Launch Readiness** | Wk 8–9 | QA, accessibility, speed, analytics, migration, restore drill, DNS cutover. | Live test enquiry; sign-off from leadership & admissions. | Launch checklist passes. |
| **2. Campaign + CRM** | Wk 10–14 | UTM dashboard, CRM Kanban, visits calendar & reports, newsletters & drip. | Admissions owner defines stages & follow-up; consent process. | Works end to end with real enquiries. |
| **3. Panels** | Wk 12–18 | Redesigned parent & teacher panels, protected or `noindex` per page. | Resource inventory, owners, password policy. | Parents & teachers finish daily tasks. |
| **4. Advanced** | Wk 16–18 | Social calendar agent (silent mode), WhatsApp agent, monitoring, AI recommendations. | Recurring use & privacy basis. | Only after Phase 2 proves out. |
