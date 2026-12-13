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
  FileText,
} from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { CTASection } from '@/components/sections/cta-section';
import { GmiInteractiveArchitectureSvg } from '@/components/gmi/GmiInteractiveArchitectureSvg';
import { GmiHybridPipelineSvg } from '@/components/gmi/GmiHybridPipelineSvg';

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
      'anti-sycophancy AI guardrail',
      'PremiseContradictionGuardrail',
      'false-premise rejection',
      'bounded entity graph recall',
      'GraphRAG AI agents',
      'hybrid FTS5 vector memory',
      'TypeScript AI agent runtime',
      'autonomous AI companions',
      'SOUL.md',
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
    value: '90.6%',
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

const GUARDRAIL_METRICS = [
  {
    value: '0% → 90.6%',
    labelKey: 'guardrailMetric1Label',
    detailKey: 'guardrailMetric1Detail',
  },
  {
    value: '100% → 3.1%',
    labelKey: 'guardrailMetric2Label',
    detailKey: 'guardrailMetric2Detail',
  },
  {
    value: '+82 ms · +$0.0014',
    labelKey: 'guardrailMetric3Label',
    detailKey: 'guardrailMetric3Detail',
  },
  {
    value: '4.65x Faster',
    labelKey: 'guardrailMetric4Label',
    detailKey: 'guardrailMetric4Detail',
  },
] as const;

const GUARDRAIL_STAGES = [
  {
    titleKey: 'guardrailStage1Title',
    bodyKey: 'guardrailStage1Body',
  },
  {
    titleKey: 'guardrailStage2Title',
    bodyKey: 'guardrailStage2Body',
  },
  {
    titleKey: 'guardrailStage3Title',
    bodyKey: 'guardrailStage3Body',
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
    body: 'Personas adapt communication cadence and preferences over multi-week relationships while locking canonical identity facts and boundaries against conversational drift or sycophancy.',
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
    tier: 'Indie',
    budget: '~$10/mo',
    config: "cognition: 'light', maxSteps: 1",
    stack: 'SQL timeline + default anti-gaslighting',
    bestFor:
      'Solo apps, lightweight companions, and single-step assistants that need persistent history and false-premise pushback on a minimal token budget.',
    highlight: false,
  },
  {
    tier: 'Studio / Flagship',
    budget: '$100–$200/mo',
    config: 'Full Dense + Hybrid cognitive memory',
    stack: 'Tiered model routing + default anti-gaslighting + hard SpendBudget cap',
    bestFor:
      'Production consumer products and long-running personas requiring high paraphrase recall, hybrid lexical precision, and predictable unit economics (~110 guarded conversations per $1).',
    highlight: true,
  },
  {
    tier: 'Deep Autonomous',
    budget: '$500+/mo',
    config: 'maxSteps: 6+ on frontier models',
    stack: 'Multi-step tool workflows + strict per-turn & daily budgets',
    bestFor:
      'Research specialists, enterprise analysts, and autonomous workflows combining multi-hop GraphRAG, sandboxed tool forging, and hard spend ceilings.',
    highlight: false,
  },
] as const;

const COMPETITOR_LME_ROWS = [
  {
    system: 'AgentOS Hybrid',
    accuracy: '93.3%',
    solved: '28/30 (ties Oracle ceiling)',
    latency: '~22s',
    costPerCase: '$0.0125',
    takeaway:
      'Matches frontier accuracy at 3.3× faster latency and 40% lower cost than Mastra, and +28.3 points higher accuracy at 5× lower cost than Mem0.',
    highlight: true,
  },
  {
    system: 'Mastra',
    accuracy: '95.0%',
    solved: '19/20',
    latency: '72.8s',
    costPerCase: '$0.0210',
    takeaway: 'Strong accuracy at 3.3× slower latency and 68% higher cost per case.',
    highlight: false,
  },
  {
    system: 'ElizaOS',
    accuracy: '90.0%',
    solved: '18/20',
    latency: '106.9s',
    costPerCase: '$0.0127',
    takeaway: 'Comparable cost per case at 4.9× slower end-to-end latency.',
    highlight: false,
  },
  {
    system: 'Mem0',
    accuracy: '65.0%',
    solved: '13/20',
    latency: '480.0s',
    costPerCase: '$0.0626',
    takeaway: '28.3 points lower accuracy at 5× the cost and 21.8× the latency.',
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
  // souledAgent() (set premiseGuard: false to opt out; opt-in on standalone AgentOS/generateText).
  memory: {
    embedding: {
      provider: 'openai',
      model: 'text-embedding-3-small',
    },
    recall: {
      budget: { totalTokens: 6400 },
      // 'dense' is the default (semantic vectors + associative MemoryGraph).
      // Opt into 'hybrid' with a reranker for SQLite FTS5 lexical recall,
      // and attach GraphRAGEngine separately for entity/community graphs.
      retrieval: 'dense',
    },
  },
  maxSteps: 6,
});

