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

function wrap(cls, str) {
  return str ? `<span class="${cls}">${esc(str)}</span>` : '';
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

function highlightYamlValue(val) {
  let out = '';
  let plain = '';
  const flush = () => {
    if (plain) {
      out += esc(plain);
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
      out += wrap('hl-c', val.slice(i));
      break;
    }
    if (ch === '"') {
      flush();
      const end = scanQuoted(val, i, '"', true);
      out += wrap('hl-str', val.slice(i, end));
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
      out += wrap('hl-str', val.slice(i, j));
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
      if (YAML_ENUM_KEYWORDS.has(tok)) out += wrap('hl-kw', tok);
      else if (isAsciiNumber(tok)) out += wrap('hl-num', tok);
      else out += wrap('hl-str', tok);
      i = j;
      continue;
    }
    plain += ch;
    i += 1;
  }
  flush();
  return out;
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

function highlightYamlLine(line) {
  let indentEnd = 0;
  while (indentEnd < line.length && (line[indentEnd] === ' ' || line[indentEnd] === '\t')) {
    indentEnd += 1;
  }
  if (indentEnd === line.length) return esc(line);
  const leading = line.slice(0, indentEnd);
  const rest = line.slice(indentEnd);

  if (rest.trim() === '---') {
    return esc(leading) + wrap('hl-kw', rest);
  }
  if (rest[0] === '#') {
    return esc(leading) + wrap('hl-c', rest);
  }
  if (rest === '-' || rest.startsWith('- ')) {
    const afterDash = rest.slice(1);
    let sp = 0;
    while (sp < afterDash.length && afterDash[sp] === ' ') sp += 1;
    const itemRest = afterDash.slice(sp);
    const kv = findYamlKeyColon(itemRest);
    if (kv !== -1) {
      return (
        esc(leading)
        + wrap('hl-kw', '-')
        + esc(afterDash.slice(0, sp))
        + wrap('hl-key', itemRest.slice(0, kv.keyEnd))
        + esc(itemRest.slice(kv.keyEnd, kv.colonIdx + 1))
        + highlightYamlValue(itemRest.slice(kv.colonIdx + 1))
      );
    }
    return esc(leading) + wrap('hl-kw', '-') + highlightYamlValue(afterDash);
  }

  const kv = findYamlKeyColon(rest);
  if (kv !== -1) {
    return (
      esc(leading)
      + wrap('hl-key', rest.slice(0, kv.keyEnd))
      + esc(rest.slice(kv.keyEnd, kv.colonIdx + 1))
      + highlightYamlValue(rest.slice(kv.colonIdx + 1))
    );
  }
  return esc(leading) + highlightYamlValue(rest);
}

function highlightMarkdownInline(line) {
  let out = '';
  let plain = '';
  const flush = () => {
    if (plain) {
      out += esc(plain);
      plain = '';
    }
  };
  let i = 0;
  while (i < line.length) {
    if (line.startsWith('<!--', i)) {
      const endC = line.indexOf('-->', i + 4);
      const stop = endC === -1 ? line.length : endC + 3;
      flush();
      out += wrap('hl-c', line.slice(i, stop));
      i = stop;
      continue;
    }
    if (line[i] === '`') {
      const endBt = line.indexOf('`', i + 1);
      if (endBt !== -1) {
        flush();
        out += wrap('hl-str', line.slice(i, endBt + 1));
        i = endBt + 1;
        continue;
      }
    }
    if (line[i] === '[') {
      const badge = scanBracketBadgeOrRedaction(line, i);
      if (badge && line[badge.end] !== '(') {
        flush();
        out += wrap(badge.cls, line.slice(i, badge.end));
        i = badge.end;
        continue;
      }
      const closeBr = line.indexOf(']', i + 1);
      if (closeBr !== -1 && line[closeBr + 1] === '(') {
        const closeParen = line.indexOf(')', closeBr + 2);
        if (closeParen !== -1) {
          flush();
          out += wrap('hl-key', line.slice(i, closeBr + 1));
          out += wrap('hl-str', line.slice(closeBr + 1, closeParen + 1));
          i = closeParen + 1;
          continue;
        }
      }
    }
    plain += line[i];
    i += 1;
  }
  flush();
  return out;
}

function highlightMarkdownLines(lines) {
  let out = '';
  let inHtmlComment = false;
  for (let idx = 0; idx < lines.length; idx += 1) {
    const { line, eol } = lines[idx];
    if (inHtmlComment) {
      const closeIdx = line.indexOf('-->');
      if (closeIdx === -1) {
        out += wrap('hl-c', line) + eol;
      } else {
        out += wrap('hl-c', line.slice(0, closeIdx + 3)) + highlightMarkdownInline(line.slice(closeIdx + 3)) + eol;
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
        out += esc(leading) + wrap('hl-c', rest) + eol;
        continue;
      }
    }
    if (rest[0] === '#') {
      let hashes = 0;
      while (hashes < rest.length && rest[hashes] === '#') hashes += 1;
      if (hashes <= 6 && (hashes === rest.length || rest[hashes] === ' ')) {
        out += esc(leading) + wrap('hl-key', rest) + eol;
        continue;
      }
    }
    if (rest.trim() === '---') {
      out += esc(leading) + wrap('hl-kw', rest) + eol;
      continue;
    }
    out += highlightMarkdownInline(line) + eol;
  }
  return out;
}

function highlightYamlMd(src) {
  const lines = splitLinesPreservingEol(src);
  if (lines.length === 0) return '';
  let firstNonEmpty = 0;
  while (firstNonEmpty < lines.length && lines[firstNonEmpty].line.trim() === '') {
    firstNonEmpty += 1;
  }
  if (firstNonEmpty < lines.length && lines[firstNonEmpty].line.trim() === '---') {
    let out = '';
    for (let k = 0; k < firstNonEmpty; k += 1) {
      out += esc(lines[k].line) + lines[k].eol;
    }
    out += highlightYamlLine(lines[firstNonEmpty].line) + lines[firstNonEmpty].eol;
    let closeIdx = -1;
    for (let i = firstNonEmpty + 1; i < lines.length; i += 1) {
      out += highlightYamlLine(lines[i].line) + lines[i].eol;
      if (lines[i].line.trim() === '---') {
        closeIdx = i;
        break;
      }
    }
    if (closeIdx !== -1 && closeIdx + 1 < lines.length) {
      out += highlightMarkdownLines(lines.slice(closeIdx + 1));
    }
    return out;
  }
  return highlightMarkdownLines(lines);
}

function highlightDiff(src) {
  const lines = splitLinesPreservingEol(src);
  let out = '';
  for (let i = 0; i < lines.length; i += 1) {
    const { line, eol } = lines[i];
    if (line.startsWith('--- ') || line.startsWith('+++ ')) out += wrap('hl-key', line) + eol;
    else if (line.startsWith('@@')) out += wrap('hl-kw', line) + eol;
    else if (line.startsWith('+')) out += wrap('hl-add', line) + eol;
    else if (line.startsWith('-')) out += wrap('hl-del', line) + eol;
    else out += esc(line) + eol;
  }
  return out;
}

function highlightJson(src) {
  let out = '';
  let plain = '';
  const flush = () => {
    if (plain) {
      out += esc(plain);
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
      out += wrap('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      flush();
      const close = src.indexOf('*/', i + 2);
      const end = close === -1 ? src.length : close + 2;
      out += wrap('hl-c', src.slice(i, end));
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
      out += wrap(cls, src.slice(i, end));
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
        out += wrap('hl-num', src.slice(i, j));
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
        out += wrap('hl-kw', word);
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
  return out;
}

function highlightTomlValue(val) {
  let out = '';
  let plain = '';
  const flush = () => {
    if (plain) {
      out += esc(plain);
      plain = '';
    }
  };
  let i = 0;
  while (i < val.length) {
    const ch = val[i];
    if (ch === '#') {
      flush();
      out += wrap('hl-c', val.slice(i));
      break;
    }
    if (ch === '"' || ch === "'") {
      flush();
      const end = scanQuoted(val, i, ch, ch === '"');
      out += wrap('hl-str', val.slice(i, end));
      i = end;
      continue;
    }
    if ((ch === '-' && isDigit(val[i + 1])) || isDigit(ch)) {
      let j = i + 1;
      while (j < val.length && (isDigit(val[j]) || val[j] === '.' || val[j] === '_' || val[j] === '-' || val[j] === ':' || val[j] === 'T' || val[j] === 'Z')) {
        j += 1;
      }
      flush();
      out += wrap('hl-num', val.slice(i, j));
      i = j;
      continue;
    }
    if (isAlpha(ch)) {
      let j = i + 1;
      while (j < val.length && isIdentChar(val[j])) j += 1;
      const word = val.slice(i, j);
      if (word === 'true' || word === 'false') {
        flush();
        out += wrap('hl-kw', word);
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
  return out;
}

function highlightToml(src) {
  const lines = splitLinesPreservingEol(src);
  let out = '';
  for (let idx = 0; idx < lines.length; idx += 1) {
    const { line, eol } = lines[idx];
    let indent = 0;
    while (indent < line.length && (line[indent] === ' ' || line[indent] === '\t')) indent += 1;
    const leading = line.slice(0, indent);
    const rest = line.slice(indent);
    if (!rest) {
      out += esc(line) + eol;
      continue;
    }
    if (rest[0] === '#') {
      out += esc(leading) + wrap('hl-c', rest) + eol;
      continue;
    }
    if (rest[0] === '[') {
      const hashIdx = rest.indexOf('#');
      if (hashIdx === -1) {
        out += esc(leading) + wrap('hl-kw', rest) + eol;
      } else {
        out += esc(leading) + wrap('hl-kw', rest.slice(0, hashIdx)) + wrap('hl-c', rest.slice(hashIdx)) + eol;
      }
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
      out += (
        esc(leading)
        + wrap('hl-key', rawKey.slice(0, trimmedKeyLen))
        + esc(rawKey.slice(trimmedKeyLen) + '=')
        + highlightTomlValue(rest.slice(eqIdx + 1))
        + eol
      );
      continue;
    }
    out += highlightTomlValue(line) + eol;
  }
  return out;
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

function highlightShell(src) {
  let out = '';
  let plain = '';
  const flush = () => {
    if (plain) {
      out += esc(plain);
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
      out += wrap('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (ch === '$' && src[i + 1] === "'") {
      flush();
      const end = scanQuoted(src, i + 1, "'", true);
      out += wrap('hl-str', src.slice(i, end));
      atCmdStart = false;
      i = end;
      continue;
    }
    if (ch === '"' || ch === "'") {
      flush();
      const end = scanQuoted(src, i, ch, ch === '"');
      out += wrap('hl-str', src.slice(i, end));
      atCmdStart = false;
      i = end;
      continue;
    }
    if (ch === ';' || ch === '|' || ch === '&' || ch === '(' || ch === ')') {
      flush();
      let j = i + 1;
      if ((ch === '|' || ch === '&') && src[j] === ch) j += 1;
      out += wrap('hl-kw', src.slice(i, j));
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
        out += wrap('hl-key', src.slice(i, j));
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
        out += wrap('hl-key', tok.slice(0, eqIdx)) + '=';
        if (eqIdx + 1 < tok.length) out += wrap('hl-str', tok.slice(eqIdx + 1));
        i = j;
        continue;
      }
    }
    if (tok.startsWith('-')) {
      flush();
      if (eqIdx > 1) {
        out += wrap('hl-key', tok.slice(0, eqIdx)) + '=' + wrap('hl-str', tok.slice(eqIdx + 1));
      } else {
        out += wrap('hl-key', tok);
      }
      atCmdStart = tok === '--';
      i = j;
      continue;
    }
    if (atCmdStart && (SHELL_COMMANDS.has(tok) || i === 0)) {
      flush();
      out += wrap('hl-kw', tok);
      atCmdStart = SHELL_PREFIX_WRAPPERS.has(tok);
      i = j;
      continue;
    }
    if (isAsciiNumber(tok)) {
      flush();
      out += wrap('hl-num', tok);
      atCmdStart = false;
      i = j;
      continue;
    }
    plain += tok;
    atCmdStart = false;
    i = j;
  }
  flush();
  return out;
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

function highlightCode(src, rawLang) {
  const lang = rawLang === 'js' ? 'ts' : rawLang;
  const kwSet = LANG_KEYWORDS[lang] || LANG_KEYWORDS.ts;
  const slashComments = lang !== 'python' && lang !== 'ruby';
  const hashComments = lang === 'python' || lang === 'ruby';
  const backtickStrings = lang === 'ts' || lang === 'go';

  let out = '';
  let plain = '';
  const flush = () => {
    if (plain) {
      out += esc(plain);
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
      out += wrap('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (slashComments && ch === '/' && src[i + 1] === '*') {
      flush();
      const close = src.indexOf('*/', i + 2);
      const end = close === -1 ? src.length : close + 2;
      out += wrap('hl-c', src.slice(i, end));
      i = end;
      continue;
    }
    if (hashComments && ch === '#') {
      flush();
      const nl = src.indexOf('\n', i + 1);
      const end = nl === -1 ? src.length : nl;
      out += wrap('hl-c', src.slice(i, end));
      i = end;
      continue;
    }

    if (lang === 'python' && (src.startsWith('"""', i) || src.startsWith("'''", i))) {
      flush();
      const delim = src.slice(i, i + 3);
      const close = src.indexOf(delim, i + 3);
      const end = close === -1 ? src.length : close + 3;
      out += wrap('hl-str', src.slice(i, end));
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
        out += wrap('hl-str', src.slice(i, j));
        i = j;
        continue;
      }
    }

    if (ch === '"') {
      flush();
      const end = scanQuoted(src, i, '"', true);
      out += wrap('hl-str', src.slice(i, end));
      i = end;
      continue;
    }

    if (ch === "'") {
      if (lang === 'rust' && isIdentStart(src[i + 1]) && src[i + 2] !== "'") {
        flush();
        let j = i + 2;
        while (j < src.length && isIdentChar(src[j])) j += 1;
        out += wrap('hl-key', src.slice(i, j));
        i = j;
        continue;
      }
      flush();
      const end = scanQuoted(src, i, "'", true);
      out += wrap('hl-str', src.slice(i, end));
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
      out += wrap('hl-str', src.slice(i, j));
      i = j;
      continue;
    }

    if (lang === 'ruby' && ch === ':' && src[i + 1] !== ':' && isIdentStart(src[i + 1]) && (i === 0 || !isIdentChar(src[i - 1]))) {
      flush();
      let j = i + 2;
      while (j < src.length && isIdentChar(src[j])) j += 1;
      out += wrap('hl-key', src.slice(i, j));
      i = j;
      continue;
    }

    if ((lang === 'python' || lang === 'java') && ch === '@' && isIdentStart(src[i + 1])) {
      flush();
      let j = i + 2;
      while (j < src.length && (isIdentChar(src[j]) || src[j] === '.')) j += 1;
      out += wrap('hl-key', src.slice(i, j));
      i = j;
      continue;
    }

    if (isDigit(ch) && (i === 0 || !isIdentChar(src[i - 1]))) {
      flush();
      let j = i + 1;
      while (j < src.length && (isIdentChar(src[j]) || src[j] === '.')) j += 1;
      out += wrap('hl-num', src.slice(i, j));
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
        out += wrap('hl-kw', ident);
      } else if (isUpper(ident[0])) {
        flush();
        out += wrap('hl-key', ident);
      } else if (lang === 'ts') {
        let look = j;
        while (look < src.length && (src[look] === ' ' || src[look] === '\t')) look += 1;
        if (src[look] === ':' && src[look + 1] !== ':') {
          flush();
          out += wrap('hl-key', ident);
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
  return out;
}

const TREE_SPECIAL_FILES = new Set([
  'GUARDS.md', 'AGENTS.md', 'llms.txt', 'custom-detectors.json', 'deny-paths-hook.mjs',
  'settings.json', 'config.toml', '.mcp.json',
]);

function highlightTree(src) {
  const lines = splitLinesPreservingEol(src);
  let out = '';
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
    if (prefix) out += wrap('hl-c', prefix);
    if (trimmedName) {
      const leadSp = rest.length - rest.trimStart().length;
      const trailStart = leadSp + trimmedName.length;
      out += esc(rest.slice(0, leadSp));
      if (TREE_SPECIAL_FILES.has(trimmedName)) out += wrap('hl-kw', trimmedName);
      else if (trimmedName.endsWith('/')) out += wrap('hl-key', trimmedName);
      else out += esc(trimmedName);
      out += esc(rest.slice(trailStart));
    } else {
      out += esc(rest);
    }
    if (comment) out += wrap('hl-c', comment);
    out += eol;
  }
  return out;
}

function highlightTraceInline(text, baseCls = '') {
  let out = '';
  let plain = '';
  const flush = () => {
    if (plain) {
      out += baseCls ? wrap(baseCls, plain) : esc(plain);
      plain = '';
    }
  };
  let i = 0;
  while (i < text.length) {
    if (text[i] === '[') {
      const badge = scanBracketBadgeOrRedaction(text, i);
      if (badge) {
        flush();
        out += wrap(badge.cls, text.slice(i, badge.end));
        i = badge.end;
        continue;
      }
    }
    if (!baseCls && text[i] === '"') {
      flush();
      const end = scanQuoted(text, i, '"', true);
      out += highlightTraceInline(text.slice(i, end), 'hl-str');
      i = end;
      continue;
    }
    if (!baseCls && text[i] === '-' && text[i + 1] === '>') {
      flush();
      out += wrap('hl-key', '->');
      i += 2;
      continue;
    }
    plain += text[i];
    i += 1;
  }
  flush();
  return out;
}

function highlightTrace(src) {
  const lines = splitLinesPreservingEol(src);
  let out = '';
  for (let idx = 0; idx < lines.length; idx += 1) {
    const { line, eol } = lines[idx];
    const trimmed = line.trimStart();
    if (trimmed.startsWith('#')) {
      const lead = line.length - trimmed.length;
      out += esc(line.slice(0, lead)) + wrap('hl-c', trimmed) + eol;
      continue;
    }
    if (line.startsWith('stderr:')) {
      out += wrap('hl-del', 'stderr:') + highlightTraceInline(line.slice(7)) + eol;
      continue;
    }
    if (line.startsWith('stdout:')) {
      out += wrap('hl-key', 'stdout:') + highlightTraceInline(line.slice(7)) + eol;
      continue;
    }
    if (
      (isDigit(line[0]) && line[1] === '.' && line[2] === ' ')
      || line.startsWith('Conformant guardrail')
      || line.startsWith('Agent loop')
    ) {
      out += wrap('hl-key', line) + eol;
      continue;
    }
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      out += highlightJson(line) + eol;
      continue;
    }
    out += highlightTraceInline(line) + eol;
  }
  return out;
}

/** Convert source code into brand-aligned syntax-highlighted HTML with zero inline styles and identical textContent. */
export function highlightToHtml(source, lang = '') {
  const raw = String(source ?? '');
  if (!raw) return '';
  const mode = String(lang || '').trim().toLowerCase();
  switch (mode) {
    case 'yaml-md':
    case 'guards':
      return highlightYamlMd(raw);
    case 'md':
    case 'markdown':
      return highlightMarkdownLines(splitLinesPreservingEol(raw));
    case 'diff':
      return highlightDiff(raw);
    case 'json':
    case 'jsonc':
      return highlightJson(raw);
    case 'toml':
      return highlightToml(raw);
    case 'sh':
    case 'bash':
    case 'shell':
      return highlightShell(raw);
    case 'ts':
    case 'typescript':
      return highlightCode(raw, 'ts');
    case 'js':
    case 'javascript':
      return highlightCode(raw, 'js');
    case 'py':
    case 'python':
      return highlightCode(raw, 'python');
    case 'go':
    case 'golang':
      return highlightCode(raw, 'go');
    case 'rs':
    case 'rust':
      return highlightCode(raw, 'rust');
    case 'java':
    case 'jvm':
      return highlightCode(raw, 'java');
    case 'cs':
    case 'csharp':
    case 'dotnet':
      return highlightCode(raw, 'csharp');
    case 'rb':
    case 'ruby':
      return highlightCode(raw, 'ruby');
    case 'tree':
      return highlightTree(raw);
    case 'trace':
      return highlightTrace(raw);
    default:
      return esc(raw);
  }
}

/** Render syntax-highlighted source into a <pre> (or its nested <code>) while preserving exact el.textContent. */
export function renderHighlightedPre(el, source, lang = '') {
  if (!el) return;
  const raw = String(source ?? '');
  const target = el.tagName !== 'CODE' && typeof el.querySelector === 'function'
    ? (el.querySelector('code') || el)
    : el;
  target.innerHTML = highlightToHtml(raw, lang);
}

/** Enhance every static pre[data-lang] element once on page load. */
export function initStaticCodeHighlighting(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('pre[data-lang]').forEach((pre) => {
    if (pre.dataset.hlDone === '1') return;
    pre.dataset.hlDone = '1';
    const lang = pre.getAttribute('data-lang') || '';
    const target = pre.querySelector('code') || pre;
    const raw = target.textContent || '';
    target.innerHTML = highlightToHtml(raw, lang);
  });
}
