import { taxonomy } from '../content';
import type { LocalizedString } from '../content/types';

export interface TagInfo {
  id: string;
  label: LocalizedString;
  areaId: string;
  areaLabel: LocalizedString;
  color?: string;
}

/** Flat lookup from subarea (tag) id to its label + parent area, built from the taxonomy. */
export const tagMap: Map<string, TagInfo> = (() => {
  const map = new Map<string, TagInfo>();
  for (const area of taxonomy.areas) {
    for (const sub of area.subareas) {
      map.set(sub.id, {
        id: sub.id,
        label: sub.label,
        areaId: area.id,
        areaLabel: area.label,
        color: area.color,
      });
    }
  }
  return map;
})();

export function getTag(id: string): TagInfo | undefined {
  return tagMap.get(id);
}
