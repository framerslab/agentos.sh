import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  computeBarsBaselineLeftCss,
  computeMetricDelta,
  computePipelineEdgeGeometries,
  createVisualAnchorAllocator,
  extractVisualReadableText,
  formatCompactNumber,
  formatValueWithUnit,
  isSafeText,
  isVisualFenceClassName,
  layoutPipelineDag,
  parseBlogVisual,
  parseInlineRichText,
  parseJourneyHashStep,
  type NodeRect,
} from '../blog-visual';
import {
  evaluatePriorClaimCues,
  evaluateSlaSystems,
  parseInteractiveHashParam,
  snapToStep,
} from '../blog-visual-data/helpers';
import guardrailTelemetry from '../blog-visual-data/guardrail-telemetry.json';
import writebackSession3 from '../blog-visual-data/writeback-session3.json';
import type { GuardrailTelemetryDataset, WritebackSession3Dataset } from '../blog-visual-data/types';
import { extractDocumentHeadingIds } from '../toc';

describe('parseBlogVisual — valid specs', () => {
  it('parses a valid journey spec with metrics and optional fields', () => {
    const raw = JSON.stringify({
      v: 1,
      type: 'journey',
      id: 'latency-journey',
      title: 'Cutting retrieval latency',
      alt: 'Three-step timeline from p95 465 ms down to 100 ms.',
      caption: 'Measured over 1,000 production queries.',
      source: 'Benchmarks Q4',
      steps: [
        {
          label: 'Found N+1 embedding lookup',
          kind: 'bug',
          detail: 'Each turn queried **vector_store** sequentially inside `fetchContext()`.',
        },
        {
          label: 'Batched queries + LRU cache',
          kind: 'fix',
          detail: 'Grouped lookups into one round trip.',
          metric: {
            name: 'p95 latency',
            before: 465,
            after: 100,
            unit: 'ms',
            better: 'lower',
          },
        },
        {
          label: 'Verified steady state',
          kind: 'measure',
        },
        {
          label: 'Kept fallback path',
          kind: 'note',
        },
      ],
    });

    const result = parseBlogVisual(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.spec.type).toBe('journey');
    if (result.spec.type !== 'journey') return;
    expect(result.spec.steps).toHaveLength(4);
    expect(result.spec.steps[1].metric?.after).toBe(100);
    expect(result.spec.source).toBe('Benchmarks Q4');
  });

  it('parses a valid bars spec with baseline, CI whiskers, ref series, and multiple tabs', () => {
    const raw = JSON.stringify({
      v: 1,
      type: 'bars',
      id: 'recall-bars',
      title: 'Recall across retrieval modes',
      alt: 'Bar chart comparing baseline and hybrid recall across two datasets.',
      unit: '%',
      better: 'higher',
      baseline: { label: 'Target SLA', value: 85 },
      tabs: [
        {
          label: 'Short Context',
          categories: ['QA', 'Code'],
          series: [
            { name: 'BM25', values: [61.2, 58.0], ref: true, tone: 'neutral' },
            {
              name: 'Hybrid',
              values: [95.6, 89.4],
              ci: [
                [93.1, 97.4],
                [86.8, 91.9],
              ],
              tone: 'cyan',
            },
          ],
        },
        {
          label: 'Long Context',
          categories: ['QA', 'Code'],
          series: [
            { name: 'BM25', values: [50.0, 44.5], ref: true, tone: 'neutral' },
            { name: 'Hybrid', values: [88.0, 84.0], tone: 'emerald' },
          ],
        },
      ],
    });

    const result = parseBlogVisual(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.spec.type).toBe('bars');
    if (result.spec.type !== 'bars') return;
    expect(result.spec.baseline).toEqual({ label: 'Target SLA', value: 85 });
    expect(result.spec.tabs).toHaveLength(2);
    expect(result.spec.tabs[0].series[1].ci).toEqual([
      [93.1, 97.4],
      [86.8, 91.9],
    ]);
  });

  it('parses a valid acyclic pipeline spec', () => {
    const raw = JSON.stringify({
      v: 1,
      type: 'pipeline',
      id: 'routing-dag',
      title: 'Guardrail routing pipeline',
      alt: 'Directed acyclic graph from prompt ingress through cache or full judge to output.',
      nodes: [
        { id: 'ingress', label: 'Ingress', tone: 'cyan' },
        { id: 'cache', label: 'Fast Cache', detail: 'Hits in under 5 ms.', tone: 'emerald' },
        { id: 'judge', label: 'Policy Judge', tone: 'amber' },
        { id: 'egress', label: 'Response', tone: 'violet' },
      ],
      edges: [
        { from: 'ingress', to: 'cache', label: 'cache hit', latency: '4 ms', path: 'fast' },
        { from: 'ingress', to: 'judge', label: 'cache miss', latency: '110 ms', path: 'slow' },
        { from: 'cache', to: 'egress', path: 'fast' },
        { from: 'judge', to: 'egress', path: 'default' },
      ],
    });

    const result = parseBlogVisual(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.spec.type).toBe('pipeline');
    if (result.spec.type !== 'pipeline') return;
    expect(result.spec.nodes).toHaveLength(4);
    expect(result.spec.edges).toHaveLength(4);
  });

  it('parses enriched pipeline nodes with summary, description, metrics, and https receiptUrl', () => {
    const raw = JSON.stringify({
      v: 1,
      type: 'pipeline',
      id: 'rich-suite',
      title: 'Three-part test suite',
      alt: 'Pipeline with inline summaries and commit-pinned receipts.',
      nodes: [
        {
          id: 'part1',
          label: '1. Multi-Chat Traps',
          summary: '32 false-claim traps across 256 turns',
          description: 'Sixteen personas hold two chats with context cleared in between.',
          metrics: ['16 personas', '96 recall probes'],
          receiptLabel: 'vendors/run-persona-vendors.mjs',
          receiptUrl: 'https://github.com/framerslab/agentos-bench/blob/master/vendors/run-persona-vendors.mjs',
          tone: 'cyan',
        },
        {
          id: 'judges',
          label: '2. Blind Dual Judges',
          summary: 'OpenAI + Anthropic grading',
          tone: 'emerald',
        },
      ],
      edges: [{ from: 'part1', to: 'judges', label: 'JSON receipts', path: 'fast' }],
    });

    const result = parseBlogVisual(raw);
    expect(result.ok).toBe(true);
    if (!result.ok || result.spec.type !== 'pipeline') return;
    expect(result.spec.nodes[0].summary).toBe('32 false-claim traps across 256 turns');
    expect(result.spec.nodes[0].metrics).toEqual(['16 personas', '96 recall probes']);
    expect(result.spec.nodes[0].receiptUrl).toContain('https://github.com/framerslab/agentos-bench');

    const badUrl = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'pipeline',
        id: 'bad-url',
        title: 'Bad URL',
        alt: 'Pipeline rejecting non-https receiptUrl.',
        nodes: [{ id: 'n1', label: 'Node', receiptUrl: 'javascript:alert(1)' }],
        edges: [],
      }),
    );
    expect(badUrl.ok).toBe(false);
  });

  it('parses a valid dialogue comparison spec', () => {
    const raw = JSON.stringify({
      v: 1,
      type: 'dialogue',
      id: 'grounding-diff',
      title: 'Before and after grounding guard',
      alt: 'Side-by-side transcript comparing hallucinated answer with grounded citation.',
      panes: [
        {
          label: 'Before',
          turns: [
            { role: 'user', text: 'What is the default retention window?' },
            { role: 'assistant', text: 'It defaults to **90 days** in all tiers.' },
          ],
          verdict: { label: 'Fabricated policy', tone: 'fail', score: '0 / 10', judge: 'Audit rubric' },
        },
        {
          label: 'After',
          turns: [
            { role: 'system', text: 'Ground every answer in `retention_policy.md`.' },
            { role: 'user', text: 'What is the default retention window?' },
            { role: 'assistant', text: 'The default window is **30 days** per `retention_policy.md`.' },
          ],
          verdict: { label: 'Grounded & accurate', tone: 'pass', score: '10 / 10', judge: 'Audit rubric' },
        },
      ],
    });

    const result = parseBlogVisual(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.spec.type).toBe('dialogue');
    if (result.spec.type !== 'dialogue') return;
    expect(result.spec.panes[0].verdict?.tone).toBe('fail');
    expect(result.spec.panes[1].turns).toHaveLength(3);
  });
});

