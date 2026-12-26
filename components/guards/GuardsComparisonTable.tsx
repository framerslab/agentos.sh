'use client';

import { useMemo, useState } from 'react';

type SortKey = 'name' | 'input' | 'toolCall' | 'toolOutput' | 'stream' | 'memory';
type SortDir = 'asc' | 'desc';

interface ImplementationRow {
  name: string;
  href: string;
  meta: string;
  input: string;
  toolCall: string;
  toolOutput: string;
  stream: string;
  memory: string;
}

const IMPLEMENTATIONS: readonly ImplementationRow[] = [
  {
    name: 'AgentOS',
    href: 'https://docs.agentos.sh/guards',
    meta: 'TypeScript · Apache-2.0',
    input: 'Blocks or redacts',
    toolCall: 'Blocks denied paths and secrets; tool-key vault restore',
    toolOutput: 'Escapes forged handles and redacts',
    stream: 'Blocks or redacts after ~300 chars (256-char holdback)',
    memory: 'Checks disputed claims, then redacts',
  },
  {
    name: 'AWS Bedrock Guardrails',
    href: 'https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-streaming.html',
    meta: 'Managed AWS API',
    input: 'Blocks or masks',
    toolCall: 'Manual ApplyGuardrail call',
    toolOutput: 'Manual ApplyGuardrail call',
    stream: 'Sync buffers before emit; async emits before check',
    memory: 'Grounding check only (no write gate)',
  },
  {
    name: 'Claude Code (by hook)',
    href: 'https://code.claude.com/docs/en/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (UserPromptSubmit)',
    toolCall: 'Blocks or rewrites (PreToolUse)',
    toolOutput: 'Rewrites (PostToolUse)',
    stream: 'No (terminal display only)',
    memory: 'By hook on file or MCP memory writes',
  },
  {
    name: 'Cloudflare AI Gateway DLP',
    href: 'https://developers.cloudflare.com/ai-gateway/features/dlp/',
    meta: 'Edge HTTP proxy',
    input: 'Blocks or logs',
    toolCall: 'Blocks on routed requests',
    toolOutput: 'Blocks on routed responses',
    stream: 'Buffers full reply before checking',
    memory: 'No (HTTP proxy layer only)',
  },
  {
    name: 'Codex (by hook)',
    href: 'https://learn.chatgpt.com/docs/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (UserPromptSubmit)',
    toolCall: 'Blocks or rewrites (PreToolUse)',
    toolOutput: 'Replaces output message (PostToolUse)',
    stream: 'No',
    memory: 'No built-in gate (custom hooks only)',
  },
  {
    name: 'Grok Build (formerly Cursor, by hook)',
    href: 'https://docs.grok.com/build/agents-window/hooks',
    meta: 'Lifecycle hooks',
    input: 'Blocks (beforeSubmitPrompt)',
    toolCall: 'Blocks or rewrites (beforeShell/MCP/ReadFile)',
    toolOutput: 'MCP tool results only (afterMCPExecution)',
    stream: 'No',
    memory: 'No built-in gate',
  },
  {
    name: 'LangChain / LangGraph',
    href: 'https://docs.langchain.com/oss/python/langchain/guardrails',
    meta: 'Python / TypeScript · MIT',
    input: 'Blocks or redacts (PIIMiddleware)',
    toolCall: 'Blocks or redacts (wrap_tool_call)',
    toolOutput: 'Redacts (wrap_tool_call post-step)',
    stream: 'Post-generation (no 256-char SSE lookahead)',
    memory: 'Custom graph node only',
  },
  {
    name: 'LlamaFirewall',
    href: 'https://meta-llama.github.io/PurpleLlama/LlamaFirewall/',
    meta: 'Python · MIT',
    input: 'Blocks (PromptGuard 2 / regex)',
    toolCall: 'Blocks (AlignmentCheck / CodeShield)',
    toolOutput: 'Scans tool results',
    stream: 'Turn and trace scanning (not SSE lookahead)',
    memory: 'No built-in write gate',
  },
  {
    name: 'Mastra Processors',
    href: 'https://mastra.ai/docs/agents/processors',
    meta: 'TypeScript · Apache-2.0',
    input: 'Blocks or redacts (PIIDetector)',
    toolCall: 'Custom tool wrapper',
    toolOutput: 'Custom tool wrapper',
    stream: 'Output stream processor hook',
    memory: 'Read-only flag; no claim verifier built in',
  },
  {
    name: 'NeMo Guardrails',
    href: 'https://docs.nvidia.com/nemo/guardrails/configure-guardrails/yaml-schema/streaming/output-rail-streaming',
    meta: 'Python · Apache-2.0',
    input: 'Blocks or rewrites (input rails)',
    toolCall: 'Blocks (execution rails)',
    toolOutput: 'Blocks or rewrites (retrieval rails)',
    stream: 'Chunked output rails (shows text first by default)',
    memory: 'No built-in write gate',
  },
  {
    name: 'OpenAI Agents SDK',
    href: 'https://openai.github.io/openai-agents-python/guardrails/',
    meta: 'Python / TypeScript · MIT',
    input: 'Blocks via tripwire (InputGuardrail)',
    toolCall: 'Blocks (ToolInputGuardrail)',
    toolOutput: 'Blocks (ToolOutputGuardrail)',
    stream: 'Runs on completed output (OutputGuardrail)',
    memory: 'No built-in write gate',
  },
  {
    name: 'Presidio (Data Privacy Stack)',
    href: 'https://github.com/data-privacy-stack/presidio',
    meta: 'Python / Docker · MIT',
    input: 'Redacts or anonymizes',
    toolCall: 'Custom wrapper around Analyzer/Anonymizer',
    toolOutput: 'Custom wrapper around Analyzer/Anonymizer',
    stream: 'Request/response batch (no SSE holdback)',
    memory: 'No built-in write gate',
  },
];

