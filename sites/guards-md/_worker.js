/**
 * Cloudflare Pages Advanced Mode Worker (_worker.js) for guards.md, www.guards.md, and mcp.guards.md.
 *
 * Request-time routes handled at the edge before static asset fallback:
 * - GET/HEAD /*?go-get=1: Serves Go module vanity import metadata (<meta name="go-import">) for `go get guards.md`
 *   and subpackages such as `go run guards.md/cmd/guards-md@latest init` (directly on apex `guards.md` with 200 OK).
 * - Apex `https://guards.md/*` (non-`go-get=1`): Canonical 301 (GET/HEAD) or 308 (POST/other) redirect to `https://www.guards.md/*`.
 * - /api/v1/{compile,validate,test-policy,redact,check-path,catalog} and /openapi.json:
 *   Stateless public HTTP API with zero accounts, zero payload logging, Cache-Control: no-store, and stream-enforced byte caps.
 * - /mcp (and https://mcp.guards.md/mcp): Stateless Streamable-HTTP JSON-RPC 2.0 MCP server exposing
 *   guards_compile_policy, guards_validate, guards_redact, guards_check_path, and guards_catalog.
 * - /verifier: 301 redirect to /editor/#validate.
 * - POST /api/event: cookieless Plausible aggregate visit counts (honors Sec-GPC: 1 and DNT: 1; strips query strings, fragments, and referrers).
 */

import {
  buildDemoPresets,
  matchDenyPath,
  parseEditableGuardsPolicy,
  redactOnePass,
  runAgentosGuardStream,
  runRandomCutEquivalence,
  validateCustomDetectorsConfig,
} from './tier0-engine.js';
import { compilePolicyFromPrompt } from './guards-compiler.js';

const MAX_EVENT_BODY_BYTES = 4096;
const MAX_SAMPLE_BODY_BYTES = 32768;
const MAX_POLICY_BODY_BYTES = 65536;

const GO_VANITY_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>guards.md Go module</title>
  <meta name="robots" content="noindex" />
  <link rel="canonical" href="https://www.guards.md/" />
  <meta name="go-import" content="guards.md git https://github.com/framerslab/guards.md" />
  <meta name="go-source" content="guards.md https://github.com/framerslab/guards.md https://github.com/framerslab/guards.md/tree/master{/dir} https://github.com/framerslab/guards.md/blob/master{/dir}/{file}#L{line}" />
</head>
<body>
  <p>Go module <code>guards.md</code>: <a href="https://pkg.go.dev/guards.md">pkg.go.dev/guards.md</a> · <a href="https://github.com/framerslab/guards.md">github.com/framerslab/guards.md</a></p>
