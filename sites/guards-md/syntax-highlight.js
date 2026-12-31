/**
 * Pure zero-dependency linear-time syntax highlighter for GUARDS.md.
 * Uses single-pass O(N) character cursors with zero backtracking regexes and zero inline style= attributes.
 * Invariant: highlighted element textContent stays 100% byte-for-byte identical to source for copy buttons.
 */

function esc(str) {
  if (!str) return '';
  let out = '';
  let last = 0;
  for (let i = 0; i < str.length; i += 1) {
    const c = str.charCodeAt(i);
    let rep = '';
    if (c === 38) rep = '&amp;';
    else if (c === 60) rep = '&lt;';
    else if (c === 62) rep = '&gt;';
    else if (c === 34) rep = '&quot;';
    if (rep) {
      if (i > last) out += str.slice(last, i);
      out += rep;
      last = i + 1;
    }
  }
  return last === 0 ? str : out + str.slice(last);
}

function createTokenBuffer() {
  const tokens = [];
  return {
    tokens,
    plain(str) {
      if (!str) return;
      const prev = tokens.length > 0 ? tokens[tokens.length - 1] : null;
      if (prev && prev.cls === '') {
        prev.text += str;
      } else {
        tokens.push({ cls: '', text: str });
      }
    },
    span(cls, str) {
      if (!str) return;
      if (!cls) {
        this.plain(str);
        return;
      }
      tokens.push({ cls, text: str });
    },
  };
}

function splitLinesPreservingEol(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const nl = src.indexOf('\n', i);
    if (nl === -1) {
      out.push({ line: src.slice(i), eol: '' });
      break;
    }
    if (nl > i && src.charCodeAt(nl - 1) === 13) {
      out.push({ line: src.slice(i, nl - 1), eol: '\r\n' });
    } else {
      out.push({ line: src.slice(i, nl), eol: '\n' });
    }
    i = nl + 1;
  }
  return out;
}

function isDigit(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return c >= 48 && c <= 57;
}

function isUpper(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return c >= 65 && c <= 90;
}

function isLower(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return c >= 97 && c <= 122;
}

function isAlpha(ch) {
  return isUpper(ch) || isLower(ch);
}

function isIdentStart(ch) {
  return isAlpha(ch) || ch === '_' || ch === '$';
}

function isIdentChar(ch) {
  return isIdentStart(ch) || isDigit(ch);
}

function isAsciiNumber(tok) {
  if (!tok) return false;
  let i = 0;
  if (tok[0] === '-' || tok[0] === '+') i = 1;
  if (i >= tok.length || !isDigit(tok[i])) return false;
  let sawDot = false;
  for (; i < tok.length; i += 1) {
    const ch = tok[i];
    if (isDigit(ch) || ch === '_') continue;
    if (ch === '.' && !sawDot) {
      sawDot = true;
      continue;
    }
    return false;
  }
  return true;
}

function scanQuoted(src, start, quoteCh, allowBackslash = true) {
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (allowBackslash && ch === '\\' && i + 1 < src.length) {
      i += 2;
      continue;
    }
    if (ch === quoteCh) return i + 1;
    if (ch === '\n') return i;
    i += 1;
  }
  return src.length;
}

function scanBracketBadgeOrRedaction(src, start) {
  if (src[start] !== '[') return null;
  let i = start + 1;
  if (i >= src.length || !isUpper(src[i])) return null;
  let upperLead = 0;
  while (i < src.length && isUpper(src[i])) {
    upperLead += 1;
    i += 1;
  }
  if (upperLead < 2) return null;
  while (i < src.length && i - start <= 56) {
    const ch = src[i];
    if (ch === ']') {
      const token = src.slice(start, i + 1);
      if (
        token.startsWith('[BLOCKED')
        || token.startsWith('[DENIED')
        || token.startsWith('[FAIL')
        || token.startsWith('[ERROR')
      ) {
        return { end: i + 1, cls: 'hl-del' };
      }
      if (token === '[ALLOWED]' || token === '[PASS]' || token === '[OK]') {
        return { end: i + 1, cls: 'hl-kw' };
      }
      return { end: i + 1, cls: 'hl-tok' };
    }
    if (isUpper(ch) || isDigit(ch) || ch === '_' || ch === '-' || ch === ':' || ch === ' ' || (ch >= 'a' && ch <= 'f')) {
      i += 1;
      continue;
    }
    return null;
  }
  return null;
}

const YAML_ENUM_KEYWORDS = new Set([
  'true', 'false', 'null',
  'enforce', 'dry-run',
  'redact', 'block', 'block_secrets', 'verify_and_redact', 'flag', 'off',
  'allow', 'deny',
  'coding-agent', 'support-vault', 'clinical-building-block', 'custom',
  'placeholder', 'indexed-placeholder', 'mask', 'hash', 'category-tag',
]);

