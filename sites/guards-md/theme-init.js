(function () {
  var STORAGE_KEY = 'guards-md-theme';
  var root = document.documentElement;

  function resolveInitialTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (e) {}
    return 'light';
  }

  function applyTheme(theme, persist) {
    var next = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    root.style.colorScheme = next;
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
    }
    var btns = document.querySelectorAll('[data-set-theme]');
    for (var i = 0; i < btns.length; i += 1) {
      var btn = btns[i];
      var active = btn.getAttribute('data-set-theme') === next;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  // Must execute synchronously in <head> before stylesheet paint so dark mode never flashes white.
  applyTheme(resolveInitialTheme(), false);

  // Re-apply once the header DOM is parsed so aria-pressed matches data-theme and click listeners bind.
  function bindSwitch() {
    applyTheme(root.getAttribute('data-theme') || resolveInitialTheme(), false);
    var btns = document.querySelectorAll('[data-set-theme]');
    for (var i = 0; i < btns.length; i += 1) {
      (function (btn) {
        if (btn.getAttribute('data-theme-bound') === '1') return;
        btn.setAttribute('data-theme-bound', '1');
        btn.addEventListener('click', function () {
          applyTheme(btn.getAttribute('data-set-theme'), true);
        });
      })(btns[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindSwitch);
  } else {
    bindSwitch();
  }
})();
