import type { Metadata } from 'next';
import Link from 'next/link';
import { ArenaForm } from '@/components/arena-form';
import { signUpAction } from '@/lib/actions';

export const metadata: Metadata = { title: 'Inscription' };

export default function RegisterPage() {
  return (
    <div className="auth-card glass-panel">
      <p className="eyebrow">Rejoins l’arène</p>
      <h1>Créer un compte</h1>
      <ArenaForm action={signUpAction} submitLabel="Créer mon compte">
        <label>Nom public<input name="display_name" autoComplete="name" required /></label>
        <label>Identifiant unique<input name="username" autoComplete="username" pattern="[a-zA-Z0-9_.-]+" /></label>
        <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
        <label>Mot de passe<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
      </ArenaForm>
      <p>Déjà inscrit ? <Link className="text-link" href="/login">Se connecter</Link></p>
    </div>
  );
}