function highlightYamlValue(buf, val) {
  let plain = '';
  const flush = () => {
    if (plain) {
      buf.plain(plain);
      plain = '';
    }
  };
  let i = 0;
  while (i < val.length) {
    const ch = val[i];
    if (ch === ' ' || ch === '\t') {
      plain += ch;
      i += 1;
      continue;
    }
    if (ch === '#' && (i === 0 || val[i - 1] === ' ' || val[i - 1] === '\t')) {
      flush();
      buf.span('hl-c', val.slice(i));
      break;
    }
    if (ch === '"') {
      flush();
      const end = scanQuoted(val, i, '"', true);
      buf.span('hl-str', val.slice(i, end));
      i = end;
      continue;
    }
    if (ch === "'") {
      flush();
      let j = i + 1;
      while (j < val.length) {
        if (val[j] === "'" && val[j + 1] === "'") {
          j += 2;
          continue;
        }
        if (val[j] === "'") {
          j += 1;
          break;
        }
        j += 1;
      }
      buf.span('hl-str', val.slice(i, j));
      i = j;
      continue;
    }
    if (ch === '[' || ch === ']' || ch === ',' || ch === '{' || ch === '}') {
      plain += ch;
      i += 1;
      continue;
    }
    let j = i;
    while (
      j < val.length
      && val[j] !== ' '
      && val[j] !== '\t'
      && val[j] !== ','
      && val[j] !== '['
      && val[j] !== ']'
      && val[j] !== '{'
      && val[j] !== '}'
      && val[j] !== '"'
      && val[j] !== "'"
    ) {
      j += 1;
    }
    if (j > i) {
      flush();
      const tok = val.slice(i, j);
      if (YAML_ENUM_KEYWORDS.has(tok)) buf.span('hl-kw', tok);
      else if (isAsciiNumber(tok)) buf.span('hl-num', tok);
      else buf.span('hl-str', tok);
      i = j;
      continue;
    }
    plain += ch;
    i += 1;
  }
  flush();
}

function findYamlKeyColon(rest) {
  if (!rest) return -1;
  let i = 0;
  if (rest[0] === '"' || rest[0] === "'") {
    const endQ = scanQuoted(rest, 0, rest[0], rest[0] === '"');
    if (endQ <= 1 || endQ >= rest.length) return -1;
    i = endQ;
  } else {
    while (i < rest.length) {
      const ch = rest[i];
      if (isAlpha(ch) || isDigit(ch) || ch === '_' || ch === '-' || ch === '.' || ch === '$') {
        i += 1;
      } else {
        break;
      }
    }
    if (i === 0) return -1;
  }
  const keyEnd = i;
  while (i < rest.length && (rest[i] === ' ' || rest[i] === '\t')) i += 1;
  if (i >= rest.length || rest[i] !== ':') return -1;
  if (i + 1 < rest.length && rest[i + 1] !== ' ' && rest[i + 1] !== '\t') return -1;
  return { keyEnd, colonIdx: i };
}

function highlightYamlLine(buf, line) {
  let indentEnd = 0;
  while (indentEnd < line.length && (line[indentEnd] === ' ' || line[indentEnd] === '\t')) {
    indentEnd += 1;
  }
  if (indentEnd === line.length) {
    buf.plain(line);
    return;
  }
  const leading = line.slice(0, indentEnd);
  const rest = line.slice(indentEnd);

  if (rest.trim() === '---') {
    buf.plain(leading);
    buf.span('hl-kw', rest);
    return;
  }
  if (rest[0] === '#') {
    buf.plain(leading);
    buf.span('hl-c', rest);
    return;
  }
  if (rest === '-' || rest.startsWith('- ')) {
    const afterDash = rest.slice(1);
    let sp = 0;
    while (sp < afterDash.length && afterDash[sp] === ' ') sp += 1;
    const itemRest = afterDash.slice(sp);
    const kv = findYamlKeyColon(itemRest);
    if (kv !== -1) {
      buf.plain(leading);
      buf.span('hl-kw', '-');
      buf.plain(afterDash.slice(0, sp));
      buf.span('hl-key', itemRest.slice(0, kv.keyEnd));
      buf.plain(itemRest.slice(kv.keyEnd, kv.colonIdx + 1));
      highlightYamlValue(buf, itemRest.slice(kv.colonIdx + 1));
      return;
    }
    buf.plain(leading);
    buf.span('hl-kw', '-');
    highlightYamlValue(buf, afterDash);
    return;
  }

  const kv = findYamlKeyColon(rest);
  if (kv !== -1) {
    buf.plain(leading);
    buf.span('hl-key', rest.slice(0, kv.keyEnd));
    buf.plain(rest.slice(kv.keyEnd, kv.colonIdx + 1));
    highlightYamlValue(buf, rest.slice(kv.colonIdx + 1));
    return;
  }
  buf.plain(leading);
  highlightYamlValue(buf, rest);
}

