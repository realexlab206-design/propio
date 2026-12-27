export default function Loading() {
  return (
    <div className="container section" aria-busy="true" aria-label="Chargement">
      <div className="skeleton skeleton-title" />
      <div className="grid grid-3">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
    </div>
  );
}
