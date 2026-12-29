import type { Metadata } from 'next';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';

const updated = 'December 10, 2026';

type MetadataProps = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: MetadataProps): Promise<Metadata> {
  const path = '/legal/cookies';
  const url = canonical(locale, path);
  return {
    title: 'AgentOS Cookie Policy',
    description:
      'How the agentos.sh website uses cookies, analytics, and local storage.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'AgentOS Cookie Policy',
      description:
        'How the agentos.sh website uses cookies, analytics, and local storage.',
      url,
      siteName: 'AgentOS',
      type: 'website',
    },
  };
}

const Sections = [
  {
    title: 'What this page covers',
    body: (
      <p className="text-[var(--color-text-secondary)]">
        This Cookie Policy explains how the <strong className="text-[var(--color-text-primary)]">agentos.sh</strong> marketing website uses cookies,
        local storage, and similar technologies. It does <em>not</em> apply to self-hosted deployments of
        the AgentOS runtime, which does not set any cookies or collect analytics on its own.
      </p>
    ),
  },
  {
    title: 'Cookies and local storage we use',
    body: (
      <div className="space-y-4 text-[var(--color-text-secondary)]">
        <p>The following table lists all cookies and local storage keys set by agentos.sh:</p>
        <div className="table-scroll-wrap rounded-[8px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
          <table className="w-full text-[15px]">
            <thead>
              <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                <th className="px-4 py-2.5 text-left font-semibold text-[var(--color-text-primary)]">Key</th>
                <th className="px-4 py-2.5 text-left font-semibold text-[var(--color-text-primary)]">Category</th>
                <th className="px-4 py-2.5 text-left font-semibold text-[var(--color-text-primary)]">Purpose</th>
                <th className="px-4 py-2.5 text-left font-semibold text-[var(--color-text-primary)]">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-primary)]">
              <tr>
                <td className="px-4 py-2.5 text-[var(--color-text-primary)]"><code>agentos-mode</code>, <code>agentos-theme</code>, <code>agentos-theme-version</code></td>
                <td className="px-4 py-2.5">Functional</td>
                <td className="px-4 py-2.5">
                  Stores your light/dark mode and theme palette preference so the site does not flash on reload.
                </td>
                <td className="px-4 py-2.5">Persistent (localStorage)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--color-text-primary)]"><code>agentos-banner-2026-04-29</code></td>
                <td className="px-4 py-2.5">Functional</td>
                <td className="px-4 py-2.5">
                  Remembers if you dismissed the top benchmark announcement banner.
                </td>
                <td className="px-4 py-2.5">Persistent (localStorage)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--color-text-primary)]"><code>analytics_consent_purposes</code></td>
                <td className="px-4 py-2.5">Strictly necessary</td>
                <td className="px-4 py-2.5">
                  Records which analytics purposes you turned on or off, and when.
                </td>
                <td className="px-4 py-2.5">Persistent (localStorage)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--color-text-primary)]"><code>plausible_ignore</code></td>
                <td className="px-4 py-2.5">Strictly necessary</td>
                <td className="px-4 py-2.5">
                  Set locally when you reject or turn off Cookieless page counts so self-hosted Plausible skips your visits.
                </td>
                <td className="px-4 py-2.5">Persistent (localStorage)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--color-text-primary)]"><code>_ga</code>, <code>_ga_*</code></td>
                <td className="px-4 py-2.5">Measurement</td>
                <td className="px-4 py-2.5">
                  Google Analytics 4 &mdash; tells visits and sessions apart. Set only after you turn
                  Measurement on.
                </td>
                <td className="px-4 py-2.5">Up to 2 years</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--color-text-primary)]"><code>ph_*</code>, <code>__ph_opt_in_out_*</code></td>
                <td className="px-4 py-2.5">Measurement</td>
                <td className="px-4 py-2.5">
                  PostHog (when configured) &mdash; anonymous product analytics cookies and browser storage
                  with path-only page views and no autocapture or recordings. Set only after you turn Measurement on.
                </td>
                <td className="px-4 py-2.5">Up to 1 year (cookies / localStorage / sessionStorage)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--color-text-primary)]"><code>_clck</code>, <code>_clsk</code>, <code>CLID</code>, <code>MUID</code></td>
                <td className="px-4 py-2.5">Session recordings</td>
                <td className="px-4 py-2.5">
                  Microsoft Clarity &mdash; session recordings and heatmaps, with all page text masked.
                  Set only after you turn Session recordings on.
                </td>
                <td className="px-4 py-2.5">Session to 1 year</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--color-text-primary)]"><code>ANONCHK</code>, <code>MR</code>, <code>SM</code></td>
                <td className="px-4 py-2.5">Session recordings</td>
                <td className="px-4 py-2.5">
                  Additional Microsoft Clarity cookies for deduplication, referral tracking, and
                  session management.
                </td>
                <td className="px-4 py-2.5">10 minutes to 7 days</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    ),
  },
  {
    title: 'Your choices',
    body: (
      <div className="space-y-3 text-[var(--color-text-secondary)]">
        <p>
          On your first visit a bar offers three keys of equal weight: <strong className="text-[var(--color-text-primary)]">Reject all</strong>,{' '}
          <strong className="text-[var(--color-text-primary)]">Choose</strong> and <strong className="text-[var(--color-text-primary)]">Accept all</strong>. Choose shows one switch per purpose and{' '}
          <strong className="text-[var(--color-text-primary)]">Save choices</strong>. Nothing from Google, PostHog, or Microsoft loads before you answer.
          Your answer is kept in the <code>analytics_consent_purposes</code> local storage key on this device.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[var(--color-text-primary)]">Strictly necessary</strong> &mdash; always on. Keeps your choice and your light or dark
            theme on this device.
          </li>
          <li>
            <strong className="text-[var(--color-text-primary)]">Cookieless page counts</strong> &mdash; on by default. Self-hosted Plausible counts page views
            without cookies or personal identifiers. Choosing <strong className="text-[var(--color-text-primary)]">Reject all</strong> or switching it off sets{' '}
            <code>plausible_ignore</code> and stops counting.
          </li>
          <li>
            <strong className="text-[var(--color-text-primary)]">Measurement</strong> &mdash; off until you turn it on. Loads Google Analytics 4 (and PostHog when
            configured), which measure visits, pages read, and where visitors came from.
          </li>
          <li>
            <strong className="text-[var(--color-text-primary)]">Session recordings</strong> &mdash; off until you turn it on. Loads Microsoft Clarity,
            which records clicks and scrolling with all page text masked.
          </li>
        </ul>
        <p>
          If your browser sends Global Privacy Control or Do Not Track, all purposes (including cookieless page counts)
          stay off and the bar does not show.
        </p>
      </div>
    ),
  },
  {
    title: 'Plausible Analytics (self-hosted)',
    body: (
      <div className="space-y-3 text-[var(--color-text-secondary)]">
        <p>
          We run our own self-hosted Plausible Community Edition instance (<code>analytics.manic.agency</code>)
          for aggregate, cookieless page counts. It sets no cookies, stores no personal identifiers, and does
          not track you across sites. Choosing <strong className="text-[var(--color-text-primary)]">Reject all</strong>, turning off{' '}
          <strong className="text-[var(--color-text-primary)]">Cookieless page counts</strong>, or sending Global Privacy Control / Do Not Track stops it.
        </p>
      </div>
    ),
  },
  {
    title: 'Google Analytics',
    body: (
      <div className="space-y-3 text-[var(--color-text-secondary)]">
        <p>
          Google Analytics 4 loads only after you turn Measurement on. Before that, the site sends nothing
          to Google. We keep Google signals and ad personalisation off, and set every advertising consent
          type to denied. Google processes this data for us as a processor.
        </p>
        <p>
          For more information, see the{' '}
          <a
            href="https://policies.google.com/privacy"
            className="font-semibold text-[var(--color-text-link)] hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google Privacy Policy
          </a>
          .
        </p>
      </div>
    ),
  },
  {
    title: 'PostHog',
    body: (
      <div className="space-y-3 text-[var(--color-text-secondary)]">
        <p>
          When configured, PostHog (US Cloud, <code>us.i.posthog.com</code>) loads only after you turn
          Measurement on. We configure it with <code>person_profiles: &apos;identified_only&apos;</code>,
          autocapture off, session recording and surveys off, and path-only page views (no query parameters).
          PostHog processes this data for us as a processor under the{' '}
          <a
            href="https://posthog.com/dpa"
            className="font-semibold text-[var(--color-text-link)] hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            PostHog Data Processing Agreement
          </a>{' '}
          and{' '}
          <a
            href="https://posthog.com/privacy"
            className="font-semibold text-[var(--color-text-link)] hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </a>
          .
        </p>
      </div>
    ),
  },
  {
    title: 'Microsoft Clarity',
    body: (
      <div className="space-y-3 text-[var(--color-text-secondary)]">
        <p>
          Microsoft Clarity loads only after you turn Session recordings on. It records clicks and scrolling
          so we can see where the layout gets in the way, and the page marks all of its text as masked before
          Clarity starts. Microsoft acts as an independent controller of this data under the Clarity terms.
        </p>
        <p>
          Session data is processed by Microsoft and is subject to the{' '}
          <a
            href="https://clarity.microsoft.com/terms"
            className="font-semibold text-[var(--color-text-link)] hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            Microsoft Clarity Terms of Service
          </a>
          .
        </p>
      </div>
    ),
  },
  {
    title: 'No advertising cookies',
    body: (
      <p className="text-[var(--color-text-secondary)]">
        agentos.sh does not serve advertisements, use retargeting pixels, or set any third-party
        advertising cookies. We do not share browsing data with ad networks.
      </p>
    ),
  },
  {
    title: 'Managing your preferences',
    body: (
      <div className="space-y-3 text-[var(--color-text-secondary)]">
        <p>You can manage your cookie preferences in several ways:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[var(--color-text-primary)]">Analytics choices</strong> &mdash; the <strong className="text-[var(--color-text-primary)]">Analytics choices</strong> link in the
            footer of every page reopens the switches. Turning a purpose off there removes its cookies from
            this site and stops it on the next page.
          </li>
          <li>
            <strong className="text-[var(--color-text-primary)]">Browser settings</strong> &mdash; most browsers let you block or delete cookies via
            their privacy settings. Refer to your browser&apos;s documentation for instructions.
          </li>
          <li>
            <strong className="text-[var(--color-text-primary)]">Google opt-out</strong> &mdash; install the{' '}
            <a
              href="https://tools.google.com/dlpage/gaoptout"
              className="font-semibold text-[var(--color-text-link)] hover:underline"
              target="_blank"
            rel="noopener noreferrer"
            >
              Google Analytics Opt-out Browser Add-on
            </a>
            .
          </li>
        </ul>
      </div>
    ),
  },
  {
    title: 'Updates to this policy',
    body: (
      <p className="text-[var(--color-text-secondary)]">
        We may update this Cookie Policy from time to time. When we do, we will revise the &quot;Last
        updated&quot; date at the top of this page. We encourage you to review this page periodically.
      </p>
    ),
  },
];

