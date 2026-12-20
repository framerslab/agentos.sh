import { describe, expect, test } from 'vitest';
import { blogPostHref } from '../blog-href';

describe('blogPostHref', () => {
  test('keeps existing localized links unchanged', () => {
    expect(blogPostHref('en', 'agentos-memory-sota-longmemeval')).toBe(
      '/en/blog/agentos-memory-sota-longmemeval'
    );
    expect(blogPostHref('fr', 'paracosm-launch')).toBe('/fr/blog/paracosm-launch');
  });

  test('keeps punctuation from a filename inside the post segment', () => {
    expect(blogPostHref('de', 'review #2')).toBe('/de/blog/review%20%232');
  });

  test.each(['', '.', '..'])('rejects an empty or relative segment %j', (slug) => {
    expect(() => blogPostHref('en', slug)).toThrow('Invalid blog slug');
  });
});
