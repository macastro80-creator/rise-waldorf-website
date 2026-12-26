# Reconciliation Report: `RISE_Website_Build_Brief.pdf` vs. `prd.md` + `addendum.md`

- **Input Audited:** `/Users/alejandracastro/Desktop/RWS/RISE_Website_Build_Brief.pdf` (Pages 1–10, including OCR text and visual mockups for Page Concepts 1–7)
- **Target Artifacts Compared:**
  - `/Users/alejandracastro/Desktop/RWS/_bmad-output/planning-artifacts/prds/prd-RWS-2026-10-28/prd.md`
  - `/Users/alejandracastro/Desktop/RWS/_bmad-output/planning-artifacts/prds/prd-RWS-2026-10-28/addendum.md`
- **Audit Date:** 2026-10-28

---

## 1. Executive Summary

`prd.md` and `addendum.md` capture the vast majority of the strategic vision, ten core pages, supporting routes, design system tokens, accessibility/performance budgets, database-first enquiry capture, and Phase 1–4 boundaries from `RISE_Website_Build_Brief.pdf`.

However, a page-by-page inspection of all 10 slides (and the visual mockups on Pages 4–7) surfaced **8 specific gaps and under-specified nuances** that should be folded into `prd.md` and `addendum.md` so nothing from Jesse and Alejandra's shared brief is lost.

---

## 2. Top Gaps & Nuances to Fold Into `prd.md` and `addendum.md`

### Gap 1: Shared Feedback Form States & Validation (`Page 6 & Page 7 — Shared Screens / Parents Hub`)
- **What the PDF says:**
  - Page 6 (`Parents Hub`): Preserves *"feedback"* (`Send feedback` card in the mockup).
  - Page 7 (`Shared Screens`): *"Visit and feedback forms need visible validation, a sending state, a saved-success message and a retryable failure state."*
- **Current state in PRD:** `FR-16`–`FR-18` specify validation, sending, saved-confirmation, and retryable failure states for the **Visit Request** form (`/visit/`), while `FR-21` lists *Send feedback* only as a static preserved link on `/parents-hub/`.
- **Recommended fix:** Update `FR-18` / `FR-21` (and Glossary **Shared Screens**) so the shared form-state contract (*visible field validation, sending state, database-backed saved-success message, and input-preserving retryable failure state*) applies equally to both the **Visit Request** form and the **Feedback** form.

### Gap 2: Parents Hub & Teachers Hub Mockup UI Details (`Page 6 & Page 7 — Page Concepts 6 & 7`)
- **What the PDF visual mockups & notes show:**
  - **Hub Header Bar (Both Hubs):** Features a dedicated top bar with `<- Back to website` link and `Lock hub` button alongside the hub title (`Page 6 & Page 7 mockups`).
  - **Hub Sidebar / Section Navigation (Both Hubs):** Left-hand quick-jump navigation (`Overview, Calendar, Class schedules, Weekly menu, Classroom updates, Parent gatherings, Newsletter, Photos, Family participation, Illness policy, Waivers, Feedback` on Parents Hub; `Classrooms, Subject teachers, Staff & admin, School calendar, Classroom needs, All files` on Teachers Hub).
  - **Parents Hub "This Week" Look-Ahead View (`Page 6 mockup`):** Alongside the grade-tabbed *Classroom updates* card, the Parents Hub mockup includes a **"This week — A look ahead"** schedule/list view (`School gathering`, `Class update`, etc.), matching the `calendar and list views` component listed on Page 3.
  - **Teachers Hub "Classroom Needs" Interactive Class Selector (`Page 7 mockup`):** The *Classroom needs* card includes a **"Select a class" selector + "Open request sheet"** action rather than a single static link.
- **Current state in PRD:** `FR-21` and `FR-22` list the resource categories and grade tabs but omit the *"This week" look-ahead list* on `/parents-hub/`, the interactive class selector for *Classroom needs* on `/teachers-hub/`, and the explicit `<- Back to website` header control.
- **Recommended fix:** Fold these specific UI elements into `FR-21` and `FR-22`.

