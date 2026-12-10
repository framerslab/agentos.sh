'use client';

import { useEffect, useRef, useState, useCallback, memo, useMemo } from 'react';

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
  phase: number;
};

type SyncGroup = {
  firstTimer: ReturnType<typeof setTimeout> | null;
  timer: ReturnType<typeof setInterval> | null;
  step: number;
  listeners: Set<(step: number) => void>;
};

const syncGroups = new Map<number, SyncGroup>();

/**
 * Shared lockstep morph clock so paired headline words always dissolve and
 * reform together. First morph triggers quickly (2.4s) so visitors actually see
 * the animation above the fold, then cycles cleanly at `interval`.
 */
function subscribeSync(interval: number, listener: (step: number) => void): () => void {
  let group = syncGroups.get(interval);
  if (!group) {
    group = { firstTimer: null, timer: null, step: 0, listeners: new Set() };
    syncGroups.set(interval, group);
  }
  group.listeners.add(listener);

  const fire = () => {
    const active = syncGroups.get(interval);
    if (!active) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    active.step += 1;
    active.listeners.forEach((cb) => cb(active.step));
  };

  if (!group.firstTimer && !group.timer) {
    const firstDelay = Math.min(2400, Math.max(1600, Math.round(interval * 0.45)));
    group.firstTimer = setTimeout(() => {
      const active = syncGroups.get(interval);
      if (!active) return;
      active.firstTimer = null;
      fire();
      active.timer = setInterval(fire, interval);
    }, firstDelay);
  }

  return () => {
    const current = syncGroups.get(interval);
    if (!current) return;
    current.listeners.delete(listener);
    if (current.listeners.size === 0) {
      if (current.firstTimer) clearTimeout(current.firstTimer);
      if (current.timer) clearInterval(current.timer);
      current.firstTimer = null;
      current.timer = null;
      syncGroups.delete(interval);
    }
  };
}

const SPRITE_STOPS = 14;
const PAD_X = 6;
const PAD_Y = 8;
const MORPH_DURATION_MS = 760;

/**
 * Crisp luminous micro-particle morphing headline word.
 *
 * - Reads the real computed `<h1>` font size, font family, and line height so
 *   sampled particle glyphs align within sub-pixel accuracy to adjacent DOM
 *   words on every breakpoint (390px mobile through 1440px+ desktop).
 * - Uses crisp pinpoint dot sprites (no bloated halo inflation) at 2x Retina
 *   DPR on both desktop and mobile so particles stay razor-sharp.
 * - Uses wall-clock delta time (`MORPH_DURATION_MS = 760ms`) so 60Hz and 120Hz
 *   ProMotion displays play the exact same smooth particle-swirl melt, with a
 *   subtle living shimmer at rest (paused when offscreen or reduced-motion).
 */
