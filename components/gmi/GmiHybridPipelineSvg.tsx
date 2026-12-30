'use client';

import { useState, useEffect, useId, useRef, useCallback, type KeyboardEvent } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { trackAgentosEvent } from '@/lib/analytics/trackEvent';

type PipelinePreset = 'semantic-graph' | 'hybrid-rerank' | 'full-graphrag';

type PipelineNodeId =
  | 'query'
  | 'dense'
  | 'fts5'
  | 'recency'
  | 'memoryGraph'
  | 'graphRag'
  | 'fusion'
  | 'contextBlock';

interface PipelineDocLink {
  label: string;
  href: string;
}

interface PipelineNodeSpec {
  id: PipelineNodeId;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  accentVar: string;
  activeIn: PipelinePreset[];
  statusByPreset: Record<PipelinePreset, string>;
  configByPreset: Record<PipelinePreset, string>;
  summary: string;
  architectureNote: string;
  docs: PipelineDocLink[];
}

interface PipelineEdgeSpec {
  id: string;
  from: PipelineNodeId;
  to: PipelineNodeId;
  d: string;
  accentVar: string;
  activeIn: PipelinePreset[];
  dur: string;
}

interface TracePreviewLeg {
  id: string;
  label: string;
  detail: string;
  active: boolean;
}

const PRESET_META: Record<
  PipelinePreset,
  {
    label: string;
    shortLabel: string;
    badge: string;
    tone: 'core' | 'hybrid' | 'prod';
    summary: string;
    fusionAttr: string;
    legs: ReadonlyArray<TracePreviewLeg>;
    promptBlock: string;
  }
> = {
  'semantic-graph': {
    label: 'Semantic + MemoryGraph',
    shortLabel: 'Semantic + MemoryGraph',
    badge: 'Dense cosine vectors + 3-hop associative MemoryGraph + Ebbinghaus decay',
    tone: 'core',
    summary:
      'Low-latency cognitive recall combining cosine vector retrieval, 7-slot working memory, Ebbinghaus stability curves, and 3-hop Hebbian MemoryGraph links with zero external reranker.',
    fusionAttr: 'cosine+graph',
    legs: [
      {
        id: 'dense',
        label: 'Dense cosine 0.84',
        detail: 'Matches "two-wheeler" to "bike" with 0 shared nouns',
        active: true,
      },
      {
        id: 'fts5',
        label: 'FTS5 BM25 (off)',
        detail: 'Enable with retrieval: "hybrid" for exact IDs and dates',
        active: false,
      },
      {
        id: 'graph',
        label: '3-hop MemoryGraph',
        detail: 'Co-activates harbour -> repair shop -> Fenn Street',
        active: true,
      },
    ],
    promptBlock: `<memory profile="semantic-graph" budget="6400" top_score="0.88">
  [mt_session1_turn9 · Session 1] Session 1: bike is at the repair shop on Fenn Street
</memory>`,
  },
  'hybrid-rerank': {
    label: 'Hybrid FTS5 + Rerank',
    shortLabel: 'Hybrid FTS5 + Rerank',
    badge: 'Parallel SQLite FTS5 BM25 (3 ms) + Dense Vectors + RRF & Cross-Encoder Rerank',
    tone: 'hybrid',
    summary:
      'Fuses semantic vector search with an embedded SQLite FTS5 lexical index via Reciprocal Rank Fusion (RRF) and cross-encoder reranking so exact names, dates, and reworded questions surface together.',
    fusionAttr: 'rrf+rerank',
    legs: [
      {
        id: 'dense',
        label: 'Dense cosine 0.84',
        detail: 'Semantic candidate leg retrieves reworded "bike" trace',
        active: true,
      },
      {
        id: 'fts5',
        label: 'FTS5 BM25 3 ms',
        detail: 'Lexical BM25 leg + cross-encoder rerank boosts "being fixed"',
        active: true,
      },
      {
        id: 'graph',
        label: '3-hop MemoryGraph',
        detail: 'Spreading activation confirms Fenn Street location trace',
        active: true,
      },
    ],
    promptBlock: `<memory profile="hybrid-rerank" fusion="rrf" rerank="0.94" budget="6400">
  [mt_session1_turn9 · RRF #1] Session 1: bike is at the repair shop on Fenn Street
</memory>`,
  },
  'full-graphrag': {
    label: 'Full Cognitive GraphRAG',
    shortLabel: 'Full Cognitive GraphRAG',
    badge: 'Dense + Reserved-Slot FTS5 + Rerank + 3-Hop MemoryGraph + GraphRAG Entities',
    tone: 'prod',
    summary:
      'Combines dense vectors, reserved-slot SQLite FTS5, cross-source RRF reranking, and 3-hop MemoryGraph with structured GraphRAG entity relationships and Louvain community summaries.',
    fusionAttr: 'rrf+graphrag',
    legs: [
      {
        id: 'dense',
        label: 'Dense cosine 0.84',
        detail: 'Semantic recall leg resolves "two-wheeler" -> "bike"',
        active: true,
      },
      {
        id: 'fts5',
        label: 'FTS5 BM25 3 ms',
        detail: 'Reserved lexical slots protect proper nouns & street names',
        active: true,
      },
      {
        id: 'graph',
        label: '3-hop MemoryGraph + GraphRAG',
        detail: 'Entity edge (user.bike -> LOCATED_AT -> Fenn Street shop)',
        active: true,
      },
    ],
    promptBlock: `<memory profile="full-graphrag" fusion="rrf" entities="1" budget="6400">
  [mt_session1_turn9 · RRF #1] Session 1: bike is at the repair shop on Fenn Street
  [entity_edge] bike --LOCATED_AT--> repair shop (Fenn Street, harbour district)
</memory>`,
  },
};

