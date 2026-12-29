'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Pause, Play } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { REDACTED_STRIPE_MARKER } from '@/lib/replay/home-runtime-replay';

export type ConstellationPathwayIndex = 0 | 1 | 2 | 3;

export interface HeroConstellationTelemetryRow {
  tone: 'cyan' | 'rose' | 'emerald' | 'indigo';
  text: string;
}

export interface HeroLivingConstellationLabels {
  cardAria: string;
  pathwayStripAria: string;
  pathwayScrollLeft: string;
  pathwayScrollRight: string;
  pathwayTabs: readonly [string, string, string, string];
  pauseLabel: string;
  playLabel: string;
  pauseAria: string;
  playAria: string;
  svgAria: string;
  nodeCore: string;
  nodeMemory: string;
  nodeForge: string;
  nodeVoice: string;
  nodeSpecialists: string;
  nodeGuardrails: string;
  nodeRedactor: string;
  pillRecall: string;
  pillForge: string;
  pillSpecialist: string;
  pillRate120: string;
  pillWriteBlocked: string;
  telemetryAria: string;
  telemetryByPathway: readonly [
    readonly [HeroConstellationTelemetryRow, HeroConstellationTelemetryRow, HeroConstellationTelemetryRow],
    readonly [HeroConstellationTelemetryRow, HeroConstellationTelemetryRow, HeroConstellationTelemetryRow],
    readonly [HeroConstellationTelemetryRow, HeroConstellationTelemetryRow, HeroConstellationTelemetryRow],
    readonly [HeroConstellationTelemetryRow, HeroConstellationTelemetryRow, HeroConstellationTelemetryRow],
  ];
}

export interface HeroLivingConstellationProps {
  activePathway: ConstellationPathwayIndex;
  onSelectPathway: (index: ConstellationPathwayIndex) => void;
  labels: HeroLivingConstellationLabels;
}

const CX = 290;
const CY = 196;
const INNER_RING_R = 76;
const ORBIT_R = 132;
const OUTER_RING_R = 170;
const CORE_OUTER_R = 44;
const CORE_INNER_R = 37;
const SOCKET_OUTER_R = 18;
const SOCKET_INNER_R = 12.5;

function hexPoints(x: number, y: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const rad = ((-90 + i * 60) * Math.PI) / 180;
    const px = x + r * Math.cos(rad);
    const py = y + r * Math.sin(rad);
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  return pts.join(' ');
}

function polar(r: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((CX + r * Math.cos(rad)).toFixed(1)),
    y: Number((CY + r * Math.sin(rad)).toFixed(1)),
  };
}

function circularArcPath(r: number, startDeg: number, endDeg: number, sweepFlag: 0 | 1 = 1): string {
  const start = polar(r, startDeg);
  const end = polar(r, endDeg);
  const span = Math.abs(endDeg - startDeg);
  const largeArc: 0 | 1 = span > 180 ? 1 : 0;
  return `M ${start.x},${start.y} A ${r},${r} 0 ${largeArc},${sweepFlag} ${end.x},${end.y}`;
}

function arrowHeadPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size = 8.5,
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bx = x2 - ux * size;
  const by = y2 - uy * size;
  const px = -uy * (size * 0.58);
  const py = ux * (size * 0.58);
  return `${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + px).toFixed(1)},${(by + py).toFixed(1)} ${(bx - px).toFixed(1)},${(by - py).toFixed(1)}`;
}

type PeripheralSocketId =
  | 'memory'
  | 'forge'
  | 'voice'
  | 'specialists'
  | 'guardrails'
  | 'redactor';

interface PeripheralSocketDef {
  id: PeripheralSocketId;
  angleDeg: number;
  pathwayIndex: ConstellationPathwayIndex;
  labelAnchor: 'middle' | 'start' | 'end';
  labelDx: number;
  labelDy: number;
}

/**
 * Strict 6-node regular hexagonal symmetry around GMI Core:
 * Memory (11:00 / -120deg), Forge (1:00 / -60deg), Voice (3:00 / 0deg),
 * Specialists (5:00 / +60deg), Guardrails (7:00 / +120deg), Redactor (9:00 / 180deg).
 */
