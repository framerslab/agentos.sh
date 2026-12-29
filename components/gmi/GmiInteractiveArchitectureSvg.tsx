'use client';

import { useState, useEffect, useCallback, useId, useRef } from 'react';
import { useTranslations } from 'next-intl';
import {
  Brain,
  Cpu,
  Database,
  ExternalLink,
  Fingerprint,
  Radio,
  Shield,
  Workflow,
  Wrench,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ArrowDownUp,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

export type GmiLayerId =
  | 'channels'
  | 'guardrails'
  | 'tools'
  | 'orchestration'
  | 'memory'
  | 'personality'
  | 'llmCore';

type FlowMode = 'loop' | 'inbound' | 'outbound';

interface DocLink {
  label: string;
  href: string;
}

interface LayerFeature {
  name: string;
  detail: string;
}

interface GmiLayerSpec {
  id: GmiLayerId;
  order: number;
  shortName: string;
  title: string;
  tagline: string;
  status: string;
  accent: string;
  accentSoft: string;
  radius: number;
  railY: number;
  icon: typeof Brain;
  summary: string;
  configHook: string;
  runtimeNote: string;
  features: LayerFeature[];
  docs: DocLink[];
}

/**
 * Seven concentric GMI runtime layers (outermost ingress -> innermost LLM core).
 * Every documentation link targets a live docs.agentos.sh route.
 */
const GMI_LAYERS: GmiLayerSpec[] = [
  {
    id: 'channels',
    order: 1,
    shortName: 'Channels & Sessions',
    title: '01 · Channels & Session Lifecycles',
    tagline: 'Ingress, identity binding, and streaming egress',
    status: '37 Adapters',
    accent: '#38bdf8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    radius: 214,
    railY: 54,
    icon: Radio,
    summary:
      'Routes user turns from web, Discord, Telegram, Slack, WhatsApp, and live voice (STT/TTS) into isolated per-session GMI lifecycles and streams typed deltas back out.',
    configHook: "mind.session('session-1', { userId: 'user-42' })",
    runtimeNote:
      'Every turn preserves userId + sessionId boundaries so episodic memory can span multiple sessions without leaking across users.',
    features: [
      { name: '37 Channel Adapters', detail: 'Unified ingress across web, chat platforms, webhooks, and telephony.' },
      { name: 'Streaming Chunk Protocol', detail: 'Typed TEXT_DELTA, TOOL_CALL, and REASONING chunks via async iterators.' },
      { name: 'Voice & Multimodal I/O', detail: 'Streaming STT/TTS pipelines with barge-in and content-safe audio hooks.' },
      { name: 'Per-User Session Binding', detail: 'Clean separation between short-term session history and long-term user memory.' },
    ],
    docs: [
      { label: 'Turn Lifecycle', href: 'https://docs.agentos.sh/architecture/turn-lifecycle' },
      { label: 'Streaming Semantics', href: 'https://docs.agentos.sh/architecture/streaming-semantics' },
      { label: 'GMI Architecture', href: 'https://docs.agentos.sh/architecture/gmi' },
    ],
  },
  {
    id: 'guardrails',
    order: 2,
    shortName: 'Guardrails & Safety',
    title: '02 · Input & Output Guardrails',
    tagline: 'Policy checks on ingress, streaming, and completed replies',
    status: '6 Opt-In Packs',
    accent: '#fb923c',
    accentSoft: 'rgba(251, 146, 60, 0.16)',
    radius: 184,
    railY: 122,
    icon: Shield,
    summary:
      'Wraps ingress and egress with opt-in policy gates covering PII redaction, grounding checks, topic boundaries, and forged-code validation. Packs opt into streaming validation or run on completed replies depending on configuration.',
    configHook: 'guardrails: { packs: ["pii", "grounding", "code-safety"] }',
    runtimeNote:
      'Input guardrails filter user turns before memory writes; streaming-enabled packs inspect chunks in flight while final-pass packs validate completed replies.',
    features: [
      { name: 'PII & Secret Redaction', detail: 'Masks credentials and sensitive identifiers before storage or logging.' },
      { name: 'Grounding & Topic Gates', detail: 'Flags unsupported claims and enforces domain policy boundaries.' },
      { name: 'Streaming vs Final Checks', detail: 'Choose low-latency chunk inspection or full-reply policy verification per pack.' },
      { name: 'Static Code Safety', detail: 'Audits emergent forged tools before runtime execution.' },
    ],
    docs: [
      { label: 'Guardrails Overview', href: 'https://docs.agentos.sh/features/guardrails' },
      { label: 'Guardrails Architecture', href: 'https://docs.agentos.sh/features/guardrails-architecture' },
    ],
  },
  {
    id: 'tools',
    order: 3,
    shortName: 'Emergent Forge & Tools',
    title: '03 · Emergent Forge & Capability Discovery',
    tagline: 'Tiered semantic tool loading and runtime tool synthesis',
    status: 'Opt-In Forge',
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.16)',
    radius: 155,
    railY: 190,
    icon: Wrench,
    summary:
      'Loads only relevant tools via tiered semantic discovery, and lets GMIs synthesize and vet new JavaScript tools at runtime. The default executor runs in-process via node:vm (not a hard security boundary); pair with the optional QuickJS WASM executor for strict isolation.',
    configHook: 'emergent: { enabled: true } // default: node:vm; optional QuickJS WASM',
    runtimeNote:
      'agentos-bench Core 104: exposing read_memory_page triggered 36 extra calls on gpt-4o-mini (55.8%) vs +1 extra request on gpt-6.2-sol (82.7%). Match tool exposure to model tier.',
    features: [
      { name: 'Runtime Tool Forging', detail: 'Synthesizes new JS tools with dual-judge safety & correctness vetting.' },
      { name: 'Configurable Execution', detail: 'Fast in-process node:vm default with optional QuickJS WASM isolation.' },
      { name: 'Tiered Discovery', detail: 'Injects only relevant tool schemas to keep context prompts compact.' },
      { name: 'Skills, Tools & MCP', detail: 'Unified extension registry across native tools, skills, and MCP servers.' },
    ],
    docs: [
      { label: 'Emergent Capabilities', href: 'https://docs.agentos.sh/features/emergent-capabilities' },
      { label: 'Tool Calling & Loading', href: 'https://docs.agentos.sh/architecture/tool-calling-and-loading' },
      { label: 'Self-Extension', href: 'https://docs.agentos.sh/architecture/self-extension' },
    ],
  },
  {
    id: 'orchestration',
    order: 4,
    shortName: 'Orchestration & Agency',
    title: '04 · Orchestration, Agencies & AgentGraph',
    tagline: 'Multi-step loops, specialist spawning, and checkpoint DAGs',
    status: 'Core Runtime',
    accent: '#c084fc',
    accentSoft: 'rgba(192, 132, 252, 0.16)',
    radius: 127,
    railY: 258,
    icon: Workflow,
    summary:
      'Coordinates single-GMI multi-step execution as well as multi-GMI Agencies using sequential, parallel, debate, review-loop, hierarchical delegation, and checkpointed AgentGraph DAGs.',
    configHook: "agency({ strategy: 'review-loop', agents: { researcher, critic } })",
    runtimeNote:
      'Supports deterministic checkpoint fork/resume so long-running missions survive restarts without losing reasoning traces.',
    features: [
      { name: 'Multi-GMI Agencies', detail: 'Coordinate specialized minds with shared or scoped memory channels.' },
      { name: 'AgentGraph DAGs', detail: 'Explicit branching, cyclic review loops, and resumable state checkpoints.' },
      { name: 'Step & Spend Guardrails', detail: 'Hard maxSteps and token/USD circuit breakers on every turn loop.' },
      { name: 'Adaptive Self-Evolution', detail: 'Bounded prompt/trait updates across sessions under explicit constraints.' },
    ],
    docs: [
      { label: 'Agencies Architecture', href: 'https://docs.agentos.sh/architecture/agencies' },
      { label: 'AgentGraph DAGs', href: 'https://docs.agentos.sh/features/agent-graph' },
      { label: 'Agency API', href: 'https://docs.agentos.sh/features/agency-api' },
    ],
  },
  {
    id: 'memory',
    order: 5,
    shortName: 'Cognitive Memory',
    title: '05 · Cognitive Memory, MemoryGraph & Hybrid Search',
    tagline: 'Ebbinghaus decay, 7-slot working memory, and opt-in FTS5/GraphRAG',
    status: 'Attach via memory',
    accent: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.16)',
    radius: 99,
    railY: 326,
    icon: Database,
    summary:
      'Attaching cognitive memory equips a GMI with Ebbinghaus decay, 7-slot working memory, episodic-to-semantic consolidation, dense vector recall, and associative MemoryGraph links; SQLite FTS5 hybrid search (paired with a reranker) and GraphRAGEngine overlays attach separately when needed.',
    configHook: "memory: { recall: { budget: { totalTokens: 6400 }, retrieval: 'dense' } }",
    runtimeNote:
      'Modular recall tiers scale from sub-millisecond local vector + MemoryGraph lookup to parallel SQLite FTS5 hybrid retrieval, cross-encoder reranking, and GraphRAG community overlays.',
    features: [
      { name: 'Associative MemoryGraph', detail: '3-hop Hebbian co-activation graph linking related episodic and semantic traces.' },
      { name: 'Ebbinghaus & Consolidation', detail: 'Eight cognitive mechanisms including reconsolidation and retrieval-induced forgetting.' },
      { name: 'SQLite FTS5 Hybrid Search', detail: '3 ms local BM25 lexical index paired with semantic vectors and reranking.' },
      { name: 'GraphRAG World & Doc Overlay', detail: 'Entity extraction and Louvain community graphs for multi-hop reasoning.' },
    ],
    docs: [
      { label: 'Cognitive Memory', href: 'https://docs.agentos.sh/features/cognitive-memory' },
      { label: 'Memory Consolidation', href: 'https://docs.agentos.sh/features/memory-consolidation' },
      { label: 'Hybrid Retriever', href: 'https://docs.agentos.sh/architecture/hybrid-retriever' },
    ],
  },
  {
    id: 'personality',
    order: 6,
    shortName: 'HEXACO Persona & Mood',
    title: '06 · HEXACO Persona, SOUL.md & PAD Mood',
    tagline: 'Six-factor personality traits and live affective state',
    status: 'light / full Profile',
    accent: '#f472b6',
    accentSoft: 'rgba(244, 114, 182, 0.16)',
    radius: 71,
    railY: 394,
    icon: Fingerprint,
    summary:
      'Binds each GMI to a SOUL.md identity, six HEXACO personality dimensions, and Pleasure-Arousal-Dominance (PAD) mood vectors that modulate memory encoding, working-memory slots (5–9), and response voice.',
    configHook: "souledAgent({ soul: './agent-workspace', runtime: 'gmi', cognition: 'light' })",
    runtimeNote:
      'Use cognition: "light" for clean deterministic recall pipelines, or cognition: "full" for live HEXACO + PAD emotional modulation in characters.',
    features: [
      { name: 'SOUL.md Identity Files', detail: 'Portable markdown workspace defining core values, voice, and hard persona facts.' },
      { name: '6-Factor HEXACO Traits', detail: 'Modulates encoding weights, exploration, and working-memory capacity (5–9 slots).' },
      { name: 'Live PAD Mood State', detail: 'Tracks Pleasure, Arousal, and Dominance shifts across multi-turn interactions.' },
      { name: 'Persona Eval Harness', detail: 'Open-source agentos-bench suite tests anti-sycophancy, paraphrase recall, and boundaries.' },
    ],
    docs: [
      { label: 'HEXACO Personality', href: 'https://docs.agentos.sh/features/hexaco-personality' },
      { label: 'Personas', href: 'https://docs.agentos.sh/features/personas' },
      { label: 'SOUL Files', href: 'https://docs.agentos.sh/features/soul-files' },
    ],
  },
  {
    id: 'llmCore',
    order: 7,
    shortName: 'LLM Core & Router',
    title: '07 · Multi-Provider LLM Core & Failover',
    tagline: '15 providers, automatic fallback chains, and structured outputs',
    status: '15 Providers',
    accent: '#fbbf24',
    accentSoft: 'rgba(251, 191, 36, 0.16)',
    radius: 40,
    railY: 462,
    icon: Cpu,
    summary:
      'Executes inference across OpenAI (Responses & Chat Completions), Anthropic, Gemini, Groq, Ollama, and OpenRouter with automatic key rotation, fallback chains, and Zod-validated structured outputs.',
    configHook: "provider: 'openai', model: 'gpt-6.2-sol'",
    runtimeNote:
      'Provider-agnostic inference decouples persistent persona state and cognitive memory from any single model vendor, letting teams upgrade frontier or local models without migrating agent memory.',
    features: [
      { name: '15 LLM Providers', detail: 'Swap cloud frontier models and local Ollama weights without rewriting agent code.' },
      { name: 'Key Rotation & Failover', detail: 'Automatic rate-limit rotation and multi-provider fallback routing.' },
      { name: 'Responses & Chat APIs', detail: 'Native support for reasoning effort controls and parallel tool calls.' },
      { name: 'Typed Structured Output', detail: 'Schema-enforced JSON generation with retry recovery.' },
    ],
    docs: [
      { label: 'LLM Providers', href: 'https://docs.agentos.sh/architecture/llm-providers' },
      { label: 'Key Rotation', href: 'https://docs.agentos.sh/architecture/key-rotation' },
      { label: 'GMI vs agent, the study plan', href: 'https://docs.agentos.sh/benchmarks/gmi-vs-agent' },
    ],
  },
];

