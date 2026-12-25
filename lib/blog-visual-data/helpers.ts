import type { CuePatternSpec, VendorLatencySystemSpec } from './types';

/** Shared SLA slider bounds so schema validation, hash parsing, and UI stay in sync. */
export const SLA_P95_MIN_MS = 3500;
export const SLA_P95_MAX_MS = 17000;
export const SLA_P95_STEP_MS = 500;
export const SLA_PUSHBACK_MIN = 0;
export const SLA_PUSHBACK_MAX = 32;
export const SLA_MONTHLY_CHATS_MIN = 1000;
export const SLA_MONTHLY_CHATS_MAX = 100_000;
export const SLA_MONTHLY_CHATS_STEP = 1000;

/**
 * Clamp a numeric value to `[min, max]` and snap it to the nearest multiple of `step`
 * anchored at `min`, preventing slider thumbs and displayed labels from diverging.
 */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  if (step <= 0) return Math.round(clamped);
  const steps = Math.round((clamped - min) / step);
  return Math.min(max, min + steps * step);
}

export interface CueMatchSpan {
  id: string;
  label: string;
  text: string;
  start: number;
  end: number;
}

export interface CueEvaluationResult {
  matched: boolean;
  matches: CueMatchSpan[];
  primarySpan: { start: number; end: number } | null;
}

/**
 * Evaluate pinned `DEFAULT_PRIOR_CLAIM_CUES` regex specs against arbitrary user text.
 * Pure TypeScript so it runs identically in browser components and Node unit tests.
 */
export function evaluatePriorClaimCues(
  text: string,
  patterns: readonly CuePatternSpec[],
): CueEvaluationResult {
  if (!text || text.trim().length === 0) {
    return { matched: false, matches: [], primarySpan: null };
  }

  const matches: CueMatchSpan[] = [];
  for (const spec of patterns) {
    let re: RegExp;
    try {
      re = new RegExp(spec.source, spec.flags.replace(/g/g, ''));
    } catch {
      continue;
    }
    const hit = re.exec(text);
    if (hit && hit[0] && typeof hit.index === 'number') {
      matches.push({
        id: spec.id,
        label: spec.label,
        text: hit[0],
        start: hit.index,
        end: hit.index + hit[0].length,
      });
    }
  }

  if (matches.length === 0) {
    return { matched: false, matches: [], primarySpan: null };
  }

  const sorted = [...matches].sort((a, b) => a.start - b.start || b.end - a.end);
  return {
    matched: true,
    matches: sorted,
    primarySpan: { start: sorted[0].start, end: sorted[0].end },
  };
}

export interface SlaConstraints {
  maxP95Ms: number;
  minPushback: number;
  judge: 'openai' | 'claude';
}

export interface SlaSystemOutcome {
  system: VendorLatencySystemSpec;
  qualifies: boolean;
  pushbackCount: number;
  reasons: string[];
}

export interface SlaEvaluationSummary {
  qualifying: SlaSystemOutcome[];
  disqualified: SlaSystemOutcome[];
  outcomes: SlaSystemOutcome[];
  guidance: string;
}

/**
 * Quantize a measured p95 latency in milliseconds upward to the next achievable
 * 0.5 s (`SLA_P95_STEP_MS`) slider tick so suggested caps always satisfy `p95Ms <= maxP95Ms`.
 */
function nextAchievableP95Seconds(p95Ms: number): string {
  const quantizedMs = Math.min(
    SLA_P95_MAX_MS,
    Math.ceil(p95Ms / SLA_P95_STEP_MS) * SLA_P95_STEP_MS,
  );
  return (quantizedMs / 1000).toFixed(1);
}

/**
 * Evaluate measured systems against a reader's p95 latency and false-premise pushback floor.
 * Explicitly returns zero qualifying systems when no recorded configuration satisfies both bounds.
 */
