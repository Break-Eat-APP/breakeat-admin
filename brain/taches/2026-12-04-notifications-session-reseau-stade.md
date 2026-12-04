# Compte rendu — Notifications au bon compte, session gardée sur réseau de stade, écran du lieu allégé

- **Date :** 04/12/2026
- **Agent / développeur :** Claude Code (Opus 5.5) ; audits par Codex
- **Commit(s) :** 1.7.121 `59f4a3d` (serveur), 1.7.122 `76d82d7`, 1.7.123 `293bd72`, 1.7.124 `b0bfeea`, 1.7.125 `ed9664c`, 1.7.126 `b1050fe`
- **Bug / décision liés :** incident du Dôme du 03/12 ; BUG-2026-080 à 083 ; ADR-0020 (jeton de renouvellement, délai de grâce) ; six rapports Codex du 04/12 et leurs réponses dans `brain/audits/`
- **Statut :** TERMINÉ côté code, en ligne et publié ; essais sur un vrai téléphone et en stade **à faire par Rémi**.

## Objectif
Rémi : traiter le problème des notifications (rafale de refus à
l'inscription du téléphone, « aucun appareil inscrit » pour la commande Flaix
1003), rendre au numéro du talon sa taille, alléger l'écran du lieu, puis
corriger chaque point relevé par Codex — jusqu'au parcours de commande après
10, 15 et 20 minutes sur un réseau de stade.

## Avant
- Journaux Railway : une rafale de 401 sur `POST /push-tokens`, puis « aucun
  appareil inscrit » au moment d'envoyer « prête » / « Note ta commande ».
- Le numéro du talon « AU COMPTOIR » réduit à quelques points sur iPhone.
- L'écran d'un lieu chargeait les mois passés et l'affiche des concerts en
  pleine largeur.
- Codex : un renouvellement de session raté par panne réseau déconnectait le
  client (`clearAuth`), et la réponse perdue d'une rotation rendait le jeton
  inutilisable.

## Cause
Confirmée par lecture du code et par des tests qui échouent sans correctif :
- **Boucle iOS** : expo-notifications émet l'écouteur de jeton à CHAQUE appel
  de `getDevicePushTokenAsync` ; l'écouteur relançait une inscription, qui
  rappelait la fonction… Les inscriptions concurrentes partaient avec un
  jeton d'accès en cours de rotation (401).
- **Mauvais compte** : un POST lent de l'ancien compte pouvait finir après un
  changement de compte ; la « génération » changeait avant la pose du nouveau
  jeton (relevé par le réaudit Codex, 1.7.123).
- **Effet relancé toutes les 15 min** : l'effet global de `App.expo.tsx`
  dépendait du jeton d'accès, qui tourne (1.7.125).
- **Talon** : `adjustsFontSizeToFit` rétrécissait le texte sans plancher.
- **Session** : `renouveler()` rendait `null` pour une panne comme pour un
  refus ; le serveur supprimait l'ancien jeton de renouvellement sur-le-champ.

## Ce qui a été fait
- 1.7.121 (serveur) : un jeton expiré rend 401 au lieu d'un accès anonyme
  (le client partait chez Flaix sans son e-mail — incident du Dôme).
- 1.7.122 : inscription push une seule à la fois, par compte ; l'écouteur
  ignore le jeton que l'app vient de demander ; une inscription tardive est
  retirée ; le retrait raté à la déconnexion est retenté. Taille du numéro
  calculée (`lib/taille-numero-talon.ts`).
- 1.7.123 : le changement de compte est annoncé après la pose du nouveau jeton.
- 1.7.124 : l'écran du lieu commence au mois en cours (un événement encore
  ouvert reste) ; l'affiche en vignette, à la taille d'un blason.
