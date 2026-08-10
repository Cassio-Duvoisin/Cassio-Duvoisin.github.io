import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { localizedString, taxonomySchema, projectSchema, findDanglingTags } from './schema';
import { certificates } from './index';

describe('content schema', () => {
  it('loads and validates all seed content without throwing', async () => {
    // Importing the loader runs schema validation + referential integrity on all seed files.
    const content = await import('./index');
    expect(content.projects.length).toBeGreaterThan(0);
    expect(content.taxonomy.areas.length).toBeGreaterThan(0);
    expect(content.profile.headline.pt).toBeTruthy();
    expect(content.profile.headline.en).toBeTruthy();
  });

  it('has every local certificate file present and under the size budget', () => {
    const MAX_MB = 10;
    for (const cert of certificates) {
      // A certificate must resolve to either a local file in public/ or an external url.
      if (cert.file) {
        const path = join('public', cert.file);
        expect(existsSync(path), `missing certificate file: ${path}`).toBe(true);
        const mb = statSync(path).size / 1_048_576;
        expect(mb, `${cert.file} is ${mb.toFixed(1)} MB (> ${MAX_MB} MB)`).toBeLessThan(MAX_MB);
      } else {
        expect(cert.url, `certificate ${cert.id} has neither file nor url`).toBeTruthy();
      }
    }
  });

  it('requires both pt and en on bilingual fields', () => {
    expect(localizedString.safeParse({ pt: 'olá', en: 'hi' }).success).toBe(true);
    expect(localizedString.safeParse({ pt: 'olá' }).success).toBe(false);
    expect(localizedString.safeParse({ pt: 'olá', en: '' }).success).toBe(false);
  });

  it('detects tags that do not exist in the taxonomy', () => {
    const taxonomy = taxonomySchema.parse({
      areas: [
        {
          id: 'a',
          label: { pt: 'A', en: 'A' },
          subareas: [{ id: 'known', label: { pt: 'K', en: 'K' } }],
        },
      ],
    });
    const dangling = findDanglingTags(taxonomy, [
      { id: 'item1', tags: ['known'] },
      { id: 'item2', tags: ['ghost'] },
    ]);
    expect(dangling).toEqual([{ itemId: 'item2', tag: 'ghost' }]);
  });

  it('rejects a project with an invalid source', () => {
    const bad = {
      id: 'x',
      title: { pt: 'X', en: 'X' },
      description: { pt: 'x', en: 'x' },
      tags: [],
      source: 'gitlab',
    };
    expect(projectSchema.safeParse(bad).success).toBe(false);
  });
});
