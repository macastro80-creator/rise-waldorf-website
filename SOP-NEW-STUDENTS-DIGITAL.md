# STANDARD OPERATING PROCEDURE

**Incoming Student Applications, Campus Visits & Two-Day Trials**  
*(Digital Admin Hub Process — RISE Waldorf School / `crwaldorf.org`)*

| Field | Detail |
| --- | --- |
| **Document Version** | `v1.4 — Epic 4 Live (Full Admin Hub Bilingual Editors: Teachers, 12 Monthly Letters, SOP Templates, Calendar & Tuition)` |
| **Last Updated** | `2026-12-26` |
| **Status** | Epics 1–4 Live — Public Digital Book, `/visit/`, `/application/`, `< 60s` lot routing, 12 Monthly Rhythm Letters, `/admin-hub/` (team accounts for Amanda, Jaky, Anastasia & Justin), post-2:00 p.m. 1-click alerts with 60s Undo, `/visit/feedback/`, `/trial/observation/`, checklists, field-trip clash checks, Thursday digest, Section 2 Grade Builder, and **Sections 3–6 full bilingual editors** (Teachers, Letters/SOP Templates/Segment Broadcast/Feedback Inbox, Calendar `public` vs `internal_only`, and live Tuition/Trial Fees) are live. Final enrollment paperwork (Step 9) remains pending in v1 |
| **Source Baseline** | [SOP NEW STUDENTS.pdf](SOP%20NEW%20STUDENTS.pdf) (Director Amanda Easton) |
| **Website / Admin Hub** | `https://crwaldorf.org` · Admin Hub: `/admin-hub/` |
| **Director Calendly (45 min)** | `https://calendly.com/director-crwaldorf/45min` |
| **Coordinator Contact** | Jakelin "Jaky" Jiron Arias · `jakelinj@crwaldorf.org` · `(506) 7011 7892` |

> **Living Document Notice:** This SOP is the team-facing English reference for how incoming student inquiries, exploratory visits, and Two-Day Trials run inside the new **Admin Hub (`/admin-hub/`)**. As each feature is implemented, this document and the Change Log at the bottom are updated automatically.

---

## Purpose

To ensure every incoming student inquiry, campus visit, and Two-Day Trial at RISE Waldorf School is handled consistently, communicated clearly, and prepared for by the appropriate staff—without relying on scattered spreadsheets, duplicate lists, or manual email reminders.

---

## Team Roles & Who Uses What

| Team Member | Role | Access | Main Responsibilities in the New Process |
| --- | --- | --- | --- |
| **Amanda Easton** | Director | **Admin Hub (`/admin-hub/`)** | Reviews applications, conducts the 45-minute Calendly interview, approves visits & sets **Student Placement (grade)**, reads both Teacher Observation and Family Feedback, and makes 1-click post-visit / post-trial decisions. |
| **Jakelin "Jaky" Jiron Arias** | School Coordinator | **Admin Hub (`/admin-hub/`)** | Coordinates Two-Day Trial dates (with automatic holiday & field-trip clash checks), oversees the **Pre-Trial & Day-of Visit Checklist**, reviews the Thursday Faculty Agenda digest, follows up with families if an invoice is unpaid, and confirms Kitchen & classroom readiness. |
| **Anastasia** | Administration & Billing | **Admin Hub (`/admin-hub/`)** | Receives automated visit-approval alerts, sends the student visit/trial fee invoice, marks **`[ Invoice Sent ]`** in Admin Hub, and is automatically CC'd on Trial Confirmation and Post-Trial Family Feedback emails. |
| **Justin** | Finance | **Admin Hub (`/admin-hub/`)** | Checks **`[ Payment Confirmed ]`** on the family's card in Admin Hub once the invoice is paid, so Jaky and Amanda see real-time payment status without chasing emails. |
| **Classroom Teacher & Subject Teachers** | Faculty | **Automated Email / Tokenized Link** *(no Admin Hub login needed)* | Receive advance notice of the visiting student with a link to the student's profile summary, review the child's file before arrival, and complete the native **Teacher Observation Form** (`/trial/observation/?token=...`) on the day of the trial. |
| **Kitchen Staff** | Meals & Hospitality | **Automated Alert / Coordinator Confirm** *(no Admin Hub login needed)* | Receive notice of the visiting student's dates with **allergies & dietary restrictions** clearly highlighted so snacks and lunches are prepared safely. |

