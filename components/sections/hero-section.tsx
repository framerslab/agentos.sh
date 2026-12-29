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
import { HomeRuntimeReplay } from '@/components/replay/HomeRuntimeReplay';

const INSTALL_CMD = 'npm install @framers/agentos';

/**
 * Block 1 of the AgentOS homepage:
 * - Above the fold at 1440x900: balanced 2-column split hero pairing the H1, two-sentence lead,
 *   2-row action/install cluster, and unit-cost ledger on the left with the living interactive
 *   4-pathway Neural Constellation card on the right over a subtle radial blueprint grid.
 * - Directly below: synchronized 2-column deterministic 4-turn session transcript, `guard.check()`
 *   JSON verdict, and 164-cell token-bucket sandbox replay.
 */
export function HeroSection() {
  const t = useTranslations('hero');
  const tReplay = useTranslations('replay');
  const locale = useLocale();
  const { copied, copy: copyToClipboard } = useCopyToClipboard();
  const [githubStars, setGithubStars] = useState<number | null>(null);
  const [activePathway, setActivePathway] = useState<ConstellationPathwayIndex>(3);
  const [manualSelectionRevision, setManualSelectionRevision] = useState<number>(0);

  const handleHeroSelectPathway = useCallback((next: ConstellationPathwayIndex) => {
    setActivePathway(next);
    setManualSelectionRevision((rev) => rev + 1);
  }, []);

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
    pillRecall: tReplay('badgeChat1'),
    pillForge: t('pillForgeOptIn'),
    pillSpecialist: t('pillSpecialistShort'),
    pillRate120: tReplay('rate120Pill'),
    pillWriteBlocked: tReplay('badgeWriteBlocked'),
    telemetryAria: t('telemetryAria'),
    telemetryByPathway: [
      [
        { tone: 'cyan', text: t('tel1Line1') },
        { tone: 'indigo', text: t('tel1Line2') },
        { tone: 'emerald', text: t('tel1Line3') },
      ],
      [
        { tone: 'cyan', text: t('tel2Line1') },
        { tone: 'indigo', text: t('tel2Line2') },
        { tone: 'emerald', text: t('tel2Line3') },
      ],
      [
        { tone: 'indigo', text: t('tel3Line1') },
        { tone: 'cyan', text: t('tel3Line2') },
        { tone: 'emerald', text: t('tel3Line3') },
      ],
      [
        { tone: 'cyan', text: t('tel4Line1') },
        { tone: 'rose', text: t('tel4Line2') },
        { tone: 'emerald', text: t('tel4Line3') },
      ],
    ],
  };

  return (
    <section
      className="ao-hero-blueprint bg-[var(--color-background-primary)] pt-5 pb-12 sm:pt-7 sm:pb-16"
      itemScope
      itemType="https://schema.org/SoftwareApplication"
    >
      <meta itemProp="name" content="AgentOS" />
      <meta itemProp="applicationCategory" content="DeveloperApplication" />
      <meta itemProp="operatingSystem" content="Any" />

      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        {/* Balanced 2-Column Split Hero Above the Fold */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:items-center lg:gap-8">
          {/* Left Column: Claim, 2-Sentence Lead, 2-Row Action Cluster & Verified Unit Economics */}
          <div className="min-w-0">
            <h1
              className="m-0 text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]"
              itemProp="headline"
            >
              {t('title')}
            </h1>

            <p
              className="m-0 mt-3.5 text-[18px] font-normal leading-[1.55] text-[var(--color-text-secondary)]"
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

            {/* Row 2: Generous copyable terminal bar (zero truncation from 320px to 1440px) */}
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

            {/* Compact unit-cost + standalone wrapper + license/benchmark ledger */}
            <div className="mt-3.5 space-y-1.5 text-[15px] leading-[1.48] text-[var(--color-text-secondary)] tabular-nums">
              <p className="m-0">{t('costLine')}</p>
              <p className="m-0">
                <a
                  href={`${prefix}/anti-gaslighting/#quickstart`}
                  className="font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                >
                  {t('standaloneLinkUnderKeys')} →
                </a>
              </p>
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
          </div>

          {/* Right Column: Living Interactive 4-Pathway Neural Constellation Card */}
          <div className="min-w-0">
            <HeroLivingConstellation
              activePathway={activePathway}
              onSelectPathway={handleHeroSelectPathway}
              labels={constellationLabels}
            />
          </div>
        </div>

        {/* Synchronized Recorded Session Transcript & 164-Cell Sandbox Replay Directly Below */}
        <div className="mt-10 border-t border-[var(--color-border-primary)] pt-8 lg:mt-12 lg:pt-10">
          <HomeRuntimeReplay
            activeIndex={activePathway}
            onSelectIndex={setActivePathway}
            externalPauseRevision={manualSelectionRevision}
          />
        </div>
      </div>
    </section>
  );
}
