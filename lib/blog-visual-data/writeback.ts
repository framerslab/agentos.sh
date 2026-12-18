import writebackSession3Json from './writeback-session3.json';
import type { WritebackSession3Dataset } from './types';

function loadWritebackDataset(raw: unknown): WritebackSession3Dataset {
  if (
    typeof raw !== 'object' ||
    raw === null ||
    !Array.isArray((raw as { cases?: unknown }).cases) ||
    !Array.isArray((raw as { summary?: unknown }).summary)
  ) {
    throw new Error('Malformed writeback-session3.json dataset: expected cases[] and summary[].');
  }
  return raw as WritebackSession3Dataset;
}

/**
 * Pinned Session 3 causal memory write-back receipt exported from
 * `framerslab/agentos-bench/results/2026-12/writeback-session3-causal.json`
 * (`lib/blog-visual-data/writeback-session3.json`).
 *
 * Kept in its own module so lazy-loaded widgets pull this dataset only on
 * articles that render `writeback-replay` or `prompt-inspector`.
 */
export const WRITEBACK_SESSION3_DATASET: WritebackSession3Dataset =
  loadWritebackDataset(writebackSession3Json);
