---
status: final
stepsCompleted:
  - step-01-validate-prerequisites
  - step-02-design-epics
  - step-03-create-stories
  - step-04-final-validation
inputDocuments:
  - '_bmad-output/planning-artifacts/prd.md'
  - '_bmad-output/planning-artifacts/addendum.md'
  - '_bmad-output/planning-artifacts/architecture.md'
  - '_bmad-output/planning-artifacts/ux-designs/ux-RWS-2026-11-18/DESIGN.md'
  - '_bmad-output/planning-artifacts/ux-designs/ux-RWS-2026-11-18/EXPERIENCE.md'
---

# RISE Waldorf School Website & Admin Hub (`crwaldorf.org`) - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for RISE Waldorf School Website & Admin Hub (`crwaldorf.org`), decomposing the requirements from the PRD & Addendum, UX Design Contract (`DESIGN.md` & `EXPERIENCE.md`), Architecture Spine (`AD-1` through `AD-8`), and Amanda's [SOP NEW STUDENTS.pdf](../../SOP%20NEW%20STUDENTS.pdf) into implementable stories across 4 user-value epics. *(Note: Only `/admin-hub/` — with dedicated team accounts for Amanda, Jaky, Anastasia, and Justin — is in scope; Parents Hub and Teachers Hub are excluded. **Cross-cutting DoD:** Every story affecting admissions, visits, Two-Day Trials, automated emails/alerts, calendar field-trip checks, or Admin Hub checklists/roles must update the living English [SOP-NEW-STUDENTS-DIGITAL.md](../../SOP-NEW-STUDENTS-DIGITAL.md) and its Change Log in the same task.)*

## Requirements Inventory

### Functional Requirements

FR-1: Visual System Grounded in `http://localhost:4321/` (`tokens.css`, `base.css`, `components.css`) — Render the Cover (`/`), all 5 Chapter Pages, `/visit/`, `/visit/feedback/`, `/faq/`, and `/admin-hub/` using the Warm Literary Organicism design system (`#F4EFE4` Warm Paper, `#405747` Forest, `#849477` Sage, `#C89B58` Ochre, `#B76F58` Terracotta, `#A7C0BE` Muted Blue, `#BD9490` Dusty Rose; typography *Cormorant Garamond*, *Inter*, and *Caveat* script notes; botanical leaves and watercolor dividers) with zero horizontal overflow at `360px`, `390px`, `768px`, and `1440px`.
FR-2: `Zero-Button Hero` Rule Across All Narrative Pages — Present the Hero section (`.rws-scenic-hero`) on the Cover (`/`) and all 5 Chapter Pages with imagery/watercolor art, chapter eyebrow, title, and poetic subtitle only, containing `0` `<a>` or `<button>` elements that exit to other routes (`SM-C1`).
FR-3: Free Top Navigation + Sequential Chapter Footer Navigation (`Chapter Footer Navigation`) — Provide a sticky top header allowing visitors to jump freely to any chapter, `/faq/`, or `/visit/`, while closing the Cover and each of the 5 Chapters with a transition block leading sequentially to the next chapter (`/` → `/waldorf-education/` → `/programs/` → `/our-teachers/` → `/rise-community/` → `/admissions-tuition/` → `/visit/`) plus secondary links to `/visit/` and `/faq/`.
FR-4: Complete Bilingual Parity (`EN` at `/` and `ES` at `/es/`) — Render every public page in English (`/`) and Spanish (`/es/`) with 1-click language switching in the header to the exact paired route (`/` ↔ `/es/`, `/our-teachers/` ↔ `/es/our-teachers/`, `/faq/` ↔ `/es/faq/`, `/visit/` ↔ `/es/visit/`), valid bidirectional `hreflang` tags, and zero mixed-language UI chrome.
FR-5: Portada / Cover (`/` and `/es/`) — "Childhood, fully lived" Without Hero Buttons or Embedded FAQs — Render the scenic zero-button hero (*"Childhood, fully lived"*), *"A school rooted in life"*, the 3 interactive *Head, Heart, Hands* cards, *"The classroom has no walls"*, *"Learning begins with relationship"*, the 6-moment photographic mosaic strip, the section on the **two ways to join RISE** (living locally in the area or purchasing one of the 15 residential lots in the RISE community and walking to school), and the closing Dusty Rose watercolor banner leading to Chapter 1 (`/waldorf-education/`) and `/visit/`, with all embedded FAQ accordions removed.
FR-6: Chapter 1 (`/waldorf-education/` and `/es/waldorf-education/`) — Nuestro Enfoque: Educating the Whole Human Being — Present RISE's pedagogical philosophy per Director Amanda's vision: educating the whole child (*thinking, feeling, and willing / doing*), integrating a strong academic foundation in reading, writing, spelling, and mathematics with oral storytelling, imagination, handwork, movement, music, gardening, and Spanish, alongside the 8-year Waldorf developmental progression contrasted with currently active grades and narrative developmental reports without rankings, closing with navigation to Chapter 2 (`/programs/`).
FR-7: Chapter 2 (`/programs/` and `/es/programs/`) — A Day at RISE (8:00 a.m. – 2:00 p.m.) — Immerse the reader in the real `8:00 a.m. – 2:00 p.m.` daily rhythm (*Morning Circle*, immersive morning *Main Lesson* block, barefoot nature recess, daily garden work planting/watering/harvesting/eating, music, recorders, watercolor painting, bread baking, movement, and Spanish), contrasting the play-based rhythm of **Kindergarten (~14 children with 2 teachers)** and **Grades 1–6 (4 to 10 children)**, closing with transition to Chapter 3 (`/our-teachers/`).
FR-8: Chapter 3 (`/our-teachers/` and `/es/our-teachers/`) — Nuestros Maestros (Training, Origin, and Inspiration) — Dedicate Chapter 3 to RISE's teachers, teacher mentorship culture, and local talent hiring, dynamically rendering active teacher profile cards from `/admin-hub/` Section 3 with photo, name, role/grade, **training and pedagogical preparation (`formación`)**, **where they are from (`de dónde es`)**, and **what inspired them to become a teacher at RISE (`inspiración`)**, closing with transition to Chapter 4 (`/rise-community/`).
FR-9: Chapter 4 (`/rise-community/` and `/es/rise-community/`) — The Community, Festivals, and Living at RISE (15 Lots) — Tell the story of RISE as a community-supported school surrounded by a walkable residential community: the seasonal festival cycle (*Enchanted Forest, Nativity Play, Maypole Dance, musical celebrations, Advent Spiral*), active parent participation and parent education, authentic communication and conflict repair, the public School Calendar, and how relocating families can purchase one of the **15 lots in the RISE community** so their children grow up walking to school, closing with transition to Chapter 5 (`/admissions-tuition/`).
FR-10: Chapter 5 (`/admissions-tuition/` and `/es/admissions-tuition/`) — Admissions, "Trial" Process, and Transparent Costs (Annual, Semester, Trial, and Materials) — Explain the 3-step admissions path (**1. Visitar la escuela → 2. Tener un Trial (probar la escuela en vivo) → 3. Inscripción**), dynamically render mobile-readable school costs from `/admin-hub/` Section 6 (**per active grade: Annual tuition, Semester tuition, and Materials fee, plus Trial cost and bilingual notes**) without horizontal clipping on `360px`/`390px`, detail family participation expectations, and lead directly to `/visit/`.
FR-11: Standalone FAQ Page (`/faq/` and `/es/faq/`) with Amanda's 10 Official FAQs and Trial/Lots Questions — Provide a dedicated `/faq/` page (accessible from the top header and chapter footers) answering Director Amanda's **10 official FAQs** (1. Learning center / accreditation status; 2. Academic preparation in reading, writing, and math; 3. Progress assessment without rankings; 4. Typical school day 8am–2pm; 5. Discipline and conflict repair; 6. Class sizes K~14 with 2 teachers and G1–6 of 4–10; 7. Parent role; 8. Transition to traditional schools and developmental reports; 9. Support for different learning styles; 10. Helping families understand Waldorf) plus a dedicated section on **how the school Trial works and how to tour the 15 available RISE community lots**, backed by valid `FAQPage` JSON-LD and enforcing zero FAQ accordions on any other page.
FR-12: `/visit/` Conversion Form (Parents, Repeatable Children with Birth Dates, 3 Intentions) & Public School Calendar — Render the bilingual **RISE School Calendar** on `/visit/` (`/es/visit/`) showing active class weeks, vacation/recess closures (flagged as unavailable for visits), and community festivals, paired with the unified conversion form capturing: (1) Parent data (`parent_names`, `email`, `whatsapp_phone` — all required); (2) Repeatable Child records for `1..N` children (`child_name` and exact `child_birth_date` `YYYY-MM-DD` — required); (3) Multi-select `Visit Intentions` (at least one required among `visit_school` *Visitar la escuela*, `trial_request` *Tener un trial*, and `community_lots` *Conocer lotes en la comunidad*); and (4) Optional `tentative_visit_date` / `notes`, automatically calculating each child's current age and mapping them to an active grade or flagging them as **`Grado Futuro / Lista de Espera por Edad`**.
FR-13: Database Persistence & Automatic `< 60s` Lot Lead Routing to `sales@risecostarica.com` — Persist the `Family Lead`, `1..N` `Child Records`, and audit event in the database before responding to the browser, notify school Admissions, and whenever `community_lots` (*Conocer lotes en la comunidad*) is selected, automatically dispatch a structured notification payload within `< 60 seconds` to **`sales@risecostarica.com`** with all parent contact details, child names and birth dates, calculated ages/grades, and intentions (recording delivery timestamp in `/admin-hub/`), while rendering a warm confirmation view (and Welcome Letter) with a direct link to **`www.risecostarica.com`**.
FR-14: Immediate Welcome Letter + Automatic Subscription to the 12 Monthly Rhythm of the Year / Aspirational Letters (`January–December`) — Immediately send the **Welcome Letter (Carta de Bienvenida)** in the family's chosen submission language (`EN` or `ES`) upon `/visit/` registration and subscribe the family to the **12 Monthly Rhythm of the Year / Aspirational Letters** (one letter for each of the 12 calendar months `1..12`, *January* through *December*, explaining what is happening that month at RISE—e.g., *Maypole Dance* in May, *Enchanted Forest* in October, *Advent Spiral & Nativity Play* in November/December—and why it matters in Waldorf pedagogy), dispatching automatically each month until completion or until the family clicks the 1-click signed `unsubscribe` link (which sets `unsubscribed_at` and halts future letters).
FR-15: Scalable Left-Sidebar Navigation Architecture (`Sidebar Navigation`) in `/admin-hub/` — Provide a password/session-protected `/admin-hub/` workspace for Director Amanda and administration staff governed by an extensible **Left Sidebar** (never top tabs) containing 6 operational modules: (1) *Familias y Niños en Proceso de Ingreso*, (2) *Familias y Niños en la Escuela (por Grados)*, (3) *Maestros*, (4) *Seguimiento y Comunicaciones*, (5) *Calendario Escolar*, and (6) *Costos y Colegiatura*.
FR-16: `/admin-hub/` Section 1 — Families & Children in Admissions Pipeline (CRM & Birth-Date Range Filter) — Display all prospect families and their children with parent contact details (including 1-tap WhatsApp and email links), child rows (`child_name`, `birth_date`, calculated age, and estimated grade or `Grado Futuro / Lista de Espera por Edad` badge), visual intention tags (`Visitar la escuela`, `Tener un trial`, `Conocer lotes en la comunidad` with `sales@risecostarica.com` sync status), pipeline status selector (`Nuevo` → `Visita Agendada` → `Visitó la Escuela` → `En Trial` → `Inscrito` / `En Espera (Futuro Grado)` / `Descartado por la Familia` / `Descartado por la Escuela`), 1-click quick filters (`Con interés en Lote`, `Ya visitaron la escuela`, `En Trial`, `Lista de Espera`), and a **Birth-Date Range / Age Filter** returning matching children in `< 10 seconds` when opening a new grade.
FR-17: Proactive Post-2:00 p.m. 1-Click Alerts for Educators/Director ("¿La Familia X Visitó o No?"), Post-Visit Feedback Capture (`/visit/feedback/`), and 4-Option Post-Trial Triage — Drive zero-friction CRM updates after `2:00 p.m.` (`14:15 America/Costa_Rica`) on the tentative visit date or `72 hours` after lead registration via 1-click email alerts and the top-pinned `Alertas Pendientes` banner in `/admin-hub/`:
  1. **Visit Confirmation Alert (*"¿La familia [Nombre] ya visitó la escuela?"*):**
     - `[ Sí, ya visitaron ]`: Marks family `Visitó la Escuela`, automatically sends the warm **Post-Visita** email to parents inviting them to a *Trial* and linking to `/visit/feedback/?token=...`, notifies `sales@risecostarica.com` if `community_lots` is selected, and offers a 1-click `[ Pasar a Trial ]` date picker.
     - `[ Aún no / Reprogramaron ]`: Snoozes the alert and re-prompts automatically in 3 days.
     - `[ No asistieron ]`: Sends a warm automatic rescheduling email to the family in their preferred locale.
  2. **Post-Visit Feedback Capture (`/visit/feedback/?token=...`):** Captures how parents and children felt, what they liked, questions, and *Trial*/lot interest; saves feedback to the family drawer in `/admin-hub/` Section 1 and Section 4 inbox; and emails Amanda (plus `sales@risecostarica.com` if lot interest is present or newly checked).
  3. **Post-Trial 1-Click Alert (*"¿Cómo concluyó el Trial de [Nombre del niño]?"*):**
     - `[ ✅ Se inscribe ]`: Moves the family and children into Section 2 (*Familias y Niños en la Escuela por Grados*).
     - `[ ⏳ Sigue en conversación ]`: Opens **only a single calendar date picker** to select the exact date for the next follow-up alert (zero mandatory text fields).
     - `[ 🚫 La familia descartó la escuela ]` or `[ 🛑 La escuela descartó el ingreso ]` (also available post-visit): Archives the record with that reason, immediately halts all future admissions alerts/reminders, and notifies `sales@risecostarica.com` if `community_lots` was selected.
