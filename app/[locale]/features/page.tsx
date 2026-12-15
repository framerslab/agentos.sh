import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, Brain, ShieldCheck } from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { AgencySection } from '@/components/sections/agency-section';
import { CTASection } from '@/components/sections/cta-section';
import { SectionSkeleton } from '@/components/ui/section-skeleton';

const EmergentSectionLazy = dynamic(
  () => import('@/components/sections/emergent-section').then((m) => m.EmergentSection),
  { ssr: false, loading: () => <SectionSkeleton minHeight={600} contentHeightClass="h-96" /> },
);

const AdaptiveSectionLazy = dynamic(
  () => import('@/components/sections/adaptive-section').then((m) => m.AdaptiveSection),
  { ssr: false, loading: () => <SectionSkeleton minHeight={600} contentHeightClass="h-96" /> },
);

const CognitiveSectionLazy = dynamic(
  () => import('@/components/sections/cognitive-section').then((m) => m.CognitiveSection),
  { ssr: false, loading: () => <SectionSkeleton minHeight={600} contentHeightClass="h-96" /> },
);

const FeaturesGridClientLazy = dynamic(
  () => import('@/components/sections/features-grid-client'),
  { ssr: false, loading: () => <SectionSkeleton minHeight={600} contentHeightClass="h-96" /> },
);

const SkylineSectionLazy = dynamic(
  () => import('@/components/sections/skyline-section').then((m) => m.SkylineSection),
  { ssr: false, loading: () => <SectionSkeleton minHeight={500} contentHeightClass="h-80" /> },
);

const WorkbenchCTALazy = dynamic(
  () => import('@/components/sections/workbench-cta').then((m) => m.WorkbenchCTA),
  { ssr: false, loading: () => <SectionSkeleton minHeight={400} contentHeightClass="h-48" /> },
);

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const title = 'AgentOS Features: Multi-Agent Orchestration, Cognitive Memory & Anti-Sycophancy Guardrails';
  const description =
    'AgentOS features for the Apache-2.0 TypeScript AI agent framework: 6 multi-agent collaboration strategies, bounded 500-session cognitive memory, PremiseContradictionGuardrail (0% to 90.6% false-premise pushback), runtime tool generation, specialist spawning, and 14 LLM providers.';
  const path = '/features';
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
      images: [{ url: '/og-image-v2.png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function FeaturesPage({ params: { locale } }: Props) {
  const tGmi = await getTranslations({ locale: locale as Locale, namespace: 'gmiPage' });
  const tFooter = await getTranslations({ locale: locale as Locale, namespace: 'footer' });
  const gmiHref = locale === 'en' ? '/gmi/' : `/${locale}/gmi/`;
  const guardrailHref = locale === 'en' ? '/anti-gaslighting/' : `/${locale}/anti-gaslighting/`;
  const evalsHref = locale === 'en' ? '/evals/' : `/${locale}/evals/`;
  return (
    <div className="min-h-screen overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'Features', item: canonical(locale, '/features') },
            ],
          }),
        }}
      />

      {/* Page intro — SSR-rendered immediately for fast LCP */}
      <section className="mx-auto max-w-5xl px-4 pb-8 pt-24 sm:px-6 sm:pt-28 lg:px-8">
        <h1 className="gradient-text text-4xl font-extrabold tracking-tight sm:text-5xl">
          Features
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-[var(--color-text-secondary)]">
          Multi-agent orchestration, bounded cognitive memory, active anti-sycophancy guardrails,
          runtime tool generation, specialist spawning, enterprise infrastructure, and the extension
          catalog. Each section explains one capability surface in detail.
        </p>

        {/* GMI Architecture & Guardrails Spotlight */}
        <div className="mt-7 flex flex-col items-start justify-between gap-4 rounded-2xl border border-violet-500/30 dark:border-cyan-400/25 bg-violet-500/[0.06] dark:bg-cyan-400/[0.05] p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[17px] font-bold text-[var(--color-text-primary)]">
              <Brain className="h-5 w-5 text-[var(--color-text-link)] shrink-0" aria-hidden="true" />
              <span>{tGmi('spotlightTitle')}</span>
            </div>
            <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
              {tGmi('spotlightDescription')}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[14px] font-semibold text-[var(--color-text-primary)]">
              <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-0.5">
                {tGmi('spotlightBadgePushback')}
              </span>
              <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3 py-0.5">
                {tGmi('spotlightBadgeRecall')}
              </span>
              <span className="rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-0.5">
                {tGmi('spotlightBadgeCost')}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={guardrailHref}
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#059669_0%,#0e7490_55%,#6d28d9_100%)] px-4 py-2 text-[15px] font-semibold text-white border border-white/15 hover:brightness-110 transition-all"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{tFooter('antiGaslighting')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={gmiHref}
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <span>{tGmi('spotlightCta')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={evalsHref}
              className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <span>{tFooter('evals')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Above-the-fold interactive section rendered via SSR for instant LCP */}
      <AgencySection />

      {/* Below-the-fold sections lazy-loaded */}
      <div className="lazy-section-lg">
        <EmergentSectionLazy />
      </div>

      <div className="lazy-section-lg">
        <AdaptiveSectionLazy />
      </div>

      <section className="lazy-section-lg">
        <CognitiveSectionLazy />
      </section>

      <div className="lazy-section-lg">
        <FeaturesGridClientLazy />
      </div>

      <section className="lazy-section">
        <SkylineSectionLazy />
      </section>

      <div className="lazy-section-sm">
        <WorkbenchCTALazy />
      </div>

      <div className="lazy-section-sm">
        <CTASection />
      </div>
    </div>
  );
}
