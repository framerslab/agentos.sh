---
title: "Benchmarking AgentOS Memory, Hybrid RAG, and Stacked GraphRAG"
ogTitle: "Benchmarking AgentOS Memory, Hybrid RAG, and Stacked GraphRAG"
date: "2026-12-17"
featured: false
heroStat: "9.0x"
heroLabel: "faster Layer 2 GraphRAG after PR #1085 (0 uninitialized-store errors, $0.3073 across 20 50-session cases)"
benchmarkBadge: "HELD-OUT · DUAL-JUDGED (OpenAI + Claude)"
canonicalUrl: "https://agentos.sh/blog/how-we-benchmark-agentos-memory-and-graphrag/"
excerpt: "Held-out LongMemEval-S results across six retrieval configurations in @framers/agentos, the PR #1085 profiling fix that cut GraphRAG latency from 1,790s to 199s, and the PR #1096 bounded BFS walk for 500-session histories."
author: "Johnny Dunn"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/how-we-benchmark-agentos-memory-and-graphrag.png"
keywords: "agentos-bench, how to benchmark ai agent memory, typescript graphrag benchmark, longmemeval typescript agent, hybrid rag vs graphrag, cognitive memory benchmark, agentos memory"
---

> "All models are wrong, but some are useful."
>
> George E. P. Box, *Journal of the American Statistical Association*, 1976

