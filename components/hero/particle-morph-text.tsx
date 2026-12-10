'use client';

import { useEffect, useRef, useState, useCallback, memo, useMemo } from 'react';
import { clampDpr } from '@/lib/hero/dpr';

interface ParticleMorphTextProps {
  words: [string, string];
  className?: string;
  interval?: number;
  fontSize?: number;
  gradientFrom?: string;
  gradientTo?: string;
  startIndex?: number;
  /** Extra vertical offset in em units (e.g. 0.04 to nudge down). */
  nudgeY?: number;
  /**
   * When true, paired instances morph in lockstep on the SAME cadence so the
   * headline stays coherent ("Emergent intelligence for adaptive agents" <->
   * "Adaptive intelligence for emergent agents").
   */
  synchronized?: boolean;
}

type Particle = {
  x: number;
  y: number;
  r: number;
  colorIdx: number;
  seed: number;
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

const SPRITE_STOPS = 12;
const PAD_X = 4;

/**
 * Luminous particle-melt morphing headline word.
 *
 * Keeps the original AgentOS aesthetic where the highlighted word is ALWAYS
 * composed of living, glowing dotted particles (with an inline SVG dotted
 * fallback at t=0 so it renders as particles from the very first pixel) and
 * melts cleanly into the paired word on morph.
 *
 * Three engineering refinements over the earlier version:
 *   1. Pre-baked offscreen 16x16 radial-glow sprites blitted via `drawImage`
 *      (eliminating per-particle `createRadialGradient` allocations each frame).
 *   2. Exact left-aligned glyph box with natural word spacing so adjacent
 *      headline words ("for adaptive agents") never collide on desktop or 390px mobile.
 *   3. Lockstep synchronized cadence so paired instances never desync.
 */
export function ParticleMorphTextImpl({
  words,
  className = '',
  interval = 6200,
  fontSize = 48,
  gradientFrom = '#8b5cf6',
  gradientTo = '#ec4899',
  startIndex = 0,
  nudgeY = 0,
  synchronized = false,
}: ParticleMorphTextProps) {
  const [wordA, wordB] = words;
  const hostRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const isVisibleRef = useRef(true);
  const reduceMotionRef = useRef(false);
  const cycleRef = useRef(0);
  const particlesARef = useRef<Particle[]>([]);
  const particlesBRef = useRef<Particle[]>([]);
  const stateRef = useRef({ wordIdx: startIndex });

  const [mounted, setMounted] = useState(false);
  const [activeWordIndex, setActiveWordIndex] = useState(startIndex);
  const [painted, setPainted] = useState(false);
  const [wordWidths, setWordWidths] = useState<[number, number] | null>(null);

  // Canvas backing size generously fits the wider word plus glow margin on left/right.
  const canvasW = useMemo(
    () => Math.ceil(Math.max(wordA.length, wordB.length) * fontSize * 0.72) + PAD_X * 2 + 16,
    [wordA, wordB, fontSize],
  );
  const height = useMemo(() => Math.ceil(fontSize * 1.2), [fontSize]);
  const dotPatternId = useMemo(
    () => `morphdots-${wordA}-${wordB}`.replace(/[^a-z0-9-]/gi, ''),
    [wordA, wordB],
  );

  const hexToRgb = useCallback((hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const v = parseInt(full, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }, []);

  const smoothstep = useCallback((t: number) => t * t * (3 - 2 * t), []);

  const buildSprites = useCallback(
    (c1: [number, number, number], c2: [number, number, number]): HTMLCanvasElement[] => {
      const sprites: HTMLCanvasElement[] = [];
      for (let i = 0; i < SPRITE_STOPS; i++) {
        const t = i / (SPRITE_STOPS - 1);
        const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
        const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
        const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
        const s = document.createElement('canvas');
        s.width = 16;
        s.height = 16;
        const sctx = s.getContext('2d');
        if (sctx) {
          const pg = sctx.createRadialGradient(8, 8, 0, 8, 8, 8);
          pg.addColorStop(0, `rgb(${r},${g},${b})`);
          pg.addColorStop(0.58, `rgba(${r},${g},${b},0.62)`);
          pg.addColorStop(1, `rgba(${r},${g},${b},0)`);
          sctx.fillStyle = pg;
          sctx.fillRect(0, 0, 16, 16);
        }
        sprites.push(s);
      }
      return sprites;
    },
    [],
  );

  const resolveFont = useCallback(() => {
    const el = hostRef.current || canvasRef.current;
    let fam = el ? getComputedStyle(el).fontFamily : 'system-ui, sans-serif';
    fam = fam.replace(/^\s*ui-sans-serif\s*,\s*/i, '');
    return `700 ${fontSize}px ${fam}`;
  }, [fontSize]);

  const sampleText = useCallback(
    (text: string, fontStr: string): Particle[] => {
      const off = document.createElement('canvas');
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (!ctx) return [];
      off.width = canvasW;
      off.height = height;
      ctx.font = fontStr;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff';
      ctx.fillText(text, PAD_X, fontSize * 0.94);

      const measuredW = Math.max(1, ctx.measureText(text).width);
      const data = ctx.getImageData(0, 0, canvasW, height).data;
      const step = Math.max(2, Math.round(fontSize / 26));
      const out: Particle[] = [];
      let seedCounter = 1;
      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < canvasW; x += step) {
          if (data[(y * canvasW + x) * 4 + 3] > 95) {
            const normX = Math.max(0, Math.min(1, (x - PAD_X) / measuredW));
            const colorIdx = Math.min(
              SPRITE_STOPS - 1,
              Math.floor(normX * (SPRITE_STOPS - 1) + 0.5),
            );
            seedCounter = (seedCounter * 16807) % 2147483647;
            out.push({
              x,
              y,
              r: fontSize >= 44 ? 1.25 : 1.05,
              colorIdx,
              seed: (seedCounter % 1000) / 1,
            });
          }
        }
      }
      return out;
    },
    [canvasW, height, fontSize],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceMotionRef.current = mq.matches;
    const on = (e: MediaQueryListEvent) => {
      reduceMotionRef.current = e.matches;
    };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const el = hostRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        isVisibleRef.current = e.isIntersecting;
      },
      { rootMargin: '60px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = clampDpr(window.devicePixelRatio || 1, window.innerWidth);
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const buildWordState = () => {
      const fontStr = resolveFont();
      particlesARef.current = sampleText(wordA, fontStr);
      particlesBRef.current = sampleText(wordB, fontStr);

      // Measure BOTH canvas text metrics AND actual rightmost painted particle
      // coordinate (including each sprite's radial glow halo) so the inline box
      // always clears the particle word cleanly before the following space on
      // every viewport (desktop 1440px and mobile 390px).
      ctx.save();
      ctx.font = fontStr;
      const measureRight = (word: string, pts: Particle[]) => {
        const textW = ctx.measureText(word).width;
        const glowRight = pts.reduce((max, p) => Math.max(max, p.x + p.r * 2.55), 0) - PAD_X;
        return Math.ceil(Math.max(textW, glowRight)) + Math.ceil(fontSize * 0.1);
      };
      const wA = measureRight(wordA, particlesARef.current);
      const wB = measureRight(wordB, particlesBRef.current);
      ctx.restore();
      setWordWidths([wA, wB]);
    };

    buildWordState();
    const sprites = buildSprites(hexToRgb(gradientFrom), hexToRgb(gradientTo));

    let cancelled = false;
    let idleId = 0;
    let morphTimer: ReturnType<typeof setTimeout> | null = null;
    let unsubscribeSync: (() => void) | null = null;
    let morphT = 0;
    let isMorphing = false;
    let fromIdx = stateRef.current.wordIdx;

    const drawParticles = (mt: number, t: number) => {
      ctx.clearRect(0, 0, canvasW, height);
      const from = fromIdx === 0 ? particlesARef.current : particlesBRef.current;
      const to = fromIdx === 0 ? particlesBRef.current : particlesARef.current;
      const len = Math.max(from.length, to.length);
      if (len === 0) return;
      for (let i = 0; i < len; i++) {
        const fp = from[i % from.length];
        const tp = to[i % to.length];
        const stagger = ((fp.seed % 100) / 100) * 0.14;
        const pt = Math.max(0, Math.min(1, (mt - stagger) / (1 - stagger)));
        const e = smoothstep(pt);
        const wob =
          mt > 0 ? Math.sin(t * 0.002 + fp.seed) * 0.6 * (1 - Math.abs(e - 0.5) * 2) : 0;
        const x = fp.x + (tp.x - fp.x) * e + wob;
        const y = fp.y + (tp.y - fp.y) * e;
        const colorIdx = Math.round(fp.colorIdx + (tp.colorIdx - fp.colorIdx) * e);
        const drawR = fp.r * 2.55;
        ctx.drawImage(sprites[colorIdx], x - drawR, y - drawR, drawR * 2, drawR * 2);
      }
    };

    const runMorphTo = (targetIdx: number) => {
      if (cancelled || reduceMotionRef.current) return;
      if (targetIdx === stateRef.current.wordIdx) return;
      fromIdx = stateRef.current.wordIdx;
      morphT = 0;
      isMorphing = true;

      const animateMorph = (t: number) => {
        if (cancelled) return;
        morphT += 0.042; // ~0.4s crisp liquid-particle melt at 60fps
        if (morphT >= 1) {
          isMorphing = false;
          stateRef.current.wordIdx = targetIdx;
          fromIdx = targetIdx;
          setActiveWordIndex(targetIdx);
          drawParticles(0, t);
          if (!synchronized) scheduleNext();
          return;
        }
        drawParticles(morphT, t);
        animRef.current = requestAnimationFrame(animateMorph);
      };

      cancelAnimationFrame(animRef.current);
      animRef.current = requestAnimationFrame(animateMorph);
    };

    const scheduleNext = () => {
      if (cancelled) return;
      cycleRef.current += 1;
      const hash = Math.sin(cycleRef.current * 12.9898) * 43758.5453;
      const frac = hash - Math.floor(hash);
      const wait = Math.max(2400, interval + (frac - 0.5) * 1400);
      morphTimer = setTimeout(() => {
        if (cancelled) return;
        if (!isVisibleRef.current || document.hidden) {
          scheduleNext();
          return;
        }
        runMorphTo(1 - stateRef.current.wordIdx);
      }, wait);
    };

    // Draw the luminous resting dotted word immediately on hydration, then defer
    // the morph scheduler until idle so it never blocks LCP.
    drawParticles(0, performance.now());
    setPainted(true);

    // Re-sample and re-measure only if web fonts are still loading so warm loads
    // and resize/theme updates never repeat offscreen canvas sampling.
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        buildWordState();
        if (!isMorphing) {
          drawParticles(0, performance.now());
        }
      });
    }

    if (!reduceMotionRef.current) {
      const startCycle = () => {
        if (cancelled) return;
        if (synchronized) {
          unsubscribeSync = subscribeSync(interval, (step) => {
            if (cancelled || reduceMotionRef.current) return;
            const targetIdx = (startIndex + step) % 2;
            if (!isVisibleRef.current) {
              stateRef.current.wordIdx = targetIdx;
              fromIdx = targetIdx;
              setActiveWordIndex(targetIdx);
              drawParticles(0, performance.now());
              return;
            }
            runMorphTo(targetIdx);
          });
        } else {
          scheduleNext();
        }
      };

      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(startCycle, { timeout: 1500 });
      } else {
        morphTimer = setTimeout(startCycle, 500);
      }
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(animRef.current);
      if (morphTimer) clearTimeout(morphTimer);
      if (unsubscribeSync) unsubscribeSync();
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [
    mounted,
    canvasW,
    height,
    wordA,
    wordB,
    fontSize,
    interval,
    startIndex,
    synchronized,
    gradientFrom,
    gradientTo,
    sampleText,
    resolveFont,
    buildSprites,
    hexToRgb,
    smoothstep,
  ]);

  const activeWidth = wordWidths ? wordWidths[activeWordIndex] : undefined;

  return (
    <span
      ref={hostRef}
      className={`relative inline-block align-baseline ${className}`}
      style={{
        verticalAlign: 'baseline',
        width: activeWidth ? `${activeWidth}px` : undefined,
        minWidth: activeWidth ? `${activeWidth}px` : undefined,
        top: nudgeY ? `${nudgeY}em` : undefined,
      }}
      aria-label={`${wordA} / ${wordB}`}
    >
      {/* Pre-hydration dotted SVG fallback (invisible sizer keeps exact natural word width) */}
      <span
        style={{
          position: 'relative',
          display: 'inline-block',
          whiteSpace: 'nowrap',
          opacity: painted ? 0 : 1,
          transition: 'opacity 180ms ease-out',
        }}
      >
        <span aria-hidden="true" style={{ fontWeight: 700, visibility: 'hidden', whiteSpace: 'nowrap' }}>
          {words[activeWordIndex]}
        </span>
        <svg
          aria-hidden="true"
          width={canvasW}
          height={height}
          viewBox={`0 0 ${canvasW} ${height}`}
          style={{
            position: 'absolute',
            left: -PAD_X,
            top: '50%',
            transform: 'translateY(-50%)',
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          <defs>
            <pattern
              id={`${dotPatternId}-${activeWordIndex}`}
              width="3.4"
              height="3.4"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1.7" cy="1.7" r="1.05" fill={gradientFrom} />
            </pattern>
          </defs>
          <text
            x={PAD_X}
            y={fontSize * 0.94}
            fontFamily="system-ui, sans-serif"
            fontWeight={700}
            fontSize={fontSize}
            fill={`url(#${dotPatternId}-${activeWordIndex})`}
          >
            {words[activeWordIndex]}
          </text>
        </svg>
      </span>
      {mounted && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '50%',
            left: -PAD_X,
            transform: 'translateY(-50%)',
            width: canvasW,
            height,
            pointerEvents: 'none',
            opacity: painted ? 1 : 0,
            transition: 'opacity 180ms ease-out',
          }}
        />
      )}
    </span>
  );
}

export const ParticleMorphText = memo(ParticleMorphTextImpl);
export default ParticleMorphText;
