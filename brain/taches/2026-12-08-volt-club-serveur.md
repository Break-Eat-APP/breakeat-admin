# Compte rendu — VOLT CLUB, étape 1 : le serveur

- **Date :** 08/12/2026
- **Agent / développeur :** Claude Code (Claude Opus 5.5)
- **Commit(s) :** 1.7.159 (voir `git log`)
- **Bug / décision liés :** ADR-0027 (VOLT CLUB), ADR-0021 (Rewards), ADR-0023 (VOLT, blasons)
- **Statut :** PARTIEL — étape 1 sur 3 (serveur) ; console du club et app à faire

## Objectif

Rémi, le 08/12 : « des cartes à collectionner des joueurs de chaque équipe…
chaque carte se débloque en fonction d'un défi… chaque défi remporté en
entier débloque 5 cartes ; tu peux les revendre contre des bonus Éclairs ».
Ses choix : cartes fixées d'avance, défis libres par club, blasons gardés,
revente fixée par le club par rareté. Cahier : `brain/rewards/VOLT_CLUB.md`.
L'étape 1 pose tout ce que la console et l'app liront : tables, règles,
routes, tests.

## Avant

Rien : les Éclairs, les paliers et les blasons existaient ; pas de cartes.

## Cause

Sans objet (fonction nouvelle).

## Ce qui a été fait

- **Règles pures** (`regles-volt-club.ts`, testées) : 8 briques mesurables
  sur les commandes Flaix créditées (commandes dans un même match, matchs
  avec commande, série de matchs, avant le coup d'envoi, pendant le match,
  saison, montant dans un match, montant de la saison) ; niveaux faits dans
  l'ordre ; contrôle de la saisie du club (1 à 3 niveaux, 1 à 5 cartes par
  niveau, **5 au plus par défi**, une carte donnée par un seul niveau, carte
  de la collection, objectifs bornés) ; valeur de revente par rareté.
- **Service** (`volt-club.service.ts`) :
  - console : lire la saison (collection, défis, revente, briques, nombre de
    fois où chaque carte a été gagnée), créer / modifier une carte, la
    retirer (supprimée, ou **archivée** si quelqu'un l'a), remplacer tous
    les défis d'un coup (transaction), régler la revente ;
  - client : l'album d'un lieu — les cartes des niveaux atteints s'écrivent
    **à la lecture**, une fois (`skipDuplicates` sur l'unique client +
    carte), `nouvelle: true` pour la révélation ; rien ne se gagne si le
    plan du lieu est fermé ;
  - revente : une fois (écriture conditionnelle sur `revendueLe`), plan
    ouvert, prix > 0 ; Éclairs dans le portefeuille de la saison en cours,
    mouvement `REVENTE_CARTE` dans la même transaction ; la carte quitte
    l'album (`gagnee: false, revendue: true`) et ne se regagne pas.
- **Match d'une commande** : `SuiviCommandeFlaix.evenementFlaix` =
  `Event.flaixEventId` du lieu ; les séries se comptent sur les matchs du
  lieu commencés dans la saison, hors brouillons, annulés et contenant d'un
  lieu permanent.
- **Routes** (droits relus côté serveur) :
  - club (`ORG_ADMIN`, `MANAGER` ; super admin) :
    `GET …/rewards/volt-club`, `POST …/volt-club/cartes`,
    `PUT`/`DELETE …/volt-club/cartes/:carteId`, `PUT …/volt-club/defis`,
    `PUT …/volt-club/revente` (sous `organizations/:orgId/venues/:venueId`) ;
  - client (connecté, son identité vient du jeton) :
    `GET /rewards/venues/:venueId/volt-club`,
    `POST /rewards/volt-club/cartes/:carteId/revendre`.

## Fichiers
- Créés : `backend/prisma/migrations/20261208b_volt_club/migration.sql`,
  `backend/src/modules/rewards/regles-volt-club.ts` (+ `.spec.ts`),
  `backend/src/modules/rewards/volt-club.service.ts`,
  `backend/src/modules/rewards/dto/volt-club.dto.ts`,
  `backend/test/integration/volt-club.int-spec.ts`.
- Modifiés : `backend/prisma/schema.prisma`,
  `backend/src/modules/rewards/rewards.controller.ts`,
  `backend/src/modules/rewards/rewards.module.ts`.

## Base de données

