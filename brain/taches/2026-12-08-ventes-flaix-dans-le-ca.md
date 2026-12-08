# Compte rendu — Les ventes Flaix dans le CA du back-office

- **Date :** 08/12/2026
- **Agent / développeur :** Claude Code (Opus 5.5), à la demande de Rémi
- **Commit(s) :** voir `git log` (1.7.157)
- **Bug / décision liés :** ADR-0026 ; ADR-0017, ADR-0021
- **Statut :** TERMINÉ — à vérifier en ligne (`/health`, tableau de bord)

## Objectif
Rémi, le 08/12 : « ce sont la même société, pas de différence de CA, donc je
veux que mes commandes et CA augmentent lorsque Flaix fait remonter des
commandes ».

## Avant
« Vue d'ensemble » ne comptait que les `Order` payées par BreakEat et les
ventes de l'ancienne plateforme. Tous les lieux publics encaissant par Flaix
(ADR-0017), le CA et le nombre de commandes ne bougeaient plus.

## Ce qui a été fait
- **Règle métier changée** (ADR-0026) : le CA TTC, le CA HT et les commandes
  comprennent les commandes Flaix suivies, hors annulées / remboursées /
  échouées / expirées.
- `backend/src/modules/flaix/montants-commande-flaix.ts` (pur, testé) :
  `ETATS_FLAIX_SANS_VENTE`, `tauxEnPourcentage`, `centimesHtDepuisLignes`
  (HT ligne par ligne, taux par taux ; null si un taux manque).
- `surveillance-commandes-flaix.service.ts` : le HT s'écrit à la création du
  suivi ; `completerLesTotaux` complète le TTC ET le HT manquants quand la
  liste Flaix est relue, sans rien écraser.
- `backoffice.service.ts` (`getGlobalKpis`) : un agrégat de
  `suiviCommandeFlaix` s'ajoute ; la réponse porte `flaix` (commandes, TTC,
  HT, commandes sans HT) ; panier moyen sur les montants connus.
- Back-office (`overview/page.tsx`) : « dont Flaix … » sous le CA TTC, le CA
  HT et les commandes.

## Base de données
Migration `20261208_suivi_flaix_total_ht` : une colonne `INTEGER` facultative
sur `suivis_commandes_flaix`, sans clé étrangère. Rejouée sur base vierge
(`pnpm db:verifier`, Docker).

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Serveur, unitaires | `npx jest` (backend) | **1437 / 114 suites** |
| Serveur, typage | `pnpm run typecheck` | OK |
| Serveur, lint | `npx eslint` (fichiers touchés) | OK |
| Migrations | `pnpm db:verifier` | OK |
| Serveur, intégration | `pnpm test:integration` (postgres:18-alpine 15432, redis:7-alpine 16379) | **272 / 35 suites** (+ ventes Flaix dans le CA, HT complété) |
| Back-office | `tsc`, `eslint`, `npx jest`, `next build` | OK, 44 tests |

## Risques restants
- Seules les commandes passées depuis l'app comptent (pas tout le lieu chez Flaix).
- Si Flaix ne donne pas les taux de TVA de ses lignes, le HT reste incomplet :
  le tableau le dit (« N sans TVA détaillée »).
- La console du club ne compte pas encore les ventes Flaix.

## Retour arrière
Retirer l'agrégat Flaix de `getGlobalKpis` ; la colonne peut rester.

## Correction (1.7.158, le même jour)
Rémi : des commandes fictives (le Mans) étaient comptées ; attendre ses
chiffres officiels. Sans `VENTES_FLAIX_DEPUIS`, rien de Flaix ne compte ;
le chiffre officiel (variables `HISTORIQUE_FLAIX_*`) arrêté à cette date
s'ajoute, puis les commandes suivies depuis. Tests : serveur 1441 / 114,
intégration 272 / 35.

## Suite
Ouvrir « Vue d'ensemble » après déploiement : le CA doit monter de la part
Flaix. Si « sans TVA détaillée » égale le nombre de commandes Flaix, Flaix ne
donne pas ses taux : le lui demander.
