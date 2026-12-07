# Compte rendu — Version minimale de l'app et mises à jour à distance appliquées sans attendre

- **Date :** 07/12/2026
- **Agent / développeur :** Claude Code (Opus 5.5), à la demande de Rémi
- **Commit(s) :** `1796d1f` (1.7.155)
- **Bug / décision liés :** ADR-0025 ; ADR-0005 (`runtimeVersion` = version de l'app)
- **Statut :** TERMINÉ — en ligne (`1796d1f`) et mise à jour à distance publiée le 07/12 ; **rien de réglé**

## Objectif
Rémi, le 07/12 : « je pousse les mises à jour mais les clients ont toujours
les anciennes versions » — « un système de Force Update / Minimum Supported
Version, piloté depuis le backend ».

## Avant
- Une mise à jour à distance est téléchargée au lancement mais appliquée au
  lancement SUIVANT (`expo-updates`, `fallbackToCacheTimeout: 0`). Sur iPhone
  surtout, l'app reste en arrière-plan des jours : l'ancienne version reste.
- Quatre builds coexistent (1.1.3 Android, 1.1.4 iOS, 1.1.5, 1.1.6) ; chaque
  mise à jour à distance se publie quatre fois, et rien ne permettait de dire
  à une vieille build « mets-toi à jour ».

## Cause
Confirmée par lecture du code et de la configuration : l'app n'utilisait
aucune fonction de `expo-updates` (ni recherche, ni relance) et n'avait aucune
notion de version minimale.

## Ce qui a été fait
- **Serveur** : module `version-app` — `GET /api/v1/app/version` (public) rend
  `a_jour | conseillee | obligatoire` ; `GET/PUT /api/v1/backoffice/version-app`
  (SUPER_ADMIN). Réglage dans `app_settings` (clé `version_app`, GLOBALE).
  Règles pures (`regles-version-app.ts`) : une valeur abîmée, le web, une
  version illisible ne bloquent jamais ; cache 30 s.
- **Back-office** : « Application » → « Version de l'app » (minimale et
  conseillée par plateforme, message facultatif, encadré d'avertissement).
- **App** : `VersionAppAuDemarrage` (`App.expo.tsx`) lit la décision au
  lancement et au retour (au plus toutes les 10 min) ; écran « Mets à jour
  BreakEat » (`mise-a-jour-app.tsx`) : obligatoire = pas de « Plus tard », mais
  « J'ai une commande en cours » (30 min, ouvre « Mes commandes ») ; conseillée
  = « Plus tard » (3 jours). Jamais pendant une commande, un paiement, une
  récompense, une connexion.
- **Mises à jour à distance** (`mise-a-jour-js.ts`) : recherche et
  téléchargement à chaque retour au premier plan ; relance au retour après
  10 min d'absence, hors des mêmes écrans.
- Au passage, **la 1.7.154 publiée** (accord de Rémi) : la 1.1.6 est partie,
  les trois autres ont été refusées par EAS parce que des fichiers du serveur
  avaient été créés pendant la publication ; republiées après `git stash -u`
  (1.1.6 `47f71cc3`, 1.1.5 `195846bf`, `1.1.4 · ios` `d0d4ea52`,
  `1.1.3 · android` `92fa5ad1`).

## Fichiers
- Créés : `backend/src/modules/version-app/` (règles, service, contrôleurs,
  module, trois specs), `backend/test/integration/version-app.int-spec.ts`,
  `apps/backoffice/src/app/(backoffice)/version-app/page.tsx`,
  `apps/mobile/src/lib/version-app.ts`, `apps/mobile/src/lib/mise-a-jour-js.ts`,
  `apps/mobile/src/components/mise-a-jour-app.tsx` et leurs tests,
  `brain/DECISIONS/ADR-0025-version-minimale-et-mises-a-jour.md`.
- Modifiés : `backend/src/app.module.ts`, `apps/backoffice/src/app/(backoffice)/layout.tsx`,
  `apps/backoffice/src/lib/api/backoffice-client.ts`, `apps/mobile/App.expo.tsx`,
  `apps/mobile/src/lib/api/mobile-api.ts`.

## Base de données
Aucune migration : une ligne `app_settings` (clé `version_app`, portée
GLOBALE) apparaît au premier enregistrement depuis le back-office.

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Serveur, unitaires | `npx jest` (backend) | **1432 / 113 suites** |
| Serveur, typage | `pnpm run typecheck` | OK |
| Serveur, intégration | `pnpm test:integration` sur `postgres:18-alpine` (15432) et `redis:7-alpine` (16379) | **271 / 35 suites** |
| App | `npx jest` (apps/mobile) | **366 / 47 suites** |
| App, typage et lint | `npx tsc --noEmit`, `npx eslint` | OK |
| Back-office | `tsc`, `eslint`, `next build` | OK (`/version-app` construite) |

Pas lancé : un essai sur téléphone. La relance automatique et le lien vers le
store ne se vérifient que sur une build installée.

## Documentation mise à jour
CHANGELOG, ROADMAP, REPRISE, PROGRESS, CLAUDE.md (§ 6), DEPLOIEMENT,
ARCHITECTURE, CARTE_DU_CODE, DOMAIN_MODEL, SECURITE, TESTING_STRATEGY,
DESIGN_SYSTEM, ENGINEERING_MANUAL (leçons 76-77), AGENTS, DECISIONS (0025),
SOMMAIRE, Word des phases.

## Risques restants
- **Régler une version minimale avant que la build soit en ligne sur le store
  bloquerait les clients sans rien à installer.** Android 1.1.6 et iOS 1.1.6
  sont en revue au 07/12 : ne rien régler avant leur publication.
- La garde n'atteint une build que par mise à jour à distance : une build
  antérieure à 1.1.3 ne peut pas être bloquée.
- La relance au retour ramène sur l'accueil.

## Déploiement
Serveur et back-office par `main` : `/health` → `commit` = `1796d1f`, CI verte,
Vercel vert ; `GET /app/version?plateforme=ios&version=1.1.4` → `a_jour` (rien
de réglé). Mise à jour à distance publiée le 07/12 avec l'accord de Rémi (1.1.6 `7c8a68d9`, 1.1.5 `66da01b4`, `1.1.4 · ios` `7dd836e0`, `1.1.3 · android` `49b40cfa`), dépôt propre pendant la publication.

## Retour arrière
Rien n'est réglé par défaut. Pour annuler un blocage : vider les versions dans
le back-office (effet en moins d'une minute, cache 30 s). Pour retirer le code :
`git revert` du commit ; la ligne `app_settings` peut rester (ignorée).

## Suite
1. Voir sur téléphone : la garde arrive avec la 1.7.155 ; la relance au retour après 10 min.
2. Quand Android 1.1.6 et iOS 1.1.6 sont **en ligne** : régler la version
   conseillée à 1.1.6, puis la minimale quand Rémi le décide.
3. Une fois les anciennes builds arrêtées, ne plus publier pour leurs runtimes.
