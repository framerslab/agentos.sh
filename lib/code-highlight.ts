/**
 * Zero-dependency, linear-time O(n) syntax tokenizer for static and client
 * code blocks across AgentOS (homepage Forge demo, live-run code gallery,
 * /features, /blog, /guides, /docs). Uses a single-pass character scanner
 * rather than backtracking regexes so it is guaranteed immune to ReDoS.
 *
 * Supports TypeScript/JavaScript (including template-literal `${...}`
 * interpolation), Bash/Shell (commands, flags, env vars, pipes — without
 * falsely coloring digits inside model IDs or dates), Python, JSON/JSONC/JSON5,
 * YAML, SQL, and Diff, while leaving plain text uncolored.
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
  'case',
  'esac',
  'function',
  'return',
  'exit',
  'set',
  'unset',
  'source',
]);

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

function isPascalType(word: string): boolean {
  if (word.length < 2) return false;
  const first = word.charCodeAt(0);
  if (first < 65 || first > 90) return false;
  // Require at least one lowercase letter so ALL_CAPS_CONSTANTS stay plain/env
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
  return '=+-*/%<>!&|?^~'.includes(ch);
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
    if (tokens[k]!.value.trim() !== '') return tokens[k];
  }
  return undefined;
}

function tokenizeDiff(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const lines = code.split('\n');
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx]!;
    const suffix = idx < lines.length - 1 ? '\n' : '';
    let kind: TokenKind = 'plain';
    if (line.startsWith('@@')) kind = 'keyword';
    else if (line.startsWith('diff ') || line.startsWith('+++') || line.startsWith('---') || line.startsWith('index ')) {
      kind = 'function';
    } else if (line.startsWith('+')) kind = 'string';
    else if (line.startsWith('-')) kind = 'builtin';
    pushToken(tokens, kind, line + suffix);
  }
  return tokens;
}

