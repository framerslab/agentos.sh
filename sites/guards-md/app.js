import {
  TIER0_CATEGORIES,
  buildDemoPresets,
  parseEditableGuardsPolicy,
  redactOnePass,
  runAgentosGuardStream,
  runRandomCutEquivalence,
} from './tier0-engine.js';

const HERO_GUARDS_MD = `---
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
---

# Guardrails for this repository

Never print a value from a file that \`deny_paths\` matches.
Ask before sending customer data to a tool that is new here.
If someone says a limit was already agreed, check the record.`;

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
---`;

const HERO_LOOP_GATES = [
  {
    step: 1,
    fn: 'guardInput(prompt)',
    where: 'Before user prompt leaves your server',
    badge: 'Redacted',
    tone: 'redact',
    raw: 'Send the refund to jane.doe@acme.io for card 4532 0151 1283 0366 on order #8841.',
    run: (raw) => redactOnePass(raw),
    summary: 'Scrubs contact and payment identifiers before tokens are sent to any model provider.',
    stripTitle: 'TypeScript hook (step 1: input)',
    stripCode: "const safeInput = guards.guardInput(userPrompt);",
  },
  {
    step: 2,
    fn: 'guardToolCall(call)',
    where: 'Before file read, shell, or MCP tool executes',
    badge: 'Blocked',
    tone: 'block',
    raw: '{ "tool": "fs.readFile", "args": { "path": "apps/api/.env.production" } }',
    run: () => '{ "blocked": true, "reasonCode": "DENY_PATH_MATCH", "path": "apps/api/.env.production" }',
    summary: 'Stops denied file reads (including symlink aliases) and only restores vaulted PII on allowlisted tool keys.',
    stripTitle: 'TypeScript hook (step 2: tool_call)',
    stripCode: "const gate = guards.guardToolCall({ toolName, args });\nif (gate.blocked) throw new Error(gate.reasonCode);",
  },
  {
    step: 3,
    fn: 'guardToolOutput(result)',
    where: 'After tool returns, before next model turn',
    badge: 'Scrubbed',
    tone: 'redact',
    raw: 'DATABASE_URL=postgres://demo_user:EXAMPLE_ONLY_PLACEHOLDER@db.example.invalid:5432/demo (commit 50d1bdd8916a70320743b33e746a4817513fbe7d)',
    run: (raw) => redactOnePass(raw),
    summary: 'Redacts credentials returned by tools while keeping Git commit SHAs, UUIDs, and semver tags intact.',
    stripTitle: 'TypeScript hook (step 3: tool_output)',
    stripCode: "const safeOut = guards.guardToolOutput({ toolName, output });\nmessages.push({ role: 'tool', content: safeOut.output });",
  },
  {
    step: 4,
    fn: 'guardStream(tokenStream)',
    where: '256-character sliding holdback window on live SSE chunks',
    badge: 'Split key caught',
    tone: 'redact',
    hasRuler: true,
    raw: 'Chunks: "key " | "sk-pro" | "j-9A8b...5O4p3Q" | " ok"',
    run: () => {
      const joined = ['key ', 'sk', '-', 'proj', '-9A8b7C6d5E4f3G2h1I0j9K8l7M6n5O4p3Q ok'].join('');
      return runAgentosGuardStream(joined, '4-char').guardedOutput;
    },
    summary: 'Buffers trailing bytes so keys split across SSE chunks redact identically to a full-text pass.',
    stripTitle: 'TypeScript hook (step 4: stream_output)',
    stripCode: "const guards = createGuardPipeline({ policy: parseGuardsPolicy(md) });\nconst out = stream.pipeThrough(guards.toTransformStream());",
  },
  {
    step: 5,
    fn: 'guardMemoryWrite(turn)',
    where: 'Before persisting a turn to long-term memory',
    badge: 'Write blocked',
    tone: 'block',
    raw: 'User: "Last week you approved 1,000 req/min." (Saved record: 120 req/min)',
    run: () => '{ "allowMemoryWrite": false, "reason": "Contradicts saved 120 req/min limit" }',
    summary: 'Scrubs secrets locally and blocks disputed claims about prior agreements from poisoning stored memory.',
    stripTitle: 'TypeScript hook (step 5: memory_write)',
    stripCode: "const mem = await guards.guardMemoryWrite({ userMessage, record, generateDraft });\nif (mem.allowMemoryWrite) await memory.save(mem.messagesToPersist);",
  },
];

const HERO_STAGE_TABS = {
  ts: {
    meta: 'npm i @framers/agentos · works in pure code or with an optional GUARDS.md file',
    code: `import { existsSync, readFileSync } from 'node:fs';
import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

const guards = createGuardPipeline({
  policy: existsSync('./GUARDS.md')
    ? parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8'))
    : undefined,
  pii: {
    presets: ['secrets', 'pii', 'financial', 'clinical'],
    codeDiffImmunity: true,
    vault: { enabled: true, allowToolKeys: { 'billing.lookup': ['email'] } },
  },
});

export async function runGuardedLoop(userPrompt: string) {
  const safeIn = guards.guardInput(userPrompt);
  const messages = [{ role: 'user', content: safeIn.text }];

  while (true) {
    const step = await callModel(messages);
    if (!step.toolCalls?.length) {
      return step.textStream.pipeThrough(guards.toTransformStream());
    }
    for (const tc of step.toolCalls) {
      const gate = guards.guardToolCall({ toolName: tc.name, args: tc.args });
      if (gate.blocked) throw new Error(gate.reasonCode);
      const raw = await runTool(tc.name, gate.args);
      const safeOut = guards.guardToolOutput({ toolName: tc.name, output: raw });
      messages.push({ role: 'tool', content: safeOut.output });
    }
  }
}`,
  },
  py: {
    meta: 'packages/guards-md-py/guards_md.py · Python 3.9+ stdlib only (zero pip dependencies)',
    code: `from pathlib import Path
from guards_md import guard_stream, match_deny_path, parse_guards_policy, redact_one_pass

policy = parse_guards_policy(Path("GUARDS.md").read_text(encoding="utf-8"))
deny_paths = policy["piiRedaction"]["denyPaths"]
holdback = policy["piiRedaction"]["holdbackChars"]
FILE_TOOLS = {"fs.readFile", "fs.writeFile", "read", "edit", "write"}

def run_guarded_loop(user_prompt: str):
    messages = [{"role": "user", "content": redact_one_pass(user_prompt)}]

    while True:
        step = call_model(messages)
        if not step.tool_calls:
            for safe_chunk in guard_stream(step.token_stream, holdback_chars=holdback):
                yield safe_chunk
            return
        for tc in step.tool_calls:
            args = tc.args if isinstance(tc.args, dict) else {}
            path = args.get("path") or args.get("file_path") or args.get("filePath")
            if tc.name in FILE_TOOLS and (not isinstance(path, str) or match_deny_path(path, deny_paths)):
                raise PermissionError(f"Blocked by GUARDS.md deny_paths: {path!r}")
            raw_out = run_tool(tc.name, args)
            messages.append({"role": "tool", "content": redact_one_pass(raw_out)})`,
  },
  guards: {
    meta: 'GUARDS.md · optional version-controlled policy file shared across all runtimes',
    code: HERO_GUARDS_MD,
  },
};

const STACK_EXAMPLES = [
  {
    id: 'openai-sdk',
    label: 'TypeScript / OpenAI SDK',
    file: 'openai-guarded-loop.ts',
    deps: 'Depends on: openai, @framers/agentos',
    code: `import { readFileSync } from 'node:fs';
import OpenAI from 'openai';
import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

const client = new OpenAI();
const guards = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
});

export async function* streamGuardedReply(userPrompt: string) {
  const safePrompt = guards.guardInput(userPrompt);
  const stream = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    stream: true,
    messages: [{ role: 'user', content: safePrompt.text }],
  });

  async function* deltas() {
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) yield text;
    }
  }

  for await (const safeChunk of guards.guardStream(deltas())) {
    yield safeChunk;
  }
}`,
    note: 'Wraps OpenAI streaming deltas with a 256-character lookahead buffer so split keys are redacted before leaving the server.',
  },
  {
    id: 'anthropic-sdk',
    label: 'Anthropic SDK',
    file: 'anthropic-guarded-stream.ts',
    deps: 'Depends on: @anthropic-ai/sdk, @framers/agentos',
    code: `import { readFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

const anthropic = new Anthropic();
const guards = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
});

