import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  Brain,
  Cpu,
  Database,
  ExternalLink,
  Fingerprint,
  Github,
  Layers,
  Radio,
  Shield,
  Workflow,
  Wrench,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { CTASection } from '@/components/sections/cta-section';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'gmiPage' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  const path = '/gmi';
  const url = canonical(locale, path);

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title,
      description,
      url,
      siteName: 'AgentOS',
      locale: locale === 'en' ? 'en_US' : locale,
      images: [
        {
          url: '/img/diagrams/gmi-architecture-blueprint.webp',
          width: 1344,
          height: 756,
          alt: 'AgentOS 7-layer Generalized Mind Instance (GMI) concentric architecture diagram',
        },
      ],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      site: '@framerslab',
      creator: '@framerslab',
      images: ['/img/diagrams/gmi-architecture-blueprint.webp'],
    },
  };
}

const SEVEN_LAYERS = [
  {
    name: '1. LLM Core',
    icon: Cpu,
    badgeClass:
      'bg-amber-500/15 text-amber-800 border-amber-700/25 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/30',
    detail:
      '14 LLM providers (OpenAI, Anthropic, Gemini, Groq, Ollama, OpenRouter, and more) with automatic fallback chains and streaming deltas.',
  },
  {
    name: '2. HEXACO Persona & Mood',
    icon: Fingerprint,
    badgeClass:
      'bg-pink-500/15 text-pink-800 border-pink-700/25 dark:bg-pink-400/15 dark:text-pink-300 dark:border-pink-400/30',
    detail:
      'Six personality dimensions (Honesty-Humility, Emotionality, Extraversion, Agreeableness, Conscientiousness, Openness) plus PAD mood state that modulates encoding, working-memory slots, and response style.',
  },
  {
    name: '3. Cognitive Memory',
    icon: Database,
    badgeClass:
      'bg-cyan-500/15 text-cyan-800 border-cyan-700/25 dark:bg-cyan-400/15 dark:text-cyan-300 dark:border-cyan-400/30',
    detail:
      'When cognitive memory is attached: Ebbinghaus forgetting curves, 7-slot working memory (5–9 via HEXACO), episodic-to-semantic consolidation, MemoryGraph associations (ON by default), and opt-in hybrid SQLite FTS5 + GraphRAG.',
  },
  {
    name: '4. Orchestration',
    icon: Workflow,
    badgeClass:
      'bg-violet-500/15 text-violet-800 border-violet-700/25 dark:bg-violet-400/15 dark:text-violet-300 dark:border-violet-400/30',
    detail:
      'Sequential, parallel, debate, review-loop, hierarchical specialist spawning, and AgentGraph DAGs with checkpoint fork/resume.',
  },
  {
    name: '5. Emergent Forge & Tools',
    icon: Wrench,
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 border-emerald-700/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/30',
    detail:
      'Tiered semantic capability discovery plus runtime JavaScript tool forging vetted by a dual-judge safety and correctness gate.',
  },
  {
    name: '6. Guardrails & Safety',
    icon: Shield,
    badgeClass:
      'bg-orange-500/15 text-orange-800 border-orange-700/25 dark:bg-orange-400/15 dark:text-orange-300 dark:border-orange-400/30',
    detail:
      'Six opt-in packs covering PII redaction, toxicity/NSFW classifiers, grounding checks, topic enforcement, policy rewriting, and static code safety.',
  },
  {
    name: '7. Channels & Sessions',
    icon: Radio,
    badgeClass:
      'bg-sky-500/15 text-sky-800 border-sky-700/25 dark:bg-sky-400/15 dark:text-sky-300 dark:border-sky-400/30',
    detail:
      '37 channel adapters (Discord, Telegram, Slack, WhatsApp, web, voice STT/TTS) unified under per-session GMI lifecycles.',
  },
] as const;

