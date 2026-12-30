import { afterEach, describe, expect, test, vi } from 'vitest';
import { trackAgentosEvent } from '@/lib/analytics/trackEvent';

describe('trackAgentosEvent consent and privacy signal gating', () => {
  const originalWindow = globalThis.window;
  const originalNavigator = globalThis.navigator;

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
      writable: true,
    });
  });

  function installBrowserEnv(opts: {
    gpc?: boolean;
    navDnt?: string;
    winDnt?: string;
    storage?: Record<string, string>;
    livePurposes?: { count?: boolean; measure?: boolean; record?: boolean } | null;
    plausible?: ReturnType<typeof vi.fn>;
    gtag?: ReturnType<typeof vi.fn>;
    posthogCapture?: ReturnType<typeof vi.fn>;
  }) {
    const store = new Map<string, string>(Object.entries(opts.storage ?? {}));
    const localStorageMock = {
      getItem: vi.fn((key: string) => (store.has(key) ? store.get(key)! : null)),
    };
    const win: Record<string, unknown> = {
      doNotTrack: opts.winDnt,
      localStorage: localStorageMock,
      plausible: opts.plausible,
      gtag: opts.gtag,
      posthog: opts.posthogCapture ? { capture: opts.posthogCapture } : undefined,
      agentosConsent:
        opts.livePurposes === undefined
          ? undefined
          : { purposes: () => opts.livePurposes },
    };
    const nav: Record<string, unknown> = {
      globalPrivacyControl: opts.gpc,
      doNotTrack: opts.navDnt,
    };
    Object.defineProperty(globalThis, 'window', {
      value: win,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'navigator', {
      value: nav,
      configurable: true,
      writable: true,
    });
  }

  test('returns immediately with zero vendor calls when Global Privacy Control or Do Not Track is set', () => {
    const plausible = vi.fn();
    const gtag = vi.fn();
    const posthogCapture = vi.fn();
    const accepted = JSON.stringify({ purposes: { count: true, measure: true, record: false } });

    installBrowserEnv({
      gpc: true,
      storage: { analytics_consent_purposes: accepted },
      plausible,
      gtag,
      posthogCapture,
    });
    trackAgentosEvent('gmi_pipeline_stage_selected', { stageId: 'premiseGuard', direction: 'outbound' });
    expect(plausible).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();
    expect(posthogCapture).not.toHaveBeenCalled();

    installBrowserEnv({
      navDnt: '1',
      storage: { analytics_consent_purposes: accepted },
      plausible,
      gtag,
      posthogCapture,
    });
    trackAgentosEvent('evals_persona_metric_selected', { metricId: 'paraphrase-recall' });
    expect(plausible).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();
    expect(posthogCapture).not.toHaveBeenCalled();
  });

  test('never forwards to gtag or posthog before stored analytics_consent_purposes has measure: true', () => {
    const plausible = vi.fn();
    const gtag = vi.fn();
    const posthogCapture = vi.fn();

    installBrowserEnv({ plausible, gtag, posthogCapture });
    trackAgentosEvent('gmi_memory_preset_selected', { presetId: 'hybrid-rerank' });
    expect(plausible).toHaveBeenCalledWith('gmi_memory_preset_selected', {
      props: { presetId: 'hybrid-rerank' },
    });
    expect(gtag).not.toHaveBeenCalled();
    expect(posthogCapture).not.toHaveBeenCalled();

    const rejected = JSON.stringify({ purposes: { count: false, measure: false, record: false } });
    plausible.mockClear();
    installBrowserEnv({
      storage: { analytics_consent_purposes: rejected },
      plausible,
      gtag,
      posthogCapture,
    });
    trackAgentosEvent('gmi_memory_preset_selected', { presetId: 'semantic-graph' });
    expect(plausible).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();
    expect(posthogCapture).not.toHaveBeenCalled();
  });

  test('forwards to gtag and posthog strictly when stored analytics_consent_purposes has measure: true', () => {
    const plausible = vi.fn();
    const gtag = vi.fn();
    const posthogCapture = vi.fn();
    const consented = JSON.stringify({ purposes: { count: true, measure: true, record: false } });

    installBrowserEnv({
      storage: { analytics_consent_purposes: consented },
      plausible,
      gtag,
      posthogCapture,
    });
    trackAgentosEvent('evals_persona_metric_selected', { metricId: 'false-premise-pushback' });
    expect(plausible).toHaveBeenCalledWith('evals_persona_metric_selected', {
      props: { metricId: 'false-premise-pushback' },
    });
    expect(gtag).toHaveBeenCalledWith('event', 'evals_persona_metric_selected', {
      metricId: 'false-premise-pushback',
    });
    expect(posthogCapture).toHaveBeenCalledWith('evals_persona_metric_selected', {
      metricId: 'false-premise-pushback',
    });
  });

  test('swallows malformed JSON or transport exceptions without throwing', () => {
    const throwingPlausible = vi.fn(() => {
      throw new Error('blocked');
    });
    installBrowserEnv({
      storage: { analytics_consent_purposes: '{broken-json' },
      plausible: throwingPlausible,
    });
    expect(() => trackAgentosEvent('gmi_flow_mode_selected', { flowMode: 'outbound' })).not.toThrow();
  });
});
