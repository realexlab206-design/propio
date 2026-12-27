import { redirect } from 'next/navigation';
import { createSupabaseServerClient, createSupabaseServiceClient } from './supabase/server';
import type { Profile } from './types';

export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const service = createSupabaseServiceClient();
  if (service) {
    const { data } = await service.from('profiles').select('*').eq('id', user.id).maybeSingle();
    return (data as Profile | null) ?? null;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const profile = await getCurrentProfile();
  if (profile?.role !== 'admin') redirect('/dashboard');
  return profile;
}

export async function requireModerator() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const profile = await getCurrentProfile();
  if (profile?.role !== 'admin' && profile?.role !== 'moderator') redirect('/dashboard');
  return profile;
}
