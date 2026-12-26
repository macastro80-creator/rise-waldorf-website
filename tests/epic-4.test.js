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
const { DEFAULT_ADMIN_PASSWORD } = require('../src/server/middleware/role-auth.js');
const { runMonthlyLettersBatch } = require('../src/domain/letters-engine.js');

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
  return cookieHeader.split(';')[0];
}

test('Epic 4 auth guard: Sections 3–6 endpoints enforce 401, noindex & private, no-store', async () => {
  const protectedEndpoints = [
    ['/api/admin/teachers', 'GET'],
    ['/api/admin/teachers', 'POST'],
    ['/api/admin/letters', 'GET'],
    ['/api/admin/letters/5', 'PUT'],
    ['/api/admin/feedbacks', 'GET'],
    ['/api/admin/broadcast/preview', 'POST'],
    ['/api/admin/broadcast', 'POST'],
    ['/api/admin/calendar', 'GET'],
    ['/api/admin/calendar', 'POST'],
    ['/api/admin/tuition', 'GET'],
    ['/api/admin/tuition', 'PUT']
  ];

  for (const [url, method] of protectedEndpoints) {
    const res = await mockRequest(url, method, { body: method === 'GET' ? null : {} });
    assert.equal(res.status, 401, `${method} ${url} should return 401 when unauthenticated`);
    assert.match(res.headers['x-robots-tag'] || '', /noindex/i);
    assert.match(res.headers['cache-control'] || '', /no-store/i);
  }
});

