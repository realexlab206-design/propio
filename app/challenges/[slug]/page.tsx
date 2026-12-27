import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArenaForm } from '@/components/arena-form';
import { Countdown } from '@/components/countdown';
import { DemoBanner } from '@/components/demo-banner';
import { StatusBadge } from '@/components/status-badge';
import { registerForChallengeAction } from '@/lib/actions';
import { getCurrentUser } from '@/lib/auth';
import { getAnnouncements, getChallengeBySlug } from '@/lib/data';
import { formatDate } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getChallengeBySlug(slug);
  return {
    title: result.data?.title ?? 'Challenge',
    description: result.data?.description,
    openGraph: result.data?.visual_url ? { images: [result.data.visual_url] } : undefined,
  };
}

export default async function ChallengePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [result, user] = await Promise.all([getChallengeBySlug(slug), getCurrentUser()]);
  if (!result.data) notFound();
  const challenge = result.data;
  const announcementsResult = await getAnnouncements(challenge.id);
  const announcements = announcementsResult.data;
  const settings = challenge.challenge_settings;
  const registrationOpen = challenge.status === 'registrations_open' || challenge.status === 'in_progress';
  return (
    <div className="container">
      {result.demo ? <DemoBanner /> : null}
      <header className="page-hero">
        <StatusBadge status={challenge.status} />
        <h1>{challenge.title}</h1>
        <p>{challenge.description}</p>
        <div className="button-row">
          <Link className="button button-primary" href={`/teams?challenge=${challenge.id}`}>Créer ou rejoindre une équipe</Link>
          <Link className="button" href={`/projects/new?challenge=${challenge.id}`}>Soumettre un projet</Link>
        </div>
      </header>
      <div className="detail-grid section">
        <div className="grid">
          <section className="detail-section">
            <h2>Le concept</h2>
            <p>{challenge.description}</p>
            <p><strong>Thème :</strong> {challenge.theme || 'Non défini'}</p>
            <p><strong>Mode d’évaluation :</strong> {settings?.evaluation_mode ?? 'jury'}</p>
            <p><strong>Équipe :</strong> {settings?.min_team_members ?? 1} à {settings?.max_team_members ?? 4} membres</p>
          </section>
          <section className="detail-section">
            <h2>Règles</h2>
            <ul>{challenge.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
          </section>
          <section className="detail-section">
            <h2>Critères</h2>
            <ul>{challenge.criteria.map((criterion) => <li key={criterion.name}>{criterion.name} — {criterion.weight} %</li>)}</ul>
          </section>
          <section className="detail-section">
            <h2>Récompenses</h2>
            <ul>{challenge.prizes.map((prize) => <li key={prize}>{prize}</li>)}</ul>
          </section>
          {announcements.length > 0 ? (
            <section className="detail-section">
              <h2>Annonces</h2>
              {announcements.map((announcement) => <div key={announcement.id}><h3>{announcement.title}</h3><p>{announcement.body}</p><time>{formatDate(announcement.published_at)}</time></div>)}
            </section>
          ) : null}
          {challenge.faq.length > 0 ? (
            <section className="detail-section">
              <h2>FAQ</h2>
              {challenge.faq.map((item) => <div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}
            </section>
          ) : null}
        </div>
        <aside className="glass-panel detail-section">
          <p className="eyebrow">Calendrier</p>
          <dl className="meta-list">
            <div><dt>Inscriptions</dt><dd>{formatDate(challenge.registration_opens_at)}</dd></div>
            <div><dt>Début</dt><dd>{formatDate(challenge.starts_at)}</dd></div>
            <div><dt>Deadline</dt><dd>{formatDate(challenge.submission_deadline)}</dd></div>
            <div><dt>Évaluation</dt><dd>{formatDate(challenge.evaluation_starts_at)} → {formatDate(challenge.evaluation_ends_at)}</dd></div>
          </dl>
          <Countdown target={challenge.submission_deadline} />
          {result.demo ? <p className="muted">Mode démo : les actions sont désactivées.</p> : null}
          {!result.demo && registrationOpen && user ? (
            <ArenaForm action={registerForChallengeAction} submitLabel="S’inscrire au challenge">
              <input type="hidden" name="challenge_id" value={challenge.id} />
            </ArenaForm>
          ) : null}
          {!result.demo && registrationOpen && !user ? <Link className="button" href="/login">Connecte-toi pour t’inscrire</Link> : null}
        </aside>
      </div>
    </div>
  );
}