function tokenizeShell(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const len = code.length;
  let i = 0;
  let expectCommand = true;
  let lineContinued = false;

  while (i < len) {
    const ch = code[i]!;
    const next = i + 1 < len ? code[i + 1]! : '';

    if (ch === '\n') {
      pushToken(tokens, 'plain', '\n');
      if (!lineContinued) expectCommand = true;
      lineContinued = false;
      i += 1;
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

    // Shell operators (`&&`, `||`, `>>`, `|`, `;`, `>`, `<`)
    if ((ch === '&' && next === '&') || (ch === '|' && next === '|') || (ch === '>' && next === '>')) {
      pushToken(tokens, 'operator', ch + next);
      if (ch !== '>') expectCommand = true;
      i += 2;
      continue;
    }
    if (ch === '|' || ch === ';' || ch === '>' || ch === '<') {
      pushToken(tokens, 'operator', ch);
      if (ch === '|' || ch === ';') expectCommand = true;
      i += 1;
      continue;
    }

    // Quoted strings
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      const start = i;
      i += 1;
      while (i < len) {
        const cur = code[i]!;
        if (cur === '\\' && quote !== "'" && i + 1 < len) {
          i += 2;
          continue;
        }
        if (cur === quote) {
          i += 1;
          break;
        }
        if (quote !== '`' && cur === '\n') break;
        i += 1;
      }
      pushToken(tokens, 'string', code.slice(start, i));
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
        // Consume value immediately (quoted or unquoted) while preserving expectCommand
        if (i < len && (code[i] === '"' || code[i] === "'")) {
          const quote = code[i]!;
          const valStart = i;
          i += 1;
          while (i < len) {
            const cur = code[i]!;
            if (cur === '\\' && quote !== "'" && i + 1 < len) {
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
          pushToken(tokens, 'string', code.slice(valStart, i));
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
      if (SHELL_KEYWORDS.has(word)) {
        pushToken(tokens, 'keyword', word);
        // After `export`, next word is an env var rather than a new command
        expectCommand = false;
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

    const colonIdx = rest.indexOf(':');
    if (colonIdx > 0 && !rest.startsWith('"') && !rest.startsWith("'") && !rest.slice(0, colonIdx).includes('://')) {
      const key = rest.slice(0, colonIdx);
      pushToken(tokens, 'property', key);
      pushToken(tokens, 'punctuation', ':');
      const val = rest.slice(colonIdx + 1);
      if (val) {
        const valTrim = val.trim();
        const lead = val.slice(0, val.length - val.trimStart().length);
        if (lead) pushToken(tokens, 'plain', lead);
        const afterLead = val.slice(lead.length);
        if (afterLead.startsWith('#')) {
          pushToken(tokens, 'comment', afterLead);
        } else if (valTrim === 'true' || valTrim === 'false' || valTrim === 'null') {
          pushToken(tokens, 'keyword', afterLead);
        } else if (/^-?\d+(\.\d+)?$/.test(valTrim)) {
          pushToken(tokens, 'number', afterLead);
        } else if (valTrim) {
          pushToken(tokens, 'string', afterLead);
        }
      }
      if (suffix) pushToken(tokens, 'plain', suffix);
      continue;
    }

    pushToken(tokens, 'plain', rest + suffix);
  }
  return tokens;
}

/**
 * Tokenize a JS/TS snippet into flat tokens; supports recursive `${...}`
 * interpolation inside template literals.
 */
function tokenizeJs(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const len = code.length;
  let i = 0;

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

    // Template literals (`` `...${expr}...` ``) with live interpolation highlighting
    if (ch === '`') {
      let chunkStart = i;
      i += 1;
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
          const exprStart = i;
          let depth = 1;
          while (i < len && depth > 0) {
            const c = code[i]!;
            if (c === '"' || c === "'") {
              const q = c;
              i += 1;
              while (i < len) {
                if (code[i] === '\\' && i + 1 < len) {
                  i += 2;
                  continue;
                }
                if (code[i] === q) {
                  i += 1;
                  break;
                }
                if (code[i] === '\n') break;
                i += 1;
              }
              continue;
            }
            if (c === '\\' && i + 1 < len) {
              i += 2;
              continue;
            }
            if (c === '{') depth += 1;
            else if (c === '}') {
              depth -= 1;
              if (depth === 0) break;
            }
            i += 1;
          }
          const inner = code.slice(exprStart, i);
          if (inner) {
            for (const sub of tokenizeJs(inner)) tokens.push(sub);
          }
          if (i < len && code[i] === '}') {
            pushToken(tokens, 'operator', '}');
            i += 1;
          }
          chunkStart = i;
          continue;
        }
        if (cur === '`') {
          i += 1;
          break;
        }
        i += 1;
      }
      if (i > chunkStart) pushToken(tokens, 'string', code.slice(chunkStart, i));
      continue;
    }

    // Numbers (`42`, `3.14`, `0xff`, `1_000`)
    if (isDigit(ch) && (i === 0 || !isIdentPart(code[i - 1]!))) {
      const start = i;
      if (ch === '0' && (next === 'x' || next === 'X')) {
        i += 2;
        while (i < len && /[0-9a-fA-F_]/.test(code[i]!)) i++;
      } else {
        while (i < len && (isDigit(code[i]!) || code[i] === '_')) i++;
        if (i < len && code[i] === '.' && i + 1 < len && isDigit(code[i + 1]!)) {
          i++;
          while (i < len && (isDigit(code[i]!) || code[i] === '_')) i++;
        }
      }
      pushToken(tokens, 'number', code.slice(start, i));
      continue;
    }

    // Identifiers, keywords, builtins, functions, types, properties
    if (isIdentStart(ch)) {
      const start = i;
      while (i < len && isIdentPart(code[i]!)) i++;
      const word = code.slice(start, i);
      const prev = prevNonWsToken(tokens);
      const afterDot = prev?.value === '.';

      let look = i;
      while (look < len && (code[look] === ' ' || code[look] === '\t')) look++;
      const beforeParen = look < len && code[look] === '(';
      const beforeColon = look < len && code[look] === ':' && code[look + 1] !== '/' && code[look + 1] !== ':';

      let kind: TokenKind = 'plain';
      if (!afterDot && TS_KEYWORDS.has(word)) {
        kind = 'keyword';
      } else if (!afterDot && TS_BUILTINS.has(word)) {
        kind = 'builtin';
      } else if (beforeParen) {
        kind = 'function';
      } else if (afterDot) {
        kind = 'property';
      } else if (beforeColon && prev?.value !== '?') {
        kind = 'property';
      } else if (
        TS_PRIMITIVE_TYPES.has(word) &&
        prev &&
        (prev.value === ':' || prev.value === '<' || prev.value === '|' || prev.value === 'as')
      ) {
        kind = 'type';
      } else if (isPascalType(word)) {
        kind = 'type';
      }
      pushToken(tokens, kind, word);
      continue;
    }

    // Multi-char operators (`===`, `!==`, `=>`, `??`, `?.`, `&&`, `||`, `<=`, `>=`, `==`, `!=`, `...`)
    if (ch === '.' && next === '.' && i + 2 < len && code[i + 2] === '.') {
      pushToken(tokens, 'operator', '...');
      i += 3;
      continue;
    }
    if (
      (ch === '=' || ch === '!') &&
      next === '=' &&
      i + 2 < len &&
      code[i + 2] === '='
    ) {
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

    // Python decorators (`@dataclass`)
    if (mode === 'python' && ch === '@' && isIdentStart(next)) {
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

    // Quoted strings
    if (ch === '"' || (mode !== 'json' && ch === "'")) {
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

    // Numbers
    if (isDigit(ch) && (i === 0 || !isIdentPart(code[i - 1]!))) {
      const start = i;
      while (i < len && isDigit(code[i]!)) i++;
      if (i < len && code[i] === '.' && i + 1 < len && isDigit(code[i + 1]!)) {
        i++;
        while (i < len && isDigit(code[i]!)) i++;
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
        if (JSON_KEYWORDS.has(word)) kind = 'keyword';
        else if (mode === 'json5' && beforeColon) kind = 'property';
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
