'use client';

import { useEffect, useRef, useState, useMemo, memo } from 'react';
import { Pause, Play } from 'lucide-react';
import { useTheme } from 'next-themes';
import { clampDpr } from '@/lib/hero/dpr';
import {
  resolveEffectiveReducedMotion,
  shouldShowMotionToggle,
  staticPulseProgress,
} from '@/lib/hero/motion-policy';

interface NeuralConstellationProps {
  size?: number;
  className?: string;
  showLabels?: boolean;
}

interface NodeDef {
  x: number;
  y: number;
  r: number;
  ring: 0 | 1 | 2;
  spriteKey: 'core' | 'inner' | 'outer' | 'accent';
  label?: string;
  labelAlign?: 'top' | 'bottom' | 'left' | 'right';
}

const INNER_LABELS: Array<{ text: string; align: 'top' | 'bottom' | 'left' | 'right' }> = [
  { text: 'GMI Core', align: 'top' },
  { text: 'Forge', align: 'right' },
  { text: 'Voice', align: 'right' },
  { text: 'Specialists', align: 'bottom' },
  { text: 'Guardrails', align: 'left' },
  { text: 'Memory', align: 'left' },
];

/**
 * NeuralConstellation — High-performance luminous cognitive architecture graph.
 *
 * Pre-bakes all radial node-glow sprites ONCE onto tiny offscreen canvases and
 * blits them via `drawImage`, eliminating ~38 per-frame `createRadialGradient`
 * allocations while looking markedly crisper and richer than before.
 *
 * Features:
 * - Concentric cognitive rings + hex-lattice synaptic pathways
 * - Smooth traveling signal pulses with luminous cores
 * - Subtle pointer-tracking parallax on desktop
 * - Pauses automatically offscreen (`IntersectionObserver`) and in hidden tabs
 * - Honors `prefers-reduced-motion` (paints a single crisp static frame)
 */
