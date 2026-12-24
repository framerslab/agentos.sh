import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  Brain,
  ExternalLink,
  Github,
  Layers,
  BookOpen,
  Sparkles,
  Users,
  ShieldCheck,
  Cpu,
  FlaskConical,
} from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { CTASection } from '@/components/sections/cta-section';
import { GmiInteractiveArchitectureSvg } from '@/components/gmi/GmiInteractiveArchitectureSvg';
import { GmiHybridPipelineSvg } from '@/components/gmi/GmiHybridPipelineSvg';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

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
    keywords: [
      'Generalized Mind Instance',
      'GMI architecture',
      'persistent AI personas',
      'HEXACO AI personality',
      'cognitive agent memory',
      'SOUL.md',
      'PAD affective mood',
      'GraphRAG AI agents',
      'hybrid FTS5 vector memory',
      'TypeScript AI agent runtime',
      'autonomous AI companions',
      'AgentOS',
    ],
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
          alt: 'AgentOS 7-layer Generalized Mind Instance (GMI) cognitive architecture diagram',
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

const PROOF_METRICS = [
  {
    value: '7 Layers',
    labelKey: 'proofLayersLabel',
    detailKey: 'proofLayersDetail',
  },
  {
    value: '97.9%–99.0%',
    labelKey: 'proofPushbackLabel',
    detailKey: 'proofPushbackDetail',
  },
  {
    value: '4.65x Faster',
    labelKey: 'proofBoundedLabel',
    detailKey: 'proofBoundedDetail',
  },
  {
    value: 'Apache 2.0',
    labelKey: 'proofCoreLabel',
    detailKey: 'proofCoreDetail',
  },
] as const;

const PERSONA_PILLARS = [
  {
    icon: Users,
    title: '6-Factor HEXACO Personality (SOUL.md)',
    body: 'Define portable character identities in structured SOUL.md workspaces across Honesty-Humility, Emotionality, Extraversion, Agreeableness, Conscientiousness, and Openness. Traits shape tone, exploration, and working-memory span (5–9 slots).',
  },
  {
    icon: Sparkles,
    title: 'Live Affective Dynamics (PAD Mood)',
    body: 'Every GMI tracks Pleasure, Arousal, and Dominance vectors turn by turn. Emotional state weights memory encoding and retrieval salience while operating inside deterministic safety bounds.',
  },
  {
    icon: ShieldCheck,
    title: 'Bounded Self-Adaptation & Continuity',
    body: 'Personas adapt communication cadence and preferences over multi-week relationships while locking canonical identity facts and boundaries against conversational drift or false premises.',
  },
  {
    icon: Cpu,
    title: 'Model-Agnostic Persistent Identity',
    body: 'Identity files, cognitive memory traces, and associative graphs live in your own SQLite or Postgres database via @framers/sql-storage-adapter. Upgrade frontier or local models across 14 providers while keeping the same mind intact.',
  },
] as const;

const MARKET_USE_CASES = [
  {
    category: 'Interactive Worlds & Companions',
    product: 'Wilds.ai',
    href: 'https://wilds.ai',
    external: true,
    body: 'Characters remember shared history across sessions, pull layered world lore through GraphRAG, and hold consistent voice across text, voice, and live game loops.',
  },
  {
    category: 'Synthetic User & Game Playtesting',
    product: 'Paracosm Digital Twins',
    href: '/blog/paracosm-playtesting-ai-digital-twins/',
    external: false,
    body: 'Deploy cohorts of HEXACO-configured GMIs to simulate a full week of player behavior, surface balance bugs, and score retention friction before launch.',
  },
  {
    category: 'Enterprise Domain Specialists',
    product: 'AgentOS Runtime',
    href: 'https://docs.agentos.sh/architecture/gmi',
    external: true,
    body: 'Ship persistent research, operations, and customer specialists with sandboxed mid-task tool forging, PII redaction guardrails, and full audit trails across Slack, Discord, Web, and Voice.',
  },
] as const;

