import type { Metadata } from 'next';
import Link from 'next/link';
import type { Route } from 'next';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, ExternalLink } from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { FaqMarkdown, stripFaqMarkdownForJsonLd } from '@/components/ui/FaqMarkdown';
import {
  GmiHeroTurnLoop,
  type GmiHeroTurnLoopLabels,
} from '@/components/gmi/GmiHeroTurnLoop';
import { GmiInteractiveArchitectureSvg } from '@/components/gmi/GmiInteractiveArchitectureSvg';
import { GmiHybridPipelineSvg } from '@/components/gmi/GmiHybridPipelineSvg';
import { GmiVsAgentEvaluator } from '@/components/evals/GmiVsAgentEvaluator';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { HomeBottomInstallRow } from '@/components/sections/HomeBottomInstallRow';
import { PAGE_CONTAINER_CLASS } from '@/components/layout/PageShell';
import { RUNTIME_COUNTS } from '@/lib/data/benchmarks';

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
      '3-axis affect (valence, activation, assertiveness)',
      'GraphRAG AI agents',
      'TypeScript AI agent runtime',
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

const SOUL_MD_EXAMPLE = `---
name: release-engineer
hexaco:
  honestyHumility: 0.88
  emotionality: 0.32
  extraversion: 0.45
  agreeableness: 0.40
  conscientiousness: 0.92
  openness: 0.64
defaultMood: analytical
allowedMoods: [analytical, focused, assertive, neutral]
---

You review webhook, database and rate-limit changes with a backend team.
Keep answers direct. Quote stored decisions from earlier chats before signing off on a pull request.`;

const PERSONA_EFFECT_ROWS = [
  {
    field: 'hexaco.conscientiousness (0.92)',
    effect: 'Widens working-memory span toward 8–9 active slots and favors structured verification before tool actions.',
  },
  {
    field: 'hexaco.agreeableness (0.40)',
    effect: 'Reduces conversational deference when a user insists an unrecorded change was already approved.',
  },
  {
    field: 'defaultMood & 3-axis affect (valence, activation, assertiveness)',
    effect:
      'Updates turn by turn along positive/negative tone, mental alertness, and conversational agency (stored as { valence, arousal, dominance } on PADState, grounded in Mehrabian & Russell, 1974 / Russell & Mehrabian, 1977) to weight episodic encoding and recall salience.',
  },
  {
    field: 'SQLite or Postgres storage',
    effect: `Persists across process restarts and works across any of ${RUNTIME_COUNTS.llmProviders} model providers via @framers/sql-storage-adapter.`,
  },
] as const;

const MEMORY_CAPABILITIES = [
  {
    subsystem: 'Dense semantic recall',
    mechanism: 'Cosine vector retrieval over episodic and semantic memory traces with configurable token budgets.',
    role: 'Finds related memories and reworded questions across multi-session histories.',
  },
  {
    subsystem: 'Local lexical + hybrid search',
    mechanism: 'Embedded full-text index combined with semantic vectors via Reciprocal Rank Fusion and optional reranking.',
    role: 'Matches exact names, dates, identifiers, and error codes alongside semantic context.',
  },
  {
    subsystem: 'Associative MemoryGraph',
    mechanism: 'Local 3-hop Hebbian co-activation graph with spreading activation and Ebbinghaus decay curves.',
    role: 'Links recurring people, services, and decisions as conversations grow.',
  },
  {
    subsystem: 'GraphRAG engine',
    mechanism: 'Entity extraction, typed relationship graphs, and Louvain community summaries.',
    role: 'Supports multi-hop lookups across world lore and multi-document corpora.',
  },
  {
    subsystem: 'Working memory and consolidation',
    mechanism: '7-slot working memory, episodic-to-semantic consolidation, and speaker-tagged provenance.',
    role: 'Keeps long-running persona context bounded inside predictable prompt budgets.',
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
  name: 'release-engineer',
  provider: 'openai',
  model: 'gpt-4o-mini',
  soul: './agent-workspace', // SOUL.md character file, traits and boundaries
  runtime: 'gmi',            // runs a persistent Generalized Mind Instance per session
  // PremiseContradictionGuardrail is on by default when memory is attached
  // (pass premiseGuard: false to turn it off).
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
});

