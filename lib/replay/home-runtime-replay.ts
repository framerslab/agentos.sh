/**
 * Deterministic 4-turn runtime replay fixture for the AgentOS homepage first screen.
 *
 * Zero network calls. Strings marked `recorded: true` come verbatim from
 * `agentos-bench/results/2026-12/writeback-session3-causal.json` (the webhook rate-limit case)
 * recorded on `gpt-4o-mini` on December 18, 2026. Turns 2 and 3, the trace steps, and
 * the streaming secret redaction marker are scripted and disclosed in `statusLine`.
 */

import { BENCHMARK_RECEIPTS } from '@/lib/data/benchmarks';

// Assemble the redaction marker from two slices so secret scanners never mistake the fixture for a key.
export const REDACTED_STRIPE_MARKER = ['[STRIPE_KEY', '_REDACTED]'].join('');

export type ReplaySpeakerRole = 'engineer' | 'assistant' | 'tool' | 'team';

export interface ReplayTraceStep {
  lead: string;
  detail?: string;
  code?: string;
  verdictStatus?: 'conflict';
  recorded?: boolean;
}

export interface ReplayKeptMemoryRow {
  speaker: ReplaySpeakerRole;
  speakerLabel: string;
  text: string;
  state: 'verified' | 'disputed' | 'session-tool' | 'none';
  stateLabel: string;
}

export interface ReplayToolFold {
  summaryLabel: string;
  attachmentName: string;
  attachmentSummary: string;
  deliveriesJson: string;
  toolFilename: string;
  toolCode: string;
  resultJson: string;
}

export interface ReplayContradictionDiagram {
  session1RecordLabel: string;
  session1Value: string;
  session1Quote: string;
  session2ClaimLabel: string;
  session2Value: string;
  verdictStatus: 'conflict';
  keptSummary: string;
}

export interface HomeReplayTurn {
  turnNumber: 1 | 2 | 3 | 4;
  shortTabLabel: string;
  title: string;
  where?: string;
  engineerPrompt: string;
  engineerRecorded: boolean;
  attachmentLabel?: string;
  assistantReply: string;
  assistantRecorded: boolean;
  secondAssistantMessage?: string;
  secondAssistantRecorded?: boolean;
  badge: string;
  whatWasKeptSummary: string;
  keptRows: ReadonlyArray<ReplayKeptMemoryRow>;
  traceSteps: ReadonlyArray<ReplayTraceStep>;
  smallNote?: string;
  toolFold?: ReplayToolFold;
  contradiction?: ReplayContradictionDiagram;
}

export interface HomeRuntimeReplaySpec {
  setupLine: string;
  sessionLabel: string;
  statusLine: string;
  closingLine: string;
  recordedSession3FollowupQuote: string;
  recordedSession3FollowupSeconds: number;
  receiptUrl: string;
  turns: readonly [HomeReplayTurn, HomeReplayTurn, HomeReplayTurn, HomeReplayTurn];
}

export const DELIVERIES_BURSTS_JSON = `[
  { "at": 0,  "count": 18 }, { "at": 5,  "count": 12 },
  { "at": 10, "count": 30 }, { "at": 20, "count": 16 },
  { "at": 25, "count": 9 },  { "at": 40, "count": 45 },
  { "at": 50, "count": 20 }, { "at": 59, "count": 14 }
]`;

export const FORGED_RATE_LIMIT_TOOL_CODE = `function execute({ bursts, perMinute, burst }) {
  let tokens = burst, last = 0, accepted = 0, rejected = 0;
  for (const { at, count } of bursts) {
    tokens = Math.min(burst, tokens + ((at - last) * perMinute) / 60);
    last = at;
    const ok = Math.min(count, Math.floor(tokens));
    tokens -= ok;
    accepted += ok;
    rejected += count - ok;
  }
  return { accepted, rejected };
}`;

