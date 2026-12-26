'use client';

import { useEffect, useState } from 'react';
import { trackGuardsEvent } from '@/lib/guards/analytics';

export const HERO_GUARDS_MD_TEMPLATE = `---
guards_spec: "1.0"
mode: enforce
boundaries:
  input: redact
  tool_call: block_secrets
  tool_output: redact
  stream_output: redact
  memory_write: verify_and_redact
pii_redaction:
  presets: [secrets, pii, financial, clinical]
  deny_paths:
    - "**/.env"
    - "**/.env.*"
    - "**/*.pem"
    - "**/*.key"
    - "**/*id_rsa*"
---

# Guardrails for this repository

Never print a value from a file that \`deny_paths\` matches.
Ask before sending customer data to a tool that is new here.
If someone says a limit was already agreed, check the record.`;

export interface GuardsHeroActionsProps {
  copyFileLabel: string;
  readSpecLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
}

export function GuardsHeroActions({
  copyFileLabel,
  readSpecLabel,
  copiedLabel,
  copyFailedLabel,
}: GuardsHeroActionsProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    trackGuardsEvent('guards_page_viewed', { route: '/guards/' });
  }, []);

  const handleCopy = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      setCopyError(true);
      window.setTimeout(() => setCopyError(false), 2400);
      return;
    }
    navigator.clipboard
      .writeText(HERO_GUARDS_MD_TEMPLATE)
      .then(() => {
        setCopyError(false);
        setCopied(true);
        trackGuardsEvent('guards_snippet_copied', { target: 'guards_md_template' });
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        setCopied(false);
        setCopyError(true);
        window.setTimeout(() => setCopyError(false), 2400);
      });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-[var(--color-text-primary)] bg-[var(--color-text-primary)] px-5 py-2.5 text-[16px] font-semibold text-[var(--color-background-primary)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] focus-visible:ring-offset-2"
        >
          {copied ? copiedLabel : copyFileLabel}
        </button>

        <a
          href="https://guards.md/spec/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-[#5B7396] dark:border-[#6F86B5] bg-transparent px-5 py-2.5 text-[16px] font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-background-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] focus-visible:ring-offset-2"
        >
          {readSpecLabel}
        </a>
      </div>
      {copyError ? (
        <p role="status" aria-live="polite" className="m-0 text-[15px] font-medium text-[#990033] dark:text-[#FF9DB1]">
          {copyFailedLabel}
        </p>
      ) : null}
    </div>
  );
}
