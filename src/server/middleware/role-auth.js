/**
 * RISE Waldorf School (crwaldorf.org) — Role-Isolated Hub Authentication Middleware
 * Zero-dependency password hashing (`crypto.scryptSync` + `crypto.timingSafeEqual`),
 * 4 dedicated team `admin` accounts (Amanda, Jaky, Anastasia, Justin), HMAC-SHA256
 * session tokens with `session_version` revocation, and cross-role 403 isolation.
 *
 * Governed by: FR-21, NFR-7, AD-5, SOP-NEW-STUDENTS-DIGITAL.md.
 */

'use strict';

const crypto = require('node:crypto');

const ADMIN_SESSION_COOKIE = 'rws_admin_session';
const SESSION_TTL_SECONDS = 43200; // 12 hours
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_HUB_PASSWORD || 'rise-admin-2026';

const DEFAULT_ADMIN_USERS = [
  {
    id: '00000000-0000-4000-a000-000000000001',
    email: 'amanda@crwaldorf.org',
    full_name: 'Amanda Easton',
    title: 'Director',
    role: 'admin'
  },
  {
    id: '00000000-0000-4000-a000-000000000002',
    email: 'jakelinj@crwaldorf.org',
    full_name: 'Jakelin "Jaky" Jiron Arias',
    title: 'School Coordinator',
    role: 'admin'
  },
  {
    id: '00000000-0000-4000-a000-000000000003',
    email: 'anastasia@crwaldorf.org',
    full_name: 'Anastasia',
    title: 'Administration & Billing',
    role: 'admin'
  },
  {
    id: '00000000-0000-4000-a000-000000000004',
    email: 'justin@crwaldorf.org',
    full_name: 'Justin',
    title: 'Finance',
    role: 'admin'
  }
];

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain || ''), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plain, storedHash) {
  if (!plain || !storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest) return false;
  try {
    const derived = crypto.scryptSync(String(plain), salt, 64);
    const expected = Buffer.from(hexDigest, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch (_) {
    return false;
  }
}

function ensureAdminUsers(store) {
  store.hub_users = Array.isArray(store.hub_users) ? store.hub_users : [];
  let changed = false;
  const nowIso = new Date().toISOString();

  for (const seed of DEFAULT_ADMIN_USERS) {
    const existing = store.hub_users.find(
      (u) => u && String(u.email || '').toLowerCase() === seed.email.toLowerCase()
    );
    if (!existing) {
      store.hub_users.push({
        id: seed.id,
        email: seed.email,
        full_name: seed.full_name,
        title: seed.title,
        password_hash: hashPassword(DEFAULT_ADMIN_PASSWORD),
        role: 'admin',
        teacher_profile_id: null,
        family_id: null,
        is_active: true,
        session_version: 1,
        created_at: nowIso,
        updated_at: nowIso
      });
      changed = true;
    } else if (!existing.password_hash) {
      existing.password_hash = hashPassword(DEFAULT_ADMIN_PASSWORD);
      changed = true;
    }
  }
  return changed;
}

function authenticateAdmin(store, email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) return null;
  ensureAdminUsers(store);
  const user = store.hub_users.find(
    (u) =>
      u &&
      u.role === 'admin' &&
      u.is_active === true &&
      String(u.email || '').toLowerCase() === cleanEmail
  );
  if (!user) return null;
  if (!verifyPassword(String(password), user.password_hash)) return null;
  return user;
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name || user.email,
    title: user.title || 'Staff',
    role: user.role,
    is_active: Boolean(user.is_active),
    session_version: Number(user.session_version) || 1
  };
}

