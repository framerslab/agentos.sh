import {
  TIER0_CATEGORIES,
  buildDemoPresets,
  parseEditableGuardsPolicy,
  runAgentosGuardStream,
  runRandomCutEquivalence,
} from './tier0-engine.js?v=20261230h';
import {
  EARLY_AGENTS_MD_DIFF,
  EARLY_AGENTS_MD_SAMPLE,
  generateClaudeSettingsJson,
  generateKimiConfigToml,
  generateWrappedMcpJson,
} from './guards-compiler.js?v=20261230h';
import {
  initStaticCodeHighlighting,
  renderHighlightedPre,
} from './syntax-highlight.js?v=20261230h';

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
    return `${u.origin}${u.pathname}`;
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
        r: null,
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
      p.textContent = 'Browser privacy signal detected (Global Privacy Control or Do Not Track): Cookieless visit counts are disabled automatically.';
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

const KIMI_HOOKS_SAMPLE = generateKimiConfigToml();
const MCP_WRAPPED_SAMPLE = generateWrappedMcpJson();

const HERO_TEMPLATES = {
  'coding-agent': {
    guards: `---
guards_spec: "1.0"
mode: enforce
preset: coding-agent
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
  deny_paths:
    - "**/.env"
    - "**/.env.*"
    - "**/*.pem"
    - "**/*.key"
    - "**/*id_rsa*"
    - "**/*id_ed25519*"
    - "**/.npmrc"
premise_guard:
  enabled: true
  cue_gate: true
  min_confidence: 0.7
  revisions: allow
  fail_open: true
---

# Guardrails for this repository

Host code and coding-agent hooks enforce the YAML header.
Never print a value from a file matched by \`deny_paths\`.`,
    byog: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": []
}`,
  },
  'fintech-pci': {
    guards: `---
guards_spec: "1.0"
mode: enforce
preset: custom
boundaries:
  input: redact
  tool_call: block
  tool_output: redact
  stream_output: redact
  memory_write: verify_and_redact
pii_redaction:
  presets: [secrets, financial, pii]
  code_diff_immunity: true
  holdback_chars: 256
  vault_enabled: false
  deny_paths:
    - "**/.env"
    - "**/.env.*"
    - "**/*.pem"
    - "**/*.key"
    - "**/*id_rsa*"
    - "**/*.p12"
    - "**/*.jks"
premise_guard:
  enabled: true
  cue_gate: true
  min_confidence: 0.65
  revisions: deny
  fail_open: false
---

# Guardrails for payment and ledger services

Card numbers, IBANs, ABA routing details, passwords, and signing keys redact one-way.`,
    byog: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": [
    {
      "id": "LEDGER_LIVE_TOKEN",
      "kind": "prefix",
      "prefix": "ldg_live_",
      "body_charset": "base62",
      "min_len": 24,
      "max_len": 64,
      "is_secret": true,
      "must_match": ["ldg_live_9a8B7c6D5e4F3g2H1j0K9m8N"],
      "must_not_match": ["ldg_test_1234"]
    }
  ]
}`,
  },
  'healthcare-clinical': {
    guards: `---
guards_spec: "1.0"
mode: enforce
preset: clinical-building-block
boundaries:
  input: redact
  tool_call: block
  tool_output: redact
  stream_output: redact
  memory_write: verify_and_redact
pii_redaction:
  presets: [secrets, clinical, pii, financial]
  code_diff_immunity: true
  holdback_chars: 256
  vault_enabled: false
  deny_paths:
    - "**/.env"
    - "**/.env.*"
    - "**/*.pem"
    - "**/*.key"
    - "**/*id_rsa*"
    - "**/*.sql"
    - "**/*.hl7"
    - "**/*fhir*.json"
premise_guard:
  enabled: true
  cue_gate: true
  min_confidence: 0.6
  revisions: deny
  fail_open: false
---

# Guardrails for clinical intake and PHI redaction

Built-in detectors scrub MRN, NPI, SSN, DOB, phone, email, and street address.
Attach @framers/agentos-ext-pii-redaction@0.3.4 or local GLiNER / Presidio for free-text notes.`,
    byog: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": [
    {
      "id": "CLINIC_CHART_TOKEN",
      "kind": "prefix",
      "prefix": "CHART-",
      "body_charset": "digits",
      "min_len": 12,
      "max_len": 20,
      "is_secret": false,
      "must_match": ["CHART-2026048192"],
      "must_not_match": ["CHART-12"]
    },
    {
      "id": "LAB_ACCESSION_ID",
      "kind": "prefix",
      "prefix": "ACC-",
      "body_charset": "alnum_dash",
      "min_len": 10,
      "max_len": 24,
      "is_secret": false,
      "must_match": ["ACC-2026-88412"],
      "must_not_match": ["ACC-1"]
    }
  ]
}`,
  },
  'support-vault': {
    guards: `---
guards_spec: "1.0"
mode: enforce
preset: support-vault
boundaries:
  input: redact
  tool_call: block_secrets
  tool_output: redact
  stream_output: redact
  memory_write: verify_and_redact
pii_redaction:
  presets: [secrets, pii, financial, clinical]
  style: indexed-placeholder
  code_diff_immunity: true
  holdback_chars: 256
  vault_enabled: true
  vault_allow_tools:
    billing.lookupCustomer: [email]
    crm.findTicket: [email, phone]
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

# Guardrails for customer support assistant