### Gap 3: Pre-Cutover Fresh Backup, Protected Staging & Mobile Menu Verification (`Page 8 & Page 9 — Data & Release Rules`)
- **What the PDF says:**
  - Page 8 (`Data and release rules`): *"Release steps: agree a quiet window, **take a fresh backup**, deploy from GitHub through Coolify with redirects, point DNS, check HTTPS and both password gates, send a live test enquiry, verify Google links and **mobile menus**."*
  - Page 9 (`Phase 0. Setup`): Alejandra builds *"Repository, Coolify staging and production, Postgres, scheduled backups, **protected staging**."*
- **Current state in PRD:** `FR-27` mentions daily scheduled backups and Staging/Production DB separation, and `FR-28` lists the launch checklist, but neither explicitly requires **(a) Staging access protection + `noindex` (`protected staging`)**, **(b) taking an immediate fresh backup right before the release deploy**, or **(c) explicit mobile menu verification during cutover**.
- **Recommended fix:** Add `protected staging` to `FR-27` and add `fresh pre-deploy backup` + `mobile menu verification` to `FR-28`.

### Gap 4: Editing Area Media Release Records, Role Recommendations & Data Export Capability (`Page 8 & Page 10`)
- **What the PDF says:**
  - Page 8 (`Editing area`): *"Approved fields for pages, news, teachers, hub resources, jobs and **media records**. Draft, preview, publish, **verify live**, restore a previous version."*
  - Page 10 (`Alejandra needs` / `Jesse needs`): *"Approved photography **with release records**"* and *"Data handling: school-only database and access, **exports**, consent..."*
- **Current state in PRD / Addendum:** `FR-23` and `addendum.md` §2 define `page_revisions`, `teacher_profiles`, and `hub_resources`, but do not explicitly include a `media_records` schema tracking **photo release records/status** or a **CSV/JSON data export** capability for school-owned **Enquiry** records.
- **Recommended fix:** Add media release-record tracking to `FR-23` (and `media_records` to `addendum.md` §2) so no photo without a verified release record can be published, and add school-owned **Enquiry** export to `FR-26` / `addendum.md`.

### Gap 5: Separate Content Audit of the 126 Legacy Draft Pages (`Page 2 — Scope`)
- **What the PDF says:**
  - Page 2: *"The site also holds 126 draft pages: **review them separately** and make sure none publish by accident."*
  - Page 4: *"No separate About page: redirect `/about/` to the **relevant Home section**."*
- **Current state in PRD:** `FR-15` blocks the 126 draft pages from publishing and redirects `/about/` to Home, but omits the pre-launch content audit step to review the 126 legacy drafts separately (ensuring no valuable buried school material is lost before lock-down) and the specific anchor target nuance (redirecting `/about/` to the school story section on Home).
- **Recommended fix:** Clarify in `FR-15` that `/about/` redirects to the relevant Home story section (or `/` with section anchor) and that the 126 legacy drafts undergo a separate offline inventory/review while remaining blocked from public rendering.

### Gap 6: Site-Wide Responsive Images & Hero Dual-CTA Nuances (`Page 3, Page 4 & Page 5`)
- **What the PDF says:**
  - Page 3 (`Imagery`): *"Serve a poster image first and load video only on request, **with responsive images throughout**."*
  - Page 4 (`Home` mockup): Hero features both the primary *"Visit the School"* CTA and a secondary *"Explore RISE"* / optional film trigger; includes approved **location copy** as a explicit `BEFORE LAUNCH` gate.
  - Page 5 (`Admissions` mockup): Hero includes both *"Visit the School"* (primary) and *"Contact admissions"* alongside the 3-step path (*1. Visit, 2. Trial, 3. Apply — "subject to confirming the current admissions process"*).
