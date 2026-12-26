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
    school_ownership: 'RISE Waldorf School (crwaldorf.org) — Isolated Tenant Data Export (AD-7.1, AD-8, FR-25)',
    schema_version: store.schema_version || '002_five_chapter_and_admin_hub_spine',
    counts: {
      families: (store.families || []).length,
      family_children: (store.family_children || []).length,
      visit_feedbacks: (store.visit_feedbacks || []).length,
      teacher_observations: (store.teacher_observations || []).length,
      school_grades: (store.school_grades || []).length,
      teacher_grade_assignments: (store.teacher_grade_assignments || []).length,
      teacher_profiles: (store.teacher_profiles || []).length,
      aspirational_letters: (store.aspirational_letters || []).length,
      school_calendar_events: (store.school_calendar_events || []).length,
      tuition_schedules: (store.tuition_schedules || []).length,
      enquiries: (store.enquiries || []).length,
      enquiry_events: (store.enquiry_events || []).length,
      site_config_keys: Object.keys(siteConfig).length
    },
    families: store.families || [],
    family_children: store.family_children || [],
    visit_feedbacks: store.visit_feedbacks || [],
    teacher_observations: store.teacher_observations || [],
    school_grades: store.school_grades || [],
    teacher_grade_assignments: store.teacher_grade_assignments || [],
    teacher_profiles: store.teacher_profiles || [],
    aspirational_letters: store.aspirational_letters || [],
    school_calendar_events: store.school_calendar_events || [],
    tuition_schedules: store.tuition_schedules || [],
    enquiries: store.enquiries || [],
    enquiry_events: store.enquiry_events || [],
    admissions_events: store.admissions_events || [],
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

  for (const fam of payload.families || []) {
    rows.push(
      [
        'family',
        fam.id,
        fam.reference_code,
        fam.parent_names,
        fam.email,
        fam.whatsapp_phone,
        fam.preferred_locale || 'en',
        fam.status || 'new',
        fam.created_at,
        {
          intentions: fam.intentions,
          tentative_visit_date: fam.tentative_visit_date,
          trial_start_date: fam.trial_start_date,
          trial_end_date: fam.trial_end_date,
          lot_lead_sent_at: fam.lot_lead_sent_at,
          admissions_alerts_halted: fam.admissions_alerts_halted,
          archive_reason: fam.archive_reason
        }
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const child of payload.family_children || []) {
    rows.push(
      [
        'family_child',
        child.id,
        child.family_id,
        child.child_name,
        child.birth_date,
        String(child.calculated_age_years ?? ''),
        'en|es',
        child.is_future_grade_waitlist ? 'waitlist' : 'active_grade',
        child.created_at || '',
        {
          estimated_grade_id: child.estimated_grade_id,
          assigned_grade_id: child.assigned_grade_id,
          estimated_grade_label: child.estimated_grade_label,
          allergies_dietary: child.allergies_dietary,
          student_background_notes: child.student_background_notes
        }
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const fb of payload.visit_feedbacks || []) {
    rows.push(
      [
        'visit_feedback',
        fb.id,
        fb.family_id,
        'family_feedback',
        fb.interested_in_trial ? 'trial:yes' : 'trial:no',
        fb.interested_in_lots ? 'lots:yes' : 'lots:no',
        'en|es',
        'submitted',
        fb.submitted_at,
        fb
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const obs of payload.teacher_observations || []) {
    rows.push(
      [
        'teacher_observation',
        obs.id,
        obs.family_id,
        obs.teacher_name,
        obs.child_id || '',
        '',
        'en|es',
        'submitted',
        obs.submitted_at,
        obs.observation_jsonb
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const grade of payload.school_grades || []) {
    const enName = (grade.translations_jsonb && grade.translations_jsonb.en && grade.translations_jsonb.en.name) || '';
    const esName = (grade.translations_jsonb && grade.translations_jsonb.es && grade.translations_jsonb.es.name) || '';
    rows.push(
      [
        'school_grade',
        grade.id,
        grade.slug,
        enName,
        esName,
        Array.isArray(grade.grade_levels) ? grade.grade_levels.join(';') : '',
        'en|es',
        grade.is_active !== false ? 'active' : 'inactive',
        grade.updated_at || '',
        grade
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const letter of payload.aspirational_letters || []) {
    rows.push(
      [
        'aspirational_letter',
        letter.id,
        `slot-${letter.slot_number}`,
        letter.festival_milestone || '',
        (letter.translations_jsonb && letter.translations_jsonb.en && letter.translations_jsonb.en.subject) || '',
        (letter.translations_jsonb && letter.translations_jsonb.es && letter.translations_jsonb.es.subject) || '',
        'en|es',
        letter.is_active !== false ? 'active' : 'inactive',
        letter.updated_at || '',
        { calendar_month: letter.calendar_month, send_cadence_days: letter.send_cadence_days }
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const ev of payload.school_calendar_events || []) {
    rows.push(
      [
        'school_calendar_event',
        ev.id,
        ev.event_category,
        (ev.translations_jsonb && ev.translations_jsonb.en && ev.translations_jsonb.en.title) || '',
        (ev.translations_jsonb && ev.translations_jsonb.es && ev.translations_jsonb.es.title) || '',
        `${ev.start_date}..${ev.end_date}`,
        'en|es',
        ev.visibility || 'public',
        ev.start_date,
        ev
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const ts of payload.tuition_schedules || []) {
    rows.push(
      [
        'tuition_schedule',
        ts.id,
        ts.grade_slug || ts.grade_id,
        String(ts.annual_tuition ?? ''),
        String(ts.semester_tuition ?? ''),
        String(ts.materials_fee ?? ''),
        'en|es',
        'active',
        ts.updated_at || '',
        { trial_fee: ts.trial_fee, currency: ts.currency, translations: ts.translations_jsonb }
      ]
        .map(csvEscape)
        .join(',')
    );
  }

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
