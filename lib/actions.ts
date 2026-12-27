'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentProfile } from './auth';
import { sendTransactionalEmail } from './email';
import { createSupabaseServerClient, createSupabaseServiceClient } from './supabase/server';
import type { ActionState } from './types';
import {
  challengeSchema,
  evaluationSchema,
  projectSchema,
  reportSchema,
  teamSchema,
} from './validation';

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Action impossible';
}

function refresh() {
  revalidatePath('/', 'layout');
}

async function userContext() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { supabase, user: data.user };
}

async function notify(userId: string, type: string, title: string, body: string) {
  const service = createSupabaseServiceClient();
  if (!service) return;
  await service.from('notifications').insert({ user_id: userId, type, title, body });
}

async function requireRole(roles: Array<string>) {
  const profile = await getCurrentProfile();
  if (!profile || !roles.includes(profile.role)) throw new Error('Permissions insuffisantes');
  return profile;
}

function jsonField(formData: FormData, key: string, fallback: unknown) {
  const value = formData.get(key);
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`Champ ${key} JSON invalide`);
  }
}

function isoField(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? '');
  if (!value) throw new Error(`Champ ${key} requis`);
  return new Date(value).toISOString();
}

function challengeInput(formData: FormData) {
  return challengeSchema.parse({
    title: String(formData.get('title') ?? ''),
    slug: String(formData.get('slug') ?? ''),
    description: String(formData.get('description') ?? ''),
    theme: String(formData.get('theme') ?? ''),
    status: String(formData.get('status') ?? 'draft'),
    registration_opens_at: isoField(formData, 'registration_opens_at'),
    starts_at: isoField(formData, 'starts_at'),
    submission_deadline: isoField(formData, 'submission_deadline'),
    evaluation_starts_at: isoField(formData, 'evaluation_starts_at'),
    evaluation_ends_at: isoField(formData, 'evaluation_ends_at'),
    timezone: String(formData.get('timezone') ?? 'UTC'),
    visual_url: String(formData.get('visual_url') ?? '') || null,
    rules: jsonField(formData, 'rules', []),
    criteria: jsonField(formData, 'criteria', []),
    prizes: jsonField(formData, 'prizes', []),
    faq: jsonField(formData, 'faq', []),
    capacity: String(formData.get('capacity') ?? '') ? Number(formData.get('capacity')) : null,
    evaluation_mode: String(formData.get('evaluation_mode') ?? 'jury'),
    min_team_members: Number(formData.get('min_team_members') ?? 1),
    max_team_members: Number(formData.get('max_team_members') ?? 4),
    allow_individual: formData.get('allow_individual') === 'on',
  });
}

export async function signInAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: 'Supabase non configuré' };
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  refresh();
  redirect('/dashboard');
}

