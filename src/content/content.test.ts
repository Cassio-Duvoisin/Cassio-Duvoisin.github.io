import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  localizedString,
  taxonomySchema,
  projectSchema,
  workSchema,
  publicationSchema,
  findDanglingTags,
  findDanglingWorkRefs,
} from './schema';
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

  it('has every referenced image present and within its size budget', async () => {
    const { projects } = await import('./index');
    const MAX_KB = { thumb: 80, media: 400 };
    let thumbTotalKb = 0;

    for (const cert of certificates) {
      if (!cert.thumb) continue;
      const path = join('public', cert.thumb);
      expect(existsSync(path), `missing thumbnail: ${path} — run npm run build:assets`).toBe(true);
      const kb = statSync(path).size / 1024;
      expect(kb, `${cert.thumb} is ${kb.toFixed(1)} KB`).toBeLessThan(MAX_KB.thumb);
      thumbTotalKb += kb;
    }
    // Aggregate budget: the certificate grid loads all of these.
    expect(thumbTotalKb, `thumbnails total ${thumbTotalKb.toFixed(1)} KB`).toBeLessThan(600);

    for (const project of projects) {
      for (const item of project.media) {
        const path = join('public', item.src);
        expect(existsSync(path), `missing media: ${path} — run npm run build:assets`).toBe(true);
        const kb = statSync(path).size / 1024;
        expect(kb, `${item.src} is ${kb.toFixed(1)} KB`).toBeLessThan(MAX_KB.media);
      }
    }
  });

  it('gives every certificate a thumbnail', () => {
    const missing = certificates.filter((c) => !c.thumb).map((c) => c.id);
    expect(missing, `certificates without a thumbnail: ${missing.join(', ')}`).toEqual([]);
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

  it('loads every collection, with the optional fields defaulted', async () => {
    const content = await import('./index');
    expect(content.works.length).toBeGreaterThan(0);
    expect(content.publications.length).toBeGreaterThan(0);
    expect(content.certificates.length).toBeGreaterThan(0);
    // `media` and `tags` default to [] rather than undefined, so the UI never guards.
    expect(content.projects.every((p) => Array.isArray(p.media))).toBe(true);
    expect(content.works.every((w) => Array.isArray(w.tags))).toBe(true);
    // Every publication got a genre, explicitly or by default.
    expect(content.publications.every((p) => typeof p.type === 'string')).toBe(true);
  });

  it('has every work document present and within its size budget', async () => {
    // Works are full academic documents (a 72-page thesis), so they get a budget of their
    // own — larger than a certificate, still small enough not to bloat the repo.
    const MAX_MB = 12;
    const { works } = await import('./index');
    for (const work of works) {
      if (work.file) {
        const path = join('public', work.file);
        expect(existsSync(path), `missing work file: ${path}`).toBe(true);
        const mb = statSync(path).size / 1_048_576;
        expect(mb, `${work.file} is ${mb.toFixed(1)} MB (> ${MAX_MB} MB)`).toBeLessThan(MAX_MB);
      } else {
        expect(work.url, `work ${work.id} has neither file nor url`).toBeTruthy();
      }
    }
  });

  it('links every publication workId to a work that can actually be read', async () => {
    const { works, publications } = await import('./index');
    const readable = new Set(works.filter((w) => w.file || w.url).map((w) => w.id));
    for (const pub of publications) {
      if (!pub.workId) continue;
      expect(readable.has(pub.workId), `publication ${pub.id} -> unreadable work`).toBe(true);
    }
  });

  it('rejects a work that has neither a local file nor an external url', () => {
    const base = {
      id: 'tcc',
      title: { pt: 'TCC', en: 'Thesis' },
      summary: { pt: 'resumo', en: 'summary' },
      type: 'tcc' as const,
    };
    expect(workSchema.safeParse(base).success).toBe(false);
    expect(workSchema.safeParse({ ...base, file: 'works/tcc.pdf' }).success).toBe(true);
    expect(workSchema.safeParse({ ...base, url: 'https://example.org/tcc' }).success).toBe(true);
  });

  it('names the offending work in the file-or-url error', () => {
    const result = workSchema.safeParse({
      id: 'relatorio-x',
      title: { pt: 'R', en: 'R' },
      summary: { pt: 'r', en: 'r' },
      type: 'report',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('relatorio-x');
    }
  });

  it('accepts every publication genre and rejects an unknown one', () => {
    const base = { id: 'p', title: { pt: 'T', en: 'T' } };
    for (const type of ['article', 'chapter', 'book', 'monograph', 'preprint', 'patent']) {
      expect(publicationSchema.safeParse({ ...base, type }).success, type).toBe(true);
    }
    expect(publicationSchema.safeParse({ ...base, type: 'tweet' }).success).toBe(false);
    // Genre defaults to article, and the abstract is optional.
    expect(publicationSchema.parse(base).type).toBe('article');
  });

  it('detects a publication pointing at a work that does not exist', () => {
    const dangling = findDanglingWorkRefs(
      ['tcc'],
      [{ id: 'pub-a', workId: 'tcc' }, { id: 'pub-b', workId: 'ghost' }, { id: 'pub-c' }],
    );
    expect(dangling).toEqual([{ publicationId: 'pub-b', workId: 'ghost' }]);
  });

  it('includes works in the tag integrity check', () => {
    const taxonomy = taxonomySchema.parse({
      areas: [
        {
          id: 'a',
          label: { pt: 'A', en: 'A' },
          subareas: [{ id: 'known', label: { pt: 'K', en: 'K' } }],
        },
      ],
    });
    const work = workSchema.parse({
      id: 'tcc',
      title: { pt: 'TCC', en: 'Thesis' },
      summary: { pt: 'resumo', en: 'summary' },
      type: 'tcc',
      file: 'works/tcc.pdf',
      tags: ['ghost'],
    });
    expect(findDanglingTags(taxonomy, [{ id: work.id, tags: work.tags }])).toEqual([
      { itemId: 'tcc', tag: 'ghost' },
    ]);
  });

  it('requires bilingual alt text on project media', () => {
    const base = {
      id: 'pcb',
      title: { pt: 'PCB', en: 'PCB' },
      description: { pt: 'd', en: 'd' },
      tags: [],
      source: 'manual' as const,
    };
    const withAlt = projectSchema.safeParse({
      ...base,
      media: [{ src: 'media/pcb.webp', alt: { pt: 'Placa', en: 'Board' } }],
    });
    expect(withAlt.success).toBe(true);
    const withoutAlt = projectSchema.safeParse({ ...base, media: [{ src: 'media/pcb.webp' }] });
    expect(withoutAlt.success).toBe(false);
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