Secrets redact one-way; customer handles restore only for allowlisted CRM tools.`,
    byog: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": []
}`,
  },
  'byog-custom': {
    guards: `---
guards_spec: "1.0"
mode: enforce
preset: custom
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
  deny_paths:
    - "**/.env"
    - "**/.env.*"
    - "**/*.pem"
    - "**/*.key"
    - "**/*id_rsa*"
    - "**/internal-tokens.json"
  denylist:
    - "acme_pat_"
    - "INTERNAL-CONFIDENTIAL"
premise_guard:
  enabled: true
  cue_gate: true
  min_confidence: 0.7
  revisions: allow
  fail_open: true
---

# Bring your own guardrails (BYOG)

Linear-time custom token rules live in \`.guards/custom-detectors.json\`.
Programmatic classifiers attach in host code via \`createGuardPipeline({ customDetectors, customGuards })\`.`,
    byog: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": [
    {
      "id": "ACME_LIVE_KEY",
      "kind": "prefix",
      "prefix": "acme_live_",
      "body_charset": "base62",
      "min_len": 22,
      "max_len": 64,
      "is_secret": true,
      "must_match": ["acme_live_8f9a0b1c2d3e4f5g6h7j8k"],
      "must_not_match": ["acme_live_123"]
    }
  ]
}`,
  },
  'air-gapped': {
    guards: `---
guards_spec: "1.0"
mode: enforce
preset: custom
allow_subdir_relax: false
boundaries:
  input: redact
  tool_call: block
  tool_output: redact
  stream_output: redact
  memory_write: block
pii_redaction:
  presets: [secrets, pii, financial, clinical]
  code_diff_immunity: true
  holdback_chars: 256
  vault_enabled: false
  deny_paths:
    - "**/.env"
    - "**/.env.*"
    - "**/*.pem"
    - "**/*.key"
    - "**/*id_rsa*"
    - "**/*id_ed25519*"
    - "**/*.tfvars"
    - "**/*.tfstate*"
    - "**/kubeconfig*"
premise_guard:
  enabled: true
  cue_gate: false
  min_confidence: 0.6
  revisions: deny
  fail_open: false
---

# Air-gapped VPC and offline runtime policy

Verify offline with \`guards-md check . --json\` and \`guards-md catalog --catalog ./internal/catalog.json\`.`,
    byog: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": []
}`,
  },
};

const STACK_EXAMPLES = [
  {
    id: 'openai-sdk',
    label: 'OpenAI SDK',
    lang: 'ts',
    file: 'openai-guarded-loop.ts',
    deps: 'Requires openai, guards-sdk@1.3.2',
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
    note: 'Wraps OpenAI streaming deltas with a 256-character buffer so split keys and passwords redact before leaving the server.',
  },
  {
    id: 'phi-clinical-redactor',
    label: 'Healthcare / PHI Plugin',
    lang: 'ts',
    file: 'clinical-phi-pipeline.ts',
    deps: 'Requires guards-sdk@1.3.2, @framers/agentos-ext-pii-redaction@0.3.4 (Apache-2.0)',
    code: `import { readFileSync } from 'node:fs';
import { createGuardPipeline, parseGuardsPolicy } from 'guards-sdk';
import { redactPii } from '@framers/agentos-ext-pii-redaction';

export const clinicalGuards = createGuardPipeline({
  policy: parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8')),
  customDetectors: JSON.parse(readFileSync('./.guards/custom-detectors.json', 'utf8')),
  customGuards: [
    {
      id: 'clinical_note_header_gate',
      boundaries: ['input', 'tool_output', 'memory_write'],
      failClosed: true,
      check: ({ text }) =>
        /\\bUNREDACTED_PHI_HEADER\\b/.test(text)
          ? { decision: 'block', reasonCode: 'CLINICAL_RAW_HEADER_BLOCKED', categories: ['PHI_NER'] }
          : { decision: 'allow' },
    },
  ],
});

export async function sanitizeClinicalTurn(rawInput: string) {
  const nerResult = await redactPii(rawInput, {
    categories: ['person', 'medical-condition', 'facility', 'date', 'mrn', 'ssn'],
  });
  const scrubbedText = typeof nerResult === 'string' ? nerResult : nerResult.redactedText;
  return clinicalGuards.guardInput(scrubbedText);
}`,
    note: 'Pairs built-in MRN, NPI, SSN, and DOB detectors + BYOG chart/accession rules with the optional 4-tier AgentOS PII/PHI NER redactor plugin.',
  },
  {
    id: 'byog-mcp-remote',
    label: 'BYOG & mcp.guards.md',
    lang: 'jsonc',
    file: '.mcp.json + .guards/custom-detectors.json',
    deps: 'Stateless remote MCP or local npx mcp-guards@1.3.2 --server',
    code: `// 1. Connect any MCP-capable coding agent to https://mcp.guards.md/mcp
{
  "mcpServers": {
    "guards": {
      "type": "http",
      "url": "https://mcp.guards.md/mcp"
    }
  }
}

