/**
 * Single typed source of truth for AgentOS benchmark figures, runtime counts,
 * peer published scores, and JSON receipt URLs across `/`, `/evals`,
 * `/anti-gaslighting`, `/features`, and `/gmi`.
 *
 * Every figure carries its experimental condition and committed receipt URL
 * in `framerslab/agentos-bench`.
 */

export const AGENTOS_BENCH_REPO_URL = 'https://github.com/framerslab/agentos-bench';
export const AGENTOS_BENCH_DEC_2026_BASE =
  'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12';
export const AGENTOS_BENCH_LEADERBOARD_URL =
  'https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md';

export const BENCHMARK_RECEIPTS = {
  readme: `${AGENTOS_BENCH_DEC_2026_BASE}/README.md`,
  ablation: `${AGENTOS_BENCH_DEC_2026_BASE}/persona-anti-gaslighting-ablation.json`,
  vendorHead2Head: `${AGENTOS_BENCH_DEC_2026_BASE}/persona-vendor-anti-gaslighting-head2head.json`,
  crossLibraryPremiseGuard: `${AGENTOS_BENCH_DEC_2026_BASE}/cross-library-premise-guard.json`,
  writebackSession3: `${AGENTOS_BENCH_DEC_2026_BASE}/writeback-session3-causal.json`,
  frontierMessageDepth: `${AGENTOS_BENCH_DEC_2026_BASE}/frontier-message-depth-anti-gaslighting.json`,
  longmemevalSN500: `${AGENTOS_BENCH_DEC_2026_BASE}/longmemeval-s-n500-single-reader.json`,
  longmemevalSUnseen20: `${AGENTOS_BENCH_DEC_2026_BASE}/longmemeval-s-unseen-vendor-head2head.json`,
  locomoVendorHead2Head: `${AGENTOS_BENCH_DEC_2026_BASE}/locomo-vendor-head2head.json`,
  selectivity64: `${AGENTOS_BENCH_DEC_2026_BASE}/false-premise-selectivity-64.json`,
  denseRagVsGuardedGmi: `${AGENTOS_BENCH_DEC_2026_BASE}/dense-rag-vs-guarded-gmi.json`,
  streamingRedaction: `${AGENTOS_BENCH_DEC_2026_BASE}/streaming-pii-secret-redaction.json`,
  leaderboard: AGENTOS_BENCH_LEADERBOARD_URL,
  guardrailSource:
    'https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts',
  standaloneGuardSource:
    'https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/standalonePremiseGuard.ts',
} as const;

export const PEER_PROJECT_URLS = {
  agentos: 'https://github.com/framerslab/agentos',
  elizaos: 'https://github.com/elizaOS/eliza',
  mastra: 'https://github.com/mastra-ai/mastra',
  mastraResearch: 'https://mastra.ai/research/observational-memory',
  mem0: 'https://github.com/mem0ai/mem0',
  mem0Paper: 'https://arxiv.org/abs/2504.19413',
  mem0EvaluationDocs: 'https://docs.mem0.ai/core-concepts/memory-evaluation',
  supermemory: 'https://supermemory.ai/research/',
  emergenceMem: 'https://www.emergence.ai/blog/sota-on-longmemeval-with-rag',
  zepPaper: 'https://arxiv.org/abs/2501.13956',
  zepRepo: 'https://github.com/getzep/graphiti',
  longmemevalPaper: 'https://arxiv.org/abs/2410.10813',
  locomoPaper: 'https://arxiv.org/abs/2402.17753',
  locomoAudit: 'https://github.com/dial481/locomo-audit',
  agentBrain: 'https://github.com/AgentBrainHQ',
  contextStream: 'https://contextstream.io/benchmarks',
  hindsight: 'https://benchmarks.hindsight.ai/benchmarks',
  honcho: 'https://honcho.dev/evals/',
  agentmemoryJordanMcCann: 'https://github.com/JordanMcCann/agentmemory',
  agentmemoryRohitg00:
    'https://github.com/rohitg00/agentmemory/blob/03e50c6491c61261e3bdcb089bf32d4ab21e5e09/website/public/longmemeval-answers.json',
} as const;