</body>
</html>
`;

const MCP_INFO_JSON = {
  name: 'guards-md-remote',
  version: '1.3.3',
  transport: 'streamable-http',
  endpoint: 'https://mcp.guards.md/mcp',
  spec: 'https://www.guards.md/spec/',
  editor: 'https://www.guards.md/editor/',
  selfHost: 'https://www.guards.md/self-host/',
  openapi: 'https://www.guards.md/openapi.json',
  retention: 'stateless_no_store',
  tools: [
    'guards_compile_policy',
    'guards_validate',
    'guards_redact',
    'guards_check_path',
    'guards_catalog',
  ],
  mcpConfigExample: {
    mcpServers: {
      guards: {
        type: 'http',
        url: 'https://mcp.guards.md/mcp',
      },
    },
  },
};

const REMOTE_MCP_TOOLS = [
  {
    name: 'guards_compile_policy',
    description: 'Compile a plain-English application stack and risk description into a schema-verified GUARDS.md 1.0 policy (offline deterministic facet compiler; scrubs credentials locally before extraction).',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Plain-English description of your application stack, sensitive paths, tools, and risks (max 4096 chars). Do not paste live production secrets.',
        },
        template: {
          type: 'string',
          enum: ['coding-agent', 'fintech-pci', 'healthcare-clinical', 'support-vault', 'byog-custom', 'air-gapped'],
          description: 'Optional starter workload template to merge.',
        },
      },
      required: ['prompt'],
      additionalProperties: false,
    },
  },
  {
    name: 'guards_validate',
    description: 'Validate a GUARDS.md 1.0 policy document and optional BYOG .guards/custom-detectors.json configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        markdown: { type: 'string', description: 'Complete GUARDS.md content with --- YAML frontmatter.' },
        customDetectors: { type: 'object', description: 'Optional .guards/custom-detectors.json object.' },
      },
      required: ['markdown'],
      additionalProperties: false,
    },
  },
  {
    name: 'guards_redact',
    description: 'Test one-pass and 256-character split-stream redaction on a SYNTHETIC sample string (<= 32 KB). Never send live production secrets over remote HTTP; use local npx mcp-guards --server or guards-sdk for live data.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Synthetic test string to scan across split chunks.' },
        markdown: { type: 'string', description: 'Optional GUARDS.md policy markdown.' },
        chunkSize: { type: 'string', enum: ['4-char', '16-char', '64-char', 'full'] },
      },
      required: ['text'],
      additionalProperties: false,
    },
  },
  {
    name: 'guards_check_path',
    description: 'Evaluate lexical GUARDS.md deny_paths glob matching on a relative path string (filesystemVerified: false; local hooks perform realpath symlink checks).',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Candidate relative file path to check.' },
        markdown: { type: 'string', description: 'Optional GUARDS.md policy markdown.' },
      },
      required: ['path'],
      additionalProperties: false,
    },
  },
  {
    name: 'guards_catalog',
    description: 'Return the open-source GUARDS.md 1.0 conformant package and complementary tool catalog (catalog.json).',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
];

function apiHeaders(extra = {}) {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id',
    ...extra,
  };
}

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: apiHeaders(extraHeaders),
  });
}

const UTF8_ENCODER = new TextEncoder();

async function readBoundedBodyText(request, maxBytes) {
  const declaredHeader = request.headers.get('Content-Length');
  if (declaredHeader !== null) {
    const declared = Number(declaredHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      if (request.body) {
        try { await request.body.cancel(); } catch {}
      }
      return { ok: false, status: 413, error: `Request body exceeds ${maxBytes} byte limit.` };
    }
  }
  if (!request.body) {
    return { ok: false, status: 400, error: 'Empty JSON body.' };
  }
  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const bytes = value instanceof Uint8Array
        ? value
        : (typeof value === 'string' ? UTF8_ENCODER.encode(value) : new Uint8Array(value));
      totalBytes += bytes.byteLength;
      if (totalBytes > maxBytes) {
        try { await reader.cancel(); } catch {}
        return { ok: false, status: 413, error: `Request body exceeds ${maxBytes} byte limit.` };
      }
      chunks.push(bytes);
    }
  } catch {
    try { await reader.cancel(); } catch {}
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }
  if (totalBytes === 0) {
    return { ok: false, status: 400, error: 'Empty JSON body.' };
  }
  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    merged.set(chunks[i], offset);
    offset += chunks[i].byteLength;
  }
  try {
    const raw = new TextDecoder('utf-8').decode(merged);
    if (!raw.trim()) {
      return { ok: false, status: 400, error: 'Empty JSON body.' };
    }
    return { ok: true, raw };
  } catch {
    return { ok: false, status: 400, error: 'Unable to decode UTF-8 request body.' };
  }
}

async function readBoundedJson(request, maxBytes) {
  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  if (!ct.includes('application/json')) {
    return { ok: false, status: 415, error: 'Unsupported Content-Type; expected application/json.' };
  }
  const bodyRes = await readBoundedBodyText(request, maxBytes);
  if (!bodyRes.ok) return bodyRes;
  try {
    return { ok: true, data: JSON.parse(bodyRes.raw) };
  } catch {
    return { ok: false, status: 400, error: 'Malformed JSON body.' };
  }
}

function validateCheckPathBounds(candidate, denyPaths) {
  if (typeof candidate !== 'string' || !candidate.trim() || candidate.length > 1024) {
    return 'path must be a non-empty string (<= 1024 chars).';
  }
  if (denyPaths !== undefined) {
    if (!Array.isArray(denyPaths) || denyPaths.length > 64) {
      return 'deny_paths must contain at most 64 patterns.';
    }
    for (let i = 0; i < denyPaths.length; i += 1) {
      if (typeof denyPaths[i] !== 'string' || denyPaths[i].length > 256) {
        return `deny_paths pattern #${i + 1} must be a string (<= 256 chars).`;
      }
    }
  }
  return null;
}

