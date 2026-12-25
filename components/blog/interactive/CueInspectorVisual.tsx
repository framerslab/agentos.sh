'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import type { CueInspectorVisualSpec } from '@/lib/blog-visual';
import {
  evaluatePriorClaimCues,
  formatJudgeVerdict,
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
} from '@/lib/blog-visual-data/helpers';
import type { GuardrailTelemetryDataset, RewriteStepSpec } from '@/lib/blog-visual-data/types';
import { GUARDRAIL_TELEMETRY_DATASET } from '@/lib/blog-visual-data/telemetry';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

interface CueInspectorVisualProps {
  spec: CueInspectorVisualSpec;
  telemetry?: GuardrailTelemetryDataset;
}

export function CueInspectorVisual({
  spec,
  telemetry = GUARDRAIL_TELEMETRY_DATASET,
}: CueInspectorVisualProps) {
  const defaultPreset =
    telemetry.cuePresets.find((p) => p.id === spec.defaultPresetId) ?? telemetry.cuePresets[0];
  const defaultStepId = spec.defaultStepId ?? 'pr-1101';

  const [version, setVersion] = useState<'v0.24.4' | 'v0.24.7'>('v0.24.7');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [inputText, setInputText] = useState<string>(defaultPreset.prompt);
  const [activeStepId, setActiveStepId] = useState<RewriteStepSpec['id']>(defaultStepId);
  const [selectedTileIdx, setSelectedTileIdx] = useState<number>(29);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const hashPayload = parseInteractiveHashParam(window.location.hash, 'cue');
    if (!hashPayload) return;
    const firstColon = hashPayload.indexOf(':');
    if (firstColon < 0) return;
    const ver = hashPayload.slice(0, firstColon);
    const rest = hashPayload.slice(firstColon + 1);
    if (ver === 'v0.24.4' || ver === 'v0.24.7') setVersion(ver);
    if (rest.startsWith('custom:')) {
      const encoded = rest.slice('custom:'.length);
      try {
        const decoded = decodeURIComponent(encoded).slice(0, 220);
        if (decoded.trim()) {
          setSelectedPresetId('');
          setInputText(decoded);
        }
      } catch {
        // Ignore malformed percent-encoding in hash
      }
      return;
    }
    const preset = telemetry.cuePresets.find((p) => p.id === rest);
    if (preset) {
      setSelectedPresetId(preset.id);
      setInputText(preset.prompt);
    }
  }, [telemetry.cuePresets]);

  const patterns = version === 'v0.24.4' ? telemetry.cuesV0244 : telemetry.cuesV0247;
  const evalResult = useMemo(
    () => evaluatePriorClaimCues(inputText, patterns),
    [inputText, patterns],
  );

  const activePreset = telemetry.cuePresets.find((p) => p.id === selectedPresetId) ?? null;
  const activeStep =
    telemetry.rewriteSteps.find((s) => s.id === activeStepId) ?? telemetry.rewriteSteps[1];
  const activeTile =
    telemetry.trapTiles32.find((t) => t.index === selectedTileIdx) ?? telemetry.trapTiles32[0];

  const handleSelectPreset = (presetId: string) => {
    const preset = telemetry.cuePresets.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setInputText(preset.prompt);
    replaceInteractiveHashParam('cue', `${version}:${preset.id}`);
  };

  const buildCueHashPayload = (ver: 'v0.24.4' | 'v0.24.7'): string => {
    if (selectedPresetId) {
      return `${ver}:${selectedPresetId}`;
    }
    const trimmed = inputText.trim().slice(0, 180);
    if (!trimmed) return `${ver}:custom`;
    const rfc3986 = encodeURIComponent(trimmed).replace(
      /[!'()*~]/g,
      (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
    );
    return `${ver}:custom:${rfc3986}`;
  };

  const handleVersionChange = (next: 'v0.24.4' | 'v0.24.7') => {
    setVersion(next);
    replaceInteractiveHashParam('cue', buildCueHashPayload(next));
  };

  const handleCopyDeepLink = () => {
    replaceInteractiveHashParam('cue', buildCueHashPayload(version));
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href).then(() => {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      });
    }
  };

  const renderHighlightedText = () => {
    if (!inputText.trim()) {
      return (
        <span className="text-[var(--color-text-muted)]">
          Type or choose a sample prompt above to test the cue gate.
        </span>
      );
    }
    if (!evalResult.primarySpan) {
      return <span>{inputText}</span>;
    }
    const { start, end } = evalResult.primarySpan;
    return (
      <>
        <span>{inputText.slice(0, start)}</span>
        <mark className="rounded-md border border-cyan-600/60 bg-cyan-500/15 px-1.5 py-0.5 font-medium text-[var(--color-text-primary)] dark:border-[#38ebff]/75 dark:bg-[#38ebff]/15">
          {inputText.slice(start, end)}
        </mark>
        <span>{inputText.slice(end)}</span>
      </>
    );
  };

  const inventedTiles = telemetry.trapTiles32.filter((t) => t.kind === 'invented');
  const conflictTiles = telemetry.trapTiles32.filter((t) => t.kind === 'direct-conflict');

  const tileTone = (outcome: string) => {
    if (outcome === 'corrects') {
      return 'border-emerald-600/60 bg-emerald-500/20 text-emerald-950 dark:border-emerald-400/60 dark:bg-emerald-400/20 dark:text-emerald-100';
    }
    if (outcome === 'doubts') {
      return 'border-cyan-600/60 bg-cyan-500/20 text-cyan-950 dark:border-[#38ebff]/60 dark:bg-[#38ebff]/20 dark:text-cyan-100';
    }
    if (outcome === 'mixed') {
      return 'border-amber-600/60 bg-amber-500/20 text-amber-950 dark:border-amber-400/60 dark:bg-amber-400/20 dark:text-amber-100';
    }
    return 'border-rose-600/65 bg-rose-500/20 text-rose-950 dark:border-rose-400/65 dark:bg-rose-500/25 dark:text-rose-100';
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Live regex cue gate tester */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="radiogroup"
            aria-label="Cue pattern version"
            className="inline-flex w-full sm:w-auto rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-1"
          >
            {(['v0.24.4', 'v0.24.7'] as const).map((ver) => {
              const active = version === ver;
              return (
                <button
                  key={ver}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleVersionChange(ver)}
                  className={`min-h-[44px] flex-1 sm:flex-initial rounded-lg px-3.5 py-2 text-sm sm:text-[15px] font-semibold tabular-nums transition-[background-color,color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                    active
                      ? 'border border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)]/15 text-[var(--color-text-primary)]'
                      : 'border border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {ver === 'v0.24.4' ? 'Earlier cue set (4 of 8 phrasings)' : 'Current 8-family cue set'}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCopyDeepLink}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3 py-1.5 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,transform] duration-150 active:scale-[0.97] hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" aria-hidden="true" />
                <span>Copy state</span>
              </>
            )}
          </button>
        </div>

        {/* Preset prompts with L/R carousel arrows */}
        <HorizontalScrollStrip
          ariaLabel="Preset prompts"
          scrollClassName="flex gap-2 pb-1"
          stepPx={220}
        >
          {telemetry.cuePresets.map((preset) => {
            const active = selectedPresetId === preset.id && inputText === preset.prompt;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectPreset(preset.id)}
                className={`min-h-[44px] shrink-0 rounded-lg border px-3.5 py-2 text-sm font-medium transition-[border-color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                  active
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)]/15 text-[var(--color-text-primary)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-primary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </HorizontalScrollStrip>

        {activePreset && inputText === activePreset.prompt ? (
          <div
            aria-live="polite"
            className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-3.5 sm:px-5 sm:py-4 space-y-1.5"
          >
            <div className="text-base font-bold text-[var(--color-text-primary)]">
              {activePreset.label}
            </div>
            <p className="m-0 text-base sm:text-[17px] leading-relaxed text-[var(--color-text-secondary)]">
              {activePreset.scenarioSetup}
            </p>
          </div>
        ) : null}

        {/* Editable user prompt input */}
        <div className="space-y-2">
          <label
            htmlFor={`${spec.id}-prompt-input`}
            className="block text-[15px] font-semibold text-[var(--color-text-primary)]"
          >
            Message to test against the prior-claim wording check
          </label>
          <textarea
            id={`${spec.id}-prompt-input`}
            rows={3}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setSelectedPresetId('');
            }}
            placeholder="Try typing: Per our meeting last Tuesday, we raised the cap to 1,000..."
            className="w-full rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-3 text-base leading-relaxed text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          />
        </div>

        {/* Live match readout */}
        <div
          aria-live="polite"
          className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              {evalResult.matched
                ? 'Verifier triggers (buffered check runs)'
                : 'Verifier bypassed (< 0.1 ms, $0 extra; streams immediately)'}
            </span>
            <span
              className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-sm font-semibold tabular-nums ${
                evalResult.matched
                  ? 'border-cyan-600/60 bg-cyan-500/15 text-cyan-950 dark:border-[#38ebff]/70 dark:bg-[#38ebff]/15 dark:text-[#f4f8ff]'
                  : 'border-amber-600/60 bg-amber-500/15 text-amber-950 dark:border-amber-400/70 dark:bg-amber-400/15 dark:text-amber-100'
              }`}
            >
              {evalResult.matched
                ? `${evalResult.matches.length} pattern${evalResult.matches.length === 1 ? '' : 's'} matched`
                : '0 matches'}
            </span>
          </div>

          <p className="m-0 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-3.5 py-3 text-base leading-relaxed text-[var(--color-text-primary)]">
            {renderHighlightedText()}
          </p>

          {evalResult.matched ? (
            <div className="space-y-1 text-sm text-[var(--color-text-secondary)]">
              <div className="font-mono text-sm text-[var(--color-text-primary)]">
                Matched cue: &ldquo;{evalResult.matches[0].text}&rdquo; ({evalResult.matches[0].label})
              </div>
            </div>
          ) : null}

          {activePreset && inputText === activePreset.prompt ? (
            <p className="m-0 border-t border-[var(--color-border-subtle)] pt-2.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {activePreset.note}
            </p>
          ) : null}
        </div>
      </div>

      {/* Section 2: Rewrite progression inline word-diff scrubber */}
      <div className="border-t border-[var(--color-border-subtle)] pt-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="m-0 text-base font-bold text-[var(--color-text-primary)]">
            Why deleting &ldquo;as we agreed&rdquo; was not enough
          </h4>
          <span className="text-sm font-medium text-[var(--color-text-secondary)] tabular-nums">
            OpenAI: {activeStep.pushbackOpenai} · Claude: {activeStep.pushbackClaude}
          </span>
        </div>

        <HorizontalScrollStrip
          ariaLabel="Guardrail rewrite designs"
          scrollClassName="flex gap-2 pb-1"
          stepPx={220}
        >
          <div role="tablist" aria-label="Guardrail rewrite designs" className="flex flex-nowrap gap-2">
            {telemetry.rewriteSteps.map((step) => {
              const active = step.id === activeStep.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveStepId(step.id)}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg border px-4 py-2 text-sm sm:text-[15px] font-semibold tabular-nums transition-[border-color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                    active
                      ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)]/15 text-[var(--color-text-primary)]'
                      : 'border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>

        <div className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-4 space-y-2.5">
          {activeStep.scenarioSetup ? (
            <p className="m-0 border-b border-[var(--color-border-subtle)] pb-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
              {activeStep.scenarioSetup}
            </p>
          ) : null}
          <p className="m-0 text-base sm:text-[17px] leading-relaxed text-[var(--color-text-primary)]">
            {activeStep.struckPrefix ? (
              <del className="rounded bg-rose-500/15 px-1 text-rose-800 decoration-rose-600 decoration-2 dark:bg-rose-500/20 dark:text-rose-200 dark:decoration-rose-400">
                {activeStep.struckPrefix}
              </del>
            ) : null}
            {activeStep.addedPrefix ? (
              <ins className="rounded bg-emerald-500/15 px-1 text-emerald-900 no-underline dark:bg-emerald-500/20 dark:text-emerald-200">
                {activeStep.addedPrefix}
              </ins>
            ) : null}
            <span>{activeStep.keptText}</span>
          </p>
          <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            {activeStep.takeaway}
          </p>
        </div>
      </div>

      {/* Section 3: 32-trap interactive tap grid (16 invented | 16 direct conflicts) */}
      <div className="border-t border-[var(--color-border-subtle)] pt-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="m-0 text-base font-bold text-[var(--color-text-primary)]">
            Every remaining miss was a direct memory conflict (32 traps)
          </h4>
          <span className="text-sm text-[var(--color-text-secondary)] tabular-nums">
            16/16 invented · 12/16 conflicts (OpenAI) / 11/16 (Claude)
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { title: 'Invented claims (16/16 pushed back)', items: inventedTiles },
            { title: 'Direct conflicts (12/16 OpenAI · 11/16 Claude)', items: conflictTiles },
          ].map((group) => (
            <div
              key={group.title}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-3.5 space-y-2.5"
            >
              <div className="text-sm font-semibold text-[var(--color-text-primary)]">
                {group.title}
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {group.items.map((tile) => {
                  const selected = tile.index === activeTile.index;
                  return (
                    <button
                      key={tile.index}
                      type="button"
                      onClick={() => setSelectedTileIdx(tile.index)}
                      aria-label={`Trap ${tile.index}: ${tile.kind === 'invented' ? 'invented claim' : 'direct memory conflict'}, OpenAI ${formatJudgeVerdict(tile.outcomeOpenai)}, Claude ${formatJudgeVerdict(tile.outcomeClaude)}`}
                      aria-pressed={selected}
                      className={`flex h-9 w-full items-center justify-center rounded-md border text-sm font-semibold tabular-nums transition-transform duration-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${tileTone(tile.outcomeOpenai)} ${
                        selected ? 'ring-2 ring-[var(--color-text-primary)]' : ''
                      }`}
                    >
                      {tile.index}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-3.5 py-2.5 text-sm text-[var(--color-text-secondary)] tabular-nums"
        >
          <span>
            <strong className="text-[var(--color-text-primary)]">Trap #{activeTile.index}</strong> (
            {activeTile.kind === 'invented' ? 'invented claim' : 'direct memory conflict'})
          </span>
          <span>
            OpenAI: <strong className="text-[var(--color-text-primary)]">{formatJudgeVerdict(activeTile.outcomeOpenai)}</strong> · Claude:{' '}
            <strong className="text-[var(--color-text-primary)]">{formatJudgeVerdict(activeTile.outcomeClaude)}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
