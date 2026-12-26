'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { AlertCircle, Check, Copy, ExternalLink, Link2, Terminal } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { splitTokensByLine, TOKEN_CLASSES, tokenizeCode } from '@/lib/code-highlight';
import {
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
} from '@/lib/blog-visual-data/helpers';
import { trackGuardsEvent } from '@/lib/guards/analytics';

export type GuardsStackId =
  | 'guards-md'
  | 'openai'
  | 'anthropic'
  | 'vercel-ai'
  | 'mcp'
  | 'mem0'
  | 'mastra'
  | 'langgraph'
  | 'elizaos'
  | 'agentos-gmi';

interface GuardsRecipe {
  id: GuardsStackId;
  label: string;
  filename: string;
  packageHint: string;
  language: 'yaml' | 'typescript';
  intro: string;
  code: string;
  note: string;
  rawHref?: string;
}

const GUARDS_RECIPES: readonly GuardsRecipe[] = [
  {
    id: 'guards-md',
    label: 'GUARDS.md',
    filename: 'GUARDS.md',
    packageHint: 'guards_spec: "1.0" · Apache-2.0',
    language: 'yaml',
    intro:
      'Commit one policy file at the root of your repository beside AGENTS.md and llms.txt. Subdirectory overrides tighten monotonically by default so nested services can add rules without weakening root boundaries.',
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
    rawHref: '/GUARDS.md',
  },
  {
    id: 'openai',
    label: 'OpenAI SDK',
    filename: 'openai-guard-stream.ts',
    packageHint: 'openai + @framers/agentos',
    language: 'typescript',
    intro:
      'Scrub user prompts before they leave your server and wrap OpenAI streaming deltas in pipeline.guardStream(). Even 1-byte SSE chunks hold secrets across boundaries without mangling commit SHAs or UUIDs.',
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
    packageHint: '@anthropic-ai/sdk + @framers/agentos',
    language: 'typescript',
    intro:
      'Apply the same five-boundary pipeline to Claude message streams and tool results. Untrusted tool outputs are escaped for forged handles and scrubbed before returning to the model context.',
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
    packageHint: 'ai + @framers/agentos',
    language: 'typescript',
    intro:
      'Pipe streamText().textStream straight through pipeline.toTransformStream() inside a Next.js Route Handler or Cloudflare Worker. Standard Web TransformStream backpressure works out of the box.',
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
    note: 'Uses pure JavaScript SHA-256 and zero Node-only modules, so it bundles cleanly into Edge runtimes and browsers.',
  },
  {
    id: 'mcp',
    label: 'MCP Tool Server',
    filename: 'mcp-tool-boundary.ts',
    packageHint: '@modelcontextprotocol/sdk + @framers/agentos',
    language: 'typescript',
    intro:
      'Load GUARDS.md once at server startup so every MCP tool call enforces deny_paths glob blocks, blocks leaked credentials, restores session PII handles only on explicit tool argument keys, and scrubs tool outputs.',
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
    packageHint: 'mem0ai + @framers/agentos',
    language: 'typescript',
    intro:
      'Keep your Mem0 search call and run guardMemoryWrite() before mem0.add(). Secrets and raw PII are scrubbed before any verification call, and unverified false claims stay out of Mem0 fact extraction.',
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
    packageHint: '@mastra/memory + @framers/agentos',
    language: 'typescript',
    intro:
      'Recall earlier Mastra thread messages, generate drafts with readOnly: true, and persist scrubbed turns only when checked.allowMemoryWrite is true.',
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
    packageHint: '@langchain/langgraph + @framers/agentos',
    language: 'typescript',
    intro:
      'Run guardInput() and guardMemoryWrite() inside your reply node and pass allowMemoryWrite plus scrubbed messagesToPersist to the downstream persistence node.',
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
    packageHint: '@elizaos/core + @framers/agentos',
    language: 'typescript',
    intro:
      'Fetch room history via runtime.getMemories(), scrub credentials before drafting, and delete pre-logged messages when a false claim trips the memory gate.',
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
    packageHint: '@framers/agentos (native)',
    language: 'typescript',
    intro:
      'On native AgentOS cognitive-memory sessions, PremiseContradictionGuardrail runs automatically and createPiiGuard().asGuardrailService() plugs straight into IGuardrailService hooks.',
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

const STACK_ALIASES: Readonly<Record<string, GuardsStackId>> = {
  'guards-md': 'guards-md',
  guards: 'guards-md',
  policy: 'guards-md',
  openai: 'openai',
  anthropic: 'anthropic',
  claude: 'anthropic',
  'vercel-ai': 'vercel-ai',
  vercel: 'vercel-ai',
  mcp: 'mcp',
  mem0: 'mem0',
  mastra: 'mastra',
  langgraph: 'langgraph',
  elizaos: 'elizaos',
  eliza: 'elizaos',
  'agentos-gmi': 'agentos-gmi',
  agentos: 'agentos-gmi',
  gmi: 'agentos-gmi',
};

export interface GuardsStackTabsLabels {
  stripAriaLabel: string;
  tablistAriaLabel: string;
  shareTab: string;
  linkCopied: string;
  copySnippet: string;
  copied: string;
  copyFailed: string;
  openRawFile: string;
}

export interface GuardsStackTabsProps {
  defaultStack?: GuardsStackId;
  labels: GuardsStackTabsLabels;
}

export function GuardsStackTabs({
  defaultStack = 'guards-md',
  labels,
}: GuardsStackTabsProps) {
  const [selectedId, setSelectedId] = useState<GuardsStackId>(defaultStack);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const tabRefs = useRef<Partial<Record<GuardsStackId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const syncFromHash = () => {
      const raw = parseInteractiveHashParam(window.location.hash, 'stack');
      if (!raw) return;
      const key = raw.trim().toLowerCase();
      if (Object.prototype.hasOwnProperty.call(STACK_ALIASES, key)) {
        setSelectedId(STACK_ALIASES[key]!);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const activeRecipe =
    GUARDS_RECIPES.find((r) => r.id === selectedId) ?? GUARDS_RECIPES[0]!;

  const lines = useMemo(
    () => splitTokensByLine(tokenizeCode(activeRecipe.code, activeRecipe.language)),
    [activeRecipe.code, activeRecipe.language],
  );

  const selectStack = useCallback((id: GuardsStackId, moveFocus = false) => {
    setSelectedId(id);
    setCopiedCode(false);
    setCopyError(false);
    replaceInteractiveHashParam('stack', id);
    trackGuardsEvent('guards_stack_tab_selected', { stack: id });
    if (moveFocus) {
      tabRefs.current[id]?.focus();
    }
  }, []);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentId: GuardsStackId) => {
      const order = GUARDS_RECIPES.map((r) => r.id);
      const idx = order.indexOf(currentId);
      if (idx < 0) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[(idx + 1) % order.length]!, true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[(idx - 1 + order.length) % order.length]!, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[0]!, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[order.length - 1]!, true);
      }
    },
    [selectStack],
  );

  const flagCopyFailure = () => {
    setCopyError(true);
    window.setTimeout(() => setCopyError(false), 2600);
  };

  const handleCopyCode = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      flagCopyFailure();
      return;
    }
    navigator.clipboard
      .writeText(activeRecipe.code)
      .then(() => {
        setCopyError(false);
        setCopiedCode(true);
        trackGuardsEvent('guards_snippet_copied', { stack: activeRecipe.id });
        window.setTimeout(() => setCopiedCode(false), 1800);
      })
      .catch(() => {
        setCopiedCode(false);
        flagCopyFailure();
      });
  };

  const handleCopyLink = () => {
    replaceInteractiveHashParam('stack', activeRecipe.id);
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      flagCopyFailure();
      return;
    }
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        setCopyError(false);
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      })
      .catch(() => {
        setCopiedLink(false);
        flagCopyFailure();
      });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <HorizontalScrollStrip
          ariaLabel={labels.stripAriaLabel}
          className="min-w-0 flex-1 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]"
          scrollClassName="py-1 px-1 pr-12 sm:pr-10"
          stepPx={240}
        >
          <div
            role="tablist"
            aria-label={labels.tablistAriaLabel}
            className="flex flex-nowrap items-center gap-1.5"
          >
            {GUARDS_RECIPES.map((recipe) => {
              const active = recipe.id === activeRecipe.id;
              return (
                <button
                  key={recipe.id}
                  ref={(el) => {
                    tabRefs.current[recipe.id] = el;
                  }}
                  id={`guards-stack-tab-${recipe.id}`}
                  type="button"
                  role="tab"
                  tabIndex={active ? 0 : -1}
                  aria-selected={active}
                  aria-controls={`guards-stack-panel-${recipe.id}`}
                  onClick={() => selectStack(recipe.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, recipe.id)}
                  className={`relative min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-[14px] sm:text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                    active
                      ? 'border border-emerald-500/70 bg-[var(--color-background-card)] text-[var(--color-text-primary)] shadow-sm'
                      : 'border border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {recipe.label}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3.5 py-2 text-[14px] font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)]"
        >
          {copiedLink ? (
            <>
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{labels.linkCopied}</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>{labels.shareTab}</span>
            </>
          )}
        </button>
      </div>

      {copyError ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-amber-500/45 bg-amber-500/10 px-3.5 py-2 text-sm text-[var(--color-text-primary)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>{labels.copyFailed}</span>
        </div>
      ) : null}

      <div
        id={`guards-stack-panel-${activeRecipe.id}`}
        role="tabpanel"
        aria-labelledby={`guards-stack-tab-${activeRecipe.id}`}
        className="space-y-3.5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-4 py-3.5 sm:px-5">
          <p className="m-0 max-w-3xl text-[16px] sm:text-[17px] leading-relaxed text-[var(--color-text-primary)]">
            {activeRecipe.intro}
          </p>
          <span className="inline-flex items-center gap-1.5 font-mono text-[14px] text-[var(--color-text-secondary)]">
            <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>pnpm add @framers/agentos</span>
          </span>
        </div>

        <div className="syntax-dark overflow-hidden rounded-xl border border-white/15 bg-[#0b0f1d] text-slate-100 shadow-lg shadow-black/25">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#11172b] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" aria-hidden="true" />
              <span className="ml-2 truncate font-mono text-[14px] text-slate-200">
                {activeRecipe.filename}
              </span>
              <span className="hidden sm:inline-block rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[14px] text-slate-300">
                {activeRecipe.packageHint}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeRecipe.rawHref ? (
                <a
                  href={activeRecipe.rawHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2 text-[14px] font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/20"
                >
                  <span>{labels.openRawFile}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}

              <button
                type="button"
                onClick={handleCopyCode}
                aria-label={copiedCode ? labels.copied : `${labels.copySnippet} (${activeRecipe.label})`}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-[14px] font-semibold text-slate-100 transition-colors hover:border-cyan-400/60 hover:bg-white/10 hover:text-white"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>{labels.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-200" aria-hidden="true" />
                    <span>{labels.copySnippet}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={`${activeRecipe.label} integration snippet`}
            className="overflow-x-auto p-4 sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
          >
            <pre className="m-0 font-mono text-[15px] leading-[1.68] whitespace-pre">
              <code>
                {lines.map((lineTokens, lineIdx) => (
                  <span key={lineIdx} data-line={String(lineIdx + 1)} className="code-line-num">
                    {lineTokens.map((tok, tokIdx) => (
                      <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                        {tok.value}
                      </span>
                    ))}
                    {lineIdx < lines.length - 1 ? '\n' : null}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        </div>

        <p className="m-0 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          {activeRecipe.note}
        </p>
      </div>
    </div>
  );
}
