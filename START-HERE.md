# RISE Waldorf School (`crwaldorf.org`) — Visual Project Guide

Welcome! This guide gives anyone—school leadership, developers, and editors using **Claude** or **ChatGPT**—a fast, visual overview of what is already built in this repository, how the pieces connect, and exactly where to make changes safely.

> [!TIP]
> **New here?** Start with the diagrams in Sections 1–4 to see the full picture in two minutes. If you plan to edit the website using **Claude** or **ChatGPT**, jump straight to **Section 8** for a ready-to-copy starter prompt and the 5 guardrails that protect the site.

---

## 1. At-a-Glance Status Dashboard

Everything below is built in pure, **zero-dependency Node.js (`>= 20`)**, static-first HTML5/CSS3/vanilla JavaScript, and verified by automated checks on every Pull Request.

| Area | What Is Included | Status |
| :--- | :--- | :--- |
| **Public Bilingual Website (`EN` / `ES`)** | 5-Chapter Interactive Digital Book, standalone `/faq/`, `/news/`, `/work-with-us/`, `/privacy/`, `/404/`, and 1:1 parity across `15` canonical route pairs (`42` HTML templates) | **Built & verified** |
| **Admissions & Community Lot Engine** | Multi-child `/visit/` intake with exact birth-date calculation, native `/application/` Two-Day Trial form, `< 60s` real-estate lead dispatch to `sales@risecostarica.com`, and `14`-slot bilingual letter sequence (`0` Welcome, `1..12` monthly Jan–Dec, `99` post-visit) | **Built & verified** |
| **Admin Hub v1 (`/admin-hub/`)** | `6` modular workspace sections, `4` seeded team roles (Amanda, Jaky, Anastasia, Justin), post-2:00 p.m. CR 1-click alerts with 60s Undo window, Pre-Trial & Day-of Visit checklists, Thursday Faculty Agenda digest, tokenized `/visit/feedback/` and `/trial/observation/` forms | **Built & verified** |
| **Parents & Teachers Hubs v2** | Role-isolated auth gates, `noindex, nofollow` & `private, no-store` security headers, bilingual login and portal shells (`/parents-hub/`, `/teachers-hub/`) hidden from main editorial flow while v2 resources expand | **Foundation built** (v2 content planned) |
| **Local Dev & Quality Gates** | Zero-dependency server (`npm run dev`), local JSON mirror (`src/db/local-store.json`), PostgreSQL 18 SQL migrations (`001` & `002`), blueprint validator (`npm run validate`), `27` automated tests (`npm test`), `10`-point pre-flight check, GitHub Actions CI | **Built & verified** |
| **Live Production Cutover** | Connecting live PostgreSQL 18, live SMTP credentials, environment secrets, and production hosting on `crwaldorf.org` | **Pending deployment** |

---

## 2. Big-Picture System Map

Everything lives together in one repository so public pages, forms, database schemas, and `/admin-hub/` stay in sync under a single domain (`crwaldorf.org`).

