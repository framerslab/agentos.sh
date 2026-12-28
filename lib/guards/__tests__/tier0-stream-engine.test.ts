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
});
