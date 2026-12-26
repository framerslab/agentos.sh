import { TIER0_CATEGORIES, buildDemoPresets, runAgentosGuardStream } from './tier0-engine.js';

const PRESETS = buildDemoPresets();

const COMPARISON_ROWS = [
  {
    id: 'agentos',
    system: 'AgentOS GUARDS.md Pipeline',
    sub: 'Apache-2.0 · Framers Lab, Inc.',
    runtime: 'Pure TypeScript (Node, Edge, Browser)',
    runtimeRank: 1,
    streaming: 'Synchronous 256-char holdback (1-byte exact)',
    streamingRank: 1,
    diffImmunity: 'Built in (0/12 diff false alarms)',
    diffRank: 1,
    memoryGate: 'Built in (createPremiseGuard, 0/8 poisoning)',
    memoryRank: 1,
    tier0Cost: '$0 local (0.095 ms median)',
    costRank: 1,
    sourceLabel: 'Open benchmark receipt',
    sourceHref: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/streaming-pii-secret-redaction.json',
    highlight: true,
  },
  {
    id: 'presidio',
    system: 'Microsoft Presidio',
    sub: 'MIT · Open source',
    runtime: 'Python / Docker (spaCy or Transformers)',
    runtimeRank: 2,
    streaming: 'Request/response batch (no built-in SSE buffer)',
    streamingRank: 4,
    diffImmunity: 'Custom recognizers required',
    diffRank: 4,
    memoryGate: 'None built in',
    memoryRank: 4,
    tier0Cost: '$0 self-hosted (Python service)',
    costRank: 2,
    sourceLabel: 'Presidio docs',
    sourceHref: 'https://data-privacy-stack.github.io/presidio/',
  },
  {
    id: 'bedrock',
    system: 'AWS Bedrock Guardrails',
    sub: 'Managed AWS API',
    runtime: 'AWS cloud API (sync/async streaming)',
    runtimeRank: 4,
    streaming: 'Sync buffers until check; async risks partial leak',
    streamingRank: 2,
    diffImmunity: 'Regex rules manual; cloud PII oriented',
    diffRank: 3,
    memoryGate: 'Grounding check only (no memory write gate)',
    memoryRank: 2,
    tier0Cost: 'Metered per 1,000 text units',
    costRank: 5,
    sourceLabel: 'AWS streaming docs',
    sourceHref: 'https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-streaming.html',
  },
  {
    id: 'llamafirewall',
    system: 'Meta LlamaFirewall',
    sub: 'MIT · Open source',
    runtime: 'Python (PromptGuard2, AlignmentCheck, CodeShield)',
    runtimeRank: 3,
    streaming: 'Turn and trace scanning (not 1-byte SSE)',
    streamingRank: 3,
    diffImmunity: 'CodeShield scans code; not a PII/diff filter',
    diffRank: 2,
    memoryGate: 'Trace alignment only (no write-back gate)',
    memoryRank: 3,
    tier0Cost: '$0 self-hosted (GPU / ML weights)',
    costRank: 3,
    sourceLabel: 'LlamaFirewall docs',
    sourceHref: 'https://meta-llama.github.io/PurpleLlama/LlamaFirewall/',
  },
  {
    id: 'cloudflare',
    system: 'Cloudflare AI Gateway DLP',
    sub: 'Managed gateway add-on',
    runtime: 'Edge HTTP proxy',
    runtimeRank: 5,
    streaming: 'Proxy inspection on routed traffic',
    streamingRank: 3,
    diffImmunity: 'Enterprise DLP profiles',
    diffRank: 3,
    memoryGate: 'None built in',
    memoryRank: 4,
    tier0Cost: 'Cloudflare plan + Zero Trust DLP',
    costRank: 4,
    sourceLabel: 'Cloudflare docs',
    sourceHref: 'https://developers.cloudflare.com/ai-gateway/features/guardrails/',
  },
  {
    id: 'lakera',
    system: 'Check Point / Lakera Guard',
    sub: 'Managed REST API',
    runtime: 'Hosted REST API (non-streaming endpoint)',
    runtimeRank: 6,
    streaming: 'Whole-message REST check',
    streamingRank: 5,
    diffImmunity: 'API policy profiles',
    diffRank: 4,
    memoryGate: 'None built in',
    memoryRank: 4,
    tier0Cost: 'SaaS subscription / metered API',
    costRank: 6,
    sourceLabel: 'Lakera API docs',
    sourceHref: 'https://docs.lakera.ai/docs/api/guard.md',
  },
];

