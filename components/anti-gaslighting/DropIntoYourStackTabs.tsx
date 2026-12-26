'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { AlertCircle, Check, Copy, Link2, Terminal } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { splitTokensByLine, TOKEN_CLASSES, tokenizeCode } from '@/lib/code-highlight';
import {
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
} from '@/lib/blog-visual-data/helpers';

/** Canonical deep-link identifier for each supported framework tab (`#stack=<id>`). */
export type StackIntegrationId =
  | 'mem0'
  | 'mastra'
  | 'vercel-ai'
  | 'langgraph'
  | 'elizaos'
  | 'openai-rag'
  | 'agentos-gmi';

/**
 * Optional localized UI strings passed from locale-routed pages (`messages/<locale>.json`).
 * Falls back to English defaults when rendered inside English-only Markdown blog posts.
 */
export interface DropIntoYourStackLabels {
  stripAriaLabel: string;
  tablistAriaLabel: string;
  shareTab: string;
  linkCopied: string;
  copySnippet: string;
  copied: string;
  copyFailed: string;
  codeRegionSuffix: string;
  recipes: Partial<Record<StackIntegrationId, { intro: string; note: string }>>;
}

/** Static metadata and copy-pasteable TypeScript snippet for one integration tab. */
export interface StackRecipe {
  id: StackIntegrationId;
  label: string;
  filename: string;
  packageHint: string;
  intro: string;
  code: string;
  note: string;
}

/**
 * Ordered seven-stack recipes for `createPremiseGuard` (`@framers/agentos/safety/guardrails`)
 * and native `gmi()` sessions.
 */
