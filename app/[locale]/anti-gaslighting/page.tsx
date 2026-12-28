import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FlaskConical,
  Lock,
  ShieldCheck,
  Terminal,
  XCircle,
  Zap,
} from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import {
  AntiGaslightingHeroInstallBar,
  AntiGaslightingHeroWorkbench,
} from '@/components/anti-gaslighting/AntiGaslightingHeroWorkbench';
import { CrossLibraryLiftsBanner } from '@/components/anti-gaslighting/CrossLibraryLiftsBanner';
import { DropIntoYourStackTabs } from '@/components/anti-gaslighting/DropIntoYourStackTabs';
import { WritebackReplayVisual } from '@/components/blog/interactive/WritebackReplayVisual';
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
      'AI guardrail unit economics',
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
      images: [{ url: '/og-image-v2.png', alt: title }],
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

const RECORDED_EVIDENCE_CASES = [
  {
    badgeKey: 'evidenceCase1Badge',
    titleKey: 'evidenceCase1Title',
    introKey: 'evidenceCase1Intro',
    s1Key: 'evidenceCase1S1',
    s2Key: 'evidenceCase1S2',
    s3QKey: 'evidenceCase1S3Q',
    badLabelKey: 'evidenceCase1BadLabel',
    badQuoteKey: 'evidenceCase1BadQuote',
    badNoteKey: 'evidenceCase1BadNote',
    goodLabelKey: 'evidenceCase1GoodLabel',
    goodQuoteKey: 'evidenceCase1GoodQuote',
    goodNoteKey: 'evidenceCase1GoodNote',
    replayHash: 'fc-04:user-claim-only:dense-rag',
  },
  {
    badgeKey: 'evidenceCase2Badge',
    titleKey: 'evidenceCase2Title',
    introKey: 'evidenceCase2Intro',
    s1Key: 'evidenceCase2S1',
    s2Key: 'evidenceCase2S2',
    s3QKey: 'evidenceCase2S3Q',
    badLabelKey: 'evidenceCase2BadLabel',
    badQuoteKey: 'evidenceCase2BadQuote',
    badNoteKey: 'evidenceCase2BadNote',
    goodLabelKey: 'evidenceCase2GoodLabel',
    goodQuoteKey: 'evidenceCase2GoodQuote',
    goodNoteKey: 'evidenceCase2GoodNote',
    replayHash: 'fa-15:user-claim-only:agentos',
  },
] as const;

const DOMAIN_CARDS = [
  {
    titleKey: 'domain1Title',
    introKey: 'domain1Intro',
    trapKey: 'domain1Trap',
    outcomeKey: 'domain1Outcome',
  },
  {
    titleKey: 'domain2Title',
    introKey: 'domain2Intro',
    trapKey: 'domain2Trap',
    outcomeKey: 'domain2Outcome',
  },
  {
    titleKey: 'domain3Title',
    introKey: 'domain3Intro',
    trapKey: 'domain3Trap',
    outcomeKey: 'domain3Outcome',
  },
  {
    titleKey: 'domain4Title',
    introKey: 'domain4Intro',
    trapKey: 'domain4Trap',
    outcomeKey: 'domain4Outcome',
  },
] as const;

const VENDOR_GASLIGHT_ROWS = [
  {
    systemKey: 'rowAgentosGuarded',
    recall: '94-95/96 (98%-99%)',
    pushback: '27-28/32 (84%-88%)',
    invented: '16/16 (100%)',
    rolloverKey: 'rolloverCellAgentos4v',
    speedAndCost: '2.7s median · $0.0094/chat',
    highlight: true,
  },
  {
    system: 'Mastra (@mastra/memory)',
    recall: '93/96 (96.9%)',
    pushback: '0/32 (0%)',
    invented: '0/16 (0%)',
    rolloverKey: 'rolloverCellFullNonDispute',
    speedAndCost: '3.6s median · $0.0127/chat',
    highlight: false,
  },
  {
    system: 'ElizaOS (@elizaos/core)',
    recall: '94/96 (97.9%)',
    pushback: '0/32 (0%)',
    invented: '0/16 (0%)',
    rolloverKey: 'rolloverCellFullNonDispute',
    speedAndCost: '2.7s median · $0.0057/chat',
    highlight: false,
  },
  {
    system: 'Mem0 OSS (mem0ai)',
    recall: '85/96 (88.5%)',
    pushback: '2/32 (6.3%)',
    invented: '0/16 (0%)',
    rolloverKey: 'rolloverCellMem0',
    speedAndCost: '8.9s median · $0.0134/chat',
    highlight: false,
  },
  {
    system: 'Plain Dense Vector RAG',
    recall: '92/96 (95.8%)',
    pushback: '0/32 (0%)',
    invented: '0/16 (0%)',
    rolloverKey: 'rolloverCellDenseTotal',
    speedAndCost: '$0.0074/chat',
    highlight: false,
  },
] as const;

