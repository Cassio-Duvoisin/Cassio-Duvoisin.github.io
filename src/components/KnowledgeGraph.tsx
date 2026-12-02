import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { hierarchy, pack, type HierarchyCircularNode } from 'd3-hierarchy';
import { taxonomy, projects, works, publications, certificates } from '../content';
import { buildPack, type PackNode } from '../graph/buildPack';
import { useLocalized } from '../i18n/useLocale';

const SIZE = 760; // viewBox units; the SVG scales responsively to its container width.

const KIND_ROUTE: Record<string, string> = {
  project: '/projetos',
  work: '/projetos',
  publication: '/publicacoes',
  certificate: '/certificados',
};

/**
 * Hierarchical knowledge map rendered as nested circles (circle-packing / containment):
 * area ⊃ subarea/tool ⊃ item. An item appears inside every tag it carries. Rendered as
 * SVG (crisp, themeable, testable) via d3-hierarchy — no canvas.
 */
export default function KnowledgeGraph() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<PackNode | null>(null);

  const layout = useMemo(() => {
    const root = buildPack(taxonomy, [
      ...projects.map((p) => ({
        id: p.id,
        title: p.title,
        tags: p.tags,
        kind: 'project' as const,
      })),
      ...works.map((w) => ({ id: w.id, title: w.title, tags: w.tags, kind: 'work' as const })),
      ...publications.map((p) => ({
        id: p.id,
        title: p.title,
        tags: p.tags,
        kind: 'publication' as const,
      })),
      ...certificates.map((c) => ({
        id: c.id,
        title: c.title,
        tags: c.tags,
        kind: 'certificate' as const,
      })),
    ]);
    const h = hierarchy<PackNode>(root, (d) => d.children)
      .sum((d) => d.value ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return pack<PackNode>().size([SIZE, SIZE]).padding(6)(h);
  }, []);

  const nodes = layout.descendants().filter((n) => n.depth > 0);
  const hasContent = nodes.length > 0;

  if (!hasContent) {
    return <p className="text-neutral-500">{t('projects.empty')}</p>;
  }

  // Crop the viewBox to the actual content bounds (the packed root leaves square corners
  // empty otherwise).
  const areasBBox = nodes.filter((n) => n.depth === 1);
  const pad = 26;
  const minX = Math.min(...areasBBox.map((n) => n.x - n.r)) - pad;
  const minY = Math.min(...areasBBox.map((n) => n.y - n.r)) - pad;
  const maxX = Math.max(...areasBBox.map((n) => n.x + n.r)) + pad;
  const maxY = Math.max(...areasBBox.map((n) => n.y + n.r)) + pad;
  const viewBox = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;

  const renderLabel = (n: HierarchyCircularNode<PackNode>) => {
    const isArea = n.data.type === 'area';
    const isSub = n.data.type === 'subarea';
    const isLeaf = !isArea && !isSub;
    // Area labels sit above their circle; subarea labels inside the top (only when the
    // circle is big enough to fit them); leaf labels appear on hover to avoid clutter.
    if (isLeaf && hovered !== n.data.id) return null;
    if (isSub && n.r < 34) return null;
    const fontSize = isArea ? 15 : isSub ? 11 : 11;
    const y = isArea ? n.y - n.r - 5 : isSub ? n.y - n.r + 13 : n.y;
    return (
      <text
        key={`t-${n.data.id}`}
        x={n.x}
        y={y}
        textAnchor="middle"
        dominantBaseline={isLeaf ? 'middle' : 'auto'}
        fontSize={fontSize}
        fontWeight={isArea ? 700 : 600}
        className="pointer-events-none fill-neutral-700 dark:fill-neutral-200"
      >
        {localized(n.data.label)}
      </text>
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50 p-2 dark:border-neutral-800 dark:bg-neutral-900/40">
        <svg
          viewBox={viewBox}
          role="img"
          aria-label={t('home.graphTitle')}
          className="block h-auto w-full"
        >
          {nodes.map((n) => {
            const isArea = n.data.type === 'area';
            const isSub = n.data.type === 'subarea';
            const isLeaf = !isArea && !isSub;
            const active = hovered === n.data.id || selected?.id === n.data.id;
            return (
              <circle
                key={n.data.id}
                cx={n.x}
                cy={n.y}
                r={n.r}
                fill={isLeaf ? n.data.color : `${n.data.color}${isArea ? '14' : '20'}`}
                stroke={n.data.color}
                strokeWidth={isArea ? 1.5 : isLeaf ? (active ? 2 : 0) : 1}
                fillOpacity={isLeaf ? (active ? 1 : 0.85) : 1}
                className="cursor-pointer transition-[stroke-width]"
                onMouseEnter={() => setHovered(n.data.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => setSelected(isLeaf ? n.data : null)}
              >
                <title>{localized(n.data.label)}</title>
              </circle>
            );
          })}
          {nodes.map(renderLabel)}
        </svg>
      </div>

      <aside className="text-sm">
        {/* Legend: knowledge areas */}
        <ul className="mb-4 space-y-1.5">
          {taxonomy.areas.map((area) => (
            <li key={area.id} className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: area.color ?? '#78716c' }}
                aria-hidden="true"
              />
              <span className="font-medium">{localized(area.label)}</span>
            </li>
          ))}
        </ul>

        {selected && selected.itemId ? (
          <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
            <p className="text-xs uppercase tracking-wide text-neutral-500">
              {t(`graph.kind.${selected.type}`)}
            </p>
            <p className="mt-1 font-semibold">{localized(selected.label)}</p>
            <Link
              to={KIND_ROUTE[selected.type] ?? '/'}
              className="mt-2 inline-block text-brand hover:underline"
            >
              {t('graph.view')} →
            </Link>
          </div>
        ) : (
          <p className="text-neutral-500">{t('home.graphSubtitle')}</p>
        )}
      </aside>
    </div>
  );
}
