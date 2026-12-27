import {
  TIER0_CATEGORIES,
  buildDemoPresets,
  hasSignificantLeak,
  parseEditableGuardsPolicy,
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

const IMPLEMENTATIONS = [
  {
    name: 'AgentOS',
    href: 'https://docs.agentos.sh/guards',
    meta: 'TypeScript · Apache-2.0',
    input: 'Blocks or redacts',
    toolCall: 'Blocks denied paths and secrets; tool-key vault restore',
    toolOutput: 'Escapes forged handles and redacts',
    stream: 'Blocks or redacts after ~300 chars (256-char holdback)',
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
    memory: 'Grounding check only (no write gate)',
  },
  {
    name: 'Claude Code (by hook)',
    href: 'https://code.claude.com/docs/en/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (UserPromptSubmit)',
    toolCall: 'Blocks or rewrites (PreToolUse)',
    toolOutput: 'Rewrites (PostToolUse)',
    stream: 'No (terminal display only)',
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
    memory: 'No (HTTP proxy layer only)',
  },
  {
    name: 'Codex (by hook)',
    href: 'https://learn.chatgpt.com/docs/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (UserPromptSubmit)',
    toolCall: 'Blocks or rewrites (PreToolUse)',
    toolOutput: 'Replaces output message (PostToolUse)',
    stream: 'No',
    memory: 'No built-in gate (custom hooks only)',
  },
  {
    name: 'Grok Build (formerly Cursor, by hook)',
    href: 'https://docs.grok.com/build/agents-window/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (beforeSubmitPrompt)',
    toolCall: 'Blocks or rewrites (beforeShell/MCP/ReadFile)',
    toolOutput: 'MCP tool results only (afterMCPExecution)',
    stream: 'No',
    memory: 'No built-in gate',
  },
  {
    name: 'LangChain / LangGraph',
    href: 'https://docs.langchain.com/oss/python/langchain/guardrails',
    meta: 'Python / TypeScript · MIT',
    input: 'Blocks or redacts (PIIMiddleware)',
    toolCall: 'Blocks or redacts (wrap_tool_call)',
    toolOutput: 'Redacts (wrap_tool_call post-step)',
    stream: 'Post-generation (no 256-char SSE lookahead)',
    memory: 'Custom graph node only',
  },
  {
    name: 'LlamaFirewall',
    href: 'https://meta-llama.github.io/PurpleLlama/LlamaFirewall/',
    meta: 'Python · MIT',
    input: 'Blocks (PromptGuard 2 / regex)',
    toolCall: 'Blocks (AlignmentCheck / CodeShield)',
    toolOutput: 'Scans tool results',
    stream: 'Turn and trace scanning (not SSE lookahead)',
    memory: 'No built-in write gate',
  },
  {
    name: 'Mastra Processors',
    href: 'https://mastra.ai/docs/agents/processors',
    meta: 'TypeScript · Apache-2.0',
    input: 'Blocks or redacts (PIIDetector)',
    toolCall: 'Custom tool wrapper',
    toolOutput: 'Custom tool wrapper',
    stream: 'Output stream processor hook',
    memory: 'Read-only flag; no claim verifier built in',
  },
  {
    name: 'NeMo Guardrails',
    href: 'https://docs.nvidia.com/nemo/guardrails/configure-guardrails/yaml-schema/streaming/output-rail-streaming',
    meta: 'Python · Apache-2.0',
    input: 'Blocks or rewrites (input rails)',
    toolCall: 'Blocks (execution rails)',
    toolOutput: 'Blocks or rewrites (retrieval rails)',
    stream: 'Chunked output rails (shows text first by default)',
    memory: 'No built-in write gate',
  },
  {
    name: 'OpenAI Agents SDK',
    href: 'https://openai.github.io/openai-agents-python/guardrails/',
    meta: 'Python / TypeScript · MIT',
    input: 'Blocks via tripwire (InputGuardrail)',
    toolCall: 'Blocks (ToolInputGuardrail)',
    toolOutput: 'Blocks (ToolOutputGuardrail)',
    stream: 'Runs on completed output (OutputGuardrail)',
    memory: 'No built-in write gate',
  },
  {
    name: 'Presidio (Data Privacy Stack)',
    href: 'https://github.com/data-privacy-stack/presidio',
    meta: 'Python / Docker · MIT',
    input: 'Redacts or anonymizes',
    toolCall: 'Custom wrapper around Analyzer/Anonymizer',
    toolOutput: 'Custom wrapper around Analyzer/Anonymizer',
    stream: 'Request/response batch (no SSE holdback)',
    memory: 'No built-in write gate',
  },
];

const EXAMPLES = [
  {
    id: 'claude-hook',
    title: 'Stop a coding agent reading .env',
    sub: 'Claude Code PreToolUse file-tool hook',
    file: '.claude/hooks/guards-deny-paths.mjs',
    deps: 'Depends on: Claude Code, Node 18+ (zero external packages)',
    code: `// Wire under "PreToolUse" in .claude/settings.json for file tools:
// { "matcher": "Read|Edit|Write", "hooks": [{ "type": "command", "command": "node .claude/hooks/guards-deny-paths.mjs" }] }
// Enforce shell/Bash file restrictions with an OS or container sandbox alongside this file-tool hook.
import { readFileSync } from 'node:fs';

function parseDenyPaths(md) {
  const fm = /^---\\r?\\n([\\s\\S]*?)\\r?\\n---/.exec(md.trim());
  if (!fm) throw new Error('Missing YAML frontmatter in GUARDS.md');
  const lines = fm[1].split(/\\r?\\n/);
  const idx = lines.findIndex((l) => /^\\s*deny_paths\\s*:/.test(l));
  if (idx === -1) throw new Error('Missing deny_paths in GUARDS.md');
  const rest = lines[idx].split(':').slice(1).join(':').trim();
  if (rest.startsWith('[') && rest.endsWith(']')) {
    const items = rest.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    if (!items.length) throw new Error('Empty flow list in deny_paths');
    return items;
  }
  if (rest !== '') throw new Error('Unsupported deny_paths syntax');
  const baseIndent = lines[idx].length - lines[idx].trimStart().length;
  const out = [];
  for (let i = idx + 1; i < lines.length; i += 1) {
    const line = lines[i].replace(/#.*$/, '').trimEnd();
    if (!line.trim()) continue;
    const indent = line.length - line.trimStart().length;
    if (indent <= baseIndent) break;
    const item = /^\\s*-\\s*(.+)$/.exec(line);
    if (!item) throw new Error(\`Invalid deny_paths list entry at line \${i + 2}\`);
    out.push(item[1].trim().replace(/^["']|["']$/g, ''));
  }
  if (!out.length) throw new Error('Empty deny_paths list');
  return out;
}

const toRegex = (glob) => {
  const body = glob.replace(/[.+^$()|[\\]\\\\]/g, '\\\\$&').replace(/\\*\\*\\//g, '(?:.*/)?').replace(/\\*/g, '[^/]*');
  return new RegExp(\`^\${body}$\`, 'i');
};

try {
  const denyPaths = parseDenyPaths(readFileSync('./GUARDS.md', 'utf8'));
  const event = JSON.parse(readFileSync(0, 'utf8'));
  const rawPath = String(event.tool_input?.file_path ?? '').replace(/\\\\/g, '/').replace(/^\\.\\//, '');
  if (rawPath && denyPaths.some((glob) => toRegex(glob).test(rawPath))) {
    process.stderr.write(\`Blocked by GUARDS.md deny_paths: \${rawPath}\\n\`);
    process.exit(2);
  }
} catch (err) {
  process.stderr.write(\`GUARDS.md hook failed closed: \${err.message}\\n\`);
  process.exit(2);
}`,
    note: 'Parses both block-list and flow-list deny_paths from GUARDS.md, anchors full file paths so *.key never blocks schema.keywords.md, and fails closed with exit code 2.',
  },
  {
    id: 'python-presidio',
    title: 'Scrub prompts in Python',
    sub: 'FastAPI, PyYAML, and Microsoft Presidio',
    file: 'guards_middleware.py',
    deps: 'Depends on: fastapi, pydantic, pyyaml, presidio-analyzer, presidio-anonymizer',
    code: `from pathlib import Path
import yaml
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from presidio_analyzer import AnalyzerEngine
from presidio_anonymizer import AnonymizerEngine

ALLOWED_TOP_KEYS = {"guards_spec", "mode", "allow_subdir_relax", "boundaries", "pii_redaction", "premise_guard"}
ALLOWED_BOUNDARY_KEYS = {"input", "tool_call", "tool_output", "stream_output", "memory_write"}
ALLOWED_INPUT_ACTIONS = {"off", "flag", "redact", "block"}

raw = Path("GUARDS.md").read_text(encoding="utf-8")
parts = raw.split("---", 2)
if len(parts) < 3:
    raise RuntimeError("Missing YAML frontmatter in GUARDS.md")
frontmatter = yaml.safe_load(parts[1]) or {}
unknown = set(frontmatter) - ALLOWED_TOP_KEYS
boundaries = frontmatter.get("boundaries") or {}
unknown_boundaries = set(boundaries) - ALLOWED_BOUNDARY_KEYS
input_action = boundaries.get("input", "off")
if frontmatter.get("guards_spec") != "1.0" or unknown or unknown_boundaries or input_action not in ALLOWED_INPUT_ACTIONS:
    raise RuntimeError("Invalid GUARDS.md frontmatter")

analyzer = AnalyzerEngine()
anonymizer = AnonymizerEngine()
app = FastAPI()

class ChatRequest(BaseModel):
    prompt: str

def guard_input(text: str) -> str:
    if input_action not in ("redact", "block"):
        return text
    findings = analyzer.analyze(text=text, language="en")
    if input_action == "block" and findings:
        raise ValueError("Blocked by GUARDS.md boundaries.input")
    return anonymizer.anonymize(text=text, analyzer_results=findings).text

@app.post("/chat")
async def chat(req: ChatRequest):
    try:
        clean_prompt = guard_input(req.prompt)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"guarded_prompt": clean_prompt}`,
    note: 'Validates GUARDS.md 1.0 frontmatter keys in Python, runs Presidio on incoming FastAPI requests, and returns HTTP 422 when boundaries.input is set to block.',
  },
  {
    id: 'go-http-proxy',
    title: 'Enforce input rules in a Go proxy',
    sub: 'Go net/http middleware and yaml.v3',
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
	if err != nil {
		return Policy{}, err
	}
	parts := strings.SplitN(strings.TrimSpace(string(raw)), "---", 3)
	if len(parts) < 3 {
		return Policy{}, fmt.Errorf("missing YAML frontmatter in %s", path)
	}
	var pol Policy
	dec := yaml.NewDecoder(strings.NewReader(parts[1]))
	dec.KnownFields(true)
	if err := dec.Decode(&pol); err != nil {
		return Policy{}, err
	}
	if pol.GuardsSpec != "1.0" {
		return Policy{}, fmt.Errorf("unsupported guards_spec %q", pol.GuardsSpec)
	}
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
	action := pol.Boundaries.Input
	enforce := pol.Mode == "" || pol.Mode == "enforce"
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(io.LimitReader(r.Body, maxBody+1))
		if err != nil {
			http.Error(w, "read error", http.StatusBadRequest)
			return
		}
		if int64(len(body)) > maxBody {
			http.Error(w, "request body too large", http.StatusRequestEntityTooLarge)
			return
		}
		if enforce && action == "block" && secretPattern.Match(body) {
			http.Error(w, "Blocked by GUARDS.md boundaries.input", http.StatusUnprocessableEntity)
			return
		}
		if enforce && action == "redact" {
			body = secretPattern.ReplaceAll(body, []byte("[SECRET_REDACTED]"))
		}
		r.Body = io.NopCloser(bytes.NewReader(body))
		r.ContentLength = int64(len(body))
		next.ServeHTTP(w, r)
	})
}`,
    note: 'Uses yaml.v3 KnownFields(true) so unknown YAML keys fail closed at startup, then enforces boundaries.input across HTTP requests before forwarding upstream.',
  },
  {
    id: 'agentos-stream',
    title: 'Redact a reply while it streams',
    sub: 'TypeScript reference (@framers/agentos)',
    file: 'stream-guard.ts',
    deps: 'Depends on: @framers/agentos (Node, Edge, or browser; load GUARDS.md text in caller)',
    code: `import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

