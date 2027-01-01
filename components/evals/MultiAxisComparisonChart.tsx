'use client';

import { useState, type CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SystemName } from '@/components/evals/SystemName';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import {
  BENCHMARK_RECEIPTS,
  CANONICAL_BENCHMARK_FIGURES,
  COMPARISON_CHART_ROWS,
  PUBLISHED_LONGMEMEVAL_S_SCORES,
  type ChartBarTone,
  type PairedGuardBarEntry,
  type SingleScaleBarEntry,
} from '@/lib/data/benchmarks';

type SuiteFilterId = 'all' | 'pushback' | 'recall' | 'locomo';

function barFillVar(tone: ChartBarTone): string {
  if (tone === 'self') return 'var(--ao-chart-self)';
  if (tone === 'peer-lead') return 'var(--ao-chart-lead)';
  return 'var(--ao-chart-peer)';
}

function barBorderVar(tone: ChartBarTone): string {
  if (tone === 'self') return 'var(--ao-chart-self-border)';
  if (tone === 'peer-lead') return 'var(--ao-chart-lead-border)';
  return 'var(--ao-chart-peer-border)';
}

function formatLiftPill(
  pair: PairedGuardBarEntry,
  lowerIsBetter: boolean,
  labels: {
    zeroPoisoned: string;
    formatPoisonedDelta: (count: number, max: number, delta: string) => string;
    formatDefaultOnLift: (delta: string) => string;
  },
): {
  label: string;
  positive: boolean;
} {
  if (lowerIsBetter) {
    const delta = pair.withCheck - pair.withoutCheck;
    const signedDelta = delta > 0 ? `+${delta}` : String(delta);
    if (pair.withCheck === 0 && delta !== 0) {
      return { label: `${labels.zeroPoisoned} (${signedDelta})`, positive: delta <= 0 };
    }
    if (pair.withCheck === 0) {
      return { label: labels.zeroPoisoned, positive: true };
    }
    return {
      label: labels.formatPoisonedDelta(pair.withCheck, pair.max, signedDelta),
      positive: delta <= 0,
    };
  }

  const gain = pair.withCheck - pair.withoutCheck;
  const signed = gain >= 0 ? `+${gain}` : String(gain);
  if (pair.tone === 'self') {
    return { label: labels.formatDefaultOnLift(signed), positive: gain >= 0 };
  }
  return { label: signed, positive: gain >= 0 };
}

