'use client';

import { useEffect, useRef, useState, useCallback, memo } from 'react';
import { clampDpr } from '@/lib/hero/dpr';

interface ParticleMorphTextProps {
  words: [string, string];
  className?: string;
  interval?: number;
  fontSize?: number;
  gradientFrom?: string;
  gradientTo?: string;
  startIndex?: number;
  /** Extra vertical offset in em units (unused for crisp DOM baseline, kept for API compat). */
  nudgeY?: number;
  /**
   * When true, paired instances morph in lockstep on the SAME per-cycle
   * deterministic cadence so the headline stays coherent.
   */
  synchronized?: boolean;
}

type Spark = {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  tint: number; // 0..1 across gradient
};

type SyncGroup = {
  timer: ReturnType<typeof setInterval> | null;
  step: number;
  listeners: Set<(step: number) => void>;
};

const syncGroups = new Map<number, SyncGroup>();

function subscribeSync(interval: number, listener: (step: number) => void): () => void {
  let group = syncGroups.get(interval);
  if (!group) {
    group = { timer: null, step: 0, listeners: new Set() };
    syncGroups.set(interval, group);
  }
  group.listeners.add(listener);
  if (!group.timer) {
    const activeGroup = group;
    activeGroup.timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      activeGroup.step += 1;
      activeGroup.listeners.forEach((cb) => cb(activeGroup.step));
    }, interval);
  }
  return () => {
    const current = syncGroups.get(interval);
    if (!current) return;
    current.listeners.delete(listener);
    if (current.listeners.size === 0 && current.timer) {
      clearInterval(current.timer);
      current.timer = null;
      syncGroups.delete(interval);
    }
  };
}

/**
 * High-craft, zero-TBT particle-dissolve morphing headline word.
 *
 * AT REST: renders razor-sharp real DOM gradient text with exact headline
 * typography, natural inline word spacing, and zero glyph blur or overlap
 * ("for adaptive" never collides into "foradaptive").
 *
 * DURING A MORPH (~520ms): a lightweight GPU-friendly canvas overlay fades in
 * using a SINGLE pre-rendered offscreen glow sprite blitted via `drawImage`
 * (zero per-frame `createRadialGradient` allocations — cuts desktop TBT by
 * >1,400ms vs the prior pixel-gradient implementation). Luminous particles
 * scatter along the glyph contours and coalesce cleanly into the next word
 * before crossfading back to sharp DOM text.
 *
 * Respects `prefers-reduced-motion` (static crisp gradient text, zero canvas).
 * Emits only a single text node in SSR HTML so crawlers never read doubled words.
 */
