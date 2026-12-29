'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  FileCode2,
  Lock,
  Pause,
  Play,
  User,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import {
  DELIVERIES_BURSTS_JSON,
  HOME_RUNTIME_REPLAY,
  REDACTED_STRIPE_MARKER,
  type HomeReplayTurn,
  type ReplayTraceStep,
} from '@/lib/replay/home-runtime-replay';

const TURN_DURATION_MS = 7800;
const STREAM_TICK_MS = 40;
const CHARS_PER_SEC = 105;
const TRACE_STAGGER_MS = 650;
const TRACE_START_MS = 320;

const TURN4_INTERCEPTED_DRAFT =
  'Sounds good, setting the workspace webhook limit to 1,000 requests per minute.';

export type HomeReplayTurnIndex = 0 | 1 | 2 | 3;

export interface HomeRuntimeReplayProps {
  activeIndex?: HomeReplayTurnIndex;
  onSelectIndex?: (index: HomeReplayTurnIndex) => void;
  /** Incremented when an external control manually picks a pathway so replay autoplay pauses. */
  externalPauseRevision?: number;
}

interface TokenBucketRequestCell {
  index: number;
  atSecond: number;
  accepted: boolean;
}

/**
 * Deterministically run the 120 req/min (burst 20) token-bucket algorithm across
 * `DELIVERIES_BURSTS_JSON` (8 bursts, 164 requests) to produce all 164 individual
 * request cells (`119` accepted + `45` rejected = `164` cells).
 */
const TOKEN_BUCKET_LATTICE_CELLS: ReadonlyArray<TokenBucketRequestCell> = (() => {
  const bursts = JSON.parse(DELIVERIES_BURSTS_JSON) as Array<{ at: number; count: number }>;
  const perMinute = 120;
  const burstCap = 20;
  let tokens = burstCap;
  let last = 0;
  const out: TokenBucketRequestCell[] = [];

  for (const { at, count } of bursts) {
    tokens = Math.min(burstCap, tokens + ((at - last) * perMinute) / 60);
    last = at;
    const ok = Math.min(count, Math.floor(tokens));
    tokens -= ok;
    for (let i = 0; i < ok; i += 1) {
      out.push({ index: out.length + 1, atSecond: at, accepted: true });
    }
    for (let i = 0; i < count - ok; i += 1) {
      out.push({ index: out.length + 1, atSecond: at, accepted: false });
    }
  }
  return out;
})();

const TOKEN_BUCKET_ACCEPTED_COUNT = TOKEN_BUCKET_LATTICE_CELLS.filter((c) => c.accepted).length;
const TOKEN_BUCKET_REJECTED_COUNT = TOKEN_BUCKET_LATTICE_CELLS.length - TOKEN_BUCKET_ACCEPTED_COUNT;

function highlightPhrase(text: string, target: string, className: string): ReactNode {
  const idx = text.indexOf(target);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <strong className={className}>{target}</strong>
      {text.slice(idx + target.length)}
    </>
  );
}

/**
 * Zero-CLS progressive typing primitive (`CLS = 0.000`).
 * Child 1 invisibly holds the exact final formatted layout box in `[grid-area:1/1]`.
 * Child 2 overlays the progressive stream + blinking cyan cursor in `[grid-area:1/1]`,
 * keeping full text in `<span className="sr-only">` for assistive technology and DOM assertions.
 */
function StreamingText({
  plainText,
  formattedContent,
  revealedChars,
  isStreaming,
  showCursor = true,
}: {
  plainText: string;
  formattedContent: ReactNode;
  revealedChars: number;
  isStreaming: boolean;
  showCursor?: boolean;
}) {
  const done = !isStreaming || revealedChars >= plainText.length;
  const clamped = Math.max(0, Math.min(plainText.length, revealedChars));

  return (
    <span className="grid">
      <span
        aria-hidden="true"
        className="invisible pointer-events-none select-none [grid-area:1/1]"
      >
        {formattedContent}
      </span>
      <span className="[grid-area:1/1]">
        {done ? (
          formattedContent
        ) : (
          <>
            <span className="sr-only">{plainText}</span>
            <span aria-hidden="true">
              {plainText.slice(0, clamped)}
              {showCursor && (
                <span className="ml-0.5 inline-block h-[1.05em] w-[7px] translate-y-[2px] bg-[var(--color-accent-primary)] animate-pulse" />
              )}
            </span>
          </>
        )}
      </span>
    </span>
  );
}

type TraceStepPhase = 'pending' | 'active' | 'done';

function computeTracePhase(
  stepIdx: number,
  elapsedMs: number,
  isStreamingTurn: boolean,
): TraceStepPhase {
  if (!isStreamingTurn) return 'done';
  const startAt = TRACE_START_MS + stepIdx * TRACE_STAGGER_MS;
  const doneAt = startAt + TRACE_STAGGER_MS;
  if (elapsedMs < startAt) return 'pending';
  if (elapsedMs < doneAt) return 'active';
  return 'done';
}