const MEMORY_CAPABILITIES = [
  {
    subsystem: 'Dense Semantic Recall',
    mechanism: 'Cosine vector retrieval over episodic and semantic memory traces with configurable token budgets.',
    role: 'Surfaces conceptually related memories and paraphrases across multi-session histories.',
  },
  {
    subsystem: 'SQLite FTS5 / BM25 Hybrid Search',
    mechanism: 'Embedded ~3 ms full-text lexical index fused with semantic vectors via Reciprocal Rank Fusion and cross-encoder reranking.',
    role: 'Captures exact names, dates, identifiers, and rare terms alongside semantic context.',
  },
  {
    subsystem: 'Associative MemoryGraph',
    mechanism: 'Local 3-hop Hebbian co-activation graph with spreading activation and Ebbinghaus stability curves.',
    role: 'Connects recurring people, places, and events automatically as conversations evolve.',
  },
  {
    subsystem: 'GraphRAG Engine',
    mechanism: 'Entity extraction, typed relationship graphs, and hierarchical Louvain community summaries.',
    role: 'Enables multi-hop reasoning across structured game worlds, lore, and enterprise document corpora.',
  },
  {
    subsystem: 'Cognitive Consolidation & Working Memory',
    mechanism: '7-slot working memory, episodic-to-semantic consolidation, reconsolidation, and retrieval-induced forgetting.',
    role: 'Keeps long-running persona context fresh, coherent, and bounded inside predictable prompt budgets.',
  },
] as const;

const SIZING_TIERS = [
  {
    tierKey: 'sizingTier1Name',
    budgetKey: 'sizingTier1Budget',
    configKey: 'sizingTier1Config',
    stackKey: 'sizingTier1Stack',
    bestForKey: 'sizingTier1BestFor',
    highlight: false,
  },
  {
    tierKey: 'sizingTier2Name',
    budgetKey: 'sizingTier2Budget',
    configKey: 'sizingTier2Config',
    stackKey: 'sizingTier2Stack',
    bestForKey: 'sizingTier2BestFor',
    highlight: true,
  },
  {
    tierKey: 'sizingTier3Name',
    budgetKey: 'sizingTier3Budget',
    configKey: 'sizingTier3Config',
    stackKey: 'sizingTier3Stack',
    bestForKey: 'sizingTier3BestFor',
    highlight: false,
  },
] as const;

const GMI_CONFIG_CODE = `import { souledAgent } from '@framers/agentos/api/souledAgent';

const mind = await souledAgent({
  name: 'research-analyst',
  provider: 'openai',
  model: 'gpt-6.2-sol',
  soul: './agent-workspace', // SOUL.md identity, HEXACO traits, and boundaries
  runtime: 'gmi',            // spawns a persistent Generalized Mind Instance per session
  // PremiseContradictionGuardrail is enabled by default on gmi() and cognitive-memory
  // souledAgent() (set premiseGuard: false to opt out).
  memory: {
    embedding: {
      provider: 'openai',
      model: 'text-embedding-3-small',
    },
    recall: {
      budget: { totalTokens: 6400 },
      retrieval: 'dense',
    },
  },
  maxSteps: 6,
});

const session = mind.session('user-42');
await session.send(
  'Our Q2 infrastructure priorities are keeping p95 recall under 200 ms and migrating vector indexes to Postgres.',
);
const reply = await session.send('What priorities did we set for Q2 infrastructure?');
console.log(reply.text);`;

const RUNTIME_STREAM_CODE = `import { AgentOS, AgentOSResponseChunkType, BUILT_IN_PERSONAS } from '@framers/agentos';

const agentos = await AgentOS.create({
  personas: BUILT_IN_PERSONAS,
});

for await (const chunk of agentos.processRequest({
  userId: 'user-42',
  sessionId: 'strategy-brief',
  selectedPersonaId: 'v_researcher',
  textInput: 'Synthesize customer feedback from last week and outline next actions.',
})) {
  if (chunk.type === AgentOSResponseChunkType.TEXT_DELTA) {
    process.stdout.write(chunk.textDelta);
  }
}`;