const DEFAULTS_MATRIX = [
  {
    feature: 'Dense vector recall (memory.recall.retrieval)',
    sdk: "ON by default when memory is configured ('dense', 6,400-token budget, no reranker)",
    wilds: 'ON by default (semantic leg inside CompanionMemoryBridge)',
    why: 'Predictable precision across fragmented per-turn traces without requiring a reranker.',
  },
  {
    feature: 'Hybrid lexical search (SQLite FTS5 / BM25 + RRF)',
    sdk: "Opt-in via memory: { recall: { retrieval: 'hybrid' } } (0.7 / 0.3 RRF, rrfK = 60)",
    wilds:
      'ON by default (parallel memory_traces_fts BM25 leg + reserved lexical slots + HyDE + cross-source reranking)',
    why: 'In sweep-82/83, unreranked 60+60+10 hybrid RRF dropped direct delivery from 24/28 to 18/28; SDK keeps dense as the zero-config default.',
  },
  {
    feature: 'MemoryGraph (associative knowledge graph)',
    sdk: 'ON by default when cognitive memory is attached (disabled: false, maxHops: 3, Hebbian rate 0.1, 5% budget). enableGraphActivation scoring weight defaults to false.',
    wilds: 'ON by default via WildsMemoryFacade (CognitiveMemoryManager with graph: {})',
    why: 'Links co-activated episodic and semantic traces with near-zero latency overhead.',
  },
  {
    feature: 'GraphRAGEngine (entity extraction + Louvain communities)',
    sdk: 'Opt-in (undefined by default; configure explicitly for document/world corpora)',
    wilds:
      'ON for world knowledge via WildsGraphRAGService (world base + session overlay, queried as fallback when a recent game session exists and < 2 semantic traces hit)',
    why: 'Adds LLM extraction cost at ingest; valuable for structured worlds and multi-hop lore, unnecessary for single-session chat.',
  },
  {
    feature: 'Stage E typedNetwork (4-network Hindsight + 4-way RRF)',
    sdk: 'Opt-in (undefined by default)',
    wilds: 'Selective / experimental',
    why: 'Separates world facts, experiences, opinions, and observations when full episodic separation is required.',
  },
] as const;

/**
 * Strictly paired 104-question LongMemEval-S Core 5-arm matrix
 * (@framers/agentos@0.21.9, cognition: 'light', embedder text-embedding-3-small).
 * Verified directly against raw JSON across sweeps 21..23, 30..34 (mini),
 * 40..42, 54..58 (gpt-4o), and 45..50, 52..53 (gpt-6.2-sol).
 */
const CORE_104_ROWS = [
  {
    arm: 'K4m — souledAgent(gmi) + cognitive memory',
    mini: '55.8% (58/104)',
    gpt4o: '64.4% (67/104)',
    sol: '82.7% (86/104)',
    solJ2: '81.7% (85/104)',
    medQ: '1,589 ms',
    usd: '$1.3408',
    highlight: true,
  },
  {
    arm: 'K2m — gmi() + cognitive memory',
    mini: '59.6% (62/104)',
    gpt4o: '59.6% (62/104)',
    sol: '73.1% (76/104)',
    solJ2: '73.1% (76/104)',
    medQ: '1,896 ms',
    usd: '$1.4369',
    highlight: false,
  },
  {
    arm: 'K1m — agent() + keyword Memory store',
    mini: '55.8% (58/104)',
    gpt4o: '57.7% (60/104)',
    sol: '63.5% (66/104)',
    solJ2: '65.4% (68/104)',
    medQ: '1,441 ms',
    usd: '$0.4539',
    highlight: false,
  },
  {
    arm: 'K4d — souledAgent(gmi), Soul store (no cognitive memory)',
    mini: '57.7% (60/104)',
    gpt4o: '55.8% (58/104)',
    sol: '63.5% (66/104)',
    solJ2: '65.4% (68/104)',
    medQ: '1,180 ms',
    usd: '$0.4964',
    highlight: false,
  },
  {
    arm: 'K3 — souledAgent(legacy), Soul store',
    mini: '57.7% (60/104)',
    gpt4o: '59.6% (62/104)',
    sol: '61.5% (64/104)',
    solJ2: '64.4% (67/104)',
    medQ: '1,370 ms',
    usd: '$0.4958',
    highlight: false,
  },
] as const;

/**
 * Same-day matched-control hybrid FTS5 mechanism & version-regression sweeps
 * on Batch-0 (n = 30; 28 annotated non-abstention cases + 2 abstention cases),
 * reader gpt-6.2-sol, dual-judged by gpt-4o-2024-08-06 (J1) & gpt-6.2-sol (J2).
 */
