/**
 * RISE Waldorf School (crwaldorf.org) — Dynamic Slot Hydrator
 * Zero-dependency server-side HTML hydration for locked templates (AD-1, AD-3, AD-7).
 *
 * Hydrates:
 *  - Chapter 3 (`teacher_profiles`): active rows sorted by `sort_order`
 *  - Chapter 4 (`public_calendar_events`): rows strictly filtered to `visibility === 'public'`
 *  - Chapter 5 (`tuition_schedules`): active `school_grades` joined with `tuition_schedules`
 *    plus `trial_fee.amount` / `trial_fee.description` single slots.
 *
 * Security invariants:
 *  - Strips `<script>...</script>`, `<style>...</style>`, inline `style="..."`, and `on*=` handlers.
 *  - HTML-escapes all dynamic text values before inserting into cloned `<template data-slot-item>` markup.
 */

'use strict';

const CALENDAR_META = {
  academic_term: {
    icon: '&#127807;',
    label: {
      en: 'Active Class Weeks',
      es: 'Semanas de Clases Activas'
    }
  },
  festival: {
    icon: '&#11088;',
    label: {
      en: 'Community Festival',
      es: 'Festival Comunitario'
    }
  },
  holiday_break: {
    icon: '&#9208;',
    label: {
      en: 'School Closed · No Visits',
      es: 'Escuela Cerrada · Sin Visitas'
    }
  },
  community: {
    icon: '&#127807;',
    label: {
      en: 'Community Gathering',
      es: 'Encuentro Comunitario'
    }
  },
  field_trip: {
    icon: '&#128694;',
    label: {
      en: 'Field Trip',
      es: 'Excursión'
    }
  }
};

const MONTHS_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];
const MONTHS_ES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic'
];

