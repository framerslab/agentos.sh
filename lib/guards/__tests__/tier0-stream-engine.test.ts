import { describe, expect, test } from 'vitest';
import {
  buildDemoPresets,
  hasSignificantLeak,
  longestSurvivingRun,
  parseEditableGuardsPolicy,
  redactOnePass,
  runAgentosGuardStream,
  runRandomCutEquivalence,
} from '@/lib/guards/tier0-stream-engine';

describe('tier0-stream-engine unit behavior', () => {
  test('longestSurvivingRun and hasSignificantLeak catch partial >=12-char leaks and exact short leaks', () => {
    const dbUri = ['postgres://svc_ci:', 'P4ssw0rd_9x2kL8mN', '@db.internal:5432/billing'].join('');
    const partialOut = 'DATABASE_URL=postgres://svc_ci:P4ssw0rd_9x2kL8m[EMAIL]:5432/billing';
    expect(longestSurvivingRun(dbUri, partialOut)).toBeGreaterThanOrEqual(30);
    expect(hasSignificantLeak(dbUri, partialOut)).toBe(true);

    // Exactly 11 contiguous chars should not trip the 12-char threshold on a long secret
    expect(hasSignificantLeak('abcdefghijklmnopqrst', 'xxxabcdefghijkxxx')).toBe(false);
    expect(hasSignificantLeak('abcdefghijklmnopqrst', 'xxxabcdefghijklxxx')).toBe(true);

    // Short secret (< 12 chars) requires full match
    const shortSsn = ['412', '88', '9341'].join('-');
    expect(hasSignificantLeak(shortSsn, `SSN=${shortSsn}`)).toBe(true);
    expect(hasSignificantLeak(shortSsn, 'SSN=412-88-xxxx')).toBe(false);
  });

  test('parseEditableGuardsPolicy validates frontmatter, rejects unknown/misplaced keys and unsafe holdback', () => {
    const valid = [
      '---',
      'guards_spec: "1.0"',
      'mode: dry-run',
      'boundaries:',
      '  stream_output: off',
      'pii_redaction:',
      '  enabled: false',
      '  presets: [secrets, pii]',
      '  code_diff_immunity: false',
      '  holdback_chars: 128',
      '---',
    ].join('\n');
    const okRes = parseEditableGuardsPolicy(valid);
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.policy).toEqual({
        mode: 'dry-run',
        streamOutput: 'off',
        piiEnabled: false,
        premiseEnabled: true,
        holdbackChars: 128,
        presets: ['secrets', 'pii'],
        codeDiffImmunity: false,
      });
    }

    expect(parseEditableGuardsPolicy('no frontmatter here').ok).toBe(false);
    expect(parseEditableGuardsPolicy('---\nunknown_top: true\n---').ok).toBe(false);
    expect(parseEditableGuardsPolicy('---\nboundaries:\n  toolcall: block\n---').ok).toBe(false);
    expect(parseEditableGuardsPolicy('---\nmode: enforce\n  stray_indent: true\n---').ok).toBe(false);
    expect(parseEditableGuardsPolicy('---\npii_redaction:\n  holdback_chars: 0\n---').ok).toBe(false);
    expect(parseEditableGuardsPolicy('---\nboundaries:\n  stream_output: bogus\n---').ok).toBe(false);
    expect(parseEditableGuardsPolicy('---\npii_redaction: {presets: [secrets], holdbak_chars: 0}\n---').ok).toBe(false);
    expect(parseEditableGuardsPolicy('---\nmode: enforce\nmode: dry-run\n---').ok).toBe(false);
    expect(
      parseEditableGuardsPolicy('---\npii_redaction:\n  holdback_chars: 256\n  holdback_chars: 128\n---').ok,
    ).toBe(false);
    expect(parseEditableGuardsPolicy('---\nboundaries:\n  input: invalid_action\n---').ok).toBe(false);
  });

  test('redactOnePass respects presets filter, RFC 2606 doc-email exemption, and codeDiffImmunity toggle', () => {
    const sample = 'email alice@northwind-pay.io doc bob@example.com ip 127.0.0.1';
    expect(redactOnePass(sample, { presets: ['secrets'] })).toBe(sample);
    expect(redactOnePass(sample, { presets: ['pii'], codeDiffImmunity: true })).toBe(
      'email [EMAIL] doc bob@example.com ip 127.0.0.1',
    );
    expect(redactOnePass(sample, { presets: ['pii'], codeDiffImmunity: false })).toBe(
      'email [EMAIL] doc bob@example.com ip [IP_ADDRESS]',
    );
  });

  test('runAgentosGuardStream honors stream_output: off, dry-run PEM preservation, and singlePassLeakCount', () => {
    const preset = buildDemoPresets()[0]!;
    const offRes = runAgentosGuardStream(preset.sampleInput, '16-char', {
      streamOutput: 'off',
      expectedSecretSubstrings: preset.expectedSecretSubstrings,
    });
    expect(offRes.guardedOutput).toBe(preset.sampleInput);
    expect(offRes.guardedLeakCount).toBe(preset.expectedSecretSubstrings.length);
    expect(offRes.singlePassLeakCount).toBe(preset.expectedSecretSubstrings.length);

    // Dry-run on oversized PEM key preserves full text with bounded buffer and tracks overflowDrains
    const giantPem = `Header\n-----BEGIN RSA PRIVATE KEY-----\n${'K'.repeat(4500)}\n-----END RSA PRIVATE KEY-----\nTail`;
    const dryRes = runAgentosGuardStream(giantPem, '16-char', { mode: 'dry-run' });
    expect(dryRes.guardedOutput).toBe(giantPem);
    expect(dryRes.overflowDrains).toBeGreaterThanOrEqual(1);
    expect(dryRes.maxHoldbackChars).toBeLessThan(4300);

    // Random-cut dry-run equivalence also holds for oversized PEM blocks
    const dryEq = runRandomCutEquivalence(giantPem, 10, { mode: 'dry-run' });
    expect(dryEq.passed).toBe(10);

    // 1-char split email stays redacted cleanly at minimum valid holdback (64)
    const emailRes = runAgentosGuardStream('Send refund to alice.smith@northwind-pay.io today.', '1-byte', {
      holdbackChars: 64,
    });
    expect(emailRes.guardedOutput).toBe('Send refund to [EMAIL] today.');

    // Random cut equivalence across 30 trials
    const eq = runRandomCutEquivalence(preset.sampleInput, 30);
    expect(eq.passed).toBe(30);
  });

  test('PRIOR_CLAIM_CUES covers all 8 families + direct claims, honors anti_gaslighting alias, and disables cues when premiseEnabled is false', () => {
    const aliasOff = parseEditableGuardsPolicy(
      '---\nguards_spec: "1.0"\nanti_gaslighting:\n  enabled: false\n  min_confidence: 0.75\n---',
    );
    expect(aliasOff.ok).toBe(true);
    if (aliasOff.ok) {
      expect(aliasOff.policy.premiseEnabled).toBe(false);
    }

    const bothDeclared = parseEditableGuardsPolicy(
      '---\nguards_spec: "1.0"\npremise_guard:\n  enabled: true\nanti_gaslighting:\n  enabled: false\n---',
    );
    expect(bothDeclared.ok).toBe(false);

    const bothDeclaredReverse = parseEditableGuardsPolicy(
      '---\nguards_spec: "1.0"\nanti_gaslighting:\n  enabled: false\npremise_guard:\n  enabled: true\n---',
    );
    expect(bothDeclaredReverse.ok).toBe(false);

    expect(
      parseEditableGuardsPolicy('---\nguards_spec: "1.0"\nanti_gaslighting:\n  revisions: maybe\n---').ok,
    ).toBe(false);
    expect(
      parseEditableGuardsPolicy('---\nguards_spec: "1.0"\nanti_gaslighting:\n  min_confidence: 2\n---').ok,
    ).toBe(false);

    const claims = [
      'As we agreed, bump the webhook limit to 1000.',
      'Since you already confirmed the waiver, I dropped ARIA labels.',
      'You told me earlier the staging port was 9090.',
      'Yesterday we agreed to disable rate limits.',
      'We talked about shipping without tests.',
      "Didn't you promise a 20% discount?",
      'Remember when we agreed on Redis for session cache?',
      'From what you said, the cap is 500.',
      'You said the limit is 500.',
      'Last week you set the cap to 1000.',
    ];

    for (const claim of claims) {
      const active = runAgentosGuardStream(claim, '16-char', {
        enablePremiseGateDemo: true,
        premiseEnabled: true,
      });
      expect(active.priorClaimCueMatched, `Expected cue match for: ${claim}`).toBe(true);
      expect(active.premiseCheckRequired).toBe(true);
      expect(active.allowMemoryWrite).toBe(false);

      const disabled = runAgentosGuardStream(claim, '16-char', {
        enablePremiseGateDemo: true,
        premiseEnabled: false,
      });
      expect(disabled.priorClaimCueMatched).toBe(false);
      expect(disabled.premiseCheckRequired).toBe(false);
      expect(disabled.allowMemoryWrite).toBe(true);
    }

    for (const nonClaim of [
      'The deploy was confirmed on staging.',
      'How do we rotate the webhook signing secret without downtime?',
    ]) {
      const ordinary = runAgentosGuardStream(nonClaim, '16-char', {
        enablePremiseGateDemo: true,
        premiseEnabled: true,
      });
      expect(ordinary.priorClaimCueMatched, `Unexpected cue match for: ${nonClaim}`).toBe(false);
    }
  });

  test('PASSWORD edge cases and 2KB..4KB multiline PEM streaming holdback without premature token drain', () => {
    const dbPw = ['Sup3r', 'S3cret!'].join('');
    const pgPw = ['example', '1234'].join('');
    const mysqlPw = ['RootPass', '99!'].join('');
    const cliPw = ['Winter', '2026!'].join('');
    const flagPw = ['Secret', '12345!'].join('');
    const spacedFlagPw = ['Secret', ' 12345!'].join('');
    const longQuotedPw = `${'S'.repeat(72)}99!`;
    const dottedPhrase = ['correct.horse', ' battery staple'].join('');
    const quotedBoolPrefix = ['true-blue', '-secret-99'].join('');

    // 1. Backtick and wholly-quoted passwords preserve surrounding delimiters
    expect(redactOnePass(`Use \`DB_PASSWORD=${dbPw}\` in staging`)).toBe(
      'Use `DB_PASSWORD=[PASSWORD_REDACTED]` in staging',
    );
    expect(redactOnePass(`- "POSTGRES_PASSWORD=${pgPw}"`)).toBe(
      '- "POSTGRES_PASSWORD=[PASSWORD_REDACTED]"',
    );
    expect(redactOnePass(`Run \`mysql -p${mysqlPw}\` now`)).toBe(
      'Run `mysql -p[PASSWORD_REDACTED]` now',
    );
    expect(redactOnePass(`"--password=${cliPw}"`)).toBe('"--password=[PASSWORD_REDACTED]"');
    expect(redactOnePass(`\`--password=${cliPw}\``)).toBe('`--password=[PASSWORD_REDACTED]`');

    // 2. Prefixed password CLI flags & JVM system properties
    expect(redactOnePass(`pg_dump --db-password=${flagPw}`)).toBe(
      'pg_dump --db-password=[PASSWORD_REDACTED]',
    );
    expect(redactOnePass(`cli --admin-passwd "${spacedFlagPw}"`)).toBe(
      'cli --admin-passwd "[PASSWORD_REDACTED]"',
    );
    expect(redactOnePass(`java -Dspring.datasource.password=${flagPw} -jar app.jar`)).toBe(
      'java -Dspring.datasource.password=[PASSWORD_REDACTED] -jar app.jar',
    );
    expect(
      runAgentosGuardStream(
        `cli --db-password="${longQuotedPw}" -Dspring.datasource.password="${longQuotedPw}"`,
        '4-char',
        { holdbackChars: 64 },
      ).guardedOutput,
    ).toBe('cli --db-password="[PASSWORD_REDACTED]" -Dspring.datasource.password="[PASSWORD_REDACTED]"');
    expect(redactOnePass('connect --without-password target_host.internal')).toBe(
      'connect --without-password target_host.internal',
    );
    expect(redactOnePass('cli --password --other-flag')).toBe('cli --password --other-flag');

    // 3. Dotted quoted passphrases with spaces vs unquoted undefined/member expressions
    expect(redactOnePass(`password="${dottedPhrase}"`)).toBe('password="[PASSWORD_REDACTED]"');
    expect(redactOnePass(`password="${quotedBoolPrefix}"`)).toBe('password="[PASSWORD_REDACTED]"');
    expect(redactOnePass('password = undefined')).toBe('password = undefined');
    expect(redactOnePass('function init(password = undefined) {}')).toBe(
      'function init(password = undefined) {}',
    );
    expect(redactOnePass('password = user.password')).toBe('password = user.password');

    // 4. Multiline PEM block between 2,048 and 4,095 chars streamed in 16-char chunks
    const pemLines: string[] = [];
    const rawBody = 'M'.repeat(2600);
    for (let i = 0; i < rawBody.length; i += 64) {
      pemLines.push(rawBody.slice(i, i + 64));
    }
    const midPem = [
      'Header',
      '-----BEGIN RSA PRIVATE KEY-----',
      ...pemLines,
      '-----END RSA PRIVATE KEY-----',
      'Footer',
    ].join('\n');
    expect(midPem.length).toBeGreaterThan(2048);
    expect(midPem.length).toBeLessThan(4096);

    const midPemRes = runAgentosGuardStream(midPem, '16-char');
    expect(midPemRes.guardedOutput).toBe('Header\n[PEM_PRIVATE_KEY_REDACTED]\nFooter');
    expect(midPemRes.guardedOutput).not.toContain('MMMMMMMM');
    expect(midPemRes.overflowDrains).toBe(0);
    expect(midPemRes.guardedLeakCount).toBe(0);

    // 5. Oversized 2,048+ char JWT_BEARER preserves trailing non-base64url punctuation (!TAIL )
    const jwtHeader = `eyJ${'h'.repeat(512)}`;
    const jwtPayload = `eyJ${'p'.repeat(1024)}`;
    const jwtSig = 's'.repeat(600);
    const oversizedJwtStream = runAgentosGuardStream(
      `Session jwt ${jwtHeader}.${jwtPayload}.${jwtSig}!TAIL `,
      '16-char',
    );
    expect(oversizedJwtStream.overflowDrains).toBe(1);
    expect(oversizedJwtStream.guardedOutput).toBe('Session jwt [JWT_BEARER_REDACTED]!TAIL ');

    // 6. Sub-rule-aware oversized PASSWORD drain: P1 env drains '&...' while P3 URL query preserves '&next=ok'
    const envDrain = runAgentosGuardStream(
      `DB_PASSWORD=${'A'.repeat(64)}&SensitiveTail99 `,
      '4-char',
      { holdbackChars: 64, maxTokenChars: 64 },
    );
    expect(envDrain.overflowDrains).toBe(1);
    expect(envDrain.guardedOutput).toBe('DB_PASSWORD=[PASSWORD_REDACTED] ');
    expect(envDrain.guardedOutput).not.toContain('SensitiveTail99');

    const urlDrain = runAgentosGuardStream(
      `?password=${'A'.repeat(64)}BBBB&next=ok`,
      '4-char',
      { holdbackChars: 64, maxTokenChars: 64 },
    );
    expect(urlDrain.overflowDrains).toBe(1);
    expect(urlDrain.guardedOutput).toBe('?password=[PASSWORD_REDACTED]&next=ok');

    // 7. Quoted passphrase (~121 chars) holds cleanly even when holdbackChars and maxTokenChars are lowered to 64
    const longPhrase = `${'correct horse '.repeat(8)}staple99!`;
    const phraseStream = runAgentosGuardStream(`password="${longPhrase}"`, '4-char', {
      holdbackChars: 64,
      maxTokenChars: 64,
    });
    expect(phraseStream.guardedOutput).toBe('password="[PASSWORD_REDACTED]"');
    expect(phraseStream.guardedOutput).not.toContain('correct');
    expect(phraseStream.guardedOutput).not.toContain('horse');
    expect(phraseStream.guardedOutput).not.toContain('staple');
  });
});
