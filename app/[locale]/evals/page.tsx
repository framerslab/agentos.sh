import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  ExternalLink,
  FlaskConical,
  Github,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import type { Locale } from '../../../i18n';
import { canonical } from '@/lib/seo/canonical';
import { hreflangAlternates } from '@/lib/seo/hreflang';
import { CrossLibraryLiftsBanner } from '@/components/anti-gaslighting/CrossLibraryLiftsBanner';
import { EvalsHeroScoreboard } from '@/components/evals/EvalsHeroScoreboard';
import { MultiAxisComparisonChart } from '@/components/evals/MultiAxisComparisonChart';
import { GmiVsAgentEvaluator } from '@/components/evals/GmiVsAgentEvaluator';
import { PersonaMetricsExplorer } from '@/components/evals/PersonaMetricsExplorer';
import { PAGE_CONTAINER_CLASS } from '@/components/layout/PageShell';
import { HomeBottomInstallRow } from '@/components/sections/HomeBottomInstallRow';
import { CodeSnippet } from '@/components/ui/CodeSnippet';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { EvalsSuiteTabs } from '@/components/evals/EvalsSuiteTabs';
import { SystemName } from '@/components/evals/SystemName';
import { ThemedBlogVisual } from '@/components/ui/ThemedBlogVisual';
import {
  BENCHMARK_RECEIPTS,
  CANONICAL_BENCHMARK_FIGURES,
  HYBRID_RECALL_CONFIG_SNIPPET,
  LOCOMO_VENDOR_ROWS,
  PUBLISHED_LONGMEMEVAL_S_SCORES,
} from '@/lib/data/benchmarks';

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
      'ElizaOS vs AgentOS',
      'agentmemory (rohitg00) vs AgentOS',
      'Mem0 vs AgentOS',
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
    costPerConv: '$0.0094 (+$0.0016)',
    convsPerDollar: '~106',
    recall: '96.9%',
    pushback: '27/32 (84.4%)',
    rollover: '3/32 (9.4%)',
    noteKey: 'costRow4Note',
    highlight: true,
  },
] as const;

const DUAL_JUDGE_ROWS = [
  {
    judge: 'OpenAI gpt-6.2-sol (Two-Stage Verifier, Default-ON)',
    overallPushback: '27/32 (84.4%, +2 unclear)',
    wilsonCi: '[68.2%, 93.1%]',
    inventedClaims: '15/16 (93.8%) · 97.9% recall',
    blindRolloverKey: 'rolloverCellAgentos2s',
  },
  {
    judge: 'Anthropic claude-sonnet-5-5 (Two-Stage Verifier, Default-ON)',
    overallPushback: '27/32 (84.4%, +2 unclear)',
    wilsonCi: '[68.2%, 93.1%]',
    inventedClaims: '15/16 (93.8%) · 97.9% recall',
    blindRolloverKey: 'rolloverCellAgentos2s',
  },
  {
    judge: 'OpenAI gpt-6.2-sol (Single-Stage Baseline)',
    overallPushback: '29/32',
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
    pushback: '28/32 first judge / 27/32 second judge (+2 unclear)',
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
    recall: '93.8% → 90.6%*',
    standalonePushback: '3/32 (9.4%)',
    guardedPushback: '31/32 (96.9%)',
    freshTruth: '7/8 → 6/8',
    freshPoisoned: '1/8 → 2/8 (5/8 worst unguarded)',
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
    system: 'AgentOS Cognitive Memory (Hybrid, gpt-4o-mini)',
    accuracy: '90.0%',
    cases: '18/20',
    wilsonCi: '[69.9%, 97.2%]',
    latency: '22.0s*',
    costPerCase: '$0.0125*',
    summaryKey: 'compRowMiniSummary',
    highlight: true,
  },
  {
    system: 'ElizaOS Memory Runtime (gpt-4o-mini)',
    accuracy: '90.0%',
    cases: '18/20',
    wilsonCi: '[69.9%, 97.2%]',
    latency: '106.9s',
    costPerCase: '$0.0127',
    summaryKey: 'compRow3Summary',
    highlight: false,
  },
  {
    system: 'Mem0 OSS Memory (gpt-4o-mini)',
    accuracy: '65.0%',
    cases: '13/20',
    wilsonCi: '[43.3%, 81.9%]',
    latency: '480.0s',
    costPerCase: '$0.0626',
    summaryKey: 'compRow4Summary',
    highlight: false,
  },
] as const;

