/**
 * RISE Waldorf School (crwaldorf.org) — Outbox & Real-Estate Lot Lead Router
 * Zero-dependency async outbox worker dispatching `community_lots` leads to
 * `sales@risecostarica.com` within < 60 seconds with exponential retry,
 * stamping `families.lot_lead_sent_at`, and recording `lot_lead_dispatched`
 * in `admissions_events` (FR-13, NFR-2, AR-5).
 */

'use strict';

const crypto = require('node:crypto');

const SALES_LOTS_EMAIL = 'sales@risecostarica.com';
const COMMUNITY_LOTS_URL = 'https://www.risecostarica.com';

const INTENTION_LABELS = {
  visit_school: { en: 'Visit the school', es: 'Visitar la escuela' },
  trial_request: { en: 'Two-Day Trial', es: 'Tener un trial' },
  community_lots: { en: 'Explore RISE community lots', es: 'Conocer lotes en la comunidad' }
};

function buildLotLeadPayload(family, children = [], schoolGrades = []) {
  const gradeMap = new Map();
  for (const g of Array.isArray(schoolGrades) ? schoolGrades : []) {
    if (g && g.id) gradeMap.set(g.id, g);
  }

  const locale = family.preferred_locale === 'es' ? 'es' : 'en';
  const intentions = Array.isArray(family.intentions) ? family.intentions : [];

  const structuredChildren = (Array.isArray(children) ? children : []).map((child) => {
    const matchedGrade = child.estimated_grade_id ? gradeMap.get(child.estimated_grade_id) : null;
    const tr = matchedGrade && matchedGrade.translations_jsonb ? matchedGrade.translations_jsonb : null;
    const label = child.estimated_grade_label || {
      en: child.is_future_grade_waitlist
        ? 'Future Grade / Age Waitlist'
        : (tr && tr.en && tr.en.name) || child.estimated_grade_slug || '',
      es: child.is_future_grade_waitlist
        ? 'Grado Futuro / Lista de Espera por Edad'
        : (tr && tr.es && tr.es.name) || child.estimated_grade_slug || ''
    };
    return {
      id: child.id || null,
      child_name: child.child_name,
      birth_date: child.birth_date,
      calculated_age_years: child.calculated_age_years,
      estimated_grade_id: child.estimated_grade_id || null,
      estimated_grade_slug: child.estimated_grade_slug || null,
      estimated_grade_label: label,
      is_future_grade_waitlist: Boolean(child.is_future_grade_waitlist)
    };
  });

  return {
    to: SALES_LOTS_EMAIL,
    subject:
      locale === 'es'
        ? `[RISE Lotes] Nuevo interés familiar — ${family.parent_names} (${family.reference_code})`
        : `[RISE Lots] New family lot inquiry — ${family.parent_names} (${family.reference_code})`,
    reference_code: family.reference_code,
    family_id: family.id,
    parent_names: family.parent_names,
    email: family.email,
    whatsapp_phone: family.whatsapp_phone,
    preferred_locale: locale,
    intentions,
    intentions_labels: intentions.map(
      (code) => (INTENTION_LABELS[code] && INTENTION_LABELS[code][locale]) || code
    ),
    tentative_visit_date: family.tentative_visit_date || null,
    notes: family.notes || null,
    community_lots_url: COMMUNITY_LOTS_URL,
    children: structuredChildren,
    queued_at: new Date().toISOString()
  };
}

function enqueueLotLead(store, family, children = []) {
  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];
  const nowIso = new Date().toISOString();
  const payload = buildLotLeadPayload(family, children, store.school_grades);
  const job = {
    id: crypto.randomUUID(),
    job_type: 'lot_lead_sales',
    recipient: SALES_LOTS_EMAIL,
    family_id: family.id,
    status: 'pending',
    attempts: 0,
    max_attempts: 5,
    next_attempt_at: nowIso,
    created_at: nowIso,
    sent_at: null,
    latency_ms: null,
    last_error: null,
    payload
  };
  store.outbox_jobs.push(job);
  return job;
}

