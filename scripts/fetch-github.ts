/**
 * Build-time fetch: GitHub public repositories -> github-repos.json.
 *
 * Runs in CI (and locally). On any API failure it keeps the previously committed
 * snapshot instead of failing the build, so a rate-limit or outage never breaks deploy.
 * A GitHub token (env GITHUB_TOKEN) is optional and only raises the rate limit.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { githubReposSchema } from '../src/content/schema';
import type { GithubRepo, GithubRepos } from '../src/content/types';

const OUTPUT = 'src/content/generated/github-repos.json';
const DEFAULT_USERNAME = 'Cassio-Duvoisin';

/** Shape of the fields we read from the GitHub REST API repo object. */
interface RawRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
  updated_at: string;
}

/**
 * Map raw API repos to the content contract. Excludes the special profile repo
 * (`<user>/<user>`) and sorts by stars, then most-recently updated.
 */
export function mapRepos(raw: RawRepo[], username: string): GithubRepo[] {
  return raw
    .filter((r) => r.name.toLowerCase() !== username.toLowerCase())
    .map((r) => ({
      name: r.name,
      fullName: r.full_name,
      description: r.description ?? null,
      url: r.html_url,
      homepage: r.homepage && r.homepage.trim().length > 0 ? r.homepage : null,
      language: r.language ?? null,
      topics: r.topics ?? [],
      stars: r.stargazers_count ?? 0,
      fork: Boolean(r.fork),
      archived: Boolean(r.archived),
      updatedAt: r.updated_at,
    }))
    .sort((a, b) => b.stars - a.stars || b.updatedAt.localeCompare(a.updatedAt));
}

export async function fetchGithubRepos(
  username: string,
  token: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<GithubRepos> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `${username}-portfolio-build`,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetchImpl(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
    { headers },
  );
  if (!res.ok) {
    throw new Error(`GitHub API responded ${res.status} ${res.statusText}`);
  }
  const raw = (await res.json()) as RawRepo[];
  return githubReposSchema.parse({
    username,
    fetchedAt: new Date().toISOString(),
    repos: mapRepos(raw, username),
  });
}

function readSnapshot(): GithubRepos | null {
  if (!existsSync(OUTPUT)) return null;
  try {
    return githubReposSchema.parse(JSON.parse(readFileSync(OUTPUT, 'utf-8')));
  } catch {
    return null;
  }
}

function write(data: GithubRepos) {
  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(data, null, 2) + '\n', 'utf-8');
}

async function main() {
  const username = process.env.GITHUB_USERNAME?.trim() || DEFAULT_USERNAME;
  const token = process.env.GITHUB_TOKEN?.trim() || undefined;

  try {
    const data = await fetchGithubRepos(username, token);
    write(data);
    console.log(`✓ Fetched ${data.repos.length} repos for ${username} -> ${OUTPUT}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const snapshot = readSnapshot();
    if (snapshot) {
      console.warn(`⚠ GitHub fetch failed (${message}). Keeping committed snapshot.`);
    } else {
      // No snapshot yet: write an empty file so the build still has valid data.
      write({ username, fetchedAt: new Date().toISOString(), repos: [] });
      console.warn(`⚠ GitHub fetch failed (${message}). Wrote empty ${OUTPUT}.`);
    }
  }
}

const isDirectRun =
  process.argv[1] &&
  fileURLToPath(pathToFileURL(process.argv[1]).href) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  void main();
}
