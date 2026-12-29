import {
  TIER0_CATEGORIES,
  buildDemoPresets,
  parseEditableGuardsPolicy,
  runAgentosGuardStream,
  runRandomCutEquivalence,
} from './tier0-engine.js?v=20261228d';

const PLAUSIBLE_IGNORE_KEY = 'plausible_ignore';

function hasBrowserPrivacySignal() {
  if (typeof navigator !== 'undefined') {
    if (navigator.globalPrivacyControl === true) return true;
    if (navigator.doNotTrack === '1' || navigator.doNotTrack === 'yes') return true;
  }
  if (typeof window !== 'undefined' && window.doNotTrack === '1') return true;
  return false;
}

function isPlausibleDisabled() {
  if (hasBrowserPrivacySignal()) return true;
  try {
    return localStorage.getItem(PLAUSIBLE_IGNORE_KEY) === 'true';
  } catch {
    return false;
  }
}

function cleanPlausibleUrl() {
  try {
    const u = new URL(window.location.href);
    const kept = new URLSearchParams();
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref']) {
      const v = u.searchParams.get(k);
      if (v) kept.set(k, v.slice(0, 120));
    }
    const qs = kept.toString();
    return `${u.origin}${u.pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return 'https://www.guards.md/';
  }
}

function trackGuardsSiteEvent(eventName, props) {
  if (isPlausibleDisabled()) return;
  try {
    fetch('/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        n: eventName,
        u: cleanPlausibleUrl(),
        d: 'guards.md',
        r: document.referrer || null,
        p: props && Object.keys(props).length ? props : undefined,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

function initCookielessPlausible() {
  const schedule = typeof window.requestIdleCallback === 'function'
    ? window.requestIdleCallback
    : (fn) => window.setTimeout(fn, 0);
  schedule(() => trackGuardsSiteEvent('pageview'));

  const host = document.getElementById('plausible-optout-host');
  if (!host) return;
  const renderOptOut = () => {
    host.innerHTML = '';
    if (hasBrowserPrivacySignal()) {
      const p = document.createElement('p');
      p.className = 'prose-muted';
      p.textContent = 'Browser privacy signal detected (Global Privacy Control or Do Not Track): cookieless visit counts are disabled automatically.';
      host.appendChild(p);
      return;
    }
    let ignored = false;
    try {
      ignored = localStorage.getItem(PLAUSIBLE_IGNORE_KEY) === 'true';
    } catch {}
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plain-btn';
    btn.textContent = ignored
      ? 'Re-enable cookieless visit counts on this browser'
      : 'Exclude this browser from cookieless visit counts';
    btn.addEventListener('click', () => {
      try {
        if (ignored) localStorage.removeItem(PLAUSIBLE_IGNORE_KEY);
        else localStorage.setItem(PLAUSIBLE_IGNORE_KEY, 'true');
      } catch {}
      renderOptOut();
    });
    host.appendChild(btn);
  };
  renderOptOut();
}

const EDITABLE_DEFAULT_POLICY = `---
guards_spec: "1.0"
mode: enforce
boundaries:
  input: redact
  tool_call: block_secrets
  tool_output: redact
  stream_output: redact
  memory_write: verify_and_redact
pii_redaction:
  presets: [secrets, pii, financial, clinical]
  code_diff_immunity: true
  holdback_chars: 256
premise_guard:
  enabled: true
  cue_gate: true
  min_confidence: 0.7
  revisions: allow
  fail_open: true
---`;

const STACK_EXAMPLES = [
  {
    id: 'openai-sdk',
    label: 'OpenAI SDK',
    file: 'openai-guarded-loop.ts',
    deps: 'Requires openai, guards-sdk@1.1.0',
    code: `import { readFileSync } from 'node:fs';
import OpenAI from 'openai';
import { createGuardPipeline, parseGuardsPolicy } from 'guards-sdk';

const client = new OpenAI();
const guards = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
});

export async function* streamGuardedReply(userPrompt: string) {
  const checkedPrompt = guards.guardInput(userPrompt);
  const stream = await client.chat.completions.create({
    model: 'gpt-4.1-mini',
    stream: true,
    messages: [{ role: 'user', content: checkedPrompt.text }],
  });

  async function* deltas() {
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) yield text;
    }
  }

  for await (const clearedChunk of guards.guardStream(deltas())) {
    yield clearedChunk;
  }
}`,
    note: 'Wraps OpenAI streaming deltas with a 256-character buffer so split keys are redacted before leaving the server.',
  },
  {
    id: 'anthropic-sdk',
    label: 'Anthropic SDK',
    file: 'anthropic-guarded-stream.ts',
    deps: 'Requires @anthropic-ai/sdk, guards-sdk@1.1.0',
    code: `import { readFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { createGuardPipeline, parseGuardsPolicy } from 'guards-sdk';

const anthropic = new Anthropic();
const guards = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
});

export async function* streamClaude(prompt: string) {
  const checkedIn = guards.guardInput(prompt);
  const stream = anthropic.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: checkedIn.text }],
  });

  async function* textDeltas() {
    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        yield event.delta.text;
      }
    }
  }

  for await (const clearedChunk of guards.guardStream(textDeltas())) {
    yield clearedChunk;
  }
}`,
    note: 'Checks inbound user text and outbound SSE deltas around Anthropic streams without changing orchestration code.',
  },
  {
    id: 'vercel-ai',
    label: 'Vercel AI SDK',
    file: 'app/api/chat/route.ts',
    deps: 'Requires ai, @ai-sdk/openai, guards-core@1.1.0 (zero node:* imports)',
    code: `import { streamText } from 'ai';
import { openai } from '@ai-sdk/openai';
import { createGuardPipeline, parseGuardsPolicy } from 'guards-core';
import guardsMdRaw from '../../../GUARDS.md?raw';

const guards = createGuardPipeline({
  policy: parseGuardsPolicy(guardsMdRaw),
});

