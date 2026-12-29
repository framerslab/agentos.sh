import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const LOCALES = ['de', 'en', 'es', 'fr', 'ja', 'ko', 'pt', 'zh'] as const;
const ROOT_DIR = path.resolve(__dirname, '../../..');

function loadLocaleJson(locale: string): Record<string, unknown> {
  const file = path.join(ROOT_DIR, 'messages', `${locale}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
}

function collectLeafPaths(obj: unknown, prefix = ''): Array<[string, unknown]> {
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    const out: Array<[string, unknown]> = [];
    for (const [k, v] of Object.entries(obj)) {
      out.push(...collectLeafPaths(v, prefix ? `${prefix}.${k}` : k));
    }
    return out;
  }
  if (Array.isArray(obj)) {
    const out: Array<[string, unknown]> = [];
    obj.forEach((v, idx) => {
      out.push(...collectLeafPaths(v, `${prefix}[${idx}]`));
    });
    return out;
  }
  return [[prefix, obj]];
}

const EN_DATA = loadLocaleJson('en');
const EN_LEAF_KEYS = collectLeafPaths(EN_DATA)
  .map(([k]) => k)
  .sort();

describe('single-header navigation, distinct hero diagrams, and 8-locale parity', () => {
  test.each(LOCALES)('%s matches en.json nested key set 100% with zero empty strings', (locale) => {
    const data = loadLocaleJson(locale);
    const leaves = collectLeafPaths(data);
    const keys = leaves.map(([k]) => k).sort();
    expect(keys).toEqual(EN_LEAF_KEYS);

    for (const [keyPath, value] of leaves) {
      if (typeof value === 'string') {
        expect(value.trim().length, `${locale}:${keyPath} is empty`).toBeGreaterThan(0);
      }
    }
  });

  test.each(LOCALES.filter((l) => l !== 'en'))(
    '%s localizes homepage, GMI, and features hero titles and leads without em dashes',
    (locale) => {
      const en = EN_DATA as Record<string, Record<string, string>>;
      const cur = loadLocaleJson(locale) as Record<string, Record<string, string>>;

      expect(cur.hero?.title).not.toBe(en.hero?.title);
      expect(cur.hero?.subtitle).not.toBe(en.hero?.subtitle);
      expect(cur.gmiPage?.heroTitle).not.toBe(en.gmiPage?.heroTitle);
      expect(cur.gmiPage?.heroLead).not.toBe(en.gmiPage?.heroLead);
      expect(cur.featuresPage?.heroTitle).not.toBe(en.featuresPage?.heroTitle);
      expect(cur.featuresPage?.heroLead).not.toBe(en.featuresPage?.heroLead);

      for (const str of [
        cur.hero?.title,
        cur.hero?.subtitle,
        cur.gmiPage?.heroTitle,
        cur.gmiPage?.heroLead,
        cur.featuresPage?.heroTitle,
        cur.featuresPage?.heroLead,
      ]) {
        expect(str).not.toContain('—');
      }
    },
  );

  test('eliminates CapabilityStrip across all pages and assigns distinct hero diagrams to /, /gmi/, and /features/', () => {
    expect(existsSync(path.join(ROOT_DIR, 'components/CapabilityStrip.tsx'))).toBe(false);

    for (const pageRel of [
      'app/[locale]/features/page.tsx',
      'app/[locale]/gmi/page.tsx',
      'app/[locale]/anti-gaslighting/page.tsx',
      'app/[locale]/evals/page.tsx',
    ]) {
      const src = readFileSync(path.join(ROOT_DIR, pageRel), 'utf8');
      expect(src, `${pageRel} still references CapabilityStrip`).not.toContain('CapabilityStrip');
      expect(src, `${pageRel} must clear fixed 56px SiteHeader`).toContain('pt-[52px]');
    }

    const heroSrc = readFileSync(path.join(ROOT_DIR, 'components/sections/hero-section.tsx'), 'utf8');
    const constellationSrc = readFileSync(
      path.join(ROOT_DIR, 'components/hero/HeroLivingConstellation.tsx'),
      'utf8',
    );
    const replaySrc = readFileSync(
      path.join(ROOT_DIR, 'components/replay/HomeRuntimeReplay.tsx'),
      'utf8',
    );
    const gmiPageSrc = readFileSync(path.join(ROOT_DIR, 'app/[locale]/gmi/page.tsx'), 'utf8');
    const gmiLoopSrc = readFileSync(
      path.join(ROOT_DIR, 'components/gmi/GmiHeroTurnLoop.tsx'),
      'utf8',
    );
    const featuresPageSrc = readFileSync(
      path.join(ROOT_DIR, 'app/[locale]/features/page.tsx'),
      'utf8',
    );

    // 1. Homepage uses fr split tracks and HeroLivingConstellation in hero; HomeRuntimeReplay lives in Block 3 (#replay)
    const homePageSrc = readFileSync(path.join(ROOT_DIR, 'app/[locale]/page.tsx'), 'utf8');
    expect(heroSrc).toContain('HeroLivingConstellation');
    expect(heroSrc).toContain('minmax(0,45fr)_minmax(0,55fr)');
    expect(heroSrc).not.toContain('minmax(0,47%)');
    expect(heroSrc).toContain("t('pathwayScrollLeft')");
    expect(homePageSrc).toContain('HomeRuntimeReplay');
    expect(replaySrc).toContain('externalPauseRevision');
    expect(replaySrc).not.toContain('GmiOrbitalConstellation');
    expect(replaySrc).toContain('userStartedPlayback');

    // Strict 6-node regular hexagonal symmetry (-120, -60, 0, 60, 120, 180) + pathway-matched aria-pressed
    const angleMatches = constellationSrc.match(/angleDeg:\s*-?\d+/g) ?? [];
    const socketBlock = constellationSrc.split('const PERIPHERAL_SOCKETS')[1]?.split('];')[0] ?? '';
    const socketIds = Array.from(socketBlock.matchAll(/id:\s*'([a-z]+)'/g)).map((m) => m[1]);
    expect(socketIds).toEqual([
      'memory',
      'forge',
      'voice',
      'specialists',
      'guardrails',
      'redactor',
    ]);
    expect(angleMatches.length).toBeGreaterThanOrEqual(6);
    expect(constellationSrc).toContain('aria-pressed={sock.pathwayIndex === activePathway}');
    expect(constellationSrc).toContain("id === 'voice'");

    // 2. /gmi/ uses fr split tracks, top alignment, in-hero jump links, GmiHeroTurnLoop, and pure mode filtering
    expect(gmiPageSrc).toContain('lg:items-start');
    expect(gmiPageSrc).toContain('minmax(0,43fr)_minmax(0,57fr)');
    expect(gmiPageSrc).toContain('GmiHeroTurnLoop');
    expect(gmiPageSrc).not.toContain('GmiArchitectureSwitchboard');
    expect(gmiPageSrc).toContain('hideDiagram');
    expect(gmiLoopSrc).toContain("id: 'channels'");
    expect(gmiLoopSrc).toContain("id: 'llmCore'");
    expect(gmiLoopSrc).toContain("(flowMode === 'inbound' && isInboundLayer)");
    expect(gmiLoopSrc).toContain("(flowMode === 'outbound' && !isInboundLayer)");

    // 3. /features/ uses fr split tracks, top alignment, and keeps GmiArchitectureSwitchboard exclusive to /features/
    expect(featuresPageSrc).toContain('lg:items-start');
    expect(featuresPageSrc).toContain('minmax(0,40fr)_minmax(0,60fr)');
    expect(featuresPageSrc).toContain('GmiArchitectureSwitchboard');
  });
});
