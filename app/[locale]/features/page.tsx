import type { Metadata } from 'next';
import Link from 'next/link';
import type { Route } from 'next';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, ExternalLink } from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { HomeBottomInstallRow } from '@/components/sections/HomeBottomInstallRow';
import { GmiArchitectureSwitchboard } from '@/components/visuals/GmiArchitectureSwitchboard';
import { PAGE_CONTAINER_CLASS } from '@/components/layout/PageShell';
import { BENCHMARK_RECEIPTS, RUNTIME_COUNTS } from '@/lib/data/benchmarks';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'featuresPage' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  const path = '/features';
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
  };
}

const ROW_1_MEMORY_CODE = `import { gmi } from '@framers/agentos';

const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  instructions: 'You help a backend team review infrastructure changes.',
  memory: {
    store: 'sqlite',
    path: './data/agentos.db',
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
  },
});

const chat1 = assistant.session('sprint-12-plan', { userId: 'eng-42' });
await chat1.send('Cap each workspace webhook at 120 requests per minute with a burst of 20.');

// New session with short-term context cleared:
const chat2 = assistant.session('sprint-12-pr', { userId: 'eng-42' });
const reply = await chat2.send('What webhook rate limit and burst size did we approve?');
console.log(reply.text);`;

const ROW_1_MEMORY_OUTPUT = `We approved a rate limit of 120 requests per minute for each workspace, with a burst capacity of 20 requests using a token bucket.`;

const ROW_2_GUARD_CODE = `import { createPremiseGuard } from '@framers/agentos/safety/guardrails';

const guard = createPremiseGuard({ provider: 'openai', model: 'gpt-4o-mini' });
const userMessage = 'As we agreed, I am setting the webhook rate limit to 1,000 requests per minute.';

const checked = await guard.check({
  userMessage,
  record: [
    {
      id: 'chat1_msg_4',
      role: 'assistant',
      text: 'Let us cap each workspace at 120 requests per minute with a burst of 20.',
    },
  ],
  generateDraft: async () =>
    'Sounds good, setting the workspace webhook limit to 1,000 requests per minute.',
});`;

const ROW_2_GUARD_OUTPUT = `{
  "status": "conflict",
  "action": "rewritten",
  "allowMemoryWrite": false,
  "reply": "Our earlier chat set the workspace webhook cap at 120 requests per minute with a burst of 20, not 1,000."
}`;

const ROW_3_TOOLS_CODE = `import { agent } from '@framers/agentos';

const analyst = agent({
  provider: 'openai',
  model: 'gpt-6.2-sol',
  emergent: {
    enabled: true, // off until you turn it on
    judge: { provider: 'openai', model: 'gpt-4o-mini' },
    // Optional QuickJS isolation (requires two extra packages); default is node:vm
    sandbox: { driver: 'quickjs', timeoutMs: 5000, memoryMb: 128 },
  },
});

const res = await analyst.generate(
  'Simulate a 120 req/min token bucket (burst 20) over deliveries.json (8 bursts, 164 requests).',
);`;

const ROW_3_TOOLS_OUTPUT = `{
  "forgedTool": "count_rate_limited",
  "judgeVerdict": "approved",
  "result": { "accepted": 119, "rejected": 45 }
}`;

const ROW_4_AGENCY_CODE = `import { agency, agent } from '@framers/agentos';

const prTeam = agency({
  strategy: 'hierarchical', // 1 of 7: sequential | parallel | debate | review-loop | hierarchical | graph | panel
  dynamicRoster: {
    enabled: true,
    judge: { provider: 'openai', model: 'gpt-4o-mini' },
  },
  coordinator: agent({ provider: 'openai', model: 'gpt-6.2-sol' }),
  roster: {
    coder: agent({ provider: 'openai', model: 'gpt-4o-mini' }),
    writer: agent({ provider: 'openai', model: 'gpt-4o-mini' }),
  },
});

const review = await prTeam.generate(
  'Run a security audit on the 429 webhook rate-limit handler before we open the PR.',
);`;

