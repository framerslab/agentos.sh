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
});
