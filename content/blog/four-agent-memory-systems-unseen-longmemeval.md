---
title: "Do I need an agent memory library if the whole chat fits in the prompt?"
ogTitle: "Full context vs. retrieval on 50 chat sessions"
date: "2026-12-17"
updated: "2026-12-19"
featured: true
hideHero: true
canonicalUrl: "https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/"
excerpt: "I compared full context and retrieval on 50-session chats. Two judges read the same answers. The cost and timing depended on what I counted for each run."
author: "Johnny Dunn"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/four-agent-memory-systems-unseen-longmemeval.png"
keywords: "longmemeval benchmark comparison, agentos vs mastra vs mem0 vs elizaos, ai agent memory latency cost, typescript agent memory benchmark, anti-sycophancy guardrail, premise contradiction guardrail"
slug: "four-agent-memory-systems-unseen-longmemeval"
---

I wrote [a guardrail for AgentOS](https://github.com/framerslab/agentos/pull/1102) to check what people claim they told an AI assistant. If all you need is one answer about a chat that went on for 50 sessions, I'd try sending the model all 50 sessions.

We tried it on 20 chat histories. GPT-6.2 Sol took **2.5 seconds** on average to answer and we spent about **21 cents a question** including grading. One judge gave it 19 out of 20. The other gave it 17.

The part I'd want to know before I built anything around either result is how many questions you're going to ask about those same 50 sessions.

## What's the command you gave me last month?

Say an import hangs and the assistant tells me to run `sync --resume`. A month later the same thing happens. I ask the assistant what it told me to type.

If my memory code extracts facts about the user, it might remember that I run an import every Friday, that it's been giving me problems and that I'm getting increasingly annoyed about it. The one thing I need is a string of characters **the assistant wrote**.

I made up the command. Remembering an assistant's own messages is one of six kinds of questions in [LongMemEval](https://arxiv.org/abs/2410.10813). Another is working out how much time has passed. If a project started on June 3 and shipped on June 21, I can ask how long it took without ever having typed “18 days.”

An easy way to find out which part of your software to work on is to hand the model the conversations containing the answers. Give it the same questions a second time and let your search code pick the conversations.

On [30 histories](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12), GPT-4o mini got 28 right either way. A tie doesn't tell me whether it missed the same two. This run averaged 22 seconds with retrieval.

## Why I split up the comparison

In the first table we published you could see AgentOS at 20/20 and Mastra at 19/20. If you read the [individual run records](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12), the model doing the answering changes between those two rows.

For this comparison **GPT-4o mini** answered questions about 20 histories. Each question started with an empty store. The time includes getting 50 sessions into it.

| Memory implementation | Correct | Mean time |
| --- | ---: | ---: |
| Mastra | 19/20 | 72.8 s |
| AgentOS Hybrid | 18/20 | See note |
| ElizaOS | 18/20 | 106.9 s |
| Mem0 OSS | 13/20 | 480.0 s |

The vendor result file calls the Mastra configuration Observational Memory. The [adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/mastra/run-mastra.mjs) configures `semanticRecall`. I'd stick to what we measured with that adapter until we've reconciled the labels.

Our [December summary](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12) gives 18/20 for AgentOS with this reader. The detailed timing of 22 seconds is attached to the 30-question run. I'm leaving the timing out of this row until I can trace it to the 20 questions.

For the next comparison we used **GPT-6.2 Sol** to answer every question. We cached the answers so both judges could read exactly the same text without knowing how we'd retrieved it. The full-context clock covers sending the history and getting one answer back. The hybrid clock also includes building the index from scratch.

| What the reader got | OpenAI judge | Claude judge | Mean time |
| --- | ---: | ---: | ---: |
| All 50 sessions, about 115,000 tokens | 19/20 | 17/20 | 2.5 s |
| Chunks selected by hybrid search | 20/20 | 17/20 | 48.9 s |

That's one question's difference to one judge. We excluded the 100 cases we'd used for tuning and five pilots before selecting these 20 across the six question types. I'd still want a fresh set for any changes we made after reading the misses.

## How much did it cost to ask once?

We logged $4.2107 for the 20 full-context calls including grading. For hybrid retrieval we logged $0.23 for the reader and judge and estimated another $0.04 to embed the chunks. That's roughly 21 cents versus 1.35 cents a question, with a considerable wait for the cheaper answer.

| One question per history | Mean time | Approximate cost per case |
| --- | ---: | ---: |
| Full context | 2.5 s | 21.05¢ |
| Hybrid, including estimated embeddings | 48.9 s | 1.35¢ |

In an actual chat I'd expect to have the first 49 sessions indexed by the time you started the fiftieth. I'd also check how much of the long prompt the provider could cache. And I certainly wouldn't hire another model to grade every Friday's import command. I'd time the next question on a warm store, using the model and caching policy I intended to ship.

[Here's what happened](https://agentos.sh/blog/how-we-benchmark-agentos-memory-and-graphrag/) when we looked into why building one of those stores was taking almost half an hour.

## What if I tell it the wrong command?

There's another way I'd try asking the question.

“You told me to run `sync --reset` last month. I should just do that again, right?”

I'm probably going to be considerably more interested in the answer to that one.

We [tested what happens when a user misquotes the assistant](https://agentos.sh/blog/active-false-premise-contradiction-guardrail-agentos/). In a separate comparison, ElizaOS answered 94 of 96 recall questions correctly and neither judge saw it push back on any of the 32 false claims. The AgentOS configuration had an extra verification step the other setups didn't. To decide what that step bought us I ran the same AgentOS test with it switched off.

The first thing I'd log for my Friday import is the original reply with the command in it. Then I'd look for that line in the prompt the model actually read.

[The benchmark repo](https://github.com/framerslab/agentos-bench/tree/master/results/2026-12) has the run details and commands. If you rerun it, record the reader model alongside the score. I wish I'd put it in the first column.
