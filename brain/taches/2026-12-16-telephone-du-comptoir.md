# Compte rendu — Le téléphone du comptoir : la carte VOLT scannée décompte

- **Date :** 16/12/2026
- **Agent / développeur :** Claude Code (Opus 5.5)
- **Commit(s) :** 1.7.171 (voir `git log`)
- **Bug / décision liés :** ADR-0030 (révise ADR-0023), ADR-0021
- **Statut :** TERMINÉ côté code ; mise à jour à distance de l'app à demander

## Objectif
Rémi, le 16/12 : le QR de la carte ouvrait l'app opérateur BreakEat (connexion
demandée), alors que les buvettes travaillent dans Flaix. Il voulait une page
simple qui valide les Éclairs « d'une touche », sans tableau de bord ni
reconnexion — et que le scan de la carte suffise.

## Avant
- `/c` (carte) : lecture seule, réservée à une opératrice BreakEat connectée.
- `/r` (récompense « Utiliser ») : Remettre / Refuser, connexion obligatoire.
- Le QR de la carte était fixe.

## Ce qui a été fait
- **Autorisation d'un téléphone** depuis la console : QR de 30 min
  (`/comptoir?c=…`), le téléphone se nomme, reçoit un jeton (empreinte seule
  côté serveur). Liste des téléphones, dernier usage, Retirer.
- **Carte scannée** par un téléphone autorisé : produits accessibles en
  tuiles, « Remettre » décompte aussitôt (`REMISE`, `DEPENSE`).
- **QR de la carte tournant** (30 s, HMAC, secret par client) ; preuve valable
  5 min au plus pour décompter ; code tapé = lecture seule.
- **Idempotence** : clé `cle_comptoir` unique, vérifiée sous le verrou
  `FOR UPDATE` du portefeuille, et P2002 rattrapé.
- **Récompense « Utiliser »** remise ou refusée depuis le même téléphone,
  limitée à son lieu.
- Téléphone non autorisé : « Montre ce code à la buvette », aucun bouton.
- App : le QR et le solde se relisent quand le QR change ; textes VOLT revus.

## Fichiers
- Créés : `backend/src/modules/rewards/comptoir.service.ts`,
  `backend/prisma/migrations/20261216_comptoirs_volt/migration.sql`,
  `backend/test/integration/rewards-comptoir.int-spec.ts`,
  `apps/operator/src/app/comptoir/page.tsx`,
  `apps/operator/src/components/comptoir/{CadreComptoir,CarteComptoir,RecompenseComptoir,PasAutorise}.tsx`,
  `apps/operator/src/lib/api/comptoir-client.ts`,
  `apps/admin/src/components/rewards/telephones-comptoir.tsx`,
  `apps/admin/src/lib/qr.ts`, `brain/DECISIONS/ADR-0030-telephone-du-comptoir.md`.
- Modifiés : `schema.prisma`, `regles-recompenses.ts` (+ spec),
  `recompenses.service.ts`, `rewards.controller.ts`, `rewards.module.ts`,
  `dto/recompenses.dto.ts`, `auth.service.ts`, `rewards-volt.int-spec.ts` ;
  `apps/operator/src/app/{c,r}/page.tsx` ; `apps/admin` :
  `programme-rewards.tsx`, `admin-client.ts`, `package.json`
  (`qrcode-generator` 2.0.4, déjà utilisé par l'app) ; `apps/mobile` :
  `rewards-lieu.screen.tsx`, `infos-volt.screen.tsx`, `mobile-api.ts`.

## Base de données
`20261216_comptoirs_volt`, additive : table `rewards_comptoirs` (clés UUID,
FK `venues` en cascade), `rewards_programmes.appairage_hash` /
`appairage_expire_le`, `rewards_utilisations.remise_par_comptoir_id` (FK
`SET NULL`) / `cle_comptoir` (unique), `users.carte_secret`. Aucune donnée
réécrite. Rejouée sur base vierge (`pnpm db:verifier`) et sur la base d'essai.

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Serveur, unitaires | `npx jest` (backend) | 1490 / 118 suites |
| Serveur, typage | `pnpm run typecheck` | propre |
| Serveur, lint | `npx eslint` (fichiers touchés) | 0 erreur (avertissements `!` dans les tests, comme ailleurs) |
| Intégration | `pnpm test:integration` (PostgreSQL 18, Redis 7) | 284 / 37 |
| Migrations | `pnpm db:verifier` | toutes passent |
| App | `npx tsc`, `npx eslint`, `npx jest` | propre, 380 / 49 |
| Console | `npx tsc`, `npx eslint`, `npx jest` | propre, 70 / 9 |
| Opérateur | `npx tsc`, `npx eslint`, `npx jest` | propre, 36 / 3 |

Premier passage de l'intégration : un double toucher simultané avec la même
clé rendait « Il manque 40 » au second appel (pas de double débit, mais pas
idempotent) — corrigé par la vérification de la clé sous le verrou. Un second
passage complet a échoué sur deux tests Flaix à cause de données laissées
dans la base d'essai par le premier : base recréée, 284 / 284.

**Pas lancé** : un vrai scan à l'appareil photo d'un téléphone (vu seulement
en local, faux serveur).

## Documentation mise à jour
CHANGELOG, ROADMAP, PROGRESS, REPRISE, ADR-0030 et index, SOMMAIRE,
ARCHITECTURE, DOMAIN_MODEL, SECURITE, TESTING_STRATEGY, DESIGN_SYSTEM,
CARTE_DU_CODE, DEPLOIEMENT, ENGINEERING_MANUAL (leçon 94), Word des phases.
AGENTS : relu, rien à ajouter.

## Risques restants
- Un téléphone perdu agit jusqu'à ce que le club le retire.
- Un téléphone qui vide son navigateur doit être autorisé de nouveau.
- Avant la mise à jour à distance, le QR de la carte est fixe : lu, pas décompté.

## Déploiement
Serveur (Railway), console et opérateur (Vercel) par `main` ; vérifier la CI
et `/health` → `commit` = `origin/main`. Mise à jour à distance de l'app :
seulement avec l'accord de Rémi.

## Retour arrière
Revenir au commit précédent rend `/c` et `/r` comme avant ; la migration est
additive (les colonnes et la table restent sans gêner l'ancien code).

## Suite
Mise à jour à distance de l'app ; essai réel au stade avec un téléphone de buvette.
