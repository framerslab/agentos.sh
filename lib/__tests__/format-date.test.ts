import { describe, it, expect } from 'vitest';
import {
  countMarkdownWords,
  createHeadingSlugger,
  estimateReadingTimeMinutes,
  formatUtcDate,
  slugifyHeading,
  stripAngleBracketTags,
} from '../format-date';

describe('formatUtcDate', () => {
  it('formats YYYY-MM-DD deterministically in UTC without off-by-one shift', () => {
    expect(formatUtcDate('2026-04-29', 'long')).toBe('April 29, 2026');
    expect(formatUtcDate('2026-04-29', 'short')).toBe('Apr 29, 2026');
    expect(formatUtcDate('2026-05-05', 'long')).toBe('May 5, 2026');
    expect(formatUtcDate('2026-04-24', 'short')).toBe('Apr 24, 2026');
  });

  it('handles empty or invalid inputs gracefully', () => {
    expect(formatUtcDate('')).toBe('');
    expect(formatUtcDate(undefined)).toBe('');
    expect(formatUtcDate(null)).toBe('');
    expect(formatUtcDate('not-a-date')).toBe('not-a-date');
  });

  it('accepts Date instances', () => {
    expect(formatUtcDate(new Date(Date.UTC(2026, 11, 10)), 'short')).toBe('Dec 10, 2026');
  });
});

describe('estimateReadingTimeMinutes', () => {
  it('returns at least 1 minute for empty or short copy', () => {
    expect(estimateReadingTimeMinutes('')).toBe(1);
    expect(estimateReadingTimeMinutes('Short intro paragraph.')).toBe(1);
  });

  it('scales proportionally with word count and accounts for fenced code', () => {
    const prose = 'agent '.repeat(440);
    expect(estimateReadingTimeMinutes(prose)).toBe(2);

    const withCode = prose + '\n```ts\n' + 'const x = 1;\n'.repeat(110) + '```\n';
    expect(estimateReadingTimeMinutes(withCode)).toBeGreaterThanOrEqual(3);
    expect(countMarkdownWords('')).toBe(0);
    expect(countMarkdownWords(prose)).toBe(440);
    expect(countMarkdownWords('long-term memory — five hyphen-joined words')).toBe(5);
    expect(countMarkdownWords('Use 1 < 2.\n\nKeep <em>reading</em>.')).toBe(5);
  });

  it('counts visual fence reader-facing text identically for compact vs pretty JSON and ignores non-visual fences', () => {
    const spec = {
      v: 1,
      type: 'journey',
      id: 'read-time-visual',
      title: 'Cutting query latency',
      alt: 'Timeline showing latency drop',
      steps: [
        { label: 'Found slow lookup', kind: 'bug', detail: 'Sequential reads stalled the loop.' },
        { label: 'Batched reads', kind: 'fix', detail: 'Single round trip cut p95.' },
      ],
    };
    const compactMd = `Intro paragraph.\n\n\`\`\`visual\n${JSON.stringify(spec)}\n\`\`\`\n`;
    const prettyMd = `Intro paragraph.\n\n\`\`\`chart\n${JSON.stringify(spec, null, 2)}\n\`\`\`\n`;
    expect(countMarkdownWords(compactMd)).toBe(countMarkdownWords(prettyMd));
    expect(estimateReadingTimeMinutes(compactMd)).toBe(estimateReadingTimeMinutes(prettyMd));

    // A hyphenated language like visual-basic is not treated as a declarative visual fence.
    const vbMd = '```visual-basic\nDim totalCount As Integer = 42\n```\n';
    expect(countMarkdownWords(vbMd)).toBeGreaterThan(0);
  });
});

describe('slugifyHeading and createHeadingSlugger', () => {
  it('produces consistent anchors across MarkdownRenderer and TableOfContents', () => {
    expect(slugifyHeading('Part 1: LongMemEval-S, with and without the reader router')).toBe(
      'part-1-longmemeval-s-with-and-without-the-reader-router',
    );
    expect(slugifyHeading('Using `spawn_specialist` in **agency()**')).toBe(
      'using-spawn_specialist-in-agency',
    );
    expect(slugifyHeading('The reuse economy: call_forged_tool')).toBe(
      'the-reuse-economy-call_forged_tool',
    );
    expect(slugifyHeading('<em>Adaptive</em> Intelligence')).toBe(
      'adaptive-intelligence',
    );
  });

  it('strips nested angle-bracket sequences cleanly', () => {
    expect(stripAngleBracketTags('Hello <scr<script>ipt>world')).toBe('Hello world');
  });

  it('deduplicates repeated headings deterministically', () => {
    const nextSlug = createHeadingSlugger();
    expect(nextSlug('Architecture')).toBe('architecture');
    expect(nextSlug('Benchmarks')).toBe('benchmarks');
    expect(nextSlug('Architecture')).toBe('architecture-2');
    expect(nextSlug('Architecture')).toBe('architecture-3');
  });
});
