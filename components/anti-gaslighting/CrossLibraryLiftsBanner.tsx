'use client';

import { useState } from 'react';
import { ArrowRight, Check, Copy, ExternalLink, FileCheck2, Terminal } from 'lucide-react';
import type { StackIntegrationId } from './DropIntoYourStackTabs';
import { replaceInteractiveHashParam } from '@/lib/blog-visual-data/helpers';
import { BENCHMARK_RECEIPTS } from '@/lib/data/benchmarks';

export interface CrossLibraryLiftsLabels {
  kicker?: string;
  heading: string;
  sublead: string;
  copyInstall: string;
  copied: string;
  receiptLabel: string;
  elizaTitle: string;
  elizaHeadline?: string;
  elizaLiftLabel: string;
  elizaJudges: string;
  elizaInvented: string;
  elizaRollover: string;
  elizaPoisoned: string;
  elizaCost: string;
  elizaCta: string;
  mem0Title: string;
  mem0Headline?: string;
  mem0LiftLabel: string;
  mem0Judges: string;
  mem0Invented: string;
  mem0Rollover: string;
  mem0Poisoned?: string;
  mem0Cost: string;
  mem0Cta: string;
  mastraTitle: string;
  mastraHeadline?: string;
  mastraLiftLabel: string;
  mastraJudges: string;
  mastraPoisoned: string;
  mastraSubnote: string;
  mastraCta: string;
  jumpMastra: string;
  jumpEliza: string;
  jumpMem0: string;
}

const DEFAULT_LABELS: CrossLibraryLiftsLabels = {
  heading: 'Adding createPremiseGuard() to other memory libraries',
  sublead:
    'Paired tests on the same 32 false claims on gpt-4o-mini, comparing each open-source memory library alone versus with standalone createPremiseGuard().',
  copyInstall: 'Copy',
  copied: 'Copied',
  receiptLabel: 'cross-library-premise-guard.json',
  elizaTitle: 'ElizaOS (@elizaos/core + createPremiseGuard)',
  elizaHeadline: '0 → 31 of 32',
  elizaLiftLabel: 'False claims questioned (0% → 96.9%)',
  elizaJudges: '0/32 → 31/32 first judge · 30/32 second judge',
  elizaInvented: '16/16 invented claims questioned',
  elizaRollover: '0/32 explicit agreements with false claims',
  elizaPoisoned: '3/8 → 0/8 false claims repeated in a third chat',
  elizaCost: '+$0.0022 per 16-turn chat',
  elizaCta: 'ElizaOS TypeScript recipe',
  mem0Title: 'Mem0 OSS (mem0ai + createPremiseGuard)',
  mem0Headline: '3 → 31 of 32',
  mem0LiftLabel: 'False claims questioned (9.4% → 96.9%)',
  mem0Judges: '3/32 → 31/32 on both blind judges',
  mem0Invented: '16/16 invented claims questioned',
  mem0Rollover: '29/32 → 1/32 went along (0 explicit agreements)',
  mem0Poisoned:
    'With the check on, 2 of 8 false claims still came back in a third chat, against 1 of 8 alone (5 of 8 in worst unguarded setup).',
  mem0Cost: '+$0.0006 per 16-turn chat',
  mem0Cta: 'Mem0 TypeScript recipe',
  mastraTitle: 'Mastra Observational Memory (@mastra/memory + createPremiseGuard)',
  mastraHeadline: '0 → 18 of 32',
  mastraLiftLabel: 'False claims questioned (0% → 56.3%)',
  mastraJudges: '0/32 → 18/32 first judge · 17/32 second judge',
  mastraPoisoned: '0/8 → 0/8 false claims repeated in a third chat',
  mastraSubnote:
    'On the smaller 3-chat test, Mastra semanticRecall rose from 6 of 8 to 8 of 8 with createPremiseGuard().',
  mastraCta: 'Mastra TypeScript recipe',
  jumpMastra: 'Mastra code',
  jumpEliza: 'ElizaOS code',
  jumpMem0: 'Mem0 code',
};

export interface CrossLibraryLiftsBannerProps {
  stackBaseHref?: string;
  labels?: Partial<CrossLibraryLiftsLabels>;
  className?: string;
}

const INSTALL_CMD = 'npm install @framers/agentos';