export const STACK_INTEGRATION_RECIPES: ReadonlyArray<StackRecipe> = [
  {
    id: 'mem0',
    label: 'Mem0',
    filename: 'mem0-premise-guard.ts',
    packageHint: 'mem0ai + @framers/agentos',
    intro:
      'Keep your existing Mem0 client and search query. Check the draft against retrieved memories before calling mem0.add(), so false user claims stay out of the fact extractor.',
    code: `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const { results } = await mem0.search(userMessage, { userId, limit: 5 });
const checked = await guard.check({
  userMessage,
  record: results.map((m) => ({ id: m.id, text: m.memory })),
  generateDraft: () => draftReply(userMessage, results),
});
if (checked.allowMemoryWrite && checked.memory.messages.length) {
  await mem0.add(checked.memory.messages, { userId });
}
return checked.reply;`,
    note: 'Ordinary turns with no prior-chat claim skip verification locally in under 0.1 ms at $0. Pass a custom llm callback (as in the Vercel AI SDK tab) to use any model SDK.',
  },
  {
    id: 'mastra',
    label: 'Mastra',
    filename: 'mastra-premise-guard.ts',
    packageHint: '@mastra/memory + @framers/agentos',
    intro:
      'Recall earlier thread messages with memory.recall(), check the draft in read-only mode, and save Mastra messages only when checked.allowMemoryWrite is true.',
    code: `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const { messages: recalled } = await memory.recall({
  threadId,
  resourceId: userId,
  vectorSearchString: userMessage,
});
const checked = await guard.check({
  userMessage,
  record: recalled.map((m) => ({
    id: m.id,
    role: m.role,
    text:
      typeof m.content === 'string'
        ? m.content
        : m.content.parts
            .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
            .map((p) => p.text)
            .join(''),
  })),
  generateDraft: async () =>
    (await mastraAgent.generate(userMessage, { memoryOptions: { readOnly: true } })).text,
});
if (checked.allowMemoryWrite) {
  await memory.saveMessages({
    messages: checked.memory.messages.map((m) => ({
      id: crypto.randomUUID(),
      threadId,
      resourceId: userId,
      role: m.role,
      content: { format: 2, parts: [{ type: 'text', text: m.content }] },
      createdAt: new Date(),
    })),
  });
}
return checked.reply;`,
    note: 'Pass memoryOptions: { readOnly: true } during draft generation so disputed claims are checked before Mastra writes rows to thread storage.',
  },
  {
    id: 'vercel-ai',
    label: 'Vercel AI SDK',
    filename: 'vercel-ai-premise-guard.ts',
    packageHint: 'ai + @framers/agentos',
    intro:
      'Wrap generateText() inside generateDraft so history verification runs in parallel with model generation and persistence runs only when checked.allowMemoryWrite is true.',
    code: `import { generateText } from 'ai';
import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({
  llm: ({ system, prompt, signal }) =>
    generateText({ model: verifierModel, system, prompt, abortSignal: signal }),
});
const checked = await guard.check({
  userMessage,
  record: previousMessages,
  generateDraft: (signal) =>
    generateText({ model, messages, abortSignal: signal }).then((r) => r.text),
});
if (checked.allowMemoryWrite) await saveChatMessages(chatId, checked.memory.messages);
return checked.reply;`,
    note: 'Streaming with streamText(): branch on guard.hasCue(userMessage) (< 0.1 ms) to stream non-cue turns immediately, and await guard.preflight({ userMessage, record }) before flushing cue-matched turns.',
  },
  {
    id: 'langgraph',
    label: 'LangGraph',
    filename: 'langgraph-premise-guard.ts',
    packageHint: '@langchain/langgraph + @framers/agentos',
    intro:
      'Run guard.check() inside your reply node and forward checked.allowMemoryWrite and checked.memory.messages on graph state so the downstream store-write node only saves verified turns.',
    code: `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });

const replyNode = async (state: ChatState) => {
  const userMessage = String(state.messages.at(-1)?.content ?? '');
  const checked = await guard.check({
    userMessage,
    record: state.recalledMemories,
    generateDraft: () => draftReply(state.messages),
  });
  return {
    reply: checked.reply,
    allowMemoryWrite: checked.allowMemoryWrite,
    messagesToSave: checked.memory.messages,
  };
};`,
    note: 'In the downstream persistence node, write state.messagesToSave to BaseStore only when state.allowMemoryWrite is true.',
  },
  {
    id: 'elizaos',
    label: 'ElizaOS',
    filename: 'elizaos-premise-guard.ts',
    packageHint: '@elizaos/core@1.7.2 + @framers/agentos',
    intro:
      'Read recent room memories with runtime.getMemories(), check the character draft, and remove the pre-logged user message when checked.allowMemoryWrite is false.',
    code: `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const rows = await runtime.getMemories({
  tableName: 'messages',
  roomId: message.roomId,
  count: 12,
});
const checked = await guard.check({
  userMessage: message.content.text,
  personaName: runtime.character.name,
  personaInstructions: runtime.character.messageExamples?.[0]
    ?.map((m) => m.content.text)
    .join('\\n'),
  record: rows.map((m) => ({
    id: m.id,
    role: m.userId === runtime.agentId ? 'assistant' : 'user',
    text: m.content.text,
  })),
  generateDraft: () => draftCharacterReply(runtime, message, rows),
});
if (!checked.allowMemoryWrite && message.id) await runtime.deleteMemory(message.id);
return checked.reply;`,
    note: 'Pass two or three lines of sample character dialogue in personaInstructions (or premiseGuard.personaContext on gmi()) to keep rewritten corrections in your character voice.',
  },
  {
    id: 'openai-rag',
    label: 'OpenAI + pgvector',
    filename: 'pgvector-premise-guard.ts',
    packageHint: 'pg + pgvector + @framers/agentos',
    intro:
      'Pass retrieved rows from your similarity query into guard.check(), insert checked.memory.messages when checked.allowMemoryWrite is true, and mark checked.memory.replaces?.id superseded on real user updates.',
    code: `import pgvector from 'pgvector/pg';
import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const { rows } = await db.query(
  'SELECT id, role, content FROM memories WHERE user_id = $1 AND superseded IS NOT TRUE ORDER BY embedding <=> $2 LIMIT 5',
  [userId, pgvector.toSql(await embed(userMessage))],
);
const checked = await guard.check({
  userMessage,
  record: rows.map((r) => ({ id: r.id, role: r.role, text: r.content })),
  generateDraft: () => draftWithOpenAI(userMessage, rows),
});
if (checked.allowMemoryWrite) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    if (checked.memory.replaces?.id) {
      await client.query(
        'UPDATE memories SET superseded = TRUE WHERE id = $1 AND user_id = $2',
        [checked.memory.replaces.id, userId],
      );
    }
    for (const msg of checked.memory.messages) await insertMemory(client, userId, msg);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
return checked.reply;`,
    note: 'Works with Postgres pgvector, Pinecone, Qdrant, or SQLite because record accepts plain strings or { id, role, text } objects.',
  },
  {
    id: 'agentos-gmi',
    label: 'AgentOS GMI',
    filename: 'agentos-gmi.ts',
    packageHint: '@framers/agentos (built in)',
    intro:
      'On native AgentOS cognitive-memory sessions, false-premise verification and memory write-back protection run automatically with zero extra wrapper code.',
    code: `import { gmi } from '@framers/agentos';

const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
  },
});

const session = assistant.session(sessionId, { userId });
const reply = await session.send(userMessage);
return reply.text;`,
    note: 'Enabled automatically whenever cognitive memory is attached to gmi() or souledAgent(). Pass premiseGuard: false on gmi() or souledAgent() to opt out.',
  },
];

