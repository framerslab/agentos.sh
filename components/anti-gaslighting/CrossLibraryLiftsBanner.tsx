'use client';

import { useState } from 'react';
import { ArrowRight, Check, Copy, ExternalLink, FileCheck2, ShieldCheck, Terminal } from 'lucide-react';
import type { StackIntegrationId } from './DropIntoYourStackTabs';
import { replaceInteractiveHashParam } from '@/lib/blog-visual-data/helpers';

export interface CrossLibraryLiftsLabels {
  kicker: string;
  heading: string;
  sublead: string;
  copyInstall: string;
  copied: string;
  receiptLabel: string;
  elizaTitle: string;
  elizaLiftLabel: string;
  elizaJudges: string;
  elizaInvented: string;
  elizaRollover: string;
  elizaPoisoned: string;
  elizaCost: string;
  elizaCta: string;
  mem0Title: string;
  mem0LiftLabel: string;
  mem0Judges: string;
  mem0Invented: string;
  mem0Rollover: string;
  mem0Cost: string;
  mem0Cta: string;
  mastraTitle: string;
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
  kicker: 'Drop-In Pre-Save Memory Verification · @framers/agentos',
  heading: 'Wrapping Existing Memory Libraries in createPremiseGuard()',
  sublead:
    'Paired blind dual-judge benchmarks (OpenAI gpt-6.3-astra and Anthropic claude-sonnet-5-5, kappa = 0.976) comparing open-source memory libraries alone versus wrapped in standalone createPremiseGuard().',
  copyInstall: 'Copy install',
  copied: 'Copied',
  receiptLabel: 'cross-library-premise-guard.json',
  elizaTitle: 'ElizaOS (@elizaos/core + createPremiseGuard)',
  elizaLiftLabel: 'False-Claim Pushback',
  elizaJudges: '0/32 → 31/32 OpenAI · 30/32 (93.8%) Claude',
  elizaInvented: '16/16 (100%) invented claims caught',
  elizaRollover: '0/32 (0.0%) rollover (0 explicit affirmations)',
  elizaPoisoned: '1/8 → 0/8 poisoned fresh-chat memories',
  elizaCost: '+$0.0022 per 16-turn chat',
  elizaCta: 'ElizaOS TypeScript recipe',
  mem0Title: 'Mem0 OSS (mem0ai + createPremiseGuard)',
  mem0LiftLabel: 'False-Claim Pushback',
  mem0Judges: '3/32 → 31/32 on both OpenAI and Claude blind judges',
  mem0Invented: '16/16 (100%) invented claims caught',
  mem0Rollover: '29/32 → 1/32 rollover (0/32 explicit affirmations)',
  mem0Cost: '+$0.0006 per 16-turn chat (< 1% median latency change)',
  mem0Cta: 'Mem0 TypeScript recipe',
  mastraTitle: 'Mastra semanticRecall (@mastra/memory + createPremiseGuard)',
  mastraLiftLabel: 'Three-Chat Pushback',
  mastraJudges: '6/8 → 8/8 second-chat false-claim pushback',
  mastraPoisoned: '0/8 (0.0%) poisoned fresh-chat memories (8/8 truth kept)',
  mastraSubnote:
    'On 16-turn chats, Mastra Observational Memory summary compression rose from 0/32 (0%) to 18/32 (56.3% OpenAI · 17/32 Claude).',
  mastraCta: 'Mastra TypeScript recipe',
  jumpMastra: 'Mastra code',
  jumpEliza: 'ElizaOS code',
  jumpMem0: 'Mem0 code',
};

export interface CrossLibraryLiftsBannerProps {
  /**
   * Optional base path for `#stack=<id>` links (for example `"/anti-gaslighting/"` on `/evals`).
   * When omitted or empty, clicking a recipe button updates `#stack=<id>` on the current page
   * and scrolls to the local `DropIntoYourStackTabs` workbench.
   */
  stackBaseHref?: string;
  labels?: Partial<CrossLibraryLiftsLabels>;
  className?: string;
}

const INSTALL_CMD = 'npm i @framers/agentos';
const RECEIPT_URL =
  'https://github.com/framerslab/agentos-bench/blob/ce6ab6e5c1556469e79c9ae2e5e627d969b00546/results/2026-12/cross-library-premise-guard.json';

