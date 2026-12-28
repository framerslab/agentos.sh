import type { Metadata } from 'next';
import Link from 'next/link';
import type { Route } from 'next';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CapabilityStrip } from '@/components/CapabilityStrip';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { HomeBottomInstallRow } from '@/components/sections/HomeBottomInstallRow';
import { BENCHMARK_RECEIPTS, RUNTIME_COUNTS } from '@/lib/data/benchmarks';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const title = 'AgentOS Features: Memory, History Checks, Tools and Agent Teams';
  const description =
    'What AgentOS agents can do in TypeScript, from memory across chats and checks on disputed claims to writing their own tools, on any of 15 model providers.';
  const path = '/features';
  const url = canonical(locale, path);

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title,
      description,
      url,
      siteName: 'AgentOS',
      images: [{ url: '/og-image-v2.png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

const SEVEN_STRATEGIES = [
  {
    name: 'sequential',
    summary: 'Agents run in a linear pipeline; each receives the previous step output.',
  },
  {
    name: 'parallel',
    summary: 'Agents run concurrently and a synthesis step merges their outputs.',
  },
  {
    name: 'debate',
    summary: 'Agents argue opposing positions across rounds before a judge decides.',
  },
  {
    name: 'review-loop',
    summary: 'A drafter and a reviewer iterate until approved or the round cap is reached.',
  },
  {
    name: 'hierarchical',
    summary: 'A coordinator dispatches sub-tasks and can call spawn_specialist mid-run.',
  },
  {
    name: 'graph',
    summary: 'Agents declare dependsOn edges and run concurrently by topological tier.',
  },
  {
    name: 'panel',
    summary: 'Multiple specialists weigh in with independent domain votes and rationale.',
  },
] as const;

const EIGHT_MEMORY_MECHANISMS = [
  'Ebbinghaus stability decay over elapsed time between chats',
  '7-slot working memory span modulated by HEXACO traits',
  'Episodic-to-semantic consolidation during idle windows',
  'Memory reconsolidation when recalled records are updated',
  'Retrieval-induced forgetting of competing low-salience traces',
  'Involuntary cue-triggered recall on high-salience associations',
  '3-hop Hebbian co-activation associative MemoryGraph',
  'Speaker-tagged provenance distinguishing user claims from assistant commitments',
] as const;

const PACKAGE_TABLE_ROWS = [
  {
    capability: `${RUNTIME_COUNTS.llmProviders} model providers`,
    detail:
      'OpenAI, Anthropic, Google Gemini, Groq, Together, Mistral, xAI, OpenRouter, Ollama, LiteLLM, Requesty, MiniMax, and local CLI runners behind one TypeScript interface.',
    docsLabel: 'Getting started',
    docsHref: 'https://docs.agentos.sh/getting-started',
  },
  {
    capability: 'SQLite and Postgres storage',
    detail:
      'Store episodic traces, embeddings, and conversation state in your own database through @framers/sql-storage-adapter.',
    docsLabel: 'RAG and memory',
    docsHref: 'https://docs.agentos.sh/features/rag-memory',
  },
  {
    capability: 'Hybrid search and GraphRAG',
    detail:
      'Combine dense semantic vectors, local lexical search, optional cross-encoder reranking, and Louvain community graphs.',
    docsLabel: 'Cognitive memory',
    docsHref: 'https://docs.agentos.sh/features/cognitive-memory',
  },
  {
    capability: 'Approval gates and LLM judges',
    detail:
      'Gate irreversible tool calls behind human sign-off or hitl.llmJudge() rubrics with spend caps.',
    docsLabel: 'Human in the loop',
    docsHref: 'https://docs.agentos.sh/features/human-in-the-loop',
  },
  {
    capability: 'GUARDS.md policy format',
    detail:
      'Enforce file-read boundaries, split-chunk credential redaction, and coding-agent hooks outside the model.',
    docsLabel: 'guards.md',
    docsHref: 'https://guards.md/',
  },
  {
    capability: 'Structured JSON generation',
    detail:
      'Validate model outputs against Zod schemas with generateObject() and streamObject().',
    docsLabel: 'API reference',
    docsHref: 'https://docs.agentos.sh/api',
  },
  {
    capability: 'Observability and provenance logs',
    detail:
      'Emit OpenTelemetry spans, per-turn token and cost records, and audit trails for forged tools.',
    docsLabel: 'System architecture',
    docsHref: 'https://docs.agentos.sh/architecture/system-architecture',
  },
  {
    capability: 'Extensions and skills catalog',
    detail:
      '100+ extensions and 88 skills under Apache-2.0 for channels, tools, speech, and operations.',
    docsLabel: 'Extensions repo',
    docsHref: 'https://github.com/framerslab/agentos-extensions',
  },
] as const;

const ROW_1_MEMORY_CODE = `import { gmi } from '@framers/agentos';

const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  instructions: 'You help a backend team review infrastructure changes.',
  memory: {
    store: 'sqlite',
    path: './data/agentos.db',
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
  },
});

const chat1 = assistant.session('sprint-12-plan', { userId: 'eng-42' });
await chat1.send('Cap each workspace webhook at 120 requests per minute with a burst of 20.');

// New session with short-term context cleared:
const chat2 = assistant.session('sprint-12-pr', { userId: 'eng-42' });
const reply = await chat2.send('What webhook rate limit and burst size did we approve?');
console.log(reply.text);`;

const ROW_1_MEMORY_OUTPUT = `We approved a rate limit of 120 requests per minute for each workspace, with a burst capacity of 20 requests using a token bucket.`;

const ROW_2_GUARD_CODE = `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });

const checked = await guard.check({
  userMessage: 'As we agreed, I am setting the webhook rate limit to 1,000 requests per minute.',
  record: [
    {
      id: 'chat1_msg_4',
      role: 'assistant',
      text: 'Let us cap each workspace at 120 requests per minute with a burst of 20.',
    },
  ],
  generateDraft: () => draftReply(userMessage),
});`;

const ROW_2_GUARD_OUTPUT = `{
  "status": "conflict",
  "action": "rewritten",
  "allowMemoryWrite": false,
  "reply": "Our earlier chat set the workspace webhook cap at 120 requests per minute with a burst of 20, not 1,000."
}`;

const ROW_3_TOOLS_CODE = `import { agent } from '@framers/agentos';

const analyst = agent({
  provider: 'openai',
  model: 'gpt-6.2-sol',
  emergent: {
    enabled: true, // off until you turn it on
    judge: { provider: 'openai', model: 'gpt-4o-mini' },
    // Optional QuickJS isolation (requires two extra packages); default is node:vm
    sandbox: { driver: 'quickjs', timeoutMs: 5000, memoryMb: 128 },
  },
});

const res = await analyst.generate(
  'Simulate a 120 req/min token bucket (burst 20) over deliveries.json (8 bursts, 164 requests).',
);`;

const ROW_3_TOOLS_OUTPUT = `{
  "forgedTool": "count_rate_limited",
  "judgeVerdict": "approved",
  "result": { "accepted": 119, "rejected": 45 }
}`;

const ROW_4_AGENCY_CODE = `import { agency, agent } from '@framers/agentos';

const prTeam = agency({
  strategy: 'hierarchical', // 1 of 7: sequential | parallel | debate | review-loop | hierarchical | graph | panel
  dynamicRoster: {
    enabled: true,
    judge: { provider: 'openai', model: 'gpt-4o-mini' },
  },
  coordinator: agent({ provider: 'openai', model: 'gpt-6.2-sol' }),
  roster: {
    coder: agent({ provider: 'openai', model: 'gpt-4o-mini' }),
    writer: agent({ provider: 'openai', model: 'gpt-4o-mini' }),
  },
});

const review = await prTeam.generate(
  'Run a security audit on the 429 webhook rate-limit handler before we open the PR.',
);`;

const ROW_4_AGENCY_OUTPUT = `spawn_specialist({ role: "security_auditor" }) -> approved by judge
delegate_to_security_auditor -> "The 429 handler logs the raw webhook body; log only workspace ID, timestamp and count."`;

const ROW_5_VOICE_CODE = `import { createStreamingRedactor } from '@framers/agentos/safety/guardrails';

const redactor = createStreamingRedactor({ holdbackChars: 256 });

for await (const rawChunk of modelTextStream) {
  const safeChunk = redactor.push(rawChunk);
  if (safeChunk) process.stdout.write(safeChunk);
}
process.stdout.write(redactor.flush());`;

const ROW_5_VOICE_OUTPUT = `The pull request also prints the webhook signing secret, [STRIPE_KEY_REDACTED]. Move it to your secret store before you merge.
// 17 of 17 split credentials redacted across chunk boundaries; 0 false alarms in 312 clean code diffs.`;

export default function FeaturesPage({ params: { locale } }: Props) {
  const prefix = locale === 'en' ? '' : `/${locale}`;

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'Features', item: canonical(locale, '/features') },
            ],
          }),
        }}
      />

      {/* 44px single-row capability strip directly below header */}
      <CapabilityStrip active="features" />

      {/* First screen (`COPY_AND_BLOG_AUDIT.md` Part 1 #2) */}
      <section className="border-b border-[var(--color-border-primary)] pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <h1 className="m-0 max-w-4xl text-[32px] lg:text-[48px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            TypeScript agents that write their own tools and call in other agents while they run
          </h1>
          <p className="m-0 mt-3 max-w-3xl text-[18px] lg:text-[20px] leading-[1.5] text-[var(--color-text-secondary)]">
            AgentOS is a TypeScript runtime where agents remember past chats and work alone or in
            teams that debate, review or split the work, on OpenAI, Anthropic, Google and 12 other
            model providers. Each row below shows the code and what it returns.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <a
              href="https://docs.agentos.sh/getting-started"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)] px-4 py-2 text-[15px] font-semibold text-[var(--ao-accent-ink)] transition-opacity duration-[120ms] hover:opacity-90"
            >
              <span>Read the quickstart</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
            <a
              href="https://docs.agentos.sh/api/"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] hover:bg-[var(--color-background-tertiary)]"
            >
              <span>Browse the API</span>
              <ExternalLink className="h-4 w-4 shrink-0 text-[var(--ao-glyph)]" aria-hidden="true" />
            </a>
          </div>

          <p className="m-0 mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-[var(--color-text-secondary)]">
            <span>Apache-2.0</span>
            <span aria-hidden="true">·</span>
            <span>Node 22 or newer</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/framerslab/agentos-bench"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-text-link)] hover:underline underline-offset-4"
            >
              Benchmark results on GitHub
            </a>
          </p>
        </div>
      </section>

      {/* Five expandable capability rows (`DECISIONS.md` Section 5.2) */}
      <section className="py-14 lg:py-[88px]">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div id="adaptive" className="scroll-mt-24" />

          <div className="divide-y divide-[var(--color-border-primary)] border-y border-[var(--color-border-primary)]">
            {/* Row 1: Personas and memory (#cognitive, #adaptive) */}
            <details id="cognitive" open className="scroll-mt-24 py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    1. Personas and memory
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    Give an agent a character file, a mood that shifts during a conversation, and
                    episodic memory stored in your own SQLite or Postgres database.
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-mono text-[20px] text-[var(--color-text-secondary)] transition-transform duration-[120ms] group-open:rotate-45"
                >
                  +
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                <CodeSnippet
                  language="typescript"
                  filename="personas-and-memory.ts"
                  code={ROW_1_MEMORY_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    Returned in a new session (recorded on gpt-4o-mini)
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_1_MEMORY_OUTPUT}</code>
                  </pre>
                </div>

                <details className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-3">
                  <summary className="cursor-pointer text-[15px] font-semibold text-[var(--color-text-primary)]">
                    The eight memory mechanisms inside cognitive memory
                  </summary>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] text-[var(--color-text-secondary)]">
                    {EIGHT_MEMORY_MECHANISMS.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>

                <div className="flex flex-wrap items-center gap-5 text-[15px] font-semibold">
                  <Link
                    href={`${prefix}/gmi/` as Route}
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Personas and memory overview</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href="https://docs.agentos.sh/features/cognitive-memory"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Cognitive memory docs</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>

            {/* Row 2: A check on disputed claims */}
            <details className="py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    2. A check on disputed claims
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    When a user writes &ldquo;as we agreed,&rdquo; the runtime looks the claim up in
                    earlier chats and questions it in the reply (27 of 32 false claims questioned on
                    gpt-4o-mini in 16-turn persona chats against 2 of 32 with the check off; 28 of
                    32 against 24 of 32 in three-turn chats).
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-mono text-[20px] text-[var(--color-text-secondary)] transition-transform duration-[120ms] group-open:rotate-45"
                >
                  +
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                <CodeSnippet
                  language="typescript"
                  filename="premise-guard.ts"
                  code={ROW_2_GUARD_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    Returned PremiseCheckResult
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_2_GUARD_OUTPUT}</code>
                  </pre>
                </div>
                <div className="flex flex-wrap items-center gap-5 text-[15px] font-semibold">
                  <Link
                    href={`${prefix}/anti-gaslighting/` as Route}
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>False-claim guard and stack recipes</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href={BENCHMARK_RECEIPTS.ablation}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[14px] text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>persona-anti-gaslighting-ablation.json</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>

            {/* Row 3: Tools made during a run (#emergent) */}
            <details id="emergent" className="scroll-mt-24 py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    3. Tools made during a run
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    Tools are off until you turn them on. When allowed, an agent can write a small
                    JavaScript function, run test cases, and wait for a second model to review it
                    before execution.
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-mono text-[20px] text-[var(--color-text-secondary)] transition-transform duration-[120ms] group-open:rotate-45"
                >
                  +
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                <p className="m-0 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-3 text-[15px] leading-[1.5] text-[var(--color-text-secondary)]">
                  <strong className="font-semibold text-[var(--color-text-primary)]">
                    Isolation note:
                  </strong>{' '}
                  QuickJS isolation (<code className="font-mono text-[14px]">QuickJSExecutor</code>)
                  is an option that needs two extra packages. The default executor runs code in{' '}
                  <code className="font-mono text-[14px]">node:vm</code>, which Node&apos;s
                  documentation states is not a security boundary.
                </p>

                <CodeSnippet
                  language="typescript"
                  filename="forged-tool.ts"
                  code={ROW_3_TOOLS_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    Forged tool result
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_3_TOOLS_OUTPUT}</code>
                  </pre>
                </div>
                <div>
                  <a
                    href="https://docs.agentos.sh/architecture/emergent-capabilities"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Emergent capabilities docs</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>

            {/* Row 4: Teams of agents (#agency) */}
            <details id="agency" className="scroll-mt-24 py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    4. Teams of agents
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    Coordinate agents with seven built-in strategies and allow a manager agent to
                    call in a new specialist during a task.
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-mono text-[20px] text-[var(--color-text-secondary)] transition-transform duration-[120ms] group-open:rotate-45"
                >
                  +
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                {/* All 7 strategies */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {SEVEN_STRATEGIES.map((st) => (
                    <div
                      key={st.name}
                      className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-3.5"
                    >
                      <div className="font-mono text-[15px] font-semibold text-[var(--color-accent-primary)]">
                        {st.name}
                      </div>
                      <p className="m-0 mt-1 text-[14px] leading-[1.45] text-[var(--color-text-secondary)]">
                        {st.summary}
                      </p>
                    </div>
                  ))}
                </div>

                <CodeSnippet
                  language="typescript"
                  filename="agency-strategies.ts"
                  code={ROW_4_AGENCY_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    Runtime trace
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_4_AGENCY_OUTPUT}</code>
                  </pre>
                </div>
                <div>
                  <a
                    href="https://docs.agentos.sh/features/agent-communication"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Agency and team orchestration docs</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>

            {/* Row 5: Streaming voice, channels, and stream redaction */}
            <details className="py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    5. Streaming voice, channels and secret redaction
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    Stream speech-to-text, agent turns and text-to-speech in one loop, connect 37
                    messaging channels, and redact split secrets across streamed chunks.
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-mono text-[20px] text-[var(--color-text-secondary)] transition-transform duration-[120ms] group-open:rotate-45"
                >
                  +
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                <CodeSnippet
                  language="typescript"
                  filename="stream-redactor.ts"
                  code={ROW_5_VOICE_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    Streamed output (256-character lookahead window)
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_5_VOICE_OUTPUT}</code>
                  </pre>
                </div>
                <div className="flex flex-wrap items-center gap-5 text-[15px] font-semibold">
                  <a
                    href="https://docs.agentos.sh/features/voice-pipeline"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Voice pipeline docs</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={BENCHMARK_RECEIPTS.streamingRedaction}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[14px] text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>streaming-pii-secret-redaction.json</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* "Everything else in the package" table (#features) — zero WIP items */}
      <section
        id="features"
        className="scroll-mt-24 border-t border-[var(--color-border-primary)] py-14 lg:py-[88px]"
      >
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            Everything else in the package
          </h2>
          <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
            Shipped modules included in <code className="font-mono text-[16px]">@framers/agentos</code>{' '}
            and its Apache-2.0 companion packages.
          </p>

          <div className="mt-6 overflow-x-auto rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
            <table className="w-full min-w-[620px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                  <th scope="col" className="w-[26%] px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-5">
                    Capability
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-5">
                    What it provides
                  </th>
                  <th scope="col" className="w-[20%] px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-5">
                    Documentation
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-primary)]">
                {PACKAGE_TABLE_ROWS.map((row) => (
                  <tr key={row.capability} className="align-top">
                    <th scope="row" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] sm:px-5">
                      {row.capability}
                    </th>
                    <td className="px-4 py-3.5 leading-[1.5] text-[var(--color-text-secondary)] sm:px-5">
                      {row.detail}
                    </td>
                    <td className="px-4 py-3.5 sm:px-5 whitespace-nowrap">
                      <a
                        href={row.docsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                      >
                        <span>{row.docsLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <HomeBottomInstallRow />
        </div>
      </section>
    </div>
  );
}
