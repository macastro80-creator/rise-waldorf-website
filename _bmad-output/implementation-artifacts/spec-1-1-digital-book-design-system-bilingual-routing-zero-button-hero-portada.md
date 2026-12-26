---
title: 'Story 1.1: Digital Book Design System, Bilingual Routing, Zero-Button Hero & Portada (/, /es/)'
type: 'feature'
created: '2026-12-04'
status: 'draft'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-RWS-2026-11-18/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The brownfield Cover (`/` and `/es/`), shared stylesheets, and dev router reflect an earlier 4-step prototype with hero CTA buttons, embedded FAQ accordions/`FAQPage` JSON-LD, missing `/our-teachers/` and `/faq/` header links, sub-48px language links, Parents/Teachers Hub footer links, minor token drift from `DESIGN.md`, and no `< 50ms` `SnapshotCache` public router.

**Approach:** Align `tokens.css`, `base.css`, and `components.css` to `DESIGN.md`, refactor `/` and `/es/` into the 5-chapter digital book Cover (zero-button hero, zero embedded FAQs, zero Parents/Teachers Hub references, Dusty Rose Chapter 1 footer nav), and add zero-dependency `src/server/routes/public.js` (`SnapshotCache`) backed by `src/config/routes.json` and mounted in `scripts/dev-server.js`.

## Boundaries & Constraints

**Always:**
- Match `DESIGN.md` tokens verbatim; keep `--color-dusty-rose` (`#BD9490`) strictly non-text decorative; maintain `>= 18px` body copy, `>= 48x48px` touch targets, `3px` `:focus-visible` outlines, and `0px` horizontal overflow at `360px`, `390px`, `768px`, `1440px`, and `200%` zoom.
- Enforce `0` `<a>`/`<button>` inside `.rws-scenic-hero`, `0` FAQ accordions or `FAQPage` JSON-LD, and `0` Parents/Teachers Hub links or text references on `/` and `/es/`.
- Serve pre-baked public HTML from `SnapshotCache` in `< 50ms` with `<html lang="en|es">` and bidirectional `hreflang="en|es|x-default"`.
- Preserve existing `scripts/dev-server.js` APIs, 301 redirects, hub headers, and `preflight-verify.js` compatibility with zero new npm dependencies.

**Never:**
- Add frontend frameworks, tracking cookies, pop-ups, or placeholder phrases (`"to be confirmed"`, `"por confirmar"`, `"lorem ipsum"`).
- Modify Chapters 1–5 templates (Stories 1.2–1.4) or enable repo-wide chapter hero/FAQ checks in `scripts/validate-blueprints.js` before Stories 1.2–1.4 conform.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output | Error Handling |
|----------|--------------|-----------------|----------------|
| Cover load | `GET /` or `/es/` | `200`, `X-RWS-Cache: HIT` (`< 50ms`), matching `<html lang>` + `hreflang` | Missing file returns localized `404` |
| Slash norm | `GET /es` or `/faq` | `301` to `/es/` or `/faq/` keeping query string | Unknown path falls through to `404` |
| Locale switch | Click `EN`/`ES` pill on `/#story` | Navigates to paired route preserving `#story` | Works via static `href` if JS off |
| Cache clear | `invalidate('home')` or `invalidate()` | Next request re-bakes from disk and returns `HIT` | Disk error surfaces cleanly |
| Triad expand | Tap or `Enter`/`Space` at `360px` | Toggles `.is-expanded` + `aria-expanded` without clipping | Reduced motion skips animation |
| Hub lock banner | `GET /?hub_locked=1` | Shows `#rws-hub-locked-banner` citing Admin Hub only | Hidden when query param absent |

</frozen-after-approval>

## Code Map

- `src/site/styles/tokens.css` -- Update `rgba` borders/tints to `DESIGN.md` hexes, exact `--text-sm`/`--text-xs`/`--text-script`, and missing `--shadow-soft`.
- `src/site/styles/base.css` -- Bind `.rws-marginalia` to `var(--text-script)` (`22px`); verify `18px` body and focus rings.
- `src/site/styles/components.css` -- Header/nav/lang-switch (L93–327), `.rws-scenic-hero` (L946–1067), triad cards (L1142–1206, L1590–1695), mosaic (L1278–1327, L1742–1794), lightbox (L2122–2159); add `.rws-chapter-footer-nav`.
- `src/site/index.html` & `src/site/es/index.html` -- Cover templates; strip hero buttons (L157–165), FAQs (L41–86, L421–464), and Parents/Teachers Hub refs (L141, L529–530).
- `src/site/faq/index.html` & `src/site/es/faq/index.html` -- New minimal bilingual route shells for header/footer links until Story 1.4.
- `src/site/scripts/main.js` -- Reuse nav, hash switcher, triad, lightbox, and hub-locked handlers; close drawer on link click.
- `src/config/routes.json` -- Add `chapters` order + `faq` pair; tag `parents-hub`/`teachers-hub` as `nav_group: "v2_deferred"`.
- `src/server/routes/public.js` -- New zero-dependency `SnapshotCache`, `resolveRoute`, and `handlePublicRoute`.
- `scripts/dev-server.js` -- Mount `handlePublicRoute` ahead of static fallback (L1060).
- `tests/story-1-1.test.js` & `package.json` -- New `node:test` suite and `"test"` script; keep `validate-blueprints.js` and `preflight-verify.js` green.

