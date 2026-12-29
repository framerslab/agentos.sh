import type { Metadata } from 'next';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';

const updated = 'December 10, 2026';

type MetadataProps = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: MetadataProps): Promise<Metadata> {
  const path = '/legal/privacy';
  const url = canonical(locale, path);
  return {
    title: 'AgentOS Privacy Guidance',
    description:
      'How the open-source AgentOS runtime approaches privacy and where self-hosted operators should focus.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'AgentOS Privacy Guidance',
      description:
        'How the open-source AgentOS runtime approaches privacy and where self-hosted operators should focus.',
      url,
      siteName: 'AgentOS',
      type: 'website',
    },
  };
}

const getSections = (locale: string) => [
  {
    title: 'Open-source, self-hosted runtime',
    body: (
      <p className="text-[var(--color-text-secondary)]">
        AgentOS is released under the Apache License 2.0, as are the extension packs in its registry, its guardrail
        packs and its skills; its storage dependency, @framers/sql-storage-adapter, is MIT. It ships as a TypeScript
        package you run on your own infrastructure. The runtime does not phone home, collect analytics, or send
        end-user data to Frame.dev. It sends prompts and documents only to the services you configure, such as LLM,
        embedding, speech and search providers, and keeps data in memory or in the storage you connect. Packs that
        run a local model, such as the PII pack&apos;s NER tier, download the model files from Hugging Face the first
        time they run.
      </p>
    ),
  },
  {
    title: 'You control data collection',
    body: (
      <p className="text-[var(--color-text-secondary)]">
        Because the runtime is self-hosted, privacy obligations sit with the operator. When you build a product
        on top of AgentOS you must define how conversation history, workflow telemetry, or marketplace records
        are stored, how long they are retained, and which third parties (if any) have access.
      </p>
    ),
  },
  {
    title: 'Analytics on this website',
    body: (
      <div className="space-y-3 text-[var(--color-text-secondary)]">
        <p>
          The agentos.sh website runs cookieless page counts by default and keeps cookie-based measurement and
          session recordings off until you turn them on in the bar or under <strong className="text-[var(--color-text-primary)]">Analytics choices</strong> in
          the footer of every page:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[var(--color-text-primary)]">Cookieless page counts</strong> &mdash; self-hosted Plausible Analytics counts page views without
            cookies, personal identifiers, or cross-site tracking. Runs by default; choosing <strong className="text-[var(--color-text-primary)]">Reject all</strong>{' '}
            or turning its switch off writes <code>plausible_ignore</code> locally and stops counting.
          </li>
          <li>
            <strong className="text-[var(--color-text-primary)]">Measurement</strong> &mdash; off until you turn it on. Loads Google Analytics 4 (and PostHog when
            enabled) to measure visits, pages read, and traffic sources. Google and PostHog process this data for us
            as processors; Google signals and ad personalisation stay off, and PostHog runs with{' '}
            <code>person_profiles: &apos;identified_only&apos;</code> and path-only page views.
          </li>
          <li>
            <strong className="text-[var(--color-text-primary)]">Session recordings</strong> &mdash; off until you turn it on. Loads Microsoft Clarity to record
            clicks and scrolling with all page text masked. Microsoft acts as an independent controller of this data
            under the Clarity terms.
          </li>
        </ul>
        <p>
          If your browser sends Global Privacy Control or Do Not Track, all analytics purposes (including cookieless
          page counts) stay off. The{' '}
          <a
            href={`/${locale}/legal/cookies/`}
            className="font-semibold text-[var(--color-text-link)] hover:underline"
          >
            cookie policy
          </a>{' '}
          lists every cookie and local storage key and how long it lasts.
        </p>
      </div>
    ),
  },
  {
    title: 'Recommended practices',
    body: (
      <ul className="list-disc space-y-2 pl-5 text-[var(--color-text-secondary)]">
        <li>Document what you log (e.g., agency launches, persona submissions) and why.</li>
        <li>Implement opt-in analytics and give end users a way to delete or export their data.</li>
        <li>Review marketplace submissions before publishing to avoid unlicensed content or personal data.</li>
        <li>The <code>Marketplace</code> class in AgentOS keeps listings, reviews and installs in memory. If you persist them, give them the same retention and deletion rules as your other user data.</li>
      </ul>
    ),
  },
];

export default function PrivacyPage({ params: { locale } }: MetadataProps) {
  const Sections = getSections(locale);
  return (
    <div className="pt-[52px] min-[600px]:pt-14">
      <header className="border-b border-[var(--color-border-primary)] pt-8 pb-8 sm:pt-10 sm:pb-10">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <h1 className="m-0 max-w-[30ch] text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            Privacy notes for AgentOS
          </h1>
          <p className="m-0 mt-3.5 max-w-[72ch] text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
            AgentOS itself does not collect personal data. When you deploy the runtime, you become the controller responsible for meeting local privacy regulations.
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
              Need additional compliance language for your deployment? Fork this site, update the copy for your
              jurisdiction, or reach out at{' '}
              <a
                href="mailto:team@frame.dev"
                className="font-semibold text-[var(--color-text-link)] hover:underline"
              >
                team@frame.dev
              </a>
              .
            </p>
          </footer>
        </article>
      </div>
    </div>
  );
}
