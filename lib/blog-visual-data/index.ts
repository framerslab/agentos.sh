import guardrailTelemetryJson from './guardrail-telemetry.json';
import writebackSession3Json from './writeback-session3.json';
import type { GuardrailTelemetryDataset, WritebackSession3Dataset } from './types';

export const GUARDRAIL_TELEMETRY_DATASET =
  guardrailTelemetryJson as unknown as GuardrailTelemetryDataset;

export const WRITEBACK_SESSION3_DATASET =
  writebackSession3Json as unknown as WritebackSession3Dataset;