export async function POST(req: Request) {
  const { prompt } = await req.json();
  const checkedIn = guards.guardInput(prompt);

  const result = streamText({
    model: openai('gpt-4.1-mini'),
    prompt: checkedIn.text,
  });

  const guardedBody = result.textStream
    .pipeThrough(guards.toTransformStream())
    .pipeThrough(new TextEncoderStream());

  return new Response(guardedBody, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}`,
    note: 'Pipes Web ReadableStream text chunks directly through guards.toTransformStream() in Cloudflare Workers, Vercel Edge, or Node.',
  },
  {
    id: 'python-stdlib',
    label: 'Python 3.9+ (stdlib)',
    file: 'fastapi_guards.py',
    deps: 'Requires fastapi, guards_md.py (0 pip dependencies in guards_md)',
    code: `from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from guards_md import guard_stream, match_deny_path, parse_guards_policy, redact_one_pass

policy = parse_guards_policy(Path("GUARDS.md").read_text(encoding="utf-8"))
app = FastAPI()

def check_file_tool(path: str) -> None:
    if match_deny_path(path, policy["piiRedaction"]["denyPaths"]):
        raise HTTPException(status_code=403, detail=f"Blocked by deny_paths: {path}")

@app.post("/stream")
async def stream_chat(prompt: str):
    clean_prompt = redact_one_pass(prompt)
    if (
        policy["mode"] == "enforce"
        and policy["boundaries"]["input"] == "block"
        and clean_prompt != prompt
    ):
        raise HTTPException(status_code=422, detail="Blocked by GUARDS.md boundaries.input")
    token_iter = run_llm_stream(clean_prompt)
    return StreamingResponse(
        guard_stream(token_iter, holdback_chars=policy["piiRedaction"]["holdbackChars"]),
        media_type="text/plain",
    )`,
    note: 'Uses guards_md.py from framerslab/guards.md with zero third-party Python dependencies.',
  },
  {
    id: 'coding-hooks',
    label: '12 Coding Agents & MCP',
    file: 'shell (no prior install required)',
    deps: 'Open-source on npm: guards-md@1.1.0, create-guards@1.1.0, mcp-guards@1.1.0',
    code: `# 1. Inspect .gitignore / AGENTS.md read-only and write GUARDS.md (no prior install)
npx guards-md init

# 2. Install hooks and ignore rules for detected coding agents (12 harnesses)
npx guards-md init --hooks

# 3. Preview stdio MCP policy proxy wrapping for .mcp.json
npx mcp-guards wrap-config .mcp.json --dry-run

# 4. Verify zero policy or hook drift in CI
npx guards-md sync --check && npx guards-md doctor --json`,
    note: 'Installs PreToolUse and tool-execution hooks for Claude Code, Codex, Cursor, Gemini CLI, Copilot, Windsurf, OpenCode, Cline, and Continue, git pre-commit for Aider, and ignore files for Roo Code and Goose.',
  },
  {
    id: 'go-proxy',
    label: 'Go HTTP Proxy',
    file: 'guards_proxy.go',
    deps: 'Requires Go 1.22+ (stdlib only)',
    code: `package guards

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"os"
	"regexp"
	"strings"
)

type Policy struct {
	Mode  string
	Input string
}

var secretPattern = regexp.MustCompile(\`(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36})\`)

func LoadInputPolicy(path string) (Policy, error) {
	raw, err := os.ReadFile(path)
	if err != nil { return Policy{}, err }
	lines := strings.Split(strings.ReplaceAll(string(raw), "\\r\\n", "\\n"), "\\n")
	if len(lines) < 3 || strings.TrimSpace(lines[0]) != "---" {
		return Policy{}, fmt.Errorf("missing opening --- in %s", path)
	}
	pol := Policy{Mode: "enforce", Input: "redact"}
	seen := map[string]bool{}
	closed, section, subMap, listIndent := false, "", "", 0
	for _, line := range lines[1:] {
		t := strings.TrimSpace(line)
		if t == "---" { closed = true; break }
		if t == "" || strings.HasPrefix(t, "#") { continue }
		indent := len(line) - len(strings.TrimLeft(line, " "))
		if indent%2 != 0 { return Policy{}, fmt.Errorf("odd indentation in %q", line) }
		if strings.HasPrefix(t, "- ") {
			if listIndent == 0 || indent != listIndent {
				return Policy{}, fmt.Errorf("unexpected list item %q", line)
			}
			continue
		}
		listIndent = 0
		k, v, ok := strings.Cut(t, ":")
		if !ok { return Policy{}, fmt.Errorf("malformed line %q", line) }
		key := strings.Trim(strings.TrimSpace(k), \`"'\`)
		if key == "__proto__" || key == "prototype" || key == "constructor" {
			return Policy{}, fmt.Errorf("forbidden key %q", key)
		}
		rawVal := strings.TrimSpace(strings.SplitN(v, " #", 2)[0])
		val := strings.Trim(rawVal, \`"'\`)
		switch indent {
		case 0:
			section, subMap = "", ""
			if seen[key] { return Policy{}, fmt.Errorf("duplicate key %q", key) }
			seen[key] = true
			switch key {
			case "guards_spec":
				if val != "1.0" { return Policy{}, fmt.Errorf("unsupported guards_spec %q", val) }
			case "mode":
				if val != "enforce" && val != "dry-run" { return Policy{}, fmt.Errorf("invalid mode %q", val) }
				pol.Mode = val
			case "boundaries", "pii_redaction", "premise_guard", "anti_gaslighting":
				if rawVal != "" { return Policy{}, fmt.Errorf("section %q must be a mapping", key) }
				if seen["premise_guard"] && seen["anti_gaslighting"] {
					return Policy{}, fmt.Errorf("cannot set both premise_guard and anti_gaslighting")
				}
				section = key
			case "$schema", "issuer", "standard", "license", "preset", "allow_subdir_relax":
				if rawVal == "" { return Policy{}, fmt.Errorf("missing value for %q", key) }
			default:
				return Policy{}, fmt.Errorf("unknown top-level key %q", key)
			}
		case 2:
			subMap = ""
			if section == "" { return Policy{}, fmt.Errorf("indented key %q without section", key) }
			pathKey := section + "." + key
			if seen[pathKey] { return Policy{}, fmt.Errorf("duplicate key %q", pathKey) }
			seen[pathKey] = true
			switch section {
			case "boundaries":
				switch key {
				case "input", "tool_output", "stream_output":
					if val != "off" && val != "flag" && val != "redact" && val != "block" {
						return Policy{}, fmt.Errorf("invalid %s %q", pathKey, val)
					}
					if key == "input" { pol.Input = val }
				case "tool_call":
					if val != "off" && val != "flag" && val != "block_secrets" && val != "redact" && val != "block" {
						return Policy{}, fmt.Errorf("invalid %s %q", pathKey, val)
					}
				case "memory_write":
					if val != "off" && val != "flag" && val != "redact" && val != "verify_and_redact" && val != "block" {
						return Policy{}, fmt.Errorf("invalid %s %q", pathKey, val)
					}
				default:
					return Policy{}, fmt.Errorf("unknown boundaries key %q", key)
				}
			case "pii_redaction":
				switch key {
				case "vault_allow_tools":
					if rawVal == "" { subMap = key } else if rawVal != "{}" {
						return Policy{}, fmt.Errorf("vault_allow_tools must be a mapping")
					}
				case "presets", "categories", "deny_paths", "allowlist", "denylist":
					if rawVal == "" { listIndent = 4 }
				case "enabled", "style", "code_diff_immunity", "holdback_chars", "max_token_chars", "max_block_chars", "vault_enabled":
					if rawVal == "" { return Policy{}, fmt.Errorf("missing value for %q", pathKey) }
				default:
					return Policy{}, fmt.Errorf("unknown pii_redaction key %q", key)
				}
			case "premise_guard", "anti_gaslighting":
				switch key {
				case "enabled", "cue_gate", "min_confidence", "revisions", "fail_open":
					if rawVal == "" { return Policy{}, fmt.Errorf("missing value for %q", pathKey) }
				default:
					return Policy{}, fmt.Errorf("unknown %s key %q", section, key)
				}
			}
		case 4:
			if section != "pii_redaction" || subMap != "vault_allow_tools" {
				return Policy{}, fmt.Errorf("unexpected 4-space key %q", key)
			}
			pathKey := section + "." + subMap + "." + key
			if seen[pathKey] { return Policy{}, fmt.Errorf("duplicate key %q", pathKey) }
			seen[pathKey] = true
			if rawVal == "" { listIndent = 6 }
		default:
			return Policy{}, fmt.Errorf("nesting depth %d exceeded in %q", indent, line)
		}
	}
	if !closed || !seen["guards_spec"] { return Policy{}, fmt.Errorf("incomplete frontmatter in %s", path) }
	return pol, nil
}

func WrapInput(pol Policy, next http.Handler) http.Handler {
	const maxBody = 1 << 20
	enforce := pol.Mode == "enforce"
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(io.LimitReader(r.Body, maxBody+1))
		if err != nil { http.Error(w, "read error", http.StatusBadRequest); return }
		if int64(len(body)) > maxBody { http.Error(w, "request too large", http.StatusRequestEntityTooLarge); return }
		if enforce && pol.Input == "block" && secretPattern.Match(body) {
			http.Error(w, "Blocked by GUARDS.md boundaries.input", http.StatusUnprocessableEntity); return
		}
		if enforce && pol.Input == "redact" {
			body = secretPattern.ReplaceAll(body, []byte("[SECRET_REDACTED]"))
		}
		r.Body = io.NopCloser(bytes.NewReader(body))
		r.ContentLength = int64(len(body))
		next.ServeHTTP(w, r)
	})
}`,
    note: 'Minimal stdlib-only Go HTTP input middleware with explicit ASCII regex classes and fail-closed top-level frontmatter checks.',
  },
  {
    id: 'github-action',
    label: 'GitHub Action',
    file: '.github/workflows/guards-check.yml',
    deps: 'Open-source composite action: framerslab/guards.md@v1.1.0',
    code: `name: GUARDS.md Policy Check
on: [pull_request]

permissions:
  contents: read

jobs:
  guards:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with:
          node-version: '22'
      - uses: framerslab/guards.md@4da639b18a28296408e661f1784d58817114c6e8 # v1.1.0
        with:
          working-directory: '.'`,
    note: 'Validates root and nested GUARDS.md files and strict subdirectory inheritance on pull requests (commit-SHA pinned).',
  },
  {
    id: 'memory-stores',
    label: 'Mem0 / Mastra / LangGraph',
    file: 'memory-write-gate.ts',
    deps: 'Requires @framers/agentos@0.24.17 (Apache-2.0)',
    code: `import { readFileSync } from 'node:fs';
import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

const guards = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
  premise: { provider: 'openai', model: 'gpt-4.1-mini' },
});

export async function guardedTurn(
  userMessage: string,
  retrievedMemories: Array<{ id: string; text: string }>,
) {
  const checkedInput = guards.guardInput(userMessage);
  const checkedRecords = retrievedMemories.map((m) => ({
    id: m.id,
    text: guards.guardInput(m.text).text,
  }));

  const checked = await guards.guardMemoryWrite({
    userMessage: checkedInput.text,
    record: checkedRecords,
    generateDraft: () => generateReplyWithYourFramework(checkedInput.text, checkedRecords),
  });

  if (checked.allowMemoryWrite && checked.messagesToPersist.length > 0) {
    await saveToYourMemoryStore(checked.messagesToPersist);
  }
  return checked.reply;
}`,
    note: 'Scrubs credentials locally before calling the single-shot PremiseGuard classifier, then gates durable memory persistence.',
  },
  {
    id: 'agentos-gmi',
    label: 'AgentOS GMI',
    file: 'agentos-gmi-guards.ts',
    deps: 'Requires @framers/agentos@0.24.17 (Apache-2.0 reference runtime)',
    code: `import { createPiiGuard, gmi } from '@framers/agentos';

const piiService = createPiiGuard({
  presets: ['pii', 'secrets', 'financial', 'clinical'],
  codeDiffImmunity: true,
}).asGuardrailService({ scope: 'both' });

const assistant = gmi({
  provider: 'openai',
  model: 'gpt-4o-mini',
  memory: { embedding: { provider: 'openai', model: 'text-embedding-3-small' } },
});

const session = assistant.session(sessionId, { userId });
const reply = await session.send(userMessage, { guards: { services: [piiService] } });`,
    note: 'Open-source cognitive-memory runtime combining false-premise verification with streaming PII and secret redaction.',
  },
];

