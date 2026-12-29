import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Code2,
  ExternalLink,
  FileCode,
  Github,
  Layers,
  Sparkles,
} from 'lucide-react';
import { getAllGuides } from '../../../lib/guides';
import { MethodologyCTA } from '../../../components/sections/methodology-cta';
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
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] pt-[52px] min-[600px]:pt-14 text-[var(--color-text-primary)]">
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

      {/* Left-aligned Hero */}
      <section className="border-b border-[var(--color-border-primary)] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <h1 className="m-0 max-w-[30ch] text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            AgentOS Documentation
          </h1>
          <p className="m-0 mt-3.5 max-w-[66ch] text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
            TypeDoc API reference, architecture guides, and runnable TypeScript examples for building persistent AI agents with AgentOS.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href="https://docs.agentos.sh/getting-started"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary min-h-[44px]"
            >
              <span>Open docs.agentos.sh</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="https://docs.agentos.sh/api"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary min-h-[44px]"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>TypeDoc API Reference</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1240px] px-5 py-12 sm:px-8 sm:py-14">
        {/* Featured: Guides */}
        <div className="mb-6">
          <Link
            href={`/${params.locale}/guides`}
            className="block rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-7 group transition-colors hover:border-[var(--color-accent-primary)]"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Layers className="h-5 w-5 text-[var(--color-text-link)]" aria-hidden="true" />
                  <h2 className="m-0 text-[20px] sm:text-[22px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)] transition-colors">
                    Guides &amp; Tutorials
                  </h2>
                  {guideCount > 0 && (
                    <span className="rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-2 py-0.5 font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
                      {guideCount} guides
                    </span>
                  )}
                </div>
                <p className="m-0 mt-2 max-w-3xl text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Guides to the architecture, the planning engine, RAG and memory, human-in-the-loop approvals, multi-agent communication and more.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] group-hover:underline underline-offset-4">
                <span>Browse guides</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* API Reference */}
          <article className="flex flex-col justify-between rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-7">
            <div>
              <div className="flex items-center gap-2.5 text-[var(--color-text-link)]">
                <Code2 className="h-5 w-5" aria-hidden="true" />
                <h2 className="m-0 text-[20px] font-semibold text-[var(--color-text-primary)]">
                  API Reference
                </h2>
              </div>
              <p className="m-0 mt-3 text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
                TypeDoc reference for the classes, functions and interfaces that @framers/agentos exports, generated from the TypeScript source.
              </p>
            </div>
            <div className="mt-6">
              <a
                href="https://docs.agentos.sh/api"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary min-h-[44px]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>API Reference</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </article>

          {/* Popular Guides */}
          <article className="flex flex-col justify-between rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-7">
            <div>
              <div className="flex items-center gap-2.5 text-[var(--color-text-link)]">
                <FileCode className="h-5 w-5" aria-hidden="true" />
                <h2 className="m-0 text-[20px] font-semibold text-[var(--color-text-primary)]">
                  Popular Guides
                </h2>
              </div>
              <ul className="mt-3 space-y-2.5 text-[15.5px]">
                <li>
                  <a
                    href="https://docs.agentos.sh/architecture/system-architecture"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Architecture Overview</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://docs.agentos.sh/features/planning-engine"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Planning Engine</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://docs.agentos.sh/features/human-in-the-loop"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>Human-in-the-Loop</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://docs.agentos.sh/features/rag-memory"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>RAG &amp; Memory</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <Link href={`/${params.locale}/guides`} className="btn-secondary min-h-[44px]">
                <span>View all guides</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* GitHub Repository */}
          <article className="flex flex-col justify-between rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-7">
            <div>
              <div className="flex items-center gap-2.5 text-[var(--color-text-link)]">
                <Github className="h-5 w-5" aria-hidden="true" />
                <h2 className="m-0 text-[20px] font-semibold text-[var(--color-text-primary)]">
                  Source Code
                </h2>
              </div>
              <p className="m-0 mt-3 text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
                Explore the full source code, examples, and contribute to AgentOS on GitHub. Apache-2.0 licensed.
              </p>
            </div>
            <div className="mt-6">
              <a
                href="https://github.com/framerslab/agentos"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary min-h-[44px]"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>View on GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </article>

          {/* Quick Start */}
          <article className="rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-7">
            <div className="flex items-center gap-2.5 text-[var(--color-text-link)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <h2 className="m-0 text-[20px] font-semibold text-[var(--color-text-primary)]">
                Getting Started
              </h2>
            </div>
            <p className="m-0 mt-3 mb-4 text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
              New to AgentOS? Start here with installation instructions and your first agent.
            </p>
            <CodeSnippet
              language="typescript"
              code={`npm install @framers/agentos

import { generateText } from '@framers/agentos';

const result = await generateText({
  provider: 'openai',
  prompt: 'Explain quantum computing in one sentence.',
});
console.log(result.text);`}
            />
            <a
              href="https://docs.agentos.sh/getting-started"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
            >
              <span>Read the Getting Started guide</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </article>
        </div>

        {/* Where the reference comes from */}
        <div className="mt-10 rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6">
          <h2 className="m-0 text-[18px] font-semibold text-[var(--color-text-primary)]">
            How the reference is built
          </h2>
          <p className="m-0 mt-2 text-[15.5px] leading-[1.55] text-[var(--color-text-secondary)]">
            The API reference is generated from the TypeScript source of framerslab/agentos with TypeDoc and published on docs.agentos.sh, next to the guides.
          </p>
        </div>

        {/* Benchmark methodology CTA */}
        <MethodologyCTA />
      </div>
    </div>
  );
}
