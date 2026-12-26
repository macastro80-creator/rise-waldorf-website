# Adversarial Architecture Review — `ARCHITECTURE-SPINE.md`

- **Target:** `_bmad-output/planning-artifacts/architecture/architecture-RWS-2026-10-28/ARCHITECTURE-SPINE.md`
- **Lens:** Adversarial Reviewer (Two-Builder Incompatibility Attack)
- **Date:** 2026-10-28
- **Verdict:** **CHANGES REQUIRED** (5 concrete incompatibilities discovered where two builders can obey every AD to the letter and still produce a broken integration)

---

## Executive Summary

The Architecture Spine establishes a clear static-first, server-hydrated paradigm with well-bounded data ownership and security guardrails. However, when tested adversarially by pairing independent Epic/Story builders who follow `AD-1` through `AD-7` literally, **five cross-boundary seams fail at integration time**:

1. **`[CRITICAL]` `SnapshotCache` Pre-Baking (`AD-1.4`) vs. Dynamic Entity Tables & `NOW()` Event Partitioning (`AD-6.1`):** Serving public `GET` requests strictly from pre-baked HTML snapshots freezes `/news/` `archive_at <= NOW()` partitioning at publish time and leaves mutations to `teacher_profiles`, `job_openings`, `news_items`, and `site_config` serving stale HTML indefinitely.
2. **`[HIGH]` Hub Cookie `Path` Scope (`AD-5.1`) vs. Spanish `/es/*` Hub Routes (`AD-3.1`) & `POST /api/hub-lock` (`AD-5.5`):** Cookies scoped to `Path=/parents-hub` and `Path=/teachers-hub` are withheld by browsers on `/es/parents-hub/`, `/es/teachers-hub/`, and `POST /api/hub-lock`, breaking Spanish hub login (infinite gate loop) and breaking the Lock Hub endpoint.
3. **`[HIGH]` Static Preview File Server & Relative Asset Paths (`AD-1.1`) vs. Repository Layout & Shared Partials (`AD-2.4`):** Running `npx serve src/pages` cannot resolve `src/styles/` or `src/scripts/` outside `src/pages/`, relative paths (`assets/styles/...`) break across root (`/`), depth-1 (`/visit/`), and depth-2 (`/es/visit/`) directories, and native HTML5 has no browser-native include for `src/components/header.html`.
4. **`[MEDIUM]` Pre-Baked Static `GET /visit/` (`AD-1.4`) vs. Signed Form-Render Timestamp (`AD-4.1`) & Unspecified Hub Feedback Endpoint (`AD-4.4`):** A pre-baked HTML snapshot cannot embed a per-request signed render timestamp without either a client fetch or dynamic injection, and hub feedback forms share `AD-4.4` states but cannot post to `POST /api/visit-enquiry` (which mandates `preferred_dates`).
5. **`[MEDIUM]` Scalar `data-slot` Hydration (`AD-1.2–1.3`) vs. Repeating Collection Markup & JSONB Schemas (`AD-6.1–6.2`):** The spine prohibits `hydrator.js` from owning layout classes/wrappers (`AD-1.3`), yet defines no DOM repeater item-template convention (e.g., `data-slot-item`) or canonical JSONB shape for `translations_jsonb` and `variants_jsonb`.

---

## Detailed Adversarial Findings

### Finding 1 `[CRITICAL]` — Pre-Baked `SnapshotCache` (`AD-1.4`) Freezes Time-Based `/news/` Partitioning and Orphans Entity-Table Mutations (`AD-6.1`)

- **Rules Obeyed:**
  - **Builder A (Blueprint Publisher & `SnapshotCache` — `src/domain/hydrator.js`, `src/server/routes/public.js`):** Follows `AD-1 Rule 4` literally: *"Publishing a revision writes a pre-baked HTML snapshot to disk/memory cache (`SnapshotCache`) so public `GET` requests serve without runtime database queries."* Builder A keys `SnapshotCache` by `(page_key, locale)` and writes snapshots whenever a `page_revisions` row transitions to `published`.
  - **Builder B (Domain Entities & News Partitioning — `src/domain/`, `src/db/`):** Follows `AD-6 Rule 1` literally:
    - Queries `teacher_profiles` (`is_active = true`) for `/` and `/our-teachers/`.
    - Queries `job_openings` (`status = 'approved_live'`) for `/work-with-us/`.
    - Queries `news_items` (`status = 'published'`) for `/news/`, *"partitioned automatically at render/query time by comparing `archive_at` against UTC `NOW()` (`archive_at > NOW()` → Upcoming / Current; `archive_at <= NOW()` → Past Events & Archive)"*.
