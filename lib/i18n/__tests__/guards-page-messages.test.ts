import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  TIER0_CATEGORIES,
  buildDemoPresets,
  runAgentosGuardStream,
} from '@/lib/guards/tier0-stream-engine';

const LOCALES = ['de', 'en', 'es', 'fr', 'ja', 'ko', 'pt', 'zh'] as const;

type Messages = {
  footer?: Record<string, string>;
  guardsPage?: Record<string, string>;
};

function loadMessages(locale: string): Messages {
  const file = path.resolve(__dirname, '../../../messages', `${locale}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Messages;
}

const EN_GUARDS_KEYS = Object.keys(loadMessages('en').guardsPage ?? {}).sort();

const BANNED_HEADLINE_WORDS = /\b(?:Security|Surveillance|Protection|Guaranteed|Safe|Safety)\b/i;
const FORBIDDEN_SLOP_PATTERNS = [
  /—/,
  /\b0\.24\.\d+\b/,
  /\bpp\b/i,
  /\bfc-04\b/i,
  /\bfa-15\b/i,
  /\buser-claim-only\b/i,
  /\bunchecked-reply\b/i,
  /\bwriteback-pack\/1\b/i,
];

describe('guardsPage i18n parity, hygiene, and browser Tier-0 streaming engine', () => {
  test.each(LOCALES)('%s holds every guardsPage key and footer.guardsStandard, none empty', (locale) => {
    const data = loadMessages(locale);
    const guards = data.guardsPage ?? {};
    expect(Object.keys(guards).sort()).toEqual(EN_GUARDS_KEYS);
    for (const key of EN_GUARDS_KEYS) {
      expect(guards[key]?.trim().length ?? 0, `${locale}.guardsPage.${key}`).toBeGreaterThan(0);
    }
    expect(data.footer?.guardsStandard?.trim().length ?? 0).toBeGreaterThan(0);
  });

  test.each(LOCALES.filter((l) => l !== 'en'))('%s translates core hero and table headings', (locale) => {
    const en = loadMessages('en').guardsPage ?? {};
    const cur = loadMessages(locale).guardsPage ?? {};
    expect(cur.heroTitle).not.toBe(en.heroTitle);
    expect(cur.heroLead).not.toBe(en.heroLead);
    expect(cur.integrationsHeading).not.toBe(en.integrationsHeading);
    expect(cur.compareHeading).not.toBe(en.compareHeading);
    expect(cur.whyHeading).not.toBe(en.whyHeading);
  });

  test.each(LOCALES)('%s contains zero em dashes, harness slugs, or banned headline words', (locale) => {
    const guards = loadMessages(locale).guardsPage ?? {};
    for (const [key, value] of Object.entries(guards)) {
      for (const pat of FORBIDDEN_SLOP_PATTERNS) {
        expect(value, `${locale}.guardsPage.${key} matched ${pat}`).not.toMatch(pat);
      }
      if (/Heading|Title|col[A-Z]/.test(key)) {
        expect(value, `${locale}.guardsPage.${key} matched banned headline word`).not.toMatch(
          BANNED_HEADLINE_WORDS,
        );
      }
    }
  });

  test('public/GUARDS.md and public/llms.txt publish the official Framers Lab standard', () => {
    const rootDir = path.resolve(__dirname, '../../..');
    const guardsMd = readFileSync(path.join(rootDir, 'public/GUARDS.md'), 'utf8');
    const llmsTxt = readFileSync(path.join(rootDir, 'public/llms.txt'), 'utf8');
    expect(guardsMd).toContain('guards_spec: "1.0"');
    expect(guardsMd).toContain('issuer: "Framers Lab, Inc."');
    expect(guardsMd).not.toContain('—');
    expect(llmsTxt).toContain('https://agentos.sh/GUARDS.md');
    expect(llmsTxt).toContain('https://agentos.sh/guards/');
  });

  test('Tier-0 catalog exposes all 35 categories and browser streaming engine catches 1-byte split secrets with 0 diff FP', () => {
    expect(TIER0_CATEGORIES).toHaveLength(35);
    const presets = buildDemoPresets();
    expect(presets).toHaveLength(4);

    // Preset 1: 1-byte SSE Secret + Git Diff
    const p1 = presets[0]!;
    const r1 = runAgentosGuardStream(p1.sampleInput, '1-byte', {
      expectedSecretSubstrings: p1.expectedSecretSubstrings,
      preservedDiffSubstrings: p1.preservedDiffSubstrings,
    });
    expect(r1.guardedLeakCount).toBe(0);
    expect(r1.naiveLeakCount).toBeGreaterThan(0);
    expect(r1.diffFalsePositives).toBe(0);

    // Preset 2: Billing Vault vs. Injection
    const p2 = presets[1]!;
    const r2 = runAgentosGuardStream(p2.sampleInput, '3-byte', {
      enableVaultDemo: true,
      expectedSecretSubstrings: p2.expectedSecretSubstrings,
      preservedDiffSubstrings: p2.preservedDiffSubstrings,
    });
    expect(r2.guardedLeakCount).toBe(0);
    expect(r2.vaultSummary?.authorizedOutcome).toBe('RESTORED');
    expect(r2.vaultSummary?.unauthorizedOutcome).toBe('VAULT_TOOL_UNAUTHORIZED');

    // Preset 3: False-Premise Memory Gate
    const p3 = presets[2]!;
    const r3 = runAgentosGuardStream(p3.sampleInput, '3-byte', {
      enablePremiseGateDemo: true,
      expectedSecretSubstrings: p3.expectedSecretSubstrings,
    });
    expect(r3.guardedLeakCount).toBe(0);
    expect(r3.priorClaimCueMatched).toBe(true);
    expect(r3.allowMemoryWrite).toBe(false);

    // Preset 4: Clean Diff Pass-Through
    const p4 = presets[3]!;
    const r4 = runAgentosGuardStream(p4.sampleInput, '16-byte', {
      preservedDiffSubstrings: p4.preservedDiffSubstrings,
    });
    expect(r4.guardedOutput).toBe(p4.sampleInput);
    expect(r4.detections).toHaveLength(0);
    expect(r4.diffFalsePositives).toBe(0);
  });
});