- **Current state in PRD:** Responsive images are mentioned in `FR-6` (Programs) rather than site-wide in `FR-1`/`FR-25`; `FR-4` omits the explicit `BEFORE LAUNCH` location copy check; `FR-9` treats *Visit → Trial → Apply* as fixed rather than noting it is subject to Admissions confirming the current process.
- **Recommended fix:** Add site-wide responsive image delivery (`srcset`/`sizes`, modern formats) to `FR-25`, add location copy to `FR-4`, and note process confirmation on `FR-9`.

### Gap 7: Open Decisions & Pre-Start Deliverables from Slide 10 (`Page 10 — Needs + Open Items`)
- **What the PDF says:** Slide 10 lists specific two-way deliverables and 5 formal Open Decisions:
  1. Final logo and school name (*Jesse, with David and Amanda*)
  2. **Launch date, set after the prototype and content assessment** (*Jesse and leadership*)
  3. Translation and review owners (*Leadership*)
  4. The exact first-release pages (*Leadership and admissions*)
  5. **Student content, hub priorities, and whether account tracking is required** (*Jesse and leadership*)
  - Plus deliverables: **Who maintains the site after launch**, **Alejandra's call on Jotform vs. native forms for applications**, and **The tracking wish list (dashboard, CRM, and weekly report)**.
- **Current state in PRD:** `§13 Open Questions` covers 6 questions (logo/name, first-release pages, translator, visit form age/recipients, enrollment/registration owners, hub inventory/passwords), but drops **Open Decision #2 (Launch date set after prototype & content assessment)**, **Open Decision #5 (Student content, hub priorities, and whether individual account tracking is required)**, **Post-launch maintenance ownership**, and **The tracking wish list**.
- **Recommended fix:** Expand `§13 Open Questions` in `prd.md` to include all Slide 10 Open Decisions and two-way kickoff deliverables.

### Gap 8: Phase 2–4 Roadmap Nuances (`Page 8 & Page 9`)
- **What the PDF says:**
  - **Dashboard & Analytics (Phase 2):** Includes *visitors on site, website analytics, and campaign ROI* (anonymous events only) in addition to the conversion funnel.
  - **Visits & Journey (Phase 2):** Calendar with notes, profile analysis, **a summary of what to send**, follow-up scheduling, **a journey report showing how long families take to decide**, and **a weekly report summarizing results**.
  - **Email & Social (Phase 2–4):** Social calendar agent operates in **silent mode** (suggesting content and flagging abusive comments for human removal, never auto-publishing unreviewed). Phase 4 requires an explicit **recurring use and privacy basis** gate before activation.
  - **Per-Page Protection / `noindex` Toggle (Phase 1 & 3):** Pages/panels support per-page configuration as either password/sign-in protected or public-with-`noindex`.
- **Current state in PRD / Addendum:** Mentioned at a high level in `§11.2`, omitting the *journey decision-time report*, *weekly summary report*, *what-to-send summary*, *silent-mode agent guardrail*, and *Phase 4 privacy-basis gate*.
- **Recommended fix:** Enrich `§11.2` in `prd.md` and `addendum.md` with these exact Phase 2–4 capabilities and guardrails.

---

## 3. Page-by-Page Audit Matrix (Pages 1–10)

