import { describe, it, expect } from 'vitest';
import { extractToc } from '../toc';

describe('extractToc', () => {
  it('returns an empty list when markdown has no H2 or H3 headings', () => {
    expect(extractToc('')).toEqual([]);
    expect(extractToc('# Page Title\n\nIntro paragraph only.\n\n#### Deep detail')).toEqual([]);
  });

  it('extracts H2 and H3 headings in order with consistent slug IDs', () => {
    const md = [
      '# Title ignored',
      '## Architecture Overview',
      'Body text.',
      '### Using `spawn_specialist` with [AgentOS](https://agentos.sh)',
      '#### H4 ignored',
      '## <em>Benchmark</em> Results',
    ].join('\n');

    expect(extractToc(md)).toEqual([
      { id: 'architecture-overview', text: 'Architecture Overview', level: 2 },
      {
        id: 'using-spawn_specialist-with-agentos',
        text: 'Using spawn_specialist with AgentOS',
        level: 3,
      },
      { id: 'benchmark-results', text: 'Benchmark Results', level: 2 },
    ]);
  });

  it('skips headings inside fenced code blocks', () => {
    const md = [
      '## Setup',
      '```markdown',
      '## Not a real heading',
      '### Also inside code fence',
      '```',
      '   ```ts',
      '## Indented fence heading',
      '   ```',
      '## Verification',
    ].join('\n');

    expect(extractToc(md)).toEqual([
      { id: 'setup', text: 'Setup', level: 2 },
      { id: 'verification', text: 'Verification', level: 2 },
    ]);
  });

  it('deduplicates repeated headings and skips headings that produce empty slugs', () => {
    const md = [
      '## Architecture',
      '### Details',
      '## Architecture',
      '## ***',
      '### Architecture',
    ].join('\r\n');

    expect(extractToc(md)).toEqual([
      { id: 'architecture', text: 'Architecture', level: 2 },
      { id: 'details', text: 'Details', level: 3 },
      { id: 'architecture-2', text: 'Architecture', level: 2 },
      { id: 'architecture-3', text: 'Architecture', level: 3 },
    ]);
  });
});
