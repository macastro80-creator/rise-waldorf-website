'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable, Writable } = require('node:stream');

const {
  handleRequest,
  ensureLocalStore,
  writeLocalStore,
  publicCache
} = require('../scripts/dev-server.js');
const {
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_ADMIN_USERS
} = require('../src/server/middleware/role-auth.js');
const {
  isAfterTwoPmCostaRica,
  dispatchPostTwoPmAlertEmails,
  issueActionToken
} = require('../src/domain/alert-scheduler.js');
const {
  checkTrialCalendarConflicts,
  runThursdayFacultyDigest
} = require('../src/domain/trial-sop-engine.js');
const { processOutboxQueue } = require('../src/domain/lot-router.js');
const { runMonthlyLettersBatch } = require('../src/domain/letters-engine.js');
const { runValidation } = require('../scripts/validate-blueprints.js');

function mockRequest(reqPath, method = 'GET', options = {}) {
  const { body = null, headers = {} } = options;
  const rawBody =
    body === null ? null : typeof body === 'string' ? body : JSON.stringify(body);

  return new Promise((resolve, reject) => {
    let pushed = false;
    const req = new Readable({
      read() {
        if (!pushed) {
          pushed = true;
          if (rawBody !== null) this.push(Buffer.from(rawBody, 'utf8'));
          this.push(null);
        }
      }
    });
    req.url = reqPath;
    req.method = method;
    const lowerHeaders = {};
    for (const [k, v] of Object.entries(headers)) {
      lowerHeaders[k.toLowerCase()] = v;
    }
    req.headers = {
      ...(rawBody !== null && !lowerHeaders['content-type']
        ? { 'content-type': 'application/json' }
        : {}),
      ...lowerHeaders
    };
    req.socket = { remoteAddress: '127.0.0.1' };

    const chunks = [];
    const resHeaders = {};
    let statusCode = 200;

    const res = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8'));
        cb();
      }
    });
    res.writeHead = (code, hdrs = {}) => {
      statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        resHeaders[k.toLowerCase()] = v;
      }
      return res;
    };
    const origEnd = res.end.bind(res);
    res.end = (chunk, encoding, cb) => {
      if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), encoding || 'utf8'));
      }
      return origEnd(cb);
    };
    res.on('finish', () => {
      resolve({
        status: statusCode,
        headers: resHeaders,
        body: Buffer.concat(chunks).toString('utf8')
      });
    });
    res.on('error', reject);

    Promise.resolve(handleRequest(req, res)).catch(reject);
  });
}

function withCleanStore(fn) {
  const snapshot = JSON.stringify(ensureLocalStore(), null, 2);
  return Promise.resolve()
    .then(() => fn())
    .finally(() => {
      writeLocalStore(JSON.parse(snapshot));
      publicCache.invalidate();
      publicCache.warmAll();
    });
}

async function loginAsAdmin(email = 'amanda@crwaldorf.org', password = DEFAULT_ADMIN_PASSWORD) {
  const res = await mockRequest('/api/hub-unlock', 'POST', {
    body: { hub_scope: 'admin', email, password, return_to: '/admin-hub/' }
  });
  assert.equal(res.status, 200);
  const rawSetCookie = res.headers['set-cookie'];
  const cookieHeader = Array.isArray(rawSetCookie) ? rawSetCookie[0] : String(rawSetCookie || '');
  assert.ok(cookieHeader.includes('rws_admin_session='));
  assert.ok(cookieHeader.includes('HttpOnly'));
  assert.ok(cookieHeader.includes('Secure'));
  assert.ok(cookieHeader.includes('SameSite=Lax'));
  return cookieHeader.split(';')[0];
}

async function createSampleFamily(overrides = {}) {
  const res = await mockRequest('/api/visit', 'POST', {
    body: {
      locale: 'es',
      parent_names: 'Marco y Laura',
      email: 'marco.laura@example.com',
      whatsapp_phone: '+506 8888 1234',
      intentions: ['visit_school', 'trial_request', 'community_lots'],
      tentative_visit_date: '2026-10-01',
      children: [
        { child_name: 'Maya', child_birth_date: '2019-05-12' },
        { child_name: 'Leo', child_birth_date: '2021-08-20' }
      ],
      elapsed_ms: 3000,
      website_url: '',
      ...overrides
    }
  });
  assert.equal(res.status, 200);
  return JSON.parse(res.body).data;
}

