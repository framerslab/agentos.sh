'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Brain, Database, ExternalLink, FileCheck2, Layers, ShieldCheck } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

const LIVE_JSON_RECEIPTS: ReadonlyArray<{ label: string; href: string }> = [
  {
    label: 'Benchmark summary',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md',
  },
  {
    label: '500-case recall',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
  },
  {
    label: '20-case comparison',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json',
  },
  {
    label: '4-vendor pushback',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json',
  },
  {
    label: 'Guard results',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json',
  },
  {
    label: 'Persona recall',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json',
  },
  {
    label: 'Dense RAG ladder',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json',
  },
  {
    label: 'Callback selectivity',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json',
  },
  {
    label: 'Session 3 results',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json',
  },
];

/**
 * Identifier for the active benchmark suite tab on `/evals`.
 * - `'guardrail'`: Anti-gaslighting (`#guardrail`) and non-strawman cost-vs-value (`#cost-value`).
 * - `'memory'`: Long-horizon `LongMemEval-S` / `LongMemEval-M` and competitor head-to-head (`#competitors`, `#memory`).
 * - `'personas'`: 3-tier GMI persona sizing (`#sizing`), metric glossary (`#metrics`), and primary citations (`#citations`).
 * - `'all'`: Displays every suite simultaneously for full-page reading, print, and in-page search.
 */
export type EvalSuiteId = 'guardrail' | 'memory' | 'personas' | 'all';

/**
 * Maps deep-linked section anchor IDs on `/evals` to the suite tab that owns that section:
 * - `#cost-value` and `#guardrail` live in the Anti-Gaslighting & Cost suite.
 * - `#competitors` and `#memory` live in the Long-Horizon Memory suite.
 * - `#sizing`, `#metrics` (metric glossary), and `#citations` (academic & OSS references) live in the Personas, Sizing & Methodology suite.
 *
 * Stored in a `Map` rather than a plain object so arbitrary URL fragments such as `#toString`
 * or `#constructor` never match inherited `Object.prototype` properties.
 */
const HASH_TO_SUITE = new Map<string, EvalSuiteId>([
  ['guardrail', 'guardrail'],
  ['cost-value', 'guardrail'],
  ['vendor-gaslight', 'guardrail'],
  ['paired-cross-library', 'guardrail'],
  ['writeback', 'guardrail'],
  ['selectivity', 'guardrail'],
  ['memory', 'memory'],
  ['competitors', 'memory'],
  ['personas', 'personas'],
  ['sizing', 'personas'],
  ['metrics', 'personas'],
  ['citations', 'personas'],
  ['receipts', 'personas'],
]);

/** Canonical URL fragment written when a visitor switches suite tabs directly. */
const SUITE_PRIMARY_HASH: Record<Exclude<EvalSuiteId, 'all'>, string> = {
  guardrail: 'guardrail',
  memory: 'competitors',
  personas: 'sizing',
};

const SUITE_ORDER: EvalSuiteId[] = ['guardrail', 'memory', 'personas', 'all'];

/** Props for {@link EvalsSuiteTabs}. */
export interface EvalsSuiteTabsProps {
  tabGuardrailLabel: string;
  tabMemoryLabel: string;
  tabPersonasLabel: string;
  tabAllLabel: string;
  ariaLabel: string;
  guardrailPanel: ReactNode;
  memoryPanel: ReactNode;
  personasPanel: ReactNode;
}

/**
 * Accessible sticky suite switcher for `/evals`.
 *
 * Before client hydration completes (or when JavaScript is disabled), all three suite
 * panels render unhidden in SSR HTML so crawlers, non-JS readers, and initial `#hash`
 * anchor jumps can reach every table and citation. After mount, the active suite filters
 * the visible panel and synchronizes the URL hash on tab changes.
 */
