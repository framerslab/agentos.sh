'use client';

import { useCallback, useEffect, useState, memo } from 'react';
import {
  ArrowRight,
  Github,
  Star,
  ShieldCheck,
  Check,
  Copy,
  Wrench,
  Network,
  Brain,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { LinkButton } from '../ui/LinkButton';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { loadPublicStats } from '@/lib/public-stats';
import { useTheme } from 'next-themes';

const INSTALL_CMD = 'npm i @framers/agentos';

const ResponsiveNeuralConstellation = dynamic(
  () => import('../hero/neural-constellation').then((m) => ({ default: m.ResponsiveNeuralConstellation })),
  {
    ssr: false,
    loading: () => (
      <div
        className="mx-auto h-[296px] w-[296px] rounded-full sm:h-[350px] sm:w-[350px] lg:h-[390px] lg:w-[390px] xl:h-[430px] xl:w-[430px]"
        style={{
          background:
            'radial-gradient(circle, rgba(139,92,246,0.18) 0%, rgba(56,224,245,0.06) 50%, transparent 72%)',
        }}
        aria-hidden="true"
      />
    ),
  },
);

const ParticleMorphText = dynamic(
  () => import('../hero/particle-morph-text').then((m) => ({ default: m.ParticleMorphText })),
  { ssr: true },
);

const HeroSectionInner = memo(function HeroSectionInner() {
  const t = useTranslations('hero');
  const locale = useLocale();
  const { resolvedTheme } = useTheme();
  const { copied, copy: copyToClipboard } = useCopyToClipboard();
  const [githubStars, setGithubStars] = useState<number | null>(null);
  const [npmWeekly, setNpmWeekly] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const isDark = mounted ? resolvedTheme !== 'light' : true;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadPublicStats().then((blob) => {
      if (cancelled || !blob) return;
      const repo = blob.repos?.['framerslab/agentos'];
      if (repo && typeof repo.stars === 'number') {
        setGithubStars(repo.stars);
      }
      const dl = blob.npm?.['@framers/agentos'];
      if (typeof dl === 'number' && dl > 0) {
        setNpmWeekly(dl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const copyCommand = useCallback(() => {
    copyToClipboard(INSTALL_CMD);
  }, [copyToClipboard]);

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const highlights = [
    {
      title: 'Agents that write their own tools',
      detail: 'Mid-task JavaScript functions, judge-approved and sandboxed.',
      href: `${prefix}/features/#emergent`,
      icon: Wrench,
      accentDark: '#38ebff',
      accentLight: '#005b70',
    },
    {
      title: 'Dynamic specialist spawning',
      detail: 'spawn_specialist mints new agents at runtime when rosters fall short.',
      href: `${prefix}/features/#agency`,
      icon: Network,
      accentDark: '#caa3ff',
      accentLight: '#5b21b6',
    },
    {
      title: 'Cognitive memory (87.8% on LongMemEval-S)',
      detail: 'Persona, mood, Ebbinghaus decay, and opt-in hybrid FTS5 + GraphRAG (439/500 with gpt-6.3-astra + Cohere rerank).',
      href: `${prefix}/gmi/`,
      icon: Brain,
      accentDark: '#f472b6',
      accentLight: '#9d174d',
    },
    {
      title: 'Pre-save anti-gaslighting check',
      detail: 'Checks claims about past chats against stored history before saving (28/32 disputed on AgentOS; 31/32 wrapping ElizaOS & Mem0).',
      href: `${prefix}/anti-gaslighting/`,
      icon: ShieldCheck,
      accentDark: '#34d399',
      accentLight: '#047857',
    },
  ];

  return (
    <section
      className="relative overflow-x-clip bg-[var(--color-background-primary)] pt-7 pb-12 sm:pt-11 sm:pb-14 lg:pt-[52px] lg:pb-16"
      itemScope
      itemType="https://schema.org/SoftwareApplication"
    >
      <meta itemProp="name" content="AgentOS" />
      <meta itemProp="applicationCategory" content="AI Framework" />
      <meta itemProp="operatingSystem" content="Any" />

      {/* Subtle ambient depth gradient behind the Neural Constellation */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 75% 65% at 72% 38%, rgba(139,92,246,0.13) 0%, rgba(56,224,245,0.05) 45%, transparent 72%)'
            : 'radial-gradient(ellipse 75% 65% at 72% 38%, rgba(124,58,237,0.06) 0%, rgba(14,165,233,0.035) 45%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Balanced two-column hero grid */}
        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-11">
          {/* Left column: luminous particle headline, direct 2-sentence runtime lead, CTAs, install bar, and unboxed proof ledger */}
          <article className="min-w-0">
            <h1
              aria-label="Emergent intelligence for adaptive agents"
              className="mb-4 font-bold tracking-[-0.02em] text-[33px] sm:text-[44px] lg:text-[52px] leading-[1.12] text-[var(--color-text-primary)]"
              itemProp="headline"
            >
              <span aria-hidden="true">
                <ParticleMorphText
                  words={['Emergent', 'Adaptive']}
                  interval={4200}
                  gradientFrom={isDark ? '#38ebff' : '#005b70'}
                  gradientTo={isDark ? '#caa3ff' : '#5b21b6'}
                  fallbackColorVar="--color-accent-primary"
                  fallbackToColorVar="--color-accent-secondary"
                  startIndex={0}
                  synchronized
                />{' '}
                <span>intelligence</span>
                <br />
                <span className="text-[var(--color-text-primary)]">for </span>
                <ParticleMorphText
                  words={['adaptive', 'emergent']}
                  interval={4200}
                  gradientFrom={isDark ? '#caa3ff' : '#5b21b6'}
                  gradientTo={isDark ? '#4ef0ff' : '#005b70'}
                  fallbackColorVar="--color-accent-secondary"
                  fallbackToColorVar="--color-accent-primary"
                  startIndex={0}
                  synchronized
                />{' '}
                <span>agents</span>
              </span>
            </h1>

            <p
              className="mb-6 max-w-xl text-[17.5px] sm:text-[18.5px] leading-[1.64] text-[var(--color-text-secondary)]"
              style={{ textWrap: 'pretty' }}
              itemProp="abstract"
            >
              {t('subtitle')}
            </p>

            {/* Mobile install bar first, followed by 2-column primary CTA row */}
            <div className="sm:hidden mb-3">
              <button
                type="button"
                onClick={copyCommand}
                aria-label={copied ? t('copiedToClipboard') : t('copyAria')}
                className="flex min-h-[46px] w-full items-center justify-between gap-2.5 rounded-xl border border-slate-300/90 dark:border-white/[0.16] bg-slate-950/[0.04] dark:bg-[#0B0F1A] px-3.5 py-2 font-mono text-[14px] text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
              >
                <span className="truncate">
                  <span className="mr-2 font-bold text-cyan-700 dark:text-[#38ebff]" aria-hidden="true">
                    $
                  </span>
                  <span>{copied ? t('copiedToClipboard') : INSTALL_CMD}</span>
                </span>
                {copied ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Single-row Primary CTA pair */}
            <nav className="mb-3.5 flex flex-nowrap items-center gap-2.5" aria-label="Primary actions">
              <LinkButton
                href="https://docs.agentos.sh/getting-started"
                variant="primary"
                size="md"
                className="group min-h-[46px] flex-1 sm:flex-initial justify-center shrink-0 whitespace-nowrap px-5 text-[15px]"
              >
                {t('getStarted')}
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </LinkButton>
              <a
                href="https://github.com/framerslab/agentos"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] flex-1 sm:flex-initial justify-center shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/90 dark:border-white/[0.16] bg-white/85 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] transition-all hover:border-[var(--color-accent-primary)] hover:bg-white dark:hover:bg-white/[0.08]"
                itemProp="codeRepository"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span className="sm:hidden">GitHub</span>
                <span className="hidden sm:inline">{t('viewOnGithub')}</span>
              </a>
            </nav>

            {/* Desktop install command bar + code examples jump */}
            <div className="hidden sm:flex mb-4 flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={copyCommand}
                aria-label={copied ? t('copiedToClipboard') : t('copyAria')}
                className="inline-flex min-h-[44px] items-center gap-3 rounded-xl border border-slate-300/90 dark:border-white/[0.16] bg-slate-950/[0.04] dark:bg-[#0B0F1A] px-4 py-2 font-mono text-[14px] text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
              >
                <span>
                  <span className="mr-2 font-bold text-cyan-700 dark:text-[#38ebff]" aria-hidden="true">
                    $
                  </span>
                  <span>{copied ? t('copiedToClipboard') : INSTALL_CMD}</span>
                </span>
                {copied ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
                )}
              </button>
              <a
                href="#code"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-[14.5px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>See code examples</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            {/* Unboxed typographic proof ledger (replaces 6 external shields.io badge images) */}
            <div
              role="group"
              className="hidden sm:flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[14px] text-[var(--color-text-secondary)] tabular-nums"
              aria-label="Runtime version, license, and benchmark proof"
            >
              <a
                href="https://www.npmjs.com/package/@framers/agentos"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-text-link)] transition-colors"
              >
                npm
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://github.com/framerslab/agentos/blob/master/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--color-text-primary)] transition-colors"
              >
                Apache 2.0
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`${prefix}/evals/#memory`}
                className="hover:text-[var(--color-text-link)] transition-colors"
              >
                <strong className="font-semibold text-[var(--color-text-primary)]">87.8%</strong>{' '}
                LongMemEval-S (N=500)
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`${prefix}/anti-gaslighting/`}
                className="hover:text-[var(--color-text-link)] transition-colors"
              >
                <strong className="font-semibold text-[var(--color-text-primary)]">28/32</strong>{' '}
                false claims disputed (31/32 w/ ElizaOS &amp; Mem0)
              </a>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-[var(--color-text-primary)]">10,043</strong> tests
              </span>
              {githubStars !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href="https://github.com/framerslab/agentos"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--color-text-primary)] transition-colors"
                  >
                    <Star className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                    <strong className="font-semibold text-[var(--color-text-primary)]">
                      {githubStars.toLocaleString()}
                    </strong>
                  </a>
                </>
              )}
              {npmWeekly !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href="https://www.npmjs.com/package/@framers/agentos"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--color-text-primary)] transition-colors"
                  >
                    <strong className="font-semibold text-[var(--color-text-primary)]">
                      {npmWeekly.toLocaleString()}
                    </strong>{' '}
                    {t('stats.npmWeekly')}
                  </a>
                </>
              )}
            </div>
          </article>

          {/* Right column: Functional AgentOS Neural Constellation + Live Runtime Trace */}
          <div className="flex items-center justify-center">
            <ResponsiveNeuralConstellation className="w-full max-w-[440px]" />
          </div>
        </div>

        {/* Open 4-column top-hairline core capabilities strip (zero slide-box borders) */}
        <div
          className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7"
          role="group"
          aria-label="Key capabilities"
        >
          {highlights.map((h) => {
            const Icon = h.icon;
            const accent = isDark ? h.accentDark : h.accentLight;
            return (
              <a
                key={h.title}
                href={h.href}
                className="group relative block border-t border-slate-300/90 dark:border-white/[0.14] pt-4 text-left transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 -top-[1px] h-[2px] w-24 opacity-85 transition-all duration-200 group-hover:w-full group-hover:opacity-100"
                  style={{
                    background: `linear-gradient(90deg, ${accent}, transparent)`,
                  }}
                />
                <div className="mb-2 flex items-start gap-2.5">
                  <Icon
                    className="mt-0.5 h-5 w-5 shrink-0"
                    style={{ color: accent }}
                    aria-hidden="true"
                  />
                  <div className="text-[16px] font-bold leading-snug text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)] transition-colors">
                    {h.title}
                  </div>
                </div>
                <div className="text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  {h.detail}
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
});

export function HeroSection() {
  return <HeroSectionInner />;
}