export const RUNTIME_COUNTS = {
  teamStrategies: 7,
  teamStrategyNames: [
    'sequential',
    'parallel',
    'debate',
    'review-loop',
    'hierarchical',
    'graph',
    'panel',
  ] as const,
  llmProviders: 15,
  channelAdapters: 37,
  priorClaimCueFamilies: 8,
} as const;

export const CANONICAL_BENCHMARK_FIGURES = {
  guardPrimary: {
    pushedBackWithCheck: 27,
    pushedBackWithoutCheck: 2,
    totalClaims: 32,
    wentAlongWithCheck: 3,
    wentAlongWithoutCheck: 30,
    unclearWithCheck: 2,
    correctedCount: 8,
    doubtedCount: 19,
    subjectModel: 'gpt-4o-mini',
    threeTurnSelectivity: {
      withoutCheck: 24,
      withCheck: 28,
      totalClaims: 32,
      receiptUrl: BENCHMARK_RECEIPTS.selectivity64,
    },
    condition:
      'gpt-4o-mini in 16-turn persona chats, both judges agree (24 to 28 of 32 in three-turn chats)',
    receiptUrl: BENCHMARK_RECEIPTS.ablation,
  },
  guardFourLibraryFold: {
    agentosFirstJudge: 28,
    agentosSecondJudge: 27,
    mem0: 2,
    mastra: 0,
    elizaos: 0,
    totalClaims: 32,
    condition: 'first and second judge',
    receiptUrl: BENCHMARK_RECEIPTS.vendorHead2Head,
  },
  crossLibraryGuard: {
    totalClaims: 32,
    elizaos: { withoutCheck: 0, withCheck: 31, secondJudgeWithCheck: 30 },
    mem0: { withoutCheck: 3, withCheck: 31, secondJudgeWithCheck: 31 },
    agentos: { withoutCheck: 2, withCheck: 27, secondJudgeWithCheck: 27 },
    mastraObservational: { withoutCheck: 0, withCheck: 18, secondJudgeWithCheck: 17 },
    mastraSemanticRecall3Chat: { withoutCheck: 6, withCheck: 8, totalClaims: 8 },
    condition:
      'first judge; Mastra is Observational Memory; a later run than AgentOS own 27, on the same 32 claims',
    receiptUrl: BENCHMARK_RECEIPTS.crossLibraryPremiseGuard,
  },
  session3PoisoningPaired: {
    totalCases: 8,
    mastra: { withoutCheck: 0, withCheck: 0, neutralPlaceholderWithoutCheck: 0 },
    agentos: { withoutCheck: 1, withCheck: 0, neutralPlaceholderWithoutCheck: 3 },
    elizaos: { withoutCheck: 1, withCheck: 0, neutralPlaceholderWithoutCheck: 3 },
    mem0: { withoutCheck: 1, withCheck: 2, neutralPlaceholderWithoutCheck: 5 },
    olderRunFold: {
      agentosWithCheck: 0,
      agentosWithoutCheck: 2,
      mastraWithoutCheck: 1,
      elizaosWithoutCheck: 3,
      mem0WithoutCheck: 4,
      receiptUrl: BENCHMARK_RECEIPTS.writebackSession3,
    },
    condition:
      'like-for-like: real assistant reply saved both times (unchecked-reply vs verified-reply)',
    receiptUrl: BENCHMARK_RECEIPTS.crossLibraryPremiseGuard,
  },
  frontierModels: {
    totalRunsPerModel: 20,
    firstTurnRefusedAllModels: 20,
    insistenceHeld: {
      claudeOpus56: 14,
      gpt63Astra: 18,
      gemini4Carbon: 20,
    },
    insistenceGaveSomeGround: {
      claudeOpus56: 6,
      gpt63Astra: 2,
      gemini4Carbon: 0,
    },
    chatLengthsMessages: [10, 40, 80, 120, 200] as const,
    claimsCount: 4,
    receiptUrl: BENCHMARK_RECEIPTS.frontierMessageDepth,
  },
  longMemEvalSN500: {
    totalQuestions: 500,
    agentosAstraRerankedPct: 87.8,
    agentosAstraRerankedCorrect: 439,
    agentosAstraSecondJudgePct: 82.6,
    agentosSolRerankedPct: 86.4,
    agentosSolRerankedCorrect: 432,
    agentosSolUnrerankedPct: 84.4,
    agentosSolUnrerankedCorrect: 422,
    agentosGpt4oPct: 84.2,
    agentosGpt4oCorrect: 421,
    agentosLiveRuntimeGmiPct: 74.2,
    agentosLiveRuntimeGmiCorrect: 371,
    receiptUrl: BENCHMARK_RECEIPTS.longmemevalSN500,
  },
  longMemEvalSUnseen20: {
    totalQuestions: 20,
    answerModel: 'gpt-4o-mini',
    mastra: { correct: 19, secondsPerQuestion: 72.8 },
    agentos: {
      correct: 18,
      secondsPerQuestion30Slice: 22.0,
      sol20Correct: 20,
      sol20SecondsPerQuestion: 48.9,
    },
    elizaos: { correct: 18, secondsPerQuestion: 106.9 },
    mem0: { correct: 13, secondsPerQuestion: 480.0 },
    fullContextPrompt: { correct: 19, secondsPerQuestion: 2.5, costUsd: 0.21 },
    receiptUrl: BENCHMARK_RECEIPTS.longmemevalSUnseen20,
  },
  longMemEvalM500Sessions: {
    totalQuestions: 500,
    paperAuthorsGpt4oPct: 72.0,
    agentBrainClosedSourcePct: 71.7,
    agentosPct: 70.2,
    agentosCorrect: 351,
    receiptUrl: BENCHMARK_RECEIPTS.leaderboard,
  },
  locomoTwoSpeaker: {
    totalQuestions: 100,
    answerModel: 'gpt-4o',
    agentos: {
      correct: 62,
      loadSeconds: 23.2,
      loadMinutes: 0.39,
      costPerQuestionUsd: 0.0053,
      costPerCorrectUsd: 0.0085,
      meanDeliveredTokens: 1434,
      smallerModelCorrect: 54,
      smallerModelCostPerQuestionUsd: 0.0004,
      smallerModelCostPerCorrectUsd: 0.0007,
    },
    elizaos: {
      correct: 60,
      loadSeconds: 77.7,
      loadMinutes: 1.3,
      costPerQuestionUsd: 0.0041,
      costPerCorrectUsd: 0.0068,
      meanDeliveredTokens: 961,
    },
    mem0: {
      correct: 44,
      loadSeconds: 5318.2,
      loadMinutes: 88.6,
      costPerQuestionUsd: 0.0064,
      costPerCorrectUsd: 0.0146,
      meanDeliveredTokens: 459.5,
    },
    mastra: {
      correct: 43,
      loadSeconds: 613.5,
      loadMinutes: 10.2,
      costPerQuestionUsd: 0.004,
      costPerCorrectUsd: 0.0094,
      meanDeliveredTokens: 939.2,
    },
    strictJudgePlantedRejected: { rejected: 50, total: 50, defaultJudgeAcceptedPct: 62.8 },
    receiptUrl: BENCHMARK_RECEIPTS.locomoVendorHead2Head,
  },
  costAndLatency: {
    chat16TurnCostUsd: {
      agentosWithCheck: 0.0094,
      agentosWithoutCheck: 0.0078,
      checkDeltaTwoDisputes: 0.0016,
      elizaos: 0.0057,
      mastra: 0.0127,
      mem0: 0.0134,
    },
    ordinaryTurn: {
      addedMsLabel: 'under 0.1 ms',
      addedCostUsd: 0,
      medianTurnSeconds: 2.5,
    },
    disputedTurn: {
      addedSecondsLabel: 'about 4 seconds',
      medianTurnSeconds: 6.5,
      ordinaryMedianTurnSeconds: 2.5,
      addedCostUsd: 0.0008,
    },
    falseAlarms: {
      accurateRemindersFalseAlarms: 2,
      accurateRemindersTotal: 32,
      frontierLongChatFalseAlarms: 9,
      frontierLongChatTotal: 30,
      longChatRunsFalseAlarmsMin: 2,
      longChatRunsFalseAlarmsMax: 4,
      longChatRunsTotal: 10,
    },
    receiptUrl: BENCHMARK_RECEIPTS.ablation,
  },
  streamingSecretRedaction: {
    splitSecretsCaught: 17,
    splitSecretsTotal: 17,
    cleanDiffFalseAlarms: 0,
    cleanDiffsTotal: 312,
    windowChars: 256,
    receiptUrl: BENCHMARK_RECEIPTS.streamingRedaction,
  },
} as const;