const CX = 244;
const CY = 268;
const RAIL_X = 486;
const RAIL_W = 198;
const RAIL_H = 48;

/**
 * Computes a clean orthogonal leader line from a concentric ring's right-arc anchor
 * to its stacked side-rail callout pill. The staggered elbow X (`468 - |order - 4| * 14`)
 * fans vertical segments symmetrically around the center layer (order 4) so no two
 * leader stems ever overlap visually.
 */
function leaderPathForLayer(layer: GmiLayerSpec): { path: string; anchorX: number; anchorY: number } {
  const angleDeg = -66 + (layer.order - 1) * 22;
  const rad = (angleDeg * Math.PI) / 180;
  const anchorX = CX + layer.radius * Math.cos(rad);
  const anchorY = CY + layer.radius * Math.sin(rad);
  const targetX = RAIL_X;
  const targetY = layer.railY + RAIL_H / 2;
  const elbowX = 468 - Math.abs(layer.order - 4) * 14;
  const path = `M ${anchorX.toFixed(1)},${anchorY.toFixed(1)} L ${elbowX.toFixed(1)},${anchorY.toFixed(1)} L ${elbowX.toFixed(1)},${targetY.toFixed(1)} L ${targetX.toFixed(1)},${targetY.toFixed(1)}`;
  return { path, anchorX, anchorY };
}

