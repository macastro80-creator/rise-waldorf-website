# Repository Instructions — RISE Waldorf School (`crwaldorf.org`)

## Living English SOP Maintenance (Mandatory Rule)

Whenever you implement, modify, or refactor **any** flow touching:
- Incoming student inquiries, campus visits, or Two-Day Trials
- `/visit/`, `/es/visit/`, `/application/`, `/es/application/`
- `/visit/feedback/`, `/trial/observation/`
- Automated emails, reminders, Thursday Faculty Agenda digest, post-2:00 p.m. 1-click alerts, or Calendly links
- School Calendar `holiday_break` / `field_trip` conflict checks
- `/admin-hub/` roles (Amanda, Jaky, Anastasia, Justin), Pre-Trial Checklist, Day-of Visit Checklist, invoice/payment toggles, or enrollment transitions

You **MUST** automatically update [SOP-NEW-STUDENTS-DIGITAL.md](SOP-NEW-STUDENTS-DIGITAL.md) in the **same task**:
1. Keep the SOP written in clear, warm, practical **English** for Amanda Easton, Jaky, Anastasia, Justin, teachers, and kitchen staff.
2. Update any affected step, role responsibility, route, email detail, or status (`Planned` → `Live` once implemented).
3. Append a concise dated entry to the **Automated Change Log** table at the bottom of `SOP-NEW-STUDENTS-DIGITAL.md`.

---

## Project Architecture Guardrails

- **Design System:** Preserve the Warm Literary Organicism tokens in `src/site/styles/tokens.css`, `base.css`, and `components.css` (`Warm Paper #F4EFE4`, `Forest #405747`, `Sage #849477`, `Ochre #C89B58`, `Terracotta #B76F58`, `Dusty Rose #BD9490` decorative only; `Cormorant Garamond`, `Inter >= 18px`, `Caveat` marginalia).
- **5-Chapter Digital Book Invariants:**
  1. **Zero-Button Hero:** `.rws-scenic-hero` on Cover (`/`) and Chapters 1–5 contains `0` outbound `<a>` or `<button>` elements.
  2. **Standalone FAQ:** `.rws-faq-accordion` and `FAQPage` JSON-LD live exclusively on `/faq/` and `/es/faq/`.
  3. **Sequential Chapter Footer:** Cover and Chapters 1–5 close with `.rws-chapter-footer-nav` advancing through the book to `/visit/` and `/faq/`.
- **Bilingual Parity:** Every public page has a 1:1 `EN` (`/`) and `ES` (`/es/`) counterpart with zero mixed-language chrome.
- **No Unrequested Scope Creep:** Keep enrollment paperwork marked as pending in v1; no online card checkout or external CRM replacement.
- **Validation:** Keep `npm run validate` (`node scripts/validate-blueprints.js`) passing whenever editing templates or config.

---

## Branch & Pull Request Workflow

- Never push new feature work directly to `main`.
- Create a focused branch from `main` using `feat/epic-X-...`, `fix/...`, or `chore/...`.
- Run `npm run validate`, `npm test`, and `node scripts/preflight-verify.js` locally before opening a Pull Request.
- Merge into `main` via Pull Request only after the GitHub Actions `verify` check passes (`.github/workflows/ci.yml`).
