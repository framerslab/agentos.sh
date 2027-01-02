'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Brain, Database, ExternalLink, FileCheck2, Layers, ShieldCheck } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { BENCHMARK_RECEIPTS } from '@/lib/data/benchmarks';

const LIVE_JSON_RECEIPTS: ReadonlyArray<{
  labels: Record<string, string>;
  href: string;
}> = [
  {
    labels: {
      en: 'Benchmark summary',
      de: 'Benchmark-Übersicht',
      es: 'Resumen de benchmarks',
      fr: 'Résumé des benchmarks',
      ja: 'ベンチマーク概要',
      ko: '벤치마크 요약',
      pt: 'Resumo dos benchmarks',
      zh: '基准测试摘要',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md',
  },
  {
    labels: {
      en: '500-case recall',
      de: '500-Fälle-Abruf',
      es: 'Memoria en 500 casos',
      fr: 'Rappel sur 500 cas',
      ja: '500問想起テスト',
      ko: '500문항 회상 결과',
      pt: 'Memória em 500 casos',
      zh: '500 例记忆检索',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
  },
  {
    labels: {
      en: '20-case comparison',
      de: '20-Fälle-Vergleich',
      es: 'Comparativa de 20 casos',
      fr: 'Comparatif sur 20 cas',
      ja: '未見20問4ライブラリ比較',
      ko: '20문항 4개 라이브러리 비교',
      pt: 'Comparação de 20 casos',
      zh: '20 例跨库对比',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json',
  },
  {
    labels: {
      en: 'LoCoMo · 5 systems',
      de: 'LoCoMo · 5 Systeme',
      es: 'LoCoMo · 5 sistemas',
      fr: 'LoCoMo · 5 systèmes',
      ja: 'LoCoMo · 5システム',
      ko: 'LoCoMo · 시스템 5개',
      pt: 'LoCoMo · 5 sistemas',
      zh: 'LoCoMo · 5 个系统',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json',
  },
  {
    labels: {
      en: '4-vendor pushback',
      de: '4-Anbieter-Widerspruch',
      es: 'Rechazo en 4 sistemas',
      fr: 'Résistance sur 4 systèmes',
      ja: '4システム偽前提反論',
      ko: '4개 벤더 거짓 전제 반박',
      pt: 'Rejeição em 4 sistemas',
      zh: '4 框架虚假前提反驳',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json',
  },
  {
    labels: {
      en: 'Guard results',
      de: 'Guard-Ergebnisse',
      es: 'Resultados del guard',
      fr: 'Résultats du garde-fou',
      ja: 'PremiseGuardペア結果',
      ko: 'PremiseGuard 비교 결과',
      pt: 'Resultados do guard',
      zh: 'PremiseGuard 配对结果',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json',
  },
  {
    labels: {
      en: 'Persona recall',
      de: 'Persona-Abruf',
      es: 'Memoria de personas',
      fr: 'Rappel de personas',
      ja: 'ペルソナ継続想起',
      ko: '페르소나 연속성 회상',
      pt: 'Memória de personas',
      zh: '角色跨会话记忆',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json',
  },
  {
    labels: {
      en: 'GMI vs agent()',
      de: 'GMI vs. agent()',
      es: 'GMI vs. agent()',
      fr: 'GMI vs agent()',
      ja: 'GMI対agent()比較',
      ko: 'GMI 대 agent() 비교',
      pt: 'GMI vs. agent()',
      zh: 'GMI 对比 agent()',
    },
    href: BENCHMARK_RECEIPTS.gmiVsAgentEval,
  },
  {
    labels: {
      en: 'LongMemEval-S 500 ($0 ONNX)',
      de: 'LongMemEval-S 500 ($0 ONNX)',
      es: 'LongMemEval-S 500 ($0 ONNX)',
      fr: 'LongMemEval-S 500 ($0 ONNX)',
      ja: 'LongMemEval-S 500 ($0 ONNX)',
      ko: 'LongMemEval-S 500 ($0 ONNX)',
      pt: 'LongMemEval-S 500 ($0 ONNX)',
      zh: 'LongMemEval-S 500 ($0 ONNX)',
    },
    href: BENCHMARK_RECEIPTS.longmemevalSN500OptionB,
  },
  {
    labels: {
      en: 'Unseen 20 ($0 ONNX)',
      de: 'Unbekannte 20 ($0 ONNX)',
      es: '20 inéditos ($0 ONNX)',
      fr: '20 inédits ($0 ONNX)',
      ja: '未見20問 ($0 ONNX)',
      ko: '미공개 20문항 ($0 ONNX)',
      pt: '20 inéditos ($0 ONNX)',
      zh: '未见过 20 题 ($0 ONNX)',
    },
    href: BENCHMARK_RECEIPTS.longmemevalSUnseenOptionB,
  },
  {
    labels: {
      en: 'Dense RAG ladder',
      de: 'Dense-RAG-Stufenvergleich',
      es: 'Comparativa Dense RAG',
      fr: 'Comparatif Dense RAG',
      ja: 'Dense RAG段階比較',
      ko: 'Dense RAG 단계별 비교',
      pt: 'Comparação Dense RAG',
      zh: 'Dense RAG 阶梯对比',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json',
  },
  {
    labels: {
      en: 'Callback selectivity',
      de: 'Callback-Selektivität',
      es: 'Selectividad de recordatorios',
      fr: 'Sélectivité des rappels',
      ja: 'コールバック選択性(64件)',
      ko: '콜백 선택성(64건)',
      pt: 'Seletividade de lembretes',
      zh: '64 例回调选择性',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json',
  },
  {
    labels: {
      en: 'Session 3 results',
      de: 'Sitzung-3-Ergebnisse',
      es: 'Resultados de Sesión 3',
      fr: 'Résultats Session 3',
      ja: 'セッション3記憶汚染結果',
      ko: '세션 3 기억 오염 결과',
      pt: 'Resultados da Sessão 3',
      zh: '第 3 会话记忆污染结果',
    },
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json',
  },
];

const RECEIPTS_RAIL_ARIA_BY_LOCALE: Record<string, string> = {
  en: 'December 2026 verified JSON result receipts',
  de: 'Verifizierte JSON-Ergebnisbelege vom Dezember 2026',
  es: 'Recibos JSON verificados de diciembre de 2026',
  fr: 'Reçus JSON vérifiés de décembre 2026',
  ja: '2026年12月の検証済みJSON結果レシート',
  ko: '2026년 12월 검증된 JSON 결과 영수증',
  pt: 'Recibos JSON verificados de dezembro de 2026',
  zh: '2026 年 12 月已验证 JSON 结果凭证',
};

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
 * - `#memory` and `#locomo` live in the Long-Horizon Memory suite (`#competitors` sits above the tabs).
 * - `#sizing`, `#metrics` (metric glossary), `#citations`, and `#receipts` live in the Personas, Sizing & Methodology suite.
 *
 * Stored in a `Map` instead of a plain object so arbitrary URL fragments such as `#toString`
 * or `#constructor` never match inherited `Object.prototype` properties.
 */
const HASH_TO_SUITE = new Map<string, EvalSuiteId>([
  ['guardrail', 'guardrail'],
  ['cost-value', 'guardrail'],
  ['vendor-gaslight', 'guardrail'],
  ['paired-cross-library', 'guardrail'],
  ['frontier-depth', 'guardrail'],
  ['writeback', 'guardrail'],
  ['selectivity', 'guardrail'],
  ['memory', 'memory'],
  ['what-is-hybrid-recall', 'memory'],
  ['hybrid-recall', 'memory'],
  ['locomo', 'memory'],
  ['personas', 'personas'],
  ['persona-metrics', 'personas'],
  ['sizing', 'personas'],
  ['metrics', 'personas'],
  ['citations', 'personas'],
  ['receipts', 'personas'],
]);

/** Canonical URL fragment written when a visitor switches suite tabs directly. */
const SUITE_PRIMARY_HASH: Record<Exclude<EvalSuiteId, 'all'>, string> = {
  guardrail: 'guardrail',
  memory: 'memory',
  personas: 'personas',
};

const SUITE_ORDER: EvalSuiteId[] = ['guardrail', 'memory', 'personas', 'all'];

/** Props for {@link EvalsSuiteTabs}. */
export interface EvalsSuiteTabsProps {
  locale?: string;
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
  locale = 'en',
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
      const targetId =
        rawHash === 'personas'
          ? SUITE_PRIMARY_HASH.personas
          : rawHash === 'hybrid-recall'
            ? 'what-is-hybrid-recall'
            : rawHash;
      window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
          el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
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
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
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
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <HorizontalScrollStrip
            ariaLabel={RECEIPTS_RAIL_ARIA_BY_LOCALE[locale] ?? RECEIPTS_RAIL_ARIA_BY_LOCALE.en}
            scrollClassName="py-2.5"
          >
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
                  <span>{receipt.labels[locale] ?? receipt.labels.en}</span>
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
        tabIndex={isAll ? 0 : undefined}
        aria-labelledby={isAll ? 'evals-suite-tab-all' : undefined}
      >
        <div
          id="evals-suite-panel-guardrail"
          role={isAll ? undefined : 'tabpanel'}
          tabIndex={isAll ? undefined : 0}
          aria-labelledby={isAll ? undefined : 'evals-suite-tab-guardrail'}
          hidden={!showGuardrail}
        >
          {guardrailPanel}
        </div>

        <div
          id="evals-suite-panel-memory"
          role={isAll ? undefined : 'tabpanel'}
          tabIndex={isAll ? undefined : 0}
          aria-labelledby={isAll ? undefined : 'evals-suite-tab-memory'}
          hidden={!showMemory}
        >
          {memoryPanel}
        </div>

        <div
          id="evals-suite-panel-personas"
          role={isAll ? undefined : 'tabpanel'}
          tabIndex={isAll ? undefined : 0}
          aria-labelledby={isAll ? undefined : 'evals-suite-tab-personas'}
          hidden={!showPersonas}
        >
          {personasPanel}
        </div>
      </div>
    </div>
  );
}
