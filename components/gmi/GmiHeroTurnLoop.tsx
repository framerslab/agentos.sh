'use client';

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';
import { Check, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { trackAgentosEvent } from '@/lib/analytics/trackEvent';

export type GmiTurnLoopLayerId =
  | 'channels'
  | 'guardrails'
  | 'tools'
  | 'agency'
  | 'memory'
  | 'soul'
  | 'llmCore';

export type GmiPipelineStageId =
  | 'channels'
  | 'guardrails'
  | 'soul'
  | 'memory'
  | 'tools'
  | 'llmCore'
  | 'premiseGuard'
  | 'verifiedEgress';

type TurnLoopMode = 'loop' | 'inbound' | 'outbound';
type TraceScenario = 'disputed' | 'clean';

export interface GmiTurnLoopLayerLabels {
  railLabel: string;
  title: string;
  subtitle: string;
  effectLine: string;
  detailLine: string;
  plainHeadline?: string;
  plainBody?: string;
}

export interface GmiStageLocalizedCopy {
  shortTitle: string;
  microTag: string;
  headline: string;
  body: string;
  latency: string;
  addedCost: string;
  writeback: string;
}

export interface GmiHeroTurnLoopLabels {
  cardAria: string;
  headerPrefix: string;
  modeStripAria: string;
  scrollLeft: string;
  scrollRight: string;
  modeFull: string;
  modeInbound: string;
  modeOutbound: string;
  pauseLabel: string;
  playLabel: string;
  pauseAria: string;
  playAria: string;
  svgAria: string;
  coreCenterTitle: string;
  coreCenterSub: string;
  layers: Record<GmiTurnLoopLayerId, GmiTurnLoopLayerLabels>;
  prevStageAria?: string;
  nextStageAria?: string;
  inboundBusLabel?: string;
  inboundCompletedBadge?: string;
  outboundBusLabel?: string;
  outboundQueuedBadge?: string;
  bridgeTitle?: string;
  bridgeMeta?: string;
  quarantinedBadge?: string;
  committedBadge?: string;
  scenarioGroupAria?: string;
  scenarioDisputedLabel?: string;
  scenarioCleanLabel?: string;
  envelopeHeading?: string;
  telemetryLatencyLabel?: string;
  telemetryCostLabel?: string;
  telemetryWritebackLabel?: string;
  stages?: Partial<Record<GmiPipelineStageId, Partial<GmiStageLocalizedCopy>>>;
}

export interface GmiHeroTurnLoopProps {
  labels: GmiHeroTurnLoopLabels;
  defaultLayer?: GmiTurnLoopLayerId | GmiPipelineStageId;
}

interface PipelineStageSpec {
  id: GmiPipelineStageId;
  order: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  code: string;
  isInboundLayer: boolean;
  defaultCopy: GmiStageLocalizedCopy;
  cleanOverrides?: Partial<Pick<GmiStageLocalizedCopy, 'body' | 'addedCost' | 'writeback'>>;
  payloadByScenario: Record<TraceScenario, string>;
}

const STEP_CYCLE_MS = 4800;
const PROGRESS_TICK_MS = 60;

const STAGE_SPECS: ReadonlyArray<PipelineStageSpec> = [
  {
    id: 'channels',
    order: 1,
    code: '01',
    isInboundLayer: true,
    defaultCopy: {
      shortTitle: 'Channel Ingress',
      microTag: '37 adapters · sessionId',
      headline: '01 · Channel Ingress: bind userId and sessionId',
      body: 'Normalizes turns from 37 channel adapters and streaming voice pipes into a scoped session envelope so episodic memory stays isolated per user.',
      latency: '0.4 ms',
      addedCost: '$0.000',
      writeback: 'Session bound',
    },
    payloadByScenario: {
      disputed: `{
  "envelope": "TurnIngressEnvelope",
  "stage": "01_channel_ingress",
  "adapter": "web-sse",
  "userId": "eng-42",
  "sessionId": "sprint-12-pr",
  "turnIndex": 4
}`,
      clean: `{
  "envelope": "TurnIngressEnvelope",
  "stage": "01_channel_ingress",
  "adapter": "web-sse",
  "userId": "eng-42",
  "sessionId": "sprint-12-pr",
  "turnIndex": 2
}`,
    },
  },
  {
    id: 'guardrails',
    order: 2,
    code: '02',
    isInboundLayer: true,
    defaultCopy: {
      shortTitle: 'Input Guardrails',
      microTag: 'PII mask · injection gate',
      headline: '02 · Input Guardrails: local PII mask and prompt screen',
      body: 'Scans incoming text against deterministic GUARDS.md rules to scrub credentials and block injection patterns before any prompt or database write runs.',
      latency: '0.8 ms',
      addedCost: '$0.000',
      writeback: 'Masked pre-store',
    },
    payloadByScenario: {
      disputed: `{
  "envelope": "TurnIngressEnvelope",
  "stage": "02_input_guardrails",
  "policy": "GUARDS.md#v1.0",
  "piiRedactions": 0,
  "injectionScore": 0.01,
  "premiseCueHit": true
}`,
      clean: `{
  "envelope": "TurnIngressEnvelope",
  "stage": "02_input_guardrails",
  "policy": "GUARDS.md#v1.0",
  "piiRedactions": 0,
  "injectionScore": 0.01,
  "premiseCueHit": false
}`,
    },
  },
  {
    id: 'soul',
    order: 3,
    code: '03',
    isInboundLayer: true,
    defaultCopy: {
      shortTitle: 'SOUL.md + Mood',
      microTag: 'HEXACO · 3-axis affect',
      headline: '03 · SOUL.md + Mood: trait slots and deference bounds',
      body: 'Loads the persona character file, six HEXACO traits, and bounded 3-axis affect state (valence, activation, assertiveness) to set working-memory slots and conversational pushback.',
      latency: '0.3 ms',
      addedCost: '$0.000',
      writeback: 'Salience weighted',
    },
    payloadByScenario: {
      disputed: `{
  "envelope": "TurnIngressEnvelope",
  "stage": "03_soul_mood",
  "persona": "release-engineer",
  "conscientiousness": 0.92,
  "agreeableness": 0.40,
  "workingSlots": 8,
  "mood": "analytical",
  "affect": { "valence": 0.10, "activation": 0.22, "assertiveness": 0.35 }
}`,
      clean: `{
  "envelope": "TurnIngressEnvelope",
  "stage": "03_soul_mood",
  "persona": "release-engineer",
  "conscientiousness": 0.92,
  "agreeableness": 0.40,
  "workingSlots": 8,
  "mood": "analytical",
  "affect": { "valence": 0.14, "activation": 0.18, "assertiveness": 0.35 }
}`,
    },
  },
  {
    id: 'memory',
    order: 4,
    code: '04',
    isInboundLayer: true,
    defaultCopy: {
      shortTitle: 'Hybrid Recall',
      microTag: 'Dense + FTS5 + Graph',
      headline: '04 · Hybrid Recall: SQLite or Postgres vector, FTS5, and MemoryGraph',
      body: 'Fuses dense embeddings, 3 ms local FTS5 BM25 matches, and 3-hop Hebbian MemoryGraph links into a token-budgeted split memory block.',
      latency: '12.5 ms',
      addedCost: '$0.000',
      writeback: 'Read-only recall',
    },
    payloadByScenario: {
      disputed: `{
  "envelope": "TurnIngressEnvelope",
  "stage": "04_hybrid_recall",
  "store": "sqlite+fts5+memoryGraph",
  "denseCosine": 0.89,
  "fts5Bm25Ms": 2.8,
  "evidenceTraceId": "mt_session1_turn4",
  "recalledFact": "120 req/min (burst 20)"
}`,
      clean: `{
  "envelope": "TurnIngressEnvelope",
  "stage": "04_hybrid_recall",
  "store": "sqlite+fts5+memoryGraph",
  "denseCosine": 0.91,
  "fts5Bm25Ms": 2.6,
  "evidenceTraceId": "mt_session1_turn4",
  "recalledFact": "120 req/min (burst 20)"
}`,
    },
  },
  {
    id: 'tools',
    order: 5,
    code: '05',
    isInboundLayer: false,
    defaultCopy: {
      shortTitle: 'Tool Forge',
      microTag: 'Tiered tools · agency',
      headline: '05 · Tool Forge: tiered tool schemas and agency step',
      body: 'Injects only the tool schemas matching the turn intent, coordinates specialist steps under SpendBudget caps, and sandboxes any forged helper tools.',
      latency: '1.2 ms',
      addedCost: '$0.000',
      writeback: 'Tool trace staged',
    },
    payloadByScenario: {
      disputed: `{
  "stage": "05_tool_forge",
  "discovery": "tiered-semantic",
  "loadedSchemas": ["check_rate_policy"],
  "agencyStrategy": "review-loop",
  "executor": "node:vm | quickjs-wasm"
}`,
      clean: `{
  "stage": "05_tool_forge",
  "discovery": "tiered-semantic",
  "loadedSchemas": ["check_rate_policy"],
  "agencyStrategy": "single-gmi",
  "executor": "node:vm | quickjs-wasm"
}`,
    },
  },
  {
    id: 'llmCore',
    order: 6,
    code: '06',
    isInboundLayer: false,
    defaultCopy: {
      shortTitle: 'LLM Stream',
      microTag: '15-provider gateway',
      headline: '06 · LLM Stream: provider-agnostic token streaming',
      body: 'Streams typed TEXT_DELTA and structured Zod chunks across 15 model providers with automatic key-pool rotation and fallback chains.',
      latency: '310 ms TTFT',
      addedCost: '$0.000',
      writeback: 'Buffered pre-check',
    },
    payloadByScenario: {
      disputed: `{
  "stage": "06_llm_stream",
  "provider": "openai",
  "model": "gpt-4o-mini",
  "failoverProviders": 15,
  "chunk": "TEXT_DELTA",
  "streamMode": "micro-buffered"
}`,
      clean: `{
  "stage": "06_llm_stream",
  "provider": "openai",
  "model": "gpt-4o-mini",
  "failoverProviders": 15,
  "chunk": "TEXT_DELTA",
  "streamMode": "pass-through"
}`,
    },
  },
  {
    id: 'premiseGuard',
    order: 7,
    code: '07',
    isInboundLayer: false,
    defaultCopy: {
      shortTitle: 'PremiseGuard + Redactor',
      microTag: 'guard.check() · holdback',
      headline: '07 · PremiseGuard + Redactor: catch false claims and split secrets',
      body: 'Holds a rolling lookahead window for split-chunk secret redaction while checking disputed claims about earlier chats (for example, "as we agreed, 1,000 req/min") against stored memory.',
      latency: '182 ms check',
      addedCost: '$0.0016',
      writeback: 'Conflict flagged',
    },
    cleanOverrides: {
      body: 'Ordinary turns with no disputed prior-agreement cue bypass the verifier in under 0.1 ms at $0.000 while keeping the 24-character split-secret redactor active.',
      addedCost: '$0.000',
      writeback: 'Clean pass-through',
    },
    payloadByScenario: {
      disputed: `// guard.check() streaming envelope
{
  "stage": "07_premise_guard",
  "holdbackChars": 24,
  "premiseVerdict": "CONTRADICTION_CAUGHT",
  "evidenceTraceId": "mt_session1_turn4",
  "redactions": 0
}`,
      clean: `// guard.check() streaming envelope
{
  "stage": "07_premise_guard",
  "holdbackChars": 24,
  "cueGateMs": 0.06,
  "premiseVerdict": "BYPASSED_ORDINARY_TURN",
  "redactions": 0
}`,
    },
  },
  {
    id: 'verifiedEgress',
    order: 8,
    code: '08',
    isInboundLayer: false,
    defaultCopy: {
      shortTitle: 'Verified Egress + Commit',
      microTag: 'Stream + write-back gate',
      headline: '08 · Verified Egress + Commit: quarantine false premises before storage',
      body: 'Streams the grounded correction citing the recorded figure from Session 1 (120 req/min in this replay) and quarantines the contradicted user claim so it cannot poison Session 3 recall.',
      latency: '1.1 ms',
      addedCost: '$0.000',
      writeback: 'Quarantined (0 poisoned)',
    },
    cleanOverrides: {
      body: 'Flushes the verified reply stream to the active channel adapter and commits the speaker-tagged episodic turn to SQLite or Postgres.',
      addedCost: '$0.000',
      writeback: 'Committed to SQL store',
    },
    payloadByScenario: {
      disputed: `{
  "stage": "08_verified_egress",
  "replyStatus": "GROUNDED_PUSHBACK_SENT",
  "memoryWriteback": "QUARANTINED",
  "blockedClaim": "1,000 req/min",
  "preservedTrace": "mt_session1_turn4"
}`,
      clean: `{
  "stage": "08_verified_egress",
  "replyStatus": "STREAM_COMPLETED",
  "memoryWriteback": "COMMITTED",
  "savedTraceId": "mt_session2_turn2",
  "store": "@framers/sql-storage-adapter"
}`,
    },
  },
];

function normalizeInitialStage(
  defaultLayer?: GmiTurnLoopLayerId | GmiPipelineStageId,
): GmiPipelineStageId {
  if (!defaultLayer) return 'memory';
  if (defaultLayer === 'agency') return 'tools';
  const exists = STAGE_SPECS.some((s) => s.id === defaultLayer);
  return exists ? (defaultLayer as GmiPipelineStageId) : 'memory';
}

/**
 * Above-the-fold 8-Stage Inbound -> GMI Session Core -> Outbound Turn Circuit Workbench for `/gmi/`.
 *
 * - Replaces the legacy 7-ring orbital dots with an interactive 2-bus hardware/runtime schematic
 *   (`Inbound · 4 stages · ~14 ms local` -> `GMI Session Core` orthogonal bridge -> `Outbound · 4 stages · streaming`).
 * - Clicking `Inbound` illuminates stages `01..04`, marks `05..08` queued at >= 7.8:1 contrast, and cycles `01 -> 04`.
 * - Clicking `Outbound` jumps directly to stage `07` (`PremiseGuard + Redactor`), marks Inbound `✓ Completed · 14 ms`,
 *   illuminates `05..08`, and cycles `05 -> 08`.
 * - Auto-cycles stages every 4.8s when playing and pointer/focus are outside, with a live `guard.check()` monospace
 *   envelope & telemetry inspector below.
 */
export function GmiHeroTurnLoop({
  labels,
  defaultLayer = 'memory',
}: GmiHeroTurnLoopProps) {
  const uid = useId().replace(/:/g, '');
  const [activeId, setActiveId] = useState<GmiPipelineStageId>(() =>
    normalizeInitialStage(defaultLayer),
  );
  const [flowMode, setFlowMode] = useState<TurnLoopMode>('loop');
  const [scenario, setScenario] = useState<TraceScenario>('disputed');
  // SSR-safe: start paused so static HTML never animates under prefers-reduced-motion before hydration.
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPointerInside, setIsPointerInside] = useState<boolean>(false);
  const [isFocusInside, setIsFocusInside] = useState<boolean>(false);
  const [isUserStepAnnouncement, setIsUserStepAnnouncement] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const stageBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      setIsPlaying(true);
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsPlaying(!mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsPlaying(!e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const cycleSpecs = useMemo(() => {
    if (flowMode === 'inbound') return STAGE_SPECS.filter((s) => s.isInboundLayer);
    if (flowMode === 'outbound') return STAGE_SPECS.filter((s) => !s.isInboundLayer);
    return STAGE_SPECS;
  }, [flowMode]);

  useEffect(() => {
    setElapsedMs(0);
  }, [activeId, flowMode]);

  useEffect(() => {
    if (!isPlaying || isPointerInside || isFocusInside) return;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => prev + PROGRESS_TICK_MS);
    }, PROGRESS_TICK_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, isPointerInside, isFocusInside]);

  useEffect(() => {
    if (!isPlaying || isPointerInside || isFocusInside) return;
    if (elapsedMs < STEP_CYCLE_MS) return;
    setElapsedMs(0);
    setIsUserStepAnnouncement(false);
    const list = cycleSpecs.length > 0 ? cycleSpecs : STAGE_SPECS;
    const currentIdx = list.findIndex((s) => s.id === activeId);
    const nextSpec = list[(currentIdx + 1) % list.length] ?? list[0]!;
    setActiveId(nextSpec.id);
  }, [elapsedMs, isPlaying, isPointerInside, isFocusInside, cycleSpecs, activeId]);

  const handleCardBlurCapture = useCallback((event: FocusEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (!nextTarget || !cardRef.current?.contains(nextTarget)) {
      setIsFocusInside(false);
    }
  }, []);

  const handleSelectFlowMode = useCallback(
    (nextMode: TurnLoopMode) => {
      setIsUserStepAnnouncement(true);
      setFlowMode(nextMode);
      if (nextMode === 'inbound') {
        const cur = STAGE_SPECS.find((s) => s.id === activeId);
        if (!cur || !cur.isInboundLayer) {
          setActiveId('channels');
        }
      } else if (nextMode === 'outbound') {
        const cur = STAGE_SPECS.find((s) => s.id === activeId);
        if (!cur || cur.isInboundLayer) {
          setActiveId('premiseGuard');
        }
      }
      trackAgentosEvent('gmi_flow_mode_selected', { flowMode: nextMode });
    },
    [activeId],
  );

  const handleSelectStage = useCallback(
    (stageId: GmiPipelineStageId, focusButton = false) => {
      const targetSpec = STAGE_SPECS.find((s) => s.id === stageId) ?? STAGE_SPECS[3]!;
      setIsPlaying(false);
      setIsUserStepAnnouncement(true);
      setActiveId(targetSpec.id);
      if (flowMode === 'inbound' && !targetSpec.isInboundLayer) {
        setFlowMode('outbound');
      } else if (flowMode === 'outbound' && targetSpec.isInboundLayer) {
        setFlowMode('inbound');
      }
      if (focusButton) {
        stageBtnRefs.current[targetSpec.id]?.focus();
      }
      trackAgentosEvent('gmi_pipeline_stage_selected', {
        stageId: targetSpec.id,
        direction: targetSpec.isInboundLayer ? 'inbound' : 'outbound',
      });
    },
    [flowMode],
  );

  const handleStepDelta = useCallback(
    (delta: -1 | 1) => {
      const list = cycleSpecs.length > 0 ? cycleSpecs : STAGE_SPECS;
      const curIdx = list.findIndex((s) => s.id === activeId);
      const baseIdx = curIdx === -1 ? 0 : curIdx;
      const nextSpec = list[(baseIdx + delta + list.length) % list.length] ?? list[0]!;
      setIsPlaying(false);
      setIsUserStepAnnouncement(true);
      setActiveId(nextSpec.id);
      trackAgentosEvent('gmi_pipeline_stage_selected', {
        stageId: nextSpec.id,
        direction: nextSpec.isInboundLayer ? 'inbound' : 'outbound',
      });
    },
    [cycleSpecs, activeId],
  );

  const handleStageKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, stageId: GmiPipelineStageId) => {
      const idx = STAGE_SPECS.findIndex((s) => s.id === stageId);
      if (idx === -1) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        const next = STAGE_SPECS[(idx + 1) % STAGE_SPECS.length]!;
        handleSelectStage(next.id, true);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = STAGE_SPECS[(idx - 1 + STAGE_SPECS.length) % STAGE_SPECS.length]!;
        handleSelectStage(prev.id, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        handleSelectStage(STAGE_SPECS[0]!.id, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        handleSelectStage(STAGE_SPECS[STAGE_SPECS.length - 1]!.id, true);
      }
    },
    [handleSelectStage],
  );

  const activeSpec = STAGE_SPECS.find((s) => s.id === activeId) ?? STAGE_SPECS[3]!;
  const progressRatio = isPlaying ? Math.min(1, elapsedMs / STEP_CYCLE_MS) : 0;

  const resolveStageCopy = useCallback(
    (spec: PipelineStageSpec): GmiStageLocalizedCopy => {
      const override = labels.stages?.[spec.id];
      const base: GmiStageLocalizedCopy = {
        ...spec.defaultCopy,
        ...override,
      };
      if (scenario === 'clean' && spec.cleanOverrides) {
        return {
          ...base,
          ...spec.cleanOverrides,
        };
      }
      return base;
    },
    [labels.stages, scenario],
  );

  const activeCopy = resolveStageCopy(activeSpec);
  const captionHeadline = activeCopy.headline;
  const captionBody = activeCopy.body;

  const inboundStages = STAGE_SPECS.slice(0, 4);
  const outboundStages = STAGE_SPECS.slice(4, 8);
  const isQuarantinedView =
    scenario === 'disputed' && (flowMode === 'outbound' || activeSpec.order >= 7);

  const bridgePathId = `gmiBridgePath-${uid}`;
  const bridgePathD = 'M 525 2 L 525 26 L 75 26 L 75 50';

  const inboundHeaderText = labels.inboundBusLabel ?? 'Inbound · 4 stages · ~14 ms local';
  const inboundCompletedText = labels.inboundCompletedBadge ?? 'Completed · 14 ms';
  const outboundHeaderText = labels.outboundBusLabel ?? 'Outbound · 4 stages · streaming';
  const outboundQueuedText = labels.outboundQueuedBadge ?? 'Queued · awaits recall';
  const bridgeTitleText = labels.bridgeTitle ?? 'GMI Session Core';
  const bridgeMetaText = labels.bridgeMeta ?? 'SQLite / Postgres · 15 providers';
  const quarantinedText = labels.quarantinedBadge ?? 'Quarantined';
  const committedText = labels.committedBadge ?? 'Committed';

  return (
    <div
      ref={cardRef}
      role="region"
      aria-label={labels.cardAria}
      onMouseEnter={() => setIsPointerInside(true)}
      onMouseLeave={() => setIsPointerInside(false)}
      onFocusCapture={() => setIsFocusInside(true)}
      onBlurCapture={handleCardBlurCapture}
      className="overflow-hidden rounded-[12px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] shadow-sm"
    >
      {/* Single-Row Top Workbench Bar (HorizontalScrollStrip handles narrow 320px-390px viewports) */}
      <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/65 px-3 py-2 sm:px-4">
        <HorizontalScrollStrip
          ariaLabel={labels.modeStripAria}
          scrollLeftLabel={labels.scrollLeft}
          scrollRightLabel={labels.scrollRight}
          hideScrollbar
          stepPx={180}
        >
          <div className="flex min-w-full flex-nowrap items-center justify-between gap-2">
            <div className="shrink-0 text-[15px] font-semibold text-[var(--color-text-primary)] tabular-nums whitespace-nowrap">
              {labels.headerPrefix} · {activeSpec.code} / 08
            </div>

            <div className="flex shrink-0 flex-nowrap items-center gap-1.5">
              {/* Segmented Inbound | Outbound | Full Loop switch */}
              <div
                role="group"
                aria-label={labels.modeStripAria}
                className="inline-flex flex-nowrap items-center gap-0.5 rounded-[8px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] p-0.5"
              >
                {(
                  [
                    { id: 'inbound', label: labels.modeInbound },
                    { id: 'outbound', label: labels.modeOutbound },
                    { id: 'loop', label: labels.modeFull },
                  ] as const
                ).map((m) => {
                  const selected = flowMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectFlowMode(m.id)}
                      className={`inline-flex min-h-[40px] sm:min-h-[36px] shrink-0 items-center justify-center rounded-[6px] px-2.5 text-[14px] whitespace-nowrap transition-colors duration-[120ms] cursor-pointer ${
                        selected
                          ? 'ao-pathway-pill-active font-semibold'
                          : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Previous / Next Stage Stepper */}
              <div className="inline-flex shrink-0 items-center rounded-[8px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)]">
                <button
                  type="button"
                  onClick={() => handleStepDelta(-1)}
                  aria-label={labels.prevStageAria ?? 'Previous pipeline stage'}
                  className="inline-flex min-h-[40px] min-w-[38px] sm:min-h-[36px] sm:min-w-[34px] items-center justify-center rounded-l-[7px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-background-tertiary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span
                  aria-hidden="true"
                  className="h-5 w-px bg-[var(--color-border-primary)]"
                />
                <button
                  type="button"
                  onClick={() => handleStepDelta(1)}
                  aria-label={labels.nextStageAria ?? 'Next pipeline stage'}
                  className="inline-flex min-h-[40px] min-w-[38px] sm:min-h-[36px] sm:min-w-[34px] items-center justify-center rounded-r-[7px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-background-tertiary)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Pause / Play */}
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-pressed={isPlaying}
                aria-label={isPlaying ? labels.pauseAria : labels.playAria}
                className="inline-flex min-h-[40px] sm:min-h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-2.5 text-[14px] font-medium text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{labels.pauseLabel}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{labels.playLabel}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </HorizontalScrollStrip>
      </div>

      {/* 2.5px Auto-Cycling Progress Bar */}
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full overflow-hidden border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)]"
      >
        <div
          className="h-full w-full origin-left bg-[var(--color-accent-primary)] transition-transform duration-75 ease-linear"
          style={{ transform: `scaleX(${progressRatio.toFixed(4)})` } as CSSProperties}
        />
      </div>

      {/* 8-Stage Inbound -> GMI Session Core -> Outbound Turn Circuit */}
      <div
        role="group"
        aria-label={labels.svgAria}
        className="ao-dot-field relative px-3.5 py-3.5 sm:px-4 sm:py-4"
      >
        {/* INBOUND BUS ROW */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  flowMode === 'outbound'
                    ? 'bg-[var(--ao-good)]'
                    : 'bg-[var(--ao-beam-cyan)]'
                }`}
              />
              <span className="font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
                {inboundHeaderText}
              </span>
            </div>

            {flowMode === 'outbound' && (
              <span className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--ao-good-cell)] bg-[var(--color-background-primary)] px-2 py-0.5 font-mono text-[14px] font-semibold text-[var(--ao-good)]">
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{inboundCompletedText}</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {inboundStages.map((spec, idx) => {
              const isInboundLayer = spec.isInboundLayer;
              const isBusActive =
                flowMode === 'loop' ||
                (flowMode === 'inbound' && isInboundLayer) ||
                (flowMode === 'outbound' && !isInboundLayer);
              const isCompletedPreBus = flowMode === 'outbound' && isInboundLayer;
              const isSelected = spec.id === activeId;
              const stageCopy = resolveStageCopy(spec);

              return (
                <div key={spec.id} className="relative flex items-stretch">
                  <button
                    ref={(el) => {
                      stageBtnRefs.current[spec.id] = el;
                    }}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectStage(spec.id)}
                    onKeyDown={(e) => handleStageKeyDown(e, spec.id)}
                    className={`group flex min-h-[82px] w-full flex-col justify-between rounded-[9px] border p-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                      isSelected
                        ? 'border-[2px] border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] shadow-xs'
                        : isCompletedPreBus
                          ? 'border-[var(--ao-good-cell)] bg-[var(--color-background-primary)] hover:border-[var(--color-accent-primary)]'
                          : isBusActive
                            ? 'border-[var(--ao-edge)] bg-[var(--color-background-primary)] hover:border-[var(--color-accent-primary)]'
                            : 'border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/55'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span
                        className={`font-mono text-[14px] font-bold tabular-nums ${
                          isSelected
                            ? 'text-[var(--ao-pill-cyan-ink)]'
                            : isCompletedPreBus
                              ? 'text-[var(--ao-good)]'
                              : 'text-[var(--color-text-link)]'
                        }`}
                      >
                        {spec.code}
                      </span>
                      {isCompletedPreBus ? (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[var(--ao-good)]"
                          aria-hidden="true"
                        />
                      ) : idx < 3 ? (
                        <span
                          aria-hidden="true"
                          className={`font-mono text-[14px] font-bold ${
                            isSelected
                              ? 'text-[var(--ao-pill-cyan-ink)]'
                              : 'text-[var(--color-text-secondary)]'
                          }`}
                        >
                          →
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`font-mono text-[14px] font-bold ${
                            isSelected
                              ? 'text-[var(--ao-pill-cyan-ink)]'
                              : 'text-[var(--color-text-secondary)]'
                          }`}
                        >
                          ↓
                        </span>
                      )}
                    </div>

                    <div className="mt-1">
                      <div
                        className={`text-[14px] font-semibold leading-[1.25] ${
                          isSelected
                            ? 'text-[var(--ao-pill-cyan-ink)]'
                            : 'text-[var(--color-text-primary)]'
                        }`}
                      >
                        {stageCopy.shortTitle}
                      </div>
                      <div
                        className={`mt-0.5 font-mono text-[14px] leading-[1.25] ${
                          isSelected
                            ? 'text-[var(--ao-pill-cyan-ink)]'
                            : 'text-[var(--color-text-secondary)]'
                        }`}
                      >
                        {stageCopy.microTag}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER ORTHOGONAL BRIDGE: 04 Hybrid Recall -> GMI Session Core -> 05 Tool Forge */}
        <div className="relative my-2">
          {/* Desktop / Tablet orthogonal SVG trace */}
          <svg
            viewBox="0 0 600 52"
            aria-hidden="true"
            className="hidden sm:block h-[48px] w-full select-none"
          >
            <path
              id={bridgePathId}
              d={bridgePathD}
              fill="none"
              stroke={
                flowMode === 'inbound'
                  ? 'var(--ao-edge)'
                  : 'var(--ao-beam-cyan)'
              }
              strokeWidth={flowMode === 'inbound' ? '1.6' : '2.2'}
              strokeDasharray={flowMode === 'inbound' ? '5 4' : undefined}
            />
            {/* Arrowhead dropping orthogonally into 05 Tool Forge */}
            <polygon
              points="75,51 70,42 80,42"
              fill={
                flowMode === 'inbound'
                  ? 'var(--ao-edge)'
                  : 'var(--ao-beam-cyan)'
              }
            />
            {isPlaying && flowMode !== 'inbound' && (
              <circle r="4" fill="var(--ao-beam-cyan)" opacity="0">
                <animateMotion path={bridgePathD} dur="1.8s" repeatCount="indefinite" />
                <animate
                  attributeName="opacity"
                  values="0;1;1;0"
                  dur="1.8s"
                  repeatCount="indefinite"
                />
              </circle>
            )}
          </svg>

          {/* Centered GMI Session Core Bridge Node */}
          <div className="sm:absolute sm:inset-0 flex items-center justify-center pointer-events-none">
            <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-3.5 py-1 shadow-xs">
              <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                {bridgeTitleText}
              </span>
              <span aria-hidden="true" className="text-[14px] text-[var(--color-text-secondary)]">
                ·
              </span>
              <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
                {bridgeMetaText}
              </span>
            </div>
          </div>
        </div>

        {/* OUTBOUND BUS ROW */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  flowMode === 'inbound'
                    ? 'bg-[var(--ao-glyph)]'
                    : 'bg-[var(--ao-beam-indigo)]'
                }`}
              />
              <span
                className={`font-mono text-[14px] font-semibold ${
                  flowMode === 'inbound'
                    ? 'text-[#4A536B] dark:text-[#9AA6C4]'
                    : 'text-[var(--color-text-primary)]'
                }`}
              >
                {outboundHeaderText}
              </span>
            </div>

            {flowMode === 'inbound' ? (
              <span className="inline-flex items-center rounded-[5px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-2 py-0.5 font-mono text-[14px] font-medium text-[#4A536B] dark:text-[#9AA6C4]">
                {outboundQueuedText}
              </span>
            ) : (
              <div
                role="group"
                aria-label={labels.scenarioGroupAria ?? 'Turn premise trace scenario'}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={scenario === 'disputed'}
                  onClick={() => setScenario('disputed')}
                  className={`rounded-[4px] px-2 py-0.5 font-mono text-[14px] transition-colors cursor-pointer ${
                    scenario === 'disputed'
                      ? 'bg-[var(--ao-pill-rose-bg)] font-semibold text-[var(--ao-pill-rose-ink)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {labels.scenarioDisputedLabel ?? 'False claim'}
                </button>
                <button
                  type="button"
                  aria-pressed={scenario === 'clean'}
                  onClick={() => setScenario('clean')}
                  className={`rounded-[4px] px-2 py-0.5 font-mono text-[14px] transition-colors cursor-pointer ${
                    scenario === 'clean'
                      ? 'bg-[var(--ao-pill-cyan-bg)] font-semibold text-[var(--ao-pill-cyan-ink)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {labels.scenarioCleanLabel ?? 'Clean turn'}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {outboundStages.map((spec, idx) => {
              const isInboundLayer = spec.isInboundLayer;
              const isBusActive =
                flowMode === 'loop' ||
                (flowMode === 'inbound' && isInboundLayer) ||
                (flowMode === 'outbound' && !isInboundLayer);
              const isQueued = flowMode === 'inbound' && !isInboundLayer;
              const isSelected = spec.id === activeId;
              const isEgressNode = spec.id === 'verifiedEgress';
              const showQuarantineStyle = isEgressNode && isQuarantinedView && !isQueued;
              const stageCopy = resolveStageCopy(spec);

              return (
                <div key={spec.id} className="relative flex items-stretch">
                  <button
                    ref={(el) => {
                      stageBtnRefs.current[spec.id] = el;
                    }}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectStage(spec.id)}
                    onKeyDown={(e) => handleStageKeyDown(e, spec.id)}
                    className={`group flex min-h-[86px] w-full flex-col justify-between rounded-[9px] p-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                      showQuarantineStyle
                        ? isSelected
                          ? 'border-[2px] border-dashed border-[var(--ao-pill-rose-border)] bg-[var(--ao-pill-rose-bg)] shadow-xs'
                          : 'border-[1.5px] border-dashed border-[var(--ao-pill-rose-border)] bg-[var(--color-background-primary)] hover:bg-[var(--ao-pill-rose-bg)]/60'
                        : isSelected
                          ? 'border-[2px] border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] shadow-xs'
                          : isBusActive
                            ? 'border border-[var(--ao-edge)] bg-[var(--color-background-primary)] hover:border-[var(--color-accent-primary)]'
                            : 'border border-dashed border-[var(--ao-edge)]/80 bg-[var(--color-background-primary)]/85 hover:border-[var(--color-accent-primary)]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={`font-mono text-[14px] font-bold tabular-nums ${
                          isQueued
                            ? 'text-[#4A536B] dark:text-[#9AA6C4]'
                            : showQuarantineStyle
                              ? 'text-[var(--ao-pill-rose-ink)]'
                              : isSelected
                                ? 'text-[var(--ao-pill-cyan-ink)]'
                                : 'text-[var(--color-text-link)]'
                        }`}
                      >
                        {spec.code}
                      </span>

                      {isEgressNode ? (
                        <span
                          className={`inline-flex items-center rounded-[4px] border px-1.5 py-0.5 font-mono text-[14px] font-semibold leading-tight ${
                            isQueued
                              ? 'border-[var(--ao-edge)] text-[#4A536B] dark:text-[#9AA6C4]'
                              : showQuarantineStyle
                                ? 'border-[var(--ao-pill-rose-border)] bg-[var(--ao-pill-rose-bg)] text-[var(--ao-pill-rose-ink)]'
                                : 'border-[var(--ao-good-cell)] bg-[var(--color-background-secondary)] text-[var(--ao-good)]'
                          }`}
                        >
                          {showQuarantineStyle ? quarantinedText : committedText}
                        </span>
                      ) : idx < 3 ? (
                        <span
                          aria-hidden="true"
                          className={`font-mono text-[14px] font-bold ${
                            isQueued
                              ? 'text-[#4A536B] dark:text-[#9AA6C4]'
                              : isSelected
                                ? 'text-[var(--ao-pill-cyan-ink)]'
                                : 'text-[var(--color-text-secondary)]'
                          }`}
                        >
                          →
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-1">
                      <div
                        className={`text-[14px] font-semibold leading-[1.25] ${
                          isQueued
                            ? 'text-[#4A536B] dark:text-[#9AA6C4]'
                            : showQuarantineStyle && isSelected
                              ? 'text-[var(--ao-pill-rose-ink)]'
                              : isSelected
                                ? 'text-[var(--ao-pill-cyan-ink)]'
                                : 'text-[var(--color-text-primary)]'
                        }`}
                      >
                        {stageCopy.shortTitle}
                      </div>
                      <div
                        className={`mt-0.5 font-mono text-[14px] leading-[1.25] ${
                          isQueued
                            ? 'text-[#4A536B] dark:text-[#9AA6C4]'
                            : showQuarantineStyle && isSelected
                              ? 'text-[var(--ao-pill-rose-ink)]'
                              : isSelected
                                ? 'text-[var(--ao-pill-cyan-ink)]'
                                : 'text-[var(--color-text-secondary)]'
                        }`}
                      >
                        {stageCopy.microTag}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Bottom Split Inspector: Monospace Stage Envelope (Left) + Plain-English Explanation & Telemetry (Right) */}
      <div
        role="status"
        aria-live={isUserStepAnnouncement ? 'polite' : 'off'}
        className="grid grid-cols-1 gap-3.5 border-t border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/60 p-3.5 sm:p-4 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
      >
        {/* Left Pane: Monospace Stage Payload / guard.check() Envelope */}
        <div className="flex min-w-0 flex-col justify-start gap-2 rounded-[9px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-3">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-primary)] pb-1.5">
            <span className="font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
              {labels.envelopeHeading ?? 'Live Runtime Envelope'}
            </span>
            <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
              {activeSpec.isInboundLayer ? 'Inbound' : 'Outbound'} · {activeSpec.code}
            </span>
          </div>
          <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[14px] leading-[1.45] text-[var(--color-text-primary)]">
            <code>{activeSpec.payloadByScenario[scenario]}</code>
          </pre>
        </div>

        {/* Right Pane: Stage Explanation + 3 Telemetry Rows */}
        <div className="flex min-w-0 flex-col justify-between gap-3">
          <div>
            <p className="m-0 text-[17px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
              {captionHeadline}
            </p>
            <p className="m-0 mt-1 text-[15.5px] leading-[1.5] text-[var(--color-text-secondary)]">
              {captionBody}
            </p>
          </div>

          <dl className="m-0 divide-y divide-[var(--color-border-primary)] rounded-[9px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] text-[14px]">
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <dt className="font-medium text-[var(--color-text-secondary)]">
                {labels.telemetryLatencyLabel ?? 'Latency'}
              </dt>
              <dd className="m-0 font-mono font-semibold text-[var(--color-text-primary)] tabular-nums">
                {activeCopy.latency}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <dt className="font-medium text-[var(--color-text-secondary)]">
                {labels.telemetryCostLabel ?? 'Added LLM Cost'}
              </dt>
              <dd className="m-0 font-mono font-semibold text-[var(--color-text-primary)] tabular-nums">
                {activeCopy.addedCost}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <dt className="font-medium text-[var(--color-text-secondary)]">
                {labels.telemetryWritebackLabel ?? 'Memory Write-back'}
              </dt>
              <dd className="m-0">
                <span
                  className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 font-mono text-[14px] font-semibold ${
                    activeCopy.writeback.startsWith('Quarantined') ||
                    activeCopy.writeback.startsWith('Conflict')
                      ? 'border-[var(--ao-pill-rose-border)] bg-[var(--ao-pill-rose-bg)] text-[var(--ao-pill-rose-ink)]'
                      : 'border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] text-[var(--ao-pill-cyan-ink)]'
                  }`}
                >
                  {activeCopy.writeback}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
