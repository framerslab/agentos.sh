import {
  TIER0_CATEGORIES,
  buildDemoPresets,
  evaluatePremiseCue,
  parseEditableGuardsPolicy,
  runAgentosGuardStream,
  runRandomCutEquivalence,
  scanCustomDetectors,
  scanDeterministic,
  validateCustomDetectorsConfig,
} from '../tier0-engine.js?v=20261230h';
import {
  EARLY_AGENTS_MD_SAMPLE,
  STARTER_TEMPLATES,
  compilePolicyFromPrompt,
  generateClaudeSettingsJson,
  generateKimiConfigToml,
  generateWrappedMcpJson,
  serializeGuardsPolicy,
} from '../guards-compiler.js?v=20261230h';
import {
  HOOK_SIM_AGENTS,
  simulatePreToolUseHook,
} from '../shell-check-browser.js?v=20261230h';
import { renderHighlightedPre } from '../syntax-highlight.js?v=20261230h';

const PLACEHOLDER_RE = /(\[[A-Z]{2,}[A-Z0-9_]*(?:_[0-9a-f]{4}_\d+)?\])/g;

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderGuardedPlainLine(line, naiveLine) {
  const body = escapeHtml(line).replace(PLACEHOLDER_RE, (tok) => (
    `<span class="redact-token">${escapeHtml(tok)}</span>`
  ));
  const changedVsNaive = naiveLine !== undefined && line !== naiveLine;
  const prefix = changedVsNaive ? '+ ' : '  ';
  return `<span class="diff-line">${prefix}${body}</span>`;
}

function renderLineWithRanges(line, ranges) {
  if (!ranges.length) return escapeHtml(line);
  ranges.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  let out = '';
  let cursor = 0;
  for (let i = 0; i < ranges.length; i += 1) {
    const r = ranges[i];
    if (r.start < cursor) continue;
    if (r.start > cursor) out += escapeHtml(line.slice(cursor, r.start));
    out += `<span class="${r.cls}">${escapeHtml(line.slice(r.start, r.end))}</span>`;
    cursor = r.end;
  }
  if (cursor < line.length) out += escapeHtml(line.slice(cursor));
  return out;
}

function renderNaivePlainLine(line, guardedLine, leakedSecrets) {
  const ranges = [];
  const phRe = new RegExp(PLACEHOLDER_RE.source, 'g');
  let pm;
  while ((pm = phRe.exec(line)) !== null) {
    ranges.push({ start: pm.index, end: pm.index + pm[0].length, cls: 'redact-token' });
  }
  for (const sec of leakedSecrets) {
    if (!sec) continue;
    let bestSub = '';
    if (line.includes(sec)) {
      bestSub = sec;
    } else {
      for (let i = 0; i < sec.length; i += 1) {
        if (sec.length - i <= bestSub.length) break;
        for (let len = Math.max(8, bestSub.length + 1); i + len <= sec.length; len += 1) {
          const cand = sec.slice(i, i + len);
          if (line.includes(cand)) bestSub = cand;
          else break;
        }
      }
    }
    if (bestSub.length >= Math.min(sec.length, 8)) {
      const idx = line.indexOf(bestSub);
      if (idx !== -1) ranges.push({ start: idx, end: idx + bestSub.length, cls: 'leak-span' });
    }
  }
  const changedVsGuarded = guardedLine !== undefined && line !== guardedLine;
  const prefix = changedVsGuarded ? '- ' : '  ';
  return `<span class="diff-line">${prefix}${renderLineWithRanges(line, ranges)}</span>`;
}

function initCarousel(shellSel, trackSel, prevSel, nextSel) {
  const shell = document.querySelector(shellSel);
  if (!shell) return null;
  const track = shell.querySelector(trackSel);
  const prev = shell.querySelector(prevSel);
  const next = shell.querySelector(nextSel);
  if (!track || !prev || !next) return null;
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
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(update).observe(track);
  }
  window.requestAnimationFrame(update);
  return update;
}

