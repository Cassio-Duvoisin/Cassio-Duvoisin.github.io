import { z } from 'zod';
import {
  taxonomySchema,
  projectSchema,
  workSchema,
  publicationSchema,
  certificateSchema,
  profileSchema,
  findDanglingTags,
  findDanglingWorkRefs,
} from './schema';
import type { Taxonomy, Project, Work, Publication, Certificate, Profile } from './types';

import taxonomyRaw from '../../content/taxonomy.json';
import projectsRaw from '../../content/projects.json';
import worksRaw from '../../content/works.json';
import publicationsRaw from '../../content/publications.json';
import certificatesRaw from '../../content/certificates.json';
import profileRaw from '../../content/profile.json';

/**
 * Loads and validates all manually-authored content at module load. Any invalid content
 * throws immediately, which fails the build/test run rather than shipping broken data.
 */
function parseOrThrow<S extends z.ZodTypeAny>(schema: S, data: unknown, name: string): z.infer<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid content in ${name}:\n${issues}`);
  }
  return result.data;
}

export const taxonomy: Taxonomy = parseOrThrow(taxonomySchema, taxonomyRaw, 'taxonomy.json');
export const projects: Project[] = parseOrThrow(
  z.array(projectSchema),
  projectsRaw,
  'projects.json',
);
export const works: Work[] = parseOrThrow(z.array(workSchema), worksRaw, 'works.json');
export const publications: Publication[] = parseOrThrow(
  z.array(publicationSchema),
  publicationsRaw,
  'publications.json',
);
export const certificates: Certificate[] = parseOrThrow(
  z.array(certificateSchema),
  certificatesRaw,
  'certificates.json',
);
export const profile: Profile = parseOrThrow(profileSchema, profileRaw, 'profile.json');

// Referential integrity: every content tag must resolve to a taxonomy subarea.
const dangling = findDanglingTags(taxonomy, [
  ...projects.map((p) => ({ id: p.id, tags: p.tags })),
  ...works.map((w) => ({ id: w.id, tags: w.tags })),
  ...publications.map((p) => ({ id: p.id, tags: p.tags })),
  ...certificates.map((c) => ({ id: c.id, tags: c.tags })),
]);
if (dangling.length > 0) {
  const details = dangling.map((d) => `  - "${d.itemId}" -> unknown tag "${d.tag}"`).join('\n');
  throw new Error(`Content references tags missing from taxonomy.json:\n${details}`);
}

// Referential integrity: a publication's `workId` must resolve to a work.
const danglingWorks = findDanglingWorkRefs(
  works.map((w) => w.id),
  publications,
);
if (danglingWorks.length > 0) {
  const details = danglingWorks
    .map((d) => `  - publication "${d.publicationId}" -> unknown work "${d.workId}"`)
    .join('\n');
  throw new Error(`Publications reference works missing from works.json:\n${details}`);
}