- **How They Clash in Production:**
  1. **Frozen `NOW()` on `/news/`:** Because public `GET /news/` serves the pre-baked HTML file from `SnapshotCache` with zero runtime queries (`AD-1.4`), `"at render/query time"` only happens when a `page_revisions` row for `news` is published. When an Open House event's `archive_at` timestamp passes at midnight, `/news/` continues displaying the expired event under *Upcoming / Current* forever unless an admin manually republishes the page revision.
  2. **Orphaned Entity Updates:** When an admin updates a teacher bio in `teacher_profiles`, approves a job in `job_openings`, publishes a post in `news_items`, or updates a CTA URL in `site_config`, no `page_revisions` row was published. Builder A's `SnapshotCache` continues serving the old pre-baked HTML for `/`, `/our-teachers/`, `/work-with-us/`, `/news/`, and their `/es/*` counterparts.
- **Required Spine Fix:**
  - Define an explicit **`SnapshotCache` Re-Bake & Invalidation Rule** in `AD-1` / `AD-6`:
    1. Any mutation to `teacher_profiles`, `job_openings`, `news_items`, `media_assets`, or `site_config` must trigger a synchronous re-bake of dependent `(page_key, locale)` snapshots (or invalidate `SnapshotCache` so the next `GET` re-hydrates and caches).
    2. For `news_items.archive_at`, either trigger a scheduled re-bake when the next upcoming `archive_at` boundary crosses `NOW()` (via the background worker/cron) or enforce a bounded cache TTL (e.g., `max-age=300` / 5-minute snapshot refresh) on `/news/` and `/es/news/`.

---

### Finding 2 `[HIGH]` — Hub Session Cookie `Path` Scope (`AD-5.1`) Breaks Spanish Hub Routes (`/es/parents-hub/`, `/es/teachers-hub/`) and `POST /api/hub-lock` (`AD-3.1`, `AD-5.5`)

- **Rules Obeyed:**
  - **Builder A (Bilingual Router & Hub UI — `src/config/routes.json`, `src/components/hub-topbar.html`):** Follows `AD-3 Rule 1` and `AD-5 Rule 5`: serves English hubs at `/parents-hub/` and `/teachers-hub/`, Spanish hubs at `/es/parents-hub/` and `/es/teachers-hub/`, and wires the **Lock hub** button to `POST /api/hub-lock`.
  - **Builder B (Hub Gate Auth Middleware — `src/server/middleware/hub-gate.js`):** Follows `AD-5 Rule 1` literally:
    - Sets `rws_parent_session` with `HttpOnly; Secure; SameSite=Lax; Path=/parents-hub; Max-Age=43200`.
    - Sets `rws_teacher_session` with `HttpOnly; Secure; SameSite=Lax; Path=/teachers-hub; Max-Age=43200`.
- **How They Clash in Production:**
  1. **Infinite Password Loop on Spanish Hubs:** Per RFC 6265 §5.1.4, a cookie with `Path=/parents-hub` only matches request paths starting with `/parents-hub`. When a parent unlocks the gate from `/es/parents-hub/` and is redirected to `GET /es/parents-hub/`, the browser **does not send `rws_parent_session`**. `hub-gate.js` sees an unauthenticated request and renders the password gate again infinitely.
  2. **Broken `POST /api/hub-lock`:** When an authenticated parent on `/parents-hub/` clicks **Lock hub**, the browser sends `POST /api/hub-lock`. Because `/api/hub-lock` does not start with `/parents-hub` or `/teachers-hub`, the browser **withholds both session cookies**. The server cannot identify which session nonce to revoke (`AD-5.5`) or whether to clear the parent or teacher cookie.
- **Required Spine Fix:**
  - In `AD-5 Rule 1`, set `Path=/` on both `rws_parent_session` and `rws_teacher_session` (while keeping distinct cookie names and cryptographic `hub_scope: 'parent' | 'teacher'` claims enforced by `hub-gate.js` on `/parents-hub/*`, `/es/parents-hub/*`, `/teachers-hub/*`, and `/es/teachers-hub/*`), **or** move lock endpoints under the hub path and issue locale-aware paths. Setting `Path=/` with distinct cookie names + signed `hub_scope` claim preserves 100% of the cryptographic isolation while allowing `/es/*` routes and `POST /api/hub-lock` to receive the cookie.

---

### Finding 3 `[HIGH]` — Static Browser Preview (`AD-1.1`) Clashes with Repository Directory Layout and Shared HTML Partials (`AD-2.4`)

