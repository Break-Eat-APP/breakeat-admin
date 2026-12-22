# Déploiement, versions, sauvegardes et retour arrière

> Ouvert le 11/11/2026 (gouvernance, étape 4). **Remplace** `DEPLOY-BACKEND.md`
> (25/06) et `DEPLOYMENT_CHECKLIST.md` (07/06), archivés dans
> `brain/archives/` : ils décrivaient des chemins qui n'existent plus. Les
> pièges d'exploitation du moment restent dans `REPRISE.md`.

## Les environnements

| | Existe ? | Où |
|---|---|---|
| Développement | Oui | Le poste de Rémi (Windows, 16 Go, `C:\dev\breakeat-admin` hors OneDrive, depuis le 21/11/2026 : voir `CLAUDE.md` § 7) ; `GUIDE_DEVELOPPEMENT/README.md` pour lancer |
| **Préproduction** | **Non** (BUG-2026-014) | Procédure prête : `GUIDE_DEVELOPPEMENT/ENVIRONNEMENT_BETA.md` |
| Production | Oui | Railway (API + PostgreSQL), Vercel (consoles web), App Store / TestFlight |

Sans préproduction, **la CI est le seul filet** avant la production : la lire
après chaque envoi, et attendre qu'elle soit verte avant de considérer une
migration comme sûre.

## Qui déploie quoi

| Composant | Déclencheur | Vérification |
|---|---|---|
| **backend** | Railway, automatique à chaque envoi sur `main` qui touche `backend/**` (ou `railway.json`, `nixpacks.toml`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.npmrc`) | `curl -s https://breakeat-admin-production.up.railway.app/health` → `commit` = `git log -1 --format=%h origin/main` |
| admin, back-office, operator, mobile web | Intégration Git de Vercel, automatique | Panneau Deployments de Vercel |
| **app iOS** | À la main (EAS), voir plus bas | TestFlight |
| **app Android** | EAS construit l'`.aab` (`npx eas-cli build --platform android --profile beta`), puis **Rémi le dépose à la main** dans la Play Console. `eas submit` n'est pas utilisé pour Android : il n'existe pas de compte de service Google Play (vérifié le 21/11). Clé d'importation acceptée le 17/11 | Play Console → Vue d'ensemble de la publication |
| **sortie sur les stores** | **Rémi, à la main**, après validation (App Store : publication manuelle ; Google Play : publication gérée) et **jamais avant le passage de Stripe en production** ([ADR-0012](DECISIONS/ADR-0012-publication-manuelle-des-stores.md)) | Fiche publique des stores |
| **mise à jour à distance** | À la main, workflow GitHub | Run vert sur GitHub |

**Branches (gouvernance § 15.3 ; décision de Rémi du 21/11/2026)** : pas de
branche de travail. L'agent pousse **directement sur `main`**, ce qui met en
production : tests, typage et lint lancés en local AVANT, CI verte et
`/health` APRÈS. Une migration écrite à la main que `pnpm db:verifier`
n'a pas rejouée passe par une pull request. Détail et limites : `CLAUDE.md`
§ 6.

**Ce que Rémi valide, et ce qui part seul (21/11/2026)** :

| Action | Accord de Rémi ? | Comment il contrôle |
|---|---|---|
| Pousser du code sur `main` (serveur, consoles) | **Non** : c'est l'accord donné une fois pour toutes le 21/11. Railway et Vercel déploient seuls | Le compte rendu de l'agent (commit, tests lancés) ; GitHub → Commits et Actions (CI) ; `/health` |
| Pousser de la documentation seule | Non | Idem. Railway ne redéploie pas (`watchPatterns`), la CI ne tourne pas |
| Mise à jour à distance de l'app | **Oui, à chaque fois** | C'est Rémi qui lance le workflow, ou l'agent sur son accord écrit |
| Build native (EAS), soumission aux stores | **Oui, à chaque fois** | EAS, TestFlight, Play Console |
| Publication sur les stores | **Rémi la fait lui-même** (ADR-0012) | — |
| Stripe en mode live | **Oui** : Rémi pose les clés lui-même sur Railway | Stripe, Railway |

Avant le 21/11, la validation passait par la **pull request** que Rémi
fusionnait. Pour retrouver un point d'arrêt avant chaque envoi, il y a deux
moyens : revenir aux pull requests (une ligne à changer dans `CLAUDE.md` § 6),
ou régler Claude Code pour qu'il **demande avant chaque `git push`** (règle
« ask » dans `.claude/settings.json`). La seconde garde l'envoi direct, avec un
clic de Rémi à chaque fois. **Rémi a choisi le 21/11 de rester en direct,
sans clic** : ne pas le lui reproposer.

**Ce qui repasse par l'examen d'Apple et de Google** : toute **nouvelle build
native** (nouvelle `version` ou nouveau numéro de build) envoyée sur les
stores, soit un examen de 1 à 7 jours de chaque côté. Sur Android, les pistes
de test ont leur propre examen, plus court. Une **mise à jour à distance**
(JavaScript seul) ne passe par aucun examen. Une build native qui ne change
qu'un détail (les textes de permission de la 1.1.4) coûte donc deux examens :
on la regroupe avec le prochain vrai changement natif.

**`railway.json` fait autorité** pour le démarrage du serveur :
`pnpm db:generate && sh scripts/migrer.sh && node dist/main`. Les migrations
s'appliquent **au démarrage** ; `/health` sert de sonde.