/**
 * Interactive 7-layer animated SVG schematic for the AgentOS Generalized Mind Instance (GMI).
 *
 * - Initializes with motion paused for SSR / `prefers-reduced-motion` safety, then enables
 *   SVG SMIL motion packets after hydration when reduced motion is not requested.
 * - Uses `role="group"` on the SVG root so screen readers expose every concentric ring and
 *   side-rail pill as interactive buttons with distinct keyboard focus rings and roving
 *   arrow-key navigation tied to the focused control.
 * - Resolves localized layer names and descriptions from `next-intl` (`gmiSection.layers.*`)
 *   while exposing full runtime capabilities, config hooks, and verified `docs.agentos.sh` links.
 *
 * @param props.initialLayer Initial selected GMI layer (defaults to `'memory'`).
 * @param props.showLayerCards When true, renders a synchronized 7-card quick-access grid below.
 */
export function GmiInteractiveArchitectureSvg({
  initialLayer = 'memory',
  showLayerCards = false,
  hideDiagram = false,
}: {
  initialLayer?: GmiLayerId;
  showLayerCards?: boolean;
  hideDiagram?: boolean;
}) {
  const tGmi = useTranslations('gmiSection');
  const uid = useId().replace(/:/g, '');
  const [activeId, setActiveId] = useState<GmiLayerId>(initialLayer);
  const [hoveredId, setHoveredId] = useState<GmiLayerId | null>(null);
  const [focusedControl, setFocusedControl] = useState<string | null>(null);
  const [flowMode, setFlowMode] = useState<FlowMode>('loop');
  // SSR-safe: start paused so static HTML never animates under prefers-reduced-motion before hydration.
  const [isPlaying, setIsPlaying] = useState(false);

  const ringRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const railRefs = useRef<Record<string, SVGGElement | null>>({});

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

  const activeIndex = GMI_LAYERS.findIndex((l) => l.id === activeId);
  const activeLayer = GMI_LAYERS[activeIndex] ?? GMI_LAYERS[0];
  const ActiveIcon = activeLayer.icon;

  const localizedName = useCallback(
    (layer: GmiLayerSpec) => {
      try {
        return tGmi(`layers.${layer.id}.name`);
      } catch {
        return layer.shortName;
      }
    },
    [tGmi],
  );

  const localizedDescription = useCallback(
    (layer: GmiLayerSpec) => {
      try {
        return tGmi(`layers.${layer.id}.description`);
      } catch {
        return layer.summary;
      }
    },
    [tGmi],
  );

  const stepLayer = useCallback(
    (delta: number) => {
      const next = (activeIndex + delta + GMI_LAYERS.length) % GMI_LAYERS.length;
      setActiveId(GMI_LAYERS[next].id);
    },
    [activeIndex],
  );

  const handleKeyNav = useCallback(
    (e: React.KeyboardEvent, layerId: GmiLayerId, group: 'ring' | 'rail') => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setActiveId(layerId);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const curIdx = GMI_LAYERS.findIndex((l) => l.id === layerId);
        const nextLayer = GMI_LAYERS[(curIdx + 1) % GMI_LAYERS.length];
        setActiveId(nextLayer.id);
        const targetEl = group === 'ring' ? ringRefs.current[nextLayer.id] : railRefs.current[nextLayer.id];
        targetEl?.focus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const curIdx = GMI_LAYERS.findIndex((l) => l.id === layerId);
        const prevLayer = GMI_LAYERS[(curIdx - 1 + GMI_LAYERS.length) % GMI_LAYERS.length];
        setActiveId(prevLayer.id);
        const targetEl = group === 'ring' ? ringRefs.current[prevLayer.id] : railRefs.current[prevLayer.id];
        targetEl?.focus();
      }
    },
    [],
  );

  const glowId = `gmi-glow-${uid}`;
  const gridId = `gmi-grid-${uid}`;
  const coreGradId = `gmi-core-${uid}`;
  const inboundActive = flowMode === 'loop' || flowMode === 'inbound';
  const outboundActive = flowMode === 'loop' || flowMode === 'outbound';

  return (
    <div className="mt-8">
      {hideDiagram && showLayerCards && (
        <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {GMI_LAYERS.map((layer) => {
            const Icon = layer.icon;
            const isActive = layer.id === activeId;
            return (
              <button
                key={`top-card-${layer.id}`}
                type="button"
                onClick={() => setActiveId(layer.id)}
                aria-pressed={isActive}
                className={`flex min-h-[52px] flex-col items-start justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-background-primary)] shadow-xs'
                    : 'border-[var(--color-border-primary)] bg-[var(--color-background-primary)] hover:border-[var(--ao-edge)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      backgroundColor: layer.accentSoft,
                      borderColor: layer.accent,
                      color: 'var(--color-text-primary)',
                    }}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                    0{layer.order} · {localizedName(layer)}
                  </span>
                </span>
                <span className="mt-1.5 text-[14px] leading-[1.4] text-[var(--color-text-secondary)]">
                  {layer.tagline}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-sm">
        {!hideDiagram && (
        <>
        {/* Compact single-row interactive control bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#070c1b] px-4 py-3 text-slate-200 sm:px-5">
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto" role="group" aria-label="Turn signal flow mode">
            {(
              [
                { id: 'loop', label: 'Full Turn Loop', icon: ArrowDownUp },
                { id: 'inbound', label: 'Inbound Recall', icon: ArrowDown },
                { id: 'outbound', label: 'Outbound Stream', icon: ArrowUp },
              ] as const
            ).map((mode) => {
              const Icon = mode.icon;
              const selected = flowMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setFlowMode(mode.id)}
                  aria-pressed={selected}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200'
                      : 'border-white/15 bg-white/[0.04] text-slate-300 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-pressed={isPlaying}
              aria-label={isPlaying ? 'Pause architecture animation' : 'Play architecture animation'}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[13px] font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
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

            <div className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.04]">
              <button
                type="button"
                onClick={() => stepLayer(-1)}
                aria-label="Previous GMI layer"
                className="inline-flex min-h-[36px] min-w-[34px] items-center justify-center rounded-l-lg text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="px-2 font-mono text-[12.5px] font-semibold tabular-nums text-cyan-200">
                0{activeLayer.order} / 07
              </span>
              <button
                type="button"
                onClick={() => stepLayer(1)}
                aria-label="Next GMI layer"
                className="inline-flex min-h-[36px] min-w-[34px] items-center justify-center rounded-r-lg text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Main stacked showcase: Full-width Animated SVG Blueprint on top + 2-column Live Inspector below */}
        <div className="flex flex-col">
          {/* Interactive Animated SVG Canvas */}
          <div className="relative bg-[#050914] p-3 sm:p-6 border-b border-[var(--color-border-subtle)]">
            <svg
              viewBox="0 0 700 536"
              role="group"
              aria-label="Interactive 7-layer AgentOS Generalized Mind Instance architecture diagram. Use Tab and Arrow keys or click any concentric ring or numbered layer pill to inspect capabilities and documentation links."
              className="mx-auto h-auto w-full max-w-[780px] select-none"
            >
              <defs>
                <pattern id={gridId} width="24" height="24" patternUnits="userSpaceOnUse">
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.08)"
                    strokeWidth="0.75"
                  />
                </pattern>
                <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="4.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <radialGradient id={coreGradId} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={activeLayer.accent} stopOpacity="0.34" />
                  <stop offset="55%" stopColor={activeLayer.accent} stopOpacity="0.09" />
                  <stop offset="100%" stopColor="#050914" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Blueprint grid & ambient active-layer aura */}
              <rect x="0" y="0" width="700" height="536" rx="14" fill="#060b18" />
              <rect x="0" y="0" width="700" height="536" rx="14" fill={`url(#${gridId})`} />
              <circle cx={CX} cy={CY} r="236" fill={`url(#${coreGradId})`} />

              {/* Static directional turn-spine rails (stay visibly distinct even when motion is paused) */}
              <line
                x1="16"
                y1={CY}
                x2="466"
                y2={CY}
                stroke="rgba(148,163,184,0.14)"
                strokeDasharray="3 5"
                strokeWidth="1"
              />
              {/* Inbound top spine (Ingress -> Core) */}
              <line
                x1={CX}
                y1="30"
                x2={CX}
                y2={CY - 30}
                stroke={inboundActive ? '#38bdf8' : 'rgba(148,163,184,0.2)'}
                strokeWidth={inboundActive ? 2.2 : 1}
                strokeDasharray={inboundActive ? undefined : '3 5'}
                opacity={inboundActive ? 0.85 : 0.35}
              />
              {inboundActive && (
                <polygon
                  points={`${CX},${CY - 30} ${CX - 5},${CY - 39} ${CX + 5},${CY - 39}`}
                  fill="#38bdf8"
                  opacity="0.95"
                />
              )}
              {/* Outbound bottom spine (Core -> Streamed Response) */}
              <line
                x1={CX}
                y1={CY + 30}
                x2={CX}
                y2="504"
                stroke={outboundActive ? '#c084fc' : 'rgba(148,163,184,0.2)'}
                strokeWidth={outboundActive ? 2.2 : 1}
                strokeDasharray={outboundActive ? undefined : '3 5'}
                opacity={outboundActive ? 0.85 : 0.35}
              />
              {outboundActive && (
                <polygon
                  points={`${CX},504 ${CX - 5},495 ${CX + 5},495`}
                  fill="#c084fc"
                  opacity="0.95"
                />
              )}

              {/* Top Ingress & Bottom Egress turn-spine badges */}
              <g>
                <rect
                  x={CX - 78}
                  y="6"
                  width="156"
                  height="22"
                  rx="11"
                  fill={inboundActive ? '#0d1c3a' : '#0a1020'}
                  stroke={inboundActive ? '#38bdf8' : 'rgba(148,163,184,0.25)'}
                  strokeWidth={inboundActive ? 1.4 : 1}
                  opacity={inboundActive ? 1 : 0.5}
                />
                <text
                  x={CX}
                  y="20.5"
                  textAnchor="middle"
                  fill={inboundActive ? '#bae6fd' : '#64748b'}
                  fontSize="10.5"
                  fontWeight="700"
                  letterSpacing="0.06em"
                >
                  USER TURN INGRESS
                </text>
                <rect
                  x={CX - 78}
                  y="508"
                  width="156"
                  height="22"
                  rx="11"
                  fill={outboundActive ? '#1a1036' : '#0a1020'}
                  stroke={outboundActive ? '#c084fc' : 'rgba(148,163,184,0.25)'}
                  strokeWidth={outboundActive ? 1.4 : 1}
                  opacity={outboundActive ? 1 : 0.5}
                />
                <text
                  x={CX}
                  y="522.5"
                  textAnchor="middle"
                  fill={outboundActive ? '#e9d5ff' : '#64748b'}
                  fontSize="10.5"
                  fontWeight="700"
                  letterSpacing="0.06em"
                >
                  STREAMED RESPONSE
                </text>
              </g>

              {/* Concentric rings (outermost to innermost so innermost hit targets sit cleanly on top) */}
              {GMI_LAYERS.map((layer) => {
                const isActive = layer.id === activeId;
                const isHovered = layer.id === hoveredId;
                const isRingFocused = focusedControl === `ring-${layer.id}`;
                const isCore = layer.id === 'llmCore';
                const ringStrokeWidth = isCore ? 24 : 20;
                const name = localizedName(layer);

                return (
                  <g key={layer.id}>
                    {/* Soft ring band */}
                    <circle
                      cx={CX}
                      cy={CY}
                      r={layer.radius}
                      fill={isCore ? 'rgba(251, 191, 36, 0.14)' : 'none'}
                      stroke={layer.accent}
                      strokeWidth={ringStrokeWidth}
                      opacity={isActive ? 0.34 : isHovered || isRingFocused ? 0.24 : 0.11}
                      style={{ transition: 'opacity 220ms ease' }}
                    />

                    {/* Precision inner vector rail */}
                    <circle
                      cx={CX}
                      cy={CY}
                      r={layer.radius}
                      fill="none"
                      stroke={layer.accent}
                      strokeWidth={isActive ? 2.4 : isHovered ? 1.8 : 1.1}
                      strokeDasharray={isActive ? '8 5' : undefined}
                      opacity={isActive ? 0.96 : isHovered ? 0.78 : 0.42}
                      filter={isActive ? `url(#${glowId})` : undefined}
                      style={{ transition: 'opacity 220ms ease, stroke-width 220ms ease' }}
                    >
                      {isActive && isPlaying && (
                        <animate
                          attributeName="stroke-dashoffset"
                          from="0"
                          to="-52"
                          dur="2.8s"
                          repeatCount="indefinite"
                        />
                      )}
                    </circle>

                    {/* Distinct visible keyboard focus ring */}
                    {isRingFocused && (
                      <circle
                        cx={CX}
                        cy={CY}
                        r={layer.radius + 5}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth={2}
                        strokeDasharray="5 3"
                        className="pointer-events-none"
                      />
                    )}

                    {/* Clickable & keyboard-focusable transparent ring hit zone */}
                    <circle
                      ref={(el) => {
                        ringRefs.current[layer.id] = el;
                      }}
                      cx={CX}
                      cy={CY}
                      r={layer.radius}
                      fill={isCore ? 'transparent' : 'none'}
                      stroke="transparent"
                      strokeWidth={ringStrokeWidth + 6}
                      className="cursor-pointer focus:outline-none"
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect Layer ${layer.order}: ${name}`}
                      aria-pressed={isActive}
                      onClick={() => setActiveId(layer.id)}
                      onMouseEnter={() => setHoveredId(layer.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setFocusedControl(`ring-${layer.id}`)}
                      onBlur={() => setFocusedControl(null)}
                      onKeyDown={(e) => handleKeyNav(e, layer.id, 'ring')}
                    />

                    {/* Number chip on left edge of each ring for quick spatial scanning */}
                    {!isCore && (
                      <g className="pointer-events-none">
                        <circle
                          cx={CX - layer.radius}
                          cy={CY}
                          r={isActive ? 10 : 8}
                          fill={isActive ? layer.accent : '#0c1428'}
                          stroke={layer.accent}
                          strokeWidth={isActive ? 1.5 : 1}
                          opacity={isActive ? 1 : 0.78}
                        />
                        <text
                          x={CX - layer.radius}
                          y={CY + 3.5}
                          textAnchor="middle"
                          fill={isActive ? '#050914' : '#e2e8f0'}
                          fontSize="9.5"
                          fontWeight="800"
                        >
                          {layer.order}
                        </text>
                      </g>
                    )}

                    {/* Ambient orbital pulse dot: 0.01px endpoint offset prevents SVG degenerate 360deg arc;
                        opacity="0" driven by <animate> hides the 1-frame (0,0) init speck before SMIL starts. */}
                    {isPlaying && (
                      <circle
                        r={isActive ? 4 : 2.3}
                        fill={layer.accent}
                        filter={isActive ? `url(#${glowId})` : undefined}
                        opacity="0"
                        className="pointer-events-none"
                      >
                        <animateMotion
                          path={`M ${CX + layer.radius},${CY} A ${layer.radius},${layer.radius} 0 1,1 ${CX + layer.radius - 0.01},${CY}`}
                          dur={`${Math.max(4.5, 13.5 - layer.order * 1.2)}s`}
                          begin={`${layer.order * 0.4}s`}
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values={isActive ? '0;0.95;0.95;0' : '0;0.55;0.55;0'}
                          dur={`${Math.max(4.5, 13.5 - layer.order * 1.2)}s`}
                          begin={`${layer.order * 0.4}s`}
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Center LLM Core reactor emblem */}
              <g className="pointer-events-none">
                <circle cx={CX} cy={CY} r="26" fill="#0b1224" stroke="#fbbf24" strokeWidth="1.8" />
                {isPlaying && (
                  <circle cx={CX} cy={CY} r="20" fill="none" stroke="#fbbf24" strokeWidth="1.5" opacity="0.55">
                    <animate attributeName="r" values="18;31;18" dur="2.6s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.65;0.08;0.65" dur="2.6s" repeatCount="indefinite" />
                  </circle>
                )}
                <text x={CX} y={CY - 2} textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="800" letterSpacing="0.06em">
                  LLM
                </text>
                <text x={CX} y={CY + 11} textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700" letterSpacing="0.05em">
                  CORE
                </text>
              </g>

              {/* Animated radial turn-signal packets (Inbound / Outbound / Loop) */}
              {isPlaying && inboundActive && (
                <>
                  <circle r="4" fill="#38bdf8" opacity="0" filter={`url(#${glowId})`} className="pointer-events-none">
                    <animateMotion path={`M ${CX},30 L ${CX},${CY - 30}`} dur="2.2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;1;1;0" dur="2.2s" repeatCount="indefinite" />
                  </circle>
                  <circle r="3" fill="#22d3ee" opacity="0" className="pointer-events-none">
                    <animateMotion path={`M ${CX},30 L ${CX},${CY - 30}`} dur="2.2s" begin="1.1s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;0.9;0.9;0" dur="2.2s" begin="1.1s" repeatCount="indefinite" />
                  </circle>
                </>
              )}
              {isPlaying && outboundActive && (
                <>
                  <circle r="4" fill="#c084fc" opacity="0" filter={`url(#${glowId})`} className="pointer-events-none">
                    <animateMotion path={`M ${CX},${CY + 30} L ${CX},504`} dur="2.2s" begin="0.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;1;1;0" dur="2.2s" begin="0.4s" repeatCount="indefinite" />
                  </circle>
                  <circle r="3" fill="#f472b6" opacity="0" className="pointer-events-none">
                    <animateMotion path={`M ${CX},${CY + 30} L ${CX},504`} dur="2.2s" begin="1.5s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;0.9;0.9;0" dur="2.2s" begin="1.5s" repeatCount="indefinite" />
                  </circle>
                </>
              )}

              {/* Orthogonal leader lines + Interactive right-rail layer callout pills */}
              {GMI_LAYERS.map((layer) => {
                const isActive = layer.id === activeId;
                const isHovered = layer.id === hoveredId;
                const isRailFocused = focusedControl === `rail-${layer.id}`;
                const name = localizedName(layer);
                const { path, anchorX, anchorY } = leaderPathForLayer(layer);
                return (
                  <g key={`rail-${layer.id}`}>
                    <path
                      d={path}
                      fill="none"
                      stroke={layer.accent}
                      strokeWidth={isActive ? 2 : isHovered || isRailFocused ? 1.6 : 1}
                      strokeDasharray={isActive ? undefined : '3 3'}
                      opacity={isActive ? 0.95 : isHovered || isRailFocused ? 0.72 : 0.35}
                      style={{ transition: 'opacity 200ms ease' }}
                    />
                    <circle
                      cx={anchorX}
                      cy={anchorY}
                      r={isActive ? 4.5 : isHovered || isRailFocused ? 3.8 : 2.8}
                      fill={layer.accent}
                      opacity={isActive || isHovered || isRailFocused ? 1 : 0.55}
                    />
                    {isActive && isPlaying && (
                      <circle r="3.5" fill="#ffffff" opacity="0" filter={`url(#${glowId})`} className="pointer-events-none">
                        <animateMotion path={path} dur="1.4s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0;1;1;0" dur="1.4s" repeatCount="indefinite" />
                      </circle>
                    )}

                    {/* Clickable SVG rail pill */}
                    <g
                      ref={(el) => {
                        railRefs.current[layer.id] = el;
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select Layer ${layer.order}: ${name} (${layer.status})`}
                      aria-pressed={isActive}
                      className="cursor-pointer focus:outline-none"
                      onClick={() => setActiveId(layer.id)}
                      onMouseEnter={() => setHoveredId(layer.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setFocusedControl(`rail-${layer.id}`)}
                      onBlur={() => setFocusedControl(null)}
                      onKeyDown={(e) => handleKeyNav(e, layer.id, 'rail')}
                    >
                      {isRailFocused && (
                        <rect
                          x={RAIL_X - 3}
                          y={layer.railY - 3}
                          width={RAIL_W + 6}
                          height={RAIL_H + 6}
                          rx="12"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="2"
                          strokeDasharray="4 3"
                          className="pointer-events-none"
                        />
                      )}
                      <rect
                        x={RAIL_X}
                        y={layer.railY}
                        width={RAIL_W}
                        height={RAIL_H}
                        rx="10"
                        fill={isActive ? '#101b36' : isHovered || isRailFocused ? '#0d1630' : '#0a1022'}
                        stroke={isActive || isHovered ? layer.accent : 'rgba(148,163,184,0.24)'}
                        strokeWidth={isActive ? 1.8 : isHovered ? 1.3 : 1}
                      />
                      {/* Left color bar */}
                      <rect
                        x={RAIL_X + 1}
                        y={layer.railY + 8}
                        width="3.5"
                        height={RAIL_H - 16}
                        rx="2"
                        fill={layer.accent}
                        opacity={isActive ? 1 : 0.55}
                      />
                      <text
                        x={RAIL_X + 14}
                        y={layer.railY + 20}
                        fill={isActive ? '#f8fafc' : '#cbd5e1'}
                        fontSize="12.5"
                        fontWeight={isActive ? '700' : '600'}
                      >
                        0{layer.order} · {name}
                      </text>
                      <text
                        x={RAIL_X + 14}
                        y={layer.railY + 37}
                        fill={isActive ? layer.accent : '#94a3b8'}
                        fontSize="10.5"
                        fontWeight="600"
                      >
                        {layer.status}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            <p className="mt-3 text-center text-[13px] text-slate-300">
              Click any concentric ring or numbered node (or press Tab and arrow keys) to lock the inspector and jump straight to its docs.
            </p>
          </div>
          </>
          )}

          {/* 2-Column Live Feature & Documentation Reference Inspector */}
          <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 md:min-h-[420px] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] bg-[var(--color-background-card)]">
            <div className="flex min-w-0 flex-col justify-between">
              <div>
                {/* Layer badge + title */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: activeLayer.accentSoft,
                        borderColor: activeLayer.accent,
                        color: activeLayer.accent,
                      }}
                      aria-hidden="true"
                    >
                      <ActiveIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[19px] font-bold leading-snug text-[var(--color-text-primary)]">
                        0{activeLayer.order} · {localizedName(activeLayer)}
                      </h3>
                      <p className="text-[14px] text-[var(--color-text-muted)]">
                        {activeLayer.tagline}
                      </p>
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-full border px-2.5 py-0.5 text-[12px] font-bold"
                    style={{
                      backgroundColor: activeLayer.accentSoft,
                      borderColor: activeLayer.accent,
                      color: 'var(--color-text-primary)',
                    }}
                  >
                    {activeLayer.status}
                  </span>
                </div>

                <p className="mt-3.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                  {localizedDescription(activeLayer)}
                </p>

                {/* Config / API Hook */}
                <div className="mt-4 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-3.5 py-2.5">
                  <div className="text-[14px] font-semibold text-[var(--color-text-secondary)]">
                    Runtime Hook / API Surface
                  </div>
                  <code className="mt-1 block overflow-x-auto font-mono text-[14px] text-[var(--color-text-primary)] whitespace-nowrap">
                    {activeLayer.configHook}
                  </code>
                </div>

                {/* Eval / Runtime Note */}
                <p className="mt-3.5 rounded-lg border border-cyan-500/25 bg-cyan-500/[0.06] px-3 py-2 text-[14px] leading-snug text-[var(--color-text-secondary)]">
                  {activeLayer.runtimeNote}
                </p>
              </div>

              {/* Verified Docs Reference Links */}
              <div className="mt-5 border-t border-[var(--color-border-subtle)] pt-4">
                <div className="mb-2 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                  <span>Reference Docs</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeLayer.docs.map((doc) => (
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

            {/* Right column: Layer Features List */}
            <div className="min-w-0 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                <span>Capabilities in This Layer</span>
              </div>
              <ul className="space-y-2.5">
                {activeLayer.features.map((feat) => (
                  <li
                    key={feat.name}
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-3.5 py-2.5"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: activeLayer.accent }}
                      aria-hidden="true"
                    />
                    <div className="text-[14px] leading-snug">
                      <strong className="text-[var(--color-text-primary)]">{feat.name}:</strong>{' '}
                      <span className="text-[var(--color-text-secondary)]">{feat.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Optional synchronized clickable 7-layer index cards (keeps all layers indexable & clickable) */}
      {showLayerCards && !hideDiagram && (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GMI_LAYERS.map((layer) => {
            const Icon = layer.icon;
            const isActive = layer.id === activeId;
            return (
              <div
                key={`card-${layer.id}`}
                className={`rounded-xl border p-4 transition-all ${
                  isActive
                    ? 'border-[var(--color-accent-primary)] bg-[var(--color-background-card)] shadow-md'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-background-card)] hover:border-[var(--color-border-primary)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveId(layer.id)}
                  className="flex w-full items-center gap-2.5 text-left cursor-pointer"
                  aria-pressed={isActive}
                >
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      backgroundColor: layer.accentSoft,
                      borderColor: layer.accent,
                      color: layer.accent,
                    }}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[14.5px] font-bold text-[var(--color-text-primary)]">
                    {layer.order}. {localizedName(layer)}
                  </span>
                </button>
                <p className="mt-2 text-[14px] leading-snug text-[var(--color-text-secondary)]">
                  {layer.tagline}
                </p>
                <a
                  href={layer.docs[0].href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--color-text-link)] hover:underline"
                >
                  <span>{layer.docs[0].label}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