test('Story 3.1: Admin gate enforces 302/401/403, seeds 4 team accounts, and Lock hub revokes session_version', async () => {
  await withCleanStore(async () => {
    // Unauthenticated /admin-hub/ redirects to /hub-gate/ with noindex & no-store
    const pageUnauth = await mockRequest('/admin-hub/');
    assert.equal(pageUnauth.status, 302);
    assert.ok(String(pageUnauth.headers.location).includes('/hub-gate/?scope=admin'));
    assert.ok(String(pageUnauth.headers['x-robots-tag']).includes('noindex'));
    assert.ok(String(pageUnauth.headers['cache-control']).includes('no-store'));

    // Unauthenticated /api/admin/families returns 401
    const apiUnauth = await mockRequest('/api/admin/families');
    assert.equal(apiUnauth.status, 401);

    // Cross-role parent cookie is rejected with 403
    const parentUnlock = await mockRequest('/api/hub-unlock', 'POST', {
      body: { hub_scope: 'parent', password: process.env.PARENTS_HUB_PASSWORD || 'rise-parents-2026' }
    });
    const parentCookie = String(parentUnlock.headers['set-cookie']).split(';')[0];
    const crossApi = await mockRequest('/api/admin/families', 'GET', { headers: { Cookie: parentCookie } });
    assert.equal(crossApi.status, 403);
    const crossPage = await mockRequest('/admin-hub/', 'GET', { headers: { Cookie: parentCookie } });
    assert.equal(crossPage.status, 403);

    // All 4 team admin accounts (Amanda, Jaky, Anastasia, Justin) can sign in
    for (const acc of DEFAULT_ADMIN_USERS) {
      const cookie = await loginAsAdmin(acc.email);
      const meRes = await mockRequest('/api/admin/me', 'GET', { headers: { Cookie: cookie } });
      assert.equal(meRes.status, 200);
      const meData = JSON.parse(meRes.body).data.user;
      assert.equal(meData.email, acc.email);
      assert.equal(meData.role, 'admin');
    }

    // Authenticated Amanda can open /admin-hub/
    const amandaCookie = await loginAsAdmin('amanda@crwaldorf.org');
    const hubHtml = await mockRequest('/admin-hub/', 'GET', { headers: { Cookie: amandaCookie } });
    assert.equal(hubHtml.status, 200);
    assert.ok(hubHtml.body.includes('rws-admin-sidebar'));
    assert.ok(String(hubHtml.headers['x-robots-tag']).includes('noindex'));

    // Lock hub increments session_version so previously copied cookie stops working
    const lockRes = await mockRequest('/api/hub-lock', 'POST', {
      body: { hub_scope: 'admin', locale: 'es' },
      headers: { Cookie: amandaCookie }
    });
    assert.equal(lockRes.status, 303);
    assert.ok(String(lockRes.headers.location).includes('/hub-gate/?scope=admin&locked=1'));
    const afterLock = await mockRequest('/api/admin/me', 'GET', { headers: { Cookie: amandaCookie } });
    assert.equal(afterLock.status, 401);
  });
});

test('Story 3.2: Section 1 CRM list, quick filters, <50ms birth-date range filter & empty-state recovery', async () => {
  await withCleanStore(async () => {
    const cookie = await loginAsAdmin('amanda@crwaldorf.org');
    await createSampleFamily({ parent_names: 'Marco y Laura', email: 'ml@example.com' });
    await createSampleFamily({
      parent_names: 'Sofía Local',
      email: 'sofia@example.com',
      intentions: ['visit_school'],
      children: [{ child_name: 'Mateo', child_birth_date: '2013-03-10' }] // Future grade waitlist (>12.5 yrs)
    });

    const allRes = await mockRequest('/api/admin/families', 'GET', { headers: { Cookie: cookie } });
    assert.equal(allRes.status, 200);
    const allData = JSON.parse(allRes.body).data;
    assert.equal(allData.families.length, 2);
    assert.ok(allData.query_duration_ms < 50);

    // Quick filter: lots
    const lotsRes = await mockRequest('/api/admin/families?quick_filter=lots', 'GET', { headers: { Cookie: cookie } });
    const lotsData = JSON.parse(lotsRes.body).data;
    assert.equal(lotsData.families.length, 1);
    assert.equal(lotsData.families[0].parent_names, 'Marco y Laura');

    // Quick filter: waitlist (future grade)
    const waitRes = await mockRequest('/api/admin/families?quick_filter=waitlist', 'GET', { headers: { Cookie: cookie } });
    const waitData = JSON.parse(waitRes.body).data;
    assert.equal(waitData.families.length, 1);
    assert.equal(waitData.families[0].parent_names, 'Sofía Local');

    // Birth-date range filter
    const dobRes = await mockRequest(
      '/api/admin/families?birth_date_from=2013-01-01&birth_date_to=2013-12-31',
      'GET',
      { headers: { Cookie: cookie } }
    );
    const dobData = JSON.parse(dobRes.body).data;
    assert.equal(dobData.matched_children_count, 1);
    assert.equal(dobData.families[0].children[0].child_name, 'Mateo');

    // Empty range
    const emptyRes = await mockRequest(
      '/api/admin/families?birth_date_from=2008-01-01&birth_date_to=2008-12-31',
      'GET',
      { headers: { Cookie: cookie } }
    );
    const emptyData = JSON.parse(emptyRes.body).data;
    assert.equal(emptyData.matched_children_count, 0);
  });
});

