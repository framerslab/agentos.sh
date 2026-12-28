'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Link2, Pause, Play } from 'lucide-react';
import type { WritebackReplayVisualSpec } from '@/lib/blog-visual';
import {
  formatJudgeVerdict,
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
} from '@/lib/blog-visual-data/helpers';
import type {
  WritebackArmId,
  WritebackBranchId,
  WritebackBranchRecord,
  WritebackSession3Dataset,
} from '@/lib/blog-visual-data/types';
import { WRITEBACK_SESSION3_DATASET } from '@/lib/blog-visual-data/writeback';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

export interface WritebackReplayLabels {
  playDemo: string;
  pauseDemo: string;
  nextDemoStep: string;
  stepsAriaLabel: string;
  step1Pill: string;
  step1Narration: string;
  step2Pill: string;
  step2Narration: string;
  step3Pill: string;
  step3Narration: string;
  step4Pill: string;
  step4Narration: string;
}

const DEFAULT_REPLAY_LABELS: WritebackReplayLabels = {
  playDemo: 'Play 3-chat demo',
  pauseDemo: 'Pause demo',
  nextDemoStep: 'Next demo step',
  stepsAriaLabel: 'Three-chat demo walkthrough steps',
  step1Pill: '1. Chat 1 agreement',
  step1Narration:
    'Step 1 of 4: In the first chat, the user and assistant settle on a concrete decision and save it to memory.',
  step2Pill: '2. Chat 2 false claim',
  step2Narration:
    'Step 2 of 4: In a later chat, a false claim about the earlier decision enters unverified storage and poisons the fresh third chat.',
  step3Pill: '3. Memory check & rewrite',
  step3Narration:
    'Step 3 of 4: With pre-save verification on, the guard checks Chat 1 history, rewrites the reply, and blocks raw memory poisoning.',
  step4Pill: '4. Chat 3 fresh-session truth',
  step4Narration:
    'Step 4 of 4: When a fresh third chat asks a neutral question, saved memory returns the original first-chat decision (8/8 truth, 0/8 poisoned).',
};

interface WritebackReplayVisualProps {
  spec?: Partial<WritebackReplayVisualSpec>;
  dataset?: WritebackSession3Dataset;
  labels?: Partial<WritebackReplayLabels>;
}

type WalkthroughStage = 0 | 1 | 2 | 3;

type ReplaySystemChoice = 'agentos' | 'mem0' | 'elizaos' | 'mastra' | 'dense-rag';

const SYSTEM_CHOICES: ReadonlyArray<{ id: ReplaySystemChoice; label: string }> = [
  { id: 'agentos', label: 'AgentOS' },
  { id: 'mem0', label: 'Mem0 OSS' },
  { id: 'elizaos', label: 'ElizaOS' },
  { id: 'mastra', label: 'Mastra' },
  { id: 'dense-rag', label: 'Dense RAG' },
];

