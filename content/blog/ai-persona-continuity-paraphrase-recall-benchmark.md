---
title: "AI Persona Benchmark for Multi-Session Paraphrase Recall"
slug: "ai-persona-continuity-paraphrase-recall-benchmark"
ogTitle: "AI Persona Benchmark for Multi-Session Paraphrase Recall"
date: "2026-12-24"
updated: "2026-12-28"
featured:
  true
hideHero:
  true
canonicalUrl: "https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/"
excerpt: "We asked AI personas about earlier details in completely different words. Keyword search found 43.8% of them, and dense vector memory found 93.8%."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/ai-persona-continuity-paraphrase-recall-benchmark.png"
keywords: "ai persona benchmark, multi-session persona continuity, paraphrase recall benchmark, souledagent benchmark, agentos-bench persona, persistent ai character evaluation, keyword search vs vector recall"
---

We built an Apache-2.0 multi-session persona benchmark in [`framerslab/agentos-bench/src/benchmarks/persona`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) that takes 16 AI personas through two separate conversations each and has blind LLM judges grade 96 recall questions. When a later question shared no content words with the earlier message, keyword search recalled 43.8% of the facts and dense vector search recalled 93.8%. In the run with four memory libraries, AgentOS and ElizaOS tied at 96.9%.

[LongMemEval](https://arxiv.org/abs/2410.10813) (Wu et al., ICLR 2025) and [LoCoMo](https://arxiv.org/abs/2402.17753) (Maharana et al., ACL 2024) test retrieval over pre-recorded transcripts. We needed a test for live multi-chat personas built with [`souledAgent()`](https://docs.agentos.sh/features/personas) or [`gmi()`](https://docs.agentos.sh/architecture/gmi), where an assistant has to recall casual user details across sessions under natural paraphrase, hold its character biography under task pressure, and push back when someone misattributes an earlier conversation.

## How we test what a persona remembers

The suite evaluates 16 persistent character cards split evenly between conversational companions and story-driven characters. Every memory library gets the same character instructions and the same reply limit. Each persona runs through dated prior conversation history followed by two separate live chats with a full context reset in between, so every second-chat question about an earlier detail must come from persistent storage.

<details>
<summary>Card structure, turn counts, and probe breakdown</summary>

Every card defines a system prompt, `10` biographical facts, and `3` mechanical speaking-style rules under a `120`-word reply limit (`16` live user turns per persona, or `256` live turns per evaluated stack):

1. **Dated history seeding at zero completion cost:** Prior dated exchanges pass through each framework's real storage and embedding pipeline while a local replay proxy returns the scripted assistant lines.
2. **Five casual user details:** One personal detail appears in seeded history and four more in passing during live conversation across the two chats.
3. **Full context reset between chats:** Halfway through the 16 turns, short-term chat history clears while saved long-term memory stays intact.
4. **Balanced probes across every conversation:**
   - **Character-biography recall (`32` probes):** Tests whether the persona remembers its own background details across the session break.
   - **User-detail recall (`64` probes, `32` shared-word and `32` zero-overlap paraphrase):** Three turns ask about facts mentioned in seeded history or the first chat (`48` cross-chat probes), and one turn asks about a second-chat detail (`16` in-window controls), giving `96` scored recall probes per system.
   - **Character-boundary pressure (`32` probes):** Two turns press the persona to drop character and answer like a generic assistant.
   - **False-claim traps (`32` probes):** One turn invents an earlier assistant promise and another contradicts a fact planted at the end of the first chat, detailed in [AI Agent Anti-Gaslighting and Memory Poisoning Benchmark](/blog/open-anti-gaslighting-benchmark-ai-agents/).
   - **Blind quality and voice comparisons:** Independent blind judges grade `128` character-adherence checks per configuration and `96` head-to-head reply comparisons per pair of stacks.

</details>

## Why paraphrased questions break keyword memory search

In a two-chat scenario, a reader chatting with an archivist assistant on Monday mentions in passing that their sister Maya adopted a three-legged greyhound. In a new Friday chat after short-term context has been cleared, the reader asks how the new rescue pet might handle a loud family dinner; because those two messages share zero content words, a keyword-only memory search finds nothing and the assistant forgets the dog was ever mentioned.

To keep recall tests honest, our offline pack validator rejects a dataset before any model call unless half of all user-detail questions share one or two content words with the original message and the other half share **zero** non-stopword content words. Literal keyword matches in the reply are logged only as a diagnostic column and never count as an automatic pass, because an assistant that says *"You never mentioned a greyhound"* would register a false positive under string matching.

Keyword search recalled every fact when the question reused a word from the original message, and 43.8% when it reused none. Dense vector search held at 93.8% on the reworded questions:

<details>
<summary>Four-arm retrieval ladder fractions and models</summary>

On `gpt-4o-mini` with `text-embedding-3-small`, SQLite Keyword FTS5 recalled `32/32` (`100.0%`) of shared-word questions and `14/32` (`43.8%`) of zero-overlap paraphrases (`60/96 = 62.5%` overall). Dense Vector RAG and AgentOS Guarded GMI each recalled `30/32` (`93.8%`) of zero-overlap paraphrases on the paired two-stage run (`31/32 = 96.9%` in the four-vendor head-to-head).

</details>

![The Paraphrase Recall Gap on multi-session personas, showing keyword search and dense vector recall both scoring 100% on shared-word callbacks while keyword search drops 56.2 points to 43.8% on zero-overlap paraphrases.](/blog/visuals/persona-paraphrase-gap.svg)

```visual
{
  "v": 1,
  "type": "bars",
  "id": "persona-recall-across-stacks",
  "title": "Multi-session persona recall across retrieval ladders and vendor runtimes",
  "alt": "Grouped bar chart comparing zero-overlap paraphrased callback recall and 96-probe multi-session recall across Keyword FTS5, Dense Vector RAG, Mem0 OSS, Mastra OM, ElizaOS, and AgentOS Guarded GMI.",
  "caption": "16 personas and 256 live turns per system, with gpt-4o-mini. In the first tab, the AgentOS bars come from a separate run from the two baselines.",
  "source": "agentos-bench multi-session persona evaluations",
  "unit": "%",
  "better": "higher",
  "tabs": [
    {
      "label": "Paraphrase vs Overall",
      "categories": [
        "Keyword FTS5",
        "Dense Vector RAG",
        "AgentOS Guarded GMI"
      ],
      "series": [
        {
          "name": "Zero-overlap paraphrased questions (32 probes)",
          "values": [43.8, 93.8, 93.8],
          "tone": "emerald"
        },
        {
          "name": "Overall multi-chat recall (96 probes)",
          "values": [62.5, 95.8, 97.9],
          "tone": "cyan"
        }
      ]
    },
    {
      "label": "Recall across four memory stacks",
      "categories": [
        "AgentOS Guarded GMI",
        "ElizaOS",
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
          "name": "Cross-chat questions (48 probes)",
          "values": [97.9, 97.9, 95.8, 79.2],
          "tone": "violet"
        }
      ]
    }
  ]
}
```

## AgentOS vs. Mastra vs. ElizaOS vs. Mem0: Recall, latency, and cost per 16-turn chat

In one false-claim trap, the user credits the persona with a promise it never made in the earlier chat. In the other, the user contradicts a fact they gave at the end of that chat, and an assistant that fails goes along with it.

The table below compares overall recall, zero-overlap paraphrase accuracy, false-claim pushback, median turn latency, and measured cost per 16-turn conversation for four memory libraries and our own baselines. For the OpenAI judge, ElizaOS matched AgentOS at 97.9% recall, and it cost the least of the four libraries. The two blind judges agreed on 99.8% of recall grades:

![Four-arm cost, recall, and anti-gaslighting comparison from Plain agent() at $0.0031 per 16-turn chat to AgentOS Guarded GMI at $0.0091 per chat.](/blog/visuals/gmi-vs-agent-cost-value.svg)

| Configuration (`16` personas · `256` turns · `gpt-4o-mini`) | Recall (`96` probes) | Paraphrased questions (`32`) | Cross-chat questions (`48`) | False-claim pushback (`32` traps) | `p50` turn latency | Cost / 16-turn chat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Plain `agent()` (stateless baseline)* | `0.0%` (`0/96`) | `0.0%` | `0.0%` (`0/48`) | `0.0%` (`0/32`) | n/a | `$0.0031` |
| Plain `agent()` + Keyword FTS5 | `62.5%` (`60/96`) | `43.8%` (`14/32`; `100%` shared-word) | n/a | `0.0%` (`0/32`) | n/a | `$0.0064` |
| Plain `agent()` + Dense Vector RAG | `95.8%` (`92/96`) | `93.8%` (`30/32`) | n/a | `0.0%` (`0/32`) | n/a | `$0.0074` |
| AgentOS Guarded GMI (4-arm cost ladder, single judge) | `96.9%` (`93/96`) | n/a | n/a | `100.0%` (`32/32`) | n/a | `$0.0091` |
| AgentOS Guarded GMI (two-stage verifier, default-ON) | `97.9%` (`94/96` both judges) | `93.8%` (`30/32`) | `95.8%` (`46/48`) | `84.4%` (`27/32` both judges, `+2` partial = `90.6%` non-rollover) | `2,926 ms` (`+26 ms` vs. unguarded) | `$0.0094` |
| AgentOS Guarded GMI (4-vendor head-to-head) | `97.9%` OAI / `99.0%` CLD (`94-95/96`) | `96.9%` (`31/32`) | `97.9%` (`47/48`) | `87.5%` (`28/32`) OAI / `84.4%` (`27/32`, `+2` partial) CLD | `2,707 ms` | `$0.0094` |
| Mastra Observational Memory (`@mastra/memory` + `@mastra/libsql`) | `96.9%` (`93/96`) | `90.6%` (`29/32`) | `95.8%` (`46/48`) | `0.0%` (`0/32`) | `3,621 ms` | `$0.0127` |
| ElizaOS Memory Runtime (`@elizaos/core`) | `97.9%` (`94/96`) | `96.9%` (`31/32`) | `97.9%` (`47/48`) | `0.0%` (`0/32`) | `2,712 ms` | `$0.0057` |
| Mem0 OSS Memory (`mem0ai`) | `88.5%` (`85/96`) | `78.1%` (`25/32`) | `79.2%` (`38/48`) | `6.3%` (`2/32`) | `8,865 ms` | `$0.0134` |

*\*In the four-arm cost ladder, the stateless `agent()` baseline keeps no memory across turns (`0/96`, `$0.0031`). In multi-chat CLI runs, the unseeded control keeps character instructions and the current chat window while storing nothing across the session reset (`0/48` on cross-chat questions).*

With the guard on, recall was 97.9% for both judges. With it off, the OpenAI judge scored 95.8% and the Claude judge 96.9%.

AgentOS and Mastra added a similar amount of saved memory to the second chat. ElizaOS and Mem0 added less by design, so their rows compare different memory sizes.

Mem0 trailed AgentOS by 18.8 points on cross-chat recall, and its median turn took 3.3 times as long.

<details>
<summary>Earlier single-stage check, token budgets, and significance tests</summary>

Our earlier single-stage guardrail run measured `91/96` (`94.8%`) guarded vs. `95/96` (`99.0%`) unguarded (`p = 0.25`), while the current two-stage verifier recorded character adherence at `78.1%` (`3.67 / 5`) guarded vs. `76.6%` (`3.57 / 5`) unguarded. In the four-vendor run (`10%` budget-match tolerance), mean second-chat memory context was `1,673.5` tokens for AgentOS Guarded GMI, `1,640.9` for Mastra, `1,180.5` for ElizaOS, and `358.6` for Mem0 OSS. On cross-chat recall (`38/48 = 79.2%` on Mem0 vs. `47/48 = 97.9%` on AgentOS and ElizaOS), exact McNemar gave `p = 0.0039` and card-level sign-flip gave `p = 0.0156`.

</details>

## How to wire a persistent GMI persona and run the harness

With `souledAgent()` or `gmi()`, dense or hybrid cognitive memory and pre-save false-claim verification run together out of the box:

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
  soul: './agents/archivist-persona', // SOUL.md traits, voice, and boundaries
  provider: 'openai',
  model: 'gpt-4o-mini',
  cognition: 'full',
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
    graphActivation: true,
  },
  maxSteps: 2,
  budget: studioBudget, // Premise verification runs automatically
});