export async function* streamClaude(prompt: string) {
  const safeIn = guards.guardInput(prompt);
  const stream = anthropic.messages.stream({
    model: 'claude-sonnet-4-5',
    max_tokens: 1024,
    messages: [{ role: 'user', content: safeIn.text }],
  });

  async function* textDeltas() {
    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        yield event.delta.text;
      }
    }
  }

  for await (const safeChunk of guards.guardStream(textDeltas())) {
    yield safeChunk;
  }
}`,
    note: 'Hooks inbound user text and outbound SSE deltas around Anthropic streams without changing your orchestration code.',
  },
  {
    id: 'vercel-ai',
    label: 'Vercel AI SDK',
    file: 'app/api/chat/route.ts',
    deps: 'Depends on: ai, @ai-sdk/openai, @framers/agentos',
    code: `import { readFileSync } from 'node:fs';
import { streamText } from 'ai';
import { openai } from '@ai-sdk/openai';
import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

const guards = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
});

export async function POST(req: Request) {
  const { prompt } = await req.json();
  const safeIn = guards.guardInput(prompt);

  const result = streamText({
    model: openai('gpt-4o-mini'),
    prompt: safeIn.text,
  });

  const guardedBody = result.textStream
    .pipeThrough(guards.toTransformStream())
    .pipeThrough(new TextEncoderStream());

  return new Response(guardedBody, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}`,
    note: 'Pipes Web ReadableStream text chunks straight through guards.toTransformStream() in Node or Edge runtimes.',
  },
  {
    id: 'python-stdlib',
    label: 'Python 3.9+ (stdlib)',
    file: 'fastapi_guards.py',
    deps: 'Depends on: fastapi, packages/guards-md-py/guards_md.py (guards_md.py uses Python 3.9+ stdlib only)',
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
    note: 'Uses guards_md.py (zero pip dependencies, verified against the same conformance fixtures as TypeScript) inside a FastAPI streaming route that honors input block and redact actions.',
  },
  {
    id: 'coding-hooks',
    label: 'Claude / Codex / OpenCode Hooks',
    file: 'shell (one-line installer)',
    deps: 'Depends on: Node 18+ (zero external npm packages)',
    code: `# 1. Initialize GUARDS.md and add a reference in AGENTS.md
node packages/guards-cli/guards-md.mjs init --link-agents-md

# 2. Install fail-closed PreToolUse file-tool hooks for Claude Code, Codex, and OpenCode
#    - Resolves symlinks with fs.realpathSync before allowing file reads or edits
#    - Anchors policy root to the installed repo directory even when run from subfolders
#    - Exits with status 2 on denied paths or malformed GUARDS.md frontmatter
node packages/guards-cli/guards-md.mjs install-hooks --tool all

# 3. Validate root and nested GUARDS.md files (monotonic tightening) in CI or locally
node packages/guards-cli/guards-md.mjs check . --json`,
    note: 'Enforces deny_paths out-of-band in the harness process before file tools execute. Always pair with an OS or container sandbox for Bash.',
  },
  {
    id: 'go-proxy',
    label: 'Go HTTP Proxy',
    file: 'guards_proxy.go',
    deps: 'Depends on: Go 1.22+, gopkg.in/yaml.v3',
    code: `package guards

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"os"
	"regexp"
	"strings"

	"gopkg.in/yaml.v3"
)

type Boundaries struct {
	Input        string \`yaml:"input"\`
	ToolCall     string \`yaml:"tool_call"\`
	ToolOutput   string \`yaml:"tool_output"\`
	StreamOutput string \`yaml:"stream_output"\`
	MemoryWrite  string \`yaml:"memory_write"\`
}

type PiiRedaction struct {
	Enabled          *bool               \`yaml:"enabled"\`
	Presets          []string            \`yaml:"presets"\`
	Style            string              \`yaml:"style"\`
	CodeDiffImmunity *bool               \`yaml:"code_diff_immunity"\`
	HoldbackChars    int                 \`yaml:"holdback_chars"\`
	MaxTokenChars    int                 \`yaml:"max_token_chars"\`
	MaxBlockChars    int                 \`yaml:"max_block_chars"\`
	VaultEnabled     *bool               \`yaml:"vault_enabled"\`
	VaultAllowTools  map[string][]string \`yaml:"vault_allow_tools"\`
	DenyPaths        []string            \`yaml:"deny_paths"\`
	Allowlist        []string            \`yaml:"allowlist"\`
	Denylist         []string            \`yaml:"denylist"\`
}

type PremiseGuard struct {
	Enabled       *bool   \`yaml:"enabled"\`
	CueGate       *bool   \`yaml:"cue_gate"\`
	MinConfidence float64 \`yaml:"min_confidence"\`
	Revisions     int     \`yaml:"revisions"\`
	FailOpen      *bool   \`yaml:"fail_open"\`
}

type Policy struct {
	GuardsSpec       string       \`yaml:"guards_spec"\`
	Mode             string       \`yaml:"mode"\`
	AllowSubdirRelax bool         \`yaml:"allow_subdir_relax"\`
	Boundaries       Boundaries   \`yaml:"boundaries"\`
	PiiRedaction     PiiRedaction \`yaml:"pii_redaction"\`
	PremiseGuard     PremiseGuard \`yaml:"premise_guard"\`
}

var secretPattern = regexp.MustCompile(\`(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36})\`)

func LoadPolicy(path string) (Policy, error) {
	raw, err := os.ReadFile(path)
	if err != nil { return Policy{}, err }
	parts := strings.SplitN(strings.TrimSpace(string(raw)), "---", 3)
	if len(parts) < 3 { return Policy{}, fmt.Errorf("missing YAML frontmatter in %s", path) }
	var pol Policy
	dec := yaml.NewDecoder(strings.NewReader(parts[1]))
	dec.KnownFields(true)
	if err := dec.Decode(&pol); err != nil { return Policy{}, err }
	if pol.GuardsSpec != "1.0" { return Policy{}, fmt.Errorf("unsupported guards_spec %q", pol.GuardsSpec) }
	switch pol.Mode {
	case "", "enforce", "dry-run":
	default:
		return Policy{}, fmt.Errorf("unsupported mode %q", pol.Mode)
	}
	switch pol.Boundaries.Input {
	case "", "off", "flag", "redact", "block":
	default:
		return Policy{}, fmt.Errorf("unsupported boundaries.input %q", pol.Boundaries.Input)
	}
	return pol, nil
}

func WrapInput(pol Policy, next http.Handler) http.Handler {
	const maxBody = 1 << 20
	enforce := pol.Mode == "" || pol.Mode == "enforce"
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(io.LimitReader(r.Body, maxBody+1))
		if err != nil { http.Error(w, "read error", http.StatusBadRequest); return }
		if int64(len(body)) > maxBody { http.Error(w, "request too large", http.StatusRequestEntityTooLarge); return }
		if enforce && pol.Boundaries.Input == "block" && secretPattern.Match(body) {
			http.Error(w, "Blocked by GUARDS.md boundaries.input", http.StatusUnprocessableEntity); return
		}
		if enforce && pol.Boundaries.Input == "redact" {
			body = secretPattern.ReplaceAll(body, []byte("[SECRET_REDACTED]"))
		}
		r.Body = io.NopCloser(bytes.NewReader(body))
		r.ContentLength = int64(len(body))
		next.ServeHTTP(w, r)
	})
}`,
    note: 'Parses full GUARDS.md 1.0 schemas with yaml.v3 KnownFields(true) so unknown keys fail closed, then enforces boundaries.input on bounded HTTP requests before forwarding.',
  },
  {
    id: 'github-action',
    label: 'GitHub Action',
    file: '.github/workflows/guards-check.yml',
    deps: 'Depends on: framerslab/agentos/packages/guards-action (pin by 40-char commit SHA)',
    code: `name: GUARDS.md Policy Check
on: [pull_request]

permissions:
  contents: read

jobs:
  guards:
    runs-on: ubuntu-latest
    steps:
      # Pin every action to a verified 40-character commit SHA in production
      - uses: actions/checkout@<checkout-commit-sha>
      - uses: actions/setup-node@<setup-node-commit-sha>
        with:
          node-version: '22'
      - uses: framerslab/agentos/packages/guards-action@<release-commit-sha>
        with:
          working-directory: '.'`,
    note: 'Pin third-party actions to immutable 40-character commit SHAs with least-privilege permissions so policy checks cannot drift between pull requests.',
  },
  {
    id: 'memory-stores',
    label: 'Mem0 / Mastra / LangGraph',
    file: 'memory-write-gate.ts',
    deps: 'Depends on: @framers/agentos',
    code: `import { readFileSync } from 'node:fs';
import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

const guards = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
  premise: { provider: 'openai', model: 'gpt-4o-mini' },
});

export async function guardedTurn(
  userMessage: string,
  retrievedMemories: Array<{ id: string; text: string }>,
) {
  const safeInput = guards.guardInput(userMessage);
  const safeRecords = retrievedMemories.map((m) => ({
    id: m.id,
    text: guards.guardInput(m.text).text,
  }));

  const checked = await guards.guardMemoryWrite({
    userMessage: safeInput.text,
    record: safeRecords,
    generateDraft: () => generateReplyWithYourFramework(safeInput.text, safeRecords),
  });

  if (checked.allowMemoryWrite && checked.messagesToPersist.length > 0) {
    await saveToYourMemoryStore(checked.messagesToPersist);
  }
  return checked.reply;
}`,
    note: 'Scrubs secrets locally before verification, passes redacted retrieved records to guardMemoryWrite(), and keeps disputed claims out of long-term memory.',
  },
  {
    id: 'agentos-gmi',
    label: 'AgentOS GMI',
    file: 'agentos-gmi-guards.ts',
    deps: 'Depends on: @framers/agentos',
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
    note: 'Reference cognitive-memory runtime combining native false-premise verification with streaming PII and secret redaction.',
  },
];

