export function formatDate(value?: string | null) {
  if (!value) return 'Non définie';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(value));
}

export function statusLabel(status: string) {
  const labels: Record<string, string> = {
    draft: 'Brouillon',
    upcoming: 'À venir',
    registrations_open: 'Inscriptions ouvertes',
    in_progress: 'En cours',
    evaluating: 'En évaluation',
    finished: 'Terminé',
    archived: 'Archivé',
    submitted: 'Soumis',
    in_review: 'En revue',
    accepted: 'Accepté',
    rejected: 'Refusé',
    withdrawn: 'Retiré',
  };
  return labels[status] ?? status;
}

export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}