async function loadStaticCatalog(env, origin) {
  const res = await env.ASSETS.fetch(new Request(`${origin}/catalog.json`, { method: 'GET' }));
  return res.json();
}

function executeValidateOp(markdown, rawCustomDetectors) {
  if (typeof markdown !== 'string' || !markdown.trim()) {
    return { ok: false, valid: false, error: 'markdown must be a non-empty string.' };
  }
  const parsed = parseEditableGuardsPolicy(markdown);
  if (!parsed.ok) {
    return { ok: true, valid: false, error: parsed.error };
  }
  let customCount = 0;
  if (rawCustomDetectors !== undefined && rawCustomDetectors !== null) {
    const cd = validateCustomDetectorsConfig(rawCustomDetectors);
    if (!cd.ok) {
      return { ok: true, valid: false, error: `customDetectors: ${cd.error}` };
    }
    customCount = cd.detectors.length;
  }
  return {
    ok: true,
    valid: true,
    spec: '1.0',
    customDetectorsCount: customCount,
    policy: parsed.policy,
  };
}

function executeRedactSampleOp(text, markdown, rawCustomDetectors, chunkSize = '16-char') {
  if (typeof text !== 'string') {
    return { ok: false, status: 422, error: 'text must be a string.' };
  }
  if (text.length > MAX_SAMPLE_BODY_BYTES || UTF8_ENCODER.encode(text).byteLength > MAX_SAMPLE_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Sample text exceeds 32 KB limit.' };
  }
  let policyOpts = {};
  if (typeof markdown === 'string' && markdown.trim()) {
    const parsed = parseEditableGuardsPolicy(markdown);
    if (!parsed.ok) return { ok: false, status: 422, error: `Invalid policy: ${parsed.error}` };
    policyOpts = parsed.policy;
  }
  let compiledCustom = [];
  if (rawCustomDetectors !== undefined && rawCustomDetectors !== null) {
    const cd = validateCustomDetectorsConfig(rawCustomDetectors);
    if (!cd.ok) return { ok: false, status: 422, error: `Invalid customDetectors: ${cd.error}` };
    if (cd.detectors.length > 16) return { ok: false, status: 422, error: 'Public API allows at most 16 custom detectors per sample call.' };
    compiledCustom = cd.detectors;
  }
  const mode = ['4-char', '16-char', '64-char', 'full'].includes(chunkSize) ? chunkSize : '16-char';
  const streamRes = runAgentosGuardStream(text, mode, {
    ...policyOpts,
    customDetectors: compiledCustom,
  });
  const singlePass = redactOnePass(text, {
    ...policyOpts,
    customDetectors: compiledCustom,
  });
  return {
    ok: true,
    notice: 'Synthetic test samples only. For live production credentials, run npx guards-md pipe or guards-sdk locally.',
    redactedText: streamRes.guardedOutput,
    singlePassEquivalent: streamRes.guardedOutput === singlePass,
    chunkMode: mode,
    chunkCount: streamRes.chunkCount,
    detectionsTotal: streamRes.detections.length,
    countsByCategory: streamRes.countsByCategory,
  };
}