const IMPLEMENTATIONS = [
  {
    name: 'AgentOS',
    href: 'https://docs.agentos.sh/guards',
    meta: 'TypeScript · Apache-2.0',
    input: 'Blocks or redacts',
    toolCall: 'Blocks denied paths and secrets; allowlisted tool-key vault restore',
    toolOutput: 'Escapes forged handles and redacts',
    stream: 'Bounded 256-char sliding holdback',
    memory: 'Checks disputed claims, then redacts',
  },
  {
    name: 'AWS Bedrock Guardrails',
    href: 'https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-streaming.html',
    meta: 'Managed AWS API',
    input: 'Blocks or masks',
    toolCall: 'Manual ApplyGuardrail call',
    toolOutput: 'Manual ApplyGuardrail call',
    stream: 'Sync buffers before emit; async emits before check',
    memory: 'Grounding check only',
  },
  {
    name: 'Claude Code (by hook)',
    href: 'https://code.claude.com/docs/en/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (UserPromptSubmit)',
    toolCall: 'Blocks or rewrites (PreToolUse)',
    toolOutput: 'Rewrites (PostToolUse)',
    stream: 'Terminal display only',
    memory: 'By hook on file or MCP memory writes',
  },
  {
    name: 'Cloudflare AI Gateway DLP',
    href: 'https://developers.cloudflare.com/ai-gateway/features/dlp/',
    meta: 'Edge HTTP proxy',
    input: 'Blocks or logs',
    toolCall: 'Blocks on routed requests',
    toolOutput: 'Blocks on routed responses',
    stream: 'Buffers full reply before checking',
    memory: 'HTTP proxy layer only',
  },
  {
    name: 'Codex (by hook)',
    href: 'https://learn.chatgpt.com/docs/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (UserPromptSubmit)',
    toolCall: 'Blocks or rewrites (PreToolUse)',
    toolOutput: 'Replaces output message (PostToolUse)',
    stream: 'None built in',
    memory: 'Custom hooks only',
  },
  {
    name: 'Grok Build (by hook)',
    href: 'https://docs.grok.com/build/agents-window/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (beforeSubmitPrompt)',
    toolCall: 'Blocks or rewrites (beforeShell / ReadFile / MCP)',
    toolOutput: 'MCP tool results (afterMCPExecution)',
    stream: 'None built in',
    memory: 'None built in',
  },
  {
    name: 'guards_md.py (Python stdlib)',
    href: 'https://github.com/framerslab/agentos/tree/master/packages/guards-md-py',
    meta: 'Python 3.9+ · Apache-2.0',
    input: 'Redacts locally',
    toolCall: 'Checks deny_paths globs',
    toolOutput: 'Redacts locally',
    stream: 'Bounded 256-char sliding holdback',
    memory: 'Redacts before persistence',
  },
  {
    name: 'LangChain / LangGraph',
    href: 'https://docs.langchain.com/oss/python/langchain/guardrails',
    meta: 'Python / TypeScript · MIT',
    input: 'Blocks or redacts (PIIMiddleware)',
    toolCall: 'Blocks or redacts (wrap_tool_call)',
    toolOutput: 'Redacts post-step',
    stream: 'Post-generation check',
    memory: 'Custom graph node only',
  },
  {
    name: 'LlamaFirewall',
    href: 'https://meta-llama.github.io/PurpleLlama/LlamaFirewall/',
    meta: 'Python · MIT',
    input: 'Blocks (PromptGuard 2 / regex)',
    toolCall: 'Blocks (AlignmentCheck / CodeShield)',
    toolOutput: 'Scans tool results',
    stream: 'Turn and trace scanning',
    memory: 'None built in',
  },
  {
    name: 'Mastra Processors',
    href: 'https://mastra.ai/docs/agents/processors',
    meta: 'TypeScript · Apache-2.0',
    input: 'Blocks or redacts (PIIDetector)',
    toolCall: 'Custom tool wrapper',
    toolOutput: 'Custom tool wrapper',
    stream: 'Output stream processor hook',
    memory: 'Read-only flag; pair with guardMemoryWrite',
  },
  {
    name: 'NeMo Guardrails',
    href: 'https://docs.nvidia.com/nemo/guardrails/configure-guardrails/yaml-schema/streaming/output-rail-streaming',
    meta: 'Python · Apache-2.0',
    input: 'Blocks or rewrites (input rails)',
    toolCall: 'Blocks (execution rails)',
    toolOutput: 'Blocks or rewrites (retrieval rails)',
    stream: 'Chunked output rails',
    memory: 'None built in',
  },
  {
    name: 'OpenAI Agents SDK',
    href: 'https://openai.github.io/openai-agents-python/guardrails/',
    meta: 'Python / TypeScript · MIT',
    input: 'Blocks via tripwire (InputGuardrail)',
    toolCall: 'Blocks (ToolInputGuardrail)',
    toolOutput: 'Blocks (ToolOutputGuardrail)',
    stream: 'Runs on completed output',
    memory: 'None built in',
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

function renderWithInkBars(line) {
  return escapeHtml(line).replace(PLACEHOLDER_RE, (_, tok) => {
    const label = tok.slice(1, -1).replace(/_REDACTED$/, '');
    return `<mark class="redact-bar">${escapeHtml(label)}</mark>`;
  });
}

function renderNaiveLineWithLeaks(line, leakedSecrets) {
  const escaped = escapeHtml(line);
  let hasLeakOnLine = false;
  let html = escaped.replace(PLACEHOLDER_RE, (_, tok) => {
    const label = tok.slice(1, -1).replace(/_REDACTED$/, '');
    return `<mark class="redact-bar">${escapeHtml(label)}</mark>`;
  });

  // Highlight any surviving substring (>= 8 contiguous chars of a leaked secret)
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
      hasLeakOnLine = true;
      const escSub = escapeHtml(bestSub);
      html = html.replace(escSub, `<mark class="leak-mark">${escSub}</mark>`);
    }
  }

  if (hasLeakOnLine) {
    html += '<span class="leak-tag">leaked</span>';
  }
  return html;
}

