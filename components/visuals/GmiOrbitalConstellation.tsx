'use client';

import type { KeyboardEvent } from 'react';
import { REDACTED_STRIPE_MARKER } from '@/lib/replay/home-runtime-replay';

export interface GmiOrbitalConstellationLabels {
  ariaLabel: string;
  core: string;
  memory: string;
  forge: string;
  voice: string;
  specialists: string;
  guardrails: string;
  streamRedactorLine1: string;
  streamRedactorLine2: string;
  chat1Badge: string;
  chat2Badge: string;
  writeBlocked: string;
  quickJsTitle: string;
  quickJsSub: string;
  nodeVmBadge: string;
  specialistBadge: string;
}

export interface GmiOrbitalConstellationProps {
  activeTurnIndex: number;
  onSelectTurn: (turnIndex: number) => void;
  labels: GmiOrbitalConstellationLabels;
}

const CX = 300;
const CY = 240;
const ORBIT_R = 154;
const CORE_R = 58;
const CORE_INNER_R = 50;
const NODE_R = 44;

/** Pointy-top regular hexagon SVG points string centered at `(x, y)` with circumradius `r`. */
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

interface PeripheralNodeDef {
  id: 'memory' | 'forge' | 'voice' | 'specialists' | 'guardrails' | 'redactor';
  angleDeg: number;
  turnIndex: 0 | 1 | 2 | 3;
}

const PERIPHERAL_NODES: ReadonlyArray<PeripheralNodeDef> = [
  { id: 'memory', angleDeg: -90, turnIndex: 0 },
  { id: 'forge', angleDeg: -30, turnIndex: 1 },
  { id: 'voice', angleDeg: 30, turnIndex: 2 },
  { id: 'specialists', angleDeg: 90, turnIndex: 2 },
  { id: 'guardrails', angleDeg: 150, turnIndex: 3 },
  { id: 'redactor', angleDeg: -150, turnIndex: 2 },
];

function nodeCoords(angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((CX + ORBIT_R * Math.cos(rad)).toFixed(1)),
    y: Number((CY + ORBIT_R * Math.sin(rad)).toFixed(1)),
  };
}

const ORBITAL_SPARKS: ReadonlyArray<{ angleDeg: number; r: number; accent: 'cyan' | 'indigo' }> = [
  { angleDeg: -62, r: 208, accent: 'indigo' },
  { angleDeg: -125, r: 154, accent: 'cyan' },
  { angleDeg: 0, r: 208, accent: 'indigo' },
  { angleDeg: 62, r: 208, accent: 'cyan' },
  { angleDeg: 180, r: 154, accent: 'cyan' },
  { angleDeg: 118, r: 208, accent: 'indigo' },
];

/**
 * Pure deterministic SVG 6-node + double-rimmed GMI Core orbital hexagonal constellation
 * (`b1_home_dark` & `b2_home_light`). Zero canvas `requestAnimationFrame` loops.
 */