test('Story 4.1: Teacher manager enforces bilingual publish, draft recovery, XSS sanitization, reorder & deactivation', async () => {
  await withCleanStore(async () => {
    const cookie = await loginAsAdmin();

    // 1. Reject publishing active teacher missing EN inspiration
    const incomplete = await mockRequest('/api/admin/teachers', 'POST', {
      headers: { cookie },
      body: {
        full_name: 'Valeria Castro',
        is_active: true,
        translations_jsonb: {
          en: {
            role_title: 'Handwork Specialist',
            training: 'Waldorf Handwork Diploma',
            origin: 'Pérez Zeledón',
            inspiration: ''
          },
          es: {
            role_title: 'Especialista en Labores',
            training: 'Diploma Waldorf en Labores',
            origin: 'Pérez Zeledón',
            inspiration: 'El amor por las fibras naturales.'
          }
        }
      }
    });
    assert.equal(incomplete.status, 422);
    const incJson = JSON.parse(incomplete.body);
    assert.equal(incJson.error.code, 'BILINGUAL_INCOMPLETE');
    assert.match(incJson.error.message, /Inspiración \(EN\)/);

    // 2. Save partial profile as inactive draft (hidden from /our-teachers/)
    const draftRes = await mockRequest('/api/admin/teachers', 'POST', {
      headers: { cookie },
      body: {
        full_name: 'Valeria Castro',
        is_active: false,
        translations_jsonb: {
          en: { role_title: 'Handwork Specialist', training: 'Diploma', origin: 'PZ', inspiration: '' },
          es: { role_title: 'Especialista en Labores', training: 'Diploma', origin: 'PZ', inspiration: 'Fibras.' }
        }
      }
    });
    assert.equal(draftRes.status, 200);
    const teacherId = JSON.parse(draftRes.body).data.teacher.id;

    const pubHidden = await mockRequest('/our-teachers/');
    assert.equal(pubHidden.body.includes('Valeria Castro'), false);

    // 3. Cannot flip incomplete draft to active
    const badActivate = await mockRequest(`/api/admin/teachers/${teacherId}/status`, 'PATCH', {
      headers: { cookie },
      body: { is_active: true }
    });
    assert.equal(badActivate.status, 422);

    // 4. Complete bilingual fields with injected <script>/style, activate & verify live hydration
    const publishRes = await mockRequest(`/api/admin/teachers/${teacherId}`, 'PUT', {
      headers: { cookie },
      body: {
        full_name: 'Valeria Castro',
        is_active: true,
        translations_jsonb: {
          en: {
            role_title: 'Handwork Specialist <script>alert(1)</script>',
            training: 'Waldorf Handwork Diploma in Costa Rica.',
            origin: 'Born in Pérez Zeledón.',
            inspiration: 'Teaching patience through wool and natural dyes.'
          },
          es: {
            role_title: 'Especialista en Labores',
            training: 'Diploma Waldorf de Labores en Costa Rica.',
            origin: 'Nacida en Pérez Zeledón.',
            inspiration: 'Enseñar paciencia mediante lana y tintes naturales.'
          }
        }
      }
    });
    assert.equal(publishRes.status, 200);

    const t0 = process.hrtime.bigint();
    const pubEn = await mockRequest('/our-teachers/');
    const elapsedMs = Number(process.hrtime.bigint() - t0) / 1e6;
    assert.equal(pubEn.status, 200);
    assert.equal(pubEn.headers['x-rws-cache'], 'HIT');
    assert.ok(elapsedMs < 50, `Expected <50ms SnapshotCache HIT, got ${elapsedMs.toFixed(2)}ms`);
    assert.match(pubEn.body, /Valeria Castro/);
    assert.match(pubEn.body, /Teaching patience through wool and natural dyes\./);
    assert.equal(pubEn.body.includes('<script>alert(1)</script>'), false);

    const pubEs = await mockRequest('/es/our-teachers/');
    assert.match(pubEs.body, /Enseñar paciencia mediante lana y tintes naturales\./);

    // 5. Reorder puts Valeria first
    const listBefore = JSON.parse(
      (await mockRequest('/api/admin/teachers', 'GET', { headers: { cookie } })).body
    ).data.teachers;
    const newOrder = [teacherId, ...listBefore.filter((t) => t.id !== teacherId).map((t) => t.id)];
    const reorderRes = await mockRequest('/api/admin/teachers/reorder', 'POST', {
      headers: { cookie },
      body: { ordered_ids: newOrder }
    });
    assert.equal(reorderRes.status, 200);
    const pubReordered = await mockRequest('/our-teachers/');
    assert.ok(
      pubReordered.body.indexOf('Valeria Castro') < pubReordered.body.indexOf('Elena Mora'),
      'Expected Valeria Castro to render before Elena Mora after reorder'
    );

    // 6. Deactivate removes card publicly while preserving record in admin list
    const deactRes = await mockRequest(`/api/admin/teachers/${teacherId}/status`, 'PATCH', {
      headers: { cookie },
      body: { is_active: false }
    });
    assert.equal(deactRes.status, 200);
    const pubAfter = await mockRequest('/our-teachers/');
    assert.equal(pubAfter.body.includes('Valeria Castro'), false);
    const adminListAfter = JSON.parse(
      (await mockRequest('/api/admin/teachers', 'GET', { headers: { cookie } })).body
    ).data.teachers;
    assert.ok(adminListAfter.some((t) => t.id === teacherId && t.is_active === false));
  });
});

