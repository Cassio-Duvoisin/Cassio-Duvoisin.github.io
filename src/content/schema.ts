import { z } from 'zod';

/**
 * Canonical content contract for the portfolio.
 *
 * Zod schemas are the single source of truth; TypeScript types are inferred from them
 * (see types.ts). Both the manual content files (content/*.json) and the build-time
 * generators (Lattes parser, GitHub fetch) must produce data that validates here.
 */

/** A bilingual string. Both languages are required so the UI never shows a blank locale. */
export const localizedString = z.object({
  pt: z.string().min(1),
  en: z.string().min(1),
});

/** A knowledge subarea id used as a content tag. Kebab-case, matches taxonomy subarea ids. */
const tagId = z.string().regex(/^[a-z0-9-]+$/, 'tag ids are kebab-case');

// --- Taxonomy (drives the knowledge graph) ---------------------------------

export const subareaSchema = z.object({
  id: tagId,
  label: localizedString,
});

export const areaSchema = z.object({
  id: tagId,
  label: localizedString,
  /** Optional accent color (hex) used by the knowledge graph. */
  color: z
    .string()
    .regex(/^#([0-9a-fA-F]{6})$/)
    .optional(),
  subareas: z.array(subareaSchema).min(1),
});

export const taxonomySchema = z.object({
  areas: z.array(areaSchema).min(1),
});

// --- Projects --------------------------------------------------------------

export const projectSchema = z.object({
  id: z.string().min(1),
  title: localizedString,
  description: localizedString,
  /** Subarea ids; must exist in the taxonomy (checked by referential integrity). */
  tags: z.array(tagId),
  source: z.enum(['github', 'manual']),
  /** GitHub `owner/repo` when the project is linked to a repository. */
  repo: z.string().optional(),
  repoUrl: z.string().url().optional(),
  /** Live demo / deployed site. */
  url: z.string().url().optional(),
  /** Tech stack / languages shown as chips. */
  tech: z.array(z.string()).default([]),
  year: z.number().int().optional(),
  /** Curated flag: featured on the Projetos page. */
  featured: z.boolean().default(false),
  image: z.string().optional(),
});

// --- Publications ----------------------------------------------------------

export const publicationSchema = z.object({
  id: z.string().min(1),
  title: localizedString,
  abstract: localizedString,
  link: z.string().url().optional(),
  venue: z.string().optional(),
  authors: z.string().optional(),
  year: z.number().int().optional(),
  tags: z.array(tagId).default([]),
});

// --- Certificates ----------------------------------------------------------

export const certificateSchema = z.object({
  id: z.string().min(1),
  title: localizedString,
  issuer: z.string().min(1),
  /** ISO date (YYYY-MM or YYYY-MM-DD). */
  date: z
    .string()
    .regex(/^\d{4}(-\d{2}){0,2}$/)
    .optional(),
  /** Path to the PDF, relative to the site base (e.g. "certificates/foo.pdf"). */
  file: z.string().min(1),
  url: z.string().url().optional(),
  tags: z.array(tagId).default([]),
});

// --- Manual profile (bio/social not present in Lattes) ---------------------

export const socialSchema = z.object({
  type: z.enum(['github', 'linkedin', 'email', 'orcid', 'lattes', 'website']),
  url: z.string().min(1),
});

export const profileSchema = z.object({
  headline: localizedString,
  bio: localizedString,
  location: localizedString,
  socials: z.array(socialSchema).default([]),
});

// --- Lattes-generated data (output of the parser) --------------------------

export const educationSchema = z.object({
  degree: localizedString,
  course: z.string().optional(),
  institution: z.string().min(1),
  status: localizedString,
  startYear: z.string().optional(),
  endYear: z.string().optional(),
});

export const languageSchema = z.object({
  code: z.string().min(1),
  name: localizedString,
  reading: localizedString,
  speaking: localizedString,
  writing: localizedString,
});

export const lattesSchema = z.object({
  fullName: z.string().min(1),
  citationName: z.string().min(1),
  email: z.string().email().optional(),
  orcid: z.string().optional(),
  lastUpdated: z.string().optional(),
  education: z.array(educationSchema).default([]),
  languages: z.array(languageSchema).default([]),
  publications: z.array(publicationSchema).default([]),
});

// --- GitHub-generated data (output of the fetch script) --------------------

export const githubRepoSchema = z.object({
  name: z.string(),
  fullName: z.string(),
  description: z.string().nullable(),
  url: z.string().url(),
  homepage: z.string().nullable().optional(),
  language: z.string().nullable(),
  topics: z.array(z.string()).default([]),
  stars: z.number().int().default(0),
  fork: z.boolean().default(false),
  archived: z.boolean().default(false),
  updatedAt: z.string(),
});

export const githubReposSchema = z.object({
  username: z.string(),
  fetchedAt: z.string(),
  repos: z.array(githubRepoSchema),
});

/**
 * Referential integrity: every tag on every content item must be a subarea id declared
 * in the taxonomy. A dangling tag would silently break the knowledge graph.
 */
export function collectSubareaIds(taxonomy: z.infer<typeof taxonomySchema>): Set<string> {
  const ids = new Set<string>();
  for (const area of taxonomy.areas) {
    for (const sub of area.subareas) ids.add(sub.id);
  }
  return ids;
}

export function findDanglingTags(
  taxonomy: z.infer<typeof taxonomySchema>,
  taggedItems: { id: string; tags: string[] }[],
): { itemId: string; tag: string }[] {
  const valid = collectSubareaIds(taxonomy);
  const dangling: { itemId: string; tag: string }[] = [];
  for (const item of taggedItems) {
    for (const tag of item.tags) {
      if (!valid.has(tag)) dangling.push({ itemId: item.id, tag });
    }
  }
  return dangling;
}