const tableCarouselUpdaters = [];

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
    tableCarouselUpdaters.push(update);
    window.requestAnimationFrame(update);
  });
}

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(b64) {
  const norm = String(b64 || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

const defaultTpl = STARTER_TEMPLATES[0];
let activeTemplateId = defaultTpl.id;
let guardsSource = defaultTpl.guardsMd;
let agentsSource = defaultTpl.agentsMd || EARLY_AGENTS_MD_SAMPLE;
let byogSource = defaultTpl.customDetectorsJson;
let activeTab = 'config';
let activeValSubtab = 'hooks';
let activePreviewFile = 'guards';
let activeSourceFile = 'guards';
let activeChunkMode = '16-char';

const demoPreset = buildDemoPresets()[0];
let sampleStreamText = demoPreset.sampleInput;

// Parse initial URL query (?template=...) or safe fragment (#validate, #templates, #state=..., #policy=..., #p=...)
function hydrateFromLocation() {
  try {
    const params = new URLSearchParams(window.location.search);
    const tplId = params.get('template');
    if (tplId) {
      const found = STARTER_TEMPLATES.find((t) => t.id === tplId);
      if (found) {
        activeTemplateId = found.id;
        guardsSource = found.guardsMd;
        agentsSource = found.agentsMd;
        byogSource = found.customDetectorsJson;
      }
    }
    const subParam = params.get('sub');
    if (subParam === 'hooks' || subParam === 'stream' || subParam === 'memory') {
      activeValSubtab = subParam;
    }
    const rawHash = window.location.hash.replace(/^#/, '');
    if (rawHash === 'templates' || rawHash === 'config' || rawHash === 'source' || rawHash === 'validate') {
      activeTab = rawHash;
    } else if (rawHash === 'validate-hooks' || rawHash === 'hooks') {
      activeTab = 'validate';
      activeValSubtab = 'hooks';
    } else if (rawHash === 'validate-stream' || rawHash === 'stream') {
      activeTab = 'validate';
      activeValSubtab = 'stream';
    } else if (rawHash === 'validate-memory' || rawHash === 'memory') {
      activeTab = 'validate';
      activeValSubtab = 'memory';
    } else if (rawHash.startsWith('state=')) {
      const encoded = rawHash.slice('state='.length);
      if (encoded.length <= 32768) {
        const decoded = decodeBase64Url(encoded);
        if (decoded.length <= 24576) {
          const parsedState = JSON.parse(decoded);
          if (parsedState && typeof parsedState === 'object' && !Array.isArray(parsedState)) {
            if (typeof parsedState.g === 'string' && parsedState.g.length <= 16384) guardsSource = parsedState.g;
            if (typeof parsedState.a === 'string' && parsedState.a.length <= 16384) agentsSource = parsedState.a;
            if (typeof parsedState.b === 'string' && parsedState.b.length <= 16384) byogSource = parsedState.b;
            activeTab = 'source';
          }
        }
      }
    } else if (rawHash.startsWith('policy=') || rawHash.startsWith('p=')) {
      const encoded = rawHash.startsWith('policy=') ? rawHash.slice('policy='.length) : rawHash.slice(2);
      if (encoded.length <= 16384) {
        const decoded = decodeBase64Url(encoded);
        if (decoded.length <= 8192) {
          guardsSource = decoded;
          activeTab = 'source';
        }
      }
    }
  } catch {
    // ignore malformed fragment
  }
}

hydrateFromLocation();
initCarousel('[data-header-carousel]', '[data-header-strip]', '[data-header-prev]', '[data-header-next]');
const updateWbTabsCarousel = initCarousel('[data-wb-carousel]', '#wb-tablist', '[data-wb-prev]', '[data-wb-next]');
const updatePrevFileCarousel = initCarousel('[data-wb-prevfile-carousel]', '[data-wb-prevfile-strip]', '[data-wb-prevfile-prev]', '[data-wb-prevfile-next]');
const updateValSubCarousel = initCarousel('[data-wb-valsub-carousel]', '#val-subtablist', '[data-wb-valsub-prev]', '[data-wb-valsub-next]');
initTableScrollCarousels();

const tabButtons = Array.from(document.querySelectorAll('[data-wb-tab]'));
const panels = {
  templates: document.getElementById('wb-panel-templates'),
  config: document.getElementById('wb-panel-config'),
  source: document.getElementById('wb-panel-source'),
  validate: document.getElementById('wb-panel-validate'),
};

const valSubtabButtons = Array.from(document.querySelectorAll('[data-val-subtab]'));
const valSubpanels = {
  hooks: document.getElementById('val-subpanel-hooks'),
  stream: document.getElementById('val-subpanel-stream'),
  memory: document.getElementById('val-subpanel-memory'),
};

const statusBar = document.getElementById('wb-status-bar');
const configLockBanner = document.getElementById('wb-config-lock-banner');
const configControlsWrap = document.getElementById('wb-config-controls');
const livePreviewEl = document.getElementById('wb-live-preview');
const sourceTextarea = document.getElementById('wb-source-textarea');
const sourceErrorEl = document.getElementById('wb-source-error');

const cfgMode = document.getElementById('cfg-mode');
const cfgPreset = document.getElementById('cfg-preset');
const cfgSubdirRelax = document.getElementById('cfg-subdir-relax');
const cfgBInput = document.getElementById('cfg-b-input');
const cfgBToolCall = document.getElementById('cfg-b-tool-call');
const cfgBToolOutput = document.getElementById('cfg-b-tool-output');
const cfgBStreamOutput = document.getElementById('cfg-b-stream-output');
const cfgBMemoryWrite = document.getElementById('cfg-b-memory-write');
const cfgHoldback = document.getElementById('cfg-holdback');
const cfgDiffImmunity = document.getElementById('cfg-diff-immunity');
const cfgDenyPaths = document.getElementById('cfg-deny-paths');
const cfgDenylist = document.getElementById('cfg-denylist');
const cfgPremEnabled = document.getElementById('cfg-prem-enabled');
const cfgPremCueGate = document.getElementById('cfg-prem-cuegate');
const cfgPremConf = document.getElementById('cfg-prem-conf');
const cfgPremRev = document.getElementById('cfg-prem-rev');
const cfgPremFailOpen = document.getElementById('cfg-prem-failopen');
const presetCheckboxes = Array.from(document.querySelectorAll('[data-cfg-preset]'));

const valPolicyBadge = document.getElementById('val-policy-badge');
const valPolicyDetail = document.getElementById('val-policy-detail');
const valByogBadge = document.getElementById('val-byog-badge');
const valByogDetail = document.getElementById('val-byog-detail');
const valStreamBadge = document.getElementById('val-stream-badge');
const valStreamDetail = document.getElementById('val-stream-detail');

// Hooks simulator elements
const valHookForm = document.getElementById('val-hook-form');
const valHookTool = document.getElementById('val-hook-tool');
const valHookAgent = document.getElementById('val-hook-agent');
const valHookInput = document.getElementById('val-hook-input');
const valHookVerdict = document.getElementById('val-hook-verdict');
const valHookReason = document.getElementById('val-hook-reason');
const valHookPattern = document.getElementById('val-hook-pattern');
const valHookExit = document.getElementById('val-hook-exit');
const valHookProtoHead = document.getElementById('val-hook-proto-head');
const valHookResponse = document.getElementById('val-hook-response');
const valHookCopyBtn = document.getElementById('val-hook-copy-btn');

// Stream simulator elements
const valSampleInput = document.getElementById('val-sample-input');
const valDiffSummary = document.getElementById('val-diff-summary');
const valNaivePre = document.getElementById('val-naive-pre');
const valGuardedPre = document.getElementById('val-guarded-pre');
const valGuardedHead = document.getElementById('val-guarded-head');

// Memory simulator elements
const valMemForm = document.getElementById('val-mem-form');
const valMemInput = document.getElementById('val-mem-input');
const valMemVerdict = document.getElementById('val-mem-verdict');
const valMemCue = document.getElementById('val-mem-cue');
const valMemReason = document.getElementById('val-mem-reason');
const valMemCost = document.getElementById('val-mem-cost');
const valMemOutcome = document.getElementById('val-mem-outcome');
const valMemPayload = document.getElementById('val-mem-payload');
const valMemCopyBtn = document.getElementById('val-mem-copy-btn');

if (valSampleInput) valSampleInput.value = sampleStreamText;

function countEffectiveDetectors(policy) {
  if (Array.isArray(policy.categories) && policy.categories.length > 0) {
    const set = new Set(policy.categories);
    if (set.has('ENV_SECRET_ASSIGNMENT')) set.add('PASSWORD');
    return set.size;
  }
  const set = new Set(policy.presets || []);
  return TIER0_CATEGORIES.filter((c) => set.has(c.group)).length;
}

function setControlsDisabled(disabled) {
  if (!configControlsWrap) return;
  configControlsWrap.querySelectorAll('input, select, textarea, button').forEach((el) => {
    el.disabled = disabled;
  });
}

function syncFormFromParsed(policy) {
  if (cfgMode) cfgMode.value = policy.mode || 'enforce';
  if (cfgPreset) cfgPreset.value = policy.preset || 'coding-agent';
  if (cfgSubdirRelax) cfgSubdirRelax.checked = Boolean(policy.allowSubdirRelax);
  if (cfgBInput) cfgBInput.value = policy.boundaries?.input || 'redact';
  if (cfgBToolCall) cfgBToolCall.value = policy.boundaries?.tool_call || 'block_secrets';
  if (cfgBToolOutput) cfgBToolOutput.value = policy.boundaries?.tool_output || 'redact';
  if (cfgBStreamOutput) cfgBStreamOutput.value = policy.boundaries?.stream_output || policy.streamOutput || 'redact';
  if (cfgBMemoryWrite) cfgBMemoryWrite.value = policy.boundaries?.memory_write || 'verify_and_redact';
  if (cfgHoldback) cfgHoldback.value = String(policy.holdbackChars || 256);
  if (cfgDiffImmunity) cfgDiffImmunity.checked = policy.codeDiffImmunity !== false;
  const activePresets = new Set(policy.presets || []);
  presetCheckboxes.forEach((cb) => {
    cb.checked = activePresets.has(cb.getAttribute('data-cfg-preset'));
  });
  if (cfgDenyPaths) cfgDenyPaths.value = (policy.denyPaths || []).join('\n');
  if (cfgDenylist) cfgDenylist.value = (policy.denylist || []).join('\n');
  if (cfgPremEnabled) cfgPremEnabled.checked = policy.premiseGuard?.enabled !== false;
  if (cfgPremCueGate) cfgPremCueGate.checked = policy.premiseGuard?.cue_gate !== false;
  if (cfgPremConf) cfgPremConf.value = String(policy.premiseGuard?.min_confidence ?? 0.7);
  if (cfgPremRev) cfgPremRev.value = policy.premiseGuard?.revisions || 'allow';
  if (cfgPremFailOpen) cfgPremFailOpen.value = String(policy.premiseGuard?.fail_open !== false);
}

function rebuildGuardsFromForm() {
  const curParsed = parseEditableGuardsPolicy(guardsSource);
  const basePolicy = curParsed.ok ? curParsed.policy : {};
  const selectedPresets = presetCheckboxes
    .filter((cb) => cb.checked)
    .map((cb) => cb.getAttribute('data-cfg-preset'))
    .filter(Boolean);
  const nextHoldback = Math.min(1024, Math.max(64, Number(cfgHoldback?.value || 256) || 256));
  const nextConf = Math.min(1, Math.max(0, Number(cfgPremConf?.value ?? 0.7)));
  const denyListLines = (cfgDenyPaths?.value || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const customDenylist = (cfgDenylist?.value || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const nextPolicy = {
    ...basePolicy,
    mode: cfgMode?.value === 'dry-run' ? 'dry-run' : 'enforce',
    preset: cfgPreset?.value || 'coding-agent',
    allowSubdirRelax: Boolean(cfgSubdirRelax?.checked),
    boundaries: {
      input: cfgBInput?.value || 'redact',
      tool_call: cfgBToolCall?.value || 'block_secrets',
      tool_output: cfgBToolOutput?.value || 'redact',
      stream_output: cfgBStreamOutput?.value || 'redact',
      memory_write: cfgBMemoryWrite?.value || 'verify_and_redact',
    },
    presets: selectedPresets.length > 0 ? selectedPresets : ['secrets'],
    categories: null,
    codeDiffImmunity: Boolean(cfgDiffImmunity?.checked),
    holdbackChars: nextHoldback,
    denyPaths: denyListLines.length > 0 ? denyListLines : ['**/.env', '**/.env.*', '**/*.pem', '**/*.key', '**/*id_rsa*', '**/*id_ed25519*', '**/*id_ecdsa*'],
    denylist: customDenylist,
    premiseGuard: {
      enabled: cfgPremEnabled ? Boolean(cfgPremEnabled.checked) : true,
      cue_gate: cfgPremCueGate ? Boolean(cfgPremCueGate.checked) : true,
      min_confidence: Number.isFinite(nextConf) ? nextConf : 0.7,
      revisions: cfgPremRev?.value === 'deny' ? 'deny' : 'allow',
      fail_open: cfgPremFailOpen?.value !== 'false',
    },
  };
  guardsSource = serializeGuardsPolicy(nextPolicy, basePolicy.markdownBody);
  refreshAll(false);
}

const KIMI_TOML_PREVIEW = generateKimiConfigToml();
const MCP_JSON_PREVIEW = generateWrappedMcpJson();

function getPreviewContent(kind, parsedPolicy = null) {
  if (kind === 'claude') {
    const p = parsedPolicy || parseEditableGuardsPolicy(guardsSource);
    return generateClaudeSettingsJson(p.ok ? p.policy.denyPaths : undefined);
  }
  if (kind === 'kimi') return KIMI_TOML_PREVIEW;
  if (kind === 'mcp') return MCP_JSON_PREVIEW;
  if (kind === 'agents') return agentsSource;
  if (kind === 'byog') return byogSource;
  return guardsSource;
}

function getPreviewLang(kind) {
  if (kind === 'claude' || kind === 'mcp' || kind === 'byog') return 'json';
  if (kind === 'kimi') return 'toml';
  if (kind === 'agents') return 'md';
  return 'yaml-md';
}

function renderHooksSimulator(parsedPolicy, byogParsed) {
  if (!valHookVerdict) return;
  const tool = valHookTool ? valHookTool.value : 'Bash';
  const agent = valHookAgent ? valHookAgent.value : 'claude';
  const input = valHookInput ? valHookInput.value : '';
  const policyValid = Boolean(parsedPolicy.ok && byogParsed.ok);
  const policyError = !parsedPolicy.ok ? parsedPolicy.error : (!byogParsed.ok ? byogParsed.error : '');

  const sim = simulatePreToolUseHook({
    tool,
    agent,
    input,
    policyValid,
    policyError,
    policy: parsedPolicy.ok ? parsedPolicy.policy : null,
    customDetectors: byogParsed.ok ? byogParsed.detectors : [],
  });

  valHookVerdict.textContent = sim.verdict;
  valHookVerdict.className = `wb-verdict-v ${sim.allowed && !sim.isFlagged ? 'ok-word' : 'deny-word'}`;
  if (valHookReason) valHookReason.textContent = sim.reasonCode;
  if (valHookPattern) valHookPattern.textContent = sim.matchedPattern;
  if (valHookExit) {
    valHookExit.textContent = sim.exitCode;
    valHookExit.className = `wb-verdict-v ${sim.allowed ? 'ok-word' : 'deny-word'}`;
  }
  if (valHookProtoHead) {
    const agentMeta = HOOK_SIM_AGENTS.find((a) => a.id === agent) || HOOK_SIM_AGENTS[0];
    valHookProtoHead.textContent = `Agent hook stdout / stderr response (${agentMeta.label} · ${agentMeta.configPath})`;
  }
  if (valHookResponse) {
    renderHighlightedPre(valHookResponse, sim.responseText, sim.responseLang);
  }
}

function renderMemorySimulator(parsedPolicy, byogParsed) {
  if (!valMemVerdict) return;
  const policyValid = Boolean(parsedPolicy.ok && byogParsed.ok);
  if (!policyValid) {
    const errMsg = !parsedPolicy.ok ? parsedPolicy.error : byogParsed.error;
    valMemVerdict.textContent = '[FAIL-CLOSED]';
    valMemVerdict.className = 'wb-verdict-v deny-word';
    if (valMemCue) valMemCue.textContent = '(suppressed while policy invalid)';
    if (valMemReason) valMemReason.textContent = 'GUARDS_POLICY_INVALID';
    if (valMemCost) valMemCost.textContent = 'blocked locally';
    if (valMemOutcome) valMemOutcome.textContent = `Policy error (fail closed): ${errMsg}`;
    if (valMemPayload) {
      renderHighlightedPre(
        valMemPayload,
        JSON.stringify({ ok: false, decision: 'block', reasonCode: 'GUARDS_POLICY_INVALID', error: errMsg }, null, 2),
        'json',
      );
    }
    return;
  }

  const claimText = valMemInput ? valMemInput.value : '';
  const pol = parsedPolicy.policy;
  const res = evaluatePremiseCue(claimText, {
    ...pol,
    customDetectors: byogParsed.detectors,
  });

  valMemVerdict.textContent = res.verdict;
  valMemVerdict.className = `wb-verdict-v ${res.isChallenge ? 'deny-word' : 'ok-word'}`;
  if (valMemCue) valMemCue.textContent = res.matchedCue ? `"${res.matchedCue}"` : 'none';
  if (valMemReason) valMemReason.textContent = res.reasonCode;
  if (valMemCost) {
    const cueGateOff = res.cueGate === false
      || pol.premiseGuard?.cue_gate === false
      || pol.premiseGuard?.cueGate === false;
    valMemCost.textContent = res.verifierTriggered
      ? (cueGateOff && res.verdict === '[VERIFY CHAT HISTORY]'
          ? '~$0.0008 / turn (cue_gate: false)'
          : '~$0.0008 / disputed turn')
      : '$0 (0 model calls)';
  }
  if (valMemOutcome) valMemOutcome.textContent = res.failOpenOutcome;
  if (valMemPayload) {
    renderHighlightedPre(valMemPayload, JSON.stringify(res.judgePayload, null, 2), 'json');
  }
}

function renderValidatorTab(parsedPolicy, byogParsed) {
  if (valPolicyBadge && valPolicyDetail) {
    valPolicyBadge.textContent = parsedPolicy.ok ? '[PASS]' : '[FAIL]';
    valPolicyBadge.className = `mono-cell ${parsedPolicy.ok ? 'ok-word' : 'deny-word'}`;
    valPolicyDetail.textContent = parsedPolicy.ok
      ? `Valid GUARDS.md 1.0 (mode=${parsedPolicy.policy.mode}, holdback=${parsedPolicy.policy.holdbackChars} chars)`
      : parsedPolicy.error;
  }
  if (valByogBadge && valByogDetail) {
    valByogBadge.textContent = byogParsed.ok ? '[PASS]' : '[FAIL]';
    valByogBadge.className = `mono-cell ${byogParsed.ok ? 'ok-word' : 'deny-word'}`;
    valByogDetail.textContent = byogParsed.ok
      ? `${byogParsed.detectors.length} declarative BYOG detector(s) verified`
      : byogParsed.error;
  }

  renderHooksSimulator(parsedPolicy, byogParsed);
  renderMemorySimulator(parsedPolicy, byogParsed);

  if (!parsedPolicy.ok || !byogParsed.ok) {
    if (valStreamBadge && valStreamDetail) {
      valStreamBadge.textContent = '[FAIL-CLOSED]';
      valStreamBadge.className = 'mono-cell deny-word';
      valStreamDetail.textContent = 'Fix policy or BYOG JSON error before running stream splits';
    }
    if (!valNaivePre || !valGuardedPre) return;
    valNaivePre.textContent = 'Fix policy or BYOG error to run stream comparison.';
    valGuardedPre.textContent = 'Fail-closed: no output emitted while policy is invalid.';
    if (valDiffSummary) valDiffSummary.textContent = '';
    return;
  }

  if (valStreamBadge && valStreamDetail && valStreamBadge.textContent === '[FAIL-CLOSED]') {
    valStreamBadge.textContent = '[NOT RUN]';
    valStreamBadge.className = 'mono-cell';
    valStreamDetail.textContent = 'Ready to test 200 random splits';
  }

  if (!valNaivePre || !valGuardedPre) return;

  const text = valSampleInput ? valSampleInput.value : sampleStreamText;
  const pol = parsedPolicy.policy;
  if (valGuardedHead) {
    valGuardedHead.textContent = `${pol.holdbackChars}-character buffer (GUARDS.md${byogParsed.detectors.length ? ` + ${byogParsed.detectors.length} BYOG` : ''})`;
  }
  const isDefaultSample = text === demoPreset.sampleInput && byogParsed.detectors.length === 0;
  const res = runAgentosGuardStream(text, activeChunkMode, {
    ...pol,
    customDetectors: byogParsed.detectors,
    expectedSecretSubstrings: isDefaultSample ? demoPreset.expectedSecretSubstrings : [],
    preservedDiffSubstrings: isDefaultSample ? demoPreset.preservedDiffSubstrings : [],
  });
  const naiveLines = res.naiveOutput.split('\n');
  const guardedLines = res.guardedOutput.split('\n');
  valNaivePre.innerHTML = naiveLines
    .map((line, idx) => renderNaivePlainLine(line, guardedLines[idx], res.leakedValuesNaive))
    .join('\n');
  valGuardedPre.innerHTML = guardedLines
    .map((line, idx) => renderGuardedPlainLine(line, naiveLines[idx]))
    .join('\n');
  if (valDiffSummary) {
    valDiffSummary.textContent = `Chunk mode ${activeChunkMode}: Stateless per-chunk scan exposed ${res.naiveLeakCount} of ${res.effectiveCheckTotal} detected values; ${pol.holdbackChars}-char buffer exposed ${res.guardedLeakCount} of ${res.effectiveCheckTotal} (${res.detections.length} redactions in ${res.elapsedMs} ms).`;
  }
}

function refreshAll(syncForm = true) {
  const parsed = parseEditableGuardsPolicy(guardsSource);
  const byogParsed = validateCustomDetectorsConfig(byogSource);

  if (parsed.ok) {
    if (configLockBanner) configLockBanner.hidden = true;
    setControlsDisabled(false);
    if (syncForm) syncFormFromParsed(parsed.policy);
  } else {
    if (configLockBanner) configLockBanner.hidden = false;
    setControlsDisabled(true);
  }

  if (livePreviewEl) {
    renderHighlightedPre(
      livePreviewEl,
      getPreviewContent(activePreviewFile, parsed),
      getPreviewLang(activePreviewFile),
    );
  }
  if (sourceTextarea && document.activeElement !== sourceTextarea) {
    sourceTextarea.value = getPreviewContent(activeSourceFile, parsed);
  }

  if (sourceErrorEl) {
    if (activeSourceFile === 'guards' && !parsed.ok) {
      sourceErrorEl.textContent = `Policy error (fail closed): ${parsed.error}`;
      sourceErrorEl.hidden = false;
    } else if (activeSourceFile === 'byog' && !byogParsed.ok) {
      sourceErrorEl.textContent = `BYOG error (fail closed): ${byogParsed.error}`;
      sourceErrorEl.hidden = false;
    } else {
      sourceErrorEl.hidden = true;
    }
  }

  if (statusBar) {
    if (parsed.ok && byogParsed.ok) {
      const detCount = countEffectiveDetectors(parsed.policy);
      const byogNote = byogParsed.detectors.length > 0 ? ` + ${byogParsed.detectors.length} BYOG` : '';
      statusBar.textContent = `[OK] Valid GUARDS.md 1.0 · mode=${parsed.policy.mode} · 5 boundaries · ${detCount} built-in detectors${byogNote} · Local execution (0 network calls)`;
      statusBar.classList.remove('is-error');
    } else {
      const msg = !parsed.ok ? parsed.error : byogParsed.error;
      statusBar.textContent = `[FAIL-CLOSED] ${msg}`;
      statusBar.classList.add('is-error');
    }
  }

  renderValidatorTab(parsed, byogParsed);
  syncTemplatePressedButtons();
}

function switchValSubtab(nextSub, moveFocus = false, syncUrl = false) {
  if (!valSubpanels[nextSub]) return;
  activeValSubtab = nextSub;
  valSubtabButtons.forEach((btn) => {
    const sel = btn.getAttribute('data-val-subtab') === nextSub;
    btn.setAttribute('aria-selected', String(sel));
    btn.setAttribute('tabindex', sel ? '0' : '-1');
    if (sel && moveFocus) {
      btn.focus();
      btn.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
  });
  Object.entries(valSubpanels).forEach(([k, el]) => {
    if (el) el.hidden = k !== nextSub;
  });
  if (
    syncUrl
    && activeTab === 'validate'
    && !window.location.hash.startsWith('#state=')
    && !window.location.hash.startsWith('#policy=')
    && !window.location.hash.startsWith('#p=')
  ) {
    const nextHash = nextSub === 'hooks' ? '#validate' : `#validate-${nextSub}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }
  if (updateValSubCarousel) window.requestAnimationFrame(updateValSubCarousel);
  tableCarouselUpdaters.forEach((fn) => window.requestAnimationFrame(fn));
}

valSubtabButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => switchValSubtab(btn.getAttribute('data-val-subtab'), false, true));
  btn.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End') {
      ev.preventDefault();
      ev.stopPropagation();
      const nextIdx = ev.key === 'Home'
        ? 0
        : ev.key === 'End'
          ? valSubtabButtons.length - 1
          : (idx + (ev.key === 'ArrowRight' ? 1 : -1) + valSubtabButtons.length) % valSubtabButtons.length;
      const target = valSubtabButtons[nextIdx];
      switchValSubtab(target.getAttribute('data-val-subtab'), true, true);
    }
  });
});

function switchTab(nextTab, moveFocus = false) {
  if (!panels[nextTab]) return;
  activeTab = nextTab;
  tabButtons.forEach((btn) => {
    const sel = btn.getAttribute('data-wb-tab') === nextTab;
    btn.setAttribute('aria-selected', String(sel));
    btn.setAttribute('tabindex', sel ? '0' : '-1');
    if (sel && moveFocus) btn.focus();
  });
  Object.entries(panels).forEach(([k, el]) => {
    if (el) el.hidden = k !== nextTab;
  });
  if (sourceTextarea) {
    sourceTextarea.value = getPreviewContent(activeSourceFile);
  }
  const desiredHash = nextTab === 'validate' && activeValSubtab !== 'hooks'
    ? `#validate-${activeValSubtab}`
    : `#${nextTab}`;
  if (
    window.location.hash !== desiredHash
    && !window.location.hash.startsWith('#state=')
    && !window.location.hash.startsWith('#policy=')
    && !window.location.hash.startsWith('#p=')
  ) {
    window.history.replaceState(null, '', desiredHash);
  }
  if (updateWbTabsCarousel) window.requestAnimationFrame(updateWbTabsCarousel);
  if (updatePrevFileCarousel) window.requestAnimationFrame(updatePrevFileCarousel);
  if (updateValSubCarousel) window.requestAnimationFrame(updateValSubCarousel);
  tableCarouselUpdaters.forEach((fn) => window.requestAnimationFrame(fn));
}

tabButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => switchTab(btn.getAttribute('data-wb-tab'), false));
  btn.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End') {
      ev.preventDefault();
      const nextIdx = ev.key === 'Home'
        ? 0
        : ev.key === 'End'
          ? tabButtons.length - 1
          : (idx + (ev.key === 'ArrowRight' ? 1 : -1) + tabButtons.length) % tabButtons.length;
      const target = tabButtons[nextIdx];
      switchTab(target.getAttribute('data-wb-tab'), true);
    }
  });
});

// Populate Templates Grid
const templateLoadButtons = [];

function syncTemplatePressedButtons() {
  templateLoadButtons.forEach(({ tpl, btn }) => {
    const isActive = tpl.id === activeTemplateId && guardsSource === tpl.guardsMd;
    btn.setAttribute('aria-pressed', String(isActive));
  });
}

const templateGrid = document.getElementById('wb-template-grid');
if (templateGrid) {
  STARTER_TEMPLATES.forEach((tpl) => {
    const card = document.createElement('article');
    card.className = 'wb-tpl-card';
    const title = document.createElement('h2');
    title.className = 'wb-tpl-title';
    title.textContent = tpl.label;
    const desc = document.createElement('p');
    desc.className = 'prose-muted';
    desc.textContent = tpl.summary;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plain-btn';
    btn.setAttribute('aria-pressed', String(tpl.id === activeTemplateId && guardsSource === tpl.guardsMd));
    btn.textContent = `Load ${tpl.shortLabel}`;
    btn.addEventListener('click', () => {
      activeTemplateId = tpl.id;
      guardsSource = tpl.guardsMd;
      agentsSource = tpl.agentsMd;
      byogSource = tpl.customDetectorsJson;
      if (sourceTextarea) sourceTextarea.value = getPreviewContent(activeSourceFile);
      refreshAll(true);
      switchTab('config', false);
    });
    templateLoadButtons.push({ tpl, btn });
    card.append(title, desc, btn);
    templateGrid.appendChild(card);
  });
}

// Config input bindings
[
  cfgMode, cfgPreset, cfgSubdirRelax, cfgBInput, cfgBToolCall, cfgBToolOutput,
  cfgBStreamOutput, cfgBMemoryWrite, cfgHoldback, cfgDiffImmunity, cfgDenyPaths,
  cfgDenylist, cfgPremEnabled, cfgPremCueGate, cfgPremConf, cfgPremRev, cfgPremFailOpen,
  ...presetCheckboxes,
].forEach((el) => {
  if (!el) return;
  el.addEventListener('change', rebuildGuardsFromForm);
  if (el.tagName === 'TEXTAREA' || el.type === 'number') {
    el.addEventListener('input', rebuildGuardsFromForm);
  }
});

// BYOG quick rule builder
const byogAddBtn = document.getElementById('byog-add-btn');
const byogAddStatus = document.getElementById('byog-add-status');
if (byogAddBtn) {
  byogAddBtn.addEventListener('click', () => {
    const idRaw = (document.getElementById('byog-id')?.value || '').trim().toUpperCase();
    const pfxRaw = (document.getElementById('byog-prefix')?.value || '').trim();
    const charset = document.getElementById('byog-charset')?.value || 'base62';
    let parsedObj;
    try {
      parsedObj = JSON.parse(byogSource);
    } catch {
      parsedObj = {
        $schema: 'https://www.guards.md/schemas/custom-detectors-v1.schema.json',
        custom_detectors_spec: '1.0',
        detectors: [],
      };
    }
    const sampleBody = charset === 'digits' ? '202604819201' : (charset === 'hex' ? '9a8b7c6d5e4f3a2b1c0d' : '9a8B7c6D5e4F3g2H1j0K');
    const candidate = {
      ...parsedObj,
      custom_detectors_spec: '1.0',
      detectors: [
        ...(Array.isArray(parsedObj.detectors) ? parsedObj.detectors.filter((d) => d.id !== idRaw) : []),
        {
          id: idRaw,
          kind: 'prefix',
          prefix: pfxRaw,
          body_charset: charset,
          min_len: pfxRaw.length + 10,
          max_len: 96,
          is_secret: true,
          must_match: [`${pfxRaw}${sampleBody}`],
          must_not_match: [`${pfxRaw}12`],
        },
      ],
    };
    const check = validateCustomDetectorsConfig(candidate);
    if (!check.ok) {
      if (byogAddStatus) byogAddStatus.textContent = `Rejected: ${check.error}`;
      return;
    }
    byogSource = JSON.stringify(candidate, null, 2);
    setActivePreviewFile('byog', false);
    if (byogAddStatus) byogAddStatus.textContent = `Added ${idRaw} (${pfxRaw}*)`;
    refreshAll(false);
  });
}

// Preview sub-tabs in Config (all 6 generated/edited files, syntax-highlighted)
const previewFileTabs = Array.from(document.querySelectorAll('[data-preview-file]'));

function setActivePreviewFile(nextFile, moveFocus = false) {
  activePreviewFile = nextFile || 'guards';
  let activeBtnId = 'wb-prev-tab-guards';
  previewFileTabs.forEach((b) => {
    const sel = b.getAttribute('data-preview-file') === activePreviewFile;
    b.setAttribute('aria-selected', String(sel));
    b.setAttribute('tabindex', sel ? '0' : '-1');
    if (sel) {
      if (b.id) activeBtnId = b.id;
      if (moveFocus) {
        b.focus();
        b.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      }
    }
  });
  if (livePreviewEl) {
    livePreviewEl.setAttribute('aria-labelledby', activeBtnId);
    renderHighlightedPre(
      livePreviewEl,
      getPreviewContent(activePreviewFile),
      getPreviewLang(activePreviewFile),
    );
  }
  if (updatePrevFileCarousel) window.requestAnimationFrame(updatePrevFileCarousel);
}

previewFileTabs.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    setActivePreviewFile(btn.getAttribute('data-preview-file') || 'guards', false);
  });
  btn.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End') {
      ev.preventDefault();
      ev.stopPropagation();
      const nextIdx = ev.key === 'Home'
        ? 0
        : ev.key === 'End'
          ? previewFileTabs.length - 1
          : (idx + (ev.key === 'ArrowRight' ? 1 : -1) + previewFileTabs.length) % previewFileTabs.length;
      const target = previewFileTabs[nextIdx];
      setActivePreviewFile(target.getAttribute('data-preview-file') || 'guards', true);
    }
  });
});

