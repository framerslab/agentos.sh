'use client';

import { useMemo } from 'react';
import { Check, Copy } from 'lucide-react';
import { tokenizeCode, type TokenKind } from '@/lib/code-highlight';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';

interface CodeSnippetProps {
  code: string;
  language?: string;
  filename?: string;
  title?: string;
  className?: string;
  showCopy?: boolean;
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: 'text-slate-100',
  comment: 'text-slate-400 italic',
  string: 'text-emerald-300',
  keyword: 'text-violet-300 font-medium',
  number: 'text-amber-300',
  function: 'text-cyan-300',
  property: 'text-sky-200',
  punctuation: 'text-slate-400',
};

/**
 * Lightweight, zero-bloat syntax-highlighted code surface with an accessible,
 * always-reachable copy button (visible on touch devices as well as desktop).
 * Always renders on a crisp high-contrast dark terminal surface so code stays
 * consistently legible across both light and dark site themes.
 */
export function CodeSnippet({
  code,
  language = 'typescript',
  filename,
  title,
  className = '',
  showCopy = true,
}: CodeSnippetProps) {
  const { copied, copy } = useCopyToClipboard();
  const tokens = useMemo(() => tokenizeCode(code), [code]);
  const headerLabel = filename || title || language;

  return (
    <div
      className={`overflow-hidden rounded-xl border border-white/10 bg-[#0b0d17] text-slate-100 shadow-lg shadow-black/25 ${className}`}
    >
      {(headerLabel || showCopy) && (
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/70" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" aria-hidden="true" />
            <span className="ml-2 truncate font-mono text-xs sm:text-sm text-slate-300">
              {headerLabel}
            </span>
          </div>
          {showCopy && (
            <button
              type="button"
              onClick={() => copy(code)}
              aria-label={copied ? 'Code copied' : 'Copy code'}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-200 transition-colors hover:border-violet-400/60 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
      <div className="overflow-x-auto p-4 sm:p-5">
        <pre className="m-0 font-mono text-[13.5px] sm:text-sm leading-relaxed whitespace-pre">
          <code>
            {tokens.map((tok, idx) => (
              <span key={idx} className={TOKEN_CLASSES[tok.kind]}>
                {tok.value}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