const PERIPHERAL_SOCKETS: ReadonlyArray<PeripheralSocketDef> = [
  { id: 'memory', angleDeg: -120, pathwayIndex: 0, labelAnchor: 'middle', labelDx: 0, labelDy: -28 },
  { id: 'forge', angleDeg: -60, pathwayIndex: 1, labelAnchor: 'middle', labelDx: 0, labelDy: -28 },
  { id: 'voice', angleDeg: 0, pathwayIndex: 2, labelAnchor: 'start', labelDx: 26, labelDy: 0 },
  { id: 'specialists', angleDeg: 60, pathwayIndex: 2, labelAnchor: 'middle', labelDx: 0, labelDy: 30 },
  { id: 'guardrails', angleDeg: 120, pathwayIndex: 3, labelAnchor: 'middle', labelDx: 0, labelDy: 30 },
  { id: 'redactor', angleDeg: 180, pathwayIndex: 2, labelAnchor: 'end', labelDx: -26, labelDy: 0 },
];

const OUTER_SYNAPTIC_DOTS: ReadonlyArray<{ angleDeg: number; tone: 'cyan' | 'indigo' }> = Array.from(
  { length: 12 },
  (_, idx) => ({
    angleDeg: -90 + idx * 30,
    tone: idx % 2 === 0 ? 'indigo' : 'cyan',
  }),
);

const TELEMETRY_DOT_CLASS: Record<HeroConstellationTelemetryRow['tone'], string> = {
  cyan: 'bg-[var(--ao-beam-cyan)]',
  rose: 'bg-[var(--ao-beam-rose)]',
  emerald: 'bg-[var(--ao-good)]',
  indigo: 'bg-[var(--ao-beam-indigo)]',
};

/**
 * Living Interactive 4-Pathway Neural Constellation Card for the AgentOS homepage hero.
 *
 * Pure GPU SVG/SMIL geometry with 0 ms hydration TBT, strict 6-node regular hexagonal
 * socket symmetry, Pause/Play toggle honoring `prefers-reduced-motion: reduce`, clickable
 * peripheral hexagonal sockets, and a live 3-row verified telemetry dock.
 */
