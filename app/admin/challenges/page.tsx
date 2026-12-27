import type { Metadata } from 'next';
import { ArenaForm } from '@/components/arena-form';
import { ChallengeForm } from '@/components/challenge-form';
import { createAnnouncementAction } from '@/lib/actions';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServerClient, createSupabaseServiceClient } from '@/lib/supabase/server';
import type { Challenge } from '@/lib/types';

export const metadata: Metadata = { title: 'Admin — Challenges' };

export default async function AdminChallengesPage() {
  await requireAdmin();
  const db = createSupabaseServiceClient() ?? (await createSupabaseServerClient());
  if (!db) return <div className="container"><p className="error-state">Supabase non configuré.</p></div>;
  const { data, error } = await db.from('challenges').select('*, challenge_settings(*)').order('created_at', { ascending: false });
  const challenges = (data ?? []) as unknown as Challenge[];
  return (
    <div className="container section">
      <header className="page-hero"><p className="eyebrow">Console admin</p><h1>Challenges</h1><p>Crée et configure les challenges, leurs dates, règles, critères et paramètres d’équipe.</p></header>
      {error ? <p className="error-state">{error.message}</p> : null}
      <section className="glass-panel detail-section">
        <h2>Nouveau challenge</h2>
        <ChallengeForm />
      </section>
      <section className="section">
        <h2>Challenges existants</h2>
        <div className="grid">
          {challenges.map((challenge) => (
            <details className="glass-panel detail-section" key={challenge.id}>
              <summary>{challenge.title} — {challenge.status}</summary>
              <ChallengeForm challenge={challenge} />
            </details>
          ))}
        </div>
      </section>
      <section className="glass-panel detail-section">
        <h2>Nouvelle announcement</h2>
        <ArenaForm action={createAnnouncementAction} submitLabel="Publier l’annonce">
          <label>Challenge (facultatif)
            <select name="challenge_id" defaultValue="">
              <option value="">Tous les challenges</option>
              {challenges.map((challenge) => <option key={challenge.id} value={challenge.id}>{challenge.title}</option>)}
            </select>
          </label>
          <label>Titre<input name="title" required /></label>
          <label>Message<textarea name="body" required /></label>
        </ArenaForm>
      </section>
    </div>
  );
}