test('Story 4.2: Letters editor (0, 1..12, 99, 101..103), SOP template override, Feedback inbox & Segment Broadcast', async () => {
  await withCleanStore(async () => {
    const cookie = await loginAsAdmin();

    // 1. Verify all slots exist (0, 1..12, 99, 101..103)
    const lettersRes = await mockRequest('/api/admin/letters', 'GET', { headers: { cookie } });
    assert.equal(lettersRes.status, 200);
    const letters = JSON.parse(lettersRes.body).data.letters;
    const slots = letters.map((l) => Number(l.slot_number));
    for (const reqSlot of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 99, 101, 102, 103]) {
      assert.ok(slots.includes(reqSlot), `Missing letter slot ${reqSlot}`);
    }

    // 2. Reject incomplete bilingual edit
    const badEdit = await mockRequest('/api/admin/letters/5', 'PUT', {
      headers: { cookie },
      body: {
        translations_jsonb: {
          en: { subject: 'May updated', body_markdown: 'Hello May' },
          es: { subject: '', body_markdown: 'Hola mayo' }
        }
      }
    });
    assert.equal(badEdit.status, 422);

    // 3. Edit May letter (slot 5) and verify monthly batch uses updated copy
    const editMay = await mockRequest('/api/admin/letters/5', 'PUT', {
      headers: { cookie },
      body: {
        send_cadence_days: 28,
        send_day_of_month: 8,
        translations_jsonb: {
          en: {
            subject: 'May Festival Special — Custom Subject',
            preview_text: 'Updated May preview',
            body_markdown: 'Dear {{parent_names}}, custom May story for {{children_names}}!'
          },
          es: {
            subject: 'Especial de Mayo — Asunto Actualizado',
            preview_text: 'Vista previa de mayo actualizada',
            body_markdown: 'Queridos {{parent_names}}, historia actualizada de mayo para {{children_names}}!'
          }
        }
      }
    });
    assert.equal(editMay.status, 200);

    // 4. Edit SOP Trial Confirmation template (slot 101) and verify confirmTrialAndNotify uses it
    const edit101 = await mockRequest('/api/admin/letters/101', 'PUT', {
      headers: { cookie },
      body: {
        translations_jsonb: {
          en: {
            subject: 'Custom Trial Invite — {{trial_start_date}}',
            preview_text: 'Custom trial invite',
            body_markdown: 'Welcome {{parent_names}} for {{trial_start_date}} to {{trial_end_date}}. Bring water bottle & change of clothes; snack and lunch provided.'
          },
          es: {
            subject: 'Invitación Trial Personalizada — {{trial_start_date}}',
            preview_text: 'Invitación personalizada',
            body_markdown: 'Bienvenidos {{parent_names}} del {{trial_start_date}} al {{trial_end_date}}.'
          }
        }
      }
    });
    assert.equal(edit101.status, 200);

    // Seed 4 test families covering EN eligible, ES eligible, unsubscribed, and discarded
    const submitFam = async (idem, parentNames, email, locale, dob, childName) => {
      const r = await mockRequest('/api/visit', 'POST', {
        body: {
          idempotency_key: idem,
          parent_names: parentNames,
          email,
          whatsapp_phone: '+506 8888 9999',
          locale,
          intentions: ['visit_school'],
          children: [{ child_name: childName, child_birth_date: dob }],
          elapsed_ms: 4000
        }
      });
      assert.equal(r.status, 200);
      return JSON.parse(r.body).data.id;
    };

    const enFamId = await submitFam('e4-en-1', 'Miller Family', 'miller@example.com', 'en', '2014-05-10', 'Leo');
    const esFamId = await submitFam('e4-es-1', 'Familia Rojas', 'rojas@example.com', 'es', '2014-08-22', 'Sofi');
    const unsubFamId = await submitFam('e4-unsub-1', 'Unsub Family', 'unsub@example.com', 'en', '2014-03-01', 'Max');
    const discFamId = await submitFam('e4-disc-1', 'Discarded Family', 'disc@example.com', 'es', '2014-09-12', 'Mia');

    const store = ensureLocalStore();
    store.families.find((f) => f.id === unsubFamId).unsubscribed_at = new Date().toISOString();
    store.families.find((f) => f.id === discFamId).status = 'discarded_by_family';
    store.families.find((f) => f.id === discFamId).admissions_alerts_halted = true;
    store.visit_feedbacks.push({
      id: 'fb-e4-1',
      family_id: esFamId,
      experience_reflection: 'Nos encantó el jardín.',
      children_impression: 'Sofi estuvo feliz.',
      interested_in_trial: true,
      interested_in_lots: false,
      submitted_at: new Date().toISOString()
    });
    writeLocalStore(store);

    // Verify monthly batch picks up updated May letter
    const freshStore = ensureLocalStore();
    const mayBatch = runMonthlyLettersBatch(freshStore, {
      referenceDate: new Date('2027-05-08T16:00:00.000Z')
    });
    assert.equal(mayBatch.dispatchedCount, 2);
    const enDel = mayBatch.deliveries.find((d) => d.family_id === enFamId);
    const esDel = mayBatch.deliveries.find((d) => d.family_id === esFamId);
    assert.equal(enDel.rendered_subject, 'May Festival Special — Custom Subject');
    assert.equal(esDel.rendered_subject, 'Especial de Mayo — Asunto Actualizado');
    writeLocalStore(freshStore);

    // Verify SOP slot 101 template is used in confirm_trial
    const sopRes = await mockRequest(`/api/admin/families/${enFamId}/sop`, 'POST', {
      headers: { cookie },
      body: {
        action: 'confirm_trial',
        trial_start_date: '2027-03-04',
        trial_end_date: '2027-03-05'
      }
    });
    assert.equal(sopRes.status, 200);
    const confirmJob = ensureLocalStore().outbox_jobs.find(
      (j) => j.job_type === 'trial_confirmation_email' && j.family_id === enFamId
    );
    assert.equal(confirmJob.subject, 'Custom Trial Invite — 2027-03-04');

    // Verify Feedback Inbox returns enriched feedback
    const fbRes = await mockRequest('/api/admin/feedbacks', 'GET', { headers: { cookie } });
    assert.equal(fbRes.status, 200);
    const feedbacks = JSON.parse(fbRes.body).data.feedbacks;
    assert.ok(feedbacks.some((fb) => fb.id === 'fb-e4-1' && fb.parent_names === 'Familia Rojas'));

    // Verify Segment Broadcast preview excludes unsubscribed & discarded
    const previewRes = await mockRequest('/api/admin/broadcast/preview', 'POST', {
      headers: { cookie },
      body: {
        segment: {
          birth_date_from: '2014-01-01',
          birth_date_to: '2014-12-31'
        }
      }
    });
    assert.equal(previewRes.status, 200);
    const prev = JSON.parse(previewRes.body).data;
    assert.equal(prev.recipient_count, 2);
    assert.equal(prev.excluded_count, 2);
    assert.equal(prev.locale_breakdown.en, 1);
    assert.equal(prev.locale_breakdown.es, 1);

    // Send broadcast and check per-locale content + 1-click unsubscribe link
    const castRes = await mockRequest('/api/admin/broadcast', 'POST', {
      headers: { cookie },
      body: {
        segment: {
          birth_date_from: '2014-01-01',
          birth_date_to: '2014-12-31'
        },
        translations_jsonb: {
          en: {
            subject: 'Grade 7 Is Opening!',
            body_markdown: 'Hello {{parent_names}}, Grade 7 is now open for {{children_names}}.'
          },
          es: {
            subject: '¡Abrimos Grado 7!',
            body_markdown: 'Hola {{parent_names}}, abrimos Grado 7 para {{children_names}}.'
          }
        }
      }
    });
    assert.equal(castRes.status, 200);
    const cast = JSON.parse(castRes.body).data;
    assert.equal(cast.sent_count, 2);
    const enCast = cast.deliveries.find((d) => d.family_id === enFamId);
    const esCast = cast.deliveries.find((d) => d.family_id === esFamId);
    assert.match(enCast.rendered_body, /Grade 7 is now open for Leo/);
    assert.match(esCast.rendered_body, /abrimos Grado 7 para Sofi/);
    assert.match(enCast.unsubscribe_url, /\/api\/unsubscribe\?token=/);

    // Click unsubscribe token on EN broadcast delivery
    const unsubClick = await mockRequest(enCast.unsubscribe_url, 'GET');
    assert.equal(unsubClick.status, 200);
    assert.ok(ensureLocalStore().families.find((f) => f.id === enFamId).unsubscribed_at);
    assert.ok(
      ensureLocalStore().admissions_events.some(
        (ev) => ev.family_id === enFamId && ev.event_type === 'segment_broadcast_sent'
      )
    );
  });
});

