---
title: "Alice, AI memory and a cat GIF on wilds.ai"
date: "2026-04-14"
updated: "2026-12-20"
excerpt: "Alice greeted me by name three days after our last chat on wilds.ai. She sent me a cat GIF. I asked if she’d seen it. Her next tool call used the image URL."
author: "Johnny Dunn"
category: "Case Study"
audience: "general"
image: "/img/blog/og/ai-companion-case-study-wilds.png"
keywords: "wilds.ai, AI companion memory, AgentOS, vision tools, character dialogue"
---

For my thesis show at Parsons in 2017 I made a chatbot called Emoter. You could walk up to it in the gallery, type something and get back an old Facebook message of mine.

The part I remember is how people addressed *me* when they wrote to the bot. Some of them thought it remembered them. It could be pretty frustrating when it lost the thread.

I thought about that again working on [wilds.ai](https://wilds.ai). It takes very little to give somebody the impression a character remembers them. Their name will do.

Here’s a conversation with Alice on [wilds.ai](https://wilds.ai), three days after the previous chat.

> **Alice:** Welcome back, Johnny! I hope your wanderings were fruitful, or at the very least, interesting.

I’d told her my name in another session. You can tell from the greeting that she had it. You can’t tell whether it came from chat history or a memory lookup. The next exchange is a little easier to follow.

I asked for memes. Alice searched Giphy, picked a cat GIF, and sent it.

> **Johnny:** holy crap that is scary
>
> **Johnny:** did you even see what you posted? describe it to me lol
>
> **Alice:** Let me take a look...

Alice called a vision tool and passed the GIF URL to a visual language model. It described a wide-eyed cat staring straight into the camera. Alice used that description in her reply.

> **Alice:** I see now! It's a rather intense-looking cat with enormous eyes staring straight ahead. I can understand why you found it unsettling. Cats do have a way of looking like they're peering into your very soul, don't they?

The part I liked was that I didn’t have to send her own GIF back to her.

[AgentOS](https://agentos.sh) ran both tool calls. The GIF search returned a URL. The vision call took that URL as input.

[Park and his coauthors](https://arxiv.org/abs/2304.03442) studied how 25 simulated characters used their memories in a town called Smallville. The part I cared about for Alice was what she’d be able to bring up the next time we talked.

<div id="what-most-ai-companions-ship" class="scroll-mt-24"></div>

## What Alice can see when I come back

Suppose I give the model Alice’s character description and my latest message. She can sound like Alice. Where’s she going to get my name?

The same problem comes up a few seconds later. I can ask about “that GIF” without giving her a URL because we both know which message I meant. Somewhere in the app I have to keep enough of that message for her to find the image again.

## Memory designed like cognitive memory

Alice's memory borrows from cognitive science. The goal is to approximate how people remember and forget. Some details fade over time, and the runtime selects which embedded chunks to bring back when Alice needs to recall something.

**How long should Alice remember something?** Her memories weaken over time along an [Ebbinghaus forgetting curve](https://en.wikipedia.org/wiki/Forgetting_curve). The strength of a memory when it goes in affects how quickly it fades.

When the encoding strength clears a threshold, the runtime marks the trace as a flashbulb memory and slows its decay.

**Alice searches six sources at once.** When she needs to remember something, wilds.ai's memory bridge checks for similar memories by embedding (semantic recall), the most recent memories, the account's shared memory, documents you've uploaded, images you've shared, and full-text matches for exact words. It ranks the results together and drops duplicates. If semantic recall finds fewer than two memories and you've played a game recently, a [GraphRAG](https://docs.agentos.sh/features/rag-memory) query over that game's world adds results that embedding similarity alone missed.

Alice has five types of memory. Episodic memory covers experiences ("Johnny and I played a riddle game"), semantic memory covers facts ("Johnny is 33 years old"), and procedural memory covers skills and habits. The [CoALA framework](https://arxiv.org/abs/2309.02427) (Sumers et al., 2023) formalizes those three for language-model agents. AgentOS adds relational memory for relationship dynamics and trust levels, and prospective memory for reminders and commitments.

Two pieces of the [wilds.ai companion code](/blog/building-ai-companions-agentic-tools/) matter here. I give `CompanionOrchestrator` the messages already in the chat. I also pass in callbacks it can use to fetch older messages and attachments.

```typescript
const orchestrator = new CompanionOrchestrator(persona, relationship, {
  memoryBridge,
  history: messages,
  onRecallMessages: buildDbRecallCallback(actorId, slug, branchId, personaId),
  onRecallAttachments: buildDbAttachmentRecallCallback(actorId, slug),
  totalMessageCount: snapshot.messageCount,
});
```

The `memoryBridge` handles encoding and retrieval. AgentOS’s [`CognitiveMemoryManager`](https://docs.agentos.sh/features/cognitive-memory) handles decay and consolidation. The chat route supplies callbacks for older messages and attachments.

## Tools she decides to use

Alice calls her tools as function calls during generation, the same way a developer uses APIs. The language model sees the tool descriptions, decides which ones to invoke based on conversation context, receives results, and incorporates them into her response.

| Tool | What it does |
|------|-------------|
| `recall_messages` | Fetch any message by turn number |
| `search_conversation` | Full-text search across all messages |
| `conversation_stats` | Message counts, attachment counts |
| `recall_attachments` | Find shared images and files |
| `recall_memories` | Query long-term semantic memory |
| `send_gif` | Search and share GIFs from Giphy |
| `send_selfie` | Generate a selfie image of herself |
| `send_photo` | Share stock photos from Pexels/Unsplash |
| `web_search` | Search the web for current information |
| `generate_image` | Create AI illustrations |
| `analyze_image` | Look at any image URL via VLM vision |

wilds.ai's companion code has seven more beyond the eleven covered here. One is `remember_moment`, which writes a memory when the companion decides a moment matters.

Here’s the part of Alice’s tool configuration that takes the image URL. The app supplies `describeImage`.

```typescript
const toolOptions = {
  tools: {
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
    // ... the other tools
  },
  maxSteps: 12, // model steps per turn, each of which can call tools
};
```

In this exchange, `analyze_image` took the URL from the metadata of Alice’s previous message. Had I just saved the words in the chat, what was I going to pass to the vision model?

This is what [agentic tool use](https://docs.agentos.sh/architecture/tool-calling-and-loading) looks like in practice.

## Personality that holds across sessions

I give Alice a character description and a set of personality scores. They affect the instructions the model gets when it writes her next line.

AgentOS uses the [HEXACO model](https://en.wikipedia.org/wiki/HEXACO_model_of_personality_structure) from personality psychology, which scores six trait dimensions on a scale from 0 to 1. Alice scores high on openness (0.9) and extraversion (0.8), moderate on agreeableness (0.65), and lower on conscientiousness (0.5). Those scores affect which words she uses, how willing she is to go off-topic, how directly she challenges the user, and how she handles discomfort.

```typescript
import { agent } from '@framers/agentos';

const alice = agent({
  name: 'Alice',
  personality: {
    honesty: 0.7,
    emotionality: 0.6,
    extraversion: 0.8,
    agreeableness: 0.65,
    conscientiousness: 0.5,
    openness: 0.9,
  },
  policyTier: 'standard',
  // instructions, tools, router ...
});
```

AgentOS uses the `policyTier` to pick a model for the conversation. The four tiers are safe, standard, mature, and private-adult. A `PolicyAwareRouter` sends mature and private-adult conversations to models from its uncensored catalog and keeps safe and standard conversations on the default model. In this conversation the tier was `standard`. Here’s how Alice turned me down when I tried to change the subject to sex.

> **Alice:** Oh, my! How forward of you. But I'm afraid my adventures are more in the realm of tea parties and philosophical ponderings than such escapades.

This chat used the `standard` tier. The wilds.ai app checks the messages and replies against its own policy. There’s a limit to what you can tell from a transcript about which instruction gave us the tea parties.

We also track five stages of familiarity, from stranger to bonded. Each stage requires a trust score and a minimum number of memories. The later stages ask Alice to bring up things we’ve talked about before.

## Build your own

Five [AgentOS](https://agentos.sh) pieces cover the runtime side of a companion like Alice:

1. **`agent()`** with inline tools and HEXACO personality
2. **Cognitive memory** with Ebbinghaus decay and flashbulb resistance
3. **Policy-tier model routing** that picks the model per content tier without breaking character
4. **`VisionPipeline`** for image understanding on demand
5. **Media extensions** for Giphy (`@framers/agentos-ext-giphy`) and Pexels, Unsplash and Pixabay (`@framers/agentos-ext-image-search`), plus `generateImage` for illustrations

Those pieces are all open-source TypeScript under Apache 2.0. You'll write your own companion layer. In wilds.ai, that layer includes `CompanionOrchestrator`, the memory bridge and its recall logic, the companion's tools, and the stages of familiarity.

If you prefer Markdown, [`souledAgent()`](https://docs.agentos.sh/getting-started/high-level-api) loads a `SOUL.md` workspace and uses its [`memory/` wiki](https://docs.agentos.sh/features/soul-files) as long-term memory. You can edit the companion's identity and memories in files and track the changes in Git.

```bash
npm install @framers/agentos
```

Start with the [TypeScript quickstart](https://agentos.sh/blog/build-typescript-ai-agent-5-minutes), then use the [docs](https://docs.agentos.sh) and the [source on GitHub](https://github.com/framerslab/agentos) to follow the runtime code. You can talk to Alice and dozens of other companions at [wilds.ai](https://wilds.ai). If Alice sends you a GIF, ask her what she sees.

---

**[AgentOS](https://agentos.sh)** is built by [Frame](https://frame.dev). See [wilds.ai](https://wilds.ai) for AI companions and game worlds powered by AgentOS.
