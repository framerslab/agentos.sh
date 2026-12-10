'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, List } from 'lucide-react';
import { createHeadingSlugger, stripAngleBracketTags } from '@/lib/format-date';

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

/**
 * Parse markdown source for H2 + H3 headings, skipping fenced code blocks.
 * Uses `slugifyHeading` shared with `MarkdownRenderer` so anchors always resolve.
 */
function extractToc(markdown: string): TocItem[] {
  const items: TocItem[] = [];
  const nextSlug = createHeadingSlugger();
  const lines = markdown.split('\n');
  let inCodeFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;

    const level = match[1].length as 2 | 3;
    const text = stripAngleBracketTags(match[2])
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*`~]/g, '')
      .trim();
    const id = nextSlug(text);
    if (id) {
      items.push({ id, text, level });
    }
  }

  return items;
}

/**
 * Two placements:
 *   - `placement="sidebar"` (default): sticky right-rail TOC at lg+ breakpoints.
 *   - `placement="inline"`: compact collapsible `<details>` block on mobile/tablet (< lg)
 *     so readers reach the opening paragraphs immediately without scrolling past a long list.
 */
export function TableOfContents({
  content,
  articleTitle,
  placement = 'sidebar',
}: {
  content: string;
  articleTitle?: string;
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
                className="absolute bottom-0 -left-px top-0 w-[2px] rounded-full"
                style={{
                  background:
                    'linear-gradient(180deg, #22d3ee 0%, var(--color-accent-primary) 100%)',
                }}
              />
            )}
            <a
              href={`#${item.id}`}
              className={`block py-1.5 text-sm leading-snug transition-colors ${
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
      <details className="group my-7 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] lg:hidden">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-[var(--color-text-primary)] select-none">
          <span className="inline-flex items-center gap-2.5">
            <List className="h-4 w-4 text-[var(--color-accent-primary)]" aria-hidden="true" />
            On this page ({items.length})
          </span>
          <ChevronDown
            className="h-4 w-4 text-[var(--color-text-secondary)] transition-transform duration-200 group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <nav aria-label="Table of contents" className="px-5 pb-5 pt-1">
          {list}
        </nav>
      </details>
    );
  }

  return (
    <aside aria-label="Table of contents" className="hidden lg:block">
      <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
        <div className="mb-4 border-b border-[var(--color-border-subtle)] pb-4">
          <div
            aria-hidden="true"
            className="mb-3 h-[2px] w-10 rounded-full"
            style={{
              background: 'linear-gradient(90deg, #22d3ee, var(--color-accent-primary))',
            }}
          />
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
            On this page
          </h2>
          {articleTitle && (
            <p className="mt-1 line-clamp-2 text-sm text-[var(--color-text-muted)]">
              {articleTitle}
            </p>
          )}
        </div>
        {list}
      </div>
    </aside>
  );
}
