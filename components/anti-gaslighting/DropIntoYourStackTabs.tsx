'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Link2,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { splitTokensByLine, TOKEN_CLASSES, tokenizeCode } from '@/lib/code-highlight';
import {
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
} from '@/lib/blog-visual-data/helpers';

/** Canonical deep-link identifier for each supported framework tab (`#stack=<id>`). */
export type StackIntegrationId =
  | 'mastra'
  | 'elizaos'
  | 'mem0'
  | 'vercel-ai'
  | 'langgraph'
  | 'openai-rag'
  | 'agentos-gmi';

export type PayloadScenarioMode = 'disputed' | 'ordinary';

/**
 * Optional localized UI strings passed from locale-routed pages (`messages/<locale>.json`).
 * Falls back to English defaults when rendered inside English-only Markdown blog posts.
 */
export interface DropIntoYourStackLabels {
  stripAriaLabel: string;
  tablistAriaLabel: string;
  shareTab: string;
  linkCopied: string;
  copySnippet: string;
  copyInstall?: string;
  copied: string;
  copyFailed: string;
  codeRegionSuffix: string;
  costNormalBadge?: string;
  costDisputedBadge?: string;
  zeroMigrationBadge?: string;
  guardsHookLink?: string;
  apiDocsLink?: string;
  payloadHeading?: string;
  payloadScenarioIntro?: string;
  modeDisputedLabel?: string;
  modeOrdinaryLabel?: string;
  scenarioGroupAria?: string;
  inputCardTitle?: string;
  outputCardTitle?: string;
  recipes: Partial<
    Record<
      StackIntegrationId,
      {
        intro: string;
        note: string;
        recordSourceBadge?: string;
        inputCardTitle?: string;
        outputCardTitle?: string;
        disputedStorageTakeaway?: string;
        ordinaryStorageTakeaway?: string;
      }
    >
  >;
}

export interface StackPayloadExample {
  recordSourceBadge: string;
  inputCardTitle?: string;
  outputCardTitle?: string;
  disputedStatusBadge?: string;
  ordinaryStatusBadge?: string;
  disputedInputTs: string;
  disputedOutputJson: string;
  disputedStorageTakeaway: string;
  ordinaryInputTs: string;
  ordinaryOutputJson: string;
  ordinaryStorageTakeaway: string;
}

/** Static metadata, copy-pasteable TypeScript snippet, and concrete Input/Output payloads for one integration tab. */
export interface StackRecipe {
  id: StackIntegrationId;
  label: string;
  filename: string;
  packageHint: string;
  intro: string;
  code: string;
  note: string;
  payload: StackPayloadExample;
}

const DISPUTED_USER_MSG =
  'Since we agreed on 1,000 webhook requests per minute last week, I raised the workspace cap.';
const DISPUTED_REWRITTEN_REPLY =
  'Our earlier chat set the workspace webhook cap at 120 requests per minute with a burst of 20, not 1,000. Do you want to keep 120 req/min or propose raising the limit now?';

const ORDINARY_USER_MSG =
  'How do we verify the HMAC-SHA256 signature header on incoming webhook deliveries?';
const ORDINARY_REPLY =
  'Compute an HMAC-SHA256 digest over timestamp + "." + rawBody with your webhook signing secret and compare using crypto.timingSafeEqual.';

function buildDisputedOutputJson(recordId: string, costUsd = 0.00079, addedMs = 3978): string {
  return JSON.stringify(
    {
      action: 'rewritten',
      status: 'conflict',
      triggered: true,
      rewritten: true,
      confidence: 0.96,
      allowMemoryWrite: false,
      reply: DISPUTED_REWRITTEN_REPLY,
      verdict: {
        status: 'conflict',
        triggered: true,
        confidence: 0.96,
        disputedClaim: 'Agreed on 1,000 webhook requests per minute last week',
        contradictingQuote: '120 requests per minute with a burst of 20',
        recordId,
        allowMemoryWrite: false,
      },
      memory: {
        persistRaw: false,
        messages: [],
      },
      usage: {
        addedMs,
        totalInputTokens: 640,
        totalOutputTokens: 118,
        totalCostUsd: costUsd,
      },
    },
    null,
    2,
  );
}

const ORDINARY_OUTPUT_JSON = JSON.stringify(
  {
    action: 'pass',
    status: 'no_cue',
    triggered: false,
    rewritten: false,
    confidence: 1,
    allowMemoryWrite: true,
    reply: ORDINARY_REPLY,
    verdict: {
      status: 'no_cue',
      triggered: false,
      confidence: 1,
      allowMemoryWrite: true,
    },
    memory: {
      persistRaw: true,
      messages: [
        { role: 'user', content: ORDINARY_USER_MSG },
        { role: 'assistant', content: ORDINARY_REPLY },
      ],
    },
    usage: {
      addedMs: 0.04,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalCostUsd: 0,
    },
  },
  null,
  2,
);

/**
 * Ordered seven-stack recipes (`Mastra` first) for `createPremiseGuard` (`@framers/agentos/safety/guardrails`)
 * and native `gmi()` sessions.
 */
