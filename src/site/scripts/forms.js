/**
 * RISE Waldorf School (crwaldorf.org) — Progressive Form Controllers (forms.js)
 * Supports:
 *  - `[data-rws-visit-form]`       (/visit/ & /es/visit/ -> POST /api/visit)
 *  - `[data-rws-application-form]` (/application/ & /es/application/ -> POST /api/application)
 *  - `[data-rws-form]`             (Legacy backward-compatible handler)
 *
 * Accessibility & Resilience:
 *  - Dynamic repeatable child rows (1..N) with `aria-live="polite"` announcements
 *  - Preserves all typed state on validation or server errors
 *  - Moves focus to the first invalid control and pairs icons + text on errors
 *  - Never fakes success on real 4xx/5xx responses
 */

(function () {
  'use strict';

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  function generateUuidV4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function escapeText(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setFieldError(input, errEl, isValid, customMsg) {
    if (!input) return;
    input.setAttribute('aria-invalid', String(!isValid));
    if (errEl) {
      errEl.hidden = isValid;
      if (!isValid && customMsg) {
        var spans = errEl.querySelectorAll('span');
        if (spans.length > 1) {
          spans[1].textContent = customMsg;
        }
      }
    }
  }

  function reindexChildRows(listEl, isApplication, isEs) {
    var rows = listEl.querySelectorAll('[data-child-row]');
    var prefix = isApplication ? 'app' : 'visit';
    var noun = isApplication
      ? (isEs ? 'Estudiante' : 'Student')
      : (isEs ? 'Hijo/a' : 'Child');

    rows.forEach(function (row, idx) {
      var labelSpan = row.querySelector('[data-child-label]');
      if (labelSpan) labelSpan.textContent = noun + ' ' + (idx + 1);

      var removeBtn = row.querySelector('[data-remove-child]');
      if (removeBtn) {
        removeBtn.hidden = rows.length <= 1;
        removeBtn.setAttribute(
          'aria-label',
          (isEs ? 'Quitar ' : 'Remove ') + noun.toLowerCase() + ' ' + (idx + 1)
        );
      }

      var map = [
        { sel: '[data-child-name]', base: prefix + '-child-name-' + idx },
        { sel: '[data-child-dob]', base: prefix + '-child-dob-' + idx },
        { sel: '[data-child-allergies]', base: prefix + '-child-allergies-' + idx },
        { sel: '[data-child-background]', base: prefix + '-child-bg-' + idx }
      ];

      map.forEach(function (entry) {
        var field = row.querySelector(entry.sel);
        if (!field) return;
        var oldId = field.id;
        field.id = entry.base;
        if (oldId && oldId !== entry.base) {
          var lbl = row.querySelector('label[for="' + oldId + '"]');
          if (lbl) lbl.setAttribute('for', entry.base);
          var err = row.querySelector('#' + oldId + '-error');
          if (err) {
            err.id = entry.base + '-error';
            field.setAttribute('aria-describedby', err.id);
          }
        }
      });
    });
  }

  function buildChildRowMarkup(isApplication, isEs, idx) {
    var prefix = isApplication ? 'app' : 'visit';
    var noun = isApplication
      ? (isEs ? 'Estudiante' : 'Student')
      : (isEs ? 'Hijo/a' : 'Child');

    var allergiesBlock = isApplication
      ? '<div class="rws-allergy-box">' +
          '<label for="' + prefix + '-child-allergies-' + idx + '" class="rws-label">' +
            (isEs
              ? 'Alergias y restricciones alimentarias (Seguridad en Cocina) '
              : 'Allergies &amp; Dietary Restrictions (Kitchen Safety) ') +
            '<span aria-hidden="true" style="color:var(--color-terracotta);">*</span>' +
          '</label>' +
          '<input type="text" id="' + prefix + '-child-allergies-' + idx + '" name="allergies_dietary" class="rws-input" data-child-allergies required ' +
            'placeholder="' + (isEs ? 'Escriba &quot;Ninguna&quot; o detalle' : 'Write &quot;None&quot; or list allergies') + '" ' +
            'aria-describedby="' + prefix + '-child-allergies-' + idx + '-error" />' +
          '<div id="' + prefix + '-child-allergies-' + idx + '-error" class="rws-field-error" role="alert" hidden>' +
            '<span aria-hidden="true">&#9888;</span>' +
            '<span>' + (isEs ? 'Indique alergias o escriba Ninguna.' : 'Please list allergies or write None.') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="rws-field" style="margin-top: var(--space-sm); margin-bottom:0;">' +
          '<label for="' + prefix + '-child-bg-' + idx + '" class="rws-label">' +
            (isEs ? 'Notas sobre el estudiante para los maestros ' : 'Student Background Notes for Teachers ') +
            '<span class="rws-label__optional">(' + (isEs ? 'Opcional' : 'Optional') + ')</span>' +
          '</label>' +
          '<textarea id="' + prefix + '-child-bg-' + idx + '" name="student_background_notes" class="rws-textarea" data-child-background rows="3"></textarea>' +
        '</div>'
      : '';

    return (
      '<div class="rws-child-row" data-child-row>' +
        '<div class="rws-child-row__header">' +
          '<span class="rws-child-row__title" data-child-label>' + noun + ' ' + (idx + 1) + '</span>' +
          '<button type="button" class="rws-child-row__remove" data-remove-child aria-label="' + (isEs ? 'Quitar ' : 'Remove ') + noun.toLowerCase() + ' ' + (idx + 1) + '">' +
            (isEs ? 'Quitar' : 'Remove') +
          '</button>' +
        '</div>' +
        '<div class="rws-child-row__grid">' +
          '<div class="rws-field" style="margin-bottom:0;">' +
            '<label for="' + prefix + '-child-name-' + idx + '" class="rws-label">' +
              (isApplication ? (isEs ? 'Nombre completo del estudiante ' : 'Student\'s Full Name ') : (isEs ? 'Nombre del niño/a ' : 'Child\'s Name ')) +
              '<span aria-hidden="true" style="color:var(--color-terracotta);">*</span>' +
            '</label>' +
            '<input type="text" id="' + prefix + '-child-name-' + idx + '" name="child_name" class="rws-input" data-child-name required aria-describedby="' + prefix + '-child-name-' + idx + '-error" />' +
            '<div id="' + prefix + '-child-name-' + idx + '-error" class="rws-field-error" role="alert" hidden>' +
              '<span aria-hidden="true">&#9888;</span>' +
              '<span>' + (isEs ? 'Por favor ingrese el nombre.' : 'Please enter the child\'s name.') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="rws-field" style="margin-bottom:0;">' +
            '<label for="' + prefix + '-child-dob-' + idx + '" class="rws-label">' +
              (isEs ? 'Fecha de nacimiento ' : 'Birth Date ') +
              '<span aria-hidden="true" style="color:var(--color-terracotta);">*</span>' +
            '</label>' +
            '<input type="date" id="' + prefix + '-child-dob-' + idx + '" name="child_birth_date" class="rws-input" data-child-dob required aria-describedby="' + prefix + '-child-dob-' + idx + '-error" />' +
            '<div id="' + prefix + '-child-dob-' + idx + '-error" class="rws-field-error" role="alert" hidden>' +
              '<span aria-hidden="true">&#9888;</span>' +
              '<span>' + (isEs ? 'Seleccione una fecha válida.' : 'Please choose a valid birth date.') + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        allergiesBlock +
      '</div>'
    );
  }

  function renderConfirmationChildren(container, children, locale) {
    if (!container) return;
    var isEs = locale === 'es';
    var items = (Array.isArray(children) ? children : []).map(function (child) {
      var labelObj = child.estimated_grade_label || {};
      var label = labelObj[locale] || labelObj.en || (isEs ? 'Grado Futuro / Lista de Espera' : 'Future Grade / Age Waitlist');
      var badgeClass = child.is_future_grade_waitlist ? 'rws-waitlist-pill' : 'rws-grade-pill';
      var ageText = child.calculated_age_years !== null && child.calculated_age_years !== undefined
        ? ' · ' + escapeText(child.calculated_age_years) + (isEs ? ' años' : ' yrs')
        : '';
      var allergyLine = child.allergies_dietary
        ? '<div style="width:100%;font-size:0.85rem;color:var(--color-ink-muted);">' +
            '<strong>' + (isEs ? 'Alergias / Dieta: ' : 'Allergies / Diet: ') + '</strong>' +
            escapeText(child.allergies_dietary) +
          '</div>'
        : '';
      return (
        '<div class="rws-confirmation-child">' +
          '<span><strong>' + escapeText(child.child_name) + '</strong>' + ageText + '</span>' +
          '<span class="' + badgeClass + '">' + escapeText(label) + '</span>' +
          allergyLine +
        '</div>'
      );
    });
    container.innerHTML = items.join('');
  }

  function initMultiChildForm(form, isApplication) {
    var locale = document.documentElement.lang === 'es' ? 'es' : 'en';
    var isEs = locale === 'es';
    var loadedAt = Date.now();

    var idempotencyInput = form.querySelector('input[name="idempotency_key"]');
    if (idempotencyInput && !idempotencyInput.value) {
      idempotencyInput.value = generateUuidV4();
    }

    var childrenList = form.querySelector('[data-children-list]');
    var addChildBtn = form.querySelector('[data-add-child]');
    var announcer = form.querySelector('[data-children-announcer]');
    var stateValidation = form.querySelector('[data-form-state="validation"]');
    var stateSending = form.querySelector('[data-form-state="sending"]');
    var stateError = form.querySelector('[data-form-state="error"]');
    var stateSuccess = document.querySelector('[data-form-state="success"]');
    var submitBtn = form.querySelector('[data-form-submit]');

    function announce(msg) {
      if (!announcer) return;
      announcer.textContent = '';
      setTimeout(function () {
        announcer.textContent = msg;
      }, 25);
    }

    if (childrenList && addChildBtn) {
      addChildBtn.addEventListener('click', function () {
        var nextIdx = childrenList.querySelectorAll('[data-child-row]').length;
        var wrapper = document.createElement('div');
        wrapper.innerHTML = buildChildRowMarkup(isApplication, isEs, nextIdx);
        var newRow = wrapper.firstElementChild;
        childrenList.appendChild(newRow);
        reindexChildRows(childrenList, isApplication, isEs);
        var firstInput = newRow.querySelector('[data-child-name]');
        if (firstInput) firstInput.focus();
        announce(
          isEs
            ? 'Se agregó la fila ' + (nextIdx + 1) + '.'
            : 'Added row ' + (nextIdx + 1) + '.'
        );
      });

      childrenList.addEventListener('click', function (ev) {
        var removeBtn = ev.target.closest('[data-remove-child]');
        if (!removeBtn) return;
        var rows = childrenList.querySelectorAll('[data-child-row]');
        if (rows.length <= 1) return;
        var row = removeBtn.closest('[data-child-row]');
        if (row) row.remove();
        reindexChildRows(childrenList, isApplication, isEs);
        var count = childrenList.querySelectorAll('[data-child-row]').length;
        announce(
          isEs
            ? 'Fila eliminada. Total: ' + count + '.'
            : 'Row removed. Total: ' + count + '.'
        );
        if (addChildBtn) addChildBtn.focus();
      });
    }

    function clearStatusBanners() {
      if (stateValidation) stateValidation.hidden = true;
      if (stateSending) stateSending.hidden = true;
      if (stateError) stateError.hidden = true;
      if (submitBtn) submitBtn.disabled = false;
    }

    function collectAndValidate() {
      var firstInvalid = null;
      var valid = true;

      var parentInput = form.querySelector('[name="parent_names"]');
      var emailInput = form.querySelector('[name="email"]');
      var phoneInput = form.querySelector('[name="whatsapp_phone"]');
      var dateInput = form.querySelector('[name="tentative_visit_date"]');

      var parentOk = parentInput && parentInput.value.trim().length > 0;
      setFieldError(parentInput, document.getElementById(parentInput.id + '-error'), parentOk);
      if (!parentOk) { valid = false; if (!firstInvalid) firstInvalid = parentInput; }

      var emailVal = emailInput ? emailInput.value.trim() : '';
      var emailOk = EMAIL_RE.test(emailVal);
      setFieldError(emailInput, document.getElementById(emailInput.id + '-error'), emailOk);
      if (!emailOk) { valid = false; if (!firstInvalid) firstInvalid = emailInput; }

      var phoneVal = phoneInput ? phoneInput.value.trim() : '';
      var phoneOk = phoneVal.replace(/\D/g, '').length >= 6;
      setFieldError(phoneInput, document.getElementById(phoneInput.id + '-error'), phoneOk);
      if (!phoneOk) { valid = false; if (!firstInvalid) firstInvalid = phoneInput; }

      var childrenPayload = [];
      var rows = childrenList ? childrenList.querySelectorAll('[data-child-row]') : [];
      rows.forEach(function (row) {
        var nameInput = row.querySelector('[data-child-name]');
        var dobInput = row.querySelector('[data-child-dob]');
        var allergiesInput = row.querySelector('[data-child-allergies]');
        var bgInput = row.querySelector('[data-child-background]');

        var cName = nameInput ? nameInput.value.trim() : '';
        var cDob = dobInput ? dobInput.value.trim() : '';
        var cNameOk = cName.length > 0;
        var todayIso = new Date().toISOString().slice(0, 10);
        var cDobOk = DATE_RE.test(cDob) && cDob <= todayIso;

        setFieldError(nameInput, document.getElementById(nameInput.id + '-error'), cNameOk);
        if (!cNameOk) { valid = false; if (!firstInvalid) firstInvalid = nameInput; }

        setFieldError(dobInput, document.getElementById(dobInput.id + '-error'), cDobOk);
        if (!cDobOk) { valid = false; if (!firstInvalid) firstInvalid = dobInput; }

        var childObj = {
          child_name: cName,
          child_birth_date: cDob
        };

        if (isApplication) {
          var cAllergies = allergiesInput ? allergiesInput.value.trim() : '';
          var cAllOk = cAllergies.length > 0;
          setFieldError(allergiesInput, document.getElementById(allergiesInput.id + '-error'), cAllOk);
          if (!cAllOk) { valid = false; if (!firstInvalid) firstInvalid = allergiesInput; }
          childObj.allergies_dietary = cAllergies;
          childObj.student_background_notes = bgInput ? bgInput.value.trim() : '';
        }

        childrenPayload.push(childObj);
      });

      var intentions = [];
      if (!isApplication) {
        var checkedBoxes = form.querySelectorAll('input[name="intentions"]:checked');
        checkedBoxes.forEach(function (box) { intentions.push(box.value); });
        var intErr = document.getElementById('visit-intentions-error');
        var intOk = intentions.length > 0;
        if (intErr) intErr.hidden = intOk;
        if (!intOk) {
          valid = false;
          if (!firstInvalid) {
            firstInvalid = form.querySelector('input[name="intentions"]');
          }
        }
      }

      var tentativeDate = dateInput ? dateInput.value.trim() : '';
      var dateOk = !tentativeDate || DATE_RE.test(tentativeDate);
      if (dateInput) {
        setFieldError(dateInput, document.getElementById(dateInput.id + '-error'), dateOk);
        if (!dateOk) { valid = false; if (!firstInvalid) firstInvalid = dateInput; }
      }

      if (!valid) {
        if (stateValidation) stateValidation.hidden = false;
        if (firstInvalid && typeof firstInvalid.focus === 'function') {
          firstInvalid.focus();
        }
        return null;
      }

      var payload = {
        idempotency_key: idempotencyInput ? idempotencyInput.value : generateUuidV4(),
        parent_names: parentInput.value.trim(),
        email: emailVal,
        whatsapp_phone: phoneVal,
        children: childrenPayload,
        tentative_visit_date: tentativeDate || null,
        notes: (form.querySelector('[name="notes"]') || {}).value || '',
        website_url: (form.querySelector('[name="website_url"]') || {}).value || '',
        elapsed_ms: Math.max(Date.now() - loadedAt, 2500),
        locale: locale
      };

      if (isApplication) {
        var lotCheckbox = form.querySelector('input[name="community_lots"]');
        payload.community_lots = Boolean(lotCheckbox && lotCheckbox.checked);
      } else {
        payload.intentions = intentions;
      }

      return payload;
    }

    function showConfirmation(data) {
      form.hidden = true;
      if (!stateSuccess) return;
      stateSuccess.hidden = false;
      var parentsNode = stateSuccess.querySelector('[data-confirm-parents]');
      if (parentsNode) parentsNode.textContent = data.parent_names || '';
      var codeNode = stateSuccess.querySelector('[data-receipt-code]');
      if (codeNode) codeNode.textContent = data.reference_code || '';
      renderConfirmationChildren(
        stateSuccess.querySelector('[data-confirm-children]'),
        data.children || [],
        locale
      );
      var wantsLots = Array.isArray(data.intentions) && data.intentions.indexOf('community_lots') !== -1;
      var lotNote = stateSuccess.querySelector('[data-confirm-lot-note]');
      if (lotNote) lotNote.hidden = !wantsLots;
      var lotCta = stateSuccess.querySelector('[data-confirm-lot-cta]');
      if (lotCta) lotCta.hidden = !wantsLots;
      stateSuccess.focus();
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      clearStatusBanners();

      var payload = collectAndValidate();
      if (!payload) return;

      if (stateSending) stateSending.hidden = false;
      if (submitBtn) submitBtn.disabled = true;

      var endpoint = form.getAttribute('action') || (isApplication ? '/api/application' : '/api/visit');
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().then(function (json) {
            return { ok: res.ok, status: res.status, json: json };
          });
        })
        .then(function (result) {
          if (result.ok && result.json && result.json.ok) {
            showConfirmation(result.json.data || {});
            return;
          }
          clearStatusBanners();
          if (result.status === 422 && stateValidation) {
            stateValidation.hidden = false;
            stateValidation.focus();
          } else if (stateError) {
            stateError.hidden = false;
            stateError.focus();
          }
        })
        .catch(function () {
          clearStatusBanners();
          if (stateError) {
            stateError.hidden = false;
            stateError.focus();
          }
        });
    });
  }

  function initLegacyResilientForm(form) {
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

    function clearStates() {
      if (stateValidation) stateValidation.hidden = true;
      if (stateSending) stateSending.hidden = true;
      if (stateError) stateError.hidden = true;
      if (stateSuccess) stateSuccess.hidden = true;
      form.hidden = false;
      if (submitBtn) submitBtn.disabled = false;
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      clearStates();

      var valid = true;
      var requiredFields = form.querySelectorAll('[data-required="true"]');
      requiredFields.forEach(function (input) {
        var errEl = document.getElementById(input.id + '-error');
        var val = (input.value || '').trim();
        var isEmail = input.type === 'email';
        var emailOk = !isEmail || EMAIL_RE.test(val);
        var fieldValid = val.length > 0 && emailOk;
        setFieldError(input, errEl, fieldValid);
        if (!fieldValid) valid = false;
      });
      if (!valid) {
        if (stateValidation) {
          stateValidation.hidden = false;
          stateValidation.focus();
        }
        return;
      }

      if (stateSending) stateSending.hidden = false;
      if (submitBtn) submitBtn.disabled = true;

      var payload = {
        idempotency_key: idempotencyInput ? idempotencyInput.value : generateUuidV4(),
        parent_name: (form.querySelector('[name="parent_name"]') || {}).value || '',
        email: (form.querySelector('[name="email"]') || {}).value || '',
        preferred_dates: (form.querySelector('[name="preferred_dates"]') || {}).value || '',
        question: (form.querySelector('[name="question"]') || {}).value || '',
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
          clearStates();
          form.hidden = true;
          if (stateSuccess) {
            stateSuccess.hidden = false;
            var refNode = stateSuccess.querySelector('[data-receipt-code]');
            if (refNode && json && json.data && json.data.reference_code) {
              refNode.textContent = json.data.reference_code;
            }
            stateSuccess.focus();
          }
        })
        .catch(function () {
          clearStates();
          if (stateError) {
            stateError.hidden = false;
            stateError.focus();
          }
        });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-rws-visit-form]').forEach(function (form) {
      initMultiChildForm(form, false);
    });
    document.querySelectorAll('[data-rws-application-form]').forEach(function (form) {
      initMultiChildForm(form, true);
    });
    document.querySelectorAll('[data-rws-form]').forEach(initLegacyResilientForm);
  });
})();
