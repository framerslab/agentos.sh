/**
 * Zero-dependency, linear-time O(n) syntax tokenizer for static and lightweight
 * client code blocks (homepage Forge demo, /features agency snippets, /blog,
 * /guides, /faq, /docs). Uses a character scanner rather than complex regexes
 * so it is guaranteed immune to ReDoS backtracking on arbitrary input.
 *
 * Language-aware dispatch supports JS/TS, shell, Python, and JSON/JSONC, and
 * falls back to plain uncolored text for unsupported or plain-text fences so
 * prose and non-JS languages are never mis-highlighted.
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

type LangMode = 'js' | 'shell' | 'python' | 'json' | 'jsonc' | 'plain';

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

const PYTHON_KEYWORDS = new Set([
  'def',
  'class',
  'import',
  'from',
  'return',
  'async',
  'await',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'while',
  'with',
  'as',
  'try',
  'except',
  'finally',
  'raise',
  'pass',
  'yield',
  'lambda',
  'True',
  'False',
  'None',
  'and',
  'or',
  'not',
  'is',
]);

const JSON_KEYWORDS = new Set(['true', 'false', 'null']);

function resolveLangMode(language: string): LangMode {
  const norm = language.trim().toLowerCase();
  if (
    norm === 'ts' ||
    norm === 'tsx' ||
    norm === 'typescript' ||
    norm === 'js' ||
    norm === 'jsx' ||
    norm === 'javascript' ||
    norm === 'mjs' ||
    norm === 'cjs'
  ) {
    return 'js';
  }
  if (norm === 'bash' || norm === 'sh' || norm === 'shell' || norm === 'zsh') {
    return 'shell';
  }
  if (norm === 'py' || norm === 'python') {
    return 'python';
  }
  if (norm === 'json') {
    return 'json';
  }
  if (norm === 'jsonc') {
    return 'jsonc';
  }
  return 'plain';
}

function isIdentStart(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return (
    (c >= 65 && c <= 90) ||
    (c >= 97 && c <= 122) ||
    c === 95 ||
    c === 36
  );
}

function isIdentPart(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return isIdentStart(ch) || (c >= 48 && c <= 57);
}

function isDigit(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return c >= 48 && c <= 57;
}

function isPunct(ch: string): boolean {
  return '{}()[],.:;=>+-'.includes(ch);
}

function pushToken(tokens: CodeToken[], kind: TokenKind, value: string): void {
  if (!value) return;
  const last = tokens[tokens.length - 1];
  if (last && last.kind === kind && kind === 'plain') {
    last.value += value;
  } else {
    tokens.push({ kind, value });
  }
}

/**
 * Tokenizes a code block into flat highlightable spans in guaranteed linear
 * time O(n). Plain-text and unsupported languages return a single plain token.
 */
export function tokenizeCode(code: string, language = 'typescript'): CodeToken[] {
  const mode = resolveLangMode(language);
  if (mode === 'plain') {
    return code ? [{ kind: 'plain', value: code }] : [];
  }

  const tokens: CodeToken[] = [];
  const allowHashComments = mode === 'shell' || mode === 'python';
  const allowSlashComments = mode === 'js' || mode === 'jsonc';
  const isJson = mode === 'json' || mode === 'jsonc';
  const len = code.length;
  let i = 0;

  while (i < len) {
    const ch = code[i];
    const next = i + 1 < len ? code[i + 1] : '';

    // Shell / Python line comments (`# ...`)
    if (allowHashComments && ch === '#' && (mode === 'python' || i === 0 || /\s/.test(code[i - 1]))) {
      const start = i;
      while (i < len && code[i] !== '\n') i++;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // JS/TS/JSONC line comments (`// ...`), avoiding URLs like `https://...`
    if (allowSlashComments && ch === '/' && next === '/' && (i === 0 || code[i - 1] !== ':')) {
      const start = i;
      while (i < len && code[i] !== '\n') i++;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // JS/TS/JSONC block comments (`/* ... */`)
    if (allowSlashComments && ch === '/' && next === '*') {
      const start = i;
      i += 2;
      while (i < len && !(code[i] === '*' && i + 1 < len && code[i + 1] === '/')) {
        i++;
      }
      if (i < len) i += 2;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // Quoted strings (`'...'`, `"..."`, and backticks in JS/shell)
    if (ch === '"' || (!isJson && (ch === "'" || (mode !== 'python' && ch === '`')))) {
      const quote = ch;
      const start = i;
      i += 1;
      while (i < len) {
        const cur = code[i];
        if (cur === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (cur === quote) {
          i += 1;
          break;
        }
        if (quote !== '`' && cur === '\n') {
          break;
        }
        i += 1;
      }
      let tokenKind: TokenKind = 'string';
      if (isJson) {
        let look = i;
        while (look < len && (code[look] === ' ' || code[look] === '\t')) look++;
        if (look < len && code[look] === ':') {
          tokenKind = 'property';
        }
      }
      pushToken(tokens, tokenKind, code.slice(start, i));
      continue;
    }

    // Numbers (`42`, `3.14`)
    if (isDigit(ch) && (i === 0 || !isIdentPart(code[i - 1]))) {
      const start = i;
      while (i < len && isDigit(code[i])) i++;
      if (i < len && code[i] === '.' && i + 1 < len && isDigit(code[i + 1])) {
        i++;
        while (i < len && isDigit(code[i])) i++;
      }
      pushToken(tokens, 'number', code.slice(start, i));
      continue;
    }

    // Identifiers, keywords, function calls, object properties
    if (isIdentStart(ch)) {
      const start = i;
      while (i < len && isIdentPart(code[i])) i++;
      const word = code.slice(start, i);

      let kind: TokenKind = 'plain';
      if (mode === 'js' && TS_KEYWORDS.has(word)) {
        kind = 'keyword';
      } else if (mode === 'python' && PYTHON_KEYWORDS.has(word)) {
        kind = 'keyword';
      } else if (isJson && JSON_KEYWORDS.has(word)) {
        kind = 'keyword';
      } else if (!isJson) {
        let look = i;
        while (look < len && (code[look] === ' ' || code[look] === '\t')) look++;
        if (look < len && code[look] === '(') {
          kind = 'function';
        } else if (mode === 'js' && look < len && code[look] === ':' && code[look + 1] !== '/') {
          kind = 'property';
        }
      }
      pushToken(tokens, kind, word);
      continue;
    }

    // Punctuation
    if (isPunct(ch)) {
      pushToken(tokens, 'punctuation', ch);
      i += 1;
      continue;
    }

    // Everything else (whitespace, operators)
    pushToken(tokens, 'plain', ch);
    i += 1;
  }

  return tokens;
}
