import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoBanner } from '@/components/demo-banner';
import { getLeaderboard } from '@/lib/data';

export const metadata: Metadata = { title: 'Classement' };

export default async function LeaderboardPage() {
  const result = await getLeaderboard();
  const leaders = result.data;
  return (
    <div className="container">
      {result.demo ? <DemoBanner /> : null}
      <header className="page-hero">
        <p className="eyebrow">Leaderboard</p>
        <h1>Classement</h1>
        <p>Les projets les plus votés et les gagnants de l’arène, avec des données exactes.</p>
      </header>
      {result.error ? <p className="error-state">{result.error}</p> : null}
      {!result.error && leaders.length === 0 ? <p className="empty-state">Le classement sera disponible après les premières soumissions.</p> : null}
      <div className="grid grid-3 section">
        {leaders.slice(0, 3).map((project, index) => (
          <article className="card" key={project.id}>
            <p className="eyebrow">Podium #{index + 1}</p>
            <h2><Link href={`/projects/${project.slug}`}>{project.title}</Link></h2>
            <p>{project.slogan}</p>
            <strong>{project.votes ?? 0} votes</strong>
          </article>
        ))}
      </div>
      <div className="detail-section">
        <table className="admin-table">
          <thead><tr><th>Rang</th><th>Projet</th><th>Challenge</th><th>Votes</th><th>Statut</th></tr></thead>
          <tbody>
            {leaders.map((project, index) => (
              <tr key={project.id}>
                <td>#{index + 1}</td>
                <td><Link href={`/projects/${project.slug}`}>{project.title}</Link></td>
                <td>{project.challenges?.title ?? '—'}</td>
                <td>{project.votes ?? 0}</td>
                <td>{project.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
