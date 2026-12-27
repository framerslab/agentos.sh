'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  parseInteractiveHashParam,
  replaceInteractiveHashParam,
} from '@/lib/blog-visual-data/helpers';
import { trackGuardsEvent } from '@/lib/guards/analytics';

export type GuardsExampleId =
  | 'claude-hook'
  | 'python-presidio'
  | 'go-http-proxy'
  | 'agentos-stream'
  | 'vercel-ai'
  | 'mcp-server'
  | 'memory-stores'
  | 'openai-sdk'
  | 'anthropic-sdk'
  | 'agentos-memory'
  | 'agentos-gmi';

interface WorkedExample {
  id: GuardsExampleId;
  title: string;
  subtitle: string;
  filename: string;
  dependsOn: string;
  code: string;
  note: string;
}

const WORKED_EXAMPLES: readonly WorkedExample[] = [
  {
    id: 'claude-hook',
    title: 'Stop a coding agent reading .env',
    subtitle: 'Claude Code PreToolUse file-tool hook',
    filename: '.claude/hooks/guards-deny-paths.mjs',
    dependsOn: 'Depends on: Claude Code, Node 18+ (zero external packages)',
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
    subtitle: 'FastAPI, PyYAML, and Microsoft Presidio',
    filename: 'guards_middleware.py',
    dependsOn: 'Depends on: fastapi, pydantic, pyyaml, presidio-analyzer, presidio-anonymizer',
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
    subtitle: 'Go net/http middleware and yaml.v3',
    filename: 'guards_proxy.go',
    dependsOn: 'Depends on: Go 1.22+, gopkg.in/yaml.v3',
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
    subtitle: 'TypeScript reference (@framers/agentos)',
    filename: 'stream-guard.ts',
    dependsOn: 'Depends on: @framers/agentos (Node, Edge, or browser; load GUARDS.md text in caller)',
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
    note: 'Holds back 256 characters so credentials split across arbitrary chunk boundaries redact identically to a full-text pass, while leaving commit hashes and UUIDs untouched.',
  },
  {
    id: 'vercel-ai',
    title: 'Pipe Edge streams through TransformStream',
    subtitle: 'Next.js Route Handler and Vercel AI SDK',
    filename: 'route.ts',
    dependsOn: 'Depends on: ai, @framers/agentos',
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
    note: 'Standard Web TransformStream backpressure for Next.js Route Handlers and Edge workers.',
  },
  {
    id: 'mcp-server',
    title: 'Gate an MCP tool server',
    subtitle: 'Model Context Protocol SDK and session vault',
    filename: 'mcp-boundary.ts',
    dependsOn: 'Depends on: @modelcontextprotocol/sdk, @framers/agentos',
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
    note: 'Enforces deny_paths globs, restricts PII vault restoration to allowlisted tool argument keys, and escapes forged handles in tool output.',
  },
  {
    id: 'memory-stores',
    title: 'Verify claims before saving to Mem0 or LangGraph',
    subtitle: 'Mem0, Mastra, LangGraph, or ElizaOS write check',
    filename: 'mem0-write-gate.ts',
    dependsOn: 'Depends on: mem0ai (or @mastra/memory, @langchain/langgraph, @elizaos/core), @framers/agentos',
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
    note: 'Drops in ahead of Mem0 add(), Mastra readOnly saves, LangGraph store nodes, or ElizaOS room memory writes.',
  },
  {
    id: 'openai-sdk',
    title: 'Wrap OpenAI chat completion streams',
    subtitle: 'OpenAI Node SDK',
    filename: 'openai-stream.ts',
    dependsOn: 'Depends on: openai, @framers/agentos',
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
    note: 'Wraps OpenAI chat completion streams locally without migrating your agent loop.',
  },
  {
    id: 'anthropic-sdk',
    title: 'Wrap Anthropic message streams',
    subtitle: 'Anthropic TypeScript SDK',
    filename: 'anthropic-stream.ts',
    dependsOn: 'Depends on: @anthropic-ai/sdk, @framers/agentos',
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
    note: 'Applies local prompt scrubbing and bounded-lookahead streaming to Claude responses.',
  },
  {
    id: 'agentos-memory',
    title: 'Check a disputed claim against saved notes',
    subtitle: 'Standalone TypeScript memory write check',
    filename: 'memory-write-gate.ts',
    dependsOn: 'Depends on: @framers/agentos',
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
    note: 'Scrubs secrets locally before any model call, verifies disputed claims against retrieved notes, and keeps unverified overrides out of memory.',
  },
  {
    id: 'agentos-gmi',
    title: 'All five boundaries in one stateful agent',
    subtitle: 'AgentOS gmi() reference runtime',
    filename: 'agentos-gmi-guards.ts',
    dependsOn: 'Depends on: @framers/agentos',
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
    note: 'Cognitive-memory gmi() sessions attach false-premise checking by default and accept createPiiGuard().asGuardrailService() for input and output scrubbing.',
  },
];

export interface GuardsStackTabsLabels {
  tablistAriaLabel: string;
  copySnippet: string;
  copied: string;
  copyFailed: string;
}

export interface GuardsStackTabsProps {
  labels: GuardsStackTabsLabels;
}

