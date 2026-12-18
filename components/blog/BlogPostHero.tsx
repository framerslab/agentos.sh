'use client';

import Image from 'next/image';
import type { Post } from '@/lib/markdown';
import { estimateReadingTimeMinutes, formatUtcDate } from '@/lib/format-date';

/**
 * Blog post hero. Three clean layout paths (zero text overlaid on text-baked images):
 *
 *   1. Benchmark / headline-number posts (`heroStat` + `heroLabel`):
 *      Animated neural-grid dark glass canvas with oversized tabular gradient figures
 *      and concise methodology summary beneath a hairline.
 *
 *   2. Real product screenshots / artwork (`post.image` not in `/img/blog/og/`):
 *      Clean, unoccluded 16:9 image in a bordered glass frame with optional `imageCaption`
 *      below — zero scrims or duplicate headings over the image.
 *
 *   3. Editorial / OG-only posts (no non-OG image):
 *      Compact, cohesive animated SVG signal header tailored to the post category,
 *      with flowing CSS neural paths and zero repeated `<h1>` text.
 */
interface BlogPostHeroProps {
  post: Post;
}

interface ParsedStat {
  value: string;
  label: string;
}

/**
 * Parse slash-separated headline stats (e.g. `heroStat: "85.6% / 70.2%"`) and pair
 * them with per-figure labels from `heroLabel` (e.g. `"on LongMemEval-S and -M"`).
 *
 * Parenthetical methodology notes are stripped here because they render separately
 * in the footer summary bar. The leading `"on "` preposition is removed for clean
 * standalone captions, and abbreviated dash-prefixed variants (`"-M"`) inherit the
 * shared benchmark prefix (`"LongMemEval"`) from the first figure so every stat
 * reads cleanly on its own (e.g. `"LongMemEval-S"` and `"LongMemEval-M"`).
 */
function parseStats(heroStat: string, heroLabel: string): ParsedStat[] {
  const values = heroStat
    .split('/')
    .map((v) => v.trim())
    .filter(Boolean);
  if (values.length <= 1) {
    return [{ value: heroStat.trim(), label: heroLabel.trim() }];
  }
  const cleanLabel = heroLabel.replace(/\([^)]*\)/g, '').trim();
  const labelParts = cleanLabel.split(/\s+and\s+/i);
  if (labelParts.length === values.length) {
    const firstPrefixMatch = labelParts[0].match(/^(?:on\s+)?(.+?)-([A-Za-z0-9]+)$/i);
    return values.map((value, i) => {
      let part = labelParts[i].replace(/^on\s+/i, '').trim();
      if (i > 0 && part.startsWith('-') && firstPrefixMatch) {
        part = `${firstPrefixMatch[1]}${part}`;
      }
      return { value, label: part };
    });
  }
  return values.map((value) => ({ value, label: '' }));
}

function extractSummaryNote(heroLabel: string, fallback?: string): string {
  const paren = heroLabel.match(/\(([^)]+)\)/);
  if (paren) return paren[1].trim();
  return fallback || heroLabel.trim();
}

