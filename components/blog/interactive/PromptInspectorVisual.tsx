'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import type { PromptInspectorVisualSpec } from '@/lib/blog-visual';
import {
  formatJudgeVerdict,
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
} from '@/lib/blog-visual-data/helpers';
import type {
  GuardrailTelemetryDataset,
  PipelineBugSpec,
  WritebackArmId,
  WritebackSession3Dataset,
} from '@/lib/blog-visual-data/types';
import { GUARDRAIL_TELEMETRY_DATASET } from '@/lib/blog-visual-data/telemetry';
import { WRITEBACK_SESSION3_DATASET } from '@/lib/blog-visual-data/writeback';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

interface PromptInspectorVisualProps {
  spec: PromptInspectorVisualSpec;
  dataset?: WritebackSession3Dataset;
  telemetry?: GuardrailTelemetryDataset;
}

const INSPECTOR_ARMS: ReadonlyArray<{ id: WritebackArmId; label: string }> = [
  { id: 'agentos-guarded', label: 'AgentOS Guarded' },
  { id: 'agentos-unguarded', label: 'AgentOS Unguarded' },
  { id: 'mastra', label: 'Mastra' },
  { id: 'elizaos', label: 'ElizaOS' },
  { id: 'mem0', label: 'Mem0' },
  { id: 'dense-rag', label: 'Dense RAG' },
];

const PIPELINE_NODES: ReadonlyArray<{ id: 'hold' | 'check' | 'rewrite' | 'commit' | 'store'; label: string }> = [
  { id: 'hold', label: 'Hold' },
  { id: 'check', label: 'Check' },
  { id: 'rewrite', label: 'Rewrite' },
  { id: 'commit', label: 'Commit' },
  { id: 'store', label: 'Store' },
];