const LEGACY_STACK_TO_EXAMPLE: Readonly<Record<string, GuardsExampleId>> = {
  openai: 'openai-sdk',
  anthropic: 'anthropic-sdk',
  vercel: 'vercel-ai',
  langgraph: 'memory-stores',
  mastra: 'memory-stores',
  mem0: 'memory-stores',
  elizaos: 'memory-stores',
  mcp: 'mcp-server',
  gmi: 'agentos-gmi',
};

export function GuardsStackTabs({ labels }: GuardsStackTabsProps) {
  const [selectedId, setSelectedId] = useState<GuardsExampleId>('claude-hook');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const raw = parseInteractiveHashParam(window.location.hash, 'example');
    if (raw && WORKED_EXAMPLES.some((e) => e.id === raw)) {
      setSelectedId(raw as GuardsExampleId);
      return;
    }
    const legacy = parseInteractiveHashParam(window.location.hash, 'stack');
    if (legacy && legacy in LEGACY_STACK_TO_EXAMPLE) {
      setSelectedId(LEGACY_STACK_TO_EXAMPLE[legacy]!);
    }
  }, []);

  const active = WORKED_EXAMPLES.find((e) => e.id === selectedId) ?? WORKED_EXAMPLES[0]!;

  const selectExample = useCallback((id: GuardsExampleId, focusTab = false) => {
    setSelectedId(id);
    setCopied(false);
    setCopyError(false);
    replaceInteractiveHashParam('example', id);
    trackGuardsEvent('guards_stack_tab_selected', { stack: id });
    if (focusTab) {
      tabRefs.current[id]?.focus();
    }
  }, []);

  const handleTabKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
      let nextIdx = -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        nextIdx = (idx + 1) % WORKED_EXAMPLES.length;
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        nextIdx = (idx - 1 + WORKED_EXAMPLES.length) % WORKED_EXAMPLES.length;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = WORKED_EXAMPLES.length - 1;
      }
      if (nextIdx !== -1) {
        e.preventDefault();
        selectExample(WORKED_EXAMPLES[nextIdx]!.id, true);
      }
    },
    [selectExample],
  );

  const handleCopy = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      setCopyError(true);
      window.setTimeout(() => setCopyError(false), 2400);
      return;
    }
    navigator.clipboard
      .writeText(active.code)
      .then(() => {
        setCopyError(false);
        setCopied(true);
        trackGuardsEvent('guards_snippet_copied', { stack: active.id });
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        setCopied(false);
        setCopyError(true);
        window.setTimeout(() => setCopyError(false), 2400);
      });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start">
      <div
        role="tablist"
        aria-orientation="vertical"
        aria-label={labels.tablistAriaLabel}
        className="flex flex-col border-t border-[var(--color-border-primary)]"
      >
        {WORKED_EXAMPLES.map((ex, idx) => {
          const selected = ex.id === active.id;
          return (
            <button
              key={ex.id}
              ref={(el) => {
                tabRefs.current[ex.id] = el;
              }}
              id={`guards-example-tab-${ex.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="guards-example-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => selectExample(ex.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`min-h-[48px] border-b border-[var(--color-border-primary)] border-l-[3px] px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-text-primary)] ${
                selected
                  ? 'border-l-[var(--color-text-primary)] bg-[var(--color-background-secondary)] text-[var(--color-text-primary)]'
                  : 'border-l-transparent bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-background-secondary)]/60 hover:text-[var(--color-text-primary)]'
              }`}
            >
              <span className="block text-[16px] font-semibold leading-snug">{ex.title}</span>
              <span className="mt-0.5 block text-[15px] text-[var(--color-text-secondary)]">
                {ex.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id="guards-example-panel"
        role="tabpanel"
        aria-labelledby={`guards-example-tab-${active.id}`}
        className="min-w-0 overflow-hidden rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-primary)] px-4 py-3">
          <div className="min-w-0">
            <div className="truncate font-mono text-[15px] font-semibold text-[var(--color-text-primary)]">
              {active.filename}
            </div>
            <div className="mt-0.5 text-[15px] text-[var(--color-text-secondary)]">
              {active.dependsOn}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[4px] border border-[#5B7396] dark:border-[#6F86B5] bg-transparent px-4 py-2 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-background-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
          >
            {copied ? labels.copied : labels.copySnippet}
          </button>
        </div>

        {copyError ? (
          <p role="status" aria-live="polite" className="m-0 border-b border-[var(--color-border-primary)] px-4 py-2 text-[15px] text-[#990033] dark:text-[#FF9DB1]">
            {labels.copyFailed}
          </p>
        ) : null}

        <div
          tabIndex={0}
          role="region"
          aria-label={`${active.title} code`}
          className="overflow-x-auto p-4 sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-text-primary)]"
        >
          <pre className="m-0 font-mono text-[15px] leading-[1.62] whitespace-pre text-[var(--color-text-primary)]">
            <code>{active.code}</code>
          </pre>
        </div>

        <p className="m-0 border-t border-[var(--color-border-primary)] px-4 py-3 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          {active.note}
        </p>
      </div>
    </div>
  );
}