```mermaid
flowchart TD
  subgraph L1["1. Public Bilingual Website (src/site)"]
    EN["English Pages (/) - Cover, Ch 1-5, /faq/, /visit/, /application/"]
    ES["Spanish Pages (/es/) - 1:1 Mirror of Every Public Route"]
    Styles["Design System CSS (tokens.css, base.css, components.css)"]
  end

  subgraph L2["2. Server & Domain Logic (src/server + src/domain)"]
    Router["HTTP Server & Snapshot Cache (scripts/dev-server.js + public.js)"]
    Hydrator["Template Hydrator (Teachers, Public Calendar, Tuition)"]
    Auth["Role-Isolated Hub Auth (role-auth.js + noindex headers)"]
    Engines["Domain Engines (Age/Grade, Lot Router, Alerts, Letters, Trial SOP)"]
  end

  subgraph L3["3. Proactive Automations & Operations"]
    Lots["Real-Estate Handoff (<60s to sales@risecostarica.com)"]
    Alerts["Post-2:00 p.m. CR 1-Click Alerts (60s Undo Window)"]
    Letters["14-Slot Bilingual Letters (Welcome, Monthly 1-12, Post-Visit)"]
  end

  subgraph L4["4. Protected Hubs & Staff Workspaces"]
    Admin["/admin-hub/ (v1 - 6 Sections, 4 Team Roles)"]
    Parents["/parents-hub/ (v2 Foundation - Isolated Role)"]
    Teachers["/teachers-hub/ (v2 Foundation - Isolated Role)"]
  end

  subgraph L5["5. Data & Seed Layer (src/db + seeds)"]
    Store[("local-store.json (Local Dev Mirror)")]
    SQL[("PostgreSQL 18 Migrations (001 & 002)")]
    Seeds["Bilingual Seeds (seeds/*.json)"]
  end

  Styles --> EN
  Styles --> ES
  EN --> Router
  ES --> Router
  Router --> Hydrator
  Router --> Auth
  Router --> Engines
  Hydrator --> Store
  Seeds --> Store
  Store -.-> SQL
  Engines --> Lots
  Engines --> Alerts
  Engines --> Letters
  Auth --> Admin
  Auth --> Parents
  Auth --> Teachers
  Admin -->|"Invalidates cache on save"| Router
  Admin --> Store

  style L1 fill:#F4EFE4,stroke:#405747,stroke-width:2px,color:#233026
  style L2 fill:#EAE1D0,stroke:#849477,stroke-width:2px,color:#233026
  style L3 fill:#ECE2CE,stroke:#C89B58,stroke-width:2px,color:#233026
  style L4 fill:#E7E6DB,stroke:#405747,stroke-width:2px,color:#233026
  style L5 fill:#EBDDD1,stroke:#B76F58,stroke-width:2px,color:#233026
  style Admin fill:#405747,stroke:#2C3D31,color:#FAF7F0
  style Lots fill:#B76F58,stroke:#9E3B2B,color:#FAF7F0
```

---

## 3. Public Website Map — The 5-Chapter Digital Book

The public site reads like an editorial book in both English (`/`) and Spanish (`/es/`). Visitors can jump freely using the top navigation bar, or follow the sequential chapter footer from Cover all the way to `/visit/`.

```mermaid
flowchart LR
  C0["Cover (/) - Childhood, Fully Lived"] --> C1["Ch 1: Our Approach (/waldorf-education/)"]
  C1 --> C2["Ch 2: A Day at RISE (/programs/)"]
  C2 --> C3["Ch 3: Our Teachers (/our-teachers/)"]
  C3 --> C4["Ch 4: Community & Living (/rise-community/)"]
  C4 --> C5["Ch 5: Admissions & Tuition (/admissions-tuition/)"]
  C5 --> V["Schedule Visit (/visit/)"]
  V --> APP["Two-Day Trial (/application/)"]
  C5 -.-> FAQ["Standalone FAQ (/faq/)"]

  style C0 fill:#F4EFE4,stroke:#405747,stroke-width:2px,color:#233026
  style C1 fill:#F4EFE4,stroke:#849477,stroke-width:2px,color:#233026
  style C2 fill:#F4EFE4,stroke:#849477,stroke-width:2px,color:#233026
  style C3 fill:#F4EFE4,stroke:#849477,stroke-width:2px,color:#233026
  style C4 fill:#F4EFE4,stroke:#849477,stroke-width:2px,color:#233026
  style C5 fill:#ECE2CE,stroke:#C89B58,stroke-width:2px,color:#233026
  style V fill:#405747,stroke:#2C3D31,color:#FAF7F0
  style APP fill:#B76F58,stroke:#9E3B2B,color:#FAF7F0
  style FAQ fill:#E3E5DB,stroke:#405747,stroke-width:1px,color:#233026
```

### Page-to-File Lookup Table

