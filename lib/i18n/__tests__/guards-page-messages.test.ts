import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  TIER0_CATEGORIES,
  buildDemoPresets,
  generateVaultSessionNonce,
  getExecutableCategoryIds,
  parseEditableGuardsPolicy,
  runAgentosGuardStream,
  runRandomCutEquivalence,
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
    expect(guards.heroTitle).toBe('GUARDS.md');
    expect(guards.breadcrumbCurrent).toBe('GUARDS.md');
    expect(data.footer?.guardsStandard?.trim().length ?? 0).toBeGreaterThan(0);
  });

  test.each(LOCALES.filter((l) => l !== 'en'))('%s translates section headings, leads, and reference rows', (locale) => {
    const en = loadMessages('en').guardsPage ?? {};
    const cur = loadMessages(locale).guardsPage ?? {};
    for (const key of [
      'metaTitle',
      'heroLead',
      'boundariesHeading',
      'liveHeading',
      'editedScoringHint',
      'policyLabel',
      'matchedHeading',
      'implementationsHeading',
      'examplesHeading',
      'specHeading',
      'refRawLabel',
      'refSpecLabel',
      'refStreamBenchLabel',
      'refPremiseBenchLabel',
      'refDocsLabel',
      'stewardLine',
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

  test('public/GUARDS.md, sites/guards-md/GUARDS.md, and public/llms.txt publish the clean agnostic template', () => {
    const rootDir = path.resolve(__dirname, '../../..');
    const guardsMd = readFileSync(path.join(rootDir, 'public/GUARDS.md'), 'utf8');
    const siteGuardsMd = readFileSync(path.join(rootDir, 'sites/guards-md/GUARDS.md'), 'utf8');
    const llmsTxt = readFileSync(path.join(rootDir, 'public/llms.txt'), 'utf8');
    expect(guardsMd).toContain('guards_spec: "1.0"');
    expect(guardsMd).not.toContain('issuer:');
    expect(guardsMd).not.toContain('—');
    expect(siteGuardsMd).toBe(guardsMd);
    expect(llmsTxt).toContain('https://agentos.sh/GUARDS.md');
    expect(llmsTxt).toMatch(/https:\/\/(?:www\.)?guards\.md\//);

    const catalogJson = JSON.parse(readFileSync(path.join(rootDir, 'sites/guards-md/catalog.json'), 'utf8'));
    const appJsRaw = readFileSync(path.join(rootDir, 'sites/guards-md/app.js'), 'utf8');
    const indexHtmlRaw = readFileSync(path.join(rootDir, 'sites/guards-md/index.html'), 'utf8');

    expect(catalogJson.eligibility_policy.applies_to).toBe('packages');
    expect(catalogJson.eligibility_policy.conformance_vectors_required).toBe(46);
    expect(catalogJson.complementary_tools_policy.applies_to).toBe('complementary_tools');
    expect(catalogJson.packages).toHaveLength(17);
    for (const pkg of catalogJson.packages) {
      expect(pkg.open_source).toBe(true);
      expect(pkg.requires_signup).toBe(false);
      expect(pkg.status).toBe('approved');
      expect(catalogJson.eligibility_policy.accepted_licenses).toContain(pkg.license);
      expect(pkg.download_url).toMatch(/^https:\/\//);
      expect(appJsRaw).toContain(pkg.download_url);
      expect(indexHtmlRaw).toContain(pkg.download_url);
    }

    expect(catalogJson.complementary_tools).toHaveLength(7);
    for (const tool of catalogJson.complementary_tools) {
      expect(tool.open_source).toBe(true);
      expect(tool.requires_signup).toBe(false);
      expect(tool.parses_guards_md_natively).toBe(false);
      expect(catalogJson.complementary_tools_policy.accepted_licenses).toContain(tool.license);
      expect(tool.download_url).toMatch(/^https:\/\//);
      const displayTitle = `${tool.name} ${tool.version}`;
      const htmlEscapedCmd = String(tool.pairing_command)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      expect(appJsRaw).toContain(tool.id);
      expect(appJsRaw).toContain(displayTitle);
      expect(appJsRaw).toContain(`license: '${tool.license}'`);
      expect(appJsRaw).toContain(tool.adjacent_layer);
      expect(appJsRaw).toContain(tool.download_url);
      expect(appJsRaw).toContain(tool.pairing_command);
      expect(indexHtmlRaw).toContain(`comp-cmd-${tool.id}`);
      expect(indexHtmlRaw).toContain(displayTitle);
      expect(indexHtmlRaw).toContain(tool.license);
      expect(indexHtmlRaw).toContain(tool.adjacent_layer);
      expect(indexHtmlRaw).toContain(tool.download_url);
      expect(indexHtmlRaw).toContain(htmlEscapedCmd);
    }

    const faviconSvg = readFileSync(path.join(rootDir, 'sites/guards-md/favicon.svg'), 'utf8');
    expect(faviconSvg).toContain('prefers-color-scheme: dark');
    expect(faviconSvg).toContain('fill="#15854E"');
    const logoSvg = readFileSync(path.join(rootDir, 'sites/guards-md/logo.svg'), 'utf8');
    expect(logoSvg).toContain('fill="#15854E"');

    for (const jsRel of [
      'sites/guards-md/theme-init.js',
      'sites/guards-md/app.js',
      'sites/guards-md/tier0-engine.js',
      'sites/guards-md/guards-compiler-weights.js',
      'sites/guards-md/guards-compiler.js',
      'sites/guards-md/syntax-highlight.js',
      'sites/guards-md/shell-check-browser.js',
      'sites/guards-md/editor/editor.js',
      'sites/guards-md/_worker.js',
    ]) {
      execFileSync(process.execPath, ['--check', path.join(rootDir, jsRel)]);
    }
    const headersRaw = readFileSync(path.join(rootDir, 'sites/guards-md/_headers'), 'utf8');
    expect(headersRaw).toContain("script-src 'self'");
    expect(headersRaw).toContain("connect-src 'self'");
    expect(headersRaw).toContain('/guards.md\n  Content-Type: text/markdown; charset=utf-8\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=300\n  X-Robots-Tag: noindex');
    expect(headersRaw).toContain('/agents.md\n  Content-Type: text/markdown; charset=utf-8\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=300\n  X-Robots-Tag: noindex');
    expect(headersRaw).toContain('/blog/\n  Cache-Control: public, no-cache');
    expect(headersRaw).toContain('/blog/*/\n  Cache-Control: public, no-cache');
    expect(headersRaw).not.toContain('googletagmanager');
    expect(headersRaw).not.toContain('clarity.ms');
    expect(headersRaw).not.toContain('posthog.com');
    expect(indexHtmlRaw).toContain('"Guards MD"');
    expect(indexHtmlRaw).toContain('"guards md"');
    expect(indexHtmlRaw).toContain('<code>GUARDS.md</code> (Guards MD, <code>guards.md</code>)');
    expect(indexHtmlRaw).toContain('id="cmd-tab-uvx"');
    expect(indexHtmlRaw).toContain('data-init-cmd="uvx guards-md init"');
    expect(indexHtmlRaw).toContain('id="cmd-tab-pip"');
    expect(indexHtmlRaw).toContain('data-init-cmd="pip install guards-md"');
    expect(indexHtmlRaw).toContain('id="cmd-tab-go"');
    expect(indexHtmlRaw).toContain('data-init-cmd="go run guards.md/cmd/guards-md@latest init"');
    expect(indexHtmlRaw).toContain('id="cmd-tab-cargo"');
    expect(indexHtmlRaw).toContain('id="cmd-tab-jvm"');
    const workerRaw = readFileSync(path.join(rootDir, 'sites/guards-md/_worker.js'), 'utf8');
    expect(workerRaw).toContain('<meta name="go-import" content="guards.md git https://github.com/framerslab/guards.md" />');
    expect(workerRaw).toContain('https://github.com/framerslab/guards.md/tree/master{/dir}');
    expect(workerRaw).toContain("headers.set('Cache-Control', 'public, no-cache')");
    const specHtmlRaw = readFileSync(path.join(rootDir, 'sites/guards-md/spec/index.html'), 'utf8');
    expect(specHtmlRaw).toContain('href="#detector-PASSWORD"');
    expect(specHtmlRaw).toContain('Looking for <code>PASSWORD</code>?');
    expect(appJsRaw).toContain('id="detector-${escapeHtml(c.id)}"');
    expect(appJsRaw).toContain('href="#detector-PASSWORD"');
    const sitemapRaw = readFileSync(path.join(rootDir, 'sites/guards-md/sitemap.xml'), 'utf8');
    expect(sitemapRaw).toContain('https://www.guards.md/blog/');
    expect(sitemapRaw).toContain('https://www.guards.md/blog/guards-md-vs-agents-md-vs-llms-txt/');
    expect(sitemapRaw).toContain('https://www.guards.md/blog/why-passwords-redact-one-way-session-vaults/');
    const siteLlmsRaw = readFileSync(path.join(rootDir, 'sites/guards-md/llms.txt'), 'utf8');
    expect(siteLlmsRaw).toContain('https://www.guards.md/blog/');
    expect(siteLlmsRaw).toContain('https://www.guards.md/blog/guards-md-vs-agents-md-vs-llms-txt/');
    expect(siteLlmsRaw).toContain('https://www.guards.md/blog/why-passwords-redact-one-way-session-vaults/');
    const aboutHtmlRaw = readFileSync(path.join(rootDir, 'sites/guards-md/about/index.html'), 'utf8');
    expect(aboutHtmlRaw).not.toContain('Brand mark and assets');
    expect(aboutHtmlRaw).not.toContain('brand-showcase');
    const privacyHtmlRaw = readFileSync(path.join(rootDir, 'sites/guards-md/privacy/index.html'), 'utf8');
    expect(privacyHtmlRaw).toContain('id="plausible-optout-host"');

    for (const htmlRel of [
      'sites/guards-md/index.html',
      'sites/guards-md/editor/index.html',
      'sites/guards-md/self-host/index.html',
      'sites/guards-md/spec/index.html',
      'sites/guards-md/faq/index.html',
      'sites/guards-md/about/index.html',
      'sites/guards-md/contact/index.html',
      'sites/guards-md/privacy/index.html',
      'sites/guards-md/terms/index.html',
      'sites/guards-md/404.html',
      'sites/guards-md/blog/index.html',
      'sites/guards-md/blog/guards-md-vs-agents-md-vs-llms-txt/index.html',
      'sites/guards-md/blog/why-passwords-redact-one-way-session-vaults/index.html',
    ]) {
      const htmlRaw = readFileSync(path.join(rootDir, htmlRel), 'utf8');
      expect(htmlRaw, `${htmlRel} must use single-icon theme toggle`).toContain('data-theme-toggle');
      expect(htmlRaw, `${htmlRel} must use 3-layer eclipse theme-glyph SVG`).toContain('class="theme-glyph"');
      expect(htmlRaw, `${htmlRel} must include unified Engineering notes footer link`).toContain('href="/blog/">Engineering notes</a>');
      expect(htmlRaw, `${htmlRel} must include AgentOS Research footer link`).toContain('href="https://agentos.sh/blog/"');
      expect(htmlRaw, `${htmlRel} must not render legacy two-button theme-switch`).not.toContain('class="theme-switch"');
      expect(htmlRaw, `${htmlRel} must not contain inline style= under style-src 'self'`).not.toMatch(
        /\sstyle="/,
      );
    }
  });

  test('all 36 built-in categories map to executable rules with aligned placeholder style', () => {
    expect(TIER0_CATEGORIES).toHaveLength(36);
    const executable = getExecutableCategoryIds();
    for (const cat of TIER0_CATEGORIES) {
      expect(executable.has(cat.id), `Missing executable recognizer for ${cat.id}`).toBe(true);
    }

    const awsSecretVal = ['wJalrXUtnFEMI', 'K7MDENG', 'bPxRfiCYzEXAMPLEKEY1234'].join('/');
    const twilioVal = ['SK', '0123456789abcdef0123456789abcdef'].join('');
    const pwVal = ['Tr0ub4dor', '9xK2mN8pQ'].join('&');
    const sample = [
      `AWS_SECRET_ACCESS_KEY=${awsSecretVal}`,
      `DB_PASSWORD="${pwVal}"`,
      `twilio key ${twilioVal}`,
      'EIN: 12-3456789',
      'DOB: 1990-05-14 · Passport: X99887766 · DL: D12345678',
      'Ship to 742 Evergreen Terrace, Apt 4B · Reddit u/dev_ops_99',
      'BTC bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
    ].join('\n');

    const res = runAgentosGuardStream(sample, '3-byte');
    expect(res.guardedOutput).toContain('[AWS_KEY_REDACTED]');
    expect(res.guardedOutput).toContain('[PASSWORD_REDACTED]');
    expect(res.guardedOutput).toContain('[TWILIO_KEY_REDACTED]');
    expect(res.guardedOutput).toContain('[TIN_EIN]');
    expect(res.guardedOutput).toContain('[DATE_OF_BIRTH]');
    expect(res.guardedOutput).toContain('[PASSPORT]');
    expect(res.guardedOutput).toContain('[DRIVERS_LICENSE]');
    expect(res.guardedOutput).toContain('[STREET_ADDRESS]');
    expect(res.guardedOutput).toContain('[SOCIAL_HANDLE]');
    expect(res.guardedOutput).toContain('[CRYPTO_ADDRESS]');

    const pwSuite = [
      'passphrase: "correct horse battery staple"',
      'password="abcdefgh SECRET_TAIL"',
      'DB_PASSWORD=new-Prod-Secret-2024',
      'DB_PASSWORD=prod.db.secret.2024',
      'run --password=Winter2026!Pass and mysql -u admin -pMySqlRoot99! url https://api.internal/login?password=UrlQueryPass88!&next=/app',
      'PWD=/srv/app',
      'password = "YOUR_PASSWORD"',
      'password = "op://prod/db/password"',
      'if password === confirmPassword {',
    ].join('\n');

    const pwStream = runAgentosGuardStream(pwSuite, '1-byte', { holdbackChars: 64 });
    expect(pwStream.guardedOutput).toBe(pwStream.singlePassOutput);
    expect(pwStream.guardedOutput).toContain('passphrase: "[PASSWORD_REDACTED]"');
    expect(pwStream.guardedOutput).toContain('password="[PASSWORD_REDACTED]"');
    expect(pwStream.guardedOutput).not.toContain('SECRET_TAIL');
    expect(pwStream.guardedOutput).toContain('DB_PASSWORD=[PASSWORD_REDACTED]\nDB_PASSWORD=[PASSWORD_REDACTED]');
    expect(pwStream.guardedOutput).not.toContain('new-Prod-Secret-2024');
    expect(pwStream.guardedOutput).not.toContain('prod.db.secret.2024');
    expect(pwStream.guardedOutput).toContain(
      'run --password=[PASSWORD_REDACTED] and mysql -u admin -p[PASSWORD_REDACTED] url https://api.internal/login?password=[PASSWORD_REDACTED]&next=/app',
    );
    expect(pwStream.guardedOutput).toContain('PWD=/srv/app');
    expect(pwStream.guardedOutput).toContain('password = "YOUR_PASSWORD"');
    expect(pwStream.guardedOutput).toContain('password = "op://prod/db/password"');
    expect(pwStream.guardedOutput).toContain('if password === confirmPassword {');
    const pwEq = runRandomCutEquivalence(pwSuite, 50, { holdbackChars: 64 });
    expect(pwEq.passed).toBe(50);
  });

  test('fails closed on > 4096-char PEM private keys, rejects unknown YAML keys, and passes 50 random cuts', () => {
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

    const longEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(63)}.io`;
    const rLong = runAgentosGuardStream(longEmail, '1-byte');
    expect(rLong.guardedOutput).toBe('[EMAIL]');
    expect(rLong.maxHoldbackChars).toBeGreaterThan(256);

    const badYaml = '---\nguards_spec: "1.0"\nboundaries:\n  toolcall: block\n---';
    const parsedBad = parseEditableGuardsPolicy(badYaml);
    expect(parsedBad.ok).toBe(false);

    const schemaYaml =
      '---\n$schema: https://www.guards.md/schemas/guards-md-v1.schema.json\nguards_spec: "1.0"\nmode: enforce\n---';
    expect(parseEditableGuardsPolicy(schemaYaml).ok).toBe(true);

    const diffPreset = buildDemoPresets()[0]!;
    expect(diffPreset.sampleInput.length).toBeGreaterThan(1200);
    const r16 = runAgentosGuardStream(diffPreset.sampleInput, '16-char', {
      expectedSecretSubstrings: diffPreset.expectedSecretSubstrings,
      preservedDiffSubstrings: diffPreset.preservedDiffSubstrings,
    });
    expect(r16.guardedLeakCount).toBe(0);
    expect(r16.naiveLeakCount).toBeGreaterThan(0);
    expect(r16.diffFalsePositives).toBe(0);
    expect(r16.guardedFirstEmitChar).toBeGreaterThan(256);
    expect(r16.guardedFirstEmitChar).toBeLessThan(diffPreset.sampleInput.length);

    const eq = runRandomCutEquivalence(diffPreset.sampleInput, 50);
    expect(eq.passed).toBe(50);
  });
});