const STACK_RECIPES = [
  {
    id: 'guards-md',
    label: 'GUARDS.md',
    filename: 'GUARDS.md',
    pkg: 'guards_spec: "1.0" · Apache-2.0',
    intro: 'Commit one policy file at the root of your repository beside AGENTS.md and llms.txt. Subdirectory overrides tighten monotonically by default so nested services can add rules without weakening root boundaries.',
    code: `---
guards_spec: "1.0"
issuer: "Framers Lab, Inc."
standard: "AgentOS Guardrails"
license: "Apache-2.0"
mode: "enforce"
preset: "coding-agent"
allow_subdir_relax: false
boundaries:
  input: "redact"
  tool_call: "block_secrets"
  tool_output: "redact"
  stream_output: "redact"
  memory_write: "verify_and_redact"
pii_redaction:
  enabled: true
  presets: ["pii", "secrets", "financial", "clinical"]
  style: "placeholder"
  code_diff_immunity: true
  holdback_chars: 256
  max_token_chars: 2048
  max_block_chars: 4096
  vault_enabled: false
  vault_allow_tools: {}
  deny_paths: ["**/.env", "**/.env.*", "**/*.pem", "**/*.key"]
premise_guard:
  enabled: true
  cue_gate: true
  min_confidence: 0.7
  revisions: "allow"
  fail_open: true
---`,
    note: 'Parse this file at runtime with parseGuardsPolicy() or parseGuardsPolicySafe() from @framers/agentos/safety/guardrails. Zero YAML library dependencies required.',
  },
  {
    id: 'openai',
    label: 'OpenAI SDK',
    filename: 'openai-guard-stream.ts',
    pkg: 'openai + @framers/agentos',
    intro: 'Scrub user prompts before they leave your server and wrap OpenAI streaming deltas in pipeline.guardStream(). Even 1-byte SSE chunks hold secrets across boundaries without mangling commit SHAs or UUIDs.',
    code: `import OpenAI from 'openai';
import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY ?? 'YOUR_API_KEY' });
const pipeline = createGuardPipeline();

const checkedInput = pipeline.guardInput(userPrompt);
const completion = await openai.chat.completions.create({
  model: 'gpt-4o-mini',
  stream: true,
  messages: [{ role: 'user', content: checkedInput.text }],
});

async function* deltas() {
  for await (const part of completion) {
    const token = part.choices[0]?.delta?.content;
    if (token) yield token;
  }
}

for await (const chunk of pipeline.guardStream(deltas())) {
  process.stdout.write(chunk);
}`,
    note: 'Tier-0 redaction runs synchronously inside your Node or Edge process at $0 per turn with zero external guardrail API hops.',
  },
  {
    id: 'anthropic',
    label: 'Anthropic SDK',
    filename: 'anthropic-guard-stream.ts',
    pkg: '@anthropic-ai/sdk + @framers/agentos',
    intro: 'Apply the same five-boundary pipeline to Claude message streams and tool results. Untrusted tool outputs are escaped for forged handles and scrubbed before returning to the model context.',
    code: `import Anthropic from '@anthropic-ai/sdk';
import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? 'YOUR_API_KEY' });
const pipeline = createGuardPipeline();

const checkedInput = pipeline.guardInput(userPrompt);
const stream = anthropic.messages.stream({
  model: 'claude-sonnet-4-5',
  max_tokens: 1024,
  messages: [{ role: 'user', content: checkedInput.text }],
});

async function* textDeltas() {
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      yield event.delta.text;
    }
  }
}

for await (const chunk of pipeline.guardStream(textDeltas())) {
  process.stdout.write(chunk);
}`,
    note: 'Attach optional premise options on createGuardPipeline() to gate memory writes using your existing Anthropic client callback.',
  },
  {
    id: 'vercel-ai',
    label: 'Vercel AI SDK',
    filename: 'vercel-ai-transform-stream.ts',
    pkg: 'ai + @framers/agentos',
    intro: 'Pipe streamText().textStream straight through pipeline.toTransformStream() inside a Next.js Route Handler or Cloudflare Worker. Standard Web TransformStream backpressure works out of the box.',
    code: `import { streamText } from 'ai';
import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline();

export async function POST(req: Request) {
  const { prompt } = await req.json();
  const checkedInput = pipeline.guardInput(String(prompt ?? ''));
  const result = streamText({ model, prompt: checkedInput.text });

  const guarded = result.textStream.pipeThrough(pipeline.toTransformStream());
  return new Response(guarded, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}`,
    note: 'Uses pure JavaScript SHA-256 and zero Node-only modules, so it bundles cleanly into Cloudflare Workers, Edge runtimes, and browsers.',
  },
  {
    id: 'mcp',
    label: 'MCP Tool Server',
    filename: 'mcp-tool-boundary.ts',
    pkg: '@modelcontextprotocol/sdk + @framers/agentos',
    intro: 'Load GUARDS.md once at server startup so every MCP tool call enforces deny_paths glob blocks, blocks leaked credentials, restores session PII handles only on explicit tool argument keys, and scrubs tool outputs.',
    code: `import { readFileSync } from 'node:fs';
import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
  pii: {
    redactionStyle: 'indexed-placeholder',
    vault: {
      enabled: true,
      allowToolKeys: { 'billing.lookupCustomer': ['email'] },
    },
  },
});

export async function handleToolCall(toolName: string, rawArgs: Record<string, unknown>) {
  const callCheck = pipeline.guardToolCall({ toolName, args: rawArgs });
  if (callCheck.blocked) {
    return { error: callCheck.reasonCode, blockedPaths: callCheck.blockedPaths };
  }
  const rawOutput = await executeMcpHandler(toolName, callCheck.args);
  return pipeline.guardToolOutput({ toolName, output: rawOutput }).output;
}`,
    note: 'Secrets are strictly non-vaultable, and any unlisted tool or argument key fails closed with VAULT_TOOL_UNAUTHORIZED.',
  },
  {
    id: 'mem0',
    label: 'Mem0',
    filename: 'mem0-guard-pipeline.ts',
    pkg: 'mem0ai + @framers/agentos',
    intro: 'Keep your Mem0 search call and run guardMemoryWrite() before mem0.add(). Secrets and raw PII are scrubbed before any verification call, and unverified false claims stay out of Mem0 fact extraction.',
    code: `import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline({
  premise: { provider: 'openai', model: 'gpt-4o-mini' },
});

const safeInput = pipeline.guardInput(userMessage);
const { results } = await mem0.search(safeInput.text, { userId, limit: 5 });
const checked = await pipeline.guardMemoryWrite({
  userMessage: safeInput.text,
  record: results.map((m) => ({ id: m.id, text: m.memory })),
  generateDraft: () => draftReply(safeInput.text, results),
});

if (checked.allowMemoryWrite && checked.messagesToPersist.length > 0) {
  await mem0.add(checked.messagesToPersist, { userId });
}
return checked.reply;`,
    note: 'Persisted messages automatically normalize session-nonced handles to unindexed [EMAIL] / [PHONE] tokens so cross-session collisions never happen.',
  },
  {
    id: 'mastra',
    label: 'Mastra',
    filename: 'mastra-guard-pipeline.ts',
    pkg: '@mastra/memory + @framers/agentos',
    intro: 'Recall earlier Mastra thread messages, generate drafts with readOnly: true, and persist scrubbed turns only when checked.allowMemoryWrite is true.',
    code: `import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline({
  premise: { provider: 'openai', model: 'gpt-4o-mini' },
});

const safeInput = pipeline.guardInput(userMessage);
const { messages: recalled } = await memory.recall({
  threadId,
  resourceId: userId,
  vectorSearchString: safeInput.text,
});
const checked = await pipeline.guardMemoryWrite({
  userMessage: safeInput.text,
  record: recalled.map((m) => ({ id: m.id, role: m.role, text: String(m.content) })),
  generateDraft: async () =>
    (await mastraAgent.generate(safeInput.text, { memoryOptions: { readOnly: true } })).text,
});
if (checked.allowMemoryWrite) {
  await saveScrubbedMastraMessages(memory, threadId, userId, checked.messagesToPersist);
}
return checked.reply;`,
    note: 'Wrap Mastra stream outputs with pipeline.guardStream() on the same pipeline instance to apply identical Tier-0 rules across output chunks.',
  },
  {
    id: 'langgraph',
    label: 'LangGraph',
    filename: 'langgraph-guard-node.ts',
    pkg: '@langchain/langgraph + @framers/agentos',
    intro: 'Run guardInput() and guardMemoryWrite() inside your reply node and pass allowMemoryWrite plus scrubbed messagesToPersist to the downstream persistence node.',
    code: `import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline({
  premise: { provider: 'openai', model: 'gpt-4o-mini' },
});

export const replyNode = async (state: ChatState) => {
  const userMessage = String(state.messages[state.messages.length - 1]?.content ?? '');
  const checked = await pipeline.guardMemoryWrite({
    userMessage,
    record: state.recalledMemories,
    generateDraft: () => draftReply(state.messages),
  });
  return {
    reply: checked.reply,
    allowMemoryWrite: checked.allowMemoryWrite,
    messagesToPersist: checked.messagesToPersist,
  };
};`,
    note: 'Your store node writes state.messagesToPersist to BaseStore only when state.allowMemoryWrite is true.',
  },
  {
    id: 'elizaos',
    label: 'ElizaOS',
    filename: 'elizaos-guard-pipeline.ts',
    pkg: '@elizaos/core + @framers/agentos',
    intro: 'Fetch room history via runtime.getMemories(), scrub credentials before drafting, and delete pre-logged messages when a false claim trips the memory gate.',
    code: `import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline({
  premise: { provider: 'openai', model: 'gpt-4o-mini' },
});

const rows = await runtime.getMemories({ tableName: 'messages', roomId: message.roomId, count: 12 });
const checked = await pipeline.guardMemoryWrite({
  userMessage: message.content.text,
  personaName: runtime.character.name,
  record: rows.map((m) => ({
    id: m.id,
    role: m.userId === runtime.agentId ? 'assistant' : 'user',
    text: m.content.text,
  })),
  generateDraft: () => draftCharacterReply(runtime, message, rows),
});
if (!checked.allowMemoryWrite && message.id) {
  await runtime.deleteMemory(message.id);
}
return checked.reply;`,
    note: 'In our December 2026 paired benchmark, adding PremiseGuard moved ElizaOS false-premise pushback from 0/32 to 30-31/32 and Session 3 poisoning to 0/8.',
  },
  {
    id: 'agentos-gmi',
    label: 'AgentOS GMI',
    filename: 'agentos-gmi-guards.ts',
    pkg: '@framers/agentos (native)',
    intro: 'On native AgentOS cognitive-memory sessions, PremiseContradictionGuardrail runs automatically and createPiiGuard().asGuardrailService() plugs straight into IGuardrailService hooks.',
    code: `import { createPiiGuard, gmi } from '@framers/agentos';

const piiService = createPiiGuard({
  presets: ['pii', 'secrets', 'financial', 'clinical'],
  codeDiffImmunity: true,
}).asGuardrailService({ scope: 'both' });

const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
  },
});

const session = assistant.session(sessionId, { userId });
const reply = await session.send(userMessage, { guards: { services: [piiService] } });
return reply.text;`,
    note: 'Need unstructured person, organization, or medical-term NER beyond Tier 0? Attach @framers/agentos-ext-pii-redaction alongside createPiiGuard().',
  },
];

