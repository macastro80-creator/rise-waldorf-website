/**
 * RISE Waldorf School (crwaldorf.org) — Tokenized Feedback & Teacher Observation Routes
 * Handles:
 *  - GET  /api/visit-feedback?token=...
 *  - POST /api/visit-feedback
 *  - GET  /api/trial-observation?token=...
 *  - POST /api/trial-observation
 *
 * Governed by: FR-17, NFR-2, NFR-7, AD-6, UX-DR11, SOP-NEW-STUDENTS-DIGITAL.md.
 */

'use strict';

const crypto = require('node:crypto');
const {
  verifyActionToken,
  AMANDA_EMAIL,
  ANASTASIA_EMAIL
} = require('../../domain/alert-scheduler.js');
const {
  SALES_LOTS_EMAIL,
  enqueueLotLead,
  enqueueStaffNotification,
  processOutboxQueue,
  buildLotLeadPayload
} = require('../../domain/lot-router.js');

const PRIVACY_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

function sanitize(str, max = 2500) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, max);
}

async function handleFeedbackRoutes(req, res, ctx) {
  const { parsedUrl, readRequestBody, sendJson, ensureLocalStore, writeLocalStore, sessionSecret, outboxTransport } = ctx;
  const pathname = parsedUrl.pathname;
  const method = (req.method || 'GET').toUpperCase();

  // 1. GET /api/visit-feedback?token=...
  if (pathname === '/api/visit-feedback' && method === 'GET') {
    const token = parsedUrl.searchParams.get('token') || '';
    const store = ensureLocalStore();
    const verified = verifyActionToken(store, token, sessionSecret, 'visit_feedback');
    if (!verified.ok) {
      sendJson(
        res,
        verified.reason === 'already_consumed' ? 200 : 400,
        {
          ok: false,
          error: {
            code: verified.reason === 'already_consumed' ? 'ALREADY_SUBMITTED' : 'INVALID_TOKEN',
            message:
              verified.reason === 'already_consumed'
                ? 'We already received your visit feedback. Thank you!'
                : 'This feedback link is invalid or expired.'
          }
        },
        PRIVACY_HEADERS
      );
      return true;
    }

    const family = (store.families || []).find((f) => f && f.id === verified.payload.family_id);
    if (!family) {
      sendJson(res, 404, { ok: false, error: { code: 'FAMILY_NOT_FOUND', message: 'Family not found.' } }, PRIVACY_HEADERS);
      return true;
    }
    const children = (store.family_children || []).filter((c) => c && c.family_id === family.id);

    sendJson(
      res,
      200,
      {
        ok: true,
        data: {
          parent_names: family.parent_names,
          preferred_locale: family.preferred_locale || 'en',
          intentions: family.intentions || [],
          children: children.map((c) => ({ id: c.id, child_name: c.child_name }))
        }
      },
      PRIVACY_HEADERS
    );
    return true;
  }

  // 2. POST /api/visit-feedback
  if (pathname === '/api/visit-feedback' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, PRIVACY_HEADERS);
      return true;
    }

    const store = ensureLocalStore();
    const verified = verifyActionToken(store, String(body.token || ''), sessionSecret, 'visit_feedback');
    if (!verified.ok) {
      sendJson(
        res,
        verified.reason === 'already_consumed' ? 409 : 400,
        {
          ok: false,
          error: {
            code: verified.reason === 'already_consumed' ? 'ALREADY_SUBMITTED' : 'INVALID_TOKEN',
            message:
              verified.reason === 'already_consumed'
                ? 'We already received your visit feedback. Thank you!'
                : 'This feedback link is invalid or expired.'
          }
        },
        PRIVACY_HEADERS
      );
      return true;
    }

    const family = (store.families || []).find((f) => f && f.id === verified.payload.family_id);
    if (!family) {
      sendJson(res, 404, { ok: false, error: { code: 'FAMILY_NOT_FOUND', message: 'Family not found.' } }, PRIVACY_HEADERS);
      return true;
    }
    const children = (store.family_children || []).filter((c) => c && c.family_id === family.id);
    const nowIso = new Date().toISOString();

    const experienceReflection = sanitize(body.experience_reflection, 2500);
    const childrenImpression = sanitize(body.children_impression, 2500);
    const questions = sanitize(body.questions, 2000);
    const interestedInTrial = Boolean(body.interested_in_trial);
    const interestedInLots = Boolean(body.interested_in_lots);

    if (!experienceReflection && !childrenImpression) {
      sendJson(
        res,
        422,
        {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please share a brief reflection about your visit or your children’s impression.'
          }
        },
        PRIVACY_HEADERS
      );
      return true;
    }

    store.visit_feedbacks = Array.isArray(store.visit_feedbacks) ? store.visit_feedbacks : [];
    const feedbackRecord = {
      id: crypto.randomUUID(),
      family_id: family.id,
      experience_reflection: experienceReflection,
      children_impression: childrenImpression,
      questions: questions || null,
      interested_in_trial: interestedInTrial,
      interested_in_lots: interestedInLots,
      submitted_at: nowIso
    };
    store.visit_feedbacks.push(feedbackRecord);

    verified.tokenRow.consumed_at = nowIso;

    family.intentions = Array.isArray(family.intentions) ? family.intentions : [];
    const hadLotsAlready = family.intentions.includes('community_lots');
    let newlyAddedLots = false;
    if (interestedInLots && !hadLotsAlready) {
      family.intentions.push('community_lots');
      family.updated_at = nowIso;
      newlyAddedLots = true;
    }

    store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
    store.admissions_events.push({
      id: crypto.randomUUID(),
      family_id: family.id,
      event_type: 'post_visit_feedback_submitted',
      actor: 'family_feedback_token',
      metadata_json: {
        feedback_id: feedbackRecord.id,
        interested_in_trial: interestedInTrial,
        interested_in_lots: interestedInLots,
        newly_added_lots: newlyAddedLots
      },
      occurred_at: nowIso
    });

    // Notify Amanda & Anastasia
    enqueueStaffNotification(store, {
      jobType: 'visit_feedback_staff_alert',
      recipients: [AMANDA_EMAIL, ANASTASIA_EMAIL],
      subject: `[RISE Family Feedback] ${family.parent_names} (${family.reference_code})`,
      familyId: family.id,
      payload: {
        feedback: feedbackRecord,
        parent_names: family.parent_names,
        children: children.map((c) => c.child_name)
      }
    });

    // Notify sales@risecostarica.com (<60s SLA if newly interested or existing lot interest)
    if (newlyAddedLots) {
      enqueueLotLead(store, family, children);
    } else if (hadLotsAlready) {
      enqueueStaffNotification(store, {
        jobType: 'lot_lead_feedback_update',
        recipients: [SALES_LOTS_EMAIL],
        subject: `[RISE Lots Feedback] ${family.parent_names} submitted visit feedback (${family.reference_code})`,
        familyId: family.id,
        payload: {
          ...buildLotLeadPayload(family, children, store.school_grades),
          feedback: feedbackRecord
        }
      });
    }

    writeLocalStore(store);

    // Flush immediately so < 60s lot routing SLA is met
    await processOutboxQueue(ensureLocalStore, writeLocalStore, { transport: outboxTransport });

    sendJson(
      res,
      200,
      {
        ok: true,
        data: {
          feedback_id: feedbackRecord.id,
          submitted_at: nowIso,
          newly_added_lots: newlyAddedLots,
          lot_lead_notified: newlyAddedLots || hadLotsAlready
        }
      },
      PRIVACY_HEADERS
    );
    return true;
  }

  // 3. GET /api/trial-observation?token=...
  if (pathname === '/api/trial-observation' && method === 'GET') {
    const token = parsedUrl.searchParams.get('token') || '';
    const store = ensureLocalStore();
    const verified = verifyActionToken(store, token, sessionSecret, 'teacher_observation');
    if (!verified.ok) {
      sendJson(
        res,
        verified.reason === 'already_consumed' ? 200 : 400,
        {
          ok: false,
          error: {
            code: verified.reason === 'already_consumed' ? 'ALREADY_SUBMITTED' : 'INVALID_TOKEN',
            message:
              verified.reason === 'already_consumed'
                ? 'This teacher observation has already been submitted. Thank you!'
                : 'This observation link is invalid or expired.'
          }
        },
        PRIVACY_HEADERS
      );
      return true;
    }

    const family = (store.families || []).find((f) => f && f.id === verified.payload.family_id);
    if (!family) {
      sendJson(res, 404, { ok: false, error: { code: 'FAMILY_NOT_FOUND', message: 'Family not found.' } }, PRIVACY_HEADERS);
      return true;
    }
    const children = (store.family_children || []).filter((c) => c && c.family_id === family.id);

    sendJson(
      res,
      200,
      {
        ok: true,
        data: {
          parent_names: family.parent_names,
          trial_start_date: family.trial_start_date || null,
          trial_end_date: family.trial_end_date || null,
          children: children.map((c) => ({
            id: c.id,
            child_name: c.child_name,
            birth_date: c.birth_date,
            estimated_grade_label: c.estimated_grade_label,
            allergies_dietary: c.allergies_dietary || null,
            student_background_notes: c.student_background_notes || null
          }))
        }
      },
      PRIVACY_HEADERS
    );
    return true;
  }

  // 4. POST /api/trial-observation
  if (pathname === '/api/trial-observation' && method === 'POST') {
    let body;
    try {
      body = await readRequestBody(req);
    } catch (_) {
      sendJson(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: 'Malformed request body.' } }, PRIVACY_HEADERS);
      return true;
    }

    const store = ensureLocalStore();
    const verified = verifyActionToken(store, String(body.token || ''), sessionSecret, 'teacher_observation');
    if (!verified.ok) {
      sendJson(
        res,
        verified.reason === 'already_consumed' ? 409 : 400,
        {
          ok: false,
          error: {
            code: verified.reason === 'already_consumed' ? 'ALREADY_SUBMITTED' : 'INVALID_TOKEN',
            message:
              verified.reason === 'already_consumed'
                ? 'This teacher observation has already been submitted. Thank you!'
                : 'This observation link is invalid or expired.'
          }
        },
        PRIVACY_HEADERS
      );
      return true;
    }

    const family = (store.families || []).find((f) => f && f.id === verified.payload.family_id);
    if (!family) {
      sendJson(res, 404, { ok: false, error: { code: 'FAMILY_NOT_FOUND', message: 'Family not found.' } }, PRIVACY_HEADERS);
      return true;
    }

    const teacherName = sanitize(body.teacher_name, 160);
    const socialIntegration = sanitize(body.social_integration, 2000);
    const classroomRhythm = sanitize(body.classroom_rhythm, 2000);
    const readinessNotes = sanitize(body.readiness_notes, 2000);
    const recommendation = sanitize(body.recommendation, 120);
    const childId = body.child_id ? sanitize(body.child_id, 120) : null;

    if (!teacherName || (!socialIntegration && !classroomRhythm && !readinessNotes)) {
      sendJson(
        res,
        422,
        {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please provide your name and at least one classroom observation note.'
          }
        },
        PRIVACY_HEADERS
      );
      return true;
    }

    const nowIso = new Date().toISOString();
    store.teacher_observations = Array.isArray(store.teacher_observations)
      ? store.teacher_observations
      : [];
    const observationRecord = {
      id: crypto.randomUUID(),
      family_id: family.id,
      child_id: childId,
      teacher_name: teacherName,
      observation_jsonb: {
        social_integration: socialIntegration,
        classroom_rhythm: classroomRhythm,
        readiness_notes: readinessNotes,
        recommendation: recommendation || 'ready_for_discussion'
      },
      submitted_at: nowIso
    };
    store.teacher_observations.push(observationRecord);
    verified.tokenRow.consumed_at = nowIso;

    store.admissions_events = Array.isArray(store.admissions_events) ? store.admissions_events : [];
    store.admissions_events.push({
      id: crypto.randomUUID(),
      family_id: family.id,
      event_type: 'teacher_observation_submitted',
      actor: teacherName,
      metadata_json: {
        observation_id: observationRecord.id,
        recommendation: observationRecord.observation_jsonb.recommendation
      },
      occurred_at: nowIso
    });

    enqueueStaffNotification(store, {
      jobType: 'teacher_observation_staff_alert',
      recipients: [AMANDA_EMAIL],
      subject: `[RISE Teacher Observation Submitted] ${family.parent_names} — by ${teacherName}`,
      familyId: family.id,
      payload: { observation: observationRecord, parent_names: family.parent_names }
    });

    writeLocalStore(store);
    sendJson(
      res,
      200,
      {
        ok: true,
        data: {
          observation_id: observationRecord.id,
          submitted_at: nowIso
        }
      },
      PRIVACY_HEADERS
    );
    return true;
  }

  return false;
}

module.exports = {
  handleFeedbackRoutes
};
