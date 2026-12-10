import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { applyTheme, getDefaultTheme, THEME_VERSION, themes } from '../themes';

interface FakeStorage {
  store: Map<string, string>;
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
  removeItem: (k: string) => void;
}

function createFakeEnv() {
  const props = new Map<string, string>();
  const attrs = new Map<string, string>();
  const classes = new Set<string>(['dark']);
  const events: Array<{ type: string; detail: unknown }> = [];

  const storage: FakeStorage = {
    store: new Map<string, string>(),
    getItem(k: string) {
      return this.store.has(k) ? this.store.get(k)! : null;
    },
    setItem(k: string, v: string) {
      this.store.set(k, v);
    },
    removeItem(k: string) {
      this.store.delete(k);
    },
  };

  const fakeDocument = {
    documentElement: {
      style: {
        setProperty(name: string, value: string) {
          props.set(name, value);
        },
        removeProperty(name: string) {
          props.delete(name);
        },
      },
      classList: {
        contains(cls: string) {
          return classes.has(cls);
        },
      },
      setAttribute(name: string, value: string) {
        attrs.set(name, value);
      },
      getAttribute(name: string) {
        return attrs.get(name) ?? null;
      },
    },
  };

  const fakeWindow = {
    dispatchEvent(event: { type: string; detail?: unknown }) {
      events.push({ type: event.type, detail: event.detail });
      return true;
    },
  };

  class FakeCustomEvent {
    type: string;
    detail: unknown;
    constructor(type: string, init?: { detail?: unknown }) {
      this.type = type;
      this.detail = init?.detail;
    }
  }

  return { props, attrs, classes, events, storage, fakeDocument, fakeWindow, FakeCustomEvent };
}

describe('lib/themes', () => {
  const originals = {
    document: globalThis.document,
    window: globalThis.window,
    localStorage: globalThis.localStorage,
    CustomEvent: globalThis.CustomEvent,
  };

  let env: ReturnType<typeof createFakeEnv>;

  beforeEach(() => {
    env = createFakeEnv();
    Object.defineProperty(globalThis, 'document', { value: env.fakeDocument, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'window', { value: env.fakeWindow, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: env.storage, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'CustomEvent', { value: env.FakeCustomEvent, configurable: true, writable: true });
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(originals)) {
      if (value === undefined) {
        delete (globalThis as Record<string, unknown>)[key];
      } else {
        Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
      }
    }
  });

  it('applies Twilight Neo WCAG AAA tokens in dark and light modes and dispatches theme-change event', () => {
    applyTheme('twilight-neo', true);

    expect(env.attrs.get('data-theme')).toBe('twilight-neo');
    expect(env.props.get('--color-background-primary')).toBe('#060912');
    expect(env.props.get('--color-text-primary')).toBe('#f4f8ff');
    expect(env.props.get('--accent-primary')).toBe('#38ebff');
    expect(env.props.get('--color-text-link')).toBe('#4ef0ff');
    expect(env.props.get('--brand-text-start')).toBe('#38ebff');
    expect(env.props.get('--glass-surface')).toBe(themes['twilight-neo'].dark.background.glass);
    expect(env.props.get('--focus-ring')).toBe('0 0 0 3px #38ebff');
    expect(env.storage.getItem('agentos-theme')).toBe('twilight-neo');
    expect(env.events).toEqual([{ type: 'agentos-theme-change', detail: { themeName: 'twilight-neo', isDark: true } }]);

    applyTheme('twilight-neo', false, { persist: false });
    expect(env.props.get('--color-background-primary')).toBe('#f7fbff');
    expect(env.props.get('--accent-primary')).toBe('#005b70');
    expect(env.props.get('--color-text-link')).toBe('#00556b');
    expect(env.events.at(-1)).toEqual({
      type: 'agentos-theme-change',
      detail: { themeName: 'twilight-neo', isDark: false },
    });
  });

  it('removes Twilight Neo link override and updates per-theme tertiary & glass tokens when switching palettes', () => {
    applyTheme('twilight-neo', true);
    expect(env.props.get('--color-text-link')).toBe('#4ef0ff');

    applyTheme('retro-terminus', false);
    expect(env.attrs.get('data-theme')).toBe('retro-terminus');
    expect(env.props.has('--color-text-link')).toBe(false);
    expect(env.props.get('--accent-tertiary')).toBe('#15803d');
    expect(env.props.get('--color-accent-tertiary')).toBe('#15803d');
    expect(env.props.get('--glass-surface')).toBe(themes['retro-terminus'].light.background.glass);
    expect(env.storage.getItem('agentos-theme')).toBe('retro-terminus');
  });

  it('defaults to twilight-neo when unset or invalid, while preserving valid saved palettes across version updates', () => {
    expect(getDefaultTheme()).toBe('twilight-neo');
    expect(env.storage.getItem('agentos-theme-version')).toBe(THEME_VERSION);

    // Simulate a visitor who explicitly picked sakura-sunset under an older version.
    env.storage.setItem('agentos-theme-version', '2026-04-01-old');
    env.storage.setItem('agentos-theme', 'sakura-sunset');
    expect(getDefaultTheme()).toBe('sakura-sunset');
    expect(env.storage.getItem('agentos-theme')).toBe('sakura-sunset');
    expect(env.storage.getItem('agentos-theme-version')).toBe(THEME_VERSION);

    // Invalid and inherited prototype keys fall back to twilight-neo without throwing.
    env.storage.setItem('agentos-theme', 'nonexistent-palette');
    expect(getDefaultTheme()).toBe('twilight-neo');
    env.storage.setItem('agentos-theme', 'constructor');
    expect(getDefaultTheme()).toBe('twilight-neo');
    expect(() => applyTheme('constructor' as unknown as 'twilight-neo', true)).not.toThrow();
  });

  it('preserves a valid saved palette when localStorage reads succeed but quota blocks writes', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem(k: string) {
          if (k === 'agentos-theme') return 'sakura-sunset';
          if (k === 'agentos-theme-version') return '2026-04-01-old';
          return null;
        },
        setItem() {
          throw new Error('QuotaExceededError');
        },
      },
      configurable: true,
      writable: true,
    });

    expect(getDefaultTheme()).toBe('sakura-sunset');
  });

  it('survives SecurityError when localStorage is blocked', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem() {
          throw new Error('SecurityError');
        },
        setItem() {
          throw new Error('SecurityError');
        },
      },
      configurable: true,
      writable: true,
    });

    expect(getDefaultTheme()).toBe('twilight-neo');
    expect(() => applyTheme('twilight-neo', true)).not.toThrow();
    expect(env.attrs.get('data-theme')).toBe('twilight-neo');
  });
});
