import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div>
        <strong>VIBE CODING ARENA</strong>
        <p>CREATE BEYOND LIMITS</p>
      </div>
      <nav aria-label="Liens de pied de page">
        <Link href="/challenges">Challenges</Link>
        <Link href="/projects">Projets</Link>
        <Link href="/leaderboard">Classement</Link>
        <Link href="/admin">Administration</Link>
      </nav>
    </footer>
  );
}
