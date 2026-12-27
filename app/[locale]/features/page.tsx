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

/** Shared classes for the GMI spotlight links and proof chips. */
const SPOT_LINK =
  'inline-flex w-full min-w-0 max-w-full min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-center text-[14px] font-semibold leading-5 whitespace-normal hover:underline underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#6234b3] dark:focus-visible:outline-[#39e6fc] sm:w-auto sm:gap-2 sm:px-3 sm:text-[15px] lg:px-4';
const SPOT_SECONDARY =
  'border-[#556783] bg-white text-[#081124] dark:border-[#8497ad] dark:bg-[#111d27] dark:text-[#f4f8ff]';
const SPOT_PRIMARY =
  'col-span-full border-[#005953] bg-[linear-gradient(110deg,#005953_0%,#174989_50%,#5424ae_100%)] text-white dark:border-[#8497ad]';
const SPOT_CHIP =
  'max-w-full rounded-full border px-3 py-1 text-[14px] font-semibold leading-5 sm:py-1.5 sm:text-[15px]';
/** The four layers drawn beside the GMI spotlight, top to bottom, with their accent colours. */
const SPOT_LAYERS = [
  ['persona', 'text-[#007187] dark:text-[#26e0ef]'],
  ['mood', 'text-[#3054b7] dark:text-[#77a6ff]'],
  ['memory', 'text-[#7031a8] dark:text-[#bb83ff]'],
  ['guardrail', 'text-[#9e296f] dark:text-[#ff98d7]'],
] as const;

export default async function FeaturesPage({ params: { locale } }: Props) {
  const tGmi = await getTranslations({ locale: locale as Locale, namespace: 'gmiPage' });
  const tFooter = await getTranslations({ locale: locale as Locale, namespace: 'footer' });
  const spot = (key: string) => tGmi(`featuresSpotlight.${key}`);
  const gmiHref = locale === 'en' ? '/gmi/' : `/${locale}/gmi/`;
  const guardsStandardHref = 'https://guards.md/';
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

        {/* GMI spotlight: one text column plus a layer diagram on large screens. */}
        <section
          aria-labelledby="features-gmi"
          className="mt-7 grid w-full min-w-0 max-w-full grid-cols-1 items-center gap-0 rounded-2xl border border-violet-500/30 bg-[#f7f5ff] p-4 text-[#081124] [overflow-wrap:anywhere] dark:border-cyan-400/25 dark:bg-[#08141d] dark:text-[#f4f8ff] sm:p-6 lg:grid-cols-[minmax(0,1fr)_272px] lg:gap-8 lg:px-8 lg:py-7"
        >
          <div className="min-w-0">
            <h2
              id="features-gmi"
              className="m-0 flex items-center gap-3 text-[21px] font-bold leading-6 tracking-tight sm:text-[24px] sm:leading-8"
            >
              <Brain className="h-7 w-7 shrink-0 text-[#6234b3] dark:text-[#39e6fc]" aria-hidden="true" />
              <span className="min-w-0 [text-wrap:balance]">{spot('title')}</span>
            </h2>
            <p className="mt-2 max-w-[54ch] text-[18px] font-normal leading-[26px] text-[#142542] dark:text-[#d9e8ff] sm:leading-[27px]">
              {spot('body')}
            </p>
            <ul role="list" className="mt-3 flex min-w-0 list-none flex-wrap items-center gap-2 p-0 sm:gap-3">
              <li className={`${SPOT_CHIP} border-[#237863] bg-[#def5ee] dark:border-[#57dbc1] dark:bg-[#10332f]`}>
                {spot('pushback')}
              </li>
              <li className={`${SPOT_CHIP} border-[#7347a6] bg-[#ece6ff] dark:border-[#b787ef] dark:bg-[#28213c]`}>
                {spot('recall')}
              </li>
            </ul>
            <div className="mt-4 grid min-w-0 grid-cols-1 gap-2 min-[380px]:grid-cols-[minmax(0,2.75fr)_minmax(0,1fr)] sm:mt-5 sm:flex sm:flex-wrap sm:gap-3 lg:gap-4">
              <a href={gmiHref} className={`${SPOT_LINK} ${SPOT_PRIMARY}`}>
                <span className="min-w-0">{spot('overview')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <a href={guardsStandardHref} target="_blank" rel="noopener noreferrer" className={`${SPOT_LINK} ${SPOT_SECONDARY}`}>
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0">{tFooter('guardsStandard')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <a href={guardrailHref} className={`${SPOT_LINK} ${SPOT_SECONDARY}`}>
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0">{spot('guardrail')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <a href={evalsHref} className={`${SPOT_LINK} ${SPOT_SECONDARY}`}>
                <span className="min-w-0">{spot('evals')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Decorative summary of what a GMI holds; the card reads fully without it. */}
          <div aria-hidden="true" className="hidden min-w-0 self-center lg:block">
            {SPOT_LAYERS.map(([key, color]) => (
              <div key={key} className="relative grid min-h-[44px] grid-cols-[176px_minmax(0,1fr)] items-center gap-2 py-1">
                <svg
                  viewBox="0 0 176 76"
                  width="176"
                  height="76"
                  focusable="false"
                  className={`pointer-events-none -my-5 block overflow-visible ${color}`}
                >
                  <defs>
                    <radialGradient id={`features-gmi-${key}`}>
                      <stop stopColor="currentColor" stopOpacity=".96" />
                      <stop offset=".16" stopColor="currentColor" stopOpacity=".48" />
                      <stop offset=".8" stopColor="currentColor" stopOpacity=".16" />
                      <stop offset="1" stopColor="currentColor" stopOpacity=".32" />
                    </radialGradient>
                  </defs>
                  <path d="M4 38 78 6 152 38 78 70Z" className="fill-[#f7f5ff] dark:fill-[#08141d]" />
                  <path
                    d="M4 38 78 6 152 38 78 70Z"
                    fill={`url(#features-gmi-${key})`}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    style={{ filter: 'drop-shadow(0 0 6px currentColor)' }}
                  />
                  <g className="text-[#142542] dark:text-[#d9e8ff]">
                    <path d="M128 38H176" stroke="currentColor" />
                    <circle cx="128" cy="38" r="2.5" fill="currentColor" />
                  </g>
                </svg>
                <span className="min-w-0 text-[15px] font-medium leading-5">{spot(`layers.${key}`)}</span>
              </div>
            ))}
          </div>
        </section>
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
