# 🗺️ Carte du code — où trouver quoi

> Complément du [README](README.md). Objectif : trouver le bon fichier en 30 secondes.
> Mise à jour : **29/11/2026** (blasons, Click & Collect, fermeture Flaix, avis, affiches). Avant : **26/11/2026** (Flaix : suivi en base, Live Activity, flux des matchs, notes ; notifications : catégorie Android, état vrai ; tri de « Mes commandes »). Le récit de chaque bloc : `brain/ENGINEERING_MANUAL.md`, « Les blocs livrés du 21 au 26/11/2026 ».

---

## Backend (`backend/`) — NestJS

- **Schéma base de données** : `backend/prisma/schema.prisma` (source de vérité des entités).
- **Migrations SQL** : `backend/prisma/migrations/` (une par phase, ex. `20260725_phase18_venue_buvette_plan`).
- **Modules métier** : `backend/src/modules/<domaine>/` — chaque module = `*.controller.ts` (routes, mince) + `*.service.ts` (logique) + `dto/` (validation entrées) + `*.spec.ts` (tests).

Modules et à quoi ils servent :

| Module | Rôle |
|---|---|
| `auth`, `users` | Connexion, JWT, comptes. **Renouvellement** (`auth.service.ts`, `refresh`) : l'ancien jeton reste valable 60 s après sa rotation (`GRACE_ROTATION_MS`, ADR-0020), pour une réponse perdue en stade. **Apple/Google** : `social-identity.service.ts` vérifie le jeton (émetteur ET destinataire). **Archivés** : `common/helpers/liberation-archives.ts` — un compte archivé rend son adresse quand la personne revient, et repart d'un compte neuf. **Suppression par le client** (`DELETE /auth/me`, exigée par Apple 5.1.1(v)) : on ANONYMISE, on n'efface pas la ligne — la base refuse d'effacer un compte porteur de commandes, et les effacer retirerait leur montant de la comptabilité du club. L'adresse est libérée et `archivedEmail` reste NUL : c'est ce qui distingue une suppression d'un archivage. Deux refus : dernier administrateur de la plateforme, ou d'un club |
| `organizations`, `groups` | Clubs, membres, groupes d'accès privé. **Invitations à accepter** (16/11, ADR-0010) : un compte existant invité reçoit une `OrganizationInvitation` (14 jours) qu'il accepte ou refuse (`POST organizations/invitations/:id/accepter|refuser`) ; le club liste et annule les siennes (`GET`/`DELETE organizations/:id/invitations`). `assertCompteDuClubSeulement` : un club ne redéfinit le mot de passe que d'un compte sans vie hors de lui (BUG-2026-017) |
| `venues` | **Lieux** (géoloc, recherche, Flaix, plan buvettes). `public-venues.controller.ts` = endpoint app : sa `projeter()` tient à elle seule le masquage des lieux privés, le lien Flaix du moment et l'identité glissée dedans — la liste ET la fiche (`GET /public/venues/:id`, qui sert les favoris hors rayon) y passent toutes deux, car deux routes finiraient par en oublier une. Un lieu se retire de l'app par son statut `INACTIVE`, jamais par suppression : il porte des commandes payées. Un lieu qui quitte le mode PERMANENT voit son conteneur ENDORMI (`PAUSED`), et RÉVEILLÉ au retour : conservé pour l'historique, mais plus commandable par un ancien lien |
| `common/guards/optional-jwt-auth.guard.ts` | **Garde facultatif** : sans jeton → anonyme ; jeton présent mais refusé → 401, pour que l'app renouvelle sa session (1.7.121, incident du Dôme : un jeton expiré envoyait le client chez Flaix sans son e-mail). |
| `common/helpers/cache-court.ts` | **Cache de quelques secondes** des lectures publiques identiques pour tous (lieux, matchs, comptages ; « À ne pas manquer » sans accès privé). Les requêtes simultanées attendent la même lecture. `CACHE_LIEUX_MS` règle la durée (15 s ; `0` éteint). Ne garde JAMAIS une réponse personnalisée. |
| `flaix/diagnostic-suivi-flaix.ts` (1.7.136) | Ce que dit le journal d'un suivi Flaix refusé : forme du jeton demandé (jamais le jeton), commandes de moins de 30 min de la liste, dates illisibles. |
| `common/helpers/routes-hors-prefixe.ts` (1.7.135) | Les routes hors de `/api/v1` (`health`, `ready`, `webhooks/*path`) — lues par `main.ts`, prouvées par `routes-hors-prefixe.spec.ts` (Stripe et Flaix restent à la racine). |
| `venues/public-venues.controller.ts` (1.7.133) | Journal « Lien de commande Flaix » : session, e-mail transmis ou absent, par son EMPREINTE (`common/helpers/empreinte-email.ts`, jamais l'adresse) ; la même empreinte dans le suivi refusé (`flaix.controller.ts`). |
| `venues/public-venues.controller.ts` (1.7.116) | La fiche d'un lieu partagée (`cacheFiches`) comme la liste (`cacheListes`) : par lieu et niveau d'accès, lien nu, distance par requête. |
| `images/etat-stockage.ts`, `images.service.ts` | **Le stockage éprouvé** (1.7.107) : au démarrage, écriture puis lecture publique d'un fichier `diagnostic/` ; `/ready` → `stockageImages` (1.7.107), noms des variables manquantes (1.7.108), reprises à 2, 5, 10, 30 min après un échec (1.7.110). |
| `venues/public-venues.controller.ts` (1.7.111) | La liste de l'accueil sans calendrier (`saison` seulement dans la fiche), recherche bornée (`MAX_RESULTATS_RECHERCHE` 20, `LETTRES_MIN_RECHERCHE` 2). |
| `backoffice/historique-ventes.ts` | **Ventes de l'ancienne plateforme** (1.7.115) : trois variables Railway ajoutées au CA et aux commandes du tableau de bord du back-office (`getGlobalKpis`). |
| `common/helpers/image-legere.ts` | **Blasons légers** (1.7.113) : un blason pris sur l'original Wikimedia part en miniature 250 px, une fois la miniature vérifiée (sinon le lien d'origine). Appliqué à la saison d'un lieu et à « À ne pas manquer ». |
| `events`, `slots` | Événements + créneaux de retrait. **L'`eventId` de l'URL est contraignant** : un créneau se lit par `{ id, eventId }` et jamais par identifiant seul, avec contrôle d'appartenance au club sur la lecture comme sur l'écriture. `public-events.controller.ts` = endpoint app ; sa route `GET /public/events/a-venir?venueIds=…` alimente « À ne pas manquer » — **déclarée AVANT `:eventId`**, sinon le `ParseUUIDPipe` la prend pour un identifiant. La règle de répartition (`max(1, 4 − lieux)`, tri par date, 6 max, pas de remplissage) est une fonction PURE : `common/helpers/a-ne-pas-manquer.ts` (+ spec). Le **nom** d'un événement est nettoyé dans les DTO (`dto/update-event.dto.spec.ts` le teste derrière le vrai pipe). **Rapport Flaix** : `lien-flaix.ts` n'accepte que `https://*.flaixlabs.com` (nom d'hôte exact) — le bouton mène à une page où le directeur tape son mot de passe. Route à part (`PATCH :id/rapport-flaix`), acceptée sur un événement TERMINÉ |
| `suppliers`, `products`, `categories`, `stock` | Points de retrait (« buvettes »), catalogue, stock. Une **catégorie appartient à une buvette**, pas à l'organisation. Un point de retrait créé ou dupliqué **rejoint d'office les événements à venir** du club (`common/helpers/rattachement-buvettes.ts`, ADR-0009) |
| `events/ouverture-automatique.service.ts` | **Chaque minute**, lieux BreakEat : brouillon → Actif à l'heure où la commande ouvre (points de retrait fermés → ouverts) ; à la fin → Terminé (points de retrait fermés, sauf s'ils servent ailleurs). Bascules conditionnelles. Lieux Flaix et contenant permanent exclus (ADR-0009) |
| `orders/produits-manquants.service.ts` | Le comptoir signale ce qu'il n'a pas pu servir : la ligne porte le manque (`missing_quantity`), le client est prévenu (Live Activity, sinon notification), et le produit peut passer HS dans le même geste |
| `cart`, `orders`, `payments`, `webhooks` | Panier → commande → paiement (Stripe). **Sur NATIF, le paiement se fait DANS l'app** (PaymentSheet `@stripe/stripe-react-native`, `createPaymentIntent`) — le client ne sort plus sur le web ; la page hébergée reste le chemin du web. Aucun numéro de carte ne traverse notre code. La commande naît du webhook `payment_intent.succeeded`, jamais de l'app |
| `order-splits` | **Partager l'addition** : une commande composée par un hôte, réglée par plusieurs convives depuis un simple navigateur. ⚠️ **Vocabulaire** : le produit dit « partager l'addition » et **rien d'autre** — c'est le mot du bouton, de l'écran et des messages d'erreur. « Ardoise » et « tournée » sont le vocabulaire INTERNE (nom du module, commentaires, historique du manuel) et ne doivent jamais atteindre le client : il en rencontrait trois pour une seule fonction. Cartes AUTORISÉES puis encaissées d'un coup au départ de la commande. **L'envoi est une revendication** : transition atomique `OPEN → SENDING` (un seul appel l'obtient), `orderId` UNIQUE, et si la commande ne peut pas naître toutes les parts sont REMBOURSÉES (`FAILED`). Une carte refusée au milieu rouvre l'ardoise et ne libère que les articles de ce convive |
| `pickup-points` | Comptoirs de retrait (1–4 par buvette). Un **comptoir par défaut, au nom du point de retrait**, est créé pour chaque paire événement × point de retrait qui n'en a pas (`assurerLesComptoirs`) |
| `common/helpers` | **Les règles partagées**, chacune écrite une fois : `requireOrgAccess` (club + rôle), `requirePorteeBuvette` (un poste épinglé n'agit que sur SA buvette), `perimetreCa` (ce qui compte dans le chiffre d'affaires — sa signature interdit d'écraser le statut), `retrait-compatible` (un créneau/comptoir appartient bien à cet événement et à cette buvette ; un créneau **choisi par le client** doit être ouvert et **non terminé**), `rattachement-buvettes` (rattachement d'office et comptoir par défaut), `fenetre-commande` (`heureDOuverture` : l'heure où la commande ouvre, partagée par l'app et l'ouverture automatique), `jour-de-service` (jour de service à 4h, et jour calendaire du lieu), `tva`, `compte-stripe`. Une règle écrite deux fois finit corrigée une seule fois — c'est l'origine de quatre des neuf défauts P2 |
| `rewards` | (05/12/2026, 1.7.143, ADR-0021) **Rewards : les Éclairs d'un lieu.** `regles-rewards.ts` (pur, testé) : `centimesDepuisTtc`, `eclairsPour`, `saisonDe` (juillet → juin, Paris), `deciderCredit` (raisons sans Éclairs), `construireResolveurDeLieu` (match importé, sinon lieu Flaix ; ambigu → aucun). `rewards.service.ts` : `balayer` chaque minute (suivis remis des 14 derniers jours → crédit en une transaction ; remise défaite → ANNULATION ; refaite → GAIN), `monLieu`, `mesLieux`, `programmePublic`, `programmeAdmin` / `reglerProgramme` (gérant du club). Routes : `GET /rewards/venues/:venueId`, `GET /rewards/me`, `GET`/`PUT /organizations/:orgId/venues/:venueId/rewards`. Le total vient de la surveillance Flaix (`totalTtcCentimes`, `completerLesTotaux`). Testé en base : `test/integration/rewards-eclairs.int-spec.ts`. **Étape 2 (06/12, 1.7.145)** : `regles-recompenses.ts` (pur, testé : QR code tournant HMAC par fenêtres de 30 s, code de secours, `erreurPaliers`, `prochainPalier`, `PALIERS_PROPOSES`) ; `recompenses.service.ts` : `vueLieu` (paliers, disponible, en cours), `utiliser` (mise de côté, verrou), `utilisationDuClient`, `annuler`, `lire` / `remettre` / `refuser` (opératrice du club), `expirer` chaque minute, `paliersAdmin` / `reglerPaliers`. Routes en plus : `POST /rewards/venues/:id/utiliser`, `GET /rewards/utilisations/:id`, `POST /rewards/utilisations/:id/annuler`, `POST /rewards/operateur/lire`, `POST /rewards/operateur/:id/remettre|refuser`, `GET/PUT /organizations/:orgId/venues/:venueId/rewards/paliers`. Testé en base : `rewards-paliers.int-spec.ts` |
| `loyalty` | Fidélité : solde par organisation, registre immuable. **Les points se RÉSERVENT avant le paiement** (`HOLD` posé par `/checkout`, converti en `REDEEM` à la création de commande, rendu par `RELEASE`) : le refus pour solde insuffisant arrive avant Stripe, jamais après. Une ronde de 5 min rend les réservations des paniers expirés |
| `common/helpers/completer-lien-flaix.ts` | **Le lien de commande Flaix d'un match, complété** (28/11) : `topbar=0` et les étiquettes d'identité qui manquent, sans écraser le choix du club. Appliqué à l'import, à l'enregistrement dans la console et à la remise à l'app (`public-venues.controller.ts`), avant `personnaliser-lien.ts`. Travaille sur le texte : `[#mail]` contient un « # » qu'un analyseur d'URL prendrait pour un fragment |
| `live-activity` | Live Activity iOS : client APNs + webhook Flaix signé. `construirePayloadLiveActivity` (fonction pure, testée) fabrique la charge utile ; une **alerte** n'y est posée que pour une nouvelle qui demande un geste (produit manquant), sinon la mise à jour est silencieuse ; **`peremption.ts`** place la date de péremption à la FIN du décompte (sinon une heure) — même règle que `countdownTarget` côté Swift (`apps/mobile/targets/live-activity/BreakEatOrderAttributes.swift`) |
| `bootstrap` | Reprise de l'accès principal (route inerte sans secret) |
| `realtime` | Temps réel (Socket.IO) vers l'écran opérateur. **Rejoindre un salon `supplier:` est VÉRIFIÉ** : membre du club, et son comptoir si le compte y est rattaché — sinon le temps réel serait une porte dérobée vers ce que l'API refuse (`isolation-buvettes.spec.ts`) |
| `notifications` | Push Expo : campagnes programmées + **notifications archivées** (`user-notifications.service.ts`), lues par la cloche de l'app — relue au retour au premier plan, toutes les 5 min app ouverte, et à l'ouverture d'une notification (un push reçu app FERMÉE ne déclenche aucun écouteur). Le push PAR STATUT existe encore mais n'a plus d'appelant depuis le 07/09 — la Live Activity le doublait. **Depuis le 26/11** : `expo-push.service.ts` exporte `CANAL_COMMANDES` (`'commandes'`) et accepte `channelId` ; `send()` NE LÈVE JAMAIS, son bilan (`sent`, `failed`) se lit. `push-tokens.service.ts` : `register(…, canalCommandes?)` (n'efface rien s'il est absent) et `canauxCommandes(jetons)` — les envois de COMMANDE ne visent la catégorie Android que pour ces jetons (sinon la notification disparaîtrait). Les campagnes portent `data.type = 'campagne'` |
| `blasons` | **Bibliothèque des blasons** (29/11) : `GET/POST/PATCH/DELETE /backoffice/blasons` et `POST /backoffice/blasons/import` (une ligue d'un coup ; SUPER_ADMIN). La `ligue` départage deux clubs de même nom. La liste Ligue 1 et Ligue Magnus prête à coller est dans `outils/blasons/`. Un club enregistré complète aussitôt les matchs à venir sans blason (`BlasonsService.appliquer`). La lecture (`bibliotheque.ts`) est une fonction, pas un service injecté : l'import Flaix et `EventsService.create` s'en servent sans changer de constructeur. Les règles pures (adversaire lu dans le nom, recherche par variantes) sont dans `events/blasons.ts` ; la compétition lue dans le nom (30/11), dans `events/competition.ts` (son complément ne franchit jamais un séparateur, 1.7.97). **Depuis 1.7.100** : `trouverBlason(…, equipe)` prend la ligue et le sport SAISIS du club (`Organization.sport/ligue`), `LIGUES_CONNUES` / `sportDeLaLigue` ; `completerLesBlasons` (bibliotheque.ts) complète les matchs à venir — appelé aussi quand un club enregistre son sport ou sa ligue |
| `favorites` | **Copie serveur des lieux favoris** (21/11, ADR-0013) : `PUT /favorite-venues` remplace la liste par celle du téléphone (client connecté). Lue par `notifications/scheduled-push.service.ts` (`destinataires`) : une campagne vise « a commandé OU suit le lieu ». L'original reste sur le téléphone (`apps/mobile/src/lib/favoris.ts`) |
| `images` | **Dépôt d'images** (30/11, 1.7.101, ADR-0019) : `POST /organizations/:orgId/images?usage=photo-lieu|logo-club`, `GET …/images/disponible`, `GET /images/disponible`. `lire-image.ts` (structure entière vérifiée — segments JPEG, CRC PNG, taille RIFF — et taille lue, PUR), `gestionnaire-du-club.guard.ts` (droits AVANT la lecture du fichier, 30 dépôts / 10 min par compte, 1.7.106), `etat-stockage.ts` (écriture + lecture publique éprouvées au démarrage, lues par `/ready`, 1.7.107), `depot-s3.ts` (compartiment S3/R2, éteint sans variables), `images.service.ts` (droits, forme, taille, nom = empreinte). Côté consoles : `components/depot-image.tsx` (`ChoisirImage`, `DeposerImage`), `lib/preparer-image.ts` (recadrage 16:10, réduction, compression ; `retirerLeFond` + `cadreUtile` : le fond uni d'un logo effacé depuis les bords, marges rognées, 1.7.103), `lib/sport-ligue.ts` |
| `documents` | Pièces contractuelles d'un club (contrat signé…). PDF en base (`BYTEA`, 10 Mo max, borne posée aussi en base), type vérifié sur le CONTENU (`%PDF-`), **aucune adresse publique** : la lecture passe par la route authentifiée, filtrée sur le document ET le club |
| `clients` | Fichier client d'un club, déduit des commandes, + export CSV. Même périmètre financier que `stats` : deux conventions donneraient deux totaux pour le même client |
| `frequentation` | Audience de l'app : un passage = un appareil dans une fenêtre de 30 min (et non une somme d'écrans vus). Seule route d'écriture ouverte aux visiteurs NON connectés. **Anonymes et connectés ne se recoupent jamais** ; « nouveau » = le premier LIEU jamais ouvert (la première ouverture, elle, est toujours sans lieu) ; découpage par **jour de service** (bascule à 4 h, heure du lieu) |
| `stats`, `backoffice` | Analytics club + KPIs super-admin. **Le CA HT se déduit du taux de TVA figé sur chaque ligne de commande** (5,5 / 10 / 20 %), jamais d'un taux global — voir `common/helpers/tva.ts` |
| `feature-flags`, `app-settings` | Config sans redéploiement (CMS clé/valeur) |
| `flaix` | Intégration Flaix (API tierce — voir `brain/FLAIX_CONTRACT.md`). **`commandes-client-flaix.service.ts`** (21/11, 1.7.44) : lit chez Flaix les commandes du client connecté par son e-mail, plus l'état en direct, pour « Mes commandes » (`GET /flaix/mes-commandes`, ADR-0015). Rien en base ; éteint sans `FLAIX_COMMANDES_URL` / `FLAIX_COMMANDES_API_KEY`. **`import-matchs-flaix.service.ts`** + `flux-matchs-flaix.ts` (24/11, 1.7.54, ADR-0018) : import du flux des matchs toutes les 10 min (`Event.flaixEventId`), mode `FLAIX_FLUX_IMPORT` (journal par défaut). **`surveillance-commandes-flaix.service.ts`** (réécrit le 24/11, 1.7.56) : suivi des commandes Flaix EN BASE (`SuiviCommandeFlaix`, 15 s / 60 s), notification « prête » et Live Activity (`LiveActivityFlaix`, `etat-widget-flaix.ts`) ; côté app `lib/suivi-commande-flaix.ts`. Depuis : relance « Note ta commande » 10 min après la remise et `NoteCommandeFlaix` (1.7.64) ; `etatEnvoye` + `rattraperActivites` (reprise APNs, 1.7.65) ; réservation de chaque suivi avant traitement (plusieurs instances). Le 30/11 (1.7.95-1.7.97) : retour en arrière suivi (`reprendreLesRetoursEnArriere`), remise lue dans la liste retenue (`retenirLesRemisesVuesDansLaListe`, fenêtre de 24 h sur la date de COMMANDE), une étape par `try` dans `tourner`, faux « prête » rouvert, « Note ta commande » retenté 3 fois (`envoyerRelanceNote`, colonnes `essaisRelanceNote` / `relanceNoteApres`). 1.7.99 : suivi en file (`traiterEnParallele`), « Suivi Flaix EN RETARD » (`direLeRetard`), Live Activities lues page après page (`pousserActivite`). **`limiteur.ts`** (30/11) : `Limiteur` (plafond d'appels simultanés vers Flaix, file bornée et `FileSaturee` depuis 1.7.102, partagé par `commandes-client-flaix.service.ts`), `traiterEnParallele`, `entierEnv` ; testé dans `limiteur.spec.ts`. **Routes** (`flaix.controller.ts`) : `GET mes-commandes` (avec l'image du lieu), `GET mes-suivis` (état en direct lu dans NOTRE base, zéro appel Flaix), `POST commandes/:jeton/suivi`, `POST commandes/:jeton/note`, `POST live-activities`. **`flux-matchs-flaix.controller.ts`** (25/11, 1.7.58) : `GET`/`PUT /organizations/:orgId/venues/:venueId/flux-flaix` et `POST …/apercu` — le réglage lieu par lieu (`Venue.flaixFluxActif`), aperçu sans écriture ; `FLAIX_FLUX_IMPORT` n'est plus qu'un interrupteur de secours. `commandes-client-flaix.service.ts` → `pourquoiEcartee` / `resumeDesEcartees` (1.7.134) : la règle qui écarte une commande Flaix (jeton, date) et son résumé pour le journal, sans jeton. **`lieu-commande-flaix.ts`** (1.7.132) : le nom de NOTRE lieu pour une commande Flaix (par le match importé, sinon par le lieu Flaix ; ambigu → aucun) — `nomsDesLieuxFlaix`, utilisé par « Note ta commande » (`texteRelanceNote`) et par les avis (`stats.service.ts`). `etat-widget-flaix.ts` (testé dans `etat-widget-flaix.spec.ts`, 1.7.130 : « Commande envoyée ») : `assigned`/`processing`/`started` = en préparation |

**Endpoints que l'app mobile consomme** (pas d'auth requise) : `GET /public/venues`, `GET /public/events/:id`, `GET /public/events/:id/suppliers/:sid/products`, `GET /public/events/:id/slots`, `GET /public/order-splits/:code` (+ `/claim`, pour un convive **sans compte**). Puis avec auth : `/carts`, `/orders`, `/order-splits`.