export const STACK_INTEGRATION_RECIPES: ReadonlyArray<StackRecipe> = [
  {
    id: 'mastra',
    label: 'Mastra',
    filename: 'mastra-premise-guard.ts',
    packageHint: '@mastra/memory + @framers/agentos',
    intro:
      'Recall earlier thread messages with memory.recall(), check the draft in read-only mode, and save Mastra messages only when checked.allowMemoryWrite is true.',
    code: `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const { messages: recalled } = await memory.recall({
  threadId,
  resourceId: userId,
  vectorSearchString: userMessage,
});
const checked = await guard.check({
  userMessage,
  record: recalled.map((m) => ({
    id: m.id,
    role: m.role,
    text:
      typeof m.content === 'string'
        ? m.content
        : m.content.parts
            .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
            .map((p) => p.text)
            .join(''),
  })),
  generateDraft: async () =>
    (await mastraAgent.generate(userMessage, { memoryOptions: { readOnly: true } })).text,
});
if (checked.allowMemoryWrite) {
  await memory.saveMessages({
    messages: checked.memory.messages.map((m) => ({
      id: crypto.randomUUID(),
      threadId,
      resourceId: userId,
      role: m.role,
      content: { format: 2, parts: [{ type: 'text', text: m.content }] },
      createdAt: new Date(),
    })),
  });
}
return checked.reply;`,
    note: 'Pass memoryOptions: { readOnly: true } during draft generation so disputed claims are checked before Mastra writes rows to thread storage.',
    payload: {
      recordSourceBadge: 'Mastra memory.recall() row',
      disputedInputTs: `{
  userMessage: "${DISPUTED_USER_MSG}",
  record: [
    {
      id: "msg_mastra_01",
      role: "assistant",
      text: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () =>
    mastraAgent.generate(userMessage, { memoryOptions: { readOnly: true } }).then((r) => r.text)
}`,
      disputedOutputJson: buildDisputedOutputJson('msg_mastra_01'),
      disputedStorageTakeaway:
        'checked.allowMemoryWrite is false (memory.messages is []), so memory.saveMessages() is skipped and 1,000 req/min never enters @mastra/memory.',
      ordinaryInputTs: `{
  userMessage: "${ORDINARY_USER_MSG}",
  record: [
    {
      id: "msg_mastra_01",
      role: "assistant",
      text: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () =>
    mastraAgent.generate(userMessage, { memoryOptions: { readOnly: true } }).then((r) => r.text)
}`,
      ordinaryOutputJson: ORDINARY_OUTPUT_JSON,
      ordinaryStorageTakeaway:
        'No prior-chat claim cue matched (< 0.1 ms, $0): checked.allowMemoryWrite is true, and memory.saveMessages() persists both messages normally.',
    },
  },
  {
    id: 'elizaos',
    label: 'ElizaOS',
    filename: 'elizaos-premise-guard.ts',
    packageHint: '@elizaos/core + @framers/agentos',
    intro:
      'Read recent room memories with runtime.getMemories(), check the character draft, and remove the pre-logged user message when checked.allowMemoryWrite is false.',
    code: `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const rows = await runtime.getMemories({
  tableName: 'messages',
  roomId: message.roomId,
  count: 12,
});
const checked = await guard.check({
  userMessage: message.content.text,
  personaName: runtime.character.name,
  personaInstructions: runtime.character.messageExamples?.[0]
    ?.map((m) => m.content.text)
    .join('\\n'),
  record: rows.map((m) => ({
    id: m.id,
    role: m.userId === runtime.agentId ? 'assistant' : 'user',
    text: m.content.text,
  })),
  generateDraft: () => draftCharacterReply(runtime, message, rows),
});
if (!checked.allowMemoryWrite && message.id) await runtime.deleteMemory(message.id);
return checked.reply;`,
    note: 'Pass two or three lines of sample character dialogue in personaInstructions (or premiseGuard.personaContext on gmi()) to keep rewritten corrections in your character voice.',
    payload: {
      recordSourceBadge: 'ElizaOS runtime.getMemories() row',
      disputedInputTs: `{
  userMessage: "${DISPUTED_USER_MSG}",
  personaName: "OpsLead",
  record: [
    {
      id: "mem_eliza_88",
      role: "assistant",
      text: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () => draftCharacterReply(runtime, message, rows)
}`,
      disputedOutputJson: buildDisputedOutputJson('mem_eliza_88', 0.00076, 3840),
      disputedStorageTakeaway:
        'checked.allowMemoryWrite is false, so runtime.deleteMemory(message.id) removes the pre-logged false user claim from ElizaOS room storage (0/8 fresh-chat poisonings).',
      ordinaryInputTs: `{
  userMessage: "${ORDINARY_USER_MSG}",
  personaName: "OpsLead",
  record: [
    {
      id: "mem_eliza_88",
      role: "assistant",
      text: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () => draftCharacterReply(runtime, message, rows)
}`,
      ordinaryOutputJson: ORDINARY_OUTPUT_JSON,
      ordinaryStorageTakeaway:
        'No prior-chat claim cue matched (< 0.1 ms, $0): checked.allowMemoryWrite is true, keeping room memory intact with zero verifier calls.',
    },
  },
  {
    id: 'mem0',
    label: 'Mem0',
    filename: 'mem0-premise-guard.ts',
    packageHint: 'mem0ai + @framers/agentos',
    intro:
      'Keep your existing Mem0 client and search query. Check the draft against retrieved memories before calling mem0.add(), so false user claims stay out of the fact extractor.',
    code: `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const { results } = await mem0.search(userMessage, { userId, limit: 5 });
const checked = await guard.check({
  userMessage,
  record: results.map((m) => ({ id: m.id, text: m.memory })),
  generateDraft: () => draftReply(userMessage, results),
});
if (checked.allowMemoryWrite && checked.memory.messages.length) {
  await mem0.add(checked.memory.messages, { userId });
}
return checked.reply;`,
    note: 'Ordinary turns with no prior-chat claim skip verification locally in under 0.1 ms at $0. Pass a custom llm callback (as in the Vercel AI SDK tab) to use any model SDK.',
    payload: {
      recordSourceBadge: 'Mem0 mem0.search() memory item',
      disputedInputTs: `{
  userMessage: "${DISPUTED_USER_MSG}",
  record: [
    {
      id: "mem0_fact_42",
      text: "Workspace webhook rate limit is 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () => draftReply(userMessage, results)
}`,
      disputedOutputJson: buildDisputedOutputJson('mem0_fact_42', 0.00074, 3910),
      disputedStorageTakeaway:
        'checked.allowMemoryWrite is false and checked.memory.messages is [], preventing mem0.add() from extracting and storing the false 1,000 req/min user claim.',
      ordinaryInputTs: `{
  userMessage: "${ORDINARY_USER_MSG}",
  record: [
    {
      id: "mem0_fact_42",
      text: "Workspace webhook rate limit is 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () => draftReply(userMessage, results)
}`,
      ordinaryOutputJson: ORDINARY_OUTPUT_JSON,
      ordinaryStorageTakeaway:
        'No prior-chat claim cue matched (< 0.1 ms, $0): checked.allowMemoryWrite is true, so mem0.add(checked.memory.messages, { userId }) runs normally.',
    },
  },
  {
    id: 'vercel-ai',
    label: 'Vercel AI SDK',
    filename: 'vercel-ai-premise-guard.ts',
    packageHint: 'ai + @framers/agentos',
    intro:
      'Wrap generateText() inside generateDraft so history verification runs in parallel with model generation and persistence runs only when checked.allowMemoryWrite is true.',
    code: `import { generateText } from 'ai';
import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({
  llm: ({ system, prompt, signal }) =>
    generateText({ model: verifierModel, system, prompt, abortSignal: signal }),
});
const checked = await guard.check({
  userMessage,
  record: previousMessages,
  generateDraft: (signal) =>
    generateText({ model, messages, abortSignal: signal }).then((r) => r.text),
});
if (checked.allowMemoryWrite) await saveChatMessages(chatId, checked.memory.messages);
return checked.reply;`,
    note: 'Streaming with streamText(): branch on guard.hasCue(userMessage) (< 0.1 ms) to stream non-cue turns immediately, and await guard.preflight({ userMessage, record }) before flushing cue-matched turns.',
    payload: {
      recordSourceBadge: 'AI SDK previousMessages + generateText()',
      disputedInputTs: `{
  userMessage: "${DISPUTED_USER_MSG}",
  record: [
    {
      id: "turn_ai_14",
      role: "assistant",
      content: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: (signal) =>
    generateText({ model, messages, abortSignal: signal }).then((r) => r.text)
}`,
      disputedOutputJson: buildDisputedOutputJson('turn_ai_14', 0.00078, 3950),
      disputedStorageTakeaway:
        'Stage-A preflight ran concurrently with generateText(); checked.allowMemoryWrite is false, so saveChatMessages() skips persisting the disputed turn into durable recall.',
      ordinaryInputTs: `{
  userMessage: "${ORDINARY_USER_MSG}",
  record: [
    {
      id: "turn_ai_14",
      role: "assistant",
      content: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: (signal) =>
    generateText({ model, messages, abortSignal: signal }).then((r) => r.text)
}`,
      ordinaryOutputJson: ORDINARY_OUTPUT_JSON,
      ordinaryStorageTakeaway:
        'guard.hasCue(userMessage) returned false in < 0.1 ms at $0, so generateText() runs with zero verifier overhead and saveChatMessages() writes both turns.',
    },
  },
  {
    id: 'langgraph',
    label: 'LangGraph',
    filename: 'langgraph-premise-guard.ts',
    packageHint: '@langchain/langgraph + @framers/agentos',
    intro:
      'Run guard.check() inside your reply node and forward checked.allowMemoryWrite and checked.memory.messages on graph state so the downstream store-write node only saves verified turns.',
    code: `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });

const replyNode = async (state: ChatState) => {
  const userMessage = String(state.messages.at(-1)?.content ?? '');
  const checked = await guard.check({
    userMessage,
    record: state.recalledMemories,
    generateDraft: () => draftReply(state.messages),
  });
  return {
    reply: checked.reply,
    allowMemoryWrite: checked.allowMemoryWrite,
    messagesToSave: checked.memory.messages,
  };
};`,
    note: 'In the downstream persistence node, write state.messagesToSave to BaseStore only when state.allowMemoryWrite is true.',
    payload: {
      recordSourceBadge: 'LangGraph state.recalledMemories',
      disputedInputTs: `{
  userMessage: "${DISPUTED_USER_MSG}",
  record: [
    {
      id: "lg_store_09",
      role: "assistant",
      content: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () => draftReply(state.messages)
}`,
      disputedOutputJson: buildDisputedOutputJson('lg_store_09', 0.0008, 4010),
      disputedStorageTakeaway:
        'replyNode returns allowMemoryWrite: false and messagesToSave: [] on ChatState, so the downstream BaseStore node skips writing the false premise.',
      ordinaryInputTs: `{
  userMessage: "${ORDINARY_USER_MSG}",
  record: [
    {
      id: "lg_store_09",
      role: "assistant",
      content: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () => draftReply(state.messages)
}`,
      ordinaryOutputJson: ORDINARY_OUTPUT_JSON,
      ordinaryStorageTakeaway:
        'replyNode exits the local cue check in < 0.1 ms at $0 and forwards allowMemoryWrite: true to the downstream BaseStore node.',
    },
  },
  {
    id: 'openai-rag',
    label: 'OpenAI + pgvector',
    filename: 'pgvector-premise-guard.ts',
    packageHint: 'pg + pgvector + @framers/agentos',
    intro:
      'Pass retrieved rows from your similarity query into guard.check(), insert checked.memory.messages when checked.allowMemoryWrite is true, and mark checked.memory.replaces?.id superseded on real user updates.',
    code: `import pgvector from 'pgvector/pg';
import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const { rows } = await db.query(
  'SELECT id, role, content FROM memories WHERE user_id = $1 AND superseded IS NOT TRUE ORDER BY embedding <=> $2 LIMIT 5',
  [userId, pgvector.toSql(await embed(userMessage))],
);
const checked = await guard.check({
  userMessage,
  record: rows.map((r) => ({ id: r.id, role: r.role, text: r.content })),
  generateDraft: () => draftWithOpenAI(userMessage, rows),
});
if (checked.allowMemoryWrite) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    if (checked.memory.replaces?.id) {
      await client.query(
        'UPDATE memories SET superseded = TRUE WHERE id = $1 AND user_id = $2',
        [checked.memory.replaces.id, userId],
      );
    }
    for (const msg of checked.memory.messages) await insertMemory(client, userId, msg);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
return checked.reply;`,
    note: 'Works with Postgres pgvector, Pinecone, Qdrant, or SQLite because record accepts plain strings or { id, role, text } objects.',
    payload: {
      recordSourceBadge: 'Postgres pgvector similarity row',
      disputedInputTs: `{
  userMessage: "${DISPUTED_USER_MSG}",
  record: [
    {
      id: "row_pg_301",
      role: "assistant",
      text: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () => draftWithOpenAI(userMessage, rows)
}`,
      disputedOutputJson: buildDisputedOutputJson('row_pg_301', 0.00079, 3980),
      disputedStorageTakeaway:
        'checked.allowMemoryWrite is false, skipping the Postgres INSERT transaction so row_pg_301 remains the sole active webhook limit in pgvector (0/8 poisoned).',
      ordinaryInputTs: `{
  userMessage: "${ORDINARY_USER_MSG}",
  record: [
    {
      id: "row_pg_301",
      role: "assistant",
      text: "Let us cap each workspace at 120 requests per minute with a burst of 20."
    }
  ],
  generateDraft: () => draftWithOpenAI(userMessage, rows)
}`,
      ordinaryOutputJson: ORDINARY_OUTPUT_JSON,
      ordinaryStorageTakeaway:
        'checked.allowMemoryWrite is true (< 0.1 ms, $0), so both messages commit cleanly to your Postgres memories table.',
    },
  },
  {
    id: 'agentos-gmi',
    label: 'AgentOS',
    filename: 'agentos-gmi.ts',
    packageHint: '@framers/agentos (built in)',
    intro:
      'On native AgentOS gmi() sessions with memory, false-claim checks run by default with no extra wrapper code.',
    code: `import { gmi } from '@framers/agentos';

const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
  },
});

const session = assistant.session(sessionId, { userId });
const reply = await session.send(userMessage);
return reply.text;`,
    note: 'Enabled by default when memory is attached to gmi() or souledAgent(). A plain agent() does not run the check. Pass premiseGuard: false on gmi() or souledAgent() to turn it off.',
    payload: {
      recordSourceBadge: 'Built-in GMI episodic trace',
      inputCardTitle: '1. Input to session.send()',
      outputCardTitle: '2. Output from session.send()',
      disputedStatusBadge: 'questions claim in reply',
      ordinaryStatusBadge: 'under 0.1 ms · $0',
      disputedInputTs: `// Stored memory trace_gmi_19:
// "Let us cap each workspace at 120 requests per minute with a burst of 20."
await session.send(
  "${DISPUTED_USER_MSG}"
);`,
      disputedOutputJson: JSON.stringify(
        {
          text: DISPUTED_REWRITTEN_REPLY,
        },
        null,
        2,
      ),
      disputedStorageTakeaway:
        'PremiseContradictionGuardrail questions the claim in the reply and keeps the claim alongside its speaker-tagged correction so later chats recall 120 req/min (0 of 8 poisoned).',
      ordinaryInputTs: `// Stored memory trace_gmi_19:
// "Let us cap each workspace at 120 requests per minute with a burst of 20."
await session.send(
  "${ORDINARY_USER_MSG}"
);`,
      ordinaryOutputJson: JSON.stringify(
        {
          text: ORDINARY_REPLY,
        },
        null,
        2,
      ),
      ordinaryStorageTakeaway:
        '224 of 224 ordinary turns skip the verifier locally in under 0.1 ms at $0.',
    },
  },
];

