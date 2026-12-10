/**
 * Zero-dependency, single-pass linear-time O(n) syntax tokenizer for static
 * and client code blocks across AgentOS (homepage Forge demo, live-run code
 * gallery, /features, /blog, /guides, /docs). Uses an iterative character
 * scanner (with an explicit brace stack for nested JS template literals) so
 * it is immune to ReDoS and stack overflow on arbitrary input.
 */

export type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'keyword'
  | 'function'
  | 'type'
  | 'property'
  | 'number'
  | 'builtin'
  | 'operator'
  | 'command'
  | 'flag'
  | 'env'
  | 'punctuation';

export interface CodeToken {
  kind: TokenKind;
  value: string;
}

export const TOKEN_CLASSES: Record<TokenKind, string> = {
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

export function splitTokensByLine(tokens: CodeToken[]): CodeToken[][] {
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

type LangMode = 'js' | 'shell' | 'python' | 'json' | 'json5' | 'yaml' | 'sql' | 'diff' | 'plain';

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
  'do',
  'switch',
  'case',
  'break',
  'continue',
  'new',
  'try',
  'catch',
  'finally',
  'throw',
  'true',
  'false',
  'null',
  'undefined',
  'type',
  'interface',
  'enum',
  'class',
  'extends',
  'implements',
  'as',
  'default',
  'typeof',
  'keyof',
  'readonly',
  'yield',
  'this',
  'super',
  'void',
  'satisfies',
  'declare',
  'namespace',
  'delete',
]);

const REGEX_PRECEDING_KEYWORDS = new Set([
  'return',
  'case',
  'throw',
  'in',
  'of',
  'typeof',
  'void',
  'delete',
  'new',
  'yield',
  'await',
]);

const TS_BUILTINS = new Set([
  'console',
  'process',
  'Math',
  'JSON',
  'Object',
  'Array',
  'Map',
  'Set',
  'WeakMap',
  'WeakSet',
  'Promise',
  'Date',
  'Error',
  'TypeError',
  'RegExp',
  'Buffer',
  'URL',
  'Response',
  'Request',
  'fetch',
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'Number',
  'String',
  'Boolean',
  'Symbol',
  'BigInt',
]);

const TS_PRIMITIVE_TYPES = new Set([
  'string',
  'number',
  'boolean',
  'unknown',
  'any',
  'never',
  'object',
  'symbol',
  'bigint',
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
  'break',
  'continue',
]);

const PYTHON_BUILTINS = new Set([
  'print',
  'len',
  'range',
  'dict',
  'list',
  'set',
  'tuple',
  'str',
  'int',
  'float',
  'bool',
  'enumerate',
  'zip',
  'isinstance',
  'open',
  'self',
]);

const SHELL_KEYWORDS = new Set([
  'export',
  'local',
  'readonly',
  'if',
  'then',
  'else',
  'elif',
  'fi',
  'for',
  'in',
  'do',
  'done',
  'while',
  'until',
  'case',
  'esac',
  'function',
  'return',
  'exit',
  'set',
  'unset',
  'source',
  'time',
]);

const SHELL_COMMAND_FOLLOWS = new Set(['if', 'then', 'elif', 'else', 'do', 'while', 'until', 'time']);

const JSON_KEYWORDS = new Set(['true', 'false', 'null']);

const SQL_KEYWORDS = new Set([
  'SELECT',
  'FROM',
  'WHERE',
  'JOIN',
  'LEFT',
  'RIGHT',
  'INNER',
  'OUTER',
  'ON',
  'GROUP',
  'ORDER',
  'BY',
  'LIMIT',
  'OFFSET',
  'INSERT',
  'INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE',
  'CREATE',
  'TABLE',
  'VIRTUAL',
  'USING',
  'INDEX',
  'DROP',
  'ALTER',
  'AND',
  'OR',
  'NOT',
  'NULL',
  'IS',
  'AS',
  'IN',
  'EXISTS',
  'PRIMARY',
  'KEY',
  'INTEGER',
  'TEXT',
  'REAL',
  'BLOB',
  'DESC',
  'ASC',
  'DISTINCT',
  'MATCH',
]);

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
  if (norm === 'bash' || norm === 'sh' || norm === 'shell' || norm === 'zsh' || norm === 'console') {
    return 'shell';
  }
  if (norm === 'py' || norm === 'python') {
    return 'python';
  }
  if (norm === 'json') {
    return 'json';
  }
  if (norm === 'jsonc' || norm === 'json5') {
    return 'json5';
  }
  if (norm === 'yaml' || norm === 'yml') {
    return 'yaml';
  }
  if (norm === 'sql' || norm === 'sqlite') {
    return 'sql';
  }
  if (norm === 'diff' || norm === 'patch') {
    return 'diff';
  }
  return 'plain';
}

