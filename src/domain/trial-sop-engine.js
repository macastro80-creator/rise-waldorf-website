/**
 * RISE Waldorf School (crwaldorf.org) — Native Two-Day Trial SOP Engine
 * Implements Story 3.5 & `SOP-NEW-STUDENTS-DIGITAL.md`:
 *  - Automatic `holiday_break` & `field_trip` calendar conflict detection
 *  - 9-item Day-of Visit Preparation Checklist with live synced state
 *  - Anastasia invoice alert (`[ Visit Approved ]` -> `[ Invoice Sent ]`) & Justin `[ Payment Confirmed ]`
 *  - Trial Confirmation Email (CC Anastasia, Calendly link, water bottle, change of clothes, snack & lunch, allergies)
 *  - Classroom/Subject Teachers & Kitchen Staff (highlighted allergies) notifications
 *  - Thursday Faculty Agenda Digest (verifying zero field-trip crossovers & flagging unpaid invoices)
 *  - Day-Before Family Reminder
 *  - Day-of tokenized Teacher Observation link (`/trial/observation/?token=...`)
 *  - Day-after tokenized Family Feedback link (`/visit/feedback/?token=...`, CC Anastasia & Amanda)
 */

'use strict';

const crypto = require('node:crypto');
const { isValidIsoDate } = require('./age-grade-calculator.js');
const { enqueueStaffNotification } = require('./lot-router.js');
const { DEFAULT_CALENDLY_URL } = require('./letters-engine.js');
const {
  AMANDA_EMAIL,
  ANASTASIA_EMAIL,
  JAKY_EMAIL,
  getCostaRicaDateIso,
  toCostaRica1415Iso,
  issueActionToken
} = require('./alert-scheduler.js');

const DEFAULT_SECRET = process.env.HUB_SESSION_SECRET || 'rws-crwaldorf-hmac-secret-2026-santa-elena';
const KITCHEN_EMAIL = 'kitchen@crwaldorf.org';
const FACULTY_EMAIL = 'teachers@crwaldorf.org';

const DAY_OF_CHECKLIST_ITEMS = [
  { key: 'on_school_calendar', label_en: 'Student is on the school calendar', label_es: 'El estudiante está en el calendario escolar', auto: true },
  { key: 'teacher_reviewed_file', label_en: 'Classroom teacher has reviewed the student file', label_es: 'El maestro de aula revisó el expediente', auto: false },
  { key: 'on_visiting_list', label_en: 'Student is on the office Visiting Student list', label_es: 'El estudiante está en la lista de visitantes', auto: true },
  { key: 'payment_received', label_en: 'Payment has been received (Justin confirmed)', label_es: 'Pago recibido (confirmado por Justin)', auto: true },
  { key: 'family_received_confirmation', label_en: 'Family received visit confirmation email', label_es: 'La familia recibió correo de confirmación', auto: true },
  { key: 'amanda_interview_scheduled', label_en: "Amanda's interview with the family is scheduled/completed", label_es: 'Entrevista con Amanda agendada/completada', auto: true },
  { key: 'kitchen_notified', label_en: 'Kitchen has been notified about the visiting student', label_es: 'Cocina notificada sobre el estudiante visitante', auto: true },
  { key: 'allergies_confirmed', label_en: 'Allergies / dietary restrictions confirmed for Kitchen', label_es: 'Alergias / restricciones confirmadas para Cocina', auto: false },
  { key: 'classroom_materials_ready', label_en: 'Classroom materials needed for the student are ready', label_es: 'Materiales de aula listos para el estudiante', auto: false }
];

function checkTrialCalendarConflicts(store, startDate, endDate) {
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate) || endDate < startDate) {
    return { hasConflict: false, conflicts: [] };
  }
  const events = Array.isArray(store.school_calendar_events) ? store.school_calendar_events : [];
  const conflicts = [];

  for (const ev of events) {
    if (!ev) continue;
    if (ev.event_category !== 'holiday_break' && ev.event_category !== 'field_trip') continue;
    if (!isValidIsoDate(ev.start_date) || !isValidIsoDate(ev.end_date)) continue;

    // Range overlap: startA <= endB && endA >= startB
    if (startDate <= ev.end_date && endDate >= ev.start_date) {
      const tr = ev.translations_jsonb || {};
      conflicts.push({
        id: ev.id,
        event_category: ev.event_category,
        visibility: ev.visibility || 'public',
        start_date: ev.start_date,
        end_date: ev.end_date,
        title_en: (tr.en && tr.en.title) || ev.id,
        title_es: (tr.es && tr.es.title) || (tr.en && tr.en.title) || ev.id
      });
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflicts
  };
}