**Ce qui a disparu, et pourquoi** (ne pas le réintroduire sans lire le manuel) :
`simulator` et tout le mode démo (`demo-checkout`, `DEMO_MODE`, `DemoGuard`) —
ils créaient de vraies commandes sans qu'un centime ne bouge ;
`operator-screens` côté serveur — le board est passé à trois colonnes fixes
(ses tables subsistent, annotées dans le schéma) ; `order-groups` — il supposait
que tous les convives installent l'app.

**Le reçu d'une commande** (`orders/recu.service.ts` + `recu.controller.ts`) —
rendu en HTML, pas en PDF : une page s'imprime et s'enregistre en PDF depuis
n'importe quel navigateur, sans moteur de rendu serveur ni dépendance native.
La route de lecture n'a **pas** de garde d'authentification (elle s'ouvre dans un
navigateur, qui ne porte pas notre jeton) : l'accès repose sur un jeton signé de
quinze minutes portant `usage: 'recu'` et l'identifiant de la commande. Les deux
sont vérifiés — un jeton de session ne vaut pas laissez-passer, et le jeton
d'une autre commande non plus.

**Helpers transverses** (`backend/src/common/helpers/`) — chacun est la SEULE
source de sa décision ; contourner l'un d'eux fait diverger deux écrans :
`compte-stripe.ts` (à quel compte va l'argent : celui de la buvette si exploitant
tiers, sinon celui du club), `tva.ts` (les trois taux de la restauration, la
dérivation HT et la ventilation), `ventilation-commandes.ts` (cette ventilation
lue en base, partagée par `stats` et `backoffice`), `require-org-access.ts`,
`csv.ts` (point-virgule + marque d'ordre UTF-8 : ce qui décide si Excel français
ouvre le fichier ou le range en une seule colonne).

