'use client';

import { useCallback, useEffect, useState, memo } from 'react';
import {
  ArrowRight,
  Github,
  Terminal,
  Star,
  GitBranch,
  Shield,
  Check,
  Code2,
  Copy,
  Wrench,
  Network,
  Brain,
  Trophy,
} from 'lucide-react';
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
  const { resolvedTheme } = useTheme();
  const { copied, copy: copyToClipboard } = useCopyToClipboard();
  const [githubStars, setGithubStars] = useState<number | null>(null);
  const [githubForks, setGithubForks] = useState<number | null>(null);
  const [npmWeekly, setNpmWeekly] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [morphFontSize, setMorphFontSize] = useState(52);
  const [activePalette, setActivePalette] = useState('twilight-neo');
  const isDark = mounted ? resolvedTheme !== 'light' : true;

  useEffect(() => {
    setMounted(true);
    const initial =
      document.documentElement.getAttribute('data-theme') ||
      localStorage.getItem('agentos-theme') ||
      'twilight-neo';
    setActivePalette(initial);
    const onThemeChange = (e: Event) => {
      const detail = (e as CustomEvent<{ themeName?: string }>).detail;
      if (detail?.themeName) setActivePalette(detail.themeName);
    };
    window.addEventListener('agentos-theme-change', onThemeChange);
    return () => window.removeEventListener('agentos-theme-change', onThemeChange);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const update = () => {
      const w = window.innerWidth;
      setMorphFontSize(w >= 1024 ? 52 : w >= 640 ? 42 : 32);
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
    applyVisualTheme(themeMap[activePalette] || 'twilight-neo', isDark);
  }, [activePalette, isDark, mounted]);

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
        setNpmWeekly(dl);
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
      icon: Wrench,
      accent: '#22d3ee',
    },
    {
      title: 'Specialist spawning',
      detail: 'spawn_specialist mints new agents at runtime when rosters fall short.',
      href: `${prefix}/features/#agency`,
      icon: Network,
      accent: '#a78bfa',
    },
    {
      title: 'Cognitive memory',
      detail: 'Ebbinghaus decay, reconsolidation, and retrieval-induced forgetting.',
      href: `${prefix}/features/#cognitive`,
      icon: Brain,
      accent: '#f472b6',
    },
    {
      title: '85.6% LongMemEval-S',
      detail: 'Reader router (gpt-4o + gpt-5-mini); 84.2% on gpt-4o alone.',
      href: `${prefix}/blog/agentos-memory-sota-longmemeval/`,
      icon: Trophy,
      accent: '#34d399',
    },
  ];

  return (
    <section
      className="relative overflow-x-clip bg-[var(--color-background-primary)] pt-8 pb-12 sm:pt-12 sm:pb-14 lg:pt-14 lg:pb-16"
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
            ? 'radial-gradient(ellipse 75% 65% at 72% 38%, rgba(139,92,246,0.14) 0%, rgba(56,224,245,0.05) 45%, transparent 72%)'
            : 'radial-gradient(ellipse 75% 65% at 72% 38%, rgba(124,58,237,0.07) 0%, rgba(14,165,233,0.04) 45%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Balanced two-column hero grid */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
          {/* Left column: living particle headline, refined kicker, value prop, high-contrast CTAs, stats & badges */}
          <article className="min-w-0">
            <h1
              aria-label="Emergent intelligence for adaptive agents"
              className="mb-3 font-bold tracking-[-0.02em] text-[32px] sm:text-[42px] lg:text-[52px] leading-[1.15] text-[var(--color-text-primary)]"
              itemProp="headline"
            >
              <span aria-hidden="true">
                <ParticleMorphText
                  words={['Emergent', 'Adaptive']}
                  interval={4600}
                  fontSize={morphFontSize}
                  gradientFrom={isDark ? '#38ebff' : '#005b70'}
                  gradientTo={isDark ? '#caa3ff' : '#5b21b6'}
                  startIndex={0}
                  synchronized
                />{' '}
                <span>intelligence</span>
                <br />
                <span className="text-[var(--color-text-secondary)]">for </span>
                <ParticleMorphText
                  words={['adaptive', 'emergent']}
                  interval={4600}
                  fontSize={morphFontSize}
                  gradientFrom={isDark ? '#caa3ff' : '#5b21b6'}
                  gradientTo={isDark ? '#4ef0ff' : '#005b70'}
                  startIndex={0}
                  synchronized
                />{' '}
                <span>agents</span>
              </span>
            </h1>

            <p className="mb-4 text-[14px] font-semibold uppercase tracking-[0.16em] text-[var(--color-text-link)]">
              Open-Source TypeScript AI Agent Framework
            </p>

            <p
              className="mb-6 max-w-xl text-[17px] sm:text-[18.5px] leading-[1.68] text-[var(--color-text-secondary)]"
              style={{ textWrap: 'pretty' }}
              itemProp="abstract"
            >
              {t('subtitle')}
            </p>

            {/* Primary CTA row */}
            <nav className="mb-3.5 flex flex-wrap items-center gap-2.5" aria-label="Primary actions">
              <LinkButton
                href="https://docs.agentos.sh/getting-started"
                variant="primary"
                size="md"
                className="group min-h-[44px] px-5 text-[15px]"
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.14] bg-white/80 dark:bg-white/[0.04] backdrop-blur-md px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] transition-all hover:border-[var(--color-accent-primary)]/60 hover:bg-white dark:hover:bg-white/[0.08]"
                itemProp="codeRepository"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>{t('viewOnGithub')}</span>
              </a>
            </nav>

            {/* Install command + quick code anchor */}
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={copyCommand}
                aria-label={copied ? t('copiedToClipboard') : t('copyAria')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.18] bg-white/85 dark:bg-white/[0.045] backdrop-blur-md px-3.5 py-1.5 font-mono text-[14px] text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
              >
                <Terminal className="h-4 w-4 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
                <span>{copied ? t('copiedToClipboard') : t('codeLabel')}</span>
                {copied ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
                )}
              </button>
              <a
                href="#code"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-violet-500/40 dark:border-cyan-400/40 bg-violet-500/[0.08] dark:bg-cyan-400/[0.09] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--color-text-link)] transition-colors hover:border-[var(--color-accent-primary)] hover:bg-violet-500/15 dark:hover:bg-cyan-400/18"
              >
                <Code2 className="h-4 w-4" aria-hidden="true" />
                <span>See code examples</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            {/* Live GitHub & npm telemetry */}
            <div
              className="mb-3 flex min-h-[24px] flex-wrap items-center gap-x-4 gap-y-1.5 text-[14.5px] text-[var(--color-text-secondary)] tabular-nums"
              aria-label="Project statistics"
            >
              {githubStars !== null && (
                <a
                  href="https://github.com/framerslab/agentos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[var(--color-text-primary)] transition-colors"
                >
                  <Star className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                  <strong className="font-semibold text-[var(--color-text-primary)]">
                    {githubStars.toLocaleString()}
                  </strong>
                  <span>{t('stats.githubStars')}</span>
                </a>
              )}
              {githubForks !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <GitBranch className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                  <strong className="font-semibold text-[var(--color-text-primary)]">
                    {githubForks.toLocaleString()}
                  </strong>
                  <span>{t('stats.forks')}</span>
                </span>
              )}
              {npmWeekly !== null && (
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
              )}
            </div>

            {/* Authentic open-source status badges */}
            <div className="hidden sm:flex flex-wrap items-center gap-1.5" aria-label="Package badges">
              <a
                href="https://www.npmjs.com/package/@framers/agentos"
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-90 hover:opacity-100 transition-opacity"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://img.shields.io/npm/v/@framers/agentos?logo=npm&color=cb3837&style=flat"
                  alt="npm version"
                  width={106}
                  height={20}
                  className="h-5 w-auto rounded-[3px]"
                  loading="lazy"
                  decoding="async"
                />
              </a>
              <a
                href="https://codecov.io/gh/framerslab/agentos"
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-90 hover:opacity-100 transition-opacity"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://img.shields.io/codecov/c/github/framerslab/agentos?logo=codecov&style=flat"
                  alt="test coverage"
                  width={120}
                  height={20}
                  className="h-5 w-auto rounded-[3px]"
                  loading="lazy"
                  decoding="async"
                />
              </a>
              <a
                href="https://github.com/framerslab/agentos/actions/workflows/ci.yml"
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-90 hover:opacity-100 transition-opacity"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://img.shields.io/github/actions/workflow/status/framerslab/agentos/ci.yml?logo=github&style=flat"
                  alt="CI status"
                  width={100}
                  height={20}
                  className="h-5 w-auto rounded-[3px]"
                  loading="lazy"
                  decoding="async"
                />
              </a>
              <a
                href="https://github.com/framerslab/agentos/actions/workflows/ci.yml"
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-90 hover:opacity-100 transition-opacity"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://img.shields.io/badge/tests-10%2C043_passed-2ea043?logo=vitest&logoColor=white&style=flat"
                  alt="tests"
                  width={134}
                  height={20}
                  className="h-5 w-auto rounded-[3px]"
                  loading="lazy"
                  decoding="async"
                />
              </a>
              <span className="opacity-90 hover:opacity-100 transition-opacity">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://img.shields.io/badge/TypeScript-5.4+-3178c6?logo=typescript&logoColor=white&style=flat"
                  alt="TypeScript"
                  width={120}
                  height={20}
                  className="h-5 w-auto rounded-[3px]"
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <a
                href="https://github.com/framerslab/agentos/blob/master/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-90 hover:opacity-100 transition-opacity"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://img.shields.io/badge/License-Apache_2.0-4f46e5?logo=apache&logoColor=white&style=flat"
                  alt="Apache 2.0 License"
                  width={128}
                  height={20}
                  className="h-5 w-auto rounded-[3px]"
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </div>
          </article>

          {/* Right column: rich, balanced AgentOS Neural Constellation */}
          <div className="flex items-center justify-center">
            <ResponsiveNeuralConstellation className="w-full max-w-[460px]" />
          </div>
        </div>

        {/* Refined glassmorphic 4-column core capabilities strip */}
        <div
          className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          role="group"
          aria-label="Key capabilities"
        >
          {highlights.map((h, i) => {
            const Icon = h.icon;
            return (
              <a
                key={h.title}
                href={h.href}
                className="group relative overflow-hidden rounded-xl border border-slate-300/80 dark:border-white/[0.14] bg-white/85 dark:bg-[var(--color-background-secondary)]/85 backdrop-blur-md p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-500/60 dark:hover:border-cyan-400/55 hover:bg-white dark:hover:bg-[var(--color-background-tertiary)]/90 hover:shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:hover:shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] opacity-75 group-hover:opacity-100 transition-opacity"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${h.accent}, transparent)`,
                  }}
                />
                <div className="mb-2 flex items-center gap-2.5">
                  <span
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-black/10 dark:border-white/15"
                    style={{ backgroundColor: `${h.accent}22`, color: h.accent }}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div
                    className={`text-[15.5px] font-semibold leading-snug ${
                      i === 0
                        ? 'brand-gradient-text'
                        : 'text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)] transition-colors'
                    }`}
                  >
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

        {/* Compliance row */}
        <div className="mt-5 flex flex-wrap items-center gap-3 text-[14px] text-[var(--color-text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
            {t('compliance.gdpr')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{t('compliance.soc2')}</span>
          <span aria-hidden="true">·</span>
          <span>Apache 2.0</span>
        </div>
      </div>
    </section>
  );
});

export function HeroSection() {
  return <HeroSectionInner />;
}