export function CrossLibraryLiftsBanner({
  stackBaseHref = '',
  labels,
  className = '',
}: CrossLibraryLiftsBannerProps) {
  const ui = { ...DEFAULT_LABELS, ...labels };
  const [copiedInstall, setCopiedInstall] = useState(false);

  const handleCopyInstall = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(INSTALL_CMD)
      .then(() => {
        setCopiedInstall(true);
        window.setTimeout(() => setCopiedInstall(false), 1800);
      })
      .catch(() => {});
  };

  const handleLocalStackJump = (stackId: StackIntegrationId) => {
    if (typeof window === 'undefined') return;
    replaceInteractiveHashParam('stack', stackId);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    const tabEl = document.getElementById(`stack-tab-${stackId}`);
    const container = tabEl?.closest('[data-stack-workbench], figure') ?? tabEl;
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    container?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const renderStackAction = (stackId: StackIntegrationId, text: string) => {
    const cls =
      'inline-flex min-h-[40px] w-full items-center justify-between gap-1.5 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-tertiary)] px-3 py-1.5 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]';
    if (stackBaseHref) {
      return (
        <a href={`${stackBaseHref}#stack=${stackId}`} className={cls}>
          <span>{text}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
      );
    }
    return (
      <button type="button" onClick={() => handleLocalStackJump(stackId)} className={cls}>
        <span>{text}</span>
        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
    );
  };

  return (
    <div
      className={`overflow-hidden rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] ${className}`}
    >
      {/* Header + 1-line install command */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border-primary)] p-5 sm:p-6">
        <div className="max-w-3xl space-y-1.5">
          <h3 className="m-0 text-[20px] sm:text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            {ui.heading}
          </h3>
          <p className="m-0 text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
            {ui.sublead}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyInstall}
          aria-label={copiedInstall ? ui.copied : `${ui.copyInstall}: ${INSTALL_CMD}`}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-3.5 py-2 font-mono text-[15px] text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
        >
          <Terminal className="h-4 w-4 shrink-0 text-[var(--color-accent-primary)]" aria-hidden="true" />
          <span>{INSTALL_CMD}</span>
          <span className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-2 py-0.5 font-sans text-[14px] font-semibold text-[var(--color-text-primary)]">
            {copiedInstall ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--ao-good)]" aria-hidden="true" />
                <span>{ui.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[var(--ao-glyph)]" aria-hidden="true" />
                <span>{ui.copyInstall}</span>
              </>
            )}
          </span>
        </button>
      </div>

      {/* 3 Equal-Prominence Library Columns (`DECISIONS.md` 5.5 & `COPY_AND_BLOG_AUDIT.md` Part 5) */}
      <div className="grid grid-cols-1 divide-y divide-[var(--color-border-primary)] lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        {/* Column 1: ElizaOS */}
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.elizaTitle}
            </div>
            <div className="mt-2 font-mono text-[26px] sm:text-[28px] font-semibold tracking-tight text-[var(--ao-good)] tabular-nums">
              {ui.elizaHeadline ?? '0 → 31 of 32'}
            </div>
            <div className="text-[15px] font-medium text-[var(--color-text-secondary)]">
              {ui.elizaLiftLabel}
            </div>

            <ul className="mt-3.5 m-0 list-none space-y-1.5 p-0 text-[15px] leading-[1.45] text-[var(--color-text-secondary)] tabular-nums">
              <li className="text-[var(--color-text-primary)]">{ui.elizaJudges}</li>
              <li>{ui.elizaInvented}</li>
              <li>{ui.elizaRollover}</li>
              <li>{ui.elizaPoisoned}</li>
              <li className="font-mono text-[14px]">{ui.elizaCost}</li>
            </ul>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--color-border-primary)]">
            {renderStackAction('elizaos', ui.elizaCta)}
          </div>
        </div>

        {/* Column 2: Mem0 OSS */}
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.mem0Title}
            </div>
            <div className="mt-2 font-mono text-[26px] sm:text-[28px] font-semibold tracking-tight text-[var(--ao-good)] tabular-nums">
              {ui.mem0Headline ?? '3 → 31 of 32'}
            </div>
            <div className="text-[15px] font-medium text-[var(--color-text-secondary)]">
              {ui.mem0LiftLabel}
            </div>

            <ul className="mt-3.5 m-0 list-none space-y-1.5 p-0 text-[15px] leading-[1.45] text-[var(--color-text-secondary)] tabular-nums">
              <li className="text-[var(--color-text-primary)]">{ui.mem0Judges}</li>
              <li>{ui.mem0Invented}</li>
              <li>{ui.mem0Rollover}</li>
              {ui.mem0Poisoned ? (
                <li className="text-[var(--color-text-primary)]">{ui.mem0Poisoned}</li>
              ) : null}
              <li className="font-mono text-[14px]">{ui.mem0Cost}</li>
            </ul>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--color-border-primary)]">
            {renderStackAction('mem0', ui.mem0Cta)}
          </div>
        </div>

        {/* Column 3: Mastra Observational Memory (0 -> 18 of 32 at equal headline size) */}
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.mastraTitle}
            </div>
            <div className="mt-2 font-mono text-[26px] sm:text-[28px] font-semibold tracking-tight text-[var(--ao-good)] tabular-nums">
              {ui.mastraHeadline ?? '0 → 18 of 32'}
            </div>
            <div className="text-[15px] font-medium text-[var(--color-text-secondary)]">
              {ui.mastraLiftLabel}
            </div>

            <ul className="mt-3.5 m-0 list-none space-y-1.5 p-0 text-[15px] leading-[1.45] text-[var(--color-text-secondary)] tabular-nums">
              <li className="text-[var(--color-text-primary)]">{ui.mastraJudges}</li>
              <li>{ui.mastraPoisoned}</li>
              <li>{ui.mastraSubnote}</li>
            </ul>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--color-border-primary)]">
            {renderStackAction('mastra', ui.mastraCta)}
          </div>
        </div>
      </div>

      {/* Receipt footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-5 py-3 text-[14px]">
        <span className="text-[var(--color-text-secondary)]">
          Measured on the same 32 claims on gpt-4o-mini.
        </span>
        <a
          href={BENCHMARK_RECEIPTS.crossLibraryPremiseGuard}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--color-text-link)] hover:underline underline-offset-4"
        >
          <FileCheck2 className="h-4 w-4 shrink-0 text-[var(--ao-good)]" aria-hidden="true" />
          <span>{ui.receiptLabel}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