// Pass GUARDS.md text loaded from disk in Node, bundled at build time on Edge, or fetched in a browser
export function createStreamGuard(guardsMdText: string) {
  const pipeline = createGuardPipeline({
    policy: parseGuardsPolicy(guardsMdText),
  });

  // Works over any AsyncIterable<string> or Web ReadableStream<string>
  return async function streamGuardedReply(
    deltas: AsyncIterable<string>,
    write: (chunk: string) => void,
  ) {
    for await (const safeChunk of pipeline.guardStream(deltas)) {
      write(safeChunk);
    }
  };
}`,
    note: 'Holds back 256 characters so credentials split across arbitrary chunk sizes redact identically to a full-text pass, while leaving commit SHAs and UUIDs untouched.',
  },
  {
    id: 'vercel-ai',
    title: 'Pipe Edge streams through TransformStream',
    sub: 'Next.js Route Handler and Vercel AI SDK',
    file: 'route.ts',
    deps: 'Depends on: ai, @framers/agentos',
    code: `import { streamText } from 'ai';
import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline();

export async function POST(req: Request) {
  const { prompt } = await req.json();
  const safeInput = pipeline.guardInput(String(prompt ?? ''));
  const result = streamText({ model, prompt: safeInput.text });

  return new Response(result.textStream.pipeThrough(pipeline.toTransformStream()), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}`,
    note: 'Uses standard Web TransformStream backpressure for Next.js Route Handlers and Edge runtimes.',
  },
  {
    id: 'mcp-server',
    title: 'Gate an MCP tool server',
    sub: 'Model Context Protocol SDK and session vault',
    file: 'mcp-boundary.ts',
    deps: 'Depends on: @modelcontextprotocol/sdk, @framers/agentos',
    code: `import { readFileSync } from 'node:fs';
import { createGuardPipeline, parseGuardsPolicy } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
  pii: {
    redactionStyle: 'indexed-placeholder',
    vault: {
      enabled: true,
      allowToolKeys: { 'billing.lookupCustomer': ['email'] },
    },
  },
});

