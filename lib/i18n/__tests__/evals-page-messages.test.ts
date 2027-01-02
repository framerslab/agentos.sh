import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { LOCOMO_VENDOR_ROWS } from '../../data/benchmarks';

const LOCALES = ['de', 'en', 'es', 'fr', 'ja', 'ko', 'pt', 'zh'] as const;

type Messages = {
  nav?: Record<string, string>;
  footer?: Record<string, string>;
  benchmarks?: Record<string, string>;
  evalsPage?: Record<string, string>;
  antiGaslightingPage?: Record<string, string>;
};

function loadMessages(locale: string): Messages {
  const file = path.resolve(__dirname, '../../../messages', `${locale}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Messages;
}

const EN_BENCHMARKS_KEYS = Object.keys(loadMessages('en').benchmarks ?? {}).sort();
const EN_EVALS_KEYS = Object.keys(loadMessages('en').evalsPage ?? {}).sort();
const EN_GUARDRAIL_KEYS = Object.keys(loadMessages('en').antiGaslightingPage ?? {}).sort();

const FORBIDDEN_PATTERNS = [
  /\bK4m\b/i,
  /\bK4m-hybrid-rerank\b/i,
  /\bgmi-lme500-sol-01\b/i,
  /\blme500-cohere-astra-01\b/i,
  /\blme500-cohere-sol-01\b/i,
  /\bR-cohere\b/i,
  /\bP1-dense\b/i,
  /\bP4-premise-guard\b/i,
  /\bP4\b/i,
  /\bV-mastra\b/i,
  /\bV-elizaos\b/i,
  /\bV-mem0\b/i,
  /\bpersona-premise-04\b/i,
  /\bpersona-premise-05\b/i,
  /\bpersona-premise-06\b/i,
  /\bselectivity-04\b/i,
  /\bpersona-vendors-01\b/i,
  /\bvendor-lme-01\b/i,
  /\bcal-02\b/i,
  /\byes-man\b/i,
  /\bterm\.social\b/i,
  /\bMemeTV\b/i,
  /\baiwars\b/i,
  /\bWilds\b/i,
  /\bpp\b/i,
  /elizaos\.ai/i,
  /recalledEvidence/,
  /remain unmeasured/i,
];

describe('evalsPage, benchmarks, and antiGaslightingPage messages and public copy hygiene', () => {
  test.each(LOCALES)('%s holds every benchmarks, evalsPage, antiGaslightingPage, nav, and footer key, none empty', (locale) => {
    const data = loadMessages(locale);
    const benchmarks = data.benchmarks ?? {};
    const evals = data.evalsPage ?? {};
    const guardrail = data.antiGaslightingPage ?? {};
    expect(Object.keys(benchmarks).sort()).toEqual(EN_BENCHMARKS_KEYS);
    expect(Object.keys(evals).sort()).toEqual(EN_EVALS_KEYS);
    expect(Object.keys(guardrail).sort()).toEqual(EN_GUARDRAIL_KEYS);
    for (const key of EN_BENCHMARKS_KEYS) {
      expect(benchmarks[key]?.trim().length ?? 0).toBeGreaterThan(0);
    }
    for (const key of EN_EVALS_KEYS) {
      expect(evals[key]?.trim().length ?? 0).toBeGreaterThan(0);
    }
    for (const key of EN_GUARDRAIL_KEYS) {
      expect(guardrail[key]?.trim().length ?? 0).toBeGreaterThan(0);
    }
    expect(data.nav?.evals?.trim().length ?? 0).toBeGreaterThan(0);
    expect(data.nav?.guardrails?.trim().length ?? 0).toBeGreaterThan(0);
    expect(data.footer?.evals?.trim().length ?? 0).toBeGreaterThan(0);
    expect(data.footer?.antiGaslighting?.trim().length ?? 0).toBeGreaterThan(0);
    expect(data.benchmarks?.ctaEvalsHub?.trim().length ?? 0).toBeGreaterThan(0);
  });

  test.each(LOCALES)('%s matches the LoCoMo table to the five chart systems', (locale) => {
    const messages = loadMessages(locale).evalsPage ?? {};
    // A whole figure, so that 129.2 s does not pass for 29.2 s.
    const expectFigure = (text: string | undefined, figure: string) =>
      expect(text?.replaceAll(',', '')).toMatch(
        new RegExp(`(?<![\\d.])${figure.replaceAll('.', '\\.')}(?![\\d])`),
      );
    for (const row of LOCOMO_VENDOR_ROWS) {
      const key = row.messageKey;
      expect(messages[`${key}System`]).toContain(row.library);
      expect(messages[`${key}System`]).toContain(row.version);
      expectFigure(messages[`${key}Ingest`], `${row.loadSeconds.toFixed(1)} s`);
      expectFigure(messages[`${key}SpeedCost`], `${row.medianQueryMs} ms`);
      expectFigure(messages[`${key}SpeedCost`], row.costPerQuestionUsd.toFixed(4));
      expectFigure(messages[`${key}Note`], row.costPerCorrectUsd.toFixed(4));
      if ('exactMcNemarP' in row) {
        expectFigure(
          messages[`${key}Note`],
          row.exactMcNemarP < 0.001 ? 'p < 0.001' : `p = ${row.exactMcNemarP.toFixed(3)}`,
        );
      }
    }
  });

  test.each(LOCALES.filter((locale) => locale !== 'en'))('%s translates heroTitle, heroLead, and lme500Heading on evals pages', (locale) => {
    const enData = loadMessages('en');
    const curData = loadMessages(locale);
    expect(curData.evalsPage?.heroTitle).not.toBe(enData.evalsPage?.heroTitle);
    expect(curData.evalsPage?.heroLead).not.toBe(enData.evalsPage?.heroLead);
    expect(curData.evalsPage?.lme500Heading).not.toBe(enData.evalsPage?.lme500Heading);
    expect(curData.antiGaslightingPage?.heroTitle).not.toBe(enData.antiGaslightingPage?.heroTitle);
    expect(curData.antiGaslightingPage?.heroLead).not.toBe(enData.antiGaslightingPage?.heroLead);
  });

  test.each(LOCALES)('%s includes the N=500 87.8% gpt-6.3-astra, 86.4% gpt-6.2-sol, 84.4% un-reranked, and 74.2% Agentic GMI figures', (locale) => {
    const data = loadMessages(locale);
    expect(data.benchmarks?.chartLead?.trim().length ?? 0).toBeGreaterThan(40);
    expect(data.benchmarks?.highlightSCi).toContain('87.8%');
    expect(data.benchmarks?.highlightSCi).toContain('86.4%');
    expect(data.benchmarks?.highlightSCi).toContain('84.4%');
    expect(data.benchmarks?.highlightSCi).toContain('84.2%');
    expect(data.evalsPage?.lme500Lead).toContain('87.8%');
    expect(data.evalsPage?.lme500Lead).toContain('86.4%');
    expect(data.evalsPage?.lme500Lead).toContain('84.4%');
    expect(data.evalsPage?.lme500Lead).toContain('74.2%');
  });

  test.each(LOCALES)('%s contains zero internal codes, private product names, or banned phrases', (locale) => {
    const data = loadMessages(locale);
    for (const ns of ['benchmarks', 'evalsPage', 'antiGaslightingPage'] as const) {
      const entries = data[ns] ?? {};
      for (const [key, value] of Object.entries(entries)) {
        for (const pattern of FORBIDDEN_PATTERNS) {
          expect(value, `${locale}.${ns}.${key} matched ${pattern}`).not.toMatch(pattern);
        }
      }
    }
  });

  test('flagship 3-panel SVG, Pareto scatter SVG, result receipts, and primary citations are wired cleanly', () => {
    const rootDir = path.resolve(__dirname, '../../..');
    const flagshipSvg = readFileSync(
      path.join(rootDir, 'public/blog/visuals/agentos-flagship-comparison.svg'),
      'utf8',
    );
    const paretoSvg = readFileSync(
      path.join(rootDir, 'public/blog/visuals/longmemeval-pareto-scatter.svg'),
      'utf8',
    );
    const benchmarksTsx = readFileSync(
      path.join(rootDir, 'components/sections/benchmarks-section.tsx'),
      'utf8',
    );
    const evalsPageTsx = readFileSync(
      path.join(rootDir, 'app/[locale]/evals/page.tsx'),
      'utf8',
    );
    const evalsTabsTsx = readFileSync(
      path.join(rootDir, 'components/evals/EvalsSuiteTabs.tsx'),
      'utf8',
    );
    const antiGaslightingTsx = readFileSync(
      path.join(rootDir, 'app/[locale]/anti-gaslighting/page.tsx'),
      'utf8',
    );

    expect(flagshipSvg).toContain('viewBox="0 0 1120 640"');
    expect(paretoSvg).toContain('viewBox="0 0 760 530"');

    for (const [label, content] of [
      ['agentos-flagship-comparison.svg', flagshipSvg],
      ['longmemeval-pareto-scatter.svg', paretoSvg],
      ['benchmarks-section.tsx', benchmarksTsx],
      ['evals/page.tsx', evalsPageTsx],
      ['EvalsSuiteTabs.tsx', evalsTabsTsx],
      ['anti-gaslighting/page.tsx', antiGaslightingTsx],
    ] as const) {
      for (const pattern of FORBIDDEN_PATTERNS) {
        expect(content, `${label} matched ${pattern}`).not.toMatch(pattern);
      }
    }

    expect(benchmarksTsx).toContain('/blog/visuals/agentos-flagship-comparison.svg');
    expect(benchmarksTsx).toContain('[80.7%, 87.1%]');
    expect(benchmarksTsx).not.toContain('blob/master/vendors/emergence-simple-fast/');
    expect(benchmarksTsx).toContain('Zep Table 2 (arXiv:2501.13956)');
    expect(benchmarksTsx).toContain('https://arxiv.org/abs/2410.10813');
    expect(benchmarksTsx).toContain('https://arxiv.org/abs/2501.13956');
    expect(benchmarksTsx).toContain('https://arxiv.org/abs/2504.19413');
    expect(benchmarksTsx).toContain('https://mastra.ai/research/observational-memory');
    expect(benchmarksTsx).toContain(
      'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
    );
    expect(benchmarksTsx).toContain(
      'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json',
    );

    expect(evalsPageTsx).toContain('MultiAxisComparisonChart');
    for (const receipt of [
      'longmemeval-s-n500-single-reader.json',
      'longmemeval-s-unseen-vendor-head2head.json',
      'locomo-vendor-head2head.json',
      'persona-vendor-anti-gaslighting-head2head.json',
      'cross-library-premise-guard.json',
      'persona-anti-gaslighting-ablation.json',
      'dense-rag-vs-guarded-gmi.json',
      'false-premise-selectivity-64.json',
      'writeback-session3-causal.json',
    ]) {
      expect(evalsPageTsx).toContain(`results/2026-12/${receipt}`);
      expect(evalsTabsTsx).toContain(`results/2026-12/${receipt}`);
    }

    for (const receipt of [
      'persona-vendor-anti-gaslighting-head2head.json',
      'writeback-session3-causal.json',
      'persona-anti-gaslighting-ablation.json',
      'dense-rag-vs-guarded-gmi.json',
      'false-premise-selectivity-64.json',
    ]) {
      expect(antiGaslightingTsx).toContain(`results/2026-12/${receipt}`);
    }
    expect(antiGaslightingTsx).toContain('DropIntoYourStackTabs');
    expect(antiGaslightingTsx).toContain('evidenceCase1Intro');
    expect(antiGaslightingTsx).toContain('evidenceCase2Intro');
    expect(antiGaslightingTsx).toContain(
      'https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts',
    );
    expect(evalsPageTsx).toContain(
      'https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts',
    );
  });

  test.each(LOCALES)('%s introduces evidence cases in plain human prose without fixture codes or semver soup', (locale) => {
    const data = loadMessages(locale);
    expect(data.antiGaslightingPage?.evidenceCase1Intro?.trim().length ?? 0).toBeGreaterThan(80);
    expect(data.antiGaslightingPage?.evidenceCase2Intro?.trim().length ?? 0).toBeGreaterThan(80);
    expect(data.antiGaslightingPage?.evidenceHeading).not.toContain('writeback-session3-causal.json');

    const jargonPatterns = [
      /\bfc-\d+\b/i,
      /\bfa-\d+\b/i,
      /\btc-\d+\b/i,
      /\buser-claim-only\b/i,
      /\bunchecked-reply\b/i,
      /\bverified-reply\b/i,
      /\bwriteback-pack\/1\b/i,
      /\bselectivity-pack\/1\b/i,
      /\bpersona-pack\/1\b/i,
      /\b0\.24\.\d+\b/,
    ];
    for (const ns of ['benchmarks', 'evalsPage', 'antiGaslightingPage'] as const) {
      for (const [key, value] of Object.entries(data[ns] ?? {})) {
        for (const pattern of jargonPatterns) {
          expect(value, `${locale}.${ns}.${key} matched ${pattern}`).not.toMatch(pattern);
        }
      }
    }
  });

  test('enforces matched-model cross-library charts/tables, verified mean latencies, and 3-axis affect primary DOIs', () => {
    const rootDir = path.resolve(__dirname, '../../..');

    for (const svgRel of [
      'public/blog/visuals/agentos-flagship-comparison.svg',
      'public/blog/visuals/agentos-flagship-comparison-light.svg',
      'public/blog/visuals/longmemeval-pareto-scatter.svg',
      'public/blog/visuals/longmemeval-pareto-scatter-light.svg',
      'public/blog/visuals/longmemeval-speed-race.svg',
      'public/blog/visuals/longmemeval-speed-race-light.svg',
    ]) {
      const svg = readFileSync(path.join(rootDir, svgRel), 'utf8');
      expect(svg, `${svgRel} mixed gpt-6.3-astra into cross-library graphic`).not.toContain(
        'gpt-6.3-astra',
      );
      expect(svg, `${svgRel} mixed gpt-6.2-sol into cross-library graphic`).not.toContain(
        'gpt-6.2-sol',
      );
    }

    const benchmarksTsx = readFileSync(
      path.join(rootDir, 'components/sections/benchmarks-section.tsx'),
      'utf8',
    );
    const matchedLmeBlock =
      benchmarksTsx.split('const LONGMEMEVAL_S_ROWS')[1]?.split('const AGENTOS_LME_READER_ABLATION_ROWS')[0] ??
      '';
    expect(matchedLmeBlock.length).toBeGreaterThan(200);
    expect(matchedLmeBlock).toContain("readerModel: 'gpt-4o'");
    expect(matchedLmeBlock).not.toContain('gpt-6.3-astra');
    expect(matchedLmeBlock).not.toContain('gpt-6.2-sol');
    expect(benchmarksTsx).toContain("t('lmeMatchedHeading')");
    expect(benchmarksTsx).toContain("t('lmeAblationsHeading')");
    expect(loadMessages('en').benchmarks?.lmeAblationsHeading).toContain('AgentOS Reader-Model');

    const evalsTsx = readFileSync(path.join(rootDir, 'app/[locale]/evals/page.tsx'), 'utf8');
    const matchedUnseenBlock =
      evalsTsx.split('const COMPETITOR_LME_ROWS')[1]?.split('const AGENTOS_UNSEEN_ABLATION_ROWS')[0] ??
      '';
    expect(matchedUnseenBlock.length).toBeGreaterThan(200);
    expect(matchedUnseenBlock).toContain('gpt-4o-mini');
    expect(matchedUnseenBlock).not.toContain('gpt-6.2-sol');
    expect(evalsTsx).toContain("t('compMiniFootnote')");
    expect(evalsTsx).toContain("t('compAblationHeading')");
    expect(evalsTsx).toContain("t('compCostFootnote')");

    for (const rel of [
      'lib/data/benchmarks.ts',
      'app/[locale]/evals/page.tsx',
      'public/llms.txt',
      'README.md',
    ]) {
      const src = readFileSync(path.join(rootDir, rel), 'utf8');
      expect(src, `${rel} retained stale 3.51s percentile`).not.toMatch(/3\.51\s*s/);
      expect(src, `${rel} retained undercounted $0.00087 spend`).not.toContain('$0.00087');
      expect(src, `${rel} retained 3.9x spend claim`).not.toMatch(/3\.9x/);
      expect(src, `${rel} retained stale 1.42s percentile`).not.toMatch(/1\.42\s*s/);
    }

    const gmiTsx = readFileSync(path.join(rootDir, 'app/[locale]/gmi/page.tsx'), 'utf8');
    const switchboardTsx = readFileSync(
      path.join(rootDir, 'components/visuals/GmiArchitectureSwitchboard.tsx'),
      'utf8',
    );
    const faqTsx = readFileSync(path.join(rootDir, 'app/[locale]/faq/page.tsx'), 'utf8');
    const marsBlog = readFileSync(
      path.join(rootDir, 'content/blog/inside-mars-genesis-ai-colony-simulation.md'),
      'utf8',
    );

    expect(gmiTsx).not.toContain('PAD affective mood');
    expect(gmiTsx).toContain('3-axis affect (valence, activation, assertiveness)');
    expect(gmiTsx).toContain("t('researchAffectTitle')");
    expect(gmiTsx).toContain("t('researchAffectNote')");
    expect(gmiTsx).toContain('https://doi.org/10.1016/0092-6566(77)90037-X');
    expect(gmiTsx).toContain('https://doi.org/10.1177/1088868306294907');

    expect(switchboardTsx).not.toContain('SOUL.md + PAD mood');
    expect(switchboardTsx).toContain('SOUL.md + 3-axis affect');

    expect(faqTsx).toContain("'mehrabianRussell'");
    expect(faqTsx).not.toContain("'(Mehrabian & Russell, 1974)'");
    expect(faqTsx).toContain("'(Russell & Mehrabian, 1977)'");
    expect(faqTsx).toContain('technical.affectiveState.question');

    for (const locale of LOCALES) {
      const rawJson = JSON.parse(
        readFileSync(path.join(rootDir, 'messages', `${locale}.json`), 'utf8'),
      ) as {
        faq?: {
          technical?: { affectiveState?: { answer?: string } };
          references?: { papers?: { mehrabianRussell?: { detail?: string } } };
        };
        gmiPage?: Record<string, string>;
        evalsPage?: Record<string, string>;
      };
      for (const [label, str] of [
        ['faq.technical.affectiveState.answer', rawJson.faq?.technical?.affectiveState?.answer],
        [
          'faq.references.papers.mehrabianRussell.detail',
          rawJson.faq?.references?.papers?.mehrabianRussell?.detail,
        ],
        ['gmiPage.researchAffectNote', rawJson.gmiPage?.researchAffectNote],
      ] as const) {
        expect(str, `${locale}.${label} missing ICU-quoted PADState braces`).toContain(
          "'{ valence, arousal, dominance }'",
        );
      }
      expect(rawJson.evalsPage?.visualSpeedRaceAlt).toContain('30');
      expect(rawJson.evalsPage?.compMiniFootnote?.startsWith('*')).toBe(true);
      expect(rawJson.evalsPage?.compCostFootnote?.startsWith('†')).toBe(true);
    }

    expect(marsBlog).not.toContain('en.wikipedia.org/wiki/PAD_emotional_state_model');
    expect(marsBlog).toContain('https://doi.org/10.1016/0092-6566(77)90037-X');
    expect(marsBlog).toContain('https://doi.org/10.1177/1088868306294907');
  });

  test('removes startup-program backedBy mentions and documents Hybrid Recall architecture, dense default, and opt-in config', () => {
    const rootDir = path.resolve(__dirname, '../../..');
    const aboutTsx = readFileSync(path.join(rootDir, 'app/[locale]/about/page.tsx'), 'utf8');
    expect(aboutTsx).not.toMatch(/Startup programs|NVIDIA Inception|Deepgram Startup/i);

    const evalsTsx = readFileSync(path.join(rootDir, 'app/[locale]/evals/page.tsx'), 'utf8');
    const benchmarksTsx = readFileSync(
      path.join(rootDir, 'components/sections/benchmarks-section.tsx'),
      'utf8',
    );
    const benchmarksData = readFileSync(path.join(rootDir, 'lib/data/benchmarks.ts'), 'utf8');

    expect(benchmarksData).toContain('HYBRID_RECALL_CONFIG_SNIPPET');
    expect(benchmarksData).toContain("retrieval: 'hybrid'");
    expect(benchmarksData).toContain('neighborExpansion: {}');
    expect(benchmarksData).toContain("model: 'Xenova/ms-marco-MiniLM-L-6-v2'");

    for (const [label, src] of [
      ['evals/page.tsx', evalsTsx],
      ['benchmarks-section.tsx', benchmarksTsx],
    ] as const) {
      expect(src, `${label} missing CodeSnippet`).toContain('<CodeSnippet');
      expect(src, `${label} missing HYBRID_RECALL_CONFIG_SNIPPET`).toContain(
        'HYBRID_RECALL_CONFIG_SNIPPET',
      );
      expect(src, `${label} missing hybridRecallHeading`).toContain("t('hybridRecallHeading')");
      expect(src, `${label} missing hybridRecallArchitecture`).toContain(
        "t('hybridRecallArchitecture')",
      );
      expect(src, `${label} missing hybridRecallDefaults`).toContain("t('hybridRecallDefaults')");
    }

    for (const locale of LOCALES) {
      const data = loadMessages(locale);
      expect(data.footer?.backedBy).toBeUndefined();
      for (const ns of ['benchmarks', 'evalsPage'] as const) {
        expect(data[ns]?.hybridRecallHeading).toContain('Hybrid Recall');
        expect(data[ns]?.hybridRecallArchitecture).toContain('RRF');
        expect(data[ns]?.hybridRecallDefaults).toContain("retrieval: 'dense'");
        expect(data[ns]?.hybridRecallDefaults).toContain("retrieval: 'hybrid'");
      }
    }
  });
});