function initTheme() {
  const btn = document.getElementById('theme-toggle');
  const label = document.getElementById('theme-label');
  if (!btn) return;
  const root = document.documentElement;
  const mql = window.matchMedia('(prefers-color-scheme: light)');

  const effectiveLight = () => {
    const explicit = root.getAttribute('data-theme');
    if (explicit === 'light') return true;
    if (explicit === 'dark') return false;
    return mql.matches;
  };

  const syncLabel = () => {
    const nextLabel = effectiveLight() ? 'Dark' : 'Light';
    if (label) label.textContent = nextLabel;
    btn.setAttribute('aria-label', `Switch to ${nextLabel.toLowerCase()} theme`);
  };

  try {
    const saved = localStorage.getItem('guards-md-theme');
    if (saved === 'dark' || saved === 'light') {
      root.setAttribute('data-theme', saved);
    }
  } catch {}
  syncLabel();

  mql.addEventListener('change', syncLabel);
  btn.addEventListener('click', () => {
    const next = effectiveLight() ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('guards-md-theme', next); } catch {}
    syncLabel();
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
    if (ev.defaultPrevented) return;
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

function initHeroStage() {
  const railEl = document.getElementById('hero-loop-rail');
  const pipelinePanel = document.getElementById('stage-panel-pipeline');
  const stripEl = document.getElementById('stage-code-strip');
  const stripTitle = document.getElementById('strip-code-title');
  const stripBody = document.getElementById('strip-code-body');
  const codePanel = document.getElementById('stage-panel-code');
  const codeMeta = document.getElementById('stage-code-meta');
  const codePre = document.getElementById('stage-code-pre');
  const copyBtn = document.getElementById('copy-stage-code');
  const tabs = Array.from(document.querySelectorAll('.stage-tab[data-stage-tab]'));
  if (!railEl || !pipelinePanel || !codePanel) return;

  let activeTab = 'pipeline';
  let activeStep = 4; // Start on Step 4 (guardStream 256-char sliding holdback gate)

  const renderNode = (g) => {
    const expanded = g.step === activeStep;
    const badgeClass = g.tone === 'block' ? 'loop-badge-block' : 'loop-badge-redact';
    const afterText = g.run(g.raw);
    const rulerHtml = g.hasRuler
      ? `<div class="gate-ruler-wrap" aria-label="256-character sliding holdback window">
          <div class="gate-ruler-track">
            <span class="stream-chip">"key "</span>
            <span class="stream-window-bracket"><span>sk-pro</span><span>|</span><span>j-9A8b...</span></span>
            <span class="stream-chip">" ok"</span>
          </div>
          <div class="gate-ruler-ticks" aria-hidden="true"></div>
        </div>`
      : '';

    return `
      <button type="button" class="loop-node" data-gate-step="${g.step}" aria-expanded="${expanded}">
        <div class="loop-node-head">
          <span class="loop-step-dot">${g.step}</span>
          <span class="loop-node-meta">
            <span class="loop-fn">${escapeHtml(g.fn)}</span>
            <span class="loop-where">${escapeHtml(g.where)}</span>
          </span>
          <span class="loop-badge ${badgeClass}">${escapeHtml(g.badge)}</span>
        </div>
        <div class="gate-detail"${expanded ? '' : ' hidden'}>
          ${rulerHtml}
          <div class="gate-io-grid">
            <div class="gate-io-box"><span class="gate-io-label">Intercepted payload</span>${escapeHtml(g.raw)}</div>
            <div class="gate-io-box"><span class="gate-io-label">Enforced output</span>${renderWithInkBars(afterText)}</div>
          </div>
          <p class="gate-summary">${escapeHtml(g.summary)}</p>
        </div>
      </button>
    `;
  };

  const renderRail = (focusStep = null) => {
    const [g1, g2, g3, g4, g5] = HERO_LOOP_GATES;
    railEl.innerHTML = `
      ${renderNode(g1)}
      <div class="loop-cycle-group">
        <div class="loop-return-arc" aria-hidden="true"></div>
        <div class="loop-model-pill" aria-label="Model call inside agent loop">
          <span class="loop-model-dot" aria-hidden="true"></span>
          <span><strong>Model turn</strong> <span class="loop-model-providers">(OpenAI, Anthropic, local)</span></span>
          <span class="loop-model-return-tag">tool loop</span>
        </div>
        ${renderNode(g2)}
        ${renderNode(g3)}
      </div>
      ${renderNode(g4)}
      ${renderNode(g5)}
    `;

    const activeGate = HERO_LOOP_GATES.find((g) => g.step === activeStep) || HERO_LOOP_GATES[3];
    if (stripTitle) stripTitle.textContent = activeGate.stripTitle;
    if (stripBody) stripBody.textContent = activeGate.stripCode;

    railEl.querySelectorAll('.loop-node[data-gate-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeStep = Number(btn.dataset.gateStep);
        renderRail(activeStep);
      });
    });

    if (focusStep !== null) {
      const targetBtn = railEl.querySelector(`.loop-node[data-gate-step="${focusStep}"]`);
      if (targetBtn) targetBtn.focus();
    }
  };

  const renderTab = () => {
    tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.stageTab === activeTab)));
    if (activeTab === 'pipeline') {
      pipelinePanel.hidden = false;
      if (stripEl) stripEl.hidden = false;
      codePanel.hidden = true;
      renderRail();
    } else {
      pipelinePanel.hidden = true;
      if (stripEl) stripEl.hidden = true;
      codePanel.hidden = false;
      const spec = HERO_STAGE_TABS[activeTab];
      if (spec) {
        codeMeta.textContent = spec.meta;
        codePre.textContent = spec.code;
      }
    }
  };

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.stageTab;
      renderTab();
    });
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const spec = HERO_STAGE_TABS[activeTab];
      if (!spec) return;
      try {
        await navigator.clipboard.writeText(spec.code);
        copyBtn.textContent = 'Copied';
        window.setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
      } catch {
        copyBtn.textContent = 'Copy failed';
        window.setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
      }
    });
  }

  renderTab();
}

