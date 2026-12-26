/**
 * RISE Waldorf School (crwaldorf.org) — Visit, Application & Unsubscribe HTTP Routes
 * Handles:
 *  - POST /api/visit        (Path A: multi-child visit + lot lead routing + Welcome Letter)
 *  - POST /api/application  (Path B: Two-Day Trial registration + allergies + Calendly handoff)
 *  - GET  /api/unsubscribe  (1-click signed unsubscribe halting monthly rhythm letters)
 *
 * Governed by FR-12, FR-13, FR-14, NFR-2, NFR-3, AR-4, AR-5.
 */

'use strict';

const crypto = require('node:crypto');
const {
  isValidIsoDate,
  assignEstimatedGrade,
  computeInitialNextAlertAt,
  DEFAULT_CUTOFF_DATE
} = require('../../domain/age-grade-calculator.js');
const {
  SALES_LOTS_EMAIL,
  COMMUNITY_LOTS_URL,
  enqueueLotLead,
  enqueueStaffNotification,
  processOutboxQueue
} = require('../../domain/lot-router.js');
const {
  DEFAULT_CALENDLY_URL,
  dispatchWelcomeAndSubscribe,
  handleUnsubscribe
} = require('../../domain/letters-engine.js');

const ALLOWED_INTENTIONS = new Set(['visit_school', 'trial_request', 'community_lots']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COORDINATOR_CONTACT = {
  name: 'Jakelin "Jaky" Jiron Arias',
  email: 'jakelinj@crwaldorf.org',
  phone: '(506) 7011 7892'
};

function sanitizeString(value, maxLen = 2000) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
}

function escapeHtmlText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isFutureDate(isoDate) {
  if (!isValidIsoDate(isoDate)) return false;
  const todayIso = new Date().toISOString().slice(0, 10);
  return isoDate > todayIso;
}

function normalizeChildrenInput(rawChildren) {
  if (Array.isArray(rawChildren)) return rawChildren;
  if (typeof rawChildren === 'string') {
    try {
      const parsed = JSON.parse(rawChildren);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }
  return [];
}

function normalizeIntentionsInput(rawIntentions) {
  let list = [];
  if (Array.isArray(rawIntentions)) {
    list = rawIntentions;
  } else if (typeof rawIntentions === 'string' && rawIntentions.trim()) {
    list = rawIntentions.split(',');
  }
  const unique = [];
  for (const item of list) {
    const clean = sanitizeString(item, 64);
    if (clean && !unique.includes(clean)) unique.push(clean);
  }
  return unique;
}

function checkAntiSpam(body) {
  const honeypot = sanitizeString(body.website_url, 200);
  if (honeypot.length > 0) {
    return {
      ok: false,
      status: 422,
      code: 'SPAM_HONEYPOT',
      message: 'Spam check failed: honeypot field must be empty.'
    };
  }
  const elapsedMs = body.elapsed_ms !== undefined ? Number(body.elapsed_ms) : 2500;
  if (!Number.isFinite(elapsedMs) || elapsedMs < 2000) {
    return {
      ok: false,
      status: 422,
      code: 'SPAM_DWELL_TIME',
      message: 'Form submitted too quickly (minimum 2000ms interaction window).'
    };
  }
  return { ok: true };
}

function ensureEpic2Collections(store) {
  store.families = Array.isArray(store.families) ? store.families : [];
  store.family_children = Array.isArray(store.family_children) ? store.family_children : [];
  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
  store.aspirational_letters = Array.isArray(store.aspirational_letters) ? store.aspirational_letters : [];
  store.letter_deliveries = Array.isArray(store.letter_deliveries) ? store.letter_deliveries : [];
  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];
  store.action_tokens = Array.isArray(store.action_tokens) ? store.action_tokens : [];
  store.school_grades = Array.isArray(store.school_grades) ? store.school_grades : [];
}

function buildPublicChildSummary(child) {
  return {
    id: child.id,
    child_name: child.child_name,
    birth_date: child.birth_date,
    calculated_age_years: child.calculated_age_years,
    estimated_grade_id: child.estimated_grade_id,
    estimated_grade_slug: child.estimated_grade_slug,
    estimated_grade_label: child.estimated_grade_label,
    is_future_grade_waitlist: Boolean(child.is_future_grade_waitlist),
    allergies_dietary: child.allergies_dietary || null,
    student_background_notes: child.student_background_notes || null,
    application_completed_at: child.application_completed_at || null
  };
}

