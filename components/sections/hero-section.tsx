'use client';

import { useCallback, useEffect, useState, memo } from 'react';
import { ArrowRight, Github, Terminal, Star, GitBranch, Check, Code2, Copy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { LinkButton } from '../ui/LinkButton';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { applyVisualTheme } from '@/lib/visual-design-system';
import { loadPublicStats } from '@/lib/public-stats';
import { useTheme } from 'next-themes';

const ResponsiveNeuralConstellation = dynamic(
  () => import('../hero/neural-constellation').then((m) => ({ default: m.ResponsiveNeuralConstellation })),
  {
    ssr: false,
    loading: () => (
      <div
        className="mx-auto h-[280px] w-[280px] rounded-full sm:h-[360px] sm:w-[360px] lg:h-[420px] lg:w-[420px] xl:h-[480px] xl:w-[480px]"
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
  const { theme: currentTheme, resolvedTheme } = useTheme();
  const { copied, copy: copyToClipboard } = useCopyToClipboard();
  const [githubStars, setGithubStars] = useState<number | null>(null);
  const [githubForks, setGithubForks] = useState<number | null>(null);
  const [npmMonthly, setNpmMonthly] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [morphFontSize, setMorphFontSize] = useState(48);
  const isDark = mounted ? resolvedTheme !== 'light' : true;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const update = () => {
      const w = window.innerWidth;
      setMorphFontSize(w >= 1024 ? 56 : w >= 640 ? 44 : 34);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const themeMap: Record<string, string> = {
      'sakura-sunset': 'sakura-sunset',
      'twilight-neo': 'twilight-neo',
      'aurora-daybreak': 'aurora-daybreak',
      'warm-embrace': 'warm-embrace',
      'retro-terminus': 'retro-terminus',
    };
    applyVisualTheme(themeMap[currentTheme || ''] || 'aurora-daybreak', isDark);
  }, [currentTheme, isDark, mounted]);

  useEffect(() => {
    let cancelled = false;
    loadPublicStats().then((blob) => {
      if (cancelled || !blob) return;
      const repo = blob.repos?.['framerslab/agentos'];
      if (repo && typeof repo.stars === 'number') {
        setGithubStars(repo.stars);
        setGithubForks(repo.forks ?? null);
      }
      const dl = blob.npm?.['@framers/agentos'];
      if (typeof dl === 'number' && dl > 0) {
        setNpmMonthly(dl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const copyCommand = useCallback(() => {
    copyToClipboard('npm install @framers/agentos');
  }, [copyToClipboard]);

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const highlights = [
    {
      title: 'Agents that write their own tools',
      detail: 'Mid-task JavaScript functions, judge-approved and sandboxed.',
      href: `${prefix}/features/#emergent`,
    },
    {
      title: 'Specialist spawning',
      detail: 'spawn_specialist mints new agents at runtime when rosters fall short.',
      href: `${prefix}/features/#agency`,
    },
    {
      title: 'Cognitive memory',
      detail: 'Ebbinghaus decay, reconsolidation, and retrieval-induced forgetting.',
      href: `${prefix}/features/#cognitive`,
    },
    {
      title: '85.6% LongMemEval-S',
      detail: 'Reader router (gpt-4o + gpt-5-mini); 84.2% on gpt-4o alone.',
      href: `${prefix}/blog/agentos-memory-sota-longmemeval/`,
    },
  ];

  return (
    <section
      className="relative overflow-x-clip bg-[var(--color-background-primary)] pt-12 pb-14 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20"
      itemScope
      itemType="https://schema.org/SoftwareApplication"
    >
      <meta itemProp="name" content="AgentOS" />
      <meta itemProp="applicationCategory" content="AI Framework" />
      <meta itemProp="operatingSystem" content="Any" />

      {/* Subtle ambient depth gradient */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 75% 65% at 72% 38%, rgba(139,92,246,0.14) 0%, rgba(56,224,245,0.05) 45%, transparent 72%)'
            : 'radial-gradient(ellipse 75% 65% at 72% 38%, rgba(124,58,237,0.07) 0%, rgba(14,165,233,0.04) 45%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Balanced two-column hero grid */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
          {/* Left column: clear headline, value prop, CTAs, install command, native telemetry */}
          <article className="min-w-0">
            <h1
              aria-label="Emergent intelligence for adaptive agents"
              className="mb-5 font-bold tracking-[-0.025em] text-[34px] sm:text-[44px] lg:text-[56px] leading-[1.12] text-[var(--color-text-primary)]"
              itemProp="headline"
            >
              <span aria-hidden="true">
                <ParticleMorphText
                  words={['Emergent', 'Adaptive']}
                  interval={4500}
                  fontSize={morphFontSize}
                  gradientFrom={isDark ? '#8b74ff' : '#5b21b6'}
                  gradientTo={isDark ? '#e879f9' : '#a21caf'}
                  startIndex={0}
                  synchronized
                />{' '}
                <span>intelligence</span>
                <br />
                <span className="text-[var(--color-text-secondary)]">for </span>
                <ParticleMorphText
                  words={['adaptive', 'emergent']}
                  interval={4500}
                  fontSize={morphFontSize}
                  gradientFrom={isDark ? '#c084fc' : '#7e22ce'}
                  gradientTo={isDark ? '#f472b6' : '#db2777'}
                  startIndex={0}
                  synchronized
                />{' '}
                <span>agents</span>
              </span>
            </h1>

            <p
              className="mb-7 max-w-xl text-base sm:text-lg leading-[1.65] text-[var(--color-text-secondary)]"
              style={{ textWrap: 'pretty' }}
              itemProp="abstract"
            >
              {t('subtitle')}
            </p>

            {/* Primary CTA row */}
            <nav className="mb-4 flex flex-wrap items-center gap-3" aria-label="Primary actions">
              <LinkButton
                href="https://docs.agentos.sh/getting-started"
                variant="primary"
                size="lg"
                className="group min-h-[48px] px-6 text-base"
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
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-5 py-2.5 text-base font-semibold text-[var(--color-text-primary)] transition-all hover:border-[var(--color-accent-primary)] hover:bg-[var(--color-background-elevated)]"
                itemProp="codeRepository"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>{t('viewOnGithub')}</span>
              </a>
            </nav>

            {/* Install command + quick code anchor */}
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={copyCommand}
                aria-label={copied ? t('copiedToClipboard') : t('copyAria')}
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-2 font-mono text-sm text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
              >
                <Terminal className="h-4 w-4 shrink-0 text-[var(--color-accent-primary)]" aria-hidden="true" />
                <span>{copied ? t('copiedToClipboard') : t('codeLabel')}</span>
                {copied ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
                )}
              </button>
              <a
                href="#code"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-text-link)] transition-colors hover:border-[var(--color-accent-primary)] hover:bg-[var(--color-background-secondary)]"
              >
                <Code2 className="h-4 w-4" aria-hidden="true" />
                <span>See code examples</span>
              </a>
            </div>

            {/* Clean inline project stats sourced strictly from /stats.json (zero external shields.io requests, zero hardcoded fallbacks) */}
            <div
              className="flex min-h-[24px] flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--color-text-muted)] tabular-nums"
              aria-label="Project statistics"
            >
              {githubStars !== null && (
                <>
                  <a
                    href="https://github.com/framerslab/agentos"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[var(--color-text-primary)] transition-colors"
                  >
                    <Star className="h-4 w-4 text-[var(--color-accent-primary)]" aria-hidden="true" />
                    <strong className="font-semibold text-[var(--color-text-primary)]">
                      {githubStars.toLocaleString()}
                    </strong>
                    <span>{t('stats.githubStars')}</span>
                  </a>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {githubForks !== null && (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <GitBranch className="h-4 w-4 text-[var(--color-accent-primary)]" aria-hidden="true" />
                    <strong className="font-semibold text-[var(--color-text-primary)]">
                      {githubForks.toLocaleString()}
                    </strong>
                    <span>{t('stats.forks')}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {npmMonthly !== null && (
                <>
                  <a
                    href="https://www.npmjs.com/package/@framers/agentos"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--color-text-primary)] transition-colors"
                  >
                    <strong className="font-semibold text-[var(--color-text-primary)]">
                      {npmMonthly.toLocaleString()}
                    </strong>{' '}
                    npm/mo
                  </a>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <a
                href="https://github.com/framerslab/agentos/blob/master/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--color-text-primary)] transition-colors"
              >
                Apache 2.0
              </a>
              <span aria-hidden="true">·</span>
              <span>TypeScript 5.4+</span>
            </div>
          </article>

          {/* Right column: rich, balanced AgentOS Neural Constellation */}
          <div className="flex items-center justify-center">
            <ResponsiveNeuralConstellation className="w-full max-w-[480px]" />
          </div>
        </div>

        {/* Unclipped 4-column core capabilities strip */}
        <div
          className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          role="group"
          aria-label="Key capabilities"
        >
          {highlights.map((h) => (
            <a
              key={h.title}
              href={h.href}
              className="group block rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--color-accent-primary)]"
            >
              <div className="mb-1.5 text-[15px] font-semibold leading-snug text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)] transition-colors">
                {h.title}
              </div>
              <div className="text-sm leading-relaxed text-[var(--color-text-muted)]">
                {h.detail}
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
});

export function HeroSection() {
  return <HeroSectionInner />;
}
