---
title: "How to give an AI companion tools in TypeScript"
date: "2026-04-14"
updated: "2026-12-28"
excerpt: "A character on wilds.ai can search for a GIF, send it and describe it. The chat route decides which tools the model can ask for on that particular turn."
author: "AgentOS Team"
category: "Tutorial"
audience: "engineer"
image: "/img/blog/og/building-ai-companions-agentic-tools.png"
keywords: "TypeScript AI companion, wilds.ai, tool calling, character prompts, AgentOS"
---

A character on [wilds.ai](https://wilds.ai) can send a GIF if the chat route supplies a callback for GIF search. Leave the callback out and the model never sees that tool on the turn.

We use `agent()` for the turn itself. The companion code has a longer job. It keeps the character’s memories, tracks changes in personality and decides which tools the next request gets.

The companions on [wilds.ai](https://wilds.ai) are the working example. The `agent()` API, inline tools, HEXACO personality, cognitive memory, and the policy router are open source in [AgentOS](https://github.com/framerslab/agentos). The `CompanionOrchestrator`, `CompanionMemoryBridge`, recall pipeline, and companion tools live in wilds.ai's own application code. Its `@wilds/*` packages are unpublished, so the samples show how the code fits together and only run inside wilds.ai.

The samples build Alice, an AI character on wilds.ai. In our [case study](/blog/ai-companion-case-study-wilds/) she sends a user a cat GIF, is asked whether she even saw it, and has to look at the image before she can answer.

## The architecture

The `createAgent()` call supplies the character instructions and the tools. The wilds.ai orchestrator handles recall separately.

1. **Instructions** give the model a character to play, a voice and the part of the story it should know.
2. **Tools** let the model request an action during a conversation.
3. **Recall callbacks** fetch older messages and memories for that character.

```typescript
import { agent as createAgent } from '@framers/agentos/api/agent';

const companion = createAgent({
  name: 'Alice',
  instructions: characterDirective,
  personality: hexacoTraits,
  tools: agenticTools,
  router: policyRouter,
  skills: [companionWriterSkill],
  maxSteps: 8,
});
```

One detail if you’re reading [the AgentOS source](https://github.com/framerslab/agentos/blob/master/src/api/agent.ts). This call uses `agent()` with the default runtime. You’d set `runtime: 'gmi'` to start a Generalized Mind Instance. In this example the companion app brings the character instructions and memory into the turn.

By default, `agent()` builds a prompt from `instructions`, `name`, the personality traits and skills. The wilds.ai app supplies its own prompt through `systemBlocks`. The model gets the available tool schemas and can request calls. AgentOS returns their results to the model until the reply is ready or it reaches `maxSteps`. The [default is five](https://github.com/framerslab/agentos/blob/master/src/api/agent.ts).

We set the example above to eight steps. The wilds.ai chat configuration discussed below allows twelve. Those are limits. A single reply can finish much sooner.

## Defining agentic tools

The memory lookup uses `actorId` and `slug` from the current request. Pass a GIF search callback as the third argument and the model gets a `send_gif` schema too. Leave it out and the model can still recall a memory and inspect an image.

```typescript
function buildCompanionTools(
  actorId: string,
  slug: string,
  findGif?: (query: string) => Promise<unknown>,
) {
  return {
    recall_memories: {
      description: 'Search your long-term memory about this user.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'What to search for' },
        },
        required: ['query'],
      },
      execute: async ({ query }: { query: string }) => {
        // Closure captures actorId and slug
        const memories = await searchMemoryTraces(actorId, slug, query);
        return { memories };
      },
    },

    ...(findGif ? {
      send_gif: {
        description: 'Send a GIF reaction from Giphy.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'GIF search query' },
          },
          required: ['query'],
        },
        execute: async ({ query }: { query: string }) => {
          const result = await findGif(query);
          return result ?? { error: 'No GIF found' };
        },
      },
    } : {}),

    analyze_image: {
      description: 'Look at an image URL to see what it contains.',
      parameters: {
        type: 'object',
        properties: {
          image_url: { type: 'string' },
        },
        required: ['image_url'],
      },
      execute: async ({ image_url }: { image_url: string }) => {
        const description = await describeImage(image_url);
        return { description };
      },
    },
  };
}
```

With `buildCompanionTools(actorId, slug)`, the keys are `recall_memories` and `analyze_image`. Pass `searchGiphy` as the third argument to include `send_gif`.

Define these tools inline where you have the request's `actorId` and `slug`. A registry or plugin entry on its own can't supply values that change with each request. `searchMemoryTraces`, `searchGiphy` and `describeImage` stand in for your own lookups.

On wilds.ai, we build the companion's tools in three factories that close over the request's state. Five recall tools are always available, along with `export_conversation`. The other twelve, such as `send_gif` and `web_search`, are available only when the chat route supplies the callback for each one. The model decides which of the available tools to call based on the conversation. It can call tools at each of the turn's `maxSteps` model steps. The wilds.ai companion runs with `maxSteps: 12`.

<details>
<summary>All eighteen companion tools in wilds.ai</summary>

| Tool | Availability | What it does |
| --- | --- | --- |
| `recall_messages` | Always | Fetch any message by turn number |
| `search_conversation` | Always | Full-text search across messages |
| `conversation_stats` | Always | Message and attachment counts |
| `recall_attachments` | Always | Find shared images and files |
| `recall_memories` | Always | Query long-term semantic memory |
| `export_conversation` | Always | Export the conversation log |
| `send_gif` | Callback supplied | Search and share GIFs from Giphy |
| `send_selfie` | Callback supplied | Generate an in-character selfie |
| `send_photo` | Callback supplied | Share stock photos from Pexels or Unsplash |
| `generate_image` | Callback supplied | Create AI illustrations |
| `generate_video` | Callback supplied | Create short video clips |
| `analyze_image` | Callback supplied | Inspect any image URL with a vision model |
| `web_search` | Callback supplied | Search the web for current information |
| `news_search` | Callback supplied | Search recent news stories |
| `deep_research` | Callback supplied | Run a multi-step research query |
| `verify_claims` | Callback supplied | Check factual claims against retrieved sources |
| `recall_other_companions` | Callback supplied | Read shared cross-companion context |
| `remember_moment` | Callback supplied | Save a moment the character decides matters |

</details>

## Wiring persistent memory

The orchestrator retrieves older context before generation. The model can ask for another lookup while it’s working on the reply. AgentOS stores five kinds of traces in [cognitive memory](https://docs.agentos.sh/features/cognitive-memory).

| Type | What it stores | Example |
|------|---------------|---------|
| Episodic | Experiences | "Johnny and I played a riddle game" |
| Semantic | Facts | "Johnny is 33 years old" |
| Procedural | Skills and habits | "Johnny prefers short answers" |
| Relational | Relationship dynamics | "Trust is high, affection is moderate" |
| Prospective | Reminders | "Johnny asked me to remind him about X" |

The taxonomy follows the [CoALA framework](https://arxiv.org/abs/2309.02427) (Sumers et al., 2023), which formalizes episodic, semantic, and procedural memory for language-model agents. AgentOS extends it with the relational and prospective traces a long-running companion needs.

Memories decay over time following an [Ebbinghaus forgetting curve](https://en.wikipedia.org/wiki/Forgetting_curve). Encoding strength determines how fast a memory fades. Emotionally significant moments (flashbulb memories) get high encoding strength and resist decay.

In wilds.ai, the memory bridge's `assembleContext` gathers recall from six sources at once and ranks the results as one set:

1. **Semantic recall:** embedding similarity search over the companion's memory traces
2. **Recency:** the five most recent traces
3. **Shared memory:** facts, preferences and relationships from the account's shared memory layer
4. **Documents:** chunks of files the user uploaded
5. **Images:** multimodal recall over images the user attached
6. **Word match:** a full-text search over the traces, for exact words that embedding recall misses

When semantic recall returns fewer than two traces and the user has a recent game session, a GraphRAG query over that game's world adds world knowledge. Duplicates collapse across sources before the recall reaches the prompt.

wilds.ai wires its memory bridge into the companion through a tool. Condensed from its chat route and its `recall_memories` tool:

```typescript
import { CompanionMemoryBridge } from '@wilds/memory';

// memoryFacade: wilds.ai's facade over AgentOS's CognitiveMemoryManager,
// leased per account and companion
const memoryBridge = new CompanionMemoryBridge(memoryFacade, (event) => {
  memoryEvents.push(event); // memory_formed events for the client
});

const companion = createAgent({
  name: 'Alice',
  instructions: characterDirective,
  tools: {
    ...buildCompanionTools(actorId, slug, searchGiphy),
    // Memory tools are also inline closures
    recall_memories: {
      description: 'Search your long-term memory about this user.',
      parameters: { /* ... */ },
      execute: async ({ query }: { query: string }) => {
        const ctx = await memoryBridge.assembleContext(query, 10);
        return { memories: ctx.systemPromptSection };
      },
    },
  },
});
```

Before each reply, the wilds.ai orchestrator calls `assembleContext` and puts the recalled material into the system prompt. If the companion wants to look something up during the turn, its `recall_memories` tool calls the same method.

After the reply, `syncAfterTurn` writes one episodic trace for the exchange and passes both messages to the observer. Once enough conversation has built up, the observer's reflector turns it into typed traces. AgentOS's `CognitiveMemoryManager` handles decay along the Ebbinghaus curve and hourly consolidation under the facade.

[`souledAgent()`](https://docs.agentos.sh/getting-started/high-level-api) loads a `SOUL.md` workspace and uses its [`memory/` wiki](https://docs.agentos.sh/features/soul-files) as the companion's long-term memory. The agent reads `memory/index.md` from its prelude, opens pages with a `read_memory_page` tool, and folds new conversations into entity and concept pages during consolidation. It uses the same cognitive store underneath. The Markdown files are the source of truth, and you can read, edit, and commit them.

## Quantified personality

AgentOS uses the [HEXACO model](https://en.wikipedia.org/wiki/HEXACO_model_of_personality_structure) from personality psychology. Six dimensions, each scored 0 to 1:

```typescript
const personality = {
  honesty: 0.7,       // blunt and direct vs evasive and self-serving
  emotionality: 0.6,  // emotionally reactive vs stoic
  extraversion: 0.8,  // energetic and talkative vs reserved
  agreeableness: 0.65, // cooperative vs confrontational
  conscientiousness: 0.5, // organized vs spontaneous
  openness: 0.9,      // curious and creative vs conventional
};
```

`agent()` turns each trait above 0.65 or below 0.35 into one directive in the system prompt. In the profile above, only honesty, extraversion and openness get directives. High openness asks the model to explore creative angles and draw unexpected connections. Low agreeableness asks it to question assumptions and push back when something seems wrong. High emotionality asks for emotional awareness and empathy. The default `agent()` runtime starts each turn without a mood carried forward from the last one.

wilds.ai keeps the companion's mood across three affect axes — valence (positive to negative), activation, and assertiveness — shown below as `moodPad`. AgentOS's `analyzePersonaDrift` reads the companion's memory traces and relationship changes and proposes bounded changes to its traits. wilds.ai applies those changes to its own copy of the traits. It also writes the system prompt through `agent()`'s `systemBlocks` option, which replaces the prompt `agent()` would assemble. The trait phrases in that prompt come from the companion's updated values.

### Policy routing

You can pass AgentOS's `PolicyAwareRouter` through the `router` option to choose a model for the conversation. It reads the agent's `policyTier` or uses the router's default tier. For mature and private-adult conversations, it picks a per-tier override or a model from its uncensored catalog. For safe and standard conversations, it uses the base router you supplied or keeps the agent's own model.

wilds.ai runs the content checks. Its guardrail checks the user's message against the tier before generation. Afterward, it checks the companion's reply through `agent()`'s `onAfterGeneration` hook and swaps in a fallback if the reply is blocked. AgentOS's guardrail packs run on the full runtime, so wilds.ai supplies these checks when using `agent()`.

With `agent()`'s personality directives, the same boundary can sound different depending on the character. A high-agreeableness companion is told to validate the user's perspective and stay supportive. A low-agreeableness companion is told to push back.

### Graduated familiarity

wilds.ai's relationship engine keeps a trust score from 0 to 100. Every stage after Stranger requires a minimum trust score and a minimum number of memory traces. Reaching "bonded" takes both, so a few intense messages or a long history alone won't get you there.

- **Stranger** (below the acquaintance gate) treats it as a first meeting. The companion is warm and makes no assumptions about familiarity or references to past events.
- **Acquaintance** (trust 15+, 10+ memories) recognizes the user, remembers basic facts, and stays friendly without assuming familiarity.
- **Familiar** (trust 35+, 40+ memories) draws on shared context, makes inside references, and brings up past conversations when they fit.
- **Close** (trust 60+, 100+ memories) knows the user's patterns, moods and preferences, and works shared memories into conversation naturally.
- **Bonded** (trust 80+, 200+ memories) uses a lot of shorthand and speaks in a deeply personal way.

wilds.ai resolves the stage each time it builds the companion's agent for a message and adds that stage's preamble to the system prompt. As trust and memories accumulate, the companion moves up the stages and its behavior shifts with them.

## Putting it together

The companion creation in wilds.ai's chat route, condensed:

```typescript
const orchestrator = new CompanionOrchestrator(persona, snapshot.relationship, {
  moodPad: snapshot.moodPad,
  history,
  memoryBridge,
  userContext,
  onRecallMessages: buildDbRecallCallback(actorId, slug, branchId, personaId),
  onRecallAttachments: buildDbAttachmentRecallCallback(actorId, slug),
  onGenerateSelfie,
  onResolveMedia,
  onMediaResolved,
  onAnalyzeImage,
  onRememberMoment,
  totalMessageCount: snapshot.messageCount,
});

// Stream the reply via SSE
for await (const event of orchestrator.handleMessageStream({
  content: userMessage,
  multimodalContent,
})) {
  if (event.type === 'text') controller.enqueue(encode(event));
  if (event.type === 'done') finalReply = event.reply;
}
```

The wilds.ai `CompanionOrchestrator` wraps `createAgent()`. It updates trust and mood, recalls and stores memories through the bridge, and checks for personality drift. Its prompt asks the model to mark up to five chat bubbles in a reply with `[msg_break]`.

The route sends `text` chunks over SSE as `handleMessageStream` produces them. Once the `done` event arrives, it sends the queued `memory_formed` events, splits the reply into bubbles and sends the media collected by `onMediaResolved`.

## Start building

```bash
npm install @framers/agentos
```

The [5-minute quickstart](/blog/build-typescript-ai-agent-5-minutes/) gets you to a working agent. The [Skills vs Tools vs Extensions guide](https://docs.agentos.sh/architecture/skills-vs-tools-vs-extensions) explains when to use each capability system. The [cognitive memory docs](https://docs.agentos.sh/features/cognitive-memory) cover the full memory architecture.

You can try the companion chat at [wilds.ai](https://wilds.ai). It runs on `agent()` with the companion layer that gives the character its tools for each turn.

The AgentOS source is available under Apache 2.0 at [github.com/framerslab/agentos](https://github.com/framerslab/agentos). The companion layer lives in wilds.ai's own application code.

---

**[AgentOS](https://agentos.sh)** is built by [Frame](https://frame.dev). See [wilds.ai](https://wilds.ai) for AI companions and game worlds powered by AgentOS.
