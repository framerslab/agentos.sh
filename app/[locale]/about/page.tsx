import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import { ArrowRight, ExternalLink, Github, Globe, Linkedin, Mail, Twitter } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { HomeBottomInstallRow } from '@/components/sections/HomeBottomInstallRow';

type Props = {
  params: {
    locale: string;
  };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'about' });
  const title = t('metaTitle');
  const description = t('metaDescription');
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

export default async function AboutPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'about' });
  const tFooter = await getTranslations({ locale: locale as Locale, namespace: 'footer' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const contactHref = `${prefix}/contact/`;
  const evalsHref = `${prefix}/evals/`;

  const richLinks = {
    frameLink: (chunks: ReactNode) => (
      <a
        href="https://frame.dev"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-[var(--color-text-link)] hover:underline"
      >
        {chunks}
      </a>
    ),
    wildsLink: (chunks: ReactNode) => (
      <a
        href="https://wilds.ai"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-[var(--color-text-link)] hover:underline"
      >
        {chunks}
      </a>
    ),
    link: (chunks: ReactNode) => (
      <a
        href="https://frame.dev"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-[var(--color-text-link)] hover:underline"
      >
        {chunks}
      </a>
    ),
  };

  const connectLinks = [
    { label: tFooter('evals'), href: evalsHref, icon: Globe },
    { label: t('connect.github'), href: 'https://github.com/framerslab/agentos', icon: Github },
    { label: t('connect.frameDev'), href: 'https://frame.dev', icon: Globe },
    { label: 'Paracosm', href: 'https://paracosm.agentos.sh', icon: Globe },
    { label: 'Wilds.ai', href: 'https://wilds.ai', icon: Globe },
    { label: t('connect.linkedin'), href: 'https://www.linkedin.com/company/framerslab/', icon: Linkedin },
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
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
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

      {/* Hero */}
      <section className="border-b border-[var(--color-border-primary)] pt-12 pb-12 sm:pt-16 sm:pb-14">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <h1 className="max-w-[30ch] text-[32px] font-bold tracking-[-0.025em] text-[var(--color-text-primary)] sm:text-[46px] leading-[1.12]">
            {t('hero.title')}
          </h1>
          <p className="mt-5 max-w-[66ch] text-[18px] sm:text-[19px] leading-[1.65] text-[var(--color-text-secondary)]">
            {t('hero.lead')}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {locale === 'en' ? (
              <a
                href={contactHref}
                className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded px-4 py-2 text-[15px] font-semibold"
              >
                <span>{t('hero.primaryCta')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href={contactHref as Route}
                className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded px-4 py-2 text-[15px] font-semibold"
              >
                <span>{t('hero.primaryCta')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <a
              href="https://github.com/framerslab/agentos"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-flex min-h-[42px] items-center gap-2 rounded px-4 py-2 text-[15px] font-semibold"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>{t('hero.secondaryCta')}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-[var(--color-text-secondary)]">
            <a
              href="https://github.com/framerslab/agentos/blob/master/LICENSE"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--color-text-primary)] hover:underline underline-offset-4"
            >
              Apache-2.0
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/framerslab/agentos"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-text-link)] hover:underline underline-offset-4"
            >
              {t('hero.trustCode')}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/framerslab/agentos-bench"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-text-link)] hover:underline underline-offset-4"
            >
              {t('hero.trustBenchmarks')}
            </a>
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6 sm:py-16 space-y-16">
        {/* Factual Mission & Products */}
        <section className="space-y-4">
          <div id="guardrails" className="sr-only" aria-hidden="true" />
          <div id="capabilities" className="sr-only" aria-hidden="true" />
          <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            {t('mission.title')}
          </h2>
          <p className="max-w-3xl text-[18px] leading-[1.65] text-[var(--color-text-secondary)]">
            {t('mission.p1')}
          </p>
          <p className="max-w-3xl text-[18px] leading-[1.65] text-[var(--color-text-secondary)]">
            {t('mission.p2')}
          </p>
        </section>

        {/* Partners, Sponsors & Startup Programs (moved from footer per DECISIONS.md 4.4 & 5.6) */}
        <section
          id="partners"
          className="scroll-mt-24 rounded border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-2">
            <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Build with us
            </h2>
            <p className="max-w-3xl text-[17px] leading-[1.6] text-[var(--color-text-secondary)]">
              AgentOS is Apache-2.0 and free, funded by{' '}
              <a
                href="https://frame.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-link)] hover:underline"
              >
                Framers Lab
              </a>{' '}
              and the companies that build with it.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <a
              href="https://github.com/framerslab/agentos/blob/master/SPONSORS.md"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5 hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">Sponsor</h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
                Fund maintenance, releases and benchmarks. Sponsors receive labeled placement in the README and documentation.
              </p>
            </a>
            <a
              href="https://docs.agentos.sh/contributing/new-provider"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5 hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">Provider integration</h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
                Add your model or speech API as a provider in the runtime or extensions repository under Apache-2.0.
              </p>
            </a>
            <div className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5">
              <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">Startup programs</h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
                Framers Lab participates in the{' '}
                <a
                  href="https://www.nvidia.com/en-us/startups/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  NVIDIA Inception
                </a>{' '}
                program and the{' '}
                <a
                  href="https://deepgram.com/startup-program"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  Deepgram Startup Program
                </a>{' '}
                (speech-to-text and text-to-speech credits for the voice pipeline).
              </p>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              {t('team.title')}
            </h2>
            <p className="max-w-3xl text-[17px] leading-[1.6] text-[var(--color-text-secondary)]">
              {t.rich('team.description', richLinks)}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {contactCards.map((card) => (
              <div
                key={card.title}
                className="flex flex-col justify-between gap-4 rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5"
              >
                <div>
                  <h3 className="text-[18px] font-semibold text-[var(--color-text-primary)]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
                    {card.description}
                  </p>
                </div>
                <a
                  href={`mailto:${card.email}`}
                  className="inline-flex min-h-[40px] w-fit items-center gap-2 rounded border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{card.email}</span>
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Links */}
        <section className="space-y-4">
          <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            {t('connect.title')}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {connectLinks.map(({ label, href, icon: Icon }) => {
              const isExternal = href.startsWith('http');
              return (
                <a
                  key={label}
                  href={href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  className="flex min-h-[48px] items-center justify-between gap-3 rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-4 py-3 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {isExternal ? (
                    <ExternalLink className="h-3.5 w-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                  )}
                </a>
              );
            })}
          </div>
        </section>

        {/* License */}
        <section className="space-y-4">
          <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            {t('license.title')}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5">
              <h3 className="text-[18px] font-semibold text-[var(--color-text-primary)]">
                {t('license.core')}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
                {t('license.coreDesc')}
              </p>
            </div>
            <div className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5">
              <h3 className="text-[18px] font-semibold text-[var(--color-text-primary)]">
                {t('license.extensions')}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
                {t('license.extensionsDesc')}
              </p>
            </div>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            {t.rich('license.footer', {
              link: (chunks) => (
                <a
                  href="mailto:team@frame.dev"
                  className="font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  {chunks}
                </a>
              ),
            })}
          </p>
        </section>

        <div className="border-t border-[var(--color-border-primary)] pt-10">
          <HomeBottomInstallRow />
        </div>
      </div>
    </div>
  );
}
