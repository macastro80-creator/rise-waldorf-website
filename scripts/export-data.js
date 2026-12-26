#!/usr/bin/env node
/**
 * RISE Waldorf School (crwaldorf.org) — School Data Ownership Export CLI
 * Usage:
 *   node scripts/export-data.js [--format=json|csv] [--out=/path/to/export]
 *
 * Governed by AD-7.1, FR-26:
 * Guarantees 100% school-owned portability of all family visit enquiries,
 * teacher profiles, and site configuration in standard JSON or CSV format,
 * completely isolated from any external real-estate tenant data.
 */

const fs = require('node:fs');
const path = require('node:path');
const { ensureLocalStore } = require('./dev-server.js');

const ROOT_DIR = path.join(__dirname, '..');
const SITE_CONFIG_PATH = path.join(ROOT_DIR, 'src', 'config', 'site-config.json');

function csvEscape(val) {
  if (val === null || val === undefined) return '';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildExportPayload() {
  const store = ensureLocalStore();
  let siteConfig = store.site_config || {};
  if (fs.existsSync(SITE_CONFIG_PATH)) {
    try {
      siteConfig = JSON.parse(fs.readFileSync(SITE_CONFIG_PATH, 'utf8'));
    } catch (_) {}
  }

  return {
    exported_at: new Date().toISOString(),
    school_ownership: 'RISE Waldorf School (crwaldorf.org) — Isolated Tenant Data Export (AD-7.1, FR-26)',
    schema_version: store.schema_version || '001_initial_spine',
    counts: {
      enquiries: (store.enquiries || []).length,
      enquiry_events: (store.enquiry_events || []).length,
      teacher_profiles: (store.teacher_profiles || []).length,
      site_config_keys: Object.keys(siteConfig).length
    },
    enquiries: store.enquiries || [],
    enquiry_events: store.enquiry_events || [],
    teacher_profiles: store.teacher_profiles || [],
    site_config: siteConfig,
    funnel_events: store.funnel_events || []
  };
}

function formatAsCsv(payload) {
  const headers = [
    'record_type',
    'id_or_key',
    'reference_or_slug',
    'name_or_label',
    'email_or_role_en',
    'preferred_dates_or_role_es',
    'locale',
    'status_or_stage',
    'created_or_review_date',
    'details_json'
  ];

  const rows = [headers.join(',')];

  for (const enq of payload.enquiries) {
    rows.push(
      [
        'enquiry',
        enq.id,
        enq.reference_code,
        enq.parent_name,
        enq.email,
        enq.preferred_dates,
        enq.locale || 'en',
        enq.pipeline_stage || 'new_enquiry',
        enq.created_at,
        {
          question: enq.question,
          child_age_range: enq.child_age_range,
          opt_in_newsletters: enq.opt_in_newsletters,
          notification_status: enq.notification_status
        }
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const teacher of payload.teacher_profiles) {
    const enRole =
      (teacher.translations_jsonb &&
        teacher.translations_jsonb.en &&
        teacher.translations_jsonb.en.role) ||
      '';
    const esRole =
      (teacher.translations_jsonb &&
        teacher.translations_jsonb.es &&
        teacher.translations_jsonb.es.role) ||
      '';
    rows.push(
      [
        'teacher_profile',
        teacher.id,
        teacher.slug,
        teacher.name,
        enRole,
        esRole,
        'en|es',
        teacher.is_active ? 'active' : 'inactive',
        teacher.review_date,
        teacher.translations_jsonb
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const [key, value] of Object.entries(payload.site_config)) {
    rows.push(
      [
        'site_config',
        key,
        key,
        key,
        typeof value === 'string' ? value : '',
        '',
        'en|es',
        'active',
        payload.exported_at.slice(0, 10),
        value
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  return rows.join('\n') + '\n';
}

function parseCliArgs(argv) {
  let format = 'json';
  let outPath = null;
  for (const arg of argv.slice(2)) {
    if (arg.startsWith('--format=')) {
      format = arg.split('=')[1].toLowerCase();
    } else if (arg === '--csv') {
      format = 'csv';
    } else if (arg === '--json') {
      format = 'json';
    } else if (arg.startsWith('--out=')) {
      outPath = arg.split('=')[1];
    }
  }
  return { format, outPath };
}

if (require.main === module) {
  const { format, outPath } = parseCliArgs(process.argv);
  if (format !== 'json' && format !== 'csv') {
    console.error(`Unsupported --format=${format}. Expected --format=json or --format=csv.`);
    process.exit(1);
  }

  const payload = buildExportPayload();
  const output = format === 'csv' ? formatAsCsv(payload) : JSON.stringify(payload, null, 2) + '\n';

  if (outPath) {
    const resolvedOut = path.resolve(process.cwd(), outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, output, 'utf8');
    console.log(`Exported ${format.toUpperCase()} data to ${resolvedOut}`);
  } else {
    process.stdout.write(output);
  }
}

module.exports = {
  buildExportPayload,
  formatAsCsv
};
