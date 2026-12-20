import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Route } from 'next';
import { getAllPosts, type Post } from '@/lib/markdown';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { DiscordCTA } from '@/components/sections/discord-cta';
import { ArrowRight } from 'lucide-react';
import { estimateReadingTimeMinutes, formatUtcDate } from '@/lib/format-date';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props) {
  const path = '/blog';
  const url = canonical(locale, path);

  return {
    title: 'AgentOS Blog | AI agent memory, evaluations and TypeScript',
    description:
      'Read the tests behind AgentOS, from tracing a wrong answer to its source to measuring what an AI agent remembers across 50 chats.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'AgentOS Blog | AI agent memory, evaluations and TypeScript',
      description:
        'Read the tests behind AgentOS, from tracing a wrong answer to its source to measuring what an AI agent remembers across 50 chats.',
      url,
      siteName: 'AgentOS',
      images: [{ url: '/og-image-v2.png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: 'AgentOS Blog | AI agent memory, evaluations and TypeScript',
      description:
        'Read the tests behind AgentOS, from tracing a wrong answer to its source to measuring what an AI agent remembers across 50 chats.',
    },
  };
}

const citationPost = 'checking-ai-citations-against-source-records';

function DateAndLength({ post, locale, duration }: { post: Post; locale: string; duration: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 text-[15px] text-[var(--color-text-secondary)]">
      <time dateTime={post.date}>{formatUtcDate(post.date, 'short', locale)}</time>
      <span aria-hidden="true">·</span>
      <span>{duration}</span>
    </div>
  );
}

async function CitationExample({ locale }: Props['params']) {
  const t = await getTranslations({ locale, namespace: 'blogIndex' });
  return (
    <figure className="min-w-0 self-center border-y-2 border-current bg-[var(--color-background-secondary)] px-4 py-4 sm:px-7 sm:py-6">
      <figcaption className="mb-3 flex flex-wrap justify-between gap-x-4 text-[15px] text-[var(--color-text-secondary)]">
        <span>{t('sheet')}</span>
        <span>{t('page')}</span>
      </figcaption>
      <div className="flex items-center justify-between gap-3 border-y border-[var(--color-border-primary)] py-4 text-lg">
        <span>
          {t('maximum')} <span className="font-mono text-[15px]">(D4)</span>
        </span>
        <strong className="whitespace-nowrap font-mono text-2xl">15 V</strong>
      </div>
      <table className="mt-4 w-full table-fixed text-left text-base tabular-nums [overflow-wrap:anywhere]">
        <thead className="text-[15px] text-[var(--color-text-secondary)]">
          <tr>
            <th className="font-medium">{t('answer')}</th>
            <th className="w-[37%] font-medium">{t('record')}</th>
            <th className="text-right font-medium">{t('verifier')}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="pt-2">50 V</td>
            <td className="pt-2">15 V</td>
            <td className="pt-2 text-right font-semibold">{t('rejected')}</td>
          </tr>
          <tr>
            <td className="pt-2">50 V</td>
            <td className="pt-2">50 V</td>
            <td className="pt-2 text-right font-semibold text-[var(--color-text-link)]">{t('passed')}</td>
          </tr>
        </tbody>
      </table>
    </figure>
  );
}

export default async function BlogPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: 'blogIndex' });
  const byline = (post: Post) => (
    <DateAndLength
      post={post}
      locale={locale}
      duration={t('minutes', { minutes: estimateReadingTimeMinutes(post.content) })}
    />
  );
  const posts = getAllPosts();
  const lead = posts.find((post) => post.slug === citationPost) ?? posts[0];
  const others = posts.filter((post) => post !== lead);
  const features = others.filter((post) => post.featured).slice(0, 2);
  const archive = others.filter((post) => !features.includes(post));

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
              { '@type': 'ListItem', position: 2, name: t('title'), item: canonical(locale, '/blog') },
            ],
          }),
        }}
      />

      <div className="mx-auto max-w-6xl px-5 pb-24 pt-24 sm:px-8 sm:pt-28">
        <header className="flex flex-wrap items-baseline gap-x-7 gap-y-1 border-b border-[var(--color-border-primary)] pb-5">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{t('title')}</h1>
          <p className="text-lg text-[var(--color-text-secondary)]">
            {t('intro')}
          </p>
        </header>

        {lead && (
          <article className="grid gap-5 py-6 sm:py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
            <div className="min-w-0 self-center">
              {byline(lead)}
              <Link
                href={`/${locale}/blog/${lead.slug}` as Route}
                className="group mt-3 block rounded-sm focus-visible:outline-offset-4"
              >
                <h2 className="text-[2rem] font-bold leading-[1.12] tracking-tight [text-wrap:balance] group-hover:underline sm:text-[2.75rem]">
                  {lead.title}
                </h2>
                <p className="mt-4 max-w-[36rem] text-lg leading-relaxed">{lead.excerpt}</p>
                <span className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-[var(--color-text-link)]">
                  {t('read')} <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </Link>
            </div>
            {lead.slug === citationPost && <CitationExample locale={locale} />}
          </article>
        )}

        {features.length > 0 && (
          <div className="grid gap-x-14 border-t border-[var(--color-border-primary)] md:grid-cols-2">
            {features.map((post) => (
              <article key={post.slug} className="py-7 sm:py-9">
                {byline(post)}
                <h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-3xl">
                  <Link
                    href={`/${locale}/blog/${post.slug}` as Route}
                    className="block min-h-11 hover:underline focus-visible:outline-offset-4"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-3 text-lg leading-relaxed">{post.excerpt}</p>
              </article>
            ))}
          </div>
        )}

        {archive.length > 0 && (
          <section aria-labelledby="all-posts-heading" className="border-t-2 border-current">
            <h2 id="all-posts-heading" className="py-6 text-3xl font-bold tracking-tight">
              {t('more')}
            </h2>
            {archive.map((post) => (
              <article
                key={post.slug}
                // Keep the original archive's second-page bookmarks usable.
                id={post.slug === 'agentos-vs-langgraph-vs-crewai' ? 'page=2' : undefined}
                className="grid scroll-mt-24 items-baseline gap-x-8 gap-y-2 border-t border-[var(--color-border-subtle)] py-6 md:grid-cols-[14rem_minmax(0,1fr)]"
              >
                {byline(post)}
                <Link
                  href={`/${locale}/blog/${post.slug}` as Route}
                  className="group block max-w-[43rem] rounded-sm focus-visible:outline-offset-4"
                >
                  <h3 className="text-[1.375rem] font-bold leading-tight tracking-tight group-hover:underline sm:text-2xl">
                    {post.title}
                  </h3>
                  <p className="mt-2 text-lg leading-relaxed">{post.excerpt}</p>
                </Link>
              </article>
            ))}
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
