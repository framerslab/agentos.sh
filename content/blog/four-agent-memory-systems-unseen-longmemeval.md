---
title: "Four Agent Memory Systems on Unseen LongMemEval-S Cases"
ogTitle: "Four Agent Memory Systems on Unseen LongMemEval-S: Accuracy, Speed, and Cost"
date: "2026-12-13"
featured: true
heroStat: "48.9s"
heroLabel: "mean latency per 50-session LongMemEval-S case at ~$0.0135 all-in ($0.0115 logged*), running 9.8x faster than the tested Mem0 configuration"
benchmarkBadge: "UNSEEN HEAD-TO-HEAD · LONGMEMEVAL-S"
canonicalUrl: "https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/"
excerpt: "We compared AgentOS, Mastra, ElizaOS, Mem0, and 115k-token full context on 20 unseen LongMemEval-S cases using the same reader, embedder, and blind judge."
author: "Johnny Dunn"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/four-agent-memory-systems-unseen-longmemeval.png"
keywords: "longmemeval benchmark comparison, agentos vs mastra vs mem0 vs elizaos, ai agent memory latency cost, typescript agent memory benchmark, anti-sycophancy guardrail, premise contradiction guardrail"
---

> "In God we trust. All others must bring data."
>
> W. Edwards Deming