| Page | English Route & File | Spanish Route & File | Data Source |
| :--- | :--- | :--- | :--- |
| **Cover (Home)** | `/` — `src/site/index.html` | `/es/` — `src/site/es/index.html` | Static HTML |
| **Ch 1: Our Approach** | `/waldorf-education/` — `src/site/waldorf-education/index.html` | `/es/waldorf-education/` — `src/site/es/waldorf-education/index.html` | Static HTML |
| **Ch 2: A Day at RISE** | `/programs/` — `src/site/programs/index.html` | `/es/programs/` — `src/site/es/programs/index.html` | Static HTML |
| **Ch 3: Our Teachers** | `/our-teachers/` — `src/site/our-teachers/index.html` | `/es/our-teachers/` — `src/site/es/our-teachers/index.html` | **Hydrated** from `seeds/teachers.json` & `/admin-hub/` |
| **Ch 4: Community & Living** | `/rise-community/` — `src/site/rise-community/index.html` | `/es/rise-community/` — `src/site/es/rise-community/index.html` | **Hydrated** public calendar (`seeds/calendar.json` & `/admin-hub/`, excluding internal events) |
| **Ch 5: Admissions & Tuition** | `/admissions-tuition/` — `src/site/admissions-tuition/index.html` | `/es/admissions-tuition/` — `src/site/es/admissions-tuition/index.html` | **Hydrated** tuition & trial fees (`seeds/tuition.json` & `/admin-hub/`) |
| **Standalone FAQ** | `/faq/` — `src/site/faq/index.html` | `/es/faq/` — `src/site/es/faq/index.html` | Static HTML + `FAQPage` JSON-LD (`seeds/director-copy-and-faqs.json`) |
| **Schedule Visit** | `/visit/` — `src/site/visit/index.html` | `/es/visit/` — `src/site/es/visit/index.html` | **Hydrated** public calendar + live `/api/visit` intake |
| **Two-Day Trial Application** | `/application/` — `src/site/application/index.html` | `/es/application/` — `src/site/es/application/index.html` | Native bilingual trial intake form |
| **Visit Feedback (Token)** | `/visit/feedback/` — `src/site/visit/feedback/index.html` | `/es/visit/feedback/` — `src/site/es/visit/feedback/index.html` | Tokenized post-visit reflection form |
| **Trial Observation (Token)** | `/trial/observation/` — `src/site/trial/observation/index.html` | `/es/trial/observation/` — `src/site/es/trial/observation/index.html` | Tokenized teacher observation form |
| **News, Careers, Privacy, 404** | `/news/`, `/work-with-us/`, `/privacy/`, `/404/` | `/es/news/`, `/es/work-with-us/`, `/es/privacy/`, `/es/404/` | Static HTML under `src/site/<page>/` & `src/site/es/<page>/` |

---

## 4. Admissions & Community Lot Flow

Every prospective family moves cleanly from initial curiosity to either school enrollment, future-grade waitlist, or real-estate follow-up—without staff needing to chase spreadsheets.

```mermaid
flowchart LR
  V["/visit/ Multi-Child Form"] --> CALC["Age/Grade Calc & Waitlist Check"]
  CALC --> LTR["Welcome + 12 Monthly Letters"]
  CALC -->|"If lot-interested"| LOT["<60s Email to sales@risecostarica.com"]
  CALC --> ALERT["Post-2:00 p.m. CR 1-Click Visit Alert"]
  ALERT -->|"Yes, visited"| FB["Post-Visit Email + /visit/feedback/"]
  FB --> APP["/application/ Two-Day Trial"]
  APP --> PREP["Pre-Trial Checklist (Calendly, Invoice/Paid Toggles, Kitchen Allergies, Calendar Clash)"]
  PREP --> OBS["/trial/observation/ (Teacher Form)"]
  OBS --> OUT["4-Option Post-Trial Outcome Alert"]
  OUT -->|"Enrolls"| ENR["Enrolled in Grade & Family Record"]

  style V fill:#405747,stroke:#2C3D31,color:#FAF7F0
  style LOT fill:#B76F58,stroke:#9E3B2B,color:#FAF7F0
  style ALERT fill:#ECE2CE,stroke:#C89B58,stroke-width:2px,color:#233026
  style OUT fill:#ECE2CE,stroke:#C89B58,stroke-width:2px,color:#233026
  style ENR fill:#E7E6DB,stroke:#405747,stroke-width:2px,color:#233026
```

> [!NOTE]
> Automated 1-click admissions alerts are scheduled **after 2:00 p.m. (`14:15` default) `America/Costa_Rica` (UTC-6, no DST)** so teachers stay focused with children during class hours (`8:00 a.m. – 2:00 p.m.`). Alert emails include a **60-second Undo window**.

---

## 5. Inside `/admin-hub/` (6 Sections & Team Roles)

The school operations hub (`/admin-hub/`) is designed as a calm, left-sidebar workspace for educators rather than a corporate CRM.

### The 6 Modular Sections

