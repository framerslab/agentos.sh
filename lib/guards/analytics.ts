'use client';

export type GuardsAnalyticsEvent =
  | 'guards_page_viewed'
  | 'guards_pillar_selected'
  | 'guards_stack_tab_selected'
  | 'guards_stream_demo_run'
  | 'guards_snippet_copied';

type AnalyticsProps = Record<string, string | number | boolean>;

interface ConsentState {
  count?: boolean;
  measure?: boolean;
  record?: boolean;
}

interface AgentosConsentGlobal {
  purposes?: () => ConsentState | null | undefined;
}

interface AnalyticsWindow extends Window {
  agentosConsent?: AgentosConsentGlobal;
  plausible?: (eventName: string, options?: { props?: AnalyticsProps }) => void;
  posthog?: { capture?: (eventName: string, props?: AnalyticsProps) => void };
  gtag?: (command: string, eventName: string, params?: AnalyticsProps) => void;
  doNotTrack?: string;
}

function hasBrowserPrivacySignal(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  const win = window as AnalyticsWindow;
  return (
    nav.globalPrivacyControl === true ||
    nav.doNotTrack === '1' ||
    nav.doNotTrack === 'yes' ||
    win.doNotTrack === '1'
  );
}

/**
 * Emit an optional interaction event strictly behind `window.agentosConsent`.
 * Sends zero network traffic when Global Privacy Control, Do Not Track, or a
 * visitor's consent choice disables the corresponding purpose.
 */
export function trackGuardsEvent(event: GuardsAnalyticsEvent, props: AnalyticsProps = {}): void {
  if (typeof window === 'undefined' || hasBrowserPrivacySignal()) return;
  const win = window as AnalyticsWindow;
  const purposes = win.agentosConsent?.purposes?.();
  if (!purposes) return;

  try {
    if (purposes.count === true && typeof win.plausible === 'function') {
      win.plausible(event, { props });
    }
    if (purposes.measure === true) {
      if (typeof win.posthog?.capture === 'function') {
        win.posthog.capture(event, props);
      }
      if (typeof win.gtag === 'function') {
        win.gtag('event', event, props);
      }
    }
  } catch {
    // Ignore analytics transport errors so interactive UI never fails.
  }
}