const NODES: ReadonlyArray<PipelineNodeSpec> = [
  {
    id: 'query',
    title: 'User Turn Ingress',
    subtitle: 'userId + sessionId',
    x: 16,
    y: 210,
    w: 176,
    h: 92,
    accentVar: 'var(--ao-beam-cyan)',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'ACTIVE · BOUND',
      'hybrid-rerank': 'ACTIVE · BOUND',
      'full-graphrag': 'ACTIVE · EXPANDED',
    },
    configByPreset: {
      'semantic-graph': "const reply = await mind.session('user-42').send(input);",
      'hybrid-rerank': "const reply = await mind.session('user-42').send(input); // dense + FTS5",
      'full-graphrag': 'Session ingress + entity query expansion feeding episodic and GraphRAG lanes',
    },
    summary:
      'Binds each incoming user turn to a persistent userId, sessionId, and persona workspace so recall stays isolated per user while remaining continuous across sessions.',
    architectureNote: 'Runs inside the unified GMI turn loop with turn timestamps and speaker-tagged provenance.',
    docs: [
      { label: 'Turn Lifecycle', href: 'https://docs.agentos.sh/architecture/turn-lifecycle' },
      { label: 'Soul Entry Points', href: 'https://docs.agentos.sh/features/soul-entry-points' },
    ],
  },
  {
    id: 'dense',
    title: 'Dense Vectors',
    subtitle: 'Cosine embedding recall',
    x: 244,
    y: 38,
    w: 228,
    h: 80,
    accentVar: 'var(--ao-beam-cyan)',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'ACTIVE · COSINE 0.84',
      'hybrid-rerank': 'ACTIVE · HYBRID LEG',
      'full-graphrag': 'ACTIVE · SEMANTIC LEG',
    },
    configByPreset: {
      'semantic-graph': "memory: { embedding: { model: 'text-embedding-3-small' }, recall: { retrieval: 'dense' } }",
      'hybrid-rerank': "memory: { recall: { retrieval: 'hybrid' } } // dense semantic candidate leg",
      'full-graphrag': 'Semantic vector leg fused alongside reserved lexical slots and entity graph context',
    },
    summary:
      'Retrieves conceptually matching memories even when a returning user shares zero exact content words with an earlier session, across cloud or local embedding backends.',
    architectureNote: 'Recovers +53.1 points over keyword-only FTS5 on zero-overlap paraphrased callbacks.',
    docs: [
      { label: 'Cognitive Memory', href: 'https://docs.agentos.sh/features/cognitive-memory' },
      { label: 'Memory Model', href: 'https://docs.agentos.sh/architecture/memory-model' },
    ],
  },
  {
    id: 'fts5',
    title: 'SQLite FTS5 / BM25',
    subtitle: 'Exact lexical matching',
    x: 244,
    y: 132,
    w: 228,
    h: 80,
    accentVar: 'var(--ao-good-cell)',
    activeIn: ['hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'OPTIONAL IN DENSE',
      'hybrid-rerank': 'ACTIVE · 3 MS BM25',
      'full-graphrag': 'ACTIVE · RESERVED SLOT',
    },
    configByPreset: {
      'semantic-graph': "// Enable anytime with retrieval: 'hybrid'",
      'hybrid-rerank': "memory: { recall: { retrieval: 'hybrid' } } // embedded SQLite FTS5 BM25",
      'full-graphrag': 'Parallel FTS5 BM25 leg with reserved lexical slots for exact names and dates',
    },
    summary:
      'Embedded full-text BM25 index capturing proper nouns, street names, dates, and identifiers in ~3 ms locally with zero extra search infrastructure.',
    architectureNote: 'Pairs with RRF and cross-encoder reranking to combine lexical precision with semantic recall.',
    docs: [
      { label: 'Lexical & Hybrid Search', href: 'https://docs.agentos.sh/text/lexical-and-hybrid-search' },
      { label: 'Hybrid Retriever', href: 'https://docs.agentos.sh/architecture/hybrid-retriever' },
    ],
  },
  {
    id: 'recency',
    title: 'Episodic Recency',
    subtitle: 'Ebbinghaus + 7 slots',
    x: 244,
    y: 226,
    w: 228,
    h: 80,
    accentVar: 'var(--ao-amber-cell)',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'ACTIVE · DECAY CURVE',
      'hybrid-rerank': 'ACTIVE · RECENCY LEG',
      'full-graphrag': 'ACTIVE · SALIENCE',
    },
    configByPreset: {
      'semantic-graph': 'CognitiveMemoryManager: Ebbinghaus stability curves + 7-slot working memory',
      'hybrid-rerank': 'Contributes recency-weighted episodic candidates into the RRF fusion pool',
      'full-graphrag': 'Ebbinghaus decay + emotional salience + HEXACO-modulated working-memory span',
    },
    summary:
      'Weights episodic traces by Ebbinghaus stability curves, emotional salience, and 5–9 working-memory slots modulated by persona traits so newer updates supersede older facts.',
    architectureNote: 'Implements reconsolidation and retrieval-induced forgetting so memory stays bounded.',
    docs: [
      { label: 'Working Memory', href: 'https://docs.agentos.sh/features/working-memory' },
      { label: 'Memory Consolidation', href: 'https://docs.agentos.sh/features/memory-consolidation' },
    ],
  },
  {
    id: 'memoryGraph',
    title: 'MemoryGraph',
    subtitle: 'Hebbian 3-hop links',
    x: 244,
    y: 320,
    w: 228,
    h: 80,
    accentVar: 'var(--ao-beam-indigo)',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'ALWAYS ON · 3-HOP',
      'hybrid-rerank': 'ALWAYS ON · 3-HOP',
      'full-graphrag': 'ALWAYS ON · 3-HOP',
    },
    configByPreset: {
      'semantic-graph': 'MemoryGraph enabled automatically (maxHops: 3, Hebbian co-activation)',
      'hybrid-rerank': 'Associative graph expansion surfaces linked episodic traces during hybrid recall',
      'full-graphrag': 'Spreading activation bridges recurring people, places, and decisions',
    },
    summary:
      'Associative graph linking co-activated episodic and semantic traces through Hebbian reinforcement and bounded 3-hop spreading activation.',
    architectureNote: 'Stored in your own SQLite or Postgres database via @framers/sql-storage-adapter.',
    docs: [
      { label: 'Cognitive Memory', href: 'https://docs.agentos.sh/features/cognitive-memory' },
      { label: 'Memory Storage', href: 'https://docs.agentos.sh/features/memory-storage' },
    ],
  },
  {
    id: 'graphRag',
    title: 'GraphRAG Engine',
    subtitle: 'Entities + Louvain',
    x: 244,
    y: 414,
    w: 228,
    h: 80,
    accentVar: 'var(--ao-beam-rose)',
    activeIn: ['full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'OPTIONAL OVERLAY',
      'hybrid-rerank': 'OPTIONAL OVERLAY',
      'full-graphrag': 'ACTIVE · ENTITIES',
    },
    configByPreset: {
      'semantic-graph': '// Attach GraphRAGEngine for multi-hop entity & document corpora',
      'hybrid-rerank': '// Attach GraphRAGEngine for structured entity & Louvain community search',
      'full-graphrag': 'GraphRAGEngine: typed entity relationships + Louvain community summaries',
    },
    summary:
      'Extracts structured entities, typed relationships, and hierarchical Louvain community summaries across large multi-document or world-state corpora.',
    architectureNote: 'Can run as a conditional low-hit fallback or be queried directly on enterprise corpora.',
    docs: [
      { label: 'RAG & GraphRAG Memory', href: 'https://docs.agentos.sh/features/rag-memory' },
      { label: 'SQL Storage Adapter', href: 'https://docs.agentos.sh/features/sql-storage' },
    ],
  },
  {
    id: 'fusion',
    title: 'Fusion & Reranker',
    subtitle: 'RRF + cross-encoder',
    x: 532,
    y: 210,
    w: 200,
    h: 92,
    accentVar: 'var(--ao-beam-indigo)',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'COSINE + GRAPH RANK',
      'hybrid-rerank': 'RRF + RERANKER',
      'full-graphrag': 'MULTI-SOURCE RRF',
    },
    configByPreset: {
      'semantic-graph': 'Cosine similarity + Ebbinghaus salience + MemoryGraph spreading activation',
      'hybrid-rerank': 'Reciprocal Rank Fusion (RRF) + Cohere or local cross-encoder reranking',
      'full-graphrag': 'Reserved lexical slots + cross-source RRF across episodic and GraphRAG traces',
    },
    summary:
      'Reconciles semantic vectors, lexical BM25 hits, episodic decay weights, and graph neighborhoods into one ranked candidate list for the active turn.',
    architectureNote: 'Supports Cohere rerankers (87.8% LongMemEval-S), local Transformers.js cross-encoders, or pure RRF.',
    docs: [
      { label: 'Adaptive Memory Router', href: 'https://docs.agentos.sh/features/adaptive-memory-router' },
      { label: 'Hybrid Retriever', href: 'https://docs.agentos.sh/architecture/hybrid-retriever' },
    ],
  },
  {
    id: 'contextBlock',
    title: 'Split Memory Block',
    subtitle: '6,400-token budget',
    x: 776,
    y: 210,
    w: 188,
    h: 92,
    accentVar: 'var(--ao-beam-cyan)',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'BUDGETED <MEMORY>',
      'hybrid-rerank': 'BUDGETED <MEMORY>',
      'full-graphrag': 'MEMORY + ENTITIES',
    },
    configByPreset: {
      'semantic-graph': 'memory: { recall: { budget: { totalTokens: 6400 } } } // clean split block',
      'hybrid-rerank': 'Packs top reranked lexical + semantic evidence into bounded <memory> block',
      'full-graphrag': 'Injects reranked episodic traces alongside structured GraphRAG entity edges',
    },
    summary:
      'Assembles winning memory traces into a token-budgeted split message separated from SOUL.md instructions so prompt caching stays intact and context remains predictable.',
    architectureNote: 'Feeds retrieved evidence directly to the LLM Core and PremiseContradictionGuardrail.',
    docs: [
      { label: 'Cognitive Memory', href: 'https://docs.agentos.sh/features/cognitive-memory' },
      { label: 'Benchmarks Overview', href: 'https://docs.agentos.sh/benchmarks' },
    ],
  },
];

