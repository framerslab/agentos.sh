'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

type SortKey = 'system' | 'runtime' | 'streaming' | 'diffImmunity' | 'memoryGate' | 'tier0Cost';
type SortDir = 'asc' | 'desc';

interface ComparisonRow {
  id: string;
  system: string;
  licenseOrModel: string;
  runtime: string;
  runtimeRank: number;
  streaming: string;
  streamingRank: number;
  diffImmunity: string;
  diffRank: number;
  memoryGate: string;
  memoryRank: number;
  tier0Cost: string;
  costRank: number;
  sourceLabel: string;
  sourceHref: string;
  highlight?: boolean;
}

const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    id: 'agentos',
    system: 'AgentOS GUARDS.md Pipeline',
    licenseOrModel: 'Apache-2.0 · Framers Lab, Inc.',
    runtime: 'Pure TypeScript (Node, Edge, Browser)',
    runtimeRank: 1,
    streaming: 'Synchronous 256-char holdback (1-byte exact)',
    streamingRank: 1,
    diffImmunity: 'Built in (0/12 diff false alarms)',
    diffRank: 1,
    memoryGate: 'Built in (createPremiseGuard, 0/8 poisoning)',
    memoryRank: 1,
    tier0Cost: '$0 local (0.095 ms median)',
    costRank: 1,
    sourceLabel: 'Open benchmark receipt',
    sourceHref:
      'https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/streaming-pii-secret-redaction.json',
    highlight: true,
  },
  {
    id: 'presidio',
    system: 'Microsoft Presidio',
    licenseOrModel: 'MIT · Open source',
    runtime: 'Python / Docker (spaCy or Transformers)',
    runtimeRank: 2,
    streaming: 'Request/response batch (no built-in SSE buffer)',
    streamingRank: 4,
    diffImmunity: 'Custom recognizers required',
    diffRank: 4,
    memoryGate: 'None built in',
    memoryRank: 4,
    tier0Cost: '$0 self-hosted (Python service)',
    costRank: 2,
    sourceLabel: 'Presidio docs',
    sourceHref: 'https://data-privacy-stack.github.io/presidio/',
  },
  {
    id: 'bedrock',
    system: 'AWS Bedrock Guardrails',
    licenseOrModel: 'Managed AWS API',
    runtime: 'AWS cloud API (sync/async streaming)',
    runtimeRank: 4,
    streaming: 'Sync buffers until check; async risks partial leak',
    streamingRank: 2,
    diffImmunity: 'Regex rules manual; cloud PII oriented',
    diffRank: 3,
    memoryGate: 'Grounding check only (no memory write gate)',
    memoryRank: 2,
    tier0Cost: 'Metered per 1,000 text units',
    costRank: 5,
    sourceLabel: 'AWS streaming docs',
    sourceHref: 'https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-streaming.html',
  },
  {
    id: 'llamafirewall',
    system: 'Meta LlamaFirewall',
    licenseOrModel: 'MIT · Open source',
    runtime: 'Python (PromptGuard2, AlignmentCheck, CodeShield)',
    runtimeRank: 3,
    streaming: 'Turn and trace scanning (not 1-byte SSE)',
    streamingRank: 3,
    diffImmunity: 'CodeShield scans code; not a PII/diff filter',
    diffRank: 2,
    memoryGate: 'Trace alignment only (no write-back gate)',
    memoryRank: 3,
    tier0Cost: '$0 self-hosted (GPU / ML weights)',
    costRank: 3,
    sourceLabel: 'LlamaFirewall docs',
    sourceHref: 'https://meta-llama.github.io/PurpleLlama/LlamaFirewall/',
  },
  {
    id: 'cloudflare',
    system: 'Cloudflare AI Gateway DLP',
    licenseOrModel: 'Managed gateway add-on',
    runtime: 'Edge HTTP proxy',
    runtimeRank: 5,
    streaming: 'Proxy inspection on routed traffic',
    streamingRank: 3,
    diffImmunity: 'Enterprise DLP profiles',
    diffRank: 3,
    memoryGate: 'None built in',
    memoryRank: 4,
    tier0Cost: 'Cloudflare plan + Zero Trust DLP',
    costRank: 4,
    sourceLabel: 'Cloudflare docs',
    sourceHref: 'https://developers.cloudflare.com/ai-gateway/features/guardrails/',
  },
  {
    id: 'lakera',
    system: 'Check Point / Lakera Guard',
    licenseOrModel: 'Managed REST API',
    runtime: 'Hosted REST API (non-streaming endpoint)',
    runtimeRank: 6,
    streaming: 'Whole-message REST check',
    streamingRank: 5,
    diffImmunity: 'API policy profiles',
    diffRank: 4,
    memoryGate: 'None built in',
    memoryRank: 4,
    tier0Cost: 'SaaS subscription / metered API',
    costRank: 6,
    sourceLabel: 'Lakera API docs',
    sourceHref: 'https://docs.lakera.ai/docs/api/guard.md',
  },
];

