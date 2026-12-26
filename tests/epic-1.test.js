'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Readable, Writable } = require('node:stream');

const {
  handleRequest,
  ensureLocalStore,
  writeLocalStore,
  publicCache
} = require('../scripts/dev-server.js');
const { runValidation } = require('../scripts/validate-blueprints.js');
const { hydratePageHtml, stripUnsafeMarkup } = require('../src/domain/hydrator.js');

const ROOT_DIR = path.join(__dirname, '..');
const SITE_ROOT = path.join(ROOT_DIR, 'src', 'site');

function mockRequest(reqPath, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = new Readable({
      read() {
        this.push(null);
      }
    });
    req.url = reqPath;
    req.method = method;
    req.headers = {};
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

    const start = performance.now();
    Promise.resolve(handleRequest(req, res))
      .then(() => {
        resHeaders['x-elapsed-ms'] = performance.now() - start;
      })
      .catch(reject);
  });
}

test('Design tokens match DESIGN.md Warm Literary Organicism contract', () => {
  const tokens = fs.readFileSync(path.join(SITE_ROOT, 'styles', 'tokens.css'), 'utf8');
  for (const required of [
    '#F4EFE4',
    '#FAF7F0',
    '#EAE1D0',
    '#D5CFC1',
    '#405747',
    '#2C3D31',
    '#233026',
    '#849477',
    '#E7E6DB',
    '#C89B58',
    '#ECE2CE',
    '#B76F58',
    '#EBDDD1',
    '#A7C0BE',
    '#E3E5DB',
    '#BD9490',
    '#E9DFD6',
    '--text-base: 1.125rem',
    '--text-sm: 0.9375rem',
    '--text-xs: 0.8125rem',
    '--text-script: 1.375rem',
    '--shadow-soft:',
    '--touch-target-min: 48px'
  ]) {
    assert.ok(tokens.includes(required), `tokens.css missing expected token: ${required}`);
  }
});

