/**
 * RISE Waldorf School (crwaldorf.org) — Public Bilingual Router & SnapshotCache
 * Zero-dependency Node.js module serving pre-baked public HTML snapshots in < 50ms (FR-4, NFR-1, AR-1).
 *
 * Designed so it mounts cleanly in `scripts/dev-server.js` today and Hono later.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { hydratePageHtml } = require('../../domain/hydrator.js');

const ROOT_DIR = path.join(__dirname, '..', '..', '..');
const SITE_ROOT = path.join(ROOT_DIR, 'src', 'site');
const ROUTES_PATH = path.join(ROOT_DIR, 'src', 'config', 'routes.json');

const PROTECTED_PAGE_KEYS = new Set(['parents-hub', 'teachers-hub', 'admin-hub', 'hub-gate']);

function loadRoutesConfig() {
  return JSON.parse(fs.readFileSync(ROUTES_PATH, 'utf8'));
}

function routeToFilePath(routePath, siteRoot = SITE_ROOT) {
  const cleaned = String(routePath || '/').replace(/^\/+/, '').replace(/\/+$/, '');
  return cleaned
    ? path.join(siteRoot, cleaned, 'index.html')
    : path.join(siteRoot, 'index.html');
}

function buildRouteTable(routesConfig = loadRoutesConfig()) {
  const byExactPath = new Map();
  const byNoSlashPath = new Map();
  const pages = routesConfig.pages || {};

  for (const [pageKey, pageDef] of Object.entries(pages)) {
    if (PROTECTED_PAGE_KEYS.has(pageKey) || pageKey === '404') continue;
    for (const locale of ['en', 'es']) {
      const routePath = pageDef[locale];
      if (!routePath) continue;
      const entry = {
        pageKey,
        locale,
        canonicalPath: routePath,
        pairedPath: pageDef[locale === 'en' ? 'es' : 'en'] || routePath,
        enPath: pageDef.en || '/',
        esPath: pageDef.es || '/es/',
        indexable: pageDef.indexable !== false
      };
      byExactPath.set(routePath, entry);
      if (routePath !== '/' && routePath.endsWith('/')) {
        byNoSlashPath.set(routePath.slice(0, -1), entry);
      }
    }
  }

  return { byExactPath, byNoSlashPath };
}

function resolveRoute(pathname, routesConfig) {
  const table = buildRouteTable(routesConfig);
  const exact = table.byExactPath.get(pathname);
  if (exact) {
    return { ...exact, needsSlashRedirect: false };
  }
  const withoutSlash = table.byNoSlashPath.get(pathname);
  if (withoutSlash) {
    return { ...withoutSlash, needsSlashRedirect: true };
  }
  return null;
}

function verifyHtmlParity(html, routeInfo) {
  const issues = [];
  const langMatch = html.match(/<html[^>]*\blang=["']([^"']+)["']/i);
  const actualLang = langMatch ? langMatch[1].toLowerCase().split('-')[0] : null;
  if (actualLang !== routeInfo.locale) {
    issues.push(`Expected <html lang="${routeInfo.locale}">, found "${actualLang}"`);
  }

  for (const required of ['en', 'es', 'x-default']) {
    const re = new RegExp(
      `<link[^>]+rel=["']alternate["'][^>]+hreflang=["']${required}["']`,
      'i'
    );
    const reRev = new RegExp(
      `<link[^>]+hreflang=["']${required}["'][^>]+rel=["']alternate["']`,
      'i'
    );
    if (!re.test(html) && !reRev.test(html)) {
      issues.push(`Missing hreflang="${required}" link tag`);
    }
  }

  return { ok: issues.length === 0, issues };
}

class SnapshotCache {
  constructor(options = {}) {
    this.siteRoot = options.siteRoot || SITE_ROOT;
    this.routesConfig = options.routesConfig || loadRoutesConfig();
    this.getStore = options.getStore || (() => ({}));
    this.snapshots = new Map();
    this.warmed = false;
  }

  _key(pageKey, locale) {
    return `${pageKey}:${locale}`;
  }

  _bake(pageKey, locale) {
    const pages = this.routesConfig.pages || {};
    const pageDef = pages[pageKey];
    if (!pageDef || !pageDef[locale]) return null;

    const routeInfo = {
      pageKey,
      locale,
      canonicalPath: pageDef[locale],
      pairedPath: pageDef[locale === 'en' ? 'es' : 'en'] || pageDef[locale],
      enPath: pageDef.en || '/',
      esPath: pageDef.es || '/es/'
    };

    const filePath = routeToFilePath(routeInfo.canonicalPath, this.siteRoot);
    if (!fs.existsSync(filePath)) return null;

    const rawHtml = fs.readFileSync(filePath, 'utf8');
    const store = typeof this.getStore === 'function' ? this.getStore() : {};
    const hydratedHtml = hydratePageHtml(rawHtml, {
      pageKey,
      locale,
      store
    });

    const parity = verifyHtmlParity(hydratedHtml, routeInfo);
    const buffer = Buffer.from(hydratedHtml, 'utf8');
    const entry = {
      pageKey,
      locale,
      canonicalPath: routeInfo.canonicalPath,
      pairedPath: routeInfo.pairedPath,
      buffer,
      byteLength: buffer.length,
      parityOk: parity.ok,
      parityIssues: parity.issues,
      bakedAt: new Date().toISOString()
    };
    this.snapshots.set(this._key(pageKey, locale), entry);
    return entry;
  }

  warmAll() {
    const pages = this.routesConfig.pages || {};
    const baked = [];
    for (const pageKey of Object.keys(pages)) {
      if (PROTECTED_PAGE_KEYS.has(pageKey) || pageKey === '404') continue;
      for (const locale of ['en', 'es']) {
        const entry = this._bake(pageKey, locale);
        if (entry) baked.push(entry);
      }
    }
    this.warmed = true;
    return baked;
  }

  get(pageKey, locale) {
    const key = this._key(pageKey, locale);
    const cached = this.snapshots.get(key);
    if (cached) {
      return { ...cached, cacheStatus: 'HIT' };
    }
    const baked = this._bake(pageKey, locale);
    if (!baked) return null;
    return { ...baked, cacheStatus: 'MISS' };
  }

  invalidate(pageKey) {
    if (!pageKey) {
      this.snapshots.clear();
      this.warmed = false;
      return;
    }
    this.snapshots.delete(this._key(pageKey, 'en'));
    this.snapshots.delete(this._key(pageKey, 'es'));
  }
}

const publicCache = new SnapshotCache();

function handlePublicRoute(req, res, options = {}) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return false;

  const parsedUrl = options.parsedUrl || new URL(req.url || '/', 'http://127.0.0.1');
  const pathname = parsedUrl.pathname || '/';
  const cache = options.cache || publicCache;

  if (options.getStore && typeof options.getStore === 'function') {
    cache.getStore = options.getStore;
  }

  const route = resolveRoute(pathname, cache.routesConfig);
  if (!route) return false;

  if (route.needsSlashRedirect) {
    const query = parsedUrl.search || '';
    res.writeHead(301, {
      Location: `${route.canonicalPath}${query}`,
      'Cache-Control': 'public, max-age=3600'
    });
    res.end();
    return true;
  }

  // Ensure initial warm pass populates all public snapshots on first access
  if (!cache.warmed) {
    cache.warmAll();
  }

  const snapshot = cache.get(route.pageKey, route.locale);
  if (!snapshot) return false;

  const baseHeaders = {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': String(snapshot.byteLength),
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
    'X-RWS-Cache': 'HIT',
    'X-RWS-Page-Key': route.pageKey,
    'X-RWS-Locale': route.locale,
    'X-RWS-Parity': snapshot.parityOk ? 'ok' : 'warn'
  };

  const headers =
    typeof options.getSecurityHeadersForPath === 'function'
      ? options.getSecurityHeadersForPath(pathname, baseHeaders)
      : baseHeaders;

  res.writeHead(200, headers);
  if (method === 'HEAD') {
    res.end();
  } else {
    res.end(snapshot.buffer);
  }
  return true;
}

module.exports = {
  SnapshotCache,
  publicCache,
  resolveRoute,
  verifyHtmlParity,
  handlePublicRoute
};