export function HeroLivingConstellation({
  activePathway,
  onSelectPathway,
  labels,
}: HeroLivingConstellationProps) {
  const uid = useId().replace(/:/g, '');
  // SSR-safe: start paused so initial HTML never animates under prefers-reduced-motion before hydration.
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [focusedSocket, setFocusedSocket] = useState<string | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      setIsAnimating(true);
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsAnimating(!mq.matches);
    const onChange = (e: MediaQueryListEvent) => {
      setIsAnimating(!e.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      let next: ConstellationPathwayIndex | null = null;
      if (event.key === 'ArrowRight') {
        next = ((activePathway + 1) % 4) as ConstellationPathwayIndex;
      } else if (event.key === 'ArrowLeft') {
        next = ((activePathway + 3) % 4) as ConstellationPathwayIndex;
      } else if (event.key === 'Home') {
        next = 0;
      } else if (event.key === 'End') {
        next = 3;
      }
      if (next !== null) {
        event.preventDefault();
        event.stopPropagation();
        onSelectPathway(next);
        tabRefs.current[next]?.focus();
      }
    },
    [activePathway, onSelectPathway],
  );

  const handleSocketKey = useCallback(
    (pathway: ConstellationPathwayIndex) => (event: KeyboardEvent<SVGGElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelectPathway(pathway);
      }
    },
    [onSelectPathway],
  );

  const socketLabelMap: Record<PeripheralSocketId, string> = {
    memory: labels.nodeMemory,
    forge: labels.nodeForge,
    voice: labels.nodeVoice,
    specialists: labels.nodeSpecialists,
    guardrails: labels.nodeGuardrails,
    redactor: labels.nodeRedactor,
  };

  const getSocketTone = (id: PeripheralSocketId): 'cyan' | 'rose' | 'indigo' | null => {
    if (activePathway === 0 && id === 'memory') return 'cyan';
    if (activePathway === 1 && id === 'forge') return 'cyan';
    if (activePathway === 2 && (id === 'voice' || id === 'redactor')) return 'cyan';
    if (activePathway === 2 && id === 'specialists') return 'indigo';
    if (activePathway === 3 && id === 'memory') return 'cyan';
    if (activePathway === 3 && id === 'guardrails') return 'rose';
    return null;
  };

  const memPos = polar(ORBIT_R, -120); // (224.0, 81.7)
  const forgePos = polar(ORBIT_R, -60); // (356.0, 81.7)
  const specPos = polar(ORBIT_R, 60); // (356.0, 310.3)
  const guardPos = polar(ORBIT_R, 120); // (224.0, 310.3)
  const redactPos = polar(ORBIT_R, 180); // (158.0, 196.0)

  const cyanGlowId = `aoHeroCyanGlow-${uid}`;
  const roseGlowId = `aoHeroRoseGlow-${uid}`;
  const indigoGlowId = `aoHeroIndigoGlow-${uid}`;

  const activeTelemetryRows = labels.telemetryByPathway[activePathway] ?? labels.telemetryByPathway[3];

  // Pathway vector endpoints (stopping cleanly outside socket & core hex borders)
  const p1Start = { x: memPos.x + 9.5, y: memPos.y + 16.5 };
  const p1End = { x: CX - 22.5, y: CY - 39.0 };
  const p1Path = `M ${p1Start.x},${p1Start.y} L ${p1End.x},${p1End.y}`;

  const p2Start = { x: CX + 22.5, y: CY - 39.0 };
  const p2End = { x: forgePos.x - 10.5, y: forgePos.y + 18.2 };
  const p2Path = `M ${p2Start.x},${p2Start.y} L ${p2End.x},${p2End.y}`;

  const p3SpecStart = { x: CX + 22.5, y: CY + 39.0 };
  const p3SpecEnd = { x: specPos.x - 10.5, y: specPos.y - 18.2 };
  const p3SpecPath = `M ${p3SpecStart.x},${p3SpecStart.y} L ${p3SpecEnd.x},${p3SpecEnd.y}`;

  const p3RedStart = { x: CX - 44.0, y: CY };
  const p3RedEnd = { x: redactPos.x + 21.0, y: redactPos.y };
  const p3RedPath = `M ${p3RedStart.x},${p3RedStart.y} L ${p3RedEnd.x},${p3RedEnd.y}`;

  // Pathway 4: Memory -> Guardrails curved-chord vector + Guardrails -✕-> GMI Core blocked vector
  const p4MemStart = { x: memPos.x - 2.0, y: memPos.y + 19.0 };
  const p4GuardEnd = { x: guardPos.x - 2.0, y: guardPos.y - 20.5 };
  const p4RecallPath = `M ${p4MemStart.x},${p4MemStart.y} Q ${(memPos.x - 18).toFixed(1)},${CY} ${p4GuardEnd.x},${p4GuardEnd.y}`;

  const p4BlockStart = { x: guardPos.x + 10.5, y: guardPos.y - 18.2 };
  const p4BlockEnd = { x: CX - 23.5, y: CY + 40.5 };
  const p4BlockPath = `M ${p4BlockStart.x},${p4BlockStart.y} L ${p4BlockEnd.x},${p4BlockEnd.y}`;

  return (
    <div
      role="region"
      aria-label={labels.cardAria}
      className="overflow-hidden rounded-[12px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] shadow-sm"
    >
      {/* 1. Top 1-row interactive pathway bar + Pause/Play motion toggle */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/60 px-2.5 py-2 sm:px-3.5">
        <HorizontalScrollStrip
          ariaLabel={labels.pathwayStripAria}
          scrollLeftLabel={labels.pathwayScrollLeft}
          scrollRightLabel={labels.pathwayScrollRight}
          hideScrollbar
          stepPx={180}
          className="min-w-0 flex-1"
        >
          <div
            role="tablist"
            aria-label={labels.pathwayStripAria}
            onKeyDown={handleTabKeyDown}
            className="inline-flex flex-nowrap items-center gap-0.5 rounded-[8px] border border-[var(--ao-edge)]/70 bg-[var(--color-background-primary)] p-0.5"
          >
            {labels.pathwayTabs.map((tabLabel, idx) => {
              const pathwayIdx = idx as ConstellationPathwayIndex;
              const isSelected = activePathway === pathwayIdx;
              return (
                <button
                  key={tabLabel}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  tabIndex={isSelected ? 0 : -1}
                  aria-selected={isSelected}
                  onClick={() => onSelectPathway(pathwayIdx)}
                  className={`inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 items-center justify-center rounded-[6px] px-2.5 sm:px-3 text-[14px] whitespace-nowrap transition-colors duration-[120ms] cursor-pointer ${
                    isSelected
                      ? 'ao-pathway-pill-active font-semibold shadow-xs'
                      : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {tabLabel}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>

        <button
          type="button"
          onClick={() => setIsAnimating((prev) => !prev)}
          aria-pressed={isAnimating}
          aria-label={isAnimating ? labels.pauseAria : labels.playAria}
          className="inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-2.5 sm:px-3 text-[14px] font-medium text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] cursor-pointer"
        >
          {isAnimating ? (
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

      {/* 2. Strict 6-Node Hexagonal Neural Constellation Canvas */}
      <div className="ao-dot-field relative flex w-full items-center justify-center overflow-hidden px-2 py-2 sm:px-3">
        <div className="ao-core-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <svg
          viewBox="0 0 580 390"
          role="group"
          aria-label={labels.svgAria}
          className="relative z-10 h-auto w-full max-w-[580px] select-none"
        >
          <defs>
            <filter id={cyanGlowId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={roseGlowId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={indigoGlowId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 3 concentric orbital guide rings */}
          <circle
            cx={CX}
            cy={CY}
            r={INNER_RING_R}
            fill="none"
            stroke="var(--ao-orbit-ring)"
            strokeWidth="1"
          />
          <circle
            cx={CX}
            cy={CY}
            r={ORBIT_R}
            fill="none"
            stroke="var(--ao-orbit-ring)"
            strokeWidth="1.15"
          />
          <circle
            cx={CX}
            cy={CY}
            r={OUTER_RING_R}
            fill="none"
            stroke="var(--ao-orbit-ring)"
            strokeWidth="1"
          />

          {/* Delicate neural mesh chords: 6 outer hexagon perimeter chords + 6 subtle skip chords */}
          {PERIPHERAL_SOCKETS.map((sock, idx) => {
            const pA = polar(ORBIT_R, sock.angleDeg);
            const next = PERIPHERAL_SOCKETS[(idx + 1) % PERIPHERAL_SOCKETS.length]!;
            const skip = PERIPHERAL_SOCKETS[(idx + 2) % PERIPHERAL_SOCKETS.length]!;
            const pB = polar(ORBIT_R, next.angleDeg);
            const pC = polar(ORBIT_R, skip.angleDeg);
            return (
              <g key={`mesh-${sock.id}`} pointerEvents="none">
                <line
                  x1={pA.x}
                  y1={pA.y}
                  x2={pB.x}
                  y2={pB.y}
                  stroke="var(--ao-orbit-ring)"
                  strokeWidth="1"
                />
                <line
                  x1={pA.x}
                  y1={pA.y}
                  x2={pC.x}
                  y2={pC.y}
                  stroke="var(--ao-orbit-ring)"
                  strokeOpacity="0.65"
                  strokeWidth="0.85"
                />
              </g>
            );
          })}

          {/* 6 radial spokes from GMI Core + 6 inner-ring synaptic junction pips */}
          {PERIPHERAL_SOCKETS.map((sock) => {
            const outerPos = polar(ORBIT_R, sock.angleDeg);
            const midPos = polar(INNER_RING_R, sock.angleDeg);
            return (
              <g key={`spoke-${sock.id}`} pointerEvents="none">
                <line
                  x1={CX}
                  y1={CY}
                  x2={outerPos.x}
                  y2={outerPos.y}
                  stroke="var(--ao-spoke-idle)"
                  strokeWidth="1.35"
                />
                <circle
                  cx={midPos.x}
                  cy={midPos.y}
                  r={2.3}
                  fill="var(--ao-beam-indigo)"
                  opacity="0.72"
                />
              </g>
            );
          })}

          {/* 12 luminous outer perimeter synaptic dots */}
          {OUTER_SYNAPTIC_DOTS.map((dot, idx) => {
            const pos = polar(OUTER_RING_R, dot.angleDeg);
            const fill = dot.tone === 'cyan' ? 'var(--ao-beam-cyan)' : 'var(--ao-beam-indigo)';
            return (
              <circle
                key={`synapse-${idx}`}
                cx={pos.x}
                cy={pos.y}
                r={idx % 3 === 0 ? 3.4 : 2.5}
                fill={fill}
                opacity={idx % 3 === 0 ? 0.85 : 0.62}
                pointerEvents="none"
              >
                {isAnimating && (
                  <animate
                    attributeName="opacity"
                    values="0.38;0.95;0.38"
                    dur={`${3.4 + (idx % 4) * 0.55}s`}
                    begin={`${idx * 0.22}s`}
                    repeatCount="indefinite"
                  />
                )}
              </circle>
            );
          })}

          {/* --- Curved Active Outer Perimeter Energy Arc (nano_r3 graft) --- */}
          {activePathway === 3 && (
            <path
              d={circularArcPath(ORBIT_R, -120, -240, 0)}
              fill="none"
              stroke="var(--ao-beam-cyan)"
              strokeWidth="2.4"
              strokeOpacity="0.62"
              strokeLinecap="round"
              filter={`url(#${cyanGlowId})`}
              pointerEvents="none"
            />
          )}
          {activePathway === 0 && (
            <path
              d={circularArcPath(ORBIT_R, -152, -88, 1)}
              fill="none"
              stroke="var(--ao-beam-cyan)"
              strokeWidth="2.4"
              strokeOpacity="0.72"
              strokeLinecap="round"
              filter={`url(#${cyanGlowId})`}
              pointerEvents="none"
            />
          )}
          {activePathway === 1 && (
            <path
              d={circularArcPath(ORBIT_R, -92, -28, 1)}
              fill="none"
              stroke="var(--ao-beam-cyan)"
              strokeWidth="2.4"
              strokeOpacity="0.72"
              strokeLinecap="round"
              filter={`url(#${cyanGlowId})`}
              pointerEvents="none"
            />
          )}
          {activePathway === 2 && (
            <>
              <path
                d={circularArcPath(ORBIT_R, 28, 92, 1)}
                fill="none"
                stroke="var(--ao-beam-indigo)"
                strokeWidth="2.4"
                strokeOpacity="0.72"
                strokeLinecap="round"
                filter={`url(#${indigoGlowId})`}
                pointerEvents="none"
              />
              <path
                d={circularArcPath(ORBIT_R, 148, 212, 1)}
                fill="none"
                stroke="var(--ao-beam-cyan)"
                strokeWidth="2.4"
                strokeOpacity="0.72"
                strokeLinecap="round"
                filter={`url(#${cyanGlowId})`}
                pointerEvents="none"
              />
            </>
          )}

          {/* --- Active Directed Pathway Vectors & Traveling Signal Packets --- */}

          {/* 01 Recall: Memory -> GMI Core */}
          {activePathway === 0 && (
            <g filter={`url(#${cyanGlowId})`} pointerEvents="none">
              <path
                d={p1Path}
                fill="none"
                stroke="var(--ao-beam-cyan)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <polygon
                points={arrowHeadPoints(p1Start.x, p1Start.y, p1End.x, p1End.y, 9)}
                fill="var(--ao-beam-cyan)"
              />
              {isAnimating ? (
                <circle r="4.5" fill="var(--ao-beam-cyan)" opacity="0">
                  <animateMotion path={p1Path} dur="1.35s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;1;1;0" dur="1.35s" repeatCount="indefinite" />
                </circle>
              ) : (
                <circle
                  cx={((p1Start.x + p1End.x) / 2).toFixed(1)}
                  cy={((p1Start.y + p1End.y) / 2).toFixed(1)}
                  r="4.2"
                  fill="var(--ao-beam-cyan)"
                />
              )}
            </g>
          )}

          {/* 02 Tool Forge: GMI Core -> Forge */}
          {activePathway === 1 && (
            <g filter={`url(#${cyanGlowId})`} pointerEvents="none">
              <path
                d={p2Path}
                fill="none"
                stroke="var(--ao-beam-cyan)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <polygon
                points={arrowHeadPoints(p2Start.x, p2Start.y, p2End.x, p2End.y, 9)}
                fill="var(--ao-beam-cyan)"
              />
              {isAnimating ? (
                <circle r="4.5" fill="var(--ao-beam-cyan)" opacity="0">
                  <animateMotion path={p2Path} dur="1.35s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;1;1;0" dur="1.35s" repeatCount="indefinite" />
                </circle>
              ) : (
                <circle
                  cx={((p2Start.x + p2End.x) / 2).toFixed(1)}
                  cy={((p2Start.y + p2End.y) / 2).toFixed(1)}
                  r="4.2"
                  fill="var(--ao-beam-cyan)"
                />
              )}
            </g>
          )}

          {/* 03 Stream Redact: GMI Core -> Specialists & Redactor */}
          {activePathway === 2 && (
            <g pointerEvents="none">
              <g filter={`url(#${indigoGlowId})`}>
                <path
                  d={p3SpecPath}
                  fill="none"
                  stroke="var(--ao-beam-indigo)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <polygon
                  points={arrowHeadPoints(p3SpecStart.x, p3SpecStart.y, p3SpecEnd.x, p3SpecEnd.y, 9)}
                  fill="var(--ao-beam-indigo)"
                />
                {isAnimating ? (
                  <circle r="4.3" fill="var(--ao-beam-indigo)" opacity="0">
                    <animateMotion path={p3SpecPath} dur="1.45s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;1;1;0" dur="1.45s" repeatCount="indefinite" />
                  </circle>
                ) : (
                  <circle
                    cx={((p3SpecStart.x + p3SpecEnd.x) / 2).toFixed(1)}
                    cy={((p3SpecStart.y + p3SpecEnd.y) / 2).toFixed(1)}
                    r="4"
                    fill="var(--ao-beam-indigo)"
                  />
                )}
              </g>

              <g filter={`url(#${cyanGlowId})`}>
                <path
                  d={p3RedPath}
                  fill="none"
                  stroke="var(--ao-beam-cyan)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <polygon
                  points={arrowHeadPoints(p3RedStart.x, p3RedStart.y, p3RedEnd.x, p3RedEnd.y, 9)}
                  fill="var(--ao-beam-cyan)"
                />
                {isAnimating ? (
                  <circle r="4.3" fill="var(--ao-beam-cyan)" opacity="0">
                    <animateMotion path={p3RedPath} dur="1.3s" begin="0.35s" repeatCount="indefinite" />
                    <animate
                      attributeName="opacity"
                      values="0;1;1;0"
                      dur="1.3s"
                      begin="0.35s"
                      repeatCount="indefinite"
                    />
                  </circle>
                ) : (
                  <circle
                    cx={((p3RedStart.x + p3RedEnd.x) / 2).toFixed(1)}
                    cy={CY}
                    r="4"
                    fill="var(--ao-beam-cyan)"
                  />
                )}
              </g>
            </g>
          )}

          {/* 04 Premise Guard (DEFAULT): Memory [120 req/min] -> Guardrails -✕ write blocked-> GMI Core */}
          {activePathway === 3 && (
            <g pointerEvents="none">
              <g filter={`url(#${cyanGlowId})`}>
                <path
                  d={p4RecallPath}
                  fill="none"
                  stroke="var(--ao-beam-cyan)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <polygon
                  points={arrowHeadPoints(215, 250, p4GuardEnd.x, p4GuardEnd.y, 9.5)}
                  fill="var(--ao-beam-cyan)"
                />
                {isAnimating ? (
                  <>
                    <circle r="4.8" fill="var(--ao-beam-cyan)" opacity="0">
                      <animateMotion path={p4RecallPath} dur="1.55s" repeatCount="indefinite" />
                      <animate
                        attributeName="opacity"
                        values="0;1;1;0"
                        dur="1.55s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    <circle r="3.4" fill="var(--ao-beam-cyan)" opacity="0">
                      <animateMotion
                        path={circularArcPath(ORBIT_R, -120, -240, 0)}
                        dur="2.2s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0;0.9;0.9;0"
                        dur="2.2s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  </>
                ) : (
                  <circle cx="215" cy={CY} r="4.6" fill="var(--ao-beam-cyan)" />
                )}
              </g>

              <g filter={`url(#${roseGlowId})`}>
                <path
                  d={p4BlockPath}
                  fill="none"
                  stroke="var(--ao-beam-rose)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <polygon
                  points={arrowHeadPoints(
                    p4BlockStart.x,
                    p4BlockStart.y,
                    p4BlockEnd.x,
                    p4BlockEnd.y,
                    9,
                  )}
                  fill="var(--ao-beam-rose)"
                />
                {isAnimating ? (
                  <circle r="4.2" fill="var(--ao-beam-rose)" opacity="0">
                    <animateMotion path={p4BlockPath} dur="1.55s" begin="0.7s" repeatCount="indefinite" />
                    <animate
                      attributeName="opacity"
                      values="0;1;0.95;0"
                      dur="1.55s"
                      begin="0.7s"
                      repeatCount="indefinite"
                    />
                  </circle>
                ) : (
                  <circle
                    cx={((p4BlockStart.x + p4BlockEnd.x) / 2).toFixed(1)}
                    cy={((p4BlockStart.y + p4BlockEnd.y) / 2).toFixed(1)}
                    r="4"
                    fill="var(--ao-beam-rose)"
                  />
                )}
              </g>
            </g>
          )}

          {/* --- Bolder Double-Rimmed Central GMI Core Hexagon --- */}
          <g
            role="button"
            tabIndex={0}
            aria-label={labels.nodeCore}
            onClick={() => onSelectPathway(((activePathway + 1) % 4) as ConstellationPathwayIndex)}
            onKeyDown={handleSocketKey(((activePathway + 1) % 4) as ConstellationPathwayIndex)}
            onFocus={() => setFocusedSocket('core')}
            onBlur={() => setFocusedSocket(null)}
            className="cursor-pointer focus:outline-none"
          >
            {focusedSocket === 'core' && (
              <circle
                cx={CX}
                cy={CY}
                r={CORE_OUTER_R + 6}
                fill="none"
                stroke="var(--ao-beam-cyan)"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
            )}
            <polygon
              points={hexPoints(CX, CY, CORE_OUTER_R)}
              fill="var(--ao-hex-core-fill)"
              stroke="var(--ao-beam-indigo)"
              strokeWidth="2.4"
            />
            <polygon
              points={hexPoints(CX, CY, CORE_INNER_R)}
              fill="none"
              stroke="var(--ao-beam-cyan)"
              strokeOpacity="0.62"
              strokeWidth="1.3"
            />
            <text
              x={CX}
              y={CY}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-hex-text)"
              fontSize="15.5"
              fontWeight="600"
              pointerEvents="none"
            >
              {labels.nodeCore}
            </text>
          </g>

          {/* --- 6 Sleek Double-Rimmed Peripheral Hexagonal Sockets + External 15px Labels --- */}
          {PERIPHERAL_SOCKETS.map((sock) => {
            const pos = polar(ORBIT_R, sock.angleDeg);
            const tone = getSocketTone(sock.id);
            const isFocused = focusedSocket === sock.id;
            const strokeColor =
              tone === 'rose'
                ? 'var(--ao-beam-rose)'
                : tone === 'cyan'
                  ? 'var(--ao-beam-cyan)'
                  : tone === 'indigo'
                    ? 'var(--ao-beam-indigo)'
                    : 'var(--ao-beam-indigo)';
            const outerOpacity = tone ? 1 : 0.72;
            const pipColor =
              tone === 'rose'
                ? 'var(--ao-beam-rose)'
                : tone === 'cyan'
                  ? 'var(--ao-beam-cyan)'
                  : '#FFFFFF';

            return (
              <g
                key={sock.id}
                role="button"
                tabIndex={0}
                aria-label={`${socketLabelMap[sock.id]} (${labels.pathwayTabs[sock.pathwayIndex]})`}
                aria-pressed={sock.pathwayIndex === activePathway}
                onClick={() => onSelectPathway(sock.pathwayIndex)}
                onKeyDown={handleSocketKey(sock.pathwayIndex)}
                onFocus={() => setFocusedSocket(sock.id)}
                onBlur={() => setFocusedSocket(null)}
                className="cursor-pointer focus:outline-none"
              >
                {/* Generous 44x44 SVG hit target */}
                <circle cx={pos.x} cy={pos.y} r={24} fill="transparent" />

                {isFocused && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={SOCKET_OUTER_R + 6}
                    fill="none"
                    stroke="var(--ao-beam-cyan)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Double-rimmed hexagonal socket */}
                <polygon
                  points={hexPoints(pos.x, pos.y, SOCKET_OUTER_R)}
                  fill="var(--ao-hex-fill)"
                  stroke={strokeColor}
                  strokeOpacity={outerOpacity}
                  strokeWidth={tone ? 2.2 : 1.5}
                />
                <polygon
                  points={hexPoints(pos.x, pos.y, SOCKET_INNER_R)}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={tone ? 0.55 : 0.28}
                  strokeWidth="1"
                />

                {/* Glowing center pip */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={tone ? 3.7 : 3.0}
                  fill={pipColor}
                  opacity={tone ? 1 : 0.88}
                >
                  {isAnimating && tone && (
                    <animate
                      attributeName="r"
                      values="3.1;4.4;3.1"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  )}
                </circle>

                {/* Crisp external 15px label (never cramped inside small hexes) */}
                <text
                  x={pos.x + sock.labelDx}
                  y={pos.y + sock.labelDy}
                  textAnchor={sock.labelAnchor}
                  dominantBaseline="central"
                  fill="var(--color-text-primary)"
                  fontSize="15"
                  fontWeight="600"
                  pointerEvents="none"
                >
                  {socketLabelMap[sock.id]}
                </text>
              </g>
            );
          })}

          {/* --- Non-Overlapping State Callout Badges per Pathway --- */}

          {/* 01 Recall badge above Memory */}
          {activePathway === 0 && (
            <g pointerEvents="none">
              <rect
                x={136}
                y={10}
                width={176}
                height={26}
                rx={13}
                fill="var(--ao-pill-cyan-bg)"
                stroke="var(--ao-pill-cyan-border)"
                strokeWidth="1.35"
              />
              <text
                x={224}
                y={23}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--ao-pill-cyan-ink)"
                fontSize="14"
                fontWeight="600"
                fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              >
                {labels.pillRecall}
              </text>
            </g>
          )}

          {/* 02 Tool Forge badge above Forge */}
          {activePathway === 1 && (
            <g pointerEvents="none">
              <rect
                x={282}
                y={10}
                width={148}
                height={26}
                rx={13}
                fill="var(--ao-pill-cyan-bg)"
                stroke="var(--ao-pill-cyan-border)"
                strokeWidth="1.35"
              />
              <text
                x={356}
                y={23}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--ao-pill-cyan-ink)"
                fontSize="14"
                fontWeight="600"
                fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              >
                {labels.pillForge}
              </text>
            </g>
          )}

          {/* 03 Stream Redact badges: [STRIPE_KEY_REDACTED] + security_auditor */}
          {activePathway === 2 && (
            <g pointerEvents="none">
              <rect
                x={12}
                y={132}
                width={200}
                height={26}
                rx={13}
                fill="var(--ao-pill-cyan-bg)"
                stroke="var(--ao-pill-cyan-border)"
                strokeWidth="1.35"
              />
              <text
                x={112}
                y={145}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--ao-pill-cyan-ink)"
                fontSize="14"
                fontWeight="600"
                fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              >
                {REDACTED_STRIPE_MARKER}
              </text>

              <rect
                x={384}
                y={284}
                width={162}
                height={26}
                rx={13}
                fill="var(--ao-pill-cyan-bg)"
                stroke="var(--ao-pill-cyan-border)"
                strokeWidth="1.35"
              />
              <text
                x={465}
                y={297}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--ao-pill-cyan-ink)"
                fontSize="14"
                fontWeight="600"
                fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              >
                {labels.pillSpecialist}
              </text>
            </g>
          )}

          {/* 04 Premise Guard badges: 120 req/min above Memory + ✕ write blocked on rose vector */}
          {activePathway === 3 && (
            <g pointerEvents="none">
              <rect
                x={166}
                y={10}
                width={116}
                height={26}
                rx={13}
                fill="var(--ao-pill-cyan-bg)"
                stroke="var(--ao-pill-cyan-border)"
                strokeWidth="1.35"
              />
              <text
                x={224}
                y={23}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--ao-pill-cyan-ink)"
                fontSize="14"
                fontWeight="600"
                fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              >
                {labels.pillRate120}
              </text>

              <rect
                x={252}
                y={246}
                width={144}
                height={27}
                rx={7}
                fill="var(--ao-pill-rose-bg)"
                stroke="var(--ao-pill-rose-border)"
                strokeWidth="1.4"
              />
              <text
                x={324}
                y={259.5}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--ao-pill-rose-ink)"
                fontSize="14"
                fontWeight="600"
                fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              >
                {`✕ ${labels.pillWriteBlocked}`}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* 3. Integrated 3-Row Verified Runtime Telemetry Footer */}
      <div
        role="status"
        aria-live="polite"
        aria-label={labels.telemetryAria}
        className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/45 px-3.5 py-2.5 sm:px-4 sm:py-3"
      >
        <ul className="m-0 list-none space-y-1.5 p-0 text-[14.5px] leading-[1.42] text-[var(--color-text-primary)] tabular-nums">
          {activeTelemetryRows.map((row, idx) => (
            <li key={`${activePathway}-tel-${idx}`} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className={`mt-[6px] h-2.5 w-2.5 shrink-0 rounded-full ${TELEMETRY_DOT_CLASS[row.tone]}`}
              />
              <span className="min-w-0 font-mono text-[14px] sm:text-[14.5px] text-[var(--color-text-primary)]">
                {row.text}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
