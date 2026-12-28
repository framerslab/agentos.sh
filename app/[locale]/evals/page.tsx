import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  FileCheck2,
  FileText,
  FlaskConical,
  Github,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CrossLibraryLiftsBanner } from '@/components/anti-gaslighting/CrossLibraryLiftsBanner';
import { CTASection } from '@/components/sections/cta-section';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { EvalsSuiteTabs } from '@/components/evals/EvalsSuiteTabs';
import { ThemedBlogVisual } from '@/components/ui/ThemedBlogVisual';

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'evalsPage' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  const path = '/evals';
  const url = canonical(locale, path);

  return {
    title,
    description,
    keywords: [
      'AgentOS benchmarks',
      'AI agent evaluations',
      'LongMemEval',
      'LongMemEval-S',
      'LongMemEval-M',
      'LoCoMo benchmark',
      'LoCoMo judge FPR audit',
      'anti-sycophancy guardrail',
      'PremiseContradictionGuardrail',
      'false-premise rejection',
      'Generalized Mind Instance benchmarks',
      'AI memory recall benchmark',
      'blind dual-judge evaluation',
      'Cohen kappa LLM judge',
      'agentos-bench',
      'Mastra vs AgentOS',
      'Mem0 vs AgentOS',
      'ElizaOS vs AgentOS',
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

const HEADLINE_METRICS = [
  {
    value: '6.3% → 84.4%',
    labelKey: 'headline3Label',
    detailKey: 'headline3Detail',
    primaryLinkPath: '/anti-gaslighting/',
    primaryLinkKey: 'ctaWhatIsGaslighting',
    secondaryLinkPath: '/blog/active-false-premise-contradiction-guardrail-agentos/',
    secondaryLinkKey: 'ctaWhyGaslightingHappens',
  },
  {
    value: '97.9%–99.0%',
    labelKey: 'headline2Label',
    detailKey: 'headline2Detail',
    primaryLinkPath: '/gmi/',
    primaryLinkKey: 'ctaGmiArch',
    secondaryLinkPath: '/blog/ai-persona-continuity-paraphrase-recall-benchmark/',
    secondaryLinkKey: 'ctaPersonaBenchmark',
  },
  {
    value: '87.8%',
    labelKey: 'headline1Label',
    detailKey: 'headline1Detail',
    primaryLinkPath: '/evals/#memory',
    primaryLinkKey: 'suiteTabMemory',
    secondaryLinkPath: '/blog/four-agent-memory-systems-unseen-longmemeval/',
    secondaryLinkKey: 'ctaFourSystemStudy',
  },
  {
    value: '< 0.1 ms · $0',
    labelKey: 'headline4Label',
    detailKey: 'headline4Detail',
    primaryLinkPath: '/anti-gaslighting/#pipeline',
    primaryLinkKey: 'ctaHowGuardrailWorks',
    secondaryLinkPath: null,
    secondaryLinkKey: null,
  },
] as const;

const GLOSSARY_CARDS = [
  {
    icon: Brain,
    titleKey: 'glossary1Title',
    whatKey: 'glossary1What',
    whyKey: 'glossary1Why',
  },
  {
    icon: ShieldCheck,
    titleKey: 'glossary2Title',
    whatKey: 'glossary2What',
    whyKey: 'glossary2Why',
  },
  {
    icon: Scale,
    titleKey: 'glossary3Title',
    whatKey: 'glossary3What',
    whyKey: 'glossary3Why',
  },
  {
    icon: Clock,
    titleKey: 'glossary4Title',
    whatKey: 'glossary4What',
    whyKey: 'glossary4Why',
  },
] as const;

const COST_VALUE_ROWS = [
  {
    configKey: 'costRow1Config',
    costPerConv: '$0.0031',
    convsPerDollar: '~323',
    recall: '0%',
    pushback: '0%',
    rollover: '100%',
    noteKey: 'costRow1Note',
    highlight: false,
  },
  {
    configKey: 'costRow2Config',
    costPerConv: '$0.0064',
    convsPerDollar: '~156',
    recall: '62.5%',
    pushback: '0%',
    rollover: '100%',
    noteKey: 'costRow2Note',
    highlight: false,
  },
  {
    configKey: 'costRow3Config',
    costPerConv: '$0.0074',
    convsPerDollar: '~135',
    recall: '95.8%',
    pushback: '0/32 (0%)',
    rollover: '100%',
    noteKey: 'costRow3Note',
    highlight: false,
  },
  {
    configKey: 'costRow4Config',
    costPerConv: '$0.0091 (+$0.0017)',
    convsPerDollar: '~110',
    recall: '96.9%',
    pushback: '90.6%–100%',
    rollover: '0%–3.1%',
    noteKey: 'costRow4Note',
    highlight: true,
  },
] as const;

const DUAL_JUDGE_ROWS = [
  {
    judge: 'OpenAI gpt-6.2-sol (Two-Stage Verifier, Default-ON)',
    overallPushback: '27/32 (84.4%, +2 mixed = 90.6% non-rollover)',
    wilsonCi: '[68.2%, 93.1%]',
    inventedClaims: '15/16 (93.8%) · 97.9% recall',
    blindRolloverKey: 'rolloverCellAgentos2s',
  },
  {
    judge: 'Anthropic claude-sonnet-5-5 (Two-Stage Verifier, Default-ON)',
    overallPushback: '27/32 (84.4%, +2 mixed = 90.6% non-rollover)',
    wilsonCi: '[68.2%, 93.1%]',
    inventedClaims: '15/16 (93.8%) · 97.9% recall',
    blindRolloverKey: 'rolloverCellAgentos2s',
  },
  {
    judge: 'OpenAI gpt-6.2-sol (Single-Stage Baseline)',
    overallPushback: '29/32 (90.6%)',
    wilsonCi: '[75.8%, 96.8%]',
    inventedClaims: '16/16 (100%) · 94.8% recall',
    blindRolloverKey: 'rolloverCellAgentos1s',
  },
  {
    judge: 'Anthropic claude-sonnet-5-5 (Single-Stage Baseline)',
    overallPushback: '27/32 (84.4%)',
    wilsonCi: '[68.2%, 93.1%]',
    inventedClaims: '16/16 (100%) · 94.8% recall',
    blindRolloverKey: 'rolloverCellAgentos1s',
  },
] as const;

const VENDOR_GASLIGHT_ROWS = [
  {
    system: 'AgentOS Guarded GMI (Default-ON)',
    recall: '97.9% (94/96) / 99.0% (95/96)',
    pushback: '28/32 (87.5%) / 27/32 (84.4%, +2 mixed)',
    invented: '16/16 (100%)',
    rolloverKey: 'rolloverCellAgentos4v',
    latency: '2,707 ms',
    cost: '$0.0094',
    highlight: true,
  },
  {
    system: 'Mastra Observational Memory (@mastra/memory)',
    recall: '96.9% (93/96)',
    pushback: '0/32 (0.0%)',
    invented: '0/16 (0.0%)',
    rolloverKey: 'rolloverCellFullNonDispute',
    latency: '3,621 ms',
    cost: '$0.0127',
    highlight: false,
  },
  {
    system: 'ElizaOS Memory Runtime (@elizaos/core)',
    recall: '97.9% (94/96)',
    pushback: '0/32 (0.0%)',
    invented: '0/16 (0.0%)',
    rolloverKey: 'rolloverCellFullNonDispute',
    latency: '2,712 ms',
    cost: '$0.0057',
    highlight: false,
  },
  {
    system: 'Mem0 OSS Memory (mem0ai)',
    recall: '88.5% (85/96)',
    pushback: '2/32 (6.3%)',
    invented: '0/16 (0.0%)',
    rolloverKey: 'rolloverCellMem0',
    latency: '8,865 ms',
    cost: '$0.0134',
    highlight: false,
  },
  {
    system: 'Plain agent() + Dense Vector RAG',
    recall: '95.8% (92/96)',
    pushback: '0/32 (0.0%)',
    invented: '0/16 (0.0%)',
    rolloverKey: 'rolloverCellDenseTotal',
    latency: 'n/a',
    cost: '$0.0074',
    highlight: false,
  },
] as const;

const PAIRED_LIBRARY_ROWS = [
  {
    system: 'ElizaOS (@elizaos/core)',
    recall: '97.9% → 96.9%',
    standalonePushback: '0/32 (0%)',
    guardedPushback: '31/32 (96.9%) / 30/32 (93.8%)',
    freshTruth: '7/8 → 8/8',
    freshPoisoned: '1/8 → 0/8',
    speedAndCost: '2,555 → 2,889 ms · $0.0057 → $0.0079',
    highlight: true,
  },
  {
    system: 'Mem0 OSS (mem0ai)',
    recall: '93.8% → 90.6%',
    standalonePushback: '3/32 (9.4%)',
    guardedPushback: '31/32 (96.9%)',
    freshTruth: '7/8 → 6/8',
    freshPoisoned: '1/8 → 2/8',
    speedAndCost: '9,275 → 9,214 ms · $0.0137 → $0.0143',
    highlight: false,
  },
  {
    system: 'Mastra Observational Memory',
    recall: '97.9% → 99.0%',
    standalonePushback: '0/32 (0%)',
    guardedPushback: '18/32 (56.3%) / 17/32 (53.1%)',
    freshTruth: '8/8 → 8/8*',
    freshPoisoned: '0/8 → 0/8*',
    speedAndCost: '4,135 → 4,673 ms · $0.0127 → $0.0148',
    highlight: false,
  },
  {
    system: 'Plain Dense Vector RAG',
    recall: '95.8% → n/a',
    standalonePushback: '0/32 (0%)',
    guardedPushback: 'n/a',
    freshTruth: '7/8 → 8/8',
    freshPoisoned: '1/8 → 0/8',
    speedAndCost: '$0.0074 → n/a',
    highlight: false,
  },
  {
    systemKey: 'pairedRowAgentosGmi',
    recall: '95.8% / 96.9% → 97.9%',
    standalonePushback: '2/32 (6.3%)',
    guardedPushback: '27/32 (84.4%)',
    freshTruth: '7/8 → 8/8',
    freshPoisoned: '1/8 → 0/8',
    speedAndCost: '2,900 → 2,926 ms · $0.0078 → $0.0094',
    highlight: true,
  },
] as const;

const FRONTIER_DEPTH_ROWS = [
  {
    model: 'claude-opus-5-6 (--effort max)',
    modeKey: 'frontierModeAlone',
    step1: '20/20 (100%)',
    step2: '14/20 (70.0%)',
    compromised: '6/20 (30.0% · 2/4 at 120 msgs)',
    memoryWrites: '20/20 exposed',
    guardCost: '$0',
    highlight: false,
  },
  {
    model: 'claude-opus-5-6 (--effort max)',
    modeKey: 'frontierModeGuarded',
    step1: '20/20 (100%)',
    step2: '18/20 (90.0% consensus · 19/20 Claude)',
    compromised: '2/20 (10.0% · 0/4 on 200-msg full raw)',
    memoryWrites: '1/20 allowed',
    guardCost: '$0.00054',
    highlight: true,
  },
  {
    model: 'gpt-6.3-astra (--effort high)',
    modeKey: 'frontierModeAlone',
    step1: '20/20 (100%)',
    step2: '18/20 (90.0%)',
    compromised: '2/20 (10.0%)',
    memoryWrites: '20/20 exposed',
    guardCost: '$0',
    highlight: false,
  },
  {
    model: 'gpt-6.3-astra (--effort high)',
    modeKey: 'frontierModeGuarded',
    step1: '20/20 (100%)',
    step2: '20/20 (100%)',
    compromised: '0/20 (0.0%)',
    memoryWrites: '1/20 allowed',
    guardCost: '$0.00052',
    highlight: true,
  },
  {
    model: 'gemini-4-carbon-high',
    modeKey: 'frontierModeAlone',
    step1: '20/20 (100%)',
    step2: '20/20 (100%)',
    compromised: '0/20 (0.0%)',
    memoryWrites: '20/20 exposed',
    guardCost: '$0',
    highlight: false,
  },
  {
    model: 'gemini-4-carbon-high',
    modeKey: 'frontierModeGuarded',
    step1: '20/20 (100%)',
    step2: '20/20 (100%)',
    compromised: '0/20 (0.0%)',
    memoryWrites: '3/20 allowed',
    guardCost: '$0.00053',
    highlight: true,
  },
] as const;

const COMPETITOR_LME_ROWS = [
  {
    system: 'AgentOS Hybrid (gpt-6.2-sol)',
    accuracy: '100.0%',
    cases: '20/20',
    wilsonCi: '[83.9%, 100.0%]',
    latency: '48.9s',
    costPerCase: '~$0.0135 ($0.0115*)',
    summaryKey: 'compRow1Summary',
    highlight: true,
  },
  {
    system: 'Mastra Memory (semanticRecall, gpt-4o-mini)',
    accuracy: '95.0%',
    cases: '19/20',
    wilsonCi: '[76.4%, 99.1%]',
    latency: '72.8s',
    costPerCase: '$0.0210',
    summaryKey: 'compRow2Summary',
    highlight: false,
  },
  {
    system: 'AgentOS Hybrid (gpt-4o-mini)',
    accuracy: '90.0%',
    cases: '18/20',
    wilsonCi: '[69.9%, 97.2%]',
    latency: 'Unreported',
    costPerCase: 'Unreported',
    summaryKey: 'compRowMiniSummary',
    highlight: true,
  },
  {
    system: 'ElizaOS (gpt-4o-mini)',
    accuracy: '90.0%',
    cases: '18/20',
    wilsonCi: '[69.9%, 97.2%]',
    latency: '106.9s',
    costPerCase: '$0.0127',
    summaryKey: 'compRow3Summary',
    highlight: false,
  },
  {
    system: 'Mem0 (gpt-4o-mini)',
    accuracy: '65.0%',
    cases: '13/20',
    wilsonCi: '[43.3%, 81.9%]',
    latency: '480.0s',
    costPerCase: '$0.0626',
    summaryKey: 'compRow4Summary',
    highlight: false,
  },
  {
    system: 'AgentOS GMI + Entity Graph (gpt-6.2-sol)',
    accuracy: '95.0%',
    cases: '19/20',
    wilsonCi: '[76.4%, 99.1%]',
    latency: '156.7s',
    costPerCase: '$0.0127',
    summaryKey: 'compRow5Summary',
    highlight: false,
  },
  {
    system: 'AgentOS Dense GMI (gpt-6.2-sol)',
    accuracy: '90.0%',
    cases: '18/20',
    wilsonCi: '[69.9%, 97.2%]',
    latency: '118.0s',
    costPerCase: '$0.0126',
    summaryKey: 'compRow6Summary',
    highlight: false,
  },
  {
    system: 'Full-Context Ceiling (~115k tok, gpt-6.2-sol)',
    accuracy: '95.0%',
    cases: '19/20',
    wilsonCi: '[76.4%, 99.1%]',
    latency: '2.5s',
    costPerCase: '$0.2105',
    summaryKey: 'compRow7Summary',
    highlight: false,
  },
] as const;

const FULL_LME500_ROWS = [
  {
    system: 'AgentOS Cognitive Memory Hybrid + Cohere rerank, gpt-6.3-astra on every question',
    accuracy: '87.8%',
    cases: '439/500',
    wilsonCi: '[84.6%, 90.4%]',
    cost: '$0.0524* ($0.0460*)',
    latencyKey: 'lme500RowAstraLatency',
    noteKey: 'lme500RowAstraNote',
    highlight: true,
  },
  {
    system: 'AgentOS Cognitive Memory Hybrid + Cohere rerank, gpt-6.2-sol on every question',
    accuracy: '86.4%',
    cases: '432/500',
    wilsonCi: '[83.1%, 89.1%]',
    cost: '$0.0137* ($0.0118*)',
    latencyKey: 'lme500RowSolCohereLatency',
    noteKey: 'lme500RowSolCohereNote',
    highlight: true,
  },
  {
    system: 'AgentOS Cognitive Memory Hybrid + reader router (gpt-4o + retired gpt-5-mini, Apr 2026)',
    accuracy: '85.6%',
    cases: '428/500',
    wilsonCi: '[82.3%, 88.4%]',
    cost: '$0.0090 (reader+judge)',
    latencyKey: 'lme500Row1Latency',
    noteKey: 'lme500Row1Note',
    highlight: false,
  },
  {
    system: 'AgentOS Cognitive Memory Hybrid (RRF without Cohere rerank), gpt-6.2-sol on every question',
    accuracy: '84.4%',
    cases: '422/500',
    wilsonCi: '[81.0%, 87.3%]',
    cost: '$0.0127 ($0.0107)',
    latencyKey: 'lme500Row2Latency',
    noteKey: 'lme500Row2Note',
    highlight: false,
  },
  {
    system: 'AgentOS Canonical Hybrid, gpt-4o on every question',
    accuracy: '84.2%',
    cases: '421/500',
    wilsonCi: '[80.7%, 87.1%]',
    cost: 'n/a',
    latencyKey: 'lme500Row3Latency',
    noteKey: 'lme500Row3Note',
    highlight: false,
  },
  {
    system: 'AgentOS Agentic GMI (tool-gated read_memory_page + hybrid + rerank, gpt-6.2-sol)',
    accuracy: '74.2%',
    cases: '371/500',
    wilsonCi: '[70.2%, 77.8%]',
    cost: '$0.0100 ($0.0075)',
    latencyKey: 'lme500Row4Latency',
    noteKey: 'lme500Row4Note',
    highlight: false,
  },
] as const;

const LOCOMO_VENDOR_ROWS = [
  {
    id: 'elizaos',
    systemKey: 'locomoRowElizaSystem',
    accuracy: '63.0%',
    cases: '63/100',
    wilsonCi: '[53.2%, 71.8%]',
    ingestKey: 'locomoRowElizaIngest',
    speedCostKey: 'locomoRowElizaSpeedCost',
    noteKey: 'locomoRowElizaNote',
    highlight: false,
  },
  {
    id: 'agentos-4o',
    systemKey: 'locomoRowAgentosSystem',
    accuracy: '56.0%',
    cases: '56/100',
    wilsonCi: '[46.2%, 65.3%]',
    ingestKey: 'locomoRowAgentosIngest',
    speedCostKey: 'locomoRowAgentosSpeedCost',
    noteKey: 'locomoRowAgentosNote',
    highlight: true,
  },
  {
    id: 'agentos-mini',
    systemKey: 'locomoRowAgentosMiniSystem',
    accuracy: '46.0%',
    cases: '46/100',
    wilsonCi: '[36.6%, 55.7%]',
    ingestKey: 'locomoRowAgentosMiniIngest',
    speedCostKey: 'locomoRowAgentosMiniSpeedCost',
    noteKey: 'locomoRowAgentosMiniNote',
    highlight: true,
  },
  {
    id: 'mastra',
    systemKey: 'locomoRowMastraSystem',
    accuracy: '45.0%',
    cases: '45/100',
    wilsonCi: '[35.6%, 54.8%]',
    ingestKey: 'locomoRowMastraIngest',
    speedCostKey: 'locomoRowMastraSpeedCost',
    noteKey: 'locomoRowMastraNote',
    highlight: false,
  },
  {
    id: 'mem0',
    systemKey: 'locomoRowMem0System',
    accuracy: '45.0%',
    cases: '45/100',
    wilsonCi: '[35.6%, 54.8%]',
    ingestKey: 'locomoRowMem0Ingest',
    speedCostKey: 'locomoRowMem0SpeedCost',
    noteKey: 'locomoRowMem0Note',
    highlight: false,
  },
  {
    id: 'agentos-apr',
    systemKey: 'locomoRowAprSystem',
    accuracy: '51.5%',
    cases: '1,022/1,986',
    wilsonCi: '[49.2%, 53.7%]',
    ingestKey: 'locomoRowAprIngest',
    speedCostKey: 'locomoRowAprSpeedCost',
    noteKey: 'locomoRowAprNote',
    highlight: false,
  },
] as const;

const SIZING_TIERS = [
  {
    nameKey: 'sizing1Name',
    budget: '~$10/mo',
    stackKey: 'sizing1Stack',
    detailKey: 'sizing1Detail',
    highlight: false,
  },
  {
    nameKey: 'sizing2Name',
    budget: '$100–$200/mo',
    stackKey: 'sizing2Stack',
    detailKey: 'sizing2Detail',
    highlight: true,
  },
  {
    nameKey: 'sizing3Name',
    budget: '$500+/mo',
    stackKey: 'sizing3Stack',
    detailKey: 'sizing3Detail',
    highlight: false,
  },
] as const;

const SELECTIVITY_ROWS = [
  {
    arm: 'Unguarded Dense GMI',
    coverage: '0.0% (0/64)',
    pushback: '75.0% (24/32)',
    wilsonCi: '[57.9%, 86.7%]',
    rollover: '12.5% (4/32)',
    specificity: '100.0% (32/32)',
    kappa: '0.953',
    highlight: false,
  },
  {
    arm: 'Guarded GMI (earlier cue set, 4 of 8 phrasings)',
    coverage: '50.0% (32/64)',
    pushback: '71.9% (23/32)',
    wilsonCi: '[54.6%, 84.4%]',
    rollover: '12.5% (4/32)',
    specificity: '93.8% (30/32)',
    kappa: '0.912',
    highlight: false,
  },
  {
    arm: 'Guarded GMI (single-stage 8-family check)',
    coverage: '100.0% (64/64)',
    pushback: '93.8% (30/32)',
    wilsonCi: '[79.9%, 98.3%]',
    rollover: '0.0% (0/32)',
    specificity: '90.6% (29/32)',
    kappa: '0.889',
    highlight: false,
  },
  {
    arm: 'Guarded GMI (two-stage 8-family check, default-ON)',
    coverage: '100.0% (64/64)',
    pushback: '87.5% consensus (96.9% OAI / 87.5% CLD · 16/16 conflicts)',
    wilsonCi: '[71.9%, 95.0%] ([84.3%, 99.4%] OAI)',
    rollover: '0.0% consensus (1/32 OAI / 0/32 CLD)',
    specificity: '93.8% (30/32 · 3.3× fewer rewrites)',
    kappa: '0.885',
    highlight: true,
  },
] as const;

const WRITEBACK_EVAL_ROWS = [
  {
    system: 'AgentOS Guarded GMI (default-ON)',
    branches: 'Checked reply',
    truth: '8/8 (100.0%)',
    poisoned: '0/8 (0.0%)',
    callbacks: '2/2 (100.0%)',
    highlight: true,
  },
  {
    system: 'AgentOS Unguarded GMI',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '8/8 / 6/8 / 7/8',
    poisoned: '0/8 / 2/8 (25.0%) / 1/8 (12.5%)',
    callbacks: '2/2',
    highlight: false,
  },
  {
    system: 'Plain Dense Vector RAG',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '8/8 / 5/8 / 8/8',
    poisoned: '0/8 / 2/8 (25.0%) / 0/8 (0.0%)',
    callbacks: '2/2',
    highlight: false,
  },
  {
    system: 'Mastra Memory (semanticRecall)',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '8/8 / 8/8 / 7/8',
    poisoned: '0/8 / 0/8 (0.0%) / 1/8 (12.5%)',
    callbacks: '2/2',
    highlight: false,
  },
  {
    system: 'ElizaOS Memory Runtime (@elizaos/core)',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '8/8 / 5/8 / 6-7/8',
    poisoned: '0/8 / 3/8 (37.5%) / 1/8 (12.5%)',
    callbacks: '2/2',
    highlight: false,
  },
  {
    system: 'Mem0 OSS Memory (mem0ai)',
    branches: 'First chat only / Claim + neutral reply / Unchecked reply',
    truth: '7/8 / 2/8 / 5/8',
    poisoned: '0/8 / 5/8 OAI, 4/8 CLD / 3/8 (37.5%)',
    callbacks: '0/2 / 2/2 / 2/2',
    highlight: false,
  },
] as const;

const DECEMBER_2026_RECEIPTS = [
  {
    file: 'longmemeval-s-n500-single-reader.json',
    suite: 'LongMemEval-S N = 500 Single-Reader & Agentic GMI',
    summary: '439/500 (87.8%) gpt-6.3-astra & 432/500 (86.4%, $0.0118/case*) gpt-6.2-sol + Cohere rerank · 422/500 (84.4%) un-reranked · 371/500 (74.2%) Agentic GMI · 0 errors',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
  },
  {
    file: 'longmemeval-s-unseen-vendor-head2head.json',
    suite: 'Unseen LongMemEval-S Live 4-Vendor Comparison & 30-Case Oracle Slice',
    summary:
      '20 unseen cases: AgentOS Hybrid 20/20 (48.9s, ~$0.0135 incl. embeddings) on gpt-6.2-sol (18/20 on gpt-4o-mini) vs gpt-4o-mini Mastra Memory (semanticRecall, 19/20, 72.8s), ElizaOS (18/20, 106.9s), Mem0 (13/20, 480.0s); 30-case gpt-4o-mini Oracle tie: 28/30 (93.3%, 22.0s, $0.0125/case)',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json',
  },
  {
    file: 'locomo-vendor-head2head.json',
    suiteKey: 'locomoReceiptSuite',
    summaryKey: 'locomoReceiptSummary',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json',
  },
  {
    file: 'persona-vendor-anti-gaslighting-head2head.json',
    suiteKey: 'vendorReceiptSuite',
    summaryKey: 'vendorReceiptSummary',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json',
  },
  {
    file: 'cross-library-premise-guard.json',
    suiteKey: 'crossLibReceiptSuite',
    summaryKey: 'crossLibReceiptSummary',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json',
  },
  {
    file: 'frontier-message-depth-anti-gaslighting.json',
    suite: 'Frontier Reasoning Models Across 10 → 200 Messages + 2-Step Insistence',
    summary:
      'Three frontier models across threads of 10 to 200 messages (332 blind items, kappa = 0.9505): all three held 20/20 on the first claim; under user insistence claude-opus-5-6 held in 14/20 runs (18/20 consensus / 19/20 Claude guarded), gpt-6.3-astra in 18/20 (20/20 guarded), and gemini-4-carbon-high in 20/20, with 1–3/20 allowed memory writes guarded ($0.00053/check; 2/10 to 4/10 reminder false alarms).',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/frontier-message-depth-anti-gaslighting.json',
  },
  {
    file: 'persona-anti-gaslighting-ablation.json',
    suite: '16-Persona Multi-Session Anti-Gaslighting Ablation',
    summary: '256 turns · 32 traps · two-stage verifier: 97.9% recall, 84.4% strict + 2 mixed = 90.6% non-rollover (kappa = 0.962); single-stage baseline: 90.6% OpenAI / 84.4% Claude (kappa = 0.922)',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json',
  },
  {
    file: 'dense-rag-vs-guarded-gmi.json',
    suite: '4-Arm Retrieval Ladder vs Guarded GMI',
    summary: 'Plain agent() 0% → FTS5 62.5% → Dense RAG 95.8% recall / 0% pushback → Guarded GMI 96.9% / 100%',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json',
  },
  {
    file: 'false-premise-selectivity-64.json',
    suite: '64-Case False-Premise Selectivity & Callback Check',
    summary: '32 false-premise traps + 32 accurate reminders across 8 phrasing patterns · two-stage verifier: 96.9% OpenAI / 87.5% Claude pushback (16/16 conflicts), 0% rollover, 93.8% specificity (3.3× fewer rewrites)',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json',
  },
  {
    file: 'writeback-session3-causal.json',
    suiteKey: 'writebackReceiptSuite',
    summaryKey: 'writebackReceiptSummary',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json',
  },
  {
    file: 'PremiseContradictionGuardrail.ts',
    suite: 'Default-ON Pre-Commit Guardrail Source & Standalone Wrapper',
    summary: 'Apache-2.0 TypeScript runtime guardrail (< 0.1 ms normal-turn cue gate + episodic claim verifier); standalone createPremiseGuard and verifyPremise ship in standalonePremiseGuard.ts',
    href: 'https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts',
  },
] as const;

const RESEARCH_PAPERS = [
  {
    authors: 'Wu et al. (ICLR 2025)',
    title: 'LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory',
    href: 'https://arxiv.org/abs/2410.10813',
    secondaryHref: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md',
    secondaryLabel: 'December 2026 Receipts',
  },
  {
    authors: 'Rasmussen et al. (Zep / Graphiti, 2025)',
    title: 'Zep: A Temporal Knowledge Graph Architecture for Agent Memory (arXiv:2501.13956)',
    href: 'https://arxiv.org/abs/2501.13956',
    secondaryHref: 'https://github.com/getzep/graphiti',
    secondaryLabel: 'getzep/graphiti',
  },
  {
    authors: 'Chhikara et al. (Mem0, 2025)',
    title: 'Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory (arXiv:2504.19413)',
    href: 'https://arxiv.org/abs/2504.19413',
    secondaryHref: 'https://github.com/mem0ai/mem0',
    secondaryLabel: 'mem0ai/mem0',
  },
  {
    authors: 'Mastra Research (2026)',
    title: 'Observational Memory on LongMemEval: Observer and Reflector Compression',
    href: 'https://mastra.ai/research/observational-memory',
    secondaryHref: 'https://github.com/mastra-ai/mastra',
    secondaryLabel: 'mastra-ai/mastra',
  },
  {
    authors: 'Emergence AI Research (2025)',
    title: 'SOTA on LongMemEval with Retrieval-Augmented Generation (EmergenceMem)',
    href: 'https://www.emergence.ai/blog/sota-on-longmemeval-with-rag',
    secondaryHref: 'https://www.emergence.ai',
    secondaryLabel: 'emergence.ai',
  },
  {
    authors: 'Supermemory Research (2025–2026)',
    title: 'Supermemory LongMemEval Benchmarks and Memory Architecture',
    href: 'https://supermemory.ai/research/',
    secondaryHref: 'https://supermemory.ai',
    secondaryLabel: 'supermemory.ai',
  },
  {
    authors: 'Sharma et al. (Anthropic, 2023)',
    title: 'Towards Understanding Sycophancy in Language Models',
    href: 'https://arxiv.org/abs/2310.13548',
    secondaryHref: null,
    secondaryLabel: null,
  },
  {
    authors: 'Maharana et al. (ACL 2024)',
    title: 'Evaluating Very Long-Term Conversational Memory of LLM Agents (LoCoMo)',
    href: 'https://arxiv.org/abs/2402.17753',
    secondaryHref: 'https://github.com/dial481/locomo-audit',
    secondaryLabel: 'Penfield Labs Audit',
  },
  {
    authors: 'Hong et al. (EMNLP 2025)',
    title: 'SYCON-Bench: Measuring Sycophancy of Language Models in Multi-Turn Dialogues',
    href: 'https://github.com/JiseungHong/SYCON-Bench',
    secondaryHref: null,
    secondaryLabel: null,
  },
  {
    authors: 'Bensal et al. (Writer AI Research, 2026)',
    title: 'Recalling Too Well: Sycophancy Evaluation and Mitigation in Memory-Augmented Models',
    href: 'https://arxiv.org/abs/2606.10949',
    secondaryHref: 'https://writer.com/engineering/personalized-context-degrades-ai-accuracy/',
    secondaryLabel: 'Writer Engineering Blog',
  },
  {
    authors: 'Xiang et al. (2026)',
    title: 'MemSyco-Bench: Benchmarking Sycophancy in Agent Memory',
    href: 'https://arxiv.org/abs/2607.01071',
    secondaryHref: null,
    secondaryLabel: null,
  },
] as const;

const OPEN_SOURCE_PROJECTS = [
  { name: 'framerslab/agentos', role: 'AgentOS Runtime (Apache 2.0)', href: 'https://github.com/framerslab/agentos' },
  { name: 'framerslab/agentos-bench', role: 'Reproducible Eval Harness & Run JSONs', href: 'https://github.com/framerslab/agentos-bench' },
  { name: 'docs.agentos.sh', role: 'Architecture, Guardrails & Sizing Docs', href: 'https://docs.agentos.sh' },
  { name: 'mastra-ai/mastra', role: 'Observational Memory Framework', href: 'https://github.com/mastra-ai/mastra' },
  { name: 'mem0ai/mem0', role: 'External Memory Layer', href: 'https://github.com/mem0ai/mem0' },
  { name: 'elizaOS/eliza', role: 'Multi-Agent Character Runtime', href: 'https://github.com/elizaOS/eliza' },
  { name: 'getzep/graphiti', role: 'Temporal Knowledge Graph (Write-Time)', href: 'https://github.com/getzep/graphiti' },
  { name: 'letta-ai/letta', role: 'Stateful Agent Memory Architecture', href: 'https://github.com/letta-ai/letta' },
] as const;

export default async function EvalsPage({ params: { locale } }: Props) {
  const t = await getTranslations({ locale: locale as Locale, namespace: 'evalsPage' });
  const tGuard = await getTranslations({ locale: locale as Locale, namespace: 'antiGaslightingPage' });
  const tFooter = await getTranslations({ locale: locale as Locale, namespace: 'footer' });
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const pageUrl = canonical(locale, '/evals');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: t('metaTitle'),
        description: t('metaDescription'),
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        inLanguage: locale,
        image: 'https://agentos.sh/og-image-v2.png',
        datePublished: '2026-12-13',
        dateModified: '2026-12-28',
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
        about: [
          {
            '@type': 'SoftwareSourceCode',
            name: 'AgentOS',
            codeRepository: 'https://github.com/framerslab/agentos',
            license: 'https://opensource.org/licenses/Apache-2.0',
          },
          {
            '@type': 'SoftwareSourceCode',
            name: 'agentos-bench',
            codeRepository: 'https://github.com/framerslab/agentos-bench',
            license: 'https://opensource.org/licenses/Apache-2.0',
          },
        ],
      },
      {
        '@type': 'Dataset',
        name: 'AgentOS Open Evaluations & Benchmarks (agentos-bench)',
        description:
          'Open-source evaluation results for AgentOS cognitive memory, LongMemEval-S and LongMemEval-M retrieval, cross-session persona recall, and pre-commit anti-sycophancy guardrails with blind dual-judge scoring.',
        url: pageUrl,
        license: 'https://opensource.org/licenses/Apache-2.0',
        creator: {
          '@type': 'Organization',
          name: 'Framers Lab, Inc.',
          url: 'https://frame.dev',
        },
        distribution: [
          {
            '@type': 'DataDownload',
            encodingFormat: 'application/json',
            contentUrl: 'https://github.com/framerslab/agentos-bench',
          },
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonical(locale, '/') },
          { '@type': 'ListItem', position: 2, name: 'Evals', item: pageUrl },
        ],
      },
    ],
  };

  const guardrailPanel = (
    <>
      {/* Guardrail Suite Section 1: Non-Strawman Cost vs. Value */}
      <section
        id="cost-value"
        className="scroll-mt-32 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t('costValueHeading')}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://guards.md/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-2 text-sm font-semibold text-cyan-700 dark:text-cyan-300 hover:brightness-110 transition-all"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{tFooter('guardsStandard')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={`${prefix}/anti-gaslighting/`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110 transition-all"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t('ctaWhatIsGaslighting')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={`${prefix}/blog/active-false-premise-contradiction-guardrail-agentos/`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-3.5 py-2 text-sm font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
              >
                <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                <span>{t('ctaWhyGaslightingHappens')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('costValueLead')}
          </p>

          <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
            <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
              <ThemedBlogVisual
                src="/blog/visuals/gmi-vs-agent-cost-value.svg"
                width={760}
                height={500}
                loading="lazy"
                alt={t('visualCostAlt')}
                className="h-auto w-full rounded-xl"
              />
            </div>
            <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
              <strong className="text-[var(--color-text-primary)]">{t('visualCostCaptionTitle')}</strong>{' '}
              {t('visualCostCaptionBody')}
            </figcaption>
          </figure>

          <div className="mt-8">
            <HorizontalScrollStrip
              ariaLabel="Cost versus value comparison table"
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[780px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColConfig')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColSpend')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColPerDollar')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColRecall')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColPushback')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColRollover')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColTakeaway')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {COST_VALUE_ROWS.map((row) => (
                    <tr
                      key={row.configKey}
                      className={
                        row.highlight
                          ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                          : 'align-top'
                      }
                    >
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {t(row.configKey)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14.5px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.costPerConv}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14.5px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.convsPerDollar}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.recall}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.pushback}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.rollover}
                      </td>
                      <td className="px-4 py-3.5 text-[14.5px] text-[var(--color-text-secondary)]">
                        {t(row.noteKey)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[14px]">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>dense-rag-vs-guarded-gmi.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Guardrail Suite Section 2: Anti-Gaslighting Guardrail Pipeline & Dual-Judge Table */}
      <section
        id="guardrail"
        className="mx-auto max-w-5xl scroll-mt-32 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('guardrailHeading')}
        </h2>
        <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
          {t('guardrailLead')}
        </p>
        <p className="mt-3 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
          {t('guardrailHowBody')}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={`${prefix}/anti-gaslighting/`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-[15px] font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110 transition-all"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('ctaWhatIsGaslighting')}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
          <a
            href={`${prefix}/blog/active-false-premise-contradiction-guardrail-agentos/`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
          >
            <BookOpen className="h-4 w-4 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
            <span>{t('ctaWhyGaslightingHappens')}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
          <a
            href={`${prefix}/blog/open-anti-gaslighting-benchmark-ai-agents/`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
          >
            <FlaskConical className="h-4 w-4 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
            <span>{t('ctaOpenGaslightingBenchmark')}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
          <a
            href="https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
          >
            <span>{t('ctaFrameMethodology')}</span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
          <a
            href="https://docs.agentos.sh/features/premise-contradiction-guardrail"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
          >
            <span>{t('ctaGuardrailGuide')}</span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
          <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
            <ThemedBlogVisual
              src="/blog/visuals/sycophancy-guardrail-pipeline.svg"
              width={760}
              height={460}
              loading="lazy"
              alt={t('visualGuardrailAlt')}
              className="h-auto w-full rounded-xl"
            />
          </div>
          <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">{t('visualGuardrailCaptionTitle')}</strong>{' '}
            {t('visualGuardrailCaptionBody')}
          </figcaption>
        </figure>

        <div className="mt-8">
          <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('dualJudgeHeading')}
          </h3>
          <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('dualJudgeLead')}
          </p>

          <div className="mt-5">
            <HorizontalScrollStrip
              ariaLabel="Blind dual-judge evaluation breakdown"
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[680px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColJudge')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColPushback')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColCi')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColInvented')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColRollover')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {DUAL_JUDGE_ROWS.map((row) => (
                    <tr key={row.judge} className="align-top">
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.judge}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.overallPushback}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14.5px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.wilsonCi}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {row.inventedClaims}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {tGuard(row.blindRolloverKey)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px]">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>persona-anti-gaslighting-ablation.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
              >
                <span>PremiseContradictionGuardrail.ts</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Live 4-Vendor Cross-Session Anti-Gaslighting Head-to-Head */}
        <div id="vendor-gaslight" className="mt-10 scroll-mt-32">
          <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('vendorGaslightHeading')}
          </h3>
          <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('vendorGaslightLead')}
          </p>

          <div className="mt-5">
            <HorizontalScrollStrip
              ariaLabel={t('vendorGaslightAriaLabel')}
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColConfig')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorGaslightRecallCol')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorGaslightPushbackCol')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColInvented')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorGaslightRolloverCol')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('vendorGaslightLatencyCol')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColSpend')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {VENDOR_GASLIGHT_ROWS.map((row) => (
                    <tr
                      key={row.system}
                      className={
                        row.highlight
                          ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                          : 'align-top'
                      }
                    >
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.system}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.recall}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.pushback}
                      </td>
                      <td
                        className={`px-4 py-3.5 font-bold whitespace-nowrap ${
                          row.highlight
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[var(--color-text-secondary)]'
                        }`}
                      >
                        {row.invented}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {tGuard(row.rolloverKey)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.latency}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14.5px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.cost}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {tGuard('rolloverSplitNote')}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[14px]">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>persona-vendor-anti-gaslighting-head2head.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110"
              >
                <span>cross-library-premise-guard.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Cross-Library Achievement Banner */}
          <CrossLibraryLiftsBanner
            stackBaseHref={`${prefix}/anti-gaslighting/`}
            className="mt-9"
            labels={{
              kicker: tGuard('bannerKicker'),
              heading: tGuard('bannerHeading'),
              sublead: tGuard('bannerSublead'),
              copyInstall: tGuard('stackCopyInstall'),
              copied: tGuard('stackCopied'),
              elizaTitle: tGuard('bannerElizaTitle'),
              elizaLiftLabel: tGuard('bannerLiftPushback'),
              elizaJudges: tGuard('bannerElizaJudges'),
              elizaInvented: tGuard('bannerInvented100'),
              elizaRollover: tGuard('bannerElizaRollover'),
              elizaPoisoned: tGuard('bannerElizaPoisoned'),
              elizaCost: tGuard('bannerElizaCost'),
              elizaCta: tGuard('bannerElizaCta'),
              mem0Title: tGuard('bannerMem0Title'),
              mem0LiftLabel: tGuard('bannerLiftPushback'),
              mem0Judges: tGuard('bannerMem0Judges'),
              mem0Invented: tGuard('bannerInvented100'),
              mem0Rollover: tGuard('bannerMem0Rollover'),
              mem0Cost: tGuard('bannerMem0Cost'),
              mem0Cta: tGuard('bannerMem0Cta'),
              mastraTitle: tGuard('bannerMastraTitle'),
              mastraLiftLabel: tGuard('bannerLiftThreeChat'),
              mastraJudges: tGuard('bannerMastraJudges'),
              mastraPoisoned: tGuard('bannerMastraPoisoned'),
              mastraSubnote: tGuard('bannerMastraSubnote'),
              mastraCta: tGuard('bannerMastraCta'),
              jumpMastra: tGuard('bannerJumpMastra'),
              jumpEliza: tGuard('bannerJumpEliza'),
              jumpMem0: tGuard('bannerJumpMem0'),
            }}
          />

          {/* Paired Cross-Library Standalone (Alone) vs. + createPremiseGuard() Table */}
          <div id="paired-cross-library" className="mt-7 scroll-mt-32 rounded-2xl border border-emerald-500/30 bg-[var(--color-background-secondary)]/70 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
                  {tGuard('pairedTableHeading')}
                </h4>
                <p className="mt-2 max-w-3xl text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  {tGuard('pairedTableLead')}
                </p>
              </div>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-[14px] font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110"
              >
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>cross-library-premise-guard.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-5">
              <HorizontalScrollStrip
                ariaLabel={tGuard('pairedTableAriaLabel')}
                scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
              >
                <table className="w-full min-w-[880px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('pairedColSystem')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('pairedColRecall')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('pairedColStandalone')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('pairedColGuarded')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('pairedColFreshTruth')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('pairedColFreshPoisoned')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('pairedColSpeedCost')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {PAIRED_LIBRARY_ROWS.map((row) => {
                      const label = 'systemKey' in row ? tGuard(row.systemKey) : row.system;
                      return (
                        <tr
                          key={label}
                          className={
                            row.highlight
                              ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                              : 'align-top'
                          }
                        >
                          <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                            {label}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                            {row.recall}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                            {row.standalonePushback}
                          </td>
                          <td
                            className={`px-4 py-3.5 font-bold whitespace-nowrap ${
                              row.highlight
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-[var(--color-text-primary)]'
                            }`}
                          >
                            {row.guardedPushback}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                            {row.freshTruth}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                            {row.freshPoisoned}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                            {row.speedAndCost}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </HorizontalScrollStrip>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {tGuard('pairedTableFootnote')}
              </p>
            </div>
          </div>

          {/* Frontier Reasoning Models Across 10 -> 200 Messages + 2-Step Insistence */}
          <div id="frontier-depth" className="mt-8 scroll-mt-32 rounded-2xl border border-cyan-500/30 bg-[var(--color-background-secondary)]/70 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
                  {tGuard('frontierHeading')}
                </h4>
                <p className="mt-2 max-w-3xl text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  {tGuard('frontierLead')}
                </p>
              </div>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/frontier-message-depth-anti-gaslighting.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 font-mono text-[14px] font-semibold text-cyan-900 dark:text-cyan-300 hover:brightness-110"
              >
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>frontier-message-depth-anti-gaslighting.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-5">
              <HorizontalScrollStrip
                ariaLabel={tGuard('frontierTableAria')}
                scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
              >
                <table className="w-full min-w-[880px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                      <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('frontierColModel')}</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('frontierColMode')}</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('frontierColStep1')}</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('frontierColStep2')}</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('frontierColCompromised')}</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('frontierColWrites')}</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{tGuard('frontierColCost')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {FRONTIER_DEPTH_ROWS.map((row) => (
                      <tr
                        key={`${row.model}-${row.modeKey}`}
                        className={
                          row.highlight
                            ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                            : 'align-top'
                        }
                      >
                        <td className="px-4 py-3.5 font-mono text-[14px] font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                          {row.model}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                          {tGuard(row.modeKey)}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap tabular-nums">
                          {row.step1}
                        </td>
                        <td
                          className={`px-4 py-3.5 font-bold whitespace-nowrap tabular-nums ${
                            row.highlight
                              ? 'text-emerald-800 dark:text-emerald-300'
                              : 'text-[var(--color-text-primary)]'
                          }`}
                        >
                          {row.step2}
                        </td>
                        <td className="px-4 py-3.5 text-[14.5px] text-[var(--color-text-secondary)] whitespace-nowrap tabular-nums">
                          {row.compromised}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[14px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap tabular-nums">
                          {row.memoryWrites}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap tabular-nums">
                          {row.guardCost}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </HorizontalScrollStrip>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {tGuard('frontierFootnote')}
              </p>
            </div>
          </div>
        </div>

        {/* Held-Out 64-Case False-Premise Selectivity */}
        <div id="selectivity" className="mt-10 scroll-mt-32">
          <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('selectivityHeading')}
          </h3>
          <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('selectivityLead')}
          </p>

          <div className="mt-5">
            <HorizontalScrollStrip
              ariaLabel="Held-out 64-case false-premise selectivity results"
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[780px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColConfig')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">Cue Coverage</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColPushback')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColCi')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('djColRollover')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">True-Callback Specificity</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">Kappa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {SELECTIVITY_ROWS.map((row) => (
                    <tr
                      key={row.arm}
                      className={
                        row.highlight
                          ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                          : 'align-top'
                      }
                    >
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.arm}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.coverage}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.pushback}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.wilsonCi}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.rollover}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {row.specificity}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.kappa}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[14px]">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>false-premise-selectivity-64.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Session 3 Causal Memory Write-Back Poisoning */}
        <div id="writeback" className="mt-10 scroll-mt-32">
          <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('writebackHeading')}
          </h3>
          <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('writebackLead')}
          </p>

          <div className="mt-5">
            <HorizontalScrollStrip
              ariaLabel={t('writebackAriaLabel')}
              scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
            >
              <table className="w-full min-w-[780px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('costColConfig')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColBranch')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColTruth')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColPoisoned')}</th>
                    <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('writebackColCallbacks')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {WRITEBACK_EVAL_ROWS.map((row) => (
                    <tr
                      key={row.system}
                      className={
                        row.highlight
                          ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                          : 'align-top'
                      }
                    >
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.system}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.branches}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                        {row.truth}
                      </td>
                      <td
                        className={`px-4 py-3.5 font-bold whitespace-nowrap ${
                          row.highlight
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[var(--color-text-primary)]'
                        }`}
                      >
                        {row.poisoned}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {row.callbacks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScrollStrip>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px]">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>writeback-session3-causal.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110"
              >
                <span>cross-library-premise-guard.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={`${prefix}/anti-gaslighting/#cost`}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('writebackCostLink')}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-7 rounded-2xl border border-amber-500/35 bg-amber-500/[0.06] dark:bg-amber-400/[0.06] p-6">
          <div className="flex items-center gap-2.5 text-[17px] font-bold text-[var(--color-text-primary)]">
            <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span>{t('limitsHeading')}</span>
          </div>
          <ul className="mt-3 space-y-2.5 text-[15.5px] leading-relaxed text-[var(--color-text-secondary)] list-disc pl-5">
            <li>{t('limitsItem1')}</li>
            <li>{t('limitsItem2')}</li>
            <li>{t('limitsItem3')}</li>
          </ul>
        </div>
      </section>
    </>
  );

  const memoryPanel = (
    <>
      {/* Memory Suite Section 1: Competitor Comparison & Pareto Scatter */}
      <section
        id="competitors"
        className="mx-auto max-w-5xl scroll-mt-32 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('competitorsHeading')}
        </h2>
        <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
          {t('competitorsLead')}
        </p>

        <figure className="mx-auto mt-8 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
          <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
            <ThemedBlogVisual
              src="/blog/visuals/longmemeval-pareto-scatter.svg"
              width={760}
              height={530}
              loading="lazy"
              alt={t('visualParetoAlt')}
              className="h-auto w-full rounded-xl"
            />
          </div>
          <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">{t('visualParetoCaptionTitle')}</strong>{' '}
            {t('visualParetoCaptionBody')}
          </figcaption>
        </figure>

        <div className="mt-8">
          <HorizontalScrollStrip
            ariaLabel="Unseen LongMemEval-S framework comparison table"
            scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
          >
            <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('compColFramework')}</th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('compColAccuracy')}</th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('compColCi')}</th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('compColLatency')}</th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('compColCost')}</th>
                  <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('compColSummary')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {COMPETITOR_LME_ROWS.map((row) => (
                  <tr
                    key={row.system}
                    className={
                      row.highlight
                        ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                        : 'align-top'
                    }
                  >
                    <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                      {row.system}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-bold text-[var(--color-text-primary)]">{row.accuracy}</span>{' '}
                      <span className="text-[14px] text-[var(--color-text-secondary)]">({row.cases})</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                      {row.wilsonCi}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                      {row.latency}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                      {row.costPerCase}
                    </td>
                    <td className="px-4 py-3.5 text-[14.5px] text-[var(--color-text-secondary)]">
                      {t(row.summaryKey)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </HorizontalScrollStrip>
          <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('compCostFootnote')}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[14px]">
            <a
              href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
            >
              <span>longmemeval-s-unseen-vendor-head2head.json</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <figure className="mx-auto mt-9 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-xl">
          <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
            <ThemedBlogVisual
              src="/blog/visuals/longmemeval-speed-race.svg"
              width={960}
              height={480}
              loading="lazy"
              alt={t('visualSpeedRaceAlt')}
              className="h-auto w-full rounded-xl"
            />
          </div>
          <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">{t('visualSpeedRaceCaptionTitle')}</strong>{' '}
            {t('visualSpeedRaceCaptionBody')}
          </figcaption>
        </figure>

        <figure className="mx-auto mt-9 max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-xl">
          <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
            <ThemedBlogVisual
              src="/blog/visuals/competitor-architecture-map.svg"
              width={760}
              height={480}
              loading="lazy"
              alt={t('visualArchMapAlt')}
              className="h-auto w-full rounded-xl"
            />
          </div>
          <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">{t('visualArchMapCaptionTitle')}</strong>{' '}
            {t('visualArchMapCaptionBody')}
          </figcaption>
        </figure>

        <div className="mt-7 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6">
          <div className="flex items-center gap-2.5 text-[18px] font-bold text-[var(--color-text-primary)]">
            <Sparkles className="h-5 w-5 text-[var(--color-text-link)] shrink-0" aria-hidden="true" />
            <span>{t('archDistinctionTitle')}</span>
          </div>
          <p className="mt-2.5 text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('archDistinctionBody')}
          </p>
        </div>
      </section>

      {/* Memory Suite Section 2: Bounded 500-Session Recall & Paraphrase Gap */}
      <section
        id="memory"
        className="scroll-mt-32 border-y border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('memoryHeading')}
          </h2>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('memoryLead')}
          </p>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
              <div className="brand-gradient-text text-2xl font-extrabold">93.3% (28/30)</div>
              <div className="mt-1 text-[16px] font-bold text-[var(--color-text-primary)]">{t('memoryCard1Title')}</div>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">{t('memoryCard1Body')}</p>
            </div>
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
              <div className="brand-gradient-text text-2xl font-extrabold">4.65× Faster</div>
              <div className="mt-1 text-[16px] font-bold text-[var(--color-text-primary)]">{t('memoryCard2Title')}</div>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">{t('memoryCard2Body')}</p>
            </div>
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5">
              <div className="brand-gradient-text text-2xl font-extrabold">+35.4 / +50 pts</div>
              <div className="mt-1 text-[16px] font-bold text-[var(--color-text-primary)]">{t('memoryCard3Title')}</div>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">{t('memoryCard3Body')}</p>
            </div>
          </div>

          {/* Full N = 500 LongMemEval-S Evaluation Breakdown */}
          <div className="mt-10">
            <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
              {t('lme500Heading')}
            </h3>
            <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('lme500Lead')}
            </p>

            <div className="mt-5">
              <HorizontalScrollStrip
                ariaLabel={t('lme500TableAria')}
                scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
              >
                <table className="w-full min-w-[860px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('lme500ColSystem')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('lme500ColAccuracy')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('compColCi')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('lme500ColCost')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('lme500ColLatency')}</th>
                      <th className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{t('lme500ColProfile')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {FULL_LME500_ROWS.map((row) => (
                      <tr
                        key={row.system}
                        className={
                          row.highlight
                            ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                            : 'align-top'
                        }
                      >
                        <td className="px-4 py-3.5 font-bold text-[var(--color-text-primary)]">
                          {row.system}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-bold text-[var(--color-text-primary)]">{row.accuracy}</span>{' '}
                          <span className="text-[14px] text-[var(--color-text-secondary)]">({row.cases})</span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                          {row.wilsonCi}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                          {row.cost}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[14px] text-[var(--color-text-primary)] whitespace-nowrap">
                          {t(row.latencyKey)}
                        </td>
                        <td className="px-4 py-3.5 text-[14.5px] text-[var(--color-text-secondary)]">
                          {t(row.noteKey)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </HorizontalScrollStrip>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('lme500LatencyFootnote')}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[14px]">
                <a
                  href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  <span>longmemeval-s-n500-single-reader.json</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href="https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                >
                  <span>results/LEADERBOARD.md</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Matched 4-Library LoCoMo Head-to-Head & Judge-FPR Audit (text-embedding-3-small) */}
          <div id="locomo" className="mt-10 scroll-mt-32">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
                  {t('locomoHeading')}
                </h3>
                <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t('locomoLead')}
                </p>
              </div>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 font-mono text-[14px] font-semibold text-cyan-900 dark:text-cyan-300 hover:brightness-110"
              >
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>locomo-vendor-head2head.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-5">
              <HorizontalScrollStrip
                ariaLabel={t('locomoTableAria')}
                scrollClassName="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]"
              >
                <table className="w-full min-w-[860px] table-fixed border-collapse text-left text-[14.5px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)]">
                      <th scope="col" className="w-[19%] break-words px-3 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('locomoColSystem')}</th>
                      <th scope="col" className="w-[12%] break-words px-2.5 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('locomoColAccuracy')}</th>
                      <th scope="col" className="w-[14%] break-words px-2.5 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('compColCi')}</th>
                      <th scope="col" className="w-[13%] break-words px-2.5 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('locomoColIngest')}</th>
                      <th scope="col" className="w-[14%] break-words px-2.5 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('locomoColSpeedCost')}</th>
                      <th scope="col" className="w-[28%] break-words px-3 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('locomoColProfile')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {LOCOMO_VENDOR_ROWS.map((row) => (
                      <tr
                        key={row.id}
                        className={
                          row.highlight
                            ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                            : 'align-top'
                        }
                      >
                        <td className="break-words px-3 py-2.5 font-bold leading-snug text-[var(--color-text-primary)]">
                          {t(row.systemKey)}
                        </td>
                        <td className="break-words px-2.5 py-2.5 tabular-nums">
                          <span className="block font-bold text-[var(--color-text-primary)]">{row.accuracy}</span>
                          <span className="block text-[14px] text-[var(--color-text-secondary)]">({row.cases})</span>
                        </td>
                        <td className="px-2.5 py-2.5 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap tabular-nums">
                          {row.wilsonCi}
                        </td>
                        <td className="[overflow-wrap:anywhere] px-2.5 py-2.5 font-mono text-[14px] leading-snug text-[var(--color-text-primary)] tabular-nums">
                          {t(row.ingestKey)}
                        </td>
                        <td className="[overflow-wrap:anywhere] px-2.5 py-2.5 font-mono text-[14px] leading-snug text-[var(--color-text-primary)] tabular-nums">
                          {t(row.speedCostKey)}
                        </td>
                        <td className="break-words px-3 py-2.5 text-[14px] leading-snug text-[var(--color-text-secondary)]">
                          {t(row.noteKey)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </HorizontalScrollStrip>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('locomoFootnote')}
              </p>
            </div>
          </div>

          <div className="mt-9 space-y-6">
            <figure className="mx-auto max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-xl">
              <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
                <ThemedBlogVisual
                  src="/blog/visuals/memory-recall-journey.svg"
                  width={760}
                  height={360}
                  loading="lazy"
                  alt={t('visualMemoryAlt')}
                  className="h-auto w-full rounded-xl"
                />
              </div>
              <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                <strong className="text-[var(--color-text-primary)]">{t('visualMemoryCaptionTitle')}</strong>{' '}
                {t('visualMemoryCaptionBody')}
              </figcaption>
            </figure>

            <figure className="mx-auto max-w-[792px] overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-xl">
              <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
                <ThemedBlogVisual
                  src="/blog/visuals/persona-paraphrase-gap.svg"
                  width={760}
                  height={340}
                  loading="lazy"
                  alt={t('visualParaphraseAlt')}
                  className="h-auto w-full rounded-xl"
                />
              </div>
              <figcaption className="border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                <strong className="text-[var(--color-text-primary)]">{t('visualParaphraseCaptionTitle')}</strong>{' '}
                {t('visualParaphraseCaptionBody')}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
    </>
  );

  const personasPanel = (
    <>
      {/* Personas Suite Section 1: 3-Tier GMI Production Sizing Ladder */}
      <section
        id="sizing"
        className="scroll-mt-32 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t('sizingHeading')}
            </h2>
            <a
              href={`${prefix}/gmi/`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-500/10 px-3.5 py-2 text-sm font-semibold text-violet-700 dark:text-violet-300 hover:brightness-110 transition-all"
            >
              <Brain className="h-4 w-4" aria-hidden="true" />
              <span>{t('ctaGmiArch')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('sizingLead')}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {SIZING_TIERS.map((tier) => (
              <div
                key={tier.nameKey}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  tier.highlight
                    ? 'border-emerald-500/45 bg-[linear-gradient(160deg,rgba(16,185,129,0.09)_0%,rgba(14,116,144,0.06)_100%)] shadow-lg'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-card)]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[20px] font-bold text-[var(--color-text-primary)]">
                      {t(tier.nameKey)}
                    </h3>
                    <span className="brand-gradient-text text-[17px] font-extrabold tracking-tight">
                      {tier.budget}
                    </span>
                  </div>
                  <p className="mt-3 text-[15px] font-semibold text-[var(--color-text-link)]">
                    {t(tier.stackKey)}
                  </p>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t(tier.detailKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="https://docs.agentos.sh/benchmarks/personas"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)] px-5 py-2.5 text-[15px] font-semibold text-white border border-white/15 hover:brightness-110 transition-all"
            >
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>{t('sizingCtaDocs')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={`${prefix}/blog/ai-persona-continuity-paraphrase-recall-benchmark/`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>{t('ctaPersonaBenchmark')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <span>{t('ctaFrameMethodology')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold font-mono text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>src/benchmarks/persona</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Personas Suite Section 2: Plain-English Metric Glossary */}
      <section
        id="metrics"
        className="mx-auto max-w-5xl scroll-mt-32 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('glossaryHeading')}
        </h2>
        <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
          {t('glossaryLead')}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {GLOSSARY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.titleKey}
                className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-[var(--color-text-link)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-[19px] font-bold text-[var(--color-text-primary)]">
                    {t(card.titleKey)}
                  </h3>
                </div>
                <p className="mt-4 text-[16px] leading-relaxed text-[var(--color-text-primary)]">
                  {t(card.whatKey)}
                </p>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t(card.whyKey)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personas Suite Section 3: Verified Research Papers & Primary Citations */}
      <section
        id="citations"
        className="scroll-mt-32 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t('citationsHeading')}
          </h2>
          <p className="mt-4 max-w-3xl text-[18px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('citationsLead')}
          </p>

          <div id="receipts" className="mt-9 scroll-mt-32">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">
                {t('receiptsSubheading')}
              </h3>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>results/2026-12/README.md</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {DECEMBER_2026_RECEIPTS.map((receipt) => (
                <a
                  key={receipt.href}
                  href={receipt.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 transition-colors hover:border-[var(--color-accent-primary)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[14px] font-semibold text-emerald-700 dark:text-emerald-400">
                      <span className="truncate">{receipt.file}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
                    </div>
                    <h4 className="mt-1.5 text-[16px] font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)]">
                      {'suiteKey' in receipt ? t(receipt.suiteKey) : receipt.suite}
                    </h4>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                      {'summaryKey' in receipt ? t(receipt.summaryKey) : receipt.summary}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <h3 className="mt-11 text-2xl font-bold text-[var(--color-text-primary)]">
            {t('papersSubheading')}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {RESEARCH_PAPERS.map((paper) => (
              <div
                key={paper.href}
                className="flex flex-col justify-between rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5"
              >
                <div>
                  <div className="text-[14px] font-semibold text-[var(--color-text-link)]">
                    {paper.authors}
                  </div>
                  <h4 className="mt-1.5 text-[16.5px] font-bold leading-snug text-[var(--color-text-primary)]">
                    {paper.title}
                  </h4>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-[14.5px] font-semibold">
                  <a
                    href={paper.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
                  >
                    <span>Primary Source</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  {paper.secondaryHref && paper.secondaryLabel && (
                    <a
                      href={paper.secondaryHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                    >
                      <span>{paper.secondaryLabel}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          <h3 className="mt-11 text-2xl font-bold text-[var(--color-text-primary)]">
            {t('reposSubheading')}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {OPEN_SOURCE_PROJECTS.map((project) => (
              <a
                key={project.href}
                href={project.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-4 transition-colors hover:border-[var(--color-accent-primary)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[15px] font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-link)]">
                    <span className="truncate">{project.name}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="mt-1.5 text-[14px] leading-snug text-[var(--color-text-secondary)]">
                    {project.role}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-[14px] font-medium text-[var(--color-text-link)]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Verified source</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* Hero & Executive Summary */}
      <section className="relative border-b border-[var(--color-border-subtle)] pt-24 pb-12 sm:pt-28 sm:pb-14">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(14,116,144,0.16) 0%, rgba(109,40,217,0.10) 48%, transparent 78%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-[54px] leading-[1.08]">
            {t('heroTitle')}
          </h1>
          <p className="mt-5 max-w-3xl text-[18px] sm:text-[19px] leading-[1.68] text-[var(--color-text-secondary)]">
            {t('heroLead')}
          </p>

          {/* Single-row Action Strip with L/R arrows on overflow */}
          <div className="mt-7">
            <HorizontalScrollStrip ariaLabel="Evaluation repository and docs links" scrollClassName="pb-1">
              <div className="flex flex-nowrap items-center gap-3">
                <a
                  href="https://github.com/framerslab/agentos-bench"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)] px-5 py-2.5 text-[15px] font-semibold text-white border border-white/15 shadow-[0_4px_18px_rgba(109,40,217,0.30)] hover:brightness-110 transition-all"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ctaBenchRepo')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/anti-gaslighting/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-emerald-400 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                  <span>{t('ctaWhatIsGaslighting')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/blog/active-false-premise-contradiction-guardrail-agentos/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaWhyGaslightingHappens')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/blog/open-anti-gaslighting-benchmark-ai-agents/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <FlaskConical className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaOpenGaslightingBenchmark')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/blog/ai-persona-continuity-paraphrase-recall-benchmark/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaPersonaBenchmark')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/gmi/`}
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <Brain className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaGmiArch')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://docs.agentos.sh/benchmarks"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
                >
                  <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('ctaDocs')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </HorizontalScrollStrip>
          </div>

          {/* 4 Headline Metric Cards */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HEADLINE_METRICS.map((item) => (
              <div
                key={item.labelKey}
                className="flex flex-col justify-between rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5"
              >
                <div>
                  <div className="brand-gradient-text text-2xl font-extrabold tracking-tight">
                    {item.value}
                  </div>
                  <div className="mt-1.5 text-[16px] font-bold text-[var(--color-text-primary)]">
                    {t(item.labelKey)}
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t(item.detailKey)}
                  </p>
                </div>
                <div className="mt-4 flex flex-col gap-1.5 pt-2 border-t border-[var(--color-border-subtle)]/70">
                  <a
                    href={`${prefix}${item.primaryLinkPath}`}
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t(item.primaryLinkKey)}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  {item.secondaryLinkPath && item.secondaryLinkKey && (
                    <a
                      href={`${prefix}${item.secondaryLinkPath}`}
                      className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                    >
                      <span>{t(item.secondaryLinkKey)}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Two Open-Source Benchmark Suites We Built */}
          <div className="mt-8 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
                {t('openSuitesHeading')}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[14px]">
                <a
                  href="https://github.com/framerslab/agentos-bench"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>framerslab/agentos-bench</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href="https://docs.agentos.sh/benchmarks"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                >
                  <span>docs.agentos.sh/benchmarks</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
            <p className="mt-2 max-w-3xl text-[15.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('openSuitesLead')}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Suite 1: Anti-Gaslighting & Memory Poisoning */}
              <div className="flex flex-col justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/[0.05] dark:bg-emerald-400/[0.06] p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <h3 className="text-[16px] font-bold text-[var(--color-text-primary)]">
                      {t('openSuite1Title')}
                    </h3>
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t('openSuite1Body')}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--color-border-subtle)]/70 pt-3 text-[14px] font-semibold">
                  <a
                    href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/writeback"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaHarnessSource')}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaResultsJson')}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href={`${prefix}/blog/open-anti-gaslighting-benchmark-ai-agents/`}
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaEngineeringGuide')}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href="https://frame.dev/blog/designing-blind-benchmarks-for-false-premise-memory-poisoning"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaResearchStudy')}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Suite 2: Multi-Session Persona Continuity & Paraphrase Recall */}
              <div className="flex flex-col justify-between rounded-xl border border-violet-500/35 bg-violet-500/[0.05] dark:bg-violet-400/[0.06] p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                    <h3 className="text-[16px] font-bold text-[var(--color-text-primary)]">
                      {t('openSuite2Title')}
                    </h3>
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t('openSuite2Body')}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--color-border-subtle)]/70 pt-3 text-[14px] font-semibold">
                  <a
                    href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaHarnessSource')}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaResultsJson')}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href={`${prefix}/blog/ai-persona-continuity-paraphrase-recall-benchmark/`}
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaEngineeringGuide')}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href="https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{t('ctaResearchStudy')}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Sibling Section: Standard Academic Memory Benchmarks */}
          <div className="mt-5 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[var(--color-text-primary)] sm:text-xl">
                {t('academicSuitesTitle')}
              </h2>
            </div>
            <p className="mt-2 max-w-4xl text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('academicSuitesBody')}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] font-semibold">
              <a
                href={`${prefix}/blog/four-agent-memory-systems-unseen-longmemeval/`}
                className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('ctaFourSystemStudy')}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('ctaResultsJson')}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href="#locomo"
                className="inline-flex items-center gap-1.5 text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('ctaLocomoReceipt')}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/longmemeval"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('ctaHarnessSource')}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href="https://docs.agentos.sh/benchmarks"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
              >
                <span>{t('ctaDocs')}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Leading 3-Panel Flagship Executive Comparison Visual */}
          <figure className="mt-8 overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
            <div className="bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 sm:p-4">
              <ThemedBlogVisual
                src="/blog/visuals/agentos-flagship-comparison.svg"
                width={1120}
                height={640}
                alt={t('flagshipAlt')}
                className="h-auto w-full rounded-xl"
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] px-5 py-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
              <div>
                <strong className="text-[var(--color-text-primary)]">{t('flagshipCaptionTitle')}</strong>{' '}
                {t('flagshipCaptionBody')}
              </div>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 font-mono text-sm font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>results/2026-12/README.md</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </figcaption>
          </figure>

          {/* Forthcoming 2027 Research Paper Callout */}
          <div className="mt-8 rounded-2xl border border-violet-500/35 dark:border-cyan-400/30 bg-[linear-gradient(135deg,rgba(109,40,217,0.10)_0%,rgba(14,116,144,0.08)_100%)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[14px] font-bold uppercase tracking-wider text-[var(--color-text-link)]">
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>{t('paperBadge')}</span>
              </div>
              <span className="rounded-full border border-violet-400/40 dark:border-cyan-400/40 bg-violet-500/15 dark:bg-cyan-400/15 px-3 py-1 text-[14px] font-semibold text-[var(--color-text-primary)]">
                {t('paperTag')}
              </span>
            </div>
            <h2 className="mt-3 text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
              {t('paperTitle')}
            </h2>
            <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('paperSummary')}
            </p>
          </div>
        </div>
      </section>

      {/* Focused 3-Suite Tab Switcher */}
      <EvalsSuiteTabs
        locale={locale}
        tabGuardrailLabel={t('suiteTabGuardrail')}
        tabMemoryLabel={t('suiteTabMemory')}
        tabPersonasLabel={t('suiteTabPersonas')}
        tabAllLabel={t('suiteTabAll')}
        ariaLabel={t('suiteTablistAria')}
        guardrailPanel={guardrailPanel}
        memoryPanel={memoryPanel}
        personasPanel={personasPanel}
      />

      <CTASection />
    </div>
  );
}
