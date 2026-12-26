/**
 * RISE Waldorf School (crwaldorf.org) — Dynamic Grade Builder & Cutoff Engine
 * Allows Director Amanda in `/admin-hub/` Section 2 to:
 *  - Update the annual `Age Cutoff Date` (recalculating all prospect & waitlisted children)
 *  - Open new grades (e.g., Grade 7 / Grade 8)
 *  - Combine grades (e.g., Grade 1 + Grade 2 -> Grades 1–2)
 *  - Split combined grades into individual grades (Grades 1–2 -> Grade 1 & Grade 2)
 *  - Assign enrolled students and lead/specialty teachers across grades
 *
 * Governed by: FR-18, AD-3, AD-7, UX-DR15.
 */

'use strict';

const crypto = require('node:crypto');
const {
  isValidIsoDate,
  calculateAgeAtDate,
  recalculateAllChildren,
  DEFAULT_CUTOFF_DATE
} = require('./age-grade-calculator.js');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function normalizeTranslations(tr = {}) {
  const enName = String((tr.en && tr.en.name) || '').trim();
  const esName = String((tr.es && tr.es.name) || '').trim();
  if (!enName || !esName) return null;
  return {
    en: {
      name: enName,
      age_label: String((tr.en && tr.en.age_label) || '').trim(),
      description: String((tr.en && tr.en.description) || '').trim()
    },
    es: {
      name: esName,
      age_label: String((tr.es && tr.es.age_label) || '').trim(),
      description: String((tr.es && tr.es.description) || '').trim()
    }
  };
}

function updateAgeCutoffDate(store, newCutoffDate) {
  const clean = String(newCutoffDate || '').trim();
  if (!isValidIsoDate(clean)) {
    return {
      ok: false,
      code: 'INVALID_CUTOFF_DATE',
      message: 'Age cutoff date must be a valid YYYY-MM-DD date.'
    };
  }
  store.age_cutoff_date = clean;
  store.site_config = store.site_config || {};
  store.site_config.age_cutoff_date = clean;
  const recalculatedCount = recalculateAllChildren(store);
  return {
    ok: true,
    age_cutoff_date: clean,
    recalculated_children_count: recalculatedCount
  };
}

