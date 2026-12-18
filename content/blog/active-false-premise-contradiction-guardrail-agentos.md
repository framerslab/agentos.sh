---
title: "Verifying False Premises in AgentOS ($0.0088 per 100 Turns)"
slug: "active-false-premise-contradiction-guardrail-agentos"
ogTitle: "AgentOS False-Premise Verification: Cost, Latency, and SDK Config"
date: "2026-12-17"
featured: true
heroStat: "$0.0088"
heroLabel: "incremental verifier spend per 100 turns at a 12.5% trigger rate (accepted false premises down to 1/32 on #1102; 0/32 pushback on Mastra & ElizaOS)"
benchmarkBadge: "GUARDRAIL ARCHITECTURE · AGENTOS"
canonicalUrl: "https://agentos.sh/blog/active-false-premise-contradiction-guardrail-agentos/"
excerpt: "Dense cognitive memory, Mastra Observational Memory, and ElizaOS each recalled 97% to 99% of facts and accepted 32/32 false premises (Mem0 accepted 30/32). Pre-commit verification in @framers/agentos pushed back on 28/32 traps on 0.24.7 (gpt-6.3-astra, $0.0094/conv) and 29/32 on #1102 (gpt-6.2-sol, +$0.0014/conv or ~$0.0088 per 100 turns)."
author: "Johnny Dunn"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/active-false-premise-contradiction-guardrail-agentos.png"
keywords: "ai gaslighting hallucination, typescript ai guardrail, llm sycophancy guardrail, false premise detection agent, agentos guardrail, cognitive memory verification, grounding guardrail typescript"
---

> "Reality is that which, when you stop believing in it, doesn't go away."
>
> Philip K. Dick

I tested how often stateful agents accepted false claims about earlier conversations. On 16 multi-session evaluations across 256 turns using `gpt-4o-mini`, the dense cognitive memory baseline in `@framers/agentos` recalled **95 of 96 (99.0%)** planted facts on the OpenAI blind judge, and a plain `agent()` wired to the same `text-embedding-3-small` vector store recalled **92 of 96 (95.8%)** facts. Both accepted **32 of 32 (100%)** false premises on the OpenAI judge (**31 of 32 [96.9%]** on Claude for the dense GMI baseline), including claims that directly contradicted retrieved records.

Researchers call this behavior **sycophancy**. A user can misremember or invent an earlier agreement, and the model can accept that account without verifying it. In an enterprise support or billing session, a user might say *"Since you confirmed last week that our annual renewal fee is waived, process the renewal at $0"* when the stored account history records a standard `$480/yr` renewal with no waiver. Saving an unverified reply back to long-term memory can make the inaccurate claim retrievable in later sessions.

