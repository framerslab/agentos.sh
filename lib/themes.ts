// Enhanced Theme configuration for AgentOS Landing with Neumorphic Design
export type ThemeName = 'sakura-sunset' | 'twilight-neo' | 'aurora-daybreak' | 'warm-embrace' | 'retro-terminus';

export interface ColorScheme {
  background: {
    primary: string;
    secondary: string;
    tertiary: string;
    glass?: string; // Glass morphism background
  };
  text: {
    primary: string;
    secondary: string;
    muted: string;
    placeholder?: string;
    contrast?: string; // High contrast for accessibility
  };
  accent: {
    primary: string;
    secondary: string;
    hover?: string;
    focus?: string;
    gradient?: string; // Gradient accents
  };
  border: {
    primary: string;
    interactive: string;
    subtle?: string;
  };
  glow?: {
    color: string;
    intensity: string;
  };
  neumorphic?: {
    light: string; // Light shadow color
    dark: string;  // Dark shadow color
    ambient: string; // Ambient light color
  };
}

export interface Theme {
  name: string;
  description: string;
  descriptor: string;
  light: ColorScheme;
  dark: ColorScheme;
  animations: {
    particles: string;
    transitions: string;
    glows: string;
    hover: string;
  };
}

/** Contrast-safe 3-stop text gradient colors per theme and mode (WCAG AA+ on theme surfaces). */
const THEME_TEXT_GRADIENTS: Record<ThemeName, { light: [string, string, string]; dark: [string, string, string] }> = {
  'twilight-neo': {
    light: ['#2E1A8A', '#2E1A8A', '#2E1A8A'],
    dark: ['#47E9FF', '#47E9FF', '#47E9FF'],
  },
  'sakura-sunset': {
    light: ['#9d174d', '#be185d', '#7e22ce'],
    dark: ['#f9a8d4', '#f472b6', '#e9d5ff'],
  },
  'aurora-daybreak': {
    light: ['#9d174d', '#6d28d9', '#0369a1'],
    dark: ['#f472b6', '#c4b5fd', '#7dd3fc'],
  },
  'warm-embrace': {
    light: ['#9a3412', '#92400e', '#7c2d12'],
    dark: ['#fdba74', '#fcd34d', '#fca5a5'],
  },
  'retro-terminus': {
    light: ['#14532d', '#166534', '#15803d'],
    dark: ['#4ade80', '#86efac', '#22c55e'],
  },
};

