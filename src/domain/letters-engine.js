/**
 * RISE Waldorf School (crwaldorf.org) — Welcome & 12 Monthly Rhythm Letters Engine
 * Dispatches slot 0 (Immediate Welcome Letter) in the family's chosen submission
 * language (`en` or `es`), subscribes them to the 12 Monthly Rhythm of the Year
 * letters (`calendar_month 1..12`), deduplicates monthly dispatches, and supports
 * 1-click signed unsubscribe halting all future scheduled deliveries (FR-13, FR-14).
 */

'use strict';

const crypto = require('node:crypto');
const { COMMUNITY_LOTS_URL } = require('./lot-router.js');

const DEFAULT_CALENDLY_URL = 'https://calendly.com/director-crwaldorf/45min';
const DEFAULT_SECRET = process.env.HUB_SESSION_SECRET || 'rws-crwaldorf-hmac-secret-2026-santa-elena';

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function signUnsubscribeToken(familyId, secret = DEFAULT_SECRET) {
  const payload = {
    family_id: familyId,
    purpose: 'unsubscribe',
    iat: Date.now()
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyUnsubscribeToken(token, secret = DEFAULT_SECRET) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload || payload.purpose !== 'unsubscribe' || !payload.family_id) {
      return null;
    }
    return payload;
  } catch (_) {
    return null;
  }
}

function formatChildrenNames(children, locale) {
  const names = (Array.isArray(children) ? children : [])
    .map((c) => (c && c.child_name ? String(c.child_name).trim() : ''))
    .filter(Boolean);
  if (names.length === 0) return locale === 'es' ? 'su familia' : 'your child';
  if (names.length === 1) return names[0];
  if (names.length === 2) {
    return locale === 'es' ? `${names[0]} y ${names[1]}` : `${names[0]} and ${names[1]}`;
  }
  const last = names[names.length - 1];
  const rest = names.slice(0, -1).join(', ');
  return locale === 'es' ? `${rest} y ${last}` : `${rest}, and ${last}`;
}

function buildLotInterestBlock(family, locale) {
  const intentions = Array.isArray(family.intentions) ? family.intentions : [];
  if (!intentions.includes('community_lots')) return '';
  if (locale === 'es') {
    return (
      `Además, como indicaron interés en **conocer los 15 lotes residenciales disponibles en la comunidad RISE**, ` +
      `hemos compartido sus datos con nuestro equipo en sales@risecostarica.com para coordinar su recorrido. ` +
      `Mientras tanto, pueden explorar la comunidad y los lotes en ${COMMUNITY_LOTS_URL}.`
    );
  }
  return (
    `Because you noted interest in **exploring the 15 available residential lots in the RISE community**, ` +
    `we have shared your inquiry with our team at sales@risecostarica.com to coordinate your visit. ` +
    `In the meantime, you can explore the community and available homesites at ${COMMUNITY_LOTS_URL}.`
  );
}

function ensureUnsubscribeTokenRecord(store, familyId, secret = DEFAULT_SECRET) {
  store.action_tokens = Array.isArray(store.action_tokens) ? store.action_tokens : [];
  const token = signUnsubscribeToken(familyId, secret);
  const tokenHash = hashToken(token);
  const existing = store.action_tokens.find((t) => t && t.token_hash === tokenHash);
  if (!existing) {
    const now = new Date();
    const expires = new Date(now.getTime() + 730 * 24 * 3600 * 1000);
    store.action_tokens.push({
      id: crypto.randomUUID(),
      token_hash: tokenHash,
      family_id: familyId,
      action_category: 'unsubscribe',
      action_value: 'monthly_letters',
      expires_at: expires.toISOString(),
      consumed_at: null,
      created_at: now.toISOString()
    });
  }
  return token;
}

