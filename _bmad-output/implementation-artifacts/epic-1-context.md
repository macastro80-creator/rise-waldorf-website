# Epic 1 Context: The 5-Chapter Interactive Digital Book & Standalone FAQ (crwaldorf.org Public Storytelling Experience)

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Transform `crwaldorf.org` into a bilingual (`EN` at `/` and `ES` at `/es/`) 5-Chapter Interactive Digital Book plus a standalone `/faq/` page grounded in the Warm Literary Organicism design system. Prospective relocating families evaluating the 15 residential lots in the RISE community and local Pérez Zeledón families read an unhurried, sequential narrative—from Cover through Waldorf pedagogy, the real `8:00 a.m. – 2:00 p.m.` daily rhythm, teacher stories, community festivals and lots, and transparent dual-path admissions (exploratory visit via `/visit/` and formal Two-Day Trial via `/application/` + Amanda's Calendly)—before taking the next step.

## Stories

- Story 1.1: Digital Book Design System, Bilingual Routing, Zero-Button Hero & Portada (`/`, `/es/`)
- Story 1.2: Chapters 1 & 2 — Our Approach (`/waldorf-education/`) & A Day at RISE (`/programs/`)
- Story 1.3: Chapters 3 & 4 — Dynamic Teacher Stories (`/our-teachers/`), Community, 15 Lots & Public Calendar (`/rise-community/`)
- Story 1.4: Chapter 5 (`/admissions-tuition/`), Standalone `/faq/` & Automated Digital Book Blueprint Guardrails

## Requirements & Constraints

- **Warm Literary Organicism palette & typography:** Light-mode paper canvas (`#F4EFE4`), elevated cards (`#FAF7F0`), deep paper placeholders (`#EAE1D0`), subtle borders (`#D5CFC1`), Forest primary actions (`#405747`, dark `#2C3D31`, hover `#334739`), Ink prose (`#233026`, muted `#4A5B4F`), Sage (`#849477` / `#E7E6DB`), Ochre (`#C89B58` / `#ECE2CE`), Terracotta (`#B76F58` / `#EBDDD1`), Muted Blue (`#A7C0BE` / `#E3E5DB`), Dusty Rose (`#BD9490` / `#E9DFD6`, restricted strictly to non-text decorative borders and closing banners), Error (`#9E3B2B` / `#FDF3F1`), and Success (`#2F5239` / `#F0F6F1`). Headings use *Cormorant Garamond*, body copy uses *Inter* (`>= 18px` default, `1.65` line height), and *Caveat* (`22px`) is reserved solely for short handwritten marginalia.
- **Zero-Button Hero invariant:** `.rws-scenic-hero` on Cover (`/`, `/es/`) and Chapters 1–5 contains strictly `0` `<a>` or `<button>` elements exiting to other routes so visitors read before converting.
- **Sequential Chapter Footer + Free Top Navigation:** A sticky global header lets visitors jump freely to Chapters 1–5, `/faq/`, or `/visit/`, while Cover and each of the 5 chapters end with `.rws-chapter-footer-nav` advancing sequentially (`/` → `/waldorf-education/` → `/programs/` → `/our-teachers/` → `/rise-community/` → `/admissions-tuition/` → `/visit/`) plus secondary links to `/visit/` and `/faq/`.
- **Standalone FAQ invariant:** All FAQ accordions (`.rws-faq-accordion`) and `FAQPage` JSON-LD reside exclusively on `/faq/` and `/es/faq/`, never embedded inside Cover or Chapters 1–5.
- **Complete bilingual parity:** Every public page exists at root (`/`) for English and `/es/` for Spanish with `<html lang="en|es">`, valid bidirectional `hreflang="en|es|x-default"` links, 1-click paired route switching, and zero mixed-language chrome.
- **Scope boundary:** Public headers, navigation, and footers contain zero links or references to a Parents Hub or Teachers Hub (only `/admin-hub/` — with accounts for Amanda, Jaky, Anastasia, and Justin — is in v1 scope). Chapter 5 (`/admissions-tuition/`) presents both viable entry paths: exploratory campus visits/lots (`/visit/`) and the 4-step Two-Day Trial path (`/application/` → 45-min interview with Director Amanda via `https://calendly.com/director-crwaldorf/45min` → Two-Day Trial with snack & lunch provided → Enrollment; final enrollment paperwork marked pending in v1).
- **Living English SOP rule (`AGENTS.md`):** Whenever any story touching admissions, `/visit/`, `/application/`, `/visit/feedback/`, `/trial/observation/`, automated emails/alerts, calendar `field_trip` checks, or `/admin-hub/` workflows is completed, update [SOP-NEW-STUDENTS-DIGITAL.md](../../SOP-NEW-STUDENTS-DIGITAL.md) and its Automated Change Log in the same task.
- **Performance, accessibility & quality floor:** Pre-baked public HTML responses deliver in `< 50ms` and mobile `LCP <= 2.5s`; layouts maintain `0px` involuntary horizontal scroll at `360px`, `390px`, `768px`, and `1440px` and at `200%` zoom; interactive controls enforce `>= 48x48px` touch targets and `3px` `:focus-visible` outlines; status indicators pair color with an explicit icon and text label; zero third-party tracking cookies; zero forbidden placeholders (`"to be confirmed"`, `"por confirmar"`, `"lorem ipsum"`).

## Technical Decisions

- **Brownfield locked-template contract:** Evolve the existing standalone HTML5 templates under `src/site/`, shared stylesheets (`src/site/styles/tokens.css`, `base.css`, `components.css`), and progressive-enhancement scripts (`src/site/scripts/main.js`, `forms.js`) rather than adopting a client SPA framework.
- **Canonical routing & `< 50ms` SnapshotCache:** Define `(page_key, locale)` pairs and sequential chapter ordering in `src/config/routes.json`. Implement `src/server/routes/public.js` (mounted by `scripts/dev-server.js`) with an in-memory `SnapshotCache` that pre-bakes public HTML, verifies locale/hreflang parity, and supports instant cache invalidation on admin mutations.
- **Dynamic slot hydration:** Chapters 3 (`teacher_profiles`), 4 (`public_calendar_events`), and 5 (`tuition_schedules`) hydrate via `src/domain/hydrator.js` using `data-slot`, `data-slot-list`, and inline `<template data-slot-item>` cloning while stripping any editor-supplied `style="..."` or `<script>` tags.
- **Dual-adapter persistence:** Evolve `001_initial_spine.sql` idempotently via `002_five_chapter_and_admin_hub_spine.sql` with PostgreSQL `CHECK (translations_jsonb ? 'en' AND translations_jsonb ? 'es')` constraints, mirrored in `src/db/local-store.json` and bilingual `seeds/*.json` for zero-dependency local dev and testing.
- **Automated blueprint guardrails:** Enforce the Zero-Button Hero, Standalone FAQ, Sequential Chapter Footer, bilingual route parity, and zero-placeholder invariants via `scripts/validate-blueprints.js` and automated tests under `tests/`.

## UX & Interaction Patterns

- **Global Book Header & Language Switcher:** Sticky `#F4EFE4` blurred header with RISE logo/wordmark, direct links to Chapters 1–5, `/faq/`, `/visit/`, and a pill-shaped (`999px`, `>= 48x48px`) `EN` ↔ `ES` toggle preserving URL hashes.
- **Cover interactive elements:** Three *Head, Heart, Hands* cards expand smoothly on click/tap or keyboard `Enter`/`Space`; the 6-moment photo mosaic lazy-loads below the fold with `#EAE1D0` aspect-ratio placeholders.
- **Public School Calendar coding:** Non-color-only coding—active class weeks (`#E7E6DB` Sage tint + leaf icon), community festivals (`#ECE2CE` Ochre tint + star icon), and vacation closures unavailable for visits (`#EBDDD1` Terracotta tint + pause icon).
- **Responsive Tuition Card-Table:** Comparative Forest-header table on `>= 768px` that collapses into stacked per-grade key-value cards on `< 768px` (`360px`/`390px`) with an Ochre-tinted Trial fee callout banner and zero horizontal clipping.
- **Rejected anti-patterns:** Zero hero CTAs or outbound links, zero embedded chapter FAQs, zero pop-up modals, chat widgets, countdown timers, or online payment/checkout flows.

## Cross-Story Dependencies

- Story 1.1 establishes the shared design tokens, header/hero/footer-nav CSS components, `src/config/routes.json`, and `src/server/routes/public.js` (`SnapshotCache`) depended on by Stories 1.2–1.4 and Epic 2.
- Story 1.3 adds `002_five_chapter_and_admin_hub_spine.sql`, `src/domain/hydrator.js`, and bilingual teacher/calendar seeds that Epic 4 (`/admin-hub/` Sections 3 and 5) later edits and invalidates.
- Story 1.4 seeds `tuition_schedules` (later edited by Epic 4 Section 6), aligns Chapter 5 with both entry paths (`/visit/` and `/application/` + Amanda's Calendly, implemented functionally in Epic 2 Stories 2.1 & 2.4), completes standalone `/faq/`, and enables repo-wide chapter guardrails in `scripts/validate-blueprints.js` once all 5 chapters conform.
