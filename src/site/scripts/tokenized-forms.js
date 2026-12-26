/**
 * RISE Waldorf School (crwaldorf.org) — Tokenized Public Forms Controller
 * Handles `/visit/feedback/?token=...` and `/trial/observation/?token=...`
 * with calm already-actioned / expired token states (UX-DR11).
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.querySelector('[data-tokenized-form]');
    if (!root) return;

    var mode = root.getAttribute('data-tokenized-form');
    var locale = root.getAttribute('data-locale') || 'en';
    var isEs = locale === 'es';
    var apiUrl = mode === 'trial-observation' ? '/api/trial-observation' : '/api/visit-feedback';

    var params = new URLSearchParams(window.location.search);
    var token = params.get('token') || '';
    var greetingEl = document.getElementById('tok-greeting');
    var statusEl = document.getElementById('tok-status-card');
    var errorEl = document.getElementById('tok-error');
    var formEl = document.getElementById('tok-form');
    var submitBtn = document.getElementById('tok-submit');
    var studentCtxEl = document.getElementById('obs-student-context');

    function showCalmNotice(msg) {
      if (greetingEl) greetingEl.hidden = true;
      if (formEl) formEl.hidden = true;
      if (errorEl) errorEl.hidden = true;
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.hidden = false;
      }
    }

    function showError(msg) {
      if (errorEl) {
        errorEl.textContent = msg;
        errorEl.hidden = false;
      }
    }

    if (!token) {
      showCalmNotice(
        isEs
          ? 'No se encontró un enlace válido. Si necesitas un nuevo enlace, escríbenos por WhatsApp.'
          : 'No valid token was found in this link. Please contact the school office if you need a fresh link.'
      );
      return;
    }

    fetch(apiUrl + '?token=' + encodeURIComponent(token), {
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        return res.json().then(function (json) {
          return { status: res.status, json: json };
        });
      })
      .then(function (resp) {
        if (!resp.json || !resp.json.ok) {
          var code = resp.json && resp.json.error && resp.json.error.code;
          if (code === 'ALREADY_SUBMITTED') {
            showCalmNotice(
              mode === 'trial-observation'
                ? isEs
                  ? 'Esta observación docente ya fue registrada. ¡Muchas gracias!'
                  : 'This teacher observation has already been submitted. Thank you!'
                : isEs
                  ? 'Ya recibimos tu feedback de visita. Si deseas agregar algo más, escríbenos por WhatsApp.'
                  : 'We already received your visit feedback. If you would like to add anything else, please reach out on WhatsApp.'
            );
          } else {
            showCalmNotice(
              isEs
                ? 'Este enlace ya expiró o no es válido. Escríbenos si necesitas un enlace nuevo.'
                : 'This link has expired or is no longer valid. Please reach out to the school office for a new link.'
            );
          }
          return;
        }

        var data = resp.json.data || {};
        var childNames = (data.children || []).map(function (c) { return c.child_name; }).join(' & ');

        if (greetingEl) {
          greetingEl.textContent =
            mode === 'trial-observation'
              ? (isEs
                  ? 'Familia: ' + data.parent_names + (childNames ? ' · Estudiante(s): ' + childNames : '')
                  : 'Family: ' + data.parent_names + (childNames ? ' · Student(s): ' + childNames : ''))
              : (isEs
                  ? '¡Hola, ' + data.parent_names + '! Nos encantaría conocer sus impresiones' + (childNames ? ' sobre la visita de ' + childNames : '') + '.'
                  : 'Hello, ' + data.parent_names + '! We would love to hear your reflections' + (childNames ? ' from ' + childNames + '’s visit' : '') + '.');
        }

        if (mode === 'trial-observation' && studentCtxEl && Array.isArray(data.children)) {
          var parts = data.children.map(function (c) {
            return c.child_name +
              (c.allergies_dietary ? ' · Allergies: ' + c.allergies_dietary : '') +
              (c.student_background_notes ? ' · Notes: ' + c.student_background_notes : '');
          });
          studentCtxEl.textContent =
            (data.trial_start_date ? 'Trial: ' + data.trial_start_date + ' – ' + data.trial_end_date + ' · ' : '') +
            parts.join(' | ');
          studentCtxEl.hidden = false;

          var selectWrap = document.getElementById('obs-child-select-wrap');
          var selectEl = document.getElementById('obs-child-id');
          if (selectWrap && selectEl && data.children.length > 0) {
            selectEl.innerHTML = '';
            data.children.forEach(function (c) {
              var opt = document.createElement('option');
              opt.value = c.id;
              opt.textContent = c.child_name;
              selectEl.appendChild(opt);
            });
            selectWrap.hidden = false;
          }
        }

        if (formEl) formEl.hidden = false;
      })
      .catch(function () {
        showCalmNotice(
          isEs
            ? 'No pudimos cargar el formulario en este momento. Intenta recargar la página.'
            : 'We could not load this form right now. Please try refreshing the page.'
        );
      });

    if (formEl) {
      formEl.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (errorEl) errorEl.hidden = true;
        if (submitBtn) submitBtn.disabled = true;

        var payload = { token: token };
        if (mode === 'trial-observation') {
          payload.teacher_name = (document.getElementById('obs-teacher') || {}).value || '';
          payload.child_id = (document.getElementById('obs-child-id') || {}).value || null;
          payload.social_integration = (document.getElementById('obs-social') || {}).value || '';
          payload.classroom_rhythm = (document.getElementById('obs-rhythm') || {}).value || '';
          payload.readiness_notes = (document.getElementById('obs-readiness') || {}).value || '';
          payload.recommendation = (document.getElementById('obs-rec') || {}).value || 'ready_for_discussion';
        } else {
          payload.experience_reflection = (document.getElementById('fb-reflection') || {}).value || '';
          payload.children_impression = (document.getElementById('fb-children') || {}).value || '';
          payload.questions = (document.getElementById('fb-questions') || {}).value || '';
          payload.interested_in_trial = Boolean((document.getElementById('fb-trial') || {}).checked);
          payload.interested_in_lots = Boolean((document.getElementById('fb-lots') || {}).checked);
        }

        fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        })
          .then(function (res) {
            return res.json();
          })
          .then(function (json) {
            if (!json || !json.ok) {
              if (submitBtn) submitBtn.disabled = false;
              showError((json && json.error && json.error.message) || 'Could not submit form.');
              return;
            }
            showCalmNotice(
              mode === 'trial-observation'
                ? isEs
                  ? '✓ ¡Gracias! Tu observación se guardó en el expediente del estudiante dentro del Admin Hub.'
                  : '✓ Thank you! Your observation has been saved directly to the student’s record in Admin Hub.'
                : isEs
                  ? '✓ ¡Muchas gracias por compartir sus impresiones! Amanda y nuestro equipo las revisarán muy pronto.'
                  : '✓ Thank you so much for sharing your reflections! Amanda and our team will review them shortly.'
            );
          })
          .catch(function () {
            if (submitBtn) submitBtn.disabled = false;
            showError(isEs ? 'Error de conexión. Intenta nuevamente.' : 'Connection error. Please try again.');
          });
      });
    }
  });
})();