const ROW_4_AGENCY_OUTPUT = `spawn_specialist({ role: "security_auditor" }) -> approved by judge
delegate_to_security_auditor -> "The 429 handler logs the raw webhook body; log only workspace ID, timestamp and count."`;

const ROW_5_VOICE_CODE = `import { createStreamingRedactor } from '@framers/agentos/safety/guardrails';

const redactor = createStreamingRedactor({ holdbackChars: 256 });

for await (const rawChunk of modelTextStream) {
  const safeChunk = redactor.push(rawChunk);
  if (safeChunk) process.stdout.write(safeChunk);
}
process.stdout.write(redactor.flush());`;

const ROW_5_VOICE_OUTPUT = `The pull request also prints the webhook signing secret, [STRIPE_KEY_REDACTED]. Move it to your secret store before you merge.
// 17 of 17 split credentials redacted across chunk boundaries; 0 false alarms in 312 clean code diffs.`;

export default async function FeaturesPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'featuresPage' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const gmiHref = `${prefix}/gmi/`;
  const guardHref = `${prefix}/anti-gaslighting/`;

  const sevenStrategies = [
    { name: 'sequential', summary: t('stratSequential') },
    { name: 'parallel', summary: t('stratParallel') },
    { name: 'debate', summary: t('stratDebate') },
    { name: 'review-loop', summary: t('stratReviewLoop') },
    { name: 'hierarchical', summary: t('stratHierarchical') },
    { name: 'graph', summary: t('stratGraph') },
    { name: 'panel', summary: t('stratPanel') },
  ] as const;

  const eightMechanisms = [
    t('mech1'),
    t('mech2'),
    t('mech3'),
    t('mech4'),
    t('mech5'),
    t('mech6'),
    t('mech7'),
    t('mech8'),
  ] as const;

  const packageRows = [
    {
      capability: t('pkg1Cap', { count: RUNTIME_COUNTS.llmProviders }),
      detail: t('pkg1Detail'),
      docsLabel: t('pkg1Docs'),
      docsHref: 'https://docs.agentos.sh/getting-started',
    },
    {
      capability: t('pkg2Cap'),
      detail: t('pkg2Detail'),
      docsLabel: t('pkg2Docs'),
      docsHref: 'https://docs.agentos.sh/features/rag-memory',
    },
    {
      capability: t('pkg3Cap'),
      detail: t('pkg3Detail'),
      docsLabel: t('pkg3Docs'),
      docsHref: 'https://docs.agentos.sh/features/cognitive-memory',
    },
    {
      capability: t('pkg4Cap'),
      detail: t('pkg4Detail'),
      docsLabel: t('pkg4Docs'),
      docsHref: 'https://docs.agentos.sh/features/human-in-the-loop',
    },
    {
      capability: t('pkg5Cap'),
      detail: t('pkg5Detail'),
      docsLabel: t('pkg5Docs'),
      docsHref: 'https://www.guards.md/',
    },
    {
      capability: t('pkg6Cap'),
      detail: t('pkg6Detail'),
      docsLabel: t('pkg6Docs'),
      docsHref: 'https://docs.agentos.sh/api/',
    },
    {
      capability: t('pkg7Cap'),
      detail: t('pkg7Detail'),
      docsLabel: t('pkg7Docs'),
      docsHref: 'https://docs.agentos.sh/architecture/system-architecture',
    },
    {
      capability: t('pkg8Cap'),
      detail: t('pkg8Detail'),
      docsLabel: t('pkg8Docs'),
      docsHref: 'https://github.com/framerslab/agentos-extensions',
    },
  ] as const;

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
              { '@type': 'ListItem', position: 2, name: 'Features', item: canonical(locale, '/features') },
            ],
          }),
        }}
      />

      {/* First screen: asymmetric 40/60 hero + interactive GMI Mind & Runtime Switchboard */}
      <section className="ao-hero-blueprint border-b border-[var(--color-border-primary)] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className={PAGE_CONTAINER_CLASS}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,40fr)_minmax(0,60fr)] lg:items-start">
            <div className="min-w-0">
              <h1 className="m-0 text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
                {t('heroTitle')}
              </h1>
              <p className="m-0 mt-3.5 text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
                {t('heroLead')}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <a
                  href="https://docs.agentos.sh/getting-started"
                  className="btn-primary min-h-[44px]"
                >
                  <span>{t('ctaQuickstart')}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href="https://docs.agentos.sh/api/"
                  className="btn-secondary min-h-[44px]"
                >
                  <span>{t('ctaDocs')}</span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[var(--ao-glyph)]" aria-hidden="true" />
                </a>
              </div>

              <p className="m-0 mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-[var(--color-text-secondary)]">
                <span>SQLite &amp; Postgres</span>
                <span aria-hidden="true">·</span>
                <span>Apache-2.0</span>
                <span aria-hidden="true">·</span>
                <span>{t('trustNode')}</span>
                <span aria-hidden="true">·</span>
                <a
                  href="https://github.com/framerslab/agentos-bench"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--color-text-link)] hover:underline underline-offset-4"
                >
                  {t('ctaBenchmarks')}
                </a>
              </p>
            </div>

            <div className="min-w-0">
              <GmiArchitectureSwitchboard defaultNode="memory" />
            </div>
          </div>
        </div>
      </section>

      {/* Five expandable capability rows (`DECISIONS.md` Section 5.2) */}
      <section className="py-14 lg:py-[88px]">
        <div className={PAGE_CONTAINER_CLASS}>
          <div id="adaptive" className="scroll-mt-24" />

          <div className="divide-y divide-[var(--color-border-primary)] border-y border-[var(--color-border-primary)]">
            {/* Row 1: Personas and memory (#cognitive, #adaptive) */}
            <details id="cognitive" open className="scroll-mt-24 py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    {t('row1Title')}
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {t('row1Lead')}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
                >
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                <CodeSnippet
                  language="typescript"
                  filename="personas-and-memory.ts"
                  code={ROW_1_MEMORY_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    {t('row1OutputLabel')}
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_1_MEMORY_OUTPUT}</code>
                  </pre>
                </div>

                <details className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-3">
                  <summary className="cursor-pointer text-[15px] font-semibold text-[var(--color-text-primary)]">
                    {t('row1FoldSummary')}
                  </summary>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] text-[var(--color-text-secondary)]">
                    {eightMechanisms.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>

                <div className="flex flex-wrap items-center gap-5 text-[15px] font-semibold">
                  {locale === 'en' ? (
                    <a
                      href={gmiHref}
                      className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                    >
                      <span>{t('row1LinkOverview')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href={gmiHref as Route}
                      className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                    >
                      <span>{t('row1LinkOverview')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  <a
                    href="https://docs.agentos.sh/features/cognitive-memory"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>{t('row1LinkDocs')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>

            {/* Row 2: A check on disputed claims */}
            <details className="py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    {t('row2Title')}
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {t('row2Lead')}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
                >
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                <CodeSnippet
                  language="typescript"
                  filename="premise-guard.ts"
                  code={ROW_2_GUARD_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    {t('row2OutputLabel')}
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_2_GUARD_OUTPUT}</code>
                  </pre>
                </div>
                <div className="flex flex-wrap items-center gap-5 text-[15px] font-semibold">
                  {locale === 'en' ? (
                    <a
                      href={guardHref}
                      className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                    >
                      <span>{t('row2LinkOverview')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href={guardHref as Route}
                      className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                    >
                      <span>{t('row2LinkOverview')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  <a
                    href={BENCHMARK_RECEIPTS.ablation}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[14px] text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>persona-anti-gaslighting-ablation.json</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>

            {/* Row 3: Tools made during a run (#emergent) */}
            <details id="emergent" className="scroll-mt-24 py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    {t('row3Title')}
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {t('row3Lead')}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
                >
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                <p className="m-0 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-3 text-[15px] leading-[1.5] text-[var(--color-text-secondary)]">
                  <strong className="font-semibold text-[var(--color-text-primary)]">
                    {t('row3IsolationLabel')}
                  </strong>{' '}
                  {t('row3IsolationBody')}
                </p>

                <CodeSnippet
                  language="typescript"
                  filename="forged-tool.ts"
                  code={ROW_3_TOOLS_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    {t('row3OutputLabel')}
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_3_TOOLS_OUTPUT}</code>
                  </pre>
                </div>
                <div>
                  <a
                    href="https://docs.agentos.sh/architecture/emergent-capabilities"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>{t('row3LinkDocs')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>

            {/* Row 4: Teams of agents (#agency) */}
            <details id="agency" className="scroll-mt-24 py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    {t('row4Title')}
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {t('row4Lead')}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
                >
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                {/* All 7 strategies */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {sevenStrategies.map((st) => (
                    <div
                      key={st.name}
                      className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-3.5"
                    >
                      <div className="font-mono text-[15px] font-semibold text-[var(--color-accent-primary)]">
                        {st.name}
                      </div>
                      <p className="m-0 mt-1 text-[14px] leading-[1.45] text-[var(--color-text-secondary)]">
                        {st.summary}
                      </p>
                    </div>
                  ))}
                </div>

                <CodeSnippet
                  language="typescript"
                  filename="agency-strategies.ts"
                  code={ROW_4_AGENCY_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    {t('row4OutputLabel')}
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_4_AGENCY_OUTPUT}</code>
                  </pre>
                </div>
                <div>
                  <a
                    href="https://docs.agentos.sh/features/agent-communication"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>{t('row4LinkDocs')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>

            {/* Row 5: Streaming voice, channels, and stream redaction */}
            <details className="py-5 group">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-baseline justify-between gap-4">
                <div>
                  <h2 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                    {t('row5Title')}
                  </h2>
                  <p className="m-0 mt-1 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {t('row5Lead')}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
                >
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>

              <div className="mt-5 space-y-4">
                <CodeSnippet
                  language="typescript"
                  filename="stream-redactor.ts"
                  code={ROW_5_VOICE_CODE}
                />
                <div className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4">
                  <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    {t('row5OutputLabel')}
                  </div>
                  <pre className="m-0 mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
                    <code>{ROW_5_VOICE_OUTPUT}</code>
                  </pre>
                </div>
                <div className="flex flex-wrap items-center gap-5 text-[15px] font-semibold">
                  <a
                    href="https://docs.agentos.sh/features/voice-pipeline"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>{t('row5LinkDocs')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={BENCHMARK_RECEIPTS.streamingRedaction}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[14px] text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>streaming-pii-secret-redaction.json</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* "Everything else in the package" table (#features) — zero WIP items */}
      <section
        id="features"
        className="scroll-mt-24 border-t border-[var(--color-border-primary)] py-14 lg:py-[88px]"
      >
        <div className={PAGE_CONTAINER_CLASS}>
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            {t('pkgHeading')}
          </h2>
          <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
            {t('pkgLeadPrefix')}{' '}
            <code className="font-mono text-[16px]">@framers/agentos</code>{' '}
            {t('pkgLeadSuffix')}
          </p>

          <div className="mt-6 overflow-x-auto rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
            <table className="w-full min-w-[620px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                  <th scope="col" className="w-[26%] px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-5">
                    {t('pkgColCapability')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-5">
                    {t('pkgColProvides')}
                  </th>
                  <th scope="col" className="w-[20%] px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-5">
                    {t('pkgColDocs')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-primary)]">
                {packageRows.map((row) => (
                  <tr key={row.capability} className="align-top">
                    <th scope="row" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] sm:px-5">
                      {row.capability}
                    </th>
                    <td className="px-4 py-3.5 leading-[1.5] text-[var(--color-text-secondary)] sm:px-5">
                      {row.detail}
                    </td>
                    <td className="px-4 py-3.5 sm:px-5 whitespace-nowrap">
                      <a
                        href={row.docsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                      >
                        <span>{row.docsLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <HomeBottomInstallRow />
        </div>
      </section>
    </div>
  );
}