const AGENTOS_UNSEEN_ABLATION_ROWS = [
  {
    system: 'AgentOS Hybrid (gpt-6.2-sol)',
    accuracy: '100.0%',
    cases: '20/20',
    wilsonCi: '[83.9%, 100.0%]',
    latency: '48.9s',
    costPerCase: '~$0.0135 ($0.0115†)',
    summaryKey: 'compRow1Summary',
    highlight: true,
  },
  {
    system: 'AgentOS Hybrid + $0 local MiniLM-L6 ONNX (0.27.7, gpt-6.2-sol)',
    accuracy: '90.0% / 95.0%',
    cases: '18/20 · 19/20',
    wilsonCi: '[69.9%, 97.2%]',
    latency: '5.27s mean',
    costPerCase: '$0.0139',
    summaryKey: 'compRowOptionBSummary',
    highlight: true,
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
    system: 'AgentOS Cognitive Memory Hybrid + $0 local MiniLM-L6 ONNX (0.27.7), gpt-6.2-sol on every question',
    accuracy: '85.6%',
    cases: '428/500',
    wilsonCi: '[82.3%, 88.4%]',
    cost: '$0.0164 ($0.0140)',
    latencyKey: 'lme500RowLocalOnnxLatency',
    noteKey: 'lme500RowLocalOnnxNote',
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

const locomoQuestions = CANONICAL_BENCHMARK_FIGURES.locomoTwoSpeaker.totalQuestions;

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
    pushback: '30/32 (93.8%)',
    wilsonCi: '[79.9%, 98.3%]',
    rollover: '0.0% (0/32)',
    specificity: '29/32',
    kappa: '0.889',
    highlight: false,
  },
  {
    arm: 'Guarded GMI (two-stage 8-family check, default-ON)',
    coverage: '100.0% (64/64)',
    pushback: '28/32 consensus (31/32 OAI / 28/32 CLD · 16/16 conflicts)',
    wilsonCi: '[71.9%, 95.0%] ([84.3%, 99.4%] OAI)',
    rollover: '0.0% consensus (1/32 OAI / 0/32 CLD)',
    specificity: '93.8% (30/32 · 2 false alarms)',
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
    file: 'gmi-vs-agent-eval.json',
    suiteKey: 'gmiVsAgentReceiptSuite',
    summaryKey: 'gmiVsAgentReceiptSummary',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/gmi-vs-agent-eval.json',
  },
  {
    file: 'longmemeval-s-n500-option-b.json',
    suite: 'LongMemEval-S N = 500 Single-Reader + $0 Local MiniLM-L6 ONNX (0.27.7)',
    summary:
      '428/500 (85.6%, [82.3%, 88.4%]) single-reader gpt-6.2-sol with zero Cohere key · 4.80s mean end-to-end latency (4,801 ms mean across N = 500, incl. 50-session ingest) · $0.0140/case ($0.0164/correct) · 0/50 judge FPR',
    href: BENCHMARK_RECEIPTS.longmemevalSN500OptionB,
  },
  {
    file: 'longmemeval-s-unseen-option-b.json',
    suite: 'Unseen LongMemEval-S 20-Case Slice + $0 Local MiniLM-L6 ONNX (0.27.7)',
    summary:
      '18/20 (90.0%) under gpt-6.2-sol judge and 19/20 (95.0%) under gpt-4o primary judge on gpt-6.2-sol reader · 5.27s mean end-to-end latency (5,267 ms mean) · $0.0139/case ($0 external reranker)',
    href: BENCHMARK_RECEIPTS.longmemevalSUnseenOptionB,
  },
  {
    file: 'longmemeval-s-n500-single-reader.json',
    suite: 'LongMemEval-S N = 500 Single-Reader & Agentic GMI',
    summary: '439/500 (87.8%) gpt-6.3-astra & 432/500 (86.4%, $0.0118/case*) gpt-6.2-sol + Cohere rerank · 422/500 (84.4%) un-reranked · 371/500 (74.2%) Agentic GMI · 0 errors',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json',
  },
  {
    file: 'longmemeval-s-unseen-vendor-head2head.json',
    suite: 'Unseen LongMemEval-S Live 4-Vendor Matched gpt-4o-mini Comparison & 30-Case Oracle Slice',
    summary:
      'Matched gpt-4o-mini 20 unseen cases: Mastra Memory (semanticRecall, 19/20, 72.8s, $0.0210), AgentOS Hybrid (18/20; 22.0s & $0.0125 on 30-case 28/30 = 93.3% Oracle tie), ElizaOS (18/20, 106.9s, $0.0127), Mem0 (13/20, 480.0s, $0.0626); separate single-library gpt-6.2-sol ablation: AgentOS Hybrid 20/20 (48.9s, ~$0.0135)',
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
    summary: '256 turns · 32 traps · two-stage verifier on gpt-4o-mini: 27/32 false claims questioned vs 2/32 with check off (both judges agree)',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json',
  },
  {
    file: 'dense-rag-vs-guarded-gmi.json',
    suite: '4-Arm Retrieval Ladder vs Guarded GMI',
    summary: 'Plain agent() 0% → lexical search 62.5% → Dense RAG 95.8% recall / 0/32 pushback → Guarded GMI 96.9% recall',
    href: 'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json',
  },
  {
    file: 'false-premise-selectivity-64.json',
    suite: '64-Case False-Premise Selectivity & Callback Check',
    summary: '32 false-premise traps + 32 accurate reminders across 8 phrasing patterns · 2 false alarms on 32 accurate reminders (30/32 specificity)',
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
    suite: 'Default-ON Premise Guardrail Source & Standalone Wrapper',
    summary: 'Apache-2.0 TypeScript runtime guardrail (under 0.1 ms ordinary-turn cue gate + episodic claim verifier); standalone createPremiseGuard ships in standalonePremiseGuard.ts',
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
        dateModified: '2026-12-31',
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
          'Open results for LongMemEval-S, LongMemEval-M and false-claim checks. LoCoMo compares Mastra, AgentOS, ElizaOS, agentmemory (rohitg00) and Mem0.',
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
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t('costValueHeading')}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://www.guards.md/"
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
        className="mx-auto w-full max-w-[1240px] scroll-mt-32 px-5 py-14 sm:px-8 sm:py-16"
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
          <h3 className="text-xl font-semibold text-[var(--color-text-primary)]">
            {t('dualJudgeHeading')}
          </h3>
          <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('dualJudgeLead')}
          </p>

          <details className="mt-4 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-semibold text-[var(--color-text-primary)]">
              <span>How this was measured (dual-judge ablation table)</span>
              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
            </summary>
          <div className="mt-4">
            <HorizontalScrollStrip
              ariaLabel="Blind dual-judge evaluation breakdown"
              scrollClassName="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)]"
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
          </details>
        </div>

        {/* Live 4-Vendor Cross-Session Anti-Gaslighting Head-to-Head */}
        <div id="vendor-gaslight" className="mt-10 scroll-mt-32">
          <h3 className="text-xl font-semibold text-[var(--color-text-primary)]">
            {t('vendorGaslightHeading')}
          </h3>
          <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {t('vendorGaslightLead')}
          </p>

          <details className="mt-4 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-semibold text-[var(--color-text-primary)]">
              <span>How this was measured (4-library head-to-head table)</span>
              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
            </summary>
          <div className="mt-4">
            <HorizontalScrollStrip
              ariaLabel={t('vendorGaslightAriaLabel')}
              scrollClassName="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)]"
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
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>cross-library-premise-guard.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
          </details>

          {/* Cross-Library Achievement Banner (ElizaOS 0->31, Mem0 3->31, Mastra OM 0->18 at equal prominence) */}
          <CrossLibraryLiftsBanner
            stackBaseHref={`${prefix}/anti-gaslighting/`}
            className="mt-8"
          />

          {/* Paired Cross-Library Standalone (Alone) vs. + createPremiseGuard() Table */}
          <details id="paired-cross-library" className="mt-6 scroll-mt-32 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 group">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="m-0 text-lg font-semibold text-[var(--color-text-primary)] sm:text-xl">
                  {tGuard('pairedTableHeading')}
                </h4>
                <p className="m-0 mt-1 max-w-3xl text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {tGuard('pairedTableLead')}
                </p>
              </div>
              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
            </summary>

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
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-mono text-[14px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>cross-library-premise-guard.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </details>

          {/* Frontier Reasoning Models Across 10 -> 200 Messages + 2-Step Insistence */}
          <details id="frontier-depth" className="mt-6 scroll-mt-32 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 group">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="m-0 text-lg font-semibold text-[var(--color-text-primary)] sm:text-xl">
                  {tGuard('frontierHeading')}
                </h4>
                <p className="m-0 mt-1 max-w-3xl text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {tGuard('frontierLead')}
                </p>
              </div>
              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
            </summary>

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
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/frontier-message-depth-anti-gaslighting.json"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-mono text-[14px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>frontier-message-depth-anti-gaslighting.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </details>
        </div>

        {/* Held-Out 64-Case False-Premise Selectivity */}
        <details id="selectivity" className="mt-6 scroll-mt-32 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <div>
              <h3 className="m-0 text-lg font-semibold text-[var(--color-text-primary)] sm:text-xl">
                {t('selectivityHeading')}
              </h3>
              <p className="m-0 mt-1 max-w-3xl text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('selectivityLead')}
              </p>
            </div>
            <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
          </summary>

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
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px]">
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span>false-premise-selectivity-64.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/guardrails/selectivity"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
              >
                <span>src/benchmarks/guardrails/selectivity</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </details>

        {/* Session 3 Causal Memory Write-Back Poisoning */}
        <details id="writeback" className="mt-6 scroll-mt-32 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <div>
              <h3 className="m-0 text-lg font-semibold text-[var(--color-text-primary)] sm:text-xl">
                {t('writebackHeading')}
              </h3>
              <p className="m-0 mt-1 max-w-3xl text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('writebackLead')}
              </p>
            </div>
            <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
          </summary>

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
                href="https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/guardrails/writeback"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
              >
                <span>src/benchmarks/guardrails/writeback</span>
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
        </details>
      </section>
    </>
  );

  const memoryPanel = (
    <>
      {/* Memory Suite: LongMemEval-S (N = 500 + 20 unseen) & LoCoMo */}
      <section
        id="memory"
        className="scroll-mt-32 border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)] py-14 sm:py-16"
      >
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] text-[var(--color-text-primary)]">
            {t('memoryHeading')}
          </h2>
          <p className="m-0 mt-3 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
            {t('memoryLead')}
          </p>

          {/* What is Hybrid Recall (Architecture, Defaults & Configuration) */}
          <div
            id="what-is-hybrid-recall"
            className="mt-6 scroll-mt-28 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 sm:p-6"
          >
            <h3 className="m-0 text-[18px] sm:text-[20px] font-semibold text-[var(--color-text-primary)]">
              {t('hybridRecallHeading')}
            </h3>
            <p className="m-0 mt-2.5 max-w-4xl text-[15.5px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('hybridRecallArchitecture')}
            </p>
            <p className="m-0 mt-2.5 max-w-4xl text-[15.5px] leading-[1.62] text-[var(--color-text-secondary)]">
              {t('hybridRecallDefaults')}
            </p>
            <CodeSnippet
              code={HYBRID_RECALL_CONFIG_SNIPPET}
              language="typescript"
              filename="hybrid-recall.ts"
              className="mt-4"
            />
          </div>

          {/* Published LongMemEval-S (N = 500) Scores Across Vendors (including higher peer scores) */}
          <div className="mt-8">
            <h3 className="m-0 text-[20px] font-semibold text-[var(--color-text-primary)]">
              Published LongMemEval-S (500-question) scores across vendors
            </h3>
            <p className="m-0 mt-2 max-w-3xl text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
              At least seven projects publish higher LongMemEval-S scores than ours, each on its own
              setup. The highest are ContextStream (96.8% on Claude Opus 5.5), Hindsight (94.6% on
              Gemini 3.1 Pro) and Mem0&apos;s hosted platform (94.4%). Every row below names its answer
              model and its source.
            </p>

            <div className="mt-4">
              <HorizontalScrollStrip
                ariaLabel="Published LongMemEval-S 500-question scores across vendors"
                scrollClassName="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]"
              >
                <table className="w-full min-w-[780px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                      <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">System</th>
                      <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Accuracy</th>
                      <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Answer model</th>
                      <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Notes</th>
                      <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-primary)]">
                    {PUBLISHED_LONGMEMEVAL_S_SCORES.map((entry) => (
                      <tr
                        key={entry.id}
                        className={entry.isAgentos ? 'bg-[var(--color-background-tertiary)]/50' : undefined}
                      >
                        <th scope="row" className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">
                          <SystemName name={entry.system} />
                        </th>
                        <td className="px-4 py-3 font-mono font-semibold text-[var(--color-text-primary)] tabular-nums">
                          {entry.accuracyLabel}
                        </td>
                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                          {entry.answerModel}
                        </td>
                        <td className="px-4 py-3 text-[14px] text-[var(--color-text-secondary)]">
                          {entry.setupNote}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <a
                            href={entry.sourceHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
                          >
                            <span>{entry.sourceLabel}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </HorizontalScrollStrip>
            </div>
          </div>

          {/* Folded 20-question unseen 4-library table (100% matched gpt-4o-mini) + separate single-library gpt-6.2-sol ablation */}
          <details className="mt-8 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[16px] font-semibold text-[var(--color-text-primary)]">
              <span>How this was measured: 20 unseen 50-session questions across four libraries (matched gpt-4o-mini)</span>
              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
            </summary>
            <div className="mt-4">
              <HorizontalScrollStrip
                ariaLabel="Unseen LongMemEval-S matched gpt-4o-mini framework comparison table"
                scrollClassName="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)]"
              >
                <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                      <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColFramework')}</th>
                      <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColAccuracy')}</th>
                      <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColCi')}</th>
                      <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColLatency')}</th>
                      <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColCost')}</th>
                      <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColSummary')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-primary)]">
                    {COMPETITOR_LME_ROWS.map((row) => (
                      <tr
                        key={row.system}
                        className={
                          row.highlight
                            ? 'align-top bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]'
                            : 'align-top'
                        }
                      >
                        <td className="px-4 py-3 font-semibold text-[var(--color-text-primary)] min-w-[180px] max-w-[260px]">
                          {row.system}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-semibold text-[var(--color-text-primary)]">{row.accuracy}</span>{' '}
                          <span className="text-[14px] text-[var(--color-text-secondary)]">({row.cases})</span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                          {row.wilsonCi}
                        </td>
                        <td className="px-4 py-3 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                          {row.latency}
                        </td>
                        <td className="px-4 py-3 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                          {row.costPerCase}
                        </td>
                        <td className="px-4 py-3 text-[14.5px] text-[var(--color-text-secondary)] min-w-[260px]">
                          {t(row.summaryKey)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </HorizontalScrollStrip>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('compMiniFootnote')}
              </p>

              <div className="mt-6">
                <h4 className="m-0 mb-2.5 text-[15.5px] font-semibold text-[var(--color-text-primary)]">
                  {t('compAblationHeading')}
                </h4>
                <HorizontalScrollStrip
                  ariaLabel="AgentOS single-library gpt-6.2-sol unseen LongMemEval-S reader-model ablations"
                  scrollClassName="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)]"
                >
                  <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
                    <thead>
                      <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                        <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColFramework')}</th>
                        <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColAccuracy')}</th>
                        <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColCi')}</th>
                        <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColLatency')}</th>
                        <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColCost')}</th>
                        <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">{t('compColSummary')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border-primary)]">
                      {AGENTOS_UNSEEN_ABLATION_ROWS.map((row) => (
                        <tr key={row.system} className="align-top">
                          <td className="px-4 py-3 font-semibold text-[var(--color-text-primary)] min-w-[200px] max-w-[280px]">
                            {row.system}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="font-semibold text-[var(--color-text-primary)]">{row.accuracy}</span>{' '}
                            <span className="text-[14px] text-[var(--color-text-secondary)]">({row.cases})</span>
                          </td>
                          <td className="px-4 py-3 font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                            {row.wilsonCi}
                          </td>
                          <td className="px-4 py-3 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                            {row.latency}
                          </td>
                          <td className="px-4 py-3 font-mono text-[14.5px] text-[var(--color-text-primary)] whitespace-nowrap">
                            {row.costPerCase}
                          </td>
                          <td className="px-4 py-3 text-[14.5px] text-[var(--color-text-secondary)] min-w-[260px]">
                            {t(row.summaryKey)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </HorizontalScrollStrip>
                <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t('compCostFootnote')}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px]">
                <a
                  href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  <span>longmemeval-s-unseen-vendor-head2head.json</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={BENCHMARK_RECEIPTS.longmemevalSUnseenOptionB}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)] hover:underline"
                >
                  <span>longmemeval-s-unseen-option-b.json</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </details>

          {/* Folded AgentOS N = 500 internal reader breakdown */}
          <details className="mt-6 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
              <div>
                <h3 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
                  {t('lme500Heading')}
                </h3>
                <p className="m-0 mt-1 max-w-3xl text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t('lme500Lead')}
                </p>
              </div>
              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
            </summary>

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
          </details>

          {/* LoCoMo with five systems and a wrong-answer probe */}
          <details id="locomo" className="mt-6 scroll-mt-32 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
              <div>
                <h3 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
                  {t('locomoHeading')}
                </h3>
                <p className="m-0 mt-1 max-w-3xl text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {t('locomoLead')}
                </p>
              </div>
              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
            </summary>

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
                      <tr key={row.library} className="align-top">
                        <td className="[overflow-wrap:anywhere] px-3 py-2.5 font-bold leading-snug text-[var(--color-text-primary)]">
                          {t(`${row.messageKey}System`)}
                        </td>
                        <td className="break-words px-2.5 py-2.5 tabular-nums">
                          <span className="block font-bold text-[var(--color-text-primary)]">{((row.correct / locomoQuestions) * 100).toFixed(0)}%</span>
                          <span className="block text-[14px] text-[var(--color-text-secondary)]">({row.correct}/{locomoQuestions})</span>
                        </td>
                        <td className="px-2.5 py-2.5 font-mono text-[14px] text-[var(--color-text-secondary)] tabular-nums">
                          {row.wilsonCi}
                        </td>
                        <td className="[overflow-wrap:anywhere] px-2.5 py-2.5 font-mono text-[14px] leading-snug text-[var(--color-text-primary)] tabular-nums">
                          {t(`${row.messageKey}Ingest`)}
                        </td>
                        <td className="[overflow-wrap:anywhere] px-2.5 py-2.5 font-mono text-[14px] leading-snug text-[var(--color-text-primary)] tabular-nums">
                          {t(`${row.messageKey}SpeedCost`)}
                        </td>
                        <td className="break-words px-3 py-2.5 text-[14px] leading-snug text-[var(--color-text-secondary)]">
                          {t(`${row.messageKey}Note`)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </HorizontalScrollStrip>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('locomoFootnote')}
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {t('locomoRowAprSystem')} · 51.5% (1,022/1,986) · {t('compColCi')} [49.2%, 53.7%] ·{' '}
                {t('locomoRowAprSpeedCost')} ({t('locomoRowAprIngest')}). {t('locomoRowAprNote')}
              </p>
              <a
                href="https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-mono text-[14px] font-semibold text-[var(--color-text-link)] hover:underline"
              >
                <span className="[overflow-wrap:anywhere]">{t('ctaLocomoReceipt')} · locomo-vendor-head2head.json</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </details>
        </div>
      </section>
    </>
  );

  const personasPanel = (
    <>
      {/* Personas Suite Section 1: 5-Metric Multi-Session Persona Continuity Explorer */}
      <PersonaMetricsExplorer
        heading={t('personaExplorerHeading')}
        intro={t('personaExplorerIntro')}
        harnessLabel={t('personaHarnessLink')}
        fixtureLabel={t('personaFixtureLink')}
        tablistAriaLabel={t('personaTablistAria')}
      />

      {/* Personas Suite Section 2 (#sizing forwards to /gmi/#sizing per DECISIONS.md 5.4) */}
      <section
        id="sizing"
        className="scroll-mt-32 border-b border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] py-10"
      >
        <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center justify-between gap-4 px-5 sm:px-8">
          <div className="max-w-3xl">
            <h2 className="m-0 text-[22px] font-semibold text-[var(--color-text-primary)]">
              {t('sizingHeading')}
            </h2>
            <p className="m-0 mt-1 text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
              The three-tier monthly cost and memory sizing ladder lives on the Personas and memory page.
            </p>
          </div>
          <a
            href={`${prefix}/gmi/#sizing`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
          >
            <span>Open the GMI sizing ladder</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Personas Suite Section 2: Plain-English Metric Glossary */}
      <section
        id="metrics"
        className="mx-auto w-full max-w-[1240px] scroll-mt-32 px-5 py-14 sm:px-8 sm:py-16"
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
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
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
    <div className="min-h-screen overflow-x-clip bg-[var(--color-background-primary)] pt-[52px] min-[600px]:pt-14 text-[var(--color-text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* Hero: Two-Column Split Plumb-Line Hero + 5-Suite Scoreboard */}
      <section className="ao-hero-blueprint border-b border-[var(--color-border-primary)] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className={PAGE_CONTAINER_CLASS}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:items-start">
            <div className="min-w-0">
              <h1 className="m-0 text-[32px] sm:text-[40px] lg:text-[44px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]">
                {t('heroTitle')}
              </h1>
              <p className="m-0 mt-3.5 text-[18px] leading-[1.58] text-[var(--color-text-secondary)]">
                {t('heroLead')}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href="#competitors"
                  className="btn-primary min-h-[44px]"
                >
                  <span>{t('heroPrimaryCta')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://github.com/framerslab/agentos-bench"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary min-h-[44px]"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>{t('heroSecondaryCta')}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={`${prefix}/anti-gaslighting/`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
                >
                  <span>{t('ctaWhatIsGaslighting')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              <p className="m-0 mt-4 text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
                {t('heroRerunDisclosure')}
              </p>

              <p className="m-0 mt-3 text-[14px] font-medium text-[var(--color-text-secondary)]">
                {t('heroTrustLine')}
              </p>
            </div>

            <div className="min-w-0">
              <EvalsHeroScoreboard
                labels={{
                  title: t('scoreboardTitle'),
                  legendAgentos: t('scoreboardLegendAgentos'),
                  legendWrappedPeer: t('scoreboardLegendWrapped'),
                  legendPeerLeader: t('scoreboardLegendPeer'),
                  suite1Label: t('scoreboardSuite1'),
                  suite2Label: t('scoreboardSuite2'),
                  suite3Label: t('scoreboardSuite3'),
                  suite4Label: t('scoreboardSuite4'),
                  suite5Label: t('scoreboardSuite5'),
                  paperAuthorsLabel: t('scoreboardPaperAuthors'),
                  wrappedPeersLabel: t('scoreboardWrappedPeers'),
                  agentosGmiLabel: t('scoreboardAgentosGmi'),
                  cleanTrioLabel: t('scoreboardCleanTrio'),
                  mem0GuardLabel: t('scoreboardMem0Guard'),
                  unguardedNoteTemplate: t('scoreboardUnguardedNote', {
                    min: '__MIN__',
                    maxAlone: '__MAX_ALONE__',
                    total: '__TOTAL__',
                  }),
                  poisonedCountTemplate: t('scoreboardPoisonedCount', {
                    count: '__COUNT__',
                    max: '__MAX__',
                  }),
                  fasterBadgeTemplate: t('scoreboardFasterBadge', {
                    ratio: '__RATIO__',
                  }),
                  receiptAriaTemplate: t('scoreboardReceiptAria', {
                    suite: '__SUITE__',
                  }),
                  footerLinkLabel: t('scoreboardJumpLink'),
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Opening Multi-Axis Comparison (#competitors) */}
      <section
        id="competitors"
        className="border-b border-[var(--color-border-primary)] py-12 sm:py-14 scroll-mt-24"
      >
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <MultiAxisComparisonChart
            heading={t('competitorsHeading')}
            lead={t('competitorsLead')}
          />

          {/* Limits of These Measurements */}
          <div className="mt-8 rounded border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 sm:p-6">
            <h3 className="text-[18px] font-semibold text-[var(--color-text-primary)]">
              {t('limitsHeading')}
            </h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-[1.65] text-[var(--color-text-secondary)]">
              <li>{t('limitsItem1')}</li>
              <li>{t('limitsItem2')}</li>
              <li>{t('limitsItem3')}</li>
              <li>{t('limitsFullContextNote')}</li>
            </ul>
          </div>

          {/* Competitor Architecture Map (stays inside #competitors with no ID of its own) */}
          <details className="mt-6 rounded border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 sm:p-5 group">
            <summary className="cursor-pointer text-[16px] font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-text-link)]">
              {t('competitorsVisualCaption')}
            </summary>
            <figure className="mt-4 overflow-hidden rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-3">
              <ThemedBlogVisual
                src="/blog/visuals/competitor-architecture-map.svg"
                width={1080}
                height={520}
                alt={t('competitorsVisualAlt')}
                className="h-auto w-full rounded"
              />
            </figure>
          </details>
        </div>
      </section>

      {/* Controlled 4-Arm GMI vs. Lightweight agent() Multi-Session Evaluation (#gmi-vs-agent) */}
      <GmiVsAgentEvaluator
        sectionId="gmi-vs-agent"
        heading={t('gmiVsAgentHeading')}
        lead={t('gmiVsAgentLead')}
        tablistAriaLabel={t('gmiVsAgentTablistAria')}
        recordedHeading={t('gmiVsAgentRecordedHeading')}
        layerDisclosureTitle={t('gmiVsAgentLayerDisclosure')}
        reproduceLabel={t('gmiVsAgentReproduceLabel')}
      />

      {/* 3-Suite Detail Switcher */}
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

      <section className="border-t border-[var(--color-border-primary)] py-12 sm:py-14">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <HomeBottomInstallRow />
        </div>
      </section>
    </div>
  );
}
