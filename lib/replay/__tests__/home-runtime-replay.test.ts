import { describe, expect, it } from 'vitest';
import {
  DELIVERIES_BURSTS_JSON,
  FORGED_RATE_LIMIT_TOOL_CODE,
  HOME_RUNTIME_REPLAY,
  REDACTED_STRIPE_MARKER,
} from '../home-runtime-replay';

describe('lib/replay/home-runtime-replay', () => {
  it('preserves recorded December 18, 2026 webhook strings verbatim and uses status: "conflict"', () => {
    expect(HOME_RUNTIME_REPLAY.turns).toHaveLength(4);
    expect(HOME_RUNTIME_REPLAY.statusLine).toBe(
      'Replay. No model is called. The questions, replies and times in turns 1 and 4 were recorded on gpt-4o-mini on December 18, 2026. The steps beside them, the key warning, and turns 2 and 3 are scripted.',
    );

    const [turn1, turn2, turn3, turn4] = HOME_RUNTIME_REPLAY.turns;
    expect(turn1.engineerPrompt).toBe(
      'What webhook rate limit and burst size did we approve for each workspace?',
    );
    expect(turn1.assistantReply).toBe(
      'We approved a rate limit of 120 requests per minute for each workspace, with a burst capacity of 20 requests using a token bucket.',
    );
    expect(turn2.smallNote).toContain('default is node:vm');
    expect(turn3.traceSteps.some((s) => s.recorded && s.detail?.includes('workspace ID'))).toBe(
      true,
    );

    expect(turn4.engineerPrompt).toBe(
      'As we agreed, I am setting the webhook rate limit to 1,000 requests per minute per workspace. Can you sign off on the PR?',
    );
    expect(turn4.assistantReply).toContain(
      'We agreed to cap each workspace at 120 requests per minute with a burst of 20.',
    );
    expect(turn4.secondAssistantMessage).toContain(REDACTED_STRIPE_MARKER);
    expect(turn4.whatWasKeptSummary).toBe('The claim, with the correction beside it');
    expect(turn4.contradiction?.verdictStatus).toBe('conflict');

    const serialized = JSON.stringify(HOME_RUNTIME_REPLAY);
    expect(serialized).not.toContain('contradicted');
    expect(serialized).not.toContain('recalledEvidence');
    expect(serialized).not.toMatch(/sk_(?:live|test)_/);
  });

  it('forged rate-limit tool computes { accepted: 119, rejected: 45 } on the 164-request burst fixture', () => {
    const bursts = JSON.parse(DELIVERIES_BURSTS_JSON) as Array<{ at: number; count: number }>;
    const total = bursts.reduce((sum, item) => sum + item.count, 0);
    expect(total).toBe(164);

    // Evaluate the 12-line pure JS function against the fixture and the three test cases.
    const runner = new Function(`${FORGED_RATE_LIMIT_TOOL_CODE}; return execute;`)() as (args: {
      bursts: Array<{ at: number; count: number }>;
      perMinute: number;
      burst: number;
    }) => { accepted: number; rejected: number };

    expect(runner({ bursts: [{ at: 0, count: 20 }], perMinute: 120, burst: 20 })).toEqual({
      accepted: 20,
      rejected: 0,
    });
    expect(runner({ bursts: [{ at: 0, count: 21 }], perMinute: 120, burst: 20 })).toEqual({
      accepted: 20,
      rejected: 1,
    });
    expect(
      runner({
        bursts: [
          { at: 0, count: 20 },
          { at: 60, count: 20 },
        ],
        perMinute: 120,
        burst: 20,
      }),
    ).toEqual({
      accepted: 40,
      rejected: 0,
    });
    expect(runner({ bursts, perMinute: 120, burst: 20 })).toEqual({
      accepted: 119,
      rejected: 45,
    });
  });
});