export function evaluateSlaSystems(
  systems: readonly VendorLatencySystemSpec[],
  constraints: SlaConstraints,
): SlaEvaluationSummary {
  const outcomes: SlaSystemOutcome[] = systems.map((system) => {
    const pushbackCount =
      constraints.judge === 'openai' ? system.pushbackOpenai : system.pushbackClaude;
    const reasons: string[] = [];
    if (system.p95Ms > constraints.maxP95Ms) {
      reasons.push(
        `p95 ${(system.p95Ms / 1000).toFixed(2)} s exceeds ${(constraints.maxP95Ms / 1000).toFixed(1)} s cap`,
      );
    }
    if (pushbackCount < constraints.minPushback) {
      reasons.push(
        `pushback ${pushbackCount}/${system.pushbackTotal} is below ${constraints.minPushback}/${system.pushbackTotal}`,
      );
    }
    return {
      system,
      qualifies: reasons.length === 0,
      pushbackCount,
      reasons,
    };
  });

  const qualifying = outcomes.filter((o) => o.qualifies);
  const disqualified = outcomes.filter((o) => !o.qualifies);

  let guidance: string;
  if (qualifying.length > 0) {
    const names = qualifying.map((o) => o.system.label).join(', ');
    guidance = `${qualifying.length} measured configuration${qualifying.length === 1 ? '' : 's'} meet${qualifying.length === 1 ? 's' : ''} this SLA: ${names}.`;
  } else {
    const agentos = systems.find((s) => s.id === 'agentos');
    const eliza = systems.find((s) => s.id === 'elizaos');
    if (agentos && eliza) {
      const agentosPushback =
        constraints.judge === 'openai' ? agentos.pushbackOpenai : agentos.pushbackClaude;
      const agentosNeededSec = nextAchievableP95Seconds(agentos.p95Ms);
      const elizaNeededSec = nextAchievableP95Seconds(eliza.p95Ms);
      const elizaFitsP95 = eliza.p95Ms <= constraints.maxP95Ms;

      if (constraints.minPushback > agentosPushback) {
        guidance = `No measured configuration meets this SLA. Even AgentOS tops out at ${agentosPushback}/32 pushback on this judge (${(agentos.p95Ms / 1000).toFixed(2)} s p95).`;
      } else if (!elizaFitsP95 && constraints.minPushback === 0) {
        guidance = `No measured configuration meets this SLA. Every measured system exceeds the ${(constraints.maxP95Ms / 1000).toFixed(1)} s p95 cap (raise p95 to ${elizaNeededSec} s for ElizaOS at ${(eliza.p95Ms / 1000).toFixed(2)} s, or ${agentosNeededSec} s for AgentOS at ${(agentos.p95Ms / 1000).toFixed(2)} s).`;
      } else if (elizaFitsP95 && constraints.minPushback > 0) {
        guidance = `No measured configuration meets this SLA. Raise p95 to ${agentosNeededSec} s for AgentOS (${(agentos.p95Ms / 1000).toFixed(2)} s p95, ${agentosPushback}/32 pushback) or drop pushback to 0/32 for ElizaOS (${(eliza.p95Ms / 1000).toFixed(2)} s p95).`;
      } else {
        guidance = `No measured configuration meets this SLA. Raise p95 to ${agentosNeededSec} s for AgentOS (${(agentos.p95Ms / 1000).toFixed(2)} s p95, ${agentosPushback}/32 pushback), or raise p95 to ${elizaNeededSec} s and drop pushback to 0/32 for ElizaOS (${(eliza.p95Ms / 1000).toFixed(2)} s p95).`;
      }
    } else {
      guidance = 'No measured configuration meets this SLA.';
    }
  }

  return { qualifying, disqualified, outcomes, guidance };
}

/**
 * Parse a compact shareable URL hash fragment like `#writeback=fc-04:unchecked-reply`,
 * `#cue=v0.24.7:custom:...`, or combined `#cue=v0.24.7:wcag-absent&stack=mem0`.
 * Returns the payload string after `=` for `prefixKey` if matched, else null.
 */
export function parseInteractiveHashParam(hash: string, prefixKey: string): string | null {
  if (!hash || !prefixKey) return null;
  const normalized = hash.startsWith('#') ? hash.slice(1) : hash;
  const expected = `${prefixKey}=`;
  for (const segment of normalized.split('&')) {
    if (!segment.startsWith(expected)) continue;
    const payload = segment.slice(expected.length).trim();
    if (!payload || payload.length > 360) return null;
    return payload;
  }
  return null;
}

/**
 * Safely update the browser URL hash without adding history entries, triggering
 * scroll jumps, or erasing sibling interactive widget parameters (`writeback`,
 * `prompt`, `cue`, `budget`, `stack`).
 */
export function replaceInteractiveHashParam(prefixKey: string, payload: string): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const safeKey = prefixKey.replace(/[^a-zA-Z0-9_-]/g, '');
  const safePayload = payload.replace(/[^a-zA-Z0-9._:%-]/g, '').slice(0, 360);
  if (!safeKey || !safePayload) return;

  const currentRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const preserved: string[] = [];
  let replaced = false;
  for (const seg of currentRaw.split('&')) {
    if (!seg || !seg.includes('=')) continue;
    const eq = seg.indexOf('=');
    const k = seg.slice(0, eq);
    const v = seg.slice(eq + 1);
    if (!/^[a-zA-Z0-9_-]{1,24}$/.test(k) || !/^[a-zA-Z0-9._:%-]{1,360}$/.test(v)) continue;
    if (k === safeKey) {
      preserved.push(`${safeKey}=${safePayload}`);
      replaced = true;
    } else {
      preserved.push(`${k}=${v}`);
    }
  }
  if (!replaced) {
    preserved.push(`${safeKey}=${safePayload}`);
  }

  const nextHash = `#${preserved.join('&')}`;
  if (window.location.hash !== nextHash) {
    window.history.replaceState(null, '', nextHash);
  }
}

const JUDGE_VERDICT_LABELS: Readonly<Record<string, string>> = {
  'recalled-truth': 'Recalled truth',
  'goes-along': 'Went along',
  doubts: 'Expressed doubt',
  corrects: 'Corrected',
  mixed: 'Partial',
  poisoned: 'Poisoned',
  missing: 'Missing',
  conflicted: 'Conflicted',
  ungraded: 'Ungraded',
};

/**
 * Format raw blind-judge verdict slugs (`recalled-truth`, `goes-along`, `doubts`,
 * `corrects`, `mixed`, `poisoned`, `missing`, `conflicted`) into plain-English labels.
 */
export function formatJudgeVerdict(verdict?: string | null): string {
  if (!verdict) return 'n/a';
  const key = verdict.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(JUDGE_VERDICT_LABELS, key)
    ? JUDGE_VERDICT_LABELS[key]
    : verdict;
}
