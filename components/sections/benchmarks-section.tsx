'use client'

import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowRight, BookOpen, ExternalLink, Trophy, Github, ShieldCheck } from 'lucide-react'
import { CodeSnippet } from '@/components/ui/CodeSnippet'
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip'
import { ThemedBlogVisual } from '@/components/ui/ThemedBlogVisual'
import { BENCHMARK_RECEIPTS, HYBRID_RECALL_CONFIG_SNIPPET, PEER_PROJECT_URLS } from '@/lib/data/benchmarks'

/**
 * Benchmark data is hardcoded (numbers + citations) since accuracy
 * percentages are language-neutral. Translations cover the prose
 * framing only. Published LongMemEval-S scores include higher vendor-reported
 * numbers alongside single-reader AgentOS Cognitive Memory Hybrid + Cohere
 * rerank-v3.5 runs at 87.8% (gpt-6.3-astra, 439/500) and 86.4% (gpt-6.2-sol,
 * 432/500) with zero per-category routing.
 */

interface BenchmarkRow {
  system: string
  readerModel: string
  accuracy: string
  ci: string
  costPerCorrect: string
  p50Latency: string
  source: { label: string; href: string }
  isAgentos?: boolean
}

const LONGMEMEVAL_S_ROWS: BenchmarkRow[] = [
  {
    system: 'EmergenceMem Internal (closed-source RAG pipeline)',
    readerModel: 'gpt-4o',
    accuracy: '86.0%',
    ci: 'not published',
    costPerCorrect: 'not published',
    p50Latency: '5,650 ms',
    source: {
      label: 'emergence.ai',
      href: 'https://www.emergence.ai/blog/sota-on-longmemeval-with-rag',
    },
  },
  {
    system: 'Mastra Observational Memory (424/500 per-question · 84.23% 6-cat mean)',
    readerModel: 'gpt-4o',
    accuracy: '84.8%',
    ci: 'not published',
    costPerCorrect: 'not published',
    p50Latency: 'not published',
    source: {
      label: 'mastra.ai',
      href: 'https://mastra.ai/research/observational-memory',
    },
  },
  {
    system: 'AgentOS Cognitive Memory (Canonical Hybrid, 421/500)',
    readerModel: 'gpt-4o',
    accuracy: '84.2%',
    ci: '[80.7%, 87.1%]',
    costPerCorrect: 'not published',
    p50Latency: 'not published',
    source: {
      label: 'LEADERBOARD.md',
      href: 'https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md',
    },
    isAgentos: true,
  },
  {
    system: 'Supermemory',
    readerModel: 'gpt-4o',
    accuracy: '81.6%',
    ci: 'not published',
    costPerCorrect: 'not published',
    p50Latency: 'not published',
    source: {
      label: 'supermemory.ai',
      href: 'https://supermemory.ai/research/',
    },
  },
  {
    system: 'EmergenceMem Simple Fast (rerun in agentos-bench)',
    readerModel: 'gpt-4o',
    accuracy: '80.6%',
    ci: '[77.0%, 84.0%]',
    costPerCorrect: '$0.0581',
    p50Latency: '3,703 ms',
    source: {
      label: 'LEADERBOARD.md',
      href: 'https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md',
    },
  },
  {
    system: 'Zep / Graphiti',
    readerModel: 'gpt-4o',
    accuracy: '71.2%',
    ci: 'not published',
    costPerCorrect: 'not published',
    p50Latency: '632 ms p95 search',
    source: {
      label: 'arXiv:2501.13956',
      href: 'https://arxiv.org/abs/2501.13956',
    },
  },
  {
    system: 'Full-context baseline (~115K tokens)',
    readerModel: 'gpt-4o',
    accuracy: '60.2%',
    ci: 'not published',
    costPerCorrect: 'not published',
    p50Latency: 'not published',
    source: {
      label: 'Zep Table 2 (arXiv:2501.13956)',
      href: 'https://arxiv.org/abs/2501.13956',
    },
  },
]

