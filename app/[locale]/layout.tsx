import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ReactNode } from 'react';
import type { Viewport } from 'next';
import { ThemeProvider } from '../../components/theme-provider';
import ScrollToTopButton from '../../components/ScrollToTopButton';
import dynamic from 'next/dynamic';
import Script from 'next/script';
import { locales, type Locale } from '../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { PAGE_CONTAINER_CLASS } from '@/components/layout/PageShell';

// Enable SSR for SiteHeader to prevent layout shift
// The component handles hydration safely
const SiteHeaderDynamic = dynamic(
  () => import('../../components/site-header').then(mod => mod.SiteHeader),
  { 
    ssr: true,
    loading: () => (
      <header className="fixed top-0 z-50 w-full border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)]">
        <div className={`${PAGE_CONTAINER_CLASS} flex h-[52px] min-[600px]:h-14 items-center justify-between`}>
          <div className="flex items-center gap-2">
            <div className="h-7 w-32 rounded bg-[var(--color-background-tertiary)] animate-pulse" />
          </div>
          <div className="hidden min-[1120px]:flex items-center gap-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-4 w-14 rounded bg-[var(--color-background-tertiary)] animate-pulse" />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-8 w-8 rounded-[4px] bg-[var(--color-background-tertiary)] animate-pulse" />
          </div>
        </div>
      </header>
    )
  }
);

