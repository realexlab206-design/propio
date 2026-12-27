import { describe, expect, it } from 'vitest';
import {
  canRegister,
  canSubmit,
  canVote,
  hasSingleTeamMembership,
  evaluationSchema,
  projectSchema,
  reportSchema,
  slugify,
} from '@/lib/validation';

describe('règles métier', () => {
  it('normalise les slugs', () => {
    expect(slugify('Créer Mon Projet !')).toBe('creer-mon-projet');
  });

  it('autorise l’inscription pendant la fenêtre', () => {
    const challenge = { registration_opens_at: '2027-01-01T00:00:00Z', starts_at: '2027-02-01T00:00:00Z' };
    expect(canRegister(challenge, new Date('2027-01-15T00:00:00Z'))).toBe(true);
    expect(canRegister(challenge, new Date('2026-12-01T00:00:00Z'))).toBe(false);
    expect(canRegister(challenge, new Date('2027-02-01T00:00:00Z'))).toBe(false);
  });

  it('respecte la deadline de soumission', () => {
    const challenge = { submission_deadline: '2027-01-15T23:59:00Z' };
    expect(canSubmit(challenge, new Date('2027-01-15T23:58:00Z'))).toBe(true);
    expect(canSubmit(challenge, new Date('2027-01-16T00:00:00Z'))).toBe(false);
  });

  it('contrôle le mode et la période de vote', () => {
    const challenge = { evaluation_starts_at: '2027-02-01T00:00:00Z', evaluation_ends_at: '2027-02-10T00:00:00Z' };
    expect(canVote('community', challenge, new Date('2027-02-05T00:00:00Z'))).toBe(true);
    expect(canVote('hybrid', challenge, new Date('2027-02-05T00:00:00Z'))).toBe(true);
    expect(canVote('jury', challenge, new Date('2027-02-05T00:00:00Z'))).toBe(false);
    expect(canVote('community', challenge, new Date('2027-03-01T00:00:00Z'))).toBe(false);
  });

  it('garantit une seule appartenance par challenge', () => {
    expect(hasSingleTeamMembership([{ challenge_id: 'a' }], 'a')).toBe(true);
    expect(hasSingleTeamMembership([{ challenge_id: 'a' }, { challenge_id: 'a' }], 'a')).toBe(false);
    expect(hasSingleTeamMembership([{ challenge_id: 'a' }, { challenge_id: 'b' }], 'a')).toBe(true);
  });
});

describe('validations', () => {
  it('refuse un slug invalide', () => {
    expect(() => projectSchema.parse({ challenge_id: crypto.randomUUID(), title: 'Projet', slug: 'Slug Invalide' })).toThrow();
  });

  it('refuse un score hors limites', () => {
    expect(() => evaluationSchema.parse({ project_id: crypto.randomUUID(), criteria: { qualité: 80 }, score: 120 })).toThrow();
  });

  it('refuse un signalement incomplet', () => {
    expect(() => reportSchema.parse({ resource_type: 'project', resource_id: crypto.randomUUID(), reason: '' })).toThrow();
  });
});
