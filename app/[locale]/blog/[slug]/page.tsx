import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Route } from 'next';
import { getAllPosts, getPostBySlug, getPostSlugs } from '@/lib/markdown';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { TableOfContents } from '@/components/blog/TableOfContents';
import { Comments } from '@/components/blog/Comments';
import { ReadingProgress } from '@/components/blog/ReadingProgress';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { defaultLocale, locales } from '../../../../i18n';
import { canonical as canonicalUrl } from '@/lib/seo/canonical';
import { blogPostHref } from '@/lib/seo/blog-href';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { countMarkdownWords, estimateReadingTimeMinutes, formatUtcDate } from '@/lib/format-date';
import { extractToc } from '@/lib/toc';

type Props = {
  params: { locale: string; slug: string };
};

export function generateStaticParams() {
  const slugs = getPostSlugs();
  return locales.flatMap((locale) =>
    slugs.map((file) => ({
      locale,
      slug: file.replace(/\.md$/, ''),
    }))
  );
}

export async function generateMetadata({ params: { locale, slug } }: Props) {
  const post = getPostBySlug(slug);
  if (!post) return {};

  const path = `/blog/${slug}`;
  const url = canonicalUrl(locale, path);

  const SITE_ORIGIN = 'https://agentos.sh';
  const generatedOgPath = `/img/blog/og/${slug}.png`;
  const ogPath = post.image && post.image.startsWith('/img/blog/og/')
    ? post.image
    : generatedOgPath;
  const ogVersion = encodeURIComponent(String(post.updated || post.lastModified || post.date || ''));
  const ogImageUrl = `${SITE_ORIGIN}${ogPath}${ogVersion ? `?v=${ogVersion}` : ''}`;
  const ogAlt = post.imageAlt || `${post.title} | AgentOS Engineering`;
  const fallbackImageUrl = post.image
    ? `${SITE_ORIGIN}${post.image}`
    : `${SITE_ORIGIN}/og-image-v2.png`;

  return {
    title: `${post.title} | AgentOS Blog`,
    description: post.excerpt || post.title,
    keywords: post.keywords || '',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: post.title,
      description: post.excerpt || post.title,
      url,
      siteName: 'AgentOS',
      locale: locale === 'en' ? 'en_US' : locale,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: ogAlt,
          type: 'image/png',
        },
        ...(post.image && !post.image.startsWith('/img/blog/og/')
          ? [{ url: fallbackImageUrl, alt: ogAlt }]
          : []),
      ],
      type: 'article',
      publishedTime: post.date,
      modifiedTime: post.updated || post.lastModified || post.date,
      authors: [post.author || 'Framers Lab, Inc.'],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: post.title,
      description: post.excerpt || post.title,
      images: [{ url: ogImageUrl, alt: ogAlt }],
      site: '@framerslab',
      creator: '@framerslab',
    },
  };
}

