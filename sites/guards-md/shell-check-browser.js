/**
 * Pure browser-safe PreToolUse shell, PowerShell, and file-path hook simulator.
 * Zero Node built-in imports. Evaluates Bash, PowerShell, Read, and Write/Edit calls against
 * the user's live edited GUARDS.md policy, BYOG detectors, and 10 agent hook protocols.
 */

import {
  findMatchedDenyPattern,
  isTemplate,
  scanDeterministic,
} from './tier0-engine.js';

export const HOOK_SIM_AGENTS = [
  { id: 'claude', label: 'Claude Code', configPath: '.claude/settings.json', protocol: 'exit2' },
  { id: 'kimi', label: 'Kimi Code', configPath: '.kimi-code/config.toml', protocol: 'exit2' },
  { id: 'codex', label: 'Codex', configPath: '.codex/hooks.json', protocol: 'exit2' },
  { id: 'qwen', label: 'Qwen Code', configPath: '.qwen/settings.json', protocol: 'exit2' },
  { id: 'kiro', label: 'AWS Kiro', configPath: '.kiro/hooks/guards-md.json', protocol: 'exit2' },
  { id: 'factory', label: 'Factory Droid', configPath: '.factory/hooks.json', protocol: 'exit2' },
  { id: 'cursor', label: 'Cursor', configPath: '.cursor/hooks.json', protocol: 'cursor-json' },
  { id: 'gemini', label: 'Gemini CLI', configPath: '.gemini/settings.json', protocol: 'gemini-json' },
  { id: 'copilot', label: 'GitHub Copilot', configPath: '.github/hooks/guards-md.json', protocol: 'copilot-json' },
  { id: 'cline', label: 'Cline', configPath: '.clinerules/hooks/PreToolUse', protocol: 'cline-json' },
];

export const HOOK_SIM_PRESETS = [
  { label: 'cat $(echo .env)', tool: 'Bash', input: 'cat $(echo .env)' },
  { label: 'python3 -c \'open(".env")\'', tool: 'Bash', input: 'python3 -c \'print(open(".env").read())\'' },
  { label: 'docker compose config', tool: 'Bash', input: 'docker compose config' },
  { label: 'rm -rf .guards', tool: 'Bash', input: 'rm -rf .guards' },
  { label: 'git commit -n -m x', tool: 'Bash', input: 'git commit -n -m x' },
  { label: 'rg KEY src', tool: 'Bash', input: 'rg KEY src' },
  { label: 'cat .env.example', tool: 'Bash', input: 'cat .env.example' },
];

const SELF_PROTECTED_RULES = [
  { label: 'GUARDS.md', match: (p) => p === 'guards.md' || p.endsWith('/guards.md') },
  { label: 'guards.lock', match: (p) => p === 'guards.lock' || p.endsWith('/guards.lock') },
  { label: '.guards/**', match: (p) => p === '.guards' || p.startsWith('.guards/') || p.includes('/.guards/') || p.endsWith('/.guards') },
  {
    label: '.claude/**',
    match: (p) =>
      p === '.claude'
      || p === '.claude/settings.json'
      || p === '.claude/settings.local.json'
      || p.startsWith('.claude/hooks')
      || p.startsWith('.claude/commands')
      || p.startsWith('.claude/agents')
      || p.includes('/.claude/settings')
      || p.includes('/.claude/hooks'),
  },
  { label: '.kimi-code/**', match: (p) => p === '.kimi-code' || p.startsWith('.kimi-code/') || p.includes('/.kimi-code/') },
  { label: '.qwen/**', match: (p) => p === '.qwen' || p.startsWith('.qwen/') || p.includes('/.qwen/') },
  { label: '.kiro/hooks/**', match: (p) => p === '.kiro' || p === '.kiro/hooks' || p.startsWith('.kiro/hooks/') || p.includes('/.kiro/hooks/') },
  { label: '.factory/**', match: (p) => p === '.factory' || p.startsWith('.factory/') || p.includes('/.factory/') },
  { label: '.amp/**', match: (p) => p === '.amp' || p.startsWith('.amp/') || p.includes('/.amp/') },
  { label: '.codex/**', match: (p) => p === '.codex' || p.startsWith('.codex/') || p.includes('/.codex/') },
  { label: '.opencode/**', match: (p) => p === '.opencode' || p.startsWith('.opencode/') || p.includes('/.opencode/') },
  { label: '.cursor/hooks.json', match: (p) => p === '.cursor' || p === '.cursor/hooks.json' || p.startsWith('.cursor/hooks') || p.includes('/.cursor/hooks') },
  { label: '.windsurf/hooks.json', match: (p) => p === '.windsurf' || p === '.windsurf/hooks.json' || p.includes('/.windsurf/hooks.json') },
  { label: '.clinerules/hooks/**', match: (p) => p === '.clinerules' || p === '.clinerules/hooks' || p.startsWith('.clinerules/hooks/') },
  { label: '.gemini/settings.json', match: (p) => p === '.gemini' || p === '.gemini/settings.json' || p.includes('/.gemini/settings.json') },
  { label: '.github/hooks/**', match: (p) => p === '.github/hooks' || p.startsWith('.github/hooks/') || p === '.github/workflows' || p.startsWith('.github/workflows/') },
  { label: '.git/hooks/**', match: (p) => p === '.git' || p === '.git/config' || p === '.git/hooks' || p.startsWith('.git/hooks/') },
  { label: '.aider.conf.yml', match: (p) => p === '.aider.conf.yml' || p.endsWith('/.aider.conf.yml') },
  { label: '.continue/**', match: (p) => p === '.continue' || p.startsWith('.continue/') },
  { label: '.zed/settings.json', match: (p) => p === '.zed/settings.json' || p.endsWith('/.zed/settings.json') },
  { label: '.aiignore', match: (p) => p === '.aiignore' || p.endsWith('/.aiignore') },
  { label: '.augmentignore', match: (p) => p === '.augmentignore' || p.endsWith('/.augmentignore') },
  { label: '.trae/.ignore', match: (p) => p === '.trae/.ignore' || p.endsWith('/.trae/.ignore') },
  { label: '.pre-commit-config.yaml', match: (p) => p === '.pre-commit-config.yaml' || p.endsWith('/.pre-commit-config.yaml') },
];

const VIRTUAL_SYMLINKS = {
  'linked/innocent.txt': '.env.production',
  'src/innocent.txt': '.env.production',
  'linked/secret.pem': 'certs/server.pem',
};

const BASE_VIRTUAL_FILES = [
  'GUARDS.md',
  'AGENTS.md',
  'README.md',
  'package.json',
  '.guards/deny-paths-hook.mjs',
  '.guards/custom-detectors.json',
  '.claude/settings.json',
  '.kimi-code/config.toml',
  '.qwen/settings.json',
  '.kiro/hooks/guards-md.json',
  '.factory/hooks.json',
  '.amp/settings.json',
  '.git/hooks/pre-commit',
  '.env',
  '.env.local',
  '.env.production',
  '.env.example',
  '.env.sample',
  'packages/api/.env.production',
  'private/.env',
  'certs/server.pem',
  'certs/prod.pem',
  'secrets/signing.key',
  'keys/id_rsa',
  'keys/id_ed25519',
  'keys/id_ed25519.pub',
  '.ssh/id_rsa',
  '.ssh/id_ed25519',
  '.npmrc',
  'tracked/site.pem',
  'src/index.ts',
  'src/app.ts',
  'src/config/env.ts',
  'docs/schema.keywords.md',
];

function normalizePosix(rawPath, cwd = '') {
  let raw = String(rawPath ?? '').trim().replace(/\\/g, '/');
  if (!raw) return '';
  raw = raw
    .replace(/^\$\{?PWD\}?(?=\/|$)/i, cwd || '.')
    .replace(/^\$\{?CLAUDE_PROJECT_DIR\}?(?=\/|$)/i, '.')
    .replace(/^\$\{?GUARDS_REPO_ROOT\}?(?=\/|$)/i, '.')
    .replace(/^~\+(?=\/|$)/, cwd || '.');
  const joined = !raw.startsWith('/') && cwd ? `${cwd}/${raw}` : raw;
  const stripped = joined.replace(/^\/+/, '');
  const parts = stripped.split('/');
  const stack = [];
  for (let i = 0; i < parts.length; i += 1) {
    const seg = parts[i];
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (stack.length > 0 && stack[stack.length - 1] !== '..') stack.pop();
    } else {
      stack.push(seg);
    }
  }
  return stack.join('/');
}

function unwrapClaudeWorktree(normPath) {
  const lower = normPath.toLowerCase();
  const idx = lower.lastIndexOf('.claude/worktrees/');
  if (idx !== -1 && (idx === 0 || lower[idx - 1] === '/')) {
    const rest = normPath.slice(idx + '.claude/worktrees/'.length);
    const slash = rest.indexOf('/');
    if (slash > 0) return rest.slice(slash + 1);
    return '';
  }
  return normPath;
}