- **Rules Obeyed:**
  - **Builder A (Milestone 1A Static Page Builder — `src/pages/**/index.html`):** Follows `AD-1 Rule 1` literally: places pages at `src/pages/index.html` (depth 0), `src/pages/visit/index.html` (depth 1), and `src/pages/es/visit/index.html` (depth 2), links `assets/styles/tokens.css` and `assets/scripts/main.js`, and runs `npx serve src/pages` for Jesse's browser review.
  - **Builder B (Design System & Component Builder — `src/styles/`, `src/scripts/`, `src/components/`):** Follows the **Repository Layout** and `AD-2 Rule 4`: places CSS in `src/styles/tokens.css`, JS in `src/scripts/main.js`, shared partials in `src/components/header.html` / `footer.html`, and brand config in `src/config/site-config.json`.
- **How They Clash in Production:**
  1. **Broken Static Preview Asset Paths:** When `npx serve src/pages` runs, `src/styles/` and `src/scripts/` live *outside* the served root (`src/pages/`) and are unreachable (HTTP 404). Even if served from `src/`, a relative string like `assets/styles/tokens.css` fails across 3 different nesting depths (`src/pages/index.html` vs `src/pages/visit/index.html` vs `src/pages/es/visit/index.html`).
  2. **Un-rendered HTML Partials in Static Preview:** Browser-native HTML5 has no built-in partial inclusion for `src/components/header.html` or `src/config/site-config.json`. If Builder A leaves `<div data-component="header"></div>` for the server hydrator, Milestone 1A static preview has no header, navigation, or footer. If Builder A copy-pastes the header into 28 HTML files, it violates `AD-2 Rule 4` (single source of truth).
- **Required Spine Fix:**
  - In `AD-1 Rule 1` and Repository Layout:
    1. Serve static preview from the `src/` root (`npx serve src`) or via a zero-dependency dev/build sync script, using root-relative paths (`/styles/tokens.css`, `/scripts/main.js`).
    2. Specify how `src/components/*.html` and `src/config/site-config.json` render during Milestone 1A static preview (either a tiny deterministic partial-stitcher script run on save/build into `src/pages/`, or client-side progressive injection in preview mode).

---

### Finding 4 `[MEDIUM]` — Pre-Baked `GET /visit/` (`AD-1.4`) Cannot Issue Fresh Signed Form-Render Timestamps (`AD-4.1`), and Hub Feedback Forms (`AD-4.4`) Lack an API Contract

- **Rules Obeyed:**
  - **Builder A (Frontend Forms — `src/scripts/forms.js`, `src/pages/visit/index.html`, `src/pages/parents-hub/index.html`):** Follows `AD-1.4` (static pre-baked `/visit/` page) and `AD-4.4` (wires both `/visit/` and hub feedback forms to the 4 Shared Screen states in `forms.js`).
  - **Builder B (Enquiry Backend — `src/server/routes/visit-enquiry.js`, `src/domain/enquiry.js`):** Follows `AD-4.1`: requires a server-signed form-render timestamp with `>= 2000ms` elapsed, validates required fields (`parent_name`, `email`, `preferred_dates`), and returns `reference_code` + `.ics` download support.
- **How They Clash in Production:**
  1. **Stale/Replayable Render Timestamp:** Because `GET /visit/` is served from `SnapshotCache` without hitting dynamic route code (`AD-1.4`), any timestamp embedded in the HTML was generated days/weeks ago when the page was published. If Builder B checks that the signed timestamp is recent (e.g., `< 24h`) or single-use, every submission after Day 1 fails validation; if Builder B only checks `now - ts >= 2000ms`, the static token is constant for all bots after 2 seconds of publish.
  2. **Hub Feedback Form Schema Mismatch:** `AD-4.4` mandates that *"Both the `/visit/` form and hub feedback forms implement the four mandatory Shared Screen states"*, but the spine defines only `POST /api/visit-enquiry` (which requires `preferred_dates` and writes to `enquiries`). Builder A has no endpoint or payload schema for hub feedback submissions, nor a defined mechanism (client `Blob` vs server route) for the `.ics` calendar download.
- **Required Spine Fix:**
  - Clarify in `AD-4`:
    1. Whether `forms.js` fetches a lightweight signed challenge/timestamp on form focus/init (`GET /api/form-token`) or computes the `>= 2000ms` interaction timer via a signed token issued on first interaction.
    2. Define the hub feedback submission route (`POST /api/hub-feedback` or a polymorphic `enquiry_type` on `enquiries` where `preferred_dates` is conditional) and specify that the `.ics` file is generated client-side via `Blob`/`data:text/calendar` (or via `GET /api/visit-enquiry/:ref/visit.ics`).

