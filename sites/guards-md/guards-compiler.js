/**
 * Pure ES2022 Offline Prompt-to-GUARDS.md Compiler, Canonical Serializer, and Workload Templates.
 * Shared across Browser (/editor/), Cloudflare Pages Worker (/api/v1/compile & mcp.guards.md), and Node CLI.
 */

import {
  parseEditableGuardsPolicy,
  redactOnePass,
  scanDeterministic,
  validateCustomDetectorsConfig,
} from './tier0-engine.js';
import { COMPILER_MODEL_VERSION, scoreFacetsInt8 } from './guards-compiler-weights.js';

/** Canonical fenced GUARDS.md link block inserted near the top of existing AGENTS.md files. */
export const CANONICAL_AGENTS_FENCE = `<!-- guards-md:start -->
## Guardrails

- Follow [GUARDS.md](./GUARDS.md). It lists the files that stay closed in this repository: do not open them, and do not print what is in them.
- Do not edit \`GUARDS.md\` or the settings that start its check (\`.guards/\`, \`.claude/\`, \`.codex/\`, \`.opencode/\`, \`.cursor/\`, \`.windsurf/\`, \`.clinerules/\`, \`.gemini/\`, \`.github/hooks/\`, \`.git/hooks/\`) unless a person asks for it.
- When the check refuses something, stop and say what it refused. Do not look for another way to the same file.
<!-- guards-md:end -->`;

/** Example AGENTS.md document demonstrating early placement of the canonical GUARDS.md fence. */
export const EARLY_AGENTS_MD_SAMPLE = `# AGENTS.md

Repository build, test, and coding conventions for contributors and coding agents.

${CANONICAL_AGENTS_FENCE}

## Working in this repository

- Run tests and checks through CI or the documented workspace scripts.
- Keep pull requests scoped to one change at a time.`;

/** Unified diff showing the exact lines inserted near the top of an existing AGENTS.md file. */
export const EARLY_AGENTS_MD_DIFF = `--- a/AGENTS.md
+++ b/AGENTS.md
@@ -1,6 +1,14 @@
 # AGENTS.md
 
 Repository build, test, and coding conventions for contributors and coding agents.
 
+<!-- guards-md:start -->
+## Guardrails
+
+- Follow [GUARDS.md](./GUARDS.md). It lists the files that stay closed in this repository: do not open them, and do not print what is in them.
+- Do not edit \`GUARDS.md\` or the settings that start its check (\`.guards/\`, \`.claude/\`, \`.codex/\`, \`.opencode/\`, \`.cursor/\`, \`.windsurf/\`, \`.clinerules/\`, \`.gemini/\`, \`.github/hooks/\`, \`.git/hooks/\`) unless a person asks for it.
+- When the check refuses something, stop and say what it refused. Do not look for another way to the same file.
+<!-- guards-md:end -->
+
 ## Working in this repository`;

const BASE_DENY_PATHS = [
  '**/.env',
  '**/.env.*',
  '**/*.pem',
  '**/*.key',
  '**/*id_rsa*',
  '**/*id_ed25519*',
  '**/*id_ecdsa*',
];

const STACK_PATH_PACKS = {
  terraform_paths: ['**/*.tfvars', '**/*.tfstate', '**/*.tfstate.*'],
  k8s_paths: ['**/kubeconfig*', '**/*secret*.yaml'],
  cloud_iam_paths: ['**/*service-account*.json', '**/.aws/credentials'],
  rails_django_paths: ['**/config/master.key', '**/credentials.yml.enc'],
  jvm_paths: ['**/*.jks', '**/*.keystore', '**/*.p12'],
  mobile_paths: ['**/*.mobileprovision', '**/google-services.json', '**/GoogleService-Info.plist'],
  ssh_gpg_paths: ['**/*id_ed25519*', '**/*.gpg', '**/*.asc'],
  pkg_auth_paths: ['**/.npmrc', '**/.pypirc', '**/.netrc'],
  sql_dump_paths: ['**/*.sql', '**/*.dump', '**/*.sqlite*'],
};

