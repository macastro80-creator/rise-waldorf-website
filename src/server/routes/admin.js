/**
 * RISE Waldorf School (crwaldorf.org) — Admin Hub HTTP API Routes
 * All `/api/admin/*` endpoints strictly enforce `requireAdminApi` (`rws_admin_session`,
 * `HTTP 401` unauthenticated, `HTTP 403` cross-role, `noindex`, `private, no-store`).
 *
 * Governed by: FR-15, FR-16, FR-17, FR-18, FR-21, FR-25, NFR-3, NFR-7, AD-5, AD-6, AD-7, AD-8.
 */

'use strict';

const crypto = require('node:crypto');
const { requireAdminApi } = require('../middleware/role-auth.js');
const { isValidIsoDate } = require('../../domain/age-grade-calculator.js');
const {
  evaluatePendingAlerts,
  executeAlertAction,
  AMANDA_EMAIL
} = require('../../domain/alert-scheduler.js');
const {
  checkTrialCalendarConflicts,
  buildDayOfChecklist,
  queueAnastasiaInvoiceAlert,
  confirmTrialAndNotify,
  runThursdayFacultyDigest,
  runDayBeforeTrialReminders,
  dispatchDayOfTeacherObservationLinks,
  dispatchDayAfterTrialFeedbackLinks
} = require('../../domain/trial-sop-engine.js');
const {
  updateAgeCutoffDate,
  createGrade,
  combineGrades,
  splitGrade,
  assignChildToGrade,
  setTeacherGradeAssignment
} = require('../../domain/grades-engine.js');
const { processOutboxQueue } = require('../../domain/lot-router.js');
const {
  listTeachers,
  upsertTeacher,
  setTeacherActiveStatus,
  reorderTeachers,
  listLetters,
  updateLetter,
  listVisitFeedbacks,
  previewBroadcast,
  sendBroadcast,
  listCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  getTuitionManagerData,
  updateTuitionData
} = require('../../domain/editorial-engine.js');

const VALID_PIPELINE_STATUSES = new Set([
  'new',
  'visit_scheduled',
  'visited',
  'in_trial',
  'enrolled',
  'waitlist',
  'discarded_by_family',
  'discarded_by_school'
]);

function hydrateFamilySummary(family, store) {
  const children = (store.family_children || []).filter((c) => c && c.family_id === family.id);
  const feedbacks = (store.visit_feedbacks || [])
    .filter((fb) => fb && fb.family_id === family.id)
    .sort((a, b) => Date.parse(b.submitted_at || 0) - Date.parse(a.submitted_at || 0));
  const observations = (store.teacher_observations || [])
    .filter((ob) => ob && ob.family_id === family.id)
    .sort((a, b) => Date.parse(b.submitted_at || 0) - Date.parse(a.submitted_at || 0));
  const events = (store.admissions_events || [])
    .filter((ev) => ev && ev.family_id === family.id)
    .sort((a, b) => Date.parse(b.occurred_at || 0) - Date.parse(a.occurred_at || 0));
  const dayOfChecklist = buildDayOfChecklist(family, children, store);

  return {
    ...family,
    children,
    visit_feedbacks: feedbacks,
    teacher_observations: observations,
    admissions_events: events,
    day_of_checklist: dayOfChecklist,
    calendar_conflicts: dayOfChecklist.calendar_conflicts
  };
}

