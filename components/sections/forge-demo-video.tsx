'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

export function ForgeDemoVideo() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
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
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => setIsPlaying(false));
      }
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const replay = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => setIsPlaying(false));
    }
    setIsPlaying(true);
  };

  return (
    <div className="relative border-b border-[var(--color-border-subtle)] bg-[#050914]">
      {/* Compact control header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#070c1b] px-4 py-2.5">
        <div className="flex items-center gap-2 text-[13px] font-medium text-slate-200">
          <span
            className={`h-2 w-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`}
            aria-hidden="true"
          />
          <span className="font-semibold text-white">Live Runtime Capture</span>
          <span className="hidden sm:inline text-slate-400">
            · spawn_specialist + judge approval + forge_tool (3 scenes)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlayback}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? 'Pause animated runtime demo' : 'Play animated runtime demo'}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1 text-[12.5px] font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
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
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[12.5px] font-medium text-slate-300 hover:border-white/30 hover:text-white transition-colors cursor-pointer"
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
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          width={1600}
          height={920}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          aria-label="Animated terminal capture showing an AgentOS runtime spawning specialist agents via spawn_specialist, validating with EmergentAgentJudge, and forging a new tool mid-run."
          className="h-full w-full object-contain"
        >
          <source src="/img/blog/og/agentos-forge-demo.mp4" type="video/mp4" />
        </video>
      </div>
    </div>
  );
}