Migration `20261208b_volt_club`, rien de destructif : trois colonnes
`INTEGER NOT NULL DEFAULT 0` sur `rewards_programmes` (revente par rareté),
le type `REVENTE_CARTE` ajouté à la contrainte des mouvements, quatre tables
neuves (`volt_cartes`, `volt_defis`, `volt_defi_niveaux`,
`volt_cartes_gagnees`) en **UUID**, avec contraintes (rareté, image https,
rang 1-3, objectif > 0, revente ≥ 0). Une carte gagnée suit sa carte en
cascade : seule la suppression d'un club entier passe par là (le service
archive au lieu de supprimer). Rejouée sur une base vierge
(`pnpm db:verifier`) et appliquée au PostgreSQL 18 des tests d'intégration ;
`prisma migrate diff` ne montre que l'écart UUID / TEXT habituel du dépôt.

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Typage serveur (+ tests) | `pnpm run typecheck` | OK |
| Lint | `npx eslint src/modules/rewards test/integration/volt-club.int-spec.ts` | OK |
| Unitaires serveur | `npx jest` | **1452 / 115 suites** (+ `regles-volt-club.spec.ts`, 11 tests) |
| Migrations | `pnpm db:verifier` | toutes passent sur une base vierge |
| Intégration | `pnpm test:integration` (PostgreSQL 18, Redis 7) | **276 / 36** (+ `volt-club.int-spec.ts`, 4 tests) |

Les 4 tests d'intégration prouvent : cartes gagnées dans l'ordre des niveaux,
une fois, avec les seules commandes créditées (une remise défaite ne compte
pas) et gardées quand le club change ses défis ; saisie refusée (6 cartes
dans un défi, carte d'un autre lieu) ; un autre club refusé partout ;
revente une seule fois, sans bouger les Éclairs gagnés des blasons ; carte
gagnée archivée, visible du seul client qui l'a.

## Documentation mise à jour

CHANGELOG, ROADMAP, REPRISE, PROGRESS, DOMAIN_MODEL, ARCHITECTURE,
CARTE_DU_CODE, TESTING_STRATEGY, SECURITE, DEPLOIEMENT, ENGINEERING_MANUAL
(leçon 80), VOLT_CLUB.md, ADR-0027, SOMMAIRE, le Word des phases.
AGENTS et DESIGN_SYSTEM relus : rien à ajouter à cette étape (aucun écran).

## Risques restants

- Les commandes d'essai comptent comme les autres (même limite que les
  Éclairs).
- Une revente apparaît dans l'historique de l'app comme « Correction » tant
  que l'étape 3 n'a pas ajouté son libellé — sans effet aujourd'hui : aucune
  app ne peut revendre avant l'étape 3.
- ~~Lecture de « 5 cartes par défi » à confirmer~~ : tranché par Rémi le
  08/12 — 5 missions, 6 cartes au plus par défi (1.7.160).
- Droits sur les photos des joueurs : à la charge de chaque club.

## Déploiement

Serveur par `main` (Railway applique la migration au démarrage). Vérifier la
CI verte et `/health` → `commit` = `origin/main`. Rien de visible avant les
étapes 2 et 3.

## Retour arrière

Revenir au commit précédent suffit pour le code (les routes disparaissent).
Les tables et colonnes peuvent rester : rien ne les lit. Pour les retirer :
une migration qui supprime les quatre tables et les trois colonnes, et remet
la contrainte des mouvements sans `REVENTE_CARTE` (après avoir vérifié
qu'aucun mouvement de ce type n'existe).

## Suite — étape 3 écrite en 1.7.161 (08/12)

L'app : `screens/volt-club.screen.tsx` et `components/volt-club/`, entrée
depuis « Mon VOLT » du lieu. Vu à l'aperçu web local (même méthode que
l'étape 2, plus un compte client de test créé dans la base jetable et deux
commandes créditées) : révélation, jauges, album, revente (+30 Éclairs, solde
120 → 150, ligne « Carte revendue »). Audit Codex rendu le même jour ; ses
deux P2 corrigés (bouton « Réessayer », cartes à révéler gardées sur le
téléphone). Reste : la mise à jour à distance (accord de Rémi) et un coup
d'œil sur iPhone et Android. Piège de l'aperçu : Metro lancé avec `CI=1`
ne recharge rien (leçon 83).

## Suite — étape 2 livrée en 1.7.160 (08/12)

La console du club (Configuration → « VOLT CLUB ») ; limites portées à
5 missions et 6 cartes (migration `20261208c_volt_club_cinq_missions`) ;
format de photo `joueur-volt` ; BUG-2026-091 corrigé (le blason d'un palier
s'effaçait à l'enregistrement). Vu à l'aperçu local, avec le serveur compilé
lancé hors de `backend/` (pour ne pas lire `backend/.env`), sur une base
Docker jetable et le compte de démonstration de `prisma/seed.ts`.

## Suite (au 08/12, avant l'étape 2)

Étape 2 : la console du club (collection, défis, revente). Étape 3 : l'app
(album, défis et jauges, carte en grand, revente, révélation) — mise à jour
à distance avec l'accord de Rémi.