function buildDayOfChecklist(family, children = [], store = {}) {
  const saved = (family && family.day_of_checklist_jsonb && typeof family.day_of_checklist_jsonb === 'object')
    ? family.day_of_checklist_jsonb
    : {};
  const allergiesList = (Array.isArray(children) ? children : [])
    .filter((c) => c && c.allergies_dietary)
    .map((c) => `${c.child_name}: ${c.allergies_dietary}`);

  const autoState = {
    on_school_calendar: Boolean(family.trial_start_date && family.trial_end_date),
    on_visiting_list: Boolean(family.trial_start_date || family.tentative_visit_date),
    payment_received: Boolean(family.payment_confirmed_at),
    family_received_confirmation: Boolean(family.teachers_notified_at || family.trial_confirmation_sent_at),
    amanda_interview_scheduled: Boolean(family.amanda_interview_completed_at || family.visit_approved_at),
    kitchen_notified: Boolean(family.kitchen_notified_at)
  };

  const items = DAY_OF_CHECKLIST_ITEMS.map((def) => {
    const checked = def.auto
      ? Boolean(autoState[def.key] || saved[def.key])
      : Boolean(saved[def.key]);
    return {
      key: def.key,
      label_en: def.label_en,
      label_es: def.label_es,
      auto: def.auto,
      checked
    };
  });

  const conflictCheck = family.trial_start_date && family.trial_end_date
    ? checkTrialCalendarConflicts(store, family.trial_start_date, family.trial_end_date)
    : { hasConflict: false, conflicts: [] };

  return {
    items,
    completed_count: items.filter((i) => i.checked).length,
    total_count: items.length,
    allergies_summary: allergiesList,
    calendar_conflicts: conflictCheck.conflicts
  };
}

function queueAnastasiaInvoiceAlert(store, family, children = []) {
  return enqueueStaffNotification(store, {
    jobType: 'anastasia_invoice_alert',
    recipients: [ANASTASIA_EMAIL],
    cc: [JAKY_EMAIL],
    subject: `[RISE Invoice Request] Send Trial/Visit invoice — ${family.parent_names} (${family.reference_code})`,
    familyId: family.id,
    payload: {
      reference_code: family.reference_code,
      parent_names: family.parent_names,
      email: family.email,
      whatsapp_phone: family.whatsapp_phone,
      children: children.map((c) => ({
        child_name: c.child_name,
        birth_date: c.birth_date,
        estimated_grade_label: c.estimated_grade_label
      })),
      action_required: 'Send invoice and toggle [ Invoice Sent ] inside /admin-hub/'
    }
  });
}

function buildAllergiesHighlight(children = []) {
  return children.map((c) => ({
    child_name: c.child_name,
    allergies_dietary: c.allergies_dietary || 'None reported'
  }));
}

function findSopTemplate(store, slotNumber) {
  const letters = Array.isArray(store.aspirational_letters) ? store.aspirational_letters : [];
  return letters.find((l) => l && Number(l.slot_number) === Number(slotNumber) && l.is_active !== false) || null;
}

