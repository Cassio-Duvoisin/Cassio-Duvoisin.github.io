import type { Social } from '../content/types';

const LABELS: Record<Social['type'], string> = {
  github: 'GitHub',
  linkedin: 'LinkedIn',
  email: 'E-mail',
  orcid: 'ORCID',
  lattes: 'Lattes',
  website: 'Website',
};

export default function SocialLinks({ socials }: { socials: Social[] }) {
  if (socials.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {socials.map((s) => {
        const external = !s.url.startsWith('mailto:');
        return (
          <li key={`${s.type}-${s.url}`}>
            <a
              href={s.url}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="inline-flex items-center rounded-full border border-neutral-300 px-4 py-1.5 text-sm font-medium text-neutral-700 transition hover:border-brand hover:text-brand dark:border-neutral-600 dark:text-neutral-200"
            >
              {LABELS[s.type]}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
