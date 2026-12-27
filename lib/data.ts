import { createClient } from '@supabase/supabase-js';
import { demoChallenges, demoProjects } from './demo';
import { createSupabaseServiceClient } from './supabase/server';
import type { Challenge, DataResult, Project, ProjectVersion } from './types';

function getPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function getChallenges(): Promise<DataResult<Challenge[]>> {
  const supabase = getPublicClient();
  if (!supabase) return { data: demoChallenges, demo: true };
  const { data, error } = await supabase
    .from('challenges')
    .select('*, challenge_settings(*)')
    .order('starts_at', { ascending: false });
  if (error) return { data: [], demo: false, error: error.message };
  return { data: (data ?? []) as unknown as Challenge[], demo: false };
}

export async function getChallengeBySlug(slug: string): Promise<DataResult<Challenge | null>> {
  const result = await getChallenges();
  if (result.error) return { data: null, demo: result.demo, error: result.error };
  return { ...result, data: result.data.find((challenge) => challenge.slug === slug) ?? null };
}

export async function getProjects(): Promise<DataResult<Project[]>> {
  const supabase = getPublicClient();
  if (!supabase) return { data: demoProjects, demo: true };
  const [projectsResponse, votesResponse] = await Promise.all([
    supabase.from('projects').select('*, challenges(*, challenge_settings(*))').order('created_at', { ascending: false }),
    supabase.from('votes').select('project_id'),
  ]);
  if (projectsResponse.error) return { data: [], demo: false, error: projectsResponse.error.message };
  const counts = new Map<string, number>();
  (votesResponse.data ?? []).forEach((vote) => {
    counts.set(vote.project_id, (counts.get(vote.project_id) ?? 0) + 1);
  });
  const projects = (projectsResponse.data ?? []) as unknown as Project[];
  const service = createSupabaseServiceClient();
  const data = await Promise.all(
    projects.map(async (project) => ({
      ...project,
      votes: counts.get(project.id) ?? project.votes ?? 0,
      media: await Promise.all(
        project.media.map(async (media) => {
          if (!service || /^https?:\/\//.test(media.url)) return media;
          const { data: signed } = await service.storage.from('project-media').createSignedUrl(media.url, 3600);
          return signed?.signedUrl ? { ...media, url: signed.signedUrl } : media;
        }),
      ),
    })),
  );
  return { data, demo: false };
}

export async function getProjectBySlug(slug: string): Promise<DataResult<Project | null>> {
  const result = await getProjects();
  if (result.error) return { data: null, demo: result.demo, error: result.error };
  return { ...result, data: result.data.find((project) => project.slug === slug) ?? null };
}

export async function getAnnouncements(challengeId?: string): Promise<DataResult<Array<{ id: string; title: string; body: string; published_at: string }>>> {
  const supabase = getPublicClient();
  if (!supabase) return { data: [], demo: true };
  let query = supabase.from('announcements').select('id, title, body, published_at').order('published_at', { ascending: false });
  if (challengeId) query = query.eq('challenge_id', challengeId);
  const { data, error } = await query;
  if (error) return { data: [], demo: false, error: error.message };
  return { data: data ?? [], demo: false };
}

export async function getProjectVersions(projectId: string): Promise<DataResult<ProjectVersion[]>> {
  const supabase = getPublicClient();
  if (!supabase) return { data: [], demo: true };
  const { data, error } = await supabase
    .from('project_versions')
    .select('*')
    .eq('project_id', projectId)
    .order('version', { ascending: false });
  if (error) return { data: [], demo: false, error: error.message };
  return { data: (data ?? []) as ProjectVersion[], demo: false };
}

export async function getLeaderboard(): Promise<DataResult<Project[]>> {
  const result = await getProjects();
  if (result.error) return { data: [], demo: result.demo, error: result.error };
  const projects = result.data
    .filter((project) => project.status === 'accepted' || project.status === 'submitted')
    .sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
  return { ...result, data: projects };
}