const FAQ_ITEMS = [
  {
    q: 'What is a Generalized Mind Instance (GMI)?',
    a: 'A Generalized Mind Instance (GMI) is the persistent cognitive runtime unit AgentOS creates for an agent session. It wraps a model-agnostic LLM core inside six runtime layers covering HEXACO personality (SOUL.md), live affective PAD mood, multi-tier cognitive memory, hierarchical orchestration, sandboxed tool forging, guardrails, and 37 channel adapters.',
  },
  {
    q: 'How do GMIs keep AI personas consistent across long-running sessions?',
    a: 'Each GMI binds canonical identity facts, voice rules, and HEXACO traits in a portable SOUL.md workspace while storing episodic and semantic memories in your own SQLite or Postgres database. Bounded adaptation lets personas evolve naturally with returning users while preserving core facts, boundaries, and voice across session breaks.',
  },
  {
    q: 'How do Hybrid Search and GraphRAG work inside a GMI?',
    a: 'AgentOS composes modular retrieval lanes that scale with your workload: dense semantic vectors and a 3-hop associative MemoryGraph for low-latency local recall, embedded SQLite FTS5 BM25 hybrid search with cross-encoder reranking for exact names and dates, and GraphRAGEngine entity and Louvain community graphs for rich world lore and multi-document knowledge.',
  },
  {
    q: 'Where are AgentOS GMIs running in production today?',
    a: 'AgentOS GMIs run in production on Wilds.ai to power persistent interactive companions with hybrid retrieval and two-layer GraphRAG world lore, and in Paracosm to run cohorts of HEXACO digital twins that playtest games and simulate user behavior.',
  },
  {
    q: 'When will the formal GMI technical research paper be published?',
    a: 'Framers Lab is preparing a formal technical paper on Generalized Mind Instances covering cognitive architecture, hybrid and GraphRAG memory retrieval, bounded 500-session recall, and anti-sycophancy evaluations, scheduled for release in 2027 alongside reproducible Apache-2.0 benchmarks in agentos-bench.',
  },
] as const;

