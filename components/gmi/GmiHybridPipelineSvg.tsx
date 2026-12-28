'use client';

import { useState, useEffect, useId, useRef, useCallback } from 'react';
import {
  BookOpen,
  ExternalLink,
  Pause,
  Play,
  SlidersHorizontal,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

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
  accent: string;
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
  accent: string;
  activeIn: PipelinePreset[];
  dur: string;
}

const PRESET_META: Record<
  PipelinePreset,
  { label: string; shortLabel: string; badge: string; tone: 'core' | 'hybrid' | 'prod'; summary: string }
> = {
  'semantic-graph': {
    label: 'Semantic + MemoryGraph',
    shortLabel: 'Semantic + Graph',
    badge: 'Low-latency dense vectors + 3-hop associative MemoryGraph + Ebbinghaus decay',
    tone: 'core',
    summary:
      'Lightweight cognitive recall combining cosine vector retrieval, 7-slot working memory, Ebbinghaus stability curves, and 3-hop Hebbian MemoryGraph links with zero external reranker dependency.',
  },
  'hybrid-rerank': {
    label: 'Hybrid FTS5 + Rerank',
    shortLabel: 'Hybrid + Rerank',
    badge: 'Parallel SQLite FTS5 BM25 (3 ms) + Dense Vectors + Cross-Encoder Reranking',
    tone: 'hybrid',
    summary:
      'Combines semantic vector search with an embedded SQLite FTS5 lexical index and cross-encoder reranking so exact names, dates, identifiers, and conceptual paraphrases surface together.',
  },
  'full-graphrag': {
    label: 'Full Cognitive GraphRAG',
    shortLabel: 'Full GraphRAG (Wilds.ai)',
    badge: 'Dense + Reserved-Slot FTS5 + Rerank + MemoryGraph + Conditional GraphRAG Fallback',
    tone: 'prod',
    summary:
      'Production companion stack on Wilds.ai: merges dense vectors, reserved-slot SQLite FTS5, cross-source reranking, and MemoryGraph, with two-layer GraphRAG world lore firing conditionally when fewer than two semantic memories hit in an active game session (general deployments can also query GraphRAG directly).',
  },
};

/**
 * Interactive animated SVG illustrating how an AgentOS GMI scales across three
 * modular cognitive memory profiles: Semantic + MemoryGraph, Hybrid FTS5 + Rerank,
 * and Full Cognitive GraphRAG (production architecture on Wilds.ai).
 */
