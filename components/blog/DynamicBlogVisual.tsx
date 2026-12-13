'use client';

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Gauge,
  Pause,
  Play,
  StickyNote,
  Terminal,
  User,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  computeMetricDelta,
  formatValueWithUnit,
  layoutPipelineDag,
  parseBlogVisual,
  parseInlineRichText,
  type BarsVisualSpec,
  type BlogVisualSpec,
  type ComputedDelta,
  type DialoguePane,
  type DialogueRole,
  type DialogueVerdictTone,
  type DialogueVisualSpec,
  type JourneyStepKind,
  type JourneyVisualSpec,
  type PipelineEdge,
  type PipelineEdgePath,
  type PipelineVisualSpec,
  type VisualTone,
} from '@/lib/blog-visual';

interface ToneStyle {
  bar: string;
  dot: string;
  border: string;
  bg: string;
  text: string;
  stroke: string;
}

const TONE_STYLES: Record<VisualTone, ToneStyle> = {
  cyan: {
    bar: 'bg-cyan-600 dark:bg-cyan-400',
    dot: 'bg-cyan-600 dark:bg-cyan-400',
    border: 'border-cyan-600/40 dark:border-cyan-400/45',
    bg: 'bg-cyan-50 dark:bg-cyan-950/45',
    text: 'text-cyan-900 dark:text-cyan-200',
    stroke: '#0891b2',
  },
  violet: {
    bar: 'bg-violet-600 dark:bg-violet-400',
    dot: 'bg-violet-600 dark:bg-violet-400',
    border: 'border-violet-600/40 dark:border-violet-400/45',
    bg: 'bg-violet-50 dark:bg-violet-950/45',
    text: 'text-violet-900 dark:text-violet-200',
    stroke: '#7c3aed',
  },
  emerald: {
    bar: 'bg-emerald-600 dark:bg-emerald-400',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    border: 'border-emerald-600/40 dark:border-emerald-400/45',
    bg: 'bg-emerald-50 dark:bg-emerald-950/45',
    text: 'text-emerald-900 dark:text-emerald-200',
    stroke: '#059669',
  },
  amber: {
    bar: 'bg-amber-600 dark:bg-amber-400',
    dot: 'bg-amber-600 dark:bg-amber-400',
    border: 'border-amber-600/45 dark:border-amber-400/45',
    bg: 'bg-amber-50 dark:bg-amber-950/45',
    text: 'text-amber-900 dark:text-amber-200',
    stroke: '#d97706',
  },
  rose: {
    bar: 'bg-rose-600 dark:bg-rose-400',
    dot: 'bg-rose-600 dark:bg-rose-400',
    border: 'border-rose-600/40 dark:border-rose-400/45',
    bg: 'bg-rose-50 dark:bg-rose-950/45',
    text: 'text-rose-900 dark:text-rose-200',
    stroke: '#e11d48',
  },
  neutral: {
    bar: 'bg-slate-600 dark:bg-slate-400',
    dot: 'bg-slate-600 dark:bg-slate-400',
    border: 'border-slate-500/40 dark:border-slate-400/40',
    bg: 'bg-slate-100 dark:bg-slate-800/70',
    text: 'text-slate-800 dark:text-slate-200',
    stroke: '#64748b',
  },
};

const DEFAULT_SERIES_TONES: readonly VisualTone[] = [
  'cyan',
  'violet',
  'emerald',
  'amber',
  'rose',
  'neutral',
];

function getToneStyle(tone: VisualTone | undefined, fallbackIndex = 0): ToneStyle {
  if (tone && TONE_STYLES[tone]) return TONE_STYLES[tone];
  const fallback = DEFAULT_SERIES_TONES[fallbackIndex % DEFAULT_SERIES_TONES.length];
  return TONE_STYLES[fallback];
}

function InlineRichText({ text }: { text: string }) {
  const tokens = useMemo(() => parseInlineRichText(text), [text]);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.kind === 'bold') {
          return (
            <strong key={idx} className="font-semibold text-[var(--color-text-primary)]">
              {tok.value}
            </strong>
          );
        }
        if (tok.kind === 'code') {
          return (
            <code
              key={idx}
              className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-background-tertiary)] px-1.5 py-0.5 font-mono text-[0.9em] text-[var(--color-text-primary)] break-words"
            >
              {tok.value}
            </code>
          );
        }
        return <span key={idx}>{tok.value}</span>;
      })}
    </>
  );
}