function highlightMarkdownInline(buf, line) {
  let plain = '';
  const flush = () => {
    if (plain) {
      buf.plain(plain);
      plain = '';
    }
  };
  let i = 0;
  let nextCloseBr = -2;
  let nextCloseParen = -2;
  while (i < line.length) {
    if (line.startsWith('<!--', i)) {
      const endC = line.indexOf('-->', i + 4);
      const stop = endC === -1 ? line.length : endC + 3;
      flush();
      buf.span('hl-c', line.slice(i, stop));
      i = stop;
      continue;
    }
    if (line[i] === '`') {
      const endBt = line.indexOf('`', i + 1);
      if (endBt !== -1) {
        flush();
        buf.span('hl-str', line.slice(i, endBt + 1));
        i = endBt + 1;
        continue;
      }
    }
    if (line[i] === '[') {
      const badge = scanBracketBadgeOrRedaction(line, i);
      if (badge && line[badge.end] !== '(') {
        flush();
        buf.span(badge.cls, line.slice(i, badge.end));
        i = badge.end;
        continue;
      }
      if (nextCloseBr !== -1 && nextCloseBr <= i) {
        nextCloseBr = line.indexOf(']', i + 1);
      }
      if (nextCloseBr !== -1 && line[nextCloseBr + 1] === '(') {
        if (nextCloseParen !== -1 && nextCloseParen <= nextCloseBr + 1) {
          nextCloseParen = line.indexOf(')', nextCloseBr + 2);
        }
        if (nextCloseParen !== -1) {
          flush();
          buf.span('hl-key', line.slice(i, nextCloseBr + 1));
          buf.span('hl-str', line.slice(nextCloseBr + 1, nextCloseParen + 1));
          i = nextCloseParen + 1;
          continue;
        }
      }
    }
    plain += line[i];
    i += 1;
  }
  flush();
}

function highlightMarkdownLines(buf, lines) {
  let inHtmlComment = false;
  for (let idx = 0; idx < lines.length; idx += 1) {
    const { line, eol } = lines[idx];
    if (inHtmlComment) {
      const closeIdx = line.indexOf('-->');
      if (closeIdx === -1) {
        buf.span('hl-c', line);
        buf.plain(eol);
      } else {
        buf.span('hl-c', line.slice(0, closeIdx + 3));
        highlightMarkdownInline(buf, line.slice(closeIdx + 3));
        buf.plain(eol);
        inHtmlComment = false;
      }
      continue;
    }
    let indent = 0;
    while (indent < line.length && (line[indent] === ' ' || line[indent] === '\t')) indent += 1;
    const leading = line.slice(0, indent);
    const rest = line.slice(indent);
    if (rest.startsWith('<!--')) {
      const closeIdx = rest.indexOf('-->', 4);
      if (closeIdx === -1) {
        inHtmlComment = true;
        buf.plain(leading);
        buf.span('hl-c', rest);
        buf.plain(eol);
        continue;
      }
    }
    if (rest[0] === '#') {
      let hashes = 0;
      while (hashes < rest.length && rest[hashes] === '#') hashes += 1;
      if (hashes <= 6 && (hashes === rest.length || rest[hashes] === ' ')) {
        buf.plain(leading);
        buf.span('hl-key', rest);
        buf.plain(eol);
        continue;
      }
    }
    if (rest.trim() === '---') {
      buf.plain(leading);
      buf.span('hl-kw', rest);
      buf.plain(eol);
      continue;
    }
    highlightMarkdownInline(buf, line);
    buf.plain(eol);
  }
}

function highlightYamlMd(buf, src) {
  const lines = splitLinesPreservingEol(src);
  if (lines.length === 0) return;
  let firstNonEmpty = 0;
  while (firstNonEmpty < lines.length && lines[firstNonEmpty].line.trim() === '') {
    firstNonEmpty += 1;
  }
  if (firstNonEmpty < lines.length && lines[firstNonEmpty].line.trim() === '---') {
    for (let k = 0; k < firstNonEmpty; k += 1) {
      buf.plain(lines[k].line + lines[k].eol);
    }
    highlightYamlLine(buf, lines[firstNonEmpty].line);
    buf.plain(lines[firstNonEmpty].eol);
    let closeIdx = -1;
    for (let i = firstNonEmpty + 1; i < lines.length; i += 1) {
      highlightYamlLine(buf, lines[i].line);
      buf.plain(lines[i].eol);
      if (lines[i].line.trim() === '---') {
        closeIdx = i;
        break;
      }
    }
    if (closeIdx !== -1 && closeIdx + 1 < lines.length) {
      highlightMarkdownLines(buf, lines.slice(closeIdx + 1));
    }
    return;
  }
  highlightMarkdownLines(buf, lines);
}

function highlightDiff(buf, src) {
  const lines = splitLinesPreservingEol(src);
  for (let i = 0; i < lines.length; i += 1) {
    const { line, eol } = lines[i];
    if (line.startsWith('--- ') || line.startsWith('+++ ')) buf.span('hl-key', line);
    else if (line.startsWith('@@')) buf.span('hl-kw', line);
    else if (line.startsWith('+')) buf.span('hl-add', line);
    else if (line.startsWith('-')) buf.span('hl-del', line);
    else buf.plain(line);
    buf.plain(eol);
  }
}