| Section | What Staff Can Do |
| :--- | :--- |
| **1. Prospective Families & CRM** | Track pipeline stages (`New` to `Enrolled` / `Waitlisted Future Grade` / `Discarded`), filter children by exact birth-date range in `< 50ms`, manage Pre-Trial & 9-step Day-of Visit checklists, and trigger manual invoice/payment toggles |
| **2. Enrolled & Dynamic Grade Builder** | Set the annual Age Cutoff Date, open/combine/split grades, assign students and teachers, and prepare Parent Hub accounts |
| **3. Teachers** | Edit bilingual teacher bios and reorder/deactivate cards on `/our-teachers/` while keeping `/teachers-hub/` access in sync |
| **4. Follow-Up Letters & Broadcasts** | Edit the `14` core bilingual email slots (`0` Welcome, `1..12` monthly Jan–Dec, `99` post-visit), trial/SOP templates, Thursday Faculty Agenda digest, feedback inbox, and future-grade broadcast segments |
| **5. School Calendar** | Create bilingual periods/events marked `Public` or `Internal Only`, plus `holiday_break` / `field_trip` conflict checks for trials |
| **6. Tuition & Trial Costs** | Update Annual, Semester, Materials, and Trial fees per grade—synced live to Chapter 5 (`/admissions-tuition/`) |

### Seeded Staff Roles

| Team Member | Role / Responsibility in v1 |
| :--- | :--- |
| **Amanda Easton** | Director — leadership oversight, Calendly interviews, admissions decisions, and school communications |
| **Jakelin "Jaky" Jiron Arias** | Admissions Coordinator — family visits, scheduling, checklists, and follow-up |
| **Anastasia** | Finance & Operations — manual invoice toggle during Pre-Trial workflow |
| **Justin** | Finance & Operations — manual payment confirmation toggle during Pre-Trial workflow |

---

## 6. Visual Design System Cheat Sheet ("Warm Literary Organicism")

The design language lives in `src/site/styles/tokens.css`, `base.css`, and `components.css`. When running the local server (`npm run dev`), open **`http://localhost:3000/_specimen/`** to inspect live buttons, cards, typography, and colors in one place.

### Brand Color Palette

```mermaid
flowchart LR
  P1["Warm Paper #F4EFE4 (Page Background)"]
  P2["Forest #405747 (Primary Headings & CTAs)"]
  P3["Sage #849477 (Secondary Accents)"]
  P4["Ochre #C89B58 (Warm Highlights)"]
  P5["Terracotta #B76F58 (Trial / Action Accents)"]
  P6["Muted Blue #A7C0BE (Soft Tints)"]
  P7["Dusty Rose #BD9490 (Decorative Only - No Text)"]

  style P1 fill:#F4EFE4,stroke:#D5CFC1,color:#233026
  style P2 fill:#405747,stroke:#2C3D31,color:#FAF7F0
  style P3 fill:#849477,stroke:#405747,color:#FAF7F0
  style P4 fill:#C89B58,stroke:#8A6832,color:#233026
  style P5 fill:#B76F58,stroke:#8B4D3A,color:#FAF7F0
  style P6 fill:#A7C0BE,stroke:#5F7A78,color:#233026
  style P7 fill:#BD9490,stroke:#8A6763,color:#233026
```

### Typography Scale

| Role | Font Family | Usage Rule |
| :--- | :--- | :--- |
| **Display & Headings** | `Cormorant Garamond` | Editorial serif titles, chapter headings, poetic subtitles |
| **Body & UI** | `Inter` | Clean sans-serif body text — **minimum `18px`** (`1.125rem`) for comfortable readability |
| **Marginalia** | `Caveat` | Short handwritten-style notes only (never paragraphs or buttons) |

---

## 7. "Where Do I Edit X?" Quick Lookup Table

| If You Want to Change... | Go To |
| :--- | :--- |
| **Homepage or chapter text / layout (EN)** | `src/site/index.html` or `src/site/<chapter>/index.html` |
| **Homepage or chapter text / layout (ES)** | `src/site/es/index.html` or `src/site/es/<chapter>/index.html` |
| **Images and photos** | `src/site/assets/images/` (keep filenames clean and update both EN & ES HTML if renamed) |
| **Colors, fonts, spacing, button styles** | `src/site/styles/tokens.css`, `base.css`, `components.css` |
| **Routes, labels, or legacy redirects** | `src/config/routes.json` |
| **School phone, email, hours, Calendly or map URLs** | `src/config/site-config.json` *(confirm approved facts before changing)* |
| **Default teacher bios, FAQs, calendar, tuition, letters** | `seeds/*.json` *(in live ops, edit via `/admin-hub/`)* |
| **Admissions backend rules & automated workflows** | `src/domain/*.js` and `src/server/routes/*.js` |
| **Staff Admissions Handbook (English)** | `SOP-NEW-STUDENTS-DIGITAL.md` |
| **Automated guardrails & tests** | `scripts/validate-blueprints.js`, `scripts/preflight-verify.js`, `tests/*.test.js` |

