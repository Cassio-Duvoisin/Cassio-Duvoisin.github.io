import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/** Every `npm run <script>` mentioned in docs must exist in package.json. */
describe('docs consistency', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf-8')) as {
    scripts: Record<string, string>;
  };
  const scriptNames = new Set(Object.keys(pkg.scripts));

  const docFiles = [
    'README.md',
    ...(existsSync('docs')
      ? readdirSync('docs')
          .filter((f) => f.endsWith('.md'))
          .map((f) => join('docs', f))
      : []),
  ];

  it('references only npm scripts that exist', () => {
    const missing: string[] = [];
    for (const file of docFiles) {
      const text = readFileSync(file, 'utf-8');
      for (const match of text.matchAll(/npm run ([a-z0-9:-]+)/g)) {
        const name = match[1];
        if (!scriptNames.has(name)) missing.push(`${file}: npm run ${name}`);
      }
    }
    expect(missing, missing.join('\n')).toEqual([]);
  });

  it('links to referenced content and doc files that exist', () => {
    for (const rel of [
      'content/taxonomy.json',
      'content/projects.json',
      'content/publications.json',
      'content/certificates.json',
      'content/profile.json',
      'public/certificates',
      'docs/content-authoring.md',
      'docs/certificates.md',
      'docs/lattes-refresh.md',
      'docs/deploy.md',
      'docs/lattes-mapping.md',
      'public/curriculo',
    ]) {
      expect(existsSync(rel), `missing ${rel}`).toBe(true);
    }
  });
});
