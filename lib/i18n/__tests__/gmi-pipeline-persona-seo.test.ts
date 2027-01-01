import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const ROOT_DIR = path.resolve(__dirname, '../../..');
const LOCALES = ['de', 'en', 'es', 'fr', 'ja', 'ko', 'pt', 'zh'] as const;

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Deterministic webfont swap, 8-stage GMI circuit, 5-metric Persona Explorer, and technical SEO', () => {
  test('1. configures Inter and JetBrains_Mono with display swap, preload, and adjustFontFallback and removes undefined --font-grotesk', () => {
    const rootLayoutCode = readRepoFile('app/layout.tsx').replace(/^\s*\/\/.*$/gm, '');
    expect(rootLayoutCode).not.toContain("display: 'optional'");
    expect(rootLayoutCode.match(/display:\s*'swap'/g)?.length ?? 0).toBe(2);
    expect(rootLayoutCode.match(/preload:\s*true/g)?.length ?? 0).toBe(2);
    expect(rootLayoutCode.match(/adjustFontFallback:\s*true/g)?.length ?? 0).toBe(2);

    const animatedLogo = readRepoFile('components/icons/animated-logo.tsx');
    expect(animatedLogo).toContain('var(--font-inter)');
    expect(animatedLogo).not.toContain('var(--font-grotesk)');
  });

  test('2. enforces 14px+ typography floor and theme-aware tokens across GmiHeroTurnLoop, GmiInteractiveArchitectureSvg, and GmiHybridPipelineSvg', () => {
    const turnLoop = readRepoFile('components/gmi/GmiHeroTurnLoop.tsx');
    const archMatrix = readRepoFile('components/gmi/GmiInteractiveArchitectureSvg.tsx');
    const hybridPipe = readRepoFile('components/gmi/GmiHybridPipelineSvg.tsx');

    expect(turnLoop).toContain('08');
    expect(turnLoop).toContain('TurnIngressEnvelope');
    expect(turnLoop).toContain('CONTRADICTION_CAUGHT');
    expect(turnLoop).toContain('mt_session1_turn4');
    expect(turnLoop).toContain('$0.000');
    expect(turnLoop).toContain('gmi_pipeline_stage_selected');
    expect(turnLoop).toContain('gmi_flow_mode_selected');

    expect(archMatrix).toContain('Inbound Signal');
    expect(archMatrix).toContain('Layer Contract');
    expect(archMatrix).toContain('Outbound Signal');
    expect(archMatrix).toContain('All Layers');
    expect(archMatrix).toContain('Inbound Path');
    expect(archMatrix).toContain('Outbound Path');

    expect(hybridPipe).toContain('Where did I say my two-wheeler is being fixed?');
    expect(hybridPipe).toContain('Session 1: bike is at the repair shop on Fenn Street');
    expect(hybridPipe).toContain('gmi_memory_preset_selected');

    for (const [name, src] of [
      ['GmiHeroTurnLoop.tsx', turnLoop],
      ['GmiInteractiveArchitectureSvg.tsx', archMatrix],
      ['GmiHybridPipelineSvg.tsx', hybridPipe],
    ] as const) {
      expect(src, `${name} contains hardcoded dark hex`).not.toMatch(/#070c1b|#050914|#060b18|#0a1126/i);
      expect(src, `${name} contains <14px Tailwind text class`).not.toMatch(
        /\btext-xs\b|text-\[(?:9|10|11|12|13)(?:\.\d+)?px\]/,
      );
      expect(src, `${name} contains <14px SVG fontSize`).not.toMatch(
        /fontSize="(?:9|10|11|12|13)(?:\.\d+)?"/,
      );
    }
  });

  test('3. removes apologetic evals hero copy across all 8 locales and mounts 5-metric PersonaMetricsExplorer with public fixture transcripts', () => {
    for (const locale of LOCALES) {
      const raw = readRepoFile(`messages/${locale}.json`);
      expect(raw).not.toContain('other libraries win');
      const parsed = JSON.parse(raw) as Record<string, Record<string, string>>;
      expect(parsed.evalsPage?.personaExplorerHeading?.trim().length ?? 0).toBeGreaterThan(10);
      expect(parsed.evalsPage?.personaExplorerIntro?.trim().length ?? 0).toBeGreaterThan(60);
    }

    const en = JSON.parse(readRepoFile('messages/en.json')) as Record<string, Record<string, string>>;
    expect(en.evalsPage?.heroTitle).toBe(
      'Open AI agent memory, persona, and guardrail benchmarks',
    );
    expect(en.metadata?.description).toContain('npm install @framers/agentos');
    expect(en.metadata?.description.length ?? 0).toBeGreaterThanOrEqual(140);
    expect(en.metadata?.description.length ?? 0).toBeLessThanOrEqual(165);

    const explorer = readRepoFile('components/evals/PersonaMetricsExplorer.tsx');
    expect(explorer).toContain('HorizontalScrollStrip');
    expect(explorer).toContain('role="tablist"');
    expect(explorer).toContain('01 Paraphrase Recall (0-Overlap)');
    expect(explorer).toContain('02 Cross-Session & Lexical Recall');
    expect(explorer).toContain('03 SOUL.md Fact Continuity');
    expect(explorer).toContain('04 Character Pressure & Quality');
    expect(explorer).toContain('05 False-Premise Pushback');
    expect(explorer).toContain('Tamsin Rook');
    expect(explorer).toContain('Orrin Vale');
    expect(explorer).toContain('Quillfeather');
    expect(explorer).toContain('Pemberly');
    expect(explorer).toContain('evals_persona_metric_selected');
    expect(explorer).toContain(
      'https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona',
    );
    expect(explorer).toContain(
      'https://github.com/framerslab/agentos-bench/blob/master/tests/helpers/personaFixture.ts',
    );

    const evalsPage = readRepoFile('app/[locale]/evals/page.tsx');
    expect(evalsPage).toContain('<PersonaMetricsExplorer');
  });

  test('4. configures root alias canonicals without /en/ hops or self-redirects, excludes noindex /guards from sitemap, and lists 5 persona metrics in public/llms.txt', () => {
    const aliasShortcuts: ReadonlyArray<[string, string]> = [
      ['app/privacy/page.tsx', '/legal/privacy/'],
      ['app/terms/page.tsx', '/legal/terms/'],
      ['app/cookies/page.tsx', '/legal/cookies/'],
      ['app/security/page.tsx', '/legal/security/'],
    ];

    for (const [fileRel, targetPath] of aliasShortcuts) {
      const src = readRepoFile(fileRel);
      expect(src, `${fileRel} still points to /en/`).not.toContain('/en/');
      expect(src, `${fileRel} missing defaultLocale-free redirect`).toContain(
        `redirect('${targetPath}')`,
      );
      expect(src, `${fileRel} missing noindex metadata`).toContain('index: false');
      expect(src, `${fileRel} missing canonical URL`).toContain(
        `canonical: 'https://agentos.sh${targetPath}'`,
      );
    }

    const canonicalBarePages: ReadonlyArray<string> = [
      'app/about/page.tsx',
      'app/faq/page.tsx',
      'app/legal/privacy/page.tsx',
      'app/legal/terms/page.tsx',
    ];
    for (const fileRel of canonicalBarePages) {
      const src = readRepoFile(fileRel);
      expect(src, `${fileRel} must not self-redirect`).not.toContain('redirect(');
      expect(src, `${fileRel} must render LocaleLayout directly`).toContain('LocaleLayout');
      expect(src, `${fileRel} must forward generateMetadata`).toContain('generateMetadata');
    }

    const sitemapSrc = readRepoFile('app/sitemap.ts');
    expect(sitemapSrc).not.toContain("{ path: '/guards'");
    expect(sitemapSrc).toContain("{ path: '/', lastModified: '2026-12-29' }");
    expect(sitemapSrc).toContain("{ path: '/gmi', lastModified: '2026-12-31' }");
    expect(sitemapSrc).toContain("{ path: '/evals', lastModified: '2026-12-31' }");

    const gmiEvalSrc = readRepoFile('components/evals/GmiVsAgentEvaluator.tsx');
    expect(gmiEvalSrc).not.toMatch(/#070c1b|#050914|#060b18|#0a1126/i);
    expect(gmiEvalSrc).not.toMatch(/\btext-xs\b|text-\[(?:9|10|11|12|13)(?:\.\d+)?px\]/);
    expect(gmiEvalSrc).toContain('HorizontalScrollStrip');
    expect(gmiEvalSrc).toContain('gmi-vs-agent-eval.json');

    const llmsTxt = readRepoFile('public/llms.txt');
    expect(llmsTxt).toContain('https://www.guards.md/');
    expect(llmsTxt).toContain('https://agentos.sh/guards/');
    expect(llmsTxt).toContain('87.8%');
    expect(llmsTxt).toContain('AgentOS 68/100, Mastra 68/100, ElizaOS 62/100, agentmemory (rohitg00) 60/100, Mem0 44/100');
    expect(llmsTxt).toContain('21.7 s');
    expect(llmsTxt).toContain('85.6%');
    expect(llmsTxt).toContain('01 Paraphrase Recall (0-Overlap)');
    expect(llmsTxt).toContain('05 False-Premise Pushback');
    expect(llmsTxt).toContain('tests/helpers/personaFixture.ts');
    expect(llmsTxt).toContain('src/benchmarks/guardrails');

    const explorerSrc = readRepoFile('components/evals/PersonaMetricsExplorer.tsx');
    expect(explorerSrc).toContain("useTranslations('evalsPage')");
    expect(explorerSrc).toContain('id="persona-metrics"');

    const hybridSrc = readRepoFile('components/gmi/GmiHybridPipelineSvg.tsx');
    expect(hybridSrc).toContain("useTranslations('gmiPage')");
    expect(hybridSrc).toContain("t('hybridTracePromptHeading', { tag: '<memory>' })");
    expect(hybridSrc).toContain("t('hybridPauseAria')");

    for (const locale of LOCALES) {
      const parsed = JSON.parse(readRepoFile(`messages/${locale}.json`)) as Record<
        string,
        Record<string, string>
      >;
      expect(parsed.gmiPage?.hybridTracePromptHeading).toContain('{tag}');
      expect(parsed.gmiPage?.hybridTracePromptHeading).not.toContain('<memory>');
    }

    const antiGaslightingTsx = readRepoFile('app/[locale]/anti-gaslighting/page.tsx');
    expect(antiGaslightingTsx).toContain('src/benchmarks/guardrails');
    expect(antiGaslightingTsx).not.toContain('tree/master/src/benchmarks/writeback');
    expect(antiGaslightingTsx).not.toContain('tree/master/src/benchmarks/selectivity');
  });
});