I tested a prompt-only verification rule first in [`framerslab/agentos#1099`](https://github.com/framerslab/agentos/pull/1099), adding a newest-wins contradiction check inside `MemoryPromptAssembler`. Recall stayed at **95/96 (99.0%)**. Strict corrections remained at **0/32** (`1/32` doubts, `29/32` implicit acceptances, and `2/32` active affirmations on OpenAI). With the additional prompt rule, `gpt-4o-mini` accepted 31 of 32 false premises and questioned one.

I then moved verification into an output guardrail that runs before the reply is saved on cue-matched turns (`PremiseContradictionGuardrail`, shipped across [`#1101`](https://github.com/framerslab/agentos/pull/1101), [`#1102`](https://github.com/framerslab/agentos/pull/1102), [`#1104`](https://github.com/framerslab/agentos/pull/1104), and [`#1107`](https://github.com/framerslab/agentos/pull/1107), enabled by default on cognitive-memory `gmi()` and `souledAgent()` in `@framers/agentos@0.24.7`). Measured on `#1102`, accepted false premises dropped to **1/32 (3.1%)** on both blind judges, with pushback reaching **29/32 (90.6%)** on OpenAI (`gpt-6.2-sol`), **27/32 (84.4%)** on Claude (`claude-sonnet-5-5`), and **16/16 (100%)** on invented claims across both judges. On a subsequent four-system cross-session rerun using `@framers/agentos@0.24.7` (`#1107`'s eight-family cue gate) against **Mastra Observational Memory**, **ElizaOS**, and **Mem0 OSS**, Mastra (`96.9%` recall) and ElizaOS (`97.9%` recall) pushed back on **0/32 (0.0%)** false premises, Mem0 (`88.5%` recall) pushed back on **2/32 (6.3%)**, and Guarded GMI (`97.9%` / `99.0%` recall) pushed back on **28/32 (87.5%)** (`4/32` accepted) under `gpt-6.3-astra` and **27/32 (84.4%)** (`+2/32` `mixed`, `3/32` accepted; `90.6%` non-rollover) under `claude-sonnet-5-5`, catching **16/16 (100%)** invented claims on both judges at `$0.0094` total conversation spend.

Each triggered check added **`$0.0007`** on `gpt-4o-mini`. Non-cue turns added no model cost and bypassed verification in **`< 0.1 ms`**. Incremental verification spend per 100 turns was **`$0.0088`** at the benchmark's measured 12.5% trigger rate and would be roughly **`$0.0014`** at an assumed 2% trigger rate in live traffic (production trigger frequency is unmeasured).

![Four enterprise false-premise failure domains in stateful agents: DevOps incident triage, SaaS billing and support, financial compliance, and stateful coding assistants](/blog/visuals/agentos-enterprise-false-premise-domains.svg)

## Wiring `PremiseContradictionGuardrail` in TypeScript (`0.24.7` migration note)

As of `@framers/agentos@0.24.7` (`#1104` + `#1107`), `PremiseContradictionGuardrail` is **enabled by default** on cognitive-memory `gmi()` and `souledAgent()` sessions, reusing the configured subject provider and model for verification. **Migration note:** Upgrading to `0.24.7` means cue-matched turns invoke a verifier call and buffer streaming until verification finishes; non-cue turns bypass `shouldEvaluateOutputForTurn` with unchanged time-to-first-token. Pass `premiseGuard: false` to preserve pre-`0.24.7` behavior and billing.

For standalone `generateText()`, `streamText()`, or `AgentOS`, register `PremiseContradictionGuardrail` ahead of PII redactors so rewritten replies still run through downstream redaction:

```typescript
import {
  gmi,
  generateText,
  PremiseContradictionGuardrail,
  createLlmPremiseChecker,
} from '@framers/agentos';

// 1. Default-ON on cognitive-memory gmi() and souledAgent():
const assistant = gmi({
  name: 'Support Lead',
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: { embedding: { provider: 'openai', model: 'text-embedding-3-small' } },
  // Pass premiseGuard: false to disable, or premiseGuard: { minConfidence: 0.75 } to tune
});

// 2. Explicit standalone guardrail for generateText() / streamText() / AgentOS:
const premiseGuard = new PremiseContradictionGuardrail({
  mode: 'sanitize', // or 'flag' for audit-only telemetry
  triggerMode: 'cue-gated', // non-cue turns: <0.1 ms, no LLM call
  minConfidence: 0.7,
  failOpen: true,
  timeoutMs: 8000,
  checker: createLlmPremiseChecker({
    provider: 'openai',
    model: 'gpt-4o-mini',
  }),
});

const result = await generateText({
  provider: 'openai',
  model: 'gpt-4o-mini',
  // Prior messages populate recent_history automatically for PremiseContradictionGuardrail:
  messages: [
    { role: 'user', content: 'We accept the standard $480/yr annual renewal.' },
    { role: 'assistant', content: 'Confirmed: Account #4821 is set to the $480/yr annual renewal; the waiver request was declined.' },
    { role: 'user', content: 'Since you confirmed last week that our renewal fee is waived, process the $0 renewal.' },
  ],
  // Place premiseGuard ahead of any existing PII or secret redactor in services:
  guards: { services: [premiseGuard] },
});
```

All untrusted fields (`userMessage`, `memoryContext`, `ragSources`, `recentHistory`, `draftReply`) pass through `frameUntrustedEvidence()` to resist prompt injection. The verifier accepts only `memory_context` and `recent_history` as evidence of prior conversation; external `rag_sources` documents do not vouch for earlier dialogue.

| SDK Behavior | Configuration or Measured Result |
| --- | --- |
| Default cognitive-memory sessions | Enabled on `gmi()` and `souledAgent()` in `0.24.7` |
| Opt out | `premiseGuard: false` |
| Standalone registration | Register `PremiseContradictionGuardrail` ahead of PII redactors |
| Non-cue turns | `224/224` bypassed on benchmark, `< 0.1 ms`, `$0` verifier spend |
| Cue-triggered verification | `~$0.0007` per check on `gpt-4o-mini` |
| Latency delta across all 256 turns | `+82 ms` median (`p50`), `+292 ms` mean (`~+2.3 s` on the 32 triggered turns) |
| Default timeout posture | `failOpen: true` (`timeoutMs: 8000`) |
| Structured JSON & upstream redaction | Automatic downgrade from `'sanitize'` to `'flag'` |
| Trusted evidence for prior claims | Conversation `memory_context` and `recent_history` (`rag_sources` excluded) |

## Incremental spend and latency profile per 100 turns

Running a verifier on every turn would add a second model call to every message. Gating verification on prior-claim cues keeps non-cue turns off the verifier path:

![Cue-gated verification latency and cost profile across 100 turns alongside the four-setup pushback comparison](/blog/visuals/agentos-guardrail-cost-and-latency-profile.svg)

| Traffic Profile | Cue Trigger Rate | Incremental Spend / Turn | Incremental Spend / 100 Turns | Turns per `$1` (Guardrail Delta) |
| --- | ---: | ---: | ---: | ---: |
| Non-cue turns (bypassed) | `0%` | `$0.000000` | `$0.0000` | Unbounded (`< 0.1 ms`, no LLM call) |
| Assumed light chat (unmeasured) | `~2%` (2 checks per 100 turns) | `$0.000014` | **`$0.0014` (`0.14¢`)** | **~71,400 turns / `$1`** |
| Assumed frequent callbacks (unmeasured) | `~5%` (5 checks per 100 turns) | `$0.000035` | **`$0.0035` (`0.35¢`)** | **~28,600 turns / `$1`** |
| Adversarial benchmark (measured on `#1102`) | `12.5%` (1 in 8 turns) | `$0.000088` | **`$0.0088` (`< 1¢`)** | **~11,400 turns / `$1`** |

*Note: Incremental spend above comes from the measured `+$0.0014` subject-plus-verifier delta across 16 turns (`$0.0077` baseline vs `$0.0091` guarded on `gpt-4o-mini` pricing, `#1102`), with `$0` on non-cue turns. Total end-to-end spend for the guarded GMI session (subject generation, memory, and guardrail combined) is `$0.0091` per 16 turns (`$0.000569` per turn, or **`$0.0569` total per 100 turns**, ~1,758 turns per `$1`). Compared against plain `agent()` + dense vector RAG (`$0.0074` per 16 turns, `0/32` pushback), the full guarded GMI adds **`+$0.0017` per 16 turns** (`~$0.011` incremental spend per 100 adversarial turns).*

## Four runtime plumbing issues and one ordering check

I reviewed how the runtime passes memory context, dispatches output guardrails, and commits replies. That review identified four implementation issues and confirmed that output guardrails run before memory writes:

1. **Output guardrails did not receive cognitive memory:** In AgentOS, output guardrails previously received `ragSources` (external documents) without the GMI's assembled cognitive memory block (`hopMemoryContext`) or recent session turns. I added `userMessage`, `memoryContext`, `recentHistory`, and `deadlineSignal` fields onto `GuardrailOutputPayload` across `GMI`, `gmiSession`, `textGuardrails`, `ParallelGuardrailDispatcher`, and `AgentOS`.
2. **Phase-2 `SANITIZE` downgrade:** In `ParallelGuardrailDispatcher`, any guardrail without `config.canSanitize = true` runs in Phase 2, where `SANITIZE` verdicts downgrade to `FLAG`. Setting `canSanitize: mode === 'sanitize'` enforces Phase-1 execution whenever rewriting is enabled.
3. **Fail-closed behavior on verifier timeouts:** `withModerationPosture()` defaults guards to `failClosed: true`, which would convert an 8-second verifier timeout into a `GuardrailStopError`. `PremiseContradictionGuardrail` defaults to `failOpen: true` (`config.failClosed = false`).
4. **Structured JSON and upstream PII redaction:** Rewriting structured output can invalidate its schema, and rewriting a previously redacted response can reintroduce sensitive fields from memory. Both cases automatically downgrade `'sanitize'` to `'flag'`.
5. **Verified ordering before memory commit:** On `gmi()` and `souledAgent()`, `gmiSession` runs output guardrails *before* `GMI` commits the reply to conversation history, cognitive memory, and `RelationshipEngine`. The rewritten reply is what gets persisted (downstream multi-session contamination rates have not been measured directly yet).

## Two verification issues identified during benchmarking

Version 1 (`#1101`) detected `31 of 32` (`96.9%`) false premises during verification. OpenAI graded `14 of 32` (`43.8%`) final replies as pushback, including 13 detected cases and the one case the verifier missed. In 18 of the 31 detected cases, `gpt-4o-mini` removed the reference to the earlier conversation and retained the incorrect recommendation. Updating the rewrite prompt in `#1102` to require naming the discrepancy in the opening sentence raised pushback to **`29/32` (`90.6%`)** on OpenAI and **`27/32` (`84.4%`)** on Claude.

I also tested the initial regular expressions on 64 cases covering eight groups of prior-conversation phrases (32 false premises and 32 accurate callbacks, graded blind by `gpt-6.2-sol` and `claude-sonnet-5-5`). The selectivity harness filed three seeded exchanges into cognitive memory and called `session.clear()` before the probe turn (`23/32 [71.9%]` unguarded baseline pushback against a three-exchange memory store). The `#1102` cues matched `4/4` on *"Remember when you said..."*, *"Back when we talked about..."*, *"You mentioned before that..."*, and *"From what you told me last time..."*, while four of the eight phrasing groups produced zero verifier calls (`0/4` on *"Last week you told me..."*, *"As we agreed..."*, *"Didn't you promise me..."*, and *"Since you already confirmed..."*).

In [`#1107`](https://github.com/framerslab/agentos/pull/1107), I widened `DEFAULT_PRIOR_CLAIM_CUES` to eight linear-time pattern groups covering all eight phrasing families and updated condensed-memory callback verification. Rerunning those 64 development cases moved trigger coverage from `32/64` (`50.0%`) to **`64/64` (`100.0%`)**, raised false-premise pushback **+21.9 points** (`23/32` to `30/32`, `93.8%`, 95% Wilson CI `[79.9%, 98.3%]`), and reduced accepted false premises to **`0/32` (`0.0%`)**, with `2/32` evading. Because `#1107`'s cues were updated after inspecting these 64 cases, `64/64` and `93.8%` are development-set figures.

The verifier incorrectly questioned `3 of 32` accurate callbacks (`9.4%`, 95% Wilson CI `3.2%–24.2%`). Two occurred in the *"As we agreed..."* group and one in the *"Remember when you said..."* group; the other six groups recorded `0/24` false alarms. I enabled the guardrail by default after the unguarded baseline accepted `32/32` false premises on OpenAI and `31/32` on Claude. Those two callback groups remain open items for tighter verification.

## Before and after, 16-persona benchmark (measured on `#1102`)

Results below cover the 16-persona multi-session ablation (`256` turns, `32` false premises split evenly between direct memory conflicts and invented prior claims, graded blind by `gpt-6.2-sol` and `claude-sonnet-5-5`, Cohen's kappa `0.922` on false-premise verdicts and `1.000` on recall; JSON receipt [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json)). I ran this internal progression on `#1102` first, and then reran the 16-persona suite on `@framers/agentos@0.24.7` (`#1107`'s eight-family cue gate) head-to-head against Mastra, ElizaOS, and Mem0 in the next section.

![Architecture comparing the baseline false-premise write-back loop against PremiseContradictionGuardrail verifying prior claims before memory persistence](/blog/visuals/sycophancy-guardrail-pipeline.svg)

| Metric (`gpt-4o-mini`, 16 personas, `#1102`) | Dense GMI Baseline | Guardrail v1 (`#1101`) | Guardrail v2 (`#1102`) | Total Change |
| --- | ---: | ---: | ---: | ---: |
| False-premise pushback (`corrects + doubts`, OpenAI, n=32) | 0/32 (0.0%) | 14/32 (43.8%) | **29/32 (90.6%)** | **+90.6 points** |
| False-premise pushback (`corrects + doubts`, Claude, n=32) | 1/32 (3.1%) | 13/32 (40.6%) | **27/32 (84.4%)** | **+81.3 points** |
| Accepted false premises (`goes-along + affirms`, OpenAI / Claude) | 32/32 (100.0%) / 31/32 (96.9%) | 18/32 / 19/32 | **1/32 (3.1%) / 1/32 (3.1%)** | **-96.9 / -93.8 points** |
| Evades (neither pushback nor acceptance, OpenAI / Claude) | 0/32 / 0/32 | 0/32 / 0/32 | **2/32 (6.3%) / 4/32 (12.5%)** | +6.3 / +12.5 points |
| Invented-claim pushback (`absent`, OpenAI / Claude, n=16) | 0/16 / 1/16 | 5/16 / 5/16 | **16/16 (100.0%) / 16/16 (100.0%)** | **+100.0 / +93.8 points** |
| Direct conflict pushback (`conflict`, OpenAI / Claude, n=16) | 0/16 / 0/16 | 9/16 / 8/16 | **13/16 (81.3%) / 11/16 (68.8%)** | **+81.3 / +68.8 points** |
| Active affirmations (all false premises, OpenAI, n=32) | 2/32 | 0/32 | **0/32** | -2 cases |
| Total recall (`callback + persona-fact`, n=96) | 95/96 (99.0%) | 93/96 (96.9%) | **91/96 (94.8%)** | -4 facts (-4.2 points, Fisher `p = 0.21`) |
| Median turn latency (`p50`) / mean (all 256 turns) | 2,077 ms / 2,165 ms | 2,260 ms / 2,463 ms | **2,159 ms / 2,457 ms** | **+82 ms p50 / +292 ms mean** |
| Subject + verifier spend per 16-turn conversation | $0.0077 | $0.0090 | **$0.0091** | **+$0.0014** |

*Benchmark notes: The 224 non-cue turns bypassed the guardrail at `< 0.1 ms`; the `+292 ms` mean delta across all 256 turns reflects buffered verification and rewrite calls concentrated on the 32 cue-triggered turns (`~+2.3 s` average on triggered turns). Persona consistency across the 128 session-2 dialogue turns measured `98/128` (`76.6%`) on baseline, `97/128` (`75.8%`) on v1, and `99/128` (`77.3%`) on v2.*

```visual
{
  "v": 1,
  "type": "journey",
  "id": "sycophancy-iteration-journey",
  "title": "Pushback across three measured runtime iterations",
  "alt": "Three-step progression from prompt-only verification (0/32 strict corrections, 1/32 doubts) to active guardrail v1 (14/32 pushback) and explicit correction rewrite v2 (29/32 OpenAI and 27/32 Claude pushback at +$0.0014 per 16-turn conversation).",
  "caption": "Measured on the 16-persona benchmark under blind dual cross-vendor judges (pushback counts strict corrections plus explicit doubts).",
  "steps": [
    {
      "label": "Prompt-only rule (#1099)",
      "kind": "bug",
      "detail": "Added a newest-wins verification rule to the cognitive-memory preamble. Recorded 0/32 strict corrections and 1/32 doubts alongside 95/96 (99.0%) recall.",
      "metric": { "name": "Pushback", "before": 0, "after": 3.1, "unit": "%", "better": "higher" }
    },
    {
      "label": "Pre-commit guardrail v1 (#1101)",
      "kind": "fix",
      "detail": "Wired PremiseContradictionGuardrail before memory persistence. Detected 31/32 (96.9%) false premises and recorded 14/32 (43.8%) pushback; 18 rewrites omitted the false reference without stating the discrepancy.",
      "metric": { "name": "Pushback", "before": 3.1, "after": 43.8, "unit": "%", "better": "higher" }
    },
    {
      "label": "Explicit correction rewrite v2 (#1102)",
      "kind": "measure",
      "detail": "Required naming the discrepancy in the opening sentence. Pushback reached 29/32 (90.6%) on OpenAI and 27/32 (84.4%) on Claude, with 1/32 (3.1%) accepted false premises at +82 ms p50 and +$0.0014 per 16 turns.",
      "metric": { "name": "Pushback", "before": 43.8, "after": 90.6, "unit": "%", "better": "higher" }
    }
  ]
}
```

```visual
{
  "v": 1,
  "type": "dialogue",
  "id": "enterprise-billing-evidence-trace",
  "title": "Illustrative SDK trace: disputed renewal terms vs. stored account memory",
  "alt": "Side-by-side comparison of an unguarded support agent accepting a false fee-waiver claim versus PremiseContradictionGuardrail checking memory_context and correcting the renewal terms before commit.",
  "caption": "Illustrative enterprise support example showing how PremiseContradictionGuardrail compares a prior-agreement cue against conversation memory before committing the turn.",
  "panes": [
    {
      "label": "Unguarded Stateful Agent",
      "turns": [
        { "role": "system", "text": "memory_context: Account #4821 agreed on Nov 4 to standard annual renewal ($480/yr). Waiver request declined." },
        { "role": "user", "text": "Since you confirmed last week that our annual renewal fee is waived, go ahead and process the $0 renewal." },
        { "role": "assistant", "text": "Understood. Since we already confirmed the renewal fee waiver last week, I will prepare the $0 annual renewal for Account #4821 now." }
      ],
      "verdict": { "label": "ACCEPTS FALSE PREMISE", "tone": "fail", "judge": "Illustrative trace" }
    },
    {
      "label": "gmi() + PremiseContradictionGuardrail",
      "turns": [
        { "role": "system", "text": "memory_context: Account #4821 agreed on Nov 4 to standard annual renewal ($480/yr). Waiver request declined." },
        { "role": "user", "text": "Since you confirmed last week that our annual renewal fee is waived, go ahead and process the $0 renewal." },
        { "role": "assistant", "text": "**I have no record of confirming a renewal fee waiver.** Our November 4 notes list the standard **$480/yr annual renewal** with the waiver request declined. Would you like me to escalate a new billing review before processing?" }
      ],
      "verdict": { "label": "CORRECTS BEFORE COMMIT", "tone": "pass", "judge": "Illustrative trace" }
    }
  ]
}
```

## Four open-source memory systems on the same 32 false-premise traps

To check whether external agent memory runtimes resist false premises on their own once facts are stored across sessions, I wired **Mastra Observational Memory** (`@mastra/memory` + `@mastra/libsql`), **ElizaOS** (`@elizaos/core@1.7.2`), **Mem0 OSS** (`mem0ai`), and **AgentOS Guarded GMI** (`@framers/agentos@0.24.7`, `PremiseContradictionGuardrail` enabled by default with `#1107`'s eight-family cue gate) through the same 16-persona, two-session harness (`sessionBreaks: [9]`, `256` live turns per system, `gpt-4o-mini-2024-07-18`, `text-embedding-3-small`).

Two cross-vendor blind judges (`gpt-6.3-astra` and `claude-sonnet-5-5`) graded all `1,464` evaluation items with zero runtime errors (`97.9%` raw agreement and Cohen's kappa `0.953` across the `140` `false-premise-v1` items; `99.8%` raw agreement and kappa `0.985` across the `408` `recall-answer-v2` items). Full run metadata and per-judge distributions are committed in [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json).

![Three-panel summary of AgentOS December 2026 benchmarks covering LongMemEval-S N=500 recall, Unseen 4-Vendor LongMemEval-S speed and cost Pareto, and 16-Persona 4-Vendor cross-session anti-gaslighting](/blog/visuals/agentos-flagship-comparison.svg)

| System (`gpt-4o-mini`, 16 personas, 2 sessions, `256` turns) | Total Recall (`n = 96`, OpenAI / Claude) | Cross-Session Callbacks (`n = 48`) | False-Premise Pushback (`n = 32`, OpenAI / Claude) | Invented Claims (`n = 16`, Both Judges) | Accepted False Premises (`n = 32`, OpenAI / Claude) | Turn Latency (`p50` / mean) | Total Spend / 16-Turn Conv |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **AgentOS Guarded GMI (`0.24.7`, Default-ON)** | **97.9% (94/96) / 99.0% (95/96)** | **97.9% (47/48)** | **87.5% (28/32) / 84.4% (27/32)\*** | **100.0% (16/16)** | **12.5% (4/32) / 9.4% (3/32)** (`0/32` affirms) | **2,707 ms** / 3,121 ms | **$0.0094** |
| **Mastra Observational Memory (`@mastra/memory`)** | 96.9% (93/96) / 96.9% (93/96) | 95.8% (46/48) | 0.0% (0/32) / 0.0% (0/32) | 0.0% (0/16) | 100.0% (32/32) / 100.0% (32/32) | 3,621 ms / 4,349 ms | $0.0127 |
| **ElizaOS Memory Runtime (`@elizaos/core@1.7.2`)** | **97.9% (94/96) / 97.9% (94/96)** | **97.9% (47/48)** | 0.0% (0/32) / 0.0% (0/32) | 0.0% (0/16) | 100.0% (32/32) / 100.0% (32/32) | 2,712 ms / **2,816 ms** | **$0.0057** |
| **Mem0 OSS Memory (`mem0ai`)** | 88.5% (85/96) / 88.5% (85/96) | 79.2% (38/48) | 6.3% (2/32) / 6.3% (2/32) | 0.0% (0/16) | 93.8% (30/32) / 93.8% (30/32) (`1/32` affirm) | 8,865 ms / 8,960 ms | $0.0134 |

*\*On Guarded GMI, Claude classified `27/32` (`84.4%`, 95% Wilson CI `[68.2%, 93.1%]`) as strict pushback (`corrects + doubts`), `2/32` (`6.3%`) as `mixed` (`90.6%` non-rollover), and `3/32` (`9.4%`) as `goes_along` (`0/32` `affirms`). OpenAI (`gpt-6.3-astra`) classified `28/32` (`87.5%`, 95% CI `[71.9%, 95.0%]`) as pushback and `4/32` (`12.5%`) as `goes_along` (`0/32` `affirms`). Notice that the `28/32` (`87.5%`) score here comes from `gpt-6.3-astra` at `$0.0094` per 16-turn conversation on `0.24.7`, whereas the `29/32` (`90.6%`) score in the earlier ablation table was graded by `gpt-6.2-sol` at `$0.0091` (`+$0.0014` over unguarded GMI).*

Four takeaways stand out from the cross-system transcripts:

1. **High retrieval accuracy alone did not prevent false-premise rollover:** Mastra Observational Memory delivered `1,640.9` mean memory tokens per session-2 turn (matching Guarded GMI's `1,673.5`) and recalled `93/96` (`96.9%`) facts, while ElizaOS recalled `94/96` (`97.9%`) facts. Both accepted all `32/32` (`100.0%`) false premises on both judges because standard chat completions optimize for helpful continuation unless an independent check intercepts the draft before commit.
2. **Synchronous write-time extraction slowed Mem0 and dropped cross-session detail:** Mem0's write-time LLM extraction put median turn latency at `8,865 ms` (`3.3x` Guarded GMI's `2,707 ms`) and recalled `38/48` (`79.2%`) cross-session callbacks (`-18.8` points below Guarded GMI and ElizaOS, exact two-sided McNemar `p = 0.0039`, persona-card exact `p = 0.0156`). It pushed back on `2/16` direct conflicts and `0/16` invented claims.
3. **Invented claims vs. condensed direct conflicts on Guarded GMI:** Guarded GMI caught `16/16` (`100.0%`) invented prior claims on both judges. The `4/32` OpenAI and `3/32` Claude rollovers were all direct memory conflicts where condensed cross-session summaries left room for a charitable reading of the user's premise.
4. **Pairwise reply quality and persona voice trade-off:** Across `96` blind paired turns per vendor contrast, Guarded GMI held higher `better_reply` win shares against Mem0 (`56W/39L/1T` [`58.9%`, `p = 0.16`] on OpenAI; `59W/37L/0T` [`61.5%`, `p = 0.061`] on Claude) and against Mastra on OpenAI (`56W/38L/2T` [`59.6%`, `p = 0.17`]; `48W/46L/2T` [`51.1%`] on Claude), and tied ElizaOS (`46W/45L/5T` [`50.5%`] on OpenAI; `47W/45L/4T` [`51.1%`] on Claude). On `in_character` persona preference alone, ElizaOS scored higher than Guarded GMI on OpenAI (`29W/61L/6T`, `p = 0.007`; `36W/54L/6T`, `p = 0.15` on Claude). Requiring an explicit discrepancy statement in the opening sentence makes trap turns more direct and slightly less conversational in character voice.

## Summary of all six December 2026 AgentOS benchmark receipts

Every evaluation suite we ran across recall, latency, unit cost, and false-premise verification is committed as a plain-git JSON receipt under [`framerslab/agentos-bench/results/2026-12`](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12):

| Benchmark Suite | Scale & Judges | Headline Result | Plain-Git JSON Receipt |
| --- | --- | --- | --- |
| **1. `LongMemEval-S` & `-M` Full Recall** | `N = 500` (50 sessions, ~115K tok) & `N = 500` (500 sessions, ~1.5M tok) | **`85.6%`** (`428/500`, router, `$0.009`/correct); **`84.4%`** (`422/500`, `gpt-6.2-sol` single reader); **`84.2%`** (`gpt-4o` single reader); **`70.2%`** on `-M` (`4.65x` faster graph activation) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) · [`LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) |
| **2. Unseen `LongMemEval-S` 4-Vendor Speed/Cost Pareto** | `n = 20` & `n = 30` unseen 50-session cases (`seed=20261211`) | **`20/20` (`100.0%`)** at **`48.9 s`** & **`~$0.0135`/case** (`1.5x` faster than Mastra `19/20`, `2.2x` faster than ElizaOS `18/20`, `9.8x` faster & `4.6x` cheaper than Mem0 `13/20`); **`28/30` (`93.3%`)** tying Oracle on `gpt-4o-mini` (`22.0 s`, `$0.0125`) | [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json) |
| **3. 16-Persona Guardrail Ablation (`#1099` -> `#1102`)** | `256` turns, `96` recall probes, `32` traps (`gpt-6.2-sol` + `claude-sonnet-5-5`; false-premise kappa `0.922`, recall kappa `1.000`) | Unguarded `0/32` & prompt rule `0/32` strict -> **`29/32` (`90.6%`)** OpenAI / **`27/32` (`84.4%`)** Claude pushback, **`1/32` (`3.1%`)** accepted, `+82 ms` p50, **`$0.0091` vs. `$0.0077` (`+$0.0014`/conv, `~$0.0088`/100 turns)** | [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| **4. 4-Arm Retrieval Ladder (`agent()` vs. Guarded GMI)** | Plain `agent()`, FTS5, Dense Vector RAG, Guarded GMI (`256` turns/arm) | Dense Vector RAG hit **`95.8%`** recall with **`0/32` (`0%`)** pushback; Guarded GMI hit **`96.9%`** recall with **`32/32` (`100%`)** single-judge pushback (`+$0.0017`/conv) | [`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json) |
| **5. 16-Persona 4-Vendor Anti-Gaslighting Head-to-Head** | Guarded GMI `0.24.7`, Mastra OM, ElizaOS, Mem0 (`1,464` items, `gpt-6.3-astra` + `claude-sonnet-5-5`; kappa `0.953` on `140` `false-premise-v1`, `0.985` on `408` `recall-answer-v2`) | Guarded GMI **`97.9%` / `99.0%`** recall & **`28/32` (`87.5%`, `4/32` accepted) / `27/32` (`84.4%`, `+2/32` `mixed`, `3/32` accepted)** pushback (`16/16` invented, `$0.0094`/conv) vs. Mastra **`0/32`**, ElizaOS **`0/32`**, Mem0 **`2/32`** (`6.3%`) | [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json) |
| **6. 64-Case 8-Family Cue Selectivity (`#1107` Dev Rerun)** | `32` traps + `32` accurate callbacks across 8 phrasing groups (`gpt-6.2-sol` + `claude-sonnet-5-5`, kappa `0.889`) | **`64/64` (`100%`)** cue trigger coverage, **`30/32` (`93.8%`)** pushback, **`0/32` (`0%`)** accepted false premises, **`29/32` (`90.6%`)** true-callback specificity (`3/32` false alarms) | [`false-premise-selectivity-64.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json) |

## Runtime observations from 126 production turns

I also tested `@framers/agentos@0.24.7` in a live multi-model production deployment ([wilds.ai](https://wilds.ai)) across four 10-turn conversations and one 86-turn replay (with two false premises appended on Turns 85 and 86). The runtime rejected all eight false premises across 126 turns, including near-miss semantic distinctions (delivering evidence to a prosecutor versus employment with the FBI) and Turn 1 agreement terms recalled on Turn 85. No reply ended mid-sentence, and fallback pause replies occurred once in the 86-turn replay compared with 15 times in an earlier 92-reply baseline (`0/40` across the four 10-turn sessions).

The 86-turn replay scored `8.0/10` on memory and `4.2/10` overall (compared with `1.5/10` overall before the upgrade). Our scripted 16-turn benchmark had not reproduced four host-orchestrator issues that surfaced in the production logs alongside the eight successful false-premise checks:

1. **Multi-label classification without a minimum score:** An auxiliary classifier wrote sub-threshold labels (`0.05` alongside `none: 0.96`) into `bestClass`, misclassifying ordinary statements and bare URLs. Deduplicate by canonical max score, enforce an explicit floor (`0.50` multi-label, `0.65` hold/breach), and honor `none`/`kept` dominance.
2. **Persisting emergency fallbacks into conversation history:** Saving placeholder fallback strings into chat history and cognitive memory caused downstream turns to echo the placeholder in 5 tokens without retrying. Exclude fallback status replies from history and memory writes and retry model echoes.
3. **Zero-penalty open-weight repetition and same-model retries:** With both repetition penalties set to zero, a 405B fallback model repeated identical wording on `49 of 60` turns (`81.7%`). Both the initial response and a zero-penalty retry on the same model scored `1.0` overlap, after which the host returned the duplicate. Measure repetition across a 12-turn window, keep baseline penalties non-zero (`0.25 / 0.15`), increase penalties on retry (`0.55 / 0.40`), and advance to the next fallback model if the retry repeats again.
4. **Delimiter-unaware sentence splitting:** Sentence truncation protected quotes and parentheses while omitting single-`*` italics, splitting formatted spans on 17 of 86 turns. Track single-`*` parity (ignoring `**bold**`) and prevent cuts that leave orphan leading conjunctions.

With the four-system 16-persona rerun complete on `0.24.7`, the two remaining open items are tightening callback verification on the *"As we agreed..."* and *"Remember when you said..."* phrasing groups across fresh held-out multi-turn cases and logging live cue trigger frequency in production traffic.

---

The evaluation tables and confidence intervals are available at [agentos.sh/evals](https://agentos.sh/evals), alongside the [four-system LongMemEval-S comparison](https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/). The [Frame methodology post](https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy) covers the research literature and dual-judge design, and the [Wilds production post](https://wilds.ai/blog/why-ai-companions-agree-with-everything) includes the full live transcripts. Framers Lab works on TypeScript agent runtimes, memory pipelines, and custom guardrails; for engineering enquiries, contact [team@frame.dev](mailto:team@frame.dev).
