'use client';

import { useState, useEffect, useId, useRef, useCallback } from 'react';
import {
  BookOpen,
  ExternalLink,
  Pause,
  Play,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

type PipelinePreset = 'sdk-default' | 'sdk-hybrid' | 'wilds-prod';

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
  evalReceipt: string;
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
  { label: string; shortLabel: string; badge: string; tone: 'ok' | 'warn' | 'prod'; summary: string }
> = {
  'sdk-default': {
    label: '@framers/agentos SDK Default (dense)',
    shortLabel: 'SDK Default (dense)',
    badge: '26/30 (86.7%) · 24/28 direct · sweep-82/83',
    tone: 'ok',
    summary:
      'Default when cognitive memory is attached: Dense Vectors + MemoryGraph active, SQLite FTS5 & GraphRAG off. Predictable top-25 precision with zero reranker dependency.',
  },
  'sdk-hybrid': {
    label: 'SDK Opt-In Hybrid (unreranked RRF)',
    shortLabel: 'SDK Opt-In Hybrid',
    badge: '24–25/30 · 18/28 direct (dilution without reranker)',
    tone: 'warn',
    summary:
      'Turns on 60 dense + 60 SQLite FTS5 (3.0 ms leg) + 10 recency fused with 0.7/0.3 RRF and 1-hop graph context. Without a reranker, direct delivery dropped 24/28 → 18/28 on both 0.21.9 and 0.24.3.',
  },
  'wilds-prod': {
    label: 'Wilds.ai Production Stack',
    shortLabel: 'Wilds.ai Production',
    badge: 'FTS5 + Reserved Slots + HyDE + Rerank + GraphRAG',
    tone: 'prod',
    summary:
      'Production CompanionMemoryBridge pairs dense vectors with parallel SQLite FTS5 reserved lexical slots, HyDE, cross-source reranking, MemoryGraph, and two-layer GraphRAG world fallback.',
  },
};

/**
 * Pipeline nodes and preset-aware configurations verified against @framers/agentos
 * and framerslab/agentos-bench sweep-82 (0.21.9) and sweep-83 (0.24.3).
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
    activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'],
    statusByPreset: {
      'sdk-default': 'ACTIVE',
      'sdk-hybrid': 'ACTIVE',
      'wilds-prod': 'ACTIVE + HyDE',
    },
    configByPreset: {
      'sdk-default': "session.send('When did I order the photo album?')",
      'sdk-hybrid': "session.send('When did I order the photo album?') // query feeds dense + FTS5",
      'wilds-prod': 'CompanionMemoryBridge: query + optional HyDE expansion before parallel recall',
    },
    summary:
      'Incoming user message bound to userId and sessionId. In Wilds.ai production, CompanionMemoryBridge can also expand sparse queries via HyDE before parallel retrieval.',
    evalReceipt: 'agentos-bench LongMemEval-S Core 104 & Batch-0 (n = 30) tested with --turn-dates all.',
    docs: [
      { label: 'Turn Lifecycle', href: 'https://docs.agentos.sh/architecture/turn-lifecycle' },
      { label: 'Soul Entry Points', href: 'https://docs.agentos.sh/features/soul-entry-points' },
    ],
  },
  {
    id: 'dense',
    title: 'Dense Vectors',
    subtitle: 'text-embedding-3-small',
    x: 222,
    y: 24,
    w: 192,
    h: 66,
    accent: '#22d3ee',
    activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'],
    statusByPreset: {
      'sdk-default': 'DEFAULT ON (top-20)',
      'sdk-hybrid': 'ON (top-60 pool)',
      'wilds-prod': 'ON (semantic leg)',
    },
    configByPreset: {
      'sdk-default': "memory: { recall: { retrieval: 'dense' } } // default top-20 candidates",
      'sdk-hybrid': "memory: { recall: { retrieval: 'hybrid' } } // expands dense leg to 60 candidates",
      'wilds-prod': 'Wilds.ai CompanionMemoryBridge: dense semantic leg fused with reserved FTS5 slots',
    },
    summary:
      'Cosine semantic vector recall over episodic and semantic memory traces. This is the zero-config default in @framers/agentos when memory is attached.',
    evalReceipt: 'sweep-82/83: Dense-20 K4m delivered 24/28 direct hits (26/30 = 86.7%) on both 0.21.9 and 0.24.3.',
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
    activeIn: ['sdk-hybrid', 'wilds-prod'],
    statusByPreset: {
      'sdk-default': 'OPT-IN (OFF)',
      'sdk-hybrid': 'ON (3.0 ms · top-60)',
      'wilds-prod': 'ON (reserved slots)',
    },
    configByPreset: {
      'sdk-default': "// Inactive under default retrieval: 'dense' (opt in via retrieval: 'hybrid')",
      'sdk-hybrid': "memory: { recall: { retrieval: 'hybrid' } } // 60 FTS5 candidates, 0.7/0.3 RRF",
      'wilds-prod': 'Wilds.ai production: parallel memory_traces_fts BM25 leg with reserved lexical slots',
    },
    summary:
      'SQLite FTS5 full-text BM25 index for exact names, dates, and rare tokens. Executes in 3.0 ms median, but needs a reranker or reserved lexical slots to prevent crowding out dense hits.',
    evalReceipt: 'sweep-82/83: FTS5 executed on 30/30 cases in 3.0 ms median inside 218–248 ms full recall.',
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
    activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'],
    statusByPreset: {
      'sdk-default': 'DEFAULT ON',
      'sdk-hybrid': 'ON (+10 recency)',
      'wilds-prod': 'ON (decay + salience)',
    },
    configByPreset: {
      'sdk-default': 'CognitiveMemoryManager default: Ebbinghaus decay + 7-slot working memory',
      'sdk-hybrid': 'Adds top-10 recency candidates into 60+60+10 hybrid candidate pool',
      'wilds-prod': 'WildsMemoryFacade: Ebbinghaus decay + emotional salience weighting',
    },
    summary:
      'Scores traces by Ebbinghaus stability curves, recency, emotional salience, and 7-slot working memory (5–9 slots modulated by HEXACO traits in full cognition).',
    evalReceipt: 'agentos-bench Core 104: sol K4m scored 15/15 on knowledge-update questions.',
    docs: [
      { label: 'Working Memory', href: 'https://docs.agentos.sh/features/working-memory' },
      { label: 'Memory Consolidation', href: 'https://docs.agentos.sh/features/memory-consolidation' },
    ],
  },
  {
    id: 'memoryGraph',
    title: 'MemoryGraph',
    subtitle: 'Hebbian 3-hop links (5% budget)',
    x: 222,
    y: 276,
    w: 192,
    h: 66,
    accent: '#c084fc',
    activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'],
    statusByPreset: {
      'sdk-default': 'DEFAULT ON',
      'sdk-hybrid': 'ON (1-hop context)',
      'wilds-prod': 'ON (WildsMemoryFacade)',
    },
    configByPreset: {
      'sdk-default': 'Default ON when cognitive memory attaches (disabled: false, maxHops: 3, 5% budget)',
      'sdk-hybrid': 'Active with 1-hop graph context inside hybrid recall bundle',
      'wilds-prod': 'WildsMemoryFacade: CognitiveMemoryManager with associative graph enabled',
    },
    summary:
      'Associative knowledge graph linking co-activated episodic and semantic traces (disabled: false, maxHops: 3, Hebbian rate 0.1). Enabled automatically whenever cognitive memory is attached.',
    evalReceipt: 'Near-zero overhead associative expansion; enableGraphActivation weight stays opt-in.',
    docs: [
      { label: 'Cognitive Memory', href: 'https://docs.agentos.sh/features/cognitive-memory' },
      { label: 'Memory Storage', href: 'https://docs.agentos.sh/features/memory-storage' },
    ],
  },
  {
    id: 'graphRag',
    title: 'GraphRAG Engine',
    subtitle: 'Entity + Louvain communities',
    x: 222,
    y: 358,
    w: 192,
    h: 66,
    accent: '#f472b6',
    activeIn: ['wilds-prod'],
    statusByPreset: {
      'sdk-default': 'OPT-IN (OFF)',
      'sdk-hybrid': 'OPT-IN (OFF)',
      'wilds-prod': 'ON (world fallback)',
    },
    configByPreset: {
      'sdk-default': '// Inactive (undefined by default in @framers/agentos SDK)',
      'sdk-hybrid': '// Inactive unless explicitly configured alongside hybrid recall',
      'wilds-prod': 'WildsGraphRAGService: world base + session overlay fallback when < 2 semantic hits',
    },
    summary:
      'Extracts structured entities, relations, and Louvain communities. Opt-in in @framers/agentos to avoid extra ingest LLM cost; enabled on Wilds.ai as a world-lore fallback when < 2 semantic traces hit.',
    evalReceipt: 'Not invoked in bare SDK LongMemEval sweeps; isolates structured world lore in Wilds.ai.',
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
    activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'],
    statusByPreset: {
      'sdk-default': 'DENSE RANK ONLY',
      'sdk-hybrid': '0.7/0.3 RRF (NO RERANK)',
      'wilds-prod': 'CROSS-SOURCE RERANK',
    },
    configByPreset: {
      'sdk-default': 'Dense cosine scoring only (reranker.reason = "none_configured")',
      'sdk-hybrid': '0.7 / 0.3 Reciprocal Rank Fusion (rrfK = 60), no reranker configured',
      'wilds-prod': 'Wilds.ai CompanionMemoryBridge: reserved lexical slots + cross-source reranking',
    },
    summary:
      'Merges candidate pools into the final prompt window. In sweep-82/83, unreranked 60+60+10 RRF diluted direct hits from 24/28 to 18/28; Wilds.ai mitigates this with reserved lexical slots and cross-source reranking.',
    evalReceipt: 'sweep-82/83: Unreranked RRF 18/28 direct hits vs Dense-20 24/28 direct hits on 0.21.9 & 0.24.3.',
    docs: [
      { label: 'Adaptive Memory Router', href: 'https://docs.agentos.sh/features/adaptive-memory-router' },
      { label: 'Hybrid Retriever', href: 'https://docs.agentos.sh/architecture/hybrid-retriever' },
    ],
  },
  {
    id: 'contextBlock',
    title: '6,400-Tok Split Block',
    subtitle: 'Injected GMI turn context',
    x: 714,
    y: 162,
    w: 170,
    h: 76,
    accent: '#22d3ee',
    activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'],
    statusByPreset: {
      'sdk-default': 'SPLIT (0.22+ DEFAULT)',
      'sdk-hybrid': 'SPLIT (~3,640 med tok)',
      'wilds-prod': 'GMI CONTEXT BLOCK',
    },
    configByPreset: {
      'sdk-default': 'memory: { recall: { budget: { totalTokens: 6400 } } } // split message in 0.22+',
      'sdk-hybrid': '6,400-token budget; sweep-82/83 median 3,624–3,640 wire tokens',
      'wilds-prod': 'Injects reranked memory + optional world overlay block into companion turn',
    },
    summary:
      'Packs winning traces into a dedicated split memory message inside the 6,400-token budget (default since @framers/agentos@0.22.0) before the GMI LLM core generates its reply.',
    evalReceipt: 'sweep-83: 0.21.9 → 0.24.3 split default held dense K4m at 26/30 (86.7%) with 3,708 median wire tokens.',
    docs: [
      { label: 'GMI vs Agent Study', href: 'https://docs.agentos.sh/benchmarks/gmi-vs-agent' },
      { label: 'Benchmarks Overview', href: 'https://docs.agentos.sh/benchmarks' },
    ],
  },
];

const EDGES: PipelineEdgeSpec[] = [
  { id: 'q-dense', from: 'query', to: 'dense', d: 'M 164,186 C 192,186 190,57 222,57', accent: '#22d3ee', activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'], dur: '2.0s' },
  { id: 'q-fts5', from: 'query', to: 'fts5', d: 'M 164,193 C 192,193 192,141 222,141', accent: '#34d399', activeIn: ['sdk-hybrid', 'wilds-prod'], dur: '1.7s' },
  { id: 'q-recency', from: 'query', to: 'recency', d: 'M 164,202 C 192,202 192,225 222,225', accent: '#fbbf24', activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'], dur: '2.3s' },
  { id: 'q-mgraph', from: 'query', to: 'memoryGraph', d: 'M 164,210 C 192,210 190,309 222,309', accent: '#c084fc', activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'], dur: '2.5s' },
  { id: 'q-grag', from: 'query', to: 'graphRag', d: 'M 164,218 C 192,218 188,391 222,391', accent: '#f472b6', activeIn: ['wilds-prod'], dur: '2.8s' },
  { id: 'dense-f', from: 'dense', to: 'fusion', d: 'M 414,57 C 450,57 448,184 486,184', accent: '#22d3ee', activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'], dur: '2.0s' },
  { id: 'fts5-f', from: 'fts5', to: 'fusion', d: 'M 414,141 C 450,141 450,193 486,193', accent: '#34d399', activeIn: ['sdk-hybrid', 'wilds-prod'], dur: '1.7s' },
  { id: 'rec-f', from: 'recency', to: 'fusion', d: 'M 414,225 C 450,225 450,202 486,202', accent: '#fbbf24', activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'], dur: '2.3s' },
  { id: 'mg-f', from: 'memoryGraph', to: 'fusion', d: 'M 414,309 C 450,309 448,210 486,210', accent: '#c084fc', activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'], dur: '2.5s' },
  { id: 'grag-f', from: 'graphRag', to: 'fusion', d: 'M 414,391 C 450,391 446,218 486,218', accent: '#f472b6', activeIn: ['wilds-prod'], dur: '2.8s' },
  { id: 'f-ctx', from: 'fusion', to: 'contextBlock', d: 'M 660,200 L 714,200', accent: '#38bdf8', activeIn: ['sdk-default', 'sdk-hybrid', 'wilds-prod'], dur: '1.5s' },
];

/**
 * Interactive animated SVG comparing memory recall and graph pipelines across three real
 * runtime presets: `@framers/agentos` SDK default (`dense`), SDK opt-in unreranked `hybrid`,
 * and `Wilds.ai` production (`CompanionMemoryBridge` + `WildsGraphRAGService`).
 *
 * - Initializes with motion paused for SSR / `prefers-reduced-motion` safety, enabling SMIL
 *   flow packets after hydration when reduced motion is off.
 * - Uses `role="group"` on the SVG root, visible keyboard focus outlines, arrow-key navigation
 *   locked to the focused node, and preset-aware configuration readouts with verified doc links.
 */
export function GmiHybridPipelineSvg() {
  const uid = useId().replace(/:/g, '');
  const [preset, setPreset] = useState<PipelinePreset>('sdk-default');
  const [selectedNodeId, setSelectedNodeId] = useState<PipelineNodeId>('fts5');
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
          aria-label="Compare memory recall presets"
        >
          {(['sdk-default', 'sdk-hybrid', 'wilds-prod'] as const).map((key) => {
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
        <div className="flex items-center gap-2 text-[13.5px] text-slate-200">
          {presetInfo.tone === 'warn' ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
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
          aria-label={`Interactive GMI memory recall pipeline diagram showing ${presetInfo.label}. Click or focus any stage node to inspect its preset configuration and documentation links.`}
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
                {/* Top accent bar */}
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
          Switch presets above to compare active paths across <code className="font-mono text-cyan-200">@framers/agentos</code> and <code className="font-mono text-pink-200">Wilds.ai</code>. Click or press arrow keys on any stage node to inspect its preset-specific config and docs.
        </p>
      </div>

      {/* Single-row scrollable quick-select stage pills (great on 390px mobile) */}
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
          <p className="mt-2.5 text-[13.5px] leading-snug text-[var(--color-text-muted)]">
            <strong className="text-[var(--color-text-primary)]">Preset note:</strong> {presetInfo.summary}
          </p>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-3">
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[#080d1c] px-3.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active Preset Configuration &amp; Telemetry
            </div>
            <code className="mt-1 block overflow-x-auto font-mono text-[13px] text-cyan-200 whitespace-nowrap">
              {selectedNode.configByPreset[preset]}
            </code>
            <p className="mt-2 text-[12.5px] leading-snug text-slate-300">
              {selectedNode.evalReceipt}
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
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3 py-1.5 text-[13.5px] font-semibold text-[var(--color-text-link)] hover:border-[var(--color-accent-primary)] hover:underline transition-colors"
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
