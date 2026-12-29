import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, ExternalLink } from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { HomeBottomInstallRow } from '@/components/sections/HomeBottomInstallRow';

const CITATION_URLS: Record<string, string> = {
  '(Ebbinghaus, 1885)': 'https://psychclassics.yorku.ca/Ebbinghaus/index.htm',
  '(Baddeley, 2000)': 'https://doi.org/10.1016/S1364-6613(00)01538-2',
  '(Ashton & Lee, 2007)': 'https://doi.org/10.1177/1088868306294907',
  '(Blondel et al., 2008)': 'https://doi.org/10.1088/1742-5468/2008/10/P10008',
  '(Malkov & Yashunin, 2018)': 'https://doi.org/10.1109/TPAMI.2018.2889473',
  '(Nader et al., 2000)': 'https://doi.org/10.1038/35021052',
  '(Anderson et al., 1994)': 'https://doi.org/10.1037/0278-7393.20.5.1063',
  '(Berntsen, 2010)': 'https://doi.org/10.1177/0963721410370301',
};

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function linkCitations(text: string): ReactNode[] {
  const pattern = new RegExp(
    `(${Object.keys(CITATION_URLS).map(escapeRegExp).join('|')})`,
    'g',
  );
  const parts = text.split(pattern);

  return parts.map((part, i) => {
    const url = CITATION_URLS[part];
    if (url) {
      return (
        <a
          key={i}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="citation-link"
        >
          {part}
        </a>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

type Props = {
  params: {
    locale: string;
  };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'faq' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  const path = '/faq';
  const url = canonical(locale, path);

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
    },
    authors: [{ name: 'Framers Lab', url: 'https://frame.dev' }],
  };
}

function FAQJsonLd() {
  const faqs = [
    {
      q: 'What is AgentOS?',
      a: 'AgentOS is an open-source TypeScript runtime for AI agents that runs inside your Node app, with persistent SQLite or Postgres memory, a history check on disputed claims, seven team strategies, streaming voice and 15 model providers.',
    },
    {
      q: 'Is AgentOS free and open source?',
      a: 'Yes. The runtime, extensions, guardrail packs and skills are licensed under Apache-2.0.',
    },
    {
      q: 'What LLM providers are supported?',
      a: 'AgentOS supports 15 model providers: OpenAI, Anthropic, Google Gemini, Groq, Together AI, Mistral, xAI, OpenRouter, Requesty, LiteLLM, Ollama, MiniMax, DeepSeek, Claude Code CLI and Gemini CLI.',
    },
    {
      q: 'How does cognitive memory work?',
      a: 'AgentOS implements 8 memory mechanisms from cognitive science on top of Ebbinghaus forgetting curves, and HEXACO personality traits tune seven of them.',
    },
    {
      q: 'How do I install AgentOS?',
      a: 'Install from npm with npm install @framers/agentos on Node.js 22 or newer.',
    },
    {
      q: 'Does AgentOS work offline?',
      a: 'Yes. AgentOS runs offline when paired with Ollama and local SQLite storage.',
    },
    {
      q: 'What safeguards does AgentOS include for live apps?',
      a: 'AgentOS ships opt-in guardrail packs for PII and secret redaction, PremiseContradictionGuardrail for checking disputed claims against saved chat history, approval gates for tool calls, spend caps and provider circuit breakers.',
    },
    {
      q: 'Is there commercial support?',
      a: 'Yes. Write to team@frame.dev for architecture reviews, custom integrations and support.',
    },
  ];

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
    />
  );
}

function FAQSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        {title}
      </h2>
      <div className="divide-y divide-[var(--color-border-primary)] rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)]">
        {children}
      </div>
    </section>
  );
}

function FAQItem({ question, children }: { question: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-4 px-5 py-4 text-[17px] font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-text-link)]">
        <span>{question}</span>
        <span
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
          aria-hidden="true"
        >
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">−</span>
        </span>
      </summary>
      <div className="px-5 pb-5 text-[16px] leading-[1.65] text-[var(--color-text-secondary)] space-y-3">
        {children}
      </div>
    </details>
  );
}