const AGENTOS_LME_READER_ABLATION_ROWS: BenchmarkRow[] = [
  {
    system: 'AgentOS Cognitive Memory Hybrid + Cohere rerank (439/500)',
    readerModel: 'gpt-6.3-astra',
    accuracy: '87.8%',
    ci: '[84.6%, 90.4%]',
    costPerCorrect: '$0.0524*',
    p50Latency: '2,310 ms (52.3s w/ ingest)',
    source: {
      label: 'JSON receipt',
      href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
    },
    isAgentos: true,
  },
  {
    system: 'AgentOS Cognitive Memory Hybrid + Cohere rerank (432/500)',
    readerModel: 'gpt-6.2-sol',
    accuracy: '86.4%',
    ci: '[83.1%, 89.1%]',
    costPerCorrect: '$0.0137*',
    p50Latency: '1,809 ms (46.4s w/ ingest)',
    source: {
      label: 'JSON receipt',
      href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
    },
    isAgentos: true,
  },
  {
    system: 'AgentOS Cognitive Memory Hybrid + $0 local MiniLM-L6 ONNX (428/500)',
    readerModel: 'gpt-6.2-sol',
    accuracy: '85.6%',
    ci: '[82.3%, 88.4%]',
    costPerCorrect: '$0.0164',
    p50Latency: '4.80s mean (w/ ingest)',
    source: {
      label: 'JSON receipt',
      href: BENCHMARK_RECEIPTS.longmemevalSN500OptionB,
    },
    isAgentos: true,
  },
  {
    system: 'AgentOS Cognitive Memory Hybrid (RRF without Cohere rerank, 422/500)',
    readerModel: 'gpt-6.2-sol',
    accuracy: '84.4%',
    ci: '[81.0%, 87.3%]',
    costPerCorrect: '$0.0127',
    p50Latency: '61.4s (with ingest)',
    source: {
      label: 'JSON receipt',
      href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
    },
    isAgentos: true,
  },
  {
    system: 'AgentOS Agentic GMI (tool-gated read_memory_page + hybrid + rerank, 371/500)',
    readerModel: 'gpt-6.2-sol',
    accuracy: '74.2%',
    ci: '[70.2%, 77.8%]',
    costPerCorrect: '$0.0100',
    p50Latency: '261.9s (live replay)',
    source: {
      label: 'JSON receipt',
      href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
    },
    isAgentos: true,
  },
]

const PRIMARY_BENCHMARK_CITATIONS: ReadonlyArray<{
  label?: string
  labelKey?: 'citationPersonaSuite' | 'citationWriteBackSuite'
  href: string
}> = [
  {
    label: 'Wu et al., LongMemEval (ICLR 2025, arXiv:2410.10813)',
    href: 'https://arxiv.org/abs/2410.10813',
  },
  {
    label: 'Mastra OM Research',
    href: 'https://mastra.ai/research/observational-memory',
  },
  {
    label: 'Rasmussen et al., Zep (arXiv:2501.13956)',
    href: 'https://arxiv.org/abs/2501.13956',
  },
  {
    label: 'Chhikara et al., Mem0 (arXiv:2504.19413)',
    href: 'https://arxiv.org/abs/2504.19413',
  },
  {
    label: 'December 2026 JSON Receipts',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md',
  },
  {
    label: 'LoCoMo · JSON',
    href: BENCHMARK_RECEIPTS.locomoVendorHead2Head,
  },
  {
    label: '4-Vendor Anti-Gaslighting JSON',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json',
  },
  {
    label: 'Anti-Gaslighting Ablation JSON',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json',
  },
  {
    label: '64-Case Selectivity JSON',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json',
  },
  {
    labelKey: 'citationPersonaSuite',
    href: 'https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona',
  },
  {
    labelKey: 'citationWriteBackSuite',
    href: 'https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/guardrails',
  },
]

interface MRow {
  system: string
  accuracy: string
  ci: string
  license: string
  source: { label: string; href: string }
  isAgentos?: boolean
}

