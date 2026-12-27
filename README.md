# Vibe Coding Arena

Plateforme communautaire publique de compétitions de Vibe Coding : challenges, équipes, projets, soumissions, évaluations, votes, classements, archives et administration.

## Stack

- Next.js, React et TypeScript
- Supabase Auth, Postgres avec RLS, Storage et Realtime
- Resend pour les e-mails transactionnels
- Tests Vitest

## Configuration

Copie `.env.example` vers `.env.local` et renseigne les valeurs dans ton environnement. Ne commit jamais de clé secrète.

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Commandes

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Les migrations SQL et les politiques RLS seront versionnées dans `supabase/migrations/`.
