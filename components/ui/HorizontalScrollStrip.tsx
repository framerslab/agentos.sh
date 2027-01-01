'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface HorizontalScrollStripProps {
  children: ReactNode;
  ariaLabel: string;
  scrollLeftLabel?: string;
  scrollRightLabel?: string;
  className?: string;
  scrollClassName?: string;
  stepPx?: number;
  hideScrollbar?: boolean;
}

/**
 * Horizontally scrollable strip with clickable Left/Right carousel arrows
 * placed in dedicated non-overlapping side columns whenever content overflows
 * horizontally, plus keyboard ArrowLeft/ArrowRight stepping when focused.
 */
export function HorizontalScrollStrip({
  children,
  ariaLabel,
  scrollLeftLabel,
  scrollRightLabel,
  className = '',
  scrollClassName = '',
  stepPx = 280,
  hideScrollbar = false,
}: HorizontalScrollStripProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateScrollState();
    setHydrated(true);

    const onScroll = () => updateScrollState();
    const detailsEl = el.closest('details');
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    detailsEl?.addEventListener('toggle', onScroll);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollState);
      observer.observe(el);
      if (el.firstElementChild) {
        observer.observe(el.firstElementChild);
      }
    }

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      detailsEl?.removeEventListener('toggle', onScroll);
      observer?.disconnect();
    };
  }, [updateScrollState]);

  const scrollByDirection = useCallback(
    (direction: -1 | 1) => {
      const el = scrollerRef.current;
      if (!el) return;
      const reduced =
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      el.scrollBy({ left: direction * stepPx, behavior: reduced ? 'auto' : 'smooth' });
    },
    [stepPx],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollByDirection(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        scrollByDirection(1);
      }
    },
    [scrollByDirection],
  );

  const hasOverflow = canScrollLeft || canScrollRight;

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {hasOverflow && (
        <button
          type="button"
          onClick={() => scrollByDirection(-1)}
          disabled={!canScrollLeft}
          aria-label={scrollLeftLabel ?? `Scroll ${ariaLabel} left`}
          className="inline-flex h-11 w-10 min-h-[44px] shrink-0 items-center justify-center rounded-md border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-text-primary)] disabled:opacity-35 disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      <div
        ref={scrollerRef}
        tabIndex={0}
        role="region"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        className={`min-w-0 flex-1 overflow-x-auto ${hideScrollbar && hydrated ? '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ' : ''}focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] ${scrollClassName}`}
      >
        {children}
      </div>

      {hasOverflow && (
        <button
          type="button"
          onClick={() => scrollByDirection(1)}
          disabled={!canScrollRight}
          aria-label={scrollRightLabel ?? `Scroll ${ariaLabel} right`}
          className="inline-flex h-11 w-10 min-h-[44px] shrink-0 items-center justify-center rounded-md border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-text-primary)] disabled:opacity-35 disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
