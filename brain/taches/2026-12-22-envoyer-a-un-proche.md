# Compte rendu — « Envoyer à un proche »

- **Date :** 22/12/2026
- **Agent / développeur :** Claude (Claude Code), à la demande de Rémi
- **Commit(s) :** voir `git log` (« feat: envoyer le bon a un proche (1.7.180) »)
- **Bug / décision liés :** ADR-0032
- **Statut :** TERMINÉ côté serveur et web ; mise à jour à distance de l'app à demander

## Objectif
Permettre au client d'envoyer son bon de commande (WhatsApp, Messages…) à celui
qui va la chercher, avec un lien qui dit en direct si elle est prête.

## Avant
Le client envoyait une capture du ticket : rien ne disait au proche quand y
aller. Le lien de suivi Flaix existait, mais son reçu montre le nom, le
téléphone, l'e-mail et le prix du client.

## Cause
Sans objet (fonction nouvelle).

## Ce qui a été fait
- Serveur : module `bons` — création du lien (client de la commande, commande
  en cours), page publique `GET /public/bons/:code` sans donnée personnelle ni
  prix, fermée 2 h après la remise et 12 h après la commande au plus.
- App : bouton et rappel sur le ticket, message prêt et partage du téléphone,
  page `/bon/<code>` (web, sans compte).
- Maquettes, puis captures de l'app réelle (faux serveur local) validées par Rémi.

## Fichiers
- Créés : `backend/src/modules/bons/` (règles, service, contrôleur, module,
  test), `backend/prisma/migrations/20261222_bons_partages/`,
  `backend/test/integration/bons-partages.int-spec.ts`,
  `apps/mobile/src/lib/envoyer-bon.ts` (+ test), `apps/mobile/src/screens/bon.screen.tsx`,
  `brain/DECISIONS/ADR-0032-envoyer-le-bon-a-un-proche.md`.
- Modifiés : `schema.prisma`, `app.module.ts`, `flaix.controller.ts` (+ test),
  `flaix.module.ts`, `order-history.screen.tsx`, `mobile-api.ts`,
  `App.expo.tsx`, `root-navigator.tsx`, `app-bottom-bar.tsx`, `version-app.ts`.

## Base de données
Migration `20261222_bons_partages` : table neuve, clés UUID vers `users` et
`orders`, TEXT vers `suivis_commandes_flaix.jeton`, contrainte « une seule
commande ». Aucune ligne existante touchée. Rejouée sur une base neuve
(`prisma migrate deploy`) et par `pnpm db:verifier`.

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Serveur | `npx jest` (backend) | 1508 / 120 ✅ |
| Intégration, base réelle | `pnpm test:integration` (Postgres 18, Redis 7 en Docker) | 296 / 38 ✅ |
| Migrations | `pnpm db:verifier` | ✅ |
| Typage, lint serveur | `pnpm run typecheck`, `pnpm run lint` | ✅ (0 erreur, 14 avertissements anciens) |
| App | `npx jest`, `tsc --noEmit`, `eslint` | 383 / 50 ✅ |
| Rendu | export web local + faux serveur, navigateur à 375 px | 5 états de la page, ticket ✅ |

Pas lancé : le partage sur un vrai téléphone (iOS, Android) — il viendra avec
la mise à jour à distance.

## Documentation mise à jour
CHANGELOG, ROADMAP, REPRISE, PROGRESS, SOMMAIRE, ARCHITECTURE, DOMAIN_MODEL,
SECURITE, DEPLOIEMENT, TESTING_STRATEGY, ENGINEERING_MANUAL (règle 98),
DESIGN_SYSTEM, CARTE_DU_CODE, DECISIONS (ADR-0032), Word des phases.
AGENTS : rien à ajouter (aucun rôle ne change).

## Risques restants
- L'adresse du lien est celle de l'app web ; changer de domaine fermerait les
  liens déjà envoyés.
- Pas de révocation à la main : le lien se ferme seul.
- Le partage dépend de la mise à jour à distance pour les téléphones.

## Déploiement
Serveur et app web par `main` (Railway, Vercel), commit `fca477f` le 22/12 :
CI verte, `/health` rend `fca477f` (la migration est donc passée), app web
déployée par Vercel ; `GET /public/bons/<code inconnu>` répond 404 en production.

Mise à jour à distance publiée le 22/12 avec l'accord de Rémi (« Published! » ×4) :
1.1.6 `e71addae`, 1.1.5 `fde738e5`, `1.1.4 · ios` `5c9acf22`, `1.1.3 · android` `76784af4`.
Audit du jour corrigé en 1.7.181 (Railway `0638153`) : voir
`brain/audits/REPONSE_AUDIT_BON_PARTAGE_2026-12-22.md`.

## Retour arrière
Revenir au commit précédent suffit : la table `bons_partages` peut rester (rien
d'autre ne la lit). Pour l'enlever : `DROP TABLE bons_partages;` puis retirer la
migration — les liens déjà envoyés cessent alors de répondre.

## Suite
- Essai réel au prochain match : envoyer un bon, l'ouvrir sur un autre téléphone.
- Plus tard, si voulu : une adresse courte (domaine dans Vercel), la révocation.
