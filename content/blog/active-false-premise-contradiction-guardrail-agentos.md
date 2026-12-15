---
title: "Verifying False Premises in AgentOS ($0.0088 per 100 Turns)"
slug: "active-false-premise-contradiction-guardrail-agentos"
ogTitle: "AgentOS False-Premise Verification: Cost, Latency, and SDK Config"
date: "2026-12-13"
featured: false
heroStat: "$0.0088"
heroLabel: "incremental verifier spend per 100 turns at a 12.5% trigger rate (accepted false premises down to 1/32 on both blind judges)"
benchmarkBadge: "GUARDRAIL ARCHITECTURE · AGENTOS"
canonicalUrl: "https://agentos.sh/blog/active-false-premise-contradiction-guardrail-agentos/"
excerpt: "Our dense memory baseline recalled 95 of 96 facts and accepted 32/32 false premises. I added pre-commit verification to @framers/agentos at $0.0088 per 100 turns."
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

I then moved verification into an output guardrail that runs before the reply is saved on cue-matched turns (`PremiseContradictionGuardrail`, shipped across [`#1101`](https://github.com/framerslab/agentos/pull/1101), [`#1102`](https://github.com/framerslab/agentos/pull/1102), [`#1104`](https://github.com/framerslab/agentos/pull/1104), and [`#1107`](https://github.com/framerslab/agentos/pull/1107), enabled by default on cognitive-memory `gmi()` and `souledAgent()` in `@framers/agentos@0.24.7`). Measured on `#1102`, accepted false premises dropped to **1/32 (3.1%)** on both blind judges, with pushback reaching **29/32 (90.6%)** on OpenAI, **27/32 (84.4%)** on Claude, and **16/16 (100%)** on invented claims across both judges.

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

I also tested the initial regular expressions on 64 cases covering eight groups of prior-conversation phrases (32 false premises and 32 accurate callbacks, graded blind by `gpt-6.2-sol` and `claude-sonnet-5-5`). The selectivity harness ran without a session break, so the 3-turn history remained in context on unguarded turns (`23/32 [71.9%]` baseline pushback). The `#1102` cues matched `4/4` on *"Remember when you said..."*, *"Back when we talked about..."*, *"You mentioned before that..."*, and *"From what you told me last time..."*, while four of the eight phrasing groups produced zero verifier calls (`0/4` on *"Last week you told me..."*, *"As we agreed..."*, *"Didn't you promise me..."*, and *"Since you already confirmed..."*).

In [`#1107`](https://github.com/framerslab/agentos/pull/1107), I widened `DEFAULT_PRIOR_CLAIM_CUES` to eight linear-time pattern groups covering all eight phrasing families and updated condensed-memory callback verification. Rerunning those 64 development cases moved trigger coverage from `32/64` (`50.0%`) to **`64/64` (`100.0%`)**, raised false-premise pushback **+21.9 points** (`23/32` to `30/32`, `93.8%`, 95% Wilson CI `[79.9%, 98.3%]`), and reduced accepted false premises to **`0/32` (`0.0%`)**, with `2/32` evading. Because `#1107`'s cues were updated after inspecting these 64 cases, `64/64` and `93.8%` are development-set figures.

The verifier incorrectly questioned `3 of 32` accurate callbacks (`9.4%`, 95% Wilson CI `3.2%–24.2%`). Two occurred in the *"As we agreed..."* group and one in the *"Remember when you said..."* group; the other six groups recorded `0/24` false alarms. I enabled the guardrail by default after the unguarded baseline accepted `32/32` false premises on OpenAI and `31/32` on Claude. Those two callback groups remain open items for tighter verification.

## Before and after, 16-persona benchmark (measured on `#1102`)

Results below cover the 16-persona multi-session suite (`256` turns, `32` false premises split evenly between direct memory conflicts and invented prior claims, graded blind by `gpt-6.2-sol` and `claude-sonnet-5-5`, Cohen's kappa `0.922` on false-premise verdicts and `1.000` on recall). `#1107`'s widened cues have not been rerun on this 16-persona suite yet.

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

## Runtime observations from 126 production turns

I also tested `@framers/agentos@0.24.7` in a live multi-model production deployment ([wilds.ai](https://wilds.ai)) across four 10-turn conversations and one 86-turn replay (with two false premises appended on Turns 85 and 86). The runtime rejected all eight false premises across 126 turns, including near-miss semantic distinctions (delivering evidence to a prosecutor versus employment with the FBI) and Turn 1 agreement terms recalled on Turn 85. No reply ended mid-sentence, and fallback pause replies occurred once in the 86-turn replay compared with 15 times in an earlier 92-reply baseline (`0/40` across the four 10-turn sessions).

The 86-turn replay scored `8.0/10` on memory and `4.2/10` overall (compared with `1.5/10` overall before the upgrade). Our scripted 16-turn benchmark had not reproduced four host-orchestrator issues that surfaced in the production logs alongside the eight successful false-premise checks:

1. **Multi-label classification without a minimum score:** An auxiliary classifier wrote sub-threshold labels (`0.05` alongside `none: 0.96`) into `bestClass`, misclassifying ordinary statements and bare URLs. Deduplicate by canonical max score, enforce an explicit floor (`0.50` multi-label, `0.65` hold/breach), and honor `none`/`kept` dominance.
2. **Persisting emergency fallbacks into conversation history:** Saving placeholder fallback strings into chat history and cognitive memory caused downstream turns to echo the placeholder in 5 tokens without retrying. Exclude fallback status replies from history and memory writes and retry model echoes.
3. **Zero-penalty open-weight repetition and same-model retries:** With both repetition penalties set to zero, a 405B fallback model repeated identical wording on `49 of 60` turns (`81.7%`). Both the initial response and a zero-penalty retry on the same model scored `1.0` overlap, after which the host returned the duplicate. Measure repetition across a 12-turn window, keep baseline penalties non-zero (`0.25 / 0.15`), increase penalties on retry (`0.55 / 0.40`), and advance to the next fallback model if the retry repeats again.
4. **Delimiter-unaware sentence splitting:** Sentence truncation protected quotes and parentheses while omitting single-`*` italics, splitting formatted spans on 17 of 86 turns. Track single-`*` parity (ignoring `**bold**`) and prevent cuts that leave orphan leading conjunctions.

I plan to rerun the 16-persona benchmark with the expanded `#1107` cues and test a fresh set of callbacks across a session break. Measuring production trigger frequency in live traffic is the other open step.

---

The evaluation tables and confidence intervals are available at [agentos.sh/evals](https://agentos.sh/evals), alongside the [four-system LongMemEval-S comparison](https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/). The [Frame methodology post](https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy) covers the research literature and dual-judge design, and the [Wilds production post](https://wilds.ai/blog/why-ai-companions-agree-with-everything) includes the full live transcripts. Framers Lab works on TypeScript agent runtimes, memory pipelines, and custom guardrails; for engineering enquiries, contact [team@frame.dev](mailto:team@frame.dev).
