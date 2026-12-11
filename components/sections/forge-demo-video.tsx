'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

interface ForgeDemoVideoProps {
  /** Video URL (H.264 MP4). Defaults to the 3-scene runtime spawn + forge capture. */
  src?: string;
  /** Optional static poster image shown before playback starts or when reduced motion is enabled. */
  poster?: string;
  /** Accessible description for screen readers. */
  ariaLabel?: string;
  /** Compact chrome mode for embedding inside tabbed output panels. */
  compact?: boolean;
}

/**
 * Reduced-motion-aware inline MP4 player for AgentOS runtime captures.
 *
 * - Omits the HTML `autoPlay` attribute and initializes `isPlaying` to `false` so visitors
 *   with `prefers-reduced-motion: reduce` never experience a brief pre-hydration playback flash.
 * - Starts muted looping playback inside `useEffect` only when reduced motion is NOT active,
 *   and listens for dynamic OS motion-preference changes.
 * - Keeps `isPlaying` synchronized with actual `<video>` media events (`onPlay` / `onPause`)
 *   and exposes accessible Play/Pause and Replay controls.
 */
export function ForgeDemoVideo({
  src = '/img/blog/og/agentos-forge-demo.mp4',
  poster = '/img/blog/og/agentos-spotlight-emergent.png',
  ariaLabel = 'Animated terminal capture showing an AgentOS runtime spawning specialist agents via spawn_specialist, validating with EmergentAgentJudge, and forging a new tool mid-run.',
  compact = false,
}: ForgeDemoVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (mq?.matches) {
      setReducedMotion(true);
      video.pause();
      setIsPlaying(false);
    } else {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        // Browsers may block programmatic autoplay under strict power/media policies;
        // fall back cleanly to the paused UI state so the user can start playback manually.
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    }

    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        video.pause();
        setIsPlaying(false);
      }
    };
    mq?.addEventListener('change', onChange);
    return () => mq?.removeEventListener('change', onChange);
  }, [src]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        // Keep indicator truthful if playback is rejected by browser policy.
        p.catch(() => setIsPlaying(false));
      }
    } else {
      video.pause();
    }
  };

  const replay = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      // Keep indicator truthful if replay is rejected by browser policy.
      p.catch(() => setIsPlaying(false));
    }
  };

  return (
    <div
      className={
        compact
          ? 'relative overflow-hidden rounded-lg border border-[var(--color-border-subtle)] bg-[#050914]'
          : 'relative border-b border-[var(--color-border-subtle)] bg-[#050914]'
      }
    >
      {/* Compact control header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#070c1b] px-4 py-2">
        <div className="flex items-center gap-2 text-[12.5px] font-medium text-slate-200">
          <span
            className={`h-2 w-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`}
            aria-hidden="true"
          />
          <span className="font-semibold text-white">Live Runtime Capture</span>
          {!compact && (
            <span className="hidden sm:inline text-slate-400">
              · spawn_specialist + judge approval + forge_tool (3 scenes)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlayback}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? 'Pause animated runtime demo' : 'Play animated runtime demo'}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[12px] font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                <span>{reducedMotion ? 'Play Demo' : 'Play'}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={replay}
            aria-label="Replay animated runtime demo from start"
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[12px] font-medium text-slate-300 hover:border-white/30 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Replay</span>
          </button>
        </div>
      </div>

      {/* Full-width crisp 1600x920 animated MP4 clip (760 KB) */}
      <div className="relative aspect-[1600/920] w-full overflow-hidden bg-[#060b18]">
        <video
          ref={videoRef}
          loop
          muted
          playsInline
          preload="metadata"
          poster={poster}
          width={1600}
          height={920}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          aria-label={ariaLabel}
          className="h-full w-full object-contain"
        >
          <source src={src} type="video/mp4" />
        </video>
      </div>
    </div>
  );
}
