import Link from 'next/link';
import { getAllJobs } from '@/lib/markdown';
import { Metadata } from 'next';
import { MapPin, Clock, Briefcase, ArrowRight } from 'lucide-react';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const path = '/careers';
  const url = canonical(locale, path);
  return {
    title: 'Careers at AgentOS',
    description: 'Open roles building AgentOS, an open-source TypeScript runtime for AI agents.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'Careers at AgentOS',
      description: 'Open roles building AgentOS, an open-source TypeScript runtime for AI agents.',
      url,
      siteName: 'AgentOS',
      images: [{ url: '/og-image-v2.png' }],
      type: 'website',
    },
  };
}

export default async function CareersPage({ params: { locale } }: Props) {
  const jobs = getAllJobs();

  return (
    <div className="min-h-screen pt-24 sm:pt-28 pb-20 px-4 sm:px-6 lg:px-8 bg-[var(--color-background-primary)]">
      <div className="max-w-5xl mx-auto">
        <header className="text-center mb-14">
          <h1 className="text-3xl sm:text-4xl font-semibold mb-4 text-[var(--color-text-primary)]">
            Careers at Framers Lab
          </h1>
          <p className="text-lg text-[var(--color-text-secondary)] max-w-2xl mx-auto">
            We build AgentOS in TypeScript. If you work on runtimes, databases, or open-source developer tools, write to us.
          </p>
        </header>

        <div className="space-y-6">
          {jobs.length === 0 ? (
            <div className="text-center py-12 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
              <p className="text-[var(--color-text-secondary)]">No open positions right now.</p>
            </div>
          ) : (
            jobs.map((job) => (
              <Link
                key={job.slug}
                href={`/${locale}/careers/${job.slug}`}
                className="block group"
              >
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8 transition-colors duration-150 hover:border-[var(--color-accent-primary)]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold mb-2 group-hover:text-accent-primary transition-colors">
                        {job.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="w-4 h-4" />
                          {job.department}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4" />
                          {job.location}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" />
                          {job.type}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center text-sm font-semibold text-[var(--color-text-link)] transition-transform group-hover:translate-x-0.5">
                      View Role <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
        
        <div className="mt-16 text-center">
            <p className="text-muted mb-4">Don&apos;t see a fit?</p>
            <a href="mailto:team@frame.dev" className="text-accent-primary hover:underline">
                Email us your resume anyway
            </a>
        </div>
      </div>
    </div>
  );
}