async function handleApiV1(request, env, url) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: apiHeaders() });
  }
  if (url.pathname === '/api/v1/catalog' || url.pathname === '/openapi.json') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);
    }
    const assetPath = url.pathname === '/openapi.json' ? '/openapi.json' : '/catalog.json';
    const assetRes = await env.ASSETS.fetch(new Request(`${url.origin}${assetPath}`, { method: 'GET' }));
    return new Response(request.method === 'HEAD' ? null : assetRes.body, {
      status: assetRes.status,
      headers: apiHeaders({ 'Cache-Control': 'public, max-age=300' }),
    });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method Not Allowed; use POST with application/json.' }, 405);
  }

  if (url.pathname === '/api/v1/compile') {
    const body = await readBoundedJson(request, MAX_SAMPLE_BODY_BYTES);
    if (!body.ok) return jsonResponse({ ok: false, error: body.error }, body.status);
    if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) {
      return jsonResponse({ ok: false, error: 'Expected JSON object with "prompt".' }, 400);
    }
    const res = compilePolicyFromPrompt(body.data.prompt, { template: body.data.template });
    if (!res.ok) return jsonResponse(res, 422);
    return jsonResponse(res, 200);
  }

  if (url.pathname === '/api/v1/validate') {
    const body = await readBoundedJson(request, MAX_POLICY_BODY_BYTES);
    if (!body.ok) return jsonResponse({ ok: false, error: body.error }, body.status);
    const res = executeValidateOp(body.data?.markdown, body.data?.customDetectors);
    return jsonResponse(res, res.ok ? 200 : 422);
  }

  if (url.pathname === '/api/v1/test-policy') {
    const body = await readBoundedJson(request, MAX_POLICY_BODY_BYTES);
    if (!body.ok) return jsonResponse({ ok: false, error: body.error }, body.status);
    const valRes = executeValidateOp(body.data?.markdown, body.data?.customDetectors);
    if (!valRes.ok || !valRes.valid) {
      return jsonResponse(valRes, valRes.ok ? 200 : 422);
    }
    let compiledCustom = [];
    if (body.data?.customDetectors) {
      const cd = validateCustomDetectorsConfig(body.data.customDetectors);
      if (cd.ok) compiledCustom = cd.detectors;
    }
    const demo = buildDemoPresets()[0];
    const mode = ['4-char', '16-char', '64-char', 'full'].includes(body.data?.chunkSize) ? body.data.chunkSize : '16-char';
    const streamRes = runAgentosGuardStream(demo.sampleInput, mode, {
      ...valRes.policy,
      customDetectors: compiledCustom,
      expectedSecretSubstrings: demo.expectedSecretSubstrings,
      preservedDiffSubstrings: demo.preservedDiffSubstrings,
    });
    const eq = runRandomCutEquivalence(demo.sampleInput, 50, {
      ...valRes.policy,
      customDetectors: compiledCustom,
    });
    return jsonResponse({
      ok: true,
      valid: true,
      chunkMode: mode,
      syntheticCredentialsCaught: streamRes.effectiveCheckTotal - streamRes.guardedLeakCount,
      syntheticCredentialsTotal: streamRes.effectiveCheckTotal,
      naivePerChunkLeaks: streamRes.naiveLeakCount,
      codeArtifactsAltered: streamRes.diffFalsePositives,
      randomSplitsEquivalent: `${eq.passed}/${eq.total}`,
      countsByCategory: streamRes.countsByCategory,
    }, 200);
  }

  if (url.pathname === '/api/v1/redact') {
    const body = await readBoundedJson(request, MAX_POLICY_BODY_BYTES);
    if (!body.ok) return jsonResponse({ ok: false, error: body.error }, body.status);
    const res = executeRedactSampleOp(
      body.data?.text,
      body.data?.markdown,
      body.data?.customDetectors,
      body.data?.chunkSize,
    );
    if (!res.ok) return jsonResponse({ ok: false, error: res.error }, res.status || 422);
    return jsonResponse(res, 200);
  }

  if (url.pathname === '/api/v1/check-path') {
    const body = await readBoundedJson(request, MAX_SAMPLE_BODY_BYTES);
    if (!body.ok) return jsonResponse({ ok: false, error: body.error }, body.status);
    const candidate = body.data?.path;
    let denyPaths = body.data?.denyPaths;
    if (typeof body.data?.markdown === 'string' && body.data.markdown.trim()) {
      const parsed = parseEditableGuardsPolicy(body.data.markdown);
      if (!parsed.ok) return jsonResponse({ ok: false, error: `Invalid policy: ${parsed.error}` }, 422);
      denyPaths = parsed.policy.denyPaths;
    }
    const boundsErr = validateCheckPathBounds(candidate, denyPaths);
    if (boundsErr) {
      return jsonResponse({ ok: false, error: boundsErr }, 422);
    }
    const denied = matchDenyPath(candidate, denyPaths);
    return jsonResponse({
      ok: true,
      path: candidate,
      allowed: !denied,
      denied,
      reason: denied ? 'GUARDS_DENY_PATH' : null,
      filesystemVerified: false,
    }, 200);
  }

  return jsonResponse({ ok: false, error: `Unknown endpoint ${url.pathname}` }, 404);
}

