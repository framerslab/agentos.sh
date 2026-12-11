import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { ForgeDemoVideo } from '@/components/sections/forge-demo-video';

// Condensed from examples/emergent-hierarchical-spawning.mjs in framerslab/agentos.
const EXAMPLE_CODE = `import { agency } from '@framers/agentos';

const research = agency({
  provider: 'openai',
  model: 'gpt-6.2-sol',
  strategy: 'hierarchical',
  instructions:
    'Coordinate the team to produce a thorough research report. ' +
    'If you need a capability neither the researcher nor the writer covers, ' +
    'call spawn_specialist to mint a new specialist for just this run.',
  agents: {
    researcher: { instructions: 'Find authoritative sources and pull verbatim quotes.' },
    writer: { instructions: 'Produce well-cited prose from the research brief.' },
  },
  emergent: {
    enabled: true,     // unlocks the spawn_specialist tool
    tier: 'session',   // spawned agents are discarded when generate() returns
    judge: true,       // EmergentAgentJudge reviews each spec before activation
    planner: { maxSpecialists: 3, requireJustification: true, maxJudgeCalls: 6 },
  },
  on: {
    emergentForge: (event) =>
      console.log(\`[FORGE] spawned "\${event.agentName}" approved=\${event.approved}\`),
  },
});

const result = await research.generate(
  'Survey the post-2023 RAG literature, including evaluation methodology, ' +
    'known limitations, and reproducibility challenges.',
);
console.log(result.text);`;

/**
 * ForgeDemoSection. Runtime agent spawning, directly under the hero.
 * Pairs the live animated MP4 capture with syntax-highlighted TypeScript source.
 */
export function ForgeDemoSection() {
  return (
    <section
      id="forge-demo"
      className="relative py-14 sm:py-16 px-4 sm:px-6 lg:px-8"
      aria-labelledby="forge-demo-heading"
    >
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 text-center">
          <h2 id="forge-demo-heading" className="mb-3 text-3xl sm:text-4xl font-bold tracking-tight">
            <span className="gradient-text">Spawn an agent at runtime</span>
          </h2>
          <p className="mx-auto max-w-3xl text-base sm:text-lg leading-relaxed text-[var(--color-text-secondary)]">
            A manager coordinates a researcher and a writer. When the task needs a role neither
            covers, the manager calls{' '}
            <code className="rounded bg-[var(--color-background-tertiary)] px-1.5 py-0.5 font-mono text-sm text-[var(--color-text-link)]">
              spawn_specialist
            </code>
            , an LLM judge approves the new agent&apos;s spec, and the specialist joins the roster
            for the manager&apos;s next turn.
          </p>
        </header>

        <figure className="overflow-hidden rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] shadow-xl shadow-black/15">
          <ForgeDemoVideo />
          <CodeSnippet
            code={EXAMPLE_CODE}
            language="typescript"
            filename="examples/emergent-hierarchical-spawning.mjs"
            className="rounded-none border-0 shadow-none"
          />
          <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-4 py-3.5 text-sm text-[var(--color-text-muted)]">
            <span>
              Condensed from{' '}
              <code className="font-mono text-[var(--color-text-link)]">
                examples/emergent-hierarchical-spawning.mjs
              </code>
              . Run with <code className="font-mono text-[var(--color-text-link)]">node</code> in a
              built clone.
            </span>
            <span className="flex flex-wrap items-center gap-5">
              <a
                href="/demo/emergent-spawning.html"
                className="inline-flex min-h-[40px] items-center font-semibold text-[var(--color-text-link)] hover:underline whitespace-nowrap"
              >
                One captured run →
              </a>
              <a
                href="https://github.com/framerslab/agentos/blob/master/examples/emergent-hierarchical-spawning.mjs"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center font-semibold text-[var(--color-text-link)] hover:underline whitespace-nowrap"
              >
                View source on GitHub →
              </a>
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
