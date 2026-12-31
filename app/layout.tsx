import type { ReactNode } from 'react';
import { Inter, JetBrains_Mono } from 'next/font/google';
import '../styles/tokens.css';
import './globals.css';
import { defaultLocale } from '../i18n';
import DiagramZoom from '../components/DiagramZoom';

// `display: 'optional'` caused pages to render in system fallback on one load
// and `Inter` on the next load whenever first-paint exceeded 100ms.
// `display: 'swap'` paired with `preload: true`, Next.js's metric-matched
// `adjustFontFallback: true`, fixed-height header/hero tracks, and unified
// `var(--font-inter)` usage renders `Inter` and `JetBrains Mono` deterministically
// across every load without fallback lottery.
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
  preload: true,
  adjustFontFallback: true,
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
  preload: true,
  adjustFontFallback: true,
});

export default function RootLayout({ children }: { children: ReactNode }) {
  const lang = defaultLocale;
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        {/*
         * Synchronous theme bootstrap. Runs before <body> paints so the
         * page never flashes the wrong mode on first load.
         *
         * Reads two keys:
         *   - agentos-mode  ('light' | 'dark' | 'system'), set by
         *     next-themes (storageKey in components/theme-provider.tsx)
         *   - agentos-theme (the named theme: 'twilight-neo' etc.), set
         *     by lib/themes.ts applyTheme()
         *
         * Mirrors lib/themes.ts THEME_VERSION so a stale theme name is
         * cleared the first time a user lands after a version bump.
         * This is duplication on purpose: the body-side theme code
         * still runs on hydration (and is the source of truth for
         * subsequent changes), but the head-side bootstrap eliminates
         * the dark→light flash that was visible on first paint.
         */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var THEME_VERSION = '2026-12-28-obsidian-paper';
                  var modeKey = 'agentos-mode';
                  var themeKey = 'agentos-theme';
                  var versionKey = 'agentos-theme-version';
                  var validThemes = {
                    'sakura-sunset': 1,
                    'twilight-neo': 1,
                    'aurora-daybreak': 1,
                    'warm-embrace': 1,
                    'retro-terminus': 1
                  };

                  var savedTheme = localStorage.getItem(themeKey);
                  var theme = (savedTheme && Object.prototype.hasOwnProperty.call(validThemes, savedTheme)) ? savedTheme : 'twilight-neo';

                  try {
                    var ver = localStorage.getItem(versionKey);
                    if (ver !== THEME_VERSION) {
                      localStorage.setItem(versionKey, THEME_VERSION);
                    }
                  } catch (e) { /* quota-full storage must not discard read preferences */ }

                  var mode = localStorage.getItem(modeKey);
                  if (!mode) {
                    mode = 'dark';
                  } else if (mode === 'system') {
                    mode = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }
                  if (mode === 'dark') {
                    document.documentElement.classList.add('dark');
                    document.documentElement.style.colorScheme = 'dark';
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.style.colorScheme = 'light';
                  }

                  document.documentElement.setAttribute('data-theme', theme);

                  // BenchmarkBanner dismissal — sync-check before paint so
                  // returning visitors don't see the banner flash in then
                  // out (the React useState/useEffect path renders visible
                  // → measures localStorage → hides, producing a ~70px CLS
                  // shift Lighthouse attributed 0.16 to on mobile). Keep
                  // the storage key in sync with the BenchmarkBanner
                  // STORAGE_KEY constant.
                  if (localStorage.getItem('agentos-banner-2026-04-29') === 'dismissed') {
                    document.documentElement.setAttribute('data-banner-dismissed', 'true');
                  }
                } catch (e) { /* swallow: localStorage may be unavailable in some embeds */ }
              })();
            `,
          }}
        />
        <style
          dangerouslySetInnerHTML={{
            __html: `
          * { box-sizing: border-box; }
          html, body { width: 100%; margin: 0; padding: 0; }
          html { height: 100%; overflow-x: clip; }
          body { min-height: 100vh; overflow-x: clip; }

          .skip-to-content { position: absolute; left: -9999px; z-index: 999; padding: 0.75rem 1.25rem; background: var(--color-accent-primary, #00566a); color: var(--ao-accent-ink, #ffffff); text-decoration: none; border-radius: 4px; font-weight: 600; font-size: 15px; }
          .skip-to-content:focus { left: 1rem; top: 1rem; outline: 2px solid var(--color-accent-primary, #38ebff); outline-offset: 2px; }
          .skeleton { position: relative; overflow: hidden; border-radius: 0.5rem; }
          .skeleton::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent 0%, rgba(200,200,200,0.3) 50%, transparent 100%); animation: skeleton-shimmer 2s ease-in-out infinite; }
          @keyframes skeleton-shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }

          .hero-critical { display: flex; flex-direction: column; justify-content: center; position: relative; min-height: 100vh; overflow: hidden; }
          .hero-critical > * { position: relative; z-index: 1; }

          /* Banner dismissal — paired with the bootstrap script that sets
             data-banner-dismissed before paint. The banner's own
             useState(false) default would otherwise render visible then
             vanish on hydration, shifting the hero down by ~70px. */
          html[data-banner-dismissed="true"] [aria-label="Latest benchmark result"] { display: none; }

          @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after {
              animation-duration: 0.01ms !important;
              animation-iteration-count: 1 !important;
              transition-duration: 0.01ms !important;
              scroll-behavior: auto !important;
            }
          }
        `
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={`${inter.variable} ${jetbrainsMono.variable} min-h-screen antialiased transition-theme bg-background-primary text-text-primary`}
      >
        <DiagramZoom />
        {children}
        {/* Dresses the line under the header on a holiday. Empty on every other day. */}
        <script src="/season.js" defer />
      </body>
    </html>
  );
}