⚠️ Railway déploie **en même temps** que la CI tourne, sans l'attendre
(amélioration conseillée : conditionner le déploiement à la CI verte).

## La CI (`.github/workflows/ci.yml`)

Lint · TypeScript · Tests · **Tests d'intégration sur PostgreSQL réel**
(toutes les migrations rejouées) · Build · Export web de l'app. Environ
10 minutes de machine par passage. **Elle ne tourne pas pour un commit qui ne
touche que de la documentation** (`paths-ignore` : `*.md`, `brain/`,
`GUIDE_DEVELOPPEMENT/`, `documents-legaux/`, `logo/`, Word, PDF…) ; un commit
mixte la déclenche toujours.

Autres workflows : sauvegarde de nuit, **essai de restauration** (1er du
mois), **audit des dépendances** (chaque lundi), mise à jour à distance. L'état se lit sur GitHub → Actions, ou
par l'API publique tant que le dépôt est public.

## Une migration de base

1. Écrire la migration dans `backend/prisma/migrations/<date>_<nom>/` — les
   clés de cette base sont en **UUID** (INC-2026-003, `CLAUDE.md` § 5).
2. `pnpm db:verifier` dans `backend/` (Docker requis) ; sinon, la CI la
   rejoue — attendre le vert.
3. Avant une migration délicate : lancer une **sauvegarde à la demande**
   (GitHub → Actions → « Sauvegarde de la base » → Run workflow).
4. Après le déploiement : `/health` → le `commit` doit être le nouveau. S'il
   reste l'ancien, lire le journal *Deploy* de Railway : une migration en
   échec (`P3009`) bloque tout — procédure dans `REPRISE.md` (« UNE
   MIGRATION ÉCRITE À LA MAIN SUIT LA BASE »).

## L'app mobile

**Une build** (changement natif, ou nouvelle version pour les stores) :

```
cd apps/mobile
npx eas-cli build --platform ios --profile beta --non-interactive --no-wait
npx eas-cli submit --platform ios --profile beta --id <id de la build> --non-interactive
```

Le numéro de build monte tout seul (`appVersionSource: remote`). Apple traite
la build 5 à 30 minutes avant qu'elle n'apparaisse dans TestFlight, puis dans
la section « Build » de la version sur App Store Connect.

**Une build finie sur EAS n'est PAS chez Apple** : tant que `eas submit` n'a
pas tourné, la section « Build » d'App Store Connect reste vide (« Chargez vos
builds… »). Constaté le 26/11 avec la build 49. L'envoi vers Apple se lance
depuis le poste de Rémi. L'agent en a été empêché le 26/11 par le mode
automatique de Claude Code.

**Build 1.1.6 (04/12/2026)** : iOS build 50 (EAS `594175db`, finie ; envoi TestFlight `4bc06382` demandé par Rémi, terminé), Android code 10 (EAS `8e61146a`, finie ; `.aab` à déposer à la main dans la Play Console). Lancées de ce poste, sans blocage du mode automatique cette fois.

**Limite : 15 builds EAS par mois** (forfait de Rémi, rappelé le 26/11). Aucune
build sans son accord explicite. Une build annulée compte aussi. Grouper les
changements natifs.

**iOS 27** : `expo-build-properties` → `ios.enableSceneSupport: true`
(`app.config.js`). Sans lui, une build faite avec le SDK iOS 27 est tuée au
lancement (BUG-2026-049, build 1.1.4). **Ne jamais le retirer.**

**La règle de version** ([ADR-0005](DECISIONS/ADR-0005-runtime-version-version-de-l-app.md)) :
tout changement **natif** (icône, écran d'ouverture, permission, module natif,
Live Activity, config Expo) → monter `version` dans `apps/mobile/app.config.js`
**avant** la build. Les builds d'une version plus ancienne ne reçoivent plus
les mises à jour à distance.

**Une mise à jour à distance** (JavaScript seulement : écrans, textes,
design) : GitHub → Actions → « Mise a jour a distance » → Run workflow →
message, plateforme `all`. Depuis le nouveau poste (16 Go, 21/11), elle part
aussi en local (voir plus bas). Le téléphone la reçoit au lancement et
l'applique au suivant (fermer et rouvrir l'app, parfois deux fois).

