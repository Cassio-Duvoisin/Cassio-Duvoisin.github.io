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

// --- Media (optional images attached to a project) --------------------------

export const mediaItemSchema = z.object({
  /** Path relative to the site base (e.g. "media/pcb-front.webp"). */
  src: z.string().min(1),
  /**
   * Alt text is required in BOTH languages: the accessibility gate (axe, in the e2e
   * suite) fails on images without a text alternative, so the contract enforces it.
   */
  alt: localizedString,
  caption: localizedString.optional(),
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
  /** Explicit card cover, relative to the site base. Falls back to `media[0]`. */
  image: z.string().optional(),
  /** Optional gallery — lets a project without a repository (e.g. a KiCad PCB) show itself. */
  media: z.array(mediaItemSchema).default([]),
});

// --- Works (academic documents: TCC, papers, reports) ----------------------

/** Document genre of an academic work, used for the card label. */
export const workKind = z.enum([
  'tcc',
  'article',
  'report',
  'monograph',
  'poster',
  'presentation',
  'other',
]);

/**
 * An academic work is deliberately NOT a project: it carries an advisor and a course,
 * and it has no repository, stack or stars. Modelling it separately keeps both contracts
 * tight instead of making half of each one optional.
 */
export const workSchema = z
  .object({
    id: z.string().min(1),
    title: localizedString,
    summary: localizedString,
    type: workKind,
    /** Path to the PDF, relative to the site base (e.g. "works/tcc.pdf"). */
    file: z.string().min(1).optional(),
    /** External link when the document is hosted elsewhere (archive, DOI, repository). */
    url: z.string().url().optional(),
    year: z.number().int().optional(),
    /** Course, lab or event the work belongs to. */
    context: z.string().optional(),
    advisor: z.string().optional(),
    tags: z.array(tagId).default([]),
    featured: z.boolean().default(false),
  })
  // A work the visitor can neither read nor open is a dead card.
  .refine(
    (work) => Boolean(work.file ?? work.url),
    (work) => ({
      message: `work "${work.id}" needs either a local "file" or an external "url"`,
      path: ['file'],
    }),
  );

// --- Publications ----------------------------------------------------------

/**
 * Publication genre. Patents are included: they are formal, citable output, but they get
 * their own fields (number, office, status) and are grouped apart in the UI.
 */
export const publicationKind = z.enum([
  'article',
  'chapter',
  'book',
  'monograph',
  'preprint',
  'patent',
]);

export const publicationSchema = z.object({
  id: z.string().min(1),
  title: localizedString,
  /** Optional: a patent or a book entry is often presented by metadata alone. */
  abstract: localizedString.optional(),
  type: publicationKind.default('article'),
  link: z.string().url().optional(),
  venue: z.string().optional(),
  authors: z.string().optional(),
  year: z.number().int().optional(),
  /** Article / preprint. */
  doi: z.string().optional(),
  /** Book / chapter. */
  isbn: z.string().optional(),
  publisher: z.string().optional(),
  /** Institution for a monograph, event for a poster. */
  context: z.string().optional(),
  /** Patent-only fields. */
  patentNumber: z.string().optional(),
  patentOffice: z.string().optional(),
  patentStatus: localizedString.optional(),
  /**
   * Id of an entry in works.json whose PDF can be read on the Projects page. The PDF is
   * hosted once, in works.json; a publication only points at it. Absent for anything that
   * has no readable document (a patent, typically).
   */
  workId: z.string().optional(),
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
  /**
   * Build-time preview of the first page (see scripts/build-assets.py), relative to the
   * site base. Optional: the card falls back to a generic document icon without it.
   */
  thumb: z.string().optional(),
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
  /** Shown on Home in this order. Hand-authored: Lattes levels can't express "C1" or a certificate. */
  languages: z.array(z.object({ name: localizedString, level: localizedString })).default([]),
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

/**
 * Referential integrity for the publication → work cross-link. A `workId` pointing at a
 * work that does not exist would render a "read the PDF" action leading nowhere.
 */
export function findDanglingWorkRefs(
  workIds: Iterable<string>,
  publications: { id: string; workId?: string }[],
): { publicationId: string; workId: string }[] {
  const valid = new Set(workIds);
  const dangling: { publicationId: string; workId: string }[] = [];
  for (const pub of publications) {
    if (pub.workId && !valid.has(pub.workId)) {
      dangling.push({ publicationId: pub.id, workId: pub.workId });
    }
  }
  return dangling;
}
