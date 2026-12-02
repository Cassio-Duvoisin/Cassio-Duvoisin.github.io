import type { z } from 'zod';
import type {
  localizedString,
  areaSchema,
  subareaSchema,
  taxonomySchema,
  mediaItemSchema,
  projectSchema,
  workSchema,
  workKind,
  publicationSchema,
  publicationKind,
  certificateSchema,
  profileSchema,
  socialSchema,
  educationSchema,
  languageSchema,
  lattesSchema,
  githubRepoSchema,
  githubReposSchema,
} from './schema';

/** TypeScript types inferred from the Zod contract in schema.ts (single source of truth). */
export type LocalizedString = z.infer<typeof localizedString>;
export type Area = z.infer<typeof areaSchema>;
export type Subarea = z.infer<typeof subareaSchema>;
export type Taxonomy = z.infer<typeof taxonomySchema>;
export type MediaItem = z.infer<typeof mediaItemSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Work = z.infer<typeof workSchema>;
export type WorkKind = z.infer<typeof workKind>;
export type Publication = z.infer<typeof publicationSchema>;
export type PublicationKind = z.infer<typeof publicationKind>;
export type Certificate = z.infer<typeof certificateSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type Social = z.infer<typeof socialSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Language = z.infer<typeof languageSchema>;
export type Lattes = z.infer<typeof lattesSchema>;
export type GithubRepo = z.infer<typeof githubRepoSchema>;
export type GithubRepos = z.infer<typeof githubReposSchema>;

export type Locale = 'pt' | 'en';
