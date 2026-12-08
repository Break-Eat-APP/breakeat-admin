# Compte rendu — VOLT CLUB et Rewards en un seul module ; « Mes cartes de collection »

- **Date :** 08/12/2026
- **Agent / développeur :** Claude Code (Claude Opus 5.5)
- **Commit(s) :** 1.7.163 (voir `git log`) ; avant elle, 1.7.161 et 1.7.162 publiées à distance le même jour
- **Bug / décision liés :** ADR-0021 (Rewards), ADR-0027 (VOLT CLUB) — aucune décision nouvelle : rangement des écrans, pas de règle métier
- **Statut :** TERMINÉ — en ligne (`0606010`) et publié à distance le 08/12 (1.1.6 `f19b00d4`, 1.1.5 `b46cccf3`, `1.1.4 · ios` `6dfd2e9d`, `1.1.3 · android` `5ca677ed`)

## Objectif

Rémi, le 08/12, après avoir vu VOLT CLUB dans la console :

- « Tu as mis VOLT CLUB à part des Rewards. Ce qui serait bien, c'est de
  mettre VOLT CLUB Rewards en un seul module, et à l'intérieur toutes les
  configurations » : deux sections, **la collection des cartes** et **la
  configuration du VOLT CLUB**, et **Rewards** garde le programme, les
  paliers et les Éclairs.
- Dans l'app : « Où se trouvent mes cartes de collection ? Lorsque je clique
  sur mon programme VOLT du lieu, il faudrait créer une section, mes cartes
  de collection. »
- Puis une documentation conforme à la gouvernance, tous les dossiers et le
  sommaire à jour.

## Avant

- **Console** : Configuration avait deux entrées, « Rewards » (`/rewards`,
  mise en avant) et « VOLT CLUB » (`/volt-club`). Le club passait de l'une à
  l'autre alors qu'elles parlent de la même fidélité, et VOLT CLUB ne vit pas
  sans un programme Rewards ouvert.
- **App** : dans « Mon VOLT » d'un lieu, l'entrée VOLT CLUB n'apparaissait
  que pour un client connecté **et** un club ayant déjà créé des cartes ; sans
  titre de section. De plus, sur le téléphone de Rémi, la 1.7.161 (qui
  apporte VOLT CLUB dans l'app) venait seulement d'être publiée à distance.

## Cause

Confirmée par lecture du code : la condition
`connecte && club && club.cartes.length > 0` dans
`rewards-lieu.screen.tsx` cachait l'entrée tant que le club n'avait pas de
cartes ; et deux entrées de menu distinctes dans `lib/nav.ts`.

## Ce qui a été fait

- **Console — un module, trois onglets** (`/rewards`) :
  - **Rewards** : nom, barème, Ouvrir / Fermer, chiffres de la saison,
    paliers et produits (contenu de l'ancienne page, déplacé tel quel dans
    `components/rewards/programme-rewards.tsx`) ;
  - **Collection des cartes** : les cartes de joueurs (`CollectionVolt`) ;
  - **Configuration VOLT CLUB** : les défis et leurs missions
    (`EditeurDefis`), la revente par rareté.
  - Les deux onglets VOLT CLUB partagent un composant
    (`components/volt-club/console-volt-club.tsx`, `vue` = `cartes` |
    `defis`) qui charge une fois les données du club.
  - L'onglet ouvert s'écrit dans l'adresse (`?section=cartes`,
    `?section=volt-club`) par `history.replaceState`, et se relit au
    chargement : un lien gardé rouvre le bon onglet. Fonctions pures et
    testées dans `lib/module-rewards.ts`.
  - `/volt-club` n'est plus qu'un `redirect` vers `/rewards?section=cartes`.
  - Le menu (`lib/nav.ts`) n'a plus qu'une entrée, « VOLT CLUB · Rewards »,
    mise en avant en tête de Configuration.
- **App — « Mes cartes de collection »** (`rewards-lieu.screen.tsx`) : une
  section titrée comme « Ma carte » et « Mes blasons », sous le solde,
  toujours là pour un client connecté ; elle porte l'entrée VOLT CLUB, ou,
  si le club n'a pas encore de cartes, une phrase d'attente.
- **Mise à jour à distance de la 1.7.161 et de la 1.7.162**, avec l'accord de
  Rémi (« Oui, publie ») : 1.1.6 `9e94e67f`, 1.1.5 `e18195be`,
  `1.1.4 · ios` `5ac289a7`, `1.1.3 · android` `42188e8e` (« Published! »
  ×4 ; les deux fichiers non suivis du dépôt mis de côté pendant la
  publication, puis remis).

