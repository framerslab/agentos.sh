// The try-it-yourself part of /redaction/: runs the real text filter in the browser on made-up values.

import {
  buildDemoPresets,
  parseEditableGuardsPolicy,
  runAgentosGuardStream,
  runRandomCutEquivalence,
} from './tier0-engine.js?v=20261230g';
import { bindTabs } from './ui.js';
import { initHorizontalCarousel } from './app.js?v=20261230g';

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
    label: 'OpenAI',
    file: 'openai-guarded-loop.ts',
    deps: 'needs openai and guards-sdk',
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
    model: process.env.OPENAI_MODEL!,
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
    note: 'Takes secrets out of the reply on your server, before it reaches the browser, and out of what the user typed.',
  },
  {
    id: 'phi-clinical-redactor',
    label: 'Medical records',
    file: 'clinical-phi-pipeline.ts',
    deps: 'needs guards-sdk and @framers/agentos-ext-pii-redaction',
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
    note: 'Adds a local model that finds names and diagnoses in ordinary sentences, which patterns cannot.',
  },
  {
    id: 'anthropic-sdk',
    label: 'Anthropic',
    file: 'anthropic-guarded-stream.ts',
    deps: 'needs @anthropic-ai/sdk and guards-sdk',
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
    model: 'claude-sonnet-5-6',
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
    note: 'The same around a reply from Claude.',
  },
  {
    id: 'vercel-ai',
    label: 'Vercel AI SDK',
    file: 'app/api/chat/route.ts',
    deps: 'needs ai, @ai-sdk/openai and guards-sdk',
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
    model: openai(process.env.OPENAI_MODEL!),
    messages: convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}`,
    note: 'Wraps fetch, so a Next.js chat with useChat() needs no other change.',
  },
  {
    id: 'python-stdlib',
    label: 'Python',
    file: 'fastapi_guards.py',
    deps: 'needs fastapi and guards-md',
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
    note: 'For FastAPI, or any other generator that yields text.',
  },
  {
    id: 'go-module',
    label: 'Go',
    file: 'guards_stream.go',
    deps: 'needs guards.md',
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
    note: 'For an http.Handler that writes its answer piece by piece.',
  },
  {
    id: 'rust-crate',
    label: 'Rust',
    file: 'src/main.rs',
    deps: 'needs guards',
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
    note: 'For anything that yields pieces of text.',
  },
  {
    id: 'jvm-jar',
    label: 'Java',
    file: 'GuardedStream.java',
    deps: 'needs guards-md-1.3.3.jar',
    code: `import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import md.guards.Guards;
import md.guards.GuardsPolicy;
import md.guards.StreamRedactor;