test('Story 3.3: Post-2:00 p.m. CR guard, 1-click visit confirm, 60s Undo & tokenized /visit/feedback/ lot escalation', async () => {
  await withCleanStore(async () => {
    // Sacred teaching window guard (11:00 CR = 17:00Z -> blocked; 14:15 CR = 20:15Z -> allowed)
    assert.equal(isAfterTwoPmCostaRica(new Date('2026-10-05T17:00:00.000Z')), false);
    assert.equal(isAfterTwoPmCostaRica(new Date('2026-10-05T20:15:00.000Z')), true);

    const fam = await createSampleFamily({
      parent_names: 'Ana Sin Lote',
      email: 'ana@example.com',
      intentions: ['visit_school'],
      tentative_visit_date: '2026-10-01'
    });

    // Before 2:00 p.m. CR: skipped
    const store = ensureLocalStore();
    const blocked = dispatchPostTwoPmAlertEmails(store, {
      now: new Date('2026-10-05T17:00:00.000Z')
    });
    assert.equal(blocked.skipped, true);
    assert.equal(blocked.dispatchedCount, 0);

    // After 2:00 p.m. CR: dispatches signed 1-click email (using current Costa Rica date >= 14:00 so token stays valid)
    const nowAfterTwoPm = new Date();
    const todayCr = new Date(nowAfterTwoPm.getTime() - 6 * 3600 * 1000).toISOString().slice(0, 10);
    const crAfter2pm = new Date(`${todayCr}T20:15:00.000Z`);
    const allowed = dispatchPostTwoPmAlertEmails(store, {
      now: crAfter2pm
    });
    assert.equal(allowed.skipped, false);
    assert.equal(allowed.dispatchedCount, 1);
    writeLocalStore(store);

    const optionLinks = allowed.jobs[0].payload.option_links;
    const visitedLink = optionLinks.find((o) => o.value === 'visited');
    assert.ok(visitedLink);

    // Tap [ Sí, ya visitaron ] via signed mobile link
    const actRes = await mockRequest(`/api/alerts/act?token=${encodeURIComponent(visitedLink.token)}&format=json`);
    assert.equal(actRes.status, 200);
    const actData = JSON.parse(actRes.body).data;
    assert.equal(actData.new_status, 'visited');
    assert.ok(actData.feedback_url);
    assert.ok(actData.undo_token);

    // Outbox job has deliver_after (~60s) so Undo cancels it
    const storeAfterAct = ensureLocalStore();
    const postVisitJob = storeAfterAct.outbox_jobs.find((j) => j.job_type === 'post_visit_email' && j.family_id === fam.id);
    assert.ok(postVisitJob);
    assert.equal(postVisitJob.status, 'pending');
    assert.ok(postVisitJob.deliver_after);

    // Already consumed token renders calm message instead of raw 500
    const replay = await mockRequest(`/api/alerts/act?token=${encodeURIComponent(visitedLink.token)}`);
    assert.equal(replay.status, 200);
    assert.ok(replay.body.includes('Esta confirmación ya fue registrada'));

    // Test 60s Undo cancels queued post-visit email & restores status
    const undoRes = await mockRequest('/api/alerts/undo', 'POST', {
      body: { undo_token: actData.undo_token }
    });
    assert.equal(undoRes.status, 200);
    const storeAfterUndo = ensureLocalStore();
    const undoneFam = storeAfterUndo.families.find((f) => f.id === fam.id);
    assert.equal(undoneFam.status, 'new');
    const cancelledJob = storeAfterUndo.outbox_jobs.find((j) => j.id === postVisitJob.id);
    assert.equal(cancelledJob.status, 'cancelled');

    // Re-confirm visited (original token was restored!) and submit tokenized /visit/feedback/ with newly checked lot interest
    const act2Res = await mockRequest(`/api/alerts/act?token=${encodeURIComponent(visitedLink.token)}&format=json`);
    const act2Data = JSON.parse(act2Res.body).data;
    const fbToken = new URL(act2Data.feedback_url, 'http://localhost').searchParams.get('token');
    assert.ok(fbToken);

    const fbPost = await mockRequest('/api/visit-feedback', 'POST', {
      body: {
        token: fbToken,
        experience_reflection: 'Nos encantó la calma del campus y el jardín.',
        children_impression: 'Maya salió feliz y emocionada.',
        interested_in_trial: true,
        interested_in_lots: true
      }
    });
    assert.equal(fbPost.status, 200);
    const fbJson = JSON.parse(fbPost.body).data;
    assert.equal(fbJson.newly_added_lots, true);
    assert.equal(fbJson.lot_lead_notified, true);

    const finalStore = ensureLocalStore();
    const updatedFam = finalStore.families.find((f) => f.id === fam.id);
    assert.ok(updatedFam.intentions.includes('community_lots'));
    assert.ok(updatedFam.lot_lead_sent_at); // <60s LotRouter dispatched immediately
  });
});

