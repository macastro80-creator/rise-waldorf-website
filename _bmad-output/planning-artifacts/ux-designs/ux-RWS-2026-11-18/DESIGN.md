---
name: RISE Waldorf School (RWS)
description: Organic editorial design system for the RISE Waldorf School 5-chapter interactive digital book (crwaldorf.org) and 3-Hub school & community operations ecosystem.
status: final
updated: 2026-11-18
colors:
  warm-paper: '#F4EFE4'
  warm-paper-elevated: '#FAF7F0'
  warm-paper-deep: '#EAE1D0'
  warm-paper-border: '#D5CFC1'
  forest: '#405747'
  forest-dark: '#2C3D31'
  forest-hover: '#334739'
  ink: '#233026'
  ink-muted: '#4A5B4F'
  sage: '#849477'
  sage-tint: '#E7E6DB'
  ochre: '#C89B58'
  ochre-tint: '#ECE2CE'
  terracotta: '#B76F58'
  terracotta-tint: '#EBDDD1'
  muted-blue: '#A7C0BE'
  muted-blue-tint: '#E3E5DB'
  dusty-rose: '#BD9490'
  dusty-rose-tint: '#E9DFD6'
  status-error: '#9E3B2B'
  status-error-bg: '#FDF3F1'
  status-success: '#2F5239'
  status-success-bg: '#F0F6F1'
typography:
  hero:
    fontFamily: 'Cormorant Garamond'
    fontSize: 52px
    fontWeight: '600'
    lineHeight: '1.15'
    letterSpacing: -0.02em
  display-lg:
    fontFamily: 'Cormorant Garamond'
    fontSize: 44px
    fontWeight: '600'
    lineHeight: '1.15'
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: 'Cormorant Garamond'
    fontSize: 34px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  headline-md:
    fontFamily: 'Cormorant Garamond'
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
    letterSpacing: 0em
  body-lg:
    fontFamily: 'Inter'
    fontSize: 20px
    fontWeight: '400'
    lineHeight: '1.65'
    letterSpacing: 0em
  body:
    fontFamily: 'Inter'
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.65'
    letterSpacing: 0em
  body-sm:
    fontFamily: 'Inter'
    fontSize: 15px
    fontWeight: '400'
    lineHeight: '1.5'
    letterSpacing: 0em
  eyebrow:
    fontFamily: 'Inter'
    fontSize: 13px
    fontWeight: '700'
    lineHeight: '1.3'
    letterSpacing: 0.09em
  script-note:
    fontFamily: 'Caveat'
    fontSize: 22px
    fontWeight: '500'
    lineHeight: '1.3'
    letterSpacing: 0.01em
rounded:
  sm: 8px
  md: 14px
  lg: 22px
  pill: 999px
spacing:
  2xs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 36px
  2xl: 56px
  3xl: 80px
  container-max: 1240px
  container-narrow: 880px
  touch-target-min: 48px
  focus-ring: 3px