---

## Two Supported Entry Paths

Both entry paths are supported on `crwaldorf.org` (in **English** and **Spanish**) and feed directly into **Admin Hub → Section 1 (*Families & Children in Process*)**:

- **Path A — Exploratory Campus Visit / RISE Community Lots (`/visit/` and `/es/visit/`):** *(Live — Epic 2)*
  - Designed for local families or relocating families exploring RISE and the **15 remaining community lots** who want to start gently.
  - Displays the live public **School Calendar** (active class weeks, festivals, and school closures; internal field trips remain hidden), and captures parent names, email, WhatsApp/phone, repeatable children (name + exact birth date), tentative visit date, and intentions (`Visit the school`, `Two-Day Trial`, `Explore RISE community lots`).
  - Automatically calculates each child's age and estimated grade (or flags them as *Future Grade / Age Waitlist*), sends the **Immediate Welcome Email** (including the 4 steps & Amanda's Calendly link) in the family's submission language, subscribes them to the **12 Monthly Rhythm of the Year** letters with 1-click unsubscribe (`/api/unsubscribe`), and—if *Community Lots* is selected—routes the lead to `sales@risecostarica.com` in under 60 seconds with a confirmation link to `www.risecostarica.com`.
- **Path B — Direct Two-Day Trial Application (`/application/` and `/es/application/`):** *(Live — Epic 2)*
  - Replaces the previous external application form (`/apply/` now redirects directly to `/application/`) and serves families ready to apply directly for the **Two-Day Trial (Experience Day Registration)**.
  - Captures full pre-trial student details—including required **allergies / dietary restrictions** (for Kitchen safety) and **student background notes** for teacher review—and saves directly into the admissions store (ready for **Admin Hub → Section 1**), sends the automated Welcome Email with Amanda's Calendly link, and alerts Amanda and Jaky (`jakelinj@crwaldorf.org`).

---

## Standard First Contact Message (Automated Welcome Email)

When a family submits `/visit/` or `/application/`, the system automatically sends the bilingual Welcome Email (replacing the manual First Contact template previously sent by Jaky):

