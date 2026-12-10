'use client';

import { useEffect, useRef, useState, useCallback, memo, type CSSProperties } from 'react';

interface ParticleMorphTextProps {
  words: [string, string];
  className?: string;
  interval?: number;
  /** Optional fallback font size hint; actual canvas measurement always reads computed `<h1>` styles. */
  fontSize?: number;
  gradientFrom?: string;
  gradientTo?: string;
  /** CSS custom properties used to color the SSR/pre-hydration dot matrix so light & dark first paint match immediately. */
  fallbackColorVar?: string;
  fallbackToColorVar?: string;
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

const SPRITE_STOPS = 14;
const PAD_X = 6;
const PAD_Y = 8;
const MORPH_DURATION_MS = 820;
const FIRST_MORPH_DELAY_MS = 1800;

/**
 * Shared lockstep morph clock so paired headline words always dissolve and
 * reform together. First morph triggers at FIRST_MORPH_DELAY_MS (1.8s) so
 * visitors see the particle swirl immediately above the fold, then cycles at
 * `interval`.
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
    // Snapshot listeners so unsubscribing inside a callback cannot mutate iteration or leak timers.
    for (const cb of [...active.listeners]) cb(active.step);
  };

  if (!group.firstTimer && !group.timer) {
    group.firstTimer = setTimeout(() => {
      const active = syncGroups.get(interval);
      if (!active) return;
      active.firstTimer = null;
      fire();
      if (syncGroups.get(interval) === active && active.listeners.size > 0) {
        active.timer = setInterval(fire, interval);
      }
    }, FIRST_MORPH_DELAY_MS);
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

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const v = parseInt(full, 16);
  if (Number.isNaN(v)) return [56, 235, 255];
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function buildSprites(c1: [number, number, number], c2: [number, number, number]): HTMLCanvasElement[] {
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
      // Crisp luminous core with tight controlled rim (no blurry ballooning)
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
}

/**
 * Crisp luminous micro-particle morphing headline word.
 *
 * - SSR/pre-hydration renders a native inline span styled with `var(--color-accent-*)`
 *   that inherits the exact responsive `<h1>` font size, line height, and tracking
 *   with zero mobile overlap or dark-on-light flash.
 * - Reads real computed `<h1>` font metrics (`fontSize`, `lineHeight`, `letterSpacing`,
 *   `fontBoundingBoxAscent/Descent`) so particle strokes sit on the exact CSS baseline.
 * - Uses crisp 2x Retina dot sprites (`step = 2` on both mobile and desktop), wall-clock
 *   `MORPH_DURATION_MS` timing (60Hz/120Hz identical), smooth inline width interpolation
 *   so morphing words never overlap adjacent text, and zero idle rAF spin when resting,
 *   offscreen, hidden, or under `prefers-reduced-motion`.
 */
export function ParticleMorphTextImpl({
  words,
  className = '',
  interval = 4200,
  gradientFrom = '#38ebff',
  gradientTo = '#caa3ff',
  fallbackColorVar = '--color-accent-primary',
  fallbackToColorVar = '--color-accent-secondary',
  startIndex = 0,
  nudgeY = 0,
  synchronized = false,
}: ParticleMorphTextProps) {
  const [wordA, wordB] = words;
  const hostRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const isVisibleRef = useRef(true);
  const particlesARef = useRef<Particle[]>([]);
  const particlesBRef = useRef<Particle[]>([]);
  const spritesRef = useRef<HTMLCanvasElement[]>([]);
  const drawCurrentRestRef = useRef<(() => void) | null>(null);
  const stateRef = useRef({ wordIdx: startIndex });

  const [mounted, setMounted] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [activeWordIndex, setActiveWordIndex] = useState(startIndex);
  const [painted, setPainted] = useState(false);
  const [metricsBox, setMetricsBox] = useState<{
    canvasW: number;
    canvasH: number;
    widths: [number, number];
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Rebuild colored particle sprites without tearing down timers or sync group state.
  useEffect(() => {
    if (!mounted) return;
    spritesRef.current = buildSprites(hexToRgb(gradientFrom), hexToRgb(gradientTo));
    drawCurrentRestRef.current?.();
  }, [mounted, gradientFrom, gradientTo]);

  const applyLetterSpacing = useCallback((ctx: CanvasRenderingContext2D, spacing: string) => {
    if (!spacing || spacing === 'normal') return;
    const extended = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if ('letterSpacing' in extended) {
      try {
        extended.letterSpacing = spacing;
      } catch {
        // Ignore browsers that reject non-px letterSpacing values
      }
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!host || !canvas || !ctx) return;

    if (spritesRef.current.length === 0) {
      spritesRef.current = buildSprites(hexToRgb(gradientFrom), hexToRgb(gradientTo));
    }

    let cancelled = false;
    let morphStart: number | null = null;
    let isMorphing = false;
    let fromIdx = stateRef.current.wordIdx;
    let toIdx = stateRef.current.wordIdx;
    let pendingTarget: number | null = null;
    let morphTimer: ReturnType<typeof setTimeout> | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let unsubscribeSync: (() => void) | null = null;

    let curCanvasW = 0;
    let curCanvasH = 0;
    let curWidths: [number, number] = [0, 0];
    let lastMetricSig = '';

    const setSlotWidth = (widthPx: number) => {
      if (widthPx > 0) {
        host.style.width = `${Math.ceil(widthPx)}px`;
      }
    };

    const stopRaf = () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
        animRef.current = 0;
      }
    };

    const drawFrame = (mt: number, now: number) => {
      const sprites = spritesRef.current;
      if (sprites.length === 0 || curCanvasW === 0 || curCanvasH === 0) return;
      ctx.clearRect(0, 0, curCanvasW, curCanvasH);
      const from = fromIdx === 0 ? particlesARef.current : particlesBRef.current;
      const to = toIdx === 0 ? particlesARef.current : particlesBRef.current;
      const len = mt > 0 ? Math.max(from.length, to.length) : from.length;
      if (len === 0) return;

      for (let i = 0; i < len; i++) {
        const fp = from[i % from.length]!;
        if (mt === 0) {
          const drawR = fp.r * 1.35;
          ctx.globalAlpha = 1;
          ctx.drawImage(sprites[fp.colorIdx]!, fp.x - drawR, fp.y - drawR, drawR * 2, drawR * 2);
        } else {
          const tp = to[i % to.length]!;
          const stagger = (fp.seed / 1000) * 0.18;
          const pt = Math.max(0, Math.min(1, (mt - stagger) / (1 - stagger)));
          const e = easeInOutCubic(pt);
          const arc = Math.sin(e * Math.PI);
          const swirlX = Math.sin(fp.phase * 2.1 + now * 0.004) * 3.4 * arc;
          const swirlY = Math.cos(fp.phase * 1.7 + now * 0.0035) * 4.0 * arc;
          const x = fp.x + (tp.x - fp.x) * e + swirlX;
          const y = fp.y + (tp.y - fp.y) * e + swirlY;
          const colorIdx = Math.round(fp.colorIdx + (tp.colorIdx - fp.colorIdx) * e);
          const drawR = fp.r * (1.35 + 0.32 * arc);
          ctx.globalAlpha = 0.85 + 0.15 * (1 - arc);
          ctx.drawImage(sprites[colorIdx]!, x - drawR, y - drawR, drawR * 2, drawR * 2);
        }
      }
      ctx.globalAlpha = 1;
    };

    const sampleAndMeasure = (force = false) => {
      const style = getComputedStyle(host);
      const actualFontSize = parseFloat(style.fontSize) || 48;
      const parsedLH = parseFloat(style.lineHeight);
      const actualLineHeight = Number.isFinite(parsedLH) ? parsedLH : actualFontSize * 1.15;
      let fam = style.fontFamily || 'system-ui, sans-serif';
      fam = fam.replace(/^\s*ui-sans-serif\s*,\s*/i, '');
      const fontWeight = style.fontWeight || '700';
      const letterSpacing = style.letterSpacing || 'normal';
      const rawDpr = Number.isFinite(window.devicePixelRatio) ? window.devicePixelRatio : 1;
      const dpr = Math.min(Math.max(rawDpr, 1), 2);

      const sig = `${actualFontSize}|${actualLineHeight}|${fontWeight}|${fam}|${letterSpacing}|${dpr}`;
      if (!force && sig === lastMetricSig) return false;
      lastMetricSig = sig;

      const fontStr = `${fontWeight} ${actualFontSize}px ${fam}`;
      const probe = document.createElement('canvas').getContext('2d');
      if (!probe) return false;
      probe.font = fontStr;
      applyLetterSpacing(probe, letterSpacing);

      const mA = probe.measureText(wordA);
      const mB = probe.measureText(wordB);
      const mRef = probe.measureText('Hg');

      const dotR = actualFontSize >= 46 ? 1.15 : actualFontSize >= 38 ? 1.02 : 0.88;
      const dotPad = Math.ceil(dotR * 1.5);
      const wA = Math.ceil(Math.max(mA.width, mA.actualBoundingBoxRight || 0)) + dotPad;
      const wB = Math.ceil(Math.max(mB.width, mB.actualBoundingBoxRight || 0)) + dotPad;
      const maxWordW = Math.max(wA, wB);
      const cW = maxWordW + PAD_X * 2 + 8;
      const cH = Math.ceil(actualLineHeight) + PAD_Y * 2;

      // Exact CSS line-box baseline inside the inline-block span
      const fontAscent = mRef.fontBoundingBoxAscent || actualFontSize * 0.8;
      const fontDescent = mRef.fontBoundingBoxDescent || actualFontSize * 0.2;
      const halfLeading = (actualLineHeight - (fontAscent + fontDescent)) / 2;
      const baselineY = PAD_Y + halfLeading + fontAscent;

      curCanvasW = cW;
      curCanvasH = cH;
      curWidths = [wA, wB];

      // Update backing store and CSS dimensions synchronously so no 1-frame stretch can occur.
      canvas.width = Math.round(cW * dpr);
      canvas.height = Math.round(cH * dpr);
      canvas.style.width = `${cW}px`;
      canvas.style.height = `${cH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const sampleWord = (text: string, wordW: number): Particle[] => {
        const off = document.createElement('canvas');
        const octx = off.getContext('2d', { willReadFrequently: true });
        if (!octx) return [];
        off.width = cW;
        off.height = cH;
        octx.font = fontStr;
        applyLetterSpacing(octx, letterSpacing);
        octx.textAlign = 'left';
        octx.textBaseline = 'alphabetic';
        octx.fillStyle = '#fff';
        octx.fillText(text, PAD_X, baselineY);

        const data = octx.getImageData(0, 0, cW, cH).data;
        // Consistent 2px grid across mobile and desktop keeps dotted texture sharp and lightweight.
        const step = 2;
        const out: Particle[] = [];
        let seedCounter = 17;
        for (let y = 0; y < cH; y += step) {
          for (let x = 0; x < cW; x += step) {
            if (data[(y * cW + x) * 4 + 3]! > 105) {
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
      setSlotWidth(curWidths[stateRef.current.wordIdx]!);
      setMetricsBox((prev) =>
        prev && prev.canvasW === cW && prev.canvasH === cH && prev.widths[0] === wA && prev.widths[1] === wB
          ? prev
          : { canvasW: cW, canvasH: cH, widths: [wA, wB] },
      );
      return true;
    };

    const tick = (now: number) => {
      animRef.current = 0;
      if (cancelled) return;
      if (!isMorphing || morphStart === null || !isVisibleRef.current || document.hidden) {
        return;
      }
      const mt = (now - morphStart) / MORPH_DURATION_MS;
      if (mt >= 1) {
        isMorphing = false;
        morphStart = null;
        stateRef.current.wordIdx = toIdx;
        fromIdx = toIdx;
        setSlotWidth(curWidths[toIdx]!);
        setActiveWordIndex(toIdx);
        drawFrame(0, now);
        return;
      }
      // Lead inline slot width slightly ahead of particle migration so longer words never overlap adjacent text.
      const wFrom = curWidths[fromIdx]!;
      const wTo = curWidths[toIdx]!;
      const lead = easeInOutCubic(Math.min(1, mt * 1.35));
      setSlotWidth(wFrom + (wTo - wFrom) * lead);
      drawFrame(mt, now);
      animRef.current = requestAnimationFrame(tick);
    };

    const startMorphTo = (targetIdx: number) => {
      if (cancelled || reduceMotion) return;
      if (targetIdx === stateRef.current.wordIdx && !isMorphing) return;
      fromIdx = stateRef.current.wordIdx;
      toIdx = targetIdx;
      morphStart = performance.now();
      isMorphing = true;
      if (!animRef.current) {
        animRef.current = requestAnimationFrame(tick);
      }
    };

    drawCurrentRestRef.current = () => {
      if (!cancelled && !isMorphing) drawFrame(0, performance.now());
    };

    const scheduleOwnNext = () => {
      if (cancelled || synchronized || reduceMotion) return;
      morphTimer = setTimeout(() => {
        if (cancelled) return;
        if (isVisibleRef.current && !document.hidden) {
          startMorphTo(1 - stateRef.current.wordIdx);
        }
        scheduleOwnNext();
      }, interval);
    };

    sampleAndMeasure(true);
    drawFrame(0, performance.now());
    setPainted(true);

    // Track intersection so offscreen canvases never schedule rAF or paint.
    const obs = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        isVisibleRef.current = visible;
        if (!visible) {
          stopRaf();
          if (isMorphing) {
            isMorphing = false;
            morphStart = null;
            stateRef.current.wordIdx = toIdx;
            fromIdx = toIdx;
            pendingTarget = toIdx;
            setSlotWidth(curWidths[toIdx]!);
            setActiveWordIndex(toIdx);
          }
        } else if (pendingTarget !== null) {
          const target = pendingTarget;
          pendingTarget = null;
          stateRef.current.wordIdx = target;
          fromIdx = target;
          toIdx = target;
          setSlotWidth(curWidths[target]!);
          setActiveWordIndex(target);
          drawFrame(0, performance.now());
        }
      },
      { rootMargin: '80px' },
    );
    obs.observe(host);

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopRaf();
        if (isMorphing) {
          isMorphing = false;
          morphStart = null;
          stateRef.current.wordIdx = toIdx;
          fromIdx = toIdx;
          setSlotWidth(curWidths[toIdx]!);
          setActiveWordIndex(toIdx);
        }
      } else if (isVisibleRef.current) {
        drawFrame(0, performance.now());
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const resampleIfChanged = (force = false) => {
      if (cancelled) return;
      if (sampleAndMeasure(force) && !isMorphing) {
        drawFrame(0, performance.now());
      }
    };

    const onFontsDone = () => resampleIfChanged(true);
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(onFontsDone);
      document.fonts.addEventListener?.('loadingdone', onFontsDone);
    }

    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeTimer = null;
        resampleIfChanged(false);
      }, 150);
    };
    window.addEventListener('resize', onResize, { passive: true });

    let cleanupDpr: (() => void) | null = null;
    const bindDprListener = () => {
      if (cancelled || typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      const onDprChange = () => {
        if (cancelled) return;
        resampleIfChanged(true);
        bindDprListener();
      };
      mq.addEventListener('change', onDprChange, { once: true });
      cleanupDpr = () => mq.removeEventListener('change', onDprChange);
    };
    bindDprListener();

    if (!reduceMotion) {
      if (synchronized) {
        unsubscribeSync = subscribeSync(interval, (step) => {
          if (cancelled) return;
          const targetIdx = (startIndex + step) % 2;
          if (!isVisibleRef.current || document.hidden) {
            pendingTarget = targetIdx;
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
        }, FIRST_MORPH_DELAY_MS);
      }
    }

    return () => {
      cancelled = true;
      drawCurrentRestRef.current = null;
      stopRaf();
      obs.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (typeof document !== 'undefined' && document.fonts) {
        document.fonts.removeEventListener?.('loadingdone', onFontsDone);
      }
      if (morphTimer) clearTimeout(morphTimer);
      if (resizeTimer) clearTimeout(resizeTimer);
      if (unsubscribeSync) unsubscribeSync();
      if (cleanupDpr) cleanupDpr();
      window.removeEventListener('resize', onResize);
    };
  }, [
    mounted,
    reduceMotion,
    wordA,
    wordB,
    interval,
    startIndex,
    synchronized,
    applyLetterSpacing,
  ]);

  const activeWidth = metricsBox ? metricsBox.widths[activeWordIndex] : undefined;

  return (
    <span
      ref={hostRef}
      className={`relative inline-block align-baseline ${className}`}
      style={{
        verticalAlign: 'baseline',
        width: activeWidth ? `${activeWidth}px` : undefined,
        top: nudgeY ? `${nudgeY}em` : undefined,
      }}
      aria-label={`${wordA} / ${wordB}`}
    >
      {/* Native SSR / pre-hydration dot-matrix fallback: separates outer mask from inner gradient text-clip for Safari/WebKit safety */}
      <span
        aria-hidden="true"
        className="particle-morph-ssr-mask"
        style={{
          display: 'inline-block',
          whiteSpace: 'nowrap',
          fontWeight: 'inherit',
          opacity: painted ? 0 : 1,
        }}
      >
        <span
          className="particle-morph-ssr-fill"
          style={
            {
              display: 'inline-block',
              whiteSpace: 'nowrap',
              fontWeight: 'inherit',
              '--particle-from': `var(${fallbackColorVar})`,
              '--particle-to': `var(${fallbackToColorVar})`,
            } as CSSProperties
          }
        >
          {words[activeWordIndex]}
        </span>
      </span>
      {mounted && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="particle-morph-canvas"
          style={{
            position: 'absolute',
            top: -PAD_Y,
            left: -PAD_X,
            pointerEvents: 'none',
            opacity: painted ? 1 : 0,
          }}
        />
      )}
    </span>
  );
}

export const ParticleMorphText = memo(ParticleMorphTextImpl);
