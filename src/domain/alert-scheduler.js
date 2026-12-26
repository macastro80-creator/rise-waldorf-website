/**
 * RISE Waldorf School (crwaldorf.org) — Proactive Post-2:00 p.m. 1-Click Alert Engine
 * Anchored to `America/Costa_Rica` (UTC-6, no DST).
 *
 * Implements:
 *  - Sacred Teaching Window guard (outbound staff alert emails dispatch strictly >= 14:00 CR)
 *  - Single-use SHA-256 hashed HMAC-SHA256 action tokens (`action_tokens`)
 *  - Visit confirmation 1-click triage (`visited`, `reschedule`, `no_show`, discards)
 *  - 4-option post-trial 1-click triage (`enrolled`, `in_conversation`, `discarded_by_family`, `discarded_by_school`)
 *  - 60-second `[ Deshacer (Undo) ]` grace window cancelling queued outbox emails & restoring state
 *
 * Governed by: FR-17, NFR-5, NFR-7, AD-6, AR-6.
 */

'use strict';

const crypto = require('node:crypto');
const { isValidIsoDate } = require('./age-grade-calculator.js');
const {
  SALES_LOTS_EMAIL,
  COMMUNITY_LOTS_URL,
  enqueueStaffNotification,
  buildLotLeadPayload
} = require('./lot-router.js');
const {
  DEFAULT_CALENDLY_URL,
  renderLetterForFamily
} = require('./letters-engine.js');

const DEFAULT_SECRET = process.env.HUB_SESSION_SECRET || 'rws-crwaldorf-hmac-secret-2026-santa-elena';
const CR_OFFSET_MS = -6 * 3600 * 1000; // America/Costa_Rica is fixed UTC-6 (no DST)
const AMANDA_EMAIL = 'amanda@crwaldorf.org';
const ANASTASIA_EMAIL = 'anastasia@crwaldorf.org';
const JAKY_EMAIL = 'jakelinj@crwaldorf.org';

const VALID_VISIT_ACTIONS = new Set([
  'visited',
  'reschedule',
  'no_show',
  'discarded_by_family',
  'discarded_by_school'
]);

const VALID_TRIAL_ACTIONS = new Set([
  'enrolled',
  'in_conversation',
  'discarded_by_family',
  'discarded_by_school'
]);

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

function getCostaRicaParts(date = new Date()) {
  const dt = date instanceof Date ? date : new Date(date);
  const shifted = new Date(dt.getTime() + CR_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    dayOfWeek: shifted.getUTCDay(), // 0 = Sun, 4 = Thu
    isoDate: `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`
  };
}

function getCostaRicaDateIso(now = new Date()) {
  return getCostaRicaParts(now).isoDate;
}

function isAfterTwoPmCostaRica(now = new Date()) {
  return getCostaRicaParts(now).hour >= 14;
}

function toCostaRica1415Iso(isoDate) {
  if (!isValidIsoDate(isoDate)) return null;
  // 14:15 America/Costa_Rica (UTC-6) === 20:15:00.000Z
  return `${isoDate.trim()}T20:15:00.000Z`;
}

function addDaysIso(isoDate, days) {
  const base = isValidIsoDate(isoDate) ? `${isoDate}T12:00:00.000Z` : new Date().toISOString();
  const dt = new Date(Date.parse(base) + Number(days) * 86400 * 1000);
  return dt.toISOString().slice(0, 10);
}

