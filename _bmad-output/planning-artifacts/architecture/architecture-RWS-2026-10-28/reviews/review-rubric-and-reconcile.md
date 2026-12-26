# BMad Architecture Reconcile & Rubric Review

- **Target Artifact:** `_bmad-output/planning-artifacts/architecture/architecture-RWS-2026-10-28/ARCHITECTURE-SPINE.md`
- **Input Authorities:**
  - `_bmad-output/planning-artifacts/prd.md` (`FR-1` through `FR-28`, §5–§14)
  - `_bmad-output/planning-artifacts/addendum.md` (§1–§4)
- **Review Date:** 2026-10-28
- **Overall Verdict:** **PASS WITH MINOR NOTES** (Ready for Epic/Story Decomposition)

---

## 1. Input Reconciliation (`prd.md` + `addendum.md` → `ARCHITECTURE-SPINE.md`)

### 1.1 Functional Requirements Coverage (`FR-1` – `FR-28`)

| Requirement | PRD Summary | Architecture Spine Binding & Mechanism | Status |
| :--- | :--- | :--- | :---: |
| **FR-1** | Reusable Component Library & Design Token System (`tokens.css`, parameterized brand/logo) | `AD-1`, `AD-2`, `src/styles/tokens.css`, `src/styles/components.css`, `src/config/site-config.json` | PASS |
| **FR-2** | Global Header, Footer, Primary CTA, `3px` focus ring, `>=48x48px` touch targets | `AD-1`, `AD-2`, `src/components/header.html`, `footer.html`, Consistency Conventions | PASS |
| **FR-3** | One-Language-Per-Page (`en`/`es`) Routing, `hreflang`, `#hash` preservation, extensible `page_key` | `AD-3`, `src/config/routes.json`, `src/locales/`, `src/scripts/main.js` | PASS |
| **FR-4** | Home (`/`) with poster-first video, `.vtt` bilingual captions, `/about/` -> `/#story` | `AD-1`, `AD-3`, `AD-6`, `src/pages/index.html`, `src/scripts/main.js` | PASS |
| **FR-5** | Waldorf Education (`/waldorf-education/`), Grades Offered vs 8-yr progression, a11y text equivalent, `200%` zoom FAQ | `AD-1`, `AD-2`, `AD-6`, `src/pages/waldorf-education/index.html` | PASS |
| **FR-6** | Programs (`/programs/`) — vertical narrative, verified availability, no invented clock times | `AD-1`, `AD-3`, `AD-6`, `src/pages/programs/index.html` | PASS |
| **FR-7** | Our Teachers (`/our-teachers/`) & single canonical `teacher_profiles` record shared with Home | `AD-1`, `AD-6.1`, `teacher_profiles` table (`review_date`, `is_active`) | PASS |
| **FR-8** | Life at RISE (`/rise-community/`) — curated festival/community story cards, zero invented testimonials | `AD-1`, `AD-3`, `AD-6`, `src/pages/rise-community/index.html` | PASS |
| **FR-9** | Admissions & Tuition (`/admissions-tuition/`) — 3-step path, `360px`/`390px` tables, zero `"to be confirmed"` | `AD-1`, `AD-6.3` (`scripts/validate-blueprints.js`), `src/pages/admissions-tuition/index.html` | PASS |
| **FR-10** | Work With Us (`/work-with-us/`) — `status = 'approved_live'`, inline `#role-<slug>` accordions | `AD-6.1`, `job_openings` table, `src/pages/work-with-us/index.html` | PASS |
| **FR-11** | News & Updates (`/news/`) — inline expansion, `editor_name`, auto-archive via `archive_at <= NOW()` | `AD-6.1`, `news_items` table, `src/pages/news/index.html` | PASS |
| **FR-12** | Privacy Policy (`/privacy/`) — bilingual transparency on data, retention, and contact | `AD-1`, `AD-3`, `src/pages/privacy/index.html` | PASS |
| **FR-13** | Preserved Application Jotform via internal `/apply/` redirect wrapper + anonymous event log | `AD-6.1`, `src/server/middleware/redirects.js`, `funnel_events` (`apply_outbound_click`) | PASS |
| **FR-14** | Campaign Landing Page Template (`/c/:slug/`) — standalone, `noindex`, UTM capture | `AD-5.4`, `AD-6.4`, `src/pages/c/sample-campaign/index.html` | PASS |
| **FR-15** | Legacy Route `301` redirects (`/about/`, `/lets-connect/`, `/our-school-2/`), default-deny 126 drafts, bilingual `404` | `AD-6.4`, `redirects` table, `src/pages/404/index.html` | PASS |
| **FR-16** | Visit the School (`/visit/`) fields, *Finding us*, *What to Expect*, unbundled newsletter opt-in consent | `AD-4.1`, `AD-4.2`, `src/pages/visit/index.html`, `enquiries` table | PASS |
| **FR-17** | DB-first `enquiries` persistence, UTM session capture, honeypot + `>=2s` timer + rate limit, `idempotency_key` | `AD-4.1`, `AD-4.2`, `POST /api/visit-enquiry`, `enquiries` + `enquiry_events` | PASS |
| **FR-18** | Async Admissions SMTP notification, `>1h` unsent health alert, 4 Shared Screen form states + `.ics` + `sessionStorage` | `AD-4.3`, `AD-4.4`, `NotifyWorker`, `src/scripts/forms.js` (`?mock_state=...`) | PASS |
| **FR-19** | Shared `Hub Gate` password screen, isolated `rws_parent_session` & `rws_teacher_session` cookies, rate limit, `Lock hub` | `AD-5.1`–`AD-5.5`, `src/pages/hub-gate/index.html`, `POST /api/hub-lock` | PASS |
| **FR-20** | `noindex, nofollow` + `Cache-Control: private, no-store` on hubs, excluded from `sitemap.xml` | `AD-5.4`, `src/server/middleware/security-headers.js` | PASS |
| **FR-21** | Parents Hub (`/parents-hub/`) layout, 4 primary quick tasks, *"This week — A look ahead"*, grade tabs, feedback form | `AD-1`, `AD-4.4`, `AD-5`, `src/pages/parents-hub/index.html`, `hub_resources` | PASS |
| **FR-22** | Teachers Hub (`/teachers-hub/`) layout, grade bands, subject folders, classroom needs selector, live Google Workspace links | `AD-1`, `AD-5`, `src/pages/teachers-hub/index.html`, `hub_resources` | PASS |
| **FR-23** | Locked-Layout Editing Area (Milestone 1C), strips inline styles, `photo_release_verified`, Zero Unapproved Fallback, revision restore | `AD-1.3`, `AD-6.2`, `AD-6.3`, `page_revisions`, `media_assets`, `src/server/routes/admin-editor.js` | PASS |
| **FR-24** | Accessibility: Warm Paper/Forest contrast, Dusty Rose non-text lock, `3px` focus, `>=48px` targets, `200%` zoom, reduced motion | `AD-2.1`–`AD-2.3`, Consistency Conventions, Playwright suite | PASS |
| **FR-25** | Mobile speed (`<=2.5s` LCP, `<=0.1` CLS), `400w`/`800w`/`1600w` WebP/AVIF derivatives, `<50ms` SnapshotCache, `360`/`390`/`768`/`1440` widths | `AD-1.4`, `AD-6.2`, `SnapshotCache`, `MediaSvc` (Sharp), Consistency Conventions | PASS |
| **FR-26** | School data ownership, RISE real-estate tenant separation, cookieless zero-PII `funnel_events`, CSV/JSON exportability | `AD-7.1`, `AD-7.2`, ERD (`funnel_events`, `enquiries`) — *see Finding 1 on explicit CSV/JSON export script/route* | PASS (Minor Note) |
| **FR-27** | Isolated Coolify Prod & Staging DBs, Basic Auth + `noindex` Staging, one-way Prod→Staging sync excluding `enquiries`, daily backup (`RTO <= 4h`, `RPO <= 24h`) | `AD-5.4`, `AD-7.1`, `AD-7.3`, `AD-7.4`, `scripts/sync-prod-to-staging.sh` | PASS |
| **FR-28** | Pre-Flight Release Verification (`scripts/preflight-verify.js` / `/_health/`) & 10-point cutover gate | `AD-4.3`, `AD-7.4`, `scripts/preflight-verify.js`, `src/server/routes/health.js` | PASS |