export function GmiOrbitalConstellation({
  activeTurnIndex,
  onSelectTurn,
  labels,
}: GmiOrbitalConstellationProps) {
  const mem = nodeCoords(-90); // (300, 86)
  const forge = nodeCoords(-30); // (433.4, 163)
  const specialists = nodeCoords(90); // (300, 394)
  const guardrails = nodeCoords(150); // (166.6, 317)
  const redactor = nodeCoords(-150); // (166.6, 163)

  const handleKey = (turnIdx: number) => (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectTurn(turnIdx);
    }
  };

  const isNodeHighlighted = (id: PeripheralNodeDef['id']): 'cyan' | 'rose' | 'indigo' | null => {
    if (activeTurnIndex === 0 && id === 'memory') return 'cyan';
    if (activeTurnIndex === 1 && id === 'forge') return 'cyan';
    if (activeTurnIndex === 2 && id === 'specialists') return 'indigo';
    if (activeTurnIndex === 2 && id === 'redactor') return 'cyan';
    if (activeTurnIndex === 3 && id === 'memory') return 'cyan';
    if (activeTurnIndex === 3 && id === 'guardrails') return 'rose';
    return null;
  };

  const renderNodeLabel = (id: PeripheralNodeDef['id'], x: number, y: number) => {
    if (id === 'redactor') {
      return (
        <>
          <text
            x={x}
            y={y - 7}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ao-hex-text)"
            fontSize="15.5"
            fontWeight="600"
            pointerEvents="none"
          >
            {labels.streamRedactorLine1}
          </text>
          <text
            x={x}
            y={y + 11}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ao-hex-text)"
            fontSize="15.5"
            fontWeight="600"
            pointerEvents="none"
          >
            {labels.streamRedactorLine2}
          </text>
        </>
      );
    }

    const textMap: Record<Exclude<PeripheralNodeDef['id'], 'redactor'>, string> = {
      memory: labels.memory,
      forge: labels.forge,
      voice: labels.voice,
      specialists: labels.specialists,
      guardrails: labels.guardrails,
    };

    return (
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--ao-hex-text)"
        fontSize="16"
        fontWeight="600"
        pointerEvents="none"
      >
        {textMap[id]}
      </text>
    );
  };

  return (
    <div className="ao-dot-field relative flex h-full min-h-[360px] lg:min-h-[440px] w-full items-center justify-center overflow-hidden p-2 sm:p-4">
      <div className="ao-core-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <svg
        viewBox="0 0 600 480"
        className="relative z-10 h-auto w-full max-w-[580px] select-none"
        role="img"
        aria-label={labels.ariaLabel}
      >
        <defs>
          <filter id="aoBeamGlowCyan" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="aoBeamGlowRose" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* 3 thin concentric orbital rings */}
        <circle
          cx={CX}
          cy={CY}
          r={98}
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
          r={208}
          fill="none"
          stroke="var(--ao-orbit-ring)"
          strokeWidth="1"
        />

        {/* Subtle orbital junction dots */}
        {ORBITAL_SPARKS.map((spark, idx) => {
          const rad = (spark.angleDeg * Math.PI) / 180;
          const sx = CX + spark.r * Math.cos(rad);
          const sy = CY + spark.r * Math.sin(rad);
          return (
            <circle
              key={`spark-${idx}`}
              cx={sx}
              cy={sy}
              r={3}
              fill={spark.accent === 'cyan' ? 'var(--ao-beam-cyan)' : 'var(--ao-beam-indigo)'}
              opacity={0.75}
            />
          );
        })}

        {/* Idle baseline spokes from GMI Core to all 6 peripheral nodes */}
        {PERIPHERAL_NODES.map((node) => {
          const pos = nodeCoords(node.angleDeg);
          return (
            <line
              key={`spoke-${node.id}`}
              x1={CX}
              y1={CY}
              x2={pos.x}
              y2={pos.y}
              stroke="var(--ao-spoke-idle)"
              strokeWidth="1.75"
            />
          );
        })}

        {/* --- Active Turn Beams (behind hex polygons for clean docking) --- */}

        {/* Turn 1: Memory -> GMI Core cyan recall beam */}
        {activeTurnIndex === 0 && (
          <g filter="url(#aoBeamGlowCyan)">
            <line
              x1={mem.x}
              y1={mem.y + NODE_R - 4}
              x2={CX}
              y2={CY - CORE_R - 6}
              stroke="var(--ao-beam-cyan)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <polygon
              points={`${CX},${CY - CORE_R + 1} ${CX - 6},${CY - CORE_R - 11} ${CX + 6},${CY - CORE_R - 11}`}
              fill="var(--ao-beam-cyan)"
            />
          </g>
        )}

        {/* Turn 2: GMI Core -> Forge cyan execution beam */}
        {activeTurnIndex === 1 && (
          <g filter="url(#aoBeamGlowCyan)">
            <line
              x1={CX + 46}
              y1={CY - 27}
              x2={forge.x - 42}
              y2={forge.y + 24}
              stroke="var(--ao-beam-cyan)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <polygon
              points={`${forge.x - 36},${forge.y + 21} ${forge.x - 49},${forge.y + 21} ${forge.x - 43},${forge.y + 32}`}
              fill="var(--ao-beam-cyan)"
            />
          </g>
        )}

        {/* Turn 3: GMI Core -> Specialists + GMI Core -> Stream Redactor */}
        {activeTurnIndex === 2 && (
          <>
            <g filter="url(#aoBeamGlowCyan)">
              <line
                x1={CX}
                y1={CY + CORE_R - 2}
                x2={specialists.x}
                y2={specialists.y - NODE_R - 6}
                stroke="var(--ao-beam-indigo)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <polygon
                points={`${specialists.x},${specialists.y - NODE_R + 1} ${specialists.x - 6},${specialists.y - NODE_R - 11} ${specialists.x + 6},${specialists.y - NODE_R - 11}`}
                fill="var(--ao-beam-indigo)"
              />
            </g>
            <g filter="url(#aoBeamGlowCyan)">
              <line
                x1={CX - 46}
                y1={CY - 27}
                x2={redactor.x + 38}
                y2={redactor.y + 22}
                stroke="var(--ao-beam-cyan)"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          </>
        )}

        {/* Turn 4 (Signature Default): Memory -> Guardrails cyan beam + Guardrails -✕-> GMI Core rose block */}
        {activeTurnIndex === 3 && (
          <>
            <g filter="url(#aoBeamGlowCyan)">
              <line
                x1={mem.x - 18}
                y1={mem.y + 34}
                x2={guardrails.x + 21}
                y2={guardrails.y - 38}
                stroke="var(--ao-beam-cyan)"
                strokeWidth="3.75"
                strokeLinecap="round"
              />
              <polygon
                points={`${guardrails.x + 17},${guardrails.y - 31} ${guardrails.x + 16},${guardrails.y - 46} ${guardrails.x + 29},${guardrails.y - 39}`}
                fill="var(--ao-beam-cyan)"
              />
            </g>
            <g filter="url(#aoBeamGlowRose)">
              <line
                x1={guardrails.x + 36}
                y1={guardrails.y - 21}
                x2={CX - 46}
                y2={CY + 27}
                stroke="var(--ao-beam-rose)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>
          </>
        )}

        {/* --- Central Double-Rimmed Hexagon: GMI Core --- */}
        <g
          role="button"
          tabIndex={0}
          aria-label={labels.core}
          onClick={() => onSelectTurn((activeTurnIndex + 1) % 4)}
          onKeyDown={handleKey((activeTurnIndex + 1) % 4)}
          className="cursor-pointer focus:outline-none"
        >
          <polygon
            points={hexPoints(CX, CY, CORE_R)}
            fill="var(--ao-hex-core-fill)"
            stroke="var(--ao-beam-cyan)"
            strokeWidth="2.4"
          />
          <polygon
            points={hexPoints(CX, CY, CORE_INNER_R)}
            fill="none"
            stroke="var(--ao-beam-cyan)"
            strokeOpacity="0.38"
            strokeWidth="1.2"
          />
          <text
            x={CX}
            y={CY}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ao-hex-text)"
            fontSize="18.5"
            fontWeight="600"
            pointerEvents="none"
          >
            {labels.core}
          </text>
        </g>

        {/* --- 6 Canonical Peripheral Hexagons --- */}
        {PERIPHERAL_NODES.map((node) => {
          const pos = nodeCoords(node.angleDeg);
          const highlight = isNodeHighlighted(node.id);
          const strokeColor =
            highlight === 'rose'
              ? 'var(--ao-beam-rose)'
              : highlight === 'cyan'
                ? 'var(--ao-beam-cyan)'
                : highlight === 'indigo'
                  ? 'var(--ao-beam-indigo)'
                  : 'var(--ao-hex-stroke)';
          const strokeWidth = highlight ? 2.4 : 1.5;

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={node.id}
              onClick={() => onSelectTurn(node.turnIndex)}
              onKeyDown={handleKey(node.turnIndex)}
              className="cursor-pointer transition-opacity hover:opacity-95 focus:outline-none"
            >
              <polygon
                points={hexPoints(pos.x, pos.y, NODE_R)}
                fill="var(--ao-hex-fill)"
                stroke={strokeColor}
                strokeWidth={strokeWidth}
              />
              {renderNodeLabel(node.id, pos.x, pos.y)}
            </g>
          );
        })}

        {/* --- Outer Non-Overlapping Callout Badges per Turn --- */}

        {/* Turn 1: Chat 1 · 120 req/min above-left of Memory */}
        {activeTurnIndex === 0 && (
          <g pointerEvents="none">
            <line
              x1={194}
              y1={46}
              x2={276}
              y2={62}
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.75"
            />
            <circle cx={276} cy={62} r={4} fill="var(--ao-pill-cyan-border)" />
            <rect
              x={44}
              y={14}
              width={204}
              height={32}
              rx={16}
              fill="var(--ao-pill-cyan-bg)"
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.5"
            />
            <text
              x={146}
              y={30}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-cyan-ink)"
              fontSize="14.5"
              fontWeight="600"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {labels.chat1Badge}
            </text>
          </g>
        )}

        {/* Turn 2: QuickJS Sandbox satellite top-right + node:vm default below Specialists */}
        {activeTurnIndex === 1 && (
          <g pointerEvents="none">
            <line
              x1={454}
              y1={126}
              x2={472}
              y2={82}
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.75"
            />
            <circle cx={454} cy={126} r={4} fill="var(--ao-pill-cyan-border)" />
            <rect
              x={354}
              y={24}
              width={232}
              height={58}
              rx={12}
              fill="var(--ao-pill-cyan-bg)"
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.5"
            />
            <text
              x={470}
              y={44}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-cyan-ink)"
              fontSize="14.5"
              fontWeight="600"
            >
              {labels.quickJsTitle}
            </text>
            <text
              x={470}
              y={64}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-cyan-ink)"
              fontSize="14"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {labels.quickJsSub}
            </text>

            {/* Placed strictly below Specialists bottom vertex (y=438) inside viewBox 480 */}
            <rect
              x={276}
              y={442}
              width={310}
              height={30}
              rx={15}
              fill="var(--ao-pill-cyan-bg)"
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.25"
            />
            <text
              x={431}
              y={457}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-cyan-ink)"
              fontSize="14"
              fontWeight="600"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {labels.nodeVmBadge}
            </text>
          </g>
        )}

        {/* Turn 3: security_auditor + [STRIPE_KEY_REDACTED] */}
        {activeTurnIndex === 2 && (
          <g pointerEvents="none">
            <line
              x1={146}
              y1={129}
              x2={126}
              y2={84}
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.75"
            />
            <circle cx={146} cy={129} r={4} fill="var(--ao-pill-cyan-border)" />
            <rect
              x={16}
              y={52}
              width={220}
              height={32}
              rx={16}
              fill="var(--ao-pill-cyan-bg)"
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.5"
            />
            <text
              x={126}
              y={68}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-cyan-ink)"
              fontSize="14"
              fontWeight="600"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {REDACTED_STRIPE_MARKER}
            </text>

            <line
              x1={338}
              y1={404}
              x2={364}
              y2={428}
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.75"
            />
            <circle cx={338} cy={404} r={4} fill="var(--ao-pill-cyan-border)" />
            <rect
              x={354}
              y={414}
              width={232}
              height={32}
              rx={16}
              fill="var(--ao-pill-cyan-bg)"
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.5"
            />
            <text
              x={470}
              y={430}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-cyan-ink)"
              fontSize="14"
              fontWeight="600"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {labels.specialistBadge}
            </text>
          </g>
        )}

        {/* Turn 4 (Signature Default): Chat 1 · 120 req/min + Chat 2 · 1,000 req/min + ✕ write blocked */}
        {activeTurnIndex === 3 && (
          <g pointerEvents="none">
            {/* Outer cyan badge -> Memory */}
            <line
              x1={216}
              y1={46}
              x2={276}
              y2={60}
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.75"
            />
            <circle cx={276} cy={60} r={4.5} fill="var(--ao-pill-cyan-border)" />
            <rect
              x={52}
              y={14}
              width={204}
              height={32}
              rx={16}
              fill="var(--ao-pill-cyan-bg)"
              stroke="var(--ao-pill-cyan-border)"
              strokeWidth="1.5"
            />
            <text
              x={154}
              y={30}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-cyan-ink)"
              fontSize="14.5"
              fontWeight="600"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {labels.chat1Badge}
            </text>

            {/* Outer rose badge -> Guardrails */}
            <line
              x1={124}
              y1={414}
              x2={147}
              y2={346}
              stroke="var(--ao-pill-rose-border)"
              strokeWidth="1.75"
            />
            <circle cx={147} cy={346} r={4.5} fill="var(--ao-pill-rose-border)" />
            <rect
              x={18}
              y={414}
              width={216}
              height={32}
              rx={16}
              fill="var(--ao-pill-rose-bg)"
              stroke="var(--ao-pill-rose-border)"
              strokeWidth="1.5"
            />
            <text
              x={126}
              y={430}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-rose-ink)"
              fontSize="14.5"
              fontWeight="600"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {labels.chat2Badge}
            </text>

            {/* Midpoint stop circle (✕) + write blocked pill on Guardrails -> GMI Core spoke */}
            <line
              x1={233}
              y1={279}
              x2={256}
              y2={310}
              stroke="var(--ao-pill-rose-border)"
              strokeWidth="1.5"
            />
            <circle
              cx={233}
              cy={279}
              r={12}
              fill="var(--ao-pill-rose-bg)"
              stroke="var(--ao-pill-rose-border)"
              strokeWidth="2.2"
            />
            <path
              d="M 228.5 274.5 L 237.5 283.5 M 237.5 274.5 L 228.5 283.5"
              stroke="var(--ao-pill-rose-ink)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <rect
              x={210}
              y={310}
              width={132}
              height={28}
              rx={14}
              fill="var(--ao-pill-rose-bg)"
              stroke="var(--ao-pill-rose-border)"
              strokeWidth="1.5"
            />
            <text
              x={276}
              y={324}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-pill-rose-ink)"
              fontSize="14"
              fontWeight="600"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {labels.writeBlocked}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