function issueActionToken(store, { familyId, actionCategory, actionValue = '', expiresInHours = 168, metadata = null, now = new Date() }, secret = DEFAULT_SECRET) {
  store.action_tokens = Array.isArray(store.action_tokens) ? store.action_tokens : [];
  const nowMs = now instanceof Date ? now.getTime() : Date.now();
  const expiresAtIso = new Date(nowMs + Math.max(0.01, Number(expiresInHours) || 168) * 3600 * 1000).toISOString();
  const jti = crypto.randomUUID();
  const payload = {
    jti,
    family_id: familyId,
    action_category: actionCategory,
    action_value: actionValue,
    iat: nowMs,
    exp: nowMs + Math.max(0.01, Number(expiresInHours) || 168) * 3600 * 1000
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const rawToken = `${payloadB64}.${sig}`;
  const tokenHash = hashToken(rawToken);

  const tokenRow = {
    id: jti,
    token_hash: tokenHash,
    family_id: familyId,
    action_category: actionCategory,
    action_value: actionValue,
    metadata_json: metadata || null,
    expires_at: expiresAtIso,
    consumed_at: null,
    created_at: new Date(nowMs).toISOString()
  };
  store.action_tokens.push(tokenRow);
  return { token: rawToken, tokenRow };
}

function verifyActionToken(store, rawToken, secret = DEFAULT_SECRET, expectedCategory = null, now = new Date()) {
  if (!rawToken || typeof rawToken !== 'string' || !rawToken.includes('.')) {
    return { ok: false, reason: 'invalid' };
  }
  const parts = rawToken.split('.');
  if (parts.length !== 2) return { ok: false, reason: 'invalid' };
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return { ok: false, reason: 'invalid' };

  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, reason: 'invalid' };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch (_) {
    return { ok: false, reason: 'invalid' };
  }

  if (!payload || !payload.jti || !payload.family_id || !payload.action_category) {
    return { ok: false, reason: 'invalid' };
  }
  if (expectedCategory && payload.action_category !== expectedCategory) {
    return { ok: false, reason: 'invalid' };
  }

  store.action_tokens = Array.isArray(store.action_tokens) ? store.action_tokens : [];
  const tokenHash = hashToken(rawToken);
  const tokenRow = store.action_tokens.find((t) => t && t.token_hash === tokenHash);
  if (!tokenRow) return { ok: false, reason: 'invalid' };

  if (tokenRow.consumed_at) {
    return { ok: false, reason: 'already_consumed', tokenRow, payload };
  }

  const nowMs = now instanceof Date ? now.getTime() : Date.now();
  const expiresMs = Date.parse(tokenRow.expires_at || '');
  if (Number.isFinite(expiresMs) && nowMs > expiresMs) {
    return { ok: false, reason: 'expired', tokenRow, payload };
  }

  return { ok: true, tokenRow, payload };
}

