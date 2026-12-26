import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import dynamic from 'next/dynamic';
import { ArrowLeft, ArrowRight, Github, Linkedin, Twitter, Globe, Mail, Handshake, Cpu, Rocket } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { DiscordCTA } from '@/components/sections/discord-cta';
import { SectionSkeleton } from '@/components/ui/section-skeleton';

/**
 * Product, ecosystem, and social-proof sections, moved here from the
 * homepage to focus the landing flow on conversion. These are the
 * "what we are" sections that deserve their own page.
 */
const GMISectionLazy = dynamic(
  () => import('@/components/sections/gmi-section').then((m) => m.GMISection),
  { ssr: false, loading: () => <SectionSkeleton minHeight={600} contentHeightClass="h-96" /> },
);

const ProductCardsLazy = dynamic(
  () => import('@/components/sections/product-cards').then((m) => m.ProductCards),
  { ssr: false, loading: () => <SectionSkeleton minHeight={400} contentHeightClass="h-64" /> },
);

const EcosystemSectionLazy = dynamic(
  () => import('@/components/sections/ecosystem-section').then((m) => m.EcosystemSection),
  { ssr: false, loading: () => <SectionSkeleton minHeight={500} contentHeightClass="h-80" /> },
);

const SocialProofSectionLazy = dynamic(
  () => import('@/components/sections/social-proof-section').then((m) => m.SocialProofSection),
  { ssr: false, loading: () => <SectionSkeleton minHeight={400} contentHeightClass="h-64" /> },
);

type Props = {
  params: {
    locale: string;
  };
};

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'about' });
  const title = `About AgentOS | Open Source TypeScript AI Agent Framework`;
  const description = t('mission.p1');
  const path = '/about';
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
    },
    twitter: {
      title,
      description,
    },
  };
}

