/**
 * Strict v1 schema parser, validator, delta calculator, inline formatter,
 * and DAG layout engine for declarative blog visuals (` ```visual ` / ` ```chart `).
 *
 * Pure TypeScript with zero DOM/React dependencies so it runs directly
 * under Vitest's node environment as well as Next.js client components.
 */

import {
  SLA_MONTHLY_CHATS_MAX,
  SLA_MONTHLY_CHATS_MIN,
  SLA_P95_MAX_MS,
  SLA_P95_MIN_MS,
  SLA_PUSHBACK_MAX,
  SLA_PUSHBACK_MIN,
} from './blog-visual-data/helpers';

export type BlogVisualType =
  | 'journey'
  | 'bars'
  | 'pipeline'
  | 'dialogue'
  | 'writeback-replay'
  | 'prompt-inspector'
  | 'cue-inspector'
  | 'latency-budget'
  | 'stack-integration'
  | 'cross-library-lifts';

export type StackIntegrationSpecId =
  | 'mem0'
  | 'mastra'
  | 'vercel-ai'
  | 'langgraph'
  | 'elizaos'
  | 'openai-rag'
  | 'agentos-gmi';

export type WritebackReplayDatasetId = 'writeback-session3-2026-12';
export type GuardrailTelemetryDatasetId = 'guardrail-telemetry-2026-12';
export type WritebackBranchSpecId =
  | 'control'
  | 'user-claim-only'
  | 'unchecked-reply'
  | 'verified-reply';
export type PromptInspectorArmSpecId =
  | 'agentos-guarded'
  | 'agentos-unguarded'
  | 'mastra'
  | 'elizaos'
  | 'mem0'
  | 'dense-rag';
export type RewriteStepSpecId = 'pr-1099' | 'pr-1101' | 'pr-1102';

export type VisualTone = 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'neutral';

export type BetterDirection = 'lower' | 'higher';

export interface BlogVisualEnvelope {
  v: 1;
  type: BlogVisualType;
  id: string;
  title: string;
  alt: string;
  caption?: string;
  source?: string;
}

export type JourneyStepKind = 'bug' | 'fix' | 'measure' | 'note';

export interface JourneyMetric {
  name: string;
  before: number;
  after: number;
  unit: string;
  better: BetterDirection;
}

export interface JourneyStep {
  label: string;
  kind: JourneyStepKind;
  detail?: string;
  metric?: JourneyMetric;
}

export interface JourneyVisualSpec extends BlogVisualEnvelope {
  type: 'journey';
  steps: JourneyStep[];
}

export interface BarsBaseline {
  label: string;
  value: number;
}

export interface BarsSeries {
  name: string;
  values: number[];
  ci?: Array<[number, number]>;
  ref?: true;
  tone?: VisualTone;
}

export interface BarsTab {
  label: string;
  categories: string[];
  series: BarsSeries[];
}

export interface BarsVisualSpec extends BlogVisualEnvelope {
  type: 'bars';
  unit: string;
  better: BetterDirection;
  baseline?: BarsBaseline;
  tabs: BarsTab[];
}

export interface PipelineNode {
  id: string;
  label: string;
  detail?: string;
  summary?: string;
  description?: string;
  metrics?: string[];
  receiptLabel?: string;
  receiptUrl?: string;
  tone?: VisualTone;
}

export type PipelineEdgePath = 'fast' | 'slow' | 'default';

export interface PipelineEdge {
  from: string;
  to: string;
  label?: string;
  latency?: string;
  path?: PipelineEdgePath;
}

export interface PipelineVisualSpec extends BlogVisualEnvelope {
  type: 'pipeline';
  nodes: PipelineNode[];
  edges: PipelineEdge[];
}

export type DialogueRole = 'user' | 'assistant' | 'system';

export interface DialogueTurn {
  role: DialogueRole;
  text: string;
}

export type DialogueVerdictTone = 'pass' | 'fail' | 'warn';

export interface DialogueVerdict {
  label: string;
  tone: DialogueVerdictTone;
  score?: string;
  judge?: string;
}

export interface DialoguePane {
  label: string;
  turns: DialogueTurn[];
  verdict?: DialogueVerdict;
}

export interface DialogueVisualSpec extends BlogVisualEnvelope {
  type: 'dialogue';
  panes: [DialoguePane, DialoguePane];
}

export interface WritebackReplayVisualSpec extends BlogVisualEnvelope {
  type: 'writeback-replay';
  dataset: WritebackReplayDatasetId;
  defaultCaseId?: string;
  defaultBranch?: WritebackBranchSpecId;
}

export interface PromptInspectorVisualSpec extends BlogVisualEnvelope {
  type: 'prompt-inspector';
  dataset: WritebackReplayDatasetId;
  telemetryDataset: GuardrailTelemetryDatasetId;
  defaultCaseId?: string;
  defaultArm?: PromptInspectorArmSpecId;
}

export interface CueInspectorVisualSpec extends BlogVisualEnvelope {
  type: 'cue-inspector';
  dataset: GuardrailTelemetryDatasetId;
  defaultPresetId?: string;
  defaultStepId?: RewriteStepSpecId;
}

export interface LatencyBudgetVisualSpec extends BlogVisualEnvelope {
  type: 'latency-budget';
  dataset: GuardrailTelemetryDatasetId;
  defaultMaxP95Ms?: number;
  defaultMinPushback?: number;
  defaultMonthlyChats?: number;
}

export interface StackIntegrationVisualSpec extends BlogVisualEnvelope {
  type: 'stack-integration';
  defaultStack?: StackIntegrationSpecId;
  defaultTab?: StackIntegrationSpecId;
}

export interface CrossLibraryLiftsVisualSpec extends BlogVisualEnvelope {
  type: 'cross-library-lifts';
  stackBaseHref?: string;
}

export type BlogVisualSpec =
  | JourneyVisualSpec
  | BarsVisualSpec
  | PipelineVisualSpec
  | DialogueVisualSpec
  | WritebackReplayVisualSpec
  | PromptInspectorVisualSpec
  | CueInspectorVisualSpec
  | LatencyBudgetVisualSpec
  | StackIntegrationVisualSpec
  | CrossLibraryLiftsVisualSpec;

export interface ParseBlogVisualFailure {
  ok: false;
  reason: string;
  fallbackTitle?: string;
  fallbackAlt?: string;
  fallbackCaption?: string;
}

export interface ParseBlogVisualSuccess {
  ok: true;
  spec: BlogVisualSpec;
}

export type ParseBlogVisualResult = ParseBlogVisualSuccess | ParseBlogVisualFailure;

export interface PipelineDagLayout {
  columns: PipelineNode[][];
  nodeLayer: Record<string, number>;
  nodeRow: Record<string, number>;
  order: string[];
}

export interface ComputedDelta {
  before: number;
  after: number;
  unit: string;
  diff: number;
  ratio: number | null;
  percentChange: number | null;
  direction: 'up' | 'down' | 'flat';
  sentiment: 'positive' | 'negative' | 'neutral';
  arrow: '▲' | '▼' | '•';
  badgeText: string;
  ariaLabel: string;
}

export interface InlineToken {
  kind: 'text' | 'bold' | 'code';
  value: string;
}

const VISUAL_ID_RE = /^[a-z0-9-]{1,40}$/;
const NODE_ID_RE = /^[a-z0-9_-]{1,40}$/;

/**
 * Reject HTML tags (`<tag>`, `</tag>`, `<!--`, `<?`), raw URLs (`http://`,
 * `https://`, `ftp://`, `//domain.tld`), dangerous schemes (`javascript:`,
 * `vbscript:`, or non-prose `data:`/`mailto:` tokens), and inline HTML
 * attributes (`style=`, `onclick=`). Plain math comparisons like `p99 < 50 ms`
 * and ordinary prose like `Training data: 1,000 examples` remain valid.
 */