test('Story 3.4: 4-option Post-Trial triage, Section 2 Grade Builder (cutoff/create/combine/split), export & /_health/', async () => {
  await withCleanStore(async () => {
    const cookie = await loginAsAdmin('amanda@crwaldorf.org');
    const famEnroll = await createSampleFamily({ parent_names: 'Familia Enroll', email: 'enr@example.com' });
    const famDiscard = await createSampleFamily({
      parent_names: 'Familia Discard',
      email: 'disc@example.com',
      intentions: ['trial_request', 'community_lots']
    });

    // Move both into in_trial
    await mockRequest(`/api/admin/families/${famEnroll.id}`, 'PATCH', {
      headers: { Cookie: cookie },
      body: { status: 'in_trial' }
    });
    await mockRequest(`/api/admin/families/${famDiscard.id}`, 'PATCH', {
      headers: { Cookie: cookie },
      body: { status: 'in_trial' }
    });

    // Option 1: Enroll -> moves child into Section 2
    const enrAct = await mockRequest('/api/admin/alerts/act', 'POST', {
      headers: { Cookie: cookie },
      body: { family_id: famEnroll.id, action_category: 'trial_outcome', action_value: 'enrolled' }
    });
    assert.equal(enrAct.status, 200);
    assert.equal(JSON.parse(enrAct.body).data.new_status, 'enrolled');

    // Option 2: Still in conversation -> returns follow_up_date_token for single calendar picker
    const convAct = await mockRequest('/api/admin/alerts/act', 'POST', {
      headers: { Cookie: cookie },
      body: { family_id: famDiscard.id, action_category: 'trial_outcome', action_value: 'in_conversation' }
    });
    const convToken = JSON.parse(convAct.body).data.follow_up_date_token;
    assert.ok(convToken);
    const pickRes = await mockRequest('/api/alerts/follow-up-date', 'POST', {
      body: { token: convToken, follow_up_date: '2027-03-15' }
    });
    assert.equal(pickRes.status, 200);

    // Option 3: Discard -> halts alerts & letters, notifies sales@risecostarica.com
    const discAct = await mockRequest('/api/admin/alerts/act', 'POST', {
      headers: { Cookie: cookie },
      body: { family_id: famDiscard.id, action_category: 'trial_outcome', action_value: 'discarded_by_family' }
    });
    assert.equal(JSON.parse(discAct.body).data.admissions_alerts_halted, true);

    const storeDisc = ensureLocalStore();
    const batch = runMonthlyLettersBatch(storeDisc, { referenceDate: new Date('2027-02-05T15:00:00.000Z') });
    assert.ok(batch.skippedUnsubscribedCount >= 1);

    // Section 2: Update Age Cutoff Date, open Grade 7, combine & split grades
    const cutRes = await mockRequest('/api/admin/config/age-cutoff', 'PATCH', {
      headers: { Cookie: cookie },
      body: { age_cutoff_date: '2026-09-30' }
    });
    assert.equal(cutRes.status, 200);

    const createRes = await mockRequest('/api/admin/grades', 'POST', {
      headers: { Cookie: cookie },
      body: {
        grade_levels: [7],
        min_age_years: 12.5,
        max_age_years: 13.5,
        translations_jsonb: {
          en: { name: 'Grade 7' },
          es: { name: 'Grado 7' }
        }
      }
    });
    assert.equal(createRes.status, 200);

    const splitRes = await mockRequest('/api/admin/grades/split', 'POST', {
      headers: { Cookie: cookie },
      body: {
        source_grade_id: 'grade-1-2',
        targets: [
          {
            grade_levels: [1],
            min_age_years: 6.0,
            max_age_years: 7.0,
            translations_jsonb: { en: { name: 'Grade 1' }, es: { name: 'Grado 1' } }
          },
          {
            grade_levels: [2],
            min_age_years: 7.0,
            max_age_years: 8.0,
            translations_jsonb: { en: { name: 'Grade 2' }, es: { name: 'Grado 2' } }
          }
        ]
      }
    });
    assert.equal(splitRes.status, 200);
    const splitCreated = JSON.parse(splitRes.body).data.created_grades;
    assert.equal(splitCreated.length, 2);

    const combineRes = await mockRequest('/api/admin/grades/combine', 'POST', {
      headers: { Cookie: cookie },
      body: {
        source_grade_ids: [splitCreated[0].id, splitCreated[1].id],
        translations_jsonb: { en: { name: 'Grades 1–2 Combined' }, es: { name: 'Grados 1–2 Combinados' } }
      }
    });
    assert.equal(combineRes.status, 200);

    // 1-Click CSV & JSON Exports
    const csvRes = await mockRequest('/api/admin/export?format=csv', 'GET', { headers: { Cookie: cookie } });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.body.includes('family_child'));
    assert.ok(csvRes.body.includes('school_grade'));

    const jsonRes = await mockRequest('/api/admin/export?format=json', 'GET', { headers: { Cookie: cookie } });
    assert.equal(jsonRes.status, 200);
    const exp = JSON.parse(jsonRes.body);
    assert.ok(Array.isArray(exp.families));
    assert.ok(Array.isArray(exp.teacher_observations));

    // Health endpoint includes alerts telemetry
    const healthRes = await mockRequest('/_health/', 'GET', { headers: { Accept: 'application/json' } });
    const healthData = JSON.parse(healthRes.body).data;
    assert.equal(healthData.status, 'healthy');
    assert.ok(healthData.alerts);
  });
});

