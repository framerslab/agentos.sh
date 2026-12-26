'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Code2,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import {
  buildDemoPresets,
  generateVaultSessionNonce,
  partitionText,
  runAgentosGuardStream,
  type ChunkSplitMode,
  type GuardPresetId,
} from '@/lib/guards/tier0-stream-engine';
import { trackGuardsEvent } from '@/lib/guards/analytics';

export interface GuardsStreamPlaygroundLabels {
  presetStripAria: string;
  splitStripAria: string;
  streamLive: string;
  streamingLabel: string;
  resetLabel: string;
  editInputLabel: string;
  naiveHeading: string;
  guardedHeading: string;
  auditReceiptLabel: string;
  leaksUnit: string;
  diffFpUnit: string;
  chunksUnit: string;
  holdbackActiveLabel: string;
  emptyHelper: string;
}

export interface GuardsStreamPlaygroundProps {
  labels: GuardsStreamPlaygroundLabels;
}

const SPLIT_MODES: ReadonlyArray<{ id: ChunkSplitMode; label: string }> = [
  { id: '1-byte', label: '1-char SSE' },
  { id: '3-byte', label: '3-char SSE' },
  { id: '16-byte', label: '16-char SSE' },
  { id: 'random', label: 'Random chunks' },
];

export function GuardsStreamPlayground({ labels }: GuardsStreamPlaygroundProps) {
  const presets = useMemo(() => buildDemoPresets(), []);
  const [presetId, setPresetId] = useState<GuardPresetId>('sse-secret-diff');
  const activePreset = presets.find((p) => p.id === presetId) ?? presets[0]!;

  const [splitMode, setSplitMode] = useState<ChunkSplitMode>(activePreset.defaultSplitMode);
  const [customText, setCustomText] = useState<string>(activePreset.sampleInput);
  const deferredText = useDeferredValue(customText);
  const [sessionNonce, setSessionNonce] = useState<string>('a7f2');
  const [isStreaming, setIsStreaming] = useState(false);

  useEffect(() => {
    setSessionNonce(generateVaultSessionNonce());
  }, []);
  const [visibleLen, setVisibleLen] = useState<number>(Number.MAX_SAFE_INTEGER);
  const [liveHoldback, setLiveHoldback] = useState<number>(0);
  const timerRef = useRef<number | null>(null);

  const stopAnimation = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsStreaming(false);
    setLiveHoldback(0);
  }, []);

  useEffect(() => stopAnimation, [stopAnimation]);

  const isCustomInput = deferredText !== activePreset.sampleInput;

  const metrics = useMemo(
    () =>
      runAgentosGuardStream(deferredText, splitMode, {
        enableVaultDemo: activePreset.enableVaultDemo,
        enablePremiseGateDemo: activePreset.enablePremiseGateDemo,
        sessionNonce,
        expectedSecretSubstrings: !isCustomInput ? activePreset.expectedSecretSubstrings : [],
        preservedDiffSubstrings: !isCustomInput ? activePreset.preservedDiffSubstrings : [],
      }),
    [deferredText, splitMode, activePreset, sessionNonce, isCustomInput],
  );

  const selectPreset = (id: GuardPresetId) => {
    stopAnimation();
    const next = presets.find((p) => p.id === id) ?? presets[0]!;
    setPresetId(next.id);
    setSplitMode(next.defaultSplitMode);
    setCustomText(next.sampleInput);
    setVisibleLen(Number.MAX_SAFE_INTEGER);
    trackGuardsEvent('guards_pillar_selected', { preset: next.id });
  };

  const handleSplitChange = (mode: ChunkSplitMode) => {
    stopAnimation();
    setSplitMode(mode);
    setVisibleLen(Number.MAX_SAFE_INTEGER);
  };

  const runLiveStreamReplay = () => {
    stopAnimation();
    trackGuardsEvent('guards_stream_demo_run', {
      preset: presetId,
      splitMode,
      detections: metrics.detections.length,
    });

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !customText.trim()) {
      setVisibleLen(Number.MAX_SAFE_INTEGER);
      return;
    }

    const totalLen = Math.max(metrics.naiveOutput.length, metrics.guardedOutput.length);
    const step = Math.max(4, Math.ceil(totalLen / 28));
    let cursor = 0;
    setVisibleLen(0);
    setIsStreaming(true);
    setLiveHoldback(Math.min(256, customText.length));

    timerRef.current = window.setInterval(() => {
      cursor += step;
      if (cursor >= totalLen) {
        stopAnimation();
        setVisibleLen(Number.MAX_SAFE_INTEGER);
        return;
      }
      setVisibleLen(cursor);
      setLiveHoldback(Math.min(256, Math.max(12, totalLen - cursor)));
    }, 32);
  };

  const handleReset = () => {
    stopAnimation();
    setCustomText(activePreset.sampleInput);
    setSplitMode(activePreset.defaultSplitMode);
    setVisibleLen(Number.MAX_SAFE_INTEGER);
  };

  const displayedNaive =
    visibleLen >= metrics.naiveOutput.length
      ? metrics.naiveOutput
      : metrics.naiveOutput.slice(0, visibleLen);
  const displayedGuarded =
    visibleLen >= metrics.guardedOutput.length
      ? metrics.guardedOutput
      : metrics.guardedOutput.slice(0, visibleLen);

  const previewChunksCount = useMemo(
    () => partitionText(customText, splitMode).length,
    [customText, splitMode],
  );

  const isEmpty = customText.trim().length === 0;

  return (
    <div
      id="playground"
      className="scroll-mt-24 rounded-2xl border border-emerald-500/25 bg-[#0b1020]/95 p-4 sm:p-5 text-slate-100 shadow-2xl shadow-black/40"
    >
      {/* Top row: Preset selector + Split badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <HorizontalScrollStrip
          ariaLabel={labels.presetStripAria}
          className="min-w-0 flex-1"
          scrollClassName="pr-12 sm:pr-8 pb-0.5"
          stepPx={200}
          hideScrollbar
        >
          <div role="tablist" aria-label={labels.presetStripAria} className="flex flex-nowrap gap-1.5">
            {presets.map((preset) => {
              const active = preset.id === presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectPreset(preset.id)}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-[14px] font-semibold transition-colors ${
                    active
                      ? 'border border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white hover:border-white/25'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>
      </div>

      {/* Plain-English 1-2 sentence scenario setup */}
      <p className="mt-3 mb-3 text-[15px] leading-relaxed text-slate-200">
        {activePreset.setupSentence}
      </p>

      {/* Split-mode + Run controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <HorizontalScrollStrip
          ariaLabel={labels.splitStripAria}
          className="min-w-0 flex-1"
          scrollClassName="pr-12 sm:pr-4"
          stepPx={160}
          hideScrollbar
        >
          <div className="flex flex-nowrap items-center gap-1.5">
            {SPLIT_MODES.map((m) => {
              const active = splitMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSplitChange(m.id)}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[14px] font-medium transition-colors ${
                    active
                      ? 'border border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                      : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={runLiveStreamReplay}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-[14px] font-semibold text-white hover:bg-emerald-500 transition-colors"
          >
            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isStreaming ? labels.streamingLabel : labels.streamLive}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label={labels.resetLabel}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-[14px] font-medium text-slate-200 hover:border-white/30 transition-colors"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{labels.resetLabel}</span>
          </button>
        </div>
      </div>

      {isEmpty ? (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-[15px] text-slate-300">
          {labels.emptyHelper}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Pane 1: Naive Per-Chunk Regex */}
          <div className="rounded-xl border border-rose-500/35 bg-rose-950/25 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
              <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{labels.naiveHeading}</span>
              </div>
              <span className="rounded-md border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[14px] font-semibold text-rose-200">
                {isCustomInput ? 'Unmeasured (custom input)' : `${metrics.naiveLeakCount} ${labels.leaksUnit}`}
              </span>
            </div>
            <pre className="m-0 max-h-40 overflow-auto rounded-lg bg-[#070a14]/90 p-3 font-mono text-[14px] leading-relaxed text-rose-100 whitespace-pre-wrap break-all">
              {displayedNaive}
            </pre>
          </div>

          {/* Pane 2: AgentOS guardStream() */}
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
              <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-emerald-200">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>{labels.guardedHeading}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isStreaming && liveHoldback > 0 ? (
                  <span className="rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 font-mono text-[14px] text-cyan-200">
                    {labels.holdbackActiveLabel}: {metrics.maxHoldbackChars} ch
                  </span>
                ) : null}
                <span className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[14px] font-semibold text-emerald-200">
                  {isCustomInput
                    ? `${metrics.detections.length} redacted`
                    : `${metrics.guardedLeakCount} ${labels.leaksUnit}`}
                </span>
              </div>
            </div>
            <pre className="m-0 max-h-44 overflow-auto rounded-lg bg-[#070a14]/90 p-3 font-mono text-[14px] leading-relaxed text-emerald-100 whitespace-pre-wrap break-all">
              {displayedGuarded}
            </pre>
          </div>

          {/* Vault or Premise Gate status strip derived from real engine evaluation */}
          {metrics.vaultDecisions.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2 rounded-xl border border-cyan-400/30 bg-cyan-950/25 p-3 text-[14px]">
              {metrics.vaultDecisions.map((d, idx) => (
                <div
                  key={`${d.toolName}-${d.argKey}-${idx}`}
                  className={
                    d.outcome === 'RESTORED'
                      ? 'flex items-start gap-2 text-emerald-200'
                      : 'flex items-start gap-2 text-amber-200'
                  }
                >
                  {d.outcome === 'RESTORED' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  )}
                  <span>
                    <code className="font-mono">{d.toolName}</code> (
                    <code className="font-mono">{d.argKey}</code>): <strong>{d.outcome}</strong>
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          {activePreset.enablePremiseGateDemo ? (
            <div className="rounded-xl border border-violet-400/35 bg-violet-950/30 p-3 text-[14px] text-violet-100">
              <strong className="font-mono">
                priorClaimCue={String(metrics.priorClaimCueMatched)}
              </strong>{' '}
              ·{' '}
              <strong className="font-mono">
                premiseCheckRequired={String(metrics.premiseCheckRequired)}
              </strong>{' '}
              ·{' '}
              <strong className="font-mono">
                allowMemoryWrite={String(metrics.allowMemoryWrite)}
              </strong>{' '}
              {metrics.priorClaimCuePhrase ? (
                <span>
                  (Tier-0 cue matched <code className="font-mono">&ldquo;{metrics.priorClaimCuePhrase}&rdquo;</code>;
                  secret scrubbed locally before remote history verification.)
                </span>
              ) : (
                <span>(No prior-claim cue matched; scrubbed turn can persist without a verifier call.)</span>
              )}
            </div>
          ) : null}

          {/* Measured Telemetry Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[14px] text-emerald-200">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span suppressHydrationWarning>{metrics.elapsedMs.toFixed(2)} ms</span>
            </span>
            <span className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-slate-200">
              {previewChunksCount} {labels.chunksUnit}
            </span>
            <span className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-slate-200">
              {isCustomInput ? `${metrics.detections.length} matches` : `${metrics.diffFalsePositives} ${labels.diffFpUnit}`}
            </span>
          </div>
        </div>
      )}

      {/* Inline expandable custom editor + non-PII JSON audit receipt */}
      <div className="mt-3 grid gap-2 sm:grid-cols-2 border-t border-white/10 pt-3">
        <details className="group rounded-lg border border-white/10 bg-white/[0.03]">
          <summary className="flex min-h-[44px] cursor-pointer items-center justify-between px-3 py-2 text-[14px] font-medium text-slate-200 hover:text-white list-none">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span>{labels.editInputLabel}</span>
            </span>
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="p-3 pt-0">
            <textarea
              value={customText}
              maxLength={4000}
              onChange={(e) => {
                stopAnimation();
                setCustomText(e.target.value.slice(0, 4000));
                setVisibleLen(Number.MAX_SAFE_INTEGER);
              }}
              rows={5}
              aria-label={labels.editInputLabel}
              className="w-full rounded-lg border border-white/15 bg-[#060913] p-2.5 font-mono text-[14px] text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
          </div>
        </details>

        <details className="group rounded-lg border border-white/10 bg-white/[0.03]">
          <summary className="flex min-h-[44px] cursor-pointer items-center justify-between px-3 py-2 text-[14px] font-medium text-slate-200 hover:text-white list-none">
            <span className="inline-flex items-center gap-1.5">
              <Code2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <span>{labels.auditReceiptLabel}</span>
            </span>
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="p-3 pt-0">
            <pre
              suppressHydrationWarning
              className="m-0 max-h-44 overflow-auto rounded-lg bg-[#060913] p-2.5 font-mono text-[14px] text-cyan-100 whitespace-pre-wrap"
            >
              {JSON.stringify(metrics.auditReceipt, null, 2)}
            </pre>
          </div>
        </details>
      </div>
    </div>
  );
}