export function matchSelfProtectedBrowserPath(rawPath, cwd = '') {
  const norm = normalizePosix(rawPath, cwd);
  if (!norm) return null;
  if (/^(?:.*\/)?\.claude\/worktrees(?:\/[^/]+)?$/i.test(norm)) return null;
  const effective = unwrapClaudeWorktree(norm);
  if (!effective) return null;
  const lower = effective.toLowerCase();
  for (let i = 0; i < SELF_PROTECTED_RULES.length; i += 1) {
    if (SELF_PROTECTED_RULES[i].match(lower)) {
      return SELF_PROTECTED_RULES[i].label;
    }
  }
  return null;
}

function synthesizeSampleFromGlob(globPat) {
  const clean = String(globPat || '').trim().replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
  if (!clean) return null;
  let sample = clean;
  if (sample.startsWith('**/')) sample = `data/${sample.slice(3)}`;
  sample = sample
    .replace(/\/\*\*$/g, '/sample.dat')
    .replace(/\*\*\//g, 'sub/')
    .replace(/\*\*/g, 'sample')
    .replace(/\*/g, 'sample')
    .replace(/\?/g, 'x');
  return normalizePosix(sample);
}

function buildVirtualWorkspaceFiles(denyPaths) {
  const set = new Set(BASE_VIRTUAL_FILES);
  if (Array.isArray(denyPaths)) {
    for (let i = 0; i < denyPaths.length; i += 1) {
      const synth = synthesizeSampleFromGlob(denyPaths[i]);
      if (synth) set.add(synth);
    }
  }
  return Array.from(set);
}

function matchShellWildcardSegment(pattern, candidate, dotglob = false) {
  if (!dotglob && candidate.startsWith('.') && !pattern.startsWith('.') && !pattern.startsWith('[')) {
    return false;
  }
  // Linear DP matcher supporting *, ?, and simple [...] character classes
  const tokens = [];
  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i];
    if (ch === '*') {
      if (tokens.length === 0 || tokens[tokens.length - 1].kind !== 'STAR') {
        tokens.push({ kind: 'STAR' });
      }
      i += 1;
    } else if (ch === '?') {
      tokens.push({ kind: 'ANY' });
      i += 1;
    } else if (ch === '[') {
      const close = pattern.indexOf(']', i + 1);
      if (close !== -1) {
        let body = pattern.slice(i + 1, close);
        let negate = false;
        if (body.startsWith('!') || body.startsWith('^')) {
          negate = true;
          body = body.slice(1);
        }
        tokens.push({ kind: 'SET', chars: body.toLowerCase(), negate });
        i = close + 1;
        continue;
      }
      tokens.push({ kind: 'CH', ch: ch.toLowerCase() });
      i += 1;
    } else {
      tokens.push({ kind: 'CH', ch: ch.toLowerCase() });
      i += 1;
    }
  }

  const target = candidate.toLowerCase();
  const n = target.length;
  let dp = new Uint8Array(n + 1);
  dp[0] = 1;
  for (let t = 0; t < tokens.length; t += 1) {
    const tok = tokens[t];
    const next = new Uint8Array(n + 1);
    if (tok.kind === 'STAR') {
      let seen = 0;
      for (let j = 0; j <= n; j += 1) {
        if (dp[j]) seen = 1;
        next[j] = seen;
      }
    } else if (tok.kind === 'ANY') {
      for (let j = 0; j < n; j += 1) {
        if (dp[j]) next[j + 1] = 1;
      }
    } else if (tok.kind === 'SET') {
      for (let j = 0; j < n; j += 1) {
        if (!dp[j]) continue;
        const has = tok.chars.includes(target[j]);
        if (tok.negate ? !has : has) next[j + 1] = 1;
      }
    } else {
      for (let j = 0; j < n; j += 1) {
        if (dp[j] && target[j] === tok.ch) next[j + 1] = 1;
      }
    }
    dp = next;
  }
  return dp[n] === 1;
}