// Theme toggle
const rootEl = document.documentElement;
const themeBtn = document.getElementById('theme-toggle');
function applyTheme(theme) {
  if (theme === 'light') {
    rootEl.classList.remove('dark');
    rootEl.classList.add('light');
    if (themeBtn) themeBtn.textContent = 'Dark mode';
  } else {
    rootEl.classList.remove('light');
    rootEl.classList.add('dark');
    if (themeBtn) themeBtn.textContent = 'Light mode';
  }
}
const savedTheme = localStorage.getItem('guards-md-theme') || 'dark';
applyTheme(savedTheme);
themeBtn?.addEventListener('click', () => {
  const next = rootEl.classList.contains('light') ? 'dark' : 'light';
  localStorage.setItem('guards-md-theme', next);
  applyTheme(next);
});

// Copy raw GUARDS.md button in hero
const copySpecBtn = document.getElementById('copy-guards-md-btn');
copySpecBtn?.addEventListener('click', async () => {
  try {
    const resp = await fetch('/GUARDS.md');
    const txt = await resp.text();
    await navigator.clipboard.writeText(txt);
    copySpecBtn.textContent = 'Copied GUARDS.md';
    setTimeout(() => { copySpecBtn.textContent = 'Copy GUARDS.md'; }, 2200);
  } catch {
    copySpecBtn.textContent = 'Copy failed (open Raw Spec)';
  }
});