| PDF Page | Slide Title | Coverage in `prd.md` + `addendum.md` | Missing / Under-Specified Items |
| :---: | :--- | :--- | :--- |
| **01** | **Build the school site on the RISE stack** | Platform (HTML5/CSS3/JS, no WP), Coolify + Postgres + backups, `rise-waldorf-website` repo, Jesse/Alejandra roles, 1 language/page, native Postgres forms, preserved Jotform, hubs, open logo/name all covered (`§1`, `§3`, `§8`, `§9`). | Clarify that non-hub pages can also be configured as **public with `noindex`** per page where needed (`FR-20`). |
| **02** | **Ten core pages. Clear paths.** | All 10 Core Pages, all 6 Supporting Route groups, Header vs. Footer placement, 3 test journeys (`UJ-1`–`UJ-3`), and 126 draft pages covered (`§2.3`, `§4.2`, `§4.3`, `§6`). | Note that the **126 draft pages must be reviewed separately** before archiving so no needed content is lost (`FR-15`). |
| **03** | **Warm, natural, unmistakably human** | All 7 color hex codes (`#F4EFE4`, `#405747`, `#849477`, `#C89B58`, `#B76F58`, `#A7C0BE`, `#BD9490`), Cormorant Garamond + Inter `18px`, 15 reusable components, watercolor rules, poster-first video, a11y & speed targets (`<=2.5s` LCP, `<=0.1` CLS, `200%` zoom, `360`/`390`/`768`/`1440px`) covered (`§4.1`, `§5`, `§7`). | Explicitly require **responsive images (`srcset`/`sizes`) throughout the entire site** in `FR-25`, not only on `/programs/`. |
| **04** | **Home and Waldorf Education (Concepts 1–2)** | Home journey, poster-first video, condensed founding/architecture story, real teacher voices, `/about/` redirect, and Waldorf 3 dimensions + 8-year vs. current grades clarity + accessible diagram text equivalent + mobile card stacking + FAQ accordion covered (`FR-4`, `FR-5`). | Add **approved location copy** to `FR-4` pre-launch checks; specify `/about/` redirects to the relevant **Home section** (`FR-15`). |
| **05** | **Programs and Admissions (Concepts 3–4)** | Programs 5-part vertical journey (*We gather, explore, move, make, belong*), Grade 1–2 teacher-confirmed rhythm, no invented times, and Admissions *Visit → Trial → Apply*, mobile tables, FAQ accordions, no `"to be confirmed"` text, and locked volunteering wording covered (`FR-6`, `FR-9`). | Note in `FR-9` that the *Visit → Trial → Apply* sequence is **subject to confirming the current admissions process**, and surface the secondary *Contact Admissions* hero action. |
| **06** | **Visit and Parents Hub (Concepts 5–6)** | Visit form fields, request-not-book copy, DB-first persistence, spam controls, test cases (valid, missing, invalid email, repeated click, delivery failure), no sensitive child records, and Parents Hub top 4 tasks, grade tabs, and preserved links covered (`FR-16`–`FR-21`). | Add Parents Hub **"This week — A look ahead"** view, `<- Back to website` header link, and sidebar navigation to `FR-21`. |
| **07** | **Teachers Hub and shared pieces (Concept 7)** | Teachers Hub classrooms, 5 subject teachers, staff & admin links, live Google Workspace editability, staff/parent isolation, 3 component-built pages (`Our Teachers`, `Life at RISE`, `Work With Us`), and Hub Gate requirements covered (`FR-7`, `FR-8`, `FR-10`, `FR-19`, `FR-22`). | Apply the **4 form states (validation, sending, saved-success, retryable failure) to the Feedback form** as well as the Visit form (`FR-18`/`FR-21`); add the **Classroom needs class-selector dropdown** to `FR-22`. |
| **08** | **What the backend does & Data/release rules** | Phase 1–4 modules, tenant separation from RISE sales data, zero-PII analytics, separate bulk email consent, separate Staging/Prod Postgres DBs, manual deploy gate, and 4h RTO / 1-day RPO covered (`FR-23`, `FR-26`–`FR-28`, `§11.2`). | Add **media records (with photo release tracking)** to `FR-23`/`addendum.md`; add **fresh backup immediately before release deploy** and **mobile menu check** to `FR-28`; add **Phase 2 journey decision-time report, weekly summary report, what-to-send summary, and Phase 4 silent-mode social agent** to `§11.2`. |
| **09** | **Proposed build timeline** | 18-week timeline table and phase gates preserved verbatim in `addendum.md` §4; Launch Done criteria captured in `FR-28`. | Add **protected staging** (access-gated + `noindex`) to `FR-27`. |
| **10** | **What we each need to start & Open decisions** | Core stakeholder roles (`§9`) and 6 open questions (`§13`) covered. | Add missing Slide 10 items to `§13`: **Open Decision #2 (Launch date after prototype/content assessment)**, **Open Decision #5 (Student content, hub priorities & account tracking)**, **Data export capability**, **Post-launch maintenance owner**, and **Tracking wish list**. |