### 1.2 Quiet Constraints & Addendum Primitives Check

- **Static-First Milestone 1A/1B Workflow (Alejandra's Sequencing Constraint):** Explicitly architecturalized in `AD-1.1` (standalone HTML preview via `src/pages/`), `AD-4.4` (`?mock_state=validation|sending|success|error` for browser preview before Postgres attachment), and `_specimen/index.html`.
- **Sensory Craft Details (`addendum.md` §3):** `2KB` SVG paper-grain overlay (`aria-hidden="true"`), watercolor dividers strictly between sections (`AD-2.3`), `@media print` rules (`src/styles/base.css`), and `localStorage` teacher grade-tab persistence (`src/scripts/main.js`) are all accounted for.
- **Admissions 1-Click Quick-Reply (`addendum.md` §3):** Covered by `NotifyWorker` (`AD-4.3`), though the exact `mailto:` / WhatsApp deep-link payload detail can be made explicit in `AD-4.3` or the Enquiry story spec (see Finding 3).
- **Phase 2–4 Database Spine (`addendum.md` §2):** All 11 tables (`enquiries`, `enquiry_events`, `page_revisions`, `teacher_profiles`, `media_assets`, `news_items`, `job_openings`, `hub_resources`, `redirects`, `funnel_events`, `site_config`, plus `feature_flags` in `AD-7.3`) are planted. See Finding 2 for minor column/box completeness in the visual Mermaid ERD.

---

## 2. Good-Spine Rubric Evaluation

| Rubric Dimension | Assessment | Verdict |
| :--- | :--- | :---: |
| **1. Fixes Divergence Points for Epics/Stories** | Locks file layout (`src/pages/`, `src/components/`, `src/styles/`, `src/blueprints/`), CSS token names (`--color-*`, `--font-*`), BEM-lite `.rws-*` convention, JSON API envelope (`{ ok, data, error }`), receipt format (`RWS-YYYY-XXXX`), cookie names/attributes (`rws_parent_session`, `rws_teacher_session`), and `data-slot` hydration rules. Parallel stories cannot invent competing patterns. | **PASS** |
| **2. Enforceable AD Rules** | Every AD (`AD-1` through `AD-7`) states concrete, testable invariants with explicit thresholds (`>= 2000ms` form timer, `<= 10 / 15m` rate limit, `Max-Age=43200`, `400w`/`800w`/`1600w` derivatives, regex blocklist for `"to be confirmed"`/`"tbc"`/`"por confirmar"`/`"lorem ipsum"`). | **PASS** |
| **3. Nothing Unsafe Under Deferred** | All four deferred items (Milestone 1C Editor UI ergonomics, Phase 2 CRM Kanban/Drip UI, Phase 3 Individual Accounts, Phase 4 AI Agents) have their database schemas, session boundaries, and slot contracts locked in Phase 1 (`AD-1`, `AD-4`, `AD-5`, `AD-6`, `AD-7`). Zero schema rewrites or template breaks are deferred. | **PASS** |
| **4. Tech Stack Verified-Current** | Explicitly pins `Node.js v24.13.1`, `Hono v4.13.14`, `PostgreSQL 18.6`, `Playwright v1.64.1`, `postgres v3.4.5`, `Sharp v0.33.5`, and `Nodemailer v6.10.0`. | **PASS** |
| **5. Operational Envelope Covered** | Covers Coolify Prod vs. Protected Staging isolation, `<50ms` `SnapshotCache` for `<= 2.5s` mobile LCP, async SMTP worker with `> 60m` `/_health/` alert, daily encrypted `pg_dump` (`RTO <= 4h`, `RPO <= 24h`), one-way sanitized Prod→Staging sync excluding `enquiries`, and PII redaction in structured server logs. | **PASS** |

---

## 3. Top Findings (Minor Polish Only — Non-Blocking)

1. **[LOW — FR-26 Data Export Mechanism] Name the CSV/JSON Export Endpoint or Script:**
   - *Context:* `prd.md` (`FR-26`) and `addendum.md` (§2) require full CSV/JSON data export capability for school-owned `enquiries` and content records. `ARCHITECTURE-SPINE.md` binds `FR-26` to `AD-4` and `AD-7` (Postgres ownership and `pg_dump`), but does not explicitly name a CSV/JSON export script (e.g., `scripts/export-data.js`) or admin route.
   - *Recommendation:* Add `scripts/export-data.js` (or `GET /api/admin/export`) to `AD-7` / `scripts/` so the epic/story breakdown includes an explicit deliverable for CSV/JSON export.

2. **[LOW — Addendum §2 ERD Visual Completeness] Align Visual Mermaid ERD with Full Addendum Columns & `FEATURE_FLAGS`:**
   - *Context:* `AD-4.2`, `AD-7.3`, and `Deferred` correctly mandate all `addendum.md` §2 columns (`utm_medium`, `utm_term`, `utm_content`, `consent_version`, `acknowledged_at`, `owner_id`, `next_action_date`, `ai_profile_summary_json`) and the `feature_flags` table, but the visual Mermaid ERD (`lines 250–363`) abbreviates those columns on `ENQUIRIES` and omits the `FEATURE_FLAGS` entity box.
   - *Recommendation:* Either add the remaining columns and `FEATURE_FLAGS` box to the Mermaid ERD or add a one-line caption noting that the diagram displays primary key/representative columns while `001_initial_spine.sql` implements the full `addendum.md` §2 column set.

3. **[LOW — Diagram & Source Path Hygiene] `AllowedDependencyDirection` Arrow & PRD Source Path Alias:**
   - *Context:* In the `AllowedDependencyDirection` diagram (`line 184`), `UI --> DOM` points from static HTML templates (`src/pages`) to server domain services (`src/domain`), whereas at runtime `DOM` (the Blueprint Hydrator) reads `UI` templates (`DOM --> UI`). Additionally, frontmatter `sources:` (`lines 41–42`) references `_bmad-output/planning-artifacts/prds/prd-RWS-2026-10-28/prd.md` while the canonical copies also live at `_bmad-output/planning-artifacts/prd.md` and `addendum.md`.
   - *Recommendation:* Flip `UI --> DOM` to `DOM --> UI` in the dependency diagram so developers don't import server domain code into static client files.
