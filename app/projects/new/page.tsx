import type { Metadata } from 'next';
import { ArenaForm } from '@/components/arena-form';
import { createProjectAction } from '@/lib/actions';
import { requireUser } from '@/lib/auth';
import { getChallenges } from '@/lib/data';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Team } from '@/lib/types';

export const metadata: Metadata = { title: 'Nouveau projet' };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ challenge?: string }> }) {
  const user = await requireUser();
  const { challenge: selectedChallenge } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <div className="container"><p className="error-state">Supabase non configuré.</p></div>;
  const { data: memberships } = await supabase.from('team_members').select('team_id').eq('user_id', user.id);
  const teamIds = (memberships ?? []).map((membership) => membership.team_id);
  const [challengesResult, teamsResponse] = await Promise.all([
    getChallenges(),
    teamIds.length > 0 ? supabase.from('teams').select('*').in('id', teamIds) : Promise.resolve({ data: [] }),
  ]);
  const teams = (teamsResponse.data ?? []) as Team[];
  return (
    <div className="container section">
      <header className="page-hero">
        <p className="eyebrow">Soumission</p>
        <h1>Créer un projet</h1>
        <p>Décris ton projet, ajoute ses technologies et téléverse un média. Tu pourras ensuite le soumettre avant la deadline.</p>
      </header>
      <ArenaForm action={createProjectAction} submitLabel="Créer le projet">
        <div className="form-grid">
          <label>Challenge
            <select name="challenge_id" required defaultValue={selectedChallenge ?? ''}>
              <option value="" disabled>Sélectionner</option>
              {challengesResult.data.map((challenge) => <option key={challenge.id} value={challenge.id}>{challenge.title}</option>)}
            </select>
          </label>
          <label>Équipe (facultatif)
            <select name="team_id" defaultValue="">
              <option value="">Participation individuelle</option>
              {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
            </select>
          </label>
        </div>
        <div className="form-grid">
          <label>Titre<input name="title" required /></label>
          <label>Slug<input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" /></label>
        </div>
        <label>Slogan<input name="slogan" /></label>
        <label>Description<textarea name="description" required /></label>
        <div className="form-grid">
          <label>Problème<textarea name="problem" /></label>
          <label>Solution<textarea name="solution" /></label>
        </div>
        <div className="form-grid">
          <label>Fonctionnalités (JSON)<textarea name="features" defaultValue={'["Fonctionnalité principale"]'} /></label>
          <label>Technologies (JSON)<textarea name="technologies" defaultValue={'["Next.js", "Supabase"]'} /></label>
        </div>
        <div className="form-grid">
          <label>URL de démo<input name="demo_url" type="url" /></label>
          <label>URL du dépôt source<input name="source_url" type="url" /></label>
        </div>
        <label>Média (image ou vidéo, 5 Mo max)<input name="media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" /></label>
      </ArenaForm>
    </div>
  );
}