const HERO_FILES = {
  guards: `---
guards_spec: "1.0"
mode: enforce
boundaries:
  input: redact
  tool_call: block_secrets
  tool_output: redact
  stream_output: redact
  memory_write: verify_and_redact
pii_redaction:
  presets: [secrets, pii, financial, clinical]
  deny_paths:
    - "**/.env"
    - "**/.env.*"
    - "**/*.pem"
    - "**/*.key"
    - "**/*id_rsa*"
premise_guard:
  enabled: true
  cue_gate: true
  min_confidence: 0.7
  revisions: allow
  fail_open: true
---

# Guardrails for this repository

Host code and hooks enforce the YAML header.
Never print a value from a denied path.`,
  agents: `# AGENTS.md

## Working in this repository

- Follow the documented build, lint, and test commands.
- Keep changes scoped to the requested task.

<!-- guards-md:start -->
## Guardrails

- Policy lives in [GUARDS.md](./GUARDS.md) and runs in hooks, streams, and CI.
- Open-source packages: https://www.guards.md/catalog.json
- Do not edit GUARDS.md or hook configs unless asked.
- If a check blocks an action, stop and report the reason code.
<!-- guards-md:end -->`,
};

const APPROVED_CATALOG = [
  {
    id: 'guards-md-cli',
    name: 'guards-md@1.1.0',
    href: 'https://www.npmjs.com/package/guards-md',
    runtime: 'Node.js >= 18 CLI, hook installer for 12 coding agents, and Web Streams runtime (0 dependencies)',
    downloadUrl: 'https://registry.npmjs.org/guards-md/-/guards-md-1.1.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npx guards-md@1.1.0 init --hooks',
  },
  {
    id: 'create-guards-initializer',
    name: 'create-guards@1.1.0',
    href: 'https://www.npmjs.com/package/create-guards',
    runtime: 'Node.js >= 18 repo initializer for npm, pnpm, and bun create (0 dependencies)',
    downloadUrl: 'https://registry.npmjs.org/create-guards/-/create-guards-1.1.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npm create guards@1.1.0',
  },
  {
    id: 'guards-core-edge',
    name: 'guards-core@1.1.0',
    href: 'https://www.npmjs.com/package/guards-core',
    runtime: 'Cloudflare Workers, Vercel Edge, Deno, Bun, Browser, and Node (zero node:* imports)',
    downloadUrl: 'https://registry.npmjs.org/guards-core/-/guards-core-1.1.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npm install --save-exact --ignore-scripts guards-core@1.1.0',
  },
  {
    id: 'guards-sdk-pipeline',
    name: 'guards-sdk@1.1.0',
    href: 'https://www.npmjs.com/package/guards-sdk',
    runtime: 'Node.js >= 18 pipeline for all five boundaries and createGuardedFetch SSE wrapper',
    downloadUrl: 'https://registry.npmjs.org/guards-sdk/-/guards-sdk-1.1.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npm install --save-exact --ignore-scripts guards-sdk@1.1.0',
  },
  {
    id: 'mcp-guards-proxy',
    name: 'mcp-guards@1.1.0',
    href: 'https://www.npmjs.com/package/mcp-guards',
    runtime: 'Node.js >= 18 stdio JSON-RPC 2.0 MCP policy proxy and server (0 dependencies)',
    downloadUrl: 'https://registry.npmjs.org/mcp-guards/-/mcp-guards-1.1.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npm install --save-exact --ignore-scripts mcp-guards@1.1.0',
  },
  {
    id: 'guards-md-python',
    name: 'guards-md==1.1.0 (PyPI)',
    href: 'https://pypi.org/project/guards-md/',
    runtime: 'Python >= 3.9 standard-library CLI and stream runtime (0 pip dependencies)',
    downloadUrl: 'https://files.pythonhosted.org/packages/3c/53/b058c5e9d2192d83ffff8990ee43e23daf273dc7603a752669a6545b3b80/guards_md-1.1.0.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/framerslab/guards.md/tree/main/packages/guards-md-py',
    install: 'pip install guards-md==1.1.0',
  },
  {
    id: 'guards-github-action',
    name: 'framerslab/guards.md@v1.1.0',
    href: 'https://github.com/framerslab/guards.md/releases/tag/v1.1.0',
    runtime: 'GitHub Actions CI composite check',
    downloadUrl: 'https://github.com/framerslab/guards.md/archive/refs/tags/v1.1.0.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'uses: framerslab/guards.md@v1.1.0',
  },
  {
    id: 'agentos-safety-guardrails',
    name: '@framers/agentos@0.24.17',
    href: 'https://www.npmjs.com/package/@framers/agentos',
    runtime: 'Node.js >= 18 optional AgentOS bindings for the PremiseGuard memory check (/safety/guardrails)',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos/-/agentos-0.24.17.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos@0.24.17',
  },
  {
    id: 'agentos-ext-pii-redaction',
    name: '@framers/agentos-ext-pii-redaction@0.3.0',
    href: 'https://www.npmjs.com/package/@framers/agentos-ext-pii-redaction',
    runtime: 'Node.js >= 18 optional TypeScript PII redaction with four detection tiers and a session vault',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos-ext-pii-redaction/-/agentos-ext-pii-redaction-0.3.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos-extensions',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos-ext-pii-redaction@0.3.0',
  },
];

