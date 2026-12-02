import { describe, it, expect, vi } from 'vitest';
import { mapRepos, fetchGithubRepos } from '../fetch-github';

const rawRepos = [
  {
    name: 'MasterMind',
    full_name: 'Cassio-Duvoisin/MasterMind',
    description: 'Object oriented programing work',
    html_url: 'https://github.com/Cassio-Duvoisin/MasterMind',
    homepage: null,
    language: 'C++',
    topics: ['cpp'],
    stargazers_count: 3,
    fork: false,
    archived: false,
    updated_at: '2024-01-10T00:00:00Z',
  },
  {
    name: 'eficem_telemetria_26-1',
    full_name: 'Cassio-Duvoisin/eficem_telemetria_26-1',
    description: null,
    html_url: 'https://github.com/Cassio-Duvoisin/eficem_telemetria_26-1',
    homepage: '',
    language: null,
    stargazers_count: 0,
    fork: true,
    archived: false,
    updated_at: '2024-06-01T00:00:00Z',
  },
  {
    // Special profile repo — must be excluded.
    name: 'Cassio-Duvoisin',
    full_name: 'Cassio-Duvoisin/Cassio-Duvoisin',
    description: null,
    html_url: 'https://github.com/Cassio-Duvoisin/Cassio-Duvoisin',
    homepage: null,
    language: null,
    stargazers_count: 0,
    fork: false,
    archived: false,
    updated_at: '2024-05-01T00:00:00Z',
  },
];

describe('mapRepos', () => {
  const mapped = mapRepos(rawRepos, 'Cassio-Duvoisin');

  it('excludes the profile repo', () => {
    expect(mapped.find((r) => r.name === 'Cassio-Duvoisin')).toBeUndefined();
    expect(mapped).toHaveLength(2);
  });

  it('sorts by stars then recency', () => {
    expect(mapped[0].name).toBe('MasterMind'); // 3 stars first
  });

  it('normalizes empty homepage to null and preserves fork flag', () => {
    const eficem = mapped.find((r) => r.name === 'eficem_telemetria_26-1');
    expect(eficem?.homepage).toBeNull();
    expect(eficem?.fork).toBe(true);
  });
});

describe('fetchGithubRepos', () => {
  it('maps a successful API response into schema-valid data', async () => {
    const fakeFetch = vi.fn(
      async () => new Response(JSON.stringify(rawRepos), { status: 200 }),
    ) as unknown as typeof fetch;

    const data = await fetchGithubRepos('Cassio-Duvoisin', undefined, fakeFetch);
    expect(data.username).toBe('Cassio-Duvoisin');
    expect(data.repos).toHaveLength(2);
  });

  it('throws on a non-ok response so the caller can fall back to the snapshot', async () => {
    const fakeFetch = vi.fn(
      async () => new Response('rate limited', { status: 403, statusText: 'Forbidden' }),
    ) as unknown as typeof fetch;

    await expect(fetchGithubRepos('Cassio-Duvoisin', undefined, fakeFetch)).rejects.toThrow(/403/);
  });

  it('sends the auth header when a token is provided', async () => {
    const fakeFetch = vi.fn(
      async (_url: string | URL, _init?: RequestInit) =>
        new Response(JSON.stringify([]), { status: 200 }),
    );
    await fetchGithubRepos('user', 'secret-token', fakeFetch as unknown as typeof fetch);
    const init = fakeFetch.mock.calls[0][1];
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer secret-token');
  });
});
