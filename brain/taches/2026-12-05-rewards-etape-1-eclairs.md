# Compte rendu — Rewards, étape 1 : les Éclairs d'un lieu

- **Date :** 05/12/2026
- **Agent / développeur :** Claude Code (Opus 5.5)
- **Commit(s) :** `13850cd`
- **Bug / décision liés :** ADR-0021 ; audit `brain/rewards/AUDIT_PHASE_0.md` (§ 8, étape 1) ; limite BUG-2026-085 (Dôme)
- **Statut :** TERMINÉ — serveur en ligne, mise à jour à distance publiée le 05/12 (1.1.6 `82bbdad0`, 1.1.5 `cee5dfef`, `1.1.4 · ios` `ae655536`, `1.1.3 · android` `7e067275`)

## Objectif

Rémi, le 05/12 : « Lance l'étape 1 des rewards ». L'étape 1 de l'audit : le
total TTC gardé sur le suivi de commande Flaix ; un portefeuille par lieu ; le
plan du lieu réglé dans la console du club ; le crédit à la remise, repris si
la remise est défaite ; les Éclairs et l'historique sur l'écran du lieu ;
l'éclair à côté du profil. Le chemin des récompenses, « Utiliser » et
« Remettre » sont l'étape 2 (Rémi en dessine l'écran).

## Avant

Aucun programme de fidélité ne voyait les commandes Flaix : le moteur de la
phase 20 (`modules/loyalty`) ne connaît que les commandes payées par Stripe dans
BreakEat, qui ne servent plus. Le suivi Flaix (`SuiviCommandeFlaix`) savait
quand une commande était remise, mais ne gardait pas son total.

## Cause

Sans objet (nouvelle fonction).

## Ce qui a été fait

- **Le total** : la surveillance Flaix garde `total.ttc` en centimes à la
  création du suivi et complète, à chaque passage, un suivi qui ne l'avait pas
  (`completerLesTotaux`).
- **Le crédit** : un balayage chaque minute (`RewardsService.balayer`) lit les
  suivis remis des 14 derniers jours sans ligne de crédit. Le lieu se retrouve
  par le match importé (`Event.flaixEventId`), sinon par le lieu Flaix
  (`Venue.flaixVenueId`) ; ambigu → rien. Plan ouvert, remise après
  l'ouverture, total connu → `floor(centimes × barème / 100)` Éclairs, dans la
  saison de la remise (juillet → juin, heure de Paris). Une seule transaction :
  portefeuille (incrément), ligne de crédit (clé = le jeton du suivi : une
  commande ne crédite qu'une fois, même balayée deux fois en même temps),
  mouvement `GAIN`. Une remise défaite → `ANNULATION` (la ligne passe
  `ANNULEE`) ; refaite → nouveau `GAIN`. Pourquoi un balayage et pas un crochet
  dans la surveillance : la remise y est posée à quatre endroits ; le balayage
  « promis puis rattrapé » ne dépend d'aucun d'eux.
- **Les cas sans Éclairs** se notent une fois (`IGNOREE`, avec la raison :
  `LIEU_INCONNU`, `PROGRAMME_FERME`, `AVANT_OUVERTURE`, `TOTAL_INCONNU`) : on ne
  crédite pas après coup une commande remise plan fermé.
- **API** : `GET /rewards/venues/:venueId` (visiteur : le plan seul ; connecté :
  son total, la saison et 30 mouvements) ; `GET /rewards/me` (les lieux où il a
  des Éclairs, et combien de plans sont ouverts) ; console :
  `GET`/`PUT /organizations/:orgId/venues/:venueId/rewards` (gérant du club,
  super admin relu en base).
- **Console du club** : page « Rewards » (Configuration) : état, clients et
  Éclairs de la saison, nom du programme, barème (1 à 1000 Éclairs par euro,
  exemple chiffré), Ouvrir / Fermer.
- **App** : pastille « ⚡ 1 660 Éclairs » sur l'écran du lieu (« Rewards » pour
  un visiteur) → écran « Rewards » du lieu (total, comment gagner, historique) ;
  éclair blanc à côté de l'avatar de l'accueil → « Mes Éclairs » (les lieux).
  L'éclair n'apparaît que si au moins un lieu a ouvert son programme ; la
  pastille, que si le lieu a le sien ouvert.

**Écart avec l'audit, assumé** : l'audit (§ 7) proposait de faire passer
`LoyaltyAccount` de « par club » à « par lieu ». Ce compte sert au paiement
Stripe de la phase 20 (réservation des points avant `/checkout`) : le toucher
engageait un chemin de paiement pour rien. Les Rewards ont leurs propres
tables ; la phase 20 reste telle quelle.

