# Compte rendu — Rewards étape 2 : dépenser ses Éclairs aux paliers

- **Date :** 06/12/2026
- **Agent / développeur :** Claude (Claude Code), à la demande de Rémi (« Oui, lance l'étape 2 »)
- **Commit(s) :** `a11abf6` (code), puis les documents de la mise à jour à distance
- **Bug / décision liés :** ADR-0021 (point 4 bis, 06/12) ; `brain/rewards/ETUDE_ECONOMIQUE_KINGDOM.md`
- **Statut :** TERMINÉ — en ligne, mise à jour à distance publiée le 06/12

## Objectif

Rémi a décidé le 06/12 que les Éclairs **se dépensent** (« on part sur la dépense
avec la frise, quand il veut ») : des paliers par lieu, avec des produits au
choix ; le client prend un produit dès qu'il a assez d'Éclairs ; l'opératrice le
remet au scan d'un QR code. Design inspiré de Kingdom, icônes sans fond rond.

## Avant

L'étape 1 (1.7.143) créditait des Éclairs, mais il n'y avait rien à prendre.

## Ce qui a été fait

- **Base** : `rewards_paliers`, `rewards_produits`, `rewards_utilisations` ;
  mouvement `DEPENSE` (`utilisation_id` unique) ; une seule récompense en cours
  par portefeuille (index unique partiel).
- **Serveur** : « Utiliser » met de côté (verrou sur le portefeuille, rien n'est
  débité) ; « Remettre » débite une seule fois, dans une transaction ; refus,
  annulation et expiration (15 min) rendent ; QR code tournant (HMAC, fenêtres
  de 30 s) ; code de secours ; paliers réglés en bloc par un gérant.
- **Console du club** : éditeur des paliers, paliers types proposés.
- **App opérateur** : page `/r` (scan ou code tapé), « Remettre » / « Refuser ».
- **App** : frise, cartes des paliers, « Utiliser », écran « Ta récompense »
  (QR code relu toutes les 5 s), éclair flottant à côté de l'avatar.

## Fichiers

- Créés : `backend/prisma/migrations/20261206_rewards_paliers/migration.sql`,
  `backend/src/modules/rewards/{recompenses.service.ts, regles-recompenses.ts,
  regles-recompenses.spec.ts, dto/recompenses.dto.ts}`,
  `backend/test/integration/rewards-paliers.int-spec.ts`,
  `apps/admin/src/components/editeur-paliers.tsx`, `apps/operator/src/app/r/page.tsx`,
  `apps/mobile/src/{screens/recompense.screen.tsx, components/qr-code.tsx, lib/qr.ts,
  lib/__tests__/qr.test.ts}`.
- Modifiés : schéma Prisma, module, contrôleur et service Rewards, images
  (usage `produit-rewards`), `.env.example` (`OPERATOR_WEB_URL`), page Rewards et
  outils d'image de la console, client de l'app opérateur, écrans Rewards de
  l'app, navigation, `package.json` de l'app (`qrcode-generator` 2.0.4), `pnpm-lock.yaml`.

## Base de données

Migration `20261206_rewards_paliers` : ajoute trois tables et une colonne
facultative ; rien n'est modifié dans les données existantes. Rejouée sur une
base vierge (`pnpm db:verifier`) et sous les tests d'intégration (Docker).

## Tests

| Quoi | Commande | Résultat |
|---|---|---|
| Serveur, typage | `pnpm run typecheck` | vert |
| Serveur, lint | `npx eslint "src/**/*.ts" "test/**/*.ts"` | 0 erreur (6 avertissements `!` dans le nouveau test) |
| Serveur, unitaires | `npx jest` | 1 409 / 1 409 |
| Intégration (PostgreSQL 18, Redis 7) | `pnpm test:integration` | 259 / 259 |
| Migrations | `pnpm db:verifier` | vert |
| App | `npx tsc --noEmit`, eslint, `npx jest` | vert, 345 / 345 |
| Console | tsc, eslint, jest, `pnpm build` | vert, 50 / 50 |
| App opérateur | tsc, eslint, jest, `pnpm build` | vert, 36 / 36 |
| Rendu | aperçu web (app, console, opérateur) sur une fausse API locale | vu : frise, cartes, QR code, éditeur, page de scan (un débordement sur téléphone corrigé) |

Pas lancé : un vrai scan du QR code par un téléphone, et le parcours complet en
production (il faut des paliers enregistrés par un club et la mise à jour à distance).

## Documentation mise à jour

CHANGELOG (1.7.145), ROADMAP, REPRISE, PROGRESS, CARTE_DU_CODE, DOMAIN_MODEL,
ARCHITECTURE, TESTING_STRATEGY, SECURITE, DEPLOIEMENT, DESIGN_SYSTEM,
ENGINEERING_MANUAL (leçons 64-66), SOMMAIRE, DECISIONS/README, AUDIT_PHASE_0 § 8,
Word des phases. AGENTS.md vérifié : rien à ajouter.

## Risques restants

- Tant qu'un club n'a pas enregistré de paliers, son écran ne propose rien à prendre.
- L'opératrice doit être connectée à l'app opérateur sur le téléphone qui scanne
  (sinon la page demande la connexion ; le QR code reste valable 2 minutes, puis
  le client le rouvre).
- Le Dôme ne gagne toujours rien tant que BUG-2026-085 n'est pas corrigé chez Flaix.

## Déploiement

Serveur (Railway) par `main` : CI verte, `/health` → `a11abf6`. Console et app opérateur (Vercel) : la page `/r` et l'éditeur des paliers sont dans les fichiers servis. App : mise à jour à distance publiée le 06/12 avec l'accord de Rémi, quatre canaux (1.1.6 `a4e112f9`, 1.1.5 `038b5ec4`, `1.1.4 · ios` `69160f2c`, `1.1.3 · android` `2e352ded`).

## Retour arrière

Revenir au commit précédent : les routes disparaissent, l'app de l'étape 1 lit
toujours `GET /rewards/venues/:id` (champs ajoutés ignorés). Les tables peuvent
rester (rien ne les lit) ; une récompense ACTIVE n'a rien débité.
