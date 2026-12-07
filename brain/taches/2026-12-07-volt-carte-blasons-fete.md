# Compte rendu — VOLT : carte membre, blasons, éclair 3D, fête des Éclairs

- **Date :** 06/12/2026 (soir) → 07/12/2026 (nuit)
- **Agent / développeur :** Claude Code (Claude Opus 5.5)
- **Commit(s) :** `8cb2fe9` (1.7.152), `b41700d` (publication 1.7.151 + 1.7.152), `c78f248` (1.7.153), `ea70954` (publication 1.7.153)
- **Bug / décision liés :** ADR-0023 (carte et blasons), ADR-0024 (fête des Éclairs)
- **Statut :** TERMINÉ (reste à voir sur téléphone, voir « Suite »)

## Objectif
Donner un nom et une identité au programme de fidélité (« VOLT »), une carte
membre à montrer au comptoir, des blasons par palier déposés par le club, et
de la « satisfaction » à chaque gain d'Éclairs — demandes de Rémi des 06 et
07/12, captures du programme Kingdom de Burger King et vidéo Kling à l'appui.

## Avant
Rewards étape 2 (1.7.145) : paliers, frise, « Utiliser » + QR tournant ; pas
de nom, pas de carte, pas de blason, icônes Ionicons, aucun retour visuel au
moment d'un gain.

## Cause
Sans objet (évolution produit).

## Ce qui a été fait
- **1.7.152** : carte VOLT (code de 9 caractères, QR vers `/c` de l'app
  opérateur, lecture seule au comptoir, lieux des clubs de l'opératrice) ;
  blasons par palier (image déposée dans la console, gagnés avec les Éclairs
  GAGNÉS de la saison, gardés pour toujours) ; éclair 3D partout ; page
  « VOLT, comment ça marche » ; icônes du profil.
- **1.7.153** : la fête des Éclairs (redessinée d'après la vidéo, vrai
  nombre) ; le mot VOLT dessiné par Rémi (Anton, blanc, relief jaune) ; un sac
  orange dans « Mes commandes » ; retouches de l'écran du lieu et de « Mes
  Éclairs ».
- Build Android 1.1.6 code 11 (EAS `512ec006`), déposée par Rémi dans la
  Play Console le 07/12 (guidé pas à pas ; une erreur passagère de la console
  « 75C4E63B » a d'abord empêché la page Production de s'afficher).

## Fichiers
- Créés : `backend/prisma/migrations/20261206d_volt_blasons_carte/`,
  `backend/test/integration/rewards-volt.int-spec.ts`,
  `apps/operator/src/app/c/page.tsx`, `apps/mobile/src/components/`
  (`eclair.tsx`, `blason.tsx`, `carte-volt.tsx`, `mot-volt.tsx`,
  `fete-eclairs.tsx`), `apps/mobile/src/screens/infos-volt.screen.tsx`,
  `apps/mobile/src/lib/gains-eclairs.ts` (+ test), ADR-0023, ADR-0024.
- Modifiés : `rewards/regles-recompenses.ts`, `recompenses.service.ts`,
  `rewards.controller.ts`, `schema.prisma`, `auth.service.ts` (code libéré à
  la suppression), `editeur-paliers.tsx` (console), `rewards-lieu.screen.tsx`,
  `pastille-suivi.tsx`, `saison.screen.tsx`, `mes-rewards.screen.tsx`,
  `App.expo.tsx`, `lib/theme.ts`.

## Base de données
Migration `20261206d_volt_blasons_carte` : `rewards_paliers.blason_url`
(https), `users.code_membre` (unique), table `rewards_blasons` (UUID, unique
client × lieu × seuil). Colonnes facultatives, aucune donnée réécrite.
Rejouée sur base vierge (`pnpm db:verifier`), puis par Railway.

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Serveur | `npx jest` (backend) | 1 421 / 1 421 |
| Typage serveur | `pnpm run typecheck` | OK |
| Intégration | `pnpm test:integration` (PostgreSQL 18, Redis 7, Docker) | 268 / 268 |
| Migrations | `pnpm db:verifier` | vert |
| Console / opérateur | `npx jest`, `tsc` | 50 / 50, 36 / 36 |
| App | `npx jest`, `tsc`, `eslint` | 357 / 357 (1.7.153) |
| Rendu | export web + fausse API locale | « Mon VOLT », blasons, page d'infos, carte, sac, fête (gain simulé de 32) vus |

Pas lancé : un vrai scan de la carte au comptoir ; la fête sur un vrai
téléphone (iOS, Android).

## Documentation mise à jour
CHANGELOG, ROADMAP, REPRISE, PROGRESS, PROJECT, SOMMAIRE, ARCHITECTURE,
AGENTS, DOMAIN_MODEL, SECURITE, DESIGN_SYSTEM, ENGINEERING_MANUAL,
TESTING_STRATEGY, DEPLOIEMENT, CARTE_DU_CODE, DECISIONS (0023, 0024), CLAUDE.md
(publications), Word des phases.

## Risques restants
- La relecture chaque minute de `GET /rewards/me` (ADR-0024) : à remplacer
  par un signal temps réel si le nombre de clients grimpe.
- Une carte VOLT photographiée identifie le client (prénom, solde) auprès
  d'une opératrice : voulu, elle ne permet aucune dépense.

## Déploiement
Serveur `8cb2fe9` : CI verte, `/health` = `8cb2fe9` (migration appliquée).
Vercel vert (console, opérateur, mobile web). Mises à jour à distance avec
l'accord de Rémi : 1.7.151 + 1.7.152 le 07/12 (1.1.6 `1917f578`, 1.1.5
`990b6bf2`, `1.1.4 · ios` `5b2a6bc5`, `1.1.3 · android` `01123f52`) ; 1.7.153
le 07/12 (1.1.6 `5b452b5c`, 1.1.5 `6885fb88`, `1.1.4 · ios` `405cf271`,
`1.1.3 · android` `49786001`).

## Retour arrière
App : republier la mise à jour précédente (`eas update:republish`) ou revenir
au commit d'avant. Serveur : `git revert` ; la migration est additive (les
colonnes et la table peuvent rester, inutilisées).

## Suite
Le voir sur téléphone (fête, carte, sac) ; un essai de scan au comptoir ;
Apple et Google Wallet (Pass Type ID Apple, compte émetteur Google, à fournir
par Rémi) ; suivre la revue Google de la 1.1.6 (code 11).