components:
  global-book-header:
    background: '{colors.warm-paper}'
    foreground: '{colors.forest-dark}'
    border: '{colors.warm-paper-border}'
    minHeight: '{spacing.touch-target-min}'
  scenic-zero-button-hero:
    background: '{colors.forest-dark}'
    foreground: '{colors.warm-paper}'
    titleFont: '{typography.hero.fontFamily}'
    radius: '{rounded.lg}'
  chapter-footer-nav:
    background: '{colors.dusty-rose-tint}'
    border: '{colors.dusty-rose}'
    primaryButtonBg: '{colors.forest}'
    primaryButtonFg: '{colors.warm-paper}'
    radius: '{rounded.lg}'
  storytelling-pillar-card:
    background: '{colors.warm-paper-elevated}'
    foreground: '{colors.ink}'
    border: '{colors.warm-paper-border}'
    accent: '{colors.terracotta}'
    radius: '{rounded.md}'
  teacher-story-card:
    background: '{colors.warm-paper-elevated}'
    foreground: '{colors.ink}'
    badgeBg: '{colors.sage-tint}'
    badgeFg: '{colors.forest-dark}'
    radius: '{rounded.md}'
  tuition-cost-card-table:
    background: '{colors.warm-paper-elevated}'
    headerBg: '{colors.forest}'
    headerFg: '{colors.warm-paper}'
    highlightBg: '{colors.ochre-tint}'
    border: '{colors.warm-paper-border}'
    radius: '{rounded.md}'
  faq-accordion-list:
    background: '{colors.warm-paper-elevated}'
    foreground: '{colors.ink}'
    border: '{colors.warm-paper-border}'
    activeAccent: '{colors.forest}'
    radius: '{rounded.md}'
  school-calendar:
    background: '{colors.warm-paper-elevated}'
    activeWeekBg: '{colors.sage-tint}'
    festivalBg: '{colors.ochre-tint}'
    closedWeekBg: '{colors.terracotta-tint}'
    radius: '{rounded.md}'
  visit-conversion-form:
    background: '{colors.warm-paper-elevated}'
    inputBg: '{colors.warm-paper}'
    inputBorder: '{colors.sage}'
    focusRing: '{colors.forest}'
    submitBg: '{colors.forest}'
    submitFg: '{colors.warm-paper}'
    radius: '{rounded.lg}'
  post-visit-feedback-form:
    background: '{colors.warm-paper-elevated}'
    border: '{colors.sage}'
    submitBg: '{colors.forest}'
    submitFg: '{colors.warm-paper}'
    radius: '{rounded.lg}'
  hub-left-sidebar-shell:
    sidebarBg: '{colors.forest-dark}'
    sidebarFg: '{colors.warm-paper}'
    activeItemBg: '{colors.forest}'
    activeAccent: '{colors.ochre}'
    canvasBg: '{colors.warm-paper}'
  proactive-alert-card:
    background: '{colors.ochre-tint}'
    border: '{colors.ochre}'
    foreground: '{colors.ink}'
    primaryActionBg: '{colors.forest}'
    primaryActionFg: '{colors.warm-paper}'
    radius: '{rounded.md}'
  admissions-pipeline-row:
    background: '{colors.warm-paper-elevated}'
    border: '{colors.warm-paper-border}'
    lotBadgeBg: '{colors.terracotta-tint}'
    lotBadgeFg: '{colors.status-error}'
    waitlistBadgeBg: '{colors.muted-blue-tint}'
    radius: '{rounded.sm}'
  flexible-grade-builder:
    background: '{colors.warm-paper-elevated}'
    groupHeaderBg: '{colors.sage-tint}'
    border: '{colors.sage}'
    radius: '{rounded.md}'
  bilingual-content-editor:
    background: '{colors.warm-paper-elevated}'
    tabActiveBg: '{colors.forest}'
    tabActiveFg: '{colors.warm-paper}'
    border: '{colors.warm-paper-border}'
    radius: '{rounded.md}'
  portal-resource-grid:
    background: '{colors.warm-paper-elevated}'
    border: '{colors.warm-paper-border}'
    accent: '{colors.forest}'
    radius: '{rounded.md}'
---

# RISE Waldorf School (RWS) — Design Spine

> Visual identity and design token contract for `crwaldorf.org` and its 3-Hub operational ecosystem (`/admin-hub/`, `/parents-hub/`, `/teachers-hub/`). Grounded in the approved CSS baseline (`src/site/styles/tokens.css`, `base.css`, `components.css`) and `_bmad-output/planning-artifacts/prd.md`. Paired with `EXPERIENCE.md`. Both spines win on conflict with any mock, wireframe, or import.

## Brand & Style

RISE Waldorf School (`crwaldorf.org`) is designed as an **Interactive 5-Chapter Digital Book** rooted in the mountains and river valleys of Santa Elena de General Viejo, Pérez Zeledón, Costa Rica. The aesthetic posture is **Warm Literary Organicism**: unhurried, tactile, and deeply human. Rather than behaving like an aggressive enrollment funnel or a corporate real-estate landing page, the public site invites relocating international families and local families to slow down, read a coherent story from Cover to Chapter 5, and feel the daily rhythm of *Head, Heart, and Hands* (*pensar, sentir y hacer*) before stepping into `/visit/`.