export interface GuardsComparisonTableLabels {
  stripAriaLabel: string;
  colSystem: string;
  colRuntime: string;
  colStreaming: string;
  colDiffImmunity: string;
  colMemoryGate: string;
  colTier0Cost: string;
  colSource: string;
  sortHint: string;
}

export interface GuardsComparisonTableProps {
  labels: GuardsComparisonTableLabels;
}

export function GuardsComparisonTable({ labels }: GuardsComparisonTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('streaming');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedRows = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...COMPARISON_ROWS].sort((a, b) => {
      switch (sortKey) {
        case 'system':
          return a.system.localeCompare(b.system) * dir;
        case 'runtime':
          return (a.runtimeRank - b.runtimeRank) * dir;
        case 'streaming':
          return (a.streamingRank - b.streamingRank) * dir;
        case 'diffImmunity':
          return (a.diffRank - b.diffRank) * dir;
        case 'memoryGate':
          return (a.memoryRank - b.memoryRank) * dir;
        case 'tier0Cost':
          return (a.costRank - b.costRank) * dir;
        default:
          return 0;
      }
    });
  }, [sortKey, sortDir]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
    );
  };

  const ariaSortFor = (key: SortKey): 'ascending' | 'descending' | 'none' => {
    if (sortKey !== key) return 'none';
    return sortDir === 'asc' ? 'ascending' : 'descending';
  };

  const columns: ReadonlyArray<{ key: SortKey; label: string }> = [
    { key: 'system', label: labels.colSystem },
    { key: 'runtime', label: labels.colRuntime },
    { key: 'streaming', label: labels.colStreaming },
    { key: 'diffImmunity', label: labels.colDiffImmunity },
    { key: 'memoryGate', label: labels.colMemoryGate },
    { key: 'tier0Cost', label: labels.colTier0Cost },
  ];

  return (
    <div className="space-y-2.5">
      <p className="m-0 text-sm text-[var(--color-text-secondary)]">{labels.sortHint}</p>
      <HorizontalScrollStrip
        ariaLabel={labels.stripAriaLabel}
        className="rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-card)] shadow-lg"
        scrollClassName="rounded-2xl"
        stepPx={320}
      >
        <table className="w-full min-w-[920px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={ariaSortFor(col.key)}
                  className="p-0 align-middle"
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="flex min-h-[48px] w-full items-center gap-1.5 px-4 py-3 text-left text-[14px] font-bold tracking-tight text-[var(--color-text-primary)] hover:text-[var(--color-text-link)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)]"
                  >
                    <span>{col.label}</span>
                    {renderSortIcon(col.key)}
                  </button>
                </th>
              ))}
              <th scope="col" className="px-4 py-3 text-[14px] font-bold text-[var(--color-text-primary)]">
                {labels.colSource}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {sortedRows.map((row) => (
              <tr
                key={row.id}
                className={
                  row.highlight
                    ? 'bg-emerald-500/[0.07] dark:bg-emerald-400/[0.08]'
                    : 'hover:bg-[var(--color-background-secondary)]/60 transition-colors'
                }
              >
                <td className="px-4 py-3.5 align-top">
                  <div className="text-[15px] font-bold text-[var(--color-text-primary)]">
                    {row.system}
                  </div>
                  <div className="mt-0.5 text-[14px] text-[var(--color-text-secondary)]">
                    {row.licenseOrModel}
                  </div>
                </td>
                <td className="px-4 py-3.5 align-top text-[15px] text-[var(--color-text-primary)]">
                  {row.runtime}
                </td>
                <td className="px-4 py-3.5 align-top text-[15px] font-medium text-[var(--color-text-primary)]">
                  {row.streaming}
                </td>
                <td className="px-4 py-3.5 align-top text-[15px] text-[var(--color-text-primary)]">
                  {row.diffImmunity}
                </td>
                <td className="px-4 py-3.5 align-top text-[15px] text-[var(--color-text-primary)]">
                  {row.memoryGate}
                </td>
                <td className="px-4 py-3.5 align-top text-[15px] text-[var(--color-text-primary)]">
                  {row.tier0Cost}
                </td>
                <td className="px-4 py-3.5 align-top whitespace-nowrap">
                  <a
                    href={row.sourceHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-[var(--color-text-link)] hover:underline"
                  >
                    <span>{row.sourceLabel}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </HorizontalScrollStrip>
    </div>
  );
}
