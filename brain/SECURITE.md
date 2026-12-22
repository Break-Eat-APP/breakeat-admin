# Sécurité — ce qui est en place, vérifié dans le code, et ce qui reste

> Ouvert le 11/11/2026 (gouvernance, étape 4) ; **mis à jour le 17/11/2026**
> (test croisé entre organisations, invitations, créneaux, transport,
> paiement en mode test). Chaque contrôle « en place » a
> été **vérifié dans le code** à cette date, avec le fichier qui l'applique.
> Un contrôle qu'on ne peut pas constater depuis le dépôt est marqué
> **À VÉRIFIER**. L'historique des chantiers sécurité : `REPRISE.md`
> (« SÉCURITÉ — fait le 18/09 »), `brain/ENGINEERING_MANUAL.md` (phase 42),
> les audits de `brain/audits/`.

## Les règles

- **Aucun secret** dans le code, Git, l'app, les journaux, une conversation.
  Variables d'environnement seulement ; chacune documentée **sans valeur**
  dans un `.env.example` (`.env.example`, `backend/.env.example`,
  `apps/mobile/.env.example`). Un secret exposé se **remplace** aussitôt.
- **Le dépôt est public** (décision de le passer en privé reportée le 11/11,
  REPRISE point 4) : raison de plus pour qu'aucun document ne contienne
  d'identifiant, de mot de passe, de clé — y compris de développement.
- **Les droits se vérifient côté serveur.** Masquer un bouton ne protège rien.
- Une **clé d'échange avec Flaix** passe par un canal sûr, jamais par e-mail
  en clair (cahier des charges Flaix, sections D et E).

## En place

