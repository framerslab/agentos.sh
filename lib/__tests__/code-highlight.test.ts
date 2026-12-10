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
});
