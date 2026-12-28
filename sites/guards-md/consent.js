// Granular 4-layer analytics consent & loader for www.guards.md
// Standard: Plausible (count, cookieless default on unless rejected or privacy signal),
// Google Analytics 4 + PostHog (measure, opt-in only), Microsoft Clarity (record, opt-in only, strict masking).
// Storage keys: analytics_consent_purposes, analytics_consent_at, analytics_consent_words, plausible_ignore.

const PURPOSES_KEY = 'analytics_consent_purposes';
const AT_KEY = 'analytics_consent_at';
const WORDS_KEY = 'analytics_consent_words';
const PLAUSIBLE_IGNORE_KEY = 'plausible_ignore';
const WORDS_VERSION = 'guards-md-consent-v1-2026-12-28';

const state = {
  config: {
    gpcHeader: false,
    plausibleDomain: 'guards.md',
    ga4Id: '',
    posthogKey: '',
    posthogHost: 'https://us.i.posthog.com',
    clarityId: '',
  },
  loaded: {
    ga4: false,
    posthog: false,
    clarity: false,
    initialCountSent: false,
  },
};

function hasBrowserPrivacySignal() {
  if (state.config.gpcHeader === true) return true;
  if (typeof navigator !== 'undefined') {
    if (navigator.globalPrivacyControl === true) return true;
    if (navigator.doNotTrack === '1' || navigator.doNotTrack === 'yes') return true;
  }
  if (typeof window !== 'undefined' && window.doNotTrack === '1') return true;
  return false;
}

function readStoredPurposes() {
  try {
    const raw = localStorage.getItem(PURPOSES_KEY);
    const ver = localStorage.getItem(WORDS_KEY);
    if (!raw || ver !== WORDS_VERSION) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      count: parsed.count === true,
      measure: parsed.measure === true,
      record: parsed.record === true,
    };
  } catch {
    return null;
  }
}

function writeStoredPurposes(purposes) {
  const clean = {
    count: purposes.count === true,
    measure: purposes.measure === true,
    record: purposes.record === true,
  };
  try {
    localStorage.setItem(PURPOSES_KEY, JSON.stringify(clean));
    localStorage.setItem(AT_KEY, new Date().toISOString());
    localStorage.setItem(WORDS_KEY, WORDS_VERSION);
    if (clean.count) {
      localStorage.removeItem(PLAUSIBLE_IGNORE_KEY);
    } else {
      localStorage.setItem(PLAUSIBLE_IGNORE_KEY, 'true');
    }
    return true;
  } catch {
    return false;
  }
}

function effectivePurposes() {
  if (hasBrowserPrivacySignal()) {
    return { count: false, measure: false, record: false };
  }
  const stored = readStoredPurposes();
  if (!stored) {
    return { count: true, measure: false, record: false };
  }
  return {
    count: stored.count === true,
    measure: stored.measure === true && Boolean(state.config.ga4Id || state.config.posthogKey),
    record: stored.record === true && Boolean(state.config.clarityId),
  };
}