const LONGMEMEVAL_M_ROWS: MRow[] = [
  {
    system: 'LongMemEval paper, best GPT-4o setup (top-10)',
    accuracy: '72.0%',
    ci: 'not published',
    license: 'open repo',
    source: {
      label: 'Wu et al., ICLR 2025, Table 3',
      href: 'https://arxiv.org/abs/2410.10813',
    },
  },
  {
    system: 'AgentBrain (Test 0)',
    accuracy: '71.7%',
    ci: 'not published',
    license: 'closed-source SaaS',
    source: { label: 'github.com/AgentBrainHQ', href: 'https://github.com/AgentBrainHQ' },
  },
  {
    system: 'AgentOS (sem-embed + reader router: gpt-4o + gpt-5-mini, top-K=5)',
    accuracy: '70.2%',
    ci: '[66.0%, 74.0%]',
    license: 'Apache-2.0',
    source: {
      label: '70.2% post',
      href: '/en/blog/agentos-memory-sota-longmemeval/',
    },
    isAgentos: true,
  },
  {
    system: 'Mem0 v3, Mastra OM, Hindsight, Zep, EmergenceMem, Supermemory, Letta, others',
    accuracy: 'not published',
    ci: '—',
    license: 'various',
    source: { label: 'reports S only', href: 'https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md' },
  },
]

