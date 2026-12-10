'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Play, ExternalLink } from 'lucide-react';

interface DemoVideo {
  id: string;
  title: string;
  description: string;
  youtubeId: string;
}

function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=1`;
}

function getYouTubePosterUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

function getDemoVideos(t: ReturnType<typeof useTranslations>): DemoVideo[] {
  return [
    {
      id: 'agent-loop',
      title: t('videos.agentLoop.title'),
      description: t('videos.agentLoop.description'),
      youtubeId: 'Iz0Kcz1vqcw',
    },
    {
      id: 'multi-agent',
      title: t('videos.multiAgent.title'),
      description: t('videos.multiAgent.description'),
      youtubeId: 'LUhlNjOoRFY',
    },
    {
      id: 'graph-pipeline',
      title: t('videos.graphPipeline.title'),
      description: t('videos.graphPipeline.description'),
      youtubeId: 'bQ71bOLiVIc',
    },
    {
      id: 'tool-forge',
      title: t('videos.toolForge.title'),
      description: t('videos.toolForge.description'),
      youtubeId: 'sfccCkIRDpk',
    },
  ];
}

/**
 * Click-to-play facade YouTube player.
 * Eliminates automatic third-party YouTube iframe JavaScript on scroll (big
 * Core Web Vitals win) and prevents empty dark boxes when YouTube is slow or
 * blocked by privacy extensions.
 */
export function DemoVideoPlayer() {
  const t = useTranslations('videoDemo');
  const DEMO_VIDEOS = getDemoVideos(t);

  const [activeIndex, setActiveIndex] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const activeVideo = DEMO_VIDEOS[activeIndex];
  const isPlaying = playingId === activeVideo.youtubeId;

  useEffect(() => {
    if (isPlaying && iframeRef.current) {
      iframeRef.current.focus();
    }
  }, [isPlaying, activeVideo.youtubeId]);

  const selectVideo = (index: number) => {
    setActiveIndex(index);
    setPlayingId(null);
  };

  const goToPrevious = () => {
    selectVideo((activeIndex - 1 + DEMO_VIDEOS.length) % DEMO_VIDEOS.length);
  };

  const goToNext = () => {
    selectVideo((activeIndex + 1) % DEMO_VIDEOS.length);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <div
        id={`video-panel-${activeVideo.id}`}
        role="tabpanel"
        className="relative aspect-video overflow-hidden rounded-2xl border border-[var(--color-border-primary)] bg-[#0b0d17] shadow-2xl shadow-black/30"
      >
        {isPlaying ? (
          <iframe
            ref={iframeRef}
            key={activeVideo.youtubeId}
            tabIndex={-1}
            src={getYouTubeEmbedUrl(activeVideo.youtubeId)}
            title={activeVideo.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlayingId(activeVideo.youtubeId)}
            aria-label={`Play demo video: ${activeVideo.title}`}
            className="group relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0c0e1c] via-[#13112b] to-[#0a0c16] p-6 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)]"
          >
            {/* Poster image (gracefully falls back to dark gradient if network blocks ytimg) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getYouTubePosterUrl(activeVideo.youtubeId)}
              alt=""
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 block bg-gradient-to-t from-[#060609]/95 via-[#060609]/55 to-[#060609]/40"
            />
            <span className="relative z-10 mb-5 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full border border-white/25 bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-xl shadow-violet-500/35 transition-transform duration-200 group-hover:scale-105">
              <Play className="ml-1 h-7 w-7 sm:h-8 sm:w-8 fill-current" aria-hidden="true" />
            </span>
            <span className="relative z-10 block max-w-xl text-xl sm:text-2xl font-bold text-white">
              {activeVideo.title}
            </span>
            <span className="relative z-10 mt-2 block max-w-xl text-sm sm:text-base text-slate-200">
              {activeVideo.description}
            </span>
          </button>
        )}
      </div>

      {/* Selector row: wraps cleanly on mobile without horizontal overflow */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={goToPrevious}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]"
          aria-label="Previous demo video"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <div
          className="flex flex-wrap items-center justify-center gap-2"
          role="tablist"
          aria-label="Demo video selection"
        >
          {DEMO_VIDEOS.map((video, index) => (
            <button
              key={video.id}
              type="button"
              onClick={() => selectVideo(index)}
              role="tab"
              aria-selected={index === activeIndex}
              aria-controls={`video-panel-${video.id}`}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                index === activeIndex
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-500/25'
                  : 'border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {video.title}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={goToNext}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-primary)]"
          aria-label="Next demo video"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 text-center">
        <a
          href={`https://www.youtube.com/watch?v=${activeVideo.youtubeId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-link)] hover:underline"
        >
          <span>Watch on YouTube</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export default DemoVideoPlayer;
