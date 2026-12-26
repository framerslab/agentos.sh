import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Database,
  ExternalLink,
  FileCode2,
  FileCheck2,
  Github,
  Layers,
  Lock,
  Radio,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { GuardsHeroActions } from '@/components/guards/GuardsHeroActions';
import { GuardsStreamPlayground } from '@/components/guards/GuardsStreamPlayground';
import { GuardsComparisonTable } from '@/components/guards/GuardsComparisonTable';
import { GuardsStackTabs } from '@/components/guards/GuardsStackTabs';
import { TIER0_CATEGORIES } from '@/lib/guards/tier0-stream-engine';
import { CTASection } from '@/components/sections/cta-section';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'guardsPage' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  const path = '/guards';
  const url = canonical(locale, path);

  return {
    title,
    description,
    keywords: [
      'GUARDS.md',
      'AgentOS Guardrails Standard',
      'Framers Lab Inc',
      'streaming PII redaction',
      'AI agent guardrails TypeScript',
      'coding agent secret redaction',
      'SSE token streaming guardrails',
      'anti-gaslighting memory guardrail',
      'MCP tool guardrails',
      'framework-agnostic AI guardrails',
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
          alt: title,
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

const FIVE_BOUNDARIES = [
  {
    icon: ShieldCheck,
    num: '01',
    policyKey: 'boundaries.input',
    titleKey: 'boundary1Title',
    bodyKey: 'boundary1Body',
    invariantKey: 'boundary1Invariant',
  },
  {
    icon: Wrench,
    num: '02',
    policyKey: 'boundaries.tool_call',
    titleKey: 'boundary2Title',
    bodyKey: 'boundary2Body',
    invariantKey: 'boundary2Invariant',
  },
  {
    icon: Cpu,
    num: '03',
    policyKey: 'boundaries.tool_output',
    titleKey: 'boundary3Title',
    bodyKey: 'boundary3Body',
    invariantKey: 'boundary3Invariant',
  },
  {
    icon: Radio,
    num: '04',
    policyKey: 'boundaries.stream_output',
    titleKey: 'boundary4Title',
    bodyKey: 'boundary4Body',
    invariantKey: 'boundary4Invariant',
  },
  {
    icon: Database,
    num: '05',
    policyKey: 'boundaries.memory_write',
    titleKey: 'boundary5Title',
    bodyKey: 'boundary5Body',
    invariantKey: 'boundary5Invariant',
  },
] as const;

const RECEIPTS = [
  {
    file: 'GUARDS.md',
    titleKey: 'receiptSpecTitle',
    detailKey: 'receiptSpecDetail',
    href: '/GUARDS.md',
    external: false,
  },
  {
    file: 'streaming-pii-secret-redaction.json',
    titleKey: 'receiptStreamTitle',
    detailKey: 'receiptStreamDetail',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/streaming-pii-secret-redaction.json',
    external: true,
  },
  {
    file: 'cross-library-premise-guard.json',
    titleKey: 'receiptPremiseTitle',
    detailKey: 'receiptPremiseDetail',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json',
    external: true,
  },
  {
    file: 'writeback-session3-causal.json',
    titleKey: 'receiptWritebackTitle',
    detailKey: 'receiptWritebackDetail',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json',
    external: true,
  },
] as const;

export default async function GuardsPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'guardsPage' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const pageUrl = canonical(locale, '/guards');

  const secretsList = TIER0_CATEGORIES.filter((c) => c.group === 'secrets');
  const financialList = TIER0_CATEGORIES.filter((c) => c.group === 'financial');
  const clinicalList = TIER0_CATEGORIES.filter((c) => c.group === 'clinical');
  const piiList = TIER0_CATEGORIES.filter((c) => c.group === 'pii');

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
        datePublished: '2026-12-26',
        dateModified: '2026-12-26',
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

      {/* Section 1: Above-the-Fold Split Hero + Live In-Browser Streaming Redactor */}
      <section className="relative border-b border-[var(--color-border-subtle)] pt-24 pb-12 sm:pt-28 sm:pb-16">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(16,185,129,0.13) 0%, rgba(14,116,144,0.08) 46%, transparent 78%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
            {/* Left column: Provenance + H1 + Lead + Single-Row Actions */}
            <div className="min-w-0 space-y-5">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1.5 text-[14px] font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />
                <span>{t('provenanceBadge')}</span>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-[50px] leading-[1.08]">
                {t('heroTitle')}
              </h1>

              <p className="text-[18px] sm:text-[19px] leading-[1.68] text-[var(--color-text-secondary)]">
                {t('heroLead')}
              </p>

              <p className="text-[16px] leading-[1.65] text-[var(--color-text-secondary)]">
                {t('heroSublead')}
              </p>

              <div className="pt-1">
                <GuardsHeroActions
                  stripAriaLabel={t('actionsAriaLabel')}
                  openRawLabel={t('ctaOpenRaw')}
                  tryDemoLabel={t('ctaTryDemo')}
                  stackRecipesLabel={t('ctaStackRecipes')}
                  compareLabel={t('ctaCompare')}
                  copiedLabel={t('copied')}
                  copyFailedLabel={t('copyFailed')}
                  copyInstallAriaLabel={t('copyInstallAria')}
                />
              </div>

              {/* Compact measured headline metrics strip */}
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3.5 py-3">
                  <dt className="text-[14px] text-[var(--color-text-secondary)]">{t('statCategoriesLabel')}</dt>
                  <dd className="mt-1 font-mono text-2xl font-bold text-[var(--color-text-primary)]">35</dd>
                </div>
                <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3.5 py-3">
                  <dt className="text-[14px] text-[var(--color-text-secondary)]">{t('statBoundariesLabel')}</dt>
                  <dd className="mt-1 font-mono text-2xl font-bold text-[var(--color-text-primary)]">5</dd>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3.5 py-3">
                  <dt className="text-[14px] text-[var(--color-text-secondary)]">{t('statDiffFpLabel')}</dt>
                  <dd className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">0/12</dd>
                </div>
              </dl>
            </div>

            {/* Right column: Live Interactive Pure-TS Streaming Playground */}
            <div className="min-w-0">
              <GuardsStreamPlayground
                labels={{
                  presetStripAria: t('playgroundPresetAria'),
                  splitStripAria: t('playgroundSplitAria'),
                  streamLive: t('playgroundStreamLive'),
                  streamingLabel: t('playgroundStreaming'),
                  resetLabel: t('playgroundReset'),
                  editInputLabel: t('playgroundEditInput'),
                  naiveHeading: t('playgroundNaiveHeading'),
                  guardedHeading: t('playgroundGuardedHeading'),
                  auditReceiptLabel: t('playgroundAuditReceipt'),
                  leaksUnit: t('playgroundLeaksUnit'),
                  diffFpUnit: t('playgroundDiffFpUnit'),
                  chunksUnit: t('playgroundChunksUnit'),
                  holdbackActiveLabel: t('playgroundHoldbackLabel'),
                  emptyHelper: t('playgroundEmptyHelper'),
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Single-Row 10-Tab Integration Switcher (GUARDS.md + 9 Stacks) */}
      <section
        id="integrations"
        className="scroll-mt-24 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-3xl space-y-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t('integrationsHeading')}
            </h2>
            <p className="text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
              {t('integrationsLead')}
            </p>
          </div>

          <GuardsStackTabs
            labels={{
              stripAriaLabel: t('tabsStripAria'),
              tablistAriaLabel: t('tabsListAria'),
              shareTab: t('shareTab'),
              linkCopied: t('linkCopied'),
              copySnippet: t('copySnippet'),
              copied: t('copied'),
              copyFailed: t('copyFailed'),
              openRawFile: t('openRawFile'),
            }}
          />
        </div>
      </section>

      {/* Section 3: Sortable Capability & Streaming Latency Comparison Table */}
      <section
        id="compare"
        className="scroll-mt-24 border-b border-[var(--color-border-subtle)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-3xl space-y-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t('compareHeading')}
            </h2>
            <p className="text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
              {t('compareLead')}
            </p>
          </div>

          <GuardsComparisonTable
            labels={{
              stripAriaLabel: t('compareTableAria'),
              colSystem: t('colSystem'),
              colRuntime: t('colRuntime'),
              colStreaming: t('colStreaming'),
              colDiffImmunity: t('colDiffImmunity'),
              colMemoryGate: t('colMemoryGate'),
              colTier0Cost: t('colTier0Cost'),
              colSource: t('colSource'),
              sortHint: t('compareSortHint'),
            }}
          />
        </div>
      </section>

      {/* Section 4: Measured Evidence (Why Code-Layer Guardrails Are Needed) */}
      <section className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-3xl space-y-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t('whyHeading')}
            </h2>
            <p className="text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
              {t('whyLead')}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <article className="rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-6 sm:p-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[14px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>{t('pillar1Badge')}</span>
              </div>
              <h3 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                {t('pillar1Title')}
              </h3>
              <p className="text-[17px] leading-[1.68] text-[var(--color-text-secondary)]">
                {t('pillar1Body')}
              </p>
              <a
                href={`${prefix}/anti-gaslighting/`}
                className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('pillar1Link')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </article>

            <article className="rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-6 sm:p-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-[14px] font-semibold text-cyan-700 dark:text-cyan-300">
                <Radio className="h-4 w-4" aria-hidden="true" />
                <span>{t('pillar2Badge')}</span>
              </div>
              <h3 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                {t('pillar2Title')}
              </h3>
              <p className="text-[17px] leading-[1.68] text-[var(--color-text-secondary)]">
                {t('pillar2Body')}
              </p>
              <a
                href="#playground"
                className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('pillar2Link')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </article>
          </div>
        </div>
      </section>

      {/* Section 5: Five-Boundary Agnostic Architecture + Monotonic Inheritance */}
      <section
        id="boundaries"
        className="scroll-mt-24 border-b border-[var(--color-border-subtle)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-3xl space-y-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t('boundariesHeading')}
            </h2>
            <p className="text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
              {t('boundariesLead')}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {FIVE_BOUNDARIES.map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.num}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5 space-y-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                        {b.num}
                      </span>
                    </div>
                    <h3 className="text-[18px] font-bold text-[var(--color-text-primary)]">
                      {t(b.titleKey)}
                    </h3>
                    <code className="inline-block rounded bg-[var(--color-background-secondary)] px-2 py-0.5 font-mono text-[14px] text-[var(--color-text-link)]">
                      {b.policyKey}
                    </code>
                    <p className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                      {t(b.bodyKey)}
                    </p>
                  </div>
                  <p className="m-0 border-t border-[var(--color-border-subtle)] pt-3 text-[14px] font-medium text-[var(--color-text-primary)]">
                    {t(b.invariantKey)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 space-y-2">
            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
              {t('inheritanceTitle')}
            </h3>
            <p className="m-0 text-[16px] leading-[1.68] text-[var(--color-text-secondary)]">
              {t('inheritanceBody')}
            </p>
          </div>
        </div>
      </section>

      {/* Section 6: Expandable 35-Category Tier-0 Reference & Honest Compliance Scope */}
      <section
        id="categories"
        className="scroll-mt-24 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-3xl space-y-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t('categoriesHeading')}
            </h2>
            <p className="text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
              {t('categoriesLead')}
            </p>
          </div>

          <div className="space-y-3">
            {[
              { id: 'secrets', title: t('groupSecretsTitle'), items: secretsList, open: true },
              { id: 'financial', title: t('groupFinancialTitle'), items: financialList, open: false },
              { id: 'clinical', title: t('groupClinicalTitle'), items: clinicalList, open: false },
              { id: 'pii', title: t('groupPiiTitle'), items: piiList, open: false },
            ].map((group) => (
              <details
                key={group.id}
                open={group.open}
                className="group rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)]"
              >
                <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 px-5 py-4 text-[18px] font-bold text-[var(--color-text-primary)] list-none">
                  <span className="inline-flex items-center gap-2.5">
                    <Layers className="h-5 w-5 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
                    <span>{group.title}</span>
                  </span>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-[var(--color-text-secondary)] transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="border-t border-[var(--color-border-subtle)] px-5 py-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <code className="font-mono text-[14px] font-bold text-[var(--color-text-primary)]">
                            {item.id}
                          </code>
                          <span className="rounded px-2 py-0.5 font-mono text-[14px] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)]">
                            {item.vaultable ? t('vaultEligible') : t('nonVaultable')}
                          </span>
                        </div>
                        <p className="m-0 text-[15px] leading-snug text-[var(--color-text-secondary)]">
                          {item.validation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            ))}
          </div>

          {/* Honest Escalation & Compliance Scope */}
          <div className="grid gap-5 md:grid-cols-2 pt-2">
            <div className="rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-6 space-y-2.5">
              <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
                {t('nerTitle')}
              </h3>
              <p className="m-0 text-[16px] leading-[1.68] text-[var(--color-text-secondary)]">
                {t('nerBody')}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-6 space-y-2.5">
              <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
                {t('complianceTitle')}
              </h3>
              <p className="m-0 text-[16px] leading-[1.68] text-[var(--color-text-secondary)]">
                {t('complianceBody')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Open Receipts & FAQ */}
      <section id="receipts" className="scroll-mt-24 border-b border-[var(--color-border-subtle)] py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-3xl space-y-2">
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {t('receiptsHeading')}
                </h2>
                <p className="text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
                  {t('receiptsLead')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <a
                  href="https://docs.agentos.sh/features/guardrails"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)]"
                >
                  <FileCode2 className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaDocs')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://github.com/framerslab/agentos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)]"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ctaGithub')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {RECEIPTS.map((r) => (
                <a
                  key={r.file}
                  href={r.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5 transition-colors hover:border-[var(--color-accent-primary)]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-mono text-[14px] font-semibold text-[var(--color-text-link)]">
                        <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{r.file}</span>
                      </span>
                      <ExternalLink
                        className="h-4 w-4 shrink-0 text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-link)]"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="text-[18px] font-bold text-[var(--color-text-primary)]">
                      {t(r.titleKey)}
                    </h3>
                    <p className="m-0 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                      {t(r.detailKey)}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* FAQ */}
          <div id="faq" className="scroll-mt-24 space-y-5">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('faqHeading')}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {faqItems.map((item, idx) => (
                <article
                  key={idx}
                  className="rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-6 space-y-2.5"
                >
                  <h3 className="text-[18px] font-bold text-[var(--color-text-primary)]">
                    {item.q}
                  </h3>
                  <p className="m-0 text-[16px] leading-[1.68] text-[var(--color-text-secondary)]">
                    {item.a}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CTASection />
    </div>
  );
}
