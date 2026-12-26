/**
 * RISE Waldorf School (crwaldorf.org) — 1-Click Mobile Alert Action Routes
 * Handles:
 *  - GET  /api/alerts/act?token=...
 *  - POST /api/alerts/undo
 *  - POST /api/alerts/trial-date
 *  - POST /api/alerts/follow-up-date
 *
 * Emits `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store`.
 * Governed by: FR-17, NFR-5, NFR-7, AD-6, AR-6.
 */

'use strict';

const {
  verifyActionToken,
  executeAlertAction,
  undoAlertAction,
  applyFollowUpDate,
  applyTrialDatesFromAlert
} = require('../../domain/alert-scheduler.js');

const PRIVACY_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderMobileCardHtml({ title, heading, message, extraHtml = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${esc(title)} — RISE Waldorf School</title>
  <link rel="stylesheet" href="/styles/tokens.css" />
  <link rel="stylesheet" href="/styles/base.css" />
  <link rel="stylesheet" href="/styles/components.css" />
</head>
<body>
  <main class="rws-section">
    <div class="rws-container" style="max-width: 600px;">
      <article class="rws-card" style="padding: var(--space-2xl);">
        <span class="rws-eyebrow">RISE Waldorf School · 1-Click Update</span>
        <h1 style="font-size: clamp(1.85rem, 4vw, 2.5rem); margin-bottom: var(--space-sm);">${esc(heading)}</h1>
        <p>${esc(message)}</p>
        ${extraHtml}
        <div style="margin-top: var(--space-xl); display: flex; flex-wrap: wrap; gap: var(--space-sm);">
          <a href="/admin-hub/" class="rws-btn rws-btn--secondary" style="min-height:48px;">Open Admin Hub</a>
        </div>
      </article>
    </div>
  </main>
</body>
</html>`;
}

async function handleAlertRoutes(req, res, ctx) {
  const { parsedUrl, readRequestBody, sendJson, ensureLocalStore, writeLocalStore, sessionSecret, siteConfig } = ctx;
  const pathname = parsedUrl.pathname;
  const method = (req.method || 'GET').toUpperCase();

  if (!pathname.startsWith('/api/alerts/')) return false;

  const wantsJson =
    parsedUrl.searchParams.get('format') === 'json' ||
    String(req.headers.accept || '').includes('application/json');

  // GET /api/alerts/act?token=...
  if (pathname === '/api/alerts/act' && method === 'GET') {
    const rawToken = parsedUrl.searchParams.get('token') || '';
    const store = ensureLocalStore();
    const verified = verifyActionToken(store, rawToken, sessionSecret);

    if (!verified.ok) {
      if (wantsJson) {
        sendJson(
          res,
          verified.reason === 'already_consumed' ? 200 : 400,
          {
            ok: false,
            error: {
              code: verified.reason === 'already_consumed' ? 'ALREADY_ACTIONED' : 'INVALID_TOKEN',
              message:
                verified.reason === 'already_consumed'
                  ? 'Esta confirmación ya fue registrada. ¡Gracias!'
                  : 'This action link is expired or invalid.'
            }
          },
          PRIVACY_HEADERS
        );
        return true;
      }

      const html =
        verified.reason === 'already_consumed'
          ? renderMobileCardHtml({
              title: 'Already Recorded',
              heading: 'Esta confirmación ya fue registrada. ¡Gracias!',
              message: 'This confirmation was already recorded. No duplicate email was sent.'
            })
          : renderMobileCardHtml({
              title: 'Link Expired',
              heading: 'This link is no longer active.',
              message: 'You can always complete this update directly from the Admin Hub pending alerts banner.'
            });
      res.writeHead(verified.reason === 'already_consumed' ? 200 : 400, {
        ...PRIVACY_HEADERS,
        'Content-Type': 'text/html; charset=utf-8'
      });
      res.end(html);
      return true;
    }

    const result = executeAlertAction(store, {
      familyId: verified.payload.family_id,
      actionCategory: verified.payload.action_category,
      actionValue: verified.payload.action_value,
      actor: 'email_1click_token',
      tokenRow: verified.tokenRow,
      secret: sessionSecret,
      siteConfig
    });

    if (!result.ok) {
      sendJson(res, 422, { ok: false, error: { code: result.code, message: result.message } }, PRIVACY_HEADERS);
      return true;
    }

    writeLocalStore(store);

    if (wantsJson) {
      sendJson(res, 200, { ok: true, data: result }, PRIVACY_HEADERS);
      return true;
    }

    let extraHtml = `
      <form method="POST" action="/api/alerts/undo" style="margin-top: var(--space-lg);">
        <input type="hidden" name="undo_token" value="${esc(result.undo_token)}" />
        <button type="submit" class="rws-btn rws-btn--secondary" style="min-height:48px;">
          ↩ Deshacer (Undo) — valid 60s
        </button>
      </form>`;

    if (result.follow_up_date_token) {
      extraHtml = `
        <form method="POST" action="/api/alerts/follow-up-date" style="margin-top: var(--space-lg); background:#ECE2CE; padding:1rem; border-radius:12px; border:1.5px solid #C89B58;">
          <input type="hidden" name="token" value="${esc(result.follow_up_date_token)}" />
          <label class="rws-label" for="follow-up-date">Próxima fecha de seguimiento / Next follow-up date</label>
          <input class="rws-input" type="date" id="follow-up-date" name="follow_up_date" required style="margin-bottom:0.75rem;" />
          <button type="submit" class="rws-btn rws-btn--primary" style="min-height:48px; width:100%;">Guardar fecha</button>
        </form>` + extraHtml;
    }

    if (result.set_trial_date_token) {
      extraHtml = `
        <form method="POST" action="/api/alerts/trial-date" style="margin-top: var(--space-lg); background:#E7E6DB; padding:1rem; border-radius:12px; border:1.5px solid #849477;">
          <input type="hidden" name="token" value="${esc(result.set_trial_date_token)}" />
          <strong style="display:block; margin-bottom:0.5rem;">Pasar a Trial / Schedule Trial Dates</strong>
          <label class="rws-label" for="trial-start">Start Date</label>
          <input class="rws-input" type="date" id="trial-start" name="trial_start_date" required style="margin-bottom:0.5rem;" />
          <label class="rws-label" for="trial-end">End Date</label>
          <input class="rws-input" type="date" id="trial-end" name="trial_end_date" required style="margin-bottom:0.75rem;" />
          <button type="submit" class="rws-btn rws-btn--primary" style="min-height:48px; width:100%;">Save Trial Dates</button>
        </form>` + extraHtml;
    }

    res.writeHead(200, {
      ...PRIVACY_HEADERS,
      'Content-Type': 'text/html; charset=utf-8'
    });
    res.end(
      renderMobileCardHtml({
        title: 'Confirmation Saved',
        heading: result.summary_es,
        message: result.summary_en,
        extraHtml
      })
    );
    return true;
  }

  // POST /api/alerts/undo
  if (pathname === '/api/alerts/undo' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, PRIVACY_HEADERS);
      return true;
    }

    const store = ensureLocalStore();
    const resUndo = undoAlertAction(store, String(body.undo_token || ''), sessionSecret);
    if (!resUndo.ok) {
      if ((req.headers['content-type'] || '').includes('application/json') || wantsJson) {
        sendJson(
          res,
          400,
          { ok: false, error: { code: 'UNDO_FAILED', message: `Cannot undo action: ${resUndo.reason}` } },
          PRIVACY_HEADERS
        );
      } else {
        res.writeHead(400, { ...PRIVACY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
        res.end(
          renderMobileCardHtml({
            title: 'Undo Window Closed',
            heading: 'The 60-second undo window has closed.',
            message: 'You can adjust the family status directly inside Admin Hub Section 1.'
          })
        );
      }
      return true;
    }

    writeLocalStore(store);

    if ((req.headers['content-type'] || '').includes('application/json') || wantsJson) {
      sendJson(res, 200, { ok: true, data: resUndo }, PRIVACY_HEADERS);
      return true;
    }

    res.writeHead(200, { ...PRIVACY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      renderMobileCardHtml({
        title: 'Action Undone',
        heading: 'Acción deshecha / Action Undone',
        message: `Status restored to "${resUndo.restored_status}" and ${resUndo.cancelled_jobs} queued email(s) cancelled.`
      })
    );
    return true;
  }

  // POST /api/alerts/follow-up-date
  if (pathname === '/api/alerts/follow-up-date' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, PRIVACY_HEADERS);
      return true;
    }
    const store = ensureLocalStore();
    const verified = verifyActionToken(store, String(body.token || ''), sessionSecret, 'follow_up_date');
    if (!verified.ok) {
      sendJson(res, 400, { ok: false, error: { code: 'INVALID_TOKEN', message: 'Follow-up date token is invalid or expired.' } }, PRIVACY_HEADERS);
      return true;
    }
    const resDate = applyFollowUpDate(store, {
      familyId: verified.payload.family_id,
      followUpDate: String(body.follow_up_date || '').trim(),
      actor: 'amanda_follow_up_picker'
    });
    if (!resDate.ok) {
      sendJson(res, 422, { ok: false, error: { code: resDate.code, message: resDate.message } }, PRIVACY_HEADERS);
      return true;
    }
    verified.tokenRow.consumed_at = new Date().toISOString();
    writeLocalStore(store);

    if ((req.headers['content-type'] || '').includes('application/json') || wantsJson) {
      sendJson(res, 200, { ok: true, data: resDate }, PRIVACY_HEADERS);
      return true;
    }
    res.writeHead(200, { ...PRIVACY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      renderMobileCardHtml({
        title: 'Follow-Up Scheduled',
        heading: 'Seguimiento agendado',
        message: `We will remind you on ${resDate.follow_up_date} at 2:15 p.m. Costa Rica time.`
      })
    );
    return true;
  }

  // POST /api/alerts/trial-date
  if (pathname === '/api/alerts/trial-date' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, PRIVACY_HEADERS);
      return true;
    }
    const store = ensureLocalStore();
    const verified = verifyActionToken(store, String(body.token || ''), sessionSecret, 'set_trial_date');
    if (!verified.ok) {
      sendJson(res, 400, { ok: false, error: { code: 'INVALID_TOKEN', message: 'Trial date token is invalid or expired.' } }, privacyHeadersOrFallback());
      return true;
    }
    const start = String(body.trial_start_date || '').trim();
    const end = String(body.trial_end_date || start).trim();
    const resTrial = applyTrialDatesFromAlert(store, {
      familyId: verified.payload.family_id,
      trialStartDate: start,
      trialEndDate: end,
      actor: 'amanda_trial_picker'
    });
    if (!resTrial.ok) {
      sendJson(res, 422, { ok: false, error: { code: resTrial.code, message: resTrial.message } }, PRIVACY_HEADERS);
      return true;
    }
    verified.tokenRow.consumed_at = new Date().toISOString();
    writeLocalStore(store);

    if ((req.headers['content-type'] || '').includes('application/json') || wantsJson) {
      sendJson(res, 200, { ok: true, data: resTrial }, PRIVACY_HEADERS);
      return true;
    }
    res.writeHead(200, { ...PRIVACY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      renderMobileCardHtml({
        title: 'Trial Scheduled',
        heading: 'Fechas de Trial guardadas',
        message: `Trial set for ${resTrial.trial_start_date} to ${resTrial.trial_end_date}. Post-trial alert armed for 2:15 p.m.`
      })
    );
    return true;
  }

  return false;
}

function privacyHeadersOrFallback() {
  return PRIVACY_HEADERS;
}

module.exports = {
  handleAlertRoutes
};