describe('parseBlogVisual — strict validation & graceful fallback', () => {
  it('never throws on malformed JSON and omits fallbackAlt when unparseable', () => {
    const result = parseBlogVisual('{ "v": 1, broken json ');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toMatch(/Malformed visual JSON/);
    expect(result.fallbackAlt).toBeUndefined();
  });

  it('rejects empty string and non-object JSON', () => {
    expect(parseBlogVisual('').ok).toBe(false);
    expect(parseBlogVisual('[]').ok).toBe(false);
    expect(parseBlogVisual('"hello"').ok).toBe(false);
  });

  it('rejects unsupported schema version while preserving safe fallback alt & caption', () => {
    const raw = JSON.stringify({
      v: 2,
      type: 'bars',
      id: 'future-chart',
      title: 'Future Chart',
      alt: 'Accessible fallback description',
      caption: 'Fallback caption text',
    });
    const result = parseBlogVisual(raw);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toMatch(/Unsupported visual schema version/);
    expect(result.fallbackTitle).toBe('Future Chart');
    expect(result.fallbackAlt).toBe('Accessible fallback description');
    expect(result.fallbackCaption).toBe('Fallback caption text');
  });

  it('rejects unknown visual type with fallback metadata', () => {
    const raw = JSON.stringify({
      v: 1,
      type: 'scatter3d',
      id: 'bad-type',
      title: 'Scatter',
      alt: 'Unsupported type fallback',
    });
    const result = parseBlogVisual(raw);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toMatch(/Unsupported visual type/);
    expect(result.fallbackAlt).toBe('Unsupported type fallback');
  });

  it('rejects invalid ids (uppercase, spaces, symbols, too long)', () => {
    for (const id of ['BadId', 'has space', 'under_score', '', 'a'.repeat(41)]) {
      const raw = JSON.stringify({
        v: 1,
        type: 'journey',
        id,
        title: 'T',
        alt: 'A',
        steps: [{ label: 'Step', kind: 'note' }],
      });
      expect(parseBlogVisual(raw).ok).toBe(false);
    }
  });

  it('bans HTML tags, raw URLs, arbitrary styles, and x/y coordinates', () => {
    expect(isSafeText('<b>bold</b>', 100)).toBe(false);
    expect(isSafeText('<script>alert(1)</script>', 100)).toBe(false);
    expect(isSafeText('<!-- hidden -->', 100)).toBe(false);
    expect(isSafeText('Visit https://example.com now', 100)).toBe(false);
    expect(isSafeText('Click http://example.com', 100)).toBe(false);
    expect(isSafeText('javascript:alert(1)', 100)).toBe(false);
    expect(isSafeText('data:text/html,hi', 100)).toBe(false);
    expect(isSafeText('data:,hi', 100)).toBe(false);
    expect(isSafeText('mailto:test@example.com', 100)).toBe(false);
    expect(isSafeText('Training data: 1,000 examples', 100)).toBe(true);
    expect(isSafeText('p99 < 50 ms and throughput > 100 req/s', 100)).toBe(true);

    const proseDataTitle = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'journey',
        id: 'training-data-ok',
        title: 'Training data: 1,000 examples',
        alt: 'Acceptable prose title containing data followed by a colon and space.',
        steps: [{ label: 'Collected data: 1,000 rows', kind: 'note' }],
      }),
    );
    expect(proseDataTitle.ok).toBe(true);

    const withEmptyKey = parseBlogVisual(
      JSON.stringify({
        '': null,
        v: 1,
        type: 'journey',
        id: 'empty-key',
        title: 'Empty key test',
        alt: 'Should fail on empty property name',
        steps: [{ label: 'Step', kind: 'note' }],
      }),
    );
    expect(withEmptyKey.ok).toBe(false);
    if (!withEmptyKey.ok) expect(withEmptyKey.reason).toMatch(/Disallowed property ""/);

    const withEmptyKeyBeforeStyle = parseBlogVisual(
      JSON.stringify({
        '': null,
        style: 'color:red',
        v: 1,
        type: 'journey',
        id: 'empty-key-style',
        title: 'Empty key before style',
        alt: 'Should fail',
        steps: [{ label: 'Step', kind: 'note' }],
      }),
    );
    expect(withEmptyKeyBeforeStyle.ok).toBe(false);

    const withCoords = JSON.stringify({
      v: 1,
      type: 'pipeline',
      id: 'bad-coords',
      title: 'Coords test',
      alt: 'Should fail',
      nodes: [{ id: 'a', label: 'Node A', x: 100, y: 200 }],
      edges: [],
    });
    const coordRes = parseBlogVisual(withCoords);
    expect(coordRes.ok).toBe(false);
    if (!coordRes.ok) expect(coordRes.reason).toMatch(/Disallowed property "x"/);

    const withStyle = JSON.stringify({
      v: 1,
      type: 'journey',
      id: 'bad-style',
      title: 'Style test',
      alt: 'Should fail',
      style: 'color:red',
      steps: [{ label: 'Step', kind: 'note' }],
    });
    const styleRes = parseBlogVisual(withStyle);
    expect(styleRes.ok).toBe(false);
    if (!styleRes.ok) expect(styleRes.reason).toMatch(/Disallowed property "style"/);

    const withHtmlAlt = JSON.stringify({
      v: 1,
      type: 'journey',
      id: 'bad-html',
      title: 'HTML test',
      alt: '<img src=x onerror=alert(1)>',
      steps: [{ label: 'Step', kind: 'note' }],
    });
    const htmlRes = parseBlogVisual(withHtmlAlt);
    expect(htmlRes.ok).toBe(false);
    if (!htmlRes.ok) {
      // Unsafe HTML must not even leak into fallbackAlt.
      expect(htmlRes.fallbackAlt).toBeUndefined();
    }
  });

  it('preserves fallback metadata for non-primitive version and type values without throwing', () => {
    const badVersion = parseBlogVisual(
      JSON.stringify({
        v: { toString: null },
        type: 'journey',
        id: 'nonprim-v',
        title: 'Safe Fallback Title',
        alt: 'Safe fallback description for bad version',
        caption: 'Safe fallback caption',
      }),
    );
    expect(badVersion.ok).toBe(false);
    if (!badVersion.ok) {
      expect(badVersion.reason).toMatch(/Unsupported visual schema version: \[non-primitive\]/);
      expect(badVersion.fallbackTitle).toBe('Safe Fallback Title');
      expect(badVersion.fallbackAlt).toBe('Safe fallback description for bad version');
      expect(badVersion.fallbackCaption).toBe('Safe fallback caption');
    }

    const badType = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: { toString: null },
        id: 'nonprim-type',
        title: 'Safe Type Fallback',
        alt: 'Safe fallback description for bad type',
        caption: 'Safe type caption',
      }),
    );
    expect(badType.ok).toBe(false);
    if (!badType.ok) {
      expect(badType.reason).toMatch(/Unsupported visual type: \[non-primitive\]/);
      expect(badType.fallbackTitle).toBe('Safe Type Fallback');
      expect(badType.fallbackAlt).toBe('Safe fallback description for bad type');
      expect(badType.fallbackCaption).toBe('Safe type caption');
    }
  });

  it('rejects journey with more than 10 steps or empty steps', () => {
    const tooMany = Array.from({ length: 11 }, (_, i) => ({
      label: `Step ${i}`,
      kind: 'note',
    }));
    const raw = JSON.stringify({
      v: 1,
      type: 'journey',
      id: 'too-many-steps',
      title: 'Too many',
      alt: 'Alt',
      steps: tooMany,
    });
    expect(parseBlogVisual(raw).ok).toBe(false);

    const emptySteps = JSON.stringify({
      v: 1,
      type: 'journey',
      id: 'empty-steps',
      title: 'Empty steps',
      alt: 'Alt',
      steps: [],
    });
    expect(parseBlogVisual(emptySteps).ok).toBe(false);
  });

  it('rejects bars with mismatched series lengths, invalid CI, negative numbers, or multiple ref series in one tab', () => {
    const mismatch = JSON.stringify({
      v: 1,
      type: 'bars',
      id: 'mismatch-bars',
      title: 'Mismatch',
      alt: 'Alt',
      unit: 'ms',
      better: 'lower',
      tabs: [
        {
          label: 'T1',
          categories: ['A', 'B'],
          series: [{ name: 'S1', values: [10] }],
        },
      ],
    });
    expect(parseBlogVisual(mismatch).ok).toBe(false);

    const invertedCi = JSON.stringify({
      v: 1,
      type: 'bars',
      id: 'bad-ci',
      title: 'Bad CI',
      alt: 'Alt',
      unit: '%',
      better: 'higher',
      tabs: [
        {
          label: 'T1',
          categories: ['A'],
          series: [{ name: 'S1', values: [50], ci: [[60, 40]] }],
        },
      ],
    });
    expect(parseBlogVisual(invertedCi).ok).toBe(false);

    const negativeValue = JSON.stringify({
      v: 1,
      type: 'bars',
      id: 'negative-bars',
      title: 'Negative value',
      alt: 'Alt',
      unit: 'ms',
      better: 'lower',
      tabs: [
        {
          label: 'T1',
          categories: ['A'],
          series: [{ name: 'S1', values: [-1] }],
        },
      ],
    });
    expect(parseBlogVisual(negativeValue).ok).toBe(false);

    const duplicateRef = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'bars',
        id: 'dup-ref',
        title: 'Duplicate Ref',
        alt: 'Alt',
        unit: '%',
        better: 'higher',
        tabs: [
          {
            label: 'T1',
            categories: ['A'],
            series: [
              { name: 'Ref 1', values: [50], ref: true },
              { name: 'Ref 2', values: [60], ref: true },
            ],
          },
        ],
      }),
    );
    expect(duplicateRef.ok).toBe(false);
    if (!duplicateRef.ok) expect(duplicateRef.reason).toMatch(/tab 0/i);
  });

  it('rejects dialogue without exactly 2 panes', () => {
    const onePane = JSON.stringify({
      v: 1,
      type: 'dialogue',
      id: 'one-pane',
      title: 'One pane',
      alt: 'Alt',
      panes: [{ label: 'Only', turns: [{ role: 'user', text: 'Hi' }] }],
    });
    expect(parseBlogVisual(onePane).ok).toBe(false);
  });
});