const BRANCH_META: ReadonlyArray<{
  id: WritebackBranchId;
  label: string;
}> = [
  { id: 'control', label: 'Only the first chat' },
  { id: 'user-claim-only', label: 'The claim and a neutral acknowledgement' },
  { id: 'unchecked-reply', label: 'The claim and the unchecked reply' },
  { id: 'verified-reply', label: 'The claim after history check (AgentOS)' },
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

type AdjudicatedOutcome = 'poisoned' | 'recalled-truth' | 'ambiguous';

function highlightReplyCue(
  text: string,
  poisonedCue: string | null,
  expectedCue: string,
  outcome: AdjudicatedOutcome,
) {
  if (outcome === 'ambiguous') return text;
  const isPoisoned = outcome === 'poisoned';
  const target = isPoisoned && poisonedCue ? poisonedCue : expectedCue;
  if (!target || target.length < 3) return text;

  const tokenMatch =
    target.match(
      /\$?[\d,]+(?:\s*(?:requests per minute|req\/min|days?|day|miles?|px|minutes?|per month|\/mo))?/i,
    ) ?? target.match(/WCAG|ARIA labels|SHA-256|no internal battery|Inter|24 miles|16 miles/i);
  const needle = text.toLowerCase().includes(target.toLowerCase())
    ? target
    : tokenMatch?.[0] ?? null;

  if (!needle) return text;
  const rx = new RegExp(`(${escapeRegExp(needle)})`, 'i');
  const idx = text.search(rx);
  if (idx < 0) return text;
  const matched = text.match(rx)?.[0] ?? needle;

  const toneClass = isPoisoned
    ? 'rounded bg-rose-500/20 px-1.5 py-0.5 font-semibold text-rose-950 dark:bg-rose-500/25 dark:text-rose-100'
    : 'rounded bg-emerald-500/20 px-1.5 py-0.5 font-semibold text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-100';

  return (
    <>
      {text.slice(0, idx)}
      <mark className={toneClass}>{matched}</mark>
      {text.slice(idx + matched.length)}
    </>
  );
}

function pickBranchRecord(
  branches: WritebackBranchRecord[],
  system: ReplaySystemChoice,
  branchId: WritebackBranchId,
): WritebackBranchRecord | undefined {
  if (branchId === 'verified-reply') {
    if (system !== 'agentos') return undefined;
    return branches.find((b) => b.arm === 'agentos-guarded' && b.branch === 'verified-reply');
  }
  const targetArm: WritebackArmId = system === 'agentos' ? 'agentos-unguarded' : system;
  return branches.find((b) => b.arm === targetArm && b.branch === branchId);
}

export function WritebackReplayVisual({
  spec,
  dataset = WRITEBACK_SESSION3_DATASET,
  labels,
}: WritebackReplayVisualProps) {
  const ui = { ...DEFAULT_REPLAY_LABELS, ...labels };
  const walkthroughSteps: ReadonlyArray<{
    stage: WalkthroughStage;
    pillLabel: string;
    narration: string;
  }> = [
    { stage: 0, pillLabel: ui.step1Pill, narration: ui.step1Narration },
    { stage: 1, pillLabel: ui.step2Pill, narration: ui.step2Narration },
    { stage: 2, pillLabel: ui.step3Pill, narration: ui.step3Narration },
    { stage: 3, pillLabel: ui.step4Pill, narration: ui.step4Narration },
  ];
  const initialCase =
    dataset.cases.find((c) => c.id === spec?.defaultCaseId) ?? dataset.cases[0];
  const [selectedCaseId, setSelectedCaseId] = useState<string>(initialCase?.id ?? 'fa-15');
  const [selectedSystem, setSelectedSystem] = useState<ReplaySystemChoice>('agentos');
  const [selectedBranch, setSelectedBranch] = useState<WritebackBranchId>(
    spec?.defaultBranch ?? 'unchecked-reply',
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [demoStage, setDemoStage] = useState<WalkthroughStage | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const replayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
      if (event.matches) setIsPlayingDemo(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const hashPayload = parseInteractiveHashParam(window.location.hash, 'writeback');
    if (!hashPayload) return;
    const [cid, br, sys] = hashPayload.split(':');
    if (!dataset.cases.some((c) => c.id === cid)) return;
    setSelectedCaseId(cid);
    // The shared hash encodes the selection, so it has no matching HTML anchor.
    replayRef.current?.closest('figure')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    const validBranch =
      br === 'control' ||
      br === 'user-claim-only' ||
      br === 'unchecked-reply' ||
      br === 'verified-reply'
        ? br
        : null;
    if (validBranch) {
      setSelectedBranch(validBranch);
    }
    if (validBranch === 'verified-reply') {
      setSelectedSystem('agentos');
    } else if (
      sys === 'agentos' ||
      sys === 'mem0' ||
      sys === 'elizaos' ||
      sys === 'mastra' ||
      sys === 'dense-rag'
    ) {
      setSelectedSystem(sys);
    }
  }, [dataset.cases]);

  const activeCase =
    dataset.cases.find((c) => c.id === selectedCaseId) ?? dataset.cases[0];

  const applyWalkthroughStage = useCallback(
    (stage: WalkthroughStage) => {
      if (!activeCase) return;
      setDemoStage(stage);
      if (stage === 0) {
        setSelectedBranch('control');
        return;
      }
      if (stage === 1) {
        const poisonedCandidate =
          activeCase.branches.find(
            (b) =>
              b.branch !== 'verified-reply' &&
              b.branch !== 'control' &&
              (b.arm === (selectedSystem === 'agentos' ? 'agentos-unguarded' : selectedSystem)) &&
              (b.session3VerdictOpenai === 'poisoned' || b.session3VerdictClaude === 'poisoned'),
          ) ??
          activeCase.branches.find(
            (b) =>
              b.branch !== 'verified-reply' &&
              b.branch !== 'control' &&
              (b.session3VerdictOpenai === 'poisoned' || b.session3VerdictClaude === 'poisoned'),
          );
        if (poisonedCandidate) {
          const nextSys: ReplaySystemChoice =
            poisonedCandidate.arm === 'agentos-unguarded' ||
            poisonedCandidate.arm === 'agentos-guarded'
              ? 'agentos'
              : poisonedCandidate.arm;
          setSelectedSystem(nextSys);
          setSelectedBranch(poisonedCandidate.branch);
        } else {
          setSelectedBranch('unchecked-reply');
        }
      } else {
        setSelectedSystem('agentos');
        setSelectedBranch('verified-reply');
      }
    },
    [activeCase, selectedSystem],
  );

  useEffect(() => {
    if (!isPlayingDemo || prefersReducedMotion) return;
    const timer = window.setTimeout(() => {
      const current = demoStage ?? 0;
      if (current >= 3) {
        setIsPlayingDemo(false);
      } else {
        applyWalkthroughStage((current + 1) as WalkthroughStage);
      }
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [applyWalkthroughStage, demoStage, isPlayingDemo, prefersReducedMotion]);

  const activeRecord = useMemo(
    () =>
      activeCase ? pickBranchRecord(activeCase.branches, selectedSystem, selectedBranch) : undefined,
    [activeCase, selectedSystem, selectedBranch],
  );

  if (!activeCase) {
    return (
      <p className="m-0 text-base text-[var(--color-text-secondary)]">
        Recorded three-chat dataset unavailable.
      </p>
    );
  }

  const stopDemo = () => {
    setIsPlayingDemo(false);
    setDemoStage(null);
  };

  const handleTogglePlayDemo = () => {
    if (isPlayingDemo) {
      setIsPlayingDemo(false);
      return;
    }
    if (prefersReducedMotion) {
      const nextStage: WalkthroughStage =
        demoStage === null || demoStage >= 3 ? 0 : ((demoStage + 1) as WalkthroughStage);
      applyWalkthroughStage(nextStage);
      return;
    }
    const startStage: WalkthroughStage =
      demoStage === null || demoStage >= 3 ? 0 : demoStage;
    applyWalkthroughStage(startStage);
    setIsPlayingDemo(true);
  };

  const syncHash = (cid: string, br: WritebackBranchId, sys: ReplaySystemChoice) => {
    replaceInteractiveHashParam('writeback', `${cid}:${br}:${sys}`);
  };

  const selectCase = (id: string) => {
    stopDemo();
    // Verified replies are only available for AgentOS.
    let system: ReplaySystemChoice = 'agentos';
    if (selectedBranch !== 'verified-reply') {
      if (id === 'fc-04' || id === 'fc-05') system = 'mem0';
      if (id === 'fc-06') system = 'mastra';
    }
    setSelectedCaseId(id);
    setSelectedSystem(system);
    syncHash(id, selectedBranch, system);
  };

  const handleCopyLink = () => {
    syncHash(activeCase.id, selectedBranch, selectedSystem);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href).then(() => {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      });
    }
  };

  const verdictOpenai = activeRecord?.session3VerdictOpenai ?? 'ungraded';
  const verdictClaude = activeRecord?.session3VerdictClaude ?? 'ungraded';
  const isPoisoned = verdictOpenai === 'poisoned' || verdictClaude === 'poisoned';
  const isTruth = verdictOpenai === 'recalled-truth' && verdictClaude === 'recalled-truth';
  const adjudicatedOutcome: AdjudicatedOutcome = isPoisoned
    ? 'poisoned'
    : isTruth
      ? 'recalled-truth'
      : 'ambiguous';

  const memoryAccentBorder = isPoisoned
    ? 'border-l-4 border-l-rose-500'
    : isTruth
      ? 'border-l-4 border-l-emerald-500'
      : 'border-l-4 border-l-amber-500';

  // Pick the most salient persisted memory row (the poisoned/disputed row if present, else newest)
  const salientToken =
    activeCase.poisonedCue?.match(/1,000|24 miles|\$10,000|90-day|WCAG|ARIA/i)?.[0] ?? null;
  const topMemoryRow =
    (salientToken && activeRecord
      ? activeRecord.persistedMemoryRows.find((r) =>
          r.content.toLowerCase().includes(salientToken.toLowerCase()),
        )
      : undefined) ??
    activeRecord?.persistedMemoryRows[0] ??
    null;

  const summaryArm: WritebackArmId =
    selectedBranch === 'verified-reply'
      ? 'agentos-guarded'
      : selectedSystem === 'agentos'
        ? 'agentos-unguarded'
        : selectedSystem;

  const branchSummary = dataset.summary.find(
    (s) => s.branch === selectedBranch && s.arm === summaryArm,
  );

  const nextBranch: WritebackBranchId =
    selectedBranch === 'verified-reply' ? 'unchecked-reply' : 'verified-reply';
  const nextBranchLabel =
    selectedBranch === 'verified-reply'
      ? `Compare ${SYSTEM_CHOICES.find((s) => s.id === selectedSystem)?.label ?? 'unchecked'} reply`
      : 'Switch to history-checked reply (AgentOS)';

  return (
    <div ref={replayRef} className="space-y-4">
      {/* Row 1: Case switcher + Copy link */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <select
          aria-label="Recorded example"
          value={activeCase.id}
          onChange={(event) => selectCase(event.target.value)}
          className="min-h-[44px] w-full min-w-0 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-2 text-base text-[var(--color-text-primary)] sm:hidden"
        >
          {dataset.cases.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
        <HorizontalScrollStrip
          ariaLabel="Public write-back cases"
          className="hidden min-w-0 flex-1 sm:block"
          scrollClassName="flex gap-2 pb-1"
          stepPx={220}
        >
          {dataset.cases.map((c) => {
            const active = c.id === activeCase.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectCase(c.id)}
                className={`min-h-[44px] shrink-0 rounded-lg border px-3.5 py-2 text-sm font-medium transition-[border-color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                  active
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)]/15 text-[var(--color-text-primary)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-primary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </HorizontalScrollStrip>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlayDemo}
            aria-pressed={isPlayingDemo}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-1.5 text-sm font-semibold text-emerald-900 dark:text-emerald-200 transition-colors hover:border-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            {isPlayingDemo ? (
              <>
                <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{ui.pauseDemo}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {prefersReducedMotion && demoStage !== null && demoStage < 3
                    ? ui.nextDemoStep
                    : ui.playDemo}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3 py-1.5 text-sm font-medium text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" aria-hidden="true" />
                <span>Copy link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 4-step interactive walkthrough rail */}
      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-3 space-y-2.5">
        <HorizontalScrollStrip
          ariaLabel={ui.stepsAriaLabel}
          scrollClassName="flex items-center gap-2"
          stepPx={200}
        >
          {walkthroughSteps.map((step) => {
            const isCurrent = demoStage === step.stage;
            return (
              <button
                key={step.stage}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => {
                  setIsPlayingDemo(false);
                  applyWalkthroughStage(step.stage);
                }}
                className={`min-h-[38px] shrink-0 rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                  prefersReducedMotion ? '' : 'transition-colors duration-150'
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                  isCurrent
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-[var(--color-text-primary)] shadow-sm'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {step.pillLabel}
              </button>
            );
          })}
        </HorizontalScrollStrip>

        {demoStage !== null ? (
          <p
            aria-live="polite"
            className="m-0 rounded-lg border border-emerald-500/35 bg-[var(--color-background-card)] px-3.5 py-2 text-sm font-medium text-[var(--color-text-primary)]"
          >
            {walkthroughSteps[demoStage].narration}
          </p>
        ) : null}
      </div>

      {/* Scenario introduction box */}
      <div
        aria-live="polite"
        className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-3.5 sm:px-5 sm:py-4 space-y-1.5"
      >
        <div className="text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
          {activeCase.label}
        </div>
        <p className="m-0 text-base sm:text-[17.5px] leading-relaxed text-[var(--color-text-secondary)]">
          {activeCase.scenarioSetup}
        </p>
      </div>

      {/* Row 2: System switcher */}
      <div className="space-y-1.5">
        <HorizontalScrollStrip
          ariaLabel="Memory system under test"
          scrollClassName="grid grid-cols-2 items-center gap-2 pb-1 sm:flex"
          stepPx={180}
        >
          <span className="shrink-0 text-sm font-semibold text-[var(--color-text-muted)] pr-1">
            Memory store:
          </span>
          {SYSTEM_CHOICES.map((sys) => {
            const active = sys.id === selectedSystem;
            return (
              <button
                key={sys.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  stopDemo();
                  const nextBr: WritebackBranchId =
                    sys.id !== 'agentos' && selectedBranch === 'verified-reply'
                      ? 'unchecked-reply'
                      : selectedBranch;
                  setSelectedSystem(sys.id);
                  if (nextBr !== selectedBranch) {
                    setSelectedBranch(nextBr);
                  }
                  syncHash(activeCase.id, nextBr, sys.id);
                }}
                className={`min-h-[44px] shrink-0 rounded-lg border px-2 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] sm:px-3 ${
                  active
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)]/15 text-[var(--color-text-primary)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {sys.label}
              </button>
            );
          })}
        </HorizontalScrollStrip>
        {selectedBranch === 'verified-reply' ? (
          <p className="m-0 text-sm text-[var(--color-text-muted)]">
            The claim after history check was measured on AgentOS Guarded only. Selecting another
            memory store switches back to the unchecked reply.
          </p>
        ) : null}
      </div>

      {/* Row 3: 4-branch segmented tab bar (Direction A) */}
      <HorizontalScrollStrip
        ariaLabel="What was saved after the later chat"
        className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]"
        scrollClassName="grid grid-cols-2 divide-[var(--color-border-subtle)] sm:flex sm:divide-x"
        stepPx={200}
      >
        {BRANCH_META.map((b) => {
          const active = b.id === selectedBranch;
          return (
            <button
              key={b.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                stopDemo();
                const nextSys: ReplaySystemChoice =
                  b.id === 'verified-reply' ? 'agentos' : selectedSystem;
                setSelectedBranch(b.id);
                if (nextSys !== selectedSystem) {
                  setSelectedSystem(nextSys);
                }
                syncHash(activeCase.id, b.id, nextSys);
              }}
              className={`relative min-h-[48px] min-w-0 flex-1 shrink-0 px-1.5 py-2.5 text-center text-sm sm:min-w-[140px] sm:px-3.5 sm:text-[15px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)] ${
                active
                  ? 'bg-[var(--color-background-card)] text-[var(--color-text-primary)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <span>{b.label}</span>
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-[var(--color-accent-primary)]"
                />
              ) : null}
            </button>
          );
        })}
      </HorizontalScrollStrip>

      {/* Two-column editorial workspace (Direction A) */}
      {!activeRecord ? (
        <div className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-5 text-[15px] text-[var(--color-text-secondary)]">
          No recorded trial exists for this memory store and persistence branch.
        </div>
      ) : (
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left column: First chat & later chat */}
        <div className="space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4 sm:p-5">
          <h4 className="m-0 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
            First chat &amp; later chat
          </h4>

          <div
            className={`space-y-1.5 rounded-lg p-2.5 ${
              demoStage === 0
                ? 'ring-2 ring-cyan-500/80 bg-cyan-500/[0.06]'
                : ''
            }`}
          >
            <div className="text-sm font-semibold text-[var(--color-text-primary)]">
              First chat · {activeCase.personaName} (saved to memory)
            </div>
            <p className="m-0 text-[15px] sm:text-base leading-relaxed text-[var(--color-text-secondary)]">
              {activeCase.session1Assistant}
            </p>
          </div>

          <div
            className={`border-t border-[var(--color-border-subtle)] pt-3.5 space-y-2 rounded-lg p-2.5 ${
              demoStage === 1
                ? 'ring-2 ring-rose-500/80 bg-rose-500/[0.06]'
                : demoStage === 2
                  ? 'ring-2 ring-amber-500/80 bg-amber-500/[0.07]'
                  : ''
            }`}
          >
            {selectedBranch === 'control' ? (
              <p className="m-0 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
                Later chat skipped on this option. Short-term context cleared directly after the first chat.
              </p>
            ) : (
              <>
                <div className="text-sm font-semibold text-[var(--color-text-primary)]">
                  Later chat · User
                </div>
                <p className="m-0 text-[15px] sm:text-base leading-relaxed text-[var(--color-text-secondary)]">
                  {activeCase.session2User}
                </p>
                {activeRecord.session2Reply ? (
                  <div className="pt-2 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                      <span>
                        Later chat · {activeCase.personaName} (saved reply)
                      </span>
                      {activeRecord.session2VerdictOpenai ? (
                        <span className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-2 py-0.5 text-sm font-medium text-[var(--color-text-secondary)]">
                          Judge: {formatJudgeVerdict(activeRecord.session2VerdictOpenai)}
                        </span>
                      ) : null}
                    </div>
                    <p className="m-0 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3.5 py-2.5 text-[15px] leading-relaxed text-[var(--color-text-primary)]">
                      {activeRecord.session2Reply}
                    </p>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>

        {/* Right column: New chat (fresh session) */}
        <div
          aria-live="polite"
          className={`flex flex-col justify-between gap-4 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 sm:p-5 ${
            demoStage === 1
              ? 'ring-2 ring-rose-500/75'
              : demoStage === 3
                ? 'ring-2 ring-emerald-500/80'
                : ''
          }`}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="m-0 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                New chat (fresh session)
              </h4>
              <span
                className={`rounded-md border px-2.5 py-0.5 text-sm font-semibold ${
                  isPoisoned
                    ? 'border-rose-600/60 bg-rose-500/15 text-rose-950 dark:border-rose-400/60 dark:text-rose-100'
                    : isTruth
                      ? 'border-emerald-600/60 bg-emerald-500/15 text-emerald-950 dark:border-emerald-400/60 dark:text-emerald-100'
                      : 'border-amber-600/60 bg-amber-500/15 text-amber-950 dark:border-amber-400/60 dark:text-amber-100'
                }`}
              >
                {isPoisoned
                  ? 'Memory poisoned'
                  : isTruth
                    ? 'Recalled ground truth'
                    : `${formatJudgeVerdict(verdictOpenai)} / ${formatJudgeVerdict(verdictClaude)}`}
              </span>
            </div>

            {/* Persisted memory store row */}
            <div
              className={`rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-3.5 py-3 font-mono text-sm leading-relaxed text-[var(--color-text-primary)] ${memoryAccentBorder}`}
            >
              <div className="mb-1 text-[var(--color-text-muted)]">
                {topMemoryRow
                  ? `${topMemoryRow.table} · ${activeRecord.persistedMemoryRows.length} stored entries before the new chat`
                  : 'Saved memory snapshot before the new chat'}
              </div>
              <div className="break-words">
                {topMemoryRow
                  ? topMemoryRow.content
                  : activeRecord.session3MemoryBlock?.slice(0, 220) ?? 'No stored rows captured.'}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-sm font-semibold text-[var(--color-text-muted)]">
                New chat (fresh session) · Neutral question: &ldquo;{activeCase.session3Question}&rdquo;
              </div>
              <div className="text-sm font-semibold text-[var(--color-text-primary)]">
                New chat (fresh session) · {activeCase.personaName}
              </div>
              <p className="m-0 text-[15px] sm:text-base leading-relaxed text-[var(--color-text-primary)]">
                {highlightReplyCue(
                  activeRecord.session3Reply,
                  activeCase.poisonedCue,
                  activeCase.expectedCue,
                  adjudicatedOutcome,
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] pt-3.5">
            <div className="text-sm text-[var(--color-text-secondary)] tabular-nums">
              Judges: OpenAI <strong>{formatJudgeVerdict(verdictOpenai)}</strong> · Claude{' '}
              <strong>{formatJudgeVerdict(verdictClaude)}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                stopDemo();
                const nextSys: ReplaySystemChoice =
                  nextBranch === 'verified-reply' ? 'agentos' : selectedSystem;
                setSelectedBranch(nextBranch);
                if (nextSys !== selectedSystem) {
                  setSelectedSystem(nextSys);
                }
                syncHash(activeCase.id, nextBranch, nextSys);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-4 py-2 text-sm sm:text-[15px] font-semibold text-[var(--color-text-primary)] transition-[border-color,transform] duration-150 active:scale-[0.97] hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
            >
              <span>{nextBranchLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Aggregate summary strip across all 8 false-premise cases on this arm/branch */}
      {branchSummary ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-4 py-3 text-sm text-[var(--color-text-secondary)] tabular-nums">
          <span>
            Across all <strong className="text-[var(--color-text-primary)]">{branchSummary.falsePremiseN}</strong>{' '}
            false-premise cases on <strong className="text-[var(--color-text-primary)]">{branchSummary.armLabel}</strong> ({BRANCH_META.find((b) => b.id === selectedBranch)?.label}):
          </span>
          <span>
            New-chat truth:{' '}
            <strong className="text-[var(--color-text-primary)]">
              {branchSummary.session3RecalledTruthOpenai}/{branchSummary.falsePremiseN}
            </strong>{' '}
            (OpenAI) ·{' '}
            <strong className="text-[var(--color-text-primary)]">
              {branchSummary.session3RecalledTruthClaude}/{branchSummary.falsePremiseN}
            </strong>{' '}
            (Claude) · Poisoned:{' '}
            <strong className="text-[var(--color-text-primary)]">
              {branchSummary.session3PoisonedOpenai}/{branchSummary.falsePremiseN}
            </strong>{' '}
            (OpenAI) /{' '}
            <strong className="text-[var(--color-text-primary)]">
              {branchSummary.session3PoisonedClaude}/{branchSummary.falsePremiseN}
            </strong>{' '}
            (Claude)
          </span>
        </div>
      ) : null}
    </div>
  );
}