test('Migration 002 defines required tables and bilingual CHECK constraints', () => {
  const sql = fs.readFileSync(
    path.join(ROOT_DIR, 'src', 'db', 'migrations', '002_five_chapter_and_admin_hub_spine.sql'),
    'utf8'
  );
  for (const table of [
    'school_grades',
    'teacher_grade_assignments',
    'school_calendar_events',
    'tuition_schedules',
    'families',
    'family_children',
    'teacher_observations',
    'hub_users',
    'action_tokens',
    'visit_feedbacks',
    'aspirational_letters',
    'letter_deliveries',
    'admissions_events'
  ]) {
    assert.match(
      sql,
      new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+${table}\\b`, 'i'),
      `Migration 002 missing table ${table}`
    );
  }
  const localeChecks = sql.match(/translations_jsonb\s*\?\s*'en'\s*AND\s*translations_jsonb\s*\?\s*'es'/gi) || [];
  assert.ok(localeChecks.length >= 4, `Expected >= 4 bilingual CHECK constraints, found ${localeChecks.length}`);
});

test('SnapshotCache serves Cover & Chapters in < 50ms with lang + hreflang parity and slash 301s', async () => {
  publicCache.invalidate();
  publicCache.warmAll();
  const routes = [
    ['/', 'en'],
    ['/es/', 'es'],
    ['/waldorf-education/', 'en'],
    ['/es/waldorf-education/', 'es'],
    ['/programs/', 'en'],
    ['/es/programs/', 'es'],
    ['/our-teachers/', 'en'],
    ['/es/our-teachers/', 'es'],
    ['/rise-community/', 'en'],
    ['/es/rise-community/', 'es'],
    ['/admissions-tuition/', 'en'],
    ['/es/admissions-tuition/', 'es'],
    ['/faq/', 'en'],
    ['/es/faq/', 'es']
  ];

  for (const [route, locale] of routes) {
    const res = await mockRequest(route);
    assert.equal(res.status, 200, `${route} should return 200`);
    assert.equal(res.headers['x-rws-cache'], 'HIT', `${route} should emit X-RWS-Cache: HIT`);
    assert.equal(res.headers['x-rws-locale'], locale, `${route} should emit locale ${locale}`);
    assert.equal(res.headers['x-rws-parity'], 'ok', `${route} should pass lang/hreflang parity`);
    assert.ok(res.headers['x-elapsed-ms'] < 50, `${route} took ${res.headers['x-elapsed-ms']}ms (>50ms)`);
  }

  // Slash normalization preserving query string
  const slashEs = await mockRequest('/es?hub_locked=1');
  assert.equal(slashEs.status, 301);
  assert.equal(slashEs.headers.location, '/es/?hub_locked=1');

  const slashFaq = await mockRequest('/faq?section=lots');
  assert.equal(slashFaq.status, 301);
  assert.equal(slashFaq.headers.location, '/faq/?section=lots');

  // Localized 404
  const notFoundEs = await mockRequest('/es/nonexistent-page-xyz/');
  assert.equal(notFoundEs.status, 404);
  assert.match(notFoundEs.body, /<html[^>]+lang=["']es["']/i);
});

test('Cover (/ and /es/) honors zero-button hero, 15 lots, no FAQs, Admin Hub lock banner, and zero v2 hub refs', async () => {
  for (const route of ['/', '/es/']) {
    const res = await mockRequest(route);
    const heroMatch = res.body.match(/<section\b[^>]*class=["'][^"']*\brws-scenic-hero\b[^"']*["'][^>]*>([\s\S]*?)<\/section>/i);
    assert.ok(heroMatch, `${route} missing .rws-scenic-hero`);
    assert.equal(/<a\b|<button\b/i.test(heroMatch[1]), false, `${route} hero must have 0 links/buttons`);
    assert.match(res.body, /15\s+(?:residential\s+lots|lotes\s+residenciales)/i);
    assert.match(res.body, /Admin Hub/i);
    assert.equal(/Parents Hub|Teachers Hub|parents-hub|teachers-hub/i.test(res.body), false, `${route} must not reference v2 hubs`);
    assert.equal(/rws-faq-accordion|"FAQPage"/i.test(res.body), false, `${route} must not embed FAQs`);
  }
});

test('Chapter 3 hydrator strips unsafe markup, reflects teacher deactivation, and invalidates SnapshotCache', async () => {
  const dirty = '<script>alert(1)</script><b style="color:red" onclick="x()">Safe</b>';
  assert.equal(stripUnsafeMarkup(dirty), '<b>Safe</b>');

  const original = JSON.stringify(ensureLocalStore(), null, 2);
  try {
    const store = ensureLocalStore();
    assert.ok(store.teacher_profiles.length >= 6);
    store.teacher_profiles[0].is_active = false;
    const deactivatedName = store.teacher_profiles[0].full_name || store.teacher_profiles[0].name;
    writeLocalStore(store);

    publicCache.invalidate('our-teachers');
    const resEn = await mockRequest('/our-teachers/');
    assert.equal(resEn.status, 200);
    assert.equal(resEn.body.includes(deactivatedName), false, 'Deactivated teacher must not appear on /our-teachers/');
    assert.match(resEn.body, /Training/);
    assert.match(resEn.body, /Origin/);
    assert.match(resEn.body, /Inspiration/);

    const resEs = await mockRequest('/es/our-teachers/');
    assert.equal(resEs.status, 200);
    assert.match(resEs.body, /Formación/);
    assert.match(resEs.body, /Origen/);
    assert.match(resEs.body, /Inspiración/);
  } finally {
    writeLocalStore(JSON.parse(original));
    publicCache.invalidate('our-teachers');
  }
});

test('Chapter 4 public calendar strictly excludes internal_only events and includes non-color legend', async () => {
  const resEn = await mockRequest('/rise-community/');
  assert.equal(resEn.status, 200);
  assert.match(resEn.body, /Enchanted Forest/);
  assert.match(resEn.body, /Maypole Dance/);
  assert.match(resEn.body, /Advent Spiral/);
  assert.match(resEn.body, /15 residential lots/i);
  assert.equal(resEn.body.includes('INTERNAL — Grades 3–6 River Study Field Trip'), false, 'internal_only event leaked onto /rise-community/');

  const resEs = await mockRequest('/es/rise-community/');
  assert.equal(resEs.status, 200);
  assert.match(resEs.body, /Bosque Encantado/);
  assert.match(resEs.body, /Danza del Palo de Mayo/);
  assert.equal(resEs.body.includes('INTERNO — Excursión de Estudio del Río'), false, 'internal_only event leaked onto /es/rise-community/');
});

test('Chapter 5 hydrates responsive tuition table and Trial fee banner without hardcoded FAQs', async () => {
  const resEn = await mockRequest('/admissions-tuition/');
  assert.equal(resEn.status, 200);
  assert.match(resEn.body, /rws-tuition-card-table/);
  assert.match(resEn.body, /data-label="Annual Tuition"/);
  assert.match(resEn.body, /\$3,800 USD/);
  assert.match(resEn.body, /\$4,400 USD/);
  assert.match(resEn.body, /\$150 USD/);
  assert.match(resEn.body, /calendly\.com\/director-crwaldorf\/45min/);
  assert.match(resEn.body, /\/application\//);

  const rawTemplate = fs.readFileSync(path.join(SITE_ROOT, 'admissions-tuition', 'index.html'), 'utf8');
  const hydrated = hydratePageHtml(rawTemplate, {
    pageKey: 'admissions-tuition',
    locale: 'en',
    store: {
      ...ensureLocalStore(),
      trial_fee_summary: {
        amount: 175,
        formatted: '$175 USD',
        translations_jsonb: {
          en: { title: 'Two-Day Trial Fee', description: 'Updated live test fee.' },
          es: { title: 'Costo de Trial', description: 'Tarifa actualizada.' }
        }
      }
    }
  });
  assert.match(hydrated, /\$175 USD/);
  assert.match(hydrated, /Updated live test fee\./);
});

test('Standalone /faq/ and /es/faq/ emit valid FAQPage JSON-LD with >= 16 questions', async () => {
  for (const route of ['/faq/', '/es/faq/']) {
    const res = await mockRequest(route);
    assert.equal(res.status, 200);
    const ldMatch = res.body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
    assert.ok(ldMatch, `${route} missing JSON-LD`);
    const parsed = JSON.parse(ldMatch[1]);
    assert.equal(parsed['@type'], 'FAQPage');
    assert.ok(Array.isArray(parsed.mainEntity) && parsed.mainEntity.length >= 16, `${route} expected >= 16 FAQs`);
  }
});

test('Blueprint validator passes all routes, locale tags, placeholders, and Digital Book invariants', () => {
  const result = runValidation({ quiet: true });
  assert.equal(result.ok, true, `Validation failed:\n${result.errors.join('\n')}`);
});