export default function BlogPostPage({ params: { locale, slug } }: Props) {
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const blogHref = locale === defaultLocale ? '/blog/' : `/${locale}/blog/`;
  const canonical = canonicalUrl(locale, `/blog/${slug}`);
  const formattedDate = formatUtcDate(post.date, 'long');
  const wordCount = countMarkdownWords(post.content);
  const readMinutes = estimateReadingTimeMinutes(post.content);
  const hasToc = extractToc(post.content).length > 0;
  const isOrgAuthor = !post.author || /\b(team|inc|llc|ai|labs?|framers|group)\b|frame\.dev/i.test(post.author);
  const isJohnny = !isOrgAuthor && post.author?.trim().toLowerCase() === 'johnny dunn';

  const allPosts = getAllPosts().filter((p) => p.slug !== slug);
  const relatedPosts = [
    ...allPosts.filter((p) => p.category && p.category === post.category),
    ...allPosts.filter((p) => !p.category || p.category !== post.category),
  ].slice(0, 3);

  const mainColumn = (
    <>
      {/* Back link */}
      <Link
        href={blogHref as Route}
        className="mb-3 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-link)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to blog
      </Link>

      {/* Post header — title leads directly without ornamental eyebrow above H1 */}
      <header className="mb-5">
        <h1 className="text-[2rem] font-extrabold leading-[1.12] tracking-tight text-[var(--color-text-primary)] [text-wrap:balance] sm:text-4xl lg:text-[2.75rem]">
          {post.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-[var(--color-text-secondary)]">
          {post.author && (isJohnny ? (
            <a
              href="https://johnny.mov/"
              className="inline-flex min-h-11 items-center font-semibold text-[var(--color-text-link)] underline underline-offset-4"
            >
              {post.author}
            </a>
          ) : (
            <span className="font-medium">{post.author}</span>
          ))}
          {formattedDate && <time dateTime={post.date}>{formattedDate}</time>}
          <span>{readMinutes} min read</span>
        </div>
        {post.excerpt && (
          <p className="mt-3 max-w-[36rem] text-lg leading-relaxed [text-wrap:pretty]">
            {post.excerpt}
          </p>
        )}
      </header>

      {/* Mobile collapsible TOC */}
      {hasToc && (
        <TableOfContents content={post.content} placement="inline" />
      )}

      {/* Keep prose readable while tables, code, and interactive figures use the full column. */}
      <div className="[&>article_:is(p,li)]:text-[var(--color-text-primary)] [&>article>:is(p,ul,ol,blockquote)]:max-w-[36rem] [&>article>p]:text-[1.125rem] [&>article>:is(blockquote,ul,ol)_p]:text-[1.125rem]">
        <MarkdownRenderer content={post.content} fullWidth />
      </div>

      {/* Related Articles for SEO & reader discovery */}
      {relatedPosts.length > 0 && (
        <section
          aria-labelledby="related-articles-heading"
          className="mt-16 border-t border-[var(--color-border-subtle)] pt-10"
        >
          <h2
            id="related-articles-heading"
            className="mb-6 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]"
          >
            Keep reading
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {relatedPosts.map((rel) => {
              const href = blogPostHref(locale, rel.slug);
              const relReadMins = estimateReadingTimeMinutes(rel.content);
              return (
                <Link
                  key={href}
                  href={href}
                  className="group flex flex-col rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 transition-all hover:-translate-y-0.5 hover:border-[var(--color-accent-primary)] hover:shadow-lg"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-[var(--color-text-secondary)] tabular-nums">
                    <span>{formatUtcDate(rel.date, 'short')}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                      {relReadMins} min read
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold leading-snug text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-text-link)]">
                    {rel.title}
                  </h3>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-[var(--color-text-link)]">
                    Read
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Comments */}
      <Comments slug={slug} />

      {/* Footer */}
      <footer className="mt-14 flex flex-wrap items-center justify-between gap-x-4 border-t border-[var(--color-border-subtle)] pt-8">
        <Link
          href={blogHref as Route}
          className="inline-flex min-h-[44px] items-center gap-2 text-base font-semibold text-[var(--color-text-link)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all articles
        </Link>
        <a href="#main-content" className="inline-flex min-h-[44px] items-center text-base font-semibold text-[var(--color-text-link)] hover:underline sm:hidden">
          Back to top
        </a>
      </footer>
    </>
  );

  return (
    <div className="relative overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      <ReadingProgress />

      {/* BlogPosting JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.excerpt || post.title,
            datePublished: post.date,
            dateModified: post.updated || post.lastModified || post.date,
            // Each localized shell renders the same English Markdown file.
            inLanguage: defaultLocale,
            timeRequired: `PT${readMinutes}M`,
            ...(wordCount > 0 ? { wordCount } : {}),
            ...(post.category ? { articleSection: post.category } : {}),
            author: isOrgAuthor
              ? {
                  '@type': 'Organization',
                  '@id': 'https://frame.dev/#organization',
                  name: 'Framers Lab, Inc.',
                  url: 'https://frame.dev',
                }
              : isJohnny
                ? {
                    '@type': 'Person',
                    name: 'Johnny Dunn',
                    url: 'https://johnny.mov',
                    sameAs: ['https://github.com/jddunn', 'https://frame.dev'],
                  }
                : {
                    '@type': 'Person',
                    name: post.author,
                    url: 'https://frame.dev',
                  },
            publisher: {
              '@type': 'Organization',
              '@id': 'https://frame.dev/#organization',
              name: 'Framers Lab, Inc.',
              url: 'https://frame.dev',
              logo: {
                '@type': 'ImageObject',
                url: 'https://agentos.sh/icon-512.png',
                width: 512,
                height: 512,
              },
            },
            mainEntityOfPage: canonical,
            image: {
              '@type': 'ImageObject',
              url: post.image
                ? `https://agentos.sh${post.image}`
                : `https://agentos.sh/img/blog/og/${slug}.png`,
              width: 1200,
              height: 630,
            },
          }).replace(/</g, '\\u003c'),
        }}
      />
      {/* BreadcrumbList JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonicalUrl(locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'Blog', item: canonicalUrl(locale, '/blog') },
              { '@type': 'ListItem', position: 3, name: post.title, item: canonical },
            ],
          }).replace(/</g, '\\u003c'),
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-20 sm:px-6 sm:pt-24 lg:px-10 2xl:max-w-[82rem] 2xl:px-12">
        {hasToc ? (
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_16rem] xl:gap-x-12 2xl:grid-cols-[7.5rem_minmax(0,1fr)_16rem]">
            {/* Left optical counterweight on 2xl+ viewports */}
            <div aria-hidden="true" className="hidden 2xl:block" />
            <div className="min-w-0">{mainColumn}</div>
            {/* Sticky right-rail table of contents (lg+ only) */}
            <TableOfContents content={post.content} />
          </div>
        ) : (
          <div className="mx-auto min-w-0 max-w-4xl">{mainColumn}</div>
        )}
      </div>
    </div>
  );
}