**Garde-fou de démarrage** : `verifierConfigurationProduction()` dans `main.ts`
énumère au démarrage les variables absentes ou pointant encore sur `localhost`.
Chacune de ces absences échoue en SILENCE une fois en ligne — dashboards
bloqués par CORS, client renvoyé vers `localhost` après avoir payé.

## App mobile (`apps/mobile/`) — React Native / Expo

**Entrées de build (IMPORTANT) :**
- `index.expo.js` → `App.expo.tsx` = **ce qui est livré** (web Vercel ET natif iOS EAS). Son effet de connexion (visite `LOGIN`, jeton push, favoris, cloche, écouteurs) suit le **compte connecté**, pas le jeton d'accès (1.7.125) : un renouvellement de session ne le relance pas.
- `index.js` → `App.tsx` → `src/navigation/root-navigator.tsx` = **code mort** (jamais livré).
- `metro.config.js` = config bundler + **fix React singleton** (ne pas toucher).
- `app.config.js` / `eas.json` = config build natif (icône, splash, EAS, Apple).
- `scripts/fix-web-assets.cjs` = post-traitement de l'export web (assets → `/vendor`).
- `src/lib/geolocation-polyfill.ts` = pont `navigator.geolocation` pour iOS/Android. Ce global n'existe PAS sur natif : sans ce pont, la découverte par proximité est muette sur téléphone, **sans erreur**. Appelé depuis `index.expo.js`, avant tout écran.
- `modules/live-activity/` = module Expo natif. Son podspec **recopie** `targets/live-activity/BreakEatOrderAttributes.swift` à chaque `pod install` : le contrat doit exister dans les deux cibles, et CocoaPods ne garantit pas les sources hors racine du pod. La copie est ignorée par git.
- **Expo SDK 57 / React Native 0.86.2** depuis le 25/08/2026. Ajouter un paquet : `npx expo install`, jamais `pnpm add`.