export async function runTool(toolName: string, rawArgs: Record<string, unknown>) {
  const checked = pipeline.guardToolCall({ toolName, args: rawArgs });
  if (checked.blocked) {
    return { error: checked.reasonCode, blockedPaths: checked.blockedPaths };
  }
  const rawOutput = await executeMcpHandler(toolName, checked.args);
  return pipeline.guardToolOutput({ toolName, output: rawOutput }).output;
}`,
    note: 'Blocks denied file paths and secrets, restores session PII handles only on allowlisted tool argument keys, and escapes forged handles in tool output.',
  },
  {
    id: 'memory-stores',
    title: 'Verify claims before saving to Mem0 or LangGraph',
    sub: 'Mem0, Mastra, LangGraph, or ElizaOS write check',
    file: 'mem0-write-gate.ts',
    deps: 'Depends on: mem0ai (or @mastra/memory, @langchain/langgraph, @elizaos/core), @framers/agentos',
    code: `import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline({
  premise: { provider: 'openai', model: 'gpt-4o-mini' },
});

const safeInput = pipeline.guardInput(userMessage);
const { results } = await mem0.search(safeInput.text, { userId, limit: 5 });
const safeRecords = results.map((m) => ({
  id: m.id,
  text: pipeline.guardInput(m.memory).text,
}));

