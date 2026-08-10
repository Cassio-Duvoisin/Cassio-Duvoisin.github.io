import type { GithubRepo, Project } from '../content/types';

/** A curated project augmented with live metadata from its linked GitHub repo. */
export interface EnrichedProject extends Project {
  stars?: number;
  githubLanguage?: string | null;
  updatedAt?: string;
  homepage?: string | null;
}

function repoIndex(repos: GithubRepo[]): Map<string, GithubRepo> {
  const map = new Map<string, GithubRepo>();
  for (const r of repos) map.set(r.fullName.toLowerCase(), r);
  return map;
}

/** Attach GitHub metadata (stars, language, homepage) to projects linked to a repo. */
export function enrichProjects(projects: Project[], repos: GithubRepo[]): EnrichedProject[] {
  const index = repoIndex(repos);
  return projects.map((p) => {
    const repo = p.repo ? index.get(p.repo.toLowerCase()) : undefined;
    if (!repo) return { ...p };
    return {
      ...p,
      stars: repo.stars,
      githubLanguage: repo.language,
      updatedAt: repo.updatedAt,
      homepage: repo.homepage ?? null,
      // Fall back to the repo's live URL/demo when the project omits them.
      repoUrl: p.repoUrl ?? repo.url,
      url: p.url ?? (repo.homepage ?? undefined),
    };
  });
}

/** GitHub repos not already represented by a curated project (for a secondary list). */
export function unlistedRepos(projects: Project[], repos: GithubRepo[]): GithubRepo[] {
  const claimed = new Set(
    projects.map((p) => p.repo?.toLowerCase()).filter((x): x is string => Boolean(x)),
  );
  return repos.filter((r) => !claimed.has(r.fullName.toLowerCase()));
}