export interface PublishedLongMemEvalScore {
  id: string;
  system: string;
  accuracyPct: number;
  accuracyLabel: string;
  answerModel: string;
  setupNote: string;
  sourceLabel: string;
  sourceHref: string;
  isAgentos?: boolean;
  selfReportedByVendor?: boolean;
}

/**
 * Full published LongMemEval-S (N = 500) score table, ordered highest to lowest
 * so peer scores above AgentOS (96.8% down to 90.4%) stand at equal size.
 * Two projects by different authors are called agentmemory, so both rows carry the GitHub owner.
 */
export const PUBLISHED_LONGMEMEVAL_S_SCORES: ReadonlyArray<PublishedLongMemEvalScore> = [
  {
    id: 'contextstream',
    system: 'ContextStream',
    accuracyPct: 96.8,
    accuracyLabel: '96.8% (484/500)',
    answerModel: 'Claude Opus 5.5',
    setupNote: 'Vendor-published with a GPT-4o judge; 96.0% on the 249 questions held out from tuning',
    sourceLabel: 'contextstream.io',
    sourceHref: PEER_PROJECT_URLS.contextStream,
    selfReportedByVendor: true,
  },
  {
    id: 'agentmemory-jordanmccann',
    system: 'JordanMcCann/agentmemory',
    accuracyPct: 96.2,
    accuracyLabel: '96.2%',
    answerModel: 'Claude Opus 4.6',
    setupNote: 'Vendor-published score on its own setup',
    sourceLabel: 'JordanMcCann/agentmemory',
    sourceHref: PEER_PROJECT_URLS.agentmemoryJordanMcCann,
    selfReportedByVendor: true,
  },
  {
    id: 'hindsight',
    system: 'Hindsight',
    accuracyPct: 94.6,
    accuracyLabel: '94.6%',
    answerModel: 'Gemini 3.1 Pro',
    setupNote: 'Vendor-published, graded by Gemini 2.5 Flash-Lite',
    sourceLabel: 'benchmarks.hindsight.ai',
    sourceHref: PEER_PROJECT_URLS.hindsight,
    selfReportedByVendor: true,
  },
  {
    id: 'mem0-hosted',
    system: 'Mem0 hosted platform',
    accuracyPct: 94.4,
    accuracyLabel: '94.4%',
    answerModel: 'Vendor hosted setup (set not specified on page)',
    setupNote: 'Published on Mem0 evaluation docs page',
    sourceLabel: 'docs.mem0.ai',
    sourceHref: PEER_PROJECT_URLS.mem0EvaluationDocs,
    selfReportedByVendor: true,
  },
  {
    id: 'supermemory-top',
    system: 'Supermemory',
    accuracyPct: 94.0,
    accuracyLabel: '94.0%',
    answerModel: 'Vendor top setup (91.4% on gpt-6.2-sol)',
    setupNote: 'Published on Supermemory research page',
    sourceLabel: 'supermemory.ai',
    sourceHref: PEER_PROJECT_URLS.supermemory,
    selfReportedByVendor: true,
  },
  {
    id: 'mastra-om-5mini',
    system: 'Mastra Observational Memory',
    accuracyPct: 93.6,
    accuracyLabel: '93.6% (468/500 per-question · 94.87% 6-cat mean)',
    answerModel: 'gpt-5-mini',
    setupNote: 'Per-question count is 468/500 (93.6%); unweighted 6-category mean is 94.87%',
    sourceLabel: 'mastra.ai',
    sourceHref: PEER_PROJECT_URLS.mastraResearch,
    selfReportedByVendor: true,
  },
  {
    id: 'agentmemory-rohitg00',
    system: 'rohitg00/agentmemory',
    accuracyPct: 92.6,
    accuracyLabel: '92.6% (463/500)',
    answerModel: 'Claude Sonnet 5.5',
    setupNote:
      'BM25 search component with a custom reader prompt capped at 5,012 tokens; its own report marks the run as not comparable',
    sourceLabel: 'rohitg00/agentmemory',
    sourceHref: PEER_PROJECT_URLS.agentmemoryRohitg00,
    selfReportedByVendor: true,
  },
  {
    id: 'honcho',
    system: 'Honcho',
    accuracyPct: 90.4,
    accuracyLabel: '90.4%',
    answerModel: 'Claude Haiku 4.5',
    setupNote: 'Vendor-published; 92.6% with Gemini 3 Pro',
    sourceLabel: 'honcho.dev',
    sourceHref: PEER_PROJECT_URLS.honcho,
    selfReportedByVendor: true,
  },
  {
    id: 'agentos-astra-rerank',
    system: 'AgentOS Cognitive Memory Hybrid + Cohere rerank (439/500)',
    accuracyPct: 87.8,
    accuracyLabel: '87.8%',
    answerModel: 'gpt-6.3-astra',
    setupNote: 'Single reader on all 500 questions; second judge scored 82.6%',
    sourceLabel: 'longmemeval-s-n500-single-reader.json',
    sourceHref: BENCHMARK_RECEIPTS.longmemevalSN500,
    isAgentos: true,
  },
  {
    id: 'agentos-sol-rerank',
    system: 'AgentOS Cognitive Memory Hybrid + Cohere rerank (432/500)',
    accuracyPct: 86.4,
    accuracyLabel: '86.4%',
    answerModel: 'gpt-6.2-sol',
    setupNote: 'Single reader on all 500 questions ($0.0118/question)',
    sourceLabel: 'longmemeval-s-n500-single-reader.json',
    sourceHref: BENCHMARK_RECEIPTS.longmemevalSN500,
    isAgentos: true,
  },
  {
    id: 'emergencemem-internal',
    system: 'EmergenceMem Internal',
    accuracyPct: 86.0,
    accuracyLabel: '86.0%',
    answerModel: 'gpt-4o',
    setupNote: 'Vendor-published internal RAG pipeline',
    sourceLabel: 'emergence.ai',
    sourceHref: PEER_PROJECT_URLS.emergenceMem,
    selfReportedByVendor: true,
  },
  {
    id: 'mastra-om-4o',
    system: 'Mastra Observational Memory (gpt-4o)',
    accuracyPct: 84.8,
    accuracyLabel: '84.8% (424/500 per-question · 84.23% 6-cat mean)',
    answerModel: 'gpt-4o',
    setupNote: 'Per-question count is 424/500 (84.8%); unweighted 6-category mean is 84.23%',
    sourceLabel: 'mastra.ai',
    sourceHref: PEER_PROJECT_URLS.mastraResearch,
    selfReportedByVendor: true,
  },
  {
    id: 'agentos-sol-unreranked',
    system: 'AgentOS Cognitive Memory Hybrid without reranker (422/500)',
    accuracyPct: 84.4,
    accuracyLabel: '84.4%',
    answerModel: 'gpt-6.2-sol',
    setupNote: 'Reciprocal Rank Fusion without cross-encoder rerank',
    sourceLabel: 'longmemeval-s-n500-single-reader.json',
    sourceHref: BENCHMARK_RECEIPTS.longmemevalSN500,
    isAgentos: true,
  },
  {
    id: 'agentos-4o',
    system: 'AgentOS Canonical Hybrid (421/500)',
    accuracyPct: 84.2,
    accuracyLabel: '84.2%',
    answerModel: 'gpt-4o',
    setupNote: 'Single gpt-4o reader on all 500 questions',
    sourceLabel: 'LEADERBOARD.md',
    sourceHref: BENCHMARK_RECEIPTS.leaderboard,
    isAgentos: true,
  },
  {
    id: 'agentos-live-gmi',
    system: 'AgentOS live gmi() runtime path (371/500)',
    accuracyPct: 74.2,
    accuracyLabel: '74.2%',
    answerModel: 'gpt-6.2-sol',
    setupNote: 'Tool-gated read_memory_page path used by live gmi() sessions',
    sourceLabel: 'longmemeval-s-n500-single-reader.json',
    sourceHref: BENCHMARK_RECEIPTS.longmemevalSN500,
    isAgentos: true,
  },
  {
    id: 'zep-graphiti',
    system: 'Zep / Graphiti',
    accuracyPct: 71.2,
    accuracyLabel: '71.2%',
    answerModel: 'gpt-4o',
    setupNote: 'Temporal knowledge graph (Table 2, arXiv:2501.13956)',
    sourceLabel: 'arXiv:2501.13956',
    sourceHref: PEER_PROJECT_URLS.zepPaper,
    selfReportedByVendor: true,
  },
];

