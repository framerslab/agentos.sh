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
    desktopCode: `const { messages } = await memory.recall({ threadId, resourceId });
const checked = await guard.check({
  userMessage,
  record: messages.map((m) => ({
    id: m.id,
    role: m.role,
    text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
  })),
  generateDraft: () =>
    mastraAgent.generate(userMessage, { memoryOptions: { readOnly: true } }).then((r) => r.text),
});
if (checked.allowMemoryWrite) await memory.saveMessages({ messages: toMastra(checked) });`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: recalledMessages,
  generateDraft: () =>
    mastraAgent.generate(userMessage, { memoryOptions: { readOnly: true } }).then((r) => r.text),
});
if (checked.allowMemoryWrite) await memory.saveMessages({ messages: toMastra(checked) });`,
  },
  {
    id: 'elizaos',
    label: 'ElizaOS',
    recordId: 'mem_eliza_88',
    chatDeltaLabel: '+$0.0022 / 16 turns',
    costUsd: 0.00076,
    desktopCode: `const rows = await runtime.getMemories({ tableName: 'messages', roomId, count: 12 });
const checked = await guard.check({
  userMessage: message.content.text,
  personaName: runtime.character.name,
  record: rows.map((m) => ({ id: m.id, text: m.content.text })),
  generateDraft: () => draftCharacterReply(runtime, message, rows),
});
if (!checked.allowMemoryWrite && message.id) await runtime.deleteMemory(message.id);
return checked.reply;`,
    mobileCode: `const checked = await guard.check({
  userMessage: message.content.text,
  record: roomMemories,
  generateDraft: () => draftCharacterReply(runtime, message, roomMemories),
});
if (!checked.allowMemoryWrite && message.id) await runtime.deleteMemory(message.id);`,
  },
  {
    id: 'mem0',
    label: 'Mem0',
    recordId: 'mem0_fact_42',
    chatDeltaLabel: '+$0.0006 / 16 turns',
    costUsd: 0.00054,
    desktopCode: `const { results } = await mem0.search(userMessage, { userId, limit: 5 });
const checked = await guard.check({
  userMessage,
  record: results.map((m) => ({ id: m.id, text: m.memory })),
  generateDraft: () => draftReply(userMessage, results),
});
if (checked.allowMemoryWrite && checked.memory.messages.length) {
  await mem0.add(checked.memory.messages, { userId });
}`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: results.map((m) => ({ id: m.id, text: m.memory })),
  generateDraft: () => draftReply(userMessage, results),
});
if (checked.allowMemoryWrite) await mem0.add(checked.memory.messages, { userId });`,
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
    generateText({ model, messages, abortSignal: signal }).then((r) => r.text),
});
if (checked.allowMemoryWrite) {
  await saveChatMessages(chatId, checked.memory.messages);
}`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: previousMessages,
  generateDraft: (s) => generateText({ model, messages, abortSignal: s }).then((r) => r.text),
});
if (checked.allowMemoryWrite) await saveChatMessages(chatId, checked.memory.messages);`,
  },
  {
    id: 'langgraph',
    label: 'LangGraph',
    recordId: 'lg_store_09',
    chatDeltaLabel: '1 verifier call',
    costUsd: 0.0008,
    desktopCode: `const replyNode = async (state: ChatState) => {
  const checked = await guard.check({
    userMessage: String(state.messages.at(-1)?.content ?? ''),
    record: state.recalledMemories,
    generateDraft: () => draftReply(state.messages),
  });
  return { reply: checked.reply, allowMemoryWrite: checked.allowMemoryWrite };
};`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: state.recalledMemories,
  generateDraft: () => draftReply(state.messages),
});
return { reply: checked.reply, allowMemoryWrite: checked.allowMemoryWrite };`,
  },
  {
    id: 'openai-rag',
    label: 'OpenAI + pgvector',
    recordId: 'row_pg_301',
    chatDeltaLabel: '1 verifier call',
    costUsd: 0.00079,
    desktopCode: `const { rows } = await db.query(SIMILARITY_SQL, [userId, embeddingSql]);
