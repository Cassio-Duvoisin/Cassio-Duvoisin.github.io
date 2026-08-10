import { lattesSchema, githubReposSchema } from './schema';
import type { Lattes, GithubRepos } from './types';
import lattesRaw from './generated/lattes.json';
import githubRaw from './generated/github-repos.json';

/**
 * Build-time generated data (Lattes CV + GitHub repos). Produced by the scripts in
 * scripts/ and committed as JSON. Re-validated here so a hand-edited or stale file fails
 * fast rather than rendering broken UI.
 */
export const lattes: Lattes = lattesSchema.parse(lattesRaw);
export const github: GithubRepos = githubReposSchema.parse(githubRaw);