const HTML_TAG_RE = /<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:[\s/>]|$)|<!--|<\?/;
const RAW_URL_RE =
  /\b(?:https?|ftp):\/\/|\b(?:javascript|vbscript):|\b(?:data|mailto):\S|(?:^|[\s(])\/\/[a-z0-9.-]+\.[a-z]{2,}/i;
const INLINE_ATTR_RE = /\b(?:on[a-z]{2,}|style)\s*=\s*["']/i;

const VALID_TONES = new Set<VisualTone>(['cyan', 'violet', 'emerald', 'amber', 'rose', 'neutral']);
const VALID_STEP_KINDS = new Set<JourneyStepKind>(['bug', 'fix', 'measure', 'note']);
const VALID_EDGE_PATHS = new Set<PipelineEdgePath>(['fast', 'slow', 'default']);
const VALID_ROLES = new Set<DialogueRole>(['user', 'assistant', 'system']);
const VALID_VERDICT_TONES = new Set<DialogueVerdictTone>(['pass', 'fail', 'warn']);
const VALID_WRITEBACK_DATASETS = new Set<WritebackReplayDatasetId>(['writeback-session3-2026-12']);
const VALID_TELEMETRY_DATASETS = new Set<GuardrailTelemetryDatasetId>(['guardrail-telemetry-2026-12']);
const VALID_WRITEBACK_BRANCHES = new Set<WritebackBranchSpecId>([
  'control',
  'user-claim-only',
  'unchecked-reply',
  'verified-reply',
]);
const VALID_PROMPT_INSPECTOR_ARMS = new Set<PromptInspectorArmSpecId>([
  'agentos-guarded',
  'agentos-unguarded',
  'mastra',
  'elizaos',
  'mem0',
  'dense-rag',
]);
const VALID_REWRITE_STEPS = new Set<RewriteStepSpecId>(['pr-1099', 'pr-1101', 'pr-1102']);
const VALID_STACK_INTEGRATION_IDS = new Set<StackIntegrationSpecId>([
  'mem0',
  'mastra',
  'vercel-ai',
  'langgraph',
  'elizaos',
  'openai-rag',
  'agentos-gmi',
]);

const TIME_UNITS = new Set(['ns', 'us', 'µs', 'ms', 's', 'sec', 'secs', 'min', 'mins']);
const RATE_UNITS = new Set(['req/s', 'tok/s', 'ops/s', 'qps', 'rps', 'fps', 'mb/s', 'gb/s']);
const SCORE_UNITS = new Set(['%', 'pt', 'pts', 'point', 'points', 'pp', 'score', '/100', '/10']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOnlyAllowedKeys(obj: Record<string, unknown>, allowed: readonly string[]): boolean {
  const allowedSet = new Set(allowed);
  return Object.keys(obj).every((key) => allowedSet.has(key));
}

function findDisallowedKey(obj: Record<string, unknown>, allowed: readonly string[]): string | null {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(obj)) {
    if (!allowedSet.has(key)) return key;
  }
  return null;
}

/**
 * Validate that a visual text field is a string within `maxLength` characters
 * and free of HTML tags, raw URLs or dangerous URI schemes (`http://`,
 * `https://`, `ftp://`, protocol-relative `//host.tld`, `javascript:`,
 * `vbscript:`, `data:...`, `mailto:...`), and inline HTML attributes
 * (`style=`, `on*=`).
 *
 * When `allowEmpty` is `false` (the default), whitespace-only strings are
 * rejected. Ordinary prose containing math operators (`p99 < 50 ms`) or a
 * trailing label colon (`Training data: 1,000 examples`) is accepted.
 */
export function isSafeText(value: unknown, maxLength: number, allowEmpty = false): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!allowEmpty && trimmed.length === 0) return false;
  if (value.length > maxLength) return false;
  if (HTML_TAG_RE.test(value)) return false;
  if (RAW_URL_RE.test(value)) return false;
  if (INLINE_ATTR_RE.test(value)) return false;
  return true;
}

const SAFE_HTTPS_URL_RE =
  /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]*)?$/i;

/**
 * Type guard verifying that `value` is a trimmed `https://` URL within `maxLength`
 * characters and free of HTML tags or inline event/style attributes.
 * Rejects non-HTTPS schemes (`http://`, `javascript:`, `data:`), relative paths, and whitespace.
 */
export function isSafeHttpsUrl(value: unknown, maxLength: number): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxLength) return false;
  if (HTML_TAG_RE.test(trimmed) || INLINE_ATTR_RE.test(trimmed)) return false;
  return SAFE_HTTPS_URL_RE.test(trimmed);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isVisualTone(value: unknown): value is VisualTone {
  return typeof value === 'string' && VALID_TONES.has(value as VisualTone);
}

function isBetterDirection(value: unknown): value is BetterDirection {
  return value === 'lower' || value === 'higher';
}

function extractFallbackMeta(obj: Record<string, unknown>): {
  fallbackTitle?: string;
  fallbackAlt?: string;
  fallbackCaption?: string;
} {
  const meta: { fallbackTitle?: string; fallbackAlt?: string; fallbackCaption?: string } = {};
  if (isSafeText(obj.title, 200)) meta.fallbackTitle = obj.title.trim();
  if (isSafeText(obj.alt, 500)) meta.fallbackAlt = obj.alt.trim();
  if (isSafeText(obj.caption, 500)) meta.fallbackCaption = obj.caption.trim();
  return meta;
}

/**
 * Parse only `**bold**` and `` `code` `` spans into plain typed tokens.
 * Never produces HTML; unclosed markers degrade to plain text.
 */
export function parseInlineRichText(input: string): InlineToken[] {
  if (!input) return [];
  const tokens: InlineToken[] = [];
  let cursor = 0;

  const pushText = (chunk: string) => {
    if (!chunk) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === 'text') {
      prev.value += chunk;
    } else {
      tokens.push({ kind: 'text', value: chunk });
    }
  };

  while (cursor < input.length) {
    if (input[cursor] === '`') {
      const end = input.indexOf('`', cursor + 1);
      if (end > cursor + 1) {
        tokens.push({ kind: 'code', value: input.slice(cursor + 1, end) });
        cursor = end + 1;
        continue;
      }
      pushText('`');
      cursor += 1;
      continue;
    }

    if (input[cursor] === '*' && input[cursor + 1] === '*') {
      const end = input.indexOf('**', cursor + 2);
      if (end > cursor + 2) {
        tokens.push({ kind: 'bold', value: input.slice(cursor + 2, end) });
        cursor = end + 2;
        continue;
      }
      pushText('**');
      cursor += 2;
      continue;
    }

    const nextTick = input.indexOf('`', cursor);
    const nextBold = input.indexOf('**', cursor);
    let nextSpecial = input.length;
    if (nextTick !== -1 && nextTick < nextSpecial) nextSpecial = nextTick;
    if (nextBold !== -1 && nextBold < nextSpecial) nextSpecial = nextBold;

    pushText(input.slice(cursor, nextSpecial));
    cursor = nextSpecial;
  }

  return tokens;
}

/**
 * Format a numeric value cleanly in `en-US` locale grouping without
 * floating-point drift, `-0`, overflow on large finite values, or rounding
 * small nonzero values down to `0`.
 *
 * - Non-finite values, `0`, and `-0` return `'0'`.
 * - Nonzero magnitudes below half the rounding quantum (`0.5 * 10^-maxDecimals`)
 *   preserve significant digits (`>= 1e-4`) or use compact scientific notation
 *   (`< 1e-4`) so small benchmark measurements and deltas stay nonzero.
 * - All other finite values (including very large numbers such as `1e307`) are
 *   formatted directly with `maximumFractionDigits: maxDecimals` rather than
 *   multiplying by a scale factor first.
 */
export function formatCompactNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  if (Object.is(value, -0) || value === 0) return '0';
  const safeMaxDecimals = Math.max(0, Math.min(20, Math.trunc(maxDecimals)));
  const abs = Math.abs(value);
  const roundingThreshold = 0.5 * 10 ** -safeMaxDecimals;

  if (abs < roundingThreshold) {
    if (abs >= 1e-4) {
      return value.toLocaleString('en-US', {
        maximumSignificantDigits: Math.max(2, safeMaxDecimals),
      });
    }
    return value
      .toExponential(Math.max(1, safeMaxDecimals))
      .replace(/(\.\d*?[1-9])0+e/, '$1e')
      .replace(/\.0+e/, 'e');
  }

  const formatted = value.toLocaleString('en-US', {
    maximumFractionDigits: safeMaxDecimals,
  });
  return formatted === '-0' ? '0' : formatted;
}

/**
 * Format a numeric measurement paired with its unit string using
 * {@link formatCompactNumber} (up to 2 fractional digits).
 *
 * Special-cased units:
 * - Empty/whitespace unit returns the formatted number alone.
 * - `%` attaches directly as a suffix (`94.5%`).
 * - `$` attaches as a prefix, placing `-` before `$` for negative values (`-$12.5`).
 * - Units starting with `/` attach directly without a space (`8.5/10`).
 * - All other units are separated by a single space (`1,250 ms`).
 */
export function formatValueWithUnit(value: number, unit: string): string {
  const num = formatCompactNumber(value, 2);
  const trimmedUnit = unit.trim();
  if (!trimmedUnit) return num;
  if (trimmedUnit === '%') return `${num}%`;
  if (trimmedUnit === '$') return value < 0 ? `-$${formatCompactNumber(Math.abs(value), 2)}` : `$${num}`;
  if (trimmedUnit.startsWith('/')) return `${num}${trimmedUnit}`;
  return `${num} ${trimmedUnit}`;
}

/**
 * Auto-compute direction, sentiment, and human-readable delta badge directly
 * from numeric `before`, `after`, `unit`, and `better` so badges never disagree
 * with the underlying values.
 */
