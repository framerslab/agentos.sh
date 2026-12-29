import { getAllJobs, getJobBySlug } from '@/lib/markdown';
import ReactMarkdown from 'react-markdown';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ChevronLeft, MapPin, Clock, Briefcase, Mail } from 'lucide-react';
import Link from 'next/link';
import { locales } from '@/i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';

interface Props {
  params: {
    locale: string;
    slug: string;
  };
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const jobs = getAllJobs();
  return locales.flatMap((locale) =>
    jobs.map((job) => ({
      locale,
      slug: job.slug,
    }))
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = getJobBySlug(params.slug);
  if (!job) return {};

  const path = `/careers/${params.slug}`;
  const url = canonical(params.locale, path);

  return {
    title: `${job.title} | Careers | AgentOS`,
    description: job.excerpt,
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: `${job.title} | Careers at Framers Lab`,
      description: job.excerpt,
      url,
      siteName: 'AgentOS',
      images: [{ url: '/og-image-v2.png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${job.title} | Careers | AgentOS`,
      description: job.excerpt,
      images: ['/og-image-v2.png'],
    },
  };
}

export default function JobPostPage({ params }: Props) {
  const job = getJobBySlug(params.slug);

  if (!job) {
    notFound();
  }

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
              { '@type': 'ListItem', position: 2, name: 'Careers', item: canonical(params.locale, '/careers') },
              { '@type': 'ListItem', position: 3, name: job.title, item: canonical(params.locale, `/careers/${params.slug}`) },
            ],
          }).replace(/</g, '\\u003c'),
        }}
      />
      <header className="border-b border-[var(--color-border-primary)] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <Link
            href={`/${params.locale}/careers`}
            className="mb-4 inline-flex min-h-[40px] items-center gap-1 text-[15px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Careers</span>
          </Link>

          <h1 className="m-0 max-w-[30ch] text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            {job.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-5 text-[15px] text-[var(--color-text-secondary)]">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{job.department}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{job.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{job.type}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1240px] px-5 py-12 sm:px-8 sm:py-14">
        <article className="max-w-[72ch]">
          <div className="prose dark:prose-invert prose-lg max-w-none text-[var(--color-text-secondary)] prose-headings:font-semibold prose-headings:text-[var(--color-text-primary)] prose-a:text-[var(--color-text-link)]">
            <ReactMarkdown>{job.content}</ReactMarkdown>
          </div>

          <div className="mt-10 border-t border-[var(--color-border-primary)] pt-8">
            <a
              href={`mailto:team@frame.dev?subject=Application: ${job.title}`}
              className="btn-primary min-h-[44px]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Apply for this position</span>
            </a>
          </div>
        </article>
      </div>
    </div>
  );
}
