import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Clock, BookOpen, ChevronRight, Github } from 'lucide-react';
import { getAllGuides, getGuideBySlug } from '../../../../lib/guides';
import { MarkdownRenderer } from '../../../../components/markdown-renderer';
import { locales } from '../../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { estimateReadingTimeMinutes, formatUtcDate, slugifyHeading } from '@/lib/format-date';

type Props = {
  params: {
    locale: string;
    slug: string;
  };
};

/** Disable dynamic route fallback — only pre-rendered slugs are served. */
export const dynamicParams = false;

export async function generateStaticParams() {
  const guides = getAllGuides();

  // In standalone CI (no monorepo), no guides are available.
  // Return a placeholder so static export doesn't fail on zero params.
  if (guides.length === 0) {
    return locales.map((locale) => ({ locale, slug: 'placeholder' }));
  }

  return locales.flatMap((locale) =>
    guides.map((guide) => ({
      locale,
      slug: guide.slug,
    }))
  );
}

export async function generateMetadata({ params }: Props) {
  const guide = getGuideBySlug(params.slug);
  if (!guide) return { title: 'Guide Not Found' };

  const path = `/guides/${params.slug}`;
  const url = canonical(params.locale, path);

  return {
    title: `${guide.title} | AgentOS Guides`,
    description: guide.description,
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: `${guide.title} | AgentOS Guides`,
      description: guide.description,
      url,
      siteName: 'AgentOS',
      images: [{ url: '/og-image-v2.png' }],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${guide.title} | AgentOS Guides`,
      description: guide.description,
      images: ['/og-image-v2.png'],
    },
  };
}

export default function GuidePage({ params }: Props) {
  const guide = getGuideBySlug(params.slug);

  if (!guide) {
    notFound();
  }

  const allGuides = getAllGuides();
  const currentIndex = allGuides.findIndex(g => g.slug === guide.slug);
  const prevGuide = currentIndex > 0 ? allGuides[currentIndex - 1] : null;
  const nextGuide = currentIndex < allGuides.length - 1 ? allGuides[currentIndex + 1] : null;

  // Generate table of contents from content
  const headings = guide.content.match(/^#{1,3}\s+.+$/gm) || [];
  const toc = headings.map(h => {
    const level = h.match(/^#+/)?.[0].length || 1;
    const text = h.replace(/^#+\s+/, '');
    const id = slugifyHeading(text);
    return { level, text, id };
  }).filter(h => h.level <= 3);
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
              { '@type': 'ListItem', position: 2, name: 'Guides', item: canonical(params.locale, '/guides') },
              { '@type': 'ListItem', position: 3, name: guide.title, item: canonical(params.locale, `/guides/${params.slug}`) },
            ],
          }).replace(/</g, '\\u003c'),
        }}
      />
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 pt-8 pb-16">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-[14px] text-[var(--color-text-muted)]">
          <Link href={`/${params.locale}/docs`} className="hover:text-[var(--color-accent-primary)] transition-colors">
            Docs
          </Link>
          <ChevronRight className="w-4 h-4" />
          <Link href={`/${params.locale}/guides`} className="hover:text-[var(--color-accent-primary)] transition-colors">
            Guides
          </Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-[var(--color-text-secondary)]">{guide.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8">
          {/* Main Content */}
          <div className="min-w-0">
            {/* Header */}
            <header className="mb-8 pb-8 border-b border-[var(--color-border-primary)]">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="px-2.5 py-0.5 rounded-[5px] text-[14px] font-semibold border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] text-[var(--color-text-link)]">
                  {guide.category}
                </span>
                <span className="flex items-center gap-1.5 text-[14px] font-medium text-[var(--color-text-secondary)] tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                  {estimateReadingTimeMinutes(guide.content)} min read
                </span>
                {guide.lastModified && (
                  <span className="text-[14px] text-[var(--color-text-muted)] tabular-nums">
                    Updated {formatUtcDate(guide.lastModified, 'short')}
                  </span>
                )}
              </div>
              <h1 className="m-0 text-[30px] sm:text-[38px] lg:text-[42px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)] mb-3.5">
                {guide.title}
              </h1>
              <p className="m-0 max-w-[72ch] text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
                {guide.description}
              </p>
            </header>

            {/* Content */}
            <div className="max-w-[72ch]">
              <MarkdownRenderer content={guide.content} />
            </div>

            {/* Navigation */}
            <nav className="mt-12 pt-8 border-t border-[var(--color-border-subtle)]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {prevGuide && (
                  <Link
                    href={`/${params.locale}/guides/${prevGuide.slug}`}
                    className="group rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 transition-colors hover:border-[var(--color-accent-primary)]"
                  >
                    <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] mb-1">
                      <ArrowLeft className="w-4 h-4" />
                      Previous
                    </div>
                    <div className="font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-accent-primary)] transition-colors">
                      {prevGuide.title}
                    </div>
                  </Link>
                )}
                {nextGuide && (
                  <Link
                    href={`/${params.locale}/guides/${nextGuide.slug}`}
                    className="group rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 transition-colors hover:border-[var(--color-accent-primary)] sm:text-right sm:ml-auto"
                  >
                    <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] mb-1 sm:justify-end">
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </div>
                    <div className="font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-accent-primary)] transition-colors">
                      {nextGuide.title}
                    </div>
                  </Link>
                )}
              </div>
            </nav>
          </div>

          {/* Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-6">
              {/* Table of Contents */}
              {toc.length > 0 && (
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5">
                  <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <BookOpen className="w-4 h-4" />
                    On this page
                  </h3>
                  <nav className="space-y-2">
                    {toc.slice(0, 15).map((item, i) => (
                      <a
                        key={i}
                        href={`#${item.id}`}
                        className={`block text-sm transition-colors hover:text-[var(--color-accent-primary)] ${
                          item.level === 1
                            ? 'text-[var(--color-text-primary)] font-medium'
                            : item.level === 2
                            ? 'text-[var(--color-text-secondary)] pl-3'
                            : 'text-[var(--color-text-muted)] pl-6'
                        }`}
                      >
                        {item.text}
                      </a>
                    ))}
                    {toc.length > 15 && (
                      <span className="block text-xs text-[var(--color-text-muted)] pl-3">
                        +{toc.length - 15} more sections
                      </span>
                    )}
                  </nav>
                </div>
              )}

              {/* Quick Links */}
              <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5">
                <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">
                  Quick Links
                </h3>
                <div className="space-y-2">
                  <a
                    href={`https://github.com/framerslab/agentos/blob/master/docs/${guide.docsRelativePath}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-accent-primary)] transition-colors"
                  >
                    <Github className="w-4 h-4" />
                    Edit on GitHub
                  </a>
                  <Link
                    href={`/${params.locale}/guides`}
                    className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-accent-primary)] transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    All Guides
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
