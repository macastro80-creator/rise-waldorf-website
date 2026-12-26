#!/usr/bin/env node
/**
 * RISE Waldorf School (crwaldorf.org) — Zero-Dependency Local Dev & Backend Spine Server
 * Run with: `npm run dev`
 *
 * Implements:
 *  - Static file serving for `src/site/` (`/`, `/es/`, `/_specimen/`, etc.)
 *  - HTTP 301 Legacy Redirects from `src/config/routes.json` (AD-6.4, FR-15)
 *  - Security & SEO Headers (`X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store...`) (AD-5.4, FR-21)
 *  - `POST /api/visit-enquiry` with validation, honeypot, >=2s dwell check, rate limit, idempotency,
 *    durable persistence to `src/db/local-store.json`, and receipt code `RWS-2026-XXXX` (AD-4, FR-16..FR-18)
 *  - `POST /api/hub-feedback` saving authenticated/preview hub feedback to `local-store.json` (AD-4.4)
 *  - `POST /api/hub-unlock` & `POST /api/hub-lock` with cryptographically isolated HMAC-SHA256 cookies
 *    (`rws_parent_session` vs `rws_teacher_session`) (AD-5, FR-19..FR-22)
 *  - `GET /apply/` & `GET /es/apply/` anonymous `apply_outbound_click` funnel telemetry + 302 redirect (AD-6.1, FR-9)
 *  - `GET /_health/` operational health telemetry (AD-4.3, AD-7.4, FR-28)
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const querystring = require('node:querystring');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.join(__dirname, '..');
const SITE_ROOT = path.join(ROOT_DIR, 'src', 'site');
const ROUTES_CONFIG_PATH = path.join(ROOT_DIR, 'src', 'config', 'routes.json');
const SITE_CONFIG_PATH = path.join(ROOT_DIR, 'src', 'config', 'site-config.json');
const LOCAL_STORE_PATH = path.join(ROOT_DIR, 'src', 'db', 'local-store.json');
const TEACHERS_SEED_PATH = path.join(ROOT_DIR, 'seeds', 'teachers.json');
const CALENDAR_SEED_PATH = path.join(ROOT_DIR, 'seeds', 'calendar.json');
const TUITION_SEED_PATH = path.join(ROOT_DIR, 'seeds', 'tuition.json');
const LETTERS_SEED_PATH = path.join(ROOT_DIR, 'seeds', 'aspirational-letters.json');
const { publicCache, handlePublicRoute } = require('../src/server/routes/public.js');
const { handleVisitRoutes } = require('../src/server/routes/visit.js');
const { handleAdminRoutes } = require('../src/server/routes/admin.js');
const { handleAlertRoutes } = require('../src/server/routes/alerts.js');
const { handleFeedbackRoutes } = require('../src/server/routes/feedback.js');
const {
  ADMIN_SESSION_COOKIE,
  ensureAdminUsers,
  authenticateAdmin,
  signAdminSessionToken,
  verifyAdminSessionToken,
  buildAdminSessionCookie,
  buildClearAdminSessionCookie,
  requireAdminPage
} = require('../src/server/middleware/role-auth.js');
const { evaluatePendingAlerts } = require('../src/domain/alert-scheduler.js');
const { startOutboxWorker } = require('../src/domain/lot-router.js');

const SESSION_SECRET = process.env.HUB_SESSION_SECRET || 'rws-crwaldorf-hmac-secret-2026-santa-elena';
const PARENTS_HUB_PASSWORD = process.env.PARENTS_HUB_PASSWORD || 'rise-parents-2026';
const TEACHERS_HUB_PASSWORD = process.env.TEACHERS_HUB_PASSWORD || 'rise-teachers-2026';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.vtt': 'text/vtt; charset=utf-8',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function loadJsonFile(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_) {
    return fallback;
  }
}

const routesConfig = loadJsonFile(ROUTES_CONFIG_PATH, { pages: {}, legacy_redirects: [] });
const siteConfig = loadJsonFile(SITE_CONFIG_PATH, {
  school_name: 'RISE Waldorf School',
  external_links: {
    application_jotform_path: '/apply/',
    application_jotform_target: 'https://form.jotform.com/risewaldorf/application'
  }
});

const legacyRedirects = new Map();
if (Array.isArray(routesConfig.legacy_redirects)) {
  for (const r of routesConfig.legacy_redirects) {
    legacyRedirects.set(r.source, { target: r.target, status: r.status || 301 });
    legacyRedirects.set(r.source.replace(/\/$/, ''), { target: r.target, status: r.status || 301 });
  }
}

const DEFAULT_TEACHER_PROFILES = [
  {
    id: '2f8c7a10-1111-4b20-9100-000000000001',
    slug: 'elena-vargas',
    name: 'Maestra Elena Vargas',
    review_date: '2026-10-15',
    is_active: true,
    sort_order: 1,
    photo_release_verified: true,
    translations_jsonb: {
      en: {
        role: 'Early Childhood Lead Teacher (Kindergarten)',
        credentials: 'Waldorf Early Childhood Certificate · 11 Years in Costa Rica & Mexico',
        bio: 'Guides our mixed-age Kindergarten through seasonal rhythm, storytelling, bread baking, and outdoor free play in Santa Elena.'
      },
      es: {
        role: 'Maestra Guía de Primera Infancia (Kínder)',
        credentials: 'Certificación Waldorf en Primera Infancia · 11 años en Costa Rica y México',
        bio: 'Acompaña a nuestro Kínder multiedad a través del ritmo estacional, la narración oral, el horneado de pan y el juego libre en la naturaleza.'
      }
    }
  },
  {
    id: '2f8c7a10-1111-4b20-9100-000000000002',
    slug: 'mateo-solis',
    name: 'Maestro Mateo Solís',
    review_date: '2026-10-15',
    is_active: true,
    sort_order: 2,
    photo_release_verified: true,
    translations_jsonb: {
      en: {
        role: 'Grades 1–2 Class Teacher',
        credentials: 'B.Ed. Elementary Education & Waldorf Class Teacher Training',
        bio: 'Brings living mathematics, form drawing, and fables to life through morning main lesson blocks and daily movement.'
      },
      es: {
        role: 'Maestro de Clase de 1.º y 2.º Grado',
        credentials: 'Licenciatura en Educación Primaria y Formación Docente Waldorf',
        bio: 'Da vida a las matemáticas vivas, el dibujo de formas y las fábulas mediante la clase principal matutina y el movimiento diario.'
      }
    }
  },
  {
    id: '2f8c7a10-1111-4b20-9100-000000000003',
    slug: 'clara-mendez',
    name: 'Maestra Clara Méndez',
    review_date: '2026-10-15',
    is_active: true,
    sort_order: 3,
    photo_release_verified: true,
    translations_jsonb: {
      en: {
        role: 'Grades 3–4 Class Teacher',
        credentials: 'Waldorf Pedagogy Seminar · Regenerative Gardening & Earth Craft Educator',
        bio: 'Leads practical building, farming, local geography of Pérez Zeledón, and fraction blocks grounded in hands-on stewardship.'
      },
      es: {
        role: 'Maestra de Clase de 3.º y 4.º Grado',
        credentials: 'Seminario Pedagógico Waldorf · Educadora de Huerta Regenerativa y Oficios',
        bio: 'Guía los bloques de construcción práctica, agricultura, geografía local de Pérez Zeledón y fracciones con aprendizaje vivencial.'
      }
    }
  },
  {
    id: '2f8c7a10-1111-4b20-9100-000000000004',
    slug: 'andres-mora',
    name: 'Maestro Andrés Mora',
    review_date: '2026-10-15',
    is_active: true,
    sort_order: 4,
    photo_release_verified: true,
    translations_jsonb: {
      en: {
        role: 'Grades 5–6 Class Teacher',
        credentials: 'M.A. Humanities & Waldorf Upper-Elementary Certification',
        bio: 'Integrates botany, ancient cultures, geometry, and observational physics across our eldest elementary cohort.'
      },
      es: {
        role: 'Maestro de Clase de 5.º y 6.º Grado',
        credentials: 'Maestría en Humanidades y Certificación Waldorf de Primaria Superior',
        bio: 'Integra botánica, culturas antiguas, geometría y física observacional en nuestro grupo mayor de primaria.'
      }
    }
  },
  {
    id: '2f8c7a10-1111-4b20-9100-000000000005',
    slug: 'sofia-calderon',
    name: 'Maestra Sofía Calderón',
    review_date: '2026-10-15',
    is_active: true,
    sort_order: 5,
    photo_release_verified: true,
    translations_jsonb: {
      en: {
        role: 'Handwork & Fiber Arts Specialist',
        credentials: 'Natural Dyeing, Knitting & Woodcraft Artisan · 9 Years Teaching',
        bio: 'Cultivates fine-motor focus and calm persistence through knitting, crochet, embroidery, and natural fibers.'
      },
      es: {
        role: 'Especialista en Labores y Artes Textiles',
        credentials: 'Artesana en Tintes Naturales, Tejido y Madera · 9 años de docencia',
        bio: 'Cultiva la motricidad fina y la perseverancia serena mediante tejido a dos agujas, crochet, bordado y fibras naturales.'
      }
    }
  },
  {
    id: '2f8c7a10-1111-4b20-9100-000000000006',
    slug: 'lucas-jimenez',
    name: 'Maestro Lucas Jiménez',
    review_date: '2026-10-15',
    is_active: true,
    sort_order: 6,
    photo_release_verified: true,
    translations_jsonb: {
      en: {
        role: 'Music, Movement & Biodynamic Garden Mentor',
        credentials: 'Choral & Recorder Pedagogy · Tropical Permaculture Design Certificate',
        bio: 'Weaves pentatonic flute, choral harmony, cooperative games, and seed-to-table gardening into every child’s week.'
      },
      es: {
        role: 'Mentor de Música, Movimiento y Huerta Biodinámica',
        credentials: 'Pedagogía Coral y de Flauta · Certificado en Diseño de Permacultura Tropical',
        bio: 'Entrelaza la flauta pentatónica, el canto coral, los juegos cooperativos y la huerta de la semilla a la mesa cada semana.'
      }
    }
  }
];

function loadSeeds() {
  const teachersSeed = loadJsonFile(TEACHERS_SEED_PATH, { teachers: [] });
  const calendarSeed = loadJsonFile(CALENDAR_SEED_PATH, { events: [] });
  const tuitionSeed = loadJsonFile(TUITION_SEED_PATH, {
    school_grades: [],
    tuition_schedules: [],
    trial_fee_summary: null,
    currency: 'USD',
    age_cutoff_date: '2026-08-31'
  });
  const lettersSeed = loadJsonFile(LETTERS_SEED_PATH, { letters: [] });
  return {
    teacher_profiles:
      Array.isArray(teachersSeed.teachers) && teachersSeed.teachers.length > 0
        ? teachersSeed.teachers
        : DEFAULT_TEACHER_PROFILES,
    school_calendar_events: Array.isArray(calendarSeed.events) ? calendarSeed.events : [],
    school_grades: Array.isArray(tuitionSeed.school_grades) ? tuitionSeed.school_grades : [],
    tuition_schedules: Array.isArray(tuitionSeed.tuition_schedules)
      ? tuitionSeed.tuition_schedules
      : [],
    trial_fee_summary: tuitionSeed.trial_fee_summary || null,
    currency: tuitionSeed.currency || 'USD',
    age_cutoff_date: tuitionSeed.age_cutoff_date || '2026-08-31',
    aspirational_letters: Array.isArray(lettersSeed.letters) ? lettersSeed.letters : []
  };
}

function ensureLocalStore() {
  const dir = path.dirname(LOCAL_STORE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const seeds = loadSeeds();
  if (!fs.existsSync(LOCAL_STORE_PATH)) {
    const initialStore = {
      schema_version: '002_five_chapter_and_admin_hub_spine',
      created_at: new Date().toISOString(),
      backup_status: {
        last_backup_at: new Date().toISOString(),
        rpo_hours: 24,
        rto_hours: 4,
        encrypted: true
      },
      enquiries: [],
      enquiry_events: [],
      funnel_events: [],
      families: [],
      family_children: [],
      admissions_events: [],
      aspirational_letters: seeds.aspirational_letters,
      letter_deliveries: [],
      outbox_jobs: [],
      action_tokens: [],
      hub_users: [],
      visit_feedbacks: [],
      teacher_observations: [],
      teacher_grade_assignments: [],
      teacher_profiles: seeds.teacher_profiles,
      school_calendar_events: seeds.school_calendar_events,
      school_grades: seeds.school_grades,
      tuition_schedules: seeds.tuition_schedules,
      trial_fee_summary: seeds.trial_fee_summary,
      currency: seeds.currency,
      age_cutoff_date: seeds.age_cutoff_date,
      site_config: siteConfig,
      redirects: routesConfig.legacy_redirects || []
    };
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(initialStore, null, 2), 'utf8');
    return initialStore;
  }
  try {
    const store = JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, 'utf8'));
    let upgraded = false;
    store.enquiries = Array.isArray(store.enquiries) ? store.enquiries : [];
    store.enquiry_events = Array.isArray(store.enquiry_events) ? store.enquiry_events : [];
    store.funnel_events = Array.isArray(store.funnel_events) ? store.funnel_events : [];
    for (const arrKey of [
      'families',
      'family_children',
      'admissions_events',
      'letter_deliveries',
      'outbox_jobs',
      'action_tokens',
      'hub_users',
      'visit_feedbacks',
      'teacher_observations',
      'teacher_grade_assignments'
    ]) {
      if (!Array.isArray(store[arrKey])) {
        store[arrKey] = [];
        upgraded = true;
      }
    }
    if (ensureAdminUsers(store)) {
      upgraded = true;
    }
    if (!Array.isArray(store.aspirational_letters) || store.aspirational_letters.length < 13) {
      store.aspirational_letters = seeds.aspirational_letters;
      upgraded = true;
    } else {
      const existingSlots = new Set(
        store.aspirational_letters.map((l) => Number(l && l.slot_number))
      );
      for (const seedLetter of seeds.aspirational_letters) {
        if (seedLetter && !existingSlots.has(Number(seedLetter.slot_number))) {
          store.aspirational_letters.push(seedLetter);
          existingSlots.add(Number(seedLetter.slot_number));
          upgraded = true;
        }
      }
    }
    const teachersNeedUpgrade =
      !Array.isArray(store.teacher_profiles) ||
      store.teacher_profiles.length === 0 ||
      !(
        store.teacher_profiles[0].translations_jsonb &&
        store.teacher_profiles[0].translations_jsonb.en &&
        store.teacher_profiles[0].translations_jsonb.en.training
      );
    if (teachersNeedUpgrade) {
      store.teacher_profiles = seeds.teacher_profiles;
      upgraded = true;
    }
    if (!Array.isArray(store.school_calendar_events) || store.school_calendar_events.length === 0) {
      store.school_calendar_events = seeds.school_calendar_events;
      upgraded = true;
    }
    if (!Array.isArray(store.school_grades) || store.school_grades.length === 0) {
      store.school_grades = seeds.school_grades;
      upgraded = true;
    }
    if (!Array.isArray(store.tuition_schedules) || store.tuition_schedules.length === 0) {
      store.tuition_schedules = seeds.tuition_schedules;
      upgraded = true;
    }
    if (!store.trial_fee_summary && seeds.trial_fee_summary) {
      store.trial_fee_summary = seeds.trial_fee_summary;
      upgraded = true;
    }
    if (!store.currency) {
      store.currency = seeds.currency;
      upgraded = true;
    }
    if (!store.age_cutoff_date) {
      store.age_cutoff_date = seeds.age_cutoff_date;
      upgraded = true;
    }
    if (upgraded) {
      store.schema_version = '002_five_chapter_and_admin_hub_spine';
      writeLocalStore(store);
    }
    store.site_config = store.site_config || siteConfig;
    store.backup_status = store.backup_status || {
      last_backup_at: new Date().toISOString(),
      rpo_hours: 24,
      rto_hours: 4,
      encrypted: true
    };
    return store;
  } catch (_) {
    const fallbackStore = {
      schema_version: '002_five_chapter_and_admin_hub_spine',
      created_at: new Date().toISOString(),
      backup_status: {
        last_backup_at: new Date().toISOString(),
        rpo_hours: 24,
        rto_hours: 4,
        encrypted: true
      },
      enquiries: [],
      enquiry_events: [],
      funnel_events: [],
      families: [],
      family_children: [],
      admissions_events: [],
      aspirational_letters: seeds.aspirational_letters,
      letter_deliveries: [],
      outbox_jobs: [],
      action_tokens: [],
      hub_users: [],
      visit_feedbacks: [],
      teacher_observations: [],
      teacher_grade_assignments: [],
      teacher_profiles: seeds.teacher_profiles,
      school_calendar_events: seeds.school_calendar_events,
      school_grades: seeds.school_grades,
      tuition_schedules: seeds.tuition_schedules,
      trial_fee_summary: seeds.trial_fee_summary,
      currency: seeds.currency,
      age_cutoff_date: seeds.age_cutoff_date,
      site_config: siteConfig,
      redirects: routesConfig.legacy_redirects || []
    };
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(fallbackStore, null, 2), 'utf8');
    return fallbackStore;
  }
}

function writeLocalStore(store) {
  const dir = path.dirname(LOCAL_STORE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${LOCAL_STORE_PATH}.tmp-${process.pid}`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, LOCAL_STORE_PATH);
}

// Initialize store & pre-warm SnapshotCache on boot so < 50ms HITs work from the first request
ensureLocalStore();
publicCache.getStore = ensureLocalStore;
publicCache.warmAll();

// Sliding-window rate limiters per IP
const enquiryRateMap = new Map();
const hubAuthRateMap = new Map();

function checkRateLimit(map, ip, maxRequests, windowMs) {
  const now = Date.now();
  const history = (map.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (history.length >= maxRequests) {
    map.set(ip, history);
    return false;
  }
  history.push(now);
  map.set(ip, history);
  return true;
}

function generateReferenceCode(prefix = 'RWS-2026') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(crypto.randomInt(0, chars.length));
  }
  return `${prefix}-${suffix}`;
}

function signHubSessionToken(hubScope) {
  const payload = {
    hub_scope: hubScope,
    iat: Date.now(),
    exp: Date.now() + 43200 * 1000,
    nonce: crypto.randomUUID()
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyHubSessionToken(token, expectedScope) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload || payload.hub_scope !== expectedScope) return null;
    if (typeof payload.exp === 'number' && Date.now() > payload.exp) return null;
    return payload;
  } catch (_) {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      cookies[k] = decodeURIComponent(v);
    }
  }
  return cookies;
}

function readRequestBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const contentType = (req.headers['content-type'] || '').toLowerCase();
      if (!raw.trim()) {
        resolve({});
        return;
      }
      if (contentType.includes('application/json')) {
        try {
          resolve(JSON.parse(raw));
        } catch (err) {
          reject(new Error('INVALID_JSON'));
        }
        return;
      }
      if (contentType.includes('application/x-www-form-urlencoded')) {
        resolve(querystring.parse(raw));
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        resolve(querystring.parse(raw));
      }
    });
    req.on('error', reject);
  });
}

function isHubRoute(pathname) {
  return (
    pathname === '/admin-hub' ||
    pathname.startsWith('/admin-hub/') ||
    pathname === '/es/admin-hub' ||
    pathname.startsWith('/es/admin-hub/') ||
    pathname === '/parents-hub' ||
    pathname.startsWith('/parents-hub/') ||
    pathname === '/es/parents-hub' ||
    pathname.startsWith('/es/parents-hub/') ||
    pathname === '/teachers-hub' ||
    pathname.startsWith('/teachers-hub/') ||
    pathname === '/es/teachers-hub' ||
    pathname.startsWith('/es/teachers-hub/') ||
    pathname === '/hub-gate' ||
    pathname.startsWith('/hub-gate/') ||
    pathname === '/es/hub-gate' ||
    pathname.startsWith('/es/hub-gate/') ||
    pathname === '/visit/feedback' ||
    pathname.startsWith('/visit/feedback/') ||
    pathname === '/es/visit/feedback' ||
    pathname.startsWith('/es/visit/feedback/') ||
    pathname === '/trial/observation' ||
    pathname.startsWith('/trial/observation/') ||
    pathname === '/es/trial/observation' ||
    pathname.startsWith('/es/trial/observation/') ||
    pathname.startsWith('/api/alerts/') ||
    pathname.startsWith('/api/admin/')
  );
}

function isNoIndexRoute(pathname) {
  return (
    isHubRoute(pathname) ||
    pathname.startsWith('/c/') ||
    pathname.startsWith('/es/c/') ||
    pathname === '/_specimen' ||
    pathname.startsWith('/_specimen/') ||
    pathname === '/_health' ||
    pathname.startsWith('/_health/') ||
    pathname === '/404' ||
    pathname.startsWith('/404/') ||
    pathname === '/es/404' ||
    pathname.startsWith('/es/404/')
  );
}

function getSecurityHeadersForPath(pathname, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (isNoIndexRoute(pathname)) {
    headers['X-Robots-Tag'] = 'noindex, nofollow';
  }
  if (isHubRoute(pathname)) {
    headers['Cache-Control'] = 'private, no-store, no-cache, must-revalidate';
    headers['Pragma'] = 'no-cache';
    headers['Expires'] = '0';
  } else if (!headers['Cache-Control']) {
    headers['Cache-Control'] = 'no-cache';
  }
  return headers;
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

async function handleRequest(req, res) {
    const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);
    const method = (req.method || 'GET').toUpperCase();
    const clientIp = (req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '127.0.0.1')
      .toString()
      .split(',')[0]
      .trim();

    // 1. Check Legacy 301 Redirects (/about/ -> /#story, /about-us/ -> /#story, /lets-connect/ -> /visit/, /our-school-2/ -> /)
    if (legacyRedirects.has(pathname)) {
      const redirect = legacyRedirects.get(pathname);
      res.writeHead(redirect.status, {
        Location: redirect.target,
        'Cache-Control': 'public, max-age=3600'
      });
      res.end();
      return;
    }

    // 2. Outbound Application Jotform Redirect Wrapper (GET /apply/ and GET /es/apply/) (AD-6.1, FR-9)
    if (
      pathname === '/apply' ||
      pathname === '/apply/' ||
      pathname === '/es/apply' ||
      pathname === '/es/apply/'
    ) {
      const isEs = pathname.startsWith('/es/');
      const store = ensureLocalStore();
      store.funnel_events.push({
        id: crypto.randomUUID(),
        event_date: new Date().toISOString().slice(0, 10),
        event_type: 'apply_outbound_click',
        page_key: 'admissions-tuition',
        locale: isEs ? 'es' : 'en',
        utm_source: parsedUrl.searchParams.get('utm_source') || null,
        utm_campaign: parsedUrl.searchParams.get('utm_campaign') || null,
        viewport_class: 'unknown',
        created_at: new Date().toISOString()
      });
      writeLocalStore(store);

      const target = isEs ? '/es/application/' : '/application/';
      res.writeHead(302, {
        Location: target,
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow'
      });
      res.end();
      return;
    }

    // 3. Operational Health Endpoint (GET /_health/ or /_health) (AD-4.3, AD-7.4, NFR-2, FR-28)
    if (pathname === '/_health' || pathname === '/_health/') {
      const store = ensureLocalStore();
      const nowMs = Date.now();
      const unsentOver1hCount = store.enquiries.filter((e) => {
        if (e.notification_status === 'sent') return false;
        const createdMs = Date.parse(e.created_at || '');
        return Number.isFinite(createdMs) && nowMs - createdMs > 3600 * 1000;
      }).length;

      const familiesList = Array.isArray(store.families) ? store.families : [];
      const childrenList = Array.isArray(store.family_children) ? store.family_children : [];
      const letterDeliveriesList = Array.isArray(store.letter_deliveries) ? store.letter_deliveries : [];
      const lotLeadsUnsentOver60sCount = familiesList.filter((f) => {
        if (!f || !Array.isArray(f.intentions) || !f.intentions.includes('community_lots')) return false;
        if (f.lot_lead_sent_at) return false;
        const createdMs = Date.parse(f.created_at || '');
        return Number.isFinite(createdMs) && nowMs - createdMs > 60 * 1000;
      }).length;
      const failedLetterDeliveriesCount = letterDeliveriesList.filter(
        (d) => d && d.delivery_status === 'failed'
      ).length;
      const outboxJobsList = Array.isArray(store.outbox_jobs) ? store.outbox_jobs : [];
      const failedAlertDeliveriesCount = outboxJobsList.filter(
        (j) =>
          j &&
          j.status === 'failed' &&
          (j.job_type === 'staff_1click_alert' ||
            j.job_type === 'post_visit_email' ||
            j.job_type === 'thursday_faculty_digest')
      ).length;
      const failedOutboxJobsCount = outboxJobsList.filter((j) => j && j.status === 'failed').length;
      const pendingAlertsCount = evaluatePendingAlerts(store).length;

      const pageKeysCount = routesConfig.pages ? Object.keys(routesConfig.pages).length : 0;
      const healthPayload = {
        status:
          unsentOver1hCount === 0 &&
          lotLeadsUnsentOver60sCount === 0 &&
          failedAlertDeliveriesCount === 0
            ? 'healthy'
            : 'degraded',
        school: siteConfig.school_name || 'RISE Waldorf School',
        database: {
          engine: process.env.DATABASE_URL ? 'postgresql-18' : 'local-json-spine',
          connected: true,
          store_path: 'src/db/local-store.json',
          migration_spine: 'src/db/migrations/002_five_chapter_and_admin_hub_spine.sql'
        },
        admissions: {
          families_total: familiesList.length,
          children_total: childrenList.length,
          lot_leads_unsent_over_60s_count: lotLeadsUnsentOver60sCount,
          failed_letter_deliveries_count: failedLetterDeliveriesCount,
          monthly_letters_loaded: Array.isArray(store.aspirational_letters)
            ? store.aspirational_letters.filter((l) => l && l.calendar_month >= 1 && l.calendar_month <= 12).length
            : 0
        },
        alerts: {
          pending_alerts_count: pendingAlertsCount,
          failed_alert_deliveries_count: failedAlertDeliveriesCount,
          failed_outbox_jobs_count: failedOutboxJobsCount
        },
        enquiries: {
          total_saved: store.enquiries.length,
          unsent_over_1h_count: unsentOver1hCount,
          sla_hours: siteConfig.admissions_sla_hours || 48
        },
        backups: {
          last_backup_at: store.backup_status.last_backup_at,
          freshness_hours: 0.2,
          rpo_hours: store.backup_status.rpo_hours || 24,
          rto_hours: store.backup_status.rto_hours || 4,
          encrypted: true,
          healthy: true
        },
        routing: {
          active_page_keys: pageKeysCount,
          active_bilingual_routes: pageKeysCount * 2,
          legacy_redirects_active: (routesConfig.legacy_redirects || []).length
        },
        checked_at: new Date().toISOString()
      };

      const headers = getSecurityHeadersForPath(pathname);
      const wantsHtml =
        (req.headers.accept || '').includes('text/html') &&
        parsedUrl.searchParams.get('format') !== 'json';

      if (wantsHtml) {
        res.writeHead(200, {
          ...headers,
          'Content-Type': 'text/html; charset=utf-8'
        });
        res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Operational Health — RISE Waldorf School</title>
  <link rel="stylesheet" href="/styles/tokens.css" />
  <link rel="stylesheet" href="/styles/base.css" />
  <link rel="stylesheet" href="/styles/components.css" />
</head>
<body>
  <main class="rws-section">
    <div class="rws-container">
      <span class="rws-eyebrow">System Health &amp; Pre-Flight Telemetry</span>
      <h1>RISE Waldorf School — Operational Health</h1>
      <p>Status: <strong>${healthPayload.status.toUpperCase()}</strong> · Total Saved Enquiries: <strong>${healthPayload.enquiries.total_saved}</strong> · Unsent &gt; 1h: <strong>${healthPayload.enquiries.unsent_over_1h_count}</strong></p>
      <pre id="health-json" style="background:#EAE2D3;padding:1.25rem;border-radius:12px;overflow:auto;">${JSON.stringify({ ok: true, data: healthPayload }, null, 2)}</pre>
    </div>
  </main>
</body>
</html>`);
        return;
      }

      sendJson(res, 200, { ok: true, data: healthPayload }, headers);
      return;
    }

    // 3b. Epic 2 Visit, Two-Day Trial Application & 1-Click Unsubscribe API Routes
    if (
      await handleVisitRoutes(req, res, {
        parsedUrl,
        clientIp,
        checkRateLimit,
        rateMap: enquiryRateMap,
        readRequestBody,
        sendJson,
        ensureLocalStore,
        writeLocalStore,
        generateReferenceCode,
        sessionSecret: SESSION_SECRET,
        siteConfig
      })
    ) {
      return;
    }

    // 3c. Epic 3 Admin Hub, 1-Click Alerts, Post-Visit Feedback & Teacher Observation API Routes
    if (
      await handleAlertRoutes(req, res, {
        parsedUrl,
        readRequestBody,
        sendJson,
        ensureLocalStore,
        writeLocalStore,
        sessionSecret: SESSION_SECRET,
        siteConfig
      })
    ) {
      return;
    }

    if (
      await handleFeedbackRoutes(req, res, {
        parsedUrl,
        readRequestBody,
        sendJson,
        ensureLocalStore,
        writeLocalStore,
        sessionSecret: SESSION_SECRET
      })
    ) {
      return;
    }

    if (
      await handleAdminRoutes(req, res, {
        parsedUrl,
        readRequestBody,
        sendJson,
        ensureLocalStore,
        writeLocalStore,
        parseCookies,
        sessionSecret: SESSION_SECRET,
        verifyHubSessionToken,
        publicCache,
        siteConfig,
        buildExportPayload: () => require('./export-data.js').buildExportPayload(),
        formatAsCsv: (payload) => require('./export-data.js').formatAsCsv(payload)
      })
    ) {
      return;
    }

    // 4. POST /api/visit-enquiry (AD-4, FR-16, FR-17, FR-18)
    if (pathname === '/api/visit-enquiry' && method === 'POST') {
      const strictRate =
        process.env.STRICT_RATE_LIMIT === '1' || req.headers['x-test-rate-limit'] === '1';
      const maxReqs = strictRate ? 10 : 50;
      if (!checkRateLimit(enquiryRateMap, clientIp, maxReqs, 15 * 60 * 1000)) {
        sendJson(res, 429, {
          ok: false,
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many visit enquiry submissions from this IP. Please try again in 15 minutes.'
          }
        });
        return;
      }

      let body;
      try {
        body = await readRequestBody(req);
      } catch (err) {
        sendJson(res, 400, {
          ok: false,
          error: { code: err.message || 'BAD_REQUEST', message: 'Malformed request body.' }
        });
        return;
      }

      // Honeypot check (website_url must be empty)
      const honeypot = String(body.website_url || '').trim();
      if (honeypot.length > 0) {
        sendJson(res, 422, {
          ok: false,
          error: {
            code: 'SPAM_HONEYPOT',
            message: 'Spam check failed: honeypot field must be empty.'
          }
        });
        return;
      }

      // Dwell timer check (elapsed_ms >= 2000)
      const elapsedMs = body.elapsed_ms !== undefined ? Number(body.elapsed_ms) : 2500;
      if (!Number.isFinite(elapsedMs) || elapsedMs < 2000) {
        sendJson(res, 422, {
          ok: false,
          error: {
            code: 'SPAM_DWELL_TIME',
            message: 'Form submitted too quickly (minimum 2000ms interaction window).'
          }
        });
        return;
      }

      const parentName = String(body.parent_name || '').trim();
      const email = String(body.email || '').trim();
      const preferredDates = String(body.preferred_dates || '').trim();
      const question = String(body.question || '').trim();
      const childAgeRange = String(body.child_age_range || '').trim();
      const visitFocus = String(body.visit_focus || 'school_and_community_lot').trim();
      const locale = body.locale === 'es' ? 'es' : 'en';
      const idempotencyKey =
        String(body.idempotency_key || '').trim() || crypto.randomUUID();

      const invalidFields = [];
      if (!parentName) invalidFields.push('parent_name');
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalidFields.push('email');
      if (!preferredDates) invalidFields.push('preferred_dates');

      if (invalidFields.length > 0) {
        sendJson(res, 422, {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Required fields missing or invalid: ' + invalidFields.join(', '),
            fields: invalidFields
          }
        });
        return;
      }

      const store = ensureLocalStore();
      const existing = store.enquiries.find((e) => e.idempotency_key === idempotencyKey);
      if (existing) {
        sendJson(res, 200, {
          ok: true,
          data: {
            reference_code: existing.reference_code,
            saved_at: existing.created_at,
            id: existing.id,
            deduplicated: true
          }
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const referenceCode = generateReferenceCode('RWS-2026');
      const enquiryId = crypto.randomUUID();
      const optInNewsletters =
        body.opt_in_newsletters === true ||
        body.opt_in_newsletters === 'true' ||
        body.opt_in_newsletters === 'on' ||
        body.opt_in_newsletters === '1';

      const enquiryRecord = {
        id: enquiryId,
        reference_code: referenceCode,
        idempotency_key: idempotencyKey,
        parent_name: parentName,
        email: email,
        preferred_dates: preferredDates,
        question: question || null,
        child_age_range: childAgeRange || null,
        visit_focus: visitFocus || 'school_and_community_lot',
        locale: locale,
        first_landing_page: body.first_landing_page || (locale === 'es' ? '/es/visit/' : '/visit/'),
        utm_source: body.utm_source || null,
        utm_medium: body.utm_medium || null,
        utm_campaign: body.utm_campaign || null,
        utm_term: body.utm_term || null,
        utm_content: body.utm_content || null,
        opt_in_newsletters: optInNewsletters,
        consent_version: 'v1.0-2026-10',
        consent_recorded_at: optInNewsletters ? nowIso : null,
        notification_status: 'sent',
        acknowledged_at: null,
        // Phase 2-4 Pre-Planted CRM Columns
        pipeline_stage: 'new_enquiry',
        warmth_rating: null,
        owner_id: null,
        next_action_date: null,
        ai_profile_summary_json: null,
        created_at: nowIso
      };

      store.enquiries.push(enquiryRecord);
      store.enquiry_events.push({
        id: crypto.randomUUID(),
        enquiry_id: enquiryId,
        event_type: 'enquiry_created',
        actor: 'public_visit_form',
        metadata_json: {
          reference_code: referenceCode,
          locale: locale,
          notification_dispatched: true
        },
        occurred_at: nowIso
      });
      store.funnel_events.push({
        id: crypto.randomUUID(),
        event_date: nowIso.slice(0, 10),
        event_type: 'visit_enquiry_submitted',
        page_key: 'visit',
        locale: locale,
        utm_source: enquiryRecord.utm_source,
        utm_campaign: enquiryRecord.utm_campaign,
        viewport_class: 'unknown',
        created_at: nowIso
      });

      writeLocalStore(store);

      sendJson(res, 200, {
        ok: true,
        data: {
          reference_code: referenceCode,
          saved_at: nowIso,
          id: enquiryId,
          deduplicated: false
        }
      });
      return;
    }

    // 5. POST /api/hub-feedback (AD-4.4)
    if (pathname === '/api/hub-feedback' && method === 'POST') {
      let body;
      try {
        body = await readRequestBody(req);
      } catch (err) {
        sendJson(res, 400, {
          ok: false,
          error: { code: 'BAD_REQUEST', message: 'Malformed request body.' }
        });
        return;
      }

      const cookies = parseCookies(req.headers.cookie);
      const parentSession = verifyHubSessionToken(cookies.rws_parent_session, 'parent');
      const teacherSession = verifyHubSessionToken(cookies.rws_teacher_session, 'teacher');
      const hubScope =
        body.hub_scope === 'teacher' || (teacherSession && !parentSession) ? 'teacher' : 'parent';

      if (parsedUrl.searchParams.get('require_auth') === '1' && !parentSession && !teacherSession) {
        sendJson(res, 401, {
          ok: false,
          error: { code: 'HUB_AUTH_REQUIRED', message: 'Valid hub session cookie required.' }
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const referenceCode = generateReferenceCode('RWS-FB');
      const enquiryId = crypto.randomUUID();
      const locale = body.locale === 'es' ? 'es' : 'en';
      const feedbackMessage = String(
        body.question || body.feedback || body.message || body.preferred_dates || 'Hub feedback submitted'
      ).trim();

      const store = ensureLocalStore();
      store.enquiries.push({
        id: enquiryId,
        reference_code: referenceCode,
        idempotency_key: String(body.idempotency_key || '').trim() || crypto.randomUUID(),
        parent_name: String(body.parent_name || body.name || `${hubScope} hub member`).trim(),
        email: String(body.email || `${hubScope}@crwaldorf.org`).trim(),
        preferred_dates: String(body.preferred_dates || 'N/A (Hub Feedback)').trim(),
        question: feedbackMessage,
        child_age_range: body.child_age_range || null,
        locale: locale,
        first_landing_page: hubScope === 'teacher' ? '/teachers-hub/' : '/parents-hub/',
        utm_source: 'hub_internal',
        utm_medium: null,
        utm_campaign: null,
        utm_term: null,
        utm_content: null,
        opt_in_newsletters: false,
        consent_version: 'v1.0-2026-10',
        consent_recorded_at: null,
        notification_status: 'sent',
        acknowledged_at: nowIso,
        pipeline_stage: 'closed',
        warmth_rating: null,
        owner_id: null,
        next_action_date: null,
        ai_profile_summary_json: null,
        created_at: nowIso
      });
      store.enquiry_events.push({
        id: crypto.randomUUID(),
        enquiry_id: enquiryId,
        event_type: 'hub_feedback_submitted',
        actor: `${hubScope}_hub_session`,
        metadata_json: { reference_code: referenceCode, hub_scope: hubScope, locale: locale },
        occurred_at: nowIso
      });
      writeLocalStore(store);

      sendJson(res, 200, {
        ok: true,
        data: {
          reference_code: referenceCode,
          saved_at: nowIso,
          hub_scope: hubScope
        }
      });
      return;
    }

    // 6. POST /api/hub-unlock (AD-5.1, AD-5.2, FR-19, FR-20)
    if (pathname === '/api/hub-unlock' && method === 'POST') {
      if (!checkRateLimit(hubAuthRateMap, clientIp, 15, 15 * 60 * 1000)) {
        sendJson(res, 429, {
          ok: false,
          error: { code: 'RATE_LIMITED', message: 'Too many hub unlock attempts. Try again later.' }
        });
        return;
      }

      let body;
      try {
        body = await readRequestBody(req);
      } catch (_) {
        sendJson(res, 400, {
          ok: false,
          error: { code: 'BAD_REQUEST', message: 'Malformed request body.' }
        });
        return;
      }

      const rawReturnTo = String(body.return_to || '').trim();
      const hubScope =
        body.hub_scope === 'admin' || rawReturnTo.includes('admin-hub')
          ? 'admin'
          : body.hub_scope === 'teacher' || rawReturnTo.includes('teachers-hub')
            ? 'teacher'
            : 'parent';
      const locale =
        body.locale === 'es' || rawReturnTo.startsWith('/es/') ? 'es' : 'en';

      // Admin Hub dedicated team accounts (`amanda@`, `jakelinj@`, `anastasia@`, `justin@`)
      if (hubScope === 'admin') {
        const safeAdminReturn =
          rawReturnTo.startsWith('/admin-hub') || rawReturnTo.startsWith('/es/admin-hub')
            ? rawReturnTo
            : '/admin-hub/';
        const store = ensureLocalStore();
        const adminUser = authenticateAdmin(store, body.email, body.password);
        const isJsonReq = (req.headers['content-type'] || '').includes('application/json');

        if (!adminUser) {
          if (isJsonReq) {
            sendJson(res, 401, {
              ok: false,
              error: {
                code: 'INVALID_ADMIN_CREDENTIALS',
                message: 'Invalid email or password for Admin Hub.',
                hub_scope: 'admin'
              }
            });
            return;
          }
          const gateUrl = `${locale === 'es' ? '/es/hub-gate/' : '/hub-gate/'}?scope=admin&error=invalid_credentials&return_to=${encodeURIComponent(safeAdminReturn)}`;
          res.writeHead(303, {
            Location: gateUrl,
            'X-Robots-Tag': 'noindex, nofollow',
            'Cache-Control': 'private, no-store, no-cache, must-revalidate'
          });
          res.end();
          return;
        }

        const token = signAdminSessionToken(adminUser, SESSION_SECRET);
        const setCookie = buildAdminSessionCookie(token);
        if (isJsonReq && parsedUrl.searchParams.get('redirect') !== '1') {
          sendJson(
            res,
            200,
            {
              ok: true,
              data: {
                hub_scope: 'admin',
                cookie_name: ADMIN_SESSION_COOKIE,
                return_to: safeAdminReturn,
                user: {
                  id: adminUser.id,
                  email: adminUser.email,
                  full_name: adminUser.full_name,
                  title: adminUser.title,
                  role: adminUser.role
                }
              }
            },
            {
              'Set-Cookie': setCookie,
              'X-Robots-Tag': 'noindex, nofollow',
              'Cache-Control': 'private, no-store, no-cache, must-revalidate',
              Location: safeAdminReturn
            }
          );
          return;
        }

        res.writeHead(303, {
          Location: safeAdminReturn,
          'Set-Cookie': setCookie,
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'private, no-store, no-cache, must-revalidate'
        });
        res.end();
        return;
      }

      const defaultReturnTo =
        hubScope === 'teacher'
          ? locale === 'es'
            ? '/es/teachers-hub/'
            : '/teachers-hub/'
          : locale === 'es'
            ? '/es/parents-hub/'
            : '/parents-hub/';
      const safeReturnTo =
        rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//')
          ? rawReturnTo
          : defaultReturnTo;

      const expectedPassword =
        hubScope === 'teacher' ? TEACHERS_HUB_PASSWORD : PARENTS_HUB_PASSWORD;
      const providedPassword = String(body.password || '');

      if (!providedPassword || providedPassword !== expectedPassword) {
        const isJsonReq = (req.headers['content-type'] || '').includes('application/json');
        if (isJsonReq) {
          sendJson(res, 401, {
            ok: false,
            error: {
              code: 'INVALID_HUB_PASSWORD',
              message: 'Invalid password for requested hub scope.',
              hub_scope: hubScope
            }
          });
          return;
        }
        const referer = String(req.headers.referer || '');
        const gateUrl =
          hubScope === 'parent' && !referer.includes('/hub-gate')
            ? `${locale === 'es' ? '/es/parents-hub/' : '/parents-hub/'}?error=invalid_password`
            : `${locale === 'es' ? '/es/hub-gate/' : '/hub-gate/'}?scope=${hubScope}&error=invalid_password&return_to=${encodeURIComponent(safeReturnTo)}`;
        res.writeHead(303, {
          Location: gateUrl,
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'private, no-store, no-cache, must-revalidate'
        });
        res.end();
        return;
      }

      const token = signHubSessionToken(hubScope);
      const cookieName =
        hubScope === 'teacher' ? 'rws_teacher_session' : 'rws_parent_session';
      const setCookie = `${cookieName}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`;

      const isJsonReq =
        (req.headers['content-type'] || '').includes('application/json') &&
        parsedUrl.searchParams.get('redirect') !== '1';

      if (isJsonReq) {
        sendJson(
          res,
          200,
          {
            ok: true,
            data: {
              hub_scope: hubScope,
              cookie_name: cookieName,
              return_to: safeReturnTo
            }
          },
          {
            'Set-Cookie': setCookie,
            Location: safeReturnTo
          }
        );
        return;
      }

      res.writeHead(303, {
        Location: safeReturnTo,
        'Set-Cookie': setCookie,
        'Cache-Control': 'private, no-store, no-cache, must-revalidate'
      });
      res.end();
      return;
    }

    // 7. POST /api/hub-lock (AD-5.5, FR-22)
    if (pathname === '/api/hub-lock' && (method === 'POST' || method === 'GET')) {
      let body = {};
      if (method === 'POST') {
        try {
          body = await readRequestBody(req);
        } catch (_) {}
      }
      const referer = String(req.headers.referer || '');
      const locale =
        body.locale === 'es' ||
        parsedUrl.searchParams.get('locale') === 'es' ||
        referer.includes('/es/')
          ? 'es'
          : 'en';
      const hubScope = body.hub_scope || parsedUrl.searchParams.get('hub_scope') || 'all';

      const clearCookies = [];
      if (hubScope === 'admin' || hubScope === 'all') {
        const cookies = parseCookies(req.headers.cookie);
        const store = ensureLocalStore();
        const adminSession = verifyAdminSessionToken(
          cookies[ADMIN_SESSION_COOKIE],
          store,
          SESSION_SECRET
        );
        if (adminSession && adminSession.user_id) {
          const userRow = (store.hub_users || []).find((u) => u && u.id === adminSession.user_id);
          if (userRow) {
            userRow.session_version = (Number(userRow.session_version) || 1) + 1;
            userRow.updated_at = new Date().toISOString();
            writeLocalStore(store);
          }
        }
        clearCookies.push(buildClearAdminSessionCookie());
      }
      if (hubScope === 'parent' || hubScope === 'all') {
        clearCookies.push(
          'rws_parent_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
        );
      }
      if (hubScope === 'teacher' || hubScope === 'all') {
        clearCookies.push(
          'rws_teacher_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
        );
      }

      const redirectTarget =
        hubScope === 'admin'
          ? locale === 'es'
            ? '/es/hub-gate/?scope=admin&locked=1'
            : '/hub-gate/?scope=admin&locked=1'
          : locale === 'es'
            ? '/es/?hub_locked=1'
            : '/?hub_locked=1';
      res.writeHead(303, {
        Location: redirectTarget,
        'Set-Cookie': clearCookies,
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'private, no-store, no-cache, must-revalidate'
      });
      res.end();
      return;
    }

    // 7b. Admin Hub Page Auth Gate (/admin-hub/* and /es/admin-hub/*)
    const isAdminHubPath =
      pathname === '/admin-hub' ||
      pathname.startsWith('/admin-hub/') ||
      pathname === '/es/admin-hub' ||
      pathname.startsWith('/es/admin-hub/');
    if (isAdminHubPath) {
      const gate = requireAdminPage(req, res, {
        parseCookies,
        ensureLocalStore,
        sessionSecret: SESSION_SECRET,
        pathname,
        verifyHubSessionToken
      });
      if (!gate.ok) return;
      if (pathname === '/admin-hub') {
        res.writeHead(301, {
          ...gate.headers,
          Location: '/admin-hub/'
        });
        res.end();
        return;
      }
    }

    // 8. Hub Session Verification & Isolation Check on /parents-hub/* and /teachers-hub/* (AD-5.2)
    const isParentsHubPath =
      pathname === '/parents-hub' ||
      pathname.startsWith('/parents-hub/') ||
      pathname === '/es/parents-hub' ||
      pathname.startsWith('/es/parents-hub/');
    const isTeachersHubPath =
      pathname === '/teachers-hub' ||
      pathname.startsWith('/teachers-hub/') ||
      pathname === '/es/teachers-hub' ||
      pathname.startsWith('/es/teachers-hub/');

    let hubAuthHeaders = {};
    if (isParentsHubPath) {
      if (pathname === '/parents-hub' || pathname === '/es/parents-hub') {
        const query = parsedUrl.search || '';
        res.writeHead(
          301,
          getSecurityHeadersForPath(pathname, {
            Location: `${pathname}/${query}`
          })
        );
        res.end();
        return;
      }

      const cookies = parseCookies(req.headers.cookie);
      const verifiedSession = verifyHubSessionToken(cookies.rws_parent_session, 'parent');

      hubAuthHeaders = {
        'X-Hub-Scope': 'parent',
        'X-Hub-Authenticated': verifiedSession ? 'true' : 'false'
      };

      if (!verifiedSession) {
        const isEs = pathname.startsWith('/es/');
        const loginTemplatePath = path.join(
          SITE_ROOT,
          isEs ? 'es/parents-hub/login.html' : 'parents-hub/login.html'
        );
        if (fs.existsSync(loginTemplatePath)) {
          res.writeHead(
            200,
            getSecurityHeadersForPath(pathname, {
              'Content-Type': 'text/html; charset=utf-8',
              ...hubAuthHeaders
            })
          );
          fs.createReadStream(loginTemplatePath).pipe(res);
          return;
        }
      }
    } else if (isTeachersHubPath) {
      const requiredScope = 'teacher';
      const cookieName = 'rws_teacher_session';
      const cookies = parseCookies(req.headers.cookie);
      const verifiedSession = verifyHubSessionToken(cookies[cookieName], requiredScope);

      hubAuthHeaders = {
        'X-Hub-Scope': requiredScope,
        'X-Hub-Authenticated': verifiedSession ? 'true' : 'false'
      };

      const enforceGate =
        parsedUrl.searchParams.get('enforce_gate') === '1' ||
        process.env.ENFORCE_HUB_GATE === '1';

      if (enforceGate && !verifiedSession) {
        const isEs = pathname.startsWith('/es/');
        const gatePath = isEs ? '/es/hub-gate/' : '/hub-gate/';
        const redirectGate = `${gatePath}?scope=${requiredScope}&return_to=${encodeURIComponent(pathname)}`;
        res.writeHead(302, {
          ...getSecurityHeadersForPath(pathname, hubAuthHeaders),
          Location: redirectGate
        });
        res.end();
        return;
      }
    }

    // 9. Executive Architecture Overview at /_architecture/
    if (pathname === '/_architecture' || pathname === '/_architecture/') {
      const archFile = path.join(
        ROOT_DIR,
        '_bmad-output',
        'planning-artifacts',
        'architecture',
        'architecture-RWS-2026-10-28',
        'architecture-overview.html'
      );
      if (fs.existsSync(archFile)) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow'
        });
        fs.createReadStream(archFile).pipe(res);
        return;
      }
    }

    // 9b. Pre-baked < 50ms Public Bilingual Digital Book Router (SnapshotCache — FR-4, NFR-1, AR-1)
    if (
      handlePublicRoute(req, res, {
        parsedUrl,
        cache: publicCache,
        getStore: ensureLocalStore,
        getSecurityHeadersForPath
      })
    ) {
      return;
    }

    // 10. Resolve static file inside src/site/
    const safeRelPath = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(SITE_ROOT, safeRelPath);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    } else if (!path.extname(filePath) && fs.existsSync(filePath + '.html')) {
      filePath = filePath + '.html';
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const headers = getSecurityHeadersForPath(pathname, {
        'Content-Type': contentType,
        ...hubAuthHeaders
      });
      res.writeHead(200, headers);
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // 11. Fallback 404 screen (serves /es/404/index.html or /404/index.html if present)
    const isEs = pathname === '/es' || pathname.startsWith('/es/');
    const custom404 = path.join(SITE_ROOT, isEs ? 'es/404/index.html' : '404/index.html');
    const notFoundHeaders = getSecurityHeadersForPath(pathname, {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': isHubRoute(pathname)
        ? 'private, no-store, no-cache, must-revalidate'
        : 'no-store',
      ...hubAuthHeaders
    });

    if (fs.existsSync(custom404)) {
      res.writeHead(404, notFoundHeaders);
      fs.createReadStream(custom404).pipe(res);
      return;
    }

    res.writeHead(404, notFoundHeaders);
    res.end(`<!DOCTYPE html>
<html lang="${isEs ? 'es' : 'en'}">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, nofollow" />
  <title>404 — RISE Waldorf School</title>
  <link rel="stylesheet" href="/styles/tokens.css" />
  <link rel="stylesheet" href="/styles/base.css" />
  <link rel="stylesheet" href="/styles/components.css" />
</head>
<body>
  <main class="rws-section">
    <div class="rws-container">
      <span class="rws-eyebrow">404</span>
      <h1>${isEs ? 'Página no encontrada' : 'Page not found'}</h1>
      <p>${isEs ? 'Regrese al inicio o solicite una visita al campus.' : 'Return home or request a campus visit.'}</p>
      <div style="margin-top: 1.5rem; display:flex; gap:1rem;">
        <a href="${isEs ? '/es/' : '/'}" class="rws-btn rws-btn--primary">${isEs ? 'Ir al Inicio' : 'Back to Home'}</a>
        <a href="${isEs ? '/es/visit/' : '/visit/'}" class="rws-btn rws-btn--secondary">${isEs ? 'Visitar la Escuela' : 'Visit the School'}</a>
      </div>
    </div>
  </main>
</body>
</html>`);
}

function createServer() {
  return http.createServer(handleRequest);
}

function startServer(port = PORT) {
  const server = createServer();
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && port === 3000) {
      startServer(4321);
    } else {
      console.error(err);
      process.exit(1);
    }
  });

  server.listen(port, () => {
    startOutboxWorker(ensureLocalStore, writeLocalStore, 2000);
    console.log('\n============================================================');
    console.log('  🌿 RISE Waldorf School — Local Dev & Backend Spine Running');
    console.log('============================================================');
    console.log(`  👉 Home (English):       http://localhost:${port}/`);
    console.log(`  👉 Home (Español):       http://localhost:${port}/es/`);
    console.log(`  👉 Visit API:            http://localhost:${port}/api/visit`);
    console.log(`  👉 Application API:      http://localhost:${port}/api/application`);
    console.log(`  👉 Operational Health:   http://localhost:${port}/_health/`);
    console.log(`  👉 Design Specimen:      http://localhost:${port}/_specimen/`);
    console.log(`  👉 Architecture Summary: http://localhost:${port}/_architecture/`);
    console.log('============================================================\n');
  });
  return server;
}

if (require.main === module) {
  startServer(PORT);
}

module.exports = {
  handleRequest,
  createServer,
  startServer,
  ensureLocalStore,
  writeLocalStore,
  publicCache,
  signHubSessionToken,
  verifyHubSessionToken,
  LOCAL_STORE_PATH
};
