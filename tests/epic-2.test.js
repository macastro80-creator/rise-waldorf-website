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
  isValidIsoDate,
  calculateAgeAtDate,
  assignEstimatedGrade,
  computeInitialNextAlertAt,
  recalculateAllChildren
} = require('../src/domain/age-grade-calculator.js');
const {
  SALES_LOTS_EMAIL,
  COMMUNITY_LOTS_URL,
  enqueueLotLead,
  processOutboxQueue
} = require('../src/domain/lot-router.js');
const {
  signUnsubscribeToken,
  dispatchWelcomeAndSubscribe,
  runMonthlyLettersBatch,
  handleUnsubscribe
} = require('../src/domain/letters-engine.js');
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
    req.headers = {
      ...(rawBody !== null && !headers['content-type']
        ? { 'content-type': 'application/json' }
        : {}),
      ...headers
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

test('Age & grade calculator maps active grades accurately and flags future/waitlist ages', () => {
  assert.equal(isValidIsoDate('2020-02-29'), true);
  assert.equal(isValidIsoDate('2021-02-29'), false);
  assert.equal(isValidIsoDate('2020-02-30'), false);

  const store = ensureLocalStore();
  const cutoff = '2026-08-31';
  const grades = store.school_grades;

  // 5.0 yrs -> Kindergarten
  const kinder = assignEstimatedGrade('2021-08-31', cutoff, grades);
  assert.equal(kinder.calculated_age_years, 5);
  assert.equal(kinder.estimated_grade_slug, 'kindergarten');
  assert.equal(kinder.is_future_grade_waitlist, false);

  // 7.0 yrs -> Grades 1-2
  const g12 = assignEstimatedGrade('2019-08-31', cutoff, grades);
  assert.equal(g12.estimated_grade_slug, 'grades-1-2');
  assert.equal(g12.is_future_grade_waitlist, false);

  // 14.0 yrs -> Future Grade / Age Waitlist
  const waitlistOlder = assignEstimatedGrade('2012-08-31', cutoff, grades);
  assert.equal(waitlistOlder.estimated_grade_id, null);
  assert.equal(waitlistOlder.is_future_grade_waitlist, true);
  assert.equal(waitlistOlder.estimated_grade_label.en, 'Future Grade / Age Waitlist');
  assert.equal(waitlistOlder.estimated_grade_label.es, 'Grado Futuro / Lista de Espera por Edad');

  // 2.0 yrs -> Future Grade / Age Waitlist
  const waitlistYoung = assignEstimatedGrade('2024-08-31', cutoff, grades);
  assert.equal(waitlistYoung.is_future_grade_waitlist, true);

  // Initial next_alert_at anchored to 14:15 America/Costa_Rica (20:15Z)
  assert.equal(computeInitialNextAlertAt('2027-02-10', '2026-12-26T15:00:00.000Z'), '2027-02-10T20:15:00.000Z');
  assert.equal(computeInitialNextAlertAt(null, '2026-12-26T15:00:00.000Z'), '2026-12-29T15:00:00.000Z');

  // recalculateAllChildren updates rows cleanly
  const mockStore = {
    age_cutoff_date: cutoff,
    school_grades: grades,
    family_children: [{ birth_date: '2017-08-31' }]
  };
  assert.equal(recalculateAllChildren(mockStore), 1);
  assert.equal(mockStore.family_children[0].estimated_grade_slug, 'grades-3-4');
  assert.equal(calculateAgeAtDate('2020-08-31', '2026-08-31'), 6);
});

test('/visit/ & /es/visit/ render hydrated public School Calendar excluding internal_only events', async () => {
  publicCache.invalidate();
  publicCache.warmAll();

  const resEn = await mockRequest('/visit/');
  assert.equal(resEn.status, 200);
  assert.match(resEn.body, /data-rws-visit-form/);
  assert.match(resEn.body, /Enchanted Forest Festival/);
  assert.match(resEn.body, /October Recess \(School Closed\)/);
  assert.equal(resEn.body.includes('INTERNAL — Grades 3–6 River Study Field Trip'), false);
  assert.equal(/parents-hub|teachers-hub/i.test(resEn.body), false);

  const resEs = await mockRequest('/es/visit/');
  assert.equal(resEs.status, 200);
  assert.match(resEs.body, /Festival del Bosque Encantado/);
  assert.match(resEs.body, /Agregar otro hijo\/a/);
  assert.equal(resEs.body.includes('INTERNO — Excursión de Estudio del Río'), false);
  assert.equal(/parents-hub|teachers-hub/i.test(resEs.body), false);
});

test('POST /api/visit enforces anti-spam, validation, idempotency, multi-child calc, Welcome Letter & <60s lot routing', async () => {
  await withCleanStore(async () => {
    // 1. Honeypot rejected
    const honey = await mockRequest('/api/visit', 'POST', {
      body: { website_url: 'https://spam.example', elapsed_ms: 5000 }
    });
    assert.equal(honey.status, 422);
    assert.equal(JSON.parse(honey.body).error.code, 'SPAM_HONEYPOT');

    // 2. Fast dwell rejected
    const fast = await mockRequest('/api/visit', 'POST', {
      body: { elapsed_ms: 400 }
    });
    assert.equal(fast.status, 422);
    assert.equal(JSON.parse(fast.body).error.code, 'SPAM_DWELL_TIME');

    // 3. Missing required fields rejected
    const invalid = await mockRequest('/api/visit', 'POST', {
      body: {
        parent_names: 'Marco',
        email: 'bad-email',
        whatsapp_phone: '12',
        children: [{ child_name: 'Ana', child_birth_date: '2021-02-30' }],
        intentions: [],
        elapsed_ms: 3500
      }
    });
    assert.equal(invalid.status, 422);
    const invJson = JSON.parse(invalid.body);
    assert.equal(invJson.error.code, 'VALIDATION_ERROR');
    assert.ok(invJson.error.fields.includes('email'));
    assert.ok(invJson.error.fields.includes('whatsapp_phone'));
    assert.ok(invJson.error.fields.includes('children[0].child_birth_date'));
    assert.ok(invJson.error.fields.includes('intentions'));

    // 4. Valid Spanish multi-child submission with community_lots
    const payload = {
      idempotency_key: 'test-visit-idem-001',
      parent_names: 'Marco y Laura Fernández',
      email: 'marco.laura@example.com',
      whatsapp_phone: '+506 8888 1234',
      locale: 'es',
      tentative_visit_date: '2027-02-10',
      notes: 'Nos mudamos desde San José en julio.',
      intentions: ['visit_school', 'community_lots'],
      children: [
        { child_name: 'Mateo', child_birth_date: '2021-05-10' },
        { child_name: 'Camila', child_birth_date: '2012-03-14' }
      ],
      elapsed_ms: 4200
    };
    const okRes = await mockRequest('/api/visit', 'POST', { body: payload });
    assert.equal(okRes.status, 200);
    const okJson = JSON.parse(okRes.body);
    assert.equal(okJson.ok, true);
    assert.equal(okJson.data.deduplicated, false);
    assert.equal(okJson.data.preferred_locale, 'es');
    assert.equal(okJson.data.lot_lead_queued, true);
    assert.equal(okJson.data.lot_lead_recipient, SALES_LOTS_EMAIL);
    assert.ok(okJson.data.lot_lead_sent_at, 'lot_lead_sent_at must be stamped immediately');
    assert.equal(okJson.data.community_lots_url, COMMUNITY_LOTS_URL);
    assert.equal(okJson.data.children.length, 2);
    assert.equal(okJson.data.children[0].estimated_grade_slug, 'kindergarten');
    assert.equal(okJson.data.children[1].is_future_grade_waitlist, true);

    // 5. Idempotency deduplicates repeat request
    const dupRes = await mockRequest('/api/visit', 'POST', { body: payload });
    assert.equal(dupRes.status, 200);
    const dupJson = JSON.parse(dupRes.body);
    assert.equal(dupJson.data.deduplicated, true);
    assert.equal(dupJson.data.id, okJson.data.id);

    // 6. Verify store records: Welcome Letter in Spanish, monthly subscription, admissions_events
    const store = ensureLocalStore();
    assert.equal(store.families.length, 1);
    assert.equal(store.family_children.length, 2);
    assert.ok(store.admissions_events.some((e) => e.event_type === 'visit_submitted'));
    assert.ok(store.admissions_events.some((e) => e.event_type === 'lot_lead_dispatched'));
    const welcomeDelivery = store.letter_deliveries.find(
      (d) => d.family_id === okJson.data.id && d.slot_number === 0
    );
    assert.ok(welcomeDelivery, 'Welcome letter (slot 0) must be delivered immediately');
    assert.equal(welcomeDelivery.locale, 'es');
    assert.match(welcomeDelivery.rendered_body, /risecostarica\.com/);
    assert.match(welcomeDelivery.rendered_body, /calendly\.com\/director-crwaldorf\/45min/);
    assert.match(welcomeDelivery.rendered_body, /jakelinj@crwaldorf\.org/);
    assert.match(welcomeDelivery.rendered_body, /\/api\/unsubscribe\?token=/);
    const scheduledMonthly = store.letter_deliveries.find(
      (d) => d.family_id === okJson.data.id && d.delivery_status === 'scheduled'
    );
    assert.ok(scheduledMonthly, 'Next monthly rhythm letter must be scheduled');
  });
});

test('Lot router retries transient failures and /_health/ flags lot leads unsent > 60s', async () => {
  await withCleanStore(async () => {
    const store = ensureLocalStore();
    const oldIso = new Date(Date.now() - 120 * 1000).toISOString();
    const family = {
      id: 'fam-unsent-lot',
      reference_code: 'RWS-2026-TEST',
      parent_names: 'Test Family',
      email: 'test@example.com',
      whatsapp_phone: '+506 7000 0000',
      intentions: ['community_lots'],
      preferred_locale: 'en',
      lot_lead_sent_at: null,
      created_at: oldIso
    };
    store.families.push(family);
    enqueueLotLead(store, family, []);
    writeLocalStore(store);

    // Health check reports degraded when a lot lead is unsent > 60s
    const healthDegraded = await mockRequest('/_health/?format=json');
    const hd = JSON.parse(healthDegraded.body);
    assert.equal(hd.data.status, 'degraded');
    assert.equal(hd.data.admissions.lot_leads_unsent_over_60s_count, 1);

    // First attempt fails transiently -> retried with backoff
    const resFail = await processOutboxQueue(ensureLocalStore, writeLocalStore, {
      transport: () => {
        throw new Error('SMTP temporary 451');
      }
    });
    assert.equal(resFail.retried, 1);
    assert.equal(resFail.sent, 0);

    // Retry later succeeds -> stamps lot_lead_sent_at & appends lot_lead_dispatched
    const resOk = await processOutboxQueue(ensureLocalStore, writeLocalStore, {
      now: new Date(Date.now() + 20 * 1000),
      transport: () => ({ delivered: true })
    });
    assert.equal(resOk.sent, 1);

    const updated = ensureLocalStore();
    assert.ok(updated.families.find((f) => f.id === 'fam-unsent-lot').lot_lead_sent_at);

    const healthOk = await mockRequest('/_health/?format=json');
    assert.equal(JSON.parse(healthOk.body).data.status, 'healthy');
  });
});

test('12 Monthly Rhythm letters seed complete EN/ES, batch deduplicates, and 1-click unsubscribe halts future letters', async () => {
  await withCleanStore(async () => {
    const store = ensureLocalStore();
    const monthly = store.aspirational_letters.filter(
      (l) => l && l.calendar_month >= 1 && l.calendar_month <= 12
    );
    assert.equal(monthly.length, 12, 'Expected all 12 calendar months (January-December)');
    const may = monthly.find((l) => l.calendar_month === 5);
    const oct = monthly.find((l) => l.calendar_month === 10);
    const dec = monthly.find((l) => l.calendar_month === 12);
    assert.match(may.translations_jsonb.en.subject, /Maypole/i);
    assert.match(oct.translations_jsonb.en.subject, /Enchanted Forest/i);
    assert.match(dec.translations_jsonb.en.subject, /Advent Spiral|Nativity/i);

    const fam = {
      id: 'fam-monthly-1',
      reference_code: 'RWS-2026-M1',
      parent_names: 'Clara & Thomas',
      email: 'clara@example.com',
      whatsapp_phone: '+506 8999 0000',
      intentions: ['visit_school'],
      preferred_locale: 'en',
      status: 'new',
      admissions_alerts_halted: false,
      unsubscribed_at: null,
      created_at: new Date().toISOString()
    };
    store.families.push(fam);
    store.family_children.push({
      id: 'child-m1',
      family_id: fam.id,
      child_name: 'Leo',
      birth_date: '2020-05-01'
    });
    const { unsubscribeToken } = dispatchWelcomeAndSubscribe(store, fam, [{ child_name: 'Leo' }]);
    writeLocalStore(store);

    // Run May batch -> sends 1
    const mayDate = new Date('2027-05-05T15:00:00.000Z');
    const batch1 = runMonthlyLettersBatch(store, { referenceDate: mayDate });
    assert.equal(batch1.dispatchedCount, 1);
    assert.match(batch1.deliveries[0].rendered_subject, /Maypole/i);

    // Repeat May batch -> deduplicated
    const batch2 = runMonthlyLettersBatch(store, { referenceDate: mayDate });
    assert.equal(batch2.dispatchedCount, 0);
    assert.equal(batch2.skippedDuplicateCount, 1);
    writeLocalStore(store);

    // 1-click unsubscribe via HTTP GET /api/unsubscribe
    const unsubRes = await mockRequest(
      `/api/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
      'GET',
      { headers: { accept: 'text/html' } }
    );
    assert.equal(unsubRes.status, 200);
    assert.equal(unsubRes.headers['x-robots-tag'], 'noindex, nofollow');
    assert.match(unsubRes.body, /unsubscribed/i);

    // Verify future monthly batch skips unsubscribed family
    const afterUnsubStore = ensureLocalStore();
    const unsubFam = afterUnsubStore.families.find((f) => f.id === fam.id);
    assert.ok(unsubFam.unsubscribed_at);
    const octBatch = runMonthlyLettersBatch(afterUnsubStore, {
      referenceDate: new Date('2027-10-05T15:00:00.000Z')
    });
    assert.equal(octBatch.dispatchedCount, 0);
    assert.equal(octBatch.skippedUnsubscribedCount, 1);

    // Direct invalid token fails gracefully
    const badRes = handleUnsubscribe(afterUnsubStore, 'bad.token');
    assert.equal(badRes.ok, false);
    assert.ok(signUnsubscribeToken(fam.id).includes('.'));
  });
});

test('Native /application/ & /es/application/ capture allergies, background notes, Calendly & /apply/ redirects', async () => {
  await withCleanStore(async () => {
    publicCache.invalidate();
    publicCache.warmAll();

    // /apply/ redirects 302 -> /application/
    const redirEn = await mockRequest('/apply/');
    assert.equal(redirEn.status, 302);
    assert.equal(redirEn.headers.location, '/application/');

    const redirEs = await mockRequest('/es/apply/');
    assert.equal(redirEs.status, 302);
    assert.equal(redirEs.headers.location, '/es/application/');

    // SnapshotCache serves both bilingual application pages
    for (const [route, locale] of [['/application/', 'en'], ['/es/application/', 'es']]) {
      const res = await mockRequest(route);
      assert.equal(res.status, 200);
      assert.equal(res.headers['x-rws-cache'], 'HIT');
      assert.equal(res.headers['x-rws-locale'], locale);
      assert.equal(res.headers['x-rws-parity'], 'ok');
      assert.match(res.body, /calendly\.com\/director-crwaldorf\/45min/);
      assert.match(res.body, /jakelinj@crwaldorf\.org/);
    }

    // Missing allergies_dietary rejected
    const missingAllergy = await mockRequest('/api/application', 'POST', {
      body: {
        parent_names: 'Sofia Morales',
        email: 'sofia@example.com',
        whatsapp_phone: '+506 8777 6666',
        children: [{ child_name: 'Lucía', child_birth_date: '2019-04-02', allergies_dietary: '' }],
        elapsed_ms: 4000
      }
    });
    assert.equal(missingAllergy.status, 422);
    assert.ok(
      JSON.parse(missingAllergy.body).error.fields.includes('children[0].allergies_dietary')
    );

    // Valid Two-Day Trial application
    const appRes = await mockRequest('/api/application', 'POST', {
      body: {
        idempotency_key: 'test-app-idem-001',
        parent_names: 'Sofia Morales',
        email: 'sofia@example.com',
        whatsapp_phone: '+506 8777 6666',
        locale: 'en',
        community_lots: true,
        children: [
          {
            child_name: 'Lucía Morales',
            child_birth_date: '2019-04-02',
            allergies_dietary: 'No peanuts; gluten-free snacks preferred',
            student_background_notes: 'Loves watercolor, bilingual home.'
          }
        ],
        elapsed_ms: 4500
      }
    });
    assert.equal(appRes.status, 200);
    const appJson = JSON.parse(appRes.body);
    assert.equal(appJson.ok, true);
    assert.equal(appJson.data.calendly_url, 'https://calendly.com/director-crwaldorf/45min');
    assert.equal(appJson.data.coordinator_contact.email, 'jakelinj@crwaldorf.org');
    assert.equal(appJson.data.children[0].allergies_dietary, 'No peanuts; gluten-free snacks preferred');
    assert.equal(appJson.data.children[0].student_background_notes, 'Loves watercolor, bilingual home.');
    assert.ok(appJson.data.children[0].application_completed_at);
    assert.ok(appJson.data.lot_lead_sent_at);

    const store = ensureLocalStore();
    assert.ok(store.admissions_events.some((e) => e.event_type === 'trial_application_submitted'));
    assert.ok(store.outbox_jobs.some((j) => j.job_type === 'trial_application_alert'));
  });
});

test('Blueprint validator passes including Epic 2 /application/ & /visit/ guardrails', () => {
  const result = runValidation({ quiet: true });
  assert.equal(result.ok, true, `Validation failed:\n${result.errors.join('\n')}`);
});
