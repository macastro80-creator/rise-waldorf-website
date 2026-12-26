---
title: "RISE Waldorf School Website (crwaldorf.org)"
status: final
created: 2026-10-28
updated: 2026-10-28
---

# PRD: RISE Waldorf School Website (`crwaldorf.org`)

## 0. Document Purpose

This Product Requirements Document (PRD) defines the product vision, target users, user journeys, functional requirements, quality targets, and MVP release boundaries for the bilingual (English and Spanish) website of **RISE Waldorf School** (`crwaldorf.org`). It is written for **Alejandra** (Code, Backend, Forms, Panels, and Integrations Owner), **Jesse** (Design, Visual System, and Copy Direction Owner), **School Leadership & Admissions**, and downstream BMad workflows (`bmad-architecture`, `bmad-ux`, `bmad-create-epics-and-stories`, and `bmad-sprint-planning`). Vocabulary is anchored in **§3 Glossary**, functional requirements are globally numbered (`FR-1` through `FR-28`) under **§4 Features** and **§7–§8**, and inferred decisions are marked inline with `[ASSUMPTION]` and indexed in **§14 Assumptions Index**. This PRD builds directly on [RISE_Website_Build_Brief.pdf](file:///Users/alejandracastro/Desktop/RWS/RISE_Website_Build_Brief.pdf) (including its 7 page concepts and visual design system) and the brainstorming synthesis in [.memlog.md](file:///Users/alejandracastro/Desktop/RWS/_bmad-output/brainstorming/brainstorm-rise-waldorf-website-2026-10-28/.memlog.md); technical mechanisms, database schema designs, and Phase 2–4 architectural foundations are preserved in the companion [addendum.md](file:///Users/alejandracastro/Desktop/RWS/_bmad-output/planning-artifacts/prds/prd-RWS-2026-10-28/addendum.md).

---

## 1. Vision

RISE Waldorf School in Santa Elena de General Viejo, Pérez Zeledón, Costa Rica offers a nature-immersed, Waldorf-inspired education rooted in thinking, feeling, and willing (*Head, Heart, and Hands*). Yet a prospective family visiting `crwaldorf.org` today encounters a fragmented legacy WordPress site with 126 unmaintained draft pages, inconsistent navigation, and an unclear path to experiencing the campus. Current parents and teachers rely on scattered links to find weekly menus, schedules, waivers, and classroom documents.

The new `crwaldorf.org` is a warm, literary, bilingual (English and Spanish) digital home built on the RISE custom stack that feels unmistakably human and gives every prospective family one clear, dependable next step: **Visit the School**. Every public **Core Page**—from **Home** and **Waldorf Education** to **Programs**, **Our Teachers**, **Life at RISE**, **Admissions**, and **Visit the School**—pairs authentic campus storytelling with fast, accessible mobile craft (`<= 2.5s` Largest Contentful Paint on a phone) and zero page-builder bloat.

Phase 1 prioritizes launching the **Public Website** first with dependable, database-backed **Visit Request** capture, bilingual parity, clean redirects for **Legacy Routes**, and preserved password-gated **Parents Hub** and **Teachers Hub** access. Once the public website foundation is live and stable, self-service content editing tools, full parent and teacher panels, CRM pipeline management, and campaign automation follow in subsequent milestones and phases without requiring a rebuild.

---

## 2. Target User

### 2.1 Jobs To Be Done

- **Prospective Family (Relocating International or Local Costa Rican Parent):**
  - *Functional:* Quickly understand which grades RISE Waldorf School currently offers versus the full eight-year Waldorf developmental progression, see what a real school day looks like, review transparent tuition and admissions steps, and request a campus visit in English or Spanish from a mobile phone.
  - *Emotional:* Feel the warmth, calm rhythm, and human craft of the school and Costa Rica mountain campus before stepping onto the grounds, with confidence that their **Visit Request** was durably saved and that Admissions will personally welcome them.
- **Current Parent:**
  - *Functional:* Open `/parents-hub/` from a phone or computer, enter the shared **Hub Gate** password once, and immediately reach weekly menus, school calendars, class schedules, waivers, *"This week — A look ahead"* notices, and grade-level classroom updates without hunting through duplicate files.
- **RISE Teacher:**
  - *Functional:* Open `/teachers-hub/`, unlock the staff **Hub Gate**, and reach classroom folders (*Kindergarten, Grades 1–2, Grades 3–4, Grades 5–6*), specialist subject resources, meeting notes, classroom needs request sheets, and the family-hours log in two taps while editing underlying documents directly in Google Workspace.
- **Admissions Owner & School Leadership:**
  - *Functional:* Receive an immediate, reliable notification for every submitted **Visit Request**—knowing the entry is safely stored in the school's own Postgres database with landing-page and campaign attribution—while ensuring no unapproved tuition figures, legacy draft pages, or held job openings ever publish by mistake.
- **Content Editor & Translator:**
  - *Functional:* Maintain accurate English and Spanish copy across approved page slots, **Teacher Profile Records**, media records, and **News & Updates** without breaking the locked visual layout or publishing incomplete translations.

### 2.2 Non-Users (v1)

- **Prospective Families Seeking Instant Self-Service Tour Booking or Online Tuition Payment:** The `/visit/` form requests a visit for Admissions to coordinate personally; it does not auto-book calendar slots or process payments in Phase 1.
- **Students Seeking a Student Portal:** Phase 1 provides no student login or student-facing dashboard.
- **External Marketing Agencies Expecting WordPress or Drag-and-Drop Page Builders:** Layouts are intentionally locked in custom semantic HTML5, CSS3, and JavaScript to protect brand consistency, speed, and accessibility.

### 2.3 Key User Journeys

- **UJ-1. Sofía (Prospective Mom on a Phone) Explores RISE and Requests a Campus Visit.**
  - **Persona + context:** Sofía, a mother of a 6-year-old relocating to Pérez Zeledón, opens `crwaldorf.org` on a `390px` smartphone over a cellular connection after hearing about RISE from a friend.
  - **Entry state:** Unauthenticated public visitor landing on **Home** (`/`) in English or switching to Spanish via the header language toggle.
  - **Path:**
    1. Sofía reads the **Home** hero (*"Childhood, fully lived"*), views the poster image (choosing whether to tap play on the optional captioned campus video), and scans the *Head, Heart, Hands* triad and real teacher voices.
    2. She navigates via the header menu to **Programs** (`/programs/`) to read the vertical story (*We gather, We explore, We move, We make, We belong*) and follows the inline link to **Waldorf Education** (`/waldorf-education/`) to see how current grades offered relate to the full eight-year Waldorf progression.
    3. She taps **Admissions** (`/admissions-tuition/`) to inspect the three-step path (*1. Visit → 2. Trial → 3. Apply*), reads the mobile-friendly tuition table and FAQ accordions, and taps the primary **Visit the School** CTA button (`/visit/`).
    4. On `/visit/`, she reviews *What to Expect* and *Finding us* alongside the form, enters her name, email, preferred dates, and an optional question, and taps **Request a visit**.
  - **Climax:** The server validates and commits her **Enquiry** to the school's Postgres database first, then displays a warm confirmation screen with a reference code confirming her request is saved and when Admissions will respond.
  - **Resolution:** Sofía has a clear confirmation on screen (with an optional `.ics` tentative calendar hold), and the **Admissions Owner** receives a structured notification containing her details, browsing **Locale**, first landing page, and a 1-click reply link.
  - **Edge case:** Sofía's mobile connection drops or she double-taps the submit button; the form prevents duplicate records via an idempotency key, preserves her typed input in `sessionStorage`, and shows a clear retryable failure state if the network request cannot reach the server.

- **UJ-2. Mateo (Current Parent) Checks Monday Morning Menus, Schedules, and Waivers.**
  - **Persona + context:** Mateo, a current Grade 1–2 parent getting ready for the school week at 7:15 AM, clicks a direct link to `/parents-hub/` from the footer or a WhatsApp bookmark on his phone.
  - **Entry state:** Unauthenticated visitor requesting a protected `/parents-hub/` route.
  - **Path:**
    1. The system presents the shared **Hub Gate** password screen with a show/hide password toggle and full keyboard accessibility.
    2. Mateo enters the parent password and unlocks the hub; the system redirects him directly to his intended destination inside `/parents-hub/`.
    3. At the top of **Parents Hub**, he sees the four primary quick-action cards (*School calendar*, *Weekly menu*, *Class schedules*, *Waivers*), checks the *"This week — A look ahead"* feed, switches the *Classroom updates* tab to *Grades 1–2*, and opens the current weekly menu.
    4. When finished on a shared computer, he clicks **Lock hub** in the top header.
  - **Climax:** Mateo gets the verified weekly menu and class schedule in seconds, and clicking **Lock hub** immediately clears his server session and displays a reassuring confirmation banner on the public home page so pressing the browser Back button cannot reveal private parent material.
  - **Resolution:** Mateo's session is terminated cleanly and he is returned to the public website.
  - **Edge case:** Mateo enters an incorrect password; the **Hub Gate** displays a clear, accessible error message without leaking password hints or clearing his intended destination URL.

- **UJ-3. Lucía (Grade 3–4 Teacher) Accesses Classroom Curriculum and Staff Resources.**
  - **Persona + context:** Lucía, a Grade 3–4 teacher preparing her weekly block plan on a tablet between classes, opens `/teachers-hub/`.
  - **Entry state:** Unauthenticated visitor (or a visitor who previously unlocked only `/parents-hub/`).
  - **Path:**
    1. Even if `/parents-hub/` was previously unlocked on the device, `/teachers-hub/` enforces its own separate staff **Hub Gate** authentication so parent credentials never reveal staff content.
    2. Lucía enters the teacher password and lands on **Teachers Hub** (`/teachers-hub/`).
    3. She locates her *Grades 3–4* classroom card (with links to *Curriculum*, *Schedule*, and *Class folder*), checks *Subject teachers* (*Gardening, Music, Spanish, Handwork, PE & Parkour*), opens *Meeting notes* or *Family-hours log* under *Staff & admin*, or selects her class in the *Classroom needs* selector to open a request sheet.
  - **Climax:** Clicking *Open in Google* launches the live Google Workspace document with Google's native access rules intact, giving Lucía immediate editing access without duplicate file versions on the website.
  - **Resolution:** Lucía updates her Google document and clicks **Lock hub** (or `<- Back to website`) when done.

- **UJ-4. Jesse & Alejandra Review, Translate, and Publish a Bilingual Update Safely.**
  - **Persona + context:** School Leadership approves updated Admissions FAQ copy and a new seasonal story for **News & Updates** (`/news/`), and the **Translator** prepares the Spanish version.
  - **Entry state:** Authenticated editor or **Translator** updating structured page blueprints (via repository/database seeds during the initial public-site launch in Milestones 1A–1B, and via the **Editing Area** UI in Milestone 1C `[ASSUMPTION: Milestones 1A–1B launch the public website using seeded blueprints first so building the Milestone 1C Editing Area UI never blocks the public website launch]`).
  - **Path:**
    1. Approved English copy and verified photography (with photo-release records) are entered into the locked content slots for the target page without altering HTML/CSS layout structure.
    2. The **Translator** enters the corresponding Spanish copy for the Spanish **Locale** route.
    3. Jesse previews the page on protected Staging against the design mockups across `360px`/`390px` phone, `768px` tablet, and `1440px` desktop widths.
    4. Once approved by School Leadership, the update is published to live production.
  - **Climax:** Both English and Spanish pages render cleanly in `<= 2.5s` LCP with zero `"to be confirmed"` placeholder text, and previous versions remain restorable if a rollback is ever needed.
  - **Resolution:** The live page is verified in production while layout integrity remains 100% locked.

---

## 3. Glossary

*Downstream workflows and readers must use these terms verbatim.*

- **Admissions Owner** — The designated school staff member responsible for receiving **Visit Request** notifications, responding to prospective families, and confirming admissions stages.
- **Application Form** — The external Jotform used by families to apply for admission after a visit/trial; preserved at its current destination in Phase 1 until the school chooses to migrate it.
- **Campaign Landing Page** — A standalone, single-audience, single-action page outside primary site navigation that carries `noindex` directives by default and captures UTM attribution into **Enquiry** records.
- **Core Page** — One of the ten primary routes defined in the Build Brief scope: **Home** (`/`), **Waldorf Education** (`/waldorf-education/`), **Programs** (`/programs/`), **Our Teachers** (`/our-teachers/`), **Life at RISE** (`/rise-community/`), **Admissions** (`/admissions-tuition/`), **Visit the School** (`/visit/`), **Work With Us** (`/work-with-us/`), **Parents Hub** (`/parents-hub/`), and **Teachers Hub** (`/teachers-hub/`).
- **Design System** — The unified visual tokens, typography (literary display serif such as Cormorant Garamond + Inter body copy starting around `18px`), Warm Paper palette (`#F4EFE4` background with Forest `#405747`, Sage `#849477`, Ochre `#C89B58`, Terracotta `#B76F58`, Muted Blue `#A7C0BE`, and proposed Dusty Rose `#BD9490`), and reusable UI components defined in the Build Brief.
- **Editing Area** — The Phase 1 backend interface that restricts editors to approved content fields (pages, news, **Teacher Profile Records**, **Hub Resources**, job openings, and media records with photo releases) with draft, preview, publish, verify-live, and version-restore actions while keeping page layouts locked.
- **Enquiry** — A validated **Visit Request** record stored durably in the school's Postgres database on Coolify, including contact details, preferred dates, optional question, active **Locale**, first landing page, and UTM tags. That saved database record is the official record of receipt.
- **Hub Gate** — The shared password-entry screen and server-side access control protecting **Parents Hub** and **Teachers Hub** in Phase 1, featuring password visibility toggle, keyboard support, rate-limiting, destination preservation after unlock, and a hard **Lock Hub** session-clearing action.
- **Hub Resource** — An approved link, schedule, menu, waiver, photo album, newsletter, or Google Workspace document surfaced inside **Parents Hub** or **Teachers Hub** with a designated owner and zero duplicate file copies.
- **Legacy Route** — Any pre-existing URL from the prior WordPress site—including `/about/`, `/lets-connect/`, `/our-school-2/`, and the 126 legacy draft pages—that must either redirect cleanly to its new **Core Page** destination or remain blocked from accidental publication.
- **Locale** — The single language rendered on a given page (`en` for English or `es` for Spanish), following the strict *"One language per page"* rule with a routing structure that allows additional languages later.
- **Locked Template** — A semantic HTML5, CSS3, and JavaScript page or component template whose layout and styling cannot be altered by content editors.
- **Parents Hub** — The password-gated route at `/parents-hub/` providing current RISE families with quick access to the school calendar, weekly menu, class schedules, waivers, *"This week — A look ahead"* updates, grade-tabbed classroom updates, and preserved community resources.
- **Shared Screens** — The reusable cross-site state templates defined in the Build Brief: **Visit Request** and feedback form confirmation, validation, sending, and retryable failure states; the branded bilingual `404` page; and the single **Hub Gate** password-entry template shared by both hubs.
- **Supporting Route** — An in-scope route outside the ten **Core Pages**: **Application, Enrollment & Registration** links, **News & Updates** (`/news/`), **Privacy** (`/privacy/`), **Legacy Route** redirects, **Campaign Landing Page** template, and **Shared Screens**.
- **Teacher Profile Record** — The single canonical data record per teacher containing name, role, approved short professional bio (plus optional 1-sentence teaching voice quote), approved action photo, and mandatory review date.
- **Teachers Hub** — The password-gated route at `/teachers-hub/` providing RISE faculty and staff with classroom links (*Kindergarten, Grades 1–2, Grades 3–4, Grades 5–6*), subject teacher resources, staff/admin tools, classroom needs selector, and school calendar links backed by editable Google Workspace files.
- **Translator** — The named team member responsible for authoring and maintaining Spanish (`es`) **Locale** copy and reviewing bilingual parity before publication.
- **Visit Request** — The primary conversion action on `/visit/` where a parent or guardian submits their name, email, preferred dates, and optional question to request (not auto-book) a campus visit.

---

## 4. Features

### 4.1 Reusable Design System & Bilingual Navigation Shell

**Description:** Every page on `crwaldorf.org` is assembled from a single set of reusable HTML5, CSS3, and JavaScript components styled with the Build Brief **Design System** tokens. A change to one component updates the entire website consistently. Each page renders in a single **Locale** (English or Spanish) with a clear header navigation bar, a primary **Visit the School** button, a language switcher, and a structured footer. Realizes UJ-1, UJ-2, UJ-3, UJ-4.

**Functional Requirements:**

#### FR-1: Reusable Component Library & Design Token System
The system can render all public pages, hubs, and **Shared Screens** from a single shared library of reusable semantic HTML5/CSS3/JS components (`header`, `footer`, `hero`, `story block`, `image-card grid`, `teacher card`, `accordion`, `call-to-action band`, `form style`, and for hubs: `resource cards`, `grade tabs`, `calendar and list views`, `document row`, and `password-entry panel`). Realizes UJ-1, UJ-2, UJ-3.

**Consequences (testable):**
- Updating a shared component template or CSS token (`#F4EFE4` Warm Paper, `#405747` Forest, `#849477` Sage, `#C89B58` Ochre, `#B76F58` Terracotta, `#A7C0BE` Muted Blue, and `#BD9490` Dusty Rose `[ASSUMPTION: Dusty Rose remains scoped to non-text decorative accents/borders pending final design confirmation]`) propagates across all pages without per-page CSS overrides.
- Watercolor accents render only at section edges and in small decorative accents, never behind body text.
- Handwritten script accents are restricted to short decorative marginalia notes and are ignored by assistive technologies (`aria-hidden="true"`) when purely decorative.
- Pending final approval of the school name and logo files by Jesse and leadership, brand name and logo assets are parameterized in a single central configuration so they can be updated site-wide in one place before launch.

#### FR-2: Global Header, Footer, and Primary Call-to-Action Navigation
A visitor can navigate across all public **Core Pages** and **Supporting Routes** via a consistent header and footer in both desktop and mobile viewports. Realizes UJ-1, UJ-2, UJ-3.

**Consequences (testable):**
- The primary header navigation displays links for **Home** (`/`), **Waldorf Education** (`/waldorf-education/`), **Programs** (`/programs/`), **Our Teachers** (`/our-teachers/`), **Life at RISE** (`/rise-community/`), **Admissions** (`/admissions-tuition/`), and **News** (`/news/`), with **Visit the School** (`/visit/`) styled as the primary action button.
- The global footer displays links for **Work With Us** (`/work-with-us/`), **Parents Hub** (`/parents-hub/`), **Teachers Hub** (`/teachers-hub/`), **Privacy** (`/privacy/`), and school contact details.
- Every interactive navigation control provides a visible keyboard focus ring (`3px` outline) and touch targets of at least `48x48px` suitable for mobile thumb navigation at `360px` and `390px` widths.

#### FR-3: One-Language-Per-Page Bilingual Routing & Switching
A visitor can view every public page in either English (`en`) or Spanish (`es`) with strictly one **Locale** rendered per page and switch between the two languages from any page without losing their place. Realizes UJ-1, UJ-4.

**Consequences (testable):**
- Every public **Core Page** and **Supporting Route** resolves at its English URL and its corresponding Spanish URL `[ASSUMPTION: English serves at the root path e.g. /visit/ and Spanish serves under the /es/ prefix e.g. /es/visit/, with hreflang metadata linking the pair]` without mixing English and Spanish UI chrome on the same page.
- Switching languages on any page takes the visitor directly to the equivalent page (and preserves any active `#section` anchor hash) in the selected **Locale**, rather than resetting them to the home page.
- The routing architecture maps page identity (`page_key`) separately from **Locale** path slugs so additional languages can be added in future phases without restructuring templates.

---

### 4.2 Core Public Storytelling & Admissions Pages

**Description:** Eight public **Core Pages** replace the legacy site with clear narrative paths designed to guide prospective families toward requesting a visit, while honoring the visual layouts in Page Concepts 1–5 and 7 of [RISE_Website_Build_Brief.pdf](file:///Users/alejandracastro/Desktop/RWS/RISE_Website_Build_Brief.pdf). Realizes UJ-1, UJ-4.

**Functional Requirements:**

#### FR-4: Home Page (`/`) with Poster-First Video & School Story
A prospective family landing on **Home** (`/`) can experience the school introduction, condensed founding and leaf-inspired architecture story, approved Costa Rica location copy, *Head, Heart, Hands* overview, campus glimpse, real teacher voices, community highlights, and primary **Visit the School** call-to-action. Realizes UJ-1.

**Consequences (testable):**
- The **Home** page renders per Page Concept 1 of the Build Brief and replaces the standalone legacy *About Us* page (with `/about/` redirecting to the relevant **Home** story section).
- The hero media section serves an optimized still poster image first; optional video bytes load only when the visitor explicitly requests playback, and the page functions completely without video.
- Video playback includes bilingual (`en`/`es`) captions (`.vtt`) and a still fallback image.

#### FR-5: Waldorf Education Page (`/waldorf-education/`) with Accessible Progression
A prospective family can explore the three learning dimensions (*Head, Heart, Hands*), the developmental curriculum progression, learning examples, and parent FAQ accordions on `/waldorf-education/`. Realizes UJ-1.

**Consequences (testable):**
- Renders per Page Concept 2 of the Build Brief using approved school parent-meeting and curriculum materials.
- Explicitly distinguishes the full eight-year Waldorf developmental journey (Grades 1–8) from the specific grades RISE Waldorf School currently offers so prospective parents are never misled about active grade availability.
- Provides a full, screen-reader-accessible semantic HTML text equivalent for the visual curriculum progression diagram and stacks progression cards vertically on mobile viewports.
- Parent questions render inside keyboard-accessible FAQ accordions that work at `200%` zoom.

#### FR-6: Programs Page (`/programs/`) — A Day at RISE
A prospective family can read a vertical narrative of a real day at RISE (*01 We gather, 02 We explore, 03 We move, 04 We make, 05 We belong*) with verified program availability and a direct link to **Waldorf Education**. Realizes UJ-1.

**Consequences (testable):**
- Renders per Page Concept 3 of the Build Brief using responsive campus photography and the teacher-confirmed Grade 1–2 rhythm.
- Displays real school activities and verified program availability without invented clock schedules or unverified times.

#### FR-7: Our Teachers Page (`/our-teachers/`) & Canonical Teacher Profiles
A visitor can view the school's relational teaching approach, teaching-in-action photography, and approved staff profiles on `/our-teachers/`. Realizes UJ-1, UJ-4.

**Consequences (testable):**
- Built from the shared `hero`, `story block`, `teacher card`, and `call-to-action band` components.
- Each teacher is backed by exactly one canonical **Teacher Profile Record** containing `name`, `role`, `short bio` (approved professional details only, plus optional 1-sentence teaching voice quote), `approved action photo`, and mandatory `review date`.
- Updating a **Teacher Profile Record** updates that teacher's card across both `/our-teachers/` and featured teacher voices on **Home** (`/`).

#### FR-8: Life at RISE Page (`/rise-community/`)
A visitor can explore story cards highlighting approved school activities, seasonal festivals, and community moments on `/rise-community/`. Realizes UJ-1.

**Consequences (testable):**
- Built from the shared `story block` and `image-card grid` components.
- Renders curated festival and community story cards rather than a dense events timetable, and contains zero invented testimonials.

#### FR-9: Admissions & Tuition Page (`/admissions-tuition/`)
A prospective family can review the three-step admissions journey (*1. Visit, 2. Trial, 3. Apply* — subject to confirming the current admissions process with Admissions), mobile-readable tuition and inclusions tables, admissions FAQs, a primary link to **Visit the School** (`/visit/`), and a secondary link to the **Application Form**. Realizes UJ-1.

**Consequences (testable):**
- Renders per Page Concept 4 of the Build Brief.
- Tuition tables render legibly on `360px` and `390px` mobile screens without horizontal page clipping.
- Zero `"to be confirmed"` or placeholder tuition cells are permitted on the live published page.
- Volunteering policy wording remains locked to current approved policy until School Leadership explicitly reconciles a change.

#### FR-10: Work With Us Page (`/work-with-us/`) with Inline Role Details
A job applicant can browse currently approved job openings on `/work-with-us/` and expand full role details directly inside the page. Realizes UJ-4.

**Consequences (testable):**
- Renders only job openings explicitly verified as approved and live (`status = approved_live`); held or draft roles are never auto-released during migration or deployment.
- Clicking a role opens its full description inline inside `/work-with-us/` (with a deep-linkable `#role-{slug}` anchor hash) without navigating away to a separate sub-page.

---

### 4.3 Supporting Public Routes, Legacy Redirects & Draft Guardrails

**Description:** Supporting routes keep legal transparency, bilingual school news, external application flows, campaign landing pages, and legacy URL migrations clean and safe. Realizes UJ-1, UJ-4.

**Functional Requirements:**

#### FR-11: News & Updates (`/news/`) with Inline Expansion & Automatic Archive Rules
A visitor can read bilingual school news and selected community events on `/news/`. Realizes UJ-1, UJ-4.

**Consequences (testable):**
- Each news or event item displays in the active **Locale** (`en` or `es`), expands inline on `/news/` for full reading, and carries a named editor and archive/expiration date.
- When an event's archive/expiration date passes, the item automatically transitions out of the *Upcoming / Current* section into the *Past Events & Archive* section so expired events never appear as upcoming.

#### FR-12: Privacy Policy Page (`/privacy/`)
A visitor can read a clear, human-readable **Privacy** page at `/privacy/` in English or Spanish. Realizes UJ-1.

**Consequences (testable):**
- Explicitly documents what data `crwaldorf.org` collects (such as **Visit Request** fields and anonymous funnel events), why it is collected, third-party service providers, data retention periods, and the school privacy contact address.

#### FR-13: Preserved Application, Enrollment & Registration Flows
A family ready to apply can follow the secondary application link on `/admissions-tuition/` to the school's existing **Application Form** Jotform without broken links or data loss. Realizes UJ-1.

**Consequences (testable):**
- The existing **Application Form** Jotform and its submission destination remain intact in Phase 1 `[ASSUMPTION: Outbound Application links route through a clean internal redirect path /apply/ so future migration to native forms requires zero link changes across pages]`.
- Existing Enrollment and Registration form destinations remain untouched until School Leadership confirms their role and owner.

#### FR-14: Campaign Landing Page Template (`noindex`)
The school can publish standalone **Campaign Landing Pages** aimed at a single audience with a single call-to-action outside the primary navigation menu `[ASSUMPTION: The static Campaign Landing Page route template /c/{slug}/ is included in Phase 1 Milestone 1B alongside UTM capture so campaign links work immediately at launch, while campaign analytics dashboards and drip tools remain in Phase 2]`. Realizes UJ-1.

**Consequences (testable):**
- **Campaign Landing Pages** omit primary header menu distractions, focus on one conversion action (such as requesting a visit), preserve incoming UTM parameters into the **Enquiry** record, and emit `noindex` directives (`X-Robots-Tag: noindex, nofollow` and `<meta name="robots" content="noindex, nofollow">`) by default.

#### FR-15: Legacy Route Redirects & 126 Draft Page Publication Block
Visitors or search engines requesting replaced **Legacy Routes** are automatically redirected (`HTTP 301`) to their new destinations, while all 126 legacy draft pages from the old site are reviewed separately and strictly blocked from accidental public rendering. Realizes UJ-1, UJ-4.

**Consequences (testable):**
- Useful content from *Let's Connect*, *About Us*, and *Our School 2* is merged into **Visit the School** (`/visit/`) or **Home** (`/`), and requests to `/about/` (and `/about-us/`) redirect (`HTTP 301`) to the relevant **Home** story section (`/#story`), while `/lets-connect/` and `/our-school-2/` redirect to `/visit/` or `/`.
- A pre-cutover URL audit maps all currently indexed live URLs on `crwaldorf.org` into the database-backed redirect table.
- Default-deny routing ensures only explicitly published routes resolve publicly; the 126 legacy WordPress draft pages are archived offline for separate review and can never publish by accident.
- Unmatched URLs render a branded bilingual `404` **Shared Screen** with clear links back to **Home** and **Visit the School**.

---

### 4.4 Dependable Visit Enquiry Capture (`/visit/`)

**Description:** **Visit the School** (`/visit/`, Page Concept 5) is the primary conversion action of the entire website. It pairs campus directions (*Finding us*) and *What to Expect* (*A personal welcome, See learning in action, A chance to connect, A sense of place*) with a resilient native **Visit Request** form that saves every entry in the school's Postgres database before showing confirmation. Realizes UJ-1.

**Functional Requirements:**

#### FR-16: Visit the School Form & Field Scope
A prospective parent or guardian on `/visit/` can submit a **Visit Request** containing their name, email address, preferred dates, and an optional question (plus child age range only if confirmed by Admissions), along with *Finding us* campus directions and *What to Expect* guidance. Realizes UJ-1.

**Consequences (testable):**
- Renders per Page Concept 5 of the Build Brief in both English and Spanish.
- Copy clearly communicates that the form *requests* a visit for Admissions to confirm, rather than booking an instant automated calendar slot.
- Excludes sensitive child medical, academic, or identification records from the form.
- If newsletter opt-in is offered, consent is captured as an explicit, separate checkbox with timestamp and consent text version rather than bundled with operational visit confirmation emails.

#### FR-17: Database-First Enquiry Persistence & Attribution Capture
When a **Visit Request** is submitted, the backend validates the input, applies spam controls, and stores the **Enquiry** in the school's Postgres database *before* returning a confirmation state to the visitor. Realizes UJ-1.

**Consequences (testable):**
- Every valid submission writes a durable **Enquiry** record in Postgres containing: parent/guardian name, email, preferred dates, optional question, active **Locale**, first landing page URL, and any UTM campaign parameters (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` persisted across the visitor's browsing session).
- The saved Postgres record serves as the authoritative record of receipt.
- Automated spam submissions are blocked via server-side spam controls `[ASSUMPTION: Invisible honeypot field, minimum 2-second form-render timestamp check, and per-IP rate-limiting protect the form without forcing parents through high-friction visual CAPTCHAs]`.
- Repeated rapid clicks on the submit button are deduplicated via a per-form idempotency key so a parent on a slow mobile connection never creates duplicate **Enquiry** records.

#### FR-18: Admissions Notification & Shared Form Validation / Sending / Confirmation / Retry States
Upon committing the **Enquiry** to Postgres, the system notifies the **Admissions Owner** and displays an accurate confirmation screen to the parent—or a retryable error state if submission fails. Both the **Visit Request** form and hub feedback forms implement the same four **Shared Screens** form states. Realizes UJ-1, UJ-2.

**Consequences (testable):**
- Both the `/visit/` form and hub feedback forms implement four explicit visual states:
  1. **Visible Validation State:** Highlights missing required fields or invalid email formats in the active **Locale** with clear text descriptions (never relying on color alone).
  2. **Sending State:** Disables duplicate submission and communicates progress clearly while saving.
  3. **Saved-Success Confirmation State:** Displayed *only* after the Postgres write succeeds, showing a human-readable receipt reference code and optional `.ics` tentative calendar hold download.
  4. **Retryable Failure State:** If a network drop or server error occurs, preserves all typed text (`sessionStorage` fallback) and provides a clear retry button and direct contact fallback.
- Email notification failure to Admissions never rolls back or loses a stored Postgres **Enquiry** record `[ASSUMPTION: Notification delivery is queued/retried asynchronously if SMTP is temporarily unavailable, and any enquiry unacknowledged/unsent after 1 hour surfaces an alert in the admin health view]`.

---

### 4.5 Protected Parents Hub (`/parents-hub/`) & Teachers Hub (`/teachers-hub/`)

**Description:** Phase 1 preserves `/parents-hub/` and `/teachers-hub/` at their existing URLs behind a shared, accessible **Hub Gate** password template, while organizing their resources per Page Concepts 6 and 7 of the Build Brief so parents and teachers can finish daily tasks quickly and securely. Realizes UJ-2, UJ-3.

**Functional Requirements:**

#### FR-19: Shared Password-Entry Template & Strict Session Isolation (`Hub Gate`)
A parent or teacher visiting `/parents-hub/` or `/teachers-hub/` must unlock the respective **Hub Gate** before viewing any hub content, and can lock the hub at any time with a single click. Realizes UJ-2, UJ-3.

**Consequences (testable):**
- Both hubs use one unified password-entry template featuring: show/hide password toggle, clear incorrect-password message in the active **Locale**, full keyboard navigation support, and intended destination (`return_to`) preservation after unlock.
- **Parents Hub** and **Teachers Hub** enforce separate credentials and cryptographically isolated `HttpOnly; Secure; SameSite=Lax` session cookies (default 12-hour sliding TTL) scoped by hub role: unlocking `/parents-hub/` never grants access to `/teachers-hub/` or any staff content.
- Per-IP rate limiting throttles repeated failed password guesses (`<= 10` attempts per 15 minutes per IP) without locking out other families on different connections.
- Passwords and password hashes never appear in client-side JavaScript, HTML source, or published static assets.
- Both hubs display a top bar with `<- Back to website` and **Lock hub** controls; clicking **Lock hub** immediately destroys the server session, clears back-button access, and returns the user to the public home page with a confirmation banner.

#### FR-20: Search Engine & Shared Cache Exclusion for Protected Routes
All protected hub pages and non-public routes are excluded from search engines, public sitemaps, feeds, and shared HTTP caches. Realizes UJ-2, UJ-3.

**Consequences (testable):**
- Every response under `/parents-hub/`, `/teachers-hub/`, protected Staging, and **Campaign Landing Pages** includes `noindex` directives (`X-Robots-Tag: noindex, nofollow` and `<meta name="robots" content="noindex, nofollow">`) and is omitted from `sitemap.xml` and RSS/Atom feeds.
- Every authenticated hub response sets `Cache-Control: private, no-store` so shared proxy or CDN caches never store private school content.

#### FR-21: Parents Hub (`/parents-hub/`) Layout & Preserved Family Resources
An authenticated parent on `/parents-hub/` can immediately access top weekly tasks (*School calendar, Weekly menu, Class schedules, Waivers*), review *"This week — A look ahead"* notices, switch grade tabs (*Kindergarten, Grades 1–2, Grades 3–4, Grades 5–6*) for classroom updates, and open preserved family resources. Realizes UJ-2.

**Consequences (testable):**
- Renders per Page Concept 6 of the Build Brief (including left-hand section navigation and main task canvas; UI labels render in the active **Locale** while linked external files follow their document language).
- Places *School calendar*, *Weekly menu*, *Class schedules*, and *Waivers* as the top four primary task cards, alongside the *"This week — A look ahead"* feed and grade-tabbed *Classroom updates*.
- Preserves existing links and access to *Parent gatherings*, *Resources*, *Photo albums*, *Newsletters*, *Teachers & staff directory*, *Illness policy*, *Waivers*, *Send feedback* (with the four **Shared Screens** form states from `FR-18`), and provisional *Family participation* tools.
- Links directly to existing approved forms and files without creating duplicate copies.

#### FR-22: Teachers Hub (`/teachers-hub/`) Layout & Editable Google Workspace Links
An authenticated teacher or staff member on `/teachers-hub/` can access classroom resources by grade band, specialist subject folders, staff/admin tools, classroom needs requests, and the school calendar. Realizes UJ-3.

**Consequences (testable):**
- Renders per Page Concept 7 of the Build Brief (including left-hand section navigation, `<- Back to website`, and **Lock hub**).
- Organizes *Classrooms* into *Kindergarten*, *Grades 1–2*, *Grades 3–4*, and *Grades 5–6*, each with direct links to *Curriculum*, *Schedule*, and *Class folder*.
- Organizes *Subject teachers* into *Gardening*, *Music*, *Spanish*, *Handwork*, and *PE & Parkour*.
- Provides *Staff & admin* quick links for *Meeting notes*, *Shared resources*, *Family-hours log*, *All staff files*, a *Classroom needs* class selector (*Select a class* → *Open request sheet*), and *School calendar*.
- All Google Docs, Sheets, and Drive folders open directly in Google Workspace with their native Google access rules intact so teachers can edit them live.

---

### 4.6 Locked-Layout Content Management & Phase 2–4 Ready Backend Spine

**Description:** To keep the public website fast and maintainable while preparing for future phases, the Phase 1 backend stores content revisions, **Enquiry** records, **Teacher Profile Records**, **Hub Resources**, job openings, and media records in Postgres and provides a locked-layout **Editing Area** `[ASSUMPTION: Per Alejandra's instruction to prioritize the public website first, Milestones 1A–1B deliver and can cut over the public pages, Visit Enquiry pipeline, and Hub Gates using seeded blueprints first, while Milestone 1C adds the Editing Area UI so admin tooling never blocks the public site build]`. Realizes UJ-4.

**Functional Requirements:**

#### FR-23: Locked-Layout Editing Area, Media Release Tracking & Version Restore
An authorized editor or **Translator** can update approved text and media fields for **Core Pages**, **News & Updates**, **Teacher Profile Records**, **Hub Resources**, **Work With Us** job openings, and media records—with draft, preview, publish, verify-live, and restore-previous-version capabilities—while page layouts remain locked. Realizes UJ-4.

**Consequences (testable):**
- Editors can modify only approved structured fields; pasting rich text strips inline styles so layout HTML, typography, and spacing remain 100% locked.
- Media records require a verified photo-release status and `alt` text before an uploaded campus photograph can be published to a public page.
- A *Zero Unapproved Fallback* check blocks publishing a page **Locale** if required slots (such as tuition cells or mandatory copy) are empty or contain `"to be confirmed"` text.
- Every publish action records `who`, `when`, `locale`, and a summary in immutable revision rows, allowing a 1-click restore to the previous published version.
- Leadership-sensitive records (**Admissions** tuition tables and **Work With Us** job roles) require an explicit sign-off lock so draft numbers or held job openings never publish accidentally.

---

## 5. Aesthetic, Tone & Visual System

- **Color Palette:**
  - **Warm Paper** (`#F4EFE4`) — Primary page canvas (enhanced with a lightweight subtle paper texture overlay that never impedes contrast).
  - **Forest** (`#405747`) — Primary deep text, buttons, and high-contrast structural elements.
  - **Sage** (`#849477`), **Ochre** (`#C89B58`), **Terracotta** (`#B76F58`), **Muted Blue** (`#A7C0BE`) — Secondary organic accents and section highlights.
  - **Dusty Rose** (`#BD9490`) — Proposed accent color under final review; restricted to non-text decorative accents to preserve WCAG AA contrast.
- **Typography & Space:**
  - Literary display serif (such as **Cormorant Garamond**) for headings paired with **Inter** for body copy (starting around `18px`, `1.65` line-height, `65ch` comfortable reading measure) and UI controls, subject to final font and licensing review.
  - Handwritten script accents used sparingly for short marginalia notes only.
  - Mobile layouts (`360px` and `390px`) are designed alongside desktop (`1440px`) and tablet (`768px`), never as an afterthought.
- **Imagery & Media:**
  - Final published pages use real, approved RISE Waldorf School photography (children making, teachers in action, shared meals, seasonal festivals, Costa Rica mountain landscape, and organic campus architecture) with verified photo-release records in the media library.
  - People shown in the PDF mockups are concept placeholders only and must be replaced with approved school photography before launch.

---

## 6. Information Architecture & Navigation Map

| Surface / Group | Route | Status in Phase 1 | Navigation Placement |
| :--- | :--- | :--- | :--- |
| **Home** | `/` (and `/es/`) | Redesign (replaces *About Us*) | Header Menu (Logo / Home) |
| **Waldorf Education** | `/waldorf-education/` | New | Header Menu |
| **Programs** | `/programs/` | New | Header Menu |
| **Our Teachers** | `/our-teachers/` | New | Header Menu |
| **Life at RISE** | `/rise-community/` | Redesign | Header Menu |
| **Admissions** | `/admissions-tuition/` | Redesign | Header Menu |
| **News & Updates** | `/news/` | New | Header Menu |
| **Visit the School** | `/visit/` | New (Primary Action) | Header Primary CTA Button |
| **Work With Us** | `/work-with-us/` | Restyle | Footer |
| **Parents Hub** | `/parents-hub/` | Preserve URL & Gate, then redesign | Footer |
| **Teachers Hub** | `/teachers-hub/` | Preserve URL & Gate, then redesign | Footer |
| **Privacy** | `/privacy/` | New | Footer |
| **Application / Enrollment / Registration** | External Jotform (via `/apply/`) | Preserve destination | Linked from Admissions |
| **Legacy Routes** (`/about/`, `/lets-connect/`, `/our-school-2/`) | `301 Redirect` to `/#story` or `/visit/` | Redirect once live | None (Redirected) |
| **Campaign Landing Template** | `/c/{slug}/` `[ASSUMPTION: A6]` | New (`noindex`) | Outside Navigation |
| **Shared Screens** | Confirmation, Validation/Sending/Retry, `404`, **Hub Gate** | New | Contextual |

---

## 7. Cross-Cutting Non-Functional Requirements (NFRs)

#### FR-24: Accessibility Compliance (Contrast, Focus, Zoom & Motion)
All public pages, forms, and hubs must meet the accessibility targets defined in Slide 3 of the Build Brief as part of the definition of done. Realizes UJ-1, UJ-2, UJ-3.

**Consequences (testable):**
- **Contrast & Focus:** Dark text (`#405747` Forest) on Warm Paper (`#F4EFE4`), visible keyboard `:focus-visible` outlines (`3px` solid `#405747` Forest on light surfaces, `#C89B58` Ochre on dark footers) on every interactive element, descriptive link text, and large touch targets (`>= 48x48px`). Color is never used alone to communicate validation or status.
- **Zoom & Motion:** All key journeys (browsing, language switching, **Visit Request** submission, and **Hub Gate** unlock) function without overlap or broken controls at `200%` browser zoom, and all animations respect `@media (prefers-reduced-motion: reduce)`.
- **Media:** Every meaningful image carries descriptive `alt` text in the active **Locale**; decorative watercolor/handwritten art is hidden from assistive tools (`alt=""` or `aria-hidden="true"`); video includes bilingual captions and a static poster fallback.

#### FR-25: Mobile-First Speed, Responsive Imagery & Viewport Targets
The website must meet strict mobile performance and viewport rendering budgets on phone, tablet, and desktop. Realizes UJ-1, UJ-2, UJ-3.

**Consequences (testable):**
- **Speed:** Main content renders within **`2.5 seconds` Largest Contentful Paint (LCP)** and **`0.1` or less Cumulative Layout Shift (CLS)** on a standard Lighthouse Mobile profile (simulated Slow 4G / 4x CPU slowdown on a `390px` phone viewport).
- **Responsive Images Throughout:** All campus photography renders via responsive `<picture>` / `srcset` derivatives (`400w`, `800w`, `1600w` WebP/AVIF) with explicit aspect-ratio dimensions so raw high-resolution uploads never degrade mobile LCP or cause layout shift.
- **Caching:** Public pages are served with fast HTTP/snapshot caching; protected **Parents Hub** and **Teachers Hub** responses are never stored in shared caches.
- **Responsive Widths:** Every page renders cleanly with zero clipped text and zero unintended horizontal scrolling across **`360px`** and **`390px`** phones, **`768px`** tablets, and **`1440px`** desktops.

---

## 8. Data Governance, Infrastructure & Release Guardrails

#### FR-26: Data Ownership, Exports, Tenant Separation & Zero-PII Analytics
The school's database, repository, and analytics must enforce strict data ownership, exportability, and privacy separation. Realizes UJ-1, UJ-4.

**Consequences (testable):**
- The school owns the private GitHub repository (proposed name `rise-waldorf-website`) and the Postgres database hosted on Coolify, including full CSV/JSON data export capability for school-owned **Enquiry** and content records.
- The RISE Waldorf School admissions pipeline and database are strictly separated from RISE Costa Rica real-estate/sales data, with separate access credentials.
- Website analytics record anonymous, cookieless funnel events only (`page_view`, `visit_cta_click`, `visit_form_start`, `visit_form_submit`, `apply_outbound_click`) and never store visitor names, email addresses, IP addresses, or child information.
- Operational visit emails and future bulk newsletter emails remain separated, with bulk email requiring an explicit consent record.

#### FR-27: Protected Staging vs. Production Isolation, Backups & Recovery Target
Coolify staging and production environments must run isolated databases with access-gated staging, rehearsed backup recovery, and controlled release gates. Realizes UJ-4.

**Consequences (testable):**
- Staging and Coolify production each run their own separate Postgres database instance, and Staging is protected from public access and search indexing (`noindex`).
- Merging code to GitHub never auto-updates the live production site by itself, and syncing content from Production to Staging never overwrites live **Enquiry** records or hub edits.
- Scheduled automated Postgres backups run daily, with a **Recovery Time Objective (RTO) of 4 hours** and a **Recovery Point Objective (RPO) of no more than 1 day of content loss**, verified by a rehearsed database restore drill on Staging prior to launch.

#### FR-28: Automated Pre-Flight Release Verification & Launch Cutover Gate
The system provides an automated pre-flight verification script (`make verify` / `/_health/`) and enforces the 10-point release gate before switching `crwaldorf.org` DNS during an agreed quiet window. Realizes UJ-1, UJ-2, UJ-3, UJ-4.

**Consequences (testable):**
- Prior to cutover deployment, a fresh on-demand Postgres backup is captured and verified.
- The pre-flight check and manual cutover gate verify that:
  1. Every header and footer menu link (including mobile menus) resolves (`HTTP 200`).
  2. A parent can submit a live test **Visit Request** unaided, the entry is saved in Postgres and acknowledged on screen, and Admissions receives the notification.
  3. Form validation and network failures display a usable, retryable next step on both `/visit/` and hub feedback forms.
  4. Both English (`en`) and Spanish (`es`) **Locales** are complete across all first-release pages with zero `"to be confirmed"` text.
  5. Phone (`360px`/`390px`), tablet (`768px`), and desktop (`1440px`) viewports, keyboard navigation, and `200%` zoom pass inspection.
  6. All **Legacy Routes** redirect cleanly (`HTTP 301`), HTTPS is valid, Google Workspace links in both hubs resolve, and a signed-out visitor cannot reach any private **Parents Hub** or **Teachers Hub** material.

---

## 9. Stakeholders, Roles & Approvals

| Stakeholder | Role & Ownership | Sign-Off Responsibility |
| :--- | :--- | :--- |
| **Alejandra** | Owns custom code (HTML5/CSS3/JS), backend, Coolify + Postgres infrastructure, native forms, **Hub Gate** panels, and integrations. | Confirms technical architecture, week-by-week build timeline, backup/restore verification, and release execution. |
| **Jesse** | Owns visual design, **Design System** tokens, copy direction, and mockup fidelity. | Delivers final logo/school name and final mockups; reviews and signs off on Prototype look, editing approach, and visual QA against mockups. |
| **School Leadership (David & Amanda)** | Owns institutional policy, admissions inclusions, tuition figures, and staffing approvals. | Signs off on final school name/logo, launch date, first-release page content, tuition/volunteering copy, and final launch readiness. |
| **Admissions Owner** | Owns prospective family follow-up and admissions process accuracy. | Confirms **Visit Request** recipient email(s), response time target, admissions stages, and live test enquiry during launch cutover. |
| **Spanish Translator & Reviewer** | Owns Spanish (`es`) translation and linguistic accuracy. | Delivers and signs off on Spanish copy for all Phase 1 pages and form states. |

---

## 10. Non-Goals (Explicit)

- **No WordPress, Elementor, or Drag-and-Drop Page Builders:** The site will never use WordPress plugins or visual layout builders that allow editors to break typography, spacing, or mobile speed.
- **No Automated Tour Slot Booking or Online Payment Processing in Phase 1:** The `/visit/` page captures a **Visit Request** for human coordination by Admissions; it is not a calendaring/payment checkout engine.
- **No Sensitive Child Records on Public Forms:** Public enquiry forms must never collect student medical history, government IDs, or confidential academic files.
- **No Commingling with RISE Real-Estate Sales Data:** School family enquiries and hub data will never share tables or access credentials with RISE property sales pipelines.

---

## 11. MVP Scope (Phase 1 — Public Website First)

Per Alejandra's prioritization, the **MVP (Phase 1)** focuses on standing up and launching the **bilingual public website, dependable Postgres Visit Enquiry capture, and preserved password-gated Hub routes first**, organized into sequential delivery milestones:

### 11.1 In Scope for MVP (Phase 1)

- **Milestone 1A — Setup & Public Website Prototype (Immediate Priority):**
  - `rise-waldorf-website` GitHub repository, Coolify Protected Staging + Production environments, separate Postgres databases, and automated daily backups with a tested restore drill (`FR-26`, `FR-27`).
  - Core **Design System** tokens (`tokens.css`) and the reusable semantic HTML5/CSS3/JS component library (`FR-1`, `FR-2`).
  - Bilingual (`en` / `es`) routing pattern (`FR-3`), **Home** (`/`, `FR-4`), **Visit the School** (`/visit/` with live Postgres **Enquiry** capture, validation, spam protection, confirmation/retry states, and Admissions email notification — `FR-16`, `FR-17`, `FR-18`), and one **Hub Gate** section (`FR-19`, `FR-20`).
- **Milestone 1B — Remaining Public Core Pages, Supporting Routes, Preserved Hubs & Public Cutover Readiness:**
  - Remaining public **Core Pages**: **Waldorf Education** (`/waldorf-education/`, `FR-5`), **Programs** (`/programs/`, `FR-6`), **Our Teachers** (`/our-teachers/`, `FR-7`), **Life at RISE** (`/rise-community/`, `FR-8`), **Admissions** (`/admissions-tuition/`, `FR-9`), and **Work With Us** (`/work-with-us/`, `FR-10`).
  - **Supporting Routes**: **News & Updates** (`/news/`, `FR-11`), **Privacy** (`/privacy/`, `FR-12`), preserved **Application Form** Jotform link (`FR-13`), **Campaign Landing Page** template (`FR-14`), **Legacy Route** redirects + 126-draft block (`FR-15`), and **Shared Screens** (`404`, confirmation, sending, retry).
  - Full Phase 1 **Parents Hub** (`/parents-hub/`, `FR-21`) and **Teachers Hub** (`/teachers-hub/`, `FR-22`) behind the shared **Hub Gate** password screen with editable Google Workspace links.
  - Accessibility (`FR-24`), mobile speed (`<= 2.5s` LCP, `FR-25`), and **Launch Readiness Gate** verification (`FR-28`)—allowing the public website to launch from seeded blueprints as soon as Milestone 1B passes sign-off.
- **Milestone 1C — Self-Service Locked-Layout Editing Area:**
  - Phase 1 **Editing Area** UI (`FR-23`) for non-technical editors to manage approved page slots, news, teacher bios, hub resources, job openings, and media records with version restore (sequenced in Milestone 1C so building admin UI never blocks Milestones 1A–1B).

### 11.2 Out of Scope for MVP (Deferred to Phases 2–4)

- **Phase 2 — Funnel Analytics Dashboard & CRM Pipeline:** Visual funnel dashboard (page views → enquiries → visits → applications → enrollments, plus active visitors and campaign ROI), Kanban CRM board (*new, contacted, qualified, visit, application, enrolled, future, closed*) with AI family profile analysis and hot/warm/cold ratings, Visits & Journey scheduling calendar (with notes, summary of what to send, follow-up scheduling, family decision-time journey report, and weekly summary report), and native newsletter/drip campaign engine. *(Note: Phase 1's Postgres `enquiries` and anonymous `funnel_events` tables are designed so Phase 2 attaches without data migration — see [addendum.md](file:///Users/alejandracastro/Desktop/RWS/_bmad-output/planning-artifacts/prds/prd-RWS-2026-10-28/addendum.md)).*
- **Phase 3 — Granular Redesigned Parent & Teacher Panels:** Upgrading from shared **Hub Gate** passwords to individual parent/teacher account sign-ins (if account tracking is approved by leadership) and expanded daily-task panels.
- **Phase 4 — Advanced Marketing & AI Agents:** Social calendar agent in **silent mode** (suggesting content and flagging abusive comments for human removal), WhatsApp enquiry-answering agent, and automated AI recommendations—gated on proving out Phase 2 and establishing recurring use and privacy basis.
- **Native Application, Enrollment & Registration Forms:** Replacing the external Jotform with native Postgres application forms remains deferred until the school explicitly chooses to migrate them.

---

## 12. Success Metrics

**Primary**
- **SM-1: Visitor-to-Visit Enquiry Conversion & Form Completion Rate** — Tracked via zero-PII `funnel_events` (`page_view` → `visit_cta_click` → `visit_form_start` → `visit_form_submit`), `>= 70%` of visitors who start the `/visit/` form successfully complete and save a **Visit Request** without validation or network drop-off. Validates `FR-2`, `FR-16`, `FR-17`, `FR-18`, `FR-26`.
- **SM-2: 100% Durable Visit Enquiry Capture & Admissions SLA Acknowledgement** — `100%` of submitted **Visit Requests** are durably written to Postgres before displaying confirmation (`0` lost enquiries due to SMTP timeouts), and `100%` of enquiries trigger an Admissions notification within `60 seconds` (with an admin health alert if any enquiry remains unacknowledged/unsent `> 1 hour`). Validates `FR-17`, `FR-18`.
- **SM-3: Mobile Core Web Vitals & Viewport Compliance** — Every public **Core Page** achieves **Largest Contentful Paint (LCP) `<= 2.5s`** and **Cumulative Layout Shift (CLS) `<= 0.1`** on Lighthouse Mobile (`Slow 4G / 4x CPU slowdown`), with `0` horizontal scroll or clipped-text defects at `360px`, `390px`, `768px`, and `1440px`. Validates `FR-1`, `FR-4` through `FR-10`, `FR-25`.
- **SM-4: 100% Hub Security, Cache Isolation & Bilingual Integrity** — `100%` of unauthenticated requests to `/parents-hub/` and `/teachers-hub/` are blocked by the **Hub Gate**, `0` private pages or legacy drafts (`126` drafts) appear in public search indexes or shared caches, `100%` of browser back-button tests after clicking **Lock hub** are blocked, and `0` live pages contain `"to be confirmed"` placeholder text. Validates `FR-3`, `FR-9`, `FR-15`, `FR-19` through `FR-23`, `FR-28`.

**Secondary**
- **SM-5: Disaster Recovery Readiness** — Rehearsed Postgres backup restore onto Protected Staging completes within the **4-hour RTO** target with **`<= 24 hours` RPO** prior to DNS cutover. Validates `FR-27`, `FR-28`.

**Counter-metrics (do not optimize)**
- **SM-C1: Raw Enquiry Volume via Aggressive Pop-ups or Unqualified Lead Traps** — Do *not* add modal pop-ups, countdown timers, or auto-booked tour slots to inflate form fills; every **Visit Request** must reflect an authentic family inquiry aligned with the calm Waldorf ethos. Counterbalances `SM-1`.
- **SM-C2: Editor Layout Freedom over Visual & Performance Integrity** — Do *not* expose freeform CSS/layout controls in the **Editing Area** to speed up ad-hoc design tweaks; layout lock (`FR-1`, `FR-23`) and `<= 2.5s` mobile LCP (`SM-3`) always take precedence. Counterbalances `FR-23`.

---

## 13. Open Questions

*Non-blocking stakeholder inputs from Build Brief Slide 10, tracked with explicit owners and revisit triggers:*

1. **Final School Name & Logo Files (Owner: Jesse, with David & Amanda — Revisit before Milestone 1B visual sign-off):** When will the final approved school name and SVG logo files be delivered to replace the parameterized brand placeholders (`FR-1`)?
2. **Launch Date & Exact First-Release Page Set (Owner: Jesse, School Leadership & Admissions — Revisit after Milestone 1A Prototype & content assessment):** What is the target DNS cutover date once the Prototype is reviewed, and will all eight public **Core Pages** launch together or will any page wait on final copy/tuition reconciliation?
3. **Named Spanish Translator & Reviewer (Owner: School Leadership — Revisit before Milestone 1B content entry):** Who is the designated **Translator** and reviewer for Spanish (`es`) copy sign-off?
4. **Visit Form Age-Range Field & Recipients (Owner: Admissions Owner — Revisit during Milestone 1A `/visit/` build):** Does Admissions want an optional *Child Age Range / Grade of Interest* field included on `/visit/`, and what are the exact recipient email address(es) and response-time target for **Visit Request** notifications?
5. **Enrollment & Registration Form Owners (Owner: School Leadership & Admissions — Revisit before Milestone 1B Admissions page sign-off):** Who owns the current Enrollment and Registration destinations alongside the preserved **Application Form** Jotform?
6. **Hub Resource Inventory, Student Content & Password Policy (Owner: Jesse & School Leadership — Revisit before Milestone 1B Hub migration):** What is the verified list of Google Workspace URLs and resource owners for `/parents-hub/` and `/teachers-hub/`, what rules govern student content/photos inside hubs, and is individual account tracking required in Phase 3?
7. **Post-Launch Site Maintenance & Coolify Account Ownership (Owner: Alejandra, Jesse & School Leadership — Revisit before Milestone 1B Launch Readiness):** Who holds the billing/admin credentials for Coolify and DNS long-term, and who is the designated post-launch site maintainer?
8. **Phase 2 Tracking Wish List (Owner: School Leadership & Admissions — Revisit prior to Phase 2 kickoff):** Which specific KPIs and summary views does leadership want prioritized in the Phase 2 dashboard, CRM Kanban, and weekly report?

---

## 14. Assumptions Index

*Every `[ASSUMPTION]` in this PRD surfaced with its rationale and revisit condition:*

1. **A1 — §2.3 (UJ-4), §4.6 (FR-23) & §11.1 — Public Website First Sequencing:** Because Alejandra prioritized building the **public website first**, Phase 1 sequences the public **Core Pages**, bilingual routing, Postgres **Visit Request** capture, and **Hub Gate** preservation in Milestones 1A–1B first (capable of launching from seeded blueprints), with the **Editing Area** UI sequenced in Milestone 1C so admin tooling never delays the public site build.
2. **A2 — §4.1 (FR-1) & §5 — Dusty Rose (`#BD9490`) Usage:** While Dusty Rose is under final design review by Jesse, it is scoped strictly to decorative accents/borders (never small text backgrounds) so WCAG AA contrast targets are guaranteed.
3. **A3 — §4.1 (FR-3) — Bilingual URL Prefix Convention:** English pages resolve at root paths (`/`, `/visit/`, `/programs/`) and Spanish pages resolve under `/es/` (`/es/`, `/es/visit/`, `/es/programs/`) with `hreflang` links pairing each route and `#section` hash preservation on language switch.
4. **A4 — §4.3 (FR-13) — Internal `/apply/` Redirect Wrapper for Jotform:** Outbound links to the external **Application Form** Jotform route through an internal `/apply/` redirect endpoint (logging an anonymous `apply_outbound_click` event) so future migration to native Postgres application forms requires zero template changes.
5. **A5 — §4.4 (FR-17, FR-18) — Frictionless Spam Protection & Async Notification Retry:** `/visit/` uses invisible server-side spam defenses (honeypot + minimum 2-second form-render timestamp check + IP rate limiting) rather than visual puzzle CAPTCHAs, and queues Admissions email notifications asynchronously after the Postgres commit (with a `> 1 hour` unsent alert banner) so temporary SMTP issues never fail a parent's **Visit Request**.
6. **A6 — §4.3 (FR-14) & §6 — Campaign Landing Page Template in Milestone 1B:** The static `/c/{slug}/` **Campaign Landing Page** route template (`noindex` + UTM capture) is delivered alongside the public routes in Phase 1 Milestone 1B so early admissions campaigns can run immediately at launch, while the full campaign dashboard and drip engine remain in Phase 2.