function highlightJson(buf, src) {
  let plain = '';
  const flush = () => {
    if (plain) {
      buf.plain(plain);
      plain = '';
    }
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '/') {
      flush();
      const nl = src.indexOf('\n', i + 2);
      const end = nl === -1 ? src.length : nl;
      buf.span('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      flush();
      const close = src.indexOf('*/', i + 2);
      const end = close === -1 ? src.length : close + 2;
      buf.span('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (ch === '"') {
      flush();
      const end = scanQuoted(src, i, '"', true);
      let look = end;
      while (
        look < src.length
        && (src[look] === ' ' || src[look] === '\t' || src[look] === '\r' || src[look] === '\n')
      ) {
        look += 1;
      }
      const cls = src[look] === ':' ? 'hl-key' : 'hl-str';
      buf.span(cls, src.slice(i, end));
      i = end;
      continue;
    }
    if ((ch === '-' && isDigit(src[i + 1])) || isDigit(ch)) {
      if (i === 0 || !isIdentChar(src[i - 1])) {
        let j = i + (ch === '-' ? 1 : 0);
        while (j < src.length && (isDigit(src[j]) || src[j] === '.' || src[j] === 'e' || src[j] === 'E' || src[j] === '+' || src[j] === '-')) {
          j += 1;
        }
        flush();
        buf.span('hl-num', src.slice(i, j));
        i = j;
        continue;
      }
    }
    if (isAlpha(ch)) {
      let j = i + 1;
      while (j < src.length && isIdentChar(src[j])) j += 1;
      const word = src.slice(i, j);
      if (word === 'true' || word === 'false' || word === 'null') {
        flush();
        buf.span('hl-kw', word);
      } else {
        plain += word;
      }
      i = j;
      continue;
    }
    plain += ch;
    i += 1;
  }
  flush();
}

function highlightTomlValue(buf, val) {
  let plain = '';
  const flush = () => {
    if (plain) {
      buf.plain(plain);
      plain = '';
    }
  };
  let i = 0;
  while (i < val.length) {
    const ch = val[i];
    if (ch === '#') {
      flush();
      buf.span('hl-c', val.slice(i));
      break;
    }
    if (ch === '"' || ch === "'") {
      flush();
      const end = scanQuoted(val, i, ch, ch === '"');
      buf.span('hl-str', val.slice(i, end));
      i = end;
      continue;
    }
    if ((ch === '-' && isDigit(val[i + 1])) || isDigit(ch)) {
      let j = i + 1;
      while (j < val.length && (isDigit(val[j]) || val[j] === '.' || val[j] === '_' || val[j] === '-' || val[j] === ':' || val[j] === 'T' || val[j] === 'Z')) {
        j += 1;
      }
      flush();
      buf.span('hl-num', val.slice(i, j));
      i = j;
      continue;
    }
    if (isAlpha(ch)) {
      let j = i + 1;
      while (j < val.length && isIdentChar(val[j])) j += 1;
      const word = val.slice(i, j);
      if (word === 'true' || word === 'false') {
        flush();
        buf.span('hl-kw', word);
      } else {
        plain += word;
      }
      i = j;
      continue;
    }
    plain += ch;
    i += 1;
  }
  flush();
}

function highlightToml(buf, src) {
  const lines = splitLinesPreservingEol(src);
  for (let idx = 0; idx < lines.length; idx += 1) {
    const { line, eol } = lines[idx];
    let indent = 0;
    while (indent < line.length && (line[indent] === ' ' || line[indent] === '\t')) indent += 1;
    const leading = line.slice(0, indent);
    const rest = line.slice(indent);
    if (!rest) {
      buf.plain(line + eol);
      continue;
    }
    if (rest[0] === '#') {
      buf.plain(leading);
      buf.span('hl-c', rest);
      buf.plain(eol);
      continue;
    }
    if (rest[0] === '[') {
      const hashIdx = rest.indexOf('#');
      buf.plain(leading);
      if (hashIdx === -1) {
        buf.span('hl-kw', rest);
      } else {
        buf.span('hl-kw', rest.slice(0, hashIdx));
        buf.span('hl-c', rest.slice(hashIdx));
      }
      buf.plain(eol);
      continue;
    }
    let eqIdx = -1;
    for (let k = 0; k < rest.length; k += 1) {
      const c = rest[k];
      if (c === '#') break;
      if (c === '"' || c === "'") {
        k = scanQuoted(rest, k, c, c === '"') - 1;
        continue;
      }
      if (c === '=') {
        eqIdx = k;
        break;
      }
    }
    if (eqIdx > 0) {
      const rawKey = rest.slice(0, eqIdx);
      const trimmedKeyLen = rawKey.trimEnd().length;
      buf.plain(leading);
      buf.span('hl-key', rawKey.slice(0, trimmedKeyLen));
      buf.plain(rawKey.slice(trimmedKeyLen) + '=');
      highlightTomlValue(buf, rest.slice(eqIdx + 1));
      buf.plain(eol);
      continue;
    }
    highlightTomlValue(buf, line);
    buf.plain(eol);
  }
}

const SHELL_COMMANDS = new Set([
  'npx', 'npm', 'pnpm', 'bun', 'bunx', 'uvx', 'uv', 'pip', 'python', 'python3',
  'node', 'deno', 'go', 'cargo', 'rustc', 'java', 'mvn', 'gradle', 'ruby', 'gem',
  'bundle', 'dotnet', 'php', 'composer', 'brew', 'git', 'gh', 'docker', 'podman',
  'curl', 'wget', 'cd', 'ls', 'cat', 'head', 'tail', 'grep', 'rg', 'find', 'xargs',
  'rm', 'cp', 'mv', 'ln', 'mkdir', 'chmod', 'echo', 'printf', 'export', 'source',
  'eval', 'exec', 'sudo', 'env', 'sh', 'bash', 'zsh', 'pwsh', 'powershell',
  'guards-md', 'mcp-guards', 'create-guards', 'gitleaks', 'bwrap', 'wrangler',
  'Get-Content', 'Test-Path', 'Remove-Item', 'Get-ChildItem',
]);

const SHELL_PREFIX_WRAPPERS = new Set(['sudo', 'env', 'exec', 'npx', 'uvx', 'bunx', 'time', 'command']);

function isShellSep(ch) {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === ';' || ch === '|' || ch === '&' || ch === '(' || ch === ')';
}

function highlightShell(buf, src) {
  let plain = '';
  const flush = () => {
    if (plain) {
      buf.plain(plain);
      plain = '';
    }
  };
  let i = 0;
  let atCmdStart = true;
  while (i < src.length) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      plain += ch;
      i += 1;
      continue;
    }
    if (ch === '\n') {
      plain += ch;
      atCmdStart = true;
      i += 1;
      continue;
    }
    if (ch === '\\' && src[i + 1] === '\n') {
      plain += '\\\n';
      i += 2;
      continue;
    }
    if (ch === '#' && (i === 0 || isShellSep(src[i - 1]))) {
      flush();
      const nl = src.indexOf('\n', i + 1);
      const end = nl === -1 ? src.length : nl;
      buf.span('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (ch === '$' && src[i + 1] === "'") {
      flush();
      const end = scanQuoted(src, i + 1, "'", true);
      buf.span('hl-str', src.slice(i, end));
      atCmdStart = false;
      i = end;
      continue;
    }
    if (ch === '"' || ch === "'") {
      flush();
      const end = scanQuoted(src, i, ch, ch === '"');
      buf.span('hl-str', src.slice(i, end));
      atCmdStart = false;
      i = end;
      continue;
    }
    if (ch === ';' || ch === '|' || ch === '&' || ch === '(' || ch === ')') {
      flush();
      let j = i + 1;
      if ((ch === '|' || ch === '&') && src[j] === ch) j += 1;
      buf.span('hl-kw', src.slice(i, j));
      atCmdStart = true;
      i = j;
      continue;
    }
    if (ch === '$') {
      flush();
      let j = i + 1;
      if (src[j] === '{') {
        const close = src.indexOf('}', j + 1);
        j = close === -1 ? src.length : close + 1;
      } else if (src[j] === '(') {
        plain += '$(';
        atCmdStart = true;
        i += 2;
        continue;
      } else {
        while (j < src.length && isIdentChar(src[j])) j += 1;
      }
      if (j > i + 1) {
        buf.span('hl-key', src.slice(i, j));
        atCmdStart = false;
        i = j;
        continue;
      }
    }
    let j = i;
    while (j < src.length && !isShellSep(src[j]) && src[j] !== '"' && src[j] !== "'") {
      if (src[j] === '\\' && j + 1 < src.length) {
        j += 2;
        continue;
      }
      j += 1;
    }
    const tok = src.slice(i, j);
    const eqIdx = tok.indexOf('=');
    if (atCmdStart && eqIdx > 0 && isIdentStart(tok[0])) {
      let validVar = true;
      for (let k = 1; k < eqIdx; k += 1) {
        if (!isIdentChar(tok[k])) {
          validVar = false;
          break;
        }
      }
      if (validVar) {
        flush();
        buf.span('hl-key', tok.slice(0, eqIdx));
        buf.plain('=');
        if (eqIdx + 1 < tok.length) buf.span('hl-str', tok.slice(eqIdx + 1));
        i = j;
        continue;
      }
    }
    if (tok.startsWith('-')) {
      flush();
      if (eqIdx > 1) {
        buf.span('hl-key', tok.slice(0, eqIdx));
        buf.plain('=');
        buf.span('hl-str', tok.slice(eqIdx + 1));
      } else {
        buf.span('hl-key', tok);
      }
      atCmdStart = tok === '--';
      i = j;
      continue;
    }
    if (atCmdStart && (SHELL_COMMANDS.has(tok) || i === 0)) {
      flush();
      buf.span('hl-kw', tok);
      atCmdStart = SHELL_PREFIX_WRAPPERS.has(tok);
      i = j;
      continue;
    }
    if (isAsciiNumber(tok)) {
      flush();
      buf.span('hl-num', tok);
      atCmdStart = false;
      i = j;
      continue;
    }
    plain += tok;
    atCmdStart = false;
    i = j;
  }
  flush();
}