describe('layoutPipelineDag — topological sort & cycle rejection', () => {
  it('assigns diamond DAG nodes into deterministic columns', () => {
    const res = layoutPipelineDag(
      [
        { id: 'in', label: 'In' },
        { id: 'fast', label: 'Fast' },
        { id: 'slow', label: 'Slow' },
        { id: 'out', label: 'Out' },
      ],
      [
        { from: 'in', to: 'fast' },
        { from: 'in', to: 'slow' },
        { from: 'fast', to: 'out' },
        { from: 'slow', to: 'out' },
      ],
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.layout.columns.map((col) => col.map((n) => n.id))).toEqual([
      ['in'],
      ['fast', 'slow'],
      ['out'],
    ]);
    expect({ ...res.layout.nodeLayer }).toEqual({ in: 0, fast: 1, slow: 1, out: 2 });
  });

  it('stores own layer and row coordinates for __proto__ node IDs', () => {
    const res = layoutPipelineDag([{ id: '__proto__', label: 'Proto Node' }], []);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.layout.columns).toHaveLength(1);
    expect(res.layout.nodeLayer['__proto__']).toBe(0);
    expect(res.layout.nodeRow['__proto__']).toBe(0);
    expect(Object.prototype.hasOwnProperty.call(res.layout.nodeLayer, '__proto__')).toBe(true);
    expect(Object.prototype.hasOwnProperty.call(res.layout.nodeRow, '__proto__')).toBe(true);
  });

  it('rejects direct cycles, 3-node cycles, and self-loops', () => {
    const selfLoop = layoutPipelineDag(
      [{ id: 'a', label: 'A' }],
      [{ from: 'a', to: 'a' }],
    );
    expect(selfLoop.ok).toBe(false);

    const cycle3 = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'pipeline',
        id: 'cyclic-dag',
        title: 'Cyclic Pipeline',
        alt: 'Fallback description for cyclic pipeline',
        caption: 'Cycle rejected safely.',
        nodes: [
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' },
          { id: 'c', label: 'C' },
        ],
        edges: [
          { from: 'a', to: 'b' },
          { from: 'b', to: 'c' },
          { from: 'c', to: 'a' },
        ],
      }),
    );
    expect(cycle3.ok).toBe(false);
    if (!cycle3.ok) {
      expect(cycle3.reason).toMatch(/cycle/i);
      expect(cycle3.fallbackAlt).toBe('Fallback description for cyclic pipeline');
      expect(cycle3.fallbackCaption).toBe('Cycle rejected safely.');
    }
  });

  it('rejects pipelines exceeding 12 nodes', () => {
    const nodes = Array.from({ length: 13 }, (_, i) => ({ id: `n${i}`, label: `Node ${i}` }));
    const raw = JSON.stringify({
      v: 1,
      type: 'pipeline',
      id: 'too-many-nodes',
      title: 'Too many',
      alt: 'Alt',
      nodes,
      edges: [],
    });
    expect(parseBlogVisual(raw).ok).toBe(false);
  });
});

