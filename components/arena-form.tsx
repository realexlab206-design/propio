'use client';

import { useActionState, type ReactNode } from 'react';
import type { ActionState } from '@/lib/types';

type ArenaAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function ArenaForm({
  action,
  children,
  submitLabel = 'Valider',
  className = '',
}: {
  action: ArenaAction;
  children?: ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className || 'arena-form'}>
      {children}
      <button className="button button-primary" type="submit">
        {submitLabel}
      </button>
      {state.error ? (
        <p className="form-message error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-message success" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