const LANG_KEYWORDS = {
  ts: new Set([
    'import', 'export', 'from', 'as', 'const', 'let', 'var', 'function', 'async', 'await',
    'return', 'yield', 'for', 'of', 'in', 'if', 'else', 'switch', 'case', 'default', 'break',
    'continue', 'new', 'throw', 'try', 'catch', 'finally', 'typeof', 'instanceof', 'void',
    'type', 'interface', 'class', 'extends', 'implements', 'readonly', 'public', 'private',
    'protected', 'static', 'true', 'false', 'null', 'undefined',
  ]),
  python: new Set([
    'from', 'import', 'as', 'def', 'async', 'await', 'return', 'yield', 'for', 'in', 'if',
    'elif', 'else', 'and', 'or', 'not', 'is', 'raise', 'try', 'except', 'finally', 'with',
    'class', 'lambda', 'pass', 'break', 'continue', 'True', 'False', 'None',
  ]),
  go: new Set([
    'package', 'import', 'func', 'var', 'const', 'type', 'struct', 'interface', 'map', 'chan',
    'return', 'if', 'else', 'for', 'range', 'defer', 'go', 'select', 'switch', 'case', 'default',
    'break', 'continue', 'make', 'new', 'nil', 'true', 'false', 'error', 'string', 'int', 'byte', 'bool',
  ]),
  rust: new Set([
    'use', 'mod', 'pub', 'crate', 'fn', 'let', 'mut', 'const', 'static', 'struct', 'enum',
    'impl', 'trait', 'type', 'where', 'for', 'in', 'if', 'else', 'match', 'while', 'loop',
    'break', 'continue', 'return', 'move', 'async', 'await', 'dyn', 'ref', 'self', 'Self',
    'true', 'false', 'Ok', 'Err', 'Some', 'None',
  ]),
  java: new Set([
    'package', 'import', 'public', 'private', 'protected', 'final', 'static', 'abstract',
    'class', 'interface', 'record', 'enum', 'extends', 'implements', 'void', 'boolean', 'int',
    'long', 'double', 'var', 'new', 'return', 'if', 'else', 'for', 'while', 'switch', 'case',
    'try', 'catch', 'finally', 'throw', 'throws', 'this', 'super', 'true', 'false', 'null',
  ]),
  csharp: new Set([
    'using', 'namespace', 'public', 'private', 'protected', 'internal', 'static', 'readonly',
    'sealed', 'partial', 'abstract', 'override', 'virtual', 'class', 'interface', 'record',
    'struct', 'enum', 'async', 'await', 'var', 'void', 'string', 'int', 'long', 'bool',
    'object', 'new', 'return', 'yield', 'if', 'else', 'foreach', 'for', 'in', 'while', 'switch',
    'case', 'try', 'catch', 'finally', 'throw', 'this', 'true', 'false', 'null',
  ]),
  ruby: new Set([
    'require', 'require_relative', 'include', 'extend', 'module', 'class', 'def', 'end',
    'if', 'elsif', 'else', 'unless', 'case', 'when', 'while', 'until', 'for', 'in', 'do',
    'return', 'yield', 'raise', 'begin', 'rescue', 'ensure', 'self', 'true', 'false', 'nil',
    'and', 'or', 'not',
  ]),
};