That same visual calm extends into the school's internal operations (`Hub de Administración`, `Hub de Padres`, and `Hub de Maestros`). Educators spend `8:00 a.m. to 2:00 p.m.` fully present with children, not managing enterprise software. Therefore, `/admin-hub/` rejects cold corporate CRM aesthetics in favor of warm paper surfaces (`{colors.warm-paper}`), clear forest navigation (`{colors.forest-dark}`), generous touch targets (`{spacing.touch-target-min}`), and high-clarity 1-click alert banners (`{colors.ochre-tint}`) that feel as approachable on Director Amanda's phone at 2:15 p.m. as a handwritten note on a teacher's desk.

## Colors

The palette draws directly from watercolor paper, tropical mountain forest, river clay, and botanical pigments. Light mode on `{colors.warm-paper}` is the sole canonical surface across public chapters, hubs, and transactional emails; dark mode is intentionally omitted to preserve the tactile paper book identity.

- **Warm Paper (`{colors.warm-paper}` / `#F4EFE4`)** is the primary page canvas across all public chapters and hub workspaces, eliminating clinical white glare. **Warm Paper Elevated (`{colors.warm-paper-elevated}` / `#FAF7F0`)** lifts cards, forms, and drawers, while **Warm Paper Deep (`{colors.warm-paper-deep}` / `#EAE1D0`)** and **Warm Paper Border (`{colors.warm-paper-border}` / `#D5CFC1`)** provide quiet structural separation.
- **Forest (`{colors.forest}` / `#405747`)** and **Forest Dark (`{colors.forest-dark}` / `#2C3D31`)** anchor primary actions, the `/admin-hub/` left sidebar, active navigation states, and structural headers. **Forest Hover (`{colors.forest-hover}` / `#334739`)** provides tactile button feedback. Validated for WCAG AA contrast against `{colors.warm-paper}` (`FR-24`).
- **Ink (`{colors.ink}` / `#233026`)** and **Ink Muted (`{colors.ink-muted}` / `#4A5B4F`)** carry long-form chapter prose and metadata with high reading comfort.
- **Sage (`{colors.sage}` / `#849477`)** and **Sage Tint (`{colors.sage-tint}` / `#E7E6DB`)** frame active grade badges, input borders, active calendar weeks, and secondary hover fills.
- **Ochre (`{colors.ochre}` / `#C89B58`)** and **Ochre Tint (`{colors.ochre-tint}` / `#ECE2CE`)** highlight community festival milestones (*Maypole Dance, Enchanted Forest, Advent Spiral, Nativity Play*), trial cost callouts, dark-surface focus rings, and top-priority pending alert banners in `/admin-hub/`.
- **Terracotta (`{colors.terracotta}` / `#B76F58`)** and **Terracotta Tint (`{colors.terracotta-tint}` / `#EBDDD1`)** set editorial eyebrows, *Heart* / artistic pillars, school-closure calendar weeks, and the high-priority `Conocer lotes en la comunidad` (`community_lots`) intention tag routed to `sales@risecostarica.com`.
- **Muted Blue (`{colors.muted-blue}` / `#A7C0BE`)** and **Muted Blue Tint (`{colors.muted-blue-tint}` / `#E3E5DB`)** distinguish waitlisted future-grade badges (`Grado Futuro / Lista de Espera por Edad`) and specialty teacher resource folders.
- **Dusty Rose (`{colors.dusty-rose}` / `#BD9490`)** and **Dusty Rose Tint (`{colors.dusty-rose-tint}` / `#E9DFD6`)** are restricted strictly to non-text decorative borders, watercolor dividers, and the closing Chapter Footer Navigation banner on storytelling pages—never used for body text or interactive labels so WCAG AA contrast is never compromised.
- **Semantic Status Tokens (`{colors.status-error}` / `#9E3B2B` on `{colors.status-error-bg}` / `#FDF3F1`; `{colors.status-success}` / `#2F5239` on `{colors.status-success-bg}` / `#F0F6F1`)** pair exclusively with explicit icons and text labels (`FR-24`), never color alone.

## Typography

Three typefaces balance literary warmth, operational scannability, and human presence:

