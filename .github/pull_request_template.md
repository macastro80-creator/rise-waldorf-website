## Summary / Epic & Story

- **Epic / Story:** <!-- e.g., Epic 2 — Story 2.1 -->
- **Goal:** <!-- Brief description of what this PR achieves -->

## Changes Made

- <!-- Key files, routes, or behavior added/updated -->

## Verification Checklist

- [ ] `npm run validate` passes (blueprints, bilingual routes, Zero-Button Hero, Standalone FAQ, Sequential Chapter Footer, zero placeholders)
- [ ] `npm test` passes (`node --test tests/*.test.js`)
- [ ] `node scripts/preflight-verify.js` passes (10/10)
- [ ] 1:1 `EN` (`/`) and `ES` (`/es/`) parity verified with zero mixed-language chrome
- [ ] Responsive layout checked (`360px`, `390px`, `768px`, `1440px`, `0px` horizontal overflow)
- [ ] `SOP-NEW-STUDENTS-DIGITAL.md` (and its Automated Change Log) updated if admissions, `/visit/`, `/application/`, `/visit/feedback/`, `/trial/observation/`, automated emails/alerts, calendar `field_trip` checks, or `/admin-hub/` roles/checklists were touched
