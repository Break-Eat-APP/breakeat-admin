# CHANGELOG — BREAK EAT

Chaque entrée correspond à une session de travail ou une phase.
Format : fichiers créés (`+`), modifiés (`~`), supprimés (`-`).

---

## [1.7.187] — 2026-12-23 — Les nouveaux avis, dans la console de chaque club

- **Pourquoi** : Rémi, « une icône de notification sur les avis clients pour chaque lieu, sur leur dashboard à eux… et la section avis client dans le menu de gauche, avec la notif qui s'éclaire directement ».
- **Console** (`+ lib/avis-nouveaux.ts`, `+ components/pastille-avis.tsx`, `~ (admin)/layout.tsx`, `~ (admin)/dashboard/page.tsx`, `~ (admin)/avis/page.tsx`) : « Avis clients » devient une entrée directe du menu (sous « Pilotage », seule exception à la règle « le menu ne liste que des sections » du 17/10), avec une pastille rouge du nombre d'avis arrivés depuis la dernière visite ; bandeau « N nouveaux avis clients — Voir les avis » en tête du tableau de bord. Ouvrir la page des avis éteint les deux. Souvenir dans le navigateur, **par lieu** (le super admin passe d'un lieu à l'autre) ; un club qui n'a jamais ouvert ses avis les voit tous comme nouveaux (voulu, différent du back-office). Relu toutes les 2 min ; même route que la page (`GET /organizations/:orgId/avis`, 100 derniers).
- **Tests** : `avis-nouveaux.spec.ts` (5), typage et lint de la console. Captures sur une console locale avec un faux serveur (données fictives) : allumé, page ouverte, éteint — montrées à Rémi, accord le 23/12.
- **Déploiement** : console par `main` (Vercel). Rien sur le serveur ni les téléphones.

---

## [1.7.186] — 2026-12-22 — « Clients » au back-office : seulement les vrais clients actifs

- **Pourquoi** : Rémi, « compte seulement les vrais clients actifs, sans le personnel, sans les admins, ni les comptes archivés ; les clients qui commandent ou qui ont inscrit un compte sur l'application depuis la mise en ligne sur les stores ». La case « Comptes clients » comptait tous les comptes de la base (`user.count()`).
- **Règle métier** : un client = rôle client, compte actif, non archivé, membre d'aucun club, ET inscrit depuis le 21/11/2026 (1.1.3 publiée sur Google Play ; App Store le 23/11) OU ayant commandé depuis (BreakEat ou Flaix). `+ backend/src/modules/backoffice/clients-reels.ts` (`perimetreClientsReels`, `MISE_EN_LIGNE_STORES`).
- **Serveur** : `getGlobalKpis` rend `clientsCount` à côté de `accountsCount` (le total des comptes reste pour la carte « Utilisateurs »).
- **Back-office** : « Vue d'ensemble » → la case devient **« Clients »**, avec « actifs · inscrits ou ayant commandé depuis les stores (21/11/2026) ».
- **Aussi** : les vrais totaux de l'ancienne plateforme ne sont plus écrits dans `backoffice.service.spec.ts` (dépôt public) : valeurs fictives dans le test ; le tableau de bord lit toujours les vraies valeurs sur Railway (`21cc326`).
- **Tests** : `clients-reels.spec.ts` (3) + `backoffice.service.spec.ts` (50) ; intégration `suivi-commandes-flaix.int-spec.ts` (24, qui appelle `getGlobalKpis` sur PostgreSQL, base vierge) ; typage serveur (`pnpm run typecheck`) et back-office, lint. Pas de capture (le tableau de bord ne s'affiche pas avec les données d'essai locales) ; accord de Rémi sur description.
- **Déploiement** : serveur (Railway) et back-office (Vercel) par `main`. Rien sur les téléphones.

---

## [1.7.185] — 2026-12-22 — Une pastille « nouveaux avis » dans le menu du back-office

- **Pourquoi** : Rémi, « une petite alerte qu'on m'a laissé un avis client, ça me le fait penser ».
- **Back-office** (`+ components/pastille-avis.tsx`, `~ lib/avis.ts`, `~ (backoffice)/layout.tsx`) : à côté de « Avis clients », une pastille rouge compte les avis arrivés depuis la dernière visite de la page — les mêmes que la page marque « Nouveau ». Relue toutes les 2 minutes et au retour sur l'onglet ; disparaît à l'ouverture de la page ; « 99+ » au-delà. Le souvenir de la visite reste dans le navigateur (un autre navigateur repart de zéro).
- **Tests** : back-office `avis.spec.ts` (10, dont la pastille), typage, lint ; captures montrées à Rémi (22/12, données fictives).
- **Déploiement** : back-office par `main` (Vercel). Rien sur le serveur ni les téléphones. **En ligne** (`0c7a441`, CI verte, Vercel, 22/12).

---

## [1.7.184] — 2026-12-22 — Les lieux d'essai, un réglage avec une date (ADR-0033, BUG-2026-102)

- **Pourquoi** : Rémi, « depuis quand, quels lieux » : « Les Tigres de miami », un essai, comptait dans le chiffre d'affaires (son nom n'était pas dans la liste écrite dans le code) ; et Le Mans FC passera bientôt en réel — retirer son nom aurait fait compter d'un coup toutes ses commandes de test.
- **Serveur** : `Venue.lieuDEssai` + `Venue.essaiJusquAu` (migration additive `20261222_lieux_d_essai`, qui marque les lieux de l'ancienne liste **et les Tigres**). Toutes les commandes d'un lieu d'essai sont écartées, ou seulement celles d'avant la date s'il est passé en réel — chiffre d'affaires, commandes, clients, fréquentation, BreakEat (`perimetreCa`, SQL de la TVA) comme Flaix (`reperesDEssai`, `horsEssais`). Un repère Flaix partagé : la date la plus prudente gagne (audit du 22/12). Routes super admin : `GET /backoffice/organizations/:id/lieux-essai`, `PATCH /backoffice/venues/:id/essai`.
- **Back-office** : page d'un club, carte « Lieu réel ou lieu d'essai » — passer en réel maintenant ou à une date, revenir en essai, « ce n'était pas un lieu d'essai ». Rien n'est effacé. Captures montrées à Rémi (22/12).
- **Chiffres** : les commandes de test des Tigres sortent du chiffre d'affaires. Les cinq vrais lieux ne bougent pas (vérifié sur base d'essai).
- **Tests** : serveur **1 519 / 122** ; intégration **299 / 38** sur base vierge (dont « passé en réel » : la même commande sort puis entre, SQL de la TVA compris) ; migrations rejouées (`pnpm db:verifier`) ; back-office test, typage, lint.
- **En ligne** : Railway `75407e0` (`/health`), CI verte, Vercel. **Téléphones publiés** (accord de Rémi, « mets tout en ligne ») : 1.1.6 `c20bf781`, 1.1.5 `c8c8a3bb`, `1.1.4 · ios` `683a5c11`, `1.1.3 · android` `cb15a09a` — le lot « En préparation » (1.7.182). Audit chirurgical du 22/12 rangé avec sa réponse.

---

## [1.7.183] — 2026-12-22 — L'aperçu WhatsApp du lien d'un bon

- **Pourquoi** : sur le vrai essai de Rémi (commande 1003, 22/12), le cadre au-dessus du lien ne disait que « BreakEat » et l'adresse. « Oui fait ça ».
- **App web** (`+ apps/mobile/api/apercu-bon.js`, `~ vercel.json`, `~ scripts/fix-web-assets.cjs`) : les robots d'aperçu (WhatsApp, iMessage, Telegram…, reconnus à leur `user-agent`) qui ouvrent `/bon/<code>` passent par une fonction Vercel. Elle lit le bon et rend la page de l'app avec ses balises `og:` : « Commande n° 1003 à récupérer », « Stade Marcel - Michelin — Tente Oktoberfest · Suis-la en direct sur BreakEat. », l'icône de l'app en **vignette 200 × 200** (`/apercu-lien.png`, copiée à la construction ; d'abord en 1024, WhatsApp la montrait en grand — « c'est quand même gros », Rémi). Les personnes reçoivent la page comme avant. **Jamais l'état** : la messagerie garde l'aperçu en mémoire, il resterait figé.
- **Tests** : 3 tests (texte, lien fermé, balises échappées), app **386 / 51** ; fonction simulée contre la vraie API et la vraie page ; construction web complète (`pnpm build:web`) vérifiée.
- **Déploiement** : app web par `main` (Vercel). Rien sur les téléphones, rien côté serveur. **En ligne** (`3a600ba`, CI verte) : vérifié le 22/12 avec les `user-agent` de WhatsApp et d'iMessage ; un navigateur reçoit la page inchangée.

---

## [1.7.182] — 2026-12-22 — Avis rangés par la règle des ventes, Comptabilité qui dit ce qu'elle compte, « En préparation »

- **Pourquoi** : audit Codex du 22/12 (`brain/audits/AUDIT_CA_ET_AVIS_BACKOFFICE_2026-12-22.md`, réponse à côté), « corrige le nécessaire » (Rémi), BUG-2026-101 ; et Rémi le 22/12 : « on avait dit… en préparation » (demandé le 04/12).
- **Serveur** (`~ flaix/ventes-flaix.ts`, `~ stats/stats.service.ts`) : un avis Flaix se range chez un club par la MÊME règle qu'une vente (`chargerRattachement`, partagé) — un match ou un lieu Flaix porté par deux de nos lieux ne tranche pas, l'avis n'est chez aucun club ; la moyenne et la répartition d'un club comptent TOUTES ses notes Flaix (groupées en base), plus seulement les 5 000 dernières.
- **Console** (`~ accounting/page.tsx`) : quand le club a des ventes Flaix, la Comptabilité dit « Cette page compte ce que BreakEat a encaissé. Les N commandes passées via Flaix (X € TTC) n'y figurent pas… », avec le lien vers le tableau de bord. Règle inchangée (ADR-0026).
- **App** (`~ components/suivi-etapes.tsx`) : le ticket dit **« En préparation »** (au lieu de « Préparation »). Sur un iPhone de 393 pt, le mot tient sur la ligne du fil ; à 375 pt, il passe dessous. Captures montrées à Rémi (22/12).
- **Règle métier** : inchangée (le rattachement des avis rejoint celui des ventes).
- **Tests** : serveur **1516 / 122**, intégration **298 / 38** (2 nouveaux : collision de repères, moyenne sur toutes les notes), console **77 / 10**, app **383 / 50**, typage, lint.
- **Déploiement** : serveur et console par `main` — **en ligne** : Railway `150415b` (`/health`), CI verte, Vercel (22/12) ; ré-audit favorable (`brain/audits/REAUDIT_CA_AVIS_1_7_182_2026-12-22.md`). **Téléphones : en attente de la prochaine mise à jour à distance GROUPÉE** (Rémi, 22/12 : une seule mise à jour pour un lot de corrections).

---

## [1.7.181] — 2026-12-22 — Le bon partagé : « réessaie » quand Flaix est muet, rien en cache ni dans le journal

- **Pourquoi** : audit du 22/12 sur la 1.7.180 (`brain/audits/AUDIT_BON_PARTAGE_2026-12-22.md`, réponse à côté), « Je te laisse regarder et corriger » (Rémi). BUG-2026-100.
- **Serveur** (`~ flaix/flaix.controller.ts`, `~ bons/bons.service.ts`, `~ bons/bons.controller.ts`, `+ common/helpers/chemin-sans-secret.ts`, `~ common/filters/all-exceptions.filter.ts`) :
  - Flaix muet ou file pleine au moment d'envoyer le bon : **503 « Impossible de préparer le lien pour le moment. Réessaie dans un instant. »** au lieu de « Commande introuvable » ;
  - un lien déjà donné à ce client se rend **sans lire la liste Flaix** (renvoyer le bon ne coûte plus d'appel) ;
  - la page publique porte `Cache-Control: private, no-store` ;
  - sur une erreur 500, le journal n'écrit plus le code du bon, le jeton Flaix, le code d'une addition, d'une carte VOLT ou d'un parrainage, ni la chaîne de requête.
- **Règle métier** : inchangée.
- **Tests** : serveur **1516 / 122** (8 nouveaux), typage, lint. Intégration : par la CI (ni schéma ni constructeur changés).
- **Déploiement** : serveur seulement, par `main` ; ni migration, ni variable, ni mise à jour de l'app. **En ligne** : Railway `0638153` (`/health`), CI verte, `Cache-Control: private, no-store` vérifié en production (22/12).
- **Laissé à Rémi** : la page qui se met en pause quand l'onglet est caché et espace ses lectures après une panne ; ce que lit le proche pendant un incident de comptoir (`RECOVERED`, aujourd'hui « Commande envoyée »).

---

## [1.7.180] — 2026-12-22 — « Envoyer à un proche » : le bon de commande et sa page de suivi

- **Pourquoi** : demande de Rémi (22/12). Au stade, on commande pour quelqu'un d'autre et on lui envoie une capture du ticket ; la capture ne dit pas si la commande est prête. Maquettes, puis captures de l'app réelle validées : « Oui, les deux », « Oui, mets en ligne ».
- **Règle métier (nouvelle, ADR-0032)** : le client d'une commande EN COURS obtient un lien secret (un par commande). La page du lien est publique, sans compte : état en direct, numéro, lieu, point de retrait, articles sans prix, heure de retrait annoncée. Jamais de nom, d'e-mail, de téléphone, de prix ni de reçu. Elle reste ouverte 2 h après la remise (« Déjà récupérée »), puis se ferme ; 12 h après la commande au plus tard.
- **Serveur** (`+ modules/bons/`, `~ flaix/flaix.controller.ts`, `~ flaix/flaix.module.ts`, `~ app.module.ts`) : `POST /orders/:orderId/bon` (BreakEat), `POST /flaix/commandes/:jeton/bon` (Flaix, commande de SA liste, suivie au passage), `GET /public/bons/:code` (la page ; aucun appel à Flaix, l'état vient du suivi en base). Le code n'est jamais journalisé.
- **Base** (`+ migrations/20261222_bons_partages`) : table neuve `bons_partages` (clés `user_id` et `order_id` en UUID, jeton Flaix en TEXT, une seule des deux commandes — contrainte en base, effacée avec la commande ou son suivi). Aucune ligne existante touchée.
- **App** (`~ order-history.screen.tsx`, `+ lib/envoyer-bon.ts`, `+ screens/bon.screen.tsx`, `~ App.expo.tsx`) : « Envoyer à un proche » sur chaque ticket en cours, et le rappel « Quelqu'un d'autre la récupère ? Envoie-lui le bon. » sous un ticket prêt ; le partage du téléphone s'ouvre avec le message prêt (sur un ordinateur sans partage, le message est copié). La page `/bon/<code>` de l'app web se relit toutes les 15 s, sans barre du bas ni fenêtre surgissante.
- **Tests** : serveur **1508 / 120**, intégration **296 / 38** sur une base neuve (5 nouveaux : lien réservé au client, même lien à chaque envoi, états BreakEat et Flaix, aucun champ personnel ni prix, fermeture 2 h après la remise, contrainte en base), `pnpm db:verifier`, app **383 / 50**, typage et lint. Rendu vérifié dans l'app web réelle, avec un faux serveur local.
- **Déploiement** : serveur (migration additive) et app web par `main` — Railway sert `fca477f` (`/health`), CI verte, app web déployée par Vercel (22/12). **Téléphones : mise à jour à distance publiée le 22/12** (accord de Rémi) : 1.1.6 `e71addae`, 1.1.5 `fde738e5`, `1.1.4 · ios` `5c9acf22`, `1.1.3 · android` `76784af4`.

---

## [1.7.179] — 2026-12-21 — Un match en cours mal rempli dans Flaix ne ferme plus la commande

- **Pourquoi** : trouvé en relisant la vérification Codex du 21/12 (« événements ignorés, seulement journalisés »), reproduit sur le poste (BUG-2026-099). Un match en cours que Flaix envoie sans nom ou sans heure de début était écarté de l'import, puis pris pour un match **terminé** dans Flaix : sa fin était ramenée à maintenant, la commande se fermait. Aucun cas recherché ni constaté en production. Rémi : « Oui, corrige ».
- **Règle métier (précisée)** : un événement que Flaix **cite encore**, même mal rempli, n'est jamais fermé par la synchronisation ; son heure de fin prévue le ferme toujours. Un événement vraiment sorti du flux se ferme comme avant (06/12). Si une entrée du flux n'a **aucun** identifiant, aucun événement n'est fermé à ce passage : il pourrait être n'importe lequel.
- **Serveur** (`~ flaix/flux-matchs-flaix.ts`, `~ flaix/import-matchs-flaix.service.ts`) : `lireFluxMatchs` rend `malRemplis`, avec tous leurs identifiants. Tant qu'un événement pas encore fini est mal rempli, le flux est relu en entier à chaque passage.
- **Console** : l'encadré rouge dit « 1 événement est mal rempli dans Flaix (« nom »). Vérifie son nom et son heure de début. » Aucun fichier de la console ne change.
- **Tests** : serveur **1500 / 119**, intégration **291 / 37** sur une base neuve, typage et lint. Un match en cours sans nom, sans début, puis sans identifiant reste ouvert ; corrigé, tout redevient normal ; vraiment sorti du flux, il se ferme.
- **Déploiement** : serveur seulement, par `main` ; ni migration, ni variable, ni mise à jour de l'app. Railway sert `c120978` (`/health`), CI verte (21/12).

---

## [1.7.178] — 2026-12-21 — L'alerte des dépendances sonne de nouveau ; l'outillage Expo sans faille élevée

- **Pourquoi** : en vérifiant la 1.7.176, le workflow « Audit des dependances » est resté vert malgré une faille critique et quatre élevées (BUG-2026-097). Rémi : « Oui, répare ».
- **Cause** : son étape bloquante passait `--ignore <avis>` à `pnpm audit`. Avec pnpm 11, cette option ENREGISTRE des exceptions et rend toujours 0 : rien n'était contrôlé.
- **Alerte** (`~ .github/workflows/audit-dependances.yml`) : plus aucun `--ignore` ; la seule liste des risques acceptés est `auditConfig.ignoreGhsas` de `pnpm-workspace.yaml`, inchangée (4 avis, réexamen au plus tard le 01/03/2027).
- **Dépendances** (`~ pnpm-workspace.yaml`, `~ pnpm-lock.yaml`) : `cross-spawn` 7.1.2, `minimatch` 11.0.19, `ws` 7.5.16, chacune dans sa version majeure. Outillage Expo (poste de développement et builds) : rien dans l'app livrée ni sur le serveur. **Ni build, ni mise à jour à distance.**
- **Vérifié** : la commande du workflow rend 1 avant la montée des versions et 0 après. Configuration Expo native identique avant et après (dont l'extension Live Activity) ; export iOS, Android et web ; `pnpm install --frozen-lockfile` ; typage, lint et build de tout le dépôt ; tests : serveur **1498 / 119**, app **380 / 49**, console **77 / 10**, back-office **44 / 6**, opérateur **36 / 3**. Intégration non relancée (aucun paquet du serveur ne change).
- **Non fait** : aucune build EAS lancée avec ces versions — la prochaine build iOS / Android sera la première.
- **Déploiement** : `main` — Railway sert `8bd4be1` (`/health`), CI verte, « Audit des dependances » vert cette fois après un vrai contrôle (21/12).

---

## [1.7.177] — 2026-12-21 — Un événement Flaix non enregistré se voit dans la console

- **Pourquoi** : audit Codex « sécurité, fonctionnement et charge » du 21/12, vérifié dans le code (BUG-2026-098). La console notait « Flaix lu il y a N min » dès la lecture, AVANT l'enregistrement : un match qui ne s'écrivait pas en base laissait la ligne au vert. Trouvé en corrigeant : une réponse lue mais jamais importée (illisible, base en panne) gardait son ETag ; Flaix répondait « inchangé » au passage suivant, et elle passait pour à jour. Rémi : « Oui, corrige-le ».
- **Règle métier** : aucune. Aucune migration, aucune variable.
- **Serveur** (`~ flaix/import-matchs-flaix.service.ts`) : la fraîcheur se note après l'enregistrement ; un ou plusieurs événements ratés sont dits (« 1 événement n'a pas pu être enregistré. ») ; l'ETag est oublié après tout échec, donc le flux entier est relu au passage suivant ; une panne de notre base ne montre plus le texte technique de Prisma au club.
- **Console** (`~ lib/fraicheur-flux.ts`, `~ components/calendrier-flaix.tsx`) : l'encadré rouge dit « Synchronisation Flaix incomplète à HH:MM : … Dernière synchronisation complète il y a N min » au lieu de « Flaix n'a pas pu être lu ».
- **Tests** : serveur **1498 / 119**, intégration **289 / 37** sur une base neuve, console **77 / 10**, typage et lint. Les deux nouveaux tests d'intégration échouent sur l'ancien code.
- **Déploiement** : serveur et console par `main` ; ni build, ni mise à jour à distance de l'app. Railway sert `b360864` (`/health`), CI verte, console déployée par Vercel (21/12).

---

## [1.7.176] — 2026-12-21 — Le temps réel protégé de trois failles de déni de service (Socket.IO)

- **Pourquoi** : audit Codex du 21/12 (réponse : `brain/audits/REPONSE_AUDIT_PRODUCTION_CHARGE_FONCTIONNELLE_2026-12-21.md`) : `engine.io` 6.6.11, qui porte les connexions temps réel, a deux failles « élevées » — un message d'ouverture mal formé, ou une mémoire épuisée, peut faire tomber le serveur. `ws`, en dessous, en a une troisième (BUG-2026-096). Rémi : « Oui, corrige ».
- **Règle métier** : aucune. **Aucun code applicatif changé**, aucune migration, aucune variable.
- **Dépendances** (`~ pnpm-workspace.yaml`, `~ pnpm-lock.yaml`) : les `overrides` bornées montent `engine.io` à **6.6.13** et `ws` 8 à **8.23.4**. Rien d'autre ne bouge dans le verrouillage ; l'outillage Expo suit pour `ws` 8 (poste de développement et builds seulement) : **ni build, ni mise à jour à distance**.
- **Tests** : serveur **1496 / 119**, typage, lint, build ; intégration **287 / 37** sur une base neuve, dont le temps réel entre deux instances sur un vrai Redis (`temps-reel-multi-instances.int-spec.ts`) ; app **380 / 49** ; opérateur **36 / 3** ; `pnpm install --frozen-lockfile`. Un premier passage d'intégration a échoué (2 tests de `fidelite-reservation`), **à l'identique sur la version d'avant** : l'adresse de test disait `localhost`, alors que le conteneur n'écoute que sur `127.0.0.1` (l'essai en IPv6 mange le délai d'une transaction). Noté dans `brain/TESTING_STRATEGY.md`
- **Vérifié** : `pnpm audit --prod` ne signale plus rien d'élevé qui passe par le serveur. **Restent** `cross-spawn` (Windows), `minimatch` 11 et `ws` 7, tous par l'outillage Expo de l'app : le workflow « Audit des dependances » les laisse pourtant passer au vert — son contrôle est inopérant (BUG-2026-097, corrigé en 1.7.178).
- **Non fait** : aucun test de charge ; aucune attaque rejouée contre l'ancienne ou la nouvelle version.
- **Déploiement** : serveur par `main` — Railway sert `68d6c6f` (`/health`), CI verte, la connexion Socket.IO de production répond (21/12).

---

## [1.7.175] — 2026-12-18 — Pas de commande Flaix sans compte : chaque commande remonte dans l'app

- **Pourquoi** : le 16/12, une cliente a payé trois fois la même commande chez Flaix (n° 1111, 1112, 1115). Les journaux Railway montrent deux ouvertures du lien de commande **sans session** (20:51, 20:54), juste avant 1111 et 1112 : le lien partait sans l'e-mail du compte ; ces deux commandes payées n'ont jamais remonté dans l'app, et la cliente, sans confirmation, a recommencé (BUG-2026-095). Rémi : « Ça ne doit plus arriver. »
- **Règle métier (CHANGÉE, ADR-0031)** : on ne commande plus chez Flaix sans être connecté. L'e-mail était déjà obligatoire à l'inscription (e-mail, Apple, Google) ; c'est la commande sans session qui est fermée.
- **Serveur** (`~ venues/public-venues.controller.ts`) : la route du lien de commande rend **401** sans session, et 401 si l'e-mail du compte n'a pas pu être mis dans le lien (`MESSAGE_CONNEXION_POUR_COMMANDER`, journal d'erreur).
- **App** (`~ screens/saison.screen.tsx`) : sans session, « Commander » affiche « Connecte-toi pour commander — Ta commande s'affichera dans l'app et tu la suivras jusqu'au retrait » (« Me connecter » / « Plus tard ») ; un 401 du serveur mène au même message. **Demande une mise à jour à distance.**
- **Tests** : serveur **1496 / 119** (+ sans session refusé, sans e-mail refusé ; les tests de la route passent désormais par un client connecté) ; app **380 / 49** ; typage et lint. **Vu en local** (faux serveur) : session perdue → « Commander » → le message → « Me connecter » → l'écran de connexion. **Non lancé** : intégration (aucun test n'appelle cette route ; leur typage est vérifié). **Non vu** : la fenêtre native sur iPhone et Android.
- **Déploiement** : serveur par `main` — Railway sert `cf83fb3` (`/health`), CI verte (18/12). **App publiée à distance le 18/12** (accord de Rémi, « Oui, pousse et publie », « Published! » ×4, `EAS_NO_VCS=1`) : 1.1.6 `366b1582`, 1.1.5 `07515013`, `1.1.4 · ios` `886f2815`, `1.1.3 · android` `292bd1a9`.
- **Reste hors de portée** : une commande passée directement sur le site Flaix, ou un e-mail effacé à la main dans son formulaire — à traiter chez Flaix (ADR-0031).

---

## [1.7.174] — 2026-12-18 — « Fermé dans Flaix » en rouge ; la fraîcheur de la synchronisation Flaix dite au club

- **Pourquoi** : audit Codex du 17/12 au soir (`brain/audits/AUDIT_SYNC_FLAIX_FERMETURE_EVENEMENTS_2026-12-17.md`, aucun bug) : la fermeture demandée en rouge s'affichait en gris (console) et en orange (app) ; le club ne voyait ni la dernière lecture de Flaix ni ses erreurs. Rémi : « Les deux » ; captures (console, app) montrées, puis « Oui, pousse ».
- **Règle métier** : aucune. Couleur : le rouge dit désormais aussi « commande arrêtée avant la fin du match » ; « Terminé » reste gris (fin normale).
- **Serveur** (`~ flaix/import-matchs-flaix.service.ts` : chaque lecture du flux note sa réussite — 200 ou 304 — ou son erreur, dans le lieu ; `messageErreurFlux` dit l'erreur en français sans détail technique ; `GET …/flux-flaix` rend `luLe`, `erreur`, `erreurLe`). Un échec de cette écriture n'arrête pas la synchronisation.
- **Migration** `20261218_fraicheur_flux_flaix` (additive) : `venues.flaix_flux_lu_le`, `flaix_flux_erreur`, `flaix_flux_erreur_le` (facultatives).
- **Console** (`~ lib/statut-evenement.ts` : « Fermé dans Flaix » au ton `arrete`, rouge ; `+ lib/fraicheur-flux.ts` (pur, testé) : « Flaix lu il y a 4 min », encadré rouge si la dernière lecture a échoué ou date de plus de 15 min, erreur rattrapée rappelée en gris un jour ; `~ components/calendrier-flaix.tsx` : la ligne sous chaque calendrier, relue chaque minute ; textes « chaque minute le jour d'un match, toutes les 5 min sinon » ; `~ lib/api/admin-client.ts`).
- **App** (`~ screens/saison.screen.tsx` : « Commande fermée » en rouge — tuile et carte du match, fond rose pâle ; le `danger` de `@break-eat/brand`). **Demande une mise à jour à distance.**
- **Tests** : serveur **1495 / 119** (+ `import-matchs-flaix.service.spec.ts` : délai, injoignable, message borné) ; intégration **287 / 37** (+ la lecture réussie puis l'erreur notées et rendues au club) ; console **76** dans `src/lib` (+ `fraicheur-flux.spec.ts`, 6 ; « Fermé dans Flaix » en `arrete`) ; app **380 / 49** ; typage et lint des trois ; `pnpm db:verifier`. **Vu en local** (faux serveur) : la console (un lieu lu il y a 4 min, un lieu en erreur, « Fermé dans Flaix » rouge) et l'app (« Commande fermée » rouge). **Non vu** : iPhone et Android.
- **Mot** (Rémi, après la mise en ligne) : la pastille de la console dit **« Commande fermée »**, comme l'app — pas besoin de nommer Flaix. Le libellé seul change (`lib/statut-evenement.ts`), le détail au survol garde l'explication.
- **Délai dit au club** (Rémi, 18/12) : « BreakEat suit dans les 10 minutes » (message du serveur quand le club touche un champ géré par Flaix) et « dans les 5 minutes » (fiche de l'événement) disaient faux depuis la 1.7.173 : désormais « en une minute le jour du match, en 5 minutes au plus les autres jours » (`events.service.ts` `GERE_DANS_FLAIX`, `events/[id]/page.tsx`).
- **Déploiement** : serveur (Railway) et console (Vercel) par `main` — Railway sert `de099b4` (`/health`), migration `20261218_fraicheur_flux_flaix` appliquée, CI verte (18/12). **App publiée à distance le 18/12** (accord de Rémi, « Published! » ×4, `EAS_NO_VCS=1`) : 1.1.6 `ae919c7b`, 1.1.5 `1840a113`, `1.1.4 · ios` `dc49ef1c`, `1.1.3 · android` `a9af6edb`.
- **Note** : `suivi-commandes-flaix.int-spec.ts` échoue quand la base de test est RÉUTILISÉE (jetons de notification aux valeurs fixes) ; sur une base neuve, tout passe. Préexistant, sans lien avec ce changement.

---

## [1.7.173] — 2026-12-17 — Une heure de fin avancée dans Flaix ferme la commande à l'heure (BUG-2026-094)

- **Pourquoi** : Rémi, le 17/12 : « j'avais mis un événement qui ferme à 22h30 et je veux que ça ferme à 22h, l'application ne le prend pas en compte, elle garde l'événement ouvert » ; il demande que BreakEat revérifie l'heure de fermeture des événements en cours.
- **Constaté** (flux réel de Flaix et sa copie de code du 14/12, comparés à BreakEat) : Flaix retire un événement de son flux dès que sa fin est passée. Une fin avancée à une heure DÉJÀ passée (ou dépassée avant la lecture suivante) n'était donc jamais vue : BreakEat ne voyait qu'un événement « disparu », fermé seulement s'il avait commencé selon SES heures, et jusqu'à 5 min plus tard. Au Dôme, « jukuk » (13/12), avancé à 13 h–14 h dans Flaix, est resté ouvert dans BreakEat jusqu'à 20 h 32 ; « Feu Chatterton » (10/12) a fermé 5 min après l'heure dite. Les autres lieux (Spartiates, Arena d'Aix) avaient leurs heures de fin à jour : une fin changée dans l'avenir passait déjà.
- **Règle métier** : inchangée (la fin de Flaix fait foi) ; la synchronisation suit Flaix de plus près.
- **Serveur** (`~ flaix/import-matchs-flaix.service.ts` : le flux est lu avec `inclureTermines=1` — un événement fini garde sa ligne et sa vraie fin ; un lieu qui a un événement dans la journée (de 16 h avant son début à 1 h après sa fin) est relu **chaque minute**, les autres toutes les 5 min (`lieuxALire`) ; un événement dont l'écriture rate fait oublier l'ETag, pour être vraiment repris au passage suivant ; `~ flaix/flux-matchs-flaix.ts` : un terminé inconnu n'est ni créé ni adopté à la place d'un événement saisi à la main). L'aperçu du club ne montre toujours que ce qui vient.
- **Tests** : unitaires flaix **144 / 12** (+ 2 : fin avancée déjà passée reprise ; un terminé inconnu ni créé ni adopté) ; serveur **1492 / 118** ; intégration **286 / 37** (+ `import-matchs-flaix.int-spec.ts` : fin 23 h avancée à 22 h 30, lue à 22 h 35 avec `inclureTermines=1` → la commande ferme à 22 h 30 ; relu chaque minute le jour du match, pas avant 5 min la veille) ; `pnpm run typecheck`, lint. Adresse `?inclureTermines=1` essayée sur le vrai flux Flaix (200, ETag).
- **Reste** : un événement ARCHIVÉ dans Flaix avant son début sort toujours du flux sans laisser de trace ; BreakEat ne le ferme pas (annulé ou oublié ? règle du 06/12) — à demander à Flaix : envoyer `statut: annule` plutôt que de le retirer (cahier des charges).
- **Déploiement** : serveur seul (Railway), aucune migration, aucune variable ; rien dans l'app ni la console. En ligne : Railway sert `317ed81` (`/health`), CI verte (17/12).
- **Vérifié après coup** (17/12, à la demande de Rémi, avant l'audit Codex) : (1) la production comparée au flux Flaix réel, lieu par lieu — Spartiates 12/12, Arena d'Aix 26/26 (deux dates de juin hors de l'écran : l'app montre 24 matchs à venir au plus, voulu), Le Mans 10/10, Dôme sans match ; aucune heure de fin différente ; (2) l'import rejoué sur le VRAI flux Flaix des quatre lieux dans une base locale : tout créé, heures identiques, deuxième passage sans rien changer (ETag) ; (3) un faux Flaix qui se comporte comme le vrai, minute par minute : fin avancée à 21 h 50 (22 h 30 → 22 h) reprise à la minute, commande ouverte à 21 h 59 et fermée à 22 h 00 ; repoussée à 22 h 10 (→ 22 h 45), rouverte à la minute ; avancée À 22 h 05 à 22 h (déjà passée), fermée à 22 h 05 ; une lecture par minute, toujours avec `inclureTermines=1`. Fichier de vérification retiré ensuite (il lit Flaix en vrai). Suites relancées : serveur 1492 / 118, intégration 286 / 37 (sur une base de test recréée), typage, lint.

---

## [1.7.172] — 2026-12-16 — Audit Codex VOLT / Rewards : une dette dite en clair, jamais un solde négatif à l'écran (BUG-2026-093)

- **Pourquoi** : Rémi a demandé de vérifier l'audit Codex du 16/12 (`brain/audits/AUDIT_CHIRURGICAL_DERNIERS_DEVELOPPEMENTS_VOLT_REWARDS_2026-12-16.md`), de corriger et de tester. Réponse point par point : `brain/audits/REPONSE_AUDIT_CHIRURGICAL_VOLT_REWARDS_2026-12-16.md`.
- **Constaté** : une remise défaite dans Flaix après une dépense fait passer le solde sous zéro (−200). Le serveur le fait exprès (la remise est reprise), mais l'écran ne le disait pas : la pastille du calendrier montrait « -200 », « Mon VOLT » un 0 muet, « Plus que … » et « encore … » oubliaient la dette, la carte du comptoir (1.7.171) aurait montré « -200 mis de côté », la revente « Ton solde : -150 ».
- **Règle** (écrite, pas changée — ADR-0021 révisée, ADR-0027 précisée) : la dette est gardée et compensée par les gains suivants ; rien ne se dépense tant qu'elle court ; une carte VOLT gagnée reste gagnée. Les lieux d'essai gagnent des Éclairs (voulu : c'est là qu'on essaie).
- **Serveur** (`~ rewards.service.ts` : `monLieu` rend `aRattraper` ; `~ recompenses.service.ts` : `prochain.manque` compte la dette).
- **App** (`~ rewards-lieu.screen.tsx` : la phrase sous le solde, « encore … » avec la dette ; `~ saison.screen.tsx`, `~ volt-club.screen.tsx` : jamais sous zéro ; `~ lib/api/mobile-api.ts`). **Demande une mise à jour à distance.**
- **Opérateur** (`~ components/comptoir/CarteComptoir.tsx` : « mis de côté » lu sur la récompense en cours ; la dette dite à la buvette).
- **Tests** : intégration **285 / 37** (+ la dette de bout en bout dans `rewards-paliers.int-spec.ts` : 259 crédités une fois, 200 dépensés, remise défaite → −200, `disponible 0` et `aRattraper 200`, « Utiliser » refusé, −50 puis 50 ; + la carte gardée dans `volt-club.int-spec.ts`) ; serveur **1490 / 118** ; app **380 / 49** ; opérateur **36 / 3** ; typage et lint. **Vu en local** (aperçu web, faux serveur) : « Mon VOLT » avec une dette de 200, le calendrier à 0.
- **Déploiement** : serveur (Railway) et opérateur (Vercel) par `main` — Railway sert `bb76304` (`/health`), CI verte (16/12) ; aucune migration. **App publiée à distance le 17/12 avec la 1.7.171** (accord de Rémi, « Published! » ×4, `EAS_NO_VCS=1`) : 1.1.6 `97c1f1bb`, 1.1.5 `d7a1922e`, `1.1.4 · ios` `e75a5bcb`, `1.1.3 · android` `4c1643b5`.

## [1.7.171] — 2026-12-16 — Le téléphone du comptoir : la carte VOLT scannée décompte les Éclairs (ADR-0030)

- **Pourquoi** : Rémi, le 16/12 : le QR de la carte ouvrait l'app opérateur BreakEat, qui demande une connexion, alors que ses équipes travaillent dans Flaix. Il voulait « un lien qui ouvre une fenêtre pour valider les points du client », « juste une touche ». Proposition du téléphone du comptoir, puis « Oui, code-la avec le scan de la carte » ; captures (console, téléphone, carte scannée, code tapé, téléphone non autorisé) montrées, puis « Oui, pousse ».
- **Règle métier changée** (ADR-0030, révise ADR-0023) : un **téléphone du comptoir autorisé** qui scanne la carte VOLT décompte les Éclairs d'un toucher (« Remettre » sous le produit donné). Le QR de la carte **change toutes les 30 s** (preuve HMAC, secret propre au client) et vaut 5 min au plus pour décompter ; un code tapé à la main est en **lecture seule** ; un double toucher ne décompte qu'une fois ; un téléphone ne sert qu'à son lieu. « Utiliser » (récompense mise de côté 15 min) reste. C'est toujours la buvette qui décide.
- **Serveur** (`+ rewards/comptoir.service.ts` : autorisation par QR de 30 min, jeton dont seule l'empreinte est gardée, lecture et décompte de la carte sous verrou du portefeuille, récompense remise ou refusée depuis le téléphone ; `~ recompenses.service.ts` : `maCarte` rend `qr` avec preuve et `qrChangeLe`, `remettreLue` / `refuserLue` partagées ; `~ regles-recompenses.ts` : `FENETRES_DEBIT_CARTE`, `DUREE_APPAIRAGE_MS`, `nouveauJeton`, `empreinte`, `adresseAppairage`, `nomComptoir` ; `~ rewards.controller.ts` : routes console `…/rewards/comptoirs` et routes `rewards/comptoir/*` à l'en-tête `X-Comptoir` ; `~ auth.service.ts` : le secret de la carte effacé avec le compte).
- **Migration** `20261216_comptoirs_volt` (additive) : table `rewards_comptoirs` (clés UUID), `rewards_programmes.appairage_hash` / `appairage_expire_le`, `rewards_utilisations.remise_par_comptoir_id` / `cle_comptoir` (unique), `users.carte_secret`.
- **App opérateur web** (`+ app/comptoir/page.tsx` : autoriser ce téléphone, accueil, saisie d'un code ; `+ components/comptoir/` : `CarteComptoir` (tuiles des produits à la couleur du palier, « Remettre »), `RecompenseComptoir`, `PasAutorise`, `CadreComptoir` ; `+ lib/api/comptoir-client.ts` ; `~ app/c/page.tsx`, `~ app/r/page.tsx` : le téléphone du comptoir d'abord, puis l'opérateur connecté, sinon « Montre ce code à la buvette »).
- **Console** (`+ components/rewards/telephones-comptoir.tsx` : « Les téléphones du comptoir » — QR de 30 min, liste des téléphones, Retirer ; `+ lib/qr.ts` et `qrcode-generator` (déjà dans l'app) ; `~ programme-rewards.tsx` : « Comment ça marche » ; `~ lib/api/admin-client.ts`).
- **App** (`~ screens/rewards-lieu.screen.tsx` : le QR de la carte redemandé quand il change, avec le solde ; `~ screens/infos-volt.screen.tsx` : textes ; `~ lib/api/mobile-api.ts`). **Demande une mise à jour à distance** ; d'ici là, le QR reste fixe : lisible au comptoir, sans décompte.
- **Tests** : serveur **1490 / 118 suites** (+ 3 : preuve tournante, jeton et empreinte, nom du téléphone), `pnpm run typecheck`, lint ; intégration **284 / 37** sur PostgreSQL 18 (+ `rewards-comptoir.int-spec.ts` : autorisation 30 min et empreintes seules, droits, retrait ; double toucher concurrent décompté une fois, code tapé en lecture seule, « Il manque 40 », preuve de plus de 5 min refusée ; lieu étranger refusé ; remise et refus depuis le téléphone) ; `pnpm db:verifier` ; app **380 / 49** ; console **70 / 9** ; opérateur **36 / 3** ; typage et lint des trois. **Vu en local** (faux serveur) : la console et le téléphone. **Non vu** : un vrai scan au téléphone, iPhone et Android.
- **Déploiement** : serveur (Railway), console et opérateur (Vercel) par `main` — Railway sert `dec9e97` (`/health`), migration `20261216_comptoirs_volt` appliquée, CI verte (16/12). **App publiée à distance le 17/12 avec la 1.7.172** (accord de Rémi, « Published! » ×4, `EAS_NO_VCS=1`) : 1.1.6 `97c1f1bb`, 1.1.5 `d7a1922e`, `1.1.4 · ios` `e75a5bcb`, `1.1.3 · android` `4c1643b5` — le QR de la carte tourne désormais, le téléphone du comptoir peut décompter.

## [1.7.170] — 2026-12-16 — « Mon VOLT » en trois onglets ; l'éclair du calendrier contre le bord droit

- **Pourquoi** : Rémi, le 16/12 : « tout réuni sur une même page, c'est pas terrible » ; il fallait descendre sous la collection et les défis pour voir les récompenses, et un club pourra lancer plusieurs défis — « ça peut être un peu long à scroller ». Il voulait les récompenses sous les Éclairs, et « ma carte, mes cartes de collection, les défis » en menu en haut. Sur le calendrier, l'éclair et son nombre « plus décalés vers la droite … sur le bord » et « un peu plus gros ». Captures de l'app en local montrées, puis « Oui, pousse ».
- **Règle métier** : aucune (Éclairs, paliers, récompenses, missions et cartes inchangés).
- **App** (`~ screens/rewards-lieu.screen.tsx` : composant `Onglets` fixe sous l'en-tête — « Ma carte » (carte VOLT, Éclairs et frise, récompense en cours, « Tes récompenses », historique), « Collection » (entrée VOLT CLUB ou texte d'attente), « Défis » (les blocs `DefiVolt`, ou « n'a pas encore lancé de défi ») ; pastille du nombre de défis et des cartes à découvrir ; le défilement repart en haut à chaque onglet ; sans compte, pas d'onglets ; `~ screens/saison.screen.tsx` : pastille des Éclairs `marginLeft: 'auto'`, éclair 26, chiffres 19). **Demande une mise à jour à distance.**
- **Tests** : app **380 / 49** ; typage et lint. **Vu en local** (build web, faux serveur) : l'éclair du calendrier, les trois onglets, les récompenses sous la frise. **Non vu** : iPhone et Android.
- **Déploiement** : l'app web par `main` (`be47b71`, CI verte) ; **app publiée à distance le 16/12** (accord de Rémi, « Published! » ×4, `EAS_NO_VCS=1`) : 1.1.6 `52e298b6`, 1.1.5 `45e64032`, `1.1.4 · ios` `47847475`, `1.1.3 · android` `5ecd71ff`. Rien côté serveur ni console.

## [1.7.169] — 2026-12-15 — « Mon VOLT » : un seul bloc orange, les défis dans leur propre section

- **Pourquoi** : Rémi, le 15/12, après la 1.7.168 : en haut de « Mon VOLT », « 2 gros blocs orange », la carte au QR code et le solde avec la frise — « ça évite d'avoir de double » ; et les défis étaient rangés avec les cartes à collectionner : « une nouvelle section que pour les défis ». Captures de l'app en local montrées, puis « Oui, pousse ».
- **Règle métier** : aucune (Éclairs, paliers, blasons, missions et cartes inchangés).
- **App** (`~ screens/rewards-lieu.screen.tsx` : le solde, la frise et « Plus que … » posés sur la page, sans bloc — chiffres foncés, éclair jaune, rail `THEME.border` et avance orange ; le bloc orange ne reste que pour inviter à se connecter ; nouvelle section « Les défis » sous « Mes cartes de collection », blocs d'image `DefiVolt` ; une carte touchée dans une mission ouvre VOLT CLUB sur elle ; `~ screens/volt-club.screen.tsx` : les défis en sont retirés, l'écran est l'album ; paramètre `carteId` ouvert une fois ; `~ navigation/root-navigator.tsx` : le type de la route). **Demande une mise à jour à distance.**
- **Tests** : app **380 / 49** ; typage et lint. **Vu en local** (build web, faux serveur) : « Mon VOLT » sans bloc orange, la section « Les défis », un défi ouvert, la carte touchée ouverte en grand dans VOLT CLUB, l'album seul. **Non vu** : iPhone et Android.
- **Déploiement** : l'app web par `main` (`f892927`, CI verte) ; **app publiée à distance le 15/12** (accord de Rémi, « Published! » ×4, `EAS_NO_VCS=1`) : 1.1.6 `1c159f0e`, 1.1.5 `d3f00bfc`, `1.1.4 · ios` `389ed4d7`, `1.1.3 · android` `c4524a4d`. Rien côté serveur ni console (Railway reste sur `483cd10`).

## [1.7.168] — 2026-12-15 — Rewards : les blasons sur la frise, les images du club sur la collection et les défis (ADR-0029)

- **Pourquoi** : Rémi, le 15/12 : « Mes blasons » ne servait à rien « si on ne peut pas les utiliser », ils ont leur place « sur la barre d'étape de points » ; le club doit pouvoir mettre « l'image qu'il souhaite » derrière sa carte de collection, et sur le résumé de l'album ; les défis « comme Winamax » — un bloc arrondi à l'image du club, les uns après les autres, qu'on touche pour voir les missions ; l'éclair de « Tes récompenses » jaune « comme partout » ; plus de carré blanc derrière les Éclairs du calendrier. Captures de l'app en local montrées, puis « Oui, code-la ».
- **Règle métier** : aucune sur les Éclairs, les blasons ou les cartes (calculs inchangés). Le club choisit deux nouvelles images ; https seulement.
- **App** (`~ screens/rewards-lieu.screen.tsx` : section « Mes blasons » retirée, chaque cran de la frise porte son blason, éclair des paliers en jaune ; `~ screens/saison.screen.tsx` : pastille des Éclairs sans fond, chiffres blancs, décalée ; `+ components/volt-club/fond-collection.tsx` : l'image du club sous un voile sombre, sur l'entrée VOLT CLUB et l'en-tête de l'album ; `~ components/volt-club/defi-volt.tsx` : le défi en bloc d'image de 168 px — sans image, dégradé orange et éclair — qui déplie ses missions ; `~ screens/volt-club.screen.tsx` : « Touche un défi pour voir ses missions » ; `~ lib/api/mobile-api.ts`). **Demande une mise à jour à distance.**
- **Serveur** (`~ rewards/volt-club.service.ts` : `reglerFondCollection`, le fond et l'image des défis rendus au client et à la console ; `~ rewards.controller.ts` : `PUT …/rewards/volt-club/fond` ; `~ dto/volt-club.dto.ts`, `~ regles-volt-club.ts` : https seulement).
- **Migration** `20261215b_images_volt_club` : `rewards_programmes.fond_collection_url` et `volt_defis.image_url`, deux `TEXT` nullables, aucune clé.
- **Console** (`~ components/volt-club/console-volt-club.tsx` : carte « Le fond de ta collection » dans « Collection des cartes » — aperçu au format de l'app, adresse, dépôt enregistré tout de suite, Retirer le fond ; `~ editeur-defis.tsx` : l'image du bloc de chaque défi, avec son aperçu ; `+ components/volt-club/apercu-volt.tsx` ; `~ depot-image.tsx` : le nom du bouton à rappeler si l'enregistrement immédiat échoue ; `~ lib/volt-club.ts`, `~ lib/api/admin-client.ts`). Les deux images passent par le dépôt de la photo du lieu (paysage).
- **Tests** : serveur **1487 / 118 suites** (image d'un défi : https ou rien) ; intégration **280 / 36** sur PostgreSQL 18 (fond et images relus par le client et la console, autre lieu sans fond, adresse non https refusée sans rien remplacer, gérant d'un autre club refusé, fond retiré) ; app **380 / 49** ; console **70 / 9** (+ l'image d'un défi dans la saisie) ; typage et lint des trois. **Vu en local** : l'app (build web, faux serveur, images de démonstration) et la console (`next dev`, faux serveur : fond enregistré puis retiré, image d'un défi envoyée avec les défis). **Non vu** : iPhone et Android ; un vrai dépôt d'image.
- **Déploiement** : serveur (Railway), console et app web (Vercel) par `main` — Railway sert `483cd10` (`/health`), migration appliquée, CI verte (15/12). **App publiée à distance le 15/12** (accord de Rémi, « Published! » ×4, `EAS_NO_VCS=1`) : 1.1.6 `f1fc590c`, 1.1.5 `af736bda`, `1.1.4 · ios` `7cf2a10c`, `1.1.3 · android` `af906dea`. Compte rendu : `brain/taches/2026-12-15-rewards-images-du-club.md`.

## [1.7.167] — 2026-12-15 — « Ta commande est prête, 8 min en avance » (ADR-0028)

- **Pourquoi** : Rémi, le 15/12 : quand l'opérateur Flaix va plus vite que l'heure annoncée, un message qui « met en avant la solution et fait plaisir aux clients ». Maquette validée (« mettre la buvette en avant et l'équipe, c'est bien »), puis vrai rendu montré avant le push.
- **Règle métier ajoutée** (ADR-0028) : une commande Flaix prête **au moins 3 min** avant l'heure annoncée le dit — notification « Ta commande est prête, N min en avance ⚡ » + « La buvette a été plus rapide que prévu. » ; ticket « Prête à 20:37 · ~~20:45~~ » et pastille « ⚡ N min d'avance ». Référence = la plus tôt entre l'heure promise (`retraitPrevu`) et la dernière heure affichée par Flaix AVANT « prête » ; arrondi en dessous ; jamais de mot sur le retard. L'opérateur dit toujours « prête » à la main.
- **Serveur** (`+ flaix/avance-commande-flaix.ts` : `lireDateFlaix`, `heureAfficheeVersDate` (jour le plus proche, minuit et heure d'été compris), `avanceEnMinutes`, `texteAnnoncePrete` ; `~ surveillance-commandes-flaix.service.ts` : heures retenues, avance calculée une fois au passage à « prête », journal par lieu et point de retrait ; `~ flaix.controller.ts` : `avecAvance` ; `mesSuivis` rend `preteLe` et `avanceMinutes`). Sans numéro de commande, le corps commence désormais par « À récupérer » (majuscule).
- **Migration** `20261215_avance_commande_flaix` : quatre colonnes nullables sur `suivis_commandes_flaix` (`retrait_prevu`, `retrait_affiche`, `prete_le`, `avance_minutes`), aucune clé, rien de réécrit.
- **App** (`~ lib/etat-commande-flaix.ts` : `avanceAMontrer`, l'avance portée par le suivi en direct ; `~ order-history.screen.tsx` : heure barrée, `PastilleAvance` ; `~ lib/api/mobile-api.ts`) — **demande une mise à jour à distance** (pas encore publiée).
- **Tests** : serveur **1486 / 118 suites** (+ `avance-commande-flaix.spec.ts`) ; intégration **279 / 37** (trois lieux, chacun son point de retrait et son avance ; une heure repoussée ne gonfle pas l'avance) ; app **380 / 49** ; typage, lint. Vrai rendu de l'app vérifié en local.
- **Déploiement** : serveur par `main` — Railway sert `efd86ba` (`/health`), migration appliquée, CI verte (15/12). **App publiée à distance le 15/12** (accord de Rémi, « Published! » ×4) : 1.1.6 `4bd5bb57`, 1.1.5 `1e7d927f`, `1.1.4 · ios` `482e99aa`, `1.1.3 · android` `e386a5bc`. Publiée avec `EAS_NO_VCS=1` : les fichiers personnels non suivis à la racine (`Bracket Game/`, zip, vidéo) faisaient refuser la publication (`requireCommit`), alors que le code suivi était celui du commit poussé.

## [1.7.166] — 2026-12-14 — Les commandes BreakEat des lieux d'essai ne comptent plus non plus

- **Pourquoi** : Rémi, après la 1.7.165 (qui n'écartait que les commandes Flaix) : « Oui, écarte-les » — les commandes payées dans BreakEat (`Order`, d'avant Flaix) au Stade Marie-Marvingt, au Mans FC et au Stade Marcel-Michelin sont aussi des essais (la plus ancienne, au Mans le 10/08/2026, est toujours « en préparation »).
- **Règle métier changée** : `perimetreCa` (le CA BreakEat : payé, non annulé) écarte aussi les lieux d'essai. Elle sert le CA du back-office, le tableau de bord et la comptabilité du club (par match, par période, TVA comprise), la page d'un match, « Mes clients » et la fréquentation. Les flux de paiement, de remboursement et de versement ne changent pas.
- **Serveur** (`+ common/helpers/lieux-d-essai.ts` : `LIEUX_D_ESSAI`, `estLieuDEssai`, `lireLieuxDEssai`, `idsLieuxDEssai` — la règle commune aux ventes Flaix et BreakEat ; `~ perimetre-ca.ts` : second paramètre, sous `AND` pour ne jamais écraser le lieu filtré ; `~ stats`, `clients`, `frequentation`, `backoffice`, et le SQL de la TVA par match). Les commandes n'ont pas de lien vers leur lieu en base (pas de clé étrangère) : les lieux d'essai sont relus par leur nom, puis écartés par identifiant.
- **Tests** : serveur **1473 / 117 suites** (+ `common/helpers/lieux-d-essai.spec.ts`, le cas « lieu d'essai » de `perimetre-ca.spec.ts`), `pnpm run typecheck`, lint ; intégration **277 / 37** sur PostgreSQL 18 (+ un club avec un lieu « Le Mans FC » : ni le fichier client, ni le tableau de bord, ni la fréquentation ne comptent sa commande). Aucun changement d'écran.
- **Déploiement** : serveur par `main`. Aucune migration, aucune variable.

## [1.7.165] — 2026-12-14 — Les lieux d'essai ne comptent jamais : Stade Marie-Marvingt, Le Mans FC, Stade Marcel-Michelin

- **Pourquoi** : Rémi, juste après la 1.7.164 : une cinquantaine de commandes passées pour des tests, depuis plusieurs comptes, aucune réelle — au Mans (la plus ancienne le 10/08/2026, toujours « en préparation ») jusqu'au stade Marcel-Michelin le 10/12. « Voici les endroits test : stade Marie-Marvingt, Le Mans FC, stade Marcel-Michelin. »
- **Règle métier changée** : aucune commande Flaix passée dans un **lieu d'essai** ne compte, quels que soient le compte et la date — ni dans « Mes clients », ni dans le tableau de bord du club ou d'un match, ni dans le CA du back-office. Les lieux sont reconnus par leur nom (`LIEUX_D_ESSAI` dans `flaix/ventes-flaix.ts`, sans accents ni tirets ; « Le Mans Sarthe Basket » n'en est pas un) ; une commande est écartée si son match importé, son lieu Flaix ou son lieu BreakEat est d'essai.
- **Serveur** (`~ flaix/ventes-flaix.ts` : `estLieuDEssai`, `reperesDEssai`, `horsEssais` ; `~ backoffice.service.ts`). Les commandes BreakEat (`Order`) de ces lieux ne sont pas touchées par cette version.
- **Tests** : serveur **1470 / 116 suites** (les trois noms reconnus, accents et tirets compris ; vrais lieux non pris ; filtre Prisma qui garde les commandes sans repère ; commande d'essai écartée par son match ou son lieu Flaix), `pnpm run typecheck`, lint ; intégration **276 / 36**. Aucun changement d'écran (les chiffres baissent seulement).
- **Déploiement** : serveur par `main` (Railway). Aucune migration, aucune variable.

## [1.7.164] — 2026-12-14 — Les commandes Flaix remises comptent dans « Mes clients », le tableau de bord du club, la page d'un match et le CA du back-office (BUG-2026-092, ADR-0026 révisée)

- **Pourquoi** : Rémi, le 14/12 : « J'ai pas l'impression que les statistiques et les données remontent sur le dashboard. Tout est à 0, alors que j'ai fait beaucoup plus d'événements… au Dôme de Marseille, Arena d'Aix-en-Provence, Spartiate, tout est à 0. » Cause (lecture du code) : ces lieux encaissent par Flaix (ADR-0017) ; une commande Flaix n'a pas d'`Order`, elle vit dans `suivis_commandes_flaix`, que « Mes clients » (`clients`, `frequentation`) et les statistiques du club (`stats`) ne lisaient pas. Ce n'était pas une panne.
- **Règle métier changée** (décisions de Rémi le 14/12) : une commande Flaix passée depuis l'app compte **à partir du 01/12/2026** (les essais d'avant restent de côté), **remise seulement** (la vente réellement servie, comme pour les Éclairs), et **la même date vaut pour le CA du back-office** (« une seule date ») — qui ne comptait plus rien de Flaix depuis la 1.7.158 et ne compte désormais plus que les remises. `VENTES_FLAIX_DEPUIS` (Railway), si elle est posée, l'emporte.
- **Serveur** (`+ flaix/ventes-flaix.ts`, `~ clients.service.ts`, `~ frequentation.service.ts`, `~ stats.service.ts`, `~ backoffice.service.ts`, `~ historique-ventes.ts`) : une seule définition (`perimetreVentesFlaix`, `debutVentesFlaix`) ; `ventesFlaixDuClub` rattache chaque commande à son club, son lieu et son match — par le match importé (`Event.flaixEventId`), sinon par le lieu Flaix (`Venue.flaixVenueId`) s'il n'est qu'à un club ; un repère ambigu ne rattache rien, un match importé chez un autre club l'emporte. « Mes clients » : clients, nouveaux clients, détail par jour, fichier client et CSV comptent les ventes Flaix ; la fiche d'un client liste ses commandes Flaix (numéro de comptoir, jamais le jeton). Statistiques : un bloc `flaix` À PART (club et match) — `revenue` et `ordersCount` restent BreakEat seul, que la comptabilité lit.
- **Console** (`+ lib/ventes-flaix.ts`, `~ dashboard/page.tsx`, `~ events/[id]/page.tsx`, `~ clients/page.tsx`, `~ lib/api/admin-client.ts`) : le tableau de bord et la page d'un match additionnent BreakEat et Flaix (« dont X via Flaix » sous chaque chiffre, « Commandes Flaix remises comptées depuis le 1er décembre 2026 ») ; chaque ligne de match aussi. Panier moyen sur les commandes au montant connu. « Mes clients » l'écrit dans sa note. Comptabilité inchangée.
- **Limites** : seules les commandes passées depuis l'app (suivies) existent chez nous ; Flaix ne laisse pas ses lignes, donc pas de « produit préféré » ni de « meilleures ventes » Flaix ; une commande sans total (suivi d'avant le 05/12) compte à 0 € ; une commande d'essai remise après le 01/12 compterait.
- **Tests** : serveur **1466 / 116 suites** (+ `flaix/ventes-flaix.spec.ts` : date, périmètre, rattachement, club sans repère, bilan ; un cas Flaix dans `clients`, `frequentation`, `stats` ; `backoffice` adapté), `pnpm run typecheck`, lint ; intégration **276 / 36** sur PostgreSQL 18 (Docker ; le test du back-office ne compte plus une commande jamais remise) ; console **69 / 9 suites** (+ `lib/ventes-flaix.spec.ts`), `tsc`, lint. **Vu à l'aperçu local** (base jetable, 6 commandes Flaix remises d'exemple aux Spartiates, et une annulée, une jamais remise, un essai du 20/11 — écartées) : tableau de bord, « Mes clients », page d'un match ; **captures montrées à Rémi, accord avant le push**.
- **Déploiement** : serveur (Railway) et console (Vercel) par `main` ; aucune migration, aucune variable. Rien pour l'app. Compte rendu : `brain/taches/2026-12-14-ventes-flaix-ecrans-du-club.md`.

## [1.7.163] — 2026-12-08 — Console : un seul module « VOLT CLUB · Rewards » à trois sections ; app : « Mes cartes de collection » dans Mon VOLT

- **Pourquoi** : Rémi, le 08/12 : dans la console, « tu as mis VOLT CLUB à part des Rewards… mettre VOLT CLUB Rewards en un seul module, et à l'intérieur toutes les configurations » — deux sections pour la collection des cartes et la configuration du VOLT CLUB, Rewards gardant le programme, les paliers et les Éclairs. Puis, dans l'app : « où se trouvent mes cartes de collection ? … il faudrait créer une section, mes cartes de collection » (l'entrée VOLT CLUB ne se montrait que si le club avait déjà des cartes, et la 1.7.161 venait seulement d'être publiée).
- **Console** (`~ lib/nav.ts`, `~ app/(admin)/rewards/page.tsx`, `~ app/(admin)/volt-club/page.tsx`, `+ lib/module-rewards.ts`, `+ components/rewards/programme-rewards.tsx`, `+ components/rewards/bandeau.tsx`, `+ components/volt-club/console-volt-club.tsx`) : Configuration n'a plus qu'**une** entrée, mise en avant, **« VOLT CLUB · Rewards »**. Dedans, trois onglets en pilule : **Rewards** (nom, barème, Ouvrir / Fermer, paliers), **Collection des cartes** (les cartes de joueurs), **Configuration VOLT CLUB** (défis et missions, revente). La section ouverte s'écrit dans l'adresse (`/rewards?section=cartes`, `?section=volt-club`) ; l'ancienne adresse `/volt-club` renvoie sur la collection. « Ouvrir le programme » du bandeau VOLT CLUB passe sur l'onglet Rewards. Le contenu des écrans ne change pas (déplacé, pas réécrit).
- **App** (`~ screens/rewards-lieu.screen.tsx`) : « Mon VOLT » d'un lieu a une section **« Mes cartes de collection »**, titrée comme « Ma carte » et « Mes blasons », sous le solde. Elle porte l'entrée VOLT CLUB (éventail, « 2 / 6 cartes de joueurs », nouvelles cartes) ; si le club n'a pas encore de cartes, elle le dit (« … n'a pas encore créé ses cartes de joueurs. Elles arriveront ici ») au lieu de ne rien montrer.
- **Règle métier** : aucune. Les droits restent vérifiés au serveur, route par route.
- **Tests** : console **64 / 8 suites** (+ `lib/module-rewards.spec.ts` : section par défaut, section de l'adresse, valeur inconnue ou « constructor » refusée, adresse relue), `tsc`, lint ; app **377 / 49**, `tsc`, lint. **Vu à l'aperçu local** (console et app sur l'API d'aperçu, base Docker jetable, club de démonstration) : l'entrée de Configuration, les trois onglets, l'adresse de chaque onglet, `/volt-club` → collection, la section de l'app. **Non vu** : l'état « pas encore de cartes » (le club de démonstration en a) ; iPhone et Android.
- **Déploiement** : la console et l'app web par `main` (CI verte, Vercel vert) ; les téléphones par la mise à jour à distance **publiée le 08/12, accord de Rémi** (1.1.6 `f19b00d4`, 1.1.5 `b46cccf3`, `1.1.4 · ios` `6dfd2e9d`, `1.1.3 · android` `5ca677ed`). Compte rendu : `brain/taches/2026-12-08-volt-club-rewards-un-module.md`.

## [1.7.162] — 2026-12-08 — Le bouton « Mes commandes » en couleur, son intitulé autour du rond ; l'éclair de l'en-tête en blanc

- **Pourquoi** : Rémi a vu les captures de la 1.7.161 (il demandait à voir avant toute mise à jour à distance : l'arrondi avait été livré sans son accord). Sur une planche de quatre arrondis, il choisit celui qui **suit le rond** ; puis : « le rond passe orange, le sac devient blanc et l'éclair dessus est orange de l'arrière-plan » ; enfin, l'éclair jaune de l'en-tête « en blanc : à côté de l'image de profil, avec un avatar, ça peut vite faire dessin animé » — l'éclair jaune d'origine, en relief, reste celui qu'on retrouve en le touchant.
- **Intitulé** (`~ components/app-bottom-bar.tsx`) : l'arc de « Mes commandes » devient **concentrique** au bouton (rayon 51 au lieu de 82) : le mot fait le tour du rond, à égale distance de son bord, et reste hors de l'anneau de suivi.
- **Bouton** (`~ components/pastille-suivi.tsx`) : **le rond prend la couleur de l'étape** (orange au repos et en préparation, jaune à la réception, vert quand c'est prêt ou récupéré, bleu remboursée), **le sac est blanc**, et l'éclair posé dessus reprend la couleur du rond, comme découpé dans le sac (un contour plus foncé sur le jaune, pâle sur blanc). L'anneau, l'onde verte, la pastille ✓ / ↶ et le fondu des couleurs ne changent pas.
- **En-tête de l'accueil** (`~ components/eclair.tsx`, `~ screens/venue-discovery.screen.tsx`) : nouvelle teinte **`blanc`** de l'éclair, **à plat** (sans tranche ni dégradé), comme le logo et l'avatar du bandeau. « Mes Éclairs » et tous les écrans VOLT gardent l'éclair **jaune en relief**.
- **Tests** : app **377 / 49 suites**, `tsc`, lint des fichiers touchés. **Vu à l'aperçu web local** : l'accueil (éclair blanc, rond orange, intitulé en arc), « Mes Éclairs » (éclair jaune) ; les cinq états du bouton sur une planche redessinée avec les mêmes tracés et couleurs. **Non vu** : iPhone et Android.
- **Déploiement** : l'app web par `main` (Vercel) ; les téléphones par la mise à jour à distance **publiée le 08/12 avec la 1.7.161, accord de Rémi** (1.1.6 `9e94e67f`, 1.1.5 `e18195be`, `1.1.4 · ios` `5ac289a7`, `1.1.3 · android` `42188e8e`). Rien côté serveur.

## [1.7.161] — 2026-12-08 — VOLT CLUB, étape 3 : l'album dans l'app ; l'intitulé « Mes commandes » arrondi

- **Pourquoi** : Rémi, « Oui, étape 3 », puis « continue de terminer Volt Club » ; et, pour la barre du bas : reprendre l'intitulé sous le rond « Mes commandes », « en arrondi, comme Burger King », en Raleway « un peu plus en mode gras » (les maquettes de bandeau proposées avant étaient un malentendu, abandonnées).
- **App, VOLT CLUB** (`+ screens/volt-club.screen.tsx`, `+ components/volt-club/` : `carte-joueur.tsx`, `defi-volt.tsx`, `grande-carte.tsx`, `revelation-carte.tsx` ; `+ lib/volt-club.ts`) : depuis « Mon VOLT » d'un lieu (client connecté, club qui a des cartes), une entrée sombre « VOLT CLUB » (trois cartes en éventail, « 2 / 6 cartes de joueurs », « N nouvelles cartes »). L'écran : l'album en tête (compte et jauge), **les défis** (missions dans l'ordre : la mission en cours porte sa jauge « 2 / 3 matchs » ou « 12,50 € / 20 € », les suivantes sous cadenas, les cartes de chaque mission en vignettes), puis **l'album** (gagnées, puis à gagner, puis revendues). Toucher une carte l'ouvre en grand : gagnée, la date et **« Revendre contre N Éclairs »** (confirmation : la carte quitte l'album pour de bon) ; à gagner, la mission et le défi qui la débloquent. Une carte gagnée depuis la dernière visite se **révèle** : elle pivote face au client, des rayons aux couleurs de sa rareté tournent derrière (« Suivante », « Dans mon album » ; immobile si « Réduire les animations »). Dessin vectoriel, aucun module natif : une mise à jour à distance suffit.
- **Historique** (`~ lib/rewards.ts`) : « Carte revendue : Léo Martin » (mouvement `REVENTE_CARTE`, sinon lu « Correction »). « VOLT, comment ça marche » gagne une section VOLT CLUB.
- **Cartes à révéler** : le serveur ne dit « nouvelle » qu'à la lecture qui donne la carte ; l'app les garde en mémoire ET sur le téléphone, par lieu, jusqu'à les montrer — l'écran du lieu, qui lit le premier, ne fait donc pas perdre la révélation, ni une fermeture de l'app (audit Codex du 08/12, P2 ; [réponse](brain/audits/REPONSE_AUDIT_VOLT_CLUB_REWARDS_QR_2026-12-08.md)). L'état d'erreur de l'écran a un bouton « Réessayer » (le « tire vers le bas » annoncé n'y marchait pas, même audit).
- **Barre du bas** (`~ components/app-bottom-bar.tsx`) : « Mes commandes » suit le bas de l'anneau, en sourire (texte sur un arc, `TextPath` de `react-native-svg`), en **Raleway ExtraBold** ; la courbe est celle d'un cercle plus grand que l'anneau (concentrique, le mot s'enroulait trop). Le bouton garde son nom pour le lecteur d'écran.
- **Serveur et console** (`~ regles-volt-club.ts`, `~ apps/admin/src/lib/volt-club.ts`) : « Commande à 1 match de la saison » (et non « 1 matchs »), « Commande à 1 match » pour une série d'un seul match.
- **Tests** : app **377 / 49 suites** (+ `lib/__tests__/volt-club.test.ts` : jauges, comptes, revente proposée ou non, cartes à révéler gardées d'un écran à l'autre et après une fermeture ; + la ligne de revente dans `rewards.test.ts`), `tsc`, lint ; serveur `regles-volt-club.spec.ts` (+ le singulier) et `pnpm run typecheck` ; console `volt-club.spec.ts` 8 / 8, `tsc`. **Vu à l'aperçu web local** (serveur compilé hors de `backend/`, base Docker jetable, club de démonstration à 6 cartes et 2 défis, compte de test local) : l'entrée, la révélation de 2 cartes, les jauges, l'album, la carte en grand, la revente (+30 Éclairs, solde 120 → 150, ligne d'historique), l'intitulé arrondi. **Non vu** : le rendu sur iPhone et Android (le texte sur un arc et la police dans le dessin vectoriel ne sont vus que sur le web).
- **Déploiement** : serveur et console par `main` ; l'app attend **la mise à jour à distance, à demander à Rémi**. Aucune migration, aucune variable.

## [1.7.160] — 2026-12-08 — VOLT CLUB, étape 2 : la console du club ; 5 missions et 6 cartes par défi ; le blason ne s'efface plus (BUG-2026-091)

- **Pourquoi** : Rémi, « Oui, étape 2 » ; en cours de route, sur les limites : « un défi peut contenir 1 ou 6 cartes, ou plus de missions ». Ses réponses : **5 missions au plus, 6 cartes au plus par défi, et on dit « missions »**.
- **Règle métier changée** (ADR-0027) : un défi a de **1 à 5 missions** (au lieu de 1 à 3 niveaux), faites dans l'ordre ; **6 cartes au plus par défi** (au lieu de 5), et une mission seule peut toutes les donner. Le club et le client lisent « mission » ; le code garde « niveau ». Migration `20261208c_volt_club_cinq_missions` : seule la contrainte du rang passe de 1-3 à 1-5.
- **Console** (`+ app/(admin)/volt-club/page.tsx`, `+ components/volt-club/` : `carte-joueur.tsx`, `collection-volt.tsx`, `editeur-defis.tsx` ; `+ lib/volt-club.ts` ; `~ lib/nav.ts` : « VOLT CLUB » dans Configuration, sous Rewards) : la **collection** (ajouter, modifier, retirer — archivée si déjà gagnée — avec l'aperçu de la carte en direct : cadre argent, or ou irisé selon la rareté) ; les **défis** (nom, missions : objectif choisi dans un menu, nombre ou montant en euros, cartes à cocher ; « Le client lit : … » ; compteur « 4 / 6 cartes » ; une carte prise par une mission n'est plus proposée aux autres) ; la **revente** par rareté. Un bandeau prévient si le programme Rewards est fermé.
- **Photo du joueur** : nouveau format de dépôt `joueur-volt` (serveur `images.service.ts` et console `preparer-image.ts`) — en hauteur, 3:4, recadrée par la console (curseur « Partie gardée »), 900 px, JPEG. Le contrôle de l'usage se fait sur une liste fermée (un usage « constructor » est refusé).
- **BUG-2026-091 corrigé** (`~ lib/api/admin-client.ts`, `corpsPaliers`) : en enregistrant ses paliers, la console n'envoyait pas l'image du blason, et le serveur, qui remplace tout, l'effaçait. Depuis la 1.7.152, chaque enregistrement des paliers effaçait les blasons déposés.
- **Tests** : serveur **1453 / 115 suites** (+ 5 missions et 6 cartes dans `regles-volt-club.spec.ts`, + le format portrait dans `images.service.spec.ts`), `pnpm run typecheck`, lint ; `pnpm db:verifier` ; intégration **276 / 36** (+ 7 cartes refusées, 5 missions acceptées) ; console **59 / 7 suites** (+ `lib/volt-club.spec.ts` : objectifs en euros → centimes, saisie des défis, blason envoyé), `tsc`, lint, `next build`. **Vu à l'aperçu local** (serveur compilé sur une base Docker jetable, données de démonstration) : collection, ajout d'une carte, défis, erreur avant l'envoi, 12,50 € enregistrés en 1250 centimes, entrée dans Configuration. Le dépôt de photo n'a pas pu être vu en local (stockage non branché).
- **Déploiement** : serveur et console par `main` (migration appliquée par Railway). Rien dans l'app (étape 3).

## [1.7.159] — 2026-12-08 — VOLT CLUB, étape 1 : le serveur (cartes de joueurs, défis des clubs, revente ; ADR-0027)

- **Pourquoi** : Rémi, le 08/12 : des cartes à collectionner des joueurs de chaque équipe, « façon Pokémon », chacune débloquée par un défi (« le défi du gardien : commander 3 fois dans le match »), revendables contre des Éclairs ; nom : **VOLT CLUB**, « un programme spécialisé pour les clubs ». Ses choix : cartes fixées d'avance (pas de hasard), défis libres par club, blasons gardés, revente fixée par le club par rareté. Cahier : `brain/rewards/VOLT_CLUB.md`.
- **Règle métier nouvelle** (ADR-0027) : un défi a 1 à 3 niveaux, faits dans l'ordre ; un niveau = une brique (8 : commandes dans un même match, matchs avec commande, série de matchs, avant le coup d'envoi, pendant le match, saison, montant dans un match, montant de la saison) + un objectif + 1 à 5 cartes ; **5 cartes au plus par défi** ; une carte n'est donnée que par un niveau. Seules comptent les commandes Flaix **créditées** du lieu dans la saison. Une carte gagnée l'est pour de bon (même si le club change ses défis) ; revendue, elle quitte l'album et ne se regagne pas ; la revente ne compte pas pour les blasons.
- **Serveur** (`+ rewards/regles-volt-club.ts`, `+ rewards/volt-club.service.ts`, `+ rewards/dto/volt-club.dto.ts`, `~ rewards.controller.ts`, `~ rewards.module.ts`) : routes du club sous `organizations/:orgId/venues/:venueId/rewards/volt-club` (lire ; cartes : créer, modifier, retirer — archivée si déjà gagnée ; défis : la liste entière ; revente par rareté) ; routes du client `GET /rewards/venues/:venueId/volt-club` (l'album : les cartes des niveaux atteints s'écrivent à la lecture, une fois, `nouvelle: true` pour la révélation) et `POST /rewards/volt-club/cartes/:carteId/revendre` (une fois, plan ouvert, prix > 0 ; mouvement `REVENTE_CARTE`).
- **Base** : migration `20261208b_volt_club` — quatre tables (`volt_cartes`, `volt_defis`, `volt_defi_niveaux`, `volt_cartes_gagnees`, clés UUID, contraintes), trois colonnes de revente sur `rewards_programmes` (0 par défaut), `REVENTE_CARTE` dans la contrainte des mouvements. Rien de destructif.
- **Rien de visible** : la console (étape 2) et l'app (étape 3) suivent.
- **Tests** : serveur **1452 / 115 suites** (+ `regles-volt-club.spec.ts`), `pnpm run typecheck`, lint ; `pnpm db:verifier` ; intégration **276 / 36** sur PostgreSQL 18 (+ `volt-club.int-spec.ts` : cartes gagnées dans l'ordre et une fois, remise défaite non comptée, saisie contrôlée, autre club refusé, revente unique sans toucher aux blasons, archivage). Compte rendu : `brain/taches/2026-12-08-volt-club-serveur.md`.
- **Déploiement** : serveur par `main` (migration appliquée par Railway). Aucune variable, rien dans l'app.

## [—] — 2026-12-08 — CI : délai des tests de l'app porté à 20 s (BUG-2026-090)

- **Pourquoi** : le job « Tests » échouait sur `suivi-etapes.test.tsx` (« Exceeded timeout of 5000 ms » au premier rendu), alors que l'app n'avait pas changé et que tout passait en local. Le serveur de la CI fait tourner les tests des cinq paquets en même temps, sans cache Jest : le premier rendu d'un fichier dépasse 5 s.
- `~ apps/mobile/package.json` : `testTimeout: 20000`. App inchangée, rien à publier.
- **Tests** : app **367 / 48** en local ; CI à relire après le push.

## [1.7.158] — 2026-12-08 — Les ventes Flaix ne comptent qu'à partir des chiffres officiels de Rémi (correction de la 1.7.157)

- **Pourquoi** : Rémi, après la 1.7.157 : les commandes Flaix suivies comprenaient des commandes **fictives** (essais, le Mans) — « tu aurais dû attendre que je te donne les résultats officiels avant de mettre à jour les chiffres ». L'agent avait mis la règle en ligne sans demander s'il y avait des commandes d'essai.
- **Correction** (`~ backoffice.service.ts`, `~ historique-ventes.ts`) : **sans la variable Railway `VENTES_FLAIX_DEPUIS`, aucune commande Flaix ne compte** — le tableau revient aux chiffres d'avant le 08/12. Quand Rémi donne le chiffre officiel Flaix arrêté à une date (`HISTORIQUE_FLAIX_CA_TTC_CENTIMES`, `HISTORIQUE_FLAIX_CA_HT_CENTIMES`, `HISTORIQUE_FLAIX_COMMANDES`, `VENTES_FLAIX_DEPUIS`), il s'ajoute, et seules les commandes suivies passées depuis cette date s'y ajoutent (pas de doublon). Le panier moyen se recalcule.
- Le HT des commandes Flaix (1.7.157) reste calculé et gardé ; il ne s'affiche que dans ce cadre.
- **Tests** : serveur **1441 / 114 suites** (+ sans date : rien de Flaix ; chiffre officiel + suivies depuis la date), `pnpm run typecheck`, lint ; intégration **272 / 35** (+ une commande d'avant la date ne compte pas).
- **Déploiement** : serveur par `main` ; aucune migration ; variables à poser par Rémi quand il aura les chiffres officiels.

## [1.7.157] — 2026-12-08 — Les ventes Flaix comptent dans le CA et les commandes du back-office (ADR-0026)

- **Pourquoi** : Rémi, le 08/12 : « ce sont la même société, pas de différence de CA, donc je veux que mes commandes et CA augmentent lorsque Flaix fait remonter des commandes ». Le tableau de bord ne comptait que les commandes payées par BreakEat (Stripe) ; tous les lieux publics encaissant par Flaix (ADR-0017), il ne bougeait plus.
- **Règle métier changée** (ADR-0026) : le CA TTC, le CA HT et le nombre de commandes de « Vue d'ensemble » **comprennent les commandes Flaix** suivies par BreakEat, hors annulées, remboursées, échouées ou expirées. Sous chaque chiffre : « dont Flaix … ».
- **Serveur** (`+ modules/flaix/montants-commande-flaix.ts`, `~ surveillance-commandes-flaix.service.ts`, `~ backoffice.service.ts`) : le **HT** d'une commande Flaix est déduit de ses lignes, **taux par taux** (une bière à 20 % et des frites à 10 % ne se ramènent pas à un taux unique) ; une ligne sans taux → pas de HT (jamais deviné), le TTC compte quand même et le tableau dit « N sans TVA détaillée ». Le HT et le TTC manquants se complètent quand la liste Flaix du client est relue. Panier moyen sur les montants connus.
- **Base** : migration `20261208_suivi_flaix_total_ht` — une colonne `INTEGER` facultative (`suivis_commandes_flaix.total_ht_centimes`), rien de destructif.
- **Limites** (dites à Rémi) : seules les commandes Flaix **passées depuis l'app** comptent, pas tout ce que vend un lieu chez Flaix ; la console du club ne compte pas encore les ventes Flaix.
- **Tests** : serveur **1437 / 114 suites** (+ `montants-commande-flaix.spec.ts`, + un test de `getGlobalKpis`), `pnpm run typecheck`, lint ; `pnpm db:verifier` ; intégration **272 / 35** sur PostgreSQL 18 (+ ventes Flaix dans le CA, HT complété sans rien écraser) ; back-office `tsc`, lint, 44 tests, `next build`.
- **Déploiement** : serveur et back-office par `main` (migration appliquée par Railway). Rien dans l'app.

## [1.7.156] — 2026-12-07 — L'éclair ne bouge plus, burger-soda-hot-dog plus petits, la carte VOLT sans « BreakEat », « VOLT, comment ça marche » dans le profil

- **Pourquoi** : Rémi, le 07/12, sur son téléphone : « les 3 icônes sont trop gros », « arrête de mettre du mouvement sur l'éclair, elle doit rester statique, il n'y a que le sac de commande qui bouge », « sur la page du programme mets à jour le logo », « supprime l'intitulé BreakEat en dessous de VOLT », et la section « comment ça marche » de l'écran VOLT d'un lieu : « supprime-la de la page, tu peux la mettre dans le profil ».
- **L'éclair est immobile partout** (`~ components/eclair.tsx`) : la prop `flotte` et toute l'animation sont retirées ; plus de flottement sur la carte, « Mon VOLT », l'écran d'un lieu, la page du programme ni l'écran « Mets à jour BreakEat ». **Seul le sac « Mes commandes » de la barre du bas bouge.** La fête des Éclairs (1.7.153) garde son entrée animée : c'est l'animation que Rémi a demandée à chaque gain.
- **Burger, soda, hot-dog** (`~ components/trio-snack.tsx`) : **70 %** de leur taille (`ECHELLE_TRIO`) et **immobiles** (ils flottaient).
- **Carte VOLT** (`~ components/carte-volt.tsx`) : plus de « BreakEat » sous le mot VOLT.
- **Page du programme** (`~ screens/infos-volt.screen.tsx`) : le titre texte « VOLT » est remplacé par **le mot VOLT dessiné** (`mot-volt.tsx`, celui de la carte) sous l'éclair jaune.
- **« Comment ça marche »** : la carte est **retirée de l'écran VOLT d'un lieu** (`~ screens/rewards-lieu.screen.tsx` ; « Plus d'infos › » au-dessus de la carte y mène toujours) ; nouvelle entrée **« VOLT, comment ça marche »** dans le profil, avant « Aide & contact » (`~ screens/profile.screen.tsx` ; elle n'y était pas).
- **Aucune règle métier changée.**
- **Tests** : app **367 / 48 suites** (`+ components/__tests__/eclair-immobile.test.tsx` : ni l'éclair ni le trio ne lancent d'animation), `tsc`, lint ; vu à l'aperçu web (« Mes commandes » vide, « Mon VOLT », profil, page du programme). Pas vu sur téléphone.
- **Déploiement** : app seule, aucun module natif (`75c0ae4`, CI verte, Vercel vert). **Mise à jour à distance publiée le 07/12 avec l'accord de Rémi** : 1.1.6 `4a56da8d`, 1.1.5 `3cf5814b`, `1.1.4 · ios` `e479648e`, `1.1.3 · android` `40f9930b` ; dépôt propre pendant la publication.

## [1.7.155] — 2026-12-07 — Version minimale de l'app pilotée par le serveur, mises à jour à distance appliquées sans attendre (ADR-0025)

- **Pourquoi** : Rémi, le 07/12 : « je pousse les mises à jour mais les clients ont toujours les anciennes versions » ; il propose un « Force Update / Minimum Supported Version, piloté depuis le backend ». Deux causes : (1) une mise à jour à distance téléchargée ne s'appliquait qu'au lancement SUIVANT, et beaucoup de clients laissent l'app en arrière-plan des jours ; (2) rien ne permettait d'arrêter une vieille build du store.
- **Serveur** (`+ modules/version-app/`) : `GET /api/v1/app/version?plateforme=&version=` **public** → `a_jour | conseillee | obligatoire` (+ versions et message) ; `GET/PUT /api/v1/backoffice/version-app` (SUPER_ADMIN). Réglage dans `app_settings` (clé `version_app`, portée GLOBALE) : **aucune migration**. Règles pures et testées (`regles-version-app.ts`) ; une valeur abîmée, une plateforme inconnue (web) ou une version illisible ne bloquent jamais ; décision relue au plus toutes les 30 s.
- **Back-office** (`+ app/(backoffice)/version-app/page.tsx`, menu « Application » → « Version de l'app ») : version minimale et conseillée pour iPhone et Android, un message facultatif ; un encadré rappelle de ne régler une minimale qu'une fois la build **en ligne** sur le store.
- **App** (`+ lib/version-app.ts`, `+ lib/mise-a-jour-js.ts`, `+ components/mise-a-jour-app.tsx`, `~ App.expo.tsx`, `~ lib/api/mobile-api.ts`) : la version de la build est lue dans `Updates.runtimeVersion` ; **obligatoire** → « Mets à jour BreakEat » sur fond orange, bouton vers l'App Store / Google Play, pas de « Plus tard » mais **« J'ai une commande en cours »** (l'écran se retire 30 min, « Mes commandes » s'ouvre) ; **conseillée** → proposée, « Plus tard » = dans 3 jours. Jamais pendant une commande, un paiement, une récompense ou une connexion ; jamais sur le web ; serveur muet = rien ne bloque.
- **Mises à jour à distance** : l'app cherche et télécharge à chaque retour au premier plan, et **se relance d'elle-même au retour après 10 minutes d'absence** (hors des mêmes écrans) — elle repart alors sur l'accueil.
- **Règle nouvelle** (ADR-0025) : ne régler une version minimale qu'une fois la build en ligne sur le store de la plateforme. **Rien n'est réglé** : aucun client n'est bloqué tant que Rémi n'a rien enregistré.
- **Tests** : serveur **1432 / 113 suites** (+ `regles-version-app.spec.ts`, `version-app.service.spec.ts`, `version-app.dto.spec.ts` — le pipe réel), `pnpm run typecheck`, lint ; intégration **271 / 35** sur PostgreSQL 18 réel (+ `version-app.int-spec.ts` : écriture GLOBALE sans doublon, décision relue) ; app **366 / 47** (+ `version-app.test.ts`, `mise-a-jour-app.test.tsx`), `tsc`, lint ; back-office `tsc`, lint, `next build`. **Pas vu sur téléphone** ; la relance automatique ne se vérifie que sur une build.
- **Déploiement** : serveur et back-office par `main` (`1796d1f`, CI verte, Vercel vert, `/health` vérifié, `GET /app/version` répond `a_jour`) ; l'app par mise à jour à distance **publiée le 07/12 avec l'accord de Rémi (1.1.6 `7c8a68d9`, 1.1.5 `66da01b4`, `1.1.4 · ios` `7dd836e0`, `1.1.3 · android` `49b40cfa`)**. Les builds 1.1.3 à 1.1.6 reçoivent la garde par mise à jour à distance ; une build plus ancienne ne peut pas être bloquée.

## [1.7.154] — 2026-12-07 — Carte VOLT plus stylée (QR blanc), relief du mot VOLT raccourci, burger-soda-hot-dog dans « Mes commandes »

- **Pourquoi** : Rémi, le 07/12, sur son téléphone : la carte « beaucoup plus intéressante, avec beaucoup plus de style, pas de fond blanc, le QR code passe en blanc » ; le relief jaune du mot VOLT « trop profond, raccourcis-le » ; dans « Mes commandes », le sac kraft de l'écran vide faisait **doublon** avec le sac de la barre du bas — à la place, « un hot-dog, un soda, un burger… pas trop émoticône 3D, pas enfantin, plutôt classique ».
- **Carte VOLT** (`~ components/carte-volt.tsx`) : dégradé orange en diagonale, lueur jaune derrière l'éclair, reflet en haut, grand éclair en filigrane ; le QR code **blanc, sans fond**, posé sur un voile plus sombre (contraste pour l'appareil photo) et tenu par quatre coins de visée. **Toucher le QR l'ouvre en grand, noir sur blanc** (« mode scan ») : un QR « inversé » n'est pas lu par tous les appareils photo — la carte reste lisible partout. Le code reste lisible et sélectionnable.
- **QR code** (`~ components/qr-code.tsx`) : `couleur`, `fond` (ou `null`) et `libelle` en option ; noir sur blanc par défaut (la récompense ne change pas).
- **Mot VOLT** (`~ components/mot-volt.tsx`) : relief ramené de 0,22 à **0,09** de la taille (`PROFONDEUR_RELIEF`), en marches d'un point au plus (un bloc continu).
- **Écran vide de « Mes commandes »** (`+ components/trio-snack.tsx`, `- components/sac-kraft.tsx`) : un burger, un soda (l'éclair de la marque sur le gobelet) et un hot-dog **au trait anthracite** avec des touches orange (cheddar, couvercle et paille, moutarde), qui flottent chacun à leur rythme ; immobiles si le téléphone réduit les animations ; cachés au lecteur d'écran.
- **Tests** : app **359 / 45 suites** (`+ __tests__/trio-snack.test.tsx`, `+ __tests__/qr-code.test.tsx` ; `- __tests__/sac-kraft.test.tsx`), `tsc`, lint ; vu à l'aperçu web (carte, mode scan, écran vide). **Pas vu sur téléphone ; le scan du QR blanc par un vrai appareil photo reste à essayer.**
- **Déploiement** : app seule, aucun module natif. **Mise à jour à distance publiée le 07/12 avec l'accord de Rémi** : 1.1.6 `47f71cc3`, 1.1.5 `195846bf`, `1.1.4 · ios` `d0d4ea52`, `1.1.3 · android` `92fa5ad1` (les trois dernières republiées : un fichier modifié pendant la publication avait fait refuser EAS — voir REPRISE, pièges).

## [—] — 2026-12-07 — Incident du Dôme résolu chez Flaix (aucun code)

- **Pourquoi** : BUG-2026-085, ouvert depuis le 04/12 — les commandes du Dôme ne remontaient jamais dans « Mes commandes ».
- **Cause** (trouvée par Rémi avec Flaix le 07/12) : la clé API Flaix de BreakEat n'avait pas accès aux boutiques du **Dôme** et du **Palais des sports**. L'API ne rendait donc rien de ces lieux, ni suivi, ni « prête », ni Éclairs.
- **Correction** : Rémi a coché les lieux externes (Dôme, Palais des sports) dans son back-office admin Flaix. Aucun fichier de code BreakEat changé.
- **À vérifier** : une commande au Dôme, puis Railway → « Liste Flaix lue » cite le Dôme. La clé exposée le 05/12 (INC-2026-005) **n'a pas été remplacée** (Rémi, 07/12) : toujours à faire.
- `~ REPRISE.md`, `~ PROGRESS.md`, `~ brain/BUGS_ET_INCIDENTS.md`, `~ brain/taches/2026-12-05-incident-commandes-flaix-dome.md`, `~ brain/DECISIONS/ADR-0021-rewards-l-operatrice-decide.md`, Word des phases.

## [1.7.153] — 2026-12-07 — La fête des Éclairs, le mot VOLT de Rémi, le sac « Mes commandes »

- **Pourquoi** : Rémi, le 07/12 : une animation « à chaque fois que le client gagne des Éclairs » (vidéo d'exemple déposée, Kling, 5 s), son propre dessin du mot VOLT (lettres blanches étroites, relief jaune), un sac à la place de l'éclair dans « Mes commandes » (choix 3 parmi quatre maquettes), et trois retouches d'écran.
- **Choix technique** (à dire) : la vidéo n'est **pas lue** telle quelle — elle porte un faux écran de téléphone, le filigrane Kling, un « +8 » figé, un fond noir, et une vidéo demanderait un module natif (`expo-video`, donc une build 1.1.7). L'animation est **redessinée dans l'app** d'après elle : vrai nombre, fond transparent, mise à jour à distance suffisante. Choix de Rémi (« Recrée-la dans l'app »).
- **Règle ajoutée** (ADR-0024 ; `+ lib/gains-eclairs.ts`, testé) : la fête se joue quand le solde d'un lieu a **monté** depuis la dernière fois que l'app l'a vu (mémoire par compte sur le téléphone) ; une fois par gain ; rien à la toute première lecture (pas de fête de l'historique) ; une baisse est notée sans fête. L'app relit `GET /rewards/me` au lancement, au retour au premier plan et **chaque minute tant qu'elle est ouverte** ; jamais pendant une commande, un paiement ou une récompense. Sans réseau, la fête attend la lecture suivante.
- **App** : `+ components/fete-eclairs.tsx` (l'éclair 3D jaillit, flash et rayons, anneau violet en orbite, étincelles ; « +32 » défile de 0 au gain, « chez Arena », « Super ! » ; se ferme seule après 6,5 s ; « réduire les animations » : tout d'un coup, sans mouvement ; annoncée au lecteur d'écran), montée dans `App.expo.tsx` (`FeteDesEclairsAuDemarrage`) ; `+ components/mot-volt.tsx` (VOLT en Anton, blanc, relief jaune en couches décalées) sur la carte VOLT, sous l'éclair ; police `@expo-google-fonts/anton` (licence OFL, JavaScript seul : pas de build) ; bouton central « Mes commandes » : **un sac** à la couleur de l'étape, éclair jaune posé dessus (blanc sur le sac jaune) (`pastille-suivi.tsx`) ; écran du lieu : pastille VOLT = éclair jaune + le nombre seul, « Prochain événement… » en blanc sans fond ; « Mes Éclairs » : éclairs jaunes.
- **Tests** : app 357/357 (dont `gains-eclairs.test.ts`, 8 cas), tsc, lint. Fête (gain simulé de 32 Éclairs), carte et sac vus à l'aperçu web. Serveur inchangé. **Pas encore vu sur téléphone.**
- **En ligne** : rien côté serveur ; app `c78f248` (CI verte) publiée par mise à jour à distance le 07/12 avec l'accord de Rémi (1.1.6 `5b452b5c`, 1.1.5 `6885fb88`, `1.1.4 · ios` `405cf271`, `1.1.3 · android` `49786001`).

## [1.7.152] — 2026-12-06 — VOLT : le programme a un nom, une carte membre, des blasons ; l'éclair 3D partout

- **Pourquoi** : Rémi, le 06/12 (captures Kingdom à l'appui) : une carte avec QR code et code « comme Burger King » en tête de l'écran du programme, l'éclair 3D de « Mes commandes » à la place des icônes, des blasons déposés par le club à chaque palier, un nom (« Programme VOLT ») et une page qui explique comment ça marche ; des icônes à « Aide & contact » et « Inviter un ami ».
- **Règles métier ajoutées** (ADR-0023, à dire) : la carte **identifie sans dépenser** — l'opératrice qui la scanne voit prénom, Éclairs et ce que le client peut prendre, dans les lieux de SES clubs ; la dépense reste « Utiliser » + QR tournant. Un **blason par palier**, gagné en atteignant le palier avec les Éclairs **gagnés** dans la saison (pas le solde : dépenser ne le retire pas), **gardé pour toujours**.
- **Base** (`+ backend/prisma/migrations/20261206d_volt_blasons_carte`) : `rewards_paliers.blason_url` (https), `users.code_membre` (unique), table `rewards_blasons` (clés UUID, unique client × lieu × seuil, copie du nom, de la couleur et de l'image). `pnpm db:verifier` vert.
- **Serveur** (`regles-recompenses.ts` : `blasonsAAttribuer`, `nouveauCodeMembre`, `codeMembreAffiche`, `codeMembreValide`, `adresseCarte` ; `recompenses.service.ts` : `blasonsDuLieu`, `maCarte`, `lireCarte`) : `GET /rewards/venues/:id` rend `gagnesSaison` et `blasons` (écrits à la lecture, journalisés) ; `GET /rewards/ma-carte` (code créé à la première lecture) ; `GET /rewards/operateur/carte/:code` (opératrice d'un club ; un client sans club → refusé). La suppression du compte libère le code.
- **Console** (`components/editeur-paliers.tsx`) : « Blason gagné à ce palier (facultatif) », déposé comme une image de produit, aperçu, « Retirer le blason ».
- **Opérateur** (`+ app/c/page.tsx`) : la carte VOLT scannée ou tapée, en lecture seule (prénom, code, par lieu : disponible, récompense en cours, ce qu'il peut prendre ou ce qui manque).
- **App** : `+ components/eclair.tsx` (l'éclair 3D de « Mes commandes » : dégradé, contour, tranche ; orange, jaune ou gris ; flotte, sauf « réduire les animations »), `+ components/blason.tsx`, `+ components/carte-volt.tsx` ; écran du lieu renommé « Mon VOLT » : « Ma carte » en tête avec « Plus d'infos », éclairs 3D (solde, frise, paliers), « Mes blasons » (gagnés et à gagner) ; `+ screens/infos-volt.screen.tsx` (« VOLT, comment ça marche » : carte, gagner, paliers, dépenser, blasons, avatars, saison) ; éclair 3D aussi dans « Mes Éclairs », « Ta récompense », la pastille du lieu (« VOLT » pour un visiteur) et l'accueil (jaune) ; profil : icônes `help-circle-outline` et `person-add-outline`.
- **Tests** : serveur 1 421/1 421 (dont VOLT dans `regles-recompenses.spec.ts`), intégration 268/268 sur PostgreSQL 18 (`+ rewards-volt.int-spec.ts` : blasons gagnés une fois et gardés après dépense et changement de paliers ; carte stable, lue par l'opératrice du club et pas par un autre, codes invalides ; compte supprimé → code libéré), typage et lint ; console 50/50, opérateur 36/36, tsc et lint ; app 349/349, tsc, lint. « Mon VOLT », blasons et « VOLT, comment ça marche » vus à l'aperçu web (fausse API locale) ; scan réel au comptoir **pas encore essayé**.
- **En ligne** : serveur `8cb2fe9` (CI verte, `/health` vérifié, migration appliquée), consoles et opérateur par Vercel (verts) ; mise à jour à distance 1.7.151 + 1.7.152 publiée le 07/12 avec l'accord de Rémi (1.1.6 `1917f578`, 1.1.5 `990b6bf2`, `1.1.4 · ios` `5b2a6bc5`, `1.1.3 · android` `01123f52`) ; build Android 1.1.6 code 11 FINIE le 07/12, à la demande de Rémi (EAS `512ec006`, profil `beta` ; `.aab` sur la page de la build dans expo.dev, à déposer à la main dans la Play Console).

## [1.7.151] — 2026-12-06 — Avatars gagnés par exploits ; audit Codex Rewards : plus d'Éclairs perdus quand le total arrive tard

- **Pourquoi** : Rémi, le 06/12, a choisi « par exploits » pour les 6 avatars à cadenas, et « oui, corrige » pour l'audit Codex Rewards du jour (`brain/audits/AUDIT_REWARDS_ECLAIRS_PALIERS_QR_2026-12-06.md`, réponse `REPONSE_…`).
- **Règle métier ajoutée** (ADR-0022) : Collector = première récompense utilisée ; Événement = 5 matchs ; Chef = 10 commandes récupérées ; All-Star = 1 000 Éclairs gagnés ; Légende = 2 500 ; VIP BreakEat = 5 000 — tous lieux et saisons confondus, Éclairs **gagnés** (dépenser ne retire rien). Un avatar gagné est **écrit et gardé**, même si une remise est défaite ensuite.
- **Base** (`+ backend/prisma/migrations/20261206c_avatars_debloques`) : `users.avatars_debloques` (TEXT[], vide par défaut). `pnpm db:verifier` vert.
- **Serveur** (`+ auth/exploits-avatars.ts`, `auth.service.ts`, `avatars.ts`) : `GET /auth/me` et `PATCH /auth/me` rendent `avatarsDebloques` et `exploits` (condition, valeur, objectif) ; les chiffres sont relus en base à chaque lecture, un nouvel avatar est écrit et journalisé ; un avatar à cadenas n'est accepté qu'une fois gagné. La suppression du compte efface la liste.
- **App** (`components/choix-profil.tsx`, `lib/avatars.ts` : `avatarVerrouille`) : un avatar gagné perd son cadenas ; toucher un cadenas affiche l'exploit et l'avancement (« Chef : Récupère 10 commandes (3 / 10) »), dans la feuille « Changer d'avatar », « Mes informations » et la bienvenue.
- **Audit Codex, P1** (BUG-2026-089) : une commande remise avant que Flaix ne donne son total était ignorée pour toujours (`IGNOREE:TOTAL_INCONNU`). Le balayage Rewards réexamine désormais ces lignes quand le total est arrivé (14 jours) et crédite une seule fois ; un total connu mais inférieur à un Éclair devient `MONTANT_TROP_FAIBLE` (définitif). `rewards.service.ts` : crédit factorisé (`crediter`), étape 4 du balayage.
- **Audit Codex, P2** : l'écran « Ta récompense » cesse de relire le serveur une fois la récompense remise, refusée, annulée ou expirée (`recompense.screen.tsx`).
- **Tests** : serveur 1 419/1 419 (dont `exploits-avatars.spec.ts`, `regles-rewards.spec.ts`), intégration 265/265 sur PostgreSQL 18 (dont « rattrape une commande remise avant que Flaix ne donne son total, une seule fois » et « dix commandes remises gagnent Chef, gardé même si les remises sont défaites »), typage et lint ; app 349/349, tsc, lint. Grille vue à l'aperçu web (cadenas, avatar gagné, texte de l'exploit).

## [1.7.150] — 2026-12-06 — « Mes informations » : toucher son avatar pour le changer

- **Pourquoi** : Rémi, le 06/12 : « je ne vois pas où sont les avatars ; dans Mes informations, je touche ma photo de profil et je change d'avatar ». En 1.7.148, l'avatar se changeait depuis la carte du profil seulement ; la feuille « Mes informations » ne le montrait pas.
- **App** (`components/demande-coordonnees.tsx`, mode profil) : l'avatar en tête de la feuille, avec un crayon ; le toucher (ou « Changer d'avatar ») ouvre la grille sous lui, « Revenir à mes initiales » ; le choix part avec « Enregistrer ». Le profil et l'accueil le reprennent au rechargement.
- **Tests** : app 348/348, tsc, lint. Vu à l'aperçu web sur une fausse API locale (grille, choix, enregistrement, profil mis à jour). Serveur inchangé.
- **En ligne** : mise à jour à distance publiée le 06/12 avec l'accord de Rémi (1.1.6 `edde4912`, 1.1.5 `67b3fe1b`, `1.1.4 · ios` `ef99ffe6`, `1.1.3 · android` `12e86b0d`).

## [1.7.149] — 2026-12-06 — Console : la photo d'un lieu s'enregistre dès son dépôt

- **Pourquoi** : Rémi, le 06/12 : la photo déposée pour le nouveau lieu « Les Tigres de Miami » ne s'affichait pas dans l'app. Constat : le serveur n'avait **aucune** image pour ce lieu (`photoUrl` et logo vides, fiche publique lue le 06/12). Sur la fiche du club, « Utiliser cette image » déposait l'image et remplissait le champ, mais rien ne partait avant « Enregistrer le lieu », tout en bas de la carte (BUG-2026-088). Journal Railway non lu : la cause la plus probable, pas une certitude.
- **Console** (`components/depot-image.tsx` : nouvelle option `enregistrer` ; `(admin)/organizations/[id]/page.tsx`) : pour un lieu qui existe, « Utiliser cette image » enregistre la photo aussitôt (`PATCH` du lieu avec la seule `photoUrl` : les autres champs en cours de saisie ne partent pas) et dit « Photo enregistrée : elle s'affiche dans l'app. » ; si l'enregistrement échoue, l'image reste dans le champ et le message renvoie à « Enregistrer le lieu ». Lieu pas encore créé et images des paliers Rewards : inchangés.
- **Vérifié** : console tsc, lint, 50/50. Serveur et app inchangés.

## [1.7.148] — 2026-12-06 — Avatars au choix, et à la première connexion : genre et année de naissance (facultatifs)

- **Pourquoi** : Rémi, le 06/12, a déposé un dossier d'avatars et demandé qu'ils se choisissent dans « Mes informations » ; et qu'à sa première connexion le client puisse dire son genre et son âge.
- **Règle métier ajoutée** (à dire) : tout est **facultatif** ; la feuille « Bienvenue » s'ouvre **une seule fois par compte** (« C'est parti » ou « Plus tard » la referment pour de bon, `profilCompleteLe`) ; on demande l'**année** de naissance, pas la date (assez pour des tranches d'âge, moins de donnée personnelle). Genre : Femme, Homme, Autre, « Je préfère ne pas répondre ».
- **Base** (`+ backend/prisma/migrations/20261206b_profil_avatar_genre_age`) : type `genre_client` ; sur `users` : `avatar_id`, `genre`, `annee_naissance`, `profil_complete_le`, tous facultatifs, avec deux contrôles (identifiant d'avatar de 1 à 40 caractères, année 1900–2100). Aucune clé ajoutée ; `pnpm db:verifier` vert.
- **Serveur** (`+ auth/avatars.ts`, `auth.service.ts`, `dto/mettre-a-jour-profil.dto.ts`) : `PATCH` du profil accepte `avatarId`, `genre`, `anneeNaissance`, `profilComplete` ; un avatar inconnu est refusé (« Avatar inconnu. »), un avatar **à débloquer** aussi (« Cet avatar se débloque plus tard. ») — le cadenas ne se contourne pas par l'API ; une année hors de 1900 → année en cours est refusée ; vide = effacé. La suppression du compte efface avatar, genre et année.
- **App** : 18 avatars (`+ assets/avatars/`, `+ lib/avatars.ts`) : 12 au choix, **6 à débloquer** (cadenas, règle de déblocage à décider) ; l'avatar remplace les initiales à l'accueil et au profil (`avatar-client.tsx`, image recadrée dans le rond) ; au profil, toucher l'avatar ou « Changer d'avatar » ouvre la grille (`+ components/feuille-avatar.tsx`, « Revenir à mes initiales ») ; « Mes informations » montre et modifie genre et année (`demande-coordonnees.tsx`) ; feuille **Bienvenue** à la première connexion (`+ components/bienvenue-profil.tsx`, montée dans `App.expo.tsx`, jamais pendant une commande, un paiement ou une récompense). Grille et genre partagés (`+ components/choix-profil.tsx`). Images dans l'app : **aucune build**, une mise à jour à distance suffit.
- **Politique de confidentialité** (`lib/textes-legaux.ts`, §§ 2, 3, 4 et 14) : avatar, genre et année, facultatifs, sur consentement, pour personnaliser et pour des statistiques d'ensemble ; jamais donnés aux clubs de façon identifiante ; effacés avec le compte. **À valider par Rémi** ; la version datée des documents n'a pas été montée.
- **En ligne** : serveur `cba4b82` (CI verte, `/health` vérifié, migration appliquée) ; mise à jour à distance publiée le 06/12 avec l'accord de Rémi (1.1.6 `1ab59348`, 1.1.5 `0cbcd545`, `1.1.4 · ios` `8cc5212e`, `1.1.3 · android` `64c92e0f`).
- **Tests** : serveur 1 416/1 416 (dont `avatars.spec.ts`), intégration 263/263 (dont `profil-avatar.int-spec.ts` : enregistrer et effacer, avatar à débloquer refusé, feuille marquée faite), typage et lint ; app 348/348 (dont `lib/__tests__/avatars.test.ts`), tsc, lint. Feuille de bienvenue, grille, « Mes informations », accueil et profil vus à l'aperçu web.

## [1.7.147] — 2026-12-06 — Flaix seul maître de la date, de l'heure et de l'ouverture (décision de Rémi)

- **Pourquoi** : Rémi, le 06/12, a d'abord demandé de pouvoir changer la date et l'heure d'un événement Flaix dans la console super admin, puis a tranché : « l'heure d'ouverture et la date sont gérées seulement par Flaix. Flaix est propriétaire de cette configuration ; le super admin et l'application font remonter les informations qu'ils lisent dans Flaix. » Le verrou du 25/11 est donc **confirmé** : pas d'horaire modifiable dans la console pour un événement importé (une version « le plus récent gagne » avait été commencée, puis abandonnée avant tout commit).
- **Console** (`(admin)/events/[id]/page.tsx`) : la carte « Date et horaires » d'un événement importé affiche en tête la date et l'heure lues chez Flaix (la fin avec sa date si elle tombe un autre jour), puis l'heure d'ouverture, et rappelle « Terminer » pour fermer tout de suite.
- **Vérifié** : console tsc et lint. Serveur inchangé.

## [1.7.146] — 2026-12-06 — Un événement terminé dans Flaix se ferme dans BreakEat

- **Pourquoi** : Rémi, le 06/12 : « Sur Flaix, j'ai mis que l'événement s'est terminé et sur l'application, il reste ouvert », et la date ne se modifie plus dans la console. Constat (flux public lu le 06/12 à 18:04) : « PLK » au Dôme de Marseille (05/12 20:00 → 06/12 20:00) n'était plus dans le flux du Dôme, vide. **Le flux Flaix ne liste que ce qui n'est pas fini** (`statut: "a_venir"`) : terminé, un événement en sort, sans statut « terminé ». BreakEat ne touchait jamais un absent (ADR-0018, point 3) : PLK restait ouvert jusqu'à sa fin prévue. Et sa fiche, importée de Flaix, verrouille les horaires depuis le 25/11 (« se modifient dans Flaix ») : le verrou est voulu, mais Flaix ne pouvait plus rien envoyer (BUG-2026-087).
- **Règle métier ajoutée** (ADR-0018, complément du 06/12) : un événement **importé**, **déjà commencé**, pas encore fini chez nous, ni terminé ni annulé, et **absent du flux** a été terminé dans Flaix : sa fin est ramenée à maintenant ; l'app le montre passé, la commande fermée. Avant son début, un absent n'est toujours pas touché (annulé ou oublié ?). Le statut ne change pas, exprès : si Flaix le remet dans la liste, sa fin revient et la commande rouvre.
- **Serveur** (`flaix/flux-matchs-flaix.ts` : `deciderDisparus` ; `import-matchs-flaix.service.ts`) : appliqué à chaque passage (5 min), y compris quand Flaix répond « inchangé » (304), avec la liste du dernier flux lu ; l'aperçu de la console ne change pas.
- **Console** (`(admin)/events/[id]/page.tsx`) : la carte « Date et horaires » d'un événement importé dit « Terminé dans Flaix, il se ferme ici dans les 5 minutes. Pour le fermer tout de suite : statut « Terminer », plus bas ». Le verrou des horaires reste (décision du 25/11).
- **Hypothèse à vérifier** : Flaix garde un événement EN COURS dans son flux jusqu'à ce qu'on le termine (le champ `statut` et `commande.ouverte` le laissent penser ; aucun événement en cours n'a pu être lu le 06/12). Si Flaix le retirait dès son début, la commande se fermerait au coup d'envoi. Prochain match Flaix : Spartiates, le 18/12 ; un essai sur le lieu de test avant (événement qui commence dans quelques minutes) le tranche.
- **Tests** : serveur 1 414/1 414 (dont 5 nouveaux dans `flux-matchs-flaix.spec.ts`), intégration 260/260 (dont « ferme un événement commencé que Flaix a terminé, même sur un 304 », sur PostgreSQL 18), typage et lint ; console tsc et lint. Aucune mise à jour de l'app : le serveur suffit.

## [1.7.145] — 2026-12-06 — Rewards étape 2 : dépenser ses Éclairs aux paliers (frise, QR code tournant, « Remettre »)

- **Pourquoi** : décision de Rémi du 06/12 (« on part sur la dépense avec la frise, quand il veut », ADR-0021 point 4 bis) et demande de design (s'inspirer de Kingdom, icônes sans fond rond qui flottent). L'étape 1 faisait gagner des Éclairs sans rien à prendre.
- **Base** (`+ backend/prisma/migrations/20261206_rewards_paliers`) : `rewards_paliers` (seuil unique par programme, nom, couleur), `rewards_produits`, `rewards_utilisations` (ACTIVE / REMISE / REFUSEE / EXPIREE / ANNULEE ; produit et palier recopiés ; secret du QR code ; code de secours ; index unique partiel : **une seule récompense en cours par portefeuille**) ; mouvement `DEPENSE` avec `utilisation_id` unique. Clés en UUID ; `pnpm db:verifier` vert.
- **Serveur** (`+ rewards/recompenses.service.ts`, `+ regles-recompenses.ts`) : « Utiliser » met de côté (verrou `FOR UPDATE` sur le portefeuille ; rien n'est débité) ; « Remettre » (opératrice du club : ORG_ADMIN, MANAGER, OPERATOR) passe ACTIVE → REMISE, débite sous condition et écrit la DÉPENSE dans UNE transaction — deux appuis simultanés ne débitent qu'une fois ; refus, annulation par le client et expiration (15 min, balayage chaque minute) rendent les Éclairs ; un solde baissé depuis (commande annulée dans Flaix) bloque la remise sans rien débiter. QR code tournant : HMAC du secret sur des fenêtres de 30 s, 4 fenêtres passées acceptées. Code de secours à 6 caractères, cherché seulement dans les clubs de l'opératrice. Paliers réglés en bloc par un gérant (vérifiés : seuils distincts, 1 à 6 produits, images https) ; paliers types proposés (200 café/eau, 300 soda, 400 frites/gaufre, 500 hot-dog/bière, 1 000 menu). Routes : `POST /rewards/venues/:id/utiliser`, `GET /rewards/utilisations/:id`, `POST …/annuler`, `POST /rewards/operateur/lire|:id/remettre|:id/refuser`, `GET/PUT …/rewards/paliers`. Nouvelle variable `OPERATOR_WEB_URL` (repli : l'app opérateur Vercel). Images : usage `produit-rewards`.
- **Console du club** (`+ components/editeur-paliers.tsx`) : la page Rewards gagne l'éditeur des paliers (seuil, nom, couleur, produits au choix, image déposée ou collée, « Partir des paliers types », dépense nécessaire affichée).
- **App opérateur** (`+ app/r/page.tsx`) : l'appareil photo ouvre la page de la récompense (connexion si besoin) : produit, palier, prénom du client, temps restant, **Remettre** / **Refuser** (motif facultatif) ; code de secours à taper.
- **App** : écran Rewards du lieu refait (solde disponible, frise des paliers avec éclairs franchis et cadenas, « Plus que 40 Éclairs pour… », récompense en cours, paliers en cartes de couleur avec l'icône du produit qui flotte, « Utiliser ») ; nouvel écran **Ta récompense** (QR code tournant relu toutes les 5 s, code de secours, compte à rebours, « Remis », « Annuler ») ; l'éclair à côté de l'avatar flotte sans fond rond. QR code encodé en JavaScript pur (`qrcode-generator` 2.0.4, MIT, sans dépendance) et dessiné avec `react-native-svg` déjà présent : **aucune build**, une mise à jour à distance suffit.
- **En ligne** : serveur `a11abf6` (CI verte, `/health` vérifié), console et app opérateur vérifiées sur Vercel ; mise à jour à distance publiée le 06/12 avec l'accord de Rémi (1.1.6 `a4e112f9`, 1.1.5 `038b5ec4`, `1.1.4 · ios` `69160f2c`, `1.1.3 · android` `2e352ded`).
- **Tests** : serveur 1 409/1 409 (dont `regles-recompenses.spec.ts`), intégration 259/259 (dont `rewards-paliers.int-spec.ts` : mise de côté, double « Remettre », une seule récompense sous deux appuis, refus/annulation/expiration, solde baissé, droits), typage et lint ; app 345/345, tsc, lint ; console 50/50, tsc, lint, build ; opérateur 36/36, tsc, lint, build. Écrans vus à l'aperçu web sur une fausse API locale.

## [docs] — 2026-12-06 — Rewards : les Éclairs se dépensent (paliers et frise), étude du programme Kingdom

- **Pourquoi** : Rémi veut s'inspirer du programme Kingdom de Burger King et a demandé ce qu'il rend. Étude (`+ brain/rewards/ETUDE_ECONOMIQUE_KINGDOM.md`) : 1 € = 2 couronnes, 7 paliers, couronnes dépensées et valables 6 mois ; au prix public, Burger King rend ≈ 10–12 % (15 % au premier palier), ≈ 3–4 % au prix coûtant ; notre chemin d'exemple rendait 6 %, premier cadeau au 4ᵉ match, bout du chemin après plus d'une saison. À la question « dépenser ou attendre ? », recommandation de dépenser ; Rémi : « on part sur la dépense avec la frise, quand il veut ».
- **Décision** (ADR-0021, point 4 bis ; audit § 4.4 et § 8) : des paliers par lieu, 2 ou 3 produits au choix chacun ; le client dépense les Éclairs d'un palier quand il veut, ou attend un palier plus haut ; « Utiliser » les met de côté 15 minutes, « Remettre » (l'opératrice) les débite, un refus ou un QR code expiré les rend. Plus de nouveau tour ; remise à zéro chaque saison. Le chemin sans dépense est écarté.
- **Aucun code changé** : l'étape 1 (gain, solde, historique) reste valable ; l'étape 2 ajoutera le mouvement `DEPENSE` et la mise de côté.

## [1.7.144] — 2026-12-06 — Console : Rewards en tête de Configuration ; « Mon lieu » perd l'ancienne fidélité et la carte Branding

- **Pourquoi** : Rémi, le 06/12, après avoir ouvert « le programme de fidélité » : « rien ne s'affiche ». En production, aucun lieu n'avait de programme Rewards ouvert : il avait coché la case « Activer le programme de fidélité » de « Mon lieu », l'ANCIENNE fidélité de la phase 20 (points sur les commandes payées par Stripe dans BreakEat, qui ne servent plus). Deux réglages du même nom, un seul qui marche. Rémi : « supprime-la si elle ne sert à rien. Mets le programme Rewards plus en avant dans Configuration. » Et la carte « Branding » (logo, couleur, sport, ligue, description) : « les paramètres de configuration, je les fais ailleurs déjà ».
- **Console du club** (`(admin)/organizations/[id]/page.tsx`) : la case « Activer le programme de fidélité » et ses deux taux disparaissent de « Mon lieu » ; le formulaire n'envoie plus ces champs (le serveur garde ce qui est en base ; seul le paiement BreakEat les lisait). La carte « Branding » disparaît entière, avec la phrase de la photo qui y renvoyait (« Un logo ? Mets-le plutôt dans URL du logo »). **Conséquence, choix de Rémi** : le logo, la couleur, le sport, la ligue et la description d'un club ne se changent plus depuis la console du club ; ce qui est en base reste et sert toujours (logo à défaut de photo, sport et ligue pour les blasons) ; le sport et la ligue se donnent à la création du club (back-office). Le serveur ne change pas (la route `PATCH …/branding` reste, le back-office s'en sert).
- **Menu** (`lib/nav.ts`, `(admin)/section/[slug]/page.tsx`) : « Rewards » passe en TÊTE de Configuration, sa phrase dit qu'on l'ouvre ici ; nouvelle option `enAvant` d'une entrée : sur la page de section, carte pleine largeur, teintée orange, bordure orange, pastille « Nouveau ».
- **Vérifié** : console `tsc` et lint ; page Configuration vue à l'aperçu local (Rewards en tête, pleine largeur). « Mon lieu » n'a pas pu être vue en local (elle lit le serveur) : à regarder sur la console en ligne.
- **À faire par Rémi** : ouvrir le programme sur la page **Rewards** (bouton « Ouvrir le programme »).

## [1.7.143] — 2026-12-05 — Rewards, étape 1 : les Éclairs d'un lieu, crédités à la remise Flaix

- **Pourquoi** : Rémi, le 05/12 : « Lance l'étape 1 des rewards ». L'ADR-0021 fixe la V1 : Éclairs sur le total TTC que Flaix remonte déjà, crédités quand l'opérateur Flaix marque la commande « remise », un plan par lieu, un éclair à côté du profil ; rien à demander à Flaix. L'étape 1 (audit § 8) pose le gain ; le chemin des récompenses, « Utiliser » et « Remettre » sont l'étape 2, après le design de Rémi.
- **Base** (`+ prisma/migrations/20261205_rewards_eclairs`) : `suivis_commandes_flaix.total_ttc_centimes` ; quatre tables `rewards_programmes` (le plan d'un lieu : nom, barème 1–1000 Éclairs par euro, date d'ouverture), `rewards_portefeuilles` (client × lieu × saison), `rewards_mouvements` (registre : GAIN, ANNULATION, CORRECTION, solde après), `rewards_credits_commandes` (clé = le jeton du suivi : une commande ne crédite qu'une fois). Clés `UUID`, contraintes `CHECK`. Rien de destructif.
- **Serveur** (`+ modules/rewards/`, `surveillance-commandes-flaix.service.ts`) : la surveillance garde `total.ttc` en centimes et complète un suivi qui ne l'avait pas (`completerLesTotaux`). Chaque minute, `RewardsService.balayer` crédite les suivis remis (14 jours) : lieu par le match importé, sinon par le lieu Flaix (ambigu → rien) ; plan ouvert et remise après l'ouverture → `floor(centimes × barème / 100)` Éclairs dans la saison de la remise (juillet → juin). Remise défaite → ANNULATION ; refaite → nouveau GAIN. Les cas sans Éclairs se notent une fois (`LIEU_INCONNU`, `PROGRAMME_FERME`, `AVANT_OUVERTURE`, `TOTAL_INCONNU`). Pourquoi un balayage : la remise est posée à quatre endroits de la surveillance ; le balayage idempotent ne dépend d'aucun. Routes : `GET /rewards/venues/:venueId` (visiteur : le plan ; connecté : total, saison, 30 mouvements), `GET /rewards/me`, et pour la console `GET`/`PUT /organizations/:orgId/venues/:venueId/rewards` (gérant du club, super admin relu en base ; un opérateur, un client ou un autre club : refusés). Le journal dit le numéro de commande, jamais le jeton.
- **Écart avec l'audit, assumé** : les Rewards ont leurs propres tables au lieu de faire passer `LoyaltyAccount` « par lieu » (audit § 7) — ce compte sert à la réservation de points avant le paiement Stripe (phase 20) : le toucher engageait un chemin de paiement pour rien.
- **Console du club** (`+ (admin)/rewards/page.tsx`, `nav.ts`, `admin-client.ts`) : « Rewards » dans Configuration : état, clients et Éclairs de la saison, nom du programme, barème (« Une commande de 12 € rapporte 120 Éclairs »), Ouvrir / Fermer. Rouvrir garde la date d'ouverture ; les commandes remises avant l'ouverture ou plan fermé ne rapportent rien.
- **App** (`+ screens/rewards-lieu.screen.tsx`, `+ screens/mes-rewards.screen.tsx`, `+ lib/rewards.ts`, `saison.screen.tsx`, `venue-discovery.screen.tsx`, `App.expo.tsx`) : sur l'écran du lieu, une pastille « ⚡ 1 660 Éclairs » (« Rewards » pour un visiteur) ouvre les Rewards du lieu : le total de la saison, comment gagner, l'historique. À côté de l'avatar de l'accueil, un éclair blanc ouvre « Mes Éclairs » (les lieux où le client en a). **Rien n'apparaît tant qu'aucun club n'a ouvert son programme** : la pastille demande un plan ouvert au lieu, l'éclair au moins un plan ouvert quelque part. Aucun module natif : **aucune build**, mise à jour à distance.
- **Tests** : `regles-rewards.spec.ts` (nouveau), `rewards-eclairs.int-spec.ts` (nouveau, 5, base réelle : un seul crédit sous deux balayages simultanés — 148 Éclairs pour 14,87 € à 10/€ —, remise défaite puis refaite, plan fermé / avant l'ouverture / lieu ambigu, droits, total gardé par la surveillance), `rewards.test.ts` (app). Serveur 1401/1401 (107 suites), intégration 253/253 (31 suites), `pnpm run typecheck`, lint, `pnpm db:verifier` ; console `tsc` et lint ; app 339/339 (41 suites), `tsc`, lint. Compte rendu : `brain/taches/2026-12-05-rewards-etape-1-eclairs.md`.
- **Limite** : le Dôme ne gagne rien tant que l'API Flaix ne rend pas ses commandes (BUG-2026-085).
- **En ligne le 05/12** : serveur `13850cd` (CI verte, `/health` = `origin/main`, route Rewards vérifiée en production). **Mise à jour à distance publiée** avec l'accord de Rémi : 1.1.6 `82bbdad0`, 1.1.5 `cee5dfef`, `1.1.4 · ios` `ae655536`, `1.1.3 · android` `7e067275`.

## [docs] — 2026-12-05 — Rewards : audit de phase 0 ; V1 sur le total TTC Flaix, un chemin par lieu (ADR-0021)

- **Pourquoi** : Rémi a déposé son cahier des charges « Rewards » (fidélité en Éclairs) et demandé ce qui est possible. Le moteur de fidélité existe (phase 20) mais ne voit que les commandes BreakEat, et toutes passent par Flaix : il fallait dire ce qui dépend de Flaix avant d'écrire une ligne. Rémi a tranché la remise : « il faut que ce soit l'opératrice qui ait 100 % des décisions » ; puis le périmètre : « pour le moment, on ne dépend pas de Flaix […] Flaix, on verra pour une V2 ». Deux versions de l'audit ont été corrigées le même jour : la première faisait attendre un webhook Flaix, la seconde faisait taper le montant par l'opératrice. Rémi : « Flaix fait remonter l'état de commande avec un prix total de la commande en TTC. L'application doit se baser sur ça pour donner les éclairs » ; et le plan est **par lieu**, avec un éclair à côté du profil. Puis : pas de remboursement en V1, QR code qui n'apparaît que quand le client active sa récompense, et les récompenses en **chemin** « comme un jeu vidéo » : chaque étape, à un total d'Éclairs, débloque un produit (pas de catalogue en V1) ; au bout du chemin, un nouveau tour ; tout personnalisable par le lieu.
- **Documents** (`+ brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md`, déplacé depuis la racine ; `+ brain/rewards/AUDIT_PHASE_0.md` ; `+ brain/rewards/MESSAGE_FLAIX.md` ; `+ brain/DECISIONS/ADR-0021-rewards-l-operatrice-decide.md`) : corrections du cahier (pas de Supabase, Flaix, BreakEat, `#FD4000`), audit de l'existant et des données Flaix, V1 (gain = total TTC Flaix × barème du lieu à la « remise », plan et portefeuille par lieu, éclair à côté du profil, « Remettre » au scan du QR code), point économique (1 % rendu), schéma proposé, découpage en étapes, arbitrages proposés, risques ; demandes à Flaix gardées pour la V2, à ne pas envoyer.
- **Aucun code, aucune migration, aucune mise à jour de l'app.**

## [1.7.142] — 2026-12-05 — Un client connecté voit ses initiales, plus une silhouette vide

- **Pourquoi** : Rémi, le 05/12 : « évitons d'avoir un profil vide, on dirait que la personne n'est pas connectée ». En haut de l'accueil, un client CONNECTÉ voyait la même silhouette grise qu'un visiteur. Deux choix posés à Rémi : l'avatar d'office (il retient **les initiales**, plutôt que des pictos à choisir) et la photo perso (**plus tard** : sur téléphone, elle demande le sélecteur de photos, un module natif, donc une build 1.1.7).
- **App** (`+ lib/initiales-client.ts`, `+ components/avatar-client.tsx`, `venue-discovery.screen.tsx`, `profile.screen.tsx`) : `initialesClient` prend la première lettre du prénom et du nom (« RN »), à défaut le premier et le dernier mot du nom affiché, à défaut la première lettre de l'e-mail. `AvatarClient` les pose sur un rond : blanc à lettres orange sur le bandeau orange de l'accueil (38 pt), orange à lettres blanches sur la carte du profil (72 pt, deux lettres au lieu d'une). Sans rien de lisible, la silhouette reste — elle veut dire « pas connecté ». Les lettres sont cachées aux lecteurs d'écran : le bouton dit « Mon profil ». Aucun changement serveur, aucune build : part en mise à jour à distance.
- **Tests** : `initiales-client.test.ts` (nouveau, 7 : prénom composé, particule, accents, adresse masquée d'Apple, rien du tout). App 335/335 (40 suites, sans cache), `tsc`, lint. Vu à l'aperçu web (export local, client simulé « Rémi Aperçu ») : « RA » blanc sur le bandeau, « RA » orange au profil.
- **Publié le 05/12** avec l'accord de Rémi (`dabe622`, CI verte, aucun match en cours) : 1.1.6 `082792ca`, 1.1.5 `5a0618d6`, `1.1.4 · ios` `8ff0135f`, `1.1.3 · android` `c14f474c`.
- **Photo perso — pour la build 1.1.7** (décision de Rémi) : ajouter `expo-image-picker` (natif, monter `version`), un usage `avatar` au dépôt R2 (`modules/images`, aujourd'hui réservé aux clubs), une colonne `users.avatar_url` (migration), et « Changer ma photo » au profil ; `AvatarClient` montrera la photo quand elle existe, les initiales sinon.

## [1.7.141] — 2026-12-05 — L'affiche reprend toute la tuile du calendrier ; la carte « Commander » garde la petite

- **Pourquoi** : Rémi, le 05/12 : « Je t'avais demandé de rétrécir l'image dans l'onglet du lieu pour commander. Toi, tu as rétréci les deux images. » En 1.7.124 (04/12), l'affiche avait été réduite à DEUX endroits : dans la carte du bouton « Commander » (44 points, demandé) ET dans la tuile du calendrier qui présente l'événement (88 points au lieu de 120, pas demandé). Les affiches du Dôme sont en portrait (Flaix, 1080 × 1350) : dans la tuile, elles tombaient à 70 × 88 points.
- **App** (`screens/saison.screen.tsx`, `TuileMatch`) : l'affiche d'une tuile est de nouveau bornée à `HAUTEUR_AFFICHE_TUILE` (120 points, toute la case). La carte « Commander » ne change pas (`TAILLE_VIGNETTE_CARTE`, 44 points, à côté du titre). Le blason d'un club reste à 88 dans sa tuile.
- **Vérifié à l'aperçu web** (export local, fiche réelle du Dôme et vraies affiches Flaix, 375 pt) : tuiles Orelsan et PLK à 94 × 118, carte « Commander » à 33 × 42. App 328/328 (39 suites, sans cache), `tsc`, lint.
- **Publié le 05/12** avec l'accord de Rémi (`63a3ac6`, CI verte, aucun match en cours), avec 1.7.140 : 1.1.6 `4204bf4f`, 1.1.5 `4b046642`, `1.1.4 · ios` `7d4ebb31`, `1.1.3 · android` `6187ed73`.

## [1.7.140] — 2026-12-05 — « Récupérées » : un seul fil par date, annulées comprises

- **Pourquoi** : Rémi, le 05/12 : « Je ne veux pas que tu mettes les commandes annulées plus basses. Je veux que ce soit dans l'ordre de l'heure et de la date de commande et que les commandes se suivent, qu'elles soient annulées ou validées et pas mises de côté. Comme ça, je n'ai pas besoin de chercher ce qui s'est passé dans mes commandes. » Depuis 1.7.92, l'onglet « Récupérées » montrait les récupérées, puis les annulées et restituées dans une section à part, en bas : une commande annulée ce matin (la n° 1004 de son essai) tombait sous des commandes récupérées de novembre.
- **App** (`lib/onglets-commandes.ts`, `order-history.screen.tsx`) : `rangerLesCommandes` trie TOUTES les commandes (BreakEat et Flaix mêlées) par date de commande, la plus récente en tête, puis les répartit : « En cours » d'un côté, toutes les autres de l'autre — récupérées, annulées et restituées mêlées, sans titre de section. Chaque ticket dit lui-même ce qu'il est (« Annulée » en rouge, talon gris, numéro barré). `SectionList` devient `FlatList` ; `titreDesAutres` et le style du titre disparaissent. Le nom de l'onglet (« Récupérées », choix de Rémi du 30/11) et « En cours » ne changent pas. **Règle d'affichage changée à la demande de Rémi**, aucune règle métier.
- **Tests** : `onglets-commandes.test.ts` réécrit (7 : une annulée plus récente passe devant les récupérées, une date illisible en dernier, aucune commande ne disparaît). App 328/328 (39 suites, sans cache), `tsc`, lint. Vu à l'aperçu web (export local, 5 commandes simulées, 375 pt) : n° 1004 annulée (5 déc.), 3 récupérée, 2 annulée (4 déc.), 998 récupérée (2 déc.), 1 récupérée (1 déc.).
- **Documents** : compte rendu de l'incident du Dôme (`brain/taches/2026-12-05-incident-commandes-flaix-dome.md`, chronologie heure par heure, pistes écartées) ; REPRISE regroupe ses douze notes éparses en un seul bloc.
- **Publié le 05/12** avec l'accord de Rémi (`63a3ac6`, CI verte, aucun match en cours), avec 1.7.140 : 1.1.6 `4204bf4f`, 1.1.5 `4b046642`, `1.1.4 · ios` `7d4ebb31`, `1.1.3 · android` `6187ed73`.

## [1.7.139] — 2026-12-05 — La liste Flaix dit la date brute de ses premières commandes

- **Pourquoi** : « Liste Flaix lue » du compte Gmail de Rémi (13:17, Paris) : **1 commande rendue par Flaix, lieu « Stade Marie-Marvingt », aucune de moins de 30 min** — alors que sa commande du Dôme a 9 min. Rémi confirme que l'e-mail enregistré chez Flaix est le bon, et Flaix que l'API couvre toutes les commandes. Hypothèse : c'est la commande du Dôme, avec une DATE mal lue (fuseau ou format) et un nom de lieu Flaix inattendu. Elle ne serait alors ni « en cours » (moins de 12 h) dans « Mes commandes », ni repérée après le paiement (passée après l'ouverture de la page), et sortirait des 50 plus récentes gardées pour un compte chargé (hotmail, 12:34).
- **Serveur, journal seulement** (`premieresDeLaListe`) : « Liste Flaix lue » ajoute les trois premières commandes : numéro, date BRUTE telle que Flaix l'écrit, état, « en cours » ou non, lieu / événement.
- **Tests** : `diagnostic-suivi-flaix.spec.ts` (+1). Serveur 1393/1393 (106 suites), `pnpm run typecheck`, lint.

## [1.7.138] — 2026-12-05 — « Mes commandes » dit ce que Flaix a rendu

- **Pourquoi** : essai de Rémi au Dôme, compte Gmail neuf, 13:08 (heure de Paris). « Lien de commande Flaix (PLK) : client connecté, e-mail transmis ; champs remplis : prénom, nom, e-mail, téléphone » — le lien est complet. Paiement confirmé par Flaix dans l'app… et AUCUNE ligne « Suivi demandé » : l'app n'a pas trouvé la commande, ni par l'adresse, ni par le message de la page, ni dans la liste du client. Rien dans « Mes commandes ». Avec le compte hotmail (12:34), le suivi était demandé mais la commande manquait dans la liste. Même conclusion : la liste Flaix du client ne contient pas les commandes du Dôme.
- **Serveur, journal seulement** (`flaix.controller.ts`, `GET /flaix/mes-commandes` ; `diagnostic-suivi-flaix.ts` → `resumeDeLaListe`) : à chaque lecture FRAÎCHE chez Flaix (pas depuis le cache de 5 s), « Liste Flaix lue (empreinte) : N rendue(s) par Flaix, M gardée(s) ; moins de 30 min : … ; lieux : … » ; « Liste Flaix NON lue … Flaix injoignable » sinon.
- **Tests** : `diagnostic-suivi-flaix.spec.ts` (+1). Serveur 1392/1392 (106 suites), `pnpm run typecheck`, lint.

## [1.7.137] — 2026-12-05 — Le journal dit les lieux de la liste Flaix et les champs remplis du lien

- **Pourquoi** : Rémi précise que l'Aréna d'Aix marche AVEC Stripe et un paiement réel — la piste « retour de Stripe » s'affaiblit. Ce qui distingue le Dôme : sa page Flaix (`/o/plk`) et, peut-être, son COMPTE Flaix. BreakEat lit les commandes avec UNE clé d'API Flaix : si elle ne couvre pas le compte du Dôme, aucune commande du Dôme n'apparaît jamais, quel que soit le client — exactement ce qu'on voit (50 commandes rendues, aucune du Dôme). Et Rémi demande si le lien du Dôme fait bien remonter e-mail, téléphone, prénom et nom.
- **Serveur, journal seulement** : le suivi refusé ajoute « lieux de la liste : Aréna d'Aix (30), Le Mans (12)… » (`lieuxDeLaListe`) ; « Lien de commande Flaix » ajoute « champs remplis : prénom, nom, e-mail, téléphone » (`champsRemplisDuLien`, les noms des champs, jamais leurs valeurs). Le lien est construit de la même façon pour tous les lieux (`completerLienFlaix`).
- **Tests** : `diagnostic-suivi-flaix.spec.ts` (+1), `empreinte-email.spec.ts` (+2 — dont une étiquette `[#firstname]` non remplie, qu'une première écriture comptait remplie). Serveur 1391/1391 (106 suites), `pnpm run typecheck`, lint.

## [1.7.136] — 2026-12-05 — Dôme, paiement réel : le suivi refusé dit ce que la liste contient

- **Pourquoi** : commande RÉELLE de Rémi au Dôme (PLK), payée par Stripe, le 05/12 à 11:34 UTC. « Lien de commande Flaix (PLK) : client connecté, e-mail transmis » ; puis quatre fois « Suivi … pas (encore) dans la liste Flaix du client (50 commande(s) lue(s), e-mail `même empreinte`) ». L'adresse part et revient la même ; Flaix répond ; mais la commande payée n'est pas trouvée sous le jeton que l'app demande. À l'Aréna d'Aix (paiement au retrait), 1011 et 1012 sont suivies en 1 à 5 s.
- **Serveur, journal seulement** (`flaix/diagnostic-suivi-flaix.ts`) : la ligne du suivi refusé ajoute combien de commandes Flaix a RENDUES (avant le plafond de 50), la FORME du jeton demandé (longueur, 3 premiers caractères — un identifiant Stripe commence par « cs_ » ou « pi_ »), les commandes de MOINS DE 30 MIN de la liste (numéro, lieu, âge) et les dates illisibles. Départage : une récente du Dôme présente → l'app a lu un autre jeton que celui de la liste (retour de Stripe) ; aucune → Flaix ne la liste pas.
- **Tests** : `diagnostic-suivi-flaix.spec.ts` (nouveau, 4). Serveur 1388/1388 (106 suites), `pnpm run typecheck`, lint.

## [1.7.135] — 2026-12-05 — Webhooks : joker nommé pour Express 5 ; les vieilles commandes écartées ne crient plus

- **Pourquoi** : Rémi relève au démarrage « Unsupported route path: "webhooks/(.*)" … Attempting to auto-convert ». Depuis Express 5 (`path-to-regexp` 8), un joker doit être nommé ; `/webhooks/stripe` et `/webhooks/flaix` ne restaient hors de `/api/v1` que grâce à la conversion automatique de NestJS.
- **Serveur** : `setGlobalPrefix('api/v1', { exclude: ROUTES_HORS_PREFIXE })`, avec `webhooks/*path` (`common/helpers/routes-hors-prefixe.ts`). `routes-hors-prefixe.spec.ts` monte une vraie application Nest sur un port libre : `POST /webhooks/stripe` et `/webhooks/flaix` → 200 à la racine, 404 sous `/api/v1` ; `/health` à la racine ; le reste sous `/api/v1`. Avertissement vérifié absent (0 occurrence, journaux Nest allumés).
- **Les 11 commandes écartées du compte de Rémi** (journal 1.7.134) : « 11 sans jeton, la plus récente passée le 2026-06-29 » — d'avant les jetons Flaix, sans conséquence. Le journal ne passe donc en avertissement que si une écartée a moins de 7 jours ou pas de date (`aUneEcarteeRecente`) ; sinon en `debug`.
- **Tests** : `routes-hors-prefixe.spec.ts` (nouveau, 4), `commandes-ecartees.spec.ts` (+2). Serveur 1384/1384 (105 suites), `pnpm run typecheck`, lint.

## [1.7.134] — 2026-12-05 — Les commandes Flaix écartées disent pourquoi

- **Pourquoi** : essai de Rémi du 05/12 (commande 1011 sans paiement, suivie en 5 s — la piste du paiement est écartée) ; le journal disait aussi « 11 sur 78 écartée(s) (jeton ou date illisible) ». Pour savoir si ce sont de vieilles commandes ou un format Flaix changé, il faut la raison.
- **Serveur, journal seulement** (`flaix/commandes-client-flaix.service.ts` → `pourquoiEcartee`, `resumeDesEcartees`) : « 11 sur 78 écartée(s) : 9 sans jeton, 2 jeton hors format (longueur 6, caractères « . »), la plus récente passée le 2026-11-20 ». Jamais le jeton. `convertir` lit la même règle (une seule source).
- **Tests** : `commandes-ecartees.spec.ts` (nouveau, 6). Serveur 1378/1378 (104 suites), `pnpm run typecheck`, lint.

## [1.7.133] — 2026-12-04 — « 0 commande lue » chez Flaix : les journaux qui manquaient ; CI réparée

- **Pourquoi** : le 04/12 au soir, Rémi relève de nouveau « commande pas (encore) dans la liste Flaix du client (0 commande(s) lue(s)) » (17:50 → 19:09 UTC), et rien dans « Mes commandes ». La correction 1.7.121 (session expirée) est en ligne : la cause est donc ailleurs, et aucun journal ne disait si l'e-mail était parti dans le lien Flaix. Règle du dépôt : diagnostiquer par les journaux.
- **Serveur, journaux seulement (aucune règle changée)** : `GET /venues/:id/evenements/:eventId/commande` écrit « Lien de commande Flaix (match) : client connecté / SANS SESSION, e-mail transmis (`empreinte`) / ABSENT du lien » ; le suivi refusé ajoute « e-mail `empreinte` » et « Flaix INJOIGNABLE » quand c'est le cas. L'**empreinte** (`common/helpers/empreinte-email.ts`) = 8 caractères d'un hachage + le domaine (`3f2a91c0@privaterelay.appleid.com`) : on compare les deux lignes sans écrire l'adresse.
- **CI rouge sur `e23324f`** : le premier rendu de `sac-kraft.test.tsx` charge React Native (~4 s sans cache) et dépassait la limite de 5 s de Jest quand toutes les suites tournent ensemble. Limite portée à 30 s pour ce fichier. Reproduit en local avec `--no-cache`, puis 326/326.
- **Suite (05/12, nuit), après deux audits rangés dans `brain/audits/` avec leur réponse** : la lecture Flaix dit combien de commandes brutes elle a ÉCARTÉES (jeton ou date illisible) — un format Flaix changé ne passe plus pour « 0 commande » ; « Note ta commande » résout les noms de lieu UNE FOIS PAR LOT (deux lectures au plus pour 100 rappels, au lieu de deux par rappel) ; « Voir les mois suivants » porte une flèche, plus un indicateur qui tournait au repos.
- **Publié** (05/12, accord de Rémi) : mise à jour à distance sur les quatre versions — 1.1.6 `b0cb28f9`, 1.1.5 `d0ff673f`, 1.1.4 `377f4b45` (iOS), 1.1.3 `14be4327` (Android). Le serveur est en ligne depuis le push (`/health` = `5952705`).
- **Tests** : `empreinte-email.spec.ts` (nouveau, 5). Serveur 1372/1372 (103 suites), `pnpm run typecheck`, lint ; app 326/326 sans cache, `TZ=UTC CI=true`.

## [1.7.132] — 2026-12-04 — « Note ta commande » dit le lieu ; les avis disent lieu et buvette ; le calendrier du lieu par deux mois ; un sac kraft quand rien n'est en cours

- **Pourquoi** : quatre demandes de Rémi (04/12, capture de la notification à l'appui).
- **« Note ta commande »** (serveur, `flaix/lieu-commande-flaix.ts` → `texteRelanceNote`, `surveillance-commandes-flaix.service.ts`) : « Commande n° 1010 chez **Le Dôme de Marseille** » au lieu de « chez Buvette J » — le nom de NOTRE lieu, trouvé par le match importé (`Event.flaixEventId`), sinon par le lieu Flaix (`Venue.flaixVenueId`). Deux noms possibles pour un même repère : aucun, et la buvette comme avant. Une lecture ratée ne coûte pas le rappel. En ligne au déploiement du serveur, sur toutes les versions de l'app.
- **Les avis disent le lieu ET la buvette** (serveur, `stats.service.ts` : `getOrgRatings` et `getToutesLesNotes` rendent `lieu`) : « Le Dôme de Marseille · Buvette J » dans « Avis » de la console du club et dans « Tous les avis » du back-office. Avis BreakEat : le lieu de l'avis, sinon celui de la commande ; avis Flaix : même rattachement que la notification.
- **Calendrier du lieu par deux mois** (app, `lib/calendrier-saison.ts` → `MOIS_PAR_PAGE`, `doitMontrerLaSuite` ; `saison.screen.tsx`) : l'écran ne construit que les deux premiers mois (ceux qui ont des événements), leurs tuiles et leurs images ; deux de plus dès que le doigt approche du bas (400 px avant), ou tout de suite si l'écran n'est pas rempli. Un lien « Voir les mois suivants » reste pour le lecteur d'écran. La saison arrive toujours entière du serveur : c'est du texte, léger ; ce qui pesait, c'étaient les tuiles et leurs images. Vu à l'aperçu web (375 pt, saison simulée de 7 mois) : 2 mois à l'ouverture, puis 4, puis 6 en défilant.
- **« Aucune commande en cours »** (app, `components/sac-kraft.tsx`) : un **sac kraft** dessiné (anses, rabat, soufflet, l'éclair orange de la marque) qui flotte doucement sur le blanc, avec une ombre au sol — à la place du ticket dans son rond orange pâle. Immobile si le téléphone demande de réduire les animations ; caché au lecteur d'écran. Le tracé de l'éclair est désormais exporté par `pastille-suivi.tsx` (`ECLAIR`). Vu à l'aperçu web.
- **Tests** : serveur — `lieu-commande-flaix.spec.ts` (nouveau, 8 : lieu par le match, par le lieu, le match l'emporte, deux noms → aucun, texte avec lieu / buvette / rien) ; intégration — `avis-flaix.int-spec.ts` vérifie le `lieu` des avis (club et back-office). App — `sac-kraft.test.tsx` (nouveau, 3), `calendrier-saison.test.ts` (+4). Serveur 1367/1367 (102 suites), `pnpm run typecheck`, lint ; intégration 248/248 (30 suites, base neuve) ; app 326/326 (39 suites), `tsc`, lint ; consoles admin et back-office : `tsc`, lint.

## [1.7.131] — 2026-12-04 — Écran verrouillé : le fil des étapes du ticket, le logo posé sans fond, « min » après le décompte (build 1.1.6)

- **Pourquoi** : demandes de Rémi sur iPhone (1.7.130) : la Live Activity de l'écran verrouillé devait montrer le même fil que le ticket (reçu → flamme → coche), avec « En préparation » en entier. Sur la maquette : « mon logo posé sans arrière-plan » (plus de disque orange pâle), et « 12:30 » se lisait comme une heure → « min ».
- **Natif seulement** (`targets/live-activity/BreakEatLiveActivity.swift`) — **visible à la build 1.1.6**, pas par mise à jour à distance :
  - `FilEtapes` remplace `ProgressTrack` (la jauge et ses mots « Commandée / Préparation / Prête ») : trois ronds de 22 (reçu jaune, flamme orange, coche verte) reliés par deux barres, le mot à droite — « Envoyée », « En préparation », « En retard », « Prête ! », « Récupérée ». Pendant la préparation, la barre verte est en tirets. **Rien ne bouge** : une Live Activity n'a pas d'animation en boucle. Le symbole `receipt` n'existe qu'à partir d'iOS 17 : avant, une feuille (`doc.text.fill`). Le fil reste masqué pour une commande annulée, et pour une commande BreakEat prête avec le bouton « je suis là » (hauteur : iOS rogne au-delà d'environ 160).
  - Le logo est posé sur le blanc, sans disque teinté (42 de côté ; un symbole d'état, 30).
  - Le décompte de l'écran verrouillé dit « 12:30 min » / « avant retrait » ; dans la Dynamic Island ouverte, « min restantes » sous le chiffre.
- **Décompte d'une commande Flaix : aucun, et c'est voulu** (`etat-widget-flaix.ts`) : Flaix donne une heure de retrait FIGÉE à la commande (`retraitPrevu`) et une heure affichée (`retraitAffiche`) dont on ne sait pas si elle suit la file ; un minuteur faux serait pire que pas de minuteur. Il viendra avec l'`estimatedReadyAt` vivant demandé à Flaix (flux des commandes, cahier des charges).
- **Vérifications** : maquette validée par Rémi ; accolades et parenthèses équilibrées. **Le Swift n'est pas compilé ici** (pas de Mac) : la build EAS le compilera — une erreur ferait échouer la build (une des 15 du mois).

## [1.7.130] — 2026-12-04 — « Reçue » devient « Commande envoyée » dans la Live Activity

- **Pourquoi** : demande de Rémi, suite de la 1.7.129 — le même mot partout. « Reçue » pouvait se lire « j'ai reçu ma commande » (sujet ouvert depuis le 30/11). Mot choisi : **« Envoyée »**, comme sur le ticket.
- **Serveur — en ligne dès le déploiement** (`live-activity/live-activity.service.ts` → `WIDGET_LABELS.CREATED`, `flaix/etat-widget-flaix.ts` → `LIBELLES.CREATED`) : la phrase longue de la Live Activity d'une commande payée, BreakEat comme Flaix, devient « Commande envoyée ». Elle arrive avec la prochaine mise à jour de l'activité, **sur toutes les builds déjà installées**.
- **App — mise à jour à distance** (`lib/live-activity-tracking.ts`, `screens/order-tracking.screen.tsx`) : la phrase avec laquelle l'app démarre l'activité (avant la première mise à jour du serveur) ; l'écran de suivi dit « Ta commande est envoyée. En attente de confirmation du stand. ».
- **Natif — prochaine build (1.1.6)** (`targets/live-activity/BreakEatLiveActivity.swift`, `modules/live-activity/ios/LiveActivityModule.swift`) : le mot court de la Dynamic Island devient « Envoyée », et l'accent de l'activité est **jaune** (#CA8A04) tant que la commande n'est pas en préparation, comme le ticket (souhait de Rémi du 26/11). Jusqu'à cette build, la Dynamic Island dit encore « Reçue ».
- **Tests** : serveur — commande payée → « Commande envoyée » ; Flaix en file → « Commande envoyée », état inconnu → « Commande envoyée », aucune phrase ne contient « reçue » (`flaix/etat-widget-flaix.spec.ts`, nouveau). Les nouveaux tests échouent sur l'ancien code (4). Serveur 1359/1359 (101 suites), `pnpm run typecheck`, lint ; app 319/319 (38 suites), `tsc`, lint. Le Swift n'est pas compilé ici (pas de Mac) : il le sera à la build EAS.
- **Déploiement** : serveur en ligne le 04/12 (CI verte, `/health` = `d3ee3fe`) ; app **publiée le 04/12** avec l'accord de Rémi (aucun match en cours) : 1.1.5 `bd45dcbb`, `1.1.4 · ios` `0cf69496`, `1.1.3 · android` `93c9f06c`. Vu par Rémi sur iPhone : la phrase a changé ; la Dynamic Island dit encore « Reçue » (build 1.1.6, attendu).

## [1.7.129] — 2026-12-04 — Le ticket montre les trois étapes de la commande ; « Reçue » devient « Envoyée »

- **Pourquoi** : demande de Rémi — trois petites icônes sur le ticket pour suivre la commande, sans alourdir la partie blanche, et le mot « Reçue » remplacé (un client pouvait le lire « j'ai reçu ma commande », sujet ouvert depuis le 30/11). Quatre maquettes proposées ; Rémi a choisi la **D, « le fil dit tout »**, et demandé moins de blanc jusqu'à « Voir le détail ».
- **App** (`components/suivi-etapes.tsx`, `screens/order-history.screen.tsx`) : sur un ticket EN COURS (BreakEat comme Flaix), la ligne d'état laisse la place au **fil des étapes** — reçu, barre, flamme, barre, coche — avec le mot à droite : « Envoyée » (jaune), « Préparation » (orange), « Prête ! » (vert). Le prix remonte sur la ligne « Retrait à 15:41 ». La flamme ondule pendant la préparation, la barre verte avance vers la coche, la coche arrive d'un petit rebond ; rien ne bouge si le téléphone demande de réduire les animations. Le fil est caché au lecteur d'écran (le ticket dit déjà l'état). Les tickets récupérés, annulés ou restitués ne changent pas.
- **« Reçue » → « Envoyée »** sur le ticket et dans ce que lit le lecteur d'écran. **Pas encore** dans la Live Activity (texte du serveur) ni la Dynamic Island (natif : prochaine build).
- **Moins de blanc** : le lien « Voir le détail » fait 26 de haut au lieu de 36 ; sa zone de toucher reste de 44 (`hitSlop`).
- **Vu à l'aperçu web** (export local, trois commandes simulées dans la page, écran de 375) : à 22 points de rond et « En préparation », le mot passait sous le fil, puis les barres devenaient trop courtes pour voir la barre verte avancer → ronds de 20, mot « Préparation ». L'animation de la barre a été vue en mouvement. **Pas vu sur iPhone.**
- **Tests** : `components/__tests__/suivi-etapes.test.tsx` (8 : étapes, barres, mots, rendu, caché au lecteur d'écran). App 319/319 (38 suites), `tsc`, lint.
- **Publié le 04/12** avec l'accord de Rémi (`d73b8cf`, CI verte, aucun match en cours) : 1.1.5 `d1d2877a`, `1.1.4 · ios` `2631d007`, `1.1.3 · android` `6fd71a56`.

## [1.7.128] — 2026-12-04 — Le reçu Flaix et son « Fermer » mènent vraiment à « Mes commandes »

- **Pourquoi** : essai de Rémi sur iPhone avec la 1.7.127 — après le paiement, l'app restait sur le reçu Flaix (« commande envoyée »), et « Fermer » laissait sur la page Flaix (BUG-2026-084).
- **Cause, lue dans la page Flaix** : au reçu, la page envoie `{ source: 'flaix', type: 'order_created', order }` ; « Fermer » envoie `{ source: 'flaix', type: 'closed' }` puis remet la page à zéro. Les deux partent vers `window.parent`, prévu pour une page qui l'intègre en `iframe` : dans l'app, la page est seule, le message lui revient et n'en sort pas. `window.close()`, que l'app attendait, n'est jamais appelé. Et le reçu s'affiche sans chargement de page : la relecture de la liste, déclenchée 3 s après un chargement, ne partait pas.
- **App** (`lib/suivi-commande-flaix.ts`, `components/relais-flaix.native.tsx`) : le script injecté dans la page (`INTERCEPTION_PAGE_FLAIX`) écoute ces messages — seulement ceux que la page s'envoie à elle-même — et les relaie à l'app. De la commande, il ne transmet que ses liens de suivi et de reçu (l'app en tire le jeton) ; **jamais l'e-mail** qu'elle porte aussi. Au reçu : suivi de la commande tout de suite, puis « Mes commandes » **4 s** après, le temps de lire le reçu. « Fermer » : « Mes commandes » tout de suite. Une deuxième commande sur la même page renvoie de nouveau ; page quittée avant les 4 s : pas de renvoi.
- **Tests** : script injecté exécuté sur une fausse page (relais du reçu sans l'e-mail, de « Fermer » et de `window.close()`, autres messages et cadres étrangers ignorés), jeton tiré des liens ; relais rendu : délai de 4 s, reçu sans jeton (liste relue), « Fermer » immédiat et unique, deuxième commande, page quittée. Les nouveaux tests échouent sur la 1.7.127. App 311/311 (37 suites), `tsc`, lint. **Pas vu sur téléphone.**
- **Limite** : si Flaix renomme ces messages, le renvoi s'arrête (la détection par la liste reste). Version web inchangée.
- **Publié le 04/12** avec l'accord de Rémi (`74119b3`, CI verte, aucun match en cours) : 1.1.5 `9d190562`, `1.1.4 · ios` `932df221`, `1.1.3 · android` `9d7c7c6e`.

## [1.7.127] — 2026-12-04 — Commande Flaix passée : le client arrive sur « Mes commandes »

- **Pourquoi** : demande de Rémi. Après avoir payé sur la page Flaix, le client restait sur cette page ; seul le bouton « Fermer » de Flaix (quand il appelle `window.close()`) menait à « Mes commandes », où l'attendent son ticket et le suivi.
- **App** (`components/relais-flaix.native.tsx`) : dès que la commande payée est reconnue — message de la page, adresse `…/orders/<jeton>`, ou liste du client relue après le paiement —, l'app pousse « Mes commandes » par-dessus la page. Une seule fois par ouverture de la page ; seulement l'app à l'écran (en arrière-plan, la détection revient au retour) et la page encore ouverte (la relecture faite à sa fermeture n'emmène pas le client ailleurs). La page reste montée dessous : le suivi et le démarrage de la Live Activity continuent. Quand le suivi a abouti, « Mes commandes » se relit (Flaix peut lister la commande quelques secondes après).
- **Prudence** : si la liste lue à l'ouverture de la page a échoué (réseau), une commande reconnue dans la liste n'emmène PAS le client — une commande passée juste avant pourrait passer pour la nouvelle et l'interrompre au milieu d'une deuxième commande. Elle est quand même suivie.
- **Web** : inchangé (la page Flaix y est une `iframe` d'un autre domaine, dont l'app ne voit rien).
- **Tests** : `components/__tests__/relais-flaix-renvoi.test.tsx` (8 tests, rendu réel du relais) ; les 4 tests du renvoi échouent sur l'ancien relais, et chaque garde retirée fait échouer son test. App 301/301 (37 suites), `tsc`, lint. **Pas vu sur téléphone.**
- **Publié le 04/12** avec l'accord de Rémi (`3ccd1ff`, CI verte, aucun match en cours) : 1.1.5 `67c19e41`, `1.1.4 · ios` `d2fe7349`, `1.1.3 · android` `e6c338bc`.

## [1.7.126] — 2026-12-04 — Réseau de stade : une panne pendant le renouvellement de session ne déconnecte plus le client

- **Pourquoi** : audit Codex du 04/12 (`brain/audits/AUDIT_SESSION_COMMANDE_FLAIX_10_15_20_MIN_1_7_125_2026-12-04.md`, réponse à côté). Quand le jeton d'accès (15 min) expire, l'app le renouvelle. Si ce renouvellement n'obtenait pas de réponse — réseau du stade qui lâche, 5xx, attente sans fin —, l'app le prenait pour un refus et **effaçait la session** : le client était déconnecté en plein match. Et côté serveur, l'ancien jeton de renouvellement était supprimé avant la réponse : une réponse perdue laissait l'app avec un jeton déjà mort, même résultat (BUG-2026-083).
- **App** (`lib/api/mobile-api.ts`) : le renouvellement rend `ok`, `refuse` (400, 401, 403 : seule cause de déconnexion) ou `panne` (réseau, délai de 10 s dépassé, 5xx, 429). Sur une panne : deux essais à 1,5 s d'écart, puis la session est GARDÉE et l'écran reçoit « Connexion instable : réessaie dans un instant. » (503).
- **Serveur** (`auth/auth.service.ts`, ADR-0020) : à la rotation, l'ancien jeton de renouvellement reste valable **60 s** (`GRACE_ROTATION_MS`) au lieu d'être supprimé — une réponse perdue se rejoue. Révocations (déconnexion, mot de passe, suppression de compte) inchangées. Deux renouvellements simultanés passent tous les deux. **Règle de sécurité modifiée** : un jeton volé reste utilisable 60 s après un usage légitime (pratique courante).
- **Tests** : app — renouvellement réussi, panne réseau (session gardée, deux essais), 502 puis succès, refus 401 (session effacée) ; serveur — grâce posée à la première rotation, réponse rejouée dans la grâce, révocation entre lecture et rotation (401), après la grâce (refusé, supprimé). App 293/293, serveur 1355/1355, intégration 248/248 (base neuve), typage, lint.
- **Déploiement** : serveur en ligne le 04/12 (CI verte, `/health` = `b1050fe`) ; app **publiée le 04/12** avec l'accord de Rémi (aucun match en cours) : 1.1.5 `98450561`, `1.1.4 · ios` `3f99b27a`, `1.1.3 · android` `ad1f815b`.

## [1.7.125] — 2026-12-04 — Un renouvellement de session n'est plus compté comme une connexion

- **Pourquoi** : réaudit Codex de 1.7.123 (`brain/audits/REAUDIT_NOTIFICATIONS_REMONTEE_FLAIX_1_7_123_2026-12-04.md`, qui retire ses deux réserves précédentes). L'effet de connexion d'`App.expo.tsx` suivait `[token]` : le jeton d'accès change à chaque renouvellement de session (15 min), et l'effet se relançait en entier — une visite `LOGIN` de plus dans la fréquentation, les favoris renvoyés, la cloche relue, tous les écouteurs recréés (BUG-2026-082).
- **App** (`App.expo.tsx`) : l'effet suit le **compte connecté** (`user.id`, ou « connecté » pour une session restaurée sans compte enregistré). Il se relance à la connexion, à la déconnexion et au changement de compte — qui réinscrit toujours le jeton push pour le nouveau compte (1.7.123) —, plus au renouvellement de session.
- **Documentation** (`apps/mobile/PREVIEW.md`) : disait encore que `App.expo.tsx` n'était qu'un aperçu et que `index.js`/`App.tsx` étaient l'entrée native de production — l'inverse de la réalité (CLAUDE.md § 7). C'est ce qui avait fait chercher les branchements au mauvais endroit. Corrigé.
- **Tests** : app 289/289, `tsc`, lint (`src/` et `App.expo.tsx`). Aucun test ne monte `App.expo.tsx` (relevé par Codex) : comportement vérifié à la lecture. **Pas vu sur téléphone.**
- **Publié le 04/12** avec l'accord de Rémi (`ed9664c`, CI verte, aucun match en cours) : 1.1.5 `d776c906`, `1.1.4 · ios` `a19cb429`, `1.1.3 · android` `a8e3d704`.

## [1.7.124] — 2026-12-04 — L'écran du lieu : le mois en cours et la suite, l'affiche à la taille d'un blason

- **Pourquoi** : demande de Rémi (capture du Dôme de Marseille, 04/12) pour alléger l'ouverture de l'écran d'un lieu. Les mois passés (« Novembre », Disney en Concert) s'affichaient encore avec leurs images ; et l'affiche d'un concert prenait toute la largeur de la carte du match, alors que la tuile juste au-dessus la montrait déjà.
- **App — mois passés** (`lib/calendrier-saison.ts` → `aPartirDuMoisCourant`, `screens/saison.screen.tsx`) : seuls le mois en cours (entier) et les suivants s'affichent ; un événement encore ouvert à la commande reste, même d'un mois passé. Leurs images ne se chargent plus. L'en-tête (« Prochain événement dans … ») et le choix par défaut ne changent pas. **Règle d'affichage nouvelle**, décidée par Rémi.
- **App — affiche** : dans une tuile, l'affiche est bornée à 88 points de haut, la taille d'un blason (au lieu de 120) ; dans la carte du match, elle se pose en petit à côté du titre, dans la case du blason (44 points de haut), au lieu de toute la largeur. Les tuiles d'un club sportif ne bougent pas.
- **Tests** : mois passés retirés, mois en cours entier, événement ouvert gardé, 1er du mois à minuit. App 289/289, `tsc`, lint. **Rendu non vu** : l'aperçu web local n'atteint pas le serveur de production (CORS) ; à regarder sur téléphone.
- **Publié le 04/12** avec l'accord de Rémi (`b0bfeea`, CI verte, aucun match en cours) : 1.1.5 `e8465676`, `1.1.4 · ios` `c81f9e25`, `1.1.3 · android` `18f99698`.

## [1.7.123] — 2026-12-04 — Changement de compte : la génération du jeton push change après la pose du nouveau jeton

- **Pourquoi** : en revérifiant le réaudit Codex de 1.7.122 (ses deux réserves ne tenaient pas : `enregistrerPush()` et l'écouteur sont branchés dans `App.expo.tsx`, effet `[token]`), une fenêtre réelle : `setAuth` changeait de génération AVANT d'écrire et de poser le jeton du nouveau compte. Un enregistrement parti avec l'ancien jeton pendant ces écritures (l'inscription décalée de 3 à 6 s après le démarrage) prenait la nouvelle génération : le téléphone se croyait inscrit pour le nouveau compte alors que le serveur le rattachait à l'ancien.
- **App** (`store/auth.store.ts`) : `changerDeComptePush()` est appelé après `set({ token, user })`. Un envoi parti avec l'ancien jeton reste de l'ancienne génération : il est retiré, puis l'effet `[token]` inscrit le nouveau compte.
- **Tests** : le jeton posé au moment du changement de génération est celui du nouveau compte (le test échoue sans la correction). App 286/286, `tsc`, lint. **Pas vu sur téléphone.**
- **Publié le 04/12** avec l'accord de Rémi (`293bd72`, CI verte, aucun match en cours) : 1.1.5 `5bd9fa00`, `1.1.4 · ios` `494b121b`, `1.1.3 · android` `eff7f057`.

## [1.7.122] — 2026-12-04 — Le téléphone s'inscrit pour le bon compte ; le numéro du talon se lit de nouveau

- **Pourquoi (notifications)** : essais de Rémi du 04/12 (11:27-11:33, iPhone, build 49). Journal Railway : une rafale de ~15 `POST /push-tokens` en 401 dans la même seconde, un seul « Push token enregistré » pour un compte, une connexion Apple sur un AUTRE compte 6 s après, puis « Commande Flaix n° 1003 : « Note ta commande » non envoyée (aucun appareil inscrit) ».
- **Cause 1 — la boucle iOS (BUG-2026-080)** : sur iOS, chaque demande de jeton (`registerForRemoteNotifications`) réveille l'écouteur de renouvellement (`addPushTokenListener`), même quand le jeton n'a pas changé (vérifié dans le module natif d'expo-notifications 57.0.25 : `didRegister` envoie l'événement à chaque fois). L'écouteur, branché le 22/11 (BUG-2026-048), relançait l'enregistrement, qui redemandait le jeton, qui réveillait l'écouteur… Session expirée, chaque tour envoyait son `POST /push-tokens` : la rafale de 401. Même session valide, la boucle continuait sans bruit (demande du jeton à Expo, en boucle).
- **Cause 2 — « déjà inscrit » sans regarder le compte** : `enregistrerPush` sautait l'envoi si le jeton était celui qu'il avait déjà envoyé, quel que soit le compte connecté. Un autre compte connecté par-dessus (sans « Se déconnecter »), ou un `POST` de l'ancien compte arrivé APRÈS la déconnexion, laissait le téléphone rattaché à l'ancien compte : pour le nouveau, « aucun appareil inscrit ». C'est la piste (2) de `PROGRESS.md`.
- **Cause 3 — retrait sans fin** : à la déconnexion sur une session morte, le retrait du jeton recevait un 401, le renouvellement échouait, `clearAuth` rappelait `oublierPush` avec le jeton encore retenu, qui relançait le même retrait.
- **App** (`lib/push-notifications.ts`, `store/auth.store.ts`) : l'écouteur ne réagit qu'à un jeton d'appareil NOUVEAU et jamais pendant notre propre demande ; un seul enregistrement à la fois (accueil, profil, écouteur partagent la même réponse) ; une « génération » par compte : déconnexion et changement de compte (`changerDeComptePush`, appelé par `setAuth`) remettent à zéro le « déjà inscrit », et un enregistrement de l'ancien compte arrivé en retard est retiré puis laissé au nouveau ; le jeton est oublié AVANT son retrait.
- **Audit Codex du 04/12** (complément « notification ») : réponse dans `brain/audits/REPONSE_AUDIT_COMMANDES_FLAIX_CONNEXION_GOOGLE_2026-12-04.md`. L'enregistrement après connexion existe déjà (`App.expo.tsx`, effet sur le jeton) ; le défaut était la boucle et le compte.
- **Pourquoi (ticket)** : capture de Rémi du 04/12 : « 1003 » minuscule dans le talon « AU COMPTOIR ». `adjustsFontSizeToFit` laissait iOS choisir la taille ; il la réduisait à ~8 points, bien sous son plancher (`minimumFontScale` 0,5 = 20 points) (BUG-2026-081).
- **App** (`screens/order-history.screen.tsx`, `lib/taille-numero-talon.ts`) : la taille du numéro est calculée selon sa longueur et la largeur du talon (40 points en cours, 30 terminé, plancher 14) — dans le talon en cours, le talon terminé et le morceau arraché.
- **Tests** : boucle iOS simulée (une seule demande, un seul envoi), appels simultanés, changement de compte, `POST` en retard, retrait sur session morte ; taille du numéro. App 286/286 (35 suites), `tsc`, lint. **Pas vu sur téléphone.**
- **Publié le 04/12** avec l'accord de Rémi (`76d82d7`, CI verte, aucun match en cours) : 1.1.5 `5ece6acc`, `1.1.4 · ios` `1a71ddff`, `1.1.3 · android` `4a2fa30a`. JavaScript seulement, pas de nouvelle build.

## [1.7.121] — 2026-12-04 — Incident du Dôme : un jeton expiré n'envoie plus le client chez Flaix sans son e-mail

- **Pourquoi** : 03/12 au Dôme de Marseille, les commandes Flaix ne remontaient plus dans l'app et aucune notification ne partait. Journal Railway (20:27) : « commande pas (encore) dans la liste Flaix du client (0 commande(s) lue(s)) ». Cause : le jeton d'accès vit 15 min ; au toucher de « Commander », il était expiré, et le garde facultatif (`OptionalJwtAuthGuard`) laissait passer le client en ANONYME, sans erreur. L'app ne renouvelait donc pas sa session, et le lien Flaix partait sans l'e-mail (les étiquettes d'identité, faute de client, sont retirées). Le client tapait son e-mail chez Flaix ; le suivi, lui (route authentifiée, session renouvelée), cherchait la commande sous l'e-mail BreakEat : 0 commande. Les essais de Rémi (Apple, puis Gmail) marchaient : jeton tout neuf (BUG-2026-079).
- **Serveur** (`common/guards/optional-jwt-auth.guard.ts`) : un jeton PRÉSENT mais refusé (expiré, faux) rend 401 ; l'app renouvelle sa session et rejoue la demande (`mobile-api.ts`, déjà en place) — le lien part avec l'identité. Un visiteur sans jeton reste anonyme. Vaut pour toutes les routes publiques qui reconnaissent un client (lieux, événements privés, fréquentation, commandes publiques).
- **Lien Flaix — `mail` vide ou fixe** (audit Codex du 04/12, `completer-lien-flaix.ts`) : `mail=` ou `mail=adresse-fixe` était gardé tel quel ; il redevient l'étiquette de l'e-mail du client. Réponse : `brain/audits/REPONSE_AUDIT_COMMANDES_FLAIX_CONNEXION_GOOGLE_2026-12-04.md`.
- **Pas de mise à jour de l'app** : le renouvellement existe déjà dans toutes les versions publiées.
- **Tests** : garde (jeton valide, absent, expiré, faux) ; serveur 1351/1351, intégration 248/248 (base neuve), typage, lint. **À vérifier au prochain match** : une commande passée plus de 15 min après l'ouverture de l'app doit remonter.

## [1.7.120] — 2026-12-01 — Les favoris rangés par compte

- **Pourquoi** : décision de Rémi (« par compte e-mail ») après 1.7.119 : sur un même téléphone, un compte voyait les favoris du précédent.
- **App** (`lib/favoris.ts`, accueil, `App.expo.tsx`) : chaque compte a ses favoris (`break_eat_favoris:<compte>`, `…:-` sans compte). Ils restent sur le téléphone après la déconnexion et reviennent à la reconnexion ; aucun autre compte ne les lit. Au changement de compte, l'accueil efface ceux du précédent et relit ceux du nouveau. La copie serveur ne part que pour le compte connecté (jamais la liste de A avec le jeton de B).
- **Rien ne se perd** : l'ancienne liste sans compte va au premier compte qui la lit (la personne qui utilise le téléphone), puis disparaît ; un cœur posé sans être connecté suit le compte qui se connecte ensuite.
- **Tests** : favoris de A ni lus par B ni sans compte ; cœurs du visiteur rattachés une fois ; ancienne liste rattachée puis effacée ; copie serveur refusée pour un autre compte. App 275/275, `tsc`, lint. Aperçu web : 4 favoris affichés, rangés sous le compte. **Pas vu sur téléphone.**
- **Publié le 01/12** avec l'accord de Rémi (`af64028`, CI verte) : 1.1.5 `cdd8bdcd`, `1.1.4 · ios` `8e906e7c`, `1.1.3 · android` `ef89adb7`.

## [1.7.119] — 2026-12-01 — Changer de compte vide l'écran ; les réponses tardives de l'ancien compte sont ignorées

- **Pourquoi** : relecture Codex de 1.7.118 (`brain/audits/AUDIT_RELECTURE_1_7_118_CLOISONNEMENT_COMPTES_2026-12-01.md`, réponse à côté) : les copies étaient rangées par compte, mais un écran resté monté gardait ce qu'il montrait, et une réponse partie sous le compte A pouvait s'afficher après la connexion de B — et s'écrire dans la copie de B. Une écriture de copie en cours pouvait aussi recréer la copie après la déconnexion. BUG-2026-078 restait ouvert.
- **App — la frontière de compte** (`lib/garde-compte.ts`, `useGardeCompte`) : au changement de compte, l'accueil et le calendrier se vident AVANT l'affichage et relancent leurs lectures ; chaque réponse vérifie qu'elle appartient encore au compte courant, et la copie s'écrit sous le compte de départ. Le calendrier montre un chargement, puis un état neutre en cas d'échec — jamais l'ancienne fiche. « À ne pas manquer » se relit au changement de compte.
- **App — effacement fiable** (`fiches-sur-telephone.ts`, `lieux-recents.ts`) : une génération par effacement ; une écriture commencée avant la déconnexion ne recrée rien.
- **Tests** : rendu React réel A → B avec réponse de A arrivée après celle de B (échoue sans la garde) ; écriture retardée pendant la déconnexion (échoue sans la génération). App 270/270, `tsc`, lint. Aperçu web : même compte toujours à 0,8 s ; « Se déconnecter » efface jeton et copies. **Pas vu sur téléphone.**
- **Publié le 01/12** avec l'accord de Rémi (`af272b3`, CI verte) : 1.1.5 `252c4a26`, `1.1.4 · ios` `016ef75e`, `1.1.3 · android` `92b743c9`.

## [1.7.118] — 2026-12-01 — Les copies du téléphone rangées par compte, effacées à la déconnexion

- **Pourquoi** : audit Codex du 01/12 (`brain/audits/AUDIT_CACHE_CALENDRIER_PRECHARGEMENT_1_7_117_2026-12-01.md`, réponse à côté) : la fiche d'un lieu peut contenir les événements PRIVÉS des groupes du compte, et les copies du téléphone (1.7.113, 1.7.117) n'étaient ni rangées par compte ni effacées à la déconnexion — sur un téléphone partagé ou après un changement de compte, un calendrier privé pouvait réapparaître. La copie de la liste de l'accueil (1.7.112) avait le même défaut (BUG-2026-078).
- **App** : fiche en mémoire, fiche sur le téléphone et liste de l'accueil rangées **par compte** (jamais lues pour un autre) ; **effacées** à la déconnexion (`clearAuth`) et quand un autre compte se connecte (`setAuth`) ; une lecture partie avant une déconnexion ne garde rien ; les anciennes clés sans compte ne sont jamais relues et s'effacent.
- **Tests** : le parcours demandé par Codex (compte A membre d'un groupe → copie → déconnexion → compte B ou sans compte : aucun match privé de A), en mémoire, sur le téléphone, pour la liste ; branchement dans le magasin de session. App 265/265, `tsc`, lint. Aperçu web : même compte, calendrier toujours à 0,8 s. **Pas vu sur téléphone.**
- **Publié le 01/12** avec l'accord de Rémi (`731a7a6`, CI verte) : 1.1.5 `db45db7b`, `1.1.4 · ios` `39029eb5`, `1.1.3 · android` `ac82c7ac`.

## [1.7.117] — 2026-12-01 — Le calendrier d'un lieu déjà ouvert s'affiche aussitôt, même après fermeture de l'app

- **Pourquoi** : retour de Codex sur 1.7.116, et son critère que Rémi fait sien : « une optimisation n'est réussie que si elle améliore la tenue en forte affluence sans dégrader la rapidité du parcours habituel ». Ses quatre points : (1) préparer plus tôt le lieu le plus proche ; (2) précharger d'abord les images du premier écran — **déjà fait en 1.7.116** ; (3) garder sur le téléphone les calendriers consultés ; (4) mesurer séparément le texte et les images.
- **App — le lieu proche préparé plus tôt** (`demarrage-decale.ts`, `apresUnInstant`) : 0,3 à 1,5 s après la liste au lieu de 3 à 6 s, toujours à un instant tiré au hasard. Depuis 1.7.116 la fiche est préparée une fois pour tout un stade côté serveur : la rafale ne coûte plus qu'une projection.
- **App — les calendriers gardés sur le téléphone** (`lib/fiches-sur-telephone.ts`) : la fiche d'un lieu ouvert est écrite sur le téléphone (8 lieux, 12 h au plus). Rouverte après fermeture de l'app, elle s'affiche aussitôt, puis celle du serveur la remplace ; si le serveur ne répond pas, elle reste à l'écran au lieu d'une erreur. **La commande ne s'y fie jamais** (« Commander » demande sa destination au serveur).
- **Vu dans l'aperçu web**, serveur ralenti à 5 s : après rechargement, calendrier et blasons affichés 0,8 s après le toucher ; même geste sans la copie : rond de chargement.
- **Point 4 (mesure séparée)** : à faire sur téléphone ; proposition d'un petit chronomètre réservé au super admin, en attente de Rémi.
- **Tests** : copie écrite et relue, trop vieille oubliée, 8 au plus, entrées mal formées écartées ; délai court borné. App 255/255, `tsc`, lint.
- **Publié le 01/12** avec l'accord de Rémi (`10a3eae`, CI verte) : 1.1.5 `fb2de664`, `1.1.4 · ios` `051948b2`, `1.1.3 · android` `2a603f89`.

## [1.7.116] — 2026-12-01 — Audit Codex « ouverture et réseau » : la fiche d'un lieu partagée, images préchargées bornées

- **Pourquoi** : audit Codex du 01/12 (`brain/audits/AUDIT_PERFORMANCE_OUVERTURE_RESEAU_2026-12-01.md`, réponse à côté). Son banc : 1 000 ouvertures immédiates d'une fiche de lieu ne passaient qu'à 60-70 %.
- **Serveur — la fiche partagée** (`public-venues.controller.ts`, `cacheFiches`) : comme la liste depuis 1.7.112, la fiche d'un lieu est préparée une fois par lieu et niveau d'accès, partagée 15 s, sans rien de personnel (lien Flaix nu) ; la distance est recalculée pour chacun. **Le lien de commande ne change pas** : l'app passe par la route de commande (personnalisée) depuis le 30/10. Banc local alterné : ~690 → ~4 200 req/s, p95 ~87 → 17 ms.
- **App — images préchargées bornées** (`lib/lieu-en-memoire.ts`) : photo, logo, affiche du prochain match et blasons des 8 prochains matchs — plus toute la saison.
- **Banc** (`scripts/banc-de-charge/tirer.js`) : le scénario `calendrier` vise enfin la fiche ; `flaix` lit la saison dans la fiche (cassé depuis 1.7.111).
- **Documenté** : la fenêtre de 15 s des accès privés (retrait de groupe).
- **Tests** : fiche partagée (lien nu, identité jamais lue, distance de chacun, calendrier préparé une fois) ; préchargement borné. Serveur 1347/1347, intégration 248/248 (sur base propre : une base de test partagée avec le banc de Codex gardait des lignes), typage, lint ; app 251/251, `tsc`, lint. **Pas vu sur téléphone.**
- **Publié le 01/12** avec l'accord de Rémi (`bb5f759`, CI verte) : 1.1.5 `e8b1a4b2`, `1.1.4 · ios` `3cb7cba0`, `1.1.3 · android` `18098024`.

## [1.7.115] — 2026-12-01 — Le tableau de bord du back-office compte depuis l'ouverture de l'app

- **Pourquoi** : Rémi : le chiffre d'affaires TTC, HT et le nombre de commandes de l'ancienne plateforme (jusqu'au 13/11/2026) doivent figurer dans les cases du tableau de bord, « comme si on avait mis à jour le design de mon back-office » — pas de case « avant ».
- **Serveur** (`backoffice/historique-ventes.ts`, `backoffice.service.ts`) : les totaux de l'ancienne plateforme s'ajoutent au CA TTC, au CA HT, aux commandes et donc au panier moyen. Ils viennent de trois variables Railway (`HISTORIQUE_CA_TTC_CENTIMES`, `HISTORIQUE_CA_HT_CENTIMES`, `HISTORIQUE_COMMANDES`) — **pas du code** : le dépôt est public. Absentes : la base seule. La ventilation par taux de TVA et les statistiques de chaque club restent celles de la base.
- **Tests** : lecture des variables (2), ajout au tableau (1) ; serveur, typage, lint.

## [1.7.114] — 2026-12-01 — Bibliothèque des blasons : filtres par sport et par niveau

- **Pourquoi** : Rémi : « filtrer par type de sport et par niveau » — football, puis Ligue 1, Ligue 2, Ligue 3 ; hockey sur glace, puis Ligue Magnus, D1, D2.
- **Back-office** (`blasons/page.tsx`, `lib/sport-ligue.ts`) : au-dessus de la bibliothèque, un choix par sport (avec le nombre de clubs), puis par niveau dans l'ordre (Ligue 1 avant Ligue 2…), et une recherche sur le nom et les variantes. Le sport se déduit de la ligue du club ; une ligue libre ou absente va dans « Autres ». « ligue 1 » et « Ligue 1 » sont la même rangée. Les blasons s'affichent entiers, sans rond (comme dans l'app).
- **Ligues connues** (consoles et serveur, `blasons.ts`) : + « Ligue 3 » (football), « Division 1 » et « Division 2 » (hockey sur glace) — le bon blason se choisit aussi pour ces niveaux.
- **Tests** : classement et filtre (3 cas) ; back-office 44/44, admin 50/50, typage, lint ; serveur (événements, blasons, clubs) 185/185, typage. **Page pas vue dans le navigateur** (connexion super admin).

## [1.7.113] — 2026-12-01 — L'écran du lieu tout de suite : fiche préparée au toucher, blasons Wikimedia en miniature

- **Pourquoi** : Rémi, après 1.7.112 : « un petit temps d'affichage des lieux », puis « sur les logos plutôt : ce n'est pas direct lorsque j'appuie sur le lieu ». Trois causes, mesurées : (1) depuis 1.7.111 la saison arrive par une requête lancée au toucher ; (2) des blasons sont les fichiers ORIGINAUX de Wikipédia — Nice 1,5 Mo, Chamonix 413 Ko, Bordeaux 250 Ko pour une vignette de 44 points ; (3) à l'accueil, une liste demandée sans position (avant la géolocalisation) revenait vide et effaçait la copie locale.
- **App — la fiche du lieu préparée** (`lib/lieu-en-memoire.ts`) : la requête part dès que le doigt se pose (cartes « près de toi », favoris, « À ne pas manquer »), une seule par lieu ; la fiche est gardée 10 min (20 lieux) et s'affiche aussitôt en revenant, puis se relit ; photo, blasons et affiches se téléchargent avec elle. Le lieu où l'on se trouve (≤ 2 km, le stade) se prépare une fois, 3 à 6 s après l'ouverture. Une fiche affichée reste à l'écran si la relecture échoue. **La commande n'en dépend pas** : « Commander » demande toujours sa destination au serveur.
- **App — l'accueil attend la position** (`venue-discovery.screen.tsx`) au lieu de demander une liste vide ; premier chargement sans délai de 300 ms.
- **Serveur — blasons légers** (`common/helpers/image-legere.ts`) : un blason pris sur l'original Wikimedia est servi en miniature 250 px (Nice : 1,5 Mo → 73 Ko), à la réponse seulement (la base garde le lien saisi) — toutes les versions de l'app en profitent. Wikimedia refusant une miniature plus large que l'original, **seule une miniature vérifiée** est servie : la première fois le lien d'origine part, la miniature s'éprouve en arrière-plan. Les blasons d'autres sites (Chamonix, Bordeaux) sont à redéposer par la console, qui les réduit.
- **Tests** : 5 (fiche gardée) + 13 (miniatures) ; serveur 1343/1343, typage, lint ; intégration ; app 250/250, `tsc`, lint. **Pas vu sur téléphone.**
- **Blasons à venir** : les liens donnés à la bibliothèque sont des miniatures Wikimedia (250 ou 330 px), jamais l'original ; un logo déposé par la console est réduit par elle (photo 1 600 px JPEG, logo 512 px PNG) — rien à compresser à la main.
- **Publié le 01/12** avec l'accord de Rémi (`f87d438`, CI verte) : 1.1.5 `4819b691`, `1.1.4 · ios` `4d1852ca`, `1.1.3 · android` `050a7242`.

## [1.7.112] — 2026-12-01 — Un stade entier reçoit la même liste ; l'accueil s'affiche tout de suite ; le démarrage décalé

- **Pourquoi** : plan de Codex « alléger l'app dans un lieu à forte affluence », repris et validé par Rémi (points 1 à 3). Condition de Rémi : le lien de commande Flaix reste aussi rapide et sans souci.
- **Serveur — la même liste pour tout un stade** (`public-venues.controller.ts`) : la liste de l'accueil est préparée UNE fois par ensemble de lieux et niveau d'accès (événements privés d'un groupe), partagée 15 s ; chaque téléphone ne recalcule que sa distance. Elle ne porte plus le lien Flaix personnalisé (adresse nue) : **le lien de commande ne change pas** — il a toujours été demandé au moment de commander (`GET :id/evenements/:eventId/commande`), qui met l'identité du client. Banc : de ~520 à **~5 500 req/s**, p95 de ~105 à **13 ms** (tous au même endroit, comme dans un stade).
- **App — l'accueil tout de suite** (`lib/lieux-recents.ts`) : les derniers lieux vus (6 h au plus) s'affichent à l'ouverture, puis ceux du serveur les remplacent ; une liste à l'écran reste visible pendant un chargement ou une coupure.
- **App — le démarrage décalé** (`lib/demarrage-decale.ts`) : visite, jeton push, favoris et cloche partent 3 à 6 s après l'ouverture, à un instant tiré au hasard : un stade entier ne les envoie plus à la même seconde.
- **Tests** : identité du lien de commande testée sur la route de commande (chaque client la sienne) ; liste nue et partagée ; copie locale ; décalage. Serveur 1330/1330, intégration 248/248, typage, lint ; app 245/245. **Pas vu sur téléphone.**
- **Publié le 01/12** avec l'accord de Rémi (`f506084`, CI verte) : 1.1.5 `095fcabc`, `1.1.4 · ios` `dc2ef104`, `1.1.3 · android` `f0b507bd`.

## [1.7.111] — 2026-12-01 — L'accueil plus léger : la liste des lieux sans le calendrier, la recherche bornée

- **Pourquoi** : priorités Codex du 01/12 (banc à 2 000 ouvertures : ~11 s au p95 pour afficher les lieux ; la recherche large s'effondrait). Rémi : « on enchaîne ».
- **Serveur** (`public-venues.controller.ts`) : la liste (`GET /public/venues`) ne calcule ni n'envoie plus le calendrier de chaque lieu (`saison`, 75 % du poids) — la fiche d'un lieu (`GET /public/venues/:id`) le garde, c'est elle que lit l'écran de la saison. Une recherche d'une lettre ne lit rien ; une recherche rend 20 lieux au plus, bornée avant la copie (les plus proches d'abord).
- **App** : `saison` facultatif dans le type d'un lieu (aucun changement à l'écran, pas de mise à jour à publier).
- **Mesures** (banc local, avant/après en alternance, 50 clients) : « près de moi » de ~200 à ~400 req/s, p95 de ~300 à ~150 ms ; recherche large de 46 à 62–123 req/s. Détail : `backend/scripts/banc-de-charge/LISEZ-MOI.md`. Aucun chiffre de capacité en production.
- **Priorité 1 de Codex (polices)** : non faite — les polices sont dans l'app, le gain serait faible et le texte changerait de police à l'écran ; à mesurer sur téléphone d'abord.
- **Tests** : 3 nouveaux (calendrier absent de la liste et présent dans la fiche, recherche d'une lettre, 20 au plus) ; serveur, typage, lint ; app 240/240.

## [1.7.110] — 2026-12-01 — Le contrôle du stockage se refait après un échec

- **Pourquoi** : Rémi a relié son domaine d'images à R2 ; au démarrage de 17:05, la lecture publique a échoué (« fetch failed ») — une adresse qu'on vient de relier attend quelques minutes son certificat, et le contrôle ne se refaisait qu'au démarrage suivant.
- **Serveur** (`images.service.ts`) : en cas d'échec, le contrôle se refait à 2, 5, 10 puis 30 minutes ; `/ready` et le journal suivent.
- **Tests** : image 29/29, typage, lint.

## [1.7.109] — 2026-12-01 — Calendrier de la saison : blasons sans rond, la carte du match sous sa rangée

- **Pourquoi** : Rémi (01/12, captures Le Mans FC et Spartiates) : « il y a toujours le contour autour de l'image » et « quand je clique sur Lyon, l'onglet pour commander se trouve en dessous de Nice — ça porte à confusion ».
- **Blasons** (`saison.screen.tsx`) : sans rond ni bordure sur les tuiles et sur la carte du match (`VignetteEvenement sansRond`), comme sur l'accueil. Le match choisi reste signalé par le contour de la tuile.
- **La carte du match** (commander, « la commande ouvre… ») se pose juste sous la RANGÉE du match touché, et non plus sous tout le mois (`enRangees`, `lib/calendrier-saison.ts`).
- **Tests** : 2 sur `enRangees` ; app 240/240, `tsc`, lint ; aperçu web (Lyon → carte sous Lyon/Angers ; Nice → carte sous Nice). **Pas vu sur téléphone.**
- **Publié le 01/12** avec l'accord de Rémi (`6eb63a7`, CI verte) : 1.1.5 `394f3c9c`, `1.1.4 · ios` `d3e9acd0`, `1.1.3 · android` `9b6004a7`.

## [1.7.108] — 2026-12-01 — 2e audit Codex (images, clubs) : faux fichiers refusés, sport avant ligue devinée, slug archivé intact ; variables R2 diagnostiquées

- **Pourquoi** : audit Codex du 01/12 sur 1.7.106 (`brain/audits/AUDIT_CHIRURGICAL_IMAGES_CLUB_PERFORMANCE_1_7_106_2026-12-01.md`) ; réponse : `brain/audits/REPONSE_AUDIT_CHIRURGICAL_IMAGES_CLUB_PERFORMANCE_1_7_106_2026-12-01.md`. Et le contrôle de 1.7.107 a montré `configure: false` après le branchement de R2 par Rémi.
- **Images** (`lire-image.ts`) : l'en-tête du balayage JPEG (SOS) vérifié ; la taille minimale de chaque bloc WebP. Les deux faux fichiers de l'audit sont des tests. Plafonds serveur ramenés à 2 000 px (photo) et 1 024 px (logo), comme la console.
- **Blasons** (`blasons.ts`) : le sport saisi filtre les candidats AVANT toute ligue ; une ligue devinée d'un autre sport est ignorée (BUG-2026-072).
- **Back-office** : un club refusé (sport et ligue contradictoires) ne touche plus au slug d'un club archivé.
- **R2** : les noms de Cloudflare (`STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`) sont acceptés ; `/ready` → `stockageImages.variablesManquantes` liste les NOMS des variables manquantes.
- **Tests** : serveur 1326/1326, intégration 248/248, typage, lint.
- **En service le 01/12** : Rémi a posé `STORAGE_PUBLIC_URL` ; `/ready` (`ac0910f`) dit configuré, écriture ✓, lecture publique ✓. Le dépôt d'images est allumé.

## [1.7.107] — 2026-12-01 — Le stockage d'images éprouvé au démarrage, lisible sur /ready

- **Pourquoi** : Rémi (01/12) a branché Cloudflare R2 sur Railway : « regarde de ton côté que tout soit OK ». Rien, de l'extérieur, ne disait si les variables étaient justes : le dépôt exige un compte de club.
- **Serveur** (`images/etat-stockage.ts`) : au démarrage, le serveur écrit un petit fichier dans le compartiment (`diagnostic/demarrage-<date>.txt`), puis le relit par l'adresse publique, comme un téléphone. Résultat sur `/ready` (bloc `stockageImages` : configuré, écriture, lecture publique, raison d'un échec — jamais une clé) et dans le journal (« Stockage d’images : OK » ou « EN ÉCHEC — … »). Jamais bloquant.
- **Tests** : 4 (non configuré, tout vert, clé refusée, accès public fermé) ; serveur, typage, lint.

## [1.7.106] — 2026-12-01 — Audit Codex 1.7.99 → 1.7.105 : dépôt d'images durci, sport et ligue cohérents, blason manuel protégé

- **Pourquoi** : audit chirurgical Codex du 01/12 (`brain/audits/AUDIT_CHIRURGICAL_CLAUDE_1_7_99_A_1_7_105_2026-12-01.md`). Réponse : `brain/audits/REPONSE_AUDIT_CHIRURGICAL_CLAUDE_1_7_99_A_1_7_105_2026-12-01.md`.
- **Les droits avant le fichier** (P1, BUG-2026-070, `images/gestionnaire-du-club.guard.ts`) : le rôle du club était vérifié après la lecture du fichier (5 Mo en mémoire pour n'importe quel compte connecté). Un garde, exécuté avant l'intercepteur, le vérifie d'abord ; 30 dépôts par 10 minutes par compte.
- **Images malformées refusées** (P2, BUG-2026-071, `images/lire-image.ts`) : un faux JPEG de 12 octets passait. Le serveur vérifie désormais la structure entière (segments JPEG dans les bornes et marque de fin, CRC de chaque bloc PNG et IEND final, taille RIFF des WebP) — toujours sans bibliothèque d'images.
- **Sport et ligue cohérents** (P2) : une ligue connue d'un autre sport est refusée (« La ligue « Ligue 1 » est une ligue de football, pas de hockey sur glace ») ; si la paire existe déjà, le sport l'emporte dans le choix du blason ; les consoles vident la ligue quand le sport change.
- **Blason manuel protégé** (P2) : la complétion n'écrit que si le match n'a toujours pas de blason (`updateMany` conditionnel).
- **Détourage** : un logo qui disparaît entièrement au retrait du fond donne une erreur claire au lieu d'une image vide.
- **App** : favori — l'initiale du lieu pendant la mesure de l'image et si elle ne charge pas (plus de tuile vide).
- **Tests** : serveur 1316/1316, intégration 248/248, typage, lint ; dashboard 50/50, back-office 41/41 ; app 238/238. **Toujours aucun dépôt réel** (pas de compartiment).
- **En ligne le 01/12** : serveur `4d42e76` (CI verte). **App publiée** avec l'accord de Rémi : 1.1.5 `ddf3000b`, `1.1.4 · ios` `2cd4cbae`, `1.1.3 · android` `2a9769fa`.

## [1.7.105] — 2026-12-01 — Favoris : la photo garde sa forme, plus coupée en rond

- **Pourquoi** : Rémi (01/12) : « les images club ou lieux dans les favoris s'affichent en rond et mangent la photo ». Le rond de 46 px ne gardait que le centre d'une photo de stade en largeur.
- **App** (`venue-discovery.screen.tsx`, `ImageDeFavori`) : une photo prend un cadre à SES proportions (40 px de haut, de 3:4 à 16:10, coins arrondis) ; au-delà, elle est montrée entière dans ce cadre. Un logo reste posé tel quel. La tuile passe de 176 à 196 px de large, pour que le nom reste lisible.
- **Tests** : app 238/238, `tsc`, lint ; aperçu web avec les vraies photos (Rapaces 61 × 40, Spartiates et Palais des Sports 64 × 40). **Pas vu sur téléphone.**
- **Publié le 01/12** avec l'accord de Rémi (mise à jour à distance de `5019d28`, 1.7.104 + 1.7.105, après CI verte) : 1.1.5 `4a92ea97`, `1.1.4 · ios` `4f9cf994`, `1.1.3 · android` `4c30cd17`.

## [1.7.104] — 2026-11-30 — « À ne pas manquer » : blasons sans rond, lieu en orange (proposition A)

- **Pourquoi** : Rémi (30/11) : « sur les événements à venir, j'ai du mal à lire le lieu, le mettre d'une couleur, orange vif ? » et « seulement le logo apparaît, rien autour ». Quatre propositions sur une planche ; **choisie : A**.
- **App** (`venue-discovery.screen.tsx`, `components/vignette-evenement.tsx`) : dans « À ne pas manquer », le blason flotte (`sansRond` : ni cercle, ni bordure, ni fond), 54 px. Le lieu passe en **orange foncé** de la marque (`orangeDark` #DA3702, demi-gras, épingle pleine) : lisible sur blanc (4,6:1) — l'orange vif #FD4000 ne l'est pas en petit (3,6:1). Le calendrier de la saison garde son rond (il porte l'anneau du match choisi).
- **Un blason qui ne charge pas** laisse place aux initiales de l'adversaire (sans rond, il laissait un trou ; avant, un rond blanc vide).
- **Tests** : app 238/238, `tsc`, lint ; rendu vérifié à l'aperçu web (blasons Wikipédia réels, blason cassé → initiales). **Pas encore publié** (mise à jour à distance avec l'accord de Rémi) ni vu sur téléphone.

## [1.7.103] — 2026-11-30 — Un logo déposé : son fond retiré, rien autour

- **Pourquoi** : Rémi (30/11), capture d'une autre app à l'appui : « faire disparaître les fonds ou les formes du contour de l'image — seulement le logo apparaît, rien autour ».
- **Consoles** (`lib/preparer-image.ts` → `retirerLeFond`, `cadreUtile` ; `components/depot-image.tsx`) : au dépôt d'un logo, case « Retirer le fond autour du logo » (cochée par défaut). Le fond = la couleur du BORD de l'image ; s'il est uni (85 % du bord), il est effacé en partant des bords — le blanc à l'intérieur de l'écusson reste —, la lisière est adoucie, puis les marges vides sont rognées. Un bord bariolé (une photo) ou déjà transparent n'est pas touché, et l'aperçu (sur damier) le dit.
- **Serveur** : un logo rogné au plus près peut être un mot (« JOKERS ») : forme acceptée jusqu'à 4 fois plus large que haut (avant : 2,5), 32 px au moins.
- **Limite** : ne vaut que pour un logo DÉPOSÉ (dépôt éteint jusqu'au compartiment, 1.7.101) ; un logo donné par adresse reste tel quel. Dessin vérifié par tests de calcul, **pas dans un vrai navigateur**.
- **Tests** : 5 sur le retrait du fond (dashboard et back-office), 1 serveur (logo-mot) ; dashboard 47/47, back-office 38/38, serveur 1304/1304, `tsc`, lint.
- **Propositions visuelles** (non codées) : « À ne pas manquer » sans rond autour des blasons, lieu lisible en orange — planche privée « Accueil — logos sans fond et lieu lisible », en attente du choix de Rémi.

## [1.7.102] — 2026-11-30 — Revue Codex de 1.7.99 : file d'appels Flaix bornée, retard juste, Live Activities en échec mises en pause

- **Pourquoi** : revue Codex du 30/11 (`brain/audits/REVUE_CODEX_CLAUDE_1_7_99_FLAIX_2026-11-30.md`) : cinq points, tous confirmés. Réponse : `brain/audits/REPONSE_REVUE_CODEX_CLAUDE_1_7_99_FLAIX_2026-11-30.md`.
- **File d'appels bornée** (P1, BUG-2026-069, `flaix/limiteur.ts`) : 500 demandes en attente au plus, 5 s d'attente au plus (`FLAIX_FILE_MAX`, `FLAIX_ATTENTE_MAX_MS`) ; au-delà, refus immédiat → « Flaix indisponible pour le moment ». Avant, la file grossissait sans fin et une requête pouvait attendre des minutes après que le téléphone avait abandonné. Journal : « Appels Flaix SATURÉS » toutes les 10 s au plus.
- **« EN RETARD » juste** : dit seulement quand les commandes dues dépassent les lectures d'un tour (300 pour 300 n'est pas un retard).
- **Live Activities en échec** : pause de 15 s doublée à chaque échec (5 min au plus) ; elles ne prennent plus les places des suivantes.
- **Index** `(status, id)` sur `live_activities_flaix` (migration `20261130d_index_live_activities_flaix`).
- **Tests** : 3 sur la file bornée, 1 d'intégration (205 activités en échec avant une bonne) ; serveur 1303/1303, intégration 248/248, `db:verifier`, typage, lint.

## [1.7.101] — 2026-11-30 — Le dépôt d'images (photo du lieu, logo du club) — éteint jusqu'au compartiment

- **Pourquoi** : Rémi (30/11) : « prépare ce chantier de dépôt d'images, ce sera mieux que des liens ». Les images données par adresse (miniatures Bing, autres sites) peuvent disparaître ; leur forme et leur poids n'étaient pas maîtrisés. Décision : ADR-0019.
- **Serveur** (`+ backend/src/modules/images/`) : `POST /organizations/:orgId/images?usage=photo-lieu|logo-club` (gestionnaire du club ou super admin, 5 Mo), `GET …/images/disponible` et `GET /images/disponible`. L'image est reconnue par son en-tête (`lire-image.ts` : JPEG, PNG, WebP, taille lue sans bibliothèque — `sharp` ne reçoit jamais un fichier extérieur) ; photo en largeur, logo à peu près carré. Rangée dans un compartiment S3 / Cloudflare R2 (`depot-s3.ts`, `@aws-sdk/client-s3`), nommée par l'empreinte de son contenu, gardée en cache un an. Variables `STORAGE_*` + `STORAGE_PUBLIC_URL` (`backend/.env.example`).
- **Consoles** (`components/depot-image.tsx`, `lib/preparer-image.ts`) : la photo est recadrée en largeur au format de la carte (16:10, un curseur choisit la partie gardée), 1 600 px, JPEG ; le logo n'est pas recadré, 512 px, PNG. Les métadonnées (GPS) disparaissent au passage. L'adresse rendue remplit le champ habituel : **l'app ne change pas**. Dashboard : sous « Photo du lieu » et « URL du logo ». Back-office : à la création, les images sont déposées juste après le club.
- **Éteint** tant que le compartiment n'existe pas : les boutons n'apparaissent pas, l'adresse collée reste la voie. **À faire par Rémi** : créer le compartiment (R2 conseillé), son adresse publique, et poser les variables sur Railway.
- **Tests** : serveur 1300/1300 (dont 11 sur le dépôt : lecture d'en-tête, droits, forme, éteint), intégration 247/247 ; dashboard 42/42, back-office 33/33 (6 chacun sur le recadrage), `tsc`, lint, `next build`. **Pas de dépôt réel** (pas de compartiment) ni de dessin dans un vrai navigateur.

## [1.7.100] — 2026-11-30 — Le sport et la ligue de chaque club choisissent les blasons

- **Pourquoi** : Rémi (30/11) : « renseigner le niveau et le type de sport par organisation, et la liste s'y réfère ». Et un trou relevé en relisant le code (BUG-2026-068) : un adversaire présent dans UNE seule ligue recevait son blason quel que soit le sport — « Rouen » en Coupe de France au Mans aurait reçu les Dragons de Rouen (hockey).
- **Base** : `Organization.sport` et `Organization.ligue` (facultatifs), migration `20261130c_sport_ligue_organisations` (aucune ligne réécrite).
- **Blasons** (`events/blasons.ts`) : la ligue SAISIE passe avant celle que les noms laissent deviner ; puis le SPORT (saisi, ou celui de la ligue — `LIGUES_CONNUES`) écarte tout club d'un autre sport. Une coupe entre deux ligues du même sport garde son blason (Ligue 2 contre Lens). Enregistrer le sport ou la ligue complète aussitôt les matchs à venir sans blason (`completerLesBlasons`). Un blason déjà posé n'est jamais remplacé.
- **Consoles** : « Sport » (liste) et « Ligue, niveau » (choix proposés, texte libre) à la création d'un club (back-office) et sur la fiche du club (dashboard, « Branding »).
- **Tests** : 6 nouveaux sur les blasons (Rouen, ligue saisie, coupe, club sans ligue, sport d'une ligue) ; serveur 1294/1294, intégration 247/247, `db:verifier`, typage, lint ; consoles `tsc`, lint, Jest.

## [1.7.99] — 2026-11-30 — Audit Codex « capacité de polling » : Live Activities toutes rattrapées, charge vers Flaix plafonnée

- **Pourquoi** : audit Codex du 30/11 (`brain/audits/AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md`) — il confirme 1.7.97 et pose la question de 1 000 à 5 000 commandes Flaix en cours. Réponse : `brain/audits/REPONSE_AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md`.
- **Live Activities au-delà de 200** (BUG-2026-067, `surveillance-commandes-flaix.service.ts`) : le rattrapage lisait 200 activités actives sans ordre ; à jour, elles gardaient ces places jusqu'à une heure après la fin de la commande et la 201e n'était jamais examinée. Il lit maintenant toutes les actives, page après page ; seuls les envois sont bornés (200 par tour), 10 à la fois.
- **« Mes commandes » sous un pic** (`commandes-client-flaix.service.ts`, `+ flaix/limiteur.ts`) : une seule lecture Flaix en vol par compte ; le cache retire les plus anciennes au lieu de se vider d'un coup au-delà de 5 000 ; **50 appels simultanés au plus vers Flaix par instance** (listes, états et suivi).
- **Le suivi** : les paquets de dix attendus l'un après l'autre deviennent une file ; le journal dit « Suivi Flaix EN RETARD » (combien, depuis quand) quand les commandes dues dépassent les lectures d'un tour ; plafonds réglables sans code (`FLAIX_SUIVI_PAR_TOUR`, `FLAIX_SUIVI_CONCURRENCE`, `FLAIX_APPELS_SIMULTANES`, documentés dans `backend/.env.example`) — **valeurs par défaut inchangées** : les monter attend l'accord de Flaix.
- **La limite, dite** : une instance suit sans retard ~300 commandes Flaix en préparation (ou ~1 200 prêtes). Pour 1 000 à 5 000 en cours : lecture groupée des états, webhook, ou débit convenu avec Flaix — à décider avec eux.
- **Tests** : serveur (dont `limiteur.spec.ts` et 3 tests de charge logique sur « Mes commandes »), intégration 247/247 (nouveau : 250 Live Activities actives, 5 en retard glissées n'importe où, toutes rattrapées), typage, lint. **Aucun test de charge réel** (ni Flaix, ni recette).

## [1.7.98] — 2026-11-30 — Un logo mis dans la photo du lieu : entier, centré, sans déborder

- **Pourquoi** : Rémi (30/11) : « lorsque je mets un logo dans la photo du lieu, elle grossit, elle n'est pas centrée, tout déborde ». Constaté sur Le Mans FC : sa « photo » est un écusson carré (474 × 474), cadré en `cover` dans la carte « près de toi » (256 × 168) — agrandi à la largeur et coupé en haut et en bas.
- **App** (`lib/visuel-lieu.ts` → `cadrageDeLaPhoto`, `lib/hooks/use-ratio-image.ts`, `venue-discovery.screen.tsx`) : la carte lit les PROPORTIONS réelles de la photo. Presque carrée (entre 4:5 et 5:4) = un logo : montré entier, centré, avec de l'air, sur fond blanc (plus de carré blanc sur le rose). Beaucoup plus large ou plus haute que la carte : entière aussi. Une vraie photo de stade remplit toujours la carte. Rien n'est dessiné avant de connaître les proportions (pas de logo géant qui rétrécit). Même règle pour la tuile d'un favori (un logo n'est plus coupé par le rond). `ImageDuLieu` (saison) passe par le même hook.
- **Limite** : un logo SERRÉ aux proportions d'une photo (les Rapaces : 474 × 311, comme la carte) ne se distingue pas d'une photo. Rien n'y est rogné, mais il touche les bords et le rond du favori le coupe. **Le bon geste** : le logo dans « URL du logo » (Branding), la photo vide — l'app montre alors le logo entier, centré, avec de l'air. Le dashboard le dit désormais sous « Photo du lieu ».
- **Tests** : app 238/238 (5 nouveaux sur `cadrageDeLaPhoto`), `tsc`, lint ; dashboard 36/36, `tsc`, lint. Rendu vérifié à l'aperçu web avec les vraies images des lieux (Le Mans FC, Rapaces, Spartiates, Palais des Sports). **Non vu sur un téléphone.**
- **Publié le 30/11** avec l'accord de Rémi (mise à jour à distance de `f6ed21a`, après CI verte) : 1.1.5 `c54a6a4d`, `1.1.4 · ios` `3831553d`, `1.1.3 · android` `b55160e7` (ce dernier republié : le premier essai a échoué, des fichiers non suivis étaient apparus pendant la publication).

## [1.7.97] — 2026-11-30 — Audit chirurgical Codex : faux « prête », rappel de note retenté, compétition bornée, ticket accessible

- **Pourquoi** : audit Codex du 30/11 sur 1.7.90 → 1.7.96 (`brain/audits/AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md`) ; Rémi : « vois ce qui va et ce qui ne va pas, et corrige ». Réponse point par point : `brain/audits/REPONSE_AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md`.
- **Faux « prête »** (BUG-2026-063, `surveillance-commandes-flaix.service.ts`) : après une commande dite « prête » par erreur puis remise en préparation dans Flaix, l'annonce restait consommée — rythme d'une minute, et AUCUNE notification au vrai passage à « prête ». Un retour à une étape connue d'avant « prête » rouvre l'annonce. **Règle nouvelle** : le client peut alors recevoir « prête » deux fois.
- **« Note ta commande » retenté** (BUG-2026-064) : le rappel était marqué envoyé AVANT l'envoi ; une panne d'Expo ou un appareil pas encore inscrit le perdait. Désormais 3 essais (+2 min, +10 min), puis abandon journalisé en ERREUR. Migration `20261130b_relance_note_reprises` (`essais_relance_note`, `relance_note_apres`).
- **Remise lue dans la liste** : la fenêtre de 24 h reste celle de la COMMANDE (Flaix ne donne pas l'heure de la remise), désormais dite dans le code ; une date à plus de 5 min dans le futur est refusée.
- **Compétition** (BUG-2026-065, `events/competition.ts`) : « Le Mans FC - Coupe de France - Lens » donnait la compétition « Coupe de France - Lens » et perdait l'adversaire. Le complément ne franchit plus un séparateur ni un « vs ». Une virgule après la compétition est acceptée.
- **Ticket accessible** (`order-history.screen.tsx`) : VoiceOver lisait le ticket récupéré comme un seul bouton, sans accès à « Note ta commande » ni « Voir le reçu ». Ce sont désormais des actions du ticket ; la note donnée est lue ; les décorations sont cachées au lecteur d'écran. Au doigt, rien ne change.
- **Tests** : serveur 1274/1274, intégration 246/246 (4 nouveaux : faux « prête », rappel retenté, rappel abandonné, fenêtre de 24 h), `db:verifier`, typage, lint ; app 233/233, `tsc`, lint. **Non vu sur un téléphone** : VoiceOver, TalkBack, geste dans le ticket.
- **En ligne le 30/11** : serveur `46f015f` (`/health`, CI verte, migration appliquée). **App publiée** avec l'accord de Rémi (mise à jour à distance de `46f015f`) : 1.1.5 `dd3ff8fd`, `1.1.4 · ios` `1ea38deb`, `1.1.3 · android` `689f040b`.

## [1.7.96] — 2026-11-30 — Blasons entiers, rappel de note consolidé, auto-audit

- **Pourquoi** : Rémi (30/11) : « les logos des blasons sont trop gros, ne s'affichent pas correctement » ; « la notification pour noter ne part pas 10 min après » ; « fais une audite de tout ce qu'on a fait ».
- **Blasons** (`vignette-evenement.tsx`) : `contain` + marge de 14 % du rond, au lieu de `cover` qui agrandissait les blasons serrés de la bibliothèque jusqu'à les couper. Vérifié à l'aperçu web.
- **« Note ta commande »** (`surveillance-commandes-flaix.service.ts`) : la lecture, les Live Activities et les rappels avaient un seul `try` : une erreur annulait le rappel à chaque tour. Chaque étape a le sien.
- **« ouvre à null »** (`saison.screen.tsx`) : un lieu Flaix sans heure réglée et un match sans heure Flaix faisaient dire « La commande ouvre à null le jour de l'événement ».
- **Correctif d'audit** sur 1.7.95 : la remise lue dans la liste ne clôt plus un suivi ENCORE ACTIF (sa Live Activity restait sur « prête »).
- **Auto-audit** : `brain/audits/AUTO_AUDIT_CLAUDE_DEVELOPPEMENTS_2026-11-29_30.md` (livraisons, vérifications, limites, points pour Codex).
- **Documentation complète** (Rémi, 30/11 : « tous les documents, à chaque fois ») : ARCHITECTURE, TESTING_STRATEGY, AGENTS, DEPLOIEMENT, SECURITE (mot de passe oublié en service, démarrage, failles), DESIGN_SYSTEM (ticket « Mes commandes », blasons), Word des phases régénéré ; **`SOMMAIRE.md`** créé (tous les documents classés, ordre de lecture par lecteur) ; la règle est écrite dans CLAUDE.md § 3.
- **Tests** : serveur 1273/1273, intégration 242/242, typage, lint ; app 233/233, `tsc`, lint.
- **Publié le 30/11** avec l'accord de Rémi (mise à jour à distance de `caf94b3`, 1.7.95 + 1.7.96, après CI verte) : 1.1.5 `94348a36`, `1.1.4 · ios` `21ae241d`, `1.1.3 · android` `c649e607`.
- **Décidé (Rémi, 30/11)** : pas de repli du rappel de note sans remise — pendant un événement, l'opérateur Flaix marque toujours la remise.

## [1.7.95] — 2026-11-30 — Commandes Flaix : le retour en arrière suivi, « Note ta commande » qui ne se perd plus

- **Pourquoi** : Rémi (30/11) : « je repasse la commande en préparation dans Flaix, l'app reste en mode récupéré » ; « Note ta commande » absent à côté de « Voir le reçu » ; « je ne reçois plus la notification pour noter ». Les journaux de la commande d'essai n'étaient plus consultables (déploiement remplacé) : corrigé d'après le code, en fermant toutes les failles trouvées.
- **Le retour en arrière** (BUG-2026-061) : une commande vue « récupérée » ou annulée n'était plus jamais relue. Désormais, quand la liste lue chez Flaix la dit de nouveau en cours, le suivi reprend (état de la liste, remise oubliée, relance de note remise à zéro). L'app relit l'état en direct juste après la liste, à l'ouverture de « Mes commandes ».
- **La remise manquée** (BUG-2026-062) : « Note ta commande » (le lien et le rappel 10 min après) n'existait que si le suivi avait VU la remise. Une commande lue pour la première fois déjà récupérée, ou dont la remise avait été manquée, n'était jamais notable. La liste fait foi : une remise des dernières 24 h est retenue.
- **Le rappel abandonné laisse une trace** : sans appareil inscrit, le rappel était abandonné sans un mot dans le journal ; il écrit maintenant « non envoyée (aucun appareil inscrit) ».
- **Non changé** : les commandes BreakEat (hors Flaix) n'ont pas de rappel de note — jamais prévu ; proposé à Rémi.
- **Tests** : intégration 242/242 (dont 2 nouveaux : remise lue dans la liste → notable et rappel ; retour en arrière → suivi repris puis remise réelle), serveur 1273/1273, typage, lint ; app 233/233, `tsc`, lint.

## [1.7.94] — 2026-11-30 — La compétition d'un match, sous le nom de l'adversaire

- **Pourquoi** : Rémi (30/11) : « en dessous du nom de l'équipe adverse, je veux mettre Coupe de France, Ligue Europa… ». Aucune case n'existait, et Flaix ne transmet que le nom de l'événement. Et un piège : « Le Mans FC vs Lens - Coupe de France » coupait le nom en trois morceaux — l'adversaire n'était plus reconnu, le blason ne s'affichait pas.
- **Base** : `Event.competition` (TEXT, nullable), migration `20261130_competition_evenements` (une colonne, aucune ligne réécrite ; rejouée sur base vierge).
- **Lue dans le nom** (`+ backend/src/modules/events/competition.ts`, pur, testé) : à la fin (« … - Coupe de France », « … (Ligue Europa) ») ou au début (« Coupe de France : … »), parmi les compétitions CONNUES seulement — un morceau inconnu après un tiret reste une équipe. `equipesDuNom` lit le nom SANS elle : l'adversaire et le blason sont retrouvés.
- **Où elle se remplit** : à la création (saisie, sinon lue dans le nom) ; sur la fiche du match (vide = effacée) ; à l'import Flaix, lue dans le nom Flaix et **complétée seulement**, jamais écrasée.
- **Dashboard** : case « Compétition » dans « Créer un événement » et sur la fiche de chaque match ; affichée dans la liste.
- **App** : sous le nom de l'adversaire, sur la tuile du calendrier de la saison et sur sa carte. Une tuile du mois en a une : toutes gardent la ligne, pour rester alignées. Aussi transmise par « À ne pas manquer » (pas encore affichée là).
- **Tests** : 6 sur la lecture du nom, 1 sur la création, 1 sur l'import Flaix ; serveur 1273/1273, intégration 240/240, `db:verifier`, typage ; dashboard 36/36 et `next build` ; app 233/233, `tsc`, lint.
- **Publié le 30/11** avec l'accord de Rémi (mise à jour à distance de `8993c49`, après CI verte) : 1.1.5 `4b08d065`, `1.1.4 · ios` `aa4f4c2b`, `1.1.3 · android` `9b68d966`. Les matchs déjà créés à la main ne sont pas complétés : leur case se remplit sur la fiche.

## [1.7.93] — 2026-11-30 — Blasons : l'hôte reconnu malgré « Les », variantes Spartiates et Rapaces

- **Pourquoi** : Rémi (30/11) : « si je prends Marseille, tu me fais apparaître l'OM au lieu des Spartiates ? ». En relisant avec les noms RÉELS des lieux : « Les Rapaces de Gap » et « Les Spartiates de Marseille » ne correspondaient pas à « Rapaces de Gap » et « Spartiates de Marseille » de la bibliothèque (comparaison exacte). L'hôte n'était pas reconnu, la ligue restait inconnue, et « Spartiates vs Angers » ou « Marseille - Nice » ne recevaient **aucun** blason. Jamais un faux — un absent.
- **Fait** :
  - `cleBlason` (`backend/src/modules/events/blasons.ts`) ignore l'article du début (« Le », « La », « Les », « L' ») ; seulement en tête ;
  - la liste `outils/blasons/…` gagne les variantes « Spartiates » et « Rapaces » ;
  - 4 tests sur les vrais cas : aux Spartiates, Angers et Nice → clubs de hockey ; chez les Rapaces, « Marseille » → Spartiates ; au Mans, « Marseille » → OM, « Angers » → SCO.
- **Tests** : serveur 1265/1265, typage, lint ; back-office : la liste livrée se lit toujours en 30 clubs.
- **À faire par Rémi** : coller la liste (ou la recoller si c'est déjà fait : les clubs existants sont mis à jour) ; les matchs à venir sans blason sont complétés à l'import.

## [1.7.92] — 2026-11-30 — « Mes commandes » : le nouveau ticket, deux onglets, le talon arraché

- **Pourquoi** : Rémi (30/11) a choisi et validé un nouveau ticket sur une planche de propositions (privée, « Mes commandes — design final ») : plus lisible au comptoir, plus « billet ».
- **Le ticket** (`apps/mobile/src/screens/order-history.screen.tsx`, BreakEat et Flaix, un seul composant `Ticket`) :
  - ticket blanc sur fond beige crème, tickets plus espacés (28 au lieu de 16) ;
  - **la date sur chaque ticket**, avec le lieu (« Stade Marie-Marvingt · 30 nov. 2026 ») ;
  - un **talon** à droite qui porte le numéro : jaune « Reçue », orange « En préparation », vert « Prête à retirer », toujours avec « Au comptoir · Montre ce numéro » ;
  - la **ligne de découpe** passe par le centre des deux encoches (tirets dessinés un par un, identiques iOS et Android) ;
  - **récupérée : le talon est arraché** le long des pointillés — deux morceaux, bords dentelés, talon blanc de travers, numéro en noir ;
  - **annulée** : talon gris, prix et numéro barrés, aucun lien.
- **Les gestes** : des liens (icône + intitulé orange) dans le ticket, plus de gros boutons. En cours : « Voir le détail ». Récupérée : « Note ta commande » et « Voir le reçu » ; une fois notée, **les étoiles données** remplacent « Note ta commande ».
- **Retirés de la liste** : **« Je suis arrivé »** (Rémi : il ne servait pas) et « Y aller » — le plan des buvettes reste dans le suivi (« Voir le détail »). La route serveur et le bouton de la Live Activity ne changent pas.
- **Deux onglets** : « Toutes » est supprimé ; l'écran **s'ouvre sur « En cours »** ; « Récupérées » se termine par les commandes annulées ou restituées, sous leur titre — rien ne disparaît (`+ lib/onglets-commandes.ts`, testé). Rien en cours : « Aucune commande en cours », « Trouver un lieu », « Voir mes commandes récupérées ».
- **Libellés** : « Commande reçue » devient « Reçue » sur le ticket (il était coupé) ; une commande COMPLETED s'y lit « Récupérée ».
- **Vérifié** : app 233/233 (5 nouveaux), `tsc`, lint ; rendu réel sur l'export web avec des commandes simulées dans la page (en cours, récupérées, notée, annulée, rien en cours).
- **Publié le 30/11** avec l'accord de Rémi (mise à jour à distance de `170b140`, après CI verte) : 1.1.5 `6f7c0897`, `1.1.4 · ios` `be2a460e`, `1.1.3 · android` `56dbf1a0`.

## [1.7.91] — 2026-11-30 — Audit de suivi Codex : la dernière recherche gagne, reprises affinées

- **Pourquoi** : l'audit de suivi Codex du 29/11 (aucune régression) laissait trois finitions. Réponse : `brain/audits/REPONSE_AUDIT_SUIVI_CORRECTIONS_CLAUDE_PERFORMANCE_2026-11-29.md`.
- **Seule la dernière recherche s'affiche** (`+ apps/mobile/src/lib/derniere-requete.ts`, écran des lieux) : la réponse de « ga » arrivée après celle de « gap » l'écrasait. Lancer une recherche annule la précédente et la numérote ; une réponse périmée est ignorée ; l'écran quitté annule tout. `apiSearchVenues` accepte un signal.
- **Reprises affinées** (`reprise-lecture.ts`) : la réponse 502/503/504 abandonnée est libérée ; la pause entre deux essais s'arrête si l'écran annule ; seule l'erreur réseau de `fetch` (`TypeError`) est reprise.
- **Trouvé en corrigeant** : `fetchAvecDelai` abandonnait le délai de 15 s dès qu'une lecture portait son propre signal. Les deux coupent maintenant la même requête.
- **Failles ignorées** : raisons, décideur et date de réexamen (au plus tard le 01/03/2027) écrits à côté de la liste, dans `pnpm-workspace.yaml`.
- **Tests** : app 228/228 (8 nouveaux), `tsc`, lint.
- **Publié le 30/11** avec l'accord de Rémi (mise à jour à distance de `2a92d72`, après CI verte) : 1.1.5 `4f063abd`, `1.1.4 · ios` `68d2cc09`, `1.1.3 · android` `9c292255`.

## [1.7.90] — 2026-11-29 — Audit Codex, suite : lectures reprises, app allégée de 10 Mo, recherche des lieux ×5

- **Pourquoi** : les trois points laissés ouverts par la réponse à l'audit Codex du 29/11. Rémi : « à faire ».
- **App — une lecture perdue est reprise** (`+ apps/mobile/src/lib/api/reprise-lecture.ts`, branché dans `req` de `mobile-api.ts`) :
  - la 4G d'un stade perd des requêtes, et l'app n'en reprenait aucune. Les reprises de `query-client.ts` ne servaient à rien : aucun écran n'utilise `useQuery` ;
  - **GET seulement**, deux reprises après ~0,5 s puis ~1,5 s (±25 % au hasard, pour ne pas faire revenir tous les téléphones au même instant). Reprises : erreur réseau, 502/503/504 ;
  - jamais : une écriture (commande, paiement), un délai dépassé (serveur saturé : relancer ajouterait de la charge), un 429, une requête annulée par l'écran.
- **App — 10 Mo de moins** : `App.expo.tsx` importait `@expo-google-fonts/inter` (et Raleway, Oswald) par l'index du paquet, qui `require` toutes les graisses ; `@expo/vector-icons` de même, avec toutes les familles. Metro ne trie pas. Chaque graisse et chaque famille d'icônes s'importe désormais par son propre chemin. **Export Android mesuré : 17,3 Mo → 7,3 Mo, 61 polices → 13.** Rendu vérifié sur l'export web : polices et icônes chargées.
- **Serveur — la recherche des lieux à proximité** (`public-venues.controller.ts`) :
  - le rayon s'applique AVANT la projection (copie profonde, fenêtre de commande, calendrier de la saison) : le chemin par défaut de l'app (10 km, une poignée de lieux) payait le prix des cinquante ;
  - sans position ni recherche, la réponse vide part sans rien lire ;
  - **banc de charge** (50 lieux, 1 950 matchs, 50 clients, même machine) : scénario `proche` **22 → 112 req/s, p50 2,35 s → 0,38 s**. La recherche par nom (`stade`, 50 lieux rendus) ne change pas : elle rend vraiment 50 lieux.
- **Tests** : app 220/220 (dont 7 nouveaux, les reprises), typage ; serveur 1261/1261 (dont 2 nouveaux : rien de lu sans position, seuls les lieux à portée sont comptés, le bord du rayon reste), typage, lint.
- **Publié le 29/11** avec l'accord de Rémi (mise à jour à distance de `203835b`) : 1.1.5 `951fc6d1`, `1.1.4 · ios` `21e2aeb7`, `1.1.3 · android` `248f51a5`.

---

## [1.7.89] — 2026-11-29 — « Mot de passe oublié » dans le dashboard et le back-office

- **Pourquoi** : Rémi (29/11) : « il n'y a pas de fonction si j'ai oublié mon mot de passe sur le back-office et le super admin ». Le serveur avait le parcours depuis l'app mobile (`password-reset.service.ts` : code à six chiffres par e-mail, 15 minutes, cinq essais, réponse identique que le compte existe ou non, toutes les sessions fermées à la fin) ; les consoles n'avaient pas la page.
- **Fait** (admin et back-office, aucun changement serveur) :
  - `+ app/mot-de-passe-oublie/page.tsx` : l'adresse → le code et le nouveau mot de passe (deux fois). Hors du groupe de routes protégé : la page s'ouvre sans être connecté ;
  - un lien « Mot de passe oublié ? » sous le mot de passe de `login/page.tsx` ;
  - `apiReinitialisationDisponible`, `apiDemanderCode`, `apiChoisirMotDePasse` dans les clients ;
  - `+ lib/mot-de-passe-oublie.ts` : les contrôles du serveur faits avant l'envoi (six chiffres, 8 à 72 caractères), plus la confirmation, pour ne pas gâcher un des cinq essais.
- **Même compte partout** : le nouveau mot de passe vaut pour l'app, le dashboard et le back-office.
- **Tests** : admin 36/36, back-office 27/27 (3 nouveaux chacun), lint, les deux `next build` ; rendu vérifié dans le navigateur (connexion, étape adresse, étape code avec une réponse serveur simulée).
- **Non fait** : la console opérateur, non demandée.

---

## [1.7.88] — 2026-11-29 — Audit Codex : démarrage raté, Next.js 15.5.29, effect

- **Pourquoi** : l'audit Codex du 29/11 (charge, connectivité, sécurité). Réponse point par point dans `brain/audits/REPONSE_AUDIT_CODEX_CHARGE_CONNECTIVITE_SECURITE_2026-11-29.md`.
- **Un démarrage raté arrête le processus** (BUG-2026-060) :
  - le filet `unhandledRejection` de `main.ts` avalait aussi l'échec du démarrage. La base se connecte pendant `listen`, hors de la zone où Nest arrête le processus. Base injoignable au redémarrage ⇒ un processus vivant qui n'écoute rien, et que Railway ne relance pas ;
  - `+ backend/src/common/helpers/demarrage.ts` (`demarrerOuQuitter`) : journalise, puis sort en code 1. Railway relance.
- **Dépendances** : Next.js 15.5.29 (admin, back-office, opérateur : trois avis modérés) ; `effect` forcé en `^3.22.1` (avis high, tiré par `@prisma/config`). `pnpm audit --prod` : 23 → 19 avis, plus aucun high non ignoré.
- **Ménage** : les 12 assertions non nulles de `flux-matchs-flaix.spec.ts` ; le commentaire de tête de `App.expo.tsx`, qui disait que la production passait par `App.tsx` (faux, CLAUDE.md § 7).
- **Réfuté en production** : la compression (Railway gzippe déjà) et Redis (`/ready` : compteurs partagés).
- **Tests** : serveur 1259/1259, typage, lint ; essai réel du serveur compilé sur une base injoignable → code de sortie 1 ; admin 33/33, back-office 24/24, opérateur 34/34, et les trois `next build`.
- **Non fait, retenu** : reprises des lectures sur coupure (mise à jour à distance, accord de Rémi), polices allégées, profilage de `/public/venues`.

---

## [1.7.87] — 2026-11-29 — Blasons : les ligues, et la Ligue 1 et la Ligue Magnus prêtes à coller

- **Pourquoi** : Rémi (29/11) : « fais de même pour la Ligue 1, pour Le Mans FC ». La bibliothèque était vide. Et « Angers », « Nice », « Marseille » existent en Ligue 1 **et** en Ligue Magnus : une simple recherche par nom aurait posé un blason de foot sur un match de hockey.
- **La ligue** (`blasons_clubs.ligue`, migration `20261129b_ligue_blasons`) : un nom présent dans deux ligues se départage par la **ligue de l'hôte**. L'hôte est lu dans le nom du match, sinon on prend le club ou le lieu : Gap → Magnus, Le Mans → Ligue 1. Toujours ambigu : on ne devine pas. `equipesDuNom` rend l'hôte et l'adversaire ; `trouverBlason` prend les pistes de l'hôte. Appliqué à l'import, à la création et à `appliquer`.
- **Import d'une liste** :
  - `POST /backoffice/blasons/import` (SUPER_ADMIN) : un club existant (même nom) est mis à jour, une ligne refusée n'arrête pas les autres, et les matchs à venir sont complétés une fois à la fin ;
  - back-office, carte « Importer une liste » : une ligne par club, `Ligue ; Nom ; variantes ; logo` (`lib/blasons-import.ts`, testé) ; un champ « Ligue » sur la fiche d'un club.
- **La liste livrée** : `outils/blasons/ligue1-2026-2027-et-ligue-magnus-2025-2026.txt`, prête à coller.
  - **18 clubs de Ligue 1 2026-2027**, dont Le Mans FC et l'ESTAC Troyes, promus.
  - **12 clubs de Ligue Magnus 2025-2026**, dont les Rapaces de Gap.
  - Compositions lues sur Wikipédia, avec les variantes de nom (« Lemans FC », « OM », « PSG »…).
  - Logos : images des articles Wikipédia ; les SVG sont remplacés par leur rendu PNG en 330 px, parce que l'app n'affiche pas de SVG et que Wikimedia n'accepte plus que des largeurs standard.
  - **Les 30 adresses ont été vérifiées** : chacune rend une image PNG.
- **Tests** : 8 tests purs (dont les ligues), serveur 1257/1257, intégration 240/240 (« Angers » départagé sur une vraie base, liste recollée = mise à jour), back-office 24/24 (dont la liste livrée : 30 clubs, aucune erreur), `db:verifier`, `next build`.
- **Non fait** : coller la liste dans le back-office, ce qui demande la session de Rémi.

## [1.7.86] — 2026-11-29 — Documentation : les blocs du 27 au 29/11

- **Pourquoi** : demande de Rémi (29/11), « comme d'habitude ».
- **Manuel** : « Les blocs livrés du 27 au 29/11/2026 », au format du manuel (quoi, pourquoi, références de code, données, risques, débogage), et cinq leçons.
- **Mis à jour** : ARCHITECTURE (import toutes les 5 min, module des blasons), CARTE_DU_CODE, TESTING_STRATEGY (deux règles), ROADMAP, REPRISE.
- **Comptes rendus** (`brain/taches/`) : fermeture Flaix et Click & Collect ; blasons automatiques.
- **Word** : `PHASES_DE_DEVELOPPEMENT.docx` régénéré.
- Aucun code modifié.

## [1.7.85] — 2026-11-29 — Le blason passe devant l'affiche pour un match de sport

- **Pourquoi** : Rémi (29/11) : « je préfère le blason pour les matchs de sport ». L'affiche l'emportait toujours, et l'import Flaix pose son image de couverture sur chaque événement. Un match de hockey montrait donc cette couverture au lieu du blason de l'adversaire.
- **App** : un match qui a un blason d'adversaire le montre, dans la tuile du calendrier, dans la carte du match et dans « À ne pas manquer ». L'affiche reste pour ce qui n'a pas de blason (concert, spectacle). Règle pure : `lib/visuel-match.ts` (`afficheAMontrer`), testée.
- **Tests** : app 213/213, typage, lint. **À publier par mise à jour à distance.**
- + `apps/mobile/src/lib/visuel-match.ts` (+ test) ; ~ `components/vignette-evenement.tsx`, `screens/saison.screen.tsx`

## [1.7.84] — 2026-11-29 — Les blasons automatiques : l'adversaire lu dans le nom, une bibliothèque des clubs

- **Pourquoi** : Rémi (29/11) : « une automatisation des logos pour chaque club ». Le flux Flaix donne `adversaire: null` et aucun logo. Chaque blason se posait match par match.
- **L'adversaire lu dans le nom** (`modules/events/blasons.ts`, `adversaireDuNom`) :
  - « Gap vs Rouen », « Gap – Rouen », « Gap contre Rouen » donnent « Rouen » ;
  - l'hôte se reconnaît par l'équipe à domicile Flaix (`equipeDomicile`), le nom du lieu ou du club, même quand il est nommé en second ;
  - un nom composé (« Saint-Étienne ») n'est pas un match.
- **La bibliothèque des blasons** (table `blasons_clubs`, migration `20261129_blasons_clubs`) : le back-office a une page **« Blasons des clubs »** (nom, variantes, logo ; SUPER_ADMIN, routes `/backoffice/blasons`).
  - Un club enregistré complète **tout de suite** les matchs à venir qui n'ont pas de blason.
  - Ensuite, l'**import Flaix** (toutes les 5 min) et la **création d'un événement** posent l'adversaire et le blason tout seuls.
  - **On complète, on ne remplace jamais** : un adversaire ou un blason posé à la main reste.
- **À savoir** : dans l'app, une **affiche** l'emporte sur le blason. Un match importé avec l'image de couverture de Flaix montre donc l'affiche.
- **Tests** : 6 tests purs, 3 d'import, 1 de création, 1 de garde SUPER_ADMIN, 2 d'intégration (application aux matchs à venir seulement, blason à la main intact, doublon refusé). Serveur 1255/1255, intégration 239/239, `db:verifier`, back-office 21/21 et `next build`.
- + `backend/src/modules/blasons/`, `modules/events/blasons.ts` (+ spec), `test/integration/blasons.int-spec.ts`, back-office `blasons/page.tsx` ; ~ `flux-matchs-flaix.ts` (+ spec), `import-matchs-flaix.service.ts`, `events.service.ts` (+ spec), `schema.prisma`, `app.module.ts`, back-office `layout.tsx`, `backoffice-client.ts`

## [1.7.83] — 2026-11-29 — La commande fermée dans Flaix se ferme dans l'app ; « Click & Collect indisponible » par événement

- **Pourquoi** : Rémi (28/11) :
  - quand il ferme la commande dans les réglages horaires de Flaix, l'app affichait toujours « Commande ouverte ». BreakEat ne fermait qu'à la fin du match et ignorait `commande.ouverte` du flux ;
  - il veut aussi pouvoir déclarer un événement sans service, faute d'affluence, avec un message à la place des heures d'ouverture.
- **Règle métier changée** : la commande d'un match Flaix se ferme aussi quand **Flaix la dit fermée** après son heure d'ouverture, et quand le club coche **« Click & Collect indisponible »**.
- **Serveur** :
  - l'import du flux lit `commande.ouverte`, **toutes les 5 minutes** (au lieu de 10, demande de Rémi). `false` après l'heure d'ouverture ferme (`Event.flaixCommandeFermeeLe`), et `true` rouvre. `false` avant l'ouverture, c'est l'attente normale : rien ne se ferme ;
  - la fenêtre de commande exclut ces deux cas (`ouvrable`) ;
  - la saison rend `indisponible` (`click-collect` ou `fermee`) par match.
  - Migration `20261128_click_collect_et_fermeture_flaix` : une colonne booléenne (faux par défaut) et une colonne de date nullable. Rejouée sur une base vierge.
- **Admin** :
  - une coche **« Click & Collect indisponible pour cet événement »** dans « Créer un événement » et sur la fiche du match (enregistrée tout de suite, modifiable aussi sur un match importé de Flaix) ;
  - l'état du match affiche « Click & Collect indisponible » ou « Fermé dans Flaix » ;
  - les textes passent de « 10 minutes » à « 5 minutes ».
- **App (mise à jour à distance)** : la carte du match dit « Click & Collect indisponible pour cet événement » ou « Commande fermée », et la tuile aussi, à la place de l'heure d'ouverture.
- **Non vérifié** : que Flaix passe bien `ouverte` à `false` quand on ferme dans ses réglages. Les flux n'avaient aucun match à venir le 28/11 : à essayer.
- **Tests** : serveur 1245/1245 (fermeture Flaix, fenêtre, import), intégration 237/237, admin 33/33, app 210/210, `db:verifier`, typage, lint, `next build`.

## [1.7.82] — 2026-11-28 — Créer un club en une fois : logo, photo, ouverture, mots-clés, calendrier Flaix

- **Pourquoi** : Rémi (28/11), après « Créer un événement » : « fais-le aussi pour le club ». La création d'un club (back-office) ne prenait que le nom, l'adresse, le GPS, le rythme, Flaix oui/non et l'accès du responsable. Le reste se réglait ensuite dans la console du club.
- **Back-office**, nouvelle partie « Apparence et calendrier (facultatif) » :
  - le **logo** du club et la **photo** du lieu ;
  - **« La commande ouvre à »** et les **mots-clés** de recherche ;
  - pour un lieu Flaix, le **lien de la page événements Flaix**. Rempli, il active le calendrier à la création : les matchs arrivent tout de suite, avec leurs liens de commande.
- **Récapitulatif** : il dit « Calendrier Flaix activé : N matchs importés », ou pourquoi non. Un échec du calendrier ne défait jamais le club : il se règle ensuite dans « Événements & configuration ».
- **Serveur** : `POST /backoffice/organizations` accepte `logoUrl`, avec le même contrôle que la modification. Le lieu et le calendrier passent par les routes existantes (création du lieu, `PUT …/flux-flaix`, que le SUPER_ADMIN franchit).
- **Tests** : serveur 1238/1238 (logo à la création), back-office 21/21, typage, lint, `next build`. **Non vérifié** dans le back-office connecté.
- ~ `backend/src/modules/backoffice/dto/create-backoffice-org.dto.ts`, `backoffice.service.ts` (+ spec), back-office `organizations/page.tsx`, `backoffice-client.ts`

## [1.7.81] — 2026-11-28 — Créer un événement en une fois : lien Flaix, adversaire, blason, affiche

- **Pourquoi** : Rémi (28/11) : « pourquoi je dois revenir sur l'événement pour mettre le logo, le lien et les autres informations ? ». Le formulaire « Créer un événement » ne demandait que le nom et les dates. Tout le reste se posait ensuite sur la fiche du match.
- **Admin** : le formulaire demande aussi, en facultatif :
  - le **lien de commande Flaix** du match (lieu Flaix seulement), complété tout seul de `topbar=0` et des étiquettes ;
  - l'**adversaire** et son **blason** ;
  - l'**affiche**.

  Tout reste modifiable sur la fiche.
- **Serveur** : `POST /organizations/:orgId/events` accepte ces quatre champs. Ils sont contrôlés **avant** toute écriture, par la même méthode que la fiche (`EventsService.champsAffichage`, extraite de `definirLiensCommandeFlaix`) : un lien non Flaix est refusé avec le nom du match, et rien n'est créé. Un champ vide ne pose rien.
- **Tests** : 3 nouveaux (tout posé à la création, lien refusé sans rien créer, champs vides), serveur 1237/1237, intégration 237/237, typage, admin `next build`.
- ~ `backend/src/modules/events/events.service.ts` (+ spec), `dto/create-event.dto.ts`, admin `events/page.tsx`, `admin-client.ts`

## [1.7.80] — 2026-11-28 — Chaque lien de match Flaix reçoit `topbar=0` et les étiquettes d'identité

- **Pourquoi** : demande de Rémi (28/11) : ajouter automatiquement à chaque lien d'événement `?topbar=0&firstname=[#firstname]&lastname=[#lastname]&mail=[#mail]&phone=[#Votre portable]`. `topbar=0` affiche la page Flaix sans sa barre du haut dans l'app. Les étiquettes donnent l'identité du client à Flaix, et surtout son e-mail, sans lequel sa commande n'apparaît pas dans « Mes commandes ». Jusqu'ici, seul l'import ajoutait les étiquettes, et aucun lien n'avait `topbar=0`.
- **Serveur** : `common/helpers/completer-lien-flaix.ts` **ajoute ce qui manque, sans jamais remplacer ce que le club a mis**. Il est appliqué à trois endroits :
  - l'import du flux des matchs ;
  - un lien collé dans la console (le club voit le lien complet après l'enregistrement) ;
  - **la remise du lien à l'app** : les liens déjà enregistrés sont couverts sans migration.
- **Conséquence** : chaque lien attend maintenant une identité. L'app propose donc « Pour commander plus vite » à un compte sans téléphone, une fois par visite (BUG-2026-051), comme pour les liens importés jusqu'ici. Un visiteur sans compte reçoit le lien avec `topbar=0` seulement.
- **Console** : le texte d'aide sous les liens dit que BreakEat complète tout seul.
- **Tests** : 5 nouveaux (`completer-lien-flaix.spec.ts`), 12 attentes mises à jour (le nouveau comportement), serveur 1234/1234, intégration 237/237, typage. Admin 32/32.
- + `backend/src/common/helpers/completer-lien-flaix.ts` (+ spec) ; ~ `flux-matchs-flaix.ts`, `events.service.ts`, `public-venues.controller.ts` (+ specs), `import-matchs-flaix.int-spec.ts`, admin `liens-commande-flaix.tsx`

## [1.7.79] — 2026-11-27 — Les avis sur les stores : la demande après la feuille, et « Noter BreakEat » dans le profil

- **Pourquoi** : Rémi (27/11) : « comment les notes vont sur les stores ? j'ai pas l'impression que ça marche ». Les notes de commande restent chez BreakEat (jamais envoyées aux stores, Apple et Google l'interdisent). Une note de 4-5 étoiles demande seulement la fenêtre d'avis du système. Celle-ci ne s'affiche jamais sur TestFlight, 3 fois par an au plus sur l'App Store, et Google la rationne. Et la demande partait **pendant que la feuille de note se refermait**, moment où iOS peut l'ignorer sans rien dire (cause probable, non prouvée).
- **App** :
  - la demande part **une seconde après** la fermeture de la feuille (`demanderNoteAppStoreApresFeuille`) ;
  - le profil gagne **« Noter BreakEat sur l'App Store / sur Google Play »**. Le bouton ouvre la fiche du store directement sur « écrire un avis », avec le web en secours. Il marche à chaque fois, et c'est autorisé, puisque le client choisit d'y aller. Il n'apparaît pas sur le web.
- **Tests** : app 210/210 (dont les adresses des fiches), typage, lint. **Non vérifié sur téléphone** : la fenêtre système ne se prouve que sur la version App Store / Play.
- + `apps/mobile/src/lib/fiche-store.ts` (+ test) ; ~ `lib/note-app-store.ts`, `components/noter-commande.tsx`, `screens/profile.screen.tsx`

## [1.7.78] — 2026-11-27 — Back-office : tous les avis d'un coup, filtrables, et les nouveaux signalés

- **Pourquoi** : Rémi (27/11) : « que tous les avis s'affichent, que je puisse les filtrer, et ne pas regarder un par un s'il y a eu de nouveaux avis ». La page « Avis clients » exigeait de choisir un club.
- **Serveur** : `GET /backoffice/avis` (SUPER_ADMIN seulement, testé) rend les 500 derniers avis de la plateforme, BreakEat et Flaix, chacun avec son club. Une note Flaix est rattachée par son match, sinon par son lieu, si un seul club le porte. Le jeton n'est jamais renvoyé.
- **Back-office, « Avis clients »** :
  - par défaut, **Tous les clubs** : la liste complète, la plus récente en haut ;
  - **filtres** : club, étoiles (dont « 1-2 ★ à traiter »), avec commentaire ;
  - **« Nouveau »** sur ce qui est arrivé depuis la dernière visite, et leur nombre en tête ;
  - un club choisi garde sa moyenne et sa répartition, puis la même liste filtrable.
- **Tableau de bord** : une carte « Avis clients » dit « 3 nouveaux avis », ou « 12 avis · rien de nouveau ».
- **« Nouveau »** se souvient de la dernière visite dans le navigateur (`localStorage`). Sur un autre ordinateur, tout repart de zéro, sans rien casser.
- **Tests** : serveur 1229/1229 (garde SUPER_ADMIN), intégration 237/237 (dont la liste de la plateforme), back-office 21/21 (filtres, nouveaux), typage, lint, `next build`.
- + `backend/src/modules/stats/stats.controller.spec.ts`, `apps/backoffice/src/lib/avis.ts` (+ spec), `apps/backoffice/src/components/tous-les-avis.tsx` ; ~ `stats.service.ts`, `stats.controller.ts`, `avis-flaix.int-spec.ts`, back-office `avis/page.tsx`, `overview/page.tsx`, `backoffice-client.ts`

## [1.7.77] — 2026-11-27 — Les notes des commandes Flaix arrivent dans « Avis »

- **Pourquoi** : Rémi (27/11) notait ses commandes Flaix (« Note ta commande ») et ne voyait rien dans « Avis », ni dans l'admin ni dans le back-office. Ces notes sont enregistrées depuis la 1.7.64 dans `notes_commandes_flaix`, mais la page « Avis » ne lisait que les notes des commandes BreakEat (`OrderRating`). Rien n'était perdu (BUG-2026-059).
- **Serveur** : `StatsService.getOrgRatings` (la route commune à l'admin et au back-office) ajoute les notes Flaix du club à la moyenne, à la répartition et à la liste, avec le numéro de commande et le point de retrait.
  - **Rattachement** : par le match importé (`Event.flaixEventId`), à défaut par le lieu (`Venue.flaixVenueId`).
  - **Garde** : une note dont le match appartient à un AUTRE club n'est jamais prise par le lieu.
  - Le jeton Flaix n'est jamais renvoyé : la ligne porte une empreinte.
- **Ce qui ne remonte pas** : une note sans match ni lieu connu chez BreakEat (commandes suivies avant le 26/11, dont la fiche n'enregistrait pas encore le lieu).
- **Tests** : intégration 236/236 (dont 2 nouveaux : rattachement par le match et par le lieu, cloisonnement entre clubs, jeton jamais renvoyé), serveur 1227/1227, typage.
- ~ `backend/src/modules/stats/stats.service.ts` ; + `backend/test/integration/avis-flaix.int-spec.ts`

## [1.7.76] — 2026-11-27 — Un lien pour trouver les coordonnées GPS d'une adresse

- **Pourquoi** : demande de Rémi (27/11) : un accès rapide pour trouver les coordonnées GPS d'une adresse, là où on les saisit.
- **Admin** (fiche du lieu, sous les champs Latitude / Longitude) et **back-office** (création d'un club, sous « Coordonnées GPS ») : « Trouver les coordonnées d'une adresse : coordonnees-gps.fr ». Le lien s'ouvre dans un nouvel onglet.
- **Tests** : typage, lint et `next build` des deux consoles.
- ~ `apps/admin/src/app/(admin)/organizations/[id]/page.tsx`, `apps/backoffice/src/app/(backoffice)/organizations/page.tsx`

## [1.7.75] — 2026-11-27 — Les affiches du calendrier en grand, à leur vraie forme

- **Pourquoi** : Rémi (27/11), capture du Dôme de Marseille : « un peu petit, les images en présentation ». Dans la tuile du calendrier, une affiche avait la hauteur d'un blason (48 × 72 points) et était recadrée en portrait. Dans la carte du match, elle tenait dans un cadre 2:3 de 88 × 132 points. Or l'image de couverture de Flaix, que l'import pose en affiche, est en **paysage** (1200 × 630 recommandé). On n'en voyait qu'une bande.
- **App** :
  - la carte du match montre l'affiche **sur toute sa largeur, à la vraie forme du fichier** (`Image.getSize`), hauteur bornée à 340 points pour garder « Commander » à l'écran ;
  - la tuile montre l'affiche **entière** sur toute sa largeur, dans une case de 120 points ;
  - un blason reste rond (88 points, contre 72), centré ;
  - forme par défaut avant lecture : celle de Flaix (1200 × 630).
- **Règle** : `lib/cadre-affiche.ts` (fonction pure, testée). L'ancien principe « on ne lit pas les proportions » est levé pour l'affiche en grand.
- **Tests** : app 206/206, typage, lint.
- + `apps/mobile/src/lib/cadre-affiche.ts` (+ test) ; ~ `components/vignette-evenement.tsx` (`AfficheEnGrand`), `screens/saison.screen.tsx`

## [1.7.74] — 2026-11-27 — Console : un match Flaix dit ce qu'il vit, plus « DRAFT »

- **Pourquoi** : Rémi (27/11) voyait « DRAFT » sur un match Flaix ouvert à la commande dans l'app et chez Flaix. Ce n'était pas une panne : pour un lieu Flaix, le serveur ouvre la commande à l'heure, avec le lien, quel que soit le statut (ADR-0009, `fenetre-commande.ts`). Seuls « suspendu », « annulé » et « terminé » la ferment. Un match importé naît en brouillon et y reste. L'écran le faisait passer pour fermé, et en anglais.
- **Admin, fiche du match Flaix** :
  - la pastille et le bloc « Statut » disent l'état réel : « Ouvert à la commande — jusqu'au… », « Bientôt ouvert — la commande ouvre le… », « Terminé », « Suspendu », « Annulé » ou « Lien Flaix manquant » ;
  - une ligne explique que Flaix ouvre et ferme seul ;
  - le menu ne propose que les gestes du club : laisser Flaix décider (ou rouvrir), suspendre, annuler, terminer.
- **Liste des événements** : même état réel pour un lieu Flaix. **Partout** : statuts en français (Brouillon, Actif, Suspendu, Terminé, Annulé), aussi dans le tableau de bord et sur un lieu BreakEat.
- **Règle** : `apps/admin/src/lib/statut-evenement.ts` applique les règles du serveur (heure de Flaix, sinon heure du lieu le jour du match, jamais après le début). L'heure du lieu y est lue à l'heure locale du navigateur (clubs en France).
- **Aucun changement de serveur ni de règle métier** : seul l'affichage change.
- **Tests** : 7 nouveaux (admin 32/32), typage, lint, `next build`. **Pas vu dans un navigateur connecté** : à regarder par Rémi.
- + `apps/admin/src/lib/statut-evenement.ts` (+ spec) ; ~ `events/[id]/page.tsx`, `events/page.tsx`, `dashboard/page.tsx`

## [1.7.73] — 2026-11-27 — Une commande Flaix s'ouvre dans BreakEat, avec « Signaler un problème »

- **Pourquoi** : Rémi (26/11) : toucher un ticket Flaix ouvrait la page de suivi de Flaix. Il voulait le même écran qu'une commande BreakEat (capture à l'appui), avec « Signaler un problème avec ma commande » qui prépare un e-mail à contact@breakeatapp.com. Aucune information nouvelle n'était nécessaire de Flaix.
- **App** : nouvel écran `SuiviFlaix`. Il reprend les styles du suivi BreakEat :
  - le numéro en grand, l'état, les étapes Payé → En préparation → Prête ;
  - le point de retrait, le détail des lignes et le total TTC ;
  - « Noter ma commande » si la commande est notable, « Voir le reçu » (le reçu officiel reste celui de Flaix, qui encaisse) et « Signaler un problème ».
- **D'où vient l'état** : la commande vient de « Mes commandes ». L'étape en direct est lue dans `/flaix/mes-suivis` (notre base), toutes les 10 s, et au retour au premier plan. Aucun appel de plus chez Flaix.
- **Ce qui ouvre l'écran** : toucher le ticket, ou « Suivre ma commande ».
- **Signalement** : l'e-mail porte le numéro, le lieu, le match, le point de retrait et l'heure, **jamais le jeton Flaix** (c'est un droit d'accès).
- **Refactor** : la table des mots de Flaix (`assigned` = en préparation…) passe dans `lib/etat-commande-flaix.ts`, partagée par le ticket et l'écran (avant, elle vivait dans le ticket seul).
- **Tests** : app 202/202 (dont 5 nouveaux sur la table des états), typage et lint. **Pas vu à l'écran** avant la mise à jour à distance.
- + `apps/mobile/src/screens/suivi-flaix.screen.tsx`, `src/lib/etat-commande-flaix.ts` (+ test)
- ~ `order-history.screen.tsx`, `order-tracking.screen.tsx` (styles et étapes exportés), `App.expo.tsx`, `navigation/root-navigator.tsx`

## [1.7.72] — 2026-11-26 — Documentation de passation : les blocs du 21 au 26/11

- **Pourquoi** : demande de Rémi (26/11) : chaque développement et chaque code expliqués dans les bons dossiers, « au cas où un développeur devrait reprendre mon code ». Les documents de gouvernance dataient du 17/11 et ne connaissaient ni le suivi Flaix, ni le flux des matchs, ni les corrections des notifications.
- **Manuel** (`brain/ENGINEERING_MANUAL.md`) : « Dernière mise à jour » en tête (gouvernance § 7.2), et « Les blocs livrés du 21 au 26/11/2026 » : une vue d'ensemble d'une commande Flaix, puis chaque bloc au format du manuel (quoi, pourquoi, comment, références de code avec lignes, données, tests, risques, débogage), et huit leçons.
- **Mis à jour** : `CARTE_DU_CODE.md`, `ARCHITECTURE.md` (flux Flaix, tâches planifiées), `DOMAIN_MODEL.md` (tables Flaix, `PushToken.canalCommandes`, champs Flaix de `Event` et `Venue`), `DEPLOIEMENT.md` (mises à jour sur plusieurs versions, limite de 15 builds, envoi aux stores), `TESTING_STRATEGY.md` (règles apprises), `AGENTS.md`, `ROADMAP.md`, cahier des charges Flaix (ce qui est livré), `REPRISE.md`.
- **Comptes rendus** (`brain/taches/`) : iOS 27 et build 1.1.4 ; import du flux des matchs ; suivi, Live Activity et note des commandes Flaix ; notifications et catégorie Android.
- **Audit final Codex du 26/11** rangé avec sa réponse (aucun défaut ; actions de clôture faites ou à faire sur téléphone).
- **Word** : `GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx` régénéré (jusqu'à 1.7.71).
- Aucun code modifié.

## [1.7.71] — 2026-11-26 — « Mes commandes » : les commandes dans l'ordre

- **Pourquoi** : Rémi, 26/11 : dans « Terminées », les commandes du 16/11, puis d'octobre, de septembre, et tout en bas celles du 26 et du 25/11. La liste mettait bout à bout les commandes BreakEat puis les commandes Flaix, chacune triée de son côté (BUG-2026-058).
- **App** : « En cours » et « Terminées » sont triées ensemble par date, la plus récente en tête (`plusRecentesDabord` : date de la commande BreakEat, `passeeLe` pour Flaix ; une date illisible passe en dernier).
- **Arrive par mise à jour à distance.**
- **Tests** : app 197/197.
- + `apps/mobile/src/lib/ordre-commandes.ts` (+ test)
- ~ `apps/mobile/src/screens/order-history.screen.tsx`

## [1.7.70] — 2026-11-26 — Android : une catégorie « Commandes » qui sonne

- **Pourquoi** : audit Codex du 26/11 (réponse dans `brain/audits/`) : l'app ne créait aucune catégorie de notification Android ; « Ta commande est prête » passait par la catégorie par défaut, dont l'importance ne garantit ni le son ni la bannière. Rémi : « Oui, ajoute-le ».
- **App** : à l'enregistrement du téléphone, la catégorie « Commandes » est créée (importance haute : son, vibration, bannière, visible écran verrouillé) ; l'app le déclare au serveur (`canalCommandes`). iPhone et web : rien ne change.
- **Serveur** : les notifications de COMMANDE (« prête » BreakEat et Flaix, « Note ta commande », produit manquant) visent cette catégorie, MAIS seulement pour les appareils qui l'ont déclarée : un `channelId` inconnu du téléphone ferait disparaître la notification. Une ancienne app qui se réenregistre sans le champ ne l'efface pas. Les campagnes restent sur la catégorie par défaut.
- **Base** : `push_tokens.canal_commandes` (booléen, faux par défaut) — migration `20261126c_canal_commandes`, rejouée par `db:verifier`.
- **Arrive par mise à jour à distance** (JavaScript seulement) : trois publications (défaut 1.1.5, `ios` 1.1.4, `android` 1.1.3), avec l'accord de Rémi.
- **Tests** : serveur 1227/1227, intégration 234/234, app 194/194.
- + `apps/mobile/src/lib/canal-commandes.ts` (+ test), `backend/prisma/migrations/20261126c_canal_commandes/`
- ~ `apps/mobile/src/lib/push-notifications.ts`, `apps/mobile/src/lib/api/mobile-api.ts`, `backend/prisma/schema.prisma`, `backend/src/modules/notifications/` (expo-push, push-tokens + spec), `live-activity.service.ts`, `produits-manquants.service.ts`, `surveillance-commandes-flaix.service.ts`

## [1.7.69] — 2026-11-26 — « Prête » BreakEat : une panne Expo silencieuse est reprise

- **Pourquoi** : audit Codex du 26/11 (P1, BUG-2026-057) : sans Live Activity, si Expo échouait sans lever d’exception (`sent: 0`), l’annonce « prête » d’une commande BreakEat était quand même marquée faite et jamais reprise.
- **Serveur** : des appareils existent mais aucun n’est atteint → l’annonce reste due ; le rattrapage de chaque minute la reprend (au plus 5 essais). Aucun appareil enregistré reste « fait » (rien à reprendre).
- **Tests** : serveur 1224/1224 (dont le cas `sent: 0`).
- ~ `backend/src/modules/live-activity/live-activity.service.ts` (+ spec)

## [1.7.68] — 2026-11-26 — Build 1.1.5 (iOS et Android)

- **Pourquoi** : le widget de la Live Activity revu en 1.7.66 (logo, numéro et « récupérée » en vert, numéro dans la Dynamic Island) est natif : il n’arrive qu’avec une build. Rémi l’a lancée le 26/11.
- **Contenu natif** : le widget 1.7.66, avec l’ÉTAPE (« Reçue », « En prépa », « Prête », « Récupérée ») à droite de la Dynamic Island plutôt que le numéro (Rémi, 26/11 : « plus logique »), et sans « Je suis arrivé » pour une commande Flaix (le comptoir Flaix ne le reçoit pas) ; les textes d’autorisation de localisation au tutoiement (BUG-2026-025). La première build iOS a été annulée pour inclure ces deux points ; la build Android (code 9) n’est pas concernée (widget iOS seulement).
- **Version 1.1.5** (`app.config.js`). Conséquence (ADR-0005) : les mises à jour à distance visent désormais la 1.1.5 ; pour les téléphones restés sur une build plus ancienne, le workflow accepte une « version visée » avec UNE plateforme (`ios` + `1.1.4`, `android` + `1.1.3`), jamais « all ».
- ~ `apps/mobile/app.config.js`, `.github/workflows/mise-a-jour-a-distance.yml`

## [1.7.67] — 2026-11-26 — Notifications : l’état affiché dit la vérité ; cloche et badge cohérents

- **Pourquoi** : audit Codex « notifications » du 26/11 (réponse dans `brain/audits/`). Après BUG-2026-056, le profil pouvait encore dire « Notifications activées » sans que le téléphone soit inscrit ; le badge comptait des push absents de la cloche ; la cloche se marquait lue avant d’avoir chargé ; une campagne touchée n’ouvrait pas la cloche.
- **App** : `enregistrerPush()` dit si le téléphone est inscrit ; le profil affiche « activées » seulement dans ce cas, sinon « téléphone non relié — Réessayer ». Le web est « indisponible » (aucune push BreakEat n’y arrive). Le badge relit le compte du serveur à chaque push au lieu d’ajouter 1. La cloche n’est marquée lue qu’après un chargement réussi. Toucher une campagne ouvre la cloche.
- **Serveur** : les campagnes immédiates et programmées portent `type: 'campagne'`.
- **Tests** : app 191/191 (dont l’état « non relié »), serveur 1223/1223 et 234/234.
- ~ app `push-notifications.ts`, `permission-notifs.ts` (+ test), `notif.store.ts`, `notifications.screen.tsx`, `profile.screen.tsx`, `App.expo.tsx` ; serveur `backoffice.service.ts`, `scheduled-push.service.ts`

## [1.7.66] — 2026-11-26 — Ticket Flaix : l’image du lieu, le numéro en vert ; Live Activity revue (prochaine build)

- **Pourquoi** : retours de Rémi sur ses captures (26/11) : l’image du lieu manquait sur le bandeau orange des tickets Flaix ; le numéro de commande doit être en vert pour se repérer ; sur la Live Activity, l’ancien logo trop petit dans son rond, le numéro gris, la barre « récupérée » qui finissait en gris, et la Dynamic Island vide à droite (pas de décompte pour une commande Flaix).
- **Serveur** : `/flaix/mes-commandes` donne pour chaque commande la photo du lieu BreakEat et le logo du club, retrouvés par l’événement importé, sinon par le nom court du lieu (copie, jamais la liste en cache).
- **App (mise à jour à distance)** : le ticket Flaix montre l’image du lieu comme un ticket BreakEat ; le numéro de commande est en vert sur tous les tickets.
- **Widget (NATIF — prochaine build, version à monter)** : nouveau logo B, recadré pour remplir son disque sur l’écran verrouillé ; numéro en vert ; « récupérée » en vert (le gris reste pour une annulation) ; Dynamic Island : le numéro en vert quand il n’y a ni décompte ni heure. Non compilé ici (Windows) : vérifié à la build EAS.
- **Tests** : serveur 1223/1223 (image du lieu), app 187/187.
- ~ serveur `flaix.controller.ts` (+ spec), `commandes-client-flaix.service.ts` ; app `order-history.screen.tsx`, `mobile-api.ts` ; widget `BreakEatLiveActivity.swift`, `logo-live-activity*.png`

## [1.7.65] — 2026-11-26 — Les notifications s’enregistrent enfin ; la Live Activity Flaix se rattrape

- **Pourquoi (1)** : Rémi (26/11) : pas de son à « prête », et la page Notifications disait « impossible sur un simulateur » sur une app du store. `Constants.isDevice` n’existe plus dans expo-constants (SDK 57) : l’app se croyait sur un simulateur partout et n’enregistrait aucun téléphone. BUG-2026-056.
- **App** : `lib/vrai-telephone.ts` : on ne refuse plus que lorsqu’on SAIT être sur un simulateur ; sinon on tente (un vrai simulateur échoue de lui-même, sans bruit). `expo-device`, qui saurait vraiment, demanderait une nouvelle build.
- **Pourquoi (2)** : audit Codex du 26/11 : une erreur APNs passagère, ou une Live Activity enregistrée après un changement d’état, figeaient l’activité ; la page Flaix retenait une commande comme suivie avant le vrai démarrage ; deux instances du serveur pouvaient traiter la même commande.
- **Serveur** : chaque Live Activity Flaix retient l’état réellement reçu (`etat_envoye`, migration `20261126b_etat_envoye_live_activity_flaix`) ; à chaque tour, on repousse tant qu’il diffère (reprise après erreur, état courant à l’activité enregistrée en retard ; abandon une heure après la fin). Chaque commande est réservée avant traitement (mise à jour conditionnelle). **App** : la page Flaix ne retient une commande qu’une fois la Live Activity démarrée (ou l’appareil sans Live Activity) ; un échec se retente à la détection suivante.
- **Tests** : serveur 1222/1222 et 234/234 (reprise APNs, enregistrement tardif, deux instances), app 187/187 ; migrations rejouées sur base vierge.
- ~ app `vrai-telephone.ts` (+ test), `push-notifications.ts`, `permission-notifs.ts`, `suivi-commande-flaix.ts` (+ test), `live-activity-tracking.ts`, `relais-flaix.native.tsx` ; serveur `surveillance-commandes-flaix.service.ts`, `schema.prisma` (+ migration), test d’intégration

## [1.7.64] — 2026-11-26 — « Note ta commande » pour les commandes Flaix

- **Pourquoi** : demandé par Rémi le 22/11 (« la note a disparu », « une notif 10 min après ») : une commande passée chez Flaix ne pouvait pas être notée, et rien ne relançait le client. Attendait l’heure de remise, enregistrée depuis le 24/11.
- **Serveur** : `NoteCommandeFlaix` (une note par commande, 1 à 5 étoiles et 1000 caractères bornés par la base, lieu et événement Flaix figés pour le club). `POST /flaix/commandes/:jeton/note` : seulement SA commande, seulement récupérée, une seule fois (« Tu as déjà noté cette commande. Merci ! »). **Relance « Note ta commande »** 10 min après la remise, une fois, jamais pour une commande déjà notée, plus au-delà de 24 h. `/flaix/mes-suivis` dit si la commande est notable (48 h après la remise).
- **App** : bouton « Noter ma commande » sur le ticket Flaix récupéré, la même feuille que pour une commande BreakEat (une bonne note ouvre toujours la demande d’avis App Store) ; toucher la notification ouvre « Mes commandes » et la feuille de note.
- **Base** : migration `20261126_note_commandes_flaix` (table neuve, trois colonnes nullables, clés `users` en UUID), rejouée sur une base vierge.
- **Tests** : serveur 1222/1222 et 231/231 (relance à 10 min une seule fois, note refusée avant la remise, note unique, cloisonnement), app 182/182. **Non vérifié** sur un téléphone.
- ~ serveur `surveillance-commandes-flaix.service.ts`, `commandes-client-flaix.service.ts`, `flaix.controller.ts`, `dto/live-activity-flaix.dto.ts`, `schema.prisma` (+ migration), test d’intégration ; app `noter-commande.tsx`, `order-history.screen.tsx`, `suivi.store.ts`, `App.expo.tsx`, `mobile-api.ts`

## [1.7.63] — 2026-11-26 — La flamme suit la DERNIÈRE commande passée

- **Pourquoi** : Rémi (26/11) : « si je recommande, le contour doit se remettre à zéro et repartir ». La flamme suivait la commande en cours la plus AVANCÉE : une ancienne commande restée « prête » (jamais remise chez Flaix, comme les commandes test 1001-1002) gardait le contour vert et la coche jusqu’à 12 h, par-dessus une nouvelle commande « reçue ».
- **App** : parmi les commandes en cours, la flamme suit la dernière passée. « Récupérée » reste une minute (règle du 16/11). **Règle changée** : avec deux commandes en cours, la plus ancienne prête ne colore plus la flamme ; sa notification et sa Live Activity préviennent toujours.
- **Tests** : app 182/182 (le test de l’ancienne règle réécrit pour la nouvelle).
- ~ `apps/mobile/src/lib/suivi-commande.ts` (+ test)

## [1.7.62] — 2026-11-25 — Commande Flaix : la flamme s’allume, « en préparation » s’affiche en direct

- **Pourquoi** : essai de Rémi (25/11) : en préparation, rien dans l’app — ni contour de la flamme, ni étape sur le ticket ; tout n’apparaissait qu’à « prête ». Trois causes : l’écran « Mes commandes » ne connaissait pas `assigned` (le mot de Flaix pour « en préparation ») ; la flamme ne regardait que les commandes BreakEat ; la liste Flaix n’est lue qu’à l’ouverture de l’écran (le contrat Flaix interdit de l’interroger en boucle).
- **Serveur** : `GET /flaix/mes-suivis` : l’état en direct des commandes Flaix suivies du client, lu dans NOTRE base (tenue à jour toutes les 15 s par la surveillance), dans le vocabulaire d’une commande BreakEat. Aucun appel à Flaix.
- **App** : la flamme relit aussi ces commandes (toutes les 10 s pendant une commande en cours) : son contour s’allume pour une commande Flaix reçue, en préparation, prête. « Mes commandes » pose cet état en direct sur chaque ticket Flaix. `assigned` se lit « En préparation ».
- **Tests** : serveur 1222/1222 et 228/228 (dont l’état en direct, cloisonné par client), app 182/182.
- ~ serveur `surveillance-commandes-flaix.service.ts`, `flaix.controller.ts`, test d’intégration ; app `use-etat-pastille.ts`, `suivi.store.ts`, `order-history.screen.tsx`, `mobile-api.ts`

## [1.7.61] — 2026-11-25 — « Fermer » dans la page Flaix ramène à « Mes commandes »

- **Pourquoi** : demande de Rémi (25/11) : après une commande, le bouton « Fermer » de la page Flaix doit ramener directement à « Mes commandes » de BreakEat.
- **App** : `window.close()` de la page Flaix est remplacé, avant le chargement, par un message à l’app (`flaix_fermer`), qui ouvre « Mes commandes ». Le développeur Flaix peut aussi envoyer ce message lui-même si son bouton ne passe pas par `window.close()`. Quitter la page relit la liste : la commande passée est suivie et sa Live Activity démarre. Non vérifié : ce que fait réellement le bouton de Flaix.
- **Serveur** (`3456700`) : journal de chaque étape du suivi des commandes Flaix (suivie, demandée par l’app, changement d’état, Live Activity enregistrée et poussée), numéro seulement.
- ~ app `relais-flaix.native.tsx`, `suivi-commande-flaix.ts` (+ test) ; serveur `surveillance-commandes-flaix.service.ts`

## [1.7.60] — 2026-11-25 — Live Activity Flaix : la commande se reconnaît sans jeton ; « en préparation » s’affiche

- **Pourquoi** : essai de Rémi au Mans (25/11) : aucune Live Activity, et l’étape « en préparation » absente du ticket. Après le paiement, Flaix reste sur l’adresse du match (`…/o/lemans-fc-vs-lyon`) : l’app ne pouvait pas savoir quelle commande venait d’être passée (BUG-2026-054). Et le ticket suivait le vocabulaire non documenté du suivi `/status` (BUG-2026-055).
- **App** : la page Flaix note les commandes du client à son ouverture ; quand elle se pose, quand on la quitte et au retour dans l’app, elle relit la liste : toute commande en cours apparue depuis est la sienne, suivie par le serveur, et sa Live Activity démarre (seulement l’app à l’écran, comme l’exige iOS ; en arrière-plan, seule la surveillance part). Elle accepte aussi le message `flaix_commande` de la page Flaix, immédiat, si le développeur Flaix l’ajoute. Sans doublon : une commande suivie une fois, une activité jamais démarrée deux fois, le serveur ignore une commande déjà suivie.
- **Serveur** : l’étape d’une commande Flaix est la plus avancée entre la liste (contrat, `en_preparation`) et le suivi ; une fin dite par le suivi (récupérée, annulée) l’emporte toujours. Un état de suivi inconnu est journalisé une fois (« État de suivi Flaix inconnu »). La Live Activity reconnaît `assigned`, `processing`, `started` comme « en préparation ».
- **Tests** : serveur 1222/1222, app 181/181. **Non vérifié** sur un vrai iPhone avec une commande en préparation.
- ~ app `relais-flaix.native.tsx`, `suivi-commande-flaix.ts` (+ test) ; serveur `commandes-client-flaix.service.ts` (+ spec), `etat-widget-flaix.ts`

## [1.7.59] — 2026-11-25 — Un match terminé n’est plus « ouvert » au calendrier

- **Pourquoi** : constaté par Rémi aux Spartiates (BUG-2026-053) : le match du 22/11, ouvert à la main, était cerclé « commande ouverte » trois jours après, et « Commander » répondait « pas ouverte ».
- **Serveur** : l’événement actif d’un lieu doit aussi être non terminé (sauf le contenant d’un lieu permanent). Les tests du contrôleur avaient des dates figées en juin 2026 et reposaient sur ce défaut : dates relatives à l’horloge, et un test de non-régression. 1218/1218 (le message du commit `2a1883f` dit 1220 par erreur).
- ~ `public-venues.controller.ts` (+ spec)

## [1.7.58] — 2026-11-25 — Le calendrier Flaix se règle dans « Événements & configuration »

- **Pourquoi** : demande de Rémi (25/11) : coller le lien du calendrier Flaix là où l’on gère ses événements, VOIR les événements à venir avant tout import, et ne plus dépendre d’une variable Railway ni de la lecture des journaux.
- **Admin** : bloc « Calendrier Flaix — <lieu> » en tête d’« Événements & configuration », pour chaque lieu passé à Flaix. On colle le lien de la page événements (`…/l/ton-lieu`), l’adresse du flux ou le nom court ; « Voir les événements » montre chaque événement à venir et ce qui se passera (Nouveau · Déjà présent, sera relié · Sera mis à jour · À jour · Ignoré) sans rien écrire ; « Activer la synchronisation » importe tout de suite puis toutes les 10 min ; « Couper » arrête. Badge « Flaix » sur les événements importés ; sur leur fiche, nom, horaires et lien de commande verrouillés (« se modifient dans Flaix »), l’heure d’ouverture affichée ; visibilité, points de retrait, adversaire et affiche restent réglables.
- **Serveur** : `Venue.flaixFluxActif` (migration `20261125b_flux_flaix_par_lieu`, faux par défaut) : la synchronisation est lieu par lieu. Routes `GET/PUT /organizations/:orgId/venues/:venueId/flux-flaix` et `POST …/apercu` (rôle de gestion du club, lieu du club seulement). Le lien collé est réduit au nom court, et seulement s’il est chez Flaix en https. **Verrou côté serveur** : nom, horaires et lien de commande d’un événement importé sont refusés à la modification, avec la raison. `FLAIX_FLUX_IMPORT` devient un interrupteur général de secours (vide = chaque lieu suit son réglage).
- **Tests** : 22 tests de règles (dont le lien collé), 9 tests d’intégration de l’import (aperçu sans écriture, activation, cloisonnement entre clubs, verrou) ; suites complètes 1217/1217 et 227/227 ; `next build` de l’admin.
- **Non vérifié** : le rendu de l’écran dans un navigateur connecté (à regarder par Rémi).
- + `flux-matchs-flaix.controller.ts`, `dto/flux-flaix.dto.ts`, admin `components/calendrier-flaix.tsx`, migration ; ~ `import-matchs-flaix.service.ts`, `flux-matchs-flaix.ts` (+ spec), `events.service.ts`, `flaix.module.ts`, `app.config.ts`, `.env.example`, `schema.prisma`, admin `events/page.tsx`, `events/[id]/page.tsx`, `admin-client.ts`, test d’intégration de l’import

## [1.7.57] — 2026-11-25 — La commande ouvre à l’heure de Flaix, match par match

- **Pourquoi** : décision de Rémi du 25/11 (« 08:30, on s’adapte à lui ») : le flux des matchs Flaix donne l’heure d’ouverture de chaque événement (`commande.ouvreLe`), qui peut différer de l’heure réglée sur le lieu (U2 : 08:30 contre 08:00). **Règle métier changée** : l’ouverture n’est plus seulement par lieu. CLAUDE.md § 4 et ADR-0018 mis à jour.
- **Serveur** : `Event.ordersOpenAt` (migration `20261125_ouverture_par_evenement`, nullable). Remplie, elle l’emporte dans `heureDOuverture` (fenêtre de commande, garde du panier, destination de commande) ; nulle, l’heure du lieu reprend. L’import du flux la reprend, y compris quand Flaix la retire. La saison rend l’heure d’ouverture de chaque match à venir (`commandeOuvreA`).
- **App** : le calendrier dit « La commande ouvre demain à 08:30 » avec l’heure du match ; à défaut, la phrase du lieu. Visible après une mise à jour à distance.
- **Tests** : serveur 1214/1214 et 222/222, app 179/179 ; migrations rejouées sur base vierge.
- ~ `schema.prisma`, `fenetre-commande.ts` (+ spec), `public-venues.controller.ts`, `cart.service.ts`, `flux-matchs-flaix.ts` (+ spec), `import-matchs-flaix.service.ts`, app `ouverture-lieu.ts` (+ test), `saison.screen.tsx`, `mobile-api.ts` ; + migration

## [1.7.56] — 2026-11-24 — Commande Flaix : Live Activity, et un suivi qui ne se perd plus

- **Pourquoi** : une commande passée chez Flaix n’avait ni Live Activity, ni suivi durable : la surveillance « prête » vivait en mémoire et s’effaçait au redémarrage du serveur (ADR-0015). Le développeur Flaix a confirmé le 24/11 les statuts, l’adresse de suivi (`/api/public/orders/<jeton>/status`) et l’adresse de fin de paiement (`…/orders/<jeton>`). Pas de webhook (décision de Rémi) : on interroge.
- **Serveur** : suivi en base (`SuiviCommandeFlaix`) : 15 s jusqu’à « prête », 60 s jusqu’à la remise, 12 h au plus. « Prête » annoncée une fois (3 essais, au rythme rapide). La Live Activity avance par APNs (même widget qu’une commande BreakEat : reçue → en préparation → prête → récupérée/annulée) et se ferme à la remise ; la date de remise est gardée pour « Note ta commande ». Routes `POST /flaix/commandes/:jeton/suivi` (seulement une commande de la liste du client) et `POST /flaix/live-activities` ; la fin d’activité passe par la route existante. Table à part `LiveActivityFlaix` : celle des commandes BreakEat n’est pas touchée.
- **App** : la page de commande Flaix lit le jeton à la fin du paiement, fait suivre la commande et démarre la Live Activity (`flaix-<jeton>`) ; réessaie si Flaix ne la liste pas encore. Les liens du widget mènent à « Mes commandes » (« Je suis arrivé » n’a pas d’équivalent chez Flaix). Une commande Flaix terminée ferme sa Live Activity à l’ouverture de « Mes commandes ». Sans changement natif : mise à jour à distance, iPhone en 1.1.4.
- **Base** : migration `20261124b_suivi_commandes_flaix` (deux tables neuves, clés vers `users` en UUID), rejouée sur une base vierge.
- **Tests** : 6 tests d’intégration sur base réelle (remplacent les 12 tests de la version en mémoire), 8 tests de l’app ; suites complètes : serveur 1210/1210 et 222/222, app 177/177. Le test a révélé un défaut corrigé : un envoi « prête » raté attendait 60 s au lieu de 15 s.
- **Non vérifié** : sur un vrai iPhone (il faut la 1.1.4 publiée et une vraie commande Flaix).
- + `backend/src/modules/flaix/etat-widget-flaix.ts`, `dto/live-activity-flaix.dto.ts`, `test/integration/suivi-commandes-flaix.int-spec.ts`, `apps/mobile/src/lib/suivi-commande-flaix.ts` (+ test), migration ; ~ `surveillance-commandes-flaix.service.ts` (réécrit), `flaix.controller.ts`, `flaix.module.ts`, `live-activity.module.ts`, `live-activity.service.ts`, `schema.prisma`, app `relais-flaix.native.tsx`, `live-activity-tracking.ts`, `use-deep-links.ts`, `order-history.screen.tsx`, `mobile-api.ts` ; - `surveillance-commandes-flaix.service.spec.ts`

## [1.7.55] — 2026-11-24 — Android : la feuille « Pour commander plus vite » ne se fermait plus

- **LA VRAIE CAUSE (BUG-2026-051), trouvée ensuite** : une BOUCLE. Au retour de la feuille (« Enregistrer » sans numéro, « Plus tard », bouton retour), l’écran Saison revérifiait le profil avant d’ouvrir la commande ; un compte Google ou Apple n’a jamais de téléphone, la feuille se rouvrait aussitôt — impossible de commander, même en relançant l’app. Les comptes par e-mail (téléphone donné à l’inscription) n’étaient pas touchés. Désormais, au retour de la feuille, la commande s’ouvre ; et la feuille n’est proposée qu’une fois par visite de l’écran. ~ `apps/mobile/src/screens/saison.screen.tsx`

- **Pourquoi** : capture d’un client sur Samsung, pendant le match du 24/11 (compte Google). La feuille descendait sous la barre de navigation d’Android : « Plus tard » s’y dessinait mais un appui touchait la barre du téléphone. Et le clavier recouvrait « Enregistrer et commander » : l’app comptait sur Android pour remonter la fenêtre, ce qu’il ne fait plus dans une fenêtre modale bord à bord. BUG-2026-050.
- **App** : `FeuilleClavier` (coordonnées, note d’une commande) réserve la marge du bas de l’écran sur Android et remonte au-dessus du clavier sur les deux plateformes. Non vérifié sur un Android réel avant publication : à essayer par Rémi.
- **Mise à jour à distance** : le workflow accepte une « version visée » (`1.1.3`), pour **Android seulement** — les Android sont en 1.1.3, et la 1.1.4 ne change que le natif iOS. `app.config.js` lit `VERSION_VISEE`, posée par le workflow seulement.
- ~ `apps/mobile/src/components/feuille-clavier.tsx`, `apps/mobile/app.config.js`, `.github/workflows/mise-a-jour-a-distance.yml`

## [1.7.54] — 2026-11-24 — Les matchs arrivent tout seuls depuis Flaix

- **Pourquoi** : chaque match était saisi deux fois, dans Flaix puis dans BreakEat, avec son lien de commande collé à la main. Le développeur Flaix a livré le flux des matchs (cahier des charges B) le 24/11. ADR-0018.
- **Serveur** : toutes les 10 minutes, import du flux `…/api/public/lieux/<lieu>/evenements` pour chaque lieu passé à Flaix dont « l’identifiant du lieu côté Flaix » est rempli. Crée (avec les points de retrait du club), met à jour (nom, heures, lien, adversaire, affiche) et annule. Un événement saisi à la main est adopté, pas doublé. Le lien de commande garde ses étiquettes d’identité. ETag respecté. L’heure d’ouverture reste celle du lieu.
- **Mise en service** : `FLAIX_FLUX_IMPORT=journal` par défaut, rien n’est écrit, les journaux Railway disent ce qui serait fait ; `actif` pour écrire.
- **Base** : `events.flaix_event_id` (TEXT, identifiant extérieur), unique par lieu ; migration `20261124_evenement_flaix`, rejouée sur une base vierge (`pnpm db:verifier`).
- **Admin** : une ligne d’aide sous « Identifiant du lieu côté Flaix ».
- **Tests** : 18 tests de règles, 4 tests d’intégration sur base réelle ; suites complètes 1222/1222 et 216/216.
- + `backend/src/modules/flaix/flux-matchs-flaix.ts` (+ spec), `import-matchs-flaix.service.ts`, `test/integration/import-matchs-flaix.int-spec.ts`, `prisma/migrations/20261124_evenement_flaix/` ; ~ `schema.prisma`, `flaix.module.ts`, `app.config.ts`, `.env.example`, admin `organizations/[id]/page.tsx`

## [1.7.53] — 2026-11-24 — Commande Flaix : « prête » sans passer par « Mes commandes »

- **Pourquoi** : le serveur n’envoie « Ta commande est prête » que pour les commandes Flaix qu’il surveille, et il ne les apprenait qu’en lisant « Mes commandes » (ADR-0015). Un client qui payait puis rangeait son téléphone ne recevait rien.
- **App** : la page de commande Flaix (relais intégré, iOS et Android) fait elle-même cette lecture : quand une page Flaix se pose (3 s après le chargement, confirmation du paiement comprise), quand l’écran se ferme, et quand l’app passe en arrière-plan. Une lecture en cours est suivie d’une seconde si un signal arrive entre-temps. Erreurs avalées : le signal ne gêne jamais la commande.
- **Limites** : la surveillance reste en mémoire sur le serveur (un redémarrage l’efface jusqu’à la prochaine lecture) ; le webhook Flaix la remplacera. Visible après une mise à jour à distance.
- + `apps/mobile/src/lib/signal-commande-flaix.ts` (+ test) ; ~ `apps/mobile/src/components/relais-flaix.native.tsx`

## [1.7.52] — 2026-11-24 — iOS 27 : la 1.1.3 plantait au lancement, build 1.1.4

- **Pourquoi** : publiée sur l’App Store le 23/11, la 1.1.3 (build 46) se fermait au lancement sur l’iPhone de Rémi sous iOS 27.2.1. Le journal de plantage (`.ips`) donne `UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption` (EXC_BREAKPOINT) : compilée avec le SDK iOS 27 (image EAS « latest »), une app qui n’adopte pas le cycle de vie par « scenes » (UIScene) est tuée par iOS 27 avant toute ligne de JavaScript. Une mise à jour à distance n’y peut rien. La 1.0.10 (outils plus anciens) et Android ne sont pas touchés.
- **App** : `expo-build-properties` → `ios.enableSceneSupport: true` (SDK 57.0.23+) : manifeste de scenes dans Info.plist et `EXExpoAppSceneDelegate`. Changement natif : **version 1.1.4**. Vérifié en local : `expo config --type introspect` montre le manifeste ; la compilation et le lancement ne se vérifient que sur EAS et sur un iPhone sous iOS 27 (TestFlight).
- ~ `apps/mobile/app.config.js`

## [1.7.51] — 2026-11-23 — Mot de passe oublié : « regarde tes indésirables », et des e-mails qui tutoient

- **Pourquoi** : « Mot de passe oublié » est activé depuis le 23/11 (Brevo). Des clients reçoivent les courriels de BreakEat en indésirables, malgré DKIM et DMARC : sans rappel, le client croit que rien n'est parti. Et les deux e-mails, comme une erreur du serveur, vouvoyaient (CLAUDE.md § 4).
- **App** : après l'envoi du code, un encart « Rien reçu ? Pense à regarder tes indésirables (spam), l'e-mail vient de contact@breakeatapp.com ». Visible après une mise à jour à distance.
- **Serveur** : les e-mails « code de réinitialisation » et « ta connexion » (compte Apple/Google) tutoient ; « Code invalide ou expiré. Demandes-en un nouveau. ».

`~ backend/src/modules/auth/password-reset.service.ts`, `~ apps/mobile/src/screens/mot-de-passe-oublie.screen.tsx`.

---

## [1.7.50] — 2026-11-23 — Commande Flaix « remise » : le client lit « Récupérée »

- **Pourquoi** : Flaix écrit « remise » (liste) et `delivered` / « Remise » (suivi), c'est le mot de l'opératrice sur son tableau. Le client doit lire « Récupérée » (Rémi, 23/11). Une commande remise mais pas relue en direct pouvait aussi rester classée « en cours ».
- Le statut de la liste est traduit dans l'état du suivi (`remise` → `delivered`, `prete` → `ready`…) ; « remise » sort des commandes en cours ; le libellé client devient « Récupérée ». Serveur seul.

`~ backend/src/modules/flaix/commandes-client-flaix.service.ts` (+ 2 tests).

---

## [1.7.49] — 2026-11-22 — Les commandes Flaix ont le même ticket que les commandes BreakEat

- **Pourquoi** : la 1.7.44 montrait les commandes Flaix dans une carte blanche simple, faite vite avant le match. Rémi : « le même design que celui créé depuis le début ».
- `TicketFlaix` (dans `order-history.screen.tsx`) reprend les styles du ticket BreakEat : en-tête orange (lieu, buvette), bulle du numéro, état et prix à cheval, barre de progression, colonnes Retrait | Date, déchirure et encoches. L'état Flaix est traduit dans les états BreakEat (`uiFlaix`) : mêmes libellés, couleurs et icônes. Le ticket ouvre la page de suivi Flaix ; « Suivre ma commande » et « Voir le reçu » mènent aux pages Flaix. Pas de « Je suis arrivé », de plan ni de note.
- `- apps/mobile/src/components/carte-commande-flaix.tsx` (remplacée).

Tests mobile 15 / 164, typage, lint. **Pas vu à l'écran** avant la mise à jour à distance. Visible après une mise à jour à distance.

---

## [1.7.48] — 2026-11-22 — Commandes Flaix : la phrase d'état tutoie

- **Pourquoi** : sur le premier essai réel (22/11, Android), la phrase sous le numéro venait de Flaix et vouvoyait (« Présentez-vous au point de retrait. »). Dans l'app, on tutoie le client (CLAUDE.md § 4).
- Le serveur ne reprend plus le texte de Flaix (`status_hint`), seulement son état, et écrit sa propre phrase : « Ta commande t'attend au point de retrait. » (prête), « Ta commande est en préparation. », « Ta commande est dans la file, on la prépare bientôt. ». Un état inconnu n'a pas de phrase. Côté serveur uniquement : pas de mise à jour de l'app.

`~ backend/src/modules/flaix/commandes-client-flaix.service.ts` (+ 4 tests).

---

## [1.7.47] — 2026-11-22 — Réponse à la vérification Codex des notifications

- **Jeton push** : l'enregistrement d'un compte attend qu'un retrait rejoué en route soit terminé. Sans cela, un retrait parti avant la connexion mais arrivé après pouvait retirer au nouveau compte le jeton qu'il venait de prendre.
- **« À tous »** : l'envoi immédiat et l'envoi programmé calculent leur public au même endroit. Ce public, ce sont tous les comptes actifs, archivés dans la cloche et prévenus sur leurs appareils. Le programmé ne retenait que les comptes ayant un appareil, comptes désactivés compris.

Tests : backend 84 suites / 1 198, intégration 26 / 212 (PostgreSQL 18 et Redis 7 dans Docker), mobile 15 / 164 ; typage complet, lint, compilation. La partie jeton attend la mise à jour à distance de l'app.

---

## [1.7.46] — 2026-11-22 — Réponse à l'audit Codex des notifications

- **« Prête » Flaix retentée** (BUG-2026-044) : un envoi raté (Expo injoignable, aucun appareil atteint) est retenté au tour suivant, 3 fois au plus ; une commande n'est marquée « annoncée » qu'une fois prévenue.
- **L'envoi immédiat est archivé dans la cloche** comme une campagne programmée (BUG-2026-047, tranché par Rémi le 22/11).
- **Jeton push après une déconnexion sans réseau** (BUG-2026-045) : le retrait est rejoué au démarrage suivant, par la route `POST /api/v1/push-tokens/retrait` (jeton seul, sans session).
- **Renouvellement du jeton suivi** (BUG-2026-048).

Tests : backend 84 suites / 1 198, mobile 15 / 163 ; typage, lint, compilation. **L'app n'en profite qu'après une mise à jour à distance** (à lancer par Rémi).

---

## [1.7.45] — 2026-11-21 — « Ta commande est prête » pour les commandes Flaix ; réponse à l'audit Codex

- **Pourquoi** : la 1.7.44 montrait l'état des commandes Flaix seulement écran
  ouvert. Téléphone en poche, le client n'était pas prévenu, car Flaix ne
  signale pas encore le passage à « prête » (webhook E1). Décidé par Rémi la
  veille du match du 22/11.
- **Surveillance** (`surveillance-commandes-flaix.service.ts`) : chaque lecture
  de « Mes commandes » fait retenir au serveur les commandes Flaix en cours du
  client. Toutes les 15 s, il lit leur état chez Flaix (par paquets de 10).
  Au passage à « prête », il envoie la notification d'une commande BreakEat
  (« Ta commande est prête — Commande n° … », toucher ouvre « Mes
  commandes »), une fois. Il oublie une commande récupérée, annulée ou
  vieille de 12 h.
  **Dépannage assumé (ADR-0015)** : la liste est en mémoire. Un redémarrage
  l'efface, un envoi raté n'est pas rejoué, et le client doit avoir ouvert
  « Mes commandes » une fois après sa commande.
- **Audit Codex du 21/11** (`brain/audits/AUDIT_CODEX_COMMANDES_FLAIX_2026-11-21.md`,
  réponse à côté) : l'origine Flaix doit être en `https://` sans
  identifiants, sinon la fonction s'éteint ; 50 commandes et 5 lectures
  d'état au plus par liste ; `indisponible: true` quand Flaix ne répond pas
  (l'app ne le lit pas encore, BUG-2026-041).

`+ backend/src/modules/flaix/{surveillance-commandes-flaix.service.ts,surveillance-commandes-flaix.service.spec.ts}` (9 tests),
`~ backend/src/modules/flaix/{commandes-client-flaix.service.ts,commandes-client-flaix.service.spec.ts,flaix.controller.ts,flaix.module.ts}` (+ 5 tests).
Serveur seulement : ni migration, ni mise à jour de l'app.

---

## [1.7.44] — 2026-11-21 — Les commandes passées dans Flaix apparaissent dans « Mes commandes »

- **Pourquoi** : les trois lieux en production commandent dans Flaix, et une
  commande Flaix ne créait rien chez BreakEat. Le client ne la retrouvait pas
  dans l'app. Rémi a un match le 22/11 et le développeur Flaix ne travaille
  pas ce week-end : on part de ce que Flaix offre déjà, une API qui rend les
  commandes d'un client par son e-mail.
- **Serveur** : `GET /api/v1/flaix/mes-commandes` lit chez Flaix les
  commandes du client connecté (e-mail lu en base, jamais envoyé par l'app),
  puis l'état en direct des commandes des 12 dernières heures. Rien n'est
  écrit en base : Flaix reste la source de vérité, et c'est lui qui dit
  « prête ». Une panne Flaix rend une liste vide, jamais une erreur. Même
  liste redemandée au plus toutes les 5 s. Éteint tant que
  `FLAIX_COMMANDES_URL` et `FLAIX_COMMANDES_API_KEY` ne sont pas posées sur
  Railway.
- **App** : les commandes Flaix rejoignent « En cours » et « Terminées » :
  lieu, match, numéro, état donné par Flaix, point et heure de retrait,
  produits, total, boutons « Suivre ma commande » et « Reçu » (pages Flaix).
  Elles se relisent toutes les 10 s tant qu'une commande est en cours.
- **Limites assumées (Rémi, 21/11)** : le client est reconnu par son
  e-mail, que BreakEat ne vérifie pas ; pas de notification « prête » ni de
  Live Activity pour ces commandes (il faut le webhook E1 de Flaix).

`+ backend/src/modules/flaix/{commandes-client-flaix.service.ts,commandes-client-flaix.service.spec.ts}` (11 tests),
`~ backend/src/modules/flaix/{flaix.controller.ts,flaix.module.ts}`, `~ backend/src/config/app.config.ts`, `~ backend/.env.example`,
`+ apps/mobile/src/components/carte-commande-flaix.tsx`, `~ apps/mobile/src/screens/order-history.screen.tsx`, `~ apps/mobile/src/lib/api/mobile-api.ts`.
Aucune migration. L'app ne l'affiche qu'après une **mise à jour à distance**, qui part aussi avec l'envoi des favoris (1.7.42).

---

## [1.7.43] — 2026-11-21 — « Envoyer aux clients du club » : l'envoi immédiat vise les clients, plus l'équipe

- **Pourquoi** : dans le back-office, « Envoyer au club » en envoi
  **immédiat** atteignait les **membres de l'équipe** du club (gérants,
  opérateurs), alors que le même choix **programmé** atteignait ses
  **clients**. Un bouton, deux publics (BUG-2026-038). Tranché par Rémi : les
  clients seulement.
- L'envoi immédiat prend désormais le public d'une campagne du club,
  calculé au même endroit (`ScheduledPushService.resolveAudience`) : a
  commandé OU suit un de ses lieux (ADR-0013). « Tous les utilisateurs »
  ne change pas.
- Libellés du back-office : « Clients de … » dans la liste, « Envoyer aux
  clients du club » sur le bouton.

`~ backend/src/modules/backoffice/{backoffice.service.ts,backoffice.service.spec.ts,dto/send-notification.dto.ts}` (+ 4 tests),
`~ apps/backoffice/src/app/(backoffice)/notifications/page.tsx`.
Aucune migration, aucune mise à jour de l'app.

---

## [1.7.42] — 2026-11-21 — Les campagnes atteignent ceux qui suivent le lieu : favoris copiés au serveur

- **Pourquoi** : une campagne d'un club ou d'un lieu ne visait que ses clients
  ayant une commande BreakEat. Les trois lieux en production sont pilotés par
  Flaix, dont les commandes ne créent rien chez BreakEat : leurs campagnes
  partaient vers **zéro appareil** (BUG-2026-011). Étape 1 du plan des API
  Flaix ↔ BreakEat, faisable sans le développeur Flaix.
- **Favoris copiés au serveur** : le téléphone reste l'original (on parcourt
  toujours sans compte). Client connecté : sa liste entière part au serveur
  à chaque changement et à chaque connexion (`PUT /api/v1/favorite-venues`),
  qui la remplace — rejouable, un envoi perdu est rattrapé par le suivant.
- **Ciblage « a commandé OU suit le lieu »** : lieu visé, sinon lieu du
  match, sinon tous les lieux du club ; jamais un favori d'un autre club ;
  un match supprimé n'élargit pas la campagne
  ([ADR-0013](brain/DECISIONS/ADR-0013-campagnes-vers-ceux-qui-suivent-le-lieu.md)).
- **Suppression de compte** : les favoris partent avec lui.
- **Constaté, non modifié** : « Envoyer au club » en envoi **immédiat** du
  back-office atteint l'équipe du club, pas ses clients (BUG-2026-038, à
  trancher).

`+ backend/prisma/migrations/20261121_lieux_favoris/` (table neuve, UUID),
`+ backend/src/modules/favorites/` (module, route, service + spec),
`+ backend/test/integration/favoris-campagne.int-spec.ts`,
`+ apps/mobile/src/lib/__tests__/favoris.test.ts`,
`~ backend/{prisma/schema.prisma,src/app.module.ts,src/modules/notifications/scheduled-push.service.ts,src/modules/auth/auth.service.ts}` (+ specs),
`~ apps/mobile/{src/lib/favoris.ts,src/lib/api/mobile-api.ts,App.expo.tsx}`.
Une migration ; une mise à jour à distance de l'app (JavaScript seulement),
**après** le déploiement du serveur. Compte rendu :
`brain/taches/2026-11-21-favoris-serveur-campagnes.md`.

---

## [1.7.41] — 2026-11-17 — Corrections des audits Codex : paiements abandonnés libérés, panier figé tel que chiffré

Deux audits Codex (`brain/audits/AUDIT_CHIRURGICAL_2026-11-17.md`,
`AUDIT_COMPLET_CHIRURGICAL_2026-11-17.md`) ; chaque constat vérifié dans le
code, réponse dans `brain/audits/REPONSE_AUDITS_CODEX_2026-11-17.md`.

- **Paiements abandonnés (BUG-2026-030)** : un client qui fermait la feuille
  de paiement laissait son panier « en attente » pour toujours, avec le stock
  et la place du créneau retenus. Toutes les 5 min, un paiement en attente
  depuis 30 min est vérifié chez Stripe : s'il peut encore aboutir, rien ;
  sinon il est annulé, puis le panier rend points, place et stock.
- **Panier figé = panier chiffré (BUG-2026-031)** : une modification arrivée
  pendant l'appel à Stripe pouvait changer les lignes sans changer le
  montant — le client était débité sans commande. Les modifications
  s'écrivent sous verrou ; au gel, le panier est relu et comparé.
- **Ouverture / fermeture automatiques atomiques (BUG-2026-033)**, **webhook
  Flaix rejouable après un échec (BUG-2026-032)**, **création d'événement
  atomique (BUG-2026-035)**, **invitation acceptée sous condition
  (BUG-2026-036)**, **route `/orders/event/:id/active` limitée à la buvette
  d'un poste épinglé (BUG-2026-034)**.
- Assumés ou ouverts : Stripe en mode test jusqu'à la sortie (ADR-0012),
  rattachement par club (ADR-0009), tableau opérateur sans pagination
  (BUG-2026-037), capacité non mesurée.

`+ backend/src/modules/cart/paiements-abandonnes.service.ts` (+ spec),
`~ backend/src/modules/{cart/cart.service.ts,cart/cart.module.ts,events/ouverture-automatique.service.ts,events/events.service.ts,live-activity/flaix-webhook.service.ts,orders/orders.controller.ts,orders/orders.service.ts,organizations/organizations.service.ts}`,
`~ backend/src/common/helpers/rattachement-buvettes.ts`, specs (+ 22 tests).
Aucune migration, aucune mise à jour de l'app.

---

## [1.7.40] — 2026-11-17 — Versions 1.1.3 soumises à Apple et Google ; documentation de gouvernance à jour

- **App Store** : build 46 (1.1.3) jointe à la version, six nouveaux visuels,
  nouveautés en français et en anglais, notes pour le vérificateur (Dôme →
  Moto Cross X → « Au plus vite », carte de test), envoyée en vérification. La
  mise à jour à distance 1.1.3 était partie la veille (`1fbdf46`).
- **Google Play** : la **clé d'importation est enfin acceptée** (demandée le
  09/11). Build Android 1.1.3 (code de version **7**), contrôlée avant envoi :
  alignement 16 ko des 52 bibliothèques natives, aucune bibliothèque Billing,
  aucune permission `AD_ID`. Elle règle les deux « problèmes de règles » de
  l'ancienne version (code 4). Sécurité des données refaite d'après le code ;
  fiche (icône 512, bannière, six captures) ; **publication gérée** activée ;
  production 1.1.3 en examen.
- **Pourquoi publier à la main** : la production encaisse en **mode test
  Stripe** — rien ne sort avant le passage en production
  ([ADR-0012](brain/DECISIONS/ADR-0012-publication-manuelle-des-stores.md)).
- **Documentation remise à jour pour l'audit Codex** : REPRISE (« ÉTAT AU
  17/11 »), architecture (tâches planifiées, ouverture automatique,
  invitations, « Au plus vite »), modèle métier, machine à états, sécurité,
  déploiement, stratégie de tests, carte du code, registre des bugs
  (BUG-2026-020 à 028), fiches de décision **0010** (invitation à accepter),
  **0011** (« Au plus vite ») et **0012** (publication manuelle), comptes rendus
  `brain/taches/2026-11-16-ouverture-automatique-points-de-retrait.md`,
  `2026-11-17-soumission-stores-1.1.3.md`, `2026-11-17-relecture-avant-audit.md`,
  document Word des phases régénéré.

`~ REPRISE.md`, `~ brain/…`, `~ GUIDE_DEVELOPPEMENT/…`, `+ brain/DECISIONS/ADR-0010…0012`,
`+ brain/taches/…` — aucun code.

---

## [1.7.39] — 2026-11-17 — « Au plus vite » efface vraiment l'ancien créneau ; un créneau passé refusé par le serveur ; le client tutoyé partout

Relecture du code des derniers jours avant l'audit Codex
(`brain/taches/2026-11-17-relecture-avant-audit.md`).

- **« Au plus vite » après un créneau (BUG-2026-021)** : `POST /carts`
  réutilise le panier déjà ouvert, et le serveur garde son créneau tant qu'on
  ne lui dit rien. L'app n'envoyait le choix **que s'il y avait un créneau** :
  un client qui prenait « 14:00 », revenait en arrière puis choisissait « Au
  plus vite » payait une commande… pour 14:00. Le choix est désormais
  **toujours** envoyé, `null` compris, au paiement comme au partage de
  l'addition : le serveur efface le créneau et en rend la place.
- **Un créneau passé refusé par le serveur (BUG-2026-020)** : la liste du
  client ne les montre plus depuis le 16/11, mais une liste restée ouverte
  ou une ancienne version de l'app pouvait encore réserver « 14:00 – 14:15 » à
  20 h. `assertCreneauCompatible` refuse désormais un créneau terminé quand
  c'est un **choix du client** (le rattachement par le comptoir reste libre).
- **Le client tutoyé partout (BUG-2026-025)** : il restait du vouvoiement sur
  la connexion (« Profitez de l'événement »), le paiement, le panier, le
  profil, l'aide, le mot de passe oublié, la localisation, le scan, le bandeau
  de remboursement, et dans la notification « produit manquant » (serveur).
  Les textes de **permission iOS** (`app.config.js`) restent à corriger :
  ils demandent une build native.

`~ apps/mobile/src/screens/{checkout,cart,login,profile,aide,mot-de-passe-oublie,event-home,qr-scanner}.screen.tsx`,
`~ apps/mobile/src/{components/remboursement-banner.tsx,lib/api/mobile-api.ts,lib/hooks/use-user-location.ts}`,
`~ backend/src/common/helpers/retrait-compatible.ts`,
`~ backend/src/modules/cart/cart.service.spec.ts` (+ 2 tests),
`~ backend/src/modules/orders/produits-manquants.service.ts`,
`~ backend/test/integration/produits-manquants.int-spec.ts`.
Côté app : **mise à jour à distance 1.1.3 à relancer** (avec l'accord de Rémi).

---

## [1.7.38] — 2026-11-16 — « Au plus vite » toujours proposé ; la pastille du lieu enfin décollée

- **« Au plus vite »** (Rémi) : l'écran des créneaux ne proposait que les
  créneaux du club — sur un événement sans créneau (ou dont les créneaux sont
  passés), le client restait bloqué. « Au plus vite — dès que ta commande est
  prête » est désormais toujours en tête. Sans créneau, la commande part « dès
  que prête » : le paiement le savait déjà. Vaut aussi pour « Partager
  l'addition ».
- **La pastille de l'en-tête du lieu touchait encore l'image** sur iPhone
  (capture de Rémi) : la marge était posée sur la pastille, dans une rangée qui
  passe à la ligne, et n'y était pas appliquée. Elle est portée par le
  conteneur (20 points).

`~ apps/mobile` (`slot-selector`, `cart`, `store/cart.store.ts`, `saison`) —
mise à jour à distance (1.1.3).

---

## [1.7.37] — 2026-11-16 — La pastille de l'en-tête du lieu, vraiment décollée

« Prochain événement dans N jours » paraissait encore collée à l'image du lieu
(Rémi). Le logo passe de 40 à 34 points et la pastille descend de 4 points : environ
10 points d'air en plus, et la bande orange ne grandit pas (elle raccourcit
même de 2 points).

`~ apps/mobile/src/screens/saison.screen.tsx` — mise à jour à distance (1.1.3).

---

## [1.7.36] — 2026-11-16 — Un comptoir par défaut pour chaque point de retrait ; plus de créneau passé proposé

- **Comptoir par défaut** (accord de Rémi) : une commande ne se paie pas sans
  comptoir de retrait, et les comptoirs se créaient à la main pour chaque
  événement — un événement ouvert automatiquement aurait pu n'avoir rien où
  encaisser. Chaque point de retrait rattaché à un événement (d'office ou par
  « Réactiver ») reçoit maintenant, s'il n'en a aucun, un comptoir **à son
  nom** : « Buvette Nord » reste « Buvette Nord » pour le client, sans second
  nom qui le perdrait. La section « Comptoirs de retrait » ne sert plus qu'à en
  ajouter pour une grande buvette.
- **Créneaux** : on reste simple (créneaux communs à l'événement), mais un
  créneau **passé** n'est plus proposé au client — à 20 h, « 14:00 – 14:15 »
  restait choisissable. La console et le poste opérateur voient toujours tout.

`~ backend/src/common/helpers/rattachement-buvettes.ts` (+ spec),
`~ events.service.ts` (+ spec), `~ public-events.controller.ts`.

---

## [1.7.35] — 2026-11-16 — Points de retrait rattachés d'office ; ouverture et fermeture automatiques ; menu « Configuration »

Décisions de Rémi (ADR-0009), après le test du concert du Dôme :

- **Rattachement automatique** : un point de retrait se crée seulement dans
  Configuration → Points de retrait et rejoint d'office les événements à venir ;
  un événement qui naît reçoit tous les points de retrait du club. Sur la fiche
  de l'événement, la carte liste tous les points de retrait avec **Désactiver /
  Réactiver** (plus de création ni de liste « attacher »). La fiche d'une
  buvette perd « Rattacher à un événement », et ne montre « Créneaux de
  récupération » que pour un lieu ouvert en continu (seul cas où ils servent).
- **Ouverture et fermeture automatiques** (lieux BreakEat) : un brouillon avec
  un point de retrait passe **Actif à l'heure d'ouverture de la commande** du
  lieu (08:00 par défaut, le jour J) et ouvre ses points de retrait fermés ; à
  la **fin**, il passe **Terminé** et ferme ses points de retrait qui ne servent
  plus ailleurs. Le comptoir garde « fermer » ; pause et hors ligne ne sont
  jamais touchés ; aucune commande en cours n'est perdue. La carte « Statut »
  de la fiche l'explique.
- **Menu** : « Mon lieu » devient **« Configuration »** ; « Points de retrait »
  n'a plus d'entrée propre et devient une carte de Configuration, qui ouvre les
  buvettes et l'encaissement.

`+ backend/src/common/helpers/rattachement-buvettes.ts`,
`+ backend/src/modules/events/ouverture-automatique.service.ts` (+ spec),
`~ events / suppliers / venues` services (+ specs), `~ apps/admin` (menu, fiche
événement, fiche buvette).

---

## [1.7.34] — 2026-11-16 — L'adversaire se corrige aussi sur un lieu BreakEat

Remarque de Rémi (Vélodrome) : sur la fiche d'un événement, on pouvait
renommer le match mais pas corriger l'adversaire saisi à la création
(« UEFA »). L'éditeur adversaire / blason / affiche n'existait que pour les
lieux Flaix. Il s'affiche maintenant pour tous les événements datés, sans le
champ de lien Flaix ; le serveur l'acceptait déjà.

`~ apps/admin/src/app/(admin)/events/[id]/page.tsx`.

---

## [1.7.33] — 2026-11-16 — Console : « point de retrait » au lieu de « fournisseur »

Demande de Rémi : le menu appelait déjà les buvettes « Points de retrait »,
mais la fiche d'un événement disait « Fournisseurs attachés » et « Gérer les
produits par fournisseur ». Tout dit maintenant **point de retrait** (fiche de
l'événement, fiche de la buvette, page Équipe). Les comptoirs à l'intérieur
d'une buvette, qui s'appelaient eux aussi « Points de retrait » sur la fiche de
l'événement, deviennent **« Comptoirs de retrait »** — deux sections du même
nom pour deux choses différentes auraient été pires.

`~ apps/admin` (fiche événement, fiche buvette, Équipe).

---

## [1.7.32] — 2026-11-16 — Le suivi se remet à zéro une minute après le retrait ; Live Activity « prête » resserrée (1.1.3)

- **La pastille de « Mes commandes »** (éclair cerclé de vert) restait dix
  minutes après la récupération. Règle de Rémi : **une minute**, puis le suivi
  se remet à zéro.
- **La Live Activity « Commande prête »** était plus haute que ce qu'iOS
  accorde (≈ 160 points) : il rognait le bas, le bouton « je suis là » collait
  au bord. Pour une commande prête, la barre de progression est retirée (le
  titre dit déjà « prête ») et l'espacement resserré. « Rendez-vous au point de
  retrait » devient « Rends-toi… » (île dynamique, produit manquant).
- **Version 1.1.3** : le widget est natif. Les builds 1.1.2 (dont la 44) ne
  reçoivent plus les mises à jour à distance publiées après celle-ci.

`~ apps/mobile/src/lib/suivi-commande.ts` (+ test),
`~ apps/mobile/targets/live-activity/BreakEatLiveActivity.swift`, `app.config.js`.

---

## [1.7.31] — 2026-11-16 — Partager l'addition : un vrai lien, et plus de détour par le paiement

Remarques de Rémi en testant avec un ami :

- **Le lien n'était pas cliquable** : le message envoyait `breakeat://split/CODE`,
  que WhatsApp et les SMS ne transforment pas en lien. Le serveur fabrique
  maintenant un **lien https** (`<adresse publique de l'app web>/split/CODE`,
  variable `PUBLIC_WEB_URL`) : l'ami clique, la page s'ouvre dans son
  navigateur, il coche ce qu'il prend et paie sa part, sans rien installer.
  Vérifié sur l'app web en ligne avec un vrai code (la page de partage
  s'affiche avec ses articles).
- **« Choisir un créneau puis partager »** envoyait, après le créneau, au
  PAIEMENT : l'hôte devait revenir en arrière et rappuyer sur « Partager
  l'addition ». Le choix du créneau revient désormais au panier, qui enchaîne
  le partage tout seul.

`~ backend/src/modules/order-splits/order-splits.service.ts` (champ `lien`),
`~ apps/mobile` (`cart`, `slot-selector`, `split`, navigation). Mise à jour à distance.

---

## [1.7.30] — 2026-11-16 — Les créneaux disent leur moment ; le poste opérateur ne propose plus ce qu'il refuse

Remarques de Rémi, en testant le concert du Dôme :

- **Le choix du créneau** n'affichait que l'heure : un créneau réglé « Mi-temps »
  sur la buvette se lisait « 17:30 ». Les créneaux sont maintenant **rangés par
  moment**, avec un séparateur : « Dès que c'est prêt », « Mi-temps »,
  « Deuxième pause », « Créneaux horaires », « À heure précise ». Le nom donné
  par le club passe en titre, la plage horaire dessous. Le moment ne vaut que
  pour un créneau issu d'un modèle de la buvette ; ceux saisis sur l'événement
  vont sous « Créneaux horaires ». Texte de l'écran passé au tutoiement.
- **Poste opérateur — erreur rouge sur un créneau** (BUG-2026-019) : un poste
  rattaché à une buvette affichait aussi les créneaux COMMUNS à toutes les
  buvettes, cliquables ; le serveur refuse (volontairement) qu'un seul comptoir
  les ferme. Ils restent visibles, marqués « commun », en lecture seule.

`~ backend/src/modules/events/public-events.controller.ts` (moment du créneau),
`~ apps/mobile` (`slot-selector.screen.tsx`, `lib/sections-creneaux.ts` + test),
`~ apps/operator` (`SlotBar.tsx`, tableau de bord). Mise à jour à distance pour l'app.

---

## [1.7.29] — 2026-11-16 — Les écrans de commande tutoient le client

Le détail de la commande disait encore « Votre commande est prête !
Rendez-vous au point de retrait », alors que l'app tutoie partout ailleurs
(« Ta commande est prête » dans la notification) — et ce texte paraît sur un
visuel des stores. Corrigé sur le détail (tous les états), la confirmation
après paiement et le bandeau « produit manquant ».

`~ apps/mobile/src/screens/order-tracking.screen.tsx`,
`order-confirmation.screen.tsx`, `components/missing-items-banner.tsx` —
mise à jour à distance.

---

## [1.7.28] — 2026-11-16 — L'en-tête du lieu : « Prochain événement dans 6 jours »

Validé par Rémi : la grille de 2 colonnes reste. Et une règle pour l'en-tête
orange de l'écran du lieu, la même partout :

- **« Prochain événement dans N jours »** (« aujourd'hui », « demain », puis le
  nombre de jours, même au-delà d'une semaine). **Événement** et non match :
  il y a aussi des concerts et des spectacles. Sur cet écran, « match »
  devient « événement » (« Événement terminé », « le jour de l'événement »…) ;
- **l'heure d'ouverture de la commande n'est plus dans l'en-tête** : la carte
  de l'événement touché la donne déjà ;
- **commande ouverte** : rien dans l'en-tête ; la tuile de l'événement affiche
  « Commande ouverte » **en vert** (liseré vert) ;
- la pastille est **décollée de l'image du lieu** (6 px plus bas), sans
  agrandir la bande orange.

`~ apps/mobile/src/screens/saison.screen.tsx`, `lib/calendrier-saison.ts`
(+ test) — JavaScript seul : mise à jour à distance (version 1.1.2).

---

## [1.7.27] — 2026-11-16 — L'invitation d'un club s'accepte

Suite du test croisé entre organisations : un club rattachait un compte
EXISTANT sans l'accord de son propriétaire (le responsable d'un autre club, un
client). Désormais :

- **un compte nouveau**, créé par le club à l'invitation, est membre tout de
  suite, comme avant ;
- **un compte qui existait** reçoit une **invitation**, valable 14 jours. Elle
  l'attend à sa prochaine connexion — console du club (`/invitations`) ou poste
  opérateur — où il **accepte ou refuse**. Tant qu'il n'a pas accepté, il n'a
  aucun droit dans ce club ;
- la page « Équipe » le dit clairement, liste les **invitations en attente** et
  permet d'en **retirer** une ;
- la **plateforme** (super admin) ajoute toujours directement ;
- l'ajout d'un compte **par son identifiant** est réservé à la plateforme
  (aucun écran de club ne l'utilisait).

Migration `20261116_invitation_a_accepter` : une table neuve
(`organization_invitations`), clés en UUID, aucune ligne existante touchée.

`~ backend` (organisations, utilisateurs, suppression de compte) + specs,
`~ apps/admin` (connexion, `/invitations`, Équipe), `~ apps/operator` (accueil).

---

## [1.7.26] — 2026-11-16 — Test croisé entre organisations : deux failles corrigées

Revue route par route (~220 routes) de ce qu'un club peut faire chez un autre.
Le code est rigoureux dans l'ensemble ; deux défauts, corrigés et testés :

- **Prise de compte (sérieux)** : un responsable de club pouvait inviter un
  compte existant (le responsable d'un autre club, un client, la plateforme)
  comme opérateur, puis redéfinir son mot de passe. Un club ne redéfinit plus
  que les comptes qu'il a lui-même créés et qui n'ont aucune vie ailleurs ;
  sinon, seule la plateforme le peut (BUG-2026-017).
- **Créneau d'un autre club** : au comptoir, une commande pouvait être placée
  sur le créneau d'un autre événement (BUG-2026-018).

Compte rendu : `brain/taches/2026-11-16-test-croise-organisations.md`.

`~ backend/src/modules/organizations/organizations.service.ts` (+ spec),
`~ backend/src/modules/orders/orders.service.ts` (+ spec) — serveur seul.

---

## [1.7.25] — 2026-11-16 — Le calendrier de la saison en 2 colonnes, grands blasons

Décidé par Rémi et son développeur : avec un ou deux matchs par mois, le ruban
horizontal laissait la moitié de l'écran vide. Le calendrier de l'écran du lieu
devient une **grille de 2 colonnes** : chaque match est une tuile (blason
72 px au lieu de 48, adversaire, « sam 22 · 20 h »). Une commande ouverte :
liseré orange et « Commande ouverte ». Un match passé s'estompe. La carte
« Commander » se pose **sous le mois** du match touché (en bas de page, elle
pouvait se retrouver loin de la tuile). Une saison pleine reste courte : vingt
matchs, dix rangées.

`~ apps/mobile/src/screens/saison.screen.tsx` — JavaScript seul : mise à jour à
distance (version 1.1.2).

---

## [1.7.24] — 2026-11-13 — L'image du lieu, sans fond

Rémi l'avait demandé « sans le background » : la 1.7.23 gardait un fond blanc
derrière les logos, ce qui faisait un cadre blanc autour. L'image est
maintenant posée telle quelle, à sa forme, sur l'orange (en-tête du lieu et
ticket). Un logo détouré se pose directement sur l'orange.

`~ apps/mobile/src/components/image-du-lieu.tsx` — mise à jour à distance.

---

## [1.7.23] — 2026-11-13 — L'image du lieu à sa forme partout ; le plan des buvettes depuis la commande

Deux remarques de Rémi du 13/11.

- **Le logo à côté du nom du lieu** (en-tête de l'écran du lieu) était encore
  découpé en **rond** : une image carrée y perdait ses coins. La règle corrigée
  la veille sur le ticket vivait dans une copie locale ; elle devient **un seul
  composant**, `ImageDuLieu` — le cadre suit les proportions réelles de l'image
  (carrée reste carrée), coins adoucis ; un logo garde un fond blanc (sur
  l'orange vif, un écusson perd ses couleurs), une photo remplit le cadre. Le
  ticket et l'en-tête du lieu l'utilisent tous les deux.
- **Le plan des buvettes** n'était qu'à trois endroits : la carte du lieu à
  l'accueil, le bouton « Y aller » du ticket (seulement tant que la commande est
  en cours) et l'écran de confirmation après paiement. En ouvrant sa commande,
  on ne le trouvait pas. Il est maintenant :
  - dans le **détail de la commande** (on touche le ticket), sous l'état : une
    carte « Trouver ma buvette » qui ouvre le plan de la buvette, à défaut celui
    du lieu (`pickupPlanUrl`, résolu par le serveur) ;
  - dans l'**en-tête de l'écran du lieu** : une pastille « Plan des buvettes ».
  Rien ne s'affiche si le club n'a déposé aucun plan.

`+ apps/mobile/src/components/image-du-lieu.tsx`
`~ apps/mobile/src/screens/order-history.screen.tsx`, `order-tracking.screen.tsx`,
`saison.screen.tsx` — JavaScript seul : mise à jour à distance (version 1.1.2).

---

## [1.7.22] — 2026-11-12 — L'image du lieu sur le ticket garde sa forme

L'image du lieu, dans l'en-tête orange du ticket, était découpée en **rond** :
la photo carrée du Vélodrome y perdait ses coins (remarque de Rémi). Le cadre
suit maintenant les **proportions réelles** de l'image (`Image.getSize`) —
carrée, elle reste carrée ; en largeur, elle s'élargit dans des bornes — avec
des coins simplement adoucis. Un logo garde son fond blanc.

`~ apps/mobile/src/screens/order-history.screen.tsx` — mise à jour à distance.

---

## [1.7.21] — 2026-11-12 — Le ticket dit le lieu ; le détail de commande dit la TVA

Demandes de Rémi du 12/11.

- **La TVA dans le détail de la commande** : chaque produit affiche son taux
  (« TVA 10 % », « TVA 20 % »), et sous le « Total TTC », la TVA **taux par
  taux** (« dont TVA 10 % : 1,09 € »). Elle n'était qu'au reçu. Calculée **par
  le serveur**, avec la même fonction que le reçu (`ventilerSurTotal`, remise
  fidélité répartie au prorata) : l'app affiche, elle ne recalcule pas — deux
  calculs finiraient par donner deux chiffres.
- **Le ticket de « Mes commandes » dit le lieu** : le nom du lieu au-dessus du
  nom de la buvette, et son image dans le coin droit de l'en-tête orange,
  jusqu'ici vide — le logo du club entier sur un rond blanc, ou la photo du
  lieu à défaut.

Serveur : `withPickupGuidance` (`orders.service.ts`) ajoute `venueName`,
`venueLogoUrl`, `venuePhotoUrl`, `tva` et le `tvaLabel` de chaque ligne aux
routes `GET /orders` et `GET /orders/:id`. 3 tests. App : mise à jour à
distance.

`~ backend/src/modules/orders/orders.service.ts (+ spec)` `~ apps/mobile/src/lib/api/mobile-api.ts`
`~ apps/mobile/src/screens/order-history.screen.tsx` `~ apps/mobile/src/screens/order-tracking.screen.tsx`

---

## [1.7.20] — 2026-11-12 — Failles des dépendances : 62 → 4, et les 4 assumées

Le premier audit des dépendances (`audit-dependances.yml`) trouvait 62 failles
« élevées », 0 critique, **aucune dans le serveur** : toutes dans l'outillage
Expo (fabrication de l'app) et Next.js (consoles). Correction par versions
forcées dans `pnpm-workspace.yaml` (`overrides`), **toujours dans la même
version majeure** que celle demandée : `brace-expansion`, `js-yaml`,
`@xmldom/xmldom`, `node-forge`, `nanoid`, `postcss`, `source-map-js`,
`browserslist`, `fast-uri`, `compression`. Fichier de verrouillage recalculé
(`--lockfile-only`) : seuls ces paquets et leurs petites dépendances bougent.

Restent **4 avis, acceptés et documentés** dans le workflow : `sharp` 0.34
(imposé par Next 15, inutilisé sur Vercel) et `decode-uri-component` 0.2 (la
version corrigée est un module ES que React Navigation ne charge pas). Toute
NOUVELLE faille élevée fait toujours passer l'audit au rouge. BUG-2026-016.

`~ pnpm-workspace.yaml` `~ pnpm-lock.yaml` `~ .github/workflows/audit-dependances.yml`

---

## [1.7.19] — 2026-11-11 — CI économe, failles de dépendances surveillées, test du temps réel stabilisé

- **La CI ne tourne plus pour un commit de documentation seule** (`*.md`,
  `brain/`, `GUIDE_DEVELOPPEMENT/`, `documents-legaux/`, `logo/`, Word, PDF).
  Vérifié : aucun code ne lit ces fichiers. Un commit mixte la déclenche
  toujours. Prépare le passage en dépôt privé (2 000 min/mois gratuites).
- **Audit des dépendances** chaque lundi et à chaque changement de
  `pnpm-lock.yaml` (`.github/workflows/audit-dependances.yml`) : `pnpm audit`
  des dépendances de production, rouge si faille élevée ou critique. Aucune
  mise à jour automatique.
- **Test `temps-reel-multi-instances` stabilisé** (BUG-2026-012) : ports
  éphémères au lieu de 45021/45022, fermetures attendues entre deux tests,
  connexion du comptoir qui échoue tout de suite avec sa raison.

---

## [1.7.18] — 2026-11-11 — La sauvegarde de nuit, restaurée pour de vrai

Nouveau workflow `.github/workflows/essai-restauration.yml` : il prend la
dernière sauvegarde de nuit réussie, la déchiffre avec le secret (jamais
affiché), la restaure dans un PostgreSQL 18 jetable et vérifie ce qui est
revenu — au moins 40 tables, l'historique des migrations, des organisations,
des lieux et des commandes. Aucune donnée dans les journaux (dépôt public).

**Premier essai réussi le 11/11** (exécution 43092415355) : téléchargement,
déchiffrement, restauration sans erreur ni avertissement, vérifications
passées. Ferme BUG-2026-015. Relancé le 1er de chaque mois.

---

## [1.7.17] — 2026-11-11 — La gouvernance technique intégrée au dépôt

Application du document `BRAT_EAT_MASTER_ENGINEERING_GOVERNANCE.md` (v1.0),
**adaptée au dépôt** : tout reste dans `brain/`, sans `docs/` parallèle
(ADR-0008). Aucune ligne de code applicatif modifiée.

- **`CLAUDE.md`** à la racine : ce qu'il faut lire, les règles absolues, la
  méthode, le vocabulaire client, les migrations, le déploiement, les pièges
  déjà payés — jusqu'ici dans la seule mémoire de l'agent.
- **`brain/BUGS_ET_INCIDENTS.md`** : registre (BUG-/INC-), sévérités, 6 bugs
  ouverts, 9 corrigés en novembre, 3 incidents de production.
- **`brain/DECISIONS/`** : 8 fiches de décision écrites après coup (Flaix
  encaisse, l'opérateur Flaix dit « prête », lien par événement, promesse dans
  la transaction, version de l'app, programmation dans le tableau de bord du
  lieu, icône Icon Composer, documentation dans `brain/`).
- **`brain/ARCHITECTURE.md`** et **`brain/AGENTS.md`** réécrits depuis le code
  (ils dataient du 01/06).
- **`brain/taches/`** : modèle de compte rendu pour les tâches importantes, et
  le premier (l'annonce « prête » durable).
- **`brain/SECURITE.md`** et **`brain/DEPLOIEMENT.md`**, vérifiés dans le
  code ; ils remplacent `DEPLOY-BACKEND.md` et `DEPLOYMENT_CHECKLIST.md`.
- **Rangement** : les audits de la racine → `brain/audits/` ; documents
  dépassés → `brain/archives/` (avec un index).

Correction de l'audit de gouvernance : la restauration des sauvegardes
**avait** été vérifiée (18/09 et 25/10) ; reste à le faire une fois depuis un
artefact de nuit (BUG-2026-015).

---

## [1.7.16] — 2026-11-11 — « Prête » durable et sans doublon ; le toucher d'une notification n'est plus rejoué

Corrige les deux P2 de l'audit Codex du 11/11
(`brain/audits/AUDIT_2026-11-11_codex-notification-prete.md`).

- **L'annonce « prête » survit à un arrêt du serveur.** Sa promesse est écrite
  dans la transaction qui passe la commande à « prête » ; l'envoi la réserve
  par un bail de 2 minutes, la marque faite une fois émise, et un rattrapage
  chaque minute reprend les ratés (5 essais au plus). Une commande déjà
  annoncée ne sonne pas une seconde fois — ni quand Flaix confirme, ni sur
  deux serveurs à la fois. Migration `20261111_annonce_commande_prete`.
- **Toucher une notification** n'est traité qu'une fois (plus de double
  navigation au démarrage à froid) et n'est plus rejoué au lancement suivant.

`~ backend/prisma/schema.prisma` `+ migrations/20261111_annonce_commande_prete`
`~ live-activity.service.ts (+ spec)` `~ orders.service.ts (+ spec)`
`~ apps/mobile/src/lib/push-notifications.ts` `+ __tests__/ouvertures-notification.test.ts`

---

## [1.7.15] — 2026-11-11 — App 1.1.2 : l'icône iOS sans effet « verre »

L'icône restait floue avec la build 43 alors que le fichier livré était net
(vérifié : Expo copie l'image telle quelle). La cause : **iOS 26 habille toute
icône ordinaire** de reflets, d'ombre et de dégradé — sur un aplat orange vif,
le B paraissait flou. Le seul moyen de couper ces effets est le format
**Icon Composer** d'Apple (`.icon`) : `assets/breakeat.icon/` (fond blanc
plein, le B en calque à 66 %, reflet, ombre, transparence et « glass »
désactivés), branché par `ios.icon`. Format écrit à la main d'après le schéma
public de la communauté (pas d'Icon Composer sous Windows) : la build 44 le
valide. Android et le web gardent `icone-app.png`.

Changement natif → **version 1.1.2**, build 44.

`~ apps/mobile/app.config.js` `+ apps/mobile/assets/breakeat.icon/`

---

## [1.7.14] — 2026-11-11 — « Ta commande est prête » sonne enfin

Rien ne prévenait le client que sa commande était prête : le push par étape
avait été retiré le 07/09 (il doublait la Live Activity), et la Live Activity
se met à jour en silence. Sur Android, rien du tout.

Désormais, à l'étape « prête » et à elle seule :
1. la **Live Activity** est mise à jour **avec une alerte** — l'écran
   s'allume, le téléphone sonne : « Ta commande est prête — Commande n° 142 —
   à récupérer au point de retrait Buvette 4. » ;
2. si aucune Live Activity n'est atteinte (Android, activité refusée), **une
   notification classique**, une seule ; la toucher ouvre « Mes commandes ».

Les autres étapes restent silencieuses. Quand Flaix annonce « prête » alors
que le comptoir prépare encore, l'écran garde « en préparation » et rien ne
sonne. 4 tests ; suite complète verte (1 087).

`~ backend/src/modules/live-activity/live-activity.service.ts` `~ live-activity.module.ts` `~ live-activity.service.spec.ts`
`~ apps/mobile/App.expo.tsx` (toucher la notification ouvre « Mes commandes »)

---

## [1.7.13] — 2026-11-11 — App : le clavier se ferme, le bouton du bas se voit, les encoches sont des trous ; le dossier Flaix en PDF

- **Le clavier se ferme enfin** (note d'une commande, « Mes informations ») :
  il n'y avait aucun moyen de le ranger — le pavé du téléphone et un champ
  sur plusieurs lignes n'ont pas de touche « OK » sur iPhone — et
  « Enregistrer » restait dessous. Nouvelle feuille commune
  (`components/feuille-clavier.tsx`) : « OK » au-dessus du clavier, toucher
  ailleurs le range, la feuille remonte au-dessus du clavier, et un appui sur
  « Enregistrer » clavier ouvert n'est plus avalé.
- **Détail d'une commande** : « Signaler un problème » n'est plus à moitié
  caché sous la barre du bas en fin de défilement.
- **Le ticket** : le liseré blanc ne barre plus les encoches. Sur iPhone, une
  bordure se peint au-dessus du contenu ; le liseré est désormais une vue à
  part, posée sous les encoches — un trou, pas un rond cerclé.
- **Le dossier pour le développeur Flaix**, en PDF :
  `brain/livrables/BreakEat-Flaix_matchs-commandes-live-activity.pdf` (lien
  calendrier, flux des matchs, événements de commande et Live Activity,
  sécurité, ce qu'on attend de lui). Refait par
  `brain/livrables/fabriquer-dossier-flaix.py` depuis le cahier des charges.

`+ apps/mobile/src/components/feuille-clavier.tsx` `~ noter-commande.tsx` `~ demande-coordonnees.tsx`
`~ order-tracking.screen.tsx` `~ order-history.screen.tsx` `+ brain/livrables/`

---

## [1.7.12] — 2026-11-10 — App 1.1.1 : une icône qui respire

L'icône paraissait floue sur l'iPhone (build 42). Le fichier était net : le B
occupait 83 % de la largeur et frôlait les coins arrondis, et l'effet
« verre » qu'iOS 26 ajoute aux icônes adoucissait ses bords. Le B occupe
désormais **66 %**, centré sur fond blanc (validé par Rémi sur comparaison).
L'icône a son propre fichier (`assets/icone-app.png`) ; la marque de l'écran
d'ouverture et de l'app ne change pas. Android : premier plan à 44 %, car le
système n'en montre que le tiers central.

Changement natif → **version 1.1.1** (règle de `runtimeVersion`) et build 43.
Les mises à jour à distance visent désormais la 1.1.1.

`~ apps/mobile/app.config.js` `+ apps/mobile/assets/icone-app.png` `+ apps/mobile/assets/icone-android-premier-plan.png`

---

## [1.7.11] — 2026-11-10 — App : le jour de l'ouverture, les favoris sans cadre, un ticket qui se lit comme tel

- **« La commande ouvre à 08:00 » dit désormais le JOUR** : « aujourd'hui à
  08:00 », « demain à 08:00 », « ven. 13 nov. à 08:00 ». L'heure seule
  mentait dès que ce n'était pas le jour même — le Dôme l'affichait un mardi
  pour un concert le vendredi. Bandeau de l'écran du lieu et carte du lieu.
  `quandLaCommandeOuvre` (`lib/ouverture-lieu.ts`), 4 tests.
- **Tes lieux favoris** : le logo du club se pose **tel quel**, sans carré
  blanc ni bordure, quelle que soit sa forme. Une photo de lieu (sans logo)
  remplit un rond, comme le logo du bandeau de l'écran du lieu. 46 px au lieu
  de 42.
- **Mes commandes** : « Voir le détail de la commande › » en bas de chaque
  ticket — tout le ticket se touchait, rien ne le disait. Et la déchirure
  entre le retrait et « Voir le reçu » devient un **pointillé beige**, des
  tirets dessinés un par un (identiques sur iOS et Android).

`~ apps/mobile/src/lib/ouverture-lieu.ts` `~ apps/mobile/src/screens/saison.screen.tsx`
`~ apps/mobile/src/screens/venue-discovery.screen.tsx` `~ apps/mobile/src/screens/order-history.screen.tsx`

---

## [1.7.10] — 2026-11-10 — Le tableau de bord ouvre les chiffres d'un match, pas ses réglages

Un clic sur une ligne de « Performance par événement » ouvrait la fiche de
l'événement EN HAUT : nom, dates, lien Flaix — la configuration. Les chiffres
étaient tout en bas. Le lien porte désormais `#statistiques` et la fiche
défile jusqu'aux chiffres une fois chargée : « Statistiques de l'événement »
sur un lieu Break Eat, **« Rapport Flaix »** sur un lieu Flaix (ses commandes
ne passent pas par Break Eat, ses vrais chiffres sont chez Flaix). Depuis
« Événements », la fiche s'ouvre toujours en haut, sur les réglages. Vérifié
en local : clic sur un match terminé → la fiche s'arrête sur « Rapport Flaix ».

`~ apps/admin/src/app/(admin)/dashboard/page.tsx` `~ apps/admin/src/app/(admin)/events/[id]/page.tsx`

---

## [1.7.9] — 2026-11-10 — Les polices des tableaux de bord servies par le projet

La compilation de l'admin échouait par intermittence — trois fois le 10/11,
sur des changements qui ne la touchaient pas — sur « An error occurred in
`next/font`. Cannot read properties of null (reading '1') » : `next/font/google`
téléchargeait Inter, Jost et Raleway chez Google à CHAQUE compilation, et
Google répondait parfois mal aux machines de GitHub. Le déploiement en ligne
dépendait du même téléchargement.

Les polices sont désormais dans le projet (`apps/*/src/app/fonts/`) et
chargées par `next/font/local` : polices **variables** (un fichier par
famille, graisses 100 à 900), sous-ensemble latin comme avant, mêmes
variables CSS (`--font-sans`, `--font-display`, `--font-jost`). Source
`@fontsource-variable/*@5.3.0`, licence SIL OFL 1.1 jointe. Vérifié : les
trois apps compilent ; l'admin servie en local charge Inter et Raleway depuis
ses propres fichiers, **zéro requête vers Google**.

`~ apps/admin/src/app/layout.tsx` `~ apps/backoffice/src/app/layout.tsx` `~ apps/operator/src/app/layout.tsx`
`+ apps/{admin,backoffice,operator}/src/app/fonts/` (woff2, licences, LISEZ-MOI.md)

---

## [1.7.8] — 2026-11-10 — App : « Mes commandes » lisible, et le reçu s'enregistre en PDF

Retours de Rémi sur l'app (changements JavaScript seuls : ils partent par
mise à jour à distance, sans nouvelle build).

- **Mes commandes** : fond **orange pâle** (`#FFE9DF`), en-tête du ticket en
  **orange vif** `#FD4000` — orange sur orange ne se lisait pas. Titres et
  textes passés en foncé.
- **Filtres « Toutes / En cours / Récupérées »** dès qu'il y a une commande
  (ils n'apparaissaient qu'avec les deux groupes à la fois).
- Sur le ticket : **« Commande n° 12 »** au lieu de « N° 12 », qui passait
  pour le numéro de la buvette.
- **Suivi d'une commande** : le numéro de commande en orange sur fond
  orangé ; **« Récupérée » en vert**.
- **Reçu** : ouvert dans **Safari / Chrome** et plus dans le navigateur
  intégré, qui ignore l'impression — « Enregistrer en PDF / Imprimer »
  fonctionne.
- **Écran d'un lieu** : le **logo du club** (ou la photo du lieu) dans un rond
  blanc, à gauche du nom, dans le bandeau orange.

`~ apps/mobile/src/screens/order-history.screen.tsx` `~ …/order-tracking.screen.tsx` `~ …/saison.screen.tsx`

---

## [1.7.7] — 2026-11-10 — Tableau de bord : une liste, une fiche, et le super admin partout

- **Événements = une liste** : chaque match sur une ligne (blason, date et
  heure, adversaire, « Lien Flaix ✓ » ou « à coller », statut). On clique,
  on arrive sur la fiche où **tout se modifie**. Les matchs passés ou annulés
  sont listés à part.
- **Fiche du match : « Date et horaires »** en tête — un match reporté se
  corrige sans le recréer. Les dates partent en heure universelle (création
  comprise), sans dépendre du fuseau du serveur.
- **Super admin** : un sélecteur « Lieu (super admin) » donne accès à tous
  les lieux ; les trois contrôles serveur qui exigeaient encore d'être membre
  le laissent passer. Un compte sans accès au lieu ouvert voit pourquoi au
  lieu de « Access denied ».
- Bouton **« Renommer l'événement »** en orange plein.

`~ apps/admin/src/app/(admin)/events/page.tsx` `~ …/events/[id]/page.tsx` `~ …/layout.tsx`
`~ apps/admin/src/components/liens-commande-flaix.tsx` `~ apps/admin/src/lib/api/admin-client.ts`
`~ backend/src/modules/orders/orders.controller.ts` `~ backend/src/modules/flaix/flaix.controller.ts`

---

## [1.7.6] — 2026-11-10 — Le super admin crée, le tableau de bord du lieu programme

**Décision de Rémi** : éviter de tout saisir deux fois, une fois dans le
super admin et une fois dans le tableau de bord du responsable.

- **Back-office → Organisations → « + Nouveau lieu »** : un seul écran pour
  ce qui se décide à la signature — nom, adresse, GPS (optionnel), rythme,
  commande par Flaix ou non, **e-mail et mot de passe du responsable**. Le
  club, le lieu et l'accès sont créés d'un coup (reprise sans doublon si une
  étape échoue). Les identifiants sont affichés une fois, à copier.
- **La fiche d'un club** ne porte plus « Profil & marque » ni « Lieu du
  club » (doublons de « Mon lieu » et « Apparence ») : un résumé du lieu et
  **« Programmer ce lieu → »**, qui ouvre le tableau de bord sur ce lieu
  (`/ouvrir?club=…` côté tableau de bord ; n'accorde rien, le serveur vérifie
  chaque appel). Ajout : **« Nouveau mot de passe »** par membre.
- **« Liens de commande » retiré du back-office** : ils se collent dans le
  tableau de bord du lieu, et nulle part ailleurs.
- Tableau de bord : un lieu « Ouvert en continu » qui a des matchs datés
  l'annonce (les champs par match n'existent pas dans ce mode) ; le
  **rapport Flaix** n'est demandé qu'après la fin du match.

`~ apps/backoffice/src/app/(backoffice)/organizations/page.tsx` `~ …/organizations/[id]/page.tsx`
`+ apps/backoffice/src/lib/acces-lieu.ts` `~ apps/backoffice/src/lib/api/backoffice-client.ts`
`- apps/backoffice/src/app/(backoffice)/liens-flaix/page.tsx` `- …/components/liens-commande-flaix.tsx` `- …/lib/alertes-liens.ts` (+ spec)
`+ apps/admin/src/app/ouvrir/page.tsx` `~ apps/admin/src/app/login/page.tsx`
`~ apps/admin/src/components/liens-commande-flaix.tsx` `~ apps/admin/src/app/(admin)/events/[id]/page.tsx`

---

## [1.7.5] — 2026-11-10 — Les deux courses du panier relevées par Codex (serveur seulement)

Audit de Codex (`brain/audits/AUDIT_2026-11-10_codex-multi-lieux-charge.md`,
avec la réponse de Claude en fin de document). Verdict partagé : la capacité
n'est pas certifiée tant qu'un banc de préproduction ne la mesure pas. Deux
défauts de code confirmés, corrigés :

- **Le créneau ne change plus pendant le paiement.** `choisirCreneau`
  n'exigeait pas un panier `OPEN` : un client pouvait payer pour « 17h45 »
  puis basculer sur « 18h30 », dont la place n'était jamais prise. Il exige
  désormais `OPEN`, et décide sous verrou de ligne sur le panier relu.
- **Deux « Payer » simultanés ne retiennent plus deux fois.** Le stock et la
  place du créneau étaient décidés sur le panier lu au début de la requête.
  La marque (`stockReservedAt`, `slotReservedAt`) est maintenant posée en
  premier, sous condition, dans la transaction de la retenue.

Aucun changement dans l'app : rien à envoyer aux téléphones. Ne concerne pas
les lieux Flaix (pas de panier BreakEat). Serveur 1 083 tests ; 3 tests en
base réelle ajoutés.

**Mis de côté pour le développeur Flaix** :
`brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md` — options A / B / C, ce
que chacune fait perdre, le format du flux champ par champ.

`~ backend/src/modules/cart/cart.service.ts` (+ spec)
`~ backend/test/integration/creneau-reserve.int-spec.ts`
`~ backend/test/integration/stock-retenu.int-spec.ts`
`+ brain/audits/AUDIT_2026-11-10_codex-multi-lieux-charge.md`
`+ brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md`

---

## [1.7.4] — 2026-11-09 — Mises à jour à distance, et l'audit charge / lien Flaix

**Les mises à jour à distance (EAS Update)** — décision de Rémi : un écran,
un design, un texte partent avec `eas update` et arrivent au lancement
suivant, sans passer par les stores. `expo-updates ~57.0.27`, un canal par
profil (`beta` et `production` → « production »). `runtimeVersion` = la
**version de l'app**, pas une empreinte calculée (poste Windows sous OneDrive
contre machines d'EAS : une empreinte peut différer pour un retour à la
ligne). Règle écrite dans `app.config.js` : **tout changement natif → monter
la version avant la build**. Première build qui le porte : la **41**.

**L'audit chirurgical** (`brain/audits/AUDIT_2026-11-09_chirurgical-charge-flaix.md`),
sur les trois priorités de Rémi :

- **Lien Flaix** — la page de commande intégrée refusait net toute navigation
  hors de Flaix : un paiement redirigé vers son prestataire, ou un champ de
  carte hébergé chez lui (iPhone), aurait été bloqué **sans un mot**.
  Désormais : Flaix toujours, le reste en **HTTPS seulement**, et un
  **bandeau « Paiement sur <domaine> »** dès qu'on a quitté Flaix
  (`lib/navigation-flaix.ts`, 5 tests).
- **Des milliers en simultané** — la découverte relisait tous les lieux et
  leurs matchs à chaque requête (~45 req/s par instance). La lecture brute est
  désormais gardée **15 s**, les requêtes simultanées **attendent la même
  lecture**, et la personnalisation est refaite à chaque requête sur une
  **copie** (`common/helpers/cache-court.ts` ; test : trois clients successifs,
  chacun reçoit SON identité). `CACHE_LIEUX_MS` règle ou éteint (`0`).
  Coupe-circuit par IP relevé à **60 000/min** (3 à 4 requêtes par ouverture,
  pas 1). `GET /orders` borné aux **50 plus récentes**. **Délai de 15 s** sur
  les lectures de l'app — jamais sur une écriture. « À ne pas manquer » n'est
  plus appelé sans favori.
- Favoris : un cœur touché pendant le premier chargement n'est plus écrasé.

Serveur 1 080 tests, app 130 tests, types et lint verts. **Non mesuré** :
l'effet du cache au banc de charge (il refuse la production par
construction) — à refaire sur une base de test.

`+ backend/src/common/helpers/cache-court.ts` (+ spec)
`~ backend/src/modules/venues/public-venues.controller.ts` (+ spec)
`~ backend/src/modules/events/public-events.controller.ts`
`~ backend/src/modules/orders/orders.controller.ts`
`~ backend/src/common/securite/limitation.ts` (+ spec)
`~ backend/test/integration/statut-organisation.int-spec.ts`
`+ apps/mobile/src/lib/navigation-flaix.ts` (+ test) `+ src/lib/api/delai-lecture.ts` (+ test)
`~ apps/mobile/src/components/relais-flaix.native.tsx` `~ src/lib/api/mobile-api.ts`
`~ apps/mobile/src/screens/venue-discovery.screen.tsx`
`~ apps/mobile/app.config.js` `~ apps/mobile/eas.json` `~ apps/mobile/package.json`

---

## [1.7.3] — 2026-11-09 — Le ticket d'après la maquette, et une icône enfin nette

**« Mes commandes » reprend la maquette de Rémi.** Fond de page orange ; le
ticket a un en-tête orange foncé (la buvette en blanc, le **numéro en orange
sur une bulle blanche** — la maquette le met en blanc, mais il avait été
demandé « plus visible, en orange », et de l'orange sur l'en-tête ne se
lirait pas) ; l'état et le prix **à cheval** sur la jonction ; deux colonnes
**Retrait | Date** ; un pointillé entre de **grandes encoches** (34 px) ;
des encoches en demi-cercle **en haut et en bas** ; les boutons empilés
**« Voir le reçu »** violet plein et **« Noter ma commande »** orange clair.
Pas de photo de stade ni d'icône de gobelet : Rémi a préféré rester simple.

**Deux défauts de l'audit corrigés** : « Noter » ne s'affiche plus que sur
une commande RÉCUPÉRÉE (le serveur refusait les annulées avec un message
faux) ; la pastille « Récupérées » ne montre plus les annulées.

**L'icône redessinée en vectoriel** : l'ancienne, tirée d'une image, avait
2 540 teintes d'orange (14 pixels seulement en `#FD4000`) et des bords
irréguliers. La nouvelle est tracée depuis le masque de 1254 px du logo
officiel : aplat **exactement `#FD4000`**, bords nets, cadrage identique au
pixel. Les sources vectorielles sont dans `logo/`.

Vérifié à l'écran (export web, faux serveur, cinq commandes). Visible sur
téléphone à la prochaine build.

`~ apps/mobile/src/screens/order-history.screen.tsx`
`~ apps/mobile/assets/logo-mark-orange.png`
`+ logo/marque-breakeat-vectorielle.svg` `+ logo/icone-1024-vectorielle.svg`

---

## [1.7.2] — 2026-11-09 — La CI remise au vert, Android débloqué côté clé, et un audit

**La CI était rouge depuis le 06/11** et personne ne la lisait — moi le
premier. Deux causes, corrigées (`acf6187`) :

- un test de l'app mobile (`libelle-evenement.test.ts`) fabriquait 07:30 UTC
  et attendait « 08:30 » : vrai à Paris seulement, faux sur la CI qui tourne
  en UTC. La date est construite à l'heure locale ; vérifié en `TZ=UTC` ;
- un test d'intégration (`rapport-flaix.int-spec.ts`) attendait `/ENDED/`
  dans un message traduit le jour même en « Cet événement est terminé ».

Depuis, les sept jobs sont verts sur `main` et sur la branche Expo.

**Google Play** (`990a4b8`) : les canaux étaient inversés — `beta` partait
en test OUVERT (public). Désormais `beta` → test interne, `production` →
production en **brouillon** (rien ne se publie sans un clic).

**La clé d'importation Android** : Google Play attendait `B4:0E…` (clé de
l'éditeur précédent, introuvable), EAS signe avec `F8:C8…` (créée par
BreakEat le 21/08/2026). Certificat public extrait du keystore EAS sans son
mot de passe (`keytool -exportcert`), réinitialisation demandée par Rémi le
09/11, client OAuth « import » passé sur `F8:C8…`. Les copies téléchargées
du keystore et de ses mots de passe ont été supprimées du poste.

**La mise à jour Expo 57.0.32** (branche `maj/expo-57-0-32`, demande de
fusion #4) : CI verte — l'**export web passe sous Linux**, l'échec sur le
poste venait donc de la machine — et **build iOS 39 compilée**, envoyée sur
TestFlight ; **build Android `c9d56be3` compilée** elle aussi. Fusionnée dans `main`
(`b15a626`, demande de fusion #4).

**Audit des modifications du 03 au 09/11**
(`brain/audits/AUDIT_2026-11-09_dernieres-modifications.md`) : dépôt GitHub
PUBLIC (aucun secret trouvé dans l'historique) ; « Noter » proposé sur une
commande annulée, défaut antérieur au ticket ; pastille « Récupérées » qui
montre les annulées ; et cinq points mineurs.

**Le fichier Word des phases** : `GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx`,
généré depuis les documents du dépôt par `generer-phases-docx.js` — toutes les
phases (0 → 73), toutes les versions, et la méthode pour remonter à la cause
d'un bug.

`~ apps/mobile/eas.json` `~ apps/mobile/src/lib/__tests__/libelle-evenement.test.ts`
`~ backend/test/integration/rapport-flaix.int-spec.ts`
`+ brain/audits/AUDIT_2026-11-09_dernieres-modifications.md`
`+ GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx` `+ GUIDE_DEVELOPPEMENT/generer-phases-docx.js`

---

## [1.7.1] — 2026-11-09 — Build 38, la mise à jour Expo sur une branche, Android préparé

**Build iOS 38** (`2d21debb`, commit `258bd14`) : **elle compile**, et c'était
la première compilation du Swift du décompte. Envoyée sur TestFlight.

**Rattrapage des correctifs Expo 57 — sur la branche `maj/expo-57-0-32`,
pas sur `main`.** Onze paquets (expo 57.0.16 → 57.0.32, react-native
0.86.2 → 0.86.3…). Deux constats :

- **Une dépendance cachée aurait cassé la build** : `@bacons/apple-targets`
  (l'extension Live Activity) fait `require('@expo/image-utils')` sans le
  déclarer. pnpm le remontait par chance ; plus avec 57.0.32 — `expo config`
  échouait. Déclaré dans `packageExtensions` (`^0.8.15`), comme `@expo/plist`
  avant lui.
- **L'export web échoue sur le poste de développement**, et la cause n'est
  pas tranchée : dans le dossier OneDrive, `@react-navigation/native`
  « introuvable » ; dans une copie propre hors OneDrive, un fichier Babel
  illisible, le magasin pnpm local renvoyant lui-même `UNKNOWN: stat` et
  `unable to open database file`. Avec les anciennes versions, l'export
  passe. **À valider sur la CI (Linux) puis par une build EAS** avant de
  fusionner. `main` reste sur les versions éprouvées.

**Android, ce que le code pouvait faire seul :**

- **Une fuite évitée** : `eas.json` attend la clé Google Play sous le nom
  `google-play-service-account.json`, que la règle `service-account*.json`
  du `.gitignore` ne couvrait pas (il ne commence pas par « service-account »).
  Le premier `git add .` l'aurait publiée. Règle élargie à
  `*service-account*.json`.
- **Le fichier Firebase est branché** : `android.googleServicesFile` lit la
  variable EAS de type fichier `GOOGLE_SERVICES_JSON` (ou un
  `google-services.json` local) ; absent, rien n'est déclaré, pour ne pas
  casser la génération du projet natif.

`~ .gitignore` `~ apps/mobile/app.config.js`

---

## [1.7.0] — 2026-11-09 — Un décompte dans la Live Activity, et un aperçu pour la voir

**Le décompte.** Tant que la commande est attendue (reçue, en préparation,
en retard annoncé), la Live Activity affiche le temps restant avant le
retrait — à droite sur l'écran verrouillé (« avant retrait »), dans la
pastille du haut de l'écran, et dans la vue développée (« restant »). C'est
**iOS qui fait tourner le chrono**, seconde par seconde, sans qu'aucune mise à
jour ne soit envoyée.

- **La cible** : l'heure estimée quand elle existe, sinon le début du créneau.
  Pas de décompte une fois prête, terminée, ou avec un produit manquant.
  Une commande « dès que possible » (créneau immédiat) n'a pas d'heure, donc
  pas de décompte.
- **À zéro**, le chrono ne reste pas figé sur « 0:00 » : le serveur place la
  date de péremption de l'activité PILE à la fin du décompte
  (`live-activity/peremption.ts`, au lieu d'« une heure » pour tout le
  monde), iOS redessine l'activité, et le widget affiche l'heure de retrait.
  Le module natif fait de même au démarrage. La même règle est écrite deux
  fois — `cibleDuDecompte` (serveur) et `countdownTarget` (Swift) — et
  chacune renvoie à l'autre.
- **« BREAK EAT » devient « BREAKEAT »** sur l'écran verrouillé.

**L'aperçu, réservé au super admin.** Une Live Activity ne démarre que pour
une commande BreakEat ; les trois lieux en production passent par Flaix. Il
n'y avait donc aucun moyen de la voir sans lieu de test et vrai paiement.
Profil → « Outils super admin » (iPhone seulement) → « Aperçu de la Live
Activity » : une commande inventée (N° 1045, Buvette Sud, retrait dans
3 minutes). Elle n'écrit rien et ne parle pas au serveur ; son jeton push
n'est pas transmis (préfixe `apercu-`). Le rôle est lu dans le jeton de
connexion (`role-jeton.ts`) — un choix d'affichage, pas une autorisation.

⚠️ **Le Swift n'a pas été compilé** : aucune chaîne Swift sur la machine de
développement. La prochaine build EAS est la première vérification.

Serveur : 11 tests sur la péremption, 67 sur le module. App : 4 tests sur la
lecture du rôle, 120 tests mobiles ; types et lint verts.

`+ backend/src/modules/live-activity/peremption.ts` (+ spec)
`~ backend/src/modules/live-activity/live-activity.service.ts`
`~ apps/mobile/targets/live-activity/BreakEatOrderAttributes.swift`
`~ apps/mobile/targets/live-activity/BreakEatLiveActivity.swift`
`~ apps/mobile/modules/live-activity/ios/LiveActivityModule.swift`
`+ apps/mobile/src/lib/role-jeton.ts` (+ test), `+ src/lib/apercu-live-activity.ts`
`~ apps/mobile/src/lib/live-activity-tracking.ts`, `~ src/screens/profile.screen.tsx`

---

## [1.6.2] — 2026-11-09 — Les notifications rangées par date

**L'écran Notifications était une liste à plat** : pour savoir si une annonce
datait de ce soir ou du mois dernier, il fallait lire chaque date. Il est
maintenant rangé en quatre sections — **Aujourd'hui, Hier, Cette semaine, Plus
ancien** — et une section vide n'est pas affichée.

- **L'heure sous chaque carte ne répète pas la section** : « Il y a 3 min »
  dans l'heure, puis l'heure seule (« 14:14 ») aujourd'hui et hier, le jour
  (« lun. 11:23 ») dans la semaine, la date au-delà (« 30 sept., 11:23 »),
  l'année seulement si elle change.
- **« Cette semaine » est la semaine du calendrier, lundi compris.** Le lundi,
  une annonce du samedi passe dans « Plus ancien » : c'est exact.
- **L'heure locale du téléphone** décide de « aujourd'hui », pas le serveur ;
  « hier » se calcule en jours du calendrier, pas en 24 heures (le jour du
  changement d'heure en dure 25).
- Jours et mois écrits dans le code plutôt que demandés à `Intl` : tous les
  moteurs JavaScript des téléphones n'embarquent pas le français.
- Le titre de section reprend celui de « Mes commandes ».

**Écarté par Rémi :** les filtres Toutes / Commandes / Promos. Ils auraient
demandé d'enregistrer côté serveur les messages de commande, qui ne sont
aujourd'hui envoyés qu'en notification.

Vérifié à l'écran (export web, faux serveur). 16 tests sur la fonction de
classement (2 échouent si la semaine commence le dimanche), 116 tests mobiles
au total. **Demande une nouvelle build iOS.**

`+ apps/mobile/src/lib/notifications-par-date.ts`
`+ apps/mobile/src/lib/__tests__/notifications-par-date.test.ts`
`~ apps/mobile/src/screens/notifications.screen.tsx`
`~ brain/ROADMAP.md` — index des phases 24 → 73 et des versions 1.2 → 1.6

---

## [1.6.1] — 2026-11-09 — Un événement se renomme

**Le serveur acceptait un nouveau nom, l'admin ne le proposait nulle part.**
Un « test » oublié ou une faute de frappe restait affiché dans l'app, sur le
ticket et sur le reçu. La fiche d'un événement a maintenant un bouton
**Renommer** à côté du titre : le titre devient un champ, Entrée enregistre,
Échap annule.

- **Le nom est nettoyé côté serveur** (création et modification) : espaces
  retirés avant de mesurer la longueur. Sans ça, « ␣␣ » passait le minimum de
  2 caractères et l'app affichait un match sans titre.
- **Les refus sont en français** : longueur minimale, maximale (150), et la
  garde « événement terminé / annulé », qui disait encore
  « Cannot modify an event with status ENDED ».
- **Match terminé ou annulé** : le bouton reste visible mais grisé, avec la
  raison au survol — un bouton qui disparaît laisse croire que la fonction
  n'existe pas. Le serveur le refuse de toute façon.
- Après l'enregistrement, seul le nom est repris de la réponse : le `PATCH`
  ne rend ni groupes ni fournisseurs, et la reprendre en bloc aurait vidé
  leurs cartes.

Vérifié à l'écran sur faux serveur : nom vide refusé sans envoi, « ␣␣Marseille
vs RC Lens␣␣ » enregistré nettoyé en un seul `PATCH`, titre mis à jour,
bouton grisé sur un match terminé. 4 tests du DTO derrière le vrai pipe de
validation (2 échouent si l'on retire le nettoyage), 54 tests du module.

`+ backend/src/modules/events/dto/update-event.dto.spec.ts`
`~ backend/src/modules/events/dto/update-event.dto.ts`
`~ backend/src/modules/events/dto/create-event.dto.ts`
`~ backend/src/modules/events/events.service.ts`
`~ apps/admin/src/app/(admin)/events/[id]/page.tsx`

---

## [1.6.0] — 2026-11-06 — Le ticket, « À ne pas manquer », et la fiche d'un match Flaix

**« Mes commandes » devient une pile de tickets** (05/11). Blanc sur fond
gris clair — blanc sur blanc, les encoches ne se voyaient pas. Le numéro
(4 chiffres chez Flaix, ex. 1045) est en orange et c'est le sujet du ticket.
La barre de progression reste. « Y aller » passe en premier seulement si le
plan du lieu est activé, et devient « Noter » une fois la commande récupérée.
Le ticket entier ouvre le suivi. Trois pastilles (Toutes · En cours ·
Récupérées) filtrent, les sections « En cours / Terminées » rangent : elles
n'apparaissent que si les deux groupes existent.

**« À venir » devient « À ne pas manquer »** (06/11), alimenté par les lieux
**favoris** : `par lieu = max(1, 4 − lieux qui ont un événement)`, tri par
date, plafond 6, pas de remplissage. Une seule requête,
`GET /public/events/a-venir?venueIds=…`, déclarée **avant** `@Get(':eventId')`.
Les favoris sont enfin gardés sur l'appareil (`break_eat_favoris`). Le titre
porte nom et adversaire quand les deux disent quelque chose.

**Les courriels signent « BreakEat »** (06/11) : expéditeur, objets et
signatures étaient restés en deux mots. La réinitialisation du mot de passe
reste masquée tant que `MAIL_PROVIDER` n'est pas posé sur Railway.

**La fiche d'un événement sur un lieu Flaix** (06/11). Trois défauts signalés
par Rémi :

- **Un match déjà créé ne pouvait pas recevoir son lien Flaix ni son blason**
  depuis sa fiche : ces champs ne vivaient que dans la liste, et seulement pour
  les matchs à venir. La fiche porte maintenant « Commande Flaix et affichage »
  — le **même** composant `LiensCommandeFlaix`, en `portee="evenement"`, qui
  montre l'événement tel qu'il est, même terminé ou annulé.
- **Sur un lieu Flaix, la fiche ne propose plus aucune configuration Break
  Eat** : statistiques (elles y valent zéro), fournisseurs, produits, points de
  retrait, créneaux, QR, branding, poste opérateur. Un bandeau dit où ils sont
  passés — dans Flaix. Le drapeau est lu sur le **lieu** (`flaixEnabled`) ;
  tant qu'il n'est pas chargé, la fiche reste complète. Un lieu Break Eat garde
  ses onze cartes.
- **« endAt must be after startAt »** s'affichait tel quel à la création.
  Le serveur rend désormais une phrase française (avec l'astuce du lendemain
  pour un match qui finit après minuit), et le formulaire la donne **avant**
  d'envoyer quoi que ce soit.

Vérifié à l'écran sur un faux serveur local : la fiche Flaix courte et
préremplie, la fiche Break Eat intacte, le message français sans requête
envoyée. Types et lint admin verts, 50 tests du module événements.

`~ apps/admin/src/app/(admin)/events/[id]/page.tsx`
`~ apps/admin/src/app/(admin)/events/page.tsx`
`~ apps/admin/src/components/liens-commande-flaix.tsx`
`~ backend/src/modules/events/events.service.ts`

---

## [1.5.0] — 2026-11-03 — Google de bout en bout, et Android qui compile enfin

**La connexion Google existe, du jeton jusqu'à la build.** Le serveur savait
déjà vérifier un jeton Google exactement comme un jeton Apple — signature
contre les clés publiques, émetteur, **destinataire**, date. Il manquait tout
le côté app : pas de bouton, pas de dépendance.

Posé : le SDK natif (`@react-native-google-signin` 17), un bouton au « G »
officiel dessiné en SVG, et le garde-fou habituel — **un bouton visible est un
bouton qui marche**, ici garanti par trois verrous. Le troisième n'est pas de
la prudence gratuite : Expo sérialise une valeur `null` de la configuration en
`{}`, qui est **vrai** en JavaScript. Un simple test de vérité laisserait
passer un objet vide, le bouton s'afficherait, et la feuille échouerait.

**Pas `expo-auth-session`** : il repasserait par un navigateur système et un
rebond `breakeat://`, exactement le parcours qu'on a *quitté* pour le paiement
Stripe. Le coût est réel et assumé — c'est un module natif, donc aucune build
antérieure ne le porte.

**Rien sur le web**, et ce n'est pas un oubli : le SDK natif n'a pas
d'implémentation navigateur, et l'importer casserait le paquet web. Vérifié
que le bundle web construit n'en contient aucune trace.

**Trois valeurs, trois rôles, et c'est là que tout se mélange :**

| Variable | Ce qu'elle fait |
|---|---|
| `GOOGLE_WEB_CLIENT_ID` | fait rendre un jeton d'**identité**, même sur iPhone. Son nom trompe : il ne sert pas au web |
| `GOOGLE_IOS_CLIENT_ID` | nécessaire parce qu'on n'utilise **pas** Firebase |
| `GOOGLE_IOS_URL_SCHEME` | le même identifiant iOS à l'envers — il va dans le **greffon**, pas dans `extra` |

Posées dans `eas.json` en clair et versionnées : un identifiant client OAuth
**n'est pas un secret**, il est embarqué dans le binaire. Et **seulement** sur
`beta` et `production` : `preview` et `development` construisent avec
`.preview` et `.dev`, or un client OAuth iOS est lié à **un seul** identifiant
de paquet.

**iOS 1.1.0 build 36 est sur TestFlight**, et la connexion Google y a été
essayée sur un vrai téléphone. La première tentative de build avait échoué sans
toucher au code : Apple avait publié un nouveau contrat de licence et **gelait
le compte** (403, *« your team's Account Holder must agree »*).

---

**Android compile — neuvième tentative, après huit échecs.**

`expo-store-review` était en **58.0.2** quand tout le projet est en SDK **57**.
Son `expo-module.config.json` déclarait une publication Maven au format du SDK
58, sans le champ `version` que le greffon Gradle de SDK 57 exige. La
compilation mourait à l'évaluation des réglages, **avant la première ligne
compilée**.

Gradle le disait en toutes lettres. On cherchait une classe fantôme : ce dépôt
affirmait depuis deux semaines que « l'autolinking génère un import vers
`expo.core.ExpoModulesPackage`, cause non expliquée ». Cette classe n'apparaît
nulle part — vérifié en rejouant l'autolinking hors ligne.

**iOS ne pouvait pas le révéler** : une publication Maven est une notion
Android. D'où onze builds iOS réussies pendant que huit Android tombaient, avec
le même arbre de dépendances.

Corrigé en une ligne, et **vérifié sans construire** : relire la sortie de
`expo-modules-autolinking resolve -p android` coûte dix secondes contre une
heure d'essai sur EAS.

---

**Deux « corrections » d'avant-hier n'en étaient pas.**

**L'icône.** Le 31/10, « le même dessin, à la bonne résolution » : faux. Le
fichier de 1024 fourni était **lui-même un agrandissement** — un aller-retour
1024→480→1024 ne le changeait que de 0,42 sur 255. La vraie source dormait dans
le dépôt : `logo/…(4).svg` porte un PNG de 1254×1254 incrusté, orange sur
**noir**, avec le mot « BREAKEAT » sous la marque. Masque par le canal
**rouge** (la luminosité, essayée d'abord, donnait un orange délavé à 70 %
d'opacité), découpe de la marque seule, réduction à 1024.

**Les blasons.** Passer de 0,72 à 0,94 du cercle n'avait presque rien changé,
parce que **le défaut n'était pas dans notre code**. Mesuré sur les adresses
réellement en production : le logo du PSG occupe **54 %** de son fichier,
Beşiktaş 53 %, dans des images de 3840×2160. `contain` respectait fidèlement
cette marge. `cover` rogne ce qui dépasse — et ici, ce qui dépasse *est* la
marge : aucun des trois n'est entamé, tous passent de ~55 % à plus de 85 %.

> **La leçon commune** : une retouche qui ne change rien à l'écran dit que la
> cause est ailleurs. Deux fois, un paramètre a été réglé au lieu de mesurer la
> donnée qui entrait.

---

**Et deux retouches de parcours.** « Payé » et « Acceptée » n'en font plus
qu'une — du point de vue du client c'est le même moment, et la distinction
occupait une étape sur quatre sans appeler le moindre geste. Repli par une
**table** et non par une suppression : sans elle, `STEPS.indexOf('ACCEPTED')`
rendrait -1 et la barre de progression **reviendrait en arrière**.

Le **numéro de commande** dit son nom et passe en grand — suivi, historique,
reçu. C'est le seul chiffre que le client aura à donner, au comptoir, à voix
haute, dans le bruit.

```
+ apps/mobile/src/lib/connexion-google.ts           ← version navigateur (absente, et c'est écrit)
+ apps/mobile/src/lib/connexion-google.native.ts    ← le SDK natif
+ apps/mobile/src/components/logo-google.tsx        ← le « G » officiel, en SVG
~ apps/mobile/src/screens/login.screen.tsx          ← le bouton, Apple au-dessus (règle 4.8)
~ apps/mobile/app.config.js, eas.json               ← greffon + `extra`, profils beta/production
~ apps/mobile/package.json                          ← expo-store-review 58.0.2 → ~57.0.3
~ apps/mobile/assets/logo-mark-orange.png           ← reconstruite depuis le 1254 du SVG
~ apps/mobile/src/screens/saison.screen.tsx         ← blasons en `cover`
~ apps/mobile/src/screens/order-tracking.screen.tsx ← 4 étapes, numéro en 44 pt
~ apps/mobile/src/screens/order-history.screen.tsx  ← « Commande n° 5 »
~ backend/src/modules/orders/recu.service.ts        ← encadré du numéro (+ 2 tests réécrits)
~ backend/.env.example                              ← GOOGLE_CLIENT_IDS documenté
```

---

## [1.4.0] — 2026-11-01 — Le calendrier prend forme, et le nom entre dans l'app

**Le mécanisme des interrupteurs n'avait aucune poignée.** `apiSetFeatureFlag`
vivait dans le client d'API avec **zéro appelant**. Pour couper « Partager
l'addition » sur un club un samedi soir — la fonction qui **rembourse de
l'argent déjà encaissé** — il fallait appeler l'API en ligne de commande ou
écrire du SQL.

L'écran est livré sous **Système → Interrupteurs**, et il est construit à
l'envers d'un formulaire :

- les clés viennent d'une **liste** (`lib/interrupteurs.ts`), jamais du
  clavier : une faute de frappe crée une ligne que personne ne lira ;
- une section à part montre **les lignes posées en base que personne ne lit** ;
- et l'écran **ne recalcule rien** — il demande l'état à l'adresse que
  l'application interroge elle-même.

**Surtout pas `/feature-flags/resolve`.** Il rend `false` quand aucune ligne
n'existe, alors que sans ligne c'est la **variable d'environnement** qui
décide : l'écran aurait affiché « inactif » pour une fonction qui marche. D'où
le bandeau permanent « aucun réglage posé n'est pas éteint », et la distinction
**Retirer / Couper** répétée jusque dans la confirmation.

**Le calendrier de la saison, quatre retouches.** Le blason passe de 0,72 à
0,94 du cercle — 0,72 était 1/√2, le plus grand *carré* qui tienne dans un
rond : mathématiquement prudent, visuellement timide. « Commande ouverte » quitte
le bandeau orange : répéter l'état *normal* occupait la ligne la plus lue pour
une information que personne ne cherche. Le mois passe en noir avec sa
majuscule. L'heure s'écrit `08:00` et non « 8 h » — on hésite une demi-seconde
entre le matin et le soir, et le zéro de tête lève le doute.

**Un concert n'a pas de blason, il a un flyer.** Le calendrier ne savait
dessiner qu'un rond de 48 pixels. Une affiche est un portrait 2:3 dont tout le
propos vit dans la hauteur ; glissée dans le rond, il n'en reste que le centre.
`Event.posterUrl` rejoint `opponentLogoUrl` — **un troisième champ, pas un
réemploi** : le code doit *savoir* laquelle des deux images il tient, pas la
deviner à l'extension du fichier ou aux proportions, deux indices qui se
trompent. Quand les deux sont remplis, **l'affiche gagne** : elle a été posée
pour cet événement-là. Dans le ruban elle prend exactement la hauteur du blason
(chaque case pose sa date sous son image, une rangée désalignée se voit) ; dans
la carte elle passe à 88 × 132 en `contain`, rien n'est rogné.

**La validation des deux adresses ne vit plus qu'à un endroit**
(`image-distante.ts`) : https obligatoire — iOS refuse le http simple et
l'image ne s'afficherait sur **aucun** iPhone — et pas d'identifiants dans
l'adresse, qui partiraient dans la réponse publique. Les recopier aurait créé
deux exemplaires d'une règle de sécurité.

**Le nom.** « BREAK EAT » devient **BreakEat** partout où le client le lit, et
l'icône passe de 480 × 480 à 1024 : elle était *agrandie* à la construction,
donc floue sur la fiche App Store et sur tous les iPhone récents. Le renommage
s'était arrêté à la porte — huit endroits restaient, dont l'écran de connexion,
la feuille de paiement Stripe, et surtout **« Ouvre Réglages › Break Eat ›
Notifications »**, une ligne qui n'existe plus dans iOS depuis le renommage :
on envoyait chercher un nom introuvable. Le nom **légal** ne bouge pas — les
textes disent « BREAK EAT APP », c'est la dénomination de la SAS.

**La politique de confidentialité dit enfin ce que le code fait** : la preuve
des CGU conservée, la finalité du code de réinitialisation et sa durée, et
**Flaix nommé** comme logiciel de la même société, donc même responsable de
traitement. Les quatre textes sont exportés dans `documents-legaux/` par un
script qui **lit la source** : retaper le texte à côté ferait diverger la page
web et l'application au premier changement.

**Mesures de capacité, prises sur le code du jour.** L'inscription coûte 107 ms
par hachage et **sature à 16,5/s par instance quelle que soit la concurrence**
(4 fils libuv, 296 Mo de pointe). La commande tient **134/s répartie sur 30
lieux** contre 44/s sur un seul comptoir, soit **3,08× : les lieux ne se gênent
pas**, le verrou est bien par produit et par point de retrait.

```
+ apps/admin/src/app/(admin)/interrupteurs/page.tsx     ← Système → Interrupteurs
+ apps/admin/src/lib/interrupteurs.ts                   ← le catalogue, et la sonde
+ backend/src/modules/events/image-distante.ts          (+ son spec, 6 cas)
+ backend/prisma/migrations/20261101_affiche_evenement/ ← events.poster_url
+ documents-legaux/*.txt                                ← exportés de la source
+ apps/mobile/scripts/exporter-legal.py                 ← lit textes-legaux.ts
~ apps/mobile/src/screens/saison.screen.tsx             ← Vignette : 3 formes
~ apps/mobile/src/lib/calendrier-saison.ts              ← mois capitalisé à la source
~ apps/admin/src/components/liens-commande-flaix.tsx    ← le champ affiche
~ backend/src/common/helpers/saison-du-lieu.ts          ← posterUrl traverse
~ backend/src/modules/events/adversaire.ts              ← délègue la règle
~ apps/mobile/app.config.js, assets/logo-mark-orange.png ← BreakEat, 1024×1024
~ apps/mobile/src/lib/textes-legaux.ts                  ← Flaix, CGU, code de reprise
~ apps/mobile/src/screens/{login,profile,aide,checkout,…} ← le nom, et la version lue
```

---

## [1.3.0] — 2026-10-31 — L'audit V3, et cinq défauts d'argent (puis cinq P2)

**L'interrupteur global ne pouvait pas être posé du tout** — pire que ce que
l'audit signalait. Les services écrivaient par `upsert` sur une clé composée
avec `(scopeId ?? null) as string` : le cast fait taire TypeScript, Prisma
valide au *runtime* et refuse. `app.split.enabled`, l'interrupteur qui coupe
l'ardoise, rendait un **500**. Aucun test ne pouvait le voir : les deux suites
doublent `upsert` par un `jest.fn()` qui accepte tout. Et l'unicité n'était
garantie par rien — deux `NULL` sont **distincts** dans un index unique
PostgreSQL ; index partiel ajouté.

**Deux bières devenaient quatre** si le paiement échouait une fois : l'écran
synchronisait le panier par des *ajouts*, et `POST /carts` réutilise le panier
déjà ouvert. `PUT /carts/:id/items` pose désormais le contenu **voulu**, en
quantités absolues.

**Deux clients payaient la même dernière bière** : le stock était contrôlé
avant Stripe, jamais **retenu**. Disponible = `quantity - reserved`, retenu au
paiement. *Mon premier correctif était faux et le test l'a attrapé* — je
comparais `reserved` lu **avant**, donc cinq clients retenaient sur un stock de
trois ; il faut comparer la colonne à elle-même, en SQL brut.

**Un créneau choisi disparaissait après l'encaissement** : la place était prise
en créant la commande, et un créneau rempli entre-temps laissait la commande
sans heure — le client l'apprenait au comptoir.

**Un visiteur partait chez Flaix avec les étiquettes en clair**
(`phone=[#Votre portable]`) : la substitution ne se faisait que pour un client
connecté, et le `#` d'une étiquette ouvre un **fragment** d'URL — tout ce qui
suit n'arrivait jamais chez Flaix.

> La règle commune aux trois retenues (stock, créneau, points) : on retient
> **avant** Stripe, où refuser ne coûte qu'un message ; et on **rend** sur tous
> les chemins d'échec, sinon une étagère annoncée vide serait pleine en fin de
> soirée.

**Puis les cinq P2 du même audit, le même jour.**

**« Mot de passe oublié » existe.** Le lien affichait « à venir » : un client
qui perdait son mot de passe perdait son compte. Un code à **six chiffres** par
courriel, pas un lien — un lien devrait rouvrir l'app depuis une messagerie,
donc des liens universels chez Apple et Google, ou une page web à héberger.
Code **haché** en base, quinze minutes, usage unique, cinq essais, et toutes
les sessions tombent à la reprise. **Aucune dépendance ajoutée** : Resend et
Brevo s'appellent par un seul `POST`. ⚠️ **Il manque la clé d'API et un domaine
d'expédition vérifié** — tant qu'ils manquent,
`/auth/password-reset/available` répond `false` et l'app **n'affiche pas** le
lien, plutôt que de promettre un courriel qui ne partira pas.

**Le téléphone est normalisé en E.164.** L'ancienne règle acceptait la
**ponctuation seule** — neuf tirets étaient un numéro valide — et l'écran
exigeait 9 caractères quand le serveur en demandait 7. « 06 12 34 56 78 »,
« +33 6 12 34 56 78 » et « 0033612345678 » donnaient trois valeurs en base : le
comptoir ne pouvait pas rapprocher un client de lui-même. Une seule fonction,
écrite **deux fois** (serveur et app) parce qu'un paquet partagé ajouterait un
lien que Metro doit résoudre — avec un test qui compare le **code** des deux
copies et tombe à la première divergence. **Pas d'unicité sur le numéro**, et
c'est un choix écrit : un foyer partage un fixe, et un champ non vérifié rendu
unique se retourne en arme.

**L'acceptation des CGU est conservée** : la case cochée ne quittait pas le
téléphone, alors que les CGU affirment la recueillir. On enregistre la
**version lue** et la date du **serveur** — une horloge de téléphone se règle à
la main — et une contrainte de la base interdit l'une sans l'autre. Nullable
pour les comptes antérieurs et pour Apple/Google : une preuve fabriquée serait
pire qu'une preuve absente.

**L'inscription concurrente rend un conflit** : `create` lit, calcule Argon2 —
plusieurs dizaines de millisecondes — puis insère ; deux requêtes franchissaient
la lecture ensemble et le `P2002` du perdant remontait en **500**. Le client
lisait « Erreur inconnue » pour une adresse déjà prise. Et l'app reconnaissait
le conflit **au texte** quand le serveur répond « Email already in use » : elle
lit le **code HTTP** désormais.

**Le flag par événement est résolu avec son contexte** : le serveur savait
résoudre événement > club > global, l'affichage ne lui passait rien. Un club
dont l'ardoise venait d'être activée voyait le serveur accepter pendant que le
bouton restait caché.

**Et `/ready` dit si Redis permet plus d'une instance** — l'information
n'existait qu'au journal de démarrage.

```
+ backend/src/modules/auth/password-reset.service.ts   (+ son spec)
+ backend/src/modules/courriel/courriel.service.ts     ← Resend/Brevo par fetch
+ backend/src/common/helpers/telephone.ts              (+ sa copie mobile, + le test de dérive)
+ backend/src/common/helpers/poser-portee.ts           ← la clé composée, sans cast
+ apps/mobile/src/screens/mot-de-passe-oublie.screen.tsx
+ backend/scripts/banc-de-charge/cout-inscription.js   ← 16,5/s par instance
+ backend/scripts/banc-de-charge/cout-commande.js      ← 3,08× sur 30 lieux
+ backend/prisma/migrations/20261031{,b,c,d,e}_*/      ← unicité, créneau, stock, CGU, reprise
~ backend/src/modules/users/users.service.ts           ← P2002 → 409, téléphone, CGU
~ backend/src/modules/cart/cart.controller.ts          ← PUT items, quantités absolues
~ backend/src/modules/orders/orders.service.ts         ← retenir avant Stripe, rendre après
~ backend/src/health/pret.controller.ts                ← Redis, et plusieurs instances
```

---

## [1.2.0] — 2026-10-30 — L'outbox, et la revérification Codex (phases 71-73)

**Rien ne doit se perdre pour l'opérateur.** Une commande payée, c'est deux
gestes : l'écrire en base, et prévenir l'écran de la buvette. Entre les deux,
un redémarrage ou une passerelle pas encore prête suffisait à ce que le
comptoir n'en sache jamais rien. La commande existait, encaissée, et personne
ne la préparait — le client attendait devant une buvette qui ignorait qu'il
avait commandé.

Chaque émission dépose désormais une ligne dans `realtime_outbox` **avant** de
partir, et un ouvrier rejoue à la minute tout ce qui n'est pas marqué livré.
L'ordre est toute la garantie : déposer *après* l'émission laisserait
exactement le trou qu'on ferme.

**Puis Codex a revérifié, et il avait raison sur trois points.**

**1. Le dépôt n'était pas dans la transaction.** Il subsistait quelques
millisecondes où la commande existait et l'annonce non. La transition de
statut prépare maintenant son annonce, la dépose avec `tx`, et publie après le
commit. La transaction passe de la forme tableau à la forme interactive — il
faut un client transactionnel à passer au dépôt.

**2. Deux instances rejouaient les mêmes lignes.** Chaque réplique exécute le
cron ; un simple `findMany` leur rendait à toutes la même file, et le comptoir
voyait la commande arriver deux fois. `FOR UPDATE SKIP LOCKED` règle cela dans
la base : chacune verrouille ce qu'elle prend, les autres sautent.

**3. Et le plus dangereux : 600 requêtes/minute par IP cassait les stades.**
Ce fichier affirmait que ce seuil « n'attrape qu'un script, jamais une foule ».
C'était faux. Dix mille supporters derrière le wifi d'un stade partagent UNE
adresse publique : à une requête chacun dans la même minute, six cents passent
et neuf mille quatre cents sont refusés — au coup d'envoi.

Le problème n'a pas de bon réglage : toute limite assez basse pour arrêter un
script est assez basse pour casser un lieu. Le compteur par IP devient donc un
**coupe-circuit** à 30 000/minute, réglable par `LIMITE_IP_PAR_MINUTE` sans
redéployer. Ce qui protège vraiment un compte reste le compteur par **adresse
e-mail**, qui se moque de l'IP.

**Deux défauts que ma propre mémoire des salons avait introduits :**

- une autorisation retirée ne prenait effet qu'à la reconnexion — un équipier
  écarté d'une buvette en voyait les commandes pendant des heures. Un passage
  à la minute fait désormais **sortir** la socket ;
- la borne des 30 salons ne tenait pas sous la rafale : quarante demandes
  simultanées lisaient toutes une taille inférieure à trente. La place se
  réserve avant l'attente — et une réservation n'est pas une autorisation.

**Avant cela : `/ready`**, qui répond à la question que personne ne pouvait
poser. `/health` dit « je réponds » ; `/ready` vérifie la base par une vraie
requête et **nomme les migrations restées en échec** — l'état `P3009` qui a
coûté deux jours en octobre. Il n'est l'objet d'aucune surveillance
automatique, et c'est délibéré : Railway continue d'interroger `/health`, sinon
un hoquet de base ferait tuer un conteneur qui vend très bien.

```
+ backend/prisma/migrations/20261027_outbox_temps_reel/   ← realtime_outbox
+ backend/src/modules/realtime/outbox.service.ts          (+ son spec, 12 cas)
+ backend/src/health/pret.controller.ts                   (+ son spec, 5 cas)
+ backend/src/common/securite/limitation-redis.spec.ts    ← la panne Redis
~ backend/src/modules/realtime/realtime.service.ts        ← préparer/déposer/publier
~ backend/src/modules/realtime/realtime.gateway.ts        ← révocation, borne atomique
~ backend/src/modules/orders/orders.service.ts            ← dépôt DANS la transaction
~ backend/src/common/securite/limitation.ts               ← coupe-circuit réglable
~ backend/src/common/securite/limitation-redis.ts         ← repli mémoire en panne
~ backend/src/modules/order-splits/order-splits.service.ts ← l'ardoise par club
~ docker-compose.yml, docker-compose.prod.yml             ← postgres 18
~ apps/{admin,backoffice,operator}/next.config.ts         ← build Vercel sans API = refus
```

---

## [1.1.0] — 2026-10-26 — Le calendrier de la saison (phase 70)

**Toucher un lieu menait DIRECTEMENT chez Flaix.** On quittait Break Eat sans
savoir contre qui on jouait, ni même qu'un match avait lieu. Et un lieu dont la
commande ouvrait plus tard n'avait qu'une alerte « pas encore ouvert » à offrir,
sans dire ce qui venait : un écran qui se tait fait partir le client.

Entre les deux s'intercale désormais **la saison du lieu** : un ruban de blasons,
un par match à domicile, groupés par mois — le blason de l'adversaire à la place
du numéro du jour. Le match touché s'écrit en entier dans la carte du bas, avec
son nom, son heure et le bouton.

**Une seule vue, pas deux.** Le choix grille/liste a été écarté après mesure :
une case fait soixante pixels, le nom de l'adversaire n'y tient pas ; élargie,
la case devient une ligne, et une suite de lignes est une liste. Les deux idées
menaient au même objet — un seul composant à tenir.

**La commande part d'UN SEUL endroit** : le bouton de cette carte. Toucher un
blason ne fait que choisir. Tout ce qui décidait du chemin — le lien Flaix du
jour, l'identité à glisser dedans, l'événement actif — a QUITTÉ l'écran des
lieux pour vivre là. Rien n'est écrit deux fois : c'est la divergence du 10/10
qu'on évite, quand un lieu s'annonçait « Ouvert » et refusait au doigt.

**Ce qui ouvre, c'est LA COMMANDE — pas les buvettes.** Trois moments distincts,
et Break Eat n'en possède qu'un : le lien existe (collé 3 à 6 jours avant), la
commande ouvre (`Venue.ordersOpenAt`, réglé une fois par LIEU), les créneaux de
retrait ouvrent (chez Flaix). L'app n'annonce jamais le troisième : il peut
changer sans qu'elle l'apprenne. Le vocabulaire est fixé dans
`brain/CALENDRIER_SAISON.md` et tenu par `lib/calendrier-saison.ts`.

**L'adversaire se saisit avec le lien**, sur la même ligne du back-office : le
club ouvre sa saison et renseigne chaque rencontre d'un geste. Deux champs neufs
sur `Event` — et pas `logoUrl`, qui est le *branding* de l'événement et retombe
sur le logo du CLUB : le détourner ferait porter au club le blason de son rival.

**Trois défauts trouvés en regardant l'écran tourner**, pas en relisant le code :

- `initialesAdversaire('ASM - Racing')` rendait **« A-R »** : le tiret comptait
  comme un mot, et c'est la forme de TOUS les noms d'événements du dépôt ;
- un nom de lieu long poussait la rangée du bandeau plus large que l'écran sur
  react-native-web — bandeau tronqué, page de travers. `minWidth: 0` ;
- « Match terminé » s'affichait en orange, la couleur qui annonce ce qui VA
  arriver. Il attirait l'œil vers la seule ligne où il n'y a rien à faire.

**Un effacement silencieux corrigé au passage** : une ligne de `liens-commande`
qui omettait `url` VIDAIT le lien du match. Un club venu corriger un blason
aurait perdu sa commande du samedi, sans un mot. Champ absent = on ne touche pas.

```
+ backend/prisma/migrations/20261026_adversaire_du_match/   ← opponent_name, opponent_logo_url
+ backend/src/common/helpers/saison-du-lieu.ts              (+ son spec, 14 cas)
+ backend/src/modules/events/adversaire.ts                  ← https obligatoire (ATS iOS)
+ apps/mobile/src/screens/saison.screen.tsx                 ← l'écran
+ apps/mobile/src/lib/calendrier-saison.ts                  (+ son test, 23 cas)
~ backend/prisma/schema.prisma                              ← Event.opponentName/opponentLogoUrl
~ backend/src/modules/venues/public-venues.controller.ts    ← saison, heureOuvertureCommande
~ backend/src/modules/events/events.service.ts              ← champ absent ≠ effacement
~ backend/src/modules/events/dto/definir-liens-commande-flaix.dto.ts
~ apps/admin/src/components/liens-commande-flaix.tsx        ← nom + blason + aperçu
~ apps/mobile/src/screens/venue-discovery.screen.tsx        ← mène à la saison
~ apps/mobile/src/lib/api/mobile-api.ts                     ← EvenementDeSaison
~ App.expo.tsx, src/navigation/root-navigator.tsx           ← route Saison
```

---

## [1.0.0] — 2026-10-26 — Les P2 retenus, et l'audit clos

**L'ardoise se coupe désormais sans redéployer.** `FeatureFlagsService` savait
résoudre des flags par club et par événement, et n'était utilisé par **aucun**
module métier. L'ardoise touche à de l'argent déjà encaissé — elle rembourse
quand un envoi échoue : si elle se comporte mal un soir de match, il faut
pouvoir la couper en secondes, pas en cinq minutes de redéploiement.

Le piège était dans le détail : `resolve()` rend `false` aussi bien pour « flag
à faux » que pour « aucun flag ». Y brancher l'ardoise l'aurait **désactivée
partout** tant que personne n'avait créé la ligne. D'où `resolveOuRien`, qui
rend `null` et laisse l'environnement décider.

**Et j'ai failli livrer une régression.** En rendant la garde asynchrone, trois
appels sont restés sans `await` : la promesse flottait et **l'ardoise serait
restée ouverte même coupée**. Le typecheck ne l'a pas vu. En production, le
filet `unhandledRejection` l'aurait avalée en silence.

**Flaix n'était pas concerné**, vérifié : `flaixEnabled` n'est pas un flag mais
une colonne sur `Venue`, lue en base à chaque requête.

**Un compte désactivé gardait son temps réel.** La connexion WebSocket
vérifiait la signature du jeton, pas l'état du compte — là où le REST le relit
à chaque requête. Quelqu'un qu'on venait d'écarter continuait de voir arriver
les commandes et les noms des clients, pendant des heures.

**HTTP et WebSocket ne lisaient pas la même liste d'origines.**
`CORS_ORIGINS="https://a.fr, https://b.fr"` — écrit naturellement, avec
l'espace — autorisait les deux en HTTP et **seule la première** en WebSocket.
La console du second club chargeait ses données par REST et son temps réel
restait muet, sans erreur côté serveur.

**P2-4 reste ouvert, délibérément** : les lectures back-office non bornées
gêneront quand le volume montera, pas avant.

```
+ backend/src/common/helpers/origines-cors.ts  (+ son spec)
+ backend/src/modules/order-splits/interrupteur-ardoise.spec.ts
+ brain/CALENDRIER_SAISON.md                   ← spec du prochain chantier
~ backend/src/modules/feature-flags/feature-flags.service.ts  (resolveOuRien)
~ backend/src/modules/order-splits/{service,controller,module}.ts
~ backend/src/modules/realtime/realtime.gateway.ts  ← compte relu, CORS partagé
~ backend/src/main.ts
```

---

## [0.99.0] — 2026-10-26 — Les neuf P1 de l'audit, et ce qu'il se trompait

**La faille la plus grave n'était pas dans les bloquants.** `next` 15.5.25
porte une **exécution de code à distance non authentifiée** via l'optimisation
d'images ; les trois consoles tournent dessus en production. Corrigée en
15.5.28 — un saut de patch. Elle était classée P1-9, noyée dans une liste de
108.

**Le backend est propre de toute vulnérabilité critique et élevée** :
`proxy-addr` (usurpation d'IP, qui fausse la limitation de débit), `ws`,
`engine.io`, `socket.io-parser` (trois dénis de service sur la couche
WebSocket), `body-parser`, `multer`, `brace-expansion`, `deepmerge-ts`. De
**4 critiques et 71 élevées à 0 et 55** — les restantes sont dans l'outillage
de build des frontends, jamais exposées à une requête.

Toutes transitives : les corriger directement imposerait de faire monter
NestJS, Prisma et Sentry. D'où des `overrides` **bornées par plage**, pour ne
pas déplacer les arbres voisins — `ws@7`, `brace-expansion@1` et `@5`
cohabitent ici. Et elles vivent dans `pnpm-workspace.yaml` : **pnpm 11 ne lit
plus le champ `pnpm` du manifeste**, ce qui a fait échouer la première
tentative en silence.

**Les compteurs de limitation étaient par instance.** La limite était
multipliée par le nombre de replicas — 8 tentatives de mot de passe par quart
d'heure devenaient 16 — et **il suffisait de changer d'instance pour repartir
à zéro**. Tout se joue désormais dans un script Lua que Redis exécute d'un
seul tenant. Le piège était ailleurs : entrées en millisecondes, sorties en
secondes, un facteur mille.

**L'AUDIT SE TROMPAIT SUR P1-3, ET MOI AVEC.** Il annonçait qu'à
100 000 destinataires on dépasserait les 65 535 paramètres de PostgreSQL. Le
correctif et les tests ont été écrits sur cette base, puis éprouvés en
neutralisant le découpage pour voir l'échec. **Il n'y a pas eu d'échec** :
`IN` de 100 000 valeurs et `createMany` de 50 000 lignes passent tous deux,
Prisma découpant lui-même. Ce qui reste vrai : un `createMany` géant tient une
seule transaction, donc ses verrous, pendant que les buvettes servent. C'est
une question de **disponibilité**, pas de capacité — et l'audit porte la
correction à l'endroit de son constat.

**Le pool de connexions était deviné par la machine hôte.** `cœurs × 2 + 1`,
or dans un conteneur le nombre de cœurs rapporté est celui de l'hôte : la même
image ouvrait 9 connexions ici et 33 ailleurs. Dix par instance désormais, et
un `?connection_limit=` déjà posé dans Railway l'emporte toujours.

**Un refus de stock modifiait quand même le panier.** Le code écrivait la
quantité demandée, la ramenait au stock, puis levait une erreur — le client
voyait un échec et son panier avait changé. Le commentaire portait
l'hésitation en toutes lettres : *« Cap is friendlier? »*. Elle est tranchée :
**on refuse sans rien changer**, et le message dit ce qui reste.

**Quatre commandes de démarrage disaient des choses différentes**, et les
trois mortes contournaient toutes `scripts/migrer.sh`. Une seule subsiste.

**« Envoyée » se disait même quand rien n'était parti** : `ExpoPushService`
n'échoue jamais, il rend un résumé. Une campagne dont tous les lots avaient
échoué était marquée `SENT`. Et une campagne interrompue restait « en cours »
pour toujours.

**Un événement temps réel perdu n'était JAMAIS rattrapé** : le tableau de bord
ne sondait le REST que socket déconnecté. La réconciliation ne s'arrête plus,
et diffuser ne peut plus casser une commande payée — `server.to(...)` pouvait
lever, et l'erreur remontait jusqu'au webhook Stripe, qui rejouait.

L'outbox durable **n'est pas faite**, et c'est dit plutôt que coché.

```
+ backend/src/common/securite/limitation-redis.ts    ← compteurs partagés (Lua)
+ backend/src/common/helpers/par-lots.ts
+ backend/src/database/pool.ts  (+ son spec)
+ backend/src/modules/notifications/campagne-statut.spec.ts
+ backend/src/modules/realtime/diffusion-sure.spec.ts
+ backend/test/integration/{campagne-de-masse,panier-stock,limitation-partagee}.int-spec.ts
~ pnpm-workspace.yaml                    ← 9 overrides bornées par plage
~ apps/{admin,backoffice,operator}/package.json   next 15.5.28
~ apps/operator/package.json             @sentry/nextjs 9.47.2
~ apps/operator/src/hooks/useDashboard.ts  ← réconciliation permanente
~ backend/src/database/prisma.service.ts
~ backend/src/modules/cart/cart.service.ts
~ backend/src/modules/notifications/{scheduled-push,push-tokens,user-notifications}.service.ts
~ backend/src/modules/realtime/realtime.service.ts
~ railway.json + nixpacks.toml + backend/Dockerfile
~ .github/workflows/ci.yml               ← Redis, concurrence bornée
- backend/railway.json                   ← réglage mort et contradictoire
- .github/workflows/deploy-frontends.yml ← second chemin de déploiement, cassé
```

---

## [0.98.0] — 2026-10-25 — Les quatre bloquants de l'audit Codex

Un audit extérieur a relevé quatre bloquants avant toute montée en charge.
Tous confirmés dans le code avant correction — un audit se contrôle, même
excellent.

**Le temps réel autorisait tout salon qui n'était pas une buvette.**
`peutRejoindre` n'examinait que `supplier:` et laissait passer tout le reste.
Un compte authentifié qui connaissait un UUID écoutait **le flux d'un autre
club** — commandes, montants, noms de clients — sans jamais toucher l'API
REST, qui le lui aurait refusé.

L'en-tête du fichier assumait ce pari : *« room names are UUID-keyed and never
published to clients »*. Un UUID circule — dans une URL, un journal, une
capture d'écran. **Il identifie, il n'autorise pas.** Une règle par type
désormais, et le défaut est le **refus**.

**Socket.IO gardait ses salons en mémoire.** Dès la seconde instance, une
commande encaissée par l'une n'atteint pas le comptoir branché sur l'autre —
et c'est le soir du gros match qu'on ajoute des instances. `REDIS_URL`
existait dans la configuration **sans qu'aucune ligne ne la lise**.

**`NODE_ENV` valait « staging » EN PRODUCTION** — trouvaille que l'audit
n'avait pas faite, il la supposait correcte. Tout ce qui en dépendait était
inactif en ligne, dont le masquage des erreurs : la production renvoyait au
client **le message brut de PostgreSQL**. On ne se fie plus à une variable que
quelqu'un doit penser à régler.

**Et le démarrage est refusé sur un secret JWT faible.** Avec le repli
`insecure-dev-secret`, écrit en clair dans ce dépôt, n'importe qui forge un
jeton de SUPER_ADMIN. L'API ne servirait pas « mal » : elle servirait
l'attaquant aussi bien que le client.

**Deux paiements simultanés réservaient les points de fidélité deux fois** :
100 débités au lieu de 50, et 50 **perdus pour toujours**. L'index unique n'y
pouvait rien — deux réservations portent deux identifiants différents. Une
contrainte d'unicité protège d'un doublon, pas d'une course.

**La production tournait sur Postgres 18, pas 16.** Supposé sans vérifier, le
décalage dépassait la sauvegarde : le vérificateur de migrations et la base
des tests d'intégration éprouvaient sur 16 ce qui tourne sur 18. Un filet
réglé sur la mauvaise version est un filet qui ment.

```
+ backend/src/common/helpers/est-en-ligne.ts  (+ son spec)
+ backend/src/modules/realtime/adaptateur-redis.ts
+ backend/src/modules/realtime/acces-salons.spec.ts        ← 13 tests
+ backend/test/integration/temps-reel-multi-instances.int-spec.ts
~ backend/src/modules/realtime/realtime.gateway.ts         ← règle par salon
~ backend/src/modules/loyalty/loyalty.service.ts           ← réservation conditionnelle
~ backend/src/common/filters/all-exceptions.filter.ts
~ backend/src/main.ts                                      ← refus sur secret faible
~ backend/test/integration/fidelite-reservation.int-spec.ts
~ .github/workflows/{ci,sauvegarde}.yml + backend/scripts/*  ← Postgres 18
```

---

## [0.97.0] — 2026-10-25 — La CI passe au vert pour la première fois

**Six jobs verts, et c'est inédit depuis la création du dépôt le 01/06/2026.**
Trois d'entre eux n'avaient jamais pu réussir ; un quatrième n'avait jamais
démarré.

**Le client Prisma n'était jamais généré en CI.** Les types de Prisma sont
produits par `prisma generate` ; sans cette étape, `@prisma/client` n'expose
que son ébauche :

```
error TS2305: Module '"@prisma/client"' has no exported member 'OrderStatus'.
error TS2694: Namespace '…Prisma' has no exported member 'OrderWhereInput'.
```

Conséquence mesurée : **43 suites backend sur 58 ne démarraient pas**, et le
typecheck échouait sur une douzaine de fichiers. `git log -p` sur tout
l'historique de `ci.yml` rend **zéro** occurrence de `prisma generate` ou
`db:generate` : les jobs `TypeScript`, `Tests` et `Tests d'intégration` n'ont
donc **jamais** pu réussir. Personne ne l'avait vu parce que personne ne lisait
la CI — les audits précédents mesuraient en local, où le client est généré par
le dernier build.

Une étape explicite est ajoutée aux trois jobs. Le hook `postinstall` a été
essayé puis **retiré** : pnpm 11 ne le déclenche pas, et un réglage qui ne fait
rien donne une fausse confiance.

**Le code d'ardoise collisionnait dans la même milliseconde.**
`ouvrirArdoise()` prenait les dix PREMIERS caractères de `unique('AB')` —
`AB-<horodatage36>-<aléa6>-<compteur>` — ce qui s'arrête dans l'horodatage et
tranche l'aléa. `OrderSplit.code` étant `@unique`, deux appels dans la même
milliseconde produisaient le même code et le second échouait en `P2002`.

C'est une **course**, pas une erreur de logique : une machine de développement
est trop lente pour la déclencher, un runner GitHub y arrive. Elle a survécu
parce que la suite d'intégration n'avait jamais tourné en CI. Les dix
**derniers** caractères sont désormais pris, aléa et compteur compris.
*Trouvé par Codex.*

**La suite `archives.int-spec.ts` ne compilait plus depuis le 19/10** — la
garde posée en phase 62 sur `deleteOrganization` avait changé sa signature, et
`IdentiteVerifiee` gagné deux champs. Pire : le test documentait le
comportement d'AVANT la garde. Il assert désormais le refus.

**Un import inutilisé** (`PrismaService` dans `noter-commande.spec.ts`) tenait
le job `Lint` rouge depuis le 23/10.

> Les deux incidents de la semaine ont traversé une CI qui ne pouvait rien
> détecter. Le filet n'était pas mal réglé : il n'existait pas.

**STAGING, lui, est resté bloqué toute la journée.** La base de production avait
été débloquée le 25 à 00h34, pas celle de staging — et les bases sont distinctes par
construction. `P3009` l'y empêchait donc toujours de démarrer, avec un `/health` à
200 qui servait l'ancienne version. **Une réparation de base se fait sur CHAQUE
environnement, pas seulement sur celui qui se plaint.**

Et il ne protège de rien en l'état : staging et production déploient **la même
branche `main`, au même instant**. Un staging qui reçoit le même code au même moment
est une copie, pas un filet — le 23/10 les a bloqués tous les deux ensemble. La
branche `develop`, que `ci.yml` attend pourtant déjà, **n'existe pas**.

**État mesuré :** 894 tests unitaires + 118 d'intégration = **1 012 verts**,
lint et typecheck 5/5, les six jobs CI au vert, production qui répond.

```
~ .github/workflows/ci.yml   ← `pnpm db:generate` dans 3 jobs
~ backend/test/integration/ardoise-envoi.int-spec.ts   (course sur le code)
~ backend/test/integration/archives.int-spec.ts        (signatures phase 62)
~ backend/src/modules/orders/noter-commande.spec.ts    (import inutilisé)
~ brain/audits/AUDIT_CHIRURGICAL_2026-10-25.md         (P1-5, P2-5, verdict révisé)
```

---

## [0.96.0] — 2026-10-25 — La panne du 23, et les trois filets qui manquaient

**La production est restée deux jours sans recevoir une seule mise à jour, et
personne ne l'a su.** La migration `20261023_note_de_commande` déclarait ses
identifiants en `TEXT` ; cette base les déclare en `UUID` depuis
`20260527_phase5_stripe_connect`. Postgres a refusé la clé étrangère :

```
ERROR:  foreign key constraint "order_ratings_order_id_fkey" cannot be implemented
DETAIL: Key columns "order_id" and "id" are of incompatible types: text and uuid.
```

Prisma rend `String @default(uuid())` en `TEXT`. **Le schéma Prisma dit le type
du LANGAGE ; le SQL doit dire celui de la COLONNE.** Une migration écrite à la
main qui suit le défaut de l'outil écrit contre la base. Et ce n'était pas
qu'une contrainte : Postgres refuse de comparer `uuid` et `text`, donc ces
colonnes auraient cassé toute jointure vers `orders`, `venues` ou
`organizations` — plus tard, dans un écran de lecture.

**Ce que la panne a appris, et qui vaut pour toutes les suivantes :**

- `P3009` au démarrage = une migration antérieure marquée en échec bloque
  **toutes** les suivantes. L'API ne se met jamais à écouter, le healthcheck
  échoue, et **Railway laisse l'ancienne version servir**. D'où une API qui
  répond parfaitement tout en ignorant trois jours de travail. Les clients
  n'ont rien vu — ce n'était pas une panne, c'était un silence.
- **Prisma exécute chaque migration dans une transaction.** Un échec en cours
  de fichier annule tout : pas de table à demi créée à nettoyer.
  `applied_steps_count = 0` le confirme dans `_prisma_migrations`.
- La réparation tient en deux gestes : marquer la migration annulée
  (`rolled_back_at`), puis **reconstruire** — un « Redeploy » rejoue la MÊME
  image, donc la même migration cassée.
- Des déploiements marqués `SKIPPED` ne sont pas une panne : les
  `watchPatterns` ne surveillent que `/backend/**`, et un commit qui ne touche
  que `apps/` est ignoré à juste titre.

**Trois filets, là où il n'y en avait aucun.**

`pnpm db:verifier` monte un Postgres 16 jetable, rejoue toutes les migrations,
et supprime la base. Vingt secondes. Rien d'autre ne pouvait voir ce défaut :
le schéma était valide, la compilation passait, et les tests doublent la base —
ils ne touchent pas une colonne réelle. **Seul un vrai Postgres le dit.**

Deux pièges rencontrés en l'écrivant, tous deux corrigés : `shell: true` pour
lancer `npx` (Node le signale, les arguments n'y sont pas échappés), puis le
lanceur `node_modules/.bin/prisma.cmd`, que Node **refuse** depuis la
CVE-2024-27980 en rendant `EINVAL`. Le script a alors échoué sur un dépôt
**sain**. Un garde qui crie au loup ne sert à rien — pire, il apprend à être
ignoré. D'où la distinction désormais explicite dans le code : **un lancement
raté n'est pas une migration fautive.**

**Les sauvegardes tournent enfin toutes seules.** `backend/scripts/sauvegarde.js`
existait depuis le 18/09 et n'avait jamais tourné sans qu'on y pense — et, on
l'a découvert en l'éprouvant, **il n'avait jamais tourné du tout** : `pg_dump`
refuse l'adresse de Prisma (`invalid URI query parameter: "schema"`). Il ne
l'ignore pas, il refuse tout. On ne garde donc que les paramètres que libpq
accepte, et on **traduit** `schema=X` en `--schema=X` — le laisser tomber en
silence aurait sauvegardé le schéma par défaut au lieu de celui demandé.

Chez GitHub et non chez Railway, délibérément : une copie rangée chez
l'hébergeur de la base partage son sort. Chiffrée AES-256 avant d'être
téléversée — le fichier contient noms, adresses, téléphones et commandes de
vrais clients, et « privé » n'est pas « chiffré ». Phrase passée par fichier,
jamais en argument : les arguments d'un processus se lisent depuis un autre.

**Répétée en entier, restauration comprise** : 45 tables, 47 migrations, les
données, les types `uuid` et la contrainte `1..5` sont revenus à l'identique
dans une base vide. Une sauvegarde jamais restaurée n'est pas une sauvegarde.

**Un import inutilisé rendait la CI rouge depuis le 23/10** — `PrismaService`
dans `noter-commande.spec.ts`. C'est lui qui envoyait les courriels d'échec, et
personne ne les lisait. Le lint du backend ne couvre que `{src,test}/**/*.ts` :
les scripts ajoutés depuis passent à côté.

**Les `watchPatterns` n'ont PAS été restreints**, bien que l'idée ait été posée.
C'est le mauvais sens : une construction de trop coûte des minutes, une
construction manquée coûte des jours. `scripts/migrer.sh` est d'ailleurs lu au
démarrage — un filtre trop zélé l'aurait exclu.

```
+ .github/workflows/sauvegarde.yml        ← nocturne 03h00 UTC + à la demande
+ backend/scripts/verifier-migrations.js  ← `pnpm db:verifier`
~ backend/prisma/migrations/20261023_note_de_commande/migration.sql  (TEXT → UUID)
~ backend/scripts/sauvegarde.js           (adresse nettoyée pour pg_dump)
~ backend/package.json                    (script `db:verifier`)
~ backend/src/modules/orders/noter-commande.spec.ts  (import inutilisé)
~ REPRISE.md
```

---

## [0.95.0] — 2026-10-24 — Choisir ses dates, et lire ses chiffres contre le passé

**« 30 jours » est une fenêtre glissante** : elle recouvre deux matchs et trois
semaines creuses, et le club ne sait pas lesquels. Or un club vit au rythme de
ses rencontres. Le calendrier lui permet de demander « la soirée du 18 » ou
« tout septembre ». Les raccourcis restent à côté — « comment va le mois » se
lit d'un clic, « le 18 » demande une date.

Premier clic = début, second = fin. Un clic **avant** le début recommence au
lieu d'inverser en silence : quelqu'un qui remonte dans le mois corrige son
point de départ, il ne demande pas une plage à l'envers. Les jours à venir sont
éteints — il n'y a pas de fréquentation demain.

**Un chiffre seul ne dit pas s'il est bon.** « 12 % de conversion » ne se juge
que CONTRE quelque chose, et la seule référence honnête que nous possédions est
le passé du club lui-même : **il n'existe aucune norme publiée du « bon taux de
conversion d'une buvette »**, et en inventer une transformerait un chiffre vrai
en verdict faux.

Trois précautions font la différence entre une mesure et une illusion :

- **sous dix, on montre l'écart BRUT.** Passer de 2 à 3 visiteurs n'est pas
  « +50 % » : c'est un visiteur de plus, et le pourcentage donnerait à du bruit
  l'allure d'une tendance ;
- **un taux se compare en POINTS.** « +3 pts » se comprend ; « +25 % » sur un
  pourcentage ne veut rien dire ;
- **les deux fenêtres dérivent d'une seule lecture de l'heure.** Deux
  `new Date()` séparés laissaient quelques millisecondes de recouvrement :
  jointives, jamais chevauchantes, exactement de même durée.

« Tout » n'a pas d'avant : la comparaison disparaît au lieu d'inventer une
référence. Et si elle échoue, la page reste lisible sans elle — on ne fait pas
tomber des chiffres justes parce qu'une référence manque.

Aucun changement serveur : `au` existait déjà dans `FiltreDonnees`.

```
+ apps/admin/src/components/calendrier.tsx
~ apps/admin/src/app/(admin)/clients/page.tsx
```

---

## [0.94.0] — 2026-10-23 — La note d'une commande, et ce que le club en lit

**Les notes se collectaient, et rien ne les affichait.** Trois écrans ont été
posés dans la même phase pour que la boucle existe de bout en bout : la
question au client, la lecture du club, la lecture de la plateforme.

**La note porte sur la BUVETTE qui a préparé, pas sur le lieu.** Un stade
compte six comptoirs ; une moyenne de stade ne dit à aucun d'eux ce qu'il doit
corriger. `supplier_id`, `organization_id` et `venue_id` sont copiés sur la
ligne au moment de la note : une buvette qui change de main plus tard ne doit
pas réécrire l'histoire des notes déjà laissées.

**Trois gardes, et chacune protège d'un chiffre FAUX plutôt que d'une erreur.**
Une note mal gardée ne lève pas d'exception : elle produit une moyenne que le
club lit, dont il tire une conclusion, et personne ne saura jamais qu'elle était
biaisée.

- une commande **pas encore récupérée** ne se note pas — on ne juge pas un
  service qu'on n'a pas reçu ;
- une **seconde note** sur la même commande est refusée, et la contrainte est
  en base (`order_ratings_order_id_key`) : une vérification applicative se
  contourne par deux requêtes simultanées ;
- une commande **qui n'est pas la sienne** répond `404`, jamais `403` — un
  `403` confirmerait que la commande existe.

La borne **1..5** est posée en base (`order_ratings_stars_range`) : une moyenne
calculée sur un `0` ou un `7` serait fausse sans que rien ne le signale.

**Une bonne note ouvre la demande d'avis Apple — pas l'inverse.** À partir de
4 étoiles, `expo-store-review` demande au système d'afficher sa propre fenêtre.
Aller chercher une note publique auprès de quelqu'un qui vient de mettre deux
étoiles, c'est demander un mauvais avis. Apple limite à trois fois par an et
par appareil, interdit de la déclencher depuis un bouton « Notez-nous », et ne
dit jamais ce que la personne a répondu.

**L'écran du club donne autant de place à la RÉPARTITION qu'à la moyenne.** Un
3 de moyenne recouvre deux situations opposées : « tout le monde trouve ça
moyen » et « la moitié adore, la moitié déteste ». La seconde se corrige — on
sait quoi chercher ; la première se repense. Les barres se lisent de 5 vers 1 :
l'inverse ouvrirait sur une mauvaise nouvelle à chaque chargement.

**Le back-office lit le MÊME endpoint** (`GET /organizations/:id/avis`) : un
`SUPER_ADMIN` franchit la garde d'organisation, il n'y a donc qu'une route et
une seule façon de calculer. Deux routes donneraient deux moyennes pour la même
buvette, et personne ne saurait laquelle croire. Il fait **choisir un club**
plutôt que d'agréger la plateforme : une moyenne tous clubs confondus mélange
un stade de 60 000 places et une salle de quartier, et aucun des deux n'y
reconnaît sa situation.

**Le commentaire est effacé à la suppression de compte**, la note reste. La
moyenne d'une buvette ne doit pas bouger parce qu'un client s'en va ; mais un
texte libre peut contenir n'importe quoi, y compris de quoi reconnaître son
auteur.

Au passage, trois corrections dans l'app : l'épingle officielle sur la carte,
le bouton « Plan buvette » nommé, et la suppression de compte déplacée dans
« Aide & contact » — elle était à portée de pouce dans le profil.

```
+ backend/prisma/migrations/20261023_note_de_commande/migration.sql
+ backend/src/modules/orders/dto/noter-commande.dto.ts
+ backend/src/modules/orders/noter-commande.spec.ts    ← 6 tests
+ apps/mobile/src/components/noter-commande.tsx
+ apps/mobile/src/lib/note-app-store.ts
+ apps/admin/src/app/(admin)/avis/page.tsx
+ apps/backoffice/src/app/(backoffice)/avis/page.tsx
~ backend/prisma/schema.prisma                         (modèle OrderRating)
~ backend/src/modules/orders/orders.{controller,service}.ts
~ backend/src/modules/stats/stats.{controller,service}.ts  (getOrgRatings)
~ backend/src/modules/auth/auth.service.ts             (+ son spec)
~ backend/src/modules/orders/recu.service.ts           (nom de buvette en orange)
~ apps/mobile/src/{lib/api/mobile-api.ts,screens/order-history.screen.tsx}
~ apps/mobile/src/screens/{profile,aide,venue-discovery}.screen.tsx
~ apps/mobile/src/components/app-bottom-bar.tsx
~ apps/{admin,backoffice} : clients d'API, menus
~ apps/mobile/package.json + pnpm-lock.yaml            (expo-store-review)
```

---

## [0.93.0] — 2026-10-23 — Les informations légales, et leur export en Word

**Apple regarde ce point de près sur une app qui crée des comptes**, et les deux
adresses affichaient encore « Disponible prochainement ». Les quatre textes
(mentions légales, confidentialité, CGU, CGV) vivent désormais dans
`apps/mobile/src/lib/textes-legaux.ts` et s'affichent dans l'app, sans
navigateur ni dépendance réseau.

**Une seule adresse de contact** — `contact@breakeatapp.com`. Plusieurs
adresses sur un document légal, c'est une question de client qui arrive là où
personne ne la lit.

**Pourquoi l'App Store affiche « Notta LLC »** est expliqué dans le texte
lui-même : le compte développeur porte le nom de la société, et un client qui
ne retrouve pas « Break Eat » sur la fiche a le droit de comprendre pourquoi.

**L'hébergeur du site est WIX, pas OVH** — une erreur dans les mentions
légales, corrigée. Le serveur applicatif, lui, est détaillé au complet.

`outils/exporter-textes-legaux.js` génère les quatre documents en Markdown et
en Word depuis la même source : des textes recopiés à la main divergent, et un
texte légal qui diverge de sa version affichée est pire qu'absent. Un `.docx`
ouvert dans Word verrouille son fichier — l'outil le signale et continue avec
les autres au lieu de s'arrêter net.

```
+ apps/mobile/src/lib/textes-legaux.ts
+ apps/mobile/src/screens/informations-legales.screen.tsx
+ outils/exporter-textes-legaux.js
+ GUIDE_DEVELOPPEMENT/documents-legaux/*.{md,docx}      ← 4 textes × 2 formats
+ GUIDE_DEVELOPPEMENT/MENTIONS_LEGALES_SITE.md
~ apps/mobile/src/screens/{profile,login,venue-discovery}.screen.tsx
~ apps/mobile/src/navigation/root-navigator.tsx + App.expo.tsx
~ outils/decliner-logo.py + les logos des 4 applications (lockup v2)
```

---

## [0.92.0] — 2026-10-19 — Le logo v2, et ce qu'Apple exige avant la mise en ligne

**Il manquait la suppression de compte, et c'était un motif de rejet.** Apple
l'exige depuis le 30/06/2022 (règle 5.1.1(v)) : une app qui permet de créer un
compte doit permettre de le supprimer **dans l'app**, et les données
personnelles doivent réellement partir — une désactivation ne suffit pas. Il
n'existait aucun moyen de le faire, ni dans l'app ni sur le serveur.

`DELETE /auth/me` **anonymise** au lieu d'effacer, et c'est la seule réponse
correcte ici : la base refuse d'effacer un compte porteur de commandes
(`Order.user` n'a pas de cascade, délibérément), et les effacer retirerait leur
montant de la comptabilité du club, de ses déclarations de TVA et des reçus
déjà remis. Le client a le droit de disparaître, pas de réécrire les comptes
d'un tiers.

Partent : nom, prénom, téléphone, adresse, mot de passe, connexions
Apple/Google, sessions, jetons push, paniers, notifications reçues,
appartenances. Restent : les commandes et leurs paiements, rattachés à une
ligne qui ne désigne plus personne. L'adresse est **libérée**, et
`archivedEmail` reste nul — c'est toute la différence avec un archivage, qui la
conserve pour pouvoir revenir dessus.

Deux refus possibles, qui ne concernent jamais un client ordinaire (ni
l'examinateur Apple, qui crée un compte ordinaire) : dernier administrateur de
la plateforme, ou dernier administrateur d'un club — le message le nomme.

**« Notifications indisponibles » sur TOUS les iPhone.** Le menu du profil
lisait `globalThis.Notification`, l'API du **navigateur** : elle n'existe pas
dans React Native, l'objet était donc toujours absent, et l'écran en concluait
que l'appareil ne savait pas notifier. Pendant ce temps les push
fonctionnaient — elles passent par `expo-notifications`, que ce menu ne
consultait jamais. Deux mécanismes côte à côte qui s'ignoraient. Et activer
depuis cet écran **enregistre désormais le jeton** : avant, un client pouvait
accorder la permission et ne rien recevoir.

**Le logo officiel v2, décliné pour toutes les surfaces** depuis une seule
source (`outils/decliner-logo.py`). Trois pièges, rencontrés dans cet ordre :
le détourage **délavait** la couleur (l'opacité se déduisait de la clarté
moyenne, or l'orange de la marque est clair — le logo sortait saumon) ; la
marque seule emportait le « B » de BREAKEAT, aucune colonne vide ne les séparant
puisque le lobe du B déborde **sous** la première lettre (on isole donc par la
HAUTEUR des formes) ; et deux ratios codés en dur sur les anciennes dimensions
auraient étiré la v2, plus compacte.

**Le reçu porte le nom du client.** Il disait « Délivré à remi@exemple.fr » —
or une comptabilité classe par nom, et une adresse ne vaut pas identité sur un
justificatif.

**Un favori ne menait nulle part.** La tuile ne garde qu'un nom et une image ;
ce qui décide de ce qui s'ouvre — le lien Flaix du jour, l'heure d'ouverture —
ne peut venir que du serveur. D'où `GET /public/venues/:id`, qui sert le cas
que la liste ne peut pas : un favori hors du rayon, ou masqué par une recherche
en cours. La route a demandé d'**extraire la projection** (masquage des lieux
privés, lien du moment, identité glissée dedans) : trois règles délicates que
deux routes auraient fini par écrire différemment.

**Deux gardes qui manquaient dans les consoles.** La suppression d'un club
n'avait AUCUNE protection, là où la remise à zéro — bien moins destructrice —
exige qu'on recopie le nom ; et sa phrase mentait, les commandes ne portant pas
de clé étrangère vers l'organisation et lui **survivant**, orphelines et
toujours comptées. Côté club, vider le champ logo ne faisait rien du tout : la
requête ne le transmettait pas, et l'écran annonçait quand même
« Branding sauvegardé ».

**Et enfin un endroit pour retirer un lieu de l'app.** Le serveur sait depuis
toujours le passer en `INACTIVE`, mais aucune console n'exposait ce réglage.
Pas de suppression, volontairement : un lieu porte des commandes payées.

Côté app encore : l'icône du lieu devient une **épingle de carte** (le stade
promettait un stade, alors que l'écran liste des bars et des buvettes de club),
« Alertes » devient « Notifications » (le mot que portent l'écran, le réglage
et le système), les titres de notification passent en orange vif, et le profil
montre prénom/nom/téléphone en les rendant modifiables — une faute de frappe à
l'inscription repartait sur chaque commande sans aucun écran pour y revenir.

**790 tests backend, 34 mobile.**

```
+ README.md                                    ← la porte d'entrée du dépôt
+ outils/decliner-logo.py
+ backend/src/modules/auth/suppression-compte.spec.ts
+ backend/src/modules/backoffice/dto/supprimer-org.dto.ts
+ apps/mobile/src/lib/permission-notifs.ts
+ apps/mobile/src/lib/message-serveur.ts
+ apps/{admin,backoffice,operator}/src/app/icon.png
~ backend/src/modules/auth/auth.service.ts, auth.controller.ts
~ backend/src/common/helpers/liberation-archives.ts
~ backend/src/modules/venues/public-venues.controller.ts  (projection extraite)
~ backend/src/modules/orders/recu.service.ts
~ backend/src/modules/backoffice/backoffice.service.ts
~ apps/mobile/src/screens/{profile,venue-discovery,notifications,login}.screen.tsx
~ apps/mobile/src/components/{app-bottom-bar,demande-coordonnees,break-eat-logo}.tsx
~ apps/admin + apps/backoffice : pages organisations, clients d'API
~ les logos des 4 applications
```

---

## [0.91.0] — 2026-10-17 — Les deux consoles reprennent le gabarit FlaiX Expert

**Le même design, appliqué aux deux back-offices.** Un canevas teinté pour que
les cartes blanches se détachent — du blanc sur du blanc donne une page plate,
qu'on lit comme un document et non comme un outil ; des cartes à coin franc ;
un carré d'icône teinté par destination, pour retrouver un écran à sa forme
avant d'avoir lu son titre ; et des pilules partout où l'on clique, jamais
d'angle droit.

Le gabarit vit dans `src/components/ui.tsx`, et nulle part ailleurs : avant,
chaque écran réinventait son titre, ses cartes et ses boutons en style en
ligne — six pages qui se ressemblaient vaguement, et une correction de design
à faire six fois.

**Le menu ne liste plus que des SECTIONS.** Cliquer une section ouvre la page
de ses modules, chacun avec une phrase qui dit ce qu'on y fait. Un libellé de
menu dit *où* l'on va, jamais ce qu'on y trouve : « Encaissement » ne répond
pas à « c'est là que je mets mon RIB ? ». Les entrées directes ont été
retirées — deux chemins vers le même écran, c'est une duplication à tenir à
jour et un menu qui s'allonge sans rien expliquer.

Une seule route pour toutes les sections (`/section/[slug]`), alimentée par les
mêmes données que le menu (`lib/nav.ts`) : six pages écrites à la main
finiraient par diverger du menu.

**« Mon lieu » ouvrait un 404.** L'entrée pointait sur `/organizations`, qui
n'existait pas — seule `/organizations/[id]` était écrite. Un relais lit
désormais le club de la session et redirige.

**La barre du bas de l'app passe à trois places.** Le panier n'a plus d'onglet :
c'est Flaix qui tient le panier et les produits. Le profil non plus — il se
rejoint par l'avatar du bandeau. Restent Lieux, « Mes commandes » (la pastille
surélevée) et les alertes. Les épaules du creux sont raccordées par des
congés tangents, calculés plutôt que devinés.

```
+ apps/admin/src/lib/nav.ts
+ apps/admin/src/app/(admin)/section/[slug]/page.tsx
+ apps/admin/src/app/(admin)/organizations/page.tsx   ← le relais « Mon lieu »
+ apps/{admin,backoffice}/src/components/ui.tsx
~ apps/{admin,backoffice}/src/app/**/layout.tsx + pages
~ apps/mobile/src/components/app-bottom-bar.tsx
~ packages/brand/src/brand.ts  (canevas orange pâle)
```

---

## [0.90.0] — 2026-10-16 — Le client ne tape plus rien

**Le téléphone, enfin saisissable.** Il n'existait aucune route de mise à jour
du profil : un compte ouvert par Apple ou Google n'avait donc **jamais** de
numéro — aucun des deux fournisseurs ne le donne — et la page de commande le
redemandait à chaque match. `PATCH /auth/me` (prénom, nom, téléphone ; pas
l'adresse e-mail, qui identifie le compte).

**Demandé une fois, dans l'app.** Avant d'ouvrir la page Flaix pour la
première fois, et seulement si le lien attend une identité qui manque. Ce
n'est pas une étape de plus : la page la demande de toute façon. « Plus tard »
est toujours offert et mène à la commande quand même.

Détail qui compte : le lien est personnalisé **par le serveur**. Après
enregistrement, l'app **recharge** la liste des lieux avant d'ouvrir — sans ça,
le client aurait saisi son numéro et la page l'aurait redemandé.

**Plus de mélange des deux rythmes.** Un lieu « par événement » affichait aussi
la ligne « Ouvert en continu », et inversement. C'est désormais le **rythme du
lieu** qui décide : un seul lien pour un restaurant, des matchs datés pour un
stade, jamais les deux. Un lieu qui change de mode garde ses anciens
événements, et coller un lien sur une ligne morte ne mène nulle part.

**764 tests backend, 34 mobile, 52 sur les consoles.**

```
+ backend/src/modules/auth/dto/mettre-a-jour-profil.dto.ts
+ apps/mobile/src/components/demande-coordonnees.tsx
~ backend/src/modules/auth/auth.service.ts, auth.controller.ts
~ apps/mobile/src/screens/venue-discovery.screen.tsx
~ apps/mobile/src/lib/api/mobile-api.ts
~ apps/admin + apps/backoffice : liens-commande-flaix.tsx, pages
```

---

## [0.89.0] — 2026-10-16 — Deux portes pour la saisie, et le cas « ouvert en continu »

**Une page « Liens Flaix » dans le back-office**, avec un sélecteur de club.
Décision du client : certains clubs sont autonomes, d'autres non — il faut donc
les deux portes. Un club colle ses liens dans son dashboard ; pour les autres,
on les dépose ici sans changer de session.

Aucune ligne de backend : un SUPER_ADMIN franchit déjà la garde d'accès de
n'importe quelle organisation, donc la page appelle **exactement les mêmes
routes** que le dashboard du club. Même validation, mêmes avertissements — deux
écrans qui écriraient le même champ avec deux comportements, c'est la panne
qu'on évite depuis le début.

Ce qu'on n'a pas fait : lister les 400 matchs de tous les clubs. Ce n'est pas
plus simple que de choisir un club, c'est seulement plus long à lire.

⚠️ Le composant et `alertes-liens.ts` sont **dupliqués** entre les deux
consoles (pas de bibliothèque d'interface partagée, même situation que
`coords.ts`). L'avertissement est en tête des quatre fichiers.

**Le cas « OUVERT EN CONTINU » ne marchait pas du tout.** Un restaurant porte
un contenant unique et invisible, volontairement masqué des listes
d'événements. Mais c'est lui qui porterait son lien Flaix — et comme il
n'apparaissait nulle part, **un tel lieu n'avait aucun endroit où coller son
adresse** : il serait resté « Bientôt » pour toujours. Il apparaît désormais
dans la section des liens, et là seulement, sous « Ouvert en continu — un seul
lien, valable tous les jours ». La liste des événements, elle, ne le montre
toujours pas.

**Le prénom et le nom se déduisent du nom d'affichage** quand les champs
séparés manquent — le cas de tous les comptes Apple existants. « Rémi Notta »
donne prénom et nom ; un nom d'un seul mot n'est pas découpé (c'est souvent la
partie gauche d'une adresse e-mail, et l'écrire dans un champ « Prénom » serait
pire que de le laisser vide).

**764 tests backend, 52 sur les deux consoles.**

```
+ apps/backoffice/src/app/(backoffice)/liens-flaix/page.tsx
+ apps/backoffice/src/components/liens-commande-flaix.tsx
+ apps/backoffice/src/lib/alertes-liens.ts (+ spec)
~ backend/src/common/helpers/personnaliser-lien.ts (+ spec)
~ apps/admin/src/lib/api/admin-client.ts
~ apps/admin/src/app/(admin)/events/page.tsx
~ apps/admin/src/components/liens-commande-flaix.tsx
~ apps/admin/src/lib/alertes-liens.ts
~ apps/backoffice/src/lib/api/backoffice-client.ts
~ apps/backoffice/src/app/(backoffice)/layout.tsx
```

---

## [0.88.0] — 2026-10-16 — Zéro geste le jour du match

Objection du client, et elle était juste : *« si je dois activer l'événement à
chaque fois, ça revient au même que de coller un lien chaque jour. »*

Exact. Le relais exigeait un événement **ACTIF**, ce qui obligeait à toucher
chaque match le jour même — précisément le geste qu'on voulait supprimer.

**L'erreur était de raisonnement** : j'avais appliqué au relais Flaix la règle
du parcours Break Eat. Elles n'ont pas le même sens.

| | Ce que « prêt » veut dire |
|---|---|
| Parcours **Break Eat** | carte, prix, créneaux et points de retrait saisis → un brouillon protège d'une vente lancée trop tôt. **Inchangé** |
| Relais **Flaix** | Break Eat ne tient ni carte ni prix : c'est Flaix qui vend. **Le lien EST la configuration** — s'il est collé, le match est prêt |

Un **brouillon avec son lien s'ouvre donc tout seul**, à l'heure dite, le jour
dit. Ce qui ferme reste ce qui veut dire STOP, et qu'un humain a choisi :
**suspendu**, **annulé**, **archivé** — plus la date, qui ferme le reste.

L'avertissement de l'admin suit : il ne parle plus des brouillons (ce serait un
faux avertissement, et un avertissement qu'on apprend à ignorer ne protège plus
de rien), seulement des trois états qui ferment vraiment.

**Audit de saison rejoué** : 15 380 vérifications, aucun écart — et les
ouvertures passent de 564 à 592, ce sont les brouillons.

**759 tests backend, 842 au total.**

```
~ backend/src/common/helpers/fenetre-commande.ts (+ spec)
~ backend/scripts/audit-saison.cjs
~ apps/admin/src/lib/alertes-liens.ts (+ spec)
```

---

## [0.87.0] — 2026-10-16 — Apple et Google donnaient le nom, on le jetait

Suite de la personnalisation du lien Flaix : et les clients connectés par
Apple ou Google ? Vérifié dans le code — leur compte n'avait **ni prénom, ni
nom, ni téléphone**. Leur lien ne portait que l'adresse e-mail.

Or le nom **arrivait**, et on le perdait :

- **Google** écrit `given_name` et `family_name` dans **chaque** jeton. Le
  serveur n'en lisait que l'adresse ;
- **Apple** remet le nom découpé en prénom / nom, mais **une seule fois**, à
  la première autorisation. L'application les recollait en une chaîne avant de
  les envoyer — et les recoller, c'est devoir les redécouper, ce qui se trompe
  sur « Jean-Pierre De La Tour ».

Les deux sont désormais conservés tels quels. Et un compte **existant** sans
nom se complète tout seul à la prochaine connexion Google — mais un nom
**déjà saisi n'est jamais écrasé** : un fournisseur ne réécrit pas par-dessus
une correction humaine.

**Reste le téléphone**, qu'aucun des deux ne donne jamais, et qu'aucun écran
ne permet encore de saisir après coup. Décision produit en attente.

**6 tests** (757 backend).

```
~ backend/src/modules/auth/social-identity.service.ts
~ backend/src/modules/auth/auth.service.ts (+ social-login.spec.ts)
~ backend/src/modules/auth/dto/social-login.dto.ts
~ apps/mobile/src/screens/login.screen.tsx
~ apps/mobile/src/lib/api/mobile-api.ts
```

---

## [0.86.0] — 2026-10-16 — Le client ne se reconnecte pas chez Flaix

Information donnée en cours de route, et elle évitait un échec de test : le
lien que le club colle depuis son ancien back-office porte des **étiquettes
d'identité**.

```
…/o/marseille-vs-gap?firstname=[#firstname]&lastname=[#lastname]
                     &mail=[#mail]&phone=[#Votre portable]
```

Shapper les remplaçait avant d'ouvrir la page — c'est tout le mécanisme de la
marque blanche. Break Eat ne le faisait pas. **Deux défauts, et le second est
invisible :**

1. Flaix aurait reçu `firstname=[#firstname]` et pré-rempli le formulaire avec
   ce texte ;
2. surtout, le `#` d'une étiquette ouvre un **fragment d'URL** — qu'un
   navigateur n'envoie jamais au serveur. Tout ce qui suit la première
   étiquette ne serait **jamais arrivé** chez Flaix. Le lien aurait paru
   correct dans l'admin et aurait été tronqué à l'ouverture.

Le remplacement se fait désormais **sur le serveur**, au moment de rendre la
liste des lieux : une seule place, corrigeable sans rebuild, et la build déjà
partie en TestFlight en profite sans rien changer.

Les étiquettes reconnues tolèrent les orthographes du club — `[#firstname]`,
`[#prenom]`, `[#mail]`, `[#Votre portable]`, accents et espaces compris : les
liens existants ne sont pas à retoucher.

**Un paramètre qu'on ne peut pas remplir est retiré en entier** (client non
connecté, téléphone non renseigné, étiquette inconnue). Un visiteur anonyme
reçoit l'adresse nue et Flaix lui demande ses coordonnées — le repli correct.

⚠️ Cette adresse porte le nom, l'e-mail et le téléphone du client : la route
répond désormais `Cache-Control: no-store`. Un cache partagé servirait
l'identité d'un client à un autre.

**22 tests** (19 sur le remplacement, 3 sur l'API), dont l'échappement des
espaces littéraux — attrapé par le test, pas par la relecture. **829 au total.**

```
+ backend/src/common/helpers/personnaliser-lien.ts
+ backend/src/common/helpers/personnaliser-lien.spec.ts
~ backend/src/modules/venues/public-venues.controller.ts (+ spec)
~ apps/admin/src/components/liens-commande-flaix.tsx
```

---

## [0.85.0] — 2026-10-16 — Deux fois le même lien, et personne pour le dire

Question posée : « et si j'ai deux liens identiques en même temps, ou deux fois
le même match dans la saison — Marseille vs Nice ? » Trois cas, observés et non
supposés.

**Le même MATCH deux fois dans la saison** (aller / retour) : aucun problème.
C'est la date qui choisit, le nom n'est qu'une étiquette.

**Deux matchs le MÊME JOUR** : la bascule est automatique. Le lever de rideau
jusqu'à sa fin, puis le match principal — sans intervention.

**Le même LIEN collé sur deux matchs** : défaut réel, et silencieux. Le second
envoyait son public sur la page du premier. Flaix refuse alors la commande — sa
page est liée à SON match — et le client lit un refus qu'il ne comprend pas.

L'écran de saisie avertit désormais, **à la frappe** : lien partagé par
plusieurs matchs, et matchs qui se chevauchent vraiment (en disant lequel
l'application servira). On avertit, on ne refuse pas : un tournoi de trois
jours peut légitimement n'avoir qu'une page, et c'est au club de le savoir.
Les lignes concernées passent en ambre.

**10 tests**, dont celui qui compte le plus : deux matchs qui S'ENCHAÎNENT
n'alertent pas. Signaler le cas normal d'une journée à deux matchs aurait rendu
l'avertissement inaudible.

**807 tests au total.**

```
+ apps/admin/src/lib/alertes-liens.ts
+ apps/admin/src/lib/alertes-liens.spec.ts
~ apps/admin/src/components/liens-commande-flaix.tsx
```

---

## [0.84.0] — 2026-10-16 — Une saison entière, éprouvée (et un défaut de performance)

**20 lieux, 400 événements, six mois, 15 380 vérifications — aucun écart de
comportement.** L'audit traverse les deux changements d'heure, les matchs de
nuit (00h30), les matinaux (07h00), les brouillons et annulés avec un lien
posé, et le samedi où vingt stades jouent en même temps.

Les quatre règles de sécurité, éprouvées sur l'API réelle : match terminé,
suspendu, annulé, pas encore ouvert → **la commande est fermée** dans les
quatre cas.

**UN DÉFAUT DE PERFORMANCE, trouvé et corrigé.** La règle d'ouverture
construisait un `Intl.DateTimeFormat` neuf à chaque appel, quatre par
événement :

| | Avant | Après |
|---|---|---|
| 20 lieux × 20 événements | 100,7 ms | **3,7 ms** |
| 50 lieux × 60 événements | 716,3 ms | **44,2 ms** |
| L'API complète, 20 lieux | 117–210 ms | **27–29 ms** |

Deux corrections sans aucun changement de comportement (les 22 tests passent à
l'identique) : le formateur est gardé par fuseau (réutiliser est 16,5× plus
rapide que reconstruire), et la date de fin — gratuite — est testée avant
l'heure d'ouverture, qui est chère. Au bout de trois saisons, l'immense
majorité des événements sont terminés : on payait le prix fort pour une
réponse connue d'avance.

Ce défaut n'aurait cassé aucun test. Il se serait vu un samedi de championnat,
en accueil, sur vingt lieux à la fois.

**Reste ouvert, sans urgence** : la recherche charge tous les événements de
chaque lieu depuis toujours (1 200 lignes à trois saisons). Le filtre n'est pas
anodin — la confidentialité des lieux privés se décide sur l'ensemble des
événements. Détaillé dans l'audit.

```
+ brain/audits/AUDIT_SAISON_FLAIX_2026-10-16.md
+ backend/scripts/audit-saison.cjs
~ backend/src/common/helpers/fenetre-commande.ts
```

---

## [0.83.0] — 2026-10-16 — Le relais Flaix : un lien par match, et la date qui choisit

**Un lien par événement, collé une fois.** Le club remplaçait LE lien Flaix de
son lieu avant chaque match ; un oubli envoyait le public du samedi sur la page
du mardi. Chaque événement porte désormais le sien (`Event.flaixOrderUrl`), et
c'est la DATE qui décide lequel s'ouvre. On peut saisir la saison six mois à
l'avance.

**Ni deep linking, ni routage dynamique.** Deviner l'adresse à partir d'un
motif tomberait en silence le jour où Flaix change son format. Un lien saisi
est un lien vrai.

**Le lien ouvre à une HEURE fixe, le jour du match** (`Venue.ordersOpenAt`,
« 08:00 » par défaut, dans le fuseau du lieu). Une heure plutôt qu'un délai :
elle ne bouge pas quand l'horaire du match change. L'ouverture des *créneaux de
retrait* se règle dans Flaix. Deux pièges testés : le fuseau et le changement
d'heure (`Intl`, pas un « +2 h » codé en dur), et le match de nuit, qui ouvre à
son coup d'envoi plutôt que le lendemain matin.

La règle vit au serveur : une seule horloge, corrigeable sans build — et le jour
où l'API Flaix remplira le champ toute seule, l'app ne changera pas d'une ligne.

**Un lieu Flaix n'a pas deux portes.** Vu à l'écran : un lieu basculé dont le
match ouvrait trois heures plus tard s'affichait « Ouvert » et renvoyait le
client dans le parcours Break Eat. Il affiche maintenant « Ouvre à 13:57 ».

**La page Flaix s'affiche DANS l'app** (`react-native-webview`), sans barre
d'adresse et sans éjection vers Safari. Le composant est scindé par plateforme
— l'export web utilise une `iframe`, car cette bibliothèque ne rend pas sur le
web et c'est l'export web qui sert les clients sans application. Vérifié : le
bundle web ne contient aucune occurrence de `react-native-webview`.

⚠️ **Les vrais liens sont sur `synertic.net`**, pas `flaixlabs.com`. La garde
anti-hameçonnage aurait refusé les liens officiels. Elle porte les deux
domaines, à deux endroits qui doivent rester d'accord (serveur + WebView).

⚠️ **Dépendance native ajoutée** : la prochaine build EAS est obligatoire, la
WebView ne passe pas par une mise à jour JavaScript.

⚠️ **Avant de déployer** : passer `20261016_lien_commande_flaix`.

**45 tests** (22 fenêtre, 8 service, 5 API, 2 domaines, 5 app, 3 divers).
**797 au total.**

```
+ backend/src/common/helpers/fenetre-commande.ts
+ backend/src/common/helpers/fenetre-commande.spec.ts
+ backend/src/modules/events/dto/definir-liens-commande-flaix.dto.ts
+ backend/prisma/migrations/20261016_lien_commande_flaix/migration.sql
+ backend/prisma/migrations/20261016b_heure_ouverture_commande/migration.sql
+ apps/admin/src/components/liens-commande-flaix.tsx
+ apps/mobile/src/components/relais-flaix.tsx
+ apps/mobile/src/components/relais-flaix.native.tsx
~ backend/prisma/schema.prisma
~ backend/src/modules/events/lien-flaix.ts (+ spec)
~ backend/src/modules/events/events.service.ts (+ spec)
~ backend/src/modules/events/events.controller.ts
~ backend/src/modules/venues/public-venues.controller.ts (+ spec)
~ backend/src/modules/venues/venues.service.ts
~ backend/src/modules/venues/dto/{create,update}-venue.dto.ts
~ apps/admin/src/app/(admin)/events/page.tsx
~ apps/admin/src/app/(admin)/organizations/[id]/page.tsx
~ apps/admin/src/lib/api/admin-client.ts
~ apps/mobile/src/lib/ouverture-lieu.ts (+ test)
~ apps/mobile/src/lib/api/mobile-api.ts
~ apps/mobile/src/screens/flaix-order.screen.tsx
~ apps/mobile/src/screens/venue-discovery.screen.tsx
~ apps/mobile/src/components/app-bottom-bar.tsx
~ apps/mobile/src/navigation/root-navigator.tsx
~ apps/mobile/package.json (react-native-webview)
```

---

## [0.82.0] — 2026-10-12 — La carte d'un lieu, et la photo qui n'existait pas

**Le bouton central se décroche de la barre.** La barre du bas est dessinée en
vecteur, avec un creux concave sous la pastille — impossible à obtenir avec des
bordures arrondies. L'ombre est peinte dans le tracé : une ombre de plateforme
exige un fond opaque, et ce fond est une forme trouée.

**La recherche monte dans le bandeau orange**, avec l'avatar. L'en-tête devient
un bloc plein, la liste commence plus haut.

**Des cartes qu'on voit de loin** : 272 px de large, photo de 168, distance et
cœur posés sur l'image, nom et adresse en pied.

**Le lieu a enfin une photo.** Ce que la carte montrait était le LOGO du club
(`organization.logoUrl`) : invisible en 92 px, tronqué dès qu'on l'agrandit.
Nouveau champ `Venue.photoUrl`, saisissable dans les deux consoles, validé comme
le plan des buvettes (URL http(s), vide → null).

**Une photo se remplit, un logo se centre** — `lib/visuel-lieu.ts`, fonction
pure partagée par la carte et la tuile de favori, qui inversent volontairement
l'ordre : dans 56 px, un écusson se reconnaît, un bout de pelouse non.

⚠️ **Avant de déployer** : passer `20261012_photo_du_lieu`. Sans la colonne, la
recherche de lieux échoue — c'est l'écran d'accueil.

12 tests (10 mobile, 2 backend). **755 au total.**

```
+ apps/mobile/src/lib/visuel-lieu.ts
+ apps/mobile/src/lib/__tests__/visuel-lieu.test.ts
+ backend/prisma/migrations/20261012_photo_du_lieu/migration.sql
~ apps/mobile/src/components/app-bottom-bar.tsx
~ apps/mobile/src/screens/venue-discovery.screen.tsx
~ apps/mobile/src/lib/api/mobile-api.ts
~ backend/prisma/schema.prisma
~ backend/src/modules/venues/public-venues.controller.ts
~ backend/src/modules/venues/public-venues.controller.spec.ts
~ backend/src/modules/venues/venues.service.ts
~ backend/src/modules/venues/dto/create-venue.dto.ts
~ backend/src/modules/venues/dto/update-venue.dto.ts
~ apps/admin/src/app/(admin)/organizations/[id]/page.tsx
~ apps/admin/src/lib/api/admin-client.ts
~ apps/backoffice/src/app/(backoffice)/organizations/[id]/page.tsx
~ apps/backoffice/src/lib/api/backoffice-client.ts
```

---

## [0.81.0] — 2026-10-11 — Les réglages qui promettaient ce qui n'existe pas

Un audit chirurgical du 10/10 cherche autre chose que des erreurs de logique :
**des réglages activables dont le parcours n'est pas livré**. Un bouton qui
promet ce qui n'existe pas est un défaut, même si aucune ligne n'est « cassée ».

**« Mes commandes » ne faisait rien.** L'action de l'accueil white-label était un
no-op, avec un commentaire affirmant que l'écran n'existait pas — alors qu'il
existe. Un club pouvait poser un bouton mort dans son interface.

**Flaix activable, parcours non livré.** `flaixEnabled` sans `flaixVenueId`
envoyait le client dans un cul-de-sac, sans retour vers la commande du lieu. Un
réglage à moitié rempli ne change plus le parcours, et l'écran d'attente offre
une sortie.

**`flaixTakeover` éteignait le lieu.** Ce second interrupteur remplaçait tout
l'accueil par « à venir » : un club qui cochait la case privait ses clients de
carte, de buvette et de panier. L'app l'ignore, et l'interrupteur est DÉSARMÉ
dans l'admin — visible pour annoncer ce qui arrive, impossible à armer.

**Flaix ne dépasse plus le comptoir.** Le statut de Flaix écrasait celui du
service sans condition : annoncée « prête » trop tôt, la commande envoyait le
client devant un comptoir qui ne l'attendait pas. En attendant la décision
produit, la règle la moins coûteuse s'applique — ne jamais annoncer un état plus
avancé que le service. Flaix garde le retard et l'annulation, qu'elle seule
connaît.

**Le poste opérateur a enfin des tests** (12) : la boucle de déconnexion
(`reload()` sur 401, qui faisait « sauter » l'écran au montage), la course au
renouvellement, le numéro crié au comptoir avec son repli et le cas du zéro, et
chaque transition sur sa route.

**L'export web entre en CI.** Le `build` du mobile n'étant qu'un `tsc --noEmit`,
la CI ne construisait jamais le livrable que Vercel publie. Job dédié, mêmes
variables que `vercel.json`, et un contrôle qui compte : `test -f
dist/index.html` — l'audit avait observé un export qui s'arrête à 84,6 % sans
rien écrire, donc un code de sortie ne suffit pas.

**Lint entièrement propre**, `src` et `test`, dans les cinq paquets.

`+ apps/operator/jest.config.js` `+ apps/operator/src/lib/api/orders-client.spec.ts`
`~ .github/workflows/ci.yml` `~ live-activity.service.ts` (+ spec)
`~ event-home.screen.tsx` `~ venue-discovery.screen.tsx` `~ flaix-order.screen.tsx`
`~ appearance/page.tsx` `~ api-essai-local.js` `~ REPRISE.md`
736 tests : 690 backend, 12 mobile, 12 back-office, 12 operator, 10 admin.
Plus 12 suites / 117 tests d'intégration sur base réelle.

---

## [0.80.0] — 2026-10-09 — Les apps web ont enfin des tests

Le dossier de clôture nommait ce P3 en premier : admin, operator et back-office
n'avaient **aucun** test automatisé. On commence par les deux endroits où le
risque est concentré — la session et son renouvellement.

**Pourquoi là.** Une session qui casse ne produit pas d'erreur visible : elle
renvoie au login, ça ressemble à un problème d'identifiants, et on cherche du
côté des comptes. Les deux défauts déjà payés sur ce terrain le disent assez :
le back-office ne gardait pas son jeton de renouvellement (phase 54), et le
panneau d'admin renouvelait en parallèle — le serveur consomme le jeton au
premier usage, donc la seconde requête recevait un refus qui effaçait toute la
session, organisation choisie comprise. Les deux correctifs tenaient ; rien ne
les gardait.

**22 tests**, dans l'ordre des priorités demandées (connexion, renouvellement,
permissions) : le jeton de renouvellement conservé, `clearSession` qui emporte
toutes les clés — dont l'organisation choisie côté admin, qui était oubliée —, un
401 qui renouvelle puis rejoue avec le jeton neuf, **un seul** renouvellement
pour plusieurs 401 simultanés, un 401 persistant annoncé comme un refus d'action
et non une expiration, un onglet voisin qui ne déconnecte pas celui-ci, et une
connexion refusée qui n'est pas une session expirée.

**Preuve du filet, pas confiance.** En retirant la conservation du jeton de
renouvellement, six des douze tests du back-office tombent ; en retirant le
partage du renouvellement de l'admin, le test des 401 simultanés tombe, et lui
seul.

**Ce qui explique le trou** : les deux apps n'avaient pas de script `test`, donc
`turbo test` les sautait **en silence**. Une suite absente ne fait pas rougir une
CI. Elle lançait deux tâches, elle en lance quatre.

Et un test écrit en chemin ne prouvait rien — sa doublure répondait 200 au
premier appel, donc aucun 401 et aucun renouvellement. Seule l'assertion sur le
jeton l'a révélé. À retenir : un test qui passe du premier coup sur un chemin
d'erreur mérite qu'on vérifie qu'il emprunte bien ce chemin.

`+ apps/backoffice/jest.config.js` `+ apps/backoffice/src/lib/api/backoffice-client.spec.ts`
`+ apps/admin/jest.config.js` `+ apps/admin/src/lib/api/admin-client.spec.ts`
`~ apps/backoffice/package.json` `~ apps/admin/package.json` `~ pnpm-lock.yaml`
718 tests : 684 backend, 12 mobile, 12 back-office, 10 admin. Plus 12 suites
d'intégration / 117 tests sur base réelle.

---

## [0.79.0] — 2026-10-05 — Réponse à la demande de clôture d'audit

Un dossier de clôture (Codex, 04/10) demande de confirmer six points avant de
considérer l'audit comme soldé. Chacun est **vérifié**, pas affirmé, et la
réponse est écrite dans `brain/audits/REPONSE_CLOTURE_2026-10-05.md`.

**Deux points ne sont pas acquis**, et le premier commande les autres :

- **les commits ne sont pas poussés.** `main` est en avance de huit commits sur
  `origin/main` : les phases 53, 54, 55 et cette clôture. La CI n'a donc jamais
  exécuté une seule de ces corrections, et aucun déploiement ne les porte. Un
  `git push` déclenchera la CI **et** les déploiements automatiques — c'est une
  décision, pas une formalité ;
- **les scénarios sensibles ne sont pas éprouvés sur la cible.** Ils le sont sur
  PostgreSQL réel avec les migrations de production ; Railway, non.

**Ce qui est acquis et prouvé :** le job de CI est conforme (migrations avant
tests, Postgres 16 avec attente de disponibilité, aucun `needs` qui le
court-circuite), et la suite **ne peut pas** tourner sur une base non désignée —
sans `DATABASE_URL_TEST`, les 12 suites s'ignorent (117 tests sautés, aucune
connexion ouverte).

**Le remboursement n'avait que des tests unitaires** : il a maintenant les siens
sur base réelle. Rendre la part d'UN convive ne rembourse pas la tournée ; quand
tous le sont, elle l'est ; le statut de la commande ne bouge pas — une commande
remboursée a bien été servie ; un rejeu du webhook n'inscrit qu'un mouvement.

**Textes périmés synchronisés**, comme demandé. Méthode retenue : les documents
d'ÉTAT (`REPRISE.md`) se réécrivent, les documents de RÉCIT (le manuel)
s'annotent — la phrase périmée de la phase 54 est gardée au passé sous un
encadré daté. Un manuel qui se corrige en silence cesse d'être relisible.
L'ancien rapport d'audit porte désormais un en-tête « DOCUMENT HISTORIQUE »,
pour qu'on ne retraite pas d'anciens défauts comme s'ils étaient toujours là.

**Deux faux échecs corrigés au passage**, trouvés en relançant la suite cinq
fois. Le port du conteneur d'essai (55432) était tombé dans une plage réservée
par Windows pour WSL : le conteneur perdait sa liaison et les douze fichiers
échouaient d'un coup sur un `PrismaClientInitializationError` — ça ressemble à
une panne de code et n'en est pas. Base recréée sur le port **15432**, cause
documentée (ces plages changent au redémarrage). Et les identifiants uniques des
tests pouvaient collisionner **entre fichiers** — Jest donne à chacun son propre
compteur repartant de zéro — ce qui faisait échouer la réinscription par e-mail
d'`archives.int-spec.ts` sur une adresse déjà prise. Trois passages consécutifs
à 117/117 depuis.

`+ brain/audits/REPONSE_CLOTURE_2026-10-05.md`
`+ brain/audits/DOSSIER_AUDIT_CLOUD_CODE_2026-10-04.docx`
`+ backend/test/integration/remboursement.int-spec.ts`
`~ brain/audits/AUDIT_2026-09-30_par-phase.md` `~ brain/ENGINEERING_MANUAL.md`
`~ REPRISE.md`
12 suites d'intégration / 117 tests, 684 unitaires, 12 mobile.

---

## [0.78.0] — 2026-10-01 — Les tests d'intégration, lancés et mis en CI

Le moteur Docker relancé, la suite d'intégration passe sur une vraie base — et
la CI la lance désormais elle-même. Elle ne lançait que `turbo test` : les tests
d'intégration ne tournaient que quand quelqu'un y pensait, alors que c'est
précisément là que vivent les règles de suppression, les index uniques et les
contraintes CHECK qu'une doublure ne voit pas.

Le nouveau job monte un Postgres 16, applique les **migrations de production**
(et non `db push` : c'est leur SQL qu'on veut éprouver) puis lance la suite.

**Trois ajouts**, sur ce que seule la base peut démontrer :

- **l'ardoise** : l'index unique refuse une seconde commande sur la même
  tournée, les ardoises ouvertes ne se gênent pas, la revendication
  `OPEN → SENDING` n'est gagnée qu'une fois sur deux appels **simultanés
  réels**, et la ronde rattrape un envoi interrompu sans jamais rembourser une
  tournée en train de partir ni une ardoise qui porte déjà sa commande ;
- **la fidélité** : l'invariant du registre — la somme des mouvements égale
  toujours le solde — vérifié après chaque opération, et deux paniers du même
  client qui ne peuvent pas dépenser les mêmes points ;
- **le contenant dormant** : invisible aussi aux lectures publiques.

Deux doublures devenues fausses ont été corrigées au passage : elles rendaient
un tableau là où `ensureTodaySlots` renvoie maintenant `{ journee, creneaux }`,
ce qui désactivait silencieusement le filtre de date dans deux tests.

`+ .github/workflows/ci.yml` (job `integration`)
`+ backend/test/integration/ardoise-envoi.int-spec.ts`
`+ backend/test/integration/fidelite-reservation.int-spec.ts`
`~ contenant-dormant.int-spec.ts` `~ cloisonnement.int-spec.ts`
`~ statut-organisation.int-spec.ts`
11 suites d'intégration / 110 tests, 684 unitaires, 12 mobile.

---

## [0.77.0] — 2026-10-01 — Second passage d'audit

Trois défauts, dont **un ouvert par la correction précédente** — le cas le plus
instructif.

**L'envoi d'ardoise pouvait rester bloqué « en cours ».** La phase 53 avait fait
de l'envoi une revendication (`OPEN → SENDING`) ; elle a donc créé un état dont
personne ne sortait. Serveur tombé entre l'encaissement et la création de la
commande, l'ardoise restait en SENDING avec de l'argent pris et aucune commande.
Deux corrections : le lien vers la commande est écrit DANS la transaction de la
commande (sinon une panne entre les deux laissait une commande que l'ardoise
ignorait — et la ronde aurait remboursé des convives déjà servis), et une ronde
de cinq minutes rembourse les ardoises SENDING depuis plus de dix minutes et sans
commande, puis les marque FAILED.

**Les remboursements n'étaient jamais enregistrés.** L'app savait les AFFICHER
depuis la phase 44, l'API renvoyait déjà `paymentStatus`, et aucun code n'écrivait
jamais `REFUNDED` : un remboursement fait depuis Stripe ne se voyait nulle part.
`charge.refunded` est traité ; l'état de la commande est recalculé depuis TOUTES
ses lignes de paiement (une tournée partagée en compte une par convive), et le
STATUT de la commande ne bouge pas — une commande remboursée a bien été servie.

**Le contenant dormant restait lisible publiquement.** La phase 53 l'endort, ce
qui ferme le panier ; mais la lecture publique ne regardait pas son statut. Un
ancien lien affichait encore le lieu et ses produits, avec un bouton qui échouait
au moment de commander. La règle est posée dans `canAccessEvent`, passage obligé
des lectures publiques et du panier — qui gagne au passage ses sept premiers
tests.

**Flaix** reste un stub assumé : les trois fonctions signalées n'ont aucun
appelant, et l'en-tête du service le dit maintenant noir sur blanc.

`~ order-splits.service.ts` `~ orders.service.ts` `~ stripe-webhooks.service.ts`
`~ groups.service.ts` `~ flaix.service.ts`
`+ groups.service.spec.ts`
684 tests unitaires (18 nouveaux), 12 mobile.

---

## [0.76.0] — 2026-10-01 — Les neuf défauts P2 de l'audit

Trois familles : du cloisonnement entre équipes, des règles écrites deux fois
qui avaient divergé, et des écritures qui laissaient des traces en cas de refus.
Un fil conducteur : **chaque règle devient une fonction partagée**.

**Un poste épinglé à une buvette agissait sur les autres.** L'opératrice du Nord
pouvait retirer de la carte un produit du Sud ou fermer ses créneaux : elle est
membre du club, et son rôle l'autorise. Pas une intrusion — il faut un compte du
club — mais le service d'une autre équipe qui s'arrête en pleine mi-temps.
`requirePorteeBuvette` porte la règle, déjà appliquée au temps réel, désormais
au stock, aux créneaux et aux produits. Un créneau PARTAGÉ échappe aussi à un
poste épinglé : il déciderait pour tout le lieu.

**La journée des créneaux se calculait de deux façons** : jour local du lieu à
l'écriture, jour UTC à la lecture. Entre minuit et 2h, les créneaux qui venaient
d'être créés étaient invisibles et ceux de la veille remontaient.
`ensureTodaySlots` renvoie maintenant LA journée employée — il n'y a plus deux
formules à faire coïncider.

**Les modèles récurrents étaient matérialisés dans tout événement du lieu.** Le
soir d'un match, la liste du club se garnissait d'heures qu'il n'avait pas
saisies et qu'il ne pouvait pas faire disparaître. Seul le conteneur permanent
est servi.

**Deux chiffres d'affaires pour le même mois.** Les stats du club, le fichier
client et la fréquentation excluaient les commandes annulées ; le back-office les
comptait. `perimetreCa()` porte la règle, et sa signature interdit à l'appelant
d'écraser `status` ou `paymentStatus`.

**Le back-office perdait la session au bout de quinze minutes.** Le serveur
renvoyait un jeton de renouvellement depuis toujours, personne ne le gardait. Le
mécanisme du panneau d'admin est repris tel quel, avec ses deux corrections déjà
payées (un seul renouvellement partagé, et l'onglet voisin qui ne déconnecte pas
les autres).

**L'invitation laissait un compte orphelin.** Le compte était créé avant les
contrôles : un refus laissait en base un compte avec un mot de passe provisoire
choisi par quelqu'un d'autre, sans appartenance. Tout ce qui peut refuser passe
avant, et le compte et l'appartenance naissent dans la même transaction.

**La course du journal des webhooks Stripe.** Deux livraisons du même
encaissement tentaient toutes deux l'insertion ; la seconde recevait une
violation d'unicité et le webhook répondait 500 pour un doublon EMPÊCHÉ.
`createMany` + `skipDuplicates` laisse la base trancher — et le chemin normal ne
fait plus qu'une requête au lieu de deux.

**Le webhook Flaix écrivait des identifiants non vérifiés.** La signature HMAC
prouve l'origine du message, pas la cohérence de son contenu : un `slotId` ou un
`pickupPointId` d'un autre événement déplaçait silencieusement le retrait d'un
client. Les contrôles du panier deviennent partagés
(`assertCreneauCompatible`, `assertPointDeRetraitCompatible`).

`+ backend/src/common/helpers/portee-buvette.ts`
`+ backend/src/common/helpers/perimetre-ca.ts` (+ son spec)
`+ backend/src/common/helpers/retrait-compatible.ts`
`~ jour-de-service.ts` `~ stock.service.ts` `~ slots.service.ts`
`~ slot-templates.service.ts` `~ public-events.controller.ts`
`~ products.service.ts` `~ backoffice.service.ts` `~ stats.service.ts`
`~ clients.service.ts` `~ frequentation.service.ts`
`~ organizations.service.ts` `~ stripe-webhooks.service.ts`
`~ flaix-webhook.service.ts` `~ cart.service.ts`
`~ apps/backoffice/src/lib/api/backoffice-client.ts` `~ app/login/page.tsx`
666 tests unitaires (21 nouveaux, ceux du cloisonnement, de l'invitation et de
Flaix vus échouer sur le code d'avant), 12 mobile.

---

## [0.75.0] — 2026-09-30 — Les cinq défauts de l'audit

Un audit du dépôt avait classé cinq défauts « à corriger avant production ».
Tous les cinq touchent une frontière : entre deux clubs, entre deux états d'un
lieu, ou entre l'argent pris et la commande servie.

**Les créneaux d'un autre club se lisaient.** `GET /events/:eventId/slots` et
`/slots/:id` étaient authentifiés mais ne vérifiaient ni l'appartenance au club
ni la cohérence entre l'événement de l'URL et le créneau : `findOne` cherchait
par identifiant SEUL. Un compte connecté pouvait lire le rythme de service d'un
autre club en devinant un UUID, et `/events/A/slots/B` rendait le créneau B même
s'il appartenait à l'événement X. L'événement de l'URL devient contraignant.

**Le conteneur d'un lieu permanent restait commandable.** En repassant en mode
événementiel, son événement invisible était conservé — les commandes y sont
rattachées — mais restait ACTIVE, donc payable par un ancien lien profond alors
qu'il n'apparaissait dans aucune liste. Il est maintenant ENDORMI (`PAUSED`) à
la sortie du mode permanent, et RÉVEILLÉ au retour — sans ce réveil, un
aller-retour laissait un lieu ouvert en continu incapable de prendre une
commande.

**L'ardoise pouvait encaisser sans commande, et créer deux tournées.**
`envoyer` encaissait, créait la commande, puis fermait l'ardoise : une création
qui échouait laissait l'argent pris et l'ardoise « ouverte ». Deux appuis
simultanés lisaient tous les deux `OPEN` et créaient deux commandes. L'envoi
devient une revendication atomique (`OPEN → SENDING`), `orderId` devient UNIQUE,
et si la commande ne peut pas naître **tout le monde est remboursé**
(`refundPaymentIntent`, qui n'existait nulle part, avec `reverse_transfer`).
`annuler` rembourse aussi les parts déjà encaissées.

**L'ardoise ne décrémentait aucun stock.** Une tournée de dix bières laissait
l'étagère intacte. Le décrément du chemin Stripe devient une méthode partagée,
appelée par les deux chemins.

**Fidélité : paiement confirmé, commande refusée.** Les points étaient débités
dans la transaction de création de commande, donc après Stripe : s'ils avaient
été dépensés entre-temps, la commande était annulée alors que la carte était
débitée. Ils se RÉSERVENT maintenant au départ du paiement (`HOLD`), et la
réservation devient la dépense à la création (`HOLD → REDEEM`) sans retoucher au
solde — une étape qui ne peut plus échouer. Une ronde toutes les cinq minutes
rend les réservations des paniers expirés.

`+ prisma/migrations/20260930_ardoise_envoi_atomique`
`+ prisma/migrations/20260930_fidelite_reservation`
`+ backend/test/integration/contenant-dormant.int-spec.ts`
`~ slots.service.ts` `~ slots.controller.ts` `~ venues.service.ts`
`~ order-splits.service.ts` `~ orders.service.ts` `~ loyalty.service.ts`
`~ cart.service.ts` `~ stripe.service.ts` `~ schema.prisma`
`~ apps/mobile/src/screens/split.screen.tsx` `~ src/lib/api/mobile-api.ts`
645 tests unitaires (24 nouveaux), 12 mobile. Tests d'intégration à relancer
quand la base de test est disponible.

---

## [0.74.0] — 2026-09-23 — La cloche, le ✓ et les commandes terminées

**La cloche restait muette.** Le compte des non-lues n'était relu qu'à la
connexion, à l'arrivée d'un push application OUVERTE, et en repassant par
l'accueil. Un push reçu application fermée ne déclenche aucun écouteur : le
client voyait la bannière, puis une cloche éteinte. Trois relectures ajoutées —
retour au premier plan, toutes les cinq minutes application ouverte, ouverture
d'une notification touchée. La cadence de cinq minutes compte surtout pour qui a
REFUSÉ les notifications système : aucun push ne lui parviendra jamais. La
cloche s'allume elle-même, pleine et orange, en plus du chiffre.

**Le ✓ apparaît dès que la commande est PRÊTE**, et non plus seulement une fois
récupérée : c'est le moment où le client doit savoir qu'elle l'attend. L'onde
verte distingue les deux.

**Mes commandes, en deux sections.** Une commande récupérée affichait encore les
trois étapes pleines, comme une commande en cours. Le résumé des étapes ne
s'affiche plus que pendant l'attente, et la liste est coupée : « En cours »,
puis « Terminées ». Avant, une commande récupérée hier pouvait passer devant
celle qu'on attend au comptoir.

`~ apps/mobile/App.expo.tsx` `~ src/components/app-bottom-bar.tsx`
`~ src/components/pastille-suivi.tsx` `~ src/screens/order-history.screen.tsx`
621 tests unitaires, 89 d'intégration, 12 mobile.

---

## [0.73.0] — 2026-09-23 — Des chiffres qui ne se recoupent pas

Les cartes de « Mes clients » se chevauchaient : « Visiteurs uniques » contenait
les connectés, qui contenaient les nouveaux, qui contenaient ceux qui avaient
commandé. **Une même personne pouvait être comptée quatre fois.**

Deux chiffres seulement s'additionnent désormais, et ne se recoupent jamais :
**Visiteurs anonymes** (téléphones venus sans qu'aucun compte ne s'y connecte)
et **Clients connectés** (comptes différents, comptés une fois sur la période).
Un téléphone qui se connecte en cours de route bascule du côté des connectés.

« Nouveaux visiteurs » et « Ont commandé » sont des PARTS de ces deux chiffres,
et l'intitulé le dit. On ne peut pas commander sans être connecté : « Ont
commandé » ne contient jamais d'anonyme. Sous cette carte, **« dont X nouveaux
clients »** — ceux dont c'est la première commande chez ce club, calculé sur les
commandes et non sur la découverte de l'app.

Vocabulaire : « visites » a été essayé puis abandonné (trop proche de
« visiteurs »), « passages » revient et ne figure plus que dans l'aide.

`~ backend/src/modules/frequentation/frequentation.service.ts`
`~ apps/admin/src/app/(admin)/clients/page.tsx` `~ src/components/jour-par-jour.tsx`
621 tests unitaires (+3), 89 d'intégration.

---

## [0.72.0] — 2026-09-21 — Le détail jour par jour

« Quel jour avons-nous eu le plus de monde ? » — une somme sur 30 jours noie la
réponse. Chaque jour de la période a sa ligne : matchs du jour, visiteurs avec
une barre pour repérer le pic, nouveaux, ont commandé, commandes, CA TTC. Le
jour le plus fréquenté est annoncé en tête.

Le jour est le **jour de SERVICE du lieu** (bascule à 4 h, heure du lieu), le
même que la numérotation des commandes : découpé à minuit UTC, la fin d'un match
du soir partait sur le lendemain. Avant la mise en service de la mesure
(18/09/2026), le tableau écrit « Fréquentation non mesurée à cette date » —
trois zéros diraient que personne n'est venu.

`+ apps/admin/src/components/jour-par-jour.tsx`
`~ backend/src/modules/frequentation/frequentation.service.ts`
618 tests unitaires (+10), 89 d'intégration (+6).

---

## [0.71.1] — 2026-09-21 — Deux compteurs qui mentaient

**Nouveaux visiteurs.** À chaque lancement, l'app signale d'abord une ouverture
SANS lieu (l'écran d'accueil). Le calcul prenait cette toute première ligne : la
colonne « Nouveaux » d'un lieu restait donc toujours à zéro, pendant que la
carte du haut comptait tout appareil ouvert pour la première fois dans la
période, où qu'il ait découvert l'application. La règle est maintenant la même
partout : le premier LIEU jamais ouvert est chez ce club.

**Passages.** La fenêtre de trente minutes existe pour que dix allers-retours
comptent pour un passage ; le tableau additionnait les écrans vus. Un passage =
un appareil dans une demi-heure.

**Un départage au hasard.** Deux lieux ouverts dans la même demi-heure ont la
même fenêtre, et PostgreSQL choisissait le « premier » au hasard — un essai
passait ou échouait selon le tirage. `created_at` tranche désormais.

`~ backend/src/modules/frequentation/frequentation.service.ts`
`~ apps/admin/src/app/(admin)/clients/page.tsx`
608 tests unitaires, 83 d'intégration (+4 qui échouaient avant correction).

---

## [0.71.0] — 2026-09-21 — L'anneau de suivi autour de l'éclair

La pastille centrale dit où en est la commande depuis TOUS les écrans : jaune au
tiers (reçue), orange aux deux tiers (préparation), vert plein (prête, avec une
onde verte), vert plein et ✓ (récupérée), bleu et flèche (remboursée en
totalité). L'éclair prend la même couleur, en fondu, et flotte en permanence.

**Des paliers réels, jamais de pourcentage inventé** : on ne sait pas si une
préparation en est à 30 ou à 50 %. Avec deux commandes en cours, l'anneau suit
la plus avancée. Le ✓ et le bleu s'effacent dix minutes après.

**L'éclair est un vecteur.** Le fichier Canva fourni était un SVG qui
enveloppait une image : son contour a été retracé en 31 sommets et vérifié par
superposition (`logo/eclair-vectorise.svg`).

**Piège trouvé en vérifiant** : sur le web, les valeurs animées passées à un
tracé SVG ne se mettent pas à jour — l'anneau restait au tiers, l'éclair restait
jaune. Les transitions passent par de simples valeurs d'état, image par image.

Le réseau ne travaille que pendant une commande en cours. « Réduire les
animations » est respecté. Nouvelle dépendance native : `react-native-svg`.

`+ apps/mobile/src/components/pastille-suivi.tsx` `+ src/lib/suivi-commande.ts`
`+ src/lib/use-etat-pastille.ts` `+ src/store/suivi.store.ts`
`+ src/lib/__tests__/suivi-commande.test.ts` `- assets/eclair-neon.png`
608 tests unitaires, 81 d'intégration, **12 mobile** — le Jest mobile ne tournait
pas du tout avant (préréglage React Native incompatible pnpm).

---

## [0.70.0] — 2026-09-21 — Les rapports Flaix, à un clic

Les rapports d'événements vivent chez Flaix, derrière les identifiants du
directeur, et chaque rapport a sa propre adresse. Deux accès depuis le tableau
de bord : une entrée de menu vers la page de connexion Flaix, et sur la fiche
d'un événement une carte où l'on colle l'adresse du rapport de CE match — un
bouton l'ouvre, et le match est marqué dans la liste.

**Une route à part** (`PATCH …/events/:id/rapport-flaix`) : la modification
ordinaire refuse un événement terminé, or le rapport arrive après le match.

**Seuls les liens https vers `flaixlabs.com` passent.** Le bouton mène à une
page où le directeur tape son mot de passe : un domaine qui l'imite
(`flaixlabs.com.pirate.fr`) en ferait un piège. Identifiants dans l'adresse
refusés ; la base exige https de son côté. Break Eat ne stocke jamais les
identifiants Flaix, et le lien ne sort pas vers l'app cliente.

`+ backend/src/modules/events/lien-flaix.ts` (+ `lien-flaix.spec.ts`)
`+ dto/definir-rapport-flaix.dto.ts` `+ migration 20260921_rapport_flaix`
`+ apps/admin/src/components/rapport-flaix.tsx`
614 tests unitaires (+6), 89 d'intégration (+6).

---

## [0.69.0] — 2026-09-19 — Une barre du bas à cinq places

Lieux · Panier — la pastille — Alertes · Profil. Les alertes et le profil
n'étaient que deux icônes du bandeau orange de l'accueil : depuis le panier ou
une commande, le client ne pouvait pas les atteindre. Ils le suivent désormais
partout, avec deux compteurs — articles au panier, notifications non lues.

Au centre, l'éclair de la marque remplace le logo : un logo répété à chaque
écran ne dit pas ce que le bouton FAIT.

Au passage, le bouton « Clique ici pour nous avertir… » débordait de sa pilule :
deux lignes forcées de longueur voisine, icône de main retirée, marge latérale
ajoutée.

`~ apps/mobile/src/components/app-bottom-bar.tsx`
`~ src/screens/venue-discovery.screen.tsx` `~ src/screens/order-history.screen.tsx`
608 tests unitaires, 81 d'intégration.

---

## [0.68.2] — 2026-09-19 — Le contrat signé, lisible sans le télécharger

Section **Documentation** du tableau de bord manager : le club dépose son
contrat signé en PDF, le relit dans la page sans le télécharger, en garde
plusieurs, en supprime.

Le contenu vit dans la base (`BYTEA`) plutôt que dans un stockage objet : un
contrat par club, quelques méga-octets, et surtout **aucune adresse publique** —
la lecture passe par la même authentification que le reste, sans lien signé à
faire expirer.

Le type est vérifié sur le CONTENU (`%PDF-`), pas sur ce que le navigateur
annonce. La borne de 10 Mo est posée dans l'intercepteur ET dans la base. Le
filtre porte sur le document et sur le club : connaître un identifiant ne donne
pas accès au contrat d'un autre. Réservé aux rôles de direction.

`+ backend/src/modules/documents/` `+ migration 20260919_documents`
`+ apps/admin/src/app/(admin)/documentation/page.tsx`
`+ backend/test/integration/documents.int-spec.ts`
608 tests unitaires, 81 d'intégration (+8).

---

## [0.68.1] — 2026-09-18 — L'orange vif devient #FD4000

Sur les cinq surfaces à la fois : application, Live Activity, poste opérateur,
back-office, tableau de bord manager, et les deux pages servies par l'API (le
reçu et le retour de paiement).

La même couleur s'écrivait de trois façons — `#FC4002`, `rgba(252, 64, 2, …)`
pour les ombres et les voiles, et des fractions dans le Swift de la Live
Activity. N'en traiter qu'une aurait laissé deux nuances côte à côte.

Non touchés : `orangeDark` et `orangeSoft`, qui sont des nuances distinctes et
non l'orange vif ; les journaux (ce fichier compris), qui racontent ce qui était
vrai à leur date ; et `phases de DEV/`, générateurs historiques qu'aucun build
n'exécute.

---

## [0.68.0] — 2026-09-18 — Chaque club lit ses données lui-même

**« Mes clients »**, nouvelle page du tableau de bord. Le club choisit son lieu
et sa période, lit ses chiffres, et télécharge son fichier. Personne n'a plus
besoin de se connecter à sa place pour le lui envoyer.

**Le fichier client** se déduit des commandes : qui a commandé chez lui, combien
de fois, pour quel montant, depuis quand, dans quels lieux, et quel produit
revient le plus. Rien de nouveau n'est demandé au client. Le périmètre est celui
de la comptabilité — paiement réussi, commande non annulée — pour que les deux
pages racontent la même histoire. L'opérateur n'y a pas accès : il tient un
comptoir.

**L'export CSV** s'ouvre vraiment dans Excel français : point-virgule, marque
d'ordre UTF-8, fins de ligne CRLF, montants à virgule et colonnes sommables. Une
valeur commençant par `=`, `+`, `-` ou `@` est neutralisée — ces fichiers
portent des noms choisis par les clients, et une formule s'exécuterait chez
celui qui ouvre le fichier.

**La fréquentation**, enfin mesurée : combien de personnes ont ouvert
l'application chez un club, et combien ont fini par commander. Le visiteur qui
regarde la carte et repart n'existait nulle part. Une visite = un appareil, un
périmètre, une fenêtre de trente minutes — dix allers-retours comptent pour une.
La page affiche ses propres limites : ce sont des appareils, pas des personnes.

`+ backend/src/modules/clients/` `+ backend/src/modules/frequentation/`
`+ backend/src/common/helpers/csv.ts` `+ migration 20260918_frequentation`
`+ apps/admin/src/app/(admin)/clients/page.tsx` `+ apps/mobile/src/lib/frequentation.ts`
584 tests unitaires (+29), 50 d'intégration (+6).

---

## [0.67.1] — 2026-09-18 — Apple Pay en attente, et un `null` qui valait vrai

Le certificat Apple Pay est déposé chez Stripe mais **pas activé** : Stripe
prévient que l'activer révoquerait les certificats déjà créés sur cet identifiant
marchand, partagé avec l'application encore publiée. `APPLE_MERCHANT_ID` est donc
retiré de `eas.json` : tant que Stripe ne peut pas déchiffrer les jetons, l'app
ne doit pas proposer Apple Pay — l'échec arriverait après que le client a posé
son doigt. La carte, dans l'app, fonctionne sans lui.

En vérifiant ce retrait, un piège : Expo sérialise `null` en `{}`, **qui est vrai
en JavaScript**. L'app aurait cru avoir un identifiant marchand et ouvert Apple
Pay avec un objet vide — rendant le paiement impossible pour tout le monde. La
clé est maintenant absente quand la variable n'existe pas, et le code n'accepte
qu'une chaîne commençant par `merchant.`.

`~ app.config.js, paiement.native.ts, eas.json`

---

## [0.67.0] — 2026-09-18 — Le paiement entre DANS l'application

La 0.66 avait rendu le retour automatique, mais laissait la page web : le client
voyait toujours `checkout.stripe.com` s'ouvrir, et sortait donc bien de
l'application. Une page hébergée dans une feuille Safari reste une page
hébergée.

La feuille de paiement du SDK Stripe s'ouvre maintenant PAR-DESSUS l'écran, comme
un sélecteur de photos. Pas de navigateur, pas d'adresse, pas de retour à
négocier. Aucun numéro de carte ne traverse notre code — pas davantage qu'avant.

Côté serveur, une `PaymentIntent` remplace la `Checkout Session` sur téléphone.
**Le webhook ne bouge pas d'une ligne** : il écoutait déjà
`payment_intent.succeeded` et lisait `metadata.cartId`. C'est ce qui a rendu la
bascule sûre.

Le navigateur garde la page hébergée — il n'a pas de feuille native. Metro
choisit seul entre `paiement.ts` et `paiement.native.ts` ; l'export web ne
contient aucune trace du SDK natif (vérifié sur le bundle).

⚠️ **À poser sur Railway : `STRIPE_PUBLISHABLE_KEY`** (`pk_test_…` / `pk_live_…`).
Sans elle, l'app retombe sur la page hébergée — le serveur le dit dans ses
journaux, et le contrôle de démarrage la réclame comme les autres.

Apple Pay est câblé et attend son identifiant marchand (`APPLE_MERCHANT_ID`) :
la feuille le propose dès qu'il est posé, et n'en parle pas sans lui — le
demander sans identifiant ferait échouer l'ouverture de la feuille, donc le
paiement. Les trois démarches Apple et Stripe sont écrites dans `REPRISE.md`.
En attendant, la carte fonctionne, dans l'app.

`GET /health` porte enfin `paiementNatif` : vrai quand la clé publiable est
posée. « Est-ce que je paie dans l'app ou sur une page web ? » se constatait
seulement en payant ; la question se répond maintenant de l'extérieur, en une
commande — et jamais en montrant la clé.

`+ apps/mobile/src/lib/paiement.ts` (web) `+ paiement.native.ts` (téléphone)
`+ @stripe/stripe-react-native` + son plugin Expo
`~ stripe.service (createPaymentIntent, reprendreIntention), cart.service (bascule + figerEtEngager), main.ts`

---

## [0.66.0] — 2026-09-18 — Payer sans sortir de l'app, et un reçu qui vaut justificatif

**Le retour du paiement.** La page de Stripe s'ouvrait déjà dans une feuille
Safari intégrée, mais l'app attendait que cette feuille se referme pour aller
chercher la commande — et la fermeture dépendait d'un rebond `breakeat://` lancé
en JavaScript, qu'iOS ignore quand il n'est pas déclenché par un appui. Le
client payait, restait devant une page web « Paiement accepté », et revenait à
la main. Le sondage démarre maintenant EN MÊME TEMPS que l'ouverture de la page,
et c'est lui qui referme la feuille dès que la commande existe. Le mode test de
Stripe n'y était pour rien.

**« BE-00000005 » → « N° 5 ».** Le numéro du jour était lu en base puis jeté au
moment de construire la réponse : l'écran de confirmation et la Live Activity
n'avaient que la référence longue à montrer. Celle-ci reste affichée dessous, en
petit — elle est unique à vie, là où le numéro du jour recommence chaque matin.

**Le reçu.** Il porte désormais le numéro du jour, la référence longue, et
l'adresse du client à qui il est délivré : un ticket anonyme ne se fait pas
rembourser.

**Le bouton d'arrivée** demande au lieu de déclarer. Dans « Mes commandes » :
« Clique ici pour nous avertir lorsque tu es devant le point de retrait ». Sur
l'écran verrouillé et dans l'îlot dynamique, où la place est comptée : « Clique
ici pour nous avertir que tu es là ». Le libellé de la carte est écrit à un seul
endroit, et tient sur une ligne quoi qu'il arrive — un bouton à deux lignes
ferait déborder la Live Activity, qu'iOS coupe alors sans prévenir.

`+ backend/src/modules/orders/recu.service.spec.ts` (5 tests)
`~ cart.service (commandeDuPanier rend dailyNumber), recu.service`
`~ mobile : checkout, order-confirmation, order-history, split, root-navigator`

---

## [0.65.0] — 2026-09-18 — Suspendre un club suspend vraiment

`OrgStatus` existait, le back-office savait le changer, et **aucune ligne ne le
lisait** : un club suspendu restait visible dans l'application, sa carte
s'ouvrait, ses commandes partaient.

Désormais, la suspension ferme quatre portes côté client — la découverte,
l'événement et sa carte (404, comme un événement privé : l'état du compte d'un
club ne regarde pas le public), la création de panier, et le paiement, vérifié
une seconde fois pour qu'un panier ouvert avant la suspension ne se règle pas
après.

Elle ne ferme pas les écrans de l'équipe : les commandes **déjà payées** doivent
pouvoir être préparées et remises. Les deux tableaux portent un bandeau, sinon
l'équipe constaterait un silence sans le comprendre.

`+ backend/src/common/helpers/organisation-ouverte.ts`
`+ backend/test/integration/statut-organisation.int-spec.ts` (7 tests, dont 4
échouent sur le code d'avant)
`~ public-venues, public-events, cart (création + paiement), layouts manager et poste`

---

## [0.64.0] — 2026-09-17 — Produits manquants

Un produit affiché disponible peut ne plus l'être au comptoir : erreur de
gestion, fût vide. Le client le découvrait en arrivant, après avoir attendu.

**Le geste du comptoir.** Sur chaque commande en cours, un bouton « Manquant » :
une touche par ligne, un compteur quand le client en a pris plusieurs, et
« retirer de la carte (HS) » coché d'emblée — si le produit manque pour ce
client, il manquera pour le suivant. Remettre une ligne à zéro annule une erreur
de saisie.

**Ce que voit le client.** La Live Activity passe à « Produit manquant » avec une
**alerte qui allume l'écran** — une mise à jour ordinaire change l'affichage en
silence, ce qui ne suffit pas pour une nouvelle qui demande un geste. Sans Live
Activity active, une notification prend le relais, jamais les deux. Le bandeau
apparaît dans « Mes commandes » et dans le suivi de commande.

**HS.** Le statut existait en base mais aucun écran ne permettait de le poser :
bouton « En vente / HS » par produit dans le dashboard manager, bandeau « Hors
carte » au poste pour remettre en vente — c'est le comptoir qui sait quand un fût
est changé.

Pas de remboursement automatique : il se règle au comptoir, là où le client est
invité à se présenter.

`+ backend/src/modules/orders/produits-manquants.service.ts`
`+ backend/src/modules/products/dto/disponibilite-produit.dto.ts`
`+ backend/test/integration/produits-manquants.int-spec.ts`
`+ apps/operator/src/components/MissingItemsPanel.tsx`, `ProduitsHsBar.tsx`
`+ apps/mobile/src/components/missing-items-banner.tsx`
`~ live-activity (alerte APNs, numéro court, détail du manque), widget Swift`
`~ migration 20260917_produits_manquants (missing_quantity + contrainte CHECK)`

---

## [0.63.0] — 2026-09-16 — Sessions, archivés, supprimés, démonstration

**Le dashboard « sautait » au clic.** Le serveur fait tourner le jeton de
renouvellement : son premier usage le consomme. Une page qui lance deux requêtes
à la fois en demandait deux, et le refus du second était pris pour une session
morte — tout était effacé, organisation choisie comprise. Les trois clients
(manager, opérateur, app) ne lancent plus qu'un seul renouvellement à la fois.
Le même défaut déconnectait un client au retour de Stripe.

**Archiver n'est plus bannir.** Un compte archivé gardait son adresse : la même
personne ne pouvait plus s'inscrire, ni par e-mail ni par Apple. Elle repart
désormais d'un compte NEUF ; l'ancien garde son historique (la comptabilité reste
juste) mais rend son adresse et ses identités. Même règle pour le slug d'une
organisation inactive. Réactiver depuis le back-office reprend l'adresse si
personne ne l'a utilisée, et dit pourquoi sinon.

**La démonstration se purge.** L'ancien passage en caisse créait de vraies
commandes marquées payées sans qu'un centime ne bouge : elles gonflaient le
chiffre d'affaires et la TVA. Le back-office montre le détail par organisation,
puis efface commandes, paiements, mouvements de points (soldes rétablis) et
libère les créneaux.

**Au passage** : `/health` annonce le commit déployé — deux livraisons avaient
paru passées alors qu'elles avaient échoué au démarrage ; le démarrage attend la
base au lieu d'abandonner (P1001) ; Railway ne redéploie plus l'API pour un
commit de documentation.

`+ backend/src/common/helpers/liberation-archives.ts`
`+ backend/test/integration/archives.int-spec.ts` (26 tests)
`+ apps/backoffice/src/components/purge-demo.tsx`
`~ migration 20260916_liberation_archives (archived_email, archived_slug)`

---

## [0.62.0] — 2026-09-07 — La cloche de notifications, et « Continuer avec Apple »

**Les campagnes n'avaient aucun destinataire** : `expo-notifications` n'était pas
installé et la fonction qui enregistre le jeton d'un téléphone n'avait aucun
appelant — les journaux disaient « envoyé à 0 appareil(s) » depuis des jours. Le
jeton s'enregistre après connexion, chaque envoi archive le message, et la cloche
porte un compteur lu au SERVEUR : un compte local ne survivrait ni à une
réinstallation ni au second téléphone du même client.

**Apple.** « Continuer avec Apple » est branché : le jeton est vérifié contre les
clés publiques d'Apple, émetteur ET destinataire. Le rattachement suit le sujet
du fournisseur, jamais l'adresse — et jamais sur une adresse non certifiée, ce
qui donnerait le compte d'un client à qui saurait en déclarer l'adresse. Google
attend ses identifiants ; Facebook ne sera pas branché (son jeton ne certifie pas
l'adresse).

`+ backend/src/modules/auth/social-identity.service.ts`
`+ backend/src/modules/notifications/user-notifications.service.ts`
`+ apps/mobile/src/screens/notifications.screen.tsx`, `lib/push-notifications.ts`
`~ migrations 20260907_notifications_client, 20260907_identites_sociales`

---

## [0.61.0] — 2026-09-06 — Reçu téléchargeable, et un poste par buvette

### Le reçu
Un bouton « Reçu » sur chaque commande, disponible **à tout moment** — y compris
longtemps après le service. C'est un justificatif : il sert souvent une fois la
commande sortie des écrans de suivi, pour une note de frais ou une comptabilité.

Rendu en **HTML**, pas en PDF. Une page s'imprime et s'enregistre en PDF depuis
n'importe quel navigateur, sur téléphone comme sur ordinateur, sans embarquer de
moteur de rendu côté serveur ni de dépendance native côté application. Le client
obtient le même document partout, et le bouton « Enregistrer en PDF / Imprimer »
disparaît à l'impression.

Il porte ce qu'un justificatif doit porter : la buvette, le club, les lignes,
la remise fidélité s'il y en a une, le **détail TVA taux par taux**, le total et
la date. Rien de plus — ni adresse du client, ni moyen de paiement.

**L'accès.** Le reçu s'ouvre dans un navigateur, qui ne porte pas le jeton de
session : l'accès voyage donc dans l'adresse. `POST /orders/:id/recu/lien`
(authentifié, réservé au propriétaire) fabrique un jeton **signé, valable quinze
minutes, n'ouvrant QUE ce reçu**. Le jeton de session, lui, ouvrirait tout le
compte et resterait dans l'historique du navigateur et les journaux du serveur.

Cinq tests gardent cette porte : sans jeton, jeton expiré, jeton d'une AUTRE
commande (sinon il suffirait de changer un numéro dans l'URL), et jeton de
session — qui ne vaut pas laissez-passer même s'il est valide par ailleurs.

### Un poste, une buvette
Le sélecteur de buvette du poste opérateur est retiré. Il ne pouvait pas
fonctionner : le serveur impose de toute façon la buvette du COMPTE
(`membership.supplierId` l'emporte), si bien qu'un poste pouvait afficher un
comptoir et recevoir les commandes d'un autre.

La buvette vient du compte, rattaché dans le back-office. Un compte non rattaché
ne voit rien, et on lui dit pourquoi. Le souvenir du navigateur est supprimé et
effacé au montage : il survivait aux changements d'événement et aux buvettes
recréées, et faisait interroger un comptoir disparu.

### Cloisonnement des comptoirs, verrouillé
Rejoindre un salon temps réel ne vérifiait rien — le commentaire d'origine
invoquait le secret des identifiants, alors que la route publique d'un événement
les publie tous. N'importe quel équipier pouvait écouter le flux du voisin.
L'accès suit maintenant la règle du tableau : membre du club, et son comptoir
s'il y est rattaché. `isolation-buvettes.spec.ts` fige les quatre cas.

### Divers
- Les flèches « retour » de trois écrans ouvraient le **scanner QR**
- « Je suis arrivé » → « Je suis arrivé devant le point de retrait »
- « Nos lieux » retiré du profil
- Carte de commande : buvette en tête, traits de progression arrondis

511 tests au vert.

---

## [0.60.0] — 2026-09-02 — Un stade, un compte Stripe

Le back-office proposait DEUX inscriptions Stripe : une par buvette
(« exploitant extérieur ») et une pour le club. Les deux affichaient « compte
relié » avec un identifiant, et **rien ne disait laquelle recevait l'argent**.
Dans les faits le compte de la buvette primait — donc l'écran « Encaissement »
du club, coché en vert, ne servait à rien pour ce comptoir.

Le compte par buvette existait pour un cas réel mais absent : un food-truck ou
un traiteur tenant un stand et encaissant lui-même. Personne ne l'utilisait. Il
est retiré.

**Désormais : un compte par CLUB, créé dans « Encaissement », et c'est tout.**
`resoudreCompteEncaisseur()` n'a plus de branche — il lit l'organisation, point.

### Ce qui disparaît
- Le panneau « Encaissement — exploitant extérieur » de la fiche buvette
- Les routes `POST /suppliers/:id/stripe/onboarding-link` et
  `GET /suppliers/:id/stripe/status`, leurs méthodes de service, leur DTO
- Les appels client correspondants — les garder aurait laissé croire à une
  fonctionnalité disponible dont le premier clic renvoie un 404
- Le renvoi « Une buvette tenue par un exploitant extérieur ? » au bas de la
  page Encaissement

### Ce qui reste, et pourquoi
Les colonnes `Supplier.stripe*` restent en base, **annotées INERTES dans le
schéma**. Les supprimer effacerait l'historique des clubs déjà inscrits ainsi ;
les relire ferait diverger la recette d'une buvette vers un compte que plus
aucun écran n'affiche. Même traitement que les tables du board opérateur : une
suppression de données se décide, elle ne se fait pas en passant.

### Une lacune corrigée au passage
Le webhook `account.updated` ne mettait à jour que les **buvettes**. L'état du
compte du club n'était donc rafraîchi que si quelqu'un pensait à cliquer
« Vérifier l'état » — un club dont Stripe restreint le compte l'aurait appris
en découvrant que plus personne ne peut payer. Il vise maintenant
l'organisation.

### Côté Stripe, pour le club
Le compte qui encaisse tout est désormais celui affiché dans « Encaissement ».
Les comptes connectés créés par l'ancien parcours par buvette existent toujours
chez Stripe et ne recevront plus rien : à renommer ou à faire rejeter, sous
peine de chercher des paiements dans le mauvais tableau de bord.

488 tests au vert, `tsc` propre, `lint` sans erreur, `next build` vert.

---

## [0.59.1] — 2026-09-02 — Le bouton sous la barre, et les emojis dehors

**« Confirmer la commande » passait derrière la barre d'onglets.** L'écran
Récapitulatif posait son bouton en bas sans réserver la hauteur de la barre
flottante — pastille centrale comprise, qui déborde de 37 px vers le haut. Le
bouton était coupé en deux, et l'appui tombait sur l'onglet. `useBottomBarSpace()`
existait déjà (le panier s'en sert) : l'écran ne l'appelait pas.

**Vingt-six pictogrammes retirés de l'application.** Un emoji est rendu par la
police du système : sa forme, sa couleur et sa taille nous échappent, il change
d'aspect à chaque version d'iOS, et il donne à l'interface l'air d'un brouillon.
Chacun est devenu soit rien, soit une icône vectorielle Ionicons — qui prend la
couleur du thème et la taille qu'on lui donne.

Ce qui disparaît : les décorations de titres (`Commande pour`, `Créneau de
retrait`, `Articles`, `Mes points`, `Votre commande`), le singe qui se cachait
les yeux sur le champ mot de passe, le stade, l'épingle, le panier vide, les
sept états de suivi de commande et les coches.

Deux pièges rencontrés au passage, notés parce qu'ils se reproduiront :

- un style ne portant qu'un `fontSize` appliqué à une `<Ionicons>` **écrase** sa
  prop `size` — l'icône sortait à 48 px quoi qu'on demande. La taille se règle
  sur la prop, pas dans la feuille de style ;
- `styles.icon` reconnaît `styles.iconWrap` si on cherche sans limite de mot :
  un style encore utilisé passerait pour mort, et l'élément perdrait sa mise en
  forme sans que rien n'échoue.

**Un texte redevenu vrai.** La mention sous le total disait « la page s'ouvre
dans ton navigateur, puis tu reviens ici ». Depuis que le paiement s'affiche
dans l'application, c'était faux — et une consigne fausse inquiète plus qu'elle
ne rassure. La fausse carte bancaire « Visa Demo » décorative part avec, reste
d'un mode démo qui n'existe plus.

---

## [0.59.0] — 2026-09-02 — Le paiement revient dans l'application

Quatre symptômes signalés, une seule séance de test : « ça sort de l'app pour
payer », « ça met du temps », « ça ne me renvoie pas sur l'app », « rien ne se
passe, pas de commande, pas de Live Activity ». Deux causes distinctes.

### 1. Le webhook refusait CHAQUE commande payée par carte

Le garde-fou qui relie un paiement à son panier comparait le PaymentIntent reçu
à celui enregistré sur le panier :

```ts
if (cart.paymentIntentId !== paymentIntentId) throw new ConflictException(...)
```

Avec une page de paiement **hébergée**, Stripe crée la Session d'abord et le
PaymentIntent seulement quand le client engage le règlement :
`session.payment_intent` est donc **vide à l'ouverture de la page**. Le panier
était enregistré avec un identifiant vide, le webhook arrivait avec le vrai, et
la comparaison échouait.

Conséquence : **argent encaissé, aucune commande créée**. Rien en cuisine, rien
dans « Mes commandes », donc aucune Live Activity — elle démarre depuis l'écran
de confirmation, qui n'était jamais atteint. Le garde-fou ne refuse désormais
qu'un panier lié à un **autre** paiement, pas un panier qui n'en connaissait
encore aucun. Deux tests couvrent le cas ; l'un d'eux a été vérifié en
réintroduisant volontairement le bug.

### 2. Le paiement quittait l'application, et rien n'y ramenait

`Linking.openURL` catapultait le client dans Safari. Il payait ailleurs, et
`success_url` pointait vers le **site web** — jamais vers l'app. Il revenait
donc à la main, sur une liste de commandes chargée *avant* le paiement.

Trois pièces neuves :

- **`WebBrowser.openBrowserAsync`** — la page Stripe s'affiche dans une feuille
  Safari intégrée, aux couleurs de l'app. Elle reste **hébergée par Stripe** :
  aucun numéro de carte ne traverse notre code, Apple Pay fonctionne toujours.
- **`GET /paiement/retour`** — Stripe n'accepte que du http(s) comme adresse de
  retour : `breakeat://` y serait refusé. Cette page minuscule fait le rebond
  vers l'app, et affiche un bouton si iOS bloque la redirection automatique — on
  ne laisse pas quelqu'un qui vient de payer devant un écran blanc. La
  destination est un choix **fermé** (`app` / `web`), jamais une URL fournie par
  l'appelant : ce serait une redirection ouverte sur notre domaine.
- **`Order.cartId`** + **`GET /carts/:id/commande`** — l'app ne connaît que l'id
  du panier ; le PaymentIntent est créé par Stripe et ne redescend jamais au
  client. Au retour, elle interroge cette route en boucle courte (20 s max)
  jusqu'à ce que la commande existe, puis ouvre l'écran de confirmation — qui
  démarre la Live Activity. `UNIQUE` sur la colonne : un webhook livré deux fois
  devient une erreur bruyante, pas une deuxième tournée en cuisine.

Si les 20 secondes s'écoulent sans commande, l'app le **dit** au lieu d'afficher
une liste vide, et **ne vide pas le panier** : le client a peut-être annulé.

### Nouvelle variable — à renseigner sur Railway

`PUBLIC_API_URL` = `https://breakeat-admin-production.up.railway.app/api/v1`

Elle n'est pas déductible de `PUBLIC_WEB_URL` (le site est sur Vercel, l'API sur
Railway). Absente, Stripe rappellerait `localhost` : le client resterait bloqué
sur la page de paiement, argent débité. `verifierConfigurationProduction()` le
signale au démarrage.

### Fichiers
- `+ backend/src/modules/payments/retour-paiement.controller.ts`
- `+ backend/prisma/migrations/20260902_order_cart_id/migration.sql`
- `~ backend/src/modules/orders/orders.service.ts` — le garde-fou, et `cartId` sur la commande
- `~ backend/src/modules/cart/cart.service.ts` — adresses de retour, `commandeDuPanier()`
- `~ backend/src/modules/cart/cart.controller.ts` — `?plateforme=`, `GET :id/commande`
- `~ backend/src/config/app.config.ts`, `main.ts`, `.env.example` — `PUBLIC_API_URL`
- `~ apps/mobile/src/screens/checkout.screen.tsx` — paiement intégré, attente, confirmation
- `~ apps/mobile/src/lib/hooks/use-deep-links.ts` — `breakeat://paiement` ferme la feuille
- `~ apps/mobile/package.json`, `app.config.js` — `expo-web-browser`

486 tests au vert. `tsc` propre sur les quatre paquets, `lint` sans erreur,
bundle web reconstruit.

**Build 10 nécessaire** : `expo-web-browser` est un module natif, la build 9 ne
le contient pas.

---

## [0.58.0] — 2026-09-01 — La TVA suit le produit, pas le commerçant

La comptabilité dérivait le CA HT d'un taux unique, 10 %, lu dans une variable
d'environnement (`REPORTING_VAT_RATE`). En restauration, ce chiffre n'existe
pas : il y a **trois** taux, et c'est le PRODUIT qui décide lequel s'applique.

| Taux | Ce qui relève de ce taux |
|---|---|
| **5,5 %** | Vente à emporter destinée à une consommation différée — produit conditionné, emballé, vendu fermé (bouteille capsulée, sandwich sous film) |
| **10 %** | Consommation immédiate — le régime ordinaire d'une buvette : sandwich chaud, frites, boisson au gobelet, café |
| **20 %** | Alcools, en toutes circonstances. Et tout ce qui n'est pas alimentaire |

Pour une buvette qui vend de la bière, l'ancien calcul était faux dans les deux
sens : **HT surévalué, TVA collectée sous-évaluée**. Sur 10 000 € encaissés dont
3 000 € de bière, l'écart de base imposable dépasse 100 €. Et une déclaration se
remplit **taux par taux** — jamais en moyenne.

### Le taux vit sur le produit, et se fige à la commande
`Product.vatRateBps` (points de base entiers : 550 / 1000 / 2000 — 5,5 % n'a pas
d'écriture exacte en virgule flottante, et une TVA arrondie de travers ne passe
pas devant un comptable). `OrderItem.vatRateBps` et `OrderSplitUnit.vatRateBps`
en gardent une **copie figée**, comme le prix : corriger le taux d'un produit
demain ne doit pas réécrire la comptabilité d'hier.

`DEFAULT 1000` sur les trois colonnes : les lignes déjà en base reprennent
exactement le taux qui servait à les déclarer. **Les chiffres d'hier restent les
chiffres d'hier.**

### Un seul endroit qui sait compter
`common/helpers/tva.ts` — les trois taux, leurs libellés, la dérivation HT, et
`ventilerTva()` / `ventilerSurTotal()`. La remise fidélité est répartie **au
prorata** de chaque taux (une remise commerciale qui ne vise aucun produit
réduit proportionnellement chaque base imposable ; l'imputer sur le seul taux à
20 % minorerait la TVA due). Le reste d'arrondi va à la tranche la plus lourde,
si bien que **la somme des tranches redonne toujours le total exact** — un
tableau dont les lignes ne totalisent pas le pied est un tableau qu'on ne peut
pas déposer. 10 tests, dont un balayage d'arrondis.

`common/helpers/ventilation-commandes.ts` fait la lecture en base, partagée par
`StatsService` (tableau de bord club) et `BackofficeService` (plateforme) : les
deux écrans doivent tomber sur le même chiffre pour le même périmètre.

### Comptabilité — le tableau qui sert à déclarer
Nouveau bloc **« TVA par taux »** : part du CA, CA TTC, CA HT (base imposable) et
TVA collectée, une ligne par taux. Il suit la vue affichée — « par période » lit
la fenêtre choisie, « par événement » lit tout l'historique.

La vignette « TVA collectée » ne dit plus « ≈ 10 % » mais liste les taux
présents. Les colonnes CA HT des tableaux par période / par événement restent
indicatives, et le disent.

### Saisir le taux là où on saisit le produit
- **Assistant de configuration** : une colonne TVA dans le tableau des produits.
  Les cartes pré-remplies sont corrigées — la bière, l'IPA et le cidre partent à
  20 %, l'eau minérale à 5,5 %.
- **Fiche buvette** : le taux est une **pastille colorée cliquable** sur chaque
  produit, modifiable sans rouvrir de formulaire. Indispensable : une carte
  saisie avant aujourd'hui est entièrement à 10 %, bières comprises. Le violet du
  20 % se repère d'un coup d'œil dans une liste de trente lignes.
- Le taux choisi **reste** d'un produit au suivant : on saisit une carte par
  familles, et le remettre à chaque ligne ferait ressaisir vingt fois la même
  chose — donc oublier une fois.

### Fichiers
- `+ backend/src/common/helpers/tva.ts`, `+ tva.spec.ts` (10 tests)
- `+ backend/src/common/helpers/ventilation-commandes.ts`
- `+ backend/prisma/migrations/20260901b_tva_par_produit/migration.sql`
- `+ apps/admin/src/lib/tva.ts`, `+ apps/admin/src/components/pastille-tva.tsx`
- `~ backend/prisma/schema.prisma` — `vatRateBps` sur `Product`, `OrderItem`, `OrderSplitUnit`
- `~ backend/src/modules/products/` (DTO create/update + service), `orders.service.ts`, `order-splits.service.ts`
- `~ backend/src/modules/stats/stats.service.ts` — ventilation par événement en une requête SQL (Prisma ne groupe pas sur un champ de la relation parente)
- `~ backend/src/modules/backoffice/backoffice.service.ts`
- `~ backend/prisma/seed.ts` — les trois taux représentés
- `~ apps/admin` : `accounting/`, `wizard/`, `suppliers/[id]/`, `dashboard/`, `events/[id]/`, `admin-client.ts`
- `~ apps/backoffice` : `overview/`, `backoffice-client.ts`
- `- REPORTING_VAT_RATE` — le réglage global n'a plus de sens et a été retiré (config + `.env.example`)

484 tests au vert. `tsc` propre sur les quatre paquets, `lint` sans erreur,
`next build` vert sur admin et back-office.

---

## [0.57.1] — 2026-09-01 — Audit du trajet d'une commande, du panier au comptoir

Question posée : « avec plusieurs buvettes, chaque commande arrive-t-elle bien
sur le poste de LA bonne buvette ? » Trajet suivi de bout en bout. Trois défauts.

### 1. Le temps réel ne connaissait pas les buvettes
Chaque poste s'abonnait au salon de l'ÉVÉNEMENT. Une commande au comptoir Sud
déclenchait donc, sur l'écran du Nord, une alerte « nouvelle commande » avec un
numéro qui n'était pas le sien, et un rechargement complet du tableau. La liste
affichée restait juste — elle est filtrée côté serveur — mais le poste sonnait
pour des commandes qu'il ne verrait jamais. Un soir à 5 000 commandes, c'est une
alerte toutes les quelques secondes.

Un poste écoute désormais le salon de SA buvette. Les événements d'avancement et
de mise à disposition y sont maintenant diffusés aussi — sans quoi un comptoir
abonné à lui seul aurait cessé de voir avancer ses propres commandes.

### 2. Fermer une buvette n'avait aucun effet
Le bouton « fermer la buvette » du poste changeait le statut, et rien d'autre :
le serveur acceptait toujours les commandes, et l'app affichait la buvette comme
ouverte. L'opératrice fermait, les commandes continuaient d'arriver.

Le serveur refuse maintenant, et l'app grise la buvette avec « Fermée pour le
moment » — au moment du choix, pas au moment de payer.

### 3. Le poste ouvert depuis le back-office ne savait pas quelle buvette
« Ouvrir le poste opérateur » n'emporte pas la buvette dans son adresse. Un
membre non épinglé à un comptoir voit donc TOUTES les commandes du lieu,
mélangées. L'épinglage, lui, fonctionne : une opératrice rattachée à un comptoir
ne voit que le sien, en lecture comme en écriture.

**Non corrigé à ce stade** — cela demande un sélecteur de buvette sur le poste
et un lien enrichi côté back-office. Documenté ici pour ne pas être découvert un
soir de match.

- `~ backend/src/modules/realtime/realtime.service.ts` — salon buvette partout
- `~ backend/src/modules/cart/cart.service.ts` — refus d'une buvette fermée
- `~ apps/operator/src/hooks/useDashboard.ts` — abonnement par buvette
- `~ apps/mobile/src/screens/event-home.screen.tsx` — buvette fermée visible

---

## [0.57.0] — 2026-09-01 — Le compte Stripe appartient au club, pas à la buvette

### Le problème, tel que le client l'a vu
Trois comptes Stripe pour une seule organisation — « break eat test »,
« Buvette Nord », « Nouvelle entreprise » — et la recette éparpillée. La
plateforme demandait une inscription **par buvette** : quatre comptoirs, quatre
formulaires, quatre fois les mêmes coordonnées bancaires, quatre tableaux de
bord.

Ce n'était pas une erreur d'usage : la plateforme est bâtie comme ça depuis la
phase 5. La question avait été posée, puis reportée. Elle revient au pire moment,
celui des premiers essais de paiement.

### Ce qui change
**Le compte Stripe est porté par l'ORGANISATION.** Le club s'inscrit une fois,
toutes ses buvettes encaissent dessus.

Une buvette ne garde son propre compte que si elle est tenue par un **exploitant
extérieur** — food-truck, traiteur — qui doit recevoir sa recette lui-même. Son
compte prime alors, pour elle seule. Le modèle prévoyait déjà ce cas avec le
drapeau « exploitant externe » ; il trouve enfin son sens.

Une **seule** fonction décide de cette priorité (`resoudreCompteEncaisseur`),
partagée par le paiement seul et l'ardoise. Deux lectures séparées auraient pu
verser la recette d'une même buvette à deux endroits différents.

### L'écran
« Encaissement » a sa propre entrée de menu, et non une carte au fond des
réglages : tant qu'il n'est pas vert, **aucun client ne peut payer, nulle part**.
Le ranger dans la configuration technique reviendrait à cacher le seul écran qui
explique pourquoi rien ne rentre.

La fiche buvette garde son bouton, mais dit maintenant ce qu'il fait vraiment :
« par défaut, cette buvette encaisse sur le compte du club — ne reliez un compte
ici que pour un exploitant extérieur ».

- `+ backend/src/common/helpers/compte-stripe.ts` — la règle, en un seul endroit
- `+ backend/prisma/migrations/20260901_org_stripe_account`
- `~ backend/src/modules/organizations/` — inscription et relecture d'état
- `~ backend/src/modules/{cart,order-splits}` — les deux paiements résolvent pareil
- `+ apps/admin/src/app/(admin)/encaissement/`

---

## [0.56.3] — 2026-09-01 — Un client Prisma périmé, et le silence qui l'entourait

### Le symptôme
Commander : `{"statusCode":500,"message":"Internal server error"}`.
Partager l'addition : le même. Deux écrans, aucune piste.

### La cause
```
code: 'P2022', meta: { modelName: 'Cart', column: 'carts.order_group_id' }
```

Le **client Prisma généré** connaissait encore `carts.order_group_id`, colonne
supprimée par la migration du même commit. Le code compilé était pourtant à
jour — vérifié en interrogeant une route retirée le même jour, qui répondait
bien 404. Seul le client était resté en arrière, à cause du cache de
construction : toute lecture de panier émettait alors une requête portant une
colonne absente.

`prisma generate` est désormais exécuté **au démarrage**, pas seulement à la
construction de l'image. Le client ne peut plus diverger du schéma déployé.

### Le silence, qui a coûté plus cher que le défaut
« Internal server error » est ce que NestJS renvoie à toute exception imprévue.
C'est le bon réflexe face au public — un message brut révèle la structure de la
base. Mais ici, personne ne pouvait avancer : ni l'utilisateur, ni moi.

Un filtre d'exceptions global :
- **journalise** l'erreur complète avec sa pile et la route ;
- attribue une **référence courte**, renvoyée au client, qui retrouve la ligne
  exacte dans les journaux ;
- hors production, renvoie **aussi le message réel** — sur un environnement
  d'essai, cacher la cause à celui qui teste n'allonge que la boucle.

- `+ backend/src/common/filters/all-exceptions.filter.ts`
- `~ railway.json` — `pnpm db:generate` au démarrage

---

## [0.56.2] — 2026-08-31 — Un 401 de Stripe n'est pas une session expirée

### Une heure de diagnostic pour une clé mal recopiée
Symptôme : « je clique sur *Se connecter à Stripe* et ça déconnecte le
dashboard ». La console a fini par livrer la vraie phrase :

> `"statusCode": 401, "message": "Invalid API Key provided: sk_test_…kleu"`

**Stripe répond 401 quand NOTRE clé est invalide.** Ce 401 remontait tel quel
jusqu'au navigateur, où le client d'API le lit comme « la session de
l'utilisateur a expiré » : il vidait la session et renvoyait au formulaire. Deux
erreurs de sens opposé partageaient le même nombre, et rien ne mentionnait
jamais Stripe.

Tout appel à Stripe passe désormais par une enveloppe qui sépare les deux : une
clé invalide devient un **503 qui nomme la cause** (« vérifiez
`STRIPE_SECRET_KEY`, elle doit être recopiée en entier »), une erreur métier un
**502 qui transmet le message de Stripe**. Le 401 redevient ce qu'il n'aurait
jamais dû cesser d'être : l'authentification de l'utilisateur.

### La reprise de session tournait en boucle
Le correctif de session posé plus tôt se rappelait lui-même sans garde : quand
le 401 persistait après renouvellement — ce qui était le cas ici, puisqu'il
venait de Stripe — chaque tentative renouvelait, échouait, repartait. **L'API
recevait des dizaines d'appels par clic.**

Une seule reprise désormais. Et un 401 qui survit à un renouvellement réussi ne
déconnecte plus : il dit que l'action est refusée, pas la session.

### Le bouton restait grisé
Il n'était réarmé que dans le `catch` : une redirection qui n'aboutit pas le
laissait inactif pour toujours, curseur « interdit », sans un mot.

- `~ backend/src/modules/payments/stripe.service.ts` — enveloppe `appeler()`
- `~ apps/admin/src/lib/api/admin-client.ts`, `apps/operator/.../orders-client.ts`
- `~ apps/admin/src/app/(admin)/suppliers/[id]/page.tsx`

---

## [0.56.1] — 2026-08-31 — La session ne saute plus au bout d'un quart d'heure

### Le symptôme
« Je clique sur *Se connecter à Stripe* et ça déconnecte le dashboard. »

### La cause
Le jeton d'accès vit **15 minutes**. Le jeton de renouvellement, lui, vit 7
jours — mais **aucun dashboard ne le conservait**, ni ne s'en servait. Passé le
quart d'heure, le premier appel repartait en 401, et le client d'API faisait ce
qu'on lui avait dit : vider la session et renvoyer au formulaire.

Le geste n'y était pour rien. N'importe quel clic après quinze minutes
produisait le même effet — et il suffisait d'aller consulter Stripe dans un
autre onglet pour les dépasser.

Le cas grave n'était pas celui du manager : **une opératrice était éjectée toutes
les quinze minutes en plein service**, sans autre explication qu'un écran de
connexion.

### Le correctif
Sur 401, les deux dashboards **renouvellent** avant de déconnecter : échange du
jeton de renouvellement, puis **reprise de la requête d'origine** — l'utilisateur
ne voit rien. La déconnexion n'arrive que si le renouvellement échoue aussi.

Une seule tentative, et jamais sur la route de renouvellement elle-même : un
jeton mort relancerait sinon la reprise à l'infini.

- `~ apps/admin/src/lib/api/admin-client.ts` + `app/login/page.tsx`
- `~ apps/operator/src/lib/api/orders-client.ts` + `components/LoginForm.tsx`

---

## [0.56.0] — 2026-08-29 — Audit de mise en production

Passe complète avant bascule en réel : traces de développement, tenue à
5 000 commandes par soirée, documentation.

### Ce qui aurait cédé un soir de match
**Le board opérateur chargeait les commandes déjà remises.** `PICKED_UP` y
figurait pour un écran « récupérées » supprimé depuis. Une commande remise y
restait donc pour toujours : sur une soirée à 5 000 commandes, le board finissait
par transporter les 5 000 — avec leurs lignes — à chaque rafraîchissement et pour
chaque poste. Le service ralentissait au fil de la soirée, pour devenir le plus
lourd au moment du coup de feu. Le board ne charge plus que ce qui reste à faire.

**Un `void` sans `.catch` pouvait arrêter le serveur.** Depuis Node 15, une
promesse rejetée sans gestionnaire coupe le processus : un incident APNs au
moment où un client appuie sur « Je suis arrivé » aurait suffi à faire tomber
l'API en plein service. L'appel est protégé, et un filet global journalise
désormais toute promesse orpheline au lieu de laisser le processus mourir.

### Ce qui échouait en silence
`verifierConfigurationProduction()` énumère au démarrage les variables absentes
ou pointant encore sur `localhost`, et annonce si Stripe tourne en test ou en
réel. Chacune de ces absences se manifestait jusqu'ici par un symptôme trompeur :
dashboards en « identifiants incorrects » (CORS retombé sur localhost), ou client
renvoyé vers `localhost` après avoir payé.

### Restes de démonstration
Supprimés : la carte « Simulateur » de la fiche événement et le lien du wizard,
qui menaient à une page inexistante depuis le retrait du module ; le commentaire
orphelin de `DEMO_MODE` ; `STAGING_ONLY_TOKEN`, qu'aucun code ne lisait.

### Documentation
`ENGINEERING_MANUAL.md` reçoit l'entrée « Phases 24-25 » : ce qui a été
construit, **pourquoi ces choix-là**, les pièges rencontrés, ce qui a été
supprimé et ce qui reste à surveiller. `CARTE_DU_CODE.md`, `REPRISE.md` et
`TASK_SUMMARY.md` sont alignés. Un développeur qui reprend le dossier trouve
l'état réel en tête de `REPRISE.md`.

### Connu, non traité
- Aucune **limitation de débit** sur les routes publiques, ouvertes sans auth.
- **Socket.IO en mémoire** : une seule instance serveur tant qu'aucun adaptateur
  Redis n'est branché.
- **Pool Prisma** non réglé (`connection_limit` dans l'URL de base).

---

## [0.55.0] — 2026-08-29 — Le paiement devient réel, la démo disparaît

### La caisse encaisse vraiment
Le passage en caisse appelait `demo-checkout` : une commande était créée **sans
qu'un centime ne bouge**. Il ouvre maintenant une **page de paiement hébergée
par Stripe** — Apple Pay compris — et la commande naît du webhook, une fois
l'argent encaissé. C'est la seule façon d'être sûr qu'aucune commande ne parte
en cuisine sans paiement.

Page hébergée plutôt que champs de carte dans l'app : aucun numéro ne traverse
notre code, il n'y a pas de bibliothèque native à embarquer, et la même page
sert déjà l'ardoise.

⚠️ **Conséquence sur les versions déjà installées.** L'app publiée et la build
TestFlight actuelle ne connaissent que `demo-checkout`, qui n'existe plus. Elles
ne pourront plus commander tant que la build 8 n'est pas livrée. C'était de
toute façon inévitable : ces versions ne savent pas payer.

### Ce qui a été supprimé
- **`demo-checkout`** (route, service, tests) et le drapeau `DEMO_MODE` ;
- **le simulateur** (`/internal/simulator`), qui n'existait que pour la démo ;
- **`DemoGuard`**, sans protégé ;
- **« Inviter un ami à commander »** (module, tables, écrans) : il supposait que
  tous les convives installent l'app — ce que personne ne fait au comptoir.
  L'ardoise résout le vrai cas. Les tables n'ayant jamais été déployées, elles
  sont supprimées plutôt que laissées en vestige ;
- **le chemin `PaymentIntent` + Stripe Elements**, jamais appelé : une seule
  façon de payer désormais, la même pour tous.

`checkout()` garde son nom et sa route ; seul son retour change (`checkoutUrl`
au lieu d'un `clientSecret`). Un client qui revient en arrière retrouve **la
même page** — la clé d'idempotence `cart_<id>` s'en charge côté Stripe.

- `~ backend/src/modules/cart/` — page hébergée, démo retirée
- `~ backend/src/modules/payments/stripe.service.ts` — capture automatique ou différée
- `- backend/src/modules/simulator/`, `- backend/src/common/guards/demo.guard.ts`
- `- backend/src/modules/order-groups/`, `+ migration 20260829b_drop_order_groups`
- `~ apps/mobile/src/screens/checkout.screen.tsx` — ouvre la page Stripe
- `~ apps/operator/` — plus de pastille « à remettre ensemble »

---

## [0.54.0] — 2026-08-29 — L'ardoise : composer à plusieurs, chacun règle sa part

### Le cas réel, enfin
Un groupe arrive au stade. **Une seule personne veut installer l'app.** Elle
compose toute la tournée, partage un lien, et chacun ouvre une page dans son
navigateur pour prendre SES articles et les payer. Aucun autre téléchargement,
aucun compte.

La fonction précédente (« inviter un ami à commander ») supposait que tout le
monde installe l'app — ce que personne ne fait au comptoir. Elle n'a plus de
porte d'entrée.

### Personne n'est débité avant que tout soit réglé
C'est la garantie centrale, et elle tient en deux temps :

1. quand un convive paie, sa carte est **AUTORISÉE** — la somme est bloquée,
   rien n'est prélevé (`capture_method: manual`) ;
2. **l'encaissement n'a lieu qu'au départ de la commande**, en une fois, pour
   toutes les parts. `envoyer()` refuse tant qu'un seul article n'est pas réglé.

Conséquence : une tournée qui capote ne laisse **aucun remboursement à faire**.
Les autorisations non capturées se libèrent seules (7 jours pour une carte).
Un remboursement, c'est des jours et des frais des deux côtés ; une réserve
abandonnée, c'est rien.

### Chacun paie SA nourriture
Chaque part est une vente normale à la buvette (destination charge Connect,
commission plateforme habituelle). Break Eat ne détient jamais l'argent d'un
tiers — ce serait un autre métier que vendre à manger.

### Les détails qui décident si ça marche
- **Découpage à l'unité** : « 3 bières » donne trois cases. Deux convives
  peuvent en prendre une chacun ; une ligne indivisible casserait le principe
  dès la première tournée.
- **Réservation conditionnelle** : si deux personnes cochent la même bière au
  même instant, la seconde est refusée — plutôt que de payer deux fois.
- **Réservation qui expire** (5 min) : un ami qui coche puis ferme son téléphone
  ne bloque pas la tournée.
- **Retrait par article** : quand quelqu'un se retire, le montant des autres ne
  change pas. En parts égales, il aurait fallu réautoriser tout le monde.
- **Les parts d'ardoise sont écartées des webhooks de paiement classiques** :
  sans ce filtre, l'encaissement d'une part aurait cherché un panier inexistant
  à chaque tournée, et un refus aurait créé une ligne de paiement orpheline qui
  aurait fait échouer la création de la commande.

### Retirable sans trace
Module entièrement additif : le parcours de commande existant n'en traverse pas
une ligne. `GROUP_SPLIT_ENABLED=false` sur Railway éteint le bouton sans
déployer. La suppression définitive tient en un `git revert` et un dossier.

- `+ backend/src/modules/order-splits/` (service, contrôleur, DTO, 14 tests)
- `+ backend/prisma/migrations/20260829_order_splits`
- `~ backend/src/modules/payments/stripe.service.ts` — page hébergée, capture, annulation
- `~ backend/src/modules/webhooks/` — `checkout.session.completed` + filtre des parts
- `~ backend/src/modules/orders/orders.service.ts` — `createFromSplit`
- `+ apps/mobile/src/screens/split.screen.tsx` — un écran, deux publics
- `~ apps/mobile/App.expo.tsx` — `split/:code` résolu aussi depuis un navigateur

---

## [0.53.1] — 2026-08-28 — Suites d'un audit externe

Quatre défauts réels, relevés par un audit indépendant. Le cinquième signalement
(« changements non commités ») portait sur un instantané pris avant le commit.

### Le groupe ne se formait pas là où l'app passe
`demoCheckout` créait la commande sans recopier `cart.orderGroupId`. Il existe
DEUX chemins de création — celui-ci et `createFromPaymentIntent` — et l'app
emprunte le premier : « commander à plusieurs » n'aurait rien groupé en
TestFlight, alors que le panier portait bien le code. Câblé, et **deux tests**
tiennent désormais ce chemin.

### Une règle appliquée en lecture, pas en écriture
Le board applique l'épinglage à la buvette depuis la phase 12.9 : une opératrice
rattachée à un comptoir ne voit que lui, même en changeant le paramètre d'URL.
Mais les transitions ne vérifiaient que l'appartenance à l'organisation :
n'importe quel membre pouvait, par appel direct, faire avancer la commande d'un
AUTRE comptoir. Une règle appliquée d'un seul côté ne protège rien.

Trois conditions désormais, **huit tests** : membre de l'organisation, rôle qui
tient un comptoir (MARKETING exclu), et si le membre est épinglé, que ce soit la
buvette de la commande. SUPER_ADMIN passe outre, rôle relu en base.

### Le reste
- `pnpm lint` échouait sur deux imports morts (`ConflictException`) — retirés.
- L'API `operator-screens` du serveur n'avait plus aucun appelant depuis le
  passage au board fixe : module supprimé. Les TABLES restent, avec un
  avertissement dans le schéma — les supprimer effacerait les écrans déjà
  enregistrés par les clubs, ce qui se décide (noté dans `REPRISE.md`).
- Docs : `REPRISE.md` annonçait encore le blocage CORS de l'opérateur, levé
  depuis ; `BLOC_6_0_SETUP_GUIDE.md` donnait `backend` comme Root Directory
  Railway alors que `railway.json` vit à la racine ; trois entrées de journal du
  manuel décrivaient les écrans configurables au présent — annotées « caduc »
  plutôt que réécrites.

---

## [0.53.0] — 2026-08-28 — Le bon plan, et commander à plusieurs

### Un plan par buvette
`venues.buvette_plan_url` portait un plan unique pour tout le lieu : un stade à
quatre comptoirs montrait la même image à tous, à charge pour le client d'y
retrouver le bon. Le seul plan utile est celui qui mène AU comptoir où sa
commande attend.

`suppliers.plan_url` s'ajoute ; le champ du lieu devient le plan par défaut, donc
aucune configuration existante ne casse. « Mes commandes » affiche le nom de la
buvette et un bouton « Y aller — voir le plan ».

### Commander à plusieurs — chacun paie sa part
Le convive partage un code (et un lien `breakeat://join/<code>`). Son ami ouvre
la même buvette, compose sa commande et **la paie lui-même**. Les deux commandes
arrivent rattachées : la buvette voit « À remettre ensemble · n commandes ».

Ce partage-là a été préféré à un panier commun à addition partagée. Un vrai
multi-paiement obligerait à garder une commande en attente tant que tout le monde
n'a pas payé — avec délais, abandons et remboursements à gérer **pendant la
mi-temps**. Ici, un ami qui renonce ne bloque personne : il n'y a jamais de
panier à moitié réglé.

Détails qui comptent :
- le code évite I, O, 0 et 1 — il se dit à voix haute dans un stade bruyant ;
- deux appuis sur « Inviter » rendent le MÊME code : en émettre un second
  invaliderait celui déjà partagé ;
- un code n'ouvre que la buvette pour laquelle il a été émis, sinon le groupe
  arriverait coupé entre deux comptoirs ;
- un code périmé ou mal saisi est ignoré, jamais bloquant : le client commande
  alors seul plutôt que de se voir refuser son panier.

Le QR code reste à faire : il demande une dépendance native (`react-native-svg`
+ un générateur), à décider avant une build.

- `+ backend/src/modules/order-groups/` (service, contrôleur, 8 tests)
- `+ backend/prisma/migrations/20260828_supplier_plan_url`, `20260828b_order_groups`
- `~ backend/src/modules/{orders,cart}/` — le rattachement suit panier → commande
- `~ apps/mobile/src/screens/{cart,order-history,event-home,checkout}.screen.tsx`
- `~ apps/mobile/src/lib/hooks/use-deep-links.ts` — `breakeat://join/<code>`
- `~ apps/operator/src/components/OrderCard.tsx` — « À remettre ensemble »
- `~ apps/admin/.../suppliers/[id]` — champ « Plan d'accès »

---

## [0.52.0] — 2026-08-28 — Trois colonnes, et plus rien a configurer

### Le board opérateur passe de cinq colonnes à trois
Nouvelles → En préparation → Prêtes à remettre, puis « Remise au client » fait
sortir la commande du board. « Acceptées » n'était pas un geste réel : accepter
une commande et s'y mettre sont le même mouvement au comptoir, et la colonne
imposait deux clics pour un seul.

Deux transitions rejoignent la machine à états (`PAID → PREPARING`,
`ACCEPTED → READY`). Ce ne sont pas des exceptions : c'est le parcours normal
du board à trois colonnes. Les anciennes restent ouvertes — une commande déjà
en `ACCEPTED` doit continuer d'avancer.

Chaque colonne regroupe plusieurs statuts, à dessein : **un statut sans colonne
est une commande invisible**. `ACCEPTED` s'affiche dans « En préparation »,
`RECOVERED` revient dans « Nouvelles ».

### Le configurateur d'écrans opérateur disparaît
Il permettait de composer des écrans (statuts, créneaux, fournisseurs,
catégories) — beaucoup de réglages pour un board qui n'en demande aucun. Le
board est désormais fixe : 1 038 lignes d'interface de configuration en moins,
l'entrée de menu retirée, et le bouton « Récap produits » enfin toujours
visible (il ne s'affichait que si un écran était configuré, donc jamais).

L'API `operator-screens` du serveur reste en place, sans appelant.

### Deux textes qui décrivaient un manque
« Aucun créneau sélectionné » s'affichait dans le panier **avant** l'étape de
choix du créneau : il présentait le parcours normal comme un défaut. Et
l'accueil d'un lieu affichait « Service continu » — le nom du contenant
technique — au-dessus d'horaires que personne n'avait saisis. Le titre nomme
maintenant l'étape (« Choisir un stand ») et les horaires ne s'affichent que
lorsqu'ils existent.

- `~ backend/src/modules/orders/order-state-machine.service.ts` — deux raccourcis
- `~ apps/operator/src/app/dashboard/[eventId]/page.tsx` — trois voies fixes
- `~ apps/operator/src/components/{OrderCard,DashboardColumn}.tsx` — un geste par carte
- `- apps/operator/src/lib/screens/filter.ts`
- `- apps/admin/src/app/(admin)/operator-screens/`, `- apps/admin/src/components/operator-screens/`
- `~ apps/mobile/src/screens/{cart,event-home}.screen.tsx`

---

## [0.51.0] — 2026-08-27 — La Live Activity répond enfin

### Trois symptômes, trois causes différentes

**1. Les étapes n'avancent pas.** `APNS_ENV` vaut « sandbox » par défaut, alors
qu'une build TestFlight porte un jeton de **production**. Apple refuse chaque
mise à jour (`BadDeviceToken`) — mais l'activité, elle, démarre : iOS la crée
localement, sans réseau. D'où un symptôme qui ne ressemble pas à une panne, une
carte figée sur son premier état. Le réglage est côté Railway ; le code, lui,
trace désormais l'hôte visé au démarrage et nomme ce réglage dans le rejet.

**2. « Mes commandes » ne se met pas à jour seul.** iOS **suspend les minuteurs
JavaScript** dès que l'écran se verrouille. Le sondage de 10 s était correct :
il ne tournait simplement plus. Les deux écrans rechargent maintenant au retour
au premier plan, et la liste aussi au retour sur l'onglet.

**3. La notification ne disparaît jamais.** La fin est poussée par le serveur
(`end` + date de retrait). Si cette poussée n'arrive pas — cause n° 1 — rien ne
conclut l'activité. L'app balaie donc elle-même, à chaque lecture de
« Mes commandes », les activités dont la commande est terminée. Prudence
assumée : seule une commande **présente dans la liste ET terminée** ferme son
activité ; une commande absente n'est pas une commande finie.

### « Je suis arrivé » depuis l'écran verrouillé
Un bouton vert apparaît sur la carte quand la commande attend au comptoir, et
seulement là. Il ouvre l'app par `breakeat://order/<id>/arrived` ; l'app signale
la présence, le serveur repousse l'état, la carte affiche « Le stand sait que tu
es là ».

Pourquoi un lien et non un bouton interactif (`Button(intent:)`) : une intention
s'exécute hors de l'app, sans sa session. Il faudrait convoyer un jeton
d'authentification jusqu'à l'extension — un secret de plus à faire vivre, pour
gagner une seconde.

`breakeat://` n'était en réalité géré nulle part : le commentaire du widget
affirmait le contraire. Les liens entrants sont maintenant traités pour de bon,
ce qui répare aussi l'appui sur la carte (il ouvre le suivi de la commande).

### Les barres flottantes passaient sous le menu
« Voir mon panier » etait cale a `bottom: 32`. La barre du bas, elle, flotte a
`insets.bottom + 16`, mesure 70 et sa pastille centrale deborde de 37 : elle
occupe donc jusqu'a `insets.bottom + 123`. Le bouton etait entierement dedans.

La geometrie n'est plus recopiee a la main : trois constantes decrivent la barre
(`ECART_BAS`, `HAUTEUR_BARRE`, `DEBORD_PASTILLE`) et alimentent `BOTTOM_BAR_SPACE`
et `useFloatingBarBottom()`. La pastille y est enfin comptee — elle ne l'etait
pas, et mordait la moitie basse du bouton « Choisir un creneau ».

### Refonte visuelle
Rail de progression continu à dégradé (au lieu de trois segments), icône d'état
dans un disque teinté, numéro de commande en pastille, heure de retrait en
chiffres alignés, action pleine largeur. L'île dynamique reprend le bouton.

- `~ backend/src/config` — rien : `APNS_ENV` est un réglage d'environnement
- `~ backend/src/modules/live-activity/apns.service.ts` — hôte tracé, `environmentLabel()`
- `~ backend/src/modules/live-activity/live-activity.service.ts` — `customerArrived` au contrat
- `~ backend/src/modules/orders/orders.service.ts` — l'arrivée repousse l'état
- `~ apps/mobile/targets/live-activity/*` — contrat + refonte de la carte
- `~ apps/mobile/modules/live-activity/*` — le drapeau traverse le pont natif
- `+ apps/mobile/src/lib/hooks/use-deep-links.ts` — liens `breakeat://`
- `~ apps/mobile/src/screens/order-history.screen.tsx` — reprise + balayage
- `~ apps/mobile/src/screens/order-tracking.screen.tsx` — reprise au premier plan
- `~ apps/mobile/src/components/app-bottom-bar.tsx` — geometrie unique de la barre
- `~ apps/mobile/src/screens/supplier-catalog.screen.tsx` — barre de panier remontee
- `~ apps/mobile/src/screens/event-home.screen.tsx` — bandeau de connexion remonte

---

## [0.50.0] — 2026-08-25 — L'accès opérateur : ce n'était pas un mot de passe

### La cause, enfin
`https://breakeat-operator.vercel.app` **est absente de `CORS_ORIGINS`**.
Vérifié par requête preflight : la réponse ne porte aucun
`access-control-allow-origin`, alors que l'admin, le back-office et le mobile
en ont un. Seule l'URL longue `breakeat-operator-git-main-…` est autorisée.

Sur l'adresse courte — la naturelle — le navigateur bloque donc chaque requête
**avant** qu'elle n'atteigne l'API. Et le code attrapait tout :

```ts
if (!res.ok) throw new Error('Identifiants incorrects');
} catch { setError('Identifiants incorrects'); }
```

Mot de passe faux, panne serveur, coupure réseau, rejet CORS : un seul message,
et le plus trompeur possible.

**Coût réel de cette imprécision** : une journée de diagnostic, et une
réinitialisation de mot de passe construite pour un problème qui n'en était pas
un. La fonctionnalité reste utile — le trou était réel — mais elle ne répondait
pas à la panne.

### Chaque échec se nomme désormais
- **401** → « E-mail ou mot de passe incorrect. »
- **Erreur réseau** → l'adresse visée, l'origine appelante, et `CORS_ORIGINS`
  cité explicitement comme cause probable.
- **Autre code** → le statut HTTP et le début de la réponse serveur.

Le formulaire affiche le message **réel** au lieu de le réécrire.

L'e-mail est aussi normalisé (minuscules, sans espaces) : les comptes sont créés
ainsi côté serveur, une majuscule suffisait à faire échouer la comparaison.

⚠️ **Action requise côté Railway** — ajouter l'adresse à `CORS_ORIGINS`. Le code
ne peut pas s'auto-autoriser.

### Coordonnées GPS : une seule saisie
Le formulaire de lieu du back-office avait **deux saisies pour la même donnée** :
un champ « coller depuis Google Maps », puis deux champs
« Latitude (décimal) » / « Longitude (décimal) ». Le premier acceptait le DMS,
les seconds non — taper `43° 16' 6.60" N` dans « Latitude » échouait, alors que
la même valeur collée juste au-dessus passait.

Latitude et longitude passent en **lecture seule** : elles affichent ce qui sera
enregistré, avec un bouton pour effacer. La saisie se fait par le champ de
collage, qui comprend tous les formats.

**Un écran avait été oublié** au passage précédent : le correctif `a8135a4` ne
touchait que la page de *création* d'organisation ; le formulaire de lieu de la
page *détail* gardait son `Number()` et son message périmé. Corriger un écran
sans chercher ses jumeaux — exactement ce que le manuel d'ingénierie reproche.

### Documentation
- **`brain/ROADMAP.md`** — les **phases 11 à 22 sont reconstituées** après coup.
  Elles n'existaient jusqu'ici que dans le changelog, par ordre chronologique :
  un développeur qui reprenait le dossier voyait *ce qui avait été fait*, pas
  *l'arc du produit*. Les chantiers de mise en service d'août y figurent aussi.
- **`REPRISE.md`** — une table **« Où trouver quoi »** en tête, et l'action
  `CORS_ORIGINS` en tête de la reprise immédiate.

### Fichiers
- `~ apps/operator/src/lib/api/orders-client.ts` — chaque échec se nomme
- `~ apps/operator/src/components/LoginForm.tsx` — affiche le message réel
- `~ apps/backoffice/.../organizations/[id]/page.tsx` — saisie GPS unique
- `~ brain/ROADMAP.md` — phases 11→22
- `~ REPRISE.md` — table d'orientation, action CORS

---

## [0.49.0] — 2026-08-25 — Ce qui échoue en silence

### Le fil commun
Quatre correctifs, une même faute sous quatre formes : **une erreur avalée
devient indiagnosticable**. Chaque symptôme rapporté par le client pointait
ailleurs que sa cause.

### « Erreur identifiant » — l'app opérateur appelait la machine du visiteur
Les trois apps web partageaient ce repli :

```
process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1'
```

`NEXT_PUBLIC_*` est gravée à la **compilation**. Absente ce jour-là, le repli
local part en production — et l'app déployée tape sur la machine du *visiteur*.
`apps/operator/vercel.json` ne la définissait pas ; admin et back-office s'en
sortaient parce qu'elle avait été posée à la main dans leur projet Vercel.

Le formulaire présentait cet échec réseau comme **« identifiant incorrect »**.
Nous avons cherché du côté des comptes pendant des heures ; le mot de passe n'a
jamais été en cause.

C'est le défaut exact déjà corrigé côté mobile (`05afc62`), jamais reporté sur
les apps Next.js. L'adresse est désormais gravée dans les trois `vercel.json`,
et un filet console se déclenche dès qu'une app servie en ligne vise localhost.

### Remise à zéro des données d'une organisation
`POST /backoffice/organizations/:id/reset-data`, SUPER_ADMIN uniquement.

**Efface** événements, buvettes, comptoirs, commandes, fidélité, notifications —
plus tout ce qui cascade. **Conserve** le lieu (GPS, mots-clés), les accès et les
groupes : sans eux, plus personne ne pourrait se reconnecter pour reconfigurer
après le ménage.

Deux garde-fous : le nom de l'organisation doit être **recopié à l'identique**
(un bouton seul se clique par accident, ou sur la mauvaise ligne), et tout se
joue dans **une transaction** — un échec à mi-parcours laisserait une
organisation à moitié vidée, état pire que celui de départ.

### Suppression définitive d'un compte
Un compte s'archivait mais ne se supprimait jamais. Après vérification, c'était
le **seul** trou réel : événements, buvettes et organisations avaient déjà leur
suppression, interface comprise.

`DELETE /backoffice/users/:id`, refusé sur soi-même, sur le dernier SUPER_ADMIN
actif, et sur tout compte portant des **commandes** — `Order.user` n'a pas de
cascade, la base refuserait de toute façon, et effacer un client retirerait son
chiffre d'affaires de la comptabilité.

### Les rôles portent leur nom
ORG_ADMIN = **Responsable du club**, MANAGER = **Responsable F&B**,
OPERATOR = **Équipier buvette**, MARKETING = **Marketing**.

MANAGER et MARKETING n'avaient aucune étiquette : ces comptes s'affichaient comme
si leur rôle était inconnu. Mêmes libellés des deux côtés — un rôle ne doit pas
changer de nom selon l'écran.

Un **Client** reste affiché, jamais créé depuis le back-office : il s'inscrit
lui-même depuis l'app mobile.

### Coordonnées : accepter ce qu'on colle
Le dashboard manager faisait un simple `Number()`. Coller « 43.296482, 5.369780 »
depuis Google Maps échouait, comme toute notation DMS. Le back-office possédait
déjà un parseur complet — il n'avait jamais été porté.

Désormais : décimal à point ou à virgule, DMS, et une **paire collée dans
n'importe lequel des deux champs se répartit toute seule**. Le geste réel n'est
pas « je tape une latitude », c'est « je copie et je colle ».

Ajout d'un contrôle de bornes : une latitude hors de [-90, 90] signale surtout
deux valeurs inversées, ce que le message dit explicitement.

### Doublons de clubs — un échec partiel jamais repris
La création enchaînait deux écritures sans transaction (organisation, puis lieu)
et validait les coordonnées **après** la première. Une virgule mal placée
suffisait : le club était créé, le lieu échouait. La tentative suivante butait
sur « ce slug existe déjà » — puisqu'il existait. Changer le slug faisait naître
une **seconde** organisation, laissant la première orpheline.

Tout est désormais validé **avant** la moindre écriture, et la création **reprend
là où elle s'est arrêtée** au lieu de refabriquer.

### Fichiers
- `+ backend/src/modules/backoffice/dto/reset-org-data.dto.ts`
- `~ backend/src/modules/backoffice/backoffice.service.ts` — `resetOrgData`, `deleteUser`
- `~ backend/src/modules/backoffice/backoffice.controller.ts` — deux routes
- `+ apps/admin/src/lib/coords.ts` — **jumeau** de celui du back-office
- `~ apps/{admin,backoffice,operator}/vercel.json` — adresse d'API gravée
- `~ apps/{admin,backoffice,operator}/src/lib/api/*-client.ts` — filet localhost
- `~ apps/backoffice/.../organizations/page.tsx` — reprise sur échec partiel
- `~ apps/backoffice/.../users/page.tsx` — suppression + libellés
- `~ apps/admin/.../organizations/[id]/page.tsx` — coordonnées tolérantes
- `~ apps/mobile/PREVIEW.md` — consigne « SDK 53 » périmée, corrigée

### Vérifié
465 tests backend (11 nouveaux sur les garde-fous), admin 21 pages,
back-office 10, opérateur 4.

⚠️ Les interfaces n'ont **pas** été vues dans un navigateur : cela demande une
session authentifiée sur le back-office.

---

## [0.48.0] — 2026-08-25 — Accès opérateur : un compte perdu pour toujours

### Le trou
Aucune réinitialisation de mot de passe n'existait dans le système.

`inviteByEmail` ne pose un mot de passe qu'à la **création** du compte. Dès
qu'une adresse existait déjà, son mot de passe n'était modifiable nulle part —
et réinviter la personne échouait sur « déjà membre ». Un opérateur qui
oubliait son mot de passe devenait définitivement inaccessible, sans aucun
recours dans l'interface.

### La route
`POST /organizations/:id/members/:memberId/reset-password`, calquée sur les
garde-fous de `removeMember` :

- SUPER_ADMIN partout ; sinon ORG_ADMIN de **cette** organisation ;
- un ORG_ADMIN ne peut viser qu'un rôle délégable (**opérateur**) — sans quoi
  il prendrait la main sur le compte d'un autre manager ;
- **jamais sur soi-même**.

Le mot de passe est généré par le **navigateur** et envoyé, comme à
l'invitation : c'est ce qui permet de l'afficher une fois. Le générer côté
serveur obligerait à le renvoyer dans la réponse, donc à le faire transiter par
les journaux en cas de débogage. Le serveur ne renvoie que l'e-mail.

### L'écran qui mentait par omission
L'accueil opérateur faisait `catch { setEvents([]); }` — un jeton expiré, une
organisation inaccessible ou un serveur muet produisaient **le même écran
« aucun événement »**. La panne était indiscernable de la normalité, pour
l'utilisateur comme pour nous : c'est ce qui a rendu ce diagnostic si long.

Trois états distincts désormais : erreur de chargement **avec son message**,
compte rattaché à aucune organisation, et liste réellement vide.

### Aussi
`assertRoleDelegable` accepte une chaîne : le rôle vient tantôt d'un DTO
(énumération de l'app), tantôt d'une ligne Prisma (énumération générée) —
mêmes valeurs, types distincts. Un cast aurait masqué un vrai écart le jour où
elles divergeraient.

### Fichiers
- `+ backend/src/modules/organizations/dto/reset-member-password.dto.ts`
- `~ backend/src/modules/organizations/organizations.service.ts` — `resetMemberPassword`
- `~ backend/src/modules/organizations/organizations.controller.ts` — la route
- `~ apps/admin/src/lib/api/admin-client.ts` — `apiResetMemberPassword`
- `~ apps/admin/src/app/(admin)/team/page.tsx` — bouton « Mot de passe »
- `~ apps/operator/src/app/page.tsx` — trois états au lieu d'un écran vide

### Vérifié
455 tests backend (6 nouveaux sur les garde-fous), admin 21 pages, operator 4.
⚠️ Le bouton n'a **pas** été vu dans un navigateur : cela demande une session
authentifiée sur le back-office.

### Connu, non corrigé
**Le wizard empile.** Il réutilise le lieu mais **recrée** événement, buvettes,
points de retrait, catégories et produits à chaque passage. D'où l'impression
que « rien ne s'enregistre » : les modifications le sont, dans un ensemble neuf,
pendant que l'app pointe vers l'ancien.
---

## [0.47.0] — 2026-08-25 — Expo SDK 53 → 57 (React Native 0.79.6 → 0.86.2)

### Pourquoi
Apple a rejeté la soumission TestFlight (ITMS-90725) : le SDK iOS 26 est
désormais obligatoire. Or Xcode 26 ne compile pas le `fmt` embarqué par React
Native 0.79 — `call to consteval function … is not a constant expression`.
Aucun contournement côté projet : monter le SDK était la seule voie.

SDK 57 plutôt qu'un saut minimal en 54 : les étapes intermédiaires auraient
coûté la même vérification, pour un socle déjà ancien.

### Trois ruptures, toutes silencieuses

**`@bacons/apple-targets` perdait `@expo/plist`.** Le paquet fait
`require('@expo/plist')` sans le déclarer — il comptait sur le hoisting de
npm/yarn. Le SDK 57 ne le fournit plus par transitivité, et pnpm n'expose que
le déclaré. Le plugin échouait alors **sans casser la build** : plus de cible
Xcode pour l'extension Live Activity, écrite en phase 21. Réparé via
`packageExtensions` dans `pnpm-workspace.yaml`, qui ajoute la dépendance au
manifeste du tiers.

**`@react-native/typescript-config` 0.86** publie une carte `exports` qui
n'expose plus le chemin profond `/tsconfig.json`. L'`extends` échouait sans
bruit et `tsc` repartait sur ses défauts — ni `jsx`, ni `esModuleInterop`, ni
`lib`. Le spécificateur nu passe par `exports["."]`.

**Le preset Jest de React Native** a déménagé dans `@react-native/jest-preset`.

### Ce que le SDK 57 a invalidé sans prévenir

`splash` a été **retiré de la racine du schéma**. La clé était ignorée sans le
moindre avertissement : l'app aurait démarré sur l'écran blanc par défaut,
logo compris. La configuration passe par le plugin `expo-splash-screen`, qui
n'était même pas installé.

`expo-modules-core` et `@expo/config-plugins` ne doivent plus être des
dépendances directes — le SDK les réexporte, et une copie à part diverge du SDK
au premier décalage. `requireOptionalNativeModule` vient d'`expo`, le type
`EventSubscription` de `react-native` qui l'expose depuis la 0.86.

### Décisions
- **Plancher iOS 16.4** — imposé par le SDK 57, qui refuse toute valeur en
  deçà. Reste sous le minimum 16.6 de l'app publiée : aucun utilisateur exclu.
- **TypeScript reste en 5.8.3.** Expo recommande la 6.0.3, mais les 7 paquets
  du monorepo la partagent ; en faire diverger le seul mobile créerait deux
  versions concurrentes. Ajouté à `expo.install.exclude` pour acter le choix.
- **`app.json` laissé en place** — il ne sert qu'à la CLI React Native
  (`name`/`displayName`) et n'est pas lu par `app.config.js`. Même famille de
  piège qu'`App.tsx` : présent, mais absent de tout ce qui est livré. Seul
  avertissement `expo-doctor` restant, assumé.

### Fichiers
- `~ apps/mobile/package.json` — SDK 57, RN 0.86.2, React 19.2.3, `@react-native/*` alignés en 0.86.2
- `~ apps/mobile/app.config.js` — plugins `expo-font` / `expo-splash-screen` / `expo-build-properties`, plancher iOS 16.4
- `~ apps/mobile/tsconfig.json` — `extends` via le spécificateur nu
- `~ apps/mobile/plugins/withLiveActivity.js` — `expo/config-plugins`
- `~ apps/mobile/modules/live-activity/index.ts` — imports rebranchés
- `~ pnpm-workspace.yaml` — `packageExtensions` pour `@expo/plist`

### Vérifié
Typecheck mobile, export web (1,5 Mo), admin 21 pages, backoffice 10 pages,
operator 4 pages, 449 tests backend, `expo-doctor` 20/21.
---

## [0.46.0] — 2026-08-24 — Test réel : rendre le parcours atteignable

### Objectif
Passer du « ça compile » au « ça s'utilise ». Une série de défauts empêchait tout test en conditions réelles, chacun masquant le suivant.

### Le parcours de commande était inaccessible
`App.expo.tsx` — le fichier que **toutes** les builds embarquent — enregistrait un `EventHomeStub` à la place du vrai écran. Cliquer sur un lieu ouvrait un placeholder : ni points de retrait, ni carte, ni commande. Le vrai écran existait depuis longtemps, jamais relié.

C'est aussi ce qui donnait l'impression qu'aucune configuration ne s'enregistrait : le lieu était bien configuré, l'app n'avait aucun écran pour le montrer.

### L'app appelait l'IP du poste de développement
Trois causes empilées, toutes avec le même symptôme (`Failed to fetch`) :

1. `CORS_ORIGINS` contenait une entrée malformée — deux URL collées par un `/`.
2. `expo export` tournait **sans `--clear`** : Metro inline `EXPO_PUBLIC_*` puis met le résultat en cache. Définir la variable sur Vercel ne changeait donc rien au bundle produit.
3. La variable n'existait pas dans le projet Vercel. Elle est désormais gravée dans `apps/mobile/vercel.json` — publique par nature.

`env.ts` refuse maintenant de démarrer une build empaquetée sans adresse explicite, plutôt que de retomber en silence sur une IP locale.

### Alertes muettes
`Alert.alert` de React Native **ne fait rien sur le web**. Sept appels en dépendaient, dont « Email ou mot de passe incorrect » et « Impossible de passer la commande ». L'app paraissait morte là où elle refusait une action.

### Découverte des lieux — deux chemins, deux seulement
Sans position **et** sans recherche, aucun filtre ne s'appliquait : l'API renvoyait tout le catalogue. Un troisième chemin non voulu, et trompeur.

La règle est rétablie : proximité dans 10 km, ou recherche par mot-clé configuré sur le dashboard. Une recherche l'emporte sur la distance — chercher un nom exact doit le trouver, à 2 comme à 400 km.

### Faux événements
La section « À venir » affichait trois matchs écrits en dur, avec des photos aléatoires. Ils n'existaient dans aucune base : aucun écran d'administration ne pouvait les supprimer.

### Aussi
- Identifiants alignés sur l'app publiée (`com.shapper.breakeat`) — une build créait sinon une **nouvelle** application au lieu d'une mise à jour.
- Sentry conditionné au jeton et non à `APP_ENV` : toute build « production » sans `SENTRY_AUTH_TOKEN` échouait pendant Gradle.
- Titres de section en orange dans les deux dashboards ; menu regroupé par objet ; « Buvettes » devient « Points de retrait ».
- Suppression d'un point de retrait et archivage/suppression d'un événement — **refusés** dès qu'une commande existe.
- Deux liens vers le poste opérateur pointaient sur `localhost:3002`.

### Vérifications
449 tests backend · typecheck et lint des cinq paquets · builds web et dashboards.

---

## [0.45.0] — 2026-08-17 — Environnement Beta séparé de la production

### Objectif
Pouvoir faire tester la nouvelle app sans écrire dans les données réelles.

Le cloisonnement repose sur un fait simple : **l'adresse du backend est compilée dans chaque build**. Une build Beta ne connaît pas l'adresse de la production, elle en est donc incapable de l'atteindre.

- Profils EAS distincts (`development` / `beta` / `preview` / `production`), chacun portant son adresse **en toutes lettres**. Plus de valeur par défaut partagée : les confondre demande un geste délibéré.
- `.env.example` pour le backend et le mobile — noms de variables uniquement.
- `GUIDE_DEVELOPPEMENT/ENVIRONNEMENT_BETA.md` : mode d'emploi Railway, tableau des variables, pièges (base distincte, `JWT_SECRET` différent, `DEMO_MODE` à retirer).
- `autoIncrement` sur `beta` et `production` : deux envois de suite portaient le même numéro, et le second était refusé.

**Non traité, documenté comme tel** : PaymentSheet mobile n'existe pas, `charge.refunded` n'est pas écouté, et le service staging reste à créer sur Railway.

---

## [0.44.0] — 2026-08-12 — Phase 22 : lieux ouverts en continu

### Objectif
Un stade vend par match. Un restaurant, une cantine d'entreprise ou un point de vente d'aéroport vendent tous les jours. Leur imposer un événement daté — donc un par jour — rendait la configuration absurde.

### Décision : garder `Event`, le rendre invisible
`Order.eventId` et `Cart.eventId` sont obligatoires, et huit tables dépendent d'`Event`. Le supprimer aurait signifié réécrire le cœur du parcours de commande pour un gain visible nul.

Le lieu porte désormais son **rythme d'exploitation** (`Venue.operatingMode`). En `PERMANENT`, Break Eat crée tout seul **un contenant unique et sans fin** pour porter les commandes.

Ce contenant est invisible par construction : écarté des listes d'événements et des statistiques, refusé par toute mutation. Le renommer ou le clore priverait le lieu de son seul point d'ancrage. Un index unique partiel impose un seul contenant par lieu, au niveau de la base.

Repasser en `EVENT_BASED` ne le supprime jamais : des commandes y sont rattachées. Il devient dormant.

### Aussi
- Le wizard saute « Événement » et « Créneaux » en mode continu, et affiche 4 étapes au lieu de 6.
- Statistiques **par période** (jour / semaine / mois), avec les tranches vides conservées — un jour sans vente est une information.
- Le contenant reste accessible au **poste opérateur** (`?includePermanent=true`) : sans quoi un restaurant n'offrirait aucun tableau de commandes.

---

## [0.43.2] — 2026-08-12 — Audit Codex : atomicité de la fidélité

### Le point grave
Le service lisait le solde puis écrivait une valeur absolue. En *read committed* (défaut PostgreSQL), deux commandes simultanées lisent le même solde : au crédit l'une écrase l'autre, au débit les deux passent le contrôle et **dépensent les mêmes points deux fois**.

Le calcul est rendu à la base : `increment` au crédit, et au débit un `updateMany` dont le `WHERE` porte `balance >= points` — contrôle et prélèvement en une seule instruction.

### Règle du montant nul
L'app laissait la remise couvrir 100 % du panier tandis que le serveur refusait tout total à zéro : un client ayant assez de points restait bloqué au dernier écran. La remise laisse désormais toujours `MIN_PAYABLE_CENTS` à payer, seuil sous lequel le paiement refuse de toute façon.

### Aussi
- `markCustomerArrived` ne distingue plus 404 et 403 — l'écart révélait l'existence d'une commande à qui n'y a pas droit.
- Le board opérateur reçoit une **sélection explicite** de champs : un champ ajouté un jour à `Order` n'atterrira plus sur un écran partagé sans décision.
- 15 tests de fidélité (le module n'en avait aucun), 5 sur `customer_arrived`, contrat realtime et modèle métier mis à jour.

**Non retenu** : l'audit signalait la phase 21 non commitée. Elle l'était depuis `0bf0931`.

## [0.43.1] — 2026-08-11 — Phase 21 : Live Activity iOS

### Objectif
Suivre sa commande sur l'écran verrouillé et dans la Dynamic Island, sans rouvrir l'application. Contrainte posée dès la spécification : **événementiel, pas de sondage**.

### Backend (vérifié)
- Client **APNs HTTP/2** sans dépendance, JWT ES256 signé avec le module `crypto` de Node. `dsaEncoding: 'ieee-p1363'` est indispensable : le DER par défaut est rejeté par Apple.
- Appel **direct** à Apple, pas Expo Push : le topic `<bundleId>.push-type.liveactivity` et l'en-tête `apns-push-type: liveactivity` ne passent pas autrement.
- **Webhook Flaix** signé HMAC-SHA256 sur le corps brut, comparaison en temps constant, anti-rejeu 5 minutes, idempotence par `eventId`.
- Tables `LiveActivity` et `FlaixWebhookEvent`. Endpoint de diagnostic `apns-health`, qui distingue une clé fausse d'un jeton d'appareil factice.
- **Deux sources, un seul pipeline** : transitions Break Eat (actif) et webhooks Flaix (prêt, en attente du contrat).

### Natif (écrit, jamais compilé)
Extension WidgetKit SwiftUI (écran verrouillé + trois vues Dynamic Island), module Expo local, config plugin (`NSSupportsLiveActivities`, `aps-environment` déduit d'`APP_ENV`, cible iOS 16.2).

⚠️ `expo prebuild -p ios` ne tourne pas sous Windows et **aucun build iOS n'a été lancé**. Une Live Activity ne fonctionne ni en simulateur ni dans Expo Go.

### Aussi
Module `bootstrap` : reprise de l'accès principal par une route inerte tant qu'`ADMIN_BOOTSTRAP_SECRET` n'est pas défini (404, comparaison à temps constant, secret d'au moins 24 caractères).

---

## [0.43.0] — 2026-08-11 — Phase 20 : Programme de fidélité (gain + utilisation)

### Objectif
Permettre à un club d'activer un programme de points : le client en gagne sur ses commandes et peut les convertir en réduction. Implémentation **réelle** (pas de mode démo) — seul le branchement Stripe reste à faire.

### Modèle
- `+` backend/prisma/migrations/20260728_phase20_loyalty/migration.sql (UUID/`gen_random_uuid()` — convention des tables existantes ; du TEXT rendait les FK impossibles)
- `~` backend/prisma/schema.prisma — `Venue.loyaltyEnabled` / `loyaltyPointsPerEuro` / `loyaltyPointValueCents` (config **par lieu**) ; `LoyaltyAccount` (solde **par organisation**) ; `LoyaltyTransaction` + enum `LoyaltyEntryKind` (registre immuable, `@@unique([orderId, kind])`) ; `Cart.redeemedPoints` ; `Order.discountCents` / `pointsRedeemed` / `pointsEarned`

### Backend
- `+` backend/src/modules/loyalty/{loyalty.service.ts, loyalty.controller.ts, loyalty.module.ts, loyalty.mock.ts}
- `+` backend/src/modules/cart/dto/redeem-points.dto.ts
- `~` backend/src/modules/cart/cart.service.ts — totaux remisés dans `computeView`, `setRedeemedPoints`, débit dans la transaction de `demoCheckout`
- `~` backend/src/modules/cart/cart.controller.ts — `PATCH /carts/:id/loyalty-points`
- `~` backend/src/modules/orders/orders.service.ts — gain à `PICKED_UP` (`awardLoyaltyPoints`) ; **contrôle défensif Stripe recalculé sur le total remisé** + débit dans la transaction de `createFromPaymentIntent`
- `~` backend/src/modules/venues/{dto/create-venue.dto.ts, dto/update-venue.dto.ts, venues.service.ts} — champs de config
- `~` backend/src/app.module.ts, modules/{cart,orders}/*.module.ts — câblage `LoyaltyModule`
- `~` 3 specs (`cart.service`, `orders.service`, `order-loss`) — `loyaltyDisabledProvider` partagé

### Admin
- `~` apps/admin/src/app/(admin)/organizations/[id]/page.tsx — bloc « Activer le programme de fidélité » + taux (points/euro, valeur du point), bornes ≥ 1
- `~` apps/admin/src/lib/api/admin-client.ts — champs `loyalty*` sur `Venue`/`VenueInput`

### Mobile
- `~` apps/mobile/src/screens/checkout.screen.tsx — section « Mes points » (solde, interrupteur, réduction, points à gagner) + total détaillé sous-total/remise/dû
- `~` apps/mobile/src/lib/api/mobile-api.ts — `apiGetLoyaltyStatus`, `apiSetCartPoints`, `LoyaltyStatus`, `BackendCart.loyalty`
- `~` apps/mobile/src/store/cart.store.ts (+`venueId`), src/screens/event-home.screen.tsx

### Invariants tenus (à vérifier en audit)
- Solde jamais négatif — contrôlé **au débit**, pas seulement à la saisie.
- Une commande ne crédite qu'une fois et ne débite qu'une fois (`@@unique([orderId, kind])`) → rejeu sans effet.
- Remise plafonnée au montant du panier ; ne consomme que les points nécessaires.
- Points gagnés sur le montant **réellement payé** (remise déduite).
- Gain à la **récupération** (PICKED_UP), pas au paiement : une commande annulée avant retrait ne rapporte rien.
- `balance` (cache) et le registre écrits dans la **même** transaction.

### Vérifs
- Bout en bout sur backend local : activation via API admin (2 pts/€, 1 c/point) ; commande 250 c récupérée → +5 pts (`Order.pointsEarned = 5`) ; panier 500 c avec 5 pts → remise 5 c → payé 495 c, solde 5 → 0 ; 9999 pts avec solde 0 → 400 ; points négatifs → 400 ; **solde en cache == somme du registre**.
- typecheck backend/admin/mobile **0** · lint **0** · jest **336/336** · `expo export -p web` OK.

### Reste
- Branchement Stripe réel (le contrôle défensif et le débit transactionnel sont déjà en place).
- ⚠️ L'écran de paiement n'a **pas** été vérifié visuellement : `EventHome` est stubbé dans `App.expo.tsx`, le parcours d'achat n'est donc pas atteignable en preview web.

---

## [0.42.0] — 2026-08-10 — Phase 19 : état live des commandes + « Je suis arrivé »

### Module C — état live dans « Mes commandes »
- `~` apps/mobile/src/screens/order-history.screen.tsx — 3 étapes visibles (Reçue → Préparation **orange** → Prête **vert**), barre de progression, pastille de statut, créneau de retrait affiché, rafraîchissement auto 10 s **uniquement s'il reste une commande en cours**, badge « en direct ». Passage à la typo Raleway (`HEAD.*`).
- `~` backend/src/modules/orders/orders.controller.ts — `GET /orders` et `/orders/:id` exposent le créneau (`CUSTOMER_SLOT_SELECT` : id/startAt/endAt/label/status seulement — `capacity`/`currentLoad` restent internes)
- `~` apps/mobile/App.expo.tsx — `OrderTracking` n'est plus stubbé (aucune dépendance native ; taper une commande menait à « Aperçu non disponible »)

### Module A — « Je suis arrivé »
- `+` backend/prisma/migrations/20260728_phase19_order_customer_arrived/migration.sql
- `~` backend/prisma/schema.prisma — `Order.customerArrivedAt` (horodatage et non booléen : la buvette peut trier par ancienneté d'attente)
- `~` backend/src/modules/orders/orders.service.ts — `markCustomerArrived` : propriétaire uniquement, refuse une commande terminée (400), **idempotent**, **ne change pas le statut**
- `~` backend/src/modules/orders/orders.controller.ts — `POST /orders/:id/arrived`
- `~` backend/src/modules/realtime/realtime.service.ts — événement **dédié** `customer_arrived` (et non `order_updated` : le board applique une maj optimiste sur `nextStatus` et ignorerait une transition vide)
- `~` apps/operator/{src/components/OrderCard.tsx, src/hooks/useDashboard.ts, src/lib/realtime/socket-client.ts, src/app/globals.css, src/app/dashboard/[eventId]/page.tsx} — carte qui pulse en orange (`.breakeat-arrived`, neutralisée sous `prefers-reduced-motion`) + encart « Client présent · X min »
- `~` apps/mobile/src/screens/order-history.screen.tsx — bouton orange tant que la commande est en cours, maj optimiste + rollback si échec

### Note Flaix
`FLAIX_CONTRACT.md` attribue les dashboards opérateur à Break Eat et ne définit **aucune** décision « client arrivé » ; l'API Flaix n'est pas branchée. La fonctionnalité est donc 100 % Break Eat ; prévenir Flaix en plus pourra se greffer sur `markCustomerArrived`.

### Vérifs
- Bout en bout (backend local + preview web) : statut PAID → PREPARING → READY **sans action utilisateur** (poll 10 s), couleurs mesurées `rgb(252,64,2)` / `rgb(22,163,74)`, créneau « Retrait 16:34 – 16:54 », clic « Je suis arrivé » → badge + `customer_arrived_at` persisté, 2ᵉ POST = même horodatage, 400 sur commande récupérée.
- typecheck backend/mobile/operator **0** · lint **0** · jest orders+realtime **107/107**.

---

## [0.41.1] — 2026-07-25 — Outillage : lancement local en un double-clic
- `+` demarrer-local.bat — démarre Docker (Postgres/Redis) + backend (3000) + manager (3001) + back-office (3003) dans des fenêtres indépendantes. Contexte : l'essai Railway a expiré, le développement se fait en local (cf. `REPRISE.md`).

---

## [0.41.0] — 2026-07-25 — Phase 18 : Plan des buvettes par lieu

### Objectif
Associer à chaque lieu un **plan des buvettes** (image créée sur Canva puis hébergée), affiché dans l'app pour aider le client à localiser la/les buvette(s). Deux emplacements : pastille sur la carte du lieu (découverte) + bouton sur la confirmation de commande. Viewer plein écran zoomable.

### Backend
- `~` backend/prisma/schema.prisma (`Venue.buvettePlanUrl`)
- `+` backend/prisma/migrations/20260725_phase18_venue_buvette_plan/migration.sql (`ALTER TABLE venues ADD COLUMN buvette_plan_url`)
- `~` backend/src/modules/venues/dto/create-venue.dto.ts, update-venue.dto.ts (`buvettePlanUrl?`)
- `~` backend/src/modules/venues/venues.service.ts (create + update)
- `~` backend/src/modules/venues/public-venues.controller.ts (select + sortie `buvettePlanUrl`)
- `~` backend/src/modules/events/public-events.controller.ts (`venue.buvettePlanUrl`)

### Admin
- `~` apps/admin/src/lib/api/admin-client.ts (`Venue`/`VenueInput` + `buvettePlanUrl`)
- `~` apps/admin/src/app/(admin)/organizations/[id]/page.tsx (champ « Plan des buvettes (URL) »)

### Mobile
- `+` apps/mobile/src/components/buvette-plan-viewer.tsx (Modal plein écran, ScrollView pinch-zoom iOS, web-safe)
- `~` apps/mobile/src/lib/api/mobile-api.ts (`PublicVenue.buvettePlanUrl` + `PublicEvent.venue.buvettePlanUrl`)
- `~` apps/mobile/src/screens/venue-discovery.screen.tsx (renommage « Lieux près de toi », CTA plan sous la carte, cartes de taille égale, cœur = CTA favori, « Gérer » retiré)
- `~` apps/mobile/src/screens/order-confirmation.screen.tsx (bouton « Voir le plan des buvettes »)
- `~` apps/mobile/src/store/cart.store.ts (`venueBuvettePlanUrl`, `initCart` 3ᵉ arg)
- `~` apps/mobile/src/screens/checkout.screen.tsx, event-home.screen.tsx, navigation/root-navigator.tsx (transport du plan jusqu'à la confirmation)

### Vérifs
- tsc backend/admin/mobile **0**, `expo export -p web` ✓, rendu web du CTA + viewer validé (pastille, ouverture plein écran, alignement des cartes 210px).
- ⚠️ **Démo** : les lieux de l'accueil sont encore des placeholders → le plan affiché vient de `placehold.co`. La plomberie backend/admin est réelle (le vrai plan remontera quand l'accueil sera câblé sur `/public/venues`).

---

## [0.40.0] — 2026-07-04 — Build iOS interne (EAS) + résolution de la saga des crashs

### Objectif
Livrer une **app iOS de test** installable via QR code (distribution interne, sans Mac, sans App Store) et faire qu'elle **s'ouvre** (série de crashs au démarrage).

### Cause racine des crashs (documentée dans REPRISE.md)
1. **Install pods KO** : `react-native-screens` résolvait en 4.25.2 (plage ouverte) → codegen incompatible RN 0.79 → versions alignées sur Expo SDK 53.
2. **Crash après splash #1** : composant racine enregistré sous `appName` (« BratEat ») au lieu de « main » attendu par l'AppDelegate → `registerRootComponent`.
3. **Crash après splash #2 (le vrai)** : **2 copies de React** dans le bundle (hoist pnpm) → `useState of null` dans `useFonts` → **singletons forcés dans `metro.config.js`**.

### Fichiers
- `~` apps/mobile/metro.config.js (`resolveRequest` : react/react-dom/react-native forcés depuis apps/mobile) — **fix principal**
- `~` apps/mobile/index.expo.js, index.js (`registerRootComponent` + garde-fou try/catch)
- `+` apps/mobile/src/components/crash-guard.tsx (ErrorBoundary + handler global `ErrorUtils` → écran d'erreur au lieu de crash)
- `~` apps/mobile/src/instrument.ts (`Sentry.init` en try/catch)
- `~` apps/mobile/src/navigation/root-navigator.tsx (QRScanner lazy via `getComponent`)
- `~` apps/mobile/package.json (deps alignées SDK 53 : react 19.0.0, react-native 0.79.6, screens ~4.11.1, safe-area ~5.4.0, async-storage ~2.1.2, @sentry/react-native ~6.14.0 ; `expo.install.exclude` = @types/react)
- `~` apps/mobile/app.config.js (icône/splash = logo-mark-orange, Sentry plugin prod-only, EAS projectId + owner break-eat-app-spe)
- `~` apps/mobile/eas.json (profil preview interne, appleTeamId 2A5L298Q4C)

---

## [0.39.0] — 2026-07 — Hébergement Vercel + typographie Raleway + refonte nav mobile

- **Migration Netlify → Vercel** (app web + admin) : `+` apps/mobile/vercel.json (SPA rewrites, region cdg1), `~` scripts/fix-web-assets.cjs (assets `.pnpm` → `/vendor` pour hôte statique), CORS backend + URL Vercel.
- **Typographie Raleway** : `~` apps/mobile/src/lib/theme.ts (`HEAD` Raleway, `BLOC` Oswald), `~` App.expo.tsx + App.tsx (chargement polices + défaut Raleway_500Medium), tous les écrans `FONT.*` → `HEAD.*`. `~` login.screen.tsx (Fredoka → Raleway).
- **Refonte nav mobile** : Panier en bas, Menu dans le bandeau orange, cœur favori sur les cartes, données d'accueil (favoris + à venir), flèche retour partout.

---

## [0.38.0] — 2026-06/07 — Phases 16-17 : découverte des lieux (géoloc) + back office SUPER_ADMIN

### Phase 16 — Découverte des lieux (mobile)
- `~` backend/prisma/schema.prisma + migrations `20260624_phase16_venue_geo`, `20260628_phase16_2_venue_search_terms`, `20260628_phase16_3_venue_flaix` (`latitude`/`longitude`, `searchTerms`, `flaixEnabled`/`flaixVenueId`).
- `+` backend/src/modules/venues/public-venues.controller.ts (`GET /public/venues?q=&lat=&lng=&radiusKm=`, Haversine, tri proximité, **lieux privés masqués côté serveur**).
- `~` apps/mobile/src/screens/venue-discovery.screen.tsx (recherche + géoloc), `src/lib/hooks/use-user-location.ts`, `src/lib/api/mobile-api.ts` (`apiSearchVenues`, `PublicVenue`).
- Handoff Flaix stubbé + demande de localisation au démarrage.

### Phase 17 — Back office SUPER_ADMIN (`apps/backoffice`, port 3003)
- Création club + lieu en un formulaire, logo club, **notifications push** (composer + programmées : `ScheduledNotification`), **suppression d'org**, **utilisateurs + groupes** CRUD, parser coordonnées GPS (DMS + décimal), rayon 10 km.
- Migration `20260628_phase17_scheduled_push_backoffice`.

### Note
Détail fichier par fichier de 16-17 non reconstitué ici (voir git : commits `d70c463` → `984218a`). Les phases 18, iOS et Vercel ci-dessus sont, elles, exhaustives.

---

## [0.37.0] — 2026-06-15 — Bloc B (pages, retraits, créneaux) + C4 (parrainage exploitant)

### Bloc B — Configuration enrichie
- **Pages multiples dans l'app** (B1) : le modèle `HomeAppearance` accepte désormais `pages: AppPage[]` (illimité). Nouveau type d'action carte `'page'` (ouvre une page in-app) en plus de `'url'` (Instagram, YouTube…). Éditeur admin : section « Pages secondaires » + composant `CardEditor` réutilisable + aperçu multi-écrans. Mobile : navigation interne entre accueil et pages dans `AppearanceHome`.
- **1–4 points de retrait par buvette** (B2) : `pickup-points.service` plafonne à 4 par supplier/event + endpoint DELETE (refusé si commandes liées). Event page : select buvette + suppression + regroupement visuel.
- **Créneaux personnalisables / illimités** (B3) : générateur en lot (N créneaux consécutifs de durée fixe) sur la page événement, en plus de l'ajout unitaire. Aucune limite de nombre.

### Bloc C4 — Exploitant externe (code de parrainage)
- Schéma : `Supplier.isExternal` + `Supplier.referralCode` (unique). Migration appliquée en SQL (drift PK pré-existant → ALTER direct).
- Backend : génération de code `BE-XXXXXX` unique, endpoints `POST /suppliers/:id/referral` (régénérer) et `GET /suppliers/referral/:code` (lookup).
- Admin : checkbox « Exploitant externe » à la création + carte « Parrainage » (affichage/copie/régénération du code) + badge dans la liste.

### Bloc C — fondation push Expo (canal choisi par le client)
- **Backend** `NotificationsModule` : `ExpoPushService` (envoi via l'API Expo, batches de 100, purge des jetons invalides), `PushTokensService` + endpoints `POST/DELETE /push-tokens`. Table `push_tokens` (migration SQL directe) + modèle Prisma `PushToken`. Test unitaire vert.
- **Mobile** : `apiRegisterPushToken` / `apiUnregisterPushToken` (sans dépendance native).
- ⚠️ **App mobile = React Native bare** (pas Expo-managed) : l'obtention du jeton Expo nécessite d'installer les modules Expo + config FCM (Android) / APNs (iOS) + rebuild natif — étape côté client avant activation.

### Bloc C — logique livrée (C1, C2, C3) sur la fondation Expo
- **C1 — Notifs par étape** : `OrderNotificationsService` envoie un push au client à chaque transition de commande, selon des modèles éditables (clé app-settings `app.notifications`). Hook dans `OrdersService.transition` (fire-and-forget). Page admin **Notifications** (toggle + titre/message par étape, variable `{orderNumber}`).
- **C2 — Push programmés** : modèle `ScheduledPush` + cron `@nestjs/schedule` (chaque minute) qui envoie les pushs dont l'heure est passée. Endpoints CRUD + page admin **Campagnes & push** (date/heure, ciblage org ou événement, multiples).
- **C3 — Campagne -50 % auto** : même système, `kind=DISCOUNT_CAMPAIGN` + `discountPercent` ; déclenchement auto à l'heure (ex. fin de match) → push d'annonce. ⚠️ L'**application réelle de la remise au panier** se branche au checkout (invariant Stripe) — pièce de suivi identifiée, non incluse.

### Reste (suivi)
- Application de la remise C3 au checkout (cart → snapshot prix → PaymentIntent).
- Mobile : setup natif Expo (modules + FCM/APNs + rebuild) puis `registerForPushNotificationsAsync` → `apiRegisterPushToken`.

---

## [0.36.0] — 2026-06-12 — Bloc A : Comptabilité + images produits + opérateur amélioré

### Nouvelles fonctionnalités
- **Section Comptabilité** (`/accounting`) : CA TTC, CA HT, TVA collectée (10 %), panier moyen, tableau détaillé par événement. Accessible depuis le groupe "Pilotage" de la nav (icône Receipt).
- **Images produits** : champ URL dans le formulaire de création produit (aperçu live). Thumbnail affiché dans la liste. `apiCreateProduct` accepte `imageUrl?`.
- **Opérateur — résumé produits par colonne** : bandeau "Coca-Cola ×8 · Hot-Dog ×3" en tête de chaque colonne du board — vue d'ensemble de ce qu'il y a à préparer.
- **Zone de préparation supprimée** de l'UI buvettes (champ retiré du formulaire création + page détail). Le champ reste en base pour compatibilité.

### Corrections
- Mot de passe `admin@breakeat.test` réinitialisé directement en base (argon2id).
- `apiCreateProduct` : signature étendue avec `imageUrl?: string`.

---

## [0.35.0] — 2026-06-08 — « Apparence de l'app » v2 : Flaix toggle, réordonnancement cartes, Jost, wording optionnel

### Contexte
Spec complète du client pour le configurateur d'écran d'accueil :
police Jost pour les descriptions, aucun wording obligatoire (icône/image seule valide), réordonnancement des cartes (↑/↓), toggle Flaix (désactive l'interface et passe la main à Flaix — plan du stade), mise à jour mobile.

### Admin — appearance/page.tsx — 6 améliorations
~ `apps/admin/src/app/(admin)/appearance/page.tsx`
  - **Toggle Flaix** : carte dédiée « Intégration Flaix » avec switch ON/OFF animé + description complète (Phase 11.5 à venir).
  - **Réordonnancement cartes** : boutons ▲/▼ sur chaque carte ; `moveCard(id, dir)` swap propre dans le tableau.
  - **Wording non-obligatoire** : `addCard` crée avec `title: ''` ; input `placeholder="Titre (optionnel)"` ; le preview masque le `<div>` si le titre est vide → carte icône-seule ou image-seule valide.
  - **Normalisation** : `flaixTakeover: v.flaixTakeover ?? false` ajouté dans le bloc de chargement (compat configs antérieures).
  - **Sous-titre en Jost** dans le preview (`var(--font-jost), "Jost", sans-serif`, weight 400).
  - **`patchFlaix(v)`** helper pour mettre à jour `appearance.flaixTakeover`.
~ `apps/admin/src/app/layout.tsx` — chargement de la police **Jost** (Google Fonts, subsets latin, weights 300/400/500/600, variable `--font-jost`) aux côtés d'Inter.

### Mobile — types + chemin Flaix
~ `apps/mobile/src/lib/api/mobile-api.ts` — `flaixTakeover?: boolean` ajouté à `HomeAppearance`.
~ `apps/mobile/src/screens/event-home.screen.tsx` — si `appearance.flaixTakeover === true`, affiche un écran placeholder « Plan du lieu / Intégration Flaix à venir » (Phase 11.5) avant de tomber sur l'AppearanceHome standard.

### Reste (prochaine itération)
- Cartes icône côté app (lucide-react-native — module natif, rebuild requis).
- Upload d'image (S3/local — URL en attendant).
- Écran carte/menu style Burger King (2ᵉ écran).
- Phase 11.5 — intégration SDK Flaix (attendu côté Flaix).

---

## [0.34.0] — 2026-06-08 — « Apparence de l'app » : éditeur de cartes (accueil) + branding exposé à l'app

### Contexte
Point 3 du plan (brancher le branding sur l'app), élargi par le client en un **configurateur d'écran d'accueil** : le manager compose des cartes (icône OU image, couleurs, taille, disposition), avec presets par type de lieu. Choix validés : **les deux écrans** (accueil d'abord), styles **globaux + surcharge par carte**, image par **upload** (infra de stockage à venir ; URL en attendant).

### Admin — éditeur « Apparence de l'app » (accueil) — aligné sur le cahier des charges client
+ `apps/admin/src/app/(admin)/appearance/page.tsx` — éditeur avec **aperçu live** (maquette téléphone) :
  - **En-tête configurable** : logo centré (toggle), **titre MAJUSCULE**, **sous-titre minuscule**, couleurs titre/sous-titre (cf. maquettes Le Mans FC / BoursoBank).
  - **Cartes** : 3 visuels — **texte seul** (ex. TRIBUNE NORD/SUD/EST/OUEST en doré), **icône** (set Lucide fourni), ou **image** (photo plein cadre + titre en surimpression). Surcharge couleur texte/icône par carte.
  - **Disposition** : 1 colonne (vertical) ou 2 côte à côte ; taille de carte sm/md/lg.
  - **Presets** : Stade (cartes texte tribunes), Restauration entreprise (cartes photo), Festival/Concert (cartes icône) — points de départ à affiner ensemble.
  - Sauvegarde/chargement en app-settings (`app.appearance.home`, ORGANIZATION) ; **normalisation** au chargement (compat configs antérieures).
~ `apps/admin/src/app/(admin)/layout.tsx` — item **« Apparence de l'app »** (`Palette`) dans Configuration.

### Backend — branding + apparence exposés à l'app cliente
~ `backend/src/modules/events/public-events.controller.ts` — `GET /public/events/:id` renvoie `branding { primaryColor, logoUrl }` (événement puis org en fallback) + `appearance` (config `app.appearance.home` de l'org, ou `null`). **Vérifié live** (4 cartes + titre).

### App mobile — RENDU de l'écran d'accueil configurable (boucle fermée)
~ `apps/mobile/src/lib/api/mobile-api.ts` — types `HomeAppearance`/`AppCard`/`AppCardAction` + `branding`/`appearance` sur `PublicEvent`.
~ `apps/mobile/src/screens/event-home.screen.tsx` — si une apparence est définie, rend le **gabarit** (logo centré → titre MAJUSCULE → sous-titre → grille de cartes), sinon **repli** sur la sélection de stand actuelle. **Actions** mappées : `supplier` → menu de la buvette, `scan` → QR, `url` → lien ; `orders` no-op (pas d'écran liste). Cartes **texte + image** en RN core (cartes icône en v2 avec `lucide-react-native`).

### Qualité — boucle dashboard → backend → app vérifiée
- Admin `typecheck` 0 · `lint` 0 · Backend `typecheck` 0 · **Mobile `typecheck` 0**.
- Backend **relancé en watch** : `GET /public/events/:id` expose bien `branding` + `appearance` (4 cartes « TRIBUNE »).

### Reste (point 3)
- **Cartes icône côté app** (corporate/festival) — v2 : `lucide-react-native` + `react-native-svg` (module natif → rebuild). Le **Stade** (cartes texte) marche déjà.
- **Upload d'image** (stockage S3/local — infra à brancher ; URL en attendant).
- **Écran carte/menu** (2ᵉ écran, style Burger King — pur frontend admin).
- **Définir ensemble** le contenu fin de chaque template + l'action de chaque carte.

---

## [0.33.0] — 2026-06-08 — Section « Buvettes » (config une fois → rattacher aux événements)

### Contexte
Demande client : pouvoir **configurer les buvettes une fois** (au niveau du club) puis les **attribuer à chaque événement**, avec un **accès direct** à l'ensemble d'une buvette. Le modèle le supportait déjà (Supplier = org-level, Event↔Supplier M:N) mais il **manquait une section dédiée** dans le menu (les buvettes ne se créaient que dans le wizard ou la fiche événement). **Aucun changement backend** (CRUD fournisseur déjà complet : GET / GET :id / PATCH :id / PATCH :id/status).

### Livré (frontend admin)
+ `apps/admin/src/app/(admin)/suppliers/page.tsx` — **liste des buvettes** (nouvelle section) : création (nom + zone), cartes premium (`surface`/`shadowCard`, icône `Store`, badge de statut Ouverte/En pause/Fermée/Hors ligne), description « config une fois → rattacher ».
~ `apps/admin/src/app/(admin)/layout.tsx` — item **« Buvettes »** (`Store`) dans le groupe Configuration.
~ `apps/admin/src/app/(admin)/suppliers/[id]/page.tsx` — fil d'Ariane `← Événements` → `← Buvettes` ; dé-emoji `🏪` + badge de statut dans l'en-tête ; **carte « Réglages »** (édition nom/zone via `apiUpdateSupplier` + bascule de **statut** OPEN/PAUSED/CLOSED/OFFLINE via `apiUpdateSupplierStatus`) ; **carte « Rattacher à un événement »** (dropdown événements + `apiAttachSupplier`). Gestion produits/catégories/prix : **inchangée** (déjà présente).
~ `apps/admin/src/lib/api/admin-client.ts` — `apiUpdateSupplier(orgId, id, {name?, preparationZone?})` (`PATCH /…/suppliers/:id`) + `apiUpdateSupplierStatus(orgId, id, status)` (`PATCH /…/suppliers/:id/status`).

### Qualité
- Admin `typecheck` exit 0 · `lint` 0. Endpoint `PATCH …/suppliers/:id/status` **vérifié en live** (HTTP 200). Aucune migration, aucun changement backend.

### Consolidation des buvettes dupliquées (fait, avec accord)
- **Données** : 3 « Buvette Nord » CLOSED **orphelines** (0 référence : 0 produit/commande/comptoir/attache) supprimées en transaction → **1 seule** « Buvette Nord » (OPEN, 5 produits, 20 commandes, comptoirs + événement intacts).
~ `apps/admin/src/app/(admin)/demo-setup/page.tsx` — Step 2 **réutilise** une buvette nommée « Buvette Nord » si elle existe (`apiGetSuppliers` → find), sinon la crée. Plus de doublons à l'avenir (comme le lieu).

---

## [0.32.0] — 2026-06-07 — Refonte v3 « chaleureux premium » : Inter + Lucide + canevas crème (bloc 1)

### Contexte
Pivot de direction artistique (client) : Fredoka jugée « trop enfant » pour des outils pro → on **abandonne Fredoka** au profit d'**Inter** ; emojis de navigation remplacés par un **jeu d'icônes Lucide** (ligne fines) ; direction **« chaleureux premium »** (canevas blanc cassé chaud, cartes blanches qui ressortent, profondeur DOUCE et NEUTRE, orange maîtrisé). Le logo « B éclair » est laissé tel quel (revu plus tard). **Bloc 1** = fondations + sidebar admin + dashboard manager ; les autres pages suivront.

### Fondations (package brand + 3 apps)
~ `packages/brand/src/brand.ts` — `font` → Inter via `--font-sans` (était Fredoka) ; `bg` `#ffffff` → `#fcfaf8` (crème) ; `inkSoft` `#44403c` → `#57514c` ; nouveaux tokens `surface #ffffff` (cartes), `shadowCard` + `shadowSoft` **neutres en couches** (fini l'ombre orangée générique), `radius {card:16, control:12, pill:999}`.
~ `apps/{admin,operator,backoffice}/src/app/layout.tsx` — `next/font/google` Fredoka → **Inter** (variable font, `--font-sans`).
~ `apps/{admin,operator,backoffice}/src/app/globals.css` — body `font-family` → `var(--font-sans)` + fallback système ; `background #fcfaf8` ; `color #2d2926`.
+ `lucide-react` ajouté aux 3 apps (vérifié authentique : registry npm officiel, repo `lucide-icons/lucide`, licence ISC).

### Admin — sidebar + dashboard
~ `apps/admin/src/app/(admin)/layout.tsx` — nav **groupée** (Pilotage / Configuration / Organisation / Système / Outils), **icônes Lucide** (fini les emojis), **pastille active arrondie** (au lieu du filet gauche), rail **blanc** sur canevas crème.
~ `apps/admin/src/app/(admin)/events/page.tsx` — section renommée **« Événements & configuration »** + description grise (le centre de paramétrage : buvettes, créneaux, retraits, écrans, stats).
~ `apps/admin/src/app/(admin)/dashboard/page.tsx` — dé-emoji (greeting ; `InfoCard` 🏢/🔒/🎪 → `Building2`/`Lock`/`CalendarDays` ; bouton ↻ → `RefreshCw` ; chevron `›` → `ChevronRight`) ; cartes `surface` + `shadowCard` (hover `shadowSoft` + lift) ; typo resserrée (letter-spacing négatif sur les chiffres).

### Admin — « Lieu » intégré à Organisation (section « Lieux » retirée)
Décision produit (client) : **un club = un lieu**. La section multi-lieux n'a plus de sens et le formulaire d'événement demandait de **coller un UUID de venue** — supprimé.
~ `apps/admin/src/app/(admin)/layout.tsx` — item « Lieux » retiré du menu (import `MapPin` retiré).
~ `apps/admin/src/app/(admin)/organizations/[id]/page.tsx` — **carte « Lieu »** (nom + adresse + fuseau) : crée le lieu s'il n'existe pas, sinon le met à jour ; `SectionCard` passé en `surface`/`shadowCard` ; cas multi-sites résiduel affiché en chips (lecture seule).
~ `apps/admin/src/app/(admin)/events/page.tsx` — fini l'UUID : le formulaire **utilise le lieu du club automatiquement** (0 lieu → invite vers Organisation + submit désactivé ; 1 → affichage lecture seule ; >1 → menu déroulant).
~ `apps/admin/src/lib/api/admin-client.ts` — `apiUpdateVenue(orgId, venueId, {name?,address?,timezone?})` → `PATCH /organizations/:orgId/venues/:id` (endpoint backend **déjà existant**).
~ `apps/admin/src/app/(admin)/venues/page.tsx` — réduit à une **redirection** vers Organisation (anciens favoris).

### Qualité
- Admin / Operator / Backoffice : `typecheck` exit 0 · `lint` 0.
- Aucune migration, aucun changement backend (réutilise le `PATCH` venue existant).

### Consolidation des lieux dupliqués + correction de la cause racine
La base de démo avait **4 lieux dupliqués** « Patinoire des Spartiates » (cause réelle : la page **Démo Spartiates** — et le wizard — créaient un nouveau lieu à chaque run).
- **Données** (transaction SQL, données de démo, avec accord explicite) : 3 événements repointés sur le lieu canonique (celui des 20 commandes + 2 comptoirs), **3 doublons supprimés** → **1 seul lieu** (`UPDATE 3` events · `DELETE 3` venues · commandes/comptoirs intacts).
- **Cause racine** : `wizard/page.tsx` **et** `demo-setup/page.tsx` **réutilisent désormais** le lieu existant de l'org (via `apiGetVenues` → `apiUpdateVenue`) au lieu d'en créer un nouveau. Plus de doublons à l'avenir.
- **Événements dupliqués nettoyés** (accord explicite) : 3 événements « Match Spartiates Hockey » en double (DRAFT/CANCELLED, 0 commande) supprimés en transaction (FK vérifiées : `event_suppliers` CASCADE, le reste à 0). État final démo : **1 lieu · 1 événement actif · 20 commandes · 2 comptoirs**.

### Admin — sweep premium des pages (dé-emoji + cartes surface/shadowCard)
Application de la recette « chaleureux premium » aux pages de liste/config : titres dé-emoji (texte net + letter-spacing), cartes `BRAND.bg` → `BRAND.surface` (blanc sur canevas crème) + `shadowCard`, emojis d'état vide → icônes Lucide en pastille, chevrons `›` → `ChevronRight`.
~ `dashboard` (déjà), `events` (en-tête), `organizations/[id]` (carte Lieu) — faits plus haut.
~ `settings` (Paramètres) · `groups` (Groupes) · `team` (Équipe) · `operator-screens` (Écrans opérateur) · `feature-flags` · `simulator` — dé-emoji + surface/shadowCard ; chips fournisseur 🏪 → `Store`, badges, etc.
- **Piège évité** : `replace_all` `background: BRAND.bg` sans virgule capture `BRAND.bgSubtle` → toujours inclure la virgule (`background: BRAND.bg,`).

### Sweep complet (3 apps)
~ **Admin** — toutes les pages : fiche événement (8 titres de cartes dé-emoji + visibilité/copie en Lucide), détails (groupe/écran/fournisseur), wizard (icônes templates → Lucide Trophy/Tent/Building2, recap + labels dé-emoji, push → Zap), démo-setup, renommage **« Configurer mon lieu »**.
~ **Backoffice** — sidebar refonte (Lucide + pastille active), KPI cards `surface`/`shadowCard`.
~ **Operator** (console rush, design conservé) — chips fournisseur 🏪 → `Store`, en-têtes de colonnes dé-emoji, « 🍔 BREAK EAT » → « BREAKEAT », popup `CheckCircle2`/`Bell`, ombres adoucies.
- **Qualité finale** : admin / operator / backoffice `typecheck` 0 · `lint` 0.

### Reste (hors sweep — prochaines features validées)
Section **« Buvettes »** dédiée (config une fois → rattacher aux événements), puis **câbler la couleur** sur l'app mobile. *(Toggle Flaix parqué — attend le code Flaix. Option non retenue : fusion Organisation + Équipe.)*

---

## [0.31.0] — 2026-06-07 — Admin : allègement typographique (Fredoka) + Wizard multi-buvettes

### Contexte
Deux ajustements du panel manager dans la même session. (1) Le dashboard manager paraissait « trop noir / gras » : Fredoka **conservée** mais **poids allégés** et near-black `#1c1917` adouci en anthracite chaud. (2) Le wizard guidé ne configurait qu'**un seul** point de vente ; or un même lieu/stade peut exploiter **plusieurs buvettes ou stands**. Le parcours configure désormais **N buvettes** en une fois (1 lieu → N fournisseurs), chacune avec sa zone de préparation, son point de retrait, ses catégories et son menu.

### Design — allègement Fredoka (package brand, propagé aux 3 apps)
~ `packages/brand/src/brand.ts` — `ink` `#1c1917` → `#2d2926` (anthracite chaud adouci). Token **unique** → admin + operator + backoffice.
~ 16 pages admin — `fontWeight: 800` → `600` (dashboard, events, events/[id], venues, groups, groups/[id], settings, feature-flags, simulator, team, operator-screens, operator-screens/[id], organizations/[id], suppliers/[id], demo-setup, wizard). Fredoka est chargée en `['400','500','600','700']` → un `800` inline clampait déjà à 700 ; on descend volontairement à 600.

### Admin — Wizard multi-buvettes
~ `apps/admin/src/app/(admin)/wizard/page.tsx` — refonte de l'étape « Produits » en **« Buvettes & produits »** :
  - nouveau type `Buvette { id, name, prepZone, pickupPoint, categories[], products[] }` ; `WizardData.buvettes: Buvette[]` (remplace les champs à plat `supplierName`/`prepZone`/`categories`/`products`/`pickupPoints`).
  - étape 2 : N cartes buvette (ajout/retrait, min. 1) via `BuvetteCard`, chacune avec nom, zone de prépa, point de retrait, catégories et table produits/prix **indépendants**. Le `<select>` catégorie d'un produit n'expose que les catégories de **sa** buvette.
  - étape 3 (« Créneaux ») : le point de retrait étant désormais par buvette, l'étape ne gère plus que le générateur de créneaux (partagés par l'événement) + un encart **lecture seule** « buvette → point de retrait ».
  - exécution : 1 lieu + 1 événement, **catégories dédupliquées** sur toutes les buvettes (créées une fois → `catMap`), puis **une tâche par buvette** (fournisseur + attachement + point de retrait + produits), puis créneaux / notifs / push / activation. Log de progression dynamique.
  - templates (Stade/Festival/Entreprise) pré-remplissent 2 buvettes (Stade Nord/Sud, Festival Food Truck/Bar) ou 1 (Entreprise).

### Qualité
- Admin : `typecheck` exit 0 · `lint` 0.
- **Aucune migration, aucune dépendance npm, aucun changement backend** — le multi-fournisseur par événement était déjà supporté (Org→Suppliers N, Event↔Supplier M:N, `PickupPoint` rattachable à un `supplierId`). Le wizard orchestre l'existant.

---

## [0.30.0] — 2026-06-07 — Phase 15 : Dashboard Manager (analytics org/événement, lecture seule)

### Contexte
Le board opérateur était riche (réception temps réel), mais le **manager** n'avait **aucune visibilité opérationnelle** : le `/dashboard` admin n'était qu'un lanceur de navigation. Cette phase livre la première brique d'analytics **lecture seule** au service du client payant (le gérant de club) : un module backend `stats` (aucune migration), la **transformation du dashboard admin** en tableau de bord opérationnel, et un bloc **stats par événement** sur la fiche événement. Les chiffres se **réconcilient avec le back office** SUPER_ADMIN (mêmes règles CA).

### Règle de revenu (source unique, calquée sur BackofficeService)
Une commande compte au CA **seulement** si `paymentStatus = SUCCEEDED`. `Order.totalCents` est **TTC** ; `CA HT = round(CA TTC / (1 + vatRate))`, `vatRate` lu depuis `app.reporting.vatRate` (fallback **0.1** = 10 %). `Order` porte `organizationId` **et** `eventId` directement → agrégations sans jointure. Top produits via `orderItem.groupBy` scoppé par `order: { eventId, paymentStatus: SUCCEEDED }` (`productNameSnapshot` + `lineTotalCents`).

### Backend — module stats (lecture seule, aucune migration)
+ `backend/src/modules/stats/stats.service.ts` — `getOrgOverview(orgId, userId)` (KPIs org : CA HT/TTC, nb commandes, panier moyen HT/TTC, nb événements + **événements en cours** `startAt ≤ now ≤ endAt`, rollup revenu par événement) et `getEventStats(eventId, userId)` (revenu, panier moyen, **répartition complète par statut** zéro-seedée sur les 8 `OrderStatus`, **top 10 produits**). Privés : `toHtCents(ttc)=round(ttc/(1+vat))`, `averageBasket()` avec garde division-par-zéro. Accès gaté **MANAGE_ROLES** (ORG_ADMIN, MANAGER) — le CA est sensible, OPERATOR/MARKETING exclus ; SUPER_ADMIN bypass.
+ `backend/src/modules/stats/stats.controller.ts` — `@UseGuards(JwtAuthGuard)`, base path vide ; `GET organizations/:orgId/stats` et `GET events/:eventId/stats` (`ParseUUIDPipe` + `@CurrentUser().sub`).
+ `backend/src/modules/stats/stats.module.ts` — provider `StatsService` + controller.
+ `backend/src/modules/stats/stats.service.spec.ts` — **7 tests** : math CA à 10 %, merge rollup + comptage « en cours », org vide (zéros + pas de division par zéro), refus OPERATOR (403 + **aucune** requête revenu), breakdown statut complet + top produits, 404 événement inconnu **avant** tout check d'accès, non-membre 403.
~ `backend/src/app.module.ts` — `StatsModule` enregistré (Phase 15).

### Admin — dashboard opérationnel + stats par événement
~ `apps/admin/src/lib/api/admin-client.ts` — section stats : interfaces `RevenueBlock`/`BasketBlock`/`OrgEventStat`/`OrgStatsOverview`/`TopProduct`/`EventStats` (statut typé via l'union `OperatorOrderStatus`) + `apiGetOrgStats(orgId)` / `apiGetEventStats(eventId)`.
~ `apps/admin/src/app/(admin)/dashboard/page.tsx` — **réécrit** : de lanceur de navigation → tableau de bord org. KPIs (CA HT avec « TVA 10 % », CA TTC, Commandes, Panier moyen TTC, Événements + « N en cours »), liste **Performance par événement** (badge « ● En cours » calculé client), accès rapide board opérateur. Dégradation propre : OPERATOR/MARKETING (403) voient une carte « Statistiques réservées aux managers » au lieu d'une erreur.
~ `apps/admin/src/app/(admin)/events/[id]/page.tsx` — carte **📊 Statistiques de l'événement** (KPIs + répartition par statut + top produits). Fetch **isolé** du `Promise.all` principal → un 403 manager-only n'altère jamais le reste de la fiche.

### Qualité
- Backend : **26 suites / 313 tests** (306 → +7) · `typecheck` exit 0 · `lint` 0
- Admin : `typecheck` exit 0 · `lint` 0 · `build` ✓ (15 routes · `/dashboard` 4.97 kB · `/events/[id]` 8.71 kB)
- Opérateur (régression) : `typecheck` exit 0 · `lint` 0 — **aucune** migration, **aucune** dépendance npm ajoutée

---

## [0.29.0] — 2026-06-07 — Corrections post-audit Codex (sécurité écran public + hygiène Git + batch résilient)

### Contexte
Audit Codex (frontière précédente : 2026-06-02). Trois correctifs livrés ; un quatrième finding (pipeline racine Turbo) **vérifié sain** et documenté plutôt que « corrigé ».

### Sécurité (P1)
~ `backend/src/modules/orders/public-orders.controller.ts` — `GET /public/orders/event/:eventId/ready` était **sans garde** : connaître l'UUID d'un événement **privé** suffisait à lire les n° publics de ses commandes prêtes. Ajout `@UseGuards(OptionalJwtAuthGuard)` + `groupsService.canAccessEvent(eventId, user?.sub ?? null)` → PUBLIC : anonyme OK ; PRIVATE : membre authentifié seulement ; sinon **404** identique (pas de fuite d'existence). Parité avec `PublicEventsController` (Phase 14.4).
~ `backend/src/modules/orders/orders.module.ts` — `imports: [..., GroupsModule]`
+ `backend/src/modules/orders/public-orders.controller.spec.ts` — 3 tests (anonyme autorisé · propagation `sub` · **404 + `findReadyByEvent` jamais appelé** quand refusé)

### Robustesse UX (P2)
~ `apps/operator/src/app/dashboard/[eventId]/page.tsx` — `batchAdvance` : `Promise.all` → **`Promise.allSettled`** + `loadSnapshot()` **toujours** exécuté + bannière ambre dismissible (`batchError`) « N/total commandes n'ont pas pu être avancées ». Un échec en milieu de lot ne laisse plus un état mixte silencieux.

### Hygiène Git (P2)
~ `.gitignore` — `*.tsbuildinfo` ajouté (section Build outputs)
- `apps/admin/tsconfig.tsbuildinfo`, `apps/operator/tsconfig.tsbuildinfo` — **dé-suivis** (`git rm --cached`, fichiers conservés sur disque)

### Pipeline racine Turbo (P1 audit — non-bug)
- `turbo run typecheck/build/lint` **vérifié sain** ici (3× exit 0, pnpm 11.3.0 = `packageManager`). CI (`.github/workflows/ci.yml` via `pnpm/action-setup@v4`), Vercel (`vercel.json` → `pnpm install` + `pnpm build`) et Railway (`nixpacks.toml` → `corepack prepare pnpm@11.3.0`) provisionnent tous pnpm. L'échec Codex « Unable to find package manager binary » = **sandbox** sans pnpm au PATH, pas le dépôt. Fallback fiable : builds **package par package** (`pnpm --filter`).

### Qualité
- Backend : **25 suites / 306 tests** (303 → +3) · `typecheck` exit 0
- Opérateur : `typecheck` exit 0 · `lint` 0 · `build` ✓ (`/dashboard/[eventId]` 10.5 kB)

---

## [0.28.0] — 2026-06-07 — Phase 11.4c : regroupement visuel « X commandes similaires » (cartes empilées + batch)

### Contexte
En plein rush, le même panier est commandé en boucle (dix « Burger + Frites »). Les préparer carte par carte gaspille des gestes. Cet incrément **empile les paniers identiques** d'une colonne en une seule carte groupée — composition affichée une fois, badges de n° de commande, et un bouton **batch** qui fait avancer tout le lot au statut suivant d'un clic (« se préparent ensemble »). Affichage **pur owned by Break** : aucune commande n'est fusionnée, chacune garde son cycle de vie. Distinct de la difficulté Flaix (11.5, en attente du code Flaix). Toggle **désactivé par défaut** → rétrocompat totale.

### Client opérateur
+ `apps/operator/src/lib/screens/grouping.ts` — `groupSimilarOrders(orders)` : cluster par signature de composition (`productId:quantity` trié, FIFO-préservé) ; `compositionSignature` ; types `OrderGroup`/`GroupedLine`. Singletons = groupe de 1 → board groupé = **sur-ensemble** strict du board plat.
+ `apps/operator/src/components/OrderGroupCard.tsx` — carte « empilée » (faux stack en profondeur) : chip `🧩 N commandes`, total articles + âge de la plus ancienne, badges `#n°` (max 10 + `+K`), composition partagée (`× total`), bouton **batch** contextuel (`Accepter/Préparer/… les N`) + dépliage `Voir les N` → `OrderCard` individuelles (actions par commande conservées). Groupe de 1 → `OrderCard` normale.
~ `apps/operator/src/components/DashboardColumn.tsx` — nouvelle API : `orders: Order[]` + `toCardProps` + `grouped?` + `onBatchAdvance?` ; rend des `OrderGroupCard` quand `grouped`, cartes plates sinon (compteur d'en-tête = nombre de **commandes**, pas de groupes)
~ `apps/operator/src/components/OrderCard.tsx` — `elapsed` exporté (réutilisé par la carte de groupe)
~ `apps/operator/src/app/dashboard/[eventId]/page.tsx` — toggle header « 🧩 Grouper » (off par défaut) ; `batchAdvance(orders)` → transition du statut courant pour tout le groupe en parallèle (`Promise.all`) puis `loadSnapshot()`
~ `apps/operator/src/stories/DashboardColumn.stories.tsx` — migrées vers la nouvelle API (`Order[]` + `toCardProps`) + story « 6 commandes identiques (groupées) »

### Qualité
- `pnpm --filter @break-eat/operator typecheck` → **exit 0** · lint **0 erreur** · `build` → **✓** (`/dashboard/[eventId]` 10.3 kB)
- Aucun changement backend → suites jest inchangées (**88/88** orders)

---

## [0.27.0] — 2026-06-07 — Phase 11.4 : board opérateur rendu des écrans configurables (onglets + filtrage + Récap produits)

### Contexte
La fondation backend (`0.25.0`) et l'UI admin (`0.26.0`) permettaient de **définir** des écrans opérateur. Cet incrément les **rend** enfin sur le board : le dashboard opérateur affiche désormais **un onglet par écran configuré** (« Commandes Immédiates », « 1ère mi-temps », « Prêtes », « Récupérées », « Écran Général »…), chacun filtrant le flux de commandes temps réel par **statut + créneau (slotKind) + catégorie/produit**. Ajout du **panneau Récap produits** (agrégation par catégorie) et de l'**Accès rapide** (recherche par n° de commande ou nom client) — la moitié droite de la capture de référence. Hors périmètre (différé) : le **regroupement « X commandes similaires »** (11.4c) et l'affichage du **plan de préparation Flaix** (11.5, en attente du code Flaix).

### Backend — enrichissement du payload dashboard (11.4a)
~ `backend/src/modules/orders/orders.service.ts` — `findDashboardByEvent` enrichi pour que les écrans puissent filtrer/afficher côté client : chaque **commande** porte `slotKind` (aplati depuis `order.slot.kind`, défaut `IMMEDIATE`) + `customerName` (`user.displayName` uniquement — jamais email/téléphone sur le board partagé) ; chaque **ligne** porte `categoryId` + `categoryName` (résolus via **un seul** `product.findMany` batché sur les `productId` distincts — `OrderItem` n'a pas de relation `product`). `PICKED_UP` ajouté à `DASHBOARD_STATUSES` (l'écran « récupérées » a pour défaut `[PICKED_UP, RECOVERED]`). Forme `{ eventId, counts, orders }` conservée.
~ `backend/src/modules/orders/orders.service.spec.ts` — `product: { findMany }` ajouté au mock Prisma ; 2 nouveaux tests (enrichissement slotKind/customerName/categoryId/categoryName + lookup batché dédupliqué ; skip du lookup produit quand aucune ligne) ; test statuts mis à jour (inclut `PICKED_UP`). **88/88** sur le module orders.

### Client opérateur (11.4a)
~ `apps/operator/src/lib/api/orders-client.ts` — `OrderItem` (+`categoryId`/`categoryName`), `Order` (+`slotKind`/`customerName`) ; types `OperatorScreenKind`/`SlotKind`/`ScreenFilters`/`ResolvedOperatorScreen`/`ResolvedScreensResponse` ; `fetchResolvedScreens(eventId, token, supplierId?)` → `GET /events/:eventId/operator-screens/resolved`
+ `apps/operator/src/lib/screens/filter.ts` — helpers **purs** (testables) : `itemMatchesFilters` (include/exclude catégorie+produit), `hasActiveFilters`, `orderMatchesScreen` (gate créneau + ≥1 ligne passant les filtres), `buildScreenColumns` (mini-Kanban scoppé à l'écran), `countScreenOrders` (badge d'onglet)

### UI board opérateur (11.4a + 11.4b)
~ `apps/operator/src/app/dashboard/[eventId]/page.tsx` — fetch des écrans résolus (config statique, 1 fois) ; **barre d'onglets** `ScreenTabBar` (icône + nom + compteur live) ; le board rend les **colonnes de l'écran actif** via `buildScreenColumns`, **fallback** sur le Kanban fixe historique quand aucun écran configuré ; toggle header « 📊 Récap » (initialisé depuis `filters.showRecap` de l'écran)
+ `apps/operator/src/components/RecapPanel.tsx` — panneau droit : **Accès rapide** (input → max 8 résultats #numéro + nom + StatusBadge) et **Récap produits** (agrégation `catégorie → produits` avec totaux, en-tête `N cmd · N u`, tri par quantité)

### Qualité
- `pnpm --filter @break-eat/backend typecheck` → **exit 0** · lint **0 erreur** · `jest orders` → **88/88**
- `pnpm --filter @break-eat/operator typecheck` → **exit 0** · lint **0 erreur** · `build` → **✓** (`/dashboard/[eventId]` 9.37 kB)

---

## [0.26.0] — 2026-06-07 — Phase 11.3 : UI admin des écrans opérateur (CRUD templates + application par événement)

### Contexte
La fondation backend (`0.25.0`) exposait deux surfaces de routes (templates org-scoped + jonction par événement). Cet incrément livre l'**UI admin** qui les pilote : un développeur/manager peut créer des **modèles d'écran réutilisables** au niveau organisation, définir leurs **conditions d'affichage**, puis les **appliquer/réordonner/activer par événement**. Périmètre frontend admin uniquement — le rendu opérateur (11.4) et le contrat FlaixPrepPlan (11.5) restent en attente.

### Client API + navigation
~ `apps/admin/src/lib/api/admin-client.ts` — section « Operator Screens (Phase 11) » : types `OperatorScreenKind`/`SlotKind`/`OperatorOrderStatus`/`ScreenFilters`/`OperatorScreenTemplate`/`EventOperatorScreen`/`CreateOperatorScreenInput`/`UpdateOperatorScreenInput` + 9 fonctions (`apiGetOperatorScreens`/`apiGetOperatorScreen`/`apiCreateOperatorScreen`/`apiUpdateOperatorScreen`/`apiDeleteOperatorScreen` ; `apiGetEventScreens`/`apiApplyEventScreen`/`apiUpdateEventScreen`/`apiRemoveEventScreen`) ; ajout de `kind?: SlotKind` à l'interface `Slot`
~ `apps/admin/src/app/(admin)/layout.tsx` — entrée de nav « 🖥️ Écrans opérateur » (`/operator-screens`) entre Groupes et Feature Flags

### Builder de conditions partagé
+ `apps/admin/src/components/operator-screens/screen-form.tsx` — source unique des libellés (`KIND_LABELS`/`SLOT_KIND_LABELS`/`STATUS_LABELS` + ordres) ; `ScreenDraft` (forme plate) + `EMPTY_DRAFT` + `templateToDraft`/`draftToInput` ; composant `<ScreenConditionsForm>` (nom, kind, icône, sortOrder, enabled, puis chips multi-toggle créneaux/statuts/fournisseurs/catégories + case « récap »). Réutilisé par les pages création **et** édition pour éviter ~150 lignes dupliquées. **Note** : filtres niveau produit (`productIds`/`excludeProductIds`) + `excludeCategoryIds` câblés côté serveur mais **différés** dans l'UI (seuls `categoryIds` (inclusion) + `showRecap` exposés).

### Pages CRUD templates (org-scoped)
+ `apps/admin/src/app/(admin)/operator-screens/page.tsx` — liste + création inline ; cartes (icône, nom, badge « désactivé », résumé `summarize()` des conditions, badge kind, compteur d'événements appliqués) liant vers le détail
+ `apps/admin/src/app/(admin)/operator-screens/[id]/page.tsx` — édition (via `<ScreenConditionsForm>`) + suppression (zone de danger) ; bannière indiquant le nombre d'événements où le modèle est appliqué

### Application par événement
~ `apps/admin/src/app/(admin)/events/[id]/page.tsx` — carte « 🖥️ Écrans opérateur » : `load()` étendu (`apiGetEventScreens` + `apiGetOperatorScreens` dans le `Promise.all`) ; sélecteur des modèles non encore appliqués → `apiApplyEventScreen` ; liste triée par ordre effectif (`lien.sortOrder ?? template.sortOrder`) avec réordonnancement ▲/▼ (persiste un ordre explicite `0..n-1` uniquement pour les lignes dont le `sortOrder` a dérivé), bascule Activer/Désactiver et Retirer ; lien « Gérer les modèles → » vers `/operator-screens`

### Qualité
- `pnpm --filter @break-eat/admin typecheck` → **exit 0**
- `pnpm --filter @break-eat/admin lint` → **0 erreur**
- `pnpm --filter @break-eat/admin build` → **✓ 15 routes** (`/operator-screens` 2.41 kB, `/operator-screens/[id]` 2.17 kB, `/events/[id]` 7.45 kB)

---

## [0.25.0] — 2026-06-07 — Phase 11 (fondation backend) : écrans opérateur configurables (templates réutilisables)

### Contexte
Le board opérateur doit devenir **paramétrable** : ajouter des écrans, les afficher seulement pour certains créneaux, avec conditions d'affichage (statuts, fournisseurs, catégories/produits). Décision de co-conception : on commence par les **écrans configurables** modélisés comme **templates réutilisables au niveau organisation** (définis une fois — ex. « Spartiates buvette » — puis appliqués à plusieurs événements). Cet incrément livre **uniquement la fondation backend** (schéma + migration + module CRUD + résolution). L'UI admin (11.3), le rendu opérateur (11.4) et le contrat FlaixPrepPlan (11.5) restent en attente.

### Schéma & migration (bloc 11.1)
~ `backend/prisma/schema.prisma` — `enum SlotKind {IMMEDIATE|PAUSE_1|PAUSE_2|GENERAL|CUSTOM}` + `Slot.kind` (@default IMMEDIATE, moment de récupération **portable** entre événements) ; `enum OperatorScreenKind {ORDERS_QUEUE|READY|RECOVERED|GENERAL}` ; `model OperatorScreenTemplate` (org-scoped : `name`, `kind`, `icon?`, `sortOrder`, `enabled`, `slotKinds[]`, `statuses[]` (`OrderStatus`), `supplierIds[]`, `filters Json`, timestamps) ; `model EventOperatorScreen` (jonction `eventId`+`templateId`, `sortOrder?`/`enabled` override par événement, `@@unique([eventId,templateId])`) ; `Organization.operatorScreenTemplates` + `Event.operatorScreens`
+ `backend/prisma/migrations/20260606_phase11_operator_screens/migration.sql` — `CREATE TYPE slot_kind` + `operator_screen_kind` ; `ALTER TABLE slots ADD COLUMN kind` (NOT NULL DEFAULT 'IMMEDIATE') ; `CREATE TABLE operator_screen_templates` (arrays `slot_kind[]`/`order_status[]`/`text[]`, `filters JSONB DEFAULT '{}'`, `TIMESTAMP(3)`) + `event_operator_screens` ; FK `ON DELETE CASCADE` + unique `(event_id, template_id)` + index. Appliquée via `prisma migrate deploy` (non destructif) puis `prisma generate`.

### Backend — OperatorScreensModule (bloc 11.2)
+ `backend/src/modules/operator-screens/operator-screens.service.ts` — cœur : `createTemplate`/`listTemplates`/`getTemplate`/`updateTemplate`/`deleteTemplate` (org-scoped, écriture `ORG_ADMIN`/`MANAGER`, lecture tout membre, SUPER_ADMIN bypass) ; `applyToEvent`/`listEventScreens`/`updateEventScreen`/`removeEventScreen` (jonction, résout event→org) ; `resolveForEvent(eventId, userId, supplierIdParam?)` (consommateur board : pin fournisseur `membership.supplierId ?? param`, statuts par défaut depuis `kind` via `DEFAULT_STATUSES`, `sortOrder` effectif = lien ?? template, tri, masquage des écrans d'un autre fournisseur quand épinglé) ; statiques `sanitizeFilters` (whitelist clés connues + dédup) et `mapKnownError` (P2002→Conflict) ; exporte `ScreenFilters` + `ResolvedOperatorScreen`
+ `backend/src/modules/operator-screens/operator-screen-templates.controller.ts` — `organizations/:orgId/operator-screens` (POST/GET/GET :screenId/PATCH/DELETE)
+ `backend/src/modules/operator-screens/event-operator-screens.controller.ts` — `events/:eventId/operator-screens` (GET `/resolved` ?supplierId, GET liste, POST apply, PATCH/DELETE :linkId)
+ `backend/src/modules/operator-screens/operator-screens.module.ts`
+ `backend/src/modules/operator-screens/dto/create-operator-screen.dto.ts` · `update-operator-screen.dto.ts` · `apply-event-screen.dto.ts` · `update-event-screen.dto.ts`
+ `backend/src/modules/operator-screens/operator-screens.service.spec.ts` — 10 tests (sanitizeFilters ×3, createTemplate ×2, resolveForEvent ×3, applyToEvent ×2)
~ `backend/src/app.module.ts` — `OperatorScreensModule` enregistré (section « Phase 11 »)

### Qualité
- `pnpm --filter @break-eat/backend typecheck` → **exit 0**
- `pnpm --filter @break-eat/backend lint` → **0 erreur**
- `operator-screens.service.spec.ts` → **10/10**
- Migration appliquée via `prisma migrate deploy` (non destructif, conforme au garde-fou Prisma) ; client régénéré

---

## [0.24.1] — 2026-06-06 — Refonte design : board opérateur + STATUS_COLORS centralisé + LoginForm partagé

### Contexte
La refonte white-label `0.23.0` avait rebrandé le **login** et le **shell** de l'app operator, mais le **board opérateur** (page dashboard + composants kanban) était resté sur l'ancienne palette sombre et la table des couleurs de statut était **dupliquée 3×**. Cet incrément termine l'alignement white/orange du board et établit `StatusBadge.tsx` comme **source de vérité unique** des couleurs + libellés de statut. **Périmètre : alignement de marque uniquement** — la restructuration **par créneau** (#17) reste en attente de la démonstration du workflow par le product owner.

### Centralisation statut (source de vérité unique)
~ `apps/operator/src/components/StatusBadge.tsx` — exporte `STATUS_COLORS` + `STATUS_LABELS` (8 statuts) ; palette raffinée (`PAID` orange `#FC4002`, `ACCEPTED` bleu, `PREPARING` violet, `READY` vert, `PICKED_UP` cyan, `COMPLETED` stone, `CANCELLED` rouge, `RECOVERED` ambre)

### Composants kanban (tokens BRAND + dédup)
~ `apps/operator/src/components/OrderCard.tsx` — import `BRAND` + `STATUS_COLORS` ; suppression du `STATUS_COLORS` local dupliqué ; carte `border BRAND.border` + `borderLeft 4px solid color` ; boutons d'action mappés sur `STATUS_COLORS`
~ `apps/operator/src/components/DashboardColumn.tsx` — import `BRAND` + `STATUS_COLORS` ; suppression des maps `COLUMN_BG`/`HEADER_COLOR` ; `headerColor = STATUS_COLORS[status]` ; conteneur `bgSubtle` + `borderTop 3px headerColor`
~ `apps/operator/src/components/NotificationPopup.tsx` — import `BRAND` + `STATUS_COLORS` ; `bg = isReady ? STATUS_COLORS.READY : BRAND.orange`

### LoginForm opérateur partagé
+ `apps/operator/src/components/LoginForm.tsx` — login unique (lockup `BreakEatLogo` + « Portail opérateur » + CTA orange), stocke `operator_token` ; consommé par home + dashboard
~ `apps/operator/src/app/page.tsx` — utilise le `LoginForm` partagé (suppression du LoginForm inline)
~ `apps/operator/src/app/dashboard/[eventId]/page.tsx` — header blanc de marque (`BreakEatLogo` + wordmark « BREAKEAT » + sous-titre `grey`), chip fournisseur orange (🏪), compteur en `grey`, helper `HeaderButton` (blanc, hover orange) pour ↺ / plein écran ⊞⊠ / Déconnexion ; wrapper `bgSubtle` + Fredoka ; suppression de l'ancien LoginForm sombre inline (`#1f2937`/« 🍔 BREAK EAT »)

### Qualité
- `pnpm --filter @break-eat/operator typecheck` → **exit 0**
- `pnpm --filter @break-eat/operator lint` → **exit 0**
- `pnpm --filter @break-eat/operator build` → **✓ 4 routes** (`/dashboard/[eventId]` 7.56 kB)
- `STATUS_COLORS`/`STATUS_LABELS` ne sont plus définis qu'à **un seul endroit** (était : 3 copies)

---

## [0.24.0] — 2026-06-03 — Phase 14 : Groupes, accès privé aux événements & Back Office (SUPER_ADMIN)

### Contexte
Trois livrables liés : (1) **groupes/segments** rattachés à l'organisation avec adhésion manuelle + auto-rattachement par **domaine email** ; (2) **accès privé** au niveau de l'événement (`EventVisibility PUBLIC|PRIVATE` + liaison `EventGroup`), **enforcé côté serveur** (404 pour non-membre) ; (3) **Back Office** plateforme (`apps/backoffice`, port 3003, garde `SUPER_ADMIN`) avec KPIs globaux, gestion des organisations et supervision des groupes. Codes promo ciblés par groupe : conçus, **non construits**.

### Schéma & migration (bloc 14.1)
~ `backend/prisma/schema.prisma` — `enum EventVisibility {PUBLIC|PRIVATE}` ; `Event.visibility` (@default PUBLIC) + `Event.groups` ; `model Group` (`organizationId`, `name`, `description?`, `emailDomain?`, `@@unique([organizationId,name])`) ; `model GroupMember` (`source GroupMemberSource @default MANUAL`, `@@unique([groupId,userId])`) ; `model EventGroup` (`@@id([eventId,groupId])`, `@@index([groupId])`) ; `enum GroupMemberSource {MANUAL|DOMAIN}`
+ `backend/prisma/migrations/20260603_phase14_groups_event_visibility/migration.sql`

### Backend — GroupsModule (blocs 14.2 → 14.4)
+ `backend/src/modules/groups/groups.module.ts`
+ `backend/src/modules/groups/groups.controller.ts` — base `organizations/:orgId/groups` (`JwtAuthGuard`) ; 8 routes (CRUD groupe + CRUD membres)
+ `backend/src/modules/groups/groups.service.ts` — CRUD, membres par email, `applyDomainMembershipsForUser()` (auto-rattachement `DOMAIN`), `canAccessEvent()` (enforcement privé)
+ `backend/src/modules/groups/dto/create-group.dto.ts` · `update-group.dto.ts` · `add-group-member.dto.ts`
~ `backend/src/modules/events/public-events.controller.ts` — `canAccessEvent()` → **404** identique pour non-membre (aucune fuite d'existence)

### Backend — BackofficeModule (bloc 14.5)
+ `backend/src/modules/backoffice/backoffice.module.ts`
+ `backend/src/modules/backoffice/backoffice.controller.ts` — base `/backoffice`, `@Roles(SUPER_ADMIN)`
+ `backend/src/modules/backoffice/backoffice.service.ts` — `getGlobalKpis()` : `revenue{caTtcCents, caHtCents, vatRate}`, `ordersCount`, `averageBasket{htCents, ttcCents}`, `accountsCount`, `organizationsCount` ; **CA HT = round(TTC / (1 + vatRate))**, `vatRate = 0.10` (resto sur place) ; + orgs CRUD/activation cross-tenant
+ `backend/src/modules/backoffice/backoffice.service.spec.ts`
+ `backend/src/modules/backoffice/dto/create-backoffice-org.dto.ts` · `update-backoffice-org.dto.ts`

### Back Office app (bloc 14.6) — apps/backoffice, port 3003
+ App Next.js 15 dédiée (TanStack Query, `@break-eat/brand`), auth `SUPER_ADMIN` (clés `backoffice_token`/`backoffice_user`)
+ `(backoffice)/overview/page.tsx` (KPIs) · `organizations/page.tsx` + `organizations/[id]/page.tsx` · `groups/page.tsx` (supervision cross-tenant lecture seule)
+ `components/status-badge.tsx` (badge statut org — hors route App Router) · `login/page.tsx` · `layout.tsx`
+ `public/logo-full.png` · `logo-mark.png` · `.gitignore`

### Bloc 14.7 — Dashboard CLUB : visibilité + groupes
~ `backend/src/modules/events/dto/update-event.dto.ts` — +`visibility?` (EventVisibility) +`groupIds?` (UUID[])
~ `backend/src/modules/events/events.service.ts` — `update()` : set `visibility` + **remplacement transactionnel** du set `EventGroup` (validation appartenance org → 400 sinon) ; `findOne()` inclut `groups{groupId}` ; `EventWithSuppliers.groups?` optionnel
~ `backend/src/modules/events/events.service.spec.ts` — +4 tests (set visibility, remplacement groupes, vidage `[]`, rejet groupe cross-org)
~ `apps/admin/src/lib/api/admin-client.ts` — +`type EventVisibility`, `AdminEvent.visibility?`/`groups?` ; `apiUpdateEvent` +`visibility?`/`groupIds?` ; +types `Group`/`GroupMember` + 8 fonctions (`apiGetGroups`…`apiRemoveGroupMember`)
~ `apps/admin/src/app/(admin)/layout.tsx` — +entrée nav `{ /groups, 🏷️, "Groupes" }`
+ `apps/admin/src/app/(admin)/groups/page.tsx` — liste + création (nom, description, domaine)
+ `apps/admin/src/app/(admin)/groups/[id]/page.tsx` — édition méta, membres (ajout/retrait, badge Manuel/Domaine), suppression
~ `apps/admin/src/app/(admin)/events/[id]/page.tsx` — +carte « 🔒 Accès & visibilité » (radios public/privé + multi-select groupes si privé)
~ `apps/admin/src/app/(admin)/events/page.tsx` — +badge « 🔒 Privé »

### Qualité (bloc 14.8)
- `pnpm typecheck` (backend) → **exit 0** ; `pnpm test` (backend) → **291/291 — 23 suites — 0 failure**
- `pnpm typecheck` (admin) → **exit 0** ; `pnpm build` (admin) → **✓ 14 routes** (+`/groups` +`/groups/[id]`)
- `groupIds` **remplace** le set quand fourni (`[]` = vide ; omis = inchangé) ; écriture en `$transaction`

---

## [0.23.0] — 2026-06-03 — Refonte design white-label : package @break-eat/brand (white/orange)

### Contexte
Refonte visuelle complète des surfaces web (admin + operator) vers l'identité Break Eat : fond **blanc** neutre (zéro forme décorative), **orange vif `#FC4002`**, police **Fredoka** sur toute l'UI, wordmark officiel **« BREAKEAT »** (artwork PNG) et logo **« B éclair »** (lockup complet sur login, mark seul sur dashboard). Objectif : centraliser tous les tokens de design dans un package partagé pour garantir **une seule source de vérité** white-label réutilisable par les 3 surfaces.

### Package partagé (nouveau)
+ `packages/brand/package.json` — `@break-eat/brand` (consommé via `workspace:*`)
+ `packages/brand/src/brand.ts` — objet `BRAND` : orange `#FC4002`, orangeDark `#DA3702`, orangeSoft, orangeTint, ink `#1c1917`, inkSoft `#44403c`, grey `#a8a29e`, border `#ece3dd`, bg `#ffffff`, bgSubtle `#faf7f5`, shadowSoft, shadowButton, font Fredoka + `type Brand`
+ `packages/brand/src/BreakEatLogo.tsx` — composant logo (lockup complet `logo-full.png` + mark seul `logo-mark.png`)
+ `packages/brand/src/index.ts` — barrel export (`BRAND`, `Brand`, `BreakEatLogo`)
~ `apps/admin/next.config.ts` + `apps/operator/next.config.ts` — `transpilePackages: ['@break-eat/brand']`
~ `apps/admin/package.json` — dépendance `@break-eat/brand: workspace:*`

### Shims admin (re-export — compat imports existants)
+ `apps/admin/src/lib/brand.ts` — re-export depuis `@break-eat/brand`
+ `apps/admin/src/components/brand/BreakEatLogo.tsx` — re-export

### Rebrand admin — chrome
~ `apps/admin/src/app/layout.tsx` — `next/font/google` Fredoka, wordmark PNG (Raleway retiré)
~ `apps/admin/src/app/(admin)/layout.tsx` — sidebar blanche, entrée nav active orange, logo mark
~ `apps/admin/src/app/(admin)/dashboard/page.tsx` — cartes nav + health badge BRAND
~ `apps/admin/src/app/login/page.tsx` — lockup complet sur login
~ `apps/admin/src/app/globals.css` + `apps/admin/src/app/page.tsx`

### Rebrand admin — 10 pages internes (tokens BRAND)
~ `(admin)/team/page.tsx` · `(admin)/venues/page.tsx` · `(admin)/events/page.tsx` · `(admin)/events/[id]/page.tsx` · `(admin)/feature-flags/page.tsx` · `(admin)/settings/page.tsx` · `(admin)/demo-setup/page.tsx` · `(admin)/suppliers/[id]/page.tsx` · `(admin)/organizations/[id]/page.tsx` · `(admin)/simulator/page.tsx`

**Convention de mapping appliquée à l'identique sur les 10 pages :**
- Bleus primaires `#2563eb`/`#3b82f6` → `BRAND.orange` (hover → `orangeDark`) ; CTA sombres « + Nouveau… » → orange + hover ; boutons navigation sombres `#111827`/`#1f2937` → `BRAND.ink`
- `#111827` (titres) → `ink` ; `#374151`/`#1f2937` (labels) → `inkSoft` ; `#6b7280`/`#9ca3af` (muted) → `grey`
- Bordures `#d1d5db`/`#e5e7eb` → `border` ; fonds clairs `#f9fafb`/`#f3f4f6` → `bgSubtle` ; cartes `#fff` → `bg` **+ `border`** ; ombres → `rgba(28,25,23,0.06)` / `shadowSoft`
- color-picker white-label (org + event) default `#2563eb` → `BRAND.orange` ; `fontFamily: BRAND.font` sur conteneur, `inherit` sur inputs/selects/buttons/textarea

**Couleurs sémantiques PRÉSERVÉES (hors palette historique) :** erreur rouge, succès vert, warning ambre, money `#059669`, badges rôle/scope catégoriels, légende lifecycle `STATUS_COLOR` (PAID/ACCEPTED/PREPARING/READY/PICKED_UP/COMPLETED/RECOVERED/CANCELLED — partagée avec l'opérateur), `#7c3aed` rush simulateur.

### Rebrand operator
~ `apps/operator/src/app/page.tsx` (login) · `apps/operator/src/app/layout.tsx` (shell) · `apps/operator/src/app/globals.css` — même identité white/orange + Fredoka

### Qualité
- `pnpm --filter @break-eat/admin typecheck` → **exit 0 — 0 erreur**
- `grep (admin)` chrome bleu/gris/bordure → **0 résiduel** ; seules subsistent les couleurs lifecycle sémantiques (`#3b82f6` PAID, `#6b7280` COMPLETED) dans la légende `STATUS_COLOR` du simulateur — **intentionnel**

---

## [0.22.1] — 2026-06-02 — Audit Phase 11 & 12 — P1 fix + P2/P3 corrections

### Audit P1 — Sécurité : enforcement supplierId dashboard

**Bug** : un opérateur avec supplierId assigné pouvait retirer/modifier le paramètre `?supplierId=` dans l'URL pour voir les commandes des autres fournisseurs.

~ `backend/src/modules/orders/orders.controller.ts` — `findDashboard()` : lit maintenant `membership.supplierId` depuis la DB ; si l'opérateur a un fournisseur assigné, ce fournisseur est **toujours appliqué** (ignoring query param). Les opérateurs sans assignment gardent l'accès complet.

### Audit P2 — Branding : vidage des champs logoUrl / primaryColor

**Bug** : envoyer une chaîne vide `''` pour effacer `logoUrl` échouait la validation `@IsUrl()`. Impossible de supprimer un logo une fois défini.

~ `backend/src/modules/organizations/dto/update-org-branding.dto.ts` — `@Transform('' → null)` sur `logoUrl`, `primaryColor`, `description` ; types passent à `string | null`
~ `backend/src/modules/events/dto/update-event.dto.ts` — même correction

### Audit P3 — Dashboard admin : cartes de navigation incomplètes

**Amélioration** : les cartes de la page d'accueil admin ne référençaient pas les sections Équipe et Lieux ajoutées en Phase 12.

~ `apps/admin/src/app/(admin)/dashboard/page.tsx` — +cartes Équipe (`/team`) et Lieux (`/venues`)

---

## [0.22.0] — 2026-06-02 — Phase 12 complétée : Blocs 12.7 · 12.8 · 12.9

### BLOC 12.7 — Invitation opérateur & gestion d'équipe

**Schéma**
~ `backend/prisma/schema.prisma` — `OrganizationMember.supplierId` (FK vers Supplier) + relation `Supplier.assignedOperators`
+ `backend/prisma/migrations/20260602_phase12_7_operator_supplier_assignment/migration.sql`

**Backend**
+ `backend/src/modules/organizations/dto/invite-member.dto.ts` — `InviteMemberDto` (email + role + supplierId?)
~ `backend/src/modules/organizations/organizations.service.ts` — +`inviteByEmail()` +`getMembers()` +`removeMember()` +`updateBranding()`
~ `backend/src/modules/organizations/organizations.controller.ts` — +`GET /:id/members` +`POST /:id/invite` +`DELETE /:id/members/:memberId` +`PATCH /:id/branding`
~ `backend/src/modules/users/users.service.ts` — `findByIdWithMemberships()` inclut maintenant `supplier` pour l'opérateur

**Admin panel**
~ `apps/admin/src/lib/api/admin-client.ts` — +`OrgMemberWithUser` +`apiGetOrgMembers()` +`apiInviteMember()` +`apiRemoveMember()`
+ `apps/admin/src/app/(admin)/team/page.tsx` — page équipe : tableau membres (email/rôle/fournisseur), formulaire invitation par email
~ `apps/admin/src/app/(admin)/layout.tsx` — +entrée nav "Équipe"

### BLOC 12.8 — Branding (logo, couleur, description)

**Schéma**
~ `backend/prisma/schema.prisma` — `Organization` +`logoUrl` +`primaryColor` +`description` ; `Event` +`description` +`logoUrl` +`primaryColor`
+ `backend/prisma/migrations/20260602_phase12_8_branding/migration.sql`

**Backend**
+ `backend/src/modules/organizations/dto/update-org-branding.dto.ts` — `UpdateOrgBrandingDto`
~ `backend/src/modules/events/dto/update-event.dto.ts` — +`description` +`logoUrl` +`primaryColor`
~ `backend/src/modules/events/events.service.ts` — `update()` persiste les champs branding
~ `backend/src/modules/organizations/organizations.service.ts` — +`updateBranding()`
~ `backend/src/modules/organizations/organizations.controller.ts` — +`PATCH /:id/branding`

**Admin panel**
~ `apps/admin/src/lib/api/admin-client.ts` — branding fields dans `Organization` et `AdminEvent` +`apiUpdateOrgBranding()` +`apiUpdateEvent()`
~ `apps/admin/src/app/(admin)/organizations/[id]/page.tsx` — section Branding (logo preview, color picker, description)
~ `apps/admin/src/app/(admin)/events/[id]/page.tsx` — section Branding (description événement, logo, couleur)

### BLOC 12.9 — Dashboard opérateur filtré par fournisseur

**Backend**
~ `backend/src/modules/orders/orders.controller.ts` — `GET /event/:id/dashboard` accepte `?supplierId=uuid`
~ `backend/src/modules/orders/orders.service.ts` — `findDashboardByEvent()` filtre par `supplierId` si fourni

**Operator app**
~ `apps/operator/src/lib/api/orders-client.ts` — +`fetchMeWithMemberships()` +`OperatorMembership` ; `fetchDashboard()` accepte `supplierId?`
~ `apps/operator/src/app/page.tsx` — après login : lit `memberships[0].supplierId`, stocke `operator_supplier_id` + `operator_supplier_name` dans localStorage, affiche badge fournisseur
~ `apps/operator/src/app/dashboard/[eventId]/page.tsx` — lit `operator_supplier_id`, badge fournisseur dans header
~ `apps/operator/src/hooks/useDashboard.ts` — option `supplierId?` transmise à `fetchDashboard()`

---

## [0.21.0] — 2026-06-02 — Phase 13 : Mobile V1 — Parcours Client Complet

### Contexte
Implémentation du parcours client end-to-end sur l'application mobile React Native : scanner un QR code → choisir un stand → ajouter des articles → sélectionner un créneau → passer une commande demo → suivre la commande en temps réel.

### Backend — BLOC 13.1 (Endpoints publics)
+ `backend/src/modules/events/public-events.controller.ts` — 3 routes sans auth : GET /public/events/:id, GET /public/events/:id/suppliers/:supplierId/products, GET /public/events/:id/slots
~ `backend/src/modules/events/events.module.ts` — +PublicEventsController

### Backend — BLOC 13.2 (Demo Checkout)
~ `backend/src/modules/cart/cart.service.ts` — +demoCheckout() : crée un Order PAID sans Stripe (DemoGuard)
~ `backend/src/modules/cart/cart.controller.ts` — +POST /carts/:id/demo-checkout (DemoGuard + JwtAuthGuard)

### Mobile — BLOC 13.3 (Stores)
+ `apps/mobile/src/store/auth.store.ts` — token + user state avec AsyncStorage persistence
+ `apps/mobile/src/store/cart.store.ts` — panier local (items, slot, supplierId, eventId)

### Mobile — BLOC 13.4 (API Client)
+ `apps/mobile/src/lib/api/mobile-api.ts` — toutes les fonctions API mobiles (auth, public events, cart, orders)

### Mobile — BLOC 13.5 (Screens × 9)
+ `apps/mobile/src/screens/login.screen.tsx` — Login / Register dark theme
+ `apps/mobile/src/screens/qr-scanner.screen.tsx` — Scanner QR (VisionCamera v4) + saisie manuelle
+ `apps/mobile/src/screens/event-home.screen.tsx` — Accueil événement + sélecteur de stand
+ `apps/mobile/src/screens/supplier-catalog.screen.tsx` — Catalogue produits par catégorie + ajout panier
+ `apps/mobile/src/screens/cart.screen.tsx` — Panier (quantités, total, slot sélectionné)
+ `apps/mobile/src/screens/slot-selector.screen.tsx` — Sélection créneau horaire avec barre de capacité
+ `apps/mobile/src/screens/checkout.screen.tsx` — Récapitulatif + fake card + demo checkout
+ `apps/mobile/src/screens/order-confirmation.screen.tsx` — Confirmation animée avec N° de commande
+ `apps/mobile/src/screens/order-tracking.screen.tsx` — Suivi temps réel (polling 5s) avec étapes visuelles

### Mobile — BLOC 13.6 (Navigation + Deep Links)
~ `apps/mobile/src/navigation/root-navigator.tsx` — Stack complet 9 screens + deep link breakeat://event/:eventId + rehydrate auth
~ `apps/mobile/app.config.js` — +react-native-vision-camera plugin + camera permission iOS/Android

### Dépendances installées
+ `react-native-vision-camera@^4.7.3` — scanner QR natif (useCodeScanner)
+ `@react-native-async-storage/async-storage@^3.1.1` — persistance du token JWT

### Qualité
- pnpm typecheck (mobile) : exit 0 — 0 erreur
- pnpm lint (mobile) : exit 0 — 0 erreur
- pnpm typecheck (backend) : exit 0 — 0 erreur
- pnpm lint (backend) : exit 0 — 0 warning
- pnpm test (backend) : 273/273 — 22 suites — 0 failure

---

## [0.20.0] — 2026-06-02 — Phase 12 : Admin Panel V1 Complet + Operator Home V2

### Contexte
Complétion du panel admin pour le parcours démo end-to-end. Ajout de la gestion des lieux, catégories, produits, points de retrait, créneaux et QR codes. Wizard "Spartiates Hockey" en 1 clic. Refonte complète de l'accueil opérateur avec sélecteur d'événements.

### Fichiers créés / modifiés

#### Admin App — BLOC 12.1 (admin-client.ts)
~ `apps/admin/src/lib/api/admin-client.ts` — +12 fonctions API : Venue, Category, Product, PickupPoint, Slot (CRUD complet)

#### Admin App — BLOC 12.2 (Venues)
+ `apps/admin/src/app/(admin)/venues/page.tsx` — CRUD lieux avec copie UUID

#### Admin App — BLOC 12.3 (Produits par fournisseur)
+ `apps/admin/src/app/(admin)/suppliers/[id]/page.tsx` — Détail fournisseur : catégories + produits CRUD (prix €, catégorie, description)

#### Admin App — BLOC 12.4 (Event Detail enrichi)
~ `apps/admin/src/app/(admin)/events/[id]/page.tsx` — +Venue info +Pickup Points +Time Slots +QR Code +Lien dashboard opérateur +Liens fournisseurs vers /suppliers/[id]

#### Admin App — BLOC 12.5 (Nav + Demo Wizard)
~ `apps/admin/src/app/(admin)/layout.tsx` — +Lieux +Démo Spartiates dans sidebar
+ `apps/admin/src/app/(admin)/demo-setup/page.tsx` — Wizard one-click "Spartiates Hockey" (9 étapes : venue → event → supplier → categories → products → pickup points → slots → activate)

#### Operator App — BLOC 12.6 (Home V2)
~ `apps/operator/src/app/page.tsx` — Home refaite : login dark + sélecteur d'événements auto-chargé depuis /auth/me/memberships + saisie UUID manuelle

### Score final
**TypeScript : 0 erreur | ESLint : 0 erreur | Tests : 273/273 — 22 suites — 0 failure**

---

## [0.19.0] — 2026-06-02 — Phase 11 : Admin Panel

### Contexte
Panel d'administration Next.js 15 complet pour gérer les organisations, événements, feature flags, paramètres et le simulateur. Authentification JWT propre, layout protégé, API client centralisé.

### Fichiers créés / modifiés

#### Backend — BLOC 11.1 (Auth + Users)
~ `backend/src/modules/users/users.service.ts` — +`findByIdWithMemberships(id)` (inclut memberships + organizations)
~ `backend/src/modules/auth/auth.service.ts` — +`meWithMemberships(userId)` délègue à UsersService
~ `backend/src/modules/auth/auth.controller.ts` — +`GET /auth/me/memberships` (JwtAuthGuard)

#### Admin App — BLOC 11.2 (Infrastructure)
~ `apps/admin/next.config.ts` — +`NEXT_PUBLIC_API_URL` dans env block
+ `apps/admin/src/lib/api/admin-client.ts` — client API complet (auth, orgs, events, suppliers, feature-flags, settings, simulator)

#### Admin App — BLOC 11.3 (Pages)
~ `apps/admin/src/app/page.tsx` — redirect client-side (token → /dashboard, sinon /login)
+ `apps/admin/src/app/login/page.tsx` — formulaire login → JWT → memberships → localStorage
+ `apps/admin/src/app/(admin)/layout.tsx` — layout protégé, sidebar nav, logout
+ `apps/admin/src/app/(admin)/dashboard/page.tsx` — health badge, 5 nav cards
+ `apps/admin/src/app/(admin)/organizations/[id]/page.tsx` — détail org, membres, add member
+ `apps/admin/src/app/(admin)/events/page.tsx` — liste + création événements
+ `apps/admin/src/app/(admin)/events/[id]/page.tsx` — détail événement, status, suppliers
+ `apps/admin/src/app/(admin)/feature-flags/page.tsx` — CRUD feature flags, toggle rapide
+ `apps/admin/src/app/(admin)/settings/page.tsx` — CRUD app settings, JSON value parsing
+ `apps/admin/src/app/(admin)/simulator/page.tsx` — seed/rush/progress/failures/clear + stat bar

#### Documentation
~ `.env.example` — +`NEXT_PUBLIC_API_URL` (admin app)

### Score final
**TypeScript : 0 erreur | ESLint : 0 erreur | Tests : 273/273 — 22 suites — 0 failure**

---

## [0.18.1] — 2026-06-02 — Audit Global Phases 1→10

### Contexte
Audit complet de toutes les phases 1 à 10. Objectif : 0 erreur TypeScript, 0 erreur ESLint, 100 % tests verts, structure parfaite.

### Bugs corrigés (TypeScript — 4 erreurs)
- `backend/src/logger/json-logger.ts` — méthode privée `formatMessage` renommée `serializeMessage` (conflict avec `ConsoleLogger.formatMessage` publique)
- `backend/src/modules/flaix/flaix.controller.ts:73` — clé composée Prisma `organizationId_userId` → `userId_organizationId`
- `backend/src/modules/orders/orders.controller.ts:227` — même correction
- `apps/operator/next.config.ts` — `hideSourceMaps: true` → `sourcemaps: { deleteSourcemapsAfterUpload: true }` (API @sentry/nextjs v9)

### Bugs corrigés (ESLint — 8 erreurs)
~ `backend/src/modules/flaix/flaix.service.ts` — params inutilisés `context` → `_context`, `userId` → `_userId`
~ `backend/src/modules/flaix/flaix.service.spec.ts` — import `TestingModule` supprimé
~ `backend/src/modules/realtime/realtime.gateway.spec.ts` — variable `configService` supprimée
~ `backend/src/modules/simulator/simulator.controller.ts` — import `Body` supprimé
~ `backend/src/modules/simulator/simulator.service.spec.ts` — import `OrderActorType` supprimé
~ `backend/src/modules/simulator/rush.spec.ts` — imports `NotFoundException` + `OrderActorType` supprimés
~ `backend/src/modules/orders/order-loss.spec.ts` — assertion `!` → safe conditional
~ `apps/operator/src/hooks/useDashboard.ts` — commentaire eslint-disable supprimé (plugin non installé)

### Améliorations
~ `backend/src/config/app.config.ts` — +`appEnv` (APP_ENV) +`logLevel` (LOG_LEVEL) dans registerAs
~ `.env.example` — +APP_ENV, +LOG_LEVEL, +NEXT_PUBLIC_SENTRY_DSN_OPERATOR, +SENTRY_AUTH_TOKEN, +SENTRY_ORG, +SENTRY_PROJECT

### Score final
**TypeScript : 0 erreur | ESLint : 0 erreur | Tests : 273/273 — 22 suites — 0 failure**

---

## [0.18.0] — 2026-06-02 — Phase 10 : QA, Rush Tests, Déploiement

### Contexte
Validation sous charge (rush 50/100 commandes, invariant de count), tests d'intégrité order-loss, Sentry frontend Next.js, logging JSON structuré, Docker Compose production, déploiement Vercel, checklist de déploiement.

### Ajouté (backend — tests)
+ backend/src/modules/simulator/rush.spec.ts — 18 tests (rush 50/100, progressOrders no-loss, combined, getStats)
+ backend/src/modules/orders/order-loss.spec.ts — 14 tests (terminal states, reconnect, count conservation, projection minimale)

### Ajouté (backend — infrastructure)
+ backend/src/logger/json-logger.ts — ConsoleLogger subclass JSON one-line (prod) / coloré (dev)
+ backend/Dockerfile — multi-stage build (deps → builder → runner, node:22-alpine, non-root)

### Ajouté (frontend — operator)
+ apps/operator/sentry.client.config.ts — init Sentry navigateur (DSN, replays, beforeSend)
+ apps/operator/sentry.server.config.ts — init Sentry Node.js
+ apps/operator/sentry.edge.config.ts — init Sentry Edge
+ apps/operator/instrumentation.ts — hook Next.js 15 (charge sentry selon NEXT_RUNTIME)

### Ajouté (déploiement)
+ docker-compose.prod.yml — PostgreSQL 16 + Redis 7 + backend (réseau interne, volumes nommés)
+ DEPLOYMENT_CHECKLIST.md — 7 sections, 40+ items (secrets, Railway, Vercel, migrations, tests, smoke)

### Modifié
~ apps/operator/package.json — +@sentry/nextjs ^9.0.0
~ apps/operator/next.config.ts — withSentryConfig (tunnelRoute, hideSourceMaps, telemetry:false)
~ apps/operator/vercel.json — headers sécurité (HSTS, X-Frame-Options, CSP...) + rewrite /monitoring/*
~ backend/src/main.ts — new JsonLogger('Bootstrap') comme logger NestJS global; LOG_LEVEL par env

### Tests
**Total backend Phase 10 : 273 tests passants — 22 suites — 0 failure** (+23 nouveaux tests)

---

## [0.16.0] — 2026-06-01 — Phase 8 : Dashboards + Public Screens

### Contexte
Dashboard kanban temps réel pour l'opérateur + écran public des commandes prêtes pour les clients. Couche frontend complète : socket.io-client, hooks réactifs, composants Storybook.

### Ajouté (backend)
+ backend/src/modules/orders/dto/assign-slot.dto.ts
+ backend/src/modules/flaix/flaix.controller.ts — GET rush-status + GET decisions
+ backend/src/modules/simulator/simulator.service.spec.ts — 15 tests

### Modifié (backend)
~ backend/src/modules/orders/orders.service.ts — +findDashboardByEvent() +assignOrderToSlot()
~ backend/src/modules/orders/orders.service.spec.ts — +5 tests (dashboard + assignSlot)
~ backend/src/modules/orders/orders.controller.ts — +GET /event/:eid/dashboard +PATCH /:id/assign-slot
~ backend/src/modules/orders/orders.module.ts — import SlotsModule
~ backend/src/modules/flaix/flaix.module.ts — controllers: [FlaixController]
~ backend/src/modules/simulator/simulator.service.ts — +progressOrders() +randomFailures() +getStats()
~ backend/src/modules/simulator/simulator.controller.ts — +3 nouveaux endpoints

### Ajouté (frontend)
+ apps/operator/src/lib/realtime/socket-client.ts — socket.io-client dynamique, JWT, dedup
+ apps/operator/src/lib/api/orders-client.ts — REST API client complet
+ apps/operator/src/components/StatusBadge.tsx
+ apps/operator/src/components/OrderCard.tsx
+ apps/operator/src/components/DashboardColumn.tsx
+ apps/operator/src/components/NotificationPopup.tsx
+ apps/operator/src/components/PublicScreenRow.tsx
+ apps/operator/src/hooks/useSound.ts — Web Audio API (beeps)
+ apps/operator/src/hooks/useDashboard.ts — useReducer + socket + polling fallback
+ apps/operator/src/app/dashboard/[eventId]/page.tsx — kanban opérateur
+ apps/operator/src/app/public/[eventId]/page.tsx — écran public sans auth
+ apps/operator/src/stories/DashboardColumn.stories.tsx
+ apps/operator/src/stories/NotificationPopup.stories.tsx
+ apps/operator/src/stories/PublicScreenRow.stories.tsx

### Modifié (frontend)
~ apps/operator/src/app/page.tsx — landing page (liens dashboard + public)
~ apps/operator/src/stories/OrderCard.stories.tsx — 7 stories (uses real component)
~ apps/operator/package.json — socket.io-client ^4.8.1

### Notes techniques
- Dynamic import socket.io-client → évite erreur SSR Next.js App Router
- `new_order` socket → resync REST complet (payload socket ne contient pas les items)
- `order_ready` socket → NotificationPopup + son (Web Audio OscillatorNode)
- Polling fallback toutes les 10s quand socket déconnecté
- PublicScreenRow = ZÉRO PII (pas de nom, prix, articles)
- Auto-prune écran public : commandes >5 min purgées toutes les 30s

### Tests
42 tests backend passants dans les 2 suites modifiées (Phase 8 ajout : 20 tests)
**Total backend : 221 tests passants, 18 suites, 0 failure**

---

## [0.17.1] — 2026-06-01 — Audit Phase 9 : P2 fixes

### P2 — ?scope= query param non validé (→ Prisma 500)
~ feature-flags.controller.ts — guard inline : BadRequestException si scope ∉ FlagScope
~ app-settings.controller.ts — idem

### P2 — Validation cross-champ absente dans set()
~ feature-flags.service.ts — BadRequestException si GLOBAL+scopeId ou ORG/EVENT sans scopeId
~ app-settings.service.ts — idem

### P2 — findFirst(GLOBAL) sans scopeId: null (fallback défensif)
~ feature-flags.service.ts — where: { key, scope: GLOBAL, scopeId: null }
~ app-settings.service.ts — idem

### P2 — FeatureFlagsService.remove() sans NotFound guard (→ Prisma P2025 non intercepté)
~ feature-flags.service.ts — findUnique avant delete + NotFoundException (miroir AppSettings)

### Tests (+5)
~ feature-flags.service.spec.ts — +3 (GLOBAL+scopeId, ORG sans scopeId, NotFoundException remove)
~ app-settings.service.spec.ts — +2 (GLOBAL+scopeId, EVENT sans scopeId)
**Total : 250 tests passants, 20 suites, 0 failure**

---

## [0.17.0] — 2026-06-01 — Phase 9 : CMS + Feature Flags

### Contexte
Feature flags sans redéploiement avec résolution EVENT > ORG > GLOBAL. CMS basique (AppSettings) key-value JSON par scope. CORS hardening gateway Socket.IO. Hook frontend `useFeatureFlag`.

### Ajouté (backend)
+ backend/prisma/migrations/20260601_phase9_feature_flags_cms/migration.sql
+ backend/src/modules/feature-flags/dto/set-feature-flag.dto.ts
+ backend/src/modules/feature-flags/feature-flags.service.ts — resolve() list() set() remove()
+ backend/src/modules/feature-flags/feature-flags.service.spec.ts — 10 tests
+ backend/src/modules/feature-flags/feature-flags.controller.ts — 4 endpoints
+ backend/src/modules/feature-flags/feature-flags.module.ts
+ backend/src/modules/app-settings/dto/set-app-setting.dto.ts
+ backend/src/modules/app-settings/app-settings.service.ts — get() list() set() remove()
+ backend/src/modules/app-settings/app-settings.service.spec.ts — 11 tests
+ backend/src/modules/app-settings/app-settings.controller.ts — 4 endpoints
+ backend/src/modules/app-settings/app-settings.module.ts

### Modifié (backend)
~ backend/prisma/schema.prisma — +enum FlagScope +model FeatureFlag +model AppSetting
~ backend/src/app.module.ts — +FeatureFlagsModule +AppSettingsModule
~ backend/src/modules/realtime/realtime.gateway.ts — CORS_ORIGINS env (fix P2 depuis Phase 6)

### Ajouté (frontend)
+ apps/operator/src/hooks/useFeatureFlag.ts — hook useFeatureFlag(key, options)

### Tests
**Total backend : 245 tests passants, 20 suites, 0 failure** (+21 nouveaux tests Phase 9)

---

## [0.16.1] — 2026-06-01 — Audit Phase 8 : P1 + P2 fixes

### Contexte
Audit post-Phase 8. 1 bug P1 (écran public vide), 3 issues P2 (failRate non borné, flaix sans contrôle org, fullscreen desync).

### P1 — Écran public : 401 silencieux au chargement
**Cause :** `GET /orders/event/:id/dashboard` est protégé par `JwtAuthGuard`. L'écran public appelait cet endpoint sans token → 401 silencieux → liste vide.
**Fix :**
+ backend/src/modules/orders/public-orders.controller.ts — nouveau contrôleur `@Controller('public/orders')` sans guard, retourne seulement `{id, publicOrderNumber, pickupPointId, updatedAt}` (zéro PII)
~ backend/src/modules/orders/orders.service.ts — +`findReadyByEvent()` avec `select` minimal
~ backend/src/modules/orders/orders.module.ts — ajout `PublicOrdersController` dans `controllers`
~ apps/operator/src/app/public/[eventId]/page.tsx — endpoint `GET /public/orders/event/:id/ready`

### P2 — failRate non borné dans randomFailures()
~ backend/src/modules/simulator/simulator.service.ts — `const rate = Math.max(0, Math.min(1, failRate))`

### P2 — FlaixController : endpoints accessibles à n'importe quel utilisateur JWT
~ backend/src/modules/flaix/flaix.controller.ts — injection `PrismaService` + `assertOrgMemberForEvent()` vérifie membership avant chaque réponse

### P2 — isFullscreen désynchronisé si l'utilisateur sort via Echap
~ apps/operator/src/app/dashboard/[eventId]/page.tsx — listener `fullscreenchange` + toggle sans `setState` manuel
~ apps/operator/src/app/public/[eventId]/page.tsx — idem

### Tests
+ 3 tests pour `findReadyByEvent` dans `orders.service.spec.ts`
**Total backend : 224 tests passants, 18 suites, 0 failure**

---

## [0.15.0] — 2026-06-01 — Phase 7 : Slots + Flaix Foundation

### Contexte
Gestion des créneaux de retrait et fondation de l'intégration Flaix.

### Ajouté
+ backend/prisma/migrations/20260601_phase7_slots_flaix/migration.sql
+ backend/src/modules/slots/dto/create-slot.dto.ts
+ backend/src/modules/slots/dto/update-slot.dto.ts
+ backend/src/modules/slots/slots.service.ts — CRUD + gestion capacité atomique + assignOrderToSlot
+ backend/src/modules/slots/slots.service.spec.ts — 21 tests
+ backend/src/modules/slots/slots.controller.ts — GET/POST/PATCH/DELETE /events/:eventId/slots
+ backend/src/modules/slots/slots.module.ts
+ backend/src/modules/flaix/flaix.service.ts — stub HTTP + fallback + recordDecision
+ backend/src/modules/flaix/flaix.service.spec.ts — 12 tests
+ backend/src/modules/flaix/flaix.module.ts

### Modifié
~ backend/prisma/schema.prisma — enums SlotStatus/SlotSource/FlaixDecisionType ; modèles Slot + FlaixDecision ; selectedSlotId sur Cart ; relation slot sur Order ; reverse relations Event/Supplier/PickupPoint
~ backend/src/app.module.ts — SlotsModule + FlaixModule enregistrés (Phase 7)

### Notes techniques
- Flaix = stub Phase 7 — HTTP call scaffoldé mais retourne null tant que FLAIX_API_URL n'est pas renseigné
- Incrémentation currentLoad atomique via updateMany + WHERE conditionnel (race-safe, même pattern que stock)
- FlaixDecision.decisionId = clé d'idempotence Flaix (UNIQUE en DB) — double application silencieusement ignorée
- FK orders.slot_id existait depuis Phase 5 (colonne sans contrainte) — Phase 7 attache la contrainte FK

### Tests
203 passing, 0 failures (17 suites — +2 nouvelles : slots: 21, flaix: 12)

---

## [0.14.0] — 2026-06-01 — Bloc 6.3 : Storybook + Mobile Pipeline + Simulator

### Contexte
Infrastructure de validation Phase 6 : Storybook (admin + operator), pipeline EAS Build mobile, toggle DEMO_MODE, et skeleton simulateur d'événements.

### Ajouté
+ apps/admin/.storybook/ — config @storybook/nextjs (main.ts + preview.ts)
+ apps/admin/src/stories/StatusBadge.stories.tsx — 8 variants + AllStatuses story
+ apps/operator/.storybook/ — idem
+ apps/operator/src/stories/OrderCard.stories.tsx — 4 états PAID/ACCEPTED/PREPARING/READY
+ apps/mobile/eas.json — profils EAS : development / preview / production
+ apps/mobile/app.config.js — config Expo bare workflow (iOS + Android)
+ .github/workflows/mobile-preview.yml — build EAS sur push mobile/**, post QR en commentaire commit
+ backend/src/common/guards/demo.guard.ts — 403 sauf DEMO_MODE=true
+ backend/src/modules/simulator/ — seedEvent(), simulateRush(), clearEvent()

### Modifié
~ apps/admin/package.json + apps/operator/package.json — scripts storybook:6006 / storybook:6007
~ backend/src/main.ts — garde sécurité : exit(1) si DEMO_MODE=true ET NODE_ENV=production
~ backend/src/app.module.ts — SimulatorModule enregistré
~ pnpm-workspace.yaml — esbuild + core-js-pure autorisés

### Notes techniques
- SimulatorModule toujours chargé, DemoGuard retourne 403 en prod (pas de chargement conditionnel)
- Commandes demo préfixées DEMO- pour purge facile
- EAS projectId=FILL_IN à remplir via `eas init`, EXPO_TOKEN secret GitHub requis

### Tests
170 passing, 0 failures (inchangé — pas de nouveaux tests backend pour ce bloc)

---

## [0.13.0] — 2026-06-01 — Bloc 6.2 : Socket.IO Gateway + Outbox Realtime

### Contexte
Couche temps réel complète : gateway Socket.IO avec auth JWT, gestion des rooms, et émission outbox-compliant après chaque commit DB.

### Ajouté
+ backend/src/modules/realtime/realtime.gateway.ts — gateway Socket.IO, JWT auth au connect, join_room / leave_room
+ backend/src/modules/realtime/realtime.service.ts — emitNewOrder, emitOrderUpdated, emitOrderReady
+ backend/src/modules/realtime/realtime.module.ts — JwtModule.registerAsync + export RealtimeService
+ backend/src/modules/realtime/dto/join-room.dto.ts — validation nom de room (type:uuid)
+ backend/src/modules/realtime/realtime.gateway.spec.ts — 11 tests
+ backend/src/modules/realtime/realtime.service.spec.ts — 8 tests

### Modifié
~ backend/src/modules/orders/orders.service.ts — inject RealtimeService + emit outbox
~ backend/src/modules/orders/orders.service.spec.ts — mock RealtimeService + assertions outbox
~ backend/src/modules/orders/orders.module.ts — import RealtimeModule
~ backend/src/app.module.ts — import RealtimeModule (Phase 6)
~ backend/package.json + pnpm-lock.yaml — socket.io packages ajoutés

### Règles respectées
- Outbox rule : guard avant $transaction, emit après commit (jamais inversé)
- eventId payload = UUID de dédup realtime (≠ concert eventId — conflit nommage résolu)
- Token handshake.auth prioritaire sur Authorization header
- Disconnect immédiat si JWT invalide ou absent

### Tests
170 tests passing, 0 failures (15 suites)

---

## [0.12.0] — 2026-06-01 — Bloc 6.1 : Order State Machine + Audit Trail

### Contexte
Implémentation de la machine d'états des commandes côté opérateur : guard de transitions, 6 endpoints PATCH, snapshot pour le dashboard, enregistrement de l'audit trail atomique.

### Ajouté
+ backend/src/modules/orders/order-state-machine.service.ts — garde pur, 15 transitions autorisées
+ backend/src/modules/orders/order-state-machine.service.spec.ts — 30 tests (map, 15 paths valides, 12 invalides, isAllowed, allowedFrom)
+ backend/src/modules/orders/dto/transition-order.dto.ts — champ `reason` optionnel (max 500 chars)

### Modifié
~ backend/src/modules/orders/orders.service.ts — transition(), findActiveByEvent(), findAuditTrail() ; fix orderBy → createdAt
~ backend/src/modules/orders/orders.service.spec.ts — 35 tests (existants + nouveaux blocs transition/find)
~ backend/src/modules/orders/orders.controller.ts — réécriture complète : 6 PATCH opérateur + GET dashboard + 2 GET client
~ backend/src/modules/orders/orders.module.ts — OrderStateMachineService ajouté providers/exports

### Garanties techniques
- assertTransition() tire avant tout écrit DB → la transaction n'est jamais ouverte si la transition est invalide
- transition() utilise $transaction([order.update, audit.create]) → atomique
- 15 transitions réelles (correction du commentaire "17" erroné dans le service)
- État READY non annulable — oblige le chemin recovery

### Tests
151 tests passing, 0 failures (13 suites)

---

## [0.11.0] — 2026-06-01 — Bloc 6.0 : Infrastructure Staging complète

### Contexte
Déploiement complet de l'infrastructure staging : Vercel (admin + operator), Railway (NestJS backend + PostgreSQL + Redis), GitHub Secrets, wiring cross-env.

### URLs actives
- Admin :    https://breakeat-admin-admin.vercel.app ✅
- Operator : https://breakeat-operator-git-main-breakeatapp-1555s-projects.vercel.app ✅
- Backend :  https://breakeat-admin-production.up.railway.app — GET /health → {"status":"ok"} ✅

### Ajouté
+ nixpacks.toml (racine) — build Railway : COREPACK_INTEGRITY_KEYS='', corepack, pnpm --filter backend
+ railway.json (racine) — builder NIXPACKS, healthcheckPath /health, restart ON_FAILURE

### Modifié
~ apps/admin/vercel.json — pattern propre : installCommand cd ../.. && pnpm install, buildCommand pnpm build
~ apps/operator/vercel.json — idem
~ apps/admin/src/app/layout.tsx + page.tsx — titre BREAK EAT corrigé
~ apps/operator/src/app/layout.tsx + page.tsx — idem
~ backend/package.json — express ajouté en dépendance directe (fix Cannot find module 'express')
~ pnpm-lock.yaml — mis à jour

### Fixes techniques notables
- COREPACK_INTEGRITY_KEYS='' : contourne le bug Node.js 22 / corepack signing key mismatch
- Root Directory Railway vidé : pnpm-lock.yaml doit être accessible depuis la racine
- express déclaré explicitement : pnpm strict mode ne remonte pas les deps transitives
- Prisma generate dans le build script : évite les 44 erreurs TypeScript en CI

### GitHub Secrets configurés
VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID_ADMIN, VERCEL_PROJECT_ID_OPERATOR, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET

---

## [0.10.3] — 2026-06-01 — Codex Audit Phase 5 (2e passe) : 3 P1 + 2 P2 fixes

### Contexte
Deuxième audit Codex après les corrections [0.10.2]. Les gros correctifs Phase 5 sont validés ; 3 P1 + 2 P2 bloquaient le passage à l'étape infra/design. Tout est corrigé ci-dessous.

### Modifié (P1 fixes)
~ backend/src/modules/cart/cart.service.ts :
    - **P1 #1 (snapshot prix écrit trop tôt)** — le freeze des prix se fait MAINTENANT après le succès Stripe, dans UNE transaction unique avec la bascule CHECKOUT_PENDING. Un échec Stripe laisse donc le cart OPEN, sans snapshot.
    - computeView() : garde défensive — tant que status === OPEN, on lit TOUJOURS le prix live (un snapshot résiduel ne peut plus fausser le total au retry).
~ backend/src/modules/cart/cart.service.spec.ts :
    - test renommé "freezes prices + transitions ONLY after Stripe succeeds"
    - + nouveau test "does NOT freeze/transition when Stripe fails" (régression P1 #1)
~ package.json :
    - **P1 #2 (pipeline cassé via corepack)** — build/lint/typecheck/test → `turbo run X`. turbo est dans node_modules/.bin (donc résolvable par corepack/pnpm), alors que `pnpm -r` appelé depuis un script ne l'était pas → c'était LA cause racine.
    - build:turbo supprimé (redondant), clean → `turbo run clean`
~ backend/package.json :
    - **P1 #2** — jest `maxWorkers: 1` → tests déterministes, plus de flakiness en parallèle, plus besoin de `--runInBand`
~ .gitignore :
    - **P1 #3 (sécurité)** — ignore explicite : firebase-app-distribution-key.json, firebase-adminsdk-*.json, **/google-services.json, **/GoogleService-Info.plist, service-account*.json, gcp-*.json, *.p8, *.p12, *.mobileprovision, *.cer, *.certSigningRequest, *.keystore, *.jks
    - PAS de `*.json` en bloc (package.json / tsconfig.json / vercel.json préservés)
    - + .claude/settings.local.json (config locale machine, ne doit pas être partagée)
~ BLOC_6_0_SETUP_GUIDE.md :
    - ligne 168 : fausse affirmation "`*.json` protège la clé Firebase" corrigée (la vérité : ignore nominatif + patterns ciblés, vérifier via `git status`)
    - **P2 (contradiction Vercel)** — build/install/output : source de vérité unique = `apps/*/vercel.json` ; le dashboard Vercel reste vide

### Ajouté
+ .gitattributes (normalisation LF pour les builds Linux Railway/Vercel ; binaires .docx/.pdf/.p8/etc. marqués binary)
+ **Repo git initialisé en local** (branche `main`) + commit initial `fbf6147` (P2 "pas de repo") — AUCUN remote, AUCUN push (attend que le product owner crée le repo GitHub)

### Vérifications
- **95 tests backend ✅** (12 suites, séquentiel ~16s, 0 flaky)
- `corepack pnpm typecheck` + `corepack pnpm lint` → **VERTS via les scripts** (la commande exacte que Codex disait cassée passe maintenant)
- turbo run typecheck/lint : 4/4 packages OK
- .gitignore vérifié via `git check-ignore` : 10 chemins sensibles ignorés, 0 fichier de config ignoré par erreur ; seul `.env.example` (placeholders) serait suivi

### Reste (hors P1, acté avec le product owner)
- P2 : push GitHub à faire (créer le repo distant, puis `git remote add` + push) avant import Vercel/Railway
- P2 : Phase 6 métier (OrderStatus state machine, realtime) pas commencée — vient après Bloc 6.0

---

## [0.10.2] — 2026-06-01 — Codex Audit Phase 5 : P1/P2/P3 fixes

### Ajouté
+ backend/prisma/migrations/20260601_phase5_codex_audit/migration.sql (cart_items.price_snapshot_cents + CHECK)
+ phases de DEV/PHASE_4_PRODUCTS_CATEGORIES_STOCK.docx
+ phases de DEV/PHASE_5_CART_CHECKOUT_STRIPE_ORDERS.docx
+ phases de DEV/generate_phase4.js
+ phases de DEV/generate_phase5.js

### Modifié (P1 fixes)
~ backend/prisma/schema.prisma (CartItem.priceSnapshotCents ajouté)
~ backend/src/modules/cart/cart.service.ts (freeze prix au checkout + use snapshot in computeView)
~ backend/src/modules/cart/cart.service.spec.ts (test "freezes prices on every CartItem" ajouté)
~ backend/src/modules/orders/orders.service.ts :
    - utilise priceSnapshotCents pour les snapshots OrderItem (P1 #2)
    - vérification défensive subtotal === intent.amount (P1 #2)
    - décrémentation atomique tx.stock.updateMany WHERE quantity >= item.quantity (P1 #1)
    - tx.payment.upsert au lieu de create (P1 #3 retry après FAILED)
~ backend/src/modules/orders/orders.service.spec.ts (+4 tests audit guards : no-snapshot, divergence, oversell, upsert)
~ backend/src/modules/payments/stripe.service.ts (P3 #7 — commentaire destination charges corrigé)
~ package.json (build: turbo → pnpm -r run, build:turbo conservé en backup)
~ brain/ENGINEERING_MANUAL.md
~ brain/TASK_SUMMARY.md
~ DEVELOPMENT_LOG.md
~ CHANGELOG.md

### Résultat
- 94 tests backend ✅ (+5 nouveaux audit guards)
- Pipeline racine : typecheck + lint + build TOUS verts (4 packages chacun)
- 5 DOCX phases livrés (1, 2, 3, 4, 5)

---

## [0.10.1] — 2026-05-28 — Bloc 6.0 scaffolding (infrastructure)

### Ajouté
+ BLOC_6_0_SETUP_GUIDE.md (guide pas-à-pas pour le product owner : Vercel + Railway + Firebase + GitHub Secrets)
+ apps/admin/vercel.json (config monorepo Vercel)
+ apps/operator/vercel.json (config monorepo Vercel)
+ backend/railway.json (config Railway + healthcheck /health)
+ .github/workflows/deploy-frontends.yml (CI auto-deploy Vercel sur push main)
+ .github/workflows/mobile-preview.yml (placeholder Fastlane + Firebase, activé quand iOS/Android natifs initialisés)

### Modifié
~ backend/src/config/app.config.ts (demoMode + stagingToken)
~ .env.example (DEMO_MODE + STAGING_ONLY_TOKEN)
~ brain/REMINDERS.md (décisions infra actées : Vercel + Railway + Firebase + Fastlane)

### À faire (côté product owner — voir BLOC_6_0_SETUP_GUIDE.md)
- Étape 1 : créer projets Vercel admin + operator
- Étape 2 : créer projet Railway avec PostgreSQL + Redis
- Étape 3 : créer projet Firebase + App Distribution
- Étape 4 : configurer GitHub Secrets
- Étape 5 (optionnelle) : domaines custom

---

## [0.10.0] — 2026-05-28 — Process update: Visual Validation Contract

### Ajouté
+ brain/PRODUCT_VALIDATION.md (contrat v1.0.0 : visual validation, Storybook, preview builds, staging, fake data, demo mode, QR codes, approval flow)
+ brain/REMINDERS.md (notes internes assistant : Cursor timing, design inputs, infra à prévoir)

### Modifié
~ brain/ROADMAP.md (Visual Validation Rule ajoutée + deliverables Phase 6 + Phase 8 enrichis)
~ brain/TASK_SUMMARY.md (entrée process update)
~ CHANGELOG.md (cette entrée)

### Impact
- À partir de Phase 6 : tout deliverable frontend doit inclure screenshots + preview build + QR code
- Phase 6 enrichie : ajoute setup staging + Storybook + EAS Build + simulateur fake data
- Phases 1-5 exemptes (backend-only) — validation technique acceptée

---

## [0.9.0] — 2026-05-27 — Phase 5: Cart, Checkout, Stripe Connect, Orders

### Ajouté
+ backend/prisma/migrations/20260527_phase5_stripe_connect/migration.sql
+ backend/src/modules/payments/stripe.service.ts
+ backend/src/modules/payments/payments.module.ts
+ backend/src/modules/suppliers/dto/create-onboarding-link.dto.ts
+ backend/src/modules/cart/dto/create-cart.dto.ts
+ backend/src/modules/cart/dto/update-cart.dto.ts
+ backend/src/modules/cart/dto/add-cart-item.dto.ts
+ backend/src/modules/cart/dto/update-cart-item.dto.ts
+ backend/src/modules/cart/cart.service.ts
+ backend/src/modules/cart/cart.service.spec.ts (12 tests)
+ backend/src/modules/cart/cart.controller.ts
+ backend/src/modules/cart/cart.module.ts
+ backend/src/modules/orders/orders.service.ts
+ backend/src/modules/orders/orders.service.spec.ts (5 tests)
+ backend/src/modules/orders/orders.controller.ts
+ backend/src/modules/orders/orders.module.ts
+ backend/src/modules/webhooks/stripe-webhooks.controller.ts
+ backend/src/modules/webhooks/stripe-webhooks.service.ts
+ backend/src/modules/webhooks/stripe-webhooks.service.spec.ts (4 tests)
+ backend/src/modules/webhooks/webhooks.module.ts

### Modifié
~ backend/package.json (+stripe 17.7.0)
~ backend/prisma/schema.prisma (StripeAccountStatus, CartStatus, OrderStatus, PaymentStatus, OrderActorType enums; Cart, CartItem, Order, OrderItem, Payment, OrderAuditTrail, WebhookEvent models; Supplier extended with stripeAccountStatus + mirrors)
~ backend/src/main.ts (raw body for /webhooks/stripe; bodyParser disabled; prefix exclude webhooks)
~ backend/src/config/app.config.ts (stripe.apiVersion, platformFeeBps, connect.returnUrl/refreshUrl)
~ backend/src/app.module.ts (PaymentsModule, CartModule, OrdersModule, WebhooksModule)
~ backend/src/modules/suppliers/suppliers.service.ts (Stripe Connect onboarding + status refresh)
~ backend/src/modules/suppliers/suppliers.controller.ts (POST /stripe/onboarding-link, GET /stripe/status)
~ .env.example (STRIPE_API_VERSION, STRIPE_PLATFORM_FEE_BPS, STRIPE_CONNECT_RETURN_URL, STRIPE_CONNECT_REFRESH_URL)
~ brain/ENGINEERING_MANUAL.md
~ brain/TASK_SUMMARY.md
~ DEVELOPMENT_LOG.md
~ CHANGELOG.md

---

## [0.8.0] — 2026-05-26 — Codex Audit Phase 4 : P1/P2/P3

### Ajouté
+ backend/src/modules/categories/categories.service.spec.ts (8 tests)

### Modifié
~ backend/prisma/migrations/20260526_phase4_products_categories_stock/migration.sql (TEXT → UUID sur tous les IDs et FKs)
~ backend/src/modules/stock/stock.service.ts (BadRequestException import ; requirePickupPointInOrg vérifie supplier)
~ backend/src/modules/stock/stock.service.spec.ts (test cross-supplier pickup point ajouté)
~ backend/src/modules/products/products.service.ts (validateDateWindow() : availableUntil > availableFrom)
~ backend/src/modules/products/products.service.spec.ts (test date window invalide ajouté)
~ package.json (typecheck/lint : turbo → pnpm -r run)
~ brain/ENGINEERING_MANUAL.md
~ brain/TASK_SUMMARY.md
~ CHANGELOG.md

---

## [0.7.0] — 2026-05-26 — Codex Audit P1: globalRole + corepack

### Ajouté
+ .npmrc (package-manager-strict=false)

### Modifié
~ backend/src/modules/auth/strategies/jwt.strategy.ts (globalRole dans select + return { ...payload, globalRole: user.globalRole })
~ backend/src/modules/auth/strategies/jwt.strategy.spec.ts (test: DB globalRole écrase le JWT globalRole)
~ brain/ENGINEERING_MANUAL.md
~ brain/TASK_SUMMARY.md
~ CHANGELOG.md

---

## [0.6.0] — 2026-05-26 — Phase 4: Products, Categories, Stock

### Ajouté
+ backend/prisma/migrations/20260526_phase4_products_categories_stock/migration.sql
+ backend/src/modules/categories/dto/create-category.dto.ts
+ backend/src/modules/categories/dto/update-category.dto.ts
+ backend/src/modules/categories/categories.service.ts
+ backend/src/modules/categories/categories.controller.ts
+ backend/src/modules/categories/categories.module.ts
+ backend/src/modules/products/dto/create-product.dto.ts
+ backend/src/modules/products/dto/update-product.dto.ts
+ backend/src/modules/products/products.service.ts
+ backend/src/modules/products/products.service.spec.ts
+ backend/src/modules/products/products.controller.ts
+ backend/src/modules/products/products.module.ts
+ backend/src/modules/stock/dto/create-stock.dto.ts
+ backend/src/modules/stock/dto/update-stock.dto.ts
+ backend/src/modules/stock/dto/update-stock-availability.dto.ts
+ backend/src/modules/stock/stock.service.ts
+ backend/src/modules/stock/stock.service.spec.ts
+ backend/src/modules/stock/stock.controller.ts
+ backend/src/modules/stock/stock.module.ts

### Modifié
~ backend/prisma/schema.prisma (enums CategoryStatus, ProductStatus ; modèles Category, Product, Stock ; relations Supplier + PickupPoint)
~ backend/src/app.module.ts (ajout CategoriesModule, ProductsModule, StockModule)
~ brain/ENGINEERING_MANUAL.md
~ brain/TASK_SUMMARY.md
~ CHANGELOG.md

---

## [0.5.0] — 2026-05-26 — Codex Audit Phase 2/3

### Ajouté
+ backend/src/modules/auth/strategies/jwt.strategy.spec.ts
+ backend/src/modules/organizations/organizations.service.spec.ts
+ backend/src/modules/pickup-points/pickup-points.service.spec.ts

### Modifié
~ turbo.json (test.dependsOn: [] — indépendant du build)
~ apps/mobile/package.json (lint: eslint src/, build: tsc --noEmit)
~ backend/src/common/helpers/require-org-access.ts (SUPER_ADMIN DB bypass)
~ backend/src/modules/organizations/organizations.service.ts (SUPER_ADMIN + NotFoundException targetUser)
~ backend/src/modules/organizations/organizations.controller.ts (user.globalRole passé)
~ backend/src/modules/auth/strategies/jwt.strategy.ts (async validate + isActive DB check)
~ backend/src/modules/pickup-points/pickup-points.service.ts (venueId === event.venueId)
~ backend/src/modules/suppliers/suppliers.service.ts (OrgRole.OPERATOR)
~ backend/src/modules/events/events.service.spec.ts (user mock ajouté)
~ brain/ENGINEERING_MANUAL.md
~ brain/TASK_SUMMARY.md

---

## [0.4.0] — 2026-05-25 — Phase 3: Events, Venues, Suppliers

### Ajouté
+ backend/prisma/schema.prisma (enums: VenueStatus, EventStatus, SupplierStatus, PickupPointStatus ; modèles: Venue, Event, EventSupplier, Supplier, PickupPoint)
+ backend/prisma/migrations/20260525_phase3_events_venues_suppliers/migration.sql
+ backend/src/common/helpers/require-org-access.ts
+ backend/src/modules/venues/dto/create-venue.dto.ts
+ backend/src/modules/venues/dto/update-venue.dto.ts
+ backend/src/modules/venues/venues.service.ts
+ backend/src/modules/venues/venues.controller.ts
+ backend/src/modules/venues/venues.module.ts
+ backend/src/modules/suppliers/dto/create-supplier.dto.ts
+ backend/src/modules/suppliers/dto/update-supplier.dto.ts
+ backend/src/modules/suppliers/dto/update-supplier-status.dto.ts
+ backend/src/modules/suppliers/suppliers.service.ts
+ backend/src/modules/suppliers/suppliers.controller.ts
+ backend/src/modules/suppliers/suppliers.module.ts
+ backend/src/modules/events/dto/create-event.dto.ts
+ backend/src/modules/events/dto/update-event.dto.ts
+ backend/src/modules/events/dto/update-event-status.dto.ts
+ backend/src/modules/events/dto/attach-supplier.dto.ts
+ backend/src/modules/events/events.service.ts
+ backend/src/modules/events/events.service.spec.ts
+ backend/src/modules/events/events.controller.ts
+ backend/src/modules/events/events.module.ts
+ backend/src/modules/pickup-points/dto/create-pickup-point.dto.ts
+ backend/src/modules/pickup-points/dto/update-pickup-point.dto.ts
+ backend/src/modules/pickup-points/pickup-points.service.ts
+ backend/src/modules/pickup-points/pickup-points.controller.ts
+ backend/src/modules/pickup-points/pickup-points.module.ts

### Modifié
~ backend/src/app.module.ts (ajout VenuesModule, SuppliersModule, EventsModule, PickupPointsModule)
~ brain/ENGINEERING_MANUAL.md (section Phase 3 ajoutée)
~ brain/TASK_SUMMARY.md (entrée Phase 3 ajoutée)
~ DEVELOPMENT_LOG.md (Phase 3 marquée terminée)
~ CHANGELOG.md (cette entrée)

---

## [0.3.0] — 2026-05-25 — Codex Audit Corrections

### Ajouté
+ apps/mobile/src/lib/config/env.ts
+ apps/mobile/src/types/globals.d.ts

### Modifié
~ apps/mobile/src/instrument.ts (process.env → ENV.*)
~ apps/mobile/src/lib/api/api-client.ts (process.env.API_URL → ENV.API_URL)
~ apps/admin/package.json (lint: next lint → eslint src/)
~ apps/operator/package.json (lint: next lint → eslint src/)
~ backend/src/modules/auth/auth.service.ts (import argon2 supprimé — unused)
~ backend/src/modules/organizations/dto/add-member.dto.ts (import IsString supprimé — unused)
~ backend/src/main.ts (setGlobalPrefix exclude health)
~ brain/ENGINEERING_MANUAL.md
~ brain/TASK_SUMMARY.md
~ DEVELOPMENT_LOG.md

---

## [0.2.0] — 2026-05-25 — Phase 2: Auth + Organizations

### Ajouté
+ backend/prisma/schema.prisma (User, Organization, OrganizationMember, RefreshToken)
+ backend/prisma/migrations/20260525_phase2_auth_organizations/migration.sql
+ backend/src/database/prisma.service.ts
+ backend/src/database/prisma.module.ts
+ backend/src/common/enums/role.enum.ts
+ backend/src/common/decorators/current-user.decorator.ts
+ backend/src/common/decorators/roles.decorator.ts
+ backend/src/common/guards/jwt-auth.guard.ts
+ backend/src/common/guards/roles.guard.ts
+ backend/src/modules/users/users.service.ts
+ backend/src/modules/users/users.module.ts
+ backend/src/modules/auth/dto/register.dto.ts
+ backend/src/modules/auth/dto/login.dto.ts
+ backend/src/modules/auth/dto/refresh.dto.ts
+ backend/src/modules/auth/strategies/jwt.strategy.ts
+ backend/src/modules/auth/auth.service.ts
+ backend/src/modules/auth/auth.controller.ts
+ backend/src/modules/auth/auth.module.ts
+ backend/src/modules/auth/auth.service.spec.ts
+ backend/src/modules/organizations/dto/create-organization.dto.ts
+ backend/src/modules/organizations/dto/add-member.dto.ts
+ backend/src/modules/organizations/organizations.service.ts
+ backend/src/modules/organizations/organizations.controller.ts
+ backend/src/modules/organizations/organizations.module.ts

### Modifié
~ backend/package.json
~ backend/src/app.module.ts
~ pnpm-workspace.yaml
~ brain/ENGINEERING_MANUAL.md
~ brain/TASK_SUMMARY.md
~ DEVELOPMENT_LOG.md

---

## [0.1.0] — 2026-05-25 — Phase 1: Foundation

### Ajouté
+ package.json
+ pnpm-workspace.yaml
+ turbo.json
+ .prettierrc / .prettierignore
+ eslint.config.mjs
+ .gitignore
+ .env.example
+ docker-compose.yml
+ .github/workflows/ci.yml
+ DEVELOPMENT_LOG.md
+ backend/package.json + tsconfig + nest-cli.json
+ backend/src/main.ts
+ backend/src/instrument.ts
+ backend/src/app.module.ts
+ backend/src/config/app.config.ts
+ backend/src/health/health.module.ts
+ backend/src/health/health.controller.ts
+ backend/src/health/health.controller.spec.ts
+ apps/admin/ (Next.js 15 shell)
+ apps/operator/ (Next.js 15 shell + WebSocket stub)
+ apps/mobile/ (React Native CLI shell)
+ brain/ENGINEERING_MANUAL.md
+ brain/TASK_SUMMARY.md
