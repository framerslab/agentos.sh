import guardrailTelemetryJson from './guardrail-telemetry.json';
import type { GuardrailTelemetryDataset } from './types';

function loadGuardrailTelemetry(raw: unknown): GuardrailTelemetryDataset {
  if (
    typeof raw !== 'object' ||
    raw === null ||
    !Array.isArray((raw as { systems?: unknown }).systems) ||
    !Array.isArray((raw as { cuesV0247?: unknown }).cuesV0247)
  ) {
    throw new Error('Malformed guardrail-telemetry.json dataset: expected systems[] and cuesV0247[].');
  }
  return raw as GuardrailTelemetryDataset;
}

/**
 * Pinned guardrail telemetry, cue regex families (`@framers/agentos@0.24.4` and
 * `0.24.7`), rewrite diffs (`#1099`..`#1102`), and 256-turn latency distributions
 * exported from `persona-vendor-anti-gaslighting-head2head.json`
 * (`lib/blog-visual-data/guardrail-telemetry.json`).
 */
export const GUARDRAIL_TELEMETRY_DATASET: GuardrailTelemetryDataset =
  loadGuardrailTelemetry(guardrailTelemetryJson);
