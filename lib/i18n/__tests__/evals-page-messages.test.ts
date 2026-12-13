import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const LOCALES = ['de', 'en', 'es', 'fr', 'ja', 'ko', 'pt', 'zh'] as const;

type Messages = {
  nav?: Record<string, string>;
  footer?: Record<string, string>;
  benchmarks?: Record<string, string>;
  evalsPage?: Record<string, string>;
};

function loadMessages(locale: string): Messages {
  const file = path.resolve(__dirname, '../../../messages', `${locale}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Messages;
}

const EN_KEYS = Object.keys(loadMessages('en').evalsPage ?? {}).sort();

const FORBIDDEN_PATTERNS = [
  /\bK4m\b/i,
  /\bP1-dense\b/i,
  /\bP4-premise-guard\b/i,
  /\bpersona-premise-04\b/i,
  /\bvendor-lme-01\b/i,
  /\bcal-02\b/i,
  /\byes-man\b/i,
  /\bterm\.social\b/i,
  /\bMemeTV\b/i,
  /\baiwars\b/i,
  /\bWilds\b/i,
];

describe('evalsPage messages and public copy hygiene', () => {
  test.each(LOCALES)('%s holds every evalsPage, nav.evals, and footer.evals key, none empty', (locale) => {
    const data = loadMessages(locale);
    const evals = data.evalsPage ?? {};
    expect(Object.keys(evals).sort()).toEqual(EN_KEYS);
    for (const key of EN_KEYS) {
      expect(evals[key]?.trim().length ?? 0).toBeGreaterThan(0);
    }
    expect(data.nav?.evals?.trim().length ?? 0).toBeGreaterThan(0);
    expect(data.footer?.evals?.trim().length ?? 0).toBeGreaterThan(0);
    expect(data.benchmarks?.ctaEvalsHub?.trim().length ?? 0).toBeGreaterThan(0);
  });

  test.each(LOCALES.filter((locale) => locale !== 'en'))('%s translates heroTitle and heroLead', (locale) => {
    const en = loadMessages('en').evalsPage ?? {};
    const cur = loadMessages(locale).evalsPage ?? {};
    expect(cur.heroTitle).not.toBe(en.heroTitle);
    expect(cur.heroLead).not.toBe(en.heroLead);
  });

  test.each(LOCALES)('%s contains zero internal codes, private product names, or banned phrases', (locale) => {
    const evals = loadMessages(locale).evalsPage ?? {};
    for (const [key, value] of Object.entries(evals)) {
      for (const pattern of FORBIDDEN_PATTERNS) {
        expect(value, `${locale}.evalsPage.${key} matched ${pattern}`).not.toMatch(pattern);
      }
    }
  });
});
