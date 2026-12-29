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
import { Pause, Play } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

export type GmiTurnLoopLayerId =
  | 'channels'
  | 'guardrails'
  | 'tools'
  | 'agency'
  | 'memory'
  | 'soul'
  | 'llmCore';

type TurnLoopMode = 'loop' | 'inbound' | 'outbound';

export interface GmiTurnLoopLayerLabels {
  railLabel: string;
  title: string;
  subtitle: string;
  effectLine: string;
  detailLine: string;
  plainHeadline?: string;
  plainBody?: string;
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
}

export interface GmiHeroTurnLoopProps {
  labels: GmiHeroTurnLoopLabels;
  defaultLayer?: GmiTurnLoopLayerId;
}

interface LayerGeometrySpec {
  id: GmiTurnLoopLayerId;
  order: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  radius: number;
  anchorAngleDeg: number;
  elbowX: number;
  railY: number;
  packetDirection: 'inbound' | 'outbound';
}

const STEP_CYCLE_MS = 4800;
const PROGRESS_TICK_MS = 60;

const CX = 186;
const CY = 178;
const RAIL_X = 374;
const RAIL_W = 214;
const RAIL_H = 36;

/**
 * Seven monotonic concentric cognitive rings wired 1-to-1 to right-rail rows
 * with mathematically non-crossing orthogonal leader lines.
 */
const LAYER_SPECS: ReadonlyArray<LayerGeometrySpec> = [
  { id: 'channels', order: 1, radius: 152, anchorAngleDeg: -54, elbowX: 342, railY: 18, packetDirection: 'outbound' },
  { id: 'guardrails', order: 2, radius: 135, anchorAngleDeg: -36, elbowX: 352, railY: 65, packetDirection: 'inbound' },
  { id: 'tools', order: 3, radius: 118, anchorAngleDeg: -18, elbowX: 362, railY: 112, packetDirection: 'outbound' },
  { id: 'agency', order: 4, radius: 101, anchorAngleDeg: 0, elbowX: 366, railY: 160, packetDirection: 'inbound' },
  { id: 'memory', order: 5, radius: 84, anchorAngleDeg: 14, elbowX: 358, railY: 207, packetDirection: 'inbound' },
  { id: 'soul', order: 6, radius: 67, anchorAngleDeg: 32, elbowX: 342, railY: 254, packetDirection: 'outbound' },
  { id: 'llmCore', order: 7, radius: 50, anchorAngleDeg: 68, elbowX: 326, railY: 301, packetDirection: 'inbound' },
];

function computeLeader(spec: LayerGeometrySpec): {
  path: string;
  anchorX: number;
  anchorY: number;
  targetY: number;
} {
  const rad = (spec.anchorAngleDeg * Math.PI) / 180;
  const anchorX = CX + spec.radius * Math.cos(rad);
  const anchorY = CY + spec.radius * Math.sin(rad);
  const targetY = spec.railY + RAIL_H / 2;
  const path = `M ${anchorX.toFixed(1)},${anchorY.toFixed(1)} L ${spec.elbowX},${anchorY.toFixed(1)} L ${spec.elbowX},${targetY.toFixed(1)} L ${RAIL_X},${targetY.toFixed(1)}`;
  return { path, anchorX, anchorY, targetY };
}

function orbitMotionPath(cx: number, cy: number, r: number, clockwise: boolean): string {
  const sweep: 0 | 1 = clockwise ? 1 : 0;
  const offset = clockwise ? -0.01 : 0.01;
  return `M ${cx + r},${cy} A ${r},${r} 0 1,${sweep} ${(cx + r).toFixed(2)},${(cy + offset).toFixed(2)}`;
}

