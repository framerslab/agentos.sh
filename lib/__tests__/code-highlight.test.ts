import { describe, it, expect } from 'vitest';
import { tokenizeCode } from '../code-highlight';

describe('tokenizeCode', () => {
  it('classifies TypeScript keywords, strings, comments, properties, functions, and numbers', () => {
    const snippet = `import { agency } from '@framers/agentos';\n// comment\nconst x = run({ maxRounds: 4 });`;
    const tokens = tokenizeCode(snippet);

    expect(tokens.map((t) => t.value).join('')).toBe(snippet);
    expect(tokens.find((t) => t.value === 'import')?.kind).toBe('keyword');
    expect(tokens.find((t) => t.value === "'@framers/agentos'")?.kind).toBe('string');
    expect(tokens.find((t) => t.value === '// comment')?.kind).toBe('comment');
    expect(tokens.find((t) => t.value === 'run')?.kind).toBe('function');
    expect(tokens.find((t) => t.value === 'maxRounds')?.kind).toBe('property');
    expect(tokens.find((t) => t.value === '4')?.kind).toBe('number');
  });

  it('handles template literals and escaped quotes without losing characters', () => {
    const snippet = 'const s = `hi ${name}`;\nconst q = \'it\\\'s ok\';';
    const tokens = tokenizeCode(snippet);
    expect(tokens.map((t) => t.value).join('')).toBe(snippet);
    expect(tokens.filter((t) => t.kind === 'string').length).toBe(2);
  });
});
