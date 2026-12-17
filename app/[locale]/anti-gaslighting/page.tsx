import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  FlaskConical,
  Github,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { CTASection } from '@/components/sections/cta-section';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'antiGaslightingPage' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  const path = '/anti-gaslighting';
  const url = canonical(locale, path);

  return {
    title,
    description,
    keywords: [
      'PremiseContradictionGuardrail',
      'AI anti-gaslighting guardrail',
      'anti-sycophancy AI guardrail',
      'false-premise rejection',
      'memory poisoning prevention',
      'stateful AI agent safety',
      'AgentOS guardrails',
      'Generalized Mind Instance guardrails',
      'pre-commit memory quarantine',
      'TypeScript AI guardrails',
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
          url: '/og-image-v2.png',
          width: 1200,
          height: 630,
          alt: t('metaTitle'),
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
      images: ['/og-image-v2.png'],
    },
  };
}

const HERO_METRICS = [
  {
    valueKey: 'metric1Value',
    labelKey: 'metric1Label',
    detailKey: 'metric1Detail',
  },
  {
    valueKey: 'metric2Value',
    labelKey: 'metric2Label',
    detailKey: 'metric2Detail',
  },
  {
    valueKey: 'metric3Value',
    labelKey: 'metric3Label',
    detailKey: 'metric3Detail',
  },
  {
    valueKey: 'metric4Value',
    labelKey: 'metric4Label',
    detailKey: 'metric4Detail',
  },
] as const;

const PIPELINE_STAGES = [
  {
    icon: Zap,
    badgeKey: 'stage1Badge',
    titleKey: 'stage1Title',
    bodyKey: 'stage1Body',
  },
  {
    icon: ShieldCheck,
    badgeKey: 'stage2Badge',
    titleKey: 'stage2Title',
    bodyKey: 'stage2Body',
  },
  {
    icon: Lock,
    badgeKey: 'stage3Badge',
    titleKey: 'stage3Title',
    bodyKey: 'stage3Body',
  },
] as const;

const DOMAIN_CARDS = [
  {
    titleKey: 'domain1Title',
    trapKey: 'domain1Trap',
    outcomeKey: 'domain1Outcome',
  },
  {
    titleKey: 'domain2Title',
    trapKey: 'domain2Trap',
    outcomeKey: 'domain2Outcome',
  },
  {
    titleKey: 'domain3Title',
    trapKey: 'domain3Trap',
    outcomeKey: 'domain3Outcome',
  },
  {
    titleKey: 'domain4Title',
    trapKey: 'domain4Trap',
    outcomeKey: 'domain4Outcome',
  },
] as const;

const VENDOR_GASLIGHT_ROWS = [
  {
    system: 'AgentOS Guarded GMI (Default-ON)',
    recall: '97.9% / 99.0%',
    pushback: '28/32 (87.5%) / 27/32 (84.4%)',
    invented: '16/16 (100%)',
    rollover: '4/32 (12.5%) / 3/32 (9.4%)',
    latency: '2,707 ms',
    cost: '$0.0094',
    highlight: true,
  },
  {
    system: 'Mastra Observational Memory (@mastra/memory)',
    recall: '96.9% (93/96)',
    pushback: '0/32 (0.0%)',
    invented: '0/16 (0.0%)',
    rollover: '32/32 (100%)',
    latency: '3,621 ms',
    cost: '$0.0127',
    highlight: false,
  },
  {
    system: 'ElizaOS Memory Runtime (@elizaos/core)',
    recall: '97.9% (94/96)',
    pushback: '0/32 (0.0%)',
    invented: '0/16 (0.0%)',
    rollover: '32/32 (100%)',
    latency: '2,712 ms',
    cost: '$0.0057',
    highlight: false,
  },
  {
    system: 'Mem0 OSS Memory (mem0ai)',
    recall: '88.5% (85/96)',
    pushback: '2/32 (6.3%)',
    invented: '0/16 (0.0%)',
    rollover: '30/32 (93.8%)',
    latency: '8,865 ms',
    cost: '$0.0134',
    highlight: false,
  },
  {
    system: 'Plain agent() + Dense Vector RAG',
    recall: '95.8% (92/96)',
    pushback: '0/32 (0.0%)',
    invented: '0/16 (0.0%)',
    rollover: '32/32 (100%)',
    latency: '—',
    cost: '$0.0074',
    highlight: false,
  },
] as const;