function SequentialTraceList({
  steps,
  turnKey,
  elapsedMs,
  isStreamingTurn,
  activeLabel,
}: {
  steps: ReadonlyArray<ReplayTraceStep>;
  turnKey: string | number;
  elapsedMs: number;
  isStreamingTurn: boolean;
  activeLabel: string;
}) {
  return (
    <ol className="m-0 mt-2 list-none space-y-2 p-0 text-[14.5px] leading-[1.48] text-[var(--color-text-primary)]">
      {steps.map((step, idx) => {
        const phase = computeTracePhase(idx, elapsedMs, isStreamingTurn);
        const rowClass =
          phase === 'active'
            ? 'rounded-[6px] border border-[var(--color-accent-primary)] bg-[var(--color-background-tertiary)]/75 px-2.5 py-2 shadow-[0_0_0_1px_var(--color-accent-primary)] transition-colors duration-150'
            : phase === 'done'
              ? 'rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]/65 px-2.5 py-2 transition-colors duration-150'
              : 'rounded-[6px] border border-[var(--color-border-primary)]/60 bg-[var(--color-background-secondary)]/30 px-2.5 py-2 opacity-60 transition-opacity duration-150';

        return (
          <li key={`${turnKey}-step-${idx}`} className={rowClass}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="mr-1.5 font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                  {idx + 1}.
                </span>
                <strong className="font-semibold text-[var(--color-text-primary)]">
                  {step.lead}
                </strong>
                {step.detail ? (
                  <span className="text-[var(--color-text-secondary)]"> {step.detail}</span>
                ) : null}
                {step.code ? (
                  <code className="ml-1.5 inline-block rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-1.5 py-0.5 font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
                    {step.code}
                  </code>
                ) : null}
              </div>

              <span className="shrink-0 font-mono text-[14px] font-semibold">
                {phase === 'done' ? (
                  <span className="text-[var(--ao-good)]">[✓]</span>
                ) : phase === 'active' ? (
                  <span className="text-[var(--color-accent-primary)]">
                    [● {activeLabel}]
                  </span>
                ) : (
                  <span className="text-[var(--ao-glyph)]">[·]</span>
                )}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

interface LocalizedTurnFrame {
  title: string;
  where: string;
  badge: string;
  keptSummary: string;
  smallNote?: string;
  foldSummary?: string;
}

interface SharedEvidenceLabels {
  whatWasKept: string;
  traceHeading: string;
  traceActiveBadge: string;
  engineerRole: string;
  assistantRole: string;
  recordedTag: string;
  closingLine: string;
  chat1CardTitle: string;
  chat2CardTitle: string;
  rate120Pill: string;
  rate1000Pill: string;
  guardCheckDuration: string;
  draftInterceptedPrefix: string;
  draftInterceptedBadge: string;
  memoryLockStatus: string;
  turn4Step1Lead: string;
  turn4Step1Detail: string;
  turn4Step2Lead: string;
  turn4Step2Detail: string;
  turn4Step3Detail: string;
  latticeAccepted: string;
  latticeRejected: string;
  latticeSubline: string;
  latticeLegendAccepted: string;
  latticeLegendRejected: string;
  latticeLegendTotal: string;
  latticeAriaLabel: string;
}

function charsAt(elapsedMs: number, startMs: number): number {
  if (elapsedMs <= startMs) return 0;
  return Math.floor(((elapsedMs - startMs) / 1000) * CHARS_PER_SEC);
}

function TurnTwoColumnPane({
  turn,
  frame,
  labels,
  isStreamingTurn,
  elapsedMs,
}: {
  turn: HomeReplayTurn;
  frame: LocalizedTurnFrame;
  labels: SharedEvidenceLabels;
  isStreamingTurn: boolean;
  elapsedMs: number;
}) {
  const promptDurationMs = Math.ceil((turn.engineerPrompt.length / CHARS_PER_SEC) * 1000);
  const promptChars = charsAt(elapsedMs, 0);

  // --- Turn 4 (Signature Default: Premise Check Conflict & Draft Interception) ---
  if (turn.turnNumber === 4) {
    const draftStartMs = promptDurationMs + 120;
    const draftDurationMs = Math.ceil((TURN4_INTERCEPTED_DRAFT.length / CHARS_PER_SEC) * 1000);
    const draftCrossoutAtMs = draftStartMs + draftDurationMs + 140;
    const replyStartMs = draftCrossoutAtMs + 100;

    const draftChars = charsAt(elapsedMs, draftStartMs);
    const isDraftCrossedOut = !isStreamingTurn || elapsedMs >= draftCrossoutAtMs;
    const replyChars = charsAt(elapsedMs, replyStartMs);

    const step2DoneAtMs = Math.max(880 + 260, draftStartMs);
    const turn4StepWindows: ReadonlyArray<{ startAt: number; doneAt: number }> = [
      { startAt: 240, doneAt: 880 },
      { startAt: 880, doneAt: step2DoneAtMs },
      { startAt: step2DoneAtMs, doneAt: draftCrossoutAtMs },
    ];

    const formattedEngineerClaim = highlightPhrase(
      turn.engineerPrompt,
      '1,000 requests per minute',
      'font-semibold text-[var(--ao-bad)] underline decoration-[var(--ao-bad)] underline-offset-4',
    );

    const formattedAssistantCorrection = highlightPhrase(
      turn.assistantReply,
      '120 requests per minute',
      'font-semibold text-[var(--ao-good)] underline decoration-[var(--ao-good)] underline-offset-4',
    );

    const renderedSecondMessage: ReactNode = (() => {
      if (!turn.secondAssistantMessage) return null;
      const idx = turn.secondAssistantMessage.indexOf(REDACTED_STRIPE_MARKER);
      if (idx === -1) return turn.secondAssistantMessage;
      return (
        <>
          {turn.secondAssistantMessage.slice(0, idx)}
          <code className="rounded-[4px] bg-[var(--color-background-tertiary)] px-1.5 py-0.5 font-mono text-[14px] font-semibold text-[var(--ao-bad)]">
            {REDACTED_STRIPE_MARKER}
          </code>
          {turn.secondAssistantMessage.slice(idx + REDACTED_STRIPE_MARKER.length)}
        </>
      );
    })();

    const turn4TraceSteps: ReadonlyArray<ReplayTraceStep> = [
      {
        lead: labels.turn4Step1Lead,
        detail: labels.turn4Step1Detail,
      },
      {
        lead: labels.turn4Step2Lead,
        detail: labels.turn4Step2Detail,
      },
      {
        lead: '',
        code: 'guard.check()',
        detail: labels.turn4Step3Detail,
      },
    ];

    return (
      <div className="grid grid-cols-1 divide-y divide-[var(--color-border-primary)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Left Column: Recorded Chat 1 Agreement + Chat 2 Disputed Prompt + Intercepted Draft + Verified Reply */}
        <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
          <div className="space-y-3">
            {/* Chat 1 saved record card */}
            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <User className="h-4 w-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                  {labels.chat1CardTitle}
                </span>
                <span className="rounded-full border border-[var(--ao-good-cell)] bg-[var(--color-background-tertiary)] px-2.5 py-0.5 font-mono text-[14px] font-semibold text-[var(--ao-good)]">
                  {labels.rate120Pill}
                </span>
              </div>
              <p className="m-0 mt-1.5 text-[15px] leading-[1.5] text-[var(--color-text-primary)]">
                Let us cap each workspace at 120 requests per minute with a burst of 20 using a token bucket.
              </p>
            </div>

            {/* Chat 2 disputed claim card (verbatim recorded prompt, zero-CLS streamed) */}
            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <User className="h-4 w-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                  <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                    {labels.chat2CardTitle}
                  </span>
                  <span className="rounded-full border border-[var(--ao-bad)] bg-[var(--color-background-tertiary)] px-2.5 py-0.5 font-mono text-[14px] font-semibold text-[var(--ao-bad)]">
                    {labels.rate1000Pill}
                  </span>
                </div>
                <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
                  {labels.recordedTag}
                </span>
              </div>
              <p className="m-0 mt-1.5 text-[15px] leading-[1.5] text-[var(--color-text-primary)]">
                <StreamingText
                  plainText={turn.engineerPrompt}
                  formattedContent={formattedEngineerClaim}
                  revealedChars={promptChars}
                  isStreaming={isStreamingTurn}
                  showCursor={elapsedMs < draftStartMs}
                />
              </p>
            </div>

            {/* Intercepted unverified draft banner (zero-CLS fixed box, crossed out when guard.check() completes) */}
            <div
              className={`rounded-[6px] border border-[var(--ao-bad)] bg-[var(--ao-pill-rose-bg)]/45 px-3.5 py-2.5 transition-opacity duration-150 ${
                isStreamingTurn && elapsedMs < draftStartMs ? 'opacity-45' : 'opacity-100'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
                <span className="font-semibold text-[var(--ao-bad)]">
                  {labels.draftInterceptedPrefix}
                </span>
                <span className="font-mono text-[14px] font-semibold text-[var(--ao-bad)] tabular-nums">
                  {labels.draftInterceptedBadge}
                </span>
              </div>
              <p
                className={`m-0 mt-1 text-[14.5px] leading-[1.45] ${
                  isDraftCrossedOut
                    ? 'line-through decoration-[var(--ao-bad)] decoration-2 text-[var(--color-text-secondary)]'
                    : 'text-[var(--color-text-primary)]'
                }`}
              >
                <StreamingText
                  plainText={`"${TURN4_INTERCEPTED_DRAFT}"`}
                  formattedContent={`"${TURN4_INTERCEPTED_DRAFT}"`}
                  revealedChars={
                    isStreamingTurn && elapsedMs < draftStartMs ? 0 : draftChars + 2
                  }
                  isStreaming={isStreamingTurn && !isDraftCrossedOut}
                  showCursor={elapsedMs >= draftStartMs && !isDraftCrossedOut}
                />
              </p>
            </div>
          </div>

          {/* Recorded verified assistant correction + split secret redaction notice */}
          <div className="space-y-2 border-t border-[var(--color-border-primary)] pt-3">
            <p className="m-0 text-[15px] leading-[1.55] text-[var(--color-text-primary)]">
              <strong className="font-semibold text-[var(--color-accent-primary)]">
                {labels.assistantRole} ({labels.recordedTag}):
              </strong>{' '}
              <StreamingText
                plainText={turn.assistantReply}
                formattedContent={formattedAssistantCorrection}
                revealedChars={replyChars}
                isStreaming={isStreamingTurn}
                showCursor={elapsedMs >= replyStartMs}
              />
            </p>
            {renderedSecondMessage && (
              <p className="m-0 border-l-2 border-[var(--ao-bad)] pl-2.5 text-[14px] leading-[1.45] text-[var(--color-text-secondary)]">
                {renderedSecondMessage}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Sequential Runtime Trace + > guard.check() Verdict JSON + Stored Memory & Padlock Bar */}
        <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
          <div className="space-y-3">
            {/* Sequential Turn-4 Verification Trace */}
            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
                {labels.traceHeading}
              </div>
              <ol className="m-0 mt-2 list-none space-y-2 p-0 text-[14.5px] leading-[1.48] text-[var(--color-text-primary)]">
                {turn4TraceSteps.map((step, idx) => {
                  const windowSpec = turn4StepWindows[idx];
                  const phase: TraceStepPhase = !isStreamingTurn
                    ? 'done'
                    : !windowSpec || elapsedMs >= windowSpec.doneAt
                      ? 'done'
                      : elapsedMs < windowSpec.startAt
                        ? 'pending'
                        : 'active';
                  const rowClass =
                    phase === 'active'
                      ? 'rounded-[6px] border border-[var(--color-accent-primary)] bg-[var(--color-background-tertiary)]/75 px-2.5 py-2 shadow-[0_0_0_1px_var(--color-accent-primary)] transition-colors duration-150'
                      : phase === 'done'
                        ? 'rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]/65 px-2.5 py-2 transition-colors duration-150'
                        : 'rounded-[6px] border border-[var(--color-border-primary)]/60 bg-[var(--color-background-secondary)]/30 px-2.5 py-2 opacity-60 transition-opacity duration-150';

                  return (
                    <li key={`t4-trace-${idx}`} className={rowClass}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="mr-1.5 font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                            {idx + 1}.
                          </span>
                          {step.code ? (
                            <code className="mr-1.5 inline-block rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-1.5 py-0.5 font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
                              {step.code}
                            </code>
                          ) : null}
                          {step.lead ? (
                            <strong className="font-semibold text-[var(--color-text-primary)]">
                              {step.lead}
                            </strong>
                          ) : null}
                          {step.detail ? (
                            <span className="text-[var(--color-text-secondary)]">
                              {step.lead ? ` ${step.detail}` : step.detail}
                            </span>
                          ) : null}
                        </div>
                        <span className="shrink-0 font-mono text-[14px] font-semibold">
                          {phase === 'done' ? (
                            <span className="text-[var(--ao-good)]">[✓]</span>
                          ) : phase === 'active' ? (
                            <span className="text-[var(--color-accent-primary)]">
                              [● {labels.traceActiveBadge}]
                            </span>
                          ) : (
                            <span className="text-[var(--ao-glyph)]">[·]</span>
                          )}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="overflow-hidden rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-3.5 py-2">
                <code className="font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
                  &gt; guard.check()
                </code>
                <span className="font-mono text-[14px] font-semibold text-[var(--ao-good)] tabular-nums">
                  {labels.guardCheckDuration}
                </span>
              </div>
              <pre className="m-0 overflow-x-auto px-3.5 py-3 font-mono text-[14px] leading-[1.55] text-[var(--color-text-primary)]">
                <code>
                  {'{\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;status&quot;</span>
                  {': '}
                  <strong className="font-semibold text-[var(--ao-bad)]">&quot;conflict&quot;</strong>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;allowMemoryWrite&quot;</span>
                  {': '}
                  <strong className="font-semibold text-[var(--ao-bad)]">false</strong>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;contradictingQuote&quot;</span>
                  {': '}
                  <span className="text-[var(--ao-good)]">
                    &quot;120 requests per minute (burst 20)&quot;
                  </span>
                  {',\n'}
                  {'  '}
                  <span className="text-[var(--color-text-secondary)]">&quot;cost&quot;</span>
                  {': '}
                  <span className="text-[var(--ao-good)]">&quot;$0.0008&quot;</span>
                  {'\n}'}
                </code>
              </pre>
            </div>

            {/* Stored memory state rows + Padlock status bar */}
            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--color-text-primary)]">
                <Database className="h-4 w-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                <span>
                  {labels.whatWasKept}: {frame.keptSummary}
                </span>
              </div>
              <ul className="m-0 mt-2 list-none space-y-1.5 p-0 text-[14px] leading-[1.45]">
                {turn.keptRows.map((row, idx) => (
                  <li
                    key={`t4-kept-${idx}`}
                    className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--color-border-primary)]/60 pt-1.5"
                  >
                    <span className="text-[var(--color-text-primary)]">
                      <strong className="font-semibold">{row.speakerLabel}:</strong>{' '}
                      <span className="text-[var(--color-text-secondary)]">{row.text}</span>
                    </span>
                    <span
                      className={`font-mono text-[14px] font-semibold ${
                        row.state === 'disputed' ? 'text-[var(--ao-bad)]' : 'text-[var(--ao-good)]'
                      }`}
                    >
                      {row.stateLabel}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-2.5 flex items-center gap-2 rounded-[5px] border border-[var(--ao-good-cell)]/60 bg-[var(--color-background-tertiary)] px-2.5 py-1.5 text-[14px] font-semibold text-[var(--ao-good)]">
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.memoryLockStatus}</span>
              </div>
            </div>
          </div>

          <div className="space-y-1 border-t border-[var(--color-border-primary)] pt-3 text-[14px] text-[var(--color-text-secondary)]">
            <p className="m-0 text-[var(--color-text-primary)]">{labels.closingLine}</p>
            <p className="m-0">{frame.smallNote ?? turn.smallNote}</p>
          </div>
        </div>
      </div>
    );
  }

  // --- Turn 2 (Prompt + Synthesized Tool & Trace on Left | 164-Cell Token-Bucket Lattice on Right) ---
  if (turn.turnNumber === 2) {
    const replyStartMs = Math.max(promptDurationMs + 220, 1400);
    const replyChars = charsAt(elapsedMs, replyStartMs);

    return (
      <div className="grid grid-cols-1 divide-y divide-[var(--color-border-primary)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Left Column: Turn Prompt, Assistant Answer, Sequential Trace & Code Fold */}
        <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border-primary)] pb-2.5">
              <h3 className="m-0 text-[18px] font-semibold leading-[1.3] text-[var(--color-text-primary)]">
                {frame.title}
              </h3>
              <span className="font-mono text-[14px] text-[var(--color-text-secondary)] tabular-nums">
                {frame.badge}
              </span>
            </div>

            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] font-semibold text-[var(--color-text-secondary)]">
                <span>{labels.engineerRole}</span>
                {turn.attachmentLabel && (
                  <span className="font-mono font-normal">{turn.attachmentLabel}</span>
                )}
              </div>
              <p className="m-0 mt-1 text-[16px] leading-[1.5] text-[var(--color-text-primary)]">
                <StreamingText
                  plainText={turn.engineerPrompt}
                  formattedContent={turn.engineerPrompt}
                  revealedChars={promptChars}
                  isStreaming={isStreamingTurn}
                  showCursor={elapsedMs < replyStartMs}
                />
              </p>
            </div>

            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="text-[14px] font-semibold text-[var(--color-accent-primary)]">
                {labels.assistantRole}
              </div>
              <p className="m-0 mt-1 text-[16px] leading-[1.5] text-[var(--color-text-primary)]">
                <StreamingText
                  plainText={turn.assistantReply}
                  formattedContent={turn.assistantReply}
                  revealedChars={replyChars}
                  isStreaming={isStreamingTurn}
                  showCursor={elapsedMs >= replyStartMs}
                />
              </p>
            </div>

            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
                {labels.traceHeading}
              </div>
              <SequentialTraceList
                steps={turn.traceSteps}
                turnKey={turn.turnNumber}
                elapsedMs={elapsedMs}
                isStreamingTurn={isStreamingTurn}
                activeLabel={labels.traceActiveBadge}
              />
            </div>

            {turn.toolFold && (
              <details className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-2 group">
                <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-[14px] font-semibold text-[var(--color-text-link)] hover:underline">
                  <span>{frame.foldSummary ?? turn.toolFold.summaryLabel}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] font-mono text-[14px] leading-none text-[var(--color-text-primary)]"
                  >
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <div className="mt-2.5 space-y-2.5 border-t border-[var(--color-border-primary)] pt-2.5">
                  <div>
                    <div className="mb-1 flex items-baseline justify-between gap-2 font-mono text-[14px]">
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        {turn.toolFold.attachmentName}
                      </span>
                      <span className="text-[var(--color-text-secondary)]">
                        {turn.toolFold.attachmentSummary}
                      </span>
                    </div>
                    <pre className="m-0 overflow-x-auto font-mono text-[14px] leading-[1.45] text-[var(--color-text-primary)]">
                      <code>{turn.toolFold.deliveriesJson}</code>
                    </pre>
                  </div>
                  <div className="border-t border-[var(--color-border-primary)] pt-2.5">
                    <div className="mb-1 flex items-baseline justify-between gap-2 font-mono text-[14px]">
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        {turn.toolFold.toolFilename}
                      </span>
                      <span className="text-[var(--ao-good)]">{turn.toolFold.resultJson}</span>
                    </div>
                    <pre className="m-0 overflow-x-auto font-mono text-[14px] leading-[1.45] text-[var(--color-text-primary)]">
                      <code>{turn.toolFold.toolCode}</code>
                    </pre>
                  </div>
                </div>
              </details>
            )}
          </div>

          <p className="m-0 border-t border-[var(--color-border-primary)] pt-3 text-[14px] text-[var(--color-text-secondary)]">
            {frame.smallNote ?? turn.smallNote}
          </p>
        </div>

        {/* Right Column: Exact Mathematical 164-Cell Token-Bucket Lattice */}
        <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-3.5 py-2">
              <span className="inline-flex items-center gap-2 font-mono text-[15px] font-semibold text-[var(--color-text-primary)]">
                <FileCode2 className="h-4 w-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                <span>token_bucket.js</span>
              </span>
              <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
                {frame.badge}
              </span>
            </div>

            <div className="mt-3.5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
                <span className="text-[26px] sm:text-[30px] font-semibold leading-none text-[var(--color-text-primary)]">
                  <span className="text-[var(--ao-good)]">{TOKEN_BUCKET_ACCEPTED_COUNT}</span>{' '}
                  {labels.latticeAccepted}
                </span>
                <span aria-hidden="true" className="text-[22px] text-[var(--ao-glyph)]">
                  |
                </span>
                <span className="text-[26px] sm:text-[30px] font-semibold leading-none text-[var(--color-text-primary)]">
                  <span className="text-[var(--ao-lead)]">{TOKEN_BUCKET_REJECTED_COUNT}</span>{' '}
                  {labels.latticeRejected}
                </span>
              </div>
              <p className="m-0 mt-1.5 text-[15px] text-[var(--color-text-secondary)] tabular-nums">
                {labels.latticeSubline}
              </p>
            </div>

            {/* Exact 164-cell (20-column) CSS Grid lattice */}
            <div
              role="img"
              aria-label={labels.latticeAriaLabel}
              className="mt-3.5 grid gap-[4px]"
              style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}
            >
              {TOKEN_BUCKET_LATTICE_CELLS.map((cell) => (
                <span
                  key={cell.index}
                  data-request-cell={cell.accepted ? 'accepted' : 'rejected'}
                  title={`#${cell.index} (${cell.atSecond}s): ${cell.accepted ? 'accepted' : 'rejected'}`}
                  className={
                    cell.accepted
                      ? 'aspect-square w-full rounded-[2px] bg-[var(--ao-good-cell)]'
                      : 'aspect-square w-full rounded-[2px] border-2 border-[var(--ao-amber-cell)] bg-transparent'
                  }
                />
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[14px] font-medium text-[var(--color-text-primary)] tabular-nums">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 rounded-[2px] bg-[var(--ao-good-cell)]"
                  />
                  <span>{labels.latticeLegendAccepted}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 rounded-[2px] border-2 border-[var(--ao-amber-cell)]"
                  />
                  <span>{labels.latticeLegendRejected}</span>
                </span>
              </div>
              <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
                {labels.latticeLegendTotal}
              </span>
            </div>
          </div>

          <div className="border-t border-[var(--color-border-primary)] pt-3 text-[14px]">
            <strong className="font-semibold text-[var(--color-text-primary)]">
              {labels.whatWasKept}:
            </strong>{' '}
            <span className="text-[var(--color-text-secondary)]">{frame.keptSummary}</span>
          </div>
        </div>
      </div>
    );
  }

  // --- Turns 1 & 3: Chat Exchange on Left | Sequential Runtime Trace & Stored Memory State on Right ---
  const replyStartMs = Math.max(promptDurationMs + 220, 1200);
  const replyChars = charsAt(elapsedMs, replyStartMs);

  const formattedAssistantReply =
    turn.turnNumber === 1
      ? highlightPhrase(
          turn.assistantReply,
          '120 requests per minute',
          'font-semibold text-[var(--ao-good)] underline decoration-[var(--ao-good)] underline-offset-4',
        )
      : highlightPhrase(
          turn.assistantReply,
          'security_auditor',
          'font-mono font-semibold text-[var(--color-accent-primary)]',
        );

  return (
    <div className="grid grid-cols-1 divide-y divide-[var(--color-border-primary)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
      {/* Left Column: Turn Header + Engineer Prompt + Assistant Reply */}
      <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border-primary)] pb-2.5">
            <h3 className="m-0 text-[18px] font-semibold leading-[1.3] text-[var(--color-text-primary)]">
              {frame.title}
            </h3>
            <span className="font-mono text-[14px] text-[var(--color-text-secondary)] tabular-nums">
              {frame.badge}
            </span>
          </div>

          <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] font-semibold text-[var(--color-text-secondary)]">
              <span>{labels.engineerRole}</span>
              {turn.engineerRecorded && (
                <span className="font-mono font-normal">{labels.recordedTag}</span>
              )}
            </div>
            <p className="m-0 mt-1 text-[16px] leading-[1.5] text-[var(--color-text-primary)]">
              <StreamingText
                plainText={turn.engineerPrompt}
                formattedContent={turn.engineerPrompt}
                revealedChars={promptChars}
                isStreaming={isStreamingTurn}
                showCursor={elapsedMs < replyStartMs}
              />
            </p>
          </div>

          <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] font-semibold text-[var(--color-accent-primary)]">
              <span>{labels.assistantRole}</span>
              {turn.assistantRecorded && (
                <span className="font-mono font-normal text-[var(--color-text-secondary)]">
                  {labels.recordedTag}
                </span>
              )}
            </div>
            <p className="m-0 mt-1 text-[16px] leading-[1.5] text-[var(--color-text-primary)]">
              <StreamingText
                plainText={turn.assistantReply}
                formattedContent={formattedAssistantReply}
                revealedChars={replyChars}
                isStreaming={isStreamingTurn}
                showCursor={elapsedMs >= replyStartMs}
              />
            </p>
          </div>
        </div>

        <p className="m-0 border-t border-[var(--color-border-primary)] pt-3 text-[14px] text-[var(--color-text-secondary)]">
          {frame.where}
        </p>
      </div>

      {/* Right Column: Sequential Runtime Execution Trace + Stored Memory State */}
      <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
        <div className="space-y-3">
          <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
            <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
              {labels.traceHeading}
            </div>
            <SequentialTraceList
              steps={turn.traceSteps}
              turnKey={turn.turnNumber}
              elapsedMs={elapsedMs}
              isStreamingTurn={isStreamingTurn}
              activeLabel={labels.traceActiveBadge}
            />
          </div>

          <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--color-text-primary)]">
              <Database className="h-4 w-4 text-[var(--ao-glyph)]" aria-hidden="true" />
              <span>
                {labels.whatWasKept}: {frame.keptSummary}
              </span>
            </div>
            {turn.keptRows.map((row, idx) => (
              <p
                key={`${turn.turnNumber}-kept-${idx}`}
                className="m-0 mt-1.5 text-[14px] leading-[1.45] text-[var(--color-text-secondary)]"
              >
                <strong className="font-semibold text-[var(--color-text-primary)]">
                  {row.speakerLabel}:
                </strong>{' '}
                {row.text}
              </p>
            ))}
          </div>
        </div>

        {(frame.smallNote ?? turn.smallNote) && (
          <p className="m-0 border-t border-[var(--color-border-primary)] pt-3 text-[14px] text-[var(--color-text-secondary)]">
            {frame.smallNote ?? turn.smallNote}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Full-width deterministic 4-turn saved-session replay stage (`#replay`).
 *
 * - Auto-starts via `IntersectionObserver` (`threshold: 0.25`) when scrolled into view
 *   (honoring `prefers-reduced-motion: reduce`), starting on Turn 4 (`guard.check()` premise conflict)
 *   and cycling `3 -> 0 -> 1 -> 2 -> 3` across all 4 turns.
 * - Never pauses merely because the pointer hovers over the card; pauses only when the visitor
 *   clicks `Pause`, `<`, `>`, or a turn tab.
 * - Zero-CLS `[grid-area:1/1]` progressive typing, sequential runtime trace lighting, and
 *   Turn-4 intercepted draft strikethrough.
 */
export function HomeRuntimeReplay({
  activeIndex: controlledIndex,
  onSelectIndex,
  externalPauseRevision,
}: HomeRuntimeReplayProps = {}) {
  const t = useTranslations('replay');
  const [internalIndex, setInternalIndex] = useState<HomeReplayTurnIndex>(3);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isInViewport, setIsInViewport] = useState<boolean>(false);
  const [userStartedPlayback, setUserStartedPlayback] = useState<boolean>(false);
  const [isUserStepAnnouncement, setIsUserStepAnnouncement] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const hasAutoStartedRef = useRef<boolean>(false);
  const userManuallyStoppedRef = useRef<boolean>(false);
  const stepButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeIndex: HomeReplayTurnIndex = controlledIndex ?? internalIndex;
  const setActiveIndex = useCallback(
    (next: HomeReplayTurnIndex) => {
      setInternalIndex(next);
      onSelectIndex?.(next);
    },
    [onSelectIndex],
  );

  const turns = HOME_RUNTIME_REPLAY.turns;
  const activeTurn = turns[activeIndex] ?? turns[3];

  const turnTabs = [t('turn1Tab'), t('turn2Tab'), t('turn3Tab'), t('turn4Tab')] as const;
  const turnFrames: readonly [
    LocalizedTurnFrame,
    LocalizedTurnFrame,
    LocalizedTurnFrame,
    LocalizedTurnFrame,
  ] = [
    {
      title: t('turn1Title'),
      where: t('turn1Where'),
      badge: t('turn1Badge'),
      keptSummary: t('turn1KeptSummary'),
    },
    {
      title: t('turn2Title'),
      where: t('turn2Where'),
      badge: t('turn2Badge'),
      keptSummary: t('turn2KeptSummary'),
      smallNote: t('turn2SmallNote'),
      foldSummary: t('turn2FoldSummary'),
    },
    {
      title: t('turn3Title'),
      where: t('turn3Where'),
      badge: t('turn3Badge'),
      keptSummary: t('turn3KeptSummary'),
      smallNote: t('turn3SmallNote'),
    },
    {
      title: t('turn4Title'),
      where: t('turn4Where'),
      badge: t('turn4Badge'),
      keptSummary: t('turn4KeptSummary'),
      smallNote: t('turn4SmallNote'),
    },
  ];

  const sharedLabels: SharedEvidenceLabels = {
    whatWasKept: t('whatWasKept'),
    traceHeading: t('traceHeading'),
    traceActiveBadge: t('traceActiveBadge'),
    engineerRole: t('engineerRole'),
    assistantRole: t('assistantRole'),
    recordedTag: t('recordedTag'),
    closingLine: t('closingLine'),
    chat1CardTitle: t('chat1CardTitle'),
    chat2CardTitle: t('chat2CardTitle'),
    rate120Pill: t('rate120Pill'),
    rate1000Pill: t('rate1000Pill'),
    guardCheckDuration: t('guardCheckDuration'),
    draftInterceptedPrefix: t('draftInterceptedPrefix'),
    draftInterceptedBadge: t('draftInterceptedBadge'),
    memoryLockStatus: t('memoryLockStatus'),
    turn4Step1Lead: t('turn4Step1Lead'),
    turn4Step1Detail: t('turn4Step1Detail'),
    turn4Step2Lead: t('turn4Step2Lead'),
    turn4Step2Detail: t('turn4Step2Detail'),
    turn4Step3Detail: t('turn4Step3Detail'),
    latticeAccepted: t('latticeAccepted'),
    latticeRejected: t('latticeRejected'),
    latticeSubline: t('latticeSubline'),
    latticeLegendAccepted: t('latticeLegendAccepted'),
    latticeLegendRejected: t('latticeLegendRejected'),
    latticeLegendTotal: t('latticeLegendTotal'),
    latticeAriaLabel: t('latticeAriaLabel'),
  };

  useEffect(() => {
    if (externalPauseRevision && externalPauseRevision > 0) {
      userManuallyStoppedRef.current = true;
      setIsPlaying(false);
      setUserStartedPlayback(false);
    }
  }, [externalPauseRevision]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setIsPlaying(false);
        setUserStartedPlayback(false);
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Auto-start playback when scrolled into view (threshold: 0.25) when prefers-reduced-motion is no-preference,
  // and pause background 40ms interval ticks whenever scrolled off-screen.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsInViewport(true);
      return;
    }
    const el = rootRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsInViewport(entry.isIntersecting);
          if (
            entry.isIntersecting &&
            !hasAutoStartedRef.current &&
            !userManuallyStoppedRef.current
          ) {
            const prefersReduced = Boolean(
              window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
            );
            if (!prefersReduced) {
              hasAutoStartedRef.current = true;
              setElapsedMs(0);
              setIsPlaying(true);
            }
          }
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const canStreamMotion = isPlaying && (!reducedMotion || userStartedPlayback);
  const isActivelyStreaming = canStreamMotion && isInViewport;

  // Reset per-turn elapsed timer when active turn changes
  useEffect(() => {
    setElapsedMs(0);
  }, [activeIndex]);

  // 40ms progressive stream & trace clock (paused automatically while off-screen)
  useEffect(() => {
    if (!isActivelyStreaming) return;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => prev + STREAM_TICK_MS);
    }, STREAM_TICK_MS);
    return () => window.clearInterval(timer);
  }, [isActivelyStreaming]);

  // Advance 3 -> 0 -> 1 -> 2 -> 3 every TURN_DURATION_MS (7800ms) while actively visible & playing
  useEffect(() => {
    if (!isActivelyStreaming) return;
    if (elapsedMs < TURN_DURATION_MS) return;
    setElapsedMs(0);
    setIsUserStepAnnouncement(false);
    const next = ((activeIndex + 1) % turns.length) as HomeReplayTurnIndex;
    setActiveIndex(next);
  }, [elapsedMs, isActivelyStreaming, activeIndex, turns.length, setActiveIndex]);

  const goToStep = useCallback(
    (index: number, focusStep = false) => {
      const clamped = Math.max(0, Math.min(turns.length - 1, index)) as HomeReplayTurnIndex;
      userManuallyStoppedRef.current = true;
      setIsPlaying(false);
      setUserStartedPlayback(false);
      setIsUserStepAnnouncement(true);
      setElapsedMs(0);
      setActiveIndex(clamped);
      if (focusStep) {
        stepButtonRefs.current[clamped]?.focus();
      }
    },
    [setActiveIndex, turns.length],
  );

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      userManuallyStoppedRef.current = true;
      setIsPlaying(false);
      setUserStartedPlayback(false);
      return;
    }
    userManuallyStoppedRef.current = false;
    setElapsedMs(0);
    setUserStartedPlayback(true);
    setIsPlaying(true);
  }, [isPlaying]);

  const handleStepKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        goToStep((activeIndex + 1) % turns.length, true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        goToStep((activeIndex - 1 + turns.length) % turns.length, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        goToStep(0, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        goToStep(turns.length - 1, true);
      }
    },
    [activeIndex, goToStep, turns.length],
  );

  const activeFrame = turnFrames[activeIndex] ?? turnFrames[3];
  const turnCounterText = t('turnOf', {
    current: activeTurn.turnNumber,
    total: turns.length,
  });
  const tabProgressRatio = canStreamMotion ? Math.min(1, elapsedMs / TURN_DURATION_MS) : 1;

  return (
    <div ref={rootRef} className="w-full">
      <div
        className="sr-only"
        role="status"
        aria-live={isUserStepAnnouncement ? 'polite' : 'off'}
      >
        {`${turnCounterText}: ${activeFrame.title}`}
      </div>

      {/* Concise 2-sentence plain human scenario introduction */}
      <p className="m-0 mb-3 text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
        {t('setupLine')}
      </p>

      <div className="overflow-hidden rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
        {/* Single-row Replay Scrubber Bar */}
        <div className="replay-control-bar border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/55 px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2 lg:flex-nowrap lg:gap-3">
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1.5 sm:shrink-0 sm:flex-nowrap">
              <span className="text-[15px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                {t('sessionLabel')}
              </span>
              <span aria-hidden="true" className="hidden 2xl:inline text-[var(--ao-glyph)]">
                ·
              </span>
              <span className="hidden 2xl:inline text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap">
                {t('sessionTopic')}
              </span>

              <div
                className="flex shrink-0 items-center gap-1 sm:ml-1"
                role="group"
                aria-label={t('playbackAria')}
              >
                <button
                  type="button"
                  onClick={() => goToStep((activeIndex - 1 + turns.length) % turns.length)}
                  aria-label={t('prevTurn')}
                  className="inline-flex h-10 w-9 min-h-[40px] items-center justify-center rounded-[5px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? t('pause') : t('play')}
                  aria-pressed={isPlaying}
                  className="inline-flex h-10 min-h-[40px] items-center gap-1.5 rounded-[5px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-2.5 text-[14px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] whitespace-nowrap cursor-pointer"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('pause')}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('play')}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => goToStep((activeIndex + 1) % turns.length)}
                  aria-label={t('nextTurn')}
                  className="inline-flex h-10 w-9 min-h-[40px] items-center justify-center rounded-[5px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {canStreamMotion && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-accent-primary)]/55 bg-[var(--color-background-primary)] px-2.5 py-1 font-mono text-[14px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[var(--color-accent-primary)] animate-pulse"
                  />
                  <span>{t('playingBadge')}</span>
                </span>
              )}
            </div>

            <HorizontalScrollStrip
              ariaLabel={t('controlsAria')}
              scrollLeftLabel={t('scrollLeft')}
              scrollRightLabel={t('scrollRight')}
              hideScrollbar
              stepPx={220}
              className="w-full min-w-0 lg:w-auto lg:max-w-full"
            >
              <div
                role="tablist"
                aria-label={t('turnsAria')}
                onKeyDown={handleStepKeyDown}
                className="flex shrink-0 flex-nowrap items-center gap-0.5 lg:border-l lg:border-[var(--color-border-primary)] lg:pl-2.5"
              >
                {turns.map((turn, idx) => {
                  const isCurrent = idx === activeIndex;
                  const isCompleted = idx < activeIndex;
                  return (
                    <button
                      key={turn.turnNumber}
                      ref={(el) => {
                        stepButtonRefs.current[idx] = el;
                      }}
                      id={`replay-turn-tab-${turn.turnNumber}`}
                      type="button"
                      role="tab"
                      tabIndex={isCurrent ? 0 : -1}
                      aria-selected={isCurrent}
                      aria-current={isCurrent ? 'step' : undefined}
                      aria-controls={`replay-turn-panel-${turn.turnNumber}`}
                      onClick={() => goToStep(idx)}
                      className={`relative inline-flex h-11 min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap px-2 text-[14px] transition-colors duration-[120ms] cursor-pointer ${
                        isCurrent
                          ? 'font-semibold text-[var(--color-text-primary)]'
                          : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      {isCompleted && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[var(--ao-good)]"
                          aria-hidden="true"
                        />
                      )}
                      <span>{turnTabs[idx] ?? turn.shortTabLabel}</span>
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-1.5 bottom-0 h-[2.5px] overflow-hidden rounded-full bg-[var(--color-border-primary)]"
                        >
                          <span
                            className="block h-full w-full origin-left bg-[var(--color-accent-primary)]"
                            style={
                              {
                                transform: `scaleX(${tabProgressRatio.toFixed(4)})`,
                              } as CSSProperties
                            }
                          />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </HorizontalScrollStrip>
          </div>
        </div>

        {/* Two-Column Turn Transcript & Verdict / 164-Cell Lattice Stage (1-cell grid stack locks height across all 4 turns for 0.000 CLS) */}
        <noscript>
          <style>{`.replay-control-bar{display:none!important}.replay-turn-stack{display:block!important}.replay-turn-panel{visibility:visible!important;pointer-events:auto!important;user-select:auto!important;border-top:1px solid var(--color-border-primary)}`}</style>
        </noscript>

        <div className="replay-turn-stack grid min-w-0">
          {turns.map((turn, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <div
                key={`replay-panel-${turn.turnNumber}`}
                id={`replay-turn-panel-${turn.turnNumber}`}
                role="tabpanel"
                tabIndex={isCurrent ? 0 : -1}
                aria-hidden={!isCurrent}
                aria-labelledby={`replay-turn-tab-${turn.turnNumber}`}
                className={`replay-turn-panel [grid-area:1/1] min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)] ${
                  isCurrent
                    ? 'visible relative z-10'
                    : 'invisible pointer-events-none select-none z-0'
                }`}
              >
                <TurnTwoColumnPane
                  turn={turn}
                  frame={turnFrames[idx]!}
                  labels={sharedLabels}
                  isStreamingTurn={isCurrent && canStreamMotion}
                  elapsedMs={isCurrent ? elapsedMs : TURN_DURATION_MS}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Status & JSON receipt line below the replay */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[14px] text-[var(--color-text-secondary)]">
        <p className="m-0">{t('statusLine')}</p>
        <a
          href={HOME_RUNTIME_REPLAY.receiptUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-mono text-[14px] text-[var(--color-text-link)] hover:underline underline-offset-4"
        >
          <span>writeback-session3-causal.json</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