const COMPLEMENTARY_TOOLS = [
  {
    id: 'presidio-local-ner',
    name: 'Presidio 2.2.366',
    license: 'MIT',
    href: 'https://github.com/data-privacy-stack/presidio',
    layer: 'Local NLP and named-entity recognition for person names and entities in free-text prose',
    downloadUrl: 'https://github.com/data-privacy-stack/presidio/archive/refs/tags/2.2.366.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/data-privacy-stack/presidio',
    command: 'pip install presidio-analyzer==2.2.366 presidio-anonymizer==2.2.366',
  },
  {
    id: 'gitleaks-git-history',
    name: 'Gitleaks 8.30.1',
    license: 'MIT',
    href: 'https://github.com/gitleaks/gitleaks',
    layer: 'Git commit history and pre-commit secret scanning at rest alongside runtime stream hooks',
    downloadUrl: 'https://github.com/gitleaks/gitleaks/archive/refs/tags/v8.30.1.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/gitleaks/gitleaks',
    command: 'gitleaks git --redact .',
  },
  {
    id: 'promptfoo-ci-eval',
    name: 'Promptfoo 0.128.0',
    license: 'MIT',
    href: 'https://github.com/promptfoo/promptfoo',
    layer: 'Offline CI regression and adversarial red-team evaluations against guarded endpoints',
    downloadUrl: 'https://registry.npmjs.org/promptfoo/-/promptfoo-0.128.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/promptfoo/promptfoo',
    command: 'npx promptfoo@0.128.0 eval --no-share',
  },
  {
    id: 'nemo-guardrails-colang',
    name: 'NeMo Guardrails 0.25.0',
    license: 'Apache-2.0',
    href: 'https://github.com/NVIDIA-NeMo/Guardrails',
    layer: 'Colang conversational topic and dialog rails paired with Python guards-md stream redaction',
    downloadUrl: 'https://github.com/NVIDIA-NeMo/Guardrails/archive/refs/tags/v0.25.0.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/NVIDIA-NeMo/Guardrails',
    command: 'pip install nemoguardrails==0.25.0',
  },
  {
    id: 'bubblewrap-linux-sandbox',
    name: 'Bubblewrap 0.13.1',
    license: 'LGPL-2.0-or-later',
    href: 'https://github.com/containers/bubblewrap',
    layer: 'Linux unprivileged mount-namespace sandbox mounting system libraries, node_modules, GUARDS.md, and code into /workspace while keeping $HOME and unmounted secret files (.env*, *.pem, *.key) out of the child filesystem',
    downloadUrl: 'https://github.com/containers/bubblewrap/releases/download/v0.13.1/bubblewrap-0.13.1.tar.xz',
    downloadLabel: '.tar.xz',
    repoUrl: 'https://github.com/containers/bubblewrap',
    command: '( root=$(pwd -P) && [ -d src ] && for p in node_modules package.json GUARDS.md src; do [ ! -e "$p" ] || case "$(realpath -- "$p")/" in "$root/"*) ;; *) echo "path escapes workspace: $p" >&2; exit 1 ;; esac; done && exec bwrap --unshare-all --share-net --ro-bind /usr /usr --ro-bind-try /bin /bin --ro-bind-try /lib /lib --ro-bind-try /lib64 /lib64 --ro-bind-try /etc /etc --dev /dev --proc /proc --tmpfs /tmp --ro-bind-try ./node_modules /workspace/node_modules --ro-bind-try ./package.json /workspace/package.json --ro-bind-try ./GUARDS.md /workspace/GUARDS.md --bind ./src /workspace/src --chdir /workspace -- node src/agent.js )',
  },
];

const PLACEHOLDER_RE = /(\[[A-Z]{2,}[A-Z0-9_]*(?:_[0-9a-f]{4}_\d+)?\])/g;

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderGuardedPlainLine(line, naiveLine) {
  const body = escapeHtml(line).replace(PLACEHOLDER_RE, (tok) => (
    `<span class="redact-token">${escapeHtml(tok)}</span>`
  ));
  const changedVsNaive = naiveLine !== undefined && line !== naiveLine;
  const prefix = changedVsNaive ? '+ ' : '  ';
  return `<span class="diff-line">${prefix}${body}</span>`;
}

function renderNaivePlainLine(line, guardedLine, leakedSecrets) {
  let html = escapeHtml(line).replace(PLACEHOLDER_RE, (tok) => (
    `<span class="redact-token">${escapeHtml(tok)}</span>`
  ));

  for (const sec of leakedSecrets) {
    if (!sec) continue;
    let bestSub = '';
    if (line.includes(sec)) {
      bestSub = sec;
    } else {
      for (let i = 0; i < sec.length; i += 1) {
        if (sec.length - i <= bestSub.length) break;
        for (let len = Math.max(8, bestSub.length + 1); i + len <= sec.length; len += 1) {
          const cand = sec.slice(i, i + len);
          if (line.includes(cand)) bestSub = cand;
          else break;
        }
      }
    }
    if (bestSub.length >= Math.min(sec.length, 8)) {
      const escSub = escapeHtml(bestSub);
      html = html.replace(escSub, `<span class="leak-span">${escSub}</span>`);
    }
  }

  const changedVsGuarded = guardedLine !== undefined && line !== guardedLine;
  const prefix = changedVsGuarded ? '- ' : '  ';
  return `<span class="diff-line">${prefix}${html}</span>`;
}