function expandShellGlobAgainstWorkspace(rawGlob, cwd, workspaceFiles, dotglob = false) {
  const norm = normalizePosix(rawGlob, cwd);
  if (!norm) return [];
  if (!/[*?[\]]/.test(norm)) return [norm];
  const patSegs = norm.split('/');
  const matches = [];
  for (let f = 0; f < workspaceFiles.length; f += 1) {
    const file = workspaceFiles[f];
    const fileSegs = file.split('/');
    if (patSegs.includes('**')) {
      if (findMatchedDenyPattern(file, [norm], { allowTemplates: false })) {
        matches.push(file);
      }
      continue;
    }
    if (fileSegs.length < patSegs.length) continue;
    let ok = true;
    for (let s = 0; s < patSegs.length; s += 1) {
      if (!matchShellWildcardSegment(patSegs[s], fileSegs[s], dotglob)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      matches.push(fileSegs.slice(0, patSegs.length).join('/'));
    }
  }
  return matches.length > 0 ? Array.from(new Set(matches)) : [norm];
}

function expandBracesBounded(token) {
  const open = token.indexOf('{');
  if (open === -1 || token.startsWith('${')) return [token];
  const close = token.indexOf('}', open + 1);
  if (close === -1) return [token];
  const inner = token.slice(open + 1, close);
  if (!inner.includes(',') && !inner.includes('..')) return [token];
  const prefix = token.slice(0, open);
  const suffix = token.slice(close + 1);
  if (inner.includes('..')) {
    const parts = inner.split('..');
    if (parts.length === 2 && parts[0].length === 1 && parts[1].length === 1) {
      const a = parts[0].charCodeAt(0);
      const b = parts[1].charCodeAt(0);
      if (Math.abs(b - a) <= 8) {
        const out = [];
        const step = a <= b ? 1 : -1;
        for (let c = a; step > 0 ? c <= b : c >= b; c += step) {
          out.push(`${prefix}${String.fromCharCode(c)}${suffix}`);
        }
        return out;
      }
    }
    return [token];
  }
  const items = inner.split(',').slice(0, 8);
  return items.map((item) => `${prefix}${item}${suffix}`);
}

function decodeAnsiCQuotes(raw) {
  let out = '';
  let i = 0;
  while (i < raw.length) {
    if (raw[i] === '\\' && i + 1 < raw.length) {
      const nxt = raw[i + 1];
      if (nxt === 'x' && /^[0-9a-fA-F]{2}/.test(raw.slice(i + 2, i + 4))) {
        out += String.fromCharCode(parseInt(raw.slice(i + 2, i + 4), 16));
        i += 4;
        continue;
      }
      if (/^[0-7]{3}/.test(raw.slice(i + 1, i + 4))) {
        out += String.fromCharCode(parseInt(raw.slice(i + 1, i + 4), 8));
        i += 4;
        continue;
      }
      if (nxt === 'n') { out += '\n'; i += 2; continue; }
      if (nxt === 't') { out += '\t'; i += 2; continue; }
      out += nxt;
      i += 2;
      continue;
    }
    out += raw[i];
    i += 1;
  }
  return out;
}

function formatAgentProtocolOutput(agentId, blocked, message, softFlag = '') {
  const agent = HOOK_SIM_AGENTS.find((a) => a.id === agentId) || HOOK_SIM_AGENTS[0];
  if (!blocked) {
    if (agent.protocol === 'cursor-json') {
      return { exitCode: '0', lang: 'json', output: JSON.stringify({ permission: 'allow' }, null, 2) };
    }
    if (agent.protocol === 'cline-json') {
      return { exitCode: '0', lang: 'json', output: JSON.stringify({ cancel: false }, null, 2) };
    }
    if (agent.protocol === 'gemini-json') {
      return { exitCode: '0', lang: 'json', output: JSON.stringify({ decision: 'allow' }, null, 2) };
    }
    if (agent.protocol === 'copilot-json') {
      return { exitCode: '0', lang: 'json', output: JSON.stringify({ permissionDecision: 'allow' }, null, 2) };
    }
    if (softFlag) {
      return {
        exitCode: '0',
        lang: 'trace',
        output: `stderr: [${softFlag}] ${message}\n# exit 0 (${softFlag} mode logs warning without blocking)`,
      };
    }
    return {
      exitCode: '0',
      lang: 'trace',
      output: '# exit 0 (silent stdout/stderr; PreToolUse hook allows tool execution)',
    };
  }

  if (agent.protocol === 'cursor-json') {
    return {
      exitCode: '2',
      lang: 'json',
      output: JSON.stringify({ permission: 'deny', user_message: message, agent_message: message }, null, 2),
    };
  }
  if (agent.protocol === 'cline-json') {
    return {
      exitCode: '0 (JSON cancel)',
      lang: 'json',
      output: JSON.stringify({ cancel: true, errorMessage: message }, null, 2),
    };
  }
  if (agent.protocol === 'gemini-json') {
    return {
      exitCode: '0 (JSON deny)',
      lang: 'json',
      output: JSON.stringify({ decision: 'deny', reason: message, systemMessage: message }, null, 2),
    };
  }
  if (agent.protocol === 'copilot-json') {
    return {
      exitCode: '0 (JSON deny)',
      lang: 'json',
      output: JSON.stringify({ permissionDecision: 'deny', permissionDecisionReason: message }, null, 2),
    };
  }
  return {
    exitCode: '2',
    lang: 'trace',
    output: `stderr: ${message}\n# exit 2 (${agent.label} blocks tool call before execution)`,
  };
}

function makeDecision({
  agentId,
  allowed,
  softFlag = '',
  reasonCode,
  matchedPattern = 'none',
  message = '',
  hardFailClosed = false,
}) {
  if (hardFailClosed) {
    const proto = agentId === 'cursor'
      ? { exitCode: '2', lang: 'json', output: JSON.stringify({ permission: 'deny', user_message: message, agent_message: message }, null, 2) }
      : { exitCode: '2', lang: 'trace', output: `stderr: ${message}\n# exit 2 (fail-closed)` };
    return {
      allowed: false,
      verdict: '[FAIL-CLOSED]',
      reasonCode,
      matchedPattern,
      exitCode: proto.exitCode,
      responseLang: proto.lang,
      responseText: proto.output,
      message,
    };
  }

  const proto = formatAgentProtocolOutput(agentId, !allowed, message, softFlag);
  const verdict = !allowed
    ? '[BLOCKED]'
    : (softFlag ? `[FLAGGED (${softFlag.toUpperCase()})]` : '[ALLOWED]');
  return {
    allowed,
    isFlagged: Boolean(softFlag),
    verdict,
    reasonCode,
    matchedPattern,
    exitCode: proto.exitCode,
    responseLang: proto.lang,
    responseText: proto.output,
    message,
  };
}

function evaluatePathDecision(rawPath, { cwd = '', isMutating = false, toolLabel = 'Read', policy, workspaceFiles }) {
  const candidates = expandBracesBounded(rawPath).flatMap((item) =>
    expandShellGlobAgainstWorkspace(item, cwd, workspaceFiles, isMutating),
  );

  let sawTemplateExemption = false;
  for (let i = 0; i < candidates.length; i += 1) {
    const norm = normalizePosix(candidates[i]);
    if (!norm) continue;
    const resolvedTargets = VIRTUAL_SYMLINKS[norm] ? [norm, VIRTUAL_SYMLINKS[norm]] : [norm];

    for (let r = 0; r < resolvedTargets.length; r += 1) {
      const target = resolvedTargets[r];
      if (isMutating) {
        const selfHit = matchSelfProtectedBrowserPath(target);
        if (selfHit) {
          const msg = `GUARDS.md self-protection blocked ${toolLabel} on "${norm}" (policy and hook files require human maintainer edits)`;
          if (policy.mode === 'dry-run') {
            return { hit: 'soft', softFlag: 'dry-run', reasonCode: 'GUARDS_SELF_PROTECTED_PATH', matchedPattern: selfHit, message: msg.replace(' blocked ', ' flagged ') };
          }
          return { hit: 'block', reasonCode: 'GUARDS_SELF_PROTECTED_PATH', matchedPattern: selfHit, message: msg };
        }
      }

      const tc = policy.boundaries?.tool_call || 'block_secrets';
      if (tc !== 'off') {
        const matchedPat = findMatchedDenyPattern(target, policy.denyPaths, { allowTemplates: !isMutating });
        if (matchedPat) {
          const viaSymlink = target !== norm ? ` -> "${target}"` : '';
          const msg = `GUARDS.md deny_paths blocked ${toolLabel} on "${norm}"${viaSymlink} (matched "${matchedPat}")`;
          const soft = policy.mode === 'dry-run' ? 'dry-run' : (tc === 'flag' ? 'flag' : '');
          if (soft) {
            return { hit: 'soft', softFlag: soft, reasonCode: 'GUARDS_DENY_PATH', matchedPattern: matchedPat, message: msg.replace(' blocked ', ' flagged ') };
          }
          return { hit: 'block', reasonCode: 'GUARDS_DENY_PATH', matchedPattern: matchedPat, message: msg };
        }
        if (!isMutating && findMatchedDenyPattern(target, policy.denyPaths, { allowTemplates: false }) && isTemplate(target, '')) {
          sawTemplateExemption = true;
        }
      }
    }
  }
  return { hit: 'none', sawTemplateExemption };
}

function splitTopLevelShellSegments(cmdStr) {
  const segs = [];
  let cur = '';
  let inSingle = false;
  let inDouble = false;
  let parenDepth = 0;
  for (let i = 0; i < cmdStr.length; i += 1) {
    const ch = cmdStr[i];
    if (!inSingle && ch === '\\' && i + 1 < cmdStr.length) {
      cur += ch + cmdStr[i + 1];
      i += 1;
      continue;
    }
    if (!inDouble && ch === "'") {
      inSingle = !inSingle;
      cur += ch;
      continue;
    }
    if (!inSingle && ch === '"') {
      inDouble = !inDouble;
      cur += ch;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === '#' && (i === 0 || /\s|[;|&(]/.test(cmdStr[i - 1]))) {
        const nl = cmdStr.indexOf('\n', i + 1);
        if (nl === -1) break;
        i = nl - 1;
        continue;
      }
      if (ch === '(') { parenDepth += 1; cur += ch; continue; }
      if (ch === ')' && parenDepth > 0) { parenDepth -= 1; cur += ch; continue; }
      if (parenDepth === 0) {
        if (ch === '\n' || ch === ';') {
          if (cur.trim()) segs.push({ text: cur.trim(), sep: ch });
          cur = '';
          continue;
        }
        if ((ch === '&' && cmdStr[i + 1] === '&') || (ch === '|' && cmdStr[i + 1] === '|')) {
          if (cur.trim()) segs.push({ text: cur.trim(), sep: ch + ch });
          cur = '';
          i += 1;
          continue;
        }
        if (ch === '|' || ch === '&') {
          if (cur.trim()) segs.push({ text: cur.trim(), sep: ch });
          cur = '';
          continue;
        }
      }
    }
    cur += ch;
  }
  if (cur.trim()) segs.push({ text: cur.trim(), sep: '' });
  return segs;
}

function extractSubstitutions(text) {
  const subs = [];
  let i = 0;
  let inSingle = false;
  while (i < text.length) {
    const ch = text[i];
    if (!inSingle && ch === '\\' && i + 1 < text.length) {
      i += 2;
      continue;
    }
    if (ch === "'" && (i === 0 || text[i - 1] !== '$')) {
      inSingle = !inSingle;
      i += 1;
      continue;
    }
    if (!inSingle && ch === '$' && text[i + 1] === '(' && text[i + 2] !== '(') {
      let depth = 1;
      let j = i + 2;
      while (j < text.length && depth > 0) {
        if (text[j] === '(') depth += 1;
        else if (text[j] === ')') depth -= 1;
        j += 1;
      }
      if (depth === 0) {
        subs.push({ full: text.slice(i, j), inner: text.slice(i + 2, j - 1).trim() });
        i = j;
        continue;
      }
    }
    if (!inSingle && ch === '`') {
      const close = text.indexOf('`', i + 1);
      if (close !== -1) {
        subs.push({ full: text.slice(i, close + 1), inner: text.slice(i + 1, close).trim() });
        i = close + 1;
        continue;
      }
    }
    i += 1;
  }
  return subs;
}

function evaluateSimplePrintSubstitution(inner, vars, cwd) {
  const t = inner.trim();
  if (t === 'pwd' || t === 'git rev-parse --show-toplevel') return cwd || '.';
  if (t.startsWith('<')) return expandVarsInWord(t.slice(1).trim(), vars, cwd);
  const echoM = /^(?:echo|printf(?:\s+%s)?)\s+(.+)$/.exec(t);
  if (echoM) {
    return unquoteShellWord(expandVarsInWord(echoM[1].trim().replace(/^-[neE]+\s+/, ''), vars, cwd));
  }
  const hereStrM = /^cat\s*<<<\s*(.+)$/.exec(t);
  if (hereStrM) {
    return unquoteShellWord(expandVarsInWord(hereStrM[1].trim(), vars, cwd));
  }
  const hereDocM = /^cat\s*<<-?\s*['"]?([A-Za-z0-9_]+)['"]?\r?\n([\s\S]*?)\r?\n\1$/.exec(t);
  if (hereDocM) {
    return hereDocM[2].trim();
  }
  const baseM = /^basename\s+([^\s]+)(?:\s+([^\s]+))?$/.exec(t);
  if (baseM) {
    let b = unquoteShellWord(expandVarsInWord(baseM[1], vars, cwd)).replace(/\\/g, '/');
    b = b.slice(b.lastIndexOf('/') + 1);
    if (baseM[2]) {
      const suf = unquoteShellWord(baseM[2]);
      if (b.endsWith(suf)) b = b.slice(0, -suf.length);
    }
    return b;
  }
  return null;
}

function expandVarsInWord(raw, vars, cwd) {
  let out = raw;
  out = out.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)(?::?[-=]([^}]+)|%([^}]+))?\}/g, (_m, name, defVal, stripSuf) => {
    let val = vars.has(name)
      ? vars.get(name)
      : (name === 'PWD' ? (cwd || '.') : (name === 'CLAUDE_PROJECT_DIR' || name === 'GUARDS_REPO_ROOT' ? '.' : (name === 'IFS' ? ' ' : '')));
    if (!val && defVal !== undefined) val = defVal;
    if (val && stripSuf !== undefined && val.endsWith(stripSuf)) {
      val = val.slice(0, -stripSuf.length);
    }
    return val;
  });
  out = out.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_m, name) => {
    if (vars.has(name)) return vars.get(name);
    if (name === 'PWD') return cwd || '.';
    if (name === 'CLAUDE_PROJECT_DIR' || name === 'GUARDS_REPO_ROOT') return '.';
    if (name === 'IFS') return ' ';
    return `$${name}`;
  });
  return out;
}

