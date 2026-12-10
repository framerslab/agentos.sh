/*
 * Analytics choices for agentos.sh and docs.agentos.sh.
 *
 * Four-layer analytics behind a single equal-weight consent bar:
 *   - count   (Plausible, cookieless, default-on unless rejected or privacy signal set)
 *   - measure (Google Analytics 4 + PostHog, strictly off until visitor turns Measurement on)
 *   - record  (Microsoft Clarity, strictly off until visitor turns Session recordings on)
 *
 * The <script> tag that loads this file configures it:
 *   data-plausible-domain  Plausible site domain (e.g. "agentos.sh"). Omit to disable Plausible.
 *   data-plausible-host    Plausible host origin (defaults to "https://analytics.manic.agency").
 *   data-ga                Google Analytics 4 measurement id.
 *   data-posthog           PostHog project API key (US Cloud).
 *   data-clarity           Microsoft Clarity project id.
 *   data-policy            Address of the cookie policy.
 *   data-site              Site display name used in the bar copy.
 *
 * No request goes to Google, PostHog, or Microsoft before its purpose is on.
 * A browser sending Global Privacy Control or Do Not Track gets zero vendors
 * (Plausible included) and no bar. Any element with [data-analytics-choices]
 * reopens the choices. Listens to `agentos:menu` to stay out of the mobile nav drawer.
 */
