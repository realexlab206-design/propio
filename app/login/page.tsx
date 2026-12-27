import type { Metadata } from 'next';
import Link from 'next/link';
import { ArenaForm } from '@/components/arena-form';
import { signInAction } from '@/lib/actions';

export const metadata: Metadata = { title: 'Connexion' };

export default function LoginPage() {
  return (
    <div className="auth-card glass-panel">
      <p className="eyebrow">Espace membre</p>
      <h1>Connexion</h1>
      <ArenaForm action={signInAction} submitLabel="Se connecter">
        <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
        <label>Mot de passe<input name="password" type="password" autoComplete="current-password" required /></label>
      </ArenaForm>
      <p><Link className="text-link" href="/forgot-password">Mot de passe oublié ?</Link></p>
      <p>Pas encore de compte ? <Link className="text-link" href="/register">Crée ton compte</Link></p>
    </div>
  );
}
