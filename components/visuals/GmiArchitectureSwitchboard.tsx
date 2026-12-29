'use client';

import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Copy, Layers } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { splitTokensByLine, TOKEN_CLASSES, tokenizeCode } from '@/lib/code-highlight';
import { RUNTIME_COUNTS } from '@/lib/data/benchmarks';

export type SwitchboardNodeId =
  | 'memory'
  | 'forge'
  | 'specialists'
  | 'guardrails'
  | 'redactor'
  | 'voice';

export interface GmiArchitectureSwitchboardProps {
  defaultNode?: SwitchboardNodeId;
  className?: string;
}

const CX = 340;
const CY = 250;
const ORBIT_R = 136;
const CORE_R = 56;
const CORE_INNER_R = 48;
const NODE_R = 43;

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

interface SwitchboardNodeCoord {
  id: SwitchboardNodeId;
  angleDeg: number;
}

const SWITCHBOARD_NODES: ReadonlyArray<SwitchboardNodeCoord> = [
  { id: 'memory', angleDeg: -90 },
  { id: 'forge', angleDeg: -30 },
  { id: 'specialists', angleDeg: 30 },
  { id: 'voice', angleDeg: 90 },
  { id: 'guardrails', angleDeg: 150 },
  { id: 'redactor', angleDeg: -150 },
];

function nodePos(angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((CX + ORBIT_R * Math.cos(rad)).toFixed(1)),
    y: Number((CY + ORBIT_R * Math.sin(rad)).toFixed(1)),
  };
}

const ARC_CX = 340;
const ARC_CY = 196;
const ARC_R = 168;
const MECHANISM_ARC_ANGLES = [-156, -137, -118, -100, -80, -62, -43, -24] as const;

function arcPath(startDeg: number, endDeg: number): string {
  const sRad = (startDeg * Math.PI) / 180;
  const eRad = (endDeg * Math.PI) / 180;
  const sx = (ARC_CX + ARC_R * Math.cos(sRad)).toFixed(1);
  const sy = (ARC_CY + ARC_R * Math.sin(sRad)).toFixed(1);
  const ex = (ARC_CX + ARC_R * Math.cos(eRad)).toFixed(1);
  const ey = (ARC_CY + ARC_R * Math.sin(eRad)).toFixed(1);
  return `M ${sx} ${sy} A ${ARC_R} ${ARC_R} 0 0 1 ${ex} ${ey}`;
}

const SWITCHBOARD_SNIPPETS: Record<SwitchboardNodeId, string> = {
  memory: `const agent = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: { store: 'sqlite', path: './agentos.db' },
});
const reply = await agent.session('sprint-12').send(
  'What webhook rate limit did we approve?',
);`,
  forge: `const analyst = agent({
  provider: 'openai',
  model: 'gpt-6.2-sol',
  emergent: {
    enabled: true, // off until turned on; node:vm default
    sandbox: { driver: 'quickjs', memoryMb: 128, timeoutMs: 5000 },
  },
});`,
  specialists: `const team = agency({
  strategy: 'hierarchical', // 1 of 7 strategies
  dynamicRoster: { enabled: true },
  coordinator: agent({ provider: 'openai', model: 'gpt-6.2-sol' }),
  roster: { coder, writer },
});`,
  guardrails: `const guard = createPremiseGuard({
  provider: 'openai',
  model: 'gpt-4o-mini',
});
const checked = await guard.check({
  userMessage,
  record: recalledHistory,
  generateDraft: () => draftReply(userMessage),
});`,
  redactor: `const redactor = createStreamingRedactor({ holdbackChars: 256 });
for await (const chunk of modelTextStream) {
  const safe = redactor.push(chunk);
  if (safe) process.stdout.write(safe);
}
process.stdout.write(redactor.flush());`,
  voice: `const voiceSession = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  speech: { stt: 'deepgram', tts: 'deepgram', vad: true },
  channels: ['web', 'discord', 'slack', 'telegram'],
});`,
};

const GUARDRAIL_32_CELLS: ReadonlyArray<boolean> = Array.from(
  { length: 32 },
  (_, idx) => idx < 31,
);

/**
 * Interactive 6-subsystem hexagonal GMI Mind & Runtime Switchboard (`b3_features_gmi_dark`)
 * shared above the fold on `/features/` and `/gmi/`.
 */
