---
title: "How to read LongMemEval and LoCoMo scores"
date: "2026-04-24"
updated: "2026-12-20"
excerpt: "A LoCoMo audit flagged errors in 99 of 1,540 answers. What would it take to check a single answer behind our own AgentOS memory benchmark scores?"
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/memory-benchmark-transparency-audit.png"
keywords: "LoCoMo, LongMemEval, AI memory benchmark, LLM judge, answer key, AgentOS"
---

Look up a wrong answer in our April AgentOS memory results. The repository gives you a filename. Open it and you’ll find a Git LFS pointer. To check the answer, you need the file it points to.

Take our [85.6% on LongMemEval-S](/blog/agentos-memory-sota-longmemeval). We chose the routing rule on the same 500 questions we scored. The $0.009 per correct answer covers reader and judge tokens. And the [70.2% run on LongMemEval-M](/blog/agentos-memory-sota-longmemeval) reuses those questions with longer histories. You can learn all that from the write-up and still have no idea whether a particular answer deserved credit.

In April 2026, [Penfield Labs](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg) audited the answer key for [LOCOMO](https://aclanthology.org/2024.acl-long.747.pdf), a widely cited long-term memory benchmark. They found errors in 99 of the 1,540 entries they checked, or 6.4%. In a separate test, they gave the benchmark's judge deliberately wrong answers that were close to the right topic. The judge accepted **62.81%** of those answers.

Those tests answer different questions. One checks the answer key. The other tells you how a particular judge handled a particular set of distractors. Subtracting 6.4 points from a published score wouldn’t correct either problem.

Mem0's 91.6% and Hydra DB's 90.79% are reported LOCOMO results. Zep's self-reported 71.2% and the 86% from Emergence AI discussed below are LongMemEval results.

A LongMemEval-S question comes with about 115K tokens of conversation history, which can fit in a single prompt. Mastra scored 60.20% by giving `gpt-4o` the full history and 84.23% with Observational Memory using the same answer model. That roughly 24-point gain comes from a comparison where the baseline could already read the whole history. It shows how the two setups performed under that condition.

This post is an audit. It cites primary sources. It includes our own company's numbers and calls out where our methodology is open to the same critique.

<div id="the-benchmarks-everyone-cites-are-broken" class="scroll-mt-24"></div>

## What the answer key and the judge can tell you

[LongMemEval](https://arxiv.org/abs/2410.10813) and [LoCoMo](https://aclanthology.org/2024.acl-long.747.pdf) both ask questions about past conversations. Here’s where we’d start checking a result.

[Penfield Labs](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg) flagged errors in 99 of 1,540 LOCOMO entries, or 6.4%. They included facts absent from the conversations, incorrect temporal reasoning, and statements credited to the wrong speaker.

Penfield also gave `gpt-4o-mini` a wrong answer on the right topic for each of the 1,540 questions. The judge accepted 62.81% of those answers under the settings Penfield tested.

A roughly ±6-point margin for LOCOMO would need its own estimate of score variability. [Northcutt et al. (NeurIPS 2021, arXiv:2103.14749)](https://arxiv.org/abs/2103.14749) found that a 3.3% label-error rate could destabilize model rankings across major ML benchmarks. Penfield's 6.4% in the audited LOCOMO key is nearly double that rate. The effect on rankings depends on which errors affect each system's score.

A LongMemEval-S question comes with about 115K tokens of history. [GPT-4o has a 128K context window](https://developers.openai.com/api/docs/models/gpt-4o). If you have room for the instructions and the answer as well, you can test the same reader with the whole history.

Penfield points to Mastra's published LongMemEval-S runs. The full-context baseline scored 60.20% with `gpt-4o` as the reader, and Observational Memory scored 84.23%. The roughly 24-point gain tells you how well Observational Memory used a condensed version of the 115K-token history compared with giving the model the full history. The [LongMemEval-M variant](https://arxiv.org/abs/2410.10813) gives the system 1.5M tokens across 500 sessions, so it tests retrieval when the history exceeds the reader's context window.

These are the conditions under which every memory vendor in the space has been racing to post higher numbers. The newer [Locomo-Plus benchmark (arXiv:2602.10715)](https://arxiv.org/html/2602.10715v1) and the [Beyond a Million Tokens ICLR 2026 poster](https://iclr.cc/virtual/2026/poster/10006595) explicitly target these limitations.

<div id="two-documented-cases-of-benchmark-gaming-between-actual-memory-vendors" class="scroll-mt-24"></div>

## Why two teams can get different scores for the same library

### Case one: Mem0 publishes Zep at 65.99%, Zep publishes Zep at 75.14%

In May 2025, Mem0 published a research paper positioning their product as state-of-the-art on LOCOMO. The paper included a comparison table. Zep's score in that table was 65.99%.

Zep responded with a blog post titled ["Lies, Damn Lies, & Statistics"](https://blog.getzep.com/lies-damn-lies-statistics-is-mem0-really-sota-in-agent-memory/). They reran the same LOCOMO evaluation with a correctly-configured Zep implementation. Zep scored **75.14% ±0.17**, beating Mem0's best configuration by about 10% relative.

Mem0 used a sequential search and reported 0.778 seconds. Zep used concurrent search and reported 0.632 seconds at the 95th percentile. We couldn’t establish whether the first number was a 95th percentile too, so we’d leave the speed comparison open.

When you read a comparison table, check whose implementation each row uses and how it was configured. A vendor name on its own gives you very little to reproduce.

<div id="case-two-zeps-own-self-reported-number-does-not-reproduce" class="scroll-mt-24"></div>

### Two LongMemEval runs with Zep

[Zep reported 71.2%](https://blog.getzep.com/state-of-the-art-agent-memory/) on LongMemEval with GPT-4o. We originally described 63.8% as an independent reproduction. We had that wrong. [Table 2 in Zep’s paper](https://arxiv.org/pdf/2501.13956#page=7) lists both scores. The 63.8% run used GPT-4o mini.

A [separate issue about LoCoMo](https://github.com/getzep/zep-papers/issues/5) disputes how Zep evaluated that benchmark. It doesn’t address the two LongMemEval runs.

You can inspect the code in [Graphiti](https://github.com/getzep/graphiti) and the experiment in [the Zep paper](https://arxiv.org/html/2501.13956v1).

### Other patterns in the published record

[EmergenceMem's "Simple Fast"](https://github.com/EmergenceAI/emergence_simple_fast) hardcodes `top_k=42` for retrieval, complete with a comment referencing Douglas Adams. [Calvin Ku reproduced their work with GPT-4o-mini](https://medium.com/asymptotic-spaghetti-integration/emergence-ai-broke-the-agent-memory-benchmark-i-tried-to-break-their-code-23b9751ded97) and found the fixed-k approach works on LongMemEval but falls apart on LOCOMO and MSC. Emergence is upfront about the benchmark's limits. Their blog post says RAG-like methods come close to maxing out LongMemEval, a sign the benchmark "still isn't capturing important aspects of memory."

[Mastra's research page](https://mastra.ai/research/observational-memory) publishes 84.23% at `gpt-4o` on LongMemEval. The primary source discloses, explicitly and in the results block, that the ingest-time Observer and Reflector are `gemini-2.5-flash`. Only the Actor (the model generating the final answer) is `gpt-4o`. This is disclosed. It is easy to miss when the headline number gets re-cited on LinkedIn or in competitor comparison tables. When AgentOS evaluates against a pure-OpenAI stack with `gpt-5-mini` as observer and `gpt-4o` as reader, we are not comparing like to like against Mastra's number.

[Mem0's memory evaluation page](https://docs.mem0.ai/core-concepts/memory-evaluation) reports 94.4 on LongMemEval for its managed platform at a top_200 retrieval budget, reader not named. The page gives a per-category breakdown and a ±1 point interval it puts down to judge inconsistency; it names neither the reader model nor the judge model behind the 94.4. A separate third-party report, [mem0/#3944](https://github.com/mem0ai/mem0/issues/3944), said Mem0's LOCOMO accuracy did not reproduce on its platform; Penfield Labs cited it among documented reproduction failures, and Mem0 closed it as completed on 27 March 2026. The issue concerns LoCoMo. The 94.4 figure comes from a separate LongMemEval result.

We left the MemPalace result out of the comparison. [HackerNoon’s account](https://hackernoon.com/resident-evil-star-milla-jovovich-shipped-an-ai-memory-system-devs-shredded-its-benchmarks) describes problems with the evaluator.

## What competitors actually publish on 12 transparency axes

Across Mem0, Mastra, Supermemory, Zep, EmergenceMem, and Letta, no single vendor ships every transparency axis that makes a memory benchmark meaningful. The matrix below is built from each vendor's primary research page and open-source bench repo as of April 2026.

| Transparency axis | Mem0 | Mastra | Supermemory | Zep | Emergence | Letta | AgentOS |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Aggregate accuracy | yes | yes | yes | yes | yes | partial | yes |
| 95% bootstrap CI on headline | no | no | no | partial (±0.17 SD only) | no | no | yes |
| Per-category 95% CI | no | no | no | no | no | no | yes |
| Reader model disclosed on research page | no | yes | partial | yes | yes | no | yes |
| Observer / ingest model disclosed | no | yes | no | yes | yes | no | yes |
| USD cost per correct | no | no | no | no | no | no | yes |
| Latency avg / p50 / p95 | no | no | no | partial (p95 search) | median only | no | yes |
| Per-category breakdown | no | yes | yes | yes | yes | partial | yes |
| Open-source benchmark runner | yes | partial (workshop) | yes | partial | yes | no | yes |
| Per-case run JSONs at seed | no | no | no | no | no | no | LFS pointers only |
| Judge-adversarial probe | no | no | no | no | no | no | yes |
| Cross-vendor cross-vendor table | no | no | partial | partial | yes | no | yes |

**Two open benchmark suites.** [Supermemory's memorybench](https://github.com/supermemoryai/memorybench) is a TypeScript framework that supports Supermemory, Mem0, and Zep as providers, LoCoMo, LongMemEval, and ConvoMem as benchmarks, and GPT-4o, Claude, and Gemini as judges. It has a web UI, a checkpointed pipeline (ingest → index → search → answer → evaluate → report), and a MemScore triple (accuracy / latency / tokens). agentos-bench covers fewer vendors and adds bootstrap CIs, judge-adversarial probes, kill-ladder methodology, and a per-case run JSON written for every run.

Two vendors ship benchmark suites. The other vendors with benchmark tooling ship runners for their own systems or material from workshops. Mem0's [memory-benchmarks](https://github.com/mem0ai/memory-benchmarks) runs only Mem0 Cloud and OSS. Mastra's [workshop-longmemeval](https://github.com/mastra-ai/workshop-longmemeval) contains examples from a July 2025 workshop. Five vendors ship only their memory system.

Supermemory goes wide. AgentOS goes deep. Neither is strictly better, and no single vendor covers the full transparency surface.

## Applying the audit to our own publications

We publish bootstrap 95% confidence intervals from 10,000 resamples, judge false-positive probes for each benchmark, and a single CLI command to rerun each headline result. agentos-bench writes a JSON file with per-case outputs for every run. For the runs behind our published scores, GitHub has the Git LFS pointers and the underlying objects are missing. Checking a case means rerunning it. Use `--seed 42` to repeat the bootstrap resampling. Without the flag, the runner draws from `Math.random`.

Our LongMemEval-S run scored **85.6%** at $0.0090 per correct answer, counting LLM reader and judge tokens, with a median latency of 3.6 s. A `gpt-5-mini` classifier predicts each question's category. `gpt-4o` answers questions predicted as temporal-reasoning or single-session-user, and `gpt-5-mini` answers the other four predicted categories.

We calibrated the reader router on all 500 questions we scored, with no hold-out set. The hold-out check below tested the earlier Tier 3 policy-router tables. The same reader router scored **70.2%** on the 1.5M-token LongMemEval-M variant, which asks the same 500 questions over longer histories. Both scores use the questions we calibrated the reader router on. The architecture, ablations, and per-category results are in the [dedicated benchmark post](/blog/agentos-memory-sota-longmemeval).

## Validation experiments

The holdout test below covered an earlier set of routing rules. We didn’t hold out questions for the 85.6% run. We also tested the judge with a fixed seed of 42. It accepted one of 100 wrong answers on LongMemEval-S and none of 100 on LoCoMo. The probes differ from Penfield’s in how we generated the wrong answers.

### Hold-out calibration

For the earlier Tier 3 policy-router tables, we made a stratified 80/20 split of the LongMemEval-S Phase B data (N=500, seed=42). We derived the tables from 398 calibration cases and evaluated them on 97 held-out cases. We left out 5 cases because they had no category tag.

Under `minimize-cost`, the table derived from the calibration slice matched the published Tier 3 table in all six categories. Accuracy on the 97 held-out cases was 7 points lower than on the full 500. Our analysis estimated 2.8 points from sampling variance and 4 points from classifier noise on the smaller subset. The table match tells us the routing decisions were stable on this split.

### LOCOMO out-of-distribution

We ran the LongMemEval-tuned Tier 1 canonical pipeline on LOCOMO N=1986 at `gpt-4o` reader, no tuning changes. Aggregate: 49.9% [47.7, 52.1] at $0.0123/correct. About 16 points below Mem0's claimed LOCOMO range of 66-68%. Per-category:

| Category | N | Accuracy |
|---|---:|---:|
| adversarial | 446 | 83.4% |
| open-domain | 841 | 48.5% |
| multi-hop | 321 | 39.6% |
| temporal | 96 | 27.1% |
| single-hop | 282 | 20.6% |

The single-hop 20.6% is the diagnostic. Sample inspection on conv-26: the pipeline abstains on questions that have clear answers in the haystack. "Where did Caroline move from 4 years ago?" (answer: Sweden) returns "I don't know, the excerpts do not mention where Caroline moved from 4 years ago." Retrieval did not surface the evidence turns, and the system prompt is calibrated to abstain when evidence is thin.

The abstention prompt is tuned for LongMemEval-S, where abstention is the correct answer on adversarial questions. The 83.4% on LOCOMO adversarial confirms it is working as designed. It just over-fires on LOCOMO single-hop where every question has an answer in the conversation.

We shipped `--no-abstention` as a CLI flag anyone can opt into on any benchmark. We ran the tuned configuration on LOCOMO and published both rows.

<div id="locomo-retrieval-ablation-k20-is-pareto-best---no-abstention-is-category-specific" class="scroll-mt-24"></div>

### How retrieval depth and abstention affected LoCoMo

Four LOCOMO configurations at N=1986, gpt-4o reader, seed=42:

| LOCOMO config | Accuracy | 95% CI | $/correct | Avg latency | Δ vs OOD |
|---|---:|---|---:|---:|---:|
| **K=20 alone** | **51.5%** | [49.2, 53.7] | **$0.0099** | 1.45 s | +1.6 points |
| K=10 baseline (Stage F-1 OOD, no tuning) | 49.9% | [47.7, 52.1] | $0.0123 | 2.58 s | reference |
| K=20 + `--no-abstention` | 47.3% | [45.2, 49.5] | $0.0107 | 1.20 s | -2.6 points |
| `--no-abstention` alone at K=10 | 42.1% | [40.0, 44.3] | $0.0082 | 1.19 s | -7.8 points |

When the `--no-abstention` directive reaches the reader, **adversarial accuracy collapses**. The drop is 83.4% → 56.5% at K=10 (-26.9 points) and 83.4% → 54.3% at K=20 (-29.1 points). Adversarial cases make up 22.5% of LOCOMO by count, so those losses outweigh the gains elsewhere in the overall score. The figures below break down the results by category at K=20 + `--no-abstention`.

| Category | n | OOD baseline | K=20 + --no-abstention | Δ |
|---|---:|---:|---:|---:|
| temporal | 96 | 27.1% | 40.6% | +13.5 points |
| open-domain | 841 | 48.5% | 55.2% | +6.7 points |
| single-hop | 282 | 20.6% | 22.3% | +1.7 points |
| multi-hop | 321 | 39.6% | 41.1% | +1.5 points |
| adversarial | 446 | 83.4% | 54.3% | **-29.1 points** |

`--no-abstention` helps some categories at the expense of others. For workloads without adversarial questions that require refusal, the relevant gains are +13.5 points on temporal questions and +6.7 points on open-domain questions. In LOCOMO's mix, the -29 points on adversarial questions wipe out those gains.

K=20 alone had the highest accuracy in this table at 51.5%. K=20 with `--no-abstention` finished faster, averaging 1.20 seconds against 1.45. That second run changed two things from baseline.

<div id="stage-g-locomo-judge-fpr-probe-on-locomo-cases-0-fpr" class="scroll-mt-24"></div>

### Which wrong LoCoMo answers got through?

Penfield Labs measured a 62.81% false-positive rate on deliberately wrong answers close to the right topic, using `gpt-4o-mini` and the original LOCOMO rubric. We used `gpt-4o-2024-08-06` with `rubricVersion 2026-04-18.1`, the same setup that returned 1% on our LongMemEval-S probe. For the LOCOMO probe, we drew a stratified random sample of 100 LOCOMO cases (seed=42), had gpt-5-mini generate wrong answers close to the right topic, and scored them with the same judge and rubric we used on the benchmark.

**The judge accepted zero of 100 deliberately wrong answers in this sample.** A fresh set of distractors could still get through.

| Rubric category | N | FPR |
|---|---:|---:|
| multi-session | 77 | 0% |
| temporal-reasoning | 5 | 0% |
| abstention | 18 | 0% |

(By native LOCOMO category, that's 0% of 21 single-hop, 0% of 11 multi-hop, 0% of 45 open-domain, 0% of 5 temporal, and 0% of 18 adversarial cases.)

Cost: $0.04. Elapsed: 167 seconds. Standalone script at [`src/scripts/stage-g-locomo-judge-fpr-probe.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/scripts/stage-g-locomo-judge-fpr-probe.ts).

Our judge accepted zero of 100 synthetic distractors. Penfield’s accepted 62.81% of a different set. Neither test estimates how many points a judge added to a published score.

### Judge false-positive probe on our own number

Penfield's LOCOMO audit found the `gpt-4o-mini` judge has a 62.81% false-positive rate on topically-adjacent wrong answers. If our judge on LongMemEval-S has anywhere near that FPR, the 85.6% is inflated.

We ran the probe on LongMemEval-S: 100 randomly sampled cases (seed=42), synthesize a topically-adjacent wrong answer with `gpt-5-mini`, score it with the same `gpt-4o-2024-08-06` judge + `rubricVersion 2026-04-18.1` rubric we use for real answers.

**Result: 1% FPR [0%, 3%].** 1 false positive in 100 probes. The one FP was a temporal-reasoning distractor (4% FPR on that category, 0% on the other five).

| Case type | N | FPR |
|---|---:|---:|
| single-session-assistant | 11 | 0% |
| temporal-reasoning | 25 | 4% |
| single-session-user | 18 | 0% |
| multi-session | 25 | 0% |
| single-session-preference | 3 | 0% |
| knowledge-update | 18 | 0% |

Our 1% on LongMemEval-S and Penfield's 62.81% on LOCOMO came from different evaluations. LOCOMO often has short reference answers like "Sweden" or "beach, mountains, forest". LongMemEval-S usually gives a complete proposition, which may make a wrong answer on the right topic easier to spot. We also used a different judge model and a stricter rubric, `rubricVersion 2026-04-18.1`. We'd have to vary those factors individually to tell how much each contributed.

The judge accepted 1 of the probe's 100 synthetic, topically adjacent wrong answers. The acceptance rate for the readers' own wrong answers is outside the probe's scope, so the probe alone leaves open how much judge error is in the 85.6%. The 100-probe run cost $0.05 and took 174 seconds. The standalone script is at [`src/scripts/stage-g-judge-fpr-probe.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/scripts/stage-g-judge-fpr-probe.ts). Any vendor who wants to reproduce this on their own benchmark can fork it in ten minutes.

This is the probe every memory-library publication should run and none of the six vendors in the matrix above did.

## What a good memory benchmark publication would include

[Penfield Labs](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg) proposed six checks. Here’s how we’d use them when reading a paper.

1. How much of the history can you fit in the reader’s context window?
2. Which models generated the answers and graded them?
3. What happens when the judge gets a wrong date, name or amount in an otherwise plausible answer?
4. Did the system ingest the chats as people wrote them, including later corrections?
5. Can you recover the prompts, embeddings, number of runs and variation across them?
6. Can you trace a disputed answer in the key back to the conversation?

We’d add three more from working on `agentos-bench`.

7. **Report uncertainty.** We take 10,000 bootstrap samples with a fixed seed. To compare runs on the same questions, keep the paired answers so you can estimate uncertainty in the difference.
8. **Save the individual runs.** Include the `caseId`, routing decision, cost, model response, judge score and what each retrieval stage kept. A fresh model call can change the answer, even if you rerun the same case.
9. **Invalidate the cache when the config changes.** Invalidate it whenever a routing table or prompt template changes. If the fingerprint hashes only the preset name, a one-line edit to a routing entry can produce a $0 "re-run" that serves pre-edit data from the cache. Hash the sorted table serialization. Benchmark runners that ship publicly should prevent this bug outright.

These details let you inspect how somebody got a number. A fixed seed makes the bootstrap samples repeatable. To compare answers question by question you still need the original outputs.

## What to do with this

For developers evaluating memory libraries for their own stack, skip the advice to "pick the vendor with the highest number." Ignore the headline number, read the methodology, and run the benchmark yourself.

Three open-source bench frameworks exist to do that without writing your own harness:

- [**AgentOS agentos-bench**](https://github.com/framerslab/agentos-bench) covers LongMemEval-S, LOCOMO, BEAM, and seven cognitive-mechanism micro-benchmarks. Bootstrap CIs, judge-adversarial probes, per-stage retention metric, kill-ladder methodology, and a `--seed` flag that makes the bootstrap ranges repeatable. Depth over breadth.
- [**Supermemory memorybench**](https://github.com/supermemoryai/memorybench) covers LoCoMo, LongMemEval, and ConvoMem across Supermemory, Mem0, and Zep with any of GPT-4o, Claude, or Gemini as judge. Checkpointed pipeline, web UI, MemScore triple. Breadth over depth.
- [**Mem0 memory-benchmarks**](https://github.com/mem0ai/memory-benchmarks) covers LOCOMO and LongMemEval against Mem0 Cloud and OSS. Mem0-specific but fully open.

If you publish a score, use one of these harnesses and put the seed, configuration, and per-case run JSONs next to the result. A reader can then rerun a case and compare the answer and grade with the original.

We scored 85.6% on LongMemEval-S with hybrid BM25 and dense retrieval, Cohere rerank, and a `gpt-4o-2024-08-06` judge. We used `gpt-4o` to answer questions the classifier predicted as temporal-reasoning or single-session-user and `gpt-5-mini` for the other four predicted categories.

Our score was 0.4 points below Emergence.ai's published 86% for its closed-source SaaS. Its results table specifies `gpt-4o-2024-08-06` unless a row says otherwise. The company describes that system's retrieval at a high level and leaves the judge unspecified. Our score was 1.4 points above Mastra's 84.23% with `gpt-4o` as the reader. Mastra uses `gemini-2.5-flash` for its observer and reflector, keeps the resulting observations in context in place of per-turn retrieval, and grades with `gpt-4o` using LongMemEval's own evaluation prompts. Both gaps come from comparisons across different setups.

With `gpt-4o` answering every case, the same AgentOS retrieval scored 84.2%, about level with Mastra. Routing some answers to `gpt-5-mini` added 1.4 points on the same 500 questions we used to calibrate the router, with no hold-out set. In our probes with synthetic wrong answers close to the right topic, our judge accepted 1% on LongMemEval-S and 0% on LOCOMO.

Our own routing result is a good place to start. If you hand us 500 new questions, we don’t know how many of those seven extra correct answers we’ll keep.

For our own scores, you can check the bootstrap confidence intervals, judge false-positive probes, per-stage retention metrics, and latency distributions. We publish the configuration and CLI flags for cross-vendor runs, along with the hold-out results for the earlier Tier 3 routing tables. Our cost per correct answer covers LLM reader and judge tokens and excludes reranking and embedding fees.

## FAQ

### What's the same-answer-LLM rule?

For any cross-vendor benchmark claim ("System A scores X%, System B scores Y%"), name the answer LLM, retrieval config, and judge config used by both systems. If any of those differ, limit the claim to pricing and spell out the difference in the same paragraph.

### Why does the LOCOMO 6.4% answer-key error rate matter?

In April 2026, Penfield Labs flagged errors in 6.4% of the LOCOMO key it audited. The remaining 93.6% were outside the flagged set. In a separate test, the default judge accepted about 63% of the deliberately wrong answers Penfield generated on the right topic. To tell whether a gap of roughly 6 points matters, you'd need to see how reliably the judge graded the runs being compared and how the flagged entries affected them.

### What about MemPalace's 100% claim?

We couldn’t use it to compare memory systems. [HackerNoon’s account](https://hackernoon.com/resident-evil-star-milla-jovovich-shipped-an-ai-memory-system-devs-shredded-its-benchmarks) describes problems with the evaluator.

### Mastra claims 95%. What's the same-answer-LLM number?

Mastra's 95% uses a different answer LLM from the one in the LongMemEval paper's evaluation protocol. With `gpt-4o` answering, Mastra Observational Memory (their Apache-2.0 release) scored 84.23%. For AgentOS's 85.6%, the predicted category determines which reader answers each question. AgentOS uses `gpt-4o` for temporal-reasoning and single-session-user and `gpt-5-mini` for the other four. Under the same-answer-LLM rule above, that comparison uses two different reader setups. With `gpt-4o` answering every case, AgentOS scored 84.2%, level with Mastra's 84.23%, using the same hybrid BM25 and dense retrieval with Cohere rerank and the `gpt-4o-2024-08-06` judge. That matches the reader. Mastra keeps `gemini-2.5-flash` observations in context without per-turn retrieval and judges with `gpt-4o` on LongMemEval's own evaluation prompts. AgentOS uses a different rubric. Read Mastra's 95% as a result for that configuration.

### Is the AgentOS bench reproducible?

Yes. [agentos-bench](https://github.com/framerslab/agentos-bench) is Apache-2.0. Each headline result has a single CLI command, and `--seed` fixes the bootstrap resampling. Every run writes a JSON file with per-case results. For our published runs, the repository contains only the Git LFS pointers, and the objects they point to are missing from GitHub. That leaves the [leaderboard](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md)'s aggregate and per-category numbers for checking a rerun. Every headline includes bootstrap 95% CIs from 10k resamples. At n=100, the judge false-positive probe measures 1% [0%, 3%] on LongMemEval-S, 2% [0%, 5%] on LongMemEval-M and 0% on LOCOMO.

### Should I trust any memory library benchmark?

When you're weighing a 70% result against a 95% result, check whether you can find the seed, the retrieval and judge settings, and the original per-case outputs. Apply the same check to our scores. You can rerun a case and compare the aggregate and per-category scores across runs. To compare an individual answer with ours, you'd need the missing run JSON.

## References

1. Hubbard, D. W. (2014). *How to Measure Anything: Finding the Value of Intangibles in Business* (3rd ed.). Wiley.
2. Wu, D., et al. (2025). LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory. *ICLR 2025*. [arXiv:2410.10813](https://arxiv.org/abs/2410.10813).
3. Maharana, A., et al. (2024). Evaluating Very Long-Term Conversational Memory of LLM Agents (LOCOMO). *ACL 2024*. [aclanthology.org/2024.acl-long.747](https://aclanthology.org/2024.acl-long.747.pdf).
4. Penfield Labs (April 2026). We audited LOCOMO. 6.4% of the answer key is wrong, and the judge accepts up to 63% of intentionally wrong answers. [dev.to/penfieldlabs](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg).
5. Northcutt, C. G., Athalye, A., & Mueller, J. (2021). Pervasive Label Errors in Test Sets Destabilize Machine Learning Benchmarks. *NeurIPS 2021*. [arXiv:2103.14749](https://arxiv.org/abs/2103.14749).
6. Sumers, T. R., et al. (2023). Cognitive Architectures for Language Agents (CoALA). [arXiv:2309.02427](https://arxiv.org/abs/2309.02427).
7. Zep. [LongMemEval results by answer model, Table 2](https://arxiv.org/pdf/2501.13956#page=7).
8. Zep / Graphiti (2025). Temporally-aware knowledge graph memory for AI agents. [arXiv:2501.13956](https://arxiv.org/html/2501.13956v1).
9. Locomo-Plus benchmark. [arXiv:2602.10715](https://arxiv.org/html/2602.10715v1).
10. Beyond a Million Tokens (poster). *ICLR 2026*. [iclr.cc/virtual/2026/poster/10006595](https://iclr.cc/virtual/2026/poster/10006595).
11. Zep blog (2025). Lies, Damn Lies, & Statistics: Is Mem0 Really SOTA in Agent Memory? [blog.getzep.com](https://blog.getzep.com/lies-damn-lies-statistics-is-mem0-really-sota-in-agent-memory/).
12. Zep blog (2025). State of the Art Agent Memory. [blog.getzep.com](https://blog.getzep.com/state-of-the-art-agent-memory/).
13. Mem0 memory evaluation page. [docs.mem0.ai/core-concepts/memory-evaluation](https://docs.mem0.ai/core-concepts/memory-evaluation), read 9 November 2026.
14. Mem0 issue #3944: Third-party LOCOMO reproduction failure, closed as completed 27 March 2026. [github.com/mem0ai/mem0/issues/3944](https://github.com/mem0ai/mem0/issues/3944).
15. Mastra (2025). Observational Memory research page. [mastra.ai/research/observational-memory](https://mastra.ai/research/observational-memory).
16. EmergenceMem Simple Fast (open-source repo). [github.com/EmergenceAI/emergence_simple_fast](https://github.com/EmergenceAI/emergence_simple_fast).
17. Emergence AI blog. SOTA on LongMemEval with RAG. [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag).
18. Calvin Ku (2025). Emergence AI broke the agent memory benchmark: I tried to break their code. [Medium](https://medium.com/asymptotic-spaghetti-integration/emergence-ai-broke-the-agent-memory-benchmark-i-tried-to-break-their-code-23b9751ded97).
19. Supermemory memorybench (open-source repo). [github.com/supermemoryai/memorybench](https://github.com/supermemoryai/memorybench).
20. Mem0 memory-benchmarks (open-source repo). [github.com/mem0ai/memory-benchmarks](https://github.com/mem0ai/memory-benchmarks).
21. Mastra workshop-longmemeval. [github.com/mastra-ai/workshop-longmemeval](https://github.com/mastra-ai/workshop-longmemeval).
22. zep-papers issue #5: Revisiting Zep's 84% LoCoMo Claim. [github.com/getzep/zep-papers/issues/5](https://github.com/getzep/zep-papers/issues/5).
23. HackerNoon (2026). Resident Evil star Milla Jovovich shipped an AI memory system; devs shredded its benchmarks. [hackernoon.com](https://hackernoon.com/resident-evil-star-milla-jovovich-shipped-an-ai-memory-system-devs-shredded-its-benchmarks).
24. MemPalace issue #29. [github.com/milla-jovovich/mempalace/issues/29](https://github.com/milla-jovovich/mempalace/issues/29).
25. Zheng, L., et al. (2023). Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena. [arXiv:2306.05685](https://arxiv.org/abs/2306.05685).

---

*First published April 24, 2026. Updated December 20, 2026. See the [benchmark harness](https://github.com/framerslab/agentos-bench) and [recorded results](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md).*