const SWEEP82_83_ROWS = [
  {
    row: 'sweep-82 · 0.21.9 · K4m (dense default)',
    backend: 'none (dense 20)',
    j1: '86.7% (26/30)',
    j2: '86.7% (26/30)',
    kappa: '1.000',
    direct: '24 / 28',
    medQ: '1,434 ms',
    usd: '$0.3806',
    highlight: true,
  },
  {
    row: 'sweep-82 · 0.21.9 · K4m-hybrid (unreranked)',
    backend: 'fts5 (60+60+10 RRF)',
    j1: '83.3% (25/30)',
    j2: '80.0% (24/30)',
    kappa: '0.889',
    direct: '18 / 28',
    medQ: '1,282 ms',
    usd: '$0.3760',
    highlight: false,
  },
  {
    row: 'sweep-82 · 0.21.9 · K2m (dense default)',
    backend: 'none (dense 20)',
    j1: '83.3% (25/30)',
    j2: '83.3% (25/30)',
    kappa: '1.000',
    direct: '21 / 28',
    medQ: '1,850 ms',
    usd: '$0.4100',
    highlight: false,
  },
  {
    row: 'sweep-82 · 0.21.9 · K2m-hybrid (unreranked)',
    backend: 'in_process (60+60+10 RRF)',
    j1: '73.3% (22/30)',
    j2: '76.7% (23/30)',
    kappa: '0.911',
    direct: '17 / 28',
    medQ: '1,798 ms',
    usd: '$0.4383',
    highlight: false,
  },
  {
    row: 'sweep-83 · 0.24.3 · K4m (dense default, split)',
    backend: 'none (dense 20)',
    j1: '86.7% (26/30)',
    j2: '86.7% (26/30)',
    kappa: '0.712',
    direct: '24 / 28',
    medQ: '1,408 ms',
    usd: '$0.3934',
    highlight: true,
  },
  {
    row: 'sweep-83 · 0.24.3 · K4m-hybrid (unreranked, split)',
    backend: 'fts5 (60+60+10 RRF)',
    j1: '80.0% (24/30)',
    j2: '80.0% (24/30)',
    kappa: '0.792',
    direct: '18 / 28',
    medQ: '1,318 ms',
    usd: '$0.3869',
    highlight: false,
  },
] as const;

const GMI_CONFIG_CODE = `import { souledAgent } from '@framers/agentos/api/souledAgent';

const mind = await souledAgent({
  name: 'research-assistant',
  provider: 'openai',
  model: 'gpt-6.2-sol',
  soul: './agent-workspace', // directory containing SOUL.md & persona traits
  runtime: 'gmi',            // spawns a Generalized Mind Instance per session
  compile: false,
  memory: {
    embedding: {
      provider: 'openai',
      model: 'text-embedding-3-small',
    },
    recall: {
      budget: { totalTokens: 6400 },
      // 'dense' is the default in @framers/agentos; switch to 'hybrid' to enable
      // SQLite FTS5 + dense Reciprocal Rank Fusion (0.7 / 0.3, rrfK = 60).
      retrieval: 'hybrid',
    },
  },
  maxSteps: 6,
});

// Use a named session so turns are filed to and recalled from per-user memory
const session = mind.session('user-42');
await session.send('I ordered my friend a personalized photo album on April 15.');
const reply = await session.send('When did I order the personalized photo album?');
console.log(reply.text);`;

const RUNTIME_STREAM_CODE = `import { AgentOS, AgentOSResponseChunkType, BUILT_IN_PERSONAS } from '@framers/agentos';

const agentos = await AgentOS.create({
  personas: BUILT_IN_PERSONAS,
});

// Every session on AgentOS.processRequest runs inside a persistent GMI
for await (const chunk of agentos.processRequest({
  userId: 'user-42',
  sessionId: 'research-q1',
  selectedPersonaId: 'v_researcher',
  textInput: 'Summarize what changed since last Tuesday and check open risks.',
})) {
  if (chunk.type === AgentOSResponseChunkType.TEXT_DELTA) {
    process.stdout.write(chunk.textDelta);
  }
}`;