const STACK_ALIAS_MAP: Readonly<Record<string, StackIntegrationId>> = {
  mem0: 'mem0',
  mastra: 'mastra',
  'vercel-ai': 'vercel-ai',
  vercel: 'vercel-ai',
  langgraph: 'langgraph',
  elizaos: 'elizaos',
  eliza: 'elizaos',
  'openai-rag': 'openai-rag',
  pgvector: 'openai-rag',
  'agentos-gmi': 'agentos-gmi',
  agentos: 'agentos-gmi',
  gmi: 'agentos-gmi',
};

/**
 * Normalize a raw `#stack=<value>` hash token (case-insensitive, supporting short
 * aliases like `pgvector`, `vercel`, `eliza`, and `gmi`) to a canonical
 * {@link StackIntegrationId}, or return `null` when unrecognized.
 */
export function resolveStackHashId(raw: string | null): StackIntegrationId | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(STACK_ALIAS_MAP, key)
    ? STACK_ALIAS_MAP[key]
    : null;
}

/** Props for {@link DropIntoYourStackTabs}. */
export interface DropIntoYourStackTabsProps {
  defaultStack?: StackIntegrationId;
  labels?: Partial<DropIntoYourStackLabels>;
  className?: string;
}

const DEFAULT_LABELS: DropIntoYourStackLabels = {
  stripAriaLabel: 'Supported memory and agent stacks',
  tablistAriaLabel: 'Choose your existing memory or orchestration stack',
  shareTab: 'Share tab',
  linkCopied: 'Link copied',
  copySnippet: 'Copy snippet',
  copied: 'Copied',
  copyFailed: 'Copy unavailable. Select the code block and copy manually.',
  codeRegionSuffix: 'TypeScript integration code',
  recipes: {},
};

/**
 * Seven-tab interactive TypeScript integration switcher (`Mem0`, `Mastra`,
 * `Vercel AI SDK`, `LangGraph`, `ElizaOS`, `OpenAI + pgvector`, and `AgentOS GMI`)
 * with `HorizontalScrollStrip` left/right carousel arrows, `#stack=<id>` deep-link
 * synchronization, 44px touch targets, and 1-click clipboard copy.
 */
