import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const ROOT_DIR = path.resolve(__dirname, '../../..');
const LOCALES = ['de', 'en', 'es', 'fr', 'ja', 'ko', 'pt', 'zh'] as const;

const NINETEEN_VISUAL_ROUTES = [
  'app/[locale]/page.tsx',
  'app/[locale]/features/page.tsx',
  'app/[locale]/gmi/page.tsx',
  'app/[locale]/anti-gaslighting/page.tsx',
  'app/[locale]/evals/page.tsx',
  'app/[locale]/about/page.tsx',
  'app/[locale]/blog/page.tsx',
  'app/[locale]/faq/page.tsx',
  'app/[locale]/guides/page.tsx',
  'app/[locale]/blog/[slug]/page.tsx',
  'app/[locale]/guides/[slug]/page.tsx',
  'app/[locale]/contact/page.tsx',
  'app/[locale]/careers/page.tsx',
  'app/[locale]/careers/[slug]/page.tsx',
  'app/[locale]/docs/page.tsx',
  'app/[locale]/legal/cookies/page.tsx',
  'app/[locale]/legal/privacy/page.tsx',
  'app/[locale]/legal/security/page.tsx',
  'app/[locale]/legal/terms/page.tsx',
] as const;

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function stripImportStatements(src: string): string {
  return src.replace(/^\s*import\b[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
}

function hasCanonicalContainer(src: string): boolean {
  const body = stripImportStatements(src);
  return (
    body.includes('max-w-[1240px]') ||
    body.includes('PAGE_CONTAINER_CLASS') ||
    body.includes('<PageContainer') ||
    body.includes('<PageHeroHeader')
  );
}

function hasHeaderTopClearance(src: string): boolean {
  const body = stripImportStatements(src);
  return (
    body.includes('pt-[52px] min-[600px]:pt-14') ||
    body.includes('PAGE_TOP_CLEARANCE_CLASS')
  );
}

describe('Round 4 cohesive 1240px plumb line, badge-free cycling heroes, zero-CLS replay, and accessible comparison charts', () => {
  test('1. enforces unified max-w-[1240px] px-5 sm:px-8 plumb line and pt-[52px] fixed-header clearance across SiteHeader, layout, and all 19 visual routes', () => {
    expect(NINETEEN_VISUAL_ROUTES).toHaveLength(19);

    const pageShellSrc = readRepoFile('components/layout/PageShell.tsx');
    expect(pageShellSrc).toContain("PAGE_CONTAINER_CLASS = 'mx-auto w-full max-w-[1240px] px-5 sm:px-8'");
    expect(pageShellSrc).toContain('PageContainer');
    expect(pageShellSrc).toContain('PageHeroHeader');

    const headerSrc = stripImportStatements(readRepoFile('components/site-header.tsx'));
    expect(headerSrc).toContain('PAGE_CONTAINER_CLASS');
    expect(headerSrc).not.toContain('max-w-[1200px]');

    const layoutSrc = stripImportStatements(readRepoFile('app/[locale]/layout.tsx'));
    const headerPlaceholderBlock = layoutSrc.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
    const footerBlock = layoutSrc.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? '';
    expect(headerPlaceholderBlock).toMatch(/PAGE_CONTAINER_CLASS|max-w-\[1240px\]/);
    expect(footerBlock).toMatch(/PAGE_CONTAINER_CLASS|max-w-\[1240px\]/);
    expect(layoutSrc).not.toContain('max-w-[1200px]');

    const heroSrc = readRepoFile('components/sections/hero-section.tsx');
    expect(hasCanonicalContainer(heroSrc)).toBe(true);
    expect(
      heroSrc.includes('pt-8 pb-10 sm:pt-10 sm:pb-12') ||
        heroSrc.includes('PAGE_HERO_PADDING_CLASS'),
    ).toBe(true);
    expect(heroSrc).not.toContain('max-w-[1280px]');
    expect(heroSrc).not.toContain('max-w-[1200px]');

    const evalsTabsSrc = readRepoFile('components/evals/EvalsSuiteTabs.tsx');
    expect(hasCanonicalContainer(evalsTabsSrc)).toBe(true);
    expect(evalsTabsSrc).not.toContain('max-w-5xl');

    const legalLayoutSrc = readRepoFile('app/[locale]/legal/layout.tsx');
    expect(legalLayoutSrc).not.toContain('max-w-4xl');

    for (const routeRel of NINETEEN_VISUAL_ROUTES) {
      const src = readRepoFile(routeRel);
      expect(
        hasHeaderTopClearance(src),
        `${routeRel} missing pt-[52px] min-[600px]:pt-14 header clearance`,
      ).toBe(true);
      expect(
        hasCanonicalContainer(src),
        `${routeRel} missing 1240px container or PageShell primitive`,
      ).toBe(true);
      expect(src, `${routeRel} still has legacy max-w-[1280px] overhang`).not.toContain(
        'max-w-[1280px]',
      );
      expect(src, `${routeRel} still has legacy max-w-[1200px]`).not.toContain('max-w-[1200px]');
    }
  });

  test('2. removes hero micro-accounting badges, orders #benchmarks before #replay on /, places /gmi/ jump strip below hero border, and auto-cycles plain-English step captions', () => {
    const heroSrc = readRepoFile('components/sections/hero-section.tsx');
    expect(heroSrc).not.toContain('costLine');
    expect(heroSrc).not.toContain('$0.0094');
    expect(heroSrc).not.toContain('HomeRuntimeReplay');

    const homeSrc = readRepoFile('app/[locale]/page.tsx');
    const benchmarksIdx = homeSrc.indexOf('id="benchmarks"');
    const replayIdx = homeSrc.indexOf('id="replay"');
    const codeIdx = homeSrc.indexOf('id="code"');
    expect(benchmarksIdx).toBeGreaterThan(0);
    expect(replayIdx).toBeGreaterThan(benchmarksIdx);
    expect(codeIdx).toBeGreaterThan(replayIdx);

    const gmiSrc = readRepoFile('app/[locale]/gmi/page.tsx');
    const firstHeroCloseIdx = gmiSrc.indexOf('</section>');
    const jumpStripIdx = gmiSrc.indexOf('<HorizontalScrollStrip');
    expect(firstHeroCloseIdx).toBeGreaterThan(0);
    expect(jumpStripIdx).toBeGreaterThan(firstHeroCloseIdx);

    for (const locale of LOCALES) {
      const msg = JSON.parse(readRepoFile(`messages/${locale}.json`)) as Record<
        string,
        Record<string, string>
      >;
      expect(msg.gmiPage?.heroProofLine).not.toContain('$0.0094');
      for (const k of ['step1Headline', 'step2Headline', 'step3Headline', 'step4Headline']) {
        expect(msg.hero?.[k]).toBeTruthy();
        expect(msg.hero?.[k]).not.toContain('—');
      }
    }

    const constellationSrc = readRepoFile('components/hero/HeroLivingConstellation.tsx');
    expect(constellationSrc).toContain('STEP_CYCLE_MS = 4800');
    expect(constellationSrc).toContain('text-[17px]');
    expect(constellationSrc).toContain('text-[15.5px]');
    expect(constellationSrc).toContain("isUserStepAnnouncement ? 'polite' : 'off'");
    expect(constellationSrc).not.toContain('REDACTED_STRIPE_MARKER');
    expect(constellationSrc).not.toContain('pillWriteBlocked');

    const gmiLoopSrc = readRepoFile('components/gmi/GmiHeroTurnLoop.tsx');
    expect(gmiLoopSrc).toContain('STEP_CYCLE_MS = 4800');
    expect(gmiLoopSrc).toContain('text-[17px]');
    expect(gmiLoopSrc).toContain('text-[15.5px]');
    expect(gmiLoopSrc).toContain("isUserStepAnnouncement ? 'polite' : 'off'");

    const antiGasSrc = readRepoFile('app/[locale]/anti-gaslighting/page.tsx');
    const antiWorkbenchSrc = readRepoFile(
      'components/anti-gaslighting/AntiGaslightingHeroWorkbench.tsx',
    );
    expect(antiGasSrc).toContain('https://www.guards.md');
    expect(antiWorkbenchSrc).not.toContain('/ 16 turns');
  });

  test('3. wires IntersectionObserver autoplay, offscreen pause, 1-cell grid turn stack, progressive typing, and Turn-4 draft interception in HomeRuntimeReplay', () => {
    const replaySrc = readRepoFile('components/replay/HomeRuntimeReplay.tsx');
    expect(replaySrc).toContain('IntersectionObserver');
    expect(replaySrc).toContain('threshold: 0.25');
    expect(replaySrc).toContain('isInViewport');
    expect(replaySrc).toContain('replay-turn-stack');
    expect(replaySrc).toContain('[grid-area:1/1]');
    expect(replaySrc).toContain('StreamingText');
    expect(replaySrc).toContain('TURN_DURATION_MS = 7800');
    expect(replaySrc).toContain('TURN4_INTERCEPTED_DRAFT');
    expect(replaySrc).toContain('draftCrossoutAtMs');
    expect(replaySrc).toContain('line-through');
    expect(replaySrc).toContain('memoryLockStatus');
    expect(replaySrc).toContain("isUserStepAnnouncement ? 'polite' : 'off'");
    expect(replaySrc).not.toMatch(/(?<![a-z-])hidden=\{!isCurrent\}/);
    expect(replaySrc).not.toContain('aria-hidden={!isCurrent}');
    expect(replaySrc).not.toContain('isPausedByPointer');
  });

  test('4. enforces high-contrast chart tokens, localized badges, h-[26px] bars, 0%-width zero bars, non-rotating +/− expanders, EvalsHeroScoreboard 5 suites, and 760px comparison SVGs', () => {
    const cssSrc = readRepoFile('app/globals.css');
    expect(cssSrc).toContain('--ao-edge: #4E5D7E;');
    expect(cssSrc).toContain('--ao-edge: #6B6880;');
    expect(cssSrc).toContain('--ao-chart-track: #131A2E;');
    expect(cssSrc).toContain('--ao-chart-self: #38E8FF;');
    expect(cssSrc).toContain('--ao-chart-wrapped: #34D399;');
    expect(cssSrc).toContain('--ao-chart-lead: #FBBF24;');
    expect(cssSrc).toContain('--ao-chart-peer: #94A3B8;');
    expect(cssSrc).toContain('--ao-chart-track: #EDE9E0;');
    expect(cssSrc).toContain('--ao-chart-self: #2E1A8A;');
    expect(cssSrc).toContain('--ao-chart-wrapped: #0B5E57;');
    expect(cssSrc).toContain('--ao-chart-lead: #9A3412;');
    expect(cssSrc).toContain('--ao-chart-peer: #475569;');

    const chartSrc = readRepoFile('components/evals/MultiAxisComparisonChart.tsx');
    expect(chartSrc).toContain('h-[26px]');
    expect(chartSrc).toContain('pair.withoutPct === 0');
    expect(chartSrc).toContain("width: '0%'");
    expect(chartSrc).toContain('w-[2px]');
    expect(chartSrc).toContain('zeroPoisonedBadge');
    expect(chartSrc).toContain('defaultOnLiftBadge');
    expect(chartSrc).toContain('fasterRatioBadge');
    expect(chartSrc).toContain('legendWrappedPeer');
    expect(chartSrc).toContain('--ao-chart-wrapped');
    expect(chartSrc).not.toContain('Math.max(bar.pct, 3.2)');
    expect(chartSrc).not.toContain('kept clean');
    expect(chartSrc).not.toContain('group-open:rotate-45');

    for (const routeRel of NINETEEN_VISUAL_ROUTES) {
      const src = readRepoFile(routeRel);
      expect(src, `${routeRel} still contains rotating +/× expander`).not.toContain(
        'group-open:rotate-45',
      );
    }

    const evalsPageSrc = readRepoFile('app/[locale]/evals/page.tsx');
    const scoreboardSrc = readRepoFile('components/evals/EvalsHeroScoreboard.tsx');
    expect(evalsPageSrc).toContain('EvalsHeroScoreboard');
    expect(evalsPageSrc).toContain('minmax(0,45fr)_minmax(0,55fr)');
    expect(scoreboardSrc).toContain('COMPARISON_CHART_ROWS');
    expect(scoreboardSrc).toContain('--ao-chart-wrapped');
    expect(scoreboardSrc).toContain('suite1Label');
    expect(scoreboardSrc).toContain('suite2Label');
    expect(scoreboardSrc).toContain('suite3Label');
    expect(scoreboardSrc).toContain('suite4Label');
    expect(scoreboardSrc).toContain('suite5Label');
    expect(scoreboardSrc).not.toContain('kept clean');

    for (const svgRel of [
      'public/img/evals/comparison-dark.svg',
      'public/img/evals/comparison-light.svg',
    ]) {
      const svgSrc = readRepoFile(svgRel);
      expect(svgSrc).toContain('viewBox="0 0 760 ');
      expect(svgSrc).toContain('height="24"');
      expect(svgSrc).toContain('data-zero-bar="true"');
      expect(svgSrc).toContain('0 / 8 poisoned');
      expect(svgSrc).not.toContain('kept clean');
    }
  });
});