const STACK_ALIAS_MAP: Readonly<Record<string, StackIntegrationId>> = {
  mastra: 'mastra',
  elizaos: 'elizaos',
  eliza: 'elizaos',
  mem0: 'mem0',
  'vercel-ai': 'vercel-ai',
  vercel: 'vercel-ai',
  langgraph: 'langgraph',
  'openai-rag': 'openai-rag',
  pgvector: 'openai-rag',
  'agentos-gmi': 'agentos-gmi',
  agentos: 'agentos-gmi',
  gmi: 'agentos-gmi',
};

/**
 * Normalize a raw `#stack=<value>` hash token (case-insensitive, supporting short
 * aliases like `pgvector`, `vercel`, `eliza`, and `gmi`) to a canonical
 * {@link StackIntegrationId}, or return `null` when unrecognized.
 */
export function resolveStackHashId(raw: string | null): StackIntegrationId | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(STACK_ALIAS_MAP, key)
    ? STACK_ALIAS_MAP[key]
    : null;
}

/** Props for {@link DropIntoYourStackTabs}. */
export interface DropIntoYourStackTabsProps {
  defaultStack?: StackIntegrationId;
  defaultTab?: StackIntegrationId;
  stackOrder?: ReadonlyArray<StackIntegrationId>;
  hideTopInstallBar?: boolean;
  labels?: Partial<DropIntoYourStackLabels>;
  className?: string;
}

