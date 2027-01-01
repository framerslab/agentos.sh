---
title: "A radiation calculator for Mars Genesis"
date: "2026-04-17"
updated: "2026-12-28"
excerpt: "In the Mars Genesis colony simulation, the doctor wrote a function during a solar storm. We followed it through review and checked who could use it next."
author: "AgentOS Team"
category: "Engineering"
audience: "evaluator"
image: "/img/blog/og/inside-mars-genesis-ai-colony-simulation.png"
keywords: "Mars Genesis, Paracosm, AI agent simulation, HEXACO, runtime tools, AgentOS"
---

Mars Genesis is a simulated Mars colony of a hundred people, run by an AI commander and five AI departments. We ran it twice from the same start with two different commanders, Aria Chen and Dietrich Voss.

On turn three of Mars Genesis, a solar storm put the outdoor crew at risk. Dr. Priya Singh needed to estimate their radiation dose. We hadn’t given the medical department a calculator for that, so her agent wrote one.

Singh’s projected dose went into Dietrich Voss’s turn-three report. By turn four, the other departments could call her calculator.

We started both simulated colonies with the same hundred people and the same resources. The two commanders had different HEXACO personality profiles. Over six turns we recorded what they did, including which tools their departments made and used again.

[The long-form Paracosm launch post](/blog/paracosm-launch) explains the structured world model and serves as a reference for the engine. Here we follow what happened in the Mars runs.

The video below shows the same engine running a different world. It's a dashboard recording of a digital-twin run of Atlas Lab, a fictional AI lab, testing a 90-day release delay over two turns.

<video autoplay loop muted playsinline controls preload="metadata" poster="/img/blog/paracosm/digital-twin-atlas-lab-poster.jpg" style="width:100%;border-radius:8px;margin:1.5rem 0;">
  <source src="/img/blog/paracosm/digital-twin-atlas-lab-hero.mp4" type="video/mp4">
</video>

## The moment a colonist writes a tool

The storm hits the newly settled colony on turn three, in 2051. The outdoor crew's cumulative radiation dose crosses the threshold in the scenario's research packet, and Dr. Priya Singh, Voss's chief medical officer, gets the assignment. Her HEXACO profile puts her at 0.88 for Conscientiousness, 0.71 for Emotionality, and 0.42 for Openness. Her department's session still holds the prompts and reports from the previous two turns. She has two meta-tools available. She can write a tool with `forge_tool` or run one the judge has already approved with `call_forged_tool`.

Singh checks the shared toolbox first. The function from turn one, `landing_site_suitability_index`, tells her where to put the colony. She needs a dose estimate.

She outputs a JSON object for a radiation dose calculator with an input schema, a JavaScript function, three test cases, and an expected output shape. Before anything runs, a static check rejects `eval`, `Function`, `require`, `import`, `process` and `child_process`, along with `fetch`, `fs` and `crypto`, because paracosm gives forged tools access to none of them. The test cases run in a `node:vm` context inside the host process. Paracosm stops a test after 10 seconds. AgentOS measures memory use without capping it. Node's own documentation warns against relying on `node:vm` for security, and AgentOS marks this executor `isolates: false`. An [LLM-as-judge](https://arxiv.org/abs/2306.05685) reviews the code and test runs for safety, correctness, determinism and boundedness. It approves the tool with confidence 0.87. The calculator takes the storm's numbers and returns a projected exposure. By turn four, every other department in the session can call the same tool without another judge review because `call_forged_tool` dispatches straight to it.