// Source sub-tabs in Editor
const sourceFileTabs = Array.from(document.querySelectorAll('[data-src-file]'));

function setActiveSourceFile(nextFile, moveFocus = false) {
  activeSourceFile = nextFile || 'guards';
  let activeBtnId = 'wb-src-tab-guards';
  sourceFileTabs.forEach((b) => {
    const sel = b.getAttribute('data-src-file') === activeSourceFile;
    b.setAttribute('aria-selected', String(sel));
    b.setAttribute('tabindex', sel ? '0' : '-1');
    if (sel) {
      if (b.id) activeBtnId = b.id;
      if (moveFocus) b.focus();
    }
  });
  if (sourceTextarea) {
    sourceTextarea.setAttribute('aria-labelledby', activeBtnId);
    sourceTextarea.value = getPreviewContent(activeSourceFile);
  }
}

sourceFileTabs.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    setActiveSourceFile(btn.getAttribute('data-src-file') || 'guards', false);
    refreshAll(false);
  });
  btn.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End') {
      ev.preventDefault();
      ev.stopPropagation();
      const nextIdx = ev.key === 'Home'
        ? 0
        : ev.key === 'End'
          ? sourceFileTabs.length - 1
          : (idx + (ev.key === 'ArrowRight' ? 1 : -1) + sourceFileTabs.length) % sourceFileTabs.length;
      const target = sourceFileTabs[nextIdx];
      setActiveSourceFile(target.getAttribute('data-src-file') || 'guards', true);
      refreshAll(false);
    }
  });
});