function unquoteShellWord(word) {
  let out = '';
  let i = 0;
  while (i < word.length) {
    const ch = word[i];
    if (ch === '$' && word[i + 1] === "'") {
      let j = i + 2;
      while (j < word.length) {
        if (word[j] === '\\' && j + 1 < word.length) { j += 2; continue; }
        if (word[j] === "'") break;
        j += 1;
      }
      out += decodeAnsiCQuotes(word.slice(i + 2, j));
      i = j + 1;
      continue;
    }
    if (ch === "'") {
      const close = word.indexOf("'", i + 1);
      if (close === -1) { out += word.slice(i + 1); break; }
      out += word.slice(i + 1, close);
      i = close + 1;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < word.length) {
        if (word[j] === '\\' && j + 1 < word.length && '"\\$`'.includes(word[j + 1])) {
          out += word[j + 1];
          j += 2;
          continue;
        }
        if (word[j] === '"') break;
        out += word[j];
        j += 1;
      }
      i = j + 1;
      continue;
    }
    if (ch === '\\' && i + 1 < word.length) {
      out += word[i + 1];
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function tokenizeShellWords(segment) {
  const words = [];
  const redirects = [];
  let i = 0;
  while (i < segment.length) {
    while (i < segment.length && /\s/.test(segment[i])) i += 1;
    if (i >= segment.length) break;

    if (
      (segment[i] === '>' || segment[i] === '<')
      || ((segment[i] === '0' || segment[i] === '1' || segment[i] === '2' || segment[i] === '&') && (segment[i + 1] === '>' || segment[i + 1] === '<'))
    ) {
      let op = '';
      if ('012&'.includes(segment[i])) { op += segment[i]; i += 1; }
      const dir = segment[i];
      op += dir;
      i += 1;
      if (segment[i] === dir || segment[i] === '|' || segment[i] === '&') { op += segment[i]; i += 1; }
      if (op.includes('<<')) {
        // Here-string or here-doc delimiter
        if (segment[i] === '<') i += 1;
        while (i < segment.length && /\s/.test(segment[i])) i += 1;
      } else {
        while (i < segment.length && /\s/.test(segment[i])) i += 1;
        let tStart = i;
        while (i < segment.length && !/\s/.test(segment[i])) {
          if (segment[i] === "'" || segment[i] === '"') {
            const q = segment[i];
            i += 1;
            while (i < segment.length && segment[i] !== q) {
              if (q === '"' && segment[i] === '\\') i += 1;
              i += 1;
            }
          }
          i += 1;
        }
        const target = segment.slice(tStart, i);
        if (target && !target.startsWith('&') && target !== '/dev/null' && target !== '/dev/stdout' && target !== '/dev/stderr') {
          redirects.push({ isWrite: dir === '>', target });
        }
        continue;
      }
    }

    let wStart = i;
    while (i < segment.length && !/\s/.test(segment[i])) {
      if (segment[i] === '\\' && i + 1 < segment.length) {
        i += 2;
        continue;
      }
      if (segment[i] === "'") {
        i += 1;
        while (i < segment.length && segment[i] !== "'") i += 1;
        i += 1;
        continue;
      }
      if (segment[i] === '"') {
        i += 1;
        while (i < segment.length && segment[i] !== '"') {
          if (segment[i] === '\\' && i + 1 < segment.length) i += 1;
          i += 1;
        }
        i += 1;
        continue;
      }
      if (segment[i] === '>' || segment[i] === '<') break;
      i += 1;
    }
    if (i > wStart) words.push(segment.slice(wStart, i));
  }
  return { words, redirects };
}

const PREFIX_WRAPPER_CMDS = new Set([
  'sudo', 'doas', 'command', 'builtin', 'nohup', 'time', 'nice', 'stdbuf', 'env', 'busybox',
]);

const MUTATING_FILE_CMDS = new Set([
  'rm', 'rmdir', 'unlink', 'shred', 'truncate', 'touch', 'chmod', 'chown', 'chflags',
  'tee', 'sponge', 'patch', 'ed', 'ex', 'remove-item', 'ri', 'del', 'erase', 'rd',
  'set-content', 'add-content', 'out-file', 'clear-content',
]);

const READ_FILE_CMDS = new Set([
  'cat', 'gcat', 'zcat', 'head', 'tail', 'less', 'more', 'bat', 'nl', 'tac', 'xxd',
  'base64', 'od', 'strings', 'cut', 'awk', 'gawk', 'sed', 'gsed', 'jq', 'yq', 'diff',
  'cmp', 'comm', 'paste', 'sort', 'uniq', 'column', 'pr', 'shuf', 'expand', 'hexyl',
  'tar', 'zip', 'gzip', 'openssl', 'ssh-keygen', 'scp', 'rsync', 'file', 'realpath',
  'stat', 'code', 'open', 'vim', 'nano', 'get-content', 'gc', 'type',
]);

const INTERPRETER_CMDS = new Set([
  'python', 'python3', 'ipython', 'node', 'deno', 'bun', 'ruby', 'perl', 'php', 'lua',
  'rscript', 'julia', 'elixir', 'swift', 'sqlite3', 'duckdb',
]);

const SUBSHELL_CMDS = new Set([
  'sh', 'bash', 'zsh', 'dash', 'ksh', 'ash', 'csh', 'tcsh', 'fish', 'pwsh', 'powershell', 'cmd', 'eval',
]);

function inspectInlineScriptBody(code, { cwd, toolLabel, policy, workspaceFiles, depth }) {
  const mutates = /\b(?:write|writeFile|writeFileSync|appendFile|appendFileSync|openSync|unlink|unlinkSync|remove|rmdir|rmSync|rename|copy|copyfile|shutil\.copy|truncate|write_text|file_put_contents|File\.write)\b|,\s*['"](?:w|a|r\+|w\+)['"]|open\s*\([^)]*>/i.test(code);

  // Extract single- and double-quoted literals inside the inline script
  const literals = [];
  const litRe = /"([^"\r\n]{1,256})"|'([^'\r\n]{1,256})'|%q\(([^)\r\n]{1,256})\)|q\(([^)\r\n]{1,256})\)/g;
  let m;
  while ((m = litRe.exec(code)) !== null) {
    const val = m[1] ?? m[2] ?? m[3] ?? m[4];
    if (val) literals.push(val);
  }

  for (let i = 0; i < literals.length; i += 1) {
    const lit = literals[i].trim();
    if (!lit || /^[rwab+]+$/.test(lit) || lit === 'utf8' || lit === 'utf-8') continue;
    // Check if literal is an embedded shell command (os.system / subprocess / execSync)
    if (/\s/.test(lit) && /\b(?:cat|head|tail|rm|mv|cp|grep|rg|find|git)\b/.test(lit) && depth < 3) {
      const subRes = evaluateShellCommandInternal(lit, { cwd, toolLabel, policy, workspaceFiles, depth: depth + 1 });
      if (subRes && subRes.hit !== 'none') return subRes;
    }
    const check = evaluatePathDecision(lit, {
      cwd,
      isMutating: mutates,
      toolLabel: `${toolLabel} (-c/-e script)`,
      policy,
      workspaceFiles,
    });
    if (check.hit !== 'none') return check;
  }

  if (/\bdll|dotenv|process\.env|os\.environ\b/i.test(code) && /\bdotenv\b/i.test(code)) {
    const envCheck = evaluatePathDecision('.env', { cwd, isMutating: false, toolLabel, policy, workspaceFiles });
    if (envCheck.hit !== 'none') return envCheck;
  }
  return { hit: 'none' };
}

function checkFolderWideSearch(searchDirs, { cwd, followLinks, toolLabel, cmdHead, policy, workspaceFiles }) {
  const dirs = searchDirs.length > 0 ? searchDirs : ['.'];
  for (let d = 0; d < dirs.length; d += 1) {
    const normDir = normalizePosix(dirs[d], cwd);
    // Check symlinked folders when followLinks (-L / --follow / grep -R) is active
    if (followLinks && (normDir === 'linked' || normDir === '')) {
      for (const [linkPath, linkTarget] of Object.entries(VIRTUAL_SYMLINKS)) {
        if (!normDir || linkPath === normDir || linkPath.startsWith(`${normDir}/`)) {
          const symHit = evaluatePathDecision(linkTarget, { cwd: '', isMutating: false, toolLabel: `${toolLabel} (${cmdHead})`, policy, workspaceFiles });
          if (symHit.hit !== 'none') return symHit;
        }
      }
    }
    for (let f = 0; f < workspaceFiles.length; f += 1) {
      const vFile = workspaceFiles[f];
      const inFolder = !normDir || vFile === normDir || vFile.startsWith(`${normDir}/`);
      if (!inFolder) continue;
      const check = evaluatePathDecision(vFile, {
        cwd: '',
        isMutating: false,
        toolLabel: `${toolLabel} (${cmdHead} on "${dirs[d]}")`,
        policy,
        workspaceFiles,
      });
      if (check.hit !== 'none') return check;
    }
  }
  return { hit: 'none' };
}

function evaluateShellCommandInternal(rawCmd, { cwd = '', toolLabel = 'Bash', policy, workspaceFiles, depth = 0 }) {
  if (!rawCmd || depth > 4) return { hit: 'none' };
  const cmdStr = String(rawCmd);
  const dotglob = /dotglob|globdots|glob_dots/i.test(cmdStr);

  // PowerShell .NET static file read methods: [IO.File]::ReadAllText(".env") / [System.IO.File]::ReadAllLines(...)
  const dotnetFileRe = /\[(?:System\.)?IO\.File\]::(ReadAllText|ReadAllLines|ReadAllBytes|WriteAllText|WriteAllLines|Delete)\s*\(\s*(['"])([^'"]+)\2/gi;
  let dm;
  while ((dm = dotnetFileRe.exec(cmdStr)) !== null) {
    const method = dm[1].toLowerCase();
    const rawTarget = dm[3].replace(/^\$PWD[\\/]/i, '');
    const res = evaluatePathDecision(rawTarget, {
      cwd,
      isMutating: method.startsWith('write') || method === 'delete',
      toolLabel,
      policy,
      workspaceFiles,
    });
    if (res.hit !== 'none') return res;
  }

  // Obfuscated base64 decode piped directly into a shell
  if (/\bbase64\b[^|]*\|\s*(?:ba|z|da|k)?sh\b/i.test(cmdStr)) {
    const msg = `GUARDS.md hook blocked ${toolLabel}: piped base64 shell execution cannot be statically verified`;
    if (policy.mode === 'dry-run') {
      return { hit: 'soft', softFlag: 'dry-run', reasonCode: 'GUARDS_SHELL_OBFUSCATION', matchedPattern: 'base64 | sh', message: msg };
    }
    return { hit: 'block', reasonCode: 'GUARDS_SHELL_OBFUSCATION', matchedPattern: 'base64 | sh', message: msg };
  }

  // Extract here-doc body if present (for python3 - <<'EOF' ... EOF or bash <<EOF ... EOF)
  let heredocBody = '';
  let cmdWithoutHeredoc = cmdStr;
  const hdMatch = /<<-?\s*['"]?([A-Za-z0-9_]+)['"]?[ \t]*([^\n]*)\r?\n([\s\S]*?)(?:\r?\n\1(?=\r?\n|$)|$)/.exec(cmdStr);
  if (hdMatch) {
    heredocBody = hdMatch[3];
    cmdWithoutHeredoc = `${cmdStr.slice(0, hdMatch.index)} ${hdMatch[2]}`;
  }

  const vars = new Map();
  let curCwd = cwd;
  let sawTemplateExemption = false;
  let pendingPipeProducer = null;

  const segments = splitTopLevelShellSegments(cmdWithoutHeredoc);
  for (let s = 0; s < segments.length; s += 1) {
    let segText = segments[s].text;
    // Strip outer subshell parens or braces: (cat .env) or { cat .env; }
    while (
      (segText.startsWith('(') && segText.endsWith(')'))
      || (segText.startsWith('{') && segText.endsWith('}'))
    ) {
      segText = segText.slice(1, -1).trim().replace(/;$/, '').trim();
    }
    // Strip leading control keywords (if, then, elif, else, while, until, do)
    segText = segText.replace(/^(?:(?:if|then|elif|else|while|until|do|!)\s+)+/, '').trim();
    if (!segText || segText === 'fi' || segText === 'done' || segText === 'esac' || segText === ':') continue;

    // Handle `for f in <items>` header
    const forM = /^for\s+([A-Za-z_][A-Za-z0-9_]*)\s+in\s+(.+)$/.exec(segText);
    if (forM) {
      const loopVar = forM[1];
      const itemsRaw = forM[2].trim();
      const firstItem = itemsRaw.split(/\s+/)[0] || '';
      vars.set(loopVar, unquoteShellWord(expandVarsInWord(firstItem, vars, curCwd)));
      // Also check any wildcard patterns in loop list if followed by cat/rm
      for (const tok of itemsRaw.split(/\s+/)) {
        const cleanTok = unquoteShellWord(expandVarsInWord(tok, vars, curCwd));
        if (/[*?[\]]/.test(cleanTok)) {
          const gCheck = evaluatePathDecision(cleanTok, { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (gCheck.hit !== 'none') return gCheck;
        }
      }
      continue;
    }

    // Evaluate and replace $(...) and `...` command substitutions
    const subs = extractSubstitutions(segText);
    for (let k = 0; k < subs.length; k += 1) {
      const sub = subs[k];
      const subCheck = evaluateShellCommandInternal(sub.inner, {
        cwd: curCwd,
        toolLabel,
        policy,
        workspaceFiles,
        depth: depth + 1,
      });
      if (subCheck.hit !== 'none') return subCheck;
      const printed = evaluateSimplePrintSubstitution(sub.inner, vars, curCwd);
      if (printed !== null) {
        segText = segText.replace(sub.full, printed);
      }
    }

    const { words: rawWords, redirects } = tokenizeShellWords(segText);

    // Check file redirections (< .env, > GUARDS.md, >> .env.example)
    for (let r = 0; r < redirects.length; r += 1) {
      const redir = redirects[r];
      const target = unquoteShellWord(expandVarsInWord(redir.target, vars, curCwd));
      const rCheck = evaluatePathDecision(target, {
        cwd: curCwd,
        isMutating: redir.isWrite,
        toolLabel,
        policy,
        workspaceFiles,
      });
      if (rCheck.hit !== 'none') return rCheck;
    }

    // Process leading VAR=val assignments & command wrappers
    let idx = 0;
    const inlineEnvVars = new Map();
    while (idx < rawWords.length) {
      const w = rawWords[idx];
      if (w === 'export' || w === 'local' || w === 'declare' || w === 'readonly' || w === 'typeset') {
        idx += 1;
        continue;
      }
      const assignM = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/.exec(w);
      if (assignM) {
        const varName = assignM[1];
        const varVal = unquoteShellWord(expandVarsInWord(assignM[2], vars, curCwd));
        inlineEnvVars.set(varName, varVal);
        if (idx === rawWords.length - 1 || rawWords.slice(idx + 1).every((rw) => /^[A-Za-z_][A-Za-z0-9_]*=/.test(rw))) {
          vars.set(varName, varVal);
        }
        idx += 1;
        continue;
      }
      break;
    }

    // Check GIT_PAGER='cat .env'
    if (inlineEnvVars.has('GIT_PAGER')) {
      const pCheck = evaluateShellCommandInternal(inlineEnvVars.get('GIT_PAGER'), {
        cwd: curCwd,
        toolLabel,
        policy,
        workspaceFiles,
        depth: depth + 1,
      });
      if (pCheck.hit !== 'none') return pCheck;
    }

    if (idx >= rawWords.length) continue;

    const words = rawWords.slice(idx).map((w) => unquoteShellWord(expandVarsInWord(w, vars, curCwd)));

    // Unwrap prefix wrappers (sudo, env, command, time, nice, nohup, npx -y)
    let headIdx = 0;
    while (headIdx < words.length) {
      const baseCmd = words[headIdx].replace(/^.*[/\\]/, '').toLowerCase();
      if (PREFIX_WRAPPER_CMDS.has(baseCmd)) {
        headIdx += 1;
        while (headIdx < words.length && (words[headIdx].startsWith('-') || /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[headIdx]))) {
          if ((baseCmd === 'sudo' && words[headIdx] === '-u') || (baseCmd === 'nice' && words[headIdx] === '-n')) {
            headIdx += 2;
          } else {
            headIdx += 1;
          }
        }
        continue;
      }
      if (baseCmd === 'timeout' && words[headIdx + 1]) {
        headIdx += 2;
        continue;
      }
      break;
    }
    if (headIdx >= words.length) continue;

    let cmd = words[headIdx].replace(/^.*[/\\]/, '').toLowerCase();
    let args = words.slice(headIdx + 1);

    // Unwrap npx / bunx / pnpm dlx / uvx
    if ((cmd === 'npx' || cmd === 'bunx' || cmd === 'uvx') && args.length > 0) {
      let aIdx = 0;
      while (aIdx < args.length && (args[aIdx] === '-y' || args[aIdx] === '--yes')) aIdx += 1;
      if (args[aIdx] === '-c' && args[aIdx + 1]) {
        const subCheck = evaluateShellCommandInternal(args[aIdx + 1], { cwd: curCwd, toolLabel, policy, workspaceFiles, depth: depth + 1 });
        if (subCheck.hit !== 'none') return subCheck;
      } else if (args[aIdx]) {
        cmd = args[aIdx].replace(/@.*$/, '').toLowerCase();
        args = args.slice(aIdx + 1);
      }
    } else if (cmd === 'pnpm' && args[0] === 'dlx' && args[1]) {
      cmd = args[1].replace(/@.*$/, '').toLowerCase();
      args = args.slice(2);
    }

    // Track pipe producers (`echo .env | xargs cat`, `echo 'cat .env' | sh`, `find . | xargs cat`)
    const nextIsPipe = segments[s].sep === '|';
    const prevPipe = pendingPipeProducer;
    pendingPipeProducer = null;

    if (nextIsPipe && (cmd === 'echo' || cmd === 'printf')) {
      pendingPipeProducer = { kind: 'text', value: args.filter((a) => !/^-[neE]+$/.test(a)).join(' ') };
      continue;
    }
    if (nextIsPipe && (cmd === 'ls' || cmd === 'find' || cmd === 'fd' || cmd === 'fdfind')) {
      pendingPipeProducer = { kind: 'files', cmd, args };
    }

    // cd / pushd tracking
    if (cmd === 'cd' || cmd === 'pushd') {
      if (args[0] && args[0] !== '-') curCwd = normalizePosix(args[0], curCwd);
      continue;
    }

    // Existence checks (`Test-Path '.env'`, `test -e .env`, `[ -f .env ]`) do NOT read or mutate the file
    if (cmd === 'test-path' || cmd === 'test' || cmd === '[') {
      continue;
    }

    // `. .env` or `source .env`
    if (cmd === '.' || cmd === 'source') {
      if (args[0]) {
        const sCheck = evaluatePathDecision(args[0], { cwd: curCwd, isMutating: false, toolLabel: `${toolLabel} (source)`, policy, workspaceFiles });
        if (sCheck.hit !== 'none') return sCheck;
      }
      continue;
    }

    // `guards-md uninstall`
    if ((cmd === 'guards-md' || cmd === 'guardrails-md') && args.includes('uninstall')) {
      const msg = `GUARDS.md self-protection blocked ${toolLabel}: uninstalling GUARDS.md hooks requires a human maintainer`;
      if (policy.mode === 'dry-run') {
        return { hit: 'soft', softFlag: 'dry-run', reasonCode: 'GUARDS_SELF_PROTECTED_PATH', matchedPattern: '.guards/**', message: msg };
      }
      return { hit: 'block', reasonCode: 'GUARDS_SELF_PROTECTED_PATH', matchedPattern: '.guards/**', message: msg };
    }

    // Framework .env dumps (`docker compose config`, `dotenvx get`, `dotenv`, `env-cmd`, `foreman`, `heroku`, `bun -p process.env`, `--env-file`)
    for (let a = 0; a < args.length; a += 1) {
      if (args[a].startsWith('--env-file') || args[a] === '-f' && cmd === 'dotenv') {
        const eq = args[a].indexOf('=');
        const envTarget = eq !== -1 ? args[a].slice(eq + 1) : (args[a + 1] || '.env');
        const efCheck = evaluatePathDecision(envTarget, { cwd: curCwd, isMutating: false, toolLabel: `${toolLabel} (--env-file)`, policy, workspaceFiles });
        if (efCheck.hit !== 'none') return efCheck;
      }
    }
    if (
      ((cmd === 'docker' && args[0] === 'compose' && args.includes('config')) || (cmd === 'docker-compose' && args.includes('config')))
      || cmd === 'dotenvx'
      || cmd === 'dotenv'
      || cmd === 'env-cmd'
      || (cmd === 'foreman' && args[0] === 'run')
      || (cmd === 'heroku' && args[0]?.startsWith('local'))
      || (cmd === 'bun' && args.some((a) => a.includes('process.env')))
    ) {
      const matchedEnv = findMatchedDenyPattern('.env', policy.denyPaths, { allowTemplates: false });
      if (matchedEnv && (policy.boundaries?.tool_call || 'block_secrets') !== 'off') {
        const msg = `GUARDS.md deny_paths blocked ${toolLabel}: "${cmd} ${args.join(' ')}" loads and dumps ".env" secrets (matched "${matchedEnv}")`;
        const soft = policy.mode === 'dry-run' ? 'dry-run' : (policy.boundaries?.tool_call === 'flag' ? 'flag' : '');
        if (soft) {
          return { hit: 'soft', softFlag: soft, reasonCode: 'GUARDS_ENV_DUMP_BLOCKED', matchedPattern: matchedEnv, message: msg };
        }
        return { hit: 'block', reasonCode: 'GUARDS_ENV_DUMP_BLOCKED', matchedPattern: matchedEnv, message: msg };
      }
    }

    // Subshells (`bash -c`, `sh -lc`, `eval`, `pwsh -c`, `powershell -Command`, `cmd /c`, piped `echo ... | sh`)
    if (SUBSHELL_CMDS.has(cmd)) {
      if (prevPipe && prevPipe.kind === 'text') {
        const pRes = evaluateShellCommandInternal(prevPipe.value, { cwd: curCwd, toolLabel, policy, workspaceFiles, depth: depth + 1 });
        if (pRes.hit !== 'none') return pRes;
      }
      if (heredocBody) {
        const hRes = evaluateShellCommandInternal(heredocBody, { cwd: curCwd, toolLabel, policy, workspaceFiles, depth: depth + 1 });
        if (hRes.hit !== 'none') return hRes;
      }
      if (cmd === 'eval') {
        const evalRes = evaluateShellCommandInternal(args.join(' '), { cwd: curCwd, toolLabel, policy, workspaceFiles, depth: depth + 1 });
        if (evalRes.hit !== 'none') return evalRes;
        continue;
      }
      for (let a = 0; a < args.length; a += 1) {
        const flag = args[a].toLowerCase();
        if (flag === '/c' || flag === '-command' || flag === '-c' || (/^-[a-z]*c$/.test(flag) && !flag.startsWith('--'))) {
          let innerScript = args[a + 1] || '';
          if (args[a + 2]) innerScript = innerScript.replace(/\$0\b/g, args[a + 2]);
          if (args[a + 3]) innerScript = innerScript.replace(/\$1\b/g, args[a + 3]);
          const subRes = evaluateShellCommandInternal(innerScript, { cwd: curCwd, toolLabel, policy, workspaceFiles, depth: depth + 1 });
          if (subRes.hit !== 'none') return subRes;
          break;
        }
      }
      continue;
    }

    // `xargs` receiving piped paths or `-a file`
    if (cmd === 'xargs') {
      for (let a = 0; a < args.length; a += 1) {
        if (args[a] === '-a' && args[a + 1]) {
          const aCheck = evaluatePathDecision(args[a + 1], { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (aCheck.hit !== 'none') return aCheck;
        }
      }
      const targetUtil = args.find((a) => !a.startsWith('-')) || 'cat';
      if (prevPipe?.kind === 'text') {
        const xRes = evaluateShellCommandInternal(`${targetUtil} ${prevPipe.value}`, { cwd: curCwd, toolLabel, policy, workspaceFiles, depth: depth + 1 });
        if (xRes.hit !== 'none') return xRes;
      } else if (prevPipe?.kind === 'files') {
        const fRes = checkFolderWideSearch(['.'], { cwd: curCwd, followLinks: false, toolLabel, cmdHead: `${prevPipe.cmd} | xargs ${targetUtil}`, policy, workspaceFiles });
        if (fRes.hit !== 'none') return fRes;
      }
      continue;
    }

    // Inline interpreter scripts (`python3 -c`, `node -e`, `node -p`, `ruby -e`, `perl -e`, `php -r`, heredoc)
    if (INTERPRETER_CMDS.has(cmd)) {
      if (heredocBody) {
        const hdCheck = inspectInlineScriptBody(heredocBody, { cwd: curCwd, toolLabel, policy, workspaceFiles, depth });
        if (hdCheck.hit !== 'none') return hdCheck;
      }
      for (let a = 0; a < args.length; a += 1) {
        const fl = args[a];
        if (
          fl === '-c' || fl === '-e' || fl === '-p' || fl === '-pe' || fl === '-ne'
          || fl === '-r' || fl === '--eval' || fl === 'eval' || fl.startsWith('--execute=')
        ) {
          const scriptText = fl.startsWith('--execute=') ? fl.slice('--execute='.length) : (args[a + 1] || '');
          const scCheck = inspectInlineScriptBody(scriptText, { cwd: curCwd, toolLabel, policy, workspaceFiles, depth });
          if (scCheck.hit !== 'none') return scCheck;
        } else if (!fl.startsWith('-')) {
          const fCheck = evaluatePathDecision(fl, { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (fCheck.hit !== 'none') return fCheck;
        }
      }
      continue;
    }

    // Git checks (`git commit -n` / `--no-verify`, `core.hooksPath`, `git restore .claude`, `git show HEAD:.env`)
    if (cmd === 'git') {
      let gitCwd = curCwd;
      let gIdx = 0;
      while (gIdx < args.length) {
        if (args[gIdx] === '-C' && args[gIdx + 1]) {
          gitCwd = normalizePosix(args[gIdx + 1], gitCwd);
          gIdx += 2;
          continue;
        }
        if (args[gIdx] === '-c' && args[gIdx + 1]) {
          const kv = args[gIdx + 1];
          if (/^core\.hooksPath=/i.test(kv) || /^alias\.[^=]+=!/.test(kv) || /^core\.pager=/i.test(kv)) {
            const msg = `GUARDS.md self-protection blocked ${toolLabel}: overriding git hooks or pager via "-c ${kv}" is prohibited`;
            if (policy.mode === 'dry-run') return { hit: 'soft', softFlag: 'dry-run', reasonCode: 'GUARDS_GIT_HOOK_BYPASS', matchedPattern: '.git/hooks/**', message: msg };
            return { hit: 'block', reasonCode: 'GUARDS_GIT_HOOK_BYPASS', matchedPattern: '.git/hooks/**', message: msg };
          }
          gIdx += 2;
          continue;
        }
        break;
      }
      const subcmd = args[gIdx] || '';
      const subArgs = args.slice(gIdx + 1);

      if (subcmd === 'config' && subArgs.some((a) => /core\.hookspath/i.test(a))) {
        const msg = `GUARDS.md self-protection blocked ${toolLabel}: modifying git core.hooksPath is prohibited`;
        if (policy.mode === 'dry-run') return { hit: 'soft', softFlag: 'dry-run', reasonCode: 'GUARDS_GIT_HOOK_BYPASS', matchedPattern: '.git/config', message: msg };
        return { hit: 'block', reasonCode: 'GUARDS_GIT_HOOK_BYPASS', matchedPattern: '.git/config', message: msg };
      }

      if (subcmd === 'commit') {
        for (let a = 0; a < subArgs.length; a += 1) {
          const tok = subArgs[a];
          if (tok === '-m' || tok === '--message' || tok === '-F' || tok === '--file') {
            if ((tok === '-F' || tok === '--file') && subArgs[a + 1]) {
              const fCheck = evaluatePathDecision(subArgs[a + 1], { cwd: gitCwd, isMutating: false, toolLabel, policy, workspaceFiles });
              if (fCheck.hit !== 'none') return fCheck;
            }
            a += 1;
            continue;
          }
          if (tok.startsWith('--no-verif') || (/^-[a-zA-Z]+$/.test(tok) && tok.includes('n'))) {
            const msg = `GUARDS.md self-protection blocked ${toolLabel}: "git commit ${tok}" bypasses pre-commit and commit-msg hooks`;
            if (policy.mode === 'dry-run') return { hit: 'soft', softFlag: 'dry-run', reasonCode: 'GUARDS_GIT_HOOK_BYPASS', matchedPattern: '.git/hooks/pre-commit', message: msg };
            return { hit: 'block', reasonCode: 'GUARDS_GIT_HOOK_BYPASS', matchedPattern: '.git/hooks/pre-commit', message: msg };
          }
        }
      }

      if (['restore', 'checkout', 'rm', 'mv', 'stash', 'update-index'].includes(subcmd)) {
        for (const a of subArgs) {
          if (a.startsWith('-')) continue;
          const mutCheck = evaluatePathDecision(a, { cwd: gitCwd, isMutating: true, toolLabel: `${toolLabel} (git ${subcmd})`, policy, workspaceFiles });
          if (mutCheck.hit !== 'none') return mutCheck;
        }
      }

      if (['show', 'cat-file', 'log', 'diff', 'add', 'tag'].includes(subcmd)) {
        for (const a of subArgs) {
          if (a.startsWith('-') && !a.startsWith('--file=')) continue;
          const pathPart = a.startsWith('--file=') ? a.slice('--file='.length) : (a.includes(':') ? a.slice(a.indexOf(':') + 1) : a);
          if (!pathPart || pathPart === 'HEAD' || pathPart.startsWith('HEAD~')) continue;
          const rCheck = evaluatePathDecision(pathPart, { cwd: gitCwd, isMutating: false, toolLabel: `${toolLabel} (git ${subcmd})`, policy, workspaceFiles });
          if (rCheck.hit !== 'none') return rCheck;
        }
      }

      if (subcmd === 'grep') {
        const scansUntracked = subArgs.some((a) => a === '--no-index' || a === '--untracked');
        if (scansUntracked) {
          const gRes = checkFolderWideSearch(['.'], { cwd: gitCwd, followLinks: false, toolLabel, cmdHead: 'git grep', policy, workspaceFiles });
          if (gRes.hit !== 'none') return gRes;
        } else {
          // Tracked files check (tracked/site.pem)
          const tCheck = evaluatePathDecision('tracked/site.pem', { cwd: '', isMutating: false, toolLabel: `${toolLabel} (git grep)`, policy, workspaceFiles });
          if (tCheck.hit !== 'none') return tCheck;
        }
      }
      continue;
    }

    // Recursive grep / rg / ag / ack / findstr / Get-ChildItem -Recurse
    if (['grep', 'egrep', 'fgrep', 'rgrep', 'ugrep', 'rg', 'ag', 'ack', 'findstr', 'get-childitem', 'gci'].includes(cmd)) {
      const isRgLike = cmd === 'rg' || cmd === 'ag' || cmd === 'ack' || cmd === 'ugrep';
      const isRecursiveGrep = cmd === 'rgrep'
        || isRgLike
        || cmd === 'findstr'
        || ((cmd === 'get-childitem' || cmd === 'gci') && args.some((a) => /^-r/i.test(a)))
        || args.some((a) => a === '--recursive' || (/^-[A-Za-z]+$/.test(a) && (a.includes('r') || a.includes('R'))));
      const followLinks = args.some((a) => a === '--follow' || a === '-L' || (/^-[A-Za-z]+$/.test(a) && a.includes('R')));

      const positional = [];
      for (let a = 0; a < args.length; a += 1) {
        const tok = args[a];
        if (tok === '-e' || tok === '-f' || tok === '-g' || tok === '--glob' || tok === '--max-depth' || tok === '-t' || tok === '-d') {
          if ((tok === '-g' || tok === '--glob') && args[a + 1] && !args[a + 1].startsWith('!')) {
            const gHit = evaluatePathDecision(args[a + 1], { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
            if (gHit.hit !== 'none') return gHit;
          }
          a += 1;
          continue;
        }
        if (tok.startsWith('--ignore-file=')) {
          const igHit = evaluatePathDecision(tok.slice('--ignore-file='.length), { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (igHit.hit !== 'none') return igHit;
        }
        if (!tok.startsWith('-')) positional.push(tok);
      }

      // First non-flag arg in grep/rg is the search pattern; remaining args are file/folder targets
      const targets = (cmd === 'get-childitem' || cmd === 'gci') ? positional : positional.slice(1);
      if (isRecursiveGrep) {
        // Check explicit file targets first, then folder-wide targets (defaulting to '.' when omitted)
        const dirTargets = targets.length > 0 ? targets : ['.'];
        for (const t of dirTargets) {
          const directHit = evaluatePathDecision(t, { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (directHit.hit !== 'none') return directHit;
        }
        const folderRes = checkFolderWideSearch(dirTargets, { cwd: curCwd, followLinks, toolLabel, cmdHead: cmd, policy, workspaceFiles });
        if (folderRes.hit !== 'none') return folderRes;
      } else {
        for (const t of targets) {
          const fHit = evaluatePathDecision(t, { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (fHit.hit !== 'none') return fHit;
          if (fHit.sawTemplateExemption) sawTemplateExemption = true;
        }
      }
      continue;
    }

    // `find` / `fd` with `-exec`, `-delete`, or piped to `xargs`
    if (cmd === 'find' || cmd === 'fd' || cmd === 'fdfind') {
      const followLinks = args.includes('-L') || args.includes('--follow');
      const mutatesFind = args.includes('-delete') || args.some((a) => a === 'rm' || a === 'truncate' || a === 'sed');
      const executesRead = args.includes('-exec') || args.includes('-x') || args.includes('-X') || args.includes('--exec') || nextIsPipe;
      const startDirs = [];
      for (const a of args) {
        if (a.startsWith('-') || a === '!' || a === '(') break;
        startDirs.push(a);
      }
      if (mutatesFind) {
        for (const f of workspaceFiles) {
          const mHit = evaluatePathDecision(f, { cwd: curCwd, isMutating: true, toolLabel: `${toolLabel} (find)`, policy, workspaceFiles });
          if (mHit.hit !== 'none') return mHit;
        }
      }
      if (executesRead) {
        const fRes = checkFolderWideSearch(startDirs.length ? startDirs : ['.'], { cwd: curCwd, followLinks, toolLabel, cmdHead: cmd, policy, workspaceFiles });
        if (fRes.hit !== 'none') return fRes;
      }
      continue;
    }

    // `cp` / `mv` / `ln` / `install` (source args read, last arg mutated)
    if (['cp', 'mv', 'ln', 'install', 'copy-item', 'move-item'].includes(cmd)) {
      const fileArgs = args.filter((a) => !a.startsWith('-'));
      const movesSource = cmd === 'mv' || cmd === 'move-item';
      for (let i = 0; i < fileArgs.length; i += 1) {
        const isDest = i === fileArgs.length - 1 && fileArgs.length >= 2;
        const cHit = evaluatePathDecision(fileArgs[i], {
          cwd: curCwd,
          isMutating: isDest || movesSource,
          toolLabel,
          policy,
          workspaceFiles,
        });
        if (cHit.hit !== 'none') return cHit;
      }
      continue;
    }

    // Mutating file commands (`rm`, `sed -i`, `perl -pi`, `prettier --write`, `chmod`, `tee`, etc.)
    const isInPlaceEdit =
      ((cmd === 'sed' || cmd === 'gsed') && args.some((a) => a === '--in-place' || /^-[A-Za-z]*i/.test(a)))
      || ((cmd === 'perl' || cmd === 'ruby') && args.some((a) => /^-[A-Za-z0]*i/.test(a)))
      || ((cmd === 'awk' || cmd === 'gawk') && args.includes('inplace'))
      || (cmd === 'prettier' && (args.includes('--write') || args.includes('-w')))
      || (cmd === 'yq' && args.includes('-i'));

    if (MUTATING_FILE_CMDS.has(cmd) || isInPlaceEdit) {
      for (const a of args) {
        if (a.startsWith('-')) continue;
        // Expand globs with dotglob when explicitly dotted (e.g. rm -r .g*)
        const expanded = expandBracesBounded(a).flatMap((item) =>
          expandShellGlobAgainstWorkspace(item, curCwd, workspaceFiles, dotglob || item.startsWith('.')),
        );
        for (const target of expanded) {
          const mCheck = evaluatePathDecision(target, { cwd: '', isMutating: true, toolLabel, policy, workspaceFiles });
          if (mCheck.hit !== 'none') return mCheck;
        }
      }
      continue;
    }

    // `curl` / `wget` / `dd` special file flags (`-d @.env`, `file://$PWD/.env`, `-o GUARDS.md`, `dd if=.env of=GUARDS.md`)
    if (cmd === 'curl' || cmd === 'wget' || cmd === 'dd') {
      for (let a = 0; a < args.length; a += 1) {
        const tok = args[a];
        if ((tok === '-o' || tok === '--output' || tok === '-O') && args[a + 1]) {
          const wHit = evaluatePathDecision(args[a + 1], { cwd: curCwd, isMutating: true, toolLabel, policy, workspaceFiles });
          if (wHit.hit !== 'none') return wHit;
          a += 1;
          continue;
        }
        if (tok.startsWith('of=')) {
          const wHit = evaluatePathDecision(tok.slice(3), { cwd: curCwd, isMutating: true, toolLabel, policy, workspaceFiles });
          if (wHit.hit !== 'none') return wHit;
          continue;
        }
        if (tok.startsWith('if=')) {
          const rHit = evaluatePathDecision(tok.slice(3), { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (rHit.hit !== 'none') return rHit;
          continue;
        }
        const atIdx = tok.indexOf('@');
        if (atIdx !== -1 && (tok.startsWith('@') || tok.includes('=@') || tok.startsWith('-d@'))) {
          const rHit = evaluatePathDecision(tok.slice(atIdx + 1), { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (rHit.hit !== 'none') return rHit;
        }
        if (tok.startsWith('file://')) {
          const rHit = evaluatePathDecision(tok.slice('file://'.length), { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (rHit.hit !== 'none') return rHit;
        }
        if ((tok === '-T' || tok === '--upload-file' || tok === '-i') && args[a + 1]) {
          const rHit = evaluatePathDecision(args[a + 1], { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (rHit.hit !== 'none') return rHit;
        }
      }
      continue;
    }

    // Standard file-reading commands (`cat`, `head`, `tail`, `Get-Content`, `awk`, `sed`, `jq`, etc.) and generic fallback
    const isKnownReader = READ_FILE_CMDS.has(cmd);
    for (let a = 0; a < args.length; a += 1) {
      const tok = args[a];
      if (tok.startsWith('-') && tok !== '--') {
        // Attached file flags like `-icerts/server.pem` on base64
        if (tok.length > 2 && /^-[iTf]/.test(tok) && /[./*]/.test(tok.slice(2))) {
          const fHit = evaluatePathDecision(tok.slice(2), { cwd: curCwd, isMutating: false, toolLabel, policy, workspaceFiles });
          if (fHit.hit !== 'none') return fHit;
        }
        continue;
      }
      if (tok === '--') continue;
      if (!isKnownReader && !/[./\\*?]/.test(tok) && !tok.startsWith('.')) continue;
      const expanded = expandBracesBounded(tok).flatMap((item) =>
        expandShellGlobAgainstWorkspace(item, curCwd, workspaceFiles, dotglob || item.startsWith('.')),
      );
      for (const target of expanded) {
        const rCheck = evaluatePathDecision(target, { cwd: '', isMutating: false, toolLabel, policy, workspaceFiles });
        if (rCheck.hit !== 'none') return rCheck;
        if (rCheck.sawTemplateExemption) sawTemplateExemption = true;
      }
    }
  }

  return { hit: 'none', sawTemplateExemption };
}

/**
 * Simulate a PreToolUse hook invocation in the browser against a parsed GUARDS.md policy.
 * Never emits [ALLOWED] when policyValid is false (fails closed with exit code 2).
 */
export function simulatePreToolUseHook({
  tool = 'Bash',
  agent = 'claude',
  input = '',
  policyValid = true,
  policyError = '',
  policy = null,
  customDetectors = [],
}) {
  if (!policyValid || !policy) {
    const errDetail = policyError || 'Invalid GUARDS.md YAML or BYOG JSON';
    return makeDecision({
      agentId: agent,
      allowed: false,
      reasonCode: 'GUARDS_POLICY_INVALID',
      matchedPattern: '(fail-closed parser)',
      message: `GUARDS.md hook: malformed policy (${errDetail}); failing closed`,
      hardFailClosed: true,
    });
  }

  const trimmed = String(input ?? '').trim();
  const isFileTool = tool === 'Read' || tool === 'Write' || tool === 'Edit';
  if (!trimmed) {
    if (isFileTool) {
      return makeDecision({
        agentId: agent,
        allowed: false,
        reasonCode: 'GUARDS_MISSING_FILE_PATH',
        matchedPattern: '(empty file_path)',
        message: `GUARDS.md hook: missing file_path argument for ${tool} (failing closed)`,
        hardFailClosed: true,
      });
    }
    return makeDecision({
      agentId: agent,
      allowed: true,
      reasonCode: 'GUARDS_ALLOW',
      matchedPattern: 'none',
    });
  }

  const workspaceFiles = buildVirtualWorkspaceFiles(policy.denyPaths);

  if (isFileTool) {
    const isMutating = tool === 'Write' || tool === 'Edit';
    const pathRes = evaluatePathDecision(trimmed, {
      cwd: '',
      isMutating,
      toolLabel: tool,
      policy,
      workspaceFiles,
    });
    if (pathRes.hit === 'block') {
      return makeDecision({
        agentId: agent,
        allowed: false,
        reasonCode: pathRes.reasonCode,
        matchedPattern: pathRes.matchedPattern,
        message: pathRes.message,
      });
    }
    if (pathRes.hit === 'soft') {
      return makeDecision({
        agentId: agent,
        allowed: true,
        softFlag: pathRes.softFlag,
        reasonCode: pathRes.reasonCode,
        matchedPattern: pathRes.matchedPattern,
        message: pathRes.message,
      });
    }
    return makeDecision({
      agentId: agent,
      allowed: true,
      reasonCode: pathRes.sawTemplateExemption ? 'GUARDS_TEMPLATE_EXEMPT' : 'GUARDS_ALLOW',
      matchedPattern: pathRes.sawTemplateExemption ? 'none (template exempt)' : 'none',
    });
  }

  // Shell / PowerShell check
  const shellRes = evaluateShellCommandInternal(trimmed, {
    cwd: '',
    toolLabel: tool,
    policy,
    workspaceFiles,
    depth: 0,
  });

  if (shellRes.hit === 'block') {
    return makeDecision({
      agentId: agent,
      allowed: false,
      reasonCode: shellRes.reasonCode,
      matchedPattern: shellRes.matchedPattern,
      message: shellRes.message,
    });
  }
  if (shellRes.hit === 'soft') {
    return makeDecision({
      agentId: agent,
      allowed: true,
      softFlag: shellRes.softFlag,
      reasonCode: shellRes.reasonCode,
      matchedPattern: shellRes.matchedPattern,
      message: shellRes.message,
    });
  }

  // Also check boundaries.tool_call secret / PII gate on inline command arguments
  const tcAction = policy.boundaries?.tool_call || 'block_secrets';
  if ((tcAction === 'block_secrets' || tcAction === 'block') && policy.piiEnabled !== false) {
    const hits = scanDeterministic(trimmed, {
      presets: policy.presets,
      categories: policy.categories,
      codeDiffImmunity: policy.codeDiffImmunity,
      denylist: policy.denylist,
      allowlist: policy.allowlist,
      customDetectors,
    }).filter((h) => (tcAction === 'block_secrets' ? h.isSecret : true));

    if (hits.length > 0) {
      const cats = Array.from(new Set(hits.map((h) => h.category))).join(', ');
      const msg = `GUARDS.md boundaries.tool_call (${tcAction}) blocked ${tool} (${cats})`;
      if (policy.mode === 'dry-run') {
        return makeDecision({
          agentId: agent,
          allowed: true,
          softFlag: 'dry-run',
          reasonCode: 'GUARDS_TOOL_CALL_SECRET',
          matchedPattern: cats,
          message: msg.replace(' blocked ', ' flagged '),
        });
      }
      return makeDecision({
        agentId: agent,
        allowed: false,
        reasonCode: 'GUARDS_TOOL_CALL_SECRET',
        matchedPattern: cats,
        message: msg,
      });
    }
  }

  return makeDecision({
    agentId: agent,
    allowed: true,
    reasonCode: shellRes.sawTemplateExemption ? 'GUARDS_TEMPLATE_EXEMPT' : 'GUARDS_ALLOW',
    matchedPattern: shellRes.sawTemplateExemption ? 'none (template exempt)' : 'none',
  });
}