(function () {
  'use strict';
  if (window.agentosConsent) return;

  var KEY = 'analytics_consent_purposes';
  var LEGACY_KEY = 'agentos-cookie-consent';
  var PLAUSIBLE_IGNORE_KEY = 'plausible_ignore';
  var VERSION = '2026-12-10';
  var GOOGLE_COOKIES = ['_ga', '_gid', '_gat'];
  var CLARITY_COOKIES = ['_clck', '_clsk', 'CLID', 'MUID', 'ANONCHK'];
  var POSTHOG_COOKIES = ['ph'];

  var script = document.currentScript || document.querySelector('script[src*="/consent/consent.js"]');
  var data = (script && script.dataset) || {};
  var ids = {
    plausibleDomain: (data.plausibleDomain || '').trim(),
    plausibleHost: (data.plausibleHost || 'https://analytics.manic.agency').trim().replace(/\/+$/, ''),
    ga: (data.ga || '').trim(),
    posthog: (data.posthog || '').trim(),
    clarity: (data.clarity || '').trim(),
  };
  var hasCount = Boolean(ids.plausibleDomain);
  var hasMeasure = Boolean(ids.ga || ids.posthog);
  var hasRecord = Boolean(ids.clarity);
  var policy = data.policy || '/legal/cookies';
  var site = data.site || location.hostname;

  var PURPOSES = [];
  if (hasCount) {
    PURPOSES.push({
      key: 'count',
      name: 'Cookieless page counts',
      text: 'Self-hosted Plausible counts page views without cookies or personal identifiers. On by default; switch off or reject all to stop.',
    });
  }
  if (hasMeasure) {
    var measureVendors = [];
    if (ids.ga) measureVendors.push('Google Analytics');
    if (ids.posthog) measureVendors.push('PostHog');
    var measureCookies = [];
    if (ids.ga) measureCookies.push('_ga');
    if (ids.posthog) measureCookies.push('ph_');
    PURPOSES.push({
      key: 'measure',
      name: 'Measurement',
      text:
        measureVendors.join(' and ') +
        ' measure visits, pages read, and traffic sources. Sets ' +
        measureCookies.join(' and ') +
        ' cookies.',
    });
  }
  if (hasRecord) {
    PURPOSES.push({
      key: 'record',
      name: 'Session recordings',
      text: 'Microsoft Clarity records clicks and scrolling, with all page text masked. Sets _clck and _clsk cookies.',
    });
  }

  function none() {
    return { count: false, measure: false, record: false };
  }

  function defaults() {
    return { count: hasCount, measure: false, record: false };
  }

  function signalOff() {
    var n = navigator;
    return (
      n.globalPrivacyControl === true ||
      n.doNotTrack === '1' ||
      n.doNotTrack === 'yes' ||
      window.doNotTrack === '1'
    );
  }

  var remembered = null;
  var writeFailed = false;

  function copy(purposes) {
    return purposes
      ? {
          count: purposes.count === true,
          measure: purposes.measure === true,
          record: purposes.record === true,
        }
      : null;
  }

  function readStored() {
    if (writeFailed && remembered) return copy(remembered);
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var value = JSON.parse(raw);
      if (!value || typeof value.purposes !== 'object' || value.purposes === null) return null;
      var p = value.purposes;
      var measure = p.measure === true;
      var record = p.record === true;
      // Preserve an earlier "Reject all" from pre-Plausible versions (where count was absent and both were false).
      var count =
        typeof p.count === 'boolean'
          ? p.count === true
          : hasCount && (measure || record);
      return { count: count, measure: measure, record: record };
    } catch (e) {
      return copy(remembered);
    }
  }

  function effective() {
    if (signalOff()) return none();
    return readStored() || defaults();
  }

  function setPlausibleIgnore(ignore) {
    try {
      if (ignore) localStorage.setItem(PLAUSIBLE_IGNORE_KEY, 'true');
      else localStorage.removeItem(PLAUSIBLE_IGNORE_KEY);
    } catch (e) {
      /* storage blocked */
    }
  }

  function store(purposes) {
    remembered = copy(purposes);
    setPlausibleIgnore(!purposes.count);
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          purposes: {
            count: purposes.count === true,
            measure: purposes.measure === true,
            record: purposes.record === true,
          },
          chosenAt: new Date().toISOString(),
          version: VERSION,
        }),
      );
      localStorage.removeItem(LEGACY_KEY);
      writeFailed = false;
    } catch (e) {
      writeFailed = true;
    }
  }

  function dropCookie(name) {
    var parts = location.hostname.split('.');
    var domains = [''];
    for (var i = 0; i < parts.length - 1; i++) domains.push('; domain=.' + parts.slice(i).join('.'));
    for (var j = 0; j < domains.length; j++) {
      document.cookie = name + '=; Max-Age=0; path=/' + domains[j];
    }
  }

  function clearCookies(prefixes) {
    var cookies = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < cookies.length; i++) {
      var name = cookies[i].split('=')[0].trim();
      for (var j = 0; j < prefixes.length; j++) {
        if (name === prefixes[j] || name.indexOf(prefixes[j] + '_') === 0) {
          dropCookie(name);
          break;
        }
      }
    }
  }

  function clearPostHogStorage() {
    try {
      var toRemove = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('ph_') === 0) toRemove.push(k);
      }
      for (var j = 0; j < toRemove.length; j++) localStorage.removeItem(toRemove[j]);
    } catch (e) {
      /* storage blocked */
    }
  }

  var loaded = { count: false, ga: false, posthog: false, record: false };
  var clarityStopped = false;
  var posthogInitialized = false;

  function startPlausible(domain, host) {
    setPlausibleIgnore(false);
    if (loaded.count) return;
    loaded.count = true;
    var tag = document.createElement('script');
    tag.defer = true;
    tag.setAttribute('data-domain', domain);
    tag.src = host + '/js/script.js';
    document.head.appendChild(tag);
  }

  function stopPlausible() {
    setPlausibleIgnore(true);
  }

  function startGoogle(id) {
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }
    if (loaded.ga) {
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    loaded.ga = true;
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    });
    window.gtag('js', new Date());
    window.gtag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(tag);
  }

  function stopGoogle(id) {
    if (id) window['ga-disable-' + id] = true;
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
    }
    clearCookies(GOOGLE_COOKIES);
  }

  function initPostHogClient(key) {
    if (!window.posthog || typeof window.posthog.init !== 'function') return;
    if (!posthogInitialized) {
      posthogInitialized = true;
      window.posthog.init(key, {
        api_host: 'https://us.i.posthog.com',
        person_profiles: 'identified_only',
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        disable_session_recording: true,
        disable_surveys: true,
      });
    } else if (typeof window.posthog.opt_in_capturing === 'function') {
      window.posthog.opt_in_capturing();
    }
    if (typeof window.posthog.capture === 'function') {
      window.posthog.capture('$pageview', {
        $current_url: location.origin + location.pathname,
      });
    }
  }

  function startPostHog(key) {
    if (loaded.posthog) {
      initPostHogClient(key);
      return;
    }
    loaded.posthog = true;
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://us-assets.i.posthog.com/static/array.js';
    tag.onload = function () {
      if (effective().measure) initPostHogClient(key);
    };
    document.head.appendChild(tag);
  }

  function stopPostHog() {
    if (window.posthog && typeof window.posthog.opt_out_capturing === 'function') {
      try {
        window.posthog.opt_out_capturing();
      } catch (e) {
        /* ignore */
      }
    }
    clearCookies(POSTHOG_COOKIES);
    clearPostHogStorage();
  }

  function startClarity(id) {
    document.body.setAttribute('data-clarity-mask', 'True');
    if (!loaded.record) {
      loaded.record = true;
      window.clarity =
        window.clarity ||
        function () {
          (window.clarity.q = window.clarity.q || []).push(arguments);
        };
      var tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(id);
      document.head.appendChild(tag);
    } else if (clarityStopped) {
      window.clarity('start');
    }
    clarityStopped = false;
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  }

  function stopClarity() {
    if (typeof window.clarity === 'function') {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      if (loaded.record && !clarityStopped) {
        window.clarity('stop');
        clarityStopped = true;
      }
    }
    clearCookies(CLARITY_COOKIES);
  }

  function apply(purposes) {
    if (purposes.count && hasCount) startPlausible(ids.plausibleDomain, ids.plausibleHost);
    else stopPlausible();

    if (purposes.measure && ids.ga) startGoogle(ids.ga);
    else stopGoogle(ids.ga);

    if (purposes.measure && ids.posthog) startPostHog(ids.posthog);
    else stopPostHog();

    if (purposes.record && hasRecord) startClarity(ids.clarity);
    else stopClarity();
  }

  var STYLE =
    '.aoc{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;padding:10px 12px;pointer-events:none;' +
    'font:14px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;' +
    '--aoc-bg:rgba(255,255,255,0.97);--aoc-fg:#0f172a;--aoc-muted:#475569;--aoc-line:#cbd5e1;--aoc-soft:#f1f5f9;--aoc-on:#6d28d9;--aoc-focus:#6d28d9}' +
    'html.dark .aoc,html[data-theme="dark"] .aoc{--aoc-bg:rgba(11,15,28,0.96);--aoc-fg:#f1f5f9;--aoc-muted:#cbd5e1;--aoc-line:#334155;--aoc-soft:#151d33;--aoc-on:#8b5cf6;--aoc-focus:#a78bfa}' +
    '@media (prefers-color-scheme:dark){html:not(.light):not([data-theme="light"]) .aoc{--aoc-bg:rgba(11,15,28,0.96);--aoc-fg:#f1f5f9;--aoc-muted:#cbd5e1;--aoc-line:#334155;--aoc-soft:#151d33;--aoc-on:#8b5cf6;--aoc-focus:#a78bfa}}' +
    '.aoc-card{pointer-events:auto;box-sizing:border-box;max-width:42rem;max-height:calc(100vh - 24px);overflow:auto;margin:0 auto;padding:12px 14px;' +
    'background:var(--aoc-bg);color:var(--aoc-fg);border:1px solid var(--aoc-line);border-radius:14px;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 12px 32px rgba(2,6,23,.28)}' +
    '.aoc-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px}' +
    '.aoc-title{margin:0;font-size:15px;font-weight:650;line-height:1.3;color:var(--aoc-fg)}' +
    '.aoc-text{margin:0;font-size:14px;color:var(--aoc-muted)}' +
    '.aoc-link{display:inline-flex;align-items:center;min-height:36px;font-size:14px;color:var(--aoc-fg);text-decoration:underline;text-underline-offset:3px;white-space:nowrap}' +
    '.aoc-rows{margin:10px 0 0;padding:0;list-style:none;display:grid;gap:8px}' +
    '.aoc-row{display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:10px;background:var(--aoc-soft)}' +
    '.aoc-row-text{flex:1;min-width:0}' +
    '.aoc-row-name{display:block;font-size:14px;font-weight:600;color:var(--aoc-fg)}' +
    '.aoc-row-note{display:block;font-size:13px;color:var(--aoc-muted)}' +
    '.aoc-always{font-size:13px;font-weight:600;color:var(--aoc-fg);white-space:nowrap}' +
    '.aoc-switch{flex:none;display:inline-flex;align-items:center;justify-content:center;width:56px;height:44px;padding:0;border:0;background:none;cursor:pointer}' +
    '.aoc-track{position:relative;width:44px;height:26px;border-radius:13px;background:var(--aoc-line);transition:background .15s}' +
    '.aoc-track::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:transform .15s}' +
    '.aoc-switch[aria-checked="true"] .aoc-track{background:var(--aoc-on)}' +
    '.aoc-switch[aria-checked="true"] .aoc-track::after{transform:translateX(18px)}' +
    '.aoc-keys{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}' +
    '.aoc-key{min-height:44px;padding:4px 8px;border:1px solid var(--aoc-fg);border-radius:10px;background:var(--aoc-bg);color:var(--aoc-fg);' +
    'font:inherit;font-size:14px;font-weight:600;line-height:1.2;cursor:pointer}' +
    '.aoc-key:hover{background:var(--aoc-soft)}' +
    '.aoc-key:focus-visible,.aoc-switch:focus-visible,.aoc-link:focus-visible{outline:3px solid var(--aoc-focus);outline-offset:2px}' +
    '.aoc-keys-one{grid-template-columns:minmax(0,1fr)}' +
    '@media (prefers-reduced-motion:reduce){.aoc-track,.aoc-track::after{transition:none}}' +
    '@media print{.aoc{display:none}}';

  var root = null;
  var draft = defaults();
  var expanded = false;
  var menuOpen = false;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function opener() {
    var gated = [];
    if (ids.ga && ids.posthog) gated.push('Google Analytics and PostHog measure visits');
    else if (ids.ga) gated.push('Google Analytics measures visits');
    else if (ids.posthog) gated.push('PostHog measures visits');
    if (hasRecord) gated.push('Microsoft Clarity records page interactions');

    var prefix = hasCount ? site + ' runs cookieless page counts by default. ' : '';
    if (gated.length === 0) {
      return prefix + 'Reject all turns counts off.';
    }
    return (
      prefix +
      'With your yes, ' +
      gated.join(' and ') +
      ' — off until you choose.'
    );
  }

  function close() {
    if (root) root.remove();
    root = null;
    expanded = false;
  }

  function decide(purposes) {
    store(purposes);
    apply(purposes);
    close();
    try {
      window.dispatchEvent(new CustomEvent('agentos:consent', { detail: purposes }));
    } catch (e) {
      /* old browsers */
    }
  }

  function key(label, onPress) {
    var button = el('button', 'aoc-key', label);
    button.type = 'button';
    button.addEventListener('click', onPress);
    return button;
  }

  function renderSignal(card) {
    card.appendChild(
      el(
        'p',
        'aoc-text',
        'Your browser asks sites not to track you (Global Privacy Control or Do Not Track), so all analytics stay off on ' +
          site +
          '.',
      ),
    );
    var keys = el('div', 'aoc-keys aoc-keys-one');
    keys.appendChild(key('Close', close));
    card.appendChild(keys);
  }

  function renderRows(card) {
    var list = el('ul', 'aoc-rows');
    var fixed = el('li', 'aoc-row');
    var fixedText = el('span', 'aoc-row-text');
    fixedText.appendChild(el('span', 'aoc-row-name', 'Strictly necessary'));
    fixedText.appendChild(
      el('span', 'aoc-row-note', 'Keeps this choice and your light or dark theme on this device.'),
    );
    fixed.appendChild(fixedText);
    fixed.appendChild(el('span', 'aoc-always', 'Always on'));
    list.appendChild(fixed);

    PURPOSES.forEach(function (purpose) {
      var row = el('li', 'aoc-row');
      var text = el('span', 'aoc-row-text');
      var nameId = 'aoc-' + purpose.key + '-name';
      var name = el('span', 'aoc-row-name', purpose.name);
      name.id = nameId;
      var note = el('span', 'aoc-row-note', purpose.text);
      note.id = 'aoc-' + purpose.key + '-note';
      text.appendChild(name);
      text.appendChild(note);
      var toggle = el('button', 'aoc-switch');
      toggle.type = 'button';
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-labelledby', nameId);
      toggle.setAttribute('aria-describedby', note.id);
      toggle.setAttribute('aria-checked', draft[purpose.key] ? 'true' : 'false');
      toggle.setAttribute('data-purpose', purpose.key);
      toggle.appendChild(el('span', 'aoc-track'));
      toggle.addEventListener('click', function () {
        draft[purpose.key] = !draft[purpose.key];
        toggle.setAttribute('aria-checked', draft[purpose.key] ? 'true' : 'false');
      });
      row.appendChild(text);
      row.appendChild(toggle);
      list.appendChild(row);
    });
    card.appendChild(list);
  }

  function render(focusFirstSwitch) {
    if (!document.getElementById('aoc-style')) {
      var style = el('style');
      style.id = 'aoc-style';
      style.textContent = STYLE;
      document.head.appendChild(style);
    }
    if (root) root.remove();
    root = el('section', 'aoc');
    root.setAttribute('aria-label', 'Analytics choices');
    root.setAttribute('data-analytics-bar', '');
    if (menuOpen) root.style.display = 'none';
    var card = el('div', 'aoc-card');

    var head = el('div', 'aoc-head');
    head.appendChild(el('h2', 'aoc-title', 'Analytics choices'));
    var link = el('a', 'aoc-link', 'Cookie policy');
    link.href = policy;
    head.appendChild(link);
    card.appendChild(head);

    if (signalOff()) {
      renderSignal(card);
    } else {
      card.appendChild(el('p', 'aoc-text', opener()));
      if (expanded) renderRows(card);
      var keys = el('div', 'aoc-keys');
      keys.appendChild(
        key('Reject all', function () {
          decide(none());
        }),
      );
      keys.appendChild(
        expanded
          ? key('Save choices', function () {
              decide({ count: draft.count, measure: draft.measure, record: draft.record });
            })
          : key('Choose', function () {
              expanded = true;
              render(true);
            }),
      );
      keys.appendChild(
        key('Accept all', function () {
          decide({ count: hasCount, measure: hasMeasure, record: hasRecord });
        }),
      );
      card.appendChild(keys);
    }
    root.appendChild(card);
    document.body.appendChild(root);
    if (focusFirstSwitch) {
      var first = root.querySelector('.aoc-switch') || root.querySelector('.aoc-key');
      if (first) first.focus();
    }
  }

  function open() {
    if (PURPOSES.length === 0) return;
    draft = effective();
    expanded = true;
    render(true);
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    var trigger = target && target.closest ? target.closest('[data-analytics-choices]') : null;
    if (!trigger) return;
    event.preventDefault();
    open();
  });

  window.addEventListener('agentos:menu', function (event) {
    menuOpen = Boolean(event && event.detail && event.detail.open);
    if (root) root.style.display = menuOpen ? 'none' : '';
  });

  window.addEventListener('storage', function (event) {
    if (event.key !== KEY) return;
    remembered = null;
    writeFailed = false;
    apply(effective());
    if (root && readStored() !== null) close();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && root && readStored() !== null) close();
  });

  function start() {
    apply(effective());
    if (PURPOSES.length > 0 && !signalOff() && readStored() === null) {
      draft = defaults();
      render(false);
    }
  }

  window.agentosConsent = { open: open, purposes: effective };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