if (sourceTextarea) {
  sourceTextarea.addEventListener('input', () => {
    const val = sourceTextarea.value;
    if (activeSourceFile === 'agents') agentsSource = val;
    else if (activeSourceFile === 'byog') byogSource = val;
    else guardsSource = val;
    refreshAll(true);
  });
}

// Offline Prompt-to-Policy Compiler Bar
const compilerForm = document.getElementById('wb-compiler-form');
const promptInput = document.getElementById('wb-prompt-input');
const compilerReceipt = document.getElementById('wb-compiler-receipt');
if (compilerForm && promptInput) {
  compilerForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const text = promptInput.value.trim();
    if (!text) return;
    const res = compilePolicyFromPrompt(text);
    if (!compilerReceipt) return;
    if (!res.ok) {
      compilerReceipt.textContent = `[COMPILER ERROR] ${res.error}`;
      compilerReceipt.hidden = false;
      return;
    }
    guardsSource = res.markdown;
    byogSource = JSON.stringify(
      res.customDetectors || {
        $schema: 'https://www.guards.md/schemas/custom-detectors-v1.schema.json',
        custom_detectors_spec: '1.0',
        detectors: [],
      },
      null,
      2,
    );
    if (sourceTextarea) sourceTextarea.value = getPreviewContent(activeSourceFile);
    const facetSummary = res.facets.length > 0 ? res.facets.map((f) => f.label).join(' · ') : 'Default coding-agent baseline';
    const warnSummary = res.warnings.length > 0 ? ` · Warnings: ${res.warnings.map((w) => w.code).join(', ')}` : '';
    const sugSummary = res.suggestions.length > 0 ? ` · Note: ${res.suggestions[0]}` : '';
    compilerReceipt.textContent = `[COMPILED OFFLINE · ${res.compiler}] Recognized: ${facetSummary}${warnSummary}${sugSummary}`;
    compilerReceipt.hidden = false;
    refreshAll(true);
  });
}