function renderUnsubscribeHtml(result) {
  const isEs = result.locale === 'es';
  const homeHref = isEs ? '/es/' : '/';
  const visitHref = isEs ? '/es/visit/' : '/visit/';
  let title;
  let heading;
  let body;

  if (result.ok && result.alreadyUnsubscribed) {
    title = isEs
      ? 'Suscripción ya cancelada — RISE Waldorf School'
      : 'Already Unsubscribed — RISE Waldorf School';
    heading = isEs
      ? 'Ya no recibe nuestras cartas mensuales.'
      : 'You are already unsubscribed.';
    body = isEs
      ? 'Su preferencia ya había sido registrada anteriormente. No enviaremos más cartas mensuales del ritmo escolar a su correo.'
      : 'Your preference was already recorded. No further monthly rhythm letters will be sent to your email address.';
  } else if (result.ok) {
    title = isEs
      ? 'Suscripción cancelada — RISE Waldorf School'
      : 'Unsubscribed — RISE Waldorf School';
    heading = isEs
      ? 'Hemos cancelado sus cartas mensuales.'
      : 'You have been unsubscribed.';
    body = isEs
      ? 'Gracias por haber compartido este tiempo con RISE Waldorf School. No enviaremos más cartas del Ritmo Mensual del Año. Siempre será bienvenido en Santa Elena cuando desee visitarnos.'
      : 'Thank you for walking with RISE Waldorf School. You will no longer receive our Monthly Rhythm of the Year letters. Our doors in Santa Elena remain open whenever your family wishes to visit.';
  } else {
    title = isEs
      ? 'Enlace no válido — RISE Waldorf School'
      : 'Link Not Found — RISE Waldorf School';
    heading = isEs
      ? 'Este enlace de cancelación no es válido.'
      : 'This unsubscribe link is not valid.';
    body = isEs
      ? 'No pudimos verificar este enlace. Si desea dejar de recibir nuestros correos, escríbanos directamente a admissions@crwaldorf.org y lo actualizaremos con gusto.'
      : 'We could not verify this link. If you would like to stop receiving our emails, please write to admissions@crwaldorf.org and we will update your preference right away.';
  }

  return `<!DOCTYPE html>
<html lang="${isEs ? 'es' : 'en'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${escapeHtmlText(title)}</title>
  <link rel="stylesheet" href="/styles/tokens.css" />
  <link rel="stylesheet" href="/styles/base.css" />
  <link rel="stylesheet" href="/styles/components.css" />
</head>
<body>
  <main class="rws-section">
    <div class="rws-container" style="max-width: 680px;">
      <article class="rws-card" style="padding: var(--space-2xl);">
        <span class="rws-eyebrow">RISE Waldorf School · ${isEs ? 'Comunicaciones' : 'Communications'}</span>
        <h1 style="font-size: clamp(2rem, 4vw, 2.75rem); margin-bottom: var(--space-sm);">${escapeHtmlText(heading)}</h1>
        <p>${escapeHtmlText(body)}</p>
        <div style="margin-top: var(--space-lg); display: flex; flex-wrap: wrap; gap: var(--space-sm);">
          <a href="${homeHref}" class="rws-btn rws-btn--primary" style="border-radius: var(--radius-pill);">
            ${isEs ? 'Volver al Inicio' : 'Return Home'}
          </a>
          <a href="${visitHref}" class="rws-btn rws-btn--secondary" style="border-radius: var(--radius-pill);">
            ${isEs ? 'Visitar la Escuela' : 'Visit the School'}
          </a>
        </div>
      </article>
    </div>
  </main>
</body>
</html>`;
}