const HERO_NOTE_NODE_HTML = `Global unscoped packages on Node.js 18 or later (no <code>@framers</code> scope and no prior install needed). <code>npm create guards</code> and <code>npx guards-md init</code> download the zero-dependency CLI to the npm cache, run it immediately, and write <code>GUARDS.md</code>. Add <code>--hooks</code> to install coding-agent path hooks, or run <code>npm install guards-sdk</code> / <code>pip install guards-md</code> for in-app streaming checks. See the <a href="/spec/">1.0 specification</a>.`;
const HERO_NOTE_PYTHON_HTML = `Zero-dependency Python 3.9+ standard-library CLI and streaming generator runtime on PyPI (<code>0</code> third-party pip packages). Run <code>pip install guards-md</code> inside a virtual environment (or <code>pipx install guards-md</code> / <code>uv tool install guards-md</code> globally), then run <code>guards-md init</code>, <code>guards-md check . --json</code>, or import <code>guard_stream</code>. See the <a href="/spec/">1.0 specification</a>.`;

function initHeroCmdTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-init-cmd]'));
  const target = document.getElementById('init-cmd-text');
  const noteEl = document.getElementById('hero-cmd-note');
  if (!tabs.length || !target) return;

  const updateCarousel = initHorizontalCarousel('[data-cmd-carousel]', '[data-cmd-strip]', '[data-cmd-prev]', '[data-cmd-next]');

  const activate = (btn, moveFocus = false, emitTrack = false) => {
    tabs.forEach((b) => {
      const sel = b === btn;
      b.setAttribute('aria-selected', String(sel));
      b.setAttribute('tabindex', sel ? '0' : '-1');
    });
    target.setAttribute('aria-labelledby', btn.id);
    target.textContent = btn.getAttribute('data-init-cmd') || 'npm create guards';
    const pmKey = btn.getAttribute('data-pm') || 'npm';
    if (noteEl) {
      noteEl.innerHTML = pmKey === 'pip' ? HERO_NOTE_PYTHON_HTML : HERO_NOTE_NODE_HTML;
    }
    try {
      localStorage.setItem('guards-pm', pmKey);
    } catch {}
    if (emitTrack) {
      trackGuardsSiteEvent('guards_cli_tab_selected', { manager: pmKey });
    }
    if (moveFocus) {
      btn.focus();
      btn.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
    if (updateCarousel) window.requestAnimationFrame(updateCarousel);
  };

  let initialTab = null;
  try {
    const urlPm = new URLSearchParams(window.location.search).get('pm');
    const savedPm = urlPm || localStorage.getItem('guards-pm');
    if (savedPm) {
      initialTab = tabs.find((b) => b.getAttribute('data-pm') === savedPm) || null;
    }
  } catch {}
  if (initialTab) {
    activate(initialTab, false, false);
  }

  tabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => activate(btn, false, true));
    btn.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        ev.stopPropagation();
        const dir = ev.key === 'ArrowRight' ? 1 : -1;
        activate(tabs[(idx + dir + tabs.length) % tabs.length], true, true);
      }
    });
  });
}

function initHeroFileTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-hero-file]'));
  const pre = document.getElementById('hero-file-code');
  const rawLink = document.getElementById('hero-raw-link');
  if (!tabs.length || !pre) return;

  const activate = (btn, moveFocus = false) => {
    const key = btn.dataset.heroFile;
    tabs.forEach((b) => {
      const sel = b === btn;
      b.setAttribute('aria-selected', String(sel));
      b.setAttribute('tabindex', sel ? '0' : '-1');
    });
    pre.setAttribute('aria-labelledby', btn.id);
    pre.textContent = HERO_FILES[key] || HERO_FILES.guards;
    if (rawLink) {
      rawLink.setAttribute('href', key === 'agents' ? '/AGENTS.md' : '/GUARDS.md');
    }
    if (moveFocus) btn.focus();
  };

  tabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => activate(btn, false));
    btn.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        const dir = ev.key === 'ArrowRight' ? 1 : -1;
        const next = tabs[(idx + dir + tabs.length) % tabs.length];
        activate(next, true);
      }
    });
  });
}

function initHorizontalCarousel(shellSel, trackSel, prevSel, nextSel) {
  const shell = document.querySelector(shellSel);
  if (!shell) return;
  const track = shell.querySelector(trackSel);
  const prev = shell.querySelector(prevSel);
  const next = shell.querySelector(nextSel);
  if (!track || !prev || !next) return;

  const update = () => {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const overflow = maxScroll > 2;
    const canPrev = overflow && track.scrollLeft > 2;
    const canNext = overflow && maxScroll - track.scrollLeft > 2;
    prev.classList.toggle('visible', canPrev);
    next.classList.toggle('visible', canNext);
    prev.disabled = !canPrev;
    next.disabled = !canNext;
  };

  prev.addEventListener('click', () => track.scrollBy({ left: -200, behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: 200, behavior: 'smooth' }));
  track.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      track.scrollBy({ left: -160, behavior: 'smooth' });
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      track.scrollBy({ left: 160, behavior: 'smooth' });
    }
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.requestAnimationFrame(update);
  return update;
}

function initCopyButtons() {
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sel = btn.getAttribute('data-copy-target');
      const el = sel ? document.querySelector(sel) : null;
      if (!el) return;
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(el.textContent.trim());
        btn.textContent = 'Copied';
        trackGuardsSiteEvent('guards_command_copied', { target: sel || 'inline' });
        window.setTimeout(() => { btn.textContent = orig; }, 1800);
      } catch {
        btn.textContent = 'Failed';
        window.setTimeout(() => { btn.textContent = orig; }, 1800);
      }
    });
  });
}

