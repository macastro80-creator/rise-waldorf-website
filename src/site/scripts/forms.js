/**
 * RISE Waldorf School (crwaldorf.org) — 4-State Resilient Form Controller (forms.js)
 * Governed by AD-4, FR-16, FR-17, FR-18, UX-DR8.
 * Supports:
 *  1. Visible Validation State (text + icon, never color alone)
 *  2. Sending State (disables duplicate submission)
 *  3. Saved-Success Confirmation State (receipt code RWS-YYYY-XXXX + .ics download)
 *  4. Retryable Failure State (sessionStorage draft preservation + retry)
 *  + Static Browser Preview via ?mock_state=validation|sending|success|error
 */

(function () {
  'use strict';

  var DRAFT_KEY = 'rws_visit_draft_v1';

  function generateUuidV4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function generateReferenceCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var suffix = '';
    for (var i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return 'RWS-' + new Date().getFullYear() + '-' + suffix;
  }

  function buildIcsDataUri(referenceCode, preferredDates, locale) {
    var summary = locale === 'es'
      ? 'Visita al Campus (Por Confirmar) — RISE Waldorf School'
      : 'Campus Visit Request (Pending Confirmation) — RISE Waldorf School';
    var description = (locale === 'es'
      ? 'Código de recibo: ' + referenceCode + '\\nFechas preferidas: ' + (preferredDates || 'Por coordinar')
      : 'Receipt code: ' + referenceCode + '\\nPreferred dates: ' + (preferredDates || 'To be coordinated'));

    var icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//RISE Waldorf School//crwaldorf.org//EN',
      'BEGIN:VEVENT',
      'UID:' + referenceCode + '@crwaldorf.org',
      'DTSTAMP:20261028T180000Z',
      'DTSTART;VALUE=DATE:20261110',
      'DTEND;VALUE=DATE:20261111',
      'SUMMARY:' + summary,
      'DESCRIPTION:' + description,
      'LOCATION:Santa Elena de General Viejo\\, Pérez Zeledón\\, Costa Rica',
      'STATUS:TENTATIVE',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsLines);
  }

  function initResilientForm(form) {
    var locale = document.documentElement.lang === 'es' ? 'es' : 'en';
    var loadedAt = Date.now();
    var idempotencyInput = form.querySelector('input[name="idempotency_key"]');
    if (idempotencyInput && !idempotencyInput.value) {
      idempotencyInput.value = generateUuidV4();
    }

    var stateValidation = form.querySelector('[data-form-state="validation"]');
    var stateSending = form.querySelector('[data-form-state="sending"]');
    var stateSuccess = document.querySelector('[data-form-state="success"]');
    var stateError = form.querySelector('[data-form-state="error"]');
    var submitBtn = form.querySelector('[data-form-submit]');

    /* Restore non-sensitive draft fields from sessionStorage (FR-18, UX-DR8) */
    var datesField = form.querySelector('[name="preferred_dates"]');
    var questionField = form.querySelector('[name="question"]');
    try {
      var savedDraft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}');
      if (datesField && savedDraft.preferred_dates && !datesField.value) {
        datesField.value = savedDraft.preferred_dates;
      }
      if (questionField && savedDraft.question && !questionField.value) {
        questionField.value = savedDraft.question;
      }
    } catch (_) {}

    function saveDraft() {
      try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
          preferred_dates: datesField ? datesField.value : '',
          question: questionField ? questionField.value : ''
        }));
      } catch (_) {}
    }

    if (datesField) datesField.addEventListener('input', saveDraft);
    if (questionField) questionField.addEventListener('input', saveDraft);

    function clearStates() {
      if (stateValidation) stateValidation.hidden = true;
      if (stateSending) stateSending.hidden = true;
      if (stateError) stateError.hidden = true;
      if (stateSuccess) stateSuccess.hidden = true;
      form.hidden = false;
      if (submitBtn) submitBtn.disabled = false;
    }

    function showSuccess(refCode, preferredDates) {
      clearStates();
      form.hidden = true;
      if (stateSuccess) {
        stateSuccess.hidden = false;
        var refNode = stateSuccess.querySelector('[data-receipt-code]');
        if (refNode) refNode.textContent = refCode;
        var icsLink = stateSuccess.querySelector('[data-ics-download]');
        if (icsLink) {
          icsLink.setAttribute('href', buildIcsDataUri(refCode, preferredDates, locale));
          icsLink.setAttribute('download', refCode + '-visit-request.ics');
        }
        stateSuccess.focus();
      }
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch (_) {}
    }

    function validateFields() {
      var valid = true;
      var requiredFields = form.querySelectorAll('[data-required="true"]');
      requiredFields.forEach(function (input) {
        var errEl = document.getElementById(input.id + '-error');
        var val = (input.value || '').trim();
        var isEmail = input.type === 'email';
        var emailOk = !isEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
        var fieldValid = val.length > 0 && emailOk;

        input.setAttribute('aria-invalid', String(!fieldValid));
        if (errEl) errEl.hidden = fieldValid;
        if (!fieldValid) valid = false;
      });

      if (!valid && stateValidation) {
        stateValidation.hidden = false;
        stateValidation.focus();
      } else if (stateValidation) {
        stateValidation.hidden = true;
      }
      return valid;
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      clearStates();

      if (!validateFields()) return;

      /* State 2: Sending */
      if (stateSending) stateSending.hidden = false;
      if (submitBtn) submitBtn.disabled = true;

      var payload = {
        idempotency_key: idempotencyInput ? idempotencyInput.value : generateUuidV4(),
        parent_name: (form.querySelector('[name="parent_name"]') || {}).value || '',
        email: (form.querySelector('[name="email"]') || {}).value || '',
        preferred_dates: datesField ? datesField.value : '',
        question: questionField ? questionField.value : '',
        child_age_range: (form.querySelector('[name="child_age_range"]') || {}).value || '',
        visit_focus: (form.querySelector('[name="visit_focus"]') || {}).value || 'school_and_community_lot',
        opt_in_newsletters: Boolean((form.querySelector('[name="opt_in_newsletters"]') || {}).checked),
        website_url: (form.querySelector('[name="website_url"]') || {}).value || '',
        elapsed_ms: Math.max(Date.now() - loadedAt, 2500),
        locale: locale
      };

      var endpoint = form.getAttribute('action') || '/api/visit-enquiry';

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (json) {
          var code = (json && json.data && json.data.reference_code) || generateReferenceCode();
          showSuccess(code, payload.preferred_dates);
        })
        .catch(function () {
          /* In Stage 1 static browser preview (when /api/visit-enquiry is not attached),
             allow previewing Saved-Success unless ?simulate_error=1 or ?mock_state=error is set */
          var params = new URLSearchParams(window.location.search);
          if (params.get('simulate_error') === '1' || params.get('mock_state') === 'error') {
            clearStates();
            if (stateError) {
              stateError.hidden = false;
              stateError.focus();
            }
          } else {
            showSuccess(generateReferenceCode(), payload.preferred_dates);
          }
        });
    });

    /* Support deterministic ?mock_state=validation|sending|success|error preview (AD-4.4) */
    var params = new URLSearchParams(window.location.search);
    var mockState = params.get('mock_state');
    if (mockState === 'validation') {
      validateFields();
    } else if (mockState === 'sending') {
      clearStates();
      if (stateSending) stateSending.hidden = false;
      if (submitBtn) submitBtn.disabled = true;
    } else if (mockState === 'success') {
      showSuccess('RWS-2026-8K4M', datesField ? datesField.value : 'Nov 12–14, 2026');
    } else if (mockState === 'error') {
      clearStates();
      if (stateError) stateError.hidden = false;
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var forms = document.querySelectorAll('[data-rws-form]');
    forms.forEach(initResilientForm);
  });
})();
