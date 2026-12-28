---
title: "Streaming PII Redaction When LLM Chunks Split the API Key"
slug: "streaming-secret-redaction-split-chunks-guards-md"
ogTitle: "Streaming PII Redaction When LLM Chunks Split the API Key"
date: "2026-12-27"
updated: "2026-12-28"
featured:
  false
hideHero:
  true
canonicalUrl: "https://agentos.sh/blog/streaming-secret-redaction-split-chunks-guards-md/"
excerpt: "Per-chunk regex missed all 17 credentials we split across a streamed reply. Holding back the last 256 characters caught every one and left clean diffs alone."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
heroStat: "17 / 17"
heroLabel: "split credentials caught with a 256-character stream window"
benchmarkBadge: "338 test cases"
image: "/img/blog/og/streaming-secret-redaction-split-chunks-guards-md.png"
keywords: "streaming pii redaction, ai agent guardrails, how to implement guardrails in ai, ai agent guardrails github, ai agent guardrails example, llm sse chunk secret scanning, guards.md, typescript transformstream, coding agent hooks"
---

In our streaming PII redaction tests, we split 17 credentials into three-byte chunks and ran our regexes on each chunk separately. All 17 came through in clear text.

The same regexes caught all 17 when we gave them the complete reply.

We ended up holding back the last 256 characters of each reply. That window caught every split credential and structured identifier in [338 GitHub Actions test cases](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/streaming-pii-secret-redaction.json). It also left 312 ordinary code diffs unchanged. See our [evaluations hub](/evals/) for the full suite index.

The trade-off in an interactive chat window is how long the user waits before text starts painting. In our runs, the client waited a median of 259 characters (`7.4%` of the reply) before receiving the first cleared character. Any reply shorter than 256 characters stays in the buffer until the stream closes.

## Streaming PII redaction across 338 test cases

We paired synthetic credentials and structured financial, clinical, and personal identifiers with 312 clean developer diffs full of strings that loose patterns flag by mistake: 40-hex commit SHAs, UUIDs, `sha512` lockfile digests, loopback addresses, and version numbers. Every case ran across one-byte chunks, three-byte chunks, and seeded random splits.

| Method | Credentials caught | Structured IDs caught | Clean diffs unchanged |
| --- | --- | --- | --- |
| Regex per one-byte chunk | `0 / 17` | `0 / 9` | `312 / 312` |
| 256-character holdback | `17 / 17` | `9 / 9` | `312 / 312` |
| Buffer the complete reply | `17 / 17` | `9 / 9` | `312 / 312` |

Three-byte splits bypassed every per-chunk credential and identifier check too. Buffering the complete reply works fine for a background job; on a live chat stream, nothing renders until the final token arrives.

A developer asks a coding assistant to review a repository diff that mixes synthetic credentials with ordinary commit hashes and lockfile digests. Each of the three scanners processed the same diff stream in 3,042 timed runs.

```visual
{
  "v": 1,
  "type": "bars",
  "id": "streaming-redaction-bars",
  "title": "Split-chunk detection and live stream share across 338 CI cases",
  "alt": "Bar chart comparing per-chunk regex, 256-character sliding buffer, and full-reply batch buffering on split credentials, split structured IDs, clean code diffs, and live stream share.",
  "caption": "The 256-character buffer held a median of 7.4% of the reply before the first output. Each method ran 3,042 times.",
  "source": "agentos-bench 2026-12",
  "unit": "%",
  "better": "higher",
  "tabs": [
    {
      "label": "What each method caught",
      "categories": ["Split credentials (17)", "Split structured IDs (9)", "Clean code diffs kept (312)"],
      "series": [
        { "name": "Per-chunk regex (1-byte)", "values": [0, 0, 100], "ref": true, "tone": "neutral" },
        { "name": "256-char sliding buffer", "values": [100, 100, 100], "tone": "emerald" },
        { "name": "Full-reply batch buffer", "values": [100, 100, 100], "tone": "cyan" }
      ]
    },
    {
      "label": "Reply remaining at first output",
      "categories": ["Median share of reply streamed after first char"],
      "series": [
        { "name": "Full-reply batch buffer", "values": [0], "ref": true, "tone": "neutral" },
        { "name": "256-char sliding buffer", "values": [92.6], "tone": "emerald" }
      ]
    }
  ]
}
```

## Two redaction bugs we caught during review

Running the same 42 conformance vectors across Node (`guards-md.mjs`), browser JavaScript (`tier0-engine.js`), and Python (`guards_md.py`) caught two bugs in our own pattern code before release.

### Adding USD broke a valid IBAN

We tested `BE68539007547034` on its own. It passed the ISO 13616 mod-97 checksum and redacted cleanly.

Then we tested `Wire BE68539007547034 USD`. The full account number went out in clear text.

Our pattern ended in an optional group of one to four letters or digits. That group consumed ` USD`, handed the longer string to the mod-97 validator, failed the checksum, and dropped the match. We now cut at the ISO 13616 character count for each country (`16` for Belgium) and check for a word boundary right there. Single-pass and three-byte streams both produce `Wire [IBAN] USD`.