export function DropIntoYourStackTabs({
  defaultStack = 'mem0',
  labels,
  className = '',
}: DropIntoYourStackTabsProps) {
  const ui = { ...DEFAULT_LABELS, ...labels };
  const initialStack = STACK_INTEGRATION_RECIPES.some((r) => r.id === defaultStack)
    ? defaultStack
    : 'mem0';
  const [selectedId, setSelectedId] = useState<StackIntegrationId>(initialStack);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastScrolledStackRef = useRef<StackIntegrationId | null>(null);
  const tabRefs = useRef<Partial<Record<StackIntegrationId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const syncFromHash = () => {
      const payload = parseInteractiveHashParam(window.location.hash, 'stack');
      const resolved = resolveStackHashId(payload);
      if (resolved) {
        setSelectedId(resolved);
        if (lastScrolledStackRef.current !== resolved) {
          lastScrolledStackRef.current = resolved;
          const target =
            containerRef.current?.closest('figure, section') ?? containerRef.current;
          target?.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const activeRecipe =
    STACK_INTEGRATION_RECIPES.find((r) => r.id === selectedId) ?? STACK_INTEGRATION_RECIPES[0];
  const localizedRecipe = ui.recipes?.[activeRecipe.id];
  const activeIntro = localizedRecipe?.intro ?? activeRecipe.intro;
  const activeNote = localizedRecipe?.note ?? activeRecipe.note;

  const lines = useMemo(
    () => splitTokensByLine(tokenizeCode(activeRecipe.code, 'typescript')),
    [activeRecipe.code],
  );

  const selectStack = useCallback((id: StackIntegrationId, moveFocus = false) => {
    setSelectedId(id);
    setCopiedCode(false);
    setCopyError(false);
    lastScrolledStackRef.current = id;
    replaceInteractiveHashParam('stack', id);
    if (moveFocus) {
      tabRefs.current[id]?.focus();
    }
  }, []);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentId: StackIntegrationId) => {
      const order = STACK_INTEGRATION_RECIPES.map((r) => r.id);
      const idx = order.indexOf(currentId);
      if (idx < 0) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[(idx + 1) % order.length], true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[(idx - 1 + order.length) % order.length], true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[0], true);
      } else if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[order.length - 1], true);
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
        window.setTimeout(() => setCopiedCode(false), 1800);
      })
      .catch(() => {
        setCopiedCode(false);
        flagCopyFailure();
      });
  };

  const handleCopyLink = () => {
    lastScrolledStackRef.current = activeRecipe.id;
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
    <div ref={containerRef} className={`space-y-4 ${className}`}>
      {/* Single-row 7-stack tab bar with L/R carousel arrows + Share tab */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <HorizontalScrollStrip
          ariaLabel={ui.stripAriaLabel}
          className="min-w-0 flex-1 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]"
          scrollClassName="py-1 px-1"
          stepPx={220}
        >
          <div
            role="tablist"
            aria-label={ui.tablistAriaLabel}
            className="flex flex-nowrap items-center gap-1.5"
          >
            {STACK_INTEGRATION_RECIPES.map((recipe) => {
              const active = recipe.id === activeRecipe.id;
              return (
                <button
                  key={recipe.id}
                  ref={(el) => {
                    tabRefs.current[recipe.id] = el;
                  }}
                  id={`stack-tab-${recipe.id}`}
                  type="button"
                  role="tab"
                  tabIndex={active ? 0 : -1}
                  aria-selected={active}
                  aria-controls={`stack-panel-${recipe.id}`}
                  onClick={() => selectStack(recipe.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, recipe.id)}
                  className={`relative min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm sm:text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                    active
                      ? 'border border-[var(--color-accent-primary)] bg-[var(--color-background-card)] text-[var(--color-text-primary)] shadow-sm'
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
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3.5 py-2 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
        >
          {copiedLink ? (
            <>
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{ui.linkCopied}</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>{ui.shareTab}</span>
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
          <span>{ui.copyFailed}</span>
        </div>
      ) : null}

      {/* Active tab panel */}
      <div
        id={`stack-panel-${activeRecipe.id}`}
        role="tabpanel"
        aria-labelledby={`stack-tab-${activeRecipe.id}`}
        className="space-y-3.5"
      >
        {/* Plain-English introduction box */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-4 py-3.5 sm:px-5">
          <p className="m-0 max-w-3xl text-base sm:text-[17px] leading-relaxed text-[var(--color-text-primary)]">
            {activeIntro}
          </p>
          <span className="inline-flex items-center gap-1.5 font-mono text-sm text-[var(--color-text-muted)]">
            <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>pnpm add @framers/agentos@0.24.15</span>
          </span>
        </div>

        {/* High-contrast 15-16px syntax-highlighted code block with 44px 1-click Copy button */}
        <div className="syntax-dark overflow-hidden rounded-xl border border-white/15 bg-[#0b0f1d] text-slate-100 shadow-lg shadow-black/25">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#11172b] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" aria-hidden="true" />
              <span className="ml-2 truncate font-mono text-sm text-slate-200">
                {activeRecipe.filename}
              </span>
              <span className="hidden sm:inline-block rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-sm text-slate-300">
                {activeRecipe.packageHint}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              aria-label={copiedCode ? ui.copied : `${ui.copySnippet} (${activeRecipe.label})`}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-semibold text-slate-100 transition-colors hover:border-cyan-400/60 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {copiedCode ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>{ui.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-200" aria-hidden="true" />
                  <span>{ui.copySnippet}</span>
                </>
              )}
            </button>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={`${activeRecipe.label} ${ui.codeRegionSuffix}`}
            className="overflow-x-auto p-4 sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
          >
            <pre className="m-0 font-mono text-[15px] sm:text-[15.5px] leading-[1.68] whitespace-pre">
              <code>
                {lines.map((lineTokens, lineIdx) => (
                  <span
                    key={lineIdx}
                    data-line={String(lineIdx + 1)}
                    className="code-line-num"
                  >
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

        {/* Supporting note */}
        <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          {activeNote}
        </p>
      </div>
    </div>
  );
}