**Plusieurs versions installées en même temps : publier une fois PAR
version.** Une mise à jour ne s'installe que sur la version qu'elle vise
(`runtimeVersion` = version de l'app). **Depuis le 04/12 (`version` 1.1.6), il y a
QUATRE publications par livraison** (trois du 26/11 au 04/12) :

| Pour | Workflow GitHub | En local (`apps/mobile`) |
|---|---|---|
| 1.1.6 (iOS et Android, build du 04/12) | plateforme `all`, version visée vide | `npx eas-cli update --channel production --environment production --platform all --message "…" --non-interactive` |
| 1.1.5 (le public, iOS et Android) | plateforme `all`, version visée `1.1.5` | même commande, précédée de `VERSION_VISEE=1.1.5` |
| iPhones restés en 1.1.4 | plateforme `ios`, version visée `1.1.4` | même commande, précédée de `VERSION_VISEE=1.1.4`, avec `--platform ios` |
| Android restés en 1.1.3 | plateforme `android`, version visée `1.1.3` | même commande, précédée de `VERSION_VISEE=1.1.3`, avec `--platform android` |

En local, charger d'abord les variables `env` du profil `beta` de `eas.json`
et `NODE_OPTIONS=--max-old-space-size=6144`. **EAS refuse un arbre Git sale** :
un fichier non suivi (un audit déposé dans `brain/audits/`, par exemple) bloque
la publication. Le mettre de côté le temps de publier, ou le committer — ou,
si le code SUIVI est propre et poussé et que seuls traînent des fichiers
personnels (15/12 : `Bracket Game/`, zip, vidéo de Rémi), publier avec
`EAS_NO_VCS=1` pour la commande seulement, sans toucher à ces fichiers.

Le workflow refuse une version visée avec `all` : une version ancienne n'est
pas la même sur les deux plateformes. On retire une ligne du tableau quand
plus aucun téléphone n'a cette version (tableau de bord EAS → Updates).
Erreur du 24/11 à ne pas refaire : publier « 1.1.4 » pour Android, où personne
n'a la 1.1.4. La mise à jour n'arrive alors à aucun Android.

**Android** (même code, même version) :

```
cd apps/mobile
npx eas-cli build --platform android --profile beta
```

Le profil `beta` produit un **`.aab`** signé avec la clé d'importation EAS
(`F8:C8:BD:86:…:D0:08`). Avant de le déposer : vérifier l'alignement 16 ko des
bibliothèques natives, l'absence de Google Play Billing et de la permission
`AD_ID` (contrôle fait le 17/11, `brain/taches/2026-11-17-soumission-stores-1.1.3.md`).
Dépôt : Play Console → Tests internes ou Production → modifier la version →
déposer l'`.aab` → notes de version entre `<fr-FR>` et `</fr-FR>` (500
caractères au plus) → envoyer pour examen. Le lien de l'`.aab` se lit dans
EAS (`npx eas-cli build:view <id> --json` → `artifacts.buildUrl`). La clé du
compte de service Play (`google-play-service-account.json`) **n'est pas sur le
poste** : pas d'`eas submit` pour Android.

**Les captures App Store** : onglet « iPhone avec Dynamic Island (écran
moyen) », **1206 × 2622** ou 1179 × 2556 (les 1320 × 2868 y sont refusées).
Google Play : 1080 × 1920, bannière 1024 × 500, icône 512 × 512.

Au 26/11/2026 :
- **iOS** : la 1.1.4 (build 47, correctif iOS 27) est sur l'App Store. La
  **1.1.5 (build 49)** a été envoyée par Rémi le 27/11.
- **Android** : la 1.1.3 (code 7) est sur Play. La **1.1.5 (code 9)** a été
  envoyée par Rémi le 27/11.