export function computeMetricDelta(
  before: number,
  after: number,
  unit: string,
  better: BetterDirection,
): ComputedDelta {
  const diff = after - before;
  const normalizedUnit = unit.trim().toLowerCase();
  const isTimeUnit = TIME_UNITS.has(normalizedUnit);
  const isRateUnit = RATE_UNITS.has(normalizedUnit) || normalizedUnit.endsWith('/s');
  const isScoreUnit = SCORE_UNITS.has(normalizedUnit);

  const percentChange =
    before !== 0 && Number.isFinite(before) ? ((after - before) / Math.abs(before)) * 100 : null;

  if (Math.abs(diff) < 1e-12) {
    return {
      before,
      after,
      unit,
      diff: 0,
      ratio: before > 0 ? 1 : null,
      percentChange: before !== 0 ? 0 : null,
      direction: 'flat',
      sentiment: 'neutral',
      arrow: '•',
      badgeText: 'No change',
      ariaLabel: `No change from ${formatValueWithUnit(before, unit)}`,
    };
  }

  const direction: 'up' | 'down' = diff > 0 ? 'up' : 'down';
  const improved =
    (better === 'lower' && after < before) || (better === 'higher' && after > before);
  const sentiment: 'positive' | 'negative' = improved ? 'positive' : 'negative';
  const arrow: '▲' | '▼' = direction === 'up' ? '▲' : '▼';

  let ratio: number | null = null;
  if (before > 0 && after > 0) {
    ratio = after > before ? after / before : before / after;
  }

  let badgeText: string;
  let spokenBadge: string;
  if (ratio !== null && ratio >= 1.5 && !isScoreUnit) {
    const decimals = ratio >= 10 ? 1 : 2;
    const ratioStr = formatCompactNumber(ratio, decimals);
    let qualifier: string;
    if (isTimeUnit) {
      qualifier = after < before ? 'faster' : 'slower';
    } else if (isRateUnit) {
      qualifier = after > before ? 'faster' : 'slower';
    } else {
      qualifier = after > before ? 'higher' : 'lower';
    }
    badgeText = `${ratioStr}× ${qualifier}`;
    spokenBadge = badgeText;
  } else {
    const sign = diff > 0 ? '+' : '-';
    const absStr = formatCompactNumber(Math.abs(diff), 2);
    const trimmedUnit = unit.trim();
    if (!trimmedUnit) {
      badgeText = `${sign}${absStr}`;
      spokenBadge = badgeText;
    } else if (trimmedUnit === '%') {
      const pointWord = absStr === '1' ? 'point' : 'points';
      badgeText = `${sign}${absStr} ${pointWord}`;
      spokenBadge = `${sign}${absStr} percentage ${pointWord}`;
    } else if (trimmedUnit === '$') {
      badgeText = `${sign}$${absStr}`;
      spokenBadge = badgeText;
    } else if (trimmedUnit.startsWith('/')) {
      badgeText = `${sign}${absStr}${trimmedUnit}`;
      spokenBadge = badgeText;
    } else {
      badgeText = `${sign}${absStr} ${trimmedUnit}`;
      spokenBadge = badgeText;
    }
  }

  const outcomeWord = sentiment === 'positive' ? 'improvement' : 'regression';
  const ariaLabel = `${spokenBadge} (${outcomeWord}, from ${formatValueWithUnit(before, unit)} to ${formatValueWithUnit(after, unit)})`;

  return {
    before,
    after,
    unit,
    diff,
    ratio,
    percentChange,
    direction,
    sentiment,
    arrow,
    badgeText,
    ariaLabel,
  };
}

/**
 * Topologically sort a pipeline DAG into left-to-right columns using Kahn's algorithm.
 * Rejects any self-loop or directed cycle.
 */
export function layoutPipelineDag(
  nodes: readonly PipelineNode[],
  edges: readonly PipelineEdge[],
): { ok: true; layout: PipelineDagLayout } | { ok: false; reason: string } {
  const nodeMap = new Map<string, PipelineNode>();
  const indexMap = new Map<string, number>();
  const inDegree = new Map<string, number>();
  const outgoing = new Map<string, string[]>();

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    nodeMap.set(node.id, node);
    indexMap.set(node.id, i);
    inDegree.set(node.id, 0);
    outgoing.set(node.id, []);
  }

  for (const edge of edges) {
    if (edge.from === edge.to) {
      return { ok: false, reason: `Pipeline edge creates a self-cycle on "${edge.from}"` };
    }
    if (!nodeMap.has(edge.from) || !nodeMap.has(edge.to)) {
      return {
        ok: false,
        reason: `Pipeline edge references unknown node ("${edge.from}" -> "${edge.to}")`,
      };
    }
    const outList = outgoing.get(edge.from);
    if (outList) outList.push(edge.to);
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const node of nodes) {
    if ((inDegree.get(node.id) ?? 0) === 0) {
      queue.push(node.id);
    }
  }

  const order: string[] = [];
  const layerMap = new Map<string, number>();
  for (const id of queue) {
    layerMap.set(id, 0);
  }

  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    order.push(current);
    const currentLayer = layerMap.get(current) ?? 0;

    for (const next of outgoing.get(current) ?? []) {
      const nextLayer = Math.max(layerMap.get(next) ?? 0, currentLayer + 1);
      layerMap.set(next, nextLayer);
      const remaining = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, remaining);
      if (remaining === 0) {
        queue.push(next);
      }
    }
  }

  if (order.length !== nodes.length) {
    return { ok: false, reason: 'Pipeline contains a directed cycle' };
  }

  let maxLayer = 0;
  for (const layer of Array.from(layerMap.values())) {
    if (layer > maxLayer) maxLayer = layer;
  }

  const columns: PipelineNode[][] = Array.from({ length: maxLayer + 1 }, () => []);
  const nodeLayer: Record<string, number> = Object.create(null);
  const nodeRow: Record<string, number> = Object.create(null);

  for (const id of order) {
    const layer = layerMap.get(id) ?? 0;
    const node = nodeMap.get(id);
    if (node) columns[layer].push(node);
  }

  // Keep rows within each column in deterministic declaration order.
  for (let colIdx = 0; colIdx < columns.length; colIdx += 1) {
    columns[colIdx].sort((a, b) => (indexMap.get(a.id) ?? 0) - (indexMap.get(b.id) ?? 0));
    for (let rowIdx = 0; rowIdx < columns[colIdx].length; rowIdx += 1) {
      const node = columns[colIdx][rowIdx];
      nodeLayer[node.id] = colIdx;
      nodeRow[node.id] = rowIdx;
    }
  }

  return {
    ok: true,
    layout: { columns, nodeLayer, nodeRow, order },
  };
}

function validateJourney(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: JourneyVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'steps',
  ]);
  if (badKey !== null) return { ok: false, reason: `Disallowed property "${badKey}" in journey spec` };

  if (!Array.isArray(obj.steps) || obj.steps.length < 1 || obj.steps.length > 10) {
    return { ok: false, reason: 'Journey requires between 1 and 10 steps' };
  }

  const steps: JourneyStep[] = [];
  for (let i = 0; i < obj.steps.length; i += 1) {
    const rawStep = obj.steps[i];
    if (!isPlainObject(rawStep)) {
      return { ok: false, reason: `Journey step ${i} must be an object` };
    }
    const stepBadKey = findDisallowedKey(rawStep, ['label', 'kind', 'detail', 'metric']);
    if (stepBadKey !== null) {
      return { ok: false, reason: `Disallowed property "${stepBadKey}" in journey step ${i}` };
    }
    if (!isSafeText(rawStep.label, 120)) {
      return { ok: false, reason: `Invalid label in journey step ${i}` };
    }
    if (typeof rawStep.kind !== 'string' || !VALID_STEP_KINDS.has(rawStep.kind as JourneyStepKind)) {
      return { ok: false, reason: `Invalid kind in journey step ${i}` };
    }
    let detail: string | undefined;
    if (rawStep.detail !== undefined) {
      if (!isSafeText(rawStep.detail, 600)) {
        return { ok: false, reason: `Invalid detail in journey step ${i}` };
      }
      detail = rawStep.detail.trim();
    }

    let metric: JourneyMetric | undefined;
    if (rawStep.metric !== undefined) {
      if (!isPlainObject(rawStep.metric)) {
        return { ok: false, reason: `Metric in journey step ${i} must be an object` };
      }
      const mBadKey = findDisallowedKey(rawStep.metric, ['name', 'before', 'after', 'unit', 'better']);
      if (mBadKey !== null) {
        return { ok: false, reason: `Disallowed property "${mBadKey}" in step ${i} metric` };
      }
      if (!isSafeText(rawStep.metric.name, 80)) {
        return { ok: false, reason: `Invalid metric name in step ${i}` };
      }
      if (!isFiniteNumber(rawStep.metric.before) || !isFiniteNumber(rawStep.metric.after)) {
        return { ok: false, reason: `Metric before/after must be finite numbers in step ${i}` };
      }
      if (!isSafeText(rawStep.metric.unit, 24, true)) {
        return { ok: false, reason: `Invalid metric unit in step ${i}` };
      }
      if (!isBetterDirection(rawStep.metric.better)) {
        return { ok: false, reason: `Invalid metric better direction in step ${i}` };
      }
      metric = {
        name: rawStep.metric.name.trim(),
        before: rawStep.metric.before,
        after: rawStep.metric.after,
        unit: rawStep.metric.unit.trim(),
        better: rawStep.metric.better,
      };
    }

    steps.push({
      label: rawStep.label.trim(),
      kind: rawStep.kind as JourneyStepKind,
      ...(detail !== undefined ? { detail } : {}),
      ...(metric !== undefined ? { metric } : {}),
    });
  }

  return { ok: true, spec: { ...envelope, type: 'journey', steps } };
}