export function EvalsSuiteTabs({
  tabGuardrailLabel,
  tabMemoryLabel,
  tabPersonasLabel,
  tabAllLabel,
  ariaLabel,
  guardrailPanel,
  memoryPanel,
  personasPanel,
}: EvalsSuiteTabsProps) {
  const [hydrated, setHydrated] = useState(false);
  const [activeSuite, setActiveSuite] = useState<EvalSuiteId>('guardrail');
  const tabRefs = useRef<Record<EvalSuiteId, HTMLButtonElement | null>>({
    guardrail: null,
    memory: null,
    personas: null,
    all: null,
  });

  const syncFromHash = useCallback(() => {
    if (typeof window === 'undefined') return;
    const rawHash = window.location.hash.replace(/^#/, '');
    if (!rawHash) return;
    const mapped = HASH_TO_SUITE.get(rawHash);
    if (mapped) {
      setActiveSuite(mapped);
      // Wait one frame for the newly unhidden panel to lay out before scrolling to the anchor.
      const targetId = rawHash === 'personas' ? SUITE_PRIMARY_HASH.personas : rawHash;
      window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  }, []);

  useEffect(() => {
    setHydrated(true);
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [syncFromHash]);

  const applySuiteChoice = useCallback((suite: EvalSuiteId, moveFocus: boolean) => {
    setActiveSuite(suite);
    if (typeof window !== 'undefined') {
      const nextUrl =
        suite === 'all'
          ? `${window.location.pathname}${window.location.search}`
          : `${window.location.pathname}${window.location.search}#${SUITE_PRIMARY_HASH[suite]}`;
      window.history.replaceState(null, '', nextUrl);
    }
    if (moveFocus) {
      tabRefs.current[suite]?.focus();
    }
  }, []);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, current: EvalSuiteId) => {
      const idx = SUITE_ORDER.indexOf(current);
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        applySuiteChoice(SUITE_ORDER[(idx + 1) % SUITE_ORDER.length], true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        applySuiteChoice(SUITE_ORDER[(idx - 1 + SUITE_ORDER.length) % SUITE_ORDER.length], true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        applySuiteChoice(SUITE_ORDER[0], true);
      } else if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        applySuiteChoice(SUITE_ORDER[SUITE_ORDER.length - 1], true);
      }
    },
    [applySuiteChoice],
  );

  const tabs: Array<{ id: EvalSuiteId; label: string; icon: typeof ShieldCheck }> = [
    { id: 'guardrail', label: tabGuardrailLabel, icon: ShieldCheck },
    { id: 'memory', label: tabMemoryLabel, icon: Database },
    { id: 'personas', label: tabPersonasLabel, icon: Brain },
    { id: 'all', label: tabAllLabel, icon: Layers },
  ];

  const effectiveSuite: EvalSuiteId = hydrated ? activeSuite : 'all';
  const isAll = effectiveSuite === 'all';
  const showGuardrail = !hydrated || effectiveSuite === 'guardrail' || isAll;
  const showMemory = !hydrated || effectiveSuite === 'memory' || isAll;
  const showPersonas = !hydrated || effectiveSuite === 'personas' || isAll;

  return (
    <div>
      {/* Sticky Suite Tab Bar */}
      <div className="sticky top-[50px] sm:top-[56px] z-30 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-primary)]/94 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <HorizontalScrollStrip ariaLabel={ariaLabel} scrollClassName="py-3">
            <div role="tablist" aria-label={ariaLabel} className="flex flex-nowrap items-center gap-2.5">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const selected = effectiveSuite === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    id={`evals-suite-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    tabIndex={selected ? 0 : -1}
                    aria-selected={selected}
                    aria-controls={`evals-suite-panel-${tab.id}`}
                    onClick={() => applySuiteChoice(tab.id, false)}
                    onKeyDown={(e) => handleTabKeyDown(e, tab.id)}
                    className={`inline-flex min-h-[40px] shrink-0 whitespace-nowrap items-center gap-2 rounded-full px-4 py-2 text-[14.5px] font-semibold transition-all ${
                      selected
                        ? 'border border-[var(--color-accent-primary)] bg-[linear-gradient(135deg,rgba(14,116,144,0.18)_0%,rgba(109,40,217,0.18)_100%)] text-[var(--color-text-primary)] shadow-sm'
                        : 'border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-primary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </HorizontalScrollStrip>
        </div>
      </div>

      {/* Persistent Live JSON Receipts Rail */}
      <div className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)]/70">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <HorizontalScrollStrip ariaLabel="December 2026 verified JSON result receipts" scrollClassName="py-2.5">
            <div className="flex flex-nowrap items-center gap-2">
              {LIVE_JSON_RECEIPTS.map((receipt) => (
                <a
                  key={receipt.href}
                  href={receipt.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3 py-1 text-[14px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]"
                >
                  <FileCheck2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
                  <span>{receipt.label}</span>
                  <ExternalLink className="h-3 w-3 text-[var(--color-text-link)] shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          </HorizontalScrollStrip>
        </div>
      </div>

      {/* Container target for `All Suites` (`evals-suite-panel-all`) + individual SSR-mounted suite panels */}
      <div
        id="evals-suite-panel-all"
        role={isAll ? 'tabpanel' : undefined}
        aria-labelledby={isAll ? 'evals-suite-tab-all' : undefined}
      >
        <div
          id="evals-suite-panel-guardrail"
          role={isAll ? undefined : 'tabpanel'}
          aria-labelledby={isAll ? undefined : 'evals-suite-tab-guardrail'}
          hidden={!showGuardrail}
        >
          {guardrailPanel}
        </div>

        <div
          id="evals-suite-panel-memory"
          role={isAll ? undefined : 'tabpanel'}
          aria-labelledby={isAll ? undefined : 'evals-suite-tab-memory'}
          hidden={!showMemory}
        >
          {memoryPanel}
        </div>

        <div
          id="evals-suite-panel-personas"
          role={isAll ? undefined : 'tabpanel'}
          aria-labelledby={isAll ? undefined : 'evals-suite-tab-personas'}
          hidden={!showPersonas}
        >
          {personasPanel}
        </div>
      </div>
    </div>
  );
}
