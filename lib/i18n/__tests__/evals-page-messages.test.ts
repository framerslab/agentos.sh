import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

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
  /\bP1-dense\b/i,
  /\bP4-premise-guard\b/i,
  /\bP4\b/i,
  /\bpersona-premise-04\b/i,
  /\bvendor-lme-01\b/i,
  /\bcal-02\b/i,
  /\byes-man\b/i,
  /\bterm\.social\b/i,
  /\bMemeTV\b/i,
  /\baiwars\b/i,
  /\bWilds\b/i,
  /\bpp\b/i,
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

  test.each(LOCALES.filter((locale) => locale !== 'en'))('%s translates heroTitle, heroLead, and lme500Heading on evals pages', (locale) => {
    const enData = loadMessages('en');
    const curData = loadMessages(locale);
    expect(curData.evalsPage?.heroTitle).not.toBe(enData.evalsPage?.heroTitle);
    expect(curData.evalsPage?.heroLead).not.toBe(enData.evalsPage?.heroLead);
    expect(curData.evalsPage?.lme500Heading).not.toBe(enData.evalsPage?.lme500Heading);
    expect(curData.antiGaslightingPage?.heroTitle).not.toBe(enData.antiGaslightingPage?.heroTitle);
    expect(curData.antiGaslightingPage?.heroLead).not.toBe(enData.antiGaslightingPage?.heroLead);
  });

  test.each(LOCALES)('%s includes the N=500 84.4% single-reader gpt-6.2-sol and 74.2% Agentic GMI figures', (locale) => {
    const data = loadMessages(locale);
    expect(data.benchmarks?.subtitle).toContain('84.4%');
    expect(data.benchmarks?.subtitle).toContain('74.2%');
    expect(data.benchmarks?.highlightSCi).toContain('84.4%');
    expect(data.benchmarks?.highlightSCi).toContain('84.2%');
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
});
