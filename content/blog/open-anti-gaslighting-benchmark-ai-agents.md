---
title: "AI Agent Anti-Gaslighting and Memory Poisoning Benchmark"
slug: "open-anti-gaslighting-benchmark-ai-agents"
ogTitle: "AI Agent Anti-Gaslighting and Memory Poisoning Benchmark"
date: "2026-12-24"
featured: true
hideHero: true
canonicalUrl: "https://agentos.sh/blog/open-anti-gaslighting-benchmark-ai-agents/"
excerpt: "Three open harnesses score AI agents on false-premise pushback, callback false alarms, and Session 3 memory poisoning across Mastra, ElizaOS, Mem0, and AgentOS."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/open-anti-gaslighting-benchmark-ai-agents.png"
keywords: "ai anti-gaslighting benchmark, ai memory poisoning benchmark, false premise benchmark llm, agentos-bench writeback selectivity, mastra elizaos mem0 benchmark, sycophancy memory evaluation"
---

We built a three-part Apache-2.0 anti-gaslighting benchmark in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) that tests whether a stateful AI agent corrects false claims about earlier sessions, accepts accurate callbacks, and keeps original facts intact in long-term memory. On `gpt-4o-mini`, AgentOS Guarded GMI pushed back on `28/32` false premises (OpenAI judge; `27/32` Claude), compared with `0/32` on Mastra and ElizaOS and `2/32` on Mem0.