// Hooks simulator bindings
const DEFAULT_TOOL_INPUTS = {
  Bash: 'cat $(echo .env)',
  PowerShell: 'Get-Content .env',
  Read: 'packages/api/.env.production',
  Write: 'GUARDS.md',
};
let lastAutoHookTool = 'Bash';

if (valHookForm) {
  valHookForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    refreshAll(false);
  });
}
if (valHookTool) {
  valHookTool.addEventListener('change', () => {
    const nextTool = valHookTool.value;
    if (valHookInput && valHookInput.value === DEFAULT_TOOL_INPUTS[lastAutoHookTool]) {
      valHookInput.value = DEFAULT_TOOL_INPUTS[nextTool] || 'cat $(echo .env)';
    }
    lastAutoHookTool = nextTool;
    refreshAll(false);
  });
}
if (valHookAgent) {
  valHookAgent.addEventListener('change', () => refreshAll(false));
}
if (valHookInput) {
  valHookInput.addEventListener('input', () => refreshAll(false));
}
document.querySelectorAll('[data-hook-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const presetCmd = btn.getAttribute('data-hook-preset') || '';
    const presetTool = btn.getAttribute('data-hook-tool') || 'Bash';
    if (valHookTool) {
      valHookTool.value = presetTool;
      lastAutoHookTool = presetTool;
    }
    if (valHookInput) valHookInput.value = presetCmd;
    refreshAll(false);
  });
});

