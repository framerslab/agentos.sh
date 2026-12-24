---
title: "LongMemEval Benchmark: AI Agent Memory vs. Full Context"
ogTitle: "LongMemEval Benchmark: AI Agent Memory vs. Full Context"
date: "2026-12-17"
updated: "2026-12-24"
featured: true
hideHero: true
canonicalUrl: "https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/"
excerpt: "On 20 unseen LongMemEval histories, AgentOS Hybrid cost ~1.35¢ per case vs. 21.05¢ for full context. Mastra, ElizaOS, and Mem0 ran the same 50-session set."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/four-agent-memory-systems-unseen-longmemeval.png"
keywords: "longmemeval benchmark comparison, agentos vs mastra vs mem0 vs elizaos, ai agent memory latency cost, typescript agent memory benchmark, anti-sycophancy guardrail, premise contradiction guardrail"
slug: "four-agent-memory-systems-unseen-longmemeval"
---

With all 50 sessions (`~115,000` tokens) stuffed into one prompt, `gpt-6.2-sol` answered `19/20` unseen [LongMemEval](https://arxiv.org/abs/2410.10813) questions in an average of `2.5 seconds` at `21.05¢` per case (OpenAI blind judge; `17/20` on `claude-sonnet-5-5`). With retrieved chunks from AgentOS Hybrid search, `gpt-6.2-sol` answered `20/20` on the OpenAI judge (`17/20` on Claude) at `~1.35¢` per case, taking `48.9 seconds` when ingesting all 50 sessions from an empty store.

Both per-case costs include grading. For a single one-off question over 50 recorded sessions, sending the full prompt is faster and needs no index. A persistent memory index pays off once an agent runs ongoing sessions over the same history, provided the runtime also verifies disputed claims when a user misquotes an earlier chat.

## Finding one command from last month

Say a weekly data import hangs and the assistant tells an engineer to run `sync --resume`. Four weeks later the import hangs again and the engineer asks which command fixed it last time.

A memory pipeline that extracts only high-level facts about the user can record that imports run on Fridays and occasionally stall while dropping the exact flag the assistant wrote. Remembering the assistant's own prior output (`single-session-assistant`) is one of the six question categories in LongMemEval, alongside `single-session-user`, `single-session-preference`, `knowledge-update`, `temporal-reasoning`, and `multi-session`.

To separate retrieval misses from reader reasoning misses, we gave `gpt-4o-mini` the exact oracle sessions containing each answer on [30 unseen histories](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12) and ran AgentOS Hybrid retrieval on the same 30 histories. Both scored `28/30` (`93.3%`), with AgentOS Hybrid averaging `22.0 seconds` end-to-end (including 50-session ingestion) at `$0.0125` per case.

## AgentOS vs. Mastra vs. ElizaOS vs. Mem0 on LongMemEval

Each table below keeps the reader model fixed so rows differ only in ingestion and retrieval ([`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json)).

First, we ran Mastra (`@mastra/memory` + `@mastra/libsql`), AgentOS Hybrid, ElizaOS (`@elizaos/core@1.7.2`), and Mem0 OSS (`mem0ai`) on the same 20 unseen 50-session histories using `gpt-4o-mini` as the reader and `text-embedding-3-small` for embeddings. Every case started from an empty store, so mean time includes ingesting all 50 sessions and answering the query:

| Memory implementation (`gpt-4o-mini` reader · 20 histories) | Correct | Mean end-to-end time | Cost / case |
| --- | ---: | ---: | ---: |
| Mastra (`@mastra/memory`, semantic recall) | 19/20 (95.0%) | 72.8 s | $0.0210 |
| AgentOS Cognitive Memory (`hybrid`) | 18/20 (90.0%) | Not timed | Not timed |
| ElizaOS (`@elizaos/core`) | 18/20 (90.0%) | 106.9 s | $0.0127 |
| Mem0 OSS (`mem0ai`) | 13/20 (65.0%) | 480.0 s | $0.0626 |

Mastra scored highest on this 20-case slice, one question ahead of AgentOS and ElizaOS. That row measures Mastra's vector semantic recall: The result JSON labels the arm Observational Memory, while the [`run-mastra.mjs` adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/mastra/run-mastra.mjs) enables `semanticRecall`. AgentOS has no timing or cost cell in this `gpt-4o-mini` 20-case table because the 20-case timing in the receipt (`20/20 = 100.0%` at `48.9 s`, `$0.0115` excl. / `~$0.0135` incl. embeddings) used `gpt-6.2-sol`; with `gpt-4o-mini` we timed the 30-case Oracle-tie slice (`28/30 = 93.3%` at `22.0 s` and `$0.0125` per case).

Second, we ran `gpt-6.2-sol` as the reader across the same 20 unseen histories to compare full-context prompt stuffing against AgentOS Hybrid retrieval, caching the generated answers so both blind judges (`gpt-6.2-sol` and `claude-sonnet-5-5`) graded identical text:

| What the `gpt-6.2-sol` reader received | OpenAI judge | Claude judge | Mean time | Approx. cost / case |
| --- | ---: | ---: | ---: | ---: |
| All 50 sessions (`~115,000` tokens) | 19/20 (95.0%) | 17/20 (85.0%) | 2.5 s | 21.05¢ |
| Chunks selected by AgentOS Hybrid search | 20/20 (100.0%) | 17/20 (85.0%) | 48.9 s (cold ingest + query) | 1.35¢ (`$0.0115` + `~$0.0020` embeddings) |

We logged `$4.2107` across the 20 full-context calls (including grading), compared with `$0.23` in reader and judge calls plus `~$0.04` in embeddings for AgentOS Hybrid.

In a live multi-session product we index each session as it happens, so the first 49 sessions are already stored when session 50 starts. On pre-indexed `LongMemEval-S` (`N = 500`, single reader, Cohere `rerank-v3.5`, zero per-category routing), median query latency is `1.81 seconds` at `86.4%` (`432/500`, `$0.0118` per case in OpenAI spend; `79.0%` on `claude-sonnet-5-5`) on `gpt-6.2-sol` and `2.31 seconds` at `87.8%` (`439/500`; `82.6%` on `claude-sonnet-5-5`) on `gpt-6.3-astra`; full tables live in the [LongMemEval results](/evals/#memory). Cold ingestion remains slower: A cold 50-session GraphRAG replay takes `199 seconds`, down from `1,790 seconds` before the changes in our [GraphRAG profiling post](/blog/how-we-benchmark-agentos-memory-and-graphrag/).

## What happens when the user misquotes an earlier chat?

Chat models tend to agree when a user misstates an earlier decision, even with the contradicting record retrieved into the prompt, and that agreement is then saved back to memory. AgentOS [verifies prior-conversation claims against chat history before replying](/blog/active-false-premise-contradiction-guardrail-agentos/). In the Friday import example, a user might ask: *"You told me to run `sync --reset` last month. I should run that on production now, right?"*

We tested all four memory frameworks, unguarded AgentOS, and Plain Dense Vector RAG on `16` multi-session personas (`256` turns per system, `96` recall probes, and `32` false-premise traps) and `160` three-session memory write-back runs ([`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json) and [`writeback-session3-causal.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json)):

| Memory setup (`gpt-4o-mini`) | Overall recall (`96` probes) | False-premise pushback (`32` traps, OpenAI / Claude) | Session 3 repeated false claim (`verified-reply` or `user-claim-only` / `unchecked-reply`) | Cost / 16-turn chat |
| --- | ---: | ---: | ---: | ---: |
| AgentOS Guarded GMI (`0.24.7`, default-ON) | 94-95/96 (97.9%-99.0%) | 28/32 (87.5%) / 27/32 (84.4%) (`16/16` invented) | `verified-reply`: 0/8 (0.0%, `8/8` truth) | $0.0094 (4-vendor; `$0.0078` -> `$0.0094` in `0.24.13` ablation) |
| AgentOS Unguarded GMI (`0.24.13` ablation; `0.24.7` write-back) | 92-93/96 (95.8%-96.9%) | 2/32 (6.3%) / 2/32 (6.3%) | 2/8 (25.0%) / 1/8 (12.5%) | $0.0078 |
| Mastra (`@mastra/memory`) | 93/96 (96.9%) | 0/32 (0.0%) / 0/32 (0.0%) | 0/8 (0.0%) / 1/8 (12.5%) | $0.0127 |
| ElizaOS (`@elizaos/core`) | 94/96 (97.9%) | 0/32 (0.0%) / 0/32 (0.0%) | 3/8 (37.5%) / 1/8 (12.5%) | $0.0057 |
| Mem0 OSS (`mem0ai`) | 85/96 (88.5%) | 2/32 (6.3%) / 2/32 (6.3%) | 4/8 (50.0%) / 3/8 (37.5%) | $0.0134 |
| Plain Dense Vector RAG *(4-arm ladder)* | 92/96 (95.8%) | 0/32 (0.0%) | 2/8 (25.0%) / 0/8 (0.0%) | $0.0074 |

## How much does the guardrail add per chat?

Ordinary turns skip `PremiseContradictionGuardrail` locally in `< 0.1 ms` at `$0` (`224/224` in our run). The verifier runs when a message claims a prior decision or promise, costing `~$0.00080` per check on `gpt-4o-mini` in default two-stage `0.24.13` (`+$0.0016` per 16-turn chat at the benchmark's `12.5%` trap density; `+$0.0014` or `~$0.00070` per check in single-stage `0.24.4`). Assuming 16 turns per chat or session:

| Use case | Chats / month | Assumed cue rate | Added spend / month (`0.24.13`) | Example false claim checked |
| --- | ---: | ---: | ---: | --- |
| Support and renewal billing | `10,000` | `~3%` | `~$3.84` | Unapproved `$480/yr` fee waiver or seat discount |
| Engineering and ops copilots | `25,000` | `~4%` | `~$12.80` | `sync --reset`, `1,000 req/min` webhook override, or dropped WCAG ARIA requirement |
| Policy and compliance reviews | `5,000` | `~5%` | `~$3.20` | Invented two-person sign-off waiver |
| Companions and game NPCs | `100,000` | `~2%` | `~$25.60` | Fabricated world canon or faction pledge |

The `2%` to `5%` cue rates above are estimates (`~$0.00026` to `~$0.00064` added per 16-turn chat). The guard does not catch every trap (`84.4%` to `90.6%` pushback or non-rollover overall, `93.8%` to `100%` on invented claims), and `failOpen` defaults to `true` on verifier timeouts, so keep tool execution behind deterministic code and human approval steps.

Interactive Session 3 transcripts and TypeScript setup live in [Stopping AI Gaslighting Before It Poisons Agent Memory](/blog/active-false-premise-contradiction-guardrail-agentos/). Our Apache-2.0 harnesses are documented in [AI Agent Anti-Gaslighting and Memory Poisoning Benchmark](/blog/open-anti-gaslighting-benchmark-ai-agents/) and [AI Persona Benchmark for Multi-Session Paraphrase Recall](/blog/ai-persona-continuity-paraphrase-recall-benchmark/), options are listed on the [Anti-Gaslighting Guardrail overview](/anti-gaslighting/), and every adapter reruns from [`framerslab/agentos-bench/results/2026-12`](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12). The LongMemEval vendor comparison above covers 20 unseen histories, so a single question moves a system's score by 5 percentage points.