function createGrade(store, payload = {}) {
  store.school_grades = Array.isArray(store.school_grades) ? store.school_grades : [];
  store.tuition_schedules = Array.isArray(store.tuition_schedules) ? store.tuition_schedules : [];

  const translations = normalizeTranslations(payload.translations_jsonb);
  if (!translations) {
    return {
      ok: false,
      code: 'BILINGUAL_REQUIRED',
      message: 'Both EN and ES grade names are required.'
    };
  }

  const levels = Array.isArray(payload.grade_levels)
    ? payload.grade_levels.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 12)
    : [];
  if (levels.length === 0) {
    return {
      ok: false,
      code: 'INVALID_GRADE_LEVELS',
      message: 'At least one integer grade level (0–12) is required.'
    };
  }

  const minAge = Number(payload.min_age_years);
  const maxAge = Number(payload.max_age_years);
  if (!Number.isFinite(minAge) || !Number.isFinite(maxAge) || maxAge <= minAge) {
    return {
      ok: false,
      code: 'INVALID_AGE_RANGE',
      message: 'min_age_years and max_age_years must be numeric with max > min.'
    };
  }

  let slug = slugify(payload.slug || translations.en.name) || `grade-${levels.join('-')}`;
  if (store.school_grades.some((g) => g && g.slug === slug)) {
    slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
  }

  const nowIso = new Date().toISOString();
  const maxSort = store.school_grades.reduce((m, g) => Math.max(m, Number(g && g.sort_order) || 0), 0);
  const grade = {
    id: `grade-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    grade_levels: Array.from(new Set(levels)).sort((a, b) => a - b),
    min_age_years: minAge,
    max_age_years: maxAge,
    sort_order: Number(payload.sort_order) || maxSort + 1,
    is_active: true,
    translations_jsonb: translations,
    created_at: nowIso,
    updated_at: nowIso
  };
  store.school_grades.push(grade);

  // Create default tuition schedule row if tuition values supplied
  if (payload.annual_tuition !== undefined) {
    const annual = Number(payload.annual_tuition) || 4400;
    const semester = Number(payload.semester_tuition) || Math.round(annual / 2);
    const materials = Number(payload.materials_fee) || 420;
    const trial = Number(payload.trial_fee) || 150;
    store.tuition_schedules.push({
      id: `tuition-${grade.id}`,
      grade_id: grade.id,
      grade_slug: grade.slug,
      annual_tuition: annual,
      semester_tuition: semester,
      materials_fee: materials,
      trial_fee: trial,
      currency: store.currency || 'USD',
      sort_order: grade.sort_order,
      translations_jsonb: {
        en: {
          schedule_label: 'Mon–Fri · 8:00 a.m. – 2:00 p.m.',
          materials_description: 'Includes Main Lesson books and classroom materials.',
          trial_description: 'Two full days with snack & lunch provided by the school kitchen.',
          notes: ''
        },
        es: {
          schedule_label: 'Lun–Vie · 8:00 a. m. – 2:00 p. m.',
          materials_description: 'Incluye cuadernos de Clase Principal y materiales del aula.',
          trial_description: 'Dos días completos con merienda y almuerzo incluidos.',
          notes: ''
        }
      },
      updated_at: nowIso
    });
  }

  const recalculated = recalculateAllChildren(store);
  return { ok: true, grade, recalculated_children_count: recalculated };
}

function combineGrades(store, payload = {}) {
  store.school_grades = Array.isArray(store.school_grades) ? store.school_grades : [];
  store.family_children = Array.isArray(store.family_children) ? store.family_children : [];
  store.teacher_grade_assignments = Array.isArray(store.teacher_grade_assignments)
    ? store.teacher_grade_assignments
    : [];
  store.tuition_schedules = Array.isArray(store.tuition_schedules) ? store.tuition_schedules : [];

  const sourceIds = Array.from(new Set(Array.isArray(payload.source_grade_ids) ? payload.source_grade_ids : []));
  if (sourceIds.length < 2) {
    return {
      ok: false,
      code: 'NEED_TWO_GRADES',
      message: 'Select at least two active grades to combine.'
    };
  }

  const sources = sourceIds.map((id) => store.school_grades.find((g) => g && g.id === id && g.is_active !== false));
  if (sources.some((g) => !g)) {
    return {
      ok: false,
      code: 'GRADE_NOT_FOUND',
      message: 'One or more source grades were not found or are inactive.'
    };
  }

  const translations = normalizeTranslations(payload.translations_jsonb) || {
    en: {
      name: sources.map((g) => g.translations_jsonb.en.name).join(' + '),
      age_label: '',
      description: ''
    },
    es: {
      name: sources.map((g) => g.translations_jsonb.es.name).join(' + '),
      age_label: '',
      description: ''
    }
  };

  const mergedLevels = Array.from(
    new Set(sources.flatMap((g) => (Array.isArray(g.grade_levels) ? g.grade_levels : [])))
  ).sort((a, b) => a - b);
  const minAge = Math.min(...sources.map((g) => Number(g.min_age_years)));
  const maxAge = Math.max(...sources.map((g) => Number(g.max_age_years)));
  const sortOrder = Math.min(...sources.map((g) => Number(g.sort_order) || 100));

  let slug = slugify(payload.slug || translations.en.name) || `grades-${mergedLevels.join('-')}`;
  if (store.school_grades.some((g) => g && g.slug === slug)) {
    slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
  }

  const nowIso = new Date().toISOString();
  const combined = {
    id: `grade-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    grade_levels: mergedLevels,
    min_age_years: minAge,
    max_age_years: maxAge,
    sort_order: sortOrder,
    is_active: true,
    translations_jsonb: translations,
    created_at: nowIso,
    updated_at: nowIso
  };
  store.school_grades.push(combined);

  // Deactivate sources
  for (const s of sources) {
    s.is_active = false;
    s.updated_at = nowIso;
  }

  // Remap assigned children
  let remappedChildren = 0;
  for (const child of store.family_children) {
    if (child && sourceIds.includes(child.assigned_grade_id)) {
      child.assigned_grade_id = combined.id;
      remappedChildren += 1;
    }
  }

  // Remap teacher_grade_assignments without duplicates
  const teacherLeadMap = new Map();
  const keptAssignments = [];
  for (const a of store.teacher_grade_assignments) {
    if (!a) continue;
    if (sourceIds.includes(a.grade_id)) {
      const prev = teacherLeadMap.get(a.teacher_profile_id) || false;
      teacherLeadMap.set(a.teacher_profile_id, prev || Boolean(a.is_lead));
    } else {
      keptAssignments.push(a);
    }
  }
  for (const [teacherId, isLead] of teacherLeadMap.entries()) {
    keptAssignments.push({
      teacher_profile_id: teacherId,
      grade_id: combined.id,
      is_lead: isLead
    });
  }
  store.teacher_grade_assignments = keptAssignments;

  // Inherit first tuition schedule onto combined grade
  const baseTuition = store.tuition_schedules.find((t) => t && sourceIds.includes(t.grade_id));
  if (baseTuition) {
    store.tuition_schedules.push({
      ...JSON.parse(JSON.stringify(baseTuition)),
      id: `tuition-${combined.id}`,
      grade_id: combined.id,
      grade_slug: combined.slug,
      sort_order: combined.sort_order,
      updated_at: nowIso
    });
  }

  const recalculated = recalculateAllChildren(store);
  return {
    ok: true,
    combined_grade: combined,
    deactivated_grade_ids: sourceIds,
    remapped_children_count: remappedChildren,
    recalculated_children_count: recalculated
  };
}