function NeuralGridBackdrop({ variant = 'benchmark' }: { variant?: 'benchmark' | 'editorial' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 960 320"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
    >
      <defs>
        <pattern
          id={`blog-grid-${variant}`}
          width="48"
          height="48"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 48 0 L 0 0 0 48"
            fill="none"
            stroke="rgba(148, 163, 184, 0.08)"
            strokeWidth="1"
          />
        </pattern>
        <linearGradient id={`blog-signal-${variant}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.15" />
          <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#d946ef" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <rect width="960" height="320" fill={`url(#blog-grid-${variant})`} />

      {/* Subtle architectural circuit traces */}
      <g fill="none" stroke="rgba(139, 92, 246, 0.22)" strokeWidth="1.25">
        <path d="M 40 260 C 180 260, 220 110, 380 110 S 590 220, 740 160 T 930 90" />
        <path d="M 80 70 C 240 70, 310 215, 480 215 S 710 85, 900 185" />
        <path d="M 160 300 C 310 240, 420 155, 580 155 S 780 245, 940 230" />
      </g>

      {/* GPU-animated signal pulses traveling along the circuit */}
      <g fill="none" stroke={`url(#blog-signal-${variant})`} strokeWidth="2.2" strokeLinecap="round">
        <path
          d="M 40 260 C 180 260, 220 110, 380 110 S 590 220, 740 160 T 930 90"
          className="animate-hero-signal"
        />
        <path
          d="M 80 70 C 240 70, 310 215, 480 215 S 710 85, 900 185"
          className="animate-hero-signal"
          style={{ animationDelay: '-2.2s', animationDuration: '6.8s' }}
        />
      </g>

      {/* Breathing cognitive nodes */}
      {[
        { cx: 380, cy: 110, fill: '#22d3ee', delay: '0s' },
        { cx: 580, cy: 155, fill: '#a855f7', delay: '1.1s' },
        { cx: 740, cy: 160, fill: '#d946ef', delay: '2.2s' },
        { cx: 480, cy: 215, fill: '#38bdf8', delay: '0.6s' },
        { cx: 220, cy: 150, fill: '#8b5cf6', delay: '1.7s' },
      ].map((node, i) => (
        <g key={i} className="animate-hero-node" style={{ animationDelay: node.delay }}>
          <circle cx={node.cx} cy={node.cy} r="10" fill={node.fill} fillOpacity="0.16" />
          <circle cx={node.cx} cy={node.cy} r="3.5" fill={node.fill} />
        </g>
      ))}
    </svg>
  );
}

export function BlogPostHero({ post }: BlogPostHeroProps) {
  if (post.hideHero === true) {
    return null;
  }

  const heroStat = post.heroStat as string | undefined;
  const heroLabel = post.heroLabel as string | undefined;
  const heroBrand = (post.heroBrand as string | undefined) || 'AgentOS';
  const imageCaption = post.imageCaption as string | undefined;
  const isRealArtwork = Boolean(post.image && !post.image.startsWith('/img/blog/og/'));
  const formattedDate = formatUtcDate(post.date, 'long');
  const readMinutes = estimateReadingTimeMinutes(post.content || '');

  // Path 1: Benchmark / headline-number posts render live animated neural-grid stat card
  // (takes precedence over generated `/img/blog/og/` social cards so figures are razor-sharp).
  if (heroStat && heroLabel && !isRealArtwork) {
    const stats = parseStats(heroStat, heroLabel);
    const summary = extractSummaryNote(
      heroLabel,
      post.benchmarkBadge || 'Reproducible open-source benchmark',
    );

    return (
      <section
        aria-label="Benchmark headline results"
        className="relative my-8 overflow-hidden rounded-2xl border border-violet-500/25 bg-[hsl(232,36%,8%)] text-white shadow-[0_24px_60px_-24px_rgba(124,58,237,0.35)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-35 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(34,211,238,0.45), transparent 65%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full opacity-35 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(168,85,247,0.48), transparent 65%)',
          }}
        />
        <NeuralGridBackdrop variant="benchmark" />

        <div className="relative z-10 px-6 py-7 sm:px-10 sm:py-9">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Image
                src="/logos/agentos-icon.svg"
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 shrink-0"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-white/95">{heroBrand}</span>
              {post.category && (
                <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-0.5 text-sm font-medium text-cyan-200">
                  {post.category}
                </span>
              )}
            </div>
            <span className="text-sm font-medium text-slate-300 tabular-nums">
              {readMinutes} min read
            </span>
          </div>

          <div
            className={`grid items-end gap-6 ${
              stats.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 sm:gap-10'
            }`}
          >
            {stats.map((stat, idx) => (
              <div key={idx} className="min-w-0">
                <div
                  className="bg-clip-text text-5xl font-extrabold leading-none tracking-tight text-transparent tabular-nums sm:text-6xl lg:text-[4.75rem]"
                  style={{
                    backgroundImage:
                      idx === 0
                        ? 'linear-gradient(135deg, #67e8f9 0%, #c084fc 55%, #f0abfc 100%)'
                        : 'linear-gradient(135deg, #a78bfa 0%, #38bdf8 100%)',
                  }}
                >
                  {stat.value}
                </div>
                {stat.label && (
                  <p className="mt-2.5 text-base font-medium text-slate-200">{stat.label}</p>
                )}
              </div>
            ))}
          </div>

          {summary && (
            <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-sm text-slate-300">
              <span>{summary}</span>
              {formattedDate && <span className="tabular-nums text-slate-400">{formattedDate}</span>}
            </div>
          )}
        </div>
      </section>
    );
  }

  // Path 2: Real product screenshot or original editorial artwork (unoccluded, no overlaid text).
  if (isRealArtwork && post.image) {
    return (
      <figure className="my-8">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[var(--color-border-primary)] bg-[hsl(232,36%,8%)] shadow-lg">
          <Image
            src={post.image}
            alt={imageCaption || post.title}
            fill
            priority
            sizes="(min-width: 1024px) 768px, 100vw"
            className="object-cover"
          />
        </div>
        {imageCaption && (
          <figcaption className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {imageCaption}
          </figcaption>
        )}
      </figure>
    );
  }

  // Path 3: Cohesive animated editorial banner (never duplicates the `<h1>` title right below it).
  return (
    <section
      aria-label="Article visual banner"
      className="relative my-8 overflow-hidden rounded-2xl border border-violet-500/25 bg-[hsl(232,36%,8%)] text-white shadow-[0_20px_50px_-24px_rgba(124,58,237,0.3)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-35 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(34,211,238,0.45), transparent 65%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full opacity-35 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(168,85,247,0.45), transparent 65%)',
        }}
      />
      <NeuralGridBackdrop variant="editorial" />

      <div className="relative z-10 flex min-h-[150px] flex-col justify-between gap-6 px-6 py-6 sm:min-h-[176px] sm:px-9 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Image
              src="/logos/agentos-icon.svg"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 shrink-0"
              aria-hidden="true"
            />
            <span className="text-base font-semibold tracking-tight text-white">{heroBrand}</span>
          </div>
          {post.category && (
            <span className="rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 text-sm font-medium text-violet-200">
              {post.category}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm text-slate-300">
          <span className="font-medium text-slate-200">
            {post.author ? `By ${post.author}` : 'AgentOS Engineering'}
          </span>
          <div className="flex items-center gap-3 tabular-nums text-slate-300">
            {formattedDate && <span>{formattedDate}</span>}
            <span aria-hidden="true">·</span>
            <span>{readMinutes} min read</span>
          </div>
        </div>
      </div>
    </section>
  );
}