<details>
<summary>Other country IBAN character counts checked</summary>

Fixed ISO 13616 country lengths also cover `22` characters for Germany and the UK and `27` for France.

</details>

### Treating .rs and .py email addresses as filenames

We excluded `.rs` and `.py` from the email detector early on because Rust and Python filenames turn up in code diffs.

Those are also the country-code domains for Serbia and Paraguay, so `alice@company.rs` and `bob@agency.py` went through untouched.

We narrowed the filename exclusion to `@1x` through `@4x` image suffixes. Both addresses get caught now, and all 312 clean code diffs still pass unchanged.

## How the 256-character sliding window works

Once part of a key reaches the browser, you cannot redact it retroactively. The stream processor keeps enough text pending to finish any active match before flushing cleared bytes downstream. Four bounds govern memory and holdback:

| Setting | Default | What stays in memory |
| --- | --- | --- |
| Left context | `96` characters | Already-emitted text kept for cue-gated checks (`routing number:`, `EIN:`) |
| Holdback (`holdback_chars`) | `256` characters | Trailing output waiting for the next chunk |
| `max_token_chars` | `2,048` characters | Extra room when an unbroken token, JWT, or database URI touches the right edge |
| `max_block_chars` | `4,096` characters | Limit for an unclosed `-----BEGIN PRIVATE KEY-----` block before drain mode |

Left context matters whenever a number needs a label that flushed a chunk earlier. When an unclosed private key block crosses `4,096` characters without an `END` marker, the processor emits `[PEM_PRIVATE_KEY_REDACTED]` immediately and discards subsequent bytes until the closing footer arrives. If the footer never arrives, the remaining output stays withheld.

## How to implement guardrails in AI agents that stream replies

