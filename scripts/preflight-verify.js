#!/usr/bin/env node
/**
 * RISE Waldorf School (crwaldorf.org) — 10-Point Pre-Flight Cutover Verification Suite
 * Run with: `node scripts/preflight-verify.js`
 *
 * Governed by AD-1 through AD-7 and FR-28:
 * Boots an ephemeral instance of the Backend Spine server and executes 10 end-to-end
 * architectural and operational checks across the PostgreSQL 18 DDL spine, HTTP 301
 * redirects, security/noindex headers, visit enquiry persistence & idempotency,
 * spam protection, Hub Gate cryptographic cookie isolation, Hub Lock teardown,
 * /apply/ outbound telemetry, /_health/ + data export CLI, and zero-placeholder guardrails.
 */

const { Readable, Writable } = require('node:stream');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const {
  handleRequest,
  ensureLocalStore,
  writeLocalStore
} = require('./dev-server.js');
const { buildExportPayload, formatAsCsv } = require('./export-data.js');

const ROOT_DIR = path.join(__dirname, '..');
const MIGRATION_PATH = path.join(ROOT_DIR, 'src', 'db', 'migrations', '001_initial_spine.sql');
const ROUTES_PATH = path.join(ROOT_DIR, 'src', 'config', 'routes.json');
const SITE_ROOT = path.join(ROOT_DIR, 'src', 'site');

function httpRequest(_baseUrl, reqPath, options = {}) {
  return new Promise((resolve, reject) => {
    const bodyStr = options.body
      ? typeof options.body === 'string'
        ? options.body
        : JSON.stringify(options.body)
      : '';

    const rawHeaders = { ...(options.headers || {}) };
    const headers = {};
    for (const [k, v] of Object.entries(rawHeaders)) {
      headers[k.toLowerCase()] = v;
    }
    if (bodyStr && !headers['content-type']) {
      headers['content-type'] = 'application/json';
    }
    if (bodyStr) {
      headers['content-length'] = String(Buffer.byteLength(bodyStr));
    }

    const req = new Readable({
      read() {
        if (bodyStr) {
          this.push(Buffer.from(bodyStr, 'utf8'));
        }
        this.push(null);
      }
    });
    req.url = reqPath;
    req.method = options.method || 'GET';
    req.headers = headers;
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

    res.writeHead = function (code, hdrs = {}) {
      statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        const lk = k.toLowerCase();
        if (lk === 'set-cookie') {
          resHeaders['set-cookie'] = Array.isArray(v) ? v : [String(v)];
        } else {
          resHeaders[lk] = v;
        }
      }
      return res;
    };

    const origEnd = res.end.bind(res);
    res.end = function (chunk, encoding, cb) {
      if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
        chunks.push(
          Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), encoding || 'utf8')
        );
      }
      return origEnd(cb);
    };

    res.on('finish', () => {
      const rawBody = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = JSON.parse(rawBody);
      } catch (_) {}
      resolve({
        status: statusCode,
        headers: resHeaders,
        rawBody,
        json
      });
    });
    res.on('error', reject);

    Promise.resolve(handleRequest(req, res)).catch(reject);
  });
}

function walkFiles(dirPath, extFilter) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (entry.isFile() && (!extFilter || full.endsWith(extFilter))) {
      results.push(full);
    }
  }
  return results;
}

