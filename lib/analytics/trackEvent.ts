'use client';

export type AgentosEventProps = Record<string, string | number | boolean>;

interface StoredConsentRecord {
  purposes?: {
    count?: boolean;
    measure?: boolean;
    record?: boolean;
  } | null;
}

interface AgentosConsentGlobal {
  purposes?: () => {
    count?: boolean;
    measure?: boolean;
    record?: boolean;
  } | null | undefined;
}

interface AnalyticsWindow extends Window {
  agentosConsent?: AgentosConsentGlobal;
  plausible?: (eventName: string, options?: { props?: AgentosEventProps }) => void;
  gtag?: (command: string, eventName: string, params?: AgentosEventProps) => void;
  posthog?: { capture?: (eventName: string, props?: AgentosEventProps) => void };
  doNotTrack?: string;
}

const CONSENT_STORAGE_KEY = 'analytics_consent_purposes';
const PLAUSIBLE_IGNORE_KEY = 'plausible_ignore';

function hasPrivacyOptOutSignal(): boolean {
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
 * Emit a custom interaction event strictly behind browser privacy signals and
 * the visitor's stored `analytics_consent_purposes` choices.
 *
 * - Returns immediately (no-op) when `navigator.globalPrivacyControl === true`
 *   or Do Not Track is `'1'` / `'yes'`.
 * - Forwards to `window.plausible` only if loaded and cookieless page counts
 *   have not been rejected (`plausible_ignore` or `purposes.count === false`).
 * - Forwards to `window.gtag` and `window.posthog.capture` strictly when
 *   `localStorage.getItem('analytics_consent_purposes')` has
 *   `purposes.measure === true`.
 * - Initiates zero network requests before consent and swallows any storage or
 *   transport exception so interactive UI never throws.
 */
export function trackAgentosEvent(eventName: string, props?: AgentosEventProps): void {
  if (typeof window === 'undefined' || hasPrivacyOptOutSignal()) return;

  try {
    const win = window as AnalyticsWindow;
    const livePurposes = win.agentosConsent?.purposes?.();

    let storedRecord: StoredConsentRecord | null = null;
    let plausibleIgnored = false;
    try {
      const raw = window.localStorage?.getItem(CONSENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object') {
          storedRecord = parsed as StoredConsentRecord;
        }
      }
      plausibleIgnored = window.localStorage?.getItem(PLAUSIBLE_IGNORE_KEY) === 'true';
    } catch {
      // Storage blocked in sandboxed frames or strict browser modes.
    }

    const storedPurposes =
      storedRecord?.purposes && typeof storedRecord.purposes === 'object'
        ? storedRecord.purposes
        : null;

    const countAllowed =
      !plausibleIgnored &&
      storedPurposes?.count !== false &&
      livePurposes?.count !== false;

    if (countAllowed && typeof win.plausible === 'function') {
      if (props && Object.keys(props).length > 0) {
        win.plausible(eventName, { props });
      } else {
        win.plausible(eventName);
      }
    }

    const measureConsented =
      storedPurposes?.measure === true && livePurposes?.measure !== false;

    if (measureConsented) {
      win.gtag?.('event', eventName, props);
      win.posthog?.capture?.(eventName, props);
    }
  } catch {
    // Never allow analytics errors to disrupt UI interactions.
  }
}