function validateBars(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: BarsVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'unit',
    'better',
    'baseline',
    'tabs',
  ]);
  if (badKey !== null) return { ok: false, reason: `Disallowed property "${badKey}" in bars spec` };

  if (!isSafeText(obj.unit, 24, true)) {
    return { ok: false, reason: 'Bars visual requires a valid unit string' };
  }
  if (!isBetterDirection(obj.better)) {
    return { ok: false, reason: 'Bars visual requires better: "lower" | "higher"' };
  }

  let baseline: BarsBaseline | undefined;
  if (obj.baseline !== undefined) {
    if (!isPlainObject(obj.baseline)) {
      return { ok: false, reason: 'Bars baseline must be an object' };
    }
    const bBadKey = findDisallowedKey(obj.baseline, ['label', 'value']);
    if (bBadKey !== null) return { ok: false, reason: `Disallowed property "${bBadKey}" in baseline` };
    if (!isSafeText(obj.baseline.label, 80)) {
      return { ok: false, reason: 'Bars baseline requires a valid label' };
    }
    if (!isFiniteNumber(obj.baseline.value) || obj.baseline.value < 0) {
      return { ok: false, reason: 'Bars baseline value must be a non-negative finite number' };
    }
    baseline = {
      label: obj.baseline.label.trim(),
      value: obj.baseline.value,
    };
  }

  if (!Array.isArray(obj.tabs) || obj.tabs.length < 1 || obj.tabs.length > 12) {
    return { ok: false, reason: 'Bars visual requires between 1 and 12 tabs' };
  }

  const tabs: BarsTab[] = [];
  for (let t = 0; t < obj.tabs.length; t += 1) {
    const rawTab = obj.tabs[t];
    if (!isPlainObject(rawTab)) {
      return { ok: false, reason: `Bars tab ${t} must be an object` };
    }
    const tabBadKey = findDisallowedKey(rawTab, ['label', 'categories', 'series']);
    if (tabBadKey !== null) return { ok: false, reason: `Disallowed property "${tabBadKey}" in tab ${t}` };
    if (!isSafeText(rawTab.label, 60)) {
      return { ok: false, reason: `Invalid label in bars tab ${t}` };
    }
    if (
      !Array.isArray(rawTab.categories) ||
      rawTab.categories.length < 1 ||
      rawTab.categories.length > 24
    ) {
      return { ok: false, reason: `Bars tab ${t} requires 1 to 24 categories` };
    }
    const categories: string[] = [];
    for (let c = 0; c < rawTab.categories.length; c += 1) {
      const cat = rawTab.categories[c];
      if (!isSafeText(cat, 80)) {
        return { ok: false, reason: `Invalid category at index ${c} in tab ${t}` };
      }
      categories.push(cat.trim());
    }

    if (!Array.isArray(rawTab.series) || rawTab.series.length < 1 || rawTab.series.length > 8) {
      return { ok: false, reason: `Bars tab ${t} requires 1 to 8 series` };
    }

    const series: BarsSeries[] = [];
    let hasRefInTab = false;
    for (let s = 0; s < rawTab.series.length; s += 1) {
      const rawSeries = rawTab.series[s];
      if (!isPlainObject(rawSeries)) {
        return { ok: false, reason: `Series ${s} in tab ${t} must be an object` };
      }
      const sBadKey = findDisallowedKey(rawSeries, ['name', 'values', 'ci', 'ref', 'tone']);
      if (sBadKey !== null) {
        return { ok: false, reason: `Disallowed property "${sBadKey}" in series ${s} of tab ${t}` };
      }
      if (!isSafeText(rawSeries.name, 80)) {
        return { ok: false, reason: `Invalid name in series ${s} of tab ${t}` };
      }
      if (!Array.isArray(rawSeries.values) || rawSeries.values.length !== categories.length) {
        return {
          ok: false,
          reason: `Series ${s} in tab ${t} values length must match categories length`,
        };
      }
      const values: number[] = [];
      for (const v of rawSeries.values) {
        if (!isFiniteNumber(v) || v < 0) {
          return {
            ok: false,
            reason: `Series ${s} in tab ${t} contains invalid or negative number`,
          };
        }
        values.push(v);
      }

      let ci: Array<[number, number]> | undefined;
      if (rawSeries.ci !== undefined) {
        if (!Array.isArray(rawSeries.ci) || rawSeries.ci.length !== categories.length) {
          return {
            ok: false,
            reason: `Series ${s} in tab ${t} ci length must match categories length`,
          };
        }
        ci = [];
        for (const pair of rawSeries.ci) {
          if (
            !Array.isArray(pair) ||
            pair.length !== 2 ||
            !isFiniteNumber(pair[0]) ||
            !isFiniteNumber(pair[1]) ||
            pair[0] < 0 ||
            pair[1] < pair[0]
          ) {
            return { ok: false, reason: `Invalid CI bounds in series ${s} of tab ${t}` };
          }
          ci.push([pair[0], pair[1]]);
        }
      }

      let ref: true | undefined;
      if (rawSeries.ref !== undefined) {
        if (rawSeries.ref !== true) {
          return { ok: false, reason: `Series ${s} in tab ${t} ref must be true when set` };
        }
        if (hasRefInTab) {
          return { ok: false, reason: `Bars tab ${t} may declare at most one ref: true series` };
        }
        hasRefInTab = true;
        ref = true;
      }

      let tone: VisualTone | undefined;
      if (rawSeries.tone !== undefined) {
        if (!isVisualTone(rawSeries.tone)) {
          return { ok: false, reason: `Invalid tone in series ${s} of tab ${t}` };
        }
        tone = rawSeries.tone;
      }

      series.push({
        name: rawSeries.name.trim(),
        values,
        ...(ci !== undefined ? { ci } : {}),
        ...(ref ? { ref: true } : {}),
        ...(tone !== undefined ? { tone } : {}),
      });
    }

    tabs.push({ label: rawTab.label.trim(), categories, series });
  }

  return {
    ok: true,
    spec: {
      ...envelope,
      type: 'bars',
      unit: obj.unit.trim(),
      better: obj.better,
      ...(baseline !== undefined ? { baseline } : {}),
      tabs,
    },
  };
}