test('Story 4.3: Live Calendar manager (public vs internal_only + Trial conflict) & Tuition/Trial live updates', async () => {
  await withCleanStore(async () => {
    const cookie = await loginAsAdmin();

    // 1. Create public festival -> visible on /visit/, /es/visit/, /rise-community/, /es/rise-community/
    const pubFestRes = await mockRequest('/api/admin/calendar', 'POST', {
      headers: { cookie },
      body: {
        start_date: '2027-05-14',
        end_date: '2027-05-14',
        event_category: 'festival',
        visibility: 'public',
        translations_jsonb: {
          en: {
            title: 'Lantern & River Celebration',
            description: 'Community music and storytelling evening.',
            location_label: 'Campus Courtyard'
          },
          es: {
            title: 'Celebración del Río y Faroles',
            description: 'Tarde comunitaria de música y relatos.',
            location_label: 'Patio Central'
          }
        }
      }
    });
    assert.equal(pubFestRes.status, 200);
    const pubFestId = JSON.parse(pubFestRes.body).data.event.id;

    assert.match((await mockRequest('/visit/')).body, /Lantern &amp; River Celebration/);
    assert.match((await mockRequest('/es/visit/')).body, /Celebración del Río y Faroles/);
    assert.match((await mockRequest('/rise-community/')).body, /Lantern &amp; River Celebration/);
    assert.match((await mockRequest('/es/rise-community/')).body, /Celebración del Río y Faroles/);

    // 2. Create internal_only field_trip -> hidden publicly, blocks Trial scheduling
    const tripRes = await mockRequest('/api/admin/calendar', 'POST', {
      headers: { cookie },
      body: {
        start_date: '2027-04-08',
        end_date: '2027-04-09',
        event_category: 'field_trip',
        visibility: 'internal_only',
        translations_jsonb: {
          en: {
            title: 'INTERNAL Secret Cloud Forest Trip',
            description: 'Faculty-only field trip logistics.',
            location_label: 'Cloud Forest'
          },
          es: {
            title: 'INTERNO Excursión Bosque Nuboso',
            description: 'Logística interna de excursión.',
            location_label: 'Bosque Nuboso'
          }
        }
      }
    });
    assert.equal(tripRes.status, 200);
    const tripId = JSON.parse(tripRes.body).data.event.id;
    assert.equal((await mockRequest('/visit/')).body.includes('INTERNAL Secret Cloud Forest Trip'), false);
    assert.equal((await mockRequest('/rise-community/')).body.includes('INTERNAL Secret Cloud Forest Trip'), false);

    // Confirm trial overlapping internal_only field_trip returns 409 CALENDAR_CONFLICT
    const famRes = await mockRequest('/api/visit', 'POST', {
      body: {
        idempotency_key: 'e4-cal-conflict',
        parent_names: 'Cal Family',
        email: 'cal@example.com',
        whatsapp_phone: '+506 7777 8888',
        locale: 'en',
        intentions: ['trial_request'],
        children: [{ child_name: 'Noah', child_birth_date: '2019-06-15' }],
        elapsed_ms: 4000
      }
    });
    const famId = JSON.parse(famRes.body).data.id;
    const conflictRes = await mockRequest(`/api/admin/families/${famId}/sop`, 'POST', {
      headers: { cookie },
      body: {
        action: 'confirm_trial',
        trial_start_date: '2027-04-08',
        trial_end_date: '2027-04-09'
      }
    });
    assert.equal(conflictRes.status, 409);

    // 3. Update & delete public festival
    const updRes = await mockRequest(`/api/admin/calendar/${pubFestId}`, 'PUT', {
      headers: { cookie },
      body: {
        translations_jsonb: {
          en: {
            title: 'Lantern & River Celebration (Updated)',
            description: 'Updated description.',
            location_label: 'Campus Courtyard'
          },
          es: {
            title: 'Celebración del Río (Actualizada)',
            description: 'Descripción actualizada.',
            location_label: 'Patio Central'
          }
        }
      }
    });
    assert.equal(updRes.status, 200);
    assert.match((await mockRequest('/rise-community/')).body, /Lantern &amp; River Celebration \(Updated\)/);

    assert.equal(
      (await mockRequest(`/api/admin/calendar/${pubFestId}`, 'DELETE', { headers: { cookie } })).status,
      200
    );
    assert.equal(
      (await mockRequest('/rise-community/')).body.includes('Lantern &amp; River Celebration (Updated)'),
      false
    );
    assert.equal(
      (await mockRequest(`/api/admin/calendar/${tripId}`, 'DELETE', { headers: { cookie } })).status,
      200
    );

    // 4. Create new Section 2 grade and update its tuition + Trial Fee Summary
    const gRes = await mockRequest('/api/admin/grades', 'POST', {
      headers: { cookie },
      body: {
        grade_levels: [7],
        min_age_years: 12,
        max_age_years: 13.5,
        translations_jsonb: {
          en: { name: 'Grade 7', age_label: 'Ages 12–13', description: 'Upper school.' },
          es: { name: 'Grado 7', age_label: '12–13 años', description: 'Escuela superior.' }
        }
      }
    });
    assert.equal(gRes.status, 200);
    const grade7 = JSON.parse(gRes.body).data.grade;

    const tuitionPut = await mockRequest('/api/admin/tuition', 'PUT', {
      headers: { cookie },
      body: {
        currency: 'USD',
        sync_to_grades: true,
        trial_fee_summary: {
          amount: 175,
          translations_jsonb: {
            en: {
              title: 'Two-Day Trial Fee (2027)',
              description: 'Two full days with warm organic meals.'
            },
            es: {
              title: 'Costo del Trial de Dos Días (2027)',
              description: 'Dos días completos con comidas orgánicas.'
            }
          }
        },
        schedule: {
          grade_id: grade7.id,
          grade_slug: grade7.slug,
          annual_tuition: 5100,
          semester_tuition: 2600,
          materials_fee: 480,
          trial_fee: 175,
          translations_jsonb: {
            en: {
              schedule_label: 'Mon–Fri · 8:00 a.m. – 2:00 p.m.',
              materials_description: 'Includes physics kits & Main Lesson books.',
              notes: 'New cohort for 2027.'
            },
            es: {
              schedule_label: 'Lun–Vie · 8:00 a. m. – 2:00 p. m.',
              materials_description: 'Incluye materiales de física y cuadernos.',
              notes: 'Nuevo grupo para 2027.'
            }
          }
        }
      }
    });
    assert.equal(tuitionPut.status, 200);

    const ch5En = await mockRequest('/admissions-tuition/');
    assert.match(ch5En.body, /\$175 USD/);
    assert.match(ch5En.body, /\$5,100 USD/);
    assert.match(ch5En.body, /\$2,600 USD/);
    assert.match(ch5En.body, /\$480 USD/);
    assert.match(ch5En.body, /Grade 7/);

    const ch5Es = await mockRequest('/es/admissions-tuition/');
    assert.match(ch5Es.body, /\$175 USD/);
    assert.match(ch5Es.body, /Grado 7/);
    assert.match(ch5Es.body, /Nuevo grupo para 2027\./);
  });
});

test('Admin Hub HTML renders UX-DR16 bilingual editor forms for Sections 3–6 with noindex', async () => {
  const cookie = await loginAsAdmin();
  const res = await mockRequest('/admin-hub/', 'GET', { headers: { cookie } });
  assert.equal(res.status, 200);
  assert.match(res.headers['x-robots-tag'] || '', /noindex/i);
  for (const id of [
    'form-teacher-editor',
    'form-letter-editor',
    'form-broadcast',
    'feedbacks-inbox',
    'form-calendar-editor',
    'form-trial-fee',
    'tuition-editor-list'
  ]) {
    assert.match(res.body, new RegExp(`id="${id}"`), `Missing #${id} in /admin-hub/`);
  }
});
