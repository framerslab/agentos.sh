'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Github, Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { loadPublicStats } from '@/lib/public-stats';
import {
  HeroLivingConstellation,
  type ConstellationPathwayIndex,
  type HeroLivingConstellationLabels,
} from '@/components/hero/HeroLivingConstellation';
import { PAGE_CONTAINER_CLASS, PAGE_HERO_PADDING_CLASS } from '@/components/layout/PageShell';

const INSTALL_CMD = 'npm install @framers/agentos';

/**
 * Block 1 of the AgentOS homepage:
 * Above the fold at 1440x900 on the unified 1240px plumb line, pairing the H1,
 * two-sentence lead, 2-row action/install cluster, and single clean runtime meta row
 * on the left with the living 4-pathway Neural Constellation card and auto-cycling
 * plain-English Live Step Caption on the right.
 */
export function HeroSection() {
  const t = useTranslations('hero');
  const tReplay = useTranslations('replay');
  const locale = useLocale();
  const { copied, copy: copyToClipboard } = useCopyToClipboard();
  const [githubStars, setGithubStars] = useState<number | null>(null);
  const [activePathway, setActivePathway] = useState<ConstellationPathwayIndex>(0);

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

  const constellationLabels: HeroLivingConstellationLabels = {
    cardAria: t('constellationCardAria'),
    pathwayStripAria: t('pathwayStripAria'),
    pathwayScrollLeft: t('pathwayScrollLeft'),
    pathwayScrollRight: t('pathwayScrollRight'),
    pathwayTabs: [
      t('pathway1Tab'),
      t('pathway2Tab'),
      t('pathway3Tab'),
      t('pathway4Tab'),
    ],
    pauseLabel: tReplay('pause'),
    playLabel: tReplay('play'),
    pauseAria: t('pauseMotionAria'),
    playAria: t('playMotionAria'),
    svgAria: tReplay('constellationAria'),
    nodeCore: tReplay('nodeCore'),
    nodeMemory: tReplay('nodeMemory'),
    nodeForge: tReplay('nodeForge'),
    nodeVoice: tReplay('nodeVoice'),
    nodeSpecialists: tReplay('nodeSpecialists'),
    nodeGuardrails: tReplay('nodeGuardrails'),
    nodeRedactor: t('nodeRedactorShort'),
    captionAria: t('telemetryAria'),
    watchReplayLabel: t('watchReplayLink'),
    watchReplayHref: '#replay',
    stepCaptions: [
      {
        headline: t('step1Headline'),
        body: t('step1Body'),
      },
      {
        headline: t('step2Headline'),
        body: t('step2Body'),
      },
      {
        headline: t('step3Headline'),
        body: t('step3Body'),
      },
      {
        headline: t('step4Headline'),
        body: t('step4Body'),
      },
    ],
  };

  return (
    <section
      className={`ao-hero-blueprint bg-[var(--color-background-primary)] ${PAGE_HERO_PADDING_CLASS}`}
      itemScope
      itemType="https://schema.org/SoftwareApplication"
    >
      <meta itemProp="name" content="AgentOS" />
      <meta itemProp="applicationCategory" content="DeveloperApplication" />
      <meta itemProp="operatingSystem" content="Any" />

      <div className={PAGE_CONTAINER_CLASS}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:items-start lg:gap-8">
          {/* Left Column: Claim, 2-Sentence Lead, 2-Row Action Cluster & Clean Meta Line */}
          <div className="min-w-0">
            <h1
              className="m-0 text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]"
              itemProp="headline"
            >
              {t('title')}
            </h1>

            <p
              className="m-0 mt-3.5 text-[18px] font-normal leading-[1.58] text-[var(--color-text-secondary)]"
              itemProp="abstract"
            >
              {t('subtitle')}
            </p>

            {/* Row 1: Primary electric-indigo CTA + Secondary Star on GitHub */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href="https://docs.agentos.sh/getting-started"
                className="btn-primary min-h-[44px]"
              >
                <span>{t('getStarted')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="https://github.com/framerslab/agentos"
                target="_blank"
                rel="noopener noreferrer"
                itemProp="codeRepository"
                className="btn-secondary min-h-[44px]"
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
            </div>

            {/* Row 2: Copyable terminal install bar */}
            <div className="mt-3 flex w-full max-w-[448px] min-h-[44px] flex-wrap min-[380px]:flex-nowrap items-center justify-between gap-2 rounded-[8px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-3 sm:px-3.5 py-1.5">
              <code className="font-mono text-[14px] sm:text-[15px] text-[var(--color-text-primary)] whitespace-nowrap">
                <span className="mr-1.5 text-[var(--ao-glyph)]" aria-hidden="true">
                  $
                </span>
                {INSTALL_CMD}
              </code>
              <button
                type="button"
                onClick={copyCommand}
                aria-label={copied ? t('copiedToClipboard') : `${t('copyAria')}: ${INSTALL_CMD}`}
                className="ml-auto inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-[5px] border border-[var(--ao-edge)] bg-[var(--color-background-tertiary)] px-2.5 py-1 text-[14px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] cursor-pointer"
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

            {/* Single clean runtime meta row + standalone wrapper link */}
            <div className="mt-4 space-y-1.5 text-[15px] leading-[1.5] text-[var(--color-text-secondary)]">
              <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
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
                <span>{t('metaStorageAndProviders')}</span>
              </p>
              <p className="m-0">
                <a
                  href={`${prefix}/anti-gaslighting/#quickstart`}
                  className="font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                >
                  {t('standaloneLinkUnderKeys')} →
                </a>
              </p>
            </div>
          </div>

          {/* Right Column: Living Interactive 4-Pathway Neural Constellation Card */}
          <div className="min-w-0">
            <HeroLivingConstellation
              activePathway={activePathway}
              onSelectPathway={setActivePathway}
              labels={constellationLabels}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