function validatePipeline(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: PipelineVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'nodes',
    'edges',
  ]);
  if (badKey !== null) return { ok: false, reason: `Disallowed property "${badKey}" in pipeline spec` };

  if (!Array.isArray(obj.nodes) || obj.nodes.length < 1 || obj.nodes.length > 12) {
    return { ok: false, reason: 'Pipeline requires between 1 and 12 nodes' };
  }
  if (!Array.isArray(obj.edges) || obj.edges.length > 36) {
    return { ok: false, reason: 'Pipeline requires an edges array (max 36 edges)' };
  }

  const nodes: PipelineNode[] = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < obj.nodes.length; i += 1) {
    const rawNode = obj.nodes[i];
    if (!isPlainObject(rawNode)) {
      return { ok: false, reason: `Pipeline node ${i} must be an object` };
    }
    const nBadKey = findDisallowedKey(rawNode, [
      'id',
      'label',
      'detail',
      'summary',
      'description',
      'metrics',
      'receiptLabel',
      'receiptUrl',
      'tone',
    ]);
    if (nBadKey !== null) {
      return { ok: false, reason: `Disallowed property "${nBadKey}" in pipeline node ${i}` };
    }
    if (typeof rawNode.id !== 'string' || !NODE_ID_RE.test(rawNode.id)) {
      return { ok: false, reason: `Invalid node id at index ${i}` };
    }
    if (seenIds.has(rawNode.id)) {
      return { ok: false, reason: `Duplicate pipeline node id "${rawNode.id}"` };
    }
    seenIds.add(rawNode.id);

    if (!isSafeText(rawNode.label, 80)) {
      return { ok: false, reason: `Invalid label for pipeline node "${rawNode.id}"` };
    }

    let detail: string | undefined;
    if (rawNode.detail !== undefined) {
      if (!isSafeText(rawNode.detail, 500)) {
        return { ok: false, reason: `Invalid detail for pipeline node "${rawNode.id}"` };
      }
      detail = rawNode.detail.trim();
    }

    let summary: string | undefined;
    if (rawNode.summary !== undefined) {
      if (!isSafeText(rawNode.summary, 160)) {
        return { ok: false, reason: `Invalid summary for pipeline node "${rawNode.id}"` };
      }
      summary = rawNode.summary.trim();
    }

    let description: string | undefined;
    if (rawNode.description !== undefined) {
      if (!isSafeText(rawNode.description, 800)) {
        return { ok: false, reason: `Invalid description for pipeline node "${rawNode.id}"` };
      }
      description = rawNode.description.trim();
    }

    let metrics: string[] | undefined;
    if (rawNode.metrics !== undefined) {
      if (
        !Array.isArray(rawNode.metrics) ||
        rawNode.metrics.length < 1 ||
        rawNode.metrics.length > 8
      ) {
        return { ok: false, reason: `Invalid metrics array for pipeline node "${rawNode.id}"` };
      }
      metrics = [];
      for (const item of rawNode.metrics) {
        if (!isSafeText(item, 80)) {
          return { ok: false, reason: `Invalid metric pill in pipeline node "${rawNode.id}"` };
        }
        metrics.push(item.trim());
      }
    }

    let receiptLabel: string | undefined;
    if (rawNode.receiptLabel !== undefined) {
      if (!isSafeText(rawNode.receiptLabel, 120)) {
        return { ok: false, reason: `Invalid receiptLabel for pipeline node "${rawNode.id}"` };
      }
      receiptLabel = rawNode.receiptLabel.trim();
    }

    let receiptUrl: string | undefined;
    if (rawNode.receiptUrl !== undefined) {
      if (!isSafeHttpsUrl(rawNode.receiptUrl, 320)) {
        return { ok: false, reason: `Invalid receiptUrl for pipeline node "${rawNode.id}"` };
      }
      receiptUrl = rawNode.receiptUrl.trim();
    }

    let tone: VisualTone | undefined;
    if (rawNode.tone !== undefined) {
      if (!isVisualTone(rawNode.tone)) {
        return { ok: false, reason: `Invalid tone for pipeline node "${rawNode.id}"` };
      }
      tone = rawNode.tone;
    }

    nodes.push({
      id: rawNode.id,
      label: rawNode.label.trim(),
      ...(detail !== undefined ? { detail } : {}),
      ...(summary !== undefined ? { summary } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(metrics !== undefined ? { metrics } : {}),
      ...(receiptLabel !== undefined ? { receiptLabel } : {}),
      ...(receiptUrl !== undefined ? { receiptUrl } : {}),
      ...(tone !== undefined ? { tone } : {}),
    });
  }

  const edges: PipelineEdge[] = [];
  for (let i = 0; i < obj.edges.length; i += 1) {
    const rawEdge = obj.edges[i];
    if (!isPlainObject(rawEdge)) {
      return { ok: false, reason: `Pipeline edge ${i} must be an object` };
    }
    const eBadKey = findDisallowedKey(rawEdge, ['from', 'to', 'label', 'latency', 'path']);
    if (eBadKey !== null) {
      return { ok: false, reason: `Disallowed property "${eBadKey}" in pipeline edge ${i}` };
    }
    if (typeof rawEdge.from !== 'string' || typeof rawEdge.to !== 'string') {
      return { ok: false, reason: `Pipeline edge ${i} requires string from and to` };
    }
    if (!seenIds.has(rawEdge.from) || !seenIds.has(rawEdge.to)) {
      return { ok: false, reason: `Pipeline edge ${i} references unknown node` };
    }

    let label: string | undefined;
    if (rawEdge.label !== undefined) {
      if (!isSafeText(rawEdge.label, 60)) {
        return { ok: false, reason: `Invalid label on pipeline edge ${i}` };
      }
      label = rawEdge.label.trim();
    }

    let latency: string | undefined;
    if (rawEdge.latency !== undefined) {
      if (!isSafeText(rawEdge.latency, 32)) {
        return { ok: false, reason: `Invalid latency on pipeline edge ${i}` };
      }
      latency = rawEdge.latency.trim();
    }

    let path: PipelineEdgePath | undefined;
    if (rawEdge.path !== undefined) {
      if (typeof rawEdge.path !== 'string' || !VALID_EDGE_PATHS.has(rawEdge.path as PipelineEdgePath)) {
        return { ok: false, reason: `Invalid path on pipeline edge ${i}` };
      }
      path = rawEdge.path as PipelineEdgePath;
    }

    edges.push({
      from: rawEdge.from,
      to: rawEdge.to,
      ...(label !== undefined ? { label } : {}),
      ...(latency !== undefined ? { latency } : {}),
      ...(path !== undefined ? { path } : {}),
    });
  }

  const dagCheck = layoutPipelineDag(nodes, edges);
  if (!dagCheck.ok) {
    return { ok: false, reason: dagCheck.reason };
  }

  return { ok: true, spec: { ...envelope, type: 'pipeline', nodes, edges } };
}

function validateDialogue(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: DialogueVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'panes',
  ]);
  if (badKey !== null) return { ok: false, reason: `Disallowed property "${badKey}" in dialogue spec` };

  if (!Array.isArray(obj.panes) || obj.panes.length !== 2) {
    return { ok: false, reason: 'Dialogue visual requires exactly 2 panes' };
  }

  const panes: DialoguePane[] = [];
  for (let p = 0; p < 2; p += 1) {
    const rawPane = obj.panes[p];
    if (!isPlainObject(rawPane)) {
      return { ok: false, reason: `Dialogue pane ${p} must be an object` };
    }
    const pBadKey = findDisallowedKey(rawPane, ['label', 'turns', 'verdict']);
    if (pBadKey !== null) {
      return { ok: false, reason: `Disallowed property "${pBadKey}" in dialogue pane ${p}` };
    }
    if (!isSafeText(rawPane.label, 80)) {
      return { ok: false, reason: `Invalid label in dialogue pane ${p}` };
    }
    if (!Array.isArray(rawPane.turns) || rawPane.turns.length < 1 || rawPane.turns.length > 16) {
      return { ok: false, reason: `Dialogue pane ${p} requires 1 to 16 turns` };
    }

    const turns: DialogueTurn[] = [];
    for (let i = 0; i < rawPane.turns.length; i += 1) {
      const rawTurn = rawPane.turns[i];
      if (!isPlainObject(rawTurn)) {
        return { ok: false, reason: `Turn ${i} in dialogue pane ${p} must be an object` };
      }
      if (!hasOnlyAllowedKeys(rawTurn, ['role', 'text'])) {
        return { ok: false, reason: `Disallowed property in turn ${i} of dialogue pane ${p}` };
      }
      if (typeof rawTurn.role !== 'string' || !VALID_ROLES.has(rawTurn.role as DialogueRole)) {
        return { ok: false, reason: `Invalid role in turn ${i} of dialogue pane ${p}` };
      }
      if (!isSafeText(rawTurn.text, 1200)) {
        return { ok: false, reason: `Invalid text in turn ${i} of dialogue pane ${p}` };
      }
      turns.push({ role: rawTurn.role as DialogueRole, text: rawTurn.text.trim() });
    }

    let verdict: DialogueVerdict | undefined;
    if (rawPane.verdict !== undefined) {
      if (!isPlainObject(rawPane.verdict)) {
        return { ok: false, reason: `Verdict in dialogue pane ${p} must be an object` };
      }
      const vBadKey = findDisallowedKey(rawPane.verdict, ['label', 'tone', 'score', 'judge']);
      if (vBadKey !== null) {
        return { ok: false, reason: `Disallowed property "${vBadKey}" in pane ${p} verdict` };
      }
      if (!isSafeText(rawPane.verdict.label, 80)) {
        return { ok: false, reason: `Invalid verdict label in dialogue pane ${p}` };
      }
      if (
        typeof rawPane.verdict.tone !== 'string' ||
        !VALID_VERDICT_TONES.has(rawPane.verdict.tone as DialogueVerdictTone)
      ) {
        return { ok: false, reason: `Invalid verdict tone in dialogue pane ${p}` };
      }
      let score: string | undefined;
      if (rawPane.verdict.score !== undefined) {
        if (!isSafeText(rawPane.verdict.score, 40)) {
          return { ok: false, reason: `Invalid verdict score in dialogue pane ${p}` };
        }
        score = rawPane.verdict.score.trim();
      }
      let judge: string | undefined;
      if (rawPane.verdict.judge !== undefined) {
        if (!isSafeText(rawPane.verdict.judge, 80)) {
          return { ok: false, reason: `Invalid verdict judge in dialogue pane ${p}` };
        }
        judge = rawPane.verdict.judge.trim();
      }
      verdict = {
        label: rawPane.verdict.label.trim(),
        tone: rawPane.verdict.tone as DialogueVerdictTone,
        ...(score !== undefined ? { score } : {}),
        ...(judge !== undefined ? { judge } : {}),
      };
    }

    panes.push({
      label: rawPane.label.trim(),
      turns,
      ...(verdict !== undefined ? { verdict } : {}),
    });
  }

  return {
    ok: true,
    spec: {
      ...envelope,
      type: 'dialogue',
      panes: [panes[0], panes[1]],
    },
  };
}

