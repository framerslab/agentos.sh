import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock, ExternalLink } from 'lucide-react';
import { getAllGuides, getGuideCategories } from '../../../lib/guides';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { estimateReadingTimeMinutes, formatUtcDate } from '@/lib/format-date';
import { HomeBottomInstallRow } from '@/components/sections/HomeBottomInstallRow';

interface GuideLinkItem {
  title: string;
  description: string;
  href: string;
}

interface GuideJourneyGroup {
  step: string;
  heading: string;
  items: ReadonlyArray<GuideLinkItem>;
}

const GUIDE_JOURNEY_GROUPS: ReadonlyArray<GuideJourneyGroup> = [
  {
    step: '1',
    heading: 'Start',
    items: [
      {
        title: 'Getting Started',
        description: 'Install @framers/agentos, pick a model provider and get a first reply from one TypeScript file.',
        href: 'https://docs.agentos.sh/getting-started',
      },
      {
        title: 'System Architecture',
        description: 'How agent(), gmi(),agency(), memory storage and guardrails fit together in a Node app.',
        href: 'https://docs.agentos.sh/architecture/system-architecture',
      },
    ],
  },
  {
    step: '2',
    heading: 'Add memory',
    items: [
      {
        title: 'RAG and Memory Storage',
        description: 'Keep conversation history and embeddings in your own SQLite or Postgres database.',
        href: 'https://docs.agentos.sh/features/rag-memory',
      },
      {
        title: 'Cognitive Memory and GMIs',
        description: 'Character files, shifting mood, Ebbinghaus decay and speaker-tagged memory traces across sessions.',
        href: 'https://docs.agentos.sh/features/cognitive-memory',
      },
    ],
  },
  {
    step: '3',
    heading: 'Add the history check',
    items: [
      {
        title: 'Premise Contradiction Guardrail',
        description: 'Look up what was really agreed when a user writes “as we agreed,” in AgentOS or standalone with createPremiseGuard().',
        href: 'https://docs.agentos.sh/features/premise-contradiction-guardrail',
      },
      {
        title: 'Guardrail Packs',
        description: 'Streaming secret and PII redaction, tool-call checks and content rules.',
        href: 'https://docs.agentos.sh/features/guardrails',
      },
      {
        title: 'GUARDS.md Standard',
        description: 'Enforce file-read boundaries and split-chunk credential scrubbing outside the model.',
        href: 'https://guards.md/',
      },
    ],
  },
  {
    step: '4',
    heading: 'Build a team',
    items: [
      {
        title: 'Agent Teams and Communication',
        description: 'Run agents across sequential, parallel, debate, review-loop, hierarchical, graph and panel strategies.',
        href: 'https://docs.agentos.sh/features/agent-communication',
      },
      {
        title: 'Planning Engine',
        description: 'Break multi-step work into checked steps and spawn temporary specialists when needed.',
        href: 'https://docs.agentos.sh/features/planning-engine',
      },
      {
        title: 'Human-in-the-Loop and LLM Judges',
        description: 'Require human sign-off or hitl.llmJudge() approval before an agent runs sensitive tools.',
        href: 'https://docs.agentos.sh/features/human-in-the-loop',
      },
    ],
  },
  {
    step: '5',
    heading: 'Ship',
    items: [
      {
        title: 'Streaming Voice Pipeline',
        description: 'Connect speech-to-text, a running agent and text-to-speech with interruption handling.',
        href: 'https://docs.agentos.sh/features/voice-pipeline',
      },
      {
        title: 'TypeDoc API Reference',
        description: 'Every exported function, option and TypeScript interface in @framers/agentos.',
        href: 'https://docs.agentos.sh/api/',
      },
      {
        title: 'Benchmarks and Reproducible Harness',
        description: 'Recall, false-claim and cost evaluations with JSON receipts in agentos-bench.',
        href: 'https://docs.agentos.sh/benchmarks',
      },
    ],
  },
];

type Props = {
  params: {
    locale: string;
  };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const title = 'AgentOS Guides: Build AI Agents in TypeScript';
  const description =
    'AgentOS guides in the order you need them, from a first agent in TypeScript to memory across chats, the history check, a team of agents and going live.';
  const path = '/guides';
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

export default function GuidesPage({ params }: Props) {
  const guides = getAllGuides();
  const categories = getGuideCategories();

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(params.locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'Guides', item: canonical(params.locale, '/guides') },
            ],
          }),
        }}
      />

      {/* Hero (`COPY_AND_BLOG_AUDIT.md` Part 1 #8) */}
      <section className="border-b border-[var(--color-border-primary)] pt-12 pb-12 sm:pt-16 sm:pb-14">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <h1 className="max-w-[30ch] text-[32px] font-bold tracking-[-0.025em] text-[var(--color-text-primary)] sm:text-[46px] leading-[1.12]">
            Build your first AgentOS agent in TypeScript, then give it memory
          </h1>
          <p className="mt-5 max-w-[66ch] text-[18px] sm:text-[19px] leading-[1.65] text-[var(--color-text-secondary)]">
            Guides in the order you need them, from a first reply to memory across chats, the history check, a team of agents and going live. They open on docs.agentos.sh.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="https://docs.agentos.sh/getting-started"
              className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded px-4 py-2 text-[15px] font-semibold"
            >
              <span>Start with the first agent</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-5 text-[15px] text-[var(--color-text-secondary)]">
            Node 22 or newer · Apache-2.0 · Samples in TypeScript
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6 sm:py-16 space-y-12">
        {/* 5 Reader-Journey Groups (`DECISIONS.md` Section 5.6) */}
        {GUIDE_JOURNEY_GROUPS.map((group) => (
          <section key={group.heading} className="space-y-4">
            <h2 className="text-[22px] sm:text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              {group.step}. {group.heading}
            </h2>
            <div className="divide-y divide-[var(--color-border-primary)] rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)]">
              {group.items.map((guide) => (
                <a
                  key={guide.href}
                  href={guide.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col gap-1 px-5 py-4 transition-colors hover:bg-[var(--color-background-secondary)] sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-2 text-[17px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)]">
                      <span>{guide.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
                    </div>
                    <p className="mt-1 max-w-3xl text-[15.5px] leading-[1.55] text-[var(--color-text-secondary)]">
                      {guide.description}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[14px] text-[var(--color-text-link)] group-hover:underline">
                    Read guide →
                  </span>
                </a>
              ))}
            </div>
          </section>
        ))}

        {/* Local monorepo guide files, if present */}
        {guides.length > 0 &&
          categories.map((category) => {
            const categoryGuides = guides.filter((g) => g.category === category);
            return (
              <section key={category} className="space-y-4">
                <h2 className="text-[22px] font-semibold text-[var(--color-text-primary)]">
                  {category} ({categoryGuides.length})
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {categoryGuides.map((guide) => (
                    <Link
                      key={guide.slug}
                      href={`/${params.locale}/guides/${guide.slug}`}
                      className="group rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5 transition-colors hover:border-[var(--color-accent-primary)]"
                    >
                      <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)]">
                        {guide.title}
                      </h3>
                      <p className="mt-1.5 text-[15px] text-[var(--color-text-secondary)] line-clamp-2">
                        {guide.description}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-[var(--color-text-muted)] tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{estimateReadingTimeMinutes(guide.content)} min read</span>
                        </span>
                        {guide.lastModified && (
                          <span>Updated {formatUtcDate(guide.lastModified, 'short')}</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}

        <div className="border-t border-[var(--color-border-primary)] pt-10">
          <HomeBottomInstallRow />
        </div>
      </div>
    </div>
  );
}
