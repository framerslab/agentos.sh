/**
 * Strict v1 schema parser, validator, delta calculator, inline formatter,
 * and DAG layout engine for declarative blog visuals (` ```visual ` / ` ```chart `).
 *
 * Pure TypeScript with zero DOM/React dependencies so it runs directly
 * under Vitest's node environment as well as Next.js client components.
 */

export type BlogVisualType = 'journey' | 'bars' | 'pipeline' | 'dialogue';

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

export type BlogVisualSpec =
  | JourneyVisualSpec
  | BarsVisualSpec
  | PipelineVisualSpec
  | DialogueVisualSpec;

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
 * `data:`, `vbscript:`, `mailto:`), and inline HTML attributes (`style=`,
 * `onclick=`). Plain math comparisons like `p99 < 50 ms` remain valid.
 */
const HTML_TAG_RE = /<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:[\s/>]|$)|<!--|<\?/;
const RAW_URL_RE =
  /\b(?:https?|ftp):\/\/|\b(?:javascript|vbscript|data|mailto):|(?:^|[\s(])\/\/[a-z0-9.-]+\.[a-z]{2,}/i;
const INLINE_ATTR_RE = /\b(?:on[a-z]{2,}|style)\s*=\s*["']/i;

const VALID_TONES = new Set<VisualTone>(['cyan', 'violet', 'emerald', 'amber', 'rose', 'neutral']);
const VALID_STEP_KINDS = new Set<JourneyStepKind>(['bug', 'fix', 'measure', 'note']);
const VALID_EDGE_PATHS = new Set<PipelineEdgePath>(['fast', 'slow', 'default']);
const VALID_ROLES = new Set<DialogueRole>(['user', 'assistant', 'system']);
const VALID_VERDICT_TONES = new Set<DialogueVerdictTone>(['pass', 'fail', 'warn']);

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
 * Format a numeric value cleanly without floating-point drift.
 */
export function formatCompactNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  if (Object.is(value, -0) || value === 0) return '0';
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(value * factor) / factor;
  if (Number.isInteger(rounded)) {
    return rounded.toLocaleString('en-US');
  }
  const fixed = rounded.toFixed(maxDecimals).replace(/\.?0+$/, '');
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = Number(intPart).toLocaleString('en-US');
  return decPart ? `${formattedInt}.${decPart}` : formattedInt;
}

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
  } else {
    const sign = diff > 0 ? '+' : '-';
    const absStr = formatCompactNumber(Math.abs(diff), 2);
    const trimmedUnit = unit.trim();
    if (!trimmedUnit) {
      badgeText = `${sign}${absStr}`;
    } else if (trimmedUnit === '%') {
      badgeText = `${sign}${absStr}%`;
    } else if (trimmedUnit === '$') {
      badgeText = `${sign}$${absStr}`;
    } else if (trimmedUnit.startsWith('/')) {
      badgeText = `${sign}${absStr}${trimmedUnit}`;
    } else {
      badgeText = `${sign}${absStr} ${trimmedUnit}`;
    }
  }

  const outcomeWord = sentiment === 'positive' ? 'improvement' : 'regression';
  const ariaLabel = `${badgeText} (${outcomeWord}, from ${formatValueWithUnit(before, unit)} to ${formatValueWithUnit(after, unit)})`;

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
  const nodeLayer: Record<string, number> = {};
  const nodeRow: Record<string, number> = {};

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
  if (badKey) return { ok: false, reason: `Disallowed property "${badKey}" in journey spec` };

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
    if (stepBadKey) {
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
      if (mBadKey) {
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
  if (badKey) return { ok: false, reason: `Disallowed property "${badKey}" in bars spec` };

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
    if (bBadKey) return { ok: false, reason: `Disallowed property "${bBadKey}" in baseline` };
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
    if (tabBadKey) return { ok: false, reason: `Disallowed property "${tabBadKey}" in tab ${t}` };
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
    for (let s = 0; s < rawTab.series.length; s += 1) {
      const rawSeries = rawTab.series[s];
      if (!isPlainObject(rawSeries)) {
        return { ok: false, reason: `Series ${s} in tab ${t} must be an object` };
      }
      const sBadKey = findDisallowedKey(rawSeries, ['name', 'values', 'ci', 'ref', 'tone']);
      if (sBadKey) {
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
  if (badKey) return { ok: false, reason: `Disallowed property "${badKey}" in pipeline spec` };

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
    const nBadKey = findDisallowedKey(rawNode, ['id', 'label', 'detail', 'tone']);
    if (nBadKey) {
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
    if (eBadKey) {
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
  if (badKey) return { ok: false, reason: `Disallowed property "${badKey}" in dialogue spec` };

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
    if (pBadKey) {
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
      if (vBadKey) {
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
      return { ok: false, reason: `Unsupported visual schema version: ${String(parsed.v)}`, ...fallback };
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
      default:
        return {
          ok: false,
          reason: `Unsupported visual type: ${String(parsed.type)}`,
          ...fallback,
        };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON';
    return { ok: false, reason: `Malformed visual JSON: ${message}` };
  }
}
