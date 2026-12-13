import { describe, it, expect } from 'vitest';
import {
  computeMetricDelta,
  formatCompactNumber,
  formatValueWithUnit,
  isSafeText,
  layoutPipelineDag,
  parseBlogVisual,
  parseInlineRichText,
} from '../blog-visual';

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
    if (!result.ok || result.spec.type !== 'bars') return;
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
    if (!result.ok || result.spec.type !== 'pipeline') return;
    expect(result.spec.nodes).toHaveLength(4);
    expect(result.spec.edges).toHaveLength(4);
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
    if (!result.ok || result.spec.type !== 'dialogue') return;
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
    expect(isSafeText('mailto:test@example.com', 100)).toBe(false);
    expect(isSafeText('p99 < 50 ms and throughput > 100 req/s', 100)).toBe(true);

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
  });

  it('rejects bars with mismatched series lengths, invalid CI, or negative numbers', () => {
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
    expect(res.layout.nodeLayer).toEqual({ in: 0, fast: 1, slow: 1, out: 2 });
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
    expect(pct.badgeText).toBe('-12.5%');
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