const FAQ_ITEMS = [
  {
    q: 'What is a Generalized Mind Instance (GMI)?',
    a: 'A GMI is the stateful runtime instance AgentOS creates for a session. Unlike a stateless agent() call that sends a system prompt and messages directly to an LLM, a GMI maintains a HEXACO persona, mood state, conversation history, reasoning trace, guardrails, and bounded self-adaptation across turns—and when cognitive memory is attached via a memory config, adds 7-slot working memory, Ebbinghaus decay, and MemoryGraph recall.',
  },
  {
    q: 'Do AgentOS GMIs use hybrid search and GraphRAG by default?',
    a: 'In @framers/agentos, attaching cognitive memory enables MemoryGraph (associative knowledge graph) by default, while memory.recall.retrieval defaults to dense vector search and GraphRAGEngine (entity/relation extraction + Louvain communities) is opt-in. In production on Wilds.ai, hybrid SQLite FTS5 + dense recall (with reserved lexical slots, HyDE, and cross-source reranking) and two-layer GraphRAG world knowledge (when a recent game session exists and < 2 semantic traces hit) are enabled by default.',
  },
  {
    q: 'Why does @framers/agentos default to dense recall when no reranker is configured?',
    a: 'Across both matched-control LongMemEval-S sweeps (sweep-82 on 0.21.9 and sweep-83 on 0.24.3, n = 30 on gpt-6.2-sol), the full unreranked hybrid configuration (60 dense + 60 FTS5 + 10 recency fused with 0.7/0.3 RRF) lowered direct evidence delivery from 24/28 to 18/28 compared with the dense-20 control. Keeping dense as the zero-config SDK default avoids top-25 context dilution when no reranker is configured.',
  },
  {
    q: 'When should I test souledAgent(gmi) vs plain agent()?',
    a: 'In our exploratory n = 104 paired sweep on gpt-6.2-sol, the tested K4m bundle (souledAgent(gmi) + cognitive memory, workspace recall hook, 4-step CoT prompt, read_memory_page tool, and Responses API transport) reached 82.7% vs 73.1% for K2m (exact McNemar p = 0.00195) while costing 14.2% less than gpt-4o K4m. Because those arms differ across four bundled mechanisms on one reasoning model, benchmark your own model tier first—on gpt-4o-mini, K4m fired 36 extra tool calls and trailed K2m (55.8% vs 59.6%).',
  },
] as const;