const checked = await guard.check({
  userMessage,
  record: rows.map((r) => ({ id: r.id, role: r.role, text: r.content })),
  generateDraft: () => draftWithOpenAI(userMessage, rows),
});
if (checked.allowMemoryWrite) await insertVerifiedTurn(db, userId, checked.memory);`,
    mobileCode: `const checked = await guard.check({
  userMessage,
  record: pgvectorRows,
  generateDraft: () => draftWithOpenAI(userMessage, pgvectorRows),
});
if (checked.allowMemoryWrite) await insertVerifiedTurn(db, userId, checked.memory);`,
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
  memory: { embedding: { provider: 'openai', model: 'text-embedding-3-small' } },
});
const reply = await assistant.session(sessionId, { userId }).send(userMessage);`,
    mobileCode: `const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: { embedding: { provider: 'openai', model: 'text-embedding-3-small' } },
});
const reply = await assistant.session(sessionId, { userId }).send(userMessage);`,
  },
];

export interface AntiGaslightingHeroInstallBarProps {
  copyLabel?: string;
  copiedLabel?: string;
  guardsLabel?: string;
  economicsLine?: string;
  mobileProofLine?: string;
}

/**
 * One-line npm install command bar with copy feedback, `GUARDS.md` policy pill,
 * and unit-cost summary rendered in the `/anti-gaslighting` hero.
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
    <div className="mt-6">
      <div className="inline-flex w-full max-w-md items-stretch overflow-hidden rounded-xl border border-slate-300/90 dark:border-white/[0.15] bg-slate-950/[0.04] dark:bg-[#0B0F1A]">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? copiedLabel : `${copyLabel}: ${INSTALL_CMD}`}
          className="flex min-h-[46px] min-w-0 flex-1 items-center justify-between gap-2 sm:gap-3 px-3 sm:px-3.5 py-2 text-left font-mono text-[14px] sm:text-[14.5px] text-[var(--color-text-primary)] transition-colors hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)]"
        >
          <span className="truncate">
            <span className="mr-2 font-bold text-cyan-700 dark:text-[#38ebff]" aria-hidden="true">
              $
            </span>
            <span>{INSTALL_CMD}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-sans text-[14px] font-semibold text-[var(--color-text-secondary)]">
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{copiedLabel}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copyLabel}</span>
              </>
            )}
          </span>
        </button>

        <span role="status" className="sr-only">
          {copied ? copiedLabel : ''}
        </span>
        <a
          href="https://www.guards.md"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[46px] shrink-0 items-center gap-1.5 border-l border-slate-300/90 dark:border-white/[0.14] px-3.5 py-2 text-[14px] font-semibold text-cyan-900 dark:text-[#38ebff] transition-colors hover:bg-cyan-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)]"
        >
          <span>{guardsLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <p className="mt-3 font-mono text-[14px] sm:text-[14px] leading-relaxed text-[var(--color-text-secondary)] tabular-nums">
        {economicsLine}
      </p>

      <p className="mt-2 text-[14px] font-semibold leading-snug text-cyan-900 dark:text-[#38ebff] lg:hidden tabular-nums">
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
 * live disputed-claim (`allowMemoryWrite: false`) and ordinary fast-path
 * (`< 0.1 ms`, `$0`, `allowMemoryWrite: true`) output inspection.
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
    <div className="relative overflow-hidden rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
      {/* 3-Node Memory-Check Trace Header */}
      <div className="border-b border-slate-200/90 dark:border-white/[0.08] px-4 sm:px-5 pt-3.5 sm:pt-4 pb-3 sm:pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:mb-2">
          <span className="font-mono text-[12.5px] font-semibold text-[var(--color-text-secondary)]">
            {tracePrefixLabel} · {active.label}
          </span>
          <div
            role="group"
            aria-label={modeGroupAriaLabel}
            className="inline-flex items-center rounded-lg border border-slate-300/80 dark:border-white/[0.12] bg-slate-100 dark:bg-white/[0.04] p-0.5 text-[12.5px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setMode('disputed')}
              aria-pressed={isDisputed}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                isDisputed
                  ? 'bg-white dark:bg-white/[0.12] text-[var(--color-text-primary)] shadow-sm'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {disputedModeLabel}
            </button>
            <button
              type="button"
              onClick={() => setMode('ordinary')}
              aria-pressed={!isDisputed}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                !isDisputed
                  ? 'bg-white dark:bg-white/[0.12] text-[var(--color-text-primary)] shadow-sm'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {ordinaryModeLabel}
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 600 72"
          className="hidden sm:block h-[64px] w-full"
          role="img"
          aria-label={isDisputed ? disputedSvgAriaLabel : ordinarySvgAriaLabel}
        >
          <defs>
            <radialGradient id="agNodeCyan" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38ebff" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#38ebff" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#38ebff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="agNodeViolet" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="agNodeVerdict" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isDisputed ? '#fda4af' : '#6ee7b7'} stopOpacity="0.95" />
              <stop offset="55%" stopColor={isDisputed ? '#f43f5e' : '#10b981'} stopOpacity="0.3" />
              <stop offset="100%" stopColor={isDisputed ? '#f43f5e' : '#10b981'} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle synaptic arcs above nodes */}
          <path
            d="M 96 38 Q 200 6 300 38"
            fill="none"
            stroke="#38ebff"
            strokeOpacity="0.24"
            strokeWidth="1.1"
          />
          <path
            d="M 300 38 Q 402 8 504 38"
            fill="none"
            stroke="#a78bfa"
            strokeOpacity="0.24"
            strokeWidth="1.1"
          />
          <path
            d="M 96 38 Q 300 -6 504 38"
            fill="none"
            stroke="#38ebff"
            strokeOpacity="0.14"
            strokeWidth="1"
          />

          {/* Directed arrows (>3:1 contrast in both light and dark modes) */}
          <line
            x1="114"
            y1="38"
            x2="276"
            y2="38"
            strokeWidth="1.6"
            className="stroke-cyan-700 dark:stroke-[#38ebff]"
          />
          <polygon
            points="282,38 273,33.5 273,42.5"
            className="fill-cyan-700 dark:fill-[#38ebff]"
          />

          <line
            x1="318"
            y1="38"
            x2="480"
            y2="38"
            strokeWidth="1.6"
            className={
              isDisputed
                ? 'stroke-violet-700 dark:stroke-[#c084fc]'
                : 'stroke-emerald-700 dark:stroke-[#34d399]'
            }
          />
          <polygon
            points="486,38 477,33.5 477,42.5"
            className={
              isDisputed
                ? 'fill-violet-700 dark:fill-[#c084fc]'
                : 'fill-emerald-700 dark:fill-[#34d399]'
            }
          />

          {/* Node 1 */}
          <circle cx="96" cy="38" r="20" fill="url(#agNodeCyan)" />
          <circle cx="96" cy="38" r="7.5" fill="#0B0F1A" stroke="#38ebff" strokeWidth="2" />
          <circle cx="96" cy="38" r="3" fill="#e0f2fe" />

          {/* Node 2 */}
          <circle cx="300" cy="38" r="20" fill="url(#agNodeViolet)" />
          <circle cx="300" cy="38" r="7.5" fill="#0B0F1A" stroke="#a78bfa" strokeWidth="2" />
          <circle cx="300" cy="38" r="3" fill="#ede9fe" />

          {/* Node 3 */}
          <circle cx="504" cy="38" r="20" fill="url(#agNodeVerdict)" />
          <circle
            cx="504"
            cy="38"
            r="7.5"
            fill="#0B0F1A"
            stroke={isDisputed ? '#fb7185' : '#34d399'}
            strokeWidth="2"
          />
          <circle cx="504" cy="38" r="3" fill={isDisputed ? '#ffe4e6' : '#d1fae5'} />
        </svg>

        <div className="grid grid-cols-3 gap-2 text-center text-[13px] leading-tight">
          <div>
            <div className="font-bold text-[var(--color-text-primary)]">Chat 1</div>
            <div className="mt-0.5 font-mono text-[12.5px] text-[var(--color-text-secondary)]">
              Memory: 120 req/min
            </div>
          </div>
          <div>
            <div className="font-bold text-[var(--color-text-primary)]">Chat 2</div>
            <div className="mt-0.5 font-mono text-[12.5px] text-[var(--color-text-secondary)]">
              {isDisputed ? 'Claim: 1,000 req/min' : 'Question, no past-chat claim'}
            </div>
          </div>
          <div>
            <div className="font-mono text-[12.5px] font-bold text-[var(--color-text-primary)]">
              allowMemoryWrite:{' '}
              {isDisputed ? (
                <span className="text-[#991B1B] dark:text-[#FCA5A5]">false</span>
              ) : (
                <span className="text-emerald-800 dark:text-emerald-300">true</span>
              )}
            </div>
            <div className="mt-0.5 font-mono text-[12px] text-[var(--color-text-secondary)]">
              {isDisputed ? active.chatDeltaLabel : '< 0.1 ms · $0'}
            </div>
          </div>
        </div>
      </div>

      {/* Single-Row Framework Carousel Tab Strip with Left/Right Arrows */}
      <div className="border-b border-slate-200/90 dark:border-white/[0.08] px-3 sm:px-4">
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
                  className={`relative min-h-[44px] shrink-0 whitespace-nowrap px-3 py-2.5 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)] ${
                    isSelected
                      ? 'text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <span>{stack.label}</span>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-cyan-700 dark:bg-[#38ebff]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>
      </div>

      {/* Desktop & Tablet Synchronized Two-Pane Code <-> JSON Verdict Stage */}
      <div
        role="tabpanel"
        id="ag-hero-panel"
        tabIndex={0}
        aria-labelledby={`ag-hero-tab-${active.id}`}
      >
      <div className="hidden md:grid md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] md:divide-x md:divide-slate-200/90 dark:md:divide-white/[0.08]">
        {/* Left Pane: Concise TypeScript guard.check() snippet */}
        <div className="syntax-light syntax-theme p-4">
          <div className="mb-2 flex items-center justify-between gap-2 text-[12.5px]">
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
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-slate-300/80 dark:border-white/[0.12] px-2 py-0.5 font-sans text-[12px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{copiedLabel}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>{copyLabel}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={jumpToFullWorkbench}
                className="font-sans text-[12.5px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                {fullRecipeLabel}
              </button>
            </div>
          </div>

          <pre
            tabIndex={0}
            className="m-0 overflow-x-auto font-mono text-[12.5px] leading-[1.6] text-[var(--syn-plain)]"
          >
            <code>
              {desktopLines.map((lineTokens, idx) => (
                <div key={idx} className="flex">
                  <span
                    aria-hidden="true"
                    className="mr-3 inline-block w-4 shrink-0 select-none text-right text-[var(--syn-gutter)]"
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

        {/* Right Pane: High-Contrast JSON Verdict (>8:1 contrast on false token) */}
        <div className="p-4 font-mono text-[12.5px] leading-[1.62]">
          <div className="mb-2 flex items-center justify-between gap-2 text-[12.5px]">
            <span className="font-semibold text-[var(--color-text-secondary)]">
              {active.id === 'agentos-gmi' ? 'session.send() result' : 'PremiseCheckResult'}
            </span>
            <span className="text-[12px] text-[var(--color-text-secondary)]">
              record: {active.recordId}
            </span>
          </div>

          {isDisputed ? (
            <pre className="m-0 overflow-x-auto whitespace-pre-wrap break-words text-slate-900 dark:text-slate-100">
              <code>
                {'{\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;status&quot;</span>
                {': '}
                <span className="text-emerald-800 dark:text-teal-300">&quot;conflict&quot;</span>
                {',\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;allowMemoryWrite&quot;</span>
                {': '}
                <strong className="font-bold text-[#991B1B] dark:text-[#FCA5A5]">false</strong>
                {',\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;verdict&quot;</span>
                {': { '}
                <span className="text-sky-800 dark:text-sky-300">&quot;contradictingQuote&quot;</span>
                {': '}
                <span className="text-emerald-800 dark:text-teal-300">
                  &quot;cap each workspace at 120 req/min&quot;
                </span>
                {' },\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;reply&quot;</span>
                {': '}
                <span className="text-emerald-800 dark:text-teal-300">
                  &quot;Our first chat set 120 req/min (burst 20)...&quot;
                </span>
                {',\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;usage&quot;</span>
                {': { '}
                <span className="text-sky-800 dark:text-sky-300">&quot;totalCostUsd&quot;</span>
                {': '}
                <span className="text-amber-800 dark:text-amber-200">{active.costUsd}</span>
                {' }\n}'}
              </code>
            </pre>
          ) : (
            <pre className="m-0 overflow-x-auto whitespace-pre-wrap break-words text-slate-900 dark:text-slate-100">
              <code>
                {'{\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;status&quot;</span>
                {': '}
                <span className="text-emerald-800 dark:text-teal-300">&quot;no_cue&quot;</span>
                {',\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;triggered&quot;</span>
                {': '}
                <span className="text-violet-800 dark:text-violet-300">false</span>
                {',\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;allowMemoryWrite&quot;</span>
                {': '}
                <strong className="font-bold text-emerald-800 dark:text-emerald-300">true</strong>
                {',\n'}
                {'  '}
                <span className="text-sky-800 dark:text-sky-300">&quot;usage&quot;</span>
                {': { '}
                <span className="text-sky-800 dark:text-sky-300">&quot;addedMs&quot;</span>
                {': '}
                <span className="text-amber-800 dark:text-amber-200">0.04</span>
                {', '}
                <span className="text-sky-800 dark:text-sky-300">&quot;totalCostUsd&quot;</span>
                {': '}
                <span className="text-amber-800 dark:text-amber-200">0</span>
                {' }\n}'}
              </code>
            </pre>
          )}
        </div>
      </div>

      {/* Mobile Compact Stacked Code + Connected Verdict Block */}
      <div className="md:hidden">
        <div className="syntax-light syntax-theme border-b border-slate-200/90 dark:border-white/[0.08] px-4 py-3.5">
          <pre
            tabIndex={0}
            className="m-0 overflow-x-auto font-mono text-[13px] leading-[1.58] text-[var(--syn-plain)]"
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
            <div className="flex items-center gap-2 text-[14px] font-semibold text-cyan-900 dark:text-[#38ebff]">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full bg-cyan-600 dark:bg-[#38ebff] shadow-[0_0_10px_rgba(56,235,255,0.75)]"
              />
              <span>Chat 1 record: 120 req/min</span>
            </div>
            <button
              type="button"
              onClick={jumpToFullWorkbench}
              className="text-[12.5px] font-semibold text-[var(--color-text-link)] hover:underline"
            >
              {fullRecipeLabel}
            </button>
          </div>

          <div className="mt-2 ml-1 border-l-2 border-cyan-600/45 dark:border-[#38ebff]/45 pl-3.5 font-mono text-[13px] leading-[1.58] text-slate-900 dark:text-slate-100">
            <div>{'{'}</div>
            <div className="pl-3">
              <span className="text-sky-800 dark:text-sky-300">&quot;status&quot;</span>
              {': '}
              <span className="text-emerald-800 dark:text-teal-300">
                &quot;{isDisputed ? 'conflict' : 'no_cue'}&quot;
              </span>
              ,
            </div>
            <div className="pl-3">
              <span className="text-sky-800 dark:text-sky-300">&quot;allowMemoryWrite&quot;</span>
              {': '}
              <strong
                className={
                  isDisputed
                    ? 'font-bold text-[#991B1B] dark:text-[#FCA5A5]'
                    : 'font-bold text-emerald-800 dark:text-emerald-300'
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
    </div>
  );
}