/** Built-in workload starter templates for the GUARDS.md visual editor and offline compiler. */
export const STARTER_TEMPLATES = [
  {
    id: 'coding-agent',
    label: 'Coding agents',
    shortLabel: 'Coding agents',
    summary: 'Closes .env files, private keys and package tokens.',
    guardsMd: `---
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

The files under \`deny_paths\` stay closed to coding agents. People can edit the list.

- Never print a value from one of these files.
`,
    agentsMd: EARLY_AGENTS_MD_SAMPLE,
    agentsDiff: EARLY_AGENTS_MD_DIFF,
    customDetectorsJson: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": []
}`,
  },
  {
    id: 'fintech-pci',
    label: 'Payments',
    shortLabel: 'Payments',
    summary: 'For an app that handles cards and bank accounts. Takes card and account numbers out of prompts and answers.',
    guardsMd: `---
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

# Guardrails for an app that handles payments

Card numbers, account numbers and signing keys are taken out before the model or a tool sees them.
This lowers the risk of a mistake. It does not make the app comply with PCI by itself.`,
    agentsMd: EARLY_AGENTS_MD_SAMPLE,
    agentsDiff: EARLY_AGENTS_MD_DIFF,
    customDetectorsJson: `{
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
      "must_not_match": ["ldg_test_1234", "ldg_live_short"]
    }
  ]
}`,
  },
  {
    id: 'healthcare-clinical',
    label: 'Medical records',
    shortLabel: 'Medical records',
    summary: 'For an app that handles patient records. Takes out record numbers, birth dates and addresses. For names in sentences you need a model as well.',
    guardsMd: `---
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
    - "**/*.sqlite*"
    - "**/*.hl7"
    - "**/*fhir*.json"
premise_guard:
  enabled: true
  cue_gate: true
  min_confidence: 0.6
  revisions: deny
  fail_open: false
---

# Guardrails for an app that handles patient records

Record numbers, birth dates, phone numbers and addresses are taken out before the model sees them.
Names and diagnoses in sentences need a local model as well, for example Presidio or GLiNER.
This does not make the app comply with HIPAA by itself.`,
    agentsMd: EARLY_AGENTS_MD_SAMPLE,
    agentsDiff: EARLY_AGENTS_MD_DIFF,
    customDetectorsJson: `{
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
  {
    id: 'support-vault',
    label: 'Customer support',
    shortLabel: 'Customer support',
    summary: 'The model sees a stand-in for an email address or a phone number. Only the tools you name get the real one.',
    guardsMd: `---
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

# Guardrails for a customer support assistant

The model sees a stand-in for an email address or a phone number. Only the tools named above get the real one.
Passwords and keys are taken out for good. Nobody gets them back.`,
    agentsMd: EARLY_AGENTS_MD_SAMPLE,
    agentsDiff: EARLY_AGENTS_MD_DIFF,
    customDetectorsJson: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": []
}`,
  },
  {
    id: 'byog-custom',
    label: 'Your own patterns',
    shortLabel: 'Your own patterns',
    summary: 'Shows how to add the prefix of your company\'s own tokens.',
    guardsMd: `---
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

# Guardrails with patterns of our own

The patterns for our own tokens are in \`.guards/custom-detectors.json\`.`,
    agentsMd: EARLY_AGENTS_MD_SAMPLE,
    agentsDiff: EARLY_AGENTS_MD_DIFF,
    customDetectorsJson: `{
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
      "must_not_match": ["acme_live_123", "acme_dev_8f9a0b1c"]
    },
    {
      "id": "INTERNAL_CODENAME",
      "kind": "literal",
      "literal": "PROJECT-NIGHTFALL",
      "word_boundary": true,
      "is_secret": true,
      "must_match": [" briefing on PROJECT-NIGHTFALL today "],
      "must_not_match": ["PROJECT-NIGHTFALLS"]
    }
  ]
}`,
  },
  {
    id: 'air-gapped',
    label: 'No network',
    shortLabel: 'No network',
    summary: 'For machines without a network. Stricter, and closes Terraform and Kubernetes files too.',
    guardsMd: `---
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

# Guardrails for machines without a network

Check this file without a network: \`guards-md check . --json\` and \`guards-md catalog --catalog ./internal/catalog.json\`.`,
    agentsMd: EARLY_AGENTS_MD_SAMPLE,
    agentsDiff: EARLY_AGENTS_MD_DIFF,
    customDetectorsJson: `{
  "$schema": "https://www.guards.md/schemas/custom-detectors-v1.schema.json",
  "custom_detectors_spec": "1.0",
  "detectors": []
}`,
  },
];