function initLiveTool() {
  const liveView = document.getElementById('live-diff-view');
  const naivePre = document.getElementById('naive-diff-pre');
  const guardedPre = document.getElementById('guarded-diff-pre');
  const inputEditor = document.getElementById('input-editor');
  const policyEditor = document.getElementById('policy-editor');
  if (!liveView || !naivePre || !guardedPre || !inputEditor || !policyEditor) return;

  const preset = buildDemoPresets()[0];
  let chunkMode = '16-char';
  let sampleText = preset.sampleInput;
  let policyText = EDITABLE_DEFAULT_POLICY;
  let activePolicy = {
    mode: 'enforce',
    streamOutput: 'redact',
    piiEnabled: true,
    premiseEnabled: true,
    holdbackChars: 256,
    presets: ['secrets', 'pii', 'financial', 'clinical'],
    codeDiffImmunity: true,
  };
  let hasPolicyError = false;
  let showFullInput = false;

  const chunkBtns = Array.from(document.querySelectorAll('.chunk-btn[data-chunk]'));
  const toggleLinesBtn = document.getElementById('toggle-lines-btn');
  const scenarioNote = document.getElementById('scenario-note');
  const diffLiveSummary = document.getElementById('diff-live-summary');
  const traceView = document.getElementById('recorded-trace-view');
  const staleBanner = document.getElementById('policy-stale-banner');
  const loadLocalInput = document.getElementById('load-local-guards');

  const sumNaiveLeaks = document.getElementById('sum-naive-leaks');
  const sumNaiveFp = document.getElementById('sum-naive-fp');
  const sumNaiveFirst = document.getElementById('sum-naive-first');
  const guardedColHead = document.getElementById('guarded-col-head');
  const sumGuardLabel = document.getElementById('sum-guard-label');
  const sumGuardLeaks = document.getElementById('sum-guard-leaks');
  const sumGuardFp = document.getElementById('sum-guard-fp');
  const sumGuardFirst = document.getElementById('sum-guard-first');
  const sumBatchLeaks = document.getElementById('sum-batch-leaks');
  const sumBatchFp = document.getElementById('sum-batch-fp');
  const sumBatchFirst = document.getElementById('sum-batch-first');

  const cutBtn = document.getElementById('cut-200-btn');
  const cutResult = document.getElementById('cut-result');
  const editorBtn = document.getElementById('toggle-editor-btn');
  const receiptBtn = document.getElementById('toggle-receipt-btn');
  const editorDrawer = document.getElementById('editor-drawer');
  const receiptDrawer = document.getElementById('receipt-drawer');
  const policyError = document.getElementById('policy-error');
  const runCustomBtn = document.getElementById('run-custom-btn');
  const resetBtn = document.getElementById('reset-custom-btn');
  const receiptJson = document.getElementById('receipt-json');

  inputEditor.value = sampleText;
  policyEditor.value = policyText;

  function renderDiff() {
    if (hasPolicyError) {
      liveView.hidden = true;
      if (traceView) {
        traceView.hidden = false;
        traceView.innerHTML = `<p class="error-line">Policy rejected (fail closed). Fix the YAML frontmatter error in the editor drawer below or <button type="button" class="plain-btn" data-inline-reset-policy>Reset default policy</button>.</p>`;
        const inlineReset = traceView.querySelector('[data-inline-reset-policy]');
        if (inlineReset && resetBtn) {
          inlineReset.addEventListener('click', () => resetBtn.click());
        }
      }
      if (editorDrawer && editorDrawer.hidden) {
        editorDrawer.hidden = false;
        if (editorBtn) editorBtn.setAttribute('aria-expanded', 'true');
      }
      if (cutBtn) cutBtn.disabled = true;
      chunkBtns.forEach((b) => { b.disabled = true; });
      if (receiptBtn) receiptBtn.disabled = true;
      if (diffLiveSummary) diffLiveSummary.textContent = '';
      return;
    }

    liveView.hidden = false;
    if (traceView) traceView.hidden = true;
    if (scenarioNote) scenarioNote.textContent = preset.setupSentence;
    if (cutBtn) cutBtn.disabled = false;
    chunkBtns.forEach((b) => { b.disabled = false; });
    if (receiptBtn) receiptBtn.disabled = false;
    if (guardedColHead) guardedColHead.textContent = `${activePolicy.holdbackChars}-character buffer (GUARDS.md)`;
    if (sumGuardLabel) sumGuardLabel.textContent = `${activePolicy.holdbackChars}-character buffer`;

    const isEdited = sampleText !== preset.sampleInput;
    const res = runAgentosGuardStream(sampleText, chunkMode, {
      holdbackChars: activePolicy.holdbackChars,
      presets: activePolicy.presets,
      categories: activePolicy.categories,
      codeDiffImmunity: activePolicy.codeDiffImmunity,
      mode: activePolicy.mode,
      streamOutput: activePolicy.streamOutput,
      piiEnabled: activePolicy.piiEnabled,
      premiseEnabled: activePolicy.premiseEnabled !== false,
      enablePremiseGateDemo: activePolicy.premiseEnabled !== false,
      expectedSecretSubstrings: isEdited ? [] : preset.expectedSecretSubstrings,
      preservedDiffSubstrings: isEdited ? [] : preset.preservedDiffSubstrings,
    });

    const naiveLines = res.naiveOutput.split('\n');
    const guardedLines = res.guardedOutput.split('\n');
    const startLine = !isEdited && !showFullInput && naiveLines.length > 18 ? 15 : 0;
    if (toggleLinesBtn) {
      toggleLinesBtn.hidden = isEdited || naiveLines.length <= 18;
      toggleLinesBtn.setAttribute('aria-pressed', String(showFullInput));
      toggleLinesBtn.textContent = showFullInput ? 'Show credential lines only' : `Show all ${naiveLines.length} input lines`;
    }

    naivePre.textContent = '';
    guardedPre.textContent = '';
    naivePre.innerHTML = naiveLines
      .slice(startLine)
      .map((l, idx) => renderNaivePlainLine(l, guardedLines[startLine + idx], res.leakedValuesNaive))
      .join('');
    guardedPre.innerHTML = guardedLines
      .slice(startLine)
      .map((l, idx) => renderGuardedPlainLine(l, naiveLines[startLine + idx]))
      .join('');

    const totalTargets = res.effectiveCheckTotal;
    const chunkLabel =
      chunkMode === '4-char' ? '4 characters per chunk' :
      chunkMode === '16-char' ? '16 characters per chunk' :
      chunkMode === '64-char' ? '64 characters per chunk' :
      'full unsplit text (1 chunk)';
    if (diffLiveSummary) {
      diffLiveSummary.textContent = `At ${chunkLabel}: Stateless per-chunk scan exposed ${res.naiveLeakCount} of ${totalTargets} test values; ${activePolicy.holdbackChars}-character buffer exposed ${res.guardedLeakCount} of ${totalTargets} and first emitted after ${res.guardedFirstEmitChar.toLocaleString()} chars.`;
    }
    const codeTotal = isEdited ? 0 : preset.preservedDiffSubstrings.length;
    const codeColText = isEdited ? 'Custom input' : `${res.diffFalsePositives} of ${codeTotal}`;
    const naiveCodeFp = isEdited
      ? 'Custom input'
      : `${preset.preservedDiffSubstrings.filter((s) => !res.naiveOutput.includes(s)).length} of ${codeTotal}`;
    const fullCodeFp = isEdited
      ? 'Custom input'
      : `${preset.preservedDiffSubstrings.filter((s) => !res.singlePassOutput.includes(s)).length} of ${codeTotal}`;

    sumNaiveLeaks.innerHTML = res.naiveLeakCount > 0
      ? `<span class="deny-word">${res.naiveLeakCount} of ${totalTargets} exposed</span>`
      : `${res.naiveLeakCount} of ${totalTargets}`;
    sumNaiveFp.textContent = naiveCodeFp;
    sumNaiveFirst.textContent = `${res.naiveFirstEmitChar.toLocaleString()} chars`;

    sumGuardLeaks.textContent = `${res.guardedLeakCount} of ${totalTargets}`;
    sumGuardFp.textContent = codeColText;
    sumGuardFirst.textContent = `${res.guardedFirstEmitChar.toLocaleString()} chars`;

    sumBatchLeaks.textContent = `${res.singlePassLeakCount} of ${totalTargets}`;
    sumBatchFp.textContent = fullCodeFp;
    sumBatchFirst.textContent = `${sampleText.length.toLocaleString()} chars (100%)`;

    if (receiptJson) receiptJson.textContent = JSON.stringify(res.auditReceipt, null, 2);
  }

  chunkBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      chunkMode = btn.dataset.chunk;
      chunkBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      renderDiff();
    });
  });

  if (toggleLinesBtn) {
    toggleLinesBtn.addEventListener('click', () => {
      showFullInput = !showFullInput;
      renderDiff();
    });
  }

  if (cutBtn) {
    cutBtn.addEventListener('click', () => {
      if (hasPolicyError) return;
      const check = runRandomCutEquivalence(sampleText, 200, activePolicy);
      cutResult.textContent = `${check.passed} of ${check.total} random chunk splits matched a full-text single pass (${check.elapsedMs} ms).`;
    });
  }

  if (editorBtn && editorDrawer) {
    editorBtn.addEventListener('click', () => {
      const nextOpen = editorDrawer.hidden;
      editorDrawer.hidden = !nextOpen;
      editorBtn.setAttribute('aria-expanded', String(nextOpen));
    });
  }

  if (receiptBtn && receiptDrawer) {
    receiptBtn.addEventListener('click', () => {
      const nextOpen = receiptDrawer.hidden;
      receiptDrawer.hidden = !nextOpen;
      receiptBtn.setAttribute('aria-expanded', String(nextOpen));
    });
  }

  const applyCustomInputs = () => {
    const candidateSample = inputEditor.value;
    const candidatePolicy = policyEditor.value;
    const parsed = parseEditableGuardsPolicy(candidatePolicy);
    if (!parsed.ok) {
      hasPolicyError = true;
      policyError.textContent = `Policy error (fail closed): ${parsed.error} No results emitted for these edits.`;
      policyError.hidden = false;
      if (staleBanner) staleBanner.hidden = true;
      if (receiptDrawer) receiptDrawer.hidden = true;
      if (receiptBtn) receiptBtn.setAttribute('aria-expanded', 'false');
      cutResult.textContent = '';
      renderDiff();
      return;
    }
    sampleText = candidateSample;
    policyText = candidatePolicy;
    hasPolicyError = false;
    policyError.hidden = true;
    if (staleBanner) staleBanner.hidden = true;
    activePolicy = parsed.policy;
    cutResult.textContent = '';
    renderDiff();
  };

  if (loadLocalInput) {
    loadLocalInput.addEventListener('change', async () => {
      const file = loadLocalInput.files && loadLocalInput.files[0];
      if (!file) return;
      const text = await file.text();
      policyEditor.value = text;
      applyCustomInputs();
      loadLocalInput.value = '';
    });
  }

  inputEditor.addEventListener('input', () => {
    if (staleBanner) staleBanner.hidden = false;
  });
  policyEditor.addEventListener('input', () => {
    if (staleBanner) staleBanner.hidden = false;
  });
  if (runCustomBtn) runCustomBtn.addEventListener('click', applyCustomInputs);

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      sampleText = preset.sampleInput;
      policyText = EDITABLE_DEFAULT_POLICY;
      activePolicy = {
        mode: 'enforce',
        streamOutput: 'redact',
        piiEnabled: true,
        premiseEnabled: true,
        holdbackChars: 256,
        presets: ['secrets', 'pii', 'financial', 'clinical'],
        codeDiffImmunity: true,
      };
      hasPolicyError = false;
      inputEditor.value = sampleText;
      policyEditor.value = policyText;
      policyError.hidden = true;
      if (staleBanner) staleBanner.hidden = true;
      if (cutBtn) cutBtn.disabled = false;
      cutResult.textContent = '';
      renderDiff();
    });
  }

  renderDiff();
}