- Alerte des dépendances et outillage Expo (1.7.178, 21/12/2026, BUG-2026-097) : rien à déployer pour l'app ; le push redéploie le serveur à l'identique (verrouillage surveillé par Railway). Prochaine build EAS : la première avec `cross-spawn` 7.1 — vérifier que l'extension Live Activity y est.
- Socket.IO protégé (1.7.176, 21/12/2026, BUG-2026-096) : serveur par `main` ; aucune migration, aucune variable, aucune mise à jour de l'app. Vérifier : CI verte, `/health` → `commit`, puis le tableau de l'opérateur qui se met à jour seul. Fait le 21/12 (`68d6c6f`).
- Pas de commande Flaix sans compte (1.7.175, 18/12/2026) : serveur par `main`, aucune migration ni variable ; l'app (le message « Connecte-toi pour commander ») par mise à jour à distance. Vérifier : `/health` → `commit`, puis les journaux « Lien de commande Flaix » : plus aucun « SANS SESSION » suivi d'un lien.
- Lieux d'essai réglables (1.7.184, 22/12/2026) : serveur par `main` avec la migration ADDITIVE `20261222_lieux_d_essai` (deux colonnes sur `venues` ; marque Marie-Marvingt, Le Mans FC, Marcel-Michelin, Tigres de miami) ; back-office par `main`. Rejouée par `pnpm db:verifier`. Le même jour, la mise à jour des téléphones groupée (lot « En préparation ») est publiée — quatre publications.
- Aperçu WhatsApp du lien d'un bon (1.7.183, 22/12/2026) : app web par `main` ; une **fonction Vercel** dans le projet de l'app web (`apps/mobile/api/apercu-bon.js`), atteinte par les seuls robots d'aperçu (`rewrites` avec `has: user-agent` dans `apps/mobile/vercel.json`) ; `scripts/fix-web-assets.cjs` copie `assets/apercu-lien.png` (200 × 200 : vignette chez WhatsApp ; au-delà de 300 px, image en grand) en `dist/apercu-lien.png`. Vérifier : `curl -s -A "WhatsApp/2.23" https://breakeat-admin-mobile-rho.vercel.app/bon/<code>` rend `og:title`.
- Avis, Comptabilité, « En préparation » (1.7.182, 22/12/2026) : serveur et console par `main` ; ni migration, ni variable. **Téléphones : prochaine mise à jour à distance groupée** (liste en tête de REPRISE).
- Bon partagé, suites de l'audit (1.7.181, 22/12/2026) : serveur seulement, par `main` ; ni migration, ni variable, ni mise à jour de l'app.
- Envoyer à un proche (1.7.180, 22/12/2026, ADR-0032) : serveur et app web par `main` ; migration ADDITIVE `20261222_bons_partages` (une table neuve, aucune ligne touchée) ; aucune variable nouvelle (l'adresse du lien vient de `PUBLIC_WEB_URL`, déjà réglée). **Téléphones : mise à jour à distance** (JavaScript seul, aucune build), à demander à Rémi. Le serveur part d'abord.
- Match mal rempli dans Flaix (1.7.179, 21/12/2026) : serveur seulement, par `main` ; ni migration, ni variable, ni mise à jour de l'app.
- Événement Flaix non enregistré dit dans la console (1.7.177, 21/12/2026) : serveur et console par `main` ; ni migration, ni variable, ni mise à jour de l'app.
- Fraîcheur de la synchronisation Flaix et rouge de « fermé » (1.7.174, 18/12/2026) : serveur et console par `main` ; migration additive `20261218_fraicheur_flux_flaix` (trois colonnes facultatives) appliquée par Railway au démarrage ; aucune variable. L'app (le rouge) demande une mise à jour à distance. Vérifier : CI verte, `/health` → `commit`, puis « Événements & configuration » montre « Flaix lu il y a … ».
- Heure de fin Flaix suivie de près (1.7.173, 17/12/2026, BUG-2026-094) : serveur seul par `main` ; aucune migration, aucune variable. Le flux Flaix est désormais lu chaque minute pour un lieu qui a un match dans la journée. Vérifier : CI verte, `/health` → `commit` = `origin/main`, puis dans le journal Railway les lignes « Flux Flaix « … » : mise à jour … endAt » quand une fin est changée dans Flaix.
- Audit Codex VOLT / Rewards (1.7.172, 16/12/2026) : serveur, opérateur par `main` ; aucune migration, aucune variable. App publiée à distance le 17/12 avec la 1.7.171 (identifiants plus bas).
- Téléphone du comptoir (1.7.171, 16/12/2026, ADR-0030) : serveur par `main` (migration additive `20261216_comptoirs_volt` : une table, cinq colonnes nullables, rien de réécrit) ; console et opérateur (`/comptoir`, `/c`, `/r`) par Vercel ; l'adresse du QR comptoir vient de `OPERATOR_WEB_URL` (déjà documentée), aucune nouvelle variable. L'app demande une **mise à jour à distance** (QR de la carte qui tourne) : sans elle, le QR reste fixe, lisible au comptoir sans décompte. Le serveur part d'abord.
- Carte VOLT restylée, écran vide de « Mes commandes » (1.7.154, 07/12/2026) : app seule, aucune dépendance, aucun module natif — mise à jour à distance possible, **pas encore publiée** (accord de Rémi).
- Fête des Éclairs, mot VOLT, sac (1.7.153, 07/12/2026) : app seule ; une nouvelle dépendance JavaScript (`@expo-google-fonts/anton`, police) — aucun module natif, donc mise à jour à distance sans build, publiée le 07/12 (1.1.6 `5b452b5c`, 1.1.5 `6885fb88`, `1.1.4 · ios` `405cf271`, `1.1.3 · android` `49786001`). Serveur inchangé.
- VOLT (1.7.152, 06/12/2026) : serveur par `main` (migration `20261206d_volt_blasons_carte` : colonnes facultatives et une table, aucune donnée réécrite) ; `OPERATOR_WEB_URL` (déjà documentée) sert d'adresse au QR de la carte. Console et opérateur (`/c`) par Vercel. Mise à jour à distance groupée 1.7.151 + 1.7.152 publiée le 07/12 (1.1.6 `1917f578`, 1.1.5 `990b6bf2`, `1.1.4 · ios` `5b2a6bc5`, `1.1.3 · android` `01123f52`) ; build Android 1.1.6 code 11 FINIE le 07/12, à la demande de Rémi (EAS `512ec006`, profil `beta` ; `.aab` sur la page de la build dans expo.dev, à déposer à la main dans la Play Console) ; le serveur part d'abord (une app ancienne ignore les champs nouveaux).
- Avatars par exploits et audit Rewards (1.7.151, 06/12/2026) : serveur par `main` (migration `20261206c_avatars_debloques`, colonne avec valeur par défaut) ; aucune variable. App publiée le 07/12 avec la 1.7.152 ; le serveur part d'abord (une app à jour sur un serveur ancien ne verrait simplement aucun avatar gagné).
- Avatar dans « Mes informations » (1.7.150, 06/12/2026) : app seule, mise à jour à distance publiée le 06/12.
- Avatars, genre et année (1.7.148, 06/12/2026) : serveur par `main` (migration `20261206b_profil_avatar_genre_age`, colonnes facultatives, appliquée par Railway) ; aucune variable. Mise à jour à distance publiée le 06/12 ; aucune build : les avatars sont des images de l'app. Le serveur part d'abord : une app à jour sur un serveur ancien verrait ses champs refusés (`forbidNonWhitelisted`).
- Événement terminé dans Flaix (1.7.146, 06/12/2026) : serveur et console par `main` ; aucune migration, aucune variable, aucune mise à jour de l'app. Le serveur redémarré relit tous les flux (les ETag sont en mémoire) : un événement déjà sorti du flux et commencé est fermé au premier passage.
- Rewards, étape 2 (1.7.145, 06/12/2026) : serveur, console et app opérateur partent par `main` (migration `20261206_rewards_paliers` appliquée par Railway) ; nouvelle variable **facultative** `OPERATOR_WEB_URL` (adresse de l'app opérateur dans le QR code ; vide : https://breakeat-operator.vercel.app). L'app attend une **mise à jour à distance** (accord de Rémi) ; aucune build : le QR code est encodé en JavaScript (`qrcode-generator`) et dessiné avec `react-native-svg`, déjà dans les builds.
- Rewards, étape 1 (1.7.143, 05/12/2026) : serveur et console partent par `main` (migration `20261205_rewards_eclairs` appliquée par Railway) ; aucune build (aucun module natif). Rien n'est visible avant qu'un club ouvre son programme.
- Module « VOLT CLUB · Rewards » et « Mes cartes de collection » (1.7.163, 08/12/2026) : console et app web par `main` (Vercel) ; téléphones par la mise à jour à distance **publiée le 08/12** (1.1.6 `f19b00d4`, 1.1.5 `b46cccf3`, `1.1.4 · ios` `6dfd2e9d`, `1.1.3 · android` `5ca677ed`). JavaScript seul ; aucune migration, aucune variable. L'ancienne adresse `/volt-club` de la console renvoie vers `/rewards?section=cartes`.
- Bouton « Mes commandes » et éclair de l'en-tête (1.7.162, 08/12/2026) : l'app web par `main` ; les téléphones par la **même mise à jour à distance que la 1.7.161 — publiée le 08/12** (1.1.6 `9e94e67f`, 1.1.5 `e18195be`, `1.1.4 · ios` `5ac289a7`, `1.1.3 · android` `42188e8e`). JavaScript seul (`react-native-svg` déjà dans les builds) : aucune build, aucune migration, aucune variable.
- VOLT CLUB, étape 3 (1.7.161, 08/12/2026) : serveur et console par `main` (phrases au singulier seulement) ; **l'app par mise à jour à distance, avec l'accord de Rémi** (quatre publications, `CLAUDE.md` § 6) — JavaScript seul, aucun module natif (`react-native-svg` est déjà dans les builds), pas de nouvelle build. Aucune migration, aucune variable.
- VOLT CLUB, étape 2 (1.7.160, 08/12/2026) : serveur et console par `main` ; migration `20261208c_volt_club_cinq_missions` (la contrainte du rang passe à 1-5, aucune donnée touchée) appliquée par Railway. Le dépôt de photo `joueur-volt` utilise le compartiment d'images existant : aucune variable. Vérifier : CI verte, `/health`, Vercel (console).
- VOLT CLUB, étape 1 (1.7.159, 08/12/2026, ADR-0027) : serveur par `main` ; migration `20261208b_volt_club` (quatre tables, trois colonnes à 0, contrainte des mouvements élargie ; rien de destructif) appliquée par Railway au démarrage ; aucune variable, rien dans l'app ni la console. Vérifier : CI verte, `/health` → `commit` = `origin/main`.
- Ventes Flaix dans le CA (1.7.157, 08/12/2026, ADR-0026) : serveur et back-office par `main` ; migration `20261208_suivi_flaix_total_ht` (une colonne facultative) appliquée par Railway au démarrage ; rien dans l'app. Vérifier : `/health` → `commit`, puis « Vue d'ensemble » montre « dont Flaix … ».
- Version minimale de l'app (1.7.155, 07/12/2026, ADR-0025) : serveur et back-office par `main` (aucune migration : `app_settings`, clé `version_app`) ; la garde de l'app part par mise à jour à distance. **Régler une version minimale seulement une fois la build en ligne sur le store** de la plateforme — sinon le client est bloqué sans rien à installer. Les mises à jour à distance s'appliquent désormais au retour après 10 min d'absence.
- Mises à jour à distance : la dernière est la **1.7.175** (18/12/2026, quatre canaux, « Connecte-toi pour commander » : 1.1.6 `366b1582`, 1.1.5 `07515013`, `1.1.4 · ios` `886f2815`, `1.1.3 · android` `292bd1a9`, `EAS_NO_VCS=1`) ; avant elle la **1.7.174** (18/12/2026, quatre canaux, « Commande fermée » en rouge : 1.1.6 `ae919c7b`, 1.1.5 `1840a113`, `1.1.4 · ios` `dc49ef1c`, `1.1.3 · android` `a9af6edb`, `EAS_NO_VCS=1`) ; avant elle la **1.7.172 avec la 1.7.171** (17/12/2026, quatre canaux, téléphone du comptoir — QR de carte tournant — et dette d'Éclairs dite en clair : 1.1.6 `97c1f1bb`, 1.1.5 `d7a1922e`, `1.1.4 · ios` `e75a5bcb`, `1.1.3 · android` `4c1643b5`, `EAS_NO_VCS=1`) ; avant elle la **1.7.170** (16/12/2026, quatre canaux, « Mon VOLT » en trois onglets et éclair du calendrier à droite : 1.1.6 `52e298b6`, 1.1.5 `45e64032`, `1.1.4 · ios` `47847475`, `1.1.3 · android` `5ecd71ff`, `EAS_NO_VCS=1`) ; avant elle la **1.7.169** (15/12/2026, quatre canaux, « Mon VOLT » à un seul bloc orange et « Les défis » en section : 1.1.6 `1c159f0e`, 1.1.5 `d3f00bfc`, `1.1.4 · ios` `389ed4d7`, `1.1.3 · android` `c4524a4d`, `EAS_NO_VCS=1`) ; avant elle la **1.7.168** (15/12/2026, quatre canaux, Rewards revu — blasons sur la frise, fond et images des défis du club : 1.1.6 `f1fc590c`, 1.1.5 `af736bda`, `1.1.4 · ios` `7cf2a10c`, `1.1.3 · android` `af906dea`, `EAS_NO_VCS=1`) ; avant elle la **1.7.167** (15/12/2026, quatre canaux, « prête N min en avance » sur le ticket : 1.1.6 `4bd5bb57`, 1.1.5 `1e7d927f`, `1.1.4 · ios` `482e99aa`, `1.1.3 · android` `e386a5bc`, publiée avec `EAS_NO_VCS=1`) ; avant elle la 1.7.163 (08/12). Plus ancienne : la **1.7.156** (07/12/2026, quatre canaux, éclair immobile et retouches VOLT : 1.1.6 `4a56da8d`, 1.1.5 `3cf5814b`, `1.1.4 · ios` `e479648e`, `1.1.3 · android` `40f9930b`) ; avant elle la **1.7.155** (07/12/2026, quatre canaux, version minimale et relance au retour : 1.1.6 `7c8a68d9`, 1.1.5 `66da01b4`, `1.1.4 · ios` `7dd836e0`, `1.1.3 · android` `49b40cfa`) ; avant elle la **1.7.154** (07/12/2026, quatre canaux, carte VOLT restylée : 1.1.6 `47f71cc3`, 1.1.5 `195846bf`, `1.1.4 · ios` `d0d4ea52`, `1.1.3 · android` `92fa5ad1` ; ne rien modifier dans le dépôt pendant la publication, EAS refuse un dossier modifié) ; avant elle la **1.7.153** (07/12/2026, quatre canaux, fête des Éclairs, mot VOLT, sac : 1.1.6 `5b452b5c`, 1.1.5 `6885fb88`, `1.1.4 · ios` `405cf271`, `1.1.3 · android` `49786001`) ; avant elle la **1.7.152** avec la 1.7.151 (07/12/2026, quatre canaux, VOLT et avatars par exploits : 1.1.6 `1917f578`, 1.1.5 `990b6bf2`, `1.1.4 · ios` `5b2a6bc5`, `1.1.3 · android` `01123f52`) ; avant elle la **1.7.150** (06/12/2026, quatre canaux : 1.1.6 `edde4912`, 1.1.5 `67b3fe1b`, `1.1.4 · ios` `ef99ffe6`, `1.1.3 · android` `12e86b0d`) ; avant elle la **1.7.148** (06/12/2026, quatre canaux, avatars, genre et année : 1.1.6 `1ab59348`, 1.1.5 `0cbcd545`, `1.1.4 · ios` `8cc5212e`, `1.1.3 · android` `64c92e0f`) ; avant elle la **1.7.145** (06/12/2026, quatre canaux, Rewards étape 2 : 1.1.6 `a4e112f9`, 1.1.5 `038b5ec4`, `1.1.4 · ios` `69160f2c`, `1.1.3 · android` `2e352ded`) ; avant elle la **1.7.143** (05/12/2026, quatre canaux, Rewards étape 1 : 1.1.6 `82bbdad0`, 1.1.5 `cee5dfef`, `1.1.4 · ios` `ae655536`, `1.1.3 · android` `7e067275`) ; avant elle la **1.7.142** (05/12/2026, quatre canaux : 1.1.6 `082792ca`, 1.1.5 `5a0618d6`, `1.1.4 · ios` `8ff0135f`, `1.1.3 · android` `c14f474c`) ; avant elle la **1.7.141** (05/12/2026, quatre canaux, avec 1.7.140 : 1.1.6 `4204bf4f`, 1.1.5 `4b046642`, `1.1.4 · ios` `7d4ebb31`, `1.1.3 · android` `6187ed73`) ; avant elle la **1.7.133** (05/12/2026, quatre canaux : 1.1.6 `b0cb28f9`, 1.1.5 `d0ff673f`, `1.1.4 · ios` `377f4b45`, `1.1.3 · android` `14be4327`) ; avant elle la **1.7.130** (04/12/2026 : 1.1.5 `bd45dcbb`, `1.1.4 · ios` `0cf69496`, `1.1.3 · android` `93c9f06c`) ; avant elle la **1.7.129** (04/12/2026 : 1.1.5 `d1d2877a`, `1.1.4 · ios` `2631d007`, `1.1.3 · android` `6fd71a56`) ; avant elle la **1.7.128** (04/12/2026 : 1.1.5 `9d190562`, `1.1.4 · ios` `932df221`, `1.1.3 · android` `9d7c7c6e`) ; avant elle la **1.7.127** (04/12/2026 : 1.1.5 `67c19e41`, `1.1.4 · ios` `d2fe7349`, `1.1.3 · android` `e6c338bc`) ; avant elle la **1.7.126** (04/12/2026 : 1.1.5 `98450561`, `1.1.4 · ios` `3f99b27a`, `1.1.3 · android` `ad1f815b`) ; le 04/12 aussi : **1.7.125** (1.1.5 `d776c906`, `1.1.4 · ios` `a19cb429`, `1.1.3 · android` `a8e3d704`), **1.7.124** (1.1.5 `e8465676`, `1.1.4 · ios` `c81f9e25`, `1.1.3 · android` `18f99698`), **1.7.123** (1.1.5 `5bd9fa00`, `1.1.4 · ios` `494b121b`, `1.1.3 · android` `eff7f057`), **1.7.122** (1.1.5 `5ece6acc`, `1.1.4 · ios` `1a71ddff`, `1.1.3 · android` `4a2fa30a`) ; la 1.7.121 était serveur seul. Avant : la **1.7.120** (01/12/2026 : 1.1.5 `cdd8bdcd`, `1.1.4 · ios` `8e906e7c`, `1.1.3 · android` `ef89adb7`) ; avant elle la **1.7.119** (1.1.5 `252c4a26`, `1.1.4 · ios` `016ef75e`, `1.1.3 · android` `92b743c9`) ; avant elle la **1.7.118** (1.1.5 `db45db7b`, `1.1.4 · ios` `39029eb5`, `1.1.3 · android` `ac82c7ac`) ; avant elle la **1.7.117** (1.1.5 `fb2de664`, `1.1.4 · ios` `051948b2`, `1.1.3 · android` `2a603f89`) ; avant elle la **1.7.116** (01/12/2026),
  publiée sur les trois versions : 1.1.5 `e8b1a4b2`, `1.1.4 · ios` `3cb7cba0`, `1.1.3 · android` `18098024`. Le 01/12 : 1.7.109, 1.7.112,
  1.7.113 et 1.7.116 publiées (identifiants dans le CHANGELOG).

(Au 17/11 : 1.1.3, iOS build 46, Android code 7.)

### Ce qui a changé le 04/12/2026

- **Neuf publications locales en une journée** (1.7.122 → 1.7.130), chacune
  sur les trois versions, toujours avec l'accord de Rémi donné pour CETTE
  mise à jour, après la CI verte sur `main`.
- **Avant chaque publication : aucun match en cours.** Vérifier qu'aucun lieu
  n'a de `currentEventId` (lecture publique des lieux, avec
  `?lat=46.5&lng=2.5&radiusKm=2000` : sans position, la liste est vide).
- **Les audits Codex arrivent pendant la publication.** Un fichier non suivi
  déposé dans `brain/audits/` en cours de route bloque EAS : `git stash push -u`
  le temps des trois publications, puis `git stash pop` — et vérifier que
  l'audit est revenu avant de le lire.
- **Un correctif serveur seul ne demande pas de mise à jour de l'app**
  (1.7.121 ; la grâce de 60 s de 1.7.126) : Railway le déploie au push ; vérifier
  `/health` → `commit`.

### Ce qui a changé les 29-30/11/2026

- **Trois publications à chaque mise à jour à distance** : la version par
  défaut (`--platform all`, 1.1.5), puis `VERSION_VISEE=1.1.4 … --platform ios`
  et `VERSION_VISEE=1.1.3 … --platform android` pour les téléphones restés sur
  ces builds. Les identifiants de chaque groupe sont notés dans REPRISE et le
  CHANGELOG. EAS refuse de publier avec un fichier non suivi dans le dépôt.
- **Publier seulement après la CI verte**, et vérifier qu'aucun match n'est
  en cours (`/public/venues`, `currentEventId`).
- **Le poids de l'app** : export Android 7,3 Mo depuis 1.7.90 (polices et
  icônes importées une par une). À mesurer avant/après tout ajout de police ou
  de paquet d'icônes (`npx expo export --platform android`).
- **Un démarrage raté arrête le serveur** (code 1) : Railway le relance au
  lieu de garder un processus vivant qui n'écoute rien. Une migration en échec
  reste, elle, bloquante comme avant (`P3009`, voir REPRISE).
- **Ventes de l'ancienne plateforme** (1.7.115) : `HISTORIQUE_CA_TTC_CENTIMES`,
  `HISTORIQUE_CA_HT_CENTIMES`, `HISTORIQUE_COMMANDES` sur Railway (entiers,
  centimes pour les montants) ; ajoutées au tableau de bord du back-office.
  Vides : la base seule. Jamais dans le dépôt (public).
- **Ventes Flaix officielles** (1.7.158, 08/12/2026, ADR-0026) : `HISTORIQUE_FLAIX_CA_TTC_CENTIMES`, `HISTORIQUE_FLAIX_CA_HT_CENTIMES`, `HISTORIQUE_FLAIX_COMMANDES`, `VENTES_FLAIX_DEPUIS` sur Railway. Le chiffre officiel Flaix arrêté à la date ; les commandes Flaix suivies passées depuis s'ajoutent. **Depuis le 14/12 (1.7.164) : sans `VENTES_FLAIX_DEPUIS`, les commandes Flaix REMISES comptent à partir du 01/12/2026** (back-office et écrans du club, `flaix/ventes-flaix.ts`) ; posée, elle remplace cette date. Avant le 14/12 : sans elle, aucune commande Flaix ne comptait (commandes d'essai). Valeurs données par Rémi, jamais dans le dépôt.
- **Règle de cycle de vie R2** (posée le 01/12, active) : les fichiers du
  préfixe `diagnostic/` (contrôle du démarrage) sont supprimés après 7 jours.
  Seul ce préfixe est concerné : photos et logos ne sont jamais touchés.
