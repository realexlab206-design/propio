import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoBanner } from '@/components/demo-banner';
import { ProjectCard } from '@/components/project-card';
import { getProjects } from '@/lib/data';

export const metadata: Metadata = { title: 'Projets' };

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = 'all' } = await searchParams;
  const result = await getProjects();
  const projects = status === 'all' ? result.data : result.data.filter((project) => project.status === status);
  return (
    <div className="container">
      {result.demo ? <DemoBanner /> : null}
      <header className="page-hero">
        <p className="eyebrow">Showcase</p>
        <h1>Projets</h1>
        <p>Explore les réalisations de la communauté : descriptions, technologies, démos et dépôts source.</p>
        <Link className="button button-primary" href="/projects/new">Soumettre un projet</Link>
      </header>
      <nav className="button-row" aria-label="Filtrer les projets">
        {['all', 'submitted', 'in_review', 'accepted'].map((value) => (
          <Link key={value} className={status === value ? 'button button-primary button-small' : 'button button-small'} href={value === 'all' ? '/projects' : `/projects?status=${value}`}>
            {value === 'all' ? 'Tous' : value.replace('_', ' ')}
          </Link>
        ))}
      </nav>
      {result.error ? <p className="error-state">{result.error}</p> : null}
      {!result.error && projects.length === 0 ? <p className="empty-state">Aucun projet dans cette catégorie.</p> : null}
      <div className="grid grid-3 section">
        {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
      </div>
    </div>
  );
}