---

## 8. Working with Claude or ChatGPT (Guide for Anastassia & Editors)

This repository is intentionally easy for AI assistants like **Claude** or **ChatGPT** to work with: it has **zero external npm packages**, plain HTML/CSS/JS files, an instruction file (`AGENTS.md`), and automatic checks that catch mistakes before anything goes live.

### Ready-to-Copy Starter Prompt

Paste this prompt at the start of a **Claude** or **ChatGPT** session whenever you want to request edits:

```text
You are helping edit the RISE Waldorf School website (crwaldorf.org).
Before editing any file, read AGENTS.md and START-HERE.md so you follow all project rules.

Please make the following change:
[DESCRIBE YOUR CHANGE CLEARLY HERE]

Rules you must follow:
1. Keep 1:1 English (/) and Spanish (/es/) parity — update both versions together with no mixed-language UI labels.
2. Preserve the "Warm Literary Organicism" design tokens in src/site/styles/tokens.css, base.css, and components.css (Warm Paper #F4EFE4, Forest #405747, Sage #849477, Ochre #C89B58, Terracotta #B76F58; Dusty Rose #BD9490 decorative-only; Cormorant Garamond, Inter >= 18px, Caveat short notes only).
3. Respect the Digital Book rules: zero buttons/links inside .rws-scenic-hero on Cover and Chapters 1-5, and keep .rws-faq-accordion + FAQPage JSON-LD only on /faq/ and /es/faq/.
4. Do not install npm packages or change approved school facts/tuition/links in seeds/ or src/config/site-config.json unless I explicitly ask.
5. If you change any admissions, visit, trial, email, alert, checklist, or /admin-hub/ workflow, update SOP-NEW-STUDENTS-DIGITAL.md and append a dated row to its Automated Change Log.
6. After editing, run: npm run validate && npm test && node scripts/preflight-verify.js
7. Work on a new branch (never push directly to main) and open a Pull Request.
```

### The 5 Golden Guardrails (Checked Automatically by CI)

1. **1:1 Bilingual Parity (`EN` & `ES`):** Every route in `src/config/routes.json` must exist in both `src/site/` and `src/site/es/` with matching `<html lang="en">` or `<html lang="es">`.
2. **Zero-Button Hero:** Scenic heroes (`.rws-scenic-hero`) on Cover and Chapters 1–5 contain storytelling text and imagery only—no buttons or outbound links.
3. **Standalone FAQ:** `.rws-faq-accordion` and `FAQPage` JSON-LD live exclusively on `/faq/` and `/es/faq/`.
4. **Zero Placeholder Text:** The validator rejects unfinished placeholder markers in HTML, config, and seed files.
5. **Never Push Directly to `main`:** Always create a branch (`feat/...`, `fix/...`, or `chore/...`) and merge through a Pull Request after the GitHub Actions `verify` check turns green.

> [!WARNING]
> This repository is **public**. Never commit `.env` files, database passwords, SMTP credentials, API keys, or real private family data into Git.

### Preview & Verify Locally (3 Commands)

Requires **Node.js `>= 20.0.0`** (no `npm install` needed):

```bash
# 1. Start the local website at http://localhost:3000/ (ES at /es/, specimen at /_specimen/)
npm run dev

# 2. Check all bilingual routes, HTML rules, and placeholder guardrails
npm run validate

# 3. Run all automated tests and the 10-point pre-flight check
npm test && node scripts/preflight-verify.js
```

---

## 9. Deep-Dive Documentation Index

| Document | Best For |
| :--- | :--- |
| [README.md](README.md) | Quick start commands and repository folder overview |
| [AGENTS.md](AGENTS.md) | Mandatory rules and guardrails for AI coding agents |
| [docs/product-overview.md](docs/product-overview.md) | School vision, audiences, chapter summaries, and v1/v2 roadmap |
| [docs/architecture.md](docs/architecture.md) | Full technical architecture spine, invariants, and data model |
| [docs/design-system.md](docs/design-system.md) | Detailed tokens, typography, accessibility, and component specs |
| [SOP-NEW-STUDENTS-DIGITAL.md](SOP-NEW-STUDENTS-DIGITAL.md) | Living English staff SOP for inquiries, visits, and Two-Day Trials |