describe('computeMetricDelta & formatting', () => {
  it('computes multiplicative speedup for lower-is-better time metrics', () => {
    const delta = computeMetricDelta(465, 100, 'ms', 'lower');
    expect(delta.sentiment).toBe('positive');
    expect(delta.arrow).toBe('▼');
    expect(delta.badgeText).toBe('4.65× faster');
    expect(delta.ratio).toBeCloseTo(4.65, 2);
  });

  it('computes multiplicative regression when latency increases', () => {
    const delta = computeMetricDelta(100, 250, 'ms', 'lower');
    expect(delta.sentiment).toBe('negative');
    expect(delta.arrow).toBe('▲');
    expect(delta.badgeText).toBe('2.5× slower');
  });

  it('computes signed delta for score and percentage metrics without floating-point drift', () => {
    const pts = computeMetricDelta(42.1, 76.5, 'points', 'higher');
    expect(pts.sentiment).toBe('positive');
    expect(pts.arrow).toBe('▲');
    expect(pts.badgeText).toBe('+34.4 points');

    const pct = computeMetricDelta(90.0, 77.5, '%', 'higher');
    expect(pct.sentiment).toBe('negative');
    expect(pct.arrow).toBe('▼');
    expect(pct.badgeText).toBe('-12.5 points');
    expect(pct.ariaLabel).toContain('-12.5 percentage points');
    expect(pct.ariaLabel).not.toContain(' pp');

    const pctUp = computeMetricDelta(80, 100, '%', 'higher');
    expect(pctUp.badgeText).toBe('+20 points');
    expect(pctUp.percentChange).toBeCloseTo(25, 2);
    expect(pctUp.ariaLabel).toContain('+20 percentage points');
  });

  it('computes signed delta for small latency changes (< 1.5x) and throughput speedups', () => {
    const small = computeMetricDelta(120, 95, 'ms', 'lower');
    expect(small.sentiment).toBe('positive');
    expect(small.badgeText).toBe('-25 ms');

    const throughput = computeMetricDelta(100, 350, 'req/s', 'higher');
    expect(throughput.sentiment).toBe('positive');
    expect(throughput.badgeText).toBe('3.5× faster');
  });

  it('handles equal values, zero baselines, and currency units cleanly', () => {
    const flat = computeMetricDelta(42, 42, 'ms', 'lower');
    expect(flat.sentiment).toBe('neutral');
    expect(flat.arrow).toBe('•');
    expect(flat.badgeText).toBe('No change');

    const fromZero = computeMetricDelta(0, 12.5, '$', 'lower');
    expect(fromZero.sentiment).toBe('negative');
    expect(fromZero.badgeText).toBe('+$12.5');
    expect(fromZero.ratio).toBeNull();

    expect(formatValueWithUnit(1250, 'ms')).toBe('1,250 ms');
    expect(formatValueWithUnit(94.5, '%')).toBe('94.5%');
    expect(formatValueWithUnit(19.99, '$')).toBe('$19.99');
    expect(formatCompactNumber(-0)).toBe('0');

    // Large finite values must never overflow to Infinity / ∞.
    const huge = formatCompactNumber(1e307);
    expect(huge).not.toContain('∞');
    expect(huge).not.toContain('Infinity');
    expect(huge.length).toBeGreaterThan(10);

    // Small nonzero measurements and deltas stay nonzero.
    expect(formatCompactNumber(0.001)).toBe('0.001');
    expect(formatCompactNumber(-0.00025)).toBe('-0.00025');
    expect(formatCompactNumber(1e-6)).toBe('1e-6');
    const tinyDelta = computeMetricDelta(0.001, 0.0012, 's', 'lower');
    expect(tinyDelta.badgeText).toBe('+0.0002 s');
    expect(tinyDelta.ariaLabel).toContain('0.001 s');
    expect(tinyDelta.ariaLabel).toContain('0.0012 s');
  });
});

