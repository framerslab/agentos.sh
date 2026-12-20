---
title: "Why replaying 50 chat sessions with GraphRAG took half an hour"
ogTitle: "Why a 50-session GraphRAG replay took 30 minutes"
date: "2026-12-17"
updated: "2026-12-19"
featured: false
hideHero: true
canonicalUrl: "https://agentos.sh/blog/how-we-benchmark-agentos-memory-and-graphrag/"
excerpt: "Across 20 histories, GraphRAG averaged 1,790 seconds to load 50 sessions into an empty store and answer one question."
author: "Johnny Dunn"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/how-we-benchmark-agentos-memory-and-graphrag.png"
keywords: "agentos-bench, how to benchmark ai agent memory, typescript graphrag benchmark, longmemeval typescript agent, hybrid rag vs graphrag, cognitive memory benchmark, agentos memory"
slug: "how-we-benchmark-agentos-memory-and-graphrag"
---

Our unit tests for the graph engine in AgentOS used five documents.

Say you're 400 messages into a chat and Elena mentions Postgres again.

We'd already embedded Elena. We'd already embedded Postgres. Neither description had changed. I was paying to embed them both again.

Elena's an example. The half hour is an average. On [20 LongMemEval histories](https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/) it took **1,790 seconds** to replay a history through our GraphRAG configuration and answer one question. We started each one with an empty store.

## How do you write to a database you've already closed?

The log was 5.76 MB. There were 2,582 errors telling us the embedding manager or the vector store hadn't been initialized. If we'd never initialized it, how had we managed to get several hundred messages into it?

We had a 15-second timeout on a graph sync. When it expired, we detached the scope, closed the old store and created a new one. The request we'd sent to OpenAI was still running. Eventually it came back and tried to write to the old store.

That timeout fired **482 times**.

| While the request was running | What happened to the store |
| --- | --- |
| We started a sync | Open |
| The sync timed out after 15 seconds | Closed and replaced |
| The old request finished | Tried to write to the closed store |

We [passed an abort signal through the sync and serialized the writes](https://github.com/framerslab/agentos/pull/1085). I was also interested in why a sync had 15 seconds' worth of work to do every time somebody mentioned Postgres.

It turned out we'd given ourselves quite a bit of work.

When we looked up memories we'd load as many as 1,000 SQL rows, including their embeddings. One more message meant reading those same rows all over again. We started tracking which records had changed since the last sync.

When we added a message we'd embed an entity even if we had the same text sitting there from the previous turn. We kept a copy of the text we'd embedded and checked it before scheduling the next batch.

And when we grouped related entities into communities, we were looking for IDs in arrays inside a loop over pairs of communities. The more communities we found, the longer the lists we were searching tended to get. We built a map of which entities were connected.

| [Same 20 histories](https://github.com/framerslab/agentos/issues/1084#issuecomment-7644577837) | Before | After |
| --- | ---: | ---: |
| Mean time to load 50 sessions and answer | 1,790 s | 199 s |
| Timeouts | 482 | 0 |
| Uninitialized component errors | 2,582 | 0 |
| HTTP retries | 524 | 1 |

Those are the error counts for the runs. The fixes went in together. I can't tell you how many of the 1,591 seconds we got back came from checking whether we'd already embedded Elena.

## We found the answer and threw it away

On three questions we missed, the passage containing the answer had come in first, second or third in one of our searches.

Say I ask how many people turned up for Tuesday's budget review. The message I need says “Only five of us made it.” We established which meeting we were talking about a couple of messages earlier.

“I can do Tuesday at five” is a pretty good match if you're counting words.

We combined results from several searches, kept the first 20 and handed them to a model to sort by relevance. If the passage I wanted came second in one search and never showed up in the others, it could finish twenty-first. At that point it didn't particularly matter how good the reranker was.

We [let it see 60 candidates and kept 20](https://github.com/framerslab/agentos/pull/1086). We didn't increase the number of tokens we allowed into the prompt.

GPT-6.2 Sol answered the questions. We saved each answer and gave both judges the same text. On those same 20 histories GPT-6.2 Sol, grading its own answers, marked 19 correct, up from 17. Claude Sonnet 5.5 marked 18 correct, up from 16. I'd take that as a reason to log the candidates you discard. We'd already looked at the misses.

## I was pretty sure it was the writes

We went up to 500 sessions, about 1.5 million tokens per history. This time we tried just the first graph layer, which follows connections between entities. We only timed three histories at this size.

Dense recall alone averaged 1,216 seconds. Following the connections took us to about 9,069 seconds. We [batched the SQL writes](https://github.com/framerslab/agentos/pull/1087) and the time went up to 9,302 seconds.

[Turns out we were reading](https://github.com/framerslab/agentos/issues/1095). We'd limited the graph walk to three hops. We hadn't limited how many neighbors a node could have. Start at Elena and you get her projects. Start at Postgres and you might as well invite the entire company.

After [limiting the walk](https://github.com/framerslab/agentos/pull/1096) and aggregating live edges in SQL, we were at about [2,000 seconds per history](https://docs.agentos.sh/benchmarks/memory). Dense recall was still faster.

## How I'd reproduce it

For the graph configuration, [the guide](https://docs.agentos.sh/benchmarks/memory) has the timings. The first grading pass caches the answers for the second. The commands make paid model calls.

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

If I were starting over I'd keep the five-document unit test. I'd add one where the same person mentions the same database 400 times, and check how many times I paid to embed the word Postgres.