function stripUnsafeMarkup(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

function sanitizeText(value) {
  if (value === null || value === undefined) return '';
  return stripUnsafeMarkup(value).replace(/<[^>]*>/g, '').trim();
}

function escapeHtml(value) {
  return sanitizeText(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
  const cleaned = sanitizeText(value);
  if (/^\s*javascript:/i.test(cleaned)) return '';
  return cleaned
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatCurrency(amount, currency = 'USD') {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '';
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
  return `$${formatted} ${currency}`;
}

function formatDateSingle(isoDate, locale) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return sanitizeText(isoDate);
  const [y, m, d] = isoDate.split('-').map(Number);
  const monthNames = locale === 'es' ? MONTHS_ES : MONTHS_EN;
  const mon = monthNames[m - 1] || String(m);
  return locale === 'es' ? `${d} ${mon} ${y}` : `${mon} ${d}, ${y}`;
}

function formatDateRange(startDate, endDate, locale) {
  if (!startDate) return '';
  if (!endDate || endDate === startDate) {
    return formatDateSingle(startDate, locale);
  }
  return `${formatDateSingle(startDate, locale)} – ${formatDateSingle(endDate, locale)}`;
}

/**
 * Find the matching closing tag index for a container element starting at `openTagEnd`.
 */
function findMatchingCloseTag(html, tagName, openTagEnd) {
  const tagRegex = new RegExp(`<(/?)${tagName}\\b[^>]*>`, 'gi');
  tagRegex.lastIndex = openTagEnd;
  let depth = 1;
  let match;
  while ((match = tagRegex.exec(html)) !== null) {
    const isClose = match[1] === '/';
    const isSelfClosing = /\/>\s*$/.test(match[0]);
    if (isClose) {
      depth -= 1;
      if (depth === 0) {
        return { closeStart: match.index, closeEnd: match.index + match[0].length };
      }
    } else if (!isSelfClosing) {
      depth += 1;
    }
  }
  return null;
}

function replaceSlotList(html, listName, renderItemsFn) {
  const openRegex = new RegExp(
    `<([a-z0-9]+)\\b[^>]*\\bdata-slot-list=["']${listName}["'][^>]*>`,
    'i'
  );
  const openMatch = openRegex.exec(html);
  if (!openMatch) return html;

  const tagName = openMatch[1];
  const openTagEnd = openMatch.index + openMatch[0].length;
  const bounds = findMatchingCloseTag(html, tagName, openTagEnd);
  if (!bounds) return html;

  const innerHtml = html.slice(openTagEnd, bounds.closeStart);
  const tplMatch = innerHtml.match(
    /<template\b[^>]*\bdata-slot-item\b[^>]*>([\s\S]*?)<\/template>/i
  );
  if (!tplMatch) return html;

  const templateMarkup = tplMatch[1];
  const templateBlock = tplMatch[0];
  const renderedItems = renderItemsFn(templateMarkup);
  const nextInner = `\n${templateBlock}\n${renderedItems}\n`;
  return html.slice(0, openTagEnd) + nextInner + html.slice(bounds.closeStart);
}

function setElementContentByField(markup, fieldName, htmlValue) {
  const re = new RegExp(
    `(<([a-z0-9]+)\\b[^>]*\\bdata-slot-field=["']${fieldName}["'][^>]*>)([\\s\\S]*?)(</\\2>)`,
    'i'
  );
  return markup.replace(re, (_match, openTag, _tagName, _inner, closeTag) => `${openTag}${htmlValue}${closeTag}`);
}

function setElementAttr(markup, fieldName, attrName, attrValue) {
  const re = new RegExp(
    `(<[a-z0-9]+\\b[^>]*\\bdata-slot-field=["']${fieldName}["'][^>]*\\b${attrName}=)(["'])[^"']*\\2`,
    'i'
  );
  if (re.test(markup)) {
    return markup.replace(re, (_match, prefix) => `${prefix}"${attrValue}"`);
  }
  const tagRe = new RegExp(
    `(<[a-z0-9]+\\b[^>]*\\bdata-slot-field=["']${fieldName}["'][^>]*)(\\/?>)`,
    'i'
  );
  return markup.replace(tagRe, (_match, prefix, close) => `${prefix} ${attrName}="${attrValue}"${close}`);
}

function setSingleDataSlot(html, slotName, htmlValue) {
  const re = new RegExp(
    `(<([a-z0-9]+)\\b[^>]*\\bdata-slot=["']${slotName.replace(/\./g, '\\.')}["'][^>]*>)([\\s\\S]*?)(</\\2>)`,
    'i'
  );
  return html.replace(re, (_match, openTag, _tagName, _inner, closeTag) => `${openTag}${htmlValue}${closeTag}`);
}

function renderTeacherProfiles(templateMarkup, store, locale) {
  const teachers = Array.isArray(store.teacher_profiles) ? store.teacher_profiles : [];
  const active = teachers
    .filter((t) => t && t.is_active === true)
    .slice()
    .sort((a, b) => (Number(a.sort_order) || 100) - (Number(b.sort_order) || 100));

  return active
    .map((teacher) => {
      const tr =
        (teacher.translations_jsonb && teacher.translations_jsonb[locale]) ||
        (teacher.translations_jsonb && teacher.translations_jsonb.en) ||
        {};
      const displayName = teacher.full_name || teacher.name || '';
      const roleTitle = tr.role_title || tr.role || '';
      const training = tr.training || tr.credentials || tr.bio || '';
      const origin = tr.origin || '';
      const inspiration = tr.inspiration || '';
      const quote = tr.quote || tr.voice_quote || '';
      const photoUrl = teacher.photo_url || '/assets/images/teacher-elena.svg';
      const photoAlt = tr.photo_alt || displayName;
      const slug = escapeAttr(teacher.slug || teacher.id || '');
      const idAttr = escapeAttr(teacher.id || '');

      let item = templateMarkup;
      item = item.replace(
        /(<article\b[^>]*)(>)/i,
        `$1 id="teacher-${slug}" data-teacher-id="${idAttr}"$2`
      );
      item = setElementAttr(item, 'photo', 'src', escapeAttr(photoUrl));
      item = setElementAttr(item, 'photo', 'alt', escapeAttr(photoAlt));
      item = setElementContentByField(item, 'role_title', escapeHtml(roleTitle));
      item = setElementContentByField(item, 'role', escapeHtml(roleTitle));
      item = setElementContentByField(item, 'name', escapeHtml(displayName));
      item = setElementContentByField(item, 'training', escapeHtml(training));
      item = setElementContentByField(item, 'origin', escapeHtml(origin));
      item = setElementContentByField(item, 'inspiration', escapeHtml(inspiration));
      item = setElementContentByField(
        item,
        'quote',
        quote ? `&ldquo;${escapeHtml(quote)}&rdquo;` : ''
      );
      item = setElementContentByField(item, 'bio', escapeHtml(training));
      return stripUnsafeMarkup(item).trim();
    })
    .join('\n\n');
}

function renderCalendarEvents(templateMarkup, store, locale) {
  const events = Array.isArray(store.school_calendar_events)
    ? store.school_calendar_events
    : [];
  const publicEvents = events
    .filter((ev) => ev && ev.visibility === 'public')
    .slice()
    .sort((a, b) => String(a.start_date || '').localeCompare(String(b.start_date || '')));

  return publicEvents
    .map((ev) => {
      const cat = CALENDAR_META[ev.event_category] ? ev.event_category : 'academic_term';
      const meta = CALENDAR_META[cat];
      const tr =
        (ev.translations_jsonb && ev.translations_jsonb[locale]) ||
        (ev.translations_jsonb && ev.translations_jsonb.en) ||
        {};
      const datesText = formatDateRange(ev.start_date, ev.end_date, locale);
      const badgeHtml = `<span aria-hidden="true">${meta.icon}</span> <span>${escapeHtml(meta.label[locale] || meta.label.en)}</span>`;

      let item = templateMarkup;
      item = item.replace(
        /<article\b([^>]*)class=(["'])([^"']*)\2/i,
        `<article$1class="$3 rws-calendar-card--${cat}" data-calendar-category="${cat}" data-event-id="${escapeAttr(ev.id || '')}"`
      );
      item = setElementContentByField(item, 'category_badge', badgeHtml);
      item = setElementContentByField(item, 'dates', escapeHtml(datesText));
      item = setElementContentByField(item, 'title', escapeHtml(tr.title || ''));
      item = setElementContentByField(item, 'description', escapeHtml(tr.description || ''));
      item = setElementContentByField(item, 'location_label', escapeHtml(tr.location_label || ''));
      return stripUnsafeMarkup(item).trim();
    })
    .join('\n\n');
}

function renderTuitionSchedules(templateMarkup, store, locale) {
  const grades = Array.isArray(store.school_grades) ? store.school_grades : [];
  const schedules = Array.isArray(store.tuition_schedules) ? store.tuition_schedules : [];

  const gradeById = new Map();
  const gradeBySlug = new Map();
  for (const g of grades) {
    if (!g) continue;
    gradeById.set(g.id, g);
    if (g.slug) gradeBySlug.set(g.slug, g);
  }

  const joined = schedules
    .map((s) => {
      const grade = gradeById.get(s.grade_id) || gradeBySlug.get(s.grade_slug);
      if (!grade || grade.is_active === false) return null;
      return { schedule: s, grade };
    })
    .filter(Boolean)
    .sort((a, b) => (Number(a.grade.sort_order) || 100) - (Number(b.grade.sort_order) || 100));

  return joined
    .map(({ schedule, grade }) => {
      const gTr =
        (grade.translations_jsonb && grade.translations_jsonb[locale]) ||
        (grade.translations_jsonb && grade.translations_jsonb.en) ||
        {};
      const sTr =
        (schedule.translations_jsonb && schedule.translations_jsonb[locale]) ||
        (schedule.translations_jsonb && schedule.translations_jsonb.en) ||
        {};
      const currency = schedule.currency || 'USD';
      const gradeName = escapeHtml(gTr.name || grade.slug || '');
      const ageLabel = escapeHtml(gTr.age_label || '');
      const schedLabel = escapeHtml(sTr.schedule_label || '');
      const materialsDesc = escapeHtml(sTr.materials_description || '');
      const notes = escapeHtml(sTr.notes || '');

      let item = templateMarkup;
      item = item.replace(
        /<tr\b([^>]*)>/i,
        `<tr$1 data-grade-slug="${escapeAttr(grade.slug || '')}">`
      );
      item = setElementContentByField(
        item,
        'grade_name',
        `<span class="rws-tuition-card-table__grade">${gradeName}</span>` +
          (ageLabel ? `<span class="rws-tuition-card-table__meta">${ageLabel}</span>` : '') +
          (schedLabel ? `<span class="rws-tuition-card-table__meta">${schedLabel}</span>` : '')
      );
      item = setElementContentByField(
        item,
        'annual_tuition',
        `<span class="rws-tuition-card-table__amount">${escapeHtml(formatCurrency(schedule.annual_tuition, currency))}</span>`
      );
      item = setElementContentByField(
        item,
        'semester_tuition',
        `<span class="rws-tuition-card-table__amount">${escapeHtml(formatCurrency(schedule.semester_tuition, currency))}</span>`
      );
      item = setElementContentByField(
        item,
        'materials_fee',
        `<span class="rws-tuition-card-table__amount">${escapeHtml(formatCurrency(schedule.materials_fee, currency))}</span>` +
          (materialsDesc ? `<span class="rws-tuition-card-table__meta">${materialsDesc}</span>` : '')
      );
      item = setElementContentByField(item, 'notes', notes);
      return stripUnsafeMarkup(item).trim();
    })
    .join('\n');
}

function hydratePageHtml(rawHtml, options = {}) {
  const { pageKey = '', locale = 'en', store = {} } = options;
  let html = rawHtml;

  if (pageKey === 'our-teachers' || html.includes('data-slot-list="teacher_profiles"')) {
    html = replaceSlotList(html, 'teacher_profiles', (tpl) =>
      renderTeacherProfiles(tpl, store, locale)
    );
  }

  if (
    pageKey === 'rise-community' ||
    pageKey === 'visit' ||
    html.includes('data-slot-list="public_calendar_events"')
  ) {
    html = replaceSlotList(html, 'public_calendar_events', (tpl) =>
      renderCalendarEvents(tpl, store, locale)
    );
  }

  if (
    pageKey === 'admissions-tuition' ||
    html.includes('data-slot-list="tuition_schedules"')
  ) {
    html = replaceSlotList(html, 'tuition_schedules', (tpl) =>
      renderTuitionSchedules(tpl, store, locale)
    );

    const summary = store.trial_fee_summary;
    if (summary) {
      const tr =
        (summary.translations_jsonb && summary.translations_jsonb[locale]) ||
        (summary.translations_jsonb && summary.translations_jsonb.en) ||
        {};
      const formatted = summary.formatted || formatCurrency(summary.amount, store.currency || 'USD');
      html = setSingleDataSlot(html, 'trial_fee.amount', escapeHtml(formatted));
      if (tr.title) {
        html = setSingleDataSlot(html, 'trial_fee.title', escapeHtml(tr.title));
      }
      if (tr.description) {
        html = setSingleDataSlot(html, 'trial_fee.description', escapeHtml(tr.description));
      }
    }
  }

  return html;
}

module.exports = {
  sanitizeText,
  stripUnsafeMarkup,
  escapeHtml,
  formatCurrency,
  formatDateRange,
  hydratePageHtml
};
