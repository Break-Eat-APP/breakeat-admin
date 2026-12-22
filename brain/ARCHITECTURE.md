# Architecture de BreakEat — l'état réel

> **Mis à jour le 04/12/2026** (inscription du téléphone une fois par compte, session gardée sur réseau de stade, grâce de 60 s du renouvellement). **Le 30/11/2026** (suivi Flaix corrigé par la liste, démarrage raté qui arrête le serveur, compétition, lectures reprises, recherche des lieux accélérée). **Le 29/11/2026** (fermeture Flaix suivie, Click & Collect
> indisponible, blasons automatiques, import toutes les 5 min). **Le 26/11/2026** (lieux Flaix : commandes remontées, suivi en
> base, Live Activity, flux des matchs, ouverture par match, notes ;
> notifications : catégorie Android, reprise). Le 17/11 : rattachement et
> ouverture automatiques, invitations, « Au plus vite ». **Réécrit le 11/11/2026 à partir du code** (gouvernance, étape 3). La
> version précédente (01/06/2026) décrivait l'intention de départ : elle est
> dans l'historique Git. Ici, ce qui tourne vraiment. En cas de doute, **le
> code fait foi** — et ce document se corrige.
>
> Où se trouve chaque fichier : `GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md`.
> Pourquoi chaque choix : `brain/DECISIONS/` et `brain/ENGINEERING_MANUAL.md`.
> L'état du jour : `REPRISE.md`.

---

## 1. Le principe

**Un monolithe modulaire**, pas de microservices en V1 : un seul serveur
NestJS découpé en modules, une seule base PostgreSQL, quatre applications
clientes. Plus simple à déboguer, transactions cohérentes, infrastructure
légère. Les modules restent assez séparés pour être extraits un jour si
l'échelle l'exige.

**Flaix est le cerveau** quand un lieu est basculé sur lui
(`Venue.flaixEnabled`) : il encaisse, tient les créneaux de retrait et le
comptoir. BreakEat est alors la vitrine — comptes, lieux, découverte,
notifications, Live Activity — et relaie vers Flaix
([ADR-0001](DECISIONS/ADR-0001-flaix-encaisse-breakeat-vitrine.md)). Un lieu
sans Flaix garde tout le parcours BreakEat (panier, paiement, comptoir).

```
                 ┌──────────────────────────────────────────────┐
 Client  ─────►  │ apps/mobile  (Expo 57, iOS / Android / web)  │
                 └───────────────┬──────────────────────────────┘
                                 │ HTTPS /api/v1  +  Socket.IO
 Responsable ─► apps/admin ──────┤
 Super admin ─► apps/backoffice ─┤          ┌──────────────┐
 Comptoir ───► apps/operator ────┼────────► │  backend     │──► PostgreSQL
                                 │          │  NestJS 11   │──► Redis (facultatif)
 Flaix ── webhooks signés ───────┘          └──────┬───────┘
                                                   ├──► Stripe (paiement natif, Connect)
                                                   ├──► APNs (Live Activity)
                                                   ├──► Expo Push (notifications)
                                                   └──► Sentry, courriel (Brevo, à configurer)
```

---

## 2. Le dépôt

Monorepo **pnpm** (workspaces) + **Turborepo**.

| Dossier | Quoi | Technologie | Hébergement |
|---|---|---|---|
| `backend/` | L'API, le temps réel, les tâches planifiées | NestJS 11, Prisma 6, PostgreSQL, Socket.IO 4, ioredis | **Railway** (Nixpacks), déploiement auto sur `main` (`watchPatterns: /backend/**`) |
| `apps/mobile/` | L'app client (BreakEat) | Expo SDK 57, React Native 0.86, React 19.2, Zustand, TanStack Query, Sentry | **EAS** (builds iOS/Android, mises à jour à distance) ; version web sur Vercel |
| `apps/admin/` | Le tableau de bord du **lieu** (responsable ; le super admin y entre partout) | Next.js 15, React 19, TanStack Query | Vercel (intégration Git) |
| `apps/backoffice/` | Le **super admin** : créer les lieux et les accès, superviser | Next.js 15 | Vercel |
| `apps/operator/` | L'écran du **comptoir** (lieux sans Flaix) ; depuis le 16/12/2026 (ADR-0030), aussi le **téléphone du comptoir** des buvettes Flaix (`/comptoir`, `/c`, `/r` : sans compte, un jeton donné par la console) | Next.js 15, Socket.IO | Vercel |
| `packages/brand/` | Les jetons de marque (orange, typographies) partagés | TypeScript | — |
| `.github/workflows/` | CI, sauvegarde de nuit, mise à jour à distance, aperçu mobile | GitHub Actions | — |