FR-18: `/admin-hub/` Section 2 — Flexible Grade Configuration (Combine/Split/Open) & Student/Teacher Roster Assignment — Allow Director Amanda to: (1) Configure the annual **Age Cutoff Date** (`Age Cutoff Date`) used for automatic age and grade calculation; (2) Create, combine (e.g., *Grados 1–2*, *Grados 3–4*, *Grados 5–6*), split into individual grades (*Grado 1*, *Grado 2*), or open new grades (*Grado 7*, *Grado 8*) dynamically without code changes; and (3) Assign or move enrolled children and lead/specialty teachers across grades/groups.
FR-19: `/admin-hub/` Section 3 — Bilingual Teacher Profile & Staff Rotation Manager (`/our-teachers/`) — Allow Director Amanda and administration to create, edit, reorder, or deactivate teacher profiles for Chapter 3 (`/our-teachers/` and `/es/our-teachers/`): full name, portrait photo, `Activo / Inactivo` status, accompanied grade/subject, **academic and Waldorf pedagogical training (`formación`)**, **where they are from (`de dónde es`)**, and **what inspired them to become a teacher at RISE (`inspiración`)** in both English and Spanish, where deactivating a teacher for staff rotation immediately removes their card from `/our-teachers/`.
FR-20: `/admin-hub/` Section 4 — Follow-Up & Communications (12 Monthly Rhythm of the Year Letters + Welcome Letter Editor, Post-Visit Template, Feedback Inbox & Segment Broadcasts) — Centralize relational communications: (1) Bilingual (`EN`/`ES`) editor for the **Immediate Welcome Letter** and the **12 Monthly Rhythm of the Year / Aspirational Letters** assigned to each calendar month (`1..12`, *January* through *December*) with configurable send day/cadence; (2) Bilingual editor for the automatic **Post-Visita** email template and centralized inbox of all submitted **Visit Feedbacks**; and (3) **Segment Broadcast Composer** to send targeted announcements (such as a newly opened grade for a filtered birth-date range) to selected family segments.
FR-20B: `/admin-hub/` Section 5 — School Calendar Manager (Editable for Public Web `/visit/` & `/rise-community/`) — Allow administration to create, edit, reorder, or delete bilingual (`EN`/`ES`) school calendar dates and periods (`academic_term`, `holiday_break` indicating when no classes/visits occur, `festival` such as *Enchanted Forest, Nativity Play, Maypole Dance, Advent Spiral*, and `community` events) with a visibility toggle (`Público` vs. `Solo Interno`).
FR-20C: `/admin-hub/` Section 6 — Tuition & Trial Cost Manager (`Costos y Colegiatura` Editable by Amanda) — Allow Director Amanda to view and edit at any time the school's public costs and bilingual (`EN`/`ES`) notes: per-active-grade **Annual tuition** (`annual_tuition`), **Semester tuition** (`semester_tuition`), and **Materials fee** (`materials_fee`), plus the school's **Trial fee** (`trial_fee` for trial days) and inclusion notes, immediately updating Chapter 5 (`/admissions-tuition/` and `/es/admissions-tuition/`) without code changes.
FR-21: Admin Hub Authentication (`admin`) for Director Amanda & Administration Staff — Enforce secure authentication for `/admin-hub/` via `/hub-gate/` for Director Amanda and administration staff (`role = 'admin'`), issuing HMAC-signed session cookies (`rws_admin_session`, `HttpOnly; Secure; SameSite=Lax`), emitting `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store`, immediately invalidating sessions upon logout or deactivation, and providing a 1-click **"Lock hub"** logout action.
FR-24: Mobile-First Speed & Accessibility Floor (`LCP <= 2.5s`, `200%` Zoom & WCAG AA Contrast) — Ensure all public pages and `/admin-hub/` achieve `LCP <= 2.5s` on mobile, maintain WCAG 2.1/2.2 AA contrast (`#405747` Forest and `#233026` Ink on `#F4EFE4` Warm Paper; `#BD9490` Dusty Rose restricted strictly to decorative non-text elements), provide `3px` solid keyboard focus rings, enforce `>= 48x48px` touch targets, pair all status colors with explicit icons and text labels, and render with `0px` involuntary horizontal overflow or clipped text across `360px`, `390px`, `768px`, and `1440px` viewports and at `200%` browser zoom.
FR-25: Complete School Data Ownership, 1-Click CSV/JSON Multi-Entity Export & Backup — Guarantee that all records of families, children (with birth dates, calculated ages, and grades), visit feedbacks, teachers, calendar events, tuition schedules, and the 12 monthly aspirational letters are owned exclusively by RISE and can be exported in 1 click to CSV or JSON from `/admin-hub/` (and CLI) for backup or reconciliation with `sales@risecostarica.com`.

### NonFunctional Requirements

NFR-1: Mobile-First Rendering Performance (`FR-24`, `AD-1`) — Public storytelling pages (`/`, Chapters 1–5, `/faq/`, `/visit/`) must deliver pre-baked HTML snapshots from `SnapshotCache` in `< 50ms` server response time and achieve Largest Contentful Paint (`LCP`) `<= 2.5s` on mobile connections, using responsive WebP/AVIF imagery (`Sharp`), explicit aspect-ratio placeholders, and lazy loading below the fold.
NFR-2: `< 60-Second` Real-Estate Lot Lead Dispatch SLA (`SM-1`, `FR-13`, `AD-4`) — 100% of `/visit/` submissions (and `/visit/feedback/` updates) with `community_lots` selected must be persisted transactionally in PostgreSQL first and dispatched asynchronously via an exponential-retry outbox worker (`< 5s` tick loop) to `sales@risecostarica.com` within `< 60 seconds`, stamping `lot_lead_sent_at` and alerting `/_health/` if any lot lead remains unsent after 60 seconds.
NFR-3: `< 10-Second` Child Birth-Date & Future-Grade Filtering Performance (`SM-3`, `FR-16`, `AD-4`) — 100% of prospect children are stored as normalized `family_children` rows with exact `DATE` birth dates and B-tree indexing on `(birth_date, is_future_grade_waitlist)` so birth-date range queries complete in `< 50ms` at the database layer and Director Amanda can filter and identify waitlisted children for a newly opened grade in `< 10 seconds` end-to-end.
NFR-4: `< 3-Minute` Educator Content & Communications Autonomy (`SM-4`, `FR-8`, `FR-19`, `FR-20`, `FR-20B`, `FR-20C`) — Director Amanda must be able to onboard/deactivate a teacher profile, edit any of the 12 Monthly Rhythm of the Year / Aspirational Letters, update school calendar dates, or modify per-grade tuition and trial costs from the `/admin-hub/` left sidebar in `< 3 minutes` with immediate cache invalidation and zero developer intervention.
NFR-5: Sacred Teaching Window & Proactive Educator Ergonomics (`UJ-3`, `FR-17`, `AD-6`) — Outbound staff confirmation alert emails (*"¿La familia X ya visitó la escuela?"* and *"¿Cómo concluyó el Trial de [Niño]?"*) must never dispatch during the `8:00 a.m. – 2:00 p.m.` classroom window; the scheduler fires outbound staff email alerts exclusively after `14:00` (`2:00 p.m.`) `America/Costa_Rica` local time (default `14:15` batch) and supports 1-tap mobile completion with a 60-second `[ Deshacer (Undo) ]` grace window.
NFR-6: WCAG 2.1 / 2.2 AA Accessibility, `200%` Zoom & Zero-Overflow Breakpoint Discipline (`FR-10`, `FR-24`, `AD-2`) — All public pages and `/admin-hub/` must pass automated and manual checks at `360px`, `390px`, `768px`, and `1440px` viewports and at `200%` browser zoom with `0px` involuntary horizontal scroll, `>= 18px` body copy (`Inter`), `>= 48x48px` touch targets, `3px` `:focus-visible` outlines, semantic HTML landmarks, and non-color state indicators (icon + text label).
NFR-7: Admin Hub Security, Token Cryptography & Child Data Privacy (`FR-21`, `AD-5`, `AD-6`, `AD-8`) — `/admin-hub/` enforces HMAC-SHA256 session cookies (`rws_admin_session` with `HttpOnly; Secure; SameSite=Lax; Max-Age=43200`) and `session_version` revocation; 1-click email alert actions and `/visit/feedback/` links use single-use HMAC-signed tokens hashed (`SHA-256`) in `action_tokens`; all private/tokenized routes emit `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store, no-cache, must-revalidate`; public pages load zero third-party tracking cookies; and server logs redact child names, birth dates, parent emails, and phone numbers outside PostgreSQL.
NFR-8: School Data Ownership, Tenant Isolation & Backup Recovery (`FR-25`, `AD-8`) — Production (`rws_prod`) and Protected Staging (`rws_staging`) run on isolated school-owned PostgreSQL 18 instances on Coolify (never sharing database credentials with external real-estate systems), backed by automated daily encrypted `pg_dump` backups (`RTO <= 4 hours`, `RPO <= 24 hours`) and continuous health checks at `GET /_health/`.

### Additional Requirements

- **AR-1 (Brownfield Baseline & Dual-Mode Locked-Template Contract — `AD-1`):** Build upon the existing approved repository baseline (`src/site/index.html`, `src/site/styles/tokens.css`, `base.css`, `components.css`, `scripts/dev-server.js`, and `src/db/migrations/001_initial_spine.sql`) rather than scaffolding a new framework. Author standalone semantic HTML5 templates under `src/site/` (`EN` at `/` and `ES` at `/es/`) hydrated by the Node.js + Hono server (`src/server/`) via `data-slot` / `data-slot-list` / `<template data-slot-item>` markers while stripping any editor-supplied `style="..."` or `<script>` tags.
- **AR-2 (Automated Blueprint Guardrails — `AD-1`, `scripts/validate-blueprints.js`):** Implement and enforce automated pre-publish validation (`scripts/validate-blueprints.js` + Playwright tests) verifying three hard structural invariants across all `EN` and `ES` templates: (1) **Zero-Button Hero Invariant** (`0` `<a>` or `<button>` elements exiting to other routes inside `.rws-scenic-hero` on `/` and Chapters 1–5); (2) **Standalone FAQ Invariant** (`.rws-faq-accordion` and `FAQPage` JSON-LD exist exclusively on `/faq/` and `/es/faq/`); and (3) **Sequential Chapter Footer Invariant** (`.rws-chapter-footer-nav` links sequentially `/` → `/waldorf-education/` → `/programs/` → `/our-teachers/` → `/rise-community/` → `/admissions-tuition/` → `/visit/` plus `/faq/`).
- **AR-3 (Idempotent Schema Evolution & Dual-Adapter Dev/Prod Repository — `AD-1`, `AD-7`):** Author `src/db/migrations/002_five_chapter_and_admin_hub_spine.sql` to evolve `001_initial_spine.sql` idempotently, creating/updating `families`, `family_children`, `school_grades`, `teacher_profiles`, `teacher_grade_assignments`, `hub_users`, `action_tokens`, `visit_feedbacks`, `aspirational_letters`, `letter_deliveries`, `school_calendar_events`, `tuition_schedules`, `admissions_events`, and `site_config` (with PostgreSQL `CHECK (translations_jsonb ? 'en' AND translations_jsonb ? 'es')` constraints), paired with a zero-dependency local dev persistence mirror (`src/db/local-store.json`) so local development and automated tests run cleanly inside or outside Docker.
- **AR-4 (Bilingual Canonical Seed Substrate — `AD-3`, `AD-7`, PRD Addendum):** Populate `seeds/` (`director-copy-and-faqs.json`, `teachers.json`, `aspirational-letters.json`, `calendar.json`, `tuition.json`) with complete bilingual (`EN` and `ES`) seed data: Director Amanda's 6 thematic chapter narratives and 10 official FAQs + Trial/Lots FAQs, active teacher profiles (`formación`, `origen`, `inspiración`), initial combined grade groups (*Kindergarten*, *Grados 1–2*, *Grados 3–4*, *Grados 5–6*) with configurable `age_cutoff_date`, school calendar terms/vacations/festivals (*Enchanted Forest, Nativity Play, Maypole Dance, Advent Spiral*), initial tuition/materials/trial cost schedules, and all **12 Monthly Rhythm of the Year / Aspirational Letters** (`calendar_month 1..12`, *January* through *December*) plus the **Immediate Welcome Letter** (`slot 0`) and the **Post-Visita** template.
- **AR-5 (Frictionless Anti-Spam, Idempotency & Audit Trail on `/visit/` — `AD-4`):** Enforce non-intrusive spam protection on `POST /api/visit` (hidden honeypot field, form render-to-submit `elapsed_ms >= 2000`, and IP rate limiting), deduplicate submissions via `idempotency_key`, and record every admissions lifecycle transition (`visit_submitted`, `lot_lead_dispatched`, `visit_confirmed_1click`, `visit_rescheduled`, `visit_no_show`, `post_visit_feedback_submitted`, `trial_started`, `trial_enrolled`, `trial_in_conversation`, `discarded_by_family`, `discarded_by_school`) as an immutable row in `admissions_events`.
- **AR-6 (Signed 1-Click Action Tokens with 60-Second Undo Grace Window — `AD-6`):** Back every 1-click option in staff alert emails and the `/admin-hub/` `Alertas Pendientes` banner with single-use HMAC-signed tokens (`GET /api/alerts/act?token=...` and `POST /api/admin/alerts/act`), queue outbound side-effect emails with `deliver_after = NOW() + INTERVAL '60 seconds'`, and render a mobile confirmation screen with a 1-click `[ Deshacer (Undo) ]` button (`POST /api/alerts/undo`) that cancels the queued email and restores the family's prior status within the 60-second grace window.
- **AR-7 (Operational Health Endpoint, CLI Export & Coolify Deployment Topology — `AD-8`):** Implement `GET /_health/` (checking DB connectivity, backup freshness, any `community_lots` lead unsent after `60s`, and any failed post-2:00 p.m. alert or monthly letter delivery), CLI and HTTP multi-entity export (`scripts/export-data.js` and `GET /api/admin/export?format=csv|json`), and Coolify deployment configurations for isolated Production (`rws_prod`) and Basic-Auth-protected Staging (`rws_staging`).

