'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Github, Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { loadPublicStats } from '@/lib/public-stats';
import { HomeRuntimeReplay } from '@/components/replay/HomeRuntimeReplay';

const INSTALL_CMD = 'npm install @framers/agentos';

/**
 * Block 1 of the AgentOS homepage (`DECISIONS.md` Section 6, `COPY_AND_BLOG_AUDIT.md` Part 1 #1).
 *
 * Paracosm grammar: one crisp heading, a two-sentence lead, one filled primary key,
 * Star on GitHub with live star count, copyable install command with transparent unit cost
 * directly below it, full-column deterministic 4-turn runtime replay, and a single-line
 * trust ledger. Zero canvas animations or decorative spheres.
 */
export function HeroSection() {
  const t = useTranslations('hero');
  const locale = useLocale();
  const { copied, copy: copyToClipboard } = useCopyToClipboard();
  const [githubStars, setGithubStars] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadPublicStats().then((blob) => {
      if (cancelled || !blob) return;
      const repo = blob.repos?.['framerslab/agentos'];
      if (repo && typeof repo.stars === 'number') {
        setGithubStars(repo.stars);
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

  return (
    <section
      className="bg-[var(--color-background-primary)] pt-8 pb-14 sm:pt-12 sm:pb-20"
      itemScope
      itemType="https://schema.org/SoftwareApplication"
    >
      <meta itemProp="name" content="AgentOS" />
      <meta itemProp="applicationCategory" content="DeveloperApplication" />
      <meta itemProp="operatingSystem" content="Any" />

      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        {/* Heading: 32px phone, 48px from 1024px, weight 600, leading 1.12 */}
        <h1
          className="m-0 max-w-4xl text-[32px] lg:text-[48px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]"
          itemProp="headline"
        >
          {t('title')}
        </h1>

        {/* Two-sentence lead: 18px phone, 20px from 1024px, leading 1.5, >= 12:1 contrast */}
        <p
          className="m-0 mt-3 max-w-3xl text-[18px] lg:text-[20px] font-normal leading-[1.5] text-[var(--color-text-secondary)]"
          itemProp="abstract"
        >
          {t('subtitle')}
        </p>

        {/* Actions + Copyable Install Bar */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          {/* Single-row primary keys + standalone check link underneath */}
          <div className="min-w-0">
            <nav className="flex flex-nowrap items-center gap-2.5" aria-label="Primary actions">
              <a
                href="https://docs.agentos.sh/getting-started"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)] px-4 py-2 text-[15px] font-semibold text-[var(--ao-accent-ink)] transition-opacity duration-[120ms] hover:opacity-90"
              >
                <span>{t('getStarted')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="https://github.com/framerslab/agentos"
                target="_blank"
                rel="noopener noreferrer"
                itemProp="codeRepository"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] hover:bg-[var(--color-background-tertiary)]"
              >
                <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('ctaSecondary')}</span>
                {githubStars !== null && (
                  <span className="inline-flex items-center gap-1 border-l border-[var(--color-border-primary)] pl-2 font-mono text-[14px] font-semibold text-[var(--color-text-primary)] tabular-nums">
                    <Star className="h-3.5 w-3.5 text-[var(--color-accent-primary)]" aria-hidden="true" />
                    <span>{githubStars.toLocaleString()}</span>
                  </span>
                )}
              </a>
            </nav>

            <p className="m-0 mt-2 text-[15px] leading-[1.45]">
              <a
                href={`${prefix}/anti-gaslighting/#quickstart`}
                className="font-medium text-[var(--color-text-link)] hover:underline underline-offset-4"
              >
                {t('standaloneLinkUnderKeys')}
              </a>
            </p>
          </div>

          {/* Install command box + unit cost line underneath (never inside copied text) */}
          <div className="min-w-0">
            <div className="inline-flex w-full sm:w-auto items-center justify-between gap-3 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-3.5 py-2 min-h-[44px]">
              <code className="font-mono text-[15px] text-[var(--color-text-primary)] whitespace-nowrap">
                {INSTALL_CMD}
              </code>
              <button
                type="button"
                onClick={copyCommand}
                aria-label={copied ? t('copiedToClipboard') : `${t('copyAria')}: ${INSTALL_CMD}`}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-2.5 py-1 text-[14px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--ao-good)]" aria-hidden="true" />
                    <span>{t('copiedShort')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--ao-glyph)]" aria-hidden="true" />
                    <span>{t('copyShort')}</span>
                  </>
                )}
              </button>
            </div>
            <p className="m-0 mt-1.5 text-[15px] leading-[1.45] text-[var(--color-text-secondary)] tabular-nums">
              {t('costLine')}
            </p>
          </div>
        </div>

        {/* Full-column deterministic 4-turn runtime replay */}
        <HomeRuntimeReplay />

        {/* Single-line trust facts under the replay (`COPY_AND_BLOG_AUDIT.md` Part 1 #1) */}
        <p className="m-0 mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] leading-[1.45] text-[var(--color-text-secondary)]">
          <a
            href="https://github.com/framerslab/agentos/blob/master/LICENSE"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--color-text-primary)] hover:underline underline-offset-4"
          >
            Apache-2.0
          </a>
          <span aria-hidden="true">·</span>
          <span>{t('trustNode')}</span>
          <span aria-hidden="true">·</span>
          <a
            href="https://github.com/framerslab/agentos-bench"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-text-link)] hover:underline underline-offset-4"
          >
            {t('trustBenchmarks')}
          </a>
        </p>
      </div>
    </section>
  );
}