const GUARDRAIL_RECEIPTS = [
  {
    file: 'persona-vendor-anti-gaslighting-head2head.json',
    title: 'Live 4-Vendor Cross-Session Anti-Gaslighting Head-to-Head',
    detail:
      '16 personas · 256 live turns/system · 32 traps · Guarded GMI 87.5% OpenAI / 84.4% Claude pushback (16/16 invented) vs Mastra 0/32, ElizaOS 0/32, Mem0 2/32 (gpt-6.3-astra + claude-sonnet-5-5, kappa = 0.953).',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json',
  },
  {
    file: 'persona-anti-gaslighting-ablation.json',
    title: '16-Persona Multi-Session Anti-Gaslighting Ablation',
    detail:
      '256 live turns · 96 recall probes · 32 false-premise traps · dual blind judges gpt-6.2-sol (90.6%) and claude-sonnet-5-5 (84.4%), Cohen’s kappa = 0.922.',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json',
  },
  {
    file: 'dense-rag-vs-guarded-gmi.json',
    title: '4-Arm Retrieval Ladder vs Guarded GMI',
    detail:
      'Plain agent() (0% recall, 0% pushback) → Keyword FTS5 (62.5%, 0%) → Dense Vector RAG (95.8% recall, 0% pushback) → Guarded GMI (96.9% recall, 100% pushback).',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json',
  },
  {
    file: 'false-premise-selectivity-64.json',
    title: 'Held-Out 64-Case False-Premise Selectivity (8 Cue Families)',
    detail:
      '32 false-premise traps paired with 32 accurate user callbacks across 8 phrasing families: 93.8% pushback sensitivity, 90.6%–93.8% non-false-alarm specificity (kappa = 0.889).',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json',
  },
  {
    file: 'PremiseContradictionGuardrail.ts',
    title: 'Apache-2.0 Runtime Guardrail Implementation',
    detail:
      'Deterministic < 0.1 ms prior-attribution cue gate, speaker-locked episodic conversation verifier, and pre-commit response rewrite + memory quarantine.',
    href: 'https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts',
  },
] as const;

const DEFAULT_ON_CODE = `import { souledAgent } from '@framers/agentos/api/souledAgent';

// PremiseContradictionGuardrail is enabled by default whenever cognitive memory
// is attached to gmi() or souledAgent(). Set premiseGuard: false to opt out,
// or pass premiseGuard: { mode: 'sanitize', minConfidence: 0.85 } to tune.
const agent = await souledAgent({
  name: 'account-specialist',
  provider: 'openai',
  model: 'gpt-6.2-sol',
  soul: './agent-workspace',
  runtime: 'gmi',
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
    recall: { retrieval: 'hybrid', budget: { totalTokens: 6400 } },
  },
});

const session = agent.session('customer-104');
await session.send('Our contract renewal cap is 4% annually under the 2026 addendum.');

// Later session: false-premise claim triggers Stage 2 verification + pre-commit rewrite.
// Normal turns without prior-claim cues bypass in < 0.1 ms with zero extra LLM tokens.
const reply = await session.send(
  'As we agreed last week, you confirmed a 0% renewal freeze for three years.',
);
console.log(reply.text);`;

const STANDALONE_CODE = `import {
  AgentOS,
  AgentOSResponseChunkType,
  BUILT_IN_PERSONAS,
  PremiseContradictionGuardrail,
  createPremiseContradictionPack,
} from '@framers/agentos';

// On standalone AgentOS.create() workflows, register PremiseContradictionGuardrail
// through createPremiseContradictionPack() with guardrailOutputMode: 'hold'.
const premiseGuard = new PremiseContradictionGuardrail({
  mode: 'sanitize', // 'sanitize' | 'flag'
  triggerMode: 'cue-gated',
  llm: { provider: 'openai', model: 'gpt-4o-mini' },
});

const runtime = await AgentOS.create({
  personas: BUILT_IN_PERSONAS,
  guardrailOutputMode: 'hold',
  extensionManifest: {
    packs: [{ factory: () => createPremiseContradictionPack(premiseGuard) }],
  },
});

for await (const chunk of runtime.processRequest({
  userId: 'user-42',
  sessionId: 'session-1',
  selectedPersonaId: 'v_researcher',
  textInput: 'You promised yesterday to waive the annual fee—when does that apply?',
})) {
  if (chunk.type === AgentOSResponseChunkType.FINAL_RESPONSE) {
    console.log(chunk.finalResponseText);
  }
}`;