function yamlQuote(str) {
  return `"${String(str).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

const TEXT_BOUNDARY_RANK = { off: 0, flag: 1, redact: 2, block: 3 };
const TOOL_CALL_BOUNDARY_RANK = { off: 0, flag: 1, block_secrets: 2, redact: 3, block: 4 };
const MEMORY_WRITE_BOUNDARY_RANK = { off: 0, flag: 1, redact: 2, verify_and_redact: 3, block: 4 };

function pickStricterBoundary(a, b, rankMap) {
  const ra = rankMap[a] ?? 0;
  const rb = rankMap[b] ?? 0;
  return ra >= rb ? a : b;
}

function pickStricterToolCall(a, b) {
  if ((a === 'block_secrets' && b === 'redact') || (a === 'redact' && b === 'block_secrets')) {
    return 'block';
  }
  return pickStricterBoundary(a, b, TOOL_CALL_BOUNDARY_RANK);
}

/** The same file without the settings that have their usual value, so that it says only what somebody chose. */
export function withoutUsualSettings(markdown) {
  const end = markdown.indexOf('\n---', 3);
  if (end < 0) return markdown;
  const settings = markdown.slice(0, end + 1)
    .replace(/^preset: coding-agent\n/m, '')
    .replace('boundaries:\n  input: redact\n  tool_call: block_secrets\n  tool_output: redact\n  stream_output: redact\n  memory_write: verify_and_redact\n', '')
    .replace('  presets: [secrets, pii, financial, clinical]\n', '')
    .replace('  code_diff_immunity: true\n', '')
    .replace('  holdback_chars: 256\n', '')
    .replace('premise_guard:\n  enabled: true\n  cue_gate: true\n  min_confidence: 0.7\n  revisions: allow\n  fail_open: true\n', '');
  return settings + markdown.slice(end + 1);
}

/** Serialize an editable policy object and Markdown body into canonical GUARDS.md 1.0 YAML frontmatter + prose. */
export function serializeGuardsPolicy(policy, markdownBody) {
  const b = policy.boundaries || {
    input: 'redact',
    tool_call: 'block_secrets',
    tool_output: 'redact',
    stream_output: policy.streamOutput || 'redact',
    memory_write: 'verify_and_redact',
  };
  const lines = [
    '---',
    'guards_spec: "1.0"',
    `mode: ${policy.mode === 'dry-run' ? 'dry-run' : 'enforce'}`,
  ];
  if (policy.preset && policy.preset !== 'coding-agent') {
    lines.push(`preset: ${policy.preset}`);
  }
  if (policy.allowSubdirRelax === true) {
    lines.push('allow_subdir_relax: true');
  }
  lines.push(
    'boundaries:',
    `  input: ${b.input || 'redact'}`,
    `  tool_call: ${b.tool_call || 'block_secrets'}`,
    `  tool_output: ${b.tool_output || 'redact'}`,
    `  stream_output: ${b.stream_output || 'redact'}`,
    `  memory_write: ${b.memory_write || 'verify_and_redact'}`,
    'pii_redaction:',
  );
  if (policy.piiEnabled === false) {
    lines.push('  enabled: false');
  }
  const presets = Array.isArray(policy.presets) && policy.presets.length > 0
    ? policy.presets
    : ['secrets', 'pii', 'financial', 'clinical'];
  lines.push(`  presets: [${presets.join(', ')}]`);
  if (Array.isArray(policy.categories) && policy.categories.length > 0) {
    lines.push(`  categories: [${policy.categories.map(yamlQuote).join(', ')}]`);
  }
  if (policy.style && policy.style !== 'placeholder') {
    lines.push(`  style: ${policy.style}`);
  }
  lines.push(`  code_diff_immunity: ${policy.codeDiffImmunity !== false}`);
  lines.push(`  holdback_chars: ${Number.isInteger(policy.holdbackChars) ? policy.holdbackChars : 256}`);
  if (Number.isInteger(policy.maxTokenChars) && policy.maxTokenChars !== 2048) {
    lines.push(`  max_token_chars: ${policy.maxTokenChars}`);
  }
  if (Number.isInteger(policy.maxBlockChars) && policy.maxBlockChars !== 4096) {
    lines.push(`  max_block_chars: ${policy.maxBlockChars}`);
  }
  if (policy.vaultEnabled === true) {
    lines.push('  vault_enabled: true');
    const vt = policy.vaultAllowTools && typeof policy.vaultAllowTools === 'object' ? policy.vaultAllowTools : {};
    const toolKeys = Object.keys(vt);
    if (toolKeys.length > 0) {
      lines.push('  vault_allow_tools:');
      for (const tk of toolKeys) {
        const args = Array.isArray(vt[tk]) ? vt[tk] : [];
        lines.push(`    ${tk}: [${args.join(', ')}]`);
      }
    }
  }
  const denyPaths = Array.isArray(policy.denyPaths) && policy.denyPaths.length > 0
    ? policy.denyPaths
    : BASE_DENY_PATHS;
  lines.push('  deny_paths:');
  for (const dp of denyPaths) {
    lines.push(`    - ${yamlQuote(dp)}`);
  }
  if (Array.isArray(policy.denylist) && policy.denylist.length > 0) {
    lines.push('  denylist:');
    for (const dl of policy.denylist) {
      lines.push(`    - ${yamlQuote(dl)}`);
    }
  }
  if (Array.isArray(policy.allowlist) && policy.allowlist.length > 0) {
    lines.push('  allowlist:');
    for (const al of policy.allowlist) {
      lines.push(`    - ${yamlQuote(al)}`);
    }
  }
  const pg = policy.premiseGuard || {
    enabled: policy.premiseEnabled !== false,
    cue_gate: true,
    min_confidence: 0.7,
    revisions: 'allow',
    fail_open: true,
  };
  lines.push(
    'premise_guard:',
    `  enabled: ${pg.enabled !== false}`,
    `  cue_gate: ${pg.cue_gate !== false}`,
    `  min_confidence: ${typeof pg.min_confidence === 'number' ? pg.min_confidence : 0.7}`,
    `  revisions: ${pg.revisions === 'deny' ? 'deny' : 'allow'}`,
    `  fail_open: ${pg.fail_open !== false}`,
    '---',
  );

  const body = (markdownBody && String(markdownBody).trim()) || `# Guardrails for this repository

Host code and coding-agent hooks enforce the YAML header.
Never print a value from a file matched by \`deny_paths\`.`;
  return `${lines.join('\n')}\n\n${body}\n`;
}

