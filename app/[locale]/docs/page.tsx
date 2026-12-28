import Link from "next/link";
import { BookOpen, Code2, FileCode, Github, Layers, Sparkles, ChevronRight } from "lucide-react";
import { getAllGuides } from "../../../lib/guides";
import { MethodologyCTA } from "../../../components/sections/methodology-cta";
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CodeSnippet } from '@/components/ui/CodeSnippet';

type Props = {
  params: {
    locale: string;
  };
};

export async function generateMetadata({ params: { locale } }: Props) {
  const path = '/docs';
  const url = canonical(locale, path);
  return {
    title: 'Documentation | AgentOS',
    description: 'API reference, guides and examples for building with AgentOS.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'Documentation | AgentOS',
      description: 'API reference, guides and examples for building with AgentOS.',
      url,
      siteName: 'AgentOS',
      type: 'website',
    },
  };
}

export default function DocsPage({ params }: Props) {
  const guides = getAllGuides();
  const guideCount = guides.length;

  return (
    <div className="min-h-screen bg-[var(--color-background-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(params.locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'Documentation', item: canonical(params.locale, '/docs') },
            ],
          }),
        }}
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16">
        <header className="mb-12 text-center">
          <h1 className="text-3xl sm:text-4xl font-semibold text-[var(--color-text-primary)] mb-4">AgentOS Documentation</h1>
          <p className="text-lg text-[var(--color-text-secondary)] max-w-2xl mx-auto">
            API reference, guides and examples for building with AgentOS
          </p>
        </header>

        {/* Featured: Guides */}
        <div className="mb-8">
          <Link href={`/${params.locale}/guides`} className="block rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8 group transition-colors hover:border-[var(--color-accent-primary)]">
            <div className="flex flex-col md:flex-row md:items-center gap-4 sm:gap-6">
              <div className="p-3 sm:p-4 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shrink-0 w-fit">
                <Layers className="h-6 w-6 sm:h-8 sm:w-8" />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h2 className="text-xl sm:text-2xl font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-accent-primary)] transition-colors">
                    Guides & Tutorials
                  </h2>
                  {guideCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-accent-primary)] text-white">
                      {guideCount} guides
                    </span>
                  )}
                </div>
                <p className="text-[var(--color-text-secondary)] text-sm sm:text-base">
                  Guides to the architecture, the planning engine, RAG and memory, human-in-the-loop approvals,
                  multi-agent communication and more.
                </p>
              </div>
              <ChevronRight className="w-6 h-6 text-[var(--color-accent-primary)] group-hover:translate-x-1 transition-transform shrink-0 hidden sm:block" />
            </div>
          </Link>
        </div>

        <div className="grid gap-6 sm:gap-8 md:grid-cols-2">
          {/* API Reference */}
          <article className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8 group h-full">
            <div className="flex items-center gap-3 text-[var(--color-accent-primary)] mb-4">
              <Code2 className="h-6 w-6" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">API Reference</h2>
            </div>
            <p className="text-[var(--color-text-secondary)] mb-6 text-sm sm:text-base">
              TypeDoc reference for the classes, functions and interfaces that @framers/agentos exports,
              generated from the TypeScript source.
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href="https://docs.agentos.sh/api"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)] px-6 py-3 text-sm font-semibold text-white border border-white/15 shadow-[0_4px_18px_rgba(109,40,217,0.32)] transition hover:shadow-xl hover:brightness-110"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  API Reference
                </a>
              </div>
            </div>
          </article>

          {/* Popular Guides */}
          <article className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8 group h-full">
            <div className="flex items-center gap-3 text-[var(--color-accent-primary)] mb-4">
              <FileCode className="h-6 w-6" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">Popular Guides</h2>
            </div>
            <ul className="space-y-2 sm:space-y-3 mb-6">
              <li>
                <a href="https://docs.agentos.sh/architecture/system-architecture" target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-secondary)] hover:text-[var(--color-accent-primary)] transition-colors flex items-center gap-2 text-sm sm:text-base">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-primary)]" />
                  Architecture Overview
                </a>
              </li>
              <li>
                <a href="https://docs.agentos.sh/features/planning-engine" target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-secondary)] hover:text-[var(--color-accent-primary)] transition-colors flex items-center gap-2 text-sm sm:text-base">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-secondary)]" />
                  Planning Engine
                </a>
              </li>
              <li>
                <a href="https://docs.agentos.sh/features/human-in-the-loop" target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-secondary)] hover:text-[var(--color-accent-primary)] transition-colors flex items-center gap-2 text-sm sm:text-base">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-tertiary)]" />
                  Human-in-the-Loop
                </a>
              </li>
              <li>
                <a href="https://docs.agentos.sh/features/rag-memory" target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-secondary)] hover:text-[var(--color-accent-primary)] transition-colors flex items-center gap-2 text-sm sm:text-base">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  RAG & Memory
                </a>
              </li>
            </ul>
            <Link
              href={`/${params.locale}/guides`}
              className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-6 py-3 text-sm font-semibold text-[var(--color-text-primary)] shadow-sm transition hover:border-[var(--color-accent-primary)] hover:text-[var(--color-accent-primary)]"
            >
              View All Guides
            </Link>
          </article>

          {/* GitHub Repository */}
          <article className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8 group h-full">
            <div className="flex items-center gap-3 text-[var(--color-accent-primary)] mb-4">
              <Github className="h-6 w-6" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">Source Code</h2>
            </div>
            <p className="text-[var(--color-text-secondary)] mb-6 text-sm sm:text-base">
              Explore the full source code, examples, and contribute to AgentOS on GitHub. Apache 2.0 licensed.
            </p>
            <div className="flex flex-col gap-3">
              <a
                href="https://github.com/framerslab/agentos"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border-2 border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-6 py-3 text-sm font-semibold text-[var(--color-text-primary)] shadow-sm transition hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-link)] hover:bg-violet-500/10"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                View on GitHub
              </a>
            </div>
          </article>

          {/* Quick Start */}
          <article className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8 group h-full">
            <div className="flex items-center gap-3 text-[var(--color-accent-primary)] mb-4">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">Getting Started</h2>
            </div>
            <p className="text-[var(--color-text-secondary)] mb-4 text-sm sm:text-base">
              New to AgentOS? Start here with installation instructions and your first agent.
            </p>
            <div>
              <CodeSnippet
                language="typescript"
                code={`npm install @framers/agentos

// Set a provider key via env or pass it inline
// export OPENAI_API_KEY=sk-...
import { generateText } from '@framers/agentos'

const result = await generateText({
  provider: 'openai',
  apiKey: process.env.OPENAI_API_KEY, // optional — auto-detected from env
  prompt: 'Explain quantum computing in one sentence.',
})
console.log(result.text)`}
              />
              <a
                href="https://docs.agentos.sh/getting-started"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text-link)] hover:underline transition-colors"
              >
                Read the Getting Started guide →
              </a>
            </div>
          </article>
        </div>

        {/* Where the reference comes from */}
        <div className="mt-12 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
            How the reference is built
          </h3>
          <p className="text-sm text-[var(--color-text-secondary)]">
            The API reference is generated from the TypeScript source of framerslab/agentos with TypeDoc and
            published on docs.agentos.sh, next to the guides.
          </p>
        </div>

        {/* Benchmark methodology CTA: the agentos-bench leaderboard and the transparency audit */}
        <MethodologyCTA />
      </div>
    </div>
  );
}
