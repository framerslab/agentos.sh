import Link from 'next/link';
import { getAllJobs } from '@/lib/markdown';
import type { Metadata } from 'next';
import { MapPin, Clock, Briefcase, ArrowRight, Mail } from 'lucide-react';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const path = '/careers';
  const url = canonical(locale, path);
  const title = 'Careers at Framers Lab — AgentOS TypeScript AI Runtime';
  const description = 'Open roles at Framers Lab building AgentOS, an open-source TypeScript runtime for AI agents.';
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
      images: ['/og-image-v2.png'],
    },
  };
}

export default async function CareersPage({ params: { locale } }: Props) {
  const jobs = getAllJobs();

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] pt-[52px] min-[600px]:pt-14 text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'Careers', item: canonical(locale, '/careers') },
            ],
          }).replace(/</g, '\\u003c'),
        }}
      />
      {/* Hero */}
      <section className="border-b border-[var(--color-border-primary)] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <h1 className="m-0 max-w-[30ch] text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            Careers at Framers Lab
          </h1>
          <p className="m-0 mt-3.5 max-w-[66ch] text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
            We build AgentOS in TypeScript. If you work on runtimes, databases, or open-source developer tools, write to us.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a href="mailto:team@frame.dev" className="btn-primary min-h-[44px]">
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Email team@frame.dev</span>
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1240px] px-5 py-12 sm:px-8 sm:py-14">
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <div className="rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8">
              <p className="m-0 text-[17px] text-[var(--color-text-secondary)]">
                No open positions right now. You can send your resume to{' '}
                <a
                  href="mailto:team@frame.dev"
                  className="font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  team@frame.dev
                </a>
                .
              </p>
            </div>
          ) : (
            jobs.map((job) => (
              <Link
                key={job.slug}
                href={`/${locale}/careers/${job.slug}`}
                className="block group"
              >
                <div className="rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-7 transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="m-0 text-[20px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)] transition-colors">
                        {job.title}
                      </h2>
                      <div className="mt-2 flex flex-wrap items-center gap-4 text-[14.5px] text-[var(--color-text-secondary)]">
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="w-4 h-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                          <span>{job.department}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                          <span>{job.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                          <span>{job.type}</span>
                        </div>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] group-hover:underline underline-offset-4">
                      <span>View role</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="mt-10 rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6">
          <p className="m-0 text-[16px] text-[var(--color-text-secondary)]">
            Don&apos;t see a fit?{' '}
            <a
              href="mailto:team@frame.dev"
              className="font-semibold text-[var(--color-text-link)] hover:underline"
            >
              Email us your resume anyway
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
