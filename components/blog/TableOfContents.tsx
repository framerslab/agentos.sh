'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, List } from 'lucide-react';
import { extractToc, type TocItem } from '@/lib/toc';

export { extractToc };
export type { TocItem };

/**
 * Two placements:
 *   - `placement="sidebar"` (default): sticky right-rail TOC at lg+ breakpoints.
 *   - `placement="inline"`: compact collapsible `<details>` block on mobile/tablet (< lg)
 *     so readers reach the opening paragraphs immediately without scrolling past a long list.
 */
export function TableOfContents({
  content,
  placement = 'sidebar',
}: {
  content: string;
  placement?: 'sidebar' | 'inline';
}) {
  const items = useMemo(() => extractToc(content), [content]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (items.length === 0) return;

    const headingElements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (headingElements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target.id);

        if (intersecting.length > 0) {
          const ordered = items
            .map((item) => item.id)
            .filter((id) => intersecting.includes(id));
          if (ordered.length > 0) setActiveId(ordered[0]);
        }
      },
      { rootMargin: '-84px 0px -68% 0px', threshold: [0, 1] },
    );

    for (const el of headingElements) observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  const list = (
    <ul className="space-y-0.5 border-l border-[var(--color-border-subtle)]">
      {items.map((item) => {
        const isActive = activeId === item.id;
        return (
          <li key={item.id} className="relative">
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 -left-px top-0 w-[2px] bg-current"
              />
            )}
            <a
              href={`#${item.id}`}
              aria-current={isActive ? 'location' : undefined}
              className={`flex min-h-11 items-center py-2 text-base leading-snug transition-colors focus-visible:outline-offset-[-2px] lg:min-h-0 lg:py-1.5 lg:text-[15px] ${
                item.level === 3 ? 'pl-7' : 'pl-4'
              } ${
                isActive
                  ? 'font-semibold text-[var(--color-text-link)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-link)]'
              }`}
            >
              {item.text}
            </a>
          </li>
        );
      })}
    </ul>
  );

  if (placement === 'inline') {
    return (
      <details className="group my-5 border-y border-[var(--color-border-primary)] lg:hidden">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 py-3 text-base font-semibold text-[var(--color-text-primary)] select-none">
          <span className="inline-flex items-center gap-2.5">
            <List className="h-4 w-4 text-[var(--color-accent-primary)]" aria-hidden="true" />
            On this page ({items.length})
          </span>
          <ChevronDown
            className="h-4 w-4 text-[var(--color-text-secondary)] transition-transform duration-200 group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <nav aria-label="Table of contents" className="pb-4">
          {list}
        </nav>
      </details>
    );
  }

  return (
    <aside aria-label="Table of contents" className="hidden lg:block">
      <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
        <div className="mb-4 border-b border-[var(--color-border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            On this page
          </h2>
        </div>
        {list}
      </div>
    </aside>
  );
}