async function handlePostVisit(req, res, ctx) {
  const { clientIp, checkRateLimit, rateMap, readRequestBody, sendJson, ensureLocalStore, writeLocalStore, generateReferenceCode, sessionSecret, siteConfig, outboxTransport } = ctx;

  const strictRate =
    process.env.STRICT_RATE_LIMIT === '1' || req.headers['x-test-rate-limit'] === '1';
  const maxReqs = strictRate ? 10 : 60;
  if (!checkRateLimit(rateMap, clientIp, maxReqs, 15 * 60 * 1000)) {
    sendJson(res, 429, {
      ok: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many visit requests from this IP. Please try again in 15 minutes.'
      }
    });
    return;
  }

  let body;
  try {
    body = await readRequestBody(req);
  } catch (err) {
    sendJson(res, 400, {
      ok: false,
      error: { code: err.message || 'BAD_REQUEST', message: 'Malformed request body.' }
    });
    return;
  }

  const spamCheck = checkAntiSpam(body);
  if (!spamCheck.ok) {
    sendJson(res, spamCheck.status, {
      ok: false,
      error: { code: spamCheck.code, message: spamCheck.message }
    });
    return;
  }

  const locale = body.locale === 'es' ? 'es' : 'en';
  const parentNames = sanitizeString(body.parent_names, 200);
  const email = sanitizeString(body.email, 200).toLowerCase();
  const whatsappPhone = sanitizeString(body.whatsapp_phone, 80);
  const tentativeVisitDate = sanitizeString(body.tentative_visit_date, 20);
  const notes = sanitizeString(body.notes, 2000);
  const idempotencyKey = sanitizeString(body.idempotency_key, 128) || crypto.randomUUID();

  const rawChildren = normalizeChildrenInput(body.children);
  const intentions = normalizeIntentionsInput(body.intentions);

  const invalidFields = [];
  if (!parentNames) invalidFields.push('parent_names');
  if (!email || !EMAIL_RE.test(email)) invalidFields.push('email');
  if (!whatsappPhone || whatsappPhone.replace(/\D/g, '').length < 6) {
    invalidFields.push('whatsapp_phone');
  }

  if (rawChildren.length < 1) {
    invalidFields.push('children');
  } else {
    rawChildren.forEach((child, idx) => {
      const cName = sanitizeString(child && child.child_name, 160);
      const cDob = sanitizeString(child && child.child_birth_date, 20);
      if (!cName) invalidFields.push(`children[${idx}].child_name`);
      if (!isValidIsoDate(cDob) || isFutureDate(cDob)) {
        invalidFields.push(`children[${idx}].child_birth_date`);
      }
    });
  }

  const validIntentions = intentions.filter((i) => ALLOWED_INTENTIONS.has(i));
  if (validIntentions.length === 0 || validIntentions.length !== intentions.length) {
    invalidFields.push('intentions');
  }

  if (tentativeVisitDate && !isValidIsoDate(tentativeVisitDate)) {
    invalidFields.push('tentative_visit_date');
  }

  if (invalidFields.length > 0) {
    sendJson(res, 422, {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Required fields missing or invalid: ' + invalidFields.join(', '),
        fields: invalidFields
      }
    });
    return;
  }

  const store = ensureLocalStore();
  ensureEpic2Collections(store);

  const existing = store.families.find((f) => f && f.idempotency_key === idempotencyKey);
  if (existing) {
    const existingChildren = store.family_children
      .filter((c) => c && c.family_id === existing.id)
      .map(buildPublicChildSummary);
    sendJson(res, 200, {
      ok: true,
      data: {
        id: existing.id,
        reference_code: existing.reference_code,
        saved_at: existing.created_at,
        deduplicated: true,
        preferred_locale: existing.preferred_locale,
        parent_names: existing.parent_names,
        intentions: existing.intentions,
        children: existingChildren,
        welcome_letter_sent: true,
        lot_lead_queued: Array.isArray(existing.intentions) && existing.intentions.includes('community_lots'),
        lot_lead_sent_at: existing.lot_lead_sent_at || null,
        community_lots_url: COMMUNITY_LOTS_URL,
        calendly_url:
          (siteConfig && siteConfig.external_links && siteConfig.external_links.director_calendly_url) ||
          DEFAULT_CALENDLY_URL
      }
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const familyId = crypto.randomUUID();
  const referenceCode = generateReferenceCode('RWS-2026');
  const cutoffDate =
    store.age_cutoff_date ||
    (siteConfig && siteConfig.age_cutoff_date) ||
    DEFAULT_CUTOFF_DATE;

  const family = {
    id: familyId,
    reference_code: referenceCode,
    idempotency_key: idempotencyKey,
    entry_path: 'visit',
    parent_names: parentNames,
    email,
    whatsapp_phone: whatsappPhone,
    intentions: validIntentions,
    notes: notes || null,
    preferred_locale: locale,
    status: 'new',
    archive_reason: null,
    admissions_alerts_halted: false,
    tentative_visit_date: tentativeVisitDate || null,
    trial_start_date: null,
    trial_end_date: null,
    amanda_interview_completed_at: null,
    visit_approved_at: null,
    invoice_sent_at: null,
    payment_confirmed_at: null,
    payment_confirmed_by: null,
    teachers_notified_at: null,
    kitchen_notified_at: null,
    faculty_agenda_added_at: null,
    day_of_checklist_jsonb: {},
    next_alert_at: computeInitialNextAlertAt(tentativeVisitDate || null, nowIso),
    lot_lead_sent_at: null,
    unsubscribed_at: null,
    created_at: nowIso,
    updated_at: nowIso
  };

  const childRows = rawChildren.map((raw) => {
    const childName = sanitizeString(raw.child_name, 160);
    const birthDate = sanitizeString(raw.child_birth_date, 20);
    const calc = assignEstimatedGrade(birthDate, cutoffDate, store.school_grades);
    return {
      id: crypto.randomUUID(),
      family_id: familyId,
      child_name: childName,
      birth_date: birthDate,
      calculated_age_years: calc.calculated_age_years,
      estimated_grade_id: calc.estimated_grade_id,
      estimated_grade_slug: calc.estimated_grade_slug,
      estimated_grade_label: calc.estimated_grade_label,
      assigned_grade_id: null,
      is_future_grade_waitlist: calc.is_future_grade_waitlist,
      allergies_dietary: null,
      student_background_notes: null,
      application_completed_at: null,
      created_at: nowIso
    };
  });

  store.families.push(family);
  store.family_children.push(...childRows);
  store.admissions_events.push({
    id: crypto.randomUUID(),
    family_id: familyId,
    event_type: 'visit_submitted',
    actor: 'public_visit_form',
    metadata_json: {
      reference_code: referenceCode,
      locale,
      intentions: validIntentions,
      children_count: childRows.length,
      cutoff_date: cutoffDate
    },
    occurred_at: nowIso
  });

  const admissionsRecipients = [
    (siteConfig && siteConfig.contact && siteConfig.contact.admissions_email) || 'admissions@crwaldorf.org',
    (siteConfig && siteConfig.contact && siteConfig.contact.email) || 'jakelinj@crwaldorf.org'
  ];
  enqueueStaffNotification(store, {
    jobType: 'admissions_visit_alert',
    recipients: admissionsRecipients,
    subject: `[RISE Visit] ${parentNames} (${referenceCode})`,
    familyId,
    payload: {
      reference_code: referenceCode,
      parent_names: parentNames,
      email,
      whatsapp_phone: whatsappPhone,
      preferred_locale: locale,
      intentions: validIntentions,
      tentative_visit_date: tentativeVisitDate || null,
      notes: notes || null,
      children: childRows.map(buildPublicChildSummary)
    }
  });

  const wantsLots = validIntentions.includes('community_lots');
  if (wantsLots) {
    enqueueLotLead(store, family, childRows);
  }

  const calendlyUrl =
    (siteConfig && siteConfig.external_links && siteConfig.external_links.director_calendly_url) ||
    DEFAULT_CALENDLY_URL;

  const letterResult = dispatchWelcomeAndSubscribe(store, family, childRows, {
    secret: sessionSecret,
    calendlyUrl,
    siteBaseUrl: (siteConfig && siteConfig.domain) || 'https://crwaldorf.org'
  });

  writeLocalStore(store);

  // Immediately flush outbox so lot_lead_sent_at is stamped well under the <60s SLA
  await processOutboxQueue(ensureLocalStore, writeLocalStore, {
    transport: outboxTransport
  });

  const freshStore = ensureLocalStore();
  const freshFamily = freshStore.families.find((f) => f && f.id === familyId) || family;

  sendJson(res, 200, {
    ok: true,
    data: {
      id: familyId,
      reference_code: referenceCode,
      saved_at: nowIso,
      deduplicated: false,
      preferred_locale: locale,
      parent_names: parentNames,
      intentions: validIntentions,
      tentative_visit_date: tentativeVisitDate || null,
      children: childRows.map(buildPublicChildSummary),
      welcome_letter_sent: Boolean(letterResult.welcomeDelivery),
      monthly_subscription_scheduled: Boolean(letterResult.scheduledDelivery),
      lot_lead_queued: wantsLots,
      lot_lead_recipient: wantsLots ? SALES_LOTS_EMAIL : null,
      lot_lead_sent_at: freshFamily.lot_lead_sent_at || null,
      community_lots_url: COMMUNITY_LOTS_URL,
      calendly_url: calendlyUrl
    }
  });
}

async function handlePostApplication(req, res, ctx) {
  const { clientIp, checkRateLimit, rateMap, readRequestBody, sendJson, ensureLocalStore, writeLocalStore, generateReferenceCode, sessionSecret, siteConfig, outboxTransport } = ctx;

  const strictRate =
    process.env.STRICT_RATE_LIMIT === '1' || req.headers['x-test-rate-limit'] === '1';
  const maxReqs = strictRate ? 10 : 60;
  if (!checkRateLimit(rateMap, clientIp, maxReqs, 15 * 60 * 1000)) {
    sendJson(res, 429, {
      ok: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many application submissions from this IP. Please try again in 15 minutes.'
      }
    });
    return;
  }

  let body;
  try {
    body = await readRequestBody(req);
  } catch (err) {
    sendJson(res, 400, {
      ok: false,
      error: { code: err.message || 'BAD_REQUEST', message: 'Malformed request body.' }
    });
    return;
  }

  const spamCheck = checkAntiSpam(body);
  if (!spamCheck.ok) {
    sendJson(res, spamCheck.status, {
      ok: false,
      error: { code: spamCheck.code, message: spamCheck.message }
    });
    return;
  }

  const locale = body.locale === 'es' ? 'es' : 'en';
  const parentNames = sanitizeString(body.parent_names, 200);
  const email = sanitizeString(body.email, 200).toLowerCase();
  const whatsappPhone = sanitizeString(body.whatsapp_phone, 80);
  const tentativeVisitDate = sanitizeString(body.tentative_visit_date, 20);
  const notes = sanitizeString(body.notes, 2000);
  const wantsLots =
    body.community_lots === true ||
    body.community_lots === 'true' ||
    body.community_lots === 'on' ||
    body.community_lots === '1' ||
    (Array.isArray(body.intentions) && body.intentions.includes('community_lots'));
  const idempotencyKey = sanitizeString(body.idempotency_key, 128) || crypto.randomUUID();
  const rawChildren = normalizeChildrenInput(body.children);

  const invalidFields = [];
  if (!parentNames) invalidFields.push('parent_names');
  if (!email || !EMAIL_RE.test(email)) invalidFields.push('email');
  if (!whatsappPhone || whatsappPhone.replace(/\D/g, '').length < 6) {
    invalidFields.push('whatsapp_phone');
  }

  if (rawChildren.length < 1) {
    invalidFields.push('children');
  } else {
    rawChildren.forEach((child, idx) => {
      const cName = sanitizeString(child && child.child_name, 160);
      const cDob = sanitizeString(child && child.child_birth_date, 20);
      const cAllergies = sanitizeString(child && child.allergies_dietary, 600);
      if (!cName) invalidFields.push(`children[${idx}].child_name`);
      if (!isValidIsoDate(cDob) || isFutureDate(cDob)) {
        invalidFields.push(`children[${idx}].child_birth_date`);
      }
      if (!cAllergies) {
        invalidFields.push(`children[${idx}].allergies_dietary`);
      }
    });
  }

  if (tentativeVisitDate && !isValidIsoDate(tentativeVisitDate)) {
    invalidFields.push('tentative_visit_date');
  }

  if (invalidFields.length > 0) {
    sendJson(res, 422, {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Required fields missing or invalid: ' + invalidFields.join(', '),
        fields: invalidFields
      }
    });
    return;
  }

  const store = ensureLocalStore();
  ensureEpic2Collections(store);

  const calendlyUrl =
    (siteConfig && siteConfig.external_links && siteConfig.external_links.director_calendly_url) ||
    DEFAULT_CALENDLY_URL;

  const existing = store.families.find((f) => f && f.idempotency_key === idempotencyKey);
  if (existing) {
    const existingChildren = store.family_children
      .filter((c) => c && c.family_id === existing.id)
      .map(buildPublicChildSummary);
    sendJson(res, 200, {
      ok: true,
      data: {
        id: existing.id,
        reference_code: existing.reference_code,
        saved_at: existing.created_at,
        deduplicated: true,
        preferred_locale: existing.preferred_locale,
        parent_names: existing.parent_names,
        intentions: existing.intentions,
        children: existingChildren,
        welcome_letter_sent: true,
        calendly_url: calendlyUrl,
        coordinator_contact: COORDINATOR_CONTACT,
        lot_lead_sent_at: existing.lot_lead_sent_at || null,
        community_lots_url: COMMUNITY_LOTS_URL
      }
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const familyId = crypto.randomUUID();
  const referenceCode = generateReferenceCode('RWS-APP');
  const cutoffDate =
    store.age_cutoff_date ||
    (siteConfig && siteConfig.age_cutoff_date) ||
    DEFAULT_CUTOFF_DATE;
  const intentions = wantsLots ? ['trial_request', 'community_lots'] : ['trial_request'];

  const family = {
    id: familyId,
    reference_code: referenceCode,
    idempotency_key: idempotencyKey,
    entry_path: 'application',
    parent_names: parentNames,
    email,
    whatsapp_phone: whatsappPhone,
    intentions,
    notes: notes || null,
    preferred_locale: locale,
    status: 'new',
    archive_reason: null,
    admissions_alerts_halted: false,
    tentative_visit_date: tentativeVisitDate || null,
    trial_start_date: null,
    trial_end_date: null,
    amanda_interview_completed_at: null,
    visit_approved_at: null,
    invoice_sent_at: null,
    payment_confirmed_at: null,
    payment_confirmed_by: null,
    teachers_notified_at: null,
    kitchen_notified_at: null,
    faculty_agenda_added_at: null,
    day_of_checklist_jsonb: {},
    next_alert_at: computeInitialNextAlertAt(tentativeVisitDate || null, nowIso),
    lot_lead_sent_at: null,
    unsubscribed_at: null,
    created_at: nowIso,
    updated_at: nowIso
  };

  const childRows = rawChildren.map((raw) => {
    const childName = sanitizeString(raw.child_name, 160);
    const birthDate = sanitizeString(raw.child_birth_date, 20);
    const allergiesDietary = sanitizeString(raw.allergies_dietary, 600);
    const backgroundNotes = sanitizeString(raw.student_background_notes, 2000);
    const calc = assignEstimatedGrade(birthDate, cutoffDate, store.school_grades);
    return {
      id: crypto.randomUUID(),
      family_id: familyId,
      child_name: childName,
      birth_date: birthDate,
      calculated_age_years: calc.calculated_age_years,
      estimated_grade_id: calc.estimated_grade_id,
      estimated_grade_slug: calc.estimated_grade_slug,
      estimated_grade_label: calc.estimated_grade_label,
      assigned_grade_id: null,
      is_future_grade_waitlist: calc.is_future_grade_waitlist,
      allergies_dietary: allergiesDietary,
      student_background_notes: backgroundNotes || null,
      application_completed_at: nowIso,
      created_at: nowIso
    };
  });

  store.families.push(family);
  store.family_children.push(...childRows);
  store.admissions_events.push({
    id: crypto.randomUUID(),
    family_id: familyId,
    event_type: 'trial_application_submitted',
    actor: 'public_application_form',
    metadata_json: {
      reference_code: referenceCode,
      locale,
      intentions,
      children_count: childRows.length,
      has_allergies_info: true
    },
    occurred_at: nowIso
  });

  enqueueStaffNotification(store, {
    jobType: 'trial_application_alert',
    recipients: [
      (siteConfig && siteConfig.contact && siteConfig.contact.admissions_email) || 'admissions@crwaldorf.org',
      COORDINATOR_CONTACT.email
    ],
    subject: `[RISE Two-Day Trial Application] ${parentNames} (${referenceCode})`,
    familyId,
    payload: {
      reference_code: referenceCode,
      parent_names: parentNames,
      email,
      whatsapp_phone: whatsappPhone,
      preferred_locale: locale,
      intentions,
      tentative_visit_date: tentativeVisitDate || null,
      notes: notes || null,
      children: childRows.map(buildPublicChildSummary)
    }
  });

  if (wantsLots) {
    enqueueLotLead(store, family, childRows);
  }

  const letterResult = dispatchWelcomeAndSubscribe(store, family, childRows, {
    secret: sessionSecret,
    calendlyUrl,
    siteBaseUrl: (siteConfig && siteConfig.domain) || 'https://crwaldorf.org'
  });

  writeLocalStore(store);

  await processOutboxQueue(ensureLocalStore, writeLocalStore, {
    transport: outboxTransport
  });

  const freshStore = ensureLocalStore();
  const freshFamily = freshStore.families.find((f) => f && f.id === familyId) || family;

  sendJson(res, 200, {
    ok: true,
    data: {
      id: familyId,
      reference_code: referenceCode,
      saved_at: nowIso,
      deduplicated: false,
      preferred_locale: locale,
      parent_names: parentNames,
      intentions,
      tentative_visit_date: tentativeVisitDate || null,
      children: childRows.map(buildPublicChildSummary),
      welcome_letter_sent: Boolean(letterResult.welcomeDelivery),
      monthly_subscription_scheduled: Boolean(letterResult.scheduledDelivery),
      calendly_url: calendlyUrl,
      coordinator_contact: COORDINATOR_CONTACT,
      lot_lead_queued: wantsLots,
      lot_lead_recipient: wantsLots ? SALES_LOTS_EMAIL : null,
      lot_lead_sent_at: freshFamily.lot_lead_sent_at || null,
      community_lots_url: COMMUNITY_LOTS_URL
    }
  });
}

function handleGetUnsubscribe(req, res, ctx) {
  const { parsedUrl, ensureLocalStore, writeLocalStore, sendJson, sessionSecret } = ctx;
  const token = parsedUrl.searchParams.get('token') || '';
  const store = ensureLocalStore();
  ensureEpic2Collections(store);

  const result = handleUnsubscribe(store, token, sessionSecret);
  if (result.ok) {
    writeLocalStore(store);
  }

  const privacyHeaders = {
    'X-Robots-Tag': 'noindex, nofollow',
    'Cache-Control': 'private, no-store, no-cache, must-revalidate',
    Pragma: 'no-cache'
  };

  const wantsJson =
    parsedUrl.searchParams.get('format') === 'json' ||
    String(req.headers.accept || '').includes('application/json');

  if (wantsJson) {
    if (result.ok) {
      sendJson(
        res,
        200,
        {
          ok: true,
          data: {
            family_id: result.family.id,
            locale: result.locale,
            already_unsubscribed: result.alreadyUnsubscribed,
            cancelled_scheduled_deliveries: result.cancelledCount,
            unsubscribed_at: result.family.unsubscribed_at
          }
        },
        privacyHeaders
      );
    } else {
      sendJson(
        res,
        400,
        {
          ok: false,
          error: {
            code: 'INVALID_UNSUBSCRIBE_TOKEN',
            message: 'Unable to verify unsubscribe token.'
          }
        },
        privacyHeaders
      );
    }
    return;
  }

  res.writeHead(result.ok ? 200 : 400, {
    'Content-Type': 'text/html; charset=utf-8',
    ...privacyHeaders
  });
  res.end(renderUnsubscribeHtml(result));
}

async function handleVisitRoutes(req, res, ctx) {
  const { parsedUrl } = ctx;
  const pathname = parsedUrl.pathname || '/';
  const method = (req.method || 'GET').toUpperCase();

  if (pathname === '/api/visit' && method === 'POST') {
    await handlePostVisit(req, res, ctx);
    return true;
  }
  if (pathname === '/api/application' && method === 'POST') {
    await handlePostApplication(req, res, ctx);
    return true;
  }
  if (pathname === '/api/unsubscribe' && method === 'GET') {
    handleGetUnsubscribe(req, res, ctx);
    return true;
  }
  return false;
}

module.exports = {
  handleVisitRoutes,
  COORDINATOR_CONTACT
};