function ReferenceItem({
  label,
  title,
  detail,
  url,
}: {
  label: string;
  title: string;
  detail: string;
  url: string;
}) {
  return (
    <li className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-5 space-y-1.5">
      <p className="text-[16px] font-semibold text-[var(--color-text-primary)]">{label}</p>
      <p className="text-[14.5px] italic text-[var(--color-text-secondary)]">{title}</p>
      <p className="text-[14px] text-[var(--color-text-muted)]">{detail}</p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 pt-1 text-[14px] font-semibold text-[var(--color-text-link)] hover:underline"
      >
        <span>View source</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </li>
  );
}

export default async function FAQPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'faq' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const contactHref = `${prefix}/contact/`;

  const PAPER_KEYS = [
    'ebbinghaus',
    'baddeley',
    'hexaco',
    'louvain',
    'hnsw',
    'reconsolidation',
    'rif',
    'involuntaryRecall',
  ] as const;

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] pt-[52px] min-[600px]:pt-14 text-[var(--color-text-primary)]">
      <FAQJsonLd />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(locale, '/') },
              { '@type': 'ListItem', position: 2, name: 'FAQ', item: canonical(locale, '/faq') },
            ],
          }),
        }}
      />

      {/* Hero (`COPY_AND_BLOG_AUDIT.md` Part 1 #9) */}
      <section className="border-b border-[var(--color-border-primary)] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <h1 className="m-0 max-w-[30ch] text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
            {t('title')}
          </h1>
          <p className="m-0 mt-3.5 max-w-[66ch] text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
            {t('subtitle')}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {locale === 'en' ? (
              <a
                href={contactHref}
                className="btn-primary min-h-[44px]"
              >
                <span>{t('primaryCta')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href={contactHref as Route}
                className="btn-primary min-h-[44px]"
              >
                <span>{t('primaryCta')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>

          <p className="m-0 mt-4 text-[15px] text-[var(--color-text-secondary)]">
            {t('trustLine')}
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 sm:px-8 sm:py-16 space-y-12">
        <div className="max-w-4xl space-y-12">
          {/* General */}
          <FAQSection title={t('sections.general')}>
            <FAQItem question={t('general.whatIsAgentOS.question')}>
              <p>{t('general.whatIsAgentOS.answer')}</p>
            </FAQItem>
            <FAQItem question={t('general.isOpenSource.question')}>
              <p>{t('general.isOpenSource.answer')}</p>
            </FAQItem>
            <FAQItem question={t('general.llmProviders.question')}>
              <p>{t('general.llmProviders.answer')}</p>
            </FAQItem>
            <FAQItem question={t('general.language.question')}>
              <p>{t('general.language.answer')}</p>
            </FAQItem>
            <FAQItem question={t('general.comparison.question')}>
              <p>{t('general.comparison.answer')}</p>
            </FAQItem>
            <FAQItem question={t('general.whatIsParacosm.question')}>
              <p>{t('general.whatIsParacosm.answer')}</p>
            </FAQItem>
            <FAQItem question={t('general.whatIsWildsAi.question')}>
              <p>{t('general.whatIsWildsAi.answer')}</p>
            </FAQItem>
          </FAQSection>

          {/* Technical */}
          <FAQSection title={t('sections.technical')}>
            <FAQItem question={t('technical.whatIsGMI.question')}>
              <p>{t('technical.whatIsGMI.answer')}</p>
            </FAQItem>
            <FAQItem question={t('technical.hexaco.question')}>
              <p>{linkCitations(t('technical.hexaco.answer'))}</p>
            </FAQItem>
            <FAQItem question={t('technical.cognitiveMemory.question')}>
              <p>{linkCitations(t('technical.cognitiveMemory.answer'))}</p>
            </FAQItem>
            <FAQItem question={t('technical.guardrails.question')}>
              <p>{t('technical.guardrails.answer')}</p>
            </FAQItem>
            <FAQItem question={t('technical.capabilityDiscovery.question')}>
              <p>{t('technical.capabilityDiscovery.answer')}</p>
            </FAQItem>
            <FAQItem question={t('technical.queryRouter.question')}>
              <p>{t('technical.queryRouter.answer')}</p>
            </FAQItem>
            <FAQItem question={t('technical.adaptiveIntelligence.question')}>
              <p>{t('technical.adaptiveIntelligence.answer')}</p>
            </FAQItem>
            <FAQItem question={t('technical.emergentBehaviors.question')}>
              <p>{t('technical.emergentBehaviors.answer')}</p>
            </FAQItem>
            <FAQItem question={t('technical.llmJudge.question')}>
              <p>{t('technical.llmJudge.answer')}</p>
            </FAQItem>
            <FAQItem question={t('technical.guardrailOverride.question')}>
              <p>{t('technical.guardrailOverride.answer')}</p>
            </FAQItem>
          </FAQSection>

          {/* Getting Started */}
          <FAQSection title={t('sections.gettingStarted')}>
            <FAQItem question={t('gettingStarted.install.question')}>
              <p>{t('gettingStarted.install.answer')}</p>
              <CodeSnippet code="npm install @framers/agentos" language="bash" className="mt-3" />
            </FAQItem>
            <FAQItem question={t('gettingStarted.firstAgent.question')}>
              <p>
                Import the{' '}
                <code className="rounded bg-[var(--color-background-tertiary)] px-1.5 py-0.5 font-mono text-[14px]">
                  agent
                </code>{' '}
                function and pass a provider, instructions and optional personality traits:
              </p>
              <CodeSnippet
                language="typescript"
                className="mt-3"
                code={`import { agent } from '@framers/agentos';

const myAgent = agent({
  provider: 'openai',
  instructions: 'You are a concise backend engineer.',
  personality: {
    openness: 0.8,
    conscientiousness: 0.9,
  },
});

const reply = await myAgent.generate('Hello!');
console.log(reply.text);`}
              />
            </FAQItem>
            <FAQItem question={t('gettingStarted.voice.question')}>
              <p>{t('gettingStarted.voice.answer')}</p>
            </FAQItem>
            <FAQItem question={t('gettingStarted.deploy.question')}>
              <p>{t('gettingStarted.deploy.answer')}</p>
            </FAQItem>
            <FAQItem question={t('gettingStarted.offline.question')}>
              <p>{t('gettingStarted.offline.answer')}</p>
            </FAQItem>
          </FAQSection>

          {/* Hosting & Licensing */}
          <FAQSection title={t('sections.enterprise')}>
            <FAQItem question={t('enterprise.productionReady.question')}>
              <p>{t('enterprise.productionReady.answer')}</p>
            </FAQItem>
            <FAQItem question={t('enterprise.compliance.question')}>
              <p>{t('enterprise.compliance.answer')}</p>
            </FAQItem>
            <FAQItem question={t('enterprise.support.question')}>
              <p>{t('enterprise.support.answer')}</p>
              <p className="mt-2">
                <a
                  href="mailto:team@frame.dev"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  <span>team@frame.dev</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </p>
            </FAQItem>
            <FAQItem question={t('enterprise.selfHosted.question')}>
              <p>{t('enterprise.selfHosted.answer')}</p>
            </FAQItem>
          </FAQSection>

          {/* Academic References */}
          <section className="space-y-4">
            <div>
              <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                {t('references.title')}
              </h2>
              <p className="mt-1 text-[15px] text-[var(--color-text-secondary)]">
                {t('references.subtitle')}
              </p>
            </div>
            <ul className="grid gap-4 md:grid-cols-2">
              {PAPER_KEYS.map((key) => (
                <ReferenceItem
                  key={key}
                  label={t(`references.papers.${key}.label`)}
                  title={t(`references.papers.${key}.title`)}
                  detail={t(`references.papers.${key}.detail`)}
                  url={t(`references.papers.${key}.url`)}
                />
              ))}
            </ul>
          </section>
        </div>

        <div className="border-t border-[var(--color-border-primary)] pt-10">
          <HomeBottomInstallRow />
        </div>
      </div>
    </div>
  );
}