### UX Design Requirements

UX-DR1: Warm Literary Organicism Token Consolidation (`DESIGN.md`, `src/site/styles/tokens.css`) — Implement the exact color, typography, spacing, radius, and elevation tokens in `tokens.css`: Warm Paper (`#F4EFE4`), Warm Paper Elevated (`#FAF7F0`), Warm Paper Deep (`#EAE1D0`), Warm Paper Border (`#D5CFC1`), Forest (`#405747`), Forest Dark (`#2C3D31`), Forest Hover (`#334739`), Ink (`#233026`), Ink Muted (`#4A5B4F`), Sage (`#849477` / `#E7E6DB`), Ochre (`#C89B58` / `#ECE2CE`), Terracotta (`#B76F58` / `#EBDDD1`), Muted Blue (`#A7C0BE` / `#E3E5DB`), Dusty Rose (`#BD9490` / `#E9DFD6` strictly non-text decorative borders and closing chapter banners), Status Error (`#9E3B2B` / `#FDF3F1`), Status Success (`#2F5239` / `#F0F6F1`), *Cormorant Garamond* headings (`52px` hero fluid via `clamp()`, `44px`, `34px`, `24px`), *Inter* body copy (`>= 18px` default, `20px` lead, `15px` metadata, `13px` tracked uppercase eyebrow), and *Caveat* (`22px`) restricted strictly to short handwritten marginalia.
UX-DR2: `Global Book Header & Language Switcher` Component — Build the sticky top bar (`#F4EFE4` with `backdrop-filter: blur(8px)`, `1px` border `#D5CFC1`, `min-height: 48px`) displaying the RISE crest and wordmark on the left, direct links to Chapters 1–5, `/faq/`, and `/visit/`, and a pill-shaped (`999px`) 1-click `EN` ↔ `ES` language toggle that navigates directly to the paired route while preserving scroll/anchor context.
UX-DR3: `Scenic Zero-Button Hero` Component — Build the framed editorial hero container (`22px` radius, `#2C3D31` Forest Dark background, `#F4EFE4` text, `#C89B58` Ochre chapter eyebrow, organic photography/watercolor artwork) used on Cover (`/`) and Chapters 1–5 with strictly zero CTA buttons or outbound links inside `.rws-scenic-hero`.
UX-DR4: `Chapter Footer Navigation Block` Component — Build the closing watercolor banner (`#E9DFD6` Dusty Rose Tint background, `1.5px` `#BD9490` border, `22px` radius) anchored at the bottom of Cover (`/`) and Chapters 1–5, featuring the next chapter eyebrow, `34px` *Cormorant Garamond* next chapter title, primary Forest pill button (`#405747`) advancing sequentially to the next chapter, and secondary links to `/visit/` and `/faq/`.
UX-DR5: `Storytelling Pillar & Mosaic Cards` Component — Build the elevated paper cards (`#FAF7F0`, `1px` border `#D5CFC1`, `14px` radius) including the 3 interactive *Head, Heart, Hands* cards on Cover (`/`) (with botanical line art, Terracotta/Forest/Ochre top accents, and smooth tap/keyboard `Enter`/`Space` expansion) and the 6-moment photographic mosaic strip with warm `#EAE1D0` aspect-ratio placeholders and lazy loading below the fold.
UX-DR6: `Teacher Story Card` Component — Build the editorial teacher profile card on `/our-teachers/` (`#FAF7F0`, `14px` radius) displaying an `8px`-rounded portrait photo, `24px` *Cormorant Garamond* name, Sage Tint (`#E7E6DB`) role/grade badge, and three distinct narrative sections: **Formación** (training), **Origen** (where they are from), and **Inspiración** (what inspired them to teach at RISE).
UX-DR7: `Responsive Tuition & Trial Cost Card-Table` Component — Build the Chapter 5 (`/admissions-tuition/`) cost display (`#FAF7F0`, `14px` radius): on desktop (`>= 768px`), render a comparative table with a `#405747` Forest header row showing active grades, **Anual**, **Semestral**, and **Costo de Materiales** plus an Ochre Tint (`#ECE2CE`) callout banner for **Costo del Trial**; on mobile (`< 768px`, `360px`/`390px`), automatically collapse into stacked per-grade cards with explicit key-value labels and zero horizontal clipping even at `200%` zoom.
UX-DR8: `FAQ Accordion List` Component — Build the accessible accordion component used exclusively on standalone `/faq/` and `/es/faq/` (`#FAF7F0`, `14px` radius, `>= 48px` header touch target, `24px` *Cormorant Garamond* question title, `+`/`−` Forest indicator, keyboard `Enter`/`Space` `aria-expanded` toggle allowing multiple open items for comparison) organized into Amanda's 10 official school FAQs plus the dedicated *Trial & 15 RISE Community Lots* block.
UX-DR9: `Public & Internal School Calendar` Component — Build the bilingual calendar grid (`#FAF7F0`, `14px` radius) rendered on `/visit/` and `/rise-community/` using a non-color-only legend combining background tint + distinct icon + text label: active class weeks in Sage Tint (`#E7E6DB` + leaf icon), community festivals (*Maypole Dance, Enchanted Forest, Advent Spiral, Nativity Play*) in Ochre Tint (`#ECE2CE` + star icon), and vacation/recess closures (flagged unavailable for visits) in Terracotta Tint (`#EBDDD1` + pause icon).
UX-DR10: `Unified Visit Conversion Form & Repeatable Child List` Component — Build the primary conversion container on `/visit/` (`#FAF7F0`, `22px` radius, `36px` padding, `#F4EFE4` inputs with `1.5px` `#849477` Sage border and `3px` `#405747` focus ring) featuring parent contact inputs, dynamic repeatable child rows (`child_name` + exact `child_birth_date` picker + `+ Agregar otro hijo/a` pill button with `aria-live="polite"` announcements and client-state preservation on validation error), 3 large checkbox cards (`Visitar la escuela`, `Tener un trial`, `Conocer lotes en la comunidad`), in-flight submit state (*"Enviando solicitud…"*), and an in-place warm confirmation card (`#F0F6F1` background) echoing parent/child names and linking prominently to **`www.risecostarica.com`**.
UX-DR11: `Post-Visit Feedback Form` & Graceful Token State Component — Build the focused single-column card at `/visit/feedback/?token=...` (`#FAF7F0`, `1.5px` Sage border, `22px` radius) with a personalized family greeting, qualitative reflection prompts on how parents and children experienced RISE, 1-click next-step interest selectors (*Trial* / RISE community lot tour), and a calm "Already Actioned / Expired Token" card (never a raw 400/500 error) when a token was already consumed.
UX-DR12: `Hub Left Sidebar Shell & Lock Bar` Component — Build the operational frame for `/admin-hub/` featuring a persistent `260px` Left Sidebar in `#2C3D31` Forest Dark on desktop (`>= 1024px`) with `#405747` active item fill and a `4px` `#C89B58` Ochre left accent bar, collapsing into an accessible slide-over drawer (`Esc` or backdrop tap closes) on tablet/mobile (`< 1024px`), paired with a top utility bar housing the `admin` role badge, `EN`/`ES` switcher, 1-click `Exportar CSV / JSON` button, and `"Lock hub"` logout button.
UX-DR13: `Proactive 1-Click Alert Banner & Email Action Card` Component — Build the top-pinned alert banner in `/admin-hub/` and matching table-based HTML action email card (`#ECE2CE` Ochre Tint background, `2px` `#C89B58` border, `14px` radius) optimized for Director Amanda's phone at `2:15 p.m.` with full-width/large `>= 48px` 1-click pill buttons (`[ Sí, ya visitaron ]`, `[ Aún no / Reprogramaron ]`, `[ No asistieron ]`; and `[ ✅ Se inscribe ]`, `[ ⏳ Sigue en conversación ]`, `[ 🚫 La familia descartó la escuela ]`, `[ 🛑 La escuela descartó el ingreso ]`), an inline single-field calendar date picker when `[ ⏳ Sigue en conversación ]` is tapped, a 1-click `[ Deshacer (Undo) ]` confirmation toast/card, and a compact `#F0F6F1` *"✓ Todo al día"* strip when zero alerts are pending.
UX-DR14: `Admissions Family Pipeline Row & Drawer` Component — Build the `/admin-hub/` Section 1 family list and slide-over detail drawer (`#FAF7F0`, `8px` row radius) displaying parent names, 1-tap WhatsApp and email icons, child pills with calculated age and estimated grade (or `#E3E5DB` Muted Blue Tint `Grado Futuro / Lista de Espera por Edad` badge), intention badges (`#EBDDD1`/`#9E3B2B` for `Conocer lotes en la comunidad` + `sales@risecostarica.com` dispatch timestamp), status selector pill, quick-filter pills, a **Birth-Date Range / Age filter bar** (with `aria-live` result count, empty-filter recovery with `±6 months` widen button, and 1-click handoff to Section 4 Segment Broadcast), and the family detail drawer showing full status history and submitted Visit Feedback.
UX-DR15: `Flexible Grade Builder & Cutoff Bar` Component — Build the `/admin-hub/` Section 2 workspace (`#FAF7F0`, `14px` radius, `#E7E6DB` Sage Tint group headers) featuring a top **Age Cutoff Date** configuration bar that recalculates prospect/waitlist ages and grades on change, visual grade containers to create, combine (*Grados 1–2*, *Grados 3–4*, *Grados 5–6*), or split grades, and student and lead/specialty teacher roster assignment controls.
UX-DR16: `Bilingual Content & Monthly Letters Editor` Component — Build the paired `EN` / `ES` editor (`#FAF7F0`, `14px` radius; side-by-side on `>= 1024px`, segmented `English (EN)` / `Español (ES)` tabs with `#405747` active fill on `< 1024px`) across `/admin-hub/` Sections 3, 4, 5, and 6, enforcing non-empty bilingual validation before public activation (with save-as-draft recovery if one language is incomplete) for: (a) Teacher profiles (`formación`, `origen`, `inspiración`, `Activo / Inactivo`) (Sec. 3); (b) Immediate Welcome Letter + the **12 Monthly Rhythm of the Year Letters (`January–December`)**, cadence control, Post-Visit template, Visit Feedback inbox, and Segment Broadcast composer (Sec. 4); (c) School Calendar events with `Público` vs. `Solo Interno` toggle (Sec. 5); and (d) Per-grade Annual, Semester, Materials, and Trial costs + notes (Sec. 6).
UX-DR18: Strict Anti-Pattern & Interaction Guardrails (`EXPERIENCE.md`) — Enforce across all surfaces: zero buttons or outbound links inside `.rws-scenic-hero`; zero embedded FAQ accordions inside Cover or Chapters 1–5; zero pop-up lead-capture modals, chat widgets, or countdown timers; zero online credit-card checkout or automated lot reservation forms; and zero multi-field mandatory CRM call-logging forms for teachers or directors.

### FR Coverage Map