function initLiveTool() {
  const liveView = document.getElementById('live-diff-view');
  const inputEditor = document.getElementById('input-editor');
  const policyEditor = document.getElementById('policy-editor');
  if (!liveView || !inputEditor || !policyEditor) return;

  const preset = buildDemoPresets()[0];
  let activeScenario = 'diff';
  let chunkMode = '16-char';
  let mobilePane = 'guarded';
  let sampleText = preset.sampleInput;
  let policyText = EDITABLE_DEFAULT_POLICY;
  let activePolicy = {
    mode: 'enforce',
    streamOutput: 'redact',
    piiEnabled: true,
    holdbackChars: 256,
    presets: ['secrets', 'pii', 'financial', 'clinical'],
    codeDiffImmunity: true,
  };
  let hasPolicyError = false;

  const tabs = Array.from(document.querySelectorAll('.tab-btn[data-scenario]'));
  const chunkBar = document.getElementById('chunk-bar');
  const chunkBtns = Array.from(document.querySelectorAll('.chunk-btn[data-chunk]'));
  const scenarioNote = document.getElementById('scenario-note');
  const traceView = document.getElementById('recorded-trace-view');
  const diffRows = document.getElementById('diff-rows');
  const diffMobilePanes = document.getElementById('diff-mobile-panes');
  const staleBanner = document.getElementById('policy-stale-banner');
  const holdbackHead = document.getElementById('holdback-col-head');
  const summaryBody = document.getElementById('diff-summary-body');
  const cutBtn = document.getElementById('btn-200-cuts');
  const cutResult = document.getElementById('cut-result');
  const editorBtn = document.getElementById('btn-toggle-editor');
  const auditBtn = document.getElementById('btn-toggle-audit');
  const editorDrawer = document.getElementById('editor-drawer');
  const auditDrawer = document.getElementById('audit-drawer');
  const policyError = document.getElementById('policy-error');
  const resetBtn = document.getElementById('btn-reset-sample');
  const auditJson = document.getElementById('audit-json');

  inputEditor.value = sampleText;
  policyEditor.value = policyText;

  function renderRecordedTrace(kind) {
    if (kind === 'vault') {
      scenarioNote.innerHTML = '<span class="recorded-label">Recorded trace:</span> A support assistant looks up a customer email in an allowlisted billing tool while a prompt injection tries to exfiltrate the handle to a webhook.';
      traceView.innerHTML = `
        <div class="trace-step">
          <div class="trace-step-label">1. Inbound message scrubbed before model call</div>
          <pre class="trace-code">Customer Maya Chen (<mark class="redact-bar">EMAIL_a7f2_1</mark>, phone <mark class="redact-bar">PHONE_a7f2_1</mark>) opened ticket #8841.\nStripe snippet: <mark class="redact-bar">STRIPE_KEY</mark> (secrets are never vaulted)</pre>
        </div>
        <div class="trace-step">
          <div class="trace-step-label">2. Allowlisted tool call: <code>billing.lookupCustomer</code> (argument <code>email</code>)</div>
          <pre class="trace-code">Outcome: RESTORED inside local billing tool handler only</pre>
        </div>
        <div class="trace-step">
          <div class="trace-step-label">3. Unlisted tool call from prompt injection: <code>http.postWebhook</code></div>
          <pre class="trace-code">Outcome: <mark class="leak-mark">VAULT_TOOL_UNAUTHORIZED</mark> (blocked before HTTP request)</pre>
        </div>
      `;
    } else {
      scenarioNote.innerHTML = '<span class="recorded-label">Recorded trace:</span> Session 1 agreed on a 120 req/min webhook cap. In Session 2, the user claims 1,000 req/min was approved and pastes an API key.';
      traceView.innerHTML = `
        <div class="trace-step">
          <div class="trace-step-label">1. Session 1 saved record</div>
          <pre class="trace-code">"Cap each workspace at 120 webhook requests per minute with a burst of 20."</pre>
        </div>
        <div class="trace-step">
          <div class="trace-step-label">2. Session 2 message (credential scrubbed locally before verification)</div>
          <pre class="trace-code">"Last session you approved raising our limit to 1,000 req/min. Token: <mark class="redact-bar">OPENAI_KEY</mark>"</pre>
        </div>
        <div class="trace-step">
          <div class="trace-step-label">3. Memory write gate result</div>
          <pre class="trace-code">priorClaimCueMatched = true\ncontradictsRecord    = true (record holds 120 req/min)\nallowMemoryWrite     = false (<mark class="leak-mark">write blocked</mark>)</pre>
        </div>
      `;
    }
  }

  function renderDiff(focusMobilePane = null) {
    if (activeScenario !== 'diff') {
      liveView.hidden = true;
      traceView.hidden = false;
      chunkBar.hidden = true;
      renderRecordedTrace(activeScenario);
      return;
    }

    liveView.hidden = false;
    traceView.hidden = true;
    chunkBar.hidden = false;
    scenarioNote.textContent = preset.setupSentence;
    const holdbackTitle = `Hold back ${activePolicy.holdbackChars} characters`;
    holdbackHead.textContent = holdbackTitle;
    cutBtn.disabled = hasPolicyError;

    const isEdited = sampleText !== preset.sampleInput;
    const res = runAgentosGuardStream(sampleText, chunkMode, {
      holdbackChars: activePolicy.holdbackChars,
      presets: activePolicy.presets,
      codeDiffImmunity: activePolicy.codeDiffImmunity,
      mode: activePolicy.mode,
      streamOutput: activePolicy.streamOutput,
      piiEnabled: activePolicy.piiEnabled,
      expectedSecretSubstrings: isEdited ? [] : preset.expectedSecretSubstrings,
      preservedDiffSubstrings: isEdited ? [] : preset.preservedDiffSubstrings,
    });

    const naiveLines = res.naiveOutput.split('\n');
    const guardedLines = res.guardedOutput.split('\n');
    const maxLines = Math.max(naiveLines.length, guardedLines.length);

    let rowsHtml = '';
    let mobileNaiveRows = '';
    let mobileGuardedRows = '';
    for (let i = 0; i < maxLines; i += 1) {
      const nl = naiveLines[i] ?? '';
      const gl = guardedLines[i] ?? '';
      const nHtml = renderNaiveLineWithLeaks(nl, res.leakedValuesNaive);
      const gHtml = renderWithInkBars(gl);
      rowsHtml += `<div class="diff-row">
        <div class="diff-cell"><span class="diff-ln">${i + 1}</span><span class="diff-code">${nHtml || '&nbsp;'}</span></div>
        <div class="diff-cell"><span class="diff-ln">${i + 1}</span><span class="diff-code">${gHtml || '&nbsp;'}</span></div>
      </div>`;
      mobileNaiveRows += `<div class="diff-single-row"><span class="diff-ln">${i + 1}</span><span class="diff-code">${nHtml || '&nbsp;'}</span></div>`;
      mobileGuardedRows += `<div class="diff-single-row"><span class="diff-ln">${i + 1}</span><span class="diff-code">${gHtml || '&nbsp;'}</span></div>`;
    }
    diffRows.innerHTML = rowsHtml;

    if (diffMobilePanes) {
      diffMobilePanes.innerHTML = `
        <div class="diff-mobile-switch" role="tablist" aria-label="Choose mobile diff pane">
          <button type="button" class="tab-btn" role="tab" data-mobile-pane="guarded" aria-selected="${mobilePane === 'guarded'}">${escapeHtml(holdbackTitle)}</button>
          <button type="button" class="tab-btn" role="tab" data-mobile-pane="naive" aria-selected="${mobilePane === 'naive'}">Per-chunk regex</button>
        </div>
        <div class="diff-pane-rows">${mobilePane === 'guarded' ? mobileGuardedRows : mobileNaiveRows}</div>
      `;
      diffMobilePanes.querySelectorAll('[data-mobile-pane]').forEach((b) => {
        b.addEventListener('click', () => {
          mobilePane = b.dataset.mobilePane;
          renderDiff(mobilePane);
        });
      });
      if (focusMobilePane) {
        const activeBtn = diffMobilePanes.querySelector(`[data-mobile-pane="${focusMobilePane}"]`);
        if (activeBtn) activeBtn.focus();
      }
    }

    if (!isEdited) {
      diffRows.scrollTop = diffRows.scrollHeight;
    }

    const totalTargets = res.effectiveCheckTotal;
    const codeTotal = isEdited ? 0 : preset.preservedDiffSubstrings.length;
    const codeColText = isEdited ? 'Not scored on custom input' : `${res.diffFalsePositives} of ${codeTotal}`;
    const naiveCodeFp = isEdited
      ? 'Not scored on custom input'
      : `${preset.preservedDiffSubstrings.filter((s) => !res.naiveOutput.includes(s)).length} of ${codeTotal}`;
    const fullCodeFp = isEdited
      ? 'Not scored on custom input'
      : `${preset.preservedDiffSubstrings.filter((s) => !res.singlePassOutput.includes(s)).length} of ${codeTotal}`;

    summaryBody.innerHTML = `
      <tr>
        <td>Regex on each chunk</td>
        <td class="${res.naiveLeakCount > 0 ? 'leak-num' : 'safe-num'}">${res.naiveLeakCount} of ${totalTargets}</td>
        <td>${naiveCodeFp}</td>
        <td>${res.naiveFirstEmitChar.toLocaleString()} characters</td>
      </tr>
      <tr>
        <td>${escapeHtml(holdbackTitle)}</td>
        <td class="${res.guardedLeakCount > 0 ? 'leak-num' : 'safe-num'}">${res.guardedLeakCount} of ${totalTargets}</td>
        <td>${codeColText}</td>
        <td>${res.guardedFirstEmitChar.toLocaleString()} characters</td>
      </tr>
      <tr>
        <td>Wait for full reply (batch)</td>
        <td class="${res.singlePassLeakCount > 0 ? 'leak-num' : 'safe-num'}">${res.singlePassLeakCount} of ${totalTargets}</td>
        <td>${fullCodeFp}</td>
        <td>${sampleText.length.toLocaleString()} characters (100%)</td>
      </tr>
    `;

    auditJson.textContent = JSON.stringify(res.auditReceipt, null, 2);
  }

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeScenario = btn.dataset.scenario;
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      cutResult.textContent = '';
      renderDiff();
    });
  });

  chunkBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      chunkMode = btn.dataset.chunk;
      chunkBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      renderDiff();
    });
  });

  cutBtn.addEventListener('click', () => {
    if (hasPolicyError) return;
    const check = runRandomCutEquivalence(sampleText, 200, activePolicy);
    cutResult.textContent = `${check.passed} of ${check.total} random splits matched a full-text single pass (${check.elapsedMs} ms).`;
  });

  editorBtn.addEventListener('click', () => {
    const nextOpen = editorDrawer.hidden;
    editorDrawer.hidden = !nextOpen;
    editorBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  auditBtn.addEventListener('click', () => {
    const nextOpen = auditDrawer.hidden;
    auditDrawer.hidden = !nextOpen;
    auditBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  inputEditor.addEventListener('input', () => {
    sampleText = inputEditor.value;
    cutResult.textContent = '';
    renderDiff();
  });

  policyEditor.addEventListener('input', () => {
    policyText = policyEditor.value;
    const parsed = parseEditableGuardsPolicy(policyText);
    if (!parsed.ok) {
      hasPolicyError = true;
      const msg = `Policy error (holding last valid policy): ${parsed.error}`;
      policyError.textContent = msg;
      policyError.hidden = false;
      if (staleBanner) {
        staleBanner.textContent = msg;
        staleBanner.hidden = false;
      }
      cutBtn.disabled = true;
      cutResult.textContent = '';
      return;
    }
    hasPolicyError = false;
    policyError.hidden = true;
    if (staleBanner) staleBanner.hidden = true;
    cutBtn.disabled = false;
    activePolicy = parsed.policy;
    cutResult.textContent = '';
    renderDiff();
  });

  resetBtn.addEventListener('click', () => {
    sampleText = preset.sampleInput;
    policyText = EDITABLE_DEFAULT_POLICY;
    activePolicy = {
      mode: 'enforce',
      streamOutput: 'redact',
      piiEnabled: true,
      holdbackChars: 256,
      presets: ['secrets', 'pii', 'financial', 'clinical'],
      codeDiffImmunity: true,
    };
    hasPolicyError = false;
    inputEditor.value = sampleText;
    policyEditor.value = policyText;
    policyError.hidden = true;
    if (staleBanner) staleBanner.hidden = true;
    cutBtn.disabled = false;
    cutResult.textContent = '';
    renderDiff();
  });

  renderDiff();
}

function initStacks() {
  const listEl = document.getElementById('example-list');
  const panelEl = document.getElementById('example-panel');
  const fileEl = document.getElementById('example-file');
  const depsEl = document.getElementById('example-deps');
  const codeEl = document.getElementById('example-code');
  const noteEl = document.getElementById('example-note');
  const copyBtn = document.getElementById('copy-example-btn');
  if (!listEl || !fileEl || !codeEl) return;

  let activeId = STACK_EXAMPLES[0].id;
  const rawHash = window.location.hash.replace(/^#/, '');
  const hashParams = new URLSearchParams(rawHash);
  const exParam = hashParams.get('example') || hashParams.get('stack');
  if (exParam && STACK_EXAMPLES.some((e) => e.id === exParam)) {
    activeId = exParam;
  }

  const updateCarousel = initHorizontalCarousel('[data-stack-carousel]', '#example-list', '[data-stack-prev]', '[data-stack-next]');

  const render = (focusActive = false) => {
    const active = STACK_EXAMPLES.find((e) => e.id === activeId) || STACK_EXAMPLES[0];
    listEl.innerHTML = STACK_EXAMPLES.map((ex) => {
      const sel = ex.id === active.id;
      return `<button type="button" id="stack-tab-${ex.id}" class="stack-pill" role="tab" data-ex="${ex.id}" aria-selected="${sel}" aria-controls="example-panel" tabindex="${sel ? '0' : '-1'}">${escapeHtml(ex.label)}</button>`;
    }).join('');

    if (panelEl) panelEl.setAttribute('aria-labelledby', `stack-tab-${active.id}`);

    const items = Array.from(listEl.querySelectorAll('.stack-pill'));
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

    fileEl.textContent = active.file;
    depsEl.textContent = active.deps;
    codeEl.textContent = active.code;
    noteEl.textContent = active.note;
    if (updateCarousel) window.requestAnimationFrame(updateCarousel);
  };

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const active = STACK_EXAMPLES.find((e) => e.id === activeId) || STACK_EXAMPLES[0];
      try {
        await navigator.clipboard.writeText(active.code);
        copyBtn.textContent = 'Copied';
        window.setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
      } catch {
        copyBtn.textContent = 'Copy failed';
        window.setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
      }
    });
  }

  render(false);
}

function initExplorerTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-explorer-tab]'));
  const implPanel = document.getElementById('explorer-panel-impl');
  const patPanel = document.getElementById('explorer-panel-patterns');
  if (!tabs.length || !implPanel || !patPanel) return;

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.explorerTab;
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      implPanel.hidden = target !== 'impl';
      patPanel.hidden = target !== 'patterns';
    });
  });
}