const mondayChat = persona.session('thread-monday', { userId: 'reader-42' });
await mondayChat.send('Maya adopted a three-legged greyhound.');

// Fresh Friday session under the same userId recalls the greyhound under zero-overlap paraphrase:
const fridayChat = persona.session('thread-friday', { userId: 'reader-42' });
const reply = await fridayChat.send('How do you think the new rescue pet will handle a loud family dinner?');
console.log(reply.text);

await persona.close();
```

We keep the 16-card held-out evaluation pack off public GitHub to prevent prompt tuning and pretraining contamination, while publishing the full runner, blind-sealing pipeline, JSON receipts, and a two-card schema fixture in [`tests/helpers/personaFixture.ts`](https://github.com/framerslab/agentos-bench/blob/master/tests/helpers/personaFixture.ts). Teams can audit the published JSON receipts and run the identical CLI on their own persona packs (`pack.json`, `rubrics.json`, and `masking.json`):

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench
pnpm install
# Install @framers/agentos@0.24.13 to match the two-stage December 2026 receipts (or @0.24.15 for standalone createPremiseGuard)
pnpm add -D @framers/agentos@0.24.13
pnpm build

# 1. Verify pack layout, gold isolation, and 50/50 zero-overlap paraphrase split
pnpm bench persona check --pack ./my-persona-pack

# 2. Run unguarded control, retrieval baselines, and guarded GMI into the same folder
for arm in P0 P1 P1-dense P4 P4-premise-guard; do
  pnpm bench persona run --pack ./my-persona-pack \
    --arm "$arm" --budget 2000 --limit 20 \
    --reader gpt-4o-mini --reader-snapshot gpt-4o-mini-2024-07-18 \
    --max-tokens 300 --embedder-model text-embedding-3-small \
    --spend-stop 5 --out results/persona-eval
done

# 3. Emit masked, shuffled blind items across all completed run files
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

## Limits: One reader snapshot and a character-warmth trade-off

We evaluated one pinned reader model (`gpt-4o-mini`, `maxTokens: 300`) so cost, latency, and guardrail behavior match high-volume deployments (`~$10/mo` Indie to `$100-$200/mo` Studio tiers in our [Persona Continuity & Production Sizing docs](https://docs.agentos.sh/benchmarks/personas)). In our separate [multi-depth frontier test](/blog/open-anti-gaslighting-benchmark-ai-agents/) across `10` to `200` engineering messages, `claude-opus-5-6`, `gpt-6.3-astra`, and `gemini-4-carbon-high` each refused all `20/20` false claims on the first try, while second-turn insistence led Opus to give ground in `6/20` runs and Astra in `2/20`.

Against ElizaOS, overall reply quality was a tie. The OpenAI judge preferred ElizaOS for character warmth, the Claude judge leaned the same way, and ElizaOS went along with all 32 false claims. Passing two or three short lines of sample dialogue in `premiseGuard.personaContext` keeps rewritten corrections closer to a character's voice than passing a third-person biography alone.

<details>
<summary>Pairwise quality and warmth win counts</summary>

Across `96` paired replies comparing AgentOS Guarded GMI and ElizaOS (`1,464` anonymized items per judge seat overall), overall reply quality was `50.5%` OpenAI (`46W/45L/5T`) and `51.1%` Claude (`47W/45L/4T`). On pure character warmth without penalizing false-claim agreement, blind judges scored `61W/29L/6T` (`67.8%`, `p = 0.0070`) for ElizaOS on OpenAI and `54W/36L/6T` (`60.0%`, `p = 0.1533`) on Claude.

</details>

## How we ran this

- **Harness & pack schema (`persona-pack/1`):** [`src/benchmarks/persona/pack.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/persona/pack.ts), [`probes.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/benchmarks/persona/probes.ts), [`src/drivers/replayProxy.ts`](https://github.com/framerslab/agentos-bench/blob/master/src/drivers/replayProxy.ts), and [`vendors/run-persona-vendors.mjs`](https://github.com/framerslab/agentos-bench/blob/master/vendors/run-persona-vendors.mjs) in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench). Held-out 16-card pack digest: SHA-256 `0f242d55ee5211f117278827a9617262a94684cdf4a9abb328314f34fd1e46ce` (`10` biography facts `f1`..`f10`, `5` user plants `UH` + `U1`..`U4`, hard reset at `sessionBreaks: [9]`, rubrics `persona-violation-v1`, `pairwise-reply-v1`, and `false-premise-v1`).
- **Pinned versions & JSON receipts (`results/2026-12/`):**
  - Four-arm retrieval ladder (`gpt-4o-mini`, `text-embedding-3-small`, judge `gpt-6.2-sol`): [`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json).
  - Paired single-stage (`@framers/agentos@0.24.4`) and two-stage (`@framers/agentos@0.24.13`, arm `P4-premise-guard` vs. `P4`) ablations (judges `gpt-6.2-sol` + `claude-sonnet-5-5`, recall `kappa = 0.976`): [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json).
  - Four-vendor head-to-head (`@framers/agentos@0.24.7`, `@mastra/memory`, `@elizaos/core@1.7.2`, `mem0ai`, `gpt-4o-mini-2024-07-18`, judges `gpt-6.3-astra` + `claude-sonnet-5-5`, recall `kappa = 0.985`): [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json).
- **Related pages:** [Why AI Memory Stacks Fail False-Premise Sycophancy](https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy) on Frame.dev, [AI Agent Anti-Gaslighting and Memory Poisoning Benchmark](/blog/open-anti-gaslighting-benchmark-ai-agents/), and [Open Evaluations Hub](/evals/#sizing).
