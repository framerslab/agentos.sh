'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Copy, Check, X, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import {
  createContext,
  isValidElement,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import { useLocale } from 'next-intl';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { localizeMarkdownHref } from '@/lib/seo/blog-href';
import { splitTokensByLine, TOKEN_CLASSES, tokenizeCode } from '@/lib/code-highlight';
import { createHeadingSlugger, slugifyHeading } from '@/lib/format-date';
import { extractDocumentHeadingIds } from '@/lib/toc';
import {
  createVisualAnchorAllocator,
  isVisualFenceClassName,
  parseBlogVisual,
} from '@/lib/blog-visual';
import { DynamicBlogVisual } from '@/components/blog/DynamicBlogVisual';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';
import { resolveThemedSvgPair } from '@/components/ui/ThemedBlogVisual';

const LazyMermaidDiagram = dynamic(
  () => import('@/components/ui/mermaid-diagram'),
  { ssr: false },
);

const ListKindContext = createContext<'ul' | 'ol'>('ul');

function extractPlainText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractPlainText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return '';
}

interface MarkdownRendererProps {
  content: string;
  fullWidth?: boolean;
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 6;
const ZOOM_STEP = 1.25;

function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

/**
 * Full-feature image lightbox with zoom controls, pan, keyboard shortcuts,
 * and a dimmed dismissable backdrop.
 *
 * Controls:
 *  - toolbar buttons: zoom out, percent (click to reset), zoom in, fit-to-screen, close
 *  - mouse wheel:    zoom in/out (centered on image)
 *  - click + drag:   pan (only enabled while zoomed in)
 *  - double click:   toggle 1x ↔ 2x at the click point
 *  - keyboard:       Esc closes, + / = zooms in, - / _ zooms out, 0 resets
 *  - backdrop click: closes
 *  - body scroll is locked while the lightbox is open
 *
 * Accessibility:
 *  - role="dialog" aria-modal="true" with aria-label from alt text
 *  - every control button has an aria-label
 *  - keyboard-driven zoom + close, no mouse required
 *  - the wrapping <span> in the article is itself keyboard-focusable
 *    (handled in the img component override below)
 */
function ImageLightbox({
  src,
  lightSrc,
  darkSrc,
  alt,
  onClose,
}: {
  src: string;
  lightSrc?: string;
  darkSrc?: string;
  alt: string;
  onClose: () => void;
}) {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const activeSrc = isLight && lightSrc ? lightSrc : (darkSrc ?? src);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const reset = useCallback(() => {
    setScale(1);
    setPos({ x: 0, y: 0 });
  }, []);

  const zoomBy = useCallback((factor: number) => {
    setScale((prev) => {
      const next = clamp(prev * factor, ZOOM_MIN, ZOOM_MAX);
      // When zooming back out to 1x or below, recenter the image so it
      // doesn't sit awkwardly off-axis after the user has been panning.
      if (next <= 1) setPos({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const zoomIn = useCallback(() => zoomBy(ZOOM_STEP), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / ZOOM_STEP), [zoomBy]);

  // Keyboard + body-scroll lock.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, zoomIn, zoomOut, reset]);

  // Wheel-to-zoom on the dialog surface.
  const onWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      // preventDefault won't fire here under React's passive listener,
      // but the body-scroll lock means there's nothing else to scroll.
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      zoomBy(factor);
    },
    [zoomBy],
  );

  // Drag-to-pan. Only enabled when zoomed in (scale > 1) so a single
  // click on a 1x image just closes the lightbox via the backdrop.
  const onPointerDown = (e: ReactPointerEvent<HTMLImageElement>) => {
    if (scale <= 1) return;
    e.preventDefault();
    e.stopPropagation();
    dragStart.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLImageElement>) => {
    if (!dragStart.current) return;
    setPos({
      x: dragStart.current.px + (e.clientX - dragStart.current.x),
      y: dragStart.current.py + (e.clientY - dragStart.current.y),
    });
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLImageElement>) => {
    if (dragStart.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* pointer was already released — ignore */
      }
    }
    dragStart.current = null;
    setDragging(false);
  };

  // Double-click toggles 1x ↔ 2x. Stop propagation so the backdrop's
  // single-click-to-close handler doesn't fire after the second click.
  const onDoubleClick = (e: React.MouseEvent<HTMLImageElement>) => {
    e.stopPropagation();
    setScale((prev) => (prev > 1 ? 1 : 2));
    if (scale > 1) setPos({ x: 0, y: 0 });
  };

  const cursor = scale > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in';
  const imgTransform = `translate(${pos.x}px, ${pos.y}px) scale(${scale})`;

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || 'Image preview'}
      onClick={onClose}
      onWheel={onWheel}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/65 dark:bg-black/85 backdrop-blur-sm p-4 sm:p-8 animate-in fade-in duration-150 select-none overflow-hidden"
    >
      {/* Close button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close image preview (Esc)"
        title="Close (Esc)"
        className="absolute top-4 right-4 z-10 flex items-center justify-center w-11 h-11 rounded-full border border-slate-300/80 bg-white/95 text-slate-900 hover:bg-white hover:border-slate-400 dark:border-white/15 dark:bg-black/60 dark:text-white dark:hover:bg-black/80 dark:hover:border-white/30 backdrop-blur-md shadow-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:focus-visible:ring-white/80"
      >
        <X className="w-5 h-5" strokeWidth={2.25} />
      </button>

      {/* Zoom toolbar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 rounded-2xl border border-slate-300/80 bg-white/95 dark:border-white/15 dark:bg-black/65 px-2 py-1.5 backdrop-blur-md shadow-2xl"
      >
        <button
          type="button"
          onClick={zoomOut}
          disabled={scale <= ZOOM_MIN + 0.001}
          aria-label="Zoom out (-)"
          title="Zoom out (-)"
          className="flex items-center justify-center w-10 h-10 rounded-xl text-slate-900 hover:bg-slate-900/10 dark:text-white dark:hover:bg-white/15 disabled:opacity-30 disabled:cursor-not-allowed transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:focus-visible:ring-white/80"
        >
          <ZoomOut className="w-5 h-5" strokeWidth={2.25} />
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label={`Zoom level ${Math.round(scale * 100)} percent, click to reset to 100 percent`}
          title="Click to reset (0)"
          className="flex items-center justify-center min-w-[4rem] h-10 px-3 rounded-xl text-slate-900 hover:bg-slate-900/10 dark:text-white dark:hover:bg-white/15 transition text-sm font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:focus-visible:ring-white/80"
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          onClick={zoomIn}
          disabled={scale >= ZOOM_MAX - 0.001}
          aria-label="Zoom in (+)"
          title="Zoom in (+)"
          className="flex items-center justify-center w-10 h-10 rounded-xl text-slate-900 hover:bg-slate-900/10 dark:text-white dark:hover:bg-white/15 disabled:opacity-30 disabled:cursor-not-allowed transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:focus-visible:ring-white/80"
        >
          <ZoomIn className="w-5 h-5" strokeWidth={2.25} />
        </button>
        <span aria-hidden className="mx-1 h-6 w-px bg-slate-300 dark:bg-white/20" />
        <button
          type="button"
          onClick={reset}
          aria-label="Fit image to screen"
          title="Fit to screen (0)"
          className="flex items-center justify-center w-10 h-10 rounded-xl text-slate-900 hover:bg-slate-900/10 dark:text-white dark:hover:bg-white/15 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:focus-visible:ring-white/80"
        >
          <Maximize2 className="w-5 h-5" strokeWidth={2.25} />
        </button>
      </div>

      {/* Image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={activeSrc}
        alt={alt}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={onDoubleClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        draggable={false}
        style={{
          transform: imgTransform,
          cursor,
          transition: dragging ? 'none' : 'transform 0.15s ease',
          touchAction: 'none',
          willChange: 'transform',
          maxWidth: '100%',
          maxHeight: '90vh',
        }}
        className={`object-contain rounded-xl shadow-2xl ${
          lightSrc ? 'bg-[#F8FAFC] dark:bg-[#0B0F19] ring-1 ring-slate-300/80 dark:ring-white/15' : ''
        }`.trim()}
      />

      {/* Caption (alt text) */}
      {alt ? (
        <p
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 max-w-[90vw] sm:max-w-[70vw] text-center text-sm text-slate-900 bg-white/95 border border-slate-300/80 dark:border-white/15 dark:text-white/90 dark:bg-black/65 px-4 py-2 rounded-lg backdrop-blur-sm shadow-md"
        >
          {alt}
        </p>
      ) : null}

      {/* Keyboard-shortcut hint, top-left so it doesn't compete with
          the bottom toolbar. Permanently faded so it documents the
          shortcuts without competing for attention. */}
      <p
        aria-hidden
        className="pointer-events-none absolute top-4 left-4 text-[11px] text-white/45 select-none hidden sm:block"
      >
        Esc close · scroll zoom · drag pan · double-click toggle · 0 reset · +/− zoom
      </p>
    </div>,
    document.body,
  );
}

const CodeBlock = memo(function CodeBlock({
  language,
  children,
}: {
  language: string;
  children: string;
}) {
  const { copied, copy } = useCopyToClipboard();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Default to dark during SSR and first hydration pass so static export HTML
  // never mismatches the default dark theme on hydration.
  const isDark = mounted ? resolvedTheme !== 'light' : true;
  const displayLang = language && language !== 'text' ? language : 'code';

  const lines = useMemo(
    () => splitTokensByLine(tokenizeCode(children, language || 'text')),
    [children, language],
  );
  const showLineNumbers = lines.length > 5;

  const copyCode = useCallback(() => {
    copy(children);
  }, [children, copy]);

  return (
    <div
      className={`not-prose my-7 overflow-hidden rounded-xl border border-[var(--color-border-primary)] shadow-sm ${
        isDark ? 'syntax-dark bg-[#0b0f1d]' : 'syntax-light bg-[#f8fafc]'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-3 border-b px-4 py-2 ${
          isDark
            ? 'border-white/10 bg-[#11172b] text-slate-200'
            : 'border-slate-200 bg-slate-100 text-slate-800'
        }`}
      >
        <span className="font-mono text-sm font-semibold uppercase tracking-wider">
          {displayLang}
        </span>
        <button
          type="button"
          onClick={copyCode}
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1 text-sm font-semibold transition-colors ${
            isDark
              ? 'border-white/15 bg-white/5 text-slate-100 hover:border-cyan-400/50 hover:text-white'
              : 'border-slate-300 bg-white text-slate-800 hover:border-violet-500 hover:text-violet-700'
          }`}
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check
                className={`h-3.5 w-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}
                aria-hidden="true"
              />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto px-5 py-4">
        <pre className="!m-0 !border-0 !bg-transparent !p-0 !shadow-none !rounded-none font-mono text-[14px] leading-[1.65] whitespace-pre">
          <code className="!bg-transparent !p-0 !border-0">
            {lines.map((lineTokens, lineIdx) => (
              <span
                key={lineIdx}
                data-line={showLineNumbers ? String(lineIdx + 1) : undefined}
                className={showLineNumbers ? 'code-line-num' : undefined}
              >
                {lineTokens.map((tok, tokIdx) => (
                  <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                    {tok.value}
                  </span>
                ))}
                {lineIdx < lines.length - 1 ? '\n' : null}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
});

function ListItem({
  children,
  ...props
}: React.LiHTMLAttributes<HTMLLIElement>) {
  const listKind = useContext(ListKindContext);
  if (listKind === 'ol') {
    return (
      <li
        {...props}
        className="text-[1.0625rem] sm:text-[1.125rem] leading-[1.78] text-[var(--color-text-secondary)] pl-1"
      >
        {children}
      </li>
    );
  }
  return (
    <li
      {...props}
      className="relative pl-7 text-[1.0625rem] sm:text-[1.125rem] leading-[1.78] text-[var(--color-text-secondary)] marker:hidden"
    >
      <span
        aria-hidden="true"
        className="absolute left-1 top-[0.72em] block h-2 w-2 rounded-full"
        style={{
          background:
            'linear-gradient(135deg, #22d3ee 0%, var(--color-accent-primary) 100%)',
          boxShadow: '0 0 8px rgba(34, 211, 238, 0.45)',
        }}
      />
      {children}
    </li>
  );
}

export function MarkdownRenderer({ content, fullWidth = false }: MarkdownRendererProps) {
  const locale = useLocale();
  const [zoomed, setZoomed] = useState<{
    src: string;
    lightSrc?: string;
    darkSrc?: string;
    alt: string;
  } | null>(null);
  const nextSlug = createHeadingSlugger();
  const reservedHeadingIds = useMemo(() => extractDocumentHeadingIds(content), [content]);
  const allocateVisualAnchor = createVisualAnchorAllocator(reservedHeadingIds);

  const openZoom = useCallback(
    (src: string, alt: string, lightSrc?: string, darkSrc?: string) => {
      setZoomed({ src, lightSrc, darkSrc, alt });
    },
    [],
  );

  const closeZoom = useCallback(() => {
    setZoomed(null);
  }, []);

  return (
    <>
    <article className={`agentos-prose prose prose-lg dark:prose-invert ${fullWidth ? 'max-w-none' : 'max-w-[72ch]'}
      prose-headings:text-[var(--color-text-primary)] prose-headings:font-bold prose-headings:[text-wrap:balance]
      prose-h1:text-3xl prose-h1:mb-6 prose-h1:mt-10
      prose-h2:text-[1.625rem] sm:prose-h2:text-[1.875rem] prose-h2:mb-5 prose-h2:mt-14 prose-h2:pb-3 prose-h2:border-b prose-h2:border-[var(--color-border-subtle)] prose-h2:tracking-tight prose-h2:leading-tight
      prose-h3:text-xl sm:prose-h3:text-[1.35rem] prose-h3:mb-3 prose-h3:mt-9 prose-h3:tracking-tight
      prose-h4:text-lg prose-h4:mb-2 prose-h4:mt-6
      prose-p:text-[1.0625rem] sm:prose-p:text-[1.125rem] prose-p:text-[var(--color-text-secondary)] prose-p:leading-[1.8] prose-p:my-5 prose-p:[text-wrap:pretty]
      prose-a:text-[var(--color-text-link)] prose-a:font-medium prose-a:underline prose-a:decoration-violet-500/45 dark:prose-a:decoration-cyan-400/45 prose-a:decoration-2 prose-a:underline-offset-[3px] hover:prose-a:decoration-current hover:prose-a:text-[var(--color-accent-hover)]
      prose-strong:text-[var(--color-text-primary)] prose-strong:font-semibold
      prose-code:text-[var(--color-text-link)] prose-code:bg-[var(--color-background-tertiary)] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-[0.88em] prose-code:font-medium prose-code:break-words prose-code:[overflow-wrap:anywhere] prose-code:before:content-none prose-code:after:content-none
      prose-pre:bg-transparent prose-pre:p-0 prose-pre:my-0
      prose-ul:text-[var(--color-text-secondary)] prose-ul:list-none prose-ul:pl-0 prose-ul:my-6
      prose-ol:text-[var(--color-text-secondary)] prose-ol:list-decimal prose-ol:pl-6 prose-ol:my-6
      prose-li:text-[var(--color-text-secondary)] prose-li:my-2 prose-li:leading-[1.78]
      prose-blockquote:border-l-[3px] prose-blockquote:border-[var(--color-accent-primary)] prose-blockquote:bg-[var(--color-background-secondary)] prose-blockquote:py-4 prose-blockquote:px-6 prose-blockquote:my-7 prose-blockquote:rounded-r-xl prose-blockquote:not-italic prose-blockquote:text-[var(--color-text-primary)]
      [&_blockquote_p:first-of-type]:before:content-none [&_blockquote_p:last-of-type]:after:content-none
      prose-table:border-collapse prose-table:w-full prose-table:my-0
      prose-thead:bg-[var(--color-background-secondary)]
      prose-th:text-[var(--color-text-primary)] prose-th:font-semibold prose-th:px-4 prose-th:py-3 prose-th:border-b prose-th:border-[var(--color-border-primary)] prose-th:text-left prose-th:text-sm
      prose-td:px-4 prose-td:py-3 prose-td:border-b prose-td:border-[var(--color-border-subtle)] prose-td:text-[var(--color-text-secondary)] prose-td:text-sm sm:prose-td:text-[15px]
      prose-tr:even:bg-slate-900/[0.025] dark:prose-tr:even:bg-white/[0.025]
      prose-hr:border-[var(--color-border-subtle)] prose-hr:my-12
      prose-img:rounded-xl prose-img:shadow-lg
    `}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          // Fenced code blocks render inside <CodeBlock> which already emits its own <pre>.
          // Unwrapping react-markdown's outer <pre> prevents invalid <pre><div><pre> nesting.
          pre({ children }) {
            return <>{children}</>;
          },
          code({ node: _node, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !String(children).includes('\n');

            if (isInline) {
              return (
                <code
                  className={`${className || ''} break-words [overflow-wrap:anywhere]`.trim()}
                  {...props}
                >
                  {children}
                </code>
              );
            }

            if (isVisualFenceClassName(className)) {
              const raw = String(children).replace(/\n$/, '');
              const parsed = parseBlogVisual(raw);
              const anchorId = parsed.ok
                ? allocateVisualAnchor(
                    parsed.spec.id,
                    parsed.spec.type === 'journey' ? parsed.spec.steps.length : 0,
                  )
                : undefined;
              return <DynamicBlogVisual raw={raw} anchorId={anchorId} />;
            }

            if (match?.[1]?.toLowerCase() === 'mermaid') {
              return <LazyMermaidDiagram diagram={String(children).replace(/\n$/, '')} />;
            }

            return (
              <CodeBlock language={match?.[1] || 'text'}>
                {String(children).replace(/\n$/, '')}
              </CodeBlock>
            );
          },
          table({ node: _node, children, ...props }) {
            return (
              <HorizontalScrollStrip
                ariaLabel="Data table"
                className="my-8 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] shadow-sm"
                scrollClassName="table-scroll-wrap rounded-xl"
              >
                <table className="w-full min-w-[480px] border-collapse tabular-nums" {...props}>
                  {children}
                </table>
              </HorizontalScrollStrip>
            );
          },
          a({ node: _node, href, children, ...props }) {
            const isExternal = href?.startsWith('http');
            const resolvedHref = isExternal ? href : localizeMarkdownHref(href, locale);
            return (
              <a
                href={resolvedHref}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                {...props}
              >
                {children}
              </a>
            );
          },
          h1({ node: _node, children, ...props }) {
            const id = slugifyHeading(extractPlainText(children));
            return <h1 id={id} {...props}>{children}</h1>;
          },
          h2({ node: _node, children, ...props }) {
            const id = nextSlug(extractPlainText(children));
            return <h2 id={id} {...props}>{children}</h2>;
          },
          h3({ node: _node, children, ...props }) {
            const id = nextSlug(extractPlainText(children));
            return <h3 id={id} {...props}>{children}</h3>;
          },
          ul({ node: _node, children, ...props }) {
            return (
              <ListKindContext.Provider value="ul">
                <ul {...props} className="my-6 list-none space-y-2.5 pl-0">
                  {children}
                </ul>
              </ListKindContext.Provider>
            );
          },
          ol({ node: _node, children, ...props }) {
            return (
              <ListKindContext.Provider value="ol">
                <ol {...props} className="my-6 list-decimal space-y-2.5 pl-6">
                  {children}
                </ol>
              </ListKindContext.Provider>
            );
          },
          li({ node: _node, children, ...props }) {
            return <ListItem {...props}>{children}</ListItem>;
          },
          // Click any image in the markdown body to pop it out into a
          // full-screen lightbox. We keep the image rendering 1:1 so
          // existing inline styles (width, border-radius, margin) flow
          // through; the wrapping span only adds keyboard focus +
          // cursor-zoom-in affordance.
          img({ node: _node, src, alt, style, className, ...props }) {
            if (!src) {
              return <img src={src} alt={alt} style={style} className={className} {...props} />;
            }

            const themedPair = resolveThemedSvgPair(String(src));

            // /img/diagrams/*.svg files render paired opaque Light (<name>.svg) +
            // Dark (<name>-dark.svg) variants wrapped in [data-diagram-zoom-trigger]
            // so the global DiagramZoom modal clones the visible theme's SVG on
            // an html.dark-matched surface.
            if (themedPair?.kind === 'diagram') {
              return (
                <span
                  data-diagram-zoom-trigger=""
                  role="button"
                  tabIndex={0}
                  aria-label={alt || undefined}
                  style={{ display: 'block', cursor: 'zoom-in' }}
                  className="hover:opacity-95 transition-opacity"
                >
                  <span className="contents dark:hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                    <img
                      src={themedPair.lightSrc}
                      alt={alt}
                      data-theme-variant="light"
                      style={style}
                      className={`block ${className ?? ''}`.trim()}
                      {...props}
                    />
                  </span>
                  <span className="hidden dark:contents">
                    {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                    <img
                      src={themedPair.darkSrc}
                      alt={alt}
                      data-theme-variant="dark"
                      style={style}
                      className={`block ${className ?? ''}`.trim()}
                      {...props}
                    />
                  </span>
                </span>
              );
            }

            if (String(src).includes('/img/diagrams/')) {
              return <img src={src} alt={alt} style={style} className={className} {...props} />;
            }

            const handleOpen = () =>
              themedPair?.kind === 'blog-visual'
                ? openZoom(
                    themedPair.darkSrc,
                    String(alt ?? ''),
                    themedPair.lightSrc,
                    themedPair.darkSrc,
                  )
                : openZoom(String(src), String(alt ?? ''));
            const handleKey = (e: KeyboardEvent<HTMLSpanElement>) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpen();
              }
            };
            const wrapStyle: CSSProperties = {
              display: 'block',
              cursor: 'zoom-in',
            };
            return (
              <span
                role="button"
                tabIndex={0}
                onClick={handleOpen}
                onKeyDown={handleKey}
                aria-label={alt || undefined}
                style={wrapStyle}
                className="hover:opacity-95 transition-opacity"
              >
                {themedPair?.kind === 'blog-visual' ? (
                  <>
                    <span className="contents dark:hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                      <img
                        src={themedPair.lightSrc}
                        alt={alt}
                        data-theme-variant="light"
                        style={style}
                        className={className}
                        {...props}
                      />
                    </span>
                    <span className="hidden dark:contents">
                      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                      <img
                        src={themedPair.darkSrc}
                        alt={alt}
                        data-theme-variant="dark"
                        style={style}
                        className={className}
                        {...props}
                      />
                    </span>
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
                  <img src={src} alt={alt} style={style} className={className} {...props} />
                )}
              </span>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </article>
    {zoomed ? (
      <ImageLightbox
        src={zoomed.src}
        lightSrc={zoomed.lightSrc}
        darkSrc={zoomed.darkSrc}
        alt={zoomed.alt}
        onClose={closeZoom}
      />
    ) : null}
    </>
  );
}