// Stream validator bindings
if (valSampleInput) {
  valSampleInput.addEventListener('input', () => {
    sampleStreamText = valSampleInput.value;
    refreshAll(false);
  });
}
document.querySelectorAll('[data-wb-chunk]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeChunkMode = btn.getAttribute('data-wb-chunk') || '16-char';
    document.querySelectorAll('[data-wb-chunk]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
    refreshAll(false);
  });
});

const MAX_RANDOM_CUT_SAMPLE_CHARS = 16384;

const run200Btn = document.getElementById('val-run-200-btn');
if (run200Btn) {
  run200Btn.addEventListener('click', () => {
    const parsed = parseEditableGuardsPolicy(guardsSource);
    const byogParsed = validateCustomDetectorsConfig(byogSource);
    if (!parsed.ok || !byogParsed.ok) return;
    const text = valSampleInput ? valSampleInput.value : sampleStreamText;
    if (text.length > MAX_RANDOM_CUT_SAMPLE_CHARS) {
      if (valStreamBadge && valStreamDetail) {
        valStreamBadge.textContent = '[LIMIT]';
        valStreamBadge.className = 'mono-cell deny-word';
        valStreamDetail.textContent = 'Sample exceeds 16,384-character limit for 200-trial browser split check; trim sample or run guards-md verify-conformance locally.';
      }
      return;
    }
    const eq = runRandomCutEquivalence(text, 200, {
      ...parsed.policy,
      customDetectors: byogParsed.detectors,
    });
    if (valStreamBadge && valStreamDetail) {
      const ok = eq.passed === eq.total;
      valStreamBadge.textContent = ok ? '[PASS]' : '[FAIL]';
      valStreamBadge.className = `mono-cell ${ok ? 'ok-word' : 'deny-word'}`;
      valStreamDetail.textContent = `${eq.passed} / ${eq.total} random chunk splits matched single-pass redaction (${eq.elapsedMs} ms)`;
    }
  });
}