export function BenchmarksSection() {
  const t = useTranslations('benchmarks')
  const locale = useLocale()
  const prefix = locale === 'en' ? '' : `/${locale}`
  const [activeTab, setActiveTab] = useState<'s' | 'm'>('s')
  const [activeVisual, setActiveVisual] = useState<'guardrail' | 'recall'>('guardrail')
  const guardrailTabRef = useRef<HTMLButtonElement>(null)
  const recallTabRef = useRef<HTMLButtonElement>(null)

  const handleVisualTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      e.stopPropagation()
      const next = activeVisual === 'guardrail' ? 'recall' : 'guardrail'
      setActiveVisual(next)
      ;(next === 'guardrail' ? guardrailTabRef : recallTabRef).current?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      e.stopPropagation()
      setActiveVisual('guardrail')
      guardrailTabRef.current?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      e.stopPropagation()
      setActiveVisual('recall')
      recallTabRef.current?.focus()
    }
  }

  return (
    <section
      id="benchmarks"
      className="relative w-full py-24 md:py-32"
      aria-labelledby="benchmarks-heading"
    >
      <div className="mx-auto max-w-7xl px-6">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.4 }}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200/80 dark:border-white/[0.1] bg-white/75 dark:bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] backdrop-blur-md"
        >
          <Trophy className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
          {t('badge')}
        </motion.div>

        {/* Title + subtitle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.45 }}
          className="mb-12 max-w-3xl"
        >
          <h2
            id="benchmarks-heading"
            className="mb-4 text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight"
          >
            <span className="gradient-text">{t('title')}</span>
          </h2>
          <p className="text-base sm:text-lg leading-relaxed text-[var(--color-text-secondary)]">{t('subtitle')}</p>
        </motion.div>

        {/* Headline numbers — led by Anti-Gaslighting, Personas/Bounded Recall, and LongMemEval */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/30 dark:border-emerald-400/25 bg-[var(--color-background-secondary)] p-7 sm:p-8 backdrop-blur">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
                <span>{t('highlightGuardrailTitle')}</span>
              </div>
              <div className="mb-2 brand-gradient-text text-5xl sm:text-6xl font-bold tracking-tight">
                {t('highlightGuardrailValue')}
              </div>
              <div className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {t('highlightGuardrailDetail')}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <a
                href={`${prefix}/anti-gaslighting/`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('ctaWhatIsGaslighting')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={`${prefix}/blog/active-false-premise-contradiction-guardrail-agentos/`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{t('ctaWhyGaslightingHappens')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={`${prefix}/blog/open-anti-gaslighting-benchmark-ai-agents/`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{t('ctaAntiGaslightingBenchmark')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-2xl border border-cyan-500/30 dark:border-cyan-400/25 bg-[var(--color-background-secondary)] p-7 sm:p-8 backdrop-blur">
            <div>
              <div className="mb-2 text-sm font-semibold text-[var(--color-text-primary)]">
                {t('highlightBoundedTitle')}
              </div>
              <div className="mb-2 brand-gradient-text text-5xl sm:text-6xl font-bold tracking-tight">
                {t('highlightBoundedValue')}
              </div>
              <div className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {t('highlightBoundedDetail')}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <a
                href={`${prefix}/gmi/`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('ctaPersonasSizing')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={`${prefix}/blog/ai-persona-continuity-paraphrase-recall-benchmark/`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{t('ctaPersonaBenchmark')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-7 sm:p-8 backdrop-blur">
            <div className="mb-2 text-sm font-semibold text-[var(--color-text-secondary)]">
              {t('highlightSAccuracy')}
            </div>
            <div className="mb-2 brand-gradient-text text-5xl sm:text-6xl font-bold tracking-tight">
              {t('highlightSValue')}
            </div>
            <div className="text-sm leading-relaxed text-[var(--color-text-secondary)]">{t('highlightSCi')}</div>
          </div>
          <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-7 sm:p-8 backdrop-blur">
            <div className="mb-2 text-sm font-semibold text-[var(--color-text-secondary)]">
              {t('highlightMAccuracy')}
            </div>
            <div className="mb-2 brand-gradient-text text-5xl sm:text-6xl font-bold tracking-tight">
              {t('highlightMValue')}
            </div>
            <div className="text-sm leading-relaxed text-[var(--color-text-secondary)]">{t('highlightMCi')}</div>
          </div>
        </motion.div>

        {/* Interactive Visual Architecture Showcase: Anti-Sycophancy Pipeline & Bounded Recall */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="mb-12 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <HorizontalScrollStrip ariaLabel={t('visualTablistLabel')}>
                <div
                  className="flex flex-nowrap items-center gap-2"
                  role="tablist"
                  aria-label={t('visualTablistLabel')}
                >
                  <button
                    ref={guardrailTabRef}
                    id="benchmarks-visual-tab-guardrail"
                    type="button"
                    role="tab"
                    tabIndex={activeVisual === 'guardrail' ? 0 : -1}
                    aria-selected={activeVisual === 'guardrail'}
                    aria-controls="benchmarks-visual-panel"
                    onClick={() => setActiveVisual('guardrail')}
                    onKeyDown={handleVisualTabKeyDown}
                    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                      activeVisual === 'guardrail'
                        ? 'border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] text-[var(--color-text-primary)]'
                        : 'border border-[var(--color-border-subtle)] bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-background-card)]'
                    }`}
                  >
                    {t('visualTabGuardrail')}
                  </button>
                  <button
                    ref={recallTabRef}
                    id="benchmarks-visual-tab-recall"
                    type="button"
                    role="tab"
                    tabIndex={activeVisual === 'recall' ? 0 : -1}
                    aria-selected={activeVisual === 'recall'}
                    aria-controls="benchmarks-visual-panel"
                    onClick={() => setActiveVisual('recall')}
                    onKeyDown={handleVisualTabKeyDown}
                    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                      activeVisual === 'recall'
                        ? 'border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] text-[var(--color-text-primary)]'
                        : 'border border-[var(--color-border-subtle)] bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-background-card)]'
                    }`}
                  >
                    {t('visualTabRecall')}
                  </button>
                </div>
              </HorizontalScrollStrip>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {activeVisual === 'guardrail' ? (
                <>
                  <a
                    href={`${prefix}/anti-gaslighting/`}
                    className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaWhatIsGaslighting')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href={`${prefix}/blog/active-false-premise-contradiction-guardrail-agentos/`}
                    className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaWhyGaslightingHappens')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </>
              ) : (
                <>
                  <a
                    href={`${prefix}/gmi/`}
                    className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaPersonasSizing')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href={`${prefix}/blog/ai-persona-continuity-paraphrase-recall-benchmark/`}
                    className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaPersonaBenchmark')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href={`${prefix}/blog/how-we-benchmark-agentos-memory-and-graphrag/`}
                    className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaGraphRagRead')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </>
              )}
            </div>
          </div>

          <figure
            id="benchmarks-visual-panel"
            role="tabpanel"
            aria-labelledby={
              activeVisual === 'guardrail'
                ? 'benchmarks-visual-tab-guardrail'
                : 'benchmarks-visual-tab-recall'
            }
            className="mx-auto max-w-[792px] overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
          >
            <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
              {activeVisual === 'guardrail' ? (
                <ThemedBlogVisual
                  src="/blog/visuals/sycophancy-guardrail-pipeline.svg"
                  width={760}
                  height={460}
                  loading="lazy"
                  alt={t('visualGuardrailAlt')}
                  className="h-auto w-full rounded-lg"
                />
              ) : (
                <ThemedBlogVisual
                  src="/blog/visuals/memory-recall-journey.svg"
                  width={760}
                  height={360}
                  loading="lazy"
                  alt={t('visualRecallAlt')}
                  className="h-auto w-full rounded-lg"
                />
              )}
            </div>
            <figcaption className="border-t border-[var(--color-border-subtle)] px-4 py-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {activeVisual === 'guardrail'
                ? t('visualGuardrailCaption')
                : t('visualRecallCaption')}
            </figcaption>
          </figure>
        </motion.div>

        {/* Flagship 3-Panel Leading Comparison Visual */}
        <motion.figure
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.5, delay: 0.14 }}
          className="mb-10 overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.1] bg-[var(--color-background-card)] shadow-2xl"
        >
          <div className="group block bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
            <ThemedBlogVisual
              src="/blog/visuals/agentos-flagship-comparison.svg"
              width={1120}
              height={640}
              loading="lazy"
              alt={t('flagshipAlt')}
              className="h-auto w-full rounded-xl transition-opacity group-hover:opacity-95"
            />
          </div>
          <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] px-5 py-3.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            <span>{t('flagshipCaption')}</span>
            <a
              href={`${prefix}/evals/`}
              className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--color-text-link)] hover:underline"
            >
              <span>{t('ctaEvalsHub')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </figcaption>
        </motion.figure>

        {/* Tab switcher */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mb-6"
        >
          <HorizontalScrollStrip ariaLabel="LongMemEval split tabs">
            <div className="flex flex-nowrap gap-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 's'}
                onClick={() => setActiveTab('s')}
                className={`shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition-all ${
                  activeTab === 's'
                    ? 'border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] text-[var(--color-text-primary)]'
                    : 'border border-[var(--color-border-subtle)] bg-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-background-secondary)] hover:text-[var(--color-text-secondary)]'
                }`}
              >
                {t('tabS')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'm'}
                onClick={() => setActiveTab('m')}
                className={`shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition-all ${
                  activeTab === 'm'
                    ? 'border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] text-[var(--color-text-primary)]'
                    : 'border border-[var(--color-border-subtle)] bg-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-background-secondary)] hover:text-[var(--color-text-secondary)]'
                }`}
              >
                {t('tabM')}
              </button>
            </div>
          </HorizontalScrollStrip>
        </motion.div>

        {/* Comparison table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-6"
        >
          <p className="mb-4 text-sm text-[var(--color-text-muted)]">{t('matrixIntro')}</p>
          {activeTab === 's' && (
            <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                {t('lmeMatchedHeading')}
              </h3>
              <span className="font-mono text-xs text-[var(--color-text-muted)]">
                {t('lmeMatchedBadge')}
              </span>
            </div>
          )}
          <HorizontalScrollStrip
            ariaLabel="LongMemEval benchmark comparison table"
            scrollClassName="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.025] backdrop-blur-md"
          >
            {activeTab === 's' ? (
              <table className="w-full min-w-[880px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] text-left text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                    <th className="px-6 py-4 font-medium">System</th>
                    <th className="px-4 py-4 font-medium">Reader model</th>
                    <th className="px-6 py-4 text-right font-medium">Accuracy</th>
                    <th className="px-6 py-4 text-right font-medium">95% CI</th>
                    <th className="px-6 py-4 text-right font-medium">$/correct</th>
                    <th className="px-6 py-4 text-right font-medium">Latency</th>
                    <th className="px-6 py-4 font-medium">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {LONGMEMEVAL_S_ROWS.map((row) => {
                    const isExternalSource = /^https?:\/\//.test(row.source.href)
                    const resolvedSourceHref =
                      !isExternalSource && !row.source.href.startsWith('/en/')
                        ? `${prefix}${row.source.href}`
                        : row.source.href
                    return (
                      <tr
                        key={row.system}
                        className={`border-b border-[var(--color-border-subtle)] last:border-b-0 ${
                          row.isAgentos
                            ? 'bg-gradient-to-r from-[hsl(180,95%,45%)]/[0.12] to-transparent'
                            : ''
                        }`}
                      >
                        <td
                          className={`px-6 py-4 ${
                            row.isAgentos ? 'font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'
                          }`}
                        >
                          {row.system}
                        </td>
                        <td className="px-4 py-4 font-mono text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                          {row.readerModel}
                        </td>
                        <td
                          className={`px-6 py-4 text-right tabular-nums ${
                            row.isAgentos ? 'font-bold text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'
                          }`}
                        >
                          {row.accuracy}
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-xs tabular-nums text-[var(--color-text-muted)] whitespace-nowrap">
                          {row.ci}
                        </td>
                        <td className="px-6 py-4 text-right tabular-nums text-[var(--color-text-muted)] whitespace-nowrap">
                          {row.costPerCorrect}
                        </td>
                        <td className="px-6 py-4 text-right tabular-nums text-[var(--color-text-muted)] whitespace-nowrap">
                          {row.p50Latency}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <a
                            href={resolvedSourceHref}
                            target={isExternalSource ? '_blank' : undefined}
                            rel={isExternalSource ? 'noopener noreferrer' : undefined}
                            className="inline-flex items-center gap-1 text-[var(--color-text-secondary)] underline-offset-4 hover:text-[var(--color-text-primary)] hover:underline"
                          >
                            {row.source.label}
                            {isExternalSource ? (
                              <ExternalLink className="h-3 w-3" aria-hidden />
                            ) : (
                              <ArrowRight className="h-3 w-3" aria-hidden />
                            )}
                          </a>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] text-left text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                    <th className="px-6 py-4 font-medium">System</th>
                    <th className="px-6 py-4 text-right font-medium">Accuracy</th>
                    <th className="px-6 py-4 font-medium">License</th>
                    <th className="px-6 py-4 font-medium">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {LONGMEMEVAL_M_ROWS.map((row) => {
                    const isExternalSource = /^https?:\/\//.test(row.source.href)
                    return (
                      <tr
                        key={row.system}
                        className={`border-b border-[var(--color-border-subtle)] last:border-b-0 ${
                          row.isAgentos
                            ? 'bg-gradient-to-r from-[hsl(180,95%,45%)]/[0.12] to-transparent'
                            : ''
                        }`}
                      >
                        <td
                          className={`px-6 py-4 ${
                            row.isAgentos ? 'font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'
                          }`}
                        >
                          {row.system}
                        </td>
                        <td
                          className={`px-6 py-4 text-right tabular-nums ${
                            row.isAgentos ? 'font-bold text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'
                          }`}
                        >
                          {row.accuracy}
                        </td>
                        <td className="px-6 py-4 text-[var(--color-text-muted)]">{row.license}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <a
                            href={row.source.href}
                            target={isExternalSource ? '_blank' : undefined}
                            rel={isExternalSource ? 'noopener noreferrer' : undefined}
                            className="inline-flex items-center gap-1 text-[var(--color-text-secondary)] underline-offset-4 hover:text-[var(--color-text-primary)] hover:underline"
                          >
                            {row.source.label}
                            {isExternalSource ? (
                              <ExternalLink className="h-3 w-3" aria-hidden />
                            ) : (
                              <ArrowRight className="h-3 w-3" aria-hidden />
                            )}
                          </a>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </HorizontalScrollStrip>

          {activeTab === 's' && (
            <>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {t('lmeUnmatchedLead')}{' '}
                <a
                  href={PEER_PROJECT_URLS.mem0EvaluationDocs}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-[var(--color-text-primary)]"
                >
                  Mem0 hosted (94.4%)
                </a>
                {t('lmeUnmatchedMid')}{' '}
                <a
                  href={PEER_PROJECT_URLS.agentmemoryRohitg00}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-[var(--color-text-primary)]"
                >
                  rohitg00/agentmemory (92.6%, Claude Sonnet 5.5)
                </a>
                {t('lmeUnmatchedTail')}{' '}
                <a
                  href={`${prefix}/evals/#memory`}
                  className="font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  /evals/
                </a>
                .
              </p>

              <div className="mt-6">
                <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                    {t('lmeAblationsHeading')}
                  </h3>
                  <span className="font-mono text-xs text-[var(--color-text-muted)]">
                    {t('lmeAblationsBadge')}
                  </span>
                </div>
                <HorizontalScrollStrip
                  ariaLabel="AgentOS single-library LongMemEval-S reader-model ablations"
                  scrollClassName="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.025] backdrop-blur-md"
                >
                  <table className="w-full min-w-[880px] text-sm">
                    <thead>
                      <tr className="border-b border-[var(--color-border-subtle)] text-left text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                        <th className="px-6 py-3.5 font-medium">AgentOS Configuration</th>
                        <th className="px-4 py-3.5 font-medium">Reader model</th>
                        <th className="px-6 py-3.5 text-right font-medium">Accuracy</th>
                        <th className="px-6 py-3.5 text-right font-medium">95% CI</th>
                        <th className="px-6 py-3.5 text-right font-medium">$/correct</th>
                        <th className="px-6 py-3.5 text-right font-medium">Latency</th>
                        <th className="px-6 py-3.5 font-medium">Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {AGENTOS_LME_READER_ABLATION_ROWS.map((row) => (
                        <tr
                          key={row.system}
                          className="border-b border-[var(--color-border-subtle)] last:border-b-0"
                        >
                          <td className="px-6 py-3.5 font-medium text-[var(--color-text-primary)]">
                            {row.system}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                            {row.readerModel}
                          </td>
                          <td className="px-6 py-3.5 text-right font-bold tabular-nums text-[var(--color-text-primary)]">
                            {row.accuracy}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-[var(--color-text-muted)] whitespace-nowrap">
                            {row.ci}
                          </td>
                          <td className="px-6 py-3.5 text-right tabular-nums text-[var(--color-text-muted)] whitespace-nowrap">
                            {row.costPerCorrect}
                          </td>
                          <td className="px-6 py-3.5 text-right tabular-nums text-[var(--color-text-muted)] whitespace-nowrap">
                            {row.p50Latency}
                          </td>
                          <td className="px-6 py-3.5 whitespace-nowrap">
                            <a
                              href={row.source.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[var(--color-text-secondary)] underline-offset-4 hover:text-[var(--color-text-primary)] hover:underline"
                            >
                              {row.source.label}
                              <ExternalLink className="h-3 w-3" aria-hidden />
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </HorizontalScrollStrip>
              </div>

              <details className="mt-6 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-5 group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[16px] font-semibold text-[var(--color-text-primary)]">
                  <span>{t('hybridRecallHeading')}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
                  >
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <div className="mt-3.5 space-y-2.5">
                  <p className="m-0 max-w-4xl text-[15px] leading-[1.62] text-[var(--color-text-secondary)]">
                    {t('hybridRecallArchitecture')}
                  </p>
                  <p className="m-0 max-w-4xl text-[15px] leading-[1.62] text-[var(--color-text-secondary)]">
                    {t('hybridRecallDefaults')}
                  </p>
                  <CodeSnippet
                    code={HYBRID_RECALL_CONFIG_SNIPPET}
                    language="typescript"
                    filename="hybrid-recall.ts"
                    className="mt-4"
                  />
                </div>
              </details>
            </>
          )}
        </motion.div>

        {/* Primary Citations & Result Receipts Strip */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.45, delay: 0.22 }}
          className="mb-8 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4 sm:p-5"
        >
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            {t('citationsStripHeading')}
          </div>
          <HorizontalScrollStrip ariaLabel={t('citationsStripHeading')} scrollClassName="pb-1">
            <div className="flex flex-nowrap items-center gap-2.5">
              {PRIMARY_BENCHMARK_CITATIONS.map((citation) => (
                <a
                  key={citation.href}
                  href={citation.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]"
                >
                  <span>{citation.labelKey ? t(citation.labelKey) : citation.label}</span>
                  <ExternalLink className="h-3 w-3 text-[var(--color-text-link)]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </HorizontalScrollStrip>
        </motion.div>

        {/* Footnote */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="mb-10 max-w-4xl text-sm leading-relaxed text-[var(--color-text-muted)]"
        >
          {t('footnote')}
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-wrap gap-3"
        >
          <a
            href={locale === 'en' ? '/evals/' : `/${locale}/evals/`}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--color-text-primary)] px-6 py-3 text-sm font-medium text-[var(--color-background-primary)] transition-all hover:opacity-90"
          >
            {t('ctaEvalsHub')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <a
            href={locale === 'en' ? '/anti-gaslighting/' : `/${locale}/anti-gaslighting/`}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-all hover:border-emerald-400"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden />
            {t('ctaWhatIsGaslighting')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <a
            href={
              locale === 'en'
                ? '/blog/active-false-premise-contradiction-guardrail-agentos/'
                : `/${locale}/blog/active-false-premise-contradiction-guardrail-agentos/`
            }
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-subtle)] px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-all hover:border-[var(--color-border-primary)] hover:bg-[var(--color-background-secondary)]"
          >
            <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden />
            {t('ctaWhyGaslightingHappens')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <a
            href={
              locale === 'en'
                ? '/blog/open-anti-gaslighting-benchmark-ai-agents/'
                : `/${locale}/blog/open-anti-gaslighting-benchmark-ai-agents/`
            }
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-subtle)] px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-all hover:border-[var(--color-border-primary)] hover:bg-[var(--color-background-secondary)]"
          >
            <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden />
            {t('ctaAntiGaslightingBenchmark')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <a
            href={
              locale === 'en'
                ? '/blog/ai-persona-continuity-paraphrase-recall-benchmark/'
                : `/${locale}/blog/ai-persona-continuity-paraphrase-recall-benchmark/`
            }
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-subtle)] px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-all hover:border-[var(--color-border-primary)] hover:bg-[var(--color-background-secondary)]"
          >
            <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden />
            {t('ctaPersonaBenchmark')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <a
            href="https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-subtle)] px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-all hover:border-[var(--color-border-primary)] hover:bg-[var(--color-background-secondary)]"
          >
            {t('ctaBenchmarksPage')}
            <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
          <a
            href="https://agentos.sh/blog/memory-benchmark-transparency-audit/"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-subtle)] px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-all hover:border-[var(--color-border-primary)] hover:bg-[var(--color-background-secondary)]"
          >
            {t('ctaReadAudit')}
            <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
          <a
            href="https://github.com/framerslab/agentos-bench"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-subtle)] px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-all hover:border-[var(--color-border-primary)] hover:bg-[var(--color-background-secondary)]"
          >
            <Github className="h-4 w-4" aria-hidden />
            {t('ctaSeeRunJsons')}
          </a>
        </motion.div>
      </div>
    </section>
  )
}
