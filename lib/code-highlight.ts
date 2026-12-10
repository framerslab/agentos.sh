/**
 * Zero-dependency TypeScript/JavaScript/Bash syntax tokenizer for static and
 * lightweight client code blocks (homepage Forge demo, /features agency snippets,
 * /faq, /docs). Avoids pulling 180+ KiB of react-syntax-highlighter onto landing
 * pages while keeping crisp, accessible syntax highlighting.
 */

export type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'keyword'
  | 'number'
  | 'function'
  | 'property'
  | 'punctuation';

export interface CodeToken {
  kind: TokenKind;
  value: string;
}

const TS_KEYWORDS = new Set([
  'import',
  'export',
  'from',
  'const',
  'let',
  'var',
  'function',
  'async',
  'await',
  'return',
  'if',
  'else',
  'for',
  'of',
  'in',
  'while',
  'new',
  'try',
  'catch',
  'throw',
  'true',
  'false',
  'null',
  'undefined',
  'type',
  'interface',
  'as',
  'default',
]);

const TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:\\[\s\S]|[^`])*`|'(?:\\.|[^'\n])*'|"(?:\\.|[^"\n])*"|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b(?=\s*\()|\b[A-Za-z_$][\w$]*\b(?=\s*:)|\b[A-Za-z_$][\w$]*\b|[{}()[\].,:;=>+-])/g;

/**
 * Tokenizes a TypeScript/JavaScript/shell code block into flat highlightable spans.
 */
export function tokenizeCode(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let lastIndex = 0;

  for (const match of code.matchAll(TOKEN_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ kind: 'plain', value: code.slice(lastIndex, idx) });
    }
    const raw = match[0];
    let kind: TokenKind = 'plain';

    if (raw.startsWith('//') || raw.startsWith('/*')) {
      kind = 'comment';
    } else if (raw.startsWith("'") || raw.startsWith('"') || raw.startsWith('`')) {
      kind = 'string';
    } else if (/^\d/.test(raw)) {
      kind = 'number';
    } else if (/^[{}()[\].,:;=>+-]$/.test(raw)) {
      kind = 'punctuation';
    } else if (TS_KEYWORDS.has(raw)) {
      kind = 'keyword';
    } else {
      const nextSlice = code.slice(idx + raw.length);
      if (/^\s*\(/.test(nextSlice)) {
        kind = 'function';
      } else if (/^\s*:/.test(nextSlice)) {
        kind = 'property';
      }
    }

    tokens.push({ kind, value: raw });
    lastIndex = idx + raw.length;
  }

  if (lastIndex < code.length) {
    tokens.push({ kind: 'plain', value: code.slice(lastIndex) });
  }

  return tokens;
}
