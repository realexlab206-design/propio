import Link from 'next/link';
import type { Project } from '@/lib/types';
import { StatusBadge } from './status-badge';

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="card project-card">
      <div className="card-topline">
        <StatusBadge status={project.status} />
        <span>{project.votes ?? 0} votes</span>
      </div>
      <h3>
        <Link href={`/projects/${project.slug}`}>{project.title}</Link>
      </h3>
      <p>{project.slogan || project.description}</p>
      <ul className="tag-list" aria-label="Technologies">
        {project.technologies.slice(0, 4).map((technology) => <li key={technology}>{technology}</li>)}
      </ul>
      <Link className="text-link" href={`/projects/${project.slug}`}>Voir le projet →</Link>
    </article>
  );
}
