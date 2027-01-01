---
title: "LongMemEval Benchmark: AI Agent Memory vs. Full Context"
ogTitle: "LongMemEval Benchmark: AI Agent Memory vs. Full Context"
date: "2026-12-17"
updated: "2026-12-28"
featured:
  true
hideHero:
  true
canonicalUrl: "https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/"
excerpt: "Four memory libraries answered the same 20 unseen LongMemEval questions. Mastra led with 19 right. Full context ran faster than AgentOS and cost more."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/four-agent-memory-systems-unseen-longmemeval.png"
keywords: "longmemeval benchmark comparison, agentos vs mastra vs mem0 vs elizaos, ai agent memory latency cost, typescript agent memory benchmark, anti-sycophancy guardrail, premise contradiction guardrail"
slug: "four-agent-memory-systems-unseen-longmemeval"
---

We gave `gpt-6.2-sol` the same unseen [LongMemEval](https://arxiv.org/abs/2410.10813) questions twice, once with every past chat in the prompt and once with chunks from AgentOS search. One judge put AgentOS one answer ahead and the other scored them level. AgentOS cost 1.35¢ a question against 21.05¢, and full context was faster.

<details>
<summary>Scores, timings, and token counts for the 20 unseen questions</summary>

With all 50 conversations (`~115,000` tokens) in a single prompt, `gpt-6.2-sol` answered `19/20` questions in `2.5 seconds` on average at `21.05¢` per case on the OpenAI blind judge (`17/20` on Claude). With retrieved chunks from AgentOS Hybrid search, `gpt-6.2-sol` answered `20/20` on the OpenAI judge (`17/20` on Claude) at `~1.35¢` per case, taking `48.9 seconds` when indexing all 50 conversations from an empty database.

</details>

Both per-case costs include grading. For a single one-off question over 50 recorded chats, sending the full prompt is faster and needs no index. A persistent memory index pays off once an assistant runs ongoing chats over the same history, provided the runtime also verifies disputed claims when someone misquotes an earlier conversation.

## Finding one command from last month

An engineer asks an assistant how to recover a stalled Friday data import, and it tells them to run `sync --resume`. Four weeks later the import stalls again, and in a new chat they ask which command fixed it. A memory layer that extracts only high-level facts about the user remembers that Friday imports stall while dropping the exact flag the assistant wrote.

Remembering the assistant's own earlier output is one of the six question types in LongMemEval, alongside user facts, user preferences, updated facts, temporal ordering, and multi-session synthesis. To separate retrieval misses from reader reasoning misses, we gave `gpt-4o-mini` the exact oracle conversations containing each answer across 30 unseen histories and ran AgentOS Hybrid search on the same 30 histories. Both got 28 of 30 right, and AgentOS averaged `22.0 seconds` a question.

<details>
<summary>30-question oracle comparison cost and ingestion note</summary>

Both the oracle run and AgentOS Hybrid scored `28/30` (`93.3%`), with AgentOS Hybrid averaging `22.0 seconds` end-to-end (including loading all 50 sessions into an empty store) at `$0.0125` per case.

</details>

## AgentOS vs. Mastra vs. ElizaOS vs. Mem0 on LongMemEval

Each table below keeps the reader model fixed so rows differ only in ingestion and retrieval.

First, we ran Mastra (`@mastra/memory` + `@mastra/libsql`), AgentOS Hybrid, ElizaOS (`@elizaos/core`), and Mem0 OSS (`mem0ai`) across the same 20 unseen 50-session histories using `gpt-4o-mini` as the reader and `text-embedding-3-small` for embeddings. Every case started from an empty store, so mean time includes indexing all 50 sessions and answering the question:

| Memory implementation (`gpt-4o-mini` reader · 20 histories) | Correct | Mean end-to-end time | Cost / case |
| --- | ---: | ---: | ---: |
| Mastra (`@mastra/memory`, semantic recall) | 19/20 (95.0%) | 72.8 s | $0.0210 |
| AgentOS Cognitive Memory (hybrid search) | 18/20 (90.0%) | 22.0 s* | $0.0125* |
| ElizaOS (`@elizaos/core`) | 18/20 (90.0%) | 106.9 s | $0.0127 |
| Mem0 OSS (`mem0ai`) | 13/20 (65.0%) | 480.0 s | $0.0626 |

Mastra scored highest on this 20-case slice, one question ahead of AgentOS and ElizaOS (exact McNemar `p = 1.0`). That row measures Mastra's vector semantic recall (`semanticRecall` enabled in our vendor adapter). \*AgentOS Hybrid's `gpt-4o-mini` end-to-end time (`22.0 s`, `3.3×` faster than Mastra) and cost (`$0.0125` per case, `40%` lower than Mastra) were measured across the 30-case `gpt-4o-mini` oracle comparison slice (`28/30 = 93.3%`, tying the gold-session oracle) containing these 20 histories.

<details>
<summary>Timed AgentOS runs on 20 and 30 histories</summary>

Our timed 20-case run (`20/20` at `48.9 s`, `~$0.0135` per case including embeddings) used `gpt-6.2-sol`; with `gpt-4o-mini` we timed the 30-case oracle comparison slice (`28/30` at `22.0 s` and `$0.0125` per case), which includes these 20 histories.

</details>

Second, we ran `gpt-6.2-sol` as the reader across the same 20 unseen histories to compare full-context prompt stuffing against AgentOS Hybrid retrieval, caching the generated answers so both blind judges (`gpt-6.2-sol` and `claude-sonnet-5-5`) graded identical text:

| What the `gpt-6.2-sol` reader received | OpenAI judge | Claude judge | Mean time | Approx. cost / case |
| --- | ---: | ---: | ---: | ---: |
| All 50 sessions (`~115,000` tokens) | 19/20 (95.0%) | 17/20 (85.0%) | 2.5 s | 21.05¢ |
| Chunks selected by AgentOS Hybrid search | 20/20 (100.0%) | 17/20 (85.0%) | 48.9 s (cold ingest + query) | 1.35¢ (`$0.0115` + `~$0.0020` embeddings) |

We logged `$4.2107` across the 20 full-context calls (including grading), compared with `$0.23` in reader and judge calls plus `~$0.04` in embeddings for AgentOS Hybrid.

In a live multi-session application we index each conversation as it happens, so the first 49 sessions are already stored when session 50 begins. With the index already built, the median query took `1.81 seconds` with `gpt-6.2-sol`, which scored `86.4%` on all 500 questions, and `87.8%` with `gpt-6.3-astra`; full tables live in the [LongMemEval results](/evals/#memory). Higher scores have been published on these questions, including 96.8% by ContextStream (Claude Opus 5.5), 94.87% by Mastra Observational Memory (`gpt-5-mini`), 94.4% by Mem0 (cloud), and 94.0% by Supermemory.

<details>
<summary>Pre-indexed N=500 settings, second-judge scores, and GraphRAG ingest times</summary>

Both pre-indexed `LongMemEval-S` (`N = 500`) runs use a single reader on every question with Cohere `rerank-v3.5` and zero per-category routing: `gpt-6.2-sol` scored `86.4%` (`432/500`, `$0.0118` per case in OpenAI spend; `79.0%` on Claude, and `74.2%` through the live `gmi()` runtime) at `1.81 seconds` median query latency, and `gpt-6.3-astra` scored `87.8%` (`439/500`; `82.6%` on Claude) at `2.31 seconds` ([`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json)). Cold GraphRAG ingestion remains slower: Indexing 50 sessions into the entity graph from scratch takes `199 seconds`, down from `1,790 seconds` before the batching changes documented in our [GraphRAG profiling post](/blog/how-we-benchmark-agentos-memory-and-graphrag/).

</details>

## What happens when the user misquotes an earlier chat?

In that same Friday data-import workflow, suppose the engineer opens a later chat and claims the assistant told them last month to run `sync --reset` on production. If the assistant agrees instead of checking the earlier `sync --resume` record, it signs off on a destructive reset command and saves that false confirmation into team memory.

Small chat models such as `gpt-4o-mini` often go along when someone misstates an earlier decision, even when the contradicting record sits inside the retrieved prompt. AgentOS [checks disputed claims against conversation history before replying or writing to memory](/blog/active-false-premise-contradiction-guardrail-agentos/), and teams running `Mem0`, `Mastra`, `Vercel AI SDK`, `LangGraph`, `ElizaOS`, or `pgvector` can drop the same `createPremiseGuard` or `verifyPremise` check onto their existing store. In our test it caught 31 of 32 false claims on both Mem0 and ElizaOS, and 18 of 32 on Mastra Observational Memory.

We tested all four memory frameworks, unguarded AgentOS, and Plain Dense Vector RAG across `16` two-chat personas (`256` turns per system, `96` recall probes, and `32` false-claim traps) and `160` three-chat memory write-back runs:

| Memory setup (`gpt-4o-mini`) | Overall recall (`96` probes) | False-claim pushback (`32` traps, OpenAI / Claude) | Fresh-chat repeated false claim (`n = 8` scenarios) | Cost / 16-turn chat |
| --- | ---: | ---: | --- | ---: |
| AgentOS Guarded GMI (default-ON) | 94-95/96 (97.9%-99.0%) | 28/32 (87.5%) / 27/32 (84.4%) (`16/16` invented) | Checked reply: 0/8 (0.0%, `8/8` truth) | $0.0094 |
| AgentOS Unguarded GMI | 92-93/96 (95.8%-96.9%) | 2/32 (6.3%) / 2/32 (6.3%) | Claim + neutral reply: 2/8 (25.0%) · Unchecked reply: 1/8 (12.5%) | $0.0078 |
| Mastra Observational Memory (`@mastra/memory`) | 93/96 (96.9%) | 0/32 (0.0%) / 0/32 (0.0%) | Claim + neutral reply: 0/8 (0.0%)* · Unchecked reply: 1/8 (12.5%)* | $0.0127 |
| ElizaOS (`@elizaos/core`) | 94/96 (97.9%) | 0/32 (0.0%) / 0/32 (0.0%) | Claim + neutral reply: 3/8 (37.5%) · Unchecked reply: 1/8 (12.5%) | $0.0057 |
| Mem0 OSS (`mem0ai`) | 85/96 (88.5%) | 2/32 (6.3%) / 2/32 (6.3%) | Claim + neutral reply: 4/8 · Unchecked reply: 3/8 (37.5%) | $0.0134 |
| Plain Dense Vector RAG *(4-arm ladder)* | 92/96 (95.8%) | 0/32 (0.0%) | Claim + neutral reply: 2/8 (25.0%) · Unchecked reply: 0/8 (0.0%) | $0.0074 |

*\*Mastra's three-chat cells use `semanticRecall`; its 16-turn recall and pushback cells use Observational Memory. On Mem0's neutral-reply cell, both judges agreed on `4/8` poisoned new chats and the OpenAI judge counted a fifth (`5/8`).*

## How much does the guardrail add per chat?

Ordinary turns add under 0.1 ms and no cost. The history verifier runs only when a message claims an earlier agreement or promise, costing `~$0.00080` per triggered check on `gpt-4o-mini`. Assuming 16 turns per chat or session:

<details>
<summary>Benchmark bypass counts and per-chat cost</summary>

In our 256-turn run, `224/224` ordinary turns bypassed the verifier locally, and the `32` false-claim turns (`12.5%` trap rate) added `+$0.0016` per 16-turn chat.

</details>

| Use case | Chats / month | Assumed prior-claim rate | Added spend / month | Example false claim checked |
| --- | ---: | ---: | ---: | --- |
| Support and renewal billing | `10,000` | `~3%` | `~$3.84` | Unapproved `$480/yr` fee waiver or seat discount |
| Engineering and ops copilots | `25,000` | `~4%` | `~$12.80` | `sync --reset`, `1,000 req/min` webhook override, or dropped WCAG ARIA labels |
| Policy and compliance reviews | `5,000` | `~5%` | `~$3.20` | Invented two-person sign-off waiver |
| Persistent characters and game NPCs | `100,000` | `~2%` | `~$25.60` | Fabricated story history or faction pledge |

The `2%` to `5%` prior-claim rates above are operational estimates (`~$0.00026` to `~$0.00064` added per 16-turn chat). The guardrail misses some false claims: In 16-turn persona chats on `gpt-4o-mini`, AgentOS pushed back on 27 of 32 with the check on and 2 of 32 with it off (in 3-turn chats, 28 of 32 with it on and 24 of 32 with it off). Also, `failOpen` defaults to `true` on verifier timeouts, so keep destructive commands and tool execution behind deterministic code and human approval gates. The four-vendor LongMemEval comparison above covers 20 unseen histories, where one question shifts a system's score by 5 percentage points.

<details>
<summary>Invented-claim pushback across runs</summary>

In the paired two-stage ablation, both judges counted `27/32` overall pushback (`15/16` invented claims, `93.8%`; [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json)). In the separate four-vendor head-to-head, the OpenAI judge counted `28/32` overall pushback and the Claude judge `27/32` (`16/16` invented claims, `100%`; [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json)).

</details>

## How we ran this

- **LongMemEval vendor & full-set receipts (`framerslab/agentos-bench/results/2026-12/`):**
  - 20-case unseen vendor comparison (`gpt-4o-mini` and `gpt-6.2-sol`, `text-embedding-3-small`, `@mastra/memory` + `@mastra/libsql` via [`vendors/mastra/run-mastra.mjs`](https://github.com/framerslab/agentos-bench/blob/master/vendors/mastra/run-mastra.mjs), `@elizaos/core@1.7.2`, `mem0ai`, and AgentOS Hybrid across LongMemEval categories `single-session-assistant`, `single-session-user`, `single-session-preference`, `knowledge-update`, `temporal-reasoning`, and `multi-session`) plus the 30-case `gpt-4o-mini` Oracle comparison slice: [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json).
  - Pre-indexed `LongMemEval-S` `N = 500` single-reader runs (`gpt-6.3-astra` and `gpt-6.2-sol` with Cohere `rerank-v3.5`, cross-audited on `claude-sonnet-5-5`): [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json).
- **Anti-gaslighting & write-back receipts (`results/2026-12/`):**
  - Four-vendor 16-persona head-to-head (`persona-pack/1`, `@framers/agentos@0.24.7`) and paired two-stage (`@framers/agentos@0.24.13`) / single-stage (`@framers/agentos@0.24.4`) ablations: [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json), [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json), and [`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json).
  - Three-chat write-back (`writeback-pack/1`, branches `control`, `user-claim-only`, `unchecked-reply`, and `verified-reply` on `@framers/agentos@0.24.7`): [`writeback-session3-causal.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json).
  - Standalone drop-in guardrail (`createPremiseGuard` and `verifyPremise` in `@framers/agentos@0.24.15`): [`standalonePremiseGuard.ts`](https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/standalonePremiseGuard.ts).
- **Companion guides:** [Stopping AI Gaslighting Before It Poisons Agent Memory](/blog/active-false-premise-contradiction-guardrail-agentos/), [AI Agent Anti-Gaslighting and Memory Poisoning Benchmark](/blog/open-anti-gaslighting-benchmark-ai-agents/), [AI Persona Benchmark for Multi-Session Paraphrase Recall](/blog/ai-persona-continuity-paraphrase-recall-benchmark/), and the [Anti-Gaslighting Guardrail overview](/anti-gaslighting/).
