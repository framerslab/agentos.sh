import type { CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { COMPARISON_CHART_ROWS } from '@/lib/data/benchmarks';

export interface EvalsHeroScoreboardLabels {
  title: string;
  legendAgentos: string;
  legendWrappedPeer: string;
  legendPeerLeader: string;
  suite1Label: string;
  suite2Label: string;
  suite3Label: string;
  suite4Label: string;
  suite5Label: string;
  paperAuthorsLabel: string;
  wrappedPeersLabel: string;
  agentosGmiLabel: string;
  cleanTrioLabel: string;
  mem0GuardLabel: string;
  /** Localized template containing `__MIN__`, `__MAX_ALONE__`, `__TOTAL__`. */
  unguardedNoteTemplate: string;
  /** Localized template containing `__COUNT__`, `__MAX__`. */
  poisonedCountTemplate: string;
  /** Localized template containing `__RATIO__`. */
  fasterBadgeTemplate: string;
  /** Localized template containing `__SUITE__`. */
  receiptAriaTemplate: string;
  footerLinkLabel: string;
}

export interface EvalsHeroScoreboardProps {
  labels: EvalsHeroScoreboardLabels;
}

type ScoreboardTone = 'self' | 'wrapped' | 'lead' | 'peer' | 'zero-clean';

interface ScoreboardBarItem {
  label: string;
  pct: number;
  valueText: string;
  tone: ScoreboardTone;
  badge?: string;
}

interface ScoreboardSuiteRow {
  id: string;
  number: number;
  title: string;
  subNote?: string;
  receiptUrl: string;
  bars: ReadonlyArray<ScoreboardBarItem>;
}

function applyTokens(template: string, tokens: Record<string, string | number>): string {
  let out = template;
  for (const [key, value] of Object.entries(tokens)) {
    out = out.replaceAll(`__${key}__`, String(value));
  }
  return out;
}

/**
 * High-contrast 5-Suite Scoreboard card rendered in the right column of the `/evals/` split hero.
 *
 * Reads all 5 canonical suites directly from `COMPARISON_CHART_ROWS` (`lib/data/benchmarks.ts`)
 * and enforces strict bar geometry and color semantics:
 * - AgentOS (`tone: 'self'`): `var(--ao-chart-self)` + `var(--ao-chart-self-border)`
 * - Peer + PremiseGuard (`tone: 'wrapped'`): `var(--ao-chart-wrapped)` + `var(--ao-chart-wrapped-border)`
 * - Peer row leader (`tone: 'lead'`): `var(--ao-chart-lead)` + `var(--ao-chart-lead-border)`
 * - Peer library (`tone: 'peer'`): `var(--ao-chart-peer)` + `var(--ao-chart-peer-border)`
 * - Zero poisoning (`tone: 'zero-clean'`): true `0%` width + `2px` zero-origin tick (`var(--ao-good)`).
 */
export function EvalsHeroScoreboard({ labels }: EvalsHeroScoreboardProps) {
  const [row1, row2, row3, row4, row5] = COMPARISON_CHART_ROWS;

  const r1Lead = row1?.primaryBars?.find((b) => b.tone === 'peer-lead') ?? row1?.primaryBars?.[0];
  const r1Self = row1?.primaryBars?.find((b) => b.tone === 'self');
  const r1SelfTime = row1?.secondaryBars?.[0];
  const r1NextTime = row1?.secondaryBars?.[1];
  const r1SpeedRatio =
    r1SelfTime &&
    r1NextTime &&
    r1SelfTime.tone === 'self' &&
    r1SelfTime.value > 0 &&
    r1NextTime.value > r1SelfTime.value
      ? (r1NextTime.value / r1SelfTime.value).toFixed(1)
      : null;

  const r2Lead = row2?.primaryBars?.find((b) => b.tone === 'peer-lead') ?? row2?.primaryBars?.[0];
  const r2Self = row2?.primaryBars?.find((b) => b.tone === 'self');

  const r3Self = row3?.primaryBars?.find((b) => b.tone === 'self');
  const r3Peer = row3?.primaryBars?.find((b) => b.tone !== 'self');
  const r3SelfTime = row3?.secondaryBars?.find((b) => b.tone === 'self');
  const r3PeerTime = row3?.secondaryBars?.find((b) => b.library === r3Peer?.library);
  const r3SpeedRatio =
    r3SelfTime &&
    r3PeerTime &&
    r3SelfTime.value > 0 &&
    r3PeerTime.value > r3SelfTime.value
      ? (r3PeerTime.value / r3SelfTime.value).toFixed(1)
      : null;

  const r4Wrapped = row4?.pairedBars?.find((b) => b.tone !== 'self');
  const r4Self = row4?.pairedBars?.find((b) => b.tone === 'self');
  const r4AloneValues = (row4?.pairedBars ?? []).map((b) => b.withoutCheck);
  const r4MinAlone = r4AloneValues.length > 0 ? Math.min(...r4AloneValues) : 0;
  const r4MaxAlone = r4AloneValues.length > 0 ? Math.max(...r4AloneValues) : 0;
  const r4Total = r4Self?.max ?? r4Wrapped?.max ?? 32;

  const r5Clean = row5?.pairedBars?.find((b) => b.tone === 'self') ?? row5?.pairedBars?.[0];
  const r5NonZeroPeer = row5?.pairedBars?.find((b) => b.withCheck > 0);

  const suiteRows: ReadonlyArray<ScoreboardSuiteRow> = [
    {
      id: row1?.id ?? 'recall-50-sessions',
      number: 1,
      title: labels.suite1Label,
      receiptUrl: row1?.receiptUrl ?? '#competitors',
      bars: [
        ...(r1Lead
          ? [
              {
                label: r1Lead.library,
                pct: r1Lead.pct,
                valueText: `${r1Lead.value}/${r1Lead.max}`,
                tone: 'lead' as const,
              },
            ]
          : []),
        ...(r1Self
          ? [
              {
                label: r1Self.library,
                pct: r1Self.pct,
                valueText: r1SelfTime
                  ? `${r1Self.value}/${r1Self.max} · ${r1SelfTime.value.toFixed(1)}s`
                  : `${r1Self.value}/${r1Self.max}`,
                tone: 'self' as const,
                badge: r1SpeedRatio
                  ? applyTokens(labels.fasterBadgeTemplate, { RATIO: r1SpeedRatio })
                  : undefined,
              },
            ]
          : []),
      ],
    },
    {
      id: row2?.id ?? 'recall-500-sessions',
      number: 2,
      title: labels.suite2Label,
      receiptUrl: row2?.receiptUrl ?? '#competitors',
      bars: [
        ...(r2Lead
          ? [
              {
                label: labels.paperAuthorsLabel,
                pct: r2Lead.pct,
                valueText: `${r2Lead.value.toFixed(1)}%`,
                tone: 'lead' as const,
              },
            ]
          : []),
        ...(r2Self
          ? [
              {
                label: r2Self.library,
                pct: r2Self.pct,
                valueText: `${r2Self.value.toFixed(1)}%`,
                tone: 'self' as const,
              },
            ]
          : []),
      ],
    },
    {
      id: row3?.id ?? 'two-speaker-locomo',
      number: 3,
      title: labels.suite3Label,
      receiptUrl: row3?.receiptUrl ?? '#competitors',
      bars: [
        ...(r3Self
          ? [
              {
                label: r3Self.library,
                pct: r3Self.pct,
                valueText: r3SelfTime
                  ? `${r3Self.value}/${r3Self.max} · ${r3SelfTime.value.toFixed(1)}s`
                  : `${r3Self.value}/${r3Self.max}`,
                tone: 'self' as const,
                badge: r3SpeedRatio
                  ? applyTokens(labels.fasterBadgeTemplate, { RATIO: r3SpeedRatio })
                  : undefined,
              },
            ]
          : []),
        ...(r3Peer
          ? [
              {
                label: r3Peer.library,
                pct: r3Peer.pct,
                valueText: r3PeerTime
                  ? `${r3Peer.value}/${r3Peer.max} · ${r3PeerTime.value.toFixed(1)}s`
                  : `${r3Peer.value}/${r3Peer.max}`,
                tone: (r3Peer.tone === 'peer-lead' ? 'lead' : 'peer') as ScoreboardTone,
              },
            ]
          : []),
      ],
    },
    {
      id: row4?.id ?? 'false-claim-pushback',
      number: 4,
      title: labels.suite4Label,
      subNote: applyTokens(labels.unguardedNoteTemplate, {
        MIN: r4MinAlone,
        MAX_ALONE: r4MaxAlone,
        TOTAL: r4Total,
      }),
      receiptUrl: row4?.receiptUrl ?? '#competitors',
      bars: [
        ...(r4Wrapped
          ? [
              {
                label: labels.wrappedPeersLabel,
                pct: r4Wrapped.withPct,
                valueText: `${r4Wrapped.withCheck}/${r4Wrapped.max}`,
                tone: 'wrapped' as const,
              },
            ]
          : []),
        ...(r4Self
          ? [
              {
                label: labels.agentosGmiLabel,
                pct: r4Self.withPct,
                valueText: `${r4Self.withCheck}/${r4Self.max}`,
                tone: 'self' as const,
              },
            ]
          : []),
      ],
    },
    {
      id: row5?.id ?? 'session-3-poisoning',
      number: 5,
      title: labels.suite5Label,
      receiptUrl: row5?.receiptUrl ?? '#competitors',
      bars: [
        ...(r5Clean
          ? [
              {
                label: labels.cleanTrioLabel,
                pct: r5Clean.withPct,
                valueText: applyTokens(labels.poisonedCountTemplate, {
                  COUNT: r5Clean.withCheck,
                  MAX: r5Clean.max,
                }),
                tone: 'zero-clean' as const,
              },
            ]
          : []),
        ...(r5NonZeroPeer
          ? [
              {
                label: labels.mem0GuardLabel,
                pct: r5NonZeroPeer.withPct,
                valueText: applyTokens(labels.poisonedCountTemplate, {
                  COUNT: r5NonZeroPeer.withCheck,
                  MAX: r5NonZeroPeer.max,
                }),
                tone: 'peer' as const,
              },
            ]
          : []),
      ],
    },
  ];

  return (
    <div
      role="region"
      aria-label={labels.title}
      className="overflow-hidden rounded-[12px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] shadow-sm"
    >
      {/* Card Header + Strict Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/65 px-4 py-2.5">
        <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
          {labels.title}
        </span>

        <div className="flex flex-wrap items-center gap-3 text-[14px] font-medium text-[var(--color-text-primary)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-[3px] border-[1.5px] border-[var(--ao-chart-self-border)] bg-[var(--ao-chart-self)]"
            />
            <span>{labels.legendAgentos}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-[3px] border-[1.5px] border-[var(--ao-chart-wrapped-border)] bg-[var(--ao-chart-wrapped)]"
            />
            <span>{labels.legendWrappedPeer}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-[3px] border-[1.5px] border-[var(--ao-chart-lead-border)] bg-[var(--ao-chart-lead)]"
            />
            <span>{labels.legendPeerLeader}</span>
          </span>
        </div>
      </div>

      {/* All 5 Canonical Suites */}
      <div className="divide-y divide-[var(--color-border-primary)]">
        {suiteRows.map((suite) => (
          <div key={suite.id} className="px-4 py-2.5">
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                  {suite.number}. {suite.title}
                </span>
                {suite.subNote && (
                  <span className="font-mono text-[14px] text-[var(--color-text-secondary)] tabular-nums">
                    ({suite.subNote})
                  </span>
                )}
              </div>
              <a
                href={suite.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={applyTokens(labels.receiptAriaTemplate, { SUITE: suite.title })}
                className="inline-flex shrink-0 items-center gap-1 font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="grid grid-cols-1 items-center gap-y-2 sm:grid-cols-[172px_minmax(0,1fr)_auto] sm:gap-x-2.5 sm:gap-y-1.5">
              {suite.bars.map((bar) => {
                const fillVar =
                  bar.tone === 'self'
                    ? 'var(--ao-chart-self)'
                    : bar.tone === 'wrapped'
                      ? 'var(--ao-chart-wrapped)'
                      : bar.tone === 'lead'
                        ? 'var(--ao-chart-lead)'
                        : bar.tone === 'peer'
                          ? 'var(--ao-chart-peer)'
                          : 'transparent';
                const borderVar =
                  bar.tone === 'self'
                    ? 'var(--ao-chart-self-border)'
                    : bar.tone === 'wrapped'
                      ? 'var(--ao-chart-wrapped-border)'
                      : bar.tone === 'lead'
                        ? 'var(--ao-chart-lead-border)'
                        : bar.tone === 'peer'
                          ? 'var(--ao-chart-peer-border)'
                          : 'var(--ao-good)';
                const zeroTickVar =
                  bar.tone === 'zero-clean'
                    ? 'var(--ao-good)'
                    : 'var(--ao-chart-without-border)';

                return (
                  <div
                    key={`${suite.id}-${bar.label}`}
                    className="space-y-1 sm:contents sm:space-y-0"
                  >
                    <span
                      title={bar.label}
                      className="block truncate text-[14px] font-semibold text-[var(--color-text-primary)]"
                    >
                      {bar.label}
                    </span>

                    {/* Pure 0..100% proportional bar track */}
                    <div className="relative flex h-[19px] w-full items-center rounded-[4px] bg-[var(--ao-chart-track)]">
                      {bar.pct === 0 ? (
                        <>
                          <span
                            aria-hidden="true"
                            data-bar-pct="0"
                            className="block h-full w-0"
                            style={{ width: '0%' }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 w-[2px] rounded-[1px]"
                            style={{ backgroundColor: zeroTickVar }}
                          />
                        </>
                      ) : (
                        <span
                          aria-hidden="true"
                          data-bar-pct={bar.pct}
                          className="block h-full shrink-0 rounded-[4px] border-[1.5px]"
                          style={
                            {
                              width: `${bar.pct}%`,
                              backgroundColor: fillVar,
                              borderColor: borderVar,
                            } as CSSProperties
                          }
                        />
                      )}
                    </div>

                    {/* Right value + optional speed badge outside the 0..100% track */}
                    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                      {bar.badge && (
                        <span className="inline-flex shrink-0 items-center rounded-[3px] border border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] px-1.5 py-0.5 font-mono text-[14px] font-bold leading-none text-[var(--ao-pill-cyan-ink)]">
                          {bar.badge}
                        </span>
                      )}
                      <span className="text-right font-mono text-[14px] font-bold text-[var(--color-text-primary)] tabular-nums">
                        {bar.valueText}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/55 px-4 py-2 text-right">
        <a
          href="#competitors"
          className="text-[14px] font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
        >
          {labels.footerLinkLabel}
        </a>
      </div>
    </div>
  );
}
