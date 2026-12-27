import type { Metadata } from 'next';
import { ArenaForm } from '@/components/arena-form';
import { resetPasswordAction } from '@/lib/actions';

export const metadata: Metadata = { title: 'Mot de passe oublié' };

export default function ForgotPasswordPage() {
  return (
    <div className="auth-card glass-panel">
      <p className="eyebrow">Réinitialisation</p>
      <h1>Mot de passe oublié</h1>
      <ArenaForm action={resetPasswordAction} submitLabel="Envoyer le lien">
        <label>E-mail<input name="email" type="email" required /></label>
      </ArenaForm>
    </div>
  );
}