export async function signUpAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: 'Supabase non configuré' };
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');
  const displayName = String(formData.get('display_name') ?? '');
  const username = String(formData.get('username') ?? '');
  if (password.length < 8) return { error: 'Le mot de passe doit contenir au moins 8 caractères' };
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName, username },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/auth/callback`,
    },
  });
  if (error) return { error: error.message };
  return { success: 'Compte créé. Vérifie ton e-mail pour confirmer ton inscription.' };
}

export async function signOutAction(_state: ActionState, _formData: FormData): Promise<ActionState> {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  refresh();
  redirect('/');
}

export async function saveChallengeAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    await requireRole(['admin']);
    const input = challengeInput(formData);
    const id = String(formData.get('id') ?? '');
    const challengeData = {
      title: input.title,
      slug: input.slug,
      description: input.description,
      theme: input.theme,
      visual_url: input.visual_url,
      rules: input.rules,
      criteria: input.criteria,
      prizes: input.prizes,
      faq: input.faq,
      capacity: input.capacity,
      status: input.status,
      registration_opens_at: input.registration_opens_at,
      starts_at: input.starts_at,
      submission_deadline: input.submission_deadline,
      evaluation_starts_at: input.evaluation_starts_at,
      evaluation_ends_at: input.evaluation_ends_at,
      timezone: input.timezone,
    };
    if (id) {
      const { error } = await context.supabase.from('challenges').update(challengeData).eq('id', id);
      if (error) return { error: error.message };
    } else {
      const { error } = await context.supabase.from('challenges').insert({ ...challengeData, created_by: context.user.id });
      if (error) return { error: error.message };
    }
    const challengeId = id || String(formData.get('challenge_id') ?? '');
    if (!challengeId) {
      const { data } = await context.supabase.from('challenges').select('id').eq('slug', input.slug).single();
      if (!data) return { error: 'Challenge introuvable après création' };
      const { error } = await context.supabase
        .from('challenge_settings')
        .update({
          min_team_members: input.min_team_members,
          max_team_members: input.max_team_members,
          allow_individual: input.allow_individual,
          evaluation_mode: input.evaluation_mode,
        })
        .eq('challenge_id', data.id);
      if (error) return { error: error.message };
    } else {
      const { error } = await context.supabase
        .from('challenge_settings')
        .update({
          min_team_members: input.min_team_members,
          max_team_members: input.max_team_members,
          allow_individual: input.allow_individual,
          evaluation_mode: input.evaluation_mode,
        })
        .eq('challenge_id', challengeId);
      if (error) return { error: error.message };
    }
    refresh();
    return { success: id ? 'Challenge mis à jour' : 'Challenge créé' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function registerForChallengeAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const challengeId = String(formData.get('challenge_id') ?? '');
    const { error } = await context.supabase.rpc('register_for_challenge', { p_challenge_id: challengeId });
    if (error) return { error: error.message };
    await notify(context.user.id, 'registration', 'Inscription confirmée', 'Ton inscription à un challenge est confirmée.');
    if (context.user.email) {
      await sendTransactionalEmail({
        to: context.user.email,
        subject: 'Inscription confirmée — Vibe Coding Arena',
        html: '<p>Ton inscription à un challenge est confirmée.</p>',
      });
    }
    refresh();
    return { success: 'Inscription confirmée' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function createTeamAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const input = teamSchema.parse({
      challenge_id: String(formData.get('challenge_id') ?? ''),
      name: String(formData.get('name') ?? ''),
      slug: String(formData.get('slug') ?? ''),
      description: String(formData.get('description') ?? ''),
    });
    const { error } = await context.supabase.rpc('create_team', {
      p_challenge_id: input.challenge_id,
      p_name: input.name,
      p_slug: input.slug,
      p_description: input.description,
    });
    if (error) return { error: error.message };
    await notify(context.user.id, 'team', 'Équipe créée', `Ton équipe ${input.name} a été créée.`);
    refresh();
    return { success: 'Équipe créée' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function acceptInvitationAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const { error } = await context.supabase.rpc('accept_invitation', {
      p_invitation_id: String(formData.get('invitation_id') ?? ''),
    });
    if (error) return { error: error.message };
    await notify(context.user.id, 'invitation', 'Invitation acceptée', 'Tu as rejoint l’équipe.');
    refresh();
    return { success: 'Invitation acceptée' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function respondToInvitationAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const { error } = await context.supabase.rpc('respond_to_invitation', {
      p_invitation_id: String(formData.get('invitation_id') ?? ''),
      p_status: String(formData.get('status') ?? ''),
    });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Invitation mise à jour' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function leaveTeamAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const { error } = await context.supabase.rpc('leave_team', {
      p_team_id: String(formData.get('team_id') ?? ''),
    });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Tu as quitté l’équipe' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function removeTeamMemberAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const { error } = await context.supabase.rpc('remove_team_member', {
      p_team_id: String(formData.get('team_id') ?? ''),
      p_user_id: String(formData.get('user_id') ?? ''),
    });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Membre retiré' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function inviteMemberAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const teamId = String(formData.get('team_id') ?? '');
    const email = String(formData.get('email') ?? '');
    const { data: team } = await context.supabase.from('teams').select('*').eq('id', teamId).single();
    if (!team || team.captain_id !== context.user.id) return { error: 'Capitaine requis' };
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: invitation, error } = await context.supabase
      .from('invitations')
      .insert({
        challenge_id: team.challenge_id,
        team_id: teamId,
        email,
        invited_by: context.user.id,
        expires_at: expiresAt,
      })
      .select('id')
      .single();
    if (error) return { error: error.message };
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
    const emailResult = await sendTransactionalEmail({
      to: email,
      subject: 'Invitation à rejoindre une équipe',
      html: `<p>Rejoins l’équipe sur <a href="${appUrl}/teams?invitation=${invitation.id}">Vibe Coding Arena</a>.</p>`,
    });
    refresh();
    if (!emailResult.ok) return { error: `Invitation créée, mais e-mail non envoyé : ${emailResult.error}` };
    return { success: 'Invitation envoyée' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function createProjectAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const input = projectSchema.parse({
      challenge_id: String(formData.get('challenge_id') ?? ''),
      team_id: String(formData.get('team_id') ?? '') || null,
      title: String(formData.get('title') ?? ''),
      slug: String(formData.get('slug') ?? ''),
      slogan: String(formData.get('slogan') ?? ''),
      description: String(formData.get('description') ?? ''),
      problem: String(formData.get('problem') ?? ''),
      solution: String(formData.get('solution') ?? ''),
      features: jsonField(formData, 'features', []),
      technologies: jsonField(formData, 'technologies', []),
      demo_url: String(formData.get('demo_url') ?? '') || null,
      source_url: String(formData.get('source_url') ?? '') || null,
    });
    if (input.team_id) {
      const { data: membership } = await context.supabase
        .from('team_members')
        .select('id')
        .eq('team_id', input.team_id)
        .eq('user_id', context.user.id)
        .maybeSingle();
      if (!membership) return { error: 'Tu n’es pas membre de cette équipe' };
    }
    let media: Array<{ type: string; url: string }> = [];
    const file = formData.get('media');
    if (file instanceof File && file.size > 0) {
      if (file.size > 5 * 1024 * 1024) return { error: 'Fichier trop volumineux (5 Mo maximum)' };
      if (!['image/jpeg', 'image/png', 'image/webp', 'video/mp4'].includes(file.type)) {
        return { error: 'Type de fichier non autorisé' };
      }
      const service = createSupabaseServiceClient();
      if (!service) return { error: 'Stockage Supabase non configuré' };
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${context.user.id}/${crypto.randomUUID()}-${safeName}`;
      const { error } = await service.storage.from('project-media').upload(path, file, { contentType: file.type });
      if (error) return { error: error.message };
      media = [{ type: file.type, url: path }];
    }
    const { error } = await context.supabase.from('projects').insert({
      challenge_id: input.challenge_id,
      team_id: input.team_id,
      user_id: input.team_id ? null : context.user.id,
      created_by: context.user.id,
      title: input.title,
      slug: input.slug,
      slogan: input.slogan,
      description: input.description,
      problem: input.problem,
      solution: input.solution,
      features: input.features,
      technologies: input.technologies,
      media,
      demo_url: input.demo_url,
      source_url: input.source_url,
    });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Projet créé. Tu peux maintenant le soumettre.' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function submitProjectAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const projectId = String(formData.get('project_id') ?? '');
    const { error } = await context.supabase.rpc('submit_project', { p_project_id: projectId });
    if (error) return { error: error.message };
    await notify(context.user.id, 'submission', 'Projet soumis', 'Ta soumission a bien été enregistrée.');
    if (context.user.email) {
      await sendTransactionalEmail({
        to: context.user.email,
        subject: 'Projet soumis — Vibe Coding Arena',
        html: '<p>Ta soumission a bien été enregistrée.</p>',
      });
    }
    refresh();
    return { success: 'Projet soumis' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function withdrawProjectAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const { error } = await context.supabase
      .from('projects')
      .update({ status: 'withdrawn', updated_at: new Date().toISOString() })
      .eq('id', String(formData.get('project_id') ?? ''))
      .eq('created_by', context.user.id);
    if (error) return { error: error.message };
    refresh();
    return { success: 'Projet retiré' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function evaluateProjectAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const input = evaluationSchema.parse({
      project_id: String(formData.get('project_id') ?? ''),
      criteria: jsonField(formData, 'criteria', {}),
      score: Number(formData.get('score') ?? 0),
      comment: String(formData.get('comment') ?? ''),
    });
    const { error } = await context.supabase.rpc('evaluate_project', {
      p_project_id: input.project_id,
      p_criteria: input.criteria,
      p_score: input.score,
      p_comment: input.comment,
    });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Évaluation enregistrée' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function voteProjectAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const { error } = await context.supabase.rpc('cast_vote', {
      p_project_id: String(formData.get('project_id') ?? ''),
    });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Vote enregistré' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function reviewProjectAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requireRole(['admin', 'moderator']);
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const projectId = String(formData.get('project_id') ?? '');
    const { error } = await context.supabase.rpc('review_project', {
      p_project_id: projectId,
      p_status: String(formData.get('status') ?? ''),
      p_note: String(formData.get('note') ?? ''),
    });
    if (error) return { error: error.message };
    const { data: project } = await context.supabase.from('projects').select('created_by').eq('id', projectId).single();
    if (project) await notify(project.created_by, 'review', 'Revue de projet', `Ton projet a été marqué ${String(formData.get('status') ?? '')}.`);
    refresh();
    return { success: 'Revue enregistrée' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function publishResultsAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    await requireRole(['admin']);
    const challengeId = String(formData.get('challenge_id') ?? '');
    const { error } = await context.supabase
      .from('challenges')
      .update({ status: 'finished', results_announced_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', challengeId);
    if (error) return { error: error.message };
    const { data: registrations } = await context.supabase
      .from('challenge_registrations')
      .select('user_id')
      .eq('challenge_id', challengeId);
    for (const registration of registrations ?? []) {
      await notify(registration.user_id, 'results', 'Résultats publiés', 'Les résultats du challenge sont disponibles.');
    }
    const service = createSupabaseServiceClient();
    if (service) {
      await service.from('audit_logs').insert({
        actor_id: context.user.id,
        action: 'challenge.results_published',
        resource_type: 'challenge',
        resource_id: challengeId,
      });
    }
    refresh();
    return { success: 'Résultats publiés' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function createReportAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const input = reportSchema.parse({
      resource_type: String(formData.get('resource_type') ?? ''),
      resource_id: String(formData.get('resource_id') ?? ''),
      reason: String(formData.get('reason') ?? ''),
    });
    const { error } = await context.supabase.from('reports').insert({
      reporter_id: context.user.id,
      resource_type: input.resource_type,
      resource_id: input.resource_id,
      reason: input.reason,
    });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Signalement envoyé' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function markNotificationsReadAction(_state: ActionState, _formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const { error } = await context.supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', context.user.id)
      .is('read_at', null);
    if (error) return { error: error.message };
    refresh();
    return { success: 'Notifications marquées comme lues' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function updateProfileAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    const { error } = await context.supabase
      .from('profiles')
      .update({
        display_name: String(formData.get('display_name') ?? ''),
        username: String(formData.get('username') ?? '') || null,
        bio: String(formData.get('bio') ?? ''),
        privacy: {
          profile: formData.get('privacy_profile') === 'on',
          projects: formData.get('privacy_projects') === 'on',
        },
        updated_at: new Date().toISOString(),
      })
      .eq('id', context.user.id);
    if (error) return { error: error.message };
    refresh();
    return { success: 'Profil mis à jour' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function updateReportAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    await requireRole(['admin', 'moderator']);
    const { error } = await context.supabase
      .from('reports')
      .update({
        status: String(formData.get('status') ?? ''),
        internal_note: String(formData.get('internal_note') ?? ''),
        action_taken: String(formData.get('action_taken') ?? ''),
        assigned_to: context.user.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', String(formData.get('report_id') ?? ''));
    if (error) return { error: error.message };
    refresh();
    return { success: 'Signalement mis à jour' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function createAnnouncementAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    await requireRole(['admin']);
    const challengeId = String(formData.get('challenge_id') ?? '');
    const { error } = await context.supabase.from('announcements').insert({
      challenge_id: challengeId || null,
      title: String(formData.get('title') ?? ''),
      body: String(formData.get('body') ?? ''),
      created_by: context.user.id,
    });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Announcement publié' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function resetPasswordAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: 'Supabase non configuré' };
  const email = String(formData.get('email') ?? '');
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/auth/callback?next=/reset-password`,
  });
  if (error) return { error: error.message };
  return { success: 'Si ce compte existe, un e-mail de réinitialisation a été envoyé.' };
}

export async function updatePasswordAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { error: 'Supabase non configuré' };
    const password = String(formData.get('password') ?? '');
    if (password.length < 8) return { error: 'Le mot de passe doit contenir au moins 8 caractères' };
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: error.message };
    refresh();
    return { success: 'Mot de passe mis à jour' };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function deleteAccountAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const context = await userContext();
    if (!context) return { error: 'Connexion requise' };
    if (formData.get('confirm_delete') !== 'on') return { error: 'Confirme la suppression du compte' };
    const service = createSupabaseServiceClient();
    if (!service) return { error: 'Suppression du compte non configurée' };
    const { error } = await service.auth.admin.deleteUser(context.user.id);
    if (error) return { error: error.message };
    await context.supabase.auth.signOut();
    refresh();
    return { success: 'Compte supprimé' };
  } catch (error) {
    return { error: message(error) };
  }
}
