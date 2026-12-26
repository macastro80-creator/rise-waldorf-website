/**
 * RISE Waldorf School (crwaldorf.org) — Age & Grade Calculator
 * Zero-dependency domain module computing each child's exact age against
 * `site_config.age_cutoff_date` and mapping them to an active `school_grades`
 * row or flagging them as `Future Grade / Age Waitlist` (FR-12, FR-16, FR-18, NFR-3).
 */

'use strict';

const DEFAULT_CUTOFF_DATE = '2026-08-31';

const WAITLIST_LABEL = {
  en: 'Future Grade / Age Waitlist',
  es: 'Grado Futuro / Lista de Espera por Edad'
};

/**
 * Validates that `str` is a strict `YYYY-MM-DD` real calendar date.
 */
function isValidIsoDate(str) {
  if (typeof str !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Parses a validated ISO date (`YYYY-MM-DD`) into `{ year, month, day }`.
 */
function parseIsoDate(isoDate) {
  const [year, month, day] = isoDate.trim().split('-').map(Number);
  return { year, month, day };
}

/**
 * Calculates exact age in years as of `cutoffDateIso`, rounded to 1 decimal place
 * (whole completed years + fractional progress toward the next birthday).
 */
function calculateAgeAtDate(birthDateIso, cutoffDateIso = DEFAULT_CUTOFF_DATE) {
  if (!isValidIsoDate(birthDateIso) || !isValidIsoDate(cutoffDateIso)) {
    return null;
  }

  const birth = parseIsoDate(birthDateIso);
  const cutoff = parseIsoDate(cutoffDateIso);

  const birthUtc = Date.UTC(birth.year, birth.month - 1, birth.day);
  const cutoffUtc = Date.UTC(cutoff.year, cutoff.month - 1, cutoff.day);

  if (cutoffUtc < birthUtc) {
    const diffDays = (cutoffUtc - birthUtc) / 86400000;
    return Number((diffDays / 365.25).toFixed(1));
  }

  let wholeYears = cutoff.year - birth.year;
  let lastBirthdayYear = cutoff.year;

  const hadBirthdayThisYear =
    cutoff.month > birth.month ||
    (cutoff.month === birth.month && cutoff.day >= birth.day);

  if (!hadBirthdayThisYear) {
    wholeYears -= 1;
    lastBirthdayYear = cutoff.year - 1;
  }

  const lastBirthdayUtc = Date.UTC(
    lastBirthdayYear,
    birth.month - 1,
    Math.min(birth.day, new Date(Date.UTC(lastBirthdayYear, birth.month, 0)).getUTCDate())
  );
  const nextBirthdayYear = lastBirthdayYear + 1;
  const nextBirthdayUtc = Date.UTC(
    nextBirthdayYear,
    birth.month - 1,
    Math.min(birth.day, new Date(Date.UTC(nextBirthdayYear, birth.month, 0)).getUTCDate())
  );

  const yearSpanMs = Math.max(nextBirthdayUtc - lastBirthdayUtc, 1);
  const fraction = Math.max(0, Math.min((cutoffUtc - lastBirthdayUtc) / yearSpanMs, 0.9999));

  return Number((wholeYears + fraction).toFixed(1));
}

/**
 * Assigns an estimated active grade from `schoolGrades` or marks the child as
 * `is_future_grade_waitlist = true` when outside all active grade age ranges.
 */
function assignEstimatedGrade(
  birthDateIso,
  cutoffDateIso = DEFAULT_CUTOFF_DATE,
  schoolGrades = []
) {
  const age = calculateAgeAtDate(birthDateIso, cutoffDateIso);
  const activeGrades = (Array.isArray(schoolGrades) ? schoolGrades : [])
    .filter((g) => g && g.is_active !== false)
    .slice()
    .sort((a, b) => (Number(a.sort_order) || 100) - (Number(b.sort_order) || 100));

  if (age === null || activeGrades.length === 0) {
    return {
      calculated_age_years: age,
      estimated_grade_id: null,
      estimated_grade_slug: null,
      estimated_grade_label: { ...WAITLIST_LABEL },
      is_future_grade_waitlist: true
    };
  }

  let matched = null;
  for (let i = 0; i < activeGrades.length; i++) {
    const grade = activeGrades[i];
    const minAge = Number(grade.min_age_years);
    const maxAge = Number(grade.max_age_years);
    const isLast = i === activeGrades.length - 1;
    if (!Number.isFinite(minAge) || !Number.isFinite(maxAge)) continue;

    if (age >= minAge && (isLast ? age <= maxAge : age < maxAge)) {
      matched = grade;
      break;
    }
  }

  if (!matched) {
    return {
      calculated_age_years: age,
      estimated_grade_id: null,
      estimated_grade_slug: null,
      estimated_grade_label: { ...WAITLIST_LABEL },
      is_future_grade_waitlist: true
    };
  }

  const tr = matched.translations_jsonb || {};
  return {
    calculated_age_years: age,
    estimated_grade_id: matched.id,
    estimated_grade_slug: matched.slug || null,
    estimated_grade_label: {
      en: (tr.en && tr.en.name) || matched.slug || '',
      es: (tr.es && tr.es.name) || (tr.en && tr.en.name) || matched.slug || ''
    },
    is_future_grade_waitlist: false
  };
}

/**
 * Computes initial `next_alert_at` anchored to `14:15 America/Costa_Rica` (UTC-6 -> 20:15Z)
 * on `tentativeVisitDate`, or `createdAtIso + 72 hours` when no date is supplied.
 */
function computeInitialNextAlertAt(tentativeVisitDate, createdAtIso) {
  if (isValidIsoDate(tentativeVisitDate)) {
    return `${tentativeVisitDate.trim()}T20:15:00.000Z`;
  }
  const baseMs = createdAtIso ? Date.parse(createdAtIso) : Date.now();
  const safeMs = Number.isFinite(baseMs) ? baseMs : Date.now();
  return new Date(safeMs + 72 * 3600 * 1000).toISOString();
}

/**
 * Recalculates age and estimated grade across all `store.family_children` rows.
 */
function recalculateAllChildren(store) {
  if (!store || !Array.isArray(store.family_children)) return 0;
  const cutoffDate =
    store.age_cutoff_date ||
    (store.site_config && store.site_config.age_cutoff_date) ||
    DEFAULT_CUTOFF_DATE;
  const grades = Array.isArray(store.school_grades) ? store.school_grades : [];
  let updated = 0;

  for (const child of store.family_children) {
    if (!child || !isValidIsoDate(child.birth_date)) continue;
    const result = assignEstimatedGrade(child.birth_date, cutoffDate, grades);
    child.calculated_age_years = result.calculated_age_years;
    child.estimated_grade_id = result.estimated_grade_id;
    child.estimated_grade_slug = result.estimated_grade_slug;
    child.estimated_grade_label = result.estimated_grade_label;
    child.is_future_grade_waitlist = result.is_future_grade_waitlist;
    updated += 1;
  }

  return updated;
}

module.exports = {
  DEFAULT_CUTOFF_DATE,
  WAITLIST_LABEL,
  isValidIsoDate,
  calculateAgeAtDate,
  assignEstimatedGrade,
  computeInitialNextAlertAt,
  recalculateAllChildren
};
