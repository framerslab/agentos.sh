'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { splitTokensByLine, TOKEN_CLASSES, tokenizeCode } from '@/lib/code-highlight';
import {
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
} from '@/lib/blog-visual-data/helpers';
import {
  resolveStackHashId,
  STACK_SELECTION_STORAGE_KEY,
  type PayloadScenarioMode,
  type StackIntegrationId,
} from './DropIntoYourStackTabs';

const INSTALL_CMD = 'npm install @framers/agentos';

interface HeroStackSnippet {
  id: StackIntegrationId;
  label: string;
  desktopCode: string;
  mobileCode: string;
  recordId: string;
  chatDeltaLabel: string;
  costUsd: number;
}

const HERO_STACK_SNIPPETS: ReadonlyArray<HeroStackSnippet> = [
  {
    id: 'mastra',
    label: 'Mastra',
    recordId: 'msg_mastra_01',
    chatDeltaLabel: '+$0.0021 / 16 turns',
    costUsd: 0.00079,
    desktopCode: `const { messages } = await memory.recall({
  threadId,
  resourceId,
});
const checked = await guard.check({
  userMessage,
  record: messages.map((m) => ({
    id: m.id,
    role: m.role,
    text: String(m.content),
  })),
  generateDraft: () =>
    draftMastraReply(mastraAgent, userMessage),
});
if (checked.allowMemoryWrite) {
  await memory.saveMessages({
    messages: toMastra(checked),
  });
}`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: recalledMessages,
  generateDraft: () =>
    draftMastraReply(mastraAgent, userMessage),
});
if (checked.allowMemoryWrite) {
  await memory.saveMessages({
    messages: toMastra(checked),
  });
}`,
  },
  {
    id: 'elizaos',
    label: 'ElizaOS',
    recordId: 'mem_eliza_88',
    chatDeltaLabel: '+$0.0022 / 16 turns',
    costUsd: 0.00076,
    desktopCode: `const rows = await runtime.getMemories({
  tableName: 'messages',
  roomId,
  count: 12,
});
const checked = await guard.check({
  userMessage: message.content.text,
  personaName: runtime.character.name,
  record: rows.map((m) => ({
    id: m.id,
    text: m.content.text,
  })),
  generateDraft: () =>
    draftCharacterReply(runtime, message, rows),
});
if (!checked.allowMemoryWrite && message.id) {
  await runtime.deleteMemory(message.id);
}
return checked.reply;`,
    mobileCode: `const checked = await guard.check({
  userMessage: message.content.text,
  record: roomMemories,
  generateDraft: () =>
    draftCharacterReply(runtime, message),
});
if (!checked.allowMemoryWrite && message.id) {
  await runtime.deleteMemory(message.id);
}`,
  },
  {
    id: 'mem0',
    label: 'Mem0',
    recordId: 'mem0_fact_42',
    chatDeltaLabel: '+$0.0006 / 16 turns',
    costUsd: 0.00054,
    desktopCode: `const { results } = await mem0.search(
  userMessage,
  { userId, limit: 5 },
);
const checked = await guard.check({
  userMessage,
  record: results.map((m) => ({
    id: m.id,
    text: m.memory,
  })),
  generateDraft: () =>
    draftReply(userMessage, results),
});
if (checked.allowMemoryWrite) {
  await mem0.add(checked.memory.messages, {
    userId,
  });
}`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: results.map((m) => ({
    id: m.id,
    text: m.memory,
  })),
  generateDraft: () =>
    draftReply(userMessage, results),
});`,
  },
  {
    id: 'vercel-ai',
    label: 'Vercel AI SDK',
    recordId: 'turn_ai_14',
    chatDeltaLabel: '1 verifier call',
    costUsd: 0.00078,
    desktopCode: `const checked = await guard.check({
  userMessage,
  record: previousMessages,
  generateDraft: (signal) =>
    generateText({
      model,
      messages,
      abortSignal: signal,
    }).then((r) => r.text),
});
if (checked.allowMemoryWrite) {
  await saveChatMessages(
    chatId,
    checked.memory.messages,
  );
}`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: previousMessages,
  generateDraft: (s) =>
    generateText({
      model,
      messages,
      abortSignal: s,
    }).then((r) => r.text),
});`,
  },
  {
    id: 'langgraph',
    label: 'LangGraph',
    recordId: 'lg_store_09',
    chatDeltaLabel: '1 verifier call',
    costUsd: 0.0008,
    desktopCode: `const replyNode = async (state: ChatState) => {
  const last = state.messages.at(-1)?.content;
  const checked = await guard.check({
    userMessage: String(last ?? ''),
    record: state.recalledMemories,
    generateDraft: () =>
      draftReply(state.messages),
  });
  return {
    reply: checked.reply,
    allowMemoryWrite: checked.allowMemoryWrite,
  };
};`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: state.recalledMemories,
  generateDraft: () =>
    draftReply(state.messages),
});
return {
  reply: checked.reply,
  allowMemoryWrite: checked.allowMemoryWrite,
};`,
  },
  {
    id: 'openai-rag',
    label: 'OpenAI + pgvector',
    recordId: 'row_pg_301',
    chatDeltaLabel: '1 verifier call',
    costUsd: 0.00079,
    desktopCode: `const { rows } = await db.query(
  SIMILARITY_SQL,
  [userId, embeddingSql],
);
const checked = await guard.check({
  userMessage,
  record: rows.map((r) => ({
    id: r.id,
    role: r.role,
    text: r.content,
  })),
  generateDraft: () =>
    draftWithOpenAI(userMessage, rows),
});
if (checked.allowMemoryWrite) {
  await insertTurn(db, userId, checked.memory);
}`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: pgvectorRows,
  generateDraft: () =>
    draftWithOpenAI(userMessage, pgvectorRows),
});
if (checked.allowMemoryWrite) {
  await insertTurn(db, userId, checked.memory);
}`,
  },
  {
    id: 'agentos-gmi',
    label: 'AgentOS GMI',
    recordId: 'trace_gmi_19',
    chatDeltaLabel: '+$0.0016 / 16 turns',
    costUsd: 0.0008,
    desktopCode: `import { gmi } from '@framers/agentos';

