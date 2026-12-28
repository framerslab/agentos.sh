---
title: "Adaptive vs. emergent behavior in AI agents"
date: "2026-04-12"
updated: "2026-12-28"
excerpt: "A support bot starts sending a different article. A simulated research group writes a tool. We show which records you’d need to explain the change."
author: "AgentOS Team"
category: "Engineering"
audience: "evaluator"
image: "/img/blog/og/adaptive-vs-emergent.png"
keywords: "adaptive agents, emergent behavior, agent feedback, tool creation, AgentOS"
---

Say you run a support desk with two articles that cover the same error. After a few weeks you notice your agent has started sending the shorter one first.

If you can trace that change to feedback on resolved tickets, you have an example of *adaptive* behavior. Say the search log used to put a guide to network settings ahead of a page about an expired password. After enough users mark the password answer helpful, the next search puts that page first. Both articles were there the whole time.

We use *emergent* for a pattern that comes out of several interactions. Suppose two departments in a Mars simulation start using the same calculation. You’d have to read the requests, the tool definitions and the sequence of calls to find out how that happened.

AgentOS can record a change in one agent’s traits. If you’re looking for a pattern in how a group checks its work, follow the messages and tool calls between the agents.

## Adaptive Intelligence

In the support example, you can check the ranking before and after the feedback came in.

### How one AgentOS agent changes

We model agent personality with the [HEXACO six-factor model](https://hexaco.org/hexaco-inventory), a psychometric framework validated across [psycholexical studies in seven languages](https://doi.org/10.1037/0022-3514.86.2.356) ([Ashton & Lee, 2007](https://doi.org/10.1177/1088868306294907)). A 2025 study [surveyed 310 GPT-4-powered agents](https://arxiv.org/abs/2508.00742) and found a coherent personality structure in their answers, in [partial alignment with the HEXACO framework](https://arxiv.org/html/2508.00742). The same survey produced different profiles on other models.

Each AgentOS agent has [6 trait dimensions](https://docs.agentos.sh/features/cognitive-memory-guide) (Honesty-Humility, Emotionality, eXtraversion, Agreeableness, Conscientiousness, Openness) that affect communication style, decisions, and memory. With self-improvement on, the agent can adjust those values through `adapt_personality`. Each trait has a per-session budget for changes, and the runtime records each change and its stated reason.

With `persistWithDecay`, the first adaptation of each UTC day reduces the strength of the agent's stored records by the decay rate (0.05 by default) and deletes records that drop to 0.1 or below. Later adaptations that day leave the stored records alone. The live trait keeps its adjusted value for as long as the agent runs.

**Cognitive memory modeled on memory research.** AgentOS implements [8 cognitive mechanisms](https://docs.agentos.sh/features/cognitive-memory) in the [`CognitiveMechanismsEngine`](https://docs.agentos.sh/api/classes/CognitiveMechanismsEngine):

| Mechanism | Research basis | Effect |
|-----------|-------------------|--------|
| Reconsolidation | [Nader et al. (2000)](https://doi.org/10.1038/35021052) | Memories rewrite when recalled, incorporating new context |
| Retrieval-induced forgetting | [Anderson, Bjork & Bjork (1994)](https://doi.org/10.1037/0278-7393.20.5.1063) | Retrieving one memory suppresses competing memories |
| Involuntary recall | [Berntsen (2010)](https://doi.org/10.1177/0963721410370301) | Contextual cues trigger unexpected memory retrieval |
| Feeling-of-knowing | Metacognitive monitoring | Agent estimates retrieval likelihood before search |
| Temporal gist extraction | Fuzzy-trace theory (Reyna & Brainerd, 1995) | Old verbatim traces are compressed to their gist |
| Schema encoding | Constructive memory | New information assimilated to existing knowledge structures |
| Source confidence decay | Source monitoring framework | Confidence in memory source degrades faster than content |
| Emotion regulation | Process model of emotion regulation (Gross, 1998) | High-arousal memories are reappraised to a lower intensity during consolidation, and the ones still over the threshold are suppressed |

Every trace fades along an [Ebbinghaus forgetting curve](https://pmc.ncbi.nlm.nih.gov/articles/PMC4492928/), and each successful retrieval makes it more stable. For two other approaches to organizing memories, see [Memory Bear](https://arxiv.org/html/2512.20651) and [SuperLocalMemory](https://arxiv.org/html/2604.04514).

<details>
<summary>Decay formula, trace types, working-memory slots, and consolidation passes</summary>

Trace strength follows `S(t) = S₀ · e^(-Δt / stability)`, and traces can be episodic, semantic, procedural, prospective or relational. A slot-based [working memory](https://docs.agentos.sh/features/memory-system-overview) holds 7 traces in focus by default (high Openness adds one slot and high Conscientiousness removes one). Two optional LLM passes move material between levels: An observer pulls notes from the conversation for a reflector to turn into long-term traces, and when consolidation and a memory graph are configured, a background pass groups related episodic traces into semantic summaries.

</details>

A GMI runs the metaprompts defined in its persona. They can run every few turns, when working memory carries a flag, or on sentiment events such as user frustration, confusion, or low engagement if the persona enables sentiment tracking. A metaprompt response can update the GMI's mood, its estimates of the user's skill and the task's complexity, and its working-memory notes. Those are the only fields a metaprompt can change. The prompt engine uses that state to build the next turn's prompt. See the [system architecture docs](https://docs.agentos.sh/architecture/system-architecture) for the details.

**Runtime safety constraints.** [Cost guards](https://docs.agentos.sh/features/cost-optimization) cap token spending per session or per turn. [Circuit breakers](https://docs.agentos.sh/features/cost-optimization) halt execution when error rates exceed thresholds. The [adaptive execution runtime](https://docs.agentos.sh/features/capability-discovery) tracks rolling task-outcome KPIs and automatically switches tool selection mode when success rates drop below a configurable threshold.

**Practical example:** An agent runs with `budget: { maxCostUSD: 0.5 }`. Before each provider call the budget checks the call's largest possible cost against what is left, and a call that would pass the cap is refused with a `CostCapExceededError` (with `onLimitReached: 'warn'`, it is logged and let through). The same agent with a Conscientiousness of 0.8 carries "Be thorough and systematic. Structure responses clearly. Follow through on details. Prefer precision over speed." in its system prompt from the first turn.

## Emergent Intelligence

In a group of agents, emergence is behavior that develops through their interactions without an explicit instruction for it in any one agent. Researchers have studied this in [evolutionary game theory models](https://arxiv.org/abs/2205.07369).

### How a group of agents builds a tool

**Multi-agent coordination.** The [Agency API](https://docs.agentos.sh/features/agency-api) supports [7 coordination strategies](https://docs.agentos.sh/features/agency-collaboration):

| Strategy | Description | When to Use |
|----------|-------------|-------------|
| Sequential | Linear pipeline, each agent refines previous output | Editing, translation, summarization chains |
| Parallel | Fan-out to all agents simultaneously | Research, brainstorming, redundancy |
| Debate | Agents argue positions over several rounds, then a judge call gives a verdict on which side prevailed | Controversial topics, decision-making |
| Review loop | A producer and a reviewer iterate until the reviewer approves or `maxRounds` (default 3) runs out | Content creation, code review |
| Hierarchical | Manager delegates to specialized workers | Complex decomposed tasks |
| Graph (DAG) | Each agent starts once the agents it `dependsOn` have finished, with their outputs as context | Multi-step workflows with prerequisites |
| Panel | Independent seats evaluate an input separately and combine structured verdicts | Multi-seat evaluations and reviews |

In a sequential chain, each agent gets the previous agent's answer. In a graph, it gets the answers from its predecessors. In a review loop, the producer gets the reviewer's feedback and the loop can continue until the reviewer approves or `maxRounds` runs out. Suppose a Researcher and a Critic use it, and neither has been given a way to verify claims. To see whether one developed, read the feedback and revisions across turns.

**Runtime tool forging.** When an agent encounters a task that no existing tool handles, it calls `forge_tool` to create one at runtime. [Two creation modes](https://docs.agentos.sh/features/emergent-capabilities) exist:

- **Compose mode** chains calls to existing tools. Each call can still have side effects.
- **Sandbox mode**: generates new JavaScript and runs it under a wall-clock timeout, by default in a `node:vm` context that measures memory without capping it (the optional QuickJS executor isolates the code and caps its memory)

An [`EmergentJudge`](https://docs.agentos.sh/api/classes/EmergentJudge) (LLM-as-judge) reviews safety and correctness before activation. IBM describes [runtime security](https://www.ibm.com/think/insights/agentic-ai-runtime-security) as a distinct risk for agentic AI systems, and this review is one check against it.

**Tiered trust promotion.** Forged tools start at `session` scope and move to `agent` scope after consistent use. That's as far as automatic promotion goes. To move a tool to the `shared` tier, the host promotes it through the registry. The [`EmergentToolRegistry`](https://docs.agentos.sh/api/classes/EmergentToolRegistry) tracks usage counts, confidence scores, and judge verdicts. Automatic promotion from `session` to `agent` requires at least five uses and a success rate of at least 0.8 (the defaults), plus approval from a two-judge panel. The registry's `promote()` call moves a tool to `shared` without running a judge and takes an optional `approvedBy` label.

This example follows one forged tool through the promotion rules above. A planner, a researcher and a critic are reviewing papers, and the researcher has no tool that reads an arXiv abstract. Take a [team of three agents](https://docs.agentos.sh/features/agency-api) reviewing research on quantum error correction: The planner splits up the work, and the researcher proposes `parse_arxiv_abstract`, which chains `web_search` and `generate_text`. The judge approves it for the session.

The critic can read the researcher’s output. Calling the function itself would require access to it. After five uses with a success rate of at least 0.8, a two-judge panel can approve promotion to agent scope. The host controls sharing beyond that agent.

## Where AgentOS sets the limits

AgentOS layers both:

- **Adaptive mechanisms constrain individual agents.** [HEXACO personality](https://docs.agentos.sh/features/cognitive-memory-guide) with a per-session budget on trait changes, cost guards, and circuit breakers keep each agent operating within defined boundaries.
- **Emergent mechanisms enable collective capability.** Outputs handed between the agents of an agency, inter-agent messaging, and runtime tool forging give a group of agents ways to change how it works during a run.

The judge gate, the sandbox's static checks and timeout, and the promotion rules determine which forged tools can run and which can persist. For personality changes, the runtime caps each trait's adjustment per session. With a storage adapter, it records each change and its stated reason.

## FAQ

### Is "adaptive" just another word for fine-tuning?

No. The model weights stay fixed. The runtime updates personality traits and the state it uses to build the next prompt, within the caps you set.

### How do I know whether a tool was forged or hand-authored?

Forged tools live in the `EmergentToolRegistry`, apart from the tools you register by hand. Each record carries `createdBy`, `createdAt`, a free-text `source` label (for example "forged by agent gmi-42 during session sess-99"), the implementation mode (`compose` or `sandbox`), every judge verdict, and usage stats with a confidence score, so you can audit which capabilities the runtime invented.

### Can emergent behavior happen without multiple agents?

One agent can forge a tool when its existing capabilities don't cover a task. That form of emergence can happen within a single run. Group behaviors such as debate, review, and division of labor require multi-agent coordination through the Agency API.

### How do you keep emergent tools from doing something unsafe?

In compose mode, the agent can combine tools you already supplied. Check what those tools can do in sequence. Sandbox mode checks generated code and sets a time limit. The default `node:vm` executor runs inside the host process.

The default executor uses a `node:vm` context. Node's documentation warns against using it as a security mechanism. The executor measures memory use and runs without a memory cap. The QuickJS executor isolates the code and caps its memory.

An LLM judge reviews every forged tool before it enters the registry. Automatic promotion from session to agent scope requires approval from a two-judge panel. The host handles promotion to `shared` through the registry, and that step skips judge review.

### Is HEXACO required, or can I disable personality entirely?

Trait shaping is opt-in. Omit the `personality` block to run without it. If you configure traits and leave out a dimension, it defaults to the neutral midpoint (0.5).

## Further Reading

- [Getting Started with AgentOS](https://docs.agentos.sh/getting-started)
- [Build a TypeScript AI Agent Runtime in 5 Minutes](/blog/build-typescript-ai-agent-5-minutes)
- [Emergent Capabilities Guide](https://docs.agentos.sh/features/emergent-capabilities)
- [AgentOS vs LangGraph vs CrewAI vs Mastra vs VoltAgent](/blog/agentos-vs-langgraph-vs-crewai)
- [GitHub](https://github.com/framerslab/agentos) | [Discord](https://wilds.ai/discord) | [npm](https://www.npmjs.com/package/@framers/agentos)
