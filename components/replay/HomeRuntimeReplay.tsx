'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Paperclip, Pause, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import {
  HOME_RUNTIME_REPLAY,
  REDACTED_STRIPE_MARKER,
  type HomeReplayTurn,
  type ReplayKeptMemoryRow,
} from '@/lib/replay/home-runtime-replay';

const AUTO_STEP_MS = 9000;

function highlightPhrase(
  text: string,
  target: string,
  className: string,
): ReactNode {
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

function renderStateTag(row: ReplayKeptMemoryRow) {
  if (row.state === 'verified') {
    return (
      <span className="font-mono text-[14px] font-semibold text-[var(--ao-good)]">
        {row.stateLabel}
      </span>
    );
  }
  if (row.state === 'disputed') {
    return (
      <span className="font-mono text-[14px] font-semibold text-[var(--ao-bad)]">
        {row.stateLabel}
      </span>
    );
  }
  return (
    <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
      {row.stateLabel}
    </span>
  );
}

function ContradictionConnectorSvg({
  reducedMotion,
  ariaLabel,
  claimLabel,
  recordLabel,
  keptLabel,
}: {
  reducedMotion: boolean;
  ariaLabel: string;
  claimLabel: string;
  recordLabel: string;
  keptLabel: string;
}) {
  return (
    <div
      className="mt-4 border-t border-[var(--color-border-primary)] pt-4"
      role="group"
      aria-label={ariaLabel}
    >
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)_28px_minmax(0,1fr)]">
        {/* Box 1: Chat 2 Disputed Claim */}
        <div className="rounded-[4px] border border-[var(--ao-bad)] bg-[var(--color-background-tertiary)] px-3 py-2">
          <div className="text-[14px] leading-[1.35] text-[var(--color-text-secondary)]">
            {claimLabel}
          </div>
          <div className="mt-0.5 font-mono text-[15px] font-semibold leading-[1.4] text-[var(--ao-bad)]">
            1,000 req/min
          </div>
        </div>

        {/* Arrow 1 */}
        <div className="flex items-center justify-center" aria-hidden="true">
          <svg viewBox="0 0 28 20" className="h-5 w-7 rotate-90 sm:rotate-0">
            <path
              d="M 2 10 L 22 10"
              fill="none"
              stroke="var(--ao-bad)"
              strokeWidth="2"
              strokeDasharray={reducedMotion ? undefined : '4 3'}
            />
            <polygon points="26,10 18,5.5 18,14.5" fill="var(--ao-bad)" />
          </svg>
        </div>

        {/* Box 2: Chat 1 Saved Record */}
        <div className="rounded-[4px] border border-[var(--ao-good)] bg-[var(--color-background-tertiary)] px-3 py-2">
          <div className="text-[14px] leading-[1.35] text-[var(--color-text-secondary)]">
            {recordLabel}
          </div>
          <div className="mt-0.5 font-mono text-[15px] font-semibold leading-[1.4] text-[var(--ao-good)]">
            120 req/min (burst 20)
          </div>
        </div>

        {/* Arrow 2 */}
        <div className="flex items-center justify-center" aria-hidden="true">
          <svg viewBox="0 0 28 20" className="h-5 w-7 rotate-90 sm:rotate-0">
            <path
              d="M 2 10 L 22 10"
              fill="none"
              stroke="var(--ao-bad)"
              strokeWidth="2"
            />
            <polygon points="26,10 18,5.5 18,14.5" fill="var(--ao-bad)" />
          </svg>
        </div>

        {/* Box 3: Conflict Verdict + Ledger action */}
        <div className="rounded-[4px] border border-[var(--ao-bad)] bg-[var(--color-background-tertiary)] px-3 py-2">
          <div className="font-mono text-[15px] font-semibold leading-[1.35] text-[var(--ao-bad)]">
            status: &quot;conflict&quot;
          </div>
          <div className="mt-0.5 text-[14px] leading-[1.4] text-[var(--color-text-primary)]">
            {keptLabel}
          </div>
        </div>
      </div>
    </div>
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

function TurnBody({
  turn,
  frame,
  labels,
  reducedMotion,
}: {
  turn: HomeReplayTurn;
  frame: LocalizedTurnFrame;
  labels: {
    whatWasKept: string;
    traceHeading: string;
    engineerRole: string;
    assistantRole: string;
    recordedTag: string;
    closingLine: string;
    contradictionAriaLabel: string;
    contradictionClaimLabel: string;
    contradictionRecordLabel: string;
    contradictionKeptLabel: string;
  };
  reducedMotion: boolean;
}) {
  const isTurn4 = turn.turnNumber === 4;

  const renderedEngineerPrompt = isTurn4
    ? highlightPhrase(
        turn.engineerPrompt,
        '1,000 requests per minute',
        'font-semibold text-[var(--ao-bad)] underline decoration-[var(--ao-bad)] underline-offset-4',
      )
    : turn.engineerPrompt;

  // Render both 120 (verified) and 1,000 (disputed) highlights cleanly in Turn 4 assistant reply
  const turn4AssistantFormatted: ReactNode = (() => {
    if (!isTurn4) return turn.assistantReply;
    const firstTarget = '120 requests per minute';
    const secondTarget = '1,000 requests per minute';
    const i1 = turn.assistantReply.indexOf(firstTarget);
    const i2 = turn.assistantReply.indexOf(secondTarget);
    if (i1 === -1 || i2 === -1 || i2 < i1) return turn.assistantReply;
    return (
      <>
        {turn.assistantReply.slice(0, i1)}
        <strong className="font-semibold text-[var(--ao-good)] underline decoration-[var(--ao-good)] underline-offset-4">
          {firstTarget}
        </strong>
        {turn.assistantReply.slice(i1 + firstTarget.length, i2)}
        <strong className="font-semibold text-[var(--ao-bad)]">
          {secondTarget}
        </strong>
        {turn.assistantReply.slice(i2 + secondTarget.length)}
      </>
    );
  })();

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

  const ledgerList = (
    <ul className="m-0 list-none space-y-2.5 p-0">
      {turn.keptRows.map((row, idx) => (
        <li
          key={`${turn.turnNumber}-kept-${idx}`}
          className="border-l-2 pl-3 text-[15px] leading-[1.45]"
          style={{
            borderColor:
              row.state === 'verified'
                ? 'var(--ao-good)'
                : row.state === 'disputed'
                  ? 'var(--ao-bad)'
                  : 'var(--color-border-primary)',
          }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-[var(--color-text-primary)]">
              {row.speakerLabel}
            </span>
            {renderStateTag(row)}
          </div>
          <p className="m-0 mt-0.5 text-[15px] text-[var(--color-text-secondary)]">
            {row.text}
          </p>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="grid grid-cols-1 divide-y divide-[var(--color-border-primary)] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:divide-x lg:divide-y-0">
      {/* Left column: Conversation */}
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--color-border-primary)]">
          <h3 className="m-0 text-[18px] sm:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
            {frame.title}
          </h3>
          <span className="font-mono text-[14px] text-[var(--color-text-secondary)] tabular-nums">
            {frame.badge}
          </span>
        </div>

        {frame.where && (
          <p className="m-0 mt-3 text-[14px] text-[var(--color-text-secondary)]">
            {frame.where}
          </p>
        )}

        <div className="mt-3 space-y-3.5">
          {/* Engineer turn */}
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-[var(--color-text-secondary)]">
              <span>{labels.engineerRole}</span>
              {turn.engineerRecorded && (
                <span className="font-mono text-[14px] font-normal text-[var(--color-text-secondary)]">
                  · {labels.recordedTag}
                </span>
              )}
            </div>
            <p className="m-0 mt-1 text-[16px] sm:text-[17px] leading-[1.55] text-[var(--color-text-primary)]">
              {renderedEngineerPrompt}
            </p>
            {turn.attachmentLabel && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--color-background-tertiary)] px-2.5 py-1 font-mono text-[14px] text-[var(--color-text-primary)]">
                <Paperclip className="h-3.5 w-3.5 text-[var(--ao-glyph)]" aria-hidden="true" />
                <span>{turn.attachmentLabel}</span>
              </div>
            )}
          </div>

          {/* Assistant reply */}
          <div className="border-t border-[var(--color-border-primary)] pt-3.5">
            <div className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-[var(--color-accent-primary)]">
              <span>{labels.assistantRole}</span>
              {turn.assistantRecorded && (
                <span className="font-mono text-[14px] font-normal text-[var(--color-text-secondary)]">
                  · {labels.recordedTag}
                </span>
              )}
            </div>
            <p className="m-0 mt-1 text-[16px] sm:text-[17px] leading-[1.55] text-[var(--color-text-primary)]">
              {turn4AssistantFormatted}
            </p>

            {renderedSecondMessage && (
              <p className="m-0 mt-2.5 border-l-2 border-[var(--ao-bad)] pl-3 text-[15px] leading-[1.5] text-[var(--color-text-primary)]">
                {renderedSecondMessage}
              </p>
            )}
          </div>
        </div>

        {/* Turn 2 inline fold: deliveries.json + 12-line execute() */}
        {turn.toolFold && (
          <details className="mt-4 border-t border-[var(--color-border-primary)] pt-3 group">
            <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-semibold text-[var(--color-text-link)] hover:underline">
              <span>{frame.foldSummary ?? turn.toolFold.summaryLabel}</span>
              <span
                aria-hidden="true"
                className="font-mono text-[16px] text-[var(--color-text-secondary)] transition-transform duration-[120ms] group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="mt-3 grid grid-cols-1 gap-4 divide-y divide-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] p-3.5 rounded-[4px] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="min-w-0">
                <div className="mb-1.5 flex items-baseline justify-between gap-2 font-mono text-[14px]">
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
              <div className="min-w-0 pt-3 sm:pl-4 sm:pt-0">
                <div className="mb-1.5 flex items-baseline justify-between gap-2 font-mono text-[14px]">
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

        {/* Turn 4 visual signature: SVG contradiction connector */}
        {isTurn4 && (
          <ContradictionConnectorSvg
            reducedMotion={reducedMotion}
            ariaLabel={labels.contradictionAriaLabel}
            claimLabel={labels.contradictionClaimLabel}
            recordLabel={labels.contradictionRecordLabel}
            keptLabel={labels.contradictionKeptLabel}
          />
        )}

        {/* Turn 4 closing verification line */}
        {isTurn4 && (
          <p className="m-0 mt-3.5 border-t border-[var(--color-border-primary)] pt-3 text-[15px] text-[var(--color-text-secondary)]">
            {labels.closingLine}
          </p>
        )}
      </div>

      {/* Right column: Runtime Trace + "What was kept" Memory Ledger */}
      <div className="flex flex-col justify-between divide-y divide-[var(--color-border-primary)]">
        {/* Trace steps */}
        <div className="p-4 sm:p-5 transition-opacity duration-[160ms]">
          <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
            {labels.traceHeading}
          </div>
          <ol className="m-0 mt-2.5 list-decimal space-y-2 pl-5 text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
            {turn.traceSteps.map((step, idx) => (
              <li key={`${turn.turnNumber}-step-${idx}`}>
                <strong className="font-semibold text-[var(--color-text-primary)]">
                  {step.lead}
                </strong>
                {step.detail ? (
                  <span className="text-[var(--color-text-secondary)]"> {step.detail}</span>
                ) : null}
                {step.code ? (
                  <code
                    className={`ml-1.5 rounded-[4px] bg-[var(--color-background-tertiary)] px-1.5 py-0.5 font-mono text-[14px] font-semibold ${
                      step.verdictStatus === 'conflict'
                        ? 'text-[var(--ao-bad)]'
                        : 'text-[var(--color-text-primary)]'
                    }`}
                  >
                    {step.code}
                  </code>
                ) : null}
              </li>
            ))}
          </ol>

          {(frame.smallNote ?? turn.smallNote) && (
            <p className="m-0 mt-3 text-[14px] leading-[1.4] text-[var(--color-text-secondary)]">
              {frame.smallNote ?? turn.smallNote}
            </p>
          )}
        </div>

        {/* "What was kept" memory ledger: expanded on desktop/tablet, folded with count on phone (`DECISIONS.md` Section 9) */}
        <div className="p-4 sm:p-5">
          {/* Desktop / Tablet (`md+`) */}
          <div className="hidden md:block">
            <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                {labels.whatWasKept}
              </span>
              <span className="text-[14px] text-[var(--color-text-secondary)]">
                {frame.keptSummary}
              </span>
            </div>
            {ledgerList}
          </div>

          {/* Phone (`<md`) fold */}
          <details className="md:hidden group">
            <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-semibold text-[var(--color-text-primary)]">
              <span>
                {labels.whatWasKept} ({turn.keptRows.length}):{' '}
                <span className="font-normal text-[var(--color-text-secondary)]">
                  {frame.keptSummary}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="font-mono text-[16px] text-[var(--color-text-secondary)] transition-transform duration-[120ms] group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="mt-3">{ledgerList}</div>
          </details>
        </div>
      </div>
    </div>
  );
}

/**
 * Full-width deterministic 4-turn runtime replay stage (`DECISIONS.md` Section 6,
 * `COPY_AND_BLOG_AUDIT.md` Part 3).
 *
 * - Single DOM structure across light and dark modes (colour tokens only).
 * - Starts on Turn 1 in SSR HTML, with `<noscript>` printing all 4 turns for no-JS readers.
 * - Plays once gently when in view (9s per turn, stopping on Turn 4), pauses on hover/focus/manual step,
 *   and never auto-plays when `prefers-reduced-motion: reduce` is active.
 * - UI controls and narrative framing read localized strings from the `replay` namespace while keeping
 *   verbatim recorded benchmark transcripts (`writeback-session3-causal.json`) intact.
 */
export function HomeRuntimeReplay() {
  const t = useTranslations('replay');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPausedByPointer, setIsPausedByPointer] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const hasAutoStartedRef = useRef<boolean>(false);
  const playButtonRef = useRef<HTMLButtonElement | null>(null);
  const stepButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const turns = HOME_RUNTIME_REPLAY.turns;
  const activeTurn = turns[activeIndex] ?? turns[0];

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

  const sharedLabels = {
    whatWasKept: t('whatWasKept'),
    traceHeading: t('traceHeading'),
    engineerRole: t('engineerRole'),
    assistantRole: t('assistantRole'),
    recordedTag: t('recordedTag'),
    closingLine: t('closingLine'),
    contradictionAriaLabel: t('contradictionAriaLabel'),
    contradictionClaimLabel: t('contradictionClaimLabel'),
    contradictionRecordLabel: t('contradictionRecordLabel'),
    contradictionKeptLabel: t('contradictionKeptLabel'),
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setIsPlaying(false);
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Auto-play once when the Play button enters full view (unless reduced motion is enabled)
  useEffect(() => {
    if (reducedMotion || hasAutoStartedRef.current) return;
    const btn = playButtonRef.current;
    if (!btn || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.9 && !hasAutoStartedRef.current) {
            hasAutoStartedRef.current = true;
            setIsPlaying(true);
            observer.disconnect();
          }
        }
      },
      { threshold: [0.9] },
    );
    observer.observe(btn);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (!isPlaying || isPausedByPointer || reducedMotion) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => {
        if (prev >= turns.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        const next = prev + 1;
        if (next >= turns.length - 1) {
          setIsPlaying(false);
        }
        return next;
      });
    }, AUTO_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPlaying, isPausedByPointer, reducedMotion, turns.length]);

  const goToStep = useCallback(
    (index: number, focusStep = false) => {
      const clamped = Math.max(0, Math.min(turns.length - 1, index));
      setIsPlaying(false);
      hasAutoStartedRef.current = true;
      setActiveIndex(clamped);
      if (focusStep) {
        stepButtonRefs.current[clamped]?.focus();
      }
    },
    [turns.length],
  );

  const togglePlay = useCallback(() => {
    hasAutoStartedRef.current = true;
    setIsPlaying((prev) => {
      if (!prev && activeIndex >= turns.length - 1) {
        setActiveIndex(0);
      }
      return !prev;
    });
  }, [activeIndex, turns.length]);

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

  const activeFrame = turnFrames[activeIndex] ?? turnFrames[0];
  const turnCounterText = t('turnOf', {
    current: activeTurn.turnNumber,
    total: turns.length,
  });

  return (
    <div
      className="mt-8 w-full"
      onMouseEnter={() => setIsPausedByPointer(true)}
      onMouseLeave={() => setIsPausedByPointer(false)}
      onFocusCapture={() => setIsPausedByPointer(true)}
      onBlurCapture={() => setIsPausedByPointer(false)}
    >
      {/* Polite live announcement for screen readers */}
      <div className="sr-only" role="status" aria-live="polite">
        {`${turnCounterText}: ${activeFrame.title}`}
      </div>

      <div className="overflow-hidden rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
        {/* Set-up strip above the conversation in every turn */}
        <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-4 py-3 sm:px-5">
          <p className="m-0 text-[15px] leading-[1.45] text-[var(--color-text-primary)]">
            {t('setupLine')}
          </p>
        </div>

        {/* Single-row Replay Control Bar (with L/R overflow arrows on narrow screens, never wraps) */}
        <div className="replay-control-bar border-b border-[var(--color-border-primary)] px-3 py-2 sm:px-5">
          <HorizontalScrollStrip
            ariaLabel={t('controlsAria')}
            hideScrollbar
            stepPx={220}
          >
            <div className="flex flex-nowrap items-center justify-between gap-3">
              <div className="flex shrink-0 items-center gap-2.5">
                <span className="text-[15px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                  {t('sessionLabel')}
                </span>
                <span aria-hidden="true" className="text-[var(--ao-glyph)]">·</span>
                <span className="font-mono text-[14px] text-[var(--color-text-secondary)] whitespace-nowrap tabular-nums">
                  {turnCounterText}
                </span>

                <div className="ml-1 flex items-center gap-1" role="group" aria-label={t('playbackAria')}>
                  <button
                    type="button"
                    onClick={() => goToStep(activeIndex - 1)}
                    disabled={activeIndex === 0}
                    aria-label={t('prevTurn')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] disabled:opacity-40 disabled:cursor-default"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    ref={playButtonRef}
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? t('pause') : t('play')}
                    aria-pressed={isPlaying}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-2.5 text-[15px] font-medium text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] whitespace-nowrap"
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
                    onClick={() => goToStep(activeIndex + 1)}
                    disabled={activeIndex === turns.length - 1}
                    aria-label={t('nextTurn')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] disabled:opacity-40 disabled:cursor-default"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* 4-step tablist (identical DOM in dark & light themes, all 4 tabpanels mounted in DOM) */}
              <div
                role="tablist"
                aria-label={t('turnsAria')}
                onKeyDown={handleStepKeyDown}
                className="flex shrink-0 flex-nowrap items-center gap-1.5"
              >
                {turns.map((turn, idx) => {
                  const isCurrent = idx === activeIndex;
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
                      className={`relative inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-[4px] px-3 text-[15px] transition-colors duration-[120ms] ${
                        isCurrent
                          ? 'bg-[var(--color-background-tertiary)] font-semibold text-[var(--color-text-primary)] border border-[var(--color-accent-primary)]'
                          : 'border border-transparent font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-background-tertiary)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      <span>{turnTabs[idx] ?? turn.shortTabLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </HorizontalScrollStrip>
        </div>

        {/* All 4 turns mounted in served HTML (`hidden` toggles visibility; `<noscript>` unhides all 4 and hides control bar) */}
        <noscript>
          <style>{`.replay-control-bar{display:none!important}.replay-turn-panel[hidden]{display:block!important;border-top:1px solid var(--color-border-primary)}`}</style>
        </noscript>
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
            <TurnBody
              turn={turn}
              frame={turnFrames[idx]!}
              labels={sharedLabels}
              reducedMotion={reducedMotion}
            />
          </div>
        ))}
      </div>

      {/* Status line under the replay (`COPY_AND_BLOG_AUDIT.md` Part 2) */}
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
