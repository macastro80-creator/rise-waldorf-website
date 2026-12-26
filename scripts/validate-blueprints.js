#!/usr/bin/env node
/**
 * RISE Waldorf School (crwaldorf.org) — Blueprint & Publish Guardrail Validator
 * Run with: `npm run validate` or `node scripts/validate-blueprints.js`
 *
 * Governed by AD-1, AD-3, AD-5.4, AD-6.3, FR-3, FR-21, FR-23, FR-28.
 * Verifies:
 *  1. Every canonical page in `src/config/routes.json` has both English (`src/site/.../index.html`)
 *     and Spanish (`src/site/es/.../index.html`) HTML files.
 *  2. Zero Unapproved Fallback Guardrail: scans all HTML files in `src/site/` and JSON files
 *     in `src/config/` & `seeds/` and rejects any file containing case-insensitive
 *     "to be confirmed", "por confirmar", or "lorem ipsum".
 *  3. One-Language-Per-Page `<html lang="en|es">` attribute parity matching the route locale.
 *  4. Protected & non-indexable pages (`parents-hub`, `teachers-hub`, `hub-gate`, `404`, `/c/*`, `/_specimen/`)
 *     carry `<meta name="robots" content="noindex, nofollow">` (or `noindex`).
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.join(__dirname, '..');
const SITE_ROOT = path.join(ROOT_DIR, 'src', 'site');
const CONFIG_DIR = path.join(ROOT_DIR, 'src', 'config');
const SEEDS_DIR = path.join(ROOT_DIR, 'seeds');
const ROUTES_PATH = path.join(CONFIG_DIR, 'routes.json');

const FORBIDDEN_PATTERNS = [
  { label: 'to be confirmed', regex: /\bto\s+be\s+confirmed\b/i },
  { label: 'por confirmar', regex: /\bpor\s+confirmar\b/i },
  { label: 'lorem ipsum', regex: /\blorem\s+ipsum\b/i }
];

function walkFiles(dirPath, extFilter) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, extFilter));
    } else if (entry.isFile() && (!extFilter || fullPath.endsWith(extFilter))) {
      results.push(fullPath);
    }
  }
  return results;
}

function routeToFilePath(routePath) {
  const cleaned = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  return cleaned ? path.join(SITE_ROOT, cleaned, 'index.html') : path.join(SITE_ROOT, 'index.html');
}

function runValidation(options = { quiet: false }) {
  const errors = [];
  const warnings = [];
  const summary = {
    checked_routes: 0,
    checked_html_files: 0,
    checked_json_files: 0
  };

  if (!fs.existsSync(ROUTES_PATH)) {
    errors.push('Missing src/config/routes.json');
    return { ok: false, errors, warnings, summary };
  }

  let routesConfig;
  try {
    routesConfig = JSON.parse(fs.readFileSync(ROUTES_PATH, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in src/config/routes.json: ${err.message}`);
    return { ok: false, errors, warnings, summary };
  }

  const pages = routesConfig.pages || {};

  // 1. Verify EN and ES HTML files exist for every page_key in routes.json
  for (const [pageKey, pageDef] of Object.entries(pages)) {
    for (const locale of ['en', 'es']) {
      const routeUrl = pageDef[locale];
      if (!routeUrl) {
        errors.push(`[routes.json] Missing '${locale}' route definition for page_key '${pageKey}'`);
        continue;
      }
      summary.checked_routes += 1;
      const expectedFile = routeToFilePath(routeUrl);
      const relPath = path.relative(ROOT_DIR, expectedFile);
      if (!fs.existsSync(expectedFile)) {
        errors.push(`[Missing Route File] ${pageKey} (${locale}) -> ${routeUrl} expected at ${relPath}`);
      }
    }
  }

  // 2. Scan all HTML files in src/site/
  const htmlFiles = walkFiles(SITE_ROOT, '.html');
  for (const htmlFile of htmlFiles) {
    summary.checked_html_files += 1;
    const relPath = path.relative(ROOT_DIR, htmlFile);
    const relFromSite = path.relative(SITE_ROOT, htmlFile).replace(/\\/g, '/');
    const rawHtml = fs.readFileSync(htmlFile, 'utf8');
    const htmlWithoutComments = rawHtml.replace(/<!--[\s\S]*?-->/g, '');

    // Check forbidden fallback phrases
    for (const pattern of FORBIDDEN_PATTERNS) {
      if (pattern.regex.test(htmlWithoutComments)) {
        errors.push(`[Forbidden Placeholder "${pattern.label}"] found in ${relPath}`);
      }
    }

    // Check <html lang="en|es"> matches locale path
    const expectedLang = relFromSite === 'es/index.html' || relFromSite.startsWith('es/') ? 'es' : 'en';
    const langMatch = rawHtml.match(/<html[^>]*\blang=["']([^"']+)["']/i);
    if (!langMatch) {
      errors.push(`[Missing <html lang>] in ${relPath} (expected lang="${expectedLang}")`);
    } else {
      const actualLang = langMatch[1].toLowerCase().split('-')[0];
      if (actualLang !== expectedLang) {
        errors.push(
          `[Locale Mismatch] ${relPath} has <html lang="${langMatch[1]}">, expected lang="${expectedLang}"`
        );
      }
    }

    // Check noindex meta tag on protected hubs, hub-gate, campaign pages, 404, and _specimen
    const requiresNoIndex =
      relFromSite.startsWith('parents-hub/') ||
      relFromSite.startsWith('es/parents-hub/') ||
      relFromSite.startsWith('teachers-hub/') ||
      relFromSite.startsWith('es/teachers-hub/') ||
      relFromSite.startsWith('hub-gate/') ||
      relFromSite.startsWith('es/hub-gate/') ||
      relFromSite.startsWith('c/') ||
      relFromSite.startsWith('es/c/') ||
      relFromSite.startsWith('404/') ||
      relFromSite.startsWith('es/404/') ||
      relFromSite.startsWith('_specimen/');

    if (requiresNoIndex) {
      const hasNoIndexMeta =
        /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(rawHtml) ||
        /<meta[^>]+content=["'][^"']*noindex[^"']*["'][^>]+name=["']robots["']/i.test(rawHtml);
      if (!hasNoIndexMeta) {
        errors.push(
          `[Missing noindex Meta Tag] Protected/non-indexable page ${relPath} must include <meta name="robots" content="noindex, nofollow">`
        );
      }
    }
  }

  // 3. Scan all JSON files in src/config/ and seeds/
  const jsonFiles = [...walkFiles(CONFIG_DIR, '.json'), ...walkFiles(SEEDS_DIR, '.json')];
  for (const jsonFile of jsonFiles) {
    summary.checked_json_files += 1;
    const relPath = path.relative(ROOT_DIR, jsonFile);
    const rawJson = fs.readFileSync(jsonFile, 'utf8');
    try {
      JSON.parse(rawJson);
    } catch (err) {
      errors.push(`[Invalid JSON] ${relPath}: ${err.message}`);
      continue;
    }

    for (const pattern of FORBIDDEN_PATTERNS) {
      if (pattern.regex.test(rawJson)) {
        errors.push(`[Forbidden Placeholder "${pattern.label}"] found in ${relPath}`);
      }
    }
  }

  const ok = errors.length === 0;

  if (!options.quiet) {
    console.log('============================================================');
    console.log('  🌿 RISE Waldorf School — Blueprint & Guardrail Validator');
    console.log('============================================================');
    console.log(`  Canonical Bilingual Routes Checked: ${summary.checked_routes}`);
    console.log(`  Static HTML5 Templates Scanned:     ${summary.checked_html_files}`);
    console.log(`  Config & Seed JSON Files Scanned:   ${summary.checked_json_files}`);
    console.log('------------------------------------------------------------');
    if (ok) {
      console.log('  ✅ PASS: All bilingual routes, locale tags, noindex guards,');
      console.log('           and zero-placeholder rules passed validation.');
    } else {
      console.error(`  ❌ FAIL: ${errors.length} validation issue(s) detected:`);
      for (const err of errors) {
        console.error(`     - ${err}`);
      }
    }
    console.log('============================================================');
  }

  return { ok, errors, warnings, summary };
}

if (require.main === module) {
  const result = runValidation({ quiet: false });
  process.exit(result.ok ? 0 : 1);
}

module.exports = { runValidation };
