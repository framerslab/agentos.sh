// Shared by every page: the menu, copy buttons, install tabs, wide tables and the anonymous visit count.

const PLAUSIBLE_IGNORE_KEY = 'plausible_ignore';

function hasBrowserPrivacySignal() {
  if (typeof navigator !== 'undefined') {
    if (navigator.globalPrivacyControl === true) return true;
    if (navigator.doNotTrack === '1' || navigator.doNotTrack === 'yes') return true;
  }
  if (typeof window !== 'undefined' && window.doNotTrack === '1') return true;
  return false;
}

function isPlausibleDisabled() {
  if (hasBrowserPrivacySignal()) return true;
  try {
    return localStorage.getItem(PLAUSIBLE_IGNORE_KEY) === 'true';
  } catch {
    return false;
  }
}

function cleanPlausibleUrl() {
  try {
    const u = new URL(window.location.href);
    return `${u.origin}${u.pathname}`;
  } catch {
    return 'https://www.guards.md/';
  }
}

function trackGuardsSiteEvent(eventName, props) {
  if (isPlausibleDisabled()) return;
  try {
    fetch('/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        n: eventName,
        u: cleanPlausibleUrl(),
        d: 'guards.md',
        r: null,
        p: props && Object.keys(props).length ? props : undefined,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

function initCookielessPlausible() {
  const schedule = typeof window.requestIdleCallback === 'function'
    ? window.requestIdleCallback
    : (fn) => window.setTimeout(fn, 0);
  schedule(() => trackGuardsSiteEvent('pageview'));

  const host = document.getElementById('plausible-optout-host');
  if (!host) return;
  const renderOptOut = () => {
    host.innerHTML = '';
    if (hasBrowserPrivacySignal()) {
      const p = document.createElement('p');
      p.className = 'prose-muted';
      p.textContent = 'Browser privacy signal detected (Global Privacy Control or Do Not Track): Cookieless visit counts are disabled automatically.';
      host.appendChild(p);
      return;
    }
    let ignored = false;
    try {
      ignored = localStorage.getItem(PLAUSIBLE_IGNORE_KEY) === 'true';
    } catch {}
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plain-btn';
    btn.textContent = ignored
      ? 'Re-enable cookieless visit counts on this browser'
      : 'Exclude this browser from cookieless visit counts';
    btn.addEventListener('click', () => {
      try {
        if (ignored) localStorage.removeItem(PLAUSIBLE_IGNORE_KEY);
        else localStorage.setItem(PLAUSIBLE_IGNORE_KEY, 'true');
      } catch {}
      renderOptOut();
    });
    host.appendChild(btn);
  };
  renderOptOut();
}

/** The menu on narrow screens. The browser opens and closes it; this closes it as well when the reader has moved on. */
function initSiteMenu() {
  const menu = document.getElementById('site-menu');
  const button = document.querySelector('[popovertarget="site-menu"]');
  if (!menu || !button || typeof menu.hidePopover !== 'function') return;
  const isOpen = () => menu.matches(':popover-open');
  menu.addEventListener('toggle', () => {
    button.setAttribute('aria-label', isOpen() ? 'Close the menu' : 'Menu');
    if (isOpen()) trackGuardsSiteEvent('guards_menu_opened');
  });
  menu.addEventListener('click', (ev) => {
    if (ev.target.closest('a')) menu.hidePopover();
  });
  // With the keyboard, leaving the last link goes back to the button and not to the page behind the menu.
  menu.addEventListener('focusout', (ev) => {
    if (isOpen() && ev.relatedTarget && !menu.contains(ev.relatedTarget) && ev.relatedTarget !== button) button.focus();
  });
  window.matchMedia('(min-width: 761px)').addEventListener('change', (ev) => {
    if (ev.matches && isOpen()) menu.hidePopover();
  });
}

/** The first screen: the command and the example for the place that was picked. */
function initCommandTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-init-cmd]'));
  const target = document.getElementById('init-cmd-text');
  if (!tabs.length || !target) return;

  const activate = (btn, moveFocus = false, chosen = false) => {
    tabs.forEach((b) => {
      b.setAttribute('aria-selected', String(b === btn));
      b.setAttribute('tabindex', b === btn ? '0' : '-1');
    });
    target.setAttribute('aria-labelledby', btn.id);
    target.textContent = btn.getAttribute('data-init-cmd');
    document.querySelectorAll('[data-for]').forEach((part) => {
      part.hidden = part.getAttribute('data-for') !== btn.getAttribute('data-pm');
    });
    if (chosen) {
      const manager = btn.getAttribute('data-pm');
      try {
        localStorage.setItem('guards-place', manager);
      } catch {}
      trackGuardsSiteEvent('guards_cli_tab_selected', { manager });
    }
    if (moveFocus) btn.focus();
  };

  try {
    const wanted = new URLSearchParams(window.location.search).get('for') || localStorage.getItem('guards-place');
    const tab = tabs.find((b) => b.getAttribute('data-pm') === wanted);
    if (tab) activate(tab);
  } catch {}

  tabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => activate(btn, false, true));
    btn.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      ev.preventDefault();
      activate(tabs[(idx + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length], true, true);
    });
  });
}