> Hello `NAME`,
>
> Thank you for reaching out and for your interest in Rise Waldorf School. You can learn more about our programs and philosophy on our website at `crwaldorf.org`.
>
> Below are the steps for our admissions process:
> 1. **Online Application:** Complete the Experience Day / Trial Registration form at `crwaldorf.org/application/` *(if you haven't already)*.
> 2. **Interview with Director Amanda Easton:** Schedule your 45-minute call using Amanda's Calendly link: `https://calendly.com/director-crwaldorf/45min`.
> 3. **Two-Day Trial:** Once the interview is complete, you will receive an email with all the details to coordinate the two-day trial visit (snack and lunch are provided by the school).
> 4. **Enrollment Process:** After the trial days, we will guide you through the final enrollment steps and documentation.
>
> Please let us know if you have any questions as you get started. We look forward to connecting with you!
>
> Best regards,  
> **Jakelin Jiron Arias**  
> Rise School Coordinator  
> `jakelinj@crwaldorf.org` · `(506) 7011 7892`

*(If the family checked "Explore RISE community lots", the Welcome Email and confirmation page also include a direct link to `www.risecostarica.com`.)*

---

## Step-by-Step Procedure (End-to-End)

### Step 1 — Application / Inquiry Received *(Live — Automated)*
1. A family submits either **`/visit/`** (Path A, `POST /api/visit`) or **`/application/`** (Path B, `POST /api/application`).
2. The system creates the family record and child record(s) directly in the school's admissions store—replacing the *Potential Students* Google Sheet tab (displayed in **Admin Hub → Section 1** once Epic 3 ships).
3. Each child's age and estimated grade are calculated automatically against the school's configurable `Age Cutoff Date` (`src/domain/age-grade-calculator.js`).
4. **Amanda** and **Jaky** receive an automated notification summarizing the family, child(ren), birth dates, intentions, and any allergies/background notes, while families receive their bilingual **Welcome Email** (plus subscription to the **12 Monthly Rhythm of the Year** letters with 1-click unsubscribe). If *Community Lots* is checked, `sales@risecostarica.com` is notified automatically within `< 60 seconds`.

### Step 2 — Director Review, Calendly Interview & Student Placement *(Live — Amanda)*
1. Amanda reviews the application summary in **`/admin-hub/` → Section 1**.
2. Parents book their 45-minute placement interview using Amanda's Calendly link: `https://calendly.com/director-crwaldorf/45min`.
3. During/after the call, Amanda records inside the child's card in Admin Hub:
   - **`[ Interview Completed ]`**
   - **Student Placement** (approved grade / combined group, e.g., Kindergarten, Grades 1–2, Grades 3–4, Grades 5–6)
   - **`[ Visit Approved ]`** *(automatically queues an invoice alert for Anastasia)*

### Step 3 — Trial Date Selection, Field-Trip Check & Billing *(Live — Jaky, Anastasia & Justin)*
1. **Jaky** selects the Two-Day Trial dates (`trial_start_date` and `trial_end_date`) in Admin Hub.
   - **Automatic Conflict Check:** Admin Hub checks those dates against **Section 5 (*School Calendar*)**—which Amanda and Jaky can edit live in `/admin-hub/` with `Public` vs. `Internal Only` visibility—and blocks/warns immediately if they overlap with a **holiday/recess (`holiday_break`)** or a **field trip (`field_trip`, including internal-only field trips)**.
2. Once the visit is marked **`[ Visit Approved ]`**, **Anastasia** receives an automated alert to send the invoice for the student visit/application fee.
   - After sending the invoice, Anastasia toggles **`[ Invoice Sent ]`** in Admin Hub.
3. Once payment is received, **Justin** toggles **`[ Payment Confirmed ]`** in Admin Hub. *(Amanda, Jaky, and Anastasia all see the live paid badge immediately.)*

### Step 4 — Pre-Trial Notifications & Family Trial Confirmation Email *(Live — Automated + Jaky)*
Once the interview is complete, grade is assigned, and trial dates are confirmed:
1. **Admin Hub Calendar & Visiting Student List:** The visiting student is automatically listed inside the **Admin Hub Section 1** drawer and checklist (no separate office list needed).
2. **Teacher & Kitchen Notifications:** The system queues notifications to **Classroom & Subject Teachers** (with profile link & observation link) and **Kitchen Staff** (with highlighted **`allergies_dietary`**).
3. **Family Trial Confirmation Email** *(editable in **Section 4 → SOP: Confirm. Trial**, automatically CC'd to **Anastasia**)* includes:
   - Confirmation that RISE looks forward to welcoming the family and student.
   - Amanda's Calendly link (if the appointment has not yet been scheduled).
   - Classroom visit details, grade, arrival/departure times (`8:00 a.m. – 2:00 p.m.`), and dates.
   - Reminder to bring a **water bottle**, **change of clothes**, etc.
   - Information that **the school provides snack and lunch**.
   - Reminder to double-check that any **allergies or dietary restrictions** are clearly listed.

### Step 5 — Thursday Before the Visit *(Live — Automated Digest + Jaky)*
Every **Thursday** before a scheduled visit/trial:
1. The system generates the **Thursday Faculty Agenda Digest** *(editable in **Section 4 → SOP: Agenda Jueves**)* to **Jaky** and **Amanda** listing every visiting student scheduled for the following week: **student name, grade/classroom, visit dates, and confirmed no field-trip crossover**.
2. The digest flags any visiting student whose **`[ Payment Confirmed ]`** toggle has **not** yet been checked by **Justin**.
3. If payment has not yet been received, **Jaky** follows up with the family as needed.
4. Jaky shares/posts the visiting student details onto the weekly Faculty Agenda so all teachers have advance notice.

### Step 6 — Day Before the Visit *(Live — Automated)*
- The day before the scheduled visit/trial, the system automatically queues a warm **Reminder Email** *(editable in **Section 4 → SOP: Recordatorio**)* to the family confirming RISE looks forward to seeing them on the scheduled date (with arrival time and water bottle / change of clothes reminder).

### Step 7 — Day-of Visit Preparation Checklist & Kitchen Prep *(Live — Inside `/admin-hub/`)*
Before the student arrives, **Jaky** reviews the live **9-item Day-of Visit Preparation Checklist** on the student's card in Admin Hub:
- [ ] Student is on the school calendar *(auto-checked when dates are set)*
- [ ] Classroom teacher has reviewed the student's file
- [ ] Student is on the office Visiting Student list *(auto-checked inside Admin Hub)*
- [ ] Payment has been received *(synced live with Justin's `[ Payment Confirmed ]` toggle)*
- [ ] Family has received the visit confirmation information *(auto-checked when sent)*
- [ ] Amanda's interview/appointment with the family has been scheduled *(synced with interview check)*
- [ ] **Kitchen has been notified** about the visiting student
- [ ] **Allergies / dietary restrictions confirmed** *(highlighted directly on the card for Kitchen safety)*
- [ ] Classroom materials needed for the student are ready

On the day of the trial, the system automatically emails the **native Teacher Observation Form** link (`/trial/observation/?token=...`) to the classroom teacher. Responses save directly inside the child's card in Admin Hub.

### Step 8 — Day After Visit Completion & Amanda's 1-Click Decision *(Live — Automated + Amanda)*
1. The day after the visit/trial finishes, the system automatically sends the **native Family Feedback Form** link (`/visit/feedback/?token=...`) to the family (**CC: Anastasia and Amanda**).
   - Feedback saves directly inside the family/child card in Admin Hub (**Section 1** drawer and **Section 4** Feedback Inbox, where clicking **Open family card** jumps straight to the family's record).
   - If the family had *Community Lots* selected (or newly checks lot interest), `sales@risecostarica.com` is automatically notified.
2. After **2:00 p.m.** (`14:15 America/Costa_Rica`, respecting the sacred `8:00 a.m. – 2:00 p.m.` teaching window), **Amanda** receives a proactive **1-click Post-Trial Decision Alert** by email (and pinned at the top of Admin Hub) with **both the Teacher Observation and Family Feedback** attached:
   - **`[ ✅ Enroll ]`** — Moves the child into **Admin Hub → Section 2 (*Families & Children in School by Grade*)**.
   - **`[ ⏳ Still in Conversation ]`** — Opens a single calendar date picker to schedule the next follow-up alert.
   - **`[ 🚫 Family Declined ]`** or **`[ 🛑 School Declined ]`** — Archives the record with that reason, stops all future admissions alerts/letters, and notifies `sales@risecostarica.com` if lot interest was selected.

*(Note: For Path A exploratory campus visits that happen before a Two-Day Trial, Amanda receives an equivalent post-2:00 p.m. 1-click visit confirmation alert: `[ Yes, they visited ]`, `[ Not yet / Rescheduled ]`, or `[ No-show ]`, which automatically sends the post-visit email with Family Feedback and invites them to schedule their Two-Day Trial.)*

*(Note: From **`/admin-hub/` → Sections 3–6**, Amanda and administration can now update **teacher profiles** on `/our-teachers/`, edit the **Welcome Letter, 12 Monthly Rhythm Letters, Post-Visit template, and SOP Trial templates** plus send targeted **segment broadcasts** to waitlisted/birth-date-filtered families, manage the **School Calendar** (`public` vs `internal_only`), and update **per-grade tuition, materials & Trial fees** live on `/admissions-tuition/`—all in under 3 minutes without developer help.)*

### Step 9 — Enrollment Process *(v1 Scope — Pending Final Documentation)*
- In **v1**, clicking **`[ ✅ Enroll ]`** transitions the family and child cleanly into **Admin Hub → Section 2 (*Families & Children in School by Grade*)**, assigning the child to their active grade/combined group.
- Final enrollment paperwork, contracts, and documentation checklists *(marked `"Enrollment process ?"` in the original SOP)* will be added to this section once Amanda and the team finalize those requirements.

---

## Before vs. After Tooling Summary

| Original Manual Step / Tool | New Digital Process |
| --- | --- |
| Manual First Contact email (`Jaky`) | **Automated Welcome Email** sent upon `/visit/` or `/application/` submit |
| External `crwaldorf.org/application/` | **Native bilingual `/application/`** (`/es/application/`) saving directly to Admin Hub |
| Amanda's 45-min Calendly call | **Kept as-is:** `https://calendly.com/director-crwaldorf/45min` |
| Google Sheet *Potential Students* & *Trial students* tabs | **Replaced by Admin Hub Section 1** (`Families & Children in Process`) |
| Separate office *Visiting Student list* | **Replaced by Admin Hub Section 1** Visiting Students view |
| Manual invoice/payment email checks (`Anastasia` & `Justin`) | **Admin Hub toggles:** `[ Invoice Sent ]` (Anastasia) & `[ Payment Confirmed ]` (Justin) |
| Manual field-trip crossover check | **Automatic School Calendar clash check** (`holiday_break` & `field_trip`) |
| Manual Trial Confirmation, Thursday check & Day-Before reminder | **Automated bilingual emails & Thursday Faculty Agenda digest** |
| External Teacher Observation Google Form | **Native tokenized `/trial/observation/?token=...`** saved onto child's card |
| External Family Feedback Google Form | **Native tokenized `/visit/feedback/?token=...`** saved onto family's card |

---

## Automated Change Log

| Date | Version | Change Summary |
| --- | --- | --- |
| `2026-12-26` | `v1.0 — Planning Baseline` | Created living English SOP integrating [SOP NEW STUDENTS.pdf](SOP%20NEW%20STUDENTS.pdf) with the RISE Waldorf Digital Book & Admin Hub plan (dual entry paths `/visit/` & `/application/`, native Teacher Observation & Family Feedback forms, Pre-Trial & Day-of Visit Checklists, field-trip clash detection, Thursday digest, Day-Before reminder, team Admin Hub accounts for Amanda, Jaky, Anastasia & Justin, and deferred final enrollment paperwork note). |
| `2026-12-26` | `v1.1 — Epic 1 Live` | Published the bilingual 5-Chapter Interactive Digital Book (`/`, `/waldorf-education/`, `/programs/`, `/our-teachers/`, `/rise-community/`, `/admissions-tuition/`) and standalone `/faq/` (`/es/faq/`) with Warm Literary Organicism tokens, zero-button heroes, sequential chapter footers, `< 50ms` `SnapshotCache`, dynamic teacher/calendar/tuition hydration, and Chapter 5's dual-path admissions & Two-Day Trial overview linking to `/visit/`, `/application/`, and Amanda's Calendly (`https://calendly.com/director-crwaldorf/45min`). Backend automation for `/visit/`, `/application/`, alerts, and `/admin-hub/` remains planned for Epics 2–4. |
| `2026-12-26` | `v1.1 — Work Plan Added` | Added explicit backlog Stories **2.4** (Native `/application/`, allergies/dietary capture & Amanda Calendly handoff) and **3.5** (Team Admin Hub accounts, Pre-Trial & Day-of Checklists, `field_trip` clash warnings, automated Trial emails & native `/trial/observation/` Teacher Observation Form) to `sprint-status.yaml`, `epics.md`, `epic-1-context.md`, and `EXPERIENCE.md`. |
| `2026-12-26` | `v1.2 — Epic 2 Live` | Shipped Epic 2 (Stories 2.1–2.4): unified bilingual `/visit/` (`/es/visit/`) with hydrated public School Calendar, repeatable child birth dates, automatic `Age Cutoff Date` age/grade & future-grade waitlist calculation (`src/domain/age-grade-calculator.js`), `< 60s` outbox lot lead routing to `sales@risecostarica.com` (`src/domain/lot-router.js`), immediate bilingual Welcome Letter + **12 Monthly Rhythm of the Year** letters (`January–December`) with 1-click signed `/api/unsubscribe` (`src/domain/letters-engine.js`), and native bilingual `/application/` (`/es/application/`) capturing `allergies_dietary` & `student_background_notes` with Amanda's Calendly handoff and `/apply/` 302 redirect. Upgraded `/_health/` to monitor lot-lead SLA. |
| `2026-12-26` | `v1.3 — Epic 3 Live` | Shipped Epic 3 (Stories 3.1–3.5): secure `/admin-hub/` with Left Sidebar & `admin` role-isolated accounts for **Amanda Easton**, **Jaky**, **Anastasia**, and **Justin** (`src/server/middleware/role-auth.js`); Section 1 CRM with quick filters, `< 50ms` birth-date range filter & slide-over drawer; proactive post-2:00 p.m. (`America/Costa_Rica`) 1-click visit & 4-option post-trial alerts with 60s `[ Deshacer (Undo) ]` grace window (`src/domain/alert-scheduler.js`); tokenized bilingual `/visit/feedback/` (escalating newly checked lot interest in `< 60s`) & `/trial/observation/` forms; Two-Day Trial SOP automation (`holiday_break`/`field_trip` clash warnings, Anastasia `[ Invoice Sent ]` / Justin `[ Payment Confirmed ]` toggles, Trial Confirmation CC Anastasia, Kitchen allergy alert, Thursday Faculty Agenda digest, Day-Before reminder, 9-item Day-of Checklist); Section 2 Dynamic Grade Builder (`Age Cutoff Date`, create/combine/split grades, student/teacher assignment); 1-click multi-entity CSV/JSON export (`GET /api/admin/export`); and upgraded `/_health/` alert telemetry. Step 9 enrollment paperwork remains pending in v1; Sections 3–6 full bilingual editors remain planned for Epic 4. |
| `2026-12-26` | `v1.4 — Epic 4 Live` | Shipped Epic 4 (Stories 4.1–4.3): full UX-DR16 bilingual (`EN`/`ES`) editorial control inside `/admin-hub/` Sections 3–6 (`src/domain/editorial-engine.js`, `/api/admin/teachers*`, `/api/admin/letters*`, `/api/admin/feedbacks`, `/api/admin/broadcast*`, `/api/admin/calendar*`, `/api/admin/tuition`). Staff can now add/edit/reorder/deactivate teacher profiles on `/our-teachers/` with draft recovery; edit the Welcome Letter, **12 Monthly Rhythm of the Year** letters, Post-Visit template, and SOP Trial templates (slots `101–103`: Trial Confirmation, Thursday Digest, Day-Before Reminder); review the Post-Visit Feedback Inbox with direct family-drawer links; send bilingual **Segment Broadcasts** filtered by child birth-date range (excluding unsubscribed/discarded families) with 1-click unsubscribe; manage `public` vs `internal_only` School Calendar events (`holiday_break`, `field_trip`, `festival`); and update live per-grade tuition, materials & Trial costs on `/admissions-tuition/`. Step 9 final enrollment paperwork remains pending in v1. |
| `2026-12-26` | `v1.4 — Campus Location & Map` | Added the official RISE Waldorf School Google Maps pin (`external_links.google_maps_url` in `src/config/site-config.json`, `cid=12339780837662283924`) with a warm, framed embedded map exclusively on `/visit/` & `/es/visit/` (new `#campus-location` section + anchor link from Jaky's Direct Contact card), clarified `Santa Elena, Pérez Zeledón, Costa Rica` in the Home Hero eyebrow (`/` & `/es/`), and added global footer `Google Maps ↗` links on all 24 public pages. Includes Southern Zone highland landmarks (Mount Chirripó foothills, 15–20 min to San Isidro de El General, 45–50 min to Dominical/Uvita) to prevent confusion with Santa Elena de Monteverde. |
| `2026-12-26` | `v1.5: Editorial Copy Punctuation Polish` | Replaced AI-style em-dashes (`—`) with natural punctuation (commas, colons, parentheses, periods, semicolons, and middle dots) across public EN/ES pages, `/visit/`, `/es/visit/`, `/application/`, `/faq/` (including `FAQPage` JSON-LD), hub screens, `captions-en.vtt`/`captions-es.vtt`, `llms.txt`, publicly hydrated seeds (`teachers.json`, `director-copy-and-faqs.json`, `calendar.json`), and automated family email templates (`seeds/aspirational-letters.json`, `src/db/local-store.json`, `alert-scheduler.js`, `trial-sop-engine.js`). Kept en-dash ranges (`–`), `<title>` separators, `aria-label` wordmarks, code comments, and internal-only calendar/staff alert subjects unchanged. |