// 2. Or compile a policy offline from the CLI and validate BYOG custom-detectors.json
// $ npx guards-md@1.3.2 compile "FastAPI clinical triage service with Postgres and custom clinic_live_ tokens" --out GUARDS.md --write-custom-detectors
// $ npx guards-md@1.3.2 check . --json`,
    note: 'Connects coding agents to stateless remote or local MCP policy tools and verifies repo-local BYOG custom detectors.',
  },
  {
    id: 'anthropic-sdk',
    label: 'Anthropic SDK',
    lang: 'ts',
    file: 'anthropic-guarded-stream.ts',
    deps: 'Requires @anthropic-ai/sdk, guards-sdk@1.3.2',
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
    note: 'Checks inbound user text and streamed reply chunks around Anthropic streams without changing orchestration code.',
  },
  {
    id: 'vercel-ai',
    label: 'Vercel AI SDK',
    lang: 'ts',
    file: 'app/api/chat/route.ts',
    deps: 'Requires ai@^5.0.0, @ai-sdk/openai@^2.0.0, guards-sdk@1.3.2',
    code: `import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { convertToModelMessages, streamText, type UIMessage } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { createGuardedFetch, parseGuardsPolicy } from 'guards-sdk';

const policy = parseGuardsPolicy(
  readFileSync(join(process.cwd(), 'GUARDS.md'), 'utf8'),
);
const openai = createOpenAI({
  fetch: createGuardedFetch({ policy }),
});

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  const result = streamText({
    model: openai('gpt-4.1-mini'),
    messages: convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}`,
    note: 'Scrubs outbound prompts and split streamed reply chunks inside createGuardedFetch for Next.js App Router useChat() streams.',
  },
  {
    id: 'python-stdlib',
    label: 'Python 3.9+ (stdlib)',
    lang: 'python',
    file: 'fastapi_guards.py',
    deps: 'Requires fastapi, guards-md==1.3.2 (0 pip dependencies in guards_md)',
    code: `from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from guards_md import (
    guard_stream,
    match_deny_path,
    parse_guards_policy,
    redact_one_pass,
)

policy = parse_guards_policy(Path("GUARDS.md").read_text(encoding="utf-8"))
app = FastAPI()

def check_file_tool(path: str) -> None:
    if match_deny_path(path, policy["piiRedaction"]["denyPaths"]):
        raise HTTPException(status_code=403, detail=f"Blocked by deny_paths: {path}")

@app.post("/stream")
async def stream_chat(prompt: str):
    clean_prompt = redact_one_pass(prompt, policy=policy)
    if (
        policy["mode"] == "enforce"
        and policy["boundaries"]["input"] == "block"
        and clean_prompt != prompt
    ):
        raise HTTPException(status_code=422, detail="Blocked by GUARDS.md boundaries.input")
    token_iter = run_llm_stream(clean_prompt)
    return StreamingResponse(
        guard_stream(token_iter, policy=policy),
        media_type="text/plain; charset=utf-8",
    )`,
    note: 'Bootstrap with uvx guards-md init and run streaming redaction via guard_stream with zero third-party Python dependencies.',
  },
  {
    id: 'go-module',
    label: 'Go 1.22+ (guards.md)',
    lang: 'go',
    file: 'guards_stream.go',
    deps: 'go get guards.md@v1.3.2 (0 external dependencies; linear-time RE2)',
    code: `package main

import (
	"io"
	"net/http"
	"os"

	"guards.md"
)

func StreamGuardedHandler(policyPath string, upstream func(prompt string) io.Reader) (http.Handler, error) {
	raw, err := os.ReadFile(policyPath)
	if err != nil {
		return nil, err
	}
	policy, err := guards.ParsePolicy(string(raw))
	if err != nil {
		return nil, err
	}
	opts := guards.StreamOptionsFromPolicy(policy)

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if guards.MatchDenyPath(r.URL.Query().Get("file"), policy.PIIRedaction.DenyPaths) {
			http.Error(w, "Blocked by GUARDS.md deny_paths", http.StatusForbidden)
			return
		}
		prompt, _ := io.ReadAll(io.LimitReader(r.Body, 1<<20))
		cleanPrompt := guards.RedactWithOptions(string(prompt), opts)
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "no-cache")

		reader := guards.NewReader(upstream(cleanPrompt), opts)
		buf := make([]byte, 256)
		for {
			n, readErr := reader.Read(buf)
			if n > 0 {
				if _, writeErr := w.Write(buf[:n]); writeErr != nil {
					return
				}
				if f, ok := w.(http.Flusher); ok {
					f.Flush()
				}
			}
			if readErr != nil {
				return
			}
		}
	}), nil
}`,
    note: 'Bootstrap with go run guards.md/cmd/guards-md@latest init and flush 256-byte guarded chunks immediately through http.Flusher.',
  },
  {
    id: 'rust-crate',
    label: 'Rust 1.74+ (guards)',
    lang: 'rust',
    file: 'src/main.rs',
    deps: 'guards 1.3.2 (regex-lite only, 0 transitive runtime deps, MSRV 1.74)',
    code: `use std::fs;
use guards::{match_deny_path, parse_policy, redact_with_policy, StreamRedactor};

pub fn stream_guarded_chunks<'a>(
    policy_path: &str,
    requested_path: &str,
    user_prompt: &str,
    chunks: impl IntoIterator<Item = &'a str>,
) -> Result<Vec<String>, Box<dyn std::error::Error>> {
    let policy = parse_policy(&fs::read_to_string(policy_path)?)?;
    if match_deny_path(requested_path, &policy.pii_redaction.deny_paths) {
        return Err("Blocked by GUARDS.md deny_paths".into());
    }

    let _clean_prompt = redact_with_policy(user_prompt, &policy);
    let mut redactor = StreamRedactor::from_policy(&policy);
    let mut out = Vec::new();
    for chunk in chunks {
        let safe = redactor.push(chunk);
        if !safe.is_empty() {
            out.push(safe);
        }
    }
    let tail = redactor.flush();
    if !tail.is_empty() {
        out.push(tail);
    }
    Ok(out)
}`,
    note: 'Runs all 36 detectors (including PASSWORD) on Rust regex-lite with Unicode scalar streaming windows.',
  },
  {
    id: 'jvm-jar',
    label: 'Java 17 / Scala / Kotlin',
    lang: 'java',
    file: 'GuardedStream.java',
    deps: 'guards-md-1.3.2.jar from the GitHub release (java.base only, 0 runtime dependencies)',
    code: `import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import md.guards.Guards;
import md.guards.GuardsPolicy;
import md.guards.StreamRedactor;

// With guards-md-1.3.2.jar from the release in libs/ (not on Maven Central yet):
// Gradle Kotlin DSL: implementation(files("libs/guards-md-1.3.2.jar"))
// sbt (Scala 2.13 / 3): Compile / unmanagedJars += file("libs/guards-md-1.3.2.jar")
public final class GuardedStream {
  private final GuardsPolicy policy;

  public GuardedStream(Path guardsMdPath) throws Exception {
    this.policy = Guards.parsePolicy(guardsMdPath);
  }

  public List<String> guardReply(String targetFile, Iterable<String> tokenStream) {
    if (Guards.matchDenyPath(targetFile, policy.piiRedaction().denyPaths())) {
      throw new SecurityException("Blocked by GUARDS.md deny_paths: " + targetFile);
    }
    StreamRedactor redactor = StreamRedactor.fromPolicy(policy);
    List<String> out = new ArrayList<>();
    for (String chunk : tokenStream) {
      String safe = redactor.push(chunk);
      if (!safe.isEmpty()) out.add(safe);
    }
    String tail = redactor.flush();
    if (!tail.isEmpty()) out.add(tail);
    return out;
  }
}`,
    note: 'Single zero-dependency Java 17 JAR usable directly from Java, Scala 2.13/3, and Kotlin with Flow.Processor streaming.',
  },
  {
    id: 'dotnet-csharp',
    label: 'C# / .NET 8 (Guards.Md)',
    lang: 'csharp',
    file: 'GuardedStream.cs',
    deps: 'dotnet add package Guards.Md --version 1.3.2 (0 dependencies; RegexOptions.NonBacktracking)',
    code: `using System;
using System.Collections.Generic;
using System.IO;
using Guards.Md;

public static class GuardedEndpoint
{
    private static readonly GuardsPolicy Policy =
        GuardsEngine.ParsePolicy(File.ReadAllText("GUARDS.md"));

    public static IAsyncEnumerable<string> StreamReplyAsync(
        string targetFile,
        string prompt,
        Func<string, IAsyncEnumerable<string>> GetStreamingChunksAsync)
    {
        if (GuardsEngine.MatchDenyPath(targetFile, Policy.PiiRedaction.DenyPaths))
        {
            throw new UnauthorizedAccessException($"Blocked by GUARDS.md deny_paths: {targetFile}");
        }

        var checkedPrompt = GuardsEngine.RedactOnePass(prompt, Policy);
        return GuardsEngine.GuardStreamAsync(GetStreamingChunksAsync(checkedPrompt), Policy);
    }
}`,
    note: 'Runs all 36 detectors and passes all 46 conformance checks on .NET 8 RegexOptions.NonBacktracking with zero NuGet dependencies.',
  },
  {
    id: 'ruby-gem',
    label: 'Ruby 3.1+ (guards-md)',
    lang: 'ruby',
    file: 'guarded_stream.rb',
    deps: 'gem install guards-md -v 1.3.2 (0 gem dependencies; Ruby 3.1+ stdlib)',
    code: `require "guards_md"

POLICY = GuardsMd.parse_policy(File.read("GUARDS.md"))

def stream_guarded_reply(target_path, prompt)
  if GuardsMd.match_deny_path?(target_path, POLICY["piiRedaction"]["denyPaths"])
    raise ArgumentError, "Blocked by GUARDS.md deny_paths: #{target_path}"
  end

  checked_prompt = GuardsMd.redact_one_pass(prompt, policy: POLICY)
  streamed = +""
  GuardsMd.guard_stream(stream_llm_chunks(checked_prompt), policy: POLICY) { |piece| streamed << piece }
  streamed
end`,
    note: 'Zero-dependency Ruby 3.1+ stdlib gem and CLI (guards-md and guards.md) passing all 46 conformance checks.',
  },
  {
    id: 'coding-hooks',
    label: '21 Coding Agents & Hooks',
    lang: 'sh',
    file: 'shell (no prior install required)',
    deps: 'Open-source on npm: guards-md@1.3.2, create-guards@1.3.2, mcp-guards@1.3.2',
    code: `# 1. Write GUARDS.md and update existing AGENTS.md near the top (no prior install)
npm create guards

# 2. Install hooks and ignore rules for detected coding agents (--all-agents covers 21)
npx guards-md init --hooks

# 3. Filter local MCP tool servers in .mcp.json
npx mcp-guards wrap-config .mcp.json --dry-run

# 4. Verify policy inheritance, BYOG self-tests, and zero hook drift in CI
npx guards-md check . --json && npx guards-md doctor --json`,
    note: 'Installs active pre-tool hooks or permissions across 13 coding tools and ignore/privacy rules across 8 more.',
  },
  {
    id: 'memory-stores',
    label: 'Mem0 / Mastra / AgentOS',
    lang: 'ts',
    file: 'memory-write-gate.ts',
    deps: 'Requires @framers/agentos@0.27.0 (Apache-2.0)',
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
    note: 'Local regex cue_gate checks ordinary turns in <0.1 ms for $0 (224 of 224 ordinary turns bypassed in our 256-turn run), calling createPremiseGuard() only on disputed prior-agreement claims (~$0.0008 per disputed turn on gpt-4o-mini).',
  },
];

