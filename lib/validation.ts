import { z } from 'zod';
import type { EvaluationMode } from './types';

export const challengeSchema = z.object({
  title: z.string().min(2).max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(5000).optional().default(''),
  theme: z.string().max(120).optional().default(''),
  status: z.enum(['draft', 'upcoming', 'registrations_open', 'in_progress', 'evaluating', 'finished', 'archived']).default('draft'),
  registration_opens_at: z.string().datetime(),
  starts_at: z.string().datetime(),
  submission_deadline: z.string().datetime(),
  evaluation_starts_at: z.string().datetime(),
  evaluation_ends_at: z.string().datetime(),
  timezone: z.string().min(2).default('UTC'),
  visual_url: z.string().url().nullable().optional(),
  rules: z.array(z.string()).default([]),
  criteria: z.array(z.object({ name: z.string().min(1), weight: z.coerce.number().min(0).max(100) })).default([]),
  prizes: z.array(z.string()).default([]),
  faq: z.array(z.object({ question: z.string().min(1), answer: z.string().min(1) })).default([]),
  capacity: z.coerce.number().int().positive().nullable().optional(),
  evaluation_mode: z.enum(['jury', 'community', 'hybrid', 'none']).default('jury'),
  min_team_members: z.coerce.number().int().min(1).default(1),
  max_team_members: z.coerce.number().int().min(1).max(20).default(4),
  allow_individual: z.coerce.boolean().default(true),
});

export const teamSchema = z.object({
  challenge_id: z.string().uuid(),
  name: z.string().min(2).max(80),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(2000).optional().default(''),
});

export const projectSchema = z.object({
  challenge_id: z.string().uuid(),
  team_id: z.string().uuid().nullable().optional(),
  title: z.string().min(2).max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  slogan: z.string().max(240).optional().default(''),
  description: z.string().max(5000).optional().default(''),
  problem: z.string().max(5000).optional().default(''),
  solution: z.string().max(5000).optional().default(''),
  features: z.array(z.string().max(240)).max(20).optional().default([]),
  technologies: z.array(z.string().max(80)).max(20).optional().default([]),
  demo_url: z.string().url().nullable().optional(),
  source_url: z.string().url().nullable().optional(),
});

export const evaluationSchema = z.object({
  project_id: z.string().uuid(),
  criteria: z.record(z.string(), z.number().min(0).max(100)),
  score: z.coerce.number().min(0).max(100),
  comment: z.string().max(5000).optional().default(''),
});

export const reportSchema = z.object({
  resource_type: z.enum(['profile', 'project', 'comment', 'vote']),
  resource_id: z.string().uuid(),
  reason: z.string().min(3).max(2000),
});

export function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function canRegister(challenge: { registration_opens_at: string; starts_at: string }, now = new Date()) {
  const current = now.getTime();
  return current >= new Date(challenge.registration_opens_at).getTime() && current < new Date(challenge.starts_at).getTime();
}

export function canSubmit(challenge: { submission_deadline: string }, now = new Date()) {
  return now.getTime() <= new Date(challenge.submission_deadline).getTime();
}

export function canVote(
  mode: EvaluationMode,
  challenge: { evaluation_starts_at: string; evaluation_ends_at: string },
  now = new Date(),
) {
  const current = now.getTime();
  return (
    (mode === 'community' || mode === 'hybrid') &&
    current >= new Date(challenge.evaluation_starts_at).getTime() &&
    current <= new Date(challenge.evaluation_ends_at).getTime()
  );
}

export function hasSingleTeamMembership(memberships: Array<{ challenge_id: string }>, challengeId: string) {
  return memberships.filter((membership) => membership.challenge_id === challengeId).length <= 1;
}
