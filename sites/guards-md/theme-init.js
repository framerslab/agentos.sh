(function () {
  'use strict';

  var STORAGE_KEY = 'guards-theme';
  var LEGACY_STORAGE_KEY = 'guards-md-theme';
  var root = document.documentElement;

  var COLORS = {
    dark: '#060907',
    light: '#F8FAF5',
  };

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
        if (btn.getAttribute('data-theme-bound') === '1') return;
        btn.setAttribute('data-theme-bound', '1');
        btn.addEventListener('click', function () {
          var cur = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
          applyTheme(cur === 'dark' ? 'light' : 'dark', true);
        });
      })(toggles[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindButtons, { once: true });
  } else {
    bindButtons();
  }

  window.addEventListener('storage', function (ev) {
    if (!ev || ev.key === STORAGE_KEY || ev.key === LEGACY_STORAGE_KEY || ev.key === null) {
      applyTheme(readTheme(), false);
    }
  });
})();