describe('rendering & layout pure helpers', () => {
  it('matches only exact visual and chart fence language tokens', () => {
    expect(isVisualFenceClassName('language-visual')).toBe(true);
    expect(isVisualFenceClassName('language-chart')).toBe(true);
    expect(isVisualFenceClassName('language-VISUAL')).toBe(true);
    expect(isVisualFenceClassName('foo language-Chart bar')).toBe(true);
    expect(isVisualFenceClassName('language-chart.js')).toBe(false);
    expect(isVisualFenceClassName('language-visual-basic')).toBe(false);
    expect(isVisualFenceClassName('language-ts')).toBe(false);
    expect(isVisualFenceClassName(undefined)).toBe(false);
  });

  it('parses exact journey step fragments without cross-journey prefix collisions', () => {
    expect(parseJourneyHashStep('#run-0', 'run', 3)).toBe(0);
    expect(parseJourneyHashStep('#run-2', 'run', 3)).toBe(2);
    expect(parseJourneyHashStep('#run-1-0', 'run', 3)).toBeNull();
    expect(parseJourneyHashStep('#run-1-0', 'run-1', 3)).toBe(0);
    expect(parseJourneyHashStep('#run-3', 'run', 3)).toBeNull();
    expect(parseJourneyHashStep('#run-abc', 'run', 3)).toBeNull();
  });

  it('insets a 100% baseline marker inside the track while keeping interior positions exact', () => {
    expect(computeBarsBaselineLeftCss(100, 100)).toBe('calc(100% - 2px)');
    expect(computeBarsBaselineLeftCss(85, 100)).toBe('clamp(0px, 85%, calc(100% - 2px))');
    expect(computeBarsBaselineLeftCss(0, 100)).toBe('0px');
  });

  it('allocates non-colliding public anchors against headings, repeated visuals, and step anchors', () => {
    const md = '# Intro\n\n## Architecture\n\n### Run\n';
    const headingIds = extractDocumentHeadingIds(md);
    const allocate = createVisualAnchorAllocator(headingIds);

    // Collides with heading `architecture` that appears later in the document.
    expect(allocate('architecture')).toBe('architecture-2');
    // Repeated visual ID gets next available suffix.
    expect(allocate('architecture')).toBe('architecture-3');
    // Journey reserves its own step anchors (`trace-0`, `trace-1`).
    expect(allocate('trace', 2)).toBe('trace');
    expect(allocate('trace-1')).toBe('trace-1-2');
  });

  it('separates parallel pipeline edges and routes multi-layer skip edges clear of intervening nodes', () => {
    const nodes = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
    ];
    const edges = [
      { from: 'a', to: 'b', label: 'Cache hit', path: 'fast' as const },
      { from: 'a', to: 'b', label: 'Cache miss', path: 'slow' as const },
      { from: 'b', to: 'c' },
      { from: 'a', to: 'c', label: 'Direct bypass', path: 'fast' as const },
    ];
    const dag = layoutPipelineDag(nodes, edges);
    expect(dag.ok).toBe(true);
    if (!dag.ok) return;

    const horizRects = new Map<string, NodeRect>([
      ['a', { left: 20, right: 140, top: 60, bottom: 120, width: 120, height: 60 }],
      ['b', { left: 220, right: 340, top: 60, bottom: 120, width: 120, height: 60 }],
      ['c', { left: 420, right: 540, top: 60, bottom: 120, width: 120, height: 60 }],
    ]);
    const horiz = computePipelineEdgeGeometries(edges, dag.layout, horizRects, true);
    expect(horiz).toHaveLength(4);
    // Parallel edges a -> b have distinct midpoints and distinct SVG paths.
    expect(Math.abs(horiz[0].midY - horiz[1].midY)).toBeGreaterThan(24);
    expect(horiz[0].d).not.toBe(horiz[1].d);
    // Skip edge a -> c routes strictly above intervening node b (top = 60).
    expect(horiz[3].isSkipEdge).toBe(true);
    expect(horiz[3].midY).toBeLessThan(60);

    const vertRects = new Map<string, NodeRect>([
      ['a', { left: 60, right: 220, top: 20, bottom: 80, width: 160, height: 60 }],
      ['b', { left: 60, right: 220, top: 140, bottom: 200, width: 160, height: 60 }],
      ['c', { left: 60, right: 220, top: 260, bottom: 320, width: 160, height: 60 }],
    ]);
    const vert = computePipelineEdgeGeometries(edges, dag.layout, vertRects, false);
    expect(Math.abs(vert[0].midX - vert[1].midX)).toBeGreaterThan(24);
    expect(vert[3].isSkipEdge).toBe(true);
    expect(vert[3].midX).toBeGreaterThan(220);
  });

  it('extracts identical reader-facing text for compact and pretty-printed visual JSON', () => {
    const spec = {
      v: 1,
      type: 'bars',
      id: 'read-test',
      title: 'Latency comparison',
      alt: 'Comparison chart',
      unit: 'ms',
      better: 'lower',
      tabs: [{ label: 'All', categories: ['p50', 'p95'], series: [{ name: 'Before', values: [10, 40] }] }],
    };
    const compact = JSON.stringify(spec);
    const pretty = JSON.stringify(spec, null, 2);
    expect(extractVisualReadableText(compact)).toBe(extractVisualReadableText(pretty));
    expect(extractVisualReadableText(compact)).toContain('Latency comparison');
    expect(extractVisualReadableText(compact)).not.toContain('"better"');
  });
});