- **Contrôle du stockage au démarrage** (1.7.107 → 1.7.110) : après un
  changement de variable `STORAGE_*`, lire `/ready` → `stockageImages`
  (`ecriture`, `lecturePublique` à `true`) ; un échec juste après avoir
  relié un domaine se refait seul à 2, 5, 10 puis 30 min.
- **Dépôt d'images** (30/11, 1.7.101, ADR-0019) — **en service depuis le
  01/12/2026** (R2). **Adresse publique depuis le 01/12 au soir :
  `https://breakeat-media.com`** (domaine acheté chez Cloudflare et relié au
  compartiment ; `breakeatapp.com` reste chez Wix). `STORAGE_PUBLIC_URL` =
  cette adresse, SANS sous-domaine. Garder `r2.dev` ouvert tant que les
  anciennes adresses d'images ne sont pas basculées. Il était éteint tant que les
  variables `STORAGE_*` (dont `STORAGE_PUBLIC_URL`) ne sont pas posées sur
  Railway. **Contrôle automatique** (1.7.107) : à chaque démarrage, `/ready`
  → `stockageImages` dit si l'écriture et la lecture publique marchent, et
  `variablesManquantes` les NOMS des variables absentes (1.7.108 ; les noms
  Cloudflare `STORAGE_ACCESS_KEY_ID` / `STORAGE_SECRET_ACCESS_KEY` sont acceptés). Pour R2 : créer le compartiment, une clé d'API « lecture et
  écriture d'objets », l'accès public (domaine relié ou `…r2.dev`), puis
  `STORAGE_ENDPOINT=https://<compte>.r2.cloudflarestorage.com`,
  `STORAGE_REGION=auto`. Vérifier : `GET /api/v1/images/disponible` →
  `true` (connecté), puis un dépôt depuis le dashboard.
  **Essai d'ouverture** (audit Codex du 01/12) : un dépôt réel ; l'adresse
  rendue s'ouvre SANS être connecté (navigateur privé) ; `Content-Type` juste
  (image/jpeg ou image/png) ; en-tête de cache d'un an ; un faux fichier est
  refusé ; après une rotation de clé sur R2, mettre les deux variables à jour
  sur Railway et refaire un dépôt.