async function handleMcpJsonRpcItem(msg, env, origin) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request.' } };
  }
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const method = String(msg.method || '');
  if (method.startsWith('notifications/')) {
    return null;
  }
  if (!hasId) {
    return null;
  }
  if (method === 'initialize') {
    const requested = typeof msg.params?.protocolVersion === 'string' && msg.params.protocolVersion
      ? msg.params.protocolVersion
      : '2025-03-26';
    return {
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        protocolVersion: requested,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'guards-md-remote', version: '1.3.3' },
      },
    };
  }
  if (method === 'ping') {
    return { jsonrpc: '2.0', id: msg.id, result: {} };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id: msg.id, result: { tools: REMOTE_MCP_TOOLS } };
  }
  if (method === 'resources/list') {
    return { jsonrpc: '2.0', id: msg.id, result: { resources: [] } };
  }
  if (method === 'prompts/list') {
    return { jsonrpc: '2.0', id: msg.id, result: { prompts: [] } };
  }
  if (method === 'tools/call') {
    const name = String(msg.params?.name || '');
    const args = msg.params?.arguments && typeof msg.params.arguments === 'object' ? msg.params.arguments : {};
    const wrapTool = (out, isErr = false) => ({
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        isError: isErr,
        content: [{ type: 'text', text: JSON.stringify(out) }],
        structuredContent: out,
      },
    });

    if (name === 'guards_compile_policy' || name === 'guards_compile') {
      const res = compilePolicyFromPrompt(String(args.prompt ?? ''), { template: args.template });
      return wrapTool(res, !res.ok);
    }
    if (name === 'guards_validate_policy' || name === 'guards_validate') {
      const res = executeValidateOp(String(args.markdown ?? ''), args.customDetectors);
      return wrapTool(res, !res.ok || !res.valid);
    }
    if (name === 'guards_redact_sample' || name === 'guards_redact') {
      const res = executeRedactSampleOp(String(args.text ?? ''), args.markdown, args.customDetectors, args.chunkSize);
      return wrapTool(res, !res.ok);
    }
    if (name === 'guards_check_path') {
      const p = typeof args.path === 'string' ? args.path : '';
      let denyPaths = args.denyPaths;
      if (typeof args.markdown === 'string' && args.markdown.trim()) {
        const parsed = parseEditableGuardsPolicy(args.markdown);
        if (!parsed.ok) return wrapTool({ ok: false, error: parsed.error }, true);
        denyPaths = parsed.policy.denyPaths;
      }
      const boundsErr = validateCheckPathBounds(p, denyPaths);
      if (boundsErr) {
        return {
          jsonrpc: '2.0',
          id: msg.id,
          error: { code: -32602, message: boundsErr },
        };
      }
      const denied = matchDenyPath(p, denyPaths);
      return wrapTool({
        allowed: !denied,
        denied,
        path: p,
        reason: denied ? 'GUARDS_DENY_PATH' : null,
        filesystemVerified: false,
      }, false);
    }
    if (name === 'guards_list_catalog' || name === 'guards_catalog') {
      const catalog = await loadStaticCatalog(env, origin);
      return wrapTool(catalog, false);
    }
    return {
      jsonrpc: '2.0',
      id: msg.id,
      error: { code: -32602, message: `Unknown tool "${name}".` },
    };
  }
  return {
    jsonrpc: '2.0',
    id: msg.id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

async function handleMcpEndpoint(request, env, url) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: apiHeaders() });
  }
  if (request.method === 'GET' || request.method === 'HEAD') {
    const accept = (request.headers.get('Accept') || '').toLowerCase();
    // Per MCP Streamable-HTTP spec: return 405 on SSE GET stream probes when server is stateless.
    if (accept.includes('text/event-stream') && !accept.includes('text/html')) {
      return new Response(null, {
        status: 405,
        headers: apiHeaders({ Allow: 'POST, OPTIONS' }),
      });
    }
    return jsonResponse(MCP_INFO_JSON, 200, { 'Cache-Control': 'public, max-age=300' });
  }
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: apiHeaders({ Allow: 'POST, OPTIONS' }) });
  }

  const parsed = await readBoundedJson(request, MAX_POLICY_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse(
      { jsonrpc: '2.0', id: null, error: { code: -32700, message: parsed.error } },
      parsed.status,
    );
  }
  const wwwOrigin = url.hostname === 'mcp.guards.md' ? 'https://www.guards.md' : url.origin;
  if (Array.isArray(parsed.data)) {
    if (parsed.data.length === 0 || parsed.data.length > 4) {
      return jsonResponse(
        { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Batch size must be 1..4.' } },
        400,
      );
    }
    const replies = [];
    for (const item of parsed.data) {
      const r = await handleMcpJsonRpcItem(item, env, wwwOrigin);
      if (r !== null) replies.push(r);
    }
    if (replies.length === 0) {
      return new Response(null, { status: 202, headers: apiHeaders() });
    }
    return jsonResponse(replies, 200);
  }

  const single = await handleMcpJsonRpcItem(parsed.data, env, wwwOrigin);
  if (single === null) {
    return new Response(null, { status: 202, headers: apiHeaders() });
  }
  return jsonResponse(single, 200);
}