function interpolateTemplate(text, vars = {}) {
  return String(text || '')
    .replace(/\{\{([a-z0-9_]+)\}\}/gi, (_m, key) =>
      vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
    )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function resolveGradeLabelForChild(store, child, locale = 'en') {
  const grades = Array.isArray(store.school_grades) ? store.school_grades : [];
  const gradeId = child.assigned_grade_id || child.estimated_grade_id;
  const g = gradeId ? grades.find((x) => x && x.id === gradeId) : null;
  if (g && g.translations_jsonb) {
    return (g.translations_jsonb[locale] && g.translations_jsonb[locale].name) || g.slug;
  }
  if (child.estimated_grade_label) {
    return child.estimated_grade_label[locale] || child.estimated_grade_label.en || 'Placement Pending';
  }
  return locale === 'es' ? 'Ubicación pendiente' : 'Placement Pending';
}

function confirmTrialAndNotify(store, family, options = {}) {
  const {
    trialStartDate,
    trialEndDate,
    acknowledgeConflict = false,
    actor = 'jaky',
    secret = DEFAULT_SECRET,
    siteConfig = null,
    now = new Date()
  } = options;

  if (!isValidIsoDate(trialStartDate) || !isValidIsoDate(trialEndDate) || trialEndDate < trialStartDate) {
    return {
      ok: false,
      code: 'INVALID_TRIAL_DATES',
      message: 'Please provide valid trial_start_date and trial_end_date (YYYY-MM-DD).'
    };
  }

  const conflictCheck = checkTrialCalendarConflicts(store, trialStartDate, trialEndDate);
  if (conflictCheck.hasConflict && !acknowledgeConflict) {
    return {
      ok: false,
      code: 'CALENDAR_CONFLICT',
      message: 'Selected trial dates overlap with a holiday break or field trip.',
      conflicts: conflictCheck.conflicts
    };
  }

  const nowIso = (now instanceof Date ? now : new Date(now)).toISOString();
  const locale = family.preferred_locale === 'es' ? 'es' : 'en';
  const children = (store.family_children || []).filter((c) => c && c.family_id === family.id);
  const calendlyUrl =
    (siteConfig && siteConfig.external_links && siteConfig.external_links.director_calendly_url) ||
    DEFAULT_CALENDLY_URL;

  family.status = 'in_trial';
  family.trial_start_date = trialStartDate;
  family.trial_end_date = trialEndDate;
  family.next_alert_at = toCostaRica1415Iso(trialEndDate);
  family.teachers_notified_at = nowIso;
  family.kitchen_notified_at = nowIso;
  family.faculty_agenda_added_at = nowIso;
  family.trial_confirmation_sent_at = nowIso;
  family.updated_at = nowIso;

  const childSummary = children.map((c) => ({
    id: c.id,
    child_name: c.child_name,
    birth_date: c.birth_date,
    grade: resolveGradeLabelForChild(store, c, locale),
    allergies_dietary: c.allergies_dietary || null,
    student_background_notes: c.student_background_notes || null
  }));

  const includeCalendly = !family.amanda_interview_completed_at;
  const childrenSummaryStr = childSummary.map((c) => `${c.child_name} (${c.grade})`).join(', ');
  const calendlyBlock = includeCalendly
    ? locale === 'es'
      ? `Si aún no han agendado su entrevista con la directora Amanda Easton (45 min): ${calendlyUrl}`
      : `If you have not yet booked your 45-minute interview with Director Amanda Easton: ${calendlyUrl}`
    : '';
  const defaultConfirmSubject =
    locale === 'es'
      ? `Confirmación de Trial de Dos Días — RISE Waldorf School (${trialStartDate})`
      : `Two-Day Trial Confirmation — RISE Waldorf School (${trialStartDate})`;
  const defaultConfirmBody =
    locale === 'es'
      ? [
          `¡Hola ${family.parent_names}! Nos alegra confirmar el Trial de dos días en RISE Waldorf School.`,
          `Fechas: ${trialStartDate} al ${trialEndDate} (8:00 a. m. – 2:00 p. m.).`,
          `Estudiantes y grado: ${childrenSummaryStr}.`,
          calendlyBlock,
          `Por favor traer: botella de agua (water bottle) y muda de ropa extra (change of clothes).`,
          `Alimentación: la escuela provee merienda y almuerzo (snack and lunch provided by the school).`,
          `Alergias / restricciones dietéticas: por favor confirmen que cualquier alergia esté reportada con claridad.`
        ].filter(Boolean).join('\n\n')
      : [
          `Hello ${family.parent_names}! We look forward to welcoming your family for a Two-Day Trial at RISE Waldorf School.`,
          `Dates: ${trialStartDate} to ${trialEndDate} (8:00 a.m. – 2:00 p.m.).`,
          `Student & classroom: ${childrenSummaryStr}.`,
          calendlyBlock,
          `What to bring: please pack a water bottle and a change of clothes.`,
          `Meals: snack and lunch are provided by the school.`,
          `Allergies / dietary restrictions: please double-check that any allergies or dietary restrictions are clearly listed.`
        ].filter(Boolean).join('\n\n');

  const tpl101 = findSopTemplate(store, 101);
  const tr101 = tpl101 && tpl101.translations_jsonb && tpl101.translations_jsonb[locale];
  const tplVars = {
    parent_names: family.parent_names || '',
    trial_start_date: trialStartDate,
    trial_end_date: trialEndDate,
    children_summary: childrenSummaryStr,
    calendly_block: calendlyBlock
  };
  const confirmationSubject =
    tr101 && tr101.subject ? interpolateTemplate(tr101.subject, tplVars) : defaultConfirmSubject;
  const confirmationBody =
    tr101 && tr101.body_markdown
      ? interpolateTemplate(tr101.body_markdown, tplVars)
      : defaultConfirmBody;

  const confirmationJob = enqueueStaffNotification(store, {
    jobType: 'trial_confirmation_email',
    recipients: [family.email],
    cc: [ANASTASIA_EMAIL],
    subject: confirmationSubject,
    familyId: family.id,
    payload: {
      locale,
      trial_start_date: trialStartDate,
      trial_end_date: trialEndDate,
      school_hours: '8:00 a.m. – 2:00 p.m.',
      calendly_url: includeCalendly ? calendlyUrl : null,
      items_to_bring: ['water bottle', 'change of clothes'],
      meals_included: 'snack and lunch provided by the school',
      allergies_reminder: true,
      children: childSummary,
      body_markdown: confirmationBody
    }
  });

  const teacherObsTokenIssued = issueActionToken(
    store,
    {
      familyId: family.id,
      actionCategory: 'teacher_observation',
      actionValue: 'submit',
      expiresInHours: 336,
      now
    },
    secret
  );
  const observationUrl = `/trial/observation/?token=${encodeURIComponent(teacherObsTokenIssued.token)}`;

  const teacherJob = enqueueStaffNotification(store, {
    jobType: 'trial_teacher_notification',
    recipients: [FACULTY_EMAIL, AMANDA_EMAIL],
    cc: [JAKY_EMAIL],
    subject: `[RISE Visiting Student] ${childSummary.map((c) => c.child_name).join(', ')} (${trialStartDate} – ${trialEndDate})`,
    familyId: family.id,
    payload: {
      trial_start_date: trialStartDate,
      trial_end_date: trialEndDate,
      children: childSummary,
      profile_link: `/admin-hub/#family-${family.id}`,
      observation_url: observationUrl
    }
  });

  const allergiesHighlight = buildAllergiesHighlight(children);
  const kitchenJob = enqueueStaffNotification(store, {
    jobType: 'trial_kitchen_notification',
    recipients: [KITCHEN_EMAIL],
    cc: [JAKY_EMAIL],
    subject: `[RISE Kitchen Alert] Visiting student meals & allergies (${trialStartDate} – ${trialEndDate})`,
    familyId: family.id,
    payload: {
      trial_start_date: trialStartDate,
      trial_end_date: trialEndDate,
      allergies_highlight: allergiesHighlight,
      meals: 'snack and lunch'
    }
  });

  store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
  store.admissions_events.push({
    id: crypto.randomUUID(),
    family_id: family.id,
    event_type: 'trial_started',
    actor,
    metadata_json: {
      trial_start_date: trialStartDate,
      trial_end_date: trialEndDate,
      acknowledged_conflict: Boolean(acknowledgeConflict && conflictCheck.hasConflict),
      conflicts: conflictCheck.conflicts,
      confirmation_job_id: confirmationJob.id,
      teacher_job_id: teacherJob.id,
      kitchen_job_id: kitchenJob.id
    },
    occurred_at: nowIso
  });

  return {
    ok: true,
    family,
    conflicts: conflictCheck.conflicts,
    observation_url: observationUrl,
    observation_token: teacherObsTokenIssued.token,
    jobs: {
      confirmation: confirmationJob,
      teacher: teacherJob,
      kitchen: kitchenJob
    }
  };
}

function runThursdayFacultyDigest(store, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const todayCR = getCostaRicaDateIso(now);
  const horizonMs = Date.parse(`${todayCR}T12:00:00.000Z`) + 8 * 86400 * 1000;
  const horizonDate = new Date(horizonMs).toISOString().slice(0, 10);

  const families = (store.families || []).filter(
    (f) =>
      f &&
      !f.admissions_alerts_halted &&
      f.status === 'in_trial' &&
      isValidIsoDate(f.trial_start_date) &&
      f.trial_start_date >= todayCR &&
      f.trial_start_date <= horizonDate
  );

  const entries = families.map((f) => {
    const children = (store.family_children || []).filter((c) => c && c.family_id === f.id);
    const conflictCheck = checkTrialCalendarConflicts(store, f.trial_start_date, f.trial_end_date || f.trial_start_date);
    const unpaid = !f.payment_confirmed_at;
    return {
      family_id: f.id,
      reference_code: f.reference_code,
      parent_names: f.parent_names,
      student_names: children.map((c) => c.child_name),
      grades: children.map((c) => resolveGradeLabelForChild(store, c, 'en')),
      trial_start_date: f.trial_start_date,
      trial_end_date: f.trial_end_date,
      field_trip_clash: conflictCheck.hasConflict,
      conflicts: conflictCheck.conflicts,
      payment_confirmed: !unpaid,
      unpaid_flag_for_jaky: unpaid
    };
  });

  const unpaidCount = entries.filter((e) => e.unpaid_flag_for_jaky).length;
  const conflictCount = entries.filter((e) => e.field_trip_clash).length;
  const tpl102 = findSopTemplate(store, 102);
  const tr102 = tpl102 && tpl102.translations_jsonb && tpl102.translations_jsonb.en;
  const digestVars = {
    digest_date_cr: todayCR,
    entries_count: entries.length,
    unpaid_count: unpaidCount,
    conflict_count: conflictCount
  };
  const digestSubject =
    tr102 && tr102.subject
      ? interpolateTemplate(tr102.subject, digestVars)
      : `[RISE Thursday Faculty Agenda Digest] ${entries.length} upcoming trial(s) (${todayCR})`;
  const digestBody =
    tr102 && tr102.body_markdown
      ? interpolateTemplate(tr102.body_markdown, digestVars)
      : undefined;

  const job = enqueueStaffNotification(store, {
    jobType: 'thursday_faculty_digest',
    recipients: [JAKY_EMAIL, AMANDA_EMAIL],
    subject: digestSubject,
    familyId: null,
    payload: {
      digest_date_cr: todayCR,
      horizon_date: horizonDate,
      entries,
      unpaid_count: unpaidCount,
      conflict_count: conflictCount,
      body_markdown: digestBody
    }
  });

  return {
    ok: true,
    entries,
    unpaid_count: unpaidCount,
    conflict_count: conflictCount,
    job
  };
}

function runDayBeforeTrialReminders(store, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const todayCR = getCostaRicaDateIso(now);
  const tomorrowDate = new Date(Date.parse(`${todayCR}T12:00:00.000Z`) + 86400 * 1000)
    .toISOString()
    .slice(0, 10);

  store.outbox_jobs = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];
  const jobs = [];

  for (const family of store.families || []) {
    if (!family || family.admissions_alerts_halted || family.status !== 'in_trial') continue;
    if (family.trial_start_date !== tomorrowDate) continue;

    const alreadySent = store.outbox_jobs.some(
      (j) =>
        j &&
        j.job_type === 'trial_day_before_reminder' &&
        j.family_id === family.id &&
        j.payload &&
        j.payload.trial_start_date === tomorrowDate
    );
    if (alreadySent) continue;

    const locale = family.preferred_locale === 'es' ? 'es' : 'en';
    const tpl103 = findSopTemplate(store, 103);
    const tr103 = tpl103 && tpl103.translations_jsonb && tpl103.translations_jsonb[locale];
    const remVars = {
      parent_names: family.parent_names || '',
      trial_start_date: tomorrowDate
    };
    const remSubject =
      tr103 && tr103.subject
        ? interpolateTemplate(tr103.subject, remVars)
        : locale === 'es'
          ? `¡Nos vemos mañana en RISE Waldorf School! (${tomorrowDate})`
          : `See you tomorrow at RISE Waldorf School! (${tomorrowDate})`;
    const remBody =
      tr103 && tr103.body_markdown
        ? interpolateTemplate(tr103.body_markdown, remVars)
        : locale === 'es'
          ? 'Recuerden traer botella de agua y muda de ropa extra. Merienda y almuerzo incluidos.'
          : 'Please remember a water bottle and a change of clothes. Snack and lunch are provided.';
    const job = enqueueStaffNotification(store, {
      jobType: 'trial_day_before_reminder',
      recipients: [family.email],
      subject: remSubject,
      familyId: family.id,
      payload: {
        locale,
        trial_start_date: tomorrowDate,
        school_hours: '8:00 a.m. – 2:00 p.m.',
        reminder: remBody,
        body_markdown: remBody
      }
    });
    jobs.push(job);
  }

  return { ok: true, tomorrow_date_cr: tomorrowDate, dispatchedCount: jobs.length, jobs };
}