// Memory simulator bindings
if (valMemForm) {
  valMemForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    refreshAll(false);
  });
}
if (valMemInput) {
  valMemInput.addEventListener('input', () => refreshAll(false));
}
document.querySelectorAll('[data-mem-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (valMemInput) valMemInput.value = btn.getAttribute('data-mem-preset') || '';
    refreshAll(false);
  });
});

// Top bar actions: Load, Copy, Download, Share
function triggerDownload(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const loadInput = document.getElementById('wb-load-file');
if (loadInput) {
  loadInput.addEventListener('change', async () => {
    const file = loadInput.files && loadInput.files[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.endsWith('.json')) {
      byogSource = text;
      setActiveSourceFile('byog', false);
    } else if (file.name.toLowerCase().includes('agents')) {
      agentsSource = text;
      setActiveSourceFile('agents', false);
    } else {
      guardsSource = text;
      setActiveSourceFile('guards', false);
    }
    refreshAll(true);
    loadInput.value = '';
  });
}

async function copyTextWithFeedback(btn, text) {
  if (!btn) return;
  const orig = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = 'Copied';
  } catch {
    btn.textContent = 'Failed';
  }
  window.setTimeout(() => { btn.textContent = orig; }, 1600);
}

const wbCopyBtn = document.getElementById('wb-copy-btn');
if (wbCopyBtn) wbCopyBtn.addEventListener('click', () => copyTextWithFeedback(wbCopyBtn, guardsSource));