FR-1: Epic 1 - Visual system grounded in `http://localhost:4321/` (`tokens.css`, `base.css`, `components.css`)
FR-2: Epic 1 - `Zero-Button Hero` rule across Cover (`/`) and all 5 Chapters
FR-3: Epic 1 - Free top navigation + sequential `Chapter Footer Navigation`
FR-4: Epic 1 - Complete bilingual parity (`EN` at `/` and `ES` at `/es/`) with 1-click route switcher and `hreflang`
FR-5: Epic 1 - Portada (`/` and `/es/`) — *"Childhood, fully lived"* without hero buttons or embedded FAQs
FR-6: Epic 1 - Chapter 1 (`/waldorf-education/`) — Nuestro Enfoque: educating the whole human being
FR-7: Epic 1 - Chapter 2 (`/programs/`) — A Day at RISE (`8:00 a.m. – 2:00 p.m.`, K~14 vs. G1–6 of 4–10)
FR-8: Epic 1 - Chapter 3 (`/our-teachers/`) — Nuestros Maestros (`formación`, `de dónde es`, `inspiración`)
FR-9: Epic 1 - Chapter 4 (`/rise-community/`) — Community, festivals, public calendar, and living in RISE (15 lots)
FR-10: Epic 1 - Chapter 5 (`/admissions-tuition/`) — `Visitar → Trial → Inscripción` and dynamic mobile-safe costs
FR-11: Epic 1 - Standalone `/faq/` (`/es/faq/`) with Amanda's 10 official FAQs + Trial & 15 Lots section (`FAQPage` JSON-LD)
FR-12: Epic 2 - `/visit/` public School Calendar + multi-child birth-date & 3-intention conversion form with age/grade calculation
FR-13: Epic 2 - Transactional DB persistence, `< 60s` automatic lot lead routing to `sales@risecostarica.com`, and warm confirmation view
FR-14: Epic 2 - Immediate Welcome Letter + subscription to the 12 Monthly Rhythm of the Year Letters (`January–December`) with 1-click `unsubscribe`
FR-15: Epic 3 - Scalable Left-Sidebar navigation architecture in `/admin-hub/`
FR-16: Epic 3 - `/admin-hub/` Section 1: Admissions family & child pipeline CRM and `< 10s` birth-date range filter
FR-17: Epic 3 - Proactive post-2:00 p.m. 1-click visit & 4-option post-trial alerts + tokenized `/visit/feedback/` capture loop
FR-18: Epic 3 - `/admin-hub/` Section 2: Configurable `Age Cutoff Date`, flexible grade combine/split/open, and student/teacher roster assignment
FR-19: Epic 4 - `/admin-hub/` Section 3: Bilingual `/our-teachers/` teacher profile and staff rotation manager
FR-20: Epic 4 - `/admin-hub/` Section 4: Bilingual editor for Welcome Letter + 12 Monthly Rhythm Letters (`January–December`), Post-Visit template, Visit Feedback inbox, and Segment Broadcast composer
FR-20B: Epic 4 - `/admin-hub/` Section 5: Bilingual School Calendar manager with `Público` vs. `Solo Interno` visibility
FR-20C: Epic 4 - `/admin-hub/` Section 6: Dynamic per-grade Annual, Semester, Materials, and Trial cost manager
FR-21: Epic 3 - Admin Hub authentication (`admin`), signed cookies, `noindex`/`no-store`, and `"Lock hub"`
FR-24: Epic 1 - Mobile-first speed (`LCP <= 2.5s`), WCAG AA contrast, `3px` focus rings, `>= 48x48px` touch targets, `200%` zoom, and `0px` horizontal overflow
FR-25: Epic 3 - Complete school data ownership, 1-click CSV/JSON multi-entity export, and backup health monitoring

## Epic List

### Epic 1: The 5-Chapter Interactive Digital Book & Standalone FAQ (`crwaldorf.org` Public Storytelling Experience)
Relocating international families evaluating the 15 RISE community lots and local Pérez Zeledón families can read the complete bilingual (`EN` at `/` and `ES` at `/es/`) 5-Chapter Interactive Digital Book from Portada (`/`) through Chapter 5 (`/admissions-tuition/`) with the approved `http://localhost:4321/` Warm Literary Organicism aesthetic, strict `Zero-Button Hero` immersion, sequential `Chapter Footer Navigation`, dynamic teacher stories (`/our-teachers/`), public school calendar (`/rise-community/`), mobile-safe stacked tuition and trial cost cards (`/admissions-tuition/`), and Director Amanda's 10 official FAQs + Trial/Lots questions on standalone `/faq/` (`UJ-1`).
**FRs covered:** FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-24

### Epic 2: Unified `/visit/` Family Conversion, Multi-Child Age/Grade Calculation, `< 60s` Lot Lead Routing & 12 Monthly Rhythm Letters
Prospective families can check active school weeks vs. vacation closures on the public School Calendar on `/visit/` (`/es/visit/`), submit their contact details with `1..N` repeatable children (each with exact birth date) and multi-select intentions (`Visitar la escuela`, `Tener un trial`, `Conocer lotes en la comunidad`), receive a warm confirmation linking directly to `www.risecostarica.com`, trigger automatic `< 60-second` lead dispatch to `sales@risecostarica.com` when interested in a community lot, have each child's age and active or future waitlisted grade calculated automatically against the `Age Cutoff Date`, and receive the **Immediate Welcome Letter** in their submission language (`EN` or `ES`) followed by the **12 Monthly Rhythm of the Year / Aspirational Letters** (*January–December*) with 1-click `unsubscribe` (`UJ-1`, `UJ-2`).
**FRs covered:** FR-12, FR-13, FR-14