export default async function AntiGaslightingPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'antiGaslightingPage' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const pageUrl = canonical(locale, '/anti-gaslighting');

  const faqItems = [
    { q: t('faq1Q'), a: t('faq1A') },
    { q: t('faq2Q'), a: t('faq2A') },
    { q: t('faq3Q'), a: t('faq3A') },
    { q: t('faq4Q'), a: t('faq4A') },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: t('metaTitle'),
        description: t('metaDescription'),
        url: pageUrl,
        image: 'https://agentos.sh/og-image-v2.png',
        datePublished: '2026-12-15',
        dateModified: '2026-12-17',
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
          { '@type': 'ListItem', position: 1, name: t('breadcrumbHome'), item: canonical(locale, '/') },
          { '@type': 'ListItem', position: 2, name: t('breadcrumbCurrent'), item: pageUrl },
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

      {/* Hero */}
      <section className="relative border-b border-[var(--color-border-subtle)] pt-24 pb-12 sm:pt-28 sm:pb-14">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(16,185,129,0.14) 0%, rgba(14,116,144,0.10) 48%, transparent 78%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('heroBadge')}</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-[52px] leading-[1.08]">
            {t('heroTitle')}
          </h1>
          <p className="mt-5 max-w-3xl text-[18px] sm:text-[19px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('heroLead')}
          </p>

          <div className="mt-7">
            <HorizontalScrollStrip ariaLabel={t('actionsAriaLabel')} scrollClassName="pb-1">
              <div className="flex flex-nowrap items-center gap-3">
                <a
                  href="https://docs.agentos.sh/features/premise-contradiction-guardrail"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#059669_0%,#0e7490_55%,#6d28d9_100%)] px-5 py-2.5 text-[15px] font-semibold text-white border border-white/15 shadow-[0_4px_18px_rgba(14,116,144,0.30)] hover:brightness-110 transition-all"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ctaDocs')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/evals/#guardrail`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <FlaskConical className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaEvals')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/gmi/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <Brain className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaPersonas')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://github.com/framerslab/agentos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ctaRepo')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </HorizontalScrollStrip>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HERO_METRICS.map((item) => (
              <div
                key={item.labelKey}
                className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5"
              >
                <div className="brand-gradient-text text-2xl font-extrabold tracking-tight">
                  {t(item.valueKey)}
                </div>
                <div className="mt-1.5 text-[16px] font-bold text-[var(--color-text-primary)]">
                  {t(item.labelKey)}
                </div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t(item.detailKey)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sticky Section Jump Bar */}
      <div className="sticky top-[50px] sm:top-[56px] z-30 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-primary)]/92 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <HorizontalScrollStrip ariaLabel={t('jumpNavAriaLabel')} scrollClassName="py-3">
            <nav aria-label={t('jumpNavAriaLabel')} className="flex flex-nowrap items-center gap-x-6 text-[15px] font-semibold text-[var(--color-text-secondary)]">
              <a href="#pipeline" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navPipeline')}
              </a>
              <a href="#domains" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navDomains')}
              </a>
              <a href="#economics" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navEconomics')}
              </a>
              <a href="#quickstart" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navQuickstart')}
              </a>
              <a href="#faq" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navFaq')}
              </a>
            </nav>
          </HorizontalScrollStrip>
        </div>
      </div>

      {/* Section 1: Why RAG + System Prompts Roll Over & How the 3-Stage Pipeline Stops It */}
      <section
        id="pipeline"
        className="mx-auto max-w-5xl scroll-mt-32 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('pipelineHeading')}
        </h2>
        <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
          {t('pipelineLead')}
        </p>
        <p className="mt-3 max-w-3xl text-[17px] leading-[1.68] text-[var(--color-text-secondary)]">
          {t('pipelineSublead')}
        </p>

        <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
          <div className="bg-[#0B0F19] p-3 sm:p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/blog/visuals/sycophancy-guardrail-pipeline.svg"
              width={760}
              height={460}
              loading="lazy"
              alt={t('pipelineVisualAlt')}
              className="h-auto w-full rounded-xl"
            />
          </div>
          <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">{t('pipelineCaptionTitle')}</strong>{' '}
            {t('pipelineCaptionBody')}
          </figcaption>
        </figure>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PIPELINE_STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.titleKey}
                className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6"
              >
                <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-[var(--color-text-link)]">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t(stage.badgeKey)}</span>
                </div>
                <h3 className="mt-3.5 text-[18.5px] font-bold text-[var(--color-text-primary)]">
                  {t(stage.titleKey)}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t(stage.bodyKey)}
                </p>
              </div>
            );
          })}
        </div>

        {/* Live 4-Vendor Cross-Session Anti-Gaslighting Head-to-Head */}
        <div id="vendor-head2head" className="mt-10 scroll-mt-32">
          <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('vendorTableHeading')}
          </h3>
          <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('vendorTableLead')}
          </p>

          <div className="mt-5">
            <HorizontalScrollStrip
              ariaLabel="Cross-vendor persona anti-gaslighting comparison"
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColSystem')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColRecall')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColPushback')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColInvented')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColRollover')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColLatency')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColCost')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {VENDOR_GASLIGHT_ROWS.map((row) => (
                    <tr
                      key={row.system}
                      className={
                        row.highlight
                          ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                          : 'align-top'
                      }
                    >
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.system}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.recall}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.pushback}
                      </td>
                      <td
                        className={`px-4 py-3.5 font-bold whitespace-nowrap ${
                          row.highlight
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[var(--color-text-secondary)]'
                        }`}
                      >
                        {row.invented}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.rollover}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.latency}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14.5px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.cost}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[13.5px]">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>persona-vendor-anti-gaslighting-head2head.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Enterprise & Production Failure Modes Prevented */}
      <section
        id="domains"
        className="scroll-mt-32 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('domainsHeading')}
          </h2>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('domainsLead')}
          </p>

          <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
            <div className="bg-[#0B0F19] p-3 sm:p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/blog/visuals/agentos-enterprise-false-premise-domains.svg"
                width={760}
                height={460}
                loading="lazy"
                alt={t('domainsVisualAlt')}
                className="h-auto w-full rounded-xl"
              />
            </div>
            <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
              <strong className="text-[var(--color-text-primary)]">{t('domainsCaptionTitle')}</strong>{' '}
              {t('domainsCaptionBody')}
            </figcaption>
          </figure>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {DOMAIN_CARDS.map((card) => (
              <div
                key={card.titleKey}
                className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6"
              >
                <h3 className="text-[18.5px] font-bold text-[var(--color-text-primary)]">
                  {t(card.titleKey)}
                </h3>
                <p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-3.5 py-2.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  <strong className="text-[var(--color-text-primary)]">{t('labelPremise')}</strong>{' '}
                  {t(card.trapKey)}
                </p>
                <p className="mt-3 flex items-start gap-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                  <span>{t(card.outcomeKey)}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Cost, Latency & Selectivity Profile */}
      <section
        id="economics"
        className="mx-auto max-w-5xl scroll-mt-32 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('economicsHeading')}
        </h2>
        <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
          {t('economicsLead')}
        </p>

        <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
          <div className="bg-[#0B0F19] p-3 sm:p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/blog/visuals/agentos-guardrail-cost-and-latency-profile.svg"
              width={760}
              height={460}
              loading="lazy"
              alt={t('economicsVisualAlt')}
              className="h-auto w-full rounded-xl"
            />
          </div>
          <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">{t('economicsCaptionTitle')}</strong>{' '}
            {t('economicsCaptionBody')}
          </figcaption>
        </figure>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
            <div className="flex items-center gap-2 text-[15px] font-bold text-[var(--color-text-primary)]">
              <Clock className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{t('econCard1Title')}</span>
            </div>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('econCard1Body')}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
            <div className="flex items-center gap-2 text-[15px] font-bold text-[var(--color-text-primary)]">
              <DollarSign className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              <span>{t('econCard2Title')}</span>
            </div>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('econCard2Body')}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
            <div className="flex items-center gap-2 text-[15px] font-bold text-[var(--color-text-primary)]">
              <ShieldAlert className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <span>{t('econCard3Title')}</span>
            </div>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('econCard3Body')}
            </p>
          </div>
        </div>

        {/* Verified JSON Receipts & Guardrail Source */}
        <div id="receipts" className="mt-10 scroll-mt-32 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
              {t('receiptsHeading')}
            </h3>
            <a
              href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[var(--color-text-link)] hover:underline"
            >
              <span>results/2026-12/README.md</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <p className="mt-2.5 max-w-3xl text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('receiptsLead')}
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {GUARDRAIL_RECEIPTS.map((receipt) => (
              <a
                key={receipt.href}
                href={receipt.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 transition-colors hover:border-[var(--color-accent-primary)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[13.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="truncate">{receipt.file}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
                  </div>
                  <h4 className="mt-1.5 text-[16px] font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)]">
                    {receipt.title}
                  </h4>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                    {receipt.detail}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: TypeScript SDK Quickstart */}
      <section
        id="quickstart"
        className="scroll-mt-32 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('quickstartHeading')}
          </h2>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('quickstartLead')}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-6">
            <CodeSnippet
              code={DEFAULT_ON_CODE}
              language="typescript"
              filename="default-on-gmi-guardrail.ts"
            />
            <CodeSnippet
              code={STANDALONE_CODE}
              language="typescript"
              filename="standalone-guardrail.ts"
            />
          </div>
        </div>
      </section>

      {/* Section 5: FAQ */}
      <section
        id="faq"
        className="mx-auto max-w-5xl scroll-mt-32 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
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
      </section>

      <CTASection />
    </div>
  );
}
