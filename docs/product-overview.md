# Product Overview — RISE Waldorf School Website & Ecosystem (`crwaldorf.org`)

**Status:** Finalized Product Brief & PRD Summary  
**Updated:** 2026-12-26

---

## 1. Vision & Dual Strategic Goal

**RISE Waldorf School**, located inside the RISE community in Santa Elena de General Viejo, Pérez Zeledón, Costa Rica, offers a Waldorf education grounded in *Head, Heart, and Hands* (*thinking, feeling, and willing*). It combines strong foundations in reading, writing, spelling, and mathematics with oral storytelling, art, music, gardening, Spanish, and community life.

The bilingual (`EN` / `ES`) website serves a dual strategic purpose:

1. **Grow school enrollment** among local Pérez Zeledón families and international relocating families.
2. **Support the sale of the 15 remaining residential lots in the RISE community**, recognizing that visiting and trialing the school is a decisive step for relocating families considering a lot (`sales@risecostarica.com`).

---

## 2. Target Audiences

- **Relocating & Prospective Lot-Buyer Families:** Families evaluating a move to Costa Rica who want to experience the school, request a Two-Day Trial, and explore the 15 remaining community lots in one seamless flow.
- **Local Families (Pérez Zeledón / Santa Elena):** Parents seeking authentic bilingual Waldorf education rooted in nature, including families whose children are currently in an age bracket for a future grade not yet open.
- **School Leadership & Admin Team:** Director **Amanda Easton**, **Jakelin "Jaky" Jiron Arias**, **Anastasia**, and **Justin**, who need low-friction tools designed for educators rather than a complex corporate CRM.
- **RISE Real Estate Sales Team (`sales@risecostarica.com`):** Needs real-time handoff (< 60 seconds) whenever a prospective school family expresses interest in community lots.
- **Current Parents & Teachers (Version 2):** Need calm, role-isolated hubs (`/parents-hub/` and `/teachers-hub/`) for daily school operations.

---

## 3. Public Frontend: 5-Chapter Interactive Digital Book

The public site enforces strict editorial rules across both English (`/`) and Spanish (`/es/`):

- **Zero-Button Hero:** Narrative heroes show photography/art, chapter eyebrow, title, and poetic subtitle only—no buttons pulling readers away before reading.
- **Free Top Navigation:** Sticky header lets visitors jump directly to any chapter, `/faq/`, or `/visit/`, with a 1-click `EN` / `ES` route switcher.
- **Sequential Chapter Footer:** Every narrative page closes with a transition block guiding readers to the next chapter, `/visit/`, or `/faq/`.
- **Standalone FAQ:** All FAQ accordions and `FAQPage` JSON-LD live exclusively on `/faq/` and `/es/faq/`.

| Surface | English Route | Spanish Route | Summary |
| --- | --- | --- | --- |
| **Cover (Home)** | `/` | `/es/` | *"Childhood, fully lived"* — *Head, Heart, Hands* cards, classroom without walls, relationship-based learning, 6-moment mosaic, and two ways to join RISE (local enrollment or community lot). |
| **Chapter 1: Our Approach** | `/waldorf-education/` | `/es/waldorf-education/` | Whole-child pedagogy (*thinking, feeling, willing*), academic rigor woven with arts, garden, and Spanish, 8-year Waldorf progression, and narrative reports without rankings. |
| **Chapter 2: A Day at RISE** | `/programs/` | `/es/programs/` | Daily rhythm (`8:00 a.m. – 2:00 p.m.`), Morning Circle, Main Lesson, barefoot outdoor play, garden-to-table, music/recorders, watercolor, bread baking; Kindergarten (~14 children, 2 teachers) and Grades 1–6 (4–10 children). |
| **Chapter 3: Our Teachers** | `/our-teachers/` | `/es/our-teachers/` | Mentorship culture and dynamic teacher story cards highlighting training, origin (local & international), and what inspired each teacher to join RISE. |
| **Chapter 4: Community & Life** | `/rise-community/` | `/es/rise-community/` | Festivals (*Enchanted Forest, Nativity Play, Maypole Dance, Advent Spiral*), parent participation, public school calendar, and walkable community living (15 remaining lots). |
| **Chapter 5: Admissions & Tuition** | `/admissions-tuition/` | `/es/admissions-tuition/` | Clear path (`Visit → Two-Day Trial → Enroll`) plus responsive, mobile-safe tuition and trial cost tables (Annual, Semester, Materials Fee, Trial Fee). |
| **Standalone FAQ** | `/faq/` | `/es/faq/` | Amanda's 10 official school FAQs plus questions about Two-Day Trials and RISE community lots. |
| **Campus Visit & Conversion** | `/visit/` | `/es/visit/` | Public school calendar and unified form capturing parent contact details, repeatable child records (`name` + exact `birth_date`), and 3 intentions (`visit_school`, `trial_request`, `community_lots`). |
| **Two-Day Trial Application** | `/application/` | `/es/application/` | Native bilingual trial registration capturing student background, allergies, and dietary restrictions directly for teacher/Kitchen review. |
| **Post-Visit / Trial Feedback** | `/visit/feedback/` | `/es/visit/feedback/` | Tokenized family reflection form linked to the family record and shared with Admissions (plus `sales@risecostarica.com` when applicable). |
| **Teacher Observation Form** | `/trial/observation/` | `/es/trial/observation/` | Tokenized day-of trial observation form submitted by the lead teacher for holistic admissions decisions. |

