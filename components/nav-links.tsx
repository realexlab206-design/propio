'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const links = [
  { href: '/challenges', label: 'Challenges' },
  { href: '/projects', label: 'Projets' },
  { href: '/leaderboard', label: 'Classement' },
];

export function NavLinks({ authenticated }: { authenticated: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <>
      <button
        className="nav-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="main-navigation"
        onClick={() => setOpen((value) => !value)}
      >
        Menu
      </button>
      <nav id="main-navigation" className={open ? 'nav-links open' : 'nav-links'} aria-label="Navigation principale">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={pathname.startsWith(link.href) ? 'active' : ''}
            onClick={() => setOpen(false)}
          >
            {link.label}
          </Link>
        ))}
        <Link href={authenticated ? '/dashboard' : '/login'} onClick={() => setOpen(false)} className="button button-small">
          {authenticated ? 'Espace membre' : 'Connexion'}
        </Link>
      </nav>
    </>
  );
}