- **Cormorant Garamond (`{typography.hero.fontFamily}`)** is the literary voice of the 5-chapter book. Set in `{typography.hero.fontSize}` (`52px`, fluid via `clamp(2.45rem, 5vw, 3.85rem)`), `{typography.display-lg.fontSize}` (`44px`), `{typography.headline-lg.fontSize}` (`34px`), and `{typography.headline-md.fontSize}` (`24px`), it carries chapter titles, section headings, teacher names, and confirmation headlines.
- **Inter (`{typography.body.fontFamily}`)** is the workhorse for long-form readability and hub ergonomics. Body copy defaults to a generous `{typography.body.fontSize}` (`18px` minimum with `{typography.body.lineHeight}` `1.65` line height) so parents and educators never squint. Lead paragraphs use `{typography.body-lg.fontSize}` (`20px`), table/form metadata uses `{typography.body-sm.fontSize}` (`15px`), and tracked-out uppercase eyebrows use `{typography.eyebrow.fontSize}` (`13px`, letter-spacing `0.09em`).
- **Caveat (`{typography.script-note.fontFamily}`, `{typography.script-note.fontSize}` `22px`)** adds brief handwritten marginalia and warm pedagogical annotations—used sparingly as an organic accent, never for form labels, navigation, or multi-sentence blocks.

## Layout & Spacing

The spacing scale runs from `{spacing.2xs}` (`4px`) and `{spacing.xs}` (`8px`) through `{spacing.sm}` (`12px`), `{spacing.md}` (`16px`), `{spacing.lg}` (`24px`), `{spacing.xl}` (`36px`), `{spacing.2xl}` (`56px`), and `{spacing.3xl}` (`80px`).

- **Public Digital Book Layout:** Uses a centered editorial container (`{spacing.container-max}` `1240px` for multi-card grids and mosaics; `{spacing.container-narrow}` `880px` with `65ch–78ch` measure for narrative prose). Major chapter sections breathe with `{spacing.3xl}` (`80px`) vertical separation, punctuated by botanical leaf illustrations and watercolor dividers.
- **Hub Workspace Layout (`/admin-hub/`, `/parents-hub/`, `/teachers-hub/`):** Uses a persistent **Left Sidebar** (`260px` fixed width on viewports `>= 1024px`, collapsing to a slide-over drawer on `< 1024px`) paired with a fluid main workspace canvas (`max-width: 1240px`) where the **Pending 1-Click Alerts Banner** always sits above the fold.
- **Zero-Overflow Breakpoint Discipline (`FR-10`, `FR-24`):** All layouts, including tuition cost tables and admin family pipelines, must render with zero involuntary horizontal scroll at `360px`, `390px`, `768px`, and `1440px` viewports and survive `200%` browser zoom without clipped text. Every interactive control enforces a minimum hit area of `{spacing.touch-target-min}` (`48px` × `48px`).

## Elevation & Depth

Hierarchy relies on **tonal paper layering** (`{colors.warm-paper}` → `{colors.warm-paper-elevated}` → `{colors.warm-paper-deep}`) and 1px structural borders (`{colors.warm-paper-border}`) rather than heavy drop shadows.

- **Resting Cards & Panels:** `0 10px 30px rgba(44, 61, 49, 0.07)` forest-tinted ambient shadow on `{colors.warm-paper-elevated}` containers.
- **Elevated Drawers & Active Modals:** `0 16px 40px rgba(44, 61, 49, 0.12)` soft forest shadow.
- **Focus Outlines (`FR-24`):** Every keyboard-focusable element displays an unmistakable `{spacing.focus-ring}` (`3px`) solid outline (`{colors.forest}` on light paper surfaces; `{colors.ochre}` on dark forest surfaces) with a `3px` offset.

## Shapes

Corner radii reinforce the feel of rounded river stones and stitched paper notebooks:

- **`{rounded.sm}` (`8px`)** for form inputs, status badges, filter chips, and data rows.
- **`{rounded.md}` (`14px`)** for teacher profile cards, tuition grade cards, calendar blocks, and alert banners.
- **`{rounded.lg}` (`22px`)** for scenic chapter heroes, the `/visit/` conversion container, and chapter footer navigation banners.
- **`{rounded.pill}` (`999px`)** for primary and secondary action buttons, language switcher toggles (`EN` ↔ `ES`), and quick-filter pills.

## Components

Every component below has a matching behavioral contract under the identical name in `EXPERIENCE.md.Component Patterns`.