const NODES: PipelineNodeSpec[] = [
  {
    id: 'query',
    title: 'User Turn & Query',
    subtitle: 'Session ingress + intent',
    x: 18,
    y: 162,
    w: 146,
    h: 76,
    accent: '#38bdf8',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'ACTIVE',
      'hybrid-rerank': 'ACTIVE',
      'full-graphrag': 'ACTIVE + EXPANSION',
    },
    configByPreset: {
      'semantic-graph': "const reply = await mind.session('user-42').send(input);",
      'hybrid-rerank': "const reply = await mind.session('user-42').send(input); // dense + FTS5",
      'full-graphrag': 'Session ingress + query expansion feeding episodic and GraphRAG lanes',
    },
    summary:
      'Binds each incoming user turn to a persistent userId, sessionId, and persona workspace so recall stays strictly scoped while remaining continuous across sessions.',
    architectureNote: 'Runs inside the unified GMI turn loop with full turn-date metadata and provenance tracking.',
    docs: [
      { label: 'Turn Lifecycle', href: 'https://docs.agentos.sh/architecture/turn-lifecycle' },
      { label: 'Soul Entry Points', href: 'https://docs.agentos.sh/features/soul-entry-points' },
    ],
  },
  {
    id: 'dense',
    title: 'Dense Vectors',
    subtitle: 'Semantic embedding recall',
    x: 222,
    y: 24,
    w: 192,
    h: 66,
    accent: '#22d3ee',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'ACTIVE (SEMANTIC)',
      'hybrid-rerank': 'ACTIVE (HYBRID POOL)',
      'full-graphrag': 'ACTIVE (SEMANTIC LEG)',
    },
    configByPreset: {
      'semantic-graph': "memory: { embedding: { model: 'text-embedding-3-small' }, recall: { retrieval: 'dense' } }",
      'hybrid-rerank': "memory: { recall: { retrieval: 'hybrid' } } // dense semantic candidate leg",
      'full-graphrag': 'Semantic recall leg fused alongside lexical slots and entity graph context',
    },
    summary:
      'Retrieves conceptually related memories even when a returning user shares zero exact keywords with an earlier session, supporting OpenAI and local embedding backends.',
    architectureNote: 'Designed for non-lexical paraphrase recall across long multi-session histories.',
    docs: [
      { label: 'Cognitive Memory', href: 'https://docs.agentos.sh/features/cognitive-memory' },
      { label: 'Memory Model', href: 'https://docs.agentos.sh/architecture/memory-model' },
    ],
  },
  {
    id: 'fts5',
    title: 'SQLite FTS5 / BM25',
    subtitle: 'Exact lexical matching',
    x: 222,
    y: 108,
    w: 192,
    h: 66,
    accent: '#34d399',
    activeIn: ['hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'CONFIGURABLE',
      'hybrid-rerank': 'ACTIVE (3 MS BM25)',
      'full-graphrag': 'ACTIVE (RESERVED SLOTS)',
    },
    configByPreset: {
      'semantic-graph': "// Enable anytime with retrieval: 'hybrid' + reranker",
      'hybrid-rerank': "memory: { recall: { retrieval: 'hybrid' } } // embedded SQLite FTS5 BM25",
      'full-graphrag': 'Parallel FTS5 BM25 leg with reserved lexical slots for exact names and dates',
    },
    summary:
      'Embedded SQLite FTS5 full-text BM25 index capturing proper nouns, dates, product codes, and verbatim references in ~3 ms locally with zero extra database infrastructure.',
    architectureNote: 'Pairs with cross-encoder reranking or reserved slots to balance lexical precision and semantic recall.',
    docs: [
      { label: 'Lexical & Hybrid Search', href: 'https://docs.agentos.sh/text/lexical-and-hybrid-search' },
      { label: 'Hybrid Retriever', href: 'https://docs.agentos.sh/architecture/hybrid-retriever' },
    ],
  },
  {
    id: 'recency',
    title: 'Episodic Recency',
    subtitle: 'Ebbinghaus + working slots',
    x: 222,
    y: 192,
    w: 192,
    h: 66,
    accent: '#fbbf24',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'ACTIVE',
      'hybrid-rerank': 'ACTIVE (RECENCY LEG)',
      'full-graphrag': 'ACTIVE (DECAY + SALIENCE)',
    },
    configByPreset: {
      'semantic-graph': 'CognitiveMemoryManager: Ebbinghaus stability curves + 7-slot working memory',
      'hybrid-rerank': 'Adds recency-weighted episodic candidates into the fused retrieval pool',
      'full-graphrag': 'Ebbinghaus decay + emotional salience + HEXACO-modulated working memory span',
    },
    summary:
      'Weights episodic traces by Ebbinghaus stability curves, emotional salience, and Baddeley-inspired working memory (5–9 slots modulated by persona traits) so recent updates supersede stale facts.',
    architectureNote: 'Implements reconsolidation and retrieval-induced forgetting so memory stays crisp as sessions grow.',
    docs: [
      { label: 'Working Memory', href: 'https://docs.agentos.sh/features/working-memory' },
      { label: 'Memory Consolidation', href: 'https://docs.agentos.sh/features/memory-consolidation' },
    ],
  },
  {
    id: 'memoryGraph',
    title: 'MemoryGraph',
    subtitle: 'Hebbian 3-hop links',
    x: 222,
    y: 276,
    w: 192,
    h: 66,
    accent: '#c084fc',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'ALWAYS ON (3-HOP)',
      'hybrid-rerank': 'ALWAYS ON (3-HOP)',
      'full-graphrag': 'ALWAYS ON (3-HOP)',
    },
    configByPreset: {
      'semantic-graph': 'MemoryGraph enabled automatically (maxHops: 3, Hebbian co-activation)',
      'hybrid-rerank': 'Associative graph expansion surfaces linked episodic context during hybrid recall',
      'full-graphrag': 'Spreading activation bridges recurring people, events, and emotional threads',
    },
    summary:
      'Associative knowledge graph linking co-activated episodic and semantic traces through Hebbian reinforcement and spreading activation with near-zero latency overhead.',
    architectureNote: 'Runs locally inside the SQLite/Postgres cognitive store via @framers/sql-storage-adapter.',
    docs: [
      { label: 'Cognitive Memory', href: 'https://docs.agentos.sh/features/cognitive-memory' },
      { label: 'Memory Storage', href: 'https://docs.agentos.sh/features/memory-storage' },
    ],
  },
  {
    id: 'graphRag',
    title: 'GraphRAG Engine',
    subtitle: 'Entities + Louvain communities',
    x: 222,
    y: 358,
    w: 192,
    h: 66,
    accent: '#f472b6',
    activeIn: ['full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'CONFIGURABLE',
      'hybrid-rerank': 'CONFIGURABLE',
      'full-graphrag': 'CONDITIONAL FALLBACK',
    },
    configByPreset: {
      'semantic-graph': '// Attach GraphRAGEngine separately for multi-hop lore or enterprise corpora',
      'hybrid-rerank': '// Attach GraphRAGEngine separately for global thematic queries across graphs',
      'full-graphrag': 'Wilds.ai fallback: fires when < 2 semantic hits & recent game session (or query directly)',
    },
    summary:
      'Extracts structured entities, typed relationships, and hierarchical Louvain community summaries. On Wilds.ai, the two-layer world graph triggers conditionally when fewer than two semantic memories match and a recent game session exists; general enterprise deployments can query GraphRAGEngine directly.',
    architectureNote: 'Production-proven in Wilds.ai for layered world lore and persistent companion continuity.',
    docs: [
      { label: 'RAG & GraphRAG Memory', href: 'https://docs.agentos.sh/features/rag-memory' },
      { label: 'SQL Storage Adapter', href: 'https://docs.agentos.sh/features/sql-storage' },
    ],
  },
  {
    id: 'fusion',
    title: 'Fusion & Reranker',
    subtitle: 'RRF + cross-source ranking',
    x: 486,
    y: 162,
    w: 174,
    h: 76,
    accent: '#a78bfa',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'SEMANTIC + GRAPH RANK',
      'hybrid-rerank': 'RRF + CROSS-ENCODER',
      'full-graphrag': 'MULTI-SOURCE RERANK',
    },
    configByPreset: {
      'semantic-graph': 'Cosine + Ebbinghaus salience + MemoryGraph spreading activation ranking',
      'hybrid-rerank': 'Reciprocal Rank Fusion (RRF) + Cohere or local cross-encoder reranking',
      'full-graphrag': 'Reserved lexical slots + cross-source reranking across episodic and GraphRAG traces',
    },
    summary:
      'Reconciles semantic vectors, lexical BM25 hits, episodic decay scores, and graph neighborhoods into a single high-signal ranked candidate list tailored to the active turn.',
    architectureNote: 'Supports local Transformers.js cross-encoders, Cohere rerankers, and adaptive per-query routing.',
    docs: [
      { label: 'Adaptive Memory Router', href: 'https://docs.agentos.sh/features/adaptive-memory-router' },
      { label: 'Hybrid Retriever', href: 'https://docs.agentos.sh/architecture/hybrid-retriever' },
    ],
  },
  {
    id: 'contextBlock',
    title: 'Split Memory Block',
    subtitle: 'Token-budgeted GMI context',
    x: 714,
    y: 162,
    w: 170,
    h: 76,
    accent: '#22d3ee',
    activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'],
    statusByPreset: {
      'semantic-graph': 'BUDGETED SPLIT BLOCK',
      'hybrid-rerank': 'BUDGETED SPLIT BLOCK',
      'full-graphrag': 'MEMORY + GRAPH BLOCK',
    },
    configByPreset: {
      'semantic-graph': 'memory: { recall: { budget: { totalTokens: 6400 } } } // clean split injection',
      'hybrid-rerank': 'Packs top reranked lexical + semantic evidence into bounded split context',
      'full-graphrag': 'Injects reranked episodic memories alongside structured GraphRAG entity context',
    },
    summary:
      'Assembles winning memory traces into a clean, token-budgeted split message separated from persona instructions so context stays compact, predictable, and cache-friendly.',
    architectureNote: 'Preserves persona prompt clarity while delivering dense multi-session context to the LLM core.',
    docs: [
      { label: 'Cognitive Memory', href: 'https://docs.agentos.sh/features/cognitive-memory' },
      { label: 'Benchmarks Overview', href: 'https://docs.agentos.sh/benchmarks' },
    ],
  },
];