function validateWritebackReplay(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: WritebackReplayVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'dataset',
    'defaultCaseId',
    'defaultBranch',
  ]);
  if (badKey !== null) {
    return { ok: false, reason: `Disallowed property "${badKey}" in writeback-replay spec` };
  }
  if (
    typeof obj.dataset !== 'string' ||
    !VALID_WRITEBACK_DATASETS.has(obj.dataset as WritebackReplayDatasetId)
  ) {
    return { ok: false, reason: 'Invalid writeback-replay dataset identifier' };
  }
  let defaultCaseId: string | undefined;
  if (obj.defaultCaseId !== undefined) {
    if (typeof obj.defaultCaseId !== 'string' || !NODE_ID_RE.test(obj.defaultCaseId)) {
      return { ok: false, reason: 'Invalid defaultCaseId in writeback-replay spec' };
    }
    defaultCaseId = obj.defaultCaseId;
  }
  let defaultBranch: WritebackBranchSpecId | undefined;
  if (obj.defaultBranch !== undefined) {
    if (
      typeof obj.defaultBranch !== 'string' ||
      !VALID_WRITEBACK_BRANCHES.has(obj.defaultBranch as WritebackBranchSpecId)
    ) {
      return { ok: false, reason: 'Invalid defaultBranch in writeback-replay spec' };
    }
    defaultBranch = obj.defaultBranch as WritebackBranchSpecId;
  }
  return {
    ok: true,
    spec: {
      ...envelope,
      type: 'writeback-replay',
      dataset: obj.dataset as WritebackReplayDatasetId,
      ...(defaultCaseId !== undefined ? { defaultCaseId } : {}),
      ...(defaultBranch !== undefined ? { defaultBranch } : {}),
    },
  };
}

function validatePromptInspector(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: PromptInspectorVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'dataset',
    'telemetryDataset',
    'defaultCaseId',
    'defaultArm',
  ]);
  if (badKey !== null) {
    return { ok: false, reason: `Disallowed property "${badKey}" in prompt-inspector spec` };
  }
  if (
    typeof obj.dataset !== 'string' ||
    !VALID_WRITEBACK_DATASETS.has(obj.dataset as WritebackReplayDatasetId)
  ) {
    return { ok: false, reason: 'Invalid prompt-inspector dataset identifier' };
  }
  if (
    typeof obj.telemetryDataset !== 'string' ||
    !VALID_TELEMETRY_DATASETS.has(obj.telemetryDataset as GuardrailTelemetryDatasetId)
  ) {
    return { ok: false, reason: 'Invalid prompt-inspector telemetryDataset identifier' };
  }
  let defaultCaseId: string | undefined;
  if (obj.defaultCaseId !== undefined) {
    if (typeof obj.defaultCaseId !== 'string' || !NODE_ID_RE.test(obj.defaultCaseId)) {
      return { ok: false, reason: 'Invalid defaultCaseId in prompt-inspector spec' };
    }
    defaultCaseId = obj.defaultCaseId;
  }
  let defaultArm: PromptInspectorArmSpecId | undefined;
  if (obj.defaultArm !== undefined) {
    if (
      typeof obj.defaultArm !== 'string' ||
      !VALID_PROMPT_INSPECTOR_ARMS.has(obj.defaultArm as PromptInspectorArmSpecId)
    ) {
      return { ok: false, reason: 'Invalid defaultArm in prompt-inspector spec' };
    }
    defaultArm = obj.defaultArm as PromptInspectorArmSpecId;
  }
  return {
    ok: true,
    spec: {
      ...envelope,
      type: 'prompt-inspector',
      dataset: obj.dataset as WritebackReplayDatasetId,
      telemetryDataset: obj.telemetryDataset as GuardrailTelemetryDatasetId,
      ...(defaultCaseId !== undefined ? { defaultCaseId } : {}),
      ...(defaultArm !== undefined ? { defaultArm } : {}),
    },
  };
}

function validateCueInspector(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: CueInspectorVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'dataset',
    'defaultPresetId',
    'defaultStepId',
  ]);
  if (badKey !== null) {
    return { ok: false, reason: `Disallowed property "${badKey}" in cue-inspector spec` };
  }
  if (
    typeof obj.dataset !== 'string' ||
    !VALID_TELEMETRY_DATASETS.has(obj.dataset as GuardrailTelemetryDatasetId)
  ) {
    return { ok: false, reason: 'Invalid cue-inspector dataset identifier' };
  }
  let defaultPresetId: string | undefined;
  if (obj.defaultPresetId !== undefined) {
    if (typeof obj.defaultPresetId !== 'string' || !NODE_ID_RE.test(obj.defaultPresetId)) {
      return { ok: false, reason: 'Invalid defaultPresetId in cue-inspector spec' };
    }
    defaultPresetId = obj.defaultPresetId;
  }
  let defaultStepId: RewriteStepSpecId | undefined;
  if (obj.defaultStepId !== undefined) {
    if (
      typeof obj.defaultStepId !== 'string' ||
      !VALID_REWRITE_STEPS.has(obj.defaultStepId as RewriteStepSpecId)
    ) {
      return { ok: false, reason: 'Invalid defaultStepId in cue-inspector spec' };
    }
    defaultStepId = obj.defaultStepId as RewriteStepSpecId;
  }
  return {
    ok: true,
    spec: {
      ...envelope,
      type: 'cue-inspector',
      dataset: obj.dataset as GuardrailTelemetryDatasetId,
      ...(defaultPresetId !== undefined ? { defaultPresetId } : {}),
      ...(defaultStepId !== undefined ? { defaultStepId } : {}),
    },
  };
}

function validateLatencyBudget(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: LatencyBudgetVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'dataset',
    'defaultMaxP95Ms',
    'defaultMinPushback',
    'defaultMonthlyChats',
  ]);
  if (badKey !== null) {
    return { ok: false, reason: `Disallowed property "${badKey}" in latency-budget spec` };
  }
  if (
    typeof obj.dataset !== 'string' ||
    !VALID_TELEMETRY_DATASETS.has(obj.dataset as GuardrailTelemetryDatasetId)
  ) {
    return { ok: false, reason: 'Invalid latency-budget dataset identifier' };
  }
  let defaultMaxP95Ms: number | undefined;
  if (obj.defaultMaxP95Ms !== undefined) {
    if (
      !isFiniteNumber(obj.defaultMaxP95Ms) ||
      obj.defaultMaxP95Ms < SLA_P95_MIN_MS ||
      obj.defaultMaxP95Ms > SLA_P95_MAX_MS
    ) {
      return {
        ok: false,
        reason: `Invalid defaultMaxP95Ms (expected ${SLA_P95_MIN_MS}..${SLA_P95_MAX_MS})`,
      };
    }
    defaultMaxP95Ms = Math.round(obj.defaultMaxP95Ms);
  }
  let defaultMinPushback: number | undefined;
  if (obj.defaultMinPushback !== undefined) {
    if (
      !isFiniteNumber(obj.defaultMinPushback) ||
      obj.defaultMinPushback < SLA_PUSHBACK_MIN ||
      obj.defaultMinPushback > SLA_PUSHBACK_MAX
    ) {
      return {
        ok: false,
        reason: `Invalid defaultMinPushback (expected ${SLA_PUSHBACK_MIN}..${SLA_PUSHBACK_MAX})`,
      };
    }
    defaultMinPushback = Math.round(obj.defaultMinPushback);
  }
  let defaultMonthlyChats: number | undefined;
  if (obj.defaultMonthlyChats !== undefined) {
    if (
      !isFiniteNumber(obj.defaultMonthlyChats) ||
      obj.defaultMonthlyChats < SLA_MONTHLY_CHATS_MIN ||
      obj.defaultMonthlyChats > SLA_MONTHLY_CHATS_MAX
    ) {
      return {
        ok: false,
        reason: `Invalid defaultMonthlyChats (expected ${SLA_MONTHLY_CHATS_MIN}..${SLA_MONTHLY_CHATS_MAX})`,
      };
    }
    defaultMonthlyChats = Math.round(obj.defaultMonthlyChats);
  }
  return {
    ok: true,
    spec: {
      ...envelope,
      type: 'latency-budget',
      dataset: obj.dataset as GuardrailTelemetryDatasetId,
      ...(defaultMaxP95Ms !== undefined ? { defaultMaxP95Ms } : {}),
      ...(defaultMinPushback !== undefined ? { defaultMinPushback } : {}),
      ...(defaultMonthlyChats !== undefined ? { defaultMonthlyChats } : {}),
    },
  };
}

