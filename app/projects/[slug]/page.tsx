import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArenaForm } from '@/components/arena-form';
import { DemoBanner } from '@/components/demo-banner';
import { StatusBadge } from '@/components/status-badge';
import {
  createReportAction,
  evaluateProjectAction,
  reviewProjectAction,
  submitProjectAction,
  voteProjectAction,
  withdrawProjectAction,
} from '@/lib/actions';
import { getCurrentProfile, getCurrentUser } from '@/lib/auth';
import { getProjectBySlug, getProjectVersions } from '@/lib/data';
import { canVote } from '@/lib/validation';
import { formatDate } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProjectBySlug(slug);
  return {
    title: result.data?.title ?? 'Projet',
    description: result.data?.slogan || result.data?.description,
    openGraph: result.data?.media[0]?.url ? { images: [result.data.media[0].url] } : undefined,
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [result, user, profile] = await Promise.all([getProjectBySlug(slug), getCurrentUser(), getCurrentProfile()]);
  if (!result.data) notFound();
  const project = result.data;
  const versionsResult = await getProjectVersions(project.id);
  const versions = versionsResult.data;
  const challenge = project.challenges;
  const isOwner = user?.id === project.created_by;
  const isModerator = profile?.role === 'admin' || profile?.role === 'moderator';
  const isJury = profile?.role === 'admin' || profile?.role === 'jury';
  const votingOpen = challenge ? canVote(challenge.challenge_settings?.evaluation_mode ?? 'jury', challenge) : false;
  const criteria = Object.fromEntries((challenge?.criteria ?? []).map((criterion) => [criterion.name, criterion.weight]));
  return (
    <div className="container">
      {result.demo ? <DemoBanner /> : null}
      <header className="page-hero">
        <StatusBadge status={project.status} />
        <h1>{project.title}</h1>
        <p>{project.slogan || project.description}</p>
        <div className="button-row">
          <span className="status-badge">{project.votes ?? 0} votes</span>
          {project.demo_url ? <a className="button" href={project.demo_url} target="_blank" rel="noreferrer">Voir la démo</a> : null}
          {project.source_url ? <a className="button" href={project.source_url} target="_blank" rel="noreferrer">Dépôt source</a> : null}
        </div>
      </header>
      <div className="detail-grid section">
        <div className="grid">
          <section className="detail-section">
            <h2>Le projet</h2>
            <p>{project.description}</p>
            <h3>Problème</h3><p>{project.problem}</p>
            <h3>Solution</h3><p>{project.solution}</p>
          </section>
          <section className="detail-section">
            <h2>Fonctionnalités</h2>
            <ul>{project.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
            <h3>Technologies</h3>
            <ul className="tag-list">{project.technologies.map((technology) => <li key={technology}>{technology}</li>)}</ul>
          </section>
          {project.media.length > 0 ? (
            <section className="detail-section">
              <h2>Médias</h2>
              <div className="grid">
                {project.media.map((media) => media.type.startsWith('video/') ? (
                  <video key={media.url} src={media.url} controls aria-label={`Vidéo de ${project.title}`} />
                ) : (
                  <Image key={media.url} src={media.url} alt={`Média de ${project.title}`} width={1200} height={800} unoptimized style={{ maxWidth: '100%', height: 'auto', borderRadius: 16 }} />
                ))}
              </div>
            </section>
          ) : null}
          <section className="detail-section">
            <h2>Soumission</h2>
            <p>Soumise le {formatDate(project.submitted_at ?? project.created_at)}</p>
            {challenge ? <p>Challenge : <Link href={`/challenges/${challenge.slug}`}>{challenge.title}</Link></p> : null}
          </section>
          {versions.length > 0 ? (
            <section className="detail-section">
              <h2>Historique des versions</h2>
              <ul>{versions.map((version) => <li key={version.id}>Version {version.version} — {version.status} — {formatDate(version.submitted_at)}</li>)}</ul>
            </section>
          ) : null}
        </div>
        <aside className="grid">
          {isOwner && !result.demo ? (
            <section className="glass-panel detail-section">
              <h2>Actions propriétaire</h2>
              {project.status === 'draft' || project.status === 'submitted' ? (
                <ArenaForm action={submitProjectAction} submitLabel="Soumettre le projet">
                  <input type="hidden" name="project_id" value={project.id} />
                </ArenaForm>
              ) : null}
              {project.status !== 'withdrawn' && project.status !== 'accepted' ? (
                <ArenaForm action={withdrawProjectAction} submitLabel="Retirer le projet">
                  <input type="hidden" name="project_id" value={project.id} />
                </ArenaForm>
              ) : null}
            </section>
          ) : null}
          {votingOpen && user && !result.demo ? (
            <section className="glass-panel detail-section">
              <h2>Vote communautaire</h2>
              <ArenaForm action={voteProjectAction} submitLabel="Voter pour ce projet">
                <input type="hidden" name="project_id" value={project.id} />
              </ArenaForm>
            </section>
          ) : null}
          {isJury && !result.demo ? (
            <section className="glass-panel detail-section">
              <h2>Évaluation jury</h2>
              <ArenaForm action={evaluateProjectAction} submitLabel="Enregistrer l’évaluation">
                <input type="hidden" name="project_id" value={project.id} />
                <label>Critères (JSON)<textarea name="criteria" defaultValue={JSON.stringify(criteria)} /></label>
                <label>Score / 100<input name="score" type="number" min="0" max="100" required defaultValue="0" /></label>
                <label>Commentaire<textarea name="comment" /></label>
              </ArenaForm>
            </section>
          ) : null}
          {isModerator && !result.demo ? (
            <section className="glass-panel detail-section">
              <h2>Revue modération</h2>
              {['in_review', 'accepted', 'rejected'].map((status) => (
                <ArenaForm key={status} action={reviewProjectAction} submitLabel={status === 'accepted' ? 'Accepter' : status === 'rejected' ? 'Refuser' : 'Mettre en revue'}>
                  <input type="hidden" name="project_id" value={project.id} />
                  <input type="hidden" name="status" value={status} />
                  <label>Note interne<input name="note" /></label>
                </ArenaForm>
              ))}
            </section>
          ) : null}
          {user && !result.demo ? (
            <section className="glass-panel detail-section">
              <h2>Signaler</h2>
              <ArenaForm action={createReportAction} submitLabel="Envoyer le signalement">
                <input type="hidden" name="resource_type" value="project" />
                <input type="hidden" name="resource_id" value={project.id} />
                <label>Motif<textarea name="reason" required /></label>
              </ArenaForm>
            </section>
          ) : null}
          {!user ? <Link className="button" href="/login">Connecte-toi pour voter ou signaler</Link> : null}
        </aside>
      </div>
    </div>
  );
}