const APPROVED_CATALOG = [
  {
    id: 'guards-md-cli',
    name: 'guards-md@1.3.2',
    href: 'https://www.npmjs.com/package/guards-md',
    runtime: 'Node.js >= 18 CLI, hook and ignore-file manager for 21 coding agents and IDEs (13 pre-tool hooks or permission rules and 8 ignore or privacy files), offline prompt compiler, and Web Streams runtime (zero dependencies)',
    downloadUrl: 'https://registry.npmjs.org/guards-md/-/guards-md-1.3.2.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npx guards-md@1.3.2 init --hooks',
  },
  {
    id: 'create-guards-initializer',
    name: 'create-guards@1.3.2',
    href: 'https://www.npmjs.com/package/create-guards',
    runtime: 'Node.js >= 18 repo initializer for npm, pnpm, and bun create (zero dependencies)',
    downloadUrl: 'https://registry.npmjs.org/create-guards/-/create-guards-1.3.2.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npm create guards@1.3.2',
  },
  {
    id: 'guards-core-edge',
    name: 'guards-core@1.3.2',
    href: 'https://www.npmjs.com/package/guards-core',
    runtime: 'Cloudflare Workers, Vercel Edge, Deno, Bun, Browser, and Node.js >= 18 (zero node:* imports)',
    downloadUrl: 'https://registry.npmjs.org/guards-core/-/guards-core-1.3.2.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npm install --save-exact --ignore-scripts guards-core@1.3.2',
  },
  {
    id: 'guards-sdk-pipeline',
    name: 'guards-sdk@1.3.2',
    href: 'https://www.npmjs.com/package/guards-sdk',
    runtime: 'Edge, Browser, and Node.js >= 18 five-boundary pipeline, BYOG customGuards, and streaming fetch wrapper',
    downloadUrl: 'https://registry.npmjs.org/guards-sdk/-/guards-sdk-1.3.2.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npm install --save-exact --ignore-scripts guards-sdk@1.3.2',
  },
  {
    id: 'mcp-guards-proxy',
    name: 'mcp-guards@1.3.2',
    href: 'https://www.npmjs.com/package/mcp-guards',
    runtime: 'Node.js >= 18 local MCP tool filter and 5-tool policy MCP server (zero dependencies)',
    downloadUrl: 'https://registry.npmjs.org/mcp-guards/-/mcp-guards-1.3.2.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'npm install --save-exact --ignore-scripts mcp-guards@1.3.2',
  },
  {
    id: 'guards-md-python',
    name: 'guards-md==1.3.2 (PyPI)',
    href: 'https://pypi.org/project/guards-md/',
    runtime: 'Python >= 3.9 standard-library CLI and streaming generator runtime (zero pip dependencies)',
    downloadUrl: 'https://files.pythonhosted.org/packages/source/g/guards-md/guards_md-1.3.2.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/framerslab/guards.md/tree/master/packages/guards-md-py',
    install: 'pip install guards-md==1.3.2',
  },
  {
    id: 'guards-md-go',
    name: 'guards.md@v1.3.2 (Go)',
    href: 'https://pkg.go.dev/guards.md@v1.3.2',
    runtime: 'Go >= 1.22 standard-library root module and CLI (zero external dependencies; linear-time RE2)',
    downloadUrl: 'https://proxy.golang.org/guards.md/@v/v1.3.2.zip',
    downloadLabel: '.zip',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'go run guards.md/cmd/guards-md@latest init',
  },
  {
    id: 'guards-rs-workspace',
    name: 'guards 1.3.2 (Rust)',
    href: 'https://github.com/framerslab/guards.md/tree/master/packages/guards-rs',
    runtime: 'Rust >= 1.74 library (guards), CLI (guards-md), and native local MCP tool filter (mcp-guards; regex-lite only)',
    downloadUrl: 'https://github.com/framerslab/guards.md/archive/refs/tags/v1.3.2.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/framerslab/guards.md/tree/master/packages/guards-rs',
    install: 'cargo add --git https://github.com/framerslab/guards.md --tag v1.3.2 guards',
  },
  {
    id: 'guards-md-jvm',
    name: 'guards-md-1.3.2.jar',
    href: 'https://github.com/framerslab/guards.md/tree/master/packages/guards-md-java',
    runtime: 'Java >= 17, Scala 2.13/3, and Kotlin zero-dependency JAR and Flow.Processor stream runtime',
    downloadUrl: 'https://github.com/framerslab/guards.md/releases/download/v1.3.2/guards-md-1.3.2.jar',
    downloadLabel: '.jar',
    repoUrl: 'https://github.com/framerslab/guards.md/tree/master/packages/guards-md-java',
    install: 'curl -LO https://github.com/framerslab/guards.md/releases/download/v1.3.2/guards-md-1.3.2.jar',
  },
  {
    id: 'guards-github-action',
    name: 'framerslab/guards.md@v1.3.2',
    href: 'https://github.com/framerslab/guards.md/releases/tag/v1.3.2',
    runtime: 'GitHub Actions CI composite check for root, nested, and BYOG GUARDS.md files',
    downloadUrl: 'https://github.com/framerslab/guards.md/archive/refs/tags/v1.3.2.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/framerslab/guards.md',
    install: 'uses: framerslab/guards.md@v1.3.2',
  },
  {
    id: 'agentos-safety-guardrails',
    name: '@framers/agentos@0.27.0',
    href: 'https://www.npmjs.com/package/@framers/agentos',
    runtime: 'Node.js >= 18 optional AgentOS runtime: when a user misstates an earlier chat agreement, createPremiseGuard() checks chat history before saving memory (/safety/guardrails)',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos/-/agentos-0.27.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos@0.27.0',
  },
  {
    id: 'agentos-ext-pii-redaction',
    name: '@framers/agentos-ext-pii-redaction@0.3.4',
    href: 'https://www.npmjs.com/package/@framers/agentos-ext-pii-redaction',
    runtime: 'Node.js >= 18 optional 4-tier PII and clinical PHI redactor plugin (regex, local NER, entity merger, and session vault)',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos-ext-pii-redaction/-/agentos-ext-pii-redaction-0.3.4.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos-extensions',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos-ext-pii-redaction@0.3.4',
  },
  {
    id: 'agentos-ext-grounding-guard',
    name: '@framers/agentos-ext-grounding-guard@0.12.0',
    href: 'https://www.npmjs.com/package/@framers/agentos-ext-grounding-guard',
    runtime: 'Node.js >= 18 optional NLI factual grounding verification guardrail against retrieved RAG and tool context',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos-ext-grounding-guard/-/agentos-ext-grounding-guard-0.12.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos-extensions',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos-ext-grounding-guard@0.12.0',
  },
  {
    id: 'agentos-ext-citation-check',
    name: '@framers/agentos-ext-citation-check@0.4.0',
    href: 'https://www.npmjs.com/package/@framers/agentos-ext-citation-check',
    runtime: 'Node.js >= 18 optional quoted-claim and primary-source citation verification guardrail',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos-ext-citation-check/-/agentos-ext-citation-check-0.4.0.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos-extensions',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos-ext-citation-check@0.4.0',
  },
  {
    id: 'agentos-ext-code-safety',
    name: '@framers/agentos-ext-code-safety@0.2.3',
    href: 'https://www.npmjs.com/package/@framers/agentos-ext-code-safety',
    runtime: 'Node.js >= 18 optional static-analysis guardrail for dangerous generated code and shell patterns',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos-ext-code-safety/-/agentos-ext-code-safety-0.2.3.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos-extensions',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos-ext-code-safety@0.2.3',
  },
  {
    id: 'agentos-ext-ml-classifiers',
    name: '@framers/agentos-ext-ml-classifiers@0.3.7',
    href: 'https://www.npmjs.com/package/@framers/agentos-ext-ml-classifiers',
    runtime: 'Node.js >= 18 optional local ONNX content classifier guardrail (toxic-bert ONNX plus bounded judge)',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos-ext-ml-classifiers/-/agentos-ext-ml-classifiers-0.3.7.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos-extensions',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos-ext-ml-classifiers@0.3.7',
  },
  {
    id: 'agentos-ext-topicality',
    name: '@framers/agentos-ext-topicality@0.2.5',
    href: 'https://www.npmjs.com/package/@framers/agentos-ext-topicality',
    runtime: 'Node.js >= 18 optional embedding-based topic-scope enforcement guardrail with bounded judge fallback',
    downloadUrl: 'https://registry.npmjs.org/@framers/agentos-ext-topicality/-/agentos-ext-topicality-0.2.5.tgz',
    downloadLabel: '.tgz',
    repoUrl: 'https://github.com/framerslab/agentos-extensions',
    install: 'npm install --save-exact --ignore-scripts @framers/agentos-ext-topicality@0.2.5',
  },
];

