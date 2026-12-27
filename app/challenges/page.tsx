import type { Metadata } from 'next';
import Link from 'next/link';
import { ChallengeCard } from '@/components/challenge-card';
import { DemoBanner } from '@/components/demo-banner';
import { getChallenges } from '@/lib/data';

export const metadata: Metadata = { title: 'Challenges' };

const statuses = [
  ['all', 'Tous'],
  ['upcoming', 'À venir'],
  ['registrations_open', 'Inscriptions ouvertes'],
  ['in_progress', 'En cours'],
  ['evaluating', 'En évaluation'],
  ['finished', 'Terminés'],
  ['archived', 'Archivés'],
];

export default async function ChallengesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = 'all' } = await searchParams;
  const result = await getChallenges();
  const challenges = status === 'all' ? result.data : result.data.filter((challenge) => challenge.status === status);
  return (
    <div className="container">
      {result.demo ? <DemoBanner /> : null}
      <header className="page-hero">
        <p className="eyebrow">The Arena</p>
        <h1>Challenges</h1>
        <p>Découvre les challenges à venir, ouverts, en cours et terminés. Chaque challenge définit ses règles, ses dates et son mode d’évaluation.</p>
      </header>
      <nav className="button-row" aria-label="Filtrer les challenges">
        {statuses.map(([value, label]) => (
          <Link key={value} className={status === value ? 'button button-primary button-small' : 'button button-small'} href={value === 'all' ? '/challenges' : `/challenges?status=${value}`}>
            {label}
          </Link>
        ))}
      </nav>
      {result.error ? <p className="error-state">{result.error}</p> : null}
      {!result.error && challenges.length === 0 ? <p className="empty-state">Aucun challenge dans cette catégorie.</p> : null}
      <div className="grid grid-3 section">
        {challenges.map((challenge) => <ChallengeCard key={challenge.id} challenge={challenge} />)}
      </div>
    </div>
  );
}
