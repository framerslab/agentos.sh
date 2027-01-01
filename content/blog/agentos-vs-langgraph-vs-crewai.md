---
title: "Six AI agent frameworks for TypeScript developers"
date: "2026-04-12"
updated: "2026-12-31"
excerpt: "We looked at AgentOS, LangGraph, CrewAI, Mastra, VoltAgent and the OpenAI Agents SDK. The examples show how to wire up search in TypeScript and Python."
author: "AgentOS Team"
category: "Comparison"
audience: "evaluator"
image: "/img/blog/og/agentos-vs-langgraph-vs-crewai.png"
keywords: "TypeScript AI agent frameworks, LangGraph, CrewAI, Mastra, VoltAgent, OpenAI Agents SDK, AgentOS"
---

What caused the 2008 financial crisis? We used that question to see how you’d give a research agent a search tool. Some examples are in Python. We wanted to see which parts of the job you’d have to write yourself if your app was in TypeScript.

The [AgentOS LongMemEval runs](/blog/agentos-memory-sota-longmemeval/) show why we care which model answered the questions. We changed the reader and got different scores with the same retrieval setup.

The examples in this post cover the setup for search. We didn’t time these snippets against each other.

## Six frameworks as of October 2026

TypeScript developers got a few more options in 2025 and 2026. [Mastra](https://mastra.ai) released [version 1.0 of its core package](https://www.npmjs.com/package/@mastra/core). [VoltAgent](https://voltagent.dev/) offered an open-source TypeScript platform with memory, RAG, and guardrails. [OpenAI released an Agents SDK](https://openai.github.io/openai-agents-js/) for TypeScript, and [Google launched the Agent Development Kit (ADK)](https://developers.googleblog.com/introducing-agent-development-kit-for-typescript-build-ai-agents-with-the-power-of-a-code-first-approach/) for TypeScript. [Strands Agents](https://strandsagents.com/) brought model-driven agent design to Node.js.

We built [AgentOS](https://agentos.sh). The table reflects the October 2026 comparison. The search providers and the amount of setup shown vary by framework, so counting lines won’t tell you which would take the least time to integrate.

## Quick Comparison Table

| Feature | AgentOS | LangGraph | CrewAI | Mastra | VoltAgent | OpenAI SDK |
|---------|---------|-----------|--------|--------|-----------|------------|
| **Language** | TypeScript | Python + JS | Python | TypeScript | TypeScript | TypeScript |
| **Architecture** | GMI (cognitive entities) | State graphs | Role-based crews | Agents + workflows | Supervisor agents | Lightweight agents |
| **Memory** | Cognitive ([Ebbinghaus decay](https://en.wikipedia.org/wiki/Forgetting_curve), [8 mechanisms](https://docs.agentos.sh/features/cognitive-memory)) | Conversation + checkpoints | Short/long-term + entity | History, working memory, semantic recall, observational memory | Conversation + RAG | Conversation |
| **LLM Providers** | [15](https://github.com/framerslab/agentos/blob/master/src/api/runtime/provider-defaults.ts) (OpenAI, Anthropic, Gemini, Ollama, etc.) | Via LangChain | OpenAI, Anthropic, Mistral + more | 40+ via [AI SDK](https://sdk.vercel.ai/) | Multi-provider | OpenAI; others through an [AI SDK adapter](https://openai.github.io/openai-agents-js/extensions/ai-sdk/) |
| **Guardrails** | [6 packs](https://docs.agentos.sh/features/guardrails) (PII, toxicity and NSFW classifiers, code safety, grounding, content policy, topicality) | Content moderation middleware | Basic output validation | [Guardrail processors](https://mastra.ai/docs/agents/guardrails) | Guardrails module | [Input, output and tool guardrails](https://openai.github.io/openai-agents-js/guides/guardrails/) |
| **Multi-Agent** | [7 strategies](https://docs.agentos.sh/features/agency-api) + emergent teams | State graph orchestration | Role-based crew orchestration | Workflow engine | [Supervisor orchestration](https://voltagent.dev/) | Handoffs |
| **Channels** | [37 adapters](https://docs.agentos.sh/features/channels) (Telegram, WhatsApp, Discord, Slack, etc.) | None built-in | None built-in | [Slack, Discord, Telegram, WhatsApp and more](https://mastra.ai/docs/channels) | None built-in | None built-in |
| **Voice** | Full pipeline ([STT, TTS, VAD](https://docs.agentos.sh/features/voice-pipeline)) | None built-in | None built-in | [TTS, STT, speech-to-speech](https://mastra.ai/reference/voice/overview) | [TTS, STT](https://voltagent.dev/docs/agents/voice/) | [Realtime voice agents](https://openai.github.io/openai-agents-js/guides/voice-agents/) |
| **Personality** | [HEXACO trait system](https://docs.agentos.sh/features/cognitive-memory-guide) | None | Role descriptions | None | None | None |
| **Tool Forging** | [Runtime tool creation](https://docs.agentos.sh/features/emergent-capabilities) | None | None | None | None | None |
| **Self-Hosted** | Yes (`npm install`) | Yes | Yes | Yes | Yes | Yes |
| **License** | Apache 2.0 | MIT | MIT | MIT + Enterprise | MIT | MIT |
| **GitHub stars, April 2026** | [71](https://github.com/framerslab/agentos) | [~29,000](https://github.com/langchain-ai/langgraph) | [~48,600](https://github.com/crewAIInc/crewAI) | [~22,900](https://github.com/mastra-ai/mastra) | [~7,900](https://github.com/VoltAgent/voltagent) | [~3,200](https://github.com/openai/openai-agents-js) |

<div id="code-comparison-same-task-five-frameworks" class="scroll-mt-24"></div>

## How five frameworks connect an agent to search

The task is to give a research agent a web search tool and ask it what caused the 2008 financial crisis. AgentOS and LangGraph use Tavily. CrewAI assigns the question to a research analyst with Serper. The Mastra snippet calls the agent and leaves the search tool’s implementation as a placeholder. The VoltAgent snippet stops at registering the researcher with its search tool. We have no OpenAI Agents SDK snippet here.

### AgentOS

```typescript
import { agent } from '@framers/agentos';
import { WebSearchService, TavilyProvider } from '@framers/agentos/cognition/web-search';

// Needs ANTHROPIC_API_KEY and TAVILY_API_KEY in the environment.
const search = new WebSearchService();
search.registerProvider(new TavilyProvider(process.env.TAVILY_API_KEY!));

const researcher = agent({
  provider: 'anthropic',
  model: 'claude-sonnet-5-5',
  instructions: 'You are a research assistant.',
  tools: {
    web_search: {
      description: 'Search the web. Returns titles, URLs and snippets.',
      parameters: {
        type: 'object',
        properties: { query: { type: 'string' } },
        required: ['query'],
      },
      execute: async ({ query }) => search.search(query, { maxResults: 3 }),
    },
  },
  personality: { openness: 0.9, conscientiousness: 0.8 },
});

const answer = await researcher.generate('What caused the 2008 financial crisis?');
console.log(answer.text);
```

### LangGraph (Python)

```python
from langgraph.prebuilt import create_react_agent
from langchain_anthropic import ChatAnthropic
from langchain_community.tools import TavilySearchResults

model = ChatAnthropic(model="claude-sonnet-5-5")
tools = [TavilySearchResults(max_results=3)]

agent = create_react_agent(model, tools)
result = agent.invoke({
    "messages": [{"role": "user", "content": "What caused the 2008 financial crisis?"}]
})
```

### CrewAI (Python)

```python
from crewai import Agent, Task, Crew
from crewai_tools import SerperDevTool

researcher = Agent(
    role="Research Analyst",
    goal="Find sourced background information",
    backstory="You are a thorough research analyst.",
    tools=[SerperDevTool()],
)

task = Task(
    description="What caused the 2008 financial crisis?",
    agent=researcher,
    expected_output="A detailed analysis"
)

crew = Crew(agents=[researcher], tasks=[task])
result = crew.kickoff()
```

### Mastra

This sketch assumes you’ve configured the provider and defined `webSearch` in your app.

```typescript
import { Agent } from '@mastra/core';

const agent = new Agent({
  name: 'researcher',
  model: anthropic('claude-sonnet-5-5'),
  instructions: 'You are a research assistant.',
  tools: { webSearch }, // supply your own search tool
});

const result = await agent.generate('What caused the 2008 financial crisis?');
```

### VoltAgent

This sketch assumes you’ve imported `VercelAIProvider` and defined `webSearchTool` in your app. It registers the researcher and stops before asking the question.

```typescript
import { Agent, VoltAgent } from "@voltagent/core";

const researcher = new Agent({
  name: "researcher",
  description: "Research assistant",
  llm: new VercelAIProvider(),
  tools: [webSearchTool],
});

const volt = new VoltAgent({ agents: { researcher } });
```

## Where Each Framework Excels

### AgentOS: Cognitive Agents with Personality, Memory, and Safety

In the full runtime, and with `agent({ runtime: 'gmi' })`, each session gets a GMI (Generalized Mind Instance) that holds its persona, mood, working memory, and history. A plain `agent()` calls the model directly and keeps each session’s message history in process memory.

The [HEXACO personality system](https://docs.agentos.sh/features/cognitive-memory-guide) shapes how the agent communicates and makes decisions. It draws on the [six-factor model](https://en.wikipedia.org/wiki/HEXACO_model_of_personality_structure) validated in [psycholexical studies in seven languages](https://doi.org/10.1037/0022-3514.86.2.356). [Cognitive memory](https://docs.agentos.sh/features/cognitive-memory) uses [Ebbinghaus decay curves](https://en.wikipedia.org/wiki/Forgetting_curve) and [8 mechanisms modeled on published memory research](https://docs.agentos.sh/api/classes/CognitiveMechanismsEngine), including [reconsolidation](https://doi.org/10.1038/35021052) and [retrieval-induced forgetting](https://doi.org/10.1037/0278-7393.20.5.1063).

What AgentOS ships:

- **[Runtime tool forging](https://docs.agentos.sh/features/emergent-capabilities)**: agents create new tools at runtime, reviewed by an [LLM-as-judge](https://docs.agentos.sh/api/classes/EmergentJudge) before activation
- **[37 channel adapters](https://docs.agentos.sh/features/channels)**: Telegram, WhatsApp, Discord, Slack, email, and 32 more
- **[Voice pipeline](https://docs.agentos.sh/features/voice-pipeline)**: 11 STT + 10 TTS providers, VAD, speaker diarization, [telephony](https://docs.agentos.sh/features/telephony-providers)
- **[6 guardrail packs](https://docs.agentos.sh/features/guardrails)**: PII redaction, toxicity and NSFW classification, code safety, grounding verification, content policy, topicality enforcement
- **[7 multi-agent strategies](https://docs.agentos.sh/features/agency-api)**: sequential, parallel, debate, review loop, hierarchical, graph DAG, panel

We built AgentOS for long-running agents with distinct personalities, bots that run across messaging channels, voice apps, and simulations. The guardrail packs run on the full runtime you start with `AgentOS.create()`. `agent()` and `agency()` leave them unapplied.

### LangGraph: Complex Deterministic Workflows

The [LangGraph](https://www.langchain.com/langgraph) search example attaches Tavily to a prebuilt agent. When you define a workflow yourself, [state graphs](https://langchain-ai.github.io/langgraph/) use nodes for computation and edges to decide what runs next. LangChain provides hundreds of integrations. [LangSmith](https://smith.langchain.com/) handles tracing and evaluation, and [LangGraph Cloud](https://www.langchain.com/langgraph) hosts execution.

In LangGraph, you can call MCP tools from graph nodes and stream the results.

LangGraph fits complex workflows where you need to spell out the branches, especially if your team works in Python or already uses LangChain.

### CrewAI: Role-Based Multi-Agent Teams

The [role-based metaphor](https://docs.crewai.com/) in [CrewAI](https://crewai.com) comes down to the role, goal, and backstory you give each agent. In the search example, the researcher is a `Research Analyst`. CrewAI had [~48,600 GitHub stars](https://github.com/crewAIInc/crewAI) in April 2026.

CrewAI gives Python teams a way to prototype agents that work together, with a community to draw on when they get stuck.

### Mastra: TypeScript-First LLM Orchestration

[Mastra](https://mastra.ai) comes from the [team behind Gatsby](https://github.com/mastra-ai/mastra). It connects to [40+ LLM providers](https://mastra.ai/docs/frameworks/ai-sdk) through the [Vercel AI SDK](https://sdk.vercel.ai/), includes a workflow engine, and supports [MCP servers](https://mastra.ai/docs/agents/mcp-guide). It had [~22,900 stars](https://github.com/mastra-ai/mastra) in April 2026 and [$13M in Y Combinator-backed funding](https://mastra.ai).

A personality model and runtime tool creation are outside Mastra’s feature set in this October 2026 comparison.

Mastra fits TypeScript teams that want to wire up model calls, integrate with Next.js, and automate workflows.

### VoltAgent: Agent Engineering Platform

[VoltAgent](https://voltagent.dev/) is open source and includes memory, RAG, guardrails, tools, voice, and workflows. Its [Supervisor Agent pattern](https://github.com/VoltAgent/voltagent) coordinates agents with different specialties.

VoltAgent fits teams that want observability, evals, and monitoring built in.

### OpenAI Agents SDK: Simplest Path to Working Agent

The [OpenAI Agents SDK](https://openai.github.io/openai-agents-js/) keeps the API small and builds in tool use and agent handoffs. OpenAI presents it as the successor to Swarm, its earlier agent experiment.

OpenAI models work out of the box. To use another provider’s models, use the AI SDK adapter in `@openai/agents-extensions` or write a model provider.

If you already use OpenAI models and need a simple workflow, the SDK gives you a short path to a working agent.

## When NOT to Use AgentOS

- **Community.** AgentOS has the smallest community of the six. In April it had 71 GitHub stars and CrewAI had about 48,600.
- **You're a Python team.** AgentOS is TypeScript-first. Use LangGraph or CrewAI.
- **You want the most LLM providers through one interface.** Mastra's AI SDK integration covers 40+ providers.
- **You need enterprise support with SLAs today.** CrewAI and LangChain have enterprise tiers.

## When AgentOS Is the Right Choice

- You want to set your agent’s **personality** as trait values and keep them across sessions
- **Memory.** You want to recall facts across chats and control how older memories fade or change.
- You deploy to **messaging channels**: Telegram, WhatsApp, Discord, Slack out of the box
- **You need safety checks** and can run the full runtime: 6 guardrail packs covering PII, toxicity, generated code, grounding, content policy and topicality
- You're building in **TypeScript** and want memory and personality in the same runtime as orchestration
- **Voice is part of the product**: built-in STT, TTS, VAD, telephony
- You want **one framework** for tools, memory, channels, guardrails, and orchestration
- You're building **agent simulations** where agents need distinct personalities and emergent behaviors

## Getting Started

```bash
npm install @framers/agentos
```

```typescript
import { generateText } from '@framers/agentos';

const result = await generateText({
  provider: 'openai',
  model: 'gpt-4o',
  prompt: 'Explain quantum entanglement.',
});

console.log(result.text);
```

- [Documentation](https://docs.agentos.sh)
- [GitHub](https://github.com/framerslab/agentos)
- [npm](https://www.npmjs.com/package/@framers/agentos)
- [Discord](https://wilds.ai/discord)

## FAQ

### Which framework should I pick if I'm starting from zero?

As of October 2026, LangGraph fits deterministic workflows where you define each step as a graph node. Mastra fits TypeScript orchestration and has a growing set of memory features. AgentOS fits agents that need measurable personality, cognitive memory, tools they can create at runtime, and built-in guardrails.

<div id="are-the-benchmark-numbers-in-this-post-compared-at-the-same-answer-llm" class="scroll-mt-24"></div>

### Where can I see the LongMemEval setup?

Our [LongMemEval write-up](/blog/agentos-memory-sota-longmemeval/) lists the reader models, retrieval settings and commands for the AgentOS runs.

### Can I migrate from LangGraph to AgentOS without rewriting my graph?

Start with one node. If it calls a model or a tool, you can usually express that call in `workflow()` or `AgentGraph`. A custom Python state transition needs a TypeScript handler. We’d check what that node reads, what it changes and how the graph resumes after an error before estimating the work.

### How does AgentOS handle LLM providers?

The [`IProvider` interface](https://github.com/framerslab/agentos/blob/master/src/core/llm/providers/IProvider.ts) covers completions, streaming, embeddings and model listing. `generateText`, `agent()` and `agency()` use these adapters. For an OpenAI-compatible endpoint, give the `openai` provider your own `baseUrl`.

### Where does AgentOS lose to a competitor?

In the October 2026 comparison, LangGraph gives Python teams mature LangChain integrations. Mastra Cloud offers a hosted control plane and a UI where non-engineers can build flows. The OpenAI Agents SDK keeps a simple wrapper around the OpenAI Responses API short. On long-chat recall, Mastra publishes 94.87% on LongMemEval-S for Observational Memory with `gpt-5-mini` (alongside ContextStream at 96.8% on Claude Opus 5.5, Mem0 at 94.4% cloud, and Supermemory at 94.0%), while our best run scored 87.8% with `gpt-6.3-astra` and a reranker.

We tested four systems on LongMemEval-S and five on LoCoMo. Each system answered the same questions within each [test](https://github.com/framerslab/agentos-bench).

| Open evaluation (`agentos-bench`) | Top score | AgentOS | Other libraries |
| --- | --- | --- | --- |
| LongMemEval-S, 20 unseen questions (`gpt-4o-mini`) | Mastra `semanticRecall` **19/20** | **18/20** (`22.0 s` avg) | ElizaOS 18/20 (`106.9 s`), Mem0 13/20 (`480.0 s`) |
| LoCoMo two-speaker recall (`N = 100`, `gpt-4o`) | AgentOS & Mastra `semanticRecall` **68/100** | **68/100** (`21.7 s` load) | Mastra 68/100 (`518.0 s`), ElizaOS 62/100 (`108.4 s`), agentmemory (rohitg00) 60/100 (`1,405.1 s`), Mem0 44/100 (`6,209.1 s`) |

The top four LoCoMo scores were within the run’s noise. On 30 December, AgentOS scored 54 of 100 with `gpt-4o-mini` as reader. We did not repeat that run on 31 December.

The research example starts with one question and a search tool. We reach for AgentOS when the job also calls for memory, personality, tools the agent can create as it runs, and guardrails.

---

**AgentOS** is built by [Frame](https://frame.dev). See [Wilds.ai](https://wilds.ai) for AI game worlds powered by AgentOS.

*The star counts are from April 2026. We last compared features in October and edited the article in December. Check the linked documentation for the version you use.*