test('Story 3.5: SOP field-trip clash warning, Anastasia/Justin billing toggles, Trial Confirmation, Thursday Digest & /trial/observation/', async () => {
  await withCleanStore(async () => {
    const amandaCookie = await loginAsAdmin('amanda@crwaldorf.org');
    const anastasiaCookie = await loginAsAdmin('anastasia@crwaldorf.org');
    const justinCookie = await loginAsAdmin('justin@crwaldorf.org');
    const jakyCookie = await loginAsAdmin('jakelinj@crwaldorf.org');

    // Path B application with allergy for Kitchen safety
    const appRes = await mockRequest('/api/application', 'POST', {
      body: {
        locale: 'en',
        parent_names: 'Clara y Ben',
        email: 'clara.ben@example.com',
        whatsapp_phone: '+506 8777 5555',
        children: [
          {
            child_name: 'Noah',
            child_birth_date: '2018-04-10',
            allergies_dietary: 'Severe peanut allergy',
            student_background_notes: 'Loves gardening and woodworking.'
          }
        ],
        elapsed_ms: 3500,
        website_url: ''
      }
    });
    const famId = JSON.parse(appRes.body).data.id;

    // Amanda marks interview completed & approves visit -> queues Anastasia invoice alert
    await mockRequest(`/api/admin/families/${famId}/sop`, 'POST', {
      headers: { Cookie: amandaCookie },
      body: { action: 'interview_completed', completed: true }
    });
    await mockRequest(`/api/admin/families/${famId}/sop`, 'POST', {
      headers: { Cookie: amandaCookie },
      body: { action: 'visit_approved' }
    });

    const storeAfterApprove = ensureLocalStore();
    assert.ok(
      storeAfterApprove.outbox_jobs.some(
        (j) => j.job_type === 'anastasia_invoice_alert' && j.family_id === famId
      )
    );

    // Anastasia marks Invoice Sent
    await mockRequest(`/api/admin/families/${famId}/sop`, 'POST', {
      headers: { Cookie: anastasiaCookie },
      body: { action: 'invoice_sent', sent: true }
    });

    // Check internal field-trip clash on 2027-02-19 (`cal-2027-internal-fieldtrip`)
    const clashCheck = await mockRequest(`/api/admin/families/${famId}/sop`, 'POST', {
      headers: { Cookie: jakyCookie },
      body: {
        action: 'confirm_trial',
        trial_start_date: '2027-02-18',
        trial_end_date: '2027-02-19'
      }
    });
    assert.equal(clashCheck.status, 409);
    const clashErr = JSON.parse(clashCheck.body).error;
    assert.equal(clashErr.code, 'CALENDAR_CONFLICT');
    assert.ok(clashErr.conflicts.some((c) => c.event_category === 'field_trip'));

    // Schedule clean trial dates (2027-02-23 to 2027-02-24) -> dispatches Confirmation CC Anastasia, Teacher & Kitchen alerts
    const okTrial = await mockRequest(`/api/admin/families/${famId}/sop`, 'POST', {
      headers: { Cookie: jakyCookie },
      body: {
        action: 'confirm_trial',
        trial_start_date: '2027-02-23',
        trial_end_date: '2027-02-24'
      }
    });
    assert.equal(okTrial.status, 200);
    const okTrialData = JSON.parse(okTrial.body).data;
    assert.equal(okTrialData.day_of_checklist.total_count, 9);
    assert.ok(okTrialData.observation_token);

    // Verify outbox contains Trial Confirmation (CC anastasia@), Teacher & Kitchen (with peanut allergy)
    const storeTrial = ensureLocalStore();
    const confJob = storeTrial.outbox_jobs.find((j) => j.job_type === 'trial_confirmation_email' && j.family_id === famId);
    assert.ok(confJob);
    assert.ok(confJob.cc.includes('anastasia@crwaldorf.org'));
    assert.ok(confJob.payload.body_markdown.includes('water bottle'));
    assert.ok(confJob.payload.body_markdown.includes('change of clothes'));
    assert.ok(confJob.payload.body_markdown.includes('snack and lunch'));

    const kitchenJob = storeTrial.outbox_jobs.find((j) => j.job_type === 'trial_kitchen_notification' && j.family_id === famId);
    assert.ok(kitchenJob);
    assert.ok(JSON.stringify(kitchenJob.payload.allergies_highlight).includes('peanut'));

    // Thursday digest flags unpaid invoice before Justin confirms payment
    const digestUnpaid = runThursdayFacultyDigest(storeTrial, {
      now: new Date('2027-02-18T15:00:00.000Z')
    });
    assert.equal(digestUnpaid.unpaid_count, 1);

    // Justin confirms payment -> unpaid flag clears
    await mockRequest(`/api/admin/families/${famId}/sop`, 'POST', {
      headers: { Cookie: justinCookie },
      body: { action: 'payment_confirmed', confirmed: true }
    });
    const storePaid = ensureLocalStore();
    const digestPaid = runThursdayFacultyDigest(storePaid, {
      now: new Date('2027-02-18T15:00:00.000Z')
    });
    assert.equal(digestPaid.unpaid_count, 0);

    // Teacher submits tokenized /trial/observation/
    const obsPost = await mockRequest('/api/trial-observation', 'POST', {
      body: {
        token: okTrialData.observation_token,
        teacher_name: 'Maestra Clara Méndez',
        social_integration: 'Warmly collaborated with peers.',
        classroom_rhythm: 'Engaged throughout Morning Circle and garden time.',
        readiness_notes: 'Strong fit for Grades 3–4.',
        recommendation: 'strong_fit'
      }
    });
    assert.equal(obsPost.status, 200);

    const famAfterObs = await mockRequest(`/api/admin/families/${famId}`, 'GET', {
      headers: { Cookie: amandaCookie }
    });
    const obsList = JSON.parse(famAfterObs.body).data.teacher_observations;
    assert.equal(obsList.length, 1);
    assert.equal(obsList[0].teacher_name, 'Maestra Clara Méndez');

    // Also verify blueprint validator passes with new Admin Hub & tokenized templates
    const val = runValidation({ quiet: true });
    assert.equal(val.ok, true, `Blueprint validation failed: ${val.errors.join('; ')}`);
  });
});
