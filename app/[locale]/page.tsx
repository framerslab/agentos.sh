import Link from 'next/link';
import type { Route } from 'next';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, ExternalLink } from 'lucide-react';
import type { Locale } from '../../i18n';
import { HeroSection } from '../../components/sections/hero-section';
import { SchemaMarkup } from '../../components/seo/seo-metadata';
import { MultiAxisComparisonChart } from '../../components/evals/MultiAxisComparisonChart';
import { HomeRuntimeReplay } from '../../components/replay/HomeRuntimeReplay';
import { DropIntoYourStackTabs } from '../../components/anti-gaslighting/DropIntoYourStackTabs';
import { HomeBottomInstallRow } from '../../components/sections/HomeBottomInstallRow';
import { PAGE_CONTAINER_CLASS } from '../../components/layout/PageShell';

export const dynamicParams = false;

type Props = {
  params: { locale: string };
};

export default async function LandingPage({ params: { locale } }: Props) {
  const tHero = await getTranslations({ locale: locale as Locale, namespace: 'hero' });
  const tBench = await getTranslations({ locale: locale as Locale, namespace: 'benchmarks' });
  const tStack = await getTranslations({ locale: locale as Locale, namespace: 'antiGaslightingPage' });
  const prefix = locale === 'en' ? '' : `/${locale}`;

  const runtimeRows = [
    {
      id: undefined,
      title: tHero('rowMemoryTitle'),
      sentence: tHero('rowMemoryBody'),
      linkLabel: tHero('rowMemoryLink'),
      href: `${prefix}/gmi/`,
    },
    {
      id: undefined,
      title: tHero('rowCheckTitle'),
      sentence: tHero('rowCheckBody'),
      linkLabel: tHero('rowCheckLink'),
      href: `${prefix}/anti-gaslighting/`,
    },
    {
      id: 'forge-demo',
      title: tHero('rowToolsTitle'),
      sentence: tHero('rowToolsBody'),
      linkLabel: tHero('rowToolsLink'),
      href: `${prefix}/features/#emergent`,
    },
    {
      id: undefined,
      title: tHero('rowTeamsTitle'),
      sentence: tHero('rowTeamsBody'),
      linkLabel: tHero('rowTeamsLink'),
      href: `${prefix}/features/#agency`,
    },
  ] as const;

  const builtWithItems = [
    {
      name: 'Paracosm',
      href: 'https://paracosm.agentos.sh',
      sentence: tHero('builtParacosm'),
    },
    {
      name: 'Workbench',
      href: 'https://github.com/framerslab/agentos-workbench',
      sentence: tHero('builtWorkbench'),
    },
    {
      name: 'Wilds.ai',
      href: 'https://wilds.ai',
      sentence: tHero('builtWilds'),
    },
  ] as const;

  return (
    <>
      <SchemaMarkup />

      {/* Clears the fixed 52px / 56px single-row SiteHeader */}
      <div className="pt-[52px] min-[600px]:pt-14">
        {/* Block 1: First screen split hero + auto-cycling constellation */}
        <HeroSection />

        {/* Block 2 (#benchmarks): 5-row multi-axis comparison chart immediately below the hero fold */}
        <section
          id="benchmarks"
          className="scroll-mt-20 border-t border-[var(--color-border-primary)] bg-[var(--color-background-primary)] py-10 sm:py-14"
        >
          <div className={PAGE_CONTAINER_CLASS}>
            <MultiAxisComparisonChart
              heading={tBench('chartHeading')}
              lead={tBench('chartLead')}
            />
          </div>
        </section>

        {/* Block 3 (#replay): Deterministic 4-turn live typing & sequential trace session replay */}
        <section
          id="replay"
          className="scroll-mt-20 border-t border-[var(--color-border-primary)] bg-[var(--color-background-primary)] py-12 lg:py-16"
        >
          <div className={PAGE_CONTAINER_CLASS}>
            <h2 className="m-0 mb-3 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
              {tHero('replaySectionHeading')}
            </h2>
            <HomeRuntimeReplay />
          </div>
        </section>

        {/* Block 4 (#code, #live-demo, #runtime-intelligence, #runtime-intelligence-pillar, #forge-demo):
            What the runtime does + 6-library integration code tabs */}
        <section
          id="code"
          className="scroll-mt-20 border-t border-[var(--color-border-primary)] bg-[var(--color-background-primary)] py-14 lg:py-[88px]"
        >
          <div id="live-demo" className="scroll-mt-20" />
          <div id="runtime-intelligence" className="scroll-mt-20" />
          <div id="runtime-intelligence-pillar" className="scroll-mt-20" />

          <div className={PAGE_CONTAINER_CLASS}>
            <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
              {tHero('block3Heading')}
            </h2>

            <div className="mt-6 divide-y divide-[var(--color-border-primary)] border-y border-[var(--color-border-primary)]">
              {runtimeRows.map((row) => (
                <div
                  key={row.title}
                  id={row.id}
                  className="scroll-mt-24 flex flex-col justify-between gap-2 py-5 md:flex-row md:items-baseline md:gap-8"
                >
                  <div className="md:w-64 shrink-0">
                    <h3 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                      {row.title}
                    </h3>
                  </div>
                  <p className="m-0 flex-1 text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {row.sentence}
                  </p>
                  <div className="shrink-0">
                    {locale === 'en' ? (
                      <a
                        href={row.href}
                        className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                      >
                        <span>{row.linkLabel}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        href={row.href as Route}
                        className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                      >
                        <span>{row.linkLabel}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-14">
              <h3 className="m-0 text-[22px] lg:text-[24px] font-semibold leading-[1.25] text-[var(--color-text-primary)]">
                {tHero('stackHeading')}
              </h3>
              <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                {tHero('stackLead')}
              </p>

              <div className="mt-5">
                <DropIntoYourStackTabs
                  stackOrder={[
                    'agentos-gmi',
                    'anthropic',
                    'langchain',
                    'langgraph',
                    'vercel-ai',
                    'mastra',
                    'mem0',
                    'elizaos',
                    'openai-rag',
                  ]}
                  defaultTab="agentos-gmi"
                  hideTopInstallBar
                  labels={{
                    stripAriaLabel: tStack('stackStripAria'),
                    tablistAriaLabel: tStack('stackTablistAria'),
                    shareTab: tStack('stackShareTab'),
                    linkCopied: tStack('stackLinkCopied'),
                    copySnippet: tStack('stackCopySnippet'),
                    copyInstall: tStack('stackCopyInstall'),
                    copied: tStack('stackCopied'),
                    copyFailed: tStack('stackCopyFailed'),
                    codeRegionSuffix: tStack('stackCodeRegionSuffix'),
                    costNormalBadge: tStack('stackCostNormal'),
                    costDisputedBadge: tStack('stackCostDisputed'),
                    zeroMigrationBadge: tStack('stackZeroMigration'),
                    guardsHookLink: tStack('stackGuardsHookLink'),
                    apiDocsLink: tStack('stackApiDocsLink'),
                    payloadHeading: tStack('stackPayloadHeading'),
                    payloadScenarioIntro: tStack('stackPayloadIntro'),
                    modeDisputedLabel: tStack('stackModeDisputed'),
                    modeOrdinaryLabel: tStack('stackModeOrdinary'),
                    scenarioGroupAria: tStack('stackScenarioGroupAria'),
                    inputCardTitle: tStack('stackInputTitle'),
                    outputCardTitle: tStack('stackOutputTitle'),
                    modelConfigSummary: tStack('stackModelConfigSummary'),
                    modelConfigLead: tStack('stackModelConfigLead'),
                    recipes: {
                      mem0: {
                        intro: tStack('stackMem0Intro'),
                        note: tStack('stackMem0Note'),
                        recordSourceBadge: tStack('stackMem0Badge'),
                        disputedStorageTakeaway: tStack('stackMem0DisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackMem0OrdinaryTakeaway'),
                      },
                      mastra: {
                        intro: tStack('stackMastraIntro'),
                        note: tStack('stackMastraNote'),
                        recordSourceBadge: tStack('stackMastraBadge'),
                        disputedStorageTakeaway: tStack('stackMastraDisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackMastraOrdinaryTakeaway'),
                      },
                      'vercel-ai': {
                        intro: tStack('stackVercelIntro'),
                        note: tStack('stackVercelNote'),
                        recordSourceBadge: tStack('stackVercelBadge'),
                        disputedStorageTakeaway: tStack('stackVercelDisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackVercelOrdinaryTakeaway'),
                      },
                      langgraph: {
                        intro: tStack('stackLanggraphIntro'),
                        note: tStack('stackLanggraphNote'),
                        recordSourceBadge: tStack('stackLanggraphBadge'),
                        disputedStorageTakeaway: tStack('stackLanggraphDisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackLanggraphOrdinaryTakeaway'),
                      },
                      langchain: {
                        intro: tStack('stackLangchainIntro'),
                        note: tStack('stackLangchainNote'),
                        recordSourceBadge: tStack('stackLangchainBadge'),
                        disputedStorageTakeaway: tStack('stackLangchainDisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackLangchainOrdinaryTakeaway'),
                      },
                      anthropic: {
                        intro: tStack('stackAnthropicIntro'),
                        note: tStack('stackAnthropicNote'),
                        recordSourceBadge: tStack('stackAnthropicBadge'),
                        disputedStorageTakeaway: tStack('stackAnthropicDisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackAnthropicOrdinaryTakeaway'),
                      },
                      elizaos: {
                        intro: tStack('stackElizaIntro'),
                        note: tStack('stackElizaNote'),
                        recordSourceBadge: tStack('stackElizaBadge'),
                        disputedStorageTakeaway: tStack('stackElizaDisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackElizaOrdinaryTakeaway'),
                      },
                      'openai-rag': {
                        intro: tStack('stackPgvectorIntro'),
                        note: tStack('stackPgvectorNote'),
                        recordSourceBadge: tStack('stackPgvectorBadge'),
                        disputedStorageTakeaway: tStack('stackPgvectorDisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackPgvectorOrdinaryTakeaway'),
                      },
                      'agentos-gmi': {
                        intro: tStack('stackGmiIntro'),
                        note: tStack('stackGmiNote'),
                        recordSourceBadge: tStack('stackGmiBadge'),
                        inputCardTitle: tStack('stackGmiInputTitle'),
                        outputCardTitle: tStack('stackGmiOutputTitle'),
                        disputedStorageTakeaway: tStack('stackGmiDisputedTakeaway'),
                        ordinaryStorageTakeaway: tStack('stackGmiOrdinaryTakeaway'),
                      },
                    },
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Block 5: Built with AgentOS + closing install & quickstart row */}
        <section className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-primary)] py-14 lg:py-[88px]">
          <div className={PAGE_CONTAINER_CLASS}>
            <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
              {tHero('block4Heading')}
            </h2>

            <div className="mt-6 grid grid-cols-1 divide-y divide-[var(--color-border-primary)] border-y border-[var(--color-border-primary)] md:grid-cols-3 md:divide-x md:divide-y-0">
              {builtWithItems.map((item, idx) => (
                <div
                  key={item.name}
                  className={`py-5 ${idx > 0 ? 'md:pl-6' : ''} ${idx < 2 ? 'md:pr-6' : ''}`}
                >
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[18px] lg:text-[20px] font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-text-link)] hover:underline underline-offset-4"
                  >
                    <span>{item.name}</span>
                    <ExternalLink className="h-4 w-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                  </a>
                  <p className="m-0 mt-2 text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {item.sentence}
                  </p>
                </div>
              ))}
            </div>

            <HomeBottomInstallRow
              copyLabel={tHero('copyShort')}
              copiedLabel={tHero('copiedShort')}
              quickstartLabel={tHero('getStarted')}
              discordLabel={tHero('askOnDiscord')}
            />
          </div>
        </section>
      </div>
    </>
  );
}
