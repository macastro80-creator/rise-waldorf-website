/**
 * RISE Waldorf School (crwaldorf.org) — Editorial & Communications Domain Engine (Epic 4)
 * Powers `/admin-hub/` Left-Sidebar Sections 3, 4, 5, and 6:
 *  - Section 3: Bilingual Teacher Profile & Staff Rotation Manager (`FR-19`, Story 4.1)
 *  - Section 4: Welcome + 12 Monthly Rhythm Letters + SOP Templates, Feedback Inbox & Segment Broadcast (`FR-20`, Story 4.2)
 *  - Section 5: Bilingual School Calendar Manager with `public` vs `internal_only` toggle (`FR-20B`, Story 4.3)
 *  - Section 6: Dynamic per-grade Tuition, Materials & Trial Cost Manager (`FR-20C`, Story 4.3)
 *
 * Governed by: FR-19, FR-20, FR-20B, FR-20C, NFR-1, NFR-4, AD-3, AD-7, UX-DR16.
 */

'use strict';

const crypto = require('node:crypto');
const { sanitizeText, stripUnsafeMarkup } = require('./hydrator.js');
const { isValidIsoDate } = require('./age-grade-calculator.js');
const {
  DEFAULT_CALENDLY_URL,
  ensureUnsubscribeTokenRecord,
  renderLetterForFamily
} = require('./letters-engine.js');

const DEFAULT_TEACHER_PHOTO = '/assets/images/teacher-elena.svg';
const DEFAULT_SECRET = process.env.HUB_SESSION_SECRET || 'rws-crwaldorf-hmac-secret-2026-santa-elena';

const VALID_CALENDAR_CATEGORIES = new Set([
  'academic_term',
  'holiday_break',
  'field_trip',
  'festival',
  'community'
]);

const VALID_CALENDAR_VISIBILITIES = new Set(['public', 'internal_only']);

const TEACHER_FIELD_LABELS = {
  role_title: { en: 'Role / Grade', es: 'Rol / Grado' },
  training: { en: 'Training', es: 'Formación' },
  origin: { en: 'Origin', es: 'De dónde es' },
  inspiration: { en: 'Inspiration', es: 'Inspiración' }
};

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function sanitizePhotoUrl(value) {
  const cleaned = sanitizeText(value || '');
  if (!cleaned) return DEFAULT_TEACHER_PHOTO;
  if (/^\s*(javascript|data|vbscript):/i.test(cleaned)) {
    return DEFAULT_TEACHER_PHOTO;
  }
  if (!cleaned.startsWith('/') && !/^https?:\/\//i.test(cleaned)) {
    return DEFAULT_TEACHER_PHOTO;
  }
  return cleaned;
}

function sanitizeMarkdownBody(value) {
  if (value === null || value === undefined) return '';
  return stripUnsafeMarkup(String(value))
    .replace(/\r\n/g, '\n')
    .trim();
}