function cleanPageUrl() {
  try {
    const u = new URL(window.location.href);
    const kept = new URLSearchParams();
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref']) {
      const v = u.searchParams.get(k);
      if (v) kept.set(k, v.slice(0, 120));
    }
    const qs = kept.toString();
    return `${u.origin}${u.pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return 'https://www.guards.md/';
  }
}

function clearVendorIdentifiers() {
  const prefixes = ['_ga', '_gid', '_gat', '_clck', '_clsk', 'CLID', 'ph_'];
  try {
    const cookies = (document.cookie || '').split(';');
    const host = window.location.hostname;
    const domains = [host, `.${host}`, 'guards.md', '.guards.md'];
    for (const raw of cookies) {
      const name = raw.split('=')[0].trim();
      if (!name) continue;
      if (prefixes.some((p) => name.startsWith(p))) {
        document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
        for (const d of domains) {
          document.cookie = `${name}=; Max-Age=0; path=/; domain=${d}; SameSite=Lax`;
        }
      }
    }
  } catch {}
  try {
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('ph_') || k.startsWith('_cl') || k.startsWith('posthog'))) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

function withdrawThirdParties() {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
      });
    }
  } catch {}
  try {
    if (typeof window.clarity === 'function') {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    }
  } catch {}
  try {
    if (window.posthog && typeof window.posthog.opt_out_capturing === 'function') {
      window.posthog.opt_out_capturing();
    }
  } catch {}
  clearVendorIdentifiers();
}

function sendPlausibleEvent(eventName, props) {
  const eff = effectivePurposes();
  if (!eff.count) return;
  try {
    if (localStorage.getItem(PLAUSIBLE_IGNORE_KEY) === 'true') return;
  } catch {}
  const body = JSON.stringify({
    n: eventName,
    u: cleanPageUrl(),
    d: state.config.plausibleDomain || 'guards.md',
    r: document.referrer || null,
    p: props && Object.keys(props).length ? props : undefined,
  });
  try {
    fetch('/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

function loadGa4(ga4Id) {
  if (!ga4Id || state.loaded.ga4) return;
  state.loaded.ga4 = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  window.gtag('js', new Date());
  window.gtag('config', ga4Id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    anonymize_ip: true,
  });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
  s.onload = () => {
    try {
      window.gtag('event', 'page_view', {
        page_location: cleanPageUrl(),
        page_path: window.location.pathname,
      });
    } catch {}
  };
  document.head.appendChild(s);
}

function loadPostHog(apiKey, apiHost) {
  if (!apiKey || state.loaded.posthog) return;
  state.loaded.posthog = true;
  const host = (apiHost || 'https://us.i.posthog.com').replace(/\/+$/, '');
  const assetsHost = host.includes('.i.posthog.com') ? host.replace('.i.posthog.com', '-assets.i.posthog.com') : host;
  const s = document.createElement('script');
  s.async = true;
  s.src = `${assetsHost}/static/array.js`;
  s.onload = () => {
    try {
      if (window.posthog && typeof window.posthog.init === 'function') {
        window.posthog.init(apiKey, {
          api_host: host,
          person_profiles: 'identified_only',
          autocapture: false,
          capture_pageview: false,
          capture_pageleave: false,
          disable_session_recording: true,
          disable_surveys: true,
          persistence: 'localStorage+cookie',
        });
        window.posthog.capture('$pageview', { $current_url: cleanPageUrl() });
      }
    } catch {}
  };
  document.head.appendChild(s);
}

function loadClarity(clarityId) {
  if (!clarityId || state.loaded.clarity) return;
  // Never load Clarity on pages containing the interactive #live-diff secret/PII verifier unless explicitly masked;
  // body and #live-diff both enforce data-clarity-mask="True".
  state.loaded.clarity = true;
  window.clarity = window.clarity || function clarityQueue() {
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`;
  s.onload = () => {
    try {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    } catch {}
  };
  document.head.appendChild(s);
}

function applyRuntimeLoaders() {
  const eff = effectivePurposes();
  if (eff.count && !state.loaded.initialCountSent) {
    state.loaded.initialCountSent = true;
    sendPlausibleEvent('pageview');
  }
  if (eff.measure) {
    if (state.config.ga4Id) loadGa4(state.config.ga4Id);
    if (state.config.posthogKey) loadPostHog(state.config.posthogKey, state.config.posthogHost);
  }
  if (eff.record && state.config.clarityId) {
    loadClarity(state.config.clarityId);
  }
}

export function trackGuardsSiteEvent(eventName, props = {}) {
  if (hasBrowserPrivacySignal()) return;
  const eff = effectivePurposes();
  if (eff.count) {
    sendPlausibleEvent(eventName, props);
  }
  if (eff.measure) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, props);
      }
    } catch {}
    try {
      if (window.posthog && typeof window.posthog.capture === 'function') {
        window.posthog.capture(eventName, props);
      }
    } catch {}
  }
}

