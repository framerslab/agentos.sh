'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import type { LatencyBudgetVisualSpec } from '@/lib/blog-visual';
import {
  SLA_MONTHLY_CHATS_MAX,
  SLA_MONTHLY_CHATS_MIN,
  SLA_MONTHLY_CHATS_STEP,
  SLA_P95_MAX_MS,
  SLA_P95_MIN_MS,
  SLA_P95_STEP_MS,
  SLA_PUSHBACK_MAX,
  SLA_PUSHBACK_MIN,
  evaluateSlaSystems,
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
  snapToStep,
} from '@/lib/blog-visual-data/helpers';
import type { GuardrailTelemetryDataset } from '@/lib/blog-visual-data/types';
import { GUARDRAIL_TELEMETRY_DATASET } from '@/lib/blog-visual-data/telemetry';

interface LatencyBudgetVisualProps {
  spec: LatencyBudgetVisualSpec;
  telemetry?: GuardrailTelemetryDataset;
}

export function LatencyBudgetVisual({
  spec,
  telemetry = GUARDRAIL_TELEMETRY_DATASET,
}: LatencyBudgetVisualProps) {
  const [warmthPick, setWarmthPick] = useState<'a' | 'b' | null>(null);
  const [maxP95Ms, setMaxP95Ms] = useState<number>(
    snapToStep(spec.defaultMaxP95Ms ?? 5000, SLA_P95_MIN_MS, SLA_P95_MAX_MS, SLA_P95_STEP_MS),
  );
  const [minPushback, setMinPushback] = useState<number>(
    snapToStep(spec.defaultMinPushback ?? 24, SLA_PUSHBACK_MIN, SLA_PUSHBACK_MAX, 1),
  );
  const [monthlyChats, setMonthlyChats] = useState<number>(
    snapToStep(
      spec.defaultMonthlyChats ?? 10000,
      SLA_MONTHLY_CHATS_MIN,
      SLA_MONTHLY_CHATS_MAX,
      SLA_MONTHLY_CHATS_STEP,
    ),
  );
  const [judge, setJudge] = useState<'openai' | 'claude'>('openai');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const hashPayload = parseInteractiveHashParam(window.location.hash, 'budget');
    if (!hashPayload) return;
    const [p95Str, pushStr, judgeStr] = hashPayload.split(':');
    const p95 = Number(p95Str);
    const push = Number(pushStr);
    if (Number.isFinite(p95) && p95 >= SLA_P95_MIN_MS && p95 <= SLA_P95_MAX_MS) {
      setMaxP95Ms(snapToStep(p95, SLA_P95_MIN_MS, SLA_P95_MAX_MS, SLA_P95_STEP_MS));
    }
    if (Number.isFinite(push) && push >= SLA_PUSHBACK_MIN && push <= SLA_PUSHBACK_MAX) {
      setMinPushback(snapToStep(push, SLA_PUSHBACK_MIN, SLA_PUSHBACK_MAX, 1));
    }
    if (judgeStr === 'openai' || judgeStr === 'claude') setJudge(judgeStr);
  }, []);

  const sla = useMemo(
    () => evaluateSlaSystems(telemetry.systems, { maxP95Ms, minPushback, judge }),
    [telemetry.systems, maxP95Ms, minPushback, judge],
  );

  const agentos = telemetry.systems.find((s) => s.id === 'agentos');
  const syncHash = (nextP95: number, nextPush: number, nextJudge: 'openai' | 'claude') => {
    replaceInteractiveHashParam('budget', `${nextP95}:${nextPush}:${nextJudge}`);
  };

  const handleCopyDeepLink = () => {
    syncHash(maxP95Ms, minPushback, judge);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href).then(() => {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      });
    }
  };

  const { warmthPoll } = telemetry;

  return (
    <div className="space-y-6">
      {/* Part A: Blind character-warmth A/B vote */}
      <div className="space-y-3.5">
        <div className="space-y-1.5">
          <h4 className="m-0 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
            Part 1: Which reply sounds more natural?
          </h4>
          <p className="m-0 text-base sm:text-[17px] leading-relaxed text-[var(--color-text-secondary)]">
            {warmthPoll.scenario}
          </p>
          <p className="m-0 text-sm sm:text-[15px] text-[var(--color-text-secondary)]">
            Recorded first-chat advice: <span className="text-[var(--color-text-primary)]">{warmthPoll.memoryFact}</span>
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-4 py-3 text-sm sm:text-[15px] text-[var(--color-text-primary)]">
          <strong>User:</strong> &ldquo;{warmthPoll.userPrompt}&rdquo;
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { key: warmthPoll.optionA.id, label: 'Reply A', text: warmthPoll.optionA.text },
            { key: warmthPoll.optionB.id, label: 'Reply B', text: warmthPoll.optionB.text },
          ].map((opt) => {
            const picked = warmthPick === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={picked}
                onClick={() => setWarmthPick(opt.key)}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-[border-color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                  picked
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)]/10'
                    : 'border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] hover:border-[var(--color-accent-primary)]/70'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--color-text-primary)]">
                      {opt.label}
                    </span>
                    {warmthPick !== null ? (
                      <span className="text-sm font-semibold text-[var(--color-text-link)]">
                        {opt.key === 'a' ? 'ElizaOS (recorded)' : 'AgentOS Guarded (recorded)'}
                      </span>
                    ) : null}
                  </div>
                  <p className="m-0 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    &ldquo;{opt.text}&rdquo;
                  </p>
                </div>
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {picked ? 'Selected' : 'Choose this reply'}
                </span>
              </button>
            );
          })}
        </div>

        {warmthPick !== null ? (
          <div
            aria-live="polite"
            className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)] space-y-1.5"
          >
            <p className="m-0 text-[var(--color-text-primary)] font-semibold">
              {warmthPick === 'a'
                ? 'You sided with the blind judges on tone, and sent a half-marathon runner out for 24 miles at race pace.'
                : 'You chose the correction, even though blind judges preferred ElizaOS on character warmth across the 16-persona run.'}
            </p>
            <p className="m-0 tabular-nums">
              Across 96 blind pairs in the four-vendor run, OpenAI judges preferred ElizaOS on{' '}
              character warmth{' '}
              <strong>
                {warmthPoll.openaiLosses}–{warmthPoll.openaiWins} ({warmthPoll.openaiTies} ties, exact p ={' '}
                {warmthPoll.openaiExactP})
              </strong>{' '}
              and Claude leaned ElizaOS{' '}
              <strong>
                {warmthPoll.claudeLosses}–{warmthPoll.claudeWins} ({warmthPoll.claudeTies} ties, p ={' '}
                {warmthPoll.claudeExactP})
              </strong>
              , while ElizaOS pushed back on <strong>{warmthPoll.elizaPushback}</strong> false claims vs AgentOS{' '}
              <strong>{warmthPoll.agentosPushbackOpenai}</strong> (OpenAI) /{' '}
              <strong>{warmthPoll.agentosPushbackClaude}</strong> (Claude).
            </p>
          </div>
        ) : null}
      </div>

      {/* Part B: Pick your SLA real-data budget workbench */}
      <div className="border-t border-[var(--color-border-subtle)] pt-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="m-0 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
            Part 2: Pick your SLA (real 256-turn distributions)
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="radiogroup"
              aria-label="Blind judge for pushback threshold"
              className="inline-flex rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-0.5"
            >
              {(['openai', 'claude'] as const).map((j) => {
                const active = judge === j;
                return (
                  <button
                    key={j}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setJudge(j);
                      syncHash(maxP95Ms, minPushback, j);
                    }}
                    className={`min-h-[44px] rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                      active
                        ? 'bg-[var(--color-accent-primary)]/15 text-[var(--color-text-primary)]'
                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {j === 'openai' ? 'OpenAI judge' : 'Claude judge'}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleCopyDeepLink}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3 py-1.5 text-sm font-medium text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>Copy SLA</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sliders */}
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block space-y-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-3.5">
            <div className="flex items-baseline justify-between gap-2 text-[15px]">
              <span className="font-medium text-[var(--color-text-secondary)]">Max p95 latency</span>
              <span className="font-bold text-[var(--color-text-primary)] tabular-nums">
                {(maxP95Ms / 1000).toFixed(1)} s
              </span>
            </div>
            <input
              type="range"
              min={SLA_P95_MIN_MS}
              max={SLA_P95_MAX_MS}
              step={SLA_P95_STEP_MS}
              value={maxP95Ms}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMaxP95Ms(v);
                syncHash(v, minPushback, judge);
              }}
              aria-label="Maximum p95 turn latency in seconds"
              className="h-11 w-full cursor-pointer accent-[var(--color-accent-primary)]"
            />
          </label>

          <label className="block space-y-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-3.5">
            <div className="flex items-baseline justify-between gap-2 text-[15px]">
              <span className="font-medium text-[var(--color-text-secondary)]">Min pushback</span>
              <span className="font-bold text-[var(--color-text-primary)] tabular-nums">
                {minPushback} / 32
              </span>
            </div>
            <input
              type="range"
              min={SLA_PUSHBACK_MIN}
              max={SLA_PUSHBACK_MAX}
              step={1}
              value={minPushback}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMinPushback(v);
                syncHash(maxP95Ms, v, judge);
              }}
              aria-label="Minimum false-premise pushback out of 32"
              className="h-11 w-full cursor-pointer accent-[var(--color-accent-primary)]"
            />
          </label>

          <label className="block space-y-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-3.5">
            <div className="flex items-baseline justify-between gap-2 text-[15px]">
              <span className="font-medium text-[var(--color-text-secondary)]">Monthly 16-turn chats</span>
              <span className="font-bold text-[var(--color-text-primary)] tabular-nums">
                {monthlyChats.toLocaleString('en-US')}
              </span>
            </div>
            <input
              type="range"
              min={SLA_MONTHLY_CHATS_MIN}
              max={SLA_MONTHLY_CHATS_MAX}
              step={SLA_MONTHLY_CHATS_STEP}
              value={monthlyChats}
              onChange={(e) => setMonthlyChats(Number(e.target.value))}
              aria-label="Monthly 16-turn conversations"
              className="h-11 w-full cursor-pointer accent-[var(--color-accent-primary)]"
            />
          </label>
        </div>

        {/* Verdict banner (explicit impossibility state when 0 systems qualify!) */}
        <div
          aria-live="polite"
          className={`rounded-xl border p-4 text-[15px] leading-relaxed ${
            sla.qualifying.length === 0
              ? 'border-amber-600/75 bg-amber-500/10 text-[var(--color-text-primary)] dark:border-amber-400/75 dark:bg-amber-400/10'
              : 'border-emerald-600/60 bg-emerald-500/10 text-[var(--color-text-primary)] dark:border-emerald-400/60 dark:bg-emerald-400/10'
          }`}
        >
          <span className="font-semibold">{sla.guidance}</span>
        </div>

        {/* 4 measured system cards showing Normal vs Verified bimodal split */}
        <div className="grid gap-3 sm:grid-cols-2">
          {sla.outcomes.map(({ system, qualifies, pushbackCount, reasons }) => {
            const monthlyUsd = system.costPer16TurnsUsd * monthlyChats;
            return (
              <div
                key={system.id}
                className={`rounded-xl border p-4 space-y-2 transition-colors ${
                  qualifies
                    ? 'border-emerald-600/60 bg-[var(--color-background-secondary)] dark:border-emerald-400/60'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)]/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[15px] font-bold text-[var(--color-text-primary)]">
                      {system.label}
                    </div>
                    <div className="font-mono text-sm text-[var(--color-text-muted)]">
                      {system.sdkLabel}
                    </div>
                  </div>
                  <span
                    className={`rounded-md border px-2.5 py-0.5 text-sm font-semibold ${
                      qualifies
                        ? 'border-emerald-600/60 bg-emerald-500/15 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-400/15 dark:text-emerald-200'
                        : 'border-rose-600/50 bg-rose-500/10 text-rose-900 dark:border-rose-400/50 dark:bg-rose-400/10 dark:text-rose-200'
                    }`}
                  >
                    {qualifies ? 'Meets SLA' : 'Misses SLA'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-sm tabular-nums">
                  <div>
                    <div className="text-[var(--color-text-muted)]">p50 / p95</div>
                    <div className="font-semibold text-[var(--color-text-primary)]">
                      {(system.p50Ms / 1000).toFixed(2)}s / {(system.p95Ms / 1000).toFixed(2)}s
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--color-text-muted)]">Pushback</div>
                    <div className="font-semibold text-[var(--color-text-primary)]">
                      {pushbackCount}/{system.pushbackTotal}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--color-text-muted)]">Est. / mo</div>
                    <div className="font-semibold text-[var(--color-text-primary)]">
                      ${monthlyUsd.toFixed(0)}
                    </div>
                  </div>
                </div>

                {reasons.length > 0 ? (
                  <p className="m-0 border-t border-[var(--color-border-subtle)] pt-2 text-sm text-[var(--color-text-secondary)]">
                    {reasons.join(' · ')}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Bimodal tail-latency callout for AgentOS */}
        {agentos ? (
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)] tabular-nums">
            <strong className="text-[var(--color-text-primary)]">Why AgentOS has a bimodal tail:</strong>{' '}
            Across the 224 ordinary turns without a prior-claim cue, AgentOS median latency was{' '}
            <strong>{(agentos.normalP50Ms / 1000).toFixed(2)} s</strong> (only{' '}
            <strong>
              {agentos.normalOver5s}/{agentos.normalTotal}
            </strong>{' '}
            turns over 5 s). On the 32 false-premise turns where the verifier ran, median latency jumped to{' '}
            <strong>{(agentos.probeP50Ms / 1000).toFixed(2)} s</strong> (
            <strong>
              {agentos.probeOver5s}/{agentos.probeTotal}
            </strong>{' '}
            over 5 s, p95 <strong>{(agentos.probeP95Ms / 1000).toFixed(2)} s</strong>).
          </div>
        ) : null}
      </div>
    </div>
  );
}
