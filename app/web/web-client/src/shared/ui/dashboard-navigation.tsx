'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function DashboardNavigation() {
  const pathname = usePathname();
  if (/^\/cards\/[^/]+\/qr\/?$/.test(pathname)) return null;
  return (
    <header className="shrink-0 border-b border-zinc-200 px-3 py-4 sm:px-6">
      <nav
        aria-label="Main navigation"
        className="flex items-center justify-center gap-2"
      >
        {[
          { href: '/cards', label: 'Cards' },
          { href: '/profile', label: 'Profile' },
        ].map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={
              pathname === href || pathname.startsWith(`${href}/`)
                ? 'page'
                : undefined
            }
            className="rounded-lg border border-transparent bg-transparent px-3 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--button-secondary-background-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:bg-[var(--background-secondary)]"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