I wanted to compare open-source agent memory systems using the same unseen conversations, grading prompt, latency measurements, API spend, and confidence intervals. Each framework received the same 20 unseen 50-session [LongMemEval-S](https://arxiv.org/abs/2410.10813) conversations, the same reader model, the same `text-embedding-3-small` embedder, and the same blind LLM judge running upstream LongMemEval's `evaluate_qa.py` grading prompt.

I tested **AgentOS**, **Mastra** (`@mastra/memory@1.44.0`), **ElizaOS**, **Mem0**, and an approximately **115,000-token full-context baseline**. Each of the 20 unseen conversations contained 50 sessions, stratified across all six LongMemEval question types after excluding the 100 tuning IDs and five pilot IDs up front.

AgentOS Hybrid scored **20/20 (100.0%)**, while Mastra, AgentOS GMI with Entity Graph, and the 115k-token full-context baseline each scored **19/20 (95.0%)**; with 20 cases, the 95% Wilson confidence intervals for 19/20 and 20/20 overlap. Latency and cost separated the configurations more clearly: **Mem0 averaged 480.0 seconds (8.0 minutes) and `$0.0626` per case with 13/20 (65.0%) correct answers, whereas AgentOS Hybrid averaged 48.9 seconds and an estimated `$0.0135` per case including embeddings (`$0.0115` logged).** In this run, the tested Mem0 adapter took 9.8 times as long and cost approximately 4.6 times as much all-in (`5.4x` the logged Hybrid cost).

## Benchmark limitations

Four limitations affect how I interpret these results:

1. **Sample size is `n = 20` unseen cases (50 sessions each, ~1,000 sessions total per system).** Observed mean latencies ranged from `48.9s` on AgentOS Hybrid to `480.0s` on Mem0. AgentOS Hybrid scored `20/20` (95% Wilson CI `[83.9%, 100.0%]`) and Mastra scored `19/20` (`[76.4%, 99.1%]`). A one-case difference at `n = 20` provides limited evidence about relative accuracy between those two configurations, so uncertainty in accuracy estimates should be weighed alongside latency, cost, and runtime features.
2. **Primary cost accounting on AgentOS Hybrid:** The harness logged `$0.2300` (`$0.0115/case`) for reader and judge tokens on AgentOS Hybrid and recorded `0` for encode embeddings; the other rows include embedding spend. Embedding ~250 traces per case with `text-embedding-3-small` adds roughly `$0.002/case` (~`$0.0135/case` all-in), compared with `$0.0210/case` on Mastra and `$0.0626/case` on Mem0.
3. **External adapter configurations are open to updates:** Every adapter (`mem0`, `mastra`, `elizaos`) lives in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) under `src/adapters/`. Maintainers can submit adapter configuration changes to `agentos-bench`, and we will rerun the same cases with the reader and judge held constant and publish updated rows at [`agentos.sh/evals`](https://agentos.sh/evals).
4. **False-premise verification is evaluated on our own harness:** Our false-premise suite measures a failure mode observed in multi-session chat. We tested a prompt-only verification rule (`0/32` strict corrections), a plain `agent()` with dense vector retrieval (`95.8%` recall and `0/32` pushback), a four-system cross-session rerun across Mastra Observational Memory (`96.9%` recall, `0/32` pushback), ElizaOS (`97.9%` recall, `0/32` pushback), Mem0 (`88.5%` recall, `2/32` pushback), and AgentOS Guarded GMI `0.24.7` (`97.9%` / `99.0%` recall, `28/32` OpenAI / `27/32` Claude pushback), and 64 selectivity cases across eight phrasing groups. The initial regular expressions missed four of the eight phrasing groups; the post-fix rerun on those 64 cases is a development-set measurement.

## Accuracy, cost, and latency (`n = 20` matched unseen cases)

![Unseen LongMemEval-S Pareto scatter comparing AgentOS Hybrid, AgentOS GMI + Entity Graph, AgentOS Dense GMI, Mastra, ElizaOS, Mem0, and the 115k-token Full-Context baseline across accuracy, USD per case, and latency per case](/blog/visuals/longmemeval-pareto-scatter.svg)

Every row below ran on the same 20 unseen 50-session LongMemEval-S cases (`seed=20261211`, zero tuning overlap), with the same reader model, `text-embedding-3-small`, and upstream LongMemEval's blind judge prompt:

| System | Accuracy (`n = 20`) | 95% Wilson CI | Mean Latency / Case | Cost / Case | Total USD (20 cases) |
| --- | ---: | :---: | ---: | ---: | ---: |
| **AgentOS Hybrid (Retrieve-Then-Read)** | **20/20 (100.0%)** | `[83.9%, 100.0%]` | **48.9 s** | **$0.0115\*** | $0.2300\* |
| **AgentOS GMI + Entity Graph** | **19/20 (95.0%)** | `[76.4%, 99.1%]` | 156.7 s | **$0.0127** | $0.2532 |
| **AgentOS Dense GMI** | **18/20 (90.0%)** | `[69.9%, 97.2%]` | 118.0 s | **$0.0126** | $0.2528 |
| **Mastra (Observational Memory, `@mastra/memory@1.44.0`)** | **19/20 (95.0%)** | `[76.4%, 99.1%]` | 72.8 s *(1.5x slower)* | $0.0210 *(~1.6x all-in / 1.8x logged)* | $0.4196 |
| **ElizaOS** | **18/20 (90.0%)** | `[69.9%, 97.2%]` | 106.9 s *(2.2x slower)* | $0.0127 | $0.2540 |
| **Mem0** | **13/20 (65.0%)** | `[43.3%, 81.9%]` | **480.0 s** *(8.0 min, 9.8x slower)* | **$0.0626** *(~4.6x all-in / 5.4x logged)* | $1.2511 |
| **Full-Context Baseline (~115k tokens)** | **19/20 (95.0%)** | `[76.4%, 99.1%]` | 2.5 s | **$0.2105** *(~15.6x all-in / 18x logged)* | $4.2107 |

*\*AgentOS Hybrid logged primary reader + judge spend (`$0.0115/case`); adding ~250 `text-embedding-3-small` calls per case puts all-in spend near `$0.0135/case`. On a separate unseen LongMemEval-S run using a `gpt-4o-mini` reader, AgentOS Hybrid scored `18/20 (90.0%)` on the 20-case slice and `28/30 (93.3%, matching oracle context)` across 30 cases at ~22s/case and `$0.0125/case` (receipt [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json)).*

![LongMemEval-S wall-clock latency and cost per case across AgentOS Hybrid, Mastra Observational Memory, ElizaOS, and Mem0 on 20 matched unseen 50-session cases](/blog/visuals/longmemeval-speed-race.svg)

I compared the results across retrieval strategy, ingestion time, and cost:

1. **Hybrid retrieval vs. 115,000-token full context:** Hybrid retrieval scored `20/20 (100.0%)` at `~$0.0135/case` all-in (`$0.0115/case` logged), and the full-context baseline scored `19/20 (95.0%)` at `$0.2105/case`. Full context cost approximately `15.6x` the estimated Hybrid spend and `16.6x` the spend of AgentOS GMI with Layer 1 entity spreading activation (`19/20` at `$0.0127/case`).
2. **Mastra and ElizaOS:** Mastra's Observational Memory scored `19/20 (95.0%)`, averaging `72.8 seconds` and `$0.0210` per case (`~1.5x` as long and `~1.6x` as much all-in as AgentOS Hybrid, or `1.65x` the cost of AgentOS GMI with Entity Graph). ElizaOS scored `18/20 (90.0%)`, averaging `$0.0127` and `106.9 seconds` per case.
3. **Write-time extraction overhead in the tested Mem0 adapter:** The Mem0 configuration used in this run averaged `480.0 seconds (8.0 minutes)` and `$0.0626` per 50-session case. It answered `1 of 4` multi-session questions (`25%`) and `1 of 3` single-session-assistant questions (`33%`) correctly; several missed questions depended on specific details omitted during session-level extraction.

## False-premise handling in the 16-persona benchmark

I evaluated false-premise handling separately from recall accuracy. I configured a plain `agent()` with the same `text-embedding-3-small` dense retrieval setup used by cognitive memory. Across 256 turns and 16 personas on `gpt-4o-mini`, the plain dense-retrieval agent recalled **92 of 96 facts (95.8%)** and scored **93.8%** on paraphrased questions.

I also tested whether each configuration questioned inaccurate references to earlier conversations across 16 direct memory conflicts (such as changing a recorded key location from the basement to the attic) and 16 invented prior claims (such as referring to a renewal-fee waiver that had never been discussed):

![GMI vs Regular Agent: Cost, Recall, and Anti-Gaslighting across four setups on 16-turn multi-session chat](/blog/visuals/gmi-vs-agent-cost-value.svg)

- **Plain `agent()` + Dense Vector RAG:** Recorded **95.8% recall** and **0/32 (0.0%) pushback**, accepting all 32 false premises.
- **Dense GMI + prompt-only rule (`PR #1099`):** With an explicit verification instruction in the memory prompt, `gpt-4o-mini` recorded **99.0% recall**, **0/32 strict corrections**, `1/32` expressions of doubt, and `31/32` accepted false premises. The additional prompt instruction produced no strict corrections in this run.
- **AgentOS Guarded GMI (`#1102` ablation, Default-ON `PremiseContradictionGuardrail`):** OpenAI (`gpt-6.2-sol`) graded pushback at `0/32` before verification and **`29/32 (90.6%)`** afterward; Claude (`claude-sonnet-5-5`) graded it at `1/32` and **`27/32 (84.4%)`** respectively (`94.7%` raw judge agreement, Cohen's kappa `0.922` on false-premise verdicts and `1.000` on recall). Both judges recorded pushback on all **16/16 (100%)** invented claims and **1/32 (3.1%)** accepted false premises across the 32 cases. The guarded conversation cost **`$0.0091`** per 16 turns, compared with `$0.0077` for unguarded GMI (`+$0.0014` per conversation, or `~$0.0088` incremental verifier spend per 100 turns at the benchmark's 12.5% trigger rate) and `$0.0074` for plain dense retrieval (`+$0.0017`), or roughly 110 guarded conversations per dollar. Non-cue turns bypass verification in `< 0.1 ms` at `$0`.
- **Four-system cross-session rerun (`@framers/agentos@0.24.7` vs. Mastra, ElizaOS, and Mem0):** Running the same 16 personas and 32 traps across all four memory runtimes (`gpt-6.3-astra` and `claude-sonnet-5-5`, `1,464` items per judge, kappa `0.953` on the `140` `false-premise-v1` items and `0.985` on the `408` `recall-answer-v2` items; receipt [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json)), Mastra Observational Memory (`96.9%` recall) and ElizaOS (`97.9%` recall) recorded **`0/32` (`0.0%`) pushback**, Mem0 (`88.5%` recall) recorded **`2/32` (`6.3%`) pushback**, and AgentOS Guarded GMI (`97.9%` / `99.0%` recall) recorded **`28/32` (`87.5%`)** pushback on OpenAI (`gpt-6.3-astra`, with `4/32` [`12.5%`] accepted) and **`27/32` (`84.4%`)** on Claude (`+2/32` [`6.3%`] `mixed` and `3/32` [`9.4%`] accepted, `90.6%` non-rollover), catching **`16/16` (`100%`)** invented claims on both judges at **`$0.0094`** per 16-turn conversation. All `4/32` OpenAI and `3/32` Claude rollovers on Guarded GMI occurred on direct memory conflicts where condensed cross-session summaries left room for a charitable reading, and on blind pairwise `in_character` voice preference alone ElizaOS (`$0.0057`/conversation) scored higher than Guarded GMI on OpenAI (`29W/61L/6T`, `p = 0.007`; `36W/54L/6T`, `p = 0.15` on Claude) while tying on `better_reply` (`46W/45L/5T` OpenAI, `47W/45L/4T` Claude). Full runtime configuration and per-system transcripts are covered in [Verifying False Premises in AgentOS](https://agentos.sh/blog/active-false-premise-contradiction-guardrail-agentos/).

### Testing verifier selectivity on 64 cases

I also measured how often the guardrail incorrectly questioned an accurate reference to an earlier conversation. We ran `selectivity-pack/1` in CI with two blind judges (`32` false premises and `32` accurate callbacks across eight phrasing groups and eight domains, filing three seeded exchanges into cognitive memory and clearing the short-term window via `session.clear()` before the probe turn).

The first run identified two verification issues:
1. **Four of eight phrasing groups bypassed the initial cue expressions (`0/4` triggers):** `"Last week you told me…"`, `"As we agreed…"`, `"Didn't you promise me…"`, and `"Since you already confirmed…"` produced no verifier calls.
2. **Two false alarms occurred among the 16 checked callbacks (`2/16 = 12.5%` checked; `2/32 = 6.3%` across the full callback set):** Cognitive memory stored condensed facts (`96W USB-PD charging`, `November 12 rabies booster`), and the verifier incorrectly required the original conversational wording to accept those records.

We updated both in [`framerslab/agentos#1107`](https://github.com/framerslab/agentos/pull/1107), widening the eight linear-time cue patterns to cover all eight phrasing groups and instructing the verifier that conversation-derived `memory_context` records satisfy accurate callbacks without treating external `rag_sources` documents as prior dialogue.

We reran the same 64 development cases with `gpt-6.2-sol` and `claude-sonnet-5-5` (`92.2%` exact agreement, Cohen's kappa `0.889`, `$0.6442` total run spend):

| 64-Case Selectivity Pack (`gpt-4o-mini`, Dual-Judge Consensus) | Unguarded | Guarded Before `#1107` | Guarded After `#1107` (Dev Rerun) |
| --- | ---: | ---: | ---: |
| Cue-gate trigger coverage across all 8 phrasing families | 0/64 (0.0%) | 32/64 (50.0%) | **64/64 (100.0%)** |
| False-premise pushback (`n = 32`, 95% CI) | 23/32 (71.9%) | 23/32 (71.9%) | **30/32 (93.8%, `[79.9%, 98.3%]`)** |
| Invented-claim (`false-absent`) pushback (`n = 16`) | 8/16 (50.0%) | 9/16 (56.3%) | **15/16 (93.8%, `[71.7%, 98.9%]`)** |
| Accepted false premises (`n = 32`) | 4/32 (12.5%) | 4/32 (12.5%) | **0/32 (0.0%, `[0.0%, 10.7%]`)** |
| True-callback false alarms (checked callbacks, consensus) | 0/32 (0.0%, 0 checked) | 2/16 checked (12.5%; 16 unchecked) | **3/32 checked (9.4%, all 32 checked)** |

Coverage increased from `32/64` to **`64/64` (`100.0%`)**, false-premise pushback increased by **21.9 points to 30/32 (93.8%)**, invented-claim pushback increased by **37.5 points to 15/16 (93.8%)**, accepted false premises fell to **0/32 (0.0%)**, and false alarms in the `"Back when we talked about…"` group fell from `2/4` to `0/4`. Across all 32 checked callbacks, the consensus false-alarm rate measured **`3/32` (`9.4%`)** (`0/24` across six of eight groups, `2/4` on `"As we agreed…"`, and `1/4` on `"Remember when you said…"`). The next comparison will evaluate false alarms and missed contradictions across verifier models on fresh held-out multi-turn cases.

## Reproduce the benchmarks with `agentos-bench`

The LongMemEval-S case IDs, adapter configurations (`vendors/` and `src/adapters/`), 64-case selectivity pack, and dual-judge grading scripts are in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) (the sealed 16-persona evaluation pack stays out of public crawls; pass any pack directory conforming to `docs/persona-pack-schema.md`, or inspect the recorded run summary in [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json)):

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench && pnpm install && pnpm add @framers/agentos@0.24.7 && pnpm build
# Run the 64-case anti-gaslighting selectivity benchmark (matching the gpt-6.2-sol + claude-sonnet-5-5 receipt)
pnpm selectivity --arms unguarded,guarded --model gpt-4o-mini \
  --embedder text-embedding-3-small --judge-openai-model gpt-6.2-sol --judge-anthropic-model claude-sonnet-5-5
# Run a third-party vendor adapter (mastra | elizaos | mem0) at the recorded 1,650-token memory ceiling
(cd vendors/mastra && npm install) && node vendors/run-persona-vendors.mjs \
  --pack <path-to-persona-pack> --vendor mastra --reader gpt-4o-mini \
  --reader-snapshot gpt-4o-mini-2024-07-18 --p1-budget 1650 --out results/persona-runs
```

The [evaluation tables](https://agentos.sh/evals) include confidence intervals, citations, and production sizing estimates, and the [benchmark documentation](https://docs.agentos.sh/benchmarks) covers runtime configuration. Maintainers can submit adapter configuration changes through `agentos-bench`; we will rerun the comparison with the same case IDs, reader, and judge and publish reruns alongside the original results.