export function GmiArchitectureSwitchboard({
  defaultNode = 'memory',
  className = '',
}: GmiArchitectureSwitchboardProps) {
  const t = useTranslations('featuresPage');
  const [selectedId, setSelectedId] = useState<SwitchboardNodeId>(defaultNode);
  const [copied, setCopied] = useState(false);
  const tabRefs = useRef<Partial<Record<SwitchboardNodeId, HTMLButtonElement | null>>>({});

  const selectNode = useCallback((id: SwitchboardNodeId, moveFocus = false) => {
    setSelectedId(id);
    setCopied(false);
    if (moveFocus) {
      tabRefs.current[id]?.focus();
    }
  }, []);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentId: SwitchboardNodeId) => {
      const ids = SWITCHBOARD_NODES.map((n) => n.id);
      const idx = ids.indexOf(currentId);
      if (idx < 0) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        selectNode(ids[(idx + 1) % ids.length]!, true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        selectNode(ids[(idx - 1 + ids.length) % ids.length]!, true);
      }
    },
    [selectNode],
  );

  const handleHexKey = (id: SwitchboardNodeId) => (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectNode(id);
    }
  };

  const handleCopy = useCallback((code: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {});
  }, []);

  const nodeLabels: Record<SwitchboardNodeId, { short: string; sub: string; summary: string }> = {
    memory: {
      short: t('swNodeMemory'),
      sub: t('swNodeMemorySub'),
      summary: t('swSummaryMemory'),
    },
    forge: {
      short: t('swNodeForge'),
      sub: t('swNodeForgeSub'),
      summary: t('swSummaryForge'),
    },
    specialists: {
      short: t('swNodeSpecialists'),
      sub: t('swNodeSpecialistsSub', { count: RUNTIME_COUNTS.teamStrategies }),
      summary: t('swSummarySpecialists', { count: RUNTIME_COUNTS.teamStrategies }),
    },
    guardrails: {
      short: t('swNodeGuardrails'),
      sub: t('swNodeGuardrailsSub'),
      summary: t('swSummaryGuardrails'),
    },
    redactor: {
      short: t('swNodeRedactor'),
      sub: t('swNodeRedactorSub'),
      summary: t('swSummaryRedactor'),
    },
    voice: {
      short: t('swNodeVoice'),
      sub: t('swNodeVoiceSub', { channels: RUNTIME_COUNTS.channelAdapters }),
      summary: t('swSummaryVoice', { channels: RUNTIME_COUNTS.channelAdapters }),
    },
  };

  const arcMechanismShortLabels = [
    t('swMechShort1'),
    t('swMechShort2'),
    t('swMechShort3'),
    t('swMechShort4'),
    t('swMechShort5'),
    t('swMechShort6'),
    t('swMechShort7'),
    t('swMechShort8'),
  ] as const;

  const tokenizedSnippets = useMemo(() => {
    const out = {} as Record<SwitchboardNodeId, ReturnType<typeof splitTokensByLine>>;
    for (const node of SWITCHBOARD_NODES) {
      out[node.id] = splitTokensByLine(tokenizeCode(SWITCHBOARD_SNIPPETS[node.id], 'typescript'));
    }
    return out;
  }, []);

  return (
    <div
      className={`overflow-hidden rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] ${className}`}
    >
      {/* Switchboard Header + Single-Row Subsystem Selector */}
      <div className="border-b border-[var(--color-border-primary)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 shrink-0 text-[var(--color-accent-primary)]" aria-hidden="true" />
            <span className="text-[16px] font-semibold text-[var(--color-text-primary)]">
              {t('swHeading')}
            </span>
          </div>
          <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
            SOUL.md + PAD mood
          </span>
        </div>
        <p className="m-0 mt-1 text-[14px] leading-[1.45] text-[var(--color-text-secondary)]">
          {t('swLead')}
        </p>

        <div className="mt-2.5">
          <HorizontalScrollStrip
            ariaLabel={t('swTabsAria')}
            scrollLeftLabel={t('swScrollLeft')}
            scrollRightLabel={t('swScrollRight')}
            hideScrollbar
            stepPx={180}
          >
            <div role="tablist" aria-label={t('swTabsAria')} className="flex flex-nowrap items-center gap-1.5">
              {SWITCHBOARD_NODES.map((node) => {
                const isSelected = node.id === selectedId;
                return (
                  <button
                    key={node.id}
                    ref={(el) => {
                      tabRefs.current[node.id] = el;
                    }}
                    id={`sw-tab-${node.id}`}
                    type="button"
                    role="tab"
                    tabIndex={isSelected ? 0 : -1}
                    aria-selected={isSelected}
                    aria-controls={`sw-panel-${node.id}`}
                    onClick={() => selectNode(node.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, node.id)}
                    className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3 py-1 text-[14px] font-semibold whitespace-nowrap transition-colors duration-[120ms] ${
                      isSelected
                        ? 'border-[var(--color-accent-primary)] bg-[var(--color-background-tertiary)] text-[var(--color-text-primary)]'
                        : 'border-[var(--color-border-primary)] bg-[var(--color-background-primary)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {nodeLabels[node.id].short}
                  </button>
                );
              })}
            </div>
          </HorizontalScrollStrip>
        </div>
      </div>

      {/* Pure-SVG Orbital Switchboard Canvas over .ao-dot-field */}
      <div className="ao-dot-field relative flex items-center justify-center overflow-hidden px-2 py-3 sm:px-4">
        <div className="ao-core-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <svg
          viewBox="0 0 680 444"
          className="relative z-10 h-auto w-full max-w-[680px] select-none"
          role="img"
          aria-label={t('swSvgAria')}
        >
          <defs>
            <filter id="swGlowCyan" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Concentric orbital guides */}
          <circle cx={CX} cy={CY} r={92} fill="none" stroke="var(--ao-orbit-ring)" strokeWidth="1" />
          <circle cx={CX} cy={CY} r={ORBIT_R} fill="none" stroke="var(--ao-orbit-ring)" strokeWidth="1.15" />
          <circle cx={CX} cy={CY} r={184} fill="none" stroke="var(--ao-orbit-ring)" strokeWidth="1" />

          {/* Upper 8-mechanism orbital arc on desktop (>=900px) when Memory is selected */}
          {selectedId === 'memory' && (
            <g className="hidden min-[900px]:inline">
              <path
                d={arcPath(-156, -24)}
                fill="none"
                stroke="var(--ao-beam-cyan)"
                strokeWidth="2"
                strokeOpacity="0.85"
              />
              {MECHANISM_ARC_ANGLES.map((deg, idx) => {
                const rad = (deg * Math.PI) / 180;
                const dx = ARC_CX + ARC_R * Math.cos(rad);
                const dy = ARC_CY + ARC_R * Math.sin(rad);
                const isLeft = idx < 4;
                const labelX =
                  idx === 3
                    ? dx - 8
                    : idx === 4
                      ? dx + 8
                      : isLeft
                        ? dx - 12
                        : dx + 12;
                const labelY = idx === 3 || idx === 4 ? dy - 12 : dy - 1;
                return (
                  <g key={`arc-mech-${idx}`}>
                    <circle
                      cx={dx}
                      cy={dy}
                      r={4.5}
                      fill="var(--ao-beam-cyan)"
                    />
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor={isLeft ? 'end' : 'start'}
                      dominantBaseline="central"
                      fill="var(--color-text-primary)"
                      fontSize="14"
                      fontWeight="500"
                    >
                      {arcMechanismShortLabels[idx]}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Baseline + active spokes */}
          {SWITCHBOARD_NODES.map((node) => {
            const pos = nodePos(node.angleDeg);
            const active = node.id === selectedId;
            return (
              <line
                key={`sw-spoke-${node.id}`}
                x1={CX}
                y1={CY}
                x2={pos.x}
                y2={pos.y}
                stroke={active ? 'var(--ao-beam-cyan)' : 'var(--ao-spoke-idle)'}
                strokeWidth={active ? '3.2' : '1.6'}
                filter={active ? 'url(#swGlowCyan)' : undefined}
              />
            );
          })}

          {/* Central Double-Rimmed GMI Core Hexagon */}
          <g>
            <polygon
              points={hexPoints(CX, CY, CORE_R)}
              fill="var(--ao-hex-core-fill)"
              stroke="var(--ao-beam-indigo)"
              strokeWidth="2.4"
            />
            <polygon
              points={hexPoints(CX, CY, CORE_INNER_R)}
              fill="none"
              stroke="var(--ao-beam-cyan)"
              strokeOpacity="0.42"
              strokeWidth="1.2"
            />
            <text
              x={CX}
              y={CY - 8}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-hex-text)"
              fontSize="17.5"
              fontWeight="600"
            >
              GMI Core
            </text>
            <text
              x={CX}
              y={CY + 13}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--ao-hex-subtext)"
              fontSize="14"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              SOUL.md + PAD
            </text>
          </g>

          {/* 6 Clickable Peripheral Subsystem Hexagons */}
          {SWITCHBOARD_NODES.map((node) => {
            const pos = nodePos(node.angleDeg);
            const active = node.id === selectedId;
            const label = nodeLabels[node.id];
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`${label.short}: ${label.sub}`}
                onClick={() => selectNode(node.id)}
                onKeyDown={handleHexKey(node.id)}
                className="cursor-pointer focus:outline-none"
              >
                <polygon
                  points={hexPoints(pos.x, pos.y, NODE_R)}
                  fill="var(--ao-hex-fill)"
                  stroke={active ? 'var(--ao-beam-cyan)' : 'var(--ao-hex-stroke)'}
                  strokeWidth={active ? 2.5 : 1.5}
                />
                {node.id === 'redactor' ? (
                  <>
                    <text
                      x={pos.x}
                      y={pos.y - 7}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="var(--ao-hex-text)"
                      fontSize="14.5"
                      fontWeight="600"
                    >
                      Stream
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 10}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="var(--ao-hex-text)"
                      fontSize="14.5"
                      fontWeight="600"
                    >
                      Redactor
                    </text>
                  </>
                ) : (
                  <>
                    <text
                      x={pos.x}
                      y={pos.y - 6}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="var(--ao-hex-text)"
                      fontSize="15.5"
                      fontWeight="600"
                    >
                      {label.short}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 12}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="var(--ao-hex-subtext)"
                      fontSize="14"
                      fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
                    >
                      {label.sub}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Dock: All 6 tabpanels mounted in DOM (`hidden` toggles active subsystem) */}
      {SWITCHBOARD_NODES.map((node) => {
        const isSelected = node.id === selectedId;
        const info = nodeLabels[node.id];
        const lines = tokenizedSnippets[node.id];
        const rawCode = SWITCHBOARD_SNIPPETS[node.id];

        return (
          <div
            key={`sw-panel-${node.id}`}
            id={`sw-panel-${node.id}`}
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={`sw-tab-${node.id}`}
            hidden={!isSelected}
            className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-primary)]/70"
          >
            <div className="grid grid-cols-1 divide-y divide-[var(--color-border-primary)] md:grid-cols-[minmax(0,0.44fr)_minmax(0,0.56fr)] md:divide-x md:divide-y-0">
              {/* Left Dock Summary + Countable Subsystem Visual */}
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-[var(--color-accent-primary)]">
                    {info.short} ({t('swSelectedTag')})
                  </span>
                </div>
                <p className="m-0 mt-1.5 text-[14px] leading-[1.5] text-[var(--color-text-secondary)]">
                  {info.summary}
                </p>

                {/* Below 900px: 8 cognitive mechanisms as clean wrapped pills */}
                {node.id === 'memory' && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 min-[900px]:hidden">
                    {arcMechanismShortLabels.map((mech) => (
                      <span
                        key={mech}
                        className="rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-2 py-0.5 text-[14px] text-[var(--color-text-primary)]"
                      >
                        {mech}
                      </span>
                    ))}
                  </div>
                )}

                {/* Specialists: 7 team strategies */}
                {node.id === 'specialists' && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {RUNTIME_COUNTS.teamStrategyNames.map((strat) => (
                      <code
                        key={strat}
                        className="rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-2 py-0.5 font-mono text-[14px] text-[var(--color-text-primary)]"
                      >
                        {strat}
                      </code>
                    ))}
                  </div>
                )}

                {/* Guardrails: Exact 32-cell countable pushback lattice (0/32 -> 31/32 on ElizaOS) */}
                {node.id === 'guardrails' && (
                  <div className="mt-2.5">
                    <div className="mb-1.5 flex items-baseline justify-between gap-2 font-mono text-[14px] tabular-nums">
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        ElizaOS: 0/32 → <span className="text-[var(--ao-good)]">31/32</span>
                      </span>
                      <span className="text-[var(--color-text-secondary)]">32 claims</span>
                    </div>
                    <div
                      role="img"
                      aria-label="32 false-claim cells: 31 questioned with createPremiseGuard(), 1 missed"
                      className="grid gap-[3px]"
                      style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
                    >
                      {GUARDRAIL_32_CELLS.map((questioned, cellIdx) => (
                        <span
                          key={cellIdx}
                          data-guard-cell={questioned ? 'questioned' : 'missed'}
                          className={
                            questioned
                              ? 'aspect-square w-full rounded-[2px] bg-[var(--ao-good-cell)]'
                              : 'aspect-square w-full rounded-[2px] border-2 border-[var(--ao-amber-cell)] bg-transparent'
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Dock Syntax-Highlighted TypeScript Snippet + Copy */}
              <div className="syntax-light syntax-theme relative p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
                    {node.id}.ts
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(rawCode)}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-[5px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-2.5 py-1 text-[14px] font-semibold text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--ao-good)]" aria-hidden="true" />
                        <span>{t('swCopied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[var(--ao-glyph)]" aria-hidden="true" />
                        <span>{t('swCopy')}</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="m-0 overflow-x-auto font-mono text-[14px] leading-[1.5] text-[var(--syn-plain)]">
                  <code>
                    {lines.map((lineTokens, lineIdx) => (
                      <div key={lineIdx} className="flex">
                        <span
                          aria-hidden="true"
                          className="mr-3 inline-block w-4 shrink-0 select-none text-right text-[var(--syn-gutter)]"
                        >
                          {lineIdx + 1}
                        </span>
                        <span className="min-w-0">
                          {lineTokens.length === 0
                            ? '\u00A0'
                            : lineTokens.map((tok, tokIdx) => (
                                <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                                  {tok.value}
                                </span>
                              ))}
                        </span>
                      </div>
                    ))}
                  </code>
                </pre>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
