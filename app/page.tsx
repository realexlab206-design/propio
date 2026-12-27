import Image from 'next/image';
import Link from 'next/link';
import { ChallengeCard } from '@/components/challenge-card';
import { Countdown } from '@/components/countdown';
import { DemoBanner } from '@/components/demo-banner';
import { ProjectCard } from '@/components/project-card';
import { getChallenges, getLeaderboard, getProjects } from '@/lib/data';

export default async function HomePage() {
  const [challengesResult, projectsResult, leaderboardResult] = await Promise.all([
    getChallenges(),
    getProjects(),
    getLeaderboard(),
  ]);
  const demo = challengesResult.demo || projectsResult.demo;
  const challenges = challengesResult.data;
  const projects = projectsResult.data;
  const leaders = leaderboardResult.data.slice(0, 3);
  const liveChallenge = challenges.find((challenge) => challenge.status === 'in_progress' || challenge.status === 'registrations_open') ?? challenges[0];
  const hallOfFame = projects.filter((project) => project.status === 'accepted').slice(0, 3);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Vibe Coding Arena', url: baseUrl }),
        }}
      />
      {demo ? <DemoBanner /> : null}
      <div className="container">
        <section className="hero" aria-labelledby="hero-title">
          <div>
            <p className="eyebrow">INFORMATIQUE LABS présente</p>
            <h1 id="hero-title" className="hero-title">
              BUILD.
              <span>CREATE.</span>
              <span>COMPETE.</span>
            </h1>
            <p className="hero-copy">
              L’arène communautaire où tu transformes tes idées en projets de développement assisté par IA, solo ou en équipe.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/challenges">Explorer les challenges</Link>
              <Link className="button" href="/register">Rejoindre l’arène</Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="glass-panel hero-logo-panel">
              <Image src="/vibe-coding-arena-logo.png" alt="Vibe Coding Arena — Create Beyond Limits" width={1344} height={768} priority />
            </div>
          </div>
        </section>

        <section className="section" id="arena">
          <div className="section-heading">
            <div>
              <p className="eyebrow">The Arena</p>
              <h2>Un terrain de jeu pour créer au-delà des limites.</h2>
            </div>
            <Link className="text-link" href="/challenges">Voir tous les challenges →</Link>
          </div>
          <div className="grid grid-3">
            <article className="card"><p className="eyebrow">01 — Crée</p><h3>Des projets qui ont du sens</h3><p>Transforme un problème concret en une démo, un dépôt source et une expérience memorable.</p></article>
            <article className="card"><p className="eyebrow">02 — Compète</p><h3>Solo ou en équipe</h3><p>Rejoins un challenge, forme ton équipe et soumets avant la deadline avec des règles configurables.</p></article>
            <article className="card"><p className="eyebrow">03 — Rayonne</p><h3>Des résultats vérifiables</h3><p>Évaluations, votes, classements et Hall of Fame centralisent la reconnaissance de la communauté.</p></article>
          </div>
        </section>

        {liveChallenge ? (
          <section className="section" id="live-challenge">
            <div className="section-heading">
              <div><p className="eyebrow">Live Challenge</p><h2>{liveChallenge.title}</h2></div>
              <StatusLink slug={liveChallenge.slug} />
            </div>
            <div className="detail-grid">
              <ChallengeCard challenge={liveChallenge} />
              <aside className="glass-panel detail-section">
                <p className="eyebrow">Deadline de soumission</p>
                <Countdown target={liveChallenge.submission_deadline} />
                <p className="muted">Les compteurs utilisent les dates du challenge affiché.</p>
                <Link className="button button-primary" href={`/challenges/${liveChallenge.slug}`}>Voir les règles</Link>
              </aside>
            </div>
          </section>
        ) : null}

        <section className="section" id="showcase">
          <div className="section-heading">
            <div><p className="eyebrow">Showcase</p><h2>Les réalisations de la communauté</h2></div>
            <Link className="text-link" href="/projects">Tous les projets →</Link>
          </div>
          <div className="grid grid-3">
            {projects.slice(0, 3).map((project) => <ProjectCard key={project.id} project={project} />)}
          </div>
        </section>

        <section className="section" id="leaderboard">
          <div className="section-heading">
            <div><p className="eyebrow">Leaderboard</p><h2>Le podium de l’arène</h2></div>
            <Link className="text-link" href="/leaderboard">Classement complet →</Link>
          </div>
          <div className="grid grid-3">
            {leaders.map((project, index) => (
              <article className="card" key={project.id}>
                <p className="eyebrow">#{index + 1}</p>
                <h3><Link href={`/projects/${project.slug}`}>{project.title}</Link></h3>
                <p>{project.slogan}</p>
                <strong>{project.votes ?? 0} votes</strong>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="hall-of-fame">
          <div className="section-heading">
            <div><p className="eyebrow">Hall of Fame</p><h2>Les projets qui marquent l’arène</h2></div>
          </div>
          <div className="grid grid-3">
            {hallOfFame.map((project) => <ProjectCard key={project.id} project={project} />)}
          </div>
        </section>

        <section className="section" id="community">
          <div className="glass-panel detail-section">
            <p className="eyebrow">Community</p>
            <h2>Fédère une communauté autour de la création.</h2>
            <p className="hero-copy">Profils publics, équipes, invitations, notifications et archives : toute la plateforme est pensée pour faire grandir la communauté.</p>
            <Link className="button button-primary" href="/register">Créer mon compte</Link>
          </div>
        </section>

        <section className="section">
          <div className="glass-panel detail-section">
            <p className="eyebrow">Final CTA</p>
            <h2>Prêt à entrer dans l’arène ?</h2>
            <p className="hero-copy">Découvre le prochain challenge et commence à construire.</p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/challenges">Voir les challenges</Link>
              <Link className="button" href="/projects/new">Soumettre un projet</Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function StatusLink({ slug }: { slug: string }) {
  return <Link className="text-link" href={`/challenges/${slug}`}>Voir le challenge →</Link>;
}
