import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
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
      'content/works.json',
      'docs/curriculo.md',
      'docs/media.md',
    ]) {
      expect(existsSync(rel), `missing ${rel}`).toBe(true);
    }
  });

  it('ships both CV versions within the size budget', () => {
    // Built locally by `npm run build:cv` and committed: the CI has no XeLaTeX.
    const MAX_MB = 2;
    for (const rel of ['public/curriculo/curriculo-pt.pdf', 'public/curriculo/curriculo-en.pdf']) {
      expect(existsSync(rel), `missing ${rel} — run npm run build:cv`).toBe(true);
      const mb = statSync(rel).size / 1_048_576;
      expect(mb, `${rel} is ${mb.toFixed(2)} MB`).toBeLessThan(MAX_MB);
    }
  });
});