| Component | Visual Anatomy & Token Mapping |
|---|---|
| **Global Book Header & Language Switcher** | Sticky top bar (`{components.global-book-header.background}` with `backdrop-filter: blur(8px)`, `1px` bottom border in `{colors.warm-paper-border}`). Left: RISE crest and wordmark in `{colors.forest-dark}`. Center/Right: direct links to Chapters 1–5, `/faq/`, `/visit/`, and a `{rounded.pill}` 1-click `EN` / `ES` toggle (`min-height: {spacing.touch-target-min}`). |
| **Scenic Zero-Button Hero** | Full-bleed framed editorial container (`{components.scenic-zero-button-hero.radius}`, `{components.scenic-zero-button-hero.background}`) with organic photography/watercolor art, `{typography.eyebrow.fontSize}` chapter number in `{colors.ochre}`, `{typography.hero.fontSize}` title in `{colors.warm-paper}`, and `{typography.body-lg.fontSize}` poetic subtitle. Contains **zero** CTA buttons or outbound links (`FR-2`, `SM-C1`). |
| **Chapter Footer Navigation Block** | Closing watercolor banner (`{components.chapter-footer-nav.background}`, `1.5px` decorative border in `{components.chapter-footer-nav.border}`, `{components.chapter-footer-nav.radius}`). Displays next chapter eyebrow, `{typography.headline-lg.fontSize}` next chapter title, primary `{rounded.pill}` button (`{components.chapter-footer-nav.primaryButtonBg}` fill, `{components.chapter-footer-nav.primaryButtonFg}` text) to the next sequential chapter, plus secondary links to `/visit/` and `/faq/` (`FR-3`). |
| **Storytelling Pillar & Mosaic Cards** | Used on Cover (`/`) and Chapters 1, 2, and 4 (`{components.storytelling-pillar-card.background}`, `1px` border `{components.storytelling-pillar-card.border}`, `{components.storytelling-pillar-card.radius}`). Includes the 3 interactive *Head, Heart, Hands* cards (with botanical line art and `{colors.terracotta}` / `{colors.forest}` / `{colors.ochre}` top accents) and the 6-moment photographic mosaic strip (`FR-5`–`FR-9`). |
| **Teacher Story Card** | Editorial profile card on `/our-teachers/` (`{components.teacher-story-card.background}`, `{components.teacher-story-card.radius}`). Portrait photo framed in `{rounded.sm}`, teacher name in `{typography.headline-md.fontSize}`, role/grade badge in `{components.teacher-story-card.badgeBg}` with `{components.teacher-story-card.badgeFg}` text, and three distinct narrative blocks: **Formación** (training), **Origen** (where they are from), and **Inspiración** (what inspired them to teach at RISE) (`FR-8`, `FR-19`). |
| **Responsive Tuition & Trial Cost Card-Table** | On `/admissions-tuition/` (`{components.tuition-cost-card-table.background}`, `{components.tuition-cost-card-table.radius}`). Desktop (`>= 768px`): clean comparative table with `{components.tuition-cost-card-table.headerBg}` header row (`{components.tuition-cost-card-table.headerFg}` text) showing active grades, **Anual**, **Semestral**, and **Costo de Materiales**, paired with an `{components.tuition-cost-card-table.highlightBg}` callout banner for **Costo del Trial**. Mobile (`360px`/`390px`): stacks into individual per-grade cards with key-value rows and zero horizontal clipping (`FR-10`, `FR-20C`). |
| **FAQ Accordion List** | Exclusive to standalone `/faq/` and `/es/faq/` (`{components.faq-accordion-list.background}`, `{components.faq-accordion-list.border}`, `{components.faq-accordion-list.radius}`). Each item features a `{spacing.touch-target-min}` header in `{typography.headline-md.fontSize}` with a `+`/`−` indicator in `{components.faq-accordion-list.activeAccent}` and expandable `{typography.body.fontSize}` answer prose (`FR-11`). Never embedded inside Cover or Chapters 1–5. |
| **Public & Internal School Calendar** | Bilingual calendar grid (`{components.school-calendar.background}`, `{components.school-calendar.radius}`) rendered on `/visit/`, `/rise-community/`, and `/parents-hub/`. Color-plus-icon coded legend: active class weeks in `{components.school-calendar.activeWeekBg}` (leaf icon), festival milestones (*Maypole Dance, Enchanted Forest, Advent Spiral, Nativity Play*) in `{components.school-calendar.festivalBg}` (star icon), and vacation/recess closures (no school visits) in `{components.school-calendar.closedWeekBg}` (pause icon) (`FR-9`, `FR-12`, `FR-20B`). |
| **Unified Visit Conversion Form & Repeatable Child List** | Primary conversion container on `/visit/` (`{components.visit-conversion-form.background}`, `{components.visit-conversion-form.radius}`, padding `{spacing.xl}`). Inputs use `{components.visit-conversion-form.inputBg}` with `1.5px` `{components.visit-conversion-form.inputBorder}` border and `{spacing.focus-ring}` focus outline in `{components.visit-conversion-form.focusRing}`. Includes parent contact fields, a repeatable child group (`child_name` + exact `child_birth_date` picker with `+ Agregar otro hijo/a` pill button), 3 large checkbox cards (`Visitar la escuela`, `Tener un trial`, `Conocer lotes en la comunidad`), and warm confirmation card linking to `www.risecostarica.com` (`FR-12`, `FR-13`). |
| **Post-Visit Feedback Form** | Focused single-column card at `/visit/feedback/?token=...` (`{components.post-visit-feedback-form.background}`, `1.5px` `{components.post-visit-feedback-form.border}`, `{components.post-visit-feedback-form.radius}`). Warm greeting with family name, reflection prompts on how parents and children experienced RISE, and 1-click next-step interest selectors (*Trial* / RISE community lot) (`FR-17`). |
| **Hub Left Sidebar Shell & Lock Bar** | Operational frame for `/admin-hub/`, `/parents-hub/`, and `/teachers-hub/`. Persistent left sidebar (`260px` on desktop, slide-over drawer on mobile) in `{components.hub-left-sidebar-shell.sidebarBg}` with `{components.hub-left-sidebar-shell.sidebarFg}` text; active section highlighted in `{components.hub-left-sidebar-shell.activeItemBg}` with a `4px` left accent bar in `{components.hub-left-sidebar-shell.activeAccent}`. Top utility bar houses role badge, `EN`/`ES` switcher, 1-click CSV/JSON export button (in `/admin-hub/`), and the explicit `"Lock hub"` logout button (`FR-15`, `FR-21`, `FR-25`). |
| **Proactive 1-Click Alert Banner & Email Action Card** | High-priority card pinned at the top of `/admin-hub/` and mirrored inside HTML action emails (`{components.proactive-alert-card.background}`, `2px` left/all border in `{components.proactive-alert-card.border}`, `{components.proactive-alert-card.radius}`). Displays the proactive question (*"¿La familia X ya visitó la escuela?"* or *"¿Cómo concluyó el Trial de [Nombre del niño]?"*) and large `{spacing.touch-target-min}` 1-click action buttons (`[ Sí, ya visitaron ]`, `[ Aún no / Reprogramaron ]`, `[ No asistieron ]`; or `[ ✅ Se inscribe ]`, `[ ⏳ Sigue en conversación ]`, `[ 🚫 La familia descartó la escuela ]`, `[ 🛑 La escuela descartó el ingreso ]`) plus an inline single-field calendar date picker when *"Sigue en conversación"* is tapped (`FR-17`). |
| **Admissions Family Pipeline Row & Drawer** | Used in `/admin-hub/` Section 1 (`{components.admissions-pipeline-row.background}`, `{components.admissions-pipeline-row.border}`, `{components.admissions-pipeline-row.radius}`). Displays parent names, 1-tap WhatsApp and email links, child pills with calculated age and estimated grade (or `{components.admissions-pipeline-row.waitlistBadgeBg}` `Grado Futuro / Lista de Espera por Edad` badge), intention tags (with `{components.admissions-pipeline-row.lotBadgeBg}` / `{components.admissions-pipeline-row.lotBadgeFg}` for `Conocer lotes en la comunidad` + `sales@risecostarica.com` dispatch status), status selector pill, quick-filter bar (including birth-date range filter), and slide-over detail drawer containing submitted Visit Feedback (`FR-16`, `FR-17`). |
| **Flexible Grade Builder & Cutoff Bar** | Used in `/admin-hub/` Section 2 (`{components.flexible-grade-builder.background}`, `{components.flexible-grade-builder.border}`, `{components.flexible-grade-builder.radius}`). Top bar sets the annual **Age Cutoff Date** (`Age Cutoff Date`). Below, visual grade containers (`{components.flexible-grade-builder.groupHeaderBg}` headers) allow Amanda to combine grades (*Grados 1–2*, *Grados 3–4*, *Grados 5–6*), split a combined group into individual grades, open a new grade, roster enrolled children and teachers, and toggle 1-click Parent user accounts for `/parents-hub/` (`FR-18`). |
| **Bilingual Content & Monthly Letters Editor** | Used in `/admin-hub/` Sections 3, 4, 5, and 6 (`{components.bilingual-content-editor.background}`, `{components.bilingual-content-editor.border}`, `{components.bilingual-content-editor.radius}`). Features side-by-side (`>= 1024px`) or segmented-tab (`< 1024px`, active tab `{components.bilingual-content-editor.tabActiveBg}`) `English (EN)` and `Español (ES)` fields for teacher biographies (`formación`, `origen`, `inspiración`) paired with `/teachers-hub/` account toggle (`FR-19`), the Welcome Letter + Monthly Rhythm of the Year / Aspirational Letters (*Febrero–Diciembre*) with cadence control and segment broadcast composer (`FR-20`), school calendar events with `Público` vs. `Solo Interno` toggle (`FR-20B`), and per-grade tuition & trial costs (`FR-20C`). |
| **Role Portal Resource Grid & Print Sheet** | Used in `/parents-hub/` and `/teachers-hub/` (v2) (`{components.portal-resource-grid.background}`, `{components.portal-resource-grid.border}`, `{components.portal-resource-grid.radius}`). In `/parents-hub/`: 4 primary action cards (*Calendario escolar, Menú semanal, Horarios de clase, Waivers*), grade tabs (*Kindergarten, Grados 1–2, 3–4, 5–6*), and a dedicated `@media print` single-sheet black-on-white stylesheet that strips navigation chrome when printing menus or schedules (`FR-22`). In `/teachers-hub/`: 2-click card grid opening native Google Workspace folders for grades, specialty subjects (*Gardening, Music, Spanish, Handwork, Movement*), meeting notes, family hours log, and classroom needs selector (`FR-23`). |

