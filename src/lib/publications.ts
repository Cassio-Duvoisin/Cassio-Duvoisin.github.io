import type { Publication, PublicationKind } from '../content/types';

/**
 * Display order of the publication groups: peer-reviewed output first, then books and
 * academic monographs, with patents last — they are formal output, but of a different
 * nature from scientific publication.
 */
export const PUBLICATION_ORDER: PublicationKind[] = [
  'article',
  'preprint',
  'chapter',
  'book',
  'monograph',
  'patent',
];

export interface PublicationGroup {
  type: PublicationKind;
  items: Publication[];
}

/**
 * Groups publications by genre in PUBLICATION_ORDER, newest first inside each group.
 * Pure and deterministic — unit-testable without a DOM. Empty groups are omitted.
 */
export function groupPublications(publications: Publication[]): PublicationGroup[] {
  const byType = new Map<PublicationKind, Publication[]>();
  for (const pub of publications) {
    const list = byType.get(pub.type) ?? [];
    list.push(pub);
    byType.set(pub.type, list);
  }

  const groups: PublicationGroup[] = [];
  for (const type of PUBLICATION_ORDER) {
    const items = byType.get(type);
    if (!items || items.length === 0) continue;
    groups.push({
      type,
      // Undated entries sort last rather than jumping to the top as year 0.
      items: [...items].sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity)),
    });
  }
  return groups;
}
