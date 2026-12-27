import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const migration = readFileSync(new URL('../supabase/migrations/20260101000000_init.sql', import.meta.url), 'utf8');

describe('schéma Supabase', () => {
  it('contient la contrainte D01 sur les membres d’équipe', () => {
    expect(migration).toContain('unique (challenge_id, user_id)');
  });

  it('garantit que l’équipe appartient au même challenge', () => {
    expect(migration).toContain('foreign key (team_id, challenge_id) references public.teams(id, challenge_id)');
  });

  it('active RLS sur les tables exposées', () => {
    for (const table of ['profiles', 'challenges', 'teams', 'team_members', 'projects', 'votes', 'reports', 'notifications', 'audit_logs']) {
      expect(migration).toContain(`alter table public.${table} enable row level security`);
    }
  });

  it('protège les votes et les évaluations par des fonctions sécurisées', () => {
    expect(migration).toContain('create or replace function public.cast_vote');
    expect(migration).toContain('Conflict of interest');
    expect(migration).toContain('create or replace function public.evaluate_project');
    expect(migration).toContain('Jury access required');
  });

  it('empêche l’escalade de rôle et la publication non autorisée', () => {
    expect(migration).toContain('Only admins can change roles');
    expect(migration).toContain('Moderator review required');
  });
});