**`src/screens/`** — un écran = un fichier :

| Écran | Rôle | Livré ? |
|---|---|---|
| `venue-discovery.screen.tsx` | **Accueil** : recherche + lieux dans 10 km + favoris + plan buvettes + **« À ne pas manquer »** (événements des lieux favoris, une seule requête serveur ; depuis 1.7.104, blasons sans rond — `VignetteEvenement sansRond`, repli sur les initiales si l'image ne charge pas — et lieu en `orangeDark`) | ✅ |
| `login.screen.tsx` | Connexion / inscription (optionnelle), Apple, **Google** (`lib/connexion-google.ts` web = rien, `.native.ts` = SDK natif) | ✅ |
| `order-history.screen.tsx`, `profile.screen.tsx` | **Depuis le 30/11 (1.7.92)** : un seul composant `Ticket` (BreakEat et Flaix) — talon coloré qui porte le numéro, ligne de découpe, talon ARRACHÉ une fois récupérée, liens dans le ticket (aussi offerts comme actions accessibles, `actionsAccessibles`, 1.7.97) ; deux onglets (`lib/onglets-commandes.ts`), « En cours » par défaut ; depuis 1.7.140 (05/12), « Récupérées » est un seul fil par date de commande, annulées et restituées comprises. Historique antérieur : Historique en **tickets** (numéro orange en sujet, pastilles Toutes / En cours / Récupérées + sections En cours / Terminées, ticket entier cliquable vers le suivi), profil. Depuis le 21/11 (1.7.44), les **commandes Flaix** s'y mêlent, dessinées par `TicketFlaix` dans le même écran : le MÊME ticket que les commandes BreakEat, avec l'état Flaix traduit (`uiFlaix`), « Suivre ma commande » et « Voir le reçu » vers les pages Flaix ; ni arrivée ni plan (1.7.49). Depuis : l'état en direct posé par-dessus (`suivisParId`, lu dans `/flaix/mes-suivis`), l'image du lieu, le numéro en vert, « Noter ma commande » sur un ticket Flaix récupéré (1.7.64), et les deux sections triées par date, BreakEat et Flaix mêlées (`lib/ordre-commandes.ts`, 1.7.71). La taille du numéro du talon est calculée (`lib/taille-numero-talon.ts`, 1.7.122), jamais laissée à `adjustsFontSizeToFit` (BUG-2026-081) | ✅ |
| `flaix-order.screen.tsx`, `supplier-catalog.screen.tsx`, `cart.screen.tsx`, `slot-selector.screen.tsx`, `checkout.screen.tsx`, `order-confirmation.screen.tsx` | Parcours de commande. `slot-selector` : **« Au plus vite »** toujours en tête (`AU_PLUS_VITE` dans `store/cart.store.ts`, créneau `null`), puis les créneaux rangés par moment (`lib/sections-creneaux.ts`). `checkout` et `cart` envoient **toujours** le choix au serveur, `null` compris (ADR-0011) | ✅ |
| `event-home.screen.tsx`, `order-tracking.screen.tsx` | Écran d'un lieu (catalogue, retrait) et suivi de commande | ✅ branchés dans `App.expo.tsx` |
| `qr-scanner.screen.tsx` | Scan QR | ⚠️ **stubbé** dans `App.expo.tsx` — la caméra n'existe pas sur le web |
| `split.screen.tsx` | **L'ardoise** — un écran, deux publics : l'hôte y suit sa tournée et l'envoie, le convive y coche ses articles et paie. Atteint aussi depuis un NAVIGATEUR, sans compte ni installation, via `/split/<code>` | ✅ |
| `partners.screen.tsx`, `placeholder.screen.tsx` | Secondaires | ✅ |

**`src/`** — le reste :
- `components/` — UI réutilisable. Ex. `buvette-plan-viewer.tsx` (plan plein écran zoomable), `crash-guard.tsx` (garde-fou démarrage).
  - `app-bottom-bar.tsx` — la nav du bas, **cinq places** : Lieux · Panier — la pastille — Alertes · Profil. Les trois constantes de géométrie en tête du fichier sont la SEULE source de `BOTTOM_BAR_SPACE` : les changer dans `styles` sans les reporter remet un bouton sous la barre.
  - `pastille-suivi.tsx` — l'éclair (tracé vectoriel, recolorable) et l'anneau de suivi. Les transitions n'utilisent PAS `Animated` sur le SVG : sur le web, ces valeurs ne se mettent pas à jour.
- `store/` — état global Zustand : `auth.store.ts` (session), `cart.store.ts` (panier), `notif.store.ts` (cloche), `suivi.store.ts` (commandes partagées avec la barre du bas — l'écran « Mes commandes » y publie ce qu'il charge, la barre ne refait pas l'appel).
- `lib/api/mobile-api.ts` — **tous les appels API** + les types (`PublicVenue`, `PublicEvent`, `Order`…). `req()` renouvelle la session sur un 401 (un seul renouvellement partagé, 2 essais de 10 s) : `Renouvellement` = ok / refuse (déconnexion) / panne (session gardée, 503 « Connexion instable »), 1.7.126.
- `lib/theme.ts` — couleurs + polices (`HEAD` = Raleway, `BLOC` = Oswald).
- `lib/alert.ts` — alertes multiplateformes (⚠️ à utiliser à la place de `Alert.alert`).
- `lib/suivi-commande.ts` — **fonction PURE** qui décide de l'état de la pastille (la flamme). **Depuis le 26/11 (1.7.63) : elle suit la DERNIÈRE commande passée** parmi celles en cours (plus la plus avancée) ; jaune reçue / en préparation, vert prête ; « récupérée » reste une minute (`DUREE_FIN_MS`). Couverte par `lib/__tests__/suivi-commande.test.ts`.
- `lib/suivi-commande-flaix.ts` — **fonctions PURES** de la page Flaix : `nouvellesCommandes` (la commande qui vient d'être payée, repérée par différence de liste — Flaix ne met pas le jeton dans l'adresse), `jetonDuMessage` / `estMessageFermer` (messages `flaix_commande` et `flaix_fermer`), `INTERCEPTION_FERMETURE` (remplace `window.close()`). Testées.
- `lib/signal-commande-flaix.ts` — relit la liste des commandes quand la page Flaix se pose, se ferme, ou que l'app passe en arrière-plan ; une lecture en cours est suivie d'une seconde si un signal arrive. Testé.
- `lib/live-activity-tracking.ts` — démarre, enregistre et ferme les Live Activities ; `suivreCommandeFlaixDansLApp(jeton)` rend une `IssueSuivi` (`suivie`, `sans_activite`, `a_retenter`).
- `lib/push-notifications.ts` — enregistrement du jeton push : `enregistrerPush()` rend VRAI seulement si le serveur a le jeton ; déclare la catégorie Android. **Depuis 1.7.122** : un seul enregistrement à la fois, une génération par compte (`changerDeComptePush` à chaque changement de compte), l'écouteur de renouvellement n'agit que sur un jeton d'appareil nouveau (sur iOS, chaque demande de jeton le réveille : BUG-2026-080). `lib/vrai-telephone.ts` : ne refuse que sur un simulateur CERTAIN (`Constants.isDevice` a disparu au SDK 57, BUG-2026-056). `lib/canal-commandes.ts` : crée la catégorie Android « Commandes » (importance haute, une fois). `lib/permission-notifs.ts` : l'état affiché au profil (`activees`, `non-relie`, `refusees`, `indisponible` sur le web). Tous testés.
- `screens/suivi-flaix.screen.tsx` — **le suivi BreakEat d'une commande Flaix** (27/11) :
  - mêmes styles que `order-tracking.screen.tsx` (`stylesSuivi`, `STATUS_MAP` et `STEPS` exportés) ;
  - l'état en direct vient de `/flaix/mes-suivis` ;
  - « Signaler un problème », « Voir le reçu » (Flaix), « Noter ma commande ».
- `lib/etat-commande-flaix.ts` — **fonctions PURES**, partagées par le ticket et l'écran de suivi :
  - `statutCommandeFlaix` traduit les mots de Flaix en étapes BreakEat ;
  - `avecEtatEnDirect` pose l'état tenu par notre serveur.
  Testées.
- `lib/note-app-store.ts` + `lib/fiche-store.ts` — **les avis sur les stores** (27/11) :
  - la fenêtre système (4-5 étoiles, une seconde après la feuille de note ; Apple et Google décident de l'afficher) ;
  - « Noter BreakEat » du profil, qui ouvre la fiche du store (adresses dans `fiche-store.ts`, pur, testé).

  Les notes de commande, elles, ne vont jamais aux stores.
- `lib/visuel-match.ts` — **fonction PURE** `afficheAMontrer` (29/11) : un match avec blason montre le blason, l'affiche ne sert qu'à ce qui n'en a pas. Testée.
- `lib/cadre-affiche.ts` — **fonction PURE** : le cadre d'une affiche à sa vraie forme (format Flaix 1200 × 630 par défaut). Testée.
- `lib/ordre-commandes.ts` — **fonction PURE** `plusRecentesDabord` : trie ensemble commandes BreakEat (`createdAt`) et Flaix (`passeeLe`), la plus récente en tête (BUG-2026-058). Testée.
- `screens/rewards-lieu.screen.tsx` — (05/12, 1.7.143) les Rewards d'un lieu : total de la saison (ou « Connecte-toi »), comment gagner, historique ; ouvert par la pastille « ⚡ Éclairs » de l'écran du lieu (`saison.screen.tsx`). `screens/mes-rewards.screen.tsx` — « Mes Éclairs », les lieux où le client en a ; ouvert par l'éclair à côté de l'avatar (`venue-discovery.screen.tsx`, montré seulement si un plan est ouvert : `montrerEclairDuProfil`). Formats : `lib/rewards.ts` (testé). API : `apiRewardsDuLieu`, `apiMesRewards`. **Étape 2 (06/12, 1.7.145)** : l'écran du lieu montre la frise (`avancementFrise`), les paliers en cartes de couleur (`iconeProduit`) et « Utiliser » (`apiUtiliserRecompense`) ; `screens/recompense.screen.tsx` — « Ta récompense » : QR code tournant (`components/qr-code.tsx`, `lib/qr.ts` avec `qrcode-generator`, dessiné en `react-native-svg`), relu toutes les 5 s (`apiRecompense`), « Annuler » (`apiAnnulerRecompense`).
- `components/avatar-client.tsx` — (05/12, 1.7.142) l'avatar du client : ses initiales sur un rond (blanc sur le bandeau de l'accueil, orange au profil), la silhouette s'il n'y a rien. Les initiales : `lib/initiales-client.ts` (testé).
- `components/sac-kraft.tsx` — le sac kraft flottant de « Aucune commande en cours » (1.7.132) ; l'éclair vient de `pastille-suivi.tsx` (`ECLAIR`).
- `components/suivi-etapes.tsx` — **le fil des étapes du ticket en cours** (reçu → flamme → coche, et le mot « Envoyée » / « Préparation » / « Prête ! »), animé, caché au lecteur d'écran ; utilisé par `CorpsTicket` d'`order-history.screen.tsx` (1.7.129).
- `components/relais-flaix.tsx` + `relais-flaix.native.tsx` — la page de commande Flaix **dans** l'app. Deux fichiers : `react-native-webview` ne rend pas sur le web, et l'export web sert les clients sans application. Le natif ne suit que les domaines de Flaix — **même liste que `backend/src/modules/events/lien-flaix.ts`, toute modification vaut pour les deux**. Commande payée reconnue → « Mes commandes » poussé par-dessus la page, une fois, app à l'écran et page ouverte (1.7.127, `components/__tests__/relais-flaix-renvoi.test.tsx`). Le reçu et « Fermer » de Flaix arrivent par `INTERCEPTION_PAGE_FLAIX` (`lib/suivi-commande-flaix.ts`), qui relaie les messages `order_created` / `closed` que la page s'adresse (1.7.128).
- `lib/navigation-flaix.ts` — **ce que la page de commande Flaix intégrée a le droit d'ouvrir** : Flaix toujours, le reste en HTTPS seulement, et l'adresse affichée dès qu'on a quitté Flaix (`hoteHorsFlaix`). Même liste de domaines que `backend/src/modules/events/lien-flaix.ts`. Testée.
- `lib/api/delai-lecture.ts` — délai de 15 s sur les LECTURES de l'app (jamais sur une écriture), gardé aussi quand l'écran passe son propre signal (30/11). Testé.
- `lib/api/reprise-lecture.ts` — (29-30/11) deux reprises d'une LECTURE perdue (erreur réseau, 502/503/504), jamais d'une écriture ; utilisé par `req`. Testé.
- `lib/derniere-requete.ts` — (30/11) seule la dernière recherche des lieux s'affiche ; la précédente est annulée. Testé.
- `lib/onglets-commandes.ts` — (30/11) les onglets « En cours » / « Récupérées » de « Mes commandes » ; (05/12, 1.7.140) `rangerLesCommandes` : tout trié par date de commande, puis en cours / terminées, sans mettre les annulées à part. Testé.
- `lib/notifications-par-date.ts` — **fonction PURE** : range les notifications en Aujourd'hui / Hier / Cette semaine (lundi compris) / Plus ancien, à l'heure locale, et donne l'heure à afficher sous chaque carte. Testée (16 tests).
- `lib/role-jeton.ts` — lit `globalRole` dans le jeton de connexion pour AFFICHER un outil réservé (jamais pour autoriser). Ne lève jamais.
- `lib/apercu-live-activity.ts` — l'aperçu de la Live Activity du super admin (Profil → Outils super admin) : une commande inventée, préfixe `apercu-`, rien n'est écrit côté serveur ; `live-activity-tracking.ts` écarte son jeton push.
- `lib/favoris.ts` — les lieux favoris, gardés sur l'appareil (clé `break_eat_favoris`). Un drapeau `favorisLus` empêche le premier rendu (liste vide) d'écraser le stockage.
- `lib/libelle-evenement.ts` — **fonction PURE** : le titre d'un événement, nom + adversaire quand l'adversaire n'est pas déjà dans le nom (comparaison sans accents). Testée.
- `components/vignette-evenement.tsx` — blason rond ou affiche portrait d'un événement ; partagée par le calendrier de saison et « À ne pas manquer ». **`AfficheEnGrand`** (27/11) : l'affiche ENTIÈRE, à la vraie forme du fichier (`Image.getSize`), sur toute la largeur. Employée dans la carte du match et dans les tuiles du calendrier — depuis 1.7.124 en petit : 88 points dans une tuile (la taille d'un blason), 44 à côté du titre de la carte. Le cadre se calcule dans `lib/cadre-affiche.ts` (pur, testé ; format Flaix 1200 × 630 par défaut).
- `lib/lieux-recents.ts` (1.7.112) — la copie locale des derniers lieux, montrée à l'ouverture ; `lib/demarrage-decale.ts` — les requêtes non urgentes du démarrage, décalées de 3 à 6 s.
- Consoles, `lib/sport-ligue.ts` (1.7.114) — `classerParSport` / `filtrerBlasons` : la bibliothèque des blasons rangée par sport puis par niveau (page `blasons` du back-office). Copie identique dans `apps/admin`.
- `lib/favoris.ts` (1.7.120) — favoris **par compte** (`lireFavoris(compte)`, `ecrireFavoris(liste, compte)`) ; rattache l'ancienne liste sans compte et les cœurs du visiteur au compte qui se connecte ; copie serveur seulement pour le compte connecté.
- `lib/garde-compte.ts` (1.7.119) — `useGardeCompte(compte, auChangement)` : la frontière de compte d'un écran (vidé avant l'affichage au changement de compte ; `estToujours(compteDeDépart)` avant chaque `setState` ou écriture). Utilisé par `venue-discovery` et `saison`. Testé par un vrai rendu React (`garde-compte.test.tsx`).
- **Copies par compte** (1.7.118) : `lieux-recents.ts`, `fiches-sur-telephone.ts` et `lieu-en-memoire.ts` prennent le compte (`user.id`, `null` sans compte) ; `store/auth.store.ts` les efface à la déconnexion et au changement de compte.
- `lib/fiches-sur-telephone.ts` (1.7.117) — les calendriers consultés gardés sur le téléphone (8 lieux, 12 h) : l'écran du lieu les affiche aussitôt à la réouverture de l'app, puis le serveur les remplace. `lib/demarrage-decale.ts` → `apresUnInstant` (0,3-1,5 s) pour préparer le lieu proche.
- `lib/lieu-en-memoire.ts` (1.7.113) — la fiche d'un lieu préparée au toucher, gardée 10 min, ses images préchargées : l'écran de la saison s'ouvre sans attendre.
- `lib/calendrier-saison.ts` — depuis 1.7.109, `enRangees` : le mois en rangées de deux, la carte du match choisi se glisse sous sa rangée (`saison.screen.tsx`). Depuis 1.7.124, `aPartirDuMoisCourant` : les mois passés ne s'affichent plus (sauf un événement encore ouvert). Depuis 1.7.132, `MOIS_PAR_PAGE` / `doitMontrerLaSuite` : l'écran du lieu construit deux mois, la suite au défilement.
- `lib/visuel-lieu.ts` — **fonction PURE** : quelle image montrer d'un lieu, et comment la cadrer. La PHOTO du lieu remplit le cadre (`cover`), le LOGO du club se centre sans rognage (`contain`), sinon l'initiale. L'ordre s'inverse sur une petite tuile. **Depuis le 30/11 (1.7.98)** : `cadrageDeLaPhoto(ratioImage, ratioCadre?)` — une photo aux proportions d'un logo (ou trop loin de celles du cadre) se montre entière ; les proportions sont lues par `lib/hooks/use-ratio-image.ts` (aussi utilisé par `components/image-du-lieu.tsx`). Couverte par `lib/__tests__/visuel-lieu.test.ts`.
- `lib/ouverture-lieu.ts` — **fonction PURE** : par où passe la commande d'un lieu (Flaix, événement, ou rien). Employée par la navigation ET par l'affichage, qui avaient divergé.
- `lib/use-etat-pastille.ts` — la tient à jour : chargement à l'ouverture, au retour au premier plan, après paiement ; sondage 10 s **seulement** tant qu'une commande est en cours. Relit aussi `/flaix/mes-suivis` (la flamme s'allume pour une commande Flaix).
- `components/feuille-clavier.tsx` — feuille du bas (coordonnées, note) : marge de la barre de navigation Android et `KeyboardAvoidingView` sur les deux plateformes (BUG-2026-050).
- `components/noter-commande.tsx` — la feuille de note, commune aux commandes BreakEat et Flaix (prop `envoyer`).
- `targets/live-activity/BreakEatLiveActivity.swift` — le widget (NATIF : une build pour le changer). Couleurs dans `Brand`, couleur par état dans `statusColor`, étape courte de la Dynamic Island dans `etapeCourte` ; une commande `flaix-` n'a pas « Je suis arrivé ».
- `lib/hooks/use-user-location.ts` — géolocalisation.
- `lib/hooks/use-deep-links.ts` — liens `breakeat://order/<id>` et `.../arrived`
  (la Live Activity parle à l'app). Le lien `split/<code>`, lui, passe par la
  configuration `linking` de `App.expo.tsx` : il doit résoudre depuis une
  **adresse web**, ce que le schéma `breakeat://` ne sait pas faire.
- `lib/config/env.ts` — variables d'environnement (dont `API_URL`).

## Apps web (Next.js)

- `apps/admin/` — le club gère son lieu, ses buvettes, ses événements, son apparence d'app, ses notifs. Tous les appels : `src/lib/api/admin-client.ts`. Le lieu s'édite dans `src/app/(admin)/organizations/[id]/page.tsx` (depuis 1.7.144, 06/12 : plus de case « fidélité » de la phase 20 ni de carte Branding — logo, couleur, sport, ligue et description ne s'y changent plus). Le menu : `src/lib/nav.ts` ; une entrée `enAvant` (Rewards) s'affiche pleine largeur et teintée sur la page de section `(admin)/section/[slug]/page.tsx`.
  - `(admin)/clients/page.tsx` — **Mes clients** : anonymes et connectés (qui ne se recoupent jamais), nouveaux, ont commandé, taux de conversion, fichier client + export CSV. `components/jour-par-jour.tsx` = le détail par jour de service, avec le jour le plus fréquenté en tête.
  - `(admin)/rewards/page.tsx` — (05/12, 1.7.143) **Rewards** : le plan du lieu du club (nom, barème en Éclairs par euro, Ouvrir / Fermer), clients et Éclairs de la saison ; depuis 1.7.145 (06/12), l'éditeur des paliers `components/editeur-paliers.tsx` (seuil, nom, couleur, produits, image `produit-rewards`, paliers types).
  - `(admin)/documentation/page.tsx` — dépôt et lecture des PDF du club (un iframe ne sachant pas poser d'en-tête, le fichier est lu puis remis au navigateur comme objet local, et l'adresse est révoquée).
  - `components/rapport-flaix.tsx` — le lien du rapport Flaix d'un match, sur la fiche de l'événement.
  - `lib/statut-evenement.ts` — **fonctions PURES** (27/11) :
    - les statuts en français (`libelleStatut`) ;
    - `etatCommandeFlaix` : l'état RÉEL d'un match Flaix (ouvert, bientôt, terminé, suspendu, annulé, lien manquant), avec les mêmes règles que `backend/src/common/helpers/fenetre-commande.ts`. Un match Flaix reste « brouillon » toute sa vie, et c'est normal (ADR-0009).

    Employées par la fiche, la liste et le tableau de bord. Testées.
  - `components/calendrier-flaix.tsx` — **« Calendrier Flaix — <lieu> »** en tête d'« Événements & configuration » (25/11, ADR-0018) : coller le lien Flaix, « Voir les événements » (aperçu sans écriture), activer ou couper la synchronisation. Les événements importés portent le badge « Flaix » ; sur leur fiche, nom, horaires et lien sont verrouillés (le serveur refuse aussi, `GERE_DANS_FLAIX`).
  - `(admin)/events/[id]/page.tsx` — **la fiche d'un événement**. Bouton **Renommer** dans l'en-tête. Sur un lieu Flaix (`venue.flaixEnabled`), elle ne montre QUE le bandeau, « Commande Flaix et affichage », le rapport Flaix, le statut, l'accès et le lieu : les réglages Break Eat (statistiques, fournisseurs, produits, points de retrait, créneaux, QR, branding, poste opérateur) sont masqués exprès.
- `apps/backoffice/` — **Avis clients** (27/11) :
  - `components/tous-les-avis.tsx` : tous les avis de la plateforme (`GET /backoffice/avis`), avec des filtres et les « Nouveau » ;
  - `lib/avis.ts` (pur, testé) : les filtres et le souvenir de la dernière visite ;
  - la carte « Avis clients » du tableau de bord en donne le nombre.
- `apps/backoffice/` — super-admin : création de clubs, utilisateurs, groupes, notifications programmées, **purge des commandes de démonstration** (`components/purge-demo.tsx`, encart visible seulement s'il en reste). Appels : `src/lib/api/backoffice-client.ts`.
- `apps/operator/` — écran buvette temps réel (Kanban des commandes). Appels + Socket.IO. `MissingItemsPanel.tsx` (signaler un produit manquant) et `ProduitsHsBar.tsx` (remettre en vente ce qui est hors carte). `app/r/page.tsx` (06/12, 1.7.145) : la récompense Rewards scannée (`/r?u=…&t=…&s=…`) ou tapée (code de secours), « Remettre » / « Refuser » ; appels `lireRecompense`, `remettreRecompense`, `refuserRecompense`, `messageDErreur` dans `lib/api/orders-client.ts`.
- Les trois partagent `packages/brand` (orange de marque **`#FD4000`** depuis le 18/09/2026, logo).

**À savoir sur les apps web :**
- **`NEXT_PUBLIC_API_URL` est gravée dans chaque `vercel.json`.** Elle est inlinée à la compilation : absente ce jour-là, le repli `localhost` part en production et l'app appelle la machine du visiteur. Un filet console le signale.
- **La TVA se saisit à DEUX endroits** : le wizard (colonne TVA du tableau produits) et la fiche buvette (pastille colorée cliquable sur chaque produit). `apps/admin/src/lib/tva.ts` reflète `backend/src/common/helpers/tva.ts` — **toute modification vaut pour les deux**. Une carte saisie avant le 01/09/2026 est entièrement à 10 %, bières comprises : elle se corrige par les pastilles.
- **Le poste opérateur ne choisit PAS sa buvette.** Elle vient du compte
  (`membership.supplierId`, rattaché dans le back-office → Équipe), et le serveur
  l'impose : la réponse du tableau porte la buvette réellement appliquée, et
  l'écran s'aligne dessus. Le sélecteur a existé — il permettait d'afficher un
  comptoir et d'en recevoir un autre. Ne pas le réintroduire.
- **`alertes-liens.ts` et `components/liens-commande-flaix.tsx` existent en DOUBLE** — `apps/admin` et `apps/backoffice`. Les deux consoles saisissent les mêmes liens Flaix, sur les mêmes routes : un avertissement qui n'apparaîtrait que d'un côté ferait croire qu'il n'y a rien à signaler. **Toute correction vaut pour les deux**, tests compris. Seule différence voulue : la copie admin a la prop `portee` (`'saison'` par défaut ; `'evenement'` sur la fiche d'un match, qui montre l'événement même terminé).
- **`src/lib/coords.ts` existe en DOUBLE** — `apps/admin` et `apps/backoffice`. Pas de paquet d'utilitaires partagé dans le monorepo. Il convertit DMS ↔ décimal et répartit une paire collée. **Toute correction vaut pour les deux fichiers.**
- **Remise à zéro et suppressions** vivent dans le back-office : `organizations/[id]/page.tsx` (vider un club) et `users/page.tsx` (supprimer un compte). Voir `REPRISE.md` pour ce qui est conservé.
- **Le lieu s'édite depuis TROIS écrans** — back-office, page Organisation du dashboard manager, et wizard. Trois occasions de diverger : à resserrer.
- ⚠️ **Wizard (`admin/.../wizard`) et `demo-setup` ne sont PAS idempotents** : ils recréent événement, buvettes, comptoirs, catégories et produits à chaque passage. Relancer empile des doublons et donne l'illusion que « rien ne s'enregistre ».

## Tests — où ils sont, et ce qu'ils couvrent

- `backend/src/**/*.spec.ts` — **79 fichiers, ~1 050 cas** (recomptés le 17/11/2026 ; doublures), lancés par la CI.
- `backend/test/integration/*.int-spec.ts` — **25 fichiers, ~200 cas** sur une **vraie base**
  Postgres construite par `prisma migrate deploy` : c'est le seul endroit où les
  règles de suppression, les contraintes `CHECK` et les index uniques sont
  vérifiés. Lancés par la **CI** (job `integration` : Postgres 16 + migrations de production) et à la main depuis `backend/` avec `DATABASE_URL_TEST`
  (voir `brain/ENGINEERING_MANUAL.md`, phase 34).
- `backend/scripts/api-essai-local.js` — lance l'API compilée contre cette base
  d'essai, services extérieurs neutralisés, pour voir les écrans réagir.
- `apps/mobile/src/**/__tests__/*.test.ts` — 13 fichiers, ~120 cas (logique pure : suivi, créneaux, saison, téléphone…). **Jest mobile marche
  depuis le 21/09/2026** : le préréglage React Native ne tournait pas sous pnpm,
  `transformIgnorePatterns` laisse désormais Babel transformer les modules de
  `.pnpm`. Seule la logique PURE y est testée (`lib/suivi-commande.ts`) — pas
  de rendu d'écran.
- Consoles : `apps/admin` (2 fichiers, ~25 cas), `apps/operator` (3 fichiers, ~30 cas), `apps/backoffice` (1 fichier, 12 cas) — session, renouvellement, numéro au comptoir, transitions. Pas de test d'écran.

## Un parcours de bout en bout (exemple : passer commande)

1. Mobile — `venue-discovery` : le client cherche/choisit un lieu (`apiSearchVenues` → `GET /public/venues`).
2. Mobile — parcours : catalogue (`supplier-catalog`) → panier (`cart.store`) → créneau ou « Au plus vite » (`slot-selector`) → `checkout` (`apiCreateCart`, `apiRemplacerArticles`, `apiChoisirCreneau`, `apiCheckout`, feuille de paiement Stripe native).
3. Backend — le webhook Stripe `payment_intent.succeeded` crée la commande (`orders`) ; « prête » prévient le client (Live Activity, sinon notification).
4. Operator — le board reçoit la commande en temps réel (`realtime`), la buvette prépare, passe « prête ».
5. Mobile — `order-confirmation` / `order-tracking` : le client voit « prête » + le **plan des buvettes** pour aller récupérer.

## Où sont les décisions et l'historique

- **Pourquoi c'est comme ça** : `brain/ARCHITECTURE.md`, entrées `brain/TASK_SUMMARY.md` (section « Décisions »).
- **Ce qui a changé et quand** : `CHANGELOG.md` (racine).
- **Audits qualité** : `brain/audits/` (rapports Codex par phase).
- **État courant + pièges** : `REPRISE.md` (racine).