## Fichiers

- Créés : `backend/prisma/migrations/20261205_rewards_eclairs/migration.sql` ;
  `backend/src/modules/rewards/` (`regles-rewards.ts` et sa spec,
  `rewards.service.ts`, `rewards.controller.ts`, `rewards.module.ts`,
  `dto/regler-programme.dto.ts`) ; `backend/test/integration/rewards-eclairs.int-spec.ts` ;
  `apps/admin/src/app/(admin)/rewards/page.tsx` ;
  `apps/mobile/src/lib/rewards.ts` et son test ;
  `apps/mobile/src/screens/rewards-lieu.screen.tsx`, `mes-rewards.screen.tsx`.
- Modifiés : `backend/prisma/schema.prisma`, `backend/src/app.module.ts`,
  `backend/src/modules/flaix/surveillance-commandes-flaix.service.ts` ;
  `apps/admin/src/lib/api/admin-client.ts`, `apps/admin/src/lib/nav.ts` ;
  `apps/mobile/App.expo.tsx`, `src/navigation/root-navigator.tsx`,
  `src/lib/api/mobile-api.ts`, `src/screens/saison.screen.tsx`,
  `src/screens/venue-discovery.screen.tsx`.

## Base de données

Migration `20261205_rewards_eclairs` : une colonne `suivis_commandes_flaix.total_ttc_centimes`
(nullable) et quatre tables (`rewards_programmes`, `rewards_portefeuilles`,
`rewards_mouvements`, `rewards_credits_commandes`), clés `UUID`, contraintes
`CHECK` (barème 1–1000, nom 1–40 caractères, types et états connus). Rien de
destructif ; les suivis existants gardent un total vide, complété au prochain
passage s'ils sont encore dans la liste du client. Rejouée sur un PostgreSQL
réel : `pnpm db:verifier` (OK) et la base des tests d'intégration.

## Tests

| Quoi | Commande | Résultat |
|---|---|---|
| Serveur, unitaires | `npx jest` (backend) | 1401 / 1401 (107 suites) |
| Serveur, typage | `pnpm run typecheck` | OK |
| Serveur, lint | `npx eslint "src/**/*.ts" "test/**/*.ts"` | OK |
| Intégration (PostgreSQL 18, Redis 7) | `pnpm test:integration` | 253 / 253 (31 suites), dont 5 Rewards |
| Migration | `pnpm db:verifier` | OK |
| Console | `tsc`, `eslint` | OK |
| App | `tsc`, `eslint`, `npx jest` | OK ; 339 / 339 (41 suites) |

Pas vu sur un téléphone : l'app attend la mise à jour à distance ; aucun plan
n'est ouvert en production.

## Documentation mise à jour

CHANGELOG (1.7.143), ROADMAP, REPRISE, PROGRESS, ADR-0021 (mise en œuvre),
audit (§ 7, § 8), ARCHITECTURE, CARTE_DU_CODE, DOMAIN_MODEL, TESTING_STRATEGY,
SECURITE, DESIGN_SYSTEM, DEPLOIEMENT, ENGINEERING_MANUAL, SOMMAIRE, Word des
phases. AGENTS : rien à changer (vérifié).

## Risques restants

- **Le Dôme ne gagne rien** tant que l'API Flaix ne rend pas ses commandes
  (BUG-2026-085) : sans suivi, pas de remise vue.
- Une commande remise plus de 14 jours après sa création n'est pas balayée
  (fenêtre bornée exprès) ; une remise défaite plus de 14 jours après non plus.
- Le total vient de Flaix tel quel ; un total modifié chez Flaix APRÈS le
  crédit n'est pas recalculé (pas de remboursement en V1, décision de Rémi).

## Déploiement

Serveur : push sur `main` (`13850cd`) → Railway a appliqué la migration ; CI
verte, `/health` = `13850cd`, `GET /rewards/venues/:id` répond en production. Console : Vercel. App : **mise à jour à distance publiée le 05/12 avec
l'accord de Rémi** (1.1.6 `82bbdad0`, 1.1.5 `cee5dfef`, `1.1.4 · ios` `ae655536`,
`1.1.3 · android` `7e067275`) — aucune build : tout est du JavaScript (aucun
module natif nouveau).

## Retour arrière

Fermer le programme dans la console arrête tout gain. Le code se retire par
`git revert` ; les tables peuvent rester (rien ne les lit sans le module). La
colonne `total_ttc_centimes` est inoffensive.

## Suite

Étape 2 (après le design de Rémi) : les étapes du chemin dans la console, le
dessin du chemin dans l'app, « Utiliser » (QR code 15 min), la page de scan
« Remettre » / « Refuser » dans `apps/operator`.