function activePurposeDefinitions() {
  const defs = [
    {
      key: 'count',
      label: 'Count visits without cookies',
      short: 'cookieless count',
      line: 'Our own first-party Plausible endpoint counts page visits without cookies and stores nothing that identifies you.',
    },
  ];
  const hasGa = Boolean(state.config.ga4Id);
  const hasPh = Boolean(state.config.posthogKey);
  if (hasGa || hasPh) {
    const vendors = hasGa && hasPh ? 'Google Analytics and PostHog' : hasGa ? 'Google Analytics' : 'PostHog';
    const verb = hasGa && hasPh ? 'see' : 'sees';
    const setVerb = hasGa && hasPh ? 'set' : 'sets';
    defs.push({
      key: 'measure',
      label: 'Measure use of the public pages with cookies',
      short: 'measurement with cookies',
      line: `${vendors} ${verb} which public pages you open and ${setVerb} cookies that recognize this browser on your next visit. Autogenerated session recording and DOM autocapture stay disabled.`,
    });
  }
  if (state.config.clarityId) {
    defs.push({
      key: 'record',
      label: 'Record how pages are used',
      short: 'recordings',
      line: 'Microsoft Clarity sets cookies and records clicks and scrolling on public pages with strict text masking enabled. Microsoft may use what it collects for its own purposes, including advertising.',
    });
  }
  return defs;
}

function barSummarySentence() {
  const hasGa = Boolean(state.config.ga4Id);
  const hasPh = Boolean(state.config.posthogKey);
  const hasCl = Boolean(state.config.clarityId);
  const optionalParts = [];
  if (hasGa && hasPh) optionalParts.push('measures public page use with Google Analytics and PostHog');
  else if (hasGa) optionalParts.push('measures public page use with Google Analytics');
  else if (hasPh) optionalParts.push('measures public page use with PostHog');
  if (hasCl) optionalParts.push('records masked page interactions with Microsoft Clarity');

  const optSentence = optionalParts.length
    ? ` With your permission it also ${optionalParts.join(' and ')}.`
    : '';
  return `GUARDS.md counts visits with its own first-party Plausible proxy, without cookies, unless you reject all.${optSentence} Text entered into the local split-stream verifier never reaches any analytics service.`;
}

function formatFooterChoiceText() {
  if (hasBrowserPrivacySignal()) {
    return 'Privacy signal active: all optional analytics off';
  }
  const stored = readStoredPurposes();
  const eff = effectivePurposes();
  const defs = activePurposeDefinitions();
  const activeShorts = defs.filter((d) => eff[d.key]).map((d) => d.short);
  const prefix = stored ? 'Your choice:' : 'By default:';
  return `${prefix} ${activeShorts.length ? activeShorts.join(', ') : 'nothing counted'}`;
}

function renderSwitchRows(container, draftPurposes, idPrefix) {
  const defs = activePurposeDefinitions();
  container.innerHTML = '';

  const necRow = document.createElement('div');
  necRow.className = 'consent-row';
  necRow.innerHTML = `
    <div class="consent-row-copy">
      <strong class="consent-row-title">Strictly necessary</strong>
      <p class="consent-row-desc">Your light or dark theme preference and this consent choice.</p>
    </div>
    <span class="consent-always-on">Always on</span>
  `;
  container.appendChild(necRow);

  defs.forEach((def) => {
    const row = document.createElement('div');
    row.className = 'consent-row';
    const labelId = `${idPrefix}-lbl-${def.key}`;
    const checked = draftPurposes[def.key] === true;
    row.innerHTML = `
      <div class="consent-row-copy">
        <strong id="${labelId}" class="consent-row-title">${def.label}</strong>
        <p class="consent-row-desc">${def.line}</p>
      </div>
      <button type="button" class="consent-switch" role="switch" aria-checked="${checked}" aria-labelledby="${labelId}" data-purpose-key="${def.key}">
        <span class="consent-switch-track"><span class="consent-switch-thumb"></span></span>
        <span class="consent-switch-state">${checked ? 'On' : 'Off'}</span>
      </button>
    `;
    const sw = row.querySelector('.consent-switch');
    sw.addEventListener('click', () => {
      const next = !(draftPurposes[def.key] === true);
      draftPurposes[def.key] = next;
      sw.setAttribute('aria-checked', String(next));
      sw.querySelector('.consent-switch-state').textContent = next ? 'On' : 'Off';
    });
    container.appendChild(row);
  });
}