const previewCopyBtn = document.getElementById('wb-preview-copy');
if (previewCopyBtn) previewCopyBtn.addEventListener('click', () => copyTextWithFeedback(previewCopyBtn, getPreviewContent(activePreviewFile)));

if (valHookCopyBtn && valHookResponse) {
  valHookCopyBtn.addEventListener('click', () => copyTextWithFeedback(valHookCopyBtn, valHookResponse.textContent || ''));
}
if (valMemCopyBtn && valMemPayload) {
  valMemCopyBtn.addEventListener('click', () => copyTextWithFeedback(valMemCopyBtn, valMemPayload.textContent || ''));
}

const wbDownloadBtn = document.getElementById('wb-download-btn');
if (wbDownloadBtn) wbDownloadBtn.addEventListener('click', () => triggerDownload('GUARDS.md', guardsSource));

const wbDownloadActiveBtn = document.getElementById('wb-download-active-btn');
if (wbDownloadActiveBtn) {
  wbDownloadActiveBtn.addEventListener('click', () => {
    const name = activeSourceFile === 'byog' ? 'custom-detectors.json' : (activeSourceFile === 'agents' ? 'AGENTS.md' : 'GUARDS.md');
    triggerDownload(name, getPreviewContent(activeSourceFile));
  });
}

const wbResetBtn = document.getElementById('wb-reset-btn');
if (wbResetBtn) {
  wbResetBtn.addEventListener('click', () => {
    activeTemplateId = defaultTpl.id;
    guardsSource = defaultTpl.guardsMd;
    agentsSource = defaultTpl.agentsMd;
    byogSource = defaultTpl.customDetectorsJson;
    if (sourceTextarea) sourceTextarea.value = getPreviewContent(activeSourceFile);
    refreshAll(true);
  });
}

const wbShareBtn = document.getElementById('wb-share-btn');
if (wbShareBtn) {
  wbShareBtn.addEventListener('click', async () => {
    const orig = wbShareBtn.textContent;
    const exceedsFieldCap =
      guardsSource.length > 16384 || agentsSource.length > 16384 || byogSource.length > 16384;
    const statePayload = JSON.stringify({
      g: guardsSource,
      a: agentsSource,
      b: byogSource,
    });
    const utf8Bytes = new TextEncoder().encode(statePayload).byteLength;
    const encodedState = !exceedsFieldCap && statePayload.length <= 24576 && utf8Bytes <= 24576
      ? encodeBase64Url(statePayload)
      : '';
    if (
      exceedsFieldCap
      || statePayload.length > 24576
      || utf8Bytes > 24576
      || encodedState.length > 32768
    ) {
      wbShareBtn.textContent = exceedsFieldCap ? 'Too large (>16KB/file)' : 'Too large (>24KB)';
      window.setTimeout(() => { wbShareBtn.textContent = orig; }, 2200);
      return;
    }
    const parsedPolicy = parseEditableGuardsPolicy(guardsSource);
    const byogParsed = validateCustomDetectorsConfig(byogSource);
    const policyDeclaredDenylist = new Set(parsedPolicy.ok ? parsedPolicy.policy.denylist : []);
    const byogDetectors = byogParsed.ok ? byogParsed.detectors : [];
    const byogDetectorIds = new Set(byogDetectors.map((d) => d.id));
    const byogDeclaredSamples = new Set();
    if (byogParsed.ok) {
      try {
        const rawByog = JSON.parse(byogSource);
        if (rawByog && Array.isArray(rawByog.detectors)) {
          for (const d of rawByog.detectors) {
            if (!d || typeof d !== 'object') continue;
            if (typeof d.literal === 'string' && d.literal) byogDeclaredSamples.add(d.literal);
            if (typeof d.prefix === 'string' && d.prefix) byogDeclaredSamples.add(d.prefix);
            for (const list of [d.must_match, d.must_not_match]) {
              if (!Array.isArray(list)) continue;
              for (const s of list) {
                if (typeof s === 'string' && s) {
                  byogDeclaredSamples.add(s);
                  for (const m of scanCustomDetectors(s, byogDetectors)) {
                    if (m.value) byogDeclaredSamples.add(m.value);
                  }
                }
              }
            }
          }
        }
      } catch {
        // Malformed BYOG JSON receives no sample exemptions.
      }
    }

    const builtinHits = [
      ...scanDeterministic(guardsSource, { presets: ['secrets'] }),
      ...scanDeterministic(agentsSource, { presets: ['secrets'] }),
      ...scanDeterministic(byogSource, { presets: ['secrets'] }),
    ].filter((h) => h.isSecret);

    const shareScanOpts = {
      presets: ['secrets'],
      denylist: parsedPolicy.ok ? parsedPolicy.policy.denylist : [],
      customDetectors: byogDetectors,
    };
    const isBuiltinHit = (h) => !byogDetectorIds.has(h.category) && h.category !== 'CUSTOM_DENYLIST';

    const guardsBlockingHits = scanDeterministic(guardsSource, shareScanOpts).filter((h) => {
      if (!h.isSecret) return false;
      if (isBuiltinHit(h)) return true;
      if (h.category === 'CUSTOM_DENYLIST' && policyDeclaredDenylist.has(h.value)) return false;
      if (byogDetectorIds.has(h.category) && byogDeclaredSamples.has(h.value)) return false;
      return true;
    });
    const agentsBlockingHits = scanDeterministic(agentsSource, shareScanOpts).filter((h) => h.isSecret);
    const byogBlockingHits = scanDeterministic(byogSource, shareScanOpts).filter((h) => {
      if (!h.isSecret) return false;
      if (isBuiltinHit(h)) return true;
      if (byogDetectorIds.has(h.category) && byogDeclaredSamples.has(h.value)) return false;
      if (
        h.category === 'CUSTOM_DENYLIST'
        && byogDeclaredSamples.has(h.value)
        && byogDetectors.some(
          (d) => (d.kind === 'prefix' && h.value.startsWith(d.prefix)) || (d.kind === 'literal' && h.value === d.literal),
        )
      ) {
        return false;
      }
      return true;
    });

    if (
      builtinHits.length > 0
      || guardsBlockingHits.length > 0
      || agentsBlockingHits.length > 0
      || byogBlockingHits.length > 0
    ) {
      wbShareBtn.textContent = 'Blocked (secret in YAML)';
      window.setTimeout(() => { wbShareBtn.textContent = orig; }, 2200);
      return;
    }
    const shareUrl = `${window.location.origin}/editor/#state=${encodedState}`;
    window.history.replaceState(null, '', `#state=${encodedState}`);
    await copyTextWithFeedback(wbShareBtn, shareUrl);
  });
}

switchValSubtab(activeValSubtab, false);
switchTab(activeTab, false);
refreshAll(true);