- **Capacité vers Flaix** (30/11, 1.7.99) : `FLAIX_SUIVI_PAR_TOUR`,
  `FLAIX_SUIVI_CONCURRENCE` et `FLAIX_APPELS_SIMULTANES` (Railway → Variables)
  règlent le débit vers Flaix **par instance** ; vides = 300 / 10 / 50 ;
  `FLAIX_FILE_MAX` (500) et `FLAIX_ATTENTE_MAX_MS` (5000) bornent la file
  d'attente (journal « Appels Flaix SATURÉS » quand elle refuse). Ne les
  monter, ou ajouter une instance, **qu'après accord de Flaix** sur le débit.
  Le journal « Suivi Flaix EN RETARD » dit quand le suivi ne suit plus.
- **Le téléphone applique une mise à jour au lancement SUIVANT** : fermer
  complètement l'app et la rouvrir deux fois pour la voir.

## Les sauvegardes

- **Chaque nuit à 03 h 00 UTC**, et à la demande :
  `.github/workflows/sauvegarde.yml` — export complet, **chiffré AES-256**,
  déposé en artefact GitHub (90 jours). Secrets : `DATABASE_URL_SAUVEGARDE`,
  `SAUVEGARDE_PASSPHRASE` (la phrase est gardée **ailleurs** que dans GitHub ;
  sans elle, les sauvegardes sont illisibles).