export const themes: Record<ThemeName, Theme> = {
  'sakura-sunset': {
    name: 'Sakura Sunset',
    description: 'Digital empathy with warm pink tones',
    descriptor: 'Warm & expressive',
    light: {
      background: {
        primary: 'hsl(340, 45%, 97%)',
        secondary: 'hsl(340, 40%, 94%)',
        tertiary: 'hsl(340, 35%, 90%)',
        glass: 'hsla(340, 45%, 97%, 0.8)'
      },
      text: {
        primary: 'hsl(340, 30%, 20%)',
        secondary: 'hsl(340, 25%, 35%)',
        muted: 'hsl(340, 20%, 50%)',
        placeholder: 'hsl(335, 30%, 65%)',
        contrast: 'hsl(340, 35%, 15%)'
      },
      accent: {
        primary: 'hsl(335, 75%, 61%)',
        secondary: 'hsl(345, 70%, 65%)',
        hover: 'hsl(335, 80%, 55%)',
        focus: 'hsl(335, 70%, 48%)',
        gradient: 'linear-gradient(135deg, hsl(335, 75%, 61%), hsl(345, 70%, 65%))'
      },
      border: {
        primary: 'hsl(340, 20%, 85%)',
        interactive: 'hsl(335, 60%, 60%)',
        subtle: 'hsl(340, 15%, 92%)'
      },
      glow: {
        color: 'hsl(335, 75%, 58%)',
        intensity: '0.2'
      },
      neumorphic: {
        light: 'hsla(340, 40%, 100%, 0.8)',
        dark: 'hsla(340, 30%, 80%, 0.3)',
        ambient: 'hsla(335, 75%, 58%, 0.1)'
      }
    },
    dark: {
      background: {
        primary: 'hsl(340, 25%, 16%)',
        secondary: 'hsl(340, 22%, 22%)',
        tertiary: 'hsl(340, 20%, 28%)',
        glass: 'hsla(340, 25%, 16%, 0.8)'
      },
      text: {
        primary: 'hsl(25, 60%, 92%)',
        secondary: 'hsl(345, 25%, 75%)',
        muted: 'hsl(340, 15%, 60%)',
        placeholder: 'hsl(335, 70%, 82%)',
        contrast: 'hsl(25, 70%, 96%)'
      },
      accent: {
        primary: 'hsl(335, 80%, 72%)',
        secondary: 'hsl(345, 75%, 80%)',
        hover: 'hsl(335, 85%, 78%)',
        focus: 'hsl(335, 75%, 65%)',
        gradient: 'linear-gradient(135deg, hsl(335, 80%, 72%), hsl(345, 75%, 80%))'
      },
      border: {
        primary: 'hsl(340, 15%, 35%)',
        interactive: 'hsl(335, 70%, 60%)',
        subtle: 'hsl(340, 18%, 25%)'
      },
      glow: {
        color: 'hsl(335, 80%, 72%)',
        intensity: '0.3'
      },
      neumorphic: {
        light: 'hsla(340, 20%, 30%, 0.2)',
        dark: 'hsla(340, 30%, 10%, 0.6)',
        ambient: 'hsla(335, 80%, 72%, 0.15)'
      }
    },
    animations: {
      particles: 'cherry-blossoms',
      transitions: 'smooth-organic',
      glows: 'soft-pearlescent',
      hover: 'magnetic-gentle'
    }
  },

  'twilight-neo': {
    name: 'Obsidian & Paper',
    description: 'High-contrast orbital midnight indigo-obsidian and warm daylight paper system',
    descriptor: 'Default runtime look',
    light: {
      background: {
        primary: '#FAF8F5',
        secondary: '#FFFFFF',
        tertiary: '#F2EFE9',
        glass: 'rgba(250, 248, 245, 0.96)'
      },
      text: {
        primary: '#0B0A14',    // 19.1:1 on #FAF8F5 ground
        secondary: '#262338',  // 14.5:1 on ground & panel (passes 12:1 body floor)
        muted: '#38344E',      // 11.1:1 quiet words
        placeholder: '#585472',// 6.2:1 glyphs/icons only
        contrast: '#FFFFFF'
      },
      accent: {
        primary: '#2E1A8A',    // 12.3:1 on #FAF8F5 ground
        secondary: '#4635C7',
        hover: '#3929B0',
        focus: '#2E1A8A',
        gradient: 'linear-gradient(135deg, #4635C7, #2E1A8A)'
      },
      border: {
        primary: '#DFDBD2',
        interactive: '#6B6880',
        subtle: '#DFDBD2'
      },
      glow: {
        color: '#2E1A8A',
        intensity: '0'
      },
      neumorphic: {
        light: 'rgba(255, 255, 255, 0)',
        dark: 'rgba(11, 10, 20, 0.06)',
        ambient: 'rgba(46, 26, 138, 0.05)'
      }
    },
    dark: {
      background: {
        primary: '#060812',
        secondary: '#0B0F1D',
        tertiary: '#11172B',
        glass: 'rgba(6, 8, 18, 0.96)'
      },
      text: {
        primary: '#F6F6FF',    // 18.9:1 on #060812 ground
        secondary: '#CAD0EA',  // 12.6:1 on #060812 ground (passes 12:1 body floor)
        muted: '#CAD0EA',      // 12.6:1 quiet words
        placeholder: '#9AA6C4',// 8.2:1 glyphs/icons only
        contrast: '#04222a'
      },
      accent: {
        primary: '#47E9FF',    // 14.1:1 on #060812 ground
        secondary: '#6E5FF6',
        hover: '#70F0FF',
        focus: '#47E9FF',
        gradient: 'linear-gradient(135deg, #4D3CCE, #47E9FF)'
      },
      border: {
        primary: '#1F2740',
        interactive: '#4E5D7E',
        subtle: '#1F2740'
      },
      glow: {
        color: '#47E9FF',
        intensity: '0'
      },
      neumorphic: {
        light: 'rgba(31, 39, 64, 0)',
        dark: 'rgba(0, 0, 0, 0.4)',
        ambient: 'rgba(71, 233, 255, 0.08)'
      }
    },
    animations: {
      particles: 'none',
      transitions: 'crisp',
      glows: 'none',
      hover: 'subtle'
    }
  },

  'aurora-daybreak': {
    name: 'Aurora Daybreak',
    description: 'Clean and refreshing balanced theme',
    descriptor: 'Calm & optimistic',
    light: {
      background: {
        primary: 'hsl(210, 60%, 98%)',
        secondary: 'hsl(210, 40%, 95%)',
        tertiary: 'hsl(210, 30%, 92%)',
        glass: 'hsla(210, 60%, 98%, 0.75)'
      },
      text: {
        primary: 'hsl(220, 30%, 25%)',
        secondary: 'hsl(220, 25%, 45%)',
        muted: 'hsl(220, 20%, 65%)',
        placeholder: 'hsl(330, 70%, 78%)',
        contrast: 'hsl(220, 35%, 20%)'
      },
      accent: {
        primary: 'hsl(330, 85%, 65%)',
        secondary: 'hsl(260, 75%, 70%)',
        hover: 'hsl(330, 90%, 60%)',
        focus: 'hsl(330, 80%, 58%)',
        gradient: 'linear-gradient(135deg, hsl(330, 85%, 65%), hsl(260, 75%, 70%))'
      },
      border: {
        primary: 'hsl(210, 25%, 85%)',
        interactive: 'hsl(330, 70%, 65%)',
        subtle: 'hsl(210, 20%, 91%)'
      },
      glow: {
        color: 'hsl(330, 85%, 65%)',
        intensity: '0.2'
      },
      neumorphic: {
        light: 'hsla(210, 50%, 100%, 0.85)',
        dark: 'hsla(210, 35%, 83%, 0.3)',
        ambient: 'hsla(330, 85%, 65%, 0.08)'
      }
    },
    dark: {
      background: {
        primary: 'hsl(210, 30%, 12%)',
        secondary: 'hsl(210, 28%, 18%)',
        tertiary: 'hsl(210, 25%, 24%)',
        glass: 'hsla(210, 30%, 12%, 0.75)'
      },
      text: {
        primary: 'hsl(210, 50%, 92%)',
        secondary: 'hsl(210, 40%, 75%)',
        muted: 'hsl(210, 30%, 60%)',
        placeholder: 'hsl(330, 70%, 78%)',
        contrast: 'hsl(210, 60%, 97%)'
      },
      accent: {
        primary: 'hsl(330, 85%, 72%)',
        secondary: 'hsl(260, 75%, 78%)',
        hover: 'hsl(330, 90%, 75%)',
        focus: 'hsl(330, 80%, 68%)',
        gradient: 'linear-gradient(135deg, hsl(330, 85%, 72%), hsl(260, 75%, 78%))'
      },
      border: {
        primary: 'hsl(210, 20%, 30%)',
        interactive: 'hsl(330, 70%, 65%)',
        subtle: 'hsl(210, 22%, 20%)'
      },
      glow: {
        color: 'hsl(330, 85%, 72%)',
        intensity: '0.3'
      },
      neumorphic: {
        light: 'hsla(210, 25%, 25%, 0.25)',
        dark: 'hsla(210, 35%, 8%, 0.65)',
        ambient: 'hsla(330, 85%, 72%, 0.12)'
      }
    },
    animations: {
      particles: 'soft-motes',
      transitions: 'smooth-gentle',
      glows: 'diffused-pastel',
      hover: 'subtle-lift'
    }
  },

  'warm-embrace': {
    name: 'Warm Embrace',
    description: 'Cozy and inviting with amber tones',
    descriptor: 'Earthy & grounded',
    light: {
      background: {
        primary: 'hsl(35, 70%, 96%)',
        secondary: 'hsl(35, 50%, 92%)',
        tertiary: 'hsl(35, 40%, 88%)',
        glass: 'hsla(35, 70%, 96%, 0.8)'
      },
      text: {
        primary: 'hsl(30, 20%, 25%)',
        secondary: 'hsl(30, 18%, 40%)',
        muted: 'hsl(30, 15%, 55%)',
        placeholder: 'hsl(25, 60%, 70%)',
        contrast: 'hsl(30, 25%, 18%)'
      },
      accent: {
        primary: 'hsl(25, 75%, 55%)',
        secondary: 'hsl(45, 70%, 50%)',
        hover: 'hsl(25, 80%, 50%)',
        focus: 'hsl(25, 70%, 48%)',
        gradient: 'linear-gradient(135deg, hsl(25, 75%, 55%), hsl(45, 70%, 50%))'
      },
      border: {
        primary: 'hsl(30, 20%, 80%)',
        interactive: 'hsl(25, 60%, 55%)',
        subtle: 'hsl(30, 15%, 90%)'
      },
      glow: {
        color: 'hsl(25, 75%, 55%)',
        intensity: '0.2'
      },
      neumorphic: {
        light: 'hsla(35, 60%, 100%, 0.85)',
        dark: 'hsla(30, 25%, 78%, 0.3)',
        ambient: 'hsla(25, 75%, 55%, 0.1)'
      }
    },
    dark: {
      background: {
        primary: 'hsl(30, 20%, 12%)',
        secondary: 'hsl(30, 18%, 18%)',
        tertiary: 'hsl(30, 16%, 24%)',
        glass: 'hsla(30, 20%, 12%, 0.8)'
      },
      text: {
        primary: 'hsl(35, 50%, 92%)',
        secondary: 'hsl(35, 40%, 75%)',
        muted: 'hsl(35, 30%, 60%)',
        placeholder: 'hsl(25, 60%, 70%)',
        contrast: 'hsl(35, 60%, 96%)'
      },
      accent: {
        primary: 'hsl(25, 75%, 65%)',
        secondary: 'hsl(45, 70%, 60%)',
        hover: 'hsl(25, 80%, 68%)',
        focus: 'hsl(25, 70%, 60%)',
        gradient: 'linear-gradient(135deg, hsl(25, 75%, 65%), hsl(45, 70%, 60%))'
      },
      border: {
        primary: 'hsl(30, 15%, 30%)',
        interactive: 'hsl(25, 60%, 55%)',
        subtle: 'hsl(30, 17%, 22%)'
      },
      glow: {
        color: 'hsl(25, 75%, 65%)',
        intensity: '0.25'
      },
      neumorphic: {
        light: 'hsla(30, 18%, 26%, 0.25)',
        dark: 'hsla(30, 25%, 8%, 0.65)',
        ambient: 'hsla(25, 75%, 65%, 0.12)'
      }
    },
    animations: {
      particles: 'warm-sparks',
      transitions: 'tangible-smooth',
      glows: 'amber-diffused',
      hover: 'comfortable-rise'
    }
  },

  'retro-terminus': {
    name: 'Retro Terminus',
    description: 'Minimalist terminal aesthetic',
    descriptor: 'Precision retro',
    light: {
      background: {
        primary: 'hsl(0, 0%, 98%)',
        secondary: 'hsl(0, 0%, 95%)',
        tertiary: 'hsl(0, 0%, 92%)',
        glass: 'hsla(0, 0%, 98%, 0.85)'
      },
      text: {
        primary: 'hsl(0, 0%, 10%)',
        secondary: 'hsl(0, 0%, 30%)',
        muted: 'hsl(0, 0%, 50%)',
        placeholder: 'hsl(120, 80%, 35%)',
        contrast: 'hsl(0, 0%, 5%)'
      },
      accent: {
        primary: 'hsl(120, 85%, 27%)',
        secondary: 'hsl(120, 80%, 33%)',
        hover: 'hsl(120, 90%, 23%)',
        focus: 'hsl(120, 85%, 26%)',
        gradient: 'linear-gradient(135deg, hsl(120, 85%, 27%), hsl(120, 100%, 36%))'
      },
      border: {
        primary: 'hsl(0, 0%, 80%)',
        interactive: 'hsl(120, 85%, 35%)',
        subtle: 'hsl(0, 0%, 90%)'
      },
      glow: {
        color: 'hsl(120, 85%, 30%)',
        intensity: '0.1'
      },
      neumorphic: {
        light: 'hsla(0, 0%, 100%, 0.9)',
        dark: 'hsla(0, 0%, 82%, 0.35)',
        ambient: 'hsla(120, 85%, 30%, 0.05)'
      }
    },
    dark: {
      background: {
        primary: 'hsl(0, 0%, 5%)',
        secondary: 'hsl(0, 0%, 8%)',
        tertiary: 'hsl(0, 0%, 12%)',
        glass: 'hsla(0, 0%, 5%, 0.85)'
      },
      text: {
        primary: 'hsl(120, 80%, 70%)',
        secondary: 'hsl(120, 60%, 50%)',
        muted: 'hsl(120, 40%, 35%)',
        placeholder: 'hsl(120, 70%, 60%)',
        contrast: 'hsl(120, 90%, 85%)'
      },
      accent: {
        primary: 'hsl(120, 85%, 75%)',
        secondary: 'hsl(120, 80%, 65%)',
        hover: 'hsl(120, 90%, 78%)',
        focus: 'hsl(120, 85%, 70%)',
        gradient: 'linear-gradient(135deg, hsl(120, 85%, 75%), hsl(120, 100%, 85%))'
      },
      border: {
        primary: 'hsl(0, 0%, 20%)',
        interactive: 'hsl(120, 85%, 75%)',
        subtle: 'hsl(0, 0%, 15%)'
      },
      glow: {
        color: 'hsl(120, 85%, 75%)',
        intensity: '0.15'
      },
      neumorphic: {
        light: 'hsla(0, 0%, 15%, 0.3)',
        dark: 'hsla(0, 0%, 2%, 0.8)',
        ambient: 'hsla(120, 85%, 75%, 0.08)'
      }
    },
    animations: {
      particles: 'ascii-rain',
      transitions: 'instant-sharp',
      glows: 'terminal-scanline',
      hover: 'block-select'
    }
  }
};