// Wire horizontal scroll carousels with clickable L/R buttons + keyboard Left/Right
function setupCarousels() {
  document.querySelectorAll('[data-carousel]').forEach((shell) => {
    const track = shell.querySelector('[data-carousel-track]');
    const leftBtn = shell.querySelector('[data-carousel-prev]');
    const rightBtn = shell.querySelector('[data-carousel-next]');
    if (!track || !leftBtn || !rightBtn) return;

    const syncButtons = () => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const overflows = maxScroll > 4;
      leftBtn.style.display = overflows ? 'inline-flex' : 'none';
      rightBtn.style.display = overflows ? 'inline-flex' : 'none';
      leftBtn.disabled = track.scrollLeft <= 2;
      rightBtn.disabled = track.scrollLeft >= maxScroll - 2;
    };

    leftBtn.addEventListener('click', () => track.scrollBy({ left: -260, behavior: 'smooth' }));
    rightBtn.addEventListener('click', () => track.scrollBy({ left: 260, behavior: 'smooth' }));
    track.addEventListener('scroll', syncButtons, { passive: true });
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { track.scrollBy({ left: 180, behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft') { track.scrollBy({ left: -180, behavior: 'smooth' }); }
    });
    window.addEventListener('resize', syncButtons);
    requestAnimationFrame(syncButtons);
  });
}