function DeltaBadge({ delta }: { delta: ComputedDelta }) {
  const toneClass =
    delta.sentiment === 'positive'
      ? 'border-emerald-600/40 bg-emerald-50 text-emerald-900 dark:border-emerald-400/45 dark:bg-emerald-950/55 dark:text-emerald-200'
      : delta.sentiment === 'negative'
        ? 'border-rose-600/40 bg-rose-50 text-rose-900 dark:border-rose-400/45 dark:bg-rose-950/55 dark:text-rose-200'
        : 'border-slate-400/40 bg-slate-100 text-slate-800 dark:border-slate-500/45 dark:bg-slate-800/70 dark:text-slate-200';

  return (
    <span
      aria-label={delta.ariaLabel}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm font-semibold tabular-nums whitespace-nowrap ${toneClass}`}
    >
      <span aria-hidden="true">{delta.arrow}</span>
      <span>{delta.badgeText}</span>
    </span>
  );
}

/**
 * SSR-safe IntersectionObserver hook.
 * Starts visible on SSR/hydration (zero CLS, static export safe).
 * Below-the-fold figures arm to hidden on mount and animate in once intersecting.
 */
function useScrollReveal(
  ref: RefObject<HTMLElement>,
  reducedMotion: boolean,
): 'visible' | 'armed' {
  const [stage, setStage] = useState<'visible' | 'armed'>('visible');

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion || typeof IntersectionObserver === 'undefined') {
      setStage('visible');
      return;
    }
    const rect = el.getBoundingClientRect();
    const inViewport = rect.top < window.innerHeight * 0.96 && rect.bottom > 0;
    if (inViewport) {
      setStage('visible');
      return;
    }

    setStage('armed');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setStage('visible');
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -32px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, reducedMotion]);

  return reducedMotion ? 'visible' : stage;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Horizontal scroll rail with automatic overflow detection and clickable
 * Left (‹) / Right (›) carousel arrows whenever content overflows.
 */
function HorizontalScrollRail({
  ariaLabel,
  children,
  className = '',
}: {
  ariaLabel: string;
  children: ReactNode;
  className?: string;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState({ hasOverflow: false, canLeft: false, canRight: false });

  const updateOverflow = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 2;
    const canLeft = el.scrollLeft > 2;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setOverflow((prev) =>
      prev.hasOverflow === hasOverflow &&
      prev.canLeft === canLeft &&
      prev.canRight === canRight
        ? prev
        : { hasOverflow, canLeft, canRight },
    );
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    updateOverflow();

    const onScroll = () => updateOverflow();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateOverflow);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateOverflow);
      ro.observe(el);
    }
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateOverflow);
      ro?.disconnect();
    };
  }, [updateOverflow]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const delta = Math.max(180, Math.round(el.clientWidth * 0.65)) * direction;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className={`relative flex items-center gap-1.5 ${className}`}>
      {overflow.hasOverflow ? (
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          disabled={!overflow.canLeft}
          aria-label={`Scroll ${ariaLabel} left`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-primary)] transition hover:border-[var(--color-border-interactive)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      <div
        ref={railRef}
        className="blog-visual-tabs-scroll flex min-w-0 flex-1 items-stretch overflow-x-auto"
      >
        {children}
      </div>

      {overflow.hasOverflow ? (
        <button
          type="button"
          onClick={() => scrollByStep(1)}
          disabled={!overflow.canRight}
          aria-label={`Scroll ${ariaLabel} right`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-primary)] transition hover:border-[var(--color-border-interactive)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Primitive 1: Journey Stepper                                              */
/* -------------------------------------------------------------------------- */

const STEP_KIND_META: Record<
  JourneyStepKind,
  { badge: string; tone: VisualTone; Icon: typeof Bug }
> = {
  bug: { badge: 'BUG', tone: 'rose', Icon: Bug },
  fix: { badge: 'FIX', tone: 'emerald', Icon: Wrench },
  measure: { badge: 'MEASURE', tone: 'cyan', Icon: Gauge },
  note: { badge: 'NOTE', tone: 'violet', Icon: StickyNote },
};

function JourneyVisual({
  spec,
  isPaused,
  forcePlay,
  revealStage,
}: {
  spec: JourneyVisualSpec;
  isPaused: boolean;
  forcePlay: boolean;
  revealStage: 'visible' | 'armed';
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const desktopBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const mobileBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const detailPanelId = `${spec.id}-step-detail`;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefix = `#${spec.id}-`;
    if (window.location.hash.startsWith(prefix)) {
      const parsed = Number.parseInt(window.location.hash.slice(prefix.length), 10);
      if (Number.isInteger(parsed) && parsed >= 0 && parsed < spec.steps.length) {
        setSelectedIndex(parsed);
      }
    }
  }, [spec.id, spec.steps.length]);

  const selectStep = (index: number, focusTarget?: 'desktop' | 'mobile') => {
    setSelectedIndex(index);
    if (focusTarget === 'desktop') {
      const btn = desktopBtnRefs.current[index];
      btn?.focus();
      btn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    } else if (focusTarget === 'mobile') {
      mobileBtnRefs.current[index]?.focus();
    }
    if (typeof window !== 'undefined') {
      try {
        window.history.replaceState(null, '', `#${spec.id}-${index}`);
      } catch {
        /* ignore history errors in sandboxed iframes */
      }
    }
  };

  const handleStepKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
    target: 'desktop' | 'mobile',
  ) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      selectStep((index + 1) % spec.steps.length, target);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectStep((index - 1 + spec.steps.length) % spec.steps.length, target);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectStep(0, target);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectStep(spec.steps.length - 1, target);
    }
  };

  const activeStep = spec.steps[selectedIndex] ?? spec.steps[0];
  const activeMeta = STEP_KIND_META[activeStep.kind];
  const activeTone = TONE_STYLES[activeMeta.tone];
  const activeDelta = activeStep.metric
    ? computeMetricDelta(
        activeStep.metric.before,
        activeStep.metric.after,
        activeStep.metric.unit,
        activeStep.metric.better,
      )
    : null;

  return (
    <div className="space-y-5">
      {/* Desktop (>= 768px): Horizontal stepper with flowing SVG connectors */}
      <div className="hidden md:block">
        <HorizontalScrollRail ariaLabel="journey steps">
          <ol className="flex w-full items-stretch gap-0 py-1">
            {spec.steps.map((step, idx) => {
              const meta = STEP_KIND_META[step.kind];
              const tone = TONE_STYLES[meta.tone];
              const Icon = meta.Icon;
              const isSelected = idx === selectedIndex;
              const delta = step.metric
                ? computeMetricDelta(
                    step.metric.before,
                    step.metric.after,
                    step.metric.unit,
                    step.metric.better,
                  )
                : null;

              return (
                <li
                  key={idx}
                  id={`${spec.id}-${idx}`}
                  className="flex min-w-[190px] flex-1 items-center"
                >
                  <button
                    ref={(el) => {
                      desktopBtnRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => selectStep(idx)}
                    onKeyDown={(e) => handleStepKeyDown(e, idx, 'desktop')}
                    aria-pressed={isSelected}
                    aria-expanded={isSelected}
                    aria-controls={detailPanelId}
                    style={{
                      opacity: revealStage === 'armed' ? 0 : 1,
                      transform: revealStage === 'armed' ? 'translateY(8px)' : 'translateY(0)',
                      transition: `opacity 450ms ease ${idx * 65}ms, transform 450ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 65}ms`,
                    }}
                    className={`flex h-full w-full flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                      isSelected
                        ? `${tone.border} ${tone.bg} shadow-sm ring-1 ring-[var(--color-border-interactive)]`
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] hover:border-[var(--color-border-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-sm font-semibold ${tone.border} ${tone.bg} ${tone.text}`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{meta.badge}</span>
                      </span>
                      <span className="text-sm font-medium tabular-nums text-[var(--color-text-muted)]">
                        {idx + 1}/{spec.steps.length}
                      </span>
                    </div>

                    <p className="text-[15px] font-semibold leading-snug text-[var(--color-text-primary)]">
                      {step.label}
                    </p>

                    {delta ? (
                      <div className="pt-0.5">
                        <DeltaBadge delta={delta} />
                      </div>
                    ) : null}
                  </button>

                  {idx < spec.steps.length - 1 ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 36 20"
                      className="h-5 w-9 shrink-0 overflow-visible"
                    >
                      <line
                        x1="2"
                        y1="10"
                        x2="28"
                        y2="10"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className={`blog-visual-dash-flow text-[var(--color-accent-primary)] ${
                          isPaused ? 'blog-visual-paused' : forcePlay ? 'blog-visual-force-play' : ''
                        }`}
                      />
                      <polygon
                        points="26,5 34,10 26,15"
                        fill="currentColor"
                        className="text-[var(--color-accent-primary)]"
                      />
                    </svg>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </HorizontalScrollRail>
      </div>

      {/* Mobile (< 768px): Vertical stepper with flowing SVG connectors */}
      <ol className="flex flex-col md:hidden">
        {spec.steps.map((step, idx) => {
          const meta = STEP_KIND_META[step.kind];
          const tone = TONE_STYLES[meta.tone];
          const Icon = meta.Icon;
          const isSelected = idx === selectedIndex;
          const delta = step.metric
            ? computeMetricDelta(
                step.metric.before,
                step.metric.after,
                step.metric.unit,
                step.metric.better,
              )
            : null;

          return (
            <li key={idx} className="flex flex-col items-stretch">
              <button
                ref={(el) => {
                  mobileBtnRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => selectStep(idx)}
                onKeyDown={(e) => handleStepKeyDown(e, idx, 'mobile')}
                aria-pressed={isSelected}
                aria-expanded={isSelected}
                aria-controls={detailPanelId}
                className={`flex w-full flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                  isSelected
                    ? `${tone.border} ${tone.bg} shadow-sm`
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-sm font-semibold ${tone.border} ${tone.bg} ${tone.text}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{meta.badge}</span>
                  </span>
                  <span className="text-sm font-medium tabular-nums text-[var(--color-text-muted)]">
                    Step {idx + 1} of {spec.steps.length}
                  </span>
                </div>
                <p className="text-[15px] font-semibold leading-snug text-[var(--color-text-primary)]">
                  {step.label}
                </p>
                {delta ? (
                  <div>
                    <DeltaBadge delta={delta} />
                  </div>
                ) : null}
              </button>

              {idx < spec.steps.length - 1 ? (
                <div className="flex justify-center py-0.5">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 28"
                    className="h-7 w-5 overflow-visible"
                  >
                    <line
                      x1="10"
                      y1="2"
                      x2="10"
                      y2="20"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className={`blog-visual-dash-flow text-[var(--color-accent-primary)] ${
                        isPaused ? 'blog-visual-paused' : forcePlay ? 'blog-visual-force-play' : ''
                      }`}
                    />
                    <polygon
                      points="5,18 10,26 15,18"
                      fill="currentColor"
                      className="text-[var(--color-accent-primary)]"
                    />
                  </svg>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {/* Active step detail panel */}
      <div
        id={detailPanelId}
        aria-live="polite"
        className={`rounded-xl border p-4 sm:p-5 ${activeTone.border} bg-[var(--color-background-secondary)]`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-sm font-semibold ${activeTone.border} ${activeTone.bg} ${activeTone.text}`}
            >
              <activeMeta.Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{activeMeta.badge}</span>
            </span>
            <h4 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
              {activeStep.label}
            </h4>
          </div>
          <span className="font-mono text-sm tabular-nums text-[var(--color-text-muted)]">
            #{spec.id}-{selectedIndex}
          </span>
        </div>

        {activeStep.detail ? (
          <p className="mt-3 mb-0 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            <InlineRichText text={activeStep.detail} />
          </p>
        ) : null}

        {activeStep.metric && activeDelta ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-3">
            <div className="space-y-0.5">
              <div className="text-sm font-medium text-[var(--color-text-muted)]">
                {activeStep.metric.name} ({activeStep.metric.better === 'lower' ? 'lower is better' : 'higher is better'})
              </div>
              <div className="flex flex-wrap items-center gap-2 text-base font-semibold tabular-nums text-[var(--color-text-primary)]">
                <span>{formatValueWithUnit(activeStep.metric.before, activeStep.metric.unit)}</span>
                <span aria-hidden="true" className="text-[var(--color-text-muted)]">
                  →
                </span>
                <span>{formatValueWithUnit(activeStep.metric.after, activeStep.metric.unit)}</span>
              </div>
            </div>
            <DeltaBadge delta={activeDelta} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Primitive 2: Animated Bar Comparison                                      */
/* -------------------------------------------------------------------------- */

function BarsVisual({
  spec,
  revealStage,
}: {
  spec: BarsVisualSpec;
  revealStage: 'visible' | 'armed';
}) {
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const tabBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabPanelId = `${spec.id}-bars-panel`;
  const activeTab = spec.tabs[activeTabIndex] ?? spec.tabs[0];

  const refSeriesIndex = useMemo(
    () => activeTab.series.findIndex((s) => s.ref === true),
    [activeTab.series],
  );

  const axisMax = useMemo(() => {
    let max = spec.baseline ? spec.baseline.value : 0;
    for (const s of activeTab.series) {
      for (const v of s.values) {
        if (v > max) max = v;
      }
      if (s.ci) {
        for (const [, hi] of s.ci) {
          if (hi > max) max = hi;
        }
      }
    }
    if (max <= 0) return 1;
    if (spec.unit === '%' && max <= 100) return 100;
    return max * 1.1;
  }, [activeTab.series, spec.baseline, spec.unit]);

  const focusTab = (nextIdx: number) => {
    setActiveTabIndex(nextIdx);
    const btn = tabBtnRefs.current[nextIdx];
    btn?.focus();
    btn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusTab((index + 1) % spec.tabs.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusTab((index - 1 + spec.tabs.length) % spec.tabs.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusTab(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusTab(spec.tabs.length - 1);
    }
  };

  const baselinePct =
    spec.baseline !== undefined ? Math.min(100, (spec.baseline.value / axisMax) * 100) : null;

  return (
    <div className="space-y-5">
      {/* Multi-tab switcher with overflow L/R arrows + keyboard stepping */}
      {spec.tabs.length > 1 ? (
        <HorizontalScrollRail ariaLabel="chart tabs">
          <div
            role="tablist"
            aria-label={`${spec.title} views`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-1"
          >
            {spec.tabs.map((tab, idx) => {
              const isSelected = idx === activeTabIndex;
              return (
                <button
                  key={idx}
                  ref={(el) => {
                    tabBtnRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${spec.id}-tab-${idx}`}
                  aria-selected={isSelected}
                  aria-controls={tabPanelId}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTabIndex(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                    isSelected
                      ? 'bg-[var(--color-background-card)] text-[var(--color-text-primary)] shadow-sm ring-1 ring-[var(--color-border-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </HorizontalScrollRail>
      ) : null}

      {/* Legend & direction indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          {activeTab.series.map((series, sIdx) => {
            const tone = getToneStyle(series.tone, sIdx);
            return (
              <div key={sIdx} className="inline-flex items-center gap-2 text-sm">
                <span className={`h-3 w-3 rounded-sm ${tone.dot}`} aria-hidden="true" />
                <span className="font-medium text-[var(--color-text-primary)]">{series.name}</span>
                {series.ref ? (
                  <span className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-1.5 py-0.5 text-sm font-semibold text-[var(--color-text-secondary)]">
                    REF
                  </span>
                ) : null}
              </div>
            );
          })}
          {spec.baseline ? (
            <div className="inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-0 border-l-2 border-dashed border-amber-600 dark:border-amber-400"
              />
              <span>
                {spec.baseline.label}:{' '}
                <strong className="font-semibold tabular-nums text-[var(--color-text-primary)]">
                  {formatValueWithUnit(spec.baseline.value, spec.unit)}
                </strong>
              </span>
            </div>
          ) : null}
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-2.5 py-0.5 text-sm font-medium text-[var(--color-text-secondary)]">
          <span aria-hidden="true">{spec.better === 'lower' ? '▼' : '▲'}</span>
          <span>{spec.better === 'lower' ? 'Lower is better' : 'Higher is better'}</span>
        </span>
      </div>

      {/* Category groups */}
      <div
        id={tabPanelId}
        role={spec.tabs.length > 1 ? 'tabpanel' : undefined}
        aria-labelledby={spec.tabs.length > 1 ? `${spec.id}-tab-${activeTabIndex}` : undefined}
        className="space-y-4"
      >
        {activeTab.categories.map((category, catIdx) => {
          const refValue =
            refSeriesIndex >= 0
              ? activeTab.series[refSeriesIndex]?.values[catIdx]
              : spec.baseline?.value;

          return (
            <div
              key={catIdx}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4"
            >
              <div className="mb-3 text-[15px] font-semibold text-[var(--color-text-primary)]">
                {category}
              </div>

              <div className="space-y-3">
                {activeTab.series.map((series, sIdx) => {
                  const val = series.values[catIdx];
                  const ciPair = series.ci?.[catIdx];
                  const tone = getToneStyle(series.tone, sIdx);
                  const widthPct = Math.min(100, (val / axisMax) * 100);

                  const showDelta =
                    refValue !== undefined &&
                    !(refSeriesIndex >= 0 && sIdx === refSeriesIndex);
                  const delta = showDelta
                    ? computeMetricDelta(refValue, val, spec.unit, spec.better)
                    : null;

                  const barIndex = catIdx * activeTab.series.length + sIdx;

                  return (
                    <div key={sIdx} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[var(--color-text-secondary)]">
                            {series.name}
                          </span>
                          {series.ref ? (
                            <span className="rounded border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-1.5 py-0 text-sm font-semibold text-[var(--color-text-muted)]">
                              REF
                            </span>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 tabular-nums">
                          <span className="font-semibold text-[var(--color-text-primary)]">
                            {formatValueWithUnit(val, spec.unit)}
                          </span>
                          {ciPair ? (
                            <span className="text-sm text-[var(--color-text-muted)]">
                              [{formatValueWithUnit(ciPair[0], spec.unit)} –{' '}
                              {formatValueWithUnit(ciPair[1], spec.unit)}]
                            </span>
                          ) : null}
                          {delta ? <DeltaBadge delta={delta} /> : null}
                        </div>
                      </div>

                      <div className="relative h-7 w-full overflow-hidden rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)]">
                        {/* Dashed baseline reference marker */}
                        {baselinePct !== null ? (
                          <div
                            aria-hidden="true"
                            style={{ left: `${baselinePct}%` }}
                            className="pointer-events-none absolute inset-y-0 z-10 w-0 border-l-2 border-dashed border-amber-600/85 dark:border-amber-400/85"
                          />
                        ) : null}

                        {/* Animated bar */}
                        <div
                          role="meter"
                          aria-label={`${category} — ${series.name}`}
                          aria-valuemin={0}
                          aria-valuemax={axisMax}
                          aria-valuenow={val}
                          aria-valuetext={formatValueWithUnit(val, spec.unit)}
                          style={{
                            width: `${widthPct}%`,
                            transformOrigin: 'left center',
                            transform: revealStage === 'armed' ? 'scaleX(0)' : 'scaleX(1)',
                            transition: `transform 680ms cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(barIndex, 10) * 45}ms, width 420ms cubic-bezier(0.22, 1, 0.36, 1)`,
                          }}
                          className={`h-full rounded-r-md ${tone.bar}`}
                        />

                        {/* Optional CI whisker ticks */}
                        {ciPair ? (
                          <div
                            aria-hidden="true"
                            style={{
                              left: `${Math.min(100, (ciPair[0] / axisMax) * 100)}%`,
                              width: `${Math.max(0.5, ((ciPair[1] - ciPair[0]) / axisMax) * 100)}%`,
                            }}
                            className="pointer-events-none absolute top-1/2 z-20 flex h-3.5 -translate-y-1/2 items-center"
                          >
                            <span className="h-3.5 w-[2px] shrink-0 bg-slate-950 dark:bg-white" />
                            <span className="h-[2px] flex-1 bg-slate-950 dark:bg-white" />
                            <span className="h-3.5 w-[2px] shrink-0 bg-slate-950 dark:bg-white" />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Primitive 3: DAG Pipeline                                                 */
/* -------------------------------------------------------------------------- */

interface MeasuredEdgeGeometry {
  key: string;
  edge: PipelineEdge;
  d: string;
  midX: number;
  midY: number;
}

const EDGE_PATH_META: Record<
  PipelineEdgePath,
  { stroke: string; badge: string; dashed: boolean; badgeClass: string }
> = {
  fast: {
    stroke: '#10b981',
    badge: 'FAST',
    dashed: false,
    badgeClass:
      'border-emerald-600/45 bg-emerald-50 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-950/70 dark:text-emerald-200',
  },
  slow: {
    stroke: '#f59e0b',
    badge: 'SLOW',
    dashed: true,
    badgeClass:
      'border-amber-600/45 bg-amber-50 text-amber-900 dark:border-amber-400/50 dark:bg-amber-950/70 dark:text-amber-200',
  },
  default: {
    stroke: '#6366f1',
    badge: 'FLOW',
    dashed: false,
    badgeClass:
      'border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-secondary)]',
  },
};

function PipelineVisual({
  spec,
  isPaused,
}: {
  spec: PipelineVisualSpec;
  isPaused: boolean;
}) {
  const dagResult = useMemo(
    () => layoutPipelineDag(spec.nodes, spec.edges),
    [spec.nodes, spec.edges],
  );
  const firstDetailed = useMemo(
    () => spec.nodes.find((n) => Boolean(n.detail))?.id ?? spec.nodes[0]?.id ?? '',
    [spec.nodes],
  );
  const [selectedNodeId, setSelectedNodeId] = useState(firstDetailed);
  const stageRef = useRef<HTMLDivElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [geometries, setGeometries] = useState<MeasuredEdgeGeometry[]>([]);
  const markerPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const measureConnectors = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width <= 0 || stageRect.height <= 0) return;

    const columnsEl = columnsRef.current;
    const isHorizontal = columnsEl
      ? window.getComputedStyle(columnsEl).flexDirection === 'row'
      : stageRect.width >= 560;
    const nextGeometries: MeasuredEdgeGeometry[] = [];

    for (let i = 0; i < spec.edges.length; i += 1) {
      const edge = spec.edges[i];
      const fromEl = nodeRefs.current[edge.from];
      const toEl = nodeRefs.current[edge.to];
      if (!fromEl || !toEl) continue;

      const fr = fromEl.getBoundingClientRect();
      const tr = toEl.getBoundingClientRect();

      let x1: number;
      let y1: number;
      let x2: number;
      let y2: number;
      let d: string;
      let midX: number;
      let midY: number;

      if (isHorizontal) {
        x1 = fr.right - stageRect.left;
        y1 = fr.top + fr.height / 2 - stageRect.top;
        x2 = tr.left - stageRect.left - 4;
        y2 = tr.top + tr.height / 2 - stageRect.top;
        const dx = Math.max(24, Math.abs(x2 - x1) * 0.45);
        const cx1 = x1 + dx;
        const cy1 = y1;
        const cx2 = x2 - dx;
        const cy2 = y2;
        d = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
        midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
        midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;
      } else {
        x1 = fr.left + fr.width / 2 - stageRect.left;
        y1 = fr.bottom - stageRect.top;
        x2 = tr.left + tr.width / 2 - stageRect.left;
        y2 = tr.top - stageRect.top - 4;
        const dy = Math.max(20, Math.abs(y2 - y1) * 0.45);
        const cx1 = x1;
        const cy1 = y1 + dy;
        const cx2 = x2;
        const cy2 = y2 - dy;
        d = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
        midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
        midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;
      }

      nextGeometries.push({
        key: `${edge.from}->${edge.to}-${i}`,
        edge,
        d,
        midX,
        midY,
      });
    }

    setSvgSize({ width: stageRect.width, height: stageRect.height });
    setGeometries(nextGeometries);
  }, [spec.edges]);

  useEffect(() => {
    measureConnectors();
    const stage = stageRef.current;
    if (!stage) return;

    window.addEventListener('resize', measureConnectors);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureConnectors);
      ro.observe(stage);
    }
    return () => {
      window.removeEventListener('resize', measureConnectors);
      ro?.disconnect();
    };
  }, [measureConnectors]);

  if (!dagResult.ok) return null;

  const { columns } = dagResult.layout;
  const selectedNode = spec.nodes.find((n) => n.id === selectedNodeId) ?? spec.nodes[0];
  const nodeLabelById = new Map(spec.nodes.map((n) => [n.id, n.label]));
  const incomingEdges = spec.edges.filter((e) => e.to === selectedNode.id);
  const outgoingEdges = spec.edges.filter((e) => e.from === selectedNode.id);

  return (
    <div className="space-y-5">
      {/* Legend for edge path kinds if any non-default paths exist */}
      {spec.edges.some((e) => e.path === 'fast' || e.path === 'slow') ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {spec.edges.some((e) => e.path === 'fast') ? (
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${EDGE_PATH_META.fast.badgeClass}`}>
              <span className="h-0.5 w-3.5 bg-current" aria-hidden="true" />
              <span>FAST path</span>
            </span>
          ) : null}
          {spec.edges.some((e) => e.path === 'slow') ? (
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${EDGE_PATH_META.slow.badgeClass}`}>
              <span className="h-0.5 w-3.5 border-t-2 border-dashed border-current" aria-hidden="true" />
              <span>SLOW path</span>
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Graph stage */}
      <div
        ref={stageRef}
        className="relative rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4 sm:p-6"
      >
        {/* SVG connector overlay */}
        {svgSize.width > 0 && svgSize.height > 0 ? (
          <svg
            aria-hidden="true"
            width={svgSize.width}
            height={svgSize.height}
            viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
            className="pointer-events-none absolute inset-0 z-0 overflow-visible"
          >
            <defs>
              {(['fast', 'slow', 'default'] as const).map((pathKind) => (
                <marker
                  key={pathKind}
                  id={`${markerPrefix}-arrow-${pathKind}`}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={EDGE_PATH_META[pathKind].stroke} />
                </marker>
              ))}
            </defs>

            {geometries.map((geom, idx) => {
              const pathKind: PipelineEdgePath = geom.edge.path ?? 'default';
              const meta = EDGE_PATH_META[pathKind];
              const isHighlighted =
                geom.edge.from === selectedNode.id || geom.edge.to === selectedNode.id;

              return (
                <g key={geom.key}>
                  <path
                    d={geom.d}
                    fill="none"
                    stroke={meta.stroke}
                    strokeWidth={isHighlighted ? 2.75 : 2}
                    strokeDasharray={meta.dashed ? '6 5' : undefined}
                    strokeOpacity={isHighlighted ? 0.95 : 0.65}
                    markerEnd={`url(#${markerPrefix}-arrow-${pathKind})`}
                  />

                  {!isPaused ? (
                    <circle r="4" fill={meta.stroke}>
                      <animateMotion
                        dur={pathKind === 'fast' ? '1.8s' : pathKind === 'slow' ? '3.4s' : '2.5s'}
                        repeatCount="indefinite"
                        begin={`${(idx % 4) * 0.35}s`}
                        path={geom.d}
                      />
                    </circle>
                  ) : (
                    <circle cx={geom.midX} cy={geom.midY} r="3.5" fill={meta.stroke} opacity="0.85" />
                  )}
                </g>
              );
            })}
          </svg>
        ) : null}

        {/* Edge midpoint annotation pills (desktop overlay where space permits) */}
        <div className="pointer-events-none absolute inset-0 z-20 hidden sm:block">
          {geometries.map((geom) => {
            if (!geom.edge.label && !geom.edge.latency) return null;
            const pathKind: PipelineEdgePath = geom.edge.path ?? 'default';
            const meta = EDGE_PATH_META[pathKind];
            return (
              <div
                key={`lbl-${geom.key}`}
                style={{ left: `${geom.midX}px`, top: `${geom.midY}px` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border px-2 py-0.5 text-sm font-medium shadow-sm tabular-nums ${meta.badgeClass}`}
              >
                {geom.edge.label ? <span>{geom.edge.label}</span> : null}
                {geom.edge.label && geom.edge.latency ? <span aria-hidden="true"> · </span> : null}
                {geom.edge.latency ? <span>{geom.edge.latency}</span> : null}
              </div>
            );
          })}
        </div>

        {/* Columns: left-to-right on >= 640px, top-to-bottom on < 640px */}
        <div
          ref={columnsRef}
          className="relative z-10 flex flex-col gap-10 sm:flex-row sm:items-center sm:justify-between sm:gap-12"
        >
          {columns.map((colNodes, colIdx) => (
            <div
              key={colIdx}
              className="flex flex-1 flex-col items-stretch justify-center gap-4"
            >
              {colNodes.map((node, rowIdx) => {
                const tone = getToneStyle(node.tone, colIdx + rowIdx);
                const isSelected = node.id === selectedNode.id;
                return (
                  <button
                    key={node.id}
                    ref={(el) => {
                      nodeRefs.current[node.id] = el;
                    }}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    aria-pressed={isSelected}
                    className={`flex min-h-[56px] w-full flex-col items-start justify-center gap-1 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                      isSelected
                        ? `${tone.border} ${tone.bg} shadow-md ring-1 ring-[var(--color-border-interactive)]`
                        : 'border-[var(--color-border-primary)] bg-[var(--color-background-card)] hover:border-[var(--color-border-interactive)]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--color-text-primary)]">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${tone.dot}`} aria-hidden="true" />
                        <span>{node.label}</span>
                      </span>
                    </div>
                    {node.detail ? (
                      <span className="text-sm text-[var(--color-text-muted)]">
                        {isSelected ? 'Details shown below' : 'Select for details'}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Selected node details + full edge summary (accessible on mobile & screen readers) */}
      <div
        aria-live="polite"
        className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
            {selectedNode.label}
          </h4>
          <span className="font-mono text-sm text-[var(--color-text-muted)]">
            node: {selectedNode.id}
          </span>
        </div>

        {selectedNode.detail ? (
          <p className="mt-2.5 mb-0 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            <InlineRichText text={selectedNode.detail} />
          </p>
        ) : null}

        {incomingEdges.length > 0 || outgoingEdges.length > 0 ? (
          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            {incomingEdges.length > 0 ? (
              <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-3">
                <div className="mb-1.5 text-sm font-semibold text-[var(--color-text-primary)]">
                  Incoming ({incomingEdges.length})
                </div>
                <ul className="m-0 list-none space-y-1.5 p-0 text-sm text-[var(--color-text-secondary)]">
                  {incomingEdges.map((edge, idx) => {
                    const meta = EDGE_PATH_META[edge.path ?? 'default'];
                    return (
                      <li key={idx} className="flex flex-wrap items-center gap-1.5 tabular-nums">
                        <span className={`rounded border px-1.5 py-0 text-sm font-semibold ${meta.badgeClass}`}>
                          {meta.badge}
                        </span>
                        <span>{nodeLabelById.get(edge.from) ?? edge.from}</span>
                        {edge.label ? <span className="text-[var(--color-text-muted)]">({edge.label})</span> : null}
                        {edge.latency ? <strong className="text-[var(--color-text-primary)]">{edge.latency}</strong> : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {outgoingEdges.length > 0 ? (
              <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-3">
                <div className="mb-1.5 text-sm font-semibold text-[var(--color-text-primary)]">
                  Outgoing ({outgoingEdges.length})
                </div>
                <ul className="m-0 list-none space-y-1.5 p-0 text-sm text-[var(--color-text-secondary)]">
                  {outgoingEdges.map((edge, idx) => {
                    const meta = EDGE_PATH_META[edge.path ?? 'default'];
                    return (
                      <li key={idx} className="flex flex-wrap items-center gap-1.5 tabular-nums">
                        <span className={`rounded border px-1.5 py-0 text-sm font-semibold ${meta.badgeClass}`}>
                          {meta.badge}
                        </span>
                        <span>→ {nodeLabelById.get(edge.to) ?? edge.to}</span>
                        {edge.label ? <span className="text-[var(--color-text-muted)]">({edge.label})</span> : null}
                        {edge.latency ? <strong className="text-[var(--color-text-primary)]">{edge.latency}</strong> : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Primitive 4: Before / After Dialogue Comparison                           */
/* -------------------------------------------------------------------------- */

const ROLE_META: Record<DialogueRole, { label: string; Icon: typeof User; pillClass: string }> = {
  user: {
    label: 'USER',
    Icon: User,
    pillClass:
      'border-cyan-600/40 bg-cyan-50 text-cyan-900 dark:border-cyan-400/45 dark:bg-cyan-950/55 dark:text-cyan-200',
  },
  assistant: {
    label: 'ASSISTANT',
    Icon: Cpu,
    pillClass:
      'border-violet-600/40 bg-violet-50 text-violet-900 dark:border-violet-400/45 dark:bg-violet-950/55 dark:text-violet-200',
  },
  system: {
    label: 'SYSTEM',
    Icon: Terminal,
    pillClass:
      'border-slate-500/40 bg-slate-100 text-slate-800 dark:border-slate-400/40 dark:bg-slate-800/80 dark:text-slate-200',
  },
};

const VERDICT_META: Record<
  DialogueVerdictTone,
  { code: string; Icon: typeof CheckCircle2; pillClass: string; borderClass: string }
> = {
  pass: {
    code: 'PASS',
    Icon: CheckCircle2,
    pillClass:
      'border-emerald-600/45 bg-emerald-50 text-emerald-900 dark:border-emerald-400/45 dark:bg-emerald-950/60 dark:text-emerald-200',
    borderClass: 'border-emerald-600/35 dark:border-emerald-400/35',
  },
  fail: {
    code: 'FAIL',
    Icon: XCircle,
    pillClass:
      'border-rose-600/45 bg-rose-50 text-rose-900 dark:border-rose-400/45 dark:bg-rose-950/60 dark:text-rose-200',
    borderClass: 'border-rose-600/35 dark:border-rose-400/35',
  },
  warn: {
    code: 'WARN',
    Icon: AlertTriangle,
    pillClass:
      'border-amber-600/45 bg-amber-50 text-amber-900 dark:border-amber-400/45 dark:bg-amber-950/60 dark:text-amber-200',
    borderClass: 'border-amber-600/35 dark:border-amber-400/35',
  },
};

function DialoguePaneCard({ pane }: { pane: DialoguePane }) {
  const verdictMeta = pane.verdict ? VERDICT_META[pane.verdict.tone] : null;
  const VerdictIcon = verdictMeta?.Icon;

  return (
    <div
      className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-[var(--color-background-secondary)] ${
        verdictMeta ? verdictMeta.borderClass : 'border-[var(--color-border-subtle)]'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-3">
          <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
            {pane.label}
          </span>
          {pane.verdict && verdictMeta && VerdictIcon ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-semibold ${verdictMeta.pillClass}`}
            >
              <VerdictIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{verdictMeta.code}:</span>
              <span>{pane.verdict.label}</span>
            </span>
          ) : null}
        </div>

        <ol className="m-0 list-none space-y-3 p-4">
          {pane.turns.map((turn, idx) => {
            const roleMeta = ROLE_META[turn.role];
            const RoleIcon = roleMeta.Icon;
            return (
              <li
                key={idx}
                className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-3.5"
              >
                <div className="mb-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-sm font-semibold ${roleMeta.pillClass}`}
                  >
                    <RoleIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{roleMeta.label}</span>
                  </span>
                </div>
                <p className="m-0 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  <InlineRichText text={turn.text} />
                </p>
              </li>
            );
          })}
        </ol>
      </div>

      {pane.verdict && (pane.verdict.score || pane.verdict.judge) ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-card)] px-4 py-2.5 text-sm text-[var(--color-text-secondary)] tabular-nums">
          {pane.verdict.score ? (
            <span>
              Score:{' '}
              <strong className="font-semibold text-[var(--color-text-primary)]">
                {pane.verdict.score}
              </strong>
            </span>
          ) : (
            <span />
          )}
          {pane.verdict.judge ? <span>Judge: {pane.verdict.judge}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

function DialogueVisual({ spec }: { spec: DialogueVisualSpec }) {
  const [mobilePaneIdx, setMobilePaneIdx] = useState<0 | 1>(0);
  const paneTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleToggleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: 0 | 1) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next: 0 | 1 = idx === 0 ? 1 : 0;
      setMobilePaneIdx(next);
      paneTabRefs.current[next]?.focus();
    }
  };

  return (
    <div className="space-y-4">
      {/* Mobile (< 768px) tab toggle */}
      <div
        role="tablist"
        aria-label={`${spec.title} comparison panes`}
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-1 md:hidden"
      >
        {spec.panes.map((pane, idx) => {
          const paneIndex = idx as 0 | 1;
          const isSelected = mobilePaneIdx === paneIndex;
          const verdictMeta = pane.verdict ? VERDICT_META[pane.verdict.tone] : null;
          return (
            <button
              key={idx}
              ref={(el) => {
                paneTabRefs.current[paneIndex] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setMobilePaneIdx(paneIndex)}
              onKeyDown={(e) => handleToggleKeyDown(e, paneIndex)}
              className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${
                isSelected
                  ? 'bg-[var(--color-background-card)] text-[var(--color-text-primary)] shadow-sm ring-1 ring-[var(--color-border-primary)]'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
              <span>{pane.label}</span>
              {verdictMeta ? (
                <span className={`rounded px-1.5 py-0 text-sm font-semibold ${verdictMeta.pillClass}`}>
                  {verdictMeta.code}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Mobile active pane */}
      <div className="md:hidden">
        <DialoguePaneCard pane={spec.panes[mobilePaneIdx]} />
      </div>

      {/* Desktop (>= 768px) side-by-side comparison */}
      <div className="hidden md:grid md:grid-cols-2 md:gap-5">
        <DialoguePaneCard pane={spec.panes[0]} />
        <DialoguePaneCard pane={spec.panes[1]} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Shared Chrome & Fallback                                                  */
/* -------------------------------------------------------------------------- */

function hasLoopingMotion(spec: BlogVisualSpec): boolean {
  if (spec.type === 'journey') return spec.steps.length > 1;
  if (spec.type === 'pipeline') return spec.edges.length > 0;
  return false;
}

export function DynamicBlogVisual({ raw }: { raw: string }) {
  const parsed = useMemo(() => parseBlogVisual(raw), [raw]);
  const figureRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [manualPaused, setManualPaused] = useState<boolean | null>(null);
  const revealStage = useScrollReveal(figureRef, prefersReducedMotion);

  const isPaused = manualPaused !== null ? manualPaused : prefersReducedMotion;

  if (!parsed.ok) {
    return (
      <figure
        className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-5 shadow-sm"
        aria-label={parsed.fallbackTitle || 'Visual fallback'}
      >
        {parsed.fallbackTitle ? (
          <div className="mb-2 text-base font-semibold text-[var(--color-text-primary)]">
            {parsed.fallbackTitle}
          </div>
        ) : null}

        {parsed.fallbackAlt ? (
          <p className="m-0 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            {parsed.fallbackAlt}
          </p>
        ) : (
          <pre className="m-0 overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] p-4 font-mono text-sm leading-relaxed text-[var(--color-text-secondary)]">
            <code>{raw}</code>
          </pre>
        )}

        {parsed.fallbackCaption ? (
          <figcaption className="mt-3 border-t border-[var(--color-border-subtle)] pt-3 text-sm text-[var(--color-text-muted)]">
            {parsed.fallbackCaption}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  const { spec } = parsed;
  const titleId = `${spec.id}-title`;
  const captionId = spec.caption || spec.source ? `${spec.id}-caption` : undefined;
  const showMotionToggle = hasLoopingMotion(spec);

  return (
    <figure
      ref={figureRef}
      id={spec.id}
      aria-labelledby={titleId}
      aria-describedby={captionId}
      className="not-prose my-9 overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-sm"
    >
      {/* Screen-reader accessible summary */}
      <p className="sr-only">{spec.alt}</p>

      {/* Figure header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-5 py-3.5">
        <h3
          id={titleId}
          className="m-0 text-base sm:text-lg font-semibold leading-snug text-[var(--color-text-primary)]"
        >
          {spec.title}
        </h3>

        {showMotionToggle ? (
          <button
            type="button"
            onClick={() => setManualPaused(!isPaused)}
            aria-pressed={isPaused}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-3 py-1 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-border-interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            {isPaused ? (
              <>
                <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Play motion</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Pause motion</span>
              </>
            )}
          </button>
        ) : null}
      </div>

      {/* Visual body */}
      <div className="p-4 sm:p-6">
        {spec.type === 'journey' ? (
          <JourneyVisual
            spec={spec}
            isPaused={isPaused}
            forcePlay={manualPaused === false}
            revealStage={revealStage}
          />
        ) : null}
        {spec.type === 'bars' ? (
          <BarsVisual spec={spec} revealStage={revealStage} />
        ) : null}
        {spec.type === 'pipeline' ? (
          <PipelineVisual spec={spec} isPaused={isPaused} />
        ) : null}
        {spec.type === 'dialogue' ? <DialogueVisual spec={spec} /> : null}
      </div>

      {/* Caption & source footer */}
      {spec.caption || spec.source ? (
        <figcaption
          id={captionId}
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-5 py-3 text-sm leading-relaxed text-[var(--color-text-secondary)]"
        >
          {spec.caption ? (
            <span>
              <InlineRichText text={spec.caption} />
            </span>
          ) : (
            <span />
          )}
          {spec.source ? (
            <span className="text-sm font-medium text-[var(--color-text-muted)]">
              Source: {spec.source}
            </span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