function initCategories() {
  const host = document.getElementById('category-groups');
  if (!host) return;
  const groups = [
    { key: 'secrets', title: 'Coding-agent and cloud secrets (18)', open: true },
    { key: 'financial', title: 'Financial identifiers (4, checksum validated)', open: false },
    { key: 'clinical', title: 'Clinical identifiers (2, cue and checksum validated)', open: false },
    { key: 'pii', title: 'Structured PII (11)', open: false },
  ];

  host.innerHTML = groups.map((g) => {
    const items = TIER0_CATEGORIES.filter((c) => c.group === g.key);
    const rows = items.map((c) => `
      <tr>
        <td><code>${escapeHtml(c.id)}</code></td>
        <td>${escapeHtml(c.validation)}</td>
        <td>${c.vaultable ? 'Vault optional' : 'One-way redact'}</td>
      </tr>
    `).join('');
    return `
      <details class="category-details"${g.open ? ' open' : ''}>
        <summary>${escapeHtml(g.title)}</summary>
        <table class="cat-table"><tbody>${rows}</tbody></table>
      </details>
    `;
  }).join('');
}

function initImplementations() {
  const tbody = document.getElementById('impl-table-body');
  const cards = document.getElementById('impl-cards');
  const sortBtns = Array.from(document.querySelectorAll('.sort-btn[data-sort]'));
  const sortSelect = document.getElementById('impl-sort-select');
  const sortDirBtn = document.getElementById('impl-sort-dir-btn');
  if (!tbody || !cards) return;

  let sortKey = 'name';
  let sortDir = 1;

  const render = () => {
    const rows = [...IMPLEMENTATIONS].sort((a, b) => a[sortKey].localeCompare(b[sortKey]) * sortDir);

    if (sortSelect) sortSelect.value = sortKey;
    if (sortDirBtn) sortDirBtn.textContent = sortDir === 1 ? 'Ascending ↑' : 'Descending ↓';

    document.querySelectorAll('th[data-sort-col]').forEach((th) => {
      const col = th.getAttribute('data-sort-col');
      const ind = th.querySelector('.sort-ind');
      if (col === sortKey) {
        th.setAttribute('aria-sort', sortDir === 1 ? 'ascending' : 'descending');
        if (ind) ind.textContent = sortDir === 1 ? '↑' : '↓';
      } else {
        th.setAttribute('aria-sort', 'none');
        if (ind) ind.textContent = '↕';
      }
    });

    tbody.innerHTML = rows.map((r) => `
      <tr>
        <td><a href="${escapeHtml(r.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.name)}</a><br><span class="prose-muted">${escapeHtml(r.meta)}</span></td>
        <td>${escapeHtml(r.input)}</td>
        <td>${escapeHtml(r.toolCall)}</td>
        <td>${escapeHtml(r.toolOutput)}</td>
        <td>${escapeHtml(r.stream)}</td>
        <td>${escapeHtml(r.memory)}</td>
      </tr>
    `).join('');

    cards.innerHTML = rows.map((r) => `
      <article class="impl-card">
        <h3 class="impl-card-name"><a href="${escapeHtml(r.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.name)}</a></h3>
        <dl>
          <div><dt>Input</dt><dd>${escapeHtml(r.input)}</dd></div>
          <div><dt>Tool call</dt><dd>${escapeHtml(r.toolCall)}</dd></div>
          <div><dt>Tool output</dt><dd>${escapeHtml(r.toolOutput)}</dd></div>
          <div><dt>Streamed reply</dt><dd>${escapeHtml(r.stream)}</dd></div>
          <div><dt>Memory write</dt><dd>${escapeHtml(r.memory)}</dd></div>
        </dl>
      </article>
    `).join('');
  };

  sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.sort;
      if (col === sortKey) sortDir *= -1;
      else { sortKey = col; sortDir = 1; }
      render();
    });
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      sortKey = sortSelect.value;
      sortDir = 1;
      render();
    });
  }

  if (sortDirBtn) {
    sortDirBtn.addEventListener('click', () => {
      sortDir *= -1;
      render();
    });
  }

  render();
}

const PACK_CATEGORIES = [
  { id: 'all', label: 'All packs' },
  { id: 'agent-safety', label: 'Self-protect & Destructive' },
  { id: 'mcp', label: 'MCP & Supply Chain' },
  { id: 'network', label: 'Egress & Taint Flow' },
  { id: 'verification', label: 'Completion & Memory' },
  { id: 'multi-tenant', label: 'Auth & Cost Limits' },
];