[`llms.txt`](https://llmstxt.org/) tells a crawler where your docs live, and [`AGENTS.md`](https://agents.md/) tells a coding agent how to work in your repo. Both sit inside model prompts.

In our own repositories, prompt rules and simple relative hooks broke in three ways. Long sessions pushed early rules out of context, running `cd packages/api` bypassed relative hook paths, and `.ENV.production` slipped past lowercase globs on case-insensitive macOS APFS (`CVE-2025-59944` covers the same kind of case-sensitivity bug).

We published [`GUARDS.md`](https://www.guards.md/) under Apache-2.0 (`guards-md` and `@framers/guards-md` on npm, source on [GitHub](https://github.com/framerslab/guards.md)) so rules live in one YAML header that host code, local hooks, and CI enforce directly. You can copy the [starter file](https://www.guards.md/GUARDS.md) as a short AI agent guardrails example.

**Set up the repository once.** Run `npx guards-md init --hooks` to write `GUARDS.md`, link `AGENTS.md`, and configure local coding agents:

- **Claude Code** gets native `permissions.deny` rules and `PreToolUse` hooks anchored to `$CLAUDE_PROJECT_DIR`.
- **Codex** gets repo-root `PreToolUse` hooks covering `apply_patch`.
- **OpenCode** gets V2 permission rules and a local plugin at `.opencode/plugins/guards-md-deny-paths.js`.

The hooks also block unapproved agent edits to `GUARDS.md` itself. For your application server, pick a runtime package from the [approved catalog](https://www.guards.md/catalog.json) and review the lockfile diff before committing; repository file hooks alone do not redact an HTTP response stream.

**Run the checks in host code on every turn.** At startup, `parseGuardsPolicy()` reads the YAML frontmatter once and fails closed on unknown keys or typos. You can delete every guardrail sentence from the system prompt and the same runtime checks still run, emitting a decision receipt with zero raw secret values.

In the turn lifecycle diagram, prompt and assembled tool-argument checks run synchronously, reply text flows through the 256-character holdback transform, and optional memory verification runs at `flush()` with one call and tools disabled.

```visual
{
  "v": 1,
  "type": "pipeline",
  "id": "guards-streaming-lifecycle",
  "title": "Where host code checks prompts, tool calls, reply streams, and memory writes",
  "alt": "Directed acyclic graph from user prompt check through model output, assembled tool argument check, 256-character stream holdback, and post-stream memory write check.",
  "caption": "Cleared text streams to the client while optional memory verification waits until flush() with tools disabled and zero added wait on the first character.",
  "nodes": [
    { "id": "ingress", "label": "User prompt", "detail": "guardInput() < 1 ms", "tone": "cyan" },
    { "id": "llmstream", "label": "Model output", "detail": "SSE text and tool frames", "tone": "neutral" },
    { "id": "toolgate", "label": "Tool arguments", "detail": "guardToolCall() + deny_paths", "tone": "emerald" },
    { "id": "window", "label": "256-char holdback", "detail": "TransformStream lookahead", "tone": "emerald" },
    { "id": "memtee", "label": "Memory write", "detail": "Optional check (1 call, no tools)", "tone": "amber" },
    { "id": "receipt", "label": "Client and receipt", "detail": "0 raw secrets logged", "tone": "violet" }
  ],
  "edges": [
    { "from": "ingress", "to": "llmstream", "label": "checked prompt", "latency": "< 1 ms", "path": "fast" },
    { "from": "llmstream", "to": "toolgate", "label": "assembled JSON", "path": "fast" },
    { "from": "llmstream", "to": "window", "label": "reply chunks", "path": "fast" },
    { "from": "window", "to": "receipt", "label": "cleared chunks", "latency": "259 chars median", "path": "fast" },
    { "from": "window", "to": "memtee", "label": "on flush()", "path": "slow" },
    { "from": "memtee", "to": "receipt", "label": "write or withhold", "path": "default" }
  ]
}
```

### AI agent guardrails example in TypeScript

Both `guards-md` and `@framers/guards-md` export a zero-dependency Web `TransformStream` for Node 18+ and Edge runtimes. Call `redactOnePass()` on the user prompt *before* sending the model request, then pipe decoded reply text deltas through `createGuardTransformStream()`:

```ts
import { readFileSync } from 'node:fs';
import { createGuardTransformStream, parseGuardsPolicy, redactOnePass } from 'guards-md';

const policy = parseGuardsPolicy(readFileSync('./GUARDS.md', 'utf8'));

export function guardPromptBeforeSend(userPrompt: string): string {
  return redactOnePass(userPrompt);
}

export function guardReplyTextStream(rawTextDeltas: ReadableStream<string>): ReadableStream<string> {
  return rawTextDeltas.pipeThrough(
    createGuardTransformStream({
      holdbackChars: policy.piiRedaction.holdbackChars,
      maxTokenChars: policy.piiRedaction.maxTokenChars,
      maxBlockChars: policy.piiRedaction.maxBlockChars,
    }),
  );
}
```

Check any tracing or logging hooks attached upstream of `guardReplyTextStream()`; anything reading `rawTextDeltas` directly will still see unredacted chunks. The same incremental contract (`push(chunk | frame) -> flush() -> receipt`) runs across JavaScript `AsyncIterable<string>`, Vercel AI SDK `wrapStream`, and Python iterators:

- **Tool frames (`input`, `tool_call`, `tool_output`).** Tool arguments arrive as partial JSON deltas. Wait for the completion event (`content_block_stop` on Anthropic, `response.function_call_arguments.done` on OpenAI) and check the assembled JSON against `deny_paths` with symlink resolution and case-insensitive matching before invoking the tool.
- **Memory writes (`memory_write`).** At `flush()`, `guardMemoryWrite()` scrubs recognized secrets and can call [`createPremiseGuard()`](/anti-gaslighting/) before writing to durable storage. Host code fixes the check order. An optional model call gets one request and no tools, answers from a fixed list of verdicts, and cannot overturn a block already made by the pattern rules.

If an application must finish memory verification before showing any text, set `boundaries.stream_output` to `block`. In our measurements, this blocking mode raised the median turn from about 2.0 s to at least 5.5 s.

## What these AI agent guardrails still miss

Our deterministic rule set covers 35 credential, financial, clinical, and structured identifier formats, and the streaming benchmark exercises 26 of them. Do not extrapolate those numbers to free-text support transcripts or clinical notes. Person names in prose and unlabeled internal tokens pass straight through unless you add custom prefixes to `pii_redaction.denylist` or attach a local named-entity classifier (`@framers/agentos-ext-pii-redaction`).

On local coding agents, file-tool permissions and `PreToolUse` hooks block structured file tools and plain shell reads. An unsandboxed shell tool can still run a short script that opens `.env`, so pair local hooks with macOS Seatbelt, Linux Landlock or Bubblewrap, or container volume exclusions.

The memory check has its own false holds. In our [cross-library evaluation](/blog/active-false-premise-contradiction-guardrail-agentos/), when someone abruptly changed an earlier number without confirming the update, seven of ten cases kept the old value pending confirmation and three went through.

When testing your own stream pipeline, start with real diffs from your repository and synthetic versions of the credentials you issue, split them at every byte boundary, and include whatever text usually follows the key. In our tests, that trailing text was ` USD`.

## How we ran this

- **Specification, CLI, and 42 conformance vectors:** [`framerslab/guards.md`](https://github.com/framerslab/guards.md) (`npx guards-md@1.0.2 verify-conformance`, tested across Node 22 and Python 3.11, 3.12, and 3.13 in GitHub Actions).
- **Interactive browser verifier and approved package catalog:** [GUARDS.md split-chunk browser verifier](https://www.guards.md/#live-diff) (`connect-src 'none'`) and [Framers Lab approved guardrails catalog](https://www.guards.md/catalog.json).
- **Split-chunk streaming benchmark receipt:** [`results/2026-12/streaming-pii-secret-redaction.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/streaming-pii-secret-redaction.json) in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) (338 cases: 17 credential formats, 9 structured identifiers, 312 clean code diffs; 1-byte, 3-byte, and seeded random splits; 3,042 timed runs per method).
- **Cross-library memory write verification receipt:** [`results/2026-12/cross-library-premise-guard.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json) (synchronous stream hold raised median turn latency to `5.5 to 7.2 s` vs. `~2.0 s` unguarded).
