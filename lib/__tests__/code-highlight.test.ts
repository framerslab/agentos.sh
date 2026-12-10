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

  it('highlights template literal interpolations, constructors, regexes, builtins, types, and operators in TypeScript', () => {
    const snippet = 'const msg: string = `spawned "${/* } */ event.agentName}" ok=${`nested ${event.approved}`}`;\nconst re = /\\//g;\nconsole.log(new CitationVerifier());';
    const tokens = tokenizeCode(snippet, 'typescript');
    expect(tokens.map((t) => t.value).join('')).toBe(snippet);
    const byKind = (kind: string) => tokens.filter((t) => t.kind === kind).map((t) => t.value);
    expect(byKind('builtin')).toContain('console');
    expect(byKind('type')).toEqual(expect.arrayContaining(['string', 'CitationVerifier']));
    expect(byKind('property')).toEqual(expect.arrayContaining(['agentName', 'approved']));
    expect(byKind('operator')).toContain('${');
    expect(byKind('comment')).toEqual(['/* } */']);
    expect(byKind('string')).toContain('/\\//g');
  });

  it('highlights bash commands, control keywords, heredocs, env vars, flags, and standalone numbers', () => {
    const snippet = "NODE_OPTIONS=\"--max-old-space-size=8192\" node ./dist/cli.js run \\\n  --reader gpt-4o \\\n  --embedder-model text-embedding-3-small \\\n  --seed 42 && pnpm build\nif true; then printf x; fi\ncat <<'EOF'\n# not a comment\nEOF";
    const tokens = tokenizeCode(snippet, 'bash');
    expect(tokens.map((t) => t.value).join('')).toBe(snippet);
    const byKind = (kind: string) => tokens.filter((t) => t.kind === kind).map((t) => t.value);
    expect(byKind('env')).toEqual(['NODE_OPTIONS']);
    expect(byKind('command')).toEqual(['node', 'pnpm', 'true', 'printf', 'cat']);
    expect(byKind('flag')).toEqual(['--reader', '--embedder-model', '--seed']);
    expect(byKind('number')).toEqual(['42']);
    expect(byKind('operator')).toContain('&&');
    expect(byKind('comment')).toEqual([]);
    expect(byKind('string')).toContain('# not a comment\n');
  });

  it('supports json5, yaml, sql, and python edge cases accurately', () => {
    const j5 = "{ // note\n  true: 0x10, agent: 'scout', enabled: true }";
    const j5Tokens = tokenizeCode(j5, 'json5');
    expect(j5Tokens.map((t) => t.value).join('')).toBe(j5);
    expect(j5Tokens.some((t) => t.kind === 'comment')).toBe(true);
    expect(j5Tokens.filter((t) => t.kind === 'property').map((t) => t.value)).toEqual(['true', 'agent', 'enabled']);
    expect(j5Tokens.filter((t) => t.kind === 'number').map((t) => t.value)).toEqual(['0x10']);

    const yaml = 'url: https://agentos.sh\n- https://frame.dev\nretries: 3 # note\n';
    const yamlTokens = tokenizeCode(yaml, 'yaml');
    expect(yamlTokens.map((t) => t.value).join('')).toBe(yaml);
    expect(yamlTokens.filter((t) => t.kind === 'property').map((t) => t.value)).toEqual(['url', 'retries']);
    expect(yamlTokens.filter((t) => t.kind === 'number').map((t) => t.value)).toEqual(['3']);
    expect(yamlTokens.filter((t) => t.kind === 'comment').map((t) => t.value)).toEqual(['# note']);

    const sql = "SELECT 'C:\\', 1 FROM memories WHERE score > 0.5;";
    const sqlTokens = tokenizeCode(sql, 'sql');
    expect(sqlTokens.map((t) => t.value).join('')).toBe(sql);
    expect(sqlTokens.filter((t) => t.kind === 'keyword').map((t) => t.value)).toEqual(['SELECT', 'FROM', 'WHERE']);
    expect(sqlTokens.filter((t) => t.kind === 'string').map((t) => t.value)).toEqual(["'C:\\'"]);
    expect(sqlTokens.filter((t) => t.kind === 'number').map((t) => t.value)).toEqual(['1', '0.5']);

    const py = '@decorator\ndef mul(a, b):\n  return a @b\n';
    const pyTokens = tokenizeCode(py, 'python');
    expect(pyTokens.map((t) => t.value).join('')).toBe(py);
    expect(pyTokens.filter((t) => t.kind === 'function').map((t) => t.value)).toEqual(['@decorator', 'mul']);

    const diff = '--- a/query.sql\n+++ b/query.sql\n@@ -1,2 +1,2 @@\n--- note\n+++added';
    const diffTokens = tokenizeCode(diff, 'diff');
    expect(diffTokens.map((t) => t.value).join('')).toBe(diff);
    expect(diffTokens.map((t) => t.kind)).toEqual(['function', 'function', 'keyword', 'builtin', 'string']);
  });

  it('handles bash here-strings, console prompts, JSX closing tags, optional chaining, and typed declarations', () => {
    const hereStr = '$ grep foo <<< "hello world"\necho done';
    const hereTokens = tokenizeCode(hereStr, 'console');
    expect(hereTokens.map((t) => t.value).join('')).toBe(hereStr);
    expect(hereTokens.filter((t) => t.kind === 'operator').map((t) => t.value)).toEqual(['<<<']);
    expect(hereTokens.filter((t) => t.kind === 'command').map((t) => t.value)).toEqual(['grep', 'echo']);

    const jsx = 'const el: Record<string, number> = event?.type;\nreturn <div><img alt={label} /><span>hi</span></div>;';
    const jsxTokens = tokenizeCode(jsx, 'tsx');
    expect(jsxTokens.map((t) => t.value).join('')).toBe(jsx);
    expect(jsxTokens.filter((t) => t.kind === 'string')).toEqual([]);
    expect(jsxTokens.filter((t) => t.kind === 'property').map((t) => t.value)).toEqual(['type']);
    expect(jsxTokens.filter((t) => t.kind === 'type').map((t) => t.value)).toEqual(['Record', 'string', 'number']);

    const arith = 'echo $((1 << 2))\necho done';
    const arithTokens = tokenizeCode(arith, 'bash');
    expect(arithTokens.map((t) => t.value).join('')).toBe(arith);
    expect(arithTokens.filter((t) => t.kind === 'command').map((t) => t.value)).toEqual(['echo', 'echo']);

    const yamlQuote = "greeting: it's fine # note\n";
    const yqTokens = tokenizeCode(yamlQuote, 'yaml');
    expect(yqTokens.map((t) => t.value).join('')).toBe(yamlQuote);
    expect(yqTokens.filter((t) => t.kind === 'comment').map((t) => t.value)).toEqual(['# note']);

    const sciSql = 'SELECT 1e3, 2.5e-4 FROM scores;';
    const sciTokens = tokenizeCode(sciSql, 'sql');
    expect(sciTokens.map((t) => t.value).join('')).toBe(sciSql);
    expect(sciTokens.filter((t) => t.kind === 'number').map((t) => t.value)).toEqual(['1e3', '2.5e-4']);

    const quotedEnv = 'API_URL="${BASE}/v1" echo "$TOKEN" \'literal $NO\' & node run.js';
    const qeTokens = tokenizeCode(quotedEnv, 'bash');
    expect(qeTokens.map((t) => t.value).join('')).toBe(quotedEnv);
    expect(qeTokens.filter((t) => t.kind === 'env').map((t) => t.value)).toEqual(['API_URL', '${BASE}', '$TOKEN']);
    expect(qeTokens.filter((t) => t.kind === 'command').map((t) => t.value)).toEqual(['echo', 'node']);
  });
});