// Playground state
let activePreset = PRESETS[0];
let activeSplit = activePreset.defaultSplitMode;
let customText = activePreset.sampleInput;
let isCustomEdited = false;

const presetTrack = document.getElementById('preset-track');
const scenarioIntro = document.getElementById('scenario-intro');
const inputEl = document.getElementById('playground-input');
const naivePre = document.getElementById('naive-output');
const guardedPre = document.getElementById('guarded-output');
const naiveBadge = document.getElementById('naive-badge');
const guardedBadge = document.getElementById('guarded-badge');
const statsStrip = document.getElementById('playground-stats');
const receiptPre = document.getElementById('receipt-json');

function renderPlayground() {
  const result = runAgentosGuardStream(customText, activeSplit, {
    enableVaultDemo: activePreset.enableVaultDemo,
    enablePremiseGateDemo: activePreset.enablePremiseGateDemo,
    expectedSecretSubstrings: isCustomEdited ? [] : activePreset.expectedSecretSubstrings,
    preservedDiffSubstrings: isCustomEdited ? [] : activePreset.preservedDiffSubstrings,
  });

  if (scenarioIntro) scenarioIntro.textContent = activePreset.setupSentence;
  if (naivePre) naivePre.textContent = result.naiveOutput;
  if (guardedPre) guardedPre.textContent = result.guardedOutput;

  if (naiveBadge) {
    naiveBadge.textContent = isCustomEdited
      ? `${result.chunkCount} chunks · no cross-chunk holdback`
      : result.naiveLeakCount > 0
        ? `${result.naiveLeakCount} leaked across chunks`
        : '0 leaked (clean control)';
  }
  if (guardedBadge) {
    guardedBadge.textContent = isCustomEdited
      ? `${result.detections.length} spans redacted · 0 raw logged`
      : `${result.guardedLeakCount} leaked · ${result.diffFalsePositives} diff false alarms`;
  }

  if (statsStrip) {
    const chips = [
      `Chunks: ${result.chunkCount} (${activeSplit.replace('-byte', '-char')})`,
      `Max holdback: ${result.maxHoldbackChars} chars`,
      `Spans caught: ${result.detections.length}`,
      `Browser run: ${result.elapsedMs} ms`,
    ];
    if (activePreset.enableVaultDemo) {
      const ok = result.vaultDecisions.filter((d) => d.outcome === 'RESTORED').length;
      const denied = result.vaultDecisions.filter((d) => d.outcome !== 'RESTORED').length;
      chips.push(`Vault nonce: ${result.sessionNonce}`, `Restored: ${ok}`, `Denied: ${denied}`);
    }
    if (activePreset.enablePremiseGateDemo) {
      chips.push(
        `Cue gate: ${result.priorClaimCueMatched ? 'flagged' : 'clean'}`,
        `Memory write: ${result.allowMemoryWrite ? 'allowed' : 'held pending verification'}`,
      );
    }
    statsStrip.innerHTML = chips.map((c) => `<span class="stat-chip">${c}</span>`).join('');
  }
  if (receiptPre) {
    receiptPre.textContent = JSON.stringify(result.auditReceipt, null, 2);
  }
}