L'**entrée réelle** de l'app mobile est `apps/mobile/App.expo.tsx`
(`"main": "index.expo.js"`) sur **toutes** les plateformes. `App.tsx` et
`root-navigator.tsx` ne sont jamais livrés.

---

## 3. Les modules du serveur (`backend/src/modules/`)

| Domaine | Modules |
|---|---|
| Comptes et accès | `auth` (e-mail + mot de passe, Apple, Google, jetons de rafraîchissement, mot de passe oublié), `users`, `organizations` (membres, **invitations à accepter** depuis le 16/11 — [ADR-0010](DECISIONS/ADR-0010-invitation-a-accepter.md)), `groups`, `backoffice` (super admin), `bootstrap` |
| Lieux et programmation | `venues`, `events` (dont l'**ouverture et la fermeture automatiques**, `ouverture-automatique.service.ts`), `suppliers` (les buvettes, appelées **« points de retrait »** dans la console depuis le 16/11), `pickup-points` (les **comptoirs de retrait**), `slots` (créneaux BreakEat), `categories`, `products`, `stock`. Le rattachement automatique buvette ↔ événement vit dans `common/helpers/rattachement-buvettes.ts` ([ADR-0009](DECISIONS/ADR-0009-points-de-retrait-rattaches-et-ouverture-automatique.md)) |
| Commande | `cart`, `orders` (machine à états, produits manquants), `order-splits` (« partager l'addition »), `payments` (Stripe), `webhooks` |
| Temps réel et notifications | `realtime` (Socket.IO, file `RealtimeOutbox`, adaptateur Redis), `live-activity` (APNs + webhooks Flaix), `notifications` (Expo Push, campagnes programmées, cloche) |
| Flaix | `flaix` : **commandes du client** lues chez Flaix (`commandes-client-flaix.service.ts`) ; **suivi en base**, « prête » (avec son avance depuis 1.7.167, `avance-commande-flaix.ts`, ADR-0028), Live Activity et « Note ta commande » (`surveillance-commandes-flaix.service.ts`) ; **import du flux des matchs** (`import-matchs-flaix.service.ts`, `flux-matchs-flaix.ts`, réglage par lieu dans `flux-matchs-flaix.controller.ts`) ; rapports. Le « cœur décisionnel » (rush, décisions) reste un stub sans appelant, voir REPRISE |
| Blasons | `blasons` : bibliothèque des blasons des clubs adverses (29/11), appliquée à l'import, à la création et aux matchs à venir |
| Favoris | `favorites` : copie serveur des lieux suivis, pour le ciblage des campagnes ([ADR-0013](DECISIONS/ADR-0013-campagnes-vers-ceux-qui-suivent-le-lieu.md)) |
| Club | `rewards` (Éclairs par lieu, sur les commandes Flaix remises — 05/12/2026, ADR-0021 ; téléphones du comptoir, routes `rewards/comptoir/*` à l'en-tête `X-Comptoir` — 16/12/2026, ADR-0030), `loyalty` (fidélité de la phase 20, paiement BreakEat), `stats`, `frequentation` (visites de l'app), `clients`, `documents` (contenu en base), `courriel`, `app-settings`, `feature-flags`, `version-app` (version minimale de l'app, 07/12/2026, ADR-0025) |

---

## 4. Les flux critiques

### 4.1 Une commande BreakEat (lieu sans Flaix)
Panier → paiement Stripe (feuille native) → webhook Stripe signé → commande
créée (`PAID`), stock retenu, créneau réservé → comptoir (`apps/operator`)
la fait avancer : `ACCEPTED → PREPARING → READY → PICKED_UP → COMPLETED`.
La machine à états est dans `brain/ORDER_STATE_MACHINE.md` et
`orders/order-state-machine.service.ts`.

**Le moment du retrait** : un créneau du club, ou **« Au plus vite »**
(aucun créneau, la commande est préparée dès que possible —
[ADR-0011](DECISIONS/ADR-0011-au-plus-vite.md)). Le choix est envoyé au
serveur à chaque paiement (`PATCH /carts/:id/creneau`, `null` compris) ; le
serveur refuse un créneau fermé, passé, d'un autre événement ou d'une autre
buvette (`common/helpers/retrait-compatible.ts`). Le **comptoir de retrait**
est obligatoire : chaque point de retrait rattaché à un événement en reçoit
un par défaut, à son nom.

**Le panier figé est celui qui a été chiffré** (17/11) : toute modification
s'écrit sous verrou (`status = OPEN`), et au moment de figer, le panier est
relu et comparé au contenu sur lequel le montant a été calculé. Un paiement
**abandonné** rend ce qu'il retenait après 30 min (tâche planifiée, § 4.5).

**Avant la commande, l'ouverture** (lieux sans Flaix, ADR-0009) : un
événement en brouillon passe **Actif** à l'heure où la commande ouvre
(`Venue.ordersOpenAt`), ses points de retrait fermés s'ouvrent ; à l'heure de
fin, il passe **Terminé** et ses points de retrait se ferment, sauf s'ils
servent encore ailleurs. « Terminé » n'empêche que les **nouvelles**
commandes : celles déjà payées restent au comptoir.

**Chaque transition** (`orders.service.ts`, `transition`) écrit, dans **une
seule transaction** : le statut, une ligne `orderAuditTrail`, les annonces
temps réel (`RealtimeOutbox`) et, au passage à `READY`, la promesse
d'annoncer « prête » (`ready_announce_due_at`)
([ADR-0004](DECISIONS/ADR-0004-promesse-dans-la-transaction.md)).

### 4.2 Un lieu Flaix
Le client touche le lieu → écran **Saison** (calendrier des matchs) →
« Commander » → le **serveur** choisit le lien Flaix du match selon l'heure
(`common/helpers/fenetre-commande.ts`) → page Flaix dans l'app, identité du
client glissée par étiquettes (`[#firstname]`, `[#mail]`…)
([ADR-0003](DECISIONS/ADR-0003-lien-de-commande-par-evenement.md)). **Sans session, ou sans e-mail
dans le lien, pas de lien : 401** (18/12/2026, [ADR-0031](DECISIONS/ADR-0031-pas-de-commande-sans-compte.md)) —
l'e-mail est ce qui relie la commande Flaix au compte.

**« Envoyer à un proche »** (22/12/2026, [ADR-0032](DECISIONS/ADR-0032-envoyer-le-bon-a-un-proche.md)) : le ticket
demande un lien au serveur (`POST /orders/:id/bon` ou `/flaix/commandes/:jeton/bon`),
qui crée un `BonPartage` ; le partage du téléphone envoie le message. Le lien ouvre
`/bon/<code>` dans l'app web, sans compte ; la page lit `GET /public/bons/:code`
toutes les 15 s — l'état d'une commande Flaix y vient du suivi en base, jamais d'un
appel à Flaix. Les lieux d'essai (1.7.184,
ADR-0033) sont un réglage en base (`venues.lieu_d_essai`, `essai_jusqu_au`), lu à
chaque calcul par `perimetreCa`, le SQL de la TVA et les ventes Flaix. L'aperçu du lien dans une messagerie (1.7.183) : les robots d'aperçu
sont routés vers une fonction Vercel (`apps/mobile/api/apercu-bon.js`) qui ajoute les
balises `og:` à la page ; c'est le seul code serveur du projet web.

**Depuis le 21-26/11, la commande Flaix remonte chez BreakEat. Pas de webhook :
on interroge** ([ADR-0015](DECISIONS/ADR-0015-commandes-flaix-lues-par-email.md)).

1. « Mes commandes » lit chez Flaix les commandes de l'e-mail du compte
   (`GET /flaix/mes-commandes`).
2. Après le paiement, la page Flaix de l'app repère la nouvelle commande par
   différence de liste. Elle demande au serveur de la suivre
   (`POST /flaix/commandes/:jeton/suivi`) et démarre la Live Activity. Puis
   elle mène le client à « Mes commandes », poussé PAR-DESSUS la page, qui
   reste montée pour finir le suivi (04/12, 1.7.127).
3. Le serveur suit la commande **en base** (`SuiviCommandeFlaix`) :
   - il lit son état toutes les 15 s, puis toutes les 60 s après « prête » ;
   - il pousse chaque étape à la Live Activity (APNs) ;
   - il envoie « Ta commande est prête » (Expo, avec son) ; une « prête »
     retirée dans Flaix (retour en préparation) rouvre l'annonce, et le vrai
     passage à « prête » notifie de nouveau (30/11, BUG-2026-063) ;
   - 10 min après la remise, il envoie « Note ta commande » — réservé avant
     l'envoi (jamais deux fois), mais **retenté** sur échec : 3 essais, à
     +2 min puis +10 min, puis abandon journalisé (30/11, BUG-2026-064).
4. L'app lit l'état en direct dans **notre** base (`GET /flaix/mes-suivis`),
   jamais chez Flaix en boucle ; elle le relit juste après la liste, à
   l'ouverture de « Mes commandes » (30/11).
5. **La liste lue chez Flaix fait foi pour corriger le suivi** (30/11,
   BUG-2026-061/062) : une commande que Flaix remet en arrière après
   « récupérée » voit son suivi repris ; une remise vue seulement dans la
   liste est retenue, ce qui ouvre « Note ta commande » et son rappel. La
   fenêtre de 24 h est celle de la **commande** (`passeeLe`) : Flaix ne
   donne pas l'heure de la remise ; une date future (> 5 min) est refusée.
   Le rappel part **10 min après la remise** marquée par l'opérateur Flaix —
   pas de repli sans remise (décision de Rémi, 30/11).

**Les matchs viennent de Flaix** ([ADR-0018](DECISIONS/ADR-0018-import-du-flux-des-matchs-flaix.md)) :
- import toutes les 10 min, lieu par lieu (`Venue.flaixFluxActif`, réglé dans
  l'admin) ;
- nom, horaires, lien et **heure d'ouverture de la commande**
  (`Event.ordersOpenAt`) viennent du flux ;
- ces champs sont verrouillés côté serveur ;
- l'**adversaire**, son **blason** (bibliothèque `blasons_clubs`, départage
  par la ligue et le SPORT de l'hôte — saisis pour le club depuis le 30/11,
  sinon devinés ; jamais un club d'un autre sport) et la **compétition** (`Event.competition`) sont
  lus dans le nom du match et seulement COMPLÉTÉS, jamais écrasés
  (`events/blasons.ts`, `events/competition.ts`, 29-30/11).

Le détail, bloc par bloc : `brain/ENGINEERING_MANUAL.md`, « Les blocs livrés
du 21 au 26/11/2026 ».

### 4.3 Le temps réel
Socket.IO, salons par organisation / événement / buvette (isolation
vérifiée par tests). Redis sert d'adaptateur entre instances **quand
`REDIS_URL` est posée** — sinon, une seule instance. Les annonces sont
**déposées** dans la transaction, **publiées** après, et **rejouées** chaque
minute si une émission a échoué (bail `claimedUntil`). Le temps réel n'est
qu'un signal : l'état persistant fait foi, et l'écran opérateur se resynchronise
par REST. Contrats : `brain/REALTIME_CONTRACTS.md`.

### 4.2 ter La découverte des lieux (01/12/2026 — 1.7.111, 1.7.112, 1.7.113, 1.7.116)
La liste de l'accueil (`GET /public/venues`) ne porte pas le calendrier : il
vient avec la fiche du lieu (`GET /public/venues/:id`). Une recherche rend 20
lieux au plus. Elle est préparée une fois par ensemble de lieux et niveau
d'accès, partagée 15 s, sans lien Flaix personnalisé ; l'identité est mise
au moment de commander (`GET :id/evenements/:eventId/commande`). L'app garde
une copie des derniers lieux (6 h) et décale de 3 à 6 s ses requêtes non
urgentes au démarrage. Mesures : `backend/scripts/banc-de-charge/LISEZ-MOI.md`.
Changer de compte est aussi une nouvelle session pour les écrans (1.7.119,
`lib/garde-compte.ts`) : vidés avant l'affichage, réponses de l'ancien compte
ignorées.
Toutes ces copies de l'app sont rangées par compte et effacées à la
déconnexion (1.7.118) : une fiche peut contenir des matchs privés de groupe.
Dans l'app, la fiche d'un lieu ouvert est aussi gardée sur le téléphone
(1.7.117, `lib/fiches-sur-telephone.ts`, 8 lieux, 12 h) : affichée aussitôt
après une fermeture de l'app, puis remplacée par celle du serveur.
La fiche d'un lieu (`GET /public/venues/:id`) est, elle aussi, préparée une
fois par lieu et niveau d'accès et partagée 15 s (1.7.116), sans lien
personnalisé ; seule la distance est recalculée.
L'écran d'un lieu ne fait pas attendre (1.7.113) : sa fiche se prépare dès
que le doigt se pose, se garde 10 min en mémoire (`lib/lieu-en-memoire.ts`)
et apporte ses images ; le lieu où l'on se trouve se prépare une fois au
démarrage. Depuis 1.7.132, l'écran ne construit que deux mois de la saison,
la suite au défilement (la saison arrive entière : du texte, léger). Côté serveur, un blason pris sur l'original Wikimedia est servi en
miniature 250 px vérifiée (`common/helpers/image-legere.ts`).

### 4.3 bis Les images déposées (30/11/2026, ADR-0019)
La console recadre, réduit et compresse l'image dans le navigateur, puis
l'envoie à `POST /organizations/:orgId/images`. Le serveur la reconnaît par
sa structure (sans bibliothèque d'images), vérifie forme, taille et droits —
les droits par un garde, AVANT la lecture du fichier (1.7.106) — et
la range dans un compartiment S3 / Cloudflare R2 sous l'empreinte de son
contenu (éprouvé à chaque démarrage, `/ready` → `stockageImages`). L'adresse publique rendue va dans le champ habituel (`photoUrl`,
`logoUrl`) : l'app ne change pas. Sans compartiment configuré, éteint.

Le stockage est éprouvé à chaque démarrage (1.7.107) : un fichier écrit dans
`diagnostic/`, relu par l'adresse publique ; `/ready` → `stockageImages`
donne le résultat et les noms des variables manquantes (1.7.108) ; un échec
se réessaie à 2, 5, 10 puis 30 min (1.7.110). Adresse publique :
`https://breakeat-media.com` (domaine relié au compartiment R2).

### 4.4 Prévenir le client
- **Live Activity** (iPhone, écran verrouillé) : mise à jour à chaque étape,
  **en silence** ; seules « prête » et « produit manquant » allument l'écran
  avec un son. Cible native : `apps/mobile/targets/live-activity`.
- **Notification classique** (Expo Push) :
  - « prête » quand aucune Live Activity n'est atteinte ;
  - campagnes des clubs, vers « a commandé OU suit le lieu » (ADR-0013).
- **Commande Flaix** : « prête » et « Note ta commande » par Expo. La Live
  Activity avance en silence (`surveillance-commandes-flaix.service.ts`).
- **Android** : les notifications de commande passent par la catégorie
  « Commandes » (importance haute, son, bannière), créée par l'app. Le serveur
  ne la vise que pour les téléphones qui l'ont déclarée
  (`PushToken.canalCommandes`).
- Rattrapage de l'annonce « prête » chaque minute (`@Cron`). **Un envoi Expo
  ne lève jamais** : un bilan `sent: 0` laisse l'annonce due, et elle est
  reprise (BUG-2026-057).
- **L'inscription du téléphone** (04/12, 1.7.122-1.7.125) : l'effet global de
  `App.expo.tsx` suit l'**identité de session** (le compte), pas le jeton
  d'accès qui tourne toutes les 15 min ; il inscrit le jeton push une fois par
  compte (`lib/push-notifications.ts` : une seule inscription à la fois, un
  compteur de « génération » par compte, l'écouteur iOS ignore le jeton que
  l'app vient elle-même de demander). Un changement de compte est annoncé
  **après** la pose du nouveau jeton ; une inscription tardive de l'ancien
  compte est retirée (BUG-2026-080 à 082).

### 4.5 Les tâches planifiées (`@Cron`, dans le serveur)

Chacune est **rattrapable** (une minute ratée se refait à la suivante) et
**sûre à plusieurs instances** (bascules conditionnelles ou bail).

| Tâche | Fréquence | Fichier |
|---|---|---|
| Ouverture / fermeture automatiques des événements et de leurs points de retrait | chaque minute | `events/ouverture-automatique.service.ts` |
| Rattrapage de l'annonce « prête » (Live Activity, notification) | chaque minute | `live-activity/live-activity.service.ts` |
| Campagnes programmées des clubs | chaque minute | `notifications/scheduled-push.service.ts` |
| Rejeu des annonces temps réel non parties (`RealtimeOutbox`) | chaque minute | `realtime/outbox.service.ts` |
| Purge des annonces temps réel anciennes | chaque jour à 4 h | `realtime/outbox.service.ts` |
| Retrait des accès perdus : sort des salons temps réel les sockets d'un équipier écarté | chaque minute | `realtime/realtime.gateway.ts` |
| « Partager l'addition » : envois interrompus remboursés, l'addition rouverte | toutes les 5 min | `order-splits/order-splits.service.ts` |
| **Paiements abandonnés** : paniers en attente de paiement depuis 30 min — Stripe vérifié puis annulé, points / place / stock rendus (17/11) | toutes les 5 min | `cart/paiements-abandonnes.service.ts` |
| Fidélité : points réservés par un panier expiré, rendus | toutes les 5 min | `loyalty/loyalty.service.ts` |
| **Suivi des commandes Flaix** : état, Live Activity (avec rattrapage), « prête », « Note ta commande ». Chaque suivi est réservé avant traitement. Au plus 300 lectures par tour et par instance, en file de 10 (réglable : `FLAIX_SUIVI_PAR_TOUR`, `FLAIX_SUIVI_CONCURRENCE`) ; au-delà, « Suivi Flaix EN RETARD » au journal. Tous les appels vers Flaix d'une instance (listes, états, suivi — pas l'import des matchs) : 50 simultanés au plus, 500 en attente et 5 s d'attente au plus, refus au-delà (`flaix/limiteur.ts`). Une Live Activity en échec APNs est mise en pause (15 s → 5 min) | toutes les 15 s (`@Interval`) | `flaix/surveillance-commandes-flaix.service.ts` |
| **Rewards** : crédite les Éclairs des suivis Flaix remis (14 jours), reprend ceux d'une remise défaite ; une fois par jeton (clé primaire), idempotent sous plusieurs instances | toutes les **minutes** (`@Interval`) | `rewards/rewards.service.ts` |
| **App — version et mises à jour** (07/12, 1.7.155, ADR-0025) : au lancement et au retour au premier plan (au plus toutes les 10 min), l'app lit `GET /app/version` (public, décision relue au plus toutes les 30 s côté serveur) ; elle cherche et télécharge une mise à jour à distance, et se relance au retour après 10 min d'absence, hors commande et paiement | App (`App.expo.tsx`, `lib/version-app.ts`, `lib/mise-a-jour-js.ts`) |
| **App — VOLT CLUB** (08/12, 1.7.161) : pas de tâche de fond ; l'album se calcule quand l'app lit `GET /rewards/venues/:venueId/volt-club` (écran du lieu — section « Mes cartes de collection » depuis 1.7.163 —, écran VOLT CLUB ; côté console, les onglets du module « VOLT CLUB · Rewards » lisent les routes du club, inchangées), et c'est cette lecture qui écrit les cartes gagnées. Les cartes à révéler sont gardées sur le téléphone jusqu'à être montrées | à chaque ouverture de ces écrans | `apps/mobile/src/screens/volt-club.screen.tsx`, `lib/volt-club.ts` |
| **App — fête des Éclairs** (07/12, 1.7.153) : l'app relit `GET /rewards/me` et compare les soldes à ceux déjà montrés (stockage du téléphone, par compte) ; une hausse joue l'animation, une fois. Arrêté quand l'app passe en arrière-plan | toutes les **minutes**, app ouverte (et au retour au premier plan) | `apps/mobile/App.expo.tsx` (`FeteDesEclairsAuDemarrage`), `lib/gains-eclairs.ts` |
| **Rewards, récompenses** (06/12, 1.7.145) : une récompense demandée et non remise en 15 minutes passe `EXPIREE` (ses Éclairs reviennent) ; écriture conditionnelle, sans risque à plusieurs instances | toutes les **minutes** (`@Interval`) | `rewards/recompenses.service.ts` |
| **Import du flux des matchs Flaix** (lieux activés, ETag) : horaires, liens complétés, commande fermée par Flaix, adversaire, blason et compétition ; un événement importé commencé puis sorti du flux (terminé dans Flaix) voit sa fin ramenée à maintenant, même sur un 304 (06/12, 1.7.146) ; le flux est lu avec les terminés (`inclureTermines=1`) : une fin avancée, même déjà passée, est reprise (17/12, 1.7.173) ; chaque lecture note sa réussite ou son erreur dans le lieu, montrées au club (18/12, 1.7.174) | **chaque minute** pour un lieu qui a un match dans la journée, toutes les **5 min** sinon (`@Interval` d'une minute, `lieuxALire`, depuis le 17/12) | `flaix/import-matchs-flaix.service.ts` |

Le suivi Flaix fait trois étapes par tour — lecture, Live Activities,
rappels de note — chacune dans son propre `try` (30/11) : une erreur de l'une
n'empêche plus les autres.

Hors serveur, dans GitHub Actions : sauvegarde de nuit, essai de restauration
mensuel, audit des dépendances, mise à jour à distance (lancée à la main).

---

## 5. Les données

PostgreSQL via Prisma (`backend/prisma/schema.prisma`, migrations dans
`backend/prisma/migrations/`). **Les clés sont en `UUID`** dans la base,
même si Prisma écrit `String` : une migration écrite à la main doit dire
`UUID` (INC-2026-003). Toutes les migrations sont rejouées sur un PostgreSQL
réel par la CI avant les tests d'intégration.

Modèles centraux : `Organization` (le club) → `Venue` (le lieu) → `Event`
(le match, ou le « contenant permanent » d'un lieu ouvert en continu) →
`Supplier` (la buvette, « point de retrait » dans la console ; reliée aux
événements par `EventSupplier`) → `Product` / `Stock` ; `PickupPoint` (le
comptoir de retrait) et `Slot` (le créneau) ; `Cart` → `Order` →
`OrderItem`, `Payment`, `OrderAuditTrail` ; `OrganizationMember` et
`OrganizationInvitation` (16/11) ; `LiveActivity`, `PushToken`,
`ScheduledPush`, `UserNotification` ; `RealtimeOutbox` ; `Frequentation` ;
`LoyaltyAccount` ; depuis le 24-30/11, `SuiviCommandeFlaix`,
`LiveActivityFlaix`, `NoteCommandeFlaix`, `BlasonClub` (bibliothèque des
blasons, avec sa ligue), et `Event.competition` ; depuis le 05/12, les Rewards
(`RewardsProgramme`, `RewardsPortefeuille`, `RewardsMouvement`,
`RewardsCreditCommande`, et `SuiviCommandeFlaix.totalTtcCentimes` — et `totalHtCentimes` depuis le 08/12, pour le CA du back-office, ADR-0026 ; depuis le 14/12, ces suivis comptent aussi dans « Mes clients » et les statistiques du club, par une règle unique `flaix/ventes-flaix.ts` ; depuis le 06/12, `RewardsPalier`, `RewardsProduit`, `RewardsUtilisation`, puis `RewardsBlason` et `User.codeMembre` pour VOLT, ADR-0023 ; depuis le 08/12, VOLT CLUB : `VoltCarte`, `VoltDefi`, `VoltDefiNiveau`, `VoltCarteGagnee` et la revente par rareté de `RewardsProgramme`, ADR-0027 — calculé à la lecture, aucune tâche planifiée ; depuis le 15/12, les images du club : `RewardsProgramme.fondCollectionUrl` et `VoltDefi.imageUrl`, ADR-0029). Le modèle métier est détaillé
dans `brain/DOMAIN_MODEL.md`.

Les documents des clubs (contrats…) sont **stockés en base**, pas dans un
stockage objet (dette connue, voir REPRISE).

---

## 6. Sécurité, en bref

Détail et état vérifié : [`brain/SECURITE.md`](SECURITE.md). Droits vérifiés
côté serveur (rôles d'organisation ; super admin relu en base), validation
stricte des entrées, CORS par liste, limitation de débit (Redis si présent),
en-têtes de sécurité, webhooks Stripe et Flaix signés, aucun secret dans le
dépôt.

**La session du client** : jeton d'accès 15 min, jeton de renouvellement
7 jours, tourné à chaque usage. Sur un 401, l'app (`req()`,
`lib/api/mobile-api.ts`) lance UN renouvellement partagé (2 essais de 10 s,
1,5 s d'écart) puis rejoue la requête. Trois issues : **ok** ; **refus**
explicite (400/401/403) → déconnexion ; **panne** (réseau, 5xx, réponse
illisible) → session gardée, erreur 503 « Connexion instable » à réessayer.
Le serveur garde l'ancien jeton de renouvellement valable **60 s** après sa
rotation, sans prolonger cette fenêtre, pour absorber une réponse perdue en
stade (ADR-0020, 1.7.126).

---

## 7. Exploitation

Déploiement, versions, mises à jour à distance, sauvegardes :
[`brain/DEPLOIEMENT.md`](DEPLOIEMENT.md). Le serveur se vérifie par
`GET /health`, qui rend le **commit** déployé, et `GET /ready` (base,
migrations, connexions, Redis partagé ou non).

**Un démarrage raté arrête le processus** (`common/helpers/demarrage.ts`,
29/11) : base injoignable pendant `listen` ⇒ sortie en code 1, Railway relance.
Le filet `unhandledRejection` ne couvre que ce qui arrive APRÈS le démarrage.

**Rapidité, ce qui a été mesuré** (29-30/11) : `/public/venues` filtre le
rayon avant de projeter (banc `proche` 22 → 112 req/s) ; l'app reprend deux
fois une LECTURE perdue (`lib/api/reprise-lecture.ts`), n'affiche que la
dernière recherche (`lib/derniere-requete.ts`), et embarque ses polices une
par une (export Android 17,3 → 7,3 Mo).

**Pas d'environnement de préproduction** au 11/11/2026 (BUG-2026-014).
Les sécurités du serveur : [`brain/SECURITE.md`](SECURITE.md).

---

- **Tableau de bord du back-office** (1.7.115) : le chiffre d'affaires et les
  commandes de l'ancienne plateforme s'ajoutent à ceux de la base, depuis
  trois variables Railway (`HISTORIQUE_*`) — jamais dans le code.

## 8. Les règles de conception qui tiennent

- Pas de microservices en V1 ; un module = un domaine ; pas de logique
  métier dupliquée entre modules ou entre apps.
- Ne jamais perdre une commande ; chaque transition tracée ; ce qui doit
  partir après un changement d'état est promis dans la transaction.
- Le serveur décide (heure d'ouverture, lien à ouvrir, droits) — jamais le
  téléphone.
- Flaix décide de ce qu'il pilote (créneaux, comptoir, « prête » sur ses
  commandes — [ADR-0002](DECISIONS/ADR-0002-operateur-flaix-dit-prete.md)).
- Une fonctionnalité risquée passe derrière un interrupteur (`FeatureFlag`,
  `app-settings`, `Venue.flaixEnabled`). ⚠️ **Au 17/11/2026, seul
  `app.split.enabled` (partager l'addition) est réellement branché** ;
  `Event.activeFeatureFlags` est stocké sans être lu, et une clé en base ne
  coupe aucun module par elle-même (audit Codex). Ne pas compter sur l'écran
  des interrupteurs comme coupe-circuit de production.