function evaluatePendingAlerts(store, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const nowMs = now.getTime();
  const todayCR = getCostaRicaDateIso(now);

  const families = Array.isArray(store.families) ? store.families : [];
  const allChildren = Array.isArray(store.family_children) ? store.family_children : [];
  const allFeedbacks = Array.isArray(store.visit_feedbacks) ? store.visit_feedbacks : [];
  const allObservations = Array.isArray(store.teacher_observations) ? store.teacher_observations : [];

  const pending = [];

  for (const family of families) {
    if (!family || family.admissions_alerts_halted) continue;
    const status = family.status || 'new';
    const nextAlertMs = family.next_alert_at ? Date.parse(family.next_alert_at) : NaN;
    const snoozedInFuture = Number.isFinite(nextAlertMs) && nextAlertMs > nowMs;
    const createdMs = Date.parse(family.created_at || '');
    const past72h = Number.isFinite(createdMs) && nowMs - createdMs >= 72 * 3600 * 1000;

    const children = allChildren.filter((c) => c && c.family_id === family.id);
    const feedbacks = allFeedbacks
      .filter((fb) => fb && fb.family_id === family.id)
      .sort((a, b) => Date.parse(b.submitted_at || 0) - Date.parse(a.submitted_at || 0));
    const observations = allObservations
      .filter((ob) => ob && ob.family_id === family.id)
      .sort((a, b) => Date.parse(b.submitted_at || 0) - Date.parse(a.submitted_at || 0));

    if (status === 'new' || status === 'visit_scheduled') {
      const visitDue =
        Boolean(family.tentative_visit_date && family.tentative_visit_date <= todayCR) &&
        !snoozedInFuture;
      const alertDueBySchedule = Number.isFinite(nextAlertMs) && nextAlertMs <= nowMs;
      const fallback72h = past72h && !snoozedInFuture;

      if (visitDue || alertDueBySchedule || fallback72h) {
        pending.push({
          id: `visit_confirm:${family.id}`,
          family_id: family.id,
          reference_code: family.reference_code,
          parent_names: family.parent_names,
          email: family.email,
          whatsapp_phone: family.whatsapp_phone,
          preferred_locale: family.preferred_locale || 'en',
          intentions: Array.isArray(family.intentions) ? family.intentions : [],
          status,
          tentative_visit_date: family.tentative_visit_date || null,
          next_alert_at: family.next_alert_at || null,
          action_category: 'visit_confirm',
          prompt:
            family.preferred_locale === 'es'
              ? `¿La familia ${family.parent_names} ya visitó la escuela?`
              : `Did the ${family.parent_names} family visit RISE?`,
          children: children.map((c) => ({
            id: c.id,
            child_name: c.child_name,
            birth_date: c.birth_date,
            estimated_grade_label: c.estimated_grade_label,
            is_future_grade_waitlist: Boolean(c.is_future_grade_waitlist),
            allergies_dietary: c.allergies_dietary || null
          })),
          visit_feedbacks: feedbacks,
          teacher_observations: observations,
          options: [
            { value: 'visited', label_es: 'Sí, ya visitaron', label_en: 'Yes, they visited' },
            { value: 'reschedule', label_es: 'Aún no / Reprogramaron', label_en: 'Not yet / Rescheduled' },
            { value: 'no_show', label_es: 'No asistieron', label_en: 'No-show' },
            { value: 'discarded_by_family', label_es: 'La familia descartó la escuela', label_en: 'Family declined' },
            { value: 'discarded_by_school', label_es: 'La escuela descartó el ingreso', label_en: 'School declined' }
          ]
        });
      }
    } else if (status === 'in_trial') {
      const trialEndDue =
        Boolean(family.trial_end_date && family.trial_end_date <= todayCR) && !snoozedInFuture;
      const alertDueBySchedule = Number.isFinite(nextAlertMs) && nextAlertMs <= nowMs;

      if (trialEndDue || alertDueBySchedule) {
        const childNames = children.map((c) => c.child_name).filter(Boolean).join(' & ') || family.parent_names;
        pending.push({
          id: `trial_outcome:${family.id}`,
          family_id: family.id,
          reference_code: family.reference_code,
          parent_names: family.parent_names,
          email: family.email,
          whatsapp_phone: family.whatsapp_phone,
          preferred_locale: family.preferred_locale || 'en',
          intentions: Array.isArray(family.intentions) ? family.intentions : [],
          status,
          trial_start_date: family.trial_start_date || null,
          trial_end_date: family.trial_end_date || null,
          next_alert_at: family.next_alert_at || null,
          action_category: 'trial_outcome',
          prompt:
            family.preferred_locale === 'es'
              ? `¿Cómo concluyó el Trial de ${childNames}?`
              : `How did ${childNames}'s Two-Day Trial conclude?`,
          children: children.map((c) => ({
            id: c.id,
            child_name: c.child_name,
            birth_date: c.birth_date,
            estimated_grade_label: c.estimated_grade_label,
            assigned_grade_id: c.assigned_grade_id || null,
            allergies_dietary: c.allergies_dietary || null
          })),
          visit_feedbacks: feedbacks,
          teacher_observations: observations,
          options: [
            { value: 'enrolled', label_es: 'Se inscribe', label_en: 'Enroll' },
            { value: 'in_conversation', label_es: 'Sigue en conversación', label_en: 'Still in conversation' },
            { value: 'discarded_by_family', label_es: 'La familia descartó la escuela', label_en: 'Family declined' },
            { value: 'discarded_by_school', label_es: 'La escuela descartó el ingreso', label_en: 'School declined' }
          ]
        });
      }
    }
  }

  return pending;
}

function buildAlertEmailHtml(alert, optionLinks) {
  const buttonsHtml = optionLinks
    .map(
      (opt) =>
        `<a href="${opt.url}" style="display:inline-block;margin:6px 8px 6px 0;padding:12px 18px;border-radius:999px;background:#405747;color:#F4EFE4;text-decoration:none;font-family:Inter,sans-serif;font-weight:600;min-height:48px;">${opt.label_en} / ${opt.label_es}</a>`
    )
    .join('\n');

  const obsSummary =
    alert.teacher_observations && alert.teacher_observations.length > 0
      ? `<p><strong>Teacher Observation:</strong> ${alert.teacher_observations[0].teacher_name} — ${JSON.stringify(alert.teacher_observations[0].observation_jsonb || {})}</p>`
      : '';
  const fbSummary =
    alert.visit_feedbacks && alert.visit_feedbacks.length > 0
      ? `<p><strong>Family Feedback:</strong> ${alert.visit_feedbacks[0].experience_reflection || ''} ${alert.visit_feedbacks[0].children_impression || ''}</p>`
      : '';

  return `<div style="background:#ECE2CE;border:2px solid #C89B58;border-radius:14px;padding:24px;font-family:Inter,sans-serif;color:#233026;">
  <h2 style="font-family:'Cormorant Garamond',Georgia,serif;margin-top:0;">${alert.prompt}</h2>
  <p>Family: <strong>${alert.parent_names}</strong> (${alert.reference_code}) · ${alert.email}</p>
  ${obsSummary}
  ${fbSummary}
  <div style="margin-top:16px;">${buttonsHtml}</div>
</div>`;
}

