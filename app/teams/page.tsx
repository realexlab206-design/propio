import type { Metadata } from 'next';
import { ArenaForm } from '@/components/arena-form';
import { acceptInvitationAction, createTeamAction, inviteMemberAction, removeTeamMemberAction, respondToInvitationAction } from '@/lib/actions';
import { requireUser } from '@/lib/auth';
import { getChallenges } from '@/lib/data';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Team } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Équipes' };

export default async function TeamsPage({ searchParams }: { searchParams: Promise<{ challenge?: string; invitation?: string }> }) {
  const user = await requireUser();
  const { challenge: selectedChallenge, invitation: selectedInvitation } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <div className="container"><p className="error-state">Supabase non configuré.</p></div>;
  const { data: memberships } = await supabase.from('team_members').select('team_id').eq('user_id', user.id);
  const teamIds = (memberships ?? []).map((membership) => membership.team_id);
  const invitationFilter = user.email
    ? `user_id.eq.${user.id},email.eq.${user.email},invited_by.eq.${user.id}`
    : `user_id.eq.${user.id},invited_by.eq.${user.id}`;
  const [challengesResult, teamsResponse, invitationsResponse] = await Promise.all([
    getChallenges(),
    teamIds.length > 0 ? supabase.from('teams').select('*, team_members(*)').in('id', teamIds) : Promise.resolve({ data: [] }),
    supabase.from('invitations').select('*').or(invitationFilter).order('created_at', { ascending: false }),
  ]);
  const challenges = challengesResult.data;
  const teams = (teamsResponse.data ?? []) as Team[];
  const invitations = invitationsResponse.data ?? [];
  return (
    <div className="container section">
      <header className="page-hero">
        <p className="eyebrow">Équipes</p>
        <h1>Forme ton équipe</h1>
        <p>Crée une équipe, invite des membres et gère ta participation. Une seule équipe par challenge est autorisée en base.</p>
      </header>
      {challengesResult.demo ? <p className="demo-banner">Mode démo : la création d’équipe nécessite Supabase.</p> : null}
      <div className="dashboard-grid">
        <section className="glass-panel detail-section">
          <h2>Créer une équipe</h2>
          <ArenaForm action={createTeamAction} submitLabel="Créer l’équipe">
            <label>Challenge
              <select name="challenge_id" required defaultValue={selectedChallenge ?? ''}>
                <option value="" disabled>Sélectionner</option>
                {challenges.map((challenge) => <option key={challenge.id} value={challenge.id}>{challenge.title}</option>)}
              </select>
            </label>
            <label>Nom de l’équipe<input name="name" required /></label>
            <label>Slug<input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" /></label>
            <label>Description<textarea name="description" /></label>
          </ArenaForm>
        </section>
        <section className="glass-panel detail-section">
          <h2>Mes équipes</h2>
          {teams.length === 0 ? <p className="empty-state">Aucune équipe.</p> : teams.map((team) => (
            <article className="detail-section" key={team.id}>
              <h3>{team.name}</h3>
              <p>{team.description}</p>
              <ul>{team.members?.map((member) => <li key={member.user_id}>{member.user_id} — {member.role}</li>)}</ul>
              {team.captain_id === user.id ? (
                <ArenaForm action={inviteMemberAction} submitLabel="Inviter par e-mail">
                  <input type="hidden" name="team_id" value={team.id} />
                  <label>E-mail du membre<input name="email" type="email" required /></label>
                </ArenaForm>
              ) : null}
              {team.captain_id === user.id ? team.members?.filter((member) => member.role !== 'captain').map((member) => (
                <ArenaForm key={member.user_id} action={removeTeamMemberAction} submitLabel="Retirer ce membre">
                  <input type="hidden" name="team_id" value={team.id} />
                  <input type="hidden" name="user_id" value={member.user_id} />
                </ArenaForm>
              )) : null}
            </article>
          ))}
        </section>
      </div>
      <section className="glass-panel detail-section section">
        <h2>Invitations</h2>
        {invitations.length === 0 ? <p className="empty-state">Aucune invitation.</p> : (
          <ul className="notification-list">
            {invitations.map((invitation) => (
              <li key={invitation.id}>
                <strong>{invitation.email}</strong>
                <p>Statut : {invitation.status} — expire le {formatDate(invitation.expires_at)}</p>
                {invitation.status === 'pending' && (invitation.user_id === user.id || invitation.email === user.email) ? (
                  <>
                    <ArenaForm action={acceptInvitationAction} submitLabel="Accepter">
                      <input type="hidden" name="invitation_id" value={invitation.id} />
                    </ArenaForm>
                    <ArenaForm action={respondToInvitationAction} submitLabel="Refuser">
                      <input type="hidden" name="invitation_id" value={invitation.id} />
                      <input type="hidden" name="status" value="declined" />
                    </ArenaForm>
                  </>
                ) : null}
                {invitation.status === 'pending' && invitation.invited_by === user.id ? (
                  <ArenaForm action={respondToInvitationAction} submitLabel="Annuler">
                    <input type="hidden" name="invitation_id" value={invitation.id} />
                    <input type="hidden" name="status" value="cancelled" />
                  </ArenaForm>
                ) : null}
                {selectedInvitation === invitation.id ? <p className="form-message success">Invitation sélectionnée.</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