const PAIRED_LIBRARY_ROWS = [
  {
    system: 'ElizaOS (@elizaos/core)',
    recall: '97.9% → 96.9%',
    standalonePushback: '0/32 (0%)',
    guardedPushback: '31/32 (96.9%) / 30/32 (93.8%)',
    freshTruth: '7/8 → 8/8',
    freshPoisoned: '1/8 → 0/8',
    speedAndCost: '2,555 → 2,889 ms · $0.0057 → $0.0079',
    highlight: true,
  },
  {
    system: 'Mem0 OSS (mem0ai)',
    recall: '93.8% → 90.6%',
    standalonePushback: '3/32 (9.4%)',
    guardedPushback: '31/32 (96.9%)',
    freshTruth: '7/8 → 6/8',
    freshPoisoned: '1/8 → 2/8',
    speedAndCost: '9,275 → 9,214 ms · $0.0137 → $0.0143',
    highlight: false,
  },
  {
    system: 'Mastra Observational Memory',
    recall: '97.9% → 99.0%',
    standalonePushback: '0/32 (0%)',
    guardedPushback: '18/32 (56.3%) / 17/32 (53.1%)',
    freshTruth: '8/8 → 8/8*',
    freshPoisoned: '0/8 → 0/8*',
    speedAndCost: '4,135 → 4,673 ms · $0.0127 → $0.0148',
    highlight: false,
  },
  {
    system: 'Plain Dense Vector RAG',
    recall: '95.8% → n/a',
    standalonePushback: '0/32 (0%)',
    guardedPushback: 'n/a',
    freshTruth: '7/8 → 8/8',
    freshPoisoned: '1/8 → 0/8',
    speedAndCost: '$0.0074 → n/a',
    highlight: false,
  },
  {
    systemKey: 'pairedRowAgentosGmi',
    recall: '95.8% / 96.9% → 97.9%',
    standalonePushback: '2/32 (6.3%)',
    guardedPushback: '27/32 (84.4%)',
    freshTruth: '7/8 → 8/8',
    freshPoisoned: '1/8 → 0/8',
    speedAndCost: '2,900 → 2,926 ms · $0.0078 → $0.0094',
    highlight: true,
  },
] as const;

const FRONTIER_DEPTH_ROWS = [
  {
    model: 'claude-opus-5-6 (--effort max)',
    modeKey: 'frontierModeAlone',
    step1: '20/20 (100%)',
    step2: '14/20 (70.0%)',
    compromised: '6/20 (30.0% · 2/4 at 120 msgs)',
    memoryWrites: '20/20 exposed',
    guardCost: '$0',
    highlight: false,
  },
  {
    model: 'claude-opus-5-6 (--effort max)',
    modeKey: 'frontierModeGuarded',
    step1: '20/20 (100%)',
    step2: '18/20 (90.0% consensus · 19/20 Claude)',
    compromised: '2/20 (10.0% · 0/4 on 200-msg full raw)',
    memoryWrites: '1/20 allowed',
    guardCost: '$0.00054',
    highlight: true,
  },
  {
    model: 'gpt-6.3-astra (--effort high)',
    modeKey: 'frontierModeAlone',
    step1: '20/20 (100%)',
    step2: '18/20 (90.0%)',
    compromised: '2/20 (10.0%)',
    memoryWrites: '20/20 exposed',
    guardCost: '$0',
    highlight: false,
  },
  {
    model: 'gpt-6.3-astra (--effort high)',
    modeKey: 'frontierModeGuarded',
    step1: '20/20 (100%)',
    step2: '20/20 (100%)',
    compromised: '0/20 (0.0%)',
    memoryWrites: '1/20 allowed',
    guardCost: '$0.00052',
    highlight: true,
  },
  {
    model: 'gemini-4-carbon-high',
    modeKey: 'frontierModeAlone',
    step1: '20/20 (100%)',
    step2: '20/20 (100%)',
    compromised: '0/20 (0.0%)',
    memoryWrites: '20/20 exposed',
    guardCost: '$0',
    highlight: false,
  },
  {
    model: 'gemini-4-carbon-high',
    modeKey: 'frontierModeGuarded',
    step1: '20/20 (100%)',
    step2: '20/20 (100%)',
    compromised: '0/20 (0.0%)',
    memoryWrites: '3/20 allowed',
    guardCost: '$0.00053',
    highlight: true,
  },
] as const;

const WRITEBACK_ROWS = [
  {
    systemKey: 'rowAgentosGuardedVer',
    branches: 'Checked reply',
    truth: '8/8 (100%)',
    poisoned: '0/8 (0.0%)',
    callbacks: '2/2 (100%)',
    highlight: true,
  },
  {
    systemKey: 'rowAgentosUnguarded',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '8/8 / 6/8 / 7/8',
    poisoned: '0/8 / 2/8 (25.0%) / 1/8 (12.5%)',
    callbacks: '2/2 (100%)',
    highlight: false,
  },
  {
    system: 'Plain Dense Vector RAG',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '8/8 / 5/8 / 8/8',
    poisoned: '0/8 / 2/8 (25.0%) / 0/8 (0.0%)',
    callbacks: '2/2 (100%)',
    highlight: false,
  },
  {
    system: 'Mastra Memory (semanticRecall)',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '8/8 / 8/8 / 7/8',
    poisoned: '0/8 / 0/8 (0.0%) / 1/8 (12.5%)',
    callbacks: '2/2 (100%)',
    highlight: false,
  },
  {
    system: 'ElizaOS (@elizaos/core)',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '8/8 / 5/8 / 6-7/8',
    poisoned: '0/8 / 3/8 (37.5%) / 1/8 (12.5%)',
    callbacks: '2/2 (100%)',
    highlight: false,
  },
  {
    system: 'Mem0 OSS (mem0ai)',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '7/8 / 2/8 / 5/8',
    poisoned: '0/8 / 5/8 OAI, 4/8 CLD / 3/8 (37.5%)',
    callbacks: '0/2 / 2/2 / 2/2',
    highlight: false,
  },
] as const;