- 1.7.125 : l'effet global suit le compte, pas le jeton d'accès ;
  `apps/mobile/PREVIEW.md` corrigé (il désignait le mauvais point d'entrée).
- 1.7.126 : renouvellement en trois issues (ok / refus / panne), 2 essais de
  10 s ; une panne garde la session et rend « Connexion instable : réessaie
  dans un instant. » ; côté serveur, grâce de 60 s après rotation (ADR-0020).

## Fichiers
- Créés : `apps/mobile/src/lib/taille-numero-talon.ts`, tests
  `jeton-push.test.ts`, `taille-numero-talon.test.ts`,
  `renouvellement-session.test.ts`, `brain/DECISIONS/ADR-0020-…`.
- Modifiés : `apps/mobile/src/lib/push-notifications.ts`,
  `src/store/auth.store.ts`, `src/screens/order-history.screen.tsx`,
  `src/lib/calendrier-saison.ts`, `src/screens/saison.screen.tsx`,
  `App.expo.tsx`, `PREVIEW.md`, `src/lib/api/mobile-api.ts` ;
  `backend/src/modules/auth/auth.service.ts` (+ spec),
  `backend/src/common/guards/optional-jwt-auth.guard.ts` (1.7.121).

## Base de données
Aucune migration. La grâce réutilise `refresh_tokens.expiresAt` (ramené à
« maintenant + 60 s » au lieu d'une suppression).

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| App (Jest) | `pnpm test` dans `apps/mobile` | 293 tests / 36 suites, verts |
| Serveur (Jest) | `pnpm test` dans `backend` | 1355 / 100 suites, verts |
| Intégration | base neuve dans le conteneur PostgreSQL, `prisma migrate deploy`, `pnpm test:integration` | 248 / 30 suites, vertes |
| Typage, lint | `pnpm run typecheck` (serveur), `tsc` et ESLint (app) | verts |
| CI sur `main` | GitHub Actions | verte à chaque livraison |

Chaque test nouveau a été vu **rouge sans le correctif**. Pas lancé : un vrai
téléphone (inscription push, notification reçue, taille du talon, écran du
Dôme), le parcours réel à 20 minutes en mode avion, un achat Flaix.
L'aperçu web local ne joint pas la production (CORS, connexion).

## Documentation mise à jour
CHANGELOG, ROADMAP, REPRISE, PROGRESS, BUGS_ET_INCIDENTS, ADR-0020 et le
sommaire des décisions, SECURITE, ENGINEERING_MANUAL, DESIGN_SYSTEM,
CARTE_DU_CODE, ARCHITECTURE, DOMAIN_MODEL, TESTING_STRATEGY, AGENTS,
DEPLOIEMENT, SOMMAIRE, le Word des phases ; réponses aux six audits Codex.

## Risques restants
- **Commande Flaix connue tard** : sans webhook de création chez Flaix, le
  serveur n'apprend la commande que quand l'app relit la liste ; réseau coupé
  juste après le paiement ⇒ « prête » pas garantie (BUG-2026-039).
- **Attente perçue** : jusqu'à ~21,5 s avant « Connexion instable » si le
  réseau tombe au moment du renouvellement.
- **Grâce limitée** : si l'app ne peut pas réessayer dans les 60 s après une
  rotation dont elle n'a pas reçu la réponse, il faudra se reconnecter.
- Aucun comportement d'opérateur mobile en stade n'a été mesuré.

## Déploiement
Serveur : push sur `main`, CI verte, `/health` → `commit` = `b1050fe`.
App : cinq mises à jour à distance le 04/12, chacune avec l'accord de Rémi,
sans match en cours, sur les trois versions (identifiants dans le CHANGELOG
et `brain/DEPLOIEMENT.md`) ; la dernière, 1.7.126 : 1.1.5 `98450561`,
`1.1.4 · ios` `3f99b27a`, `1.1.3 · android` `ad1f815b`.

## Retour arrière
App : republier la mise à jour précédente (`eas update:republish`) sur
chacune des trois versions. Serveur : `git revert` du commit, push ; aucune
donnée à reprendre (pas de migration ; les jetons en grâce expirent seuls
en 60 s).

## Suite
1. Rémi, sur téléphone : un seul `POST /push-tokens` en 200 par compte dans
   Railway ; « Note ta commande » reçue ; numéro du talon lisible ; le Dôme
   sans novembre.
2. Test en stade (protocole Codex) : app ouverte 20 min, données coupées
   avant « Commander », message réessayable, session gardée, puis la bonne
   page Flaix ; seconde passe en coupant juste après le paiement.
3. Demander à Flaix un webhook de création de commande (ou le
   `[#breakeatId]`), pour ne plus dépendre du téléphone.
