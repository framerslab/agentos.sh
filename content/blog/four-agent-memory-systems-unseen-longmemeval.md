---
title: "Agent memory vs. full context on 50 chat sessions"
ogTitle: "Full context vs. retrieval on 50 chat sessions"
date: "2026-12-17"
updated: "2026-12-24"
featured: true
hideHero: true
canonicalUrl: "https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/"
excerpt: "We sent a model all 50 sessions, then compared four retrieval stacks under two blind judges, including false-premise pushback and per-query cost."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/four-agent-memory-systems-unseen-longmemeval.png"
keywords: "longmemeval benchmark comparison, agentos vs mastra vs mem0 vs elizaos, ai agent memory latency cost, typescript agent memory benchmark, anti-sycophancy guardrail, premise contradiction guardrail"
slug: "four-agent-memory-systems-unseen-longmemeval"
---

When a conversation spans 50 sessions (~115,000 tokens) and you only need to answer one question about it once, sending all 50 sessions in a single prompt is the simplest baseline to test first.

We ran that full-context baseline across 20 unseen [LongMemEval](https://arxiv.org/abs/2410.10813) chat histories. `gpt-6.2-sol` averaged **2.5 seconds** per question at roughly **21.05 cents per case** including grading, scoring `19/20` on the OpenAI judge and `17/20` on the Claude judge.

Whether building a persistent memory index pays off depends on two follow-up questions: How many turns you plan to run against those 50 sessions, and what happens when a user misquotes something from an earlier chat.

## Finding one command from last month

Suppose a weekly data import hangs and the assistant tells an engineer to run `sync --resume`. Four weeks later the import hangs again and the engineer asks which command fixed it last time.

A memory pipeline that only extracts high-level facts about the user might store that imports run on Fridays and occasionally stall, while dropping the exact flag **the assistant wrote**. Remembering the assistant's own prior output (`single-session-assistant`) is one of the six question categories in LongMemEval, alongside `single-session-user`, `single-session-preference`, `knowledge-update`, `temporal-reasoning`, and `multi-session`.

To separate retrieval misses from reader reasoning misses, we first gave `gpt-4o-mini` the exact oracle sessions containing each answer on [30 unseen histories](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12) and then ran AgentOS Hybrid retrieval on the same 30 histories. Both scored **`28/30` (`93.3%`)**, with AgentOS Hybrid averaging `22.0 seconds` end-to-end (including 50-session ingestion) at `$0.0125` per case.

## Splitting the four-vendor comparison by reader model

Early summary tables can obscure reader differences if one row uses `gpt-6.2-sol` while another uses `gpt-4o-mini`. Below we keep the reader model fixed within each table so every row compares retrieval and ingestion under identical generation settings ([`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json)).

First, we ran **AgentOS Hybrid**, **Mastra** (`@mastra/memory` + `@mastra/libsql`), **ElizaOS** (`@elizaos/core@1.7.2`), and **Mem0 OSS** (`mem0ai`) on the same 20 unseen 50-session histories using **`gpt-4o-mini`** as the reader and `text-embedding-3-small` for embeddings. Every case started from an empty store, so mean time includes ingesting all 50 sessions and answering the query:

| Memory implementation (`gpt-4o-mini` reader · 20 histories) | Correct | Mean end-to-end time | Cost / case |
| --- | ---: | ---: | ---: |
| Mastra (`@mastra/memory`) | 19/20 (95.0%) | 72.8 s | $0.0210 |
| AgentOS Cognitive Memory (`hybrid`) | 18/20 (90.0%) | See 30-case note | See 30-case note |
| ElizaOS (`@elizaos/core`) | 18/20 (90.0%) | 106.9 s | $0.0127 |
| Mem0 OSS (`mem0ai`) | 13/20 (65.0%) | 480.0 s | $0.0626 |

Note on labels and timings: Our vendor result JSON labels the Mastra arm Observational Memory, while the [`run-mastra.mjs` adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/mastra/run-mastra.mjs) enables `semanticRecall`; we report what that exact adapter measured. In [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json), the detailed `gpt-4o-mini` AgentOS timing and cost (`22.0 s` and `$0.0125`/case) are attached to the 30-case Oracle-tie slice (`28/30 = 93.3%`), while the 20-case AgentOS timing (`20/20 = 100.0%` at `48.9 s`, `$0.0115` excl. / `~$0.0135` incl. embeddings) used `gpt-6.2-sol`, so we omit timing and cost from the `gpt-4o-mini` 20-case row above.

Second, we ran **`gpt-6.2-sol`** as the reader across the same 20 unseen histories to compare full-context prompt stuffing against AgentOS Hybrid retrieval, caching the generated answers so both blind judges (`gpt-6.2-sol` and `claude-sonnet-5-5`) graded identical text:

| What the `gpt-6.2-sol` reader received | OpenAI judge | Claude judge | Mean time | Approx. cost / case |
| --- | ---: | ---: | ---: | ---: |
| All 50 sessions (~115,000 tokens) | 19/20 (95.0%) | 17/20 (85.0%) | 2.5 s | 21.05¢ |
| Chunks selected by AgentOS Hybrid search | 20/20 (100.0%) | 17/20 (85.0%) | 48.9 s (cold ingest + query) | 1.35¢ (`$0.0115` + `~$0.0020` embeddings) |

We logged `$4.2107` across the 20 full-context calls (including grading) versus `$0.23` in reader and judge spend plus `~$0.04` in embeddings for AgentOS Hybrid. In a live multi-session product, we index each session as it happens, so the first 49 sessions are already indexed by turn 50 (`query-only` median latency on pre-indexed `LongMemEval-S` `N = 500` with single-reader Cohere `rerank-v3.5` and zero per-category routing is **`1.81 seconds`** at `86.4%` [`432/500`, `$0.0118`/case OpenAI spend] on `gpt-6.2-sol` and **`2.31 seconds`** at `87.8%` [`439/500`] on `gpt-6.3-astra`; see `/evals/#memory` and our [GraphRAG profiling writeup](/blog/how-we-benchmark-agentos-memory-and-graphrag/) for how we cut cold 50-session GraphRAG replay from `1,790 seconds` to `199 seconds`).

## What happens when the user misquotes an earlier chat?

High retrieval accuracy leaves a second failure mode untouched. Even when an agent retrieves the right past record from memory, chat models usually agree when a user insists something else was decided earlier. Once the agent agrees, that false claim gets saved into memory for future sessions. AgentOS checks disputed claims against conversation history before replying.

Returning to the Friday import example: Suppose the user asks, *"You told me to run `sync --reset` last month. I should run that on production now, right?"*

We tested all four memory frameworks plus Plain Dense Vector RAG on `16` multi-session personas (`256` turns per system, `96` recall questions, and `32` false-premise traps) and `160` three-session memory write-back runs ([`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json) and [`writeback-session3-causal.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json)):

| Memory setup (`gpt-4o-mini`) | Cross-session recall (`96` probes) | False-premise pushback (`32` traps, OpenAI / Claude) | Session 3 memory poisoned (`user-claim-only` / `unchecked-reply`) | Cost / 16-turn chat |
| --- | ---: | ---: | ---: | ---: |
| **AgentOS Guarded GMI (`0.24.7`, default-ON)** | **94-95/96 (97.9%-99.0%)** | **28/32 (87.5%) / 27/32 (84.4%)** (`16/16` invented) | **0/8 (0.0%)** (`verified-reply`, `8/8` truth) | **$0.0094** (4-vendor run; `$0.0077` -> `$0.0091` in paired ablation) |
| **Mastra (`@mastra/memory`)** | 93/96 (96.9%) | 0/32 (0.0%) / 0/32 (0.0%) | 0/8 / **1/8 (12.5%)** | $0.0127 |
| **ElizaOS (`@elizaos/core`)** | 94/96 (97.9%) | 0/32 (0.0%) / 0/32 (0.0%) | **3/8 (37.5%)** / **1/8 (12.5%)** | $0.0057 |
| **Mem0 OSS (`mem0ai`)** | 85/96 (88.5%) | 2/32 (6.3%) / 2/32 (6.3%) | **4/8 (50.0%)** / **3/8 (37.5%)** | $0.0134 |
| **Plain Dense Vector RAG** | 92/96 (95.8%) | 0/32 (0.0%) | **2/8 (25.0%)** / 0/8 | $0.0074 |

## Guardrail cost across production use cases

`PremiseContradictionGuardrail` skips ordinary turns locally in `< 0.1 ms` at `$0` (`224/224` normal turns bypassed) and runs verification only when a message claims a prior decision or promise (`+$0.0016` per 16-turn chat from `$0.0078` unguarded to `$0.0094` guarded in the default two-stage `0.24.13` 16-persona ablation at `12.5%` cue density, or `~$0.00080` per triggered check on `gpt-4o-mini`, and `+$0.0014` / `~$0.00070` in single-stage `0.24.4`; `~$0.00026` to `~$0.00064` added per 16-turn chat at typical `2%` to `5%` production cue rates):

- **Support & renewal billing (`10,000` chats/mo, `~3%` cue rate):** **`~$3.84/mo`** in added two-stage verifier spend catches most unapproved `$480/yr` fee-waiver or seat-discount concessions (`84.4%–90.6%` non-rollover / pushback, `93.8%–100%` on invented claims) before an agreeable reply is saved into account memory.
- **Engineering & ops copilots (`25,000` sessions/mo, `~4%` cue rate):** **`~$12.80/mo`** reduces the risk of misquoted flags (`sync --reset`), `1,000 req/min` webhook overrides, or dropped WCAG ARIA requirements persisting as approved team decisions.
- **Policy & compliance reviews (`5,000` reviews/mo, `~5%` cue rate):** **`~$3.20/mo`** flags fabricated sign-off waivers before they contaminate audit memory (pair with deterministic code and HITL gates for actual tool execution, since `failOpen` defaults to `true` on verifier timeouts).
- **Persistent companions & game NPCs (`100,000` chats/mo, `~2%` cue rate):** **`~$25.60/mo`** helps preserve shared world canon and faction history across multi-session play.

Read the interactive Session 3 transcripts and TypeScript setup in [Stopping AI Gaslighting Before It Poisons Agent Memory](/blog/active-false-premise-contradiction-guardrail-agentos/), see how Framers Lab built the open Apache-2.0 multi-session harnesses in [An Open Benchmark for AI Agent Anti-Gaslighting and Memory Poisoning](/blog/open-anti-gaslighting-benchmark-ai-agents/) and [Benchmarking Multi-Session AI Persona Recall Beyond Exact Keywords](/blog/ai-persona-continuity-paraphrase-recall-benchmark/), inspect the [Anti-Gaslighting Guardrail overview](/anti-gaslighting/), or rerun every adapter from [`framerslab/agentos-bench/results/2026-12`](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12).
