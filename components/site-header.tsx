import Image from 'next/image';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { NavLinks } from './nav-links';

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link href="/" className="brand" aria-label="Vibe Coding Arena — accueil">
          <Image src="/vibe-coding-arena-icon.jpg" alt="" width={42} height={42} priority />
          <span>
            VIBE CODING <strong>ARENA</strong>
          </span>
        </Link>
        <NavLinks authenticated={Boolean(user)} />
      </div>
    </header>
  );
}