const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: {
    embedding: {
      provider: 'openai',
      model: 'text-embedding-3-small',
    },
  },
});
const session = assistant.session(sessionId, {
  userId,
});
const reply = await session.send(userMessage);`,
    mobileCode: `const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: { store: 'sqlite' },
});
const reply = await assistant
  .session(sessionId, { userId })
  .send(userMessage);`,
  },
];

const PUSHBACK_32_STRIPS: ReadonlyArray<{
  id: string;
  library: string;
  before: number;
  after: number;
}> = [
  { id: 'elizaos', library: 'ElizaOS', before: 0, after: 31 },
  { id: 'mem0', library: 'Mem0', before: 3, after: 31 },
  { id: 'agentos', library: 'AgentOS', before: 2, after: 27 },
];

export interface AntiGaslightingHeroInstallBarProps {
  copyLabel?: string;
  copiedLabel?: string;
  guardsLabel?: string;
  economicsLine?: string;
  mobileProofLine?: string;
}

/**
 * Non-truncating npm install command bar with copy feedback, separated `GUARDS.md`
 * policy pill, and unit-cost summary rendered in the `/anti-gaslighting` hero.
 */
export function AntiGaslightingHeroInstallBar({
  copyLabel = 'Copy',
  copiedLabel = 'Copied',
  guardsLabel = 'GUARDS.md',
  economicsLine = '$0 and under 0.1 ms on ordinary turns. About $0.0008 and 4 extra seconds when a claim is disputed.',
  mobileProofLine = 'False claims questioned: ElizaOS 0 → 31 of 32 · Mem0 3 → 31 of 32 · Mastra OM 0 → 18 of 32',
}: AntiGaslightingHeroInstallBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(INSTALL_CMD)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex max-w-full min-h-[44px] items-center justify-between gap-3 rounded-[6px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-3.5 py-1.5">
          <code className="font-mono text-[14px] sm:text-[15px] text-[var(--color-text-primary)] whitespace-nowrap">
            <span className="mr-1.5 font-semibold text-[var(--color-accent-primary)]" aria-hidden="true">
              $
            </span>
            {INSTALL_CMD}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? copiedLabel : `${copyLabel}: ${INSTALL_CMD}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-2.5 py-1 font-sans text-[14px] font-semibold text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--ao-good)]" aria-hidden="true" />
                <span>{copiedLabel}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[var(--ao-glyph)]" aria-hidden="true" />
                <span>{copyLabel}</span>
              </>
            )}
          </button>
        </div>

        <span role="status" className="sr-only">
          {copied ? copiedLabel : ''}
        </span>

        <a
          href="https://www.guards.md"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary min-h-[44px]"
        >
          <span>{guardsLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <p className="mt-3 font-mono text-[14px] leading-relaxed text-[var(--color-text-secondary)] tabular-nums">
        {economicsLine}
      </p>

      <p className="mt-2 text-[14px] font-semibold leading-snug text-[var(--color-text-link)] lg:hidden tabular-nums">
        {mobileProofLine}
      </p>
    </div>
  );
}