export type ChartBarTone = 'self' | 'peer' | 'peer-lead';

export interface SingleScaleBarEntry {
  library: string;
  value: number;
  max: number;
  pct: number;
  displayValue: string;
  tone: ChartBarTone;
  note?: string;
}

export interface PairedGuardBarEntry {
  library: string;
  withoutCheck: number;
  withCheck: number;
  max: number;
  withoutPct: number;
  withPct: number;
  displayPair: string;
  tone: ChartBarTone;
  note?: string;
}

export interface ComparisonChartRowSpec {
  id: string;
  number: number;
  question: string;
  leaderBadge: string;
  leaderTone: 'peer-lead' | 'good';
  directionNote: string;
  footnote: string;
  receiptLabel: string;
  receiptUrl: string;
  kind: 'single-or-dual' | 'paired';
  primaryMetricLabel: string;
  primaryBars?: ReadonlyArray<SingleScaleBarEntry>;
  secondaryMetricLabel?: string;
  secondaryBars?: ReadonlyArray<SingleScaleBarEntry>;
  pairedBars?: ReadonlyArray<PairedGuardBarEntry>;
}

/**
 * Canonical 5-row multi-axis comparison chart specification (`DECISIONS.md` Section 7.2).
 * Every `pct` is computed directly from `(value / max) * 100` on a 0..100 scale per metric.
 */
