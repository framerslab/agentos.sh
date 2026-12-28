import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, ExternalLink, Github } from 'lucide-react';
import { blogPostHref } from '@/lib/seo/blog-href';
import { getAllPosts, type Post } from '@/lib/markdown';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { estimateReadingTimeMinutes, formatUtcDate } from '@/lib/format-date';
import { HomeBottomInstallRow } from '@/components/sections/HomeBottomInstallRow';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'blogIndex' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  const path = '/blog';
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
      card: 'summary_large_image' as const,
      title,
      description,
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
    <figure className="min-w-0 self-center rounded border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-4 sm:px-7 sm:py-6">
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
  const lead = posts[0];
  const others = posts.filter((post) => post !== lead);
  const features = others.filter((post) => post.featured).slice(0, 2);
  const archive = others.filter((post) => !features.includes(post));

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
              { '@type': 'ListItem', position: 2, name: 'Blog', item: canonical(locale, '/blog') },
            ],
          }),
        }}
      />

      {/* Hero (`COPY_AND_BLOG_AUDIT.md` Part 1 #10) */}
      <section className="border-b border-[var(--color-border-primary)] pt-12 pb-12 sm:pt-16 sm:pb-14">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <h1 className="max-w-[30ch] text-[32px] font-bold tracking-[-0.025em] text-[var(--color-text-primary)] sm:text-[46px] leading-[1.12]">
            {t('title')}
          </h1>
          <p className="mt-5 max-w-[66ch] text-[18px] sm:text-[19px] leading-[1.65] text-[var(--color-text-secondary)]">
            {t('intro')}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="https://docs.agentos.sh/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded px-4 py-2 text-[15px] font-semibold"
            >
              <span>{t('ctaDocs')}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/framerslab/agentos-bench"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-flex min-h-[42px] items-center gap-2 rounded px-4 py-2 text-[15px] font-semibold"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>{t('ctaBench')}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-5 text-[15px] text-[var(--color-text-secondary)]">
            {t('trustLine')}
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-6">
        {lead && (
          <article
            className={
              lead.slug === citationPost
                ? 'grid gap-5 py-6 sm:py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14'
                : 'py-6 sm:py-10'
            }
          >
            <div className="min-w-0 self-center">
              {byline(lead)}
              <Link
                href={blogPostHref(locale, lead.slug)}
                className="group mt-3 block max-w-4xl rounded-sm focus-visible:outline-offset-4"
              >
                <h2 className="text-[28px] font-bold leading-[1.14] tracking-tight [text-wrap:balance] group-hover:underline sm:text-[38px]">
                  {lead.title}
                </h2>
                <p className="mt-4 max-w-[44rem] text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                  {lead.excerpt}
                </p>
                <span className="mt-3 inline-flex min-h-11 items-center gap-2 text-[16px] font-semibold text-[var(--color-text-link)]">
                  <span>{t('read')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
                <h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-[26px]">
                  <Link
                    href={blogPostHref(locale, post.slug)}
                    className="block min-h-11 hover:underline focus-visible:outline-offset-4"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-3 text-[17px] leading-[1.6] text-[var(--color-text-secondary)]">
                  {post.excerpt}
                </p>
              </article>
            ))}
          </div>
        )}

        {archive.length > 0 && (
          <section aria-labelledby="all-posts-heading" className="border-t border-[var(--color-border-primary)]">
            <h2 id="all-posts-heading" className="py-6 text-[24px] sm:text-[28px] font-semibold tracking-tight">
              {t('more')}
            </h2>
            {archive.map((post) => (
              <article
                key={post.slug}
                id={post.slug === 'agentos-vs-langgraph-vs-crewai' ? 'page=2' : undefined}
                className="grid scroll-mt-24 items-baseline gap-x-8 gap-y-2 border-t border-[var(--color-border-primary)] py-6 md:grid-cols-[14rem_minmax(0,1fr)]"
              >
                {byline(post)}
                <Link
                  href={blogPostHref(locale, post.slug)}
                  className="group block max-w-[45rem] rounded-sm focus-visible:outline-offset-4"
                >
                  <h3 className="text-[20px] font-semibold leading-tight tracking-tight group-hover:underline sm:text-[22px]">
                    {post.title}
                  </h3>
                  <p className="mt-2 text-[17px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {post.excerpt}
                  </p>
                </Link>
              </article>
            ))}
          </section>
        )}

        {posts.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-lg text-[var(--color-text-muted)]">No posts yet.</p>
          </div>
        )}

        <div className="mt-12 border-t border-[var(--color-border-primary)] pt-10">
          <HomeBottomInstallRow />
        </div>
      </div>
    </div>
  );
}