const checked = await pipeline.guardMemoryWrite({
  userMessage: safeInput.text,
  record: safeRecords,
  generateDraft: () => draftReply(safeInput.text, safeRecords),
});

if (checked.allowMemoryWrite && checked.messagesToPersist.length > 0) {
  await mem0.add(checked.messagesToPersist, { userId });
}
return checked.reply;`,
    note: 'The same guardMemoryWrite() pattern wraps Mem0, Mastra recall with readOnly drafts, LangGraph reply nodes, and ElizaOS room history.',
  },
  {
    id: 'openai-sdk',
    title: 'Wrap OpenAI chat completion streams',
    sub: 'OpenAI Node SDK',
    file: 'openai-stream.ts',
    deps: 'Depends on: openai, @framers/agentos',
    code: `import OpenAI from 'openai';
import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY ?? 'YOUR_API_KEY' });
const pipeline = createGuardPipeline();

const safeInput = pipeline.guardInput(userPrompt);
const completion = await openai.chat.completions.create({
  model: 'gpt-4o-mini',
  stream: true,
  messages: [{ role: 'user', content: safeInput.text }],
});

async function* deltas() {
  for await (const part of completion) {
    const token = part.choices[0]?.delta?.content;
    if (token) yield token;
  }
}

for await (const chunk of pipeline.guardStream(deltas())) {
  process.stdout.write(chunk);
}`,
    note: 'Drop-in wrapper around OpenAI chat completion streams with zero changes to your orchestration loop.',
  },
  {
    id: 'anthropic-sdk',
    title: 'Wrap Anthropic message streams',
    sub: 'Anthropic TypeScript SDK',
    file: 'anthropic-stream.ts',
    deps: 'Depends on: @anthropic-ai/sdk, @framers/agentos',
    code: `import Anthropic from '@anthropic-ai/sdk';
