import { describe, it, expect } from 'vitest';
import { buildPack, countLeaves, type TaggedItem } from './buildPack';
import type { Taxonomy } from '../content/types';

const taxonomy: Taxonomy = {
  areas: [
    {
      id: 'comp',
      label: { pt: 'Computação', en: 'Computing' },
      color: '#ea580c',
      subareas: [
        { id: 'prog', label: { pt: 'Programação', en: 'Programming' } },
        { id: 'ia', label: { pt: 'IA', en: 'AI' } },
      ],
    },
    {
      id: 'empty-area',
      label: { pt: 'Vazia', en: 'Empty' },
      subareas: [{ id: 'nada', label: { pt: 'Nada', en: 'Nothing' } }],
    },
  ],
};

const items: TaggedItem[] = [
  { id: 'p1', title: { pt: 'P1', en: 'P1' }, tags: ['prog'], kind: 'project' },
  { id: 'p2', title: { pt: 'P2', en: 'P2' }, tags: ['prog', 'ia'], kind: 'project' },
  { id: 'c1', title: { pt: 'C1', en: 'C1' }, tags: ['ia'], kind: 'certificate' },
  { id: 'orphan', title: { pt: 'O', en: 'O' }, tags: ['inexistente'], kind: 'publication' },
];

describe('buildPack', () => {
  const root = buildPack(taxonomy, items);

  it('builds root → area → subarea → leaf and prunes empty branches', () => {
    expect(root.type).toBe('root');
    // Only the populated area survives (empty-area pruned).
    expect(root.children).toHaveLength(1);
    expect(root.children![0].id).toBe('area:comp');
    const subs = root.children![0].children!;
    expect(subs.map((s) => s.id)).toEqual(['sub:prog', 'sub:ia']);
  });

  it('duplicates a multi-tag item as a leaf under each tag', () => {
    const prog = root.children![0].children!.find((s) => s.id === 'sub:prog')!;
    const ia = root.children![0].children!.find((s) => s.id === 'sub:ia')!;
    expect(prog.children!.map((l) => l.itemId).sort()).toEqual(['p1', 'p2']);
    expect(ia.children!.map((l) => l.itemId).sort()).toEqual(['c1', 'p2']);
    // p2 appears once under prog and once under ia (two distinct leaf ids).
    expect(prog.children!.find((l) => l.itemId === 'p2')!.id).toBe('prog::p2');
    expect(ia.children!.find((l) => l.itemId === 'p2')!.id).toBe('ia::p2');
  });

  it('drops items whose tags are not in the taxonomy', () => {
    const allLeafIds = JSON.stringify(root);
    expect(allLeafIds).not.toContain('orphan');
  });

  it('carries leaf kind for styling', () => {
    const ia = root.children![0].children!.find((s) => s.id === 'sub:ia')!;
    expect(ia.children!.find((l) => l.itemId === 'c1')!.type).toBe('certificate');
  });

  it('countLeaves counts every (tag,item) pair', () => {
    // p1(prog) + p2(prog) + p2(ia) + c1(ia) = 4
    expect(countLeaves(root)).toBe(4);
  });
});