const EDGES: PipelineEdgeSpec[] = [
  { id: 'q-dense', from: 'query', to: 'dense', d: 'M 164,186 C 192,186 190,57 222,57', accent: '#22d3ee', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.0s' },
  { id: 'q-fts5', from: 'query', to: 'fts5', d: 'M 164,193 C 192,193 192,141 222,141', accent: '#34d399', activeIn: ['hybrid-rerank', 'full-graphrag'], dur: '1.7s' },
  { id: 'q-recency', from: 'query', to: 'recency', d: 'M 164,202 C 192,202 192,225 222,225', accent: '#fbbf24', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.3s' },
  { id: 'q-mgraph', from: 'query', to: 'memoryGraph', d: 'M 164,210 C 192,210 190,309 222,309', accent: '#c084fc', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.5s' },
  { id: 'q-grag', from: 'query', to: 'graphRag', d: 'M 164,218 C 192,218 188,391 222,391', accent: '#f472b6', activeIn: ['full-graphrag'], dur: '2.8s' },
  { id: 'dense-f', from: 'dense', to: 'fusion', d: 'M 414,57 C 450,57 448,184 486,184', accent: '#22d3ee', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.0s' },
  { id: 'fts5-f', from: 'fts5', to: 'fusion', d: 'M 414,141 C 450,141 450,193 486,193', accent: '#34d399', activeIn: ['hybrid-rerank', 'full-graphrag'], dur: '1.7s' },
  { id: 'rec-f', from: 'recency', to: 'fusion', d: 'M 414,225 C 450,225 450,202 486,202', accent: '#fbbf24', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.3s' },
  { id: 'mg-f', from: 'memoryGraph', to: 'fusion', d: 'M 414,309 C 450,309 448,210 486,210', accent: '#c084fc', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '2.5s' },
  { id: 'grag-f', from: 'graphRag', to: 'fusion', d: 'M 414,391 C 450,391 446,218 486,218', accent: '#f472b6', activeIn: ['full-graphrag'], dur: '2.8s' },
  { id: 'f-ctx', from: 'fusion', to: 'contextBlock', d: 'M 660,200 L 714,200', accent: '#38bdf8', activeIn: ['semantic-graph', 'hybrid-rerank', 'full-graphrag'], dur: '1.5s' },
];

/**
 * Interactive animated SVG comparing three modular AgentOS GMI cognitive memory profiles:
 * `semantic-graph` (dense vectors + MemoryGraph), `hybrid-rerank` (parallel SQLite FTS5
 * BM25 + cross-encoder reranking), and `full-graphrag` (Wilds.ai production stack with
 * conditional GraphRAG world-lore fallback).
 *
 * - Initializes with SMIL motion paused for SSR and `prefers-reduced-motion` safety,
 *   enabling animated flow packets after hydration only when reduced motion is off.
 * - Uses `role="group"` on the SVG root, visible keyboard focus outlines, roving arrow-key
 *   navigation across stage nodes, and profile-aware configuration readouts with verified docs links.
 */
export function GmiHybridPipelineSvg() {
  const uid = useId().replace(/:/g, '');
  const [preset, setPreset] = useState<PipelinePreset>('full-graphrag');
  const [selectedNodeId, setSelectedNodeId] = useState<PipelineNodeId>('graphRag');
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

  const handleNodeKeyDown = useCallback((e: React.KeyboardEvent, nodeId: PipelineNodeId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedNodeId(nodeId);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const idx = NODES.findIndex((n) => n.id === nodeId);
      const next = NODES[(idx + 1) % NODES.length];
      setSelectedNodeId(next.id);
      nodeRefs.current[next.id]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = NODES.findIndex((n) => n.id === nodeId);
      const prev = NODES[(idx - 1 + NODES.length) % NODES.length];
      setSelectedNodeId(prev.id);
      nodeRefs.current[prev.id]?.focus();
    }
  }, []);

  const selectedNode = NODES.find((n) => n.id === selectedNodeId) ?? NODES[0];
  const presetInfo = PRESET_META[preset];
  const glowId = `pipe-glow-${uid}`;
  const gridId = `pipe-grid-${uid}`;

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-2xl">
      {/* Top interactive profile selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#070c1b] px-4 py-3 sm:px-5">
        <div
          className="flex flex-nowrap items-center gap-1.5 overflow-x-auto"
          role="group"
          aria-label="Compare cognitive memory deployment profiles"
        >
          {(['full-graphrag', 'hybrid-rerank', 'semantic-graph'] as const).map((key) => {
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPreset(key)}
                aria-pressed={active}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-cyan-400/75 bg-cyan-400/15 text-cyan-200'
                    : 'border-white/15 bg-white/[0.04] text-slate-300 hover:border-white/30 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{PRESET_META[key].shortLabel}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          aria-pressed={isPlaying}
          aria-label={isPlaying ? 'Pause pipeline flow animation' : 'Play pipeline flow animation'}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[13px] font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              <span>Animate</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              <span>Paused</span>
            </>
          )}
        </button>
      </div>

      {/* Live preset status banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0a1126] px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-2 text-[14px] text-slate-200">
          {presetInfo.tone === 'prod' ? (
            <Sparkles className="h-4 w-4 shrink-0 text-pink-400" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          )}
          <span className="font-semibold text-white">{presetInfo.label}:</span>
          <span className="text-slate-300">{presetInfo.badge}</span>
        </div>
      </div>

      {/* Interactive animated SVG pipeline canvas */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Scrollable interactive GMI hybrid recall and GraphRAG pipeline diagram"
        className="bg-[#050914] p-3 sm:p-5 border-b border-[var(--color-border-subtle)] overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
      >
        <svg
          viewBox="0 0 904 446"
          role="group"
          aria-label={`Interactive GMI memory recall pipeline diagram showing ${presetInfo.label}. Click or focus any stage node to inspect its configuration and documentation links.`}
          className="h-auto w-full min-w-[660px] select-none"
        >
          <defs>
            <pattern id={gridId} width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="rgba(148, 163, 184, 0.07)"
                strokeWidth="0.75"
              />
            </pattern>
            <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="904" height="446" rx="14" fill="#060b18" />
          <rect x="0" y="0" width="904" height="446" rx="14" fill={`url(#${gridId})`} />

          {/* Column guide headings */}
          <text x="91" y="144" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="700" letterSpacing="0.08em">
            INGRESS
          </text>
          <text x="318" y="14" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="700" letterSpacing="0.08em">
            PARALLEL RETRIEVAL &amp; GRAPH LANES
          </text>
          <text x="573" y="144" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="700" letterSpacing="0.08em">
            FUSION &amp; RANKING
          </text>
          <text x="799" y="144" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="700" letterSpacing="0.08em">
            GMI PROMPT
          </text>

          {/* Animated bezier edges */}
          {EDGES.map((edge) => {
            const isEdgeActive = edge.activeIn.includes(preset);
            const touchesSelected = edge.from === selectedNodeId || edge.to === selectedNodeId;
            return (
              <g key={edge.id}>
                <path
                  d={edge.d}
                  fill="none"
                  stroke={isEdgeActive ? edge.accent : '#475569'}
                  strokeWidth={isEdgeActive ? (touchesSelected ? 2.6 : 1.9) : 1.1}
                  strokeDasharray={isEdgeActive ? undefined : '5 5'}
                  opacity={isEdgeActive ? (touchesSelected ? 0.98 : 0.68) : 0.25}
                  filter={isEdgeActive && touchesSelected ? `url(#${glowId})` : undefined}
                  style={{ transition: 'opacity 220ms ease, stroke-width 220ms ease' }}
                />
                {/* opacity="0" driven by <animate> hides the 1-frame (0,0) init speck before SMIL starts */}
                {isEdgeActive && isPlaying && (
                  <circle
                    r={touchesSelected ? 4.2 : 3.2}
                    fill={edge.accent}
                    opacity="0"
                    filter={`url(#${glowId})`}
                    className="pointer-events-none"
                  >
                    <animateMotion path={edge.d} dur={edge.dur} repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;1;1;0" dur={edge.dur} repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            );
          })}

          {/* Interactive SVG pipeline nodes */}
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
                    stroke="#ffffff"
                    strokeWidth="2"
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
                  fill={isSelected ? '#121f3d' : isHovered || isFocused ? '#0f1933' : isNodeActive ? '#0c1428' : '#080c18'}
                  stroke={
                    isSelected || isHovered
                      ? node.accent
                      : isNodeActive
                        ? 'rgba(148,163,184,0.42)'
                        : 'rgba(148,163,184,0.18)'
                  }
                  strokeWidth={isSelected ? 2.2 : isHovered ? 1.6 : 1.1}
                  strokeDasharray={isNodeActive ? undefined : '4 4'}
                  filter={isSelected ? `url(#${glowId})` : undefined}
                />
                <rect
                  x={node.x + 12}
                  y={node.y + 1}
                  width={node.w - 24}
                  height="3"
                  rx="1.5"
                  fill={node.accent}
                  opacity={isNodeActive ? (isSelected ? 1 : 0.72) : 0.22}
                />
                <text
                  x={node.x + 12}
                  y={node.y + 23}
                  fill={isNodeActive ? '#f8fafc' : '#94a3b8'}
                  fontSize="13"
                  fontWeight="700"
                >
                  {node.title}
                </text>
                <text
                  x={node.x + 12}
                  y={node.y + 40}
                  fill={isNodeActive ? '#cbd5e1' : '#64748b'}
                  fontSize="11"
                >
                  {node.subtitle}
                </text>
                <text
                  x={node.x + 12}
                  y={node.y + node.h - 10}
                  fill={isNodeActive ? node.accent : '#64748b'}
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="0.04em"
                >
                  {statusText}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="mt-2 px-1 text-[13px] text-slate-300">
          Switch profiles above to inspect how <code className="font-mono text-cyan-200">@framers/agentos</code> composes semantic recall, hybrid BM25 reranking, and full <code className="font-mono text-pink-200">GraphRAG</code>. Click or press arrow keys on any stage node to inspect its docs.
        </p>
      </div>

      {/* Single-row scrollable quick-select stage pills */}
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-4 py-2.5 sm:px-5">
        {NODES.map((node) => {
          const active = node.id === selectedNodeId;
          const live = node.activeIn.includes(preset);
          return (
            <button
              key={`pill-${node.id}`}
              type="button"
              onClick={() => setSelectedNodeId(node.id)}
              aria-pressed={active}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--color-accent-primary)] bg-[var(--color-background-card)] text-[var(--color-text-primary)] shadow-sm'
                  : 'border-[var(--color-border-subtle)] bg-transparent text-[var(--color-text-secondary)] hover:border-[var(--color-border-primary)]'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: node.accent, opacity: live ? 1 : 0.35 }}
                aria-hidden="true"
              />
              <span>{node.title}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Node Inspector + Verified Docs Links */}
      <div className="grid grid-cols-1 gap-4 p-5 sm:p-6 md:min-h-[240px] md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] bg-[var(--color-background-card)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: selectedNode.accent }}
              aria-hidden="true"
            />
            <h3 className="text-[18px] font-bold text-[var(--color-text-primary)]">
              {selectedNode.title}
            </h3>
            <span
              className="rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold"
              style={{
                borderColor: selectedNode.accent,
                color: 'var(--color-text-primary)',
                backgroundColor: 'var(--color-background-secondary)',
              }}
            >
              {selectedNode.statusByPreset[preset]}
            </span>
          </div>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            {selectedNode.summary}
          </p>
          <p className="mt-2.5 text-[14px] leading-snug text-[var(--color-text-muted)]">
            <strong className="text-[var(--color-text-primary)]">Profile note:</strong> {presetInfo.summary}
          </p>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-3">
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[#080d1c] px-3.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Runtime Configuration &amp; Architecture
            </div>
            <code className="mt-1 block overflow-x-auto font-mono text-[13px] text-cyan-200 whitespace-nowrap">
              {selectedNode.configByPreset[preset]}
            </code>
            <p className="mt-2 text-[12.5px] leading-snug text-slate-300">
              {selectedNode.architectureNote}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>Stage Documentation</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedNode.docs.map((doc) => (
                <a
                  key={doc.href}
                  href={doc.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] sm:min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3 py-1.5 text-[14px] font-semibold text-[var(--color-text-link)] hover:border-[var(--color-accent-primary)] hover:underline transition-colors"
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