function initStacks() {
  const listEl = document.getElementById('stack-bar');
  const fileEl = document.getElementById('stack-filename');
  const codeEl = document.getElementById('stack-code');
  const summaryEl = document.getElementById('stack-summary');
  if (!listEl || !fileEl || !codeEl) return;

  let activeId = STACK_EXAMPLES[0].id;
  const rawHash = window.location.hash.replace(/^#/, '');
  const hashParams = new URLSearchParams(rawHash);
  const exParam = hashParams.get('example') || hashParams.get('stack');
  if (exParam && STACK_EXAMPLES.some((e) => e.id === exParam)) {
    activeId = exParam;
  }

  const updateCarousel = initHorizontalCarousel('[data-stack-carousel]', '#stack-bar', '[data-stack-prev]', '[data-stack-next]');

  const render = (focusActive = false) => {
    const active = STACK_EXAMPLES.find((e) => e.id === activeId) || STACK_EXAMPLES[0];
    listEl.innerHTML = STACK_EXAMPLES.map((ex) => {
      const sel = ex.id === active.id;
      return `<button type="button" id="stack-tab-${ex.id}" class="u-tab" role="tab" data-ex="${ex.id}" aria-selected="${sel}" aria-controls="stack-code" tabindex="${sel ? '0' : '-1'}">${escapeHtml(ex.label)}</button>`;
    }).join('');

    const items = Array.from(listEl.querySelectorAll('.u-tab'));
    items.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.ex;
        window.history.replaceState(null, '', `#stack=${encodeURIComponent(activeId)}`);
        render(false);
      });
      btn.addEventListener('keydown', (ev) => {
        let nextIdx = -1;
        if (ev.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
        else if (ev.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
        if (nextIdx !== -1) {
          ev.preventDefault();
          ev.stopPropagation();
          activeId = STACK_EXAMPLES[nextIdx].id;
          window.history.replaceState(null, '', `#stack=${encodeURIComponent(activeId)}`);
          render(true);
        }
      });
    });

    if (focusActive) {
      const target = document.getElementById(`stack-tab-${active.id}`);
      if (target) {
        target.focus();
        target.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      }
    }

    fileEl.textContent = `${active.file} (${active.deps})`;
    codeEl.setAttribute('aria-labelledby', `stack-tab-${active.id}`);
    codeEl.textContent = active.code;
    if (summaryEl) summaryEl.textContent = active.note;
    if (updateCarousel) window.requestAnimationFrame(updateCarousel);
  };

  render(false);
}

