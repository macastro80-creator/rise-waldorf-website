---
name: 'RISE Waldorf School Website (crwaldorf.org)'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'Static-First Server-Rendered Locked Blueprint Architecture (Layered Content & Pipeline Spine)'
scope: 'Phase 1 MVP Public Website, Visit Enquiry Pipeline, Hub Gates & Phase 2-4 Database Spine'
status: final
created: '2026-10-28'
updated: '2026-10-28'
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
  - FR-21
  - FR-22
  - FR-23
  - FR-24
  - FR-25
  - FR-26
  - FR-27
  - FR-28
sources:
  - '_bmad-output/planning-artifacts/prds/prd-RWS-2026-10-28/prd.md'
  - '_bmad-output/planning-artifacts/prds/prd-RWS-2026-10-28/addendum.md'
  - 'RISE_Website_Build_Brief.pdf'
companions:
  - '_bmad-output/planning-artifacts/architecture/architecture-RWS-2026-10-28/architecture-overview.html'
---

# Architecture Spine — RISE Waldorf School Website (`crwaldorf.org`)

## Design Paradigm

**Static-First Server-Rendered Locked Blueprint Architecture (Layered Content & Pipeline Spine)**

Every page on `crwaldorf.org` is built first as a standalone, semantic HTML5 + CSS3 (`tokens.css` custom properties) + progressive-enhancement vanilla JavaScript document (`src/pages/` + `src/components/` + `src/styles/`) that opens directly in a browser for rapid visual design review by Jesse and Alejandra. When the backend runtime attaches, a thin server layer (Node.js + Hono) hydrates those exact locked HTML5 templates (`data-slot` nodes) from validated JSONB blueprints and PostgreSQL records, pre-baking static HTML snapshots on publish while executing stateful flows (`POST /api/visit-enquiry`, Hub Gate session middleware, and Milestone 1C's Blueprint Editor) against the school's dedicated PostgreSQL instance on Coolify.

```mermaid
flowchart TD
  subgraph Presentation["1. Presentation & Static-First Templates (src/pages, src/components, src/styles)"]
    Tokens["tokens.css + components.css\n(Design System & WCAG Tokens)"]
    HTML["Semantic HTML5 Locked Templates\n(Standalone Browser Preview + data-slot Markers)"]
    ClientJS["Progressive-Enhancement Vanilla JS\n(Forms, Accordions, Tabs, Poster Video, Locale Hash)"]
  end

  subgraph Edge["2. HTTP Routing & Security Boundary (src/server/routes, src/server/middleware)"]
    Router["Bilingual Route & Redirect Resolver\n(page_key + locale: / and /es/)"]
    HubGate["Hub Gate Auth & Header Guard\n(Scoped HMAC Cookies, noindex, private no-store)"]
    SnapshotCache["Pre-Baked HTML Snapshot Cache\n(<50ms Public Page Delivery)"]
  end

  subgraph Domain["3. Domain Services & Blueprint Engine (src/domain)"]
    Hydrator["Blueprint Slot Hydrator & Publish Validator\n(Strips Inline Styles, Blocks Unapproved Fallbacks)"]
    EnquirySvc["Visit Enquiry & Spam Guard Service\n(Honeypot, >=2s Timer, Rate Limit, Idempotency)"]
    MediaSvc["Media Release & Derivative Pipeline\n(400w / 800w / 1600w WebP & AVIF + Release Check)"]
    NotifyWorker["Async SMTP Notification Worker\n(Out-of-Band Dispatch + >1h Unsent Health Alert)"]
  end

  subgraph Data["4. Persistence & Seed Substrate (src/db, seeds/)"]
    SeedJSON["Declarative Blueprints & Seed JSON\n(Milestones 1A-1B Baseline)"]
    Postgres[("School PostgreSQL 18\n(Isolated Coolify Prod & Staging DBs)")]
  end

  Tokens --> HTML
  ClientJS --> HTML
  HTML --> Hydrator
  Router --> SnapshotCache
  Router --> HubGate
  SnapshotCache --> Hydrator
  HubGate --> Hydrator
  Hydrator --> SeedJSON
  Hydrator --> Postgres
  Router --> EnquirySvc
  EnquirySvc --> Postgres
  EnquirySvc --> NotifyWorker
  NotifyWorker --> Postgres
  MediaSvc --> Postgres
```

## Invariants & Rules

### AD-1 — Dual-Mode Locked-Template Contract (Static Browser Preview + Server Slot Hydration) [ADOPTED]

- **Binds:** `FR-1`, `FR-2`, `FR-4` through `FR-15`, `FR-23`, `FR-25`
- **Prevents:** Visual drift between static HTML5 prototypes reviewed in the browser and server-rendered production pages, broken relative asset imports across `/`, `/<slug>/`, and `/es/<slug>/`, or editors injecting arbitrary HTML/CSS that breaks layout and `<= 2.5s` mobile LCP.
- **Rule:**
  1. The static web root `src/site/` contains standalone HTML5 pages (`src/site/index.html`, `src/site/<page-slug>/index.html`, `src/site/es/<page-slug>/index.html`) that render cleanly when served via any static server (`npx serve src/site` or `python3 -m http.server --directory src/site`) using root-relative asset paths (`/styles/tokens.css`, `/styles/base.css`, `/styles/components.css`, `/scripts/main.js`, `/scripts/forms.js`). Shared header/footer partials in `src/components/` are synchronized into `src/site/` via `scripts/sync-partials.js` during static prototyping and injected by the server hydrator in production.
  2. Scalar editable regions are marked with `data-slot="<section>.<field>"` corresponding to `src/blueprints/<page_key>.blueprint.json`. Variable-length entity lists (`teacher_profiles`, `job_openings`, `news_items`, `hub_resources`) use `data-slot-list="<collection>"` paired with an inline `<template data-slot-item>` prototype so the server hydrator clones the template's exact DOM classes without owning HTML markup in JavaScript.
  3. The server-side Blueprint Hydrator replaces only text, verified media attributes, or cloned `<template data-slot-item>` nodes; it never alters layout classes, wrapper tags, or CSS rules, and strips any `style="..."` or `<script>` tags from editor-supplied input on save and publish.
  4. Publishing or mutating any row in `page_revisions`, `teacher_profiles`, `job_openings`, `news_items`, `media_assets`, or `site_config` immediately invalidates and re-bakes affected HTML snapshots in `SnapshotCache` so public `GET` requests serve in `< 50ms` without stale entity data. For `/news/`, `SnapshotCache` additionally expires at `MIN(archive_at)` of upcoming items (and `src/scripts/main.js` evaluates `data-archive-at` ISO timestamps client-side) so expired events transition immediately to *Past Events & Archive*.

### AD-2 — Single Token & Component Source of Truth (`tokens.css` & Shared Partials) [ADOPTED]

- **Binds:** `FR-1`, `FR-2`, `FR-5`, `FR-24`, `FR-25`
- **Prevents:** Per-page CSS overrides, inaccessible color combinations with Dusty Rose (`#BD9490`), watercolor or handwritten script overlays behind body copy, or hardcoded school name/logo strings scattered across templates.
- **Rule:**
  1. All colors (`--color-warm-paper: #F4EFE4`, `--color-forest: #405747`, `--color-sage: #849477`, `--color-ochre: #C89B58`, `--color-terracotta: #B76F58`, `--color-muted-blue: #A7C0BE`, `--color-dusty-rose: #BD9490`), typography (`--font-display: 'Cormorant Garamond', Georgia, serif`; `--font-sans: 'Inter', system-ui, sans-serif` at `>= 1.125rem` / `18px`, line-height `1.65`, max-measure `65ch`; `--font-script` for marginalia), focus rings (`3px solid #405747` on light backgrounds, `3px solid #C89B58` on dark surfaces), and touch targets (`min-width: 48px; min-height: 48px`) are defined in `src/styles/tokens.css` and `src/styles/components.css`. Per-page `<style>` blocks and inline `style` attributes for theming are prohibited.
  2. `--color-dusty-rose` (`#BD9490`) is restricted to non-text decorative borders, dividers, and icon accents `[ASSUMPTION: Scoped to non-text accents until Jesse's final review]`; body and UI text on Warm Paper (`#F4EFE4`) uses Forest (`#405747`).
  3. Watercolor art assets and the `2KB` SVG paper-grain overlay render strictly as `aria-hidden="true"` decorative elements (dividers between `<section>` blocks, never behind paragraph text); handwritten script marginalia carries `aria-hidden="true"` when decorative.
  4. School brand name, light/dark SVG logo paths, and primary CTA URLs are parameterized in `src/config/site-config.json` (synced to the `site_config` database table) and injected into headers/footers from that single source.

### AD-3 — One-Language-Per-Page (`page_key` + `locale`) Routing & Anchor Parity [ADOPTED]

- **Binds:** `FR-3`, `FR-4` through `FR-12`, `FR-15`, `FR-28`
- **Prevents:** Mixing English and Spanish UI chrome on a single page, resetting visitors to `/` when switching languages, or coupling templates to hardcoded URL strings that prevent adding future locales.
- **Rule:**
  1. Every route maps to a canonical `(page_key, locale)` tuple in `src/config/routes.json`. English (`en`) resolves at root paths (`/`, `/waldorf-education/`, `/programs/`, `/our-teachers/`, `/rise-community/`, `/admissions-tuition/`, `/visit/`, `/work-with-us/`, `/news/`, `/privacy/`, `/parents-hub/`, `/teachers-hub/`) and Spanish (`es`) resolves under the `/es/` prefix (`/es/`, `/es/waldorf-education/`, `/es/visit/`, etc.) `[ASSUMPTION: Root EN + /es/ prefix convention]`.
  2. Every rendered page sets `<html lang="en">` or `<html lang="es">`, emits bidirectional `<link rel="alternate" hreflang="en|es|x-default" href="...">` tags, and renders 100% of header, footer, navigation, and form state strings from `src/locales/<locale>.json`.
  3. The header language switcher links directly to the paired route for the active `page_key`, and a progressive-enhancement listener in `src/scripts/main.js` appends any active `window.location.hash` (e.g., `#story` or `#role-grade-1-teacher`) to the language switcher `href` so visitors retain their exact scroll anchor across locales.

### AD-4 — Database-First Enquiry Persistence & Idempotent Async Notification Pipeline [ADOPTED]

- **Binds:** `FR-16`, `FR-17`, `FR-18`, `FR-26`, `FR-28`
- **Prevents:** Losing a prospective family's Visit Request when SMTP is slow or unreachable, creating duplicate database rows on mobile double-taps, or blocking mobile parents with puzzle CAPTCHAs.
- **Rule:**
  1. `POST /api/visit-enquiry` validates required fields (`parent_name`, `email`, `preferred_dates`), enforces frictionless server-side spam checks (empty honeypot field `website_url`, client-initialized dwell timer `elapsed_ms >= 2000` recorded on form load/first interaction so cached HTML snapshots remain compatible, and IP rate limit `<= 10 submissions / 15m`), and executes an atomic PostgreSQL transaction inserting into `enquiries` and `enquiry_events` (`ON CONFLICT (idempotency_key) DO NOTHING` returning the existing `reference_code` `RWS-YYYY-XXXX`) **before** returning the Saved-Success response.
  2. First-touch attribution (`first_landing_page`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`) is captured in `sessionStorage` on initial page entry and submitted as hidden fields with the enquiry. Newsletter opt-in (`opt_in_newsletters`) is an optional, unbundled checkbox recorded with `consent_version` and UTC timestamp.
  3. Admissions email dispatch runs asynchronously after the database commit `[ASSUMPTION: Out-of-band worker polls pending enquiries with exponential backoff]`. SMTP failure never fails the HTTP response to the parent; any enquiry with `notification_status != 'sent'` or unacknowledged after `60 minutes` triggers a warning state on `/_health/`.
  4. Authenticated hub feedback forms submit to `POST /api/hub-feedback` (requiring a valid `rws_parent_session` or `rws_teacher_session` cookie and storing feedback in `enquiries` with `pipeline_stage = 'closed'` and `enquiry_events.event_type = 'hub_feedback_submitted'`). Both `/visit/` and hub feedback forms implement the four mandatory Shared Screen states in HTML/CSS/JS (`validation`, `sending`, `saved-success` with `reference_code` and `.ics` download on `/visit/`, and `retryable-failure` backed by `sessionStorage` draft persistence). During Milestone 1A static preview, `src/site/scripts/forms.js` supports `?mock_state=validation|sending|success|error` so Jesse and Alejandra can inspect all four states in the browser.

### AD-5 — Cryptographically Isolated Hub Gate Sessions & Zero Shared Caching [ADOPTED]

- **Binds:** `FR-19`, `FR-20`, `FR-21`, `FR-22`, `FR-28`
- **Prevents:** Unlocking `/parents-hub/` granting access to `/teachers-hub/`, broken cookie scope on Spanish `/es/parents-hub/` and `/es/teachers-hub/` routes, private school schedules or Google links leaking into search engine indexes or proxy caches, or browser Back-button navigation exposing hub pages after clicking **Lock hub**.
- **Rule:**
  1. `/parents-hub/*` (including `/es/parents-hub/*`) and `/teachers-hub/*` (including `/es/teachers-hub/*`) use separate credential secrets (`PARENTS_HUB_PASSWORD_HASH`, `TEACHERS_HUB_PASSWORD_HASH` verified via `scrypt`/`Argon2id` on the server; never present in client bundles) and issue distinct HMAC-SHA256 signed cookies at `Path=/` so both English/Spanish routes and `/api/hub-lock` receive them:
     - Parents Hub cookie: `rws_parent_session` (`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=43200`, signed payload `hub_scope: "parent"`)
     - Teachers Hub cookie: `rws_teacher_session` (`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=43200`, signed payload `hub_scope: "teacher"`)
  2. Role check middleware strictly verifies both HMAC signature and the embedded `hub_scope` claim (`parent` for `/(es/)?parents-hub/*` vs `teacher` for `/(es/)?teachers-hub/*`); neither cookie is ever accepted for the other route tree. Failed password attempts are rate-limited to `<= 10 attempts / 15m / IP`.
  3. Unauthenticated requests render the shared **Hub Gate** password template while preserving the requested path and query in a validated same-origin `return_to` parameter.
  4. Every HTTP response for `/(es/)?parents-hub/*`, `/(es/)?teachers-hub/*`, `/c/*`, and all Staging routes emits `X-Robots-Tag: noindex, nofollow` and `<meta name="robots" content="noindex, nofollow">`. Every hub response additionally emits `Cache-Control: private, no-store, no-cache, must-revalidate` and is excluded from `sitemap.xml`.
  5. Clicking **Lock hub** submits `POST /api/hub-lock` (with `hub_scope` and `locale`), which clears the corresponding cookie (`Max-Age=0; Path=/`), revokes the session nonce, and redirects `303 See Other` to `/?hub_locked=1` (or `/es/?hub_locked=1`), displaying the session-closed confirmation banner; because hub pages carry `Cache-Control: no-store`, browser Back navigation forces a server round-trip that hits the locked **Hub Gate**.

### AD-6 — Canonical Entity Ownership & Publish Guardrails (Zero Unapproved Fallback) [ADOPTED]

- **Binds:** `FR-5`, `FR-7`, `FR-9`, `FR-10`, `FR-11`, `FR-13`, `FR-14`, `FR-15`, `FR-23`, `FR-25`
- **Prevents:** Teacher bios drifting between `/` and `/our-teachers/`, unapproved `"to be confirmed"` tuition cells or held job openings publishing live, unverified student photos appearing on public pages, expired events lingering as upcoming, or the 126 legacy WordPress drafts accidentally resolving.
- **Rule:**
  1. **Single Owner per Domain Entity:**
     - Teacher cards on both `/our-teachers/` and Home (`/`) read exclusively from `teacher_profiles` (`is_active = true`, `review_date` required).
     - Job roles on `/work-with-us/` read from `job_openings` filtered strictly by `status = 'approved_live' AND leadership_approved_by IS NOT NULL`, rendering inline with `#role-<role_slug>` deep-linkable accordions.
     - News & events on `/news/` read from `news_items` (`status = 'published'`), partitioned automatically at render/query time by comparing `archive_at` against UTC `NOW()` (`archive_at > NOW()` → *Upcoming / Current*; `archive_at <= NOW()` → *Past Events & Archive*).
     - Outbound Application links on `/admissions-tuition/` point to `/apply/` `[ASSUMPTION: Internal redirect wrapper logging an anonymous apply_outbound_click event before 302 redirecting to the configured Jotform URL]`.
  2. **Media Release & Derivative Gate:** No image asset may be referenced in a published revision unless its `media_assets` record has `photo_release_verified = true`, non-empty localized `alt_translations_jsonb`, and generated `400w`, `800w`, and `1600w` WebP/AVIF derivatives with explicit `width` and `height` attributes.
  3. **Zero Unapproved Fallback Validator:** The publish pipeline (`scripts/validate-blueprints.js` in Milestones 1A–1B and the Editing Area publish action in Milestone 1C) rejects any page or tuition table containing empty required slots or case-insensitive matches for `"to be confirmed"`, `"tbc"`, `"por confirmar"`, or `"lorem ipsum"`.
  4. **Default-Deny Routing & Legacy Redirects:** Only routes registered in `routes.json`, published `/c/:slug/` campaign rows, and active `HTTP 301` mappings in `redirects` (`/about/` → `/#story`, `/lets-connect/` → `/visit/`, `/our-school-2/` → `/`) resolve; all 126 legacy WordPress draft slugs remain offline and unmatched paths render the bilingual `404` Shared Screen (`HTTP 404`).

### AD-7 — Tenant Isolation, Zero-PII Funnel Telemetry & One-Way Prod→Staging Sync [ADOPTED]

- **Binds:** `FR-26`, `FR-27`, `FR-28`
- **Prevents:** Commingling school family enquiries with RISE real-estate sales data, capturing PII/cookies in analytics, or overwriting live parent enquiries when syncing content to Staging.
- **Rule:**
  1. Coolify Production and Protected Staging run separate PostgreSQL 18 instances (`rws_prod`, `rws_staging`) with independent credentials, completely isolated from any RISE real-estate database. Full school-owned CSV and JSON exports of `enquiries` and content tables are provided via `scripts/export-data.js`.
  2. `funnel_events` records only anonymous aggregate dimensions (`event_date`, `event_type`, `page_key`, `locale`, `utm_source`, `utm_campaign`, `viewport_class`); IP addresses, user-agent strings, cookies, names, and emails are never written to `funnel_events`.
  3. Environment synchronization (`scripts/sync-prod-to-staging.sh`) operates strictly one-way from Production to Staging and copies only content/configuration tables (`page_revisions`, `teacher_profiles`, `news_items`, `job_openings`, `media_assets`, `hub_resources`, `redirects`, `site_config`, `feature_flags`), explicitly excluding `enquiries` and `enquiry_events`. Staging-to-Production database dumps are prohibited.
  4. Automated daily `pg_dump` backups run with encrypted off-host storage (`RTO <= 4 hours`, `RPO <= 24 hours`), and `/_health/` exposes backup freshness, disk headroom, SSL status, and any unsent enquiry older than 1 hour.

```mermaid
flowchart LR
  subgraph AllowedDependencyDirection["Allowed Dependency Direction (Strict Top-Down)"]
    direction TB
    HTTP["src/server/routes + middleware\n(Hono HTTP Handlers, HubGate, Redirects)"]
    DOM["src/domain\n(Blueprint Hydrator, Enquiry, Media, Publish Validator)"]
    UI["src/pages + src/components + src/styles\n(Locked HTML5/CSS3/JS Templates)"]
    DB["src/db + seeds\n(PostgreSQL Queries, Migrations, Seed JSON)"]
    HTTP --> DOM
    HTTP --> UI
    DOM --> UI
    DOM --> DB
  end
```

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming (files, routes, slots, tables) | Directories & URL slugs: `kebab-case` (`/waldorf-education/`, `/admissions-tuition/`). CSS custom properties: `--<category>-<name>` in `tokens.css`. Component classes: BEM-lite `.rws-<block>__<element>--<modifier>`. Blueprint slot keys: `snake_case` (`hero.headline`, `tuition_table.rows`). Postgres tables & columns: `snake_case` plural tables (`enquiries`, `page_revisions`, `teacher_profiles`). |
| Data & formats (IDs, dates, receipts, envelopes, JSONB) | Primary keys: UUIDv7 (or UUIDv4 via `gen_random_uuid()`). Timestamps: `TIMESTAMPTZ` in UTC (`ISO-8601` strings on wire). Enquiry receipt codes: `RWS-YYYY-XXXX` (uppercase alphanumeric, unambiguous charset). JSON API responses: `{"ok": true, "data": ...}` or `{"ok": false, "error": ...}`. `translations_jsonb` is strictly keyed by locale code first (`"en"` and `"es"` objects containing field keys); `variants_jsonb` is keyed by width (`"400w"`, `"800w"`, `"1600w"`, each with `"webp"` and `"avif"` URLs, plus integer `"width"` and `"height"`). |
| State & cross-cutting (mutation, errors, logging, config, auth) | All content mutations append an immutable row in `page_revisions`; all enquiry lifecycle transitions append to `enquiry_events`. Client forms preserve non-sensitive text (`preferred_dates`, `question`) in `sessionStorage` under `rws_visit_draft_v1`. Structured JSON logs on server redact `email`, `parent_name`, and `question` outside the `enquiries` table. Secrets load strictly from environment variables (`process.env`). |
| Accessibility & responsive craft | Mandatory viewport verification widths: `360px`, `390px`, `768px`, and `1440px` plus `200%` browser zoom. Interactive elements enforce `>= 48x48px` hit areas and `3px` visible `:focus-visible` outlines. All animations wrap in `@media (prefers-reduced-motion: no-preference)`. |

## Stack

| Name | Version |
| --- | --- |
| HTML5 & CSS3 (Custom Properties, Grid, Subgrid) | Living Standard (2026) |
| Vanilla JavaScript (Progressive Enhancement) | ES2024 |
| Node.js (Active LTS Runtime) | v24.13.1 |
| Hono (HTTP Server & Middleware) | v4.13.14 |
| PostgreSQL (Dedicated Coolify Instance) | 18.6 |
| postgres (`porsager/postgres` SQL Client) | v3.4.5 |
| Sharp (WebP/AVIF Responsive Image Pipeline) | v0.33.5 |
| Nodemailer (Async SMTP Admissions Dispatch) | v6.10.0 |
| Playwright (Viewport, A11y, Zoom & Pre-Flight QA) | v1.64.1 |

## Structural Seed

### Deployment & Operational Topology (Coolify)

```mermaid
flowchart LR
  Visitor["Prospective Family / Parent / Teacher\n(360px-1440px Browser)"]
  DNS["crwaldorf.org DNS & TLS"]

  subgraph Coolify["School-Owned Coolify Host"]
    subgraph ProdEnv["Production Environment (Isolated)"]
      ProdApp["rws-web-prod\n(Node.js + Hono + Static Snapshot Cache)"]
      ProdDB[("PostgreSQL 18\nrws_prod")]
      ProdWorker["Async SMTP & Backup Cron"]
    end

    subgraph StageEnv["Protected Staging Environment (Basic Auth + noindex)"]
      StageApp["rws-web-staging\n(Includes /_specimen/ & Preview)"]
      StageDB[("PostgreSQL 18\nrws_staging")]
    end
  end

  SMTP["School SMTP / Workspace Relay"]
  BackupStore[("Encrypted Daily Backup Storage\n(RTO 4h / RPO <=24h)")]

  Visitor --> DNS --> ProdApp
  ProdApp --> ProdDB
  ProdApp --> ProdWorker
  ProdWorker --> SMTP
  ProdWorker --> BackupStore
  ProdDB -. "One-Way Sanitized Content Sync\n(Excludes enquiries)" .-> StageDB
  StageApp --> StageDB
```

### Core Entity ERD (Phase 1 Active + Phase 2–4 Pre-Planted Spine)

```mermaid
erDiagram
  ENQUIRIES ||--o{ ENQUIRY_EVENTS : "records lifecycle"
  MEDIA_ASSETS ||--o{ TEACHER_PROFILES : "provides verified photo"
  PAGE_REVISIONS }o--|| SITE_CONFIG : "reads global brand tokens"

  ENQUIRIES {
    uuid id PK
    string reference_code UK
    string idempotency_key UK
    string parent_name
    string email
    string preferred_dates
    text question
    string child_age_range
    string locale
    string first_landing_page
    string utm_source
    string utm_medium
    string utm_campaign
    string utm_term
    string utm_content
    boolean opt_in_newsletters
    string consent_version
    string notification_status
    timestamptz acknowledged_at
    string pipeline_stage
    string warmth_rating
    uuid owner_id
    date next_action_date
    jsonb ai_profile_summary_json
    timestamptz created_at
  }

  ENQUIRY_EVENTS {
    uuid id PK
    uuid enquiry_id FK
    string event_type
    string actor
    jsonb metadata_json
    timestamptz occurred_at
  }

  PAGE_REVISIONS {
    uuid id PK
    string page_key
    string locale
    string slug
    jsonb slots_jsonb
    string status
    string leadership_approved_by
    string published_by
    timestamptz published_at
  }

  TEACHER_PROFILES {
    uuid id PK
    string slug UK
    string name
    jsonb translations_jsonb
    uuid photo_asset_id FK
    date review_date
    boolean is_active
  }

  MEDIA_ASSETS {
    uuid id PK
    string file_key UK
    jsonb variants_jsonb
    jsonb alt_translations_jsonb
    boolean photo_release_verified
    string photo_release_reference
  }

  NEWS_ITEMS {
    uuid id PK
    string slug UK
    jsonb translations_jsonb
    string editor_name
    timestamptz archive_at
    string status
  }

  JOB_OPENINGS {
    uuid id PK
    string role_slug UK
    jsonb translations_jsonb
    string status
    string leadership_approved_by
  }

  HUB_RESOURCES {
    uuid id PK
    string hub_scope
    string category
    string grade_band
    jsonb translations_jsonb
    string external_url
    string owner_name
  }

  REDIRECTS {
    string source_path PK
    string target_path
    int status_code
    boolean is_active
  }

  FUNNEL_EVENTS {
    date event_date
    string event_type
    string page_key
    string locale
    string utm_source
    string viewport_class
  }

  SITE_CONFIG {
    string config_key PK
    jsonb config_value
  }

  FEATURE_FLAGS {
    string flag_key PK
    boolean is_enabled
    timestamptz updated_at
  }
```

### Repository Layout (Static-First + Server Hydration)

```text
rise-waldorf-website/
  src/
    site/                       # Static web root (serve directly via `npx serve src/site` for instant browser review)
      styles/
        tokens.css              # Single source of design tokens (Warm Paper, Forest, Sage, Ochre, Terracotta, Muted Blue, Dusty Rose)
        base.css                # Reset, typography (Cormorant Garamond + Inter >=18px), paper grain, print rules
        components.css          # Shared components (header, footer, hero, story-block, card-grid, teacher-card, accordion, cta-band, forms, hub-cards)
      scripts/
        main.js                 # Progressive enhancement: mobile nav, locale #hash switcher, accordion, grade tabs (localStorage), poster-first video
        forms.js                # Shared Screen 4-state form controller, sessionStorage draft persistence, UTM session tracker, static ?mock_state preview
      _specimen/index.html      # Living design token & component specimen page for Jesse's visual QA
      index.html                # Home (/) [EN]
      waldorf-education/index.html
      programs/index.html
      our-teachers/index.html
      rise-community/index.html
      admissions-tuition/index.html
      visit/index.html
      work-with-us/index.html
      news/index.html
      privacy/index.html
      parents-hub/index.html
      teachers-hub/index.html
      hub-gate/index.html       # Shared Screen: Password entry gate
      404/index.html            # Shared Screen: Branded bilingual 404
      c/sample-campaign/index.html # Campaign Landing Page template (noindex)
      es/                       # Spanish (/es/*) localized pages with 1:1 structural parity
    components/                 # Canonical HTML partials synced into src/site/ via scripts/sync-partials.js
      header.html
      footer.html
      cta-band.html
      hub-topbar.html
    blueprints/                 # Declarative slot schemas per page_key
    locales/                    # UI chrome dictionaries (en.json, es.json)
    config/
      site-config.json          # Parameterized school_name, logos, contact & CTA targets
      routes.json               # Canonical page_key <-> EN/ES path mapping & legacy 301 redirects
    server/                     # Thin Hono server runtime (attached after static markup review)
      index.js
      middleware/               # hub-gate.js, security-headers.js, redirects.js
      routes/                   # public.js, visit-enquiry.js, hub.js, admin-editor.js, health.js
    domain/                     # Blueprint hydrator, publish validator, enquiry service, media derivative pipeline
    db/                         # SQL migrations (001_initial_spine.sql) & query modules
  seeds/                        # Approved EN/ES seed JSON for pages, teachers, news, jobs, and hub resources
  scripts/                      # sync-partials.js, validate-blueprints.js, export-data.js, sync-prod-to-staging.sh, preflight-verify.js
  tests/                        # Playwright viewport (360/390/768/1440), 200% zoom, Hub Gate isolation & enquiry state tests
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Design Tokens, Typography & Reusable Components (`FR-1`, `FR-2`, `FR-24`) | `src/styles/tokens.css`, `src/styles/components.css`, `src/components/`, `src/pages/_specimen/` | `AD-1`, `AD-2` |
| Bilingual One-Language-Per-Page Routing & Language Toggle (`FR-3`) | `src/config/routes.json`, `src/locales/`, `src/scripts/main.js`, `src/server/routes/public.js` | `AD-3` |
| Public Core Storytelling & Admissions Pages (`FR-4`..`FR-10`) | `src/pages/*/index.html`, `src/pages/es/*/index.html`, `src/blueprints/`, `seeds/` | `AD-1`, `AD-2`, `AD-3`, `AD-6` |
| Supporting Routes: News, Privacy, `/apply/`, `/c/:slug/`, Redirects & `404` (`FR-11`..`FR-15`) | `src/pages/news/`, `src/pages/privacy/`, `src/pages/c/`, `src/pages/404/`, `src/server/middleware/redirects.js` | `AD-1`, `AD-3`, `AD-6` |
| Visit the School Form, 4 Shared States & Postgres Enquiry Pipeline (`FR-16`..`FR-18`) | `src/pages/visit/`, `src/scripts/forms.js`, `src/server/routes/visit-enquiry.js`, `src/domain/enquiry.js` | `AD-4` |
| Protected Parents Hub, Teachers Hub & Hub Gate Isolation (`FR-19`..`FR-22`) | `src/pages/hub-gate/`, `src/pages/parents-hub/`, `src/pages/teachers-hub/`, `src/server/middleware/hub-gate.js` | `AD-5` |
| Locked-Layout Editing Area, Media Releases & Revision Restore (`FR-23`) | `src/server/routes/admin-editor.js`, `src/domain/hydrator.js`, `src/domain/media.js` | `AD-1`, `AD-6` |
| Mobile Speed (`<=2.5s` LCP), Responsive Images & Viewports (`FR-25`) | `src/domain/media.js`, `src/server/routes/public.js` (`SnapshotCache`), `src/styles/` | `AD-1`, `AD-2`, `AD-6` |
| Data Ownership, Zero-PII Analytics, Backups & Pre-Flight Cutover Gate (`FR-26`..`FR-28`) | `src/db/migrations/`, `src/server/routes/health.js`, `scripts/sync-prod-to-staging.sh`, `scripts/preflight-verify.js` | `AD-7` |

## Deferred

- **Milestone 1C Editing Area UI ergonomics & rich-diff layout:** Deferred until Milestone 1A/1B static and public page templates pass Jesse's visual sign-off; `AD-1` and `AD-6` already lock the `data-slot` schema and `page_revisions` storage contract so the editor UI cannot cause page templates to diverge.
- **Phase 2 CRM Kanban UI, Funnel Charts & Newsletter Drip Scheduler:** Deferred to Phase 2 (Weeks 10–14); the required `enquiries` columns (`pipeline_stage`, `warmth_rating`, `owner_id`, `next_action_date`), `enquiry_events` ledger, `opt_in_newsletters` consent fields, and `funnel_events` schema are already planted in Phase 1 (`AD-4`, `AD-7`).
- **Phase 3 Individual Parent & Teacher Account Authentication:** Deferred to Phase 3 (Weeks 12–18) pending leadership policy on individual account tracking; `AD-5` scopes session middleware cleanly so shared password verification can swap to per-user session tokens without changing `/parents-hub/` or `/teachers-hub/` templates.
- **Phase 4 Social Calendar Silent-Mode Agent & WhatsApp Enquiry Agent:** Deferred to Phase 4 (Weeks 16–18) after Phase 2 CRM proves out; `page_revisions` and `teacher_profiles` already store structured bilingual JSONB suitable for grounded retrieval.
