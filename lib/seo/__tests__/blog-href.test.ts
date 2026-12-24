import { describe, expect, test } from 'vitest';
import { blogPostHref, localizeMarkdownHref } from '../blog-href';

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

describe('localizeMarkdownHref', () => {
  test('keeps bare internal paths on default English locale', () => {
    expect(localizeMarkdownHref('/blog/open-anti-gaslighting-benchmark-ai-agents/', 'en')).toBe(
      '/blog/open-anti-gaslighting-benchmark-ai-agents/'
    );
    expect(localizeMarkdownHref('/evals/#guardrail', 'en')).toBe('/evals/#guardrail');
  });

  test('prefixes root-relative internal routes on non-English locales', () => {
    expect(localizeMarkdownHref('/blog/open-anti-gaslighting-benchmark-ai-agents/', 'fr')).toBe(
      '/fr/blog/open-anti-gaslighting-benchmark-ai-agents/'
    );
    expect(localizeMarkdownHref('/evals/#sizing', 'de')).toBe('/de/evals/#sizing');
    expect(localizeMarkdownHref('/anti-gaslighting/', 'ja')).toBe('/ja/anti-gaslighting/');
    expect(localizeMarkdownHref('/en/blog/paracosm-launch/', 'es')).toBe(
      '/es/blog/paracosm-launch/'
    );
  });

  test('leaves external URLs, anchors, static assets, and already-localized links untouched', () => {
    expect(localizeMarkdownHref('https://frame.dev/blog/foo', 'fr')).toBe(
      'https://frame.dev/blog/foo'
    );
    expect(localizeMarkdownHref('#methodology', 'fr')).toBe('#methodology');
    expect(localizeMarkdownHref('/blog/visuals/persona-paraphrase-gap.svg', 'fr')).toBe(
      '/blog/visuals/persona-paraphrase-gap.svg'
    );
    expect(localizeMarkdownHref('/img/blog/og/open-anti-gaslighting-benchmark-ai-agents.png', 'fr')).toBe(
      '/img/blog/og/open-anti-gaslighting-benchmark-ai-agents.png'
    );
    expect(localizeMarkdownHref('/fr/evals/', 'fr')).toBe('/fr/evals/');
  });
});
