'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  FileCode2,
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
} from '@/lib/replay/home-runtime-replay';

const AUTO_STEP_MS = 5500;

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
  engineerRole: string;
  assistantRole: string;
  recordedTag: string;
  closingLine: string;
  chat1CardTitle: string;
  chat2CardTitle: string;
  rate120Pill: string;
  rate1000Pill: string;
  guardCheckDuration: string;
  latticeAccepted: string;
  latticeRejected: string;
  latticeSubline: string;
  latticeLegendAccepted: string;
  latticeLegendRejected: string;
  latticeLegendTotal: string;
  latticeAriaLabel: string;
}

function TurnTwoColumnPane({
  turn,
  frame,
  labels,
}: {
  turn: HomeReplayTurn;
  frame: LocalizedTurnFrame;
  labels: SharedEvidenceLabels;
}) {
  // --- Turn 4 (Signature Default: Premise Check Conflict) ---
  if (turn.turnNumber === 4) {
    const formattedEngineerClaim = highlightPhrase(
      turn.engineerPrompt,
      '1,000 requests per minute',
      'font-semibold text-[var(--ao-bad)] underline decoration-[var(--ao-bad)] underline-offset-4',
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

    return (
      <div className="grid grid-cols-1 divide-y divide-[var(--color-border-primary)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Left Column: Recorded Chat 1 Agreement + Chat 2 Disputed Prompt + Assistant Reply */}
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

            {/* Chat 2 disputed claim card (verbatim recorded prompt) */}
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
                {formattedEngineerClaim}
              </p>
            </div>
          </div>

          {/* Recorded assistant correction + split secret redaction notice */}
          <div className="space-y-2 border-t border-[var(--color-border-primary)] pt-3">
            <p className="m-0 text-[15px] leading-[1.55] text-[var(--color-text-primary)]">
              <strong className="font-semibold text-[var(--color-accent-primary)]">
                {labels.assistantRole} ({labels.recordedTag}):
              </strong>{' '}
              {turn.assistantReply}
            </p>
            {renderedSecondMessage && (
              <p className="m-0 border-l-2 border-[var(--ao-bad)] pl-2.5 text-[14px] leading-[1.45] text-[var(--color-text-secondary)]">
                {renderedSecondMessage}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: > guard.check() Verdict JSON + Stored Memory Audit Rows */}
        <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
          <div className="space-y-3">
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

            {/* Stored memory state rows */}
            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--color-text-primary)]">
                <Database className="h-4 w-4 text-[var(--ao-glyph)]" aria-hidden="true" />
                <span>{labels.whatWasKept}: {frame.keptSummary}</span>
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

  // --- Turn 2 (Recorded Prompt + Synthesized Tool on Left | 164-Cell Token-Bucket Lattice on Right) ---
  if (turn.turnNumber === 2) {
    return (
      <div className="grid grid-cols-1 divide-y divide-[var(--color-border-primary)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Left Column: Turn Prompt, Assistant Answer, Runtime Trace & Code Fold */}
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
                {turn.engineerPrompt}
              </p>
            </div>

            <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
              <div className="text-[14px] font-semibold text-[var(--color-accent-primary)]">
                {labels.assistantRole}
              </div>
              <p className="m-0 mt-1 text-[16px] leading-[1.5] text-[var(--color-text-primary)]">
                {turn.assistantReply}
              </p>
            </div>

            {turn.toolFold && (
              <details className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-2 group">
                <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-[14px] font-semibold text-[var(--color-text-link)] hover:underline">
                  <span>{frame.foldSummary ?? turn.toolFold.summaryLabel}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] font-mono text-[14px] leading-none text-[var(--color-text-primary)]"
                  >
                    +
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

  // --- Turns 1 & 3: Chat Exchange on Left | Runtime Trace & Stored Memory State on Right ---
  const formattedAssistantReply =
    turn.turnNumber === 1
      ? highlightPhrase(
          turn.assistantReply,
          '120 requests per minute',
          'font-semibold text-[var(--ao-good)] underline decoration-[var(--ao-good)] underline-offset-4',
        )
      : turn.assistantReply;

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
              {turn.engineerPrompt}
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
              {formattedAssistantReply}
            </p>
          </div>
        </div>

        <p className="m-0 border-t border-[var(--color-border-primary)] pt-3 text-[14px] text-[var(--color-text-secondary)]">
          {frame.where}
        </p>
      </div>

      {/* Right Column: Runtime Execution Trace + Stored Memory State */}
      <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
        <div className="space-y-3">
          <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
            <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
              {labels.traceHeading}
            </div>
            <ol className="m-0 mt-2 list-decimal space-y-2 pl-5 text-[14.5px] leading-[1.5] text-[var(--color-text-primary)]">
              {turn.traceSteps.map((step, idx) => (
                <li key={`${turn.turnNumber}-step-${idx}`}>
                  <strong className="font-semibold">{step.lead}</strong>
                  {step.detail ? (
                    <span className="text-[var(--color-text-secondary)]"> {step.detail}</span>
                  ) : null}
                  {step.code ? (
                    <code className="ml-1.5 rounded-[4px] bg-[var(--color-background-tertiary)] px-1.5 py-0.5 font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
                      {step.code}
                    </code>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-[6px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-3">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--color-text-primary)]">
              <Database className="h-4 w-4 text-[var(--ao-glyph)]" aria-hidden="true" />
              <span>{labels.whatWasKept}: {frame.keptSummary}</span>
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
 * Full-width deterministic 4-turn runtime replay stage directly below the split hero.
 *
 * - Synchronized with `HeroLivingConstellation` above when controlled via `activeIndex` + `onSelectIndex`.
 * - Two-column layout (`Recorded Chat & Prompt/Reply` on left | `guard.check() Verdict / 164-Cell Token-Bucket Lattice / Stored Memory` on right)
 *   so the homepage never renders two hexagonal constellation diagrams stacked on top of each other.
 */
export function HomeRuntimeReplay({
  activeIndex: controlledIndex,
  onSelectIndex,
  externalPauseRevision,
}: HomeRuntimeReplayProps = {}) {
  const t = useTranslations('replay');
  const [internalIndex, setInternalIndex] = useState<HomeReplayTurnIndex>(3);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [userStartedPlayback, setUserStartedPlayback] = useState<boolean>(false);
  const [isPausedByPointer, setIsPausedByPointer] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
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
    engineerRole: t('engineerRole'),
    assistantRole: t('assistantRole'),
    recordedTag: t('recordedTag'),
    closingLine: t('closingLine'),
    chat1CardTitle: t('chat1CardTitle'),
    chat2CardTitle: t('chat2CardTitle'),
    rate120Pill: t('rate120Pill'),
    rate1000Pill: t('rate1000Pill'),
    guardCheckDuration: t('guardCheckDuration'),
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

  useEffect(() => {
    if (!isPlaying || isPausedByPointer || (reducedMotion && !userStartedPlayback)) return;
    const timer = window.setTimeout(() => {
      if (activeIndex >= 3) {
        setIsPlaying(false);
        setUserStartedPlayback(false);
        return;
      }
      const next = (activeIndex + 1) as HomeReplayTurnIndex;
      setActiveIndex(next);
      if (next >= 3) {
        setIsPlaying(false);
        setUserStartedPlayback(false);
      }
    }, AUTO_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPlaying, isPausedByPointer, reducedMotion, userStartedPlayback, setActiveIndex]);

  const goToStep = useCallback(
    (index: number, focusStep = false) => {
      const clamped = Math.max(0, Math.min(turns.length - 1, index)) as HomeReplayTurnIndex;
      setIsPlaying(false);
      setUserStartedPlayback(false);
      setActiveIndex(clamped);
      if (focusStep) {
        stepButtonRefs.current[clamped]?.focus();
      }
    },
    [setActiveIndex, turns.length],
  );

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      setUserStartedPlayback(false);
      return;
    }
    if (activeIndex >= 3) {
      setActiveIndex(0);
    }
    setUserStartedPlayback(true);
    setIsPlaying(true);
  }, [activeIndex, isPlaying, setActiveIndex]);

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

  return (
    <div
      className="w-full"
      onMouseEnter={() => setIsPausedByPointer(true)}
      onMouseLeave={() => setIsPausedByPointer(false)}
    >
      <div className="sr-only" role="status" aria-live="polite">
        {`${turnCounterText}: ${activeFrame.title}`}
      </div>

      {/* Concise 2-sentence plain human scenario introduction */}
      <p className="m-0 mb-2.5 text-[15px] leading-[1.5] text-[var(--color-text-secondary)]">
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
                  className="inline-flex h-11 w-9 min-h-[44px] items-center justify-center rounded-[5px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? t('pause') : t('play')}
                  aria-pressed={isPlaying}
                  className="inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-[5px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-2.5 text-[14px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] whitespace-nowrap cursor-pointer"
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
                  className="inline-flex h-11 w-9 min-h-[44px] items-center justify-center rounded-[5px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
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
                          className="pointer-events-none absolute inset-x-1.5 bottom-0 h-[2.5px] rounded-full bg-[var(--color-accent-primary)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </HorizontalScrollStrip>
          </div>
        </div>

        {/* Two-Column Turn Transcript & Verdict / 164-Cell Lattice Stage */}
        <noscript>
          <style>{`.replay-control-bar{display:none!important}.replay-turn-panel[hidden]{display:block!important;border-top:1px solid var(--color-border-primary)}`}</style>
        </noscript>

        <div className="min-w-0">
          {turns.map((turn, idx) => (
            <div
              key={`replay-panel-${turn.turnNumber}`}
              id={`replay-turn-panel-${turn.turnNumber}`}
              role="tabpanel"
              tabIndex={0}
              aria-labelledby={`replay-turn-tab-${turn.turnNumber}`}
              hidden={idx !== activeIndex}
              className="replay-turn-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)]"
            >
              <TurnTwoColumnPane
                turn={turn}
                frame={turnFrames[idx]!}
                labels={sharedLabels}
              />
            </div>
          ))}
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