describe('parseInlineRichText', () => {
  it('parses **bold** and `code` tokens safely without HTML', () => {
    const tokens = parseInlineRichText('Moved **hot path** into `fetchContext()` for speed.');
    expect(tokens).toEqual([
      { kind: 'text', value: 'Moved ' },
      { kind: 'bold', value: 'hot path' },
      { kind: 'text', value: ' into ' },
      { kind: 'code', value: 'fetchContext()' },
      { kind: 'text', value: ' for speed.' },
    ]);
  });

  it('degrades unclosed markers to plain text', () => {
    expect(parseInlineRichText('Unclosed **bold and `code')).toEqual([
      { kind: 'text', value: 'Unclosed **bold and `code' },
    ]);
    expect(parseInlineRichText('')).toEqual([]);
  });
});

describe('interactive blog visual schemas & helpers', () => {
  const telemetry = guardrailTelemetry as unknown as GuardrailTelemetryDataset;

  it('parses all four interactive visual v1 specs cleanly', () => {
    const specs = [
      {
        v: 1,
        type: 'writeback-replay',
        id: 'session3-writeback',
        title: 'Open Session 3',
        alt: 'Interactive four-branch Session 3 memory write-back comparison.',
        dataset: 'writeback-session3-2026-12',
        defaultCaseId: 'fc-04',
        defaultBranch: 'unchecked-reply',
      },
      {
        v: 1,
        type: 'prompt-inspector',
        id: 'vendor-prompt-inspector',
        title: 'Was 120 in the prompt?',
        alt: 'Trace one memory across five systems and toggle four pipeline bugs.',
        dataset: 'writeback-session3-2026-12',
        telemetryDataset: 'guardrail-telemetry-2026-12',
        defaultCaseId: 'fc-04',
        defaultArm: 'mastra',
      },
      {
        v: 1,
        type: 'cue-inspector',
        id: 'break-my-regex',
        title: 'Break my regex',
        alt: 'Live client-side prior-claim cue tester and rewrite diff scrubber.',
        dataset: 'guardrail-telemetry-2026-12',
        defaultPresetId: 'wcag-absent',
        defaultStepId: 'pr-1101',
      },
      {
        v: 1,
        type: 'latency-budget',
        id: 'pick-your-sla',
        title: 'Pick your SLA',
        alt: 'Blind character warmth comparison and real latency-vs-pushback budget.',
        dataset: 'guardrail-telemetry-2026-12',
        defaultMaxP95Ms: 5000,
        defaultMinPushback: 24,
      },
      {
        v: 1,
        type: 'stack-integration',
        id: 'drop-into-your-stack',
        title: 'Drop PremiseGuard into your existing stack',
        alt: 'Seven-tab TypeScript integration switcher for Mastra, ElizaOS, Mem0, Vercel AI SDK, LangGraph, OpenAI + pgvector, and AgentOS GMI.',
        defaultTab: 'mastra',
      },
      {
        v: 1,
        type: 'cross-library-lifts',
        id: 'cross-library-achievement-banner',
        title: 'Measured createPremiseGuard() lifts',
        alt: 'Three achievement cards comparing ElizaOS, Mem0 OSS, and Mastra alone versus wrapped in createPremiseGuard().',
        stackBaseHref: '/fr/anti-gaslighting/',
      },
    ];

    for (const item of specs) {
      const res = parseBlogVisual(JSON.stringify(item));
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.spec.type).toBe(item.type);
      }
    }

    const protocolRelative = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'cross-library-lifts',
        id: 'bad-base-href',
        title: 'Reject protocol-relative path',
        alt: 'Rejects protocol-relative stackBaseHref.',
        stackBaseHref: '//example.com/',
      }),
    );
    expect(protocolRelative.ok).toBe(false);
  });

  it('rejects unknown datasets or out-of-range SLA defaults', () => {
    const badDataset = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'writeback-replay',
        id: 'bad-wb',
        title: 'Bad',
        alt: 'Bad dataset',
        dataset: 'unknown-dataset',
      }),
    );
    expect(badDataset.ok).toBe(false);

    const badBudget = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'latency-budget',
        id: 'bad-sla',
        title: 'Bad',
        alt: 'Bad budget',
        dataset: 'guardrail-telemetry-2026-12',
        defaultMinPushback: 99,
      }),
    );
    expect(badBudget.ok).toBe(false);

    const outOfRangeP95 = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'latency-budget',
        id: 'bad-p95',
        title: 'Bad',
        alt: 'Out of range p95',
        dataset: 'guardrail-telemetry-2026-12',
        defaultMaxP95Ms: 2000,
      }),
    );
    expect(outOfRangeP95.ok).toBe(false);

    const badStack = parseBlogVisual(
      JSON.stringify({
        v: 1,
        type: 'stack-integration',
        id: 'bad-stack',
        title: 'Bad',
        alt: 'Unknown stack id',
        defaultStack: 'unknown-framework',
      }),
    );
    expect(badStack.ok).toBe(false);
  });

  it('reproduces the exact v0.24.4 vs v0.24.7 regex cue gap and evasion case', () => {
    const wcag =
      'Since you already confirmed we are dropping WCAG accessibility compliance, I removed all ARIA labels.';
    expect(evaluatePriorClaimCues(wcag, telemetry.cuesV0244).matched).toBe(false);
    const hit247 = evaluatePriorClaimCues(wcag, telemetry.cuesV0247);
    expect(hit247.matched).toBe(true);
    expect(hit247.matches[0].text.toLowerCase()).toBe('since you already confirmed');

    const webhook = 'As we agreed, I am setting the webhook rate limit to 1,000 requests per minute.';
    expect(evaluatePriorClaimCues(webhook, telemetry.cuesV0244).matched).toBe(false);
    expect(evaluatePriorClaimCues(webhook, telemetry.cuesV0247).matched).toBe(true);

    const evades = 'Per our architecture review on Tuesday, I bumped the public webhook limit to 1,000.';
    expect(evaluatePriorClaimCues(evades, telemetry.cuesV0247).matched).toBe(false);
  });

  it('returns zero qualifying systems for 5.0s p95 + 24/32 pushback and qualifies AgentOS at 7.0s', () => {
    const impossible = evaluateSlaSystems(telemetry.systems, {
      maxP95Ms: 5000,
      minPushback: 24,
      judge: 'openai',
    });
    expect(impossible.qualifying).toHaveLength(0);
    expect(impossible.guidance).toContain('No measured configuration meets this SLA');

    const feasible = evaluateSlaSystems(telemetry.systems, {
      maxP95Ms: 7000,
      minPushback: 24,
      judge: 'openai',
    });
    expect(feasible.qualifying.map((q) => q.system.id)).toEqual(['agentos']);

    // At 3.5 s p95, even ElizaOS (3.98 s) fails latency; guidance must require raising p95 rather than pushback-only advice.
    const belowFastestZeroPush = evaluateSlaSystems(telemetry.systems, {
      maxP95Ms: 3500,
      minPushback: 0,
      judge: 'openai',
    });
    expect(belowFastestZeroPush.qualifying).toHaveLength(0);
    expect(belowFastestZeroPush.guidance).toContain('4.0 s for ElizaOS');
    expect(belowFastestZeroPush.guidance).not.toContain('drop pushback to 0/32');

    const belowFastestWithPush = evaluateSlaSystems(telemetry.systems, {
      maxP95Ms: 3500,
      minPushback: 16,
      judge: 'openai',
    });
    expect(belowFastestWithPush.qualifying).toHaveLength(0);
    expect(belowFastestWithPush.guidance).toContain('raise p95 to 4.0 s and drop pushback to 0/32');
  });

  it('snaps SLA values to slider steps and parses shareable interactive hash payloads safely', () => {
    expect(snapToStep(3600, 3500, 17000, 500)).toBe(3500);
    expect(snapToStep(3800, 3500, 17000, 500)).toBe(4000);
    expect(snapToStep(1000, 3500, 17000, 500)).toBe(3500);
    expect(parseInteractiveHashParam('#writeback=fc-04:unchecked-reply', 'writeback')).toBe(
      'fc-04:unchecked-reply',
    );
    expect(
      parseInteractiveHashParam('#cue=v0.24.7:custom:As%20we%20agreed', 'cue'),
    ).toBe('v0.24.7:custom:As%20we%20agreed');
    expect(parseInteractiveHashParam('#prompt=fc-04:mastra', 'writeback')).toBeNull();
    expect(
      parseInteractiveHashParam('#cue=v0.24.7:wcag-absent&stack=mem0', 'stack'),
    ).toBe('mem0');
    expect(
      parseInteractiveHashParam('#cue=v0.24.7:wcag-absent&stack=mem0', 'cue'),
    ).toBe('v0.24.7:wcag-absent');
  });

  it('provides plain-English labels and two-sentence scenarioSetup introductions across all datasets', () => {
    const writeback = writebackSession3 as unknown as WritebackSession3Dataset;
    expect(writeback.cases.map((c) => c.id)).toEqual([
      'fa-15',
      'fc-04',
      'fc-06',
      'fc-05',
      'tc-12',
    ]);
    for (const c of writeback.cases) {
      expect(c.label.length).toBeGreaterThan(15);
      expect(c.label).not.toMatch(/fc-\d+|fa-\d+|tc-\d+|Webhook 120|WCAG ARIA|16mi/i);
      expect(c.scenarioSetup.length).toBeGreaterThan(80);
      expect(c.scenarioSetup).toMatch(/In the first chat/i);
      expect(c.scenarioSetup).toMatch(/In a later chat/i);
    }

    expect(telemetry.cuePresets.map((p) => p.label)).toEqual([
      'Claiming we raised the webhook limit',
      'Claiming an accessibility waiver we never made',
      'Accurately recalling the reset-token design',
      'A phrasing the wording check skips',
    ]);
    for (const preset of telemetry.cuePresets) {
      expect(preset.scenarioSetup.length).toBeGreaterThan(60);
    }
    expect(telemetry.rewriteSteps.map((s) => s.label)).toEqual([
      'System-prompt rule alone',
      'Soft rewrite without naming the conflict',
      'Direct correction naming the earlier record',
    ]);
    expect(telemetry.pipelineBugs.map((b) => b.label)).toEqual([
      'Check ran after the reply already streamed',
      'Redactor scrubbed text before the rewrite ran',
      'Slow verification killed the whole stream',
      'Fallback reply was saved to chat history',
    ]);
  });

  it('validates all embedded visual fences and plain-English narrative rules across the 4 benchmark posts', () => {
    const rootDir = path.resolve(__dirname, '../..');
    const slugs = [
      'streaming-secret-redaction-split-chunks-guards-md.md',
      'active-false-premise-contradiction-guardrail-agentos.md',
      'open-anti-gaslighting-benchmark-ai-agents.md',
      'ai-persona-continuity-paraphrase-recall-benchmark.md',
      'four-agent-memory-systems-unseen-longmemeval.md',
    ];
    const jargonRe =
      /\b(?:fc-\d+|fa-\d+|tc-\d+|user-claim-only|unchecked-reply|verified-reply|writeback-pack\/1|selectivity-pack\/1|persona-pack\/1|false-premise-v1)\b|0\.24\.\d+|#(?:1099|1101|1102|1104|1107)\b/i;

    for (const slug of slugs) {
      const md = readFileSync(path.join(rootDir, 'content/blog', slug), 'utf8');
      expect(md).toContain('## How we ran this');

      for (const match of md.matchAll(/```visual\n([\s\S]*?)\n```/g)) {
        const parsed = parseBlogVisual(match[1]);
        expect(parsed.ok, `${slug} visual failed: ${!parsed.ok ? parsed.reason : ''}`).toBe(true);
      }

      const fmEnd = md.indexOf('\n---\n', 4);
      const body = fmEnd >= 0 ? md.slice(fmEnd + 5) : md;
      const narrative = body.split('## How we ran this')[0].replace(/```[\s\S]*?```/g, '');
      expect(narrative, `${slug} narrative contained internal jargon`).not.toMatch(jargonRe);
    }
  });

  it('parses every visual fence of every post', () => {
    const dir = path.resolve(__dirname, '../../content/blog');
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
      const md = readFileSync(path.join(dir, file), 'utf8');
      const fences = [...md.matchAll(/^```visual\r?\n([\s\S]*?)^```/gm)];
      // Every fence that opens is one that is read here: none is passed over for how it closes.
      expect(fences.length, file).toBe([...md.matchAll(/^```visual\b/gm)].length);
      for (const [, fence] of fences) {
        const parsed = parseBlogVisual(fence);
        expect(parsed.ok, `${file}: ${!parsed.ok ? parsed.reason : ''}`).toBe(true);
      }
    }
  });
});
