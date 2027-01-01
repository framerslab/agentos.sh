import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, test } from 'vitest';
import { FaqMarkdown, stripFaqMarkdownForJsonLd } from '@/components/ui/FaqMarkdown';
import {
  resolveStackHashId,
  STACK_INTEGRATION_RECIPES,
} from '@/components/anti-gaslighting/DropIntoYourStackTabs';

describe('FaqMarkdown and theme-aware code/stack invariants', () => {
  test('renders Markdown links, inline code, bold text, bare URLs, mailto, and citations while rejecting unsafe schemes', () => {
    const html = renderToStaticMarkup(
      createElement(FaqMarkdown, {
        text: 'Install [`@framers/agentos`](https://www.npmjs.com/package/@framers/agentos), visit [Paracosm](https://paracosm.agentos.sh) or [Evals](/evals), run `npx guards-md init --hooks`, read **8 mechanisms** (Ebbinghaus, 1885), write team@frame.dev, and ignore [bad](javascript:alert(1)).',
        citationUrls: {
          '(Ebbinghaus, 1885)': 'https://psychclassics.yorku.ca/Ebbinghaus/index.htm',
        },
      }),
    );

    expect(html).toContain('href="https://www.npmjs.com/package/@framers/agentos"');
    expect(html).toContain('href="https://paracosm.agentos.sh"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('href="/evals"');
    expect(html).toContain('<code');
    expect(html).toContain('npx guards-md init --hooks</code>');
    expect(html).toContain('<strong');
    expect(html).toContain('href="https://psychclassics.yorku.ca/Ebbinghaus/index.htm"');
    expect(html).toContain('href="mailto:team@frame.dev"');
    expect(html).not.toContain('javascript:');
  });

  test('strips inline Markdown cleanly for Schema.org FAQPage JSON-LD', () => {
    const plain = stripFaqMarkdownForJsonLd(
      '[Paracosm](https://paracosm.agentos.sh) runs on `@framers/agentos` (`npm install @framers/agentos`). See [Evals](/evals) or **7 strategies**.',
    );
    expect(plain).toBe(
      'Paracosm (https://paracosm.agentos.sh) runs on @framers/agentos (npm install @framers/agentos). See Evals or 7 strategies.',
    );
    expect(plain).not.toMatch(/[`*\[\]]/);
  });

  test('DropIntoYourStackTabs includes LangChain and Anthropic SDK/CLI recipes and resolves hash aliases', () => {
    const ids = STACK_INTEGRATION_RECIPES.map((r) => r.id);
    expect(ids).toContain('langchain');
    expect(ids).toContain('anthropic');
    expect(ids).toContain('langgraph');
    expect(resolveStackHashId('langchain')).toBe('langchain');
    expect(resolveStackHashId('anthropic')).toBe('anthropic');
    expect(resolveStackHashId('claude')).toBe('anthropic');
    expect(resolveStackHashId('claude-code')).toBe('anthropic');
  });

  test('CodeSnippet and DropIntoYourStackTabs use theme-aware syntax-theme instead of hardcoded dark-only syntax-dark', () => {
    const root = path.resolve(__dirname, '../..');
    const codeSnippetSrc = readFileSync(
      path.join(root, 'components/ui/CodeSnippet.tsx'),
      'utf8',
    );
    const stackTabsSrc = readFileSync(
      path.join(root, 'components/anti-gaslighting/DropIntoYourStackTabs.tsx'),
      'utf8',
    );

    expect(codeSnippetSrc).toContain('syntax-theme');
    expect(codeSnippetSrc).not.toContain('syntax-dark');
    expect(stackTabsSrc).toContain('syntax-theme');
    expect(stackTabsSrc).not.toContain('syntax-dark');
  });
});
