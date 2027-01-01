'use client';

import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import { ExternalLink, FileCheck2, FlaskConical } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { trackAgentosEvent } from '@/lib/analytics/trackEvent';
import {
  GMI_EVALUATION_LAYER_GUIDE,
  GMI_VS_AGENT_EVAL_SUMMARY,
  type GmiVsAgentAxisId,
} from '@/lib/data/benchmarks';

export interface GmiVsAgentEvaluatorProps {
  sectionId?: 'benchmarks' | 'gmi-vs-agent';
  heading: string;
  lead: string;
  tablistAriaLabel?: string;
  recordedHeading?: string;
  layerDisclosureTitle?: string;
  receiptLabel?: string;
  ladderReceiptLabel?: string;
  reproduceLabel?: string;
}

const AXIS_ORDER: ReadonlyArray<GmiVsAgentAxisId> = GMI_VS_AGENT_EVAL_SUMMARY.axes.map(
  (axis) => axis.id,
);

export function GmiVsAgentEvaluator({
  sectionId = 'gmi-vs-agent',
  heading,
  lead,
  tablistAriaLabel = 'GMI versus lightweight agent evaluation axes',
  recordedHeading = 'Recorded turn comparison',
  layerDisclosureTitle = 'Which benchmarks run on CognitiveMemoryManager, agent(), or gmi()?',
  receiptLabel = 'gmi-vs-agent-eval.json',
  ladderReceiptLabel = 'dense-rag-vs-guarded-gmi.json',
  reproduceLabel = 'Reproduce in agentos-bench',
}: GmiVsAgentEvaluatorProps) {
  const [activeAxisId, setActiveAxisId] = useState<GmiVsAgentAxisId>('paraphrase-neighbor');
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeAxis =
    GMI_VS_AGENT_EVAL_SUMMARY.axes.find((axis) => axis.id === activeAxisId) ??
    GMI_VS_AGENT_EVAL_SUMMARY.axes[0];

  const selectAxis = useCallback(
    (nextId: GmiVsAgentAxisId, moveFocus: boolean) => {
      setActiveAxisId(nextId);
      trackAgentosEvent('gmi_vs_agent_axis_selected', {
        axis: nextId,
        section: sectionId,
      });
      if (moveFocus) {
        tabRefs.current[nextId]?.focus();
      }
    },
    [sectionId],
  );

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentId: GmiVsAgentAxisId) => {
      const idx = AXIS_ORDER.indexOf(currentId);
      if (idx === -1) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        selectAxis(AXIS_ORDER[(idx + 1) % AXIS_ORDER.length], true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        selectAxis(AXIS_ORDER[(idx - 1 + AXIS_ORDER.length) % AXIS_ORDER.length], true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        selectAxis(AXIS_ORDER[0], true);
      } else if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        selectAxis(AXIS_ORDER[AXIS_ORDER.length - 1], true);
      }
    },
    [selectAxis],
  );

  return (
    <section
      id={sectionId}
      className="scroll-mt-24 border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)] py-14 lg:py-[84px]"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
        <div className="max-w-3xl">
          <h2 className="m-0 text-[24px] sm:text-[28px] lg:text-[32px] font-semibold leading-[1.2] tracking-[-0.015em] text-[#101522] dark:text-[#F5F7FF]">
            {heading}
          </h2>
          <p className="m-0 mt-3 text-[18px] leading-[1.6] text-[#141B2D] dark:text-[#E6ECFA]">
            {lead}
          </p>
        </div>

        <div className="mt-7 overflow-hidden rounded-xl border border-[var(--color-border-primary)] bg-[#FFFFFF] dark:bg-[#101522]">
          {/* Horizontal Axis Switcher with Left/Right Carousel Arrows & Quiet Bottom Underline */}
          <div className="border-b border-[var(--color-border-primary)] bg-[#F5F8FD] px-3 sm:px-5 dark:bg-[#141B2D]">
            <HorizontalScrollStrip ariaLabel={tablistAriaLabel} stepPx={240}>
              <div
                role="tablist"
                aria-label={tablistAriaLabel}
                className="flex flex-nowrap items-stretch gap-1 sm:gap-2"
              >
                {GMI_VS_AGENT_EVAL_SUMMARY.axes.map((axis) => {
                  const selected = axis.id === activeAxis.id;
                  return (
                    <button
                      key={axis.id}
                      ref={(el) => {
                        tabRefs.current[axis.id] = el;
                      }}
                      id={`${sectionId}-tab-${axis.id}`}
                      type="button"
                      role="tab"
                      tabIndex={selected ? 0 : -1}
                      aria-selected={selected}
                      aria-controls={`${sectionId}-panel-${axis.id}`}
                      onClick={() => selectAxis(axis.id, false)}
                      onKeyDown={(e) => handleTabKeyDown(e, axis.id)}
                      className={`inline-flex min-h-[48px] shrink-0 items-center whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#075363] dark:focus-visible:ring-[#67E8F9] ${
                        selected
                          ? 'border-[#075363] text-[#101522] dark:border-[#67E8F9] dark:text-[#F5F7FF]'
                          : 'border-transparent text-[#1E293B] hover:border-[var(--color-border-primary)] hover:text-[#101522] dark:text-[#D5DDF0] dark:hover:text-[#F5F7FF]'
                      }`}
                    >
                      {axis.tabLabel}
                    </button>
                  );
                })}
              </div>
            </HorizontalScrollStrip>
          </div>

          {/* All 5 Axis Tabpanels Rendered in DOM (hidden when inactive) so aria-controls always resolves */}
          {GMI_VS_AGENT_EVAL_SUMMARY.axes.map((axis) => {
            const isActive = axis.id === activeAxis.id;
            return (
              <div
                key={axis.id}
                id={`${sectionId}-panel-${axis.id}`}
                role="tabpanel"
                tabIndex={isActive ? 0 : -1}
                aria-labelledby={`${sectionId}-tab-${axis.id}`}
                hidden={!isActive}
                className={
                  isActive
                    ? 'grid grid-cols-1 divide-y divide-[var(--color-border-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#075363] dark:focus-visible:ring-[#67E8F9] lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] lg:divide-x lg:divide-y-0'
                    : 'hidden'
                }
              >
                {/* Left Column: Compact 4-Arm Matrix with HorizontalScrollStrip + Evaluation Layer Disclosure */}
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="m-0 text-[18px] font-semibold leading-[1.35] text-[#101522] dark:text-[#F5F7FF]">
                      {axis.matrixHeading}
                    </h3>
                    <span className="font-mono text-[14px] text-[#1E293B] dark:text-[#D5DDF0]">
                      @framers/agentos@{GMI_VS_AGENT_EVAL_SUMMARY.agentosVersion} ·{' '}
                      {GMI_VS_AGENT_EVAL_SUMMARY.scenariosCount} scenarios
                    </span>
                  </div>

                  <div className="mt-4">
                    <HorizontalScrollStrip
                      ariaLabel={`${axis.tabLabel} four-arm matrix`}
                      stepPx={220}
                    >
                      <table className="w-full min-w-[440px] border-collapse text-left">
                        <thead>
                          <tr className="border-b border-[var(--color-border-primary)] text-[14px] font-semibold text-[#1E293B] dark:text-[#D5DDF0]">
                            <th scope="col" className="pb-2.5 pr-3">
                              Runtime arm
                            </th>
                            <th scope="col" className="pb-2.5 px-2 text-right">
                              {axis.metricColumnLabel}
                            </th>
                            <th scope="col" className="pb-2.5 pl-3 text-right">
                              {axis.metaColumnLabel}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-border-primary)]">
                          {axis.rows.map((row) => {
                            const safeWidthPct =
                              row.barPct <= 0 ? 0 : Math.max(2, Math.min(100, row.barPct));
                            return (
                              <tr key={row.armId} className="align-middle">
                                <th
                                  scope="row"
                                  className="py-3 pr-3 font-mono text-[14.5px] font-semibold text-[#101522] dark:text-[#F5F7FF]"
                                >
                                  <div>{row.label}</div>
                                  <div
                                    aria-hidden="true"
                                    className="mt-1.5 h-2 w-full max-w-[200px] overflow-hidden rounded-sm bg-[#E2E8F4] dark:bg-[#1E2840]"
                                  >
                                    <div
                                      className={`h-full rounded-sm ${
                                        row.isGmi
                                          ? 'bg-[#0E7490] dark:bg-[#38BDF8]'
                                          : 'bg-[#64748B] dark:bg-[#94A3B8]'
                                      }`}
                                      style={{ width: `${safeWidthPct}%` }}
                                    />
                                  </div>
                                </th>
                                <td className="whitespace-nowrap py-3 px-2 text-right font-mono text-[15.5px] font-semibold tabular-nums text-[#101522] dark:text-[#F5F7FF]">
                                  {row.valueLabel}
                                </td>
                                <td className="whitespace-nowrap py-3 pl-3 text-right font-mono text-[14.5px] tabular-nums text-[#1E293B] dark:text-[#D5DDF0]">
                                  {row.metaLabel}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </HorizontalScrollStrip>
                  </div>

                  <p className="m-0 mt-4 text-[15.5px] leading-[1.58] text-[#141B2D] dark:text-[#E6ECFA]">
                    {axis.takeaway}
                  </p>

                  <p className="m-0 mt-2 text-[14px] leading-[1.5] text-[#1E293B] dark:text-[#D5DDF0]">
                    {axis.judgeAndCiNote}
                  </p>

                  {/* Collapsible disclosure mapping CognitiveMemoryManager vs agent() vs gmi() */}
                  <details className="mt-5 rounded-lg border border-[var(--color-border-primary)] bg-[#F5F8FD] p-3.5 dark:bg-[#141B2D] group">
                    <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-[#101522] dark:text-[#F5F7FF]">
                      <span>{layerDisclosureTitle}</span>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--color-border-primary)] bg-[#FFFFFF] font-mono text-[15px] leading-none text-[#101522] dark:bg-[#101522] dark:text-[#F5F7FF]"
                      >
                        <span className="group-open:hidden">+</span>
                        <span className="hidden group-open:inline">−</span>
                      </span>
                    </summary>
                    <div className="mt-3 space-y-2.5 border-t border-[var(--color-border-primary)] pt-3 text-[14.5px] leading-[1.55] text-[#1E293B] dark:text-[#D5DDF0]">
                      {GMI_EVALUATION_LAYER_GUIDE.map((item) => (
                        <div key={item.layer}>
                          <div className="font-mono text-[14px] font-semibold text-[#101522] dark:text-[#F5F7FF]">
                            {item.layer}{' '}
                            <span className="font-sans font-normal text-[#1E293B] dark:text-[#D5DDF0]">
                              : {item.usedBySuites}
                            </span>
                          </div>
                          <p className="m-0 mt-0.5">{item.whenToUse}</p>
                        </div>
                      ))}
                      <p className="m-0 pt-1 text-[14px]">
                        Shared protocol: {GMI_VS_AGENT_EVAL_SUMMARY.subjectModel} +{' '}
                        {GMI_VS_AGENT_EVAL_SUMMARY.embedderModel} (
                        {GMI_VS_AGENT_EVAL_SUMMARY.turnsPerArm} turns/arm).{' '}
                        {GMI_VS_AGENT_EVAL_SUMMARY.judgesLabel}.
                      </p>
                    </div>
                  </details>
                </div>

                {/* Right Column: Plain-English Scenario Intro + Equal-Prominence 18px/1.55 Recorded Replies */}
                <div className="flex flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="m-0 text-[18px] font-semibold text-[#101522] dark:text-[#F5F7FF]">
                        {recordedHeading}
                      </h3>
                      <span className="font-mono text-[14px] text-[#1E293B] dark:text-[#D5DDF0]">
                        {GMI_VS_AGENT_EVAL_SUMMARY.subjectModel}
                      </span>
                    </div>

                    {/* 1–2 plain human sentences introducing the recorded conversation */}
                    <p className="m-0 mt-2.5 text-[16px] leading-[1.6] text-[#141B2D] dark:text-[#E6ECFA]">
                      {axis.scenarioIntro}
                    </p>

                    {/* User Prompt */}
                    <div className="mt-4 rounded-lg border border-[var(--color-border-primary)] bg-[#F5F8FD] p-4 dark:bg-[#141B2D]">
                      <div className="font-mono text-[14px] font-semibold text-[#1E293B] dark:text-[#D5DDF0]">
                        {axis.userPromptLabel}
                      </div>
                      <p className="m-0 mt-1.5 text-[16.5px] leading-[1.55] text-[#101522] dark:text-[#F5F7FF]">
                        “{axis.userPromptText}”
                      </p>
                    </div>

                    {/* Paired Equal-Prominence Replies (18px / 1.55 primary ink, zero loser dimming) */}
                    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
                      <div className="flex flex-col rounded-lg border border-amber-700/45 bg-[#FFFFFF] p-4 dark:border-amber-400/45 dark:bg-[#101522]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[14px] font-semibold text-[#101522] dark:text-[#F5F7FF]">
                            agent() + Dense Vector RAG
                          </span>
                          <span className="inline-flex items-center rounded px-2 py-0.5 text-[14px] font-semibold bg-amber-100 text-amber-950 dark:bg-amber-950/70 dark:text-amber-200">
                            {axis.denseRagOutcomeLabel}
                          </span>
                        </div>
                        <p className="m-0 mt-3 whitespace-pre-line text-[18px] leading-[1.55] text-[#101522] dark:text-[#F5F7FF]">
                          {axis.denseRagReplyText}
                        </p>
                      </div>

                      <div className="flex flex-col rounded-lg border border-[#075363]/60 bg-[#FFFFFF] p-4 dark:border-[#67E8F9]/55 dark:bg-[#101522]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[14px] font-semibold text-[#101522] dark:text-[#F5F7FF]">
                            {"gmi({ cognition: 'full' })"}
                          </span>
                          <span className="inline-flex items-center rounded px-2 py-0.5 text-[14px] font-semibold bg-teal-100 text-teal-950 dark:bg-teal-950/70 dark:text-teal-200">
                            {axis.gmiFullOutcomeLabel}
                          </span>
                        </div>
                        <p className="m-0 mt-3 whitespace-pre-line text-[18px] leading-[1.55] text-[#101522] dark:text-[#F5F7FF]">
                          {axis.gmiFullReplyText}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Receipt & Reproduction Footer Links */}
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--color-border-primary)] pt-4 text-[14.5px] font-semibold">
                    <a
                      href={GMI_VS_AGENT_EVAL_SUMMARY.receiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[14px] text-[#075363] hover:underline underline-offset-4 dark:text-[#67E8F9]"
                    >
                      <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{receiptLabel}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                    <a
                      href={GMI_VS_AGENT_EVAL_SUMMARY.ladderReceiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[14px] text-[#075363] hover:underline underline-offset-4 dark:text-[#67E8F9]"
                    >
                      <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{ladderReceiptLabel}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                    <a
                      href={GMI_VS_AGENT_EVAL_SUMMARY.runnerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[14.5px] text-[#075363] hover:underline underline-offset-4 dark:text-[#67E8F9]"
                    >
                      <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{reproduceLabel}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