export function ParticleMorphTextImpl({
  words,
  className = '',
  interval = 4600,
  fontSize = 48,
  gradientFrom = '#38ebff',
  gradientTo = '#b794ff',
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
  const particlesARef = useRef<Particle[]>([]);
  const particlesBRef = useRef<Particle[]>([]);
  const stateRef = useRef({ wordIdx: startIndex });

  const [mounted, setMounted] = useState(false);
  const [activeWordIndex, setActiveWordIndex] = useState(startIndex);
  const [painted, setPainted] = useState(false);
  const [metricsBox, setMetricsBox] = useState<{
    fontSize: number;
    lineHeight: number;
    baselineY: number;
    canvasW: number;
    canvasH: number;
    widths: [number, number];
  } | null>(null);

  const fallbackLineH = useMemo(() => Math.ceil(fontSize * 1.15), [fontSize]);
  const fallbackCanvasW = useMemo(
    () => Math.ceil(Math.max(wordA.length, wordB.length) * fontSize * 0.68) + PAD_X * 2 + 12,
    [wordA, wordB, fontSize],
  );
  const fallbackCanvasH = fallbackLineH + PAD_Y * 2;
  const fallbackBaselineY = PAD_Y + Math.round(fallbackLineH * 0.8);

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

  const easeInOutCubic = useCallback(
    (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    [],
  );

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
          // Crisp luminous core with tight, controlled rim (no blurry ballooning)
          const pg = sctx.createRadialGradient(8, 8, 0, 8, 8, 8);
          pg.addColorStop(0, `rgb(${Math.min(255, r + 35)},${Math.min(255, g + 35)},${Math.min(255, b + 35)})`);
          pg.addColorStop(0.42, `rgb(${r},${g},${b})`);
          pg.addColorStop(0.72, `rgba(${r},${g},${b},0.42)`);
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
      { rootMargin: '80px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!host || !canvas || !ctx) return;

    let cancelled = false;
    let morphStart: number | null = null;
    let isMorphing = false;
    let fromIdx = stateRef.current.wordIdx;
    let toIdx = stateRef.current.wordIdx;
    let morphTimer: ReturnType<typeof setTimeout> | null = null;
    let unsubscribeSync: (() => void) | null = null;
    let lastIdlePaint = 0;

    let curCanvasW = fallbackCanvasW;
    let curCanvasH = fallbackCanvasH;

    const sprites = buildSprites(hexToRgb(gradientFrom), hexToRgb(gradientTo));

    const sampleAndMeasure = () => {
      const style = getComputedStyle(host);
      const actualFontSize = parseFloat(style.fontSize) || fontSize;
      const parsedLH = parseFloat(style.lineHeight);
      const actualLineHeight = Number.isFinite(parsedLH) ? parsedLH : actualFontSize * 1.15;
      let fam = style.fontFamily || 'system-ui, sans-serif';
      fam = fam.replace(/^\s*ui-sans-serif\s*,\s*/i, '');
      const fontWeight = style.fontWeight || '700';
      const fontStr = `${fontWeight} ${actualFontSize}px ${fam}`;

      const probe = document.createElement('canvas').getContext('2d');
      if (!probe) return;
      probe.font = fontStr;
      const mA = probe.measureText(wordA);
      const mB = probe.measureText(wordB);
      const mRef = probe.measureText('Hg');

      const wA = Math.ceil(mA.width) + 2;
      const wB = Math.ceil(mB.width) + 2;
      const maxWordW = Math.max(wA, wB);
      const cW = maxWordW + PAD_X * 2 + 6;
      const cH = Math.ceil(actualLineHeight) + PAD_Y * 2;

      // Exact CSS line-box baseline inside the inline-block span
      const fontAscent = mRef.fontBoundingBoxAscent || actualFontSize * 0.8;
      const fontDescent = mRef.fontBoundingBoxDescent || actualFontSize * 0.2;
      const halfLeading = (actualLineHeight - (fontAscent + fontDescent)) / 2;
      const baselineY = PAD_Y + halfLeading + fontAscent;

      curCanvasW = cW;
      curCanvasH = cH;

      // Crisp 2x Retina backing on BOTH desktop and mobile (small canvas footprint)
      const rawDpr = Number.isFinite(window.devicePixelRatio) ? window.devicePixelRatio : 1;
      const dpr = Math.min(Math.max(rawDpr, 1), 2);
      canvas.width = Math.round(cW * dpr);
      canvas.height = Math.round(cH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const sampleWord = (text: string, wordW: number): Particle[] => {
        const off = document.createElement('canvas');
        const octx = off.getContext('2d', { willReadFrequently: true });
        if (!octx) return [];
        off.width = cW;
        off.height = cH;
        octx.font = fontStr;
        octx.textAlign = 'left';
        octx.textBaseline = 'alphabetic';
        octx.fillStyle = '#fff';
        octx.fillText(text, PAD_X, baselineY);

        const data = octx.getImageData(0, 0, cW, cH).data;
        // Fine grid: dense pinpoint particles that preserve true letterform strokes
        const step = actualFontSize >= 40 ? 2 : 1;
        const dotR = actualFontSize >= 46 ? 1.18 : actualFontSize >= 38 ? 1.05 : 0.72;
        const out: Particle[] = [];
        let seedCounter = 17;
        for (let y = 0; y < cH; y += step) {
          for (let x = 0; x < cW; x += step) {
            if (data[(y * cW + x) * 4 + 3] > 110) {
              const normX = Math.max(0, Math.min(1, (x - PAD_X) / Math.max(1, wordW)));
              const colorIdx = Math.min(
                SPRITE_STOPS - 1,
                Math.floor(normX * (SPRITE_STOPS - 1) + 0.5),
              );
              seedCounter = (seedCounter * 16807) % 2147483647;
              const s = seedCounter % 1000;
              out.push({
                x,
                y,
                r: dotR,
                colorIdx,
                seed: s,
                phase: (s / 1000) * Math.PI * 2,
              });
            }
          }
        }
        return out;
      };

      particlesARef.current = sampleWord(wordA, wA);
      particlesBRef.current = sampleWord(wordB, wB);
      setMetricsBox({
        fontSize: actualFontSize,
        lineHeight: actualLineHeight,
        baselineY,
        canvasW: cW,
        canvasH: cH,
        widths: [wA, wB],
      });
    };

    const drawFrame = (mt: number, now: number) => {
      ctx.clearRect(0, 0, curCanvasW, curCanvasH);
      const from = fromIdx === 0 ? particlesARef.current : particlesBRef.current;
      const to = toIdx === 0 ? particlesARef.current : particlesBRef.current;
      const len = mt > 0 ? Math.max(from.length, to.length) : from.length;
      if (len === 0) return;

      const animateRest = !reduceMotionRef.current && mt === 0;
      for (let i = 0; i < len; i++) {
        const fp = from[i % from.length];
        if (mt === 0) {
          // Subtle living micro-shimmer at rest (keeps letterforms razor-sharp)
          const dx = animateRest ? Math.sin(now * 0.0022 + fp.phase) * 0.28 : 0;
          const dy = animateRest ? Math.cos(now * 0.0019 + fp.phase * 1.3) * 0.24 : 0;
          const drawR = fp.r * 1.35;
          ctx.globalAlpha = animateRest ? 0.86 + 0.14 * Math.sin(now * 0.003 + fp.phase) : 1;
          ctx.drawImage(sprites[fp.colorIdx], fp.x + dx - drawR, fp.y + dy - drawR, drawR * 2, drawR * 2);
        } else {
          const tp = to[i % to.length];
          const stagger = (fp.seed / 1000) * 0.18;
          const pt = Math.max(0, Math.min(1, (mt - stagger) / (1 - stagger)));
          const e = easeInOutCubic(pt);
          const arc = Math.sin(e * Math.PI);
          const swirlX = Math.sin(fp.phase * 2.1 + now * 0.004) * 3.6 * arc;
          const swirlY = Math.cos(fp.phase * 1.7 + now * 0.0035) * 4.2 * arc;
          const x = fp.x + (tp.x - fp.x) * e + swirlX;
          const y = fp.y + (tp.y - fp.y) * e + swirlY;
          const colorIdx = Math.round(fp.colorIdx + (tp.colorIdx - fp.colorIdx) * e);
          const drawR = fp.r * (1.35 + 0.35 * arc);
          ctx.globalAlpha = 0.82 + 0.18 * (1 - arc);
          ctx.drawImage(sprites[colorIdx], x - drawR, y - drawR, drawR * 2, drawR * 2);
        }
      }
      ctx.globalAlpha = 1;
    };

    const startMorphTo = (targetIdx: number) => {
      if (cancelled || reduceMotionRef.current) return;
      if (targetIdx === stateRef.current.wordIdx) return;
      fromIdx = stateRef.current.wordIdx;
      toIdx = targetIdx;
      morphStart = performance.now();
      isMorphing = true;
    };

    const scheduleOwnNext = () => {
      if (cancelled || synchronized) return;
      morphTimer = setTimeout(() => {
        if (cancelled) return;
        if (isVisibleRef.current && !document.hidden) {
          startMorphTo(1 - stateRef.current.wordIdx);
        }
        scheduleOwnNext();
      }, interval);
    };

    sampleAndMeasure();
    drawFrame(0, performance.now());
    setPainted(true);

    // Re-sample once fonts settle if still loading, and on viewport resize.
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        sampleAndMeasure();
        if (!isMorphing) drawFrame(0, performance.now());
      });
    }

    const onResize = () => {
      if (cancelled) return;
      sampleAndMeasure();
      if (!isMorphing) drawFrame(0, performance.now());
    };
    window.addEventListener('resize', onResize, { passive: true });

    const tick = (now: number) => {
      if (cancelled) return;
      if (isVisibleRef.current && !document.hidden) {
        if (isMorphing && morphStart !== null) {
          const mt = (now - morphStart) / MORPH_DURATION_MS;
          if (mt >= 1) {
            isMorphing = false;
            morphStart = null;
            stateRef.current.wordIdx = toIdx;
            fromIdx = toIdx;
            setActiveWordIndex(toIdx);
            drawFrame(0, now);
            lastIdlePaint = now;
          } else {
            drawFrame(mt, now);
          }
        } else if (!reduceMotionRef.current && now - lastIdlePaint >= 33) {
          // Gentle ~30fps living particle shimmer while resting in view
          drawFrame(0, now);
          lastIdlePaint = now;
        }
      }
      animRef.current = requestAnimationFrame(tick);
    };

    if (!reduceMotionRef.current) {
      animRef.current = requestAnimationFrame(tick);
      if (synchronized) {
        unsubscribeSync = subscribeSync(interval, (step) => {
          if (cancelled || reduceMotionRef.current) return;
          const targetIdx = (startIndex + step) % 2;
          if (!isVisibleRef.current) {
            stateRef.current.wordIdx = targetIdx;
            fromIdx = targetIdx;
            toIdx = targetIdx;
            setActiveWordIndex(targetIdx);
            drawFrame(0, performance.now());
            return;
          }
          startMorphTo(targetIdx);
        });
      } else {
        morphTimer = setTimeout(() => {
          if (cancelled) return;
          if (isVisibleRef.current && !document.hidden) {
            startMorphTo(1 - stateRef.current.wordIdx);
          }
          scheduleOwnNext();
        }, 2400);
      }
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(animRef.current);
      if (morphTimer) clearTimeout(morphTimer);
      if (unsubscribeSync) unsubscribeSync();
      window.removeEventListener('resize', onResize);
    };
  }, [
    mounted,
    wordA,
    wordB,
    fontSize,
    interval,
    startIndex,
    synchronized,
    gradientFrom,
    gradientTo,
    fallbackCanvasW,
    fallbackCanvasH,
    buildSprites,
    hexToRgb,
    easeInOutCubic,
  ]);

  const activeWidth = metricsBox ? metricsBox.widths[activeWordIndex] : undefined;
  const cW = metricsBox ? metricsBox.canvasW : fallbackCanvasW;
  const cH = metricsBox ? metricsBox.canvasH : fallbackCanvasH;
  const svgBaselineY = metricsBox ? metricsBox.baselineY : fallbackBaselineY;
  const svgFontSize = metricsBox ? metricsBox.fontSize : fontSize;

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
      {/* Pre-hydration dotted SVG fallback aligned to the exact same line-box baseline */}
      <span
        style={{
          position: 'relative',
          display: 'inline-block',
          whiteSpace: 'nowrap',
          opacity: painted ? 0 : 1,
          transition: 'opacity 160ms ease-out',
        }}
      >
        <span aria-hidden="true" style={{ fontWeight: 700, visibility: 'hidden', whiteSpace: 'nowrap' }}>
          {words[activeWordIndex]}
        </span>
        <svg
          aria-hidden="true"
          width={cW}
          height={cH}
          viewBox={`0 0 ${cW} ${cH}`}
          style={{
            position: 'absolute',
            left: -PAD_X,
            top: -PAD_Y,
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          <defs>
            <pattern
              id={`${dotPatternId}-${activeWordIndex}`}
              width="3"
              height="3"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1.5" cy="1.5" r="0.95" fill={gradientFrom} />
            </pattern>
          </defs>
          <text
            x={PAD_X}
            y={svgBaselineY}
            fontFamily="system-ui, sans-serif"
            fontWeight={700}
            fontSize={svgFontSize}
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
            top: -PAD_Y,
            left: -PAD_X,
            width: cW,
            height: cH,
            pointerEvents: 'none',
            opacity: painted ? 1 : 0,
            transition: 'opacity 160ms ease-out',
          }}
        />
      )}
    </span>
  );
}

export const ParticleMorphText = memo(ParticleMorphTextImpl);
export default ParticleMorphText;
