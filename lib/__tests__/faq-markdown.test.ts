import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, test } from 'vitest';
import { FaqMarkdown, stripFaqMarkdownForJsonLd } from '@/components/ui/FaqMarkdown';

describe('FaqMarkdown and theme-aware code/stack invariants', () => {
  test('renders Markdown links, inline code, bold text, bare URLs, mailto, and citations while rejecting unsafe schemes', () => {
    const html = renderToStaticMarkup(
      createElement(FaqMarkdown, {
        text: 'Install [`@framers/agentos`](https://www.npmjs.com/package/@framers/agentos), visit [Paracosm](https://paracosm.agentos.sh) or [Evals](/evals/), run `npx guards-md init --hooks`, read **8 mechanisms** (Ebbinghaus, 1885), write team@frame.dev, and ignore [bad](javascript:alert(1)), [data](data:text/html,hi), [proto](//evil.com), and [bs](/\\evil.com).',
        citationUrls: {
          '(Ebbinghaus, 1885)': 'https://psychclassics.yorku.ca/Ebbinghaus/index.htm',
        },
      }),
    );

    expect(html).toContain('href="https://www.npmjs.com/package/@framers/agentos"');
    expect(html).toContain('href="https://paracosm.agentos.sh"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('href="/evals/"');
    expect(html).toContain('<code');
    expect(html).toContain('npx guards-md init --hooks</code>');
    expect(html).toContain('<strong');
    expect(html).toContain('href="https://psychclassics.yorku.ca/Ebbinghaus/index.htm"');
    expect(html).toContain('href="mailto:team@frame.dev"');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:text');
    expect(html).not.toContain('//evil.com');
    expect(html).not.toContain('evil.com');
  });

  test('prefixes root-relative links for non-English locales, handles balanced URL parens and CJK bare URLs, and parses nested bold formatting', () => {
    const html = renderToStaticMarkup(
      createElement(FaqMarkdown, {
        locale: 'de',
        text: 'Siehe **alle [Evals](/evals/) und `gmi()`**, [Baddeley, 2000](https://doi.org/10.1016/S1364-6613(00)01538-2), [`items[0]`](/gmi/), (https://agentos.sh). 日本語 https://docs.agentos.sh。次の文。\n\nZweiter Absatz.',
      }),
    );

    expect(html).toContain('href="/de/evals/"');
    expect(html).toContain('href="/de/gmi/"');
    expect(html).toContain('href="https://doi.org/10.1016/S1364-6613(00)01538-2"');
    expect(html).toContain('href="https://agentos.sh"');
    expect(html).toContain('href="https://docs.agentos.sh"');
    expect(html).not.toContain('https://docs.agentos.sh。');
    expect(html).toContain('<strong');
    expect(html).toContain('>gmi()</code>');
    expect((html.match(/<p /g) ?? []).length).toBe(2);
  });

  test('strips inline Markdown cleanly for Schema.org FAQPage JSON-LD without corrupting glob asterisks or keeping unsafe URLs', () => {
    const plain = stripFaqMarkdownForJsonLd(
      '[Paracosm](https://paracosm.agentos.sh) matches `**/*.ts` and `**/*.tsx` on `@framers/agentos`. See **[Evals](/evals/)** or [DOI](https://doi.org/10.1016/S1364-6613(00)01538-2) and [bad](javascript:alert(1)).',
    );
    expect(plain).toBe(
      'Paracosm (https://paracosm.agentos.sh) matches **/*.ts and **/*.tsx on @framers/agentos. See Evals or DOI (https://doi.org/10.1016/S1364-6613(00)01538-2) and bad.',
    );
    expect(plain).not.toContain('javascript:');

    const adversarial = '[' + '`a` '.repeat(35) + 'unclosed and **' + '`b` '.repeat(35) + 'unclosed';
    const t0 = performance.now();
    stripFaqMarkdownForJsonLd(adversarial);
    renderToStaticMarkup(createElement(FaqMarkdown, { text: adversarial }));
    expect(performance.now() - t0).toBeLessThan(50);
  });

  test('DropIntoYourStackTabs includes LangChain and Anthropic SDK/CLI recipes, hash aliases, and theme-aware syntax-theme across code components', () => {
    const root = path.resolve(__dirname, '../..');
    const stackTabsSrc = readFileSync(
      path.join(root, 'components/anti-gaslighting/DropIntoYourStackTabs.tsx'),
      'utf8',
    );

    expect(stackTabsSrc).toContain("id: 'langchain'");
    expect(stackTabsSrc).toContain("id: 'anthropic'");
    expect(stackTabsSrc).toContain("id: 'langgraph'");
    expect(stackTabsSrc).toContain("claude: 'anthropic'");
    expect(stackTabsSrc).toContain("'claude-code': 'anthropic'");

    for (const rel of [
      'components/ui/CodeSnippet.tsx',
      'components/anti-gaslighting/DropIntoYourStackTabs.tsx',
      'components/markdown-renderer.tsx',
      'components/sections/live-run-demo-section.tsx',
    ]) {
      const src = readFileSync(path.join(root, rel), 'utf8');
      expect(src, `${rel} missing syntax-theme`).toContain('syntax-theme');
      expect(src, `${rel} still contains syntax-dark`).not.toContain('syntax-dark');
    }
  });
});
