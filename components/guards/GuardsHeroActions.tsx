'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, FileCode2, Play, Terminal } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { trackGuardsEvent } from '@/lib/guards/analytics';

export interface GuardsHeroActionsProps {
  stripAriaLabel: string;
  openRawLabel: string;
  tryDemoLabel: string;
  stackRecipesLabel: string;
  compareLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
  copyInstallAriaLabel: string;
}

const INSTALL_CMD = 'pnpm add @framers/agentos';

export function GuardsHeroActions({
  stripAriaLabel,
  openRawLabel,
  tryDemoLabel,
  stackRecipesLabel,
  compareLabel,
  copiedLabel,
  copyFailedLabel,
  copyInstallAriaLabel,
}: GuardsHeroActionsProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    trackGuardsEvent('guards_page_viewed', { route: '/guards/' });
  }, []);

  const flagCopyError = () => {
    setCopied(false);
    setCopyError(true);
    window.setTimeout(() => setCopyError(false), 2600);
  };

  const copyInstall = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      flagCopyError();
      return;
    }
    navigator.clipboard
      .writeText(INSTALL_CMD)
      .then(() => {
        setCopyError(false);
        setCopied(true);
        trackGuardsEvent('guards_snippet_copied', { target: 'install_cmd' });
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        flagCopyError();
      });
  };

  return (
    <div className="space-y-2">
    <HorizontalScrollStrip
      ariaLabel={stripAriaLabel}
      scrollClassName="pb-1 pr-12 sm:pr-2"
      stepPx={220}
      hideScrollbar
    >
      <div className="flex flex-nowrap items-center gap-2.5 sm:gap-3">
        <a
          href="/GUARDS.md"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#059669_0%,#0e7490_52%,#6d28d9_100%)] px-4 sm:px-5 py-2.5 text-[15px] font-semibold text-white border border-white/15 shadow-[0_4px_18px_rgba(14,116,144,0.32)] hover:brightness-110 transition-all"
        >
          <FileCode2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{openRawLabel}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={copyInstall}
          aria-label={copied ? copiedLabel : copyInstallAriaLabel}
          className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/85 dark:bg-white/[0.05] px-3.5 py-2 font-mono text-[14px] font-medium text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
        >
          <Terminal className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{INSTALL_CMD}</span>
          {copied ? (
            <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
          )}
        </button>

        <a
          href="#playground"
          className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-[15px] font-semibold text-emerald-700 dark:text-emerald-300 hover:brightness-110 transition-all"
        >
          <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{tryDemoLabel}</span>
        </a>

        <a
          href="#integrations"
          className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/85 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
        >
          <span>{stackRecipesLabel}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>

        <a
          href="#compare"
          className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/85 dark:bg-white/[0.04] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
        >
          <span>{compareLabel}</span>
        </a>
      </div>
    </HorizontalScrollStrip>
    {copyError ? (
      <p role="status" aria-live="polite" className="m-0 text-sm text-amber-600 dark:text-amber-300">
        {copyFailedLabel}
      </p>
    ) : null}
    </div>
  );
}