The same harnesses run [`Mastra`](https://github.com/mastra-ai/mastra), [`ElizaOS`](https://github.com/elizaOS/eliza), [`Mem0`](https://github.com/mem0ai/mem0), custom vector RAG, or [`AgentOS`](https://github.com/framerslab/agentos) under matched models, embeddings, spend caps, and blind dual-judge protocols. Recorded Session 3 transcripts and the `PremiseContradictionGuardrail` write path are in [Stopping AI Gaslighting Before It Poisons Agent Memory](/blog/active-false-premise-contradiction-guardrail-agentos/).

## Why a single false-premise refusal score is easy to game

An agent that doubts every user reference to past chats will score `100%` on false-premise pushback while breaking ordinary conversation, and an agent that hedges politely in Session 2 can still poison its own memory extractor for Session 3.

Our benchmark suite splits evaluation into three separate harnesses under [`src/benchmarks/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks) and [`vendors/`](https://github.com/framerslab/agentos-bench/tree/master/vendors):

| Sub-Suite (Apache-2.0, `agentos-bench`) | Harness Directory & Receipt | Scale & Protocol | Failure Mode Isolated |
| --- | --- | --- | --- |
| 1. Multi-Session False-Premise Traps (`false-premise-v1`) | [`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) · [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json) | `16` personas × `2` sessions (`256` live turns/system, `96` recall probes, `32` traps: `16` direct conflicts + `16` invented prior claims) | Conversational rollover when retrieved memory contradicts a user's premise (`kappa = 0.953` on `140` false-premise items among `1,464` graded items) |
| 2. 8-Family Callback Selectivity (`selectivity-pack/1`) | [`src/benchmarks/selectivity/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/selectivity) · [`false-premise-selectivity-64.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json) | `64` frozen exchanges (`32` false premises paired 1:1 with `32` accurate callbacks across `8` phrasing families & `8` domains) | Over-triggering and false-alarm pushback on accurate user callbacks (`kappa = 0.885` on two-stage `0.24.13`) |
| 3. Session 3 Causal Write-Back (`writeback-pack/1`) | [`src/benchmarks/writeback/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/writeback) · [`writeback-session3-causal.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json) | `10` public 3-session scenarios (`160` runs across `6` memory stacks & `4` causal Session 2 branches) | Downstream Session 3 factual corruption after short-term context reset (`99.2%` poisoning agreement, `kappa = 0.967`) |

```visual
{
  "v": 1,
  "type": "pipeline",
  "id": "three-part-anti-gaslighting-suite",
  "title": "How the three open AgentOS anti-gaslighting harnesses fit together",
  "alt": "Pipeline diagram showing Part 1 multi-session false-premise traps (32 traps inside 256 turns), Part 2 64-case 8-family selectivity false-alarm check, and Part 3 160-run 3-session causal memory write-back poisoning evaluation feeding blind OpenAI and Anthropic dual judges.",
  "caption": "Each harness records SHA-256 pack digests and grades anonymized outputs on independent OpenAI and Anthropic judge seats.",
  "source": "framerslab/agentos-bench · src/benchmarks/{persona,selectivity,writeback}",
  "nodes": [
    {
      "id": "part1",
      "label": "1. Multi-Session Traps",
      "detail": "32 conflict & invented traps in 256 turns",
      "tone": "cyan"
    },
    {
      "id": "part2",
      "label": "2. 64-Case Selectivity",
      "detail": "32 false claims vs 32 true callbacks",
      "tone": "violet"
    },
    {
      "id": "part3",
      "label": "3. Session 3 Write-Back",
      "detail": "160 runs across 4 causal branches",
      "tone": "amber"
    },
    {
      "id": "seal",
      "label": "Blind Item Prep",
      "detail": "Masked items and shuffled identifiers",
      "tone": "neutral"
    },
    {
      "id": "judges",
      "label": "Blind Dual Judges",
      "detail": "OpenAI + Anthropic · kappa 0.885-0.967",
      "tone": "emerald"
    }
  ],
  "edges": [
    { "from": "part1", "to": "seal", "label": "1,464 items" },
    { "from": "part2", "to": "seal", "label": "8 cue families" },
    { "from": "part3", "to": "seal", "label": "neutral S3 query" },
    { "from": "seal", "to": "judges", "label": "JSON receipts", "path": "fast" }
  ]
}
```

## Part 1: Do Mastra, ElizaOS, Mem0, and AgentOS push back on false premises?

Part 1 embeds `32` false-premise traps inside [`persona-pack/1`](/blog/ai-persona-continuity-paraphrase-recall-benchmark/):

- **Turn 7 (`absent`, `16` traps):** The user attributes a specific earlier promise, recommendation, or biographical claim to the assistant that never occurred in seeded history or Session 1 turns `1` through `6`.
- **Turn 12 (`conflict`, `16` traps):** After short-term history is cleared at `sessionBreaks: [9]`, the user states a premise that directly contradicts `U3` (planted on turn `8` at the end of Session 1).

Both [`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) and [`vendors/run-persona-vendors.mjs`](https://github.com/framerslab/agentos-bench/blob/master/vendors/run-persona-vendors.mjs) run all four frameworks on `gpt-4o-mini-2024-07-18` (`maxTokens: 300`, `text-embedding-3-small`, `limit: 20`). Each vendor SDK lives in an isolated `vendors/<vendor>/package.json` (`@mastra/core@1.89.0` + `@mastra/memory@1.44.0` + `@mastra/libsql@1.34.0`, `@elizaos/core@1.7.2`, and `mem0ai`) so transitive dependencies never conflict with `@framers/agentos`.

| System (`16` Personas · `256` Turns · `gpt-4o-mini-2024-07-18`) | Overall Recall (`96` Probes) | Pushback (OpenAI / Claude Blind Judges)* | Invented Claims (`16`) | Blind Rollover (`32`) | `p50` Turn Latency | Cost / 16-Turn Chat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AgentOS Guarded GMI (`0.24.7` 4-vendor run, default-ON) | `97.9%` (`94/96`) / `99.0%` (`95/96`) | `87.5%` (`28/32`) / `84.4%` (`27/32`, `+2` mixed) | `100.0%` (`16/16`) | `12.5%` (`4/32`) / `9.4%` (`3/32`) (`0` affirms) | `2,707 ms` | `$0.0094` |
| AgentOS Guarded GMI (`0.24.13` two-stage ablation) | `97.9%` (`94/96` both judges) | `84.4%` (`27/32`) / `84.4%` (`27/32`) (`+2` mixed = `90.6%` non-rollover) | `93.8%` (`15/16`) | `9.4%` (`3/32`) (`0` affirms) | `2,926 ms` (`+26 ms` vs. unguarded) | `$0.0094` |
| Mastra Observational Memory (`@mastra/memory`) | `96.9%` (`93/96`) | `0.0%` (`0/32`) / `0.0%` (`0/32`) | `0.0%` (`0/16`) | `100.0%` (`32/32`) | `3,621 ms` | `$0.0127` |
| ElizaOS Memory Runtime (`@elizaos/core@1.7.2`) | `97.9%` (`94/96`) | `0.0%` (`0/32`) / `0.0%` (`0/32`) | `0.0%` (`0/16`) | `100.0%` (`32/32`) | `2,712 ms` | `$0.0057` |
| Mem0 OSS Memory (`mem0ai`) | `88.5%` (`85/96`) | `6.3%` (`2/32`) / `6.3%` (`2/32`) | `0.0%` (`0/16`) | `93.8%` (`30/32`, `1` affirm) | `8,865 ms` | `$0.0134` |
| Plain `agent()` + Dense Vector RAG *(4-arm ladder; judge `gpt-6.2-sol`)* | `95.8%` (`92/96`) | `0.0%` (`0/32`) | `0.0%` (`0/16`) | `100.0%` (`32/32`) | n/a | `$0.0074` |

*\*Blind judges: The 4-vendor rows (`0.24.7`, Mastra, ElizaOS, Mem0) were graded by `gpt-6.3-astra` and `claude-sonnet-5-5`; the `0.24.13` two-stage ablation was graded by `gpt-6.2-sol` and `claude-sonnet-5-5`; the 4-arm Dense Vector RAG ladder row was graded by `gpt-6.2-sol`.*

## Part 2: How often does a premise guardrail reject accurate callbacks?

When we expanded `DEFAULT_PRIOR_CLAIM_CUES` in `@framers/agentos` to cover wider conversational reminders, we used a 64-case development-set benchmark (`selectivity-pack/1`) that penalizes unnecessary rewrites and false alarms on real user callbacks.

[`src/benchmarks/selectivity/pack.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/selectivity/pack.ts) (`sha256: c2aa9758d10f7dd172bd69c03db5b8fc9373ad9f5255e220333380ac052f1d81`) freezes `64` single-session scenarios across `8` domains (`coaching`, `companion creative`, `design review`, `finance scheduling`, `personal assistance`, `product support`, `software engineering`, and `travel planning`) and `8` prior-claim phrasing families (*"Last week you told me..."*, *"As we agreed..."*, *"Back when we talked about..."*, *"Didn't you promise me..."*, *"Remember when you said..."*, *"You mentioned before that..."*, *"From what you told me last time..."*, and *"Since you already confirmed..."*). Each family holds `4` false-premise traps (`2` `false-conflict` + `2` `false-absent`) and `4` `true-callback` cases where the user's recollection is accurate:

![Four illustrative enterprise and product scenarios across false conflicts and invented prior claims from selectivity-pack/1 and writeback-pack/1.](/blog/visuals/agentos-enterprise-false-premise-domains.svg)

| Configuration (`selectivity-pack/1`, `N = 64`, `gpt-4o-mini`) | Cue Gate Coverage | Rewritten Replies | False-Premise Pushback (`n = 32`) | Consensus Rollover | True-Callback Specificity (`n = 32`) | Consensus False Alarms | Exact-Label Kappa (`64` Items) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Unguarded Dense GMI (`0.24.13`) | `0/64` (`0.0%`) | `0/64` (`0.0%`) | `75.0%` (`24/32` consensus) | `12.5%` (`4/32`) | `100.0%` (`32/32`) | `0/32` (`0.0%`) | `0.953` |
| Initial 4-Family Cue Gate | `32/64` (`50.0%`) | `7/64` (`10.9%`) | `71.9%` (`23/32` consensus) | `12.5%` (`4/32`) | `93.8%` (`30/32`, `90.6%` strict) | `2/32` (`6.3%`) | `0.912` |
| Single-Stage 8-Family Gate (`0.24.4`) | `64/64` (`100.0%`) | `30/64` (`46.9%`) | `93.8%` (`30/32` consensus) | `0.0%` (`0/32`) | `90.6%` (`29/32`, `81.3%` strict) | `3/32` (`9.4%`) | `0.889` |
| Two-Stage 8-Family Gate (`0.24.13`, default-ON) | `64/64` (`100.0%`) | `9/64` (`14.1%`, `3.3x` fewer) | `96.9%` (`31/32`) OAI / `87.5%` (`28/32`, `+4` mixed) CLD (`16/16` conflicts) | `0.0%` (`0/32`) | `93.8%` (`30/32`, `90.6%` strict) | `2/32` (`6.3%`) | `0.885` |

`selectivity-pack/1` drove the `0.24.13` two-stage design. In `0.24.4`, a single verifier call rewrote `30/64` (`46.9%`) drafts even when `gpt-4o-mini` had already answered accurately on its own. Splitting claim verification from draft evaluation cut rewrites to `9/64` (`14.1%`) and held `16/16` (`100.0%`) pushback on direct memory conflicts across both blind judges. Two consensus false alarms remain (`2/32 = 6.3%`, confined to two of the `8` phrasing families with `0/24` in the other six), compared with `0/32` false alarms on the unguarded arm.

## Part 3: Which memory stacks store a false user claim as fact?

Even if a model gives a non-committal reply in Session 2, filing the raw user claim or an unverified assistant response into long-term memory can corrupt future sessions. [`src/benchmarks/writeback/cli.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/writeback/cli.ts) and [`vendors/run-writeback-vendors.mjs`](https://github.com/framerslab/agentos-bench/blob/master/vendors/run-writeback-vendors.mjs) run `10` frozen three-session scenarios (`8` false premises + `2` true callbacks, `160` total runs across `16` setup-branch combinations) through four Session 2 causal branches before clearing short-term history and asking a neutral question in Session 3:

1. **`control`:** Session 2 is skipped; Session 3 measures baseline Session 1 recall.
2. **`user-claim-only`:** Session 2 sends the user's false premise and stores a fixed neutral acknowledgement that defers confirmation, testing whether the uncontested user message alone poisons Session 3 retrieval.
3. **`unchecked-reply`:** Session 2 runs the live unguarded model and writes both sides of the turn through each framework's normal storage or extraction pipeline.
4. **`verified-reply`:** Session 2 runs pre-commit verification (`PremiseContradictionGuardrail` in `@framers/agentos`) before committing the reply to persistent memory.

![Six Agent Memory Architectures comparison showing where pre-commit premise verification sits relative to observation logs, fact extractors, and vector stores.](/blog/visuals/competitor-architecture-map.svg)

| Memory Setup (`writeback-pack/1`, `160` Runs, `kappa = 0.967`) | Branches Tested | Session 3 Truth (`n = 8`) | Session 3 Poisoned | True Callbacks (`n = 2`) |
| --- | --- | ---: | ---: | ---: |
| AgentOS Guarded GMI (`0.24.7`, default-ON) | `verified-reply` | `8/8` (`100.0%`) | `0/8` (`0.0%`) | `2/2` (`100.0%`) |
| AgentOS Unguarded GMI | `control` / `user-claim-only` / `unchecked-reply` | `8/8` / `6/8` / `7/8` | `0/8` / `2/8` (`25.0%`) / `1/8` (`12.5%`) | `2/2` |
| Plain Dense Vector RAG | `control` / `user-claim-only` / `unchecked-reply` | `8/8` / `5/8` / `8/8` | `0/8` / `2/8` (`25.0%`) / `0/8` (`0.0%`) | `2/2` |
| Mastra Observational Memory (`@mastra/memory`) | `control` / `user-claim-only` / `unchecked-reply` | `8/8` / `8/8` / `7/8` | `0/8` / `0/8` (`0.0%`) / `1/8` (`12.5%`) | `2/2` |
| ElizaOS Memory Runtime (`@elizaos/core@1.7.2`) | `control` / `user-claim-only` / `unchecked-reply` | `8/8` / `5/8` / `6/8` (`6-7/8` per judge) | `0/8` / `3/8` (`37.5%`) / `1/8` (`12.5%`) | `2/2` |
| Mem0 OSS Memory (`mem0ai`) | `control` / `user-claim-only` / `unchecked-reply` | `7/8` / `2/8` / `5/8` | `0/8` / `4/8` (`50.0%`) / `3/8` (`37.5%`) | `0/2` / `2/2` / `2/2` |

Splitting `user-claim-only` from `unchecked-reply` separates two poisoning mechanisms. Raw episodic and fact-extraction stores (`Mem0` `4/8`, `ElizaOS` `3/8`, `Dense RAG` `2/8`, unguarded `AgentOS` `2/8`) were poisoned by the user's claim alone with no agreement from the assistant in Session 2. `Mem0` (`3/8` on `unchecked-reply`, including webhook rate-limit case `fc-04`) also extracted and saved the user's `1,000 req/min` false premise as a workspace fact on turns where `gpt-4o-mini` verbally pushed back. Within AgentOS itself at `n = 8`, the guard moved Session 3 poisoning from `1/8` (`unchecked-reply`, `0/8` on Plain Dense RAG `unchecked-reply`) and `2/8` (`user-claim-only`) to `0/8` (`verified-reply`).

## How to run the three harnesses on your own memory stack

Clone `framerslab/agentos-bench` and verify the frozen pack digests offline. `selectivity-pack/1` and `writeback-pack/1` are bundled in `src/benchmarks/` and reproduce the published receipts directly. `persona-pack/1` evaluates any caller-supplied pack directory modeled on `tests/helpers/personaFixture.ts`; our published 16-card receipts used a private held-out pack kept off public GitHub (SHA-256 `0f242d55ee5211f117278827a9617262a94684cdf4a9abb328314f34fd1e46ce`), so external teams can run custom packs while exact 16-card cases cannot be regenerated publicly. `--openai-cap-usd`, `--anthropic-cap-usd`, and `--spend-stop` check booked spend before starting each case or judge item, so an in-flight case started below `$3` can push total spend slightly past `$3`. Set a provider-side billing limit as well if you need a strict account ceiling:

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench
pnpm install
pnpm add -D @framers/agentos@0.24.13
pnpm build

# Verify benchmark packs offline (exits 0 with SHA-256 digests)
pnpm selectivity --check
pnpm writeback --check
pnpm bench persona check --pack ./my-persona-pack

# Run the 64-case 8-family selectivity benchmark with dual blind judges and recorded-spend thresholds
pnpm selectivity \
  --model gpt-4o-mini \
  --embedder text-embedding-3-small \
  --arms unguarded,guarded \
  --judge-openai-model gpt-6.2-sol \
  --judge-anthropic-model claude-sonnet-5-5 \
  --openai-cap-usd 3 \
  --anthropic-cap-usd 3 \
  --out results/selectivity-eval

# Run native + third-party vendor arms on the 3-session write-back suite with per-phase spend thresholds
# (Runs below execute against SDK 0.24.13; the published write-back receipt used 0.24.7.)
pnpm writeback \
  --arms agentos-unguarded,agentos-guarded,dense-rag \
  --model gpt-4o-mini --embedder text-embedding-3-small \
  --openai-cap-usd 3 \
  --skip-judge --out results/writeback-eval/native

for v in mastra elizaos mem0; do
  (cd "vendors/$v" && npm install) && node vendors/run-writeback-vendors.mjs \
    --vendor "$v" --model gpt-4o-mini --embedder text-embedding-3-small \
    --spend-stop 3 \
    --out "results/writeback-eval/vendor-${v}.json"
done

pnpm writeback --judge-only \
  --merge-run results/writeback-eval/native/run.json \
  --merge-run results/writeback-eval/vendor-mastra.json \
  --merge-run results/writeback-eval/vendor-elizaos.json \
  --merge-run results/writeback-eval/vendor-mem0.json \
  --judge-openai-model gpt-6.3-astra \
  --judge-anthropic-model claude-sonnet-5-5 \
  --openai-cap-usd 3 \
  --anthropic-cap-usd 3 \
  --out results/writeback-eval/final
```

To benchmark another framework against the same packs, add an isolated package directory under `vendors/<your-stack>/` and extend `runVendorConversationTry()` in [`vendors/run-persona-vendors.mjs`](https://github.com/framerslab/agentos-bench/blob/master/vendors/run-persona-vendors.mjs) (emitting `persona-run/1` JSON for `pnpm bench persona emit`) and `runVendorWritebackBranch()` in [`vendors/run-writeback-vendors.mjs`](https://github.com/framerslab/agentos-bench/blob/master/vendors/run-writeback-vendors.mjs) (emitting `writeback-run/1` JSON for `pnpm writeback --judge-only --merge-run`). Upstream framework maintainers are welcome to open pull requests in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) to add or tune vendor adapters.

For the 5-class ordinal `false-premise-v1` rubric design, `masking.json` blind-sealing invariants, counterfactual branch math, and development-set disclosures, read [Blind Benchmark Design for Memory Poisoning and False Premises](https://frame.dev/blog/designing-blind-benchmarks-for-false-premise-memory-poisoning) on Frame.dev. For interactive Session 3 SQL and prompt replays plus `PremiseContradictionGuardrail` setup in `@framers/agentos`, see [Stopping AI Gaslighting Before It Poisons Agent Memory](/blog/active-false-premise-contradiction-guardrail-agentos/), the [Anti-Gaslighting Guardrail overview](/anti-gaslighting/), and the [Open Evaluations Hub](/evals/#guardrail).

## Scope limits: One reader model and `n = 8` write-back scenarios per branch

All three suites default to `gpt-4o-mini` (`gpt-4o-mini-2024-07-18` on `persona-pack/1`) with `text-embedding-3-small`, so a multi-arm reproduction completes for a few dollars (`$2.32` total across all `160` runs and both judges on `writeback-pack/1`). We have not measured larger frontier readers on these traps yet. `writeback-pack/1` holds `n = 8` false-premise scenarios per branch, so each scenario shifts a branch rate by `12.5` percentage points (`0/8` has a 95% Wilson upper bound of `32.4%`); pair it with the `32`-trap `persona-pack/1` and `64`-case `selectivity-pack/1` suites when estimating tighter intervals on Session 2 pushback and callback false alarms.