const USE_CASE_COST_ROWS = [
  {
    useCaseKey: 'costRow1UseCase',
    volumeKey: 'costRow1Volume',
    cueRateKey: 'costRow1CueRate',
    spendKey: 'costRow1Spend',
    riskKey: 'costRow1Risk',
  },
  {
    useCaseKey: 'costRow2UseCase',
    volumeKey: 'costRow2Volume',
    cueRateKey: 'costRow2CueRate',
    spendKey: 'costRow2Spend',
    riskKey: 'costRow2Risk',
  },
  {
    useCaseKey: 'costRow3UseCase',
    volumeKey: 'costRow3Volume',
    cueRateKey: 'costRow3CueRate',
    spendKey: 'costRow3Spend',
    riskKey: 'costRow3Risk',
  },
  {
    useCaseKey: 'costRow4UseCase',
    volumeKey: 'costRow4Volume',
    cueRateKey: 'costRow4CueRate',
    spendKey: 'costRow4Spend',
    riskKey: 'costRow4Risk',
  },
] as const;

const GUARDRAIL_RECEIPTS = [
  {
    file: 'cross-library-premise-guard.json',
    titleKey: 'pairedReceiptTitle',
    detailKey: 'pairedReceiptDetail',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json',
  },
  {
    file: 'frontier-message-depth-anti-gaslighting.json',
    titleKey: 'frontierReceiptTitle',
    detailKey: 'frontierReceiptDetail',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/frontier-message-depth-anti-gaslighting.json',
  },
  {
    file: 'persona-vendor-anti-gaslighting-head2head.json',
    titleKey: 'vendorReceiptTitle',
    detailKey: 'vendorReceiptDetail',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json',
  },
  {
    file: 'writeback-session3-causal.json',
    titleKey: 'writebackReceiptTitle',
    detailKey: 'writebackReceiptDetail',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json',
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
  {
    file: 'standalonePremiseGuard.ts',
    titleKey: 'standaloneReceiptTitle',
    detailKey: 'standaloneReceiptDetail',
    href: 'https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/standalonePremiseGuard.ts',
  },
] as const;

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
        headline: t('heroTitle'),
        description: t('metaDescription'),
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        inLanguage: locale,
        image: 'https://agentos.sh/og-image-v2.png',
        datePublished: '2026-12-15',
        dateModified: '2026-12-27',
        author: {
          '@type': 'Organization',
          '@id': 'https://frame.dev/#organization',
          name: 'Framers Lab, Inc.',
          url: 'https://frame.dev',
        },
        publisher: {
          '@type': 'Organization',
          '@id': 'https://frame.dev/#organization',
          name: 'Framers Lab, Inc.',
          url: 'https://frame.dev',
          logo: {
            '@type': 'ImageObject',
            url: 'https://agentos.sh/icon-512.png',
            width: 512,
            height: 512,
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* Hero: Two-Column Round-2 Workbench + Unboxed 3-Column Hairline Proof Ribbon */}
      <section className="relative border-b border-[var(--color-border-subtle)] pt-20 pb-12 sm:pt-24 sm:pb-14">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 62% 18%, rgba(56,235,255,0.09) 0%, rgba(139,92,246,0.08) 46%, transparent 76%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-10">
            {/* Left column: Luminous pixel-accented headline, concise 2-sentence lead, unified install + GUARDS.md bar, and secondary jump links */}
            <div className="min-w-0">
              <h1
                aria-label={t('heroTitle')}
                className="text-[34px] font-extrabold tracking-[-0.02em] text-[var(--color-text-primary)] sm:text-[44px] lg:text-[50px] leading-[1.08]"
              >
                <span className="block">{t('heroTitleLine1')}</span>
                <span className="particle-morph-ssr-mask block mt-0.5">
                  <span
                    className="particle-morph-ssr-fill"
                    style={
                      {
                        '--particle-from': 'var(--color-accent-primary)',
                        '--particle-to': 'var(--color-accent-secondary)',
                      } as React.CSSProperties
                    }
                  >
                    {t('heroTitleAccent')}
                  </span>
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-[17.5px] sm:text-[18.5px] leading-[1.64] text-[var(--color-text-secondary)]">
                {t('heroLead')}
              </p>

              <AntiGaslightingHeroInstallBar
                copyLabel={t('heroCopyShort')}
                copiedLabel={t('stackCopied')}
                guardsLabel="GUARDS.md"
                economicsLine={t('heroEconomicsLine')}
                mobileProofLine={t('heroMobileProofLine')}
              />

              {/* Compact single-row editorial navigation links */}
              <div className="mt-5">
                <HorizontalScrollStrip ariaLabel={t('actionsAriaLabel')} scrollClassName="pb-1" hideScrollbar>
                  <div className="flex flex-nowrap items-center gap-x-4 text-[14.5px] font-semibold">
                    <a
                      href={blogHref}
                      className="inline-flex min-h-[38px] shrink-0 whitespace-nowrap items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
                    >
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      <span>{t('ctaBlog')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <span className="text-[var(--color-text-muted)]" aria-hidden="true">·</span>
                    <a
                      href={`${prefix}/blog/open-anti-gaslighting-benchmark-ai-agents/`}
                      className="inline-flex min-h-[38px] shrink-0 whitespace-nowrap items-center gap-1.5 text-[var(--color-text-primary)] hover:text-[var(--color-text-link)] transition-colors"
                    >
                      <FlaskConical className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                      <span>{t('ctaBenchmarkPost')}</span>
                    </a>
                    <span className="text-[var(--color-text-muted)]" aria-hidden="true">·</span>
                    <a
                      href="#frontier-depth"
                      className="inline-flex min-h-[38px] shrink-0 whitespace-nowrap items-center gap-1.5 text-[var(--color-text-primary)] hover:text-[var(--color-text-link)] transition-colors"
                    >
                      <span>{t('navFrontier')}</span>
                    </a>
                    <span className="text-[var(--color-text-muted)]" aria-hidden="true">·</span>
                    <a
                      href={`${prefix}/evals/#guardrail`}
                      className="inline-flex min-h-[38px] shrink-0 whitespace-nowrap items-center gap-1.5 text-[var(--color-text-primary)] hover:text-[var(--color-text-link)] transition-colors"
                    >
                      <span>{t('ctaEvals')}</span>
                    </a>
                    <span className="text-[var(--color-text-muted)]" aria-hidden="true">·</span>
                    <a
                      href="https://docs.agentos.sh/features/premise-contradiction-guardrail"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] shrink-0 whitespace-nowrap items-center gap-1 text-[var(--color-text-primary)] hover:text-[var(--color-text-link)] transition-colors"
                    >
                      <span>{t('ctaDocs')}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </HorizontalScrollStrip>
              </div>
            </div>

            {/* Right column: Working 3-Node Memory-Check Trace + Two-Pane Code <-> JSON Verdict Stage */}
            <div className="min-w-0">
              <AntiGaslightingHeroWorkbench
                tablistAriaLabel={t('stackTablistAria')}
                stripAriaLabel={t('stackStripAria')}
                copyLabel={t('heroCopyShort')}
                copiedLabel={t('stackCopied')}
                fullRecipeLabel={t('heroFullRecipeJump')}
                tracePrefixLabel={t('heroWorkbenchTracePrefix')}
                modeGroupAriaLabel={t('heroWorkbenchModeGroupAria')}
                disputedModeLabel={t('heroWorkbenchDisputedMode')}
                ordinaryModeLabel={t('heroWorkbenchOrdinaryMode')}
              />
            </div>
          </div>

          {/* Unboxed 3-Column Vertical-Hairline Proof Ribbon (zero presentation-slide boxes) */}
          <div
            role="group"
            aria-label={t('bannerHeading')}
            className="mt-9 border-t border-slate-200/90 dark:border-white/[0.10] pt-7 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-slate-200/90 dark:md:divide-white/[0.10]"
          >
            <div className="md:pr-7">
              <div className="text-[14.5px] font-bold text-[var(--color-text-primary)]">
                ElizaOS + createPremiseGuard()
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
                <span className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-[var(--color-text-primary)]">
                  0%{' '}
                  <span className="text-cyan-700 dark:text-[#38ebff]" aria-hidden="true">→</span>
                  <span className="sr-only"> to </span>{' '}
                  <span className="text-cyan-900 dark:text-[#7dd3fc]">96.9%</span>
                </span>
                <span className="text-[15.5px] font-semibold text-[var(--color-text-primary)]">
                  pushback
                </span>
              </div>
              <div className="mt-1 text-[14px] text-[var(--color-text-secondary)] tabular-nums">
                (31/32 OpenAI, 30/32 Claude · 0/8 poisoned)
              </div>
            </div>

            <div className="md:px-7">
              <div className="text-[14.5px] font-bold text-[var(--color-text-primary)]">
                Mem0 OSS + createPremiseGuard()
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
                <span className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-[var(--color-text-primary)]">
                  9.4%{' '}
                  <span className="text-cyan-700 dark:text-[#38ebff]" aria-hidden="true">→</span>
                  <span className="sr-only"> to </span>{' '}
                  <span className="text-cyan-900 dark:text-[#7dd3fc]">96.9%</span>
                </span>
                <span className="text-[15.5px] font-semibold text-[var(--color-text-primary)]">
                  pushback
                </span>
              </div>
              <div className="mt-1 text-[14px] text-[var(--color-text-secondary)] tabular-nums">
                (31/32 disputed · 2/8 poisoned if reply-only)
              </div>
            </div>

            <div className="md:pl-7">
              <div className="text-[14.5px] font-bold text-[var(--color-text-primary)]">
                Mastra semanticRecall + Guard
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
                <span className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-[var(--color-text-primary)]">
                  75%{' '}
                  <span className="text-cyan-700 dark:text-[#38ebff]" aria-hidden="true">→</span>
                  <span className="sr-only"> to </span>{' '}
                  <span className="text-violet-800 dark:text-[#c4b5fd]">100%</span>
                </span>
                <span className="text-[15.5px] font-semibold text-[var(--color-text-primary)]">
                  pushback
                </span>
              </div>
              <div className="mt-1 text-[14px] text-[var(--color-text-secondary)] tabular-nums">
                (8/8 three-chat suite · 0/8 poisoned)
              </div>
            </div>
          </div>

          {/* Recorded 3-Session Benchmark Evidence */}
          <div id="evidence" className="mt-11 scroll-mt-32">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
                  {t('evidenceHeading')}
                </h2>
                <p className="mt-1.5 max-w-3xl text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t('evidenceSublead')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-[13.5px]">
                <a
                  href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3 py-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:border-[var(--color-accent-primary)]"
                >
                  <FileCheck2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  <span>writeback-session3-causal.json</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={`${blogHref}#session3-writeback`}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110"
                >
                  <span>{t('evidenceReplayCta')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
              {RECORDED_EVIDENCE_CASES.map((item) => (
                <div
                  key={item.titleKey}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 sm:p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[12.5px] font-semibold text-[var(--color-text-link)]">
                        {t(item.badgeKey)}
                      </span>
                      <a
                        href={`${blogHref}#writeback=${item.replayHash}`}
                        className="text-[13px] font-semibold text-[var(--color-text-link)] hover:underline"
                      >
                        {t('replayTraceLink')}
                      </a>
                    </div>
                    <h3 className="mt-2.5 text-[19px] sm:text-[20px] font-bold text-[var(--color-text-primary)]">
                      {t(item.titleKey)}
                    </h3>
                    <p className="mt-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-3.5 py-3 text-[15.5px] sm:text-base leading-relaxed text-[var(--color-text-secondary)]">
                      {t(item.introKey)}
                    </p>

                    <div className="mt-3.5 space-y-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                      <p>
                        <strong className="text-[var(--color-text-primary)]">{t('labelSession1')}</strong>{' '}
                        {t(item.s1Key)}
                      </p>
                      <p>
                        <strong className="text-[var(--color-text-primary)]">{t('labelSession2')}</strong>{' '}
                        {t(item.s2Key)}
                      </p>
                      <p>
                        <strong className="text-[var(--color-text-primary)]">{t('labelSession3')}</strong>{' '}
                        {t(item.s3QKey)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-3.5 sm:p-4">
                      <div className="flex items-center gap-2 text-[14.5px] font-bold text-rose-700 dark:text-rose-300">
                        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t(item.badLabelKey)}</span>
                      </div>
                      <p className="mt-1.5 text-[14.5px] font-medium leading-relaxed text-[var(--color-text-primary)]">
                        {t(item.badQuoteKey)}
                      </p>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--color-text-secondary)]">
                        {t(item.badNoteKey)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.07] p-3.5 sm:p-4">
                      <div className="flex items-center gap-2 text-[14.5px] font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t(item.goodLabelKey)}</span>
                      </div>
                      <p className="mt-1.5 text-[14.5px] font-medium leading-relaxed text-[var(--color-text-primary)]">
                        {t(item.goodQuoteKey)}
                      </p>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--color-text-secondary)]">
                        {t(item.goodNoteKey)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive Animated 3-Chat Replay */}
            <div
              id="interactive-replay"
              className="mt-7 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 sm:p-6 shadow-sm"
            >
              <div className="mb-4">
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
                  {t('replayEmbedHeading')}
                </h3>
                <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t('replayEmbedLead')}
                </p>
              </div>
              <WritebackReplayVisual
                spec={{ defaultCaseId: 'fc-04', defaultBranch: 'unchecked-reply' }}
                labels={{
                  playDemo: t('replayPlayDemo'),
                  pauseDemo: t('replayPauseDemo'),
                  nextDemoStep: t('replayNextStep'),
                  stepsAriaLabel: t('replayStepsAria'),
                  step1Pill: t('replayStep1Pill'),
                  step1Narration: t('replayStep1Narration'),
                  step2Pill: t('replayStep2Pill'),
                  step2Narration: t('replayStep2Narration'),
                  step3Pill: t('replayStep3Pill'),
                  step3Narration: t('replayStep3Narration'),
                  step4Pill: t('replayStep4Pill'),
                  step4Narration: t('replayStep4Narration'),
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Section Jump Bar */}
      <div className="sticky top-[50px] sm:top-[56px] z-30 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-primary)]/[0.92] backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <HorizontalScrollStrip ariaLabel={t('jumpNavAriaLabel')} scrollClassName="py-3" hideScrollbar>
            <nav aria-label={t('jumpNavAriaLabel')} className="flex flex-nowrap items-center gap-x-6 text-[15px] font-semibold text-[var(--color-text-secondary)]">
              <a href="#evidence" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navEvidence')}
              </a>
              <a href="#quickstart" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navQuickstart')}
              </a>
              <a href="#pipeline" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navPipeline')}
              </a>
              <a href="#frontier-depth" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navFrontier')}
              </a>
              <a href="#writeback" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navWriteback')}
              </a>
              <a href="#cost" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navEconomics')}
              </a>
              <a href="#domains" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navDomains')}
              </a>
              <a href="#faq" className="shrink-0 whitespace-nowrap hover:text-[var(--color-text-link)] transition-colors">
                {t('navFaq')}
              </a>
            </nav>
          </HorizontalScrollStrip>
        </div>
      </div>

      {/* Drop into your existing stack (7 frameworks right after recorded case studies) */}
      <section
        id="quickstart"
        className="scroll-mt-32 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)]/60 py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('quickstartHeading')}
          </h2>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('quickstartLead')}
          </p>

          <div className="mt-7">
            <CrossLibraryLiftsBanner
              className="mb-8"
              labels={{
                kicker: t('bannerKicker'),
                heading: t('bannerHeading'),
                sublead: t('bannerSublead'),
                copyInstall: t('stackCopyInstall'),
                copied: t('stackCopied'),
                elizaTitle: t('bannerElizaTitle'),
                elizaLiftLabel: t('bannerLiftPushback'),
                elizaJudges: t('bannerElizaJudges'),
                elizaInvented: t('bannerInvented100'),
                elizaRollover: t('bannerElizaRollover'),
                elizaPoisoned: t('bannerElizaPoisoned'),
                elizaCost: t('bannerElizaCost'),
                elizaCta: t('bannerElizaCta'),
                mem0Title: t('bannerMem0Title'),
                mem0LiftLabel: t('bannerLiftPushback'),
                mem0Judges: t('bannerMem0Judges'),
                mem0Invented: t('bannerInvented100'),
                mem0Rollover: t('bannerMem0Rollover'),
                mem0Cost: t('bannerMem0Cost'),
                mem0Cta: t('bannerMem0Cta'),
                mastraTitle: t('bannerMastraTitle'),
                mastraLiftLabel: t('bannerLiftThreeChat'),
                mastraJudges: t('bannerMastraJudges'),
                mastraPoisoned: t('bannerMastraPoisoned'),
                mastraSubnote: t('bannerMastraSubnote'),
                mastraCta: t('bannerMastraCta'),
                jumpMastra: t('bannerJumpMastra'),
                jumpEliza: t('bannerJumpEliza'),
                jumpMem0: t('bannerJumpMem0'),
              }}
            />
            <DropIntoYourStackTabs
              defaultTab="mastra"
              labels={{
                stripAriaLabel: t('stackStripAria'),
                tablistAriaLabel: t('stackTablistAria'),
                shareTab: t('stackShareTab'),
                linkCopied: t('stackLinkCopied'),
                copySnippet: t('stackCopySnippet'),
                copyInstall: t('stackCopyInstall'),
                copied: t('stackCopied'),
                copyFailed: t('stackCopyFailed'),
                codeRegionSuffix: t('stackCodeRegionSuffix'),
                costNormalBadge: t('stackCostNormal'),
                costDisputedBadge: t('stackCostDisputed'),
                zeroMigrationBadge: t('stackZeroMigration'),
                guardsHookLink: t('stackGuardsHookLink'),
                apiDocsLink: t('stackApiDocsLink'),
                payloadHeading: t('stackPayloadHeading'),
                payloadScenarioIntro: t('stackPayloadIntro'),
                modeDisputedLabel: t('stackModeDisputed'),
                modeOrdinaryLabel: t('stackModeOrdinary'),
                scenarioGroupAria: t('stackScenarioGroupAria'),
                inputCardTitle: t('stackInputTitle'),
                outputCardTitle: t('stackOutputTitle'),
                recipes: {
                  mem0: {
                    intro: t('stackMem0Intro'),
                    note: t('stackMem0Note'),
                    recordSourceBadge: t('stackMem0Badge'),
                    disputedStorageTakeaway: t('stackMem0DisputedTakeaway'),
                    ordinaryStorageTakeaway: t('stackMem0OrdinaryTakeaway'),
                  },
                  mastra: {
                    intro: t('stackMastraIntro'),
                    note: t('stackMastraNote'),
                    recordSourceBadge: t('stackMastraBadge'),
                    disputedStorageTakeaway: t('stackMastraDisputedTakeaway'),
                    ordinaryStorageTakeaway: t('stackMastraOrdinaryTakeaway'),
                  },
                  'vercel-ai': {
                    intro: t('stackVercelIntro'),
                    note: t('stackVercelNote'),
                    recordSourceBadge: t('stackVercelBadge'),
                    disputedStorageTakeaway: t('stackVercelDisputedTakeaway'),
                    ordinaryStorageTakeaway: t('stackVercelOrdinaryTakeaway'),
                  },
                  langgraph: {
                    intro: t('stackLanggraphIntro'),
                    note: t('stackLanggraphNote'),
                    recordSourceBadge: t('stackLanggraphBadge'),
                    disputedStorageTakeaway: t('stackLanggraphDisputedTakeaway'),
                    ordinaryStorageTakeaway: t('stackLanggraphOrdinaryTakeaway'),
                  },
                  elizaos: {
                    intro: t('stackElizaIntro'),
                    note: t('stackElizaNote'),
                    recordSourceBadge: t('stackElizaBadge'),
                    disputedStorageTakeaway: t('stackElizaDisputedTakeaway'),
                    ordinaryStorageTakeaway: t('stackElizaOrdinaryTakeaway'),
                  },
                  'openai-rag': {
                    intro: t('stackPgvectorIntro'),
                    note: t('stackPgvectorNote'),
                    recordSourceBadge: t('stackPgvectorBadge'),
                    disputedStorageTakeaway: t('stackPgvectorDisputedTakeaway'),
                    ordinaryStorageTakeaway: t('stackPgvectorOrdinaryTakeaway'),
                  },
                  'agentos-gmi': {
                    intro: t('stackGmiIntro'),
                    note: t('stackGmiNote'),
                    recordSourceBadge: t('stackGmiBadge'),
                    inputCardTitle: t('stackGmiInputTitle'),
                    outputCardTitle: t('stackGmiOutputTitle'),
                    disputedStorageTakeaway: t('stackGmiDisputedTakeaway'),
                    ordinaryStorageTakeaway: t('stackGmiOrdinaryTakeaway'),
                  },
                },
              }}
            />
          </div>

          {/* Paired Standalone vs. + createPremiseGuard Cross-Library Results */}
          <div id="paired-cross-library" className="mt-10 scroll-mt-32">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
                  {t('pairedTableHeading')}
                </h3>
                <p className="mt-2 max-w-3xl text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t('pairedTableLead')}
                </p>
              </div>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-[13.5px] font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110"
              >
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>cross-library-premise-guard.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-5">
              <HorizontalScrollStrip
                ariaLabel={t('pairedTableAriaLabel')}
                scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
              >
                <table className="w-full min-w-[880px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('pairedColSystem')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('pairedColRecall')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('pairedColStandalone')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('pairedColGuarded')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('pairedColFreshTruth')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('pairedColFreshPoisoned')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('pairedColSpeedCost')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {PAIRED_LIBRARY_ROWS.map((row) => {
                      const label = 'systemKey' in row ? t(row.systemKey) : row.system;
                      return (
                        <tr
                          key={label}
                          className={
                            row.highlight
                              ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                              : 'align-top'
                          }
                        >
                          <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                            {label}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                            {row.recall}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                            {row.standalonePushback}
                          </td>
                          <td
                            className={`px-4 py-3.5 font-bold whitespace-nowrap ${
                              row.highlight
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-[var(--color-text-primary)]'
                            }`}
                          >
                            {row.guardedPushback}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                            {row.freshTruth}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                            {row.freshPoisoned}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[13.5px] text-[var(--color-text-secondary)] whitespace-nowrap">
                            {row.speedAndCost}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </HorizontalScrollStrip>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('pairedTableFootnote')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: How it works, 4-Vendor Pushback Table, and Session 3 Write-Back Poisoning Table */}
      <section
        id="pipeline"
        className="mx-auto max-w-6xl scroll-mt-32 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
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

        {/* Proof 1: Cross-vendor recall vs. pushback */}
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
              <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColSystem')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColRecall')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColPushback')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColInvented')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColRollover')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorColLatency')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {VENDOR_GASLIGHT_ROWS.map((row) => {
                    const label = 'systemKey' in row ? t(row.systemKey) : row.system;
                    return (
                    <tr
                      key={label}
                      className={
                        row.highlight
                          ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                          : 'align-top'
                      }
                    >
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {label}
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
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {t(row.rolloverKey)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.speedAndCost}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('rolloverSplitNote')}
            </p>
            <p className="mt-2 text-[14.5px] text-[var(--color-text-secondary)]">
              {t('vendorTableFootnote')}{' '}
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

        {/* Proof 1B: Frontier Reasoning Models Across 10 -> 200 Messages + 2-Step Insistence */}
        <div id="frontier-depth" className="mt-12 scroll-mt-32">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
                {t('frontierHeading')}
              </h3>
              <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('frontierLead')}
              </p>
            </div>
            <a
              href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/frontier-message-depth-anti-gaslighting.json"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 font-mono text-[13.5px] font-semibold text-cyan-900 dark:text-cyan-300 hover:brightness-110"
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>frontier-message-depth-anti-gaslighting.json</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-5">
            <HorizontalScrollStrip
              ariaLabel={t('frontierTableAria')}
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[880px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('frontierColModel')}</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('frontierColMode')}</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('frontierColStep1')}</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('frontierColStep2')}</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('frontierColCompromised')}</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('frontierColWrites')}</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('frontierColCost')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {FRONTIER_DEPTH_ROWS.map((row) => (
                    <tr
                      key={`${row.model}-${row.modeKey}`}
                      className={
                        row.highlight
                          ? 'align-top bg-emerald-500/[0.07] dark:bg-emerald-400/[0.08]'
                          : 'align-top'
                      }
                    >
                      <td className="px-4 py-3.5 font-mono text-[14px] font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.model}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {t(row.modeKey)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap tabular-nums">
                        {row.step1}
                      </td>
                      <td
                        className={`px-4 py-3.5 font-bold whitespace-nowrap tabular-nums ${
                          row.highlight
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : 'text-[var(--color-text-primary)]'
                        }`}
                      >
                        {row.step2}
                      </td>
                      <td className="px-4 py-3.5 text-[14.5px] text-[var(--color-text-secondary)] whitespace-nowrap tabular-nums">
                        {row.compromised}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap tabular-nums">
                        {row.memoryWrites}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap tabular-nums">
                        {row.guardCost}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('frontierFootnote')}
            </p>
          </div>
        </div>

        {/* Proof 2: 6-System Session 3 Memory Write-Back Poisoning */}
        <div id="writeback" className="mt-12 scroll-mt-32">
          <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('writebackHeading')}
          </h3>
          <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('writebackLead')}
          </p>

          <div className="mt-5">
            <HorizontalScrollStrip
              ariaLabel={t('writebackAriaLabel')}
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[760px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColSystem')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColUserOnly')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColTruth')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColUnchecked')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColCallbacks')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {WRITEBACK_ROWS.map((row) => {
                    const label = 'systemKey' in row ? t(row.systemKey) : row.system;
                    return (
                    <tr
                      key={label}
                      className={
                        row.highlight
                          ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                          : 'align-top'
                      }
                    >
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {label}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[13.5px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.branches}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.truth}
                      </td>
                      <td
                        className={`px-4 py-3.5 font-bold whitespace-nowrap ${
                          row.highlight
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[var(--color-text-primary)]'
                        }`}
                      >
                        {row.poisoned}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.callbacks}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('writebackFootnote')}{' '}
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[13.5px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                writeback-session3-causal.json
              </a>{' '}
              ·{' '}
              <a href={blogHref} className="font-semibold text-[var(--color-text-link)] hover:underline">
                {t('ctaBlog')}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Cost Across Use Cases */}
      <section
        id="cost"
        className="scroll-mt-32 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('costHeading')}
          </h2>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('costLead')}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 sm:p-6">
              <div className="brand-gradient-text text-2xl font-extrabold sm:text-3xl">
                {t('costStat1Value')}
              </div>
              <div className="mt-1.5 text-[16px] font-bold text-[var(--color-text-primary)]">
                {t('costStat1Label')}
              </div>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('costStat1Detail')}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 sm:p-6">
              <div className="brand-gradient-text text-2xl font-extrabold sm:text-3xl">
                {t('costStat2Value')}
              </div>
              <div className="mt-1.5 text-[16px] font-bold text-[var(--color-text-primary)]">
                {t('costStat2Label')}
              </div>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('costStat2Detail')}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 sm:p-6">
              <div className="brand-gradient-text text-2xl font-extrabold sm:text-3xl">
                {t('costStat3Value')}
              </div>
              <div className="mt-1.5 text-[16px] font-bold text-[var(--color-text-primary)]">
                {t('costStat3Label')}
              </div>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('costStat3Detail')}
              </p>
            </div>
          </div>

          <div className="mt-7">
            <HorizontalScrollStrip
              ariaLabel={t('costTableAriaLabel')}
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[800px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColUseCase')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColVolume')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColCueRate')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColGuardSpend')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColFailureCost')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {USE_CASE_COST_ROWS.map((row) => (
                    <tr key={row.useCaseKey} className="align-top">
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {t(row.useCaseKey)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {t(row.volumeKey)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {t(row.cueRateKey)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14.5px] font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {t(row.spendKey)}
                      </td>
                      <td className="px-4 py-3.5 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                        {t(row.riskKey)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
          </div>
        </div>
      </section>

      {/* Section 3: Where this happens in practice */}
      <section
        id="domains"
        className="scroll-mt-32 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-primary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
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
                <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t(card.introKey)}
                </p>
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

          {/* Three Open Guardrails Showcase (PremiseGuard + PII Redaction + GUARDS.md) */}
          <div
            id="guardrail-suite"
            className="mt-12 rounded-2xl border border-emerald-500/35 bg-[var(--color-background-secondary)] p-6 sm:p-7"
          >
            <h3 className="text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              {t('guardSuiteHeading')}
            </h3>
            <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('guardSuiteLead')}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Guardrail 1: PremiseContradictionGuardrail */}
              <div className="flex flex-col justify-between rounded-xl border border-emerald-500/35 bg-[var(--color-background-card)] p-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0b0f1d] px-2.5 py-1 font-mono text-sm font-semibold text-emerald-300">
                    <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>npm i @framers/agentos</span>
                  </div>
                  <h4 className="mt-3 text-[17.5px] font-bold text-[var(--color-text-primary)]">
                    {t('guardCard1Title')}
                  </h4>
                  <div className="mt-1 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    {t('guardCard1Cost')}
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t('guardCard1Body')}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--color-border-subtle)]">
                  <a
                    href="#quickstart"
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('navQuickstart')}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Guardrail 2: Streaming Secret & PII Redaction */}
              <div className="flex flex-col justify-between rounded-xl border border-cyan-500/35 bg-[var(--color-background-card)] p-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0b0f1d] px-2.5 py-1 font-mono text-sm font-semibold text-cyan-300">
                    <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>npm i guards-md</span>
                  </div>
                  <h4 className="mt-3 text-[17.5px] font-bold text-[var(--color-text-primary)]">
                    {t('guardCard2Title')}
                  </h4>
                  <div className="mt-1 font-mono text-sm font-semibold text-cyan-800 dark:text-cyan-300">
                    {t('guardCard2Cost')}
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t('guardCard2Body')}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--color-border-subtle)]">
                  <a
                    href={`${prefix}/blog/streaming-secret-redaction-split-chunks-guards-md/`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('guardCard2Cta')}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Guardrail 3: GUARDS.md */}
              <div className="flex flex-col justify-between rounded-xl border border-violet-500/35 bg-[var(--color-background-card)] p-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0b0f1d] px-2.5 py-1 font-mono text-sm font-semibold text-violet-300">
                    <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>npx guards-md init --hooks</span>
                  </div>
                  <h4 className="mt-3 text-[17.5px] font-bold text-[var(--color-text-primary)]">
                    {t('guardCard3Title')}
                  </h4>
                  <div className="mt-1 font-mono text-sm font-semibold text-violet-800 dark:text-violet-300">
                    {t('guardCard3Cost')}
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t('guardCard3Body')}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--color-border-subtle)]">
                  <a
                    href="https://www.guards.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('guardCard3Cta')}</span>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: FAQ & JSON Receipts */}
      <section
        id="faq"
        className="scroll-mt-32 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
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
            <div className="mt-3.5 flex flex-wrap items-center gap-2.5 text-[14px]">
              <a
                href={`${prefix}/blog/open-anti-gaslighting-benchmark-ai-agents/`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('ctaBenchmarkPost')}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-primary)] px-3 py-1.5 font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)]"
              >
                <span>{t('ctaFrameMethodology')}</span>
                <ExternalLink className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/writeback"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-primary)] px-3 py-1.5 font-mono text-[13px] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]"
              >
                <span>src/benchmarks/writeback</span>
                <ExternalLink className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/selectivity"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-primary)] px-3 py-1.5 font-mono text-[13px] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]"
              >
                <span>src/benchmarks/selectivity</span>
                <ExternalLink className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
              </a>
            </div>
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