export default function CookiesPage() {
  return (
    <div className="pt-[52px] min-[600px]:pt-14">
      <header className="border-b border-[var(--color-border-primary)] pt-8 pb-8 sm:pt-10 sm:pb-10">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <h1 className="m-0 max-w-[30ch] text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            Cookie Policy
          </h1>
          <p className="m-0 mt-3.5 max-w-[72ch] text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
            How the agentos.sh website uses cookies, local storage, and analytics, and how you control them.
          </p>
          <p className="m-0 mt-3 text-[14px] text-[var(--color-text-muted)]">
            Last updated: {updated}
          </p>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1240px] px-5 py-12 sm:px-8 sm:py-14">
        <article className="space-y-10">
          {Sections.map((section) => (
            <section
              key={section.title}
              className={
                section.title === 'Cookies and local storage we use'
                  ? 'space-y-3'
                  : 'max-w-[72ch] space-y-3'
              }
            >
              <h2 className="m-0 text-[22px] sm:text-[24px] font-semibold text-[var(--color-text-primary)]">
                {section.title}
              </h2>
              <div className="text-[17px] leading-[1.65]">{section.body}</div>
            </section>
          ))}

          <footer className="max-w-[72ch] border-t border-[var(--color-border-primary)] pt-6 text-[15px] text-[var(--color-text-secondary)]">
            <p className="m-0">
              Questions about cookies or privacy? Contact us at{' '}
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