- Filet manuel : `backend/scripts/sauvegarde.js`.
- **Restauration vérifiée** le 18/09 (146 commandes retrouvées), le 25/10
  (cycle complet par le script) et **le 11/11 à partir d'un artefact de nuit
  réel** (exécution 43092415355, sans erreur).
- **Essai automatique** : `.github/workflows/essai-restauration.yml` —
  télécharge la dernière sauvegarde de nuit réussie, la déchiffre avec le
  secret, la restaure dans un PostgreSQL 18 **jetable** et vérifie tables,
  migrations et données (sans rien afficher : le dépôt est public). Le 1er
  de chaque mois, et à la demande (Actions → « Essai de restauration »). Le
  détail chiffré est dans le résumé de l'exécution sur GitHub.

**Restaurer**, sur une base **vide** :

```
gpg --batch --decrypt --passphrase "<la phrase>" --output restauration.dump breakeat_AAAA-MM-JJ_hhmm.dump.gpg
pg_restore --clean --if-exists --no-owner --dbname="<adresse>" restauration.dump
```

## Retour arrière

| Composant | Comment | Attention |
|---|---|---|
| backend | Railway → Deployments → redéployer un déploiement précédent ; ou `git revert` puis envoi | Un retour du code **n'annule pas** une migration déjà appliquée : vérifier que l'ancien code tolère les nouvelles colonnes (c'est le cas d'un ajout de colonne nullable) |
| consoles web | Vercel → Deployments → « Promote » d'un déploiement précédent | — |
| mise à jour à distance | Republier la version précédente (`eas update:republish`) ou publier un correctif | Les téléphones l'appliquent au lancement suivant |
| build iOS | TestFlight : faire tester la build précédente ; App Store : soumettre une nouvelle version | Pas de retour arrière instantané sur l'App Store |
| version Android | Play Console : arrêter le déploiement progressif, ou publier une version au code supérieur | Un code de version ne redescend jamais |
| données | Restauration d'une sauvegarde (ci-dessus) | En dernier recours : tout ce qui a été écrit depuis est perdu |

## Avant et après une mise en production

**Avant** : CI verte · migration rejouée · sauvegarde à la demande si la
migration est délicate · pas la veille d'un match si ce n'est pas urgent.

**Après** : `/health` → bon `commit` · journal *Deploy* de Railway sans
erreur · l'écran concerné vérifié en vrai · `CHANGELOG.md` et `REPRISE.md`
à jour.