function dispatchPostTwoPmAlertEmails(store, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const secret = options.secret || DEFAULT_SECRET;
  const siteBaseUrl = (options.siteBaseUrl || 'https://crwaldorf.org').replace(/\/$/, '');

  // Hard Sacred Teaching Window guard (NFR-5): never send staff alert emails before 14:00 Costa Rica
  if (!isAfterTwoPmCostaRica(now)) {
    return {
      skipped: true,
      reason: 'sacred_teaching_window_before_1400_cr',
      costa_rica_time: getCostaRicaParts(now),
      dispatchedCount: 0,
      jobs: []
    };
  }

  const todayCR = getCostaRicaDateIso(now);
  const pending = evaluatePendingAlerts(store, { now });
  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];

  const jobs = [];
  for (const alert of pending) {
    // Deduplicate: do not resend same alert email batch more than once per Costa Rica day
    const alreadyQueuedToday = store.outbox_jobs.some(
      (j) =>
        j &&
        j.job_type === 'staff_1click_alert' &&
        j.family_id === alert.family_id &&
        j.payload &&
        j.payload.action_category === alert.action_category &&
        j.payload.alert_date_cr === todayCR
    );
    if (alreadyQueuedToday) continue;

    const optionLinks = alert.options.map((opt) => {
      const { token } = issueActionToken(
        store,
        {
          familyId: alert.family_id,
          actionCategory: alert.action_category,
          actionValue: opt.value,
          expiresInHours: 168,
          now
        },
        secret
      );
      return {
        ...opt,
        token,
        url: `${siteBaseUrl}/api/alerts/act?token=${encodeURIComponent(token)}`
      };
    });

    const job = enqueueStaffNotification(store, {
      jobType: 'staff_1click_alert',
      recipients: [options.directorEmail || AMANDA_EMAIL],
      subject:
        alert.action_category === 'trial_outcome'
          ? `[RISE Post-Trial 1-Click] ${alert.prompt}`
          : `[RISE Visit Check 1-Click] ${alert.prompt}`,
      familyId: alert.family_id,
      payload: {
        action_category: alert.action_category,
        alert_date_cr: todayCR,
        prompt: alert.prompt,
        reference_code: alert.reference_code,
        parent_names: alert.parent_names,
        children: alert.children,
        teacher_observations: alert.teacher_observations,
        visit_feedbacks: alert.visit_feedbacks,
        option_links: optionLinks,
        html: buildAlertEmailHtml(alert, optionLinks)
      }
    });
    jobs.push(job);
  }

  return {
    skipped: false,
    reason: null,
    costa_rica_time: getCostaRicaParts(now),
    dispatchedCount: jobs.length,
    jobs
  };
}

