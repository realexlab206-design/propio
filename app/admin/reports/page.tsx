import type { Metadata } from 'next';
import { ArenaForm } from '@/components/arena-form';
import { updateReportAction } from '@/lib/actions';
import { requireModerator } from '@/lib/auth';
import { createSupabaseServerClient, createSupabaseServiceClient } from '@/lib/supabase/server';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Admin — Signalements' };

type ReportRow = {
  id: string;
  resource_type: string;
  resource_id: string;
  reason: string;
  status: string;
  created_at: string;
};

export default async function AdminReportsPage() {
  await requireModerator();
  const db = createSupabaseServiceClient() ?? (await createSupabaseServerClient());
  if (!db) return <div className="container"><p className="error-state">Supabase non configuré.</p></div>;
  const { data, error } = await db.from('reports').select('*').in('status', ['open', 'in_review']).order('created_at', { ascending: false });
  const reports = (data ?? []) as ReportRow[];
  return (
    <div className="container section">
      <header className="page-hero"><p className="eyebrow">Console admin</p><h1>Modération</h1><p>Traite les signalements de profils, projets, commentaires et votes.</p></header>
      {error ? <p className="error-state">{error.message}</p> : null}
      {reports.length === 0 ? <p className="empty-state">Aucun signalement ouvert.</p> : (
        <div className="grid">
          {reports.map((report) => (
            <article className="glass-panel detail-section" key={report.id}>
              <p className="eyebrow">{report.resource_type} — {report.status}</p>
              <p>{report.reason}</p>
              <p className="muted">{formatDate(report.created_at)} — {report.resource_id}</p>
              <ArenaForm action={updateReportAction} submitLabel="Mettre à jour le signalement">
                <input type="hidden" name="report_id" value={report.id} />
                <label>Statut
                  <select name="status" defaultValue={report.status}>
                    {['open', 'in_review', 'resolved', 'dismissed'].map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
                <label>Note interne<textarea name="internal_note" /></label>
                <label>Action prise<textarea name="action_taken" /></label>
              </ArenaForm>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