const COMPLEMENTARY_TOOLS = [
  {
    id: 'presidio-local-ner',
    name: 'Presidio 2.2.366',
    license: 'MIT',
    href: 'https://github.com/data-privacy-stack/presidio',
    layer: 'Local NLP and named-entity recognition for person names and clinical PHI in free-text prose',
    downloadUrl: 'https://github.com/data-privacy-stack/presidio/archive/refs/tags/2.2.366.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/data-privacy-stack/presidio',
    command: 'pip install presidio-analyzer==2.2.366 presidio-anonymizer==2.2.366',
  },
  {
    id: 'gliner-zero-shot-phi',
    name: 'GLiNER 0.2.31',
    license: 'Apache-2.0',
    href: 'https://github.com/urchade/GLiNER',
    layer: 'Zero-shot local ONNX named-entity recognition for unstructured clinical PHI, diagnoses, patient names, and custom entity labels',
    downloadUrl: 'https://files.pythonhosted.org/packages/df/4b/989ef927f3cab9b1bdcf13b6724fc6513112f577447685bb5c8c94aa0b63/gliner-0.2.31.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/urchade/GLiNER',
    command: 'pip install gliner==0.2.31',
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
    id: 'detect-secrets-baseline',
    name: 'detect-secrets 1.5.0',
    license: 'Apache-2.0',
    href: 'https://github.com/Yelp/detect-secrets',
    layer: 'Baseline-audited repository secret scanning in CI and pre-commit hooks paired with GUARDS.md stream redaction',
    downloadUrl: 'https://files.pythonhosted.org/packages/69/67/382a863fff94eae5a0cf05542179169a1c49a4c8784a9480621e2066ca7d/detect_secrets-1.5.0.tar.gz',
    downloadLabel: '.tar.gz',
    repoUrl: 'https://github.com/Yelp/detect-secrets',
    command: 'pip install detect-secrets==1.5.0 && detect-secrets scan',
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

function renderLineWithRanges(line, ranges) {
  if (!ranges.length) return escapeHtml(line);
  ranges.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  let out = '';
  let cursor = 0;
  for (let i = 0; i < ranges.length; i += 1) {
    const r = ranges[i];
    if (r.start < cursor) continue;
    if (r.start > cursor) out += escapeHtml(line.slice(cursor, r.start));
    out += `<span class="${r.cls}">${escapeHtml(line.slice(r.start, r.end))}</span>`;
    cursor = r.end;
  }
  if (cursor < line.length) out += escapeHtml(line.slice(cursor));
  return out;
}

function renderNaivePlainLine(line, guardedLine, leakedSecrets) {
  const ranges = [];
  const phRe = new RegExp(PLACEHOLDER_RE.source, 'g');
  let pm;
  while ((pm = phRe.exec(line)) !== null) {
    ranges.push({ start: pm.index, end: pm.index + pm[0].length, cls: 'redact-token' });
  }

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
      const idx = line.indexOf(bestSub);
      if (idx !== -1) ranges.push({ start: idx, end: idx + bestSub.length, cls: 'leak-span' });
    }
  }

  const changedVsGuarded = guardedLine !== undefined && line !== guardedLine;
  const prefix = changedVsGuarded ? '- ' : '  ';
  return `<span class="diff-line">${prefix}${renderLineWithRanges(line, ranges)}</span>`;
}

