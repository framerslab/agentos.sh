/**
 * Deterministic UTC date formatting, reading-time estimation, and heading anchor helpers.
 *
 * All blog/guide frontmatter dates are ISO date strings (`YYYY-MM-DD`).
 * Passing them directly to `new Date(s).toLocaleDateString()` without an
 * explicit `timeZone: 'UTC'` shifts dates backward by one day for visitors
 * west of UTC (e.g. America/Los_Angeles), producing both wrong dates and
 * React hydration errors (#418 / #422 / #425) between the UTC static export
 * and client browsers.
 */

import { extractVisualReadableText } from './blog-visual';

const VISUAL_FENCE_RE =
  /(^|\r?\n)[ \t]*```[ \t]*(?:visual|chart)[ \t]*\r?\n([\s\S]*?)```[ \t]*(?=\r?\n|$)/gi;

function replaceVisualFencesWithReadableText(markdown: string): string {
  return markdown.replace(VISUAL_FENCE_RE, (_match, lead: string, body: string) => {
    const readable = extractVisualReadableText(body);
    return `${lead}${readable ? ` ${readable} ` : ' '}`;
  });
}

export type DateFormatStyle = 'short' | 'long';

/**
 * Formats an ISO date string (`YYYY-MM-DD` or full ISO timestamp) deterministically
 * in UTC so SSR static HTML and client hydration match in every timezone.
 */
export function formatUtcDate(
  input: string | Date | undefined | null,
  style: DateFormatStyle = 'long',
  locale = 'en-US',
): string {
  if (!input) return '';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return typeof input === 'string' ? input : '';

  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: style === 'short' ? 'short' : 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Counts actual readable words in a markdown article (unweighted, keeping
 * hyphenated words intact and preserving math comparisons like `p < 0.05`)
 * for Schema.org `BlogPosting.wordCount`.
 */
export function countMarkdownWords(markdown: string): number {
  if (!markdown || !markdown.trim()) return 0;
  const plain = replaceVisualFencesWithReadableText(markdown)
    .replace(/```[^\n]*\n?([\s\S]*?)```/g, ' $1 ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<\/?[A-Za-z][A-Za-z0-9-]*(?:\s[^<>\n]*)?\/?>/g, ' ')
    .replace(/[#>*_`|~]+/g, ' ')
    .replace(/(?:^|\s)[-–—]+(?=\s|$)/g, ' ');

  return plain
    .trim()
    .split(/\s+/)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/**
 * Estimates reading time in whole minutes for markdown content, replacing
 * declarative visual fences with their reader-facing copy and stripping fenced
 * code blocks' punctuation noise while weighting code tokens at half prose speed.
 */
export function estimateReadingTimeMinutes(markdown: string, wordsPerMinute = 220): number {
  if (!markdown || !markdown.trim()) return 1;
  const weighted = replaceVisualFencesWithReadableText(markdown)
    .replace(/```[\s\S]*?```/g, (block) => {
      const words = block.replace(/```[^\n]*\n?/g, '').trim().split(/\s+/).filter(Boolean);
      return ' word'.repeat(Math.ceil(words.length * 0.5));
    })
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|~-]+/g, ' ');

  const wordCount = weighted.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(wordCount / Math.max(1, wordsPerMinute)));
}

/**
 * Linear-time angle-bracket tag stripper for deriving plain display labels and
 * anchor IDs from Markdown headings that contain inline HTML (e.g. `<em>...</em>`).
 * Uses a single-pass character scan rather than regex replacement so nested or
 * malformed angle brackets leave no residual tag delimiters.
 */
export function stripAngleBracketTags(input: string): string {
  let out = '';
  let depth = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '<') {
      depth += 1;
    } else if (ch === '>') {
      if (depth > 0) depth -= 1;
    } else if (depth === 0) {
      out += ch;
    }
  }
  return out;
}

/**
 * Generates a URL-safe heading anchor slug matching MarkdownRenderer and TableOfContents.
 * Preserves literal underscores inside identifiers (e.g. `spawn_specialist`, `call_forged_tool`)
 * while stripping inline HTML tags and Markdown emphasis/code delimiters.
 */
export function slugifyHeading(text: string): string {
  return stripAngleBracketTags(text)
    .replace(/[`*~]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '');
}

/**
 * Creates a per-document deduplicating heading slugger so repeated headings in
 * the same article (e.g. three `### Architecture` sections) receive unique,
 * stable IDs (`architecture`, `architecture-2`, `architecture-3`) identically in
 * both `TableOfContents` and `MarkdownRenderer`.
 */
export function createHeadingSlugger(): (text: string) => string {
  const counts = new Map<string, number>();
  return (text: string) => {
    const base = slugifyHeading(text);
    if (!base) return '';
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };
}