const EDGES: ReadonlyArray<PipelineEdgeSpec> = [
  { id: 'q-dense', from: 'query', to: 'dense', d: 'M 192,238 C 220,238 216,78 244,78', accentVar: 'var(--ao-beam-cyan)', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.0s' },
  { id: 'q-fts5', from: 'query', to: 'fts5', d: 'M 192,247 C 220,247 218,172 244,172', accentVar: 'var(--ao-good-cell)', activeIn: ['hybrid-rerank', 'full-graphrag'], dur: '1.7s' },
  { id: 'q-recency', from: 'query', to: 'recency', d: 'M 192,256 C 218,256 218,266 244,266', accentVar: 'var(--ao-amber-cell)', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.3s' },
  { id: 'q-mgraph', from: 'query', to: 'memoryGraph', d: 'M 192,265 C 220,265 218,360 244,360', accentVar: 'var(--ao-beam-indigo)', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.5s' },
  { id: 'q-grag', from: 'query', to: 'graphRag', d: 'M 192,274 C 220,274 214,454 244,454', accentVar: 'var(--ao-beam-rose)', activeIn: ['full-graphrag'], dur: '2.8s' },
  { id: 'dense-f', from: 'dense', to: 'fusion', d: 'M 472,78 C 504,78 500,238 532,238', accentVar: 'var(--ao-beam-cyan)', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.0s' },
  { id: 'fts5-f', from: 'fts5', to: 'fusion', d: 'M 472,172 C 502,172 502,247 532,247', accentVar: 'var(--ao-good-cell)', activeIn: ['hybrid-rerank', 'full-graphrag'], dur: '1.7s' },
  { id: 'rec-f', from: 'recency', to: 'fusion', d: 'M 472,266 C 502,266 502,256 532,256', accentVar: 'var(--ao-amber-cell)', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.3s' },
  { id: 'mg-f', from: 'memoryGraph', to: 'fusion', d: 'M 472,360 C 502,360 500,265 532,265', accentVar: 'var(--ao-beam-indigo)', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.5s' },
  { id: 'grag-f', from: 'graphRag', to: 'fusion', d: 'M 472,454 C 504,454 498,274 532,274', accentVar: 'var(--ao-beam-rose)', activeIn: ['full-graphrag'], dur: '2.8s' },
  { id: 'f-ctx', from: 'fusion', to: 'contextBlock', d: 'M 732,256 L 776,256', accentVar: 'var(--ao-beam-cyan)', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '1.5s' },
];

/**
 * Theme-aware interactive GMI Hybrid Recall & GraphRAG Pipeline SVG + Live Recall Trace Preview.
 *
 * Adapts cleanly across Orbital Obsidian Dark and Warm-Paper Light using CSS custom properties,
 * enforces a 14px minimum font floor across every SVG node and label, and shows a concrete
 * returning-user paraphrase query ("Where did I say my two-wheeler is being fixed?") fused into
 * the resulting `<memory>` prompt block under each selected preset.
 */
export function GmiHybridPipelineSvg() {
  const uid = useId().replace(/:/g, '');
  const [preset, setPreset] = useState<PipelinePreset>('hybrid-rerank');
  const [selectedNodeId, setSelectedNodeId] = useState<PipelineNodeId>('fusion');
  const [hoveredNodeId, setHoveredNodeId] = useState<PipelineNodeId | null>(null);
  const [focusedNodeId, setFocusedNodeId] = useState<PipelineNodeId | null>(null);
  // SSR-safe: start paused until client checks prefers-reduced-motion.
  const [isPlaying, setIsPlaying] = useState(false);

  const nodeRefs = useRef<Record<string, SVGGElement | null>>({});

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      setIsPlaying(true);
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsPlaying(!mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsPlaying(!e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleSelectPreset = useCallback((nextPreset: PipelinePreset) => {
    setPreset(nextPreset);
    if (nextPreset === 'full-graphrag') {
      setSelectedNodeId('graphRag');
    } else if (nextPreset === 'hybrid-rerank') {
      setSelectedNodeId('fts5');
    } else {
      setSelectedNodeId('dense');
    }
    trackAgentosEvent('gmi_memory_preset_selected', { presetId: nextPreset });
  }, []);

  const handleNodeKeyDown = useCallback((e: KeyboardEvent<SVGGElement>, nodeId: PipelineNodeId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedNodeId(nodeId);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const idx = NODES.findIndex((n) => n.id === nodeId);
      const next = NODES[(idx + 1) % NODES.length]!;
      setSelectedNodeId(next.id);
      nodeRefs.current[next.id]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = NODES.findIndex((n) => n.id === nodeId);
      const prev = NODES[(idx - 1 + NODES.length) % NODES.length]!;
      setSelectedNodeId(prev.id);
      nodeRefs.current[prev.id]?.focus();
    }
  }, []);

  const selectedNode = NODES.find((n) => n.id === selectedNodeId) ?? NODES[0]!;
  const presetInfo = PRESET_META[preset];
  const t = useTranslations('gmiPage');
  const presetIndexByKey: Record<PipelinePreset, '1' | '2' | '3'> = {
    'semantic-graph': '1',
    'hybrid-rerank': '2',
    'full-graphrag': '3',
  };
  const activePresetNum = presetIndexByKey[preset];
  const localizedPresetLabel = t(`hybridPreset${activePresetNum}Label`);
  const localizedPresetBadge = t(`hybridPreset${activePresetNum}Badge`);
  const gridId = `pipe-grid-${uid}`;

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] shadow-sm">
      {/* Top Single-Row Profile Selector Bar */}
      <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/75 px-4 py-3 sm:px-5">
        <HorizontalScrollStrip
          ariaLabel="Compare cognitive memory deployment profiles"
          hideScrollbar
          stepPx={220}
        >
          <div className="flex min-w-full flex-nowrap items-center justify-between gap-3">
            <div
              className="flex shrink-0 flex-nowrap items-center gap-1.5"
              role="group"
              aria-label="Compare cognitive memory deployment profiles"
            >
              {(['semantic-graph', 'hybrid-rerank', 'full-graphrag'] as const).map((key) => {
                const active = preset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPreset(key)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[40px] sm:min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[14px] whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'ao-pathway-pill-active font-semibold'
                        : 'border-[var(--color-border-primary)] bg-[var(--color-background-primary)] font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t(`hybridPreset${presetIndexByKey[key]}Label`)}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-pressed={isPlaying}
              aria-label={isPlaying ? t('hybridPauseAria') : t('hybridPlayAria')}
              className="inline-flex min-h-[40px] sm:min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--ao-edge)] bg-[var(--color-background-primary)] px-3 py-1.5 text-[14px] font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent-primary)] cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>{t('loopPause')}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
                  <span>{t('loopPlay')}</span>
                </>
              )}
            </button>
          </div>
        </HorizontalScrollStrip>
      </div>

      {/* Live Preset Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 text-[14.5px] text-[var(--color-text-secondary)]">
          {presetInfo.tone === 'prod' ? (
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--color-text-link)]" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ao-good)]" aria-hidden="true" />
          )}
          <span className="font-semibold text-[var(--color-text-primary)]">{localizedPresetLabel}:</span>
          <span>{localizedPresetBadge}</span>
        </div>
      </div>

      {/* Theme-Aware Interactive SVG Pipeline Canvas (14px+ SVG typography floor) */}
      <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-3 sm:p-5">
        <HorizontalScrollStrip
          ariaLabel="Interactive GMI hybrid recall and GraphRAG pipeline diagram"
          stepPx={280}
        >
          <svg
            viewBox="0 0 980 510"
            role="group"
            aria-label={`Interactive GMI memory recall pipeline diagram showing ${presetInfo.label}. Select any stage node to inspect its configuration and documentation links.`}
            className="h-auto w-full min-w-[740px] select-none"
          >
            <defs>
              <pattern id={gridId} width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="var(--color-border-primary)"
                  strokeWidth="0.8"
                  opacity="0.55"
                />
              </pattern>
            </defs>

            <rect
              x="1"
              y="1"
              width="978"
              height="508"
              rx="14"
              fill="var(--color-background-primary)"
              stroke="var(--color-border-primary)"
              strokeWidth="1"
            />
            <rect x="1" y="1" width="978" height="508" rx="14" fill={`url(#${gridId})`} />

            {/* Column Guide Headings (>= 14px, >= 12:1 contrast) */}
            <text
              x="104"
              y="194"
              textAnchor="middle"
              fill="var(--color-text-secondary)"
              fontSize="14"
              fontWeight="600"
            >
              Ingress
            </text>
            <text
              x="358"
              y="24"
              textAnchor="middle"
              fill="var(--color-text-secondary)"
              fontSize="14"
              fontWeight="600"
            >
              Parallel Retrieval &amp; Graph Lanes
            </text>
            <text
              x="632"
              y="194"
              textAnchor="middle"
              fill="var(--color-text-secondary)"
              fontSize="14"
              fontWeight="600"
            >
              RRF Fusion &amp; Rerank
            </text>
            <text
              x="870"
              y="194"
              textAnchor="middle"
              fill="var(--color-text-secondary)"
              fontSize="14"
              fontWeight="600"
            >
              GMI Prompt
            </text>

            {/* Bezier Dataflow Edges */}
            {EDGES.map((edge) => {
              const isEdgeActive = edge.activeIn.includes(preset);
              const touchesSelected = edge.from === selectedNodeId || edge.to === selectedNodeId;
              return (
                <g key={edge.id}>
                  <path
                    d={edge.d}
                    fill="none"
                    stroke={isEdgeActive ? edge.accentVar : 'var(--ao-edge)'}
                    strokeWidth={isEdgeActive ? (touchesSelected ? 2.6 : 1.9) : 1.25}
                    strokeDasharray={isEdgeActive ? undefined : '5 5'}
                    opacity={isEdgeActive ? (touchesSelected ? 1 : 0.78) : 0.45}
                  />
                  {isEdgeActive && isPlaying && (
                    <circle
                      r={touchesSelected ? 4.3 : 3.4}
                      fill={edge.accentVar}
                      opacity="0"
                      className="pointer-events-none"
                    >
                      <animateMotion path={edge.d} dur={edge.dur} repeatCount="indefinite" />
                      <animate
                        attributeName="opacity"
                        values="0;1;1;0"
                        dur={edge.dur}
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                </g>
              );
            })}

            {/* Interactive SVG Pipeline Stage Nodes (all text >= 14px) */}
            {NODES.map((node) => {
              const isNodeActive = node.activeIn.includes(preset);
              const isSelected = node.id === selectedNodeId;
              const isHovered = node.id === hoveredNodeId;
              const isFocused = node.id === focusedNodeId;
              const statusText = node.statusByPreset[preset];

              return (
                <g
                  key={node.id}
                  ref={(el) => {
                    nodeRefs.current[node.id] = el;
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.title}: ${statusText}. Press Enter to inspect.`}
                  aria-pressed={isSelected}
                  className="cursor-pointer focus:outline-none"
                  onClick={() => setSelectedNodeId(node.id)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  onFocus={() => setFocusedNodeId(node.id)}
                  onBlur={() => setFocusedNodeId(null)}
                  onKeyDown={(e) => handleNodeKeyDown(e, node.id)}
                >
                  {isFocused && (
                    <rect
                      x={node.x - 3}
                      y={node.y - 3}
                      width={node.w + 6}
                      height={node.h + 6}
                      rx="13"
                      fill="none"
                      stroke="var(--color-accent-primary)"
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                      className="pointer-events-none"
                    />
                  )}
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx="11"
                    fill={
                      isSelected
                        ? 'var(--ao-pill-cyan-bg)'
                        : isHovered || isFocused
                          ? 'var(--color-background-tertiary)'
                          : 'var(--color-background-secondary)'
                    }
                    stroke={
                      isSelected || isHovered
                        ? node.accentVar
                        : isNodeActive
                          ? 'var(--ao-edge)'
                          : 'var(--color-border-primary)'
                    }
                    strokeWidth={isSelected ? 2.2 : isHovered ? 1.7 : 1.25}
                    strokeDasharray={isNodeActive ? undefined : '5 4'}
                  />
                  <rect
                    x={node.x + 12}
                    y={node.y + 1.5}
                    width={node.w - 24}
                    height="3"
                    rx="1.5"
                    fill={node.accentVar}
                    opacity={isNodeActive ? 1 : 0.35}
                  />
                  <text
                    x={node.x + 12}
                    y={node.y + 26}
                    fill={
                      isSelected
                        ? 'var(--ao-pill-cyan-ink)'
                        : isNodeActive
                          ? 'var(--color-text-primary)'
                          : 'var(--color-text-placeholder)'
                    }
                    fontSize="15"
                    fontWeight="700"
                  >
                    {node.title}
                  </text>
                  <text
                    x={node.x + 12}
                    y={node.y + 47}
                    fill={
                      isSelected
                        ? 'var(--ao-pill-cyan-ink)'
                        : isNodeActive
                          ? 'var(--color-text-secondary)'
                          : 'var(--color-text-placeholder)'
                    }
                    fontSize="14"
                  >
                    {node.subtitle}
                  </text>
                  <text
                    x={node.x + 12}
                    y={node.y + node.h - 11}
                    fill={
                      isSelected
                        ? 'var(--ao-pill-cyan-ink)'
                        : isNodeActive
                          ? 'var(--color-text-link)'
                          : 'var(--color-text-placeholder)'
                    }
                    fontSize="14"
                    fontWeight="600"
                    fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
                  >
                    {statusText}
                  </text>
                </g>
              );
            })}
          </svg>
        </HorizontalScrollStrip>

        <p className="m-0 mt-2.5 px-1 text-[14.5px] text-[var(--color-text-secondary)]">
          Switch profiles above to see which retrieval lanes fire in{' '}
          <code className="font-mono text-[14px] text-[var(--color-text-primary)]">
            @framers/agentos
          </code>
          . Select any node with a click or arrow keys to read its TypeScript option and docs.
        </p>
      </div>

      {/* Live Recall Trace Preview Strip (Concrete Returning-User Query -> Active Legs -> RRF <memory> Block) */}
      <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/55 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
            {t('hybridTraceTitle')} · {localizedPresetLabel}
          </div>
          <span className="font-mono text-[14px] text-[var(--color-text-secondary)]">
            {t('hybridTraceZeroNouns')}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          {/* Left: Returning User Query + Active Retrieval Legs */}
          <div className="space-y-2.5">
            <div className="rounded-[9px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] px-3.5 py-2.5">
              <div className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)]">
                {t('hybridTraceQueryHeading')}
              </div>
              <p className="m-0 mt-0.5 text-[15px] font-medium text-[var(--color-text-primary)]">
                &ldquo;Where did I say my two-wheeler is being fixed?&rdquo;
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {presetInfo.legs.map((leg, legIdx) => {
                const legNum = (legIdx + 1) as 1 | 2 | 3;
                return (
                  <div
                    key={leg.id}
                    className={`rounded-[8px] border px-3 py-2 ${
                      leg.active
                        ? 'border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)]/75'
                        : 'border-dashed border-[var(--color-border-primary)] bg-[var(--color-background-primary)]'
                    }`}
                  >
                    <div
                      className={`font-mono text-[14px] font-semibold ${
                        leg.active
                          ? 'text-[var(--ao-pill-cyan-ink)]'
                          : 'text-[#4A536B] dark:text-[#9AA6C4]'
                      }`}
                    >
                      {t(`hybridPreset${activePresetNum}Leg${legNum}Label`)}
                    </div>
                    <p
                      className={`m-0 mt-0.5 text-[14px] leading-[1.35] ${
                        leg.active
                          ? 'text-[var(--color-text-primary)]'
                          : 'text-[#4A536B] dark:text-[#9AA6C4]'
                      }`}
                    >
                      {t(`hybridPreset${activePresetNum}Leg${legNum}Detail`)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Resulting RRF-Fused <memory> Prompt Block */}
          <div className="flex min-w-0 flex-col justify-start gap-2 rounded-[9px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-3.5">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-primary)] pb-1.5">
              <span className="font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
                {t('hybridTracePromptHeading', { tag: '<memory>' })}
              </span>
              <span className="font-mono text-[14px] text-[var(--ao-good)]">
                {presetInfo.fusionAttr}
              </span>
            </div>
            <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[14px] leading-[1.45] text-[var(--color-text-primary)]">
              <code>{presetInfo.promptBlock}</code>
            </pre>
          </div>
        </div>
      </div>

      {/* Single-Row Scrollable Quick-Select Stage Pills (with L/R overflow arrows) */}
      <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-4 py-2.5 sm:px-5">
        <HorizontalScrollStrip
          ariaLabel={t('hybridStageSelectAria')}
          hideScrollbar
          stepPx={220}
        >
          <div className="flex flex-nowrap items-center gap-1.5">
            {NODES.map((node) => {
              const active = node.id === selectedNodeId;
              const live = node.activeIn.includes(preset);
              return (
                <button
                  key={`pill-${node.id}`}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1 text-[14px] whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] font-semibold text-[var(--ao-pill-cyan-ink)] shadow-xs'
                      : 'border-[var(--color-border-primary)] bg-[var(--color-background-primary)] font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: node.accentVar, opacity: live ? 1 : 0.4 }}
                    aria-hidden="true"
                  />
                  <span>{node.title}</span>
                </button>
              );
            })}
          </div>
        </HorizontalScrollStrip>
      </div>

      {/* Selected Stage Node Inspector + Verified Docs Links */}
      <div className="grid grid-cols-1 gap-4 bg-[var(--color-background-card)] p-5 sm:p-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: selectedNode.accentVar }}
              aria-hidden="true"
            />
            <h3 className="m-0 text-[18px] font-bold text-[var(--color-text-primary)]">
              {selectedNode.title}
            </h3>
            <span className="rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-2.5 py-0.5 font-mono text-[14px] font-semibold text-[var(--color-text-primary)]">
              {selectedNode.statusByPreset[preset]}
            </span>
          </div>
          <p className="m-0 mt-2.5 text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
            {selectedNode.summary}
          </p>
          <p className="m-0 mt-2.5 text-[14.5px] leading-snug text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">{localizedPresetLabel}:</strong>{' '}
            {t(`hybridPreset${activePresetNum}Summary`)}
          </p>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-3.5">
          <div className="rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-3.5 py-3">
            <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">
              Runtime Configuration &amp; Architecture
            </div>
            <code className="mt-1 block overflow-x-auto font-mono text-[14px] text-[var(--color-text-primary)] whitespace-nowrap">
              {selectedNode.configByPreset[preset]}
            </code>
            <p className="m-0 mt-2 text-[14px] leading-snug text-[var(--color-text-secondary)]">
              {selectedNode.architectureNote}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-text-primary)]">
              <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>Stage Documentation</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedNode.docs.map((doc) => (
                <a
                  key={doc.href}
                  href={doc.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] sm:min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3 py-1.5 text-[14px] font-semibold text-[var(--color-text-link)] transition-colors hover:border-[var(--color-accent-primary)] hover:underline"
                >
                  <span>{doc.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