function formatMoneyAmount(amount, currency = 'USD') {
  const num = Number(amount);
  if (!Number.isFinite(num)) return `$0 ${currency}`;
  const rounded = num % 1 === 0 ? num.toLocaleString('en-US', { maximumFractionDigits: 0 }) : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${rounded} ${currency}`;
}

// =============================================================================
// SECTION 3 — TEACHERS (Story 4.1, FR-19)
// =============================================================================

function validateTeacherBilingualFields(translations) {
  const missing = [];
  for (const field of ['role_title', 'training', 'origin', 'inspiration']) {
    for (const lang of ['en', 'es']) {
      const val = String((translations[lang] && translations[lang][field]) || '').trim();
      if (!val) {
        const labelBase = TEACHER_FIELD_LABELS[field].es;
        missing.push({
          lang,
          field,
          label: `${labelBase} (${lang.toUpperCase()})`
        });
      }
    }
  }
  return missing;
}

function listTeachers(store) {
  const teachers = Array.isArray(store.teacher_profiles) ? store.teacher_profiles : [];
  return teachers
    .filter(Boolean)
    .slice()
    .sort((a, b) => (Number(a.sort_order) || 100) - (Number(b.sort_order) || 100));
}

function upsertTeacher(store, payload = {}, _ctx = {}) {
  store.teacher_profiles = Array.isArray(store.teacher_profiles) ? store.teacher_profiles : [];
  const id = payload.id ? String(payload.id).trim() : null;
  let existing = null;
  if (id) {
    existing = store.teacher_profiles.find((t) => t && t.id === id) || null;
    if (!existing) {
      return {
        ok: false,
        status: 404,
        code: 'NOT_FOUND',
        message: 'Teacher profile not found.'
      };
    }
  }

  const fullName = sanitizeText(payload.full_name || payload.name || (existing && (existing.full_name || existing.name)) || '');
  if (!fullName) {
    return {
      ok: false,
      status: 422,
      code: 'NAME_REQUIRED',
      missing_fields: [{ lang: 'both', field: 'full_name', label: 'Nombre completo' }],
      message: "Completa el campo 'Nombre completo' para guardar el perfil."
    };
  }

  const rawTr = payload.translations_jsonb || {};
  const prevTr = (existing && existing.translations_jsonb) || {};
  const buildLang = (lang) => {
    const incoming = rawTr[lang] || {};
    const prev = prevTr[lang] || {};
    const roleTitle = sanitizeText(
      incoming.role_title !== undefined
        ? incoming.role_title
        : incoming.role !== undefined
          ? incoming.role
          : prev.role_title || prev.role || ''
    );
    const training = sanitizeText(
      incoming.training !== undefined ? incoming.training : prev.training || prev.credentials || ''
    );
    const origin = sanitizeText(incoming.origin !== undefined ? incoming.origin : prev.origin || '');
    const inspiration = sanitizeText(
      incoming.inspiration !== undefined ? incoming.inspiration : prev.inspiration || ''
    );
    const quote = sanitizeText(
      incoming.quote !== undefined ? incoming.quote : prev.quote || prev.voice_quote || ''
    );
    const photoAlt = sanitizeText(
      incoming.photo_alt !== undefined ? incoming.photo_alt : prev.photo_alt || fullName
    );
    return {
      role_title: roleTitle,
      role: roleTitle,
      training,
      origin,
      inspiration,
      quote,
      photo_alt: photoAlt
    };
  };

  const translations = {
    en: buildLang('en'),
    es: buildLang('es')
  };

  const isActive =
    payload.is_active !== undefined
      ? Boolean(payload.is_active)
      : existing
        ? existing.is_active !== false
        : true;

  if (isActive) {
    const missing = validateTeacherBilingualFields(translations);
    if (missing.length > 0) {
      return {
        ok: false,
        status: 422,
        code: 'BILINGUAL_INCOMPLETE',
        missing_fields: missing,
        message: `Completa el campo '${missing[0].label}' para publicar en /our-teachers/ (o guarda como borrador inactivo).`
      };
    }
  }

  const nowIso = new Date().toISOString();
  const photoUrl = sanitizePhotoUrl(
    payload.photo_url !== undefined ? payload.photo_url : existing && existing.photo_url
  );
  const sortOrderInput = payload.sort_order !== undefined ? Number(payload.sort_order) : NaN;
  const maxSort = store.teacher_profiles.reduce((m, t) => Math.max(m, Number(t && t.sort_order) || 0), 0);

  if (existing) {
    existing.full_name = fullName;
    existing.name = fullName;
    existing.photo_url = photoUrl;
    existing.is_active = isActive;
    if (Number.isFinite(sortOrderInput) && sortOrderInput >= 0) {
      existing.sort_order = sortOrderInput;
    }
    if (payload.photo_release_verified !== undefined) {
      existing.photo_release_verified = Boolean(payload.photo_release_verified);
    }
    existing.translations_jsonb = translations;
    existing.updated_at = nowIso;
    return { ok: true, teacher: existing, created: false };
  }

  let slug = slugify(payload.slug || fullName) || `teacher-${crypto.randomBytes(3).toString('hex')}`;
  if (store.teacher_profiles.some((t) => t && t.slug === slug)) {
    slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
  }

  const teacher = {
    id: crypto.randomUUID(),
    slug,
    name: fullName,
    full_name: fullName,
    photo_asset_id: null,
    photo_url: photoUrl,
    review_date: nowIso.slice(0, 10),
    is_active: isActive,
    featured_on_home: false,
    sort_order: Number.isFinite(sortOrderInput) && sortOrderInput >= 0 ? sortOrderInput : maxSort + 1,
    photo_release_verified:
      payload.photo_release_verified !== undefined ? Boolean(payload.photo_release_verified) : true,
    translations_jsonb: translations,
    created_at: nowIso,
    updated_at: nowIso
  };
  store.teacher_profiles.push(teacher);
  return { ok: true, teacher, created: true };
}

function setTeacherActiveStatus(store, teacherId, isActive) {
  store.teacher_profiles = Array.isArray(store.teacher_profiles) ? store.teacher_profiles : [];
  const teacher = store.teacher_profiles.find((t) => t && t.id === teacherId);
  if (!teacher) {
    return { ok: false, status: 404, code: 'NOT_FOUND', message: 'Teacher profile not found.' };
  }

  const nextActive = Boolean(isActive);
  if (nextActive) {
    const missing = validateTeacherBilingualFields(teacher.translations_jsonb || {});
    if (missing.length > 0) {
      return {
        ok: false,
        status: 422,
        code: 'BILINGUAL_INCOMPLETE',
        missing_fields: missing,
        message: `Completa el campo '${missing[0].label}' para publicar en /our-teachers/ (o guarda como borrador inactivo).`
      };
    }
  }

  teacher.is_active = nextActive;
  teacher.updated_at = new Date().toISOString();
  return { ok: true, teacher };
}

function reorderTeachers(store, orderedIds = []) {
  store.teacher_profiles = Array.isArray(store.teacher_profiles) ? store.teacher_profiles : [];
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return { ok: false, status: 422, code: 'INVALID_ORDER', message: 'ordered_ids array is required.' };
  }

  const byId = new Map(store.teacher_profiles.filter(Boolean).map((t) => [t.id, t]));
  const nowIso = new Date().toISOString();
  let order = 1;
  const seen = new Set();

  for (const tid of orderedIds) {
    const t = byId.get(String(tid));
    if (t && !seen.has(t.id)) {
      t.sort_order = order++;
      t.updated_at = nowIso;
      seen.add(t.id);
    }
  }
  for (const t of listTeachers(store)) {
    if (!seen.has(t.id)) {
      t.sort_order = order++;
    }
  }

  return { ok: true, teachers: listTeachers(store) };
}

// =============================================================================
// SECTION 4 — LETTERS, SOP TEMPLATES, FEEDBACK INBOX & SEGMENT BROADCAST (FR-20)
// =============================================================================

function listLetters(store) {
  const letters = Array.isArray(store.aspirational_letters) ? store.aspirational_letters : [];
  return letters
    .filter(Boolean)
    .slice()
    .sort((a, b) => Number(a.slot_number) - Number(b.slot_number));
}

function updateLetter(store, slotNumber, payload = {}) {
  store.aspirational_letters = Array.isArray(store.aspirational_letters)
    ? store.aspirational_letters
    : [];
  const slot = Number(slotNumber);
  if (!Number.isInteger(slot)) {
    return { ok: false, status: 422, code: 'INVALID_SLOT', message: 'Invalid letter slot number.' };
  }

  const letter = store.aspirational_letters.find((l) => l && Number(l.slot_number) === slot);
  if (!letter) {
    return { ok: false, status: 404, code: 'NOT_FOUND', message: `Letter slot ${slot} not found.` };
  }

  const rawTr = payload.translations_jsonb || {};
  const prevTr = letter.translations_jsonb || {};
  const buildLang = (lang) => {
    const inc = rawTr[lang] || {};
    const prev = prevTr[lang] || {};
    return {
      subject: sanitizeText(inc.subject !== undefined ? inc.subject : prev.subject || ''),
      preview_text: sanitizeText(
        inc.preview_text !== undefined ? inc.preview_text : prev.preview_text || ''
      ),
      body_markdown: sanitizeMarkdownBody(
        inc.body_markdown !== undefined ? inc.body_markdown : prev.body_markdown || ''
      )
    };
  };

  const translations = {
    en: buildLang('en'),
    es: buildLang('es')
  };

  const missing = [];
  for (const field of ['subject', 'body_markdown']) {
    const labelBase = field === 'subject' ? 'Asunto' : 'Cuerpo de la carta';
    for (const lang of ['en', 'es']) {
      if (!translations[lang][field]) {
        missing.push({ lang, field, label: `${labelBase} (${lang.toUpperCase()})` });
      }
    }
  }
  if (missing.length > 0) {
    return {
      ok: false,
      status: 422,
      code: 'BILINGUAL_INCOMPLETE',
      missing_fields: missing,
      message: `Completa el campo '${missing[0].label}' antes de guardar la carta.`
    };
  }

  letter.translations_jsonb = translations;
  if (payload.send_cadence_days !== undefined) {
    const cadence = Number(payload.send_cadence_days);
    if (Number.isFinite(cadence)) {
      letter.send_cadence_days = Math.min(365, Math.max(0, Math.round(cadence)));
    }
  }
  if (payload.send_day_of_month !== undefined) {
    if (payload.send_day_of_month === null || payload.send_day_of_month === '') {
      delete letter.send_day_of_month;
    } else {
      const dom = Number(payload.send_day_of_month);
      if (Number.isFinite(dom)) {
        letter.send_day_of_month = Math.min(28, Math.max(1, Math.round(dom)));
      }
    }
  }
  if (payload.is_active !== undefined) {
    letter.is_active = Boolean(payload.is_active);
  }
  if (payload.festival_milestone !== undefined) {
    letter.festival_milestone = sanitizeText(payload.festival_milestone);
  }
  letter.updated_at = new Date().toISOString();

  return { ok: true, letter };
}

function listVisitFeedbacks(store) {
  const feedbacks = Array.isArray(store.visit_feedbacks) ? store.visit_feedbacks : [];
  const families = Array.isArray(store.families) ? store.families : [];
  const children = Array.isArray(store.family_children) ? store.family_children : [];
  const familyById = new Map(families.filter(Boolean).map((f) => [f.id, f]));

  return feedbacks
    .filter(Boolean)
    .slice()
    .sort((a, b) => Date.parse(b.submitted_at || 0) - Date.parse(a.submitted_at || 0))
    .map((fb) => {
      const fam = familyById.get(fb.family_id) || null;
      const kids = fam
        ? children
            .filter((c) => c && c.family_id === fam.id)
            .map((c) => c.child_name)
            .filter(Boolean)
        : [];
      return {
        ...fb,
        parent_names: fam ? fam.parent_names : '',
        reference_code: fam ? fam.reference_code : '',
        email: fam ? fam.email : '',
        status: fam ? fam.status : '',
        preferred_locale: fam ? fam.preferred_locale : 'en',
        tentative_visit_date: fam ? fam.tentative_visit_date : null,
        trial_start_date: fam ? fam.trial_start_date : null,
        children_names: kids
      };
    });
}

function resolveBroadcastSegment(store, segment = {}) {
  const families = Array.isArray(store.families) ? store.families : [];
  const children = Array.isArray(store.family_children) ? store.family_children : [];

  const quickFilter = String(segment.quick_filter || '').trim();
  const birthFrom = String(segment.birth_date_from || '').trim();
  const birthTo = String(segment.birth_date_to || '').trim();
  const explicitIds = Array.isArray(segment.family_ids) && segment.family_ids.length > 0
    ? new Set(segment.family_ids.map(String))
    : null;
  const hasBirthRange = Boolean(birthFrom || birthTo);

  const matched = [];
  for (const family of families) {
    if (!family) continue;
    if (explicitIds && !explicitIds.has(String(family.id))) continue;

    const kids = children.filter((c) => c && c.family_id === family.id);
    if (quickFilter === 'lots') {
      if (!Array.isArray(family.intentions) || !family.intentions.includes('community_lots')) continue;
    } else if (quickFilter === 'visited') {
      if (family.status !== 'visited') continue;
    } else if (quickFilter === 'trial') {
      if (family.status !== 'in_trial') continue;
    } else if (quickFilter === 'waitlist') {
      if (family.status !== 'waitlist' && !kids.some((c) => c.is_future_grade_waitlist)) continue;
    }

    if (hasBirthRange) {
      const hasMatch = kids.some((c) => {
        if (!c || !isValidIsoDate(c.birth_date)) return false;
        if (birthFrom && c.birth_date < birthFrom) return false;
        if (birthTo && c.birth_date > birthTo) return false;
        return true;
      });
      if (!hasMatch) continue;
    }

    matched.push(family);
  }

  const eligible = [];
  let excludedCount = 0;
  const localeBreakdown = { en: 0, es: 0 };

  for (const fam of matched) {
    const isExcluded =
      Boolean(fam.unsubscribed_at) ||
      Boolean(fam.admissions_alerts_halted) ||
      fam.status === 'discarded_by_family' ||
      fam.status === 'discarded_by_school';
    if (isExcluded) {
      excludedCount += 1;
      continue;
    }
    const loc = fam.preferred_locale === 'es' ? 'es' : 'en';
    localeBreakdown[loc] += 1;
    eligible.push(fam);
  }

  return {
    eligible_families: eligible,
    excluded_count: excludedCount,
    total_matched_before_exclusions: matched.length,
    locale_breakdown: localeBreakdown
  };
}

function previewBroadcast(store, segment = {}) {
  const res = resolveBroadcastSegment(store, segment);
  return {
    ok: true,
    recipient_count: res.eligible_families.length,
    excluded_count: res.excluded_count,
    total_matched_before_exclusions: res.total_matched_before_exclusions,
    locale_breakdown: res.locale_breakdown,
    recipients: res.eligible_families.map((f) => ({
      id: f.id,
      parent_names: f.parent_names,
      email: f.email,
      preferred_locale: f.preferred_locale === 'es' ? 'es' : 'en',
      status: f.status
    }))
  };
}

function sendBroadcast(store, payload = {}, options = {}) {
  const actor = options.actor || 'admin';
  const secret = options.secret || DEFAULT_SECRET;
  const siteConfig = options.siteConfig || {};
  const calendlyUrl =
    (siteConfig.external_links && siteConfig.external_links.director_calendly_url) ||
    DEFAULT_CALENDLY_URL;

  const rawTr = payload.translations_jsonb || {};
  const translations = {
    en: {
      subject: sanitizeText((rawTr.en && rawTr.en.subject) || ''),
      preview_text: sanitizeText((rawTr.en && rawTr.en.preview_text) || ''),
      body_markdown: sanitizeMarkdownBody((rawTr.en && rawTr.en.body_markdown) || '')
    },
    es: {
      subject: sanitizeText((rawTr.es && rawTr.es.subject) || ''),
      preview_text: sanitizeText((rawTr.es && rawTr.es.preview_text) || ''),
      body_markdown: sanitizeMarkdownBody((rawTr.es && rawTr.es.body_markdown) || '')
    }
  };

  const missing = [];
  for (const field of ['subject', 'body_markdown']) {
    const labelBase = field === 'subject' ? 'Asunto' : 'Mensaje';
    for (const lang of ['en', 'es']) {
      if (!translations[lang][field]) {
        missing.push({ lang, field, label: `${labelBase} (${lang.toUpperCase()})` });
      }
    }
  }
  if (missing.length > 0) {
    return {
      ok: false,
      status: 422,
      code: 'BILINGUAL_INCOMPLETE',
      missing_fields: missing,
      message: `Completa el campo '${missing[0].label}' antes de enviar el comunicado.`
    };
  }

  const segment = payload.segment || {};
  const resolved = resolveBroadcastSegment(store, segment);
  if (resolved.eligible_families.length === 0) {
    return {
      ok: false,
      status: 422,
      code: 'NO_ELIGIBLE_RECIPIENTS',
      message: 'No hay familias elegibles en este segmento (excluyendo bajas y descartados).'
    };
  }

  store.letter_deliveries = Array.isArray(store.letter_deliveries) ? store.letter_deliveries : [];
  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];
  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];

  const broadcastId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const virtualLetter = { translations_jsonb: translations };
  const deliveries = [];

  for (const family of resolved.eligible_families) {
    const children = (store.family_children || []).filter((c) => c && c.family_id === family.id);
    const unsubscribeToken = ensureUnsubscribeTokenRecord(store, family.id, secret);
    const rendered = renderLetterForFamily(virtualLetter, family, children, {
      unsubscribeToken,
      calendlyUrl
    });

    const delivery = {
      id: crypto.randomUUID(),
      delivery_type: 'segment_broadcast',
      broadcast_id: broadcastId,
      family_id: family.id,
      letter_id: null,
      slot_number: null,
      calendar_month: null,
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
    deliveries.push(delivery);

    store.outbox_jobs.push({
      id: crypto.randomUUID(),
      job_type: 'segment_broadcast',
      recipient: family.email,
      family_id: family.id,
      broadcast_id: broadcastId,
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

    store.admissions_events.push({
      id: crypto.randomUUID(),
      family_id: family.id,
      event_type: 'segment_broadcast_sent',
      actor,
      metadata_json: {
        broadcast_id: broadcastId,
        locale: rendered.locale,
        subject: rendered.subject
      },
      occurred_at: nowIso
    });
  }

  return {
    ok: true,
    broadcast_id: broadcastId,
    sent_count: deliveries.length,
    excluded_count: resolved.excluded_count,
    locale_breakdown: resolved.locale_breakdown,
    deliveries
  };
}

// =============================================================================
// SECTION 5 — SCHOOL CALENDAR MANAGER (Story 4.3, FR-20B)
// =============================================================================

function listCalendarEvents(store) {
  const events = Array.isArray(store.school_calendar_events) ? store.school_calendar_events : [];
  return events
    .filter(Boolean)
    .slice()
    .sort((a, b) => {
      const orderDiff = (Number(a.sort_order) || 100) - (Number(b.sort_order) || 100);
      if (orderDiff !== 0) return orderDiff;
      return String(a.start_date || '').localeCompare(String(b.start_date || ''));
    });
}

function validateCalendarPayload(payload = {}, existing = null) {
  const startDate = String(payload.start_date !== undefined ? payload.start_date : (existing && existing.start_date) || '').trim();
  const endDate = String(payload.end_date !== undefined ? payload.end_date : (existing && existing.end_date) || '').trim();
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
    return {
      ok: false,
      status: 422,
      code: 'INVALID_DATES',
      message: 'Las fechas de inicio y fin deben tener formato YYYY-MM-DD.'
    };
  }
  if (endDate < startDate) {
    return {
      ok: false,
      status: 422,
      code: 'INVALID_DATE_RANGE',
      message: 'La fecha de fin no puede ser anterior a la fecha de inicio.'
    };
  }

  const category = String(
    payload.event_category !== undefined ? payload.event_category : (existing && existing.event_category) || ''
  ).trim();
  if (!VALID_CALENDAR_CATEGORIES.has(category)) {
    return {
      ok: false,
      status: 422,
      code: 'INVALID_CATEGORY',
      message: `Categoría inválida: ${category}`
    };
  }

  const visibility = String(
    payload.visibility !== undefined ? payload.visibility : (existing && existing.visibility) || 'public'
  ).trim();
  if (!VALID_CALENDAR_VISIBILITIES.has(visibility)) {
    return {
      ok: false,
      status: 422,
      code: 'INVALID_VISIBILITY',
      message: `Visibilidad inválida: ${visibility}`
    };
  }

  const rawTr = payload.translations_jsonb || {};
  const prevTr = (existing && existing.translations_jsonb) || {};
  const buildLang = (lang) => {
    const inc = rawTr[lang] || {};
    const prev = prevTr[lang] || {};
    return {
      title: sanitizeText(inc.title !== undefined ? inc.title : prev.title || ''),
      description: sanitizeText(inc.description !== undefined ? inc.description : prev.description || ''),
      location_label: sanitizeText(inc.location_label !== undefined ? inc.location_label : prev.location_label || '')
    };
  };

  const translations = { en: buildLang('en'), es: buildLang('es') };
  const missing = [];
  for (const field of ['title', 'description']) {
    const labelBase = field === 'title' ? 'Título' : 'Descripción';
    for (const lang of ['en', 'es']) {
      if (!translations[lang][field]) {
        missing.push({ lang, field, label: `${labelBase} (${lang.toUpperCase()})` });
      }
    }
  }
  if (missing.length > 0) {
    return {
      ok: false,
      status: 422,
      code: 'BILINGUAL_INCOMPLETE',
      missing_fields: missing,
      message: `Completa el campo '${missing[0].label}' antes de guardar el evento.`
    };
  }

  return {
    ok: true,
    start_date: startDate,
    end_date: endDate,
    event_category: category,
    visibility,
    translations_jsonb: translations,
    sort_order: payload.sort_order !== undefined ? Number(payload.sort_order) : undefined
  };
}

function createCalendarEvent(store, payload = {}) {
  store.school_calendar_events = Array.isArray(store.school_calendar_events)
    ? store.school_calendar_events
    : [];
  const check = validateCalendarPayload(payload, null);
  if (!check.ok) return check;

  const nowIso = new Date().toISOString();
  const maxSort = store.school_calendar_events.reduce((m, e) => Math.max(m, Number(e && e.sort_order) || 100), 100);
  const event = {
    id: `cal-${crypto.randomUUID().slice(0, 8)}`,
    start_date: check.start_date,
    end_date: check.end_date,
    event_category: check.event_category,
    visibility: check.visibility,
    sort_order: Number.isFinite(check.sort_order) ? check.sort_order : maxSort + 1,
    translations_jsonb: check.translations_jsonb,
    created_at: nowIso,
    updated_at: nowIso
  };
  store.school_calendar_events.push(event);
  return { ok: true, event };
}

function updateCalendarEvent(store, eventId, payload = {}) {
  store.school_calendar_events = Array.isArray(store.school_calendar_events)
    ? store.school_calendar_events
    : [];
  const event = store.school_calendar_events.find((e) => e && e.id === eventId);
  if (!event) {
    return { ok: false, status: 404, code: 'NOT_FOUND', message: 'Calendar event not found.' };
  }
  const check = validateCalendarPayload(payload, event);
  if (!check.ok) return check;

  event.start_date = check.start_date;
  event.end_date = check.end_date;
  event.event_category = check.event_category;
  event.visibility = check.visibility;
  event.translations_jsonb = check.translations_jsonb;
  if (Number.isFinite(check.sort_order)) {
    event.sort_order = check.sort_order;
  }
  event.updated_at = new Date().toISOString();
  return { ok: true, event };
}

function deleteCalendarEvent(store, eventId) {
  store.school_calendar_events = Array.isArray(store.school_calendar_events)
    ? store.school_calendar_events
    : [];
  const idx = store.school_calendar_events.findIndex((e) => e && e.id === eventId);
  if (idx === -1) {
    return { ok: false, status: 404, code: 'NOT_FOUND', message: 'Calendar event not found.' };
  }
  const [removed] = store.school_calendar_events.splice(idx, 1);
  return { ok: true, deleted: removed };
}

// =============================================================================
// SECTION 6 — TUITION & TRIAL COST MANAGER (Story 4.3, FR-20C)
// =============================================================================

function getTuitionManagerData(store) {
  const currency = store.currency || 'USD';
  const grades = (Array.isArray(store.school_grades) ? store.school_grades : [])
    .filter((g) => g && g.is_active !== false)
    .slice()
    .sort((a, b) => (Number(a.sort_order) || 100) - (Number(b.sort_order) || 100));
  const rawSchedules = Array.isArray(store.tuition_schedules) ? store.tuition_schedules : [];

  const schedules = grades.map((grade) => {
    const existing = rawSchedules.find(
      (s) => s && (s.grade_id === grade.id || s.grade_slug === grade.slug)
    );
    const defaultTrial =
      (store.trial_fee_summary && Number.isFinite(Number(store.trial_fee_summary.amount)))
        ? Number(store.trial_fee_summary.amount)
        : 150;
    return {
      id: existing ? existing.id : `tuition-${grade.id}`,
      grade_id: grade.id,
      grade_slug: grade.slug,
      grade_name_en: (grade.translations_jsonb && grade.translations_jsonb.en && grade.translations_jsonb.en.name) || grade.slug,
      grade_name_es: (grade.translations_jsonb && grade.translations_jsonb.es && grade.translations_jsonb.es.name) || grade.slug,
      annual_tuition: existing ? Number(existing.annual_tuition) : 0,
      semester_tuition: existing ? Number(existing.semester_tuition) : 0,
      materials_fee: existing ? Number(existing.materials_fee) : 0,
      trial_fee: existing ? Number(existing.trial_fee) : defaultTrial,
      currency: existing ? existing.currency || currency : currency,
      sort_order: Number(grade.sort_order) || 100,
      has_saved_schedule: Boolean(existing),
      translations_jsonb: existing && existing.translations_jsonb
        ? existing.translations_jsonb
        : {
            en: {
              schedule_label: 'Mon–Fri · 8:00 a.m. – 2:00 p.m.',
              materials_description: 'Includes Main Lesson books and classroom materials.',
              trial_description: 'Two full days with snack & lunch provided by the school kitchen.',
              notes: ''
            },
            es: {
              schedule_label: 'Lun–Vie · 8:00 a. m. – 2:00 p. m.',
              materials_description: 'Incluye cuadernos de Clase Principal y materiales del aula.',
              trial_description: 'Dos días completos con merienda y almuerzo incluidos.',
              notes: ''
            }
          }
    };
  });

  return {
    currency,
    trial_fee_summary: store.trial_fee_summary || null,
    schedules
  };
}

function updateTuitionData(store, payload = {}) {
  store.tuition_schedules = Array.isArray(store.tuition_schedules) ? store.tuition_schedules : [];
  store.school_grades = Array.isArray(store.school_grades) ? store.school_grades : [];
  const nowIso = new Date().toISOString();
  const currency = sanitizeText(payload.currency || store.currency || 'USD').toUpperCase() || 'USD';
  store.currency = currency;

  // 1. Optional Trial Fee Summary update
  if (payload.trial_fee_summary) {
    const tfs = payload.trial_fee_summary;
    const amount = Number(tfs.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      return {
        ok: false,
        status: 422,
        code: 'INVALID_AMOUNT',
        message: 'El costo del Trial debe ser un número mayor o igual a 0.'
      };
    }
    const rawTr = tfs.translations_jsonb || {};
    const enTitle = sanitizeText((rawTr.en && rawTr.en.title) || '');
    const esTitle = sanitizeText((rawTr.es && rawTr.es.title) || '');
    const enDesc = sanitizeText((rawTr.en && rawTr.en.description) || '');
    const esDesc = sanitizeText((rawTr.es && rawTr.es.description) || '');
    const missing = [];
    if (!enTitle) missing.push({ lang: 'en', field: 'title', label: 'Título del Trial (EN)' });
    if (!esTitle) missing.push({ lang: 'es', field: 'title', label: 'Título del Trial (ES)' });
    if (!enDesc) missing.push({ lang: 'en', field: 'description', label: 'Descripción del Trial (EN)' });
    if (!esDesc) missing.push({ lang: 'es', field: 'description', label: 'Descripción del Trial (ES)' });
    if (missing.length > 0) {
      return {
        ok: false,
        status: 422,
        code: 'BILINGUAL_INCOMPLETE',
        missing_fields: missing,
        message: `Completa el campo '${missing[0].label}' antes de guardar el costo del Trial.`
      };
    }

    store.trial_fee_summary = {
      amount,
      formatted: formatMoneyAmount(amount, currency),
      translations_jsonb: {
        en: { title: enTitle, description: enDesc },
        es: { title: esTitle, description: esDesc }
      },
      updated_at: nowIso
    };

    if (payload.sync_to_grades !== false) {
      for (const s of store.tuition_schedules) {
        if (s) {
          s.trial_fee = amount;
          s.updated_at = nowIso;
        }
      }
    }
  }

  // 2. Optional grade schedule(s) update
  const incomingSchedules = Array.isArray(payload.schedules)
    ? payload.schedules
    : payload.schedule
      ? [payload.schedule]
      : [];

  for (const item of incomingSchedules) {
    if (!item) continue;
    const grade = store.school_grades.find(
      (g) => g && (g.id === item.grade_id || (item.grade_slug && g.slug === item.grade_slug))
    );
    if (!grade) {
      return {
        ok: false,
        status: 422,
        code: 'GRADE_NOT_FOUND',
        message: `Grade not found: ${item.grade_id || item.grade_slug || ''}`
      };
    }

    const annual = Number(item.annual_tuition);
    const semester = Number(item.semester_tuition);
    const materials = Number(item.materials_fee);
    const trial = item.trial_fee !== undefined ? Number(item.trial_fee) : (store.trial_fee_summary ? Number(store.trial_fee_summary.amount) : 150);
    if (
      !Number.isFinite(annual) || annual < 0 ||
      !Number.isFinite(semester) || semester < 0 ||
      !Number.isFinite(materials) || materials < 0 ||
      !Number.isFinite(trial) || trial < 0
    ) {
      return {
        ok: false,
        status: 422,
        code: 'INVALID_AMOUNT',
        message: 'Los montos de colegiatura, materiales y Trial deben ser números válidos mayores o iguales a 0.'
      };
    }

    const existing = store.tuition_schedules.find(
      (s) => s && (s.grade_id === grade.id || s.grade_slug === grade.slug)
    );
    const rawTr = item.translations_jsonb || {};
    const prevTr = (existing && existing.translations_jsonb) || {};
    const buildLang = (lang) => {
      const inc = rawTr[lang] || {};
      const prev = prevTr[lang] || {};
      return {
        schedule_label: sanitizeText(inc.schedule_label !== undefined ? inc.schedule_label : prev.schedule_label || ''),
        materials_description: sanitizeText(inc.materials_description !== undefined ? inc.materials_description : prev.materials_description || ''),
        trial_description: sanitizeText(inc.trial_description !== undefined ? inc.trial_description : prev.trial_description || ''),
        notes: sanitizeText(inc.notes !== undefined ? inc.notes : prev.notes || '')
      };
    };

    const translations = { en: buildLang('en'), es: buildLang('es') };
    const missing = [];
    for (const field of ['schedule_label', 'materials_description']) {
      const labelBase = field === 'schedule_label' ? 'Horario' : 'Descripción de materiales';
      for (const lang of ['en', 'es']) {
        if (!translations[lang][field]) {
          missing.push({ lang, field, label: `${labelBase} (${lang.toUpperCase()})` });
        }
      }
    }
    if (missing.length > 0) {
      return {
        ok: false,
        status: 422,
        code: 'BILINGUAL_INCOMPLETE',
        missing_fields: missing,
        message: `Completa el campo '${missing[0].label}' antes de guardar la colegiatura.`
      };
    }

    const itemCurrency = sanitizeText(item.currency || currency).toUpperCase() || currency;
    if (existing) {
      existing.grade_id = grade.id;
      existing.grade_slug = grade.slug;
      existing.annual_tuition = annual;
      existing.semester_tuition = semester;
      existing.materials_fee = materials;
      existing.trial_fee = trial;
      existing.currency = itemCurrency;
      existing.sort_order = Number(grade.sort_order) || existing.sort_order || 100;
      existing.translations_jsonb = translations;
      existing.updated_at = nowIso;
    } else {
      store.tuition_schedules.push({
        id: `tuition-${grade.id}`,
        grade_id: grade.id,
        grade_slug: grade.slug,
        annual_tuition: annual,
        semester_tuition: semester,
        materials_fee: materials,
        trial_fee: trial,
        currency: itemCurrency,
        sort_order: Number(grade.sort_order) || 100,
        translations_jsonb: translations,
        updated_at: nowIso
      });
    }
  }

  return { ok: true, ...getTuitionManagerData(store) };
}

module.exports = {
  VALID_CALENDAR_CATEGORIES,
  VALID_CALENDAR_VISIBILITIES,
  listTeachers,
  upsertTeacher,
  setTeacherActiveStatus,
  reorderTeachers,
  listLetters,
  updateLetter,
  listVisitFeedbacks,
  resolveBroadcastSegment,
  previewBroadcast,
  sendBroadcast,
  listCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  getTuitionManagerData,
  updateTuitionData
};
