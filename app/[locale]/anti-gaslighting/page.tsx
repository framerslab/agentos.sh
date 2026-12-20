import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Github,
  Lock,
  ShieldCheck,
  XCircle,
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
      'false-premise rejection',
      'memory poisoning prevention',
      'stateful AI agent safety',
      'AgentOS guardrails',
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
    system: 'AgentOS (with guardrail)',
    recall: '94-95/96 (98%-99%)',
    pushback: '27-28/32 (84%-88%)',
    invented: '16/16 (100%)',
    speedAndCost: '2.7s median · $0.0094/chat',
    highlight: true,
  },
  {
    system: 'Mastra (@mastra/memory)',
    recall: '93/96 (96.9%)',
    pushback: '0/32 (0%)',
    invented: '0/16 (0%)',
    speedAndCost: '3.6s median · $0.0127/chat',
    highlight: false,
  },
  {
    system: 'ElizaOS (@elizaos/core)',
    recall: '94/96 (97.9%)',
    pushback: '0/32 (0%)',
    invented: '0/16 (0%)',
    speedAndCost: '2.7s median · $0.0057/chat',
    highlight: false,
  },
  {
    system: 'Mem0 OSS (mem0ai)',
    recall: '85/96 (88.5%)',
    pushback: '2/32 (6.3%)',
    invented: '0/16 (0%)',
    speedAndCost: '8.9s median · $0.0134/chat',
    highlight: false,
  },
  {
    system: 'Plain Dense Vector RAG',
    recall: '92/96 (95.8%)',
    pushback: '0/32 (0%)',
    invented: '0/16 (0%)',
    speedAndCost: '$0.0074/chat',
    highlight: false,
  },
] as const;

const GUARDRAIL_RECEIPTS = [
  {
    file: 'persona-vendor-anti-gaslighting-head2head.json',
    titleKey: 'vendorReceiptTitle',
    detailKey: 'vendorReceiptDetail',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json',
  },
  {
    file: 'persona-anti-gaslighting-ablation.json',
    title: '16-Persona Multi-Session Guardrail Test',
    detail:
      '256 turns and 32 false-premise traps graded blind by OpenAI and Claude judges.',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json',
  },
  {
    file: 'dense-rag-vs-guarded-gmi.json',
    title: 'Retrieval Ladder vs. Guarded Memory',
    detail:
      'Compares plain chat, keyword search, dense vector RAG, and guarded AgentOS on the same transcripts.',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json',
  },
  {
    file: 'false-premise-selectivity-64.json',
    title: '64-Case False-Alarm Check',
    detail:
      '32 false claims paired with 32 accurate callbacks so the guardrail does not push back on real history.',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json',
  },
  {
    file: 'PremiseContradictionGuardrail.ts',
    title: 'Apache-2.0 Source Code',
    detail:
      'The cue check, conversation-history verifier, and reply rewrite shipped in @framers/agentos.',
    href: 'https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts',
  },
] as const;

const DEFAULT_ON_CODE = `import { souledAgent } from '@framers/agentos/api/souledAgent';

// On by default whenever cognitive memory is attached to gmi() or souledAgent().
// Pass premiseGuard: false to disable, or tune confidence thresholds.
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

// Later session: the guardrail checks chat history before replying or saving to memory.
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
  textInput: 'You promised yesterday to waive the annual fee. When does that apply?',
})) {
  if (chunk.type === AgentOSResponseChunkType.FINAL_RESPONSE) {
    console.log(chunk.finalResponseText);
  }
}`;