function orbitChevronPoints(cx: number, cy: number, r: number, angleDeg: number, clockwise: boolean): string {
  const rad = (angleDeg * Math.PI) / 180;
  const px = cx + r * Math.cos(rad);
  const py = cy + r * Math.sin(rad);
  const sign = clockwise ? 1 : -1;
  const tx = -Math.sin(rad) * sign;
  const ty = Math.cos(rad) * sign;
  const nx = Math.cos(rad);
  const ny = Math.sin(rad);
  const tipX = px + tx * 4.5;
  const tipY = py + ty * 4.5;
  const b1X = px - tx * 3.5 + nx * 3.2;
  const b1Y = py - ty * 3.5 + ny * 3.2;
  const b2X = px - tx * 3.5 - nx * 3.2;
  const b2Y = py - ty * 3.5 - ny * 3.2;
  return `${tipX.toFixed(1)},${tipY.toFixed(1)} ${b1X.toFixed(1)},${b1Y.toFixed(1)} ${b2X.toFixed(1)},${b2Y.toFixed(1)}`;
}

/**
 * Compact above-the-fold 7-Layer GMI Turn Loop Inspector for `/gmi/`.
 *
 * - 7 monotonic concentric cognitive rings wired 1-to-1 via non-crossing orthogonal leader lines
 *   to quiet borderless resting right-rail rows (highlighting only the active selected layer).
 * - Auto-cycles layers every 4.8s with a 2.5px cyan progress bar when playing and pointer/focus is outside.
 * - Clean 17px bold + 15.5px plain-English bottom layer caption panel.
 */