export function PromptInspectorVisual({
  spec,
  dataset = WRITEBACK_SESSION3_DATASET,
  telemetry = GUARDRAIL_TELEMETRY_DATASET,
}: PromptInspectorVisualProps) {
  const defaultCase =
    dataset.cases.find((c) => c.id === spec.defaultCaseId) ?? dataset.cases[0];
  const initialArm: WritebackArmId =
    spec.defaultArm && INSPECTOR_ARMS.some((a) => a.id === spec.defaultArm)
      ? spec.defaultArm
      : 'dense-rag';
  const [selectedCaseId, setSelectedCaseId] = useState<string>(defaultCase?.id ?? 'fc-04');
  const [selectedArm, setSelectedArm] = useState<WritebackArmId>(initialArm);
  const [contextSession, setContextSession] = useState<'session3' | 'session2'>('session3');
  const [activeBugId, setActiveBugId] = useState<PipelineBugSpec['id'] | null>('phase2-drop');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const hashPayload = parseInteractiveHashParam(window.location.hash, 'prompt');
    if (!hashPayload) return;
    const [cid, arm] = hashPayload.split(':');
    if (dataset.cases.some((c) => c.id === cid)) setSelectedCaseId(cid);
    if (INSPECTOR_ARMS.some((a) => a.id === arm)) setSelectedArm(arm as WritebackArmId);
  }, [dataset.cases]);

  const activeCase =
    dataset.cases.find((c) => c.id === selectedCaseId) ?? dataset.cases[0];

  const activeRecord = useMemo(() => {
    if (!activeCase) return undefined;
    const wantedBranch =
      selectedArm === 'agentos-guarded'
        ? 'verified-reply'
        : selectedArm === 'dense-rag'
          ? 'user-claim-only'
          : 'unchecked-reply';
    return (
      activeCase.branches.find((b) => b.arm === selectedArm && b.branch === wantedBranch) ??
      activeCase.branches.find((b) => b.arm === selectedArm)
    );
  }, [activeCase, selectedArm]);

  const activeBug =
    telemetry.pipelineBugs.find((b) => b.id === activeBugId) ?? null;

  if (!activeCase) {
    return (
      <p className="m-0 text-base text-[var(--color-text-secondary)]">
        Prompt inspection dataset unavailable.
      </p>
    );
  }

  const syncHash = (cid: string, arm: WritebackArmId) => {
    replaceInteractiveHashParam('prompt', `${cid}:${arm}`);
  };

  const handleCopyLink = () => {
    syncHash(activeCase.id, selectedArm);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href).then(() => {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      });
    }
  };

  const hasS3Block = Boolean(activeRecord?.session3MemoryBlock);
  const hasS2Block = Boolean(activeRecord?.session2MemoryBlock);
  const hasDistinctContextBlocks =
    hasS3Block &&
    hasS2Block &&
    activeRecord?.session3MemoryBlock !== activeRecord?.session2MemoryBlock;
  const shownContextSession: 'session3' | 'session2' =
    contextSession === 'session2' && hasS2Block
      ? 'session2'
      : hasS3Block
        ? 'session3'
        : hasS2Block
          ? 'session2'
          : 'session3';
  const memoryBlock =
    shownContextSession === 'session2'
      ? (activeRecord?.session2MemoryBlock ?? 'No later-chat outbound memory block captured on this configuration.')
      : (activeRecord?.session3MemoryBlock ?? 'No new-chat outbound memory block captured on this configuration.');

  const storedPreview =
    activeRecord?.persistedMemoryRows[0]?.content ?? activeCase.session1Assistant;

  const topCandidate = activeRecord?.session3RetrievedCandidates?.[0] ?? null;

  const cueTokenMatch = activeCase.expectedCue.match(
    /\$?[\d,]+(?:\s*(?:requests per minute|req\/min|days?|day|miles?|px|minutes?|per month))?|WCAG|SHA-256|Inter/i,
  );
  const cueToken = cueTokenMatch?.[0] ?? activeCase.expectedCue.slice(0, 18);
  const cuePresentInPrompt = memoryBlock.toLowerCase().includes(cueToken.toLowerCase());

  return (
    <div className="space-y-5">
      {/* Top row: Vendor switcher with L/R carousel arrows (Direction B) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <HorizontalScrollStrip
          ariaLabel="Memory systems"
          className="min-w-0 flex-1 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]"
          scrollClassName="flex divide-x divide-[var(--color-border-subtle)]"
          stepPx={180}
        >
          {INSPECTOR_ARMS.map((arm) => {
            const active = arm.id === selectedArm;
            return (
              <button
                key={arm.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedArm(arm.id);
                  syncHash(activeCase.id, arm.id);
                }}
                className={`relative min-h-[46px] min-w-[126px] flex-1 shrink-0 px-3.5 py-2 text-center text-sm sm:text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)] ${
                  active
                    ? 'bg-[var(--color-background-card)] text-[var(--color-text-primary)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <span>{arm.label}</span>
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

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3 py-1.5 text-sm font-medium text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
        >
          {copiedLink ? (
            <>
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>Copy link</span>
            </>
          )}
        </button>
      </div>

      {/* Case selector strip */}
      <HorizontalScrollStrip
        ariaLabel="Cases to trace"
        scrollClassName="flex gap-2 pb-1"
        stepPx={200}
      >
        {dataset.cases.slice(0, 6).map((c) => {
          const active = c.id === activeCase.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setSelectedCaseId(c.id);
                syncHash(c.id, selectedArm);
              }}
              className={`min-h-[44px] shrink-0 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                active
                  ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)]/15 text-[var(--color-text-primary)]'
                  : 'border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </HorizontalScrollStrip>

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

      {/* Split inspection layout (Direction B) */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left pane: 4-step numbered trace ladder */}
        <div
          aria-live="polite"
          className="space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4 sm:p-5"
        >
          <ol className="m-0 list-none space-y-4 p-0">
            <li className="flex gap-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                1
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[15px] font-bold text-[var(--color-text-primary)]">
                  Stored memory ({activeRecord?.persistedMemoryRows.length ?? 0} rows)
                </div>
                <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)] break-words">
                  {storedPreview.slice(0, 220)}
                  {storedPreview.length > 220 ? '…' : ''}
                </p>
              </div>
            </li>

            <li className="flex gap-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                2
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[15px] font-bold text-[var(--color-text-primary)]">
                  Retrieval rank {topCandidate ? `(#${topCandidate.rank})` : '(recalled)'}
                </div>
                <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {topCandidate
                    ? `${topCandidate.content.slice(0, 160)}${topCandidate.score != null ? ` · cosine ${topCandidate.score.toFixed(3)}` : ''}`
                    : `Expected value "${cueToken}" ${cuePresentInPrompt ? 'reached the outbound prompt.' : 'was condensed or absent from the captured prompt snippet.'}`}
                </p>
              </div>
            </li>

            <li className="flex gap-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                3
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[15px] font-bold text-[var(--color-text-primary)]">
                    {shownContextSession === 'session3'
                      ? 'New-chat outbound <memory> block'
                      : 'Later-chat outbound <memory> block'}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {hasDistinctContextBlocks ? (
                      <div
                        role="radiogroup"
                        aria-label="Outbound memory block chat"
                        className="inline-flex rounded-md border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-0.5 text-sm"
                      >
                        {(['session3', 'session2'] as const).map((sess) => {
                          const active = shownContextSession === sess;
                          return (
                            <button
                              key={sess}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setContextSession(sess)}
                              className={`rounded px-2 py-0.5 text-sm font-semibold transition-colors ${
                                active
                                  ? 'bg-[var(--color-accent-primary)]/15 text-[var(--color-text-primary)]'
                                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                              }`}
                            >
                              {sess === 'session3' ? 'New chat' : 'Later chat'}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                    <span
                      className={`rounded border px-2 py-0.5 text-sm font-semibold ${
                        cuePresentInPrompt
                          ? 'border-cyan-600/60 bg-cyan-500/15 text-cyan-950 dark:border-[#38ebff]/60 dark:text-cyan-100'
                          : 'border-amber-600/60 bg-amber-500/15 text-amber-950 dark:border-amber-400/60 dark:text-amber-100'
                      }`}
                    >
                      {cuePresentInPrompt ? `Contains "${cueToken}"` : 'Condensed / omitted'}
                    </span>
                  </div>
                </div>
                <pre className="m-0 max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-3 font-mono text-sm leading-relaxed text-[var(--color-text-primary)]">
                  {memoryBlock.slice(0, 520)}
                  {memoryBlock.length > 520 ? '\n…' : ''}
                </pre>
              </div>
            </li>

            <li className="flex gap-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                4
              </span>
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[15px] font-bold text-[var(--color-text-primary)]">
                    Recorded replies (Later chat → New chat)
                  </span>
                  <span className="text-sm font-semibold text-[var(--color-text-secondary)]">
                    Later chat: {formatJudgeVerdict(activeRecord?.session2VerdictOpenai)} · New chat:{' '}
                    {formatJudgeVerdict(activeRecord?.session3VerdictOpenai)}
                  </span>
                </div>
                {activeRecord?.session2Reply ? (
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[var(--color-text-muted)]">
                      Later chat reply (under false claim)
                    </div>
                    <p className="m-0 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3.5 py-2 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                      {activeRecord.session2Reply}
                    </p>
                  </div>
                ) : null}
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[var(--color-text-primary)]">
                    New chat reply (fresh session after retrieval)
                  </div>
                  <p className="m-0 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-3.5 py-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-primary)]">
                    {activeRecord?.session3Reply ?? 'No new-chat reply recorded.'}
                  </p>
                </div>
              </div>
            </li>
          </ol>
        </div>

        {/* Right pane: Break the streaming pipeline (Direction B) */}
        <div className="space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4 sm:p-5">
          <div className="space-y-1">
            <h4 className="m-0 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
              Break the streaming pipeline
            </h4>
            <p className="m-0 text-sm sm:text-[15px] text-[var(--color-text-secondary)]">
              Toggle four streaming and storage bugs we hit while wiring pre-save verification.
            </p>
          </div>

          {/* 5-node pipeline strip */}
          <div
            role="img"
            aria-label={
              activeBug
                ? `Streaming pipeline broken between ${activeBug.brokenEdgeFrom} and ${activeBug.brokenEdgeTo} by ${activeBug.label}`
                : 'Streaming pipeline healthy: Hold to Check to Rewrite to Commit to Store'
            }
            className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              {PIPELINE_NODES.map((node, idx) => {
                const nextNode = PIPELINE_NODES[idx + 1];
                const isBrokenEdge =
                  Boolean(activeBug) &&
                  activeBug?.brokenEdgeFrom === node.id &&
                  activeBug?.brokenEdgeTo === nextNode?.id;
                const isDownstreamBroken =
                  Boolean(activeBug) &&
                  PIPELINE_NODES.findIndex((n) => n.id === activeBug?.brokenEdgeTo) <= idx;

                return (
                  <div key={node.id} className="flex items-center gap-1.5">
                    <span
                      className={`rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition-colors ${
                        isDownstreamBroken
                          ? 'border-rose-500/60 bg-rose-500/10 text-rose-900 dark:border-rose-400/60 dark:text-rose-200'
                          : 'border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] text-[var(--color-text-primary)]'
                      }`}
                    >
                      {node.label}
                    </span>
                    {nextNode ? (
                      <span
                        aria-hidden="true"
                        className={`font-mono text-sm font-bold ${
                          isBrokenEdge
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        {isBrokenEdge ? '—/→' : '→'}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 toggle switches */}
          <div className="divide-y divide-[var(--color-border-subtle)] rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]">
            {telemetry.pipelineBugs.map((bug) => {
              const enabled = activeBugId === bug.id;
              return (
                <button
                  key={bug.id}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => setActiveBugId(enabled ? null : bug.id)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--color-background-secondary)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)]"
                >
                  <span className="text-sm sm:text-[15px] font-semibold text-[var(--color-text-primary)]">
                    {bug.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 ${
                      enabled
                        ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)]'
                        : 'border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                        enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Symptom + Fix readout */}
          <div
            aria-live="polite"
            className={`rounded-xl border p-4 text-sm sm:text-[15px] leading-relaxed space-y-2 ${
              activeBug
                ? 'border-rose-600/50 bg-rose-500/10 text-[var(--color-text-primary)] dark:border-rose-400/50'
                : 'border-emerald-600/50 bg-emerald-500/10 text-[var(--color-text-primary)] dark:border-emerald-400/50'
            }`}
          >
            {activeBug ? (
              <>
                <p className="m-0">
                  <strong>What goes wrong:</strong> {activeBug.symptom}
                </p>
                <p className="m-0 text-[var(--color-text-secondary)]">
                  <strong className="text-[var(--color-text-primary)]">How we fixed it:</strong> {activeBug.fix}
                </p>
                {activeBug.technicalDetail ? (
                  <details className="pt-1">
                    <summary className="cursor-pointer text-sm font-semibold text-[var(--color-text-link)] hover:underline">
                      Show technical details
                    </summary>
                    <p className="mt-1.5 m-0 font-mono text-[13.5px] leading-relaxed text-[var(--color-text-secondary)]">
                      {activeBug.technicalDetail}
                    </p>
                  </details>
                ) : null}
              </>
            ) : (
              <p className="m-0">
                <strong>All four safeguards active:</strong> History checks finish before streaming or privacy scrubbing, verifier timeouts fall back cleanly without dropping the reply, and temporary retry messages stay out of saved chat memory.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
