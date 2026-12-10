import { describe, it, expect } from 'vitest';
import { tokenizeCode } from '../code-highlight';

describe('tokenizeCode', () => {
  it('classifies TypeScript keywords, strings, comments, functions, properties, and numbers', () => {
    const snippet = `// Forge example\nconst count = 42;\nexport async function run() {\n  return agency({ name: 'alpha', retries: 3 });\n}`;
    const tokens = tokenizeCode(snippet);
    expect(tokens.map((t) => t.value).join('')).toBe(snippet);

    const byKind = (kind: string) => tokens.filter((t) => t.kind === kind).map((t) => t.value);
    expect(byKind('comment')).toEqual(['// Forge example']);
    expect(byKind('keyword')).toContain('const');
    expect(byKind('keyword')).toContain('async');
    expect(byKind('function')).toContain('agency');
    expect(byKind('property')).toContain('name');
    expect(byKind('string')).toEqual(["'alpha'"]);
    expect(byKind('number')).toEqual(['42', '3']);
  });

  it('handles template literals with escaped characters and preserves lossless text', () => {
    const snippet = 'const s = `hello \\`world\\``; /* block */';
    const tokens = tokenizeCode(snippet);
    expect(tokens.map((t) => t.value).join('')).toBe(snippet);
    expect(tokens.some((t) => t.kind === 'string' && t.value.includes('world'))).toBe(true);
    expect(tokens.some((t) => t.kind === 'comment' && t.value === '/* block */')).toBe(true);
  });

  it('supports shell comments and does not treat URLs as line comments', () => {
    const snippet = '# Install AgentOS\ncurl https://agentos.sh/llms.txt';
    const tokens = tokenizeCode(snippet, 'bash');
    expect(tokens.map((t) => t.value).join('')).toBe(snippet);
    expect(tokens.filter((t) => t.kind === 'comment').map((t) => t.value)).toEqual([
      '# Install AgentOS',
    ]);
  });

  it('handles Python floor division without mislabeling it as a comment', () => {
    const snippet = '# Math\ndef half(n):\n  return n // 2\n';
    const tokens = tokenizeCode(snippet, 'python');
    expect(tokens.map((t) => t.value).join('')).toBe(snippet);
    expect(tokens.filter((t) => t.kind === 'comment').map((t) => t.value)).toEqual(['# Math']);
    expect(tokens.filter((t) => t.kind === 'keyword').map((t) => t.value)).toEqual(['def', 'return']);
    expect(tokens.filter((t) => t.kind === 'number').map((t) => t.value)).toEqual(['2']);
  });

  it('classifies JSON object keys as properties and leaves plain text uncolored', () => {
    const jsonSnippet = '{"score": 85.6, "verified": true}';
    const jsonTokens = tokenizeCode(jsonSnippet, 'json');
    expect(jsonTokens.map((t) => t.value).join('')).toBe(jsonSnippet);
    expect(jsonTokens.filter((t) => t.kind === 'property').map((t) => t.value)).toEqual([
      '"score"',
      '"verified"',
    ]);
    expect(jsonTokens.filter((t) => t.kind === 'keyword').map((t) => t.value)).toEqual(['true']);

    const plainSnippet = 'return value from memory // not a JS comment';
    expect(tokenizeCode(plainSnippet, 'text')).toEqual([{ kind: 'plain', value: plainSnippet }]);
  });
});