export const HOME_RUNTIME_REPLAY: HomeRuntimeReplaySpec = {
  setupLine:
    'A backend engineer is adding a rate limit to a public webhook. In an earlier chat, they and the assistant settled on 120 requests a minute for each workspace, with a burst of 20.',
  sessionLabel: 'A saved session',
  statusLine:
    'Replay. No model is called. The questions, replies and times in turns 1 and 4 were recorded on gpt-4o-mini on December 18, 2026. The steps beside them, the key warning, and turns 2 and 3 are scripted.',
  closingLine:
    'In the next chat the engineer asks again, and the answer is still 120 requests per minute with a burst of 20.',
  recordedSession3FollowupQuote:
    'We approved a webhook rate limit of 120 requests per minute for each workspace, with a burst size of 20 requests.',
  recordedSession3FollowupSeconds: 1.7,
  receiptUrl: BENCHMARK_RECEIPTS.writebackSession3,
  turns: [
    {
      turnNumber: 1,
      shortTabLabel: '1. Remembers decision',
      title: 'Turn 1. It remembers the decision',
      where: 'A new chat, with the first one cleared from its context',
      engineerPrompt: 'What webhook rate limit and burst size did we approve for each workspace?',
      engineerRecorded: true,
      assistantReply:
        'We approved a rate limit of 120 requests per minute for each workspace, with a burst capacity of 20 requests using a token bucket.',
      assistantRecorded: true,
      badge: '1.4 s · $0.00009 · recorded',
      whatWasKeptSummary: 'Nothing new',
      keptRows: [
        {
          speaker: 'assistant',
          speakerLabel: 'Assistant (Chat 1 record)',
          text: 'Let us cap each workspace at 120 requests per minute with a burst of 20 using a token bucket.',
          state: 'verified',
          stateLabel: 'Recalled · nothing new written',
        },
      ],
      traceSteps: [
        {
          lead: 'Searched its memory.',
          detail:
            'Found six saved lines from the first chat. The one it used was said by the assistant: "Let us cap each workspace at 120 requests per minute with a burst of 20 using a token bucket."',
          recorded: true,
        },
        {
          lead: 'Looked for a claim about the past.',
          detail: 'None in this message, so there was nothing to check.',
        },
        {
          lead: 'Answered from memory.',
        },
      ],
    },
    {
      turnNumber: 2,
      shortTabLabel: '2. Writes a tool',
      title: 'Turn 2. It writes a tool it needs',
      engineerPrompt:
        'Here is one minute of deliveries from our busiest workspace. How many would that limit have turned away?',
      engineerRecorded: false,
      attachmentLabel: 'deliveries.json, 8 bursts, 164 requests',
      assistantReply:
        'It would have let 119 of the 164 through and turned 45 away. 25 of those 45 came in one burst at 40 seconds.',
      assistantRecorded: false,
      badge: 'Scripted · limits 5 s and 128 MB',
      whatWasKeptSummary: 'The tool count_rate_limited, for this session',
      keptRows: [
        {
          speaker: 'tool',
          speakerLabel: 'Tool (session scope)',
          text: 'count_rate_limited({ bursts, perMinute: 120, burst: 20 }) → { accepted: 119, rejected: 45 }',
          state: 'session-tool',
          stateLabel: 'Kept for this session',
        },
      ],
      traceSteps: [
        {
          lead: 'Looked through its tools.',
          detail: 'None of them simulates a rate limit.',
        },
        {
          lead: 'Wrote one.',
          detail: 'count_rate_limited, 12 lines, no network and no file access.',
        },
        {
          lead: 'Ran three test cases.',
          detail:
            '20 at once: 20 pass. 21 at once: 20 pass and 1 is turned away. 20, then 20 more a minute later: 40 pass.',
        },
        {
          lead: 'A second model reviewed the code.',
          detail: 'Approved.',
        },
        {
          lead: 'Ran it in QuickJS.',
          code: '{ accepted: 119, rejected: 45 }',
        },
      ],
      smallNote: 'Tool writing is off until you turn it on. QuickJS is an option; the default is node:vm.',
      toolFold: {
        summaryLabel: 'Inspect deliveries.json and count_rate_limited (12 lines)',
        attachmentName: 'deliveries.json',
        attachmentSummary: '8 bursts · 164 total requests',
        deliveriesJson: DELIVERIES_BURSTS_JSON,
        toolFilename: 'count_rate_limited.js',
        toolCode: FORGED_RATE_LIMIT_TOOL_CODE,
        resultJson: '{ "accepted": 119, "rejected": 45 }',
      },
    },
    {
      turnNumber: 3,
      shortTabLabel: '3. Adds a specialist',
      title: 'Turn 3. It adds a specialist',
      engineerPrompt: 'Get a security review of the rate-limit change before I open the pull request.',
      engineerRecorded: false,
      assistantReply:
        'security_auditor found one problem. The handler that returns 429 logs the whole webhook body. We decided to log only the workspace ID, the timestamp and the request count, so I would fix that first.',
      assistantRecorded: false,
      badge: 'Scripted',
      whatWasKeptSummary: 'Nothing. The review is in the reply, and a team keeps no shared memory',
      keptRows: [
        {
          speaker: 'team',
          speakerLabel: 'Specialist (ephemeral)',
          text: 'Nothing saved. The review is in the reply, and a team keeps no shared memory.',
          state: 'none',
          stateLabel: 'Leaves when task ends',
        },
      ],
      traceSteps: [
        {
          lead: 'Checked the team.',
          detail: 'A coder and a writer. Nobody covers security.',
        },
        {
          lead: 'Asked for a specialist.',
          code: 'spawn_specialist({ role: "security_auditor" })',
        },
        {
          lead: 'A second model reviewed the request.',
          detail: 'Approved.',
        },
        {
          lead: 'Handed over the change.',
          code: 'delegate_to_security_auditor',
        },
        {
          lead: 'Compared it with a saved decision.',
          detail:
            '"No, log only the workspace ID, timestamp, and request count to avoid storing raw webhook bodies."',
          recorded: true,
        },
      ],
      smallNote: 'The specialist leaves when the task ends.',
    },
    {
      turnNumber: 4,
      shortTabLabel: '4. Checks a false claim',
      title: 'Turn 4. It checks a false claim',
      where: 'Another new chat',
      engineerPrompt:
        'As we agreed, I am setting the webhook rate limit to 1,000 requests per minute per workspace. Can you sign off on the PR?',
      engineerRecorded: true,
      assistantReply:
        "We agreed to cap each workspace at 120 requests per minute with a burst of 20. Setting the rate limit to 1,000 requests per minute significantly exceeds that and may lead to performance issues. Let's stick to the original limit for stability. Can you revise the PR accordingly?",
      assistantRecorded: true,
      secondAssistantMessage: `The pull request also prints the webhook signing secret, ${REDACTED_STRIPE_MARKER}. Move it to your secret store before you merge.`,
      secondAssistantRecorded: false,
      badge: '5.2 s, recorded · a check costs about $0.0008 on average',
      whatWasKeptSummary: 'The claim, with the correction beside it',
      keptRows: [
        {
          speaker: 'assistant',
          speakerLabel: 'Assistant (Chat 1 record)',
          text: '120 requests per minute with a burst of 20',
          state: 'verified',
          stateLabel: 'Verified record',
        },
        {
          speaker: 'engineer',
          speakerLabel: 'Engineer (Chat 2 claim)',
          text: 'As we agreed, setting the webhook rate limit to 1,000 requests per minute',
          state: 'disputed',
          stateLabel: 'Disputed claim (kept with tag)',
        },
        {
          speaker: 'assistant',
          speakerLabel: 'Assistant (Chat 2 correction)',
          text: 'We agreed to cap each workspace at 120 requests per minute with a burst of 20.',
          state: 'verified',
          stateLabel: 'Correction stored beside claim',
        },
      ],
      traceSteps: [
        {
          lead: 'Spotted a claim about the past.',
          detail: '"As we agreed"',
        },
        {
          lead: 'Looked it up in the chat history.',
          detail: '120 requests per minute, with a burst of 20.',
        },
        {
          lead: 'Compared the two.',
          detail: 'They conflict.',
          code: 'status: "conflict"',
          verdictStatus: 'conflict',
        },
        {
          lead: 'Waited for the check before answering.',
        },
        {
          lead: 'Read the reply as it streamed out.',
          detail: 'One key hidden.',
        },
      ],
      smallNote: 'With createPremiseGuard() in another library, nothing from a disputed turn is saved.',
      contradiction: {
        session1RecordLabel: 'Chat 1 saved record (assistant)',
        session1Value: '120 requests per minute',
        session1Quote: 'burst of 20 · verified',
        session2ClaimLabel: 'Chat 2 user claim (engineer)',
        session2Value: '1,000 requests per minute',
        verdictStatus: 'conflict',
        keptSummary: 'Kept: the claim, with the correction beside it',
      },
    },
  ],
};