function isIdentStart(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 36;
}

function isIdentPart(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return isIdentStart(ch) || (c >= 48 && c <= 57);
}

function isDigit(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return c >= 48 && c <= 57;
}

function isHexDigit(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);
}

function isPascalType(word: string): boolean {
  if (word.length < 2) return false;
  const first = word.charCodeAt(0);
  if (first < 65 || first > 90) return false;
  for (let k = 1; k < word.length; k++) {
    const c = word.charCodeAt(k);
    if (c >= 97 && c <= 122) return true;
  }
  return false;
}

function isJsPunct(ch: string): boolean {
  return '{}()[],.;:'.includes(ch);
}

function isJsOpChar(ch: string): boolean {
  return '=+-*/%<>!&|?^~@'.includes(ch);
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

function prevNonWsToken(tokens: readonly CodeToken[]): CodeToken | undefined {
  for (let k = tokens.length - 1; k >= 0; k--) {
    const tok = tokens[k]!;
    if (tok.kind !== 'comment' && tok.value.trim() !== '') return tok;
  }
  return undefined;
}

function isLineStart(code: string, idx: number): boolean {
  let k = idx - 1;
  while (k >= 0 && (code[k] === ' ' || code[k] === '\t')) k--;
  return k < 0 || code[k] === '\n';
}

function tokenizeDiff(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const lines = code.split('\n');
  let inHunk = false;
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx]!;
    const suffix = idx < lines.length - 1 ? '\n' : '';
    let kind: TokenKind = 'plain';
    if (line.startsWith('diff ')) {
      inHunk = false;
      kind = 'function';
    } else if (line.startsWith('@@')) {
      inHunk = true;
      kind = 'keyword';
    } else if (!inHunk && (line.startsWith('+++') || line.startsWith('---') || line.startsWith('index '))) {
      kind = 'function';
    } else if (line.startsWith('+')) {
      kind = 'string';
    } else if (line.startsWith('-')) {
      kind = 'builtin';
    }
    pushToken(tokens, kind, line + suffix);
  }
  return tokens;
}

function scanShellQuoted(code: string, start: number, tokens: CodeToken[]): number {
  const len = code.length;
  const quote = code[start]!;
  let i = start + 1;
  let segStart = start;
  while (i < len) {
    const cur = code[i]!;
    if (cur === '\\' && quote !== "'" && i + 1 < len) {
      i += 2;
      continue;
    }
    if (quote === '"' && cur === '$' && i + 1 < len && (code[i + 1] === '{' || isIdentStart(code[i + 1]!))) {
      if (i > segStart) pushToken(tokens, 'string', code.slice(segStart, i));
      const varStart = i;
      i += 1;
      if (code[i] === '{') {
        while (i < len && code[i] !== '}' && code[i] !== '\n') i++;
        if (i < len && code[i] === '}') i++;
      } else {
        while (i < len && isIdentPart(code[i]!)) i++;
      }
      pushToken(tokens, 'env', code.slice(varStart, i));
      segStart = i;
      continue;
    }
    if (cur === quote) {
      i += 1;
      break;
    }
    if (quote !== '`' && cur === '\n') break;
    i += 1;
  }
  if (i > segStart) pushToken(tokens, 'string', code.slice(segStart, i));
  return i;
}