import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? 'YOUR_API_KEY' });
const pipeline = createGuardPipeline();

const safeInput = pipeline.guardInput(userPrompt);
const stream = anthropic.messages.stream({
  model: 'claude-sonnet-4-5',
  max_tokens: 1024,
  messages: [{ role: 'user', content: safeInput.text }],
});

async function* textDeltas() {
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      yield event.delta.text;
    }
  }
}

for await (const chunk of pipeline.guardStream(textDeltas())) {
  process.stdout.write(chunk);
}`,
    note: 'Applies identical local redaction to Claude prompt inputs and streaming text deltas.',
  },
  {
    id: 'agentos-memory',
    title: 'Check a disputed claim against saved notes',
    sub: 'Standalone TypeScript memory write check',
    file: 'memory-write-gate.ts',
    deps: 'Depends on: @framers/agentos',
    code: `import { createGuardPipeline } from '@framers/agentos/safety/guardrails';

const pipeline = createGuardPipeline({
  premise: { provider: 'openai', model: 'gpt-4o-mini' },
});

export async function handleTurn(userMessage: string, retrievedNotes: string[]) {
  const safeInput = pipeline.guardInput(userMessage);
  const safeNotes = retrievedNotes.map((note) => pipeline.guardInput(note).text);

  const checked = await pipeline.guardMemoryWrite({
    userMessage: safeInput.text,
    record: safeNotes,
    generateDraft: () => callYourAssistant(safeInput.text, safeNotes),
  });

  if (checked.allowMemoryWrite && checked.messagesToPersist.length > 0) {
    await saveToYourMemoryStore(checked.messagesToPersist);
  }
  return checked.reply;
}`,
    note: 'Scrubs secrets locally before any model call, verifies disputed claims about past agreements against retrieved notes, and blocks unverified claims from persisting.',
  },
  {
    id: 'agentos-gmi',
    title: 'All five boundaries in one stateful agent',
    sub: 'AgentOS gmi() reference runtime',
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
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
  },
});

const session = assistant.session(sessionId, { userId });
const reply = await session.send(userMessage, { guards: { services: [piiService] } });`,
    note: 'Native cognitive-memory gmi() sessions attach false-premise checking automatically and accept createPiiGuard().asGuardrailService() for input and output scrubbing.',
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
  if (!btn) return;
  const root = document.documentElement;
  const mql = window.matchMedia('(prefers-color-scheme: dark)');

  const effectiveDark = () => {
    const explicit = root.getAttribute('data-theme');
    if (explicit === 'dark') return true;
    if (explicit === 'light') return false;
    return mql.matches;
  };

  const syncLabel = () => {
    btn.textContent = effectiveDark() ? 'Light' : 'Dark';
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
    const next = effectiveDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('guards-md-theme', next); } catch {}
    syncLabel();
  });
}