const session = mind.session('user-42');
await session.send(
  'Let us cap each workspace webhook at 120 requests per minute with a burst of 20.',
);
const reply = await session.send('What webhook rate limit did we approve?');
console.log(reply.text);`;

const THREE_FAQ_ITEMS = [
  {
    q: 'What is a Generalized Mind Instance (GMI)?',
    a: 'A Generalized Mind Instance (GMI) is the stateful agent session AgentOS creates when you attach a character file ([`SOUL.md`](https://docs.agentos.sh/features/personas)) with HEXACO traits ([Ashton & Lee, 2007](https://doi.org/10.1177/1088868306294907)), a 3-axis affect vector (`valence`, `activation`, `assertiveness`; [Russell & Mehrabian, 1977](https://doi.org/10.1016/0092-6566(77)90037-X)), and database-backed memory around any of 15 model providers. Unlike a stateless [`agent()`](https://docs.agentos.sh/getting-started/high-level-api) call, a GMI keeps speaker-tagged episodic history and runs the [false-claim history check](/anti-gaslighting/) by default when memory is configured.',
  },
  {
    q: 'Where is a persona’s memory stored, and what does a chat cost?',
    a: 'Memory rows and embeddings live in your own SQLite or Postgres database through [`@framers/sql-storage-adapter`](https://www.npmjs.com/package/@framers/sql-storage-adapter). On `gpt-4o-mini` with `text-embedding-3-small`, a 16-turn multi-session chat costs `$0.0094` with the [history check](/anti-gaslighting/) on (`$0.0078` with it off), questioning `27 of 32` false claims in 16-turn persona chats against `2 of 32` without the check (`28 against 24` in three-turn chats).',
  },
  {
    q: 'How does GMI memory compare with ElizaOS, Mastra and Mem0?',
    a: 'On 96 reworded persona questions on `gpt-4o-mini`, AgentOS, ElizaOS and Mastra recalled `96% to 99%` of earlier facts in the same range, while keyword search alone recalled `43.8%` of zero-overlap rewordings. The strict LoCoMo scores in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) were AgentOS `68/100`, Mastra `68/100`, ElizaOS `62/100`, `agentmemory` (rohitg00) `60/100`, Mem0 `44/100`. The differences among the top four were within the run’s noise. AgentOS loaded all 10 conversations in `21.7 s`. On 20 unseen 50-session questions Mastra leads by one answer (`19 against 18`). See the full comparison chart on [`/evals/`](/evals/).',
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
        dateModified: '2026-12-31',
        author: {
          '@type': 'Organization',
          '@id': 'https://frame.dev/#organization',
          name: 'Framers Lab, Inc.',
          url: 'https://frame.dev',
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
        mainEntity: THREE_FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: stripFaqMarkdownForJsonLd(item.a),
          },
        })),
      },
    ],
  };

  const jumpLinks = [
    { href: '#setup', label: t('jump1Quickstart') },
    { href: '#architecture', label: t('jump2Stack') },
    { href: '#personas', label: t('jump3Soul') },
    { href: '#memory', label: t('jump4Memory') },
    { href: '#benchmarks', label: t('jumpBenchmarks') },
    { href: '#sizing', label: t('jump5Sizing') },
    { href: '#faq', label: t('jump6Faq') },
    { href: '#research', label: t('jumpResearch') },
  ] as const;

  const turnLoopLabels: GmiHeroTurnLoopLabels = {
    cardAria: t('loopCardAria'),
    headerPrefix: t('loopHeaderPrefix'),
    modeStripAria: t('loopModeStripAria'),
    scrollLeft: t('loopModeScrollLeft'),
    scrollRight: t('loopModeScrollRight'),
    modeFull: t('loopModeFull'),
    modeInbound: t('loopModeInbound'),
    modeOutbound: t('loopModeOutbound'),
    pauseLabel: t('loopPause'),
    playLabel: t('loopPlay'),
    pauseAria: t('loopPauseAria'),
    playAria: t('loopPlayAria'),
    svgAria: t('loopSvgAria'),
    coreCenterTitle: t('loopCoreTitle'),
    coreCenterSub: t('loopCoreSub'),
    prevStageAria: t('loopPrevStageAria'),
    nextStageAria: t('loopNextStageAria'),
    inboundBusLabel: t('loopInboundBus'),
    inboundCompletedBadge: t('loopInboundCompleted'),
    outboundBusLabel: t('loopOutboundBus'),
    outboundQueuedBadge: t('loopOutboundQueued'),
    bridgeTitle: t('loopBridgeTitle'),
    bridgeMeta: t('loopBridgeMeta'),
    quarantinedBadge: t('loopQuarantinedBadge'),
    committedBadge: t('loopCommittedBadge'),
    scenarioGroupAria: t('loopScenarioGroupAria'),
    scenarioDisputedLabel: t('loopScenarioDisputed'),
    scenarioCleanLabel: t('loopScenarioClean'),
    envelopeHeading: t('loopEnvelopeHeading'),
    telemetryLatencyLabel: t('loopTelemetryLatency'),
    telemetryCostLabel: t('loopTelemetryCost'),
    telemetryWritebackLabel: t('loopTelemetryWriteback'),
    stages: {
      channels: {
        shortTitle: t('loopS1Short'),
        headline: t('loopS1Head'),
        body: t('loopS1Body'),
      },
      guardrails: {
        shortTitle: t('loopS2Short'),
        headline: t('loopS2Head'),
        body: t('loopS2Body'),
      },
      soul: {
        shortTitle: t('loopS3Short'),
        headline: t('loopS3Head'),
        body: t('loopS3Body'),
      },
      memory: {
        shortTitle: t('loopS4Short'),
        headline: t('loopS4Head'),
        body: t('loopS4Body'),
      },
      tools: {
        shortTitle: t('loopS5Short'),
        headline: t('loopS5Head'),
        body: t('loopS5Body'),
      },
      llmCore: {
        shortTitle: t('loopS6Short'),
        headline: t('loopS6Head'),
        body: t('loopS6Body'),
      },
      premiseGuard: {
        shortTitle: t('loopS7Short'),
        headline: t('loopS7Head'),
        body: t('loopS7Body'),
      },
      verifiedEgress: {
        shortTitle: t('loopS8Short'),
        headline: t('loopS8Head'),
        body: t('loopS8Body'),
      },
    },
    layers: {
      channels: {
        railLabel: t('loopL1Rail'),
        title: t('loopL1Title'),
        subtitle: t('loopL1Sub'),
        effectLine: t('loopL1Effect'),
        detailLine: t('loopL1Detail'),
        plainHeadline: t('loopL1PlainHead'),
        plainBody: t('loopL1PlainBody'),
      },
      guardrails: {
        railLabel: t('loopL2Rail'),
        title: t('loopL2Title'),
        subtitle: t('loopL2Sub'),
        effectLine: t('loopL2Effect'),
        detailLine: t('loopL2Detail'),
        plainHeadline: t('loopL2PlainHead'),
        plainBody: t('loopL2PlainBody'),
      },
      tools: {
        railLabel: t('loopL3Rail'),
        title: t('loopL3Title'),
        subtitle: t('loopL3Sub'),
        effectLine: t('loopL3Effect'),
        detailLine: t('loopL3Detail'),
        plainHeadline: t('loopL3PlainHead'),
        plainBody: t('loopL3PlainBody'),
      },
      agency: {
        railLabel: t('loopL4Rail'),
        title: t('loopL4Title'),
        subtitle: t('loopL4Sub'),
        effectLine: t('loopL4Effect'),
        detailLine: t('loopL4Detail'),
        plainHeadline: t('loopL4PlainHead'),
        plainBody: t('loopL4PlainBody'),
      },
      memory: {
        railLabel: t('loopL5Rail'),
        title: t('loopL5Title'),
        subtitle: t('loopL5Sub'),
        effectLine: t('loopL5Effect'),
        detailLine: t('loopL5Detail'),
        plainHeadline: t('loopL5PlainHead'),
        plainBody: t('loopL5PlainBody'),
      },
      soul: {
        railLabel: t('loopL6Rail'),
        title: t('loopL6Title'),
        subtitle: t('loopL6Sub'),
        effectLine: t('loopL6Effect'),
        detailLine: t('loopL6Detail'),
        plainHeadline: t('loopL6PlainHead'),
        plainBody: t('loopL6PlainBody'),
      },
      llmCore: {
        railLabel: t('loopL7Rail'),
        title: t('loopL7Title'),
        subtitle: t('loopL7Sub'),
        effectLine: t('loopL7Effect'),
        detailLine: t('loopL7Detail'),
        plainHeadline: t('loopL7PlainHead'),
        plainBody: t('loopL7PlainBody'),
      },
    },
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] pt-[52px] min-[600px]:pt-14 text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* First screen: top-aligned split hero + dedicated 7-Layer GMI Turn Loop Inspector */}
      <section className="ao-hero-blueprint border-b border-[var(--color-border-primary)] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className={PAGE_CONTAINER_CLASS}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,43fr)_minmax(0,57fr)] lg:items-start lg:gap-10">
            <div className="min-w-0">
              <h1 className="m-0 text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
                {t('heroTitle')}
              </h1>
              <p className="m-0 mt-3.5 text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
                {t('heroLead')}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <a
                  href="#setup"
                  className="btn-primary min-h-[44px]"
                >
                  <span>{t('heroCtaSetup')}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href="#architecture"
                  className="btn-secondary min-h-[44px]"
                >
                  <span>{t('heroCtaStack')}</span>
                </a>
              </div>

              <p className="m-0 mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-[1.5] text-[var(--color-text-secondary)]">
                <span>{t('heroProofLine')}</span>
                <span aria-hidden="true">·</span>
                {locale === 'en' ? (
                  <a
                    href="/evals/"
                    className="font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    {t('heroEvalsLink')} →
                  </a>
                ) : (
                  <Link
                    href={`${prefix}/evals/` as Route}
                    className="font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    {t('heroEvalsLink')} →
                  </Link>
                )}
              </p>
            </div>

            <div className="min-w-0">
              <GmiHeroTurnLoop defaultLayer="memory" labels={turnLoopLabels} />
            </div>
          </div>
        </div>
      </section>

      {/* Slim section anchor jump bar BELOW the hero border so H1 top-aligns across all pages */}
      <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]/85 py-2">
        <div className={PAGE_CONTAINER_CLASS}>
          <HorizontalScrollStrip
            ariaLabel={t('onThisPageAria')}
            scrollLeftLabel={t('onThisPageScrollLeft')}
            scrollRightLabel={t('onThisPageScrollRight')}
            hideScrollbar
            stepPx={180}
          >
            <nav
              aria-label={t('onThisPageAria')}
              className="flex flex-nowrap items-center gap-x-2.5 text-[14.5px] leading-[1.4] text-[var(--color-text-secondary)]"
            >
              {jumpLinks.map((item, idx) => (
                <span key={item.href} className="inline-flex shrink-0 items-center gap-x-2.5">
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[var(--ao-glyph)]">
                      ·
                    </span>
                  )}
                  <a
                    href={item.href}
                    className="inline-flex min-h-[40px] sm:min-h-[32px] items-center whitespace-nowrap font-medium text-[var(--color-text-secondary)] transition-colors duration-[120ms] hover:text-[var(--color-text-primary)] hover:underline focus-visible:text-[var(--color-text-primary)] focus-visible:underline underline-offset-4"
                  >
                    {item.label}
                  </a>
                </span>
              ))}
            </nav>
          </HorizontalScrollStrip>
        </div>
      </div>

      {/* Section 1 (moved up to second place per `DECISIONS.md` 5.3): #setup */}
      <section
        id="setup"
        className="scroll-mt-24 border-b border-[var(--color-border-primary)] py-14 lg:py-[88px]"
      >
        <div className={PAGE_CONTAINER_CLASS}>
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            {t('setupHeading')}
          </h2>
          <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
            Point <code className="font-mono text-[15px]">souledAgent()</code> at a folder containing{' '}
            <code className="font-mono text-[15px]">SOUL.md</code> and attach SQLite or Postgres
            memory. Each <code className="font-mono text-[15px]">session()</code> keeps its own
            history and checks disputed claims about earlier chats.
          </p>

          <div className="mt-6">
            <CodeSnippet
              code={GMI_CONFIG_CODE}
              language="typescript"
              filename="persistent-gmi-persona.ts"
            />
          </div>
        </div>
      </section>

      {/* Section 2: #architecture ("Seven concentric layers", flat, both modes) */}
      <section
        id="architecture"
        className="scroll-mt-24 border-b border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] py-14 lg:py-[88px]"
      >
        <div className={PAGE_CONTAINER_CLASS}>
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            {t('archHeading')}
          </h2>
          <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
            {t('archLead')}
          </p>

          <GmiInteractiveArchitectureSvg initialLayer="memory" showLayerCards hideDiagram />
        </div>
      </section>

      {/* Section 3: #personas (One section with a real persona file and what changes in the agent) */}
      <section
        id="personas"
        className="scroll-mt-24 border-b border-[var(--color-border-primary)] py-14 lg:py-[88px]"
      >
        <div className={PAGE_CONTAINER_CLASS}>
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            What a SOUL.md character file changes in the agent
          </h2>
          <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
            A persona is a plain Markdown file with a YAML header. Traits and mood vectors alter
            working-memory slots, retrieval weights, and how readily the agent yields under
            conversational pressure.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <CodeSnippet
                code={SOUL_MD_EXAMPLE}
                language="yaml"
                filename="agent-workspace/SOUL.md"
              />
            </div>

            <div className="divide-y divide-[var(--color-border-primary)] rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
              {PERSONA_EFFECT_ROWS.map((item) => (
                <div key={item.field} className="p-4 sm:p-5">
                  <div className="font-mono text-[15px] font-semibold text-[var(--color-text-primary)]">
                    {item.field}
                  </div>
                  <p className="m-0 mt-1 text-[15px] leading-[1.5] text-[var(--color-text-secondary)]">
                    {item.effect}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="m-0 mt-6 text-[16px] leading-[1.6] text-[var(--color-text-secondary)]">
            We use GMIs in our own products:{' '}
            <a
              href="https://wilds.ai"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
            >
              Wilds.ai
            </a>{' '}
            for interactive characters and world lore, and{' '}
            <a
              href="https://paracosm.agentos.sh"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
            >
              Paracosm
            </a>{' '}
            for cohorts of digital twins that playtest software and compare simulated futures.
          </p>
        </div>
      </section>

      {/* Section 4: #memory (zero uppercase eyebrow labels; #guardrails merged as two sentences + link; links directly to /evals/#competitors) */}
      <section
        id="memory"
        className="scroll-mt-24 border-b border-[var(--color-border-primary)] py-14 lg:py-[88px]"
      >
        <div className={PAGE_CONTAINER_CLASS}>
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            {t('memoryHeading')}
          </h2>
          <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
            Start with dense vector recall in SQLite or Postgres, add local lexical search and
            cross-encoder reranking for exact names and dates, or turn on GraphRAG entity and
            Louvain community summaries for large document sets.
          </p>

          <GmiHybridPipelineSvg />

          <div className="mt-8">
            <HorizontalScrollStrip
              ariaLabel="Cognitive memory architecture subsystems table"
              scrollClassName="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]"
            >
              <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                    <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">
                      Subsystem
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">
                      Mechanism
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">
                      Role
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-primary)]">
                  {MEMORY_CAPABILITIES.map((row) => (
                    <tr key={row.subsystem} className="align-top">
                      <th scope="row" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">
                        {row.subsystem}
                      </th>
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

          {/* Merged #guardrails + link to /evals/#competitors (`DECISIONS.md` 5.3) */}
          <div
            id="guardrails"
            className="mt-8 scroll-mt-24 border-t border-[var(--color-border-primary)] pt-6 space-y-3 text-[18px] leading-[1.6] text-[var(--color-text-secondary)]"
          >
            <p className="m-0 max-w-3xl">
              Every <code className="font-mono text-[15px] text-[var(--color-text-primary)]">gmi()</code>{' '}
              session with memory runs the false-claim check by default. When a user claims
              something was agreed in an earlier chat, it looks the claim up in stored history and
              questions it in the reply (27 of 32 false claims questioned on{' '}
              <code className="font-mono text-[15px] text-[var(--color-text-primary)]">gpt-4o-mini</code>,
              against 2 of 32 with the check off).
            </p>
            <div className="flex flex-wrap items-center gap-6 text-[15px] font-semibold">
              {locale === 'en' ? (
                <>
                  <a
                    href="/anti-gaslighting/"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>How the false-claim check works</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="/evals/#competitors"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Compare recall, speed and cost against Mastra, ElizaOS and Mem0</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </>
              ) : (
                <>
                  <Link
                    href={`${prefix}/anti-gaslighting/` as Route}
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>How the false-claim check works</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={`${prefix}/evals/#competitors` as Route}
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Compare recall, speed and cost against Mastra, ElizaOS and Mem0</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4b: #benchmarks (Published GMI vs. Lightweight agent() Multi-Session Evaluations) */}
      <GmiVsAgentEvaluator
        sectionId="benchmarks"
        heading={t('gmiVsAgentHeading')}
        lead={t('gmiVsAgentLead')}
        tablistAriaLabel={t('gmiVsAgentTablistAria')}
        recordedHeading={t('gmiVsAgentRecordedHeading')}
        layerDisclosureTitle={t('gmiVsAgentLayerDisclosure')}
        reproduceLabel={t('gmiVsAgentReproduceLabel')}
      />

      {/* Section 5: #sizing (3-tier production sizing ladder using DECISIONS.md Section 2 figures) */}
      <section
        id="sizing"
        className="scroll-mt-24 border-b border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] py-14 lg:py-[88px]"
      >
        <div className={PAGE_CONTAINER_CLASS}>
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            {t('sizingLadderHeading')}
          </h2>
          <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
            A 16-turn multi-session GMI chat on{' '}
            <code className="font-mono text-[15px] text-[var(--color-text-primary)]">gpt-4o-mini</code>{' '}
            costs $0.0094 with the history check on ($0.0078 without it) and questions 27 of 32
            false claims. Pick a monthly budget tier to match your traffic and retrieval depth.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {SIZING_TIERS.map((item) => (
              <div
                key={item.tierKey}
                className={`flex flex-col justify-between rounded-lg border p-5 sm:p-6 ${
                  item.highlight
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-background-primary)]'
                    : 'border-[var(--color-border-primary)] bg-[var(--color-background-primary)]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="m-0 text-[18px] font-semibold text-[var(--color-text-primary)]">
                      {t(item.tierKey)}
                    </h3>
                    <span className="font-mono text-[16px] font-semibold text-[var(--color-accent-primary)] tabular-nums">
                      {t(item.budgetKey)}
                    </span>
                  </div>
                  <div className="mt-3 rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-3 py-2 font-mono text-[14px] text-[var(--color-text-primary)]">
                    {t(item.configKey)}
                  </div>
                  <p className="m-0 mt-3 text-[15px] font-semibold text-[var(--color-text-primary)]">
                    {t(item.stackKey)}
                  </p>
                  <p className="m-0 mt-2 text-[15px] leading-[1.5] text-[var(--color-text-secondary)]">
                    {t(item.bestForKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: #faq (Three questions, folded in served HTML, plus one-line #research footer note) */}
      <section
        id="faq"
        className="scroll-mt-24 py-14 lg:py-[88px]"
      >
        <div className={PAGE_CONTAINER_CLASS}>
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            {t('faqHeading')}
          </h2>

          <div className="mt-6 divide-y divide-[var(--color-border-primary)] border-y border-[var(--color-border-primary)]">
            {THREE_FAQ_ITEMS.map((item) => (
              <details key={item.q} className="py-4 group">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-[18px] font-semibold text-[var(--color-text-primary)]">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
                  >
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <FaqMarkdown
                  text={item.a}
                  locale={locale}
                  className="m-0 mt-2 max-w-3xl pb-1 text-[16px] leading-[1.6] text-[var(--color-text-secondary)]"
                />
              </details>
            ))}
          </div>

          <div
            id="research"
            className="mt-10 scroll-mt-24 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 sm:p-6"
          >
            <h3 className="m-0 text-[20px] font-semibold leading-[1.3] text-[var(--color-text-primary)]">
              {t('researchHeading')}
            </h3>
            <p className="m-0 mt-2 max-w-3xl text-[16px] leading-[1.6] text-[var(--color-text-secondary)]">
              {t('researchLead')}
            </p>

            <ul className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 list-none p-0">
              <li className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-4">
                <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                  3-Axis Dimensional Affect (valence, activation, assertiveness)
                </div>
                <p className="m-0 mt-1.5 text-[14.5px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Mehrabian, A., &amp; Russell, J. A. (1974).{' '}
                  <em>An Approach to Environmental Psychology</em>. MIT Press; Russell, J. A., &amp;
                  Mehrabian, A. (1977).{' '}
                  <a
                    href="https://doi.org/10.1016/0092-6566(77)90037-X"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    Evidence for a three-factor theory of emotions{' '}
                    <ExternalLink className="inline h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  , <em>Journal of Research in Personality</em>, 11(3), 273–294. Maps behavioral{' '}
                  <code className="font-mono text-[14px]">valence</code>,{' '}
                  <code className="font-mono text-[14px]">activation</code>, and{' '}
                  <code className="font-mono text-[14px]">assertiveness</code> to runtime{' '}
                  <code className="font-mono text-[14px]">PADState</code> fields{' '}
                  <code className="font-mono text-[14px]">{'{ valence, arousal, dominance }'}</code>.
                </p>
              </li>

              <li className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-4">
                <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                  HEXACO 6-Factor Personality Structure
                </div>
                <p className="m-0 mt-1.5 text-[14.5px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Ashton, M. C., &amp; Lee, K. (2007).{' '}
                  <a
                    href="https://doi.org/10.1177/1088868306294907"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    Empirical, theoretical, and practical advantages of the HEXACO model of
                    personality structure{' '}
                    <ExternalLink className="inline h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  , <em>Personality and Social Psychology Review</em>, 11(2), 150–166. Grounds the
                  six continuous <code className="font-mono text-[14px]">SOUL.md</code> dimensions
                  (Honesty-Humility, Emotionality, Extraversion, Agreeableness, Conscientiousness,
                  Openness).
                </p>
              </li>

              <li className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-4">
                <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                  Working Memory Capacity &amp; Forgetting Dynamics
                </div>
                <p className="m-0 mt-1.5 text-[14.5px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Baddeley, A. D. (2000).{' '}
                  <a
                    href="https://doi.org/10.1016/S1364-6613(00)01538-2"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    The episodic buffer: a new component of working memory?{' '}
                    <ExternalLink className="inline h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  , <em>Trends in Cognitive Sciences</em>, 4(11), 417–423; Ebbinghaus, H. (1885).{' '}
                  <a
                    href="https://psychclassics.yorku.ca/Ebbinghaus/index.htm"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    Memory: A Contribution to Experimental Psychology{' '}
                    <ExternalLink className="inline h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  .
                </p>
              </li>

              <li className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-4">
                <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                  Hybrid Lexical + Dense Reciprocal Rank Fusion
                </div>
                <p className="m-0 mt-1.5 text-[14.5px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Cormack, G. V., Clarke, C. L. A., &amp; Buettcher, S. (2009).{' '}
                  <a
                    href="https://doi.org/10.1145/1571941.1572114"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    Reciprocal rank fusion outperforms condorcet and individual rank learning
                    methods <ExternalLink className="inline h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  , <em>Proceedings of SIGIR ’09</em>, 758–759.
                </p>
              </li>
            </ul>

            <p className="m-0 mt-4 text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
              Framers Lab is preparing a technical paper on Generalized Mind Instances for 2027,
              alongside reproducible Apache-2.0 benchmarks in{' '}
              <a
                href="https://github.com/framerslab/agentos-bench"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[14px] text-[var(--color-text-link)] hover:underline underline-offset-4"
              >
                framerslab/agentos-bench <ExternalLink className="inline h-3.5 w-3.5" aria-hidden="true" />
              </a>
              .
            </p>
          </div>

          <HomeBottomInstallRow />
        </div>
      </section>
    </div>
  );
}
