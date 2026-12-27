import { saveChallengeAction } from '@/lib/actions';
import type { Challenge } from '@/lib/types';
import { ArenaForm } from './arena-form';

function inputDate(value?: string) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 16);
}

export function ChallengeForm({ challenge }: { challenge?: Challenge }) {
  return (
    <ArenaForm action={saveChallengeAction} submitLabel={challenge ? 'Mettre à jour le challenge' : 'Créer le challenge'}>
      {challenge ? <input type="hidden" name="id" value={challenge.id} /> : null}
      {challenge ? <input type="hidden" name="challenge_id" value={challenge.id} /> : null}
      <div className="form-grid">
        <label>Titre<input name="title" required defaultValue={challenge?.title} /></label>
        <label>Slug<input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" defaultValue={challenge?.slug} /></label>
      </div>
      <label>Description<textarea name="description" defaultValue={challenge?.description} /></label>
      <div className="form-grid">
        <label>Thème<input name="theme" defaultValue={challenge?.theme} /></label>
        <label>Visuel URL<input name="visual_url" type="url" defaultValue={challenge?.visual_url ?? ''} /></label>
      </div>
      <div className="form-grid">
        <label>Statut
          <select name="status" defaultValue={challenge?.status ?? 'draft'}>
            {['draft', 'upcoming', 'registrations_open', 'in_progress', 'evaluating', 'finished', 'archived'].map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </label>
        <label>Capacité<input name="capacity" type="number" min="1" defaultValue={challenge?.capacity ?? ''} /></label>
      </div>
      <div className="form-grid">
        <label>Ouverture des inscriptions<input name="registration_opens_at" type="datetime-local" required defaultValue={inputDate(challenge?.registration_opens_at)} /></label>
        <label>Début<input name="starts_at" type="datetime-local" required defaultValue={inputDate(challenge?.starts_at)} /></label>
        <label>Deadline de soumission<input name="submission_deadline" type="datetime-local" required defaultValue={inputDate(challenge?.submission_deadline)} /></label>
        <label>Début de l’évaluation<input name="evaluation_starts_at" type="datetime-local" required defaultValue={inputDate(challenge?.evaluation_starts_at)} /></label>
        <label>Fin de l’évaluation<input name="evaluation_ends_at" type="datetime-local" required defaultValue={inputDate(challenge?.evaluation_ends_at)} /></label>
        <label>Fuseau<input name="timezone" defaultValue={challenge?.timezone ?? 'UTC'} /></label>
      </div>
      <div className="form-grid">
        <label>Mode d’évaluation
          <select name="evaluation_mode" defaultValue={challenge?.challenge_settings?.evaluation_mode ?? 'jury'}>
            {['jury', 'community', 'hybrid', 'none'].map((mode) => <option key={mode} value={mode}>{mode}</option>)}
          </select>
        </label>
        <label>Membres min<input name="min_team_members" type="number" min="1" defaultValue={challenge?.challenge_settings?.min_team_members ?? 1} /></label>
        <label>Membres max<input name="max_team_members" type="number" min="1" defaultValue={challenge?.challenge_settings?.max_team_members ?? 4} /></label>
        <label className="checkbox-label"><input name="allow_individual" type="checkbox" defaultChecked={challenge?.challenge_settings?.allow_individual ?? true} /> Participation individuelle</label>
      </div>
      <label>Règles (JSON)<textarea name="rules" defaultValue={JSON.stringify(challenge?.rules ?? [], null, 2)} /></label>
      <label>Critères (JSON)<textarea name="criteria" defaultValue={JSON.stringify(challenge?.criteria ?? [], null, 2)} /></label>
      <label>Prix (JSON)<textarea name="prizes" defaultValue={JSON.stringify(challenge?.prizes ?? [], null, 2)} /></label>
      <label>FAQ (JSON)<textarea name="faq" defaultValue={JSON.stringify(challenge?.faq ?? [], null, 2)} /></label>
    </ArenaForm>
  );
}
