import { Mail, MessageCircle, Github, ExternalLink } from 'lucide-react';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { ContactForm } from '@/components/sections/contact-form';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props) {
  const path = '/contact';
  const url = canonical(locale, path);
  return {
    title: 'Contact | AgentOS',
    description:
      'Get in touch with the AgentOS team. We respond to all questions within 1-2 business days. The Wilds AI Discord is the fastest path for support and developer onboarding.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'Contact | AgentOS',
      description: 'Get in touch with the AgentOS team.',
      url,
      siteName: 'AgentOS',
      images: [{ url: '/og-image-v2.png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: 'Contact | AgentOS',
      description: 'Get in touch with the AgentOS team.',
    },
  };
}

const contactCards = [
  {
    icon: MessageCircle,
    title: 'Discord: fastest support',
    body: 'The Wilds AI Discord is the official community for AgentOS, Paracosm, and Frame projects. Developer onboarding, troubleshooting, feature discussion, and direct access to the core team.',
    href: 'https://wilds.ai/discord',
    cta: 'Join Wilds AI Discord',
    external: true,
  },
  {
    icon: Mail,
    title: 'Email: team@frame.dev',
    body: 'For partnerships, security disclosures, press inquiries, or anything that needs a private channel. Replies in 1-2 business days.',
    href: 'mailto:team@frame.dev',
    cta: 'Email team@frame.dev',
    external: true,
  },
  {
    icon: Github,
    title: 'GitHub Issues: bug reports',
    body: 'For framework bugs, feature requests, or code-level questions. The repository is the canonical place to track engineering work.',
    href: 'https://github.com/framerslab/agentos/issues',
    cta: 'Open an issue',
    external: true,
  },
];

export default function ContactPage({ params: { locale } }: Props) {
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
              { '@type': 'ListItem', position: 2, name: 'Contact', item: canonical(locale, '/contact') },
            ],
          }),
        }}
      />

      {/* Hero */}
      <section className="border-b border-[var(--color-border-primary)] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <h1 className="m-0 max-w-[30ch] text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            Contact AgentOS
          </h1>
          <p className="m-0 mt-3.5 max-w-[66ch] text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
            We respond to every message. For real-time help, join the Wilds AI Discord, the official AgentOS and Paracosm support channel.
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1240px] space-y-12 px-5 py-12 sm:px-8 sm:py-14">
        {/* Channel cards */}
        <section className="grid gap-5 md:grid-cols-3" aria-label="Contact channels">
          {contactCards.map((card) => {
            const isProtocolLink = card.href.startsWith('mailto:') || card.href.startsWith('tel:');
            const shouldOpenInNewTab = card.external && !isProtocolLink;
            return (
              <a
                key={card.title}
                href={card.href}
                target={shouldOpenInNewTab ? '_blank' : undefined}
                rel={shouldOpenInNewTab ? 'noopener noreferrer' : undefined}
                className="group flex flex-col justify-between gap-4 rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
              >
                <div>
                  <card.icon
                    className="h-6 w-6 text-[var(--color-text-link)]"
                    aria-hidden="true"
                  />
                  <h2 className="m-0 mt-3.5 text-[18px] font-semibold text-[var(--color-text-primary)]">
                    {card.title}
                  </h2>
                  <p className="m-0 mt-2 text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
                    {card.body}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] group-hover:underline underline-offset-4">
                  <span>{card.cta}</span>
                  {shouldOpenInNewTab ? (
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <span aria-hidden="true">→</span>
                  )}
                </span>
              </a>
            );
          })}
        </section>

        {/* Form */}
        <section
          className="rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8"
          aria-label="Contact form"
        >
          <div className="mb-6 max-w-2xl">
            <h2 className="m-0 text-[24px] font-semibold text-[var(--color-text-primary)]">
              Send us a message
            </h2>
            <p className="m-0 mt-2 text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
              For partnerships, press, security, or anything that needs a written record. Goes to{' '}
              <a
                href="mailto:team@frame.dev"
                className="font-semibold text-[var(--color-text-link)] hover:underline"
              >
                team@frame.dev
              </a>
              .
            </p>
          </div>
          <ContactForm />
        </section>
      </div>
    </div>
  );
}