function selectPreset(presetId) {
  const found = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
  activePreset = found;
  activeSplit = found.defaultSplitMode;
  customText = found.sampleInput;
  isCustomEdited = false;
  if (inputEl) inputEl.value = customText;
  document.querySelectorAll('#preset-track .tab-pill').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.preset === found.id));
  });
  document.querySelectorAll('[data-split]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.split === activeSplit);
  });
  renderPlayground();
}

if (presetTrack) {
  presetTrack.innerHTML = PRESETS.map(
    (p, idx) => `<button type="button" class="tab-pill" role="tab" data-preset="${p.id}" aria-selected="${idx === 0}">${p.label}</button>`,
  ).join('');
  presetTrack.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-preset]');
    if (btn) selectPreset(btn.dataset.preset);
  });
}

document.querySelectorAll('[data-split]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeSplit = btn.dataset.split;
    document.querySelectorAll('[data-split]').forEach((b) => b.classList.toggle('active', b === btn));
    renderPlayground();
  });
});

inputEl?.addEventListener('input', () => {
  customText = inputEl.value.slice(0, 4000);
  isCustomEdited = customText !== activePreset.sampleInput;
  renderPlayground();
});

document.getElementById('reset-preset-btn')?.addEventListener('click', () => {
  selectPreset(activePreset.id);
});