function filterFamilies(store, queryParams) {
  const startedAt = process.hrtime.bigint();
  const quickFilter = (queryParams.get('quick_filter') || '').trim();
  const statusFilter = (queryParams.get('status') || '').trim();
  const birthFrom = (queryParams.get('birth_date_from') || '').trim();
  const birthTo = (queryParams.get('birth_date_to') || '').trim();
  const search = (queryParams.get('q') || '').trim().toLowerCase();

  const hasBirthRange = Boolean(birthFrom || birthTo);
  const families = Array.isArray(store.families) ? store.families : [];
  const allChildren = Array.isArray(store.family_children) ? store.family_children : [];

  const matchedFamilies = [];
  let matchedChildrenCount = 0;

  for (const family of families) {
    if (!family) continue;
    if (statusFilter && family.status !== statusFilter) continue;

    if (quickFilter === 'lots') {
      if (!Array.isArray(family.intentions) || !family.intentions.includes('community_lots')) continue;
    } else if (quickFilter === 'visited') {
      if (family.status !== 'visited') continue;
    } else if (quickFilter === 'trial') {
      if (family.status !== 'in_trial') continue;
    } else if (quickFilter === 'waitlist') {
      const fKids = allChildren.filter((c) => c && c.family_id === family.id);
      if (family.status !== 'waitlist' && !fKids.some((c) => c.is_future_grade_waitlist)) continue;
    }

    if (search) {
      const fKids = allChildren.filter((c) => c && c.family_id === family.id);
      const hay = [
        family.parent_names,
        family.email,
        family.whatsapp_phone,
        family.reference_code,
        ...fKids.map((c) => c.child_name)
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(search)) continue;
    }

    let kids = allChildren.filter((c) => c && c.family_id === family.id);
    if (hasBirthRange) {
      const matchingKids = kids.filter((c) => {
        if (!c || !isValidIsoDate(c.birth_date)) return false;
        if (birthFrom && c.birth_date < birthFrom) return false;
        if (birthTo && c.birth_date > birthTo) return false;
        return true;
      });
      if (matchingKids.length === 0) continue;
      matchedChildrenCount += matchingKids.length;
    } else {
      matchedChildrenCount += kids.length;
    }

    matchedFamilies.push(hydrateFamilySummary(family, store));
  }

  matchedFamilies.sort((a, b) => Date.parse(b.created_at || 0) - Date.parse(a.created_at || 0));
  const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;

  return {
    families: matchedFamilies,
    matched_children_count: matchedChildrenCount,
    total_families: families.length,
    query_duration_ms: Number(durationMs.toFixed(2)),
    age_cutoff_date: store.age_cutoff_date || (store.site_config && store.site_config.age_cutoff_date) || '2026-08-31'
  };
}