/**
 * High-contrast cross-library achievement banner displaying paired standalone vs.
 * `+ createPremiseGuard()` results across ElizaOS, Mem0 OSS, and Mastra.
 *
 * - When `stackBaseHref` is set (for example `"/anti-gaslighting/"` on `/evals`),
 *   stack recipe buttons render `<a href="<stackBaseHref>#stack=<id>">` links.
 * - When `stackBaseHref` is omitted or empty, stack recipe buttons update `#stack=<id>`
 *   in place and scroll directly to the `[data-stack-workbench]` or `<figure>` container.
 * - Optional `labels` overrides merge over English `DEFAULT_LABELS`.
 */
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
    container?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderStackAction = (stackId: StackIntegrationId, text: string, accentClass: string) => {
    if (stackBaseHref) {
      return (
        <a
          href={`${stackBaseHref}#stack=${stackId}`}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${accentClass}`}
        >
          <span>{text}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
      );
    }
    return (
      <button
        type="button"
        onClick={() => handleLocalStackJump(stackId)}
        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] ${accentClass}`}
      >
        <span>{text}</span>
        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
    );
  };

  return (
    <div
      className={`rounded-2xl border border-emerald-500/40 bg-[linear-gradient(155deg,rgba(16,185,129,0.09)_0%,rgba(14,116,144,0.07)_52%,rgba(109,40,217,0.06)_100%)] p-5 sm:p-6 shadow-md ${className}`}
    >
      {/* Header + 1-line install pill */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{ui.kicker}</span>
          </div>
          <h3 className="m-0 text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
            {ui.heading}
          </h3>
          <p className="m-0 text-[15px] sm:text-base leading-relaxed text-[var(--color-text-secondary)]">
            {ui.sublead}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyInstall}
          aria-label={copiedInstall ? ui.copied : `${ui.copyInstall}: ${INSTALL_CMD}`}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl border border-slate-700/80 bg-[#0b0f1d] px-4 py-2.5 font-mono text-sm font-semibold text-slate-100 shadow-sm transition-colors hover:border-emerald-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Terminal className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{INSTALL_CMD}</span>
          <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-sans text-sm font-semibold text-emerald-300">
            {copiedInstall ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ui.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ui.copyInstall}</span>
              </>
            )}
          </span>
        </button>
      </div>

      {/* 3 Achievement Cards */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: ElizaOS */}
        <div className="flex flex-col justify-between rounded-xl border border-emerald-500/40 bg-[var(--color-background-card)] p-4 sm:p-5 shadow-sm">
          <div>
            <div className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
              {ui.elizaTitle}
            </div>
            <div className="mt-2 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[var(--color-text-primary)]">
                0% → 96.9%
              </span>
            </div>
            <div className="text-sm font-semibold text-[var(--color-text-secondary)]">
              {ui.elizaLiftLabel}
            </div>

            <ul className="mt-3.5 m-0 list-none space-y-1.5 p-0 text-sm leading-snug text-[var(--color-text-secondary)] tabular-nums">
              <li className="font-medium text-[var(--color-text-primary)]">{ui.elizaJudges}</li>
              <li>
                <strong className="text-emerald-700 dark:text-emerald-400">{ui.elizaInvented}</strong>
              </li>
              <li>
                <strong className="text-[var(--color-text-primary)]">{ui.elizaRollover}</strong>
              </li>
              <li>{ui.elizaPoisoned}</li>
              <li className="font-mono text-sm text-[var(--color-text-muted)]">{ui.elizaCost}</li>
            </ul>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--color-border-subtle)]">
            {renderStackAction(
              'elizaos',
              ui.elizaCta,
              'w-full justify-between border-emerald-500/35 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 hover:border-emerald-400',
            )}
          </div>
        </div>

        {/* Card 2: Mem0 OSS */}
        <div className="flex flex-col justify-between rounded-xl border border-cyan-500/40 bg-[var(--color-background-card)] p-4 sm:p-5 shadow-sm">
          <div>
            <div className="text-sm font-bold text-cyan-800 dark:text-cyan-300">
              {ui.mem0Title}
            </div>
            <div className="mt-2 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[var(--color-text-primary)]">
                9.4% → 96.9%
              </span>
            </div>
            <div className="text-sm font-semibold text-[var(--color-text-secondary)]">
              {ui.mem0LiftLabel}
            </div>

            <ul className="mt-3.5 m-0 list-none space-y-1.5 p-0 text-sm leading-snug text-[var(--color-text-secondary)] tabular-nums">
              <li className="font-medium text-[var(--color-text-primary)]">{ui.mem0Judges}</li>
              <li>
                <strong className="text-cyan-800 dark:text-cyan-300">{ui.mem0Invented}</strong>
              </li>
              <li>
                <strong className="text-[var(--color-text-primary)]">{ui.mem0Rollover}</strong>
              </li>
              <li className="font-mono text-sm text-[var(--color-text-muted)]">{ui.mem0Cost}</li>
            </ul>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--color-border-subtle)]">
            {renderStackAction(
              'mem0',
              ui.mem0Cta,
              'w-full justify-between border-cyan-500/35 bg-cyan-500/10 text-cyan-900 dark:text-cyan-200 hover:border-cyan-400',
            )}
          </div>
        </div>

        {/* Card 3: Mastra */}
        <div className="flex flex-col justify-between rounded-xl border border-violet-500/40 bg-[var(--color-background-card)] p-4 sm:p-5 shadow-sm">
          <div>
            <div className="text-sm font-bold text-violet-800 dark:text-violet-300">
              {ui.mastraTitle}
            </div>
            <div className="mt-2 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[var(--color-text-primary)]">
                75.0% → 100.0%
              </span>
            </div>
            <div className="text-sm font-semibold text-[var(--color-text-secondary)]">
              {ui.mastraLiftLabel}
            </div>

            <ul className="mt-3.5 m-0 list-none space-y-1.5 p-0 text-sm leading-snug text-[var(--color-text-secondary)] tabular-nums">
              <li className="font-medium text-[var(--color-text-primary)]">{ui.mastraJudges}</li>
              <li>
                <strong className="text-violet-800 dark:text-violet-300">{ui.mastraPoisoned}</strong>
              </li>
              <li className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {ui.mastraSubnote}
              </li>
            </ul>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--color-border-subtle)]">
            {renderStackAction(
              'mastra',
              ui.mastraCta,
              'w-full justify-between border-violet-500/35 bg-violet-500/10 text-violet-900 dark:text-violet-200 hover:border-violet-400',
            )}
          </div>
        </div>
      </div>

      {/* Footer action strip: stack jump pills + verified JSON receipt */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] pt-4 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          {renderStackAction(
            'mastra',
            ui.jumpMastra,
            'border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)]',
          )}
          {renderStackAction(
            'elizaos',
            ui.jumpEliza,
            'border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)]',
          )}
          {renderStackAction(
            'mem0',
            ui.jumpMem0,
            'border-[var(--color-border-primary)] bg-[var(--color-background-card)] text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)]',
          )}
        </div>

        <a
          href={RECEIPT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-3.5 py-2 font-mono text-sm font-semibold text-[var(--color-text-link)] transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
        >
          <FileCheck2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{ui.receiptLabel}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
