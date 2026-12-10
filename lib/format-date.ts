/**
 * Deterministic UTC date formatting and reading-time utilities.
 *
 * All blog/guide frontmatter dates are ISO date strings (`YYYY-MM-DD`).
 * Passing them directly to `new Date(s).toLocaleDateString()` without an
 * explicit `timeZone: 'UTC'` shifts dates backward by one day for visitors
 * west of UTC (e.g. America/Los_Angeles), producing both wrong dates and
 * React hydration errors (#418 / #422 / #425) between the UTC static export
 * and client browsers.
 */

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
 * Estimates reading time in whole minutes for markdown content, stripping fenced
 * code blocks' punctuation noise while still counting prose and code tokens fairly.
 */
export function estimateReadingTimeMinutes(markdown: string, wordsPerMinute = 220): number {
  if (!markdown || !markdown.trim()) return 1;
  const plain = markdown
    .replace(/```[\s\S]*?```/g, (block) => {
      const words = block.replace(/```[^\n]*\n?/g, '').trim().split(/\s+/).filter(Boolean);
      // Code reads slower than prose but shorter lines; count ~half weight.
      return ' word'.repeat(Math.ceil(words.length * 0.5));
    })
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|~-]+/g, ' ');

  const wordCount = plain.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(wordCount / Math.max(1, wordsPerMinute)));
}

/**
 * Generates a URL-safe heading anchor slug matching MarkdownRenderer and TableOfContents.
 * Preserves literal underscores inside identifiers (e.g. `spawn_specialist`, `call_forged_tool`)
 * while stripping inline HTML tags and Markdown emphasis/code delimiters.
 */
export function slugifyHeading(text: string): string {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/[`*~]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '');
}
