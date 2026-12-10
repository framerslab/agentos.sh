"use client";

import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import type { ThemeProviderProps } from "next-themes/dist/types";
import { applyTheme, getDefaultTheme, themes, type ThemeName } from "@/lib/themes";
import { applyVisualTheme } from "@/lib/visual-design-system";

/**
 * Single root owner that keeps the active palette CSS variables in sync whenever
 * dark/light mode changes across any route. Avoids duplicate ThemeSelector instances
 * overwriting each other's palette state on mode toggle, and waits until `resolvedTheme`
 * settles to 'light' or 'dark' so 'system' mode never flashes dark tokens onto light.
 */
function ThemePaletteSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (resolvedTheme !== "light" && resolvedTheme !== "dark") return;
    const isDark = resolvedTheme === "dark";
    const attr = document.documentElement.getAttribute("data-theme") as ThemeName | null;
    const active: ThemeName = attr && attr in themes ? attr : getDefaultTheme();
    applyTheme(active, isDark, { persist: false });
    applyVisualTheme(active, isDark);
  }, [resolvedTheme]);

  useEffect(() => {
    const onThemeChange = (e: Event) => {
      const detail = (e as CustomEvent<{ themeName?: string; isDark?: boolean }>).detail;
      if (detail?.themeName && detail.themeName in themes) {
        applyVisualTheme(detail.themeName, detail.isDark ?? document.documentElement.classList.contains("dark"));
      }
    };
    window.addEventListener("agentos-theme-change", onThemeChange);
    return () => window.removeEventListener("agentos-theme-change", onThemeChange);
  }, []);

  return null;
}

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={true}
      disableTransitionOnChange
      storageKey="agentos-mode"
      {...props}
    >
      <ThemePaletteSync />
      {children}
    </NextThemesProvider>
  );
}
