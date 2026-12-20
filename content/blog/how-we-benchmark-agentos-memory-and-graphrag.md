---
title: "Why GraphRAG kept embedding the same names in a long chat"
ogTitle: "How we fixed repeated work in AgentOS GraphRAG"
date: "2026-12-17"
updated: "2026-12-19"
featured: false
canonicalUrl: "https://agentos.sh/blog/how-we-benchmark-agentos-memory-and-graphrag/"
excerpt: "GraphRAG took half an hour to answer one question across 50 sessions. We traced the slowdown and checked when SQLite FTS5 helps or hurts chat recall."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/how-we-benchmark-agentos-memory-and-graphrag.png"
keywords: "agentos-bench, how to benchmark ai agent memory, typescript graphrag benchmark, longmemeval typescript agent, hybrid rag vs graphrag, cognitive memory benchmark, agentos memory"
---

Our unit tests for `GraphRAGEngine` used five documents. When we took the same code and replayed 50 sessions of chat from [LongMemEval-S](https://arxiv.org/abs/2410.10813), it took nearly half an hour to answer one question.

By turn 400, a message as ordinary as “Elena's still using Postgres” could send both names back to OpenAI even though we'd already embedded them. The runtime was also pulling the old messages and their embeddings out of SQL again and rebuilding communities on the Node event loop.

We timed six ways of replaying the same history, roughly 500 turns, and answering a question at the end. Five averaged between 2.5s and 174s per case. Layer 2 GraphRAG averaged **1,790s**. Its 5.76 MB log had 2,582 errors saying the embedding manager or vector store hadn't been initialized.

## Why the old store was still getting writes

We traced the errors to a 15-second timeout in `scopedGraphRag.ts`. If a graph sync took too long, `ScopedGraphRagManager` detached that scope and built a replacement. It closed the old store without cancelling its OpenAI requests. A batch could finish and write to it while the next turn was already using the new store.

We hit that timeout 482 times. To find out why, we looked at how much work a single new message added.

**On recall**, `readLiveScopeTraces()` loaded up to 1,000 full SQL rows, embedding blobs and all. If Elena sent one more message, the next recall read the same rows again plus the new one. We switched to `loadTracesForRecall()` and read just the changes since the last sync.

**On ingest**, `GraphRAGEngine.ts` sent Postgres back to `/v1/embeddings` every time it came up, even if the name and description hadn't changed. We now keep the embedded text in `entityEmbeddedTexts` and check the version before scheduling another batch.

**When building communities**, `detectCommunities()` scanned relationships and searched arrays of entity IDs with `.includes()` on every ingest. Then `buildCommunityHierarchy()` did those searches inside a loop over pairs of communities. Doubling the number of communities alone quadrupled the pairs to check, and the arrays being scanned kept getting longer too.

That last loop was quartic in the worst case, `O(C² × R × E)` for communities, relationships and entities. We built an adjacency map to walk the entities and relationships once in `O(E + R)`. With five documents even the nested `.includes()` calls finish quickly.

In [#1085](https://github.com/framerslab/agentos/pull/1085) we also passed an `AbortSignal` through the sync so teardown could stop outstanding work, and serialized writes with `persistChain`. We [reran the same 20 histories](https://github.com/framerslab/agentos/issues/1084#issuecomment-7644577837) on [`1dccb2a`](https://github.com/framerslab/agentos/commit/1dccb2a); mean time per history fell from 1,790 seconds to 199.

| Layer 2 GraphRAG ([verification log](https://github.com/framerslab/agentos/issues/1084#issuecomment-7644577837)) | Before #1085 | After #1085 |
| --- | ---: | ---: |
| Mean time per 50-session case | 1,790.0s | **199.0s (9.0x faster)** |
| Uninitialized component errors | 2,582 | **0** |
| 15-second timeouts | 482 | 0 |
| OpenAI HTTP retries | 524 | 1 |
| Log size | 5.76 MB | 55.8 KB |

## Where we'd use SQLite FTS5

If you ask how long a graph sync can take before it times out, semantic search can find a passage about slow syncs in the [GraphRAG docs](https://docs.agentos.sh/features/stacked-graphrag). If you paste `queryTimeoutMs` from your config, lexical search goes straight to the paragraph with that exact option name. For document Q&A we combine SQLite FTS5's BM25 ranking with dense vector matches using reciprocal rank fusion.

Now say you ask, “Did five or six people show up for Tuesday's budget review?” The turn you want might just say “Only five of us made it.” Somebody mentioned the meeting a few messages earlier.

Over 50 sessions you can get dozens of literal matches for “five,” “Tuesday” and “budget.” There's the dentist on Tuesday, the travel budget and “I can do Tuesday at five.” That last message matches two words in the question. The turn with the actual head count matches one. In the chat configuration we were combining lexical matches, semantic matches and recency, then keeping 20 results without reranking them. Enough of those unrelated turns can push the answer out of the first 20.

Layer 1 in a [Generalized Mind Instance](/gmi/) connects entities that appear together. It can pull in a related turn even when the wording changes, without another API call. With dense search and `graphActivation: true` we got all four multi-session questions right on the OpenAI judge. Adding unreranked FTS5 dropped that to **2/4 (50%)**. With a sample that small we'd check your own chat logs before changing a default.

We also tried dense retrieval with both graph layers enabled, and tested candidate-pool widening separately in [#1086](https://github.com/framerslab/agentos/pull/1086).

## How the recall budget can exclude the answer

Layer 2 clusters related entities and adds community summaries to the prompt under `Related Context`. Those summaries share a 6,400-token budget with the original turns. A summary might tell the reader Elena ran the budget review, what she approved and who's following up. If it leaves out “five” and takes the space needed for “Only five of us made it,” the reader can't answer the attendance question.

On three other misses we could see the exact answer at **rank #1, #2 or #3** in the raw lexical or graph results. The candidate logs showed where it was lost. We combined the rankings and cut the list at `topK = 20` before reranking. A turn can rank second on the strength of one exact match and finish outside the top 20 if the other searches don't return it at all.

We changed the order in [#1086](https://github.com/framerslab/agentos/pull/1086). We kept 60 candidates, reranked them and then picked 20. That gave the reranker a chance to recover the original turn without adding a token to the recall budget. We tested the wider pool separately from the change to dense GraphRAG.

| Change on the same 20 histories | OpenAI | Claude | Change per judge |
| --- | ---: | ---: | ---: |
| Layer 2 GraphRAG, hybrid to dense | 17/20 → 18/20 | 15/20 → 16/20 | +5 points |
| Hybrid GMI, 20 to 60 candidates before reranking | 17/20 → 19/20 | 16/20 → 18/20 | +10 points |

*The dense GraphRAG run averaged 198.4s per case with zero errors. The wider hybrid run cost $0.2591 across 20 cases.*

There's a second limit if you're reranking locally. In [#1092](https://github.com/framerslab/agentos/pull/1092) we quantized `ms-marco-MiniLM-L-6-v2` to `q8` and limited the input to 256 tokens on CPU. That took the run from 253 timeouts to zero. It also clipped long turns. If the assistant spends 300 tokens explaining the meeting and puts the head count in the last sentence, MiniLM scores the passage without ever seeing the count.

That run got 17/20 from each judge. At 3.60s per query turn it still took 1,217.1s per case over roughly 300 turns. We leave local reranking off by default (`'none'`). For longer chunks we'd test a GPU or API reranker that can take at least 512 tokens and check where the answer falls in the chunk.

## How we compared the six configurations

We used [`agentos-bench`](https://github.com/framerslab/agentos-bench) to replay each history through the TypeScript factories in [`@framers/agentos`](https://github.com/framerslab/agentos). The replay proxy records the model each response names and counts the memory sent to the reader in `o200k_base` tokens. If you pin a dated reader snapshot, the harness stops when the provider returns a different model.

We left out the 100 cases we'd tuned on and five pilots, then sampled across all six question types. These are the [same 20 histories we ran through Mastra, ElizaOS and Mem0](/blog/four-agent-memory-systems-unseen-longmemeval/). For this comparison we used `gpt-6.2-sol` to answer every question and `text-embedding-3-small` for embeddings.

We cached each answer once. Both judges got the same text and [LongMemEval's grading prompt](https://github.com/xiaowu0162/LongMemEval/blob/d6dc8b50a2d9ac0c99485ea28fa5755c62414c34/src/evaluation/evaluate_qa.py) without the configuration name. The GraphRAG row includes the fixes in #1085. We ran the changes in #1086 separately.

| Retrieval | OpenAI | Claude | Multi-session, OpenAI | Mean per case | Total for 20 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full context, ~115k tokens | 19/20 | 17/20 | 4/4 | 2.5s | $4.2230 |
| Hybrid retrieve-then-read on chunks | 20/20 | 17/20 | 4/4 | 48.9s | $0.2423 |
| GMI, dense recall | 18/20 | 18/20 | 3/4 | 118.0s | $0.2641 |
| GMI, dense + Layer 1 | 19/20 | 16/20 | 4/4 | 156.7s | $0.2646 |
| GMI, unreranked hybrid + Layer 1 | 17/20 | 16/20 | 2/4 | 174.0s | $0.2482 |
| GMI, hybrid + Layers 1 and 2 | 17/20 | 15/20 | 4/4 | 199.0s | $0.3073 |

*Costs include both judges. The standalone hybrid row logged $0.2423 for the reader and both judges ($0.2300 with one judge). Add about $0.002 per case for embeddings. The GMI rows already include them.*

*The judges were `gpt-6.2-sol` and `claude-sonnet-5-5`. They agreed on 90.8% of grades in the initial six runs (Cohen's κ = 0.600) and 90.0% on the #1085 rerun (κ = 0.692). The 95% Wilson intervals overlap for differences of one or two questions here.*

For chat we'd start with dense recall. Both judges gave it 18/20 and agreed on which two it missed. Adding the local entity graph cost another $0.0005 across all 20 cases and took the average from 118.0s to 156.7s. For an assistant that follows people or projects across sessions we'd take that trade. With both layers on, OpenAI gave 4/4 for multi-session questions and Claude gave 3/4. We'd check the single-fact questions too before giving up prompt space for summaries.

## What took so long at 500 sessions?

Say Elena works on six projects. When the runtime looks up her name, the graph can find those projects, everyone working on them and their other projects. Start the same search from Postgres, which might come up in almost every project, and a three-hop walk can end up visiting most of the graph.

On three unseen LongMemEval-M histories, each about 1.5 million tokens across 500 sessions, dense recall averaged 1,215.9s per case. Turning on Layer 1 took that to about 9,069s. We thought most of that time was spent writing to SQL, so we [batched the writes in #1087](https://github.com/framerslab/agentos/pull/1087). That run still took **9,302s per case**.

We were wrong about the writes. The [read-path investigation](https://github.com/framerslab/agentos/issues/1095) showed that a three-hop breadth-first search (BFS) was running on roughly 2,500 to 5,000 recalls per case, and we'd limited the number of hops without limiting how many neighbors it could visit at each hop.

After we [bounded the graph walk](https://github.com/framerslab/agentos/pull/1096) (`maxNodes: 64`, `maxNeighborsPerNode: 16`, `maxNodeDegree: 256`) and had SQL aggregate the live edges, the [500-session timing comparison](https://docs.agentos.sh/benchmarks/memory) went from 9,302 seconds down to about **2,000 seconds per case** (4.65x faster). Dense recall alone was still faster. The [70.2% accuracy result across all 500 LongMemEval-M questions](/blog/agentos-memory-sota-longmemeval/) comes from a separate reader-router run.

## How to turn on GraphRAG in TypeScript

For dense recall with both graph layers use `souledAgent`. For Layer 1 alone, leave out the `graphRag` block. The [Stacked GraphRAG guide](https://docs.agentos.sh/features/stacked-graphrag) covers how the runtime isolates each scope and cancels a sync.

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
    // Follow connections between entities stored in memory.
    graphActivation: true,
    // Add summaries of related entities to the recalled conversation.
    graphRag: {
      enabled: true,
      queryTimeoutMs: 15_000,
    },
  },
});
```

## How to rerun the 20-case GraphRAG experiment

After installing the harness, [set up LongMemEval-S](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12#5-reproduction-cli-commands) and extract the 20 unseen case IDs from the [December receipt](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json). Run the OpenAI judge first and reuse the answer cache for Claude:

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

## What to test in your own app

For a document search feature, start with an exact configuration name and a paraphrase. For a chat assistant, start with a preference the customer changed last week.

| Workload | Where to start | What to check |
| --- | --- | --- |
| Document and knowledge-base Q&A | Hybrid retrieve-then-read with dense search, FTS5 and reciprocal rank fusion | Search for an exact setting name and a paraphrase of the same question. The 20/20 OpenAI and 17/20 Claude scores are on chat histories. Test this on your own docs too. |
| Stateful multi-session assistant | Dense GMI with `graphActivation: true` and the default [premise verifier](/blog/active-false-premise-contradiction-guardrail-agentos/) | Layer 1 got 4/4 multi-session answers on OpenAI. Check an updated preference and a misquoted one. |
| Many related people, projects or places | Dense GMI with `graphActivation: true` and `graphRag: true` | Dense GraphRAG got 18/20 from OpenAI and 16/20 from Claude. Check whether the prompt still contains exact dates and counts. |
| Smaller readers such as `gpt-4o-mini` | Tool-free `gmi()` or Hybrid retrieve-then-read | Hybrid tied the [Oracle run](https://agentos.sh/evals) at 28/30 (93.3%), averaging 22.0s and $0.0125 per case without `read_memory_page` loops. |