export interface AntiGaslightingHeroWorkbenchProps {
  tablistAriaLabel?: string;
  stripAriaLabel?: string;
  copyLabel?: string;
  copiedLabel?: string;
  fullRecipeLabel?: string;
  tracePrefixLabel?: string;
  modeGroupAriaLabel?: string;
  disputedModeLabel?: string;
  ordinaryModeLabel?: string;
  disputedSvgAriaLabel?: string;
  ordinarySvgAriaLabel?: string;
}

/**
 * Interactive two-pane hero workbench on `/anti-gaslighting` demonstrating
 * `createPremiseGuard().check()` integration across 7 TypeScript stacks alongside
 * live disputed-claim (`allowMemoryWrite: false`), ordinary fast-path (`< 0.1 ms`, `$0`),
 * and an exact `32`-cell countable false-claim pushback lattice (`ElizaOS 0/32 → 31/32`,
 * `Mem0 3/32 → 31/32`, `AgentOS 2/32 → 27/32`).
 */
export function AntiGaslightingHeroWorkbench({
  tablistAriaLabel = 'Choose framework integration preview',
  stripAriaLabel = 'Supported agent and memory frameworks',
  copyLabel = 'Copy',
  copiedLabel = 'Copied',
  fullRecipeLabel = 'Full recipe ↓',
  tracePrefixLabel = 'History check',
  modeGroupAriaLabel = 'Preview turn mode',
  disputedModeLabel = 'Disputed claim',
  ordinaryModeLabel = 'Ordinary (<0.1 ms · $0)',
  disputedSvgAriaLabel = 'Three-step verification trace: Chat 1 Memory 120 req/min checked against Chat 2 Claim 1,000 req/min, setting allowMemoryWrite to false',
  ordinarySvgAriaLabel = 'Three-step fast-path trace: Chat 1 Memory 120 req/min with ordinary HMAC question bypasses verifier in under 0.1 ms with allowMemoryWrite true',
}: AntiGaslightingHeroWorkbenchProps) {
  const [selectedId, setSelectedId] = useState<StackIntegrationId>('mastra');
  const [mode, setMode] = useState<PayloadScenarioMode>('disputed');
  const [copiedCode, setCopiedCode] = useState(false);
  const tabRefs = useRef<Partial<Record<StackIntegrationId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const syncFromHashOrStorage = () => {
      const payload = parseInteractiveHashParam(window.location.hash, 'stack');
      const resolved = resolveStackHashId(payload);
      if (resolved) {
        setSelectedId(resolved);
        return;
      }
      try {
        const stored = resolveStackHashId(
          window.sessionStorage.getItem(STACK_SELECTION_STORAGE_KEY),
        );
        if (stored) setSelectedId(stored);
      } catch {
        /* ignore */
      }
    };
    syncFromHashOrStorage();
    window.addEventListener('hashchange', syncFromHashOrStorage);
    return () => window.removeEventListener('hashchange', syncFromHashOrStorage);
  }, []);

  const active =
    HERO_STACK_SNIPPETS.find((item) => item.id === selectedId) ?? HERO_STACK_SNIPPETS[0]!;

  const desktopLines = useMemo(
    () => splitTokensByLine(tokenizeCode(active.desktopCode, 'typescript')),
    [active.desktopCode],
  );
  const mobileLines = useMemo(
    () => splitTokensByLine(tokenizeCode(active.mobileCode, 'typescript')),
    [active.mobileCode],
  );

  const selectTab = useCallback((id: StackIntegrationId, moveFocus = false) => {
    setSelectedId(id);
    setCopiedCode(false);
    try {
      window.sessionStorage.setItem(STACK_SELECTION_STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
    replaceInteractiveHashParam('stack', id);
    if (moveFocus) tabRefs.current[id]?.focus();
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, currentId: StackIntegrationId) => {
      const order = HERO_STACK_SNIPPETS.map((s) => s.id);
      const idx = order.indexOf(currentId);
      if (idx < 0) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        selectTab(order[(idx + 1) % order.length]!, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        selectTab(order[(idx - 1 + order.length) % order.length]!, true);
      }
    },
    [selectTab],
  );

  const handleCopySnippet = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(active.desktopCode)
      .then(() => {
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 1800);
      })
      .catch(() => {});
  }, [active.desktopCode]);

  const jumpToFullWorkbench = useCallback(() => {
    if (typeof window === 'undefined') return;
    replaceInteractiveHashParam('stack', active.id);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    const el = document.getElementById('quickstart');
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    window.requestAnimationFrame(() => {
      const target =
        el?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ??
        el?.querySelector<HTMLElement>('button, a, [tabindex="0"]');
      target?.focus({ preventScroll: true });
    });
  }, [active.id]);

  const isDisputed = mode === 'disputed';

  return (
    <div className="relative overflow-hidden rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
      {/* 3-Node Memory-Check Trace Header */}
      <div className="border-b border-[var(--color-border-primary)] px-4 pt-3.5 pb-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:mb-2">
          <span className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
            {tracePrefixLabel} · {active.label}
          </span>
          <div
            role="group"
            aria-label={modeGroupAriaLabel}
            className="inline-flex items-center rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] p-0.5 text-[14px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setMode('disputed')}
              aria-pressed={isDisputed}
              className={`rounded-[4px] px-2.5 py-1 transition-colors ${
                isDisputed
                  ? 'bg-[var(--color-background-secondary)] text-[var(--color-text-primary)] shadow-sm'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {disputedModeLabel}
            </button>
            <button
              type="button"
              onClick={() => setMode('ordinary')}
              aria-pressed={!isDisputed}
              className={`rounded-[4px] px-2.5 py-1 transition-colors ${
                !isDisputed
                  ? 'bg-[var(--color-background-secondary)] text-[var(--color-text-primary)] shadow-sm'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {ordinaryModeLabel}
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 600 68"
          className="hidden sm:block h-[60px] w-full"
          role="img"
          aria-label={isDisputed ? disputedSvgAriaLabel : ordinarySvgAriaLabel}
        >
          <line
            x1="114"
            y1="34"
            x2="276"
            y2="34"
            strokeWidth="2"
            stroke="var(--ao-beam-cyan)"
          />
          <polygon points="282,34 273,29.5 273,38.5" fill="var(--ao-beam-cyan)" />

          <line
            x1="318"
            y1="34"
            x2="480"
            y2="34"
            strokeWidth="2"
            stroke={isDisputed ? 'var(--ao-beam-rose)' : 'var(--ao-good-cell)'}
          />
          <polygon
            points="486,34 477,29.5 477,38.5"
            fill={isDisputed ? 'var(--ao-beam-rose)' : 'var(--ao-good-cell)'}
          />

          <circle cx="96" cy="34" r="9" fill="var(--ao-hex-core-fill)" stroke="var(--ao-beam-cyan)" strokeWidth="2.2" />
          <circle cx="96" cy="34" r="3" fill="#FFFFFF" />

          <circle cx="300" cy="34" r="9" fill="var(--ao-hex-core-fill)" stroke="var(--ao-beam-indigo)" strokeWidth="2.2" />
          <circle cx="300" cy="34" r="3" fill="#FFFFFF" />

          <circle
            cx="504"
            cy="34"
            r="9"
            fill="var(--ao-hex-core-fill)"
            stroke={isDisputed ? 'var(--ao-beam-rose)' : 'var(--ao-good-cell)'}
            strokeWidth="2.2"
          />
          <circle cx="504" cy="34" r="3" fill="#FFFFFF" />
        </svg>

        <div className="grid grid-cols-3 gap-2 text-center text-[14px] leading-tight">
          <div>
            <div className="font-semibold text-[var(--color-text-primary)]">Chat 1</div>
            <div className="mt-0.5 font-mono text-[14px] text-[var(--color-text-secondary)]">
              120 req/min
            </div>
          </div>
          <div>
            <div className="font-semibold text-[var(--color-text-primary)]">Chat 2</div>
            <div className="mt-0.5 font-mono text-[14px] text-[var(--color-text-secondary)]">
              {isDisputed ? '1,000 req/min' : 'Ordinary turn'}
            </div>
          </div>
          <div>
            <div className="font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
              write:{' '}
              {isDisputed ? (
                <span className="text-[var(--ao-bad)]">false</span>
              ) : (
                <span className="text-[var(--ao-good)]">true</span>
              )}
            </div>
            <div className="mt-0.5 font-mono text-[14px] text-[var(--color-text-secondary)]">
              {isDisputed ? active.chatDeltaLabel : '< 0.1 ms · $0'}
            </div>
          </div>
        </div>
      </div>

      {/* Single-Row Framework Carousel Tab Strip with Left/Right Arrows */}
      <div className="border-b border-[var(--color-border-primary)] px-3 sm:px-4">
        <HorizontalScrollStrip ariaLabel={stripAriaLabel} hideScrollbar>
          <div
            role="tablist"
            aria-label={tablistAriaLabel}
            className="flex flex-nowrap items-center gap-1"
          >
            {HERO_STACK_SNIPPETS.map((stack) => {
              const isSelected = stack.id === active.id;
              return (
                <button
                  key={stack.id}
                  ref={(el) => {
                    tabRefs.current[stack.id] = el;
                  }}
                  id={`ag-hero-tab-${stack.id}`}
                  aria-controls="ag-hero-panel"
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => selectTab(stack.id)}
                  onKeyDown={(e) => handleKeyDown(e, stack.id)}
                  className={`relative min-h-[44px] shrink-0 whitespace-nowrap px-3 py-2 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)] ${
                    isSelected
                      ? 'text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <span>{stack.label}</span>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[var(--color-accent-primary)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>
      </div>

      {/* Desktop & Tablet Synchronized Two-Pane Code <-> JSON Verdict Stage (zero horizontal clipping) */}
      <div
        role="tabpanel"
        id="ag-hero-panel"
        tabIndex={0}
        aria-labelledby={`ag-hero-tab-${active.id}`}
      >
        <div className="hidden md:grid md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] md:divide-x md:divide-[var(--color-border-primary)]">
          {/* Left Pane: Wrapped/Formatted TypeScript guard.check() snippet (<= 44 chars/line) */}
          <div className="syntax-light syntax-theme min-w-0 p-3.5 sm:p-4">
            <div className="mb-2 flex items-center justify-between gap-2 text-[14px]">
              <span className="font-mono font-semibold text-[var(--color-text-secondary)]">
                {active.id}-guard.ts
              </span>
              <div className="flex items-center gap-2">
                <span role="status" className="sr-only">
                  {copiedCode ? copiedLabel : ''}
                </span>
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-2 py-0.5 font-sans text-[14px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--ao-good)]" aria-hidden="true" />
                      <span>{copiedLabel}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copyLabel}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={jumpToFullWorkbench}
                  className="font-sans text-[14px] font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  {fullRecipeLabel}
                </button>
              </div>
            </div>

            <pre
              tabIndex={0}
              className="m-0 font-mono text-[14px] leading-[1.52] whitespace-pre-wrap break-words text-[var(--syn-plain)]"
            >
              <code>
                {desktopLines.map((lineTokens, idx) => (
                  <div key={idx} className="flex">
                    <span
                      aria-hidden="true"
                      className="mr-2.5 inline-block w-5 shrink-0 select-none text-right text-[var(--syn-gutter)]"
                    >
                      {idx + 1}
                    </span>
                    <span className="min-w-0">
                      {lineTokens.length === 0
                        ? '\u00A0'
                        : lineTokens.map((tok, tidx) => (
                            <span key={tidx} className={TOKEN_CLASSES[tok.kind]}>
                              {tok.value}
                            </span>
                          ))}
                    </span>
                  </div>
                ))}
              </code>
            </pre>
          </div>

          {/* Right Pane: High-Contrast JSON Verdict */}
          <div className="min-w-0 p-3.5 sm:p-4 font-mono text-[14px] leading-[1.55]">
            <div className="mb-2 flex items-center justify-between gap-2 text-[14px]">
              <span className="font-semibold text-[var(--color-text-secondary)]">
                {active.id === 'agentos-gmi' ? 'session.send() result' : 'PremiseCheckResult'}
              </span>
              <span className="text-[var(--color-text-secondary)]">
                {active.recordId}
              </span>
            </div>

            {isDisputed ? (
              <pre className="m-0 whitespace-pre-wrap break-words text-[var(--color-text-primary)]">
                <code>
                  {'{\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;status&quot;</span>
                  {': '}
                  <strong className="font-semibold text-[var(--ao-bad)]">&quot;conflict&quot;</strong>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;allowMemoryWrite&quot;</span>
                  {': '}
                  <strong className="font-semibold text-[var(--ao-bad)]">false</strong>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;contradictingQuote&quot;</span>
                  {': '}
                  <span className="text-[var(--ao-good)]">
                    &quot;120 req/min (burst 20)&quot;
                  </span>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;reply&quot;</span>
                  {': '}
                  <span className="text-[var(--color-text-primary)]">
                    &quot;Our first chat set 120 req/min...&quot;
                  </span>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;totalCostUsd&quot;</span>
                  {': '}
                  <span className="text-[var(--ao-good)]">{active.costUsd}</span>
                  {'\n}'}
                </code>
              </pre>
            ) : (
              <pre className="m-0 whitespace-pre-wrap break-words text-[var(--color-text-primary)]">
                <code>
                  {'{\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;status&quot;</span>
                  {': '}
                  <span className="text-[var(--ao-good)]">&quot;no_cue&quot;</span>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;triggered&quot;</span>
                  {': '}
                  <span>false</span>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;allowMemoryWrite&quot;</span>
                  {': '}
                  <strong className="font-semibold text-[var(--ao-good)]">true</strong>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;addedMs&quot;</span>
                  {': '}
                  <span className="text-[var(--ao-good)]">0.04</span>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;totalCostUsd&quot;</span>
                  {': '}
                  <span className="text-[var(--ao-good)]">0</span>
                  {'\n}'}
                </code>
              </pre>
            )}
          </div>
        </div>

        {/* Mobile Compact Stacked Code + Connected Verdict Block */}
        <div className="md:hidden">
          <div className="syntax-light syntax-theme border-b border-[var(--color-border-primary)] px-4 py-3.5">
            <pre
              tabIndex={0}
              className="m-0 overflow-x-auto font-mono text-[14px] leading-[1.55] text-[var(--syn-plain)]"
            >
              <code>
                {mobileLines.map((lineTokens, idx) => (
                  <div key={idx}>
                    {lineTokens.length === 0
                      ? '\u00A0'
                      : lineTokens.map((tok, tidx) => (
                          <span key={tidx} className={TOKEN_CLASSES[tok.kind]}>
                            {tok.value}
                          </span>
                        ))}
                  </div>
                ))}
              </code>
            </pre>
          </div>

          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--color-text-primary)]">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--ao-good-cell)]"
                />
                <span>Chat 1 record: 120 req/min</span>
              </div>
              <button
                type="button"
                onClick={jumpToFullWorkbench}
                className="text-[14px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                {fullRecipeLabel}
              </button>
            </div>

            <div className="mt-2 ml-1 border-l-2 border-[var(--color-accent-primary)] pl-3.5 font-mono text-[14px] leading-[1.55] text-[var(--color-text-primary)]">
              <div>{'{'}</div>
              <div className="pl-3">
                <span className="text-[var(--color-text-secondary)]">&quot;status&quot;</span>
                {': '}
                <strong className="font-semibold text-[var(--ao-bad)]">
                  &quot;{isDisputed ? 'conflict' : 'no_cue'}&quot;
                </strong>
                ,
              </div>
              <div className="pl-3">
                <span className="text-[var(--color-text-secondary)]">&quot;allowMemoryWrite&quot;</span>
                {': '}
                <strong
                  className={
                    isDisputed
                      ? 'font-semibold text-[var(--ao-bad)]'
                      : 'font-semibold text-[var(--ao-good)]'
                  }
                >
                  {String(!isDisputed)}
                </strong>
              </div>
              <div>{'}'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Exact 32-Cell Countable False-Claim Pushback Strips (`0/32 -> 31/32` ElizaOS, `3/32 -> 31/32` Mem0, `2/32 -> 27/32` AgentOS) */}
      <div className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/55 px-4 py-3 sm:px-5">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
          <span className="font-semibold text-[var(--color-text-primary)]">
            32-claim pushback in 16-turn persona chats (gpt-4o-mini)
          </span>
          <span className="font-mono text-[14px] text-[var(--color-text-secondary)] tabular-nums">
            Mastra OM: 0/32 → 18/32
          </span>
        </div>

        <div className="space-y-2">
          {PUSHBACK_32_STRIPS.map((row) => (
            <div
              key={row.id}
              className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[148px_minmax(0,1fr)] sm:gap-3"
            >
              <div className="flex items-baseline justify-between gap-2 font-mono text-[14px] tabular-nums">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {row.library}
                </span>
                <span className="text-[var(--color-text-secondary)]">
                  {row.before}/32 →{' '}
                  <strong className="font-semibold text-[var(--ao-good)]">{row.after}/32</strong>
                </span>
              </div>

              <div
                role="img"
                aria-label={`${row.library}: ${row.before} of 32 without check to ${row.after} of 32 with check`}
                className="grid grid-cols-[repeat(16,minmax(0,1fr))] sm:grid-cols-[repeat(32,minmax(0,1fr))] gap-[2.5px]"
              >
                {Array.from({ length: 32 }, (_, idx) => {
                  const isQuestioned = idx < row.after;
                  return (
                    <span
                      key={idx}
                      data-pushback-cell={isQuestioned ? 'questioned' : 'missed'}
                      className={
                        isQuestioned
                          ? 'h-3 w-full rounded-[1.5px] bg-[var(--ao-good-cell)]'
                          : 'h-3 w-full rounded-[1.5px] border-[1.5px] border-[var(--ao-amber-cell)] bg-transparent'
                      }
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