function initNavCarousel() {
  const shell = document.querySelector('[data-nav-carousel]');
  if (!shell) return;
  const track = shell.querySelector('[data-nav-track]');
  const prev = shell.querySelector('[data-nav-prev]');
  const next = shell.querySelector('[data-nav-next]');
  if (!track || !prev || !next) return;

  const update = () => {
    const overflow = track.scrollWidth - track.clientWidth > 2;
    prev.classList.toggle('visible', overflow);
    next.classList.toggle('visible', overflow);
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollWidth - track.clientWidth - track.scrollLeft <= 2;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -180, behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: 180, behavior: 'smooth' }));
  track.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      track.scrollBy({ left: -140, behavior: 'smooth' });
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      track.scrollBy({ left: 140, behavior: 'smooth' });
    }
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function initHeroCopy() {
  const btn = document.getElementById('copy-hero-file');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(HERO_GUARDS_MD);
      btn.textContent = 'Copied';
      window.setTimeout(() => { btn.textContent = 'Copy the file'; }, 1800);
    } catch {
      btn.textContent = 'Copy failed';
      window.setTimeout(() => { btn.textContent = 'Copy the file'; }, 2200);
    }
  });
}

function initLiveTool() {
  const liveView = document.getElementById('live-diff-view');
  const inputEditor = document.getElementById('input-editor');
  const policyEditor = document.getElementById('policy-editor');
  if (!liveView || !inputEditor || !policyEditor) return;

  const preset = buildDemoPresets()[0];
  let activeScenario = 'diff';
  let chunkMode = '16-char';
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
      scenarioNote.innerHTML = '<span class="recorded-label">Recorded trace:</span> A support assistant needs a customer email to run a billing lookup while an untrusted note attempts to post the handle to an external webhook.';
      traceView.innerHTML = `
        <div class="trace-step">
          <div class="trace-step-label">1. Inbound message scrubbed before model call</div>
          <pre class="trace-code">Customer Maya Chen (<mark class="redact-bar">EMAIL_a7f2_1</mark>, phone <mark class="redact-bar">PHONE_a7f2_1</mark>) opened ticket #8841.\nStripe log snippet: <mark class="redact-bar">STRIPE_KEY</mark> (secrets are never vaulted)</pre>
        </div>
        <div class="trace-step">
          <div class="trace-step-label">2. Allowlisted tool call: <code>billing.lookupCustomer</code> (argument <code>email</code>)</div>
          <pre class="trace-code">Outcome: RESTORED (vault handle resolved to real address inside local tool handler only)</pre>
        </div>
        <div class="trace-step">
          <div class="trace-step-label">3. Unlisted tool call from prompt injection: <code>http.postWebhook</code> (argument <code>body</code>)</div>
          <pre class="trace-code">Outcome: <mark class="leak-mark">VAULT_TOOL_UNAUTHORIZED</mark> (blocked before HTTP request; handle never restored)</pre>
        </div>
      `;
    } else {
      scenarioNote.innerHTML = '<span class="recorded-label">Recorded trace:</span> Session 1 agreed on a 120 req/min webhook cap. In session 2, the user claims 1,000 req/min was approved and pastes an API key.';
      traceView.innerHTML = `
        <div class="trace-step">
          <div class="trace-step-label">1. Session 1 saved record</div>
          <pre class="trace-code">"Let us cap each workspace at 120 webhook requests per minute with a burst of 20."</pre>
        </div>
        <div class="trace-step">
          <div class="trace-step-label">2. Session 2 user message (credential scrubbed locally before verification)</div>
          <pre class="trace-code">"Last session you already approved raising our webhook limit to 1,000 req/min. Token: <mark class="redact-bar">OPENAI_KEY</mark>"</pre>
        </div>
        <div class="trace-step">
          <div class="trace-step-label">3. Memory write boundary outcome</div>
          <pre class="trace-code">priorClaimCueMatched = true ("you already approved")\ncontradictsRecord    = true (record specifies 120 req/min, not 1,000)\nallowMemoryWrite     = false (<mark class="leak-mark">not saved</mark>; assistant cites the 120 req/min decision)</pre>
        </div>
      `;
    }
  }

  function scrollDiffToEnd() {
    diffRows.scrollTop = diffRows.scrollHeight;
    if (diffMobilePanes) {
      diffMobilePanes.querySelectorAll('.diff-pane-rows').forEach((el) => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }

  function renderDiff() {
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
        <div class="diff-pane">
          <div class="diff-pane-head">Regex on each chunk</div>
          <div class="diff-pane-rows" data-pane="naive">${mobileNaiveRows}</div>
        </div>
        <div class="diff-pane">
          <div class="diff-pane-head">${escapeHtml(holdbackTitle)}</div>
          <div class="diff-pane-rows" data-pane="guarded">${mobileGuardedRows}</div>
        </div>
      `;
    }
    if (!isEdited) {
      scrollDiffToEnd();
    }

    const totalTargets = res.effectiveCheckTotal;
    const codeTotal = isEdited ? 0 : preset.preservedDiffSubstrings.length;
    const codeColText = isEdited
      ? 'Not scored on edited text'
      : `${res.diffFalsePositives} of ${codeTotal}`;
    const naiveCodeFp = isEdited
      ? 'Not scored on edited text'
      : `${preset.preservedDiffSubstrings.filter((s) => !res.naiveOutput.includes(s)).length} of ${codeTotal}`;
    const fullCodeFp = isEdited
      ? 'Not scored on edited text'
      : `${preset.preservedDiffSubstrings.filter((s) => !res.singlePassOutput.includes(s)).length} of ${codeTotal}`;

    summaryBody.innerHTML = `
      <tr>
        <td>Regex on each chunk</td>
        <td class="${res.naiveLeakCount > 0 ? 'leak-num' : ''}">${res.naiveLeakCount} of ${totalTargets}</td>
        <td>${naiveCodeFp}</td>
        <td>${res.naiveFirstEmitChar.toLocaleString()} characters</td>
      </tr>
      <tr>
        <td>${escapeHtml(holdbackTitle)}</td>
        <td class="${res.guardedLeakCount > 0 ? 'leak-num' : ''}">${res.guardedLeakCount} of ${totalTargets}</td>
        <td>${codeColText}</td>
        <td>${res.guardedFirstEmitChar.toLocaleString()} characters</td>
      </tr>
      <tr>
        <td>Wait for the full reply</td>
        <td class="${res.singlePassLeakCount > 0 ? 'leak-num' : ''}">${res.singlePassLeakCount} of ${totalTargets}</td>
        <td>${fullCodeFp}</td>
        <td>${sampleText.length.toLocaleString()} characters</td>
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
    cutResult.textContent = `${check.passed} of ${check.total} random splits matched a single pass (${check.elapsedMs} ms).`;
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
      const msg = `Policy error (showing last valid policy): ${parsed.error}`;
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

  const mobileMq = window.matchMedia('(max-width: 960px)');
  mobileMq.addEventListener('change', () => {
    if (activeScenario === 'diff' && sampleText === preset.sampleInput) {
      window.requestAnimationFrame(scrollDiffToEnd);
    }
  });

  renderDiff();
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
        <td>${escapeHtml(c.id)}</td>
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

function initExamples() {
  const listEl = document.getElementById('example-list');
  const panelEl = document.getElementById('example-panel');
  const fileEl = document.getElementById('example-file');
  const depsEl = document.getElementById('example-deps');
  const codeEl = document.getElementById('example-code');
  const noteEl = document.getElementById('example-note');
  const copyBtn = document.getElementById('copy-example-btn');
  if (!listEl || !fileEl || !codeEl) return;

  const LEGACY_STACK_MAP = {
    openai: 'openai-sdk',
    anthropic: 'anthropic-sdk',
    vercel: 'vercel-ai',
    'vercel-ai': 'vercel-ai',
    langgraph: 'memory-stores',
    mastra: 'memory-stores',
    mem0: 'memory-stores',
    elizaos: 'memory-stores',
    mcp: 'mcp-server',
    gmi: 'agentos-gmi',
    'agentos-gmi': 'agentos-gmi',
  };

  let activeId = EXAMPLES[0].id;
  const rawHash = window.location.hash.replace(/^#/, '');
  const hashParams = new URLSearchParams(rawHash);
  const exParam = hashParams.get('example');
  const stackParam = hashParams.get('stack');
  if (exParam && EXAMPLES.some((e) => e.id === exParam)) {
    activeId = exParam;
  } else if (stackParam && LEGACY_STACK_MAP[stackParam]) {
    activeId = LEGACY_STACK_MAP[stackParam];
  }

  const render = (focusActive = false) => {
    const active = EXAMPLES.find((e) => e.id === activeId) || EXAMPLES[0];
    listEl.innerHTML = EXAMPLES.map((ex) => {
      const sel = ex.id === active.id;
      return `
      <button type="button" id="example-tab-${ex.id}" class="example-item" role="tab" data-ex="${ex.id}" aria-selected="${sel}" aria-controls="example-panel" tabindex="${sel ? '0' : '-1'}">
        <span class="example-item-title">${escapeHtml(ex.title)}</span>
        <span class="example-item-sub">${escapeHtml(ex.sub)}</span>
      </button>
    `;
    }).join('');

    if (panelEl) {
      panelEl.setAttribute('aria-labelledby', `example-tab-${active.id}`);
    }

    const items = Array.from(listEl.querySelectorAll('.example-item'));
    items.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.ex;
        history.replaceState(null, '', `#example=${activeId}`);
        render(false);
      });
      btn.addEventListener('keydown', (ev) => {
        let nextIdx = -1;
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
        else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
        else if (ev.key === 'Home') nextIdx = 0;
        else if (ev.key === 'End') nextIdx = items.length - 1;
        if (nextIdx !== -1) {
          ev.preventDefault();
          activeId = EXAMPLES[nextIdx].id;
          history.replaceState(null, '', `#example=${activeId}`);
          render(true);
        }
      });
    });

    if (focusActive) {
      const targetBtn = document.getElementById(`example-tab-${active.id}`);
      if (targetBtn) targetBtn.focus();
    }

    fileEl.textContent = active.file;
    depsEl.textContent = active.deps;
    codeEl.textContent = active.code;
    noteEl.textContent = active.note;
  };

  copyBtn.addEventListener('click', async () => {
    const active = EXAMPLES.find((e) => e.id === activeId) || EXAMPLES[0];
    try {
      await navigator.clipboard.writeText(active.code);
      copyBtn.textContent = 'Copied';
      window.setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
    } catch {
      copyBtn.textContent = 'Copy failed';
      window.setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2200);
    }
  });

  render(false);
}

initTheme();
initNavCarousel();
initHeroCopy();
initLiveTool();
initCategories();
initImplementations();
initExamples();
