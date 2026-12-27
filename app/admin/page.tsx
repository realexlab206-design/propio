import type { Metadata } from 'next';
import Link from 'next/link';
import { ArenaForm } from '@/components/arena-form';
import { publishResultsAction } from '@/lib/actions';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServerClient, createSupabaseServiceClient } from '@/lib/supabase/server';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Administration' };

type ChallengeRow = { id: string; title: string; slug: string; status: string };
type AuditRow = { id: number; action: string; resource_type: string; created_at: string };

export default async function AdminPage() {
  await requireAdmin();
  const db = createSupabaseServiceClient() ?? (await createSupabaseServerClient());
  if (!db) return <div className="container"><p className="error-state">Supabase non configuré.</p></div>;
  const [challengesResponse, registrations, teams, pendingProjects, openReports, auditResponse, challenges] = await Promise.all([
    db.from('challenges').select('*', { count: 'exact', head: true }),
    db.from('challenge_registrations').select('*', { count: 'exact', head: true }),
    db.from('teams').select('*', { count: 'exact', head: true }),
    db.from('projects').select('*', { count: 'exact', head: true }).in('status', ['submitted', 'in_review']),
    db.from('reports').select('*', { count: 'exact', head: true }).in('status', ['open', 'in_review']),
    db.from('audit_logs').select('id, action, resource_type, created_at').order('created_at', { ascending: false }).limit(10),
    db.from('challenges').select('id, title, slug, status').order('created_at', { ascending: false }),
  ]);
  const metrics = [
    ['Challenges', challengesResponse.count ?? 0, '/admin/challenges'],
    ['Inscriptions', registrations.count ?? 0, '/admin'],
    ['Équipes', teams.count ?? 0, '/admin'],
    ['Soumissions en attente', pendingProjects.count ?? 0, '/admin/submissions'],
    ['Signalements ouverts', openReports.count ?? 0, '/admin/reports'],
  ] as const;
  const auditLogs = (auditResponse.data ?? []) as AuditRow[];
  const challengeRows = (challenges.data ?? []) as ChallengeRow[];
  return (
    <div className="container section">
      <header className="page-hero"><p className="eyebrow">Console admin</p><h1>Administration</h1><p>Supervise les challenges, les inscriptions, les soumissions et la modération.</p></header>
      <div className="grid grid-3">
        {metrics.map(([label, value, href]) => (
          <Link className="card" href={href} key={label}><p className="eyebrow">{label}</p><h2>{value}</h2><span className="text-link">Ouvrir →</span></Link>
        ))}
      </div>
      <section className="glass-panel detail-section section">
        <h2>Dernières actions d’audit</h2>
        {auditLogs.length === 0 ? <p className="empty-state">Aucune action journalisée.</p> : (
          <table className="admin-table"><thead><tr><th>Date</th><th>Action</th><th>Ressource</th></tr></thead><tbody>{auditLogs.map((log) => <tr key={log.id}><td>{formatDate(log.created_at)}</td><td>{log.action}</td><td>{log.resource_type}</td></tr>)}</tbody></table>
        )}
      </section>
      <section className="glass-panel detail-section">
        <h2>Challenges</h2>
        <ul className="notification-list">
          {challengeRows.map((challenge) => (
            <li key={challenge.id}>
              <Link href={`/challenges/${challenge.slug}`}>{challenge.title}</Link> — {challenge.status}
              {challenge.status === 'evaluating' || challenge.status === 'in_progress' ? (
                <ArenaForm action={publishResultsAction} submitLabel="Publier les résultats">
                  <input type="hidden" name="challenge_id" value={challenge.id} />
                </ArenaForm>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