## Do's and Don'ts

| Do | Don't |
|---|---|
| Keep the `Scenic Zero-Button Hero` on Cover (`/`) and all 5 Chapters (`FR-2`, `SM-C1`) completely free of CTA buttons or outbound links so families immerse in the story. | Place "Apply Now", "Book a Tour", or floating pop-up CTAs inside any chapter hero or interrupt reading with modal overlays. |
| Close every storytelling page with the `Chapter Footer Navigation Block` leading sequentially to the next chapter (`Cap. 1` → `Cap. 2` → `Cap. 3` → `Cap. 4` → `Cap. 5` → `/visit/`) while offering direct links to `/visit/` and `/faq/`. | Embed FAQ accordions inside Cover (`/`) or Chapters 1–5 (`FR-5`, `FR-11`); all FAQs belong exclusively on standalone `/faq/` (`/es/faq/`). |
| Collapse tuition cost tables into clean stacked per-grade cards on `360px`/`390px` viewports so every figure (`Anual`, `Semestral`, `Materiales`, `Trial`) is readable without horizontal scrolling (`FR-10`). | Render wide multi-column desktop tables on mobile that clip tuition numbers or fail at `200%` zoom (`FR-24`). |
| Use a scalable **Left Sidebar** (`Hub Left Sidebar Shell & Lock Bar`) and top-pinned **1-Click Alert Banner** in `/admin-hub/` so Amanda can confirm visits or trial outcomes in one tap from her phone (`FR-15`, `FR-17`). | Build top-tab navigation in `/admin-hub/` or require teachers/directors to type multi-field CRM logs after the `8:00 a.m. – 2:00 p.m.` school day. |
| Pair every status color (`{colors.status-error}`, `{colors.status-success}`, `{colors.ochre}`, `{colors.terracotta}`) with an explicit icon and text label, and restrict `{colors.dusty-rose}` strictly to decorative borders/banners (`FR-24`). | Use `{colors.dusty-rose}` for body text or interactive labels, or rely on color alone to communicate calendar availability or admissions status. |