function highlightCode(buf, src, rawLang) {
  const lang = rawLang === 'js' ? 'ts' : rawLang;
  const kwSet = LANG_KEYWORDS[lang] || LANG_KEYWORDS.ts;
  const slashComments = lang !== 'python' && lang !== 'ruby';
  const hashComments = lang === 'python' || lang === 'ruby';
  const backtickStrings = lang === 'ts' || lang === 'go';

  let plain = '';
  const flush = () => {
    if (plain) {
      buf.plain(plain);
      plain = '';
    }
  };

  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    if (slashComments && ch === '/' && src[i + 1] === '/') {
      flush();
      const nl = src.indexOf('\n', i + 2);
      const end = nl === -1 ? src.length : nl;
      buf.span('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (slashComments && ch === '/' && src[i + 1] === '*') {
      flush();
      const close = src.indexOf('*/', i + 2);
      const end = close === -1 ? src.length : close + 2;
      buf.span('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (hashComments && ch === '#') {
      flush();
      const nl = src.indexOf('\n', i + 1);
      const end = nl === -1 ? src.length : nl;
      buf.span('hl-c', src.slice(i, end));
      i = end;
      continue;
    }

    if (lang === 'python' && (src.startsWith('"""', i) || src.startsWith("'''", i))) {
      flush();
      const delim = src.slice(i, i + 3);
      const close = src.indexOf(delim, i + 3);
      const end = close === -1 ? src.length : close + 3;
      buf.span('hl-str', src.slice(i, end));
      i = end;
      continue;
    }

    if (lang === 'csharp' && (ch === '$' || ch === '@')) {
      let qStart = i + 1;
      if ((ch === '$' && src[qStart] === '@') || (ch === '@' && src[qStart] === '$')) qStart += 1;
      if (src[qStart] === '"') {
        flush();
        const verbatim = ch === '@' || src[i + 1] === '@';
        let j = qStart + 1;
        while (j < src.length) {
          if (verbatim && src[j] === '"' && src[j + 1] === '"') {
            j += 2;
            continue;
          }
          if (!verbatim && src[j] === '\\' && j + 1 < src.length) {
            j += 2;
            continue;
          }
          if (src[j] === '"') {
            j += 1;
            break;
          }
          j += 1;
        }
        buf.span('hl-str', src.slice(i, j));
        i = j;
        continue;
      }
    }

    if (ch === '"') {
      flush();
      const end = scanQuoted(src, i, '"', true);
      buf.span('hl-str', src.slice(i, end));
      i = end;
      continue;
    }

    if (ch === "'") {
      if (lang === 'rust' && isIdentStart(src[i + 1]) && src[i + 2] !== "'") {
        flush();
        let j = i + 2;
        while (j < src.length && isIdentChar(src[j])) j += 1;
        buf.span('hl-key', src.slice(i, j));
        i = j;
        continue;
      }
      flush();
      const end = scanQuoted(src, i, "'", true);
      buf.span('hl-str', src.slice(i, end));
      i = end;
      continue;
    }

    if (backtickStrings && ch === '`') {
      flush();
      let j = i + 1;
      while (j < src.length) {
        if (lang === 'ts' && src[j] === '\\' && j + 1 < src.length) {
          j += 2;
          continue;
        }
        if (src[j] === '`') {
          j += 1;
          break;
        }
        j += 1;
      }
      buf.span('hl-str', src.slice(i, j));
      i = j;
      continue;
    }

    if (lang === 'ruby' && ch === ':' && src[i + 1] !== ':' && isIdentStart(src[i + 1]) && (i === 0 || !isIdentChar(src[i - 1]))) {
      flush();
      let j = i + 2;
      while (j < src.length && isIdentChar(src[j])) j += 1;
      buf.span('hl-key', src.slice(i, j));
      i = j;
      continue;
    }

    if ((lang === 'python' || lang === 'java') && ch === '@' && isIdentStart(src[i + 1])) {
      flush();
      let j = i + 2;
      while (j < src.length && (isIdentChar(src[j]) || src[j] === '.')) j += 1;
      buf.span('hl-key', src.slice(i, j));
      i = j;
      continue;
    }

    if (isDigit(ch) && (i === 0 || !isIdentChar(src[i - 1]))) {
      flush();
      let j = i + 1;
      while (j < src.length && (isIdentChar(src[j]) || src[j] === '.')) j += 1;
      buf.span('hl-num', src.slice(i, j));
      i = j;
      continue;
    }

    if (isIdentStart(ch)) {
      let j = i + 1;
      while (j < src.length && isIdentChar(src[j])) j += 1;
      if (lang === 'ruby' && (src[j] === '?' || src[j] === '!')) j += 1;
      const ident = src.slice(i, j);
      if (kwSet.has(ident)) {
        flush();
        buf.span('hl-kw', ident);
      } else if (isUpper(ident[0])) {
        flush();
        buf.span('hl-key', ident);
      } else if (lang === 'ts') {
        let look = j;
        while (look < src.length && (src[look] === ' ' || src[look] === '\t')) look += 1;
        if (src[look] === ':' && src[look + 1] !== ':') {
          flush();
          buf.span('hl-key', ident);
        } else {
          plain += ident;
        }
      } else {
        plain += ident;
      }
      i = j;
      continue;
    }

    plain += ch;
    i += 1;
  }
  flush();
}

const TREE_SPECIAL_FILES = new Set([
  'GUARDS.md', 'AGENTS.md', 'llms.txt', 'custom-detectors.json', 'deny-paths-hook.mjs',
  'settings.json', 'config.toml', '.mcp.json',
]);

function highlightTree(buf, src) {
  const lines = splitLinesPreservingEol(src);
  for (let idx = 0; idx < lines.length; idx += 1) {
    const { line, eol } = lines[idx];
    const hashIdx = line.indexOf('#');
    const left = hashIdx === -1 ? line : line.slice(0, hashIdx);
    const comment = hashIdx === -1 ? '' : line.slice(hashIdx);

    let i = 0;
    while (
      i < left.length
      && (left[i] === ' ' || left[i] === '├' || left[i] === '└' || left[i] === '│' || left[i] === '─')
    ) {
      i += 1;
    }
    const prefix = left.slice(0, i);
    const rest = left.slice(i);
    const trimmedName = rest.trim();
    if (prefix) buf.span('hl-c', prefix);
    if (trimmedName) {
      const leadSp = rest.length - rest.trimStart().length;
      const trailStart = leadSp + trimmedName.length;
      buf.plain(rest.slice(0, leadSp));
      if (TREE_SPECIAL_FILES.has(trimmedName)) buf.span('hl-kw', trimmedName);
      else if (trimmedName.endsWith('/')) buf.span('hl-key', trimmedName);
      else buf.plain(trimmedName);
      buf.plain(rest.slice(trailStart));
    } else {
      buf.plain(rest);
    }
    if (comment) buf.span('hl-c', comment);
    buf.plain(eol);
  }
}

function highlightTraceInline(buf, text, baseCls = '') {
  let plain = '';
  const flush = () => {
    if (plain) {
      if (baseCls) buf.span(baseCls, plain);
      else buf.plain(plain);
      plain = '';
    }
  };
  let i = 0;
  while (i < text.length) {
    if (text[i] === '[') {
      const badge = scanBracketBadgeOrRedaction(text, i);
      if (badge) {
        flush();
        buf.span(badge.cls, text.slice(i, badge.end));
        i = badge.end;
        continue;
      }
    }
    if (!baseCls && text[i] === '"') {
      flush();
      const end = scanQuoted(text, i, '"', true);
      highlightTraceInline(buf, text.slice(i, end), 'hl-str');
      i = end;
      continue;
    }
    if (!baseCls && text[i] === '-' && text[i + 1] === '>') {
      flush();
      buf.span('hl-key', '->');
      i += 2;
      continue;
    }
    plain += text[i];
    i += 1;
  }
  flush();
}

function highlightTrace(buf, src) {
  const lines = splitLinesPreservingEol(src);
  for (let idx = 0; idx < lines.length; idx += 1) {
    const { line, eol } = lines[idx];
    const trimmed = line.trimStart();
    if (trimmed.startsWith('#')) {
      const lead = line.length - trimmed.length;
      buf.plain(line.slice(0, lead));
      buf.span('hl-c', trimmed);
      buf.plain(eol);
      continue;
    }
    if (line.startsWith('stderr:')) {
      buf.span('hl-del', 'stderr:');
      highlightTraceInline(buf, line.slice(7));
      buf.plain(eol);
      continue;
    }
    if (line.startsWith('stdout:')) {
      buf.span('hl-key', 'stdout:');
      highlightTraceInline(buf, line.slice(7));
      buf.plain(eol);
      continue;
    }
    if (
      (isDigit(line[0]) && line[1] === '.' && line[2] === ' ')
      || line.startsWith('Conformant guardrail')
      || line.startsWith('Agent loop')
    ) {
      buf.span('hl-key', line);
      buf.plain(eol);
      continue;
    }
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      highlightJson(buf, line);
      buf.plain(eol);
      continue;
    }
    highlightTraceInline(buf, line);
    buf.plain(eol);
  }
}

