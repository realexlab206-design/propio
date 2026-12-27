import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container section">
      <p className="empty-state">
        <h1>Page introuvable</h1>
        <p>La page demandée n’existe pas ou n’est plus disponible.</p>
        <Link className="button button-primary" href="/">Retour à l’accueil</Link>
      </p>
    </div>
  );
}