function SingleMetricTable({
  caption,
  bars,
  receiptUrl,
  isDualColumn,
  computeLeaderSpeedRatio = false,
  formatFasterRatio,
  formatReceiptTitle,
}: {
  caption: string;
  bars: ReadonlyArray<SingleScaleBarEntry>;
  receiptUrl: string;
  isDualColumn: boolean;
  computeLeaderSpeedRatio?: boolean;
  formatFasterRatio?: (ratio: string) => string;
  formatReceiptTitle: (library: string, value: string) => string;
}) {
  const labelWidthClass = isDualColumn
    ? 'w-[34%] sm:w-[196px]'
    : 'w-[38%] sm:w-[244px]';

  const leaderSpeedRatio =
    computeLeaderSpeedRatio &&
    bars.length >= 2 &&
    bars[0]!.tone === 'self' &&
    bars[0]!.value > 0 &&
    bars[1]!.value > bars[0]!.value
      ? (bars[1]!.value / bars[0]!.value).toFixed(1)
      : null;

  return (
    <div className="min-w-0">
      <div className="mb-2.5 text-[14.5px] font-semibold text-[var(--color-text-secondary)]">
        {caption}
      </div>
      <table className="w-full border-collapse text-left text-[16px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Library</th>
            <th scope="col">Score bar</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-primary)]/50">
          {bars.map((bar, barIdx) => {
            const showSpeedPill =
              barIdx === 0 && leaderSpeedRatio !== null && Boolean(formatFasterRatio);
            const renderedPct = bar.value === 0 ? 0 : bar.pct;

            return (
              <tr key={`${caption}-${bar.library}`} className="align-middle">
                <th
                  scope="row"
                  className={`${labelWidthClass} py-2.5 pr-3 text-[16px] sm:text-[17px] font-semibold text-[var(--color-text-primary)] [overflow-wrap:anywhere]`}
                >
                  {bar.library}
                </th>
                <td className="py-2.5 pr-3 align-middle">
                  <a
                    href={receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={formatReceiptTitle(bar.library, bar.displayValue)}
                    className="relative flex h-[26px] w-full items-center rounded-[5px] bg-[var(--ao-chart-track)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
                  >
                    {bar.value === 0 ? (
                      <>
                        <span
                          aria-hidden="true"
                          data-bar-pct="0"
                          className="block h-full w-0"
                          style={{ width: '0%' }}
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-[2px] rounded-[1px] bg-[var(--ao-chart-peer-border)]"
                        />
                      </>
                    ) : (
                      <span
                        aria-hidden="true"
                        data-bar-pct={bar.pct}
                        className="block h-full shrink-0 rounded-[5px] border-[1.5px]"
                        style={
                          {
                            '--pct': renderedPct,
                            width: 'calc(var(--pct) * 1%)',
                            minWidth: bar.value > 0 ? '4px' : '0px',
                            backgroundColor: barFillVar(bar.tone),
                            borderColor: barBorderVar(bar.tone),
                          } as CSSProperties
                        }
                      />
                    )}
                    {showSpeedPill && formatFasterRatio && leaderSpeedRatio && (
                      <span className="ml-2 inline-flex shrink-0 items-center rounded-[4px] border border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] px-2 py-0.5 font-mono text-[14px] font-bold leading-none text-[var(--ao-pill-cyan-ink)] whitespace-nowrap">
                        {formatFasterRatio(leaderSpeedRatio)}
                      </span>
                    )}
                  </a>
                </td>
                <td className="w-[32%] sm:w-[164px] py-2.5 text-right font-mono text-[17px] font-bold text-[var(--color-text-primary)] tabular-nums whitespace-normal sm:whitespace-nowrap">
                  {bar.displayValue}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PairedMetricTable({
  caption,
  bars,
  receiptUrl,
  withoutCheckLabel,
  withCheckLabel,
  wrappedPeerLabel,
  lowerIsBetter,
  liftLabels,
  formatReceiptTitle,
}: {
  caption: string;
  bars: ReadonlyArray<PairedGuardBarEntry>;
  receiptUrl: string;
  withoutCheckLabel: string;
  withCheckLabel: string;
  wrappedPeerLabel: string;
  lowerIsBetter: boolean;
  liftLabels: {
    zeroPoisoned: string;
    formatPoisonedDelta: (count: number, max: number, delta: string) => string;
    formatDefaultOnLift: (delta: string) => string;
  };
  formatReceiptTitle: (library: string, value: string) => string;
}) {
  return (
    <div className="min-w-0">
      <div className="mb-2.5 text-[14.5px] font-semibold text-[var(--color-text-secondary)]">
        {caption}
      </div>
      <table className="w-full border-collapse text-left text-[16px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Library</th>
            <th scope="col">Without check and with check stacked bars</th>
            <th scope="col">Without check to with check count and lift</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-primary)]/60">
          {bars.map((pair) => {
            const lift = formatLiftPill(pair, lowerIsBetter, liftLabels);
            const withIsWorseOnPoisoning = lowerIsBetter && pair.withCheck > pair.withoutCheck;
            const withFill = withIsWorseOnPoisoning
              ? 'var(--ao-chart-peer)'
              : pair.tone === 'self'
                ? 'var(--ao-chart-self)'
                : 'var(--ao-chart-wrapped)';
            const withBorder = withIsWorseOnPoisoning
              ? 'var(--ao-chart-peer-border)'
              : pair.tone === 'self'
                ? 'var(--ao-chart-self-border)'
                : 'var(--ao-chart-wrapped-border)';

            return (
              <tr key={`${caption}-${pair.library}`} className="align-middle">
                <th
                  scope="row"
                  className="w-[34%] sm:w-[196px] py-3 pr-3 align-middle break-words"
                >
                  <div className="text-[16px] sm:text-[17px] font-semibold text-[var(--color-text-primary)] sm:whitespace-nowrap">
                    {pair.library}
                  </div>
                  {pair.note && (
                    <div className="mt-0.5 text-[14px] font-normal leading-[1.35] text-[var(--color-text-secondary)]">
                      {pair.note}
                    </div>
                  )}
                </th>

                <td className="py-3 pr-3 align-middle">
                  <a
                    href={receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={formatReceiptTitle(pair.library, pair.displayPair)}
                    className="block space-y-1.5 rounded-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
                  >
                    {/* Top sub-row: Alone / Without check (h-[16px], true 0% width when withoutPct === 0) */}
                    <div className="relative h-[16px] w-full rounded-[4px] bg-[var(--ao-chart-track)]">
                      {pair.withoutPct === 0 ? (
                        <>
                          <span
                            aria-hidden="true"
                            data-bar-role="without"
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
                          data-bar-role="without"
                          data-bar-pct={pair.withoutPct}
                          className="block h-full rounded-[4px] border-2 border-[var(--ao-chart-without-border)] bg-[var(--ao-chart-without-border)]/20"
                          style={{ width: `${pair.withoutPct}%` }}
                        />
                      )}
                    </div>

                    {/* Bottom sub-row: + createPremiseGuard() / Built-in gmi() (h-[24px], true 0% width when withPct === 0) */}
                    <div className="relative h-[24px] w-full rounded-[5px] bg-[var(--ao-chart-track)]">
                      {pair.withPct === 0 ? (
                        <>
                          <span
                            aria-hidden="true"
                            data-bar-role="with"
                            data-bar-pct="0"
                            className="block h-full w-0"
                            style={{ width: '0%' }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 w-[2px] rounded-[1px] bg-[var(--ao-good)]"
                          />
                        </>
                      ) : (
                        <span
                          aria-hidden="true"
                          data-bar-role="with"
                          data-bar-pct={pair.withPct}
                          className="block h-full rounded-[5px] border-[1.5px]"
                          style={
                            {
                              width: `${pair.withPct}%`,
                              backgroundColor: withFill,
                              borderColor: withBorder,
                            } as CSSProperties
                          }
                        />
                      )}
                    </div>
                  </a>
                </td>

                <td className="w-[34%] sm:w-[216px] py-3 text-right align-middle">
                  <div className="font-mono text-[17px] font-bold text-[var(--color-text-primary)] tabular-nums sm:whitespace-nowrap">
                    {pair.displayPair}
                  </div>
                  <div className="mt-1 flex justify-end">
                    <span
                      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 font-mono text-[14px] font-semibold leading-tight tabular-nums whitespace-nowrap ${
                        lift.positive
                          ? 'border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] text-[var(--ao-pill-cyan-ink)]'
                          : 'border-[var(--ao-pill-rose-border)] bg-[var(--ao-pill-rose-bg)] text-[var(--ao-pill-rose-ink)]'
                      }`}
                    >
                      {lift.label}
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[14px] text-[var(--color-text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-4 rounded-[3px] border-2 border-[var(--ao-chart-without-border)] bg-[var(--ao-chart-without-border)]/20"
          />
          <span>{withoutCheckLabel}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3.5 w-4 rounded-[3px] border-[1.5px] border-[var(--ao-chart-self-border)] bg-[var(--ao-chart-self)]"
          />
          <span>AgentOS ({withCheckLabel})</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3.5 w-4 rounded-[3px] border-[1.5px] border-[var(--ao-chart-wrapped-border)] bg-[var(--ao-chart-wrapped)]"
          />
          <span>{wrappedPeerLabel}</span>
        </span>
      </div>
    </div>
  );
}

export interface MultiAxisComparisonChartProps {
  heading?: string;
  lead?: string;
  showHeading?: boolean;
  className?: string;
}

/**
 * Accessible high-contrast HTML/CSS 5-row multi-axis comparison chart (`DECISIONS.md` Section 7).
 *
 * - 1-row filter strip (`All 5 tests`, `False-claim pushback`, `50- & 500-session recall`, `Two-speaker chat`)
 *   wrapped in `HorizontalScrollStrip` with clickable `‹` / `›` arrows, paired with a crisp color key.
 * - `26px`-tall (`h-[26px]`) single-metric bars with `1.5px` high-contrast borders (`>= 5.6:1` against track).
 * - Stacked `Alone` (`16px`) vs `+ createPremiseGuard() / gmi()` (`24px`) paired bars with true `0%` width
 *   (`2px` origin tick) for zero scores and explicit `+31`, `+28`, `Default ON (+25)`, `+18` lift pills.
 * - Non-rotating `[+]` / `[−]` methodology drawer badge.
 */
export function MultiAxisComparisonChart({
  heading,
  lead,
  showHeading = true,
  className = '',
}: MultiAxisComparisonChartProps) {
  const t = useTranslations('benchmarks');
  const [activeFilter, setActiveFilter] = useState<SuiteFilterId>('all');
  const cost = CANONICAL_BENCHMARK_FIGURES.costAndLatency;
  const resolvedHeading = heading ?? t('chartDefaultHeading');

  const filterItems: ReadonlyArray<{ id: SuiteFilterId; label: string }> = [
    { id: 'all', label: t('filterAll5') },
    { id: 'pushback', label: t('filterPushback') },
    { id: 'recall', label: t('filterRecall') },
    { id: 'locomo', label: t('filterTwoSpeaker') },
  ];

  const visibleRows = COMPARISON_CHART_ROWS.filter((row) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'pushback') return row.number === 4 || row.number === 5;
    if (activeFilter === 'recall') return row.number === 1 || row.number === 2;
    return row.number === 3;
  });

  return (
    <div className={className}>
      {showHeading && (
        <div className="mb-5">
          <h2 className="m-0 text-[24px] lg:text-[28px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
            {resolvedHeading}
          </h2>
          {lead && (
            <p className="m-0 mt-2 max-w-3xl text-[18px] leading-[1.6] text-[var(--color-text-secondary)]">
              {lead}
            </p>
          )}
        </div>
      )}

      {/* Single-Row Suite Filter Strip + Color Key */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3.5 py-2.5 sm:px-4">
        <HorizontalScrollStrip
          ariaLabel={t('filterAriaLabel')}
          hideScrollbar
          stepPx={200}
          className="min-w-0 max-w-full flex-1"
        >
          <div
            role="group"
            aria-label={t('filterAriaLabel')}
            className="inline-flex flex-nowrap items-center gap-1"
          >
            {filterItems.map((item) => {
              const selected = activeFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveFilter(item.id)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center rounded-[6px] px-3 py-1.5 text-[14.5px] whitespace-nowrap transition-colors duration-[120ms] cursor-pointer ${
                    selected
                      ? 'ao-pathway-pill-active font-semibold'
                      : 'border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>

        {/* Crisp Color Key */}
        <div className="flex flex-wrap items-center gap-3.5 text-[14px] font-medium text-[var(--color-text-primary)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-4 rounded-[3px] border-[1.5px] border-[var(--ao-chart-self-border)] bg-[var(--ao-chart-self)]"
            />
            <span>AgentOS</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-4 rounded-[3px] border-[1.5px] border-[var(--ao-chart-wrapped-border)] bg-[var(--ao-chart-wrapped)]"
            />
            <span>{t('legendWrappedPeer')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-4 rounded-[3px] border-[1.5px] border-[var(--ao-chart-lead-border)] bg-[var(--ao-chart-lead)]"
            />
            <span>{t('legendPeerLeader')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-4 rounded-[3px] border-[1.5px] border-[var(--ao-chart-peer-border)] bg-[var(--ao-chart-peer)]"
            />
            <span>{t('legendPeerLibrary')}</span>
          </span>
        </div>
      </div>

      {/* 5-row comparison instrument */}
      <div className="divide-y divide-[var(--color-border-primary)] rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
        {visibleRows.map((row) => (
          <div key={row.id}>
            <div className="p-4 sm:p-6">
              {/* Question + Who leads badge */}
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3.5">
                <h3 className="m-0 text-[18px] lg:text-[20px] font-semibold leading-[1.35] text-[var(--color-text-primary)]">
                  {row.number}. {row.question}
                </h3>
                <span
                  className={`font-mono text-[14px] font-semibold ${
                    row.leaderTone === 'peer-lead'
                      ? 'text-[var(--ao-lead)]'
                      : row.leaderTone === 'neutral'
                        ? 'text-[var(--color-text-secondary)]'
                        : 'text-[var(--ao-good)]'
                  }`}
                >
                  {row.leaderBadge}
                </span>
              </div>

              {/* Single or dual bars (Rows 1, 2, 3) */}
              {row.kind === 'single-or-dual' && row.primaryBars ? (
                <div
                  className={
                    row.secondaryBars
                      ? 'grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8'
                      : 'max-w-4xl'
                  }
                >
                  <SingleMetricTable
                    caption={row.primaryMetricLabel}
                    bars={row.primaryBars}
                    receiptUrl={row.receiptUrl}
                    isDualColumn={Boolean(row.secondaryBars)}
                    formatReceiptTitle={(library, value) =>
                      t('openReceiptTitle', { library, value })
                    }
                  />
                  {row.secondaryBars && row.secondaryMetricLabel && (
                    <SingleMetricTable
                      caption={row.secondaryMetricLabel}
                      bars={row.secondaryBars}
                      receiptUrl={row.receiptUrl}
                      isDualColumn
                      computeLeaderSpeedRatio={row.id === 'recall-50-sessions'}
                      formatFasterRatio={(ratio) => t('fasterRatioBadge', { ratio })}
                      formatReceiptTitle={(library, value) =>
                        t('openReceiptTitle', { library, value })
                      }
                    />
                  )}
                </div>
              ) : null}

              {/* Stacked paired bars (Rows 4 & 5) */}
              {row.kind === 'paired' && row.pairedBars ? (
                <div className="max-w-4xl">
                  <PairedMetricTable
                    caption={row.primaryMetricLabel}
                    bars={row.pairedBars}
                    receiptUrl={row.receiptUrl}
                    withoutCheckLabel={t('withoutCheck')}
                    withCheckLabel={t('withCheck')}
                    wrappedPeerLabel={t('legendWrappedPeer')}
                    lowerIsBetter={row.number === 5}
                    liftLabels={{
                      zeroPoisoned: t('zeroPoisonedBadge'),
                      formatPoisonedDelta: (count, max, delta) =>
                        t('poisonedDeltaBadge', { count, max, delta }),
                      formatDefaultOnLift: (delta) => t('defaultOnLiftBadge', { delta }),
                    }}
                    formatReceiptTitle={(library, value) =>
                      t('openReceiptTitle', { library, value })
                    }
                  />
                </div>
              ) : null}

              {/* 14px methodology & receipt line under each row */}
              <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-2 text-[14px] leading-[1.45] text-[var(--color-text-secondary)]">
                <p className="m-0 max-w-4xl">{row.footnote}</p>
                <a
                  href={row.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-w-0 items-center gap-1 font-mono text-[14px] text-[var(--color-text-link)] hover:underline underline-offset-4"
                >
                  <span className="[overflow-wrap:anywhere]">{row.receiptLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Between Rows 1 and 2 (`DECISIONS.md` Section 7.2): full 500-question LongMemEval-S disclosure sentence */}
            {row.number === 1 && (
              <div className="border-t border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-4 py-4 sm:px-6">
                <p className="m-0 text-[17px] sm:text-[18px] leading-[1.6] text-[var(--color-text-primary)]">
                  {t('betweenRows500Sentence', {
                    agentos: `${CANONICAL_BENCHMARK_FIGURES.longMemEvalSN500.agentosAstraRerankedPct}%`,
                    agentmemoryRohitg00: '92.6%',
                    mastra: '94.87%',
                    mem0: '94.4%',
                    supermemory: '94.0%',
                  })}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Section 7.3: What the check costs, beside/under the chart */}
      <div className="mt-6 overflow-hidden rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]">
        <div className="border-b border-[var(--color-border-primary)] px-4 py-3 sm:px-6">
          <h3 className="m-0 text-[18px] font-semibold text-[var(--color-text-primary)]">
            {t('costTableHeading')}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-6">
                  {t('costMeasureCol')}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-6">
                  {t('costOrdinaryCol')}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-[var(--color-text-primary)] sm:px-6">
                  {t('costDisputedCol')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-primary)]">
              <tr>
                <th scope="row" className="px-4 py-3 font-medium text-[var(--color-text-primary)] sm:px-6">
                  {t('costRowTimeLabel')}
                </th>
                <td className="px-4 py-3 font-mono text-[var(--color-text-primary)] sm:px-6">
                  {t('costRowTimeOrdinary', { ms: cost.ordinaryTurn.addedMsLabel })}
                </td>
                <td className="px-4 py-3 font-mono text-[var(--color-text-primary)] sm:px-6">
                  {t('costRowTimeDisputed')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-3 font-medium text-[var(--color-text-primary)] sm:px-6">
                  {t('costRowCostLabel')}
                </th>
                <td className="px-4 py-3 font-mono text-[var(--color-text-primary)] sm:px-6">
                  $0
                </td>
                <td className="px-4 py-3 font-mono text-[var(--color-text-primary)] sm:px-6">
                  {t('costRowCostDisputed')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-3 font-medium text-[var(--color-text-primary)] sm:px-6">
                  {t('costRowAlarmsLabel')}
                </th>
                <td className="px-4 py-3 text-[var(--color-text-secondary)] sm:px-6">
                  {t('costRowAlarmsOrdinary')}
                </td>
                <td className="px-4 py-3 text-[var(--color-text-secondary)] sm:px-6">
                  {t('costRowAlarmsDisputed')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 7.4: SSR `<details>` fold "How these were measured" (non-rotating [+] / [−] badge) */}
      <details className="mt-4 rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] group">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[16px] font-semibold text-[var(--color-text-primary)] sm:px-6">
          <span>{t('howMeasuredTitle')}</span>
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] font-mono text-[15px] leading-none text-[var(--color-text-primary)]"
          >
            <span className="group-open:hidden">+</span>
            <span className="hidden group-open:inline">−</span>
          </span>
        </summary>

        <div className="space-y-5 border-t border-[var(--color-border-primary)] px-4 py-5 text-[15px] leading-[1.55] text-[var(--color-text-secondary)] sm:px-6">
          <p className="m-0">
            {t('howMeasuredIntro')}{' '}
            {t('howMeasuredRow4')}{' '}
            (
            <a
              href={BENCHMARK_RECEIPTS.crossLibraryPremiseGuard}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
            >
              cross-library-premise-guard.json
            </a>
            ). {t('howMeasuredBaseline')}{' '}
            (
            <a
              href={BENCHMARK_RECEIPTS.vendorHead2Head}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
            >
              persona-vendor-anti-gaslighting-head2head.json
            </a>
            ). {t('howMeasuredRow5')}{' '}
            (
            <a
              href={BENCHMARK_RECEIPTS.crossLibraryPremiseGuard}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
            >
              cross-library-premise-guard.json
            </a>
            {', '}
            <a
              href={BENCHMARK_RECEIPTS.writebackSession3}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
            >
              writeback-session3-causal.json
            </a>
            ).
          </p>

          <p className="m-0">
            {t('howMeasuredRow3')}{' '}
            (
            <a
              href={BENCHMARK_RECEIPTS.locomoVendorHead2Head}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
            >
              locomo-vendor-head2head.json
            </a>
            ). {t('howMeasuredPrivate')}{' '}
            (
            <a
              href="https://github.com/framerslab/agentos-bench"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
            >
              framerslab/agentos-bench
            </a>
            {', '}
            <a
              href={BENCHMARK_RECEIPTS.selectivity64}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[14px] text-[var(--color-text-link)] hover:underline"
            >
              false-premise-selectivity-64.json
            </a>
            ).
          </p>

          {/* Full table of published LongMemEval-S (N = 500) scores */}
          <div>
            <h4 className="m-0 mb-2 text-[16px] font-semibold text-[var(--color-text-primary)]">
              {t('publishedTableHeading')}
            </h4>
            <p className="m-0 mb-3 text-[14px] text-[var(--color-text-secondary)]">
              {t('publishedTableNote')}
            </p>
            <div className="overflow-x-auto rounded-[4px] border border-[var(--color-border-primary)]">
              <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]">
                    <th scope="col" className="px-3 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('publishedColSystem')}</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('publishedColScore')}</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('publishedColModel')}</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold text-[var(--color-text-primary)]">{t('publishedColSource')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-primary)]">
                  {PUBLISHED_LONGMEMEVAL_S_SCORES.map((entry) => (
                    <tr
                      key={entry.id}
                      className={entry.isAgentos ? 'bg-[var(--color-background-tertiary)]/50' : undefined}
                    >
                      <th scope="row" className="px-3 py-2 font-medium text-[var(--color-text-primary)]">
                        <SystemName name={entry.system} />
                      </th>
                      <td className="px-3 py-2 font-mono font-semibold text-[var(--color-text-primary)] tabular-nums">
                        {entry.accuracyLabel}
                      </td>
                      <td className="px-3 py-2 text-[var(--color-text-secondary)]">
                        {entry.answerModel}
                      </td>
                      <td className="px-3 py-2">
                        <a
                          href={entry.sourceHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[var(--color-text-link)] hover:underline"
                        >
                          <span>{entry.sourceLabel}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Direct JSON receipt index */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--color-border-primary)] pt-3 font-mono text-[14px]">
            <a href={BENCHMARK_RECEIPTS.longmemevalSN500} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline">
              longmemeval-s-n500-single-reader.json
            </a>
            <a href={BENCHMARK_RECEIPTS.longmemevalSUnseen20} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline">
              longmemeval-s-unseen-vendor-head2head.json
            </a>
            <a href={BENCHMARK_RECEIPTS.locomoVendorHead2Head} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline">
              locomo-vendor-head2head.json
            </a>
            <a href={BENCHMARK_RECEIPTS.crossLibraryPremiseGuard} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline">
              cross-library-premise-guard.json
            </a>
            <a href={BENCHMARK_RECEIPTS.vendorHead2Head} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline">
              persona-vendor-anti-gaslighting-head2head.json
            </a>
            <a href={BENCHMARK_RECEIPTS.ablation} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline">
              persona-anti-gaslighting-ablation.json
            </a>
            <a href={BENCHMARK_RECEIPTS.frontierMessageDepth} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline">
              frontier-message-depth-anti-gaslighting.json
            </a>
            <a href={BENCHMARK_RECEIPTS.selectivity64} target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-link)] hover:underline">
              false-premise-selectivity-64.json
            </a>
          </div>
        </div>
      </details>
    </div>
  );
}
