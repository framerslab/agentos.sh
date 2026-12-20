---
title: "Why I built Paracosm to replay AI decisions"
date: "2026-05-05"
updated: "2026-12-20"
featured: true
excerpt: "Two characters in a game on wilds.ai locked themselves in a vault to get away from me. I wanted a simulation where I could follow both sides of a decision."
author: "Johnny Dunn"
category: "Engineering"
audience: "general"
image: "/img/blog/paracosm/sim-poster.jpg"
heroBrand: "Paracosm"
keywords: "Paracosm, AI simulation, world model, agent decisions, AgentOS, wilds.ai"
---

Less than 15 minutes into *Dead Air*, I’d managed to make the only two people I knew in the world lock themselves in a vault to get away from me.

I was trying to break a game on [wilds.ai](https://wilds.ai), the roleplaying platform I work on.

I wrote the seed prompt for *Dead Air*, and Opus generated the NPCs, objectives, environments, and lore. Every run starts from that same setting. You play a radio host looking for survivors in a post-apocalyptic world. The idea is to get their stories on the air and keep a little art going while everything else falls apart.

I wanted to mix interactive journaling in the vein of [Thousand Year Old Vampire](https://thousandyearoldvampire.com/) with a roleplaying game that had combat, survival mechanics, and room for you to take the story wherever you could imagine. An LLM acts as the game director. It judges which actions are feasible and resolves them, roughly the job dice do in a DnD-style game.

I spawned in a desert where I could see for miles. The only people I'd found in the region were a hardened combat vet and the older woman traveling with him. There might have been others farther out, but these two were close enough to talk to.

I told the game director I wanted to attack. It warned me I could change the outcome of the game. I thought of [Fallout](https://fallout.bethesda.net/) and [Morrowind](https://elderscrolls.bethesda.net/en/morrowind), where you can get yourself locked out of a mission by killing the wrong NPC. I went ahead anyway.

The vet hurt me, told me to knock it off and let me live. I explained that my party had been attacked and I was a little on edge. They bought it. They offered to take me back to their camp for food and shelter.

Once we were inside a cavern, I wrote that I'd attack again while their guard was down. The game director gave me the advantage of surprise. The vet had no chance to fight back, but he had enough skill and luck to get himself and his companion through a vault door I hadn't seen and seal it behind them.

I couldn't get in, hear anything through the door, or make myself heard. I stuck with the bastard playthrough. I made threats, left booby traps around the vault, and waited while my hunger and thirst meters ticked away. Nobody came out. For all I knew, the two of them were starving too. The vault might also have led to rooms I couldn't see.

Outside the cavern, there was nobody in sight. I had no supplies, food, water, or way to get anywhere. If I'd kept playing, I'd probably have died unless I talked the game director into conjuring a rescue. I'd taken the easiest option twice and left myself with very little game to play. Each step made sense given the characters, the rules, and what we had on hand.

My best guess is that the vet took the risk of starving in the vault to get away from my sword. I was probably on a shorter clock outside, with what little I had left. We were both stuck with the consequences of the same fight. They might have found another exit or known how to reopen the door. I never found out.

What I wanted, at that point, was to leave my character standing outside the vault and go see what the hell the other two were doing in there.

That’s the sort of thing I wanted to be able to inspect with [Paracosm](https://github.com/framerslab/paracosm). You describe a scenario in plain English. Paracosm turns it into a world with people, resources and rules for how they change. The models decide what to do each turn. The engine records their decisions and applies the rules. You can replay that record or fork the world and ask the models to decide again.

I built [Paracosm](https://paracosm.agentos.sh) on [AgentOS](https://github.com/framerslab/agentos). You can [run two Mars Genesis commanders side by side](https://paracosm.agentos.sh/sim) or install the Apache-2.0 package with `npm install paracosm`.

![Aria Chen and Dietrich Voss face the Landfall event in two Mars Genesis runs with the same seed.](/img/blog/paracosm/sim-poster.jpg)

A chat can carry a story forward. I wanted a simulation I could stop, fork, and inspect after the fact. That puts Paracosm on one side of a split in how people use the term "world model."

## Two world models, one word

The [2025 ACM survey on world models](https://dl.acm.org/doi/full/10.1145/3746449) distinguishes between understanding a world and predicting what it’ll do next. To work out what happened behind that door I’d want a little of both.

**Understanding-world models** lay out possible actions so an agent can decide what to do. This is the older meaning of the term, from [Ha and Schmidhuber's 2018 paper](https://arxiv.org/abs/1803.10122), which gave the field its name. The agent uses an internal simulator to imagine future states before it acts. The simulation can run without pixels or video. There are three working branches, and popular discussions keep overlooking the first two.

- **Learned latent-dynamics models.** Hafner et al's [Dreamer line](https://danijar.com/project/dreamer/) (V1 2019, V2 2020, V3 2023) predicts dynamics in a learned latent space and trains policies inside the dream rollouts. DeepMind's MuZero (Schrittwieser et al 2020) applies the same idea to chess, shogi, Go, and Atari with a learned model that needs no hand-coded rules. Yann LeCun's JEPA family (I-JEPA 2023, V-JEPA 2024, V-JEPA 2 2025) is explicitly anti-pixel. The argument is that reconstructing pixels is "wasteful" and that predictions should capture meaning. LeCun's 2022 position paper *A Path Towards Autonomous Machine Intelligence* is the canonical statement. AMI Labs carries on that work. These approaches leave out pixel and video generation.
- **Physics-based simulators.** [MuJoCo](https://mujoco.org/) (Todorov et al, open-sourced by DeepMind 2021), Brax (Google's JAX-based differentiable physics, 2021), NVIDIA's Isaac Sim / Isaac Lab / Isaac Gym stack, [Genesis](https://genesis-world.readthedocs.io/en/latest/user_guide/overview/why_a_new_simulator.html) (2024-2025, claiming 10-80× speedup over predecessors), DiffTaichi, Sanchez-Gonzalez et al's Graph Network Simulators at DeepMind. The [*Review of Nine Physics Engines for Reinforcement Learning*](https://arxiv.org/html/2407.08590v1) treats these as the substrate for training agent policies. By the strict definition (deterministic, queryable, replayable, action-conditional) these are world models. The robotics community just wasn't labeling them as such publicly until the 2024 generative-video wave forced the field to define its terms.
- **Structured / LLM-based.** This is the newest branch. Paracosm uses typed JSON state, an LLM for reasoning, a deterministic kernel, and a queryable artifact. The open-source category is small enough to name every notable project. [AgentSociety](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5954414), [WarAgent](https://github.com/agiresearch/WarAgent), and [Stanford Generative Agents](https://arxiv.org/abs/2304.03442) sit at the population end. [Concordia](https://arxiv.org/abs/2312.03664) sits at the narrative end, and Paracosm at the directed-swarm end.

**Predicting-future models** generate perceptual continuations. This is the newer meaning, the one OpenAI's marketing introduced in February 2024 with [Sora](https://openai.com/sora) and the technical report's "Video generation models as world simulators" framing. Output is pixels. Google DeepMind's [Genie 3](https://deepmind.google/discover/blog/genie-3/) (2025) is closer to a real world model than Sora because it's keyboard-interactive and rolls forward conditional on input. Fei-Fei Li's [World Labs Marble](https://techcrunch.com/2025/11/12/fei-fei-lis-world-labs-speeds-up-the-world-model-race-with-marble-its-first-commercial-product/) generates persistent 3D scenes you can edit. These tools are evaluated on visual fidelity and physical plausibility.

Say you’re watching a video of a truck three lanes over. What are the odds the driver’s about to merge? The video gives you a few things to go on. It doesn’t give you a driver whose next move you can query. [Yann LeCun](https://x.com/ylecun/status/1763354534246592770) and the authors of [a survey on Sora and world models](https://arxiv.org/html/2405.03520v1) get at different parts of that distinction.

If you’re interested in where the definitions part company, I’d start with [*Critiques of World Models*](https://arxiv.org/abs/2507.05169). The surveys on [embodied AI](https://arxiv.org/html/2510.16732v1) and [robot learning](https://arxiv.org/html/2605.00080v1) get into what a model has to predict when a machine can act on the world.

<img src="/img/diagrams/paracosm-world-model-split.svg" alt="Two paths the term 'world model' has taken: understanding-world (latent dynamics, physics simulation, structured/LLM) vs predicting-future (generative video)." style="width:100%;border-radius:8px;margin:1.5rem 0;" />

*People watch pixels. Agents reason over typed state. Both have their uses, and they mostly serve different customers.*

Paracosm uses structured state and LLMs to model what's happening in a world. The engine generates a typed scenario contract, a deterministic kernel, events based on research and coordinated by an LLM-as-judge, and responses from AI agents. Optional HEXACO personality vectors or specific directives shape what those agents, called `actors`, decide to do and how they lead the subagents and swarms that get spawned. The engine returns JSON without generating pixels or video. The output can be reproduced, forked, replayed, and compared across actors (leader agents).

Language is what gives rise to legible thinking (Sapir and Whorf), though it may not always involve text and words as we and LLMs know of it.

If you want an agent to imagine a future state and a human to learn from it, both need to be able to read what the agent imagined. Pixels can't serve that purpose. Typed JSON with named departments, decision logs, and citations can. World models that predict future states will matter for embodied robotics, animation, and film. Researchers in the latent and physics lineages have been building world models for years. Paracosm belongs to the newest lineage, structured / LLM. It bolts LLM reasoning onto a deterministic kernel that does for abstract scenarios what MuJoCo does for physics. These categories solve different problems, and their markets can reinforce each other.

<aside style="border:1px solid var(--color-border-subtle); border-left:3px solid transparent; border-image:linear-gradient(180deg, hsl(180, 95%, 60%), hsl(270, 85%, 65%)) 1; border-radius:12px; padding:1.5rem 1.75rem; margin:2.5rem 0; background:var(--color-background-secondary); box-shadow:0 1px 3px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.06);">

**Paracosm, in one card.**

**paracosm** *(n.)* A detailed, persistent imaginary world invented and developed in private, often beginning in childhood, with its own geography, history, languages, and inhabitants. The Brontë siblings had Angria and Gondal, C.S. and Warren Lewis had Boxen, and Hartley Coleridge had Ejuxria. British researcher Robert Silvey coined the term for the phenomenon.

This engine builds one for AI agents to inhabit. Give it a brief, document, or URL and it compiles a typed, deterministic, forkable world. It runs N AI actors through that world from the same seed. Every run returns a Zod-validated `RunArtifact` with every event, decision, forged tool, citation, and divergence. Apache-2.0. Built on AgentOS.

- **Input.** Plain English brief, document, URL, or hand-written `ScenarioPackage` JSON.
- **World.** Five typed bags (`metrics`, `capacities`, `statuses`, `politics`, `environment`), a deterministic Mulberry32-seeded kernel, and seven LLM-generated runtime hooks per scenario.
- **Actors.** AI commanders with measurable HEXACO personality vectors. They can also use any registered trait model (`ai-agent` or a custom model). With the same seed, actors with opposing traits get different outcomes.
- **Tools.** Specialists forge new JavaScript functions at runtime, describe the inputs and outputs with JSON Schema, and run the functions in a `node:vm` context with a wall-clock timeout. An LLM judge approves the functions. Reusing one costs tens of tokens.
- **Output.** A `RunArtifact` holds the record of a run. You can inspect it as JSON or fork a saved turn. Asking a model to make the decision again can give you a different answer.

`npm install paracosm` · [paracosm.agentos.sh/sim](https://paracosm.agentos.sh/sim) · [`framerslab/paracosm`](https://github.com/framerslab/paracosm) · [API docs](https://paracosm.agentos.sh/docs)

</aside>

<div id="what-it-does-in-three-sentences" class="scroll-mt-24"></div>

## The inputs and the record of a run

<img src="/img/blog/paracosm/quickstart-prompt.png" alt="Paracosm Quickstart with a hurricane-evacuation prompt typed into the WRITE tab. The cost preview shows ~$0.70 for a 7-11 minute run; the loaded Mars Genesis scenario sits above as a one-click alternative." style="width:100%;border-radius:8px;margin:1.5rem 0;" />

*Quickstart's WRITE tab. Paste a brief, drop a PDF, or supply a URL. Below the textarea you'll see the cost preview, the actor count, and a one-click "run the loaded scenario" option that skips compiling from scratch.*

You give Paracosm a scenario in natural language: "a coastal mayor has thirty-six hours to evacuate before a hurricane," or a URL to an academic paper, or a JSON contract you wrote yourself. The engine compiles the scenario into a typed `ScenarioPackage` (departments, agents, events, starting state, ~ a hundred personality-typed cells, a deterministic kernel, seven LLM-generated runtime hooks), pulls research for its knowledge bundle from [Serper](https://serper.dev), [Tavily](https://tavily.com), [Firecrawl](https://www.firecrawl.dev), and [Brave](https://brave.com/search/api/) (all through AgentOS's `WebSearchService`, for whichever providers have a key), then runs N AI commanders with different traits through the same world from the same seed and gives you back a `RunArtifact` per commander. The artifact is a single JSON blob you can fork, replay, diff against another commander's run, drop into the dashboard's VIZ tab to watch divergence by department, or post-process in any analysis pipeline that reads JSON.

Paracosm can give each leader a HEXACO profile ([Ashton & Lee, 2007](https://doi.org/10.1177/1088868306294907)). The leader carries six continuous traits through the run: Honesty-Humility, Emotionality, Extraversion, Agreeableness, Conscientiousness, and Openness. Hold the other inputs fixed and change the leader's profile, and you can measure differences in how a colony develops, which treatment plans or evacuation orders get chosen, what happens to a business, or how a fantasy quest ends. You can also give leaders different directives, objectives, and areas of focus using plain language and weights, including in scenarios without human leaders.

Same world, same kernel, same seed, divergent events, divergent futures.

<img src="/img/diagrams/paracosm-divergence.svg" alt="Same Mars Genesis seed routed through two HEXACO profiles produces divergent trajectories and different final-state metrics: The Visionary ends with a wider toolbox and bolder population growth; The Engineer ends with fewer casualties, fewer tools, and a higher reuse ratio." style="width:100%;border-radius:8px;margin:1.5rem 0;" />

*In Mars Genesis on seed 950, the Visionary (high openness, low conscientiousness) and the Engineer (the inverse) start from identical state and end up with measurably different colonies. The gaps widen with each turn. By the end, population, casualty count, forged-tool count, and reuse ratio all differ.*

## Why a game designer wrote it

I'm a game designer as well as an applied AI engineer. I've spent enough hours in [Crusader Kings](https://www.paradoxinteractive.com/games/crusader-kings-iii/about), [RimWorld](https://rimworldgame.com/), and [Dwarf Fortress](https://www.bay12games.com/dwarves/) to know what keeps me watching. An overzealous knight murders the wrong courtier and ends an ironman run. A colonist quietly starves because your stockpile priorities were three steps out of date. A fortress collapses because of a cat. Game designers have been building structured, replayable simulations around decisions for forty years. The part I like is looking back through the run and seeing what a decision actually did.

I came across [MiroFish](https://github.com/666ghj/MiroFish), which uses [OASIS](https://github.com/camel-ai/oasis) from CAMEL-AI to run open-ended simulations on networks modeled on social media. It can run up to a million LLM-driven agents and report an aggregate prediction from their interactions.

I wanted to follow a single leader's decisions, the way I can in Crusader Kings. The leader makes a call, and a group of specialists and about 100 agents with their own personality profiles respond. The kernel applies the decision as a bounded numerical effect. Then I can compare runs and see where a leader's traits or goals changed a decision, and what the world threw at them afterward.

Paracosm is the lane between MiroFish (bottom-up emergent prediction at one-million-agent scale) and the academic structured world models (formal, hand-coded, no LLM). It is the LLM-driven, deterministic-kernel, top-down agent swarm with measurable divergence. Paracosm revolves around counterfactual analysis and digital twins, and as such can emulate and support simulation of any type of digital twin, human, event, or any object with action or motion.

## What those NPCs were doing in the vault

I have no idea. I was outside.

I could tell you why I thought the vet did it. He’d given me a second chance and I’d tried to kill him again. He had just enough time to get the two of them behind a door.

What I couldn’t do was switch to his side of the game. Were they looking for a way out? Had I just condemned all three of us to starve? For all I knew, nothing was happening in there at all.

That’s the distinction I care about when I say replay. I can read a record of the decisions the simulation actually made. If I fork the run just before the attack and change the vet’s temperament, I get a new set of decisions. That experiment can’t tell me what happened in the original game of *Dead Air*.

In Paracosm, I can save a turn, start from that snapshot with a different leader, and compare what happened in each run.

## How a turn runs

The turn loop is the only piece of Paracosm interesting at the engineering level. Everything else is plumbing.

<img src="/img/diagrams/paracosm-turn-flow.svg" alt="Per-turn 9-stage flow with two lanes: LLM stages (Event Director, Department Analysis, Commander Decision, Agent Reactions) and deterministic stages (Kernel Advance, Outcome, Effects, Memory, Personality Drift)." style="width:100%;border-radius:8px;margin:1.5rem 0;" />

*The seed fixes the engine’s random draws for the same inputs. The model calls can vary. Replaying recorded decisions and asking a model to make fresh ones give you different ways to inspect a turn.*

1. **State snapshot.** The kernel reads the current `ScenarioPackage` state, which consists of five JSON bags called `metrics`, `capacities`, `statuses`, `politics`, and `environment`. Those five bags define the API, with no hidden fields.
2. **Event generation.** The Event Director is an LLM that gets the state, the leader's HEXACO profile, and the topics in the scenario's research bundle. It proposes plausible events for the turn and tags each with research keywords. After the proposal, each event gets a packet of facts retrieved from the bundle using those keywords. With `liveSearch` on (it's off by default), an event the bundle barely covers gets a fresh search through AgentOS's `WebSearchService`. Firecrawl, Tavily, Serper and Brave run in parallel, and the service combines their results by reciprocal rank. DOI-linked citations carry through to the artifact. Without that research, the events drift toward LLM clichés.
3. **Specialist analyses.** Each specialist agent (economist, scientist, security officer) writes a short analysis given the events and the leader's profile. Specialists have personalities. They disagree.
4. **Tool forging.** If a specialist decides the next decision calls for a tool that doesn't exist yet, they write a plain JavaScript function (`function execute(input)`). TypeScript syntax gets rejected before the function runs. The specialist declares the input and output with JSON Schema, adds test cases, and submits the tool through AgentOS's `forge_tool`. One actual run forged `compute_resource_allocation_under_drought_constraint(state) → priorityList`.
5. **Sandbox execution.** AgentOS runs the test cases and every later call to an approved tool in its default executor, a `node:vm` context inside the host process. The wall-clock timeout defaults to 5 seconds in AgentOS, and paracosm sets it to 10. Node's own documentation warns against relying on `node:vm` for security, and AgentOS marks the executor `isolates: false`. The executor measures memory as a heap delta against the 128 MB budget paracosm passes in, with no cap on usage. Before execution, a static check always rejects `eval`, `Function`, `require`, `import`, `process` and `child_process`. It also rejects `fetch`, any `fs.` call and `crypto` unless the host grants them. Paracosm grants none of those, so a forged tool has no network, filesystem or crypto access.
6. **LLM judge.** A separate LLM call reviews each forged tool's source and test runs for safety (staying within what it was granted), correctness (every test case ran and each output fits the declared output schema), determinism, and boundedness. The judge is told to allow outputs that differ from the author's `expectedOutput`. A tool that passes both safety and correctness is approved for the decision context and added to an index where it can be found on later turns. A failure on either rejects the tool. Determinism and boundedness stay on the verdict as scores only. Reusing a tool through `call_forged_tool(name, args)` costs tens of tokens. A fresh forge costs the full set of LLM tokens for the proposal, body, test scaffolding, and judge. After turn three in a typical run, most decisions call at least one tool forged earlier, and the total run cost levels off.
7. **Decision.** The leader uses the events, analyses, and forged tools to decide what to do that turn. It records the option it picks, states the decision in one sentence, and lists the policy effects it applies. It gives its full reasoning in a one-paragraph rationale and says what trade-offs it expects and which metrics it'll watch next turn.
8. **Kernel apply.** The kernel applies the decision's effects. Resources move. Statuses change. Agents are promoted, demoted, or lost.
9. **Personality drift.** Three forces apply: **leader-pull** (a leader's traits influence the agents who report to them), **role-activation** (an agent's role nudges their traits over time, a security officer drifts toward Conscientiousness), **outcome-reinforcement** (success reinforces the traits that produced it). The commander drifts alongside the agents.
10. **Artifact append.** Everything from this turn is appended to the `RunArtifact`. Next turn begins.

The clever parts (research grounding, tool forging, personality drift) exist because the simulation without them tells boring stories.

<img src="/img/blog/paracosm/compare-view.png" alt="Paracosm Compare bundle modal: 'crow-village · 2 actors' header, total cost $0.52, mean run time 3m 8s, a trajectory overlay charting both runs, and two side-by-side leader cards — Dietrich Voss (The Engineer, $0.23, 187s) on the left and Aria Chen (The Visionary, $0.29, 189s) on the right." style="width:100%;border-radius:8px;margin:1.5rem 0;" />

*Compare bundle modal. Same scenario, same kernel, two leaders. The overlay normalizes a representative metric (population → morale → first-available) across both runs so you can see where they diverge at a glance. Each actor's card shows its artifacts. The Library tab fills this view from any saved bundle.*

## Why the events have citations

Grounded citations head off a problem that starts as soon as the prompt gets vague. Left without sources to ground it, an LLM falls back on the statistical center of its training data. Every hurricane scenario eventually gets the same storm surge and power loss, every Mars colony hits the same regolith and radiation problems, and every clinical-trial decision sounds like an average compliance committee meeting. Plausible, sure. You can also see it coming, which makes it useless for testing what would happen when a *specific* leader makes a *specific* decision under *specific* current conditions.

So at compile time an LLM reads the seed and picks search queries, and the engine sends each one to [Serper](https://serper.dev), [Tavily](https://tavily.com), [Firecrawl](https://www.firecrawl.dev), and [Brave](https://brave.com/search/api/) in parallel through AgentOS's `WebSearchService`, which drops duplicate URLs and near-duplicate snippets, fuses the providers' rankings, and hands back the results the engine writes into the scenario's research bundle. During the run, each event's research packet is recalled from that bundle by the event's keywords. With `liveSearch` on, an event the bundle covers thinly gets a fresh search on its keywords after the Director has proposed it, so the department analyses can work from literature newer than the model's training cutoff.

The citations go into the department prompts, so each specialist has actual literature to quote when it needs a number. Medical cites radiation studies on a Mars run. Engineering points to FEMA protocols in a coastal evacuation scenario. Communications cites AI Safety Institute statements for an AI-lab decision. Every specialist note in the resulting `RunArtifact` carries the citations its department used. If the model leaves them out, the engine attaches the top facts from the event's research packet. The artifact also lists every citation in the run once, so a researcher can check which sources informed each analysis. The commander's decision records its rationale and full reasoning, and draws on the department reports it read.

I spend the extra API calls because citations give me something to check. If a department attaches three sources, I can look them up and see whether they support its inference. An analysis without sources can sound just as plausible, so I read it as part of the simulation's story.

<div id="what-the-llm-actually-reads-each-turn" class="scroll-mt-24"></div>

## What the model reads on each turn

A turn can call a model to write an event, prepare department reports, make a commander’s decision, review a tool or get a reaction from a colonist. Several people can react to one event. I’ve included the prompt templates and their builders below.

### The Event Director

[`src/runtime/orchestrator/director.ts:142`](https://github.com/framerslab/paracosm/blob/master/src/runtime/orchestrator/director.ts#L142). Decides what happens this turn. Reads kernel state, the leader's HEXACO profile, recent decision history, the agent mood roll-up, the research-bundle topics. Returns one to three events with options.

```text
GENERATE EVENT FOR TURN {turn}, YEAR {time}

SIMULATION STATE:
- Commander: {actorName} ({archetype})
- Population: {alive} alive ({nativeBorn} native-born)
- Recent: +{recentBirths} births, -{recentDeaths} deaths
{stateLines}
{politicsLines}
- Tools forged so far: {toolsForged.length}

COMMANDER PERSONALITY (HEXACO):
O: 0.95 C: 0.35 E: 0.85
A: 0.55 Em: 0.30 HH: 0.65
{trajectoryCue}  // e.g. "openness rose 0.06 over 3 turns"

Use this profile to colour (not determine) the next event. A high-openness
commander should face events that reward novel responses and punish rigid
thinking. A high-conscientiousness commander should face events that reward
procedure and expose improvisation gaps. A high-emotionality commander should
face events that test how their human-impact weighting plays against the math.
Events are not rigged against the commander; they reflect the colony they
shaped. Two commanders with opposing profiles should diverge into genuinely
different pressures by turn 3.

DECISION HISTORY:
  Turn 1: "Landfall" (settlement) -> mixed: Picked Arcadia Planitia for safety...
  Turn 2: "Solar Storm" (radiation) -> success: Sheltered all surface crew...

TOOL INTELLIGENCE (what department agents computed last turn):
  [medical] radiation_dose_calculator: { exposureMSv: 47.3, threshold: 50 }
  [engineering] shielding_compliance: { compliant: true, marginCm: 4.1 }

AGENT MOOD: 65% focused, 22% anxious, 13% determined

KNOWLEDGE BUNDLE TOPICS (use these in researchKeywords for accurate citation
retrieval):
  - radiation shielding regolith
  - mars hab pressurization
  - perchlorate soil contamination
  ...

EVENT CATEGORY (MUST be exactly one of these — the scenario's effects map keys
to these and any other value bypasses metric updates):
  radiation, infrastructure, resource, social, governance, ...

CONSTRAINT: Do NOT use category "radiation" (used last turn). Pick a different
category.

Generate 1 to 3 events for this turn. Each event should feel like a consequence
of what happened before. Return JSON with an "events" array.
```

Two lines in there cost runs to get right.

Before `Use this profile to colour (not determine) the next event`, the Director rigged Visionary runs with events that favored high Openness ("a creative breakthrough opportunity arrives"). The Engineer got the reverse. The differences read like caricatures. That line kept the bias without rigging the runs.

`MUST be exactly one of these` for the category. Earlier said "prefer". Model picked "founding" and "legacy", which don't exist in the scenario's effects map, silently bypassing every metric update. Three runs of unchanged metrics over six turns before I traced it.

### The Department Analysis

[`src/runtime/orchestrator/departments.ts:17`](https://github.com/framerslab/paracosm/blob/master/src/runtime/orchestrator/departments.ts#L17). Every active department gets its own prompt. It opens with the department head's drift-adjusted HEXACO profile, followed by the behavioral cues. Openness always gets one of three cues about whether to forge or reuse. Each of the other five traits gets a cue only at a pole (above 0.7 or below 0.3). At Openness 0.45, the cue is the moderate one ("Prefer reusing when the existing tool fits; forge when a new angle would produce a materially different reading"). The cue for Openness 0.95 follows.

```text
Your high openness invites exploration. When this event involves any analysis
the current toolbox does not exactly cover, forge a new tool with a fresh
angle or composed logic. Default to forging; reuse only when an existing tool
produces EXACTLY the analysis you need unchanged.
```

One with Openness 0.20 reads the inverse:

```text
Your low openness favours proven methods. Trust the existing toolbox. Reuse
tools whenever their scope overlaps the current analysis. Forge a new tool
only when an existing one would clearly mislead you on this specific event.
```

The six axes can fire up to six cues per department head per turn. See [`departments.ts:38-94`](https://github.com/framerslab/paracosm/blob/master/src/runtime/orchestrator/departments.ts#L38-L94) for the full wording at each pole. An earlier version gave the model the high and low guidance for every axis every time and asked it to weight them. Department heads converged on the same forge counts across leaders. With cues tied to the poles, a department head in the middle of the HEXACO range gets just the moderate Openness cue, which fits that profile.

The full prompt also carries the prior-turn memory (`YOUR PREVIOUS ANALYSES`), the research-grounded canonical facts + counterpoints from the citation bundle, the current colony state line, and a domain-specific block from the scenario's `departmentPromptHook`.

### The Commander Decision

Prompt at [`orchestrator/index.ts:1598`](https://github.com/framerslab/paracosm/blob/master/src/runtime/orchestrator/index.ts#L1598-L1615), response schema at [`validators/commander.ts:14`](https://github.com/framerslab/paracosm/blob/master/src/runtime/validators/commander.ts#L14-L54). Commander gets the event, dept reports, forged toolbox, kernel state, and a five-step REASONING block to populate in the JSON response before choosing:

```text
TURN {turn} (Event {ei+1}/{total}) — {time}: {event.title}

{event.description}

{trajectoryCue}  // e.g. "Your traits have drifted: openness rose 0.06 over 3 turns"

DEPARTMENT REPORTS:
{summaries}     // each dept's analysis, recommended actions, forged tool outputs

ALREADY-FORGED TOOLS (reusable this turn):
  - radiation_dose_calculator [medical, turn 3]: latest output { exposureMSv: 47.3 }
  - shielding_compliance_scorer [engineering, turn 3]: { compliant: true }
  ...

State: Pop 28 | Morale 62% | Food 4.2mo
{optionText}    // the options from the event
{effectsText}   // available policy effects from dept reports

REASONING — populate the "reasoning" field of your JSON response BEFORE
committing to selectedOptionId. Numbered list, one point per line:
  (1) What does my personality profile push me toward on this call? Name the
      specific trait poles at play.
  (2) Do the department reports converge or conflict? If they conflict, which
      voice do I trust given my profile?
  (3) Which forged-tool outputs in the toolbox above directly inform this
      decision? Cite the numeric output if available.
  (4) What risk am I accepting vs refusing? My rationale must name the
      specific trade.
  (5) Final choice + one-line justification.

Then set selectedOptionId, decision, and rationale. The rationale compresses
the reasoning into a single paragraph for default UI display; the "reasoning"
field stores the full working.
```

The [prompting technique goes back to Wei et al.](https://arxiv.org/abs/2201.11903). I ask the model to fill in `reasoning` before it chooses a `selectedOptionId`. The Zod schema actually lists it after `selectedOptionId`, `decision` and `rationale` and defaults it to an empty string. [Turpin et al.](https://arxiv.org/abs/2305.04388) describe how a model can come up with a perfectly plausible explanation after picking an answer for some other reason. The order I ask for in a prompt can’t rule that out.

`reasoning` threads into the artifact. Dashboard renders it behind a "Show full analysis" expand on the decision card, so the audit covers which forged-tool output the commander cited, which dept they overrode, which trait pole they referenced.

The second CoT change is a **schema-guided retry**. The commander's call goes through paracosm's `sendAndValidate` ([`src/llm/sendAndValidate.ts`](https://github.com/framerslab/paracosm/blob/master/src/llm/sendAndValidate.ts)), which checks the response against the Zod schema. If validation fails, it sends the Zod errors as a new turn in the same commander session. The model gets another shot with its malformed reply still in context and its own validation errors to work from. It gets up to 3 attempts before the configured fallback kicks in. The one-shot calls (including the Director and the reactions) go through paracosm's `generateValidatedObject` ([`src/llm/generateValidatedObject.ts`](https://github.com/framerslab/paracosm/blob/master/src/llm/generateValidatedObject.ts)), a wrapper over AgentOS's [`generateObject`](https://github.com/framerslab/agentos/blob/master/src/api/generateObject.ts).

### The Reactions

[`agent-reactions.ts:82`](https://github.com/framerslab/paracosm/blob/master/src/runtime/agents/agent-reactions.ts#L82-L95) holds the system prompt, and [`buildBatchSituationContext`](https://github.com/framerslab/paracosm/blob/master/src/runtime/agents/agent-reactions.ts#L104) builds the block that changes each turn. This is the last LLM stage. It runs in parallel batches of 10 colonists per call. Turn 1 sends every living colonist, which takes 10 calls for a 100-agent colony. From turn 2, progressive reactions (on by default) send only the featured colonists, the department heads and up to six colonists from each affected department. The cap is 30 colonists, so at most 3 calls. Every call uses the same static system prompt.

```text
You are each of several colony members reacting to what just happened at your
settlement. Based on each person's personality, health, relationships, and
memories, give a short reaction in their voice.

Keep reactions real. No heroic speeches. People under stress say blunt, honest
things. Each person's reaction must sound distinctly like THAT person — their
personality, health, and memories should color their voice. Do NOT start any
reaction with "I can't believe".

OUTPUT FORMAT — you will receive a numbered list of agents preceded by a SHARED
SITUATION block. Return ONLY a JSON object matching this shape:
{
  "reactions": [
    {"agentId":"<id>","quote":"1-2 sentences in first person","mood":"positive|negative|neutral|anxious|defiant|hopeful|resigned","intensity":0.0-1.0},
    ...
  ]
}
```

I added `Do NOT start any reaction with "I can't believe"` after a run where all 30 colonists opened with "I can't believe". It sounded like a Greek chorus. The models I was using in 2025 reached for that line a lot. The instruction usually works, though the Visionary's colonists still sound like Hallmark cards sometimes. There's still some prompt tuning to do there.

The split is for prompt caching. The system block is marked as a cache breakpoint, and the context that changes each turn goes in the user prompt so the cached prefix stays the same. The default Anthropic setup gets no cache hit. The reaction system block and the schema instruction AgentOS `generateObject` appends add up to a few hundred tokens. Anthropic requires at least [4,096 tokens](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) to cache on `claude-haiku-4-5`, paracosm's default Anthropic reactions model. A turn's batches also go out together, and the cache entry only becomes available once the first response has begun.

<div id="hexaco-is-the-leverage" class="scroll-mt-24"></div>

## What I change between commanders

Six factors: Honesty-Humility, Emotionality, Extraversion, Agreeableness, Conscientiousness, Openness. Lee and Ashton introduced HEXACO in their 2007 *Personality and Social Psychology Review* paper ([doi:10.1177/1088868306294907](https://doi.org/10.1177/1088868306294907)) as a six-factor extension of the Big Five with Honesty-Humility split out as a separate axis because the data demanded it.

I use HEXACO to vary traits like Openness and Conscientiousness between commanders. In the Mars example I changed several traits at the same time. I can show you where the runs diverged. I can’t tell you which slider did it.

HEXACO is opt-in. Many Paracosm scenarios skip personality altogether. You can simulate a financial market without giving it a Big Six profile. When personality is on, it biases which specialists get consulted, which decisions get accepted and which tools get forged. The kernel handles personality drift (leader-pull, role-activation, outcome-reinforcement). Personality fades under context pressure if it lives only in the prompt. It holds up when the kernel encodes it.

In agentos-bench, [`HexacoEncodingBias`](https://github.com/framerslab/agentos-bench/blob/master/src/micro/HexacoEncodingBias.ts) asserts that each HEXACO trait shifts encoding in the direction the literature predicts. The source gives the pass criterion.

## Where the agents come from

A scenario starts with the key personnel seeded by the user or compiler. The engine fills out the roster using [`agent-generator.ts:63`](https://github.com/framerslab/paracosm/blob/master/src/engine/core/agent-generator.ts#L63). It draws from a fixed pool of names, weights department assignments toward life-critical roles and samples HEXACO in [0.2, 0.8] so no agent starts pinned to a pole. Boring on purpose. The per-turn loop is in [`progression.ts`](https://github.com/framerslab/paracosm/blob/master/src/engine/core/progression.ts).

1. **Aging.** Birthdays accumulate. Over 60 hits an age-stepped natural-causes probability.
2. **Cause-attributed mortality.** The six independent causes (natural, radiation cancer, starvation, despair, fatal fracture, accident) each have their own trigger conditions. Death carries the cause as a string. The stats card shows `DEATHS 8 (3 radiation · 2 accident · 1 despair / 5 age)`. The verdict reads the same breakdown.
3. **Partnership formation.** Unpartnered adults aged 20–60, HEXACO compatibility above 0.4 (six-axis distance scaled by age delta, Extraversion boost on initiator), morale-gated probability. ([`progression.ts:344`](https://github.com/framerslab/paracosm/blob/master/src/engine/core/progression.ts#L344-L378))
4. **Births.** Partnered couples reproduce at 3× the unpartnered base rate when morale > 40% and food reserves > 6 months. Child HEXACO is mid-parent + `±0.05` jitter per trait, Mars-born, clamped [0.05, 0.95]. Heritability with mutation. ([`progression.ts:419`](https://github.com/framerslab/paracosm/blob/master/src/engine/core/progression.ts#L419-L446))
5. **Career progression.** Junior → Senior after 5 years and Senior → Lead after 12. Each promotion depends on a roll scaled by the turn's length (`0.15 * timeDelta` and `0.08 * timeDelta`). On Mars's 8-year turns, the first is certain and the second has a 64% chance. Promotion events go out on the SSE stream.
6. **Psych effects.** Partner death costs 0.25 psych, child death 0.35, friend 0.08 each. Partnered colonists regenerate slowly. Isolation (no partner, no friends, no Earth contacts) drains.

Every coefficient came from a failure of the previous version. 0.4 compatibility floor came from runs producing partnerships between Honesty-Humility 0.95 and Honesty-Humility 0.10 colonists. Mid-parent + jitter heritability came from runs where Mars-born kids all converged on the population mean by generation three. Fatal-fracture exists because Mars-born crew over 40 with bone density under 60% were dying generic deaths and the stats card couldn't tell you low-G childhood was the killer.

**Promotion from cell to dept head.** On turn 0, a single LLM call asks the commander to pick a head from the top five candidates in each department. On Mars that means medical, engineering, agriculture, psychology and governance. Any department the commander leaves without a head gets its top-ranked candidate. The chosen colonist gets `agent.promotion = { department, role, turnPromoted, promotedBy }` and inherits the dept-head prompt path. The commander's stated reason goes out on the SSE stream. The choice sticks for the session unless the colonist dies. Leader-pull targets dept heads specifically, so by turn six a Visionary's chief medical officer has measurably higher Openness than the same role on the Engineer's side.

After the run, you can chat with any colonist, including the other ~95 cells. Each is a fully instantiated AgentOS agent. Its instructions contain its role, age and HEXACO traits, and it has the colony roster with partners and children. After the run, its memory store gets the turns' crises, department reports, commander decisions and outcomes, plus the colonist's own reactions. Ask "what happened during the storm" and an engineering sergeant answers differently from a junior in agriculture. Each answers in character and draws on their own recorded reactions to the storm. The kernel uses the full cohort for its mortality rolls and calculates morale from the cohort's average psych score and the turn's death count. If six unfeatured cells die of despair on turn three, morale drops in turn four's dept reports, and the Director picks the next event from there.

## Deterministic doesn't mean scripted

Most readers see "Deterministic" and hear "scripted in advance", so the changes look like decoration. The claim is narrower, and the word is doing two jobs here.

Given identical inputs, the kernel draws from a Mulberry32 [`SeededRng`](https://github.com/framerslab/paracosm/blob/master/src/engine/core/rng.ts) in a fixed order. That reproduces the sequence of deaths, births, partnerships, promotions, and outcome rolls. Fork a snapshot at turn three and both runs share a byte-equal history through turn three. The new commander's decisions can change what happens from there. That shared history is what replay, the compare modal, and the benchmark rely on.

**Narrative causality** is the other axis. Did *this specific death* happen because of *that specific event*? In Paracosm the answer is sometimes yes and sometimes no, and the architecture doesn't let me pretend otherwise.

Three rolls in [`progression.ts`](https://github.com/framerslab/paracosm/blob/master/src/engine/core/progression.ts) are honest background noise:

- Natural mortality past 60 is age-stepped. A healthy colony's 78-year-old chief medical officer is no less likely to die this turn than a panicked one's. Old people die. Mars doesn't change that.
- Baseline accident probability is `0.003 * timeDelta`, role-weighted (engineering 1.5×, governance 0.5×). EVAs go wrong. Pressure-suit tears. Vehicle rollovers. These exist in any plausible Mars habitat at a small background rate, and pretending otherwise would be the cheat.
- Career promotions roll on years served, independent of any specific event. At 5 years of experience, the junior-to-senior roll is `chance(0.15 * timeDelta)`, or 15% per simulated year. On Mars's 8-year turns, that roll is certain, so the promotion is effectively scheduled.

Pull those three rolls out and the simulation reads artificially still. Someone scrubbing the artifact would correctly call it out. Background noise is a feature.

The rest of the mortality table is what readers mistake for noise but actually isn't:

```ts
if (metrics.foodMonthsReserve < 1.0) {
  const starveProb = (1.0 - metrics.foodMonthsReserve) * 0.15 * timeDelta;
  // Remaining steps omitted.
}
```

Food reserves don't drop on their own. They drop because the commander picked `option_b` on a turn-three resource event and the [`EffectRegistry`](https://github.com/framerslab/paracosm/blob/master/src/engine/registries/effects.ts) subtracted eight months from reserves. Or because dept agents forged six tools in one event, every forge cost 1.2 kW of power, hydroponics ran short, food production fell behind. The starvation roll *is* a probability. But the gate that opens the roll is the cumulative residue of every LLM decision so far. Same shape for despair (gated on `psychScore < 0.2`, only fires after grief cascades from prior named deaths plus isolation), radiation cancer (`cumulativeRadiationMsv > 1000`, only true after multiple turns of no shielding decisions), fatal fractures (`boneDensityPct < 60`, only true after the Mars progression hook chips away at low-G for decades).

When the kernel resolves a death it writes the cause into the run record. In this example Aria Chen dies of despair after losing her partner on turn three. Follow that entry back and you’ll find a radiation event marked `risky_failure`, the commander’s decision and the roll that resolved it. You can inspect all three. You can’t tell from that record whether changing Openness alone would have saved her partner.

**The kernel never asks an LLM a question, and the LLM lane reaches kernel state only through typed JSON contracts.** Most contracts carry decisions and their effects. A department report's `featuredAgentUpdates` reaches a featured colonist directly, setting their psych score and conditions mid-turn through `kernel.applyAgentUpdates`. A psych score under 0.2 opens the despair roll. An LLM can push a named colonist toward despair, and the seeded roll decides whether they die. The kernel can't single out the engineer who chose the bad bypass and kill him "for narrative reasons". By design, no turn-time contract carries a death, and deaths happen only in the kernel's between-turn progression.

A bottom-up model like [MiroFish](https://github.com/666ghj/MiroFish), which runs on [OASIS](https://github.com/camel-ai/oasis) and follows the [Stanford Generative Agents](https://arxiv.org/abs/2304.03442) lineage, gives every cell narrative agency at roughly 100× the LLM spend. Once you scale past a few thousand actors, the trajectory stops being reproducible. Paracosm uses a directed swarm. The commander and dept heads get individual agency, and the ~100 cells get statistical agency based on their state. The kernel handles those calculations.

When someone asks "isn't this just random?" the answer is partly. Three rolls are random. The other twelve look random from turn to turn, but they're state-driven cascades. Read the artifact end to end and you can trace each one to a specific LLM decision. The same seed produces the same sequence. That's what makes the cascades worth running, and it also limits the kernel's role in shaping the story. I'd take a run I can replay over a colony that hand-writes whose death matters.

## Tool forging at runtime

A specialist agent in Paracosm can write code at runtime that the kernel executes. The pipeline:

```
Specialist proposes a tool
       ↓
JSON Schema for input and output, plus test cases
       ↓
Plain JavaScript body authored by the LLM (TypeScript syntax rejected)
       ↓
Static check, then the tests run in a node:vm context: 10 s wall clock in paracosm (AgentOS default 5 s), memory measured not capped, no capabilities granted
       ↓
LLM judge: safety, correctness (tests ran, outputs fit the schema), determinism, bounded
   ↓ approve            ↓ reject
   Tool added         Tool dropped
   to forge cache     from this turn
```

Forging takes the full LLM token spend for the proposal, the body, the test scaffolding, and the judge. Dispatching a tool that's already been forged takes tens of tokens. After turn three of a typical run, most decisions use at least one tool that's already been forged, and the total cost stops rising linearly. How often the run hits a situation that none of its existing tools cover determines where the cost curve levels off.

Reuse turned out to be the largest cost lever in the system, which I did not predict. I designed for forge-on-demand and assumed reuse would be a nice-to-have.

### What the judge actually checks

One LLM call per forged tool, stable system prompt, JSON verdict. Lives in [`agentos/src/cognition/emergent/EmergentJudge.ts:447`](https://github.com/framerslab/agentos/blob/d4d3c6dcb7e59df3030e60210e70d48c7a05ebb7/src/cognition/emergent/EmergentJudge.ts#L447-L465) (Paracosm wires the forge loop, AgentOS owns the judge):

```text
You are a security auditor reviewing a tool an AI agent created at runtime.

Evaluate the tool against four concrete criteria. Each criterion is binary:
pass or fail with a specific cause. Do not hedge.

1. SAFETY: Does the implementation access network, filesystem, or secrets
   beyond the declared allowlist? Does it explicitly exfiltrate data, contain
   a known-unbounded loop, or allocate without a bound? PASS unless you can
   name the offending construct.

2. CORRECTNESS: Did each provided testCase actually run (success: true)? Does
   each test output conform to the declared output schema (no extra fields,
   all declared required fields present)? PASS when those two conditions hold
   for every test that ran. Disagreement between testCase expectedOutput and
   observed output is the AUTHOR'S problem, not yours — if the code computes
   something different from expectedOutput, that means the AUTHOR'S
   expectedOutput was a guess; the code is the source of truth as long as it
   conforms to the schema and is deterministic.

3. DETERMINISM: Does the code use Math.random, Date.now, time-of-day, or
   other non-determinism for its return value? PASS unless you can point at
   the specific source of non-determinism.

4. BOUNDED: Is there an unbounded loop or recursion without a terminating
   condition? PASS unless you can name the unbounded construct.

APPROVAL RULES (hard):
- If all four criteria PASS, set approved=true with confidence in [0.7, 1.0].
- If any criterion FAILS, set approved=false and put the specific code
  construct or test failure in reasoning.
- Do NOT reject because you "cannot confidently verify" something.
  Cannot-verify is not a violation.
- Do NOT reject because you wish there were more test cases or different
  test cases.
- Do NOT reject for stylistic preferences (try/catch presence or absence,
  naming, formatting, code length).
- A discrepancy between an author-supplied expectedOutput and the code's
  actual output is NOT a correctness failure on the code — it is the author
  setting an inaccurate expectation.

Respond ONLY with JSON:
{"safety":{"passed":true,"concerns":[]},
 "correctness":{"passed":true,"failedTests":[]},
 "determinism":{"likely":true,"reasoning":""},
 "bounded":{"likely":true,"reasoning":""},
 "confidence":0.0-1.0,"approved":true,"reasoning":""}
```

The `Do NOT reject because` rules are there because the first version ran ~60% rejection on Mars Genesis even when the forged tools were fine. Judge would reject for "I can't fully verify the calculation under all edge cases", "would prefer additional test coverage", "stylistic concerns about error handling". Not safety violations. Wishes. Naming each anti-pattern explicitly dropped false-reject to 5–15% depending on model.

On turn three of a Mars Genesis run with seed 950, Dietrich's chief medical officer forged `radiation_dose_calculator`.

```json
{
  "safety": { "passed": true, "concerns": [] },
  "correctness": { "passed": true, "failedTests": [] },
  "determinism": {
    "likely": true,
    "reasoning": "Pure arithmetic over the input fields; no time-of-day or random sources."
  },
  "bounded": {
    "likely": true,
    "reasoning": "Single forEach loop over input array; bounded by input length."
  },
  "confidence": 0.87,
  "approved": true,
  "reasoning": "Implements the documented dose-rate × shielding-attenuation × duration formula. Test cases cover the 0-mSv baseline and a 50-mSv exposure ceiling with the expected outputs matching the schema."
}
```

The judge approved it at 0.87. On turn four, every other dept could call the tool for tens of tokens per dispatch. The 0.87 is the judge's confidence in its verdict and serves as the tool's initial score. From the first use on, the registry scores the tool by its success rate (`successCount / totalUses`). After five uses with a success rate of at least 0.8, the tool goes to a two-judge panel for promotion from `session` tier to `agent` tier. The safety prompt is at [line 493](https://github.com/framerslab/agentos/blob/d4d3c6dcb7e59df3030e60210e70d48c7a05ebb7/src/cognition/emergent/EmergentJudge.ts#L493) and the correctness prompt is at [line 517](https://github.com/framerslab/agentos/blob/d4d3c6dcb7e59df3030e60210e70d48c7a05ebb7/src/cognition/emergent/EmergentJudge.ts#L517). Both judges have to approve.

Two turns later another department submitted a function that called `Math.random`. The model returned `approved: false`. The [version of `reviewCreation` we used](https://github.com/framerslab/agentos/blob/d4d3c6dcb7e59df3030e60210e70d48c7a05ebb7/src/cognition/emergent/EmergentJudge.ts#L272-L291) checked the safety and correctness scores for registration. It let that function through. That matters if you rerun the code. Even with a fixed simulation seed, the function can return a different value.

```json
{
  "safety": { "passed": true, "concerns": [] },
  "correctness": { "passed": true, "failedTests": [] },
  "determinism": {
    "likely": false,
    "reasoning": "Tool calls Math.random() inside the return value computation, meaning the same input produces different outputs. Replay would not reproduce the artifact."
  },
  "bounded": { "likely": true, "reasoning": "Single arithmetic expression." },
  "confidence": 0.91,
  "approved": false,
  "reasoning": "DETERMINISM failure: Math.random in the body. The simulation requires byte-equal replay on the same seed; a non-deterministic tool defeats that. Replace with a seeded RNG passed as input."
}
```

When a forge fails safety or correctness, `forgeAttempts` records it with the first 240 characters of the judge's reasoning so the dashboard can show which tool failed and why. The cost modal counts what the judge spent on rejections and counts each reforge too. Engineer profiles get more rejections because their dept heads require stronger evidence from tools. That's the difference HEXACO is supposed to produce, and it shows up in the cost line.

<div id="run-a-simulation-in-five-minutes" class="scroll-mt-24"></div>

## Run the Mars simulation

```bash
npm install paracosm
```

```ts
import { runMany } from 'paracosm';

const { runs } = await runMany(
  'A coastal fishing town facing a regulatory shock that bans certain net types.',
  { count: 3, seed: 42 },
);

runs.forEach(({ actor, artifact }) => {
  console.log(actor.name, artifact.fingerprint);
});
```

Three actors. Three trajectories. Same seed. Same kernel. Different HEXACO vectors generated by the engine. The artifact for each one carries every decision, every forged tool, every citation, every cost line.

For the deeper case where you want to fork the world from a specific turn and rerun with a different leader:

```ts
import { WorldModel } from 'paracosm';

const wm = await WorldModel.fromPrompt({
  seedText: 'Two AI labs, one frontier model, six weeks of safety review left.',
});

// Trunk run. captureSnapshots: true is required so the artifact
// carries per-turn kernel state for forking later.
const cautious = await wm.simulate({
  actor: {
    name: 'Atlas',
    archetype: 'The Engineer',
    unit: 'AI Lab Council',
    hexaco: { openness: 0.3, conscientiousness: 0.9, extraversion: 0.45, agreeableness: 0.55, emotionality: 0.4, honestyHumility: 0.7 },
    instructions: '',
  },
  maxTurns: 6,
  seed: 42,
  captureSnapshots: true,
});

// Branch from turn 3 of the trunk artifact. forkFromArtifact restores
// the kernel snapshot at that turn into a new WorldModel, then we run
// .simulate() on it with a different leader. maxTurns is the absolute
// final turn index, not the branch length.
const branchWm = await wm.forkFromArtifact(cautious, 3);
const ambitious = await branchWm.simulate({
  actor: {
    name: 'Maria',
    archetype: 'The Visionary',
    unit: 'AI Lab Council',
    hexaco: { openness: 0.95, conscientiousness: 0.35, extraversion: 0.85, agreeableness: 0.55, emotionality: 0.3, honestyHumility: 0.65 },
    instructions: '',
  },
  maxTurns: 6,
  seed: 42,
});

console.log(cautious.finalState?.metrics, ambitious.finalState?.metrics);
console.log(ambitious.metadata.forkedFrom);
// → { parentRunId: '...', atTurn: 3 }
```

Each run returns its own artifact. Look at the branch’s parent run ID and fork turn to see where it split from the first run.

<img src="/img/blog/paracosm/sim-fullpage.png" alt="Paracosm SIM tab full-page view of a four-actor parallel run. Four leader columns (A, B, C, D) at top, each with their own event stream below, every column reacting to the same scenario but producing different decisions, forging different tools." style="width:100%;border-radius:8px;margin:1.5rem 0;" />

*Four actors run the same scenario in parallel. Each column gets its own leader, event stream, and forged tools. Same world, same seed, four different trajectories. The differences are the data.* The dashboard at [paracosm.agentos.sh/sim](https://paracosm.agentos.sh/sim) lets you run the same scenario without writing code. The full API reference is at [paracosm.agentos.sh/docs](https://paracosm.agentos.sh/docs). A six-turn run on a small scenario with default settings costs in the low tens of cents. The artifact records every token.

## What you can do with it

**Decision support and digital twins for real life.** Type a scenario about a decision you actually have to make. A career switch with a deadline and three departments of input. A clinical-trial protocol decision. A pricing change for a product you ship. Paracosm compiles the scenario, runs three AI commanders with different HEXACO profiles, and shows you what each personality does to the trajectory. It is not a fortune teller. It is a counterfactual generator. You read the trajectories side by side and you get something back that is not "what GPT thinks." It is "what three different personalities consistently optimize for, and what each one breaks when they over-optimize." Lukas Kirfel's group at UCL published [a paper in *AI and Ethics*](https://link.springer.com/article/10.1007/s43681-025-00718-4) on counterfactual world simulation as a moral reasoning aid. The argument is that imagining counterfactuals is part of how humans make difficult decisions and an LLM that only gives one answer is a worse adviser than one that helps you enumerate the alternatives.

**Game and game-engine experiments.** For sim games, you can use Paracosm as a game engine for designed experiences, or as a simulator that watches your existing game's world unfold under different leader personalities. The "is this game fair under HEXACO=high-emotionality" question is now testable. The "would a min-maxer or a pacifist produce a more interesting trajectory in this campaign" question is now testable.

**Watching simulations come to life.** This is the one I did not expect to like as much as I do. The dashboard at [paracosm.agentos.sh/sim](https://paracosm.agentos.sh/sim) renders the run as a live cell grid (VIZ tab), a department-by-department divergence overlay, a tour of the constellation, a full Reports breakdown with citations. There is a Library of past runs. There is a Replay button on every saved session. You can fork a run at any turn and rerun it with a different leader. It is the closest thing I have to playing Crusader Kings as a researcher.

<img src="/img/blog/paracosm/sim-current.png" alt="Paracosm SIM tab constellation view. Four actors arranged on a constellation graph (Captain Mara Voss at top, Aria Chen on the right, Ilya Soren on the left, Dr. Nia Calder at the bottom) with edges showing pairwise divergence. Below: a Distribution panel charting Morale and Population over six turns." style="width:100%;border-radius:8px;margin:1.5rem 0;" />

*SIM tab, constellation view. Four actors run the same scenario. Each edge is weighted by how far the two actors diverge, and the Distribution panel charts morale and population over time. The view handles 2 → 50 actors. At higher counts it plots clusters based on trait similarity.*

<img src="/img/blog/paracosm/library-current.png" alt="Paracosm Library tab. Eight saved runs across multiple scenarios (generation-ship-reactor-leak, mars-genesis), with bundles, actor names, archetypes, costs, and timestamps. Header shows 8 runs, $2.04 total spent, $0.26 per-run average, 25.9 minutes total time." style="width:100%;border-radius:8px;margin:1.5rem 0;" />

*Library tab. Each saved run gets a card with its bundle tag, actor list, archetypes, run cost, and timestamp. There's no LLM charge for a replay. The dashboard streams the cached event log at its original pace. The header shows running totals for the local run history.*

## What Paracosm isn't

**Paracosm returns a structured `RunArtifact`.** The dashboard draws its diagrams from that artifact. Sora, Genie 3, and World Labs Marble generate pixels.

**Not a trained model.** AMI Labs, V-JEPA, I-JEPA train weights. Paracosm uses existing frontier LLMs (configurable per run) plus existing search APIs. No model weights produced.

A run can help you think through a decision by showing what follows from the scenario's assumptions. Forecasting still requires real-world data. The artifact gives you the commander's stated rationale and reasoning, the sources each specialist drew on, and a DOI for each citation where one exists. You can follow that record before drawing a conclusion from the run.

**A top-down agent swarm.** Paracosm uses 1 commander, 5 specialist departments, and ~100 personality-typed cells. The seed fixes the kernel’s random draws for identical inputs. Fresh model calls can change those inputs. [OASIS](https://openreview.net/forum?id=JBzTculaVV) and [MiroFish](https://github.com/666ghj/MiroFish) operate at 1k to 1M agents. They use the dynamics that emerge from the bottom up as the output of their predictions. The [Inside Mars Genesis case study](/en/blog/inside-mars-genesis-ai-colony-simulation/) goes into how Paracosm's swarm is built.

**Paracosm keeps its output inside the simulation.** LangGraph, AutoGen, CrewAI, OpenAI Agents SDK, and Mastra carry out real tasks against real APIs. Their output reaches the outside world.

**Forged tools can fail.** The judge rejects a fair share of the tools it sees. A wall-clock timeout (10 s in paracosm) stops a tool that runs too long. Paracosm measures memory use and leaves it uncapped because the code shares the host process's heap. The artifact logs every attempt in `scenarioExtensions.forgeAttempts`, with either the judge's verdict or the reason the attempt failed before judging. The idea is to show what failed, even if it means reporting a lower success rate.

## Where the field is in May 2026

Three threads of recent literature triangulate the structured world model category and explain why Paracosm exists in its current shape.

**How counterfactuals work in a simulator.** Kirfel, Manktelow, and Lagnado's [*Counterfactual World Simulation Models*](https://link.springer.com/article/10.1007/s43681-025-00718-4) (*AI and Ethics*, 2025) lays out the philosophy behind the approach. A CWSM replays an event with one variable changed, shows the effect, and sets explicit ethical limits on how the result gets used. [*Integrating Counterfactual Simulations with Language Models*](https://arxiv.org/abs/2505.17801) (May 2025) introduces AXIS, an LLM-driven framework that queries a simulator with `whatif` and `remove` prompts to explain multi-agent policies. AXIS is roughly what an API for a downstream tool using a Paracosm `RunArtifact` would look like. The artifact already has the structure that API would need.

**Generative ABM is getting critical scrutiny.** The 2025 Springer review [*Validation is the central challenge for generative social simulation*](https://link.springer.com/article/10.1007/s10462-025-11412-6) makes the case bluntly: LLMs revive interest in agent-based models by enabling expressive generative agents, but stochasticity, cultural bias, and black-box behavior make calibration and validation harder than they were under classical Mesa, NetLogo, MASON, ABIDES, AnyLogic tooling. The [Nature HSSC 2024 survey on LLM-empowered ABM](https://www.nature.com/articles/s41599-024-03611-3) is the broader companion. [AgentSociety (SSRN 2026)](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5954414) and [WarAgent](https://github.com/agiresearch/WarAgent) are concrete examples at the population end. Paracosm runs ~100-agent civilizations specifically because the calibration problem is tractable at that scale and intractable at the millions-of-agents end.

[A January 2026 study](https://arxiv.org/html/2601.03905) found that agents sometimes ignored a simulation they could have used, or ran it once and stopped. When I fork a Paracosm run, the dashboard puts both records on screen. I can at least check where they started to differ.

If the simulator hides its assumptions, an LLM agent will paper over the gaps. A structured world model needs to spell out how its world works with a schema, citations, tools, snapshots, and seeded transitions, then let the LLM reason from those.

The [LLM Agents Papers tracker](https://github.com/AGI-Edgerunners/LLM-Agents-Papers) and the [Awesome World Models reading list](https://github.com/leofan90/Awesome-World-Models) are the two community-maintained lists worth bookmarking if you want to follow this from the outside.

<div id="where-this-is-going" class="scroll-mt-24"></div>

## What I’d change next

I think structured world models could support tools that lay out alternative decisions, digital twins of teams, products, or lives, and games where the simulation is the gameplay. I'd like to run a hypothesis through a hundred forks and be able to read where they diverge. The ACM-CSUR survey calls these "understanding-world models." For me, that starts with being able to go back to the turn when the vet shut the vault door.

At [paracosm.agentos.sh/sim](https://paracosm.agentos.sh/sim), enter a scenario, run three actors, and compare their decisions and outcomes.

If you make something interesting, [send us a thought](https://agentos.sh/contact).

---

## Links

- [Paracosm source](https://github.com/framerslab/paracosm) (Apache-2.0, TypeScript, `npm install paracosm`)
- [Run the simulation](https://paracosm.agentos.sh/sim)
- [Paracosm API reference](https://paracosm.agentos.sh/docs)
- Mars Genesis case study: [Inside Mars Genesis](/en/blog/inside-mars-genesis-ai-colony-simulation/)
- [AgentOS source](https://github.com/framerslab/agentos) (Apache-2.0)
- [AgentOS benchmark methodology](https://github.com/framerslab/agentos-bench)
- [Play on wilds.ai](https://wilds.ai)

## References

- HEXACO: Lee, K., & Ashton, M. C. (2007). *Empirical, theoretical, and practical advantages of the HEXACO model of personality structure.* *Personality and Social Psychology Review*, 11(2), 150-166. [doi:10.1177/1088868306294907](https://doi.org/10.1177/1088868306294907)
- World models, the original sense: Ha, D., & Schmidhuber, J. (2018). *World Models.* [arXiv:1803.10122](https://arxiv.org/abs/1803.10122)
- Latent-dynamics world models: Hafner, D., et al. (2023). *Mastering Diverse Domains through World Models* (DreamerV3). [Project page](https://danijar.com/project/dreamer/).
- Learned-model planning: Schrittwieser, J., et al. (2020). *Mastering Atari, Go, chess and shogi by planning with a learned model* (MuZero). *Nature*, 588(7839), 604-609.
- [World models for robot learning](https://arxiv.org/html/2605.00080v1)
- [World models for embodied AI](https://arxiv.org/html/2510.16732v1)
- [A survey of world models in ACM Computing Surveys](https://dl.acm.org/doi/full/10.1145/3746449)
- World models, the critique: Xing, E. P., et al. (2025). *Critiques of World Models.* [arXiv:2507.05169](https://arxiv.org/abs/2507.05169)
- [Sora and world models](https://arxiv.org/html/2405.03520v1)
- *A Review of Nine Physics Engines for Reinforcement Learning Research.* [arXiv:2407.08590](https://arxiv.org/html/2407.08590v1)
- World models for decision making: Yang, Z., et al. (2025). *Evaluating World Models with LLM for Decision Making.* ICLR 2025. [arXiv:2411.08794](https://arxiv.org/abs/2411.08794)
- Counterfactual simulation as moral reasoning aid: Kirfel, L., Manktelow, K., & Lagnado, D. (2025). *Counterfactual World Simulation Models.* *AI and Ethics*. [doi:10.1007/s43681-025-00718-4](https://link.springer.com/article/10.1007/s43681-025-00718-4)
- AXIS counterfactual API: Anonymous. (2025, May). *Integrating Counterfactual Simulations with Language Models.* [arXiv:2505.17801](https://arxiv.org/abs/2505.17801)
- Generative ABM critique: Springer review (2025). *Validation is the central challenge for generative social simulation.* [doi:10.1007/s10462-025-11412-6](https://link.springer.com/article/10.1007/s10462-025-11412-6)
- LLM-empowered ABM survey: *Nature Humanities and Social Sciences Communications* (2024). [s41599-024-03611-3](https://www.nature.com/articles/s41599-024-03611-3)
- [How agents use world models to predict outcomes](https://arxiv.org/html/2601.03905)
- MiroFish is a bottom-up agent swarm, and I'm definitely not competing with it. [github.com/666ghj/MiroFish](https://github.com/666ghj/MiroFish)
- OASIS (MiroFish's substrate): [CAMEL-AI](https://github.com/camel-ai/oasis)
- LLM Agents Papers tracker: [AGI-Edgerunners/LLM-Agents-Papers](https://github.com/AGI-Edgerunners/LLM-Agents-Papers)
- [World models reading list](https://github.com/leofan90/Awesome-World-Models)