/** Tokenize source code into flat { cls, text } segments whose joined text equals source verbatim. */
export function tokenizeForHighlight(source, lang = '') {
  const raw = String(source ?? '');
  if (!raw) return [];
  const buf = createTokenBuffer();
  const mode = String(lang || '').trim().toLowerCase();
  switch (mode) {
    case 'yaml-md':
    case 'guards':
      highlightYamlMd(buf, raw);
      break;
    case 'md':
    case 'markdown':
      highlightMarkdownLines(buf, splitLinesPreservingEol(raw));
      break;
    case 'diff':
      highlightDiff(buf, raw);
      break;
    case 'json':
    case 'jsonc':
      highlightJson(buf, raw);
      break;
    case 'toml':
      highlightToml(buf, raw);
      break;
    case 'sh':
    case 'bash':
    case 'shell':
      highlightShell(buf, raw);
      break;
    case 'ts':
    case 'typescript':
      highlightCode(buf, raw, 'ts');
      break;
    case 'js':
    case 'javascript':
      highlightCode(buf, raw, 'js');
      break;
    case 'py':
    case 'python':
      highlightCode(buf, raw, 'python');
      break;
    case 'go':
    case 'golang':
      highlightCode(buf, raw, 'go');
      break;
    case 'rs':
    case 'rust':
      highlightCode(buf, raw, 'rust');
      break;
    case 'java':
    case 'jvm':
      highlightCode(buf, raw, 'java');
      break;
    case 'cs':
    case 'csharp':
    case 'dotnet':
      highlightCode(buf, raw, 'csharp');
      break;
    case 'rb':
    case 'ruby':
      highlightCode(buf, raw, 'ruby');
      break;
    case 'tree':
      highlightTree(buf, raw);
      break;
    case 'trace':
      highlightTrace(buf, raw);
      break;
    default:
      buf.plain(raw);
      break;
  }
  return buf.tokens;
}

