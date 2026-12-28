"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ModeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] text-[var(--color-text-primary)] transition-colors duration-[120ms]"
        aria-label="Toggle theme"
      >
        <span className="h-3.5 w-3.5 rounded-full border border-[var(--ao-glyph)]" />
      </button>
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      aria-pressed={isDark}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[var(--color-text-primary)]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[var(--color-text-primary)]" aria-hidden="true" />
      )}
      <span className="sr-only">Toggle theme</span>
    </button>
  );
}