function splitGrade(store, payload = {}) {
  store.school_grades = Array.isArray(store.school_grades) ? store.school_grades : [];
  store.family_children = Array.isArray(store.family_children) ? store.family_children : [];
  store.teacher_grade_assignments = Array.isArray(store.teacher_grade_assignments)
    ? store.teacher_grade_assignments
    : [];
  store.tuition_schedules = Array.isArray(store.tuition_schedules) ? store.tuition_schedules : [];

  const sourceId = payload.source_grade_id;
  const source = store.school_grades.find((g) => g && g.id === sourceId && g.is_active !== false);
  if (!source) {
    return { ok: false, code: 'GRADE_NOT_FOUND', message: 'Source grade not found or inactive.' };
  }

  const targetsInput = Array.isArray(payload.targets) ? payload.targets : [];
  if (targetsInput.length < 2) {
    return {
      ok: false,
      code: 'NEED_TWO_TARGETS',
      message: 'Splitting a grade requires at least two target grades.'
    };
  }

  const nowIso = new Date().toISOString();
  const createdGrades = [];
  const baseTuition = store.tuition_schedules.find((t) => t && t.grade_id === sourceId);

  for (let i = 0; i < targetsInput.length; i++) {
    const t = targetsInput[i];
    const tr = normalizeTranslations(t.translations_jsonb);
    if (!tr) {
      return {
        ok: false,
        code: 'BILINGUAL_REQUIRED',
        message: `Target grade #${i + 1} requires both EN and ES names.`
      };
    }
    const levels = Array.isArray(t.grade_levels)
      ? t.grade_levels.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 12)
      : [];
    const minAge = Number(t.min_age_years);
    const maxAge = Number(t.max_age_years);
    if (levels.length === 0 || !Number.isFinite(minAge) || !Number.isFinite(maxAge) || maxAge <= minAge) {
      return {
        ok: false,
        code: 'INVALID_TARGET_GRADE',
        message: `Target grade #${i + 1} has invalid grade_levels or age range.`
      };
    }

    let slug = slugify(t.slug || tr.en.name) || `grade-${levels.join('-')}`;
    if (
      store.school_grades.some((g) => g && g.slug === slug) ||
      createdGrades.some((g) => g.slug === slug)
    ) {
      slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
    }

    const newGrade = {
      id: `grade-${crypto.randomUUID().slice(0, 8)}`,
      slug,
      grade_levels: levels,
      min_age_years: minAge,
      max_age_years: maxAge,
      sort_order: (Number(source.sort_order) || 1) + i * 0.1,
      is_active: true,
      translations_jsonb: tr,
      created_at: nowIso,
      updated_at: nowIso
    };
    createdGrades.push(newGrade);
    store.school_grades.push(newGrade);

    if (baseTuition) {
      store.tuition_schedules.push({
        ...JSON.parse(JSON.stringify(baseTuition)),
        id: `tuition-${newGrade.id}`,
        grade_id: newGrade.id,
        grade_slug: newGrade.slug,
        sort_order: newGrade.sort_order,
        updated_at: nowIso
      });
    }
  }

  // Deactivate source grade
  source.is_active = false;
  source.updated_at = nowIso;

  // Remap assigned children by explicit map or age range
  const cutoffDate = store.age_cutoff_date || DEFAULT_CUTOFF_DATE;
  const explicitMap = payload.child_grade_map && typeof payload.child_grade_map === 'object'
    ? payload.child_grade_map
    : {};
  let remappedChildren = 0;

  for (const child of store.family_children) {
    if (!child || child.assigned_grade_id !== sourceId) continue;
    const explicitSlug = explicitMap[child.id];
    let target = explicitSlug
      ? createdGrades.find((g) => g.slug === explicitSlug || g.id === explicitSlug)
      : null;

    if (!target) {
      const age = calculateAgeAtDate(child.birth_date, cutoffDate);
      target =
        createdGrades.find((g, idx) =>
          idx === createdGrades.length - 1
            ? age >= g.min_age_years && age <= g.max_age_years
            : age >= g.min_age_years && age < g.max_age_years
        ) || createdGrades[0];
    }

    child.assigned_grade_id = target.id;
    remappedChildren += 1;
  }

  // Copy existing teacher assignments onto first split target (or all specified)
  const sourceAssignments = store.teacher_grade_assignments.filter((a) => a && a.grade_id === sourceId);
  store.teacher_grade_assignments = store.teacher_grade_assignments.filter((a) => a && a.grade_id !== sourceId);
  for (const a of sourceAssignments) {
    store.teacher_grade_assignments.push({
      teacher_profile_id: a.teacher_profile_id,
      grade_id: createdGrades[0].id,
      is_lead: Boolean(a.is_lead)
    });
  }

  const recalculated = recalculateAllChildren(store);
  return {
    ok: true,
    deactivated_grade_id: sourceId,
    created_grades: createdGrades,
    remapped_children_count: remappedChildren,
    recalculated_children_count: recalculated
  };
}

