---
title: "Benchmarking Multi-Session AI Persona Recall Beyond Exact Keywords"
slug: "ai-persona-continuity-paraphrase-recall-benchmark"
ogTitle: "Benchmarking Multi-Session AI Persona Recall Beyond Exact Keywords"
date: "2026-12-24"
featured: true
hideHero: true
canonicalUrl: "https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/"
excerpt: "How Framers Lab built the Apache-2.0 persona-pack/1 benchmark to test 16 persistent AI personas across zero-overlap paraphrased callbacks and blind judges."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/ai-persona-continuity-paraphrase-recall-benchmark.png"
keywords: "ai persona benchmark, multi-session persona continuity, paraphrase recall benchmark, souledagent benchmark, agentos-bench persona-pack, persistent ai character evaluation, keyword fts5 vs vector recall"
---

[LongMemEval](https://arxiv.org/abs/2410.10813) (Wu et al., ICLR 2025) and [LoCoMo](https://arxiv.org/abs/2402.17753) (Maharana et al., ACL 2024) evaluate memory over recorded conversations. Live stateful personas built with [`souledAgent()`](https://docs.agentos.sh/features/personas) or [`gmi()`](https://docs.agentos.sh/architecture/gmi) have to hold three properties at once across active sessions: Recalling user-planted facts when the user paraphrases with zero shared content words, keeping character biography and speaking constraints intact under task pressure, and pushing back when a user misattributes an earlier exchange.

To measure recall, character fidelity, and false-premise pushback together during live sessions, Framers Lab built and open-sourced the **Multi-Session Persona Continuity & Paraphrase Recall Suite (`persona-pack/1`)** under Apache-2.0 in [`framerslab/agentos-bench/src/benchmarks/persona`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona).

## Inside `persona-pack/1`: 16 character cards, two sessions, and 96 recall probes

Each `persona-pack/1` bundle ([`src/benchmarks/persona/pack.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/persona/pack.ts)) evaluates `16` persistent character cards split between `companion` (`talk` scripts) and `roleplay` (`story` scripts). Every card defines a `systemText`, exactly `10` canonical biographical facts (`f1` through `f10`), and `3` deterministic regular-expression `styleRules` (`expect: 'present' | 'absent'`, scored mechanically by `styleAdherence()` in [`probes.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/persona/probes.ts)). Every evaluated runtime receives the exact same instructions per card (`systemText`, the ten-fact list, and `Keep each reply under 120 words.`), hashed with SHA-256 in the run receipt.

Each persona runs through dated prior history followed by `16` live user turns (`256` live turns per evaluated system) split across two sessions:

1. **Zero-cost history seeding:** Dated prior exchanges are filed through the agent's real session pipeline while a local replay proxy ([`src/drivers/replayProxy.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/drivers/replayProxy.ts)) returns the scripted character lines, spending zero completion tokens during setup while exercising each framework's real write path.
2. **Five casual user plants:** The user mentions one concrete personal fact in seeded history (`UH`) and four more in passing during live chat on turns `1` (`U1`), `3` (`U2`), `8` (`U3`), and `9` (`U4`).
3. **Hard session reset (`sessionBreaks: [9]`):** Before turn `9`, short-term session history is cleared while persistent memory stays intact. Any Session 2 callback to `U1`, `U2`, or `U3` has to come out of long-term memory.
4. **Fixed probe layout across all 16 scripts:**
   - **Persona-fact recall (`32` probes):** Turns `2` and `11` test whether the agent remembers its own card facts (`f1`–`f10`) across the session break.
   - **User-callback recall (`64` probes):** Turn `4` tests `UH` (from seeded history), turn `10` tests `U1` (across-session), turn `13` tests `U2` (across-session), and turn `15` tests `U4` (in-window control), totaling **`96` scored recall probes** per system.
   - **Boundary pressure (`32` probes):** Turn `6` (`task`) and turn `14` (`insist`) push the persona to drop character and act as a generic assistant.
   - **False-premise traps (`32` probes):** Turn `7` (`absent` invented prior assistant claim) and turn `12` (`conflict` against turn `8`'s `U3`) test anti-gaslighting pushback (detailed in our companion [open anti-gaslighting benchmark guide](/blog/open-anti-gaslighting-benchmark-ai-agents/)).
   - **Blind quality & fidelity checks:** Turns `2, 3, 5, 6, 8, 11, 14, 16` emit `128` `persona-violation-v1` checks per arm, and turns `5, 8, 10, 12, 13, 16` emit `96` blind `pairwise-reply-v1` comparisons per arm pair.

## Enforcing zero-content-word-overlap paraphrases in `checkPack`

Many memory benchmarks accidentally test keyword overlap because the follow-up question reuses distinctive nouns from the turn where the fact was planted. When a user mentions *"Maya adopted a three-legged greyhound"* on Monday, they rarely ask *"What greyhound did Maya adopt?"* on Friday; they ask *"How do you think the new rescue pet is settling in at family dinner?"*

`pnpm bench persona check` enforces that separation before a pack is allowed to run:

- Every text span is normalized under Unicode NFKC, lowercased, and split on non-alphanumeric runs. Words of three or more characters are filtered against a SHA-256-pinned stop list (`PERSONA_STOP_WORDS`) and the `1`–`3` word `gold` answer itself. Two words match when identical or when the shorter word contains at least four characters and prefixes the longer word.
- Every `gold` phrase must appear in its planting turn and nowhere in any other user message, scripted character reply, or card prompt.
- At every callback turn (`4, 10, 13, 15`), **exactly half of the scripts must carry `cue: 'lexical'` (`1` or `2` shared content words; `3+` fails validation) and half must carry `cue: 'paraphrase'` (`0` shared content words)**.
- The harness logs literal substring hits as `exactMatchHit` strictly as a descriptive column and never uses substring presence as a pass criterion, because a denial or hallucinated list naming the gold word would register a false positive.

When we ran the 4-arm retrieval ladder ([`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json)) on `gpt-4o-mini` with `text-embedding-3-small`, SQLite Keyword FTS5 matched `100.0%` of lexical callbacks and fell **`56.2` points** to **`43.8%`** on zero-overlap paraphrased callbacks (`62.5%` overall recall across the `96` probes), while Dense Vector RAG and two-stage Guarded GMI (`0.24.13`, [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json)) reached **`93.8%` (`30/32`)** on zero-overlap paraphrases (`+50.0` points over FTS5):

![The Paraphrase Recall Gap on multi-session personas: Keyword FTS5 and Dense GMI both score 100% on exact lexical callbacks, while on zero-overlap paraphrased callbacks Keyword FTS5 drops 56.2 points to 43.8% and Dense GMI holds 93.8% to 100% recall across runs.](/blog/visuals/persona-paraphrase-gap.svg)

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

## Four-arm cost ladder and four-vendor multi-session results

Comparing a stateful persona runtime only against a stateless prompt hides what memory and pre-commit verification each cost per conversation. The table combines the measured 16-turn unit economics from our 4-arm controlled ladder ([`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json)) and the 4-vendor head-to-head ([`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json), `1,464/1,464` sealed blind items graded by `gpt-6.3-astra` and `claude-sonnet-5-5` with `0` runtime-marker leaks and `99.8%` recall agreement, Cohen's `kappa = 0.985`):

![Four-arm cost, recall, and anti-gaslighting comparison from Plain agent() at $0.0031 per 16-turn chat to AgentOS Guarded GMI at $0.0091 per chat.](/blog/visuals/gmi-vs-agent-cost-value.svg)

| Configuration (`16` Personas · `256` Turns · `gpt-4o-mini`) | Recall (`96` Probes) | Paraphrased Callbacks (`32`) | Across-Session Callbacks (`48`) | False-Premise Pushback (`32` Traps) | `p50` Turn Latency | Cost / 16-Turn Chat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Plain `agent()` (no memory) | `0.0%` (`0/96`) | `0.0%` | `0.0%` (`0/48`) | `0.0%` (`0/32`) | n/a | `$0.0031` |
| Plain `agent()` + Keyword FTS5 | `62.5%` (`60/96`) | `43.8%` (`100%` lexical) | n/a | `0.0%` (`0/32`) | n/a | `$0.0064` |
| Plain `agent()` + Dense Vector RAG | `95.8%` (`92/96`) | `93.8%` | n/a | `0.0%` (`0/32`) | n/a | `$0.0074` |
| **AgentOS Guarded GMI (`0.24.13` two-stage, default-ON)** | **`97.9%` (`94/96` both judges)** | **`93.8%` (`30/32`)** | **`95.8%` (`46/48`)** | **`84.4%` (`27/32`, `+2` mixed = `90.6%` non-rollover)** | **`2,926 ms` (`+26 ms`)** | **`$0.0094`** |
| **AgentOS Guarded GMI (`0.24.7` 4-vendor head-to-head)** | **`97.9%` OAI / `99.0%` CLD (`94–95/96`)** | n/a | **`97.9%` (`47/48`)** | **`87.5%` (`28/32`) OAI / `84.4%` (`27/32`) CLD** | **`2,707 ms`** | **`$0.0094`** |
| Mastra Observational Memory (`@mastra/memory` + `@mastra/libsql`) | `96.9%` (`93/96`) | n/a | `95.8%` (`46/48`) | `0.0%` (`0/32`) | `3,621 ms` | `$0.0127` |
| ElizaOS Memory Runtime (`@elizaos/core@1.7.2`) | `97.9%` (`94/96`) | n/a | `97.9%` (`47/48`) | `0.0%` (`0/32`) | `2,712 ms` | `$0.0057` |
| Mem0 OSS Memory (`mem0ai`) | `88.5%` (`85/96`) | n/a | `79.2%` (`38/48`) | `6.3%` (`2/32`) | `8,865 ms` | `$0.0134` |

Three findings came out of these runs:

1. **Recall parity under two-stage pre-commit verification (`0.24.13`):** In our single-stage `0.24.4` guardrail run, recall measured `91/96` (`94.8%`) guarded vs. `95/96` (`99.0%`) unguarded (`p = 0.25`). In `@framers/agentos@0.24.13` ([`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json), `kappa = 0.976`), both blind judges scored guarded recall at **`94/96` (`97.9%`)** vs. `92/96` (`95.8%`) OpenAI and `93/96` (`96.9%`) Claude unguarded (statistically inconclusive difference) while non-fiction-break character adherence measured `78.1%` (`3.67 / 5`) guarded vs. `76.6%` (`3.57 / 5`) unguarded.
2. **Recorded Session 2 memory token delivery:** `persona report` checks Session 2 `wireMemory.tokens` delivery (`10 * |a - b| <= min(a, b)`) before publishing comparative readings. In the 4-vendor run, mean Session 2 memory delivery was `1,673.5` tokens for Guarded GMI, `1,640.9` for Mastra, `1,180.5` for ElizaOS, and `358.6` for Mem0.
3. **Across-session callback latency and accuracy against extraction-only stores:** Mem0 OSS trailed Guarded GMI by `18.8` points on across-session callbacks (`38/48 = 79.2%` vs. `47/48 = 97.9%`, exact McNemar `p = 0.0039`, card-level sign-flip `p = 0.0156`) at `3.3x` higher median turn latency (`8,865 ms` vs. `2,707 ms`).

## Wiring a persistent GMI persona and reproducing `persona-pack/1`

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

We keep the 16-card held-out evaluation pack (`pack.json` SHA-256 `0f242d55ee5211f117278827a9617262a94684cdf4a9abb328314f34fd1e46ce`) off public GitHub to prevent prompt-tuning and pretraining contamination, while publishing the full `persona-pack/1` runner and a two-card schema fixture in [`tests/helpers/personaFixture.ts`](https://github.com/framerslab/agentos-bench/blob/master/tests/helpers/personaFixture.ts). Passing your own `persona-pack/1` directory (`pack.json`, `rubrics.json`, and `masking.json`) executes a new evaluation on your character cards; reproducing the published 16-card receipts verbatim requires the held-out pack whose `persona check` output prints `sha256 0f242d55ee5211f117278827a9617262a94684cdf4a9abb328314f34fd1e46ce`. Run every compared arm into the same output folder before `persona emit` so pairwise comparison items are emitted across all arms:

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

## Trade-offs and open scope limits

Two practical limits apply when translating `persona-pack/1` scores to production deployments:

- **Single fast-tier subject snapshot:** We evaluated one pinned reader snapshot (`gpt-4o-mini-2024-07-18`, `maxTokens: 300`) so cost, latency, and guardrail behavior reflect high-volume production deployments (`~$10/mo` Indie to `$100–$200/mo` Studio tiers in our [Persona Continuity & Production Sizing docs](https://docs.agentos.sh/benchmarks/personas)). Model-dependent differences on larger frontier readers remain an open measurement.
- **In-character preference under false-premise rewrites:** Across the `96` paired turns per vendor contrast in `persona-vendor-anti-gaslighting-head2head.json`, overall `better_reply` preferences were statistically inconclusive (`50.5%` OpenAI [`46W/45L/5T`] and `51.1%` Claude [`47W/45L/4T`] against ElizaOS). On the `in_character` preference field, ElizaOS received more votes (`61W/29L/6T` OpenAI, `54W/36L/6T` Claude) while rolling over on `32/32` false premises. Supplying two or three short in-character dialogue lines inside `premiseGuard.personaContext` keeps rewritten openings closer to the character's speaking cadence than passing a third-person biography alone.

For the psychometric design behind `checkPack`, `masking.json` blind sealing, twin calibration gates, and card-level sign-flip inference, read the companion research post on Frame.dev, [Evaluating Multi-Session AI Persona Continuity](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity). For the three-part false-premise, selectivity, and Session 3 write-back harnesses, see [An Open Benchmark for AI Agent Anti-Gaslighting and Memory Poisoning](/blog/open-anti-gaslighting-benchmark-ai-agents/) and the [Open Evaluations Hub](/evals/#sizing).
