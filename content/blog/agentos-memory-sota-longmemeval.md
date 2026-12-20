---
title: "How I picked answer models for LongMemEval-S"
date: "2026-04-29"
updated: "2026-12-20"
featured: true
image: "/img/blog/og/agentos-memory-sota-longmemeval.png"
excerpt: "I picked a model for each question type and scored it on the same 500 questions. My in-sample score on LongMemEval-S went from 84.2% to 85.6%."
author: "Johnny Dunn"
category: "Engineering"
keywords: "LongMemEval-S, LongMemEval-M, AgentOS memory benchmark, reader routing, retrieval, in-sample tuning"
---

I got seven more answers right on LongMemEval-S without changing how AgentOS searched the conversations. If I were reading somebody else’s results, I’d want to know when they picked the models.

I picked mine after I’d seen how they did on all 500 questions.

I work on [AgentOS](https://github.com/framerslab/agentos). Its memory layer implements [eight mechanisms from memory research](https://docs.agentos.sh/features/cognitive-memory), including retrieval-induced forgetting and reconsolidation. In this test I left retrieval alone. I wanted to see how much of the score I could change downstream of it.

For each of the 500 questions, I had `gpt-5-mini` guess which of six categories it belonged to. A question about dates or something the user said in a single session went to `gpt-4o` if the classifier gave it one of those two labels. `gpt-5-mini` answered the rest.

In my April 29 write-up, **LongMemEval-S** came to 428 correct answers with routing and 421 with `gpt-4o` answering everything. The routed run took a median of about 3.6 seconds per question and cost $0.0090 per correct answer under the harness’s reader and judge accounting. That leaves out the cost of embedding and reranking.

[Emergence reported 86.0% for its internal system](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag). Its [public reference implementation](https://github.com/EmergenceAI/emergence_simple_fast) scored 79% in the same report. Those are two different systems.

On **LongMemEval-M**, the same routing rule scored 70.2% at $0.0078 per correct answer in reader and judge tokens. Each question comes with 1.5M tokens of conversation across 500 sessions. Of the 14 memory-library vendors I audited, none published an M score. The closest published external result I found was 71.7% from AgentBrain's closed-source SaaS.

In the [Wu et al., ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) [^1] results that pass 5 chunks to the reader, 70.2% is 4.5 points above the round-level configuration (65.7%) and 1.2 points below the session-level configuration (71.4%). The paper's highest GPT-4o score is 72.0% at round-level Top-10. GPT-4o answers every question in those runs. AgentOS uses the same reader router as on S. M gives retrieval a different set of conversations to search, and it reuses all 500 S questions. The routing table therefore had no held-out validation on M either.

Why did the longer histories cost me less to read? I set `--reader-top-k 5` for M. The model got five chunks from each history. On S I left the default alone and sent it ten.

The April [leaderboard](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) has the breakdowns, costs and confidence intervals. The Git files for these runs are LFS pointers. I can show you the totals and the commands to rerun the test. The pointers alone won’t tell you which questions changed sides. Both [the runtime](https://github.com/framerslab/agentos) and [the harness](https://github.com/framerslab/agentos-bench) are available under Apache-2.0.

<div id="tldr-for-the-busy-reader" class="scroll-mt-24"></div>

## How the two April runs compare

| Variant | AgentOS | Closest published competitor | Cost-per-correct | License | Status |
|---|---:|---|---:|---|---|
| **LongMemEval-S** (115K tokens, 50 sessions) | **85.6%** | EmergenceMem Internal **(closed-source)** 86.0%, Mastra OM gpt-4o 84.23%, Supermemory 81.6% | **$0.0090** | Apache-2.0 | 84.2% with `gpt-4o` alone. Routing was tuned on the same questions. |
| **LongMemEval-M** (1.5M tokens, 500 sessions) | **70.2%** | AgentBrain 71.7% (closed-source SaaS).  | **$0.0078** | Apache-2.0 | Same questions as S, with longer histories |

[Full benchmarks reference](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) · [Transparency audit framework](/blog/memory-benchmark-transparency-audit)

---

## Part 1: LongMemEval-S, with and without the reader router

LongMemEval-S has 115K tokens of conversation per question and roughly 50 sessions per haystack. It fits in a single `gpt-4o` call. Every memory-library vendor with a public LongMemEval claim publishes on S.

This table groups published LongMemEval-S runs that use `gpt-4o` as the reader and includes the routed AgentOS run, which sends four of the six categories to `gpt-5-mini`. The two AgentOS runs use the same retrieval, so their scores show what changed when I switched reader setups on these questions. Both cover all N=500 questions and use `gpt-4o-2024-08-06` as judge with rubric `2026-04-18.1`. The judge's measured false-positive rate was 1%.

| System (`gpt-4o` reader unless noted) | Accuracy | $/correct | p50 latency | p95 latency | Source |
|---|---:|---:|---:|---:|---|
| EmergenceMem Internal **(closed-source proprietary)** | 86.0% | not published | 5,650 ms | not published | [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag) |
| **AgentOS canonical-hybrid + reader router** (`gpt-4o` on two categories, `gpt-5-mini` on four) | **85.6%** | **$0.0090** | **3,558 ms** | **7,264 ms** | this work |
| Mastra OM gpt-4o (gemini-flash observer) | 84.23% | not published | not published | not published | [mastra.ai](https://mastra.ai/research/observational-memory) |
| AgentOS canonical-hybrid, `gpt-4o` on every question | 84.2% | not published | not published | not published | [leaderboard](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) |
| Supermemory gpt-4o | 81.6% | not published | not published | not published | [supermemory.ai](https://supermemory.ai/research/) |
| EmergenceMem Simple Fast (rerun in agentos-bench) | 80.6% | $0.0581 reader only; $0.0587 with judge | 3,703 ms | 9,200 ms | [adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/emergence-simple-fast/) |
| Zep | 71.2% with GPT-4o, 63.8% with GPT-4o mini | See paper | See paper | See paper | [Zep’s paper, Table 2](https://arxiv.org/pdf/2501.13956#page=7) |

On our 500 questions, one more correct answer moves the score by 0.2 percentage points. Mastra’s 84.23% and our 84.2% tell me to look at how the teams ran and graded the tests before I draw any conclusions about the difference.

With `gpt-4o` as the reader, AgentOS and Mastra Observational Memory (Apache-2.0) are level on LongMemEval-S at 84.2% and 84.23%, respectively. Those are the two best "you can install this and use it in your product under a permissive license" scores for memory libraries. The reader router sends four categories to `gpt-5-mini`, bringing AgentOS to **85.6%**. The router was calibrated on the same 500 questions, with no hold-out set, so the gain is in-sample. EmergenceMem's 86% Internal score comes from a SaaS endpoint. Their public reference reports 79% in a repo with no license.

AgentOS has a p50 latency of 3,558 ms. EmergenceMem publishes a median of 5,650 ms. The remaining vendors don't publish per-case latency.

### Architecture

Every question flows through a single retrieval path: BM25 + dense + cross-encoder rerank (`canonical-hybrid`). With `text-embedding-3-small` as the dense embedder, recall@10 sits at **0.981** across the full N=500 set, so the reader sees the relevant chunks on essentially every query. Verbatim temporal detail and preference statements survive the pipeline intact, which is what the multi-session and single-session-preference categories require.

The router uses `gpt-5-mini` to classify each question, adding one LLM call at about $0.000138 per case. `gpt-4o` answers questions classified as temporal-reasoning or single-session-user. `gpt-5-mini` answers the other four categories. I used the per-category measurements below to choose that mapping on the same 500 questions that produced 85.6%, with no held-out set. With `gpt-4o` answering every question, the same retrieval scored 84.2%. The largest gain the leaderboard shows is in single-session-preference, where `gpt-5-mini` scored 86.7% and `gpt-4o` scored 76.7% on the same retrieval.

**Cost at scale.** At $0.0090 per correct answer, 1,000 correct answers cost about $9. The run spent $3.84 on 500 questions, or about $7.67 per 1,000 questions asked. At those token costs, a chatbot averaging 5 RAG calls per conversation would spend about $38 across 1,000 conversations. These figures count only LLM reader and judge tokens. Actual spend also depends on rerank and embedding fees and how many calls a deployment makes.

### Reader-router calibration

```ts
export const MIN_COST_BEST_CAT_2026_04_28_TABLE = {
  preset: 'min-cost-best-cat-2026-04-28',
  mapping: {
    'temporal-reasoning': 'gpt-4o',
    'single-session-user': 'gpt-4o',
    'single-session-preference': 'gpt-5-mini',
    'single-session-assistant': 'gpt-5-mini',
    'knowledge-update': 'gpt-5-mini',
    'multi-session': 'gpt-5-mini',
  },
};
```

Per-category at the 85.6% headline:

| Category | Accuracy | n |
|---|---:|---:|
| single-session-assistant | 98.2% | 56 |
| single-session-user | 92.9% | 70 |
| knowledge-update | 91.0% | 78 |
| single-session-preference | 86.7% | 30 |
| temporal-reasoning | 84.2% | 133 |
| multi-session | 74.4% | 133 |

### Thirteen adjacent configurations, all regressed

Each variant below changes one setting. None raised the aggregate score. The variants were tested on two configurations, so each table names its baseline. Phase A runs a stratified sample of 54 questions, 9 from each of the six categories. Phase B runs all 500.

**On the 85.6% configuration** (canonical-hybrid retrieval over `text-embedding-3-small`, Cohere `rerank-v3.5`, the reader router, no policy router). Its Phase A baseline is 85.2% (46 of 54) and its Phase B baseline is the 85.6% headline (428 of 500):

| Probe | Result | Δ vs baseline |
|---|---:|---:|
| `--hyde` | 79.6% Phase A (43 of 54) | -5.6 points vs 85.2% Phase A |
| `text-embedding-3-large` | 83.4% Phase B | -2.2 points vs 85.6%, at **20× slower latency** |
| `--om-classifier-model gpt-4o` | 84.0% Phase B | -1.6 points vs 85.6%, at +44% cost |
| `--rerank-model rerank-v4.0-pro` | 84.6% Phase B | -1.0 points vs 85.6%; 4 of 6 categories regress |

Two S-tuned retrieval routers on this configuration each scored 77.8% at Phase A (42 of 54), with multi-session at 2 of 9 and 3 of 9 against 7 of 9 in the Phase A baseline, and were dropped before Phase B.

A Phase B run with `--reader-router min-cost-best-cat-gpt5-tr-2026-04-29` scored 83.2% (416 of 500). The bench's reader pool contains gpt-4o and gpt-5-mini. Cases assigned to gpt-5 fell back to gpt-4o, leaving the reader mix the same as in the 85.6% run. I left the run out of the comparison because gpt-5 answered none of the questions.

**On the earlier policy-router configuration** (the same reader router plus the Tier 3 `minimize-cost` policy router, which scored 84.8% at Phase B). Every row is Phase A, against that configuration's own Phase A baseline of 85.2% (46 of 54):

| Probe | Result | Δ vs 85.2% Phase A |
|---|---:|---:|
| `--reader-top-k 30` | 81.5% | -3.7 points |
| `--hyde` | 83.3% | -1.9 points |
| `--rerank-candidate-multiplier 5` | 75.9% | -9.3 points |
| `--retrieval-config-router minimize-cost-augmented` | 77.8% | -7.4 points |
| `--policy-router-preset balanced` | 74.1% | -11.1 points |
| `--policy-router-preset maximize-accuracy` | 83.3% | -1.9 points |
| `text-embedding-3-large` | 83.3% | -1.9 points |

Removing the policy router produced the 85.6% run. Six variants of that configuration and seven of the earlier policy-router configuration scored below their respective baselines, thirteen in all. The [transparency notes](https://github.com/framerslab/agentos-bench/blob/b764eb0b0a83762793e3ddddc5415fd2bdcdbde9/results/eval-matrix-v1/transparency-notes.md) record what changed in each run.

#### A note on HyDE at S scale

The [Gao et al. (2022) HyDE paper](https://arxiv.org/abs/2212.10496) introduced hypothetical document embedding to improve recall. Ask the LLM to draft a plausible answer and embed *that* in place of the question. That can put the embedding closer to answer-like documents in the index. The [Lei et al. (2025) Adaptive HyDE paper](https://arxiv.org/abs/2507.16754) also finds a recall gain on a 3M-post Stack Overflow corpus, where the search pool is large and questions and answers differ sharply in style.

In the 50-session run, BM25, dense retrieval and Cohere `rerank-v3.5` already found most of what the reader needed. HyDE added a model call. We didn’t see a benefit on the small S sample.

The longer histories gave me a different result. I’ll get to the size of that difference below.

---

## Part 2: LongMemEval-M, with the same reader router

LongMemEval-M gives you about 1.5M tokens of conversation across 500 sessions for each question. I couldn’t fit that history into a single GPT-4o request.

### What LongMemEval is, and what M means

[LongMemEval](https://github.com/xiaowu0162/LongMemEval) [^4] is an academic memory benchmark introduced in ["LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory"](https://arxiv.org/abs/2410.10813) (Wu et al., ICLR 2025) [^1]. The dataset, evaluation harness, and rubric are open source at [github.com/xiaowu0162/LongMemEval](https://github.com/xiaowu0162/LongMemEval) [^4]. The 12 paper authors are academic researchers, none affiliated with a memory-library vendor.

The benchmark ships two variants by haystack scale:

| Variant | Tokens per haystack | Sessions per haystack | Fits in a GPT-4o request? |
|---|---:|---:|---|
| **S** | ~115K | ~50 | Usually fits in [GPT-4o’s 128K window](https://developers.openai.com/api/docs/models/gpt-4o) if the prompt and response leave enough room. |
| **M** | ~1.5M | ~500 | Too long for that reader in one call. |

Going from S to M changes the retrieval problem as the corpus grows 13×. At S scale, a memory architecture has to compete with putting the whole conversation straight into the context window. [Mastra's full-context baseline](https://mastra.ai/research/observational-memory) [^2] scores 60.20% at `gpt-4o`. With Observational Memory on the same model, Mastra scores 84.23%. Part of that 24-point lift comes from token compression. The OM config fits in fewer tokens, so the reader has less to process. Penfield Labs makes the same point in [their April 2026 LOCOMO audit](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg) [^3]. When the corpus fits in the context window, part of what the benchmark measures is how well you manage that window.

At M scale the corpus does not fit in context. Retrieval is the only path, and the benchmark measures whether retrieval can find the relevant chunks in roughly 25,000 candidates across 500 sessions.

<div id="the-vendor-landscape-on-longmemeval-audited-2026-04-29" class="scroll-mt-24"></div>

### Published LongMemEval results in April 2026

The table below covers every memory library or platform with a public LongMemEval claim found in research pages, blog posts, GitHub repos, and peer-reviewed papers as of 2026-04-29.

| Vendor | License | Their published S number | Their published M number |
|---|---|---|---|
| [Mem0 v3 / Mem0 OS](https://mem0.ai/research) | Apache 2.0 | 92-93.4% | not published |
| [Mastra Observational Memory](https://mastra.ai/research/observational-memory) | Apache 2.0 | 84.23-94.87% | **not published** |
| [Hindsight (vectorize.io)](https://github.com/vectorize-io/hindsight) | open repo | 91.4% | not published |
| [Neutrally](https://github.com/xiaowu0162/LongMemEval/issues) | public production system | 89.4% (LongMemEval repo issue submission, gpt-4o judge) | not published |
| [Zep / Graphiti](https://blog.getzep.com/state-of-the-art-agent-memory/) | Apache 2.0 | [71.2% with GPT-4o, 63.8% with GPT-4o mini](https://arxiv.org/pdf/2501.13956#page=7) | See paper |
| [EmergenceMem](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag) | 86% Internal is **closed-source SaaS**; the 79% reference repo [`emergence_simple_fast`](https://github.com/EmergenceAI/emergence_simple_fast) **has no license** (public code, not legally redistributable) | 79% (no-license repo) / 86% (closed SaaS) | not published |
| [Supermemory](https://supermemory.ai/research/) | open | 81.6-99% | not published |
| [MemMachine](https://github.com/memmachine) | open repo | 93% | not published |
| [Memoria](https://github.com/memoriaai) | open | 88.78% | not published |
| [agentmemory (JordanMcCann)](https://github.com/JordanMcCann/agentmemory) | MIT | 96.2% (no methodology) | not published |
| [Backboard](https://github.com/Backboard-io/Backboard-longmemEval-results) | open | 93.4% | not published |
| [ByteRover](https://www.byterover.dev) | closed | 92.8% | not published, explicit "M scales beyond any context window" |
| [Letta](https://www.letta.com/) (formerly MemGPT) | Apache 2.0 | not published on LongMemEval | not published |
| [Cognee](https://github.com/topoteretes/cognee) | Apache 2.0 | not published on LongMemEval | not published |
| [AgentBrain](https://github.com/AgentBrainHQ) | **closed-source SaaS** | not published | **71.7%** (Test 0; requires hosted Brain endpoint to reproduce) |
| **[agentos-bench](https://github.com/framerslab/agentos-bench) (this work)** | **Apache-2.0** | **85.6%** | **70.2%** |

Each row links the vendor's own published claim, and the [transparency audit](/blog/memory-benchmark-transparency-audit) scores what six of them disclose on 12 axes.

### Three operational barriers to publishing on M

1. **Context window.** The S history leaves about 13K tokens in GPT-4o’s 128K window for the rest of the request and the answer. The M history alone exceeds that limit.

2. Dataset loading. `longmemeval_m.json` is 2.7 GB. Node's V8 engine has a max-string-length cap that rejects `fs.readFile` on a file of that size. The streaming fix is `chain([createReadStream, parser(), streamArray()])` from `stream-json` + `stream-chain`, routed by a file-size probe at >1 GB. The loader is [`src/benchmarks/longmemeval/dataset.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/longmemeval/dataset.ts).

3. **Input volume.** Five hundred histories of roughly 1.5M tokens each add up to about 750M input tokens. With retrieval, the reader only gets the selected chunks. You still have to index the histories.

### What the LongMemEval paper reports on M

Wu et al., Table 3 of [arXiv:2410.10813](https://arxiv.org/abs/2410.10813), reports academic-baseline configurations on LongMemEval-M. The strongest configuration in the paper:

> 72.0% on LongMemEval-M with GPT-4o + Stella V5 retriever + Value=Round + K=V+fact + Top-10.

The same Table 3 reports several other GPT-4o configurations: Round Top-5 K=V+fact at 65.7%, Session Top-5 K=V+fact at 71.4%, Session Top-10 K=V+fact at 70.0%. The 72.0% number is the strongest result in Table 3 across all GPT-4o configurations.

The dataset, evaluation harness, and rubric are open source at [xiaowu0162/LongMemEval](https://github.com/xiaowu0162/LongMemEval). The paper's GPT-4o results at Top-5 retrieval (the configuration AgentOS uses) span 65.7% (round-level) to 71.4% (session-level). At Top-10 the strongest is 72.0% (round-level).

<div id="where-we-land" class="scroll-mt-24"></div>

### What the scores let me compare

| System | Accuracy | 95% range | License | Source |
|---|---:|---|---|---|
| AgentBrain | 71.7% (Test 0) | not published | closed-source SaaS | [github.com/AgentBrainHQ](https://github.com/AgentBrainHQ) |
| **🚀 AgentOS** (sem-embed + reader router + top-K=5) | **70.2%** | **[66.0%, 74.0%]** | **Apache-2.0** | [agentos-bench](https://github.com/framerslab/agentos-bench) |
| LongMemEval paper, strongest GPT-4o result | 72.0% (round, Top-10) / 71.4% (session, Top-5) | not published | open repo | [Wu et al., ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| Mem0 v3, Mastra OM, Hindsight, Zep, EmergenceMem, Supermemory, MemMachine, Memoria, agentmemory, Backboard, ByteRover, Letta, Cognee | not published | | various | reports S only |

AgentOS scored 70.2%, close to the strongest published M results in the LongMemEval paper. The paper's best GPT-4o result is 72.0% at round-level Top-10. At the same Top-5 retrieval budget as AgentOS, the paper reports scores from 65.7% (round) to 71.4% (session). The readers differ. The paper uses GPT-4o for every question, and AgentOS routes four categories to `gpt-5-mini` in the 70.2% run. The closest published external score is 71.7% from AgentBrain's closed-source SaaS. Reproducing it requires access to their hosted endpoint. agentos-bench publishes the configuration and a CLI command to reproduce the run at [github.com/framerslab/agentos-bench](https://github.com/framerslab/agentos-bench).

### Architecture

The 70.2% configuration uses HyDE-augmented BM25 + dense retrieval over `text-embedding-3-small`, Cohere `rerank-v3.5` cross-encoder rerank with a candidate-pool multiplier of 5, **reader-top-K=5**, and the same per-category reader router used at S scale. A LongMemEval-M haystack contains ~1.5M tokens spread across 500 sessions, producing ~25,000 candidate chunks. The reader sees only the 5 highest-scoring chunks the cross-encoder returns.

I sent the reader five chunks. [Table 3 of Wu et al.](https://arxiv.org/abs/2410.10813) reports both five and ten. Its best GPT-4o result used ten. Adding another five chunks also changes where the relevant passage sits in the prompt. [Liu et al.](https://arxiv.org/abs/2307.03172) tested how position affects answers in long contexts.

At M scale, scores were higher when the retriever gave the reader fewer, better-ranked chunks. The retriever has to find the relevant chunks, and the reader has to use them to answer.

At $0.0078 per correct answer over a 1.5M-token haystack, 1,000 correct answers cost about $7.80. The run spent $2.74 on LLM reader and judge tokens for 500 questions, or about $5.48 per 1,000 questions asked.

### Per-category at the 70.2% M headline

| Category | Accuracy | n |
|---|---:|---:|
| single-session-assistant | 96.4% | 56 |
| single-session-user | 91.4% | 70 |
| knowledge-update | 78.2% | 78 |
| temporal-reasoning | 66.2% | 133 |
| single-session-preference | 63.3% | 30 |
| multi-session | 48.9% | 133 |

### Four one-knob probes all regressed on M

Each variant was tested as a single-variable change on top of the 70.2% configuration.

| Probe | Aggregate | Δ | Verdict |
|---|---:|---:|---|
| `--reader-top-k 3` | 65.2% | -5.0 points; ranges disjoint | refuted |
| `--hyde` off | 69.2% | -1.0 points; tied within range | marginal |
| `--rerank-candidate-multiplier 10` | 60.0% | -10.2 points; ranges disjoint | catastrophically refuted |
| `--two-call-reader` (Chain-of-Note) | 58.6% | -11.6 points; ranges disjoint | refuted |

Top-K=5 with HyDE on and rerank-multiplier 5 is the local optimum in the tested parameter space.

Turning HyDE off brought the M score from 70.2% to 69.2%. That 1.0-point difference falls within the bootstrap range, so I'd call it marginal. The direction agrees with the [Lei et al. (2025) result](https://arxiv.org/abs/2507.16754) for Stack Overflow. One possible explanation is that across 500 sessions and 1.5M tokens, BM25 and dense retrieval can miss a session needed for a multi-hop answer. Embedding a hypothetical answer may help when the question and the relevant passage are worded differently. The S run showed no gain from HyDE.

I left HyDE off for S and on for M in these runs. Five more correct answers on M would be enough for me to run the comparison again on fresh questions. AgentOS leaves HyDE off by default (`enabled: false`).

---

## Part 3: Why M is harder than S

Multi-session and temporal-reasoning make up 53% of all M cases and have the lowest per-category scores at M scale (48.9% and 66.2%, respectively). The cross-encoder has a harder time finding the relevant session as the number of candidates per haystack grows from 50 to 500. Multi-session bridge queries require the model to combine evidence from two distinct sessions. At S scale you have to pick 2 of 50. At M scale it's 2 of 500. Those two categories have the most room to improve on M, and higher scores there would raise the overall score.

On the longer histories, the score for questions about what the assistant said fell from 98.2% to 96.4%. For questions about what the user said, it went from 92.9% to 91.4%. Preferences were another story. The reader got 26 of 30 right on S and 19 of 30 on M.

---

## Mastra's `gpt-5-mini` configuration scores above their `gpt-4o` configuration

Mastra reports 84.23% on LongMemEval-S with `gpt-4o` as the reader and 94.87% with `gpt-5-mini`. The two configurations also differ in how they prepare the material for the reader. The `gpt-5-mini` setup does some of the reasoning at ingest, using observers and reflectors.

In [Mastra’s 84.23% run](https://mastra.ai/research/observational-memory), `gpt-4o` answers the question. `gemini-2.5-flash` does the observation and reflection work when the conversations come in.

In Mastra's `gpt-5-mini` + Observational Memory configuration, the pipeline does additional ingest-time work. A [`gemini-2.5-flash`](https://blog.google/technology/google-deepmind/gemini-2-5/) "observer" runs over each session at ingest and extracts structured observation logs. A second `gemini-2.5-flash` "reflector" synthesizes the observations into long-term cross-session insights. At query time, the `gpt-5-mini` reader uses the observation log and the reflections. It never sees the raw chunks. The architecture is documented on [Mastra's Observational Memory research page](https://mastra.ai/research/observational-memory) and described in [VentureBeat's coverage](https://venturebeat.com/data/observational-memory-cuts-ai-agent-costs-10x-and-outscores-rag-on-long).

The 94.87% is excluded from the comparison tables in this post for two reasons:

1. AgentOS at the same stack (`gpt-5-mini` reader + `gemini-2.5-flash` observer) on LongMemEval-S Phase A produced 70.4%, a 24-point gap from the published headline. The methodology disclosed on Mastra's research page does not contain enough detail for direct reproduction.

2. There's no published confidence range for the 94.87%. Mastra's reported 84.23% with `gpt-4o` falls inside the 95% confidence range for AgentOS's 85.6% run [82.4%, 88.6%]. AgentOS scored 84.2% with `gpt-4o` answering every question. At that resolution, Mastra and AgentOS are tied.

The matched cross-vendor comparison in Part 1 is AgentOS's `gpt-4o`-only run against Mastra's `gpt-4o` configuration.

---

## Part 4: Reproducibility issues in the published vendor record

The patterns documented below are the methodology checks the agentos-bench harness applies before publishing any number, and the gaps between agentos-bench numbers and other vendors' published numbers.

### LOCOMO answer-key and judge error rates

[Penfield Labs (April 2026)](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg) audited LOCOMO and reported 99 errors in 1,540 answer-key entries (6.4% ground-truth error rate), and a 62.81% false-positive rate on LOCOMO's default LLM judge against an intentionally-wrong topically-adjacent answer set.

Those errors don’t tell me how many points to discount from somebody’s score. I’d want to look at the questions where the systems disagreed and check the answers against the original conversations.

For context, [Northcutt et al. (NeurIPS 2021)](https://arxiv.org/abs/2103.14749) found a 3.3% label-error rate sufficient to destabilize benchmark rankings.

### LongMemEval-S overlap with current context windows

A LongMemEval-S question comes with about 115K tokens of chat history. That makes it possible to try a [full-context baseline](/blog/four-agent-memory-systems-unseen-longmemeval/) with a reader that has room for the history, instructions and answer.

Mastra's full-context baseline with `gpt-4o` is 60.20%. Its Observational Memory configuration scores 84.23% with the same model. Token compression accounts for part of the 24-point gap, making it harder to isolate the effect of the retrieval architecture.

With GPT-4o I couldn’t run that same full-history comparison on M.

### Cross-vendor reimplementation discrepancies

In May 2025, [Mem0 published a research paper](https://mem0.ai/research) positioning their product as state-of-the-art on LOCOMO. Their comparison table scored Zep at 65.99%. Zep [responded](https://blog.getzep.com/lies-damn-lies-statistics-is-mem0-really-sota-in-agent-memory/), reran the evaluation with their own configuration, and reported 75.14% ±0.17 for Zep. Zep attributed the gap to Mem0 running Zep with sequential search instead of concurrent search.

I had to correct my own comparison here. I’d described Zep’s 63.8% as somebody else’s attempt to reproduce [its 71.2% result](https://blog.getzep.com/state-of-the-art-agent-memory/). Both numbers are in [Table 2 of Zep’s paper](https://arxiv.org/pdf/2501.13956#page=7). GPT-4o mini answered the questions in the 63.8% run. GPT-4o answered them in the 71.2% run.

### Notable methodology-disclosure findings

- [EmergenceMem "Simple Fast"](https://github.com/EmergenceAI/emergence_simple_fast) hardcodes `top_k=42` in retrieval.
- [Mastra's research page](https://mastra.ai/research/observational-memory) reports 84.23% with `gpt-4o`. In that same configuration, both the observer and the reflector use `gemini-2.5-flash` from a different provider.
- [Mem0's research page](https://mem0.ai/research) reports 92.0% on LongMemEval. [Their research-2 page](https://mem0.ai/research-2) reports 93.4% on the same benchmark.
- I excluded the MemPalace result because of the [reported problems with its evaluator](https://hackernoon.com/resident-evil-star-milla-jovovich-shipped-an-ai-memory-system-devs-shredded-its-benchmarks).

### What competitors actually publish on 12 transparency axes

| Transparency axis | Mem0 | Mastra | Supermemory | Zep | Emergence | Letta | AgentOS |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Aggregate accuracy | yes | yes | yes | yes | yes | partial | yes |
| 95% confidence range on headline | no | no | no | partial | no | no | yes |
| Per-category 95% range | no | no | no | no | no | no | yes |
| Reader model disclosed | no | yes | partial | yes | yes | no | yes |
| Observer / ingest model disclosed | no | yes | no | yes | yes | no | yes |
| USD cost per correct | no | no | no | no | no | no | yes |
| Latency avg / p50 / p95 | no | no | no | partial | median only | no | yes |
| Per-category breakdown | no | yes | yes | yes | yes | partial | yes |
| Open-source benchmark runner | yes | partial | yes | partial | yes | no | yes |
| Per-case run JSONs at fixed seed | no | no | no | no | no | no | LFS pointers only |
| Judge-adversarial probe | no | no | no | no | no | no | yes |
| Cross-vendor cross-vendor table | no | no | partial | partial | yes | no | yes |

### Judge FPR comparison

| Benchmark | AgentOS judge FPR | LOCOMO default judge FPR (Penfield audit) |
|---|---:|---:|
| LongMemEval-S | 1% [0%, 3%] | not measured |
| LongMemEval-M | 2% [0%, 5%] | not measured |
| LOCOMO | **0 of 100** | **62.81% of 1,540** |

Penfield tested `gpt-4o-mini` with deliberately wrong answers on the right topic. Our LoCoMo probe used `gpt-4o-2024-08-06`, rubric `2026-04-18.1` and a different set of distractors. We didn’t measure how often either judge would pass an error in a real system’s answers.

---

## Part 5: Reproducing both headlines

OpenAI and Cohere API keys are required. The `setup` command downloads the LongMemEval dataset from its upstream on Hugging Face.

### LongMemEval-S 85.6% headline

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench
pnpm install && pnpm build
node ./dist/cli.js setup --benchmark longmemeval-s

# Set OPENAI_API_KEY and COHERE_API_KEY in your environment
NODE_OPTIONS="--max-old-space-size=8192" node ./dist/cli.js run longmemeval-s \
  --reader gpt-4o \
  --memory full-cognitive --replay ingest \
  --hybrid-retrieval --rerank cohere \
  --embedder-model text-embedding-3-small \
  --reader-router min-cost-best-cat-2026-04-28 \
  --concurrency 5 \
  --bootstrap-resamples 10000 \
  --seed 42
```

Leave out `--reader-router` and the bench uses `--reader` for every case. That's the configuration behind the leaderboard's 84.2% `gpt-4o`-only run.

### LongMemEval-M 70.2% headline

```bash
node ./dist/cli.js setup --benchmark longmemeval-m

NODE_OPTIONS="--max-old-space-size=8192" node ./dist/cli.js run longmemeval-m \
  --reader gpt-4o \
  --memory full-cognitive --replay ingest \
  --hybrid-retrieval --rerank cohere --rerank-candidate-multiplier 5 \
  --reader-top-k 5 \
  --hyde \
  --embedder-model text-embedding-3-small \
  --reader-router min-cost-best-cat-2026-04-28 \
  --concurrency 5 \
  --bootstrap-resamples 10000 \
  --seed 42
```

Both runs write a JSON file with per-case results under `results/runs/`. `--seed 42` sets the seed for bootstrap resampling. Leave it out and the confidence ranges use draws from `Math.random`. You can compare runs against the leaderboard at [`results/LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md).

---

## Architecture

AgentOS follows the [CoALA framework (Sumers et al., 2023)](https://arxiv.org/abs/2309.02427) by partitioning memory explicitly and using a decision-making module to choose a strategy for each query. The `MemoryRouter` corresponds to CoALA's memory module, and the reader router (`selectReader`) corresponds to its decision module.

The closest comparable architecture in the published record is [Letta](https://www.letta.com/blog/memgpt-and-letta) (formerly MemGPT, [Packer et al., 2023](https://arxiv.org/pdf/2310.08560)), which models the LLM as a virtual operating system with paged memory. Letta has not published a LongMemEval number under the post-MemGPT branding.

Eight cognitive-memory mechanisms underlie the architecture (reconsolidation, retrieval-induced forgetting, involuntary recall, feeling-of-knowing, gist extraction, schema encoding, source confidence decay, emotion regulation), running on top of Ebbinghaus decay, and are documented with primary-source citations in the [AgentOS Cognitive Memory docs](https://docs.agentos.sh/features/cognitive-memory).

## Remaining headroom

Multi-session had the lowest score on both variants. On M it scored 48.9%, up from 29.3% under top-K=50. Single-session-assistant scored 96.4% and single-session-user scored 91.4%. On S, multi-session scored 74.4% against the overall 85.6%. These questions require evidence from distinct sessions, and broadening retrieval left that gap open in the runs I tested.

Two mechanisms that target that gap are untested here:

1. Stage E: Hindsight 4-network typed-observer, adding a typed-graph signal orthogonal to BM25 + dense + Cohere rerank. Architecture follows [Hindsight (vectorize.io, 2025)](https://arxiv.org/html/2512.12818v1).
2. K=V+fact key augmentation (Wu et al., Table 3 configuration) indexes sessions by raw content and extracted facts and uses dual-key vector lookup. The Phase B `--rerank-candidate-multiplier 10` ablation showed a change of -10.2 points in the same retrieval-heavy categories K=V+fact would affect. That suggests any gains from K=V+fact may be limited.

---

## Methodology disclosures

What's apples-to-apples in the comparisons above:

- The AgentOS run with `gpt-4o` answering every question (84.2%) uses the same reader as Mastra OM gpt-4o, Supermemory gpt-4o and EmergenceMem. The 85.6% headline routes four categories to `gpt-5-mini`.
- Same benchmark dataset (500 LongMemEval-S cases and 500 LongMemEval-M cases).
- Same judge harness on every AgentOS run (`gpt-4o-2024-08-06` with rubric `2026-04-18.1`). The judge's false-positive rate was 1% on S, 2% on M, and 0% on LOCOMO.
- The 95% confidence ranges use 10,000 resamples. Most vendors don't publish ranges at all.

What isn't, with caveats:

- Vendors use different judging methods and publish numbers from their own evaluations.
- Mastra, Supermemory, and EmergenceMem don't publish $/correct or per-case latency, so there's no direct cost or latency comparison. The figures above are $0.0090 per correct on S and $0.0078 on M, with p50 latency of 3,558 ms on S. Cost per correct counts LLM reader and judge tokens and excludes Cohere rerank fees and embedding API cost.
- Mastra's 94.87% headline uses `gpt-5-mini` + `gemini-2.5-flash` observer. We can't reproduce it from their public methodology page, so it sits outside the Part 1 table.
- Mem0 v3's 93.4% is a managed-platform number with no published confidence range, no judge disclosure, and no reader disclosure. Their own [State of AI Agent Memory 2026](https://mem0.ai/blog/state-of-ai-agent-memory-2026) post reports 66.9% on LOCOMO for the production stack.
- Hindsight's 91.4% uses `gemini-3-pro` as reader. Supermemory's 85.2% uses `gemini-3-pro` as reader. Both are cross-provider, so they sit outside the Part 1 table.
- Managed-platform numbers (Mastra, Mem0 v3, agentmemory) run on infrastructure with platform-specific optimizations that aren't necessarily portable.

---

## Evaluating memory libraries

Three open-source benchmark harnesses cover the LongMemEval / LOCOMO space:

- [agentos-bench](https://github.com/framerslab/agentos-bench) [^5]: LongMemEval-S/M, LOCOMO, BEAM, and seven cognitive-mechanism micro-benchmarks. 95% confidence ranges, judge-adversarial probes, per-stage retention metric, and a `--seed` flag that makes the bootstrap ranges repeatable.
- [Supermemory memorybench](https://github.com/supermemoryai/memorybench) [^6]: LoCoMo, LongMemEval, ConvoMem against Supermemory, Mem0, and Zep with multi-judge support.
- [Mem0 memory-benchmarks](https://github.com/mem0ai/memory-benchmarks) [^7]: LOCOMO and LongMemEval against Mem0 Cloud and OSS.

Reproducible memory benchmarks require a published seed, configuration, and per-case run JSONs alongside the headline number.

<div id="closing" class="scroll-mt-24"></div>

## What I would rerun

In the April 29, 2026 snapshot, `gpt-4o` alone scored 84.2% on LongMemEval-S with the same retrieval, level with Mastra's `gpt-4o` result. The routed run scored **85.6%** at $0.0090 per correct answer in LLM reader and judge tokens. It used `gpt-5-mini` for four of the six categories. I tuned the routing table on the same 500 questions, so the 1.4-point gain is in-sample.

LongMemEval-M scored **70.2%** at $0.0078 per correct answer with the same router. M has histories longer than GPT-4o’s context window, and it reuses all 500 S questions. Neither run validates the router on held-out questions. In the public results I found that April, AgentOS was the only open-source library above 65% on M.

AgentOS uses [Ebbinghaus decay](https://docs.agentos.sh/features/cognitive-memory) with eight cognitive-memory mechanisms, including [retrieval-induced forgetting](https://docs.agentos.sh/features/cognitive-memory) and [reconsolidation](https://docs.agentos.sh/features/cognitive-memory). The design lets the agent forget some of what it sees and is meant to help it generalize from what it keeps. The April runs measure how often the reader answered correctly with that memory layer in place.

The Apache-2.0 runtime is at [github.com/framerslab/agentos](https://github.com/framerslab/agentos). To rerun the scores, use the setup and run commands above with the harness at [github.com/framerslab/agentos-bench](https://github.com/framerslab/agentos-bench). The setup command downloads the dataset from [the LongMemEval upstream](https://github.com/xiaowu0162/LongMemEval).

## FAQ

### What's the difference between LongMemEval-S and LongMemEval-M?

S gives retrieval 115K tokens of conversation across about 50 sessions per question. That can fit in a `gpt-4o` request if you keep the rest of the prompt short. M gives retrieval 1.5M tokens across 500 sessions, too much for that reader in one request. AgentOS scored 85.6% on S and 70.2% on M with a router tuned on the questions both variants share.

### What's the highest LongMemEval-S score anyone has claimed?

I saw a 99% claim in April. For a comparison I could explain, I used runs that identified the reader. Mastra published 84.23% with `gpt-4o`. I got 84.2% with that reader. My 85.6% run changed the reader on four categories, using a rule I’d picked on the test questions themselves.

### Why publish 85.6% when others claim higher numbers?

I published the April AgentOS scores with the answer model, retrieval settings, judge, seed flag for the confidence ranges, and a CLI you can run using the Apache-2.0 code. The 99% and 95% claims leave at least one of those details out, which limits the comparison. I'd cite a `gpt-4o` result above 84.2% or a routed result above 85.6% with the same disclosures.

### Is the AgentOS bench code public?

Yes. [github.com/framerslab/agentos-bench](https://github.com/framerslab/agentos-bench), Apache-2.0. Includes the harness, the EmergenceMem Simple Fast adapter, the judge config, and the leaderboard with every reported headline. The per-case run JSONs are committed only as Git LFS pointers, without their objects.

### What reader model does AgentOS use?

Both headline results use the question category to pick a reader. A `gpt-5-mini` classifier labels each question. `gpt-4o` answers temporal-reasoning and single-session-user questions, and `gpt-5-mini` answers the other four categories. For the S headline, that sent 235 questions to `gpt-4o` and 265 to `gpt-5-mini`. With `gpt-4o` answering every S question, the same retrieval scored 84.2%. AgentOS exports the routing table and `selectReader` from `@framers/agentos/memory-router`. agentos-bench keeps its own copy in `src/core/readerRouter.ts`. The calibration table in Part 1 above uses the same 500 S questions as the headline score, with no hold-out set.

### What about Mem0's claimed numbers?

The vendor table and methodology disclosures above use the numbers Mem0 reports on its own pages. The reader model and config don't always match the LongMemEval paper. agentos-bench has no Mem0 adapter, so those figures come straight from Mem0. The only vendor rerun in agentos-bench is EmergenceMem Simple Fast.

### How often are these numbers refreshed?

The figures here are from the 2026-04-29 leaderboard snapshot. If you ship a memory library and want to add it to the comparison, open a PR with your adapter.

## Further reading

- The [Full benchmarks reference](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) has the canonical comparison tables, the methodology disclosure matrix, and the LOCOMO judge-FPR data.
- The [Memory Benchmark Transparency Audit](/blog/memory-benchmark-transparency-audit) covers the broader transparency framework behind every number above.
- [Cognitive Memory architecture (docs)](https://docs.agentos.sh/features/cognitive-memory) explains AgentOS's eight cognitive-memory mechanisms and decay model, with primary-source citations.
- The [agentos-bench v1 evaluation matrix](https://github.com/framerslab/agentos-bench/blob/master/results/eval-matrix-v1/comparison-table.md) has the per-cell comparison table.
- The [agentos-bench docs](https://github.com/framerslab/agentos-bench/tree/master/docs) cover the bootstrap and judge-adversarial methodology and include the April 2026 LongMemEval rollout writeup.

---

*Built by [Frame](https://frame.dev). AgentOS and agentos-bench are open source under Apache-2.0. [GitHub](https://github.com/framerslab/agentos) · [npm](https://www.npmjs.com/package/@framers/agentos) · [Discord](https://wilds.ai/discord)*

---

## References

[^1]: Wu, D., Wang, J., Hu, P., et al. (2024). *LongMemEval: Benchmarking chat assistants on long-term interactive memory.* ICLR 2025. <https://arxiv.org/abs/2410.10813>

[^2]: Mastra. (2025). *Observational Memory: Research and methodology.* Mastra research blog. <https://mastra.ai/research/observational-memory>

[^3]: Penfield Labs. (2026, April). *We audited LOCOMO: 6.4% of the answer key is wrong and the judge accepts up to 63% of intentionally wrong answers.* dev.to. <https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg>

[^4]: Wu, D., et al. *LongMemEval: Open dataset, evaluation harness, and rubric.* GitHub. <https://github.com/xiaowu0162/LongMemEval>

[^5]: framerslab. *agentos-bench: Open benchmark harness for AgentOS memory and retrieval.* GitHub (Apache-2.0). <https://github.com/framerslab/agentos-bench>

[^6]: Supermemory. *memorybench: Multi-judge benchmarking harness for LoCoMo, LongMemEval, and ConvoMem.* GitHub. <https://github.com/supermemoryai/memorybench>

[^7]: Mem0. *memory-benchmarks: LOCOMO and LongMemEval against Mem0 Cloud and OSS.* GitHub. <https://github.com/mem0ai/memory-benchmarks>

[^8]: EmergenceMem. *SOTA on LongMemEval with RAG.* emergence.ai blog. <https://www.emergence.ai/blog/sota-on-longmemeval-with-rag>

[^9]: Mem0. *Mem0 v3 / Mem0 OS research.* mem0.ai. <https://mem0.ai/research>

[^10]: vectorize-io. *Hindsight: Memory architecture for AI agents.* GitHub. <https://github.com/vectorize-io/hindsight>

[^11]: Zep AI. *State-of-the-art agent memory.* getzep.com blog. <https://blog.getzep.com/state-of-the-art-agent-memory/>

[^12]: Zep, *A Temporal Knowledge Graph Architecture for Agent Memory*. [Table 2](https://arxiv.org/pdf/2501.13956#page=7).

### Vendor research pages cited in the comparison table

- [Mem0 v3 / Mem0 OS research](https://mem0.ai/research)
- [Mastra Observational Memory](https://mastra.ai/research/observational-memory)
- [Hindsight (vectorize.io)](https://github.com/vectorize-io/hindsight)
- [Zep / Graphiti](https://blog.getzep.com/state-of-the-art-agent-memory/) · [Reader comparison in Table 2](https://arxiv.org/pdf/2501.13956#page=7)
- [EmergenceMem](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag)
- [Supermemory](https://supermemory.ai/research/)
- [MemMachine](https://github.com/memmachine) · [Memoria](https://github.com/memoriaai) · [agentmemory](https://github.com/JordanMcCann/agentmemory) · [Backboard](https://github.com/Backboard-io/Backboard-longmemEval-results) · [ByteRover](https://www.byterover.dev) · [Letta](https://www.letta.com/) · [Cognee](https://github.com/topoteretes/cognee) · [AgentBrain](https://github.com/AgentBrainHQ)
