'use client';

import { useCallback } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';

const INSTALL_CMD = 'npm install @framers/agentos';

/**
 * Optional label overrides for {@link HomeBottomInstallRow}.
 * When omitted, each label reads its localized value from the `installRow` namespace.
 */
export interface HomeBottomInstallRowProps {
  copyLabel?: string;
  copiedLabel?: string;
  quickstartLabel?: string;
  discordLabel?: string;
}

/**
 * Shared bottom conversion strip pairing a one-click `npm install @framers/agentos`
 * command box with primary quickstart and Discord community actions across all 8 locales.
 */
export function HomeBottomInstallRow({
  copyLabel,
  copiedLabel,
  quickstartLabel,
  discordLabel,
}: HomeBottomInstallRowProps) {
  const t = useTranslations('installRow');
  const { copied, copy } = useCopyToClipboard();
  const handleCopy = useCallback(() => {
    copy(INSTALL_CMD);
  }, [copy]);

  const resolvedCopy = copyLabel ?? t('copy');
  const resolvedCopied = copiedLabel ?? t('copied');
  const resolvedQuickstart = quickstartLabel ?? t('quickstart');
  const resolvedDiscord = discordLabel ?? t('discord');

  return (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border-primary)] pt-8">
      <div className="inline-flex items-center gap-3 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-3.5 py-2 min-h-[44px]">
        <code className="font-mono text-[15px] text-[var(--color-text-primary)]">
          {INSTALL_CMD}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? resolvedCopied : `${resolvedCopy}: ${INSTALL_CMD}`}
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-2.5 py-1 text-[14px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--ao-good)]" aria-hidden="true" />
              <span>{resolvedCopied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[var(--ao-glyph)]" aria-hidden="true" />
              <span>{resolvedCopy}</span>
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <a
          href="https://docs.agentos.sh/getting-started"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)] px-4 py-2 text-[15px] font-semibold text-[var(--ao-accent-ink)] transition-opacity duration-[120ms] hover:opacity-90"
        >
          <span>{resolvedQuickstart}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
        <a
          href="https://wilds.ai/discord"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)] hover:bg-[var(--color-background-tertiary)]"
        >
          <span>{resolvedDiscord}</span>
        </a>
      </div>
    </div>
  );
}
