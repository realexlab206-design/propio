import type { Metadata } from 'next';
import { ArenaForm } from '@/components/arena-form';
import { updatePasswordAction } from '@/lib/actions';

export const metadata: Metadata = { title: 'Nouveau mot de passe' };

export default function ResetPasswordPage() {
  return (
    <div className="auth-card glass-panel">
      <p className="eyebrow">Réinitialisation</p>
      <h1>Nouveau mot de passe</h1>
      <ArenaForm action={updatePasswordAction} submitLabel="Mettre à jour le mot de passe">
        <label>Nouveau mot de passe<input name="password" type="password" minLength={8} required /></label>
      </ArenaForm>
    </div>
  );
}