## Fichiers

- Créés : `apps/admin/src/lib/module-rewards.ts`,
  `apps/admin/src/lib/module-rewards.spec.ts`,
  `apps/admin/src/components/rewards/programme-rewards.tsx`,
  `apps/admin/src/components/rewards/bandeau.tsx`,
  `apps/admin/src/components/volt-club/console-volt-club.tsx`,
  ce compte rendu.
- Modifiés : `apps/admin/src/lib/nav.ts`,
  `apps/admin/src/app/(admin)/rewards/page.tsx` (le module),
  `apps/admin/src/app/(admin)/volt-club/page.tsx` (le renvoi),
  `apps/mobile/src/screens/rewards-lieu.screen.tsx`.

## Base de données

Aucune migration. Aucune route du serveur touchée.

## Tests

| Quoi | Commande | Résultat |
|---|---|---|
| Console, unitaires | `npx jest` (apps/admin) | 64 / 64, 8 suites (+ `module-rewards.spec.ts`, 5 tests) |
| Console, typage | `npx tsc --noEmit -p .` | OK |
| Console, lint | `npx eslint` sur les fichiers touchés | OK |
| App, unitaires | `npx jest` (apps/mobile) | 377 / 377, 49 suites |
| App, typage et lint | `npx tsc --noEmit -p .`, `npx eslint src/screens/rewards-lieu.screen.tsx` | OK |
| Aperçu local | console (port 3001) et app web (8081) sur l'API d'aperçu (3999, base Docker jetable, club de démonstration) | Entrée unique dans Configuration, trois onglets, adresse de chaque onglet, `/volt-club` → collection, section de l'app : vus et capturés |

Pas vu : l'état « le club n'a pas encore de cartes » de l'app (le club de
démonstration en a six) ; le rendu sur iPhone et Android.

## Documentation mise à jour

`CHANGELOG.md` (1.7.163, et la 1.7.162 marquée publiée), `brain/ROADMAP.md`,
`REPRISE.md` (blocs 1.7.163 et mise à jour à distance du 08/12),
`PROGRESS.md`, `GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md`,
`brain/DESIGN_SYSTEM.md` (onglets en pilule de la console, section de
l'app), `brain/ARCHITECTURE.md`, `brain/DEPLOIEMENT.md`,
`brain/TESTING_STRATEGY.md`, `brain/ENGINEERING_MANUAL.md` (leçons 87 et
88), `brain/rewards/VOLT_CLUB.md`, ADR-0027 (statut), `SOMMAIRE.md`, le Word
des phases. Vérifiés sans rien à ajouter : `brain/DOMAIN_MODEL.md` (aucune
donnée nouvelle), `brain/SECURITE.md` (droits inchangés, toujours vérifiés au
serveur), `brain/AGENTS.md`.

## Risques restants

- Les favoris du navigateur pointant vers `/volt-club` passent par le
  renvoi : sans risque, mais un saut de page.
- La phrase d'attente de l'app (« … n'a pas encore créé ses cartes de
  joueurs ») s'affiche dans tous les lieux dont le programme est ouvert et
  qui n'ont pas de cartes : voulu par Rémi (une section toujours visible),
  à revoir s'il préfère la cacher.

## Déploiement

Console et app web : push sur `main` (Vercel), après accord de Rémi sur les
captures. Vérifier : CI verte, déploiements Vercel (console,
`breakeat-admin-mobile`). Serveur non touché (`/health` garde son commit).
Fait : CI verte, Vercel vert (console, `breakeat-admin-mobile`, back-office, opérateur). Téléphones : mise à jour à distance publiée le 08/12 avec l'accord de Rémi (1.1.6 `f19b00d4`, 1.1.5 `b46cccf3`, `1.1.4 · ios` `6dfd2e9d`, `1.1.3 · android` `5ca677ed`, « Published! » ×4).

## Retour arrière

`git revert` du commit 1.7.163 : l'ancienne page `/volt-club` et les deux
entrées de menu reviennent ; aucune donnée à reprendre.

## Suite

- Regarder sur iPhone et Android : l'arc de « Mes commandes », le rond en
  couleur, l'éclair blanc, l'album, la révélation et la nouvelle section.
- Les clubs : créer leurs cartes et défis dans le nouvel onglet ; recette
  réelle (achat de test Flaix, remise, puis album du même compte).
