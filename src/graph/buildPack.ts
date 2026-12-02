import type { LocalizedString, Taxonomy } from '../content/types';

export type LeafKind = 'project' | 'work' | 'publication' | 'certificate';

/** A tagged content item that can appear as a leaf in the knowledge hierarchy. */
export interface TaggedItem {
  id: string;
  title: LocalizedString;
  tags: string[];
  kind: LeafKind;
}

/** A node in the circle-packing hierarchy (root → area → subarea → item leaves). */
export interface PackNode {
  /** Unique id within the tree (a leaf id is `${subareaId}::${itemId}` so duplicates differ). */
  id: string;
  label: LocalizedString;
  type: 'root' | 'area' | 'subarea' | LeafKind;
  color: string;
  /** Original content id for leaves (without the subarea prefix), for click-through. */
  itemId?: string;
  children?: PackNode[];
  /** Leaf weight for d3.pack sizing. */
  value?: number;
}

const DEFAULT_COLOR = '#78716c';

/**
 * Builds the hierarchical (containment) knowledge tree from the taxonomy and tagged
 * content. A project/publication/certificate is duplicated as a leaf under EACH of its
 * tags, so it visibly belongs to every area it touches (confirmed product decision).
 * Empty subareas and empty areas are pruned so the pack shows only populated knowledge.
 * Pure and deterministic → memoizable and unit-testable without a DOM.
 */
export function buildPack(taxonomy: Taxonomy, items: TaggedItem[]): PackNode {
  // Index items by tag for O(1) grouping.
  const byTag = new Map<string, TaggedItem[]>();
  for (const item of items) {
    for (const tag of item.tags) {
      const list = byTag.get(tag) ?? [];
      list.push(item);
      byTag.set(tag, list);
    }
  }

  const areas: PackNode[] = [];
  for (const area of taxonomy.areas) {
    const color = area.color ?? DEFAULT_COLOR;
    const subareas: PackNode[] = [];
    for (const sub of area.subareas) {
      const members = byTag.get(sub.id) ?? [];
      if (members.length === 0) continue; // prune empty subarea
      subareas.push({
        id: `sub:${sub.id}`,
        label: sub.label,
        type: 'subarea',
        color,
        children: members.map((item) => ({
          id: `${sub.id}::${item.id}`,
          itemId: item.id,
          label: item.title,
          type: item.kind,
          color,
          value: 1,
        })),
      });
    }
    if (subareas.length === 0) continue; // prune empty area
    areas.push({
      id: `area:${area.id}`,
      label: area.label,
      type: 'area',
      color,
      children: subareas,
    });
  }

  return {
    id: 'root',
    label: { pt: 'Conhecimento', en: 'Knowledge' },
    type: 'root',
    color: DEFAULT_COLOR,
    children: areas,
  };
}

/** Count leaves in a pack tree (for tests / empty checks). */
export function countLeaves(node: PackNode): number {
  if (!node.children || node.children.length === 0) return node.value ? 1 : 0;
  return node.children.reduce((sum, c) => sum + countLeaves(c), 0);
}
