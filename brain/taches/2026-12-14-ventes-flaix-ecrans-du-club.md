# Compte rendu — Les ventes Flaix dans « Mes clients » et le tableau de bord du club

- **Date :** 14/12/2026
- **Agent / développeur :** Claude (Claude Code), pour Rémi
- **Commit(s) :** 1.7.164 (voir `git log`, « ventes Flaix »)
- **Bug / décision liés :** BUG-2026-092, ADR-0026 (révisée le 14/12), ADR-0017
- **Statut :** TERMINÉ (à vérifier en production sur les vrais clubs)

## Objectif
Rémi : « Tout est à 0, alors que j'ai fait beaucoup plus d'événements… au
Dôme de Marseille, Arena d'Aix-en-Provence, Spartiate, tout est à 0. »
Faire remonter les commandes de ces lieux dans « Mes clients » et le tableau
de bord du club.

## Avant
« Mes clients » (clients, nouveaux clients, détail par jour, fichier client)
et le tableau de bord (CA, commandes, panier, performance par match) à 0 pour
les clubs dont les lieux encaissent par Flaix.

## Cause
Confirmée par lecture du code. Ces écrans ne lisaient que les `Order`
(commandes payées par BreakEat, `perimetreCa`). Depuis ADR-0017, les lieux
publics encaissent par Flaix : une commande Flaix n'a pas d'`Order`, elle vit
dans `suivis_commandes_flaix`, sans club ni lieu BreakEat (seulement le match
et le lieu CHEZ FLAIX). ADR-0026 l'avait noté (« Non fait »). Pas une panne ;
les journaux n'avaient rien à dire.

## Décisions de Rémi (14/12)
1. Compter à partir du **01/12/2026** (les essais d'avant restent de côté).
2. **Remises seulement**.
3. **Une seule date** : le CA du back-office suit la même règle (il ne
   comptait plus rien de Flaix depuis la 1.7.158).

## Ce qui a été fait
- `backend/src/modules/flaix/ventes-flaix.ts` : la règle unique
  (`debutVentesFlaix` — 01/12/2026 ou `VENTES_FLAIX_DEPUIS` ;
  `perimetreVentesFlaix` — remise, ni annulée ni remboursée) ;
  `ventesFlaixDuClub` (rattachement : match importé, sinon lieu Flaix porté
  par un seul lieu ; ambigu → rien ; un match importé chez un autre club
  l'emporte) ; `bilanVentesFlaix`.
- `clients` : liste, CSV et fiche comptent les ventes Flaix (fiche : numéro de
  comptoir, jamais le jeton Flaix) ; pas de produit préféré Flaix (lignes non
  gardées).
- `frequentation` : « Ont commandé », nouveaux clients, détail par jour, par lieu.
- `stats` : bloc `flaix` À PART dans l'aperçu du club, chaque match et la page
  d'un match ; `revenue`/`ordersCount` inchangés (la comptabilité les lit).
- `backoffice` : CA Flaix = remises depuis la même date.
- Console : `lib/ventes-flaix.ts` additionne pour le tableau de bord et la page
  d'un match (« dont X via Flaix », date de début écrite) ; note dans « Mes clients ».

## Fichiers
- Créés : `backend/src/modules/flaix/ventes-flaix.ts` (+ spec),
  `apps/admin/src/lib/ventes-flaix.ts` (+ spec).
- Modifiés : `clients.service.ts`, `frequentation.service.ts`,
  `stats.service.ts`, `backoffice.service.ts`, `historique-ventes.ts` (+ leurs
  specs), `test/integration/suivi-commandes-flaix.int-spec.ts`,
  `apps/admin` : `dashboard/page.tsx`, `events/[id]/page.tsx`,
  `clients/page.tsx`, `lib/api/admin-client.ts` ; `backend/.env.example`.

## Base de données
Aucune migration.

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Serveur | `npx jest` (backend) | 1466 / 116 suites |
| Typage serveur | `pnpm run typecheck` | propre |
| Intégration | `jest --config ./test/jest-integration.json`, PostgreSQL 18 + Redis 7 (Docker) | 276 / 36 |
| Console | `npx jest`, `tsc`, lint (apps/admin) | 69 / 9 suites, propres |
| Rendu | aperçu local (base jetable, 6 ventes Flaix d'exemple + 3 à écarter) | tableau de bord, Mes clients, page d'un match conformes ; captures montrées à Rémi |

Non vérifié : les vrais clubs en production (dépend des `flaixEventId` /
`flaixVenueId` posés).

## Documentation mise à jour
CHANGELOG, ROADMAP, REPRISE, PROGRESS, ADR-0026, BUGS_ET_INCIDENTS,
CARTE_DU_CODE, ARCHITECTURE, DOMAIN_MODEL, TESTING_STRATEGY,
ENGINEERING_MANUAL (leçon 89), DEPLOIEMENT, `.env.example`, SOMMAIRE, Word
des phases. Vérifiés sans ajout : DESIGN_SYSTEM, AGENTS, SECURITE.

## Risques restants
- Seules les commandes passées depuis l'app BreakEat (suivies) comptent.
- Une commande d'essai remise après le 01/12 compterait.
- Une commande sans total (suivi d'avant le 05/12) compte à 0 €.
- Un lieu dont les matchs n'ont pas de `flaixEventId` et le lieu pas de
  `flaixVenueId` reste à 0.
- La fréquentation (visiteurs) n'est pas concernée.

## Déploiement
Par `main` : Railway (serveur) et Vercel (console). Vérifier CI, Vercel et
`/health` (`commit` = `origin/main`).

## Retour arrière
Revenir le commit ; aucune donnée écrite.

## Complément — les lieux d'essai (1.7.165)
Rémi, juste après la mise en ligne : une cinquantaine de commandes de test,
depuis plusieurs comptes, aucune réelle ; lieux d'essai : Stade
Marie-Marvingt, Le Mans FC, Stade Marcel-Michelin. `LIEUX_D_ESSAI`
(`flaix/ventes-flaix.ts`) les écarte partout (écrans du club et back-office).
Serveur 1470 / 116, intégration 276 / 36. Reste ouvert : les commandes
BreakEat (`Order`) de ces lieux, toujours comptées.

## Complément — commandes BreakEat des lieux d'essai (1.7.166)
« Oui, écarte-les » : `perimetreCa` écarte aussi les lieux d'essai
(`common/helpers/lieux-d-essai.ts`), partout où le CA BreakEat est lu.
Serveur 1473 / 117, intégration 277 / 37.

## Constat après la mise en ligne
Rémi : seule l'Arena d'Aix remonte ; Dôme, Spartiates et autres à 0. Cause
non établie (pas d'accès à la base de production) ; pistes et chiffres à
relever chez Flaix : REPRISE, « POINT SUR LES VENTES FLAIX ».

Mis de côté par Rémi le 14/12 : « toutes les commandes passent par BreakEat » ;
il apportera les chiffres de son ancien back-office et de Flaix, on retirera les
essais et on cherchera pourquoi les nouvelles commandes par lieu ne remontent pas.

## Suite
Rémi ouvre le tableau de bord du Dôme, de l'Arena d'Aix et des Spartiates
et dit si les chiffres correspondent à ce qu'il attend.
