import type { ReactNode } from 'react';

/** Page section with a heading and optional subtitle. */
export default function Section({
  title,
  subtitle,
  children,
  id,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="mb-14">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      {subtitle && (
        <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">{subtitle}</p>
      )}
      <div className="mt-6">{children}</div>
    </section>
  );
}