function signAdminSessionToken(user, secret) {
  const now = Date.now();
  const payload = {
    user_id: user.id,
    email: user.email,
    full_name: user.full_name || user.email,
    title: user.title || 'Staff',
    hub_scope: 'admin',
    session_version: Number(user.session_version) || 1,
    iat: now,
    exp: now + SESSION_TTL_SECONDS * 1000,
    nonce: crypto.randomUUID()
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyAdminSessionToken(token, store, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch (_) {
    return null;
  }

  if (!payload || payload.hub_scope !== 'admin') return null;
  if (typeof payload.exp === 'number' && Date.now() > payload.exp) return null;

  if (store && Array.isArray(store.hub_users)) {
    const user = store.hub_users.find((u) => u && u.id === payload.user_id);
    if (!user || user.role !== 'admin' || user.is_active !== true) return null;
    if ((Number(user.session_version) || 1) !== (Number(payload.session_version) || 1)) {
      return null;
    }
    return { ...payload, user: sanitizeUser(user) };
  }

  return null;
}

function buildAdminSessionCookie(token) {
  return `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}`;
}

function buildClearAdminSessionCookie() {
  return `${ADMIN_SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

function hasOtherRoleSession(cookies, verifyHubSessionToken) {
  if (typeof verifyHubSessionToken !== 'function') return false;
  return Boolean(
    verifyHubSessionToken(cookies.rws_parent_session, 'parent') ||
      verifyHubSessionToken(cookies.rws_teacher_session, 'teacher')
  );
}

function requireAdminApi(req, res, ctx) {
  const { parseCookies, ensureLocalStore, sessionSecret, sendJson, verifyHubSessionToken } = ctx;
  const cookies = parseCookies(req.headers.cookie);
  const store = ensureLocalStore();
  const verified = verifyAdminSessionToken(cookies[ADMIN_SESSION_COOKIE], store, sessionSecret);

  const privacyHeaders = {
    'X-Robots-Tag': 'noindex, nofollow',
    'Cache-Control': 'private, no-store, no-cache, must-revalidate',
    Pragma: 'no-cache',
    Expires: '0'
  };

  if (verified) {
    return { ok: true, session: verified, user: verified.user, store, headers: privacyHeaders };
  }

  if (hasOtherRoleSession(cookies, verifyHubSessionToken)) {
    sendJson(
      res,
      403,
      {
        ok: false,
        error: {
          code: 'FORBIDDEN_ROLE',
          message: 'Admin role required to access this endpoint.'
        }
      },
      privacyHeaders
    );
    return { ok: false };
  }

  sendJson(
    res,
    401,
    {
      ok: false,
      error: {
        code: 'ADMIN_AUTH_REQUIRED',
        message: 'Admin authentication required. Please sign in at /hub-gate/?scope=admin.'
      }
    },
    privacyHeaders
  );
  return { ok: false };
}

function requireAdminPage(req, res, ctx) {
  const { parseCookies, ensureLocalStore, sessionSecret, pathname, verifyHubSessionToken } = ctx;
  const cookies = parseCookies(req.headers.cookie);
  const store = ensureLocalStore();
  const verified = verifyAdminSessionToken(cookies[ADMIN_SESSION_COOKIE], store, sessionSecret);

  const privacyHeaders = {
    'X-Robots-Tag': 'noindex, nofollow',
    'Cache-Control': 'private, no-store, no-cache, must-revalidate',
    Pragma: 'no-cache',
    Expires: '0'
  };

  if (verified) {
    return { ok: true, session: verified, user: verified.user, headers: privacyHeaders };
  }

  const isEs = pathname.startsWith('/es/');
  const gatePath = isEs ? '/es/hub-gate/' : '/hub-gate/';

  if (hasOtherRoleSession(cookies, verifyHubSessionToken)) {
    res.writeHead(403, {
      ...privacyHeaders,
      'Content-Type': 'text/html; charset=utf-8'
    });
    res.end(`<!DOCTYPE html>
<html lang="${isEs ? 'es' : 'en'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>403 — RISE Waldorf Admin Hub</title>
  <link rel="stylesheet" href="/styles/tokens.css" />
  <link rel="stylesheet" href="/styles/base.css" />
  <link rel="stylesheet" href="/styles/components.css" />
</head>
<body>
  <main class="rws-section">
    <div class="rws-container" style="max-width: 600px;">
      <article class="rws-card" style="padding: var(--space-2xl);">
        <span class="rws-eyebrow">403 · ${isEs ? 'Acceso Restringido' : 'Restricted Access'}</span>
        <h1>${isEs ? 'Se requiere acceso de administración' : 'Administrator access required'}</h1>
        <p>${isEs ? 'Tu sesión actual no tiene permisos para abrir el Admin Hub.' : 'Your current session does not have permission to open the Admin Hub.'}</p>
        <div style="margin-top: var(--space-lg);">
          <a href="${gatePath}?scope=admin&return_to=${encodeURIComponent(pathname)}" class="rws-btn rws-btn--primary">
            ${isEs ? 'Iniciar sesión como Admin' : 'Sign in as Admin'}
          </a>
        </div>
      </article>
    </div>
  </main>
</body>
</html>`);
    return { ok: false };
  }

  res.writeHead(302, {
    ...privacyHeaders,
    Location: `${gatePath}?scope=admin&reason=locked&return_to=${encodeURIComponent(pathname)}`
  });
  res.end();
  return { ok: false };
}

module.exports = {
  ADMIN_SESSION_COOKIE,
  DEFAULT_ADMIN_USERS,
  DEFAULT_ADMIN_PASSWORD,
  hashPassword,
  verifyPassword,
  ensureAdminUsers,
  authenticateAdmin,
  sanitizeUser,
  signAdminSessionToken,
  verifyAdminSessionToken,
  buildAdminSessionCookie,
  buildClearAdminSessionCookie,
  requireAdminApi,
  requireAdminPage
};
