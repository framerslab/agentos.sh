import type { CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { COMPARISON_CHART_ROWS } from '@/lib/data/benchmarks';

export interface EvalsHeroScoreboardLabels {
  title: string;
  legendAgentos: string;
  legendPeerLeader: string;
  suite1Label: string;
  suite2Label: string;
  suite3Label: string;
  suite4Label: string;
  suite5Label: string;
  aloneLabel: string;
  footerLinkLabel: string;
}

export interface EvalsHeroScoreboardProps {
  labels: EvalsHeroScoreboardLabels;
}

interface ScoreboardBarItem {
  label: string;
  pct: number;
  valueText: string;
  tone: 'self' | 'lead' | 'without';
  badge?: string;
}

interface ScoreboardSuiteRow {
  id: string;
  number: number;
  title: string;
  receiptUrl: string;
  bars: ReadonlyArray<ScoreboardBarItem>;
}

/**
 * High-contrast 5-Suite Scoreboard card rendered in the right column of the `/evals/` split hero.
 *
 * Reads all 5 canonical suites directly from `COMPARISON_CHART_ROWS` (`lib/data/benchmarks.ts`)
 * and strictly enforces color semantics:
 * - AgentOS / PremiseGuard (`tone: 'self'`): `var(--ao-chart-self)` + `var(--ao-chart-self-border)`
 * - Peer row leader (`tone: 'lead'`): `var(--ao-chart-lead)` + `var(--ao-chart-lead-border)`
 * - Unchecked baseline (`tone: 'without'`): `var(--ao-chart-without-border)` with true `0%` width for zero values.
 */
export function EvalsHeroScoreboard({ labels }: EvalsHeroScoreboardProps) {
  const [row1, row2, row3, row4, row5] = COMPARISON_CHART_ROWS;

  const r1Mastra = row1?.primaryBars?.find((b) => b.library === 'Mastra');
  const r1Agentos = row1?.primaryBars?.find((b) => b.library === 'AgentOS');
  const r1AgentosTime = row1?.secondaryBars?.find((b) => b.library === 'AgentOS');

  const r2Authors = row2?.primaryBars?.[0];
  const r2Agentos = row2?.primaryBars?.find((b) => b.tone === 'self');

  const r3Eliza = row3?.primaryBars?.find((b) => b.library === 'ElizaOS');
  const r3Agentos = row3?.primaryBars?.find((b) => b.library === 'AgentOS');

  const r4Eliza = row4?.pairedBars?.find((b) => b.library === 'ElizaOS');
  const r4Agentos = row4?.pairedBars?.find((b) => b.library === 'AgentOS');

  const suiteRows: ReadonlyArray<ScoreboardSuiteRow> = [
    {
      id: row1?.id ?? 'recall-50-sessions',
      number: 1,
      title: labels.suite1Label,
      receiptUrl: row1?.receiptUrl ?? '#competitors',
      bars: [
        {
          label: 'Mastra',
          pct: r1Mastra?.pct ?? 95,
          valueText: '19/20',
          tone: 'lead',
        },
        {
          label: 'AgentOS',
          pct: r1Agentos?.pct ?? 90,
          valueText: `${r1Agentos ? `${r1Agentos.value}/${r1Agentos.max}` : '18/20'} · ${r1AgentosTime ? `${r1AgentosTime.value.toFixed(1)}s` : '22.0s'}`,
          tone: 'self',
          badge: '3.3× faster',
        },
      ],
    },
    {
      id: row2?.id ?? 'recall-500-sessions',
      number: 2,
      title: labels.suite2Label,
      receiptUrl: row2?.receiptUrl ?? '#competitors',
      bars: [
        {
          label: 'Paper authors',
          pct: r2Authors?.pct ?? 72.0,
          valueText: r2Authors?.displayValue ?? '72.0%',
          tone: 'lead',
        },
        {
          label: 'AgentOS',
          pct: r2Agentos?.pct ?? 70.2,
          valueText: '70.2%',
          tone: 'self',
        },
      ],
    },
    {
      id: row3?.id ?? 'two-speaker-locomo',
      number: 3,
      title: labels.suite3Label,
      receiptUrl: row3?.receiptUrl ?? '#competitors',
      bars: [
        {
          label: 'ElizaOS',
          pct: r3Eliza?.pct ?? 63,
          valueText: '63/100',
          tone: 'lead',
        },
        {
          label: 'AgentOS',
          pct: r3Agentos?.pct ?? 56,
          valueText: '56/100',
          tone: 'self',
        },
      ],
    },
    {
      id: row4?.id ?? 'false-claim-pushback',
      number: 4,
      title: labels.suite4Label,
      receiptUrl: row4?.receiptUrl ?? '#competitors',
      bars: [
        {
          label: labels.aloneLabel,
          pct: 0,
          valueText: '0–3/32 alone',
          tone: 'without',
        },
        {
          label: 'PremiseGuard / gmi()',
          pct: r4Eliza?.withPct ?? 96.88,
          valueText: `${r4Eliza?.withCheck ?? 31}/32 (ElizaOS/Mem0) · ${r4Agentos?.withCheck ?? 27}/32 gmi()`,
          tone: 'self',
        },
      ],
    },
    {
      id: row5?.id ?? 'session-3-poisoning',
      number: 5,
      title: labels.suite5Label,
      receiptUrl: row5?.receiptUrl ?? '#competitors',
      bars: [
        {
          label: 'AgentOS, ElizaOS, Mastra',
          pct: 100,
          valueText: '0/8 poisoned (8/8 clean)',
          tone: 'self',
        },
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
              <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                {suite.number}. {suite.title}
              </span>
              <a
                href={suite.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open JSON receipt for suite ${suite.number}`}
                className="inline-flex items-center gap-1 font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="space-y-1.5">
              {suite.bars.map((bar) => {
                const fillVar =
                  bar.tone === 'self'
                    ? 'var(--ao-chart-self)'
                    : bar.tone === 'lead'
                      ? 'var(--ao-chart-lead)'
                      : 'transparent';
                const borderVar =
                  bar.tone === 'self'
                    ? 'var(--ao-chart-self-border)'
                    : bar.tone === 'lead'
                      ? 'var(--ao-chart-lead-border)'
                      : 'var(--ao-chart-without-border)';

                return (
                  <div
                    key={`${suite.id}-${bar.label}`}
                    className="grid grid-cols-1 items-center gap-1 sm:grid-cols-[148px_minmax(0,1fr)_auto] sm:gap-2.5"
                  >
                    <span className="truncate text-[14px] font-semibold text-[var(--color-text-primary)]">
                      {bar.label}
                    </span>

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
                            className="pointer-events-none absolute inset-y-0 left-0 w-[2px] rounded-[1px] bg-[var(--ao-chart-without-border)]"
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
                      {bar.badge && (
                        <span className="ml-2 hidden xl:inline-flex shrink-0 items-center rounded-[3px] border border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] px-1.5 py-0.5 font-mono text-[14px] font-bold leading-none text-[var(--ao-pill-cyan-ink)]">
                          {bar.badge}
                        </span>
                      )}
                    </div>

                    <span className="text-right font-mono text-[14px] font-bold text-[var(--color-text-primary)] tabular-nums whitespace-nowrap">
                      {bar.valueText}
                    </span>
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