function validateStackIntegration(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: StackIntegrationVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'defaultStack',
    'defaultTab',
  ]);
  if (badKey !== null) {
    return { ok: false, reason: `Disallowed property "${badKey}" in stack-integration spec` };
  }
  let defaultStack: StackIntegrationSpecId | undefined;
  if (obj.defaultStack !== undefined) {
    if (
      typeof obj.defaultStack !== 'string' ||
      !VALID_STACK_INTEGRATION_IDS.has(obj.defaultStack as StackIntegrationSpecId)
    ) {
      return { ok: false, reason: 'Invalid defaultStack in stack-integration spec' };
    }
    defaultStack = obj.defaultStack as StackIntegrationSpecId;
  }
  let defaultTab: StackIntegrationSpecId | undefined;
  if (obj.defaultTab !== undefined) {
    if (
      typeof obj.defaultTab !== 'string' ||
      !VALID_STACK_INTEGRATION_IDS.has(obj.defaultTab as StackIntegrationSpecId)
    ) {
      return { ok: false, reason: 'Invalid defaultTab in stack-integration spec' };
    }
    defaultTab = obj.defaultTab as StackIntegrationSpecId;
  }
  const resolvedDefault = defaultTab ?? defaultStack;
  return {
    ok: true,
    spec: {
      ...envelope,
      type: 'stack-integration',
      ...(resolvedDefault !== undefined ? { defaultStack: resolvedDefault } : {}),
      ...(defaultTab !== undefined ? { defaultTab } : {}),
    },
  };
}

function validateCrossLibraryLifts(
  obj: Record<string, unknown>,
  envelope: BlogVisualEnvelope,
): { ok: true; spec: CrossLibraryLiftsVisualSpec } | { ok: false; reason: string } {
  const badKey = findDisallowedKey(obj, [
    'v',
    'type',
    'id',
    'title',
    'alt',
    'caption',
    'source',
    'stackBaseHref',
  ]);
  if (badKey !== null) {
    return { ok: false, reason: `Disallowed property "${badKey}" in cross-library-lifts spec` };
  }
  let stackBaseHref: string | undefined;
  if (obj.stackBaseHref !== undefined) {
    if (
      typeof obj.stackBaseHref !== 'string' ||
      !/^\/(?![/\\])[a-z0-9/_-]*$/i.test(obj.stackBaseHref.trim())
    ) {
      return { ok: false, reason: 'Invalid stackBaseHref in cross-library-lifts spec' };
    }
    stackBaseHref = obj.stackBaseHref.trim();
  }
  return {
    ok: true,
    spec: {
      ...envelope,
      type: 'cross-library-lifts',
      ...(stackBaseHref !== undefined ? { stackBaseHref } : {}),
    },
  };
}

function formatDiagnosticScalar(value: unknown): string {
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value === null ||
    value === undefined
  ) {
    return String(value);
  }
  return Array.isArray(value) ? '[array]' : '[non-primitive]';
}

/**
 * Parse and strictly validate a raw JSON visual block. Never throws.
 */