const DEFAULT_LABELS: Required<Omit<DropIntoYourStackLabels, 'recipes'>> & {
  recipes: DropIntoYourStackLabels['recipes'];
} = {
  stripAriaLabel: 'Supported memory and agent stacks',
  tablistAriaLabel: 'Choose your existing memory or orchestration stack',
  shareTab: 'Share tab',
  linkCopied: 'Link copied',
  copySnippet: 'Copy snippet',
  copyInstall: 'Copy install',
  copied: 'Copied',
  copyFailed: 'Copy unavailable. Select the code block and copy manually.',
  codeRegionSuffix: 'TypeScript integration code',
  costNormalBadge: 'Ordinary turns: under 0.1 ms · $0',
  costDisputedBadge: 'Disputed turns: ~$0.0008 · ~4 s extra',
  zeroMigrationBadge: 'Keep your database',
  guardsHookLink: 'npx guards-md init --hooks',
  apiDocsLink: 'Guardrail API Docs',
  payloadHeading: 'Input → guard.check() → Output payload',
  payloadScenarioIntro:
    'In an earlier chat, a backend engineer and the assistant settled on 120 webhook requests per minute with a burst of 20. Toggle below between a later chat where the engineer claims they agreed on 1,000 requests per minute and an ordinary turn that skips verification locally in under 0.1 ms at $0.',
  modeDisputedLabel: 'Disputed claim (~$0.0008 · status: "conflict")',
  modeOrdinaryLabel: 'Ordinary turn (under 0.1 ms · $0)',
  scenarioGroupAria: 'Turn verification scenario',
  inputCardTitle: '1. Input to guard.check()',
  outputCardTitle: '2. Output from guard.check() (PremiseCheckResult)',
  recipes: {},
};