function executeAlertAction(store, params = {}) {
  const {
    familyId,
    actionCategory,
    actionValue,
    actor = 'amanda_1click',
    tokenRow = null,
    secret = DEFAULT_SECRET,
    now = new Date(),
    archiveReason = null,
    siteConfig = null
  } = params;

  const nowDate = now instanceof Date ? now : new Date(now);
  const nowMs = nowDate.getTime();
  const nowIso = nowDate.toISOString();
  const deliverAfterIso = new Date(nowMs + 60 * 1000).toISOString(); // 60s Undo grace window

  store.families = Array.isArray(store.families) ? store.families : [];
  store.family_children = Array.isArray(store.family_children) ? store.family_children : [];
  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
  store.letter_deliveries = Array.isArray(store.letter_deliveries) ? store.letter_deliveries : [];
  store.aspirational_letters = Array.isArray(store.aspirational_letters) ? store.aspirational_letters : [];

  const family = store.families.find((f) => f && f.id === familyId);
  if (!family) {
    return { ok: false, code: 'FAMILY_NOT_FOUND', message: 'Family record not found.' };
  }

  if (actionCategory === 'visit_confirm' && !VALID_VISIT_ACTIONS.has(actionValue)) {
    return { ok: false, code: 'INVALID_ACTION', message: `Unsupported visit action: ${actionValue}` };
  }
  if (actionCategory === 'trial_outcome' && !VALID_TRIAL_ACTIONS.has(actionValue)) {
    return { ok: false, code: 'INVALID_ACTION', message: `Unsupported trial action: ${actionValue}` };
  }
  if (actionCategory !== 'visit_confirm' && actionCategory !== 'trial_outcome') {
    return { ok: false, code: 'INVALID_CATEGORY', message: `Unsupported alert category: ${actionCategory}` };
  }

  const children = store.family_children.filter((c) => c && c.family_id === family.id);
  const locale = family.preferred_locale === 'es' ? 'es' : 'en';
  const intentions = Array.isArray(family.intentions) ? family.intentions : [];
  const wantsLots = intentions.includes('community_lots');
  const calendlyUrl =
    (siteConfig && siteConfig.external_links && siteConfig.external_links.director_calendly_url) ||
    DEFAULT_CALENDLY_URL;

  // Snapshot state for 60-second undo
  const previousSnapshot = {
    status: family.status,
    next_alert_at: family.next_alert_at || null,
    archive_reason: family.archive_reason || null,
    admissions_alerts_halted: Boolean(family.admissions_alerts_halted),
    child_grades: children.map((c) => ({
      child_id: c.id,
      assigned_grade_id: c.assigned_grade_id || null
    })),
    cancelled_delivery_ids: []
  };

  const queuedJobIds = [];
  let createdFeedbackTokenId = null;
  let followUpDateToken = null;
  let setTrialDateToken = null;
  let feedbackUrl = null;
  let eventType = 'alert_action_taken';
  let summaryEs = '';
  let summaryEn = '';

  const todayCR = getCostaRicaDateIso(nowDate);

  if (actionCategory === 'visit_confirm' && actionValue === 'visited') {
    family.status = 'visited';
    family.updated_at = nowIso;
    eventType = 'visit_confirmed_1click';

    const fbTokenIssued = issueActionToken(
      store,
      {
        familyId: family.id,
        actionCategory: 'visit_feedback',
        actionValue: 'submit',
        expiresInHours: 720, // 30 days
        now: nowDate
      },
      secret
    );
    createdFeedbackTokenId = fbTokenIssued.tokenRow.id;
    feedbackUrl =
      locale === 'es'
        ? `/es/visit/feedback/?token=${encodeURIComponent(fbTokenIssued.token)}`
        : `/visit/feedback/?token=${encodeURIComponent(fbTokenIssued.token)}`;

    const postVisitLetter = store.aspirational_letters.find(
      (l) => l && (Number(l.slot_number) === 99 || l.festival_milestone === 'post_visit')
    );
    let subject =
      locale === 'es'
        ? 'Gracias por visitar RISE Waldorf School'
        : 'Thank you for visiting RISE Waldorf School';
    let bodyMarkdown =
      locale === 'es'
        ? `Gracias por visitarnos. Compartan su reflexión aquí: ${feedbackUrl}`
        : `Thank you for visiting RISE. Share your brief reflection here: ${feedbackUrl}`;

    if (postVisitLetter) {
      const rendered = renderLetterForFamily(postVisitLetter, family, children, {
        feedbackToken: fbTokenIssued.token,
        calendlyUrl,
        siteBaseUrl: (siteConfig && siteConfig.domain) || 'https://crwaldorf.org'
      });
      subject = rendered.subject;
      bodyMarkdown = rendered.body_markdown;
    }

    const postVisitJob = enqueueStaffNotification(store, {
      jobType: 'post_visit_email',
      recipients: [family.email],
      cc: [ANASTASIA_EMAIL, AMANDA_EMAIL],
      subject,
      familyId: family.id,
      deliverAfter: deliverAfterIso,
      payload: {
        locale,
        feedback_url: feedbackUrl,
        feedback_token: fbTokenIssued.token,
        body_markdown: bodyMarkdown,
        calendly_url: calendlyUrl
      }
    });
    queuedJobIds.push(postVisitJob.id);

    if (wantsLots) {
      const salesJob = enqueueStaffNotification(store, {
        jobType: 'lot_lead_visit_completed',
        recipients: [SALES_LOTS_EMAIL],
        subject: `[RISE Lots Update] Family completed school visit — ${family.parent_names} (${family.reference_code})`,
        familyId: family.id,
        deliverAfter: deliverAfterIso,
        payload: {
          ...buildLotLeadPayload(family, children, store.school_grades),
          event: 'visit_completed'
        }
      });
      queuedJobIds.push(salesJob.id);
    }

    const trialDateIssued = issueActionToken(
      store,
      {
        familyId: family.id,
        actionCategory: 'set_trial_date',
        actionValue: 'open',
        expiresInHours: 168,
        now: nowDate
      },
      secret
    );
    setTrialDateToken = trialDateIssued.token;

    summaryEn = `Marked ${family.parent_names} as Visited. Post-visit email queued (CC Anastasia & Amanda) with feedback link.`;
    summaryEs = `Se marcó a ${family.parent_names} como Visitó la Escuela. Correo Post-Visita programado (CC Anastasia y Amanda) con enlace de feedback.`;
  } else if (actionCategory === 'visit_confirm' && actionValue === 'reschedule') {
    const snoozeDate = addDaysIso(todayCR, 3);
    family.next_alert_at = toCostaRica1415Iso(snoozeDate);
    family.updated_at = nowIso;
    eventType = 'visit_rescheduled';
    summaryEn = `Snoozed alert for ${family.parent_names}. We will check in again in 3 days (${snoozeDate} at 2:15 p.m.).`;
    summaryEs = `Alerta pospuesta para ${family.parent_names}. Volveremos a preguntar en 3 días (${snoozeDate} a las 2:15 p. m.).`;
  } else if (actionCategory === 'visit_confirm' && actionValue === 'no_show') {
    const snoozeDate = addDaysIso(todayCR, 3);
    family.next_alert_at = toCostaRica1415Iso(snoozeDate);
    family.updated_at = nowIso;
    eventType = 'visit_no_show';

    const rescheduleJob = enqueueStaffNotification(store, {
      jobType: 'visit_no_show_reschedule',
      recipients: [family.email],
      cc: [JAKY_EMAIL],
      subject:
        locale === 'es'
          ? '¡Te extrañamos hoy en RISE Waldorf School! Reprogramemos tu visita'
          : 'We missed you at RISE Waldorf School — let us reschedule your visit',
      familyId: family.id,
      deliverAfter: deliverAfterIso,
      payload: {
        locale,
        parent_names: family.parent_names,
        visit_url: locale === 'es' ? '/es/visit/' : '/visit/',
        calendly_url: calendlyUrl
      }
    });
    queuedJobIds.push(rescheduleJob.id);

    summaryEn = `Recorded no-show for ${family.parent_names}. Warm rescheduling email queued.`;
    summaryEs = `Se registró ausencia de ${family.parent_names}. Correo cálido de reprogramación en cola.`;
  } else if (actionCategory === 'trial_outcome' && actionValue === 'enrolled') {
    family.status = 'enrolled';
    family.admissions_alerts_halted = true;
    family.updated_at = nowIso;
    eventType = 'trial_enrolled';

    for (const child of children) {
      if (!child.assigned_grade_id && child.estimated_grade_id) {
        child.assigned_grade_id = child.estimated_grade_id;
      }
    }

    summaryEn = `${family.parent_names} enrolled! Children moved to Section 2 (Enrolled by Grade).`;
    summaryEs = `¡${family.parent_names} se inscribe! Los niños pasaron a la Sección 2 (En la Escuela por Grados).`;
  } else if (actionCategory === 'trial_outcome' && actionValue === 'in_conversation') {
    family.updated_at = nowIso;
    eventType = 'trial_in_conversation';

    const followUpIssued = issueActionToken(
      store,
      {
        familyId: family.id,
        actionCategory: 'follow_up_date',
        actionValue: 'pick',
        expiresInHours: 168,
        now: nowDate
      },
      secret
    );
    followUpDateToken = followUpIssued.token;

    summaryEn = `Choose the exact follow-up date for ${family.parent_names}.`;
    summaryEs = `Elige únicamente la fecha del próximo recordatorio para ${family.parent_names}.`;
  } else if (actionValue === 'discarded_by_family' || actionValue === 'discarded_by_school') {
    family.status = actionValue;
    family.archive_reason =
      archiveReason ||
      (actionValue === 'discarded_by_family'
        ? 'Family declined admission'
        : 'School declined admission');
    family.admissions_alerts_halted = true;
    family.updated_at = nowIso;
    eventType = actionValue;

    for (const delivery of store.letter_deliveries) {
      if (delivery && delivery.family_id === family.id && delivery.delivery_status === 'scheduled') {
        delivery.delivery_status = 'cancelled';
        previousSnapshot.cancelled_delivery_ids.push(delivery.id);
      }
    }

    if (wantsLots) {
      const salesDiscardJob = enqueueStaffNotification(store, {
        jobType: 'lot_lead_discarded',
        recipients: [SALES_LOTS_EMAIL],
        subject: `[RISE Lots Update] Admissions closed (${actionValue}) — ${family.parent_names} (${family.reference_code})`,
        familyId: family.id,
        deliverAfter: deliverAfterIso,
        payload: {
          ...buildLotLeadPayload(family, children, store.school_grades),
          event: actionValue,
          archive_reason: family.archive_reason
        }
      });
      queuedJobIds.push(salesDiscardJob.id);
    }

    summaryEn = `Archived ${family.parent_names} (${actionValue}). All future admissions alerts and letters halted.`;
    summaryEs = `Se archivó a ${family.parent_names} (${actionValue}). Todas las alertas y cartas futuras fueron detenidas.`;
  }

  if (tokenRow) {
    tokenRow.consumed_at = nowIso;
  }

  store.admissions_events.push({
    id: crypto.randomUUID(),
    family_id: family.id,
    event_type: eventType,
    actor,
    metadata_json: {
      action_category: actionCategory,
      action_value: actionValue,
      previous_status: previousSnapshot.status,
      queued_job_ids: queuedJobIds,
      community_lots_url: wantsLots ? COMMUNITY_LOTS_URL : null
    },
    occurred_at: nowIso
  });

  // Issue 60-second Undo token (0.0167h = 60s)
  const undoIssued = issueActionToken(
    store,
    {
      familyId: family.id,
      actionCategory: 'undo_alert',
      actionValue: actionValue,
      expiresInHours: 1 / 60, // 60 seconds
      metadata: {
        previous_snapshot: previousSnapshot,
        queued_job_ids: queuedJobIds,
        consumed_token_id: tokenRow ? tokenRow.id : null,
        created_feedback_token_id: createdFeedbackTokenId
      },
      now: nowDate
    },
    secret
  );

  return {
    ok: true,
    family_id: family.id,
    action_category: actionCategory,
    action_value: actionValue,
    new_status: family.status,
    admissions_alerts_halted: Boolean(family.admissions_alerts_halted),
    next_alert_at: family.next_alert_at || null,
    summary_en: summaryEn,
    summary_es: summaryEs,
    feedback_url: feedbackUrl,
    set_trial_date_token: setTrialDateToken,
    follow_up_date_token: followUpDateToken,
    queued_job_ids: queuedJobIds,
    undo_token: undoIssued.token,
    undo_expires_at: undoIssued.tokenRow.expires_at
  };
}

