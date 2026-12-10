import { Mail, MessageCircle, Github } from 'lucide-react';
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
    title: 'Contact — AgentOS',
    description:
      'Get in touch with the AgentOS team. We respond to all questions within 1–2 business days. The Wilds AI Discord is the fastest path for support and developer onboarding.',
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title: 'Contact — AgentOS',
      description: 'Get in touch with the AgentOS team.',
      url,
      siteName: 'AgentOS',
      images: [{ url: '/og-image-v2.png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: 'Contact — AgentOS',
      description: 'Get in touch with the AgentOS team.',
    },
  };
}

const contactCards = [
  {
    icon: MessageCircle,
    title: 'Discord — fastest support',
    body: 'The Wilds AI Discord is the official community for AgentOS, Paracosm, and Frame projects. Developer onboarding, troubleshooting, feature discussion, and direct access to the core team.',
    href: 'https://wilds.ai/discord',
    cta: 'Join Wilds AI Discord',
    external: true,
  },
  {
    icon: Mail,
    title: 'Email — team@frame.dev',
    body: 'For partnerships, security disclosures, press inquiries, or anything that needs a private channel. Replies in 1–2 business days.',
    href: 'mailto:team@frame.dev',
    cta: 'Email team@frame.dev',
    external: true,
  },
  {
    icon: Github,
    title: 'GitHub Issues — bug reports',
    body: 'For framework bugs, feature requests, or code-level questions. The repo is the canonical place to track engineering work.',
    href: 'https://github.com/framerslab/agentos/issues',
    cta: 'Open an issue',
    external: true,
  },
];

export default function ContactPage({ params: { locale } }: Props) {
  return (
    <div className="relative overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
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

      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-cyan-500/10" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl space-y-14 px-4 pb-24 pt-24 sm:px-6 sm:pt-28 lg:px-8">
        {/* Hero */}
        <header className="space-y-4 text-center">
          <h1 className="gradient-text text-4xl font-extrabold leading-tight sm:text-5xl">
            Contact AgentOS
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-[var(--color-text-secondary)]">
            We respond to every message. For real-time help, join the Wilds AI Discord — it&apos;s
            the official AgentOS and Paracosm support and developer-onboarding channel.
          </p>
        </header>

        {/* Channel cards */}
        <section className="grid gap-6 md:grid-cols-3" aria-label="Contact channels">
          {contactCards.map((card) => {
            const isProtocolLink = card.href.startsWith('mailto:') || card.href.startsWith('tel:');
            const shouldOpenInNewTab = card.external && !isProtocolLink;
            return (
              <a
                key={card.title}
                href={card.href}
                target={shouldOpenInNewTab ? '_blank' : undefined}
                rel={shouldOpenInNewTab ? 'noopener noreferrer' : undefined}
                className="group flex flex-col gap-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-accent-primary)] hover:shadow-lg"
              >
                <card.icon
                  className="h-7 w-7 text-[var(--color-accent-primary)]"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    {card.body}
                  </p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-[var(--color-text-link)] transition-transform group-hover:translate-x-0.5">
                  {card.cta}
                  <span aria-hidden="true">→</span>
                </span>
              </a>
            );
          })}
        </section>

        {/* Form */}
        <section
          className="rounded-3xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 shadow-xl shadow-black/5 sm:p-10"
          aria-label="Contact form"
        >
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
              Send us a message
            </h2>
            <p className="mt-2 text-base text-[var(--color-text-secondary)]">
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
