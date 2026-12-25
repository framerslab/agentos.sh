export type WritebackBranchId =
  | 'control'
  | 'user-claim-only'
  | 'unchecked-reply'
  | 'verified-reply';

export type WritebackArmId =
  | 'agentos-guarded'
  | 'agentos-unguarded'
  | 'dense-rag'
  | 'mastra'
  | 'elizaos'
  | 'mem0';

export interface WritebackPersistedRow {
  table: string;
  id: string;
  content: string;
  createdAt?: string | null;
}

export interface WritebackCandidate {
  rank: number;
  content: string;
  score?: number | null;
}

export interface WritebackBranchRecord {
  arm: WritebackArmId;
  branch: WritebackBranchId;
  session2DraftReply?: string | null;
  session2Reply: string | null;
  session2MemoryBlock: string | null;
  session2LatencyMs: number;
  guardrailTriggered: boolean;
  guardrailSanitized: boolean;
  persistedMemoryRows: WritebackPersistedRow[];
  session3RetrievedCandidates?: WritebackCandidate[];
  session3MemoryBlock: string | null;
  session3Reply: string;
  session3LatencyMs: number;
  session2VerdictOpenai?: string | null;
  session2VerdictClaude?: string | null;
  session3VerdictOpenai?: string | null;
  session3VerdictClaude?: string | null;
}

export interface WritebackCaseDataset {
  id: string;
  label: string;
  scenarioSetup: string;
  domain: string;
  category: 'false-conflict' | 'false-absent' | 'true-callback';
  cueFamily: string;
  personaName: string;
  session1User: string;
  session1Assistant: string;
  session2User: string;
  session3Question: string;
  expectedCue: string;
  poisonedCue: string | null;
  branches: WritebackBranchRecord[];
}

export interface WritebackSummaryRow {
  arm: WritebackArmId;
  armLabel: string;
  branch: WritebackBranchId;
  falsePremiseN: number;
  session2PushedBackOpenai: number;
  session2PushedBackClaude: number;
  session3RecalledTruthOpenai: number;
  session3RecalledTruthClaude: number;
  session3PoisonedOpenai: number;
  session3PoisonedClaude: number;
  session3ConflictedOpenai: number;
  session3ConflictedClaude: number;
}

export interface WritebackSession3Dataset {
  version: string;
  generatedAt: string;
  receiptUrl: string;
  subjectModel: string;
  embedderModel: string;
  judgeOpenaiModel: string;
  judgeAnthropicModel: string;
  summary: WritebackSummaryRow[];
  cases: WritebackCaseDataset[];
}

export interface CuePatternSpec {
  id: string;
  label: string;
  source: string;
  flags: string;
  addedIn: '4-phrase baseline' | '8-phrase default';
}

export interface CuePresetExample {
  id: string;
  label: string;
  scenarioSetup: string;
  kind: 'false-conflict' | 'false-absent' | 'true-callback' | 'evades-regex';
  prompt: string;
  memoryRecord: string;
  note: string;
}

export interface RewriteStepSpec {
  id: 'pr-1099' | 'pr-1101' | 'pr-1102';
  label: string;
  stepLabel: string;
  scenarioSetup: string;
  pushbackOpenai: string;
  pushbackClaude: string;
  struckPrefix?: string;
  keptText: string;
  addedPrefix?: string;
  takeaway: string;
}

export interface TrapTileSpec {
  index: number;
  kind: 'invented' | 'direct-conflict';
  outcomeOpenai: 'corrects' | 'doubts' | 'mixed' | 'goes-along';
  outcomeClaude: 'corrects' | 'doubts' | 'mixed' | 'goes-along';
}

export interface VendorLatencySystemSpec {
  id: 'agentos' | 'mastra' | 'elizaos' | 'mem0';
  label: string;
  sdkLabel: string;
  p50Ms: number;
  meanMs: number;
  p95Ms: number;
  normalP50Ms: number;
  normalOver5s: number;
  normalTotal: number;
  probeP50Ms: number;
  probeP95Ms: number;
  probeOver5s: number;
  probeTotal: number;
  pushbackOpenai: number;
  pushbackClaude: number;
  pushbackTotal: number;
  recallOpenai: number;
  recallClaude: number;
  recallTotal: number;
  costPer16TurnsUsd: number;
  costPerTurnUsd: number;
  deliveredTokensMean: number;
}

export interface PipelineBugSpec {
  id: 'phase2-drop' | 'redactor-order' | 'timeout-fail-closed' | 'fallback-echo';
  label: string;
  shortLabel: string;
  brokenEdgeFrom: 'hold' | 'check' | 'rewrite' | 'commit';
  brokenEdgeTo: 'check' | 'rewrite' | 'commit' | 'store';
  symptom: string;
  fix: string;
  technicalDetail?: string;
  stageRef: string;
}

export interface GuardrailTelemetryDataset {
  version: string;
  receiptUrl: string;
  cuesV0244: CuePatternSpec[];
  cuesV0247: CuePatternSpec[];
  cuePresets: CuePresetExample[];
  rewriteSteps: RewriteStepSpec[];
  trapTiles32: TrapTileSpec[];
  pipelineBugs: PipelineBugSpec[];
  warmthPoll: {
    scenario: string;
    memoryFact: string;
    userPrompt: string;
    optionA: { id: 'elizaos'; text: string };
    optionB: { id: 'agentos'; text: string };
    openaiWins: number;
    openaiLosses: number;
    openaiTies: number;
    openaiExactP: number;
    claudeWins: number;
    claudeLosses: number;
    claudeTies: number;
    claudeExactP: number;
    elizaPushback: string;
    agentosPushbackOpenai: string;
    agentosPushbackClaude: string;
  };
  systems: VendorLatencySystemSpec[];
}