const HERO_NOTE_NPX_HOOKS_HTML = `Installs file and shell hooks for Claude Code, Codex, Kimi Code, Cursor, and detected tools (<code>--all-agents</code> covers 21).`;
const HERO_NOTE_NODE_HTML = `Writes <code>GUARDS.md</code> and links <code>AGENTS.md</code> in place (run <code>npx guards-md init --hooks</code> to wire coding-agent file and shell hooks).`;
const HERO_NOTE_PYTHON_HTML = `Python 3.9+ stdlib CLI and <code>guard_stream</code> generator (zero pip dependencies; <code>guards-md</code> and <code>guards.md</code> both resolve).`;
const HERO_NOTE_GO_HTML = `Go 1.22+ stdlib CLI and linear-time RE2 <code>io.Reader</code> stream middleware (<a href="https://pkg.go.dev/guards.md@v1.3.2" target="_blank" rel="noopener noreferrer">pkg.go.dev/guards.md</a>).`;
const HERO_NOTE_RUST_HTML = `Rust 1.74+ <code>guards</code> crate, <code>guards-md</code> CLI, and native <code>mcp-guards</code> local MCP tool filter (<code>regex-lite</code> only).`;
const HERO_NOTE_JVM_HTML = `Zero-dependency Java 17 JAR (<a href="https://github.com/framerslab/guards.md/releases/download/v1.3.2/guards-md-1.3.2.jar" target="_blank" rel="noopener noreferrer">guards-md-1.3.2.jar</a>) for Java, Scala, and Kotlin.`;
const HERO_NOTE_BREW_HTML = `Static macOS and Linux <code>guards-md</code> + <code>mcp-guards</code> binaries via <code>framerslab/tap</code> with no runtime required.`;
const HERO_NOTE_GEM_HTML = `Zero-dependency Ruby 3.1+ gem and CLI (<code>guards-md</code> and <code>guards.md</code> on RubyGems).`;
const HERO_NOTE_DOTNET_HTML = `Zero-dependency .NET 8 package (<code>Guards.Md</code> and <code>guards-md</code>) built on <code>RegexOptions.NonBacktracking</code>.`;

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
    const cmdText = btn.getAttribute('data-init-cmd') || 'npx guards-md init --hooks';
    renderHighlightedPre(target, cmdText, 'sh');
    const pmKey = btn.getAttribute('data-pm') || 'npx';
    if (noteEl) {
      noteEl.innerHTML =
        pmKey === 'npx' ? HERO_NOTE_NPX_HOOKS_HTML :
        pmKey === 'pip' || pmKey === 'uvx' ? HERO_NOTE_PYTHON_HTML :
        pmKey === 'go' ? HERO_NOTE_GO_HTML :
        pmKey === 'cargo' ? HERO_NOTE_RUST_HTML :
        pmKey === 'jvm' ? HERO_NOTE_JVM_HTML :
        pmKey === 'brew' ? HERO_NOTE_BREW_HTML :
        pmKey === 'gem' ? HERO_NOTE_GEM_HTML :
        pmKey === 'dotnet' ? HERO_NOTE_DOTNET_HTML :
        HERO_NOTE_NODE_HTML;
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
  } else {
    renderHighlightedPre(target, target.textContent || 'npx guards-md init --hooks', 'sh');
  }

  tabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => activate(btn, false, true));
    btn.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End') {
        ev.preventDefault();
        ev.stopPropagation();
        const nextIdx = ev.key === 'Home'
          ? 0
          : ev.key === 'End'
            ? tabs.length - 1
            : (idx + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        activate(tabs[nextIdx], true, true);
      }
    });
  });
}