export const NeuralConstellation = memo(function NeuralConstellation({
  size = 460,
  className = '',
  showLabels = true,
}: NeuralConstellationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const tRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const isVisibleRef = useRef(true);
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [userMotionOverride, setUserMotionOverride] = useState<boolean | null>(null);
  const isDark = mounted ? resolvedTheme !== 'light' : true;
  const effectiveReducedMotion = resolveEffectiveReducedMotion(systemReducedMotion, userMotionOverride);
  const showMotionToggle = shouldShowMotionToggle(systemReducedMotion, userMotionOverride);

  const palette = useMemo(
    () => ({
      core: isDark ? ([196, 181, 253] as const) : ([124, 58, 237] as const),
      inner: isDark ? ([147, 130, 255] as const) : ([99, 102, 241] as const),
      outer: isDark ? ([56, 224, 245] as const) : ([14, 165, 233] as const),
      accent: isDark ? ([244, 114, 182] as const) : ([219, 39, 119] as const),
      pulse: isDark ? ([233, 213, 255] as const) : ([139, 92, 246] as const),
      ringStroke: isDark ? 'rgba(167, 139, 250, 0.14)' : 'rgba(99, 102, 241, 0.16)',
      labelText: isDark ? 'rgba(226, 232, 240, 0.88)' : 'rgba(30, 41, 59, 0.85)',
      edgeAlphaBase: isDark ? 0.16 : 0.18,
    }),
    [isDark],
  );

  const nodes = useMemo<NodeDef[]>(() => {
    const cx = size / 2;
    const cy = size / 2;
    const arr: NodeDef[] = [
      { x: cx, y: cy, r: 12, ring: 0, spriteKey: 'core' },
    ];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const meta = INNER_LABELS[i];
      arr.push({
        x: cx + Math.cos(a) * size * 0.24,
        y: cy + Math.sin(a) * size * 0.24,
        r: 7.5,
        ring: 1,
        spriteKey: 'inner',
        label: meta.text,
        labelAlign: meta.align,
      });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      arr.push({
        x: cx + Math.cos(a) * size * 0.42,
        y: cy + Math.sin(a) * size * 0.42,
        r: 4.2,
        ring: 2,
        spriteKey: i % 3 === 0 ? 'accent' : 'outer',
      });
    }
    return arr;
  }, [size]);

  const conns = useMemo<Array<[number, number]>>(() => {
    const c: Array<[number, number]> = [];
    // Core to inner hex
    for (let i = 1; i <= 6; i++) c.push([0, i]);
    // Inner hex perimeter
    for (let i = 1; i <= 6; i++) c.push([i, i === 6 ? 1 : i + 1]);
    // Inner cross-chords (subtle cognitive mesh)
    c.push([1, 3], [3, 5], [5, 1]);
    // Inner to outer specialist satellites
    for (let i = 1; i <= 6; i++) {
      c.push([i, 7 + (i - 1) * 2]);
      c.push([i, 7 + ((i - 1) * 2 + 1) % 12]);
    }
    return c;
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setSystemReducedMotion(mq.matches);
      setMounted(true);
      const onChange = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !containerRef.current) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0, rootMargin: '60px' },
    );
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reducedMotion = effectiveReducedMotion;
    const dpr = clampDpr(window.devicePixelRatio || 1, window.innerWidth);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pre-bake 5 node glow sprites ONCE (0 createRadialGradient calls in animation loop)
    const makeSprite = (rgb: readonly [number, number, number], coreWhite: boolean) => {
      const s = document.createElement('canvas');
      s.width = 64;
      s.height = 64;
      const sc = s.getContext('2d');
      if (!sc) return s;
      const g = sc.createRadialGradient(32, 32, 1, 32, 32, 32);
      g.addColorStop(0, coreWhite ? 'rgba(255,255,255,0.95)' : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.95)`);
      g.addColorStop(0.22, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.85)`);
      g.addColorStop(0.5, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.22)`);
      g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      sc.fillStyle = g;
      sc.fillRect(0, 0, 64, 64);
      return s;
    };

    const sprites = {
      core: makeSprite(palette.core, true),
      inner: makeSprite(palette.inner, true),
      outer: makeSprite(palette.outer, false),
      accent: makeSprite(palette.accent, false),
      pulse: makeSprite(palette.pulse, true),
    };

    const drawFrame = (t: number) => {
      const cx = size / 2;
      const cy = size / 2;
      const pxOff = pointerRef.current.x;
      const pyOff = pointerRef.current.y;

      ctx.clearRect(0, 0, size, size);

      // Subtle concentric orbital guide rings
      ctx.save();
      ctx.strokeStyle = palette.ringStroke;
      ctx.lineWidth = 1;
      for (const frac of [0.1, 0.24, 0.34, 0.42]) {
        ctx.beginPath();
        ctx.arc(cx + pxOff * 0.2, cy + pyOff * 0.2, size * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      const posOf = (n: NodeDef) => {
        const depth = n.ring === 0 ? 0.35 : n.ring === 1 ? 0.7 : 1.0;
        const driftX = reducedMotion ? 0 : Math.sin(t * 0.0007 + n.x * 0.02) * (n.ring === 2 ? 2.2 : 1.1);
        const driftY = reducedMotion ? 0 : Math.cos(t * 0.0008 + n.y * 0.02) * (n.ring === 2 ? 2.2 : 1.1);
        return {
          x: n.x + pxOff * depth + driftX,
          y: n.y + pyOff * depth + driftY,
        };
      };

      const pts = nodes.map(posOf);

      // Edges
      for (let i = 0; i < conns.length; i++) {
        const [f, to] = conns[i];
        const p1 = pts[f];
        const p2 = pts[to];
        const wave = reducedMotion ? 0.45 : (Math.sin(t * 0.0022 + i * 0.55) + 1) / 2;
        const alpha = palette.edgeAlphaBase + wave * 0.22;
        const isPrimary = nodes[f].ring <= 1 && nodes[to].ring <= 1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = isPrimary
          ? `rgba(${palette.inner[0]},${palette.inner[1]},${palette.inner[2]},${alpha})`
          : `rgba(${palette.outer[0]},${palette.outer[1]},${palette.outer[2]},${alpha * 0.75})`;
        ctx.lineWidth = isPrimary ? 1.35 : 0.95;
        ctx.stroke();
      }

      // Synaptic pulses traveling along edges (deterministic static accents when reduced motion is active)
      for (let i = 0; i < conns.length; i++) {
        const [f, to] = conns[i];
        const p1 = pts[f];
        const p2 = pts[to];
        const prog = reducedMotion
          ? staticPulseProgress(i)
          : ((t * 0.00045 + i * 0.19) % 1.45) / 1.45;
        if (prog !== null && prog < 1) {
          const x = p1.x + (p2.x - p1.x) * prog;
          const y = p1.y + (p2.y - p1.y) * prog;
          const alpha = Math.sin(prog * Math.PI) * (reducedMotion ? 0.65 : 0.9);
          ctx.globalAlpha = alpha;
          ctx.drawImage(sprites.pulse, x - 7, y - 7, 14, 14);
        }
      }
      ctx.globalAlpha = 1;

      // Central core halo rings
      const coreP = pts[0];
      const corePulse = reducedMotion ? 1 : 1 + Math.sin(t * 0.0025) * 0.06;
      ctx.beginPath();
      ctx.arc(coreP.x, coreP.y, 26 * corePulse, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${palette.outer[0]},${palette.outer[1]},${palette.outer[2]},0.45)`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(coreP.x, coreP.y, 38 * (2 - corePulse), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${palette.accent[0]},${palette.accent[1]},${palette.accent[2]},0.28)`;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Nodes via fast pre-baked sprite blits
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const p = pts[i];
        const breathe = reducedMotion ? 1 : 1 + Math.sin(t * 0.003 + i * 0.8) * 0.1;
        const glowDia = n.r * 6.4 * breathe;
        ctx.drawImage(sprites[n.spriteKey], p.x - glowDia / 2, p.y - glowDia / 2, glowDia, glowDia);
      }

      // Crisp capability labels on inner cognitive ring (desktop/tablet)
      if (showLabels && size >= 340) {
        ctx.font = '600 12px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = palette.labelText;
        ctx.textBaseline = 'middle';
        for (let i = 1; i <= 6; i++) {
          const n = nodes[i];
          const p = pts[i];
          if (!n.label) continue;
          if (n.labelAlign === 'top') {
            ctx.textAlign = 'center';
            ctx.fillText(n.label, p.x, p.y - 20);
          } else if (n.labelAlign === 'bottom') {
            ctx.textAlign = 'center';
            ctx.fillText(n.label, p.x, p.y + 22);
          } else if (n.labelAlign === 'right') {
            ctx.textAlign = 'left';
            ctx.fillText(n.label, p.x + 15, p.y);
          } else {
            ctx.textAlign = 'right';
            ctx.fillText(n.label, p.x - 15, p.y);
          }
        }
      }
    };

    // Draw one immediate crisp frame
    drawFrame(tRef.current);
    if (reducedMotion) return;

    let last = performance.now();
    const loop = (now: number) => {
      // Cap canvas repaints near ~30fps (32ms) to cut mobile main-thread/GPU work.
      // `last` intentionally advances only on painted frames so `dt` accumulates across skipped frames.
      const elapsed = now - last;
      if (elapsed >= 32) {
        const dt = Math.min(48, elapsed);
        last = now;
        if (isVisibleRef.current && !document.hidden) {
          tRef.current += dt;
          // Frame-rate-independent smoothing equivalent to 0.06 per 60Hz tick
          const alpha = 1 - Math.pow(0.94, dt / 16.67);
          pointerRef.current.x += (pointerRef.current.tx - pointerRef.current.x) * alpha;
          pointerRef.current.y += (pointerRef.current.ty - pointerRef.current.y) * alpha;
          drawFrame(tRef.current);
        }
      }
      animRef.current = requestAnimationFrame(loop);
    };

    let idleId = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const startLoop = () => {
      last = performance.now();
      animRef.current = requestAnimationFrame(loop);
    };
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(startLoop, { timeout: 1200 });
    } else {
      timer = setTimeout(startLoop, 250);
    }

    const host = containerRef.current;
    const onPointerMove = (e: PointerEvent) => {
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerRef.current.tx = Math.max(-12, Math.min(12, nx * 20));
      pointerRef.current.ty = Math.max(-12, Math.min(12, ny * 20));
    };
    const onPointerLeave = () => {
      pointerRef.current.tx = 0;
      pointerRef.current.ty = 0;
    };

    host?.addEventListener('pointermove', onPointerMove, { passive: true });
    host?.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      cancelAnimationFrame(animRef.current);
      if (timer) clearTimeout(timer);
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      host?.removeEventListener('pointermove', onPointerMove);
      host?.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [mounted, size, nodes, conns, palette, showLabels, effectiveReducedMotion]);

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center justify-center ${className}`}
      style={{ width: size, height: size, maxWidth: '100%', aspectRatio: '1 / 1' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[10%] rounded-full blur-3xl"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(139,92,246,0.28) 0%, rgba(56,224,245,0.14) 45%, transparent 72%)'
            : 'radial-gradient(circle, rgba(124,58,237,0.16) 0%, rgba(14,165,233,0.08) 45%, transparent 72%)',
        }}
      />
      <canvas
        ref={canvasRef}
        className="relative z-10 h-full w-full"
        role="img"
        aria-label="AgentOS cognitive architecture constellation: GMI Core, Memory, Forge, Guardrails, Voice, and Specialists"
      />
      {mounted && showMotionToggle && (
        <button
          type="button"
          onClick={() => setUserMotionOverride(effectiveReducedMotion)}
          aria-label={
            effectiveReducedMotion
              ? 'Animate cognitive architecture constellation'
              : 'Pause cognitive architecture constellation animation'
          }
          title={
            effectiveReducedMotion
              ? systemReducedMotion
                ? 'Reduced motion is enabled on your system — click to animate'
                : 'Animation is paused — click to animate'
              : 'Pause constellation animation'
          }
          className="absolute bottom-2 right-2 z-20 inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] shadow-sm backdrop-blur-md transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
        >
          {effectiveReducedMotion ? (
            <Play className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Pause className="h-3 w-3" aria-hidden="true" />
          )}
          <span>{effectiveReducedMotion ? 'Animate' : 'Pause'}</span>
        </button>
      )}
    </div>
  );
});

/**
 * Responsive wrapper that renders a crisp SVG fallback on initial SSR and
 * sizes cleanly across phones, tablets, and wide desktops with zero overflow.
 */
export function ResponsiveNeuralConstellation({ className = '' }: { className?: string }) {
  const [size, setSize] = useState<number>(440);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const update = () => {
      const w = window.innerWidth;
      setSize(w >= 1280 ? 480 : w >= 1024 ? 420 : w >= 640 ? 360 : 280);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  if (!mounted) {
    return (
      <div className={`flex items-center justify-center ${className}`} aria-hidden="true">
        <div
          className="h-[280px] w-[280px] max-w-full rounded-full sm:h-[360px] sm:w-[360px] lg:h-[420px] lg:w-[420px] xl:h-[480px] xl:w-[480px]"
          style={{
            background:
              'radial-gradient(circle, rgba(139,92,246,0.22) 0%, rgba(56,224,245,0.08) 50%, transparent 72%)',
          }}
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <NeuralConstellation size={size} showLabels={size >= 360} />
    </div>
  );
}

export default NeuralConstellation;
