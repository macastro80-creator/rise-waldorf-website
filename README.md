# RISE Waldorf School Website (`crwaldorf.org`)

Bilingual (`EN` / `ES`) public website and operations ecosystem for **RISE Waldorf School** in Santa Elena de General Viejo, Pérez Zeledón, Costa Rica.

The public site is structured as a **5-Chapter Interactive Digital Book** paired with a standalone **FAQ** page and a unified **Campus Visit & Admissions** flow. The repository itself—code, documentation, filenames, and commit messages—is maintained in **English**, while the public website maintains 1:1 bilingual parity between **English (`/`)** and **Spanish (`/es/`)**.

> [!TIP]
> **Visual overview & AI editor guide:** See [START-HERE.md](START-HERE.md) for diagrams of the whole system, the color palette, a "Where do I edit X?" lookup table, and a ready-to-copy prompt for team members making updates with **Claude** or **ChatGPT**.

---

## Quick Start

**Requirements:** Node.js `>= 20.0.0` (zero external npm dependencies required for local development and tests).

```bash
# Start the local development server
npm run dev

# Validate bilingual routes, locale tags, placeholders, and Digital Book invariants
npm run validate

# Run the automated test suite
npm test
```

When the dev server is running, you can inspect the public site at `http://localhost:3000/` (English) and `http://localhost:3000/es/` (Spanish), plus the living design specimen at `http://localhost:3000/_specimen/` (automatically falls back to port `4321` if `3000` is in use).

---

## Repository Structure

| Path | Purpose |
| --- | --- |
| `src/site/` | Static-first HTML5, CSS3, and progressive-enhancement JS for English (`/`) and Spanish (`/es/`), including design tokens, styles, assets, and templates. |
| `src/config/` | Canonical route mapping (`routes.json`) and site parameters (`site-config.json`). |
| `src/domain/` | Domain modules such as the public snapshot/template hydrator (`hydrator.js`). |
| `src/server/` | HTTP route handlers for the bilingual public site and snapshot cache. |
| `src/db/migrations/` | SQL schema migrations (`001_initial_spine.sql`, `002_five_chapter_and_admin_hub_spine.sql`). |
| `seeds/` | Bilingual (`en` / `es`) seed data for teachers, FAQs, school calendar, and tuition schedules. |
| `scripts/` | Local dev server (`dev-server.js`), blueprint/guardrail validator (`validate-blueprints.js`), preflight verifier (`preflight-verify.js`), and data exporter (`export-data.js`). |
| `tests/` | Automated Node.js test suite verifying design tokens, migrations, routing, hydration, and Digital Book invariants. |
| `docs/` | Consolidated English documentation (product overview, architecture spine, and design system). |
| `START-HERE.md` | Visual project map, design system cheat sheet, file lookup table, and starter prompt for editors using Claude or ChatGPT. |
| `AGENTS.md` | Mandatory repository instructions and architectural guardrails. |
| `SOP-NEW-STUDENTS-DIGITAL.md` | Living English Standard Operating Procedure for student inquiries, campus visits, and Two-Day Trials. |

---

## Architecture & Design Guardrails

- **Warm Literary Organicism Design System:** Tokens live in `src/site/styles/tokens.css`, `base.css`, and `components.css` (`Warm Paper #F4EFE4`, `Forest #405747`, `Sage #849477`, `Ochre #C89B58`, `Terracotta #B76F58`, decorative-only `Dusty Rose #BD9490`; typography `Cormorant Garamond`, `Inter >= 18px`, and `Caveat` marginalia).
- **Zero-Button Hero:** `.rws-scenic-hero` on the Cover (`/`) and Chapters 1–5 contains `0` outbound `<a>` or `<button>` elements.
- **Standalone FAQ:** `.rws-faq-accordion` and `FAQPage` JSON-LD live exclusively on `/faq/` and `/es/faq/`.
- **Sequential Chapter Footer:** Cover and Chapters 1–5 close with `.rws-chapter-footer-nav` advancing through the book to `/visit/` and `/faq/`.
- **Bilingual Parity:** Every public page has a 1:1 English (`/`) and Spanish (`/es/`) counterpart with strict `<html lang="en|es">` matching and zero mixed-language chrome.
- **Validation Gate:** Always keep `npm run validate` and `npm test` passing when modifying templates, routes, or config.

---

## Documentation

- [START-HERE.md](START-HERE.md) — Visual project guide with system diagrams, palette cheat sheet, and Claude/ChatGPT editing prompt.
- [docs/product-overview.md](docs/product-overview.md) — Vision, audiences, 5-chapter digital book map, Admin Hub v1 scope, and v2 roadmap.
- [docs/architecture.md](docs/architecture.md) — Architecture invariants, data model, routing, security boundaries, and deployment topology.
- [docs/design-system.md](docs/design-system.md) — Visual tokens, typography scale, accessibility floor, and component specifications.
- [SOP-NEW-STUDENTS-DIGITAL.md](SOP-NEW-STUDENTS-DIGITAL.md) — Living operational SOP for incoming student applications, campus visits, and Two-Day Trials.
- [AGENTS.md](AGENTS.md) — Repository rules and guardrails for automated contributors.