export default async function AboutPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'about' });
  const tFooter = await getTranslations({ locale: locale as Locale, namespace: 'footer' });
  const tFooter = await getTranslations({ locale: locale as Locale, namespace: 'footer' });
  const homeHref = `/${locale}`;
  const evalsHref = locale === 'en' ? '/evals/' : `/${locale}/evals/`;

  /** Reusable rich-text component map for next-intl's t.rich() */
  const richLinks = {
    frameLink: (chunks: ReactNode) => (
      <a href="https://frame.dev" target="_blank" rel="noopener noreferrer" className="text-accent-primary hover:underline font-semibold">
        {chunks}
      </a>
    ),
    wildsLink: (chunks: ReactNode) => (
      <a href="https://wilds.ai" target="_blank" rel="noopener noreferrer" className="text-accent-primary hover:underline font-semibold">
        {chunks}
      </a>
    ),
    link: (chunks: ReactNode) => (
      <a href="https://frame.dev" target="_blank" rel="noopener noreferrer" className="text-accent-primary hover:underline font-semibold">
        {chunks}
      </a>
    ),
  };

  const connectLinks = [
    { label: tFooter('evals'), href: evalsHref, icon: Cpu },
    { label: t('connect.github'), href: 'https://github.com/framerslab/agentos', icon: Github },
    { label: t('connect.frameDev'), href: 'https://frame.dev', icon: Globe },
    { label: 'Paracosm', href: 'https://paracosm.agentos.sh', icon: Globe },
    { label: 'Wilds.ai', href: 'https://wilds.ai', icon: Globe },
    { label: 'Wunderland', href: 'https://wunderland.sh', icon: Globe },
    { label: t('connect.linkedin'), href: 'https://www.linkedin.com/company/framerslab', icon: Linkedin },
    { label: t('connect.twitter'), href: 'https://twitter.com/framerslab', icon: Twitter },
  ];

  const contactCards = [
    {
      title: t('team.generalInquiries'),
      description: t.rich('team.description', richLinks),
      email: 'team@frame.dev',
    },
    {
      title: t('team.enterpriseSupport'),
      description: t('team.enterpriseSupportDesc'),
      email: 'team@frame.dev',
    },
    {
      title: t('team.hiring'),
      description: t('team.joinUs'),
      email: 'team@frame.dev',
    },
  ];

  return (
    <div className="relative overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'About', item: canonical(locale, '/about') },
            ],
          }),
        }}
      />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-cyan-500/10" />
        <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-violet-500/10 to-transparent blur-3xl opacity-40" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-24 space-y-20">
        {/* Hero */}
        <section className="space-y-8 text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight gradient-text">
            {t('hero.title')}
          </h1>
          <p className="text-lg sm:text-xl text-[var(--color-text-secondary)] max-w-3xl mx-auto leading-relaxed">
            {t.rich('hero.description', richLinks)}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="https://github.com/framerslab/agentos"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)] text-white font-semibold border border-white/15 shadow-[0_4px_18px_rgba(109,40,217,0.32)] hover:brightness-110 transition-all"
            >
              <Github className="w-4 h-4" aria-hidden="true" />
              {t('cta.viewOnGithub')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <Link
              href={`/${locale}/contact` as Route}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 rounded-full border border-[var(--color-accent-primary)] bg-violet-500/10 text-[var(--color-text-link)] font-semibold hover:bg-violet-500/20 transition-colors"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              Contact us
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href={homeHref as Route}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 rounded-full border border-[var(--color-border-primary)] text-[var(--color-text-primary)] font-semibold hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              {t('cta.backToHome')}
            </Link>
          </div>
        </section>

        <DiscordCTA variant="section" className="!py-0" />

        {/* Mission */}
        <section className="rounded-3xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-8 sm:p-10 space-y-6 shadow-lg">
          <h2 className="text-3xl font-bold">{t('mission.title')}</h2>
          <p className="text-lg leading-relaxed text-[var(--color-text-secondary)]">{t('mission.p1')}</p>
          <p className="text-lg leading-relaxed text-[var(--color-text-secondary)]">{t('mission.p2')}</p>
        </section>

        {/* Guardrails */}
        <section id="guardrails" className="scroll-mt-24 rounded-3xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-8 sm:p-10 space-y-5 shadow-lg">
          <h2 className="text-3xl font-bold">Guardrails</h2>
          <p className="text-lg leading-relaxed text-[var(--color-text-secondary)]">
            AgentOS ships runtime guardrails for PII redaction, unsafe tool checks, and anti-gaslighting memory protection. When a user claims the agent agreed to something in an earlier chat that never happened, AgentOS checks its own conversation history before replying so the agent does not roll over and save a false claim into memory.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={locale === 'en' ? '/guards/' : `/${locale}/guards/`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-500/10 px-5 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors"
            >
              {tFooter('guardsStandard')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href={locale === 'en' ? '/blog/active-false-premise-contradiction-guardrail-agentos/' : `/${locale}/blog/active-false-premise-contradiction-guardrail-agentos/`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--color-accent-primary)] bg-violet-500/10 px-5 py-2.5 text-sm font-semibold text-[var(--color-text-link)] hover:bg-violet-500/20 transition-colors"
            >
              Read the anti-gaslighting writeup
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href={locale === 'en' ? '/anti-gaslighting/' : `/${locale}/anti-gaslighting/`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              Guardrail overview
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="https://docs.agentos.sh/features/guardrails"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              Guardrails docs
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Partners & Sponsors */}
        <section id="partners" className="rounded-3xl bg-gradient-to-r from-violet-500/10 via-transparent to-cyan-500/10 p-8 sm:p-12 border border-[var(--color-border-subtle)] space-y-10">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-4xl font-bold gradient-text">Build with us</h2>
            <p className="text-lg text-[var(--color-text-secondary)] max-w-2xl mx-auto">
              AgentOS is Apache-2.0 and free, funded by{' '}
              <a href="https://frame.dev" target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline font-semibold">Frame</a>{' '}
              and the companies that build with it. There are three ways to work together.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3 text-left">
            <a href="https://github.com/framerslab/agentos/blob/master/SPONSORS.md" target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 hover:border-[var(--color-accent-primary)] transition-colors">
              <Handshake className="w-7 h-7 mb-3 text-[var(--color-accent-primary)]" aria-hidden="true" />
              <h3 className="text-lg font-semibold mb-2 text-[var(--color-text-primary)]">Sponsor</h3>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">Fund maintenance, releases, and benchmarks. Sponsors get clearly-labeled, featured placement in the README and docs, sized by tier.</p>
            </a>
            <a href="https://docs.agentos.sh/contributing/new-provider" target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 hover:border-[var(--color-accent-primary)] transition-colors">
              <Cpu className="w-7 h-7 mb-3 text-[var(--color-accent-primary)]" aria-hidden="true" />
              <h3 className="text-lg font-semibold mb-2 text-[var(--color-text-primary)]">Provider integration</h3>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">Ship your model or API as a first-class provider. Free and on technical merit; partners can be featured near the top of the provider list and in examples.</p>
            </a>
            <a href="mailto:team@frame.dev" className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 hover:border-[var(--color-accent-primary)] transition-colors">
              <Rocket className="w-7 h-7 mb-3 text-[var(--color-accent-primary)]" aria-hidden="true" />
              <h3 className="text-lg font-semibold mb-2 text-[var(--color-text-primary)]">Startup &amp; credit programs</h3>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">AgentOS and its sister platforms (paracosm.agentos.sh, wilds.ai) run real production workloads, and we credit the services that power them.</p>
            </a>
          </div>
          <div className="text-center space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl mx-auto">
              Current partner:{' '}
              <a href="https://deepgram.com/startup-program" target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline font-semibold">Deepgram</a>{' '}
              (Startup Program), speech-to-text and text-to-speech credits powering the voice pipeline. Every partner placement is labeled as such.
            </p>
            <a href="mailto:team@frame.dev" className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-text-link)] hover:underline">
              Partner with us: team@frame.dev <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Team & Contact */}
        <section className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-3xl font-bold">{t('team.title')}</h2>
            <p className="text-base leading-relaxed text-[var(--color-text-secondary)] max-w-3xl">{t.rich('team.description', richLinks)}</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {contactCards.map((card) => (
              <div key={card.title} className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 flex flex-col gap-4">
                <div>
                  <h3 className="text-xl font-bold text-[var(--color-text-primary)]">{card.title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--color-text-secondary)] mt-2">{card.description}</p>
                </div>
                <a
                  href={`mailto:${card.email}`}
                  className="mt-auto inline-flex min-h-[44px] items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-background-tertiary)] text-[var(--color-text-primary)] text-sm font-semibold hover:bg-violet-500/15 hover:text-[var(--color-text-link)] transition-colors w-fit border border-[var(--color-border-subtle)]"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  {card.email}
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Connect */}
        <section className="rounded-3xl bg-gradient-to-r from-violet-500/10 via-transparent to-cyan-500/10 p-8 border border-[var(--color-border-subtle)]">
          <h2 className="text-3xl font-bold mb-6">{t('connect.title')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {connectLinks.map(({ label, href, icon: Icon }) => {
              const isExternal = href.startsWith('http');
              return (
                <a
                  key={label}
                  href={href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  className="flex min-h-[56px] items-center gap-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-5 py-4 hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <Icon className="w-5 h-5 text-[var(--color-accent-primary)]" aria-hidden="true" />
                  <span className="text-lg font-semibold text-[var(--color-text-primary)]">{label}</span>
                  <ArrowRight className="w-4 h-4 ml-auto text-[var(--color-text-secondary)]" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </section>

        {/* License */}
        <section className="space-y-8">
          <h2 className="text-3xl font-bold">{t('license.title')}</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6">
              <h3 className="text-2xl font-semibold text-[var(--color-text-primary)] mb-2">{t('license.core')}</h3>
              <p className="text-base leading-relaxed text-[var(--color-text-secondary)]">{t('license.coreDesc')}</p>
            </div>
            <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6">
              <h3 className="text-2xl font-semibold text-[var(--color-text-primary)] mb-2">{t('license.extensions')}</h3>
              <p className="text-base leading-relaxed text-[var(--color-text-secondary)]">{t('license.extensionsDesc')}</p>
            </div>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {t.rich('license.footer', {
              link: (chunks) => (
                <a href="mailto:team@frame.dev" className="text-[var(--color-text-link)] hover:underline font-semibold">
                  {chunks}
                </a>
              ),
            })}
          </p>
        </section>
      </div>

      {/* Product surface: Generalized Mind Instances, what teams build, ecosystem packages, social proof */}
      <div className="lazy-section-lg">
        <GMISectionLazy />
      </div>

      <div id="capabilities" className="lazy-section scroll-mt-20">
        <ProductCardsLazy />
      </div>

      <div className="lazy-section">
        <EcosystemSectionLazy />
      </div>

      <div className="lazy-section">
        <SocialProofSectionLazy />
      </div>
    </div>
  );
}