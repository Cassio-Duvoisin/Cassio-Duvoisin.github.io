import { describe, it, expect } from 'vitest';
import { groupPublications, PUBLICATION_ORDER } from './publications';
import type { Publication } from '../content/types';

function pub(id: string, type: Publication['type'], year?: number): Publication {
  return { id, title: { pt: id, en: id }, type, year, tags: [] };
}

describe('groupPublications', () => {
  it('returns nothing for an empty list', () => {
    expect(groupPublications([])).toEqual([]);
  });

  it('keeps a single genre as one group', () => {
    const groups = groupPublications([pub('a', 'article', 2024)]);
    expect(groups).toHaveLength(1);
    expect(groups[0].type).toBe('article');
    expect(groups[0].items.map((p) => p.id)).toEqual(['a']);
  });

  it('orders mixed genres by PUBLICATION_ORDER and drops empty groups', () => {
    const groups = groupPublications([
      pub('patent', 'patent', 2025),
      pub('book', 'book', 2023),
      pub('article', 'article', 2024),
    ]);
    expect(groups.map((g) => g.type)).toEqual(['article', 'book', 'patent']);
    // Patents come last: they are formal output, but not scientific publication.
    expect(PUBLICATION_ORDER.indexOf('patent')).toBe(PUBLICATION_ORDER.length - 1);
  });

  it('sorts newest first inside a group and puts undated entries last', () => {
    const groups = groupPublications([
      pub('old', 'article', 2019),
      pub('undated', 'article'),
      pub('new', 'article', 2025),
    ]);
    expect(groups[0].items.map((p) => p.id)).toEqual(['new', 'old', 'undated']);
  });

  it('does not mutate the input array', () => {
    const input = [pub('b', 'article', 2020), pub('a', 'article', 2024)];
    const before = input.map((p) => p.id);
    groupPublications(input);
    expect(input.map((p) => p.id)).toEqual(before);
  });
});