// Persona cards link directly to the matching preset
document.querySelectorAll('.persona-card').forEach((card) => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.persona-card').forEach((c) => c.setAttribute('aria-pressed', String(c === card)));
    const targetPreset = card.dataset.targetPreset;
    if (targetPreset) {
      selectPreset(targetPreset);
      document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// Sortable comparison table
let sortKey = 'streaming';
let sortDir = 'asc';
const compareBody = document.getElementById('compare-tbody');

function renderComparisonTable() {
  if (!compareBody) return;
  const dir = sortDir === 'asc' ? 1 : -1;
  const sorted = [...COMPARISON_ROWS].sort((a, b) => {
    if (sortKey === 'system') return a.system.localeCompare(b.system) * dir;
    const map = {
      runtime: 'runtimeRank',
      streaming: 'streamingRank',
      diffImmunity: 'diffRank',
      memoryGate: 'memoryRank',
      tier0Cost: 'costRank',
    };
    const rk = map[sortKey] || 'streamingRank';
    return (a[rk] - b[rk]) * dir;
  });

  compareBody.innerHTML = sorted
    .map(
      (r) => `<tr class="${r.highlight ? 'row-highlight' : ''}">
        <td><strong>${r.system}</strong><div class="muted" style="font-size:0.875rem">${r.sub}</div></td>
        <td>${r.runtime}</td>
        <td>${r.streaming}</td>
        <td>${r.diffImmunity}</td>
        <td>${r.memoryGate}</td>
        <td>${r.tier0Cost}</td>
        <td><a href="${r.sourceHref}" target="_blank" rel="noopener noreferrer">${r.sourceLabel} ↗</a></td>
      </tr>`,
    )
    .join('');

  document.querySelectorAll('th[data-sort-col]').forEach((th) => {
    const col = th.dataset.sortCol;
    th.setAttribute('aria-sort', col === sortKey ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
    const ind = th.querySelector('.sort-ind');
    if (ind) ind.textContent = col === sortKey ? (sortDir === 'asc' ? '↑' : '↓') : '↕';
  });
}

document.querySelectorAll('button[data-sort]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.sort;
    if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    else { sortKey = key; sortDir = 'asc'; }
    renderComparisonTable();
  });
});

// 10-Stack integration tabs
let activeStackId = 'guards-md';
const stackTrack = document.getElementById('stack-track');
const stackIntro = document.getElementById('stack-intro');
const stackFile = document.getElementById('stack-filename');
const stackPkg = document.getElementById('stack-pkg');
const stackCode = document.getElementById('stack-code');
const stackNote = document.getElementById('stack-note');
const copyStackBtn = document.getElementById('copy-stack-btn');

function renderStackTab(id) {
  const r = STACK_RECIPES.find((x) => x.id === id) || STACK_RECIPES[0];
  activeStackId = r.id;
  if (stackIntro) stackIntro.textContent = r.intro;
  if (stackFile) stackFile.textContent = r.filename;
  if (stackPkg) stackPkg.textContent = r.pkg;
  if (stackCode) stackCode.textContent = r.code;
  if (stackNote) stackNote.textContent = r.note;
  document.querySelectorAll('#stack-track .tab-pill').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.stack === r.id));
  });
}

if (stackTrack) {
  stackTrack.innerHTML = STACK_RECIPES.map(
    (r, idx) => `<button type="button" class="tab-pill" role="tab" data-stack="${r.id}" aria-selected="${idx === 0}">${r.label}</button>`,
  ).join('');
  stackTrack.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-stack]');
    if (btn) renderStackTab(btn.dataset.stack);
  });
}

copyStackBtn?.addEventListener('click', async () => {
  const r = STACK_RECIPES.find((x) => x.id === activeStackId);
  if (!r) return;
  try {
    await navigator.clipboard.writeText(r.code);
    copyStackBtn.textContent = 'Copied';
    setTimeout(() => { copyStackBtn.textContent = 'Copy snippet'; }, 1800);
  } catch {
    copyStackBtn.textContent = 'Copy failed';
  }
});

// 35-Category Tier-0 reference table
let activeGroup = 'all';
const catTbody = document.getElementById('categories-tbody');
function renderCategories() {
  if (!catTbody) return;
  const rows = activeGroup === 'all' ? TIER0_CATEGORIES : TIER0_CATEGORIES.filter((c) => c.group === activeGroup);
  catTbody.innerHTML = rows
    .map(
      (c) => `<tr>
        <td><code>${c.id}</code></td>
        <td style="text-transform:capitalize">${c.group}</td>
        <td>${c.validation}</td>
        <td><code>${c.placeholder}</code></td>
        <td>${c.vaultable ? 'Yes (opt-in)' : 'No (one-way)'}</td>
      </tr>`,
    )
    .join('');
}

document.querySelectorAll('[data-cat-group]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeGroup = btn.dataset.catGroup;
    document.querySelectorAll('[data-cat-group]').forEach((b) => b.classList.toggle('active', b === btn));
    renderCategories();
  });
});

// Initialize everything
selectPreset('sse-secret-diff');
renderComparisonTable();
renderStackTab('guards-md');
renderCategories();
setupCarousels();