export async function initAnalyticsConsent() {
  window.guardsConsent = {
    purposes: effectivePurposes,
    track: trackGuardsSiteEvent,
  };

  try {
    const res = await fetch('/api/analytics-config', { credentials: 'same-origin' });
    if (res.ok) {
      const cfg = await res.json();
      if (cfg && typeof cfg === 'object') {
        state.config = { ...state.config, ...cfg };
      }
    }
  } catch {
    // Offline or static file preview: keep safe local defaults (zero third-party loaders).
  }

  if (hasBrowserPrivacySignal()) {
    try {
      localStorage.setItem(PLAUSIBLE_IGNORE_KEY, 'true');
    } catch {}
  }

  applyRuntimeLoaders();

  let barEl = null;
  let barExpanded = false;

  function updateFootersAndPrivacyPage(storageError = false) {
    const statusText = formatFooterChoiceText();
    document.querySelectorAll('[data-consent-status]').forEach((el) => {
      el.textContent = statusText;
    });

    const privacyHost = document.getElementById('privacy-analytics-choices');
    if (privacyHost) {
      const stored = readStoredPurposes();
      const eff = effectivePurposes();
      const draft = {
        count: stored ? stored.count : eff.count,
        measure: stored ? stored.measure : eff.measure,
        record: stored ? stored.record : eff.record,
      };
      privacyHost.innerHTML = '';
      if (hasBrowserPrivacySignal()) {
        const sig = document.createElement('p');
        sig.className = 'consent-signal-note';
        sig.textContent = 'Your browser sends a privacy signal (Global Privacy Control or Do Not Track), so every optional count and cookie stays off here regardless of switch positions.';
        privacyHost.appendChild(sig);
      }
      if (storageError) {
        const err = document.createElement('p');
        err.className = 'consent-signal-note';
        err.textContent = 'Your browser refused local storage, so no choice could be saved on this device.';
        privacyHost.appendChild(err);
      }
      const rowsWrap = document.createElement('div');
      rowsWrap.className = 'consent-rows';
      renderSwitchRows(rowsWrap, draft, 'privacy');
      privacyHost.appendChild(rowsWrap);

      const act = document.createElement('div');
      act.className = 'consent-actions mt-12';
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'plain-btn';
      saveBtn.textContent = 'Save choices';
      const savedMsg = document.createElement('span');
      savedMsg.className = 'consent-saved-msg';
      savedMsg.setAttribute('aria-live', 'polite');
      saveBtn.addEventListener('click', () => {
        commitChoice(draft, true);
        savedMsg.textContent = 'Saved.';
      });
      act.append(saveBtn, savedMsg);
      privacyHost.appendChild(act);
    }
  }

  function hideBar() {
    if (barEl) {
      barEl.hidden = true;
    }
    document.body.classList.remove('has-consent-bar');
  }

  function commitChoice(nextPurposes, fromPrivacyPage = false) {
    const prevEff = effectivePurposes();
    const ok = writeStoredPurposes(nextPurposes);
    const nextEff = effectivePurposes();
    const turnedOffThirdParty =
      (prevEff.measure && !nextEff.measure) ||
      (prevEff.record && !nextEff.record);

    if (!nextEff.measure || !nextEff.record) {
      withdrawThirdParties();
    }
    hideBar();
    updateFootersAndPrivacyPage(!ok);
    applyRuntimeLoaders();

    if (turnedOffThirdParty && (state.loaded.ga4 || state.loaded.posthog || state.loaded.clarity)) {
      if (fromPrivacyPage) {
        setTimeout(() => window.location.reload(), 150);
      } else {
        window.location.reload();
      }
    }
  }

  function openBar(expandChoose = false) {
    if (!barEl) {
      barEl = document.createElement('section');
      barEl.id = 'consent-bar';
      barEl.className = 'consent-bar';
      barEl.setAttribute('role', 'region');
      barEl.setAttribute('aria-label', 'Cookies and analytics');
      document.body.appendChild(barEl);
    }
    barExpanded = expandChoose;
    const stored = readStoredPurposes();
    const eff = effectivePurposes();
    const draft = {
      count: stored ? stored.count : (hasBrowserPrivacySignal() ? false : true),
      measure: stored ? stored.measure : eff.measure,
      record: stored ? stored.record : eff.record,
    };

    if (!barExpanded) {
      barEl.innerHTML = `
        <div class="wrap consent-bar-inner">
          <div class="consent-bar-copy">
            <strong class="consent-bar-title">Cookies and analytics</strong>
            <p class="consent-bar-text">${barSummarySentence()}</p>
          </div>
          <div class="consent-actions">
            <button type="button" class="plain-btn" data-consent-reject>Reject all</button>
            <button type="button" class="plain-btn" data-consent-choose>Choose</button>
            <button type="button" class="plain-btn" data-consent-accept>Accept all</button>
          </div>
        </div>
      `;
      barEl.querySelector('[data-consent-reject]').addEventListener('click', () => {
        commitChoice({ count: false, measure: false, record: false });
      });
      barEl.querySelector('[data-consent-choose]').addEventListener('click', () => {
        openBar(true);
      });
      barEl.querySelector('[data-consent-accept]').addEventListener('click', () => {
        if (hasBrowserPrivacySignal()) {
          commitChoice({ count: false, measure: false, record: false });
          return;
        }
        commitChoice({
          count: true,
          measure: Boolean(state.config.ga4Id || state.config.posthogKey),
          record: Boolean(state.config.clarityId),
        });
      });
    } else {
      barEl.innerHTML = `
        <div class="wrap consent-bar-expanded">
          <div class="consent-expanded-head">
            <strong class="consent-bar-title">Choose what runs</strong>
            <p class="consent-bar-text">Text entered into the local split-stream verifier never reaches Plausible, Google Analytics, PostHog, or Microsoft Clarity.</p>
          </div>
          <div class="consent-rows" data-bar-rows></div>
          <div class="consent-actions">
            <button type="button" class="plain-btn" data-consent-reject>Reject all</button>
            <button type="button" class="plain-btn" data-consent-save>Save choices</button>
            <button type="button" class="plain-btn" data-consent-accept>Accept all</button>
          </div>
        </div>
      `;
      renderSwitchRows(barEl.querySelector('[data-bar-rows]'), draft, 'bar');
      barEl.querySelector('[data-consent-reject]').addEventListener('click', () => {
        commitChoice({ count: false, measure: false, record: false });
      });
      barEl.querySelector('[data-consent-save]').addEventListener('click', () => {
        commitChoice(draft);
      });
      barEl.querySelector('[data-consent-accept]').addEventListener('click', () => {
        commitChoice({
          count: !hasBrowserPrivacySignal(),
          measure: !hasBrowserPrivacySignal() && Boolean(state.config.ga4Id || state.config.posthogKey),
          record: !hasBrowserPrivacySignal() && Boolean(state.config.clarityId),
        });
      });
    }

    barEl.hidden = false;
    document.body.classList.add('has-consent-bar');
  }

  // Inject footer status + "Analytics choices" button cleanly into every .site-footer
  document.querySelectorAll('.site-footer .footer-rows').forEach((footerRows) => {
    if (footerRows.querySelector('[data-open-consent]')) return;
    const govNav = footerRows.querySelector('nav[aria-label="Governance and policies"]');
    if (govNav) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'footer-link-btn';
      btn.setAttribute('data-open-consent', '1');
      btn.textContent = 'Analytics choices';
      btn.addEventListener('click', () => openBar(true));
      govNav.appendChild(btn);
    }
    const meta = footerRows.querySelector('.footer-meta');
    if (meta && !footerRows.querySelector('[data-consent-status]')) {
      const statusSpan = document.createElement('span');
      statusSpan.className = 'footer-consent-status';
      statusSpan.setAttribute('data-consent-status', '1');
      meta.append(' · ', statusSpan);
    }
  });

  updateFootersAndPrivacyPage(false);

  // Show Layer-1 prompt bar on first visit only when no browser privacy signal is set and no choice is stored
  if (!hasBrowserPrivacySignal() && !readStoredPurposes()) {
    openBar(false);
  }
}