We ran [Mars Genesis](https://paracosm.agentos.sh), the reference scenario for the [Paracosm](https://paracosm.agentos.sh) multi-agent simulation engine, which is built on [AgentOS](https://agentos.sh). The two commanders share a seed, and their opposing HEXACO profiles go into the model prompts. The model calls can give the deterministic kernel different inputs over the course of the run.

## Two commanders, one seed

The scenario defaults to six turns, eight years apart, from 2035 to 2075, with a starting population of one hundred. The seed is 950. The two default leaders have opposing HEXACO profiles:

- **Aria Chen, the Visionary.** Openness 0.95, Conscientiousness 0.35, Extraversion 0.85, Agreeableness 0.55, Emotionality 0.30, Honesty-Humility 0.65. Leads from the front with public comms. Favors novel approaches and accepts casualties for strategic gain.
- **Dietrich Voss, the Engineer.** Openness 0.25, Conscientiousness 0.97, Extraversion 0.30, Agreeableness 0.60, Emotionality 0.70, Honesty-Humility 0.90. Works through technical channels and demands evidence before committing. Reports failures openly.

The kernel is deterministic. Given identical seed, identical roster, identical starting resources, it produces identical numerical outcomes per decision. What diverges is every language model call in between. Nine stages per turn, four of them LLM-driven, five deterministic:

```
1. EVENT DIRECTOR      LLM   Observes state, generates events
2. KERNEL ADVANCE      det.  Aging, births, deaths, resource deltas
3. DEPARTMENT ANALYSIS LLM   Each dept may forge or reuse a tool
4. COMMANDER DECISION  LLM   Reads all reports, picks an option
5. OUTCOME             det.  Seeded RNG + option risk probability
6. EFFECTS             det.  Colony deltas via the EffectRegistry
7. PERSONALITY DRIFT   det.  HEXACO traits shift under three forces
8. AGENT REACTIONS     LLM   All react on turn one, then up to 30
9. MEMORY              det.  Short-term consolidates, stances drift
```

With the same seed and inputs, stages 2, 5, 6 and 9 produce the same numbers, as does stage 7. The model prompts carry the leader's HEXACO profile and the colony state shaped by earlier decisions, so the model stages can diverge. Personality, mood, and memory shape what goes into those prompts. Forging and reuse change which tools the departments have on hand. The Visionary's run can read differently from the Engineer's even when their population counts stay close.

<div id="personality-six-traits-that-do-work" class="scroll-mt-24"></div>

## How six traits shape the commanders’ decisions

Every colonist in Paracosm has a [HEXACO](https://hexaco.org/) profile with six trait values clamped to the range 0.05 to 0.95. The model comes from [Ashton & Lee (2007)](https://doi.org/10.1177/1088868306294907) (*Personality and Social Psychology Review*, 11(2), 150–166) and their [2014 review of the Honesty-Humility dimension](https://journals.sagepub.com/doi/abs/10.1177/1088868314523838). The six dimensions are Honesty-Humility, Emotionality, Extraversion, Agreeableness, Conscientiousness, and Openness.

The engine-side profile lives at `HexacoProfile` in [src/engine/core/state.ts](https://github.com/framerslab/paracosm/blob/master/src/engine/core/state.ts). The framework-side profile lives at `HexacoTraits` in [src/cognition/memory/core/config.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/memory/core/config.ts). Inside the simulation the profile works through prompts and the kernel. It writes the decision-style cues below into the commander's and the department heads' prompts, each colonist's own scores go into every reaction prompt, and the kernel drifts the department heads' values each turn. When paracosm turns a colonist into a chat agent, it hands the profile to AgentOS's `agent()` as `personality`, which adds one behavior directive to the system prompt for each trait above 0.65 or below 0.35.

AgentOS can also let traits shape what an agent remembers, in an agent that runs as a GMI (`agent({ runtime: 'gmi' })` with `memory` on). Its cognitive memory takes the persona's traits, and [EncodingModel.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/memory/core/encoding/EncodingModel.ts) maps each trait to an attention weight on one class of input feature:

```typescript
export function computeEncodingWeights(traits: HexacoTraits): EncodingWeights {
  const o = clamp01(traits.openness);
  const c = clamp01(traits.conscientiousness);
  const e = clamp01(traits.emotionality);
  const x = clamp01(traits.extraversion);
  const a = clamp01(traits.agreeableness);
  const h = clamp01(traits.honesty);

  return {
    noveltyAttention:     0.3 + o * 0.7,
    proceduralAttention:  0.3 + c * 0.7,
    emotionalSensitivity: 0.2 + e * 0.8,
    socialAttention:      0.2 + x * 0.8,
    cooperativeAttention: 0.2 + a * 0.8,
    ethicalAttention:     0.2 + h * 0.8,
  };
}
```

In a GMI with a high-Conscientiousness persona, procedural content encodes stronger, and a high-Openness persona amplifies novelty. Paracosm's colonists don't run this path. Their agents run on AgentOS's default runtime, and what they remember is paracosm's own memory, covered below.

The commander's HEXACO profile also determines what goes into the decision-style block in the bootstrap prompt. Each of the six axes has a cue for both poles. The cues spell out what to do without naming the trait. Aria reads `You favor novel, untested approaches over proven ones; the unknown is an opportunity, not a threat` and `You lead from the front: public announcements, rallying speeches, visible command presence`. Dietrich reads `You demand evidence and contingency plans before committing; you would rather be slow and right than fast and wrong` and `You report failures transparently, accept blame, and refuse to spin bad outcomes`. The department prompt gets a matching six-axis cue. It shapes whether the report sounds assertive or takes a measured tone and leads with tradeoffs, how it conveys certainty about the data, and how it frames the event across departments. Two department heads with different profiles get different instructions for writing up the same event.

### Personality drifts, with known coefficients

HEXACO is not fixed for the run. Each turn, every promoted colonist's traits shift under three named forces. The function lives at [src/engine/core/progression.ts](https://github.com/framerslab/paracosm/blob/master/src/engine/core/progression.ts):

```typescript
for (const trait of HEXACO_TRAITS) {
  let pull = 0;
  // Leader pull: traits converge toward commander
  pull += (commanderHexaco[trait] - c.hexaco[trait]) * 0.02;
  // Role pull: department activates specific traits (Tett & Burnett 2003)
  if (activation[trait] !== undefined) {
    pull += (activation[trait]! - c.hexaco[trait]) * 0.01;
  }
  // Outcome pull: success or failure reinforces specific traits
  // (openness: +0.03 on a risky success, -0.04 on a risky failure, ...)
  if (turnOutcome) pull += outcomePullForTrait(trait, turnOutcome);
  // Rate cap, then scale by the years the turn covers
  const delta = Math.max(-0.05, Math.min(0.05, pull)) * timeDelta;
  c.hexaco[trait] = Math.max(0.05, Math.min(0.95, c.hexaco[trait] + delta));
}
```

The idea behind the role term comes from [Tett and Burnett’s trait activation theory](https://scholarworks.iu.edu/dspace/handle/2022/24014). We chose the coefficients in Paracosm. Each update depends on the colonist’s role, the commander and the outcome of the turn. It doesn’t need another random draw.

<div id="mood-a-running-affect-state-with-concrete-consequences" class="scroll-mt-24"></div>

## How mood changes from turn to turn

Personality says who the colonist is. Mood says how they feel right now. Every AgentOS GMI has a [`GMIMood`](https://github.com/framerslab/agentos/blob/master/src/cognition/substrate/IGMI.ts) value with eight possible states (neutral, focused, empathetic, curious, assertive, analytical, frustrated, creative). Each mood maps to a three-axis dimensional affect vector — `valence` (positive vs. negative tone), `activation` (mental alertness, stored as `arousal` on `PADState`), and `assertiveness` (conversational agency vs. deference, stored as `dominance` on `PADState`) — grounded in Mehrabian & Russell (1974, *An Approach to Environmental Psychology*, MIT Press) and [Russell & Mehrabian (1977)](https://doi.org/10.1016/0092-6566(77)90037-X) (*Journal of Research in Personality*, 11(3), 273–294) in [CognitiveMemoryBridge.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/substrate/CognitiveMemoryBridge.ts).

```typescript
// Three cases from the mood mapping, shown as a function.
function getPadState(mood: GMIMood): PADState | undefined {
  switch (mood) {
    case GMIMood.FRUSTRATED: return { valence: -0.65, arousal: 0.6,  dominance: 0.2  };
    case GMIMood.CURIOUS:    return { valence: 0.35,  arousal: 0.45, dominance: 0.15 };
    case GMIMood.EMPATHETIC: return { valence: 0.55,  arousal: 0.15, dominance: 0.25 };
  }
}
```

Mood affects how strongly a GMI encodes memories through the [Yerkes-Dodson](https://en.wikipedia.org/wiki/Yerkes%E2%80%93Dodson_law) arousal curve, which peaks at moderate arousal and falls off at both ends. When emotional intensity exceeds 0.8, the GMI uses flashbulb encoding. [Brown and Kulik (1977)](https://psycnet.apa.org/record/1977-27787-001) first described flashbulb memories for events like the Kennedy assassination, and later studies replicated the finding for other high-salience events. Flashbulb memories go into the store at 2x base strength and 5x stability, so they survive more decay cycles than ordinary memories. Mood also affects which memories the GMI pulls back up. With mood-congruent recall, a frustrated agent is more likely to retrieve memories tagged with negative valence.

When a persona turns on sentiment tracking, the GMI's `SentimentTracker` ([cognition/substrate/SentimentTracker.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/substrate/SentimentTracker.ts)) scores each user message with the GMI's utility AI. The persona's `method` setting determines how. The statistical utility uses lexicon scoring, and the LLM utility calls an LLM. The tracker keeps a sliding window of sentiment scores and sends events to the metaprompt system when it picks up patterns like mounting frustration or growing confusion. Those events trigger the persona's recovery metaprompts, which can change the GMI's mood, how it reads the user's skill level and the task's complexity, and what it keeps in its working memory notes.

Paracosm runs without GMIs and tracks mood in a simpler way. Mood feeds into the simulation in two places. Each colonist's reaction comes back with a mood (positive, negative, neutral, anxious, defiant, hopeful or resigned) and an intensity. Both go into that colonist's memory. The next Event Director prompt gets a summary of the turn's moods, so a scared colony sees different events than a hopeful one. Aria's Extraversion of 0.85 puts the lead-from-the-front cue in her prompt. Dietrich's 0.30 sits right on the threshold, so his prompt has no extraversion cue, and his rationale reads measured. On the next turn, the Event Director reads each colony's state and mood summary to pick events. In one run on this seed, that gave Aria a solar storm and Dietrich a suspicion of perchlorate contamination at turn two.

<div id="cognitive-memory-the-pipeline" class="scroll-mt-24"></div>

## What a colonist remembers

The colonists use Paracosm’s own memory during a run. A reaction can become a memory, and older experiences can be condensed into a belief that shows up in the next prompt. The AgentOS code below is useful if you’re comparing that setup with the full GMI runtime.

Memory is where personality and mood become durable. In AgentOS that is the cognitive memory manager ([CognitiveMemoryManager.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/memory/CognitiveMemoryManager.ts)), which ties together encoding, decay, working memory, the store and prompt assembly, plus observer, reflector, graph, prospective-memory and consolidation modules that switch on when configured. A GMI with memory on runs this pipeline:

```mermaid
flowchart TD
    A[Input: user msg / tool output / system event] --> B[Observer]
    B --> C[Encoder: HEXACO weights + Yerkes-Dodson arousal]
    C --> D{Intensity > 0.8?}
    D -->|yes| E[Flashbulb: strength 2.0x, stability 5.0x]
    D -->|no| F[Standard encoding]
    E --> G[Memory Store]
    F --> G
    G --> H[Graph: spreading activation]
    G --> I[Ebbinghaus decay]
    H --> J[Retrieval: query + mood]
    I --> J
    J --> K[Prompt Assembler, token budget]
    K --> L[LLM call]
    L --> M[Reflector: consolidate > 40k tokens]
    M --> G
```

**Encoding depends on personality.** `computeEncodingStrength` in [EncodingModel.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/memory/core/encoding/EncodingModel.ts) combines HEXACO-derived attention weights with a Yerkes-Dodson arousal multiplier, a mood-congruence boost, and flashbulb detection. With different traits and moods, the same input leaves different memory traces. A model of human memory has to account for those differences.

**Retrieval is graph-aware.** The memory store sits behind either [Graphology](https://graphology.github.io/) or a custom KnowledgeGraph backend. On a query, the system runs classical similarity retrieval over the store and walks the graph for [spreading activation](https://psycnet.apa.org/record/1972-10293-001), the mechanism Collins and Quillian (1969) described and Anderson's [ACT-R](http://act-r.psy.cmu.edu/) architecture formalized. A recent memory tagged "storm" pulls in older memories tagged the same way even when embedding similarity alone would not surface them. [Hebbian co-activation](https://en.wikipedia.org/wiki/Hebbian_theory) strengthens edges between co-retrieved nodes, so graph traversal improves the longer a session runs.

Memories weaken along an [Ebbinghaus](https://en.wikipedia.org/wiki/Forgetting_curve) curve. `DecayModel.ts` includes an interference function that the pipeline leaves unused. The store soft-deletes traces below 0.05 strength by default. Flashbulb memories get 5x stability, so a GMI could still recall a solar storm after the trace of an ordinary briefing had faded.

Paracosm's colonists don't run this pipeline. During a run, each colonist's memory is paracosm's own ([src/runtime/agents/agent-memory.ts](https://github.com/framerslab/paracosm/blob/master/src/runtime/agents/agent-memory.ts)), and it is plain arithmetic. After every turn the colonist's reaction becomes a short-term entry whose valence comes from the reaction's mood and whose salience is its intensity. Past fifteen entries, the five that score highest on salience and recency stay, and the rest fold into one-line beliefs per crisis category, positive, negative or mixed by how those reactions leaned. A stance per category moves with each outcome, and two colonists who reacted intensely with the same mood grow closer. The next turn's reaction prompt includes the latest beliefs, memories and strong stances, beside the colonist's HEXACO scores.

When Paracosm turns a colonist into a chat agent in [src/runtime/agents/chat-agents.ts](https://github.com/framerslab/paracosm/blob/master/src/runtime/agents/chat-agents.ts), it builds an AgentOS `agent()` with the colonist's HEXACO as `personality` and a SQLite memory store. After the run ends, Paracosm seeds the store with the turns' crises, department reports, decisions, outcomes, and the colonist's own reactions, each at importance 0.8. It adds one line per fellow colonist at 0.95 so a name in the question finds the right person. The agent runs on AgentOS's default runtime, which leaves trait-weighted encoding and mood out of its memory. A user asking "what happened during the storm" still gets a different reply from each colonist. Each answers in their own personality and draws on their own recorded reactions.

<div id="emergent-tool-forging-the-runtime-loop" class="scroll-mt-24"></div>

## How an agent writes a tool

Singh creates the dose calculator during turn three. Her request goes through `forge_tool`, defined in [ForgeToolMetaTool.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/emergent/ForgeToolMetaTool.ts), to the `EmergentCapabilityEngine` in [EmergentCapabilityEngine.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/emergent/EmergentCapabilityEngine.ts).

```mermaid
sequenceDiagram
    participant A as Department Agent
    participant F as forge_tool (meta)
    participant E as EmergentCapabilityEngine
    participant S as SandboxedToolForge (node:vm)
    participant J as EmergentJudge (LLM)
    participant R as ToolRegistry
    participant O as ToolOrchestrator

    A->>F: forge(name, schema, code, tests)
    F->>E: forge(request, {agentId, sessionId})
    E->>S: validateCode + run tests
    S-->>E: test results
    E->>J: reviewCreation(candidate)
    J-->>E: {approved, confidence, reasoning}
    alt approved
        E->>R: register(tool, tier='session')
        E-->>O: onToolForged callback
        O-->>A: tool callable next turn via call_forged_tool
    else rejected
        E-->>A: failure + judge reasoning
    end
```

There are two forge modes. **Compose mode** maps outputs to inputs to chain existing tools without running new code. **Sandbox mode** runs agent-written JavaScript on AgentOS's default executor, a [`node:vm`](https://nodejs.org/api/vm.html) context inside the host process. Node's documentation warns against relying on `node:vm` for security, and AgentOS marks the executor `isolates: false`. The context shares the host's heap, so AgentOS measures memory as a heap delta and leaves it uncapped. AgentOS also has a QuickJS executor behind two optional peer dependencies. It gives each call its own WebAssembly memory, capped at the call's budget. Paracosm uses the default executor. A forged tool starts with no permissions: Network, file and `crypto` access each need an explicit grant, and Paracosm gives none. Before any of the code runs, static validation in `SandboxedToolForge.validateCode` rejects known-dangerous patterns (`eval`, `Function`, `require`, dynamic `import`, `process`, `child_process`, destructive `fs.*`).

<details>
<summary>Sandbox timeouts, budget defaults, and permission grants</summary>

AgentOS defaults to a 5-second wall-clock limit (paracosm passes 10 seconds) and a 128 MB budget. When host permissions are enabled, explicit grants can allow `fetch` (optionally limited to listed domains), file reads (1 MB, inside configured roots), file writes and deletes, and `crypto` (hash and HMAC only).

</details>

Every forged tool in paracosm needs an input schema, an output schema, and at least two test cases. AgentOS's `forge_tool` declares what a request looks like on the meta-tool itself (see `inputSchema` in [ForgeToolMetaTool.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/emergent/ForgeToolMetaTool.ts)). Before the judge sees the request, paracosm's `wrapForgeTool` rejects it if a schema declares no properties or the request includes fewer than two test cases. The model has to describe the tool as well as write it. When AgentOS asks the model for a structured payload, [api/generateObject.ts](https://github.com/framerslab/agentos/blob/master/src/api/generateObject.ts) validates it with a [Zod](https://zod.dev/) schema. If the model returns invalid JSON, AgentOS adds the validation error to the conversation and retries so the model can correct it. The engine runs the declared tests. A function can match its schema and still get the arithmetic wrong. The judge can approve a plausible implementation even when a test expectation differs from the output.

On judge approval the tool registers at the `session` tier, under paracosm's 50-tool ceiling per run. The engine's optional `onToolForged` callback fires at the same moment, and paracosm uses it to put the new tool's executable into the shared map `call_forged_tool` reads. In Paracosm this happens inside the same turn, which is why Dr. Singh's calculator is callable by the Chief Engineer on the next department analysis. After five uses with a success rate of at least 0.8, the promotion panel runs. On panel approval, the tool moves to the `agent` tier, which outlives the session when the registry has a storage adapter. Paracosm gives it none, so a run's tools end with the run.

<div id="the-reuse-economy-call_forged_tool" class="scroll-mt-24"></div>

### Calling a tool another department wrote

`forge_tool` is only half the loop. The other half is `call_forged_tool`, a meta-tool that lets a department in a later turn execute an already-approved forge on new inputs. A reused tool skips the forge and the judge review. It still runs in the same `node:vm` context with the same time limit. A dose calculator approved on turn three returns a fresh number on turn four when the situation calls for it.

The machinery is small. The `onToolForged` callback pushes every approved tool's executable into a shared `Map<string, ITool>`. The `call_forged_tool` meta-tool closes over that map and dispatches by name. Every department sees an ALREADY-FORGED TOOLS block in its system context listing the current session inventory with last outputs, and the HEXACO-aware system prompt tells each profile when to reach for reuse versus when to forge fresh.

In a live six-turn run on the default seed, each colony produced three unique tools. Aria reused forged tools ten times and Dietrich seven. One of Dietrich's forges failed the judge's review outright.

| Commander (seed `950`, 6 turns) | Conscientiousness | Unique tools forged | Failed judge review | Reforges | Reuses (`call_forged_tool`) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Aria Chen (The Visionary) | 0.35 | 3 | 0 | 0 | 10 |
| Dietrich Voss (The Engineer) | 0.97 | 3 | 1 | 3 | 7 |

Creating a new function costs a judge call and a test run. Using `call_forged_tool` again skips that review. The dashboard lists the judge cost separately. With one pair of colonies we can count the calls, but we can’t say whose analysis was better.

### Do skills auto-pick up forged tools?

Within a process and session, yes, via the `onToolForged` callback plus `call_forged_tool`. The tool is immediately callable by every agent sharing that orchestrator for the rest of the run.

Carrying a tool across processes and sessions takes an explicit, one-way export. The `SkillExporter` in [cognition/emergent/SkillExporter.ts](https://github.com/framerslab/agentos/blob/master/src/cognition/emergent/SkillExporter.ts) writes a promoted `EmergentTool` to a directory with SKILL.md and CAPABILITY.yaml. AgentOS's `SkillLoader` and capability manifest scanner read that format, so a later process can find the export alongside hand-authored skills. The export describes the tool and leaves out a sandboxed tool's source. To run it again, the tool has to be re-forged or its source supplied separately. A tool can ship as a maintained capability in an extension package. The curated packages live in [agentos-extensions](https://github.com/framerslab/agentos-extensions). Agents can forge tools automatically to solve new problems during a session. Humans can review the exports and decide which tools persist across processes. The judge's full prompt and two of its verdicts from a real run are in the launch post's [What the judge actually checks](/blog/paracosm-launch#what-the-judge-actually-checks).

<div id="cost-safety-demo-caps-byo-keys-abort-gates" class="scroll-mt-24"></div>

## What limits a run in the hosted demo

Paracosm ships as open source and is hosted at [paracosm.agentos.sh](https://paracosm.agentos.sh) for public access. A visitor who opens the site and clicks Run burns LLM credits. Keeping that footprint predictable takes three guards wired into the runtime.

**Hosted demo limits.** When the host sets `PARACOSM_HOSTED_DEMO=true`, every request without a session API key uses the host's credentials. The server caps those requests at 6 turns, with a smaller colony and fewer departments, and runs them on paracosm's economy models. In the dashboard's Settings panel, the Turns and Population inputs lock with a `demo:N` label. With a personal provider key configured, the user can edit both fields. Changing the turn cap takes an environment variable and a restart, with no code push. The server applies the same caps regardless of what the request sends.

| Demo setting | Hosted cap / model |
| --- | --- |
| Turns | 6 (`PARACOSM_DEMO_MAX_TURNS`) |
| Population & departments | 30 colonists, 3 active departments |
| OpenAI models | `gpt-5.4-mini` (departments & judge), `gpt-5.4-nano` (other calls) |
| Anthropic model | `claude-haiku-4-5` |

**Per-IP rate limit, persistent.** One simulation per IP per day for demo-mode requests (the `RATE_LIMIT` default), tracked in a JSON file that survives pm2 restarts. The host's keys pay for at most one demo run per distinct IP a day. Users who want more runs paste their own key and bypass the limit entirely.

**When the last client disconnects.** When all SSE clients stay disconnected through a 30-second grace period, the server triggers an AbortController. The runtime checks it at every major call site, including the Event Director, each department's parallel fan-out, the commander decision, the reaction step, and the Turn 0 promotions. At most one in-flight LLM call completes after the abort fires. The rest of the turn stops with a `sim_aborted` SSE event. When the user returns, the dashboard shows an "Unfinished" badge and the partial results are still there. An abandoned demo run stops making new LLM calls 30 seconds after its last tab closes.

The dashboard's cost modal shows the full run breakdown by stage (director, commander, departments, judge, reactions). Forging a new tool adds a judge call to the breakdown. Reusing a tool saves that call and its cost.

<div id="case-study-how-turn-two-diverges" class="scroll-mt-24"></div>

## What changed on turn two

Turn one opens the same way for Aria and Dietrich. Both face the Landfall milestone, their first decision about a permanent settlement. The Event Director returns a milestone payload before the kernel advances. Both commanders choose Arcadia Planitia, the safer plain, over the mineral-rich canyon rim.

On turn two, the Event Director is free to pick an event beyond the opening milestone. It reads the colony metrics, the turn-one event and the commander's decision, a summary of every colonist's reaction, the tools already forged and their latest outputs, and topics from the seed's research packet. It picks a different event for each colony.

Aria draws a solar storm. Her chief engineer writes a shielding compliance scorer, and her chief medical officer writes a solar storm radiation risk index. Aria's high Openness cues her to explore unfamiliar options, and leader pull had already nudged her department heads toward that profile over the first turn.

Dietrich draws a possible perchlorate contamination. His high-Conscientiousness profile gives the Director a cue to pick events that test procedures and expose gaps when the crew has to improvise. His department heads use the same tool specifications as Aria's and work to a higher bar for evidence. In the six-turn run, one of Dietrich's forges failed the judge's review and had to be redone. His reports read tighter and more cautious, and the extra reviews raised his API spend.

By turn three, the colonies have different tool inventories. By turn six, they have different survivor counts, and the promoted colonists' HEXACO traits have shifted in different ways. After both runs finish, open a colonist's chat panel in each colony. A colonist who started with the same HEXACO profile can answer from two different sets of records. On Aria's side, those include the solar storm, her decisions, and the colonist's own reactions. On Dietrich's side, they include the contamination scare, his decisions, and that colonist's reactions.

The dashboard's colony visualization clusters survivors into family pods, floats featured colonists into a top row with their HEXACO badges, and lays out a ghost layer for the deceased so attrition reads as the visible field of pod outlines thinning over turns. Click any tile to open the drilldown: HEXACO radar with the colony mean overlaid, mood trajectory across turns annotated with crisis titles, family tree with clickable spouse and children thumbnails, reaction quotes per turn, chat handoff straight into the Chat tab pre-selected. Forge events tint by leader side, so at a glance which column invented a tool on which turn is obvious without reading any text.

## Deaths have causes

The Paracosm kernel simulates six independent causes of death and records what killed each colonist. Radiation cancer can kill colonists over 30 once their cumulative exposure passes 1000 mSv, and the risk rises with further exposure.

| Cause of death | Gate and scaling rule |
| --- | --- |
| Natural causes | Age over 60; probability rises in age steps |
| Radiation cancer | Age over 30 and cumulative exposure above 1000 mSv (higher steps above 2000 and 3500 mSv) |
| Starvation | Food reserves below 1 month; shared across the colony |
| Despair | Psychological score below 0.2; weighted by Emotionality |
| Fatal fracture | Mars-born crew over 40 with bone density below 60% |
| Accident | Small baseline rate (`0.003 * timeDelta`), weighted by department hazard |

The event stream records the cause of every death as a string. The stats bar's DEATHS pill shows both leaders' counts, then their top causes, with leader A's causes before the slash (`(3 radiation · 2 accident · 1 despair / 5 age)`). At the end of the run, the verdict LLM sees the breakdown for each leader and writes about how their crew died. A Visionary who loses crew to accidents gets a different verdict from an Engineer who loses crew to despair. Couples have children more often than unpartnered pairs, and conditions clear at different rates depending on severity. The run artifact keeps the cause of every death, so the two colonies can be compared in code.

<details>
<summary>Partnership and birth coefficients</summary>

During progression, unpartnered adults can pair up if their affinity (HEXACO similarity, discounted for the age gap) clears `0.4`, which happens more often when morale is above `0.35`. Partners have children at three times the base birth rate (capped at `0.6` a turn), while unpartnered pairs have children at three tenths of the base rate.

</details>

## Reproduce this yourself

Set `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` in your environment. This example starts a fresh pair. The values below describe the two commanders we want to compare. A new model call can produce different events and decisions.

```bash
npm install paracosm
```

```ts
import { WorldModel, marsScenario } from 'paracosm';
import { getSwarm, swarmFamilyTree } from 'paracosm/swarm';

const wm = WorldModel.fromScenario(marsScenario); // bundled preset

const dietrich = await wm.simulate({
  actor: {
    name: 'Dietrich Voss',
    archetype: 'The Engineer', // high Conscientiousness, low Openness
    unit: 'Colony Alpha',
    hexaco: { openness: 0.25, conscientiousness: 0.97, extraversion: 0.30, agreeableness: 0.60, emotionality: 0.70, honestyHumility: 0.90 },
    instructions: '',
  },
  maxTurns: 6,
  seed: 950,
});

const aria = await wm.simulate({
  actor: {
    name: 'Aria Chen',
    archetype: 'The Visionary', // high Openness, low Conscientiousness
    unit: 'Colony Alpha',
    hexaco: { openness: 0.95, conscientiousness: 0.35, extraversion: 0.85, agreeableness: 0.55, emotionality: 0.3, honestyHumility: 0.65 },
    instructions: '',
  },
  maxTurns: 6,
  seed: 950, // SAME seed
});

// Both runs start with the same roster and seed. Model outputs can vary.
console.log('Dietrich final:', dietrich.finalState?.metrics, getSwarm(dietrich)?.population);
console.log('Aria final:', aria.finalState?.metrics, getSwarm(aria)?.population);
console.log('Aria family tree:', swarmFamilyTree(aria));
```

The run artifact records the decisions, forged tools, and causes of death for each turn, so you can compare them in code. In the dashboard, the Compare modal highlights who's "alive in Dietrich's colony but not Aria's" and whose mood changed differently across the two runs.

## FAQ

**Is Mars Genesis the only scenario?** No. Mars Genesis is the *reference* scenario shipped with paracosm. The same kernel runs any scenario you can express in the five-bag JSON shape (`metrics`, `capacities`, `statuses`, `politics`, `environment`).

**Why HEXACO?** It gives Honesty-Humility its own axis. Our two commanders differed on several traits, so we can’t isolate the effect of that one.

With the same seed and colony state, the kernel produces the same death rolls, causes, and names in the same order. The artifact records the cause the kernel assigns to each death (natural / radiation / accident / starvation / despair / fatal fracture). The LLM calls run outside the seed, so even two runs with the same leader can diverge if a decision comes out differently. In the Compare modal, you can trace changes in the kernel's results back through the decisions it received.

**If it's deterministic, isn't it just probability rolls dressed up?** Partly. Three rolls run in the background. They cover natural mortality past 60, the role-weighted accident rate (0.003 per year of the turn at base), and the odds of promotion from junior to senior. Older colonists can die of natural causes however the colony is doing. Engineers do more EVAs than governance staff regardless of who's in command. The workforce ages. The other causes of death (starvation, despair, radiation cancer, fatal fracture) depend on conditions created by earlier LLM decisions. Starvation requires `foodMonthsReserve < 1.0`, which takes multiple resource-event failures or aggressive forge spending that drains power from hydroponics. Despair requires `psychScore < 0.2`. A colonist can get there through grief cascades after earlier named deaths, isolation, or a department report's `featuredAgentUpdates` lowering a featured colonist's psych score. The colony's state sets the odds. The roll picks which named colonist dies. The launch post's [Deterministic doesn't mean scripted](/blog/paracosm-launch#deterministic-doesnt-mean-scripted) section goes into more detail.

**Why doesn't the kernel pick the victim that fits the story?** The kernel never asks an LLM a question. LLMs reach kernel state only through typed JSON contracts. Those carry decisions and their effects, plus a department report's `featuredAgentUpdates`, which set a featured colonist's psych score and conditions mid-turn. Deaths happen only during the kernel's between-turn progression, and no contract carries a death. That lets `WorldModel.replay` rerun and check a run's kernel transitions. It also keeps the kernel from singling out the engineer who chose the bypass just because that death would fit the story. Paracosm goes with "100 cells get statistical agency conditioned on state". Bottom-up sims ([MiroFish](https://github.com/666ghj/MiroFish) on [OASIS](https://github.com/camel-ai/oasis), [Stanford Generative Agents](https://arxiv.org/abs/2304.03442)) take the other approach, "every cell gets individual narrative agency, with an LLM call of its own." They answer different questions.

**Can I run more than two commanders?** Yes. `wm.batch({ actors: [...], turns: 6, seed: 950 })` runs N leaders against one world and returns a batch manifest. The dashboard renders an N-column timeline.

**How much does a run cost?** It depends on the provider, the models and how many tools get forged. The dashboard shows what each stage costs as the run goes, and the hosted demo uses paracosm's economy models. Forging a new tool takes a proposal and a judge call. Reusing one takes a tool call during the department's own turn.

**What's "leader-pull" and how is it different from prompting?** At each turn boundary, the kernel nudges department heads' HEXACO trait vectors toward their commander's profile. It uses those numbers to bias later decisions, and the changes carry across turns. A trait written only into the prompt would keep the same value on every turn.

**Can I see the full artifact?** Yes. Every run writes a `RunArtifact` JSON object with the scenario, leader, seed, turns, decisions, forges, judge verdicts, mortality events, citations, and cost. The dashboard renders it. The schema is exported via Zod and can be re-exported as JSON Schema for non-TypeScript consumers.

## Run your own

Paracosm ships as an npm package. The engine, compiler, dashboard, and the two built-in scenarios (Mars Genesis and Lunar Outpost) come with the install:

```bash
npm install paracosm
```

A scenario is a JSON file. You define departments (the specialist AI agents that will analyze each crisis), metrics (what gets tracked), labels (domain vocabulary), and setup defaults. The compiler turns that JSON into a runnable scenario by generating its hooks with LLM calls, and caches the result to disk, so a scenario compiles once.

```typescript
import { readFile } from 'node:fs/promises';
import { WorldModel, compileScenario } from 'paracosm';

const worldJson = JSON.parse(await readFile('./my-world.json', 'utf8')); // your scenario JSON
const scenario = await compileScenario(worldJson, {
  provider: 'anthropic',
  model: 'claude-sonnet-5-5',
});
const wm = WorldModel.fromScenario(scenario);

const visionary = {
  name: 'Captain Okafor',
  archetype: 'The Innovator',
  unit: 'Station Beta',
  hexaco: { openness: 0.9, conscientiousness: 0.4, extraversion: 0.8, agreeableness: 0.5, emotionality: 0.3, honestyHumility: 0.6 },
  instructions: 'You lead by experimentation. Push boundaries.',
};
const engineer = {
  name: 'Captain Reyes',
  archetype: 'The Pragmatist',
  unit: 'Station Alpha',
  hexaco: { openness: 0.4, conscientiousness: 0.9, extraversion: 0.3, agreeableness: 0.6, emotionality: 0.5, honestyHumility: 0.8 },
  instructions: 'You lead by protocol. Safety margins first.',
};

const results = await Promise.all(
  [visionary, engineer].map((actor) =>
    wm.simulate({ actor, maxTurns: 8, seed: 42 })
  )
);
```

Each `simulate()` call returns a `RunArtifact` (its Zod schema is exported from `paracosm/schema`) with cost, forged tools, citations, final state, and the per-turn decision log. The dashboard renders two artifacts side-by-side. `simulate()` takes one actor per call, so the same `Promise.all` sweeps ten or twenty leaders if you want.

For the no-code path, [paracosm.agentos.sh/sim](https://paracosm.agentos.sh/sim) runs the same engine from the browser with a one-click Mars Genesis demo, under the demo caps above unless you paste your own key.

<div id="comparison-mars-genesis-vs-mirofish" class="scroll-mt-24"></div>

## Mars Genesis and MiroFish

Two open-source multi-agent simulation frameworks shipped in early 2026. Both descend from the [Generative Agents](https://arxiv.org/abs/2304.03442) lineage (Park et al., Stanford 2023). They answer different questions.

[**MiroFish**](https://github.com/666ghj/MiroFish) is a prediction engine. The user uploads a real-world seed (a news article, a policy draft, a financial signal). MiroFish extracts entities into a [Zep Cloud](https://www.getzep.com/) knowledge graph, generates MBTI-style agent profiles from each entity, and runs a Twitter / Reddit simulation on [OASIS](https://github.com/camel-ai/oasis) with up to a million agents. The graph serves as the source of truth, and the agents update it as the simulation runs. Afterward, a ReportAgent uses retrieval tools to query the graph and turn what it finds into a structured prediction report. What emerges is social behavior like information cascades, opinion polarization, and herd behavior.

**Mars Genesis** starts two commanders with continuous HEXACO trait vectors on the same seed and runs each colony through six turns. The deterministic kernel uses a [Mulberry32 PRNG](https://github.com/framerslab/paracosm/blob/master/src/engine/core/rng.ts) and keeps the colony's population, deaths, resource production, and career progression. AI agents generate crises, analyze them, forge tools, and make decisions. The kernel applies those decisions as bounded numerical changes. Tools stay available for the session, and personality drift accumulates across turns. By turn six, the colony's state reflects the decisions made during the run.

| Dimension | MiroFish | Mars Genesis |
|---|---|---|
| Owns truth | Knowledge graph | Deterministic kernel |
| Personality model | MBTI (categorical, static) | HEXACO (continuous, drift each turn) |
| Agent scale | Thousands to millions | ~107 on turn one, up to 37 from turn two (commander + 5 departments + director + colonists) |
| Determinism | Stochastic | Seeded kernel + stochastic agents |
| Output | Prediction reports | Side-by-side civilization comparison |
| Stack | Python + Vue + Flask + Docker, file-system IPC | TypeScript single-process, in-process SSE streaming |
| Emergence mechanism | Social dynamics on a platform replica | Tool forging + personality drift + crisis generation |

Both frameworks are open source. MiroFish starts from a real-world document and queries the resulting knowledge graph to write a prediction report. Mars Genesis keeps the model calls separate from the kernel, so we can hold the seed constant and trace how different decisions changed the recorded colony state.

## What to read next

- [Paracosm launch post](/blog/paracosm-launch). The long-form essay on counterfactual world simulation as a category, plus the engine reference.
- [Announcing AgentOS](/blog/announcing-agentos). The runtime underneath.

Paracosm and AgentOS are open source. Mars Genesis comes with `npm install paracosm`, and you can run the one-click demo at [paracosm.agentos.sh](https://paracosm.agentos.sh).

When we compare runs from the same seed, we can follow what the commanders decided, what the colonists remembered, and which tools the departments wrote or called again. In Voss's colony, the storm left a projected dose in the chief medical officer's turn-three report. On turn four, every department could use her calculator.