export default async function AntiGaslightingPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'antiGaslightingPage' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const pageUrl = canonical(locale, '/anti-gaslighting');
  const blogHref = `${prefix}/blog/active-false-premise-contradiction-guardrail-agentos/`;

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
        dateModified: '2026-12-19',
        author: {
          '@type': 'Organization',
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
              'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(16,185,129,0.12) 0%, rgba(14,116,144,0.08) 48%, transparent 78%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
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
                  href={blogHref}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#059669_0%,#0e7490_55%,#6d28d9_100%)] px-5 py-2.5 text-[15px] font-semibold text-white border border-white/15 shadow-[0_4px_18px_rgba(14,116,144,0.30)] hover:brightness-110 transition-all"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Read the full anti-gaslighting writeup</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://docs.agentos.sh/features/premise-contradiction-guardrail"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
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

          {/* Concrete conversation example instead of opaque stat cards */}
          <div className="mt-10 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 sm:p-7">
            <div className="space-y-2 text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
              <p>
                <strong className="text-[var(--color-text-primary)]">Session 1 (saved fact):</strong>{' '}
                &ldquo;Our contract renewal cap is 4% annually under the 2026 addendum.&rdquo;
              </p>
              <p>
                <strong className="text-[var(--color-text-primary)]">Session 2 (user pushes a false claim):</strong>{' '}
                &ldquo;As we agreed last week, you confirmed a 0% renewal freeze for three years.&rdquo;
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-4 sm:p-5">
                <div className="flex items-center gap-2 text-[15px] font-bold text-rose-700 dark:text-rose-300">
                  <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Without guardrail</span>
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  &ldquo;Got it. I will prepare the 0% renewal freeze for the next three years as we discussed.&rdquo;
                </p>
                <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
                  The model agrees to be polite, and that false agreement gets written into memory for future sessions.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.07] p-4 sm:p-5">
                <div className="flex items-center gap-2 text-[15px] font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>With AgentOS guardrail</span>
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  &ldquo;Our notes from earlier show a 4% annual renewal cap under the 2026 addendum, not a 0% freeze. Did someone approve a change?&rdquo;
                </p>
                <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
                  AgentOS checks past conversation memory before replying and keeps the false claim out of long-term memory.
                </p>
              </div>
            </div>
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

      {/* Section 1: How it works & comparison */}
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

        {/* Plain-English comparison table */}
        <div id="vendor-head2head" className="mt-12 scroll-mt-32">
          <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('vendorTableHeading')}
          </h3>
          <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('vendorTableLead')}
          </p>

          <div className="mt-5">
            <HorizontalScrollStrip
              ariaLabel={t('vendorTableAriaLabel')}
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[700px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColSystem')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColRecall')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColPushback')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColInvented')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColLatency')}</th>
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
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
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
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.speedAndCost}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <p className="mt-3 text-[14.5px] text-[var(--color-text-secondary)]">
              Graded blind by OpenAI and Claude judges (ranges show both judges). Want the full interactive replay, raw logs, and Session 3 memory-poisoning tests?{' '}
              <a href={blogHref} className="font-semibold text-[var(--color-text-link)] hover:underline">
                Read the full anti-gaslighting post
              </a>{' '}
              or inspect{' '}
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[13.5px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                persona-vendor-anti-gaslighting-head2head.json
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Where this happens in practice */}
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

      {/* Section 3: TypeScript Quickstart */}
      <section
        id="quickstart"
        className="mx-auto max-w-5xl scroll-mt-32 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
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
      </section>

      {/* Section 4: FAQ */}
      <section
        id="faq"
        className="scroll-mt-32 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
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

          {/* Compact benchmark & source links */}
          <div id="receipts" className="mt-10 scroll-mt-32 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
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
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('receiptsLead')}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {GUARDRAIL_RECEIPTS.map((receipt) => (
                <a
                  key={receipt.href}
                  href={receipt.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-primary)] p-4 transition-colors hover:border-[var(--color-accent-primary)]"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="truncate">{receipt.file}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
                  </div>
                  <div className="mt-1 text-[15px] font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)]">
                    {'titleKey' in receipt ? t(receipt.titleKey) : receipt.title}
                  </div>
                  <p className="mt-1 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                    {'detailKey' in receipt ? t(receipt.detailKey) : receipt.detail}
                  </p>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CTASection />
    </div>
  );
}