// With guards-md-1.3.3.jar from the release in libs/ (not on Maven Central yet):
// Gradle Kotlin DSL: implementation(files("libs/guards-md-1.3.3.jar"))
// sbt (Scala 2.13 / 3): Compile / unmanagedJars += file("libs/guards-md-1.3.3.jar")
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
    note: 'One jar. Kotlin and Scala can use it as well.',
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
    cutResult.textContent = '';
    if (hasPolicyError) {
      liveView.hidden = true;
      if (traceView) {
        traceView.hidden = false;
        traceView.innerHTML = `<p class="error-line">This GUARDS.md has a mistake in it, so nothing runs. Correct it below, or <button type="button" class="plain-btn" data-inline-reset-policy>Reset default policy</button>.</p>`;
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
    if (scenarioNote) scenarioNote.hidden = true;
    if (cutBtn) cutBtn.disabled = false;
    chunkBtns.forEach((b) => { b.disabled = false; });
    if (receiptBtn) receiptBtn.disabled = false;
    if (guardedColHead) guardedColHead.textContent = 'With GUARDS.md';
    if (sumGuardLabel) sumGuardLabel.textContent = 'With GUARDS.md';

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
      toggleLinesBtn.textContent = showFullInput ? 'Show only the lines with secrets' : `Show all ${naiveLines.length} lines`;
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
      chunkMode === '4-char' ? 'In pieces of 4 characters' :
      chunkMode === '16-char' ? 'In pieces of 16 characters' :
      chunkMode === '64-char' ? 'In pieces of 64 characters' :
      'With the whole text in one piece';
    if (diffLiveSummary) {
      diffLiveSummary.textContent = `${chunkLabel}, checking each piece alone lets ${res.naiveLeakCount} of ${totalTargets} secrets through. With GUARDS.md it is ${res.guardedLeakCount} of ${totalTargets}.`;
    }
    const codeTotal = isEdited ? 0 : preset.preservedDiffSubstrings.length;
    const codeColText = isEdited ? 'your own text' : `${res.diffFalsePositives} of ${codeTotal}`;
    const naiveCodeFp = isEdited
      ? 'your own text'
      : `${preset.preservedDiffSubstrings.filter((s) => !res.naiveOutput.includes(s)).length} of ${codeTotal}`;
    const fullCodeFp = isEdited
      ? 'your own text'
      : `${preset.preservedDiffSubstrings.filter((s) => !res.singlePassOutput.includes(s)).length} of ${codeTotal}`;

    sumNaiveLeaks.innerHTML = res.naiveLeakCount > 0
      ? `<span class="deny-word">${res.naiveLeakCount} of ${totalTargets} got through</span>`
      : `${res.naiveLeakCount} of ${totalTargets}`;
    sumNaiveFp.textContent = naiveCodeFp;
    sumNaiveFirst.textContent = `${res.naiveFirstEmitChar.toLocaleString()} characters`;

    sumGuardLeaks.textContent = `${res.guardedLeakCount} of ${totalTargets}`;
    sumGuardFp.textContent = codeColText;
    sumGuardFirst.textContent = `${res.guardedFirstEmitChar.toLocaleString()} characters`;

    sumBatchLeaks.textContent = `${res.singlePassLeakCount} of ${totalTargets}`;
    sumBatchFp.textContent = fullCodeFp;
    sumBatchFirst.textContent = `${sampleText.length.toLocaleString()} characters, all of it`;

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
      if (sampleText.length > 16384) {
        cutResult.textContent = 'This test takes up to 16,384 characters. Shorten the text and try again.';
        return;
      }
      const check = runRandomCutEquivalence(sampleText, 200, activePolicy);
      cutResult.textContent = `${check.passed} of ${check.total} random ways to cut the text gave the same result as checking it whole (${check.elapsedMs} ms).`;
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
      policyError.textContent = `There is a mistake in this GUARDS.md: ${parsed.error}`;
      policyError.hidden = false;
      if (staleBanner) staleBanner.hidden = true;
      if (receiptDrawer) receiptDrawer.hidden = true;
      if (receiptBtn) receiptBtn.setAttribute('aria-expanded', 'false');
      renderDiff();
      return;
    }
    sampleText = candidateSample;
    policyText = candidatePolicy;
    hasPolicyError = false;
    policyError.hidden = true;
    if (staleBanner) staleBanner.hidden = true;
    activePolicy = parsed.policy;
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

  const markOld = () => {
    cutResult.textContent = '';
    policyError.hidden = true;
    if (traceView) traceView.hidden = true;
    if (staleBanner) staleBanner.hidden = false;
    if (cutBtn) cutBtn.disabled = true;
    if (receiptBtn) {
      receiptBtn.disabled = true;
      receiptBtn.setAttribute('aria-expanded', 'false');
    }
    if (receiptDrawer) receiptDrawer.hidden = true;
    if (receiptJson) receiptJson.textContent = '';
    liveView.hidden = true;
    if (diffLiveSummary) diffLiveSummary.textContent = 'Press “Run it” to check the changes.';
    if (toggleLinesBtn) toggleLinesBtn.hidden = true;
    chunkBtns.forEach(button => { button.disabled = true; });
  };
  inputEditor.addEventListener('input', markOld);
  policyEditor.addEventListener('input', markOld);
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

  const buttons = STACK_EXAMPLES.map(example => {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'stack-tab-' + example.id;
    button.className = 'u-tab';
    button.setAttribute('role', 'tab');
    button.setAttribute('data-ex', example.id);
    button.setAttribute('aria-controls', codeEl.id);
    button.textContent = example.label;
    listEl.appendChild(button);
    return button;
  });
  const choose = bindTabs(buttons, 'data-ex', (id, button, chosen) => {
    const active = STACK_EXAMPLES.find(example => example.id === id);
    if (chosen) window.history.replaceState(null, '', '#stack=' + encodeURIComponent(id));
    fileEl.textContent = `${active.file} (${active.deps})`;
    codeEl.setAttribute('aria-labelledby', button.id);
    codeEl.textContent = active.code;
    if (summaryEl) summaryEl.textContent = active.note;
    if (updateCarousel) window.requestAnimationFrame(updateCarousel);
  });
  choose(activeId);
}

initLiveTool();
initStacks();
