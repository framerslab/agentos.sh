'use client';

import { useMemo } from 'react';
import { Check, Copy } from 'lucide-react';
import { splitTokensByLine, TOKEN_CLASSES, tokenizeCode } from '@/lib/code-highlight';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';

interface CodeSnippetProps {
  code: string;
  language?: string;
  filename?: string;
  title?: string;
  className?: string;
  showCopy?: boolean;
  showLineNumbers?: boolean;
}

/**
 * Lightweight, zero-bloat WCAG AAA syntax-highlighted code surface with an
 * accessible, always-reachable copy button. Switches surfaces and token
 * palettes cleanly with the active light or dark theme from first SSR paint.
 */
export function CodeSnippet({
  code,
  language = 'typescript',
  filename,
  title,
  className = '',
  showCopy = true,
  showLineNumbers,
}: CodeSnippetProps) {
  const { copied, copy } = useCopyToClipboard();
  const lines = useMemo(() => splitTokensByLine(tokenizeCode(code, language)), [code, language]);
  const withLineNumbers = showLineNumbers ?? lines.length > 5;
  const headerLabel = filename || title || language;

  return (
    <div
      className={`syntax-theme overflow-hidden rounded-xl border border-slate-300/90 bg-[#f8fafc] text-[#0f172a] shadow-sm dark:border-white/15 dark:bg-[#0b0f1d] dark:text-slate-100 dark:shadow-lg dark:shadow-black/25 ${className}`}
    >
      {(headerLabel || showCopy) && (
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/90 bg-[#eef2f6] px-4 py-2.5 dark:border-white/10 dark:bg-[#11172b]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" aria-hidden="true" />
            <span className="ml-2 truncate font-mono text-sm font-medium text-slate-800 dark:text-slate-200">
              {headerLabel}
            </span>
          </div>
          {showCopy && (
            <button
              type="button"
              onClick={() => copy(code)}
              aria-label={copied ? 'Code copied' : 'Copy code'}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 transition-colors hover:border-cyan-700 hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-100 dark:hover:border-cyan-400/60 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:ring-cyan-400"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
      <div
        tabIndex={0}
        role="region"
        aria-label={`${headerLabel} code block`}
        className="overflow-x-auto p-4 sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-700 dark:focus-visible:ring-cyan-400"
      >
        <pre className="m-0 font-mono text-[14px] leading-[1.65] whitespace-pre">
          <code>
            {lines.map((lineTokens, lineIdx) => (
              <span
                key={lineIdx}
                data-line={withLineNumbers ? String(lineIdx + 1) : undefined}
                className={withLineNumbers ? 'code-line-num' : undefined}
              >
                {lineTokens.map((tok, tokIdx) => (
                  <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                    {tok.value}
                  </span>
                ))}
                {lineIdx < lines.length - 1 ? '\n' : null}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
