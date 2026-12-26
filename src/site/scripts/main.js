/**
 * RISE Waldorf School (crwaldorf.org) — Progressive Enhancement Client Controller (main.js)
 * Governed by AD-1, AD-2, AD-3, AD-4, AD-5, AD-6.
 */

(function () {
  'use strict';

  /* 1. First-Touch Attribution Capture (UTM & First Landing Page in sessionStorage — FR-17) */
  function captureFirstTouchAttribution() {
    try {
      if (!sessionStorage.getItem('rws_first_landing_page')) {
        sessionStorage.setItem('rws_first_landing_page', window.location.pathname + window.location.search);
      }
      var params = new URLSearchParams(window.location.search);
      var utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
      utmKeys.forEach(function (key) {
        var val = params.get(key);
        if (val && !sessionStorage.getItem('rws_' + key)) {
          sessionStorage.setItem('rws_' + key, val);
        }
      });
    } catch (_) {
      /* sessionStorage unavailable in restricted mode; degrade gracefully */
    }
  }

  /* 2. Mobile Navigation Drawer (Accessible Toggle & Escape Key — FR-2, FR-24) */
  function initMobileNav() {
    var toggle = document.querySelector('[data-nav-toggle]');
    var nav = document.getElementById('rws-primary-nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('is-open', !expanded);
    });

    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        if (nav.classList.contains('is-open')) {
          toggle.setAttribute('aria-expanded', 'false');
          nav.classList.remove('is-open');
        }
      });
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && nav.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        toggle.focus();
      }
    });
  }

  /* 3. Bilingual Language Switcher with #Hash Anchor Preservation (FR-3, AD-3) */
  function initLanguageSwitcherHashParity() {
    var links = document.querySelectorAll('[data-lang-switch]');
    if (!links.length) return;

    function syncHashes() {
      var hash = window.location.hash || '';
      links.forEach(function (link) {
        var baseHref = link.getAttribute('data-base-href') || link.getAttribute('href').split('#')[0];
        link.setAttribute('data-base-href', baseHref);
        link.setAttribute('href', hash ? baseHref + hash : baseHref);
      });
    }

    syncHashes();
    window.addEventListener('hashchange', syncHashes);
  }

  /* 4. Poster-First Optional Video Loader with Bilingual Captions (FR-4, UX-DR5) */
  function initPosterFirstVideo() {
    var stages = document.querySelectorAll('[data-poster-video]');
    stages.forEach(function (stage) {
      var trigger = stage.querySelector('[data-video-play]');
      if (!trigger) return;

      trigger.addEventListener('click', function () {
        var videoSrc = stage.getAttribute('data-video-src');
        var posterSrc = stage.getAttribute('data-poster-src');
        var trackEn = stage.getAttribute('data-track-en');
        var trackEs = stage.getAttribute('data-track-es');
        var activeLocale = document.documentElement.lang === 'es' ? 'es' : 'en';

        if (!videoSrc) {
          /* In static prototype mode when no MP4 file is attached yet, display a warm notice */
          var notice = stage.querySelector('[data-video-fallback-notice]');
          if (notice) {
            notice.hidden = false;
            trigger.hidden = true;
          }
          return;
        }

        var video = document.createElement('video');
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        if (posterSrc) video.poster = posterSrc;

        var source = document.createElement('source');
        source.src = videoSrc;
        source.type = 'video/mp4';
        video.appendChild(source);

        if (trackEn) {
          var tEn = document.createElement('track');
          tEn.kind = 'captions';
          tEn.srclang = 'en';
          tEn.label = 'English';
          tEn.src = trackEn;
          if (activeLocale === 'en') tEn.default = true;
          video.appendChild(tEn);
        }
        if (trackEs) {
          var tEs = document.createElement('track');
          tEs.kind = 'captions';
          tEs.srclang = 'es';
          tEs.label = 'Español';
          tEs.src = trackEs;
          if (activeLocale === 'es') tEs.default = true;
          video.appendChild(tEs);
        }

        stage.innerHTML = '';
        stage.appendChild(video);
        video.focus();
      });
    });
  }

  /* 5. Accessible Accordions & Deep-Link Expansion (#role-<slug> — FR-5, FR-10, FR-11) */
  function initAccordions() {
    var triggers = document.querySelectorAll('.rws-accordion__trigger');
    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var expanded = btn.getAttribute('aria-expanded') === 'true';
        var panelId = btn.getAttribute('aria-controls');
        var panel = panelId ? document.getElementById(panelId) : null;
        btn.setAttribute('aria-expanded', String(!expanded));
        if (panel) panel.hidden = expanded;
      });
    });

    function expandFromHash() {
      var hash = window.location.hash ? window.location.hash.slice(1) : '';
      if (!hash) return;
      var targetItem = document.getElementById(hash);
      if (!targetItem) return;
      var trigger = targetItem.querySelector('.rws-accordion__trigger');
      var panel = targetItem.querySelector('.rws-accordion__panel');
      if (trigger && panel) {
        trigger.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        targetItem.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    expandFromHash();
    window.addEventListener('hashchange', expandFromHash);
  }

  /* 6. Automatic Event Archive Partitioning on /news/ (FR-11, AD-1.4) */
  function initNewsAutoArchive() {
    var upcomingList = document.querySelector('[data-news-upcoming]');
    var archiveList = document.querySelector('[data-news-archive]');
    if (!upcomingList || !archiveList) return;

    var now = Date.now();
    var items = upcomingList.querySelectorAll('[data-archive-at]');
    items.forEach(function (item) {
      var ts = Date.parse(item.getAttribute('data-archive-at'));
      if (!isNaN(ts) && ts <= now) {
        archiveList.insertBefore(item, archiveList.firstChild);
      }
    });
  }

  /* 7. Hub Locked Confirmation Banner on Public Home (?hub_locked=1 — FR-19, UX-DR9) */
  function initHubLockedBanner() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('hub_locked') !== '1') return;
    var banner = document.getElementById('rws-hub-locked-banner');
    if (banner) {
      banner.hidden = false;
      banner.focus();
    }
  }

  /* 8. Grade Tabs with localStorage Persistence (FR-21, FR-22, UX-DR10) */
  function initGradeTabs() {
    var tabGroups = document.querySelectorAll('[data-grade-tabs]');
    tabGroups.forEach(function (group) {
      var storageKey = group.getAttribute('data-grade-tabs') || 'rws_active_grade_tab';
      var tabs = group.querySelectorAll('[role="tab"]');
      var panels = document.querySelectorAll('[data-grade-panel]');

      function activateTab(gradeKey) {
        tabs.forEach(function (tab) {
          var match = tab.getAttribute('data-grade-key') === gradeKey;
          tab.setAttribute('aria-selected', String(match));
        });
        panels.forEach(function (panel) {
          panel.hidden = panel.getAttribute('data-grade-panel') !== gradeKey;
        });
        try {
          localStorage.setItem(storageKey, gradeKey);
        } catch (_) {}
      }

      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          activateTab(tab.getAttribute('data-grade-key'));
        });
      });

      try {
        var saved = localStorage.getItem(storageKey);
        if (saved && group.querySelector('[data-grade-key="' + saved + '"]')) {
          activateTab(saved);
        }
      } catch (_) {}
    });
  }

  /* 9. Organic Scroll Reveal via IntersectionObserver (Respects prefers-reduced-motion) */
  function initScrollReveal() {
    var revealEls = document.querySelectorAll('.rws-reveal');
    if (!revealEls.length) return;

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* 10. Subtle Hero Parallax on Scroll */
  function initHeroParallax() {
    var hero = document.querySelector('.rws-scenic-hero');
    if (!hero) return;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    window.addEventListener(
      'scroll',
      function () {
        var scrolled = window.scrollY || window.pageYOffset;
        if (scrolled < 700) {
          hero.style.backgroundPosition = 'center calc(50% + ' + Math.round(scrolled * 0.16) + 'px)';
        }
      },
      { passive: true }
    );
  }

  /* 11. Interactive Lightbox for Community Mosaic Photo Tiles */
  function initMosaicLightbox() {
    var tiles = document.querySelectorAll('[data-lightbox-tile]');
    var lightbox = document.getElementById('rws-lightbox');
    if (!tiles.length || !lightbox) return;

    var lbImg = lightbox.querySelector('[data-lightbox-img]');
    var lbCaption = lightbox.querySelector('[data-lightbox-caption]');
    var lbClose = lightbox.querySelector('[data-lightbox-close]');
    var lastTrigger = null;

    function closeLightbox() {
      lightbox.hidden = true;
      if (lastTrigger) lastTrigger.focus();
    }

    tiles.forEach(function (tile) {
      function openTile() {
        var img = tile.querySelector('img');
        if (!img) return;
        lastTrigger = tile;
        lbImg.src = img.src;
        lbImg.alt = img.alt;
        lbCaption.textContent = tile.getAttribute('data-caption') || img.alt;
        lightbox.hidden = false;
        if (lbClose) lbClose.focus();
      }

      tile.addEventListener('click', openTile);
      tile.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openTile();
        }
      });
    });

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', function (ev) {
      if (ev.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });
  }

  /* 12. Inline Expandable Triad & Photo Rollover Cards (Zero Mid-Scroll Page Exit) */
  function initInlineTriadCards() {
    var cards = document.querySelectorAll('[data-triad-card], [data-reveal-card]');
    cards.forEach(function (card) {
      function setExpanded(next) {
        card.classList.toggle('is-expanded', next);
        card.setAttribute('aria-expanded', String(next));
      }
      function toggleCard(ev) {
        if (ev && ev.target && ev.target.closest('a')) return;
        setExpanded(!card.classList.contains('is-expanded'));
      }
      card.addEventListener('click', toggleCard);
      card.addEventListener('keydown', function (ev) {
        if (ev.target && ev.target.closest('a')) return;
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          toggleCard(ev);
        } else if (ev.key === 'Escape' && card.classList.contains('is-expanded')) {
          setExpanded(false);
        }
      });
    });
  }

  /* 13. Hub Gate Show/Hide Password Toggle (FR-19, UX-DR9) */
  function initHubPasswordToggle() {
    var toggles = document.querySelectorAll('[data-password-toggle]');
    toggles.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('aria-controls');
        var input = targetId ? document.getElementById(targetId) : document.querySelector('input[name="password"]');
        if (!input) return;
        var isPass = input.type === 'password';
        input.type = isPass ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(isPass));
        var showLabel = btn.getAttribute('data-label-show') || 'Show';
        var hideLabel = btn.getAttribute('data-label-hide') || 'Hide';
        btn.textContent = isPass ? hideLabel : showLabel;
      });
    });
  }

  /* 14. Teachers Hub Classroom Needs Selector (FR-22, Gap 2) */
  function initClassroomNeedsSelector() {
    var select = document.querySelector('[data-needs-select]');
    var openBtn = document.querySelector('[data-needs-open]');
    if (!select || !openBtn) return;

    function syncHref() {
      var url = select.value;
      if (url) openBtn.setAttribute('href', url);
    }
    select.addEventListener('change', syncHref);
    syncHref();
  }

  /* 15. Hub Gate Scope & Status Banner Controller (Admin email field + ?scope=/?error=/?locked=) */
  function initHubGateController() {
    var scopeSelect = document.querySelector('[data-hub-scope-select]');
    if (!scopeSelect) return;

    var emailField = document.getElementById('hub-email-field');
    var emailInput = document.getElementById('hub-email');
    var returnToInput = document.getElementById('hub-return-to');
    var errorBanner = document.getElementById('hub-gate-error');
    var lockedBanner = document.getElementById('hub-gate-locked');
    var params = new URLSearchParams(window.location.search);
    var isEs = document.documentElement.lang === 'es';

    function defaultReturnFor(scope) {
      if (scope === 'admin') return '/admin-hub/';
      if (scope === 'teacher') return isEs ? '/es/teachers-hub/' : '/teachers-hub/';
      return isEs ? '/es/parents-hub/' : '/parents-hub/';
    }

    function syncScopeUI(preserveCustomReturn) {
      var scope = scopeSelect.value || 'parent';
      var isAdmin = scope === 'admin';
      if (emailField) emailField.hidden = !isAdmin;
      if (emailInput) emailInput.required = isAdmin;
      if (returnToInput && !preserveCustomReturn) {
        returnToInput.value = defaultReturnFor(scope);
      }
    }

    var reqScope = params.get('scope');
    if (reqScope && ['admin', 'parent', 'teacher'].indexOf(reqScope) !== -1) {
      scopeSelect.value = reqScope;
    } else if (!reqScope && scopeSelect.value === 'admin') {
      scopeSelect.value = 'admin';
    }

    var customReturn = params.get('return_to');
    if (returnToInput && customReturn && customReturn.startsWith('/') && !customReturn.startsWith('//')) {
      returnToInput.value = customReturn;
      syncScopeUI(true);
    } else {
      syncScopeUI(false);
    }

    scopeSelect.addEventListener('change', function () {
      syncScopeUI(false);
    });

    if (errorBanner && params.get('error')) {
      errorBanner.hidden = false;
    }
    if (lockedBanner && (params.get('reason') === 'locked' || params.get('locked') === '1')) {
      lockedBanner.hidden = false;
    }
  }

  /* 16. Parents Hub Login Error & Locked Banner Controller */
  function initParentsLoginFeedback() {
    var errorBanner = document.getElementById('parents-login-error');
    var lockedBanner = document.getElementById('parents-login-locked');
    if (!errorBanner && !lockedBanner) return;

    var params = new URLSearchParams(window.location.search);
    var passwordInput = document.getElementById('parents-password');

    if (errorBanner && params.get('error')) {
      errorBanner.hidden = false;
      if (passwordInput) {
        passwordInput.setAttribute('aria-invalid', 'true');
        passwordInput.focus();
      }
    }
    if (lockedBanner && params.get('locked') === '1') {
      lockedBanner.hidden = false;
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    captureFirstTouchAttribution();
    initMobileNav();
    initLanguageSwitcherHashParity();
    initPosterFirstVideo();
    initAccordions();
    initNewsAutoArchive();
    initHubLockedBanner();
    initGradeTabs();
    initScrollReveal();
    initHeroParallax();
    initMosaicLightbox();
    initInlineTriadCards();
    initHubPasswordToggle();
    initClassroomNeedsSelector();
    initHubGateController();
    initParentsLoginFeedback();
  });
})();