function assignChildToGrade(store, { child_id, grade_id }) {
  const child = (store.family_children || []).find((c) => c && c.id === child_id);
  if (!child) return { ok: false, code: 'CHILD_NOT_FOUND', message: 'Child record not found.' };

  if (grade_id === null || grade_id === '') {
    child.assigned_grade_id = null;
    return { ok: true, child };
  }

  const grade = (store.school_grades || []).find((g) => g && g.id === grade_id && g.is_active !== false);
  if (!grade) return { ok: false, code: 'GRADE_NOT_FOUND', message: 'Active grade not found.' };

  child.assigned_grade_id = grade.id;
  return { ok: true, child, grade };
}

function setTeacherGradeAssignment(store, { teacher_profile_id, grade_id, is_lead = false, remove = false }) {
  store.teacher_grade_assignments = Array.isArray(store.teacher_grade_assignments)
    ? store.teacher_grade_assignments
    : [];

  const teacher = (store.teacher_profiles || []).find((t) => t && t.id === teacher_profile_id);
  if (!teacher) return { ok: false, code: 'TEACHER_NOT_FOUND', message: 'Teacher profile not found.' };

  const grade = (store.school_grades || []).find((g) => g && g.id === grade_id);
  if (!grade) return { ok: false, code: 'GRADE_NOT_FOUND', message: 'Grade not found.' };

  store.teacher_grade_assignments = store.teacher_grade_assignments.filter(
    (a) => !(a && a.teacher_profile_id === teacher_profile_id && a.grade_id === grade_id)
  );

  if (!remove) {
    store.teacher_grade_assignments.push({
      teacher_profile_id,
      grade_id,
      is_lead: Boolean(is_lead)
    });
  }

  return { ok: true, assignments: store.teacher_grade_assignments };
}

module.exports = {
  updateAgeCutoffDate,
  createGrade,
  combineGrades,
  splitGrade,
  assignChildToGrade,
  setTeacherGradeAssignment
};
