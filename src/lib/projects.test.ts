import { describe, it, expect } from 'vitest';
import { enrichProjects, unlistedRepos } from './projects';
import type { GithubRepo, Project } from '../content/types';

const project: Project = {
  id: 'mm',
  title: { pt: 'MasterMind', en: 'MasterMind' },
  description: { pt: 'x', en: 'x' },
  tags: ['programacao'],
  source: 'github',
  repo: 'Cassio-Duvoisin/MasterMind',
  tech: ['C++'],
  featured: true,
  media: [],
};

const repo: GithubRepo = {
  name: 'MasterMind',
  fullName: 'Cassio-Duvoisin/MasterMind',
  description: 'oop',
  url: 'https://github.com/Cassio-Duvoisin/MasterMind',
  homepage: null,
  language: 'C++',
  topics: [],
  stars: 5,
  fork: false,
  archived: false,
  updatedAt: '2024-01-01T00:00:00Z',
};

const otherRepo: GithubRepo = { ...repo, name: 'Other', fullName: 'Cassio-Duvoisin/Other' };

describe('enrichProjects', () => {
  it('attaches GitHub metadata to a linked project', () => {
    const [enriched] = enrichProjects([project], [repo]);
    expect(enriched.stars).toBe(5);
    expect(enriched.githubLanguage).toBe('C++');
    expect(enriched.repoUrl).toBe(repo.url);
  });

  it('leaves a project without a matching repo untouched', () => {
    const [enriched] = enrichProjects([{ ...project, repo: 'x/y' }], [repo]);
    expect(enriched.stars).toBeUndefined();
  });
});

describe('unlistedRepos', () => {
  it('returns only repos not claimed by a curated project', () => {
    const result = unlistedRepos([project], [repo, otherRepo]);
    expect(result.map((r) => r.name)).toEqual(['Other']);
  });
});