/** Convert source code into brand-aligned syntax-highlighted HTML with zero inline styles and identical textContent. */
export function highlightToHtml(source, lang = '') {
  const tokens = tokenizeForHighlight(source, lang);
  let html = '';
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok.text) continue;
    html += tok.cls ? `<span class="${tok.cls}">${esc(tok.text)}</span>` : esc(tok.text);
  }
  return html;
}

function populateHighlightedElement(target, raw, lang) {
  const doc = target.ownerDocument || document;
  const frag = doc.createDocumentFragment();
  const tokens = tokenizeForHighlight(raw, lang);
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok.text) continue;
    if (tok.cls) {
      const span = doc.createElement('span');
      span.className = tok.cls;
      span.textContent = tok.text;
      frag.appendChild(span);
    } else {
      frag.appendChild(doc.createTextNode(tok.text));
    }
  }
  target.replaceChildren(frag);
}

/** Render syntax-highlighted source into a <pre> (or its nested <code>) via DOM nodes while preserving exact el.textContent. */
export function renderHighlightedPre(el, source, lang = '') {
  if (!el) return;
  const raw = String(source ?? '');
  const target = el.tagName !== 'CODE' && typeof el.querySelector === 'function'
    ? (el.querySelector('code') || el)
    : el;
  populateHighlightedElement(target, raw, lang);
}

/** Enhance every static pre[data-lang] element once on page load using pure DOM text nodes. */
export function initStaticCodeHighlighting(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('pre[data-lang]').forEach((pre) => {
    if (pre.dataset.hlDone === '1') return;
    pre.dataset.hlDone = '1';
    const lang = pre.getAttribute('data-lang') || '';
    const target = pre.querySelector('code') || pre;
    const raw = target.textContent || '';
    populateHighlightedElement(target, raw, lang);
  });
}