function undoAlertAction(store, undoRawToken, secret = DEFAULT_SECRET, now = new Date()) {
  const verified = verifyActionToken(store, undoRawToken, secret, 'undo_alert', now);
  if (!verified.ok) {
    return { ok: false, reason: verified.reason };
  }

  const meta = (verified.tokenRow && verified.tokenRow.metadata_json) || {};
  const prev = meta.previous_snapshot;
  const family = (store.families || []).find((f) => f && f.id === verified.payload.family_id);
  if (!family || !prev) {
    return { ok: false, reason: 'invalid' };
  }

  const nowIso = (now instanceof Date ? now : new Date(now)).toISOString();

  // Cancel queued outbox jobs inside 60s grace window
  let cancelledJobs = 0;
  const jobIds = Array.isArray(meta.queued_job_ids) ? meta.queued_job_ids : [];
  for (const job of store.outbox_jobs || []) {
    if (job && jobIds.includes(job.id) && job.status === 'pending') {
      job.status = 'cancelled';
      job.cancelled_at = nowIso;
      cancelledJobs += 1;
    }
  }

  // Restore family state
  family.status = prev.status;
  family.next_alert_at = prev.next_alert_at;
  family.archive_reason = prev.archive_reason;
  family.admissions_alerts_halted = prev.admissions_alerts_halted;
  family.updated_at = nowIso;

  // Restore children assigned grades
  for (const cg of prev.child_grades || []) {
    const child = (store.family_children || []).find((c) => c && c.id === cg.child_id);
    if (child) child.assigned_grade_id = cg.assigned_grade_id;
  }

  // Restore cancelled letter deliveries
  for (const dId of prev.cancelled_delivery_ids || []) {
    const del = (store.letter_deliveries || []).find((d) => d && d.id === dId);
    if (del && del.delivery_status === 'cancelled') {
      del.delivery_status = 'scheduled';
    }
  }

  // Clear consumed_at on original action token so link works again
  if (meta.consumed_token_id) {
    const orig = (store.action_tokens || []).find((t) => t && t.id === meta.consumed_token_id);
    if (orig) orig.consumed_at = null;
  }

  // Invalidate any newly generated feedback token if undone
  if (meta.created_feedback_token_id) {
    const fbTok = (store.action_tokens || []).find((t) => t && t.id === meta.created_feedback_token_id);
    if (fbTok) fbTok.consumed_at = nowIso;
  }

  verified.tokenRow.consumed_at = nowIso;

  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
  store.admissions_events.push({
    id: crypto.randomUUID(),
    family_id: family.id,
    event_type: 'alert_action_undone',
    actor: 'amanda_undo',
    metadata_json: {
      restored_status: prev.status,
      cancelled_jobs: cancelledJobs
    },
    occurred_at: nowIso
  });

  return {
    ok: true,
    family_id: family.id,
    restored_status: prev.status,
    cancelled_jobs: cancelledJobs
  };
}

