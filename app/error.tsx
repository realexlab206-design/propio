'use client';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container section">
      <p className="error-state">
        <h1>Une erreur est survenue</h1>
        <p>Réessaie ou reviens plus tard.</p>
        <button className="button button-primary" type="button" onClick={reset}>Réessayer</button>
      </p>
    </div>
  );
}
