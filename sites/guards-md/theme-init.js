(function () {
  var STORAGE_KEY = 'guards-md-theme';
  var root = document.documentElement;

  function readSavedTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return null;
  }

  function resolveInitialTheme() {
    var saved = readSavedTheme();
    if (saved) return saved;
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (e) {}
    return 'light';
  }

  function syncThemeMeta(theme) {
    var color = theme === 'dark' ? '#0c0c0c' : '#ffffff';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta && document.head) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    if (meta) meta.setAttribute('content', color);
  }

  function syncButtons(theme) {
    var actionLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    var toggles = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < toggles.length; i += 1) {
      toggles[i].setAttribute('aria-label', actionLabel);
      toggles[i].setAttribute('title', actionLabel);
    }
  }

  function applyTheme(theme, persist) {
    var next = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    root.style.colorScheme = next;
    syncThemeMeta(next);
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
    }
    syncButtons(next);
  }

  // Execute synchronously in <head> before stylesheet paint so dark mode never flashes white.
  applyTheme(resolveInitialTheme(), false);

  try {
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onMediaChange = function (ev) {
        if (!readSavedTheme()) {
          applyTheme(ev.matches ? 'dark' : 'light', false);
        }
      };
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', onMediaChange);
      }
    }
  } catch (e) {}

  function bindToggle() {
    applyTheme(root.getAttribute('data-theme') || resolveInitialTheme(), false);
    var toggles = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < toggles.length; i += 1) {
      (function (btn) {
        if (btn.getAttribute('data-theme-bound') === '1') return;
        btn.setAttribute('data-theme-bound', '1');
        btn.addEventListener('click', function () {
          var cur = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
          applyTheme(cur === 'dark' ? 'light' : 'dark', true);
        });
      })(toggles[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindToggle);
  } else {
    bindToggle();
  }
})();