Developers using [General Mind Instances (GMIs)](/gmi/) in [`@framers/agentos`](https://github.com/framerslab/agentos) regularly ask whether to enable hybrid SQLite FTS5 and Layer 2 GraphRAG on every session by default. To answer that from measured data, I ran six retrieval configurations side by side on unseen 50-session [LongMemEval-S](https://arxiv.org/abs/2410.10813) conversations with two independent blind judges.

Running the full retrieval stack end to end exposed a quartic community-hierarchy scan in `GraphRAGEngine` that small unit fixtures had not triggered, showed where unreranked chat FTS5 hurts casual multi-session recall while helping document Q&A, and measured how much Layer 1 entity spreading activation adds over plain dense vector search.

This write-up covers the retrieval ladder inside [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench), the [`#1085`](https://github.com/framerslab/agentos/pull/1085) and [`#1096`](https://github.com/framerslab/agentos/pull/1096) profiling fixes, and how to pick a retrieval configuration in TypeScript. Companion posts cover our [four-system unseen LongMemEval-S comparison](/blog/four-agent-memory-systems-unseen-longmemeval/), [pre-commit false-premise verification](/blog/active-false-premise-contradiction-guardrail-agentos/), [memory benchmark transparency audit](/blog/memory-benchmark-transparency-audit/), [full N = 500 LongMemEval results](/blog/agentos-memory-sota-longmemeval/), and the broader [evaluation methodology on frame.dev](https://frame.dev/blog/how-we-evaluate-ai-agents-without-fooling-ourselves/).

## Six retrieval configurations in `agentos-bench`

`agentos-bench` drives the production factories in `@framers/agentos` through a local replay proxy that records wire tokens (`o200k_base`), verifies pinned model snapshots, counts tool loops, and blocks silent fallbacks.

On the memory retrieval ladder, I tested five retrieval configurations alongside a full-context baseline on the same 20 unseen 50-session LongMemEval-S cases (excluding the 100 tuning IDs and five pilot IDs up front, stratified across all six LongMemEval question categories):

1. **Hybrid Retrieve-Then-Read:** Standalone hybrid dense + SQLite FTS5 lexical search over session chunks with reciprocal rank fusion, without stateful GMI session overhead.
2. **Baseline GMI Cognitive Memory (`dense`):** `souledAgent({ runtime: 'gmi', memory })` with default dense vector recall, Ebbinghaus decay scoring, and a 6,400-token recall budget.
3. **GMI + Layer 1 Entity Spreading Activation (`--graph-activation`):** Enables `memory.graphActivation: true` (documented in the [Stacked GraphRAG guide](https://github.com/framerslab/agentos/blob/master/docs/memory/STACKED_GRAPHRAG.md)). A local entity graph links co-occurring concepts and walks 1-hop neighbors with zero extra LLM or embedding calls.
4. **GMI + Layer 1 + Unreranked Hybrid FTS5 (`--recall hybrid --graph-activation`):** Adds SQLite FTS5 lexical search and recency fusion (`0.7 / 0.3` RRF, `3x` over-fetch before the top-20 cut) onto Layer 1 without a cross-encoder reranker.
5. **GMI + Layer 1 + Layer 2 Per-Scope GraphRAG (`--graph-activation --graphrag`):** Enables `memory.graphRag: true` for per-scope entity extraction, entity embeddings, community clustering, and provenance-verified `Related Context` summaries. (The initial ladder row paired `--graphrag` with `--recall hybrid --graph-activation`; a follow-up run below pairs `graphRag` directly with `retrieval: 'dense'`.)
6. **Full-Context Baseline (`full-context`):** Passes the entire ~115,000-token conversation history into the reader window with no retrieval step.

Each generated answer was cached once and graded twice: First by `gpt-6.2-sol` using upstream LongMemEval's verbatim grading prompt from [`evaluate_qa.py`](https://github.com/xiaowu0162/LongMemEval/blob/d6dc8b50a2d9ac0c99485ea28fa5755c62414c34/src/evaluation/evaluate_qa.py), and second by `claude-sonnet-5-5` grading the same cached response text.

## Profiling `GraphRAGEngine` on 50-session histories (`PR #1085`)

On the first 20-case unseen LongMemEval-S pass (`gpt-6.2-sol` reader, `text-embedding-3-small` embeddings), five configurations completed in `2.5` to `174.0` seconds per 50-session case (`48.9` to `174.0` seconds across the four non-GraphRAG retrieval setups). Layer 2 GraphRAG averaged **1,790.0 seconds per case** (~29.8 minutes) and wrote a **5.76 MB** log file containing:

- **2,582 uninitialized-component errors** (`1,513` `SYS_NOT_INITIALIZED` on `EmbeddingManager` and `1,069` `NOT_INITIALIZED` on `InMemoryVectorStore`)
- **482 `queryTimeoutMs` (15-second) timeout rebuilds**
- **524 OpenAI HTTP retries**

Four interacting issues inside `GraphRAGEngine.ts` and `scopedGraphRag.ts` caused that slowdown over 500-turn histories without surfacing in 5-document unit tests:

1. **Quartic community hierarchy scan:** `GraphRAGEngine.buildCommunityHierarchy()` ran nested `.includes()` scans across communities, relationships, and entities ($O(C^2 \cdot R \cdot E)$), and `detectCommunities()` repeated an $O(C \cdot R \cdot E)$ scan on every ingest, blocking the Node event loop as turn counts grew.
2. **Full SQL reloads on every recall turn:** `ScopedGraphRagManager.readLiveScopeTraces()` loaded up to 1,000 full SQL trace rows and embedding blobs on every recall instead of reading incremental deltas.
3. **Repeated entity re-embedding:** Whenever an existing entity reappeared in a new turn, `GraphRAGEngine` re-embedded its text over `/v1/embeddings` even when its name and description were unchanged.
4. **Detached timeouts without cancellation:** When a scope sync exceeded `queryTimeoutMs` (`15 s`), `ScopedGraphRagManager` detached the scope and created a replacement engine while in-flight embedding batches continued writing into the torn-down store.

In [`framerslab/agentos#1085`](https://github.com/framerslab/agentos/pull/1085) (`1dccb2a`), I linearized community building to $O(E + R)$ with indexed adjacency maps, switched scope reads to delta-only `loadTracesForRecall()`, cached embedded entity text (`entityEmbeddedTexts`) with version gating, and wired cooperative `AbortSignal` teardown plus serialized persistence (`persistChain`).

Rerunning the same 20 unseen LongMemEval-S cases against `1dccb2a` produced the following comparison:

| Metric (Stacked GraphRAG, `n = 20` unseen LongMemEval-S) | Before `#1085` | After `#1085` (`1dccb2a`) | Change |
| --- | ---: | ---: | ---: |
| Mean latency per 50-session case (~500 turns) | 1,790.0 s | **199.0 s** (`p50 = 195.3 s`, `max = 243.1 s`) | **9.0x faster** |
| Uninitialized-component errors (`1,513` + `1,069`) | 2,582 | **0** | **-2,582** |
| `queryTimeoutMs` timeouts | 482 | **0** | **-482** |
| OpenAI HTTP retries | 524 | **1** (single transient 500) | **-99.8%** |
| Run log size | 5.76 MB | **55.8 KB** (471 lines) | **103x smaller** |
| Total USD (20 cases + 40 dual-judge grades) | $0.2895 | **$0.3073** | **13.7x lower than full-context** |

## Held-out LongMemEval-S results across all six retrieval layers

Comparing the post-`#1085` Layer 2 GraphRAG run against the other five configurations on the same 20 unseen cases (`gpt-6.2-sol` reader, graded blind by `gpt-6.2-sol` and `claude-sonnet-5-5`; pooled raw agreement `90.8%` / Cohen's kappa `0.600` across the initial six rows, and `90.0%` / kappa `0.692` on the `#1085` rerun):

| Retrieval Stack | OpenAI Judge (`gpt-6.2-sol`) | Claude Judge (`claude-sonnet-5-5`) | Mean Case Latency (50 sessions) | Total USD (20 cases) | `multi-session` (OpenAI) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hybrid Retrieve-Then-Read | **20/20 (100.0%)** | 17/20 (85.0%) | **48.9 s** | **$0.2423\*** | 100% |
| GMI + Layer 1 Entity Graph (`graphActivation`) | **19/20 (95.0%)** | 16/20 (80.0%) | 156.7 s | $0.2646 | **100%** |
| Baseline GMI Cognitive Memory (`dense`) | 18/20 (90.0%) | **18/20 (90.0%)** | 118.0 s | $0.2641 | 75% |
| GMI + Fixed Stacked GraphRAG (`hybrid` + `graphRag`) | 17/20 (85.0%) | 15/20 (75.0%) | 199.0 s | $0.3073 | **100% (4/4 direct)** |
| GMI + Layer 1 + Unreranked Hybrid (`retrieval: 'hybrid'`) | 17/20 (85.0%) | 16/20 (80.0%) | 174.0 s | $0.2482 | 50% |
| Full-Context Baseline (~115k tokens) | 19/20 (95.0%) | 17/20 (85.0%) | 2.5 s | $4.2230 | 100% |

*\*Cost accounting note: Hybrid Retrieve-Then-Read logged reader and judge spend (`$0.2423` across 20 cases with dual judges; `$0.2300` single-judge) and omitted encode embeddings (`~$0.002/case`), whereas every GMI row includes full embedding spend. At `n = 20`, 1- to 2-case differences carry overlapping 95% Wilson confidence intervals.*

Three practical observations came out of these runs:

1. **Hybrid Retrieve-Then-Read for document and factual Q&A:** It scored `20/20` on OpenAI and `17/20` on Claude at `48.9 s` per 50-session case and roughly `15x–17x` lower token spend than 115k-token full context.
2. **Layer 1 Entity Spreading Activation (`memory.graphActivation: true`) for stateful GMI sessions:** It raised multi-session recall on this slice from `75%` to `100%` (`19/20` overall on OpenAI) while adding `$0.0005` across 20 cases, since the local entity graph makes no external API calls. Baseline dense GMI recorded the highest cross-judge consistency (`18/20` on both OpenAI and Claude, kappa `1.000`).
3. **Why Layer 2 GraphRAG remains opt-in:** After `#1085`, Stacked GraphRAG answered `4/4` multi-session synthesis questions on OpenAI (`3/4` on Claude) with zero runtime errors, while scoring `17/20` OpenAI and `15/20` Claude overall. Two factors explained the missed single-fact questions: Pairing GraphRAG with unreranked chat FTS5 introduced lexical noise from casual dialogue turns (which also pulled unreranked Layer 1 hybrid multi-session accuracy down to `50%`), and dividing the recall budget between episodic `recall` traces and `Related Context` community summaries displaced exact verbatim turns on needle questions.

I tested three follow-up changes against those misses on the same unseen slices:

1. **Wider candidate pool before reranking ([`#1086`](https://github.com/framerslab/agentos/pull/1086)) and local CPU reranker trade-offs ([`#1092`](https://github.com/framerslab/agentos/pull/1092)):** Candidate logs showed the three missed facts were ranked #1 to #3 by lexical or graph retrieval before being cut at `topK = 20`. Widening the pre-rerank pool to `60` candidates raised hybrid GMI by **+10 points on both judges** (`19/20 = 95.0%` OpenAI, `18/20 = 90.0%` Claude, `$0.2591`). Quantizing local `ms-marco-MiniLM-L-6-v2` to `q8` at 256 tokens (`#1092`) removed all 253 CPU timeouts (`0` timeouts, `3.60 s` mean per query turn), while clipping longer conversational chunks (`17/20 = 85.0%` on both judges, `1,217.1 s`/case across ~300 turns). Local CPU MiniLM therefore stays opt-in (`'none'` by default); 512+ token API or GPU rerankers fit long-chat workloads better.
2. **Pairing Layer 2 GraphRAG with dense recall instead of unreranked chat FTS5 (`#1086`):** Running `graphRag: true` on top of `retrieval: 'dense'` gained **+5 points on both judges** (`18/20 = 90.0%` OpenAI, `16/20 = 80.0%` Claude, `198.4 s`/case, `0` errors).
3. **Bounding Layer 1 BFS walks on 500-session histories ([`#1087`](https://github.com/framerslab/agentos/pull/1087), [`#1089`](https://github.com/framerslab/agentos/pull/1089), [`#1096`](https://github.com/framerslab/agentos/pull/1096)):** On three unseen 500-session LongMemEval-M cases (~1.5M tokens), Layer 1 spreading activation initially took `9,069 s` to `9,302 s` per case (`7.5x` slower than dense baseline's `1,215.9 s`). Batching SQL writes (`#1087`) left latency at `9,302 s`/case, ruling out write overhead. Profiling traced the time to an uncapped 3-hop BFS walk running across ~2,500 to 5,000 recalls per case. Bounding the walk (`maxNodes: 64`, `maxNeighborsPerNode: 16`, `maxNodeDegree: 256`) and aggregating live neighbor edges in SQL (`#1096`) reduced 500-session case time **4.65x** to **`1,999.8 s`** (`0` errors, `$0.1299` total, `2/3` on both judges; full `N = 500` LongMemEval-M reaches `70.2%`).

## Configuring cognitive memory and Stacked GraphRAG in TypeScript

`souledAgent` wires dense cognitive memory, Layer 1 entity spreading activation, default pre-commit `PremiseContradictionGuardrail` (`0.24.7+`), and opt-in Layer 2 GraphRAG in one factory call:

```typescript
import { souledAgent } from '@framers/agentos/api/souledAgent';

const agent = await souledAgent({
  name: 'research-assistant',
  provider: 'openai',
  model: 'gpt-6.2-sol',
  soul: './workspace',
  runtime: 'gmi',
  memory: {
    embedding: {
      provider: 'openai',
      model: 'text-embedding-3-small',
    },
    recall: {
      retrieval: 'dense',
      budget: { totalTokens: 6400 },
    },
    // Layer 1: zero-API-cost local entity spreading activation
    graphActivation: true,
    // Layer 2: opt-in per-scope GraphRAG for multi-entity corpora and worlds
    graphRag: {
      enabled: true,
      queryTimeoutMs: 15_000,
    },
  },
});
```

Scope isolation details and `AbortSignal` teardown semantics are documented in the [Stacked GraphRAG architecture guide](https://docs.agentos.sh/features/stacked-graphrag) and the [RelationshipEngine guide](https://docs.agentos.sh/features/relationship-engine).

## Reproducing the retrieval ladder with `agentos-bench`

The CLI flags used for these runs are in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench):

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench && pnpm install && pnpm add @framers/agentos@0.24.7 && pnpm build

# 1. Generate and cache answers while producing the OpenAI Judge column (gpt-6.2-sol)
#    (Add --recall hybrid to test the hybrid + GraphRAG configuration)
pnpm bench run longmemeval-s \
  --driver souled --souled-mode gmi-memory \
  --reader gpt-6.2-sol \
  --embedder-model text-embedding-3-small \
  --turn-dates all --graph-activation --graphrag \
  --judge-model gpt-6.2-sol

# 2. Re-grade the same cached answers with Claude to produce the Claude Judge column
pnpm bench run longmemeval-s \
  --driver souled --souled-mode gmi-memory \
  --reader gpt-6.2-sol \
  --embedder-model text-embedding-3-small \
  --turn-dates all --graph-activation --graphrag \
  --judge-model claude-sonnet-5-5
```

## Choosing a retrieval configuration by workload

| Workload | Recommended AgentOS Stack | Measured Basis |
| --- | --- | --- |
| Document & Knowledge-Base Q&A | Hybrid Retrieve-Then-Read (dense + FTS5 + RRF) | `20/20` OpenAI / `17/20` Claude on unseen LongMemEval-S (`84.4%–85.6%` on `N = 500`), `48.9 s`, `~15x–17x` cheaper than full context |
| Stateful Multi-Session Assistants | GMI Cognitive Memory (`dense`) + `graphActivation: true` + Default `PremiseContradictionGuardrail` | `19/20` OpenAI (`100%` multi-session), zero extra graph API calls, `87.5%–90.6%` OpenAI false-premise pushback |
| Multi-Entity Worlds & Deep Corpora | GMI (`dense`) + `graphActivation: true` + `graphRag: true` | `18/20` OpenAI / `16/20` Claude with dense recall, `4/4` direct multi-session evidence, `0` errors post-`#1085` |
| Low-Budget Readers (`gpt-4o-mini` class) | Tool-free `gmi()` cognitive memory or Hybrid Retrieve-Then-Read | `28/30` (`93.3%`, tying Oracle) on unseen LongMemEval-S at `22.0 s` & `$0.0125`/case without `read_memory_page` tool loops |

---

Full confidence intervals, six plain-git JSON benchmark receipts, and production sizing tiers are published at [agentos.sh/evals](https://agentos.sh/evals). Framers Lab builds TypeScript agent runtimes, cognitive memory pipelines, and evaluation harnesses; for engineering enquiries, contact [team@frame.dev](mailto:team@frame.dev).