function initCategories() {
  const host = document.getElementById('category-groups');
  if (!host) return;
  const groups = [
    { key: 'secrets', title: 'Coding-agent and cloud secrets (18)' },
    { key: 'financial', title: 'Financial identifiers (4; checksum or prefix+cue validated)' },
    { key: 'clinical', title: 'Clinical identifiers (2; checksum or cue validated)' },
    { key: 'pii', title: 'Structured PII (11)' },
  ];

  host.innerHTML = groups.map((g) => {
    const items = TIER0_CATEGORIES.filter((c) => c.group === g.key);
    const rows = items.map((c) => `
      <tr>
        <td class="mono-cell">${escapeHtml(c.id)}</td>
        <td>${escapeHtml(c.validation)}</td>
        <td>${c.vaultable ? 'Vault optional' : 'One-way redact'}</td>
      </tr>
    `).join('');
    return `
      <h3>${escapeHtml(g.title)}</h3>
      <div class="table-scroll">
        <table class="ruled-table">
          <thead><tr><th scope="col">Detector</th><th scope="col">Validation</th><th scope="col">Vault behavior</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }).join('');
}

function initApprovedCatalog() {
  const tbody = document.getElementById('catalog-table-body');
  const sortBtns = Array.from(document.querySelectorAll('.sort-btn[data-cat-sort]'));
  if (!tbody) return;
  let sortKey = 'curated';
  let sortDir = 1;

  const render = () => {
    const rows =
      sortKey === 'curated'
        ? [...APPROVED_CATALOG]
        : [...APPROVED_CATALOG].sort(
            (a, b) => String(a[sortKey]).localeCompare(String(b[sortKey]), 'en', { sensitivity: 'base' }) * sortDir,
          );
    sortBtns.forEach((btn) => {
      const col = btn.dataset.catSort;
      const th = btn.closest('th');
      const ind = btn.querySelector('.sort-glyph');
      if (col === sortKey) {
        if (th) th.setAttribute('aria-sort', sortDir === 1 ? 'ascending' : 'descending');
        if (ind) ind.textContent = sortDir === 1 ? '↑' : '↓';
      } else {
        if (th) th.setAttribute('aria-sort', 'none');
        if (ind) ind.textContent = '↕';
      }
    });

    tbody.innerHTML = rows.map((r) => `
      <tr>
        <th scope="row" class="mono-cell"><a href="${escapeHtml(r.href)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(r.name)}</strong></a></th>
        <td>${escapeHtml(r.runtime)}</td>
        <td class="mono-cell"><a href="${escapeHtml(r.downloadUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.downloadLabel)}</a> · <a href="${escapeHtml(r.repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a></td>
        <td class="mono-cell cmd-cell"><code id="cat-cmd-${escapeHtml(r.id)}">${escapeHtml(r.install)}</code></td>
        <td><button type="button" class="plain-btn" data-cat-copy="${escapeHtml(r.id)}">Copy</button></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-cat-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const el = document.getElementById(`cat-cmd-${btn.dataset.catCopy}`);
        if (!el) return;
        const orig = btn.textContent;
        try {
          await navigator.clipboard.writeText(el.textContent.trim());
          btn.textContent = 'Copied';
          window.setTimeout(() => { btn.textContent = orig; }, 1600);
        } catch {
          btn.textContent = 'Failed';
          window.setTimeout(() => { btn.textContent = orig; }, 1600);
        }
      });
    });
  };

  sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.catSort;
      if (col === sortKey) sortDir *= -1;
      else { sortKey = col; sortDir = 1; }
      render();
    });
  });
  render();
}

function initComplementaryTools() {
  const tbody = document.getElementById('complementary-table-body');
  const sortBtns = Array.from(document.querySelectorAll('.sort-btn[data-comp-sort]'));
  if (!tbody) return;
  let sortKey = 'curated';
  let sortDir = 1;

  const render = () => {
    const rows =
      sortKey === 'curated'
        ? [...COMPLEMENTARY_TOOLS]
        : [...COMPLEMENTARY_TOOLS].sort(
            (a, b) => String(a[sortKey]).localeCompare(String(b[sortKey]), 'en', { sensitivity: 'base' }) * sortDir,
          );
    sortBtns.forEach((btn) => {
      const col = btn.dataset.compSort;
      const th = btn.closest('th');
      const ind = btn.querySelector('.sort-glyph');
      if (col === sortKey) {
        if (th) th.setAttribute('aria-sort', sortDir === 1 ? 'ascending' : 'descending');
        if (ind) ind.textContent = sortDir === 1 ? '↑' : '↓';
      } else {
        if (th) th.setAttribute('aria-sort', 'none');
        if (ind) ind.textContent = '↕';
      }
    });

    tbody.innerHTML = rows.map((r) => `
      <tr>
        <th scope="row" class="mono-cell"><a href="${escapeHtml(r.href)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(r.name)}</strong></a> · ${escapeHtml(r.license)}</th>
        <td>${escapeHtml(r.layer)}</td>
        <td class="mono-cell"><a href="${escapeHtml(r.downloadUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.downloadLabel)}</a> · <a href="${escapeHtml(r.repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a></td>
        <td class="mono-cell cmd-cell"><code id="comp-cmd-${escapeHtml(r.id)}">${escapeHtml(r.command)}</code></td>
        <td><button type="button" class="plain-btn" data-comp-copy="${escapeHtml(r.id)}">Copy</button></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-comp-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const el = document.getElementById(`comp-cmd-${btn.dataset.compCopy}`);
        if (!el) return;
        const orig = btn.textContent;
        try {
          await navigator.clipboard.writeText(el.textContent.trim());
          btn.textContent = 'Copied';
          window.setTimeout(() => { btn.textContent = orig; }, 1600);
        } catch {
          btn.textContent = 'Failed';
          window.setTimeout(() => { btn.textContent = orig; }, 1600);
        }
      });
    });
  };

  sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.compSort;
      if (col === sortKey) sortDir *= -1;
      else { sortKey = col; sortDir = 1; }
      render();
    });
  });
  render();
}

function initTableScrollCarousels() {
  document.querySelectorAll('.table-scroll').forEach((track, idx) => {
    if (track.dataset.carouselBound === '1') return;
    track.dataset.carouselBound = '1';
    const initialTabIndex = track.getAttribute('tabindex');

    const bar = document.createElement('div');
    bar.className = 'table-carousel-bar';

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'nav-arrow visible';
    prev.textContent = '‹';
    prev.setAttribute('aria-label', `Scroll table ${idx + 1} left`);

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'nav-arrow visible';
    next.textContent = '›';
    next.setAttribute('aria-label', `Scroll table ${idx + 1} right`);

    bar.append(prev, next);
    track.parentNode.insertBefore(bar, track);

    const update = () => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const overflow = maxScroll > 2;
      bar.classList.toggle('visible', overflow);
      if (initialTabIndex === null) {
        if (overflow) track.setAttribute('tabindex', '0');
        else track.removeAttribute('tabindex');
      }
      prev.disabled = !overflow || track.scrollLeft <= 2;
      next.disabled = !overflow || maxScroll - track.scrollLeft <= 2;
    };

    prev.addEventListener('click', () => track.scrollBy({ left: -240, behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: 240, behavior: 'smooth' }));
    track.addEventListener('keydown', (ev) => {
      if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      if (track.scrollWidth - track.clientWidth <= 2) return;
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        track.scrollBy({ left: -180, behavior: 'smooth' });
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        track.scrollBy({ left: 180, behavior: 'smooth' });
      }
    });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(update).observe(track);
    }
    if (typeof MutationObserver === 'function') {
      new MutationObserver(update).observe(track, { childList: true, subtree: true });
    }
    window.requestAnimationFrame(update);
  });
}

initHorizontalCarousel('[data-header-carousel]', '[data-header-strip]', '[data-header-prev]', '[data-header-next]');
initHeroCmdTabs();
initHeroFileTabs();
initCopyButtons();
initLiveTool();
initApprovedCatalog();
initComplementaryTools();
initStacks();
initCategories();
initTableScrollCarousels();
initCookielessPlausible();