function hasPrivacyHeader(request) {
  return request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1';
}

function sanitizeEventProps(rawProps) {
  if (!rawProps || typeof rawProps !== 'object' || Array.isArray(rawProps)) {
    return undefined;
  }
  const clean = {};
  let count = 0;
  for (const [k, v] of Object.entries(rawProps)) {
    if (count >= 8) break;
    if (!/^[a-zA-Z0-9_.-]{1,40}$/.test(k)) continue;
    if (typeof v === 'string') {
      clean[k] = v.slice(0, 120);
      count += 1;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      clean[k] = v;
      count += 1;
    } else if (typeof v === 'boolean') {
      clean[k] = v;
      count += 1;
    }
  }
  return count > 0 ? clean : undefined;
}

async function handlePlausibleEvent(request, env) {
  if (hasPrivacyHeader(request)) {
    return new Response(null, { status: 204 });
  }
  const bodyRes = await readBoundedBodyText(request, MAX_EVENT_BODY_BYTES);
  if (!bodyRes.ok) {
    return new Response(null, { status: bodyRes.status });
  }
  let payload;
  try {
    payload = JSON.parse(bodyRes.raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return new Response(null, { status: 400 });
  }

  const domain =
    (env && env.GUARDS_PLAUSIBLE_DOMAIN ? String(env.GUARDS_PLAUSIBLE_DOMAIN).trim() : '') ||
    'guards.md';
  let cleanUrl = 'https://www.guards.md/';
  try {
    const parsed = new URL(String(payload.u || 'https://www.guards.md/'));
    cleanUrl = `https://www.guards.md${(parsed.pathname || '/').slice(0, 200)}`;
  } catch {
    cleanUrl = 'https://www.guards.md/';
  }

  const eventName = String(payload.n || 'pageview').replace(/[^a-zA-Z0-9_.: -]/g, '').slice(0, 80) || 'pageview';
  const body = JSON.stringify({
    n: eventName,
    u: cleanUrl,
    d: domain,
    r: null,
    p: sanitizeEventProps(payload.p),
  });

  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': (request.headers.get('User-Agent') || 'Mozilla/5.0').slice(0, 300),
  };
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) {
    headers['X-Forwarded-For'] = clientIp;
  }

  try {
    const upstream = await fetch('https://analytics.manic.agency/api/event', {
      method: 'POST',
      headers,
      body,
    });
    return new Response(null, { status: upstream.ok ? 202 : 204 });
  } catch {
    return new Response(null, { status: 204 });
  }
}