export default async function GmiPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'gmiPage' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const pageUrl = canonical(locale, '/gmi');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: t('metaTitle'),
        description: t('metaDescription'),
        url: pageUrl,
        image: 'https://agentos.sh/img/diagrams/gmi-architecture-blueprint.webp',
        datePublished: '2026-12-10',
        dateModified: '2026-12-10',
        author: {
          '@type': 'Person',
          name: 'Johnny Dunn',
          url: 'https://johnny.mov',
        },
        publisher: {
          '@type': 'Organization',
          name: 'Framers Lab, Inc.',
          url: 'https://frame.dev',
          logo: {
            '@type': 'ImageObject',
            url: 'https://agentos.sh/icon-256.png',
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(locale, '/') },
          { '@type': 'ListItem', position: 2, name: 'GMIs', item: pageUrl },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero Section */}
      <section className="relative border-b border-[var(--color-border-subtle)] pt-24 pb-14 sm:pt-28 sm:pb-16">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(139,92,246,0.14) 0%, rgba(34,211,238,0.06) 45%, transparent 75%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-[54px] leading-[1.1]">
            {t('heroTitle')}
          </h1>
          <p className="mt-5 max-w-3xl text-[18px] sm:text-[19px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('heroLead')}
          </p>

          <nav
            aria-label="GMI page actions"
            className="mt-7 flex flex-nowrap items-center gap-3 overflow-x-auto pb-1"
          >
            <a
              href="https://docs.agentos.sh/architecture/gmi"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)] px-5 py-2.5 text-[15px] font-semibold text-white border border-white/15 shadow-[0_4px_18px_rgba(109,40,217,0.32)] hover:brightness-110 transition-all"
            >
              <Brain className="h-4 w-4" aria-hidden="true" />
              <span>{t('ctaDocs')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#defaults"
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <Layers className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{t('ctaDefaults')}</span>
            </a>
            <a
              href="#evals"
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <BarChart3 className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{t('ctaEvals')}</span>
            </a>
          </nav>

          {/* Compact single-row scrollable section jump bar */}
          <nav
            aria-label="On this page"
            className="mt-7 flex flex-nowrap items-center gap-x-6 overflow-x-auto pb-1 text-[14.5px] font-medium text-[var(--color-text-secondary)]"
          >
            <a href="#architecture" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
              7-Layer Architecture
            </a>
            <a href="#defaults" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
              Hybrid &amp; GraphRAG Defaults
            </a>
            <a href="#setup" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
              TypeScript Setup
            </a>
            <a href="#evals" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
              LongMemEval-S Results
            </a>
            <a href="#faq" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
              FAQ
            </a>
          </nav>
        </div>
      </section>

      {/* Section 1: 7-Layer GMI Architecture + Visual 1 */}
      <section
        id="architecture"
        className="mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Seven concentric layers inside every GMI
        </h2>
        <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
          A plain <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">agent()</code>{' '}
          call wraps a single LLM request. A GMI wraps the LLM core inside six runtime rings so
          identity, mood, optional cognitive memory, tool forging, guardrails, and channel I/O
          execute in one inspectable turn loop.
        </p>

        <figure className="mt-8 overflow-hidden rounded-2xl border border-slate-300/70 dark:border-white/[0.14] bg-[#040814] shadow-2xl">
          <button
            type="button"
            data-diagram-zoom-trigger
            aria-label="Enlarge 7-layer GMI architecture diagram"
            className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/diagrams/gmi-architecture-blueprint.webp"
              alt="Concentric 7-layer AgentOS Generalized Mind Instance schematic: LLM Core, HEXACO Persona and Mood, Cognitive Memory, Orchestration, Emergent Forge and Tools, Guardrails, and Channels and Sessions"
              width={1344}
              height={756}
              className="h-auto w-full block"
            />
          </button>
          <figcaption className="border-t border-white/10 bg-[#080d1d] px-5 py-3 text-[14px] text-slate-300">
            Click or press Enter to zoom; drag, touch-pan, or use arrow keys to pan. Concentric
            layers execute inward on input (channel → guardrails → memory recall → persona/mood →
            LLM core) and outward on streamed output.
          </figcaption>
        </figure>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SEVEN_LAYERS.map((layer) => {
            const Icon = layer.icon;
            return (
              <div
                key={layer.name}
                className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${layer.badgeClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-[16.5px] font-bold text-[var(--color-text-primary)]">
                    {layer.name}
                  </h3>
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {layer.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Hybrid & GraphRAG Defaults Matrix + Visual 2 */}
      <section
        id="defaults"
        className="scroll-mt-24 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Do GMIs use Hybrid Search and GraphRAG by default?
          </h2>
          <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
            Short answer: <strong>No in the bare SDK, Yes in production on Wilds.ai.</strong> In{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">@framers/agentos</code>,{' '}
            attaching cognitive memory enables <strong>MemoryGraph</strong> associative links by
            default, while{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">retrieval</code>{' '}
            defaults to <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">&apos;dense&apos;</code>{' '}
            and <strong>GraphRAGEngine</strong> is opt-in. On{' '}
            <a
              href="https://wilds.ai"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--color-text-link)] hover:underline"
            >
              Wilds.ai
            </a>
            , our production companion stack enables parallel SQLite FTS5 hybrid search (with
            reserved lexical slots, HyDE, and cross-source reranking) plus two-layer GraphRAG world
            knowledge fallback when a recent game session exists and fewer than two semantic traces
            hit.
          </p>

          <figure className="mt-8 overflow-hidden rounded-2xl border border-slate-300/70 dark:border-white/[0.14] bg-[#040814] shadow-2xl">
            <button
              type="button"
              data-diagram-zoom-trigger
              aria-label="Enlarge GMI hybrid recall and graph pipeline diagram"
              className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/img/diagrams/gmi-hybrid-graph-pipeline.webp"
                alt="AgentOS GMI hybrid recall and graph pipeline showing Dense Vectors (Default ON), SQLite FTS5 BM25 (Hybrid Opt-In, ON in wilds.ai), Episodic Recency, MemoryGraph (Default ON), and GraphRAG Engine (World Overlay ON in wilds.ai) feeding RRF Fusion into a 6,400-token Split Memory Block"
                width={1344}
                height={756}
                loading="lazy"
                className="h-auto w-full block"
              />
            </button>
            <figcaption className="border-t border-white/10 bg-[#080d1d] px-5 py-3 text-[14px] text-slate-300">
              Click or press Enter to zoom; drag, touch-pan, or use arrow keys to pan. Dense
              Vectors and MemoryGraph run by default when cognitive memory is attached; SQLite FTS5
              BM25 is opt-in in @framers/agentos (ON by default in Wilds.ai); the dashed connector
              shows the opt-in GraphRAG Engine world overlay.
            </figcaption>
          </figure>

          <div
            tabIndex={0}
            role="region"
            aria-label="SDK versus Wilds.ai memory defaults table"
            className="mt-8 overflow-x-auto rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            <table className="w-full min-w-[720px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Subsystem
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    @framers/agentos SDK
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Wilds.ai Production
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Engineering Rationale
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {DEFAULTS_MATRIX.map((row) => (
                  <tr key={row.feature} className="align-top">
                    <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--color-text-secondary)]">{row.sdk}</td>
                    <td className="px-4 py-3.5 text-[var(--color-text-secondary)]">{row.wilds}</td>
                    <td className="px-4 py-3.5 text-[var(--color-text-secondary)]">{row.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Verified TypeScript Setup */}
      <section
        id="setup"
        className="mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Configuring a GMI in TypeScript
        </h2>
        <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
          Use <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">souledAgent({'{ runtime: "gmi", memory }'})</code>{' '}
          with a named session (<code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">mind.session(&apos;user-42&apos;)</code>)
          to file and recall per-user cognitive memory with opt-in hybrid SQLite FTS5, or run the
          full multi-session streaming runtime with{' '}
          <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">AgentOS.create()</code>.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6">
          <CodeSnippet
            code={GMI_CONFIG_CODE}
            language="typescript"
            filename="gmi-hybrid-memory.ts"
          />
          <CodeSnippet
            code={RUNTIME_STREAM_CODE}
            language="typescript"
            filename="agentos-gmi-stream.ts"
          />
        </div>
      </section>

      {/* Section 4: Documented Evaluations */}
      <section
        id="evals"
        className="scroll-mt-24 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Documented GMI Evaluations (LongMemEval-S)
          </h2>
          <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
            All results below come from strictly paired exploratory runs in{' '}
            <a
              href="https://github.com/framerslab/agentos-bench"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--color-text-link)] hover:underline"
            >
              framerslab/agentos-bench
            </a>{' '}
            (<code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">cognition: &apos;light&apos;</code>,
            embedder <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">text-embedding-3-small</code>),
            dual-judged from cached answers by{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">gpt-4o-2024-08-06</code>{' '}
            (J1) and <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">gpt-6.2-sol</code> (J2).
          </p>

          {/* Key verified callout cards */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
              <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
                Strictly Paired Core 5-Arm (n = 104)
              </div>
              <div className="brand-gradient-text mt-1 text-4xl font-extrabold tabular-nums">
                82.7%
              </div>
              <p className="mt-2 text-[14.5px] leading-snug text-[var(--color-text-secondary)]">
                K4m on gpt-6.2-sol (86/104, 95% CI [74.3%, 88.8%]). 10–0 over K2m (73.1%, exact
                McNemar p = 0.00195). Strictly dated n = 85: 84.7% vs 76.5% (7–0, p = 0.0156).
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
              <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
                Dual-Judge Agreement (K4m, n = 104)
              </div>
              <div className="brand-gradient-text mt-1 text-4xl font-extrabold tabular-nums">
                99.0%
              </div>
              <p className="mt-2 text-[14.5px] leading-snug text-[var(--color-text-secondary)]">
                103/104 J1/J2 agreement (Cohen&apos;s κ = 0.967) on K4m (gpt-6.2-sol). Row cost
                $1.3408 — 14.2% cheaper than gpt-4o K4m ($1.5620 at 64.4%) while scoring +18.3 pts
                higher.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
              <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
                Direct Evidence Delivery (n = 104)
              </div>
              <div className="brand-gradient-text mt-1 text-4xl font-extrabold tabular-nums">
                74 / 104
              </div>
              <p className="mt-2 text-[14.5px] leading-snug text-[var(--color-text-secondary)]">
                K4m delivered direct evidence on 74/104 questions (74/98 non-abstention) vs 66/104
                for K2m on gpt-4o-mini/gpt-6.2-sol (67/104 on gpt-4o), with an 18% smaller median
                memory block on gpt-6.2-sol (3,910 vs 4,792 tokens).
              </p>
            </div>
          </div>

          {/* Table 1: Core 5-arm paired n=104 */}
          <h3 className="mt-10 text-2xl font-bold">
            1. Core 5-Arm Strictly Paired Sweep Across Three Model Tiers (n = 104)
          </h3>
          <p className="mt-2 text-[15px] text-[var(--color-text-secondary)]">
            Identical 104-question ID set across all 15 configurations on{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1 py-0.5 font-mono text-[14px]">@framers/agentos@0.21.9</code>{' '}
            ($11.10 total compute including J2). J1 shown per tier; J2, median live query latency,
            and J1-inclusive Row USD shown for{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1 py-0.5 font-mono text-[14px]">gpt-6.2-sol</code>.
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-label="Core 5-arm 104-question paired benchmark results table"
            className="mt-4 overflow-x-auto rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            <table className="w-full min-w-[780px] border-collapse text-left text-[15px] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                  <th className="px-4 py-3 font-semibold">Architecture Arm</th>
                  <th className="px-4 py-3 font-semibold">gpt-4o-mini (J1)</th>
                  <th className="px-4 py-3 font-semibold">gpt-4o (J1)</th>
                  <th className="px-4 py-3 font-semibold">gpt-6.2-sol (J1)</th>
                  <th className="px-4 py-3 font-semibold">gpt-6.2-sol (J2)</th>
                  <th className="px-4 py-3 font-semibold">Med Query</th>
                  <th className="px-4 py-3 font-semibold">Row USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {CORE_104_ROWS.map((row) => (
                  <tr
                    key={row.arm}
                    className={
                      row.highlight
                        ? 'bg-violet-500/[0.08] dark:bg-cyan-400/[0.07] font-semibold'
                        : undefined
                    }
                  >
                    <td className="px-4 py-3 text-[var(--color-text-primary)]">{row.arm}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.mini}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.gpt4o}</td>
                    <td className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">
                      {row.sol}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.solJ2}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.medQ}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.usd}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table 2: Matched-control Hybrid FTS5 & Version Check (sweep-82 & sweep-83) */}
          <h3 className="mt-10 text-2xl font-bold">
            2. Matched-Control Hybrid FTS5 &amp; Version Checks (sweep-82 on 0.21.9 · sweep-83 on 0.24.3)
          </h3>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            Same-day matched-control checks on Batch-0 (n = 30; Direct Delivery denominator is the
            28 annotated non-abstention cases) testing{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1 py-0.5 font-mono text-[14px]">retrieval: &apos;hybrid&apos;</code>{' '}
            (unreranked 60+60+10 RRF) vs <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1 py-0.5 font-mono text-[14px]">&apos;dense&apos;</code>{' '}
            across <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1 py-0.5 font-mono text-[14px]">0.21.9</code>{' '}
            (pooled agreement 118/120 = 98.3%, κ = 0.944) and{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1 py-0.5 font-mono text-[14px]">0.24.3</code>{' '}
            (pooled agreement 56/60 = 93.3%, κ = 0.760; AC1 = 0.913 / 0.902):
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-label="Sweep-82 and sweep-83 hybrid FTS5 and version check table"
            className="mt-4 overflow-x-auto rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            <table className="w-full min-w-[820px] border-collapse text-left text-[15px] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                  <th className="px-4 py-3 font-semibold">Sweep · Version · Row</th>
                  <th className="px-4 py-3 font-semibold">Lexical Backend</th>
                  <th className="px-4 py-3 font-semibold">J1 (gpt-4o)</th>
                  <th className="px-4 py-3 font-semibold">J2 (gpt-6.2-sol)</th>
                  <th className="px-4 py-3 font-semibold">κ</th>
                  <th className="px-4 py-3 font-semibold">Direct Delivery</th>
                  <th className="px-4 py-3 font-semibold">Med Query</th>
                  <th className="px-4 py-3 font-semibold">Row USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {SWEEP82_83_ROWS.map((row) => (
                  <tr
                    key={row.row}
                    className={
                      row.highlight
                        ? 'bg-violet-500/[0.08] dark:bg-cyan-400/[0.07] font-semibold'
                        : undefined
                    }
                  >
                    <td className="px-4 py-3 text-[var(--color-text-primary)]">{row.row}</td>
                    <td className="px-4 py-3 font-mono text-[14px] text-[var(--color-text-secondary)]">
                      {row.backend}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">
                      {row.j1}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.j2}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.kappa}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.direct}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.medQ}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">{row.usd}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Transparent methodology & findings box */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-600/30 dark:border-emerald-500/30 bg-emerald-500/[0.06] p-5">
              <div className="flex items-center gap-2 text-[16px] font-bold text-[var(--color-text-primary)]">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>What sweep-82 &amp; sweep-83 replicated</span>
              </div>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                Upgrading <code className="font-mono text-[14px]">0.21.9 → 0.24.3</code> (split
                memory layout default) showed zero regression on dense K4m (26/30 on both; 1–1,
                McNemar p = 1.000). Across both versions, the full unreranked hybrid configuration
                ran SQLite FTS5 in <strong>3 ms median</strong>, beat K2m-hybrid 3–0 on J1 (1–0 on
                J2) in sweep-82, and flipped <code className="font-mono text-[14px]">a3045048</code>{' '}
                (partial → direct, note upstream chronology flag), but lowered direct delivery from{' '}
                <strong>24/28 to 18/28</strong> (3 regressions on 0.21.9; 4 on 0.24.3). Cross-encoder
                reranking and reserved lexical slots (used in Wilds.ai) were not separately tested in
                this sweep.
              </p>
            </div>
            <div className="rounded-xl border border-amber-600/30 dark:border-amber-500/30 bg-amber-500/[0.06] p-5">
              <div className="flex items-center gap-2 text-[16px] font-bold text-[var(--color-text-primary)]">
                <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
                <span>Honest methodology disclosures</span>
              </div>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                On <code className="font-mono text-[14px]">gpt-6.2-sol</code>, K4m differs from K2m
                across four bundled mechanisms (workspace recall hook, 4-step CoT prompt,{' '}
                <code className="font-mono text-[14px]">read_memory_page</code> tool exposure, and
                Responses API transport). On <code className="font-mono text-[14px]">gpt-4o-mini</code>,
                that tool fired 36 extra calls across 22 questions, leaving K4m at 55.8% vs 59.6%
                for K2m. Scripts and runner config live in{' '}
                <a
                  href="https://github.com/framerslab/agentos-bench"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  agentos-bench
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: FAQ */}
      <section
        id="faq"
        className="mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Frequently asked questions about GMIs
        </h2>
        <div className="mt-6 space-y-4">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.q}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 sm:p-6"
            >
              <h3 className="text-[18px] font-bold text-[var(--color-text-primary)]">{item.q}</h3>
              <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
                {item.a}
              </p>
            </div>
          ))}
        </div>

        {/* Single-row scrollable cross-links */}
        <div className="mt-10 flex flex-nowrap items-center gap-3 overflow-x-auto pb-1">
          <a
            href={`${prefix}/features/`}
            className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
          >
            <span>Explore All Features</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="https://docs.agentos.sh/benchmarks/gmi-vs-agent"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
          >
            <span>GMI vs Agent Study Docs</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="https://github.com/framerslab/agentos"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
            <span>framerslab/agentos</span>
          </a>
        </div>
      </section>

      <CTASection />
    </div>
  );
}
