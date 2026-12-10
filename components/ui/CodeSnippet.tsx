'use client';

import { useMemo } from 'react';
import { Check, Copy } from 'lucide-react';
import { tokenizeCode, type CodeToken, type TokenKind } from '@/lib/code-highlight';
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

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: 'syn-plain',
  comment: 'syn-comment',
  string: 'syn-string',
  keyword: 'syn-keyword',
  function: 'syn-function',
  type: 'syn-type',
  property: 'syn-property',
  number: 'syn-number',
  builtin: 'syn-builtin',
  operator: 'syn-operator',
  command: 'syn-command',
  flag: 'syn-flag',
  env: 'syn-env',
  punctuation: 'syn-punctuation',
};

function splitTokensByLine(tokens: CodeToken[]): CodeToken[][] {
  const lines: CodeToken[][] = [[]];
  for (const tok of tokens) {
    if (!tok.value.includes('\n')) {
      lines[lines.length - 1]!.push(tok);
      continue;
    }
    const parts = tok.value.split('\n');
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) lines.push([]);
      if (parts[i]) lines[lines.length - 1]!.push({ kind: tok.kind, value: parts[i]! });
    }
  }
  return lines;
}

/**
 * Lightweight, zero-bloat WCAG AAA syntax-highlighted code surface with an
 * accessible, always-reachable copy button. Renders on a crisp high-contrast
 * dark IDE surface so code stays consistently vivid across light and dark themes.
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
      className={`syntax-dark overflow-hidden rounded-xl border border-white/15 bg-[#0b0f1d] text-slate-100 shadow-lg shadow-black/25 ${className}`}
    >
      {(headerLabel || showCopy) && (
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#11172b] px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" aria-hidden="true" />
            <span className="ml-2 truncate font-mono text-sm text-slate-200">
              {headerLabel}
            </span>
          </div>
          {showCopy && (
            <button
              type="button"
              onClick={() => copy(code)}
              aria-label={copied ? 'Code copied' : 'Copy code'}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-medium text-slate-100 transition-colors hover:border-cyan-400/60 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-200" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
      <div className="overflow-x-auto p-4 sm:p-5">
        <pre className="m-0 font-mono text-[14px] leading-[1.65] whitespace-pre">
          <code>
            {lines.map((lineTokens, lineIdx) => (
              <span key={lineIdx} className="block min-h-[1.65em]">
                {withLineNumbers && (
                  <span
                    aria-hidden="true"
                    className="inline-block w-9 pr-4 text-right select-none tabular-nums text-slate-500"
                  >
                    {lineIdx + 1}
                  </span>
                )}
                {lineTokens.map((tok, tokIdx) => (
                  <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                    {tok.value}
                  </span>
                ))}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