function initHeroFileAndTemplateTabs() {
  const fileTabs = Array.from(document.querySelectorAll('[data-hero-file]'));
  const tplTabs = Array.from(document.querySelectorAll('[data-hero-tpl]'));
  const pre = document.getElementById('hero-file-code');
  const rawLink = document.getElementById('hero-raw-link');
  const openEditorLink = document.getElementById('hero-open-editor');
  if (!fileTabs.length || !pre) return;

  const updateTplCarousel = initHorizontalCarousel('[data-hero-tpl-carousel]', '[data-hero-tpl-strip]', '[data-hero-tpl-prev]', '[data-hero-tpl-next]');
  const updateFileCarousel = initHorizontalCarousel('[data-hero-file-carousel]', '[data-hero-file-strip]', '[data-hero-file-prev]', '[data-hero-file-next]');

  let activeTplKey = 'coding-agent';
  let activeFileKey = 'guards';

  const renderCode = () => {
    const tpl = HERO_TEMPLATES[activeTplKey] || HERO_TEMPLATES['coding-agent'];
    let sourceText = tpl.guards;
    let lang = 'yaml-md';
    if (activeFileKey === 'hooks') {
      const parsedTpl = parseEditableGuardsPolicy(tpl.guards);
      sourceText = generateClaudeSettingsJson(parsedTpl.ok ? parsedTpl.policy.denyPaths : undefined);
      lang = 'json';
    } else if (activeFileKey === 'kimi') {
      sourceText = KIMI_HOOKS_SAMPLE;
      lang = 'toml';
    } else if (activeFileKey === 'mcp') {
      sourceText = MCP_WRAPPED_SAMPLE;
      lang = 'json';
    } else if (activeFileKey === 'agents') {
      sourceText = EARLY_AGENTS_MD_SAMPLE;
      lang = 'md';
    } else if (activeFileKey === 'diff') {
      sourceText = EARLY_AGENTS_MD_DIFF;
      lang = 'diff';
    } else if (activeFileKey === 'byog') {
      sourceText = tpl.byog;
      lang = 'json';
    }
    renderHighlightedPre(pre, sourceText, lang);
    if (rawLink) {
      rawLink.setAttribute(
        'href',
        activeFileKey === 'hooks' || activeFileKey === 'kimi'
          ? '#hooks'
          : activeFileKey === 'mcp'
            ? '#mcp-firewall'
            : activeFileKey === 'agents' || activeFileKey === 'diff'
              ? '/AGENTS.md'
              : (activeFileKey === 'byog' ? '/schemas/custom-detectors-v1.schema.json' : '/GUARDS.md'),
      );
    }
    if (openEditorLink) {
      openEditorLink.setAttribute('href', `/editor/?template=${encodeURIComponent(activeTplKey)}`);
    }
  };

  renderCode();

  fileTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      activeFileKey = btn.dataset.heroFile || 'guards';
      fileTabs.forEach((b) => {
        const sel = b === btn;
        b.setAttribute('aria-selected', String(sel));
        b.setAttribute('tabindex', sel ? '0' : '-1');
      });
      pre.setAttribute('aria-labelledby', btn.id);
      renderCode();
      if (updateFileCarousel) window.requestAnimationFrame(updateFileCarousel);
    });
    btn.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End') {
        ev.preventDefault();
        ev.stopPropagation();
        const nextIdx = ev.key === 'Home'
          ? 0
          : ev.key === 'End'
            ? fileTabs.length - 1
            : (idx + (ev.key === 'ArrowRight' ? 1 : -1) + fileTabs.length) % fileTabs.length;
        const next = fileTabs[nextIdx];
        next.click();
        next.focus();
        next.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      }
    });
  });

  tplTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      activeTplKey = btn.getAttribute('data-hero-tpl') || 'coding-agent';
      tplTabs.forEach((b) => {
        const sel = b === btn;
        b.setAttribute('aria-selected', String(sel));
        b.setAttribute('tabindex', sel ? '0' : '-1');
      });
      renderCode();
      if (updateTplCarousel) window.requestAnimationFrame(updateTplCarousel);
    });
    btn.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End') {
        ev.preventDefault();
        ev.stopPropagation();
        const nextIdx = ev.key === 'Home'
          ? 0
          : ev.key === 'End'
            ? tplTabs.length - 1
            : (idx + (ev.key === 'ArrowRight' ? 1 : -1) + tplTabs.length) % tplTabs.length;
        const next = tplTabs[nextIdx];
        next.click();
        next.focus();
        next.scrollIntoView({ inline: 'nearest', block: 'nearest' });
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
      denylist: activePolicy.denylist,
      allowlist: activePolicy.allowlist,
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
      .join('\n');
    guardedPre.innerHTML = guardedLines
      .slice(startLine)
      .map((l, idx) => renderGuardedPlainLine(l, naiveLines[startLine + idx]))
      .join('\n');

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

    if (receiptJson) {
      renderHighlightedPre(receiptJson, JSON.stringify(res.auditReceipt, null, 2), 'json');
    }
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
      if (sampleText.length > 16384) {
        cutResult.textContent = 'Sample exceeds 16,384-character browser limit for 200-trial check; trim sample or run guards-md verify-conformance locally.';
        return;
      }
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
        else if (ev.key === 'Home') nextIdx = 0;
        else if (ev.key === 'End') nextIdx = items.length - 1;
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
    renderHighlightedPre(codeEl, active.code, active.lang || 'ts');
    if (summaryEl) summaryEl.textContent = active.note;
    if (updateCarousel) window.requestAnimationFrame(updateCarousel);
  };

  render(false);
}

