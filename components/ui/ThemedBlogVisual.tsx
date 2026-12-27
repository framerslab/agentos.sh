import type { CSSProperties, ImgHTMLAttributes } from 'react';

export interface ThemedSvgPair {
  kind: 'diagram' | 'blog-visual';
  lightSrc: string;
  darkSrc: string;
}

/**
 * Resolves paired opaque Light and Dark SVG paths for `/img/diagrams/*.svg`
 * and `/blog/visuals/*.svg`.
 *
 * - `/img/diagrams/<name>.svg` -> light: `<name>.svg`, dark: `<name>-dark.svg`
 * - `/blog/visuals/<name>.svg` -> light: `<name>-light.svg`, dark: `<name>.svg`
 */
export function resolveThemedSvgPair(src: string | undefined | null): ThemedSvgPair | null {
  if (!src) return null;
  const clean = String(src).trim();

  const diagMatch = /^(\/img\/diagrams\/.+?)(?:-dark)?\.svg(\?.*)?$/i.exec(clean);
  if (diagMatch) {
    const base = diagMatch[1];
    const query = diagMatch[2] ?? '';
    return {
      kind: 'diagram',
      lightSrc: `${base}.svg${query}`,
      darkSrc: `${base}-dark.svg${query}`,
    };
  }

  const visualMatch = /^(\/blog\/visuals\/.+?)(?:-(?:light|dark))?\.svg(\?.*)?$/i.exec(clean);
  if (visualMatch) {
    const base = visualMatch[1];
    const query = visualMatch[2] ?? '';
    return {
      kind: 'blog-visual',
      lightSrc: `${base}-light.svg${query}`,
      darkSrc: `${base}.svg${query}`,
    };
  }

  return null;
}

export interface ThemedBlogVisualProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  /** Canonical dark SVG path (e.g. `/blog/visuals/agentos-flagship-comparison.svg`). */
  src: string;
  /** Optional explicit light SVG override; auto-derived from `src` when omitted. */
  lightSrc?: string;
  alt: string;
  style?: CSSProperties;
  /** Enable click / Enter / Space full-screen DiagramZoom trigger wrapper (default true). */
  zoomable?: boolean;
  /** Optional localized accessible label for the zoom trigger; defaults to `alt`. */
  zoomAriaLabel?: string;
  /** Optional classes applied to the zoom trigger wrapper when `zoomable` is true. */
  wrapperClassName?: string;
}

/**
 * SSR-safe Light/Dark SVG switcher driven purely by Tailwind `dark:` (`html.dark`).
 *
 * Renders both opaque SVGs in static HTML (`block dark:hidden` for Light Mode and
 * `hidden dark:block` for Dark Mode) so first paint has zero hydration flash and
 * toggling `next-themes` switches visuals instantaneously.
 */
export function ThemedBlogVisual({
  src,
  lightSrc,
  alt,
  className = '',
  style,
  zoomable = true,
  zoomAriaLabel,
  wrapperClassName = '',
  ...imgProps
}: ThemedBlogVisualProps) {
  const pair = resolveThemedSvgPair(src);
  const resolvedLight = lightSrc ?? pair?.lightSrc;
  const resolvedDark = pair?.darkSrc ?? src;

  const content = !resolvedLight ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} style={style} {...imgProps} />
  ) : (
    <>
      <span className="contents dark:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedLight}
          alt={alt}
          data-theme-variant="light"
          className={`block ${className}`.trim()}
          style={style}
          {...imgProps}
        />
      </span>
      <span className="hidden dark:contents">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedDark}
          alt={alt}
          data-theme-variant="dark"
          className={`block ${className}`.trim()}
          style={style}
          {...imgProps}
        />
      </span>
    </>
  );

  if (!zoomable) {
    return content;
  }

  return (
    <span
      data-diagram-zoom-trigger=""
      role="button"
      tabIndex={0}
      aria-label={zoomAriaLabel ?? (alt || undefined)}
      className={`block cursor-zoom-in transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] rounded-lg ${wrapperClassName}`.trim()}
    >
      {content}
    </span>
  );
}
