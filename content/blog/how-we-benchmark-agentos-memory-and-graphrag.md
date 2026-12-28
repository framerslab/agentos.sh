---
title: "Why replaying 50 chat sessions with GraphRAG took half an hour"
ogTitle: "Why a 50-session GraphRAG replay took 30 minutes"
date: "2026-12-17"
updated: "2026-12-28"
featured:
  false
hideHero:
  true
canonicalUrl: "https://agentos.sh/blog/how-we-benchmark-agentos-memory-and-graphrag/"
excerpt: "Across 20 histories, GraphRAG averaged 1,790 seconds to load 50 sessions into an empty store and answer one question. Four changes cut that to 199 seconds."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/how-we-benchmark-agentos-memory-and-graphrag.png"
keywords: "agentos-bench, how to benchmark ai agent memory, typescript graphrag benchmark, longmemeval typescript agent, hybrid rag vs graphrag, cognitive memory benchmark, agentos memory"
slug: "how-we-benchmark-agentos-memory-and-graphrag"
---

Our initial unit tests for the graph engine in AgentOS used five documents.

Once a conversation reaches 400 messages and a teammate mentions Postgres again, five-document assumptions show up in the bill and the clock. We had already embedded the teammate. We had already embedded Postgres. Neither entity description had changed, yet we were paying to embed both of them again on every mention.

On [20 unseen LongMemEval histories](/blog/four-agent-memory-systems-unseen-longmemeval/), our GraphRAG configuration averaged **1,790 seconds** (~30 minutes) to replay 50 sessions into an empty store and answer one question.

## Writing to a database we had already closed

The benchmark log from that run was `5.76 MB` and contained `2,582` errors reporting that the embedding manager or vector store had not been initialized, even after hundreds of messages had already been written to the database.

The culprit was a 15-second timeout on graph sync. Whenever a sync exceeded 15 seconds, our runner detached the scope, closed the old store, and opened a fresh one while the in-flight OpenAI embedding request was still running. When that request returned, it tried to write into the closed store.

That timeout fired **482 times**.

| Stage during an in-flight sync | Store state |
| --- | --- |
| Graph sync starts | Open |
| 15-second sync timeout expires | Closed and replaced |
| In-flight embedding call returns | Attempts write to closed store |

