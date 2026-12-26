import { afterEach, describe, expect, test, vi } from 'vitest';
import { trackGuardsEvent } from '@/lib/guards/analytics';

describe('trackGuardsEvent consent and browser privacy signal gating', () => {
  const originalWindow = globalThis.window;
  const originalNavigator = globalThis.navigator;

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true, writable: true });
  });

  function installEnv(opts: {
    gpc?: boolean;
    navDnt?: string;
    winDnt?: string;
    purposes?: { count?: boolean; measure?: boolean; record?: boolean } | null;
    plausible?: ReturnType<typeof vi.fn>;
    posthogCapture?: ReturnType<typeof vi.fn>;
    gtag?: ReturnType<typeof vi.fn>;
  }) {
    const win: Record<string, unknown> = {
      doNotTrack: opts.winDnt,
      plausible: opts.plausible,
      posthog: opts.posthogCapture ? { capture: opts.posthogCapture } : undefined,
      gtag: opts.gtag,
      agentosConsent:
        opts.purposes === undefined
          ? undefined
          : { purposes: () => opts.purposes },
    };
    const nav: Record<string, unknown> = {
      globalPrivacyControl: opts.gpc,
      doNotTrack: opts.navDnt,
    };
    Object.defineProperty(globalThis, 'window', { value: win, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true, writable: true });
  }

  test('emits zero calls when Global Privacy Control or Do Not Track is enabled', () => {
    const plausible = vi.fn();
    const posthogCapture = vi.fn();
    const gtag = vi.fn();

    installEnv({ gpc: true, purposes: { count: true, measure: true }, plausible, posthogCapture, gtag });
    trackGuardsEvent('guards_page_viewed', { route: '/guards/' });
    expect(plausible).not.toHaveBeenCalled();
    expect(posthogCapture).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();

    installEnv({ navDnt: '1', purposes: { count: true, measure: true }, plausible, posthogCapture, gtag });
    trackGuardsEvent('guards_page_viewed', { route: '/guards/' });
    expect(plausible).not.toHaveBeenCalled();

    installEnv({ winDnt: '1', purposes: { count: true, measure: true }, plausible, posthogCapture, gtag });
    trackGuardsEvent('guards_page_viewed', { route: '/guards/' });
    expect(plausible).not.toHaveBeenCalled();
  });

  test('emits zero calls when agentosConsent is absent or all purposes are rejected', () => {
    const plausible = vi.fn();
    const posthogCapture = vi.fn();
    const gtag = vi.fn();

    installEnv({ purposes: undefined, plausible, posthogCapture, gtag });
    trackGuardsEvent('guards_stream_demo_run', { preset: 'sse-secret-diff' });
    expect(plausible).not.toHaveBeenCalled();
    expect(posthogCapture).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();

    installEnv({ purposes: { count: false, measure: false }, plausible, posthogCapture, gtag });
    trackGuardsEvent('guards_stream_demo_run', { preset: 'sse-secret-diff' });
    expect(plausible).not.toHaveBeenCalled();
    expect(posthogCapture).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();
  });

  test('routes count to Plausible only and measure to PostHog and gtag', () => {
    const plausible = vi.fn();
    const posthogCapture = vi.fn();
    const gtag = vi.fn();

    installEnv({ purposes: { count: true, measure: false }, plausible, posthogCapture, gtag });
    trackGuardsEvent('guards_stack_tab_selected', { stack: 'openai' });
    expect(plausible).toHaveBeenCalledTimes(1);
    expect(posthogCapture).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();

    installEnv({ purposes: { count: false, measure: true }, plausible, posthogCapture, gtag });
    trackGuardsEvent('guards_snippet_copied', { stack: 'mcp' });
    expect(plausible).toHaveBeenCalledTimes(1);
    expect(posthogCapture).toHaveBeenCalledWith('guards_snippet_copied', { stack: 'mcp' });
    expect(gtag).toHaveBeenCalledWith('event', 'guards_snippet_copied', { stack: 'mcp' });
  });

  test('swallows transport exceptions so interactive UI never crashes', () => {
    const throwingPlausible = vi.fn(() => {
      throw new Error('network blocked');
    });
    installEnv({ purposes: { count: true, measure: false }, plausible: throwingPlausible });
    expect(() => trackGuardsEvent('guards_page_viewed')).not.toThrow();
  });
});