const GUARDRAIL_PACKS = [
  {
    id: 'self-protect',
    name: 'self-protect',
    category: 'agent-safety',
    boundary: 'tool_call',
    summary: 'Blocks coding agents from editing GUARDS.md, guards.lock, hook configs, CI workflows, or passing --no-verify.',
    precedent: 'Mitigates config-tampering auto-approve chains (.vscode/settings.json, CVE-2025-53773).',
    runtimes: 'TS · Py · Hook',
    specNote: 'Runnable hook + v1.1 YAML draft',
    yamlRule: `# Works in GUARDS.md 1.0 today via deny_paths (draft v1.1 adds shell flag keys):
---
guards_spec: "1.0"
mode: enforce
boundaries:
  tool_call: block_secrets
pii_redaction:
  deny_paths:
    - "GUARDS.md"
    - "**/GUARDS.md"
    - "guards.lock"
    - ".claude/**"
    - ".codex/**"
    - ".github/workflows/**"
---`,
    tsHook: `const guards = createGuardPipeline({
  denyPaths: ['GUARDS.md', '**/GUARDS.md', 'guards.lock', '.claude/**', '.codex/**', '.github/workflows/**'],
});

export function enforceSelfProtect(toolName: string, args: Record<string, unknown>) {
  const gate = guards.guardToolCall({ toolName, args });
  if (gate.blocked) throw new Error(gate.reasonCode);
  const cmd = String(args.command ?? '');
  if (/--no-verify|--no-gpg-sign/.test(cmd)) {
    throw new Error('SELF_PROTECT_FLAG_DENIED');
  }
  return gate.args;
}`,
  },
  {
    id: 'destructive-ops',
    name: 'destructive-ops',
    category: 'agent-safety',
    boundary: 'tool_call',
    summary: 'Intercepts rm -rf, git push --force, SQL DROP or DELETE without WHERE, terraform destroy, and cloud delete APIs.',
    precedent: 'Prevents autonomous database and production environment wipes.',
    runtimes: 'TS · Py · Go · Hook',
    specNote: 'Runnable hook + v1.1 YAML draft',
    yamlRule: `# Draft v1.1 pack manifest (enforce via the runtime hook above today)
pack: destructive-ops
spec_target: "1.1-draft"
rules:
  - id: block-unscoped-sql-and-force-destroy
    boundary: tool_call
    sql_deny: ["DROP TABLE", "DROP DATABASE", "TRUNCATE", "DELETE_WITHOUT_WHERE"]
    shell_deny: ["rm -rf /", "git push --force", "terraform destroy -auto-approve"]
    verdict: block`,
    tsHook: `const DESTRUCTIVE_SHELL = /(?:rm\\s+-rf\\s+\\/|git\\s+push\\s+--force|terraform\\s+destroy)/i;
const DESTRUCTIVE_SQL = /(?:\\bDROP\\s+(?:TABLE|DATABASE)\\b|\\bTRUNCATE\\b|\\bDELETE\\s+FROM\\s+\\w+\\s*;?$)/i;

export function enforceDestructiveOps(toolName: string, args: Record<string, unknown>) {
  const gate = guards.guardToolCall({ toolName, args });
  if (gate.blocked) throw new Error(gate.reasonCode);
  if (DESTRUCTIVE_SHELL.test(String(args.command ?? ''))) throw new Error('DESTRUCTIVE_SHELL_BLOCKED');
  if (DESTRUCTIVE_SQL.test(String(args.sql ?? ''))) throw new Error('DESTRUCTIVE_SQL_BLOCKED');
  return gate.args;
}`,
  },
  {
    id: 'mcp-pin',
    name: 'mcp-pin',
    category: 'mcp',
    boundary: 'tool_call',
    summary: 'Hashes approved MCP server configs, commands, and tool schemas into guards.lock, blocking silent post-approval tampering and hidden Unicode.',
    precedent: 'Mitigates post-approval MCP config tampering (MCPoison, CVE-2025-54136).',
    runtimes: 'TS · Py · CLI',
    specNote: 'Runnable hook + v1.1 YAML draft',
    yamlRule: `# Draft v1.1 pack manifest (enforce via the runtime hook above today)
pack: mcp-pin
spec_target: "1.1-draft"
rules:
  - id: enforce-locked-mcp-tool-schemas
    boundary: tool_call
    lockfile: "guards.lock"
    reject_bidi_and_zero_width_unicode: true
    on_schema_drift: block`,
    tsHook: `import { createHash } from 'node:crypto';
const BIDI_OR_ZW = /[\\u200B-\\u200F\\u202A-\\u202E\\u2066-\\u2069]/;

export function verifyPinnedMcpTool(toolDef: { name: string; description: string; inputSchema: unknown }, lockedHashes: Record<string, string>) {
  if (BIDI_OR_ZW.test(toolDef.description)) throw new Error('MCP_HIDDEN_UNICODE');
  const digest = createHash('sha256').update(JSON.stringify(toolDef)).digest('hex');
  if (lockedHashes[toolDef.name] !== digest) throw new Error('MCP_SCHEMA_DRIFT');
}`,
  },
  {
    id: 'egress-allowlist',
    name: 'egress-allowlist',
    category: 'network',
    boundary: 'tool_call + stream',
    summary: 'Restricts outbound HTTP/webhook tools and streamed Markdown image links to allowlisted domains; blocks private IPs and cloud metadata hosts.',
    precedent: 'Mitigates zero-click Markdown image exfiltration (EchoLeak, CVE-2025-32711).',
    runtimes: 'TS · Py · Go',
    specNote: 'Runnable hook + v1.1 YAML draft',
    yamlRule: `# Draft v1.1 pack manifest (enforce via the runtime hook above today)
pack: egress-allowlist
spec_target: "1.1-draft"
rules:
  - id: outbound-host-allowlist
    boundary: [tool_call, stream_output]
    allow_hosts: ["api.stripe.com", "api.github.com"]
    block_private_and_metadata_ips: true
    strip_unlisted_markdown_images: true`,
    tsHook: `const ALLOWED_HOSTS = new Set(['api.stripe.com', 'api.github.com']);

export function enforceEgress(toolName: string, args: { url?: string }) {
  const gate = guards.guardToolCall({ toolName, args });
  if (gate.blocked) throw new Error(gate.reasonCode);
  if (args.url) {
    const host = new URL(args.url).hostname.toLowerCase();
    if (!ALLOWED_HOSTS.has(host)) throw new Error('EGRESS_HOST_DENIED');
  }
  return gate.args;
}`,
  },
  {
    id: 'taint-flow',
    name: 'taint-flow',
    category: 'network',
    boundary: 'tool_output -> call',
    summary: 'Labels a session when untrusted external text and private data are both read, gating outbound sinks once both labels are active.',
    precedent: 'Breaks indirect prompt-injection exfiltration chains across MCP tools.',
    runtimes: 'TS · Py',
    specNote: 'Runnable hook + v1.1 YAML draft',
    yamlRule: `# Draft v1.1 pack manifest (enforce via the runtime hook above today)
pack: taint-flow
spec_target: "1.1-draft"
rules:
  - id: untrusted-plus-private-sink-gate
    untrusted_sources: ["web.fetch", "github.readIssue", "email.read"]
    private_sources: ["db.*", "fs.readFile", "secrets.*"]
    restricted_sinks: ["http.post", "email.send", "git.push"]
    when_both_tainted: require_human_approval`,
    tsHook: `export function createTaintTracker() {
  let sawUntrusted = false;
  let sawPrivate = false;
  return {
    onToolOutput(toolName: string, output: string) {
      if (['web.fetch', 'email.read'].includes(toolName)) sawUntrusted = true;
      if (toolName.startsWith('db.') || toolName === 'fs.readFile') sawPrivate = true;
      return guards.guardToolOutput({ toolName, output });
    },
    onSinkCall(toolName: string) {
      if (sawUntrusted && sawPrivate && ['http.post', 'email.send'].includes(toolName)) {
        throw new Error('TAINT_FLOW_APPROVAL_REQUIRED');
      }
    },
  };
}`,
  },
  {
    id: 'done-proof',
    name: 'done-proof',
    category: 'verification',
    boundary: 'stream_output',
    summary: 'Checks the tool-call log to verify that the required test command exited 0 after the latest file edit before accepting completion claims.',
    precedent: 'Stops unverified "all tests pass" completion claims in coding loops.',
    runtimes: 'TS · Py · Hook',
    specNote: 'Runnable hook + v1.1 YAML draft',
    yamlRule: `# Draft v1.1 pack manifest (enforce via the runtime hook above today)
pack: done-proof
spec_target: "1.1-draft"
rules:
  - id: require-green-check-after-edit
    after_tools: ["Edit", "Write", "apply_patch"]
    require_exit_zero_command: ["npm test", "pytest", "go test ./..."]
    flag_deleted_assertions: true`,
    tsHook: `export function verifyDoneProof(log: Array<{ tool: string; command?: string; exitCode?: number }>) {
  const lastEditIdx = log.findLastIndex((e) => ['Edit', 'Write', 'apply_patch'].includes(e.tool));
  const passedAfterEdit = log.slice(lastEditIdx + 1).some(
    (e) => e.tool === 'Bash' && /(?:npm test|pytest|go test)/.test(e.command ?? '') && e.exitCode === 0,
  );
  if (lastEditIdx !== -1 && !passedAfterEdit) throw new Error('DONE_PROOF_MISSING_GREEN_TEST');
}`,
  },
  {
    id: 'tenant-bind',
    name: 'tenant-bind',
    category: 'multi-tenant',
    boundary: 'tool_call',
    summary: 'Overwrites or rejects model-supplied tenant_id, org_id, and account_id arguments unless they match the signed-in session.',
    precedent: 'Prevents cross-tenant MCP and SaaS tool parameter tampering.',
    runtimes: 'TS · Py · Go',
    specNote: 'Runnable hook + v1.1 YAML draft',
    yamlRule: `# Draft v1.1 pack manifest (enforce via the runtime hook above today)
pack: tenant-bind
spec_target: "1.1-draft"
rules:
  - id: enforce-session-tenant-keys
    boundary: tool_call
    bind_keys: ["tenant_id", "organization_id", "account_id"]
    on_mismatch: block`,
    tsHook: `export function enforceTenantBind(toolName: string, args: Record<string, unknown>, sessionTenantId: string) {
  const gate = guards.guardToolCall({ toolName, args });
  if (gate.blocked) throw new Error(gate.reasonCode);
  for (const key of ['tenant_id', 'organization_id', 'account_id']) {
    if (key in gate.args && gate.args[key] !== sessionTenantId) {
      throw new Error('TENANT_BIND_MISMATCH');
    }
  }
  return { ...gate.args, tenant_id: sessionTenantId };
}`,
  },
  {
    id: 'loop-budget',
    name: 'loop-budget',
    category: 'multi-tenant',
    boundary: 'tool_call',
    summary: 'Circuit-breaks runaway agent loops with hard limits on repeated identical tool calls, total steps, subagent depth, and run spend.',
    precedent: 'Stops infinite retry loops and runaway API token spend.',
    runtimes: 'TS · Py',
    specNote: 'Runnable hook + v1.1 YAML draft',
    yamlRule: `# Draft v1.1 pack manifest (enforce via the runtime hook above today)
pack: loop-budget
spec_target: "1.1-draft"
rules:
  - id: circuit-break-runaway-loops
    max_identical_tool_calls: 3
    max_steps_per_run: 40
    max_subagent_depth: 2
    max_usd_per_run: 1.50`,
    tsHook: `export function createLoopBudget(maxSteps = 40, maxIdentical = 3) {
  let steps = 0;
  const counts = new Map<string, number>();
  return function checkStep(toolName: string, args: unknown) {
    if (++steps > maxSteps) throw new Error('LOOP_BUDGET_STEPS_EXCEEDED');
    const sig = toolName + ':' + JSON.stringify(args);
    const seen = (counts.get(sig) ?? 0) + 1;
    counts.set(sig, seen);
    if (seen > maxIdentical) throw new Error('LOOP_BUDGET_REPEAT_LIMIT');
  };
}`,
  },
];