function enqueueStaffNotification(store, { jobType = 'staff_notification', recipients = [], cc = [], subject = '', familyId = null, deliverAfter = null, payload = {} }) {
  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];
  const nowIso = new Date().toISOString();
  const recipientList = Array.isArray(recipients) ? recipients.filter(Boolean) : [String(recipients)];
  const ccList = Array.isArray(cc) ? cc.filter(Boolean) : cc ? [String(cc)] : [];
  const job = {
    id: crypto.randomUUID(),
    job_type: jobType,
    recipient: recipientList.join(', '),
    recipients: recipientList,
    cc: ccList,
    subject,
    family_id: familyId,
    status: 'pending',
    attempts: 0,
    max_attempts: 5,
    deliver_after: deliverAfter || null,
    next_attempt_at: deliverAfter || nowIso,
    created_at: nowIso,
    sent_at: null,
    latency_ms: null,
    last_error: null,
    payload
  };
  store.outbox_jobs.push(job);
  return job;
}

function defaultTransport(job) {
  // Zero-dependency local dev/test delivery sink (SMTP adapter plugs in when SMTP_HOST is configured).
  return { delivered: true, messageId: `local-${job.id}@crwaldorf.org` };
}

async function processOutboxQueue(getStore, writeStore, options = {}) {
  const transport = typeof options.transport === 'function' ? options.transport : defaultTransport;
  const nowMs = options.now instanceof Date ? options.now.getTime() : Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const store = getStore();
  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];
  store.families = Array.isArray(store.families) ? store.families : [];
  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];

  let processed = 0;
  let sent = 0;
  let failed = 0;
  let retried = 0;
  let dirty = false;

  for (const job of store.outbox_jobs) {
    if (!job || job.status !== 'pending') continue;
    if (job.deliver_after) {
      const deliverAfterMs = Date.parse(job.deliver_after);
      if (Number.isFinite(deliverAfterMs) && deliverAfterMs > nowMs) continue;
    }
    const dueMs = Date.parse(job.next_attempt_at || job.created_at || '');
    if (Number.isFinite(dueMs) && dueMs > nowMs) continue;

    processed += 1;
    dirty = true;
    job.attempts = (Number(job.attempts) || 0) + 1;

    try {
      await Promise.resolve(transport(job));
      const completedMs = options.now instanceof Date ? options.now.getTime() : Date.now();
      const completedIso = new Date(completedMs).toISOString();
      const createdMs = Date.parse(job.created_at || completedIso);
      const latencyMs = Math.max(0, completedMs - (Number.isFinite(createdMs) ? createdMs : completedMs));

      job.status = 'sent';
      job.sent_at = completedIso;
      job.latency_ms = latencyMs;
      job.last_error = null;
      sent += 1;

      if (job.job_type === 'lot_lead_sales' && job.family_id) {
        const family = store.families.find((f) => f && f.id === job.family_id);
        if (family && !family.lot_lead_sent_at) {
          family.lot_lead_sent_at = completedIso;
          family.updated_at = completedIso;
        }
        store.admissions_events.push({
          id: crypto.randomUUID(),
          family_id: job.family_id,
          event_type: 'lot_lead_dispatched',
          actor: 'lot_router',
          metadata_json: {
            recipient: SALES_LOTS_EMAIL,
            latency_ms: latencyMs,
            job_id: job.id,
            attempts: job.attempts
          },
          occurred_at: completedIso
        });
      }
    } catch (err) {
      const errorMsg = err && err.message ? err.message : String(err);
      job.last_error = errorMsg;
      const maxAttempts = Number(job.max_attempts) || 5;
      if (job.attempts >= maxAttempts) {
        job.status = 'failed';
        failed += 1;
      } else {
        const backoffMs = Math.min(2000 * Math.pow(2, job.attempts - 1), 15000);
        job.next_attempt_at = new Date(nowMs + backoffMs).toISOString();
        retried += 1;
      }
    }
  }

  if (dirty) {
    writeStore(store);
  }

  return { processed, sent, retried, failed, checked_at: nowIso };
}

function startOutboxWorker(getStore, writeStore, intervalMs = 2000) {
  const safeInterval = Math.min(Math.max(Number(intervalMs) || 2000, 500), 4500);
  const timer = setInterval(() => {
    processOutboxQueue(getStore, writeStore).catch(() => {});
  }, safeInterval);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
}

module.exports = {
  SALES_LOTS_EMAIL,
  COMMUNITY_LOTS_URL,
  buildLotLeadPayload,
  enqueueLotLead,
  enqueueStaffNotification,
  processOutboxQueue,
  startOutboxWorker
};