/** Cloudflare Pages Advanced Mode fetch handler routing Go vanity metadata, /api/v1/*, /mcp, /openapi.json, /verifier, and static assets. */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/vs' || url.pathname.startsWith('/vs/')) {
      return new Response('Gone\n', {
        status: 410,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'public, max-age=300' },
      });
    }

    if (url.searchParams.get('go-get') === '1') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, { status: 405 });
      }
      return new Response(request.method === 'HEAD' ? null : GO_VANITY_HTML, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
          'X-Content-Type-Options': 'nosniff',
          'X-Robots-Tag': 'noindex',
        },
      });
    }

    if (url.pathname === '/go.mod') {
      return new Response('Not Found\n', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }

    if (url.hostname === 'mcp.guards.md') {
      if (url.pathname === '/' || url.pathname === '/mcp' || url.pathname === '/mcp/') {
        return handleMcpEndpoint(request, env, url);
      }
      if (url.pathname.startsWith('/api/v1/') || url.pathname === '/openapi.json') {
        return handleApiV1(request, env, url);
      }
      return jsonResponse({ ok: false, error: 'Use POST https://mcp.guards.md/mcp for Streamable-HTTP MCP.' }, 404);
    }

    if (url.pathname === '/mcp' || url.pathname === '/mcp/') {
      return handleMcpEndpoint(request, env, url);
    }

    if (url.pathname.startsWith('/api/v1/') || url.pathname === '/openapi.json') {
      return handleApiV1(request, env, url);
    }

    if (url.pathname === '/api/event') {
      // Visits are counted on guards.md only. A copy that somebody hosts on their own address sends nothing to us.
      if (url.hostname !== 'guards.md' && !url.hostname.endsWith('.guards.md')) {
        return new Response(null, { status: 204 });
      }
      if (request.method === 'POST') {
        return handlePlausibleEvent(request, env);
      }
      return new Response(null, { status: 405 });
    }

    if (url.pathname === '/verifier' || url.pathname === '/verifier/') {
      const canonicalOrigin = url.hostname === 'guards.md' ? 'https://www.guards.md' : url.origin;
      return Response.redirect(`${canonicalOrigin}/editor/#validate`, 301);
    }

    if (url.hostname === 'guards.md' && (request.method === 'GET' || request.method === 'HEAD')) {
      return Response.redirect(`https://www.guards.md${url.pathname}${url.search}`, 301);
    }

    const res = await env.ASSETS.fetch(request);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) {
      const headers = new Headers(res.headers);
      headers.set('Cache-Control', 'public, no-cache');
      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers,
      });
    }
    return res;
  },
};