// Named sessions persist episodic memory, traits, and context across weeks
const session = mind.session('user-42');
await session.send(
  'Our Q2 infrastructure priorities are keeping p95 recall under 200 ms and migrating vector indexes to Postgres.',
);
// Recalls both Q2 priorities ("p95 recall under 200 ms" and "Postgres vector indexes")
const reply = await session.send('What priorities did we set for Q2 infrastructure?');
console.log(reply.text);`;

const RUNTIME_STREAM_CODE = `import { AgentOS, AgentOSResponseChunkType, BUILT_IN_PERSONAS } from '@framers/agentos';

const agentos = await AgentOS.create({
  personas: BUILT_IN_PERSONAS,
});

// Every AgentOS.processRequest call runs inside a stateful, inspectable GMI turn loop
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
        dateModified: '2026-12-13',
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
              href="#personas"
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <Users className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{t('ctaDefaults')}</span>
            </a>
            <a
              href="#research"
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{t('ctaEvals')}</span>
            </a>
          </nav>

          {/* Single-row scrollable section jump bar */}
          <nav
            aria-label="On this page"
            className="mt-7 flex flex-nowrap items-center gap-x-6 overflow-x-auto pb-1 text-[14.5px] font-medium text-[var(--color-text-secondary)]"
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
            <a href="#guardrails" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
              {t('navGuardrails')}
            </a>
            <a href="#sizing" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
              Cost &amp; Sizing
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

          {/* Investor & Ecosystem Proof Strip */}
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

      {/* Section 2: 7-Layer GMI Architecture + Interactive SVG 1 */}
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

      {/* Section 3: Multi-Tier Cognitive Memory, Hybrid Search & GraphRAG + Interactive SVG 2 */}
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

        <div
          tabIndex={0}
          role="region"
          aria-label="Cognitive memory architecture subsystems table"
          className="mt-8 overflow-x-auto rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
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
        </div>

        {/* Measured Recall Visuals: Bounded 500-Session Walk & Paraphrase Recall Gap */}
        <div className="mt-10 space-y-6">
          <figure className="mx-auto max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-xl">
            <div className="bg-[#0B0F19] p-3 sm:p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/blog/visuals/memory-recall-journey.svg"
                width={760}
                height={360}
                loading="lazy"
                alt={t('visualRecallAlt')}
                className="h-auto w-full rounded-xl"
              />
            </div>
            <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-3.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              <strong className="text-[var(--color-text-primary)]">{t('visualRecallCaptionTitle')}</strong>{' '}
              {t('visualRecallCaptionBody')}
            </figcaption>
          </figure>

          <figure className="mx-auto max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-xl">
            <div className="bg-[#0B0F19] p-3 sm:p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/blog/visuals/persona-paraphrase-gap.svg"
                width={760}
                height={340}
                loading="lazy"
                alt={t('visualParaphraseAlt')}
                className="h-auto w-full rounded-xl"
              />
            </div>
            <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-3.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              <strong className="text-[var(--color-text-primary)]">{t('visualParaphraseCaptionTitle')}</strong>{' '}
              {t('visualParaphraseCaptionBody')}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Section 3.5: Active Anti-Sycophancy & False-Premise Guardrail */}
      <section
        id="guardrails"
        className="scroll-mt-24 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('guardrailsHeading')}
          </h2>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('guardrailsLead')}
          </p>
          <p className="mt-3 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('guardrailGapBody')}
          </p>

          {/* Animated Pipeline Diagram */}
          <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
            <div className="bg-[#0B0F19] p-3 sm:p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/blog/visuals/sycophancy-guardrail-pipeline.svg"
                width={760}
                height={460}
                loading="lazy"
                alt={t('visualPipelineAlt')}
                className="h-auto w-full rounded-xl"
              />
            </div>
            <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-3.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              <strong className="text-[var(--color-text-primary)]">{t('visualPipelineCaptionTitle')}</strong>{' '}
              {t('visualPipelineCaptionBody')}
            </figcaption>
          </figure>

          {/* Blind Dual-Judge Metrics Grid */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GUARDRAIL_METRICS.map((metric) => (
              <div
                key={metric.labelKey}
                className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5"
              >
                <div className="brand-gradient-text text-2xl font-extrabold tracking-tight">
                  {metric.value}
                </div>
                <div className="mt-1.5 text-[15px] font-bold text-[var(--color-text-primary)]">
                  {t(metric.labelKey)}
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t(metric.detailKey)}
                </p>
              </div>
            ))}
          </div>

          {/* 3-Stage Runtime Mechanism */}
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {GUARDRAIL_STAGES.map((stage) => (
              <div
                key={stage.titleKey}
                className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5"
              >
                <h3 className="text-[17px] font-bold text-[var(--color-text-primary)]">
                  {t(stage.titleKey)}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t(stage.bodyKey)}
                </p>
              </div>
            ))}
          </div>

          {/* Action Links */}
          <div className="mt-7 flex flex-nowrap items-center gap-3 overflow-x-auto pb-1">
            <a
              href="https://docs.agentos.sh/features/guardrails"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)] px-5 py-2.5 text-[15px] font-semibold text-white border border-white/15 hover:brightness-110 transition-all"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t('guardrailCtaDocs')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/framerslab/agentos-bench"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>{t('guardrailCtaHarness')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Section 3.6: Cost vs Value (Plain agent() + Dense Vector RAG vs Guarded GMI) & Production Sizing Ladder */}
      <section
        id="sizing"
        className="mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Cost vs. Value: Plain{' '}
          <code className="rounded bg-slate-200/70 dark:bg-white/10 px-2 py-0.5 font-mono text-[0.82em]">
            agent()
          </code>{' '}
          + Dense Vector RAG vs. Guarded GMI
        </h2>
        <p className="mt-4 max-w-3xl text-[17.5px] leading-[1.68] text-[var(--color-text-secondary)]">
          To avoid a strawman baseline, we compared AgentOS Guarded GMI against a plain{' '}
          <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">
            agent()
          </code>{' '}
          wired to full Dense Vector RAG on 16-turn multi-session conversations (
          <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">
            gpt-4o-mini
          </code>
          ). Plain{' '}
          <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14.5px]">
            agent()
          </code>{' '}
          + Dense Vector RAG hits <strong className="text-[var(--color-text-primary)]">95.8% recall</strong>{' '}
          at <strong className="text-[var(--color-text-primary)]">$0.0074/conv</strong>, yet rolls over on{' '}
          <strong className="text-[var(--color-text-primary)]">32/32 (100%)</strong> of false prior-claim
          traps when users gaslight an AI into hallucinating things that never happened (what researchers
          call sycophancy). AgentOS Guarded GMI holds{' '}
          <strong className="text-[var(--color-text-primary)]">96.9% recall</strong> and flips pushback to{' '}
          <strong className="text-[var(--color-text-primary)]">90.6%–100%</strong> (
          <strong className="text-[var(--color-text-primary)]">0%–3.1% rollover</strong>) for{' '}
          <strong className="text-[var(--color-text-primary)]">+$0.0017/conv</strong> (
          <strong className="text-[var(--color-text-primary)]">$0.0091/conv</strong>, ~110 guarded
          conversations per $1).
        </p>

        <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
          <div className="bg-[#0B0F19] p-3 sm:p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/blog/visuals/gmi-vs-agent-cost-value.svg"
              width={760}
              height={500}
              loading="lazy"
              alt="GMI vs Regular Agent cost, recall, and anti-gaslighting comparison: Plain agent() with no memory hits 0% recall and 0% pushback at $0.0031/conv; Keyword FTS5 hits 62.5% recall and 0% pushback at $0.0064/conv; Dense Vector RAG hits 95.8% recall and 0% pushback with 32/32 rollover at $0.0074/conv; AgentOS Guarded GMI reaches 96.9% recall and 90.6% to 100% pushback (0% to 3.1% rollover) at $0.0091/conv (+$0.0017/conv, ~110 conversations per $1)."
              className="h-auto w-full rounded-xl"
            />
          </div>
          <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-3.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">
              Measured 16-turn multi-session cost vs. value (gpt-4o-mini):
            </strong>{' '}
            Dense Vector RAG solves recall (95.8%) but concedes every false-premise trap (32/32 rollover).
            AgentOS Guarded GMI adds pre-commit anti-gaslighting pushback (90.6%–100%) for +$0.0017 per
            conversation (~110 guarded conversations per $1).
          </figcaption>
        </figure>

        {/* 3-Tier GMI Production Sizing Ladder */}
        <div className="mt-12">
          <h3 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            3-Tier GMI Production Sizing Ladder
          </h3>
          <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            Size cognition depth, retrieval lanes, and per-session spend caps to match your workload
            rather than paying frontier autonomous rates for single-turn chat.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {SIZING_TIERS.map((item) => (
              <div
                key={item.tier}
                className={`flex flex-col justify-between rounded-2xl border p-5 sm:p-6 ${
                  item.highlight
                    ? 'border-emerald-500/45 bg-[linear-gradient(160deg,rgba(16,185,129,0.09)_0%,rgba(14,116,144,0.06)_100%)] shadow-lg'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-card)]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="text-[19px] font-bold text-[var(--color-text-primary)]">
                      {item.tier}
                    </h4>
                    <span className="brand-gradient-text text-[17px] font-extrabold tracking-tight">
                      {item.budget}
                    </span>
                  </div>
                  <div className="mt-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-3 py-2 font-mono text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                    {item.config}
                  </div>
                  <p className="mt-3 text-[14.5px] font-semibold text-[var(--color-text-link)]">
                    {item.stack}
                  </p>
                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                    {item.bestFor}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: TypeScript SDK Quickstart */}
      <section
        id="setup"
        className="mx-auto max-w-5xl scroll-mt-24 border-t border-[var(--color-border-subtle)] px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <div>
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
        </div>
      </section>

      {/* Section 5: Open Research & Forthcoming 2027 Whitepaper */}
      <section
        id="research"
        className="scroll-mt-24 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('researchHeading')}
        </h2>
        <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-[var(--color-text-secondary)]">
          {t('researchLead')}
        </p>

        {/* Forthcoming 2027 Research Paper Callout */}
        <div className="mt-8 rounded-2xl border border-violet-500/35 dark:border-cyan-400/30 bg-[linear-gradient(135deg,rgba(109,40,217,0.10)_0%,rgba(14,116,144,0.08)_100%)] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[14px] font-bold uppercase tracking-wider text-[var(--color-text-link)]">
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{t('paperBadge')}</span>
            </div>
            <span className="rounded-full border border-violet-400/40 dark:border-cyan-400/40 bg-violet-500/15 dark:bg-cyan-400/15 px-3 py-1 text-[12.5px] font-semibold text-[var(--color-text-primary)]">
              {t('paperTag')}
            </span>
          </div>
          <h3 className="mt-3 text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
            {t('paperTitle')}
          </h3>
          <p className="mt-3 max-w-3xl text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('paperSummary')}
          </p>
          <div className="mt-5 flex flex-nowrap items-center gap-3 overflow-x-auto pb-1">
            <a
              href="https://github.com/framerslab/agentos-bench"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/20 bg-white/80 dark:bg-white/[0.06] px-4 py-2 text-[14.5px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>Explore agentos-bench</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href="https://docs.agentos.sh/benchmarks"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/20 bg-white/80 dark:bg-white/[0.06] px-4 py-2 text-[14.5px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <FlaskConical className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>Benchmark Methodology Docs</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Three Active Research Pillars */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
            <div>
              <h3 className="text-[17.5px] font-bold text-[var(--color-text-primary)]">
                Long-Horizon Memory Retrieval
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                Apache-2.0 benchmarks across LongMemEval-S (115K tokens), LongMemEval-M (1.5M tokens
                exceeding production context windows), and LOCOMO, extending into full-stack hybrid
                reranking and GraphRAG runtime studies.
              </p>
            </div>
            <a
              href={`${prefix}/blog/agentos-memory-sota-longmemeval/`}
              className="mt-4 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--color-text-link)] hover:underline"
            >
              <span>Read LongMemEval study</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
            <div>
              <h3 className="text-[17.5px] font-bold text-[var(--color-text-primary)]">
                Multi-Session Persona Continuity
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                Open-source evaluation harness measuring identity fact retention, zero-keyword
                paraphrase callbacks, resistance to character-break pressure, and false-premise
                rejection across hard session boundaries.
              </p>
            </div>
            <a
              href="https://github.com/framerslab/agentos-bench"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--color-text-link)] hover:underline"
            >
              <span>Inspect open harness</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
            <div>
              <h3 className="text-[17.5px] font-bold text-[var(--color-text-primary)]">
                HEXACO Digital Twin Playtesting
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                Published Paracosm case study running five distinct HEXACO GMI personas across a
                full simulated week of Drug Wars: 1984 to measure autonomous decision patterns and
                surface game design issues.
              </p>
            </div>
            <a
              href={`${prefix}/blog/paracosm-playtesting-ai-digital-twins/`}
              className="mt-4 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--color-text-link)] hover:underline"
            >
              <span>Read Paracosm case study</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Verified Unseen LongMemEval-S Competitor Head-to-Head */}
        <div className="mt-10">
          <h3 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Unseen LongMemEval-S Competitor Head-to-Head
          </h3>
          <p className="mt-2.5 max-w-3xl text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
            Evaluated on unseen 50-session LongMemEval-S cases using{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14px]">
              gpt-4o-mini
            </code>{' '}
            with a blind{' '}
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[14px]">
              gpt-6.2-sol
            </code>{' '}
            judge. AgentOS Hybrid matches frontier accuracy (93.3%, tying the Oracle ceiling) at{' '}
            <strong className="text-[var(--color-text-primary)]">
              3.3× faster latency and 40% lower cost than Mastra
            </strong>
            , and{' '}
            <strong className="text-[var(--color-text-primary)]">
              +28.3 points higher accuracy at 5× lower cost than Mem0
            </strong>
            .
          </p>

          <div
            tabIndex={0}
            role="region"
            aria-label="Unseen LongMemEval-S competitor head-to-head table"
            className="mt-5 overflow-x-auto rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            <table className="w-full min-w-[720px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Framework
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Accuracy
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Median / Case Time
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Cost / Case
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                    Comparison Summary
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {COMPETITOR_LME_ROWS.map((row) => (
                  <tr
                    key={row.system}
                    className={
                      row.highlight
                        ? 'align-top bg-emerald-500/[0.07] dark:bg-emerald-400/[0.08]'
                        : 'align-top'
                    }
                  >
                    <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                      {row.system}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-bold text-[var(--color-text-primary)]">
                        {row.accuracy}
                      </span>{' '}
                      <span className="text-[13.5px] text-[var(--color-text-secondary)]">
                        ({row.solved})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                      {row.latency}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                      {row.costPerCase}
                    </td>
                    <td className="px-4 py-3.5 text-[14.5px] text-[var(--color-text-secondary)]">
                      {row.takeaway}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Six Agent Memory Architectures Comparison Diagram */}
        <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-xl">
          <div className="bg-[#0B0F19] p-3 sm:p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/blog/visuals/competitor-architecture-map.svg"
              width={760}
              height={480}
              loading="lazy"
              alt={t('visualArchMapAlt')}
              className="h-auto w-full rounded-xl"
            />
          </div>
          <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-3.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">{t('visualArchMapCaptionTitle')}</strong>{' '}
            {t('visualArchMapCaptionBody')}
          </figcaption>
        </figure>
        </div>
      </section>

      {/* Section 6: FAQ */}
      <section
        id="faq"
        className="scroll-mt-24 bg-[var(--color-background-primary)] py-14 sm:py-16"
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

          {/* Single-row scrollable cross-links */}
          <div className="mt-10 flex flex-nowrap items-center gap-3 overflow-x-auto pb-1">
            <a
              href={`${prefix}/features/`}
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <Layers className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>Explore All Features</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="https://docs.agentos.sh/architecture/gmi"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <span>GMI Architecture Docs</span>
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
        </div>
      </section>

      <CTASection />
    </div>
  );
}