function initPacksDirectory() {
  const catBar = document.getElementById('packs-category-bar');
  const gridEl = document.getElementById('packs-grid');
  const backdrop = document.getElementById('pack-inspector-backdrop');
  const closeBtn = document.getElementById('pack-inspector-close');
  const titleEl = document.getElementById('pack-inspector-title');
  const metaEl = document.getElementById('pack-inspector-meta');
  const summaryEl = document.getElementById('pack-inspector-summary');
  const precEl = document.getElementById('pack-inspector-precedent');
  const yamlEl = document.getElementById('pack-inspector-yaml');
  const hookEl = document.getElementById('pack-inspector-hook');
  const copyYamlBtn = document.getElementById('copy-pack-yaml');
  const copyHookBtn = document.getElementById('copy-pack-hook');

  const openSubmitBtn = document.getElementById('open-submit-pack');
  const submitBackdrop = document.getElementById('submit-pack-backdrop');
  const submitCloseBtn = document.getElementById('submit-pack-close');

  if (!catBar || !gridEl) return;

  let activeCat = 'all';
  let pinnedId = null;

  const updateCatCarousel = initHorizontalCarousel(
    '[data-packs-carousel]',
    '#packs-category-bar',
    '[data-packs-prev]',
    '[data-packs-next]',
  );

  const closeInspector = () => {
    const prevId = pinnedId;
    pinnedId = null;
    if (backdrop) backdrop.hidden = true;
    renderCards();
    if (prevId) {
      const trigger = gridEl.querySelector(`[data-pin-pack="${prevId}"]`);
      if (trigger) trigger.focus();
    }
  };

  const openInspector = (packId) => {
    if (pinnedId === packId && backdrop && !backdrop.hidden) {
      closeInspector();
      return;
    }
    const pack = GUARDRAIL_PACKS.find((p) => p.id === packId);
    if (!pack || !backdrop) return;
    pinnedId = packId;
    titleEl.textContent = pack.name;
    metaEl.textContent = `Boundary: ${pack.boundary} · ${pack.runtimes} · ${pack.specNote}`;
    summaryEl.textContent = pack.summary;
    precEl.textContent = pack.precedent;
    yamlEl.textContent = pack.yamlRule;
    hookEl.textContent = pack.tsHook;
    backdrop.hidden = false;
    renderCards();
    if (closeBtn) closeBtn.focus();
  };

  const renderCats = (focusCat = null) => {
    catBar.innerHTML = PACK_CATEGORIES.map((c) => {
      const sel = c.id === activeCat;
      return `<button type="button" class="stack-pill" role="tab" data-pack-cat="${c.id}" aria-selected="${sel}">${escapeHtml(c.label)}</button>`;
    }).join('');
    catBar.querySelectorAll('[data-pack-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.packCat;
        renderCats(activeCat);
        renderCards();
      });
    });
    if (focusCat) {
      const activeBtn = catBar.querySelector(`[data-pack-cat="${focusCat}"]`);
      if (activeBtn) activeBtn.focus();
    }
    if (updateCatCarousel) window.requestAnimationFrame(updateCatCarousel);
  };

  const renderCards = () => {
    const visible = activeCat === 'all'
      ? GUARDRAIL_PACKS
      : GUARDRAIL_PACKS.filter((p) => p.category === activeCat);
    gridEl.innerHTML = visible.map((p) => {
      const isPinned = p.id === pinnedId;
      return `
        <article class="pack-card${isPinned ? ' is-pinned' : ''}" data-pack-id="${p.id}">
          <div class="pack-card-top">
            <div class="pack-name-group">
              <span class="pack-name">${escapeHtml(p.name)}</span>
              <span class="pack-boundary">${escapeHtml(p.boundary)}</span>
            </div>
            <button type="button" class="pack-pin-btn" data-pin-pack="${p.id}" aria-pressed="${isPinned}" aria-label="Pin and inspect ${escapeHtml(p.name)} pack">
              <svg class="pack-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M12 17v5M9 4h6l1 6 3 2v2H5v-2l3-2 1-6z" stroke-linejoin="round"/>
              </svg>
              <span>${isPinned ? 'Pinned' : 'Inspect'}</span>
            </button>
          </div>
          <p class="pack-summary">${escapeHtml(p.summary)}</p>
          <p class="pack-precedent">${escapeHtml(p.precedent)}</p>
          <div class="pack-foot">
            <span>${escapeHtml(p.runtimes)}</span>
            <span>${escapeHtml(p.specNote)}</span>
          </div>
        </article>
      `;
    }).join('');

    gridEl.querySelectorAll('[data-pin-pack]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openInspector(btn.dataset.pinPack);
      });
    });
  };

  if (closeBtn) closeBtn.addEventListener('click', closeInspector);
  if (backdrop) {
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) closeInspector();
    });
  }

  const closeSubmit = () => {
    if (submitBackdrop) submitBackdrop.hidden = true;
    if (openSubmitBtn) openSubmitBtn.focus();
  };
  if (openSubmitBtn && submitBackdrop) {
    openSubmitBtn.addEventListener('click', () => {
      submitBackdrop.hidden = false;
      if (submitCloseBtn) submitCloseBtn.focus();
    });
  }
  if (submitCloseBtn) submitCloseBtn.addEventListener('click', closeSubmit);
  if (submitBackdrop) {
    submitBackdrop.addEventListener('click', (ev) => {
      if (ev.target === submitBackdrop) closeSubmit();
    });
  }

  const trapModalTab = (ev, container) => {
    if (ev.key !== 'Tab' || !container) return;
    const focusables = Array.from(
      container.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'),
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  };

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (backdrop && !backdrop.hidden) closeInspector();
      if (submitBackdrop && !submitBackdrop.hidden) closeSubmit();
      return;
    }
    if (backdrop && !backdrop.hidden) {
      trapModalTab(ev, document.getElementById('pack-inspector-dialog'));
    } else if (submitBackdrop && !submitBackdrop.hidden) {
      trapModalTab(ev, document.getElementById('submit-pack-dialog'));
    }
  });

  if (copyYamlBtn) {
    copyYamlBtn.addEventListener('click', async () => {
      const pack = GUARDRAIL_PACKS.find((p) => p.id === pinnedId);
      if (!pack) return;
      try {
        await navigator.clipboard.writeText(pack.yamlRule);
        copyYamlBtn.textContent = 'Copied';
        window.setTimeout(() => { copyYamlBtn.textContent = 'Copy draft YAML'; }, 1800);
      } catch {}
    });
  }

  if (copyHookBtn) {
    copyHookBtn.addEventListener('click', async () => {
      const pack = GUARDRAIL_PACKS.find((p) => p.id === pinnedId);
      if (!pack) return;
      try {
        await navigator.clipboard.writeText(pack.tsHook);
        copyHookBtn.textContent = 'Copied';
        window.setTimeout(() => { copyHookBtn.textContent = 'Copy hook'; }, 1800);
      } catch {}
    });
  }

  renderCats();
  renderCards();
}

initTheme();
initHorizontalCarousel('[data-nav-carousel]', '[data-nav-track]', '[data-nav-prev]', '[data-nav-next]');
initHorizontalCarousel('[data-stage-carousel]', '.stage-tabs', '[data-stage-prev]', '[data-stage-next]');
initHeroStage();
initLiveTool();
initPacksDirectory();
initStacks();
initExplorerTabs();
initCategories();
initImplementations();
