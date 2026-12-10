import Link from 'next/link';
import type { Route } from 'next';
import { getAllPosts } from '@/lib/markdown';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { DiscordCTA } from '@/components/sections/discord-cta';
import { PaginatedPosts, type PaginatedPost } from '@/components/blog/PaginatedPosts';
import { Calendar, ArrowRight, Clock, Tag } from 'lucide-react';
import { estimateReadingTimeMinutes, formatUtcDate } from '@/lib/format-date';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props) {
  const path = '/blog';
  const url = canonical(locale, path);

  return {
    title: 'AgentOS Blog | TypeScript AI Agent Framework Tutorials & Benchmarks',
    description:
      'Technical articles, framework comparisons, tutorials, and engineering insights from the AgentOS team. Learn how to build production AI agents with TypeScript.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'AgentOS Blog | TypeScript AI Agent Framework Tutorials & Benchmarks',
      description:
        'Technical articles, framework comparisons, tutorials, and engineering insights from the AgentOS team.',
      url,
      siteName: 'AgentOS',
      images: [{ url: '/og-image-v2.png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: 'AgentOS Blog | TypeScript AI Agent Framework Tutorials & Benchmarks',
      description:
        'Technical articles, framework comparisons, and tutorials for building AI agents with TypeScript.',
    },
  };
}

const categoryColors: Record<string, string> = {
  Engineering: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/25',
  Announcements: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  Comparison: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/25',
  Tutorial: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/25',
  'Case Study': 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
};

export default async function BlogPage({ params: { locale } }: Props) {
  const posts = getAllPosts();

  const featuredPosts = posts.filter((p) => p.featured === true);
  const standardPosts = posts.filter((p) => p.featured !== true);

  return (
    <div className="relative overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'Blog', item: canonical(locale, '/blog') },
            ],
          }),
        }}
      />

      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-cyan-500/10" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-6 sm:pt-28 lg:px-8">
        <header className="mb-14 text-center">
          <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-5xl">
            Blog
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-[var(--color-text-secondary)]">
            Technical articles, framework comparisons, benchmarks, and engineering notes on building
            production AI agents with TypeScript.
          </p>
        </header>

        {featuredPosts.length > 0 && (
          <section aria-labelledby="featured-heading" className="mb-16">
            <div className="mb-6 flex items-center gap-3">
              <span
                aria-hidden="true"
                className="block h-[2px] w-10 rounded-full"
                style={{
                  background: 'linear-gradient(90deg, #22d3ee, var(--color-accent-primary))',
                }}
              />
              <h2
                id="featured-heading"
                className="text-base font-bold text-[var(--color-text-primary)]"
              >
                Featured
              </h2>
            </div>
            <div
              className={`grid gap-6 ${featuredPosts.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}
            >
              {featuredPosts.map((post) => {
                const href = `/${locale}/blog/${post.slug}`;
                const colorClass =
                  categoryColors[post.category || ''] ||
                  'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/25';
                const readMins = estimateReadingTimeMinutes(post.content);
                return (
                  <article key={post.slug} className="group">
                    <Link
                      href={href as Route}
                      className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-accent-primary)] hover:shadow-xl"
                    >
                      {post.image && (
                        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--color-background-tertiary)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={post.image}
                            alt={post.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                            aria-hidden="true"
                          />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-6 sm:p-7">
                        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
                          {post.category && (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-semibold ${colorClass}`}
                            >
                              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                              {post.category}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 text-[var(--color-text-muted)] tabular-nums">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatUtcDate(post.date, 'long')}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] font-medium tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                            {readMins} min read
                          </span>
                        </div>
                        <h3 className="mb-3 text-2xl font-bold leading-snug text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-text-link)] sm:text-[1.65rem]">
                          {post.title}
                        </h3>
                        {post.excerpt && (
                          <p className="mb-5 line-clamp-3 text-base leading-relaxed text-[var(--color-text-secondary)]">
                            {post.excerpt}
                          </p>
                        )}
                        <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] transition-all group-hover:gap-2.5">
                          Read article
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {standardPosts.length > 0 && (
          <section aria-labelledby="all-posts-heading">
            {featuredPosts.length > 0 ? (
              <div className="mb-6 flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="block h-[2px] w-10 rounded-full bg-[var(--color-border-primary)]"
                />
                <h2
                  id="all-posts-heading"
                  className="text-base font-bold text-[var(--color-text-primary)]"
                >
                  All posts
                </h2>
              </div>
            ) : (
              <h2 id="all-posts-heading" className="sr-only">
                All posts
              </h2>
            )}
            <PaginatedPosts
              posts={standardPosts.map<PaginatedPost>((p) => ({
                slug: p.slug,
                title: p.title,
                excerpt: p.excerpt,
                date: p.date,
                category: p.category,
                readingMinutes: estimateReadingTimeMinutes(p.content),
              }))}
              locale={locale}
              pageSize={10}
            />
          </section>
        )}

        {posts.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-lg text-[var(--color-text-muted)]">No posts yet. Check back soon.</p>
          </div>
        )}

        {posts.length > 0 && <DiscordCTA variant="section" className="mt-16" />}
      </div>
    </div>
  );
}
