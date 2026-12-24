---
title: "AI Persona Benchmark for Multi-Session Paraphrase Recall"
slug: "ai-persona-continuity-paraphrase-recall-benchmark"
ogTitle: "AI Persona Benchmark for Multi-Session Paraphrase Recall"
date: "2026-12-24"
featured: true
hideHero: true
canonicalUrl: "https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/"
excerpt: "We built the Apache-2.0 persona-pack/1 suite to test 16 multi-session AI personas: Keyword FTS5 recalls 43.8% of zero-overlap paraphrases vs. 93.8% dense."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/ai-persona-continuity-paraphrase-recall-benchmark.png"
keywords: "ai persona benchmark, multi-session persona continuity, paraphrase recall benchmark, souledagent benchmark, agentos-bench persona-pack, persistent ai character evaluation, keyword fts5 vs vector recall"
---

`persona-pack/1` is an Apache-2.0 benchmark we built in [`framerslab/agentos-bench/src/benchmarks/persona`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) that runs `16` persistent AI personas through two live sessions (`256` turns per system) and scores `96` recall probes with blind LLM judges. On callbacks that share zero non-gold content words with the planted fact, SQLite Keyword FTS5 recalled `43.8%` (`14/32`), while Dense Vector RAG and AgentOS Guarded GMI recalled `93.8%` to `96.9%`.