function tokenizeShell(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const len = code.length;
  let i = 0;
  let expectCommand = true;
  let lineContinued = false;
  let arithDepth = 0;
  const pendingHeredocs: Array<{ delimiter: string; stripTabs: boolean }> = [];

  while (i < len) {
    const ch = code[i]!;
    const next = i + 1 < len ? code[i + 1]! : '';

    if (ch === '\n') {
      pushToken(tokens, 'plain', '\n');
      i += 1;
      while (pendingHeredocs.length > 0 && i < len) {
        const { delimiter, stripTabs } = pendingHeredocs.shift()!;
        while (i < len) {
          const lineStart = i;
          while (i < len && code[i] !== '\n') i++;
          const lineText = code.slice(lineStart, i);
          const candidate = (stripTabs ? lineText.replace(/^\t+/, '') : lineText).replace(/\r$/, '');
          const hasNewline = i < len && code[i] === '\n';
          if (candidate === delimiter) {
            pushToken(tokens, 'keyword', lineText);
            if (hasNewline) {
              pushToken(tokens, 'plain', '\n');
              i += 1;
            }
            break;
          }
          pushToken(tokens, 'string', lineText + (hasNewline ? '\n' : ''));
          if (hasNewline) i += 1;
        }
        expectCommand = true;
        lineContinued = false;
      }
      if (!lineContinued) expectCommand = true;
      lineContinued = false;
      continue;
    }

    if (ch === ' ' || ch === '\t' || ch === '\r') {
      const start = i;
      while (i < len && (code[i] === ' ' || code[i] === '\t' || code[i] === '\r')) i++;
      pushToken(tokens, 'plain', code.slice(start, i));
      continue;
    }

    // Comments (`# ...`)
    if (ch === '#' && (i === 0 || /\s/.test(code[i - 1]!))) {
      const start = i;
      while (i < len && code[i] !== '\n') i++;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // Line continuation `\` at EOL
    if (ch === '\\' && (next === '\n' || next === '\r' || i + 1 === len)) {
      pushToken(tokens, 'operator', '\\');
      lineContinued = true;
      i += 1;
      continue;
    }

    // Arithmetic expansion `$(( ... ))` so bitwise shift `<<` inside it never starts a heredoc
    if (ch === '$' && next === '(' && code[i + 2] === '(') {
      arithDepth += 1;
      pushToken(tokens, 'operator', '$((');
      i += 3;
      expectCommand = false;
      continue;
    }
    if (arithDepth > 0 && ch === ')' && next === ')') {
      arithDepth -= 1;
      pushToken(tokens, 'operator', '))');
      i += 2;
      continue;
    }

    // Here-string (`<<<`) must be matched before heredoc (`<<`)
    if (ch === '<' && next === '<' && code[i + 2] === '<') {
      pushToken(tokens, 'operator', '<<<');
      i += 3;
      continue;
    }

    // Here-document (`<<EOF`, `<<'EOF'`, `<<-EOF`), never inside arithmetic expansion
    if (arithDepth === 0 && ch === '<' && next === '<') {
      let opEnd = i + 2;
      const stripTabs = code[opEnd] === '-';
      if (stripTabs) opEnd += 1;
      pushToken(tokens, 'operator', code.slice(i, opEnd));
      i = opEnd;
      const wsStart = i;
      while (i < len && (code[i] === ' ' || code[i] === '\t')) i++;
      if (i > wsStart) pushToken(tokens, 'plain', code.slice(wsStart, i));
      if (i < len && code[i] !== '\n') {
        const dStart = i;
        let delimiter = '';
        if (code[i] === "'" || code[i] === '"') {
          const q = code[i]!;
          i += 1;
          const innerStart = i;
          while (i < len && code[i] !== q && code[i] !== '\n') i++;
          delimiter = code.slice(innerStart, i);
          if (i < len && code[i] === q) i += 1;
        } else {
          while (i < len && !/[\s;|&><]/.test(code[i]!)) i++;
          delimiter = code.slice(dStart, i).replace(/^\\/, '');
        }
        pushToken(tokens, 'keyword', code.slice(dStart, i));
        if (delimiter) pendingHeredocs.push({ delimiter, stripTabs });
      }
      expectCommand = false;
      continue;
    }

    // Shell operators (`&&`, `||`, `>>`, `|`, `;`, `>`, `<`)
    if ((ch === '&' && next === '&') || (ch === '|' && next === '|') || (ch === '>' && next === '>')) {
      pushToken(tokens, 'operator', ch + next);
      if (ch !== '>') expectCommand = true;
      i += 2;
      continue;
    }
    if (ch === '|' || ch === ';' || ch === '&' || ch === '>' || ch === '<') {
      pushToken(tokens, 'operator', ch);
      if (ch === '|' || ch === ';' || ch === '&') expectCommand = true;
      i += 1;
      continue;
    }

    // Quoted strings (double-quoted strings highlight unescaped `$VAR` / `${VAR}`)
    if (ch === '"' || ch === "'" || ch === '`') {
      i = scanShellQuoted(code, i, tokens);
      expectCommand = false;
      continue;
    }

    // Environment variable expansion (`$VAR`, `${VAR}`)
    if (ch === '$' && (next === '{' || isIdentStart(next))) {
      const start = i;
      i += 1;
      if (code[i] === '{') {
        while (i < len && code[i] !== '}' && code[i] !== '\n') i++;
        if (i < len && code[i] === '}') i++;
      } else {
        while (i < len && isIdentPart(code[i]!)) i++;
      }
      pushToken(tokens, 'env', code.slice(start, i));
      expectCommand = false;
      continue;
    }

    // CLI flags (`--reader-router`, `-f`) when starting a word
    if (ch === '-' && (i === 0 || /\s/.test(code[i - 1]!)) && next && !/\s/.test(next)) {
      const start = i;
      while (i < len && !/[\s=;|&><"'`()[\]{}]/.test(code[i]!)) i++;
      pushToken(tokens, 'flag', code.slice(start, i));
      expectCommand = false;
      continue;
    }

    // Standalone numeric argument (never digits embedded in gpt-4o / dates / paths)
    if (isDigit(ch) && (i === 0 || /[\s=]/.test(code[i - 1]!))) {
      const start = i;
      let j = i;
      while (j < len && isDigit(code[j]!)) j++;
      if (j < len && code[j] === '.' && j + 1 < len && isDigit(code[j + 1]!)) {
        j++;
        while (j < len && isDigit(code[j]!)) j++;
      }
      const after = j < len ? code[j]! : '';
      if (after === '' || /[\s;|&)]/.test(after)) {
        pushToken(tokens, 'number', code.slice(start, j));
        i = j;
        expectCommand = false;
        continue;
      }
    }

    // ENV assignment (`OPENAI_API_KEY=...` or `NODE_OPTIONS="..." node ...`)
    if (isIdentStart(ch) && (i === 0 || /[\s;&|]/.test(code[i - 1]!))) {
      let j = i;
      while (j < len && isIdentPart(code[j]!)) j++;
      if (j < len && code[j] === '=') {
        pushToken(tokens, 'env', code.slice(i, j));
        pushToken(tokens, 'operator', '=');
        i = j + 1;
        if (i < len && (code[i] === '"' || code[i] === "'")) {
          i = scanShellQuoted(code, i, tokens);
        } else if (i < len && !/\s/.test(code[i]!)) {
          const valStart = i;
          while (i < len && !/[\s;|&]/.test(code[i]!)) i++;
          pushToken(tokens, 'string', code.slice(valStart, i));
        }
        continue;
      }
    }

    // Bare word (command, keyword, URL, path, or argument)
    const start = i;
    while (i < len && !/[\s;|&><"'`()[\]{}=]/.test(code[i]!)) i++;
    if (i === start) {
      pushToken(tokens, ch === '=' ? 'operator' : 'punctuation', ch);
      i += 1;
      continue;
    }
    const word = code.slice(start, i);
    if (expectCommand) {
      if (word === '$' && (i === len || code[i] === ' ' || code[i] === '\t')) {
        pushToken(tokens, 'punctuation', word);
        expectCommand = true;
      } else if (SHELL_KEYWORDS.has(word)) {
        pushToken(tokens, 'keyword', word);
        expectCommand = SHELL_COMMAND_FOLLOWS.has(word);
      } else if (word === '!') {
        pushToken(tokens, 'operator', word);
        expectCommand = true;
      } else {
        pushToken(tokens, 'command', word);
        expectCommand = false;
      }
    } else if (word.startsWith('https://') || word.startsWith('http://')) {
      pushToken(tokens, 'string', word);
    } else if (word.startsWith('@') || word.startsWith('./') || word.startsWith('../') || word.startsWith('/')) {
      pushToken(tokens, 'property', word);
    } else {
      pushToken(tokens, 'plain', word);
    }
  }

  return tokens;
}

function classifyYamlScalar(tokens: CodeToken[], raw: string): void {
  if (!raw) return;
  const leadLen = raw.length - raw.trimStart().length;
  if (leadLen > 0) pushToken(tokens, 'plain', raw.slice(0, leadLen));
  const afterLead = raw.slice(leadLen);
  if (!afterLead) return;

  if (afterLead.startsWith('#')) {
    pushToken(tokens, 'comment', afterLead);
    return;
  }

  // Split trailing inline comment (` # ...`) outside quoted scalars (only quotes at start of scalar)
  let commentAt = -1;
  let inQuote: string | null = afterLead[0] === '"' || afterLead[0] === "'" ? afterLead[0]! : null;
  for (let k = inQuote ? 1 : 0; k < afterLead.length; k++) {
    const c = afterLead[k]!;
    if (inQuote) {
      if (c === '\\' && inQuote === '"' && k + 1 < afterLead.length) {
        k += 1;
      } else if (c === inQuote) {
        inQuote = null;
      }
    } else if (c === '#' && k > 0 && /\s/.test(afterLead[k - 1]!)) {
      commentAt = k;
      break;
    }
  }

  const valPart = commentAt >= 0 ? afterLead.slice(0, commentAt) : afterLead;
  const commentPart = commentAt >= 0 ? afterLead.slice(commentAt) : '';
  const trimmedVal = valPart.trimEnd();
  const trailingWs = valPart.slice(trimmedVal.length);

  if (trimmedVal === 'true' || trimmedVal === 'false' || trimmedVal === 'null' || trimmedVal === '~') {
    pushToken(tokens, 'keyword', trimmedVal);
  } else if (/^-?(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?)$/.test(trimmedVal)) {
    pushToken(tokens, 'number', trimmedVal);
  } else if (trimmedVal) {
    pushToken(tokens, 'string', trimmedVal);
  }
  if (trailingWs) pushToken(tokens, 'plain', trailingWs);
  if (commentPart) pushToken(tokens, 'comment', commentPart);
}

function tokenizeYaml(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const lines = code.split('\n');
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx]!;
    const suffix = idx < lines.length - 1 ? '\n' : '';
    const trimmed = line.trimStart();
    const indentLen = line.length - trimmed.length;
    if (indentLen > 0) pushToken(tokens, 'plain', line.slice(0, indentLen));

    if (trimmed.startsWith('#')) {
      pushToken(tokens, 'comment', trimmed + suffix);
      continue;
    }

    let rest = trimmed;
    if (rest.startsWith('- ')) {
      pushToken(tokens, 'operator', '-');
      pushToken(tokens, 'plain', ' ');
      rest = rest.slice(2);
    }

    // YAML mapping keys must be followed by `: ` or `:` at end-of-line (never `https://`)
    const mapping = /^([^:'"#\n]+?):(?=[ \t\r]|$)/.exec(rest);
    if (mapping) {
      const key = mapping[1]!;
      pushToken(tokens, 'property', key);
      pushToken(tokens, 'punctuation', ':');
      classifyYamlScalar(tokens, rest.slice(key.length + 1));
      if (suffix) pushToken(tokens, 'plain', suffix);
      continue;
    }

    classifyYamlScalar(tokens, rest);
    if (suffix) pushToken(tokens, 'plain', suffix);
  }
  return tokens;
}

/**
 * Single-pass iterative JS/TS tokenizer using an explicit brace-depth stack
 * for nested template literals (`templateBraceStack`), avoiding recursion.
 */
function tokenizeJs(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const len = code.length;
  let i = 0;
  // Each entry tracks nested `{` depth inside an active `${ ... }` interpolation.
  const templateBraceStack: number[] = [];
  // High-water mark preventing repeated failed regex scans on the same line (guarantees O(n)).
  let failedRegexLineEnd = -1;

  const scanTemplateChunk = () => {
    const chunkStart = i;
    while (i < len) {
      const cur = code[i]!;
      if (cur === '\\' && i + 1 < len) {
        i += 2;
        continue;
      }
      if (cur === '$' && i + 1 < len && code[i + 1] === '{') {
        if (i > chunkStart) pushToken(tokens, 'string', code.slice(chunkStart, i));
        pushToken(tokens, 'operator', '${');
        i += 2;
        templateBraceStack.push(0);
        return;
      }
      if (cur === '`') {
        i += 1;
        pushToken(tokens, 'string', code.slice(chunkStart, i));
        return;
      }
      i += 1;
    }
    if (i > chunkStart) pushToken(tokens, 'string', code.slice(chunkStart, i));
  };

  while (i < len) {
    const ch = code[i]!;
    const next = i + 1 < len ? code[i + 1]! : '';

    // Line comments (`// ...`), avoiding URLs like `https://...`
    if (ch === '/' && next === '/' && (i === 0 || code[i - 1] !== ':')) {
      const start = i;
      while (i < len && code[i] !== '\n') i++;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // Block comments (`/* ... */`)
    if (ch === '/' && next === '*') {
      const start = i;
      i += 2;
      while (i < len && !(code[i] === '*' && i + 1 < len && code[i + 1] === '/')) i++;
      if (i < len) i += 2;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // Regex literals (`/pattern/flags`) when `/` cannot be division or JSX tag (`</tag>`, `/>`)
    if (ch === '/' && next !== '/' && next !== '*' && next !== '>' && i >= failedRegexLineEnd) {
      const prev = prevNonWsToken(tokens);
      const canBeRegex =
        !prev ||
        (prev.kind === 'operator' && prev.value !== '<') ||
        (prev.kind === 'punctuation' && prev.value !== ')' && prev.value !== ']' && prev.value !== '}') ||
        (prev.kind === 'keyword' && REGEX_PRECEDING_KEYWORDS.has(prev.value));
      if (canBeRegex) {
        let j = i + 1;
        let inClass = false;
        let closed = false;
        while (j < len && code[j] !== '\n') {
          const c = code[j]!;
          if (c === '\\' && j + 1 < len && code[j + 1] !== '\n') {
            j += 2;
            continue;
          }
          if (c === '[') inClass = true;
          else if (c === ']') inClass = false;
          else if (c === '/' && !inClass) {
            j += 1;
            while (j < len && /[a-z]/i.test(code[j]!)) j++;
            closed = true;
            break;
          }
          j += 1;
        }
        if (closed) {
          pushToken(tokens, 'string', code.slice(i, j));
          i = j;
          continue;
        }
        failedRegexLineEnd = j;
      }
    }

    // Single and double quoted strings
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const start = i;
      i += 1;
      while (i < len) {
        const cur = code[i]!;
        if (cur === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (cur === quote) {
          i += 1;
          break;
        }
        if (cur === '\n') break;
        i += 1;
      }
      pushToken(tokens, 'string', code.slice(start, i));
      continue;
    }

    // Template literals (`` `...${expr}...` ``) — iterative, supports arbitrary nesting
    if (ch === '`') {
      const openIdx = i;
      i += 1;
      // Include opening backtick in the first string chunk
      let chunkStart = openIdx;
      while (i < len) {
        const cur = code[i]!;
        if (cur === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (cur === '$' && i + 1 < len && code[i + 1] === '{') {
          pushToken(tokens, 'string', code.slice(chunkStart, i));
          pushToken(tokens, 'operator', '${');
          i += 2;
          templateBraceStack.push(0);
          chunkStart = i;
          break;
        }
        if (cur === '`') {
          i += 1;
          pushToken(tokens, 'string', code.slice(chunkStart, i));
          chunkStart = i;
          break;
        }
        i += 1;
      }
      if (i > chunkStart) pushToken(tokens, 'string', code.slice(chunkStart, i));
      continue;
    }

    // Brace tracking for active template literal interpolations
    if (ch === '{' && templateBraceStack.length > 0) {
      templateBraceStack[templateBraceStack.length - 1]! += 1;
      pushToken(tokens, 'punctuation', '{');
      i += 1;
      continue;
    }
    if (ch === '}' && templateBraceStack.length > 0) {
      const depth = templateBraceStack[templateBraceStack.length - 1]!;
      if (depth === 0) {
        templateBraceStack.pop();
        pushToken(tokens, 'operator', '}');
        i += 1;
        scanTemplateChunk();
        continue;
      }
      templateBraceStack[templateBraceStack.length - 1] = depth - 1;
      pushToken(tokens, 'punctuation', '}');
      i += 1;
      continue;
    }

    // Numbers (`42`, `3.14`, `0xff`, `1_000`)
    if (isDigit(ch) && (i === 0 || !isIdentPart(code[i - 1]!))) {
      const start = i;
      if (ch === '0' && (next === 'x' || next === 'X')) {
        i += 2;
        while (i < len && (isHexDigit(code[i]!) || code[i] === '_')) i++;
      } else {
        while (i < len && (isDigit(code[i]!) || code[i] === '_')) i++;
        if (i < len && code[i] === '.' && i + 1 < len && isDigit(code[i + 1]!)) {
          i++;
          while (i < len && (isDigit(code[i]!) || code[i] === '_')) i++;
        }
        if (i < len && (code[i] === 'e' || code[i] === 'E')) {
          let exp = i + 1;
          if (exp < len && (code[exp] === '+' || code[exp] === '-')) exp++;
          if (exp < len && isDigit(code[exp]!)) {
            i = exp;
            while (i < len && (isDigit(code[i]!) || code[i] === '_')) i++;
          }
        }
      }
      pushToken(tokens, 'number', code.slice(start, i));
      continue;
    }

    // Identifiers, keywords, builtins, constructors/types, functions, properties
    if (isIdentStart(ch)) {
      const start = i;
      while (i < len && isIdentPart(code[i]!)) i++;
      const word = code.slice(start, i);
      const prev = prevNonWsToken(tokens);
      const afterDot = prev?.value === '.' || prev?.value === '?.';

      let look = i;
      while (look < len && (code[look] === ' ' || code[look] === '\t')) look++;
      const beforeParen = look < len && code[look] === '(';
      const beforeColon = look < len && code[look] === ':' && code[look + 1] !== '/' && code[look + 1] !== ':';

      let kind: TokenKind = 'plain';
      if (!afterDot && TS_KEYWORDS.has(word)) {
        kind = 'keyword';
      } else if (!afterDot && TS_BUILTINS.has(word)) {
        kind = 'builtin';
      } else if (prev?.value === 'new' && isPascalType(word)) {
        kind = 'type';
      } else if (beforeParen) {
        kind = 'function';
      } else if (afterDot) {
        kind = 'property';
      } else if (
        beforeColon &&
        prev?.value !== '?' &&
        prev?.value !== 'const' &&
        prev?.value !== 'let' &&
        prev?.value !== 'var'
      ) {
        kind = 'property';
      } else if (
        TS_PRIMITIVE_TYPES.has(word) &&
        prev &&
        (prev.value === ':' ||
          prev.value === '<' ||
          prev.value === '|' ||
          prev.value === '&' ||
          prev.value === ',' ||
          prev.value === 'as')
      ) {
        kind = 'type';
      } else if (isPascalType(word)) {
        kind = 'type';
      }
      pushToken(tokens, kind, word);
      continue;
    }

    // Multi-char operators
    if (ch === '.' && next === '.' && i + 2 < len && code[i + 2] === '.') {
      pushToken(tokens, 'operator', '...');
      i += 3;
      continue;
    }
    if ((ch === '=' || ch === '!') && next === '=' && i + 2 < len && code[i + 2] === '=') {
      pushToken(tokens, 'operator', code.slice(i, i + 3));
      i += 3;
      continue;
    }
    if (
      (ch === '=' && (next === '>' || next === '=')) ||
      (ch === '!' && next === '=') ||
      (ch === '?' && (next === '?' || next === '.')) ||
      (ch === '&' && next === '&') ||
      (ch === '|' && next === '|') ||
      ((ch === '<' || ch === '>' || ch === '+' || ch === '-') && next === '=')
    ) {
      pushToken(tokens, 'operator', ch + next);
      i += 2;
      continue;
    }

    if (isJsOpChar(ch)) {
      pushToken(tokens, 'operator', ch);
      i += 1;
      continue;
    }

    if (isJsPunct(ch)) {
      pushToken(tokens, 'punctuation', ch);
      i += 1;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    i += 1;
  }

  return tokens;
}

/**
 * Tokenizes a code block into flat highlightable spans in guaranteed linear
 * time O(n). Plain-text and unsupported languages return a single plain token.
 */
export function tokenizeCode(code: string, language = 'typescript'): CodeToken[] {
  const mode = resolveLangMode(language);
  if (!code) return [];
  if (mode === 'plain') {
    return [{ kind: 'plain', value: code }];
  }
  if (mode === 'js') {
    return tokenizeJs(code);
  }
  if (mode === 'shell') {
    return tokenizeShell(code);
  }
  if (mode === 'yaml') {
    return tokenizeYaml(code);
  }
  if (mode === 'diff') {
    return tokenizeDiff(code);
  }

  // Python, JSON/JSON5/JSONC, SQL scanner
  const tokens: CodeToken[] = [];
  const isJson = mode === 'json' || mode === 'json5';
  const allowHashComments = mode === 'python';
  const allowSlashComments = mode === 'json5' || mode === 'sql';
  const len = code.length;
  let i = 0;

  while (i < len) {
    const ch = code[i]!;
    const next = i + 1 < len ? code[i + 1]! : '';

    // Python `#` comments
    if (allowHashComments && ch === '#') {
      const start = i;
      while (i < len && code[i] !== '\n') i++;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // SQL `--` comments
    if (mode === 'sql' && ch === '-' && next === '-') {
      const start = i;
      while (i < len && code[i] !== '\n') i++;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // JSON5/JSONC `//` line comments
    if (mode === 'json5' && ch === '/' && next === '/' && (i === 0 || code[i - 1] !== ':')) {
      const start = i;
      while (i < len && code[i] !== '\n') i++;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // Block comments (`/* ... */`)
    if (allowSlashComments && ch === '/' && next === '*') {
      const start = i;
      i += 2;
      while (i < len && !(code[i] === '*' && i + 1 < len && code[i + 1] === '/')) i++;
      if (i < len) i += 2;
      pushToken(tokens, 'comment', code.slice(start, i));
      continue;
    }

    // Python decorators (`@dataclass`) only at start of line (never matrix multiply `a @b`)
    if (mode === 'python' && ch === '@' && isIdentStart(next) && isLineStart(code, i)) {
      const start = i;
      i += 1;
      while (i < len && (isIdentPart(code[i]!) || code[i] === '.')) i++;
      pushToken(tokens, 'function', code.slice(start, i));
      continue;
    }

    // Python triple-quoted strings (`"""..."""` or `'''...'''`)
    if (mode === 'python' && (ch === '"' || ch === "'") && next === ch && i + 2 < len && code[i + 2] === ch) {
      const quote = ch;
      const start = i;
      i += 3;
      while (i < len) {
        if (code[i] === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (code[i] === quote && i + 2 < len && code[i + 1] === quote && code[i + 2] === quote) {
          i += 3;
          break;
        }
        i += 1;
      }
      pushToken(tokens, 'string', code.slice(start, i));
      continue;
    }

    // Quoted strings (SQL single and double quotes escape by doubling `''` / `""`, not `\`)
    if (ch === '"' || (mode !== 'json' && ch === "'")) {
      const quote = ch;
      const start = i;
      i += 1;
      while (i < len) {
        const cur = code[i]!;
        if (mode === 'sql') {
          if (cur === quote && i + 1 < len && code[i + 1] === quote) {
            i += 2;
            continue;
          }
          if (cur === quote) {
            i += 1;
            break;
          }
          i += 1;
          continue;
        }
        if (cur === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (cur === quote) {
          i += 1;
          break;
        }
        if (cur === '\n') break;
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

    // Numbers (including hex `0x...` for JSON5 and Python)
    if (isDigit(ch) && (i === 0 || !isIdentPart(code[i - 1]!))) {
      const start = i;
      if ((mode === 'json5' || mode === 'python') && ch === '0' && (next === 'x' || next === 'X')) {
        i += 2;
        while (i < len && (isHexDigit(code[i]!) || code[i] === '_')) i++;
      } else {
        while (i < len && isDigit(code[i]!)) i++;
        if (i < len && code[i] === '.' && i + 1 < len && isDigit(code[i + 1]!)) {
          i++;
          while (i < len && isDigit(code[i]!)) i++;
        }
        if (i < len && (code[i] === 'e' || code[i] === 'E')) {
          let exp = i + 1;
          if (exp < len && (code[exp] === '+' || code[exp] === '-')) exp++;
          if (exp < len && isDigit(code[exp]!)) {
            i = exp;
            while (i < len && isDigit(code[i]!)) i++;
          }
        }
      }
      pushToken(tokens, 'number', code.slice(start, i));
      continue;
    }

    // Identifiers & keywords
    if (isIdentStart(ch)) {
      const start = i;
      while (i < len && isIdentPart(code[i]!)) i++;
      const word = code.slice(start, i);

      let look = i;
      while (look < len && (code[look] === ' ' || code[look] === '\t')) look++;
      const beforeParen = look < len && code[look] === '(';
      const beforeColon = look < len && code[look] === ':';

      let kind: TokenKind = 'plain';
      if (mode === 'python') {
        if (PYTHON_KEYWORDS.has(word)) kind = 'keyword';
        else if (PYTHON_BUILTINS.has(word)) kind = 'builtin';
        else if (beforeParen) kind = 'function';
        else if (isPascalType(word)) kind = 'type';
      } else if (isJson) {
        if (mode === 'json5' && beforeColon) kind = 'property';
        else if (JSON_KEYWORDS.has(word)) kind = 'keyword';
      } else if (mode === 'sql') {
        if (SQL_KEYWORDS.has(word.toUpperCase())) kind = 'keyword';
        else if (beforeParen) kind = 'function';
      }
      pushToken(tokens, kind, word);
      continue;
    }

    // Python floor division (`//`) & operators
    if (mode === 'python' && ch === '/' && next === '/') {
      pushToken(tokens, 'operator', '//');
      i += 2;
      continue;
    }
    if (isJsOpChar(ch)) {
      pushToken(tokens, 'operator', ch);
      i += 1;
      continue;
    }
    if (isJsPunct(ch)) {
      pushToken(tokens, 'punctuation', ch);
      i += 1;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    i += 1;
  }

  return tokens;
}
