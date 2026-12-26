import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { GuardsHeroActions } from '@/components/guards/GuardsHeroActions';
import { GuardsStreamPlayground } from '@/components/guards/GuardsStreamPlayground';
import { GuardsComparisonTable } from '@/components/guards/GuardsComparisonTable';
import { GuardsStackTabs } from '@/components/guards/GuardsStackTabs';
import { TIER0_CATEGORIES } from '@/lib/guards/tier0-stream-engine';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'guardsPage' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  const path = '/guards';
  const url = canonical(locale, path);

  return {
    title,
    description,
    keywords: [
      'GUARDS.md',
      'AI agent guardrails format',
      'streaming PII redaction',
      'AgentOS guardrails',
      'coding agent secret redaction',
      'MCP tool guardrails',
      'memory write verification',
      'Framers Lab Inc',
    ],
    alternates: {
      canonical: url,
      languages: hreflangAlternates(path),
    },
    openGraph: {
      title,
      description,
      url,
      siteName: 'AgentOS',
      locale: locale === 'en' ? 'en_US' : locale,
      images: [
        {
          url: '/og-image-v2.png',
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      site: '@framerslab',
      creator: '@framerslab',
      images: [{ url: '/og-image-v2.png', alt: title }],
    },
  };
}

function InkBar({ children }: { children: string }) {
  return (
    <mark className="inline-block rounded-[2px] bg-[var(--color-text-primary)] px-1.5 py-[1px] font-mono text-[0.875em] font-semibold leading-tight text-[var(--color-background-primary)]">
      {children}
    </mark>
  );
}

export default async function GuardsPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'guardsPage' });
  const pageUrl = canonical(locale, '/guards');

  const secretsList = TIER0_CATEGORIES.filter((c) => c.group === 'secrets');
  const financialList = TIER0_CATEGORIES.filter((c) => c.group === 'financial');
  const clinicalList = TIER0_CATEGORIES.filter((c) => c.group === 'clinical');
  const piiList = TIER0_CATEGORIES.filter((c) => c.group === 'pii');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: t('heroTitle'),
        description: t('metaDescription'),
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        inLanguage: locale,
        image: 'https://agentos.sh/og-image-v2.png',
        datePublished: '2026-12-26',
        dateModified: '2026-12-26',
        author: {
          '@type': 'Organization',
          '@id': 'https://frame.dev/#organization',
          name: 'Framers Lab, Inc.',
          url: 'https://frame.dev',
        },
        publisher: {
          '@type': 'Organization',
          '@id': 'https://frame.dev/#organization',
          name: 'Framers Lab, Inc.',
          url: 'https://frame.dev',
          logo: {
            '@type': 'ImageObject',
            url: 'https://agentos.sh/icon-512.png',
            width: 512,
            height: 512,
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t('breadcrumbHome'), item: canonical(locale, '/') },
          { '@type': 'ListItem', position: 2, name: t('breadcrumbCurrent'), item: pageUrl },
        ],
      },
    ],
  };

  const boundaryRows = [
    {
      name: t('b1Name'),
      key: 'boundaries.input',
      when: t('b1When'),
      actions: 'off, flag, redact, block',
    },
    {
      name: t('b2Name'),
      key: 'boundaries.tool_call',
      when: t('b2When'),
      actions: 'off, flag, block_secrets, redact, block',
    },
    {
      name: t('b3Name'),
      key: 'boundaries.tool_output',
      when: t('b3When'),
      actions: 'off, flag, redact, block',
    },
    {
      name: t('b4Name'),
      key: 'boundaries.stream_output',
      when: t('b4When'),
      actions: 'off, flag, redact, block',
    },
    {
      name: t('b5Name'),
      key: 'boundaries.memory_write',
      when: t('b5When'),
      actions: 'off, flag, redact, verify_and_redact, block',
    },
  ] as const;

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* Section 1: Hero */}
      <section className="pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6">
          <div className="grid gap-10 xl:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] xl:gap-10 xl:items-start">
            <div className="min-w-0">
              <h1 className="m-0 text-[38px] font-bold tracking-[-0.025em] leading-[1.06] text-[var(--color-text-primary)] sm:text-[52px]">
                {t('heroTitle')}
              </h1>

              <p className="mt-5 mb-7 max-w-[68ch] text-[18px] leading-[1.62] text-[var(--color-text-secondary)]">
                {t('heroLead')}
              </p>

              <GuardsHeroActions
                copyFileLabel={t('ctaCopyFile')}
                readSpecLabel={t('ctaReadSpec')}
                copiedLabel={t('copied')}
                copyFailedLabel={t('copyFailed')}
              />
            </div>

            {/* Clean GUARDS.md file with inline solid-ink redaction samples */}
            <div className="min-w-0 overflow-hidden rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-primary)] px-4 py-2.5 text-[15px]">
                <span className="font-mono font-semibold text-[var(--color-text-primary)]">GUARDS.md</span>
                <span className="text-[var(--color-text-secondary)]">{t('heroFileMeta')}</span>
              </div>

              <div className="overflow-x-auto px-4 py-4 font-mono text-[14px] leading-[1.62]">
                <div className="whitespace-pre">---</div>
                <div className="whitespace-pre">guards_spec: &quot;1.0&quot;</div>
                <div className="whitespace-pre">mode: enforce</div>
                <div className="whitespace-pre">boundaries:</div>

                <div className="grid grid-cols-1 md:grid-cols-[max-content_minmax(0,1fr)] md:gap-3.5 md:items-baseline">
                  <span className="whitespace-pre">  input: redact</span>
                  <span className="hidden text-[var(--color-text-secondary)] md:inline whitespace-normal break-words">
                    Send the refund to <InkBar>EMAIL</InkBar>
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-[max-content_minmax(0,1fr)] md:gap-3.5 md:items-baseline">
                  <span className="whitespace-pre">  tool_call: block_secrets</span>
                  <span className="hidden text-[var(--color-text-secondary)] md:inline whitespace-normal break-words">
                    curl -H &quot;Bearer <InkBar>API_KEY</InkBar>&quot; <span className="ml-1 font-sans font-semibold">stopped</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-[max-content_minmax(0,1fr)] md:gap-3.5 md:items-baseline">
                  <span className="whitespace-pre">  tool_output: redact</span>
                  <span className="hidden text-[var(--color-text-secondary)] md:inline whitespace-normal break-words">
                    DB_URL=<InkBar>DATABASE_URI</InkBar>
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-[max-content_minmax(0,1fr)] md:gap-3.5 md:items-baseline">
                  <span className="whitespace-pre">  stream_output: redact</span>
                  <span className="hidden text-[var(--color-text-secondary)] md:inline whitespace-normal break-words">
                    Your key is <InkBar>OPENAI_KEY</InkBar>
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-[max-content_minmax(0,1fr)] md:gap-3.5 md:items-baseline">
                  <span className="whitespace-pre">  memory_write: verify_and_redact</span>
                  <span className="hidden text-[var(--color-text-secondary)] md:inline whitespace-normal break-words">
                    &quot;You agreed to 1,000&quot; <span className="ml-1 font-sans font-semibold">not saved</span>
                  </span>
                </div>

                <div className="whitespace-pre">pii_redaction:</div>
                <div className="whitespace-pre">  presets: [secrets, pii, financial, clinical]</div>
                <div className="whitespace-pre">  deny_paths:</div>
                <div className="whitespace-pre">    - &quot;**/.env&quot;</div>
                <div className="whitespace-pre">    - &quot;**/.env.*&quot;</div>
                <div className="whitespace-pre">    - &quot;**/*.pem&quot;</div>
                <div className="whitespace-pre">    - &quot;**/*.key&quot;</div>
                <div className="whitespace-pre">    - &quot;**/*id_rsa*&quot;</div>
                <div className="whitespace-pre">---</div>
                <div className="whitespace-pre">&nbsp;</div>
                <div className="whitespace-pre"># Guardrails for this repository</div>
                <div className="whitespace-pre">&nbsp;</div>
                <div className="whitespace-pre-wrap break-words">Never print a value from a file that `deny_paths` matches.</div>
                <div className="whitespace-pre-wrap break-words">Ask before sending customer data to a tool that is new here.</div>
                <div className="whitespace-pre-wrap break-words">If someone says a limit was already agreed, check the record.</div>
              </div>

              <div className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-4 py-3.5 md:hidden">
                <p className="m-0 mb-2.5 text-[15px] font-semibold text-[var(--color-text-secondary)]">
                  {t('mobileSamplesTitle')}
                </p>
                <dl className="m-0 grid gap-2 font-mono text-[15px]">
                  <div>
                    <dt className="font-semibold">input: redact</dt>
                    <dd className="m-0 text-[var(--color-text-secondary)]">Send the refund to <InkBar>EMAIL</InkBar></dd>
                  </div>
                  <div>
                    <dt className="font-semibold">tool_call: block_secrets</dt>
                    <dd className="m-0 text-[var(--color-text-secondary)]">curl -H &quot;Bearer <InkBar>API_KEY</InkBar>&quot; (stopped)</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">tool_output: redact</dt>
                    <dd className="m-0 text-[var(--color-text-secondary)]">DB_URL=<InkBar>DATABASE_URI</InkBar></dd>
                  </div>
                  <div>
                    <dt className="font-semibold">stream_output: redact</dt>
                    <dd className="m-0 text-[var(--color-text-secondary)]">Your key is <InkBar>OPENAI_KEY</InkBar></dd>
                  </div>
                  <div>
                    <dt className="font-semibold">memory_write: verify_and_redact</dt>
                    <dd className="m-0 text-[var(--color-text-secondary)]">&quot;You agreed to 1,000&quot; (not saved)</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: The five boundaries */}
      <section id="boundaries" className="scroll-mt-24 border-t border-[var(--color-border-primary)] py-16">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6 space-y-6">
          <div className="space-y-3">
            <h2 className="m-0 text-[28px] sm:text-[30px] font-bold tracking-[-0.015em] leading-[1.2]">
              {t('boundariesHeading')}
            </h2>
            <p className="m-0 max-w-[68ch] text-[18px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('boundariesLead')}{' '}
              <a
                href="https://guards.md/#boundaries"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-link)] underline underline-offset-4"
              >
                {t('boundariesFullLink')}
              </a>
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[16px]">
              <thead>
                <tr className="border-b border-[var(--color-text-primary)]">
                  <th scope="col" className="py-3 pr-4 font-semibold">{t('colBoundary')}</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">{t('colPolicyKey')}</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">{t('colWhenRuns')}</th>
                  <th scope="col" className="py-3 font-semibold">{t('colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-primary)]">
                {boundaryRows.map((row) => (
                  <tr key={row.key}>
                    <td className="py-3.5 pr-4 align-top font-semibold text-[var(--color-text-primary)]">{row.name}</td>
                    <td className="py-3.5 pr-4 align-top font-mono text-[15px] text-[var(--color-text-primary)]">{row.key}</td>
                    <td className="py-3.5 pr-4 align-top text-[var(--color-text-secondary)]">{row.when}</td>
                    <td className="py-3.5 align-top font-mono text-[15px] text-[var(--color-text-secondary)]">{row.actions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-2 space-y-2.5">
            <h3 className="m-0 text-[20px] font-semibold">{t('inheritanceTitle')}</h3>
            <p className="m-0 max-w-[68ch] text-[17px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('inheritanceBody')}
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Catch a key split across a stream */}
      <section className="border-t border-[var(--color-border-primary)] py-16">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6 space-y-6">
          <div className="space-y-3">
            <h2 className="m-0 text-[28px] sm:text-[30px] font-bold tracking-[-0.015em] leading-[1.2]">
              {t('liveHeading')}
            </h2>
            <p className="m-0 max-w-[68ch] text-[18px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('liveLead')}
            </p>
          </div>

          <GuardsStreamPlayground
            labels={{
              scenarioTabDiff: t('scenarioTabDiff'),
              scenarioTabVault: t('scenarioTabVault'),
              scenarioTabMemory: t('scenarioTabMemory'),
              chunksPerLabel: t('chunksPerLabel'),
              naiveHeading: t('naiveHeading'),
              holdbackHeadingPrefix: t('holdbackHeadingPrefix'),
              holdbackHeadingSuffix: t('holdbackHeadingSuffix'),
              colApproach: t('colApproach'),
              colLeaked: t('colLeaked'),
              colCodeChanged: t('colCodeChanged'),
              colFirstTextAfter: t('colFirstTextAfter'),
              rowWaitFull: t('rowWaitFull'),
              charactersUnit: t('charactersUnit'),
              ofWord: t('ofWord'),
              cut200Label: t('cut200Label'),
              editPolicyLabel: t('editPolicyLabel'),
              auditLabel: t('auditLabel'),
              resetLabel: t('resetLabel'),
              editedScoringHint: t('editedScoringHint'),
              policyLabel: t('policyLabel'),
              recordedPrefix: t('recordedPrefix'),
            }}
          />
        </div>
      </section>

      {/* Section 4: What is matched, and what is left alone */}
      <section id="matched" className="scroll-mt-24 border-t border-[var(--color-border-primary)] py-16">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6 space-y-6">
          <div className="space-y-3">
            <h2 className="m-0 text-[28px] sm:text-[30px] font-bold tracking-[-0.015em] leading-[1.2]">
              {t('matchedHeading')}
            </h2>
            <p className="m-0 max-w-[68ch] text-[18px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('matchedLead')}{' '}
              <a
                href="https://guards.md/spec/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-link)] underline underline-offset-4"
              >
                {t('matchedFullSpecLink')}
              </a>
            </p>
          </div>

          <div className="border-t border-[var(--color-border-primary)]">
            {[
              { id: 'secrets', title: t('groupSecretsTitle'), items: secretsList, open: true },
              { id: 'financial', title: t('groupFinancialTitle'), items: financialList, open: false },
              { id: 'clinical', title: t('groupClinicalTitle'), items: clinicalList, open: false },
              { id: 'pii', title: t('groupPiiTitle'), items: piiList, open: false },
            ].map((group) => (
              <details
                key={group.id}
                open={group.open}
                className="group border-b border-[var(--color-border-primary)]"
              >
                <summary className="flex min-h-[54px] cursor-pointer items-center justify-between gap-4 py-3 text-[17px] font-semibold text-[var(--color-text-primary)] list-none">
                  <span>{group.title}</span>
                  <span className="font-mono text-[18px] text-[var(--color-text-secondary)] group-open:hidden">+</span>
                  <span className="hidden font-mono text-[18px] text-[var(--color-text-secondary)] group-open:inline">−</span>
                </summary>
                <div className="pb-4">
                  <table className="w-full border-collapse text-left text-[15px]">
                    <tbody className="divide-y divide-[var(--color-border-primary)]">
                      {group.items.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 pr-4 font-mono font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                            {item.id}
                          </td>
                          <td className="py-2 pr-4 text-[var(--color-text-secondary)]">
                            {item.validation}
                          </td>
                          <td className="py-2 text-right text-[var(--color-text-secondary)] whitespace-nowrap">
                            {item.vaultable ? t('vaultEligible') : t('nonVaultable')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ))}
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="m-0 text-[20px] font-semibold">{t('immuneHeading')}</h3>
            <p className="m-0 max-w-[68ch] text-[17px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('immuneBody')}
            </p>
            <h3 className="m-0 pt-3 text-[20px] font-semibold">{t('missesHeading')}</h3>
            <p className="m-0 max-w-[68ch] text-[17px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('missesBody')}
            </p>
            <p className="m-0 max-w-[68ch] text-[16px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('complianceNote')}
            </p>
          </div>
        </div>
      </section>

      {/* Section 5: Implementations */}
      <section id="implementations" className="scroll-mt-24 border-t border-[var(--color-border-primary)] py-16">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6 space-y-6">
          <div className="space-y-3">
            <h2 className="m-0 text-[28px] sm:text-[30px] font-bold tracking-[-0.015em] leading-[1.2]">
              {t('implementationsHeading')}
            </h2>
            <p className="m-0 max-w-[68ch] text-[18px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('implementationsLead')}
            </p>
          </div>

          <GuardsComparisonTable
            labels={{
              colSystem: t('colSystem'),
              colInput: t('colInput'),
              colToolCall: t('colToolCall'),
              colToolOutput: t('colToolOutput'),
              colStream: t('colStream'),
              colMemory: t('colMemory'),
            }}
          />
        </div>
      </section>

      {/* Section 6: Worked examples */}
      <section id="examples" className="scroll-mt-24 border-t border-[var(--color-border-primary)] py-16">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6 space-y-6">
          <div className="space-y-3">
            <h2 className="m-0 text-[28px] sm:text-[30px] font-bold tracking-[-0.015em] leading-[1.2]">
              {t('examplesHeading')}
            </h2>
            <p className="m-0 max-w-[68ch] text-[18px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('examplesLead')}
            </p>
          </div>

          <GuardsStackTabs
            labels={{
              tablistAriaLabel: t('tabsListAria'),
              copySnippet: t('copySnippet'),
              copied: t('copied'),
              copyFailed: t('copyFailed'),
            }}
          />
        </div>
      </section>

      {/* Section 7: The spec and who maintains it */}
      <section id="spec" className="scroll-mt-24 border-t border-[var(--color-border-primary)] py-16 pb-20">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6 space-y-6">
          <div className="space-y-3">
            <h2 className="m-0 text-[28px] sm:text-[30px] font-bold tracking-[-0.015em] leading-[1.2]">
              {t('specHeading')}
            </h2>
            <p className="m-0 max-w-[68ch] text-[18px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('specLead')}
            </p>
          </div>

          <ul className="m-0 list-none border-t border-[var(--color-border-primary)] p-0">
            <li className="grid gap-2 border-b border-[var(--color-border-primary)] py-4 md:grid-cols-[260px_minmax(0,1fr)] md:gap-6">
              <a href="/GUARDS.md" className="font-semibold text-[var(--color-text-link)] underline underline-offset-4">
                {t('refRawLabel')}
              </a>
              <span className="text-[16px] text-[var(--color-text-secondary)]">{t('refRawDesc')}</span>
            </li>
            <li className="grid gap-2 border-b border-[var(--color-border-primary)] py-4 md:grid-cols-[260px_minmax(0,1fr)] md:gap-6">
              <a
                href="https://guards.md/spec/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-link)] underline underline-offset-4"
              >
                {t('refSpecLabel')}
              </a>
              <span className="text-[16px] text-[var(--color-text-secondary)]">{t('refSpecDesc')}</span>
            </li>
            <li className="grid gap-2 border-b border-[var(--color-border-primary)] py-4 md:grid-cols-[260px_minmax(0,1fr)] md:gap-6">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/streaming-pii-secret-redaction.json"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-link)] underline underline-offset-4"
              >
                {t('refStreamBenchLabel')}
              </a>
              <span className="text-[16px] text-[var(--color-text-secondary)]">{t('refStreamBenchDesc')}</span>
            </li>
            <li className="grid gap-2 border-b border-[var(--color-border-primary)] py-4 md:grid-cols-[260px_minmax(0,1fr)] md:gap-6">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-link)] underline underline-offset-4"
              >
                {t('refPremiseBenchLabel')}
              </a>
              <span className="text-[16px] text-[var(--color-text-secondary)]">{t('refPremiseBenchDesc')}</span>
            </li>
            <li className="grid gap-2 border-b border-[var(--color-border-primary)] py-4 md:grid-cols-[260px_minmax(0,1fr)] md:gap-6">
              <a
                href="https://docs.agentos.sh/guards"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-link)] underline underline-offset-4"
              >
                {t('refDocsLabel')}
              </a>
              <span className="text-[16px] text-[var(--color-text-secondary)]">{t('refDocsDesc')}</span>
            </li>
            <li className="grid gap-2 border-b border-[var(--color-border-primary)] py-4 md:grid-cols-[260px_minmax(0,1fr)] md:gap-6">
              <a
                href="https://guardrails.md/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-link)] underline underline-offset-4"
              >
                {t('refGuardrailsDiffLabel')}
              </a>
              <span className="text-[16px] text-[var(--color-text-secondary)]">{t('refGuardrailsDiffDesc')}</span>
            </li>
          </ul>

          <p className="m-0 pt-2 text-[16px] text-[var(--color-text-secondary)]">
            {t('stewardLine')}
          </p>
        </div>
      </section>
    </div>
  );
}