function initHorizontalCarousel(shellSel, trackSel, prevSel, nextSel) {
  const shell = document.querySelector(shellSel);
  if (!shell) return;
  const track = shell.querySelector(trackSel);
  const prev = shell.querySelector(prevSel);
  const next = shell.querySelector(nextSel);
  if (!track || !prev || !next) return;

  const update = () => {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const overflow = maxScroll > 2;
    const canPrev = overflow && track.scrollLeft > 2;
    const canNext = overflow && maxScroll - track.scrollLeft > 2;
    prev.classList.toggle('visible', canPrev);
    next.classList.toggle('visible', canNext);
    prev.disabled = !canPrev;
    next.disabled = !canNext;
  };

  prev.addEventListener('click', () => track.scrollBy({ left: -200, behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: 200, behavior: 'smooth' }));
  track.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      track.scrollBy({ left: -160, behavior: 'smooth' });
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      track.scrollBy({ left: 160, behavior: 'smooth' });
    }
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.requestAnimationFrame(update);
  return update;
}

function initCopyButtons() {
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sel = btn.getAttribute('data-copy-target');
      const el = sel ? document.querySelector(sel) : null;
      if (!el) return;
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(el.textContent.trim());
        btn.textContent = 'Copied';
        trackGuardsSiteEvent('guards_command_copied', { target: sel || 'inline' });
        window.setTimeout(() => { btn.textContent = orig; }, 1800);
      } catch {
        btn.textContent = 'Failed';
        window.setTimeout(() => { btn.textContent = orig; }, 1800);
      }
    });
  });
}

function initTableScrollCarousels() {
  document.querySelectorAll('.table-scroll').forEach((track, idx) => {
    if (track.dataset.carouselBound === '1') return;
    track.dataset.carouselBound = '1';
    const initialTabIndex = track.getAttribute('tabindex');

    const bar = document.createElement('div');
    bar.className = 'table-carousel-bar';

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'nav-arrow visible';
    prev.textContent = '‹';
    prev.setAttribute('aria-label', `Scroll table ${idx + 1} left`);

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'nav-arrow visible';
    next.textContent = '›';
    next.setAttribute('aria-label', `Scroll table ${idx + 1} right`);

    bar.append(prev, next);
    track.parentNode.insertBefore(bar, track);

    const update = () => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const overflow = maxScroll > 2;
      bar.classList.toggle('visible', overflow);
      if (initialTabIndex === null) {
        if (overflow) track.setAttribute('tabindex', '0');
        else track.removeAttribute('tabindex');
      }
      prev.disabled = !overflow || track.scrollLeft <= 2;
      next.disabled = !overflow || maxScroll - track.scrollLeft <= 2;
    };

    prev.addEventListener('click', () => track.scrollBy({ left: -240, behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: 240, behavior: 'smooth' }));
    track.addEventListener('keydown', (ev) => {
      if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      if (track.scrollWidth - track.clientWidth <= 2) return;
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        track.scrollBy({ left: -180, behavior: 'smooth' });
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        track.scrollBy({ left: 180, behavior: 'smooth' });
      }
    });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(update).observe(track);
    }
    if (typeof MutationObserver === 'function') {
      new MutationObserver(update).observe(track, { childList: true, subtree: true });
    }
    window.requestAnimationFrame(update);
  });
}

initSiteMenu();
initCommandTabs();
initCopyButtons();
initTableScrollCarousels();
initCookielessPlausible();

export { trackGuardsSiteEvent, initHorizontalCarousel };
