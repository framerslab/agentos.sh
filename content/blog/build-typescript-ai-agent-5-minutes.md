---
title: "Build a TypeScript agent with memory in AgentOS"
date: "2026-04-12"
updated: "2026-12-28"
excerpt: "In one example a TypeScript assistant recalls what Sarah told it in a previous session. In another it compares the claims in an answer with retrieved passages."
author: "AgentOS Team"
category: "Tutorial"
audience: "engineer"
image: "/img/blog/og/build-typescript-ai-agent-5-minutes.png"
keywords: "TypeScript agent tutorial, AgentOS, session memory, citation verification, web search"
---

The first script asks `gpt-4o` to explain the Monty Hall problem and prints the reply. You’ll need an OpenAI key for that call. The [AgentOS package](https://github.com/framerslab/agentos/blob/master/package.json) specifies Node 22 or newer.

Save the first example as `monty.ts`. Once you’ve installed the package and set `OPENAI_API_KEY`, run `npx tsx monty.ts` in a project with `"type": "module"` in `package.json`. The later web search examples also use `TAVILY_API_KEY`. The model and search providers may charge for those calls.

If you get stuck setting up your first agent, ask in [Discord](https://wilds.ai/discord). We monitor it. To run the AgentOS repository's [examples/](https://github.com/framerslab/agentos/tree/master/examples), clone the repo and run `pnpm install && pnpm build` first. The examples import the built `dist/`, and `high-level-api.mjs` is the closest match to this tutorial.

## Step 1: Install

```bash
npm install @framers/agentos
```

Set your API key:

```bash
export OPENAI_API_KEY=sk-your-key
# or ANTHROPIC_API_KEY, GEMINI_API_KEY, GROQ_API_KEY, etc.
```

The first script asks for `provider: 'openai'` and reads `OPENAI_API_KEY`. AgentOS ships with [15 text model providers](https://github.com/framerslab/agentos/blob/master/src/api/runtime/provider-defaults.ts). The table shows 14 common provider configurations and which model each uses by default.

| Provider | API Key Variable | Default model |
|----------|-----------------|---------------|
| [OpenAI](https://platform.openai.com/) | `OPENAI_API_KEY` | `gpt-4o` |
| [Anthropic](https://www.anthropic.com/) | `ANTHROPIC_API_KEY` | `claude-sonnet-5-5` |
| [Google Gemini](https://ai.google.dev/) | `GEMINI_API_KEY` | `gemini-3.8-flash` |
| [Ollama](https://ollama.ai/) | `OLLAMA_BASE_URL` (no key) | `llama3.2` |
| [Groq](https://groq.com/) | `GROQ_API_KEY` | `llama-3.3-70b-versatile` |
| [OpenRouter](https://openrouter.ai/) | `OPENROUTER_API_KEY` | `openai/gpt-4o` |
| [Requesty](https://www.requesty.ai/) | `REQUESTY_API_KEY` | `openai/gpt-4o` |
| [Together](https://www.together.ai/) | `TOGETHER_API_KEY` | `meta-llama/Llama-3.3-70B-Instruct-Turbo` |
| [Mistral](https://mistral.ai/) | `MISTRAL_API_KEY` | `mistral-large-latest` |
| [xAI](https://x.ai/) | `XAI_API_KEY` | `grok-2` |
| [LiteLLM](https://www.litellm.ai/) | `apiKey` and `baseUrl` options (your proxy) | None; set `model` to one your proxy serves |
| [MiniMax](https://www.minimax.io/) | `MINIMAX_API_KEY` | `MiniMax-M3.1-Flash` |
| [Claude Code CLI](https://docs.agentos.sh/features/cli-providers) | PATH detection | `claude-sonnet-5-5` via subscription |
| [Gemini CLI](https://docs.agentos.sh/features/cli-providers) | PATH detection | `gemini-3.5-flash` via subscription |

## Step 2: Generate Text

```typescript
import { generateText } from '@framers/agentos';

const result = await generateText({
  provider: 'openai',
  model: 'gpt-4o',
  prompt: 'Explain the Monty Hall problem.',
});

console.log(result.text);
```

That's one model call. `result.text` holds the explanation you print to the console.

## Step 3: Add Personality and Memory

Sarah tells the assistant her name and her field in a Monday session. On Friday she opens a new one and asks what to read next, so the assistant needs Monday’s message to answer.

```typescript
import { agent } from '@framers/agentos';

const assistant = agent({
  runtime: 'gmi',            // cognitive memory runs on the GMI runtime
  provider: 'openai',
  model: 'gpt-4o',
  instructions: 'You are a helpful research assistant.',
  personality: {
    openness: 0.9,           // explores ideas broadly
    conscientiousness: 0.85, // thorough and organized
    agreeableness: 0.7,      // warm, validates before offering alternatives
  },
  memory: true,              // embeds with text-embedding-3-small through OPENAI_API_KEY
});

// Monday: Sarah introduces herself
const monday = assistant.session('monday', { userId: 'user-7f3a' });
await monday.send('My name is Sarah and I study marine biology.');

// Friday: a new session for the same user
const friday = assistant.session('friday', { userId: 'user-7f3a' });
const reply = await friday.send('What do I study, and what should I read next?');
console.log(reply.text); // this turn's prompt carries what Sarah said on Monday

await assistant.close();
```

Each session keeps its own chat history on either runtime. With `runtime: 'gmi'` and `memory` set, the sessions also share a memory manager. It stores each user message under that user's `userId`, so Friday's session can recall what Sarah said on Monday when you open it with the same ID. If you leave out `runtime: 'gmi'`, `agent()` still keeps session history and warns that `memory` has no effect.

Monday and Friday are session names. Run both calls in the same process. We haven’t configured storage that survives a restart.

AgentOS can get embeddings from OpenAI, Gemini or Ollama. If you use Anthropic, Groq or xAI for chat, configure an embedding provider as well. OpenAI and Gemini need a key, and Ollama can run locally. You can name the provider and model with `memory: { embedding: { provider, model } }`.

### How Personality Works

[HEXACO personality traits](https://docs.agentos.sh/features/cognitive-memory-guide) shape how the agent talks. They come from the [six-factor model from personality psychology](https://hexaco.org/hexaco-inventory) ([Ashton & Lee, 2007](https://doi.org/10.1177/1088868306294907)). Each trait above 0.65 or below 0.35 adds one instruction to the system prompt. Values in between leave the prompt alone. On the GMI runtime, those same traits also tune seven of the eight memory mechanisms. One [survey of GPT-4-powered agents](https://arxiv.org/abs/2508.00742) found a coherent personality structure in partial alignment with HEXACO, and other models gave different profiles.

| Trait | High Value Effect | Low Value Effect |
|-------|------------------|-----------------|
| **Openness** | Explores tangential ideas, creative responses | Stays focused, conservative |
| **Conscientiousness** | Organized, thorough, detailed | Casual, brief |
| **Agreeableness** | Warm, accommodating | Direct, challenging |
| **Extraversion** | Enthusiastic, verbose | Reserved, concise |
| **Emotionality** | Empathetic, supportive | Analytical, detached |
| **Honesty-Humility** | Transparent, admits limitations | Confident, promotional |

### How Memory Works

[Cognitive memory](https://docs.agentos.sh/features/cognitive-memory) runs [8 mechanisms modeled on published memory research](https://docs.agentos.sh/api/classes/CognitiveMechanismsEngine) on top of a decay model that every trace follows. The list gives the decay model, two of the mechanisms and the types of memory:

- **[Ebbinghaus decay](https://en.wikipedia.org/wiki/Forgetting_curve)** is the model all eight use. Memories fade exponentially over time (R = e^(-t/S)), a finding [replicated and validated by Murre & Dros (2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4492928/). Memories of emotionally intense events decay more slowly. Above an intensity of 0.8, a memory is encoded as a flashbulb memory with five times the stability.
- **[Reconsolidation](https://doi.org/10.1038/35021052)**: retrieved memories drift toward the agent's current emotional context ([Nader et al., 2000](https://doi.org/10.1038/35021052)).
- **[Retrieval-induced forgetting](https://doi.org/10.1037/0278-7393.20.5.1063)**: retrieving one memory suppresses competing memories ([Anderson, Bjork & Bjork, 1994](https://doi.org/10.1037/0278-7393.20.5.1063)).
- **[Memory types](https://docs.agentos.sh/features/memory-system-overview)**: traces are episodic, semantic, procedural, prospective or relational, and a slot-based working memory holds the ones in focus.

AgentOS tracks how a memory changes over time. Two other memory projects you can look at are [Memory Bear](https://arxiv.org/html/2512.20651) and [CortexGraph](https://github.com/prefrontal-systems/cortexgraph).

## Step 4: Add Tools

```typescript
import { agent } from '@framers/agentos';
import { WebSearchService, TavilyProvider } from '@framers/agentos/cognition/web-search';

// Needs OPENAI_API_KEY and TAVILY_API_KEY in the environment.
const search = new WebSearchService();
search.registerProvider(new TavilyProvider(process.env.TAVILY_API_KEY!));

const researcher = agent({
  provider: 'openai',
  model: 'gpt-4o',
  instructions: 'You are a research assistant with access to web search.',
  tools: {
    web_search: {
      description: 'Search the web. Returns titles, URLs and snippets.',
      parameters: {
        type: 'object',
        properties: { query: { type: 'string' } },
        required: ['query'],
      },
      execute: async ({ query }) => search.search(query, { maxResults: 5 }),
    },
  },
});

const result = await researcher.generate(
  'What are the latest developments in room-temperature superconductors?'
);
console.log(result.text);
// The model calls web_search and answers from the results,
// within maxSteps (5 by default) model calls.
```

You give a tool a name, a description, a JSON Schema for its arguments and an `execute` function. `agent()` also accepts an `ExternalToolRegistry` or prompt-only tool schemas. `WebSearchService` sends each query to all the providers you register in parallel and combines their rankings. It supports Firecrawl, Tavily, Serper and Brave.

The [agentos-extensions](https://github.com/framerslab/agentos-extensions) registry has more than 100 curated extension packs, including news search, image search, browser automation and deep research. You can pass their `ITool` objects to `agent()` in the same tool map.

## Step 5: Check Answers Against Sources

Keep the `search` setup from step 4. If you’re working in the same file, add `embedText` to the existing AgentOS import and skip the duplicate import below.

```typescript
import { agent, embedText } from '@framers/agentos';
// `search` is the WebSearchService from step 4.

const sources = async (query: string) =>
  (await search.search(query, { maxResults: 5 })).map((r) => ({
    content: r.content ?? r.snippet,
    title: r.title,
    url: r.url,
  }));

const checked = agent({
  provider: 'openai',
  model: 'gpt-4o',
  instructions: 'You are a research assistant. Answer in short, factual sentences.',
  verifyCitations: {
    retrieve: sources,
    embedFn: async (texts) =>
      (await embedText({ provider: 'openai', input: texts })).embeddings,
  },
});

const answer = await checked.generate('What did the latest IPCC synthesis report conclude?');
console.log(answer.text);
for (const claim of answer.grounding?.claims ?? []) {
  console.log(claim.verdict, claim.confidence.toFixed(2), claim.text);
}
```

With [`verifyCitations`](https://docs.agentos.sh/features/citation-verification) enabled, `generate()` passes the prompt to `retrieve` to get sources. It breaks the answer into sentence-sized claims and scores each one by the cosine similarity between its embedding and the closest source's embedding. [`CitationVerifier`](https://docs.agentos.sh/api/classes/CitationVerifier) marks a claim `supported` at 0.6 or above, `unverifiable` below 0.3, and `weak` in between. If you pass an `nliFn`, the verifier marks a `supported` claim as `contradicted` when the NLI model finds a contradiction.

In this example, `supported` only tells you a passage cleared the similarity threshold. Two sentences can have almost every word in common and give you different numbers.

The check runs after the answer is written and never holds it back. If retrieval fails, `grounding` stays unset. On the default runtime, `session.send()` also runs the check, and `session.stream()` sets `grounding` to a promise that settles when the text finishes. The `stream()` method skips the check, as do sessions on the GMI runtime.

## Where Guardrails Run

If you pass `guardrails` or `security` to `agent()`, it logs a warning naming the option and leaves it unapplied. Its [capability contract](https://github.com/framerslab/agentos/blob/master/src/api/runtime/capabilityContract.ts) lists both as accepted but deferred. The [6 guardrail packs](https://docs.agentos.sh/features/guardrails) run on the full runtime. Start it with `AgentOS.create()` to have it evaluate each guardrail you register against the user's input and the agent's output.

| Guardrail | Detection Method | What It Catches |
|-----------|-----------------|-----------------|
| **[PII Redaction](https://docs.agentos.sh/features/safety-primitives)** | Regex patterns, an NLP prefilter and a local NER model; an LLM judge is optional and off by default | Names, emails, SSNs, credit cards, addresses |
| **[ML Classifiers](https://docs.agentos.sh/features/guardrails-architecture)** | A local ONNX model (`Xenova/toxic-bert`); when it can't load, an LLM judge (if you pass one) and then keyword patterns | Toxicity, NSFW content, threats; prompt injection only on the fallbacks, since the ONNX model has no injection label |
| **[Topicality](https://docs.agentos.sh/features/guardrails)** | Embedding-based topic matching on user input, with LLM and keyword fallbacks | Off-topic messages, scope violations |
| **[Code Safety](https://docs.agentos.sh/features/guardrails)** | OWASP pattern scanning | Command injection, XSS, SQL injection in generated code |
| **[Grounding Guard](https://docs.agentos.sh/features/citation-verification)** | NLI-based claim verification | Hallucinated facts not supported by RAG sources |
| **[Content Policy](https://docs.agentos.sh/features/creating-guardrails)** | Keyword pre-filter on the stream, LLM judge on the final reply | Policy violations, blocked or rewritten |

`agency()` reports the guardrail ids it is given as not enforced, so on that path too the packs need the full runtime.

<div id="full-example-67-lines" class="scroll-mt-24"></div>

## Two calls in one TypeScript file

The session call uses memory. Sessions on the GMI runtime skip the citation check, so only the `generate()` call is checked. For the `generate()` call we also print each claim beside the start of its closest source and the URL, when available. Read the passage before you trust the similarity score. This example has no `nliFn`, so it can miss [a contradiction in an otherwise close match](/blog/checking-ai-citations-against-source-records/).

```typescript
import { agent, embedText } from '@framers/agentos';
import { WebSearchService, TavilyProvider } from '@framers/agentos/cognition/web-search';

// Needs OPENAI_API_KEY and TAVILY_API_KEY in the environment.
const search = new WebSearchService();
search.registerProvider(new TavilyProvider(process.env.TAVILY_API_KEY!));

const sources = async (query: string) =>
  (await search.search(query, { maxResults: 5 })).map((r) => ({
    content: r.content ?? r.snippet,
    title: r.title,
    url: r.url,
  }));

const myAgent = agent({
  // LLM, on the GMI runtime so that memory applies
  runtime: 'gmi',
  provider: 'openai',
  model: 'gpt-4o',
  instructions: `You are a knowledgeable research assistant.
    You search the web for current information
    and cite your sources.`,

  // Personality (HEXACO six-factor model)
  personality: {
    openness: 0.9,
    conscientiousness: 0.85,
    agreeableness: 0.7,
    extraversion: 0.6,
    emotionality: 0.3,
    honestyHumility: 0.95,
  },

  // Cognitive memory shared by this agent's sessions
  memory: true,

  // Tools
  tools: {
    web_search: {
      description: 'Search the web. Returns titles, URLs and snippets.',
      parameters: {
        type: 'object',
        properties: { query: { type: 'string' } },
        required: ['query'],
      },
      execute: async ({ query }) => sources(query),
    },
  },

  // Compare claims with the sources retrieved for a turn
  verifyCitations: {
    retrieve: sources,
    embedFn: async (texts) =>
      (await embedText({ provider: 'openai', input: texts })).embeddings,
  },
});

// A session: history, memory and tools
const session = myAgent.session('briefing', { userId: 'user-7f3a' });
const reply = await session.send('What happened in tech this week?');
console.log(reply.text);

// generate(): one turn without memory, plus the citation check
const answer = await myAgent.generate('Which chips launched this week?');
console.log(answer.grounding?.supportedRatio);
for (const claim of answer.grounding?.claims ?? []) {
  console.log(claim.text, claim.verdict);
  console.log(claim.sourceSnippet, claim.sourceRef);
}

await myAgent.close();
```

## What's Next

- **[Deploy to messaging channels](https://docs.agentos.sh/features/channels)**: [37 adapters](https://docs.agentos.sh/features/channels) including Telegram, WhatsApp, Discord, Slack
- **[Add voice](https://docs.agentos.sh/features/voice-pipeline)**: [11 STT providers](https://docs.agentos.sh/features/voice-pipeline), [10 TTS providers](https://docs.agentos.sh/features/voice-pipeline), VAD, and [telephony](https://docs.agentos.sh/features/telephony-providers) via Twilio, Telnyx, Plivo
- **[Build multi-agent teams](https://docs.agentos.sh/features/agency-api)**: [7 coordination strategies](https://docs.agentos.sh/features/agency-collaboration) with [emergent tool forging](https://docs.agentos.sh/features/emergent-capabilities)
- **[Graph-based orchestration](https://docs.agentos.sh/features/workflow-dsl)**: `workflow()`, `AgentGraph`, and `mission()` for complex pipelines
- **[Full documentation](https://docs.agentos.sh)**: guides, [API reference](https://docs.agentos.sh/api), and architecture

```bash
npm install @framers/agentos
```

- [GitHub](https://github.com/framerslab/agentos)
- [npm](https://www.npmjs.com/package/@framers/agentos)
- [Documentation](https://docs.agentos.sh)
- [Discord](https://wilds.ai/discord)

## FAQ

### What's the minimum Node version?

The [package manifest](https://github.com/framerslab/agentos/blob/master/package.json) specifies Node 22 or newer. Check `node --version` in the shell where you’ll run the example.

### Can I use this without an OpenAI API key?

AgentOS detects the provider you configure. You can set `ANTHROPIC_API_KEY` for Claude or `GEMINI_API_KEY` for Gemini. To run [Ollama](https://ollama.ai/) locally without a key, set `OLLAMA_BASE_URL`. AgentOS resolves models the same way across providers. If you turn on cognitive memory, you'll also need an embedding model from OpenAI, Gemini or Ollama.

### How does cognitive memory persist between sessions?

Cognitive memory lives in the running process. With `runtime: 'gmi'` and `memory` set, the agent's sessions share one memory manager backed by an in-memory vector store and knowledge graph. Open a session with the same `userId` to recall what that user said earlier. A session without a `userId` can only recall its own history.

That memory lasts until the process exits or you call `agent.close()`. To keep it across restarts, replace `memory` with a `memoryProvider` backed by your own store. `agent()` calls the provider's `getContext()` before each model call and `observe()` after each turn. The [cognitive memory docs](https://docs.agentos.sh/features/cognitive-memory) describe the full architecture.

### Is HEXACO required, or opt-in?

Opt-in. Omit the `personality` block entirely and the agent runs with no trait shaping. When provided, every trait defaults to 0.5 (neutral) so partial profiles work too.

### Can I run this fully local with Ollama?

For a local run, set `OLLAMA_BASE_URL` (`http://localhost:11434` on a default install). Use `provider: 'ollama'` and set `model` to a tag you've pulled. The default is `llama3.2`, and you can skip the API key.

Personality works with local models. For tools, pick a model that supports tool calling. If you use `runtime: 'gmi'` for memory, pull `nomic-embed-text` too. Guardrails still need the full runtime, and latency depends on your hardware.

### What's the difference between AgentOS and other TypeScript agent frameworks?

The [framework comparison](/blog/agentos-vs-langgraph-vs-crewai) shows how five libraries connect a search tool to an agent. The Mastra and VoltAgent examples leave parts of the setup to you.

---

**AgentOS** is built by [Frame](https://frame.dev). See [Wilds.ai](https://wilds.ai) for AI game worlds powered by AgentOS.