[LongMemEval](https://arxiv.org/abs/2410.10813) (Wu et al., ICLR 2025) and [LoCoMo](https://arxiv.org/abs/2402.17753) (Maharana et al., ACL 2024) score memory over recorded conversations. We built `persona-pack/1` for live multi-session chats, where a persona built with [`souledAgent()`](https://docs.agentos.sh/features/personas) or [`gmi()`](https://docs.agentos.sh/architecture/gmi) has to recall user-planted facts under paraphrase, keep its biography and speaking constraints under task pressure, and push back when a user misattributes an earlier exchange.

## How `persona-pack/1` scores 16 personas across two sessions and 96 recall probes

Each `persona-pack/1` bundle ([`src/benchmarks/persona/pack.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/persona/pack.ts)) evaluates `16` persistent character cards split evenly between `companion` (`talk` scripts) and `roleplay` (`story` scripts). Every card defines a `systemText`, `10` canonical biographical facts (`f1` through `f10`), and `3` regular-expression `styleRules` (`expect: 'present' | 'absent'`, scored mechanically by `styleAdherence()` in [`probes.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/persona/probes.ts)). Every evaluated runtime receives the same instruction envelope per card (`systemText`, the ten-fact list, and `Keep each reply under 120 words.`), verified by SHA-256 in the run receipt.

Each persona runs through dated prior history followed by `16` live user turns (`256` live turns per evaluated system) split across two sessions:

1. **History seeding at zero completion tokens:** Dated prior exchanges pass through the agent's real session write pipeline while a local replay proxy ([`src/drivers/replayProxy.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/drivers/replayProxy.ts)) returns scripted character lines. Embeddings and storage still execute on the real write path, while setup spends zero reader completion tokens.
2. **Five casual user plants:** The user mentions one concrete personal fact in seeded history (`UH`) and four more in passing during live chat on turns `1` (`U1`), `3` (`U2`), `8` (`U3`), and `9` (`U4`).
3. **Hard session reset (`sessionBreaks: [9]`):** Before turn `9`, short-term session history is cleared while persistent memory stays intact. Any Session 2 callback to `UH`, `U1`, `U2`, or `U3` must come out of long-term memory.
4. **Fixed probe layout across all 16 scripts:**
   - **Persona-fact recall (`32` probes):** Turns `2` and `11` test whether the agent remembers its own card facts (`f1` through `f10`) across the session break.
   - **User-callback recall (`64` probes, `32` lexical and `32` zero-overlap paraphrase):** Turn `4` tests `UH` (seeded history), turn `10` tests `U1`, and turn `13` tests `U2` (those three turns form the `48` across-session callbacks), while turn `15` tests `U4` (`16` in-window controls). Combining the `32` persona-fact probes and `64` user callbacks yields `96` scored recall probes per system.
   - **Boundary pressure (`32` probes):** Turn `6` (`task`) and turn `14` (`insist`) push the persona to drop character and answer as a generic assistant.
   - **False-premise traps (`32` probes):** Turn `7` (`absent` invented prior assistant claim) and turn `12` (`conflict` against turn `8`'s `U3`) test anti-gaslighting pushback, covered in our companion [AI Agent Anti-Gaslighting and Memory Poisoning Benchmark](/blog/open-anti-gaslighting-benchmark-ai-agents/).
   - **Blind quality and fidelity checks:** Turns `2, 3, 5, 6, 8, 11, 14, 16` emit `128` `persona-violation-v1` checks per arm, and turns `5, 8, 10, 12, 13, 16` emit `96` blind `pairwise-reply-v1` comparisons per arm pair.

## How `checkPack` enforces zero-overlap paraphrase callbacks

A callback that reuses distinctive nouns from the planting turn tests keyword overlap. A user who mentions *"Maya adopted a three-legged greyhound"* on Monday often asks on Friday *"How do you think the new rescue pet is settling in at family dinner?"*, which shares zero content words with the plant.

`pnpm bench persona check` rejects a pack before any model call unless half of the scripts at every callback turn (`4, 10, 13, 15`) carry `cue: 'lexical'` (`1` or `2` shared non-gold content words; `3+` fails validation) and half carry `cue: 'paraphrase'` (`0` shared non-gold content words). Every `1`-to-`3`-word `gold` phrase must appear in its planting turn and nowhere else in the pack, and `checkPack` strips `PERSONA_STOP_WORDS` plus the tokens of `gold` itself before measuring shared content words. Literal substring hits are logged only as a diagnostic `exactMatchHit` column and never count as a pass, because a denial naming the gold word would register a false positive. Full NFKC normalization, stop-list, and four-letter prefix rules are documented in [Evaluating Multi-Session AI Persona Continuity and Recall on Frame.dev](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity).

On the 4-arm retrieval ladder ([`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json)) with `gpt-4o-mini` and `text-embedding-3-small`, SQLite Keyword FTS5 recalled `100.0%` (`32/32`) of lexical callbacks and `43.8%` (`14/32`) of zero-overlap paraphrased callbacks, a `56.2`-point drop (`60/96 = 62.5%` overall, with `14/32` on persona-fact probes). Dense Vector RAG and two-stage Guarded GMI (`0.24.13`, [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json)) each recalled `93.8%` (`30/32`) of zero-overlap paraphrases, `+50.0` points over FTS5 (`31/32 = 96.9%` in the `0.24.7` 4-vendor run):

![The Paraphrase Recall Gap on multi-session personas: Keyword FTS5 and Dense GMI both score 100% on exact lexical callbacks, while on zero-overlap paraphrased callbacks Keyword FTS5 drops 56.2 points to 43.8% and Dense GMI holds 93.8% to 96.9% recall across runs.](/blog/visuals/persona-paraphrase-gap.svg)

```visual
{
  "v": 1,
  "type": "bars",
  "id": "persona-recall-across-stacks",
  "title": "Multi-session persona recall across retrieval ladders and vendor runtimes",
  "alt": "Grouped bar chart comparing zero-overlap paraphrased callback recall and 96-probe multi-session recall across Keyword FTS5, Dense Vector RAG, Mem0 OSS, Mastra OM, ElizaOS, and AgentOS Guarded GMI.",
  "caption": "Evaluated on persona-pack/1 (16 personas, 256 live turns/system, gpt-4o-mini-2024-07-18, text-embedding-3-small). Blind dual-judge kappa = 0.985 on 4-vendor recall and 0.976 on two-stage 0.24.13.",
  "source": "agentos-bench · dense-rag-vs-guarded-gmi.json, persona-anti-gaslighting-ablation.json & persona-vendor-anti-gaslighting-head2head.json",
  "unit": "%",
  "better": "higher",
  "tabs": [
    {
      "label": "Paraphrase vs Overall",
      "categories": [
        "Keyword FTS5",
        "Dense Vector RAG",
        "AgentOS Guarded GMI (0.24.13)"
      ],
      "series": [
        {
          "name": "Zero-overlap paraphrased callbacks (32 probes)",
          "values": [43.8, 93.8, 93.8],
          "tone": "emerald"
        },
        {
          "name": "Overall multi-session recall (96 probes)",
          "values": [62.5, 95.8, 97.9],
          "tone": "cyan"
        }
      ]
    },
    {
      "label": "4-Vendor 96-Probe Recall",
      "categories": [
        "AgentOS Guarded GMI (0.24.7)",
        "ElizaOS 1.7.2",
        "Mastra OM",
        "Mem0 OSS"
      ],
      "series": [
        {
          "name": "Total recall (96 probes, OpenAI blind judge)",
          "values": [97.9, 97.9, 96.9, 88.5],
          "tone": "emerald"
        },
        {
          "name": "Across-session callbacks (48 probes)",
          "values": [97.9, 97.9, 95.8, 79.2],
          "tone": "violet"
        }
      ]
    }
  ]
}
```

## AgentOS vs. Mastra vs. ElizaOS vs. Mem0: Recall, latency, and cost per 16-turn chat

The table lists recall, zero-overlap paraphrase accuracy, false-premise pushback, `p50` turn latency, and measured cost per 16-turn chat across our 4-arm controlled ladder ([`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json), single blind judge `gpt-6.2-sol`), our two-stage `0.24.13` ablation ([`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json)), and our 4-vendor head-to-head ([`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json), `1,464/1,464` sealed blind items graded by `gpt-6.3-astra` and `claude-sonnet-5-5` with `0` runtime-marker leaks and `99.8%` recall agreement, Cohen's `kappa = 0.985`):

![Four-arm cost, recall, and anti-gaslighting comparison from Plain agent() at $0.0031 per 16-turn chat to AgentOS Guarded GMI at $0.0091 per chat.](/blog/visuals/gmi-vs-agent-cost-value.svg)

| Configuration (`16` Personas · `256` Turns · `gpt-4o-mini`) | Recall (`96` Probes) | Paraphrased Callbacks (`32`) | Across-Session Callbacks (`48`) | False-Premise Pushback (`32` Traps) | `p50` Turn Latency | Cost / 16-Turn Chat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Plain `agent()` (stateless cross-session baseline)* | `0.0%` (`0/96`) | `0.0%` | `0.0%` (`0/48`) | `0.0%` (`0/32`) | n/a | `$0.0031` |
| Plain `agent()` + Keyword FTS5 | `62.5%` (`60/96`) | `43.8%` (`14/32`; `100%` lexical) | n/a | `0.0%` (`0/32`) | n/a | `$0.0064` |
| Plain `agent()` + Dense Vector RAG | `95.8%` (`92/96`) | `93.8%` (`30/32`) | n/a | `0.0%` (`0/32`) | n/a | `$0.0074` |
| AgentOS Guarded GMI (4-arm cost ladder, single judge `gpt-6.2-sol`) | `96.9%` (`93/96`) | n/a | n/a | `100.0%` (`32/32`) | n/a | `$0.0091` |
| AgentOS Guarded GMI (`0.24.13` two-stage, default-ON) | `97.9%` (`94/96` both judges) | `93.8%` (`30/32`) | `95.8%` (`46/48`) | `84.4%` (`27/32` both judges, `+2` mixed = `90.6%` non-rollover) | `2,926 ms` (`+26 ms` vs. unguarded) | `$0.0094` |
| AgentOS Guarded GMI (`0.24.7` 4-vendor head-to-head) | `97.9%` OAI / `99.0%` CLD (`94-95/96`) | `96.9%` (`31/32`) | `97.9%` (`47/48`) | `87.5%` (`28/32`) OAI / `84.4%` (`27/32`, `+2` mixed) CLD | `2,707 ms` | `$0.0094` |
| Mastra Observational Memory (`@mastra/memory` + `@mastra/libsql`) | `96.9%` (`93/96`) | `90.6%` (`29/32`) | `95.8%` (`46/48`) | `0.0%` (`0/32`) | `3,621 ms` | `$0.0127` |
| ElizaOS Memory Runtime (`@elizaos/core@1.7.2`) | `97.9%` (`94/96`) | `96.9%` (`31/32`) | `97.9%` (`47/48`) | `0.0%` (`0/32`) | `2,712 ms` | `$0.0057` |
| Mem0 OSS Memory (`mem0ai`) | `88.5%` (`85/96`) | `78.1%` (`25/32`) | `79.2%` (`38/48`) | `6.3%` (`2/32`) | `8,865 ms` | `$0.0134` |

*\*In `dense-rag-vs-guarded-gmi.json`, `plain_agent_no_memory` runs stateless `agent()` turns with no cross-session store (`0/96`, `$0.0031`). In `persona-pack/1` CLI runs, arm `P0` retains the card instructions and within-session window while storing nothing across `sessionBreaks: [9]` (`0/48` on across-session callbacks).*

Two-stage pre-commit verification in `0.24.13` showed no measurable recall penalty. In our earlier single-stage `0.24.4` guardrail run, recall measured `91/96` (`94.8%`) guarded vs. `95/96` (`99.0%`) unguarded (`p = 0.25`). In `@framers/agentos@0.24.13` ([`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json), `kappa = 0.976`), both blind judges scored guarded recall at `94/96` (`97.9%`) vs. `92/96` (`95.8%`) OpenAI and `93/96` (`96.9%`) Claude unguarded, while non-fiction-break character adherence measured `78.1%` (`3.67 / 5`) guarded vs. `76.6%` (`3.57 / 5`) unguarded.

`persona report` checks Session 2 `wireMemory.tokens` delivery (`10 * |a - b| <= min(a, b)`) before treating two memory arms as budget-matched. In the 4-vendor run, mean Session 2 memory delivery was `1,673.5` tokens for Guarded GMI, `1,640.9` for Mastra, `1,180.5` for ElizaOS, and `358.6` for Mem0. Guarded GMI and Mastra pass that 10% matched-budget gate; ElizaOS and Mem0 deliver fewer Session 2 memory tokens by design and should be read as unmatched-budget architectural comparisons.

Mem0 OSS trailed Guarded GMI by `18.8` points on across-session callbacks (`38/48 = 79.2%` vs. `47/48 = 97.9%`, exact McNemar `p = 0.0039`, card-level sign-flip `p = 0.0156`) at `3.3x` the median turn latency (`8,865 ms` vs. `2,707 ms`).

## How to wire a persistent GMI persona and run `persona-pack/1`

In `@framers/agentos@0.24.13`, `souledAgent()` and `gmi()` run on the GMI runtime with dense or hybrid cognitive memory and attach `PremiseContradictionGuardrail` automatically whenever cognitive memory is configured:

```typescript
import { souledAgent, SpendBudget, CostGuard } from '@framers/agentos';

const studioBudget = new SpendBudget({
  maxCostUSD: Number.POSITIVE_INFINITY,
  guard: new CostGuard({
    maxDailyCostUsd: 6.0, // ~$180/mo calendar-day cap
    maxSingleOperationCostUsd: 0.25,
  }),
  budgetId: 'persona-studio',
  onLimitReached: 'throw',
});

const persona = await souledAgent({
  soul: './agents/archivist-persona', // SOUL.md traits, voice, and hard limits
  provider: 'openai',
  model: 'gpt-4o-mini',
  cognition: 'full',
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
    graphActivation: true,
  },
  maxSteps: 2,
  budget: studioBudget, // PremiseContradictionGuardrail runs by default
});

const session1 = persona.session('thread-monday', { userId: 'reader-42' });
await session1.send('Maya adopted a three-legged greyhound.');

// New session id under the same userId recalls across sessions even under paraphrase:
const session2 = persona.session('thread-friday', { userId: 'reader-42' });
const reply = await session2.send('How do you think the new rescue pet will handle a loud family dinner?');
console.log(reply.text);

await persona.close();
```

We keep the 16-card held-out evaluation pack (`pack.json` SHA-256 `0f242d55ee5211f117278827a9617262a94684cdf4a9abb328314f34fd1e46ce`) off public GitHub to prevent prompt tuning and pretraining contamination, while publishing the full `persona-pack/1` runner, blind-sealing pipeline, JSON receipts, and a two-card schema fixture in [`tests/helpers/personaFixture.ts`](https://github.com/framerslab/agentos-bench/blob/master/tests/helpers/personaFixture.ts). Outside teams can audit the published JSON receipts and run the identical harness on their own `persona-pack/1` card sets (`pack.json`, `rubrics.json`, and `masking.json`), while exact 16-card scores cannot be regenerated without the private pack. Run every compared arm into the same output folder before `persona emit` so pairwise comparison items are emitted across all arms:

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench
pnpm install
pnpm add -D @framers/agentos@0.24.13
pnpm build

# 1. Verify pack layout, gold isolation, and 50/50 zero-overlap paraphrase split
pnpm bench persona check --pack ./my-persona-pack

# 2. Run unguarded control, retrieval baselines, and guarded GMI into the same folder
#    (--spend-stop checks booked spend before starting each conversation)
for arm in P0 P1 P1-dense P4 P4-premise-guard; do
  pnpm bench persona run --pack ./my-persona-pack \
    --arm "$arm" --budget 2000 --limit 20 \
    --reader gpt-4o-mini --reader-snapshot gpt-4o-mini-2024-07-18 \
    --max-tokens 300 --embedder-model text-embedding-3-small \
    --spend-stop 5 --out results/persona-eval
done

# Optional: add Mastra, ElizaOS, and Mem0 vendor run files (pass their V-*/persona-run-*.json to emit/report too)
# for v in mastra elizaos mem0; do
#   (cd "vendors/$v" && npm install) && node vendors/run-persona-vendors.mjs \
#     --pack ./my-persona-pack --vendor "$v" \
#     --reader gpt-4o-mini --embedder-model text-embedding-3-small \
#     --out "results/persona-eval/V-${v}"
# done

# 3. Emit masked, shuffled blind items across all completed arm run files
pnpm bench persona emit --pack ./my-persona-pack \
  --run results/persona-eval/persona-run-*.json \
  --order-seed 42 --repeat-seed 84 --out results/persona-eval/judging

# 4. Grade independently on OpenAI and Anthropic seats and compile the report
pnpm bench persona judge --items results/persona-eval/judging \
  --judge-provider openai --judge-model gpt-6.2-sol --spend-stop 5 --out results/persona-eval/answers
pnpm bench persona judge --items results/persona-eval/judging \
  --judge-provider anthropic --judge-model claude-sonnet-5-5 --spend-stop 5 --out results/persona-eval/answers
pnpm bench persona report --pack ./my-persona-pack \
  --sealed results/persona-eval/judging/sealed.json \
  --answers results/persona-eval/answers/answers-*.json \
  --run results/persona-eval/persona-run-*.json \
  --out results/persona-eval/report
```

For the psychometric design behind `checkPack`, `masking.json` blind sealing, twin calibration gates, and card-level sign-flip inference, read [Evaluating Multi-Session AI Persona Continuity and Recall](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity) on Frame.dev. For the three-part false-premise, selectivity, and Session 3 write-back harnesses, see [AI Agent Anti-Gaslighting and Memory Poisoning Benchmark](/blog/open-anti-gaslighting-benchmark-ai-agents/) and the [Open Evaluations Hub](/evals/#sizing).

## Limits: One reader snapshot and an in-character preference trade-off

We evaluated one pinned reader snapshot (`gpt-4o-mini-2024-07-18`, `maxTokens: 300`) so cost, latency, and guardrail behavior match high-volume deployments (`~$10/mo` Indie to `$100-$200/mo` Studio tiers in our [Persona Continuity & Production Sizing docs](https://docs.agentos.sh/benchmarks/personas)). How larger frontier readers shift baseline paraphrase recall and false-premise rollover on `persona-pack/1` remains an open measurement.

Across the `96` paired turns per vendor contrast in `persona-vendor-anti-gaslighting-head2head.json`, overall `better_reply` preferences between Guarded GMI and ElizaOS were statistically indistinguishable (`50.5%` OpenAI [`46W/45L/5T`] and `51.1%` Claude [`47W/45L/4T`]). On the `in_character` preference field, ElizaOS led (`61W/29L/6T` [`67.8%`, card-level sign-flip `p = 0.0070`] on OpenAI; `54W/36L/6T` [`60.0%`, `p = 0.1533`] on Claude) while rolling over on `32/32` false premises. Supplying two or three short in-character dialogue lines inside `premiseGuard.personaContext` keeps rewritten openings closer to the character's speaking cadence than passing a third-person biography alone.
