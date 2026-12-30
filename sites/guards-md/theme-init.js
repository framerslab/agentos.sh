(function () {
  'use strict';

  var STORAGE_KEY = 'guards-theme';
  var LEGACY_STORAGE_KEY = 'guards-md-theme';
  var PLAUSIBLE_IGNORE_KEY = 'plausible_ignore';
  var root = document.documentElement;

  var COLORS = {
    dark: '#050706',
    light: '#F8FAF7',
  };

  function hasPrivacySignal() {
    if (typeof navigator !== 'undefined') {
      if (navigator.globalPrivacyControl === true) return true;
      if (navigator.doNotTrack === '1' || navigator.doNotTrack === 'yes') return true;
    }
    if (typeof window !== 'undefined' && window.doNotTrack === '1') return true;
    try {
      return localStorage.getItem(PLAUSIBLE_IGNORE_KEY) === 'true';
    } catch (e) {
      return false;
    }
  }

  function trackEvent(eventName, props) {
    if (hasPrivacySignal() || typeof fetch !== 'function') return;
    try {
      var u = new URL(window.location.href);
      fetch('/api/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          n: eventName,
          u: u.origin + u.pathname,
          d: 'guards.md',
          r: null,
          p: props || undefined,
        }),
        keepalive: true,
      }).catch(function () {});
    } catch (e) {}
  }

  function readTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
      if (saved === null) {
        var legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy === 'light' || legacy === 'dark') {
          localStorage.setItem(STORAGE_KEY, legacy);
          return legacy;
        }
      }
    } catch (e) {}
    return 'dark';
  }

  function updateMeta(theme) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta && document.head) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    if (meta) meta.setAttribute('content', COLORS[theme]);
  }

  function updateButtons(theme) {
    var label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    var toggles = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < toggles.length; i += 1) {
      toggles[i].setAttribute('aria-label', label);
      toggles[i].setAttribute('title', label);
    }
  }

  function applyTheme(theme, persist) {
    var next = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    updateMeta(next);
    updateButtons(next);
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
    }
  }

  // Execute synchronously in <head> before stylesheet paint (zero inline style mutations).
  applyTheme(readTheme(), false);

  function bindButtons() {
    updateButtons(root.getAttribute('data-theme') || 'dark');
    var toggles = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < toggles.length; i += 1) {
      (function (btn) {
        if (btn.dataset.themeBound === '1') return;
        btn.dataset.themeBound = '1';
        btn.addEventListener('click', function () {
          var cur = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
          var next = cur === 'dark' ? 'light' : 'dark';
          applyTheme(next, true);
          trackEvent('guards_theme_toggled', { theme: next });
        });
      })(toggles[i]);
    }
  }

  function initBackToTop() {
    if (!document.body || document.querySelector('[data-back-to-top]')) return;
    var pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'back-to-top';
    pill.setAttribute('data-back-to-top', '');
    pill.setAttribute('aria-label', 'Back to top');
    pill.setAttribute('data-visible', 'false');
    pill.setAttribute('aria-hidden', 'true');
    pill.tabIndex = -1;

    var arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.className = 'back-to-top-arrow';
    arrow.textContent = '\u2191';

    var text = document.createElement('span');
    text.textContent = 'Top';

    pill.appendChild(arrow);
    pill.appendChild(text);
    document.body.appendChild(pill);

    function isInputFocused() {
      var el = document.activeElement;
      if (!el || !el.tagName) return false;
      var tag = el.tagName.toUpperCase();
      return tag === 'INPUT' || tag === 'TEXTAREA';
    }

    var rafPending = false;
    function syncVisibility() {
      rafPending = false;
      var threshold = Math.max(520, (window.innerHeight || 0) * 1.15);
      var y = window.scrollY || window.pageYOffset || 0;
      var show = y > threshold && !isInputFocused();
      if (show) {
        pill.setAttribute('data-visible', 'true');
        pill.removeAttribute('aria-hidden');
        pill.tabIndex = 0;
      } else {
        pill.setAttribute('data-visible', 'false');
        pill.setAttribute('aria-hidden', 'true');
        pill.tabIndex = -1;
      }
    }

    function scheduleSync() {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(syncVisibility);
    }

    pill.addEventListener('click', function () {
      var reducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      var wm = document.querySelector('.wordmark');
      if (wm && typeof wm.focus === 'function') {
        try {
          wm.focus({ preventScroll: true });
        } catch (e) {}
      }
      trackEvent('guards_back_to_top');
    });

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    document.addEventListener('focusin', syncVisibility);
    document.addEventListener('focusout', syncVisibility);
    syncVisibility();
  }

  function initHomeSectionObserver() {
    if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') return;
    if (typeof window.IntersectionObserver !== 'function') return;
    var hooksEl = document.getElementById('hooks');
    var evalsEl = document.getElementById('evals');
    var catalogEl = document.getElementById('catalog');
    if (!hooksEl && !evalsEl && !catalogEl) return;

    var hooksLink = document.querySelector('.nav-links a[href="#hooks"]');
    var evalsLink = document.querySelector('.nav-links a[href="#evals"]');
    var catalogLink = document.querySelector('.nav-links a[href="#catalog"]');
    var activeState = { hooks: false, evals: false, catalog: false };

    var observer = new window.IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i += 1) {
          var id = entries[i].target && entries[i].target.id;
          if (id === 'hooks' || id === 'evals' || id === 'catalog') {
            activeState[id] = entries[i].isIntersecting;
          }
        }
        var current = activeState.catalog ? 'catalog' : activeState.evals ? 'evals' : activeState.hooks ? 'hooks' : null;
        if (hooksLink) {
          if (current === 'hooks') hooksLink.setAttribute('aria-current', 'location');
          else hooksLink.removeAttribute('aria-current');
        }
        if (evalsLink) {
          if (current === 'evals') evalsLink.setAttribute('aria-current', 'location');
          else evalsLink.removeAttribute('aria-current');
        }
        if (catalogLink) {
          if (current === 'catalog') catalogLink.setAttribute('aria-current', 'location');
          else catalogLink.removeAttribute('aria-current');
        }
      },
      { rootMargin: '-18% 0px -62% 0px' }
    );

    if (hooksEl) observer.observe(hooksEl);
    if (evalsEl) observer.observe(evalsEl);
    if (catalogEl) observer.observe(catalogEl);
  }

  function onReady() {
    bindButtons();
    initBackToTop();
    initHomeSectionObserver();
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(function () {
        root.setAttribute('data-theme-ready', '1');
      });
    } else {
      root.setAttribute('data-theme-ready', '1');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady, { once: true });
  } else {
    onReady();
  }

  window.addEventListener('storage', function (ev) {
    if (!ev || ev.key === STORAGE_KEY || ev.key === LEGACY_STORAGE_KEY || ev.key === null) {
      applyTheme(readTheme(), false);
    }
  });
})();