---

## 4. Three-Hub Ecosystem Roadmap

### Version 1 — Admin Hub (`/admin-hub/`)

Persistent left-sidebar workspace (6 modular sections) designed around an educator's schedule (`8:00 a.m. – 2:00 p.m.` with children; proactive alerts after `2:00 p.m.`):

1. **Prospective Families & Children (Admissions Pipeline):** Status tracking (`New` → `Visit Scheduled` → `Visited` → `In Trial` → `Enrolled` / `Waitlisted Future Grade` / `Discarded`), lot-interest tags synced to `sales@risecostarica.com`, birth-date range filtering for future grade openings, Pre-Trial operational checklist (Calendly interview, Anastasia invoice toggle, Justin payment toggle, teacher & Kitchen allergy notice, holiday/field-trip conflict check), and 9-step Day-of Visit checklist.
2. **Enrolled Families & Children by Grade:** Configurable annual Age Cutoff Date, dynamic grade builder (combine, split, or open new grades), student/teacher assignments, and 1-click Parent Hub account provisioning.
3. **Teachers:** Unified bilingual profile editor (`/our-teachers/`) and `/teachers-hub/` account lifecycle so deactivating a departing teacher atomically hides their public card and revokes hub access.
4. **Follow-Up & Communications:** Monthly Rhythm / 10 Aspirational Letters editor (`EN` / `ES`, calendar-month linked, 1-click unsubscribe), Trial/Post-Visit email templates, Thursday Faculty Agenda digest, Feedback & Observation inbox, and segment broadcast composer for new grade openings.
5. **School Calendar:** Bilingual event/period manager distinguishing active class weeks, vacations/recess closures, field trips (conflict checks), and festivals, with `Public` vs. `Internal Only` visibility.
6. **Tuition & Trial Costs:** Dynamic per-grade Annual, Semester, Materials, and Trial fee editor synced immediately to Chapter 5 (`/admissions-tuition/`).

### Proactive Post-2:00 p.m. 1-Click Alert Loop

To prevent lost leads without asking teachers to manually log into a CRM, signed 1-click mobile email and banner alerts fire after `2:00 p.m.` (`America/Costa_Rica`):

- **Visit confirmation:** `Yes, they visited` (triggers Post-Visit email + feedback link + lot-sales notification), `Not yet / Rescheduled` (snoozes +3 days), or `Did not attend` (sends warm reschedule email).
- **Post-Trial outcome (with Teacher Observation + Family Feedback):** `Enrolls`, `Still in conversation` (single follow-up date picker), `Discarded by family`, or `Discarded by school` (halts reminders and notifies `sales@risecostarica.com` if lot-tagged).

### Version 2 — Parents Hub & Teachers Hub

- **Parents Hub (`/parents-hub/`, `/es/parents-hub/`):** Role-isolated portal with school calendar, weekly menu, class schedules, waivers, grade tabs, and single-sheet `@media print` layouts.
- **Teachers Hub (`/teachers-hub/`, `/es/teachers-hub/`):** Role-isolated portal offering 2-click access to Google Workspace classroom folders, specialty subjects, meeting notes, family hours logs, and classroom supply requests (preserving native Google Drive permissions).
- **Admin Hub Section 7:** Manages Google Workspace resource links feeding both hubs.

---

## 5. Success Metrics & Explicit Non-Goals

- **Lot Routing SLA:** 100% of `community_lots` leads delivered to `sales@risecostarica.com` in `< 60 seconds`.
- **Zero Lost Leads:** 100% of `/visit/` submissions enter the welcome + monthly letter sequence; 100% of confirmed visits receive the Post-Visit email and feedback link.
- **Birth-Date Filtering:** 100% of prospective children recorded with exact birth dates, filterable in `< 10 seconds` when opening a new grade.
- **Editorial Autonomy:** Staff can update teacher bios, letters, calendar events, and tuition figures in `< 3 minutes` without code changes.
- **Non-Goals:** No hero CTA buttons, no embedded chapter FAQs, no online card checkout or self-service lot reservations, no student portal, and no bloated enterprise CRM replacement.
