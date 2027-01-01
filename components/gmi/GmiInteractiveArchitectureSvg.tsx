'use client';

import { useState, useCallback, useRef, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  ExternalLink,
  Fingerprint,
  Radio,
  Shield,
  Sparkles,
  Workflow,
  Wrench,
} from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { trackAgentosEvent } from '@/lib/analytics/trackEvent';

export type GmiLayerId =
  | 'channels'
  | 'guardrails'
  | 'tools'
  | 'orchestration'
  | 'memory'
  | 'personality'
  | 'llmCore';

type PathFilter = 'all' | 'inbound' | 'outbound';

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
  code: string;
  shortName: string;
  tagline: string;
  status: string;
  icon: typeof Radio;
  inboundSignal: string;
  layerContract: string;
  outboundSignal: string;
  summary: string;
  configHook: string;
  runtimeNote: string;
  features: LayerFeature[];
  docs: DocLink[];
}

/**
 * Seven GMI runtime stack layers (01 Channels -> 07 LLM Core) with explicit
 * Inbound Signal -> Layer Contract -> Outbound Signal dataflow contracts and
 * verified docs.agentos.sh deep links.
 */
const GMI_LAYERS: ReadonlyArray<GmiLayerSpec> = [
  {
    id: 'channels',
    order: 1,
    code: '01',
    shortName: 'Channels & Sessions',
    tagline: 'Ingress binding, 37 adapters, and streaming delta egress',
    status: '37 Adapters',
    icon: Radio,
    inboundSignal: 'Webhook, WebSocket, chat, or live STT audio frame -> userId + sessionId',
    layerContract: 'Per-user session isolation; short-term thread separated from cross-session store',
    outboundSignal: 'Typed TEXT_DELTA, TOOL_CALL, and barge-in TTS audio chunks',
    summary:
      'Routes user turns from web, Discord, Telegram, Slack, WhatsApp, and live voice (STT/TTS) into isolated per-session GMI lifecycles and streams typed deltas back out.',
    configHook: "mind.session('session-1', { userId: 'user-42' })",
    runtimeNote:
      'Every turn preserves userId and sessionId boundaries so episodic memory spans sessions without leaking across users.',
    features: [
      { name: '37 Channel Adapters', detail: 'Unified ingress across web, chat platforms, webhooks, and telephony.' },
      { name: 'Streaming Chunk Protocol', detail: 'Typed TEXT_DELTA, TOOL_CALL, and REASONING chunks via async iterators.' },
      { name: 'Voice & Multimodal I/O', detail: 'Streaming STT/TTS pipelines with barge-in and audio safety hooks.' },
      { name: 'Per-User Session Binding', detail: 'Clean boundary between single-session turns and long-term user memory.' },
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
    code: '02',
    shortName: 'Guardrails & GUARDS.md',
    tagline: 'Deterministic ingress PII mask and streaming premise verification',
    status: 'Default + 6 Packs',
    icon: Shield,
    inboundSignal: 'Raw user prompt -> < 0.1 ms cue gate, PII/secret redactor, injection screen',
    layerContract: 'GUARDS.md boundary rules + PremiseContradictionGuardrail history verification',
    outboundSignal: '24–256 char rolling secret holdback + pre-commit contradiction rewrite',
    summary:
      'Wraps ingress and egress with policy gates covering streaming PII and split-secret redaction, false-premise contradiction checks against stored history, grounding gates, and forged-code validation.',
    configHook: "guardrails: { packs: ['pii', 'grounding', 'code-safety'] }",
    runtimeNote:
      'Normal turns clear the premise cue gate in under 0.1 ms at $0.000; disputed prior-agreement claims are checked before reply or memory commit.',
    features: [
      { name: 'Split-Chunk Redaction', detail: 'Scrubs API keys and PII split across arbitrary SSE token boundaries.' },
      { name: 'Premise Contradiction Check', detail: 'Checks claims about past chats (such as "as we agreed") against stored SQLite/Postgres history.' },
      { name: 'Grounding & Topic Gates', detail: 'Flags unsupported claims and enforces domain policy boundaries.' },
      { name: 'Static Code Audit', detail: 'Vets synthesized helper tools before runtime sandbox execution.' },
    ],
    docs: [
      { label: 'Guardrails Overview', href: 'https://docs.agentos.sh/features/guardrails' },
      { label: 'Premise Guardrail', href: 'https://docs.agentos.sh/features/premise-contradiction-guardrail' },
      { label: 'Guardrails Architecture', href: 'https://docs.agentos.sh/features/guardrails-architecture' },
    ],
  },
  {
    id: 'tools',
    order: 3,
    code: '03',
    shortName: 'Emergent Forge & Tools',
    tagline: 'Tiered semantic tool discovery and reviewed runtime tool synthesis',
    status: 'Opt-In Forge',
    icon: Wrench,
    inboundSignal: 'Turn intent embedding -> top-k matching tool, skill, and MCP schemas',
    layerContract: 'Tiered schema budget + dual-model safety review before sandbox execution',
    outboundSignal: 'Structured tool result trace + optional QuickJS WASM isolated output',
    summary:
      'Loads only relevant tools via tiered semantic discovery, and optionally lets GMIs synthesize and vet JavaScript tools at runtime inside node:vm or an isolated QuickJS WASM sandbox.',
    configHook: 'emergent: { enabled: true } // default: node:vm; optional QuickJS WASM',
    runtimeNote:
      'Tiered tool loading keeps prompt schemas compact and matches tool exposure to the active model tier.',
    features: [
      { name: 'Runtime Tool Forging', detail: 'Synthesizes helper JS tools with dual-model correctness and safety review.' },
      { name: 'Configurable Sandbox', detail: 'Fast in-process node:vm default with optional QuickJS WASM isolation.' },
      { name: 'Tiered Discovery', detail: 'Injects only relevant tool schemas so context prompts stay compact.' },
      { name: 'Skills, Tools & MCP', detail: 'Unified registry across 88 skills, curated extensions, and MCP servers.' },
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
    code: '04',
    shortName: 'Orchestration & Agency',
    tagline: '7 team strategies, specialist spawning, and checkpointed DAGs',
    status: '7 Strategies',
    icon: Workflow,
    inboundSignal: 'Task plan + SpendBudget ceiling -> single-GMI loop or multi-GMI agency DAG',
    layerContract: 'Deterministic step limits, USD spend circuit breakers, and resumable checkpoints',
    outboundSignal: 'Merged specialist verdict + persisted AgentGraph state checkpoint',
    summary:
      'Coordinates single-GMI multi-step execution and multi-GMI Agencies across sequential, parallel, debate, review-loop, hierarchical, graph, and panel strategies.',
    configHook: "agency({ strategy: 'review-loop', agents: { researcher, critic } })",
    runtimeNote:
      'Supports deterministic checkpoint fork and resume so long-running workflows survive process restarts.',
    features: [
      { name: '7 Collaboration Strategies', detail: 'Sequential, parallel, debate, review-loop, hierarchical, graph, and panel.' },
      { name: 'AgentGraph Checkpoints', detail: 'Explicit branching, cyclic review loops, and resumable state snapshots.' },
      { name: 'Step & Spend Ceilings', detail: 'Hard maxSteps and token/USD circuit breakers on every turn loop.' },
      { name: 'Mid-Run Specialists', detail: 'spawn_specialist recruits temporary domain agents under scoped budgets.' },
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
    code: '05',
    shortName: 'Cognitive Memory',
    tagline: 'SQLite/Postgres dense vectors, FTS5 BM25, MemoryGraph, and GraphRAG',
    status: 'SQLite / Postgres',
    icon: Database,
    inboundSignal: 'Query vector + lexical tokens -> Dense + 3 ms FTS5 + 3-hop MemoryGraph RRF',
    layerContract: 'Token-budgeted split <memory> block + pre-commit write-back quarantine gate',
    outboundSignal: 'Speaker-tagged episodic trace + Ebbinghaus salience & consolidation update',
    summary:
      'Equips each GMI with SQLite or Postgres storage via @framers/sql-storage-adapter, combining dense vector recall, 7-slot working memory, Ebbinghaus decay, 3-hop Hebbian MemoryGraph, and optional FTS5 hybrid reranking or GraphRAG.',
    configHook: "memory: { recall: { budget: { totalTokens: 6400 }, retrieval: 'hybrid' } }",
    runtimeNote:
      'Scales from local SQLite vector + MemoryGraph lookup to parallel FTS5 BM25 + Cohere reranking (87.8% LongMemEval-S) and Louvain GraphRAG.',
    features: [
      { name: 'Associative MemoryGraph', detail: '3-hop Hebbian co-activation graph linking recurring people and decisions.' },
      { name: 'Ebbinghaus & Consolidation', detail: 'Eight cognitive mechanisms including reconsolidation and decay curves.' },
      { name: 'SQLite FTS5 Hybrid Search', detail: '3 ms local BM25 lexical index fused with dense vectors via RRF.' },
      { name: 'GraphRAG Overlay', detail: 'Entity extraction and Louvain community summaries for multi-hop corpora.' },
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
    code: '06',
    shortName: 'SOUL.md Persona & Mood',
    tagline: 'Portable identity file, 6 HEXACO traits, and bounded 3-axis affective state',
    status: 'SOUL.md + Affect',
    icon: Fingerprint,
    inboundSignal: 'SOUL.md frontmatter + turn sentiment -> working-memory span (5–9 slots)',
    layerContract: 'Trait-modulated retrieval weights and low-agreeableness pushback thresholds',
    outboundSignal: 'Bounded valence-activation-assertiveness drift + zero runtime-marker voice leaks',
    summary:
      'Binds each GMI to a SOUL.md character file, six HEXACO personality dimensions, and 3-axis affect vectors (valence, activation, assertiveness) that modulate memory encoding, working-memory slots, and conversational deference.',
    configHook: "souledAgent({ soul: './agent-workspace', runtime: 'gmi', cognition: 'full' })",
    runtimeNote:
      'Use cognition: "light" for deterministic assistant pipelines or cognition: "full" for live HEXACO and affective state modulation.',
    features: [
      { name: 'SOUL.md Identity Files', detail: 'Plain Markdown + YAML workspace defining voice, biography, and boundaries.' },
      { name: '6-Factor HEXACO Traits', detail: 'Modulates salience weights, verification depth, and 5–9 working slots.' },
      { name: 'Bounded 3-Axis Mood', detail: 'Updates valence, activation, and assertiveness within safe bounds each turn.' },
      { name: '5-Metric Persona Evals', detail: 'Tested across paraphrase recall, card facts, pressure, and false premises.' },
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
    code: '07',
    shortName: 'LLM Core & Router',
    tagline: '15 model providers, key-pool rotation, and Zod structured generation',
    status: '15 Providers',
    icon: Cpu,
    inboundSignal: 'Split system + SOUL.md + <memory> + tiered tools -> provider router',
    layerContract: 'Automatic rate-limit key rotation, multi-vendor failover, and Zod JSON schema enforcement',
    outboundSignal: 'Validated generateObject / streamObject JSON or streaming token deltas',
    summary:
      'Executes inference across OpenAI, Anthropic, Gemini, Groq, Ollama, OpenRouter, and 9 more providers with automatic key-pool rotation, fallback chains, and Zod-validated structured outputs.',
    configHook: "provider: 'openai', model: 'gpt-6.3-astra'",
    runtimeNote:
      'Decouples persistent persona state and SQL memory from any single model vendor so teams can swap models without migrating history.',
    features: [
      { name: '15 LLM Providers', detail: 'Swap frontier cloud APIs and local Ollama weights without rewriting agent code.' },
      { name: 'Key Rotation & Failover', detail: 'Automatic quota/rate-limit key-pool rotation and fallback chains.' },
      { name: 'Responses & Chat APIs', detail: 'Supports reasoning effort controls and parallel tool calls.' },
      { name: 'Zod Structured Output', detail: 'Schema-validated generateObject and streamObject with retry recovery.' },
    ],
    docs: [
      { label: 'LLM Providers', href: 'https://docs.agentos.sh/architecture/llm-providers' },
      { label: 'Key Rotation', href: 'https://docs.agentos.sh/architecture/key-rotation' },
      { label: 'GMI vs agent()', href: 'https://docs.agentos.sh/benchmarks/gmi-vs-agent' },
    ],
  },
];

/**
 * Theme-aware 7-Layer GMI Architecture Dataflow Matrix & Contract Inspector.
 *
 * Replaces duplicate concentric-ring diagrams with an inspectable stack matrix showing
 * `Inbound Signal -> Layer Contract -> Outbound Signal` across layers `01` through `07`.
 * Visitors can isolate `All Layers`, `Inbound Path`, or `Outbound Path` and select any
 * layer to inspect its TypeScript `configHook`, runtime capabilities, and `docs.agentos.sh` links.
 */
export function GmiInteractiveArchitectureSvg({
  initialLayer = 'memory',
  showLayerCards: _showLayerCards = false,
  hideDiagram: _hideDiagram = false,
}: {
  initialLayer?: GmiLayerId;
  showLayerCards?: boolean;
  hideDiagram?: boolean;
}) {
  const tGmi = useTranslations('gmiSection');
  const [activeId, setActiveId] = useState<GmiLayerId>(initialLayer);
  const [pathFilter, setPathFilter] = useState<PathFilter>('all');
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeIndex = GMI_LAYERS.findIndex((l) => l.id === activeId);
  const activeLayer = GMI_LAYERS[activeIndex] ?? GMI_LAYERS[4]!;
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

  const selectLayer = useCallback(
    (layerId: GmiLayerId, focusRow = false) => {
      setActiveId(layerId);
      if (focusRow) {
        rowRefs.current[layerId]?.focus();
      }
      trackAgentosEvent('gmi_arch_layer_selected', { layerId, pathFilter });
    },
    [pathFilter],
  );

  const selectFilter = useCallback(
    (nextFilter: PathFilter) => {
      setPathFilter(nextFilter);
      trackAgentosEvent('gmi_arch_path_selected', { pathFilter: nextFilter, activeLayer: activeId });
    },
    [activeId],
  );

  const stepLayer = useCallback(
    (delta: -1 | 1) => {
      const base = activeIndex === -1 ? 0 : activeIndex;
      const next = GMI_LAYERS[(base + delta + GMI_LAYERS.length) % GMI_LAYERS.length]!;
      selectLayer(next.id);
    },
    [activeIndex, selectLayer],
  );

  const handleRowKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, layerId: GmiLayerId) => {
      const curIdx = GMI_LAYERS.findIndex((l) => l.id === layerId);
      if (curIdx === -1) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const next = GMI_LAYERS[(curIdx + 1) % GMI_LAYERS.length]!;
        selectLayer(next.id, true);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = GMI_LAYERS[(curIdx - 1 + GMI_LAYERS.length) % GMI_LAYERS.length]!;
        selectLayer(prev.id, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        selectLayer(GMI_LAYERS[0]!.id, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        selectLayer(GMI_LAYERS[GMI_LAYERS.length - 1]!.id, true);
      }
    },
    [selectLayer],
  );

  const showInbound = pathFilter === 'all' || pathFilter === 'inbound';
  const showOutbound = pathFilter === 'all' || pathFilter === 'outbound';

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] shadow-sm">
      {/* Top Single-Row Dataflow Filter & Layer Stepper Toolbar */}
      <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/70 px-4 py-3 sm:px-5">
        <HorizontalScrollStrip
          ariaLabel="Filter 7-layer GMI dataflow matrix"
          hideScrollbar
          stepPx={200}
        >
          <div className="flex min-w-full flex-nowrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter GMI dataflow direction"
              className="inline-flex shrink-0 flex-nowrap items-center gap-1 rounded-[9px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)] p-0.5"
            >
              {(
                [
                  { id: 'all', label: 'All Layers', icon: ArrowDownUp },
                  { id: 'inbound', label: 'Inbound Path', icon: ArrowDown },
                  { id: 'outbound', label: 'Outbound Path', icon: ArrowUp },
                ] as const
              ).map((mode) => {
                const Icon = mode.icon;
                const selected = pathFilter === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => selectFilter(mode.id)}
                    className={`inline-flex min-h-[40px] sm:min-h-[36px] shrink-0 items-center gap-1.5 rounded-[7px] px-3 text-[14px] whitespace-nowrap transition-colors cursor-pointer ${
                      selected
                        ? 'ao-pathway-pill-active font-semibold'
                        : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{mode.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="font-mono text-[14px] font-semibold text-[var(--color-text-secondary)] tabular-nums whitespace-nowrap">
                Layer {activeLayer.code} / 07
              </span>
              <div className="inline-flex items-center rounded-[8px] border border-[var(--ao-edge)] bg-[var(--color-background-primary)]">
                <button
                  type="button"
                  onClick={() => stepLayer(-1)}
                  aria-label="Previous GMI layer"
                  className="inline-flex min-h-[40px] min-w-[38px] sm:min-h-[36px] sm:min-w-[34px] items-center justify-center rounded-l-[7px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-background-tertiary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span aria-hidden="true" className="h-5 w-px bg-[var(--color-border-primary)]" />
                <button
                  type="button"
                  onClick={() => stepLayer(1)}
                  aria-label="Next GMI layer"
                  className="inline-flex min-h-[40px] min-w-[38px] sm:min-h-[36px] sm:min-w-[34px] items-center justify-center rounded-r-[7px] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-background-tertiary)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </HorizontalScrollStrip>
      </div>

      {/* 7-Layer Dataflow Schematic Matrix: Stack Layer | Inbound Signal -> Layer Contract -> Outbound Signal */}
      <div className="border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)]">
        {/* Desktop Column Header Bar */}
        <div
          aria-hidden="true"
          className="hidden lg:grid lg:grid-cols-[236px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 border-b border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-5 py-2.5 font-mono text-[14px] font-semibold text-[var(--color-text-primary)]"
        >
          <div>Stack Layer (01 → 07)</div>
          <div className={showInbound ? 'text-[var(--color-text-link)]' : 'text-[#4A536B] dark:text-[#9AA6C4]'}>
            ↓ Inbound Signal (Ingress)
          </div>
          <div>Layer Contract &amp; Gate</div>
          <div className={showOutbound ? 'text-[var(--ao-good)]' : 'text-[#4A536B] dark:text-[#9AA6C4]'}>
            ↑ Outbound Signal (Egress)
          </div>
        </div>

        {/* 7 Interactive Stack Rows */}
        <div
          role="group"
          aria-label="Seven-layer Generalized Mind Instance dataflow schematic"
          className="divide-y divide-[var(--color-border-primary)]"
        >
          {GMI_LAYERS.map((layer) => {
            const Icon = layer.icon;
            const isActive = layer.id === activeId;
            const name = localizedName(layer);

            return (
              <button
                key={layer.id}
                ref={(el) => {
                  rowRefs.current[layer.id] = el;
                }}
                type="button"
                aria-pressed={isActive}
                onClick={() => selectLayer(layer.id)}
                onKeyDown={(e) => handleRowKeyDown(e, layer.id)}
                className={`w-full px-4 py-3.5 sm:px-5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)] ${
                  isActive
                    ? 'bg-[var(--ao-pill-cyan-bg)]/70'
                    : 'bg-[var(--color-background-primary)] hover:bg-[var(--color-background-secondary)]'
                }`}
              >
                <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[236px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-3">
                  {/* Column 1: Layer Number, Icon, Localized Name, Status Pill */}
                  <div className="flex items-start justify-between gap-2 lg:flex-col lg:justify-start lg:gap-1.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          isActive
                            ? 'border-[var(--ao-pill-cyan-border)] bg-[var(--color-background-primary)] text-[var(--ao-pill-cyan-ink)]'
                            : 'border-[var(--ao-edge)] bg-[var(--color-background-secondary)] text-[var(--color-text-link)]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[15px] font-semibold leading-snug text-[var(--color-text-primary)]">
                        {layer.code} · {name}
                      </span>
                    </div>
                    <span className="inline-flex shrink-0 items-center rounded-[5px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-2 py-0.5 font-mono text-[14px] font-medium text-[var(--color-text-secondary)] lg:ml-10">
                      {layer.status}
                    </span>
                  </div>

                  {/* Column 2: Inbound Signal */}
                  <div
                    className={`rounded-[8px] border px-3 py-2 text-[14px] leading-[1.42] ${
                      showInbound
                        ? isActive
                          ? 'border-[var(--ao-pill-cyan-border)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)]'
                          : 'border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)]'
                        : 'border-dashed border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/40 text-[#4A536B] dark:text-[#9AA6C4]'
                    }`}
                  >
                    <span className="mr-1.5 inline-block font-mono text-[14px] font-semibold text-[var(--color-text-link)] lg:hidden">
                      ↓ Inbound:
                    </span>
                    <span>{layer.inboundSignal}</span>
                  </div>

                  {/* Column 3: Layer Contract */}
                  <div
                    className={`rounded-[8px] border px-3 py-2 text-[14px] leading-[1.42] ${
                      isActive
                        ? 'border-[var(--color-accent-primary)] bg-[var(--color-background-primary)] font-medium text-[var(--color-text-primary)]'
                        : 'border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] text-[var(--color-text-primary)]'
                    }`}
                  >
                    <span className="mr-1.5 inline-block font-mono text-[14px] font-semibold text-[var(--color-text-primary)] lg:hidden">
                      Contract:
                    </span>
                    <span>{layer.layerContract}</span>
                  </div>

                  {/* Column 4: Outbound Signal */}
                  <div
                    className={`rounded-[8px] border px-3 py-2 text-[14px] leading-[1.42] ${
                      showOutbound
                        ? isActive
                          ? 'border-[var(--ao-good-cell)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)]'
                          : 'border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)]'
                        : 'border-dashed border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)]/40 text-[#4A536B] dark:text-[#9AA6C4]'
                    }`}
                  >
                    <span className="mr-1.5 inline-block font-mono text-[14px] font-semibold text-[var(--ao-good)] lg:hidden">
                      ↑ Outbound:
                    </span>
                    <span>{layer.outboundSignal}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column Selected Layer Contract, TypeScript Config Hook, Capabilities & Docs Deep Links */}
      <div className="grid grid-cols-1 gap-6 bg-[var(--color-background-card)] p-5 sm:p-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] text-[var(--ao-pill-cyan-ink)]"
                  aria-hidden="true"
                >
                  <ActiveIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="m-0 text-[19px] font-bold leading-snug text-[var(--color-text-primary)]">
                    {activeLayer.code} · {localizedName(activeLayer)}
                  </h3>
                  <p className="m-0 mt-0.5 text-[14.5px] text-[var(--color-text-secondary)]">
                    {activeLayer.tagline}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-[var(--ao-pill-cyan-border)] bg-[var(--ao-pill-cyan-bg)] px-3 py-0.5 font-mono text-[14px] font-semibold text-[var(--ao-pill-cyan-ink)]">
                {activeLayer.status}
              </span>
            </div>

            <p className="m-0 mt-3.5 text-[16px] leading-relaxed text-[var(--color-text-secondary)]">
              {localizedDescription(activeLayer)}
            </p>

            {/* Real TypeScript Config / API Hook */}
            <div className="mt-4 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-3.5 py-2.5">
              <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                TypeScript Config Hook
              </div>
              <code className="mt-1 block overflow-x-auto font-mono text-[14px] text-[var(--color-text-primary)] whitespace-nowrap">
                {activeLayer.configHook}
              </code>
            </div>

            <p className="m-0 mt-3.5 rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3.5 py-2.5 text-[14.5px] leading-snug text-[var(--color-text-secondary)]">
              {activeLayer.runtimeNote}
            </p>
          </div>

          {/* Verified docs.agentos.sh Deep Links */}
          <div className="mt-5 border-t border-[var(--color-border-primary)] pt-4">
            <div className="mb-2 flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-text-primary)]">
              <BookOpen className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
              <span>Reference Documentation</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeLayer.docs.map((doc) => (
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

        {/* Right Column: Layer Capability Cards */}
        <div className="min-w-0 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-text-primary)]">
            <Sparkles className="h-4 w-4 text-[var(--color-text-link)]" aria-hidden="true" />
            <span>Capabilities in Layer {activeLayer.code}</span>
          </div>
          <ul className="m-0 list-none space-y-2.5 p-0">
            {activeLayer.features.map((feat) => (
              <li
                key={feat.name}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3.5 py-2.5"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ao-good)]"
                  aria-hidden="true"
                />
                <div className="text-[14.5px] leading-snug">
                  <strong className="text-[var(--color-text-primary)]">{feat.name}:</strong>{' '}
                  <span className="text-[var(--color-text-secondary)]">{feat.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