---

### Finding 5 `[MEDIUM]` — `data-slot` Hydration Contract (`AD-1.2–1.3`) Lacks a Repeater Item-Template Convention and Canonical JSONB Schemas (`AD-6.1–6.2`)

- **Rules Obeyed:**
  - **Builder A (Template Author — `src/pages/`, `src/blueprints/`):** Follows `AD-1 Rules 2–3`: marks regions with `data-slot="<section>.<field>"` and relies on the rule that *"The server-side Blueprint Hydrator replaces only the text or validated structured children of `data-slot` elements; it never alters layout classes, wrapper tags, or CSS rules"*.
  - **Builder B (Hydrator & Entity Service — `src/domain/hydrator.js`):** Follows `AD-6 Rules 1–2`: hydrates variable-length collections (`teacher_profiles`, `news_items`, `job_openings`, `hub_resources`, tuition rows) and responsive `<picture>` elements (`variants_jsonb`, `alt_translations_jsonb`).
- **How They Clash in Production:**
  1. **Repeater Ownership Conflict:** For a collection of `N` teachers or news items, how does `hydrator.js` clone card markup without hardcoding `.rws-teacher-card` HTML/classes inside JavaScript? If Builder A puts 3 hardcoded teacher cards inside `<div data-slot="teachers.grid">` for static preview, and Builder B replaces `innerHTML` using JS template literals in `hydrator.js`, Builder B violates `AD-1.3` (layout classes now live in `hydrator.js` and can drift from `src/pages/`).
  2. **Unpinned JSONB Shapes:** `PAGE_REVISIONS.slots_jsonb`, `TEACHER_PROFILES.translations_jsonb`, `NEWS_ITEMS.translations_jsonb`, `JOB_OPENINGS.translations_jsonb`, and `MEDIA_ASSETS.variants_jsonb` have no field-level contract in the spine. Builder A writes `{ "en": { "bio": "..." } }` while Builder B queries `{ "bio_en": "..." }`.
- **Required Spine Fix:**
  - Add a repeater convention to `AD-1 Rule 2–3`: repeating containers (`data-slot="<section>.<list>"`) must contain at least one child marked `data-slot-item` (used for static preview in Milestone 1A and cloned as the canonical DOM prototype by `hydrator.js` in Milestone 1B, populating inner `data-slot-field="<field>"` nodes without hardcoding classes in JS).
  - Add canonical JSONB shape examples in `Consistency Conventions` for `translations_jsonb` (`{ "en": { ... }, "es": { ... } }`) and `variants_jsonb` (`{ "avif": { "400w": "...", "800w": "...", "1600w": "..." }, "webp": { ... }, "width": 1600, "height": 1067 }`).

---

## Summary Table

| ID | Severity | Affected ADs | Clash Summary |
| --- | --- | --- | --- |
| **ADV-1** | **CRITICAL** | `AD-1.4` vs `AD-6.1` | `SnapshotCache` serves static HTML without DB queries, freezing `/news/` `archive_at <= NOW()` partitioning at publish time and ignoring updates to `teacher_profiles`, `job_openings`, `news_items`, and `site_config`. |
| **ADV-2** | **HIGH** | `AD-5.1` vs `AD-3.1`, `AD-5.5` | Cookie `Path=/parents-hub` and `Path=/teachers-hub` are not sent by browsers to `/es/parents-hub/`, `/es/teachers-hub/`, or `POST /api/hub-lock`. |
| **ADV-3** | **HIGH** | `AD-1.1` vs `AD-2.4`, Repo Layout | `npx serve src/pages` cannot reach `src/styles/` or `src/scripts/`; relative `assets/...` paths break across folder depths (`/` vs `/visit/` vs `/es/visit/`); HTML partials (`src/components/*.html`) have no native browser include. |
| **ADV-4** | **MEDIUM** | `AD-1.4` vs `AD-4.1`, `AD-4.4` | Pre-baked `GET /visit/` cannot issue fresh per-request signed render timestamps; hub feedback forms lack a submission endpoint/schema; `.ics` delivery mechanism is unspecified. |
| **ADV-5** | **MEDIUM** | `AD-1.2–1.3` vs `AD-6.1–6.2` | No DOM repeater convention (`data-slot-item`) for variable-length entity lists without hardcoding HTML classes in `hydrator.js`; JSONB column shapes (`translations_jsonb`, `variants_jsonb`) are unpinned. |