async function handleAdminRoutes(req, res, ctx) {
  const {
    parsedUrl,
    readRequestBody,
    sendJson,
    ensureLocalStore,
    writeLocalStore,
    sessionSecret,
    publicCache,
    siteConfig,
    buildExportPayload,
    formatAsCsv
  } = ctx;

  const pathname = parsedUrl.pathname;
  const method = (req.method || 'GET').toUpperCase();
  if (!pathname.startsWith('/api/admin/')) return false;

  const auth = requireAdminApi(req, res, ctx);
  if (!auth.ok) return true;

  const { user, headers: privacyHeaders } = auth;

  // GET /api/admin/me
  if (pathname === '/api/admin/me' && method === 'GET') {
    sendJson(res, 200, { ok: true, data: { user } }, privacyHeaders);
    return true;
  }

  // GET /api/admin/alerts
  if (pathname === '/api/admin/alerts' && method === 'GET') {
    const store = ensureLocalStore();
    const alerts = evaluatePendingAlerts(store);
    sendJson(
      res,
      200,
      {
        ok: true,
        data: {
          pending_count: alerts.length,
          alerts
        }
      },
      privacyHeaders
    );
    return true;
  }

  // POST /api/admin/alerts/act
  if (pathname === '/api/admin/alerts/act' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }

    const store = ensureLocalStore();
    const result = executeAlertAction(store, {
      familyId: String(body.family_id || ''),
      actionCategory: String(body.action_category || ''),
      actionValue: String(body.action_value || ''),
      archiveReason: body.archive_reason ? String(body.archive_reason).trim().slice(0, 500) : null,
      actor: user.email || 'admin_banner',
      secret: sessionSecret,
      siteConfig
    });

    if (!result.ok) {
      sendJson(res, 422, { ok: false, error: { code: result.code, message: result.message } }, privacyHeaders);
      return true;
    }

    writeLocalStore(store);
    sendJson(res, 200, { ok: true, data: result }, privacyHeaders);
    return true;
  }

  // GET /api/admin/families
  if (pathname === '/api/admin/families' && method === 'GET') {
    const store = ensureLocalStore();
    const result = filterFamilies(store, parsedUrl.searchParams);
    sendJson(res, 200, { ok: true, data: result }, privacyHeaders);
    return true;
  }

  // GET /api/admin/families/:id
  const familyIdMatch = /^\/api\/admin\/families\/([^/]+)$/.exec(pathname);
  if (familyIdMatch && method === 'GET') {
    const familyId = decodeURIComponent(familyIdMatch[1]);
    const store = ensureLocalStore();
    const family = (store.families || []).find((f) => f && f.id === familyId);
    if (!family) {
      sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Family not found.' } }, privacyHeaders);
      return true;
    }
    sendJson(res, 200, { ok: true, data: hydrateFamilySummary(family, store) }, privacyHeaders);
    return true;
  }

  // PATCH /api/admin/families/:id
  if (familyIdMatch && method === 'PATCH') {
    const familyId = decodeURIComponent(familyIdMatch[1]);
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }

    const store = ensureLocalStore();
    const family = (store.families || []).find((f) => f && f.id === familyId);
    if (!family) {
      sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Family not found.' } }, privacyHeaders);
      return true;
    }

    const nowIso = new Date().toISOString();
    if (body.status !== undefined) {
      if (!VALID_PIPELINE_STATUSES.has(body.status)) {
        sendJson(res, 422, { ok: false, error: { code: 'INVALID_STATUS', message: `Unsupported status: ${body.status}` } }, privacyHeaders);
        return true;
      }
      const prevStatus = family.status;
      family.status = body.status;
      if (body.status === 'discarded_by_family' || body.status === 'discarded_by_school') {
        family.admissions_alerts_halted = true;
        family.archive_reason = body.archive_reason || family.archive_reason || body.status;
      }
      store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
      store.admissions_events.push({
        id: crypto.randomUUID(),
        family_id: family.id,
        event_type: 'status_updated',
        actor: user.email,
        metadata_json: { from: prevStatus, to: body.status },
        occurred_at: nowIso
      });
    }

    if (body.notes !== undefined) {
      family.notes = String(body.notes || '').slice(0, 2000);
    }
    if (body.tentative_visit_date !== undefined) {
      family.tentative_visit_date = isValidIsoDate(body.tentative_visit_date)
        ? body.tentative_visit_date
        : null;
    }
    family.updated_at = nowIso;

    writeLocalStore(store);
    sendJson(res, 200, { ok: true, data: hydrateFamilySummary(family, store) }, privacyHeaders);
    return true;
  }

  // POST /api/admin/families/:id/sop (Story 3.5 Pre-Trial & Day-of Checklist + Trial Automation)
  const sopMatch = /^\/api\/admin\/families\/([^/]+)\/sop$/.exec(pathname);
  if (sopMatch && method === 'POST') {
    const familyId = decodeURIComponent(sopMatch[1]);
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }

    const store = ensureLocalStore();
    const family = (store.families || []).find((f) => f && f.id === familyId);
    if (!family) {
      sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Family not found.' } }, privacyHeaders);
      return true;
    }

    const children = (store.family_children || []).filter((c) => c && c.family_id === family.id);
    const action = String(body.action || '').trim();
    const nowIso = new Date().toISOString();
    store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];

    if (action === 'check_conflicts') {
      const result = checkTrialCalendarConflicts(store, body.trial_start_date, body.trial_end_date);
      sendJson(res, 200, { ok: true, data: result }, privacyHeaders);
      return true;
    }

    if (action === 'interview_completed') {
      family.amanda_interview_completed_at = body.completed === false ? null : nowIso;
      family.updated_at = nowIso;
      store.admissions_events.push({
        id: crypto.randomUUID(),
        family_id: family.id,
        event_type: 'interview_completed',
        actor: user.email,
        metadata_json: { completed: body.completed !== false },
        occurred_at: nowIso
      });
    } else if (action === 'set_placement') {
      const gradeId = String(body.grade_id || '').trim();
      const childId = body.child_id ? String(body.child_id) : null;
      const grade = (store.school_grades || []).find((g) => g && g.id === gradeId && g.is_active !== false);
      if (!grade) {
        sendJson(res, 422, { ok: false, error: { code: 'GRADE_NOT_FOUND', message: 'Active grade not found.' } }, privacyHeaders);
        return true;
      }
      for (const c of children) {
        if (!childId || c.id === childId) {
          c.assigned_grade_id = grade.id;
        }
      }
      family.updated_at = nowIso;
      store.admissions_events.push({
        id: crypto.randomUUID(),
        family_id: family.id,
        event_type: 'placement_assigned',
        actor: user.email,
        metadata_json: { grade_id: grade.id, child_id: childId },
        occurred_at: nowIso
      });
    } else if (action === 'visit_approved') {
      family.visit_approved_at = nowIso;
      family.status = family.status === 'new' ? 'visit_scheduled' : family.status;
      family.updated_at = nowIso;
      queueAnastasiaInvoiceAlert(store, family, children);
      store.admissions_events.push({
        id: crypto.randomUUID(),
        family_id: family.id,
        event_type: 'visit_approved',
        actor: user.email,
        metadata_json: { anastasia_alert_queued: true },
        occurred_at: nowIso
      });
    } else if (action === 'invoice_sent') {
      family.invoice_sent_at = body.sent === false ? null : nowIso;
      family.updated_at = nowIso;
      store.admissions_events.push({
        id: crypto.randomUUID(),
        family_id: family.id,
        event_type: 'invoice_sent_toggled',
        actor: user.email,
        metadata_json: { sent: body.sent !== false },
        occurred_at: nowIso
      });
    } else if (action === 'payment_confirmed') {
      const confirmed = body.confirmed !== false;
      family.payment_confirmed_at = confirmed ? nowIso : null;
      family.payment_confirmed_by = confirmed ? user.full_name || user.email : null;
      family.updated_at = nowIso;
      store.admissions_events.push({
        id: crypto.randomUUID(),
        family_id: family.id,
        event_type: 'payment_confirmed_toggled',
        actor: user.email,
        metadata_json: { confirmed, confirmed_by: family.payment_confirmed_by },
        occurred_at: nowIso
      });
    } else if (action === 'confirm_trial') {
      const resTrial = confirmTrialAndNotify(store, family, {
        trialStartDate: body.trial_start_date,
        trialEndDate: body.trial_end_date,
        acknowledgeConflict: Boolean(body.acknowledge_conflict),
        actor: user.email,
        secret: sessionSecret,
        siteConfig
      });
      if (!resTrial.ok) {
        sendJson(
          res,
          resTrial.code === 'CALENDAR_CONFLICT' ? 409 : 422,
          { ok: false, error: { code: resTrial.code, message: resTrial.message, conflicts: resTrial.conflicts || [] } },
          privacyHeaders
        );
        return true;
      }
      writeLocalStore(store);
      await processOutboxQueue(ensureLocalStore, writeLocalStore);
      const freshStore = ensureLocalStore();
      const freshFamily = freshStore.families.find((f) => f && f.id === family.id) || family;
      sendJson(
        res,
        200,
        {
          ok: true,
          data: {
            ...hydrateFamilySummary(freshFamily, freshStore),
            observation_url: resTrial.observation_url,
            observation_token: resTrial.observation_token,
            conflicts: resTrial.conflicts
          }
        },
        privacyHeaders
      );
      return true;
    } else if (action === 'update_checklist') {
      family.day_of_checklist_jsonb = family.day_of_checklist_jsonb || {};
      const itemKey = String(body.item_key || '').trim();
      if (itemKey) {
        family.day_of_checklist_jsonb[itemKey] = Boolean(body.checked);
      }
      if (body.items && typeof body.items === 'object') {
        for (const [k, v] of Object.entries(body.items)) {
          family.day_of_checklist_jsonb[k] = Boolean(v);
        }
      }
      family.updated_at = nowIso;
    } else if (action === 'notify_teachers') {
      family.teachers_notified_at = nowIso;
      family.updated_at = nowIso;
    } else if (action === 'notify_kitchen') {
      family.kitchen_notified_at = nowIso;
      family.updated_at = nowIso;
    } else {
      sendJson(res, 422, { ok: false, error: { code: 'UNKNOWN_SOP_ACTION', message: `Unsupported SOP action: ${action}` } }, privacyHeaders);
      return true;
    }

    writeLocalStore(store);
    await processOutboxQueue(ensureLocalStore, writeLocalStore);
    const freshStore = ensureLocalStore();
    const freshFamily = freshStore.families.find((f) => f && f.id === family.id) || family;
    sendJson(res, 200, { ok: true, data: hydrateFamilySummary(freshFamily, freshStore) }, privacyHeaders);
    return true;
  }

  // POST /api/admin/sop/thursday-digest
  if (pathname === '/api/admin/sop/thursday-digest' && method === 'POST') {
    const store = ensureLocalStore();
    const digest = runThursdayFacultyDigest(store);
    writeLocalStore(store);
    sendJson(res, 200, { ok: true, data: digest }, privacyHeaders);
    return true;
  }

  // POST /api/admin/sop/day-before-reminders
  if (pathname === '/api/admin/sop/day-before-reminders' && method === 'POST') {
    const store = ensureLocalStore();
    const reminders = runDayBeforeTrialReminders(store);
    const obsLinks = dispatchDayOfTeacherObservationLinks(store, { secret: sessionSecret });
    const fbLinks = dispatchDayAfterTrialFeedbackLinks(store, { secret: sessionSecret });
    writeLocalStore(store);
    sendJson(res, 200, { ok: true, data: { reminders, observation_links: obsLinks, feedback_links: fbLinks } }, privacyHeaders);
    return true;
  }

  // GET /api/admin/grades
  if (pathname === '/api/admin/grades' && method === 'GET') {
    const store = ensureLocalStore();
    const grades = (store.school_grades || [])
      .slice()
      .sort((a, b) => (Number(a.sort_order) || 100) - (Number(b.sort_order) || 100));
    const assignments = Array.isArray(store.teacher_grade_assignments) ? store.teacher_grade_assignments : [];
    const teachers = Array.isArray(store.teacher_profiles) ? store.teacher_profiles : [];
    const families = Array.isArray(store.families) ? store.families : [];
    const familyById = new Map(families.map((f) => [f.id, f]));
    const children = (store.family_children || []).map((c) => {
      const f = familyById.get(c.family_id);
      return {
        ...c,
        parent_names: f ? f.parent_names : '',
        family_status: f ? f.status : 'new'
      };
    });

    sendJson(
      res,
      200,
      {
        ok: true,
        data: {
          age_cutoff_date: store.age_cutoff_date || (store.site_config && store.site_config.age_cutoff_date) || '2026-08-31',
          grades,
          teacher_grade_assignments: assignments,
          teachers: teachers.map((t) => ({
            id: t.id,
            slug: t.slug,
            full_name: t.full_name || t.name,
            is_active: t.is_active !== false,
            role_en: (t.translations_jsonb && t.translations_jsonb.en && (t.translations_jsonb.en.role_title || t.translations_jsonb.en.role)) || '',
            role_es: (t.translations_jsonb && t.translations_jsonb.es && (t.translations_jsonb.es.role_title || t.translations_jsonb.es.role)) || ''
          })),
          enrolled_children: children.filter((c) => c.family_status === 'enrolled'),
          all_children_count: children.length
        }
      },
      privacyHeaders
    );
    return true;
  }

  // PATCH /api/admin/config/age-cutoff
  if (pathname === '/api/admin/config/age-cutoff' && method === 'PATCH') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resCutoff = updateAgeCutoffDate(store, body.age_cutoff_date);
    if (!resCutoff.ok) {
      sendJson(res, 422, { ok: false, error: { code: resCutoff.code, message: resCutoff.message } }, privacyHeaders);
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate();
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resCutoff }, privacyHeaders);
    return true;
  }

  // POST /api/admin/grades
  if (pathname === '/api/admin/grades' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resGrade = createGrade(store, body);
    if (!resGrade.ok) {
      sendJson(res, 422, { ok: false, error: { code: resGrade.code, message: resGrade.message } }, privacyHeaders);
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate();
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resGrade }, privacyHeaders);
    return true;
  }

  // POST /api/admin/grades/combine
  if (pathname === '/api/admin/grades/combine' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resCombine = combineGrades(store, body);
    if (!resCombine.ok) {
      sendJson(res, 422, { ok: false, error: { code: resCombine.code, message: resCombine.message } }, privacyHeaders);
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate();
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resCombine }, privacyHeaders);
    return true;
  }

  // POST /api/admin/grades/split
  if (pathname === '/api/admin/grades/split' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resSplit = splitGrade(store, body);
    if (!resSplit.ok) {
      sendJson(res, 422, { ok: false, error: { code: resSplit.code, message: resSplit.message } }, privacyHeaders);
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate();
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resSplit }, privacyHeaders);
    return true;
  }

  // POST /api/admin/grades/assign-child
  if (pathname === '/api/admin/grades/assign-child' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resAssign = assignChildToGrade(store, body);
    if (!resAssign.ok) {
      sendJson(res, 422, { ok: false, error: { code: resAssign.code, message: resAssign.message } }, privacyHeaders);
      return true;
    }
    writeLocalStore(store);
    sendJson(res, 200, { ok: true, data: resAssign }, privacyHeaders);
    return true;
  }

  // POST /api/admin/grades/assign-teacher
  if (pathname === '/api/admin/grades/assign-teacher' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resAssign = setTeacherGradeAssignment(store, body);
    if (!resAssign.ok) {
      sendJson(res, 422, { ok: false, error: { code: resAssign.code, message: resAssign.message } }, privacyHeaders);
      return true;
    }
    writeLocalStore(store);
    sendJson(res, 200, { ok: true, data: resAssign }, privacyHeaders);
    return true;
  }

  // ===========================================================================
  // EPIC 4 — SECTION 3: BILINGUAL TEACHER PROFILE MANAGER (FR-19, Story 4.1)
  // ===========================================================================

  // GET /api/admin/teachers
  if (pathname === '/api/admin/teachers' && method === 'GET') {
    const store = ensureLocalStore();
    sendJson(res, 200, { ok: true, data: { teachers: listTeachers(store) } }, privacyHeaders);
    return true;
  }

  // POST /api/admin/teachers/reorder
  if (pathname === '/api/admin/teachers/reorder' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resReorder = reorderTeachers(store, body.ordered_ids);
    if (!resReorder.ok) {
      sendJson(
        res,
        resReorder.status || 422,
        { ok: false, error: { code: resReorder.code, message: resReorder.message } },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate('our-teachers');
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resReorder }, privacyHeaders);
    return true;
  }

  // POST /api/admin/teachers
  if (pathname === '/api/admin/teachers' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resTeacher = upsertTeacher(store, { ...body, id: null }, { actor: user.email });
    if (!resTeacher.ok) {
      sendJson(
        res,
        resTeacher.status || 422,
        {
          ok: false,
          error: {
            code: resTeacher.code,
            message: resTeacher.message,
            missing_fields: resTeacher.missing_fields || []
          }
        },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate('our-teachers');
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resTeacher }, privacyHeaders);
    return true;
  }

  // PATCH /api/admin/teachers/:id/status
  const teacherStatusMatch = /^\/api\/admin\/teachers\/([^/]+)\/status$/.exec(pathname);
  if (teacherStatusMatch && method === 'PATCH') {
    const teacherId = decodeURIComponent(teacherStatusMatch[1]);
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resStatus = setTeacherActiveStatus(store, teacherId, body.is_active);
    if (!resStatus.ok) {
      sendJson(
        res,
        resStatus.status || 422,
        {
          ok: false,
          error: {
            code: resStatus.code,
            message: resStatus.message,
            missing_fields: resStatus.missing_fields || []
          }
        },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate('our-teachers');
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resStatus }, privacyHeaders);
    return true;
  }

  // PUT /api/admin/teachers/:id
  const teacherIdMatch = /^\/api\/admin\/teachers\/([^/]+)$/.exec(pathname);
  if (teacherIdMatch && method === 'PUT') {
    const teacherId = decodeURIComponent(teacherIdMatch[1]);
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resTeacher = upsertTeacher(store, { ...body, id: teacherId }, { actor: user.email });
    if (!resTeacher.ok) {
      sendJson(
        res,
        resTeacher.status || 422,
        {
          ok: false,
          error: {
            code: resTeacher.code,
            message: resTeacher.message,
            missing_fields: resTeacher.missing_fields || []
          }
        },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate('our-teachers');
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resTeacher }, privacyHeaders);
    return true;
  }

  // ===========================================================================
  // EPIC 4 — SECTION 4: LETTERS, FEEDBACK INBOX & BROADCAST (FR-20, Story 4.2)
  // ===========================================================================

  // GET /api/admin/letters
  if (pathname === '/api/admin/letters' && method === 'GET') {
    const store = ensureLocalStore();
    sendJson(res, 200, { ok: true, data: { letters: listLetters(store) } }, privacyHeaders);
    return true;
  }

  // PUT /api/admin/letters/:slot
  const letterSlotMatch = /^\/api\/admin\/letters\/([^/]+)$/.exec(pathname);
  if (letterSlotMatch && method === 'PUT') {
    const slotParam = decodeURIComponent(letterSlotMatch[1]);
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resLetter = updateLetter(store, slotParam, body, { actor: user.email });
    if (!resLetter.ok) {
      sendJson(
        res,
        resLetter.status || 422,
        {
          ok: false,
          error: {
            code: resLetter.code,
            message: resLetter.message,
            missing_fields: resLetter.missing_fields || []
          }
        },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    sendJson(res, 200, { ok: true, data: resLetter }, privacyHeaders);
    return true;
  }

  // GET /api/admin/feedbacks
  if (pathname === '/api/admin/feedbacks' && method === 'GET') {
    const store = ensureLocalStore();
    sendJson(res, 200, { ok: true, data: { feedbacks: listVisitFeedbacks(store) } }, privacyHeaders);
    return true;
  }

  // POST /api/admin/broadcast/preview
  if (pathname === '/api/admin/broadcast/preview' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const preview = previewBroadcast(store, body.segment || body || {});
    sendJson(res, 200, { ok: true, data: preview }, privacyHeaders);
    return true;
  }

  // POST /api/admin/broadcast
  if (pathname === '/api/admin/broadcast' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resCast = sendBroadcast(store, body, {
      actor: user.email,
      secret: sessionSecret,
      siteConfig
    });
    if (!resCast.ok) {
      sendJson(
        res,
        resCast.status || 422,
        {
          ok: false,
          error: {
            code: resCast.code,
            message: resCast.message,
            missing_fields: resCast.missing_fields || []
          }
        },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    await processOutboxQueue(ensureLocalStore, writeLocalStore);
    sendJson(res, 200, { ok: true, data: resCast }, privacyHeaders);
    return true;
  }

  // ===========================================================================
  // EPIC 4 — SECTION 5: SCHOOL CALENDAR MANAGER (FR-20B, Story 4.3)
  // ===========================================================================

  // GET /api/admin/calendar
  if (pathname === '/api/admin/calendar' && method === 'GET') {
    const store = ensureLocalStore();
    sendJson(res, 200, { ok: true, data: { events: listCalendarEvents(store) } }, privacyHeaders);
    return true;
  }

  // POST /api/admin/calendar
  if (pathname === '/api/admin/calendar' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resCal = createCalendarEvent(store, body);
    if (!resCal.ok) {
      sendJson(
        res,
        resCal.status || 422,
        {
          ok: false,
          error: {
            code: resCal.code,
            message: resCal.message,
            missing_fields: resCal.missing_fields || []
          }
        },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate('rise-community');
      publicCache.invalidate('visit');
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resCal }, privacyHeaders);
    return true;
  }

  // PUT /api/admin/calendar/:id
  const calendarIdMatch = /^\/api\/admin\/calendar\/([^/]+)$/.exec(pathname);
  if (calendarIdMatch && method === 'PUT') {
    const eventId = decodeURIComponent(calendarIdMatch[1]);
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resCal = updateCalendarEvent(store, eventId, body);
    if (!resCal.ok) {
      sendJson(
        res,
        resCal.status || 422,
        {
          ok: false,
          error: {
            code: resCal.code,
            message: resCal.message,
            missing_fields: resCal.missing_fields || []
          }
        },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate('rise-community');
      publicCache.invalidate('visit');
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resCal }, privacyHeaders);
    return true;
  }

  // DELETE /api/admin/calendar/:id
  if (calendarIdMatch && method === 'DELETE') {
    const eventId = decodeURIComponent(calendarIdMatch[1]);
    const store = ensureLocalStore();
    const resDel = deleteCalendarEvent(store, eventId);
    if (!resDel.ok) {
      sendJson(
        res,
        resDel.status || 404,
        { ok: false, error: { code: resDel.code, message: resDel.message } },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate('rise-community');
      publicCache.invalidate('visit');
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resDel }, privacyHeaders);
    return true;
  }

  // ===========================================================================
  // EPIC 4 — SECTION 6: TUITION & TRIAL COST MANAGER (FR-20C, Story 4.3)
  // ===========================================================================

  // GET /api/admin/tuition
  if (pathname === '/api/admin/tuition' && method === 'GET') {
    const store = ensureLocalStore();
    sendJson(res, 200, { ok: true, data: getTuitionManagerData(store) }, privacyHeaders);
    return true;
  }

  // PUT /api/admin/tuition
  if (pathname === '/api/admin/tuition' && method === 'PUT') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, privacyHeaders);
      return true;
    }
    const store = ensureLocalStore();
    const resTuition = updateTuitionData(store, body);
    if (!resTuition.ok) {
      sendJson(
        res,
        resTuition.status || 422,
        {
          ok: false,
          error: {
            code: resTuition.code,
            message: resTuition.message,
            missing_fields: resTuition.missing_fields || []
          }
        },
        privacyHeaders
      );
      return true;
    }
    writeLocalStore(store);
    if (publicCache) {
      publicCache.invalidate('admissions-tuition');
      publicCache.warmAll();
    }
    sendJson(res, 200, { ok: true, data: resTuition }, privacyHeaders);
    return true;
  }

  // GET /api/admin/overview (combined snapshot summary)
  if (pathname === '/api/admin/overview' && method === 'GET') {
    const store = ensureLocalStore();
    sendJson(
      res,
      200,
      {
        ok: true,
        data: {
          director_email: AMANDA_EMAIL,
          teachers: store.teacher_profiles || [],
          aspirational_letters: store.aspirational_letters || [],
          visit_feedbacks: (store.visit_feedbacks || []).map((fb) => {
            const fam = (store.families || []).find((f) => f && f.id === fb.family_id);
            return { ...fb, parent_names: fam ? fam.parent_names : '' };
          }),
          school_calendar_events: store.school_calendar_events || [],
          tuition_schedules: store.tuition_schedules || [],
          trial_fee_summary: store.trial_fee_summary || null
        }
      },
      privacyHeaders
    );
    return true;
  }

  // GET /api/admin/export?format=csv|json
  if (pathname === '/api/admin/export' && method === 'GET') {
    const format = (parsedUrl.searchParams.get('format') || 'json').toLowerCase();
    const payload = buildExportPayload();
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === 'csv') {
      const csv = formatAsCsv(payload);
      res.writeHead(200, {
        ...privacyHeaders,
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="rise-waldorf-export-${stamp}.csv"`
      });
      res.end(csv);
      return true;
    }

    res.writeHead(200, {
      ...privacyHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="rise-waldorf-export-${stamp}.json"`
    });
    res.end(JSON.stringify(payload, null, 2) + '\n');
    return true;
  }

  sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Admin API endpoint not found.' } }, privacyHeaders);
  return true;
}

module.exports = {
  handleAdminRoutes,
  filterFamilies,
  hydrateFamilySummary
};