| Contrôle | Comment | Où |
|---|---|---|
| Transport | **HTTPS seul** : les builds de l'app pointent `https://…/api/v1` (`apps/mobile/eas.json`) ; le serveur **redirige le HTTP** (301, constaté le 17/11/2026). Seule exception : l'adresse du poste de développement, dans les builds de développement | `apps/mobile/src/lib/config/env.ts`, Railway |
| Mots de passe | **argon2** | `modules/auth`, `modules/organizations`, `modules/bootstrap` |
| Sessions | Jeton d'accès court + **jeton de renouvellement haché en base, avec rotation** (un jeton déjà utilisé est refusé **60 s après** sa rotation — délai de grâce pour une réponse perdue sur un réseau de stade, ADR-0020, 04/12/2026) | `modules/auth/auth.service.ts`, modèle `RefreshToken` |
| Connexion Apple / Google | Jetons d'identité vérifiés par les clés publiques du fournisseur | `modules/auth/social-identity.service.ts` |
| Rôles | Rôles d'organisation (`OrganizationMember`) ; le **super admin** relu **en base** à chaque contrôle, jamais pris du seul jeton | `common/guards/roles.guard.ts`, contrôleurs `orders`, `flaix`, `backoffice` |
| Isolation du temps réel | Un client ne rejoint que les salons de son organisation / événement / buvette | `modules/realtime/` (`acces-salons.spec.ts`, `isolation-buvettes.spec.ts`) |
| Entrées | Validation stricte : propriétés inconnues **refusées** (`whitelist`, `forbidNonWhitelisted`) | `backend/src/main.ts` |
| Limitation de débit | Deux compteurs : large **par IP** (un stade partage une IP, réglable sans redéployer par `LIMITE_IP_PAR_MINUTE`) ; serré **par adresse e-mail** sur l'authentification (8 essais / 15 min). Partagés par Redis si `REDIS_URL` est posée, sinon en mémoire, resserrés | `common/securite/limitation.ts`, `limitation-redis.ts` |
| En-têtes | `helmet`, politique de contenu écrite à la main ; `trust proxy` | `common/securite/entetes.ts` |
| CORS | Liste fermée d'origines, la même pour l'API et le WebSocket | `common/helpers/origines-cors.ts` |
| Webhooks Stripe | Signature vérifiée (`constructEvent`) | `modules/payments/stripe.service.ts` |
| Appels vers Flaix (30/11) | Délai de 5 s par appel, **50 appels simultanés au plus par instance** (`flaix/limiteur.ts`), file d'attente bornée (500, 5 s) avec refus immédiat au-delà, une lecture en vol par compte : un pic de clients ne se transforme ni en rafale illimitée vers Flaix, ni en mémoire qui gonfle (hors plafond : l'import des matchs, une lecture par lieu toutes les 10 min) | `modules/flaix/` |
| Suivis Flaix d'un client (15/12) | L'avance « prête en avance » (`preteLe`, `avanceMinutes`) n'est lue que dans les suivis du client connecté (`userId` du jeton) ; le journal de la notification cite le numéro, le lieu et le point de retrait, jamais le jeton Flaix ni l'e-mail | `flaix/flaix.controller.ts` (`avecAvance`), `surveillance-commandes-flaix.service.ts` |
| Webhooks Flaix | HMAC-SHA256 du corps brut, comparaison à temps constant, anti-rejeu (5 min), idempotence par `eventId`, journal | `modules/live-activity/flaix-webhook.service.ts` |
| Liens Flaix | Seuls les domaines Flaix autorisés, en HTTPS, sans identifiants dans l'adresse | `modules/events/lien-flaix.ts` |
| Reçu partagé | Lien signé, à durée limitée (15 min), qui n'ouvre que ce reçu | `modules/orders/orders.controller.ts` (`recu/lien`) |
| Profil facultatif (06/12, 1.7.148) | Avatar, genre, année de naissance (pas la date) : facultatifs, effacés avec le compte, absents des écrans des clubs ; un avatar à débloquer est refusé par le serveur tant qu'il n'est pas gagné — les exploits sont recalculés en base au moment du choix (1.7.151, ADR-0022), pas lus dans l'app ; année bornée (1900 → année en cours) et contrôlée en base | `modules/auth/avatars.ts`, `auth.service.ts`, migration `20261206b_profil_avatar_genre_age` |
| Erreurs | Muettes en production, avec une référence à retrouver dans les journaux | filtre d'exceptions du backend |
| Fiche d'un lieu partagée (01/12, 1.7.116) | Même règle que la liste : aucune donnée personnelle, lien Flaix nu ; l'accès aux événements privés est dans la clé du cache. Un retrait de groupe reste visible 15 s au plus (affichage seul) | `modules/venues/public-venues.controller.ts` (`cacheFiches`, `cacheAcces`) |
| Bon envoyé à un proche (22/12, 1.7.180, ADR-0032) | Lien donné SEULEMENT au client de la commande (BreakEat : la sienne ; Flaix : dans SA liste lue par l'e-mail du compte), commande en cours. Code de 12 caractères tirés au hasard (~70 bits), jamais journalisé. La page publique (`GET /public/bons/:code`) ne reçoit ni nom, ni e-mail, ni téléphone, ni prix, ni reçu (test d'intégration champ par champ) ; fermée 2 h après la remise, 12 h après la commande ; limitation de débit commune ; `Cache-Control: private, no-store` (1.7.181). |
| Lieux d'essai (22/12, 1.7.184) | Le réglage qui fait sortir un lieu des chiffres ne se pose qu'au back-office : routes sous `/backoffice` (`RolesGuard`, SUPER_ADMIN relu en base) ; la route des lieux d'un club ne le rend pas ; chaque changement est journalisé (lieu, date) | `backoffice.controller.ts`, ADR-0033 |
| Aperçu d'un lien de bon (22/12, 1.7.183) | La fonction Vercel ne montre que ce que la page publique montre déjà (numéro, lieu, point de retrait), jamais l'état ni un prix ; `private, no-store` ; aucun journal du code | `apps/mobile/api/apercu-bon.js` |
| Avis entre clubs (22/12, 1.7.182) | Un avis Flaix se range chez un club par la règle des ventes (`chargerRattachement`) : un match ou un lieu Flaix porté par deux de nos lieux ne range l'avis chez AUCUN club. Test d'intégration de collision | `flaix/ventes-flaix.ts`, `stats/stats.service.ts` |
| Codes et jetons dans les chemins (22/12, 1.7.181) | Sur une erreur 500, le filtre d'exceptions écrit le chemin SANS le code du bon, le jeton Flaix, le code d'une addition, d'une carte VOLT ou d'un parrainage, et sans chaîne de requête (`cheminSansSecret`). Le journal d'accès de l'hébergeur, lui, garde les chemins | `common/helpers/chemin-sans-secret.ts` | `modules/bons/` |
| Lien de commande Flaix (18/12, 1.7.175, ADR-0031) | Rendu SEULEMENT à un client connecté, et seulement s'il porte l'e-mail du compte : 401 sinon. Vérifié au serveur ; l'app ne fait qu'éviter l'aller-retour | `modules/venues/public-venues.controller.ts` (`destinationDeCommande`) |
| Liste des lieux partagée (01/12) | Préparée une fois pour tous : elle ne contient AUCUNE donnée personnelle (lien Flaix nu) ; l'identité n'est mise que sur la route de commande, pour le client connecté. Clé de partage incluant les accès privés (groupes) : un événement réservé ne fuit pas | `modules/venues/public-venues.controller.ts` |
| Blasons en miniature (01/12) | Le serveur n'éprouve que des adresses `https://upload.wikimedia.org` de forme connue (aucune adresse fournie par un client n'est appelée ailleurs) : une requête `HEAD`, 5 s au plus, 2 000 adresses au plus, nom d'agent générique sans donnée personnelle | `common/helpers/image-legere.ts` |
| Chiffre d'affaires historique (01/12) | Les totaux de l'ancienne plateforme vivent dans des variables Railway, pas dans le dépôt public ; affichés au seul super admin | `modules/backoffice/historique-ventes.ts` |
| Contrôle du stockage (01/12, 1.7.107-1.7.110) | `/ready` → `stockageImages` ne rend que des booléens et les NOMS des variables manquantes, jamais leurs valeurs ; le fichier de diagnostic ne contient qu'une date | `modules/images/etat-stockage.ts` |
| Copies locales de l'app (01/12, 1.7.118) | La liste et les fiches de lieux gardées sur le téléphone (et en mémoire) sont rangées **par compte** et **effacées à la déconnexion** et au changement de compte : elles peuvent contenir des événements privés de groupe. Jamais lues pour un autre compte | `apps/mobile/src/lib/lieux-recents.ts`, `fiches-sur-telephone.ts`, `lieu-en-memoire.ts`, `store/auth.store.ts` |
| Frontière de compte à l'écran (01/12, 1.7.119) | Au changement de compte, l'accueil et le calendrier se vident avant l'affichage ; une réponse lancée sous l'ancien compte n'est ni affichée ni écrite ; une écriture de copie en cours pendant la déconnexion ne recrée rien | `apps/mobile/src/lib/garde-compte.ts`, écrans `venue-discovery` et `saison` |
| Favoris par compte (01/12, 1.7.120) | Chaque compte a ses favoris sur le téléphone ; aucun autre compte ne les lit ; la copie serveur ne part que pour le compte connecté | `apps/mobile/src/lib/favoris.ts` |
| Routes publiques qui reconnaissent un client (04/12, 1.7.121) | `OptionalJwtAuthGuard` : sans jeton → anonyme ; jeton présent mais refusé (expiré, faux) → **401** (avant : anonyme silencieux, qui envoyait le client chez Flaix sans identité — BUG-2026-079) | `common/guards/optional-jwt-auth.guard.ts` |
| Images déposées (30/11) | Gestionnaire du club ou super admin (rôle relu en base) **vérifié par un garde AVANT la lecture du fichier**, **30 dépôts / 10 min par compte**, **5 Mo** au plus (intercepteur et service), image reconnue par sa **structure entière** (JPEG : segments, en-tête de balayage et marque de fin ; PNG : CRC de chaque bloc ; WebP : taille RIFF et de chaque bloc) (1.7.106-1.7.108), 2 000 px (photo) et 1 024 px (logo) au plus, jamais ouverte par `sharp`/libvips (failles connues) ; recadrée et redessinée dans la console (métadonnées et GPS ôtés) ; clés du compartiment en variables Railway seulement | `modules/images/`, ADR-0019 |
| Documents des clubs | PDF seulement, **10 Mo** au plus, borne posée dans l'intercepteur | `modules/documents/` |
| Isolation entre organisations | **Revue route par route le 16/11/2026** (~220 routes) : ressources relues avec l'organisation ou rattachées par leur parent. Deux défauts corrigés (BUG-2026-017, 018). Détail : `brain/taches/2026-11-16-test-croise-organisations.md` | services, `common/helpers/require-org-access.ts` |
| Rewards (05/12/2026) | Le client ne crédite rien : les Éclairs viennent du total TTC lu chez Flaix et de la remise marquée par l'opérateur Flaix ; une commande ne crédite qu'une fois (clé = le jeton). Le plan d'un lieu ne se règle que par un gérant du club (`ORG_ADMIN`, `MANAGER` ; super admin relu en base), lieu relu avec l'organisation ; un client ne lit que SES Éclairs ; le jeton du suivi n'est ni rendu ni journalisé | `modules/rewards/`, ADR-0021 |
| Version de l'app (07/12/2026, 1.7.155) | `GET /app/version` est **public** (l'app le lit avant la connexion) : il ne rend que la décision, les deux versions et le message, rien de personnel ; décision mise en cache 30 s (un stade qui s'ouvre ne martèle pas la base). Le réglage : `PUT /backoffice/version-app`, **SUPER_ADMIN** (JWT + `RolesGuard`), corps validé (`validerReglage`). Une valeur abîmée ne bloque personne | `modules/version-app/` |
| Fête des Éclairs (07/12/2026, 1.7.153) | Aucune route nouvelle : l'app relit `GET /rewards/me` (ses propres soldes, authentifié). Sur le téléphone, seuls des soldes par lieu, sous une clé par compte (`volt_soldes_vus:<id>`) ; rien de sensible ; perdus sans conséquence (le premier gain suivant se fête quand même) | `apps/mobile/src/lib/gains-eclairs.ts`, ADR-0024 |
| Téléphone du comptoir (16/12/2026, 1.7.171, ADR-0030) | Pas de compte : un téléphone est autorisé par le QR de la console (code neuf, **30 min**, seule l'empreinte SHA-256 est gardée ; masquer le QR l'annule). Il reçoit un jeton aléatoire (32 octets) dont le serveur ne garde que l'empreinte ; envoyé dans l'en-tête `X-Comptoir` (pas de cookie). Un jeton inconnu ou retiré → 401, le téléphone l'oublie. Le téléphone ne voit et ne décompte que dans SON lieu (produit, récompense, carte relus pour ce lieu). **Décompter exige la preuve tournante** de la carte (HMAC, secret propre au client, `users.carte_secret`, 5 min au plus) : une capture, une carte prêtée ou un code tapé ne décomptent pas. Un double toucher ne décompte qu'une fois (`cle_comptoir` unique, sous verrou du portefeuille). Le club voit et retire ses téléphones (droits `lieuDuClub`). Risque restant : un téléphone perdu agit jusqu'à son retrait. | `rewards/comptoir.service.ts`, `regles-recompenses.ts`, `apps/operator/src/lib/api/comptoir-client.ts` |
| Carte VOLT (06/12/2026, 1.7.152) | La carte (code de 9 caractères, ≈ 2,6 × 10¹³ combinaisons, QR permanent) **n'ouvre rien en écriture** : lecture seule. Seule une opératrice d'un club (`ORG_ADMIN`, `MANAGER`, `OPERATOR` ; super admin relu en base) la lit, et ne voit que les lieux de SES clubs : prénom, avatar, Éclairs, ce qu'il peut prendre ; ni nom, ni e-mail, ni téléphone. Code invalide → 400, inconnu → 404. Un blason ne se gagne qu'au serveur (crédits en base). Code libéré à la suppression du compte | `modules/rewards/recompenses.service.ts` (`lireCarte`), ADR-0023 |
| Rewards, remise défaite (16/12/2026, 1.7.172, audit Codex) | Une remise défaite dans Flaix reprend ses Éclairs même déjà dépensés : le solde peut devenir une dette, compensée par les gains suivants (ADR-0021 révisée). Pas de plancher à 0 : une remise faite par erreur ou défaite exprès ne rend pas d'Éclairs gratuits. Le disponible n'est jamais négatif, rien ne se dépense tant que la dette court. | `rewards.service.ts` (`basculer`), `recompenses.service.ts`, `comptoir.service.ts` |
| Rewards, dépense (06/12/2026, 1.7.145) | Le client ne débite rien : « Utiliser » met de côté ; seule une opératrice DU club du lieu (`ORG_ADMIN`, `MANAGER`, `OPERATOR` ; super admin relu en base) remet, et le débit est conditionnel (une fois, même appuyé deux fois). QR code tournant : HMAC-SHA256 d'un secret propre à chaque récompense (jamais rendu, ni journalisé), fenêtres de 30 s, 4 passées acceptées, comparaison à temps constant — une capture d'écran ne vaut que 2 minutes. Code de secours (6 caractères, ≈ 887 millions de combinaisons) cherché seulement dans les clubs de l'opératrice, parmi les récompenses en cours. L'opératrice ne voit que le prénom du client | `modules/rewards/recompenses.service.ts`, ADR-0021 |
| VOLT CLUB, app (08/12/2026, 1.7.161) | L'app ne décide rien : cartes, avancement et prix viennent du serveur. Elle garde sur le téléphone, par lieu, les seuls identifiants des cartes à révéler ; l'écran ne révèle que les cartes que le serveur dit gagnées par le compte connecté (un autre compte sur le même téléphone ne voit rien qui ne soit à lui). La revente demande une confirmation, puis le serveur la refait vérifier (une fois, plan ouvert, prix > 0). |
| VOLT CLUB (08/12/2026, 1.7.159, ADR-0027) | Le client ne gagne aucune carte seul : l'album se calcule au serveur sur ses commandes Flaix **créditées** ; son identité vient du jeton. La revente est conditionnelle (une fois), exige le plan ouvert et un prix > 0 fixé par le club. La console du club (`ORG_ADMIN`, `MANAGER` ; super admin relu en base) ne touche qu'aux cartes et défis de SES lieux (lieu relu avec l'organisation, carte relue avec le lieu) ; une carte d'un autre lieu est refusée dans un défi. Images en https (DTO et contrainte en base). Photo du joueur (1.7.160) : dépôt `joueur-volt`, mêmes droits que les autres images du club ; l'usage est contrôlé sur une liste fermée (un usage hérité comme « constructor » est refusé). | `modules/rewards/volt-club.service.ts`, `modules/images/images.service.ts`, `volt-club.int-spec.ts` |
| Images du club VOLT CLUB (15/12/2026, 1.7.168, ADR-0029) | Le fond de la collection et l'image d'un défi : adresses **https** seulement (DTO, règle `erreurDefis`, console) — un `javascript:` ou un `http:` est refusé sans rien remplacer ; `PUT …/volt-club/fond` passe par `lieuDuClub` comme le reste de la console VOLT CLUB (le gérant d'un autre club est refusé, testé) | `rewards/volt-club.service.ts`, `dto/volt-club.dto.ts`, `regles-volt-club.ts` |
| Invitations | Un club n'ajoute plus un compte existant d'office : **invitation à accepter** (14 jours), aucun droit avant acceptation ; réinitialisation de mot de passe limitée aux comptes créés par le club (16/11/2026) | `modules/organizations/organizations.service.ts` |
| Créneaux | Le **comptoir** ne rattache une commande qu'à un créneau du **même événement et de la même buvette** (BUG-2026-018) ; le **client** ne choisit qu'un créneau **ouvert et non terminé** (BUG-2026-020) | `common/helpers/retrait-compatible.ts`, `orders.service.ts`, `cart.service.ts` |
| Poste épinglé à une buvette | Lecture (tableau ET `GET /orders/event/:id/active`, BUG-2026-034) et écriture limitées à SA buvette ; le serveur impose l'épinglage, quel que soit le paramètre envoyé | `orders/orders.controller.ts` |
| Comptoirs de retrait | Le comptoir choisi doit être du même lieu, et de l'événement / de la buvette s'il y est rattaché | `common/helpers/retrait-compatible.ts` |
| Traçabilité | Chaque transition de commande dans `OrderAuditTrail` | `modules/orders/orders.service.ts` |
| Dépendances | Versions verrouillées (`pnpm-lock.yaml`), installation `--frozen-lockfile` en CI | `.github/workflows/ci.yml` |
| Failles connues | `pnpm audit` des dépendances de production chaque lundi et à chaque changement du verrouillage ; **rouge** si faille élevée ou critique (aucune mise à jour automatique) (contrôle inopérant du 12/11 au 21/12, réparé en 1.7.178, BUG-2026-097 : ne jamais y remettre `--ignore`). Versions corrigées FORCÉES dans `pnpm-workspace.yaml` (`overrides`, dont `effect` ≥ 3.22.1 le 29/11, `engine.io` ≥ 6.6.13 et `ws` 8 ≥ 8.23.0 le 21/12, 1.7.176). Les 4 avis ignorés y sont justifiés, avec décideur et **réexamen au plus tard le 01/03/2027** (30/11) | `.github/workflows/audit-dependances.yml` (11/11/2026), `pnpm-workspace.yaml` |
| Consoles Next.js | **15.5.29** (dashboard, back-office, opérateur) depuis le 29/11 : trois avis modérés corrigés | `apps/*/package.json` |
| Mot de passe oublié | **En service** (envoi de courriels configuré, `/auth/password-reset/available` = vrai) : dans l'app, et depuis le 29/11 dans le **dashboard** et le **back-office** (`/mot-de-passe-oublie`). Code à 6 chiffres, haché, 15 min, 5 essais, réponse identique que le compte existe ou non, toutes les sessions fermées à la fin | `modules/auth/password-reset.service.ts`, `apps/*/src/app/mot-de-passe-oublie` |
| Démarrage | Un démarrage raté (base injoignable…) **arrête** le serveur en code 1 au lieu de le laisser vivant sans écouter (29/11) | `common/helpers/demarrage.ts`, `main.ts` |

## À faire

| Quoi | Pourquoi | Priorité |
|---|---|---|
| **Confirmation d'adresse e-mail** | N'importe qui peut créer un compte avec l'adresse d'un autre ; la réinscription après archivage repose sur l'adresse | P2 (demandé le 18/09) |
| **Verrouillage temporaire après échecs de connexion**, avec un message clair | La limitation freine déjà (8 / 15 min) ; un verrouillage explicite va plus loin | P3 (demandé le 18/09) |
| ~~Mot de passe oublié~~ | ✅ En service dans l'app et, depuis le 29/11, dans les consoles (voir « En place ») | — |
| **Alertes Dependabot de GitHub** (un clic : Settings → Code security → Dependabot alerts) | En plus de l'audit hebdomadaire, alerte par e-mail | P3 — à activer par Rémi |
| **Dépôt privé** | Code et documents internes lisibles par tous | Décision de Rémi, reportée (voir REPRISE) |
| ~~Isolation entre organisations — test croisé systématique~~ | ✅ **Fait le 16/11/2026** à la lecture du code, route par route (voir « En place ») | — |
| **Test d'intégration croisé en CI** (deux clubs, chaque route, sur base réelle) | La revue du 16/11 est faite à la main ; un test garderait la règle | P3 |
| **Passage de Stripe en production** | La production encaisse en **mode test** (voulu pour la vérification des stores, ADR-0012). Les clés live (`sk_live_…`, clé publiable live, secret du webhook live) sont posées **par Rémi** sur Railway, jamais dans le dépôt ni dans une conversation ; les clés de test sont ensuite retirées | P1 — avant toute publication sur les stores |

## À VÉRIFIER (hors du dépôt)

- **Stripe** : mode test ou live, et le webhook pointé vers la production
  (Stripe → Développeurs → Webhooks → « Tentatives récentes »).
- **Sentry** est-il configuré en production (`SENTRY_DSN_BACKEND`,
  `SENTRY_DSN_MOBILE`) ? Railway → Variables ; Expo → Secrets.
- **Redis** en production (`REDIS_URL`) : sans lui, la limitation est par
  instance et le temps réel ne traverse pas plusieurs instances.
- Les **anciens secrets GitHub** Vercel (`VERCEL_TOKEN`…) ne servent plus
  depuis le 26/10 : à retirer.

- **Clé API Flaix** (05/12/2026, INC-2026-005) : exposée dans un extrait transmis pour un audit — à REMPLACER chez Flaix puis dans Railway.

## Si un secret fuit

1. Le **remplacer** aussitôt chez le fournisseur (Stripe, Railway, Apple,
   Google, Expo, Flaix) et dans les variables d'environnement.
2. Redéployer ce qui l'utilise ; vérifier `/health`.
3. Une ligne `INC-…` dans `brain/BUGS_ET_INCIDENTS.md`.
4. Ne pas réécrire l'historique Git pour l'effacer : il a déjà pu être lu.
   C'est le remplacement qui protège.
