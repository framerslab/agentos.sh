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
  spriteKey: 'core' | 'inner' | 'outer' | 'accent' | 'cyanActive' | 'guardActive';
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

/** Active verified runtime pathway: Memory (6) -> Guardrails (5) -> GMI Core (1). */
const VERIFIED_PATH_SEGMENTS: ReadonlyArray<readonly [number, number]> = [
  [6, 5],
  [5, 1],
];

function drawHexagon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeStyle: string,
  fillStyle: string,
  lineWidth: number,
) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const angle = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawDirectedArrowhead(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stopOffset: number,
  size: number,
  fillStyle: string,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < stopOffset + size) return;
  const ux = dx / dist;
  const uy = dy / dist;
  const tipX = x2 - ux * stopOffset;
  const tipY = y2 - uy * stopOffset;
  const baseX = tipX - ux * size;
  const baseY = tipY - uy * size;
  const px = -uy * (size * 0.56);
  const py = ux * (size * 0.56);

  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(baseX + px, baseY + py);
  ctx.lineTo(baseX - px, baseY - py);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
}

/**
 * NeuralConstellation — Functional cognitive architecture graph showing
 * AgentOS's active `Memory -> Guardrails -> GMI Core` pre-commit verification path.
 *
 * Pre-bakes radial node-glow sprites once onto offscreen canvases and blits via `drawImage`.
 * Pauses offscreen (`IntersectionObserver`), in hidden tabs, and under `prefers-reduced-motion`.
 */