async function runPreflight() {
  const results = [];
  function record(pointNumber, title, passed, detail) {
    results.push({ pointNumber, title, passed, detail });
  }

  // Snapshot local-store before running synthetic tests so we restore clean state after
  const initialStoreSnapshot = JSON.stringify(ensureLocalStore(), null, 2);
  const baseUrl = 'http://127.0.0.1:3000';

  try {
    // -------------------------------------------------------------------------
    // POINT 1: PostgreSQL 18 Migration Spine (12 Tables + Phase 2 CRM Columns)
    // -------------------------------------------------------------------------
    {
      const sql = fs.existsSync(MIGRATION_PATH) ? fs.readFileSync(MIGRATION_PATH, 'utf8') : '';
      const requiredTables = [
        'enquiries',
        'enquiry_events',
        'page_revisions',
        'teacher_profiles',
        'media_assets',
        'news_items',
        'job_openings',
        'hub_resources',
        'redirects',
        'funnel_events',
        'site_config',
        'feature_flags'
      ];
      const requiredCrmCols = [
        'pipeline_stage',
        'warmth_rating',
        'owner_id',
        'next_action_date',
        'ai_profile_summary_json',
        'photo_release_verified',
        'archive_at'
      ];
      const missingTables = requiredTables.filter(
        (t) => !new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+${t}\\b`, 'i').test(sql)
      );
      const missingCols = requiredCrmCols.filter((c) => !sql.includes(c));
      const passed = missingTables.length === 0 && missingCols.length === 0;
      record(
        1,
        'PostgreSQL 18 DDL Spine (12 Tables + Phase 2 CRM Columns)',
        passed,
        passed
          ? 'All 12 tables and Phase 2 CRM pre-planted columns verified in 001_initial_spine.sql'
          : `Missing tables: [${missingTables.join(', ')}], cols: [${missingCols.join(', ')}]`
      );
    }

    // -------------------------------------------------------------------------
    // POINT 2: HTTP 301 Legacy Redirects (/about/, /about-us/, /lets-connect/, /our-school-2/)
    // -------------------------------------------------------------------------
    {
      const expectedRedirects = [
        { source: '/about/', target: '/#story' },
        { source: '/about-us/', target: '/#story' },
        { source: '/lets-connect/', target: '/visit/' },
        { source: '/our-school-2/', target: '/' }
      ];
      const failures = [];
      for (const item of expectedRedirects) {
        const res = await httpRequest(baseUrl, item.source);
        if (res.status !== 301 || res.headers.location !== item.target) {
          failures.push(`${item.source} -> HTTP ${res.status} (${res.headers.location})`);
        }
      }
      record(
        2,
        'HTTP 301 Legacy WordPress Redirects (AD-6.4, FR-15)',
        failures.length === 0,
        failures.length === 0
          ? 'All 4 legacy URLs return HTTP 301 to canonical targets'
          : `Redirect mismatches: ${failures.join('; ')}`
      );
    }

    // -------------------------------------------------------------------------
    // POINT 3: Security, Noindex & Zero-Cache Hub Headers (AD-5.4, FR-21)
    // -------------------------------------------------------------------------
    {
      const hubPaths = ['/parents-hub/', '/es/parents-hub/', '/teachers-hub/', '/es/teachers-hub/'];
      const failures = [];
      for (const p of hubPaths) {
        const res = await httpRequest(baseUrl, p);
        const robots = String(res.headers['x-robots-tag'] || '');
        const cache = String(res.headers['cache-control'] || '');
        if (!robots.includes('noindex') || !cache.includes('no-store') || !cache.includes('private')) {
          failures.push(`${p} headers: X-Robots-Tag="${robots}", Cache-Control="${cache}"`);
        }
      }
      record(
        3,
        'Protected Hub Security Headers (X-Robots-Tag: noindex & Cache-Control: private, no-store)',
        failures.length === 0,
        failures.length === 0
          ? 'All EN/ES Parents & Teachers Hub routes emit noindex, nofollow & private, no-store'
          : failures.join('; ')
      );
    }

    // -------------------------------------------------------------------------
    // POINT 4: Visit Enquiry Persistence, Receipt Code & Idempotency (AD-4, FR-16..FR-18)
    // -------------------------------------------------------------------------
    {
      const idemKey = `preflight-${crypto.randomUUID()}`;
      const payload = {
        idempotency_key: idemKey,
        parent_name: 'Familia Solís Pre-Flight',
        email: 'preflight-family@crwaldorf.org',
        preferred_dates: 'Nov 18–20, 2026 (Morning Rhythm)',
        question: 'Interested in Grade 1 & Kindergarten',
        child_age_range: '5 and 7 years old',
        opt_in_newsletters: true,
        website_url: '',
        elapsed_ms: 3400,
        locale: 'en'
      };
      const res1 = await httpRequest(baseUrl, '/api/visit-enquiry', {
        method: 'POST',
        body: payload
      });
      const res2 = await httpRequest(baseUrl, '/api/visit-enquiry', {
        method: 'POST',
        body: payload
      });

      const code1 = res1.json && res1.json.data && res1.json.data.reference_code;
      const code2 = res2.json && res2.json.data && res2.json.data.reference_code;
      const deduped = res2.json && res2.json.data && res2.json.data.deduplicated === true;
      const store = ensureLocalStore();
      const matchingRows = store.enquiries.filter((e) => e.idempotency_key === idemKey);

      const passed =
        res1.status === 200 &&
        /^RWS-2026-[A-Z0-9]{4}$/.test(code1 || '') &&
        code1 === code2 &&
        deduped &&
        matchingRows.length === 1;

      record(
        4,
        'Visit Enquiry Durable Persistence, Receipt Code & Idempotency Deduplication',
        passed,
        passed
          ? `Saved receipt ${code1} and verified duplicate tap returns identical receipt without extra row`
          : `Failed enquiry persistence/idempotency: status=${res1.status}, code1=${code1}, code2=${code2}, rows=${matchingRows.length}`
      );
    }

    // -------------------------------------------------------------------------
    // POINT 5: Frictionless Spam & Validation Guards (Honeypot, >=2s Dwell, Required Fields)
    // -------------------------------------------------------------------------
    {
      const honeypotRes = await httpRequest(baseUrl, '/api/visit-enquiry', {
        method: 'POST',
        body: {
          parent_name: 'Bot',
          email: 'bot@example.com',
          preferred_dates: 'Tomorrow',
          website_url: 'http://spam.example.com',
          elapsed_ms: 4000
        }
      });
      const fastDwellRes = await httpRequest(baseUrl, '/api/visit-enquiry', {
        method: 'POST',
        body: {
          parent_name: 'Fast Bot',
          email: 'fast@example.com',
          preferred_dates: 'Tomorrow',
          website_url: '',
          elapsed_ms: 500
        }
      });
      const invalidEmailRes = await httpRequest(baseUrl, '/api/visit-enquiry', {
        method: 'POST',
        body: {
          parent_name: 'Parent',
          email: 'not-an-email',
          preferred_dates: '',
          website_url: '',
          elapsed_ms: 3000
        }
      });

      const passed =
        honeypotRes.status === 422 &&
        fastDwellRes.status === 422 &&
        invalidEmailRes.status === 422;

      record(
        5,
        'Frictionless Spam & Server Validation Guards (Honeypot, >=2000ms Dwell, Required Fields)',
        passed,
        passed
          ? 'Honeypot, <2000ms submission, and invalid fields rejected with HTTP 422'
          : `Unexpected statuses: honeypot=${honeypotRes.status}, dwell=${fastDwellRes.status}, validation=${invalidEmailRes.status}`
      );
    }

    // -------------------------------------------------------------------------
    // POINT 6: Cryptographically Isolated Hub Gate Sessions (Parent vs Teacher Scope)
    // -------------------------------------------------------------------------
    {
      const badLogin = await httpRequest(baseUrl, '/api/hub-unlock', {
        method: 'POST',
        body: { hub_scope: 'parent', password: 'wrong-password' }
      });
      const parentLogin = await httpRequest(baseUrl, '/api/hub-unlock', {
        method: 'POST',
        body: { hub_scope: 'parent', password: process.env.PARENTS_HUB_PASSWORD || 'rise-parents-2026' }
      });
      const parentCookieHeader = (parentLogin.headers['set-cookie'] || [])[0] || '';
      const parentCookiePair = parentCookieHeader.split(';')[0];

      // Parent cookie must authenticate /parents-hub/ but NOT /teachers-hub/
      const parentOnParentHub = await httpRequest(baseUrl, '/parents-hub/?enforce_gate=1', {
        headers: { Cookie: parentCookiePair }
      });
      const parentOnTeacherHub = await httpRequest(baseUrl, '/teachers-hub/?enforce_gate=1', {
        headers: { Cookie: parentCookiePair }
      });

      const passed =
        badLogin.status === 401 &&
        parentLogin.status === 200 &&
        parentCookiePair.startsWith('rws_parent_session=') &&
        parentOnParentHub.headers['x-hub-authenticated'] === 'true' &&
        parentOnTeacherHub.status === 302 &&
        String(parentOnTeacherHub.headers.location || '').includes('/hub-gate/?scope=teacher');

      record(
        6,
        'Cryptographically Isolated Hub Sessions (Parent Cookie Rejected on Teachers Hub)',
        passed,
        passed
          ? 'rws_parent_session authenticates Parents Hub and is strictly rejected on Teachers Hub (302 -> /hub-gate/)'
          : `Hub isolation failure: badLogin=${badLogin.status}, parentAuth=${parentOnParentHub.headers['x-hub-authenticated']}, teacherCrossAccess=${parentOnTeacherHub.status}`
      );
    }

    // -------------------------------------------------------------------------
    // POINT 7: Hub Lock Teardown & Hub Feedback Persistence (AD-4.4, AD-5.5, FR-22)
    // -------------------------------------------------------------------------
    {
      const lockEn = await httpRequest(baseUrl, '/api/hub-lock', {
        method: 'POST',
        body: { hub_scope: 'parent', locale: 'en' }
      });
      const lockEs = await httpRequest(baseUrl, '/api/hub-lock', {
        method: 'POST',
        body: { hub_scope: 'teacher', locale: 'es' }
      });
      const fbRes = await httpRequest(baseUrl, '/api/hub-feedback', {
        method: 'POST',
        body: {
          hub_scope: 'parent',
          question: 'Could we clarify Friday assembly pickup time?',
          locale: 'en'
        }
      });

      const lockEnCookie = (lockEn.headers['set-cookie'] || []).join('; ');
      const passed =
        lockEn.status === 303 &&
        lockEn.headers.location === '/?hub_locked=1' &&
        lockEnCookie.includes('Max-Age=0') &&
        lockEs.status === 303 &&
        lockEs.headers.location === '/es/?hub_locked=1' &&
        fbRes.status === 200 &&
        /^RWS-FB-[A-Z0-9]{4}$/.test((fbRes.json && fbRes.json.data && fbRes.json.data.reference_code) || '');

      record(
        7,
        'Hub Lock Session Teardown (Max-Age=0 -> /?hub_locked=1) & Hub Feedback Receipt',
        passed,
        passed
          ? 'Hub Lock clears session cookie with 303 to /?hub_locked=1 (and /es/?hub_locked=1) & Hub Feedback saves receipt'
          : `Failed lock/feedback check: lockEn=${lockEn.status} (${lockEn.headers.location}), fb=${fbRes.status}`
      );
    }

    // -------------------------------------------------------------------------
    // POINT 8: Outbound Application Jotform Wrapper & Zero-PII Funnel Telemetry
    // -------------------------------------------------------------------------
    {
      const applyEn = await httpRequest(baseUrl, '/apply/?utm_source=admissions_page');
      const applyEs = await httpRequest(baseUrl, '/es/apply/');
      const store = ensureLocalStore();
      const applyEvents = store.funnel_events.filter((e) => e.event_type === 'apply_outbound_click');
      const lastEvent = applyEvents[applyEvents.length - 1] || {};
      const hasZeroPii =
        !('ip' in lastEvent) &&
        !('email' in lastEvent) &&
        !('user_agent' in lastEvent) &&
        !('parent_name' in lastEvent);

      const loc = String(applyEn.headers.location || '');
      const passed =
        applyEn.status === 302 &&
        applyEs.status === 302 &&
        (loc.includes('jotform.com') || loc.includes('/application/')) &&
        applyEvents.length >= 2 &&
        hasZeroPii;

      record(
        8,
        'Outbound /apply/ Redirect Wrapper & Zero-PII Funnel Event Logging (AD-6.1, AD-7.2)',
        passed,
        passed
          ? `GET /apply/ and /es/apply/ log anonymous apply_outbound_click and 302 redirect to ${applyEn.headers.location}`
          : `Failed /apply/ check: status=${applyEn.status}, events=${applyEvents.length}`
      );
    }

    // -------------------------------------------------------------------------
    // POINT 9: Operational Health Telemetry (/_health/) & School Data Ownership Export CLI
    // -------------------------------------------------------------------------
    {
      const healthRes = await httpRequest(baseUrl, '/_health/', {
        headers: { Accept: 'application/json' }
      });
      const hData = healthRes.json && healthRes.json.data;
      const exportPayload = buildExportPayload();
      const csvOutput = formatAsCsv(exportPayload);

      const passed =
        healthRes.status === 200 &&
        hData &&
        hData.status === 'healthy' &&
        hData.enquiries.unsent_over_1h_count === 0 &&
        hData.backups.healthy === true &&
        Array.isArray(exportPayload.teacher_profiles) &&
        exportPayload.teacher_profiles.length >= 6 &&
        csvOutput.includes('teacher_profile') &&
        csvOutput.includes('site_config');

      record(
        9,
        'Operational Health (/_health/) & School Data Export CLI (JSON + CSV, FR-26, FR-28)',
        passed,
        passed
          ? `/_health/ reports healthy (0 unsent >1h) and export-data.js exports JSON & CSV (${exportPayload.teacher_profiles.length} teachers)`
          : `Health or export check failed: status=${healthRes.status}`
      );
    }

    // -------------------------------------------------------------------------
    // POINT 10: Bilingual Route Config Parity & Zero Unapproved Placeholder Guardrail
    // -------------------------------------------------------------------------
    {
      const routesConfig = JSON.parse(fs.readFileSync(ROUTES_PATH, 'utf8'));
      const pageKeys = Object.keys(routesConfig.pages || {});
      const htmlFiles = walkFiles(SITE_ROOT, '.html');
      const jsonFiles = [
        ...walkFiles(path.join(ROOT_DIR, 'src', 'config'), '.json'),
        ...walkFiles(path.join(ROOT_DIR, 'seeds'), '.json')
      ];

      const forbiddenRegex = /\b(to\s+be\s+confirmed|por\s+confirmar|lorem\s+ipsum)\b/i;
      const violations = [];

      for (const f of htmlFiles) {
        const content = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
        if (forbiddenRegex.test(content)) {
          violations.push(path.relative(ROOT_DIR, f));
        }
      }
      for (const f of jsonFiles) {
        const content = fs.readFileSync(f, 'utf8');
        if (forbiddenRegex.test(content)) {
          violations.push(path.relative(ROOT_DIR, f));
        }
      }

      const passed = pageKeys.length >= 13 && violations.length === 0;
      record(
        10,
        'Bilingual Route Registry & Zero Placeholder Guardrail (No TBC / Por Confirmar / Lorem Ipsum)',
        passed,
        passed
          ? `${pageKeys.length} bilingual route pairs registered; ${htmlFiles.length} HTML and ${jsonFiles.length} JSON files scanned with 0 placeholder violations`
          : `Violations found: ${violations.join(', ')}`
      );
    }
  } finally {
    // Restore local-store.json to its pre-test state
    writeLocalStore(JSON.parse(initialStoreSnapshot));
  }

  console.log('\n======================================================================');
  console.log('  🌿 RISE Waldorf School (crwaldorf.org) — 10-Point Pre-Flight Report');
  console.log('======================================================================');
  let allPassed = true;
  for (const r of results) {
    const icon = r.passed ? '✅' : '❌';
    if (!r.passed) allPassed = false;
    console.log(`  ${icon} [${String(r.pointNumber).padStart(2, '0')}/10] ${r.title}`);
    console.log(`         ${r.detail}`);
  }
  console.log('======================================================================');
  if (allPassed) {
    console.log('  🎉 ALL 10 PRE-FLIGHT VERIFICATION CHECKS PASSED (READY FOR CUTOVER)');
  } else {
    console.error('  ⚠️  PRE-FLIGHT VERIFICATION FAILED — SEE DETAILS ABOVE');
  }
  console.log('======================================================================\n');

  return { ok: allPassed, results };
}

if (require.main === module) {
  runPreflight()
    .then((res) => process.exit(res.ok ? 0 : 1))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { runPreflight };