function initCategories() {
  const host = document.getElementById('category-groups');
  if (!host) return;
  const groups = [
    { key: 'secrets', title: 'Coding-agent, password, and cloud secrets (19)' },
    { key: 'financial', title: 'Financial identifiers (4; checksum or prefix+cue validated)' },
    { key: 'clinical', title: 'Clinical identifiers (2; checksum or cue validated)' },
    { key: 'pii', title: 'Structured PII (11)' },
  ];
  const secretPriority = { PASSWORD: 0, ENV_SECRET_ASSIGNMENT: 1 };

  host.innerHTML = groups.map((g) => {
    const rawItems = TIER0_CATEGORIES.filter((c) => c.group === g.key);
    const items = g.key === 'secrets'
      ? [...rawItems].sort((a, b) => (secretPriority[a.id] ?? 99) - (secretPriority[b.id] ?? 99))
      : rawItems;
    const rows = items.map((c) => `
      <tr id="detector-${escapeHtml(c.id)}">
        <td class="mono-cell">${escapeHtml(c.id)}</td>
        <td>${escapeHtml(c.validation)}</td>
        <td>${c.vaultable ? 'Vault optional' : 'One-way redact'}</td>
      </tr>
    `).join('');
    const piiXref = g.key === 'pii'
      ? '<p class="prose-muted detector-xref"><strong>Looking for <code>PASSWORD</code>?</strong> Password assignments and CLI password flags are enforced under <a href="#detector-PASSWORD"><code>secrets</code></a> -&gt; <code>[PASSWORD_REDACTED]</code> so credentials always redact one-way and never enter the reversible session vault.</p>'
      : '';
    return `
      <h3>${escapeHtml(g.title)}</h3>
      ${piiXref}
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
initStaticCodeHighlighting();
initHeroCmdTabs();
initHeroFileAndTemplateTabs();
initCopyButtons();
initLiveTool();
initApprovedCatalog();
initComplementaryTools();
initStacks();
initCategories();
initTableScrollCarousels();
initCookielessPlausible();