We [threaded an `AbortSignal` through graph sync and serialized store writes](https://github.com/framerslab/agentos/pull/1085), then profiled why a single turn was generating more than 15 seconds of graph work in the first place:

1. **Repeated full-table vector reads:** Each memory lookup loaded up to `1,000` SQL rows, including raw embedding blobs, and re-read those same rows on the next turn. We switched to dirty-tracking only records modified since the previous sync.
2. **Duplicate entity re-embedding:** Adding a turn re-embedded extracted entities even when their summary text matched the previous turn byte-for-byte. We cached embedded text hashes and skipped unchanged entities before batching API calls.
3. **Quadratic community membership scans:** Grouping related entities into Louvain communities scanned ID arrays inside nested community-pair loops. Replacing the inner linear scans with an adjacency `Map` removed the bottleneck.

| [Same 20 LongMemEval histories](https://github.com/framerslab/agentos/issues/1084#issuecomment-7644577837) | Before (`#1084`) | After (`#1085`) |
| --- | ---: | ---: |
| Mean time to ingest 50 sessions and answer | 1,790 s | 199 s |
| Sync timeouts | 482 | 0 |
| Uninitialized component errors | 2,582 | 0 |
| HTTP retries | 524 | 1 |

Because those fixes shipped together, the `1,591-second` drop reflects the combined effect of abort propagation, dirty-row tracking, embedding deduplication, and map-indexed community merges.

## Finding the answer and dropping it before reranking

On three questions we still missed, the chunk containing the ground-truth answer had ranked first, second, or third in one of our retrieval lanes.

Suppose a user asks how many people attended Tuesday's budget review, and the relevant turn says `"Only five of us made it"` two messages after establishing which meeting was under discussion. A keyword lane sees `"I can do Tuesday at five"` as a strong lexical match.

Our fusion step merged candidates across retrieval lanes, kept the top `20`, and passed those `20` to the reranker. When the right chunk placed second in one lane and did not appear in the others, the merged order could leave it at rank `21`, outside the reranker window.

We [widened the reranker candidate pool from `20` to `60` while keeping the final prompt budget capped at `20` chunks (`6,400` tokens)](https://github.com/framerslab/agentos/pull/1086). Both judges then scored the run two answers higher, on the same 20 histories where we had found the misses. Logging candidate ranks dropped before reranking exposed all three misses immediately.

<details>
<summary>Fusion method and cached judge scores</summary>

Candidate lists were merged with Reciprocal Rank Fusion. Caching `gpt-6.2-sol` answers so both blind judges graded identical text moved the OpenAI judge score on those 20 histories from `17/20` to `19/20` and the Claude Sonnet 5.5 score from `16/20` to `18/20`.

</details>

## Bounding high-degree hubs at 500 sessions

Next we scaled up to `LongMemEval-M`: `500` sessions (~1.5 million tokens) per history across three timed histories, adding a walk over linked entities to dense recall.

Dense recall alone averaged `1,216 seconds`. Turning on entity graph traversal pushed runtime to `9,069 seconds`. We [batched the SQL writes](https://github.com/framerslab/agentos/pull/1087) expecting write amplification to be the bottleneck, and runtime moved to `9,302 seconds`.

[Profiling the run](https://github.com/framerslab/agentos/issues/1095) showed the bottleneck was on the read side. We had capped traversal depth at three hops without capping fan-out per node. Starting a walk at a specific teammate returns a handful of projects; starting at a hub entity such as `Postgres` fans out across almost every session in the store.

After [bounding per-hop neighbor degree and aggregating live edges in SQL](https://github.com/framerslab/agentos/pull/1096), the 500-session run dropped to **`2,000 seconds`** with no errors, `4.65` times faster than our own earlier version. It is still slower than dense recall alone. The full breakdown is in the [memory benchmark docs](https://docs.agentos.sh/benchmarks/memory).

## Protecting retrieved memories from false-premise write-back

Fast, high-recall retrieval still leaves stateful agents exposed when a user misquotes an earlier decision. Even when an agent retrieves the right past record from memory, a small chat model can still agree when a user insists something else was decided earlier. Once the agent agrees, that false claim gets saved into memory for future sessions. AgentOS checks disputed claims against conversation history before replying.

When memory is attached to `gmi()` or `souledAgent()`, the [premise guard](/anti-gaslighting/) checks disputed claims about earlier chats before a reply is sent or saved. With it on, none of 8 planted false claims came back in a third chat.

<details>
<summary>Guardrail timing, cost, and three-chat transcripts</summary>

Across `dense`, `hybrid`, and `graphRag` recall modes, `PremiseContradictionGuardrail` skips ordinary turns locally in `< 0.1 ms` at `$0` and verifies disputed prior-chat claims before delivery or storage (`+$0.0016` per 16-turn chat on `gpt-4o-mini` at `12.5%` trap density, keeping fresh-chat memory poisoning at `0/8` vs. `1/8` to `4/8` in the worst unguarded setup per library; see our [recorded three-chat transcripts and cost breakdown](/blog/active-false-premise-contradiction-guardrail-agentos/)).

</details>

## Reproducing the GraphRAG run

The snippet and commands below run the bounded entity-graph + GraphRAG configuration against the 20 matched `LongMemEval-S` histories and cache generated answers so both judges score identical text (note: These commands make paid API calls).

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
    // Bounded multi-hop entity spreading activation (#1096).
    graphActivation: true,
    // Community summaries with AbortSignal-propagated sync (#1085).
    graphRag: {
      enabled: true,
      queryTimeoutMs: 15_000,
    },
  },
});
```

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench && pnpm install && pnpm add @framers/agentos@0.24.7 && pnpm build
pnpm bench setup --benchmark longmemeval-s
node -p "JSON.stringify(require('./results/2026-12/longmemeval-s-unseen-vendor-head2head.json').dataset.matched20CaseIds)" > ids.json

# 1. Generate and cache answers while producing the OpenAI Judge column (gpt-6.2-sol)
pnpm bench run longmemeval-s \
  --driver souled --souled-mode gmi-memory \
  --reader gpt-6.2-sol \
  --embedder-model text-embedding-3-small \
  --case-ids ids.json --budget 6400 --recall dense \
  --turn-dates all --graph-activation --graphrag \
  --judge-model gpt-6.2-sol

# 2. Re-grade the same cached answers with Claude to produce the Claude Judge column
pnpm bench run longmemeval-s \
  --driver souled --souled-mode gmi-memory \
  --reader gpt-6.2-sol \
  --embedder-model text-embedding-3-small \
  --case-ids ids.json --budget 6400 --recall dense \
  --turn-dates all --graph-activation --graphrag \
  --judge-model claude-sonnet-5-5
```

Our persona-recall and false-claim tests are in the same Apache-2.0 repository, `framerslab/agentos-bench`: [AI Persona Benchmark for Multi-Session Paraphrase Recall](/blog/ai-persona-continuity-paraphrase-recall-benchmark/) and [AI Agent Anti-Gaslighting and Memory Poisoning Benchmark](/blog/open-anti-gaslighting-benchmark-ai-agents/). We kept the five-document unit test for fast regression checks and paired it with a multi-hundred-turn hub-entity replay test that asserts embedding call counts stay flat when known entity descriptions have not changed.
