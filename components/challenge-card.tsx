import Link from 'next/link';
import type { Challenge } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { StatusBadge } from './status-badge';

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  return (
    <article className="card challenge-card">
      <div className="card-topline">
        <StatusBadge status={challenge.status} />
        <span>{challenge.theme || 'Vibe Coding'}</span>
      </div>
      <h3>
        <Link href={`/challenges/${challenge.slug}`}>{challenge.title}</Link>
      </h3>
      <p>{challenge.description}</p>
      <dl className="meta-list">
        <div><dt>Ouverture</dt><dd>{formatDate(challenge.registration_opens_at)}</dd></div>
        <div><dt>Deadline</dt><dd>{formatDate(challenge.submission_deadline)}</dd></div>
      </dl>
      <Link className="text-link" href={`/challenges/${challenge.slug}`}>Découvrir le challenge →</Link>
    </article>
  );
}