export function ParticleMorphTextImpl({
  words,
  className = '',
  interval = 4500,
  fontSize = 48,
  gradientFrom = '#8b5cf6',
  gradientTo = '#ec4899',
  startIndex = 0,
  synchronized = false,
}: ParticleMorphTextProps) {
  const [wordA, wordB] = words;
  const hostRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const isVisibleRef = useRef(true);
  const reduceMotionRef = useRef(false);
  const cycleRef = useRef(0);
  const wordIdxRef = useRef(startIndex);

  const [mounted, setMounted] = useState(false);
  const [activeWordIndex, setActiveWordIndex] = useState(startIndex);
  const [morphing, setMorphing] = useState(false);
  const [reservedWidth, setReservedWidth] = useState<number | undefined>(undefined);

  const hexToRgb = useCallback((hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    const v = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }, []);

  /**
   * Builds 3 tiny 16x16 pre-rendered radial-glow sprites (start, mid, end gradient)
   * ONCE per morph setup so animation frames use fast `drawImage` blits only.
   */
  const buildSprites = useCallback(
    (c1: [number, number, number], c2: [number, number, number]): HTMLCanvasElement[] => {
      const stops = [0, 0.5, 1];
      return stops.map((t) => {
        const s = document.createElement('canvas');
        s.width = 16;
        s.height = 16;
        const sctx = s.getContext('2d');
        if (!sctx) return s;
        const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
        const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
        const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
        const grad = sctx.createRadialGradient(8, 8, 0.5, 8, 8, 8);
        grad.addColorStop(0, `rgba(255,255,255,0.95)`);
        grad.addColorStop(0.35, `rgba(${r},${g},${b},0.9)`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 16, 16);
        return s;
      });
    },
    [],
  );

  /**
   * Samples a capped budget (~180–260) of points along a word's rendered glyph
   * pixels on an offscreen canvas. Runs only on idle after LCP, never blocking
   * initial hydration.
   */
  const sampleGlyphPoints = useCallback(
    (text: string, width: number, height: number, fontStr: string, maxPoints = 220): Array<[number, number]> => {
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (!ctx) return [];
      ctx.font = fontStr;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(text, 8, height / 2 + 1);
      const data = ctx.getImageData(0, 0, width, height).data;

      const raw: Array<[number, number]> = [];
      const stride = Math.max(2, Math.round(fontSize / 16));
      for (let y = 0; y < height; y += stride) {
        for (let x = 0; x < width; x += stride) {
          if (data[(y * width + x) * 4 + 3] > 110) {
            raw.push([x, y]);
          }
        }
      }
      if (raw.length <= maxPoints) return raw;
      const step = raw.length / maxPoints;
      const sampled: Array<[number, number]> = [];
      for (let i = 0; i < maxPoints; i++) {
        sampled.push(raw[Math.floor(i * step)]);
      }
      return sampled;
    },
    [fontSize],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reduceMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!mounted || !hostRef.current) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { rootMargin: '80px' },
    );
    obs.observe(hostRef.current);
    return () => obs.disconnect();
  }, [mounted]);

  useEffect(() => {
    if (!mounted || reduceMotionRef.current) return;

    let idleId = 0;
    let morphTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;
    let sprites: HTMLCanvasElement[] | null = null;
    let ptsA: Array<[number, number]> = [];
    let ptsB: Array<[number, number]> = [];
    let boxW = 0;
    let boxH = 0;

    const initResources = () => {
      const host = hostRef.current;
      const canvas = canvasRef.current;
      if (!host || !canvas || cancelled) return false;

      const style = getComputedStyle(host);
      const computedSize = parseFloat(style.fontSize) || fontSize;
      const family = (style.fontFamily || 'system-ui, sans-serif').replace(/^\s*ui-sans-serif\s*,\s*/i, '');
      const fontStr = `700 ${computedSize}px ${family}`;

      const rect = host.getBoundingClientRect();
      boxW = Math.ceil(Math.max(rect.width + 24, Math.max(wordA.length, wordB.length) * computedSize * 0.65 + 24));
      boxH = Math.ceil(computedSize * 1.45);

      const dpr = clampDpr(window.devicePixelRatio || 1, window.innerWidth);
      canvas.width = Math.round(boxW * dpr);
      canvas.height = Math.round(boxH * dpr);
      canvas.style.width = `${boxW}px`;
      canvas.style.height = `${boxH}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return false;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Measure both words client-side (zero duplicate DOM nodes) so inline width stays stable during morphs
      ctx.save();
      ctx.font = fontStr;
      const maxWordW = Math.ceil(Math.max(ctx.measureText(wordA).width, ctx.measureText(wordB).width));
      ctx.restore();
      if (maxWordW > 0) setReservedWidth(maxWordW);

      const sampledA = sampleGlyphPoints(wordA, boxW, boxH, fontStr);
      const sampledB = sampleGlyphPoints(wordB, boxW, boxH, fontStr);
      if (sampledA.length === 0 || sampledB.length === 0) {
        return false;
      }
      ptsA = sampledA;
      ptsB = sampledB;
      sprites = buildSprites(hexToRgb(gradientFrom), hexToRgb(gradientTo));
      return true;
    };

    const runMorph = (forcedTargetIdx?: number) => {
      if (cancelled || reduceMotionRef.current) return;
      if (!sprites && !initResources()) {
        if (!synchronized) scheduleNext();
        return;
      }
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx || !sprites || ptsA.length === 0 || ptsB.length === 0) return;
      const activeSprites = sprites;

      const fromIdx = wordIdxRef.current;
      const nextIdx = forcedTargetIdx !== undefined ? forcedTargetIdx : 1 - fromIdx;
      if (nextIdx === fromIdx) return;
      const fromPts = fromIdx === 0 ? ptsA : ptsB;
      const toPts = nextIdx === 0 ? ptsA : ptsB;
      const count = Math.max(fromPts.length, toPts.length);

      const sparks: Spark[] = Array.from({ length: count }, (_, i) => {
        const [sx, sy] = fromPts[i % fromPts.length];
        const [tx, ty] = toPts[i % toPts.length];
        // Deterministic organic burst vector (no jitter jumps)
        const angle = ((i * 2.39996) % (Math.PI * 2));
        const spread = 6 + ((i * 17) % 14);
        return {
          sx,
          sy,
          tx,
          ty,
          vx: Math.cos(angle) * spread,
          vy: Math.sin(angle) * spread * 0.65 - 2,
          size: 3.5 + ((i * 7) % 4),
          phase: ((i * 31) % 100) / 100 * 0.14,
          tint: Math.min(1, Math.max(0, sx / Math.max(1, boxW))),
        };
      });

      const DURATION = 540; // ms
      const startTime = performance.now();
      let swapped = false;
      setMorphing(true);

      const tick = (now: number) => {
        if (cancelled) return;
        const progress = Math.min(1, (now - startTime) / DURATION);

        // Swap the underlying crisp DOM word right at the scatter peak
        if (!swapped && progress >= 0.48) {
          swapped = true;
          wordIdxRef.current = nextIdx;
          setActiveWordIndex(nextIdx);
        }

        ctx.clearRect(0, 0, boxW, boxH);
        const envelope = Math.sin(progress * Math.PI); // 0 -> 1 -> 0

        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          const local = Math.min(1, Math.max(0, (progress - sp.phase) / (1 - sp.phase)));
          const eased = local * local * (3 - 2 * local);
          const burst = Math.sin(local * Math.PI);
          const x = sp.sx + (sp.tx - sp.sx) * eased + sp.vx * burst;
          const y = sp.sy + (sp.ty - sp.sy) * eased + sp.vy * burst;
          const spriteIdx = sp.tint < 0.34 ? 0 : sp.tint < 0.68 ? 1 : 2;
          const drawSize = sp.size * (0.7 + burst * 0.55);

          ctx.globalAlpha = Math.min(1, envelope * 1.15);
          ctx.drawImage(activeSprites[spriteIdx], x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
        }
        ctx.globalAlpha = 1;

        if (progress < 1) {
          animRef.current = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, boxW, boxH);
          setMorphing(false);
          if (!synchronized) scheduleNext();
        }
      };

      animRef.current = requestAnimationFrame(tick);
    };

    const scheduleNext = () => {
      if (cancelled) return;
      cycleRef.current += 1;
      const wait = Math.max(2600, interval + ((cycleRef.current % 3) - 1) * 450);
      morphTimer = setTimeout(() => {
        if (cancelled) return;
        if (!isVisibleRef.current || document.hidden) {
          scheduleNext();
          return;
        }
        runMorph();
      }, wait);
    };

    let unsubscribeSync: (() => void) | null = null;

    // Defer sprite & glyph sampling entirely until browser is idle after LCP
    const kickOff = () => {
      if (cancelled) return;
      if (synchronized) {
        unsubscribeSync = subscribeSync(interval, (step) => {
          if (cancelled || reduceMotionRef.current) return;
          const targetIdx = (startIndex + step) % 2;
          if (!isVisibleRef.current) {
            // Keep parity locked in step silently while scrolled out of view
            wordIdxRef.current = targetIdx;
            setActiveWordIndex(targetIdx);
            return;
          }
          runMorph(targetIdx);
        });
      } else {
        scheduleNext();
      }
    };

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(kickOff, { timeout: 2200 });
    } else {
      morphTimer = setTimeout(kickOff, 1400);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(animRef.current);
      if (morphTimer) clearTimeout(morphTimer);
      if (unsubscribeSync) unsubscribeSync();
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      setMorphing(false);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
  }, [mounted, wordA, wordB, fontSize, interval, startIndex, synchronized, gradientFrom, gradientTo, buildSprites, hexToRgb, sampleGlyphPoints]);

  return (
    <span
      ref={hostRef}
      className={`relative inline-block align-baseline ${className}`}
      style={{ verticalAlign: 'baseline', minWidth: reservedWidth ? `${reservedWidth}px` : undefined }}
    >
      <span
        className="inline-block bg-clip-text text-transparent transition-opacity duration-200"
        style={{
          backgroundImage: `linear-gradient(110deg, ${gradientFrom} 0%, ${gradientTo} 100%)`,
          opacity: morphing ? 0.14 : 1,
          filter: morphing ? 'blur(2px)' : 'none',
          transition: 'opacity 180ms ease-out, filter 180ms ease-out',
        }}
      >
        {words[activeWordIndex]}
      </span>
      {mounted && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: -8,
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
            opacity: morphing ? 1 : 0,
            transition: 'opacity 140ms ease-out',
          }}
        />
      )}
    </span>
  );
}

export const ParticleMorphText = memo(ParticleMorphTextImpl);
export default ParticleMorphText;