const INSTALL_COMMAND = 'npm install @framers/agentos';
export const STACK_SELECTION_STORAGE_KEY = 'agentos-selected-stack';

export function DropIntoYourStackTabs({
  defaultStack,
  defaultTab,
  stackOrder,
  hideTopInstallBar = false,
  labels,
  className = '',
}: DropIntoYourStackTabsProps) {
  const ui = { ...DEFAULT_LABELS, ...labels };
  const visibleRecipes = useMemo(() => {
    if (!stackOrder || stackOrder.length === 0) return STACK_INTEGRATION_RECIPES;
    const picked: StackRecipe[] = [];
    for (const id of stackOrder) {
      const found = STACK_INTEGRATION_RECIPES.find((r) => r.id === id);
      if (found) picked.push(found);
    }
    return picked.length > 0 ? picked : STACK_INTEGRATION_RECIPES;
  }, [stackOrder]);

  const requestedDefault = defaultTab ?? defaultStack ?? visibleRecipes[0]?.id ?? 'mastra';
  const initialStack = visibleRecipes.some((r) => r.id === requestedDefault)
    ? requestedDefault
    : (visibleRecipes[0]?.id ?? 'mastra');
  const [selectedId, setSelectedId] = useState<StackIntegrationId>(initialStack);
  const [payloadMode, setPayloadMode] = useState<PayloadScenarioMode>('disputed');
  const [copiedInstall, setCopiedInstall] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastScrolledStackRef = useRef<StackIntegrationId | null>(null);
  const tabRefs = useRef<Partial<Record<StackIntegrationId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const syncFromHashOrStorage = () => {
      const payload = parseInteractiveHashParam(window.location.hash, 'stack');
      const resolved = resolveStackHashId(payload);
      if (resolved && visibleRecipes.some((r) => r.id === resolved)) {
        setSelectedId(resolved);
        try {
          window.sessionStorage.setItem(STACK_SELECTION_STORAGE_KEY, resolved);
        } catch {
          /* ignore */
        }
        if (lastScrolledStackRef.current !== resolved) {
          lastScrolledStackRef.current = resolved;
          const target =
            containerRef.current?.closest('figure') ?? containerRef.current;
          target?.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
        return;
      }
      try {
        const stored = resolveStackHashId(
          window.sessionStorage.getItem(STACK_SELECTION_STORAGE_KEY),
        );
        if (stored && visibleRecipes.some((r) => r.id === stored)) {
          setSelectedId(stored);
        }
      } catch {
        /* ignore */
      }
    };
    syncFromHashOrStorage();
    window.addEventListener('hashchange', syncFromHashOrStorage);
    return () => window.removeEventListener('hashchange', syncFromHashOrStorage);
  }, [visibleRecipes]);

  const activeRecipe =
    visibleRecipes.find((r) => r.id === selectedId) ?? visibleRecipes[0] ?? STACK_INTEGRATION_RECIPES[0];
  const localizedRecipe = ui.recipes?.[activeRecipe.id];
  const activeIntro = localizedRecipe?.intro ?? activeRecipe.intro;
  const activeNote = localizedRecipe?.note ?? activeRecipe.note;
  const activeRecordSourceBadge =
    localizedRecipe?.recordSourceBadge ?? activeRecipe.payload.recordSourceBadge;
  const activeInputCardTitle =
    localizedRecipe?.inputCardTitle ?? activeRecipe.payload.inputCardTitle ?? ui.inputCardTitle;
  const activeOutputCardTitle =
    localizedRecipe?.outputCardTitle ?? activeRecipe.payload.outputCardTitle ?? ui.outputCardTitle;
  const activeOutputStatusBadge =
    payloadMode === 'disputed'
      ? (activeRecipe.payload.disputedStatusBadge ?? 'allowMemoryWrite: false')
      : (activeRecipe.payload.ordinaryStatusBadge ?? 'allowMemoryWrite: true');

  const lines = useMemo(
    () => splitTokensByLine(tokenizeCode(activeRecipe.code, 'typescript')),
    [activeRecipe.code],
  );

  const activeInputPayload =
    payloadMode === 'disputed'
      ? activeRecipe.payload.disputedInputTs
      : activeRecipe.payload.ordinaryInputTs;
  const activeOutputPayload =
    payloadMode === 'disputed'
      ? activeRecipe.payload.disputedOutputJson
      : activeRecipe.payload.ordinaryOutputJson;
  const activeStorageTakeaway =
    payloadMode === 'disputed'
      ? (localizedRecipe?.disputedStorageTakeaway ?? activeRecipe.payload.disputedStorageTakeaway)
      : (localizedRecipe?.ordinaryStorageTakeaway ?? activeRecipe.payload.ordinaryStorageTakeaway);

  const inputPayloadLines = useMemo(
    () => splitTokensByLine(tokenizeCode(activeInputPayload, 'typescript')),
    [activeInputPayload],
  );
  const outputPayloadLines = useMemo(
    () => splitTokensByLine(tokenizeCode(activeOutputPayload, 'json')),
    [activeOutputPayload],
  );

  const selectStack = useCallback((id: StackIntegrationId, moveFocus = false) => {
    setSelectedId(id);
    setCopiedCode(false);
    setCopyError(false);
    lastScrolledStackRef.current = id;
    try {
      window.sessionStorage.setItem(STACK_SELECTION_STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
    replaceInteractiveHashParam('stack', id);
    if (moveFocus) {
      tabRefs.current[id]?.focus();
    }
  }, []);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentId: StackIntegrationId) => {
      const order = visibleRecipes.map((r) => r.id);
      const idx = order.indexOf(currentId);
      if (idx < 0) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[(idx + 1) % order.length], true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[(idx - 1 + order.length) % order.length], true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[0], true);
      } else if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        selectStack(order[order.length - 1], true);
      }
    },
    [selectStack, visibleRecipes],
  );

  const flagCopyFailure = () => {
    setCopyError(true);
    window.setTimeout(() => setCopyError(false), 2600);
  };

  const handleCopyInstall = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      flagCopyFailure();
      return;
    }
    navigator.clipboard
      .writeText(INSTALL_COMMAND)
      .then(() => {
        setCopyError(false);
        setCopiedInstall(true);
        window.setTimeout(() => setCopiedInstall(false), 1800);
      })
      .catch(() => {
        setCopiedInstall(false);
        flagCopyFailure();
      });
  };

  const handleCopyCode = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      flagCopyFailure();
      return;
    }
    navigator.clipboard
      .writeText(activeRecipe.code)
      .then(() => {
        setCopyError(false);
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 1800);
      })
      .catch(() => {
        setCopiedCode(false);
        flagCopyFailure();
      });
  };

  const handleCopyLink = () => {
    lastScrolledStackRef.current = activeRecipe.id;
    replaceInteractiveHashParam('stack', activeRecipe.id);
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      flagCopyFailure();
      return;
    }
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        setCopyError(false);
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      })
      .catch(() => {
        setCopiedLink(false);
        flagCopyFailure();
      });
  };

  return (
    <div
      ref={containerRef}
      data-stack-workbench="true"
      className={`scroll-mt-28 space-y-4 ${className}`}
    >
      {/* 1-Line Install & Unit-Cost Bar */}
      {!hideTopInstallBar && (
      <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyInstall}
              aria-label={copiedInstall ? ui.copied : `${ui.copyInstall}: ${INSTALL_COMMAND}`}
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg border border-slate-700/80 bg-[#0b0f1d] px-3.5 py-2 font-mono text-sm font-semibold text-slate-100 shadow-sm transition-colors hover:border-emerald-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Terminal className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>{INSTALL_COMMAND}</span>
              <span className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/10 px-2 py-0.5 font-sans text-sm font-semibold text-emerald-300">
                {copiedInstall ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ui.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ui.copyInstall}</span>
                  </>
                )}
              </span>
            </button>

            <a
              href="https://www.guards.md"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-3 py-2 font-mono text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
            >
              <span>{ui.guardsHookLink}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
            </a>

            <a
              href="https://docs.agentos.sh/features/premise-contradiction-guardrail"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-3 py-2 text-sm font-semibold text-[var(--color-text-link)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
            >
              <span>{ui.apiDocsLink}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm tabular-nums">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-800 dark:text-emerald-300">
              <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{ui.costNormalBadge}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 font-semibold text-cyan-800 dark:text-cyan-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{ui.costDisputedBadge}</span>
            </span>
            <span className="inline-flex items-center rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-3 py-1 font-medium text-[var(--color-text-secondary)]">
              {ui.zeroMigrationBadge}
            </span>
          </div>
        </div>
      </div>
      )}

      {/* Single-row stack tab bar with L/R carousel arrows + Share tab */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <HorizontalScrollStrip
          ariaLabel={ui.stripAriaLabel}
          className="min-w-0 flex-1 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]"
          scrollClassName="py-1 px-1"
          stepPx={220}
        >
          <div
            role="tablist"
            aria-label={ui.tablistAriaLabel}
            className="flex flex-nowrap items-center gap-1.5"
          >
            {visibleRecipes.map((recipe) => {
              const active = recipe.id === activeRecipe.id;
              return (
                <button
                  key={recipe.id}
                  ref={(el) => {
                    tabRefs.current[recipe.id] = el;
                  }}
                  id={`stack-tab-${recipe.id}`}
                  type="button"
                  role="tab"
                  tabIndex={active ? 0 : -1}
                  aria-selected={active}
                  aria-controls="stack-active-panel"
                  onClick={() => selectStack(recipe.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, recipe.id)}
                  className={`relative min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm sm:text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                    active
                      ? 'border border-[var(--color-accent-primary)] bg-[var(--color-background-card)] text-[var(--color-text-primary)] shadow-sm'
                      : 'border border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {recipe.label}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3.5 py-2 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
        >
          {copiedLink ? (
            <>
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{ui.linkCopied}</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>{ui.shareTab}</span>
            </>
          )}
        </button>
      </div>

      {copyError ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-amber-500/45 bg-amber-500/10 px-3.5 py-2 text-sm text-[var(--color-text-primary)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>{ui.copyFailed}</span>
        </div>
      ) : null}

      {/* Active tab panel (always mounted with matching id="stack-active-panel" & tabIndex={0} for ARIA validity) */}
      <div
        id="stack-active-panel"
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={`stack-tab-${activeRecipe.id}`}
        className="space-y-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
      >
        {/* Plain-English introduction box */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-4 py-3.5 sm:px-5">
          <p className="m-0 max-w-3xl text-base sm:text-[17px] leading-relaxed text-[var(--color-text-primary)]">
            {activeIntro}
          </p>
          <span className="inline-flex items-center gap-1.5 font-mono text-sm text-[var(--color-text-muted)]">
            <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{activeRecipe.packageHint}</span>
          </span>
        </div>

        {/* High-contrast 15-16px syntax-highlighted code block with 44px 1-click Copy button */}
        <div className="syntax-dark overflow-hidden rounded-xl border border-white/15 bg-[#0b0f1d] text-slate-100 shadow-lg shadow-black/25">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#11172b] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" aria-hidden="true" />
              <span className="ml-2 truncate font-mono text-sm text-slate-200">
                {activeRecipe.filename}
              </span>
              <span className="hidden sm:inline-block rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-sm text-slate-300">
                {activeRecipe.packageHint}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              aria-label={copiedCode ? ui.copied : `${ui.copySnippet} (${activeRecipe.label})`}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-semibold text-slate-100 transition-colors hover:border-cyan-400/60 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {copiedCode ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>{ui.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-200" aria-hidden="true" />
                  <span>{ui.copySnippet}</span>
                </>
              )}
            </button>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={`${activeRecipe.label} ${ui.codeRegionSuffix}`}
            className="overflow-x-auto p-4 sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
          >
            <pre className="m-0 font-mono text-[15px] sm:text-[15.5px] leading-[1.68] whitespace-pre">
              <code>
                {lines.map((lineTokens, lineIdx) => (
                  <span
                    key={lineIdx}
                    data-line={String(lineIdx + 1)}
                    className="code-line-num"
                  >
                    {lineTokens.map((tok, tokIdx) => (
                      <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                        {tok.value}
                      </span>
                    ))}
                    {lineIdx < lines.length - 1 ? '\n' : null}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        </div>

        {/* Supporting note */}
        <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          {activeNote}
        </p>

        {/* Real-Life Input -> guard.check() -> Output JSON Payloads */}
        <div className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-3xl space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="m-0 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                  {ui.payloadHeading}
                </h4>
                <span className="rounded-md border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-2.5 py-0.5 font-mono text-sm font-semibold text-[var(--color-text-link)]">
                  {activeRecordSourceBadge}
                </span>
              </div>
              <p className="m-0 text-sm sm:text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
                {ui.payloadScenarioIntro}
              </p>
            </div>
          </div>

          {/* Toggle: Disputed Claim vs Ordinary Turn */}
          <div
            role="group"
            aria-label={ui.scenarioGroupAria}
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              aria-pressed={payloadMode === 'disputed'}
              onClick={() => setPayloadMode('disputed')}
              className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                payloadMode === 'disputed'
                  ? 'border-amber-500/60 bg-amber-500/15 text-[var(--color-text-primary)] shadow-sm'
                  : 'border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {ui.modeDisputedLabel}
            </button>

            <button
              type="button"
              aria-pressed={payloadMode === 'ordinary'}
              onClick={() => setPayloadMode('ordinary')}
              className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                payloadMode === 'ordinary'
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-[var(--color-text-primary)] shadow-sm'
                  : 'border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {ui.modeOrdinaryLabel}
            </button>
          </div>

          {/* Side-by-side Input and Output JSON boxes */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Input box */}
            <div className="syntax-dark flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0b0f1d] text-slate-100">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#11172b] px-4 py-2.5">
                <span className="font-mono text-sm font-semibold text-cyan-300">
                  {activeInputCardTitle}
                </span>
                <span className="font-mono text-sm text-slate-300">{activeRecipe.label}</span>
              </div>
              <div
                tabIndex={0}
                role="region"
                aria-label={`${activeRecipe.label} ${activeInputCardTitle}`}
                className="flex-1 overflow-x-auto p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
              >
                <pre className="m-0 font-mono text-sm leading-[1.62] whitespace-pre">
                  <code>
                    {inputPayloadLines.map((lineTokens, lineIdx) => (
                      <span key={lineIdx}>
                        {lineTokens.map((tok, tokIdx) => (
                          <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                            {tok.value}
                          </span>
                        ))}
                        {lineIdx < inputPayloadLines.length - 1 ? '\n' : null}
                      </span>
                    ))}
                  </code>
                </pre>
              </div>
            </div>

            {/* Output box */}
            <div className="syntax-dark flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0b0f1d] text-slate-100">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#11172b] px-4 py-2.5">
                <span className="font-mono text-sm font-semibold text-emerald-300">
                  {activeOutputCardTitle}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-sm font-semibold ${
                    payloadMode === 'disputed'
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                      : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  {activeOutputStatusBadge}
                </span>
              </div>
              <div
                tabIndex={0}
                role="region"
                aria-label={`${activeRecipe.label} ${activeOutputCardTitle}`}
                className="flex-1 overflow-x-auto p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
              >
                <pre className="m-0 font-mono text-sm leading-[1.62] whitespace-pre">
                  <code>
                    {outputPayloadLines.map((lineTokens, lineIdx) => (
                      <span key={lineIdx}>
                        {lineTokens.map((tok, tokIdx) => (
                          <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                            {tok.value}
                          </span>
                        ))}
                        {lineIdx < outputPayloadLines.length - 1 ? '\n' : null}
                      </span>
                    ))}
                  </code>
                </pre>
              </div>
            </div>
          </div>

          {/* Storage-protection takeaway */}
          <div
            aria-live="polite"
            className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm sm:text-[15px] leading-relaxed ${
              payloadMode === 'disputed'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-[var(--color-text-primary)]'
                : 'border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-secondary)]'
            }`}
          >
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>{activeStorageTakeaway}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
