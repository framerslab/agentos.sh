import { createHeadingSlugger, stripAngleBracketTags } from '@/lib/format-date';

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

/**
 * Parse markdown source for H2 and H3 headings while skipping fenced code blocks.
 * Uses `createHeadingSlugger` shared with `MarkdownRenderer` so anchors always match.
 */
export function extractToc(markdown: string): TocItem[] {
  const items: TocItem[] = [];
  const nextSlug = createHeadingSlugger();
  const lines = markdown.split(/\r?\n/);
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
