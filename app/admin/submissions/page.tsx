import type { Metadata } from 'next';
import Link from 'next/link';
import { ArenaForm } from '@/components/arena-form';
import { StatusBadge } from '@/components/status-badge';
import { reviewProjectAction } from '@/lib/actions';
import { requireModerator } from '@/lib/auth';
import { createSupabaseServerClient, createSupabaseServiceClient } from '@/lib/supabase/server';
import type { Project } from '@/lib/types';

export const metadata: Metadata = { title: 'Admin — Soumissions' };

export default async function AdminSubmissionsPage() {
  await requireModerator();
  const db = createSupabaseServiceClient() ?? (await createSupabaseServerClient());
  if (!db) return <div className="container"><p className="error-state">Supabase non configuré.</p></div>;
  const { data, error } = await db.from('projects').select('*, challenges(*)').in('status', ['submitted', 'in_review']).order('submitted_at', { ascending: true });
  const projects = (data ?? []) as unknown as Project[];
  return (
    <div className="container section">
      <header className="page-hero"><p className="eyebrow">Console admin</p><h1>Revue des soumissions</h1><p>Valide, accepte ou refuse les projets soumis.</p></header>
      {error ? <p className="error-state">{error.message}</p> : null}
      {projects.length === 0 ? <p className="empty-state">Aucune soumission en attente.</p> : (
        <div className="grid">
          {projects.map((project) => (
            <article className="glass-panel detail-section" key={project.id}>
              <div className="card-topline"><StatusBadge status={project.status} /><span>{project.challenges?.title ?? 'Challenge'}</span></div>
              <h2><Link href={`/projects/${project.slug}`}>{project.title}</Link></h2>
              <p>{project.slogan}</p>
              <div className="button-row">
                {(['in_review', 'accepted', 'rejected'] as const).map((status) => (
                  <ArenaForm key={status} action={reviewProjectAction} submitLabel={status === 'accepted' ? 'Accepter' : status === 'rejected' ? 'Refuser' : 'Mettre en revue'}>
                    <input type="hidden" name="project_id" value={project.id} />
                    <input type="hidden" name="status" value={status} />
                    <label>Note interne<input name="note" /></label>
                  </ArenaForm>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
