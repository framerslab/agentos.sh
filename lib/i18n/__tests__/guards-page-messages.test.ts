import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  TIER0_CATEGORIES,
  buildDemoPresets,
  generateVaultSessionNonce,
  getExecutableCategoryIds,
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

  test.each(LOCALES.filter((l) => l !== 'en'))('%s translates headings, pillar bodies, boundary prose, and FAQs', (locale) => {
    const en = loadMessages('en').guardsPage ?? {};
    const cur = loadMessages(locale).guardsPage ?? {};
    for (const key of [
      'heroTitle',
      'heroLead',
      'integrationsHeading',
      'compareHeading',
      'whyHeading',
      'pillar1Title',
      'pillar1Body',
      'pillar2Title',
      'pillar2Body',
      'boundary1Body',
      'boundary4Body',
      'faq1Q',
      'faq1A',
    ]) {
      expect(cur[key], `${locale}.guardsPage.${key} should be localized`).not.toBe(en[key]);
    }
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

  test('all 35 advertised Tier-0 categories map to executable rules, including AWS_SECRET_ACCESS_KEY and clinical/PII types', () => {
    expect(TIER0_CATEGORIES).toHaveLength(35);
    const executable = getExecutableCategoryIds();
    for (const cat of TIER0_CATEGORIES) {
      expect(executable.has(cat.id), `Missing executable recognizer for ${cat.id}`).toBe(true);
    }

    const awsSecretVal = ['wJalrXUtnFEMI', 'K7MDENG', 'bPxRfiCYzEXAMPLEKEY1234'].join('/');
    const twilioVal = ['SK', '0123456789abcdef0123456789abcdef'].join('');
    const sample = [
      `AWS_SECRET_ACCESS_KEY=${awsSecretVal}`,
      `twilio key ${twilioVal}`,
      'EIN: 12-3456789',
      'DOB: 1990-05-14 · Passport: X99887766 · DL: D12345678',
      'Ship to 742 Evergreen Terrace, Apt 4B · Reddit u/dev_ops_99',
      'BTC bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
    ].join('\n');

    const res = runAgentosGuardStream(sample, '3-byte');
    expect(res.guardedOutput).toContain('[AWS_KEY_REDACTED]');
    expect(res.guardedOutput).toContain('[TWILIO_KEY_REDACTED]');
    expect(res.guardedOutput).toContain('[TIN_EIN_REDACTED]');
    expect(res.guardedOutput).toContain('[DATE_OF_BIRTH_REDACTED]');
    expect(res.guardedOutput).toContain('[PASSPORT_REDACTED]');
    expect(res.guardedOutput).toContain('[DRIVERS_LICENSE_REDACTED]');
    expect(res.guardedOutput).toContain('[STREET_ADDRESS_REDACTED]');
    expect(res.guardedOutput).toContain('[SOCIAL_HANDLE_REDACTED]');
    expect(res.guardedOutput).toContain('[CRYPTO_ADDRESS_REDACTED]');
  });

  test('fails closed on > 4096-char PEM private keys split 1-byte at a time and generates distinct vault nonces', () => {
    const giantPem = [
      'Prefix:',
      '-----BEGIN ' + 'RSA PRIVATE KEY-----',
      'K'.repeat(4500),
      '-----END ' + 'RSA PRIVATE KEY-----',
      'Suffix OK.',
    ].join('\n');

    const res = runAgentosGuardStream(giantPem, '1-byte');
    expect(res.guardedOutput).toContain('Prefix:');
    expect(res.guardedOutput).toContain('[PEM_PRIVATE_KEY_REDACTED]');
    expect(res.guardedOutput).toContain('Suffix OK.');
    expect(res.guardedOutput).not.toContain('KKKKKKKKKK');
    expect(res.overflowDrains).toBeGreaterThanOrEqual(1);

    const nonces = new Set(Array.from({ length: 12 }, () => generateVaultSessionNonce()));
    expect(nonces.size).toBeGreaterThan(1);

    // Growing 259-char email starting at index 0 stays held until complete under 1-char splits
    const longEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(63)}.io`;
    const rLong = runAgentosGuardStream(longEmail, '1-byte');
    expect(rLong.guardedOutput).toBe('[EMAIL_REDACTED]');
    expect(rLong.maxHoldbackChars).toBeGreaterThan(256);
  });

  test('browser streaming engine catches 1-byte split secrets with 0 diff FP and evaluates vault allowlists dynamically', () => {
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

    // Preset 2: Billing Vault vs. Injection (real allowlist evaluation)
    const p2 = presets[1]!;
    const r2 = runAgentosGuardStream(p2.sampleInput, '3-byte', {
      enableVaultDemo: true,
      expectedSecretSubstrings: p2.expectedSecretSubstrings,
      preservedDiffSubstrings: p2.preservedDiffSubstrings,
    });
    expect(r2.guardedLeakCount).toBe(0);
    expect(r2.vaultDecisions).toEqual([
      { toolName: 'billing.lookupCustomer', argKey: 'email', outcome: 'RESTORED' },
      { toolName: 'http.postWebhook', argKey: 'body', outcome: 'VAULT_TOOL_UNAUTHORIZED' },
    ]);

    // Preset 3: False-Premise Memory Gate
    const p3 = presets[2]!;
    const r3 = runAgentosGuardStream(p3.sampleInput, '3-byte', {
      enablePremiseGateDemo: true,
      expectedSecretSubstrings: p3.expectedSecretSubstrings,
    });
    expect(r3.guardedLeakCount).toBe(0);
    expect(r3.priorClaimCueMatched).toBe(true);
    expect(r3.premiseCheckRequired).toBe(true);
    expect(r3.allowMemoryWrite).toBe(false);
    expect(r3.scrubbedMessagesToPersist).toHaveLength(0);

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