export function GmiHeroTurnLoop({
  labels,
  defaultLayer = 'memory',
}: GmiHeroTurnLoopProps) {
  const uid = useId().replace(/:/g, '');
  const [activeId, setActiveId] = useState<GmiTurnLoopLayerId>(defaultLayer);
  const [hoveredId, setHoveredId] = useState<GmiTurnLoopLayerId | null>(null);
  const [focusedControl, setFocusedControl] = useState<string | null>(null);
  const [flowMode, setFlowMode] = useState<TurnLoopMode>('loop');
  // SSR-safe: start paused so static HTML never animates under prefers-reduced-motion before hydration.
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPointerInside, setIsPointerInside] = useState<boolean>(false);
  const [isFocusInside, setIsFocusInside] = useState<boolean>(false);
  const [isUserStepAnnouncement, setIsUserStepAnnouncement] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const railRefs = useRef<Record<string, SVGGElement | null>>({});
  const ringRefs = useRef<Record<string, SVGCircleElement | null>>({});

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
    if (flowMode === 'loop') return LAYER_SPECS;
    return LAYER_SPECS.filter((s) => s.packetDirection === flowMode);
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

  const selectUserLayer = useCallback((layerId: GmiTurnLoopLayerId) => {
    setIsUserStepAnnouncement(true);
    setActiveId(layerId);
  }, []);

  useEffect(() => {
    if (!isPlaying || isPointerInside || isFocusInside) return;
    if (elapsedMs < STEP_CYCLE_MS) return;
    setElapsedMs(0);
    setIsUserStepAnnouncement(false);
    const list = cycleSpecs.length > 0 ? cycleSpecs : LAYER_SPECS;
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

  const activeSpec = LAYER_SPECS.find((s) => s.id === activeId) ?? LAYER_SPECS[4]!;
  const activeCopy = labels.layers[activeSpec.id];
  const progressRatio = isPlaying ? Math.min(1, elapsedMs / STEP_CYCLE_MS) : 0;

  const handleSvgKeyNav = useCallback(
    (event: KeyboardEvent<SVGElement>, layerId: GmiTurnLoopLayerId, group: 'ring' | 'rail') => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectUserLayer(layerId);
        return;
      }
      const idx = LAYER_SPECS.findIndex((s) => s.id === layerId);
      if (idx === -1) return;
      let nextIdx: number | null = null;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        nextIdx = (idx + 1) % LAYER_SPECS.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        nextIdx = (idx - 1 + LAYER_SPECS.length) % LAYER_SPECS.length;
      }
      if (nextIdx !== null) {
        event.preventDefault();
        const nextSpec = LAYER_SPECS[nextIdx]!;
        selectUserLayer(nextSpec.id);
        const target =
          group === 'ring' ? ringRefs.current[nextSpec.id] : railRefs.current[nextSpec.id];
        target?.focus();
      }
    },
    [selectUserLayer],
  );

  const cyanGlowId = `gmiLoopCyan-${uid}`;
  const indigoGlowId = `gmiLoopIndigo-${uid}`;

  const captionHeadline =
    activeCopy.plainHeadline ?? `${activeCopy.title}: ${activeCopy.subtitle}`;
  const captionBody = activeCopy.plainBody ?? activeCopy.detailLine;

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
      {/* Top Bar: GMI Turn Loop · Layer 05 / 07 + Full Loop | Inbound | Outbound + Pause/Play */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--color-background-tertiary)]/60 px-3 py-2 sm:px-4">
        <div className="text-[15px] font-semibold text-[var(--color-text-primary)] tabular-nums whitespace-nowrap">
          {labels.headerPrefix} · 0{activeSpec.order} / 07
        </div>

        <div className="flex min-w-0 max-w-full items-center gap-1.5">
          <HorizontalScrollStrip
            ariaLabel={labels.modeStripAria}
            scrollLeftLabel={labels.scrollLeft}
            scrollRightLabel={labels.scrollRight}
            hideScrollbar
            stepPx={160}
            className="min-w-0"
          >
            <div
              role="group"
              aria-label={labels.modeStripAria}
              className="inline-flex flex-nowrap items-center gap-0.5 rounded-[8px] border border-[var(--ao-edge)]/70 bg-[var(--color-background-primary)] p-0.5"
            >
              {(
                [
                  { id: 'loop', label: labels.modeFull },
                  { id: 'inbound', label: labels.modeInbound },
                  { id: 'outbound', label: labels.modeOutbound },
                ] as const
              ).map((m) => {
                const selected = flowMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFlowMode(m.id)}
                    className={`inline-flex min-h-[40px] sm:min-h-[36px] shrink-0 items-center justify-center rounded-[6px] px-2 sm:px-2.5 text-[14px] whitespace-nowrap transition-colors duration-[120ms] cursor-pointer ${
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
          </HorizontalScrollStrip>

          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? labels.pauseAria : labels.playAria}
            className="inline-flex min-h-[40px] sm:min-h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-2 sm:px-2.5 text-[14px] font-medium text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] cursor-pointer"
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

      {/* 2.5px Auto-Cycling Progress Bar directly below top bar */}
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full overflow-hidden border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)]"
      >
        <div
          className="h-full w-full origin-left bg-[var(--color-accent-primary)] transition-transform duration-75 ease-linear"
          style={{ transform: `scaleX(${progressRatio.toFixed(4)})` } as CSSProperties}
        />
      </div>

      {/* Desktop & Tablet (>= 640px): 7 Concentric Orbits + 1-to-1 Non-Crossing Right-Rail Rows */}
      <div className="ao-dot-field relative hidden sm:flex w-full items-center justify-center overflow-hidden px-3 py-2">
        <div className="ao-core-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <svg
          viewBox="0 0 600 356"
          role="group"
          aria-label={labels.svgAria}
          className="relative z-10 h-auto w-full max-w-[600px] select-none"
        >
          <defs>
            <filter id={cyanGlowId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={indigoGlowId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.0" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 7 Monotonic Concentric Cognitive Orbits */}
          {LAYER_SPECS.map((spec) => {
            const isActive = spec.id === activeId;
            const isHovered = spec.id === hoveredId;
            const isRingFocused = focusedControl === `ring-${spec.id}`;
            const isInboundLayer = spec.packetDirection === 'inbound';
            const packetVisible =
              flowMode === 'loop' ||
              (flowMode === 'inbound' && isInboundLayer) ||
              (flowMode === 'outbound' && !isInboundLayer);
            const toneColor = isInboundLayer ? 'var(--ao-beam-cyan)' : 'var(--ao-beam-indigo)';
            const clockwise = !isInboundLayer;
            const chevAngle = -128 + spec.order * 34;

            return (
              <g key={`ring-${spec.id}`}>
                {(isActive || isHovered) && (
                  <circle
                    cx={CX}
                    cy={CY}
                    r={spec.radius}
                    fill={spec.id === 'llmCore' ? 'var(--ao-pill-cyan-bg)' : 'none'}
                    stroke="var(--ao-beam-cyan)"
                    strokeWidth={isActive ? 9 : 6}
                    strokeOpacity={isActive ? 0.2 : 0.12}
                    pointerEvents="none"
                  />
                )}

                <circle
                  cx={CX}
                  cy={CY}
                  r={spec.radius}
                  fill={spec.id === 'llmCore' ? 'var(--ao-hex-core-fill)' : 'none'}
                  stroke={isActive ? 'var(--ao-beam-cyan)' : 'var(--ao-orbit-ring)'}
                  strokeWidth={isActive ? 2.6 : isHovered ? 1.8 : 1.25}
                  filter={isActive ? `url(#${cyanGlowId})` : undefined}
                  pointerEvents="none"
                />

                {packetVisible && spec.id !== 'llmCore' && (
                  <polygon
                    points={orbitChevronPoints(CX, CY, spec.radius, chevAngle, clockwise)}
                    fill={toneColor}
                    opacity={isActive ? 0.98 : 0.72}
                    pointerEvents="none"
                  />
                )}

                {isPlaying && packetVisible && spec.id !== 'llmCore' && (
                  <circle
                    r={isActive ? 4.3 : 3.2}
                    fill={toneColor}
                    filter={isActive ? `url(#${cyanGlowId})` : `url(#${indigoGlowId})`}
                    opacity="0"
                    pointerEvents="none"
                  >
                    <animateMotion
                      path={orbitMotionPath(CX, CY, spec.radius, clockwise)}
                      dur={`${Math.max(4.4, 10.6 - spec.order * 0.85)}s`}
                      begin={`${spec.order * 0.35}s`}
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values={isActive ? '0;1;1;0' : '0;0.82;0.82;0'}
                      dur={`${Math.max(4.4, 10.6 - spec.order * 0.85)}s`}
                      begin={`${spec.order * 0.35}s`}
                      repeatCount="indefinite"
                    />
                  </circle>
                )}

                {!isPlaying && packetVisible && spec.id !== 'llmCore' && (
                  <circle
                    cx={(CX + spec.radius * Math.cos(((chevAngle - 24) * Math.PI) / 180)).toFixed(1)}
                    cy={(CY + spec.radius * Math.sin(((chevAngle - 24) * Math.PI) / 180)).toFixed(1)}
                    r={isActive ? 4.2 : 3.0}
                    fill={toneColor}
                    opacity={isActive ? 1 : 0.75}
                    pointerEvents="none"
                  />
                )}

                {isRingFocused && (
                  <circle
                    cx={CX}
                    cy={CY}
                    r={spec.radius + 4}
                    fill="none"
                    stroke="var(--ao-beam-cyan)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    pointerEvents="none"
                  />
                )}

                <circle
                  ref={(el) => {
                    ringRefs.current[spec.id] = el;
                  }}
                  cx={CX}
                  cy={CY}
                  r={spec.radius}
                  fill={spec.id === 'llmCore' ? 'transparent' : 'none'}
                  stroke="transparent"
                  strokeWidth={16}
                  role="button"
                  tabIndex={0}
                  aria-label={labels.layers[spec.id].railLabel}
                  aria-pressed={isActive}
                  onClick={() => selectUserLayer(spec.id)}
                  onMouseEnter={() => setHoveredId(spec.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setFocusedControl(`ring-${spec.id}`)}
                  onBlur={() => setFocusedControl(null)}
                  onKeyDown={(e) => handleSvgKeyNav(e, spec.id, 'ring')}
                  className="cursor-pointer focus:outline-none"
                />
              </g>
            );
          })}

          {/* Innermost LLM Core center label (>=14px) */}
          <g pointerEvents="none">
            <text
              x={CX}
              y={CY - 7}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-hex-text)"
              fontSize="14"
              fontWeight="600"
            >
              {labels.coreCenterTitle}
            </text>
            <text
              x={CX}
              y={CY + 10}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-hex-subtext)"
              fontSize="14"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {labels.coreCenterSub}
            </text>
          </g>

          {/* 1-to-1 Non-Crossing Orthogonal Leader Lines + Quiet Resting Right-Rail Layer Rows */}
          {LAYER_SPECS.map((spec) => {
            const isActive = spec.id === activeId;
            const isHovered = spec.id === hoveredId;
            const isRailFocused = focusedControl === `rail-${spec.id}`;
            const { path, anchorX, anchorY, targetY } = computeLeader(spec);

            return (
              <g key={`leader-rail-${spec.id}`}>
                <path
                  d={path}
                  fill="none"
                  stroke={isActive ? 'var(--ao-beam-cyan)' : 'var(--ao-orbit-ring)'}
                  strokeWidth={isActive ? 2 : isHovered ? 1.5 : 1.1}
                  pointerEvents="none"
                />
                <circle
                  cx={anchorX}
                  cy={anchorY}
                  r={isActive ? 4.2 : 2.8}
                  fill={isActive ? 'var(--ao-beam-cyan)' : 'var(--ao-beam-indigo)'}
                  opacity={isActive ? 1 : 0.72}
                  pointerEvents="none"
                />

                {isActive && isPlaying && (
                  <circle
                    r="3.4"
                    fill="var(--ao-beam-cyan)"
                    filter={`url(#${cyanGlowId})`}
                    opacity="0"
                    pointerEvents="none"
                  >
                    <animateMotion path={path} dur="1.35s" repeatCount="indefinite" />
                    <animate
                      attributeName="opacity"
                      values="0;1;1;0"
                      dur="1.35s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}

                <g
                  ref={(el) => {
                    railRefs.current[spec.id] = el;
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={labels.layers[spec.id].railLabel}
                  aria-pressed={isActive}
                  onClick={() => selectUserLayer(spec.id)}
                  onMouseEnter={() => setHoveredId(spec.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setFocusedControl(`rail-${spec.id}`)}
                  onBlur={() => setFocusedControl(null)}
                  onKeyDown={(e) => handleSvgKeyNav(e, spec.id, 'rail')}
                  className="cursor-pointer focus:outline-none"
                >
                  {isRailFocused && (
                    <rect
                      x={RAIL_X - 3}
                      y={spec.railY - 3}
                      width={RAIL_W + 6}
                      height={RAIL_H + 6}
                      rx={10}
                      fill="none"
                      stroke="var(--ao-beam-cyan)"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}

                  <rect
                    x={RAIL_X}
                    y={spec.railY}
                    width={RAIL_W}
                    height={RAIL_H}
                    rx={8}
                    fill={
                      isActive
                        ? 'var(--ao-pill-cyan-bg)'
                        : isHovered
                          ? 'var(--color-background-tertiary)'
                          : 'transparent'
                    }
                    stroke={isActive ? 'var(--ao-pill-cyan-border)' : 'none'}
                    strokeWidth={isActive ? 1.75 : 0}
                  />

                  <text
                    x={RAIL_X + 12}
                    y={targetY}
                    dominantBaseline="central"
                    fill={
                      isActive
                        ? 'var(--ao-pill-cyan-ink)'
                        : isHovered
                          ? 'var(--color-text-primary)'
                          : 'var(--color-text-secondary)'
                    }
                    fontSize="14.5"
                    fontWeight={isActive ? '600' : '500'}
                  >
                    {labels.layers[spec.id].railLabel}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Phone (< 640px): Centered Concentric Orbits SVG + 2-Column HTML Layer Selector Grid */}
      <div className="ao-dot-field relative block sm:hidden px-3 py-3">
        <div className="ao-core-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <svg
          viewBox="0 0 336 336"
          role="img"
          aria-label={labels.svgAria}
          className="relative z-10 mx-auto h-auto w-full max-w-[296px] select-none"
        >
          {LAYER_SPECS.map((spec) => {
            const isActive = spec.id === activeId;
            const mobileR = Math.round(spec.radius * 0.96);
            const isInboundLayer = spec.packetDirection === 'inbound';
            const packetVisible =
              flowMode === 'loop' ||
              (flowMode === 'inbound' && isInboundLayer) ||
              (flowMode === 'outbound' && !isInboundLayer);
            const toneColor = isInboundLayer ? 'var(--ao-beam-cyan)' : 'var(--ao-beam-indigo)';
            const clockwise = !isInboundLayer;
            const chevAngle = -128 + spec.order * 34;

            return (
              <g key={`m-ring-${spec.id}`}>
                {isActive && (
                  <circle
                    cx={168}
                    cy={168}
                    r={mobileR}
                    fill={spec.id === 'llmCore' ? 'var(--ao-pill-cyan-bg)' : 'none'}
                    stroke="var(--ao-beam-cyan)"
                    strokeWidth={8}
                    strokeOpacity={0.22}
                  >
                    {isPlaying && (
                      <animate
                        attributeName="stroke-opacity"
                        values="0.14;0.34;0.14"
                        dur="2.2s"
                        repeatCount="indefinite"
                      />
                    )}
                  </circle>
                )}
                <circle
                  cx={168}
                  cy={168}
                  r={mobileR}
                  fill={spec.id === 'llmCore' ? 'var(--ao-hex-core-fill)' : 'none'}
                  stroke={isActive ? 'var(--ao-beam-cyan)' : 'var(--ao-orbit-ring)'}
                  strokeWidth={isActive ? 2.5 : 1.3}
                  onClick={() => selectUserLayer(spec.id)}
                  className="cursor-pointer"
                />
                {packetVisible && spec.id !== 'llmCore' && (
                  <polygon
                    points={orbitChevronPoints(168, 168, mobileR, chevAngle, clockwise)}
                    fill={toneColor}
                    opacity={isActive ? 0.98 : 0.72}
                    pointerEvents="none"
                  />
                )}
                {isPlaying && packetVisible && spec.id !== 'llmCore' && (
                  <circle
                    r={isActive ? 4.2 : 3.1}
                    fill={toneColor}
                    opacity="0"
                    pointerEvents="none"
                  >
                    <animateMotion
                      path={orbitMotionPath(168, 168, mobileR, clockwise)}
                      dur={`${Math.max(4.4, 10.6 - spec.order * 0.85)}s`}
                      begin={`${spec.order * 0.35}s`}
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values={isActive ? '0;1;1;0' : '0;0.82;0.82;0'}
                      dur={`${Math.max(4.4, 10.6 - spec.order * 0.85)}s`}
                      begin={`${spec.order * 0.35}s`}
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
                {!isPlaying && packetVisible && spec.id !== 'llmCore' && (
                  <circle
                    cx={(168 + mobileR * Math.cos(((chevAngle - 24) * Math.PI) / 180)).toFixed(1)}
                    cy={(168 + mobileR * Math.sin(((chevAngle - 24) * Math.PI) / 180)).toFixed(1)}
                    r={isActive ? 4.0 : 2.9}
                    fill={toneColor}
                    opacity={isActive ? 1 : 0.75}
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}
          <text
            x={168}
            y={162}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ao-hex-text)"
            fontSize="14"
            fontWeight="600"
            pointerEvents="none"
          >
            {labels.coreCenterTitle}
          </text>
          <text
            x={168}
            y={178}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ao-hex-subtext)"
            fontSize="14"
            fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            pointerEvents="none"
          >
            {labels.coreCenterSub}
          </text>
        </svg>

        <div className="relative z-10 mt-3 grid grid-cols-2 gap-1.5" role="group" aria-label={labels.svgAria}>
          {LAYER_SPECS.map((spec) => {
            const isActive = spec.id === activeId;
            return (
              <button
                key={`m-btn-${spec.id}`}
                type="button"
                aria-pressed={isActive}
                onClick={() => selectUserLayer(spec.id)}
                className={`flex min-h-[44px] items-center rounded-[8px] px-2.5 py-1.5 text-left text-[14px] leading-[1.25] transition-colors cursor-pointer ${
                  isActive
                    ? 'border border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] font-semibold text-[var(--ao-pill-cyan-ink)]'
                    : 'border border-transparent bg-[var(--color-background-primary)]/70 font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {labels.layers[spec.id].railLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Plain-English Selected Layer Caption Panel */}
      <div
        role="status"
        aria-live={isUserStepAnnouncement ? 'polite' : 'off'}
        className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/60 px-4 py-3.5"
      >
        <p className="m-0 text-[17px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
          {captionHeadline}
        </p>
        <p className="m-0 mt-1 text-[15.5px] leading-[1.5] text-[var(--color-text-secondary)]">
          {captionBody}
        </p>
      </div>
    </div>
  );
}