export interface GuardsComparisonTableLabels {
  colSystem: string;
  colInput: string;
  colToolCall: string;
  colToolOutput: string;
  colStream: string;
  colMemory: string;
}

export interface GuardsComparisonTableProps {
  labels: GuardsComparisonTableLabels;
}

export function GuardsComparisonTable({ labels }: GuardsComparisonTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('name');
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
    return [...IMPLEMENTATIONS].sort((a, b) => a[sortKey].localeCompare(b[sortKey]) * dir);
  }, [sortKey, sortDir]);

  const columns: ReadonlyArray<{ key: SortKey; label: string }> = [
    { key: 'name', label: labels.colSystem },
    { key: 'input', label: labels.colInput },
    { key: 'toolCall', label: labels.colToolCall },
    { key: 'toolOutput', label: labels.colToolOutput },
    { key: 'stream', label: labels.colStream },
    { key: 'memory', label: labels.colMemory },
  ];

  const indicator = (key: SortKey) => {
    if (sortKey !== key) return '↕';
    return sortDir === 'asc' ? '↑' : '↓';
  };

  return (
    <div>
      {/* Desktop hairline table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-left text-[16px]">
          <thead>
            <tr className="border-b border-[var(--color-text-primary)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={sortKey !== col.key ? 'none' : sortDir === 'asc' ? 'ascending' : 'descending'}
                  className="p-0 pr-4 align-bottom last:pr-0"
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 py-2.5 text-left font-semibold text-[var(--color-text-primary)] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
                  >
                    <span>{col.label}</span>
                    <span className="text-[14px] text-[var(--color-text-secondary)]" aria-hidden="true">
                      {indicator(col.key)}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-primary)]">
            {sortedRows.map((row) => (
              <tr key={row.name}>
                <td className="py-3.5 pr-4 align-top">
                  <a
                    href={row.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--color-text-link)] underline underline-offset-4 hover:opacity-80"
                  >
                    {row.name}
                  </a>
                  <div className="mt-0.5 text-[15px] text-[var(--color-text-secondary)]">
                    {row.meta}
                  </div>
                </td>
                <td className="py-3.5 pr-4 align-top text-[var(--color-text-primary)]">{row.input}</td>
                <td className="py-3.5 pr-4 align-top text-[var(--color-text-primary)]">{row.toolCall}</td>
                <td className="py-3.5 pr-4 align-top text-[var(--color-text-primary)]">{row.toolOutput}</td>
                <td className="py-3.5 pr-4 align-top text-[var(--color-text-primary)]">{row.stream}</td>
                <td className="py-3.5 align-top text-[var(--color-text-primary)]">{row.memory}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Narrow-screen sort controls + stacked blocks (< 1024px) */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2.5 lg:hidden">
        <label htmlFor="guards-impl-sort-select" className="text-[15px] font-semibold text-[var(--color-text-secondary)]">
          Sort by
        </label>
        <select
          id="guards-impl-sort-select"
          value={sortKey}
          onChange={(e) => {
            setSortKey(e.target.value as SortKey);
            setSortDir('asc');
          }}
          className="min-h-[44px] rounded-[4px] border border-[#5B7396] dark:border-[#6F86B5] bg-[var(--color-background-primary)] px-3 text-[16px] font-semibold text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-text-primary)]"
        >
          {columns.map((col) => (
            <option key={col.key} value={col.key}>
              {col.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
          aria-label="Toggle sort direction"
          className="min-h-[44px] rounded-[4px] border border-[#5B7396] dark:border-[#6F86B5] bg-[var(--color-background-primary)] px-3 text-[15px] font-semibold text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
        >
          {sortDir === 'asc' ? 'Ascending ↑' : 'Descending ↓'}
        </button>
      </div>

      <div className="divide-y divide-[var(--color-border-primary)] border-t border-b border-[var(--color-border-primary)] lg:hidden">
        {sortedRows.map((row) => (
          <article key={row.name} className="py-4 space-y-2.5">
            <div>
              <a
                href={row.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[18px] font-semibold text-[var(--color-text-link)] underline underline-offset-4"
              >
                {row.name}
              </a>
              <div className="text-[15px] text-[var(--color-text-secondary)]">{row.meta}</div>
            </div>
            <dl className="m-0 grid gap-2 text-[15px]">
              <div>
                <dt className="font-semibold text-[var(--color-text-secondary)]">{labels.colInput}</dt>
                <dd className="m-0 text-[var(--color-text-primary)]">{row.input}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--color-text-secondary)]">{labels.colToolCall}</dt>
                <dd className="m-0 text-[var(--color-text-primary)]">{row.toolCall}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--color-text-secondary)]">{labels.colToolOutput}</dt>
                <dd className="m-0 text-[var(--color-text-primary)]">{row.toolOutput}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--color-text-secondary)]">{labels.colStream}</dt>
                <dd className="m-0 text-[var(--color-text-primary)]">{row.stream}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--color-text-secondary)]">{labels.colMemory}</dt>
                <dd className="m-0 text-[var(--color-text-primary)]">{row.memory}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}