### Epic 3: Admin Hub (`/admin-hub/`) Admissions CRM, Proactive Post-2:00 p.m. 1-Click Educator Alerts, Post-Visit Feedback & Dynamic Grade Roster
Director Amanda and school administration staff can sign into the secure `/admin-hub/` workspace with its scalable Left Sidebar, view and manage all prospect families and children in **Section 1 (*Familias y Niños en Proceso de Ingreso*)**, filter children by birth-date range in `< 10 seconds` when planning a new grade opening, configure the annual `Age Cutoff Date`, dynamically combine, split, or open grades (*Kindergarten, Grados 1–2, 3–4, 5–6, Grado 7*) and manage enrolled student/teacher rosters in **Section 2 (*Familias y Niños en la Escuela por Grados*)**, export all school records in 1 click to CSV/JSON, and keep the entire admissions-to-enrollment pipeline 100% accurate from a mobile phone after `2:00 p.m.` via **Proactive 1-Click Email & Banner Alerts** (*"¿La familia X ya visitó la escuela?"* with 60s Undo grace window → triggering the automatic Post-Visit email, tokenized `/visit/feedback/?token=...` parent reflection capture, and `sales@risecostarica.com` notification; followed by the 4-option Post-Trial 1-click alert: `[ ✅ Se inscribe ]` moving the child directly into Section 2's grade roster, `[ ⏳ Sigue en conversación ]` calendar-only date picker, `[ 🚫 La familia descartó la escuela ]`, or `[ 🛑 La escuela descartó el ingreso ]`) (`UJ-2`, `UJ-3`).
**FRs covered:** FR-15, FR-16, FR-17, FR-18, FR-21, FR-25

### Epic 4: Admin Hub Bilingual Editorial, Teacher Profiles, 12 Monthly Rhythm Letters & Live Calendar/Tuition Control
From `/admin-hub/` Left-Sidebar **Sections 3, 4, 5, and 6**, Director Amanda and administration staff can autonomously manage the school's living content and automated communications in `< 3 minutes` without developer intervention: onboard, edit, or deactivate teacher profiles (`formación`, `de dónde es`, `inspiración`) for `/our-teachers/` (**Section 3: Maestros**); edit the Immediate Welcome Letter, the **12 Monthly Rhythm of the Year Letters (`January–December`)**, and the Post-Visit template, review the centralized Visit Feedback inbox, and send targeted segment broadcasts to families filtered by child birth date for new grade openings (**Section 4: Seguimiento y Comunicaciones**); publish `Público` vs. `Solo Interno` school calendar events/festivals/vacations (**Section 5: Calendario Escolar**); and update per-grade Annual, Semester, Materials, and Trial costs live on `/admissions-tuition/` (**Section 6: Costos y Colegiatura**) (`UJ-2`, `UJ-4`).
**FRs covered:** FR-19, FR-20, FR-20B, FR-20C

## Epic 1: The 5-Chapter Interactive Digital Book & Standalone FAQ (`crwaldorf.org` Public Storytelling Experience)

Relocating international families evaluating the 15 RISE community lots and local Pérez Zeledón families can read the complete bilingual (`EN` at `/` and `ES` at `/es/`) 5-Chapter Interactive Digital Book from Portada (`/`) through Chapter 5 (`/admissions-tuition/`) with the approved `http://localhost:4321/` Warm Literary Organicism aesthetic, strict `Zero-Button Hero` immersion, sequential `Chapter Footer Navigation`, dynamic teacher stories (`/our-teachers/`), public school calendar (`/rise-community/`), mobile-safe stacked tuition and trial cost cards (`/admissions-tuition/`), and Director Amanda's 10 official FAQs + Trial/Lots questions on standalone `/faq/` (`UJ-1`).

### Story 1.1: Digital Book Design System, Bilingual Routing, Zero-Button Hero & Portada (`/`, `/es/`)

As a prospective international or local parent visiting `crwaldorf.org`,
I want to land on a warm, literary bilingual Cover page (`/` and `/es/`) with a zero-button hero, free top chapter navigation, 1-click `EN`/`ES` switching, and a closing transition to Chapter 1,
So that I can immerse myself in RISE Waldorf School's story, values, and the two ways to join RISE without premature sales pop-ups or jarring exit buttons.

**Acceptance Criteria:**

**Given** a visitor loads `/` or `/es/` on a `360px`, `390px`, `768px`, or `1440px` viewport
**When** the page renders
**Then** `src/site/styles/tokens.css`, `base.css`, and `components.css` apply the canonical Warm Literary Organicism tokens (`#F4EFE4` Warm Paper canvas, `#FAF7F0` Elevated cards, `#405747` Forest, `#2C3D31` Forest Dark, `#233026` Ink, `#849477` Sage, `#C89B58` Ochre, `#B76F58` Terracotta, `#A7C0BE` Muted Blue, `#BD9490` Dusty Rose restricted strictly to decorative borders and closing banners; *Cormorant Garamond* headings, *Inter* `>= 18px` body copy, *Caveat* `22px` short marginalia) with `0px` involuntary horizontal scroll (`FR-1`, `FR-24`, `UX-DR1`)
**And** the sticky `Global Book Header & Language Switcher` displays the RISE crest/wordmark, direct links to Chapters 1–5, `/faq/`, and `/visit/`, and a pill-shaped (`999px`, `>= 48x48px`) `EN` ↔ `ES` toggle, with zero links or references to a Parents Hub or Teachers Hub (`FR-3`, `FR-4`, `UX-DR2`).

**Given** a visitor views the Cover page (`/` or `/es/`)
**When** inspecting the Hero and narrative body sections
**Then** `.rws-scenic-hero` (*"Childhood, fully lived"*) contains `0` `<a>` or `<button>` elements exiting to other routes (`FR-2`, `UX-DR3`, `UX-DR18`)
**And** the page presents *"A school rooted in life"*, the 3 interactive *Head, Heart, Hands* cards (expanding smoothly on tap or keyboard `Enter`/`Space` with `3px` focus rings), *"The classroom has no walls"*, *"Learning begins with relationship"*, the 6-moment photographic mosaic (with `#EAE1D0` aspect-ratio placeholders and lazy loading below the fold for `LCP <= 2.5s`), and the **Two Ways to Join RISE** section (living locally or purchasing one of the 15 residential lots in the walkable RISE community) (`FR-5`, `NFR-1`, `UX-DR5`)
**And** zero embedded FAQ accordions appear on `/` or `/es/`, and the page closes with the Dusty Rose Tint (`#E9DFD6`) `Chapter Footer Navigation Block` linking sequentially to Chapter 1 (`/waldorf-education/` or `/es/waldorf-education/`) plus secondary links to `/visit/` and `/faq/` (`FR-3`, `FR-5`, `UX-DR4`).

**Given** a visitor clicks the `EN` / `ES` toggle in the header on any public route
**When** navigation completes
**Then** the router (`src/config/routes.json` and `src/server/routes/public.js`) navigates in 1 click to the exact paired route (`/` ↔ `/es/`), sets `<html lang="en|es">`, emits bidirectional `hreflang="en|es|x-default"` tags, and serves pre-baked HTML from `SnapshotCache` in `< 50ms` (`FR-4`, `NFR-1`, `AR-1`).

### Story 1.2: Chapters 1 & 2 — Our Approach (`/waldorf-education/`) & A Day at RISE (`/programs/`)

As a prospective parent reading through the digital book,
I want to read Chapter 1 (*Nuestro Enfoque* at `/waldorf-education/`) and Chapter 2 (*Un Día en RISE* at `/programs/`) in English or Spanish with sequential chapter transitions,
So that I understand how RISE integrates academic rigor with *Head, Heart, and Hands* and what the real `8:00 a.m. – 2:00 p.m.` daily rhythm looks like for Kindergarten and Grades 1–6.

**Acceptance Criteria:**

**Given** a visitor navigates to `/waldorf-education/` or `/es/waldorf-education/` (from the Cover's footer button or top header)
**When** Chapter 1 renders
**Then** it opens with a `Scenic Zero-Button Hero` (`0` outbound `<a>` or `<button>` elements) and presents Director Amanda's pedagogical narrative: educating the whole human being (*thinking, feeling, and willing / doing*), how strong academic foundations in reading, writing, spelling, and mathematics weave together with oral storytelling, imagination, handwork, movement, music, gardening, and Spanish, the 8-year Waldorf developmental progression contrasted with currently active grades (with an accessible semantic HTML progression structure), and how student progress is shared via narrative developmental reports without competitive rankings (`FR-2`, `FR-6`, `UX-DR3`, `UX-DR5`)
**And** zero FAQ accordions appear on the page, and the bottom `Chapter Footer Navigation Block` advances sequentially to Chapter 2 (`/programs/` or `/es/programs/`) with secondary links to `/visit/` and `/faq/` (`FR-3`, `FR-6`, `UX-DR4`, `UX-DR18`).

**Given** a visitor navigates to `/programs/` or `/es/programs/`
**When** Chapter 2 renders
**Then** it opens with a `Scenic Zero-Button Hero` and immerses the reader in the real **`8:00 a.m. to 2:00 p.m.`** school day at RISE: *Morning Circle*, the immersive morning *Main Lesson* block, barefoot nature recess, daily garden work (planting, watering, harvesting, and eating what they grow), music, recorders (*flauta dulce*), watercolor painting, bread baking, movement, and Spanish (`FR-2`, `FR-7`)
**And** it explicitly contrasts the play-based rhythm of **Kindergarten (~14 children accompanied by 2 teachers)** with **Grades 1–6 (small class groups of 4 to 10 children)**, contains zero embedded FAQ accordions, and closes with the `Chapter Footer Navigation Block` advancing sequentially to Chapter 3 (`/our-teachers/` or `/es/our-teachers/`) (`FR-3`, `FR-7`, `UX-DR4`, `UX-DR18`).

### Story 1.3: Chapters 3 & 4 — Dynamic Teacher Stories (`/our-teachers/`), Community, 15 Lots & Public Calendar (`/rise-community/`)

As a prospective parent evaluating RISE's faculty and community life,
I want to read Chapter 3 (*Nuestros Maestros* at `/our-teachers/`) with real teacher stories (`formación`, `de dónde es`, `inspiración`) and Chapter 4 (*La Comunidad y Vida en RISE* at `/rise-community/`) with seasonal festivals, the 15 walkable community lots, and the live public School Calendar,
So that I feel connected to the educators who will guide my children and envision my family living and participating in the RISE community.

**Acceptance Criteria:**

**Given** the database and local development store initialize (`002_five_chapter_and_admin_hub_spine.sql` and `src/db/local-store.json`)
**When** the schema and seeds (`seeds/teachers.json` and `seeds/calendar.json`) load
**Then** `teacher_profiles` and `school_calendar_events` enforce `CHECK (translations_jsonb ? 'en' AND translations_jsonb ? 'es')` with canonical keys (`role_title`, `training`, `origin`, `inspiration`, `quote`, `photo_alt` for teachers; `title`, `description`, `location_label` for calendar events) (`AR-3`, `AR-4`).

**Given** a visitor navigates to `/our-teachers/` or `/es/our-teachers/`
**When** Chapter 3 renders via `src/domain/hydrator.js`
**Then** it opens with a `Scenic Zero-Button Hero`, tells RISE's teacher mentorship and local talent hiring story, and dynamically hydrates all rows in `teacher_profiles` where `is_active = true` (ordered by `sort_order`) into `Teacher Story Card` components (`data-slot-list="teacher_profiles"`) displaying each teacher's portrait photo, name, Sage Tint role/grade badge, **Formación** (pedagogical training), **Origen** (where they are from), and **Inspiración** (what inspired them to teach at RISE) in the current page locale (`EN` or `ES`), closing with the `Chapter Footer Navigation Block` to Chapter 4 (`/rise-community/`) (`FR-2`, `FR-3`, `FR-8`, `AR-1`, `UX-DR6`).

**Given** a visitor navigates to `/rise-community/` or `/es/rise-community/`
**When** Chapter 4 renders
**Then** it opens with a `Scenic Zero-Button Hero`, narrates RISE as a community-supported school surrounded by a walkable residential community, highlights the festival cycle (*Enchanted Forest, Nativity Play, Maypole Dance, musical celebrations, Advent Spiral*), active parent participation and parent education, authentic communication and conflict repair, and how relocating families can purchase one of the **15 residential lots in the RISE community** so their children grow up walking to school (`FR-2`, `FR-9`)
**And** it dynamically renders the `Public & Internal School Calendar` (`data-slot-list="public_calendar_events"`) filtered strictly to `visibility = 'public'`, using non-color-only coding (Sage Tint `#E7E6DB` + leaf icon + label for active class weeks; Ochre Tint `#ECE2CE` + star icon + label for festivals; Terracotta Tint `#EBDDD1` + pause icon + label for vacation/recess closures), and closes with the `Chapter Footer Navigation Block` to Chapter 5 (`/admissions-tuition/`) (`FR-3`, `FR-9`, `NFR-6`, `UX-DR9`).

### Story 1.4: Chapter 5 (`/admissions-tuition/`), Standalone `/faq/` & Automated Digital Book Blueprint Guardrails

As a prospective parent completing the 5-chapter book or looking for specific answers,
I want to view the 3-step admissions path (`1. Visitar → 2. Trial → 3. Inscripción`) and mobile-readable tuition and trial costs on Chapter 5 (`/admissions-tuition/`), plus Director Amanda's 10 official FAQs and Trial/Lots details on standalone `/faq/`,
So that I have complete transparency on the admissions process, costs, and common questions before requesting a visit or trial on `/visit/`.

**Acceptance Criteria:**

**Given** the database and local store seed active grade groups (`school_grades`: *Kindergarten*, *Grados 1–2*, *Grados 3–4*, *Grados 5–6*) and their associated cost rows (`tuition_schedules` in `seeds/tuition.json`)
**When** a visitor navigates to `/admissions-tuition/` or `/es/admissions-tuition/`
**Then** Chapter 5 opens with a `Scenic Zero-Button Hero`, presents both viable entry paths (**Exploratory Visit / Lots** via `/visit/` and the 4-step **Two-Day Trial** path: Online Application `/application/` → 45-min Interview with Amanda via Calendly `calendly.com/director-crwaldorf/45min` → *Two-Day Trial* with snack & lunch included → Enrollment), family participation expectations, and hydrates the `Responsive Tuition & Trial Cost Card-Table` (`data-slot-list="tuition_schedules"`) showing each active grade's **Anual** (`annual_tuition`), **Semestral** (`semester_tuition`), and **Costo de Materiales** (`materials_fee`), plus the Ochre Tint (`#ECE2CE`) callout banner for **Costo del Trial** (`trial_fee`) and bilingual notes (`FR-2`, `FR-10`, `AR-3`, `AR-4`, `UX-DR7`)
**And** on viewports `< 768px` (`360px` and `390px`) and at `200%` browser zoom, `.rws-tuition-card-table` collapses from a multi-column table into stacked per-grade cards with explicit key-value labels and `0px` horizontal clipping, closing with the `Chapter Footer Navigation Block` leading directly to `/visit/` (and `/faq/`) (`FR-3`, `FR-10`, `FR-24`, `NFR-6`, `UX-DR7`).

**Given** a visitor navigates to `/faq/` or `/es/faq/`
**When** the standalone FAQ page renders from `seeds/director-copy-and-faqs.json`
**Then** it renders the `FAQ Accordion List` component (`>= 48px` header hit targets, keyboard `Enter`/`Space` toggling `aria-expanded="true|false"`, allowing multiple items open simultaneously) containing all **10 official FAQs from Director Amanda** (1. Learning center / accreditation status; 2. Academic preparation in reading, writing, and math; 3. Progress assessment without rankings; 4. Typical school day 8am–2pm; 5. Discipline and conflict repair; 6. Class sizes K~14 with 2 teachers and G1–6 of 4–10; 7. Parent role; 8. Transition to traditional schools and developmental reports; 9. Support for different learning styles; 10. Helping families understand Waldorf) plus the dedicated section on **how the school Trial works and how to tour the 15 available RISE community lots**, and emits valid `FAQPage` JSON-LD in `<head>` (`FR-11`, `AR-4`, `UX-DR8`).

**Given** `scripts/validate-blueprints.js` and the Playwright verification suite run against all `EN` (`/`) and `ES` (`/es/`) public routes
**When** the validation checks execute
**Then** they assert with 100% pass rate: (1) **Zero-Button Hero Invariant** (`0` `<a>` or `<button>` outbound links inside `.rws-scenic-hero` on Cover and Chapters 1–5); (2) **Standalone FAQ Invariant** (`.rws-faq-accordion` and `FAQPage` JSON-LD exist exclusively on `/faq/` and `/es/faq/`, never on Cover or Chapters 1–5); (3) **Sequential Chapter Footer Invariant** (`.rws-chapter-footer-nav` links `/` → `/waldorf-education/` → `/programs/` → `/our-teachers/` → `/rise-community/` → `/admissions-tuition/` → `/visit/` plus `/faq/`); and (4) `0px` horizontal overflow and `>= 48x48px` touch targets across `360px`, `390px`, `768px`, `1440px`, and `200%` zoom (`FR-2`, `FR-3`, `FR-11`, `FR-24`, `AR-2`, `NFR-6`, `UX-DR18`).

## Epic 2: Unified `/visit/` Family Conversion, Multi-Child Age/Grade Calculation, `< 60s` Lot Lead Routing & 12 Monthly Rhythm Letters

Prospective families can check active school weeks vs. vacation closures on the public School Calendar on `/visit/` (`/es/visit/`), submit their contact details with `1..N` repeatable children (each with exact birth date) and multi-select intentions (`Visitar la escuela`, `Tener un trial`, `Conocer lotes en la comunidad`), receive a warm confirmation linking directly to `www.risecostarica.com`, trigger automatic `< 60-second` lead dispatch to `sales@risecostarica.com` when interested in a community lot, have each child's age and active or future waitlisted grade calculated automatically against the `Age Cutoff Date`, and receive the **Immediate Welcome Letter** in their submission language (`EN` or `ES`) followed by the **12 Monthly Rhythm of the Year / Aspirational Letters** (*January–December*) with 1-click `unsubscribe` (`UJ-1`, `UJ-2`).

### Story 2.1: `/visit/` Public School Calendar, Native `/application/` Two-Day Trial Form & Automatic Age/Grade Calculator

As a prospective international or local parent planning a school visit or Two-Day Trial,
I want to view the live RISE School Calendar (showing active class weeks, festivals, `field_trip` dates, and vacation closures) and register either via the lightweight `/visit/` form (with `1..N` repeatable children, exact birth dates, and 3 intentions) OR directly via the native `/application/` Two-Day Trial Registration form (including allergies/dietary restrictions and student background notes),
So that my family and each of my children are accurately registered for their current or future grade and we can plan our visit or trial around open school weeks.

**Acceptance Criteria:**

**Given** a visitor loads `/visit/` or `/es/visit/`
**When** the page renders
**Then** it displays the bilingual `Public & Internal School Calendar` (filtered to `visibility = 'public'`) distinguishing active class weeks (`#E7E6DB` Sage Tint + leaf icon + label), community festivals (*Enchanted Forest, Nativity Play, Maypole Dance, Advent Spiral* in `#ECE2CE` Ochre Tint + star icon + label), and vacation/recess closures (`#EBDDD1` Terracotta Tint + pause icon + label indicating no live classroom visits) (`FR-12`, `UX-DR9`)
**And** it renders the `Unified Visit Conversion Form & Repeatable Child List` (`#FAF7F0` container, `22px` radius) with required parent fields (`parent_names`, `email`, `whatsapp_phone`), 1 initial child row (`child_name` + exact `child_birth_date` `YYYY-MM-DD` picker), a `+ Agregar otro hijo/a` pill button (`>= 48x48px`) that dynamically adds/removes child rows (`1..N`) with `aria-live="polite"` screen-reader announcements, 3 multi-select intention checkbox cards (`visit_school` *Visitar la escuela*, `trial_request` *Tener un trial*, `community_lots` *Conocer lotes en la comunidad*, at least 1 required), and optional `tentative_visit_date` / `notes` (`FR-12`, `UX-DR10`).

**Given** a parent submits the form with a missing required field (such as a second child's birth date or zero intentions selected)
**When** client or server validation fails
**Then** all previously typed parent and child rows remain intact in client state, an inline error message in `#9E3B2B` on `#FDF3F1` with a warning icon highlights the specific invalid field, and keyboard focus moves to the first invalid input (`UX-DR10`, `NFR-6`).

**Given** a valid submission reaches `POST /api/visit`
**When** the request passes frictionless anti-spam checks (empty honeypot, `elapsed_ms >= 2000`, IP rate limit) and `idempotency_key` deduplication (`AR-5`)
**Then** `src/domain/age-grade-calculator.js` computes each child's exact age against `site_config.age_cutoff_date`, assigns `estimated_grade_id` if an active `school_grades` row matches that age range, or sets `is_future_grade_waitlist = true` (`Grado Futuro / Lista de Espera por Edad`) if the child's age corresponds to a future unopened grade (`FR-12`, `NFR-3`)
**And** the server executes an atomic database transaction inserting into `families` (persisting `preferred_locale = 'en'|'es'` from the submission route and initializing `next_alert_at` to `14:15 America/Costa_Rica` on `tentative_visit_date` or `created_at + 72 hours`), `family_children` (`1..N` rows indexed on `(birth_date, is_future_grade_waitlist)`), and an immutable `visit_submitted` row in `admissions_events` before returning the HTTP response (`FR-12`, `FR-13`, `NFR-3`, `AR-3`, `AR-5`).

**Given** a family chooses Path B and submits the native bilingual **Two-Day Trial Application** at `/application/` or `/es/application/` (`POST /api/application`)
**When** validation passes
**Then** the server persists full pre-trial student details—including `allergies_dietary` (highlighted later for Kitchen safety), `student_background_notes` (for teacher review), and `application_completed_at`—directly into `/admin-hub/` Section 1 (retiring the external application form and Google Sheet *Potential Students* / *Trial students* tabs), sends the automated Welcome Email containing Amanda's Calendly link (`https://calendly.com/director-crwaldorf/45min`), and notifies Amanda and Jaky (`jakelinj@crwaldorf.org`) (`FR-12`, `SOP-NEW-STUDENTS-DIGITAL.md`).

### Story 2.2: `< 60-Second` Real-Estate Lot Lead Routing (`sales@risecostarica.com`) & Warm Confirmation Experience

As a relocating parent interested in both RISE Waldorf School and purchasing one of the 15 residential lots in the RISE community (and as Alejandra on the RISE commercial team),
I want every `/visit/` submission with `Conocer lotes en la comunidad` (`community_lots`) to be routed automatically within `< 60 seconds` to `sales@risecostarica.com` while showing the family a warm confirmation card with a direct link to `www.risecostarica.com`,
So that real-estate and school visits are coordinated immediately without losing a single lot buyer lead.

**Acceptance Criteria:**

**Given** a family submits `/visit/` (`/es/visit/`) with any combination of intentions
**When** the database transaction commits
**Then** the form transitions in-place (without a jarring full-page reload) from the in-flight *"Enviando solicitud…"* state to the warm confirmation card (`#F0F6F1` background, `#849477` Sage border) echoing the parents' and children's names, confirming that the Welcome Letter has been sent to their email, and presenting a prominent button linking directly to **`www.risecostarica.com`** (`FR-13`, `UX-DR10`)
**And** the server queues an immediate notification to school Admissions with the complete family and child profile (`FR-13`).

**Given** a family submits `/visit/` with `[x] Conocer lotes en la comunidad` (`'community_lots' = ANY(families.intentions)`)
**When** the transaction commits
**Then** `src/domain/lot-router.js` queues a high-priority outbox dispatch processed on a `< 5-second` tick loop with exponential retry that delivers a structured bilingual lead payload (parent names, email, WhatsApp/phone, every child's name, exact birth date, calculated age, and estimated grade, all selected intentions, and notes) to **`sales@risecostarica.com`** within **`< 60 seconds`** (`FR-13`, `NFR-2`)
**And** upon SMTP delivery confirmation, the worker stamps `families.lot_lead_sent_at = NOW()` and appends an immutable `lot_lead_dispatched` row to `admissions_events` (`AR-5`, `NFR-2`).

### Story 2.3: Immediate Welcome Letter, 12 Monthly Rhythm of the Year Letters Engine (`January–December`) & 1-Click Unsubscribe

As a prospective parent who has registered on `/visit/`,
I want to immediately receive the **Welcome Letter (Carta de Bienvenida)** in my chosen language (`EN` or `ES`) and automatically receive the **12 Monthly Rhythm of the Year / Aspirational Letters** (`calendar_month 1..12`, *January* through *December*) explaining what is happening at RISE each month and why it matters in Waldorf pedagogy (with a 1-click unsubscribe option),
So that my family stays meaningfully connected to the living rhythm of RISE throughout the year while we prepare for our visit, trial, or relocation.

**Acceptance Criteria:**

**Given** `seeds/aspirational-letters.json` is loaded into `aspirational_letters`
**When** the database initializes
**Then** `aspirational_letters` contains bilingual (`EN` and `ES`) rows enforcing `CHECK (translations_jsonb ? 'en' AND translations_jsonb ? 'es')` for slot `0` (**Immediate Welcome Letter**) and slots `1..12` mapped to all 12 calendar months (`calendar_month 1..12`, *January* through *December*, highlighting the monthly school rhythm and seasonal festivals such as *Maypole Dance* in May, *Enchanted Forest* in October, and *Advent Spiral & Nativity Play* in November/December) plus the `post_visit` template (`FR-14`, `AR-3`, `AR-4`).

**Given** a new family registers on `/visit/` (in `en`) or `/es/visit/` (in `es`)
**When** `src/domain/letters-engine.js` processes the new family record
**Then** it immediately dispatches slot `0` (**Immediate Welcome Letter**) strictly in `families.preferred_locale` (`en` or `es`, including the direct link to `www.risecostarica.com` when `community_lots` was selected), records the delivery in `letter_deliveries`, and subscribes the family to receive the monthly letters (`slots 1..12`) corresponding to each calendar month (`calendar_month 1..12`) (`FR-13`, `FR-14`).

**Given** the monthly letters worker evaluates active subscribed families (`families.unsubscribed_at IS NULL` and status not discarded)
**When** the configured send day for the current `calendar_month` (`1..12`) arrives
**Then** it dispatches that month's active letter from `aspirational_letters` in each family's `preferred_locale` without sending duplicate letters for the same month (`FR-14`)
**And** every outbound letter footer contains a 1-click signed unsubscribe link (`GET /api/unsubscribe?token=<signed_token>`) which, when clicked, sets `families.unsubscribed_at = NOW()`, cancels any pending `letter_deliveries` for that family, and renders a calm bilingual confirmation page (`FR-14`).

### Story 2.4: Native Bilingual Two-Day Trial Application (`/application/`), Allergies/Dietary Capture & Amanda Calendly Integration

As a prospective parent ready to apply directly for a Two-Day Trial (Experience Day Registration),
I want to complete a native bilingual online application at `/application/` (`/es/application/`) capturing my child's background notes and allergies/dietary restrictions, receive an immediate Welcome Email with Amanda's Calendly link and Jaky's contact details, and have the record appear directly inside `/admin-hub/` Section 1,
So that the external application form and Google Sheet *Potential Students* / *Trial students* tabs are retired while families get clear next steps right away.

**Acceptance Criteria:**

**Given** a family navigates to `/application/` or `/es/application/` (Path B direct Two-Day Trial entry)
**When** the page renders
**Then** it presents the bilingual Experience Day / Two-Day Trial Registration form with parent contact fields (`parent_names`, `email`, `whatsapp_phone`), repeatable `1..N` child rows (`child_name`, exact `child_birth_date`, **`allergies_dietary`** for Kitchen safety, and **`student_background_notes`** for teacher review), optional `tentative_visit_date`, and a direct link to Director Amanda's 45-minute Calendly (`https://calendly.com/director-crwaldorf/45min`) (`FR-12`, `SOP-NEW-STUDENTS-DIGITAL.md`).

**Given** a valid application is submitted (`POST /api/application`)
**When** the transaction commits
**Then** it calculates each child's age/estimated grade against `site_config.age_cutoff_date`, writes the family and children directly into `families` and `family_children` (setting `application_completed_at = NOW()`, replacing the Google Sheet *Potential Students* / *Trial students* tabs), appends an immutable event to `admissions_events`, sends the automated Welcome Email containing the 4 steps, Amanda's Calendly link (`https://calendly.com/director-crwaldorf/45min`), and Jaky's contact (`jakelinj@crwaldorf.org`, `(506) 7011 7892`), and notifies Amanda and Jaky (`FR-12`, `FR-13`, `SOP-NEW-STUDENTS-DIGITAL.md`).

**Given** Story 2.4 ships to working code
**When** the story moves to `done`
**Then** [SOP-NEW-STUDENTS-DIGITAL.md](../../SOP-NEW-STUDENTS-DIGITAL.md) updates the Path B / Step 1 status from `Planned` to `Live` and appends a dated entry to its Automated Change Log (`AGENTS.md`).

## Epic 3: Admin Hub (`/admin-hub/`) Admissions CRM, Proactive Post-2:00 p.m. 1-Click Educator Alerts, Post-Visit Feedback & Dynamic Grade Roster

Director Amanda and school administration staff can sign into the secure `/admin-hub/` workspace with its scalable Left Sidebar, view and manage all prospect families and children in **Section 1 (*Familias y Niños en Proceso de Ingreso*)**, filter children by birth-date range in `< 10 seconds` when planning a new grade opening, configure the annual `Age Cutoff Date`, dynamically combine, split, or open grades (*Kindergarten, Grados 1–2, 3–4, 5–6, Grado 7*) and manage enrolled student/teacher rosters in **Section 2 (*Familias y Niños en la Escuela por Grados*)**, export all school records in 1 click to CSV/JSON, and keep the entire admissions-to-enrollment pipeline 100% accurate from a mobile phone after `2:00 p.m.` via **Proactive 1-Click Email & Banner Alerts** (*"¿La familia X ya visitó la escuela?"* with 60s Undo grace window → triggering the automatic Post-Visit email, tokenized `/visit/feedback/?token=...` parent reflection capture, and `sales@risecostarica.com` notification; followed by the 4-option Post-Trial 1-click alert: `[ ✅ Se inscribe ]` moving the child directly into Section 2's grade roster, `[ ⏳ Sigue en conversación ]` calendar-only date picker, `[ 🚫 La familia descartó la escuela ]`, or `[ 🛑 La escuela descartó el ingreso ]`) (`UJ-2`, `UJ-3`).

### Story 3.1: Admin Hub Authentication (`admin`), `/hub-gate/` & `/admin-hub/` Scalable Left-Sidebar Shell

As Director Amanda or an authorized school administration staff member,
I want to sign into `/admin-hub/` through a secure authentication gate (`/hub-gate/`) and navigate a clean Left-Sidebar workspace with 1-click `"Lock hub"` logout,
So that school admissions and operations are protected from unauthorized access and organized in an extensible, non-cluttered layout that works on both my laptop and my mobile phone.

**Acceptance Criteria:**

**Given** an unauthenticated user navigates to `/admin-hub/` or calls `/api/admin/*`
**When** `src/server/middleware/role-auth.js` evaluates the request
**Then** unauthenticated requests redirect immediately to `/hub-gate/` (`/es/hub-gate/`) with a clear session-locked message (or `HTTP 401/403` for API calls) (`FR-21`, `NFR-7`)
**And** every response on `/admin-hub/*` and `/hub-gate/*` emits `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store, no-cache, must-revalidate` (`FR-21`, `NFR-7`).

**Given** Director Amanda or an authorized team member (**Amanda Easton**, **Jakelin "Jaky" Jiron Arias**, **Anastasia**, or **Justin**) submits valid credentials on `/hub-gate/` (`POST /api/hub-unlock`)
**When** authentication succeeds against `hub_users` (`is_active = true`, `role = 'admin'`)
**Then** the server issues a signed HMAC-SHA256 `rws_admin_session` cookie (`HttpOnly; Secure; SameSite=Lax; Max-Age=43200; Path=/`) encoding `user_id`, `hub_scope: "admin"`, and `session_version`, and redirects to `/admin-hub/` (`FR-21`, `NFR-7`, `AR-3`).

**Given** an authenticated administrator views `/admin-hub/`
**When** the workspace renders
**Then** it displays the `Hub Left Sidebar Shell & Lock Bar` (`#2C3D31` Forest Dark `260px` persistent left sidebar on `>= 1024px` with `#405747` active item fill and `4px` `#C89B58` Ochre left accent bar; collapsing to an accessible slide-over drawer on `< 1024px` that closes on `Esc` or backdrop tap) containing the 6 operational modules: (1) *Familias y Niños en Proceso de Ingreso*, (2) *Familias y Niños en la Escuela (por Grados)*, (3) *Maestros*, (4) *Seguimiento y Comunicaciones*, (5) *Calendario Escolar*, and (6) *Costos y Colegiatura* (`FR-15`, `UX-DR12`)
**And** clicking `"Lock hub"` (`POST /api/hub-lock`) clears the session cookie (`Max-Age=0; Path=/`), increments `hub_users.session_version` in the database, and redirects `303 See Other` to `/hub-gate/` (`FR-21`, `UX-DR12`).

### Story 3.2: `/admin-hub/` Section 1 — Admissions Family & Child Pipeline CRM and `< 10-Second` Birth-Date Range Filter

As Director Amanda managing school admissions in `/admin-hub/` Section 1 (*Familias y Niños en Proceso de Ingreso*),
I want to view all prospect families and their children with calculated ages, estimated grades, and intention badges, update their pipeline status, and filter children by birth-date range in `< 10 seconds`,
So that I can immediately see which families want to visit, trial, or tour the 15 RISE lots, and quickly identify all waitlisted children who match the age range when we open a new grade.

**Acceptance Criteria:**

**Given** Director Amanda opens Section 1 (*Familias y Niños en Proceso de Ingreso*) in `/admin-hub/`
**When** the prospect list renders via `Admissions Family Pipeline Row & Drawer`
**Then** each family row (`#FAF7F0`, `8px` radius) displays parent names, 1-tap WhatsApp and email contact links, child pills showing each child's name, exact birth date, calculated age, and estimated active grade (or the `#E3E5DB` Muted Blue Tint **`Grado Futuro / Lista de Espera por Edad`** badge), visual intention badges (`Visitar la escuela`, `Tener un trial`, and `#EBDDD1`/`#9E3B2B` `Conocer lotes en la comunidad` displaying the `sales@risecostarica.com` dispatch timestamp), and an interactive status selector (`Nuevo` → `Visita Agendada` → `Visitó la Escuela` → `En Trial` → `Inscrito` / `En Espera (Futuro Grado)` / `Descartado por la Familia` / `Descartado por la Escuela`) (`FR-16`, `UX-DR14`).

**Given** Amanda uses the quick-filter pills (`Con interés en Lote`, `Ya visitaron la escuela`, `En Trial`, `Lista de Espera / Grado Futuro`) or enters a start and end date in the **Birth-Date Range / Age Filter**
**When** the filter query executes against the B-tree indexed `family_children(birth_date, is_future_grade_waitlist)` table
**Then** matching families and children return in `< 50ms` DB time (`< 10 seconds` end-to-end workflow, `NFR-3`), announcing the result count via `aria-live="polite"` (e.g., *"3 niños encontrados en este rango de fecha de nacimiento"*) and surfacing a 1-click button to pass that filtered segment to Section 4's Segment Broadcast composer (`FR-16`, `NFR-3`, `UX-DR14`)
**And** if a birth-date range matches zero children, the view displays a clear empty state with the current `Age Cutoff Date` reference, a `[ Limpiar filtros ]` pill, and a 1-click option to widen the birth-date range by `±6 months` (`UX-DR14`).

**Given** Amanda, Jaky, Anastasia, or Justin clicks any family row in Section 1
**When** the slide-over family detail drawer opens
**Then** it displays all parent and child details, lot-routing delivery status, the **Pre-Trial Operational Checklist** (Amanda `[ Interview Completed ]` + **Student Placement** grade + `[ Visit Approved ]`, Anastasia `[ Invoice Sent ]`, Justin `[ Payment Confirmed ]`, Classroom & Subject Teachers notified link, **Kitchen notified with highlighted `allergies_dietary`**, automatic School Calendar clash check warning on `holiday_break` or `field_trip` dates, and the 9-item **Day-of Visit Preparation Checklist**), the chronological `admissions_events` audit timeline, and both submitted **Teacher Observations** (`/trial/observation/`) and **Family Visit Feedback** (`/visit/feedback/`) (`FR-16`, `FR-17`, `AR-5`, `UX-DR14`, `SOP-NEW-STUDENTS-DIGITAL.md`).

### Story 3.3: Proactive Post-2:00 p.m. 1-Click Visit Confirmation Alert, 60-Second Undo Grace Window & Tokenized Post-Visit Feedback Loop (`/visit/feedback/`)

As Director Amanda finishing the `8:00 a.m. – 2:00 p.m.` school day,
I want to receive a proactive 1-click alert on my phone after `2:00 p.m.` asking *"¿La familia X ya visitó la escuela?"* (also pinned at the top of `/admin-hub/`) that updates the family's status, sends them the Post-Visit email with a tokenized `/visit/feedback/` link, and notifies `sales@risecostarica.com` in a single tap (with a 60-second Undo button),
So that our admissions pipeline and post-visit follow-up stay 100% up to date without teachers or directors ever having to log in and fill out CRM forms.

**Acceptance Criteria:**

**Given** a family in status `'new'` or `'visit_scheduled'` (with `admissions_alerts_halted = false`) reaches their `tentative_visit_date` or `72 hours` since registration
**When** `src/domain/alert-scheduler.js` evaluates pending alerts
**Then** the alert appears immediately in the top-pinned `Proactive 1-Click Alert Banner & Email Action Card` (`#ECE2CE` Ochre Tint, `2px` `#C89B58` border) at the top of `/admin-hub/` (or shows the compact `#F0F6F1` *"✓ Todo al día"* strip when zero alerts are pending), while outbound staff alert emails to Amanda fire **exclusively after `14:00` (`2:00 p.m.`) `America/Costa_Rica` local time** (default `14:15` batch), never during `8:00 a.m. – 2:00 p.m.` classroom hours (`FR-17`, `NFR-5`, `UX-DR13`).

**Given** Amanda taps one of the three `>= 48x48px` 1-click buttons (`[ Sí, ya visitaron ]`, `[ Aún no / Reprogramaron ]`, or `[ No asistieron ]`) in her mobile email (`GET /api/alerts/act?token=<signed_token>`) or in the `/admin-hub/` top banner (`POST /api/admin/alerts/act`)
**When** the server validates the single-use SHA-256 hashed token in `action_tokens` (`AR-3`, `AR-6`, `NFR-7`)
**Then** it executes the status transition idempotently, queues any outbound emails in the outbox with `deliver_after = NOW() + INTERVAL '60 seconds'`, and displays a mobile confirmation card with a 1-click **`[ Deshacer (Undo) ]`** button (`POST /api/alerts/undo`) that cancels the queued email and restores the prior status if tapped within 60 seconds (`AR-6`, `NFR-5`, `UX-DR13`):
- If **`[ Sí, ya visitaron ]`**: Updates `families.status = 'visited'`, issues a signed `visit_feedback` token, queues the automatic **Post-Visita** email in `families.preferred_locale` (thanking the family, inviting them to a *Trial*, and linking to `/visit/feedback/?token=<signed_token>`, CC Anastasia & Amanda), queues a visit-completed notification to `sales@risecostarica.com` if `'community_lots' = ANY(intentions)`, and surfaces a 1-click `[ Pasar a Trial ]` single-date picker (`POST /api/alerts/trial-date`) (`FR-17`).
- If **`[ Aún no / Reprogramaron ]`**: Snoozes `families.next_alert_at` by `+3 days` so the lead is never forgotten (`FR-17`).
- If **`[ No asistieron ]`**: Queues a warm automatic rescheduling email to the family in `families.preferred_locale` (`FR-17`).
- If the token was already consumed, renders a calm *"Esta confirmación ya fue registrada. ¡Gracias!"* card (`UX-DR11`).

**Given** parents click their tokenized link to `/visit/feedback/?token=<signed_token>` (or `/es/visit/feedback/?token=<signed_token>`)
**When** they submit the `Post-Visit Feedback Form` (`POST /api/visit-feedback` with how they and their children felt, questions, and 1-click *Trial* / community lot interest)
**Then** the server persists the feedback in `visit_feedbacks` (rendering it inside the family drawer in `/admin-hub/` Section 1 and Section 4's Feedback Inbox), emails the feedback to Amanda (and to `sales@risecostarica.com` if `community_lots` was already selected), and if the family newly checks `interested_in_lots = true`, atomically appends `'community_lots'` to `families.intentions` and triggers `LotRouter` (`< 60s`) to `sales@risecostarica.com` (`FR-17`, `NFR-2`, `UX-DR11`).

### Story 3.4: 4-Option Post-Trial 1-Click Triage, Section 2 Dynamic Grade Builder (`Age Cutoff Date`, Combine/Split/Open) & 1-Click CSV/JSON Data Export

As Director Amanda managing trial outcomes, active grades, and school data in `/admin-hub/`,
I want a 1-click post-trial alert (*"¿Cómo concluyó el Trial de [Nombre del niño]?"*) with 4 real options (including a calendar-only date picker for *"Sigue en conversación"*, bilateral discard options that stop future alerts, and 1-click enrollment into Section 2), a flexible Grade Builder in Section 2 to set the `Age Cutoff Date`, combine or split grades, and assign students and teachers, plus a 1-click CSV/JSON export of all school data,
So that enrolled children move seamlessly into their grade rosters, Combined/Individual grades adapt as RISE grows, and RISE retains 100% ownership of its data.

**Acceptance Criteria:**

**Given** a family's Two-Day Trial dates are confirmed and approved in `/admin-hub/` Section 1
**When** the Trial automation engine runs
**Then** it sends the **Trial Confirmation Email** (CC Anastasia: Amanda's Calendly link if unbooked, classroom details, water bottle & change of clothes reminder, notice that RISE provides snack & lunch, and allergies reminder), sends the **Thursday Faculty Agenda Digest** to Jaky & Amanda verifying zero `field_trip` crossovers and flagging unpaid invoices for Justin, sends the **Day-Before Family Reminder**, and on the day of the trial dispatches the tokenized **Teacher Observation Form** (`/trial/observation/?token=<signed_token>`) saving directly into `teacher_observations` (`FR-17`, `SOP-NEW-STUDENTS-DIGITAL.md`).

**Given** a family in status `'in_trial'` reaches `trial_end_date` (after `14:00 America/Costa_Rica`)
**When** the post-trial 1-click alert (*"¿Cómo concluyó el Trial de [Nombre del niño]?"*) fires in Amanda's email and the `/admin-hub/` top banner (displaying **both Teacher Observation and Family Feedback**)
**Then** tapping one of the 4 signed 1-click buttons (with the 60-second `[ Deshacer (Undo) ]` grace window) executes:
- **`[ ✅ Se inscribe ]`**: Updates `families.status = 'enrolled'`, assigns the family's children (`assigned_grade_id`) to their corresponding active grade in **Section 2 (*Familias y Niños en la Escuela por Grados*)**, and records `trial_enrolled` in `admissions_events` (`FR-17`, `FR-18`).
- **`[ ⏳ Sigue en conversación ]`**: Opens **only a single calendar date picker** (`POST /api/alerts/follow-up-date`, zero mandatory text inputs) that sets `families.next_alert_at` to `14:15 America/Costa_Rica` on the chosen follow-up date (`FR-17`, `UX-DR13`).
- **`[ 🚫 La familia descartó la escuela ]`** or **`[ 🛑 La escuela descartó el ingreso ]`** (also available post-visit): Updates `families.status` to the chosen discard state, records `archive_reason`, sets `admissions_alerts_halted = true` (immediately halting all future admissions reminders/letters), and notifies `sales@risecostarica.com` if `'community_lots' = ANY(intentions)` (`FR-17`, `UX-DR13`).

**Given** Director Amanda opens **Section 2 (*Familias y Niños en la Escuela por Grados*)** in `/admin-hub/` (`Flexible Grade Builder & Cutoff Bar`)
**When** she updates the annual **Age Cutoff Date** (`site_config.age_cutoff_date`), combines two grades (e.g., *Grado 1* + *Grado 2* → *Grados 1–2*), splits a combined group into individual grades (*Grados 1–2* → *Grado 1* and *Grado 2*), opens a new grade (*Grado 7*), or assigns enrolled children and lead/specialty teachers (`teacher_grade_assignments`)
**Then** the server transactionally updates `school_grades`, `family_children.assigned_grade_id`, and `teacher_grade_assignments`, automatically recalculates `calculated_age_years`, `estimated_grade_id`, and `is_future_grade_waitlist` across all prospect/waitlisted children, and invalidates `SnapshotCache` without code changes (`FR-18`, `AR-3`, `UX-DR15`).

**Given** an authenticated administrator clicks `Exportar CSV / JSON` in the `/admin-hub/` top bar (`GET /api/admin/export?format=csv|json`) or runs `scripts/export-data.js`, or an uptime monitor checks `GET /_health/`
**When** the request executes
**Then** the export endpoint streams a complete timestamped bundle of `families`, `family_children` (with birth dates, calculated ages, and grades), `visit_feedbacks`, `teacher_observations`, `teacher_profiles`, `aspirational_letters`, `school_calendar_events`, and `tuition_schedules`, while `GET /_health/` reports database connectivity, backup freshness, any `community_lots` lead unsent after `60 seconds`, and any failed post-2:00 p.m. alert or monthly letter delivery (`FR-25`, `NFR-8`, `AR-7`, `UX-DR12`).

### Story 3.5: SOP Two-Day Trial Operations — Team Accounts, Pre-Trial & Day-of Checklists, Field-Trip Clash Checks, Automated Trial Emails & Native Teacher Observation Form (`/trial/observation/`)

As Director Amanda, Coordinator Jaky, Billing Admin Anastasia, and Finance Justin running Two-Day Trials inside `/admin-hub/`,
I want dedicated team accounts, a live Pre-Trial & 9-item Day-of Visit Preparation Checklist, automatic `holiday_break` / `field_trip` calendar clash warnings, automated Trial emails (Confirmation CC Anastasia, Thursday Faculty Agenda digest, Day-Before reminder), and a native tokenized Teacher Observation Form (`/trial/observation/?token=...`) paired with Family Feedback on Amanda's post-trial alert,
So that the entire Two-Day Trial SOP runs reliably inside `/admin-hub/` with zero duplicate lists, zero missed allergy notices for Kitchen, and zero email chasing for payments.

**Acceptance Criteria:**

**Given** `/admin-hub/` initializes team `admin` access
**When** authentication seeds/provisions staff users (`hub_users` with `role = 'admin'`)
**Then** dedicated accounts are supported for **Amanda Easton** (Director), **Jakelin "Jaky" Jiron Arias** (School Coordinator — `jakelinj@crwaldorf.org`), **Anastasia** (Administration & Billing), and **Justin** (Finance), while Classroom Teachers, Subject Teachers, and Kitchen Staff receive automated notifications/tokenized links without needing `/admin-hub/` logins (`FR-21`, `SOP-NEW-STUDENTS-DIGITAL.md`).

**Given** Jaky schedules `trial_start_date` and `trial_end_date` in a child's Section 1 drawer
**When** those dates overlap any `school_calendar_events` row categorized as `holiday_break` or `field_trip`
**Then** the UI immediately warns of the clash and lists the conflicting event title and dates before confirmation, preventing field-trip crossovers (`FR-16`, `FR-20B`, `SOP-NEW-STUDENTS-DIGITAL.md`).

**Given** a family moves into the Two-Day Trial workflow inside `/admin-hub/` Section 1
**When** the team works through the **Pre-Trial Operational Checklist** and **9-item Day-of Visit Preparation Checklist**
**Then** Amanda can mark `[ Interview Completed ]`, assign **Student Placement** (grade), and click `[ Visit Approved ]` (triggering Anastasia's invoice alert); Anastasia can toggle **`[ Invoice Sent ]`** (`invoice_sent_at`); Justin can toggle **`[ Payment Confirmed ]`** (`payment_confirmed_at` / `payment_confirmed_by`); Jaky sees live paid status plus highlighted **`allergies_dietary`** for **Kitchen** notification and teacher-review status; and all 9 Day-of items persist in `day_of_checklist_jsonb` (`FR-16`, `SOP-NEW-STUDENTS-DIGITAL.md`).

**Given** Trial dates are approved and confirmed
**When** the SOP email automation runs
**Then** it dispatches: (1) **Trial Confirmation Email** (CC Anastasia: welcome, Amanda's Calendly link if unbooked, classroom details, water bottle & change of clothes reminder, notice that RISE provides snack & lunch, and allergies confirmation); (2) **Thursday Faculty Agenda Digest** to Jaky & Amanda verifying zero `field_trip` crossovers and flagging unpaid invoices for Justin; (3) **Day-Before Family Reminder**; (4) **Day-of tokenized Teacher Observation Form** (`/trial/observation/?token=<signed_token>`, persisted to `teacher_observations`); and (5) **Day-after Family Feedback Form** (`/visit/feedback/?token=<signed_token>`, CC Anastasia & Amanda), displaying **both Teacher Observation and Family Feedback** on Amanda's post-2:00 p.m. 1-click decision alert (moving enrolled children to Section 2 while keeping final enrollment paperwork marked as pending for v1) (`FR-17`, `SOP-NEW-STUDENTS-DIGITAL.md`).

**Given** Story 3.5 ships to working code
**When** the story moves to `done`
**Then** [SOP-NEW-STUDENTS-DIGITAL.md](../../SOP-NEW-STUDENTS-DIGITAL.md) updates the corresponding SOP steps from `Planned` to `Live` and appends a dated entry to its Automated Change Log (`AGENTS.md`).

## Epic 4: Admin Hub Bilingual Editorial, Teacher Profiles, 12 Monthly Rhythm Letters & Live Calendar/Tuition Control

From `/admin-hub/` Left-Sidebar **Sections 3, 4, 5, and 6**, Director Amanda and administration staff can autonomously manage the school's living content and automated communications in `< 3 minutes` without developer intervention: onboard, edit, or deactivate teacher profiles (`formación`, `de dónde es`, `inspiración`) for `/our-teachers/` (**Section 3: Maestros**); edit the Immediate Welcome Letter, the **12 Monthly Rhythm of the Year Letters (`January–December`)**, and the Post-Visit template, review the centralized Visit Feedback inbox, and send targeted segment broadcasts to families filtered by child birth date for new grade openings (**Section 4: Seguimiento y Comunicaciones**); publish `Público` vs. `Solo Interno` school calendar events/festivals/vacations (**Section 5: Calendario Escolar**); and update per-grade Annual, Semester, Materials, and Trial costs live on `/admissions-tuition/` (**Section 6: Costos y Colegiatura**) (`UJ-2`, `UJ-4`).

### Story 4.1: `/admin-hub/` Section 3 — Bilingual Teacher Profile & Staff Rotation Manager (`/our-teachers/`)

As Director Amanda or an administration staff member managing faculty profiles in `/admin-hub/` Section 3 (*Maestros*),
I want to add, edit, reorder, or deactivate teacher profiles (`formación`, `de dónde es`, `inspiración` in English and Spanish) from one screen so Chapter 3 (`/our-teachers/` and `/es/our-teachers/`) updates immediately,
So that onboarding a new local teacher or updating the website when there is staff rotation takes under 3 minutes without developer assistance.

**Acceptance Criteria:**

**Given** Director Amanda opens **Section 3 (*Maestros*)** in `/admin-hub/`
**When** the `Bilingual Content & Monthly Letters Editor` renders
**Then** it lists all active and inactive teachers (`teacher_profiles`) and provides an editor with side-by-side (`>= 1024px`) or segmented-tab (`< 1024px`) `English (EN)` and `Español (ES)` fields for: full name, portrait photo, sort order, accompanied grade/subject, **Formación** (`training`), **De dónde es** (`origin`), and **Qué lo/la inspiró a ser maestro/a en RISE** (`inspiration`), plus an `Activo / Inactivo` toggle (`FR-19`, `UX-DR16`).

**Given** Amanda creates or edits a teacher and sets their status to `Activo`
**When** she clicks Save (`POST /api/admin/teachers`)
**Then** if any required `EN` or `ES` biography field (`role_title`, `training`, `origin`, `inspiration`) is blank, the editor highlights the missing language field in `#9E3B2B` on `#FDF3F1` (*"Completa el campo 'Inspiración (EN)' para publicar en /our-teachers/"*) and allows saving as draft (`is_active = false`) so `/our-teachers/` never renders broken or mixed-language cards (`FR-4`, `FR-19`, `UX-DR16`)
**And** when both `EN` and `ES` are complete, the server commits the row to `teacher_profiles`, strips any unsafe HTML/inline styles, and immediately invalidates/re-bakes `SnapshotCache` so `/our-teachers/` and `/es/our-teachers/` reflect the update in `< 3 minutes` end-to-end (`FR-8`, `FR-19`, `NFR-1`, `NFR-4`).

**Given** Amanda toggles a departing teacher to `Inactivo` in Section 3
**When** the update commits
**Then** the server sets `teacher_profiles.is_active = false` and immediately invalidates `SnapshotCache`, removing their `Teacher Story Card` from `/our-teachers/` and `/es/our-teachers/` on the next load while preserving their historical record in Section 3 (`FR-19`, `UX-DR6`).

### Story 4.2: `/admin-hub/` Section 4 — 12 Monthly Rhythm of the Year Letters (`January–December`) + Welcome Letter Editor, Post-Visit Template, Feedback Inbox & Segment Broadcast Composer

As Director Amanda nurturing prospective and waitlisted families in `/admin-hub/` Section 4 (*Seguimiento y Comunicaciones*),
I want to edit the **Immediate Welcome Letter**, all **12 Monthly Rhythm of the Year / Aspirational Letters** (*January–December*), and the automatic **Post-Visita** email in English and Spanish, review all submitted **Visit Feedbacks** in one inbox, and send targeted announcements to filtered family segments (such as families matching a birth-date range when a new grade opens),
So that our year-round storytelling emails stay alive and waitlisted local or international families convert into enrolled students when a grade opens.

**Acceptance Criteria:**

**Given** Director Amanda opens **Section 4 (*Seguimiento y Comunicaciones*)** in `/admin-hub/`
**When** she selects the **Immediate Welcome Letter (`slot 0`)**, any of the **12 Monthly Rhythm of the Year / Aspirational Letters** (mapped to calendar months `1..12`, *January* through *December*), or the **SOP Trial / Post-Visita** templates (**Trial Confirmation CC Anastasia**, **Thursday Faculty Agenda Digest**, **Day-Before Reminder**, and **Post-Visita / Post-Trial**)
**Then** the `Bilingual Content & Monthly Letters Editor` displays the paired `EN` and `ES` fields (`subject`, `preview_text`, `body_markdown` explaining what is happening at RISE that month and why it matters in Waldorf pedagogy) plus the configurable send day/cadence (`send_cadence_days`, default `30` days / scheduled day of month) (`FR-20`, `UX-DR16`)
**And** saving an edit (`PUT /api/admin/letters/:slot`) validates non-empty `EN` and `ES` copy and updates `aspirational_letters` immediately so all subsequent automated dispatches use the updated story (`FR-14`, `FR-20`, `NFR-4`).

**Given** parents have submitted post-visit reflections via `/visit/feedback/?token=...`
**When** Amanda views the **Bandeja de Feedbacks de Visita** in Section 4
**Then** she can read all submitted feedbacks chronologically (showing family name, visit date, parent and child reflections, and *Trial* / community lot interest) and click directly into the corresponding family's ficha (`FR-17`, `FR-20`).

**Given** Amanda clicks the Segment Broadcast action from Section 1's `< 10-second` Birth-Date Range filter (or selects a segment filter directly in Section 4: birth-date range / future grade waitlist, families with lot interest, or families who already visited)
**When** she composes a bilingual (`EN`/`ES`) announcement in the **Segment Broadcast Composer** (e.g., announcing that RISE has opened a new grade matching their child's age in `UJ-2`) and clicks Send (`POST /api/admin/broadcast`)
**Then** the server previews the exact recipient count, dispatches each email strictly in that family's `preferred_locale` (`en` or `es`, excluding unsubscribed or discarded families) with the 1-click `unsubscribe` footer, and logs the broadcast in `letter_deliveries` and `admissions_events` (`FR-14`, `FR-20`, `UX-DR16`).

### Story 4.3: `/admin-hub/` Sections 5 & 6 — Live Bilingual School Calendar Manager & Dynamic Tuition/Trial Cost Manager

As Director Amanda keeping school dates and tuition transparent in `/admin-hub/` Sections 5 (*Calendario Escolar*) and 6 (*Costos y Colegiatura*),
I want to add or edit bilingual school calendar periods/festivals/vacations with a `Público` vs. `Solo Interno` visibility toggle, and update per-grade Annual, Semester, Materials, and Trial costs at any time,
So that `/visit/`, `/rise-community/`, and `/admissions-tuition/` reflect the latest dates and tuition figures immediately without calling a developer.

**Acceptance Criteria:**

**Given** Director Amanda opens **Section 5 (*Calendario Escolar*)** in `/admin-hub/`
**When** she creates, edits, reorders, or deletes a calendar event or date range (`start_date`, `end_date`, category: `academic_term`, `holiday_break` indicating no classes/visits, **`field_trip`** preventing Two-Day Trial crossovers, `festival` such as *Enchanted Forest, Nativity Play, Maypole Dance, Advent Spiral*, or `community`, bilingual `EN`/`ES` `title` and `description`, and visibility: `Público` vs. `Solo Interno`) (`POST/PUT/DELETE /api/admin/calendar`)
**Then** the server validates non-empty `EN` and `ES` fields, persists the change to `school_calendar_events`, and immediately invalidates/re-bakes `SnapshotCache` so events marked `Público` appear live on `/visit/`, `/es/visit/`, `/rise-community/`, and `/es/rise-community/`, while events marked `Solo Interno` are excluded from all public pages (`FR-9`, `FR-12`, `FR-20B`, `NFR-1`, `NFR-4`, `UX-DR9`, `UX-DR16`).

**Given** Director Amanda opens **Section 6 (*Costos y Colegiatura*)** in `/admin-hub/`
**When** she edits the **Monto Anual** (`annual_tuition`), **Monto Semestral** (`semester_tuition`), or **Costo de Materiales** (`materials_fee`) for any active grade (*Kindergarten, Grados 1–2, Grados 3–4, Grados 5–6*, or newly opened/split grades from Section 2), or updates the **Costo del Trial** (`trial_fee`) and bilingual `EN`/`ES` inclusion notes (`PUT /api/admin/tuition`)
**Then** the server validates non-empty bilingual descriptions and numeric/formatted fee values, updates `tuition_schedules`, and immediately invalidates/re-bakes `SnapshotCache` so Chapter 5 (`/admissions-tuition/` and `/es/admissions-tuition/`) displays the new figures in `< 50ms` on the next page load with zero horizontal clipping on `360px`/`390px` viewports (`FR-10`, `FR-20C`, `NFR-1`, `NFR-4`, `UX-DR7`, `UX-DR16`).