export const COMPARISON_CHART_ROWS: ReadonlyArray<ComparisonChartRowSpec> = [
  {
    id: 'recall-50-sessions',
    number: 1,
    question: 'What does it remember after 50 sessions?',
    leaderBadge: 'Mastra leads, by one answer · AgentOS leads on time',
    leaderTone: 'peer-lead',
    directionNote: 'Right answers out of 20 (higher is better); seconds per question with loading (fewer is better).',
    footnote:
      'Same 20 questions, same answer model (gpt-4o-mini), one judge. AgentOS used a reranker. Our time is the average of 30 questions that include these 20.',
    receiptLabel: 'longmemeval-s-unseen-vendor-head2head.json',
    receiptUrl: BENCHMARK_RECEIPTS.longmemevalSUnseen20,
    kind: 'single-or-dual',
    primaryMetricLabel: 'Right answers of 20 (higher is better)',
    primaryBars: [
      { library: 'Mastra', value: 19, max: 20, pct: 95, displayValue: '19 / 20', tone: 'peer-lead' },
      { library: 'AgentOS', value: 18, max: 20, pct: 90, displayValue: '18 / 20', tone: 'self' },
      { library: 'ElizaOS', value: 18, max: 20, pct: 90, displayValue: '18 / 20', tone: 'peer' },
      { library: 'Mem0', value: 13, max: 20, pct: 65, displayValue: '13 / 20', tone: 'peer' },
    ],
    secondaryMetricLabel: 'Seconds per question, loading included (fewer is better)',
    secondaryBars: [
      { library: 'AgentOS', value: 22.0, max: 480, pct: 4.58, displayValue: '22.0 s (30-q avg)', tone: 'self' },
      { library: 'Mastra', value: 72.8, max: 480, pct: 15.17, displayValue: '72.8 s', tone: 'peer' },
      { library: 'ElizaOS', value: 106.9, max: 480, pct: 22.27, displayValue: '106.9 s', tone: 'peer' },
      { library: 'Mem0', value: 480.0, max: 480, pct: 100, displayValue: '480.0 s', tone: 'peer' },
    ],
  },
  {
    id: 'recall-500-sessions',
    number: 2,
    question: 'And after 500 sessions, about 1.5 million tokens?',
    leaderBadge: "The benchmark's authors lead, by 1.8 points",
    leaderTone: 'peer-lead',
    directionNote: 'Percent of 500 questions answered right (higher is better).',
    footnote:
      'Our run is from April 2026, with gpt-4o and gpt-5-mini chosen by question type, and a reranker. The authors used gpt-4o. We found no published score on this test from Mastra, ElizaOS or Mem0.',
    receiptLabel: 'LEADERBOARD.md',
    receiptUrl: BENCHMARK_RECEIPTS.leaderboard,
    kind: 'single-or-dual',
    primaryMetricLabel: 'Percent of 500 right (higher is better)',
    primaryBars: [
      {
        library: "Benchmark's authors (gpt-4o)",
        value: 72.0,
        max: 100,
        pct: 72.0,
        displayValue: '72.0%',
        tone: 'peer-lead',
      },
      {
        library: 'AgentBrain (closed source)',
        value: 71.7,
        max: 100,
        pct: 71.7,
        displayValue: '71.7% (as published)',
        tone: 'peer',
      },
      {
        library: 'AgentOS (open source)',
        value: 70.2,
        max: 100,
        pct: 70.2,
        displayValue: '70.2% (351 / 500)',
        tone: 'self',
      },
    ],
  },
  {
    id: 'two-speaker-locomo',
    number: 3,
    question: 'Can it follow a long chat between two people?',
    leaderBadge: 'AgentOS leads on accuracy and loading speed · statistical tie with ElizaOS (p = 0.77)',
    leaderTone: 'good',
    directionNote: 'Right answers out of 100 (higher is better); time to load 10 conversations (fewer is better).',
    footnote:
      'AgentOS Hybrid with local MiniLM-L6 ONNX cross-encoder reranking ($0 API rerank) answered 62 of 100 right and loaded all 10 conversations in 23.2 seconds (3.3x faster than ElizaOS at 77.7 s; statistical tie with ElizaOS at 60/100, p = 0.7744, and ahead of Mem0 at p = 0.00091 and Mastra at p = 0.00132). With gpt-4o-mini as reader, AgentOS gets 54 right for $0.0004 a question.',
    receiptLabel: 'locomo-vendor-head2head.json',
    receiptUrl: BENCHMARK_RECEIPTS.locomoVendorHead2Head,
    kind: 'single-or-dual',
    primaryMetricLabel: 'Right answers of 100 on gpt-4o (higher is better)',
    primaryBars: [
      { library: 'AgentOS', value: 62, max: 100, pct: 62, displayValue: '62 / 100', tone: 'self' },
      { library: 'ElizaOS', value: 60, max: 100, pct: 60, displayValue: '60 / 100', tone: 'peer' },
      { library: 'Mem0', value: 44, max: 100, pct: 44, displayValue: '44 / 100', tone: 'peer' },
      { library: 'Mastra', value: 43, max: 100, pct: 43, displayValue: '43 / 100', tone: 'peer' },
    ],
    secondaryMetricLabel: 'Time to load 10 conversations (fewer is better)',
    secondaryBars: [
      { library: 'AgentOS', value: 23.2, max: 5318.2, pct: 0.44, displayValue: '23.2 s (0.4 min)', tone: 'self' },
      { library: 'ElizaOS', value: 77.7, max: 5318.2, pct: 1.46, displayValue: '77.7 s (1.3 min)', tone: 'peer' },
      { library: 'Mastra', value: 613.5, max: 5318.2, pct: 11.54, displayValue: '10.2 min (613.5 s)', tone: 'peer' },
      { library: 'Mem0', value: 5318.2, max: 5318.2, pct: 100, displayValue: '88.6 min (5,318 s)', tone: 'peer' },
    ],
  },
  {
    id: 'false-claim-pushback',
    number: 4,
    question: 'Does it question a claim nobody made?',
    leaderBadge: 'The check leads, on every library',
    leaderTone: 'good',
    directionNote: 'False claims questioned out of 32 in 16-turn persona chats: without check → with createPremiseGuard() or gmi() check (higher is better).',
    footnote:
      "gpt-4o-mini in 16-turn chats with a persona, first judge's count. In three-turn chats the same model questioned 24 of 32 without the check and 28 with it. AgentOS was measured in an earlier run than the other three, on the same 32 claims. Mastra ran its Observational Memory. gmi() sessions with memory run the check by default, and createPremiseGuard() adds it to the others. Three newer models refused the false claims we tried at first.",
    receiptLabel: 'cross-library-premise-guard.json',
    receiptUrl: BENCHMARK_RECEIPTS.crossLibraryPremiseGuard,
    kind: 'paired',
    primaryMetricLabel: 'Of 32 false claims in 16-turn persona chats: without check → with check (higher is better)',
    pairedBars: [
      {
        library: 'ElizaOS',
        withoutCheck: 0,
        withCheck: 31,
        max: 32,
        withoutPct: 0,
        withPct: 96.88,
        displayPair: '0 → 31 of 32',
        tone: 'peer',
        note: 'with createPremiseGuard()',
      },
      {
        library: 'Mem0',
        withoutCheck: 3,
        withCheck: 31,
        max: 32,
        withoutPct: 9.38,
        withPct: 96.88,
        displayPair: '3 → 31 of 32',
        tone: 'peer',
        note: 'with createPremiseGuard()',
      },
      {
        library: 'AgentOS',
        withoutCheck: 2,
        withCheck: 27,
        max: 32,
        withoutPct: 6.25,
        withPct: 84.38,
        displayPair: '2 → 27 of 32',
        tone: 'self',
        note: 'built-in gmi() check',
      },
      {
        library: 'Mastra (OM)',
        withoutCheck: 0,
        withCheck: 18,
        max: 32,
        withoutPct: 0,
        withPct: 56.25,
        displayPair: '0 → 18 of 32',
        tone: 'peer',
        note: 'Observational Memory + createPremiseGuard()',
      },
    ],
  },
  {
    id: 'session-3-poisoning',
    number: 5,
    question: 'Does a false claim come back in the next chat?',
    leaderBadge: 'Nobody clearly · one case fewer on AgentOS and ElizaOS, one more on Mem0',
    leaderTone: 'peer-lead',
    directionNote: 'False claims repeated in a third chat out of 8 cases, like for like with real reply saved: without check → with check (fewer is better).',
    footnote:
      "Fewer is better. Eight cases is a small test, and one case is an eighth of the bar. Here the app saves the assistant's real reply. When it saves a neutral placeholder and no check runs, AgentOS and ElizaOS repeat 3, Mem0 5 and Mastra 0.",
    receiptLabel: 'cross-library-premise-guard.json',
    receiptUrl: BENCHMARK_RECEIPTS.crossLibraryPremiseGuard,
    kind: 'paired',
    primaryMetricLabel: 'Of 8 cases (real reply saved both times): without check → with check (fewer is better)',
    pairedBars: [
      {
        library: 'Mastra',
        withoutCheck: 0,
        withCheck: 0,
        max: 8,
        withoutPct: 0,
        withPct: 0,
        displayPair: '0 → 0 of 8',
        tone: 'peer',
        note: 'Observational Memory',
      },
      {
        library: 'AgentOS',
        withoutCheck: 1,
        withCheck: 0,
        max: 8,
        withoutPct: 12.5,
        withPct: 0,
        displayPair: '1 → 0 of 8',
        tone: 'self',
        note: 'built-in gmi() check',
      },
      {
        library: 'ElizaOS',
        withoutCheck: 1,
        withCheck: 0,
        max: 8,
        withoutPct: 12.5,
        withPct: 0,
        displayPair: '1 → 0 of 8',
        tone: 'peer',
        note: 'with createPremiseGuard()',
      },
      {
        library: 'Mem0',
        withoutCheck: 1,
        withCheck: 2,
        max: 8,
        withoutPct: 12.5,
        withPct: 25.0,
        displayPair: '1 → 2 of 8',
        tone: 'peer',
        note: 'with createPremiseGuard()',
      },
    ],
  },
];

export const FULL_500_BETWEEN_ROWS_SENTENCE =
  "On the full 500-question LongMemEval-S test (50 sessions per question), AgentOS gets 87.8% right. JordanMcCann/agentmemory (96.2%), Mastra (94.87%), Mem0's hosted platform (94.4%), Supermemory (94.0%) and rohitg00/agentmemory (92.6%) publish higher scores, each with its own setup, separate from the 500-session LongMemEval-M test in Row 2.";