## Tasks & Acceptance

**Execution:**
- [ ] `src/site/styles/tokens.css` -- Set exact `DESIGN.md` hexes (`#D5CFC1`, `#E7E6DB`, `#ECE2CE`, `#EBDDD1`, `#E3E5DB`, `#E9DFD6`), `--text-sm: 0.9375rem`, `--text-xs: 0.8125rem`, `--text-script: 1.375rem`, and `--shadow-soft` -- Single token source (`UX-DR1`).
- [ ] `src/site/styles/base.css` -- Use `var(--text-script)` on `.rws-marginalia` and verify zero-overflow/focus defaults -- Base typography & accessibility (`FR-1`, `FR-24`).
- [ ] `src/site/styles/components.css` -- Enforce `>= 48x48px` header links and `999px` pill `EN`/`ES` toggle for 5 chapters + `/faq/` + `/visit/`; style `.rws-scenic-hero` Ochre eyebrow; prevent `360px` `.rws-photo-card.is-expanded` clipping; set photo `.rws-mosaic-tile` bg to `#EAE1D0`; raise lightbox close to `>= 48px`; add `.rws-chapter-footer-nav` (`#E9DFD6`, `1.5px` `#BD9490`, `22px` radius, `#405747` pill CTA + secondary links) -- Shared book UI (`UX-DR2`–`UX-DR5`).
- [ ] `src/config/routes.json` -- Add 5-chapter `chapters` sequence and `faq` (`/faq/`, `/es/faq/`); mark v2 hubs `v2_deferred` -- Canonical bilingual routes (`FR-3`, `FR-4`).
- [ ] `src/site/faq/index.html` & `src/site/es/faq/index.html` -- Create clean bilingual `/faq/` route shells with updated header/footer and zero placeholders -- Prevents 404s and keeps `validate-blueprints.js` passing before Story 1.4.
- [ ] `src/site/index.html` & `src/site/es/index.html` -- Preload hero image; update sticky header; remove `.rws-scenic-hero` buttons and add Ochre eyebrow; keep Cover storytelling blocks, interactive triad cards, and lazy mosaic; update Two Ways to Join RISE to mention the 15 residential lots; remove embedded FAQ accordion and `FAQPage` JSON-LD; replace closing banner with `.rws-chapter-footer-nav` to `/waldorf-education/` (`/es/waldorf-education/`) + `/visit/` + `/faq/`; strip all Parents/Teachers Hub links and text -- Delivers bilingual Cover (`FR-1`–`FR-5`, `UX-DR18`).
- [ ] `src/site/scripts/main.js` -- Close mobile drawer on nav link click while preserving existing controllers -- Mobile usability.
- [ ] `src/server/routes/public.js` & `scripts/dev-server.js` -- Build `SnapshotCache`, `resolveRoute()`, and `handlePublicRoute()` (boot pre-bake, `<html lang>` + `hreflang` parity, `< 50ms` `HIT`, slash redirects, `invalidate()`) and mount before static fallback -- Fast bilingual routing (`FR-4`, `NFR-1`, `AR-1`).
- [ ] `tests/story-1-1.test.js` & `package.json` -- Add `node:test` coverage for all I/O matrix cases and Cover/token/cache invariants plus `"test"` npm script -- Automated AC verification.

**Acceptance Criteria:**
- Given `/` or `/es/` loads at `360px`, `390px`, `768px`, `1440px`, or `200%` zoom, when rendered, then canonical tokens, `>= 18px` body, `>= 48x48px` targets, `3px` focus rings, and `0px` horizontal overflow hold with zero Parents/Teachers Hub references.
- Given `/` or `/es/` is inspected, when auditing hero, body, and closing nav, then `.rws-scenic-hero` has `0` `<a>`/`<button>` elements, all Cover narrative sections (including 15 residential lots, interactive triad cards, `#EAE1D0` lazy mosaic) appear with `0` FAQ accordions/`FAQPage` JSON-LD, and `.rws-chapter-footer-nav` links sequentially to Chapter 1 plus `/visit/` and `/faq/`.
- Given a public route or `EN`/`ES` switch is requested, when `src/server/routes/public.js` serves it, then `SnapshotCache` responds in `< 50ms` with paired locale routing, `<html lang="en|es">`, and bidirectional `hreflang` tags.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Design Notes

- `src/server/routes/public.js` stays zero-dependency Node.js so dev, tests, and `preflight-verify.js` run offline while remaining mountable in Hono later.
- Global chapter hero/FAQ checks in `scripts/validate-blueprints.js` stay in Story 1.4 so unconverted Chapters 1–5 do not break validation mid-Epic 1; Story 1.1 enforces Cover invariants in `tests/story-1-1.test.js`.

## Verification

**Commands:**
- `npm run validate` -- PASS, 0 errors across all bilingual routes including `/faq/` & `/es/faq/`.
- `npm test` -- all `tests/story-1-1.test.js` assertions pass.
- `node scripts/preflight-verify.js` -- 10/10 pre-flight checks pass.

**Manual checks (if no CLI):**
- Inspect `/` and `/es/` in browser at `360px`, `390px`, `768px`, `1440px`, and `200%` zoom verifying `scrollWidth <= innerWidth`, zero hero buttons, triad card expansion, and Dusty Rose Chapter 1 footer nav.
