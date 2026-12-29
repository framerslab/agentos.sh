import type { Metadata } from 'next';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';

const updated = 'October 11, 2026';

type MetadataProps = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: MetadataProps): Promise<Metadata> {
  const path = '/legal/terms';
  const url = canonical(locale, path);
  return {
    title: 'AgentOS Terms Guidance',
    description:
      'Summary of licensing and expectations for using the open-source AgentOS runtime.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'AgentOS Terms Guidance',
      description:
        'Summary of licensing and expectations for using the open-source AgentOS runtime.',
      url,
      siteName: 'AgentOS',
      type: 'website',
    },
  };
}

const Sections = [
  {
    title: 'License',
    body: (
      <div className="space-y-3 text-[var(--color-text-secondary)]">
        <p>
          <strong className="text-[var(--color-text-primary)]">AgentOS</strong> (<code>@framers/agentos</code>) is distributed under the <strong className="text-[var(--color-text-primary)]">Apache License 2.0</strong>.
          It lets you use, reproduce, modify and distribute the software in source or compiled form, and each
          contributor grants a patent license that ends for anyone who sues claiming the software infringes a patent.
          When you distribute it, include a copy of the license, mark the files you changed, and keep the copyright
          and attribution notices.
        </p>
        <p>
          The extension packs in the <code>agentos-extensions</code> registry, the six guardrail packs and the skills
          are under Apache 2.0 as well. <code>@framers/sql-storage-adapter</code>, which AgentOS installs for storage,
          is under the <strong className="text-[var(--color-text-primary)]">MIT License</strong>, and so are two older standalone packs on npm,{' '}
          <code>@framers/agentos-ext-http-api</code> and <code>@framers/agentos-ext-tip-ingestion</code>. The license
          field of each package on npm is the authority.
        </p>
        <p>
          Both licenses provide the software &quot;as is&quot;, without warranty of any kind.
        </p>
      </div>
    ),
  },
  {
    title: 'Self-hosted responsibility',
    body: (
      <p className="text-[var(--color-text-secondary)]">
        When you deploy AgentOS you operate the stack at your own risk. You are responsible for complying with
        applicable laws, safeguarding user data, and setting your own terms or privacy policies for downstream
        users. The maintainers do not provide service-level agreements for self-hosted deployments.
      </p>
    ),
  },
  {
    title: 'Marketplace module',
    body: (
      <p className="text-[var(--color-text-secondary)]">
        AgentOS exports an in-memory <code>Marketplace</code> class for publishing, installing and reviewing agents,
        personas and extensions. It stores prices as data and processes no payments, so a deployment that sells
        through it runs its own payments, payouts and dispute handling.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <div className="pt-[52px] min-[600px]:pt-14">
      <header className="border-b border-[var(--color-border-primary)] pt-8 pb-8 sm:pt-10 sm:pb-10">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <h1 className="m-0 max-w-[30ch] text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            AgentOS usage notes
          </h1>
          <p className="m-0 mt-3.5 max-w-[72ch] text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
            This page summarises the practical implications of the Apache 2.0 and MIT licenses and expectations for running the AgentOS stack yourself.
          </p>
          <p className="m-0 mt-3 text-[14px] text-[var(--color-text-muted)]">
            Last updated: {updated}
          </p>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1240px] px-5 py-12 sm:px-8 sm:py-14">
        <article className="max-w-[72ch] space-y-10">
          {Sections.map((section) => (
            <section key={section.title} className="space-y-3">
              <h2 className="m-0 text-[22px] sm:text-[24px] font-semibold text-[var(--color-text-primary)]">
                {section.title}
              </h2>
              <div className="text-[17px] leading-[1.65]">{section.body}</div>
            </section>
          ))}

          <footer className="border-t border-[var(--color-border-primary)] pt-6 text-[15px] text-[var(--color-text-secondary)]">
            <p className="m-0">
              Want to contribute back? Check the repository on{' '}
              <a
                href="https://github.com/framerslab/agentos"
                className="font-semibold text-[var(--color-text-link)] hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
              .
            </p>
          </footer>
        </article>
      </div>
    </div>
  );
}
