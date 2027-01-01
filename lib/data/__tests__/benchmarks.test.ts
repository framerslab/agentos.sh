import { describe, expect, it } from 'vitest';
import {
  BENCHMARK_RECEIPTS,
  CANONICAL_BENCHMARK_FIGURES,
  COMPARISON_CHART_ROWS,
  GMI_VS_AGENT_EVAL_SUMMARY,
  FULL_500_BETWEEN_ROWS_SENTENCE,
  PEER_PROJECT_URLS,
  PUBLISHED_LONGMEMEVAL_S_SCORES,
  RUNTIME_COUNTS,
} from '../benchmarks';

describe('lib/data/benchmarks', () => {
  it('locks canonical runtime counts (7 team strategies, 15 LLM providers) and avoids parked elizaos.ai', () => {
    expect(RUNTIME_COUNTS.teamStrategies).toBe(7);
    expect(RUNTIME_COUNTS.teamStrategyNames).toHaveLength(7);
    expect(RUNTIME_COUNTS.teamStrategyNames).toContain('panel');
    expect(RUNTIME_COUNTS.llmProviders).toBe(15);
    expect(PEER_PROJECT_URLS.elizaos).toBe('https://github.com/elizaOS/eliza');
    expect(PEER_PROJECT_URLS.agentmemoryRohitg00).toMatch(
      /^https:\/\/github\.com\/rohitg00\/agentmemory\/blob\/[0-9a-f]{40}\/website\/public\/longmemeval-answers\.json$/,
    );

    for (const url of Object.values(PEER_PROJECT_URLS)) {
      expect(url).not.toContain('elizaos.ai');
    }
    for (const url of Object.values(BENCHMARK_RECEIPTS)) {
      expect(url).toMatch(/^https:\/\/github\.com\/framerslab\//);
    }
  });

  it('keeps canonical guard figures (27 of 32 vs 2 of 32 in 16-turn chats, 28 vs 24 in 3-turn chats) and like-for-like Row 5 pairs consistent', () => {
    expect(CANONICAL_BENCHMARK_FIGURES.guardPrimary.pushedBackWithCheck).toBe(27);
    expect(CANONICAL_BENCHMARK_FIGURES.guardPrimary.pushedBackWithoutCheck).toBe(2);
    expect(CANONICAL_BENCHMARK_FIGURES.guardPrimary.totalClaims).toBe(32);
    expect(CANONICAL_BENCHMARK_FIGURES.guardPrimary.threeTurnSelectivity).toMatchObject({
      withoutCheck: 24,
      withCheck: 28,
      totalClaims: 32,
    });
    expect(CANONICAL_BENCHMARK_FIGURES.costAndLatency.falseAlarms).toMatchObject({
      accurateRemindersFalseAlarms: 2,
      accurateRemindersTotal: 32,
      frontierLongChatFalseAlarms: 9,
      frontierLongChatTotal: 30,
    });

    expect(CANONICAL_BENCHMARK_FIGURES.crossLibraryGuard.elizaos).toEqual({
      withoutCheck: 0,
      withCheck: 31,
      secondJudgeWithCheck: 30,
    });
    expect(CANONICAL_BENCHMARK_FIGURES.crossLibraryGuard.mem0).toEqual({
      withoutCheck: 3,
      withCheck: 31,
      secondJudgeWithCheck: 31,
    });
    expect(CANONICAL_BENCHMARK_FIGURES.crossLibraryGuard.mastraObservational).toEqual({
      withoutCheck: 0,
      withCheck: 18,
      secondJudgeWithCheck: 17,
    });

    // Row 5 like-for-like pairs (real assistant reply saved both times)
    expect(CANONICAL_BENCHMARK_FIGURES.session3PoisoningPaired.agentos).toMatchObject({
      withoutCheck: 1,
      withCheck: 0,
    });
    expect(CANONICAL_BENCHMARK_FIGURES.session3PoisoningPaired.elizaos).toMatchObject({
      withoutCheck: 1,
      withCheck: 0,
    });
    expect(CANONICAL_BENCHMARK_FIGURES.session3PoisoningPaired.mem0).toMatchObject({
      withoutCheck: 1,
      withCheck: 2,
    });
    expect(CANONICAL_BENCHMARK_FIGURES.session3PoisoningPaired.mastra).toMatchObject({
      withoutCheck: 0,
      withCheck: 0,
    });
  });

  it('shows the five LoCoMo systems in strict score order on both axes', () => {
    const run = CANONICAL_BENCHMARK_FIGURES.locomoTwoSpeaker;
    expect(run.readerPromptVersion).toBe('v13');
    expect(run.wrongAnswersAccepted).toEqual({ strict: 1, lenient: 0, total: 50 });
    expect(run.agentos).toMatchObject({
      version: '0.27.7',
      correct: 68,
      loadSeconds: 21.7,
      meanLoadSeconds: 2.2,
      medianQueryMs: 1843,
      costPerQuestionUsd: 0.0055,
      costPerCorrectUsd: 0.0081,
    });
    expect(run.agentmemoryRohitg00.version).toBe('0.9.40');
    expect(GMI_VS_AGENT_EVAL_SUMMARY.agentosVersion).toBe('0.27.7');
    expect(GMI_VS_AGENT_EVAL_SUMMARY.axes).toHaveLength(5);
    const row = COMPARISON_CHART_ROWS.find((r) => r.id === 'two-speaker-locomo');
    expect(row?.leaderTone).toBe('neutral');
    expect(row?.leaderBadge).toContain('within noise');
    expect(row?.primaryBars?.map((b) => [b.library, b.value, b.tone])).toEqual([
      ['AgentOS', 68, 'self'],
      ['Mastra', 68, 'peer'],
      ['ElizaOS', 62, 'peer'],
      ['agentmemory (rohitg00)', 60, 'peer'],
      ['Mem0', 44, 'peer'],
    ]);
    expect(row?.secondaryBars?.map((b) => b.library)).toEqual(row?.primaryBars?.map((b) => b.library));
    expect(row?.secondaryBars?.map((b) => b.value)).toEqual([21.7, 518, 108.4, 1405.1, 6209.1]);
    for (const bar of row?.secondaryBars ?? []) {
      expect(bar.pct).toBeCloseTo((bar.value / 6209.1) * 100);
    }
  });

  it('lists self-reported LongMemEval-S peer scores above AgentOS 87.8% at full visibility', () => {
    const scores = PUBLISHED_LONGMEMEVAL_S_SCORES;
    expect(scores[0]).toMatchObject({
      system: 'ContextStream',
      accuracyPct: 96.8,
      accuracyLabel: '96.8% (484/500)',
      answerModel: 'Claude Opus 5.5',
      sourceHref: 'https://contextstream.io/benchmarks',
    });
    // The evals page says at least seven projects score higher than AgentOS.
    const best = Math.max(...scores.filter((r) => r.isAgentos).map((r) => r.accuracyPct));
    expect(scores.filter((r) => !r.isAgentos && r.accuracyPct > best)).toHaveLength(7);
    expect(scores.find((r) => r.system === 'Hindsight')).toMatchObject({ accuracyPct: 94.6, sourceHref: 'https://benchmarks.hindsight.ai/benchmarks' });
    expect(scores.find((r) => r.system === 'Honcho')).toMatchObject({ accuracyPct: 90.4, sourceHref: 'https://honcho.dev/evals/' });
    // Re-order Mem0 (94.4%) above Mastra 5-mini per-question (93.6% / 468 of 500; 94.87% 6-cat mean)
    expect(scores.some((r) => r.accuracyLabel.includes('94.87%') && r.accuracyLabel.includes('468/500'))).toBe(true);
    expect(scores.some((r) => r.accuracyLabel.includes('84.23%') && r.accuracyLabel.includes('424/500'))).toBe(true);
    expect(scores.some((r) => r.accuracyPct === 94.4 && r.sourceHref === 'https://docs.mem0.ai/core-concepts/memory-evaluation')).toBe(true);
    expect(scores.some((r) => r.accuracyPct === 94.0)).toBe(true);
    expect(scores.some((r) => r.isAgentos && r.accuracyPct === 87.8)).toBe(true);
    expect(scores.some((r) => r.isAgentos && r.accuracyPct === 74.2)).toBe(true);
    expect(FULL_500_BETWEEN_ROWS_SENTENCE).toContain('LongMemEval-S');
    expect(FULL_500_BETWEEN_ROWS_SENTENCE).toContain('87.8%');
    expect(FULL_500_BETWEEN_ROWS_SENTENCE).not.toContain('96.2%');
    expect(FULL_500_BETWEEN_ROWS_SENTENCE).toContain('94.87%');
    expect(FULL_500_BETWEEN_ROWS_SENTENCE).toContain('94.4%');
    expect(FULL_500_BETWEEN_ROWS_SENTENCE).toContain('94.0%');
    expect(FULL_500_BETWEEN_ROWS_SENTENCE).toContain('rohitg00/agentmemory (92.6%)');
  });

  it('names the agentmemory row by owner, leaves out the score measured on the oracle file, and stays highest first', () => {
    const scores = PUBLISHED_LONGMEMEVAL_S_SCORES;
    expect(scores.map((r) => r.system)).not.toContain('agentmemory');
    expect(scores.some((r) => r.sourceHref.includes('JordanMcCann'))).toBe(false);
    expect(scores.find((r) => r.system === 'rohitg00/agentmemory')).toMatchObject({
      accuracyPct: 92.6,
      accuracyLabel: '92.6% (463/500)',
      answerModel: 'Claude Sonnet 5.5',
      sourceHref:
        'https://github.com/rohitg00/agentmemory/blob/03e50c6491c61261e3bdcb089bf32d4ab21e5e09/website/public/longmemeval-answers.json',
    });
    const order = scores.map((r) => r.accuracyPct);
    expect(order).toEqual([...order].sort((a, b) => b - a));
  });

  it('defines 5 multi-axis comparison chart rows with valid 0..100 bar percentages and reserves self tone for AgentOS', () => {
    expect(COMPARISON_CHART_ROWS).toHaveLength(5);
    for (const row of COMPARISON_CHART_ROWS) {
      expect(row.receiptUrl).toMatch(/^https:\/\/github\.com\/framerslab\/agentos-bench\//);
      for (const bar of row.primaryBars ?? []) {
        expect(bar.pct).toBeGreaterThanOrEqual(0);
        expect(bar.pct).toBeLessThanOrEqual(100);
      }
      for (const bar of row.secondaryBars ?? []) {
        expect(bar.pct).toBeGreaterThanOrEqual(0);
        expect(bar.pct).toBeLessThanOrEqual(100);
      }
      for (const pair of row.pairedBars ?? []) {
        expect(pair.withoutPct).toBeGreaterThanOrEqual(0);
        expect(pair.withoutPct).toBeLessThanOrEqual(100);
        expect(pair.withPct).toBeGreaterThanOrEqual(0);
        expect(pair.withPct).toBeLessThanOrEqual(100);
        if (pair.tone === 'self') {
          expect(pair.library).toBe('AgentOS');
        } else {
          expect(pair.tone).toBe('peer');
        }
      }
    }
  });
});