function renderLetterForFamily(letter, family, children = [], options = {}) {
  const locale = family.preferred_locale === 'es' ? 'es' : 'en';
  const tr =
    (letter.translations_jsonb && letter.translations_jsonb[locale]) ||
    (letter.translations_jsonb && letter.translations_jsonb.en) ||
    {};

  const siteBase = options.siteBaseUrl || 'https://crwaldorf.org';
  const calendlyUrl = options.calendlyUrl || DEFAULT_CALENDLY_URL;
  const applicationUrl =
    locale === 'es' ? `${siteBase}/es/application/` : `${siteBase}/application/`;
  const childrenNames = formatChildrenNames(children, locale);
  const lotInterestBlock = buildLotInterestBlock(family, locale);
  const unsubscribeToken = options.unsubscribeToken || '';
  const unsubscribeUrl = unsubscribeToken
    ? `/api/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
    : '/api/unsubscribe';

  const replaceVars = (text) =>
    String(text || '')
      .replace(/\{\{parent_names\}\}/g, family.parent_names || '')
      .replace(/\{\{children_names\}\}/g, childrenNames)
      .replace(/\{\{calendly_url\}\}/g, calendlyUrl)
      .replace(/\{\{application_url\}\}/g, applicationUrl)
      .replace(/\{\{lot_interest_block\}\}/g, lotInterestBlock)
      .replace(/\{\{feedback_token\}\}/g, options.feedbackToken || '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  const subject = replaceVars(tr.subject || '');
  const previewText = replaceVars(tr.preview_text || '');
  const footer =
    locale === 'es'
      ? `\n\n---\nPara dejar de recibir estas cartas mensuales del ritmo escolar, haga clic aquí: ${unsubscribeUrl}`
      : `\n\n---\nTo unsubscribe from these monthly rhythm letters with one click: ${unsubscribeUrl}`;

  return {
    locale,
    subject,
    preview_text: previewText,
    body_markdown: `${replaceVars(tr.body_markdown || '')}${footer}`,
    unsubscribe_url: unsubscribeUrl
  };
}

function getNextMonthScheduleDate(referenceDate = new Date(), sendDayOfMonth = 5) {
  const year = referenceDate.getUTCFullYear();
  const monthIdx = referenceDate.getUTCMonth(); // 0..11
  const nextMonthIdx = (monthIdx + 1) % 12;
  const nextYear = monthIdx === 11 ? year + 1 : year;
  const calendarMonth = nextMonthIdx + 1; // 1..12
  const day = Math.min(28, Math.max(1, Number(sendDayOfMonth) || 5));
  const scheduledFor = new Date(Date.UTC(nextYear, nextMonthIdx, day, 15, 0, 0)).toISOString();
  return { calendarMonth, nextYear, scheduledFor };
}

function dispatchWelcomeAndSubscribe(store, family, children = [], options = {}) {
  store.aspirational_letters = Array.isArray(store.aspirational_letters)
    ? store.aspirational_letters
    : [];
  store.letter_deliveries = Array.isArray(store.letter_deliveries)
    ? store.letter_deliveries
    : [];
  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];

  const now = options.now instanceof Date ? options.now : new Date();
  const nowIso = now.toISOString();
  const secret = options.secret || DEFAULT_SECRET;
  const locale = family.preferred_locale === 'es' ? 'es' : 'en';

  const unsubscribeToken = ensureUnsubscribeTokenRecord(store, family.id, secret);
  const welcomeLetter = store.aspirational_letters.find(
    (l) => l && Number(l.slot_number) === 0 && l.is_active !== false
  );

  let welcomeDelivery = null;
  if (welcomeLetter) {
    const rendered = renderLetterForFamily(welcomeLetter, family, children, {
      unsubscribeToken,
      calendlyUrl: options.calendlyUrl || DEFAULT_CALENDLY_URL,
      siteBaseUrl: options.siteBaseUrl
    });

    welcomeDelivery = {
      id: crypto.randomUUID(),
      family_id: family.id,
      letter_id: welcomeLetter.id,
      slot_number: 0,
      calendar_month: null,
      locale,
      delivery_status: 'sent',
      scheduled_for: nowIso,
      sent_at: nowIso,
      rendered_subject: rendered.subject,
      rendered_body: rendered.body_markdown,
      unsubscribe_url: rendered.unsubscribe_url,
      created_at: nowIso
    };
    store.letter_deliveries.push(welcomeDelivery);

    store.outbox_jobs.push({
      id: crypto.randomUUID(),
      job_type: 'welcome_letter',
      recipient: family.email,
      family_id: family.id,
      letter_delivery_id: welcomeDelivery.id,
      subject: rendered.subject,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      next_attempt_at: nowIso,
      created_at: nowIso,
      sent_at: null,
      latency_ms: null,
      last_error: null,
      payload: rendered
    });
  }

  // Subscribe family to next upcoming calendar month's Rhythm of the Year letter
  const { calendarMonth } = getNextMonthScheduleDate(now);
  const nextMonthlyLetter = store.aspirational_letters.find(
    (l) => l && Number(l.calendar_month) === calendarMonth && l.is_active !== false
  );
  const { scheduledFor } = getNextMonthScheduleDate(
    now,
    nextMonthlyLetter && nextMonthlyLetter.send_day_of_month
  );

  let scheduledDelivery = null;
  if (nextMonthlyLetter) {
    const alreadyExists = store.letter_deliveries.some(
      (d) =>
        d &&
        d.family_id === family.id &&
        d.letter_id === nextMonthlyLetter.id &&
        d.delivery_status !== 'cancelled' &&
        String(d.scheduled_for || '').slice(0, 7) === scheduledFor.slice(0, 7)
    );
    if (!alreadyExists) {
      scheduledDelivery = {
        id: crypto.randomUUID(),
        family_id: family.id,
        letter_id: nextMonthlyLetter.id,
        slot_number: nextMonthlyLetter.slot_number,
        calendar_month: calendarMonth,
        locale,
        delivery_status: 'scheduled',
        scheduled_for: scheduledFor,
        sent_at: null,
        created_at: nowIso
      };
      store.letter_deliveries.push(scheduledDelivery);
    }
  }

  return {
    welcomeDelivery,
    scheduledDelivery,
    unsubscribeToken
  };
}

function runMonthlyLettersBatch(store, options = {}) {
  store.aspirational_letters = Array.isArray(store.aspirational_letters)
    ? store.aspirational_letters
    : [];
  store.letter_deliveries = Array.isArray(store.letter_deliveries)
    ? store.letter_deliveries
    : [];
  store.families = Array.isArray(store.families) ? store.families : [];
  store.family_children = Array.isArray(store.family_children) ? store.family_children : [];
  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];

  const refDate = options.referenceDate instanceof Date ? options.referenceDate : new Date();
  const targetMonth = refDate.getUTCMonth() + 1;
  const targetYear = String(refDate.getUTCFullYear());
  const nowIso = refDate.toISOString();
  const secret = options.secret || DEFAULT_SECRET;

  const monthlyLetter = store.aspirational_letters.find(
    (l) => l && Number(l.calendar_month) === targetMonth && l.is_active !== false
  );

  if (!monthlyLetter) {
    return {
      targetMonth,
      targetYear,
      dispatchedCount: 0,
      skippedDuplicateCount: 0,
      skippedUnsubscribedCount: 0,
      deliveries: []
    };
  }

  let dispatchedCount = 0;
  let skippedDuplicateCount = 0;
  let skippedUnsubscribedCount = 0;
  const deliveries = [];

  for (const family of store.families) {
    if (!family) continue;
    const isHalted =
      Boolean(family.unsubscribed_at) ||
      Boolean(family.admissions_alerts_halted) ||
      family.status === 'discarded_by_family' ||
      family.status === 'discarded_by_school';
    if (isHalted) {
      skippedUnsubscribedCount += 1;
      continue;
    }

    const alreadySent = store.letter_deliveries.some(
      (d) =>
        d &&
        d.family_id === family.id &&
        d.letter_id === monthlyLetter.id &&
        d.delivery_status === 'sent' &&
        String(d.sent_at || '').startsWith(targetYear)
    );
    if (alreadySent) {
      skippedDuplicateCount += 1;
      continue;
    }

    const children = store.family_children.filter((c) => c && c.family_id === family.id);
    const unsubscribeToken = ensureUnsubscribeTokenRecord(store, family.id, secret);
    const rendered = renderLetterForFamily(monthlyLetter, family, children, {
      unsubscribeToken,
      calendlyUrl: options.calendlyUrl || DEFAULT_CALENDLY_URL,
      siteBaseUrl: options.siteBaseUrl
    });

    const scheduledRow = store.letter_deliveries.find(
      (d) =>
        d &&
        d.family_id === family.id &&
        d.letter_id === monthlyLetter.id &&
        d.delivery_status === 'scheduled'
    );

    let delivery;
    if (scheduledRow) {
      scheduledRow.delivery_status = 'sent';
      scheduledRow.sent_at = nowIso;
      scheduledRow.locale = rendered.locale;
      scheduledRow.rendered_subject = rendered.subject;
      scheduledRow.rendered_body = rendered.body_markdown;
      scheduledRow.unsubscribe_url = rendered.unsubscribe_url;
      delivery = scheduledRow;
    } else {
      delivery = {
        id: crypto.randomUUID(),
        family_id: family.id,
        letter_id: monthlyLetter.id,
        slot_number: monthlyLetter.slot_number,
        calendar_month: targetMonth,
        locale: rendered.locale,
        delivery_status: 'sent',
        scheduled_for: nowIso,
        sent_at: nowIso,
        rendered_subject: rendered.subject,
        rendered_body: rendered.body_markdown,
        unsubscribe_url: rendered.unsubscribe_url,
        created_at: nowIso
      };
      store.letter_deliveries.push(delivery);
    }

    store.outbox_jobs.push({
      id: crypto.randomUUID(),
      job_type: 'monthly_rhythm_letter',
      recipient: family.email,
      family_id: family.id,
      letter_delivery_id: delivery.id,
      subject: rendered.subject,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      next_attempt_at: nowIso,
      created_at: nowIso,
      sent_at: null,
      latency_ms: null,
      last_error: null,
      payload: rendered
    });

    deliveries.push(delivery);
    dispatchedCount += 1;
  }

  return {
    targetMonth,
    targetYear,
    dispatchedCount,
    skippedDuplicateCount,
    skippedUnsubscribedCount,
    deliveries
  };
}

function handleUnsubscribe(store, token, secret = DEFAULT_SECRET) {
  const verified = verifyUnsubscribeToken(token, secret);
  if (!verified) {
    return { ok: false, reason: 'invalid_token', locale: 'en' };
  }

  store.families = Array.isArray(store.families) ? store.families : [];
  store.letter_deliveries = Array.isArray(store.letter_deliveries) ? store.letter_deliveries : [];
  store.action_tokens = Array.isArray(store.action_tokens) ? store.action_tokens : [];
  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];

  const family = store.families.find((f) => f && f.id === verified.family_id);
  if (!family) {
    return { ok: false, reason: 'not_found', locale: 'en' };
  }

  const locale = family.preferred_locale === 'es' ? 'es' : 'en';
  const nowIso = new Date().toISOString();
  const alreadyUnsubscribed = Boolean(family.unsubscribed_at);

  if (!alreadyUnsubscribed) {
    family.unsubscribed_at = nowIso;
    family.updated_at = nowIso;
  }

  let cancelledCount = 0;
  for (const delivery of store.letter_deliveries) {
    if (
      delivery &&
      delivery.family_id === family.id &&
      delivery.delivery_status === 'scheduled'
    ) {
      delivery.delivery_status = 'cancelled';
      cancelledCount += 1;
    }
  }

  const tokenHash = hashToken(token);
  const tokenRow = store.action_tokens.find((t) => t && t.token_hash === tokenHash);
  if (tokenRow && !tokenRow.consumed_at) {
    tokenRow.consumed_at = nowIso;
  }

  if (!alreadyUnsubscribed) {
    store.admissions_events.push({
      id: crypto.randomUUID(),
      family_id: family.id,
      event_type: 'letters_unsubscribed',
      actor: 'family_1click',
      metadata_json: {
        cancelled_scheduled_deliveries: cancelledCount
      },
      occurred_at: nowIso
    });
  }

  return {
    ok: true,
    family,
    locale,
    alreadyUnsubscribed,
    cancelledCount
  };
}

module.exports = {
  DEFAULT_CALENDLY_URL,
  signUnsubscribeToken,
  verifyUnsubscribeToken,
  ensureUnsubscribeTokenRecord,
  renderLetterForFamily,
  dispatchWelcomeAndSubscribe,
  runMonthlyLettersBatch,
  handleUnsubscribe
};