type Props = {
  children: ReactNode;
  params: { locale: string };
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function resolveLocaleMetadata(locale: Locale) {
  const t = await getTranslations({ locale, namespace: 'metadata' });

  return {
    title: t('title'),
    description: t('description'),
    metadataBase: new URL('https://agentos.sh'),
    alternates: {
      canonical: canonical(locale, '/'),
      languages: hreflangAlternates('/'),
    },
    keywords: [
      'AgentOS',
      'agentos',
      'AI agent framework',
      'TypeScript AI agent framework',
      'AI agent SDK TypeScript',
      'open source AI agent framework',
      'build AI agents',
      'build AI agents TypeScript',
      'AI agent engineering platform',
      'autonomous AI agents',
      'production-ready AI agents',
      'multi-agent orchestration',
      'multi-agent system',
      'agentic AI framework',
      'agentic workflows',
      'agent simulation framework',
      'AI agent simulation',
      'cognitive AI agent',
      'AI agent memory system',
      'adaptive intelligence',
      'emergent behaviors',
      'AI guardrails',
      'prompt injection defense',
      'cognitive memory',
      'multimodal RAG',
      'RAG pipeline TypeScript',
      'voice AI agents',
      'AI agent orchestration patterns',
      'graph orchestration',
      'AI workflow automation',
      'self-hosted AI agents',
      'agent runtime',
      'Generalized Mind Instance',
      'GMI AI agent',
      'hybrid FTS5 memory',
      'GraphRAG TypeScript',
      'LongMemEval benchmark',
      'runtime tool forging',
      'self-improving agents',
      'type-safe AI agents',
      'LangGraph alternative',
      'CrewAI alternative',
      'AutoGen alternative',
      'Mastra alternative',
      'VoltAgent alternative',
      'Vercel AI SDK alternative',
      'OpenAI Agents SDK alternative',
    ],
    authors: [{ name: 'Frame.dev', url: 'https://frame.dev' }],
    creator: 'Frame.dev',
    publisher: 'Frame.dev',
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    icons: {
      icon: [
        { url: '/favicon.svg', type: 'image/svg+xml' },
        { url: '/icon-128.png', sizes: '128x128', type: 'image/png' },
        { url: '/icon-256.png', sizes: '256x256', type: 'image/png' },
        { url: '/icon-512.png', sizes: '512x512', type: 'image/png' }
      ],
      shortcut: [{ url: '/favicon.svg' }],
      apple: [
        { url: '/icon-256.png', sizes: '256x256', type: 'image/png' }
      ]
    },
    openGraph: {
      title: t('ogTitle'),
      description: t('ogDescription'),
      url: canonical(locale, '/'),
      siteName: 'AgentOS',
      images: [
        {
          url: '/og-image-v2.png',
          width: 1200,
          height: 630,
          alt: 'AgentOS: Open-source TypeScript AI agent runtime'
        }
      ],
      locale: locale === 'en' ? 'en_US' : locale,
      type: 'website'
    },
    twitter: {
      card: 'summary_large_image',
      title: t('twitterTitle'),
      description: t('twitterDescription'),
      creator: '@framerslab',
      site: '@framerslab',
      images: [{ url: '/og-image-v2.png', alt: 'AgentOS: Open-source TypeScript AI agent runtime' }]
    },
    // TODO: Add real verification codes when obtained
    // verification: {
    //   google: 'real-google-site-verification-code',
    //   yandex: 'real-yandex-verification-code',
    // }
  };
}

export async function generateMetadata({ params: { locale } }: Props) {
  return resolveLocaleMetadata(locale as Locale);
}

export default async function LocaleLayout({
  children,
  params: { locale }
}: Props) {
  if (!locales.includes(locale as Locale)) notFound();

  const tFooter = await getTranslations({ locale: locale as Locale, namespace: 'footer' });
  const tNav = await getTranslations({ locale: locale as Locale, namespace: 'nav' });

  const messages = await getMessages({ locale });

  return (
    <NextIntlClientProvider messages={messages} locale={locale}>
      <ThemeProvider>
        {/* Preconnect to critical external origins */}
        <link rel="dns-prefetch" href="https://api.github.com" />
        <link rel="dns-prefetch" href="https://api.npmjs.org" />
        
        {/* JSON-LD Structured Data for SEO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'SoftwareApplication',
              name: 'AgentOS',
              alternateName: ['AgentOS Framework', 'AgentOS Runtime', 'AgentOS by Frame'],
              description: 'Open-source TypeScript AI agent framework. Build agents that remember past chats, check what was said before agreeing, write tools, and work in teams across 15 LLM providers.',
              url: 'https://agentos.sh',
              applicationCategory: 'DeveloperApplication',
              applicationSubCategory: 'AI Agent Framework',
              operatingSystem: 'Any',
              programmingLanguage: 'TypeScript',
              keywords: 'TypeScript AI agent framework, AI agent runtime, open-source agent framework, multi-agent orchestration, cognitive memory, agent SDK, autonomous agents, AgentOS',
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'USD',
                description: 'Free and open-source (Apache 2.0)',
              },
              author: {
                '@type': 'Organization',
                '@id': 'https://frame.dev/#organization',
                name: 'Framers Lab, Inc.',
                url: 'https://frame.dev',
              },
              downloadUrl: 'https://www.npmjs.com/package/@framers/agentos',
              installUrl: 'https://www.npmjs.com/package/@framers/agentos',
              license: 'https://opensource.org/licenses/Apache-2.0',
              image: 'https://agentos.sh/og-image-v2.png',
              screenshot: 'https://agentos.sh/og-image-v2.png',
              featureList: [
                'TypeScript-first AI agent framework',
                'Multi-agent orchestration with 7 collaboration strategies',
                'Cognitive memory with SQLite or Postgres storage',
                'Premise check against earlier chats before agreeing',
                'Runtime tool generation: agents write JavaScript functions during a run',
                'Specialist spawning: spawn_specialist adds agents while work is under way',
                'Multimodal RAG (text, images, audio)',
                '15 LLM providers (OpenAI, Anthropic, Google Gemini, Ollama, OpenRouter and more)',
                '37 channel adapters (Telegram, WhatsApp, Discord, Slack)',
                'Opt-in guardrail packs: PII redaction, content moderation, grounding checks',
                'HEXACO personality system',
                'Voice pipeline (STT, TTS, VAD)',
                '88 curated skills and 100+ curated extensions',
                'Self-hostable, Apache-2.0',
              ],
              sameAs: [
                'https://github.com/framerslab/agentos',
                'https://www.npmjs.com/package/@framers/agentos',
                'https://docs.agentos.sh',
              ],
            }).replace(/</g, '\\u003c'),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              '@id': 'https://frame.dev/#organization',
              name: 'Framers Lab, Inc.',
              alternateName: ['Framers Lab', 'Frame.dev', 'Frame'],
              url: 'https://frame.dev',
              logo: {
                '@type': 'ImageObject',
                url: 'https://agentos.sh/icon-512.png',
                width: 512,
                height: 512,
              },
              email: 'team@frame.dev',
              sameAs: [
                'https://github.com/framerslab',
                'https://twitter.com/framerslab',
                'https://www.linkedin.com/company/framerslab/',
                'https://agentos.sh',
              ],
            }).replace(/</g, '\\u003c'),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'AgentOS',
              url: 'https://agentos.sh',
              potentialAction: {
                '@type': 'SearchAction',
                target: 'https://docs.agentos.sh/search?q={search_term_string}',
                'query-input': 'required name=search_term_string',
              },
            }).replace(/</g, '\\u003c'),
          }}
        />

        {/* Analytics choices. public/consent/consent.js runs cookieless Plausible counts by default
            (stopped by Reject all, the count switch, or GPC/DNT) and loads Google Analytics, PostHog,
            and Microsoft Clarity strictly after the visitor turns those purposes on. */}
        <Script
          id="analytics-choices"
          src="/consent/consent.js"
          strategy="lazyOnload"
          data-plausible-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || undefined}
          data-plausible-host="https://analytics.manic.agency"
          data-ga={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || undefined}
          data-posthog={process.env.NEXT_PUBLIC_POSTHOG_KEY || undefined}
          data-clarity={process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || undefined}
          data-policy={`/${locale}/legal/cookies/`}
          data-site="agentos.sh"
        />
        <a href="#main-content" className="skip-to-content">Skip to content</a>
        <SiteHeaderDynamic />
        {/* Duplicate JSON-LD removed — consolidated in head above */}
        
        {/* The theme is bootstrapped by an inline <script> in the
            root layout's <head> (app/layout.tsx). It reads the
            'agentos-mode' and 'agentos-theme' localStorage keys
            synchronously before <body> paints, so there is no FOIT.
            next-themes (mounted in <ThemeProvider> below) keeps the
            theme reactive to subsequent toggles. The old 'theme'
            localStorage key is no longer used. */}

        {/* Scroll to hash target (and auto-open ancestor <details> folds) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                function openAndScrollHash() {
                  if (!window.location.hash) return false;
                  var raw = window.location.hash.slice(1);
                  if (!raw || raw.indexOf('=') !== -1) return false;
                  var el = document.getElementById(raw);
                  if (!el) return false;
                  var cur = el;
                  while (cur && cur !== document.body) {
                    if (cur.tagName === 'DETAILS') cur.open = true;
                    cur = cur.parentElement;
                  }
                  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
                  return true;
                }
                if (window.location.hash && !openAndScrollHash()) {
                  var attempts = 0;
                  var poll = setInterval(function() {
                    if (openAndScrollHash() || ++attempts >= 15) clearInterval(poll);
                  }, 200);
                }
                window.addEventListener('hashchange', openAndScrollHash);
              } catch(e) {}
            `
          }}
        />

        <main id="main-content" tabIndex={-1} className="focus:outline-none scroll-mt-24">{children}</main>
        <ScrollToTopButton />
        <footer className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-primary)] py-10">
          <div className={PAGE_CONTAINER_CLASS}>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[15px] text-[var(--color-text-secondary)]"
            >
              <a
                href="https://docs.agentos.sh/"
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                Docs
              </a>
              <a
                href="https://github.com/framerslab/agentos"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                {tNav('github')}
              </a>
              <a
                href="https://www.npmjs.com/package/@framers/agentos"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                npm
              </a>
              <a
                href="https://wilds.ai/discord"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                {tFooter('discord')}
              </a>
              <a
                href={locale === 'en' ? '/about/' : `/${locale}/about/`}
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                {tNav('about')}
              </a>
              <a
                href={locale === 'en' ? '/contact/' : `/${locale}/contact/`}
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                {tFooter('contact')}
              </a>
              <a
                href={locale === 'en' ? '/legal/terms/' : `/${locale}/legal/terms/`}
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                {tFooter('terms')}
              </a>
              <a
                href={locale === 'en' ? '/legal/privacy/' : `/${locale}/legal/privacy/`}
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                {tFooter('privacy')}
              </a>
              <button
                type="button"
                data-analytics-choices
                className="text-left hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                {tFooter('cookieChoices')}
              </button>
              <a
                href={locale === 'en' ? '/legal/security/' : `/${locale}/legal/security/`}
                className="hover:text-[var(--color-text-primary)] transition-colors duration-[120ms]"
              >
                {tFooter('security')}
              </a>
            </nav>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[14px] text-[var(--color-text-secondary)]">
              <p className="m-0">{tFooter('builtByLine')}</p>
              <a
                href="https://frame.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-text-link)] hover:underline underline-offset-4"
              >
                {tFooter('weAreFramers')}
              </a>
            </div>
          </div>
        </footer>
      </ThemeProvider>
    </NextIntlClientProvider>
  );
}