export default async function GmiPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'gmiPage' });
  const tFooter = await getTranslations({ locale: locale as Locale, namespace: 'footer' });
  const tNav = await getTranslations({ locale: locale as Locale, namespace: 'nav' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const pageUrl = canonical(locale, '/gmi');
  const faqItems = [
    ...FAQ_ITEMS.slice(0, 4),
    { q: t('faqGuardrailQ'), a: t('faqGuardrailA') },
    FAQ_ITEMS[4],
  ];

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
        dateModified: '2026-12-24',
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
        '@type': 'SoftwareApplication',
        name: 'AgentOS Generalized Mind Instances (GMIs)',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Cross-platform (Node.js / TypeScript)',
        license: 'https://opensource.org/licenses/Apache-2.0',
        url: pageUrl,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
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
        mainEntity: faqItems.map((item) => ({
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
              'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(139,92,246,0.16) 0%, rgba(34,211,238,0.08) 45%, transparent 75%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-[54px] leading-[1.08]">
            {t('heroTitle')}
          </h1>
          <p className="mt-5 max-w-3xl text-[18px] sm:text-[19px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('heroLead')}
          </p>

          <div className="mt-7">
            <HorizontalScrollStrip ariaLabel="GMI page actions" scrollClassName="pb-1">
              <div className="flex flex-nowrap items-center gap-3">
                <a
                  href="https://docs.agentos.sh/features/personas"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)] px-5 py-2.5 text-[15px] font-semibold text-white border border-white/15 shadow-[0_4px_18px_rgba(109,40,217,0.32)] hover:brightness-110 transition-all"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ctaDefaults')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/anti-gaslighting/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-emerald-400 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                  <span>{t('navGuardrails')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/evals/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaEvals')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/blog/ai-persona-continuity-paraphrase-recall-benchmark/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <FlaskConical className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaPersonaBenchmark')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://docs.agentos.sh/architecture/gmi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <Brain className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaDocs')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </HorizontalScrollStrip>
          </div>

          {/* Single-row scrollable section jump bar */}
          <div className="mt-7">
            <HorizontalScrollStrip ariaLabel="GMI section navigation" scrollClassName="pb-1">
              <nav
                aria-label="On this page"
                className="flex flex-nowrap items-center gap-x-6 text-[14.5px] font-medium text-[var(--color-text-secondary)]"
              >
                <a href="#personas" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                  {t('navPersonas')}
                </a>
                <a href="#architecture" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                  {t('navArchitecture')}
                </a>
                <a href="#memory" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                  {t('navMemory')}
                </a>
                <a href="#sizing" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                  {t('navSizing')}
                </a>
                <a href="#setup" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                  {t('navSetup')}
                </a>
                <a href="#research" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                  {t('navResearch')}
                </a>
                <a href="#faq" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                  {t('navFaq')}
                </a>
              </nav>
            </HorizontalScrollStrip>
          </div>

          {/* Ecosystem Proof Strip */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROOF_METRICS.map((item) => (
              <div
                key={item.labelKey}
                className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-4 sm:p-5"
              >
                <div className="brand-gradient-text text-2xl font-extrabold tracking-tight">
                  {item.value}
                </div>
                <div className="mt-1 text-[15px] font-bold text-[var(--color-text-primary)]">
                  {t(item.labelKey)}
                </div>
                <p className="mt-1.5 text-[14px] leading-snug text-[var(--color-text-secondary)]">
                  {t(item.detailKey)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 1: Persistent AI Personas & Market Applications */}
      <section
        id="personas"
        className="mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('personasHeading')}
        </h2>
        <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
          {t('personasLead')}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {PERSONA_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-[var(--color-text-link)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-[18px] font-bold text-[var(--color-text-primary)]">
                    {pillar.title}
                  </h3>
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {pillar.body}
                </p>
              </div>
            );
          })}
        </div>

        {/* Production Ecosystem Applications */}
        <h3 className="mt-12 text-2xl font-bold text-[var(--color-text-primary)]">
          {t('ecosystemHeading')}
        </h3>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          {MARKET_USE_CASES.map((uc) => (
            <div
              key={uc.category}
              className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-5"
            >
              <div>
                <div className="text-[13px] font-semibold uppercase tracking-wider text-[var(--color-text-link)]">
                  {uc.category}
                </div>
                <h4 className="mt-1.5 text-[18px] font-bold text-[var(--color-text-primary)]">
                  {uc.product}
                </h4>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  {uc.body}
                </p>
              </div>
              <a
                href={uc.external ? uc.href : `${prefix}${uc.href}`}
                target={uc.external ? '_blank' : undefined}
                rel={uc.external ? 'noopener noreferrer' : undefined}
                className="mt-4 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('explorePrefix')} {uc.product}</span>
                {uc.external ? (
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                )}
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: 7-Layer GMI Architecture */}
      <section
        id="architecture"
        className="scroll-mt-24 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('archHeading')}
          </h2>
          <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('archLead')}
          </p>

          <GmiInteractiveArchitectureSvg initialLayer="personality" showLayerCards />
        </div>
      </section>

      {/* Section 3: Cognitive Memory Architecture & Companion Guardrail / Eval Cross-Links */}
      <section
        id="memory"
        className="mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('memoryHeading')}
        </h2>
        <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
          AgentOS pairs eight research-backed cognitive mechanisms (Ebbinghaus decay, 7-slot working
          memory, reconsolidation, retrieval-induced forgetting, and associative MemoryGraph links)
          with modular retrieval lanes. Start with fast local semantic recall, add embedded SQLite
          FTS5 hybrid search and cross-encoder reranking for exact names and dates, or activate
          full entity and Louvain community GraphRAG as deployed on{' '}
          <a
            href="https://wilds.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--color-text-link)] hover:underline"
          >
            Wilds.ai
          </a>
          .
        </p>

        <GmiHybridPipelineSvg />

        <div className="mt-8">
          <HorizontalScrollStrip
            ariaLabel="Cognitive memory architecture subsystems table"
            scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
          >
            <table className="w-full min-w-[680px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Memory Subsystem
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Core Mechanism
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Production Role
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {MEMORY_CAPABILITIES.map((row) => (
                  <tr key={row.subsystem} className="align-top">
                    <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                      {row.subsystem}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--color-text-secondary)]">
                      {row.mechanism}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--color-text-secondary)]">{row.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </HorizontalScrollStrip>
        </div>

        {/* Focused Cross-Link Cards to Dedicated Guardrail & Evals Pages */}
        <div id="guardrails" className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 scroll-mt-28">
          <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/35 bg-[linear-gradient(155deg,rgba(16,185,129,0.08)_0%,rgba(14,116,144,0.05)_100%)] p-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{tFooter('antiGaslighting')}</span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-[var(--color-text-primary)]">
                {t('guardrailsHeading')}
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('guardrailsLead')}
              </p>
            </div>
            <div className="mt-5">
              <a
                href={`${prefix}/anti-gaslighting/`}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#059669_0%,#0e7490_60%,#6d28d9_100%)] px-4 py-2 text-[14.5px] font-semibold text-white hover:brightness-110 transition-all"
              >
                <span>{t('guardrailCtaDocs')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div
            id="research"
            className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 scroll-mt-28"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[var(--color-text-link)]">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                <span>{tFooter('evals')}</span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-[var(--color-text-primary)]">
                {t('paperTitle')}
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('paperSummary')}
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={`${prefix}/evals/#sizing`}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[14.5px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
              >
                <span>{t('ctaEvals')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={`${prefix}/blog/ai-persona-continuity-paraphrase-recall-benchmark/`}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[14.5px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
              >
                <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                <span>{t('ctaPersonaBenchmark')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[14px] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>{t('ctaPersonaHarness')}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: 3-Tier GMI Production Sizing Ladder */}
      <section
        id="sizing"
        className="scroll-mt-24 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('sizingLadderHeading')}
          </h2>
          <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('sizingLadderLead')}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {SIZING_TIERS.map((item) => (
              <div
                key={item.tierKey}
                className={`flex flex-col justify-between rounded-2xl border p-5 sm:p-6 ${
                  item.highlight
                    ? 'border-emerald-500/45 bg-[linear-gradient(160deg,rgba(16,185,129,0.09)_0%,rgba(14,116,144,0.06)_100%)] shadow-lg'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-card)]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[19px] font-bold text-[var(--color-text-primary)]">
                      {t(item.tierKey)}
                    </h3>
                    <span className="brand-gradient-text text-[17px] font-extrabold tracking-tight">
                      {t(item.budgetKey)}
                    </span>
                  </div>
                  <div className="mt-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-3 py-2 font-mono text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                    {t(item.configKey)}
                  </div>
                  <p className="mt-3 text-[14.5px] font-semibold text-[var(--color-text-link)]">
                    {t(item.stackKey)}
                  </p>
                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t(item.bestForKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: TypeScript SDK Quickstart */}
      <section
        id="setup"
        className="mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('setupHeading')}
        </h2>
        <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
          Launch a stateful persona with{' '}
          <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">
            souledAgent({'{ runtime: "gmi", memory }'})
          </code>{' '}
          and named user sessions, or run multi-persona streaming orchestration directly through{' '}
          <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">
            AgentOS.create()
          </code>
          .
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6">
          <CodeSnippet
            code={GMI_CONFIG_CODE}
            language="typescript"
            filename="persistent-gmi-persona.ts"
          />
          <CodeSnippet
            code={RUNTIME_STREAM_CODE}
            language="typescript"
            filename="agentos-gmi-stream.ts"
          />
        </div>
      </section>

      {/* Section 6: FAQ */}
      <section
        id="faq"
        className="scroll-mt-24 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('faqHeading')}
          </h2>
          <div className="mt-6 space-y-4">
            {faqItems.map((item) => (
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

          <div className="mt-10">
            <HorizontalScrollStrip ariaLabel={t('navArchitecture')} scrollClassName="pb-1">
              <div className="flex flex-nowrap items-center gap-3">
                <a
                  href={`${prefix}/anti-gaslighting/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-emerald-400 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                  <span>{tFooter('antiGaslighting')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/features/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <Layers className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{tNav('features')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://docs.agentos.sh/architecture/gmi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <span>{t('ctaDocs')}</span>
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
            </HorizontalScrollStrip>
          </div>
        </div>
      </section>

      <CTASection />
    </div>
  );
}
