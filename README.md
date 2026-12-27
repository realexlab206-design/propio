# Vibe Coding Arena

Plateforme communautaire publique de compétitions de Vibe Coding : challenges, équipes, projets, soumissions, évaluations, votes, classements, archives, notifications et administration.

## Stack

- Next.js, React et TypeScript
- Supabase Auth, Postgres avec RLS, Storage et Realtime
- Resend pour les e-mails transactionnels
- Tests Vitest

## Fonctionnalités

- Pages publiques : accueil, challenges, projets, classements et Hall of Fame
- Comptes publics avec Supabase Auth et profils modifiables
- Inscriptions aux challenges et participation solo ou en équipe
- Contrainte D01 en base : une seule équipe par challenge et par utilisateur
- Invitations avec expiration, acceptation, refus et annulation
- Projets avec médias, démo, dépôt source, versions et statuts
-Votes jury, votes communautaires ou hybrides avec prévention des conflits d’intérêt
- Revue modérateur, signalements, audit et publication des résultats
- Notifications dans l’application et e-mails transactionnels via Resend
- Design responsive dark mode avec liquid glass, cardmorphism et animations accessibles

## Configuration

Copie `.env.example` vers `.env.local` et renseigne les valeurs dans ton environnement. Ne commit jamais de clé secrète.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Variables :

- `NEXT_PUBLIC_APP_URL` : URL publique de l’application
- `NEXT_PUBLIC_SUPABASE_URL` : URL du projet Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` : clé anonyme Supabase
- `SUPABASE_SERVICE_ROLE_KEY` : clé service rôle, uniquement côté serveur
- `RESEND_API_KEY` : clé API Resend
- `RESEND_FROM_EMAIL` : adresse expéditrice vérifiée

## Base de données

La migration complète est dans `supabase/migrations/20260101000000_init.sql`. Elle crée les tables, les contraintes, les fonctions de règle métier, les policies RLS et le bucket privé `project-media`.

Avec la CLI Supabase :

```bash
supabase link --project-ref <project-ref>
supabase db push
```

Tu peux aussi exécuter le fichier dans l’éditeur SQL de Supabase. Crée ensuite un utilisateur administrateur en passant son rôle à `admin` dans la table `profiles` depuis l’interface Supabase.

## Commandes

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Livraison

Le code est livré sur GitHub avec une pull request. Aucun déploiement Mistral Studio n’est inclus. L’hébergement Next.js final, les variables d’environnement Supabase/Resend et la vérification du domaine e-mail restent à configurer.

Sans configuration Supabase, les pages publiques affichent explicitement des données de démonstration. Les actions nécessitant Supabase ou Resend retournent une erreur de configuration au lieu de simuler un succès.