export const NeuralConstellation = memo(function NeuralConstellation({
  size = 440,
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
      cyanActive: isDark ? ([56, 235, 255] as const) : ([2, 132, 199] as const),
      guardActive: isDark ? ([251, 113, 133] as const) : ([225, 29, 72] as const),
      pulse: isDark ? ([233, 213, 255] as const) : ([139, 92, 246] as const),
      ringStroke: isDark ? 'rgba(167, 139, 250, 0.14)' : 'rgba(99, 102, 241, 0.16)',
      labelText: isDark ? 'rgba(241, 245, 249, 0.96)' : 'rgba(15, 23, 42, 0.92)',
      hexFill: isDark ? 'rgba(11, 15, 28, 0.88)' : 'rgba(255, 255, 255, 0.94)',
      verifiedStroke: isDark ? 'rgba(56, 235, 255, 0.92)' : 'rgba(2, 132, 199, 0.88)',
      verifiedGlow: isDark ? 'rgba(56, 235, 255, 0.28)' : 'rgba(2, 132, 199, 0.2)',
      edgeAlphaBase: isDark ? 0.16 : 0.18,
    }),
    [isDark],
  );

  const nodes = useMemo<NodeDef[]>(() => {
    const cx = size / 2;
    const cy = size / 2;
    const innerFrac = size < 340 ? 0.255 : 0.265;
    const outerFrac = size < 340 ? 0.41 : 0.42;
    const arr: NodeDef[] = [{ x: cx, y: cy, r: 12, ring: 0, spriteKey: 'core' }];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const meta = INNER_LABELS[i]!;
      const nodeIdx = i + 1;
      const spriteKey: NodeDef['spriteKey'] =
        nodeIdx === 6 ? 'cyanActive' : nodeIdx === 5 ? 'guardActive' : 'inner';
      arr.push({
        x: cx + Math.cos(a) * size * innerFrac,
        y: cy + Math.sin(a) * size * innerFrac,
        r: 7.8,
        ring: 1,
        spriteKey,
        label: meta.text,
        labelAlign: meta.align,
      });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      arr.push({
        x: cx + Math.cos(a) * size * outerFrac,
        y: cy + Math.sin(a) * size * outerFrac,
        r: 4.0,
        ring: 2,
        spriteKey: i % 3 === 0 ? 'accent' : 'outer',
      });
    }
    return arr;
  }, [size]);

  const conns = useMemo<Array<[number, number]>>(() => {
    const c: Array<[number, number]> = [];
    for (let i = 1; i <= 6; i++) c.push([0, i]);
    for (let i = 1; i <= 6; i++) c.push([i, i === 6 ? 1 : i + 1]);
    c.push([1, 3], [3, 5], [5, 1]);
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
        if (entry) isVisibleRef.current = entry.isIntersecting;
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
      cyanActive: makeSprite(palette.cyanActive, true),
      guardActive: makeSprite(palette.guardActive, true),
      pulse: makeSprite(palette.pulse, true),
    };

    const drawFrame = (t: number) => {
      const cx = size / 2;
      const cy = size / 2;
      const pxOff = pointerRef.current.x;
      const pyOff = pointerRef.current.y;

      ctx.clearRect(0, 0, size, size);

      // Concentric orbital guide rings
      ctx.save();
      ctx.strokeStyle = palette.ringStroke;
      ctx.lineWidth = 1;
      for (const frac of [0.1, 0.265, 0.35, 0.42]) {
        ctx.beginPath();
        ctx.arc(cx + pxOff * 0.2, cy + pyOff * 0.2, size * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      const posOf = (n: NodeDef) => {
        const depth = n.ring === 0 ? 0.35 : n.ring === 1 ? 0.7 : 1.0;
        const driftX = reducedMotion ? 0 : Math.sin(t * 0.0007 + n.x * 0.02) * (n.ring === 2 ? 2.0 : 0.9);
        const driftY = reducedMotion ? 0 : Math.cos(t * 0.0008 + n.y * 0.02) * (n.ring === 2 ? 2.0 : 0.9);
        return {
          x: n.x + pxOff * depth + driftX,
          y: n.y + pyOff * depth + driftY,
        };
      };

      const pts = nodes.map(posOf);

      // Background synaptic mesh edges
      for (let i = 0; i < conns.length; i++) {
        const [f, to] = conns[i]!;
        const p1 = pts[f]!;
        const p2 = pts[to]!;
        const wave = reducedMotion ? 0.45 : (Math.sin(t * 0.0022 + i * 0.55) + 1) / 2;
        const alpha = palette.edgeAlphaBase + wave * 0.18;
        const isPrimary = nodes[f]!.ring <= 1 && nodes[to]!.ring <= 1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = isPrimary
          ? `rgba(${palette.inner[0]},${palette.inner[1]},${palette.inner[2]},${alpha})`
          : `rgba(${palette.outer[0]},${palette.outer[1]},${palette.outer[2]},${alpha * 0.7})`;
        ctx.lineWidth = isPrimary ? 1.25 : 0.9;
        ctx.stroke();
      }

      // Highlighted active verified pathway: Memory (6) -> Guardrails (5) -> GMI Core (1)
      const hexR = size < 340 ? 11.5 : 13.5;
      for (let s = 0; s < VERIFIED_PATH_SEGMENTS.length; s++) {
        const [fromIdx, toIdx] = VERIFIED_PATH_SEGMENTS[s]!;
        const p1 = pts[fromIdx]!;
        const p2 = pts[toIdx]!;

        // Outer glow stroke
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = palette.verifiedGlow;
        ctx.lineWidth = 6.5;
        ctx.stroke();

        // Crisp core vector
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = palette.verifiedStroke;
        ctx.lineWidth = 2.15;
        ctx.stroke();

        // Directional arrowhead stopping cleanly outside destination hexagon
        drawDirectedArrowhead(ctx, p1.x, p1.y, p2.x, p2.y, hexR + 4, 7.5, palette.verifiedStroke);

        // Traveling signal packet along verified pathway
        const packetProg = reducedMotion
          ? 0.52
          : ((t * 0.00075 + s * 0.48) % 1);
        const px = p1.x + (p2.x - p1.x) * packetProg;
        const py = p1.y + (p2.y - p1.y) * packetProg;
        ctx.drawImage(sprites.cyanActive, px - 9, py - 9, 18, 18);
      }

      // Ambient synaptic pulses along secondary edges
      for (let i = 0; i < conns.length; i++) {
        const [f, to] = conns[i]!;
        const p1 = pts[f]!;
        const p2 = pts[to]!;
        const prog = reducedMotion
          ? staticPulseProgress(i)
          : ((t * 0.00042 + i * 0.19) % 1.55) / 1.55;
        if (prog !== null && prog < 1) {
          const x = p1.x + (p2.x - p1.x) * prog;
          const y = p1.y + (p2.y - p1.y) * prog;
          const alpha = Math.sin(prog * Math.PI) * (reducedMotion ? 0.55 : 0.78);
          ctx.globalAlpha = alpha;
          ctx.drawImage(sprites.pulse, x - 6, y - 6, 12, 12);
        }
      }
      ctx.globalAlpha = 1;

      // Central core halo rings
      const coreP = pts[0]!;
      const corePulse = reducedMotion ? 1 : 1 + Math.sin(t * 0.0025) * 0.06;
      ctx.beginPath();
      ctx.arc(coreP.x, coreP.y, 24 * corePulse, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${palette.outer[0]},${palette.outer[1]},${palette.outer[2]},0.42)`;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(coreP.x, coreP.y, 35 * (2 - corePulse), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${palette.accent[0]},${palette.accent[1]},${palette.accent[2]},0.26)`;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // Node glow sprites + hexagonal subsystem glyphs on the 6 inner cognitive nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]!;
        const p = pts[i]!;
        const breathe = reducedMotion ? 1 : 1 + Math.sin(t * 0.003 + i * 0.8) * 0.09;
        const glowDia = n.r * 5.8 * breathe;
        ctx.drawImage(sprites[n.spriteKey], p.x - glowDia / 2, p.y - glowDia / 2, glowDia, glowDia);

        if (n.ring === 1) {
          const hexStroke =
            i === 6
              ? palette.verifiedStroke
              : i === 5
                ? `rgba(${palette.guardActive[0]},${palette.guardActive[1]},${palette.guardActive[2]},0.95)`
                : i === 1
                  ? `rgba(${palette.core[0]},${palette.core[1]},${palette.core[2]},0.95)`
                  : `rgba(${palette.inner[0]},${palette.inner[1]},${palette.inner[2]},0.82)`;
          drawHexagon(ctx, p.x, p.y, hexR, hexStroke, palette.hexFill, i === 6 || i === 5 || i === 1 ? 2 : 1.5);
          // Crisp luminous center pip
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.1, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? '#ffffff' : hexStroke;
          ctx.fill();
        }
      }

      // Crisp capability labels on inner cognitive ring across both phone and desktop
      if (showLabels && size >= 270) {
        const compact = size < 350;
        ctx.font = compact
          ? '600 11.5px system-ui, -apple-system, sans-serif'
          : '600 12.5px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = palette.labelText;
        ctx.textBaseline = 'middle';
        for (let i = 1; i <= 6; i++) {
          const n = nodes[i]!;
          const p = pts[i]!;
          if (!n.label) continue;
          if (n.labelAlign === 'top') {
            ctx.textAlign = 'center';
            ctx.fillText(n.label, p.x, p.y - (hexR + 11));
          } else if (n.labelAlign === 'bottom') {
            ctx.textAlign = 'center';
            ctx.fillText(n.label, p.x, p.y + (hexR + 13));
          } else if (n.labelAlign === 'right') {
            ctx.textAlign = compact ? 'center' : 'left';
            ctx.fillText(n.label, compact ? Math.min(size - 28, p.x + 18) : p.x + hexR + 8, compact ? p.y - (hexR + 10) : p.y);
          } else {
            ctx.textAlign = compact ? 'center' : 'right';
            ctx.fillText(n.label, compact ? Math.max(36, p.x - 16) : p.x - (hexR + 8), compact ? p.y - (hexR + 10) : p.y);
          }
        }
      }
    };

    drawFrame(tRef.current);
    if (reducedMotion) return;

    let last = performance.now();
    const loop = (now: number) => {
      const elapsed = now - last;
      if (elapsed >= 32) {
        const dt = Math.min(48, elapsed);
        last = now;
        if (isVisibleRef.current && !document.hidden) {
          tRef.current += dt;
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
      pointerRef.current.tx = Math.max(-10, Math.min(10, nx * 18));
      pointerRef.current.ty = Math.max(-10, Math.min(10, ny * 18));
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
  }, [mounted, size, nodes, conns, palette, showLabels, effectiveReducedMotion, isDark]);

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
            ? 'radial-gradient(circle, rgba(139,92,246,0.26) 0%, rgba(56,224,245,0.14) 45%, transparent 72%)'
            : 'radial-gradient(circle, rgba(124,58,237,0.14) 0%, rgba(14,165,233,0.08) 45%, transparent 72%)',
        }}
      />

      {/* Top-right Verified GMI Core callout pill on desktop/tablet */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-2 right-2 z-20 hidden sm:inline-flex items-center gap-2 rounded-lg border border-cyan-600/35 dark:border-cyan-400/35 bg-white/[0.92] dark:bg-[#090E1B]/90 px-2.5 py-1 font-mono text-[12px] font-semibold text-cyan-900 dark:text-cyan-200 shadow-sm backdrop-blur-md"
      >
        <span className="inline-block h-3 w-[2.5px] rounded-full bg-cyan-600 dark:bg-[#38ebff]" />
        <span>Verified · 120 req/min</span>
      </div>

      <canvas
        ref={canvasRef}
        className="relative z-10 h-full w-full"
        role="img"
        aria-label="AgentOS cognitive architecture constellation showing active verification flow from Memory through Guardrails to GMI Core alongside Forge, Voice, and Specialists"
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
          className="absolute top-2 left-2 z-20 inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-primary)] bg-[var(--color-background-card)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] shadow-sm backdrop-blur-md transition-colors hover:border-[var(--color-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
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
 * Responsive wrapper pairing the live hexagonal cognitive constellation with
 * the verified runtime trace HUD on desktop and compact inline trace on phone.
 */
export function ResponsiveNeuralConstellation({ className = '' }: { className?: string }) {
  const [size, setSize] = useState<number>(420);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const update = () => {
      const w = window.innerWidth;
      setSize(w >= 1280 ? 430 : w >= 1024 ? 390 : w >= 640 ? 350 : 296);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {!mounted ? (
        <div
          aria-hidden="true"
          className="h-[296px] w-[296px] max-w-full rounded-full sm:h-[350px] sm:w-[350px] lg:h-[390px] lg:w-[390px] xl:h-[430px] xl:w-[430px]"
          style={{
            background:
              'radial-gradient(circle, rgba(139,92,246,0.22) 0%, rgba(56,224,245,0.08) 50%, transparent 72%)',
          }}
        />
      ) : (
        <NeuralConstellation size={size} showLabels />
      )}

      {/* Desktop / Tablet Translucent Runtime Verification Trace HUD */}
      <div
        role="group"
        aria-label="Example verification trace"
        className="mt-1 hidden sm:block w-full max-w-[390px] rounded-xl border border-cyan-600/25 dark:border-cyan-400/25 bg-white/[0.92] dark:bg-[#0A0F1D]/90 px-4 py-3 text-[13px] leading-relaxed text-[var(--color-text-secondary)] shadow-sm backdrop-blur-md"
      >
        <ul className="m-0 list-none space-y-1.5 p-0">
          <li className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-600 dark:bg-[#38ebff]"
            />
            <span>
              <strong className="font-semibold text-[var(--color-text-primary)]">Memory recall:</strong>{' '}
              120 req/min
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-600 dark:bg-[#fb7185]"
            />
            <span>
              <strong className="font-semibold text-[var(--color-text-primary)]">PremiseGuard:</strong>{' '}
              1,000 req/min claim disputed, write blocked
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-600 dark:bg-[#38ebff]"
            />
            <span>
              <strong className="font-semibold text-[var(--color-text-primary)]">Forge:</strong>{' '}
              <code className="font-mono text-[12px] text-[var(--color-text-primary)]">rateLimiterCheck()</code>{' '}
              sandboxed
            </span>
          </li>
        </ul>
      </div>

      {/* Mobile Single-Block Runtime Trace + Ledger */}
      <div className="mt-2 w-full text-left sm:hidden">
        <p className="m-0 text-[14px] font-medium leading-relaxed text-[var(--color-text-primary)]">
          <span className="font-bold text-cyan-900 dark:text-[#38ebff]">Memory</span> 120 req/min{' '}
          <span className="text-cyan-700 dark:text-[#38ebff]" aria-hidden="true">→</span>{' '}
          <span className="font-semibold">Guardrails</span>{' '}
          <strong className="font-bold text-[#991B1B] dark:text-[#FCA5A5]">BLOCKED</strong> 1,000 claim{' '}
          <span className="text-cyan-700 dark:text-[#38ebff]" aria-hidden="true">→</span>{' '}
          <span className="font-semibold">GMI Core</span>{' '}
          <span className="font-bold text-cyan-900 dark:text-[#38ebff]">verified</span>
        </p>
        <p className="mt-2 m-0 font-mono text-[13px] text-[var(--color-text-secondary)] tabular-nums">
          87.8% LongMemEval-S · Apache 2.0
        </p>
      </div>
    </div>
  );
}

export default NeuralConstellation;