function dispatchDayOfTeacherObservationLinks(store, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const secret = options.secret || DEFAULT_SECRET;
  const todayCR = getCostaRicaDateIso(now);
  const jobs = [];

  for (const family of store.families || []) {
    if (!family || family.admissions_alerts_halted || family.status !== 'in_trial') continue;
    const activeDay =
      isValidIsoDate(family.trial_start_date) &&
      isValidIsoDate(family.trial_end_date) &&
      todayCR >= family.trial_start_date &&
      todayCR <= family.trial_end_date;
    if (!activeDay) continue;

    const issued = issueActionToken(
      store,
      {
        familyId: family.id,
        actionCategory: 'teacher_observation',
        actionValue: 'submit',
        expiresInHours: 168,
        now
      },
      secret
    );
    const observationUrl = `/trial/observation/?token=${encodeURIComponent(issued.token)}`;
    const job = enqueueStaffNotification(store, {
      jobType: 'teacher_observation_link',
      recipients: [FACULTY_EMAIL],
      cc: [JAKY_EMAIL],
      subject: `[RISE Teacher Observation] ${family.parent_names} (${todayCR})`,
      familyId: family.id,
      payload: {
        observation_url: observationUrl,
        token: issued.token,
        date_cr: todayCR
      }
    });
    jobs.push(job);
  }

  return { ok: true, date_cr: todayCR, dispatchedCount: jobs.length, jobs };
}

