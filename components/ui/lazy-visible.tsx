'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { shouldRenderImmediately } from '@/lib/ui/lazy-visible-policy';

/**
 * Renders `fallback` (a skeleton) until the boundary nears the viewport, then
 * mounts `children`. Defers the children's JS chunk past hydration so heavy
 * below-fold sections (syntax highlighter, framer-motion) stay off the initial
 * critical path. SSR / no-IntersectionObserver renders children immediately so
 * the static export still contains the content for crawlers.
 */
export function LazyVisible({
  children,
  fallback,
  rootMargin = '200px',
}: {
  children: ReactNode;
  fallback: ReactNode;
  rootMargin?: string;
}) {
  // Always start with `false` on both SSR and the initial client hydration pass so the rendered
  // wrapper matches 1:1 and never triggers React hydration errors (#418/#422). All below-fold
  // callers already pass `dynamic(..., { ssr: false })` children whose SSR output is the fallback.
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (show) return;
    if (
      shouldRenderImmediately({
        hasWindow: typeof window !== 'undefined',
        hasIO: typeof IntersectionObserver !== 'undefined',
        saveData: false,
      })
    ) {
      setShow(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShow(true);
          obs.disconnect();
        }
      },
      { rootMargin }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [show, rootMargin]);

  if (show) return <>{children}</>;
  return <div ref={ref}>{fallback}</div>;
}