export function parseBlogVisual(raw: string): ParseBlogVisualResult {
  try {
    if (typeof raw !== 'string' || raw.trim().length === 0) {
      return { ok: false, reason: 'Empty visual block' };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      return { ok: false, reason: 'Visual block must be a JSON object' };
    }

    const fallback = extractFallbackMeta(parsed);

    if (parsed.v !== 1) {
      return {
        ok: false,
        reason: `Unsupported visual schema version: ${formatDiagnosticScalar(parsed.v)}`,
        ...fallback,
      };
    }

    if (typeof parsed.id !== 'string' || !VISUAL_ID_RE.test(parsed.id)) {
      return { ok: false, reason: 'Invalid visual id (expected ^[a-z0-9-]{1,40}$)', ...fallback };
    }

    if (!isSafeText(parsed.title, 160)) {
      return { ok: false, reason: 'Visual requires a safe non-empty title', ...fallback };
    }

    if (!isSafeText(parsed.alt, 400)) {
      return { ok: false, reason: 'Visual requires a safe non-empty alt description', ...fallback };
    }

    let caption: string | undefined;
    if (parsed.caption !== undefined) {
      if (!isSafeText(parsed.caption, 400)) {
        return { ok: false, reason: 'Invalid caption text', ...fallback };
      }
      caption = parsed.caption.trim();
    }

    let source: string | undefined;
    if (parsed.source !== undefined) {
      if (!isSafeText(parsed.source, 240)) {
        return { ok: false, reason: 'Invalid source text', ...fallback };
      }
      source = parsed.source.trim();
    }

    const envelope: BlogVisualEnvelope = {
      v: 1,
      type: parsed.type as BlogVisualType,
      id: parsed.id,
      title: parsed.title.trim(),
      alt: parsed.alt.trim(),
      ...(caption !== undefined ? { caption } : {}),
      ...(source !== undefined ? { source } : {}),
    };

    switch (parsed.type) {
      case 'journey': {
        const res = validateJourney(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'bars': {
        const res = validateBars(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'pipeline': {
        const res = validatePipeline(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'dialogue': {
        const res = validateDialogue(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'writeback-replay': {
        const res = validateWritebackReplay(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'prompt-inspector': {
        const res = validatePromptInspector(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'cue-inspector': {
        const res = validateCueInspector(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'latency-budget': {
        const res = validateLatencyBudget(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'stack-integration': {
        const res = validateStackIntegration(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      case 'cross-library-lifts': {
        const res = validateCrossLibraryLifts(parsed, envelope);
        return res.ok ? res : { ok: false, reason: res.reason, ...fallback };
      }
      default:
        return {
          ok: false,
          reason: `Unsupported visual type: ${formatDiagnosticScalar(parsed.type)}`,
          ...fallback,
        };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON';
    return { ok: false, reason: `Malformed visual JSON: ${message}` };
  }
}

/**
 * Returns `true` only when a Markdown code element's `className` contains an
 * exact `language-visual` or `language-chart` token (case-insensitive).
 * Hyphenated or dotted language identifiers like `language-visual-basic` or
 * `language-chart.js` return `false` so they stay on the regular code-block path.
 */
export function isVisualFenceClassName(className?: string): boolean {
  if (!className) return false;
  return className
    .trim()
    .split(/\s+/)
    .some((token) => /^language-(?:visual|chart)$/i.test(token));
}

/**
 * Parse a location fragment `#<anchorId>-<stepIndex>` for a journey visual,
 * accepting only exact all-digit suffixes within `[0, stepCount - 1]`.
 * Prevents a fragment for `#run-1-0` from selecting step `1` on journey `run`.
 */
export function parseJourneyHashStep(
  hash: string,
  anchorId: string,
  stepCount: number,
): number | null {
  if (!hash || !anchorId || stepCount <= 0) return null;
  const prefix = `#${anchorId}-`;
  if (!hash.startsWith(prefix)) return null;
  const suffix = hash.slice(prefix.length);
  if (!/^\d+$/.test(suffix)) return null;
  const parsed = Number.parseInt(suffix, 10);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed >= stepCount) return null;
  return parsed;
}

/**
 * Compute the CSS `left` offset for a vertical baseline marker inside an
 * `overflow-hidden` bar track, insetting the 2px stroke at the right endpoint
 * so a 100% target line stays visible while interior baselines keep their exact
 * data percentage.
 */
export function computeBarsBaselineLeftCss(baselineValue: number, axisMax: number): string {
  if (!Number.isFinite(baselineValue) || !Number.isFinite(axisMax) || axisMax <= 0) {
    return '0px';
  }
  const pct = Math.max(0, Math.min(100, (baselineValue / axisMax) * 100));
  if (pct >= 100) return 'calc(100% - 2px)';
  if (pct <= 0) return '0px';
  return `clamp(0px, ${pct}%, calc(100% - 2px))`;
}

/**
 * Create a per-document public anchor allocator for blog visuals that reserves
 * existing heading IDs and avoids collisions across repeated visual IDs and
 * journey step anchors (`<anchor>-0`, `<anchor>-1`, ...).
 */
export function createVisualAnchorAllocator(
  reservedIds: Iterable<string> = [],
): (requestedId: string, stepCount?: number) => string {
  const taken = new Set<string>(reservedIds);

  const isFree = (candidate: string, stepCount: number): boolean => {
    if (taken.has(candidate)) return false;
    for (let i = 0; i < stepCount; i += 1) {
      if (taken.has(`${candidate}-${i}`)) return false;
    }
    return true;
  };

  const reserve = (candidate: string, stepCount: number): void => {
    taken.add(candidate);
    for (let i = 0; i < stepCount; i += 1) {
      taken.add(`${candidate}-${i}`);
    }
  };

  return (requestedId: string, stepCount = 0): string => {
    const safeSteps = Math.max(0, Math.trunc(stepCount));
    if (isFree(requestedId, safeSteps)) {
      reserve(requestedId, safeSteps);
      return requestedId;
    }
    let suffix = 2;
    while (!isFree(`${requestedId}-${suffix}`, safeSteps)) {
      suffix += 1;
    }
    const allocated = `${requestedId}-${suffix}`;
    reserve(allocated, safeSteps);
    return allocated;
  };
}

/**
 * Extract only the reader-facing text from a raw visual fence body so word-count
 * and reading-time estimators measure the visible prose rather than JSON syntax
 * or whitespace formatting.
 */
export function extractVisualReadableText(raw: string): string {
  const parsed = parseBlogVisual(raw);
  const parts: string[] = [];

  if (!parsed.ok) {
    if (parsed.fallbackTitle) parts.push(parsed.fallbackTitle);
    if (parsed.fallbackAlt) parts.push(parsed.fallbackAlt);
    if (parsed.fallbackCaption) parts.push(parsed.fallbackCaption);
    return parts.join(' ');
  }

  const { spec } = parsed;
  parts.push(spec.title);
  if (spec.caption) parts.push(spec.caption);
  if (spec.source) parts.push(spec.source);

  switch (spec.type) {
    case 'journey':
      for (const step of spec.steps) {
        parts.push(step.label);
        if (step.detail) parts.push(step.detail);
        if (step.metric) parts.push(step.metric.name);
      }
      break;
    case 'bars':
      if (spec.baseline) parts.push(spec.baseline.label);
      for (const tab of spec.tabs) {
        if (spec.tabs.length > 1) parts.push(tab.label);
        parts.push(...tab.categories);
        for (const series of tab.series) {
          parts.push(series.name);
        }
      }
      break;
    case 'pipeline':
      for (const node of spec.nodes) {
        parts.push(node.label);
        if (node.summary) parts.push(node.summary);
        if (node.description) parts.push(node.description);
        else if (node.detail && node.detail !== node.summary) parts.push(node.detail);
        if (node.metrics) parts.push(...node.metrics);
      }
      for (const edge of spec.edges) {
        if (edge.label) parts.push(edge.label);
        if (edge.latency) parts.push(edge.latency);
      }
      break;
    case 'dialogue':
      for (const pane of spec.panes) {
        parts.push(pane.label);
        for (const turn of pane.turns) {
          parts.push(turn.text);
        }
        if (pane.verdict) {
          parts.push(pane.verdict.label);
          if (pane.verdict.judge) parts.push(pane.verdict.judge);
        }
      }
      break;
    case 'writeback-replay':
    case 'prompt-inspector':
    case 'cue-inspector':
    case 'latency-budget':
    case 'stack-integration':
    case 'cross-library-lifts':
      parts.push(spec.alt);
      break;
  }

  return parts.join(' ');
}

export interface NodeRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface ComputedPipelineEdgeGeometry {
  key: string;
  edge: PipelineEdge;
  d: string;
  midX: number;
  midY: number;
  isSkipEdge: boolean;
}

/**
 * Compute cubic Bezier paths and midpoint annotation coordinates for pipeline
 * DAG edges, separating parallel edges between the same node pair and routing
 * multi-layer skip edges along dedicated bypass lanes clear of intervening
 * node cards in both horizontal and vertical orientations.
 */
export function computePipelineEdgeGeometries(
  edges: readonly PipelineEdge[],
  layout: PipelineDagLayout,
  nodeRects: ReadonlyMap<string, NodeRect>,
  isHorizontal: boolean,
): ComputedPipelineEdgeGeometry[] {
  const pairCounts = new Map<string, number>();
  for (const edge of edges) {
    const pairKey = `${edge.from}\0${edge.to}`;
    pairCounts.set(pairKey, (pairCounts.get(pairKey) ?? 0) + 1);
  }

  const pairSeen = new Map<string, number>();
  let skipSlot = 0;
  const geometries: ComputedPipelineEdgeGeometry[] = [];

  for (let i = 0; i < edges.length; i += 1) {
    const edge = edges[i];
    const fr = nodeRects.get(edge.from);
    const tr = nodeRects.get(edge.to);
    if (!fr || !tr) continue;

    const fromLayer = layout.nodeLayer[edge.from] ?? 0;
    const toLayer = layout.nodeLayer[edge.to] ?? 0;
    const isSkipEdge = toLayer - fromLayer > 1;

    const pairKey = `${edge.from}\0${edge.to}`;
    const totalParallel = pairCounts.get(pairKey) ?? 1;
    const parallelIdx = pairSeen.get(pairKey) ?? 0;
    pairSeen.set(pairKey, parallelIdx + 1);
    const parallelCentered = parallelIdx - (totalParallel - 1) / 2;

    let x1: number;
    let y1: number;
    let cx1: number;
    let cy1: number;
    let cx2: number;
    let cy2: number;
    let x2: number;
    let y2: number;

    if (isSkipEdge) {
      let minTop = Math.min(fr.top, tr.top);
      let maxBottom = Math.max(fr.bottom, tr.bottom);
      let minLeft = Math.min(fr.left, tr.left);
      let maxRight = Math.max(fr.right, tr.right);

      for (let layer = fromLayer + 1; layer < toLayer; layer += 1) {
        const colNodes = layout.columns[layer] ?? [];
        for (const intervening of colNodes) {
          const ir = nodeRects.get(intervening.id);
          if (!ir) continue;
          if (ir.top < minTop) minTop = ir.top;
          if (ir.bottom > maxBottom) maxBottom = ir.bottom;
          if (ir.left < minLeft) minLeft = ir.left;
          if (ir.right > maxRight) maxRight = ir.right;
        }
      }

      const usePrimarySide = skipSlot % 2 === 0;
      const laneDepth = Math.floor(skipSlot / 2);
      skipSlot += 1;

      if (isHorizontal) {
        const xShift = parallelCentered * 10;
        x1 = fr.left + fr.width * 0.72 + xShift;
        x2 = tr.left + tr.width * 0.28 + xShift;
        if (usePrimarySide) {
          y1 = fr.top;
          y2 = tr.top - 4;
          const baseLane = Math.min(minTop - 32, (minTop - 22 - 0.125 * (y1 + y2)) / 0.75);
          const laneY = baseLane - laneDepth * 28;
          cx1 = x1;
          cy1 = laneY;
          cx2 = x2;
          cy2 = laneY;
        } else {
          y1 = fr.bottom;
          y2 = tr.bottom + 4;
          const baseLane = Math.max(maxBottom + 32, (maxBottom + 22 - 0.125 * (y1 + y2)) / 0.75);
          const laneY = baseLane + laneDepth * 28;
          cx1 = x1;
          cy1 = laneY;
          cx2 = x2;
          cy2 = laneY;
        }
      } else {
        const yShift = parallelCentered * 10;
        y1 = fr.top + fr.height * 0.72 + yShift;
        y2 = tr.top + tr.height * 0.28 + yShift;
        if (usePrimarySide) {
          x1 = fr.right;
          x2 = tr.right + 4;
          const baseLane = Math.max(maxRight + 32, (maxRight + 22 - 0.125 * (x1 + x2)) / 0.75);
          const laneX = baseLane + laneDepth * 28;
          cx1 = laneX;
          cy1 = y1;
          cx2 = laneX;
          cy2 = y2;
        } else {
          x1 = fr.left;
          x2 = tr.left - 4;
          const baseLane = Math.min(minLeft - 32, (minLeft - 22 - 0.125 * (x1 + x2)) / 0.75);
          const laneX = baseLane - laneDepth * 28;
          cx1 = laneX;
          cy1 = y1;
          cx2 = laneX;
          cy2 = y2;
        }
      }
    } else if (isHorizontal) {
      const endpointShift =
        parallelCentered * Math.min(12, Math.max(6, Math.min(fr.height, tr.height) * 0.22));
      const bowShift = parallelCentered * 38;
      x1 = fr.right;
      y1 = fr.top + fr.height / 2 + endpointShift;
      x2 = tr.left - 4;
      y2 = tr.top + tr.height / 2 + endpointShift;
      const dx = Math.max(24, Math.abs(x2 - x1) * 0.45);
      cx1 = x1 + dx;
      cy1 = y1 + bowShift;
      cx2 = x2 - dx;
      cy2 = y2 + bowShift;
    } else {
      const endpointShift =
        parallelCentered * Math.min(20, Math.max(8, Math.min(fr.width, tr.width) * 0.18));
      const bowShift = parallelCentered * 44;
      x1 = fr.left + fr.width / 2 + endpointShift;
      y1 = fr.bottom;
      x2 = tr.left + tr.width / 2 + endpointShift;
      y2 = tr.top - 4;
      const dy = Math.max(20, Math.abs(y2 - y1) * 0.45);
      cx1 = x1 + bowShift;
      cy1 = y1 + dy;
      cx2 = x2 + bowShift;
      cy2 = y2 - dy;
    }

    const d = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
    const midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
    const midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;

    geometries.push({
      key: `${edge.from}->${edge.to}-${i}`,
      edge,
      d,
      midX,
      midY,
      isSkipEdge,
    });
  }

  return geometries;
}