function applyFollowUpDate(store, { familyId, followUpDate, actor = 'amanda_1click', now = new Date() }) {
  if (!isValidIsoDate(followUpDate)) {
    return { ok: false, code: 'INVALID_DATE', message: 'Valid YYYY-MM-DD follow-up date required.' };
  }
  const family = (store.families || []).find((f) => f && f.id === familyId);
  if (!family) return { ok: false, code: 'FAMILY_NOT_FOUND', message: 'Family not found.' };

  const nowIso = (now instanceof Date ? now : new Date(now)).toISOString();
  family.next_alert_at = toCostaRica1415Iso(followUpDate);
  family.updated_at = nowIso;

  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
  store.admissions_events.push({
    id: crypto.randomUUID(),
    family_id: family.id,
    event_type: 'follow_up_date_scheduled',
    actor,
    metadata_json: {
      follow_up_date: followUpDate,
      next_alert_at: family.next_alert_at
    },
    occurred_at: nowIso
  });

  return {
    ok: true,
    family_id: family.id,
    follow_up_date: followUpDate,
    next_alert_at: family.next_alert_at
  };
}

function applyTrialDatesFromAlert(store, { familyId, trialStartDate, trialEndDate, actor = 'amanda_1click', now = new Date() }) {
  if (!isValidIsoDate(trialStartDate) || !isValidIsoDate(trialEndDate) || trialEndDate < trialStartDate) {
    return { ok: false, code: 'INVALID_DATES', message: 'Valid trial start and end dates (YYYY-MM-DD) required.' };
  }
  const family = (store.families || []).find((f) => f && f.id === familyId);
  if (!family) return { ok: false, code: 'FAMILY_NOT_FOUND', message: 'Family not found.' };

  const nowIso = (now instanceof Date ? now : new Date(now)).toISOString();
  family.status = 'in_trial';
  family.trial_start_date = trialStartDate;
  family.trial_end_date = trialEndDate;
  family.next_alert_at = toCostaRica1415Iso(trialEndDate);
  family.updated_at = nowIso;

  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
  store.admissions_events.push({
    id: crypto.randomUUID(),
    family_id: family.id,
    event_type: 'trial_started',
    actor,
    metadata_json: {
      trial_start_date: trialStartDate,
      trial_end_date: trialEndDate,
      next_alert_at: family.next_alert_at
    },
    occurred_at: nowIso
  });

  return {
    ok: true,
    family_id: family.id,
    status: family.status,
    trial_start_date: trialStartDate,
    trial_end_date: trialEndDate,
    next_alert_at: family.next_alert_at
  };
}

module.exports = {
  AMANDA_EMAIL,
  ANASTASIA_EMAIL,
  JAKY_EMAIL,
  hashToken,
  getCostaRicaParts,
  getCostaRicaDateIso,
  isAfterTwoPmCostaRica,
  toCostaRica1415Iso,
  issueActionToken,
  verifyActionToken,
  evaluatePendingAlerts,
  dispatchPostTwoPmAlertEmails,
  executeAlertAction,
  undoAlertAction,
  applyFollowUpDate,
  applyTrialDatesFromAlert
};