function dispatchDayAfterTrialFeedbackLinks(store, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const secret = options.secret || DEFAULT_SECRET;
  const todayCR = getCostaRicaDateIso(now);
  const yesterdayDate = new Date(Date.parse(`${todayCR}T12:00:00.000Z`) - 86400 * 1000)
    .toISOString()
    .slice(0, 10);
  const jobs = [];

  for (const family of store.families || []) {
    if (!family || family.admissions_alerts_halted || family.status !== 'in_trial') continue;
    if (family.trial_end_date !== yesterdayDate) continue;

    const locale = family.preferred_locale === 'es' ? 'es' : 'en';
    const issued = issueActionToken(
      store,
      {
        familyId: family.id,
        actionCategory: 'visit_feedback',
        actionValue: 'submit',
        expiresInHours: 720,
        now
      },
      secret
    );
    const feedbackUrl =
      locale === 'es'
        ? `/es/visit/feedback/?token=${encodeURIComponent(issued.token)}`
        : `/visit/feedback/?token=${encodeURIComponent(issued.token)}`;

    const job = enqueueStaffNotification(store, {
      jobType: 'post_trial_feedback_email',
      recipients: [family.email],
      cc: [ANASTASIA_EMAIL, AMANDA_EMAIL],
      subject:
        locale === 'es'
          ? 'Gracias por compartir el Trial en RISE Waldorf School'
          : 'Thank you for your Two-Day Trial at RISE Waldorf School',
      familyId: family.id,
      payload: {
        locale,
        feedback_url: feedbackUrl,
        token: issued.token,
        trial_end_date: yesterdayDate
      }
    });
    jobs.push(job);
  }

  return { ok: true, yesterday_date_cr: yesterdayDate, dispatchedCount: jobs.length, jobs };
}

module.exports = {
  DAY_OF_CHECKLIST_ITEMS,
  KITCHEN_EMAIL,
  FACULTY_EMAIL,
  checkTrialCalendarConflicts,
  buildDayOfChecklist,
  queueAnastasiaInvoiceAlert,
  confirmTrialAndNotify,
  runThursdayFacultyDigest,
  runDayBeforeTrialReminders,
  dispatchDayOfTeacherObservationLinks,
  dispatchDayAfterTrialFeedbackLinks
};