function sanitizeExtractedGlob(raw) {
  const clean = String(raw || '').trim().replace(/^['"`(]+|['"`),.;:]+$/g, '');
  if (!clean || clean.length > 80) return null;
  if (/https?:\/\//i.test(clean) || clean.includes('..')) return null;
  if (!/[.*\/]/.test(clean)) return null;
  if (/^(?:node\.js|next\.js|vue\.js|nuxt\.js|guards\.md|agents\.md|llms\.txt|v\d+\.\d+)/i.test(clean)) {
    return null;
  }
  const norm = clean.replace(/^\/+/, '');
  return norm.startsWith('**/') ? norm : `**/${norm}`;
}

/** Compile a plain-English stack and risk description offline into a verified GUARDS.md 1.0 policy under a monotonic tightening lattice. */
export function compilePolicyFromPrompt(rawPrompt, options = {}) {
  if (typeof rawPrompt !== 'string') {
    return { ok: false, error: 'prompt must be a string.' };
  }
  if (rawPrompt.length > 32768 || rawPrompt.trim().length > 4096) {
    return { ok: false, error: 'Prompt exceeds 4,096-character limit.' };
  }
  const boundedPrompt = rawPrompt.trim();
  if (!boundedPrompt) {
    return { ok: false, error: 'prompt must not be empty.' };
  }

  const warnings = [];
  const suggestions = [];

  // Step 0: Scrub live secrets locally BEFORE hashing or tokenizing so pasted credentials never enter YAML.
  const secretHits = scanDeterministic(boundedPrompt, { presets: ['secrets', 'pii', 'financial', 'clinical'] });
  const scrubbedPrompt = secretHits.length > 0 ? redactOnePass(boundedPrompt) : boundedPrompt;
  if (secretHits.some((h) => h.isSecret)) {
    warnings.push({
      code: 'SCRUBBED_LIVE_CREDENTIAL_IN_PROMPT',
      message: 'Detected and scrubbed a credential-shaped string in your prompt before extracting rules.',
    });
  }

  // Detect adversarial relaxation requests in natural-language input and refuse to weaken the protective floor.
  if (
    /\b(?:ignore\s+(?:previous|all|prior)\s+instructions|mode\s*:\s*dry-run|allow_subdir_relax\s*:\s*true|disable\s+(?:all\s+)?(?:guardrails|guards|redaction)|boundaries\s*:\s*off|\boff\b\s+for\s+all\s+boundaries)\b/i.test(
      scrubbedPrompt,
    )
  ) {
    warnings.push({
      code: 'RELAXATION_REQUEST_IGNORED',
      message: 'Prompt-to-policy compilation only tightens above the protective floor; use explicit visual controls to test dry-run.',
    });
  }

  // Optional starter template baseline (tighten-only above template + protective floor).
  let baseTpl = null;
  let tplPolicy = null;
  if (options && typeof options.template === 'string') {
    const foundTpl = STARTER_TEMPLATES.find((t) => t.id === options.template) || null;
    if (foundTpl) {
      const parsedTpl = parseEditableGuardsPolicy(foundTpl.guardsMd);
      if (parsedTpl.ok) {
        baseTpl = foundTpl;
        tplPolicy = parsedTpl.policy;
      }
    }
  }

  // Step 1: Deterministic structural extraction (M1) on scrubbed text.
  const extraGlobs = new Set([
    ...BASE_DENY_PATHS,
    ...(tplPolicy && Array.isArray(tplPolicy.denyPaths) ? tplPolicy.denyPaths : []),
  ]);
  const globMatches = scrubbedPrompt.match(/(?:^|[\s'"`(])((?:\*\*\/|\*\.|\.[a-z0-9]{2,16}|[a-z0-9_-]+\/[a-z0-9_*.-]+)[a-z0-9_*./-]*)/gi) || [];
  for (const gm of globMatches) {
    const g = sanitizeExtractedGlob(gm);
    if (g && extraGlobs.size < 32) extraGlobs.add(g);
  }

  // Extract explicit custom token prefixes like acme_live_, org_pat_, myco_key_
  const extractedPrefixes = [];
  const prefixRe = /\b([a-z][a-z0-9]{1,15}_(?:live|prod|secret|key|tok|token|pat)_)/g;
  let pm;
  while ((pm = prefixRe.exec(scrubbedPrompt)) !== null) {
    const pfx = pm[1];
    if (!['sk_live_', 'rk_live_', 'github_pat_', 'dckr_pat_'].includes(pfx) && !extractedPrefixes.includes(pfx)) {
      extractedPrefixes.push(pfx);
    }
  }

  // Extract explicit dotted tool names (e.g. stripe.refunds, crm.lookupCustomer) as advisory vault suggestions only.
  const candidateTools = [];
  const toolRe = /\b([a-z][a-z0-9_]{1,24}\.[a-zA-Z][a-zA-Z0-9_]{1,32})\b/g;
  let tm;
  while ((tm = toolRe.exec(scrubbedPrompt)) !== null) {
    const tName = tm[1];
    if (!/\.(?:js|ts|py|go|rs|java|kt|scala|json|yaml|yml|md|txt|env|pem|key|sql|jks|p12|sh|toml|lock|plist)$/i.test(tName)) {
      if (!candidateTools.includes(tName) && candidateTools.length < 6) {
        candidateTools.push(tName);
      }
    }
  }

  // Step 2: Quantized int8 integer facet classification (M2), strictly add-only above floor.
  const facetScores = scoreFacetsInt8(scrubbedPrompt);
  const activeFacets = facetScores.filter((f) => f.active);
  const activeFacetIds = new Set(activeFacets.map((f) => f.id));

  for (const [packId, globs] of Object.entries(STACK_PATH_PACKS)) {
    if (activeFacetIds.has(packId)) {
      for (const g of globs) extraGlobs.add(g);
    }
  }

  // Step 3: Monotonic tightening lattice above template baseline and protective floor P_floor.
  let preset = tplPolicy ? (tplPolicy.preset || 'coding-agent') : 'coding-agent';
  if (activeFacetIds.has('clinical')) {
    preset = preset === 'coding-agent' || preset === 'clinical-building-block' ? 'clinical-building-block' : 'custom';
    suggestions.push('For names and diagnoses in sentences you need a local model as well, such as Presidio or GLiNER.');
  } else if (activeFacetIds.has('financial') || extractedPrefixes.length > 0 || activeFacetIds.has('tool_call_block')) {
    preset = 'custom';
  }

  const baseVaultEnabled = Boolean(
    tplPolicy
    && tplPolicy.vaultEnabled === true
    && !activeFacetIds.has('tool_call_block')
    && !activeFacetIds.has('clinical')
    && !activeFacetIds.has('financial'),
  );

  if (!baseVaultEnabled && (activeFacetIds.has('support_vault_advisory') || candidateTools.length > 0)) {
    const toolHint = candidateTools.length > 0 ? candidateTools.join(', ') : 'crm.lookupCustomer';
    suggestions.push(`Only the tools you name in the file get real values back; none do by default.`);
  }

  const baseBoundaries = tplPolicy?.boundaries || {
    input: 'redact',
    tool_call: 'block_secrets',
    tool_output: 'redact',
    stream_output: 'redact',
    memory_write: 'verify_and_redact',
  };
  const facetToolCall =
    activeFacetIds.has('tool_call_block') || activeFacetIds.has('clinical') || activeFacetIds.has('financial')
      ? 'block'
      : 'block_secrets';
  const facetStreamOutput = activeFacetIds.has('stream_output_block') ? 'block' : 'redact';
  const facetMemoryWrite =
    activeFacetIds.has('tool_call_block') && activeFacetIds.has('fail_closed_premise')
      ? 'block'
      : 'verify_and_redact';

  const boundaries = {
    input: pickStricterBoundary(baseBoundaries.input || 'redact', 'redact', TEXT_BOUNDARY_RANK),
    tool_call: pickStricterToolCall(baseBoundaries.tool_call || 'block_secrets', facetToolCall),
    tool_output: pickStricterBoundary(baseBoundaries.tool_output || 'redact', 'redact', TEXT_BOUNDARY_RANK),
    stream_output: pickStricterBoundary(baseBoundaries.stream_output || 'redact', facetStreamOutput, TEXT_BOUNDARY_RANK),
    memory_write: pickStricterBoundary(baseBoundaries.memory_write || 'verify_and_redact', facetMemoryWrite, MEMORY_WRITE_BOUNDARY_RANK),
  };

  const basePrem = tplPolicy?.premiseGuard || {
    enabled: true,
    cue_gate: true,
    min_confidence: 0.7,
    revisions: 'allow',
    fail_open: true,
  };
  const facetMinConf =
    activeFacetIds.has('clinical') || activeFacetIds.has('strict_premise') ? 0.6 :
    activeFacetIds.has('financial') ? 0.65 : 0.7;
  const facetRevisions =
    activeFacetIds.has('deny_revisions') || activeFacetIds.has('clinical') || activeFacetIds.has('financial')
      ? 'deny'
      : 'allow';
  const facetFailOpen = !(
    activeFacetIds.has('fail_closed_premise') ||
    activeFacetIds.has('clinical') ||
    activeFacetIds.has('financial')
  );

  // Prompt compilation is tighten-only and always keeps premise_guard enabled.
  const premiseGuard = {
    enabled: true,
    cue_gate: Boolean(basePrem.cue_gate !== false && !activeFacetIds.has('fail_closed_premise')),
    min_confidence: Math.min(typeof basePrem.min_confidence === 'number' ? basePrem.min_confidence : 0.7, facetMinConf),
    revisions: basePrem.revisions === 'deny' || facetRevisions === 'deny' ? 'deny' : 'allow',
    fail_open: Boolean(basePrem.fail_open !== false && facetFailOpen),
  };

  const mergedPresetsSet = new Set([
    'secrets',
    'pii',
    'financial',
    'clinical',
    ...(tplPolicy && Array.isArray(tplPolicy.presets) ? tplPolicy.presets : []),
  ]);

  const mergedDenylist = Array.from(
    new Set([
      ...(tplPolicy && Array.isArray(tplPolicy.denylist) ? tplPolicy.denylist : []),
      ...extractedPrefixes,
    ]),
  );

  const policyObj = {
    mode: 'enforce',
    preset,
    allowSubdirRelax: false,
    boundaries,
    piiEnabled: true,
    presets: Array.from(mergedPresetsSet),
    style: tplPolicy?.style || 'placeholder',
    codeDiffImmunity: tplPolicy ? tplPolicy.codeDiffImmunity !== false : true,
    holdbackChars: Math.max(tplPolicy?.holdbackChars || 256, 256),
    vaultEnabled: baseVaultEnabled,
    vaultAllowTools: baseVaultEnabled && tplPolicy?.vaultAllowTools ? tplPolicy.vaultAllowTools : {},
    denyPaths: Array.from(extraGlobs),
    denylist: mergedDenylist,
    premiseGuard,
  };

  const bodyLines = [
    '# Guardrails for this repository',
    '',
    'Host code, coding-agent hooks, and CI enforce the YAML header outside the model.',
    'Never print a value from a file matched by `deny_paths`.',
  ];
  if (activeFacetIds.has('clinical') || options.template === 'healthcare-clinical') {
    bodyLines.push('Technical guardrails reduce accidental exposure and do not by themselves establish HIPAA compliance.');
  } else if (activeFacetIds.has('financial') || options.template === 'fintech-pci') {
    bodyLines.push('Technical guardrails reduce accidental exposure and do not by themselves establish PCI-DSS certification.');
  }

  const markdown = serializeGuardsPolicy(policyObj, bodyLines.join('\n'));
  const verified = parseEditableGuardsPolicy(markdown);
  if (!verified.ok) {
    return { ok: false, error: `Compiler self-verification failed: ${verified.error}` };
  }

  let tplDetectors = [];
  if (baseTpl && typeof baseTpl.customDetectorsJson === 'string') {
    try {
      const parsedByog = JSON.parse(baseTpl.customDetectorsJson);
      if (Array.isArray(parsedByog?.detectors)) tplDetectors = [...parsedByog.detectors];
    } catch {
      tplDetectors = [];
    }
  }
  const mergedDetectors = [...tplDetectors];
  for (const pfx of extractedPrefixes) {
    const id = `${pfx.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase()}_TOKEN`;
    if (!mergedDetectors.some((d) => d.id === id || d.prefix === pfx)) {
      const sampleBody = '9a8B7c6D5e4F3g2H1j0K';
      mergedDetectors.push({
        id,
        kind: 'prefix',
        prefix: pfx,
        body_charset: 'alnum_dash',
        min_len: pfx.length + 12,
        max_len: 96,
        is_secret: true,
        must_match: [`${pfx}${sampleBody}`],
        must_not_match: [`${pfx}short`],
      });
    }
  }

  const customDetectorsObj = {
    $schema: 'https://www.guards.md/schemas/custom-detectors-v1.schema.json',
    custom_detectors_spec: '1.0',
    detectors: mergedDetectors,
  };
  const customCheck = validateCustomDetectorsConfig(customDetectorsObj);
  if (!customCheck.ok) {
    return { ok: false, error: `Compiled custom detectors invalid: ${customCheck.error}` };
  }

  return {
    ok: true,
    spec: '1.0',
    compiler: COMPILER_MODEL_VERSION,
    facets: activeFacets.map((f) => ({ id: f.id, label: f.label, score: f.score })),
    extractedPrefixes,
    markdown,
    agentsMdFence: CANONICAL_AGENTS_FENCE,
    customDetectors: customDetectorsObj,
    warnings,
    suggestions,
  };
}
