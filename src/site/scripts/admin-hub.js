/**
 * RISE Waldorf School (crwaldorf.org) — Admin Hub Client Controller (admin-hub.js)
 * Drives Sections 1 & 2, top-pinned 1-click alerts with 60s Undo grace window,
 * Pre-Trial & 9-item Day-of SOP Checklists, field-trip clash warnings, and
 * read-only live previews for Sections 3–6 (editors arrive in Epic 4).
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
      if (key === 'teachers' || key === 'comms' || key === 'calendar' || key === 'tuition') loadOverview();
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

  function loadOverview() {
    apiFetch('/api/admin/overview').then(function (resp) {
      if (!resp.json || !resp.json.ok) return;
      var d = resp.json.data;
      var tEl = document.getElementById('preview-teachers');
      if (tEl) {
        tEl.innerHTML = (d.teachers || []).map(function (t) {
          return '<article class="rws-grade-card"><div class="rws-grade-card__header"><strong>' + esc(t.full_name || t.name) + '</strong></div>' +
            '<div class="rws-grade-card__body">' + esc(t.is_active !== false ? 'Activo' : 'Inactivo') + '</div></article>';
        }).join('');
      }
      var fEl = document.getElementById('preview-feedbacks');
      if (fEl) {
        var fbs = d.visit_feedbacks || [];
        fEl.innerHTML = fbs.length
          ? fbs.map(function (fb) { return '<p style="font-size:0.9rem;"><strong>' + esc(fb.parent_names) + ':</strong> ' + esc(fb.experience_reflection || fb.children_impression || '') + '</p>'; }).join('')
          : '<p style="font-size:0.9rem;color:var(--color-ink-muted);">Aún no se han recibido reflexiones post-visita.</p>';
      }
      var lEl = document.getElementById('preview-letters');
      if (lEl) {
        lEl.innerHTML = (d.aspirational_letters || []).map(function (l) {
          return '<span class="rws-badge" style="margin:0.2rem;">Slot ' + esc(l.slot_number) + ': ' + esc((l.translations_jsonb && l.translations_jsonb.es && l.translations_jsonb.es.subject) || '') + '</span>';
        }).join('');
      }
      var cEl = document.getElementById('preview-calendar');
      if (cEl) {
        cEl.innerHTML = (d.school_calendar_events || []).map(function (ev) {
          return '<div class="rws-pipeline-row"><strong>' + esc((ev.translations_jsonb && ev.translations_jsonb.es && ev.translations_jsonb.es.title) || ev.id) + '</strong> · ' + esc(ev.start_date) + ' – ' + esc(ev.end_date) + ' · <span class="rws-badge">' + esc(ev.event_category) + ' / ' + esc(ev.visibility) + '</span></div>';
        }).join('');
      }
      var tuEl = document.getElementById('preview-tuition');
      if (tuEl) {
        tuEl.innerHTML = (d.tuition_schedules || []).map(function (ts) {
          return '<article class="rws-grade-card"><div class="rws-grade-card__header"><strong>' + esc(ts.grade_slug || ts.grade_id) + '</strong></div>' +
            '<div class="rws-grade-card__body">Anual: $' + esc(ts.annual_tuition) + ' · Semestral: $' + esc(ts.semester_tuition) + ' · Materiales: $' + esc(ts.materials_fee) + ' · Trial: $' + esc(ts.trial_fee) + '</div></article>';
        }).join('');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSidebarNav();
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
        if (window._rwsOpenAdminSection) window._rwsOpenAdminSection('comms');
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