/** Parse `#rgb`, `#rrggbb`, or `hsl(h, s%, l%)` / `hsla(...)` into `[r, g, b]` in `0..255`. */
export function parseCssColorToRgb(input: string): [number, number, number] {
  const s = input.trim();
  const hex6 = s.match(/^#([0-9a-f]{6})$/i);
  if (hex6) {
    const n = parseInt(hex6[1]!, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const hex3 = s.match(/^#([0-9a-f]{3})$/i);
  if (hex3) {
    const [r, g, b] = hex3[1]!.split('').map((ch) => parseInt(ch + ch, 16));
    return [r!, g!, b!];
  }
  const hsl = s.match(/^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/i);
  if (hsl) {
    const h = ((parseFloat(hsl[1]!) % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(100, parseFloat(hsl[2]!))) / 100;
    const l = Math.max(0, Math.min(100, parseFloat(hsl[3]!))) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * sat;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r1 = 0;
    let g1 = 0;
    let b1 = 0;
    if (h < 60) [r1, g1, b1] = [c, x, 0];
    else if (h < 120) [r1, g1, b1] = [x, c, 0];
    else if (h < 180) [r1, g1, b1] = [0, c, x];
    else if (h < 240) [r1, g1, b1] = [0, x, c];
    else if (h < 300) [r1, g1, b1] = [x, 0, c];
    else [r1, g1, b1] = [c, 0, x];
    return [(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255];
  }
  return [128, 128, 128];
}

/** WCAG 2.1 relative luminance for an sRGB triple in `0..255`. */
export function getRelativeLuminance([r, g, b]: [number, number, number]): number {
  const linearize = (channel: number) => {
    const u = channel / 255;
    return u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/** WCAG 2.1 contrast ratio between two `#hex` or `hsl(...)` colors. */
export function getWcagContrastRatio(foreground: string, background: string): number {
  const l1 = getRelativeLuminance(parseCssColorToRgb(foreground));
  const l2 = getRelativeLuminance(parseCssColorToRgb(background));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Pick whichever of `#04222a` or `#ffffff` yields higher WCAG contrast on `accentBg`. */
export function pickContrastInk(accentBg: string): '#04222a' | '#ffffff' {
  const darkInkContrast = getWcagContrastRatio('#04222a', accentBg);
  const lightInkContrast = getWcagContrastRatio('#ffffff', accentBg);
  return darkInkContrast >= lightInkContrast ? '#04222a' : '#ffffff';
}

/** Type guard that accepts only own keys of `themes` (rejects prototype keys like `'constructor'`). */
export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(themes, value);
}

// Helper function to apply theme to CSS variables
export function applyTheme(
  themeName: ThemeName,
  isDark?: boolean,
  options?: { persist?: boolean },
) {
  if (!isThemeName(themeName)) return;
  const theme = themes[themeName];
  const root = document.documentElement;

  // Determine if dark mode based on parameter or current HTML class
  const useDarkMode = isDark ?? root.classList.contains('dark');
  const colors = useDarkMode ? theme.dark : theme.light;
  const [gradStart, gradMid, gradEnd] = THEME_TEXT_GRADIENTS[themeName][useDarkMode ? 'dark' : 'light'];

  // Apply colors with neumorphic enhancements
  Object.entries(colors).forEach(([category, values]) => {
    Object.entries(values as Record<string, string>).forEach(([key, value]) => {
      root.style.setProperty(`--color-${category}-${key}`, value);
    });
  });

  // Keep brand-gradient and semantic bridge tokens in sync with contrast-safe theme stops
  root.style.setProperty('--accent-primary', colors.accent.primary);
  root.style.setProperty('--accent-secondary', colors.accent.secondary);
  root.style.setProperty('--accent-tertiary', gradEnd);
  root.style.setProperty('--color-accent-tertiary', gradEnd);
  root.style.setProperty('--brand-text-start', gradStart);
  root.style.setProperty('--brand-text-mid', gradMid);
  root.style.setProperty('--brand-text-end', gradEnd);

  // Keep glass surface & border mode-aware across every route and palette
  if (colors.background.glass) {
    root.style.setProperty('--glass-surface', colors.background.glass);
  }
  root.style.setProperty('--glass-border', colors.border.primary);
  root.style.setProperty('--color-background-card', colors.background.secondary);
  root.style.setProperty('--ao-edge', colors.border.interactive);
  root.style.setProperty('--ao-glyph', colors.text.placeholder ?? (useDarkMode ? '#9AA6C4' : '#585472'));
  root.style.setProperty('--ao-accent-ink', pickContrastInk(colors.accent.primary));
  root.style.setProperty('--ao-cta-bg', useDarkMode ? '#4D3CCE' : '#4635C7');
  root.style.setProperty('--ao-cta-bg-hover', useDarkMode ? '#3F2FB8' : '#3929B0');
  root.style.setProperty('--ao-cta-border', useDarkMode ? '#6E5FF6' : '#3929B0');
  root.style.setProperty('--ao-cta-ink', '#FFFFFF');
  root.style.setProperty(
    '--ao-cta-shadow',
    useDarkMode
      ? 'inset 0 1px 0 rgba(71, 233, 255, 0.42)'
      : '0 1px 2px rgba(11, 10, 20, 0.08)',
  );
  root.style.setProperty('--ao-good', useDarkMode ? '#4ADE9A' : '#005A52');
  root.style.setProperty('--ao-good-cell', useDarkMode ? '#14B8A6' : '#0F766E');
  root.style.setProperty('--ao-lead', useDarkMode ? '#F5B84A' : '#7C2D12');
  root.style.setProperty('--ao-amber-cell', useDarkMode ? '#F59E0B' : '#B45309');
  root.style.setProperty('--ao-bad', useDarkMode ? '#FB7185' : '#97191C');
  root.style.setProperty('--ao-chart-track', useDarkMode ? '#131A2E' : '#EDE9E0');
  root.style.setProperty('--ao-chart-self', useDarkMode ? '#38E8FF' : '#2E1A8A');
  root.style.setProperty('--ao-chart-self-border', useDarkMode ? '#A5F3FC' : '#1E1160');
  root.style.setProperty('--ao-chart-wrapped', useDarkMode ? '#34D399' : '#0B5E57');
  root.style.setProperty('--ao-chart-wrapped-border', useDarkMode ? '#A7F3D0' : '#064E3B');
  root.style.setProperty('--ao-chart-lead', useDarkMode ? '#FBBF24' : '#9A3412');
  root.style.setProperty('--ao-chart-lead-border', useDarkMode ? '#FDE68A' : '#7C2D12');
  root.style.setProperty('--ao-chart-peer', useDarkMode ? '#94A3B8' : '#475569');
  root.style.setProperty('--ao-chart-peer-border', useDarkMode ? '#CBD5E1' : '#334155');
  root.style.setProperty('--ao-chart-without-border', useDarkMode ? '#FB7185' : '#BE123C');

  if (themeName === 'twilight-neo') {
    root.style.setProperty('--color-text-link', useDarkMode ? '#47E9FF' : '#2E1A8A');
  } else {
    root.style.removeProperty('--color-text-link');
  }

  // Apply neumorphic-specific CSS variables
  if (colors.neumorphic) {
    root.style.setProperty('--neu-light', colors.neumorphic.light);
    root.style.setProperty('--neu-dark', colors.neumorphic.dark);
    root.style.setProperty('--neu-ambient', colors.neumorphic.ambient);

    // Calculate shadow colors based on theme
    root.style.setProperty('--neu-shadow-light', colors.neumorphic.light);
    root.style.setProperty('--neu-shadow-dark', colors.neumorphic.dark);
    root.style.setProperty('--neu-bg', colors.background.secondary);
  }

  // Apply animation properties
  root.style.setProperty('--animation-particles', theme.animations.particles);
  root.style.setProperty('--animation-transitions', theme.animations.transitions);
  root.style.setProperty('--animation-glows', theme.animations.glows);
  root.style.setProperty('--animation-hover', theme.animations.hover);

  // Focus ring box-shadow token for accessibility (matches globals.css box-shadow format)
  root.style.setProperty('--focus-ring', `0 0 0 3px ${colors.accent.primary}`);

  // Store theme preference unless explicitly skipped (e.g., mode-sync effect)
  if (options?.persist !== false) {
    try {
      localStorage.setItem('agentos-theme', themeName);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
  root.setAttribute('data-theme', themeName);
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('agentos-theme-change', { detail: { themeName, isDark: useDarkMode } }));
  }
}

export const THEME_VERSION = '2026-12-28-obsidian-paper';

// Get default theme. Always preserves an explicit valid user palette choice
// across token updates; defaults unset or unknown entries to `twilight-neo`.
export function getDefaultTheme(): ThemeName {
  if (typeof window !== 'undefined') {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('agentos-theme');
    } catch {
      return 'twilight-neo';
    }
    try {
      const ver = localStorage.getItem('agentos-theme-version');
      if (ver !== THEME_VERSION) {
        localStorage.setItem('agentos-theme-version', THEME_VERSION);
      }
    } catch {
      // Ignore quota/write errors so valid read preferences still apply
    }
    if (isThemeName(saved)) return saved;
  }
  return 'twilight-neo';
}