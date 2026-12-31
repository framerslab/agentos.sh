---
title: "AgentOS, a TypeScript runtime for AI agents"
date: "2026-04-12"
updated: "2026-12-28"
excerpt: "Install the package and open a named session with memory. Then watch an agent add someone to its team and see which turn the new teammate can join."
author: "AgentOS Team"
category: "Announcements"
audience: "evaluator"
image: "/img/blog/og/announcing-agentos.png"
keywords: "AgentOS, TypeScript AI agent runtime, open source, session memory, tool review"
---

The first time you call `bot.session('demo')`, what should the next call with that name remember? You’ll run into this question pretty quickly if you’re building a chat app.

We put session history, memory and tool permissions in AgentOS, a TypeScript runtime we released under Apache 2.0.

## What AgentOS Is

[AgentOS](https://agentos.sh) is a TypeScript runtime for building agents that adapt, remember, and work together. In the full runtime, an agent runs as a **Generalized Mind Instance (GMI)**, a session with its own personality traits and reasoning trace. Attach a memory manager to give it episodic memory. The lightweight `agent()` helper can make the same model call without a GMI.

```bash
npm install @framers/agentos
```

Set `runtime: 'gmi'` to have `agent()` use a GMI for each session. Set `memory` to attach a cognitive memory manager.

```typescript
import { agent } from '@framers/agentos';

const bot = agent({
  runtime: 'gmi',
  provider: 'openai',
  instructions: 'You are a helpful assistant.',
  personality: { openness: 0.9, conscientiousness: 0.85 },
  memory: { embedding: { provider: 'openai', model: 'text-embedding-3-small' } },
});

const reply = await bot.session('demo').send('What is AgentOS?');
console.log(reply.text);
```

## What the runtime includes

### Cognitive Memory

[8 memory mechanisms modeled on published memory research](https://docs.agentos.sh/features/cognitive-memory), seven of them modulated by the agent's [HEXACO personality](https://docs.agentos.sh/features/cognitive-memory-guide):

- **[Reconsolidation](https://docs.agentos.sh/api/classes/CognitiveMechanismsEngine)**: memories rewrite each time they are recalled, incorporating new context. Based on [Nader et al. (2000)](https://doi.org/10.1038/35021052) on memory reconsolidation in fear conditioning.
- **[Retrieval-induced forgetting](https://docs.agentos.sh/api/classes/CognitiveMechanismsEngine)**: retrieving one memory suppresses related competing memories. Based on [Anderson, Bjork & Bjork (1994)](https://doi.org/10.1037/0278-7393.20.5.1063).
- **[Involuntary recall](https://docs.agentos.sh/api/classes/CognitiveMechanismsEngine)**: contextual cues trigger unexpected memory retrieval. Based on [Berntsen (2010)](https://doi.org/10.1177/0963721410370301).
- **[Emotion regulation](https://docs.agentos.sh/api/classes/CognitiveMechanismsEngine)**: high-arousal memories are reappraised to a lower intensity during consolidation, and the ones still over the threshold are suppressed. Based on Gross's (1998) process model of emotion regulation.
- **Feeling-of-knowing, temporal gist extraction, schema encoding, source confidence decay**: each mechanism implemented in the [`CognitiveMechanismsEngine`](https://docs.agentos.sh/api/classes/CognitiveMechanismsEngine). [HEXACO personality dimensions](https://hexaco.org/hexaco-inventory) modulate every mechanism except temporal gist extraction.

Across all eight mechanisms, every trace decays along the [Ebbinghaus forgetting curve](https://en.wikipedia.org/wiki/Forgetting_curve), [replicated and validated by Murre & Dros (2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4492928/). Each successful retrieval makes the trace more stable. A trace can be episodic, semantic, procedural, prospective, or relational. The [working memory](https://docs.agentos.sh/features/memory-system-overview) has 7 slots by default for the traces in focus. High Openness adds one slot, and high Conscientiousness removes one.

With an LLM configured for both steps, an observer takes notes on the conversation and a reflector turns those notes into long-term traces. When consolidation, a memory graph, and an LLM are configured, a background pass groups related episodic traces and summarizes each group as a semantic trace. The design draws on ACT-R, a cognitive architecture that [Memory Bear](https://arxiv.org/html/2512.20651) and [CortexGraph](https://github.com/prefrontal-systems/cortexgraph) also use.

### Multi-Agent Orchestration

[7 coordination strategies](https://docs.agentos.sh/features/agency-api) for teams of specialized agents:

| Strategy | Description | Use Case |
|----------|-------------|----------|
| Sequential | Linear pipeline, each agent refines previous output | Editing chains, translation pipelines |
| Parallel | Fan-out to all agents simultaneously | Research, brainstorming, redundancy |
| Debate | Agents argue positions over several rounds, then a judge call gives a verdict on which side prevailed | Decision-making under uncertainty |
| Review loop | A producer and a reviewer iterate until the reviewer approves or `maxRounds` (default 3) runs out | Content QA, code review |
| Hierarchical | Manager delegates to specialized workers | Task decomposition |
| Graph (DAG) | Each agent starts once the agents it `dependsOn` have finished, with their outputs as context | Complex multi-step workflows |
| Panel | Independent seats evaluate an input separately and combine structured verdicts | Multi-seat evaluations and reviews |

Agents in an agency work from each other's outputs. In a sequential chain, each agent gets the previous one's answer. In a graph, it gets its predecessors' answers. In a review loop, the reviewer sends feedback back to the producer until it approves or `maxRounds` runs out.

Pair `strategy: 'hierarchical'` with `emergent: { enabled: true }` and the manager LLM gets `spawn_specialist` alongside its `delegate_to_<name>` tools. Calling it creates a sub-agent at runtime through [`EmergentAgentForge`](https://docs.agentos.sh/api/classes/EmergentAgentForge). If [`EmergentAgentJudge`](https://docs.agentos.sh/api/classes/EmergentAgentJudge) approves the specialist in its safety review, the specialist joins the live roster and `delegate_to_<spawned-role>` becomes available on the next turn. You can set limits with `planner.maxSpecialists` and `planner.maxJudgeCalls` and add an optional `beforeEmergent` gate for human review. [Hierarchical + emergent agent spawning](https://docs.agentos.sh/architecture/emergent-agency-system) walks through an example.

[One captured run](/demo/emergent-spawning.html) uses a script adapted from `examples/emergent-hierarchical-spawning.mjs`. The brief asks for a security audit and allows one new specialist. The team starts with a researcher and a writer. The manager calls `spawn_specialist`, EmergentAgentJudge approves the spec, and `security_auditor` joins the roster at the `[FORGE]` line.

The committed example asks for a survey of RAG literature and allows up to three specialists. Run it from a clone of [framerslab/agentos](https://github.com/framerslab/agentos) because the script imports the built `dist/` and the npm package leaves out `examples/`. Run `pnpm install && pnpm build`, set your key with `export OPENAI_API_KEY=...`, then run `node examples/emergent-hierarchical-spawning.mjs`.

### Emergent Tool Forging

Agents [create new tools at runtime](https://docs.agentos.sh/features/emergent-capabilities) when no existing tool fits the task:

- **Compose mode** chains calls to existing tools.
- **Sandbox mode**: generates new JavaScript and runs it under a wall-clock timeout, by default in a `node:vm` context that measures memory without capping it (the optional QuickJS executor isolates the code and caps its memory)

An [`EmergentJudge`](https://docs.agentos.sh/api/classes/EmergentJudge) reviews each tool for safety and correctness before it can run. Approved tools start at `session`. A tool moves to `agent` automatically after five uses if it has a success rate of at least 0.8 and passes a two-judge review. The host sets `shared`, the last of the [3 trust tiers](https://docs.agentos.sh/features/emergent-capabilities), through the registry. The [`EmergentToolRegistry`](https://docs.agentos.sh/api/classes/EmergentToolRegistry) tracks usage and confidence scores.

### Production Infrastructure

- **[15 text model providers](https://github.com/framerslab/agentos/blob/master/src/api/runtime/provider-defaults.ts)** with automatic fallback chains: OpenAI, Anthropic, Gemini, Ollama, OpenRouter, Requesty, LiteLLM, Groq, Together, Mistral, xAI, MiniMax, plus [CLI bridges](https://docs.agentos.sh/features/cli-providers) for Claude Code, Gemini CLI, and Codex
- **[37 channel adapters](https://docs.agentos.sh/features/channels)**: Telegram, Discord, Slack, WhatsApp, email, webchat, Twitter/X, Instagram, Reddit, Bluesky, Mastodon, and [26 more](https://docs.agentos.sh/features/channels)
- **[6 guardrail packs](https://docs.agentos.sh/features/guardrails)** cover [PII redaction](https://docs.agentos.sh/features/safety-primitives) (regex patterns, an NLP prefilter and a local NER model, with an optional LLM judge), [toxicity and NSFW classifiers](https://docs.agentos.sh/features/guardrails-architecture), [grounding guards](https://docs.agentos.sh/features/citation-verification), [code safety scanning](https://docs.agentos.sh/features/guardrails), topicality enforcement, and content policy.
- **[Multimodal RAG](https://docs.agentos.sh/features/multimodal-rag)**: [7 vector backends](https://docs.agentos.sh/features/rag-memory) (SQLite to Qdrant), [4 retrieval strategies](https://docs.agentos.sh/features/rag-memory), [GraphRAG](https://docs.agentos.sh/features/rag-memory) with [Louvain community detection](https://doi.org/10.1088/1742-5468/2008/10/P10008) ([Blondel et al., 2008](https://doi.org/10.1088/1742-5468/2008/10/P10008)), [8 document loaders](https://docs.agentos.sh/features/multimodal-rag)
- **[Voice pipeline](https://docs.agentos.sh/features/voice-pipeline)**: [11 STT providers](https://docs.agentos.sh/features/voice-pipeline), [10 TTS providers](https://docs.agentos.sh/features/voice-pipeline), VAD, speaker diarization, [telephony](https://docs.agentos.sh/features/telephony-providers) via Twilio, Telnyx, Plivo
- **[Graph-based orchestration](https://docs.agentos.sh/features/workflow-dsl)**: `workflow()` for deterministic DAGs, `AgentGraph` for conditional routing and custom control flow, `mission()` for planner-driven orchestration
- **[OpenTelemetry observability](https://docs.agentos.sh/features/cost-optimization)**: opt-in OTEL export, cost tracking, token usage, session audit logs

### TypeScript Native

AgentOS is ESM-first, with TypeScript types and [Zod-validated structured output](https://docs.agentos.sh/features/structured-output). The [TypeDoc API reference](https://docs.agentos.sh/api) covers exports from the package root (`@framers/agentos`, built from `src/index.ts`). Subpath-only exports fall outside that reference. For example, `WebSearchService` ships under `@framers/agentos/cognition/web-search`.

## How AgentOS Compares

| Capability | AgentOS | [LangGraph](https://www.langchain.com/langgraph) | [CrewAI](https://crewai.com) | [Mastra](https://mastra.ai) | [VoltAgent](https://voltagent.dev/) |
|------------|---------|-----------|--------|--------|-----------|
| Language | TypeScript | Python + JS | Python | TypeScript | TypeScript |
| Cognitive memory | [8 mechanisms](https://docs.agentos.sh/features/cognitive-memory) + Ebbinghaus decay | Checkpoints | Short/long-term | Working memory, semantic recall, observational memory | Conversation + RAG |
| Personality | [HEXACO 6-factor](https://docs.agentos.sh/features/cognitive-memory-guide) | None | Role descriptions | None | None |
| Channel adapters | [37](https://docs.agentos.sh/features/channels) | None | None | [Slack, Discord, Telegram, WhatsApp and more](https://mastra.ai/docs/channels) | None |
| Voice pipeline | [11 STT + 10 TTS](https://docs.agentos.sh/features/voice-pipeline) | None | None | [TTS, STT, speech-to-speech](https://mastra.ai/reference/voice/overview) | [TTS, STT](https://voltagent.dev/docs/agents/voice/) |
| Guardrails | [6 packs](https://docs.agentos.sh/features/guardrails) | Middleware | Basic | [Processors](https://mastra.ai/docs/agents/guardrails) | Module |
| Tool forging | [Runtime creation](https://docs.agentos.sh/features/emergent-capabilities) | None | None | None | None |

See [AgentOS vs LangGraph vs CrewAI vs Mastra vs VoltAgent](/blog/agentos-vs-langgraph-vs-crewai) for the full comparison.

## What we measured (and what we didn't)

We use [agentos-bench](https://github.com/framerslab/agentos-bench) to measure memory. Our best LongMemEval-S score so far is 87.8%, with `gpt-6.3-astra` and a reranker (`82.6%` on a second judge, and `74.2%` through the live `gmi()` runtime on `gpt-6.2-sol`). The runs below are from April. The [benchmark audit](/blog/memory-benchmark-transparency-audit/) lists the records you need to check an answer.

- **LongMemEval-S.** AgentOS and EmergenceMem Simple Fast both used GPT-4o for answers in our single-reader comparison. AgentOS scored 84.2% and Simple Fast scored 80.6%. Others publish higher scores: Emergence reports [86.0%](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag) for its internal system, Supermemory reports 94.0%, Mem0 reports 94.4% for Mem0 Cloud, Mastra reports 94.87% for Observational Memory with `gpt-5-mini`, and `JordanMcCann/agentmemory` reports 96.2% with Claude Opus 4.6.
- **A separate AgentOS run.** We selected an answer model for each question type and got [85.6%](/blog/agentos-memory-sota-longmemeval/). We used the same 500 questions to choose that rule and to score it. The run averaged four seconds per question. The [AgentOS source](https://github.com/framerslab/agentos/blob/master/LICENSE) is under Apache 2.0.
- **LongMemEval-M** gives each question about 1.5M tokens of history, and AgentOS scored 70.2%. We had tuned the choice of answer model on the same questions. The benchmark paper’s best GPT-4o setup scores 72.0%.

<details>
<summary>April configurations, confidence intervals, and cost accounting</summary>

Our April runs include configurations, commands, and bootstrap intervals from 10,000 resamples (committed run records are Git LFS pointers). On LongMemEval-S, the `$0.0090` per correct answer covers reader and judge tokens, excluding embedding and reranking fees. On LongMemEval-M (`500` sessions per haystack, reader top-K=5), AgentOS scored `70.2%` (`[66.0%, 74.0%]`) at `$0.0078` per correct answer. In the original LongMemEval paper ([Wu et al., ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813)), GPT-4o answers every question: At Top-5, our score sits `4.5` points above the paper's round-level configuration (`65.7%`) and `1.2` points below its session-level configuration (`71.4%`), and `1.8` points below the paper's best score (`72.0%` at round-level Top-10).

</details>

We benchmark vendors only when they ship a complete standalone setup we can run. We claim a cost multiple only when the reader model and configuration match across the two systems. We document the judges, sample sizes, false-positive probes for the judges, and adversarial calibration in [agentos-bench/docs](https://github.com/framerslab/agentos-bench/tree/master/docs).

If you spot an error in the results, file an issue on agentos-bench. We'll correct it or retract the claim.

## Get Started

- [Documentation](https://docs.agentos.sh)
- [GitHub](https://github.com/framerslab/agentos)
- [Discord](https://wilds.ai/discord)
- [npm](https://www.npmjs.com/package/@framers/agentos)
- [How to Build a TypeScript AI Agent in 5 Minutes](/blog/build-typescript-ai-agent-5-minutes)
- [Adaptive vs. Emergent Intelligence](/blog/adaptive-vs-emergent)
- [Paracosm launch](/blog/paracosm-launch), the simulation product built on AgentOS

## Python, providers, personality and phone calls

We built AgentOS in TypeScript to run inside JavaScript and TypeScript applications. From a Python application, you can call it through a service you run on Node.

Our [framework comparison](/blog/agentos-vs-langgraph-vs-crewai) shows how the search examples fit together in TypeScript and Python.

AgentOS ships with 15 text model providers. If your endpoint speaks the OpenAI API, set a custom `baseUrl` on the `openai` provider. For a provider with its own API, write an adapter class that implements [`IProvider`](https://github.com/framerslab/agentos/blob/master/src/core/llm/providers/IProvider.ts) and add a case in `AIModelProviderManager`. The smallest adapters, xAI's and Groq's, delegate to the OpenAI adapter in about 100 lines of code. Provider adapters use an interface separate from the agent.

Personality is optional. When you pass `personality`, each trait above 0.65 or below 0.35 adds a directive to the system prompt. Give a cognitive memory manager the same traits and it uses them to tune seven of its eight mechanisms. An `AgentGraph` can also route on a trait value with `addPersonalityEdge`. Leave `personality` unset and the runtime stays personality-neutral.

RAG retrieves documents, and cognitive memory can use it as one of its retrievers. Cognitive memory also handles short-term context, episodic memory (events with time and emotion), and semantic memory (facts and relationships). It uses Ebbinghaus-style decay to model forgetting. The [Cognitive Memory docs](https://docs.agentos.sh/features/cognitive-memory) walk through each mechanism and cite the original research.

Pair the voice pipeline (11 STT providers and 10 TTS providers) with a telephony adapter from the channels system to run an agent over a phone call. We cover the companion side of the same stack in [a case study with Wilds.ai](/blog/ai-companion-case-study-wilds).

AgentOS ships six guardrail packs covering topicality, toxicity, threats and NSFW content, grounding, PII redaction, code safety and content policy. They run on the full runtime you start with `AgentOS.create()`; `agent()` logs a warning and leaves the option unapplied. Each pack is an npm package (`@framers/agentos-ext-<name>`) with a README under [registry/curated/safety](https://github.com/framerslab/agentos-extensions/tree/master/registry/curated/safety) in agentos-extensions.

The classifiers pack's local ONNX model lacks a prompt-injection label. The pack only scores prompt injection if the local model fails to load and the pack falls back to an LLM judge you've supplied or to its keyword patterns.

The TypeScript example gives you a session to try. For a deployment, check the benchmark results, guardrail details, and provider support against what you're shipping. If you find a gap, file an issue.

AgentOS is [Apache 2.0 licensed](https://github.com/framerslab/agentos/blob/master/LICENSE). We built it at [Frame](https://frame.dev).
