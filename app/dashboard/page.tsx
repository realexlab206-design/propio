import type { Metadata } from 'next';
import Link from 'next/link';
import { ArenaForm } from '@/components/arena-form';
import { RealtimeNotifications } from '@/components/realtime-notifications';
import { StatusBadge } from '@/components/status-badge';
import {
  deleteAccountAction,
  leaveTeamAction,
  markNotificationsReadAction,
  signOutAction,
  submitProjectAction,
  updateProfileAction,
  withdrawProjectAction,
} from '@/lib/actions';
import { getCurrentProfile, requireUser } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ArenaNotification, Challenge, Project, Team } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Espace membre' };

export default async function DashboardPage() {
  const user = await requireUser();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <div className="container"><p className="error-state">Supabase non configuré.</p></div>;
  const { data: memberships } = await supabase.from('team_members').select('team_id').eq('user_id', user.id);
  const teamIds = (memberships ?? []).map((membership) => membership.team_id);
  const [profile, registrationsResponse, teamsResponse, projectsResponse, notificationsResponse] = await Promise.all([
    getCurrentProfile(),
    supabase.from('challenge_registrations').select('*, challenges(*)').eq('user_id', user.id),
    teamIds.length > 0
      ? supabase.from('teams').select('*, team_members(*)').in('id', teamIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.from('projects').select('*, challenges(*)').eq('created_by', user.id).order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
  ]);
  const registrations = (registrationsResponse.data ?? []) as Array<{ id: string; status: string; challenges?: Challenge }>;
  const teams = (teamsResponse.data ?? []) as Team[];
  const projects = (projectsResponse.data ?? []) as Project[];
  const notifications = (notificationsResponse.data ?? []) as ArenaNotification[];
  return (
    <div className="container section">
      <RealtimeNotifications userId={user.id} />
      <header className="page-hero">
        <p className="eyebrow">Espace membre</p>
        <h1>Bonjour {profile?.display_name || user.email}</h1>
        <p>{user.email}</p>
        <ArenaForm action={signOutAction} submitLabel="Se déconnecter" />
      </header>
      <div className="dashboard-grid">
        <section className="glass-panel detail-section">
          <h2>Mon profil</h2>
          <ArenaForm action={updateProfileAction} submitLabel="Mettre à jour le profil">
            <label>Nom public<input name="display_name" defaultValue={profile?.display_name ?? ''} /></label>
            <label>Identifiant<input name="username" defaultValue={profile?.username ?? ''} /></label>
            <label>Bio<textarea name="bio" defaultValue={profile?.bio ?? ''} /></label>
            <label className="checkbox-label"><input name="privacy_profile" type="checkbox" defaultChecked={profile?.privacy?.profile ?? true} /> Profil public</label>
            <label className="checkbox-label"><input name="privacy_projects" type="checkbox" defaultChecked={profile?.privacy?.projects ?? true} /> Projets publics</label>
          </ArenaForm>
          <ArenaForm action={deleteAccountAction} submitLabel="Supprimer mon compte">
            <label className="checkbox-label"><input name="confirm_delete" type="checkbox" required /> Je confirme la suppression définitive de mon compte</label>
          </ArenaForm>
        </section>
        <section className="glass-panel detail-section">
          <h2>Mes inscriptions</h2>
          {registrations.length === 0 ? <p className="empty-state">Tu n’es inscrit à aucun challenge.</p> : (
            <ul className="notification-list">
              {registrations.map((registration) => (
                <li key={registration.id}>
                  <Link href={`/challenges/${registration.challenges?.slug ?? ''}`}>{registration.challenges?.title ?? 'Challenge'}</Link>
                  <StatusBadge status={registration.status} />
                </li>
              ))}
            </ul>
          )}
          <Link className="text-link" href="/challenges">Découvrir un challenge →</Link>
        </section>
        <section className="glass-panel detail-section">
          <h2>Mes équipes</h2>
          {teams.length === 0 ? <p className="empty-state">Tu n’as pas encore d’équipe.</p> : (
            <ul className="notification-list">
              {teams.map((team) => (
                <li key={team.id}>
                  <strong>{team.name}</strong>
                  <span>{team.members?.length ?? 0} membre(s)</span>
                  <ArenaForm action={leaveTeamAction} submitLabel="Quitter l’équipe">
                    <input type="hidden" name="team_id" value={team.id} />
                  </ArenaForm>
                </li>
              ))}
            </ul>
          )}
          <Link className="text-link" href="/teams">Gérer mes équipes →</Link>
        </section>
        <section className="glass-panel detail-section">
          <h2>Mes projets</h2>
          {projects.length === 0 ? <p className="empty-state">Tu n’as pas encore de projet.</p> : (
            <ul className="notification-list">
              {projects.map((project) => (
                <li key={project.id}>
                  <Link href={`/projects/${project.slug}`}>{project.title}</Link>
                  <StatusBadge status={project.status} />
                  {project.status === 'draft' || project.status === 'submitted' ? (
                    <ArenaForm action={submitProjectAction} submitLabel="Soumettre">
                      <input type="hidden" name="project_id" value={project.id} />
                    </ArenaForm>
                  ) : null}
                  {project.status !== 'withdrawn' && project.status !== 'accepted' ? (
                    <ArenaForm action={withdrawProjectAction} submitLabel="Retirer">
                      <input type="hidden" name="project_id" value={project.id} />
                    </ArenaForm>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <Link className="text-link" href="/projects/new">Créer un projet →</Link>
        </section>
      </div>
      <section className="glass-panel detail-section section">
        <div className="section-heading"><h2>Notifications</h2><ArenaForm action={markNotificationsReadAction} submitLabel="Tout marquer comme lu" /></div>
        {notifications.length === 0 ? <p className="empty-state">Aucune notification.</p> : (
          <ul className="notification-list">
            {notifications.map((notification) => (
              <li key={notification.id}>
                <strong>{notification.title}</strong>
                <p>{notification.body}</p>
                <time>{formatDate(notification.created_at)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
