/**
 * RISE Waldorf School (crwaldorf.org) — Admin Hub Client Controller (admin-hub.js)
 * Drives Sections 1–6: admissions CRM, dynamic grades, top-pinned 1-click alerts
 * with 60s Undo grace window, Pre-Trial & 9-item Day-of SOP Checklists, field-trip
 * clash warnings, and full UX-DR16 bilingual editors for Teachers, Letters/Broadcast,
 * School Calendar, and Tuition/Trial Fees (Epics 3 & 4).
 */
(function () {
  'use strict';

  var state = {
    user: null,
    quickFilter: '',
    lastFamilies: [],
    lastMatchedChildren: 0,
    grades: [],
    teachers: [],
    letters: [],
    calendarEvents: [],
    tuitionData: null,
    activeFamilyId: null,
    undoToken: null,
    undoTimer: null
  };

  var STATUS_LABELS = {
    new: 'Nuevo',
    visit_scheduled: 'Visita Agendada',
    visited: 'Visitó la Escuela',
    in_trial: 'En Trial',
    enrolled: 'Inscrito',
    waitlist: 'En Espera (Futuro Grado)',
    discarded_by_family: 'Descartado por la Familia',
    discarded_by_school: 'Descartado por la Escuela'
  };

  var CATEGORY_LABELS = {
    academic_term: 'Semanas de Clases',
    holiday_break: 'Vacaciones / Cerrado',
    field_trip: 'Excursión',
    festival: 'Festival',
    community: 'Comunidad'
  };

  var MONTH_SHORT_ES = [
    '', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
    'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
  ];

  function esc(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function apiFetch(url, options) {
    var opts = Object.assign({ headers: { Accept: 'application/json' } }, options || {});
    if (opts.body && typeof opts.body === 'object') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    return fetch(url, opts).then(function (res) {
      if (res.status === 401) {
        window.location.href = '/hub-gate/?scope=admin&reason=locked&return_to=/admin-hub/';
        throw new Error('AUTH_REQUIRED');
      }
      return res.json().then(function (json) {
        return { status: res.status, json: json };
      });
    });
  }

  function showUndoToast(message, undoToken) {
    var toast = document.getElementById('admin-undo-toast');
    var text = document.getElementById('admin-undo-text');
    var btn = document.getElementById('admin-undo-btn');
    if (!toast || !text || !btn) return;
    state.undoToken = undoToken || null;
    text.textContent = message;
    btn.hidden = !undoToken;
    toast.hidden = false;
    if (state.undoTimer) clearTimeout(state.undoTimer);
    state.undoTimer = setTimeout(function () {
      toast.hidden = true;
      state.undoToken = null;
    }, 60000);
  }

  function initSidebarNav() {
    var sidebar = document.getElementById('admin-sidebar');
    var backdrop = document.getElementById('admin-sidebar-backdrop');
    var menuBtn = document.getElementById('admin-menu-toggle');
    var buttons = document.querySelectorAll('[data-admin-section]');
    var panels = {
      admissions: document.getElementById('panel-admissions'),
      grades: document.getElementById('panel-grades'),
      teachers: document.getElementById('panel-teachers'),
      comms: document.getElementById('panel-comms'),
      calendar: document.getElementById('panel-calendar'),
      tuition: document.getElementById('panel-tuition')
    };

    function closeDrawer() {
      if (sidebar) sidebar.classList.remove('is-open');
      if (backdrop) backdrop.classList.remove('is-open');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    }

    function openSection(key) {
      buttons.forEach(function (b) {
        b.setAttribute('aria-current', b.getAttribute('data-admin-section') === key ? 'page' : 'false');
      });
      Object.keys(panels).forEach(function (k) {
        if (panels[k]) panels[k].hidden = k !== key;
      });
      closeDrawer();
      if (key === 'grades') loadGrades();
      if (key === 'teachers') loadTeachers();
      if (key === 'comms') {
        loadLetters();
        loadFeedbacks();
      }
      if (key === 'calendar') loadCalendar();
      if (key === 'tuition') loadTuition();
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openSection(btn.getAttribute('data-admin-section'));
      });
    });

    if (menuBtn && sidebar && backdrop) {
      menuBtn.addEventListener('click', function () {
        var open = sidebar.classList.toggle('is-open');
        backdrop.classList.toggle('is-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
      });
      backdrop.addEventListener('click', closeDrawer);
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') {
          closeDrawer();
          closeFamilyDrawer();
        }
      });
    }

    window._rwsOpenAdminSection = openSection;
  }

  function loadMe() {
    apiFetch('/api/admin/me').then(function (resp) {
      if (resp.json && resp.json.ok && resp.json.data && resp.json.data.user) {
        state.user = resp.json.data.user;
        var pill = document.getElementById('admin-user-pill');
        if (pill) {
          pill.textContent = 'admin · ' + state.user.full_name + ' (' + state.user.title + ')';
        }
      }
    }).catch(function () {});
  }

  function loadAlerts() {
    var banner = document.getElementById('admin-alerts-banner');
    if (!banner) return;
    apiFetch('/api/admin/alerts').then(function (resp) {
      var data = (resp.json && resp.json.data) || { pending_count: 0, alerts: [] };
      if (!data.alerts || data.alerts.length === 0) {
        banner.className = 'rws-alert-banner rws-alert-banner--clear';
        banner.innerHTML = '<span>✓ Todo al día — no hay confirmaciones de visita ni de Trial pendientes.</span>';
        return;
      }

      banner.className = 'rws-alert-banner';
      var html = '<div><strong>Alertas Pendientes (' + data.alerts.length + ')</strong> — Actualización en 1 clic</div>';
      data.alerts.forEach(function (alert) {
        var obs = (alert.teacher_observations || [])[0];
        var fb = (alert.visit_feedbacks || [])[0];
        html += '<div class="rws-alert-card">';
        html += '<div><strong>' + esc(alert.prompt) + '</strong> <span style="font-size:0.85rem;color:var(--color-ink-muted);">(' + esc(alert.reference_code) + ')</span></div>';
        if (obs) {
          html += '<div style="font-size:0.85rem;"><strong>Observación Docente (' + esc(obs.teacher_name) + '):</strong> ' + esc((obs.observation_jsonb && obs.observation_jsonb.recommendation) || '') + '</div>';
        }
        if (fb) {
          html += '<div style="font-size:0.85rem;"><strong>Feedback Familiar:</strong> ' + esc(fb.experience_reflection || fb.children_impression || '') + '</div>';
        }
        html += '<div class="rws-alert-actions">';
        (alert.options || []).forEach(function (opt) {
          html += '<button type="button" class="rws-btn rws-btn--secondary" data-alert-act data-family="' + esc(alert.family_id) + '" data-cat="' + esc(alert.action_category) + '" data-val="' + esc(opt.value) + '">' + esc(opt.label_es) + '</button>';
        });
        html += '</div>';
        html += '<div data-followup-wrap="' + esc(alert.family_id) + '" hidden style="margin-top:0.5rem;"></div>';
        html += '</div>';
      });
      banner.innerHTML = html;

      banner.querySelectorAll('[data-alert-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var famId = btn.getAttribute('data-family');
          var cat = btn.getAttribute('data-cat');
          var val = btn.getAttribute('data-val');
          apiFetch('/api/admin/alerts/act', {
            method: 'POST',
            body: { family_id: famId, action_category: cat, action_value: val }
          }).then(function (r) {
            if (!r.json || !r.json.ok) return;
            var d = r.json.data;
            if (d.follow_up_date_token) {
              var wrap = banner.querySelector('[data-followup-wrap="' + famId + '"]');
              if (wrap) {
                wrap.hidden = false;
                wrap.innerHTML = '<form data-inline-followup style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">' +
                  '<input type="hidden" name="token" value="' + esc(d.follow_up_date_token) + '" />' +
                  '<input type="date" name="follow_up_date" class="rws-input" style="max-width:220px;" required />' +
                  '<button type="submit" class="rws-btn rws-btn--primary">Guardar recordatorio</button>' +
                  '</form>';
                wrap.querySelector('form').addEventListener('submit', function (ev) {
                  ev.preventDefault();
                  var fd = ev.target.elements.follow_up_date.value;
                  var tok = ev.target.elements.token.value;
                  apiFetch('/api/alerts/follow-up-date', {
                    method: 'POST',
                    body: { token: tok, follow_up_date: fd }
                  }).then(function () {
                    showUndoToast('Recordatorio agendado para ' + fd + ' a las 2:15 p. m.', null);
                    loadAlerts();
                    loadFamilies();
                  });
                });
              }
              return;
            }
            showUndoToast(d.summary_es || 'Actualizado.', d.undo_token);
            loadAlerts();
            loadFamilies();
          });
        });
      });
    }).catch(function () {});
  }

  function loadFamilies() {
    var fromEl = document.getElementById('filter-dob-from');
    var toEl = document.getElementById('filter-dob-to');
    var qEl = document.getElementById('filter-search');
    var statusEl = document.getElementById('filter-result-status');
    var listEl = document.getElementById('admissions-list');
    var handoffBtn = document.getElementById('btn-handoff-broadcast');

    var params = new URLSearchParams();
    if (state.quickFilter) params.set('quick_filter', state.quickFilter);
    if (fromEl && fromEl.value) params.set('birth_date_from', fromEl.value);
    if (toEl && toEl.value) params.set('birth_date_to', toEl.value);
    if (qEl && qEl.value.trim()) params.set('q', qEl.value.trim());

    apiFetch('/api/admin/families?' + params.toString()).then(function (resp) {
      if (!resp.json || !resp.json.ok) return;
      var data = resp.json.data;
      state.lastFamilies = data.families || [];
      state.lastMatchedChildren = data.matched_children_count || 0;

      if (statusEl) {
        statusEl.textContent =
          data.matched_children_count + ' niño(s) encontrados en ' + state.lastFamilies.length +
          ' familia(s) · Corte de edad: ' + data.age_cutoff_date + ' (' + data.query_duration_ms + ' ms)';
      }
      if (handoffBtn) {
        handoffBtn.hidden = state.lastFamilies.length === 0 || (!fromEl.value && !toEl.value && !state.quickFilter);
      }

      if (!listEl) return;
      if (state.lastFamilies.length === 0) {
        var hasRange = Boolean((fromEl && fromEl.value) || (toEl && toEl.value));
        listEl.innerHTML =
          '<div class="rws-drawer__card">' +
          '<p style="margin-top:0;">No hay niños registrados en este rango o filtro. Fecha de corte actual: <strong>' + esc(data.age_cutoff_date) + '</strong>.</p>' +
          '<div style="display:flex;gap:0.5rem;flex-wrap:wrap;">' +
          (hasRange ? '<button type="button" class="rws-pill-btn" id="btn-widen-range">Ampliar rango ±6 meses</button>' : '') +
          '<button type="button" class="rws-pill-btn" id="btn-empty-clear">Limpiar filtros</button>' +
          '</div></div>';
        var widenBtn = document.getElementById('btn-widen-range');
        if (widenBtn) {
          widenBtn.addEventListener('click', function () {
            if (fromEl.value) {
              var d1 = new Date(fromEl.value + 'T12:00:00Z');
              d1.setUTCMonth(d1.getUTCMonth() - 6);
              fromEl.value = d1.toISOString().slice(0, 10);
            }
            if (toEl.value) {
              var d2 = new Date(toEl.value + 'T12:00:00Z');
              d2.setUTCMonth(d2.getUTCMonth() + 6);
              toEl.value = d2.toISOString().slice(0, 10);
            }
            loadFamilies();
          });
        }
        var clearEmpty = document.getElementById('btn-empty-clear');
        if (clearEmpty) clearEmpty.addEventListener('click', clearFilters);
        return;
      }

      var html = '';
      state.lastFamilies.forEach(function (fam) {
        var intentions = fam.intentions || [];
        var badges = '<span class="rws-badge">' + esc(STATUS_LABELS[fam.status] || fam.status) + '</span>';
        if (intentions.includes('community_lots')) {
          badges += '<span class="rws-badge rws-badge--lot">Conocer lotes' + (fam.lot_lead_sent_at ? ' · Enviado sales@' : ' · Pendiente') + '</span>';
        }
        if (fam.payment_confirmed_at) {
          badges += '<span class="rws-badge rws-badge--paid">✓ Pago confirmado</span>';
        } else if (fam.invoice_sent_at) {
          badges += '<span class="rws-badge rws-badge--warn">Factura enviada</span>';
        }
        if (fam.calendar_conflicts && fam.calendar_conflicts.length > 0) {
          badges += '<span class="rws-badge rws-badge--lot">⚠ Conflicto calendario</span>';
        }

        var kidsHtml = (fam.children || []).map(function (c) {
          var label = (c.estimated_grade_label && (c.estimated_grade_label.es || c.estimated_grade_label.en)) || '';
          var cls = c.is_future_grade_waitlist ? 'rws-badge rws-badge--waitlist' : 'rws-badge';
          return '<span class="' + cls + '">' + esc(c.child_name) + ' · ' + esc(c.birth_date) + ' (' + esc(c.calculated_age_years) + ' a.) · ' + esc(label) + '</span>';
        }).join(' ');

        var waDigits = String(fam.whatsapp_phone || '').replace(/\D/g, '');
        html += '<article class="rws-pipeline-row" data-family-id="' + esc(fam.id) + '">';
        html += '<div class="rws-pipeline-row__head">';
        html += '<div><strong>' + esc(fam.parent_names) + '</strong> <span style="font-size:0.82rem;color:var(--color-ink-muted);">' + esc(fam.reference_code) + ' · ' + esc((fam.preferred_locale || 'en').toUpperCase()) + '</span>';
        html += '<div style="font-size:0.88rem;margin-top:0.2rem;"><a href="mailto:' + esc(fam.email) + '">' + esc(fam.email) + '</a> · <a href="https://wa.me/' + esc(waDigits) + '" target="_blank" rel="noopener">WhatsApp ' + esc(fam.whatsapp_phone) + '</a></div></div>';
        html += '<div style="display:flex;gap:0.4rem;align-items:center;flex-wrap:wrap;">' + badges + '<button type="button" class="rws-btn rws-btn--secondary" data-open-family="' + esc(fam.id) + '" style="padding:0.4rem 0.9rem;font-size:0.85rem;">Abrir ficha</button></div>';
        html += '</div>';
        html += '<div class="rws-pipeline-row__badges">' + kidsHtml + '</div>';
        html += '</article>';
      });
      listEl.innerHTML = html;

      listEl.querySelectorAll('[data-open-family]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openFamilyDrawer(btn.getAttribute('data-open-family'));
        });
      });
    }).catch(function () {});
  }

  function clearFilters() {
    state.quickFilter = '';
    document.querySelectorAll('[data-quick-filter]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-quick-filter') === '' ? 'true' : 'false');
    });
    var f = document.getElementById('filter-dob-from');
    var t = document.getElementById('filter-dob-to');
    var q = document.getElementById('filter-search');
    if (f) f.value = '';
    if (t) t.value = '';
    if (q) q.value = '';
    loadFamilies();
  }

  function closeFamilyDrawer() {
    var backdrop = document.getElementById('family-drawer-backdrop');
    if (backdrop) backdrop.hidden = true;
    state.activeFamilyId = null;
  }

  function openFamilyDrawer(familyId) {
    state.activeFamilyId = familyId;
    var backdrop = document.getElementById('family-drawer-backdrop');
    var titleEl = document.getElementById('drawer-family-title');
    var bodyEl = document.getElementById('drawer-body');
    if (!backdrop || !bodyEl) return;
    backdrop.hidden = false;
    bodyEl.innerHTML = '<p>Cargando ficha…</p>';

    Promise.all([
      apiFetch('/api/admin/families/' + encodeURIComponent(familyId)),
      state.grades.length ? Promise.resolve({ json: { data: { grades: state.grades } } }) : apiFetch('/api/admin/grades')
    ]).then(function (results) {
      var fam = results[0].json.data;
      if (results[1].json && results[1].json.data && results[1].json.data.grades) {
        state.grades = results[1].json.data.grades.filter(function (g) { return g.is_active !== false; });
      }
      if (titleEl) titleEl.textContent = fam.parent_names + ' (' + fam.reference_code + ')';

      var statusOpts = Object.keys(STATUS_LABELS).map(function (k) {
        return '<option value="' + k + '"' + (fam.status === k ? ' selected' : '') + '>' + esc(STATUS_LABELS[k]) + '</option>';
      }).join('');

      var gradeOpts = state.grades.map(function (g) {
        var name = (g.translations_jsonb && g.translations_jsonb.es && g.translations_jsonb.es.name) || g.slug;
        return '<option value="' + esc(g.id) + '">' + esc(name) + '</option>';
      }).join('');

      var allergies = (fam.day_of_checklist && fam.day_of_checklist.allergies_summary) || [];
      var conflicts = fam.calendar_conflicts || [];

      var html = '';
      if (allergies.length > 0) {
        html += '<div class="rws-allergy-alert">⚠ ALERGIAS / COCINA: ' + esc(allergies.join(' | ')) + '</div>';
      }
      if (conflicts.length > 0) {
        html += '<div class="rws-allergy-alert">⚠ CONFLICTO DE CALENDARIO: ' + conflicts.map(function (c) { return esc(c.title_es + ' (' + c.start_date + ' – ' + c.end_date + ')'); }).join(', ') + '</div>';
      }

      html += '<div class="rws-drawer__card"><label class="rws-label" for="drawer-status-select">Estado del Proceso</label>' +
        '<div style="display:flex;gap:0.5rem;flex-wrap:wrap;"><select id="drawer-status-select" class="rws-select" style="flex:1;">' + statusOpts + '</select>' +
        '<button type="button" id="drawer-save-status" class="rws-btn rws-btn--primary">Guardar</button></div></div>';

      html += '<div class="rws-drawer__card"><h3 style="margin-top:0;">Checklist Pre-Trial (Amanda, Anastasia, Justin, Jaky)</h3>' +
        '<div style="display:flex;flex-wrap:wrap;gap:0.45rem;margin-bottom:0.75rem;">' +
        '<button type="button" class="rws-pill-btn" data-sop-action="interview_completed" aria-pressed="' + Boolean(fam.amanda_interview_completed_at) + '">' + (fam.amanda_interview_completed_at ? '✓ ' : '') + 'Interview Completed</button>' +
        '<button type="button" class="rws-pill-btn" data-sop-action="visit_approved" aria-pressed="' + Boolean(fam.visit_approved_at) + '">' + (fam.visit_approved_at ? '✓ ' : '') + 'Visit Approved (Alertar Anastasia)</button>' +
        '<button type="button" class="rws-pill-btn" data-sop-action="invoice_sent" aria-pressed="' + Boolean(fam.invoice_sent_at) + '">' + (fam.invoice_sent_at ? '✓ ' : '') + 'Invoice Sent</button>' +
        '<button type="button" class="rws-pill-btn" data-sop-action="payment_confirmed" aria-pressed="' + Boolean(fam.payment_confirmed_at) + '">' + (fam.payment_confirmed_at ? '✓ ' : '') + 'Payment Confirmed' + (fam.payment_confirmed_by ? ' (' + esc(fam.payment_confirmed_by) + ')' : '') + '</button>' +
        '</div>' +
        '<div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:flex-end;margin-bottom:0.75rem;">' +
        '<div style="flex:1;min-width:180px;"><label class="rws-label" for="sop-placement">Ubicación / Grado</label><select id="sop-placement" class="rws-select">' + gradeOpts + '</select></div>' +
        '<button type="button" id="btn-set-placement" class="rws-btn rws-btn--secondary">Asignar Grado</button></div>' +
        '<div style="border-top:1px solid var(--color-warm-paper-border);padding-top:0.75rem;">' +
        '<strong>Confirmar Fechas de Two-Day Trial</strong>' +
        '<div class="rws-date-filter-grid" style="margin-top:0.5rem;">' +
        '<input type="date" id="sop-trial-start" class="rws-input" value="' + esc(fam.trial_start_date || '') + '" />' +
        '<input type="date" id="sop-trial-end" class="rws-input" value="' + esc(fam.trial_end_date || '') + '" />' +
        '<button type="button" id="btn-confirm-trial" class="rws-btn rws-btn--primary">Confirmar Trial</button>' +
        '</div><div id="sop-trial-warning" style="margin-top:0.5rem;font-size:0.88rem;color:var(--color-status-error);"></div></div></div>';

      var checklistItems = (fam.day_of_checklist && fam.day_of_checklist.items) || [];
      html += '<div class="rws-drawer__card"><h3 style="margin-top:0;">Checklist Día de Visita (' + fam.day_of_checklist.completed_count + '/' + fam.day_of_checklist.total_count + ')</h3>';
      checklistItems.forEach(function (item) {
        html += '<label class="rws-checklist-item"><input type="checkbox" data-checklist-key="' + esc(item.key) + '"' + (item.checked ? ' checked' : '') + ' /><span>' + esc(item.label_es) + '</span></label>';
      });
      html += '</div>';

      html += '<div class="rws-drawer__card"><h3 style="margin-top:0;">Observaciones Docentes (' + (fam.teacher_observations || []).length + ')</h3>';
      (fam.teacher_observations || []).forEach(function (ob) {
        html += '<p style="font-size:0.88rem;border-bottom:1px solid var(--color-warm-paper-border);padding-bottom:0.4rem;"><strong>' + esc(ob.teacher_name) + ':</strong> ' + esc((ob.observation_jsonb && ob.observation_jsonb.social_integration) || '') + ' ' + esc((ob.observation_jsonb && ob.observation_jsonb.readiness_notes) || '') + ' <em>(' + esc((ob.observation_jsonb && ob.observation_jsonb.recommendation) || '') + ')</em></p>';
      });
      if ((fam.teacher_observations || []).length === 0) html += '<p style="font-size:0.88rem;color:var(--color-ink-muted);">Sin observaciones todavía.</p>';
      html += '</div>';

      html += '<div class="rws-drawer__card"><h3 style="margin-top:0;">Feedback Familiar Post-Visita (' + (fam.visit_feedbacks || []).length + ')</h3>';
      (fam.visit_feedbacks || []).forEach(function (fb) {
        html += '<p style="font-size:0.88rem;border-bottom:1px solid var(--color-warm-paper-border);padding-bottom:0.4rem;">' + esc(fb.experience_reflection || '') + ' ' + esc(fb.children_impression || '') + (fb.interested_in_lots ? ' <strong>[Interés en Lotes]</strong>' : '') + '</p>';
      });
      if ((fam.visit_feedbacks || []).length === 0) html += '<p style="font-size:0.88rem;color:var(--color-ink-muted);">Sin feedback todavía.</p>';
      html += '</div>';

      bodyEl.innerHTML = html;

      document.getElementById('drawer-save-status').addEventListener('click', function () {
        var newStatus = document.getElementById('drawer-status-select').value;
        apiFetch('/api/admin/families/' + encodeURIComponent(fam.id), {
          method: 'PATCH',
          body: { status: newStatus }
        }).then(function () {
          loadFamilies();
          loadAlerts();
          openFamilyDrawer(fam.id);
        });
      });

      bodyEl.querySelectorAll('[data-sop-action]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var act = btn.getAttribute('data-sop-action');
          var pressed = btn.getAttribute('aria-pressed') === 'true';
          var payload = { action: act };
          if (act === 'interview_completed') payload.completed = !pressed;
          if (act === 'invoice_sent') payload.sent = !pressed;
          if (act === 'payment_confirmed') payload.confirmed = !pressed;
          apiFetch('/api/admin/families/' + encodeURIComponent(fam.id) + '/sop', {
            method: 'POST',
            body: payload
          }).then(function () {
            loadFamilies();
            openFamilyDrawer(fam.id);
          });
        });
      });

      document.getElementById('btn-set-placement').addEventListener('click', function () {
        apiFetch('/api/admin/families/' + encodeURIComponent(fam.id) + '/sop', {
          method: 'POST',
          body: { action: 'set_placement', grade_id: document.getElementById('sop-placement').value }
        }).then(function () {
          loadFamilies();
          openFamilyDrawer(fam.id);
        });
      });

      document.getElementById('btn-confirm-trial').addEventListener('click', function () {
        var s = document.getElementById('sop-trial-start').value;
        var e = document.getElementById('sop-trial-end').value;
        var warnEl = document.getElementById('sop-trial-warning');
        apiFetch('/api/admin/families/' + encodeURIComponent(fam.id) + '/sop', {
          method: 'POST',
          body: { action: 'confirm_trial', trial_start_date: s, trial_end_date: e }
        }).then(function (r) {
          if (r.status === 409 && r.json && r.json.error) {
            warnEl.textContent = '⚠ Conflicto: ' + (r.json.error.conflicts || []).map(function (c) { return c.title_es + ' (' + c.start_date + ')'; }).join(', ');
            return;
          }
          loadFamilies();
          loadAlerts();
          openFamilyDrawer(fam.id);
        });
      });

      bodyEl.querySelectorAll('[data-checklist-key]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          apiFetch('/api/admin/families/' + encodeURIComponent(fam.id) + '/sop', {
            method: 'POST',
            body: {
              action: 'update_checklist',
              item_key: chk.getAttribute('data-checklist-key'),
              checked: chk.checked
            }
          }).then(function () {
            openFamilyDrawer(fam.id);
          });
        });
      });
    });
  }

  function loadGrades() {
    apiFetch('/api/admin/grades').then(function (resp) {
      if (!resp.json || !resp.json.ok) return;
      var data = resp.json.data;
      state.grades = (data.grades || []).filter(function (g) { return g.is_active !== false; });
      state.teachers = data.teachers || [];
      var cutoffInput = document.getElementById('input-age-cutoff');
      if (cutoffInput) cutoffInput.value = data.age_cutoff_date || '2026-08-31';

      var grid = document.getElementById('grades-grid');
      var enrolled = data.enrolled_children || [];
      var assignments = data.teacher_grade_assignments || [];

      if (grid) {
        grid.innerHTML = state.grades.map(function (g) {
          var nameEs = (g.translations_jsonb && g.translations_jsonb.es && g.translations_jsonb.es.name) || g.slug;
          var kids = enrolled.filter(function (c) { return c.assigned_grade_id === g.id || (!c.assigned_grade_id && c.estimated_grade_id === g.id); });
          var tIds = assignments.filter(function (a) { return a.grade_id === g.id; }).map(function (a) { return a.teacher_profile_id; });
          var tNames = state.teachers.filter(function (t) { return tIds.includes(t.id); }).map(function (t) { return t.full_name; });
          return '<article class="rws-grade-card">' +
            '<div class="rws-grade-card__header"><strong>' + esc(nameEs) + '</strong> <span style="font-size:0.8rem;color:var(--color-ink-muted);">(' + esc(g.min_age_years) + '–' + esc(g.max_age_years) + ' a.)</span></div>' +
            '<div class="rws-grade-card__body">' +
            '<div><strong>Estudiantes inscritos (' + kids.length + '):</strong> ' + (kids.length ? esc(kids.map(function (c) { return c.child_name; }).join(', ')) : 'Ninguno aún') + '</div>' +
            '<div><strong>Docentes asignados:</strong> ' + (tNames.length ? esc(tNames.join(', ')) : 'Sin asignar') + '</div>' +
            '</div></article>';
        }).join('');
      }

      var optHtml = state.grades.map(function (g) {
        return '<option value="' + esc(g.id) + '">' + esc((g.translations_jsonb && g.translations_jsonb.es && g.translations_jsonb.es.name) || g.slug) + '</option>';
      }).join('');
      var selA = document.getElementById('combine-a');
      var selB = document.getElementById('combine-b');
      if (selA) selA.innerHTML = optHtml;
      if (selB) selB.innerHTML = optHtml;
      if (selB && state.grades.length > 1) selB.selectedIndex = 1;
    });
  }

  function initBilingualTabs() {
    document.querySelectorAll('[data-bilingual-scope]').forEach(function (scope) {
      var tabs = scope.querySelectorAll('[data-lang-tab]');
      var panels = scope.querySelectorAll('[data-lang-panel]');
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          var lang = tab.getAttribute('data-lang-tab');
          tabs.forEach(function (t) {
            t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
          });
          panels.forEach(function (p) {
            p.setAttribute('data-lang-hidden', p.getAttribute('data-lang-panel') === lang ? 'false' : 'true');
          });
        });
      });
    });
  }

  function showInlineMessage(el, message, isError) {
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.textContent = message;
    el.hidden = false;
  }

  function clearFieldErrors(scope) {
    if (!scope) return;
    scope.querySelectorAll('.rws-field-error').forEach(function (el) {
      el.classList.remove('rws-field-error');
    });
  }

  function highlightMissingFields(scope, fieldMap, missingFields) {
    clearFieldErrors(scope);
    if (!Array.isArray(missingFields) || missingFields.length === 0) return;
    missingFields.forEach(function (mf) {
      var key = mf.lang + ':' + mf.field;
      var el = fieldMap[key] || fieldMap[mf.field];
      if (el) el.classList.add('rws-field-error');
    });
    var first = missingFields[0];
    if (first && (first.lang === 'en' || first.lang === 'es')) {
      var tab = scope.querySelector('[data-lang-tab="' + first.lang + '"]');
      if (tab) tab.click();
    }
  }

  function letterSlotLabel(l) {
    var s = Number(l.slot_number);
    if (s === 0) return 'Bienvenida (0)';
    if (l.calendar_month >= 1 && l.calendar_month <= 12) return MONTH_SHORT_ES[l.calendar_month] + ' (' + s + ')';
    if (s === 99) return 'Post-Visita (99)';
    if (s === 101) return 'SOP: Confirm. Trial';
    if (s === 102) return 'SOP: Agenda Jueves';
    if (s === 103) return 'SOP: Recordatorio';
    return 'Slot ' + s;
  }

  // ===========================================================================
  // SECTION 3 — BILINGUAL TEACHER PROFILE MANAGER (Story 4.1, FR-19)
  // ===========================================================================
  function resetTeacherForm() {
    var form = document.getElementById('form-teacher-editor');
    if (!form) return;
    form.reset();
    document.getElementById('teacher-id').value = '';
    document.getElementById('teacher-photo-url').value = '/assets/images/teacher-elena.svg';
    document.getElementById('teacher-sort-order').value = String((state.teachers.length || 0) + 1);
    document.getElementById('teacher-is-active').checked = true;
    document.getElementById('teacher-editor-heading').textContent = 'Nuevo Perfil Docente';
    clearFieldErrors(form);
    showInlineMessage(document.getElementById('teacher-form-error'), '');
    showInlineMessage(document.getElementById('teacher-form-success'), '');
  }

  function populateTeacherForm(t) {
    var en = (t.translations_jsonb && t.translations_jsonb.en) || {};
    var es = (t.translations_jsonb && t.translations_jsonb.es) || {};
    document.getElementById('teacher-id').value = t.id || '';
    document.getElementById('teacher-full-name').value = t.full_name || t.name || '';
    document.getElementById('teacher-photo-url').value = t.photo_url || '/assets/images/teacher-elena.svg';
    document.getElementById('teacher-sort-order').value = String(t.sort_order || 1);
    document.getElementById('teacher-is-active').checked = t.is_active !== false;
    document.getElementById('teacher-en-role').value = en.role_title || en.role || '';
    document.getElementById('teacher-en-training').value = en.training || '';
    document.getElementById('teacher-en-origin').value = en.origin || '';
    document.getElementById('teacher-en-inspiration').value = en.inspiration || '';
    document.getElementById('teacher-en-quote').value = en.quote || '';
    document.getElementById('teacher-en-alt').value = en.photo_alt || '';
    document.getElementById('teacher-es-role').value = es.role_title || es.role || '';
    document.getElementById('teacher-es-training').value = es.training || '';
    document.getElementById('teacher-es-origin').value = es.origin || '';
    document.getElementById('teacher-es-inspiration').value = es.inspiration || '';
    document.getElementById('teacher-es-quote').value = es.quote || '';
    document.getElementById('teacher-es-alt').value = es.photo_alt || '';
    document.getElementById('teacher-editor-heading').textContent = 'Editando: ' + (t.full_name || t.name || '');
    clearFieldErrors(document.getElementById('form-teacher-editor'));
    showInlineMessage(document.getElementById('teacher-form-error'), '');
    showInlineMessage(document.getElementById('teacher-form-success'), '');
    document.getElementById('form-teacher-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function submitTeacherForm(forceDraft) {
    var form = document.getElementById('form-teacher-editor');
    var errEl = document.getElementById('teacher-form-error');
    var okEl = document.getElementById('teacher-form-success');
    showInlineMessage(errEl, '');
    showInlineMessage(okEl, '');

    var id = document.getElementById('teacher-id').value.trim();
    var isActive = forceDraft ? false : document.getElementById('teacher-is-active').checked;
    var payload = {
      full_name: document.getElementById('teacher-full-name').value,
      photo_url: document.getElementById('teacher-photo-url').value,
      sort_order: Number(document.getElementById('teacher-sort-order').value) || 1,
      is_active: isActive,
      translations_jsonb: {
        en: {
          role_title: document.getElementById('teacher-en-role').value,
          training: document.getElementById('teacher-en-training').value,
          origin: document.getElementById('teacher-en-origin').value,
          inspiration: document.getElementById('teacher-en-inspiration').value,
          quote: document.getElementById('teacher-en-quote').value,
          photo_alt: document.getElementById('teacher-en-alt').value
        },
        es: {
          role_title: document.getElementById('teacher-es-role').value,
          training: document.getElementById('teacher-es-training').value,
          origin: document.getElementById('teacher-es-origin').value,
          inspiration: document.getElementById('teacher-es-inspiration').value,
          quote: document.getElementById('teacher-es-quote').value,
          photo_alt: document.getElementById('teacher-es-alt').value
        }
      }
    };

    var url = id ? '/api/admin/teachers/' + encodeURIComponent(id) : '/api/admin/teachers';
    var method = id ? 'PUT' : 'POST';

    apiFetch(url, { method: method, body: payload }).then(function (r) {
      if (!r.json || !r.json.ok) {
        var err = (r.json && r.json.error) || {};
        showInlineMessage(errEl, err.message || 'No se pudo guardar el perfil.', true);
        highlightMissingFields(form, {
          full_name: document.getElementById('teacher-full-name'),
          'en:role_title': document.getElementById('teacher-en-role'),
          'en:training': document.getElementById('teacher-en-training'),
          'en:origin': document.getElementById('teacher-en-origin'),
          'en:inspiration': document.getElementById('teacher-en-inspiration'),
          'es:role_title': document.getElementById('teacher-es-role'),
          'es:training': document.getElementById('teacher-es-training'),
          'es:origin': document.getElementById('teacher-es-origin'),
          'es:inspiration': document.getElementById('teacher-es-inspiration')
        }, err.missing_fields || []);
        return;
      }
      clearFieldErrors(form);
      showInlineMessage(
        okEl,
        isActive
          ? '✓ Perfil publicado inmediatamente en /our-teachers/ y /es/our-teachers/.'
          : '✓ Borrador guardado (Inactivo — oculto del sitio público).'
      );
      loadTeachers();
    });
  }

  function loadTeachers() {
    var listEl = document.getElementById('teachers-list');
    if (!listEl) return;
    apiFetch('/api/admin/teachers').then(function (resp) {
      if (!resp.json || !resp.json.ok) return;
      state.teachers = (resp.json.data && resp.json.data.teachers) || [];
      if (state.teachers.length === 0) {
        listEl.innerHTML = '<div class="rws-drawer__card">No hay maestros registrados todavía.</div>';
        return;
      }
      listEl.innerHTML = state.teachers.map(function (t, idx) {
        var active = t.is_active !== false;
        var roleEs = (t.translations_jsonb && t.translations_jsonb.es && (t.translations_jsonb.es.role_title || t.translations_jsonb.es.role)) || '';
        return '<article class="rws-pipeline-row" data-teacher-row="' + esc(t.id) + '">' +
          '<div class="rws-pipeline-row__head">' +
          '<div><strong>' + esc(t.full_name || t.name) + '</strong> · <span style="font-size:0.88rem;color:var(--color-ink-muted);">' + esc(roleEs) + '</span>' +
          '<div style="margin-top:0.25rem;"><span class="rws-badge ' + (active ? 'rws-badge--paid' : 'rws-badge--inactive') + '">' + (active ? 'Activo (Público)' : 'Inactivo / Borrador') + '</span> <span class="rws-badge">Orden ' + esc(t.sort_order) + '</span></div></div>' +
          '<div style="display:flex;gap:0.4rem;flex-wrap:wrap;">' +
          '<button type="button" class="rws-pill-btn" data-teacher-move="up" data-idx="' + idx + '"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button type="button" class="rws-pill-btn" data-teacher-move="down" data-idx="' + idx + '"' + (idx === state.teachers.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button type="button" class="rws-btn rws-btn--secondary" data-teacher-edit="' + esc(t.id) + '" style="padding:0.4rem 0.9rem;font-size:0.85rem;">Editar</button>' +
          '<button type="button" class="rws-pill-btn" data-teacher-toggle="' + esc(t.id) + '" data-next-active="' + String(!active) + '">' + (active ? 'Desactivar' : 'Activar') + '</button>' +
          '</div></div></article>';
      }).join('');

      listEl.querySelectorAll('[data-teacher-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var t = state.teachers.find(function (x) { return x.id === btn.getAttribute('data-teacher-edit'); });
          if (t) populateTeacherForm(t);
        });
      });

      listEl.querySelectorAll('[data-teacher-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tid = btn.getAttribute('data-teacher-toggle');
          var nextActive = btn.getAttribute('data-next-active') === 'true';
          apiFetch('/api/admin/teachers/' + encodeURIComponent(tid) + '/status', {
            method: 'PATCH',
            body: { is_active: nextActive }
          }).then(function (r) {
            if (!r.json || !r.json.ok) {
              var msg = (r.json && r.json.error && r.json.error.message) || 'No se pudo cambiar el estado.';
              showInlineMessage(document.getElementById('teacher-form-error'), msg, true);
              return;
            }
            showUndoToast(nextActive ? 'Maestro activado en /our-teachers/.' : 'Maestro desactivado (oculto del sitio).', null);
            loadTeachers();
          });
        });
      });

      listEl.querySelectorAll('[data-teacher-move]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var dir = btn.getAttribute('data-teacher-move');
          var idx = Number(btn.getAttribute('data-idx'));
          var targetIdx = dir === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= state.teachers.length) return;
          var ids = state.teachers.map(function (t) { return t.id; });
          var tmp = ids[idx];
          ids[idx] = ids[targetIdx];
          ids[targetIdx] = tmp;
          apiFetch('/api/admin/teachers/reorder', {
            method: 'POST',
            body: { ordered_ids: ids }
          }).then(function () {
            loadTeachers();
          });
        });
      });
    });
  }

  // ===========================================================================
  // SECTION 4 — LETTERS, SOP TEMPLATES, BROADCAST & FEEDBACK INBOX (Story 4.2)
  // ===========================================================================
  function populateLetterForm(letter) {
    if (!letter) return;
    var en = (letter.translations_jsonb && letter.translations_jsonb.en) || {};
    var es = (letter.translations_jsonb && letter.translations_jsonb.es) || {};
    document.getElementById('letter-slot-select').value = String(letter.slot_number);
    document.getElementById('letter-cadence-days').value = String(letter.send_cadence_days !== undefined ? letter.send_cadence_days : 30);
    document.getElementById('letter-send-day').value = letter.send_day_of_month ? String(letter.send_day_of_month) : '';
    document.getElementById('letter-is-active').checked = letter.is_active !== false;
    document.getElementById('letter-en-subject').value = en.subject || '';
    document.getElementById('letter-en-preview').value = en.preview_text || '';
    document.getElementById('letter-en-body').value = en.body_markdown || '';
    document.getElementById('letter-es-subject').value = es.subject || '';
    document.getElementById('letter-es-preview').value = es.preview_text || '';
    document.getElementById('letter-es-body').value = es.body_markdown || '';
    document.querySelectorAll('[data-letter-pill]').forEach(function (p) {
      p.setAttribute('aria-pressed', p.getAttribute('data-letter-pill') === String(letter.slot_number) ? 'true' : 'false');
    });
    clearFieldErrors(document.getElementById('form-letter-editor'));
    showInlineMessage(document.getElementById('letter-form-error'), '');
    showInlineMessage(document.getElementById('letter-form-success'), '');
  }

  function loadLetters() {
    var selectEl = document.getElementById('letter-slot-select');
    var pillsEl = document.getElementById('letter-slot-pills');
    if (!selectEl) return;
    apiFetch('/api/admin/letters').then(function (resp) {
      if (!resp.json || !resp.json.ok) return;
      state.letters = (resp.json.data && resp.json.data.letters) || [];
      var currentSlot = selectEl.value;
      selectEl.innerHTML = state.letters.map(function (l) {
        return '<option value="' + esc(l.slot_number) + '">' + esc(letterSlotLabel(l)) + '</option>';
      }).join('');
      if (pillsEl) {
        pillsEl.innerHTML = state.letters.map(function (l) {
          return '<button type="button" class="rws-pill-btn" data-letter-pill="' + esc(l.slot_number) + '" aria-pressed="false">' + esc(letterSlotLabel(l)) + '</button>';
        }).join('');
        pillsEl.querySelectorAll('[data-letter-pill]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var found = state.letters.find(function (x) { return String(x.slot_number) === btn.getAttribute('data-letter-pill'); });
            if (found) populateLetterForm(found);
          });
        });
      }
      var target = state.letters.find(function (l) { return String(l.slot_number) === currentSlot; }) || state.letters[0];
      if (target) populateLetterForm(target);
    });
  }

  function loadFeedbacks() {
    var el = document.getElementById('feedbacks-inbox');
    if (!el) return;
    apiFetch('/api/admin/feedbacks').then(function (resp) {
      if (!resp.json || !resp.json.ok) return;
      var fbs = (resp.json.data && resp.json.data.feedbacks) || [];
      if (fbs.length === 0) {
        el.innerHTML = '<p style="font-size:0.9rem;color:var(--color-ink-muted);margin:0;">Aún no se han recibido reflexiones post-visita.</p>';
        return;
      }
      el.innerHTML = fbs.map(function (fb) {
        return '<article class="rws-pipeline-row">' +
          '<div class="rws-pipeline-row__head">' +
          '<div><strong>' + esc(fb.parent_names || 'Familia') + '</strong> <span style="font-size:0.82rem;color:var(--color-ink-muted);">(' + esc(fb.reference_code) + ') · ' + esc((fb.submitted_at || '').slice(0, 10)) + '</span>' +
          '<div style="font-size:0.88rem;margin-top:0.25rem;">' + esc(fb.experience_reflection || '') + ' ' + esc(fb.children_impression || '') + '</div>' +
          '<div style="margin-top:0.3rem;display:flex;gap:0.35rem;flex-wrap:wrap;">' +
          (fb.interested_in_trial ? '<span class="rws-badge rws-badge--paid">Interés en Trial</span>' : '') +
          (fb.interested_in_lots ? '<span class="rws-badge rws-badge--lot">Interés en Lotes</span>' : '') +
          '</div></div>' +
          '<button type="button" class="rws-btn rws-btn--secondary" data-open-feedback-family="' + esc(fb.family_id) + '" style="padding:0.4rem 0.9rem;font-size:0.85rem;">Abrir ficha</button>' +
          '</div></article>';
      }).join('');
      el.querySelectorAll('[data-open-feedback-family]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openFamilyDrawer(btn.getAttribute('data-open-feedback-family'));
        });
      });
    });
  }

  function runBroadcastPreview() {
    var box = document.getElementById('broadcast-preview-box');
    var payload = {
      segment: {
        quick_filter: document.getElementById('broadcast-quick-filter').value,
        birth_date_from: document.getElementById('broadcast-dob-from').value,
        birth_date_to: document.getElementById('broadcast-dob-to').value
      }
    };
    apiFetch('/api/admin/broadcast/preview', { method: 'POST', body: payload }).then(function (r) {
      if (!r.json || !r.json.ok || !box) return;
      var d = r.json.data;
      box.textContent =
        'Destinatarios elegibles: ' + d.recipient_count +
        ' (EN: ' + d.locale_breakdown.en + ' · ES: ' + d.locale_breakdown.es + ')' +
        ' — Excluidos por baja o descarte: ' + d.excluded_count + '.';
      box.hidden = false;
    });
  }

  // ===========================================================================
  // SECTION 5 — SCHOOL CALENDAR MANAGER (Story 4.3, FR-20B)
  // ===========================================================================
  function resetCalendarForm() {
    var form = document.getElementById('form-calendar-editor');
    if (!form) return;
    form.reset();
    document.getElementById('cal-id').value = '';
    document.getElementById('cal-sort-order').value = '100';
    document.getElementById('cal-editor-heading').textContent = 'Nuevo Evento de Calendario';
    clearFieldErrors(form);
    showInlineMessage(document.getElementById('cal-form-error'), '');
    showInlineMessage(document.getElementById('cal-form-success'), '');
  }

  function populateCalendarForm(ev) {
    var en = (ev.translations_jsonb && ev.translations_jsonb.en) || {};
    var es = (ev.translations_jsonb && ev.translations_jsonb.es) || {};
    document.getElementById('cal-id').value = ev.id || '';
    document.getElementById('cal-start-date').value = ev.start_date || '';
    document.getElementById('cal-end-date').value = ev.end_date || '';
    document.getElementById('cal-category').value = ev.event_category || 'academic_term';
    document.getElementById('cal-visibility').value = ev.visibility || 'public';
    document.getElementById('cal-sort-order').value = String(ev.sort_order || 100);
    document.getElementById('cal-en-title').value = en.title || '';
    document.getElementById('cal-en-desc').value = en.description || '';
    document.getElementById('cal-en-location').value = en.location_label || '';
    document.getElementById('cal-es-title').value = es.title || '';
    document.getElementById('cal-es-desc').value = es.description || '';
    document.getElementById('cal-es-location').value = es.location_label || '';
    document.getElementById('cal-editor-heading').textContent = 'Editando evento: ' + (es.title || en.title || ev.id);
    clearFieldErrors(document.getElementById('form-calendar-editor'));
    showInlineMessage(document.getElementById('cal-form-error'), '');
    showInlineMessage(document.getElementById('cal-form-success'), '');
    document.getElementById('form-calendar-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function loadCalendar() {
    var listEl = document.getElementById('calendar-list');
    if (!listEl) return;
    apiFetch('/api/admin/calendar').then(function (resp) {
      if (!resp.json || !resp.json.ok) return;
      state.calendarEvents = (resp.json.data && resp.json.data.events) || [];
      if (state.calendarEvents.length === 0) {
        listEl.innerHTML = '<div class="rws-drawer__card">Sin eventos registrados.</div>';
        return;
      }
      listEl.innerHTML = state.calendarEvents.map(function (ev) {
        var titleEs = (ev.translations_jsonb && ev.translations_jsonb.es && ev.translations_jsonb.es.title) || ev.id;
        var visCls = ev.visibility === 'public' ? 'rws-badge--paid' : 'rws-badge--internal';
        var catCls = ev.event_category === 'festival' ? 'rws-badge--festival' : (ev.event_category === 'holiday_break' || ev.event_category === 'field_trip') ? 'rws-badge--lot' : '';
        return '<article class="rws-pipeline-row">' +
          '<div class="rws-pipeline-row__head">' +
          '<div><strong>' + esc(titleEs) + '</strong> · <span style="font-size:0.88rem;color:var(--color-ink-muted);">' + esc(ev.start_date) + ' – ' + esc(ev.end_date) + '</span>' +
          '<div style="margin-top:0.25rem;display:flex;gap:0.35rem;flex-wrap:wrap;">' +
          '<span class="rws-badge ' + catCls + '">' + esc(CATEGORY_LABELS[ev.event_category] || ev.event_category) + '</span>' +
          '<span class="rws-badge ' + visCls + '">' + (ev.visibility === 'public' ? 'Público' : 'Solo Interno') + '</span>' +
          '</div></div>' +
          '<div style="display:flex;gap:0.4rem;flex-wrap:wrap;">' +
          '<button type="button" class="rws-btn rws-btn--secondary" data-cal-edit="' + esc(ev.id) + '" style="padding:0.4rem 0.9rem;font-size:0.85rem;">Editar</button>' +
          '<button type="button" class="rws-pill-btn" data-cal-delete="' + esc(ev.id) + '">Eliminar</button>' +
          '</div></div></article>';
      }).join('');

      listEl.querySelectorAll('[data-cal-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var ev = state.calendarEvents.find(function (x) { return x.id === btn.getAttribute('data-cal-edit'); });
          if (ev) populateCalendarForm(ev);
        });
      });
      listEl.querySelectorAll('[data-cal-delete]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-cal-delete');
          apiFetch('/api/admin/calendar/' + encodeURIComponent(id), { method: 'DELETE' }).then(function () {
            showUndoToast('Evento eliminado del calendario escolar.', null);
            loadCalendar();
          });
        });
      });
    });
  }

  // ===========================================================================
  // SECTION 6 — TUITION & TRIAL COST MANAGER (Story 4.3, FR-20C)
  // ===========================================================================
  function loadTuition() {
    var listEl = document.getElementById('tuition-editor-list');
    if (!listEl) return;
    apiFetch('/api/admin/tuition').then(function (resp) {
      if (!resp.json || !resp.json.ok) return;
      state.tuitionData = resp.json.data;
      var tfs = state.tuitionData.trial_fee_summary;
      if (tfs) {
        var en = (tfs.translations_jsonb && tfs.translations_jsonb.en) || {};
        var es = (tfs.translations_jsonb && tfs.translations_jsonb.es) || {};
        document.getElementById('trial-fee-amount').value = String(tfs.amount !== undefined ? tfs.amount : 150);
        document.getElementById('trial-fee-currency').value = state.tuitionData.currency || 'USD';
        document.getElementById('trial-fee-en-title').value = en.title || '';
        document.getElementById('trial-fee-en-desc').value = en.description || '';
        document.getElementById('trial-fee-es-title').value = es.title || '';
        document.getElementById('trial-fee-es-desc').value = es.description || '';
      }

      var schedules = state.tuitionData.schedules || [];
      listEl.innerHTML = schedules.map(function (s) {
        var en = (s.translations_jsonb && s.translations_jsonb.en) || {};
        var es = (s.translations_jsonb && s.translations_jsonb.es) || {};
        return '<form class="rws-bilingual-editor" data-tuition-grade-form="' + esc(s.grade_id) + '" data-grade-slug="' + esc(s.grade_slug) + '" novalidate>' +
          '<h3 style="margin:0;font-size:1.2rem;">' + esc(s.grade_name_es) + ' <span style="font-size:0.85rem;color:var(--color-ink-muted);">(' + esc(s.grade_name_en) + ')</span></h3>' +
          '<div class="rws-tuition-edit-grid">' +
          '<div><label class="rws-label">Anual ($)</label><input type="number" step="0.01" min="0" name="annual_tuition" class="rws-input" value="' + esc(s.annual_tuition) + '" /></div>' +
          '<div><label class="rws-label">Semestral ($)</label><input type="number" step="0.01" min="0" name="semester_tuition" class="rws-input" value="' + esc(s.semester_tuition) + '" /></div>' +
          '<div><label class="rws-label">Materiales ($)</label><input type="number" step="0.01" min="0" name="materials_fee" class="rws-input" value="' + esc(s.materials_fee) + '" /></div>' +
          '<div><label class="rws-label">Trial ($)</label><input type="number" step="0.01" min="0" name="trial_fee" class="rws-input" value="' + esc(s.trial_fee) + '" /></div>' +
          '</div>' +
          '<div class="rws-bilingual-grid">' +
          '<div class="rws-bilingual-col"><p class="rws-bilingual-col__title">English (EN)</p>' +
          '<div><label class="rws-label">Schedule *</label><input type="text" name="en_schedule" class="rws-input" value="' + esc(en.schedule_label || '') + '" /></div>' +
          '<div><label class="rws-label">Materials Description *</label><textarea name="en_materials" class="rws-textarea">' + esc(en.materials_description || '') + '</textarea></div>' +
          '<div><label class="rws-label">Notes</label><input type="text" name="en_notes" class="rws-input" value="' + esc(en.notes || '') + '" /></div>' +
          '</div>' +
          '<div class="rws-bilingual-col"><p class="rws-bilingual-col__title">Español (ES)</p>' +
          '<div><label class="rws-label">Horario *</label><input type="text" name="es_schedule" class="rws-input" value="' + esc(es.schedule_label || '') + '" /></div>' +
          '<div><label class="rws-label">Descripción de materiales *</label><textarea name="es_materials" class="rws-textarea">' + esc(es.materials_description || '') + '</textarea></div>' +
          '<div><label class="rws-label">Notas</label><input type="text" name="es_notes" class="rws-input" value="' + esc(es.notes || '') + '" /></div>' +
          '</div></div>' +
          '<div class="rws-inline-error" data-grade-err hidden></div>' +
          '<div class="rws-inline-success" data-grade-ok hidden></div>' +
          '<div class="rws-editor-actions"><button type="submit" class="rws-btn rws-btn--primary">Guardar costos de este grado</button></div>' +
          '</form>';
      }).join('');

      listEl.querySelectorAll('[data-tuition-grade-form]').forEach(function (gForm) {
        gForm.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var errEl = gForm.querySelector('[data-grade-err]');
          var okEl = gForm.querySelector('[data-grade-ok]');
          showInlineMessage(errEl, '');
          showInlineMessage(okEl, '');
          apiFetch('/api/admin/tuition', {
            method: 'PUT',
            body: {
              currency: document.getElementById('trial-fee-currency').value || 'USD',
              schedule: {
                grade_id: gForm.getAttribute('data-tuition-grade-form'),
                grade_slug: gForm.getAttribute('data-grade-slug'),
                annual_tuition: Number(gForm.elements.annual_tuition.value),
                semester_tuition: Number(gForm.elements.semester_tuition.value),
                materials_fee: Number(gForm.elements.materials_fee.value),
                trial_fee: Number(gForm.elements.trial_fee.value),
                translations_jsonb: {
                  en: {
                    schedule_label: gForm.elements.en_schedule.value,
                    materials_description: gForm.elements.en_materials.value,
                    notes: gForm.elements.en_notes.value
                  },
                  es: {
                    schedule_label: gForm.elements.es_schedule.value,
                    materials_description: gForm.elements.es_materials.value,
                    notes: gForm.elements.es_notes.value
                  }
                }
              }
            }
          }).then(function (r) {
            if (!r.json || !r.json.ok) {
              showInlineMessage(errEl, (r.json && r.json.error && r.json.error.message) || 'No se pudo guardar.', true);
              return;
            }
            showInlineMessage(okEl, '✓ Costos actualizados en vivo en /admissions-tuition/ y /es/admissions-tuition/.');
          });
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSidebarNav();
    initBilingualTabs();
    loadMe();
    loadAlerts();
    loadFamilies();

    document.querySelectorAll('[data-quick-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.quickFilter = btn.getAttribute('data-quick-filter') || '';
        document.querySelectorAll('[data-quick-filter]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        loadFamilies();
      });
    });

    var applyBtn = document.getElementById('btn-apply-filters');
    if (applyBtn) applyBtn.addEventListener('click', loadFamilies);
    var clearBtn = document.getElementById('btn-clear-filters');
    if (clearBtn) clearBtn.addEventListener('click', clearFilters);
    var closeDrawerBtn = document.getElementById('drawer-close-btn');
    if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeFamilyDrawer);

    var undoBtn = document.getElementById('admin-undo-btn');
    if (undoBtn) {
      undoBtn.addEventListener('click', function () {
        if (!state.undoToken) return;
        apiFetch('/api/alerts/undo', {
          method: 'POST',
          body: { undo_token: state.undoToken }
        }).then(function () {
          showUndoToast('Acción deshecha correctamente.', null);
          loadAlerts();
          loadFamilies();
        });
      });
    }

    var handoffBtn = document.getElementById('btn-handoff-broadcast');
    if (handoffBtn) {
      handoffBtn.addEventListener('click', function () {
        var b = document.getElementById('comms-segment-banner');
        if (b) {
          b.textContent = 'Segmento cargado desde Sección 1: ' + state.lastFamilies.length + ' familia(s) (' + state.lastMatchedChildren + ' niño(s)).';
          b.hidden = false;
        }
        var qf = document.getElementById('broadcast-quick-filter');
        var bf = document.getElementById('broadcast-dob-from');
        var bt = document.getElementById('broadcast-dob-to');
        if (qf) qf.value = state.quickFilter || '';
        if (bf) bf.value = (document.getElementById('filter-dob-from') && document.getElementById('filter-dob-from').value) || '';
        if (bt) bt.value = (document.getElementById('filter-dob-to') && document.getElementById('filter-dob-to').value) || '';
        if (window._rwsOpenAdminSection) window._rwsOpenAdminSection('comms');
        runBroadcastPreview();
      });
    }

    // Section 3: Teacher Editor listeners
    var newTeacherBtn = document.getElementById('btn-new-teacher');
    if (newTeacherBtn) newTeacherBtn.addEventListener('click', resetTeacherForm);
    var resetTeacherBtn = document.getElementById('btn-reset-teacher');
    if (resetTeacherBtn) resetTeacherBtn.addEventListener('click', resetTeacherForm);
    var teacherDraftBtn = document.getElementById('btn-save-teacher-draft');
    if (teacherDraftBtn) teacherDraftBtn.addEventListener('click', function () { submitTeacherForm(true); });
    var teacherForm = document.getElementById('form-teacher-editor');
    if (teacherForm) {
      teacherForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        submitTeacherForm(false);
      });
    }

    // Section 4: Letters Editor & Broadcast listeners
    var letterSelect = document.getElementById('letter-slot-select');
    if (letterSelect) {
      letterSelect.addEventListener('change', function () {
        var found = state.letters.find(function (l) { return String(l.slot_number) === letterSelect.value; });
        if (found) populateLetterForm(found);
      });
    }
    var letterForm = document.getElementById('form-letter-editor');
    if (letterForm) {
      letterForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var errEl = document.getElementById('letter-form-error');
        var okEl = document.getElementById('letter-form-success');
        showInlineMessage(errEl, '');
        showInlineMessage(okEl, '');
        var slot = document.getElementById('letter-slot-select').value;
        var domVal = document.getElementById('letter-send-day').value;
        apiFetch('/api/admin/letters/' + encodeURIComponent(slot), {
          method: 'PUT',
          body: {
            send_cadence_days: Number(document.getElementById('letter-cadence-days').value) || 0,
            send_day_of_month: domVal ? Number(domVal) : null,
            is_active: document.getElementById('letter-is-active').checked,
            translations_jsonb: {
              en: {
                subject: document.getElementById('letter-en-subject').value,
                preview_text: document.getElementById('letter-en-preview').value,
                body_markdown: document.getElementById('letter-en-body').value
              },
              es: {
                subject: document.getElementById('letter-es-subject').value,
                preview_text: document.getElementById('letter-es-preview').value,
                body_markdown: document.getElementById('letter-es-body').value
              }
            }
          }
        }).then(function (r) {
          if (!r.json || !r.json.ok) {
            var err = (r.json && r.json.error) || {};
            showInlineMessage(errEl, err.message || 'No se pudo guardar la carta.', true);
            highlightMissingFields(letterForm, {
              'en:subject': document.getElementById('letter-en-subject'),
              'en:body_markdown': document.getElementById('letter-en-body'),
              'es:subject': document.getElementById('letter-es-subject'),
              'es:body_markdown': document.getElementById('letter-es-body')
            }, err.missing_fields || []);
            return;
          }
          clearFieldErrors(letterForm);
          showInlineMessage(okEl, '✓ Carta guardada y lista para los próximos envíos automáticos.');
          loadLetters();
        });
      });
    }

    var previewCastBtn = document.getElementById('btn-preview-broadcast');
    if (previewCastBtn) previewCastBtn.addEventListener('click', runBroadcastPreview);
    var castForm = document.getElementById('form-broadcast');
    if (castForm) {
      castForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var errEl = document.getElementById('broadcast-form-error');
        var okEl = document.getElementById('broadcast-form-success');
        showInlineMessage(errEl, '');
        showInlineMessage(okEl, '');
        apiFetch('/api/admin/broadcast', {
          method: 'POST',
          body: {
            segment: {
              quick_filter: document.getElementById('broadcast-quick-filter').value,
              birth_date_from: document.getElementById('broadcast-dob-from').value,
              birth_date_to: document.getElementById('broadcast-dob-to').value
            },
            translations_jsonb: {
              en: {
                subject: document.getElementById('broadcast-en-subject').value,
                body_markdown: document.getElementById('broadcast-en-body').value
              },
              es: {
                subject: document.getElementById('broadcast-es-subject').value,
                body_markdown: document.getElementById('broadcast-es-body').value
              }
            }
          }
        }).then(function (r) {
          if (!r.json || !r.json.ok) {
            var err = (r.json && r.json.error) || {};
            showInlineMessage(errEl, err.message || 'No se pudo enviar el comunicado.', true);
            highlightMissingFields(castForm, {
              'en:subject': document.getElementById('broadcast-en-subject'),
              'en:body_markdown': document.getElementById('broadcast-en-body'),
              'es:subject': document.getElementById('broadcast-es-subject'),
              'es:body_markdown': document.getElementById('broadcast-es-body')
            }, err.missing_fields || []);
            return;
          }
          clearFieldErrors(castForm);
          var d = r.json.data;
          showInlineMessage(okEl, '✓ Comunicado enviado a ' + d.sent_count + ' familia(s) (EN: ' + d.locale_breakdown.en + ', ES: ' + d.locale_breakdown.es + '; excluidas: ' + d.excluded_count + ').');
        });
      });
    }

    // Section 5: Calendar Manager listeners
    var newCalBtn = document.getElementById('btn-new-calendar-event');
    if (newCalBtn) newCalBtn.addEventListener('click', resetCalendarForm);
    var resetCalBtn = document.getElementById('btn-reset-calendar');
    if (resetCalBtn) resetCalBtn.addEventListener('click', resetCalendarForm);
    var calForm = document.getElementById('form-calendar-editor');
    if (calForm) {
      calForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var errEl = document.getElementById('cal-form-error');
        var okEl = document.getElementById('cal-form-success');
        showInlineMessage(errEl, '');
        showInlineMessage(okEl, '');
        var id = document.getElementById('cal-id').value.trim();
        var url = id ? '/api/admin/calendar/' + encodeURIComponent(id) : '/api/admin/calendar';
        var method = id ? 'PUT' : 'POST';
        apiFetch(url, {
          method: method,
          body: {
            start_date: document.getElementById('cal-start-date').value,
            end_date: document.getElementById('cal-end-date').value,
            event_category: document.getElementById('cal-category').value,
            visibility: document.getElementById('cal-visibility').value,
            sort_order: Number(document.getElementById('cal-sort-order').value) || 100,
            translations_jsonb: {
              en: {
                title: document.getElementById('cal-en-title').value,
                description: document.getElementById('cal-en-desc').value,
                location_label: document.getElementById('cal-en-location').value
              },
              es: {
                title: document.getElementById('cal-es-title').value,
                description: document.getElementById('cal-es-desc').value,
                location_label: document.getElementById('cal-es-location').value
              }
            }
          }
        }).then(function (r) {
          if (!r.json || !r.json.ok) {
            var err = (r.json && r.json.error) || {};
            showInlineMessage(errEl, err.message || 'No se pudo guardar el evento.', true);
            highlightMissingFields(calForm, {
              'en:title': document.getElementById('cal-en-title'),
              'en:description': document.getElementById('cal-en-desc'),
              'es:title': document.getElementById('cal-es-title'),
              'es:description': document.getElementById('cal-es-desc')
            }, err.missing_fields || []);
            return;
          }
          clearFieldErrors(calForm);
          showInlineMessage(okEl, '✓ Evento guardado y sincronizado en /visit/ y /rise-community/.');
          loadCalendar();
        });
      });
    }

    // Section 6: Trial Fee Summary listener
    var trialFeeForm = document.getElementById('form-trial-fee');
    if (trialFeeForm) {
      trialFeeForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var errEl = document.getElementById('trial-fee-error');
        var okEl = document.getElementById('trial-fee-success');
        showInlineMessage(errEl, '');
        showInlineMessage(okEl, '');
        apiFetch('/api/admin/tuition', {
          method: 'PUT',
          body: {
            currency: document.getElementById('trial-fee-currency').value || 'USD',
            sync_to_grades: document.getElementById('trial-fee-sync').checked,
            trial_fee_summary: {
              amount: Number(document.getElementById('trial-fee-amount').value),
              translations_jsonb: {
                en: {
                  title: document.getElementById('trial-fee-en-title').value,
                  description: document.getElementById('trial-fee-en-desc').value
                },
                es: {
                  title: document.getElementById('trial-fee-es-title').value,
                  description: document.getElementById('trial-fee-es-desc').value
                }
              }
            }
          }
        }).then(function (r) {
          if (!r.json || !r.json.ok) {
            var err = (r.json && r.json.error) || {};
            showInlineMessage(errEl, err.message || 'No se pudo guardar el costo del Trial.', true);
            highlightMissingFields(trialFeeForm, {
              'en:title': document.getElementById('trial-fee-en-title'),
              'en:description': document.getElementById('trial-fee-en-desc'),
              'es:title': document.getElementById('trial-fee-es-title'),
              'es:description': document.getElementById('trial-fee-es-desc')
            }, err.missing_fields || []);
            return;
          }
          clearFieldErrors(trialFeeForm);
          showInlineMessage(okEl, '✓ Costo del Trial actualizado en vivo en /admissions-tuition/.');
          loadTuition();
        });
      });
    }

    var digestBtn = document.getElementById('btn-thursday-digest');
    if (digestBtn) {
      digestBtn.addEventListener('click', function () {
        apiFetch('/api/admin/sop/thursday-digest', { method: 'POST', body: {} }).then(function (r) {
          var d = r.json && r.json.data;
          showUndoToast('Agenda del Jueves generada (' + (d ? d.entries.length : 0) + ' trial(s), ' + (d ? d.unpaid_count : 0) + ' sin pago).', null);
        });
      });
    }

    var remBtn = document.getElementById('btn-day-reminders');
    if (remBtn) {
      remBtn.addEventListener('click', function () {
        apiFetch('/api/admin/sop/day-before-reminders', { method: 'POST', body: {} }).then(function (r) {
          var d = r.json && r.json.data;
          showUndoToast('Recordatorios procesados (' + (d && d.reminders ? d.reminders.dispatchedCount : 0) + ' día antes).', null);
        });
      });
    }

    var cutoffForm = document.getElementById('form-age-cutoff');
    if (cutoffForm) {
      cutoffForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var val = document.getElementById('input-age-cutoff').value;
        apiFetch('/api/admin/config/age-cutoff', {
          method: 'PATCH',
          body: { age_cutoff_date: val }
        }).then(function (r) {
          var fb = document.getElementById('cutoff-feedback');
          if (fb && r.json && r.json.ok) {
            fb.textContent = '✓ Fecha actualizada (' + r.json.data.recalculated_children_count + ' niño(s) recalculados).';
          }
          loadFamilies();
        });
      });
    }

    var createGradeForm = document.getElementById('form-create-grade');
    if (createGradeForm) {
      createGradeForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var levels = document.getElementById('new-grade-levels').value.split(',').map(function (n) { return Number(n.trim()); }).filter(function (n) { return !isNaN(n); });
        apiFetch('/api/admin/grades', {
          method: 'POST',
          body: {
            grade_levels: levels,
            min_age_years: Number(document.getElementById('new-grade-min').value),
            max_age_years: Number(document.getElementById('new-grade-max').value),
            translations_jsonb: {
              en: { name: document.getElementById('new-grade-en').value },
              es: { name: document.getElementById('new-grade-es').value }
            }
          }
        }).then(function (r) {
          if (r.json && r.json.ok) {
            createGradeForm.reset();
            loadGrades();
            loadFamilies();
          }
        });
      });
    }

    var combineForm = document.getElementById('form-combine-grades');
    if (combineForm) {
      combineForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var idA = document.getElementById('combine-a').value;
        var idB = document.getElementById('combine-b').value;
        apiFetch('/api/admin/grades/combine', {
          method: 'POST',
          body: {
            source_grade_ids: [idA, idB],
            translations_jsonb: {
              en: { name: document.getElementById('combine-en').value },
              es: { name: document.getElementById('combine-es').value }
            }
          }
        }).then(function (r) {
          if (r.json && r.json.ok) {
            combineForm.reset();
            loadGrades();
            loadFamilies();
          }
        });
      });
    }
  });
})();
