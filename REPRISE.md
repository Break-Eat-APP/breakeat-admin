# 🔖 POINT DE REPRISE — Break Eat

> **Où trouver quoi** — pour qui reprend le dossier :
>
> | Question | Document |
> |---|---|
> | Où en est-on, que faire ensuite ? | **ce fichier**, section « ÉTAT AU … — LIRE D'ABORD » |
> | Un bug : d'où vient-il ? | **`GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx`**, section « Remonter à la cause d'un bug » |
> | Qu'a-t-on livré, quand, et pourquoi ? | `CHANGELOG.md` |
> | Toutes les phases et versions, d'un coup d'œil | `GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx` (Word) ou `brain/ROADMAP.md` |
> | Je découvre le dossier, par où je commence ? | **`README.md`** (racine) puis `GUIDE_DEVELOPPEMENT/` |
> | Comment le code est-il organisé ? | `GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md` |
> | Pourquoi cette décision technique ? | `brain/ENGINEERING_MANUAL.md` |
> | Quel était le plan, phase par phase ? | `brain/ROADMAP.md` (0→10 planifiées, 11→22 reconstituées, index 24→73 puis versions) |
> | Résumé d'une tâche importante | `brain/taches/` (comptes rendus datés, depuis le 11/11) ; avant : `brain/TASK_SUMMARY.md` |
> | Les règles qui ne se discutent pas | **`CLAUDE.md`** (racine) |
> | Pourquoi telle décision ? Quels bugs connus ? | `brain/DECISIONS/` · `brain/BUGS_ET_INCIDENTS.md` |
> | Dernier audit | `brain/audits/AUDIT_REWARDS_ECLAIRS_PALIERS_QR_2026-12-06.md` (Codex, Rewards) et sa réponse `REPONSE_…` ; avant : `brain/audits/AUDIT_2026-11-11_codex-notification-prete.md` ; relecture avant audit : `brain/taches/2026-11-17-relecture-avant-audit.md` |
> | État complet du dépôt, dette, tests (septembre) | `brain/audits/AUDIT_2026-09-18_etat-du-depot.md` |
> | Ordre de construction initial (phases 1→19) | `brain/archives/DEVELOPMENT_LOG.md` — historique, non tenu au-delà |
>
> Les documents vivants sont ce fichier, `CHANGELOG.md`, `brain/BUGS_ET_INCIDENTS.md`,
> `brain/DECISIONS/` et `brain/taches/` (gouvernance du 11/11, `CLAUDE.md`). Le git complète.

_Dernière mise à jour : 2026-12-23 (nouveaux avis dans la console des clubs, 1.7.187 ; « Clients » = vrais clients actifs, 1.7.186 ; pastille « nouveaux avis » du back-office, 1.7.185 ; lieux d'essai réglables avec une date, 1.7.184, et mise à jour des téléphones groupée ; aperçu WhatsApp du lien d'un bon, 1.7.183 ; avis par la règle des ventes, Comptabilité, « En préparation », 1.7.182 ; audit du bon partagé corrigé, 1.7.181 ; « Envoyer à un proche » : le bon et sa page de suivi publique, 1.7.180, ADR-0032) — 2026-12-21 (un match mal rempli dans Flaix ne ferme plus la commande, 1.7.179, BUG-2026-099) — 2026-12-21 (un événement Flaix non enregistré se voit dans la console, 1.7.177, BUG-2026-098) — 2026-12-21 (Socket.IO protégé, 1.7.176, audit Codex) — 2026-12-18 (pas de commande Flaix sans compte, 1.7.175, ADR-0031 — triple paiement du 16/12) — 2026-12-18 (« Commande fermée » en rouge et fraîcheur de la synchronisation dans la console, 1.7.174 — app publiée à distance) — 2026-12-18 (audit Codex de la synchronisation Flaix vérifié : aucun bug) — 2026-12-17 (une heure de fin avancée dans Flaix ferme la commande à l'heure, 1.7.173, BUG-2026-094) — 2026-12-17 (audit Codex du parcours client VOLT — gagner, scanner, dépenser — vérifié : aucun bug ; reste l'essai supervisé dans un vrai lieu) — 2026-12-16 (audit Codex VOLT / Rewards vérifié : la dette après une remise défaite dite en clair, 1.7.172, BUG-2026-093 — app PUBLIÉE à distance ×4 le 17/12 avec la 1.7.171) — 2026-12-16 (le téléphone du comptoir : la carte VOLT scannée décompte, 1.7.171, ADR-0030 — app PUBLIÉE à distance ×4 le 17/12) — 2026-12-16 (« Mon VOLT » en trois onglets, récompenses sous les Éclairs, éclair du calendrier à droite, 1.7.170 — app PUBLIÉE à distance ×4) — 2026-12-15 (« Mon VOLT » : un seul bloc orange, « Les défis » en section à part, VOLT CLUB = l'album, 1.7.169 — app PUBLIÉE à distance ×4) — 2026-12-15 (Rewards : blasons sur la frise, fond de collection et images des défis choisis par le club, 1.7.168, ADR-0029 — serveur en ligne, app PUBLIÉE à distance ×4) — 2026-12-15 (« Ta commande est prête, N min en avance », 1.7.167, ADR-0028 — serveur en ligne, app PUBLIÉE à distance ×4) — 2026-12-14 (chiffres Flaix par lieu MIS DE CÔTÉ en attendant les relevés de Rémi ; les commandes BreakEat des lieux d'essai ne comptent plus, 1.7.166) — 2026-12-14 (lieux d'essai écartés : Stade Marie-Marvingt, Le Mans FC, Stade Marcel-Michelin, 1.7.165) — 2026-12-14 (les commandes Flaix remises depuis le 01/12/2026 comptent dans « Mes clients », le tableau de bord du club, la page d'un match et le CA du back-office, 1.7.164) — 2026-12-08 (console : un seul module « VOLT CLUB · Rewards » à trois onglets ; app : « Mes cartes de collection » dans Mon VOLT, 1.7.163 — PUBLIÉE à distance, comme la 1.7.161 et la 1.7.162) — 2026-12-08 (bouton « Mes commandes » en couleur et sac blanc, intitulé autour du rond, éclair de l'en-tête blanc, 1.7.162 — mise à jour à distance À DEMANDER avec la 1.7.161) — 2026-12-08 (VOLT CLUB, étape 3 : l'album dans l'app, « Mes commandes » arrondi, 1.7.161 — mise à jour à distance À DEMANDER) — 2026-12-08 (VOLT CLUB, étape 2 : la console du club, 5 missions et 6 cartes par défi, BUG-2026-091, 1.7.160) — 2026-12-08 (VOLT CLUB, étape 1 : le serveur, 1.7.159, ADR-0027) — 2026-12-08 (correction 1.7.158 : rien de Flaix dans le CA avant les chiffres officiels de Rémi) — 2026-12-08 (les ventes Flaix comptent dans le CA et les commandes du back-office, 1.7.157, ADR-0026) — 2026-12-07 (éclair immobile, burger-soda-hot-dog plus petits, carte VOLT sans « BreakEat », « VOLT, comment ça marche » dans le profil, 1.7.156) — 2026-12-07 (version minimale de l'app pilotée par le serveur et mises à jour à distance appliquées sans attendre, 1.7.155, ADR-0025, publiée) — 2026-12-07 (carte VOLT restylée, QR blanc et « mode scan », burger-soda-hot-dog dans « Mes commandes », 1.7.154) — 2026-12-07 (incident du Dôme RÉSOLU chez Flaix : la clé API n'avait pas accès au Dôme ni au Palais des sports, BUG-2026-085) — 2026-12-07 (nuit : la fête des Éclairs, le mot VOLT, le sac « Mes commandes », 1.7.153) — 2026-12-06 (soir : VOLT — carte membre, blasons, éclair 3D, 1.7.152 ; avatars par exploits et audit Codex Rewards, 1.7.151 ; avatar dans « Mes informations », 1.7.150 ; photo d'un lieu enregistrée au dépôt, 1.7.149 ; avatars, genre et année de naissance, 1.7.148 ; un événement terminé dans Flaix se ferme, 1.7.146 ; Rewards étape 2, 1.7.145) — 2026-12-05 (soir : Rewards étape 1 construite, 1.7.143 ; après-midi : incident du Dôme établi chez Flaix, 1.7.140 → 1.7.142) — lire d'abord « ÉTAT AU 07/12/2026 » ci-dessous (les blocs du plus récent au plus ancien), à commencer par le bloc « INCIDENT DU DÔME », puis la note du 04/12, puis celle du 01/12, puis celle du 21/11. Les notes de mise à jour précédentes sont gardées en fin de fichier (« Historique des mises à jour »)._

## 🟢 ÉTAT AU 07/12/2026 — LIRE D'ABORD

> **🟢 APERÇU WHATSAPP DU LIEN D'UN BON (1.7.183, 22/12/2026)** : les robots d'aperçu passent par `apps/mobile/api/apercu-bon.js` (fonction Vercel, routée par `user-agent` dans `vercel.json`) — « Commande n° X à récupérer », lieu, point de retrait, icône ; jamais l'état. App web seulement. **En ligne** (`3a600ba`, CI verte, Vercel) : vérifié le 22/12 avec les `user-agent` de WhatsApp et d'iMessage (balises `og:` rendues), un navigateur reçoit la page inchangée. WhatsApp garde l'aperçu d'un lien déjà vu : seuls les nouveaux liens en profitent. **⏸️ MIS DE CÔTÉ (Rémi, 22/12) — un domaine court pour les liens** (`app.breakeat.fr`…) : relier le domaine au projet Vercel de l'app web, puis changer `PUBLIC_WEB_URL` sur Railway ; les liens déjà envoyés (bons, additions) cesseraient de répondre — garder l'ancien domaine branché sur le même projet pour ne rien casser. À faire ensemble.
>
> **🟢 NOUVEAUX AVIS DANS LA CONSOLE DES CLUBS (1.7.187, 23/12/2026, Rémi)** : « Avis clients » est une entrée directe du menu de gauche (sous « Pilotage »), avec une pastille rouge ; bandeau « N nouveaux avis clients » en tête du tableau de bord ; tout s'éteint à l'ouverture de la page des avis. Par lieu, par navigateur (`apps/admin/src/lib/avis-nouveaux.ts`). Un club qui n'a jamais ouvert ses avis les voit tous comme nouveaux.
>
> **🟢 « CLIENTS » = LES VRAIS CLIENTS (1.7.186, 22/12/2026, Rémi)** : la case du back-office ne compte plus que les clients actifs (ni personnel, ni admins, ni archivés), inscrits OU ayant commandé (BreakEat ou Flaix) depuis la sortie sur les stores, **21/11/2026** (Google Play ; App Store le 23/11) — `backoffice/clients-reels.ts`. Les 5 741 comptes de l'ancienne plateforme n'y sont pas (pas importés). Le total de tous les comptes reste sur la carte « Utilisateurs ».
>
> **🟠 « CLUB NON IDENTIFIÉ » SUR DES AVIS (22/12/2026, signalé par Rémi, Palais des Sports, 16/12)** : en production, **Le Palais des Sports de Marseille** et **Les Rapaces de Gap** n'ont PAS d'identifiant de lieu Flaix (`flaixVenueId` nul, lu sur `GET /public/venues`) ; leurs matchs ne sont pas importés du flux Flaix. Un avis (ou une vente) Flaix de ces lieux n'a donc aucun repère qui le relie à un club → « Club non identifié » au back-office, et ses ventes manquent dans les écrans du club (le total du back-office les compte). **Correction = un réglage, pas du code** : console → Organisations → le club → « Identifiant du lieu côté Flaix » (l'identifiant que Flaix donne à ce lieu). Effet : les matchs du lieu s'importent du flux toutes les 5 min (vérifier l'absence de doublon avec les matchs créés à la main), et avis et ventes passés se rattachent d'eux-mêmes (le rattachement se calcule à la lecture). Les autres : Dôme `le-dome-de-marseille`, Spartiates `palais-omnisports-marseille`, Aix `arena-d-aix-en-provence`. **Identifiants trouvés le 22/12** (page publique Flaix `/l/<identifiant>`, dont le motif correspond exactement aux quatre identifiants déjà en service) : Palais des Sports → `le-palais-des-sports-de-marseille` ; Gap → probablement `alp-arena` (page « Alp'Aréna », à confirmer par Rémi). **SAISIS le 22/12** (console, Rémi connecté) : Palais des Sports = `le-palais-des-sports-de-marseille`, Gap = `alp-arena` (relus sur `GET /public/venues`). Résultat vu : 7 avis rangés au Palais des Sports (« Avis clients », note 3,4) ; Gap n'a aucun avis. **Calendrier Flaix SYNCHRONISÉ pour les 5 lieux réels** (relu le 22/12 à 16:48 dans la console : Gap `alp-arena`, Palais des Sports, Dôme, Spartiates, Aix — « Synchronisé · <identifiant> ») : Rémi n'a plus à créer les matchs un par un, ils viennent de Flaix. Un match de Gap (04/12) porte une adresse comme nom (`…/o/gap-vs-angers`) : à renommer « Gap vs Angers ».
>
> **🟢 PASTILLE « NOUVEAUX AVIS » (1.7.185, 22/12/2026)** : dans le menu du back-office, le nombre d'avis arrivés depuis la dernière visite de « Avis clients » (`components/pastille-avis.tsx`). **En ligne** (`0c7a441`, CI verte, Vercel back-office). **Ouvert (22/12)** : (1) « Note ta commande » non reçu par Rémi sur une commande aux Tigres — le rappel part 10 min après que la commande est vue **récupérée** ; attendre l'extrait Railway (numéro de commande) avant toute hypothèse ; (2) **Marseille – Cergy (18/12) comparé au relevé Flaix** : BreakEat 41 commandes / 1 458,70 € TTC, Flaix 42 / 1 489,50 € — une commande de 30,80 € manque : d'après l'export Flaix du match, la seule remise à ce montant est la **n° 1003**. **Tranché le 22/12 par les journaux Railway** : aucune trace de la 1003 le 18/12 alors que 41 commandes du même soir ont été suivies — elle n'est jamais passée par l'app (commandée directement chez Flaix, QR code ou lien hors app, ou client non connecté). **Pas un bug** : l'écart BreakEat / Flaix = les commandes passées hors de l'app, par construction (ADR-0026). L'export compte aussi 4 commandes `queued` / `pending` (1015, 1026, 1027, 1044 ; 153,50 €) : paiement jamais abouti, ni payées ni servies — Flaix et BreakEat les ignorent à raison ; TVA moyenne identique (9,4 %). Proposé : lister les numéros des commandes Flaix comptées sur la page du match. Le match est encore « Brouillon » dans la console.
>
> **🟢 LIEUX D'ESSAI RÉGLABLES (1.7.184, 22/12/2026, ADR-0033, BUG-2026-102)** : `Venue.lieuDEssai` + `essaiJusquAu`, au back-office (page du club, carte « Lieu réel ou lieu d'essai », super admin seul). Marqués à la mise en ligne : Marie-Marvingt, Le Mans FC, Marcel-Michelin **et les Tigres de miami** (leurs tests sortent du CA). **Geste de Rémi, le jour venu** : « Passer en réel maintenant » sur Le Mans FC (ou les Tigres) — les tests d'avant restent dehors. **En ligne** : Railway `75407e0` (`/health`, migration appliquée), CI verte, Vercel ; route protégée (401 sans connexion). **Téléphones publiés le 22/12** (accord de Rémi, « mets tout en ligne ») : 1.1.6 `c20bf781`, 1.1.5 `c8c8a3bb`, `1.1.4 · ios` `683a5c11`, `1.1.3 · android` `cb15a09a` — « En préparation » arrive au lancement suivant de l'app. Audit chirurgical du 22/12 : réponse dans `brain/audits/REPONSE_AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-12-22.md`.
>
> **📦 EN ATTENTE DE LA PROCHAINE MISE À JOUR À DISTANCE (règle de Rémi, 22/12 : UNE mise à jour par lot, jamais une par correction)** — déjà dans `main` (donc sur le web), PAS encore sur les téléphones : rien (le lot « En préparation », 1.7.182, publié le 22/12 avec la 1.7.184 — voir CHANGELOG). Ajouter ici chaque changement de `apps/mobile` ; publier le lot quand Rémi le dit (quatre publications, `brain/DEPLOIEMENT.md`).
>
> **🟢 AVIS, COMPTABILITÉ, « EN PRÉPARATION » (1.7.182, 22/12/2026, BUG-2026-101)** : audit Codex du CA et des avis — un avis Flaix se range par la règle des ventes (`chargerRattachement` : un repère porté par deux de nos lieux ne tranche pas) ; moyenne d'un club sur TOUTES ses notes Flaix ; la Comptabilité dit qu'elle ne compte que ce que BreakEat a encaissé (voulu, ADR-0026). **En ligne** : Railway `150415b`, CI verte, Vercel ; **ré-audit favorable** (`REAUDIT_CA_AVIS_1_7_182_2026-12-22.md`). Réponse : `brain/audits/REPONSE_AUDIT_CA_ET_AVIS_BACKOFFICE_2026-12-22.md`. **Ouvert** : (1) comparer un match récent au relevé Flaix (avec Rémi, lecture seule) ; (2) **listes d'avis** : la console d'un club montre les 100 plus récents, le back-office les 500 plus récents tous clubs confondus, PUIS filtre par club — un club peu actif peut y perdre ses anciens avis ; pagination (« Voir plus », filtre côté serveur) proposée. **« Envoyer à un proche » validé en vrai par Rémi le 22/12** (commande 1003, Stade Marcel-Michelin) : bouton, message WhatsApp, page « Prête ! » en direct.
>
> **🟢 AUDIT DU BON PARTAGÉ (1.7.181, 22/12/2026, BUG-2026-100)** : Flaix muet → « Réessaie dans un instant » (503), plus « introuvable » ; un lien déjà donné se rend sans appeler Flaix ; `GET /public/bons/:code` en `private, no-store` ; sur une erreur 500, le journal masque codes et jetons du chemin (`cheminSansSecret`). Serveur seulement. **En ligne** : Railway `0638153` (`/health`), CI verte, en-tête vérifié en production. Réponse : `brain/audits/REPONSE_AUDIT_BON_PARTAGE_2026-12-22.md`. **Audit Codex de la fenêtre « Mets à jour BreakEat » (22/12)** : aucun défaut, personne n'est bloqué (huit cas vérifiés en production) — `brain/audits/REPONSE_AUDIT_VERSION_APP_POPUP_2026-12-22.md`. **À trancher par Rémi** : pause de la page quand l'onglet est caché et lectures espacées après une panne ; ce que lit le proche pendant un `RECOVERED`.
>
> **🟢 « ENVOYER À UN PROCHE » (1.7.180, 22/12/2026, ADR-0032)** : sur chaque ticket en cours, un bouton ouvre le partage du téléphone avec un message prêt (numéro, point de retrait, contenu) et un lien secret vers une page publique (`/bon/<code>` de l'app web) qui suit la commande en direct, sans nom, e-mail, téléphone, prix ni reçu ; ouverte 2 h après la remise, 12 h après la commande au plus. Table `bons_partages` (migration additive). **En ligne** : Railway `fca477f` (`/health`), CI verte, app web Vercel (22/12). **App PUBLIÉE à distance le 22/12** (accord de Rémi) : 1.1.6 `e71addae`, 1.1.5 `fde738e5`, `1.1.4 · ios` `5c9acf22`, `1.1.3 · android` `76784af4` — le bouton arrive sur les téléphones au lancement suivant. **À essayer** : envoyer un vrai bon au prochain match et l'ouvrir sur un autre téléphone. **Ouvert** : une adresse plus courte (`app.breakeat.fr`…) demande de relier un domaine dans Vercel et de changer `PUBLIC_WEB_URL` — les liens déjà envoyés cesseraient de répondre ; le lien ne se révoque pas à la main.
>
> **🟢 UN MATCH EN COURS MAL REMPLI DANS FLAIX NE FERME PLUS LA COMMANDE (1.7.179, 21/12/2026, BUG-2026-099)** : écarté de l'import (sans nom ou sans début), il passait pour terminé. Désormais, tout événement que Flaix cite encore reste ouvert jusqu'à sa fin prévue, et la console dit « 1 événement est mal rempli dans Flaix ». **En ligne** : Railway `c120978`, CI verte. Aucune mise à jour de l'app.
>
> **🟢 SYNCHRONISATION FLAIX : UN ÉVÉNEMENT NON ENREGISTRÉ SE VOIT (1.7.177, 21/12/2026, BUG-2026-098)** : la fraîcheur est notée APRÈS l'écriture, et l'ETag oublié après tout échec. **En ligne** : Railway `b360864`, CI verte, console Vercel. Aucune mise à jour de l'app.
>
> **🟢 AUDIT CODEX SÉCURITÉ ET CHARGE (21/12/2026) → SOCKET.IO PROTÉGÉ (1.7.176, BUG-2026-096)** : `engine.io` 6.6.13, `ws` 8.23.4 ; aucun code applicatif changé. **En ligne** : Railway `68d6c6f`, CI verte. Réponse : `brain/audits/REPONSE_AUDIT_PRODUCTION_CHARGE_FONCTIONNELLE_2026-12-21.md` (l'audit reste hors de Git : **le dépôt est public** et il détaille des points non corrigés chez Flaix). **Ouvert, côté Flaix (Rémi transmet)** : (1) verrouiller l'e-mail du lien et le rendre obligatoire, (2) jeton « client sans ressaisie » au lieu de l'identité dans l'adresse, (3) limites d'appels de leur API, (4) alerte de commande identique déjà payée, (5) liste officielle des domaines du paiement (3-D Secure compris), pour borner la page de commande dans l'app, (6) la clé API à remplacer si ce n'est pas fait (INC-2026-005). **Alerte des dépendances réparée et outillage Expo corrigé (1.7.178, BUG-2026-097)** : elle restait toujours verte ; la prochaine build EAS sera la première avec ces versions. **Ouvert, chez nous** : aucun contrôle d'ORDRE sur le webhook Flaix entrant (sans effet tant qu'on lit l'état toutes les 15 s) ; charge jamais mesurée au-delà du connu (~300 commandes en préparation par instance).
>
> **🟠 TRIPLE PAIEMENT DU 16/12 → PAS DE COMMANDE SANS COMPTE (1.7.175, 18/12/2026, ADR-0031, BUG-2026-095)** : une cliente a payé trois commandes identiques chez Flaix (1111, 1112, 1115) ; deux liens ouverts SANS session (20:51, 20:54) sont partis sans e-mail, ces commandes n'ont pas remonté dans l'app, elle a recommencé. Désormais le serveur refuse le lien de commande sans session ou sans e-mail (401) et l'app propose « Connecte-toi pour commander ». **En ligne** : Railway `cf83fb3` ; app publiée à distance le 18/12 (1.1.6 `366b1582`, 1.1.5 `07515013`, `1.1.4 · ios` `886f2815`, `1.1.3 · android` `292bd1a9`). **Rémi rembourse 1111 et 1112** (Stripe/Flaix). **À faire ENSEMBLE dans Apple Developer (Rémi, 18/12 : « mets-le de côté »)** : déclarer le domaine d'envoi des reçus Flaix (« Sign in with Apple for Email Communication »), sinon un reçu envoyé à une adresse de relais Apple (« Masquer mon e-mail ») n'arrive pas — le suivi dans l'app n'en dépend pas. **Ouvert, côté Flaix** : verrouiller l'e-mail reçu par le lien ; prévenir d'une commande identique déjà payée quelques minutes avant. Cause de la session perdue chez la cliente non établie (pas de jeton envoyé du tout, ce n'est pas l'expiration — gérée depuis le 04/12).

> **🟢 AUDIT CODEX DE LA SYNCHRONISATION FLAIX (18/12/2026)** : aucun bug (`brain/audits/REPONSE_AUDIT_SYNC_FLAIX_FERMETURE_EVENEMENTS_2026-12-17.md`). Seule la commande de l'ÉVÉNEMENT est suivie, pas les créneaux (voulu : Flaix les tient). **Fait en 1.7.174** (« Les deux », Rémi) : « Fermé dans Flaix » / « Commande fermée » en rouge ; « Flaix lu il y a N min » et la dernière erreur sous chaque calendrier Flaix (encadré rouge si échec ou plus de 15 min sans lecture). **App publiée à distance le 18/12** (1.1.6 `ae919c7b`, 1.1.5 `1840a113`, `1.1.4 · ios` `dc49ef1c`, `1.1.3 · android` `a9af6edb`). La pastille de la console dit « Commande fermée » (Rémi : ne pas nommer Flaix). **Piège** : `suivi-commandes-flaix.int-spec.ts` échoue sur une base de test réutilisée (jetons fixes) — recréer la base avant de conclure. Le backend tourne sur une seule instance : pas besoin de verrou distribué tant que ça dure.
>
> **🟢 HEURE DE FIN FLAIX SUIVIE DE PRÈS (1.7.173, 17/12/2026, BUG-2026-094)** : Rémi avançait une fin de match dans Flaix (22 h 30 → 22 h) et l'app gardait l'événement ouvert. Cause : Flaix retire un événement de son flux dès sa fin passée ; BreakEat ne voyait pas la nouvelle heure (au Dôme, « jukuk » resté ouvert jusqu'à 20 h 32 le 13/12). Désormais : flux lu avec `inclureTermines=1`, lieu relu **chaque minute** le jour du match (16 h avant le début → 1 h après la fin), toutes les 5 min sinon ; une écriture ratée fait oublier l'ETag. **Piège** : un événement ARCHIVÉ dans Flaix avant son début disparaît toujours sans trace et reste ouvert chez nous (règle du 06/12) — à demander à Flaix : `statut: annule` au lieu de le retirer.
>
> **🟢 AUDIT CODEX DU PARCOURS CLIENT (17/12/2026)** : Codex a rejoué gagner → scanner → dépenser sur une base jetable (`brain/audits/AUDIT_CLIENT_REWARDS_QR_ACHAT_ECLAIRS_2026-12-17.md`) : calcul et débit cohérents, aucun bug ; vérifié dans le code, rien à corriger (`REPONSE_AUDIT_CLIENT_REWARDS_QR_ACHAT_ECLAIRS_2026-12-17.md`). **À donner aux buvettes** : un téléphone du comptoir perdu ou prêté se retire dans la console. **Reste** : l'essai supervisé dans un vrai lieu (commande de test remise dans Flaix, délai de crédit, remise d'un produit, solde côté client, iPhone et Android).
>
> **🟢 AUDIT CODEX VOLT / REWARDS (1.7.172, 16/12/2026)** : vérifié point par point (`brain/audits/REPONSE_AUDIT_CHIRURGICAL_VOLT_REWARDS_2026-12-16.md`). Une remise défaite dans Flaix APRÈS une dépense laisse le solde sous zéro : c'est une **dette** gardée (ADR-0021 révisée), compensée par les gains suivants ; l'app la dit (« tes 200 prochains Éclairs la compensent »), jamais « -200 » (BUG-2026-093). Une carte VOLT gagnée reste gagnée (ADR-0027 précisée). **Piège** : les lieux d'essai (Stade Marie-Marvingt, Le Mans FC, Stade Marcel-Michelin) gagnent des Éclairs si leur programme est ouvert — voulu, mais ne pas y valider de vrais points ; ils sont reconnus par leur NOM (une liste d'identifiants serait plus sûre si un vrai lieu prenait un nom proche). **App PUBLIÉE à distance le 17/12 avec la 1.7.171** (accord de Rémi) : 1.1.6 `97c1f1bb`, 1.1.5 `d7a1922e`, `1.1.4 · ios` `e75a5bcb`, `1.1.3 · android` `4c1643b5`.
>
> **🟢 LE TÉLÉPHONE DU COMPTOIR (1.7.171, 16/12/2026, ADR-0030)** : les buvettes travaillent dans Flaix, sans compte BreakEat. Le club, dans la console (VOLT CLUB · Rewards → « Les téléphones du comptoir »), touche « Autoriser un téléphone » : un QR valable 30 min ; le téléphone de la buvette le scanne avec l'appareil photo, se nomme, et c'est fini (jeton gardé dans son navigateur, `localStorage` `breakeat_comptoir` ; le serveur n'a que l'empreinte). Ensuite, il scanne la carte VOLT du client : une page `/c` montre les produits accessibles, « Remettre » décompte (utilisation `REMISE`, `remise_par_comptoir_id`). **Règle changée** : la carte scannée décompte (avant : lecture seule, « Utiliser » obligatoire) ; le QR de la carte tourne toutes les 30 s (preuve vieille de 5 min au plus) ; un code tapé = lecture seule ; double toucher = un seul décompte ; un téléphone = son lieu. Non autorisé : « Montre ce code à la buvette ». Le club retire un téléphone dans la console. **Pièges** : les routes `rewards/comptoir/*` n'ont pas de session — l'en-tête `X-Comptoir` fait foi ; un téléphone qui vide son navigateur doit être autorisé de nouveau. **App PUBLIÉE à distance le 17/12** (avec la 1.7.172) : 1.1.6 `97c1f1bb`, 1.1.5 `d7a1922e`, `1.1.4 · ios` `e75a5bcb`, `1.1.3 · android` `4c1643b5` — le QR de la carte tourne. **À faire** : essayer un vrai scan au stade (iPhone et Android). Migration `20261216_comptoirs_volt`. Compte rendu : `brain/taches/2026-12-16-telephone-du-comptoir.md`.
>
> **🟢 « MON VOLT » EN ONGLETS (1.7.170, 16/12/2026)** : trois onglets fixes en haut — « Ma carte » (carte VOLT, Éclairs et frise, puis les récompenses juste dessous, puis l'historique), « Collection » (l'album VOLT CLUB), « Défis » (tous les défis du club) ; pastilles : nombre de défis, cartes à découvrir ; sans compte, pas d'onglets. Calendrier : l'éclair et son nombre contre le bord droit, plus gros. App seule. Poussée (`be47b71`, CI verte). **App PUBLIÉE à distance le 16/12** (accord de Rémi) : 1.1.6 `52e298b6`, 1.1.5 `45e64032`, `1.1.4 · ios` `47847475`, `1.1.3 · android` `5ecd71ff`. Idée laissée : montrer l'album en grille directement dans « Collection » (aujourd'hui, l'entrée seule).
>
> **🟢 « MON VOLT » ALLÉGÉ (1.7.169, 15/12/2026)** : le solde et la frise ne sont plus dans un gros bloc orange (seule la carte VOLT l'est ; le bloc orange reste pour « Connecte-toi ») ; les défis ont leur section « Les défis » dans « Mon VOLT », sous les cartes de collection ; une carte touchée dans une mission ouvre VOLT CLUB sur elle ; VOLT CLUB ne montre plus que l'album. App seule. **App PUBLIÉE à distance le 15/12** (accord de Rémi) : 1.1.6 `1c159f0e`, 1.1.5 `d3f00bfc`, `1.1.4 · ios` `389ed4d7`, `1.1.3 · android` `c4524a4d`.
>
> **🟢 REWARDS REVU (1.7.168, 15/12/2026, ADR-0029)** : « Mes blasons » retiré (les blasons sont sur la frise), fond de la carte de collection et image de chaque défi choisis par le club (console : « Collection des cartes » → « Le fond de ta collection » ; « Configuration VOLT CLUB » → image de chaque défi), défis en blocs qu'on touche pour voir les missions, éclairs jaunes, pastille du calendrier sans fond. Migration `20261215b_images_volt_club`. Serveur : Railway sert `483cd10`, CI verte. **App PUBLIÉE à distance le 15/12** (accord de Rémi) : 1.1.6 `f1fc590c`, 1.1.5 `af736bda`, `1.1.4 · ios` `7cf2a10c`, `1.1.3 · android` `af906dea`. **En attente** : la capture Winamax de Rémi (les blocs suivent sa description) ; un vrai dépôt d'image en production (il réutilise celui de la photo du lieu).
>
> **🟢 « TA COMMANDE EST PRÊTE, 8 MIN EN AVANCE » (1.7.167, 15/12/2026, ADR-0028)** : une commande Flaix prête au moins 3 min avant l'heure annoncée le dit — notification (serveur : Railway sert `efd86ba`, CI verte) et pastille « ⚡ N min d'avance » + heure barrée sur le ticket (**app PUBLIÉE à distance le 15/12**, accord de Rémi : 1.1.6 `4bd5bb57`, 1.1.5 `1e7d927f`, `1.1.4 · ios` `482e99aa`, `1.1.3 · android` `e386a5bc`). Règles dans `flaix/avance-commande-flaix.ts`. **À vérifier en vrai** : (1) une commande au Stade Marcel-Michelin (lieu d'essai), passée « prête » en avance par l'opérateur → la notification sur le téléphone ; (2) Railway → « Commande Flaix … prête : … (prévu HH:MM, affiché HH:MM) » : si « prévu — » et « affiché — » partout, Flaix écrit ses heures dans un format qu'on ne lit pas (`lireDateFlaix`, `heureAfficheeVersDate`) ; si l'heure affichée est toujours celle du moment, seule l'heure promise sert.
>
> **⏸️ MIS DE CÔTÉ (Rémi, 14/12/2026) — LES CHIFFRES FLAIX QUI REMONTENT SUR BREAKEAT (commandes, CA TTC, par lieu)**
> - **Le problème** : après la 1.7.164 → 1.7.166, seule l'**Arena d'Aix-en-Provence** remonte dans les écrans du club ; le **Dôme de Marseille**, les **Spartiates** et les autres lieux restent à **0**. **Cause NON établie** (aucun accès à la base de production depuis la session).
> - **Ce que dit Rémi** : **toutes les commandes passent par BreakEat** — il n'y a pas de ventes Flaix « hors app » qui expliqueraient l'écart. Si un lieu est à 0, c'est donc que BreakEat ne voit pas (ou ne rattache pas) des commandes qui existent.
> - **Ce que Rémi apportera** : les chiffres de son **ancien back-office** et les **nouveaux de Flaix** — par lieu, nombre de commandes et CA TTC (HT ou TVA si possible), avec la date et l'heure d'arrêt.
> - **Ce qu'on fera ensemble, avec ces chiffres** : (1) les ajuster en retirant les **commandes d'essai** (lieux d'essai, réglés au back-office depuis 1.7.184 : Stade Marie-Marvingt, Le Mans FC, Stade Marcel-Michelin, Les Tigres de miami) ; (2) les comparer à ce que BreakEat compte ; (3) **trouver pourquoi les nouvelles commandes par lieu ne remontent pas**. Pistes, à vérifier PAR LES DONNÉES dans cet ordre : la clé API Flaix de BreakEat a-t-elle accès aux boutiques de ces lieux (back-office admin Flaix → « lieux externes », cause du Dôme jusqu'au 07/12, BUG-2026-085) ; Railway → « Liste Flaix lue » / « Commande Flaix suivie » citent-ils ces lieux depuis le 01/12 ; les commandes sont-elles vues **remises** (`remise_le`) ; les matchs du lieu ont-ils leur `flaixEventId` (import), ou le lieu son `flaixVenueId` — sans l'un des deux, rien ne se rattache au club.
> - **Ce qui compte aujourd'hui, partout** : commande **remise**, ni annulée ni remboursée, passée **depuis le 01/12/2026**, **hors lieux d'essai** (Flaix ET BreakEat ; réglage par lieu au back-office, avec date de passage en réel, 1.7.184) — `flaix/ventes-flaix.ts`, `common/helpers/lieux-d-essai.ts`. Le total officiel du back-office pourra se poser sur Railway : `HISTORIQUE_FLAIX_CA_TTC_CENTIMES`, `HISTORIQUE_FLAIX_CA_HT_CENTIMES`, `HISTORIQUE_FLAIX_COMMANDES` + `VENTES_FLAIX_DEPUIS` = la date d'arrêt.
> - **Précisé par Rémi le 22/12** : les commandes passées par Flaix ne remontaient PAS dans l'ancien back-office (ses totaux, posés sur Railway, sont hors Flaix) ; tout le Flaix est dans la base Flaix. Rémi en sort les totaux **du début de Flaix au 30/11/2026 23:59** (commandes `delivered`/`paid`, hors lieux d'essai) → `HISTORIQUE_FLAIX_CA_TTC_CENTIMES`, `HISTORIQUE_FLAIX_CA_HT_CENTIMES`, `HISTORIQUE_FLAIX_COMMANDES` ; garder le 01/12 comme début du comptage BreakEat (`VENTES_FLAIX_DEPUIS` absente ou = 2026-12-01) : la déplacer changerait aussi les écrans des clubs.
> - Ne rien changer à ces chiffres avant d'avoir les relevés de Rémi.
>
> **🟢 LES VENTES FLAIX REMONTENT CHEZ LE CLUB (1.7.164, 14/12, BUG-2026-092)** : Rémi voyait « tout à 0 » dans « Mes clients » et le tableau de bord (Dôme de Marseille, Arena d'Aix, Spartiates) — ces écrans ne lisaient que les `Order` BreakEat, et ces lieux encaissent par Flaix. Désormais, **une seule règle** (`backend/src/modules/flaix/ventes-flaix.ts`) : commande Flaix **remise**, non annulée, passée **depuis le 01/12/2026** (ou depuis `VENTES_FLAIX_DEPUIS` si elle est posée sur Railway) ; rattachée au club par le match importé, sinon par le lieu Flaix. Elle sert « Mes clients », les statistiques du club (bloc `flaix` À PART : la comptabilité reste BreakEat seul ; le tableau de bord et la page d'un match additionnent) ET le CA du back-office (« une seule date », Rémi). **À vérifier en production** : ouvrir le tableau de bord d'un club Flaix ; si un lieu reste à 0, regarder que ses matchs ont bien leur `flaixEventId` (import) ou le lieu son `flaixVenueId`. **La fréquentation (visiteurs) n'est pas concernée** : si elle aussi est à 0, c'est un autre sujet (journaux Railway). **Lieux d'essai (1.7.165, Rémi)** : Stade Marie-Marvingt, Le Mans FC, Stade Marcel-Michelin — rien de ce qui s'y commande via Flaix ne compte (`LIEUX_D_ESSAI`, par le nom ; en ajouter un = une ligne de code). Les commandes BreakEat (`Order`) de ces lieux ne comptent plus non plus depuis la 1.7.166 (`perimetreCa`, `common/helpers/lieux-d-essai.ts`). **Limites** : seules les commandes passées depuis l'app ; pas de produits Flaix ; une commande d'essai remise après le 01/12 HORS de ces lieux compterait.
>
> **🟢 UN SEUL MODULE « VOLT CLUB · REWARDS » ; « MES CARTES DE COLLECTION » (1.7.163, demande de Rémi)** : console → Configuration → **« VOLT CLUB · Rewards »** (`/rewards`), trois onglets : Rewards (programme, barème, paliers — `components/rewards/programme-rewards.tsx`), Collection des cartes et Configuration VOLT CLUB (`components/volt-club/console-volt-club.tsx`, `vue` = cartes | defis) ; l'onglet se lit et s'écrit dans l'adresse (`lib/module-rewards.ts`) ; `/volt-club` renvoie sur `/rewards?section=cartes`. App : « Mon VOLT » → section **« Mes cartes de collection »**, toujours là pour un client connecté (texte d'attente si le club n'a pas de cartes). En ligne (`0606010`, CI et Vercel verts) ; **publiée à distance le 08/12** (1.1.6 `f19b00d4`, 1.1.5 `b46cccf3`, `1.1.4 · ios` `6dfd2e9d`, `1.1.3 · android` `5ca677ed`). Compte rendu : `brain/taches/2026-12-08-volt-club-rewards-un-module.md`.
>
> **🟢 MISE À JOUR À DISTANCE DU 08/12 — 1.7.161 + 1.7.162 PUBLIÉES (accord de Rémi)** : 1.1.6 `9e94e67f`, 1.1.5 `e18195be`, `1.1.4 · ios` `5ac289a7`, `1.1.3 · android` `42188e8e` (« Published! » ×4). Les téléphones les prennent au lancement suivant (deux lancements au besoin). **À regarder sur iPhone/Android** : l'arc de « Mes commandes », le rond en couleur, l'éclair blanc, l'album et la révélation des cartes.
>
> **🟢 BOUTON « MES COMMANDES » ET ÉCLAIR DE L'EN-TÊTE (1.7.162, choix de Rémi sur captures)** : le rond prend la couleur de l'étape, le sac est blanc, l'éclair du sac a la couleur du rond (`pastille-suivi.tsx`) ; « Mes commandes » suit le rond (arc concentrique, rayon 51, `app-bottom-bar.tsx`) ; l'éclair de l'en-tête de l'accueil est **blanc, à plat** (teinte `blanc` d'`eclair.tsx`), le jaune en relief reste derrière (« Mes Éclairs », VOLT). **Publiée à distance le 08/12** avec la 1.7.161. **Règle de Rémi (08/12)** : un changement VISIBLE se montre en captures et attend son accord AVANT d'être poussé — le push sur `main` met l'app web en ligne.
>
> **🟢 VOLT CLUB — ÉTAPE 3 (APP) EN 1.7.161, PUBLIÉE À DISTANCE LE 08/12** : « Mon VOLT » d'un lieu → entrée « VOLT CLUB » (section « Mes cartes de collection » depuis 1.7.163) (client connecté, club avec des cartes) → `screens/volt-club.screen.tsx` (album, défis et jauges, carte en grand, revente, révélation ; `components/volt-club/`, `lib/volt-club.ts`). Les cartes à révéler sont gardées sur le téléphone par lieu (`volt_club_a_reveler:<lieu>`) : le serveur ne dit « nouvelle » qu'une fois. Vu à l'aperçu web local ; **pas vu sur iPhone/Android** (texte en arc de « Mes commandes », police dans le SVG, animation de révélation : à regarder après la mise à jour). Audit Codex du 08/12 et sa réponse dans `brain/audits/`. Recette réelle restante : un achat de test Flaix dans un lieu de test, la remise, puis le solde et l'album du même compte.
>
> **🟡 VOLT CLUB — (historique) ÉTAPE 1 (SERVEUR) LIVRÉE EN 1.7.159, ÉTAPE 2 (CONSOLE) EN 1.7.160** : console → Configuration → « VOLT CLUB » (depuis 1.7.163 : onglets du module « VOLT CLUB · Rewards » ; `app/(admin)/volt-club/`, `components/volt-club/`, `lib/volt-club.ts`) ; **un défi = 1 à 5 MISSIONS, 6 cartes au plus** (Rémi, 08/12 ; « mission » devant le club et le client, « niveau » dans le code) ; photo du joueur au format `joueur-volt` (portrait 3:4). Le dépôt de photo n'a pas été vu en local. Étape 1 : tables (migration `20261208b_volt_club`), règles `regles-volt-club.ts`, `volt-club.service.ts`, routes du club (`…/rewards/volt-club`) et du client (`GET /rewards/venues/:venueId/volt-club`, `POST /rewards/volt-club/cartes/:carteId/revendre`) ; compte rendu `brain/taches/2026-12-08-volt-club-serveur.md`. **Étape 3 faite en 1.7.161 (voir au-dessus).** Rappel : des cartes de joueurs par lieu et saison, gagnées par des défis que le club compose dans la console (briques mesurées sur les commandes Flaix remises), revendables contre des Éclairs (valeur par rareté, fixée par le club). Choix de Rémi : cartes fixées (pas de hasard), défis libres par club, blasons gardés. Cahier : [`brain/rewards/VOLT_CLUB.md`](brain/rewards/VOLT_CLUB.md). Étapes : 1 serveur, 2 console, 3 app. Limites tranchées par Rémi le 08/12 : 5 missions, 6 cartes au plus par défi.

> **⏸️→🟢 VENTES FLAIX DANS LE CA — RALLUMÉ LE 14/12 (1.7.164, Rémi : « une seule date », le 01/12/2026, remises seulement ; voir le bloc ci-dessus). Historique** — MIS DE CÔTÉ PAR RÉMI LE 08/12 (1.7.158) : Rémi n'a pas encore les KPI Flaix à donner ; ne rien relancer avant qu'il les envoie. Détail : la 1.7.157 comptait des commandes **fictives** (essais, le Mans) ; Rémi : attendre ses résultats officiels. **Aucune commande Flaix ne compte tant que `VENTES_FLAIX_DEPUIS` n'est pas posée sur Railway.** À recevoir de Rémi : CA TTC, CA HT (ou TVA par taux), nombre de commandes, date et heure d'arrêt, lieux couverts → `HISTORIQUE_FLAIX_CA_TTC_CENTIMES`, `HISTORIQUE_FLAIX_CA_HT_CENTIMES`, `HISTORIQUE_FLAIX_COMMANDES`, `VENTES_FLAIX_DEPUIS`. Le panier moyen se recalcule. Commandes d'essai APRÈS la date : elles compteraient — à régler avec Rémi (comptes d'essai à exclure ?).

> **🟡 VENTES FLAIX DANS LE CA (1.7.157, 08/12, ADR-0026)** : Rémi — « ce sont la même société, pas de différence de CA ». « Vue d'ensemble » du back-office compte désormais les commandes Flaix suivies (hors annulées / remboursées) dans le CA TTC, le CA HT et les commandes, avec « dont Flaix … » sous chaque chiffre. HT déduit des lignes Flaix taux par taux (`montants-commande-flaix.ts`), colonne `suivis_commandes_flaix.total_ht_centimes` (migration `20261208_suivi_flaix_total_ht`). **Limites** : seules les commandes passées depuis l'app ; la console du club ne compte pas encore Flaix (rattacher `lieuFlaix` à un lieu). **À vérifier** : si « sans TVA détaillée » égale le nombre de commandes Flaix, Flaix ne rend pas ses taux — le lui demander.

> **🟡 RETOUCHES VOLT (1.7.156, 07/12)** : à la demande de Rémi (vu sur son téléphone) — **l'éclair ne bouge plus nulle part** (`eclair.tsx` n'a plus de prop `flotte` ; seul le sac « Mes commandes » de la barre du bas bouge — ne pas remettre de flottement) ; burger-soda-hot-dog de « Mes commandes » vide à 70 % et immobiles ; plus de « BreakEat » sous VOLT sur la carte ; la page du programme montre le mot VOLT dessiné ; la carte « Comment ça marche » quitte l'écran VOLT d'un lieu pour une entrée **« VOLT, comment ça marche »** du profil. App seule, testée (367/367), vue à l'aperçu web. **Mise à jour à distance publiée le 07/12 avec l'accord de Rémi** (1.1.6 `4a56da8d`, 1.1.5 `3cf5814b`, `1.1.4 · ios` `e479648e`, `1.1.3 · android` `40f9930b`).

> **🟡 VERSION MINIMALE DE L'APP (1.7.155, 07/12, ADR-0025)** : Rémi — « je pousse les mises à jour mais les clients ont toujours les anciennes versions ». (1) **Back-office → Application → « Version de l'app »** : version minimale (bloque) et conseillée (propose), par plateforme ; l'app lit `GET /app/version` (public) et montre « Mets à jour BreakEat » — sans « Plus tard », mais avec **« J'ai une commande en cours »** (30 min, ouvre « Mes commandes »). (2) Les **mises à jour à distance** sont cherchées à chaque retour au premier plan et **appliquées au retour après 10 minutes d'absence** (hors commande, paiement, récompense, connexion). **RÉGLÉ PAR RÉMI LE 21/12/2026** : version **conseillée 1.1.6** sur iPhone et Android, **minimale vide** (personne n'est bloqué), sans phrase ; vérifié sur `GET /api/v1/app/version` (1.1.3/1.1.4 → `conseillee`, 1.1.6 → `a_jour`). Avant le 21/12, rien n'était réglé : aucun client n'avait vu la fenêtre. ⚠️ **Ne régler une version minimale qu'une fois la build EN LIGNE sur le store** (Android 1.1.6 et iOS 1.1.6 : en revue au 07/12). Tests : serveur 1432, intégration 271 (base réelle), app 366. Serveur et back-office en ligne (`1796d1f`, CI verte, `/health` vérifié) ; **mise à jour à distance publiée le 07/12 avec l'accord de Rémi (1.1.6 `7c8a68d9`, 1.1.5 `66da01b4`, `1.1.4 · ios` `7dd836e0`, `1.1.3 · android` `49b40cfa`)**. Pas vu sur téléphone : la garde arrive au 2e lancement après réception (puis la relance au retour fait le reste).

> **🟡 CARTE VOLT RESTYLÉE, ÉCRAN VIDE DE « MES COMMANDES » (1.7.154, 07/12)** : à la demande de Rémi (vu sur son téléphone) — carte en dégradé avec filigrane, **QR code blanc sans fond** (sur un voile plus sombre, coins de visée) ; **toucher le QR l'ouvre en grand, noir sur blanc** (un QR inversé ne se lit pas sur tous les téléphones) ; relief du mot VOLT raccourci (0,09 de la taille) ; dans « Mes commandes » vide, un burger, un soda et un hot-dog au trait remplacent le sac kraft (doublon avec la barre du bas). App seule, testée (359/359), vue à l'aperçu web. **Mise à jour à distance publiée le 07/12 avec l'accord de Rémi** (1.1.6 `47f71cc3`, 1.1.5 `195846bf`, `1.1.4 · ios` `d0d4ea52`, `1.1.3 · android` `92fa5ad1`). **À essayer** : scanner le QR blanc de la carte avec l'appareil photo d'un iPhone et d'un Android ; si l'un ne lit pas, le « mode scan » suffit, mais le dire à l'équipe du comptoir.

> **🟢 INCIDENT DU DÔME RÉSOLU (07/12, BUG-2026-085)** : Rémi a trouvé la cause avec Flaix — la clé API Flaix de BreakEat n'avait pas accès aux boutiques du **Dôme** et du **Palais des sports**. L'API ne rendait donc aucune de leurs commandes : rien dans « Mes commandes », pas de suivi, de « prête », de Live Activity, de note, **ni d'Éclairs** dans ces lieux. L'accès est ouvert côté Flaix ; **aucun changement dans BreakEat**. Reste : (1) une commande au Dôme, puis Railway → « Liste Flaix lue » cite le Dôme et « Commande Flaix suivie : n° … » ; (2) **la clé n'a PAS été remplacée** (Rémi, 07/12 : il a seulement coché les lieux externes dans son back-office admin Flaix, qui donne à la clé l'accès aux boutiques) — **INC-2026-005 reste ouvert** : nouvelle clé à demander à Flaix, à mettre dans Railway, puis recocher les lieux pour elle ; (3) passer « Liste Flaix lue » en `debug` et trancher les trois correctifs de Codex en attente (bloc « INCIDENT DU DÔME » plus bas). Leçon : quand un seul lieu Flaix ne remonte pas, vérifier d'abord **dans le back-office admin Flaix que le lieu est coché pour la clé** (« lieux externes »).

> **🟢 STORES (07/12)** : **Android 1.1.6 (code 11, EAS `512ec006`) déposée par Rémi dans la Play Console, piste Production, le 07/12** (guidé ; la page Production a d'abord affiché une erreur passagère de la console, « 75C4E63B »). Elle contient tout jusqu'à VOLT 1.7.152 ; la 1.7.153 lui arrive par mise à jour à distance. **iOS 1.1.6 (build 50)** : déjà envoyée par Rémi (« c'est déjà poussé depuis l'autre jour »). Suivre les deux revues ; en publication gérée, Rémi clique « Publier les modifications » après validation de Google.
>
> **🟡 LA FÊTE DES ÉCLAIRS (1.7.153, 07/12)** : à chaque gain, une animation plein écran (éclair, rayons, anneau violet, « +32 » qui défile, « chez Arena ») — redessinée dans l'app d'après la vidéo Kling de Rémi, **pas lue en vidéo** (faux écran, filigrane, chiffre figé, module natif = build). Détection : le solde d'un lieu a monté depuis la dernière lecture (mémoire par compte sur le téléphone, `lib/gains-eclairs.ts`) ; l'app relit `GET /rewards/me` **chaque minute tant qu'elle est ouverte** (à surveiller si le nombre de clients grimpe : un signal temps réel « Éclairs crédités » serait la suite). Le mot VOLT de Rémi (Anton, blanc, relief jaune) sur la carte ; un sac orange avec l'éclair dans « Mes commandes ». **Mise à jour à distance publiée le 07/12 avec l'accord de Rémi** (1.1.6 `5b452b5c`, 1.1.5 `6885fb88`, `1.1.4 · ios` `405cf271`, `1.1.3 · android` `49786001`) ; **pas encore vue sur téléphone**. La vidéo `kling_…mp4` à la racine n'est pas suivie par Git (ne pas la commiter).
>
> **🟡 VOLT (1.7.152, 06/12)** : le programme s'appelle **VOLT**. Carte membre (code de 9 caractères, `users.code_membre`, QR vers `OPERATOR_WEB_URL/c?code=…`) en tête de « Mon VOLT » ; au comptoir, `/c` de l'app opérateur la lit **en lecture seule** (lieux des clubs de l'opératrice) — la dépense reste « Utiliser » + QR tournant. Un blason par palier (déposé dans la console, sinon fanion à la couleur), gagné avec les Éclairs **gagnés** de la saison, gardé pour toujours (`rewards_blasons`, ADR-0023). Éclair 3D partout (`components/eclair.tsx`), page « VOLT, comment ça marche » (`infos-volt.screen.tsx`), icônes « Aide & contact » / « Inviter un ami ». Migration `20261206d_volt_blasons_carte`. **Mise à jour à distance 1.7.151 + 1.7.152 publiée le 07/12 avec l'accord de Rémi** (1.1.6 `1917f578`, 1.1.5 `990b6bf2`, `1.1.4 · ios` `5b2a6bc5`, `1.1.3 · android` `01123f52`) ; build Android 1.1.6 code 11 FINIE le 07/12, à la demande de Rémi (EAS `512ec006`, profil `beta` ; `.aab` sur la page de la build dans expo.dev, à déposer à la main dans la Play Console). À faire : le modèle de carte que Rémi doit envoyer ; les animations et la « satisfaction » quand on gagne des Éclairs ou un blason (le serveur rend déjà `nouveau`) ; essai de scan réel de la carte au comptoir.
>
> **🟡 AVATARS PAR EXPLOITS + AUDIT CODEX REWARDS (1.7.151, 06/12)** : les 6 avatars à cadenas se gagnent par exploits (ADR-0022 : 1re récompense, 5 matchs, 10 commandes, 1 000 / 2 500 / 5 000 Éclairs gagnés), écrits et gardés ; toucher un cadenas dit l'exploit et l'avancement. Audit Codex du 06/12 : un total Flaix arrivé après la remise crédite encore (BUG-2026-089) ; le QR ne relit plus après la remise ; réponse `brain/audits/REPONSE_AUDIT_REWARDS_ECLAIRS_PALIERS_QR_2026-12-06.md`. Migration `20261206c_avatars_debloques`. **Publiée le 07/12 avec la 1.7.152.** Restent ouverts de l'audit : réconciliation manuelle au-delà de 14 jours, essai de scan réel au comptoir, échéance de saison à montrer dans l'écran Rewards.
>
> **🟡 PROCHAIN SUJET (demande de Rémi du 06/12)** : la carte VOLT dans **Apple Wallet et Google Wallet** (demandera un Pass Type ID Apple et un compte émetteur Google Wallet, à fournir par Rémi).
>
> **🟢 AVATAR DANS « MES INFORMATIONS » (1.7.150, 06/12)** : la feuille montre l'avatar en tête ; le toucher ouvre la grille. Mise à jour à distance publiée le 06/12 (1.1.6 `edde4912`, 1.1.5 `67b3fe1b`, `1.1.4 · ios` `ef99ffe6`, `1.1.3 · android` `12e86b0d`).
>
> **🟢 PHOTO D'UN LIEU (1.7.149, 06/12, BUG-2026-088)** : sur la fiche du club, « Utiliser cette image » enregistre maintenant la photo d'un lieu existant aussitôt (avant : il fallait encore « Enregistrer le lieu »). Les Tigres de Miami n'avaient aucune image au serveur : **Rémi doit redéposer la photo**.
>
> **🟡 AVATARS, GENRE ET ÂGE (1.7.148, 06/12)** : 12 avatars au choix (profil → toucher l'avatar, ou « Changer d'avatar ») et 6 à débloquer (cadenas ; le serveur les refuse ; **règle de déblocage à décider**) ; « Mes informations » : genre et année de naissance, facultatifs ; feuille « Bienvenue » une fois par compte (`profilCompleteLe`), jamais pendant une commande Flaix, un paiement ou une récompense. Migration `20261206b_profil_avatar_genre_age`. Serveur en ligne (`cba4b82`) ; **mise à jour à distance publiée le 06/12 avec l'accord de Rémi** (1.1.6 `1ab59348`, 1.1.5 `0cbcd545`, `1.1.4 · ios` `8cc5212e`, `1.1.3 · android` `64c92e0f`) ; aucune build. **Politique de confidentialité complétée, à valider par Rémi** (faut-il dater une nouvelle version des documents ?).
>
> **🟢 DÉCISION DE RÉMI (06/12, 1.7.147) : FLAIX EST PROPRIÉTAIRE DE LA DATE, DE L'HEURE ET DE L'OUVERTURE** d'un événement importé. La console (super admin compris) et l'app affichent ce qu'elles lisent dans Flaix ; aucun horaire ne s'y modifie. Ne pas rouvrir la modification d'horaire dans la console (ADR-0018, confirmation du 06/12). Côté BreakEat, seuls restent suspendre, annuler, terminer.
>
> **🟡 FLAIX — UN ÉVÉNEMENT TERMINÉ DANS FLAIX SE FERME (1.7.146, 06/12, BUG-2026-087)** : terminé dans Flaix, un événement SORT du flux (qui ne liste que ce qui n'est pas fini) ; BreakEat le laissait ouvert (« PLK » au Dôme). Désormais, un événement importé, commencé et absent du flux voit sa fin ramenée à maintenant dans les 5 minutes (avant son début, un absent n'est toujours pas touché ; s'il revient dans le flux, sa fin revient). Pour fermer tout de suite : statut « Terminer » sur la fiche (les horaires d'un événement importé restent verrouillés, décision du 25/11). **⚠️ À VÉRIFIER avant le 18/12 (Spartiates)** : que Flaix garde un événement EN COURS dans son flux — sinon la commande se fermerait au coup d'envoi. Essai : un événement sur le lieu de test qui commence dans quelques minutes, puis lire le flux après le début. Règle dans ADR-0018 (complément du 06/12).
>
> **🟡 REWARDS — ÉTAPE 2 CONSTRUITE (1.7.145, 06/12)** : paliers et produits dans la console (« Rewards » → « Les paliers », bouton « Partir des paliers types ») ; dans l'app, frise, cartes des paliers, « Utiliser » → écran « Ta récompense » (QR code qui change toutes les 30 s, code de secours à 6 caractères, 15 minutes) ; l'opératrice scanne avec l'appareil photo de son téléphone → page `/r` de l'app opérateur → **Remettre** (débite, une fois) ou **Refuser** (rend). **Un lieu sans palier ne propose rien à prendre** : le club doit enregistrer ses paliers. Serveur en ligne (`a11abf6`, CI verte, `/health` vérifié) ; **mise à jour à distance publiée le 06/12 avec l'accord de Rémi** (1.1.6 `a4e112f9`, 1.1.5 `038b5ec4`, `1.1.4 · ios` `69160f2c`, `1.1.3 · android` `2e352ded`) ; aucune build (QR code en JavaScript pur). Compte rendu `brain/taches/2026-12-06-rewards-etape-2-paliers.md`.
>
> **🟡 REWARDS (05/12) — ÉTAPE 1 CONSTRUITE (1.7.143)** — le 06/12, Rémi avait coché l'ANCIENNE case « fidélité » de « Mon lieu » (phase 20) : rien ne s'ouvrait. Depuis 1.7.144, cette case et la carte Branding ont disparu, et « Rewards » est en tête de Configuration : **le programme s'ouvre là, bouton « Ouvrir le programme »**. Le 06/12 : les Spartiates ont ouvert le leur (vu dans l'app). **Décision du 06/12 : les Éclairs SE DÉPENSENT** (paliers, produits au choix, frise ; « Utiliser » met de côté, « Remettre » débite) — le chemin sans dépense est abandonné (ADR-0021, point 4 bis). Rémi veut un design inspiré du programme Kingdom de Burger King (icônes sans fond rond, flottantes ; l'avatar garde son rond) : étude et proposition de seuils dans `brain/rewards/ETUDE_ECONOMIQUE_KINGDOM.md` (Kingdom rend ≈ 10–12 % au prix public ; notre chemin d'exemple 6 %). — Éclairs sur le total TTC que Flaix remonte déjà, crédités chaque minute quand l'opérateur Flaix marque la commande « remise » (une fois par commande ; repris si la remise est défaite) ; **un plan par lieu**, réglé par le club dans la console (« Rewards » : nom, barème, Ouvrir / Fermer) ; dans l'app, pastille « ⚡ Éclairs » sur l'écran du lieu et éclair à côté de l'avatar. **Rien n'est visible tant qu'aucun club n'a ouvert son programme.** Serveur en ligne (`13850cd`) ; **mise à jour à distance publiée le 05/12** (1.1.6 `82bbdad0`, 1.1.5 `cee5dfef`, `1.1.4 · ios` `ae655536`, `1.1.3 · android` `7e067275`) ; aucune build. Étape 2 construite le 06/12 (1.7.145, ci-dessus). Le Dôme ne gagnera rien tant que BUG-2026-085 n'est pas corrigé chez Flaix. `brain/rewards/AUDIT_PHASE_0.md`, ADR-0021, compte rendu `brain/taches/2026-12-05-rewards-etape-1-eclairs.md`. Les demandes à Flaix (`MESSAGE_FLAIX.md`) sont pour la V2 : **ne pas les envoyer**.
>
> **🟢 INCIDENT DU DÔME (04/12 soir → 05/12 13:29) — RÉSOLU LE 07/12 : LA CLÉ API FLAIX DE BREAKEAT N'AVAIT PAS ACCÈS AUX BOUTIQUES DU DÔME ET DU PALAIS DES SPORTS (accès ouvert chez Flaix ; rien changé dans BreakEat).** Historique ci-dessous. Compte rendu complet, chronologie heure par heure et pistes écartées : `brain/taches/2026-12-05-incident-commandes-flaix-dome.md` (BUG-2026-085).
>
> **Ce qui s'est passé, en bref :**
> - **04/12, 18:50 → 20:09 (Paris)** : des clients commandent chez Flaix depuis l'app, paient, Flaix confirme… et rien dans « Mes commandes » (journal : « 0 commande(s) lue(s) »). 1.7.121 (session gardée au stade) n'était donc pas la seule cause. Aucun journal ne permettait de conclure : **1.7.133 → 1.7.139 n'ont ajouté QUE des journaux** (aucune règle changée, aucune donnée personnelle en clair — empreinte d'e-mail, noms des champs, forme du jeton).
> - **05/12, 02:42** : essai à l'Aréna d'Aix (`/o/saez`) sans paiement → n° 1011 suivie en 5 s, puis 1012. **Piste du paiement (Rémi) écartée.** Les « 11 écartées » par notre lecture : des commandes de juin sans jeton, sans rapport.
> - **05/12, 03:00** : Rémi isole le problème : **Aix remonte, le Dôme (`/o/plk`) jamais.**
> - **05/12, 12:34** : commande réelle Stripe au Dôme (hotmail) : e-mail transmis, même empreinte au suivi, Flaix rend 50 commandes sans celle-ci. Rémi : Aix marche aussi avec Stripe → **piste du retour de Stripe (moi) écartée.**
> - **05/12, 13:08** : compte Gmail neuf au Dôme : lien complet (« champs remplis : prénom, nom, e-mail, téléphone »), paiement confirmé par Flaix, rien dans l'app. Rémi vérifie le back-office Flaix : **la commande y est sous le même e-mail.** Le développeur Flaix affirme que l'API couvre toutes les commandes.
> - **05/12, 13:29** : « Liste Flaix lue » (1.7.139, date brute) : Flaix ne rend pour cet e-mail que **n° 1004, « 2026-12-05T11:26:00+01:00 », Annulée, Le Mans FC vs Strasbourg**. Date bien formée → **piste de la date mal lue (moi) écartée. PREUVE : `POST /api/public/clients/commandes` ne rend pas la commande du Dôme.**
> - **05/12, après-midi** : Rémi envoie au développeur Flaix la question : pourquoi la boutique `/o/plk` manque-t-elle à l'API (autre organisateur ou compte que celui de notre clé ? filtre de statut, de paiement ou de boutique ? e-mail rangé dans un autre champ ?).
>
> **Pendant ce temps** : les clients du Dôme ne voient pas leur commande dans BreakEat (pas de suivi, de « prête », de Live Activity, ni de note). **Aucune commande perdue** : elles sont chez Flaix, payées, confirmées au client, servies au comptoir.
>
> **À FAIRE quand Flaix répond** : (1) Rémi commande au Dôme et ouvre « Mes commandes » ; dans Railway (Deploy), « Liste Flaix lue » doit citer le Dôme dans « lieux » et la commande dans « premières », puis « Commande Flaix suivie : n° … » ; (2) passer « Liste Flaix lue » en `debug` ; (3) trancher avec Rémi les trois correctifs de Codex en attente (« Flaix indisponible » au lieu de « Aucune commande » ; contourner le cache au premier suivi ; reprise différée au-delà des 17 s) — `brain/audits/DIAGNOSTIC_COMMANDE_FLAIX_ABSENTE_2026-12-04.md`.
> **⚠️ FICHIERS PERSONNELS NON SUIVIS ET `eas update` (15/12)** : `requireCommit` (eas.json) fait refuser la publication dès qu'un fichier non suivi traîne à la racine (`Bracket Game/`, zip, vidéo de Rémi). Si le code SUIVI est propre et poussé (`git status` sans ligne autre que `??`), publier avec `EAS_NO_VCS=1` pour la commande seulement (1.7.167) — sans déplacer ni toucher aux fichiers de Rémi.
>
> **⚠️ NE RIEN MODIFIER DANS LE DÉPÔT PENDANT UNE PUBLICATION `eas update` (07/12)** : EAS refuse un dossier « modifié » à CHAQUE publication. Le 07/12, des fichiers du serveur créés pendant la publication de la 1.7.154 ont fait refuser les trois dernières (1.1.5, 1.1.4, 1.1.3) ; seule la 1.1.6 était partie. Republiées après `git stash -u`. Lire la sortie : « Published! » ×4, sinon republier les canaux manquants.
>
> **Leçon** : un essai réussi dans une boutique Flaix ne prouve rien pour une autre. Au prochain lieu Flaix branché : un essai DANS ce lieu, et lire « Liste Flaix lue ».
>
> **🔐 CLÉ API FLAIX À REMPLACER (05/12)** : un extrait de réponse Flaix transmis à Codex contenait la clé `X-Api-Key`, un e-mail et des jetons de suivi/reçu (non recopiés dans le dépôt — vérifié). Demander au développeur Flaix une NOUVELLE clé, la mettre dans Railway (variable de la clé des commandes Flaix), redéployer, vérifier qu'une commande remonte ; puis faire révoquer l'ancienne. Procédure : `brain/SECURITE.md` → « Si un secret fuit ». INC-2026-005.
>
> **1.7.142 (05/12, après-midi)** : un client connecté voit **ses initiales** en haut de l'accueil (rond blanc, lettres orange) et au profil (rond orange, deux lettres), au lieu d'une silhouette vide qui faisait croire qu'il n'était pas connecté. Choix de Rémi : les initiales d'office ; **la photo perso plus tard, avec la build 1.1.7** (sélecteur de photos natif, usage `avatar` au dépôt R2, colonne `users.avatar_url` — le plan est dans le CHANGELOG 1.7.142). Testé (app 335/335), vu à l'aperçu web. **Publiée le 05/12** (accord de Rémi, `dabe622`) : 1.1.6 `082792ca`, 1.1.5 `5a0618d6`, `1.1.4 · ios` `8ff0135f`, `1.1.3 · android` `c14f474c`.
>
> **MISE À JOUR À DISTANCE 1.7.141 PUBLIÉE (05/12, ~14:00, accord de Rémi)** — 1.7.140 (« Récupérées » en un seul fil) et 1.7.141 (affiche de la tuile) : 1.1.6 `4204bf4f` (all), 1.1.5 `4b046642` (all), 1.1.4 `7d4ebb31` (ios), 1.1.3 `6187ed73` (android). Aucun match en cours, CI verte (`63a3ac6`).
>
> **1.7.141 (05/12, après-midi)** : écran du lieu — l'affiche de l'événement reprend toute la tuile du calendrier (120 points) ; seule l'image de la carte « Commander » reste petite (44 points), comme Rémi l'avait demandé le 04/12 (1.7.124 avait réduit les deux). Vu à l'aperçu web avec les vraies affiches du Dôme. Publiée (ci-dessus).
>
> **1.7.140 (05/12, après-midi)** : dans « Mes commandes », l'onglet « Récupérées » est **un seul fil par date de commande**, la plus récente en tête — récupérées, annulées et restituées mêlées (Rémi : « que les commandes se suivent, qu'elles soient annulées ou validées »). Plus de section « Annulées » en bas. « En cours » inchangé, nom de l'onglet inchangé. Testé (app 328/328), vu à l'aperçu web. Publiée le 05/12 avec 1.7.141 (ci-dessus).
>
> **1.7.135** : `/webhooks/*` exclu du préfixe par un joker nommé (`webhooks/*path`) — l'avertissement « Unsupported route path » ne sort plus ; test qui prouve que Stripe et Flaix restent à la racine.
>
> **MISE À JOUR À DISTANCE 1.7.133 PUBLIÉE (05/12, accord de Rémi)** — calendrier par deux mois (flèche « Voir les mois suivants »), sac kraft : 1.1.6 `b0cb28f9` (all), 1.1.5 `d0ff673f` (all), 1.1.4 `377f4b45` (ios), 1.1.3 `14be4327` (android). Aucun match en cours, CI verte, `/health` = `5952705`.
>
> **1.7.132 (04/12, soir — Rémi absent, « continue sans moi, pousse, mets tout à jour »)** : « Note ta commande » dit le LIEU (« chez Le Dôme de Marseille ») ; les avis disent lieu ET buvette (console du club, back-office) ; le calendrier d'un lieu se construit par deux mois, la suite au défilement ; un sac kraft flottant quand aucune commande n'est en cours. Serveur et app testés (intégration comprise), vus à l'aperçu web. Le détail : CHANGELOG.
>
> **BUILD 1.1.6 LANCÉE (04/12, accord de Rémi)** : `version` 1.1.6 (`f9725e5`). **iOS build 50 FINIE** (EAS `594175db`) : le Swift de la Live Activity compile. **Envoi à TestFlight demandé par Rémi** : `eas submit` **TERMINÉ** côté EAS (envoi `4bc06382`, FINISHED) — Apple traite la build quelques minutes, puis elle paraît dans App Store Connect → TestFlight. **Android code 10 FINIE** (EAS `8e61146a`, `.aab` sur la page de la build dans expo.dev) ; l'`.aab` se dépose À LA MAIN dans la Play Console (pas de compte de service). Envoi en revue (Apple, Google) : à décider par Rémi.
> **MISES À JOUR À DISTANCE : QUATRE PUBLICATIONS désormais** (depuis `version` 1.1.6) : défaut = 1.1.6 (`all`) ; `VERSION_VISEE=1.1.5` (`all`) ; `1.1.4` (`ios`) ; `1.1.3` (`android`). Oublier la 1.1.5 laisserait TOUS les téléphones du public sans la mise à jour.
>
> **DÉCOMPTE FLAIX — LA REMARQUE DE RÉMI (04/12)** : « l'heure estimée ne bouge plus chez Flaix même avec du retard : le logiciel est fait pour que chaque créneau soit respecté ». Si c'est la règle de Flaix, l'heure `retraitPrevu` est une PROMESSE tenue, et un décompte vers elle serait crédible — changement serveur seul (`etat-widget-flaix.ts` : `slotStartAt` = `retraitPrevu`), visible sur toutes les builds. **Pas fait** : c'est revenir sur la règle « créneaux Flaix : ne jamais les afficher » (CLAUDE.md § 4) — à trancher par Rémi. Points à vérifier avant : une commande « au plus vite » a-t-elle un `retraitPrevu` ? que montrer quand le créneau passe et que la commande n'est pas prête (le widget repasse sur « Retrait prévu à … ») ? La demande d'un `estimated_ready_at` vivant au développeur Flaix reste utile pour les commandes « au plus vite ».
>
> **BUILD 1.1.6 — CE QU'ELLE CONTIENDRA (04/12, 1.7.131)** : sur l'écran verrouillé, le **fil des étapes** du ticket (reçu → flamme → coche, mot à droite : « Envoyée », « En préparation », « Prête ! »), le **logo posé sans fond**, « **12:30 min** » / « avant retrait » ; dans la Dynamic Island, « **Envoyée** » au lieu de « Reçue », « min restantes » ; l'accent **jaune** d'une commande envoyée. Maquette validée par Rémi. **Swift jamais compilé ici** (pas de Mac) : une erreur ferait échouer la build EAS. Avant la build : monter `version` à 1.1.6 dans `app.config.js`, accord de Rémi. Non fait.
>
> **DÉCOMPTE D'UNE COMMANDE FLAIX : AUCUN (question de Rémi, 04/12)** : la Live Activity d'une commande Flaix n'a ni minuteur ni heure (`etat-widget-flaix.ts`, `estimatedReadyAt: null`). Flaix donne `retraitPrevu` (FIGÉ à la commande) et `retraitAffiche` (« 16:11 », plus frais, mais rien ne dit qu'il suit la file). Un vrai décompte demande à Flaix un `estimatedReadyAt` vivant (déjà au cahier des charges du flux des commandes). Les décomptes ne concernent aujourd'hui que les commandes BreakEat.
>
> **« REÇUE » → « ENVOYÉE » DANS LA LIVE ACTIVITY (04/12) — 1.7.130, PUBLIÉE (1.1.5 `bd45dcbb`, `1.1.4 · ios` `0cf69496`, `1.1.3 · android` `93c9f06c`)** : la phrase longue (« Commande envoyée ») vient du serveur, en ligne (`d3ee3fe`) ; la phrase de départ et l'écran de suivi sont publiés ; vu par Rémi sur iPhone ; le mot court de la Dynamic Island (« Envoyée ») et l'accent **jaune** d'une commande envoyée sont dans le Swift : **build 1.1.6** (monter `version`, accord de Rémi). D'ici là, la Dynamic Island dit encore « Reçue ».
>
> **TICKET : LES TROIS ÉTAPES (04/12) — 1.7.129, PUBLIÉE (1.1.5 `d1d2877a`, `1.1.4 · ios` `2631d007`, `1.1.3 · android` `6fd71a56`)** : proposition D choisie par Rémi (« le fil dit tout ») — reçu → flamme → coche sous « Retrait à … » et le prix, mot à droite ; « Reçue » devient « Envoyée » sur le ticket. **À voir sur iPhone.** **Piège** : vérifier la largeur à 375 pt — à 22 pt de rond, le mot passait sous le fil.
>
> **REÇU FLAIX → « MES COMMANDES » (04/12) — 1.7.128, PUBLIÉE (1.1.5 `9d190562`, `1.1.4 · ios` `932df221`, `1.1.3 · android` `9d7c7c6e`)** : la 1.7.127 ne marchait pas sur iPhone (essai de Rémi). La page Flaix parle à `window.parent` (`order_created` au reçu, `closed` sur « Fermer ») ; l'app relaie désormais ces messages par un script injecté. Reçu → « Mes commandes » 4 s après ; « Fermer » → tout de suite. **Piège** : un signal d'une page web intégrée ne sort pas de la WebView sans `window.ReactNativeWebView.postMessage` — lire la page avant de supposer ce que fait un bouton (BUG-2026-084).
>
> **COMMANDE FLAIX → « MES COMMANDES » (04/12) — 1.7.127, PUBLIÉE (1.1.5 `67c19e41`, `1.1.4 · ios` `d2fe7349`, `1.1.3 · android` `e6c338bc`)** : la commande payée reconnue (message, adresse ou liste relue), l'app pousse « Mes commandes » par-dessus la page Flaix, une fois. **Piège** : ne pas REMPLACER la page par « Mes commandes » — c'est elle qui relance le suivi et démarre la Live Activity au retour dans l'app ; et ne jamais renvoyer quand la liste de départ n'a pas pu être lue (le client qui recommande serait interrompu). Web inchangé (iframe).

> **NOTE DU 04/12/2026 — la journée en une minute (1.7.121 → 1.7.126).** Compte rendu complet : [`brain/taches/2026-12-04-notifications-session-reseau-stade.md`](brain/taches/2026-12-04-notifications-session-reseau-stade.md).
> - Serveur en ligne au commit `b1050fe` (CI verte) ; app publiée en 1.7.126 sur les trois versions.
> - Six rapports Codex, tous répondus dans `brain/audits/` ; le dernier (test réseau de stade) ne trouve aucun défaut : la commande est **récupérable après reconnexion**, pas « toujours transparente ».
> - **À faire par Rémi sur téléphone** : un seul `POST /push-tokens` 200 par compte (Railway) ; « Note ta commande » reçue ; numéro du talon lisible ; le Dôme sans novembre ; app ouverte 20 min puis données coupées avant « Commander » → « Connexion instable », session gardée, puis la bonne page Flaix après reconnexion.
> - **Reste ouvert, côté Flaix** : sans webhook de création de commande, le serveur n'apprend une commande Flaix que quand l'app relit la liste (BUG-2026-039).
> - Tous les documents passés le 04/12 (TESTING_STRATEGY, ARCHITECTURE, AGENTS, DEPLOIEMENT, DOMAIN_MODEL, CARTE_DU_CODE, ENGINEERING_MANUAL, SOMMAIRE, Word des phases).

> **RÉSEAU DE STADE (04/12) — 1.7.126** : une panne pendant le renouvellement de session ne déconnecte plus (app : panne ≠ refus ; serveur : 60 s de grâce au jeton de renouvellement, ADR-0020). Serveur en ligne (`b1050fe`) ; app publiée (1.1.5 `98450561`, `1.1.4 · ios` `3f99b27a`, `1.1.3 · android` `ad1f815b`). **Piège** : ne jamais traiter une absence de réponse comme un refus d'authentification.
>
> **ÉCRAN DU LIEU (04/12) — 1.7.124 PUBLIÉE** (1.1.5 `e8465676`, `1.1.4 · ios` `c81f9e25`, `1.1.3 · android` `18f99698`) : mois passés masqués, affiche à la taille d'un blason. **1.7.125 PUBLIÉE** (1.1.5 `d776c906`, `1.1.4 · ios` `a19cb429`, `1.1.3 · android` `a8e3d704`) : un renouvellement de session n'est plus compté comme connexion (réaudit Codex). **Piège** : l'effet de connexion d'`App.expo.tsx` suit le COMPTE (`user.id`), jamais le jeton d'accès, qui change toutes les 15 min.
>
> **🟠 NOTIFICATIONS DU 04/12 — CORRIGÉ ET PUBLIÉ EN 1.7.122 PUIS 1.7.123 (1.1.5 `5bd9fa00`, `1.1.4 · ios` `494b121b`, `1.1.3 · android` `eff7f057`) ; 1.7.122 (04/12, 1.1.5 `5ece6acc`, `1.1.4 · ios` `1a71ddff`, `1.1.3 · android` `4a2fa30a`).**
> « Aucun appareil inscrit » pour la commande Flaix 1003, rafale de `POST /push-tokens`
> en 401 : sur iOS, chaque demande de jeton réveille l'écouteur de renouvellement, qui
> relançait l'enregistrement (boucle) ; et « déjà inscrit » ne regardait pas le compte
> (BUG-2026-080). Même version : numéro du talon lisible (BUG-2026-081). **Piège** :
> `addPushTokenListener` n'est PAS un signal de changement sur iOS — ne jamais y
> relancer une demande de jeton sans comparer le jeton d'appareil. **À vérifier sur
> iPhone** : un seul `POST /push-tokens` 200 par ouverture et par
> compte, puis « Note ta commande » reçue. Détail : [`PROGRESS.md`](PROGRESS.md).

> **🟠 INCIDENT DU 03/12/2026 (Dôme de Marseille) — CAUSE TROUVÉE, CORRIGÉ EN 1.7.121 (04/12), À VÉRIFIER AU PROCHAIN MATCH.**
> **Cause** : jeton d'accès expiré (15 min) au toucher de « Commander » → le garde facultatif
> laissait passer le client en anonyme → lien Flaix sans e-mail → « 0 commande ». Corrigé :
> un jeton présent mais refusé rend 401 et l'app renouvelle sa session (BUG-2026-079).
> Historique du diagnostic :
> Rémi : lorsqu'un client commandait, **rien ne remontait dans l'app** (ni la
> commande, ni ses étapes) **et aucune notification**. Constaté le 04/12 :
> serveur sain, au commit `bb5f759` (inchangé depuis le 01/12 au soir) ;
> 1.7.117 → 1.7.120 ne touchent que l'app et pas le suivi des commandes ; le
> lien Flaix nu de la liste (1.7.112) et de la fiche (1.7.116) n'est PAS ouvert
> par l'app (la commande passe par `GET :id/evenements/:eventId/commande`,
> personnalisée). **Prochaine étape : journaux Railway (Deploy) du 03/12 au
> soir** — FAIT : à 20:27, Flaix répond **0 commande** pour l'e-mail du client
> (« commande pas (encore) dans la liste Flaix du client »). **Piste de Rémi :
> les comptes Google** (son compte Apple fonctionne). Autre piste : le lien du
> Dôme sans étiquettes `[#mail]`. Vérifications et correction prête :
> **[`PROGRESS.md`](PROGRESS.md), priorité 1.** Résumé du projet : [`PROJECT.md`](PROJECT.md).

> **NOTE DU 01/12/2026 — la journée en une minute (1.7.107 → 1.7.116).**
> - **Images** : Cloudflare R2 en service, domaine `breakeat-media.com`
>   (acheté chez Cloudflare ; `breakeatapp.com` reste chez Wix). `/ready` →
>   `stockageImages` dit si l'écriture et la lecture publique marchent
>   (1.7.107-1.7.110). Blasons Wikimedia servis en miniature (1.7.113).
> - **Affluence** (audits Codex) : la liste de l'accueil puis la fiche d'un
>   lieu sont préparées une fois pour tout un stade (1.7.111, 1.7.112,
>   1.7.116) ; l'app affiche sa copie locale, prépare le lieu au toucher,
>   décale ses requêtes secondaires (1.7.112, 1.7.113). **Le lien de commande
>   Flaix n'a pas changé** (personnalisé au moment de commander).
> - **Calendrier** : blasons sans rond, carte du match sous sa rangée (1.7.109).
> - **Back-office** : blasons filtrés par sport et niveau (1.7.114) ; tableau
>   de bord avec les ventes de l'ancienne plateforme (1.7.115, variables
>   Railway `HISTORIQUE_*`).
> - **App publiée** jusqu'à 1.7.120 sur les trois canaux.
> - **En attente de Rémi** : empreintes des mots de passe de l'ancienne
>   plateforme (rappel ci-dessous) ; blasons lourds de Chamonix et Bordeaux à
>   redéposer ; préproduction
>   pour un vrai banc.
> - **Piège du jour** : ne pas partager les conteneurs Docker d'intégration
>   (`be-int-pg`) avec un autre agent — le banc de Codex y a laissé des
>   lignes et 5 tests Flaix ont échoué sans raison de code. Base neuve avant
>   de conclure.


> **NOTE DU 21/11/2026 — à lire avant le reste.**
> - **Qui travaille sur le dépôt (Rémi, 21/11, soir)** : désormais **la
>   session locale seule**, sur le nouveau poste (`C:\dev\breakeat-admin`).
>   La session cloud ne pousse plus rien. La branche
>   `origin/claude/sharp-shannon-4ljkff` est fusionnée (PR #5 et #6), il n'y
>   reste rien à reprendre.
> - **Nouveau poste de Rémi** (16 Go de mémoire, Ryzen 7 ; l'ancien est hors
>   service, son disque est lisible en USB). Le dernier commit poussé depuis
>   l'ancien poste date du **17/11 (`6f601c6`)**. Tout ce qui suit, le 21/11,
>   vient de la session cloud (1.7.42, 1.7.43, documentation).
>   **Ancien disque vérifié le 21/11** (`D:\Users\notta\OneDrive\Bureau\Break Eat APP`,
>   en lecture seule) : `HEAD` = `6f601c6`, **aucun commit non poussé, rien
>   de remis de côté**. Mais **trois fichiers jamais commités** :
>   1. `brain/audits/REVERIFICATION_CORRECTIONS_2026-11-17.md` — une
>      **revérification Codex** des corrections du 17/11 (verdict : 6 et 7
>      bons, 1 à 4 améliorés mais avec des courses restantes ; P1 verrou du
>      gel du panier non contrôlé, P2 libération après abandon non atomique,
>      P2 webhook Flaix « en cours » sans bail, P2 fermeture concurrente d'une
>      buvette). **Recopiée dans `brain/audits/` le 21/11** ; sa réponse reste
>      à écrire.
>   2. et 3. un **début de correction de P1 et du premier P2**, NON commité,
>      sans test : `cart.service.ts` (`figerEtEngager` vérifie son verrou et
>      renvoie un conflit) et `paiements-abandonnes.service.ts` (bascule,
>      place, stock et marques dans une transaction). Les fichiers de `main`
>      n'ont pas bougé depuis `6f601c6` : le correctif s'applique tel quel.
>      **⏸️ EN ATTENTE (Rémi, 21/11) : le paiement passera par Flaix.** Cette
>      correction ne vaut que pour le paiement BreakEat (Stripe) ; elle redevient
>      nécessaire si Stripe repasse un jour en production. **Ne pas effacer
>      l'ancien disque** tant qu'elle n'est ni reprise ni abandonnée.
> - **Nouveau poste — fichiers hors Git (21/11)** : `backend\.env` et
>   `apps\mobile\.env` recopiés de l'ancien disque vers `C:\dev\breakeat-admin`
>   (pas de `.env` à la racine : il n'existait pas).
>   ✅ **Le compte de service Google Play — RÉGLÉ le 21/11 : il n'a jamais
>   existé.** La Play Console (Utilisateurs et autorisations, capture de Rémi
>   du 21/11) ne compte que deux utilisateurs, et aucune adresse
>   `…iam.gserviceaccount.com`. Rien non plus sur l'ancien disque (recherche
>   par contenu dans tout `D:\Users`). **Les builds Android se déposent donc
>   À LA MAIN** : télécharger l'`.aab` depuis EAS, puis Play Console →
>   Tester et publier → la piste → Créer une version → importer l'`.aab`.
>   `eas submit --platform android` échouera tant que la clé n'existe pas
>   (`eas.json` la cite quand même). La créer plus tard reste possible
>   (Google Cloud → compte de service → clé JSON, puis l'inviter dans la Play
>   Console) : ce n'est pas nécessaire.
>   Sur l'ancien disque, dans Téléchargements, deux autres clés de compte de
>   service sans rapport avec Google Play :
>   - `firebase-adminsdk-fbsvc@break-eat-app-spe-2d709` (fichier
>     `…-b1ee40cc95.json`, du 01/06) : une ANCIENNE clé d'administration du
>     projet Firebase **`break-eat-app-spe-2d709` (n° 1090499367641)**, le
>     projet de Rémi. Ne pas la recopier ; elle peut être supprimée dans
>     Google Cloud (une NOUVELLE clé du même projet sert désormais, voir
>     ci-dessous).
>   - **Notifications Android — remises en place le 21/11 (BUG-2026-042)** :
>     la build Android publiée ne contenait AUCUNE configuration Firebase (lu
>     dans l'`.aab`). Rémi a ajouté `com.shapper.breakeat` au projet
>     `break-eat-app-spe-2d709` (qui ne connaissait que l'ancienne
>     `com.breakeat.app`), posé le nouveau `google-services.json` sur Expo
>     (variable fichier `GOOGLE_SERVICES_JSON`, projet `break-eat`, preview +
>     production) et une **nouvelle clé FCM V1** de ce projet (Expo →
>     Credentials → Android, importée le 21/11 à 22h57). **Build Android
>     1.1.3 (code 8) faite le 21/11 (EAS `e2619785`)**, version gardée en
>     1.1.3 (ADR-0005, exception), Firebase contrôlé dans l'`.aab`. **Ordre de
>     Rémi (21/11, ~23h30) : directement en PRODUCTION, sans essai préalable**
>     (essai prévu le 22/11 au matin). Envoyée pour examen, déploiement
>     progressif conseillé (20 %). Publication gérée : Rémi cliquera
>     « Publier les modifications » après validation de Google. Le projet Google `482274786646`
>     ne sert qu'aux identifiants de connexion Google (`eas.json`).
>   - `flaix-wallet@rapid-access-494820-f8` : une clé Google (vraisemblablement
>     Google Wallet) côté **Flaix**. BreakEat ne s'en sert pas. C'est au
>     développeur Flaix de dire s'il l'utilise ; ne pas la recopier.
>   **Tranché par Rémi le 21/11 : on garde l'accès** du compte de l'éditeur
>   précédent (Synertic, `syn_android@…`) à la Play Console, actif et sans
>   limite de durée. Ne pas le reproposer. `brain/livrables/stores/fiche-stores.md` est ignoré
>   par Git depuis `c967dbd` : il ne doit jamais être publié.
> - **À FAIRE AVANT LE 1er FÉVRIER 2027 — Google Play : déclarer le statut
>   de professionnel** (notification de la Play Console du 05/11 ; obligation
>   européenne pour les vendeurs). Sans déclaration, l'app risque d'être
>   retirée de l'Union européenne. Play Console → Paramètres → Profil de
>   développeur.
> - 🔴 **24/11 — LA 1.1.3 PLANTE AU LANCEMENT SOUS iOS 27 (BUG-2026-049)**.
>   iOS 27 tue une app compilée avec son SDK si elle n'adopte pas le cycle de
>   vie par scenes. Touchés : les iPhone sous iOS 27 passés en 1.1.3. Pas
>   touchés : les iPhone restés en 1.0.10 (ils commandent par le lien Flaix,
>   constaté par Rémi), Android. Correctif `enableSceneSupport` en **1.1.4**
>   (`04ee098`), build iOS lancée le 24/11 vers 13 h
>   (`3a5cdade-6203-4345-9bf6-8e95a0c64a57`) : **build 47 finie et envoyée à
>   App Store Connect** (manifeste de scenes relu dans l'Info.plist de l'.ipa).
>   **Testée par Rémi sur son iPhone iOS 27 le 24/11 : elle s'ouvre.**
>   **Soumise à Apple le 24/11 (publication manuelle), validation accélérée
>   demandée.** Reste : validation, puis clic « Publier cette version ».
>   Suite : TestFlight → test de
>   Rémi sur son iPhone iOS 27 → soumission avec validation accélérée →
>   publication par Rémi. **Ne pas inciter à mettre à jour avant la 1.1.4.**
>   « Retirer de la vente » proposé à Rémi en attendant (à sa décision).
>   La 1.1.4 Android suivra (même version, ADR-0005) ; les mises à jour à
>   distance devront viser la 1.1.3 ET la 1.1.4 tant que les deux coexistent.
> - **1.7.66 + 1.7.67 publiées le 26/11** (`6143900`) : `1.1.4 · ios`
>   (`e36d2800`), `1.1.3 · android` (`f12a7dad`) — ticket Flaix (image du
>   lieu, numéro vert), notifications (état vrai, badge, cloche).
> - **1.7.70 (26/11) — CATÉGORIE ANDROID « COMMANDES »** : importance haute
>   (son, bannière) pour « prête », « Note ta commande », produit manquant.
>   Le serveur ne la vise que pour les téléphones qui l'ont déclarée
>   (`push_tokens.canal_commandes`). **Publiée le 26/11** (`fd44c66`) :
>   défaut 1.1.5 (`887477b3`), `1.1.4 · ios` (`779ae468`), `1.1.3 · android`
>   (`f4aada48`). Reste : vérifier le son sur un Android.
> - **1.7.71 (26/11) — « MES COMMANDES » TRIÉES PAR DATE** (BUG-2026-058) :
>   BreakEat et Flaix mêlées. **Publiée le 26/11** (`a3fe555`) : défaut 1.1.5
>   (`dd42a755`), `1.1.4 · ios` (`5114a4d0`), `1.1.3 · android` (`8bc56f7a`).
> - **1.7.73 (27/11) — UNE COMMANDE FLAIX S'OUVRE DANS BREAKEAT** : le ticket
>   Flaix et « Suivre ma commande » ouvrent l'écran `SuiviFlaix` (étapes,
>   détail, « Signaler un problème » vers contact@breakeatapp.com, « Voir le
>   reçu » chez Flaix). **Publiée le 27/11** (`bc3fc3a`) : défaut 1.1.5
>   (`4903b38a`), `1.1.4 · ios` (`73234fbf`), `1.1.3 · android` (`e23c7fa1`).
> - **1.7.81 (28/11) — CRÉER UN ÉVÉNEMENT EN UNE FOIS** : le lien Flaix,
>   l'adversaire, le blason et l'affiche se saisissent dans « Créer un
>   événement » (facultatifs, contrôlés comme la fiche). Serveur et Vercel.
>   La même chose pour la création d'un club : **1.7.82**.
> - **1.7.89 (29/11) — « MOT DE PASSE OUBLIÉ » DANS LES CONSOLES** : lien
>   sous le mot de passe du dashboard et du back-office →
>   `/mot-de-passe-oublie` (code par e-mail, le parcours serveur de l'app).
>   Vercel seulement. Même compte partout. Pas encore dans la console
>   opérateur.
> - **1.7.88 (29/11) — AUDIT CODEX (charge, connectivité, sécurité)** :
>   un démarrage raté (base injoignable) arrête désormais le serveur en
>   code 1 au lieu de le laisser vivant sans écouter (BUG-2026-060) ;
>   Next.js 15.5.29 ; `effect` corrigé. Serveur et Vercel seulement.
>   Détail :
>   `brain/audits/REPONSE_AUDIT_CODEX_CHARGE_CONNECTIVITE_SECURITE_2026-11-29.md`.
> - **1.7.114 (01/12) — BLASONS PAR SPORT ET NIVEAU** (back-office) : filtres
>   sport → niveau, recherche ; Ligue 3 et Division 1/2 (hockey) reconnues.
> - **1.7.120 (01/12) — FAVORIS PAR COMPTE** (décision de Rémi, « par compte
>   e-mail ») : chaque compte a ses favoris sur le téléphone, gardés après la
>   déconnexion ; l'ancienne liste va au compte qui utilise le téléphone.
>   **App publiée le 01/12** : 1.1.5 `cdd8bdcd`, `1.1.4 · ios` `8e906e7c`, `1.1.3 · android` `ef89adb7`.
> - **1.7.119 (01/12) — FRONTIÈRE DE COMPTE À L'ÉCRAN** (relecture Codex) :
>   changer de compte vide l'accueil et le calendrier avant l'affichage ; une
>   réponse de l'ancien compte est ignorée ; l'effacement des copies est
>   fiable. Réponse :
>   `brain/audits/REPONSE_AUDIT_RELECTURE_1_7_118_CLOISONNEMENT_COMPTES_2026-12-01.md`.
>   **App publiée le 01/12** : 1.1.5 `252c4a26`, `1.1.4 · ios` `016ef75e`, `1.1.3 · android` `92b743c9`.
> - **1.7.118 (01/12) — COPIES PAR COMPTE** (audit Codex) : les copies du
>   téléphone (liste, fiches) peuvent contenir des matchs privés de groupe :
>   rangées par compte, effacées à la déconnexion et au changement de compte.
>   Réponse : `brain/audits/REPONSE_AUDIT_CACHE_CALENDRIER_PRECHARGEMENT_1_7_117_2026-12-01.md`.
>   **App publiée le 01/12** : 1.1.5 `db45db7b`, `1.1.4 · ios` `39029eb5`, `1.1.3 · android` `ac82c7ac`.
> - **1.7.117 (01/12) — CALENDRIERS GARDÉS SUR LE TÉLÉPHONE** (retour
>   Codex) : un lieu déjà ouvert s'affiche aussitôt, même après fermeture de
>   l'app (8 lieux, 12 h) ; le lieu proche se prépare en 0,3-1,5 s. Critère
>   retenu pour les audits : mieux tenir l'affluence SANS ralentir le parcours
>   habituel. **App publiée le 01/12** : 1.1.5 `fb2de664`, `1.1.4 · ios` `051948b2`, `1.1.3 · android` `2a603f89`.
>   Règle R2 `diagnostic/` (suppression après 7 jours) **posée et active** par Rémi le 01/12.
> - **1.7.116 (01/12) — AUDIT CODEX OUVERTURE/RÉSEAU** : fiche du lieu
>   partagée comme la liste (×6 au banc), images préchargées bornées aux
>   8 prochains matchs, banc « calendrier » corrigé. Réponse :
>   `brain/audits/REPONSE_AUDIT_PERFORMANCE_OUVERTURE_RESEAU_2026-12-01.md`.
>   **App publiée le 01/12** : 1.1.5 `e8b1a4b2`, `1.1.4 · ios` `3cb7cba0`, `1.1.3 · android` `18098024`.
> - **⏰ RAPPEL POUR RÉMI** (22/12 : **Rémi a choisi de demander les empreintes** ; message type donné, transfert chiffré, jamais par la conversation ni le dépôt ; notre serveur hache en argon2 — une empreinte d'un autre algorithme se vérifie à la première connexion puis se convertit) : demander à l'ancien développeur s'il peut
>   fournir, avec les 5 741 comptes, l'EMPREINTE de chaque mot de passe et le
>   nom de l'algorithme (bcrypt, argon2…). Oui → les clients gardent leur mot
>   de passe ; non → lien par e-mail à la première connexion.
> - **1.7.115 (01/12) — TABLEAU DE BORD DEPUIS L'OUVERTURE** : les ventes de
>   l'ancienne plateforme s'ajoutent aux cases CA TTC / HT / commandes, via
>   trois variables Railway `HISTORIQUE_*` (posées par Rémi le 01/12) ; les ventes
>   BreakEat continuent de s'y ajouter.
>   **En étude** : reprendre les 5 741 comptes de l'ancienne plateforme SANS
>   que les clients refassent leur mot de passe — possible si l'ancien
>   prestataire fournit les empreintes des mots de passe et leur algorithme ;
>   fichier jamais dans le dépôt ni la conversation.
> - **1.7.113 (01/12) — ÉCRAN DU LIEU IMMÉDIAT** (« ce n'est pas direct
>   lorsque j'appuie sur le lieu », Rémi) : la fiche se prépare dès le toucher
>   et se garde 10 min ; blasons Wikimedia servis en miniature vérifiée
>   (Nice 1,5 Mo → 73 Ko) ; l'accueil attend la position. **Reste à Rémi** :
>   redéposer par la console les blasons pris sur d'autres sites et lourds
>   (Chamonix 413 Ko, Bordeaux 250 Ko). Nouveaux blasons : donner les
>   miniatures Wikimedia (250/330 px), jamais l'original. **App publiée le
>   01/12** : 1.1.5 (`4819b691`), `1.1.4 · ios` (`4d1852ca`), `1.1.3 · android` (`050a7242`).
> - **1.7.112 (01/12) — AFFLUENCE** : la liste de l'accueil partagée par tout
>   un stade (×10 au banc), sans lien personnalisé — le lien de COMMANDE est
>   inchangé (personnalisé au moment de commander) ; copie locale des lieux ;
>   démarrage décalé. **App publiée le 01/12** : 1.1.5 (`095fcabc`),
>   `1.1.4 · ios` (`dc2ef104`), `1.1.3 · android` (`f0b507bd`).
> - **1.7.111 (01/12) — ACCUEIL PLUS LÉGER** (priorité 2 de Codex) : la liste
>   des lieux sans le calendrier, recherche bornée ; débit ×2 au banc local.
>   Priorité 1 (polices) écartée pour l'instant (gain faible, à mesurer).
> - **1.7.110 (01/12) — DOMAINE D'IMAGES** : Rémi a acheté un domaine réservé aux
>   images (Cloudflare, `breakeatapp.com` étant chez Wix) et l'a relié à R2 ;
>   `STORAGE_PUBLIC_URL` mise à jour. Le contrôle se refait seul après un échec.
>   Garder `r2.dev` ouvert tant que les anciennes adresses ne sont pas basculées.
> - **1.7.109 (01/12) — CALENDRIER DE LA SAISON** : blasons sans rond ; la carte
>   du match (commander) se pose sous la rangée du match touché. **App publiée
>   le 01/12** : 1.1.5 (`394f3c9c`), `1.1.4 · ios` (`d3e9acd0`), `1.1.3 · android` (`9b6004a7`).
> - **01/12 — DÉPÔT D'IMAGES EN SERVICE** : R2 branché par Rémi ; `/ready` →
>   `stockageImages` : configuré, écriture ✓, lecture publique ✓ (11:10). Reste :
>   un premier dépôt réel depuis le dashboard (photo, logo sans fond), puis le
>   voir dans l'app. Avant un gros match : une adresse à soi à la place de
>   `…r2.dev` (débit limité par Cloudflare).
> - **1.7.108 (01/12) — 2e AUDIT CODEX + VARIABLES R2** : faux JPEG/WebP
>   refusés, plafonds d'images, sport avant ligue devinée, slug archivé intact.
>   `/ready` → `stockageImages.variablesManquantes` dit quelle variable R2
>   manque (par son nom).
> - **1.7.107 (01/12) — R2 BRANCHÉ PAR RÉMI** : le serveur éprouve le stockage
>   à chaque démarrage ; lire `/ready` → `stockageImages` (écriture et lecture
>   publique). Journal : « Stockage d’images : OK » ou « EN ÉCHEC — … ».
> - **1.7.106 (01/12) — AUDIT CODEX 1.7.99 → 1.7.105** : dépôt d'images
>   durci (droits AVANT la lecture du fichier, 30 dépôts / 10 min par compte,
>   structure de l'image vérifiée — le faux JPEG de l'audit est refusé) ; sport
>   et ligue cohérents ; blason manuel jamais écrasé ; favori jamais vide.
>   Réponse : `brain/audits/REPONSE_AUDIT_CHIRURGICAL_CLAUDE_1_7_99_A_1_7_105_2026-12-01.md`.
>   En ligne (`4d42e76`) ; **app publiée le 01/12** : 1.1.5 (`ddf3000b`),
>   `1.1.4 · ios` (`2cd4cbae`), `1.1.3 · android` (`2a9769fa`).
>   **Avant d'ouvrir le dépôt d'images** : l'essai réel sur R2 (dépôt, lecture
>   anonyme de l'adresse, type, cache) — liste dans DEPLOIEMENT.
> - **1.7.105 (01/12) — FAVORIS** : la photo d'un lieu garde sa forme dans la
>   tuile (cadre à ses proportions), au lieu d'être coupée en rond.
>   **App publiée le 01/12** (`5019d28`, 1.7.104 + 1.7.105) : défaut 1.1.5
>   (`4a92ea97`), `1.1.4 · ios` (`4f9cf994`), `1.1.3 · android` (`4c30cd17`).
> - **1.7.104 (30/11) — « À NE PAS MANQUER », PROPOSITION A** (choisie par
>   Rémi) : blasons sans rond, lieu en orange foncé, blason cassé → initiales.
>   App : publiée le 01/12 avec 1.7.105.
> - **1.7.103 (30/11) — LOGO SANS FOND** : au dépôt d'un logo, son fond uni
>   est retiré et ses marges rognées (case cochée par défaut). Ne vaut qu'une
>   fois le dépôt allumé (compartiment R2).
>   « À ne pas manquer » : proposition A choisie et faite (1.7.104). **Reste
>   ouvert** : la fenêtre de note d'Apple (« Enjoying … ? ») : possible avec
>   `expo-store-review`, module natif → **build 1.1.6** nécessaire.
> - **1.7.102 (30/11) — REVUE CODEX DE 1.7.99** : file d'appels Flaix bornée
>   (500 demandes, 5 s d'attente : au-delà « indisponible pour le moment »),
>   « EN RETARD » dit seulement au-delà d'un tour, Live Activities en échec
>   mises en pause, index. Réponse :
>   `brain/audits/REPONSE_REVUE_CODEX_CLAUDE_1_7_99_FLAIX_2026-11-30.md`.
> - **1.7.101 (30/11) — DÉPÔT D'IMAGES** (ADR-0019) : photo du lieu et logo du
>   club se déposent depuis les consoles (recadrage 16:10 pour la photo, PNG
>   pour le logo), rangés dans un compartiment S3 / Cloudflare R2.
>   **ÉTEINT** tant que Rémi n'a pas créé le compartiment et posé sur Railway
>   `STORAGE_ENDPOINT`, `STORAGE_REGION` (« auto » pour R2), `STORAGE_BUCKET`,
>   `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_PUBLIC_URL`. Puis :
>   un premier dépôt réel, journal Railway « Image déposée ». L'app ne change pas.
> - **1.7.100 (30/11) — SPORT ET LIGUE DES CLUBS** : saisis à la création
>   (back-office) et sur la fiche du club (dashboard) ; ils choisissent le
>   blason d'un adversaire au nom ambigu et écartent ceux d'un autre sport.
>   **À faire** : renseigner sport et ligue des clubs existants (Le Mans FC :
>   Football / Ligue 1 ; Rapaces, Spartiates : Hockey sur glace / Ligue Magnus).
> - **1.7.99 (30/11) — AUDIT CODEX « CAPACITÉ DE POLLING »** : Live
>   Activities toutes rattrapées au-delà de 200 actives ; « Mes commandes » :
>   une lecture par compte, cache sans vague, 50 appels simultanés au plus vers
>   Flaix ; suivi en file, « Suivi Flaix EN RETARD » au journal Railway.
>   **LIMITE À CONNAÎTRE** : une instance suit sans retard ~300 commandes Flaix
>   en préparation à la fois (~1 200 prêtes). Au-delà, rien ne se perd mais
>   « prête » arrive en retard. Pour 1 000-5 000 : **à voir avec Flaix** —
>   lecture groupée des états (le plus simple), webhook, ou débit convenu puis
>   `FLAIX_SUIVI_PAR_TOUR` (Railway). Réponse :
>   `brain/audits/REPONSE_AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md`.
>   Serveur seulement (Railway au push), pas de mise à jour de l'app.
> - **1.7.98 (30/11) — UN LOGO DANS LA PHOTO DU LIEU** : la carte « près de
>   toi » lit les proportions de la photo ; presque carrée = un logo, montré
>   entier et centré sur fond blanc (Le Mans FC). Un logo serré aux
>   proportions d'une photo (les Rapaces) ne se reconnaît pas : le mettre
>   dans « URL du logo » (Branding) et laisser la photo vide — conseil écrit
>   dans le dashboard. **App publiée le 30/11** (`f6ed21a`) : défaut 1.1.5
>   (`c54a6a4d`), `1.1.4 · ios` (`3831553d`), `1.1.3 · android` (`b55160e7`).
> - **1.7.97 (30/11) — AUDIT CHIRURGICAL CODEX** : faux « prête » rouvert
>   (le client est prévenu au vrai passage — **règle nouvelle** : « prête »
>   peut donc arriver deux fois si l'opérateur Flaix s'est trompé) ;
>   « Note ta commande » retenté 3 fois (+2 min, +10 min) au lieu d'être
>   perdu sur un échec — migration `20261130b_relance_note_reprises` ;
>   compétition bornée (n'avale plus l'adversaire) ; ticket récupéré
>   accessible à VoiceOver / TalkBack (actions « Note ta commande », « Voir le
>   reçu »). Réponse : `brain/audits/REPONSE_AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md`.
>   **Serveur en ligne** (`46f015f`, CI verte, migration appliquée). **App
>   publiée le 30/11** (`46f015f`) : défaut 1.1.5 (`dd3ff8fd`),
>   `1.1.4 · ios` (`1ea38deb`), `1.1.3 · android` (`689f040b`). Journal Railway d'un rappel raté :
>   chercher « Note ta commande » (essai n/3, ou ABANDONNÉE).
>   **À vérifier sur téléphone** : VoiceOver et TalkBack sur un ticket
>   récupéré ; un appui sur « Note ta commande » n'ouvre pas le détail.
> - **30/11 — DOCUMENTATION** : tous les documents à jour jusqu'à 1.7.96, et **`SOMMAIRE.md`** à la racine (classement + ordre de lecture). Règle (CLAUDE.md § 3) : mettre à jour TOUS les documents à chaque livraison.
> - **1.7.96 (30/11) — BLASONS ENTIERS, RAPPEL CONSOLIDÉ, AUTO-AUDIT** :
>   blasons montrés entiers (contain + marge) ; « Note ta commande » relancé
>   même si une autre étape du tour échoue ; « ouvre à null » corrigé.
>   Auto-audit pour Codex : `brain/audits/AUTO_AUDIT_CLAUDE_DEVELOPPEMENTS_2026-11-29_30.md`.
>   **App : publiée le 30/11** (`caf94b3`, 1.7.95 + 1.7.96) : défaut 1.1.5
>   (`94348a36`), `1.1.4 · ios` (`21ae241d`), `1.1.3 · android` (`c649e607`).
>   **DÉCIDÉ (Rémi, 30/11)** : pas de repli du rappel de note — pendant un
>   événement, l'opérateur Flaix marque TOUJOURS la remise. Reste ouvert : un
>   rappel de note pour les commandes BreakEat (hors Flaix).
>   **Pour diagnostiquer** un rappel absent : journal Railway, chercher
>   « Note ta commande » et « Commande Flaix n° ».
> - **1.7.95 (30/11) — FLAIX : RETOUR EN ARRIÈRE ET NOTE** : un retour en
>   arrière dans Flaix après « récupérée » est suivi ; une remise manquée est
>   retenue d'après la liste (lien « Note ta commande » et rappel) ; un rappel
>   sans appareil inscrit est tracé. **App PAS ENCORE PUBLIÉE**. À vérifier en
>   vrai : récupérée → remise en préparation → l'app suit. Les commandes
>   BreakEat n'ont pas de rappel de note (proposé).
> - **1.7.94 (30/11) — LA COMPÉTITION D'UN MATCH** : `Event.competition`
>   (migration `20261130_competition_evenements`), case « Compétition » dans
>   le dashboard (création, fiche), lue dans le nom (« … - Coupe de France »)
>   et complétée par l'import Flaix sans jamais écraser ; affichée sous
>   l'adversaire dans le calendrier de l'app. **App : publiée le 30/11**
>   (`8993c49`) : défaut 1.1.5 (`4b08d065`), `1.1.4 · ios` (`aa4f4c2b`),
>   `1.1.3 · android` (`9b68d966`).
> - **SUJET OUVERT (30/11) — LE MOT « REÇUE »** (04/12 : remplacé par « Envoyée » sur le ticket, 1.7.129, et dans la Live Activity, 1.7.130 ; la Dynamic Island suivra à la build 1.1.6 — sujet clos à cette build) : Rémi craint qu'un client lise
>   « Reçue » comme « j'ai reçu ma commande ». Mis de côté à sa demande. Où il
>   vit : ticket (`order-history.screen.tsx`, mise à jour à distance), phrase
>   longue de la Live Activity (`WIDGET_LABELS` du serveur + `etat-widget-flaix.ts`
>   + `live-activity-tracking.ts`), mot court de la Dynamic Island
>   (`BreakEatLiveActivity.swift`, `etapeCourte` : **build native**). Piste
>   proposée : « Validée » / « Commande validée ».
> - **1.7.93 (30/11) — BLASONS, HÔTE RECONNU** : « Les Rapaces de Gap » =
>   « Rapaces de Gap » (article ignoré) ; variantes « Spartiates », « Rapaces ».
>   Serveur seulement. **Rémi doit (re)coller la liste** `outils/blasons/…`
>   pour que les nouvelles variantes entrent en base.
> - **1.7.92 (30/11) — « MES COMMANDES », NOUVEAU TICKET** (validé par Rémi
>   sur la planche « Mes commandes — design final ») : talon coloré avec le
>   numéro, ligne de découpe, talon arraché une fois récupérée, liens dans le
>   ticket, date sur chaque ticket ; onglets « En cours » (par défaut) et
>   « Récupérées » (les annulées en bas). **RÈGLE D'INTERFACE CHANGÉE** :
>   « Je suis arrivé » et « Y aller » ne sont plus dans la liste (le plan
>   reste dans le suivi). **App : publiée le 30/11** (`170b140`) : défaut
>   1.1.5 (`6f7c0897`), `1.1.4 · ios` (`be2a460e`), `1.1.3 · android` (`56dbf1a0`).
> - **1.7.91 (30/11) — AUDIT DE SUIVI CODEX** : seule la dernière recherche
>   des lieux s'affiche ; reprises affinées (corps libéré, pause annulable,
>   `TypeError` seulement) ; raisons des failles ignorées dans
>   `pnpm-workspace.yaml`. **App : publiée le 30/11** (`2a92d72`) : défaut
>   1.1.5 (`4f063abd`), `1.1.4 · ios` (`68d2cc09`), `1.1.3 · android` (`9c292255`).
>   Retenu pour plus tard : filtre de proximité en SQL (banc à 500 lieux),
>   temps d'ouverture mesuré sur téléphone. Détail :
>   `brain/audits/REPONSE_AUDIT_SUIVI_CORRECTIONS_CLAUDE_PERFORMANCE_2026-11-29.md`.
> - **1.7.90 (29/11) — AUDIT CODEX, SUITE** : l'app reprend une lecture
>   perdue (GET seulement, 2 fois) ; export Android 17,3 → 7,3 Mo (polices
>   importées graisse par graisse) ; recherche des lieux proches ×5 au banc
>   (le rayon filtre avant la projection). Serveur en ligne. **App : publiée
>   le 29/11** (`203835b`) : défaut 1.1.5 (`951fc6d1`), `1.1.4 · ios`
>   (`21e2aeb7`), `1.1.3 · android` (`248f51a5`). Les polices ne touchent pas
>   au natif : pas de build.
> - **1.7.84 (29/11) — BLASONS AUTOMATIQUES** : back-office → « Blasons des
>   clubs ». Chaque club adverse est saisi une fois, et ses matchs reçoivent son
>   blason (import, création, matchs à venir). L'adversaire se lit dans le nom
>   (« Gap vs Rouen »). Serveur et Vercel : rien à publier dans l'app.
>   Le blason passe devant l'affiche (1.7.85). **Publiée le 29/11** (`71e18d8`) :
>   défaut 1.1.5 (`26fe9bce`), `1.1.4 · ios` (`71d4f577`), `1.1.3 · android` (`0b7c1f32`).
>   **La bibliothèque est VIDE au 29/11.** La liste Ligue 1 2026-2027 et Ligue
>   Magnus 2025-2026 (30 clubs, logos vérifiés) est prête à coller :
>   `outils/blasons/ligue1-2026-2027-et-ligue-magnus-2025-2026.txt` →
>   back-office → « Blasons des clubs » → « Importer une liste » (1.7.87).
> - **1.7.83 (29/11) — RÈGLE MÉTIER CHANGÉE** :
>   - la commande d'un match Flaix se ferme aussi quand Flaix la dit fermée (`commande.ouverte`, import toutes les **5 min**), et quand le club coche **« Click & Collect indisponible »** (création ou fiche du match) ;
>   - l'app dit « Click & Collect indisponible pour cet événement » ou « Commande fermée ».
>
>   **À vérifier en vrai** : fermer dans Flaix, puis regarder l'app dans les 5 minutes. **App : publiée le 29/11** (`4d81cd4`) : défaut 1.1.5 (`27187cff`), `1.1.4 · ios` (`d37416f5`), `1.1.3 · android` (`a8a0094b`).
> - **1.7.82 (28/11) — CRÉER UN CLUB EN UNE FOIS** (back-office) : le logo, la
>   photo, l'heure d'ouverture, les mots-clés, et le lien Flaix qui active le
>   calendrier et importe les matchs à la création.
> - **1.7.80 (28/11) — LIENS FLAIX COMPLÉTÉS** : `topbar=0` et les étiquettes
>   d'identité, ajoutés à chaque lien de match (import, console, remise à
>   l'app ; `completer-lien-flaix.ts`), sans écraser ce que le club a mis.
>   Serveur seul : pas de mise à jour de l'app.
> - **1.7.79 (27/11) — AVIS SUR LES STORES** : la demande système part après la
>   fermeture de la feuille de note ; « Noter BreakEat » dans le profil ouvre
>   la fiche du store. **Publiée le 27/11** (`f6e9745`) : défaut 1.1.5
>   (`aaf931d1`), `1.1.4 · ios` (`747dd181`), `1.1.3 · android` (`a0b3e1a4`). Rappel : la
>   fenêtre système ne s'affiche jamais sur TestFlight.
> - **1.7.78 (27/11) — BACK-OFFICE : TOUS LES AVIS** : liste de la plateforme
>   (`GET /backoffice/avis`, SUPER_ADMIN), avec des filtres et les avis
>   « Nouveau » depuis la dernière visite. Une carte sur le tableau de bord en
>   donne le nombre. Serveur et Vercel : rien à publier dans l'app.
> - **1.7.77 (27/11) — LES NOTES FLAIX DANS « AVIS »** (BUG-2026-059) : la page
>   « Avis » lit aussi `notes_commandes_flaix` (match importé, sinon lieu).
>   Serveur seul : pas de mise à jour de l'app. **À vérifier par Rémi** dans
>   l'admin : ses notes du 26-27/11 doivent y être.
> - **1.7.75 (27/11) — AFFICHES EN GRAND** : carte du match pleine largeur, tuile
>   entière, à la vraie forme (l'image de couverture Flaix est en paysage,
>   1200 × 630). C'est l'étape 1 de « images à leur forme d'origine ».
>   **Publiée le 27/11** (`473b223`) : défaut 1.1.5 (`f9240f41`), `1.1.4 · ios`
>   (`9d49f0fb`), `1.1.3 · android` (`9974f4ce`).
> - **1.7.74 (27/11) — CONSOLE : « DRAFT » SUR UN MATCH FLAIX** n'était pas une
>   panne. Pour un lieu Flaix, le statut ne ferme que s'il vaut suspendu,
>   annulé ou terminé (ADR-0009). L'admin montre désormais l'état réel
>   (`apps/admin/src/lib/statut-evenement.ts`). Vercel déploie seul.
> - **Le développeur Flaix n'est plus attendu (27/11)**. Deux choses restent
>   facultatives : un message `flaix_commande` envoyé par sa page avec le
>   jeton, et la liste complète de ses états.
> - **Audit final Codex du 26/11** : aucun défaut de code. Réponse dans
>   `brain/audits/`. Reste : essai du son sur un Android, et une commande
>   BreakEat sans Live Activity.
> - **DOCUMENTATION DE PASSATION À JOUR (26/11)** :
>   - `brain/ENGINEERING_MANUAL.md` → « Les blocs livrés du 21 au 26/11/2026 »
>     (bloc par bloc, avec les références de code) ;
>   - CARTE_DU_CODE, ARCHITECTURE, DOMAIN_MODEL, DEPLOIEMENT,
>     TESTING_STRATEGY, AGENTS et le cahier des charges Flaix ;
>   - quatre comptes rendus dans `brain/taches/` ;
>   - `PHASES_DE_DEVELOPPEMENT.docx` régénéré.
> - **Piège** : EAS refuse de publier avec un fichier non suivi dans le dépôt
>   (un audit déposé dans `brain/audits/`). Le mettre de côté ou le committer
>   avant `eas update`.
> - **Widget : « Reçue » en jaune comme la flamme** — demandé par Rémi le
>   26/11. Les couleurs du widget sont dans le code natif
>   (`BreakEatLiveActivity.swift`) : il faut une build (limite Expo de
>   15 par mois). À grouper avec le prochain changement natif.
> - **1.1.5 ENVOYÉE AUX STORES PAR RÉMI LE 27/11** : iOS build 49 (essayée sur
>   TestFlight, « ça marche très bien ») et Android code 9.
>   - Tant que des téléphones restent en 1.1.4 (iOS) ou 1.1.3 (Android), les
>     mises à jour à distance continuent en trois publications.
>   - **Prochaine build : `version` 1.1.6.** Elle reprendra « Reçue » en jaune
>     dans le widget (fait : « Envoyée » en jaune, plus le fil des étapes —
>     1.7.130 et 1.7.131).
> - **BUILD 1.1.5 LANCÉE LE 26/11 (iOS ET Android)** : widget revu (1.7.66) et
>   textes d'autorisation au tutoiement. `version` = 1.1.5 depuis `1.7.68`.
>   **Mises à jour à distance, jusqu'à ce que tout le monde soit en 1.1.5** :
>   trois publications — défaut (1.1.5), `ios` + version `1.1.4`, `android` +
>   version `1.1.3`.
> - 🔴 **BUG-2026-056 (26/11) — AUCUNE NOTIFICATION N'ARRIVAIT** : l'app se
>   croyait sur un simulateur (`Constants.isDevice` disparu au SDK 57) et
>   n'enregistrait aucun téléphone. Corrigé en 1.7.65, par mise à jour à
>   distance. **Publiée le 26/11** (`be42b05`) : `1.1.4 · ios` (`42545390`),
>   `1.1.3 · android` (`ba2516f3`). Vérifier ensuite : page Notifications, vraie notification
>   « prête », campagnes du back-office.
> - **1.7.64 (26/11) — « NOTE TA COMMANDE » POUR FLAIX** : relance 10 min
>   après la remise (une fois, jamais si déjà notée, plus après 24 h), bouton
>   sur le ticket récupéré, note en base (`notes_commandes_flaix`, avec le
>   lieu Flaix). Les notes Flaix ne sont pas encore affichées au club
>   (statistiques) : à faire.
> - **Règle de Rémi (26/11) : la flamme suit la DERNIÈRE commande passée**
>   (1.7.63), plus la plus avancée. « Récupérée » : une minute. Publiée le 26/11 (`a7e419b`) :
>   `1.1.4 · ios` (`3eb12d91`), `1.1.3 · android` (`73bc1f11`).
> - **LIVE ACTIVITY FLAIX VÉRIFIÉE EN VRAI (25/11, commande n° 1006)** :
>   commande repérée par l'app, Live Activity enregistrée, puis
>   `queued → assigned` et Live Activity → PREPARING. **Vocabulaire du suivi
>   `/status` de Flaix** : `queued` (en attente), `assigned` (en préparation),
>   `ready` (prête), `delivered` (remise).
>   **Cycle complet vérifié** : `assigned → ready` (Live Activity READY),
>   `ready → delivered` (Live Activity COLLECTED, fermée). Reste à confirmer :
>   la notification « prête » (ligne de journal absente ; journal du cas
>   « aucun appareil » ajouté, `abc58ed`). **Mises à jour du 25/11 au soir** :
>   `1.1.4 · ios` (`8f79f294`) et `1.1.3 · android` (`1123caa9`), commit
>   `abc58ed` — bouton « Fermer » → « Mes commandes ».
>   **1.7.62 publiée le 25/11** (`be3c812`) : `1.1.4 · ios` (`300a9683`),
>   `1.1.3 · android` (`6c7e319d`) — flamme et « en préparation » en direct.
>   La Live Activity ne se voit pas app ouverte : écran verrouillé ou
>   Dynamic Island hors de l’app.
> - **1.7.61 (25/11)** : « Fermer » dans la page Flaix → « Mes commandes »
>   (`window.close()` intercepté, ou message `flaix_fermer` du développeur
>   Flaix) ; journal de chaque étape du suivi Flaix (rechercher « Flaix » dans
>   les Deploy Logs de breakeat-admin).
> - **1.7.60 (25/11) — LIVE ACTIVITY FLAIX, 2e ESSAI** : Flaix reste sur
>   `…/o/<match>` après paiement (pas de jeton). L'app repère la commande en
>   relisant la liste ; **demandé au développeur Flaix** : une ligne
>   `window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'flaix_commande', jeton }))`
>   à la confirmation du paiement (démarrage immédiat). Le mot de Flaix pour
>   « en préparation » dans `/status` reste inconnu : il sera journalisé
>   (« État de suivi Flaix inconnu »). **Publié le 25/11** : `1.1.4 · ios`
>   (groupe `bbbaaf4c`) et `1.1.3 · android` (groupe `4051c269`), commit `1459a76`.
> - **1.7.58 (25/11) — LE CALENDRIER FLAIX SE RÈGLE DANS « ÉVÉNEMENTS &
>   CONFIGURATION »** : coller le lien de la page événements Flaix, « Voir les
>   événements » (aperçu sans écriture), « Activer la synchronisation » (lieu
>   par lieu, `Venue.flaixFluxActif`). Plus besoin du champ de l'admin ni de
>   `FLAIX_FLUX_IMPORT`. Événements importés : badge « Flaix », nom/horaires/
>   lien verrouillés (serveur). Aucun lieu n'est encore activé.
> - **EN LIGNE LE 25/11** : serveur `7f92104` (CI verte, `/health` vérifié),
>   import des matchs en mode journal, suivi Flaix en base. **Mises à jour à
>   distance publiées le 25/11** (depuis le poste de l'agent, accord de Rémi) :
>   `1.1.4 · ios` (groupe `9609ce27`) et `1.1.3 · android` (groupe
>   `a47dbe3e`), commit `7f92104`. Google Play : la 1.1.3 code 8 publiée par
>   Rémi ; aucune build Android 1.1.4 n'existe encore. **Décision de Rémi
>   (25/11) : l'heure d'ouverture de la commande vient de Flaix, par
>   événement (`commande.ouvreLe`)** — **codée en 1.7.57** (`Event.ordersOpenAt`),
>   ADR-0018 et CLAUDE.md § 4 à jour. Prend effet quand l'import passe en
>   `actif` ; d'ici là, l'heure du lieu.
> - **1.7.56 (24/11) — LIVE ACTIVITY DES COMMANDES FLAIX + suivi en base**,
>   construit et testé, COMMITÉ EN LOCAL avec l'import des matchs (migrations
>   `20261124_evenement_flaix` et `20261124b_suivi_commandes_flaix`) : à
>   pousser APRÈS LE MATCH, puis mise à jour à distance (iPhone 1.1.4 une fois
>   publiée ; Android 1.1.3 avec la version visée). Reste à faire : « Note ta
>   commande » 10 min après la remise (`remiseLe` est enregistrée). À
>   vérifier sur un vrai iPhone avec une vraie commande Flaix.
> - 🔴 **BUG-2026-051 (24/11)** : boucle de la feuille des coordonnées pour les comptes Google/Apple sans téléphone — corrigée en 1.7.55 (`saison.screen.tsx`), même publication que ci-dessous.
> - **1.7.55 (24/11) — Android, BUG-2026-050** : la feuille « Pour commander
>   plus vite » passait sous la barre de navigation et sous le clavier
>   (capture d'un client, Samsung). **MISE À JOUR ANDROID 1.1.3 PUBLIÉE le
>   24/11 vers 20h25** (groupe `6e350451`, commit `0375cee`), depuis le poste
>   de l'agent avec l'accord de Rémi, après deux lancements du workflow partis
>   en 1.1.4 (version vide) ou refusés (version 1.1.3 avec « all »). Les
>   groupes 1.1.4 de 19h32 et 20h10 servent les iPhone 1.1.4.
>   Corrigé ; POUSSÉ PENDANT LE MATCH (accord de Rémi, sans l'import des
>   matchs, qui attend) puis **mise à jour à distance plateforme `android`,
>   version visée `1.1.3`** (nouvelle option du workflow), avec l'accord de
>   Rémi. Ensuite, Rémi essaie sur son Android : fermer par « Plus tard »,
>   saisir un numéro clavier ouvert, enregistrer.
> - **1.7.54 (24/11) — IMPORT DU FLUX DES MATCHS FLAIX (ADR-0018)**, construit
>   et testé (migration rejouée, 216/216 en intégration). Flux livré par le
>   développeur : `https://flaix.bo.synertic.net/api/public/lieux/<lieu>/evenements`
>   (lieu de test `guillaume-stadium`). **Mise en service, dans l'ordre** :
>   1. pousser APRÈS le match (migration `20261124_evenement_flaix`) ;
>   2. dans l'admin, remplir « Identifiant du lieu côté Flaix » de chaque lieu ;
>   3. laisser `FLAIX_FLUX_IMPORT` vide (= `journal`) et lire les journaux
>      Railway (« Flux Flaix (journal, rien écrit) ») : créations et adoptions
>      attendues ? ;
>   4. puis `FLAIX_FLUX_IMPORT=actif` sur Railway.
>   **Identifiants des lieux Flaix** (développeur, 24/11), à saisir dans l'admin
>   (« Identifiant du lieu côté Flaix ») : `stade-marie-marvingt` (68),
>   `lemans-fc` (69), `palais-omnisports-marseille` (71), `stade-velodrome`
>   (72), `arena-d-aix-en-provence` (73), `guillaume-stadium` (74),
>   `alp-arena` (75), `stade-marcel-michelin` (76).
>   **Contrat des commandes reçu (24/11)** : statuts `en_attente`,
>   `en_preparation`, `prete`, `remise`, `annulee` (déjà gérés) ; paiement
>   `au_retrait`, `paye_en_ligne`, `rembourse` ; clé = `jeton` (jamais
>   `reference`, non unique) ; ne pas interroger la LISTE en boucle (suivi :
>   `/api/public/orders/<jeton>/status`) ; 401 et 403 sans réessai ; ne jamais
>   journaliser une adresse à jeton (nos journaux tronquent le jeton à 6
>   caractères). Reste à savoir : l'adresse de la page de confirmation.
>   **Questions au développeur** : liste des statuts (annulé reste-t-il dans la
>   liste ?), identifiant stable (`idInterne` retenu), événements des 7
>   derniers jours, paramètres d'identité acceptés par `commande.lien`.
>   **À trancher par Rémi** : l'heure d'ouverture de la commande — celle du
>   lieu chez BreakEat (actuel) ou `commande.ouvreLe` de Flaix, match par match ?
> - **1.7.53 (24/11) — « prête » sans ouvrir « Mes commandes »** : la page de
>   commande Flaix met elle-même la commande sous surveillance (page posée,
>   fermeture, app en arrière-plan). **Pas encore sur les téléphones** : la
>   prochaine mise à jour à distance vise la **1.1.4** (version de
>   `app.config.js`), donc l'iPhone 1.1.4 une fois publiée — PAS les Android
>   en 1.1.3, qui l'auront avec la build Android 1.1.4. À lancer après le
>   match, avec l'accord de Rémi.
>   **Message au développeur Flaix (24/11)** : webhook (ORDER_CREATED,
>   ORDER_READY…), liste des états, `estimatedReadyAt`, jeton dans l'adresse
>   de la page de confirmation (ou `breakeat://commande-flaix/<jeton>`),
>   `[#breakeatId]`, heure de remise (`remiseLe`), préproduction. Il a
>   renvoyé l'API de lecture par e-mail, déjà branchée depuis le 21/11.
>   **DÉCISION DE RÉMI (24/11) : PAS DE WEBHOOK POUR L'INSTANT** (le
>   développeur le chiffre en avenant). On reste sur l'interrogation de
>   `/api/public/orders/<jeton>/status` : 15 s jusqu'à « prête », 60 s
>   jusqu'à « remise », recul automatique si Flaix sature. On demande
>   seulement 3 réponses, sans développement : la liste des états dans
>   l'ordre, l'adresse de la page de confirmation (contient-elle le jeton ?),
>   l'accord sur le rythme. Ensuite, chez BreakEat : Live Activity Flaix
>   (étapes, sans minuteur faute d'heure estimée), « Note ta commande »
>   10 min après la remise, et la surveillance enregistrée en base.
> - **DÉCISIONS DE RÉMI DU 23/11** :
>   - **Sortie sur les stores autorisée** (ADR-0017, remplace la condition de
>     ADR-0012) : tous les lieux publics encaissent par Flaix. **Fait : la
>     1.1.3 est PUBLIQUE sur l'App Store le 23/11 à 16:54** (fiche publique
>     relue : version 1.1.3, iOS 16.4 minimum) ; Google Play affiche aussi la
>     1.1.3. Un appareil peut mettre quelques heures à la voir (cache du store).
>   - **Pas de vérification de l'e-mail par code** (stade mal couvert, spams). Le
>     risque de BUG-2026-039 se règle par l'étiquette `[#breakeatId]`,
>     demandée au développeur Flaix (message envoyé le 23/11). En attendant,
>     les commandes Flaix restent lues par l'e-mail du compte.
>   - **Brevo seulement pour « mot de passe oublié »** : Rémi a déjà un compte
>     Brevo qui envoie depuis `contact@breakeatapp.com`. Il reste à poser
>     sur Railway `MAIL_PROVIDER=brevo`, `MAIL_API_KEY` (clé API Brevo) et
>     `MAIL_FROM=contact@breakeatapp.com`, puis à vérifier
>     `/api/v1/auth/password-reset/available` = `true`, et à ajouter Brevo à
>     la politique de confidentialité (§ 5). **FAIT le 23/11** : nouvelle clé
>     dédiée, blocage par IP désactivé pour les clés API (Railway n'a pas
>     d'IP fixe), expéditeur `contact@breakeatapp.com` (DKIM et DMARC au vert),
>     variables posées ; `available` = `true` à 13h34. Reste : un vrai essai
>     de bout en bout, et Brevo dans la politique de confidentialité.
>   - **Les lieux sans Flaix passent sur Flaix** : plus aucun lieu public en
>     paiement Stripe de test (ADR-0014).
>   - **Note des commandes Flaix et relance d'avis** : on attend le retour du
>     développeur Flaix (webhook) avant de les construire.
>   - **« Remise » côté opératrice, « Récupérée » côté client** (1.7.50).
> - **Remise en état sur le nouveau poste (21/11)** : ce qui a été refait, ce
>   qui a été vérifié et la liste à rejouer sur un prochain poste sont dans
>   `brain/taches/2026-11-21-remise-en-etat-nouveau-poste.md`.
> - **Apple a validé la 1.1.3** et attend toujours le clic de Rémi.
>   **Règle de Rémi (rappelée le 21/11)** : **rien ne sort sur les stores**
>   tant que certains développements ne sont pas finalisés avec son
>   développeur Flaix. Ne jamais cliquer « Publier » (App Store) ni
>   « Publier les modifications » (Google Play) sans son ordre.
> - ⚠️ **GOOGLE PLAY — LA 1.1.3 EST PUBLIQUE (CONFIRMÉ le 21/11).** « Activité
>   liée aux envois » (capture de Rémi) : envoi **13** du 17/11 (Production,
>   Fiche, Contenu de l'application) → **« Publiée »** ; les envois 7 à 12
>   (Contenu de l'application) avaient été refusés. Le détail ci-dessous :
>   Le 21/11, Rémi a cliqué dans « Modifications prêtes à être publiées »
>   (publication gérée), pensant ne faire qu'une vérification. Ensuite, la
>   Play Console affiche « **Dernière publication le 21 novembre 2026** » et
>   une liste vide. **La fiche publique** (lue le 21/11, sans compte) montre
>   sous « Nouveautés » le texte de la **1.1.3** (calendrier, « Ta commande
>   est prête », « Au plus vite », partager l'addition), avec la date du
>   17/11. Confirmé par « Activité liée aux envois » (ci-dessus). Une version sortie en déploiement
>   complet ne se retire pas ; on ne peut que publier une version par-dessus,
>   ou rendre l'app indisponible (mesure lourde). Avant, la fiche publique
>   servait déjà l'ancienne version de l'éditeur précédent (code 4) : l'app
>   n'était pas absente des stores. À noter aussi : la fiche publique dit
>   « **Aucune donnée collectée** », alors que l'app collecte au moins
>   l'e-mail (la déclaration refaite le 17/11, BUG-2026-028, n'apparaît
>   pas) : à vérifier dans Play Console → Contenu de l'application →
>   Sécurité des données.
> - **On attend le développeur Flaix** pour E1 (les commandes Flaix qui
>   remontent chez BreakEat).
>   **Reçu le 21/11 : une API de LECTURE par e-mail** (Flaix,
>   `POST …/api/public/clients/commandes`, en-tête `X-Api-Key`, corps
>   `{ "email": … }`), qui rend les commandes d'un client. Ce n'est pas le
>   webhook E1 du cahier des charges (pas de temps réel). La clé et l'e-mail
>   de l'exemple sont ceux du développeur Flaix (Rémi, 21/11 : pas de
>   régénération demandée) ; en production, la clé va dans Railway seulement.
>   **Essayée le 21/11** (domaine `commande.flaix.bo.synertic.net`, pas
>   `flaixlabs.com`) : réponse `version: 1`, client, `commandes[]`
>   (`reference`, `jeton`, `passeeLe`, `statut`, `paiement`, `evenement`,
>   `lieu` avec `idInterne`, `pointDeRetrait`, `retraitPrevu`, `lignes` avec
>   TVA, `total`, `lienSuivi`, `lienRecu` PDF), et `perimetre.lieux` (la clé
>   ne voit que 8 lieux). Le suivi d'une commande a sa propre adresse
>   publique, `…/orders/<jeton>/status` (JSON : `status`, `status_label`,
>   `pickup_str`), que la page Flaix interroge toutes les 5 s. ⚠️
>   **BreakEat ne vérifie pas les adresses e-mail** (aucun champ de
>   vérification dans le schéma ; Brevo non configuré) : interroger Flaix
>   avec l'e-mail d'un compte non vérifié laisserait n'importe qui lire les
>   commandes d'un autre en créant un compte à son adresse. À régler avant
>   de brancher (comptes Apple/Google seulement, ou vérification par
>   courriel, ou l'étiquette `[#breakeatId]`). **Rémi, 21/11 : risque
>   accepté pour les essais du match du 22/11** — à régler avant d'ouvrir
>   au public.
>   **1.7.44 (21/11) : BRANCHÉ.** « Mes commandes » montre les commandes Flaix
>   du client (`GET /api/v1/flaix/mes-commandes`, voir CHANGELOG). Pour que
>   ça marche : (1) Rémi pose sur Railway `FLAIX_COMMANDES_URL` (l'origine
>   seule, `https://commande.flaix.bo.synertic.net`) et
>   `FLAIX_COMMANDES_API_KEY` ; (2) **mise à jour à distance** de l'app (accord
>   de Rémi), qui active AUSSI l'envoi des favoris (1.7.42, confidentialité
>   des favoris pas encore revue). Aucune build : la 1.1.3 la reçoit (Android
>   publié, iOS build 46). Le client doit avoir dans BreakEat la
>   MÊME adresse e-mail que celle donnée à Flaix (le lien de commande la
>   remplit par `mail=[#mail]`).
>   ✅ **VÉRIFIÉ EN VRAI le 22/11 à 14h48 (Android, capture de Rémi)** : la
>   commande Flaix **n° 1002** (Stade Marie-Marvingt, Concert Rock 2027,
>   Buvette L, 11,80 €) apparaît dans « Mes commandes » avec l'état « Prête »
>   et le badge « en direct ». Une commande passée sous un autre nom/e-mail
>   (#1001, « Blue Stack ») n'apparaît pas, comme prévu. ⚠️ Le texte d'état
>   vient de Flaix et **vouvoie** (« Présentez-vous au point de retrait. ») :
>   **remplacé en 1.7.48** par des phrases BreakEat au tutoiement (serveur seul).
>   **1.7.45 (21/11, serveur seul) : « Ta commande est prête » arrive aussi
>   pour une commande Flaix.** Le serveur surveille les commandes en cours
>   (état lu chez Flaix toutes les 15 s). Condition : le client a ouvert
>   « Mes commandes » une fois après sa commande. La liste est en mémoire :
>   un redémarrage du serveur pendant le match la vide jusqu'à la lecture
>   suivante (ADR-0015). Toujours pas de Live Activity. Audit Codex du 21/11
>   rangé avec sa réponse dans `brain/audits/`.
>   **1.7.46 (22/11) : réponse à l'audit Codex des notifications** — « prête »
>   Flaix retentée 3 fois, envoi immédiat archivé dans la cloche (choix de
>   Rémi), retrait du jeton rejoué après une déconnexion sans réseau
>   (`POST /push-tokens/retrait`), renouvellement du jeton suivi. Serveur en
>   ligne : CI verte et `/health` → `8e05edc` (22/11). La première poussée
>   (`16ab2df`) avait cassé la CI : le banc d'intégration n'était pas à jour.
>   La production n'a pas été touchée, et la leçon est dans `CLAUDE.md` § 7.
>   **1.7.47 (22/11)** : réponse à la vérification Codex (course du retrait de jeton corrigée, public « à tous » unifié : tous les comptes actifs). **Reste : la mise à jour à distance de l'app** (jeton push), par Rémi.
> - **Étape 1 du plan Flaix (1.7.42) : SERVEUR EN LIGNE, APP PAS ENCORE.**
>   Favoris copiés au serveur, campagnes vers « a commandé OU suit le lieu »
>   (ADR-0013). PR [#5](https://github.com/Break-Eat-APP/breakeat-admin/pull/5)
>   fusionnée par Rémi le 21/11 (`108b02a`), CI verte (migration
>   `20261121_lieux_favoris` rejouée sur PostgreSQL 18), **`/health` →
>   `108b02a` vérifié par Rémi le 21/11** : la migration est appliquée en
>   production. **Reste : la mise à jour à distance de l'app** (workflow
>   « Mise a jour a distance »), qui active l'envoi des favoris — après la
>   confidentialité ci-dessous, au choix de Rémi.
> - **Pousser sur `main` (Rémi, 21/11)** : la session cloud travaillait sur
>   une branche `claude/…` et passait par une PR que Rémi fusionnait. Rémi a
>   choisi de revenir à l'usage d'avant : **l'agent pousse directement sur
>   `main`** (Railway et Vercel déploient aussitôt ; la CI vérifie APRÈS :
>   lancer les tests en local avant, et vérifier `/health` ensuite). Écrit
>   dans `CLAUDE.md` § 6 le 21/11, avec les garde-fous.
> - **⏸️ À VOIR PLUS TARD (Rémi, 21/11) — confidentialité des favoris** : la
>   politique du dépôt (`documents-legaux/politique-de-confidentialite.txt`)
>   ne mentionne pas les lieux suivis (§ 2 « Données concernées », § 14
>   « Suppression du compte »). Rémi pense l'avoir déjà fait : **comparer
>   avec la version en ligne** (site, stores). S'il manque : deux phrases à
>   ajouter, et les déclarations Apple « Confidentialité de l'app » et Google
>   « Sécurité des données » à compléter. Conseillé avant la mise à jour à
>   distance qui active l'envoi des favoris.
> - **BUG-2026-038 — tranché par Rémi le 21/11 : les clients seulement.**
>   **1.7.43, serveur en ligne** (PR #6 fusionnée, `95310f1` ; CI verte, 6
>   jobs ; `/health` → `95310f1` lu le 21/11 à 17 h 40 UTC) : « Envoyer aux
>   clients du club » (envoi immédiat du back-office) prend le même public que
>   l'envoi programmé — a commandé OU suit un lieu du club. L'équipe du club
>   n'est plus visée en tant que telle. Le libellé du back-office (Vercel)
>   n'a pas été vérifié en ligne. Comme pour la 1.7.42, les clients qui
>   suivent un lieu ne sont atteints qu'une fois l'app mise à jour.

> Cette section remplace « État au 17/11 » et « État au 09/11 » (leurs
> versions précédentes sont dans l'historique Git). Le détail de chaque
> livraison est dans `CHANGELOG.md` (jusqu'à **1.7.45**) ; les règles dans
> `CLAUDE.md` ; les décisions dans `brain/DECISIONS/` (**0001 à 0017**) ; les
> bugs dans `brain/BUGS_ET_INCIDENTS.md` (**jusqu'à BUG-2026-048**,
> incidents jusqu'à INC-2026-004) ; les comptes rendus
> dans `brain/taches/` ; où vit le code dans
> `GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md` ; toutes les phases dans
> `GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx` (régénéré par
> `generer-phases-docx.js`). Dernière relecture avant audit :
> `brain/taches/2026-11-17-relecture-avant-audit.md`.

### Ce qui tourne

| | État | Comment le vérifier |
|---|---|---|
| **CI GitHub** | ✅ **verte** sur `main` jusqu'à `95310f1` (21/11, 6 jobs : build, tests, intégration sur base réelle, TypeScript, lint, export web). Les commits suivants ne touchent que la documentation : la CI ne tourne pas pour eux | `https://github.com/Break-Eat-APP/breakeat-admin/actions`, ou l'API `commits/<sha>/check-runs` (dépôt public) |
| **Serveur (Railway)** | En ligne, sert **`95310f1`** (1.7.42 favoris et migration `20261121_lieux_favoris`, 1.7.43 envoi immédiat aux clients ; vérifié par `/health` le 21/11 à 17 h 40 UTC). Un commit de documentation seule ne redéploie pas (`watchPatterns: /backend/**`) : `/health` peut rester en retard sur `origin/main` sans que rien ne cloche | `curl -s https://breakeat-admin-production.up.railway.app/health` → `commit` |
| **App (mise à jour à distance)** | **Dernière : 23/11 sur `6c073f0`** (run 45179053928, vert, lancée par Rémi) : rappel des indésirables (1.7.51), après le ticket Flaix (`fbe5ba6`, 22/11). Elle s'applique au lancement qui suit son téléchargement (`fallbackToCacheTimeout: 0`) | GitHub → Actions → « Mise a jour a distance » |
| **Paiement** | ⚠️ **Stripe en MODE TEST en production** (`sk_test_…`) : la carte 4242… passe, une vraie carte est refusée. Voulu jusqu'à la validation des stores (ADR-0012) | Stripe → bascule « mode test » ; Railway → variables |
| **Consoles (Vercel)** | Admin, back-office et opérateur, publiés depuis `main` | « Déploiement des frontends » plus bas |
| **iOS** | **Build 46 (1.1.3)** sur TestFlight, **envoyée à la vérification Apple le 17/11** (nouveaux visuels, notes : Dôme → Moto Cross X → « Au plus vite », carte de test). Mise à jour à distance 1.1.3 publiée le 16/11 (`1fbdf46`), puis le **17/11** sur `7b95f7c` (corrections 1.7.39). Les builds 1.1.2 et plus anciennes ne reçoivent plus les mises à jour à distance | App Store Connect |
| **Android** | **Clé d'importation acceptée** (17/11). **1.1.3, code de version 7** (`.aab` contrôlé : 16 ko, ni Billing ni `AD_ID`) **PUBLIÉE en production sur Google Play** (envoi 13, publiée le 21/11 par le clic de Rémi dans la publication gérée, voir la note du 21/11) | Play Console → Vue d'ensemble de la publication |
| **Connexion** | E-mail + mot de passe, Apple, Google (iOS vérifié ; Android à essayer sur la 1.1.3) | — |
| **Mot de passe oublié** | Code prêt, **masqué** tant que l'envoi de courriels n'est pas configuré | `GET /api/v1/auth/password-reset/available` → `false` |

### Ce qui a changé du 10 au 21/11

| Date | Quoi | Où lire |
|---|---|---|
| 11/11 | « Ta commande est prête » sonne, durable et sans doublon ; icône iOS Icon Composer (1.1.2) ; **gouvernance dans le dépôt** (`CLAUDE.md`, `brain/DECISIONS/`, registre des bugs, comptes rendus) ; sauvegarde de nuit restaurée pour de vrai | CHANGELOG 1.7.14 → 1.7.19 |
| 12/11 | Failles des dépendances 62 → 4 (assumées) ; TVA dans le détail de commande ; le lieu et son image sur le ticket | 1.7.20 → 1.7.22 |
| 13/11 | Image du lieu à sa forme, sans fond ; plan des buvettes depuis la commande | 1.7.23, 1.7.24 |
| 16/11 | Calendrier en 2 colonnes ; « Prochain événement dans N jours » | 1.7.25, 1.7.28 |
| 16/11 | **Sécurité** : test croisé entre organisations, prise de compte fermée (BUG-2026-017, SEV-1), **invitation à accepter** (ADR-0010) | 1.7.26, 1.7.27, `brain/taches/2026-11-16-test-croise-organisations.md` |
| 16/11 | Écrans de commande tutoyés ; créneaux rangés par moment ; partager l'addition par un vrai lien ; suivi remis à zéro 1 min après le retrait ; Live Activity « prête » resserrée (**version 1.1.3**, native) | 1.7.29 → 1.7.32 |
| 16/11 | Console : « **point de retrait** » au lieu de « fournisseur », menu « **Configuration** » ; adversaire modifiable sur un lieu BreakEat | 1.7.33, 1.7.34 |
| 16/11 | **Points de retrait rattachés d'office ; ouverture et fermeture automatiques ; un comptoir par défaut** ; plus de créneau passé proposé (ADR-0009) | 1.7.35, 1.7.36, `brain/taches/2026-11-16-ouverture-automatique-points-de-retrait.md` |
| 16/11 | « **Au plus vite** » toujours proposé (ADR-0011) ; pastille de l'en-tête décollée | 1.7.37, 1.7.38 |
| 17/11 | Relecture avant audit : « Au plus vite » efface l'ancien créneau, créneau passé refusé par le serveur, client tutoyé partout | 1.7.39 |
| 17/11 | **1.1.3 soumise à Apple et Google**, publication manuelle (ADR-0012) ; **Apple l'a validée** (en attente du clic de Rémi) | 1.7.40, `brain/taches/2026-11-17-soumission-stores-1.1.3.md` |
| 17/11 | **Deux audits Codex**, chaque constat vérifié : 7 corrections serveur (paiements abandonnés libérés, panier figé tel que chiffré, ouverture automatique et création d'événement atomiques, webhook Flaix rejouable, route opérateur épinglée, invitation sous condition) | 1.7.41, `brain/audits/REPONSE_AUDITS_CODEX_2026-11-17.md`, `brain/taches/2026-11-17-corrections-audits-codex.md` |
| 21/11 | **Favoris copiés au serveur, campagnes vers « a commandé OU suit le lieu »** (étape 1 du plan Flaix, ADR-0013) ; l'envoi immédiat du back-office vise les clients, plus l'équipe (BUG-2026-038). Serveur en ligne, app à mettre à jour | 1.7.42, 1.7.43, `brain/taches/2026-11-21-favoris-serveur-campagnes.md` |
| 21/11 | Nouveau poste de développement ; l'agent pousse directement sur `main` (ADR-0016) ; la session locale seule travaille sur le dépôt ; ancien disque comparé à `main` | note du 21/11 ci-dessus, `brain/taches/2026-11-21-remise-en-etat-nouveau-poste.md` |
| 21/11 | **Paiement via Flaix**, Stripe BreakEat en attente (ADR-0014) ; **1.1.3 sortie sur Google Play** sans ordre de sortie (INC-2026-004) | ADR-0012 (à reprendre) |
| 21/11 | **Les commandes Flaix dans « Mes commandes »**, lues chez Flaix par l'e-mail (ADR-0015, BUG-2026-039 accepté pour les essais) ; mise à jour à distance publiée (`9e82b1b`) | 1.7.44, `brain/taches/2026-11-21-commandes-flaix-mes-commandes.md` |

### Ce qui reste — dans l'ordre

0. **Le match du 22/11 (Marseille vs Chamonix, Palais Omnisports, lieu
   Flaix 71, commande ouverte à 08h30)** : dès 08h30, Rémi passe une commande
   d'essai depuis l'app (e-mail de son compte), puis ouvre « Mes commandes ».
   Si rien n'apparaît : interroger l'API Flaix avec cette adresse, pour savoir
   si le problème vient de Flaix (lieu hors de la clé, variables Railway) ou
   de l'app (mise à jour pas encore appliquée : fermer et rouvrir l'app).
   Ensuite : demander au développeur Flaix la liste des états, le webhook
   `ORDER_READY` et `[#breakeatId]` (cahier des charges, E1).
1. **Sortie de la 1.1.3 sur les stores** — ⚠️ **Google Play : SORTIE le 21/11**
   (INC-2026-004). **App Store : en attente, rien ne sort sans l'ordre de
   Rémi** (règle rappelée le 21/11). Stripe en attente (ADR-0014) :
   **ADR-0012 est à reprendre**. Le plan d'origine, gardé pour mémoire
   (ADR-0012) :
   a. ✅ Corrections du 17/11 (1.7.39) poussées, CI verte, `/health` →
      `b430c58`. ✅ Mise à jour à distance 1.1.3 publiée le 17/11 sur `7b95f7c`
      (run 44066757716, vert) : la build 46 reçoit la correction de « Au plus
      vite » au prochain lancement.
   b. Avant l'examen : ✅ buvette « Burger King » **supprimée** par Rémi le
      17/11 (nom de marque) ; ✅ Moto Cross X vérifié par Rémi (actif, buvette
      ouverte, on va jusqu'au paiement) ; ✅ App Store Connect en **« Publier
      manuellement »** (confirmé par Rémi le 17/11).
   c. ✅ **Apple a validé la 1.1.3 le 17/11** (10 h 18, statut « Pending
      Developer Release » : elle attend le clic de Rémi). Google : en examen.
      Attendre les validations Apple et Google (1 à 7 jours). Répondre à un
      refus avec les journaux et les captures, pas par hypothèse.
   d. ⏸️ **EN ATTENTE — décision de Rémi du 21/11 : « paiement en stand-by,
      ça sera via Flaix ».** Stripe reste en mode test ; le paiement passera
      par Flaix. ⚠️ **Question ouverte pour Rémi** : ADR-0012 interdit de
      publier sur les stores AVANT Stripe en production, pour qu'aucun client
      ne tombe sur un paiement qui refuse les vraies cartes. Les lieux Flaix
      encaissent déjà pour de vrai, mais un lieu BreakEat sans Flaix (Moto
      Cross X, celui des notes de revue) resterait en paiement de test.
      Publier quand même (en fermant ces lieux au public), ou attendre ? À
      trancher, puis mettre ADR-0012 à jour. La suite décrit le passage, s'il
      revient :
      **Passer Stripe en production** : Rémi pose sur Railway
      `STRIPE_SECRET_KEY` (`sk_live_…`), la clé publiable live et le secret du
      **webhook live** (`whsec_…`, nouveau point d'arrivée en mode live) —
      jamais dans une conversation ; chaque club refait son **« Encaissement »**
      (Stripe Connect) en mode live ; Apple Pay en live ; un **vrai paiement**
      de quelques euros, vérifié dans Stripe (« Tentatives récentes » du
      webhook) et les journaux Railway, puis remboursé.
   e. **Rémi publie** : App Store (« Publier cette version ») et Google Play
      (« Publier les modifications »).
2. **Essayer la 1.1.3 sur Android** (lien de test interne, ou après sortie) :
   connexion Google, paiement, notification « prête ».
3. **À la prochaine build native (1.1.4)** : textes de permission iOS au
   tutoiement (`app.config.js`, BUG-2026-025) ; monter `version` avant la
   build (ADR-0005). **Conseillé le 21/11 : pas de build pour ce seul motif** (à confirmer
   par Rémi) : une
   build native repasse par l'examen d'Apple ET de Google (1 à 7 jours
   chacun), et il faut builder les DEUX plateformes, sinon un Android resté en
   1.1.3 ne reçoit plus les mises à jour à distance écrites pour la 1.1.4. On
   l'attache au prochain vrai changement natif, après la sortie de la 1.1.3.
4. **Passer le dépôt GitHub en privé** (décision de Rémi) — audit, constat 1.
   **Reporté par Rémi le 11/11.** Avant de le faire : (a) ✅ fait le 11/11 —
   la CI ne tourne plus sur les commits de documentation seule — mesuré le
   11/11 : ~10 min d'Actions par passage, 65 passages du 1er au 11/11, soit
   ~1 900 min/mois pour 2 000 gratuites en privé ; au-delà, sans moyen de
   paiement, GitHub ARRÊTE les workflows (sauvegarde de nuit et mise à jour à
   distance comprises) ; (b) prévoir que l'agent ne lit plus l'état de la CI
   sans identifiant (API publique) ; (c) vérifier Railway et Vercel au premier
   envoi. Marche à suivre : Settings → General → Danger Zone → Change
   repository visibility.
5. **Le flux des commandes Flaix — côté développeur Flaix.** ✅ **En partie
   depuis le 21/11 (1.7.44)** : « Mes commandes » LIT les commandes Flaix par
   l'e-mail du client (ADR-0015). Le reste de ce point vaut toujours pour le
   flux poussé (E1). Une commande
   passée dans Flaix ne crée rien chez BreakEat ; la Live Activity, la note,
   la fidélité et « Je suis arrivé » en dépendent, et les trois lieux en
   production sont en Flaix. Quand le flux arrive : y brancher la Live
   Activity (le décompte est prêt) et la **note du bon de commande** (choix
   de Rémi : la note porte sur la commande remontée — match, heure, numéro).
   Contexte : `brain/FRONTIERE_FLAIX_OPS.md`.
   **Le calendrier Flaix lu par BreakEat** (fin de la double saisie) : le
   cahier des charges à transmettre au développeur Flaix est prêt —
   `brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md` (recommandé : le flux B).
   **La passerelle d'accès Flaix — ⏸️ EN ATTENTE, NE RIEN DÉVELOPPER** (consigne
   de Rémi, 10/11) : ouvrir Flaix depuis le tableau de bord sans se reconnecter.
   Spécifiée en section D du même cahier des charges (D1 lien signé à usage
   unique, D2 chiffres Flaix affichés dans BreakEat). On attend : le feu vert
   de Rémi, son choix D1 seul ou D1 puis D2, et la route + une clé de test
   côté Flaix (par canal sûr). Côté BreakEat, rien n'est commencé.
   **Le lien calendrier Flaix (option A) — ⏸️ EN ATTENTE du point de Rémi avec
   son développeur (10/11)**. Le souhait : un seul lien Flaix par lieu, qui
   ouvre la page Flaix rassemblant tous ses événements, pour ne plus rien
   retaper. Décidé : A maintenant, **B à demander aussi** au développeur Flaix,
   **C (iCal) en option** (« Ajouter les matchs à mon agenda » pour les
   supporters). Accepté par Rémi : le calendrier BreakEat est remplacé par
   celui de Flaix ; logos et affiches se font dans Flaix ; « À ne pas
   manquer » se remplit à la main (des matchs datés sans lien Flaix
   remontent bien, même en continu).
   ⛔ **NE PAS basculer un lieu Flaix en « Ouvert en continu » aujourd'hui** :
   l'écran Saison (`apps/mobile/src/screens/saison.screen.tsx`) n'a PAS de
   bouton « Commander » sans match daté — `saisonDuLieu` écarte le contenant
   permanent, `selection` reste nul, l'écran dit « Ce lieu prend les
   commandes en continu » et le client est bloqué. Même impasse pour tout
   lieu en continu (restaurant), Flaix ou non.
   Deux petits travaux proposés, **à ne lancer qu'après le feu vert** :
   1) l'écran Saison d'un lieu en continu montre un bouton « Commander » qui
   ouvre son lien (le calendrier Flaix) — indispensable pour l'option A ;
   2) une case « Message d'information » sur le lieu (ex. « La commande ouvre
   2 h avant chaque match »), affichée sur sa carte dans l'app — `ordersOpenAt`
   ne vaut que pour les matchs datés.
   **Tout piloter depuis Flaix (section E du cahier des charges, 10/11) — ⏸️ on
   y revient ensemble.** Rémi veut que le responsable de lieu travaille dans
   Flaix seulement. Il faut DEUX API, une par sens : Flaix construit E1 (ses
   commandes remontent chez BreakEat), BreakEat construit E2 (chiffres de
   l'app lus par Flaix) et E3 (campagnes et apparence pilotées depuis Flaix).
   ⚠️ **Jusqu'au 21/11, une campagne lancée par un lieu Flaix n'atteignait
   personne** (corrigé en 1.7.42 : serveur en ligne le 21/11, app à mettre
   à jour — voir la note du 21/11) : `scheduled-push.service.ts` (`destinataires`) cible les
   clients qui ont une `Order` dans le club, et les commandes Flaix n'en
   créent pas ; les favoris vivent sur le téléphone, le serveur ne les
   connaît pas. Correctif possible sans Flaix (≈ 1 jour) : remonter les
   favoris au serveur et cibler « a commandé OU a mis en favori ». ✅ Serveur
   en ligne le 21/11 (1.7.42) ; mise à jour à distance de l'app à lancer.
   **LE PLAN DE DÉVELOPPEMENT DES API FLAIX ↔ BREAKEAT** (validé par Rémi le
   10/11, **à lancer APRÈS son point avec son développeur** — rien avant) :
   0. **Le point avec le développeur Flaix**, cahier des charges en main
      (`brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md`, sections B et E
      surtout). En ressortir : ce que Flaix livre (B, E1, l'étiquette
      `[#breakeatId]`), ses dates, une adresse de préproduction, et les clés
      de test **par canal sûr**. Trancher : le responsable de lieu travaille-
      t-il dans Flaix seulement (alors D devient inutile) ?
   1. ✅ **SERVEUR EN LIGNE le 21/11 (1.7.42, `108b02a`), app à mettre à jour** — BreakEat,
      sans attendre Flaix : favoris remontés au serveur, campagnes ciblant
      « a commandé OU favori » (ADR-0013,
      `brain/taches/2026-11-21-favoris-serveur-campagnes.md`). Débloque les
      campagnes des lieux Flaix pour les supporters connectés.
   ⚖️ **« Qui dit prête » — TRANCHÉ par Rémi le 11/11 : l'opérateur, À LA
      MAIN, dans Flaix.** Pour une commande Flaix, `ORDER_READY` FAIT FOI et
      doit sonner tout de suite. La garde actuelle de `statutAffiche`
      (« Flaix ne dépasse pas le comptoir BreakEat ») ne vaut QUE pour les
      commandes servies au comptoir BreakEat : à l'arrivée de E1, une
      commande portant un `flaixOrderId` doit prendre l'état de Flaix tel
      quel, sinon « prête » resterait bloquée (aucun comptoir BreakEat ne la
      fera avancer).
   2. **BreakEat reçoit E1 (1 à 2 j, dès que Flaix l'envoie)** : les commandes
      Flaix créent leur trace chez BreakEat → « Mes commandes », « ta commande
      est prête », Live Activity, note, fidélité, et campagnes vers ceux qui
      ont commandé. Ajouter l'étiquette `[#breakeatId]` aux liens de commande.
   3. **BreakEat lit le flux B (1 à 2 j)** : les matchs arrivent tout seuls,
      fin de la double saisie et de l'option A provisoire.
   4. **BreakEat ouvre E2 puis E3 (4 à 6 j)** : chiffres de l'app lus par Flaix
      (comptage de « Commander » à ajouter), puis campagnes et apparence
      pilotées depuis Flaix, avec une limite de notifications par lieu.
   5. **D (passerelle)** : seulement si le responsable garde aussi le tableau
      de bord BreakEat.
   Règles : une clé par sens, limitée aux lieux autorisés ; des NOMBRES
   seulement vers Flaix (aucune liste de clients sans contrat de traitement
   des données) ; une panne d'un côté n'arrête jamais l'autre.
6. **Courriels (Brevo)** — ⏸️ **reporté, gardé ici** (Rémi, 21/11) — à faire par Rémi : compte Brevo, DNS de
   `breakeatapp.com`, `MAIL_PROVIDER=brevo` / `MAIL_API_KEY` / `MAIL_FROM`
   sur Railway. Puis vérifier `/auth/password-reset/available` = `true`, et
   ajouter Brevo à la politique de confidentialité §5 (`documents-legaux/`).
7. ✅ **Données de production — faites par Rémi le 21/11** (déclaré par
   Rémi, pas relu en base) : l'événement « test » renommé, nom et adversaire
   des deux matchs du Vélodrome remis dans l'ordre, des matchs programmés pour
   l'Aréna et les Spartiates.
8. **Revue Apple** — compte de revue au nom de Rémi (identifiants dans
   App Store Connect et la Play Console, **jamais** dans le dépôt). Notes : Flaix est un
   logiciel de **la même société** ; l'app vend des **biens physiques**
   (3.1.3(e)) ; parcours Dôme → Moto Cross X → « Au plus vite » ; carte de test.
   Texte complet : `brain/livrables/stores/fiche-stores.md` (hors dépôt).
9. **Android — ce qui reste** : essai sur un vrai téléphone (point 2). Pour
   mémoire : clé d'importation `F8:C8:BD:86:29:3F:1C:1E:9F:AB:04:F0:E7:B3:3A:DB:33:77:D0:08`
   (EAS, créée le 21/08/2026), **acceptée par Google le 17/11** ; canaux
   `beta` → test interne, `production` → production en brouillon ; Firebase
   `com.shapper.breakeat` (projet `482274786646`, `GOOGLE_SERVICES_JSON` en
   variable EAS) ; **pas de compte de service Play** (vérifié le 21/11) :
   l'`.aab` se dépose à la main dans la Play Console.
10. **Favoris entre appareils** — le téléphone reste l'original. Depuis la
    1.7.42, le serveur en reçoit une copie (client connecté, après la mise à
    jour de l'app), mais il ne la renvoie pas : un autre appareil ne les
    retrouve pas encore.
11. Petits points de l'audit : cœur écrasé pendant le premier chargement des
    favoris ; actions GitHub en Node 20 à monter ; compilation de l'admin
    à surveiller sur la CI.

### Pièges du moment

- **Essayer la fête des Éclairs (07/12, ADR-0024)** : elle ne se joue qu'à une
  HAUSSE du solde depuis la dernière lecture de CE téléphone ; la toute
  première lecture mémorise seulement. Pour la rejouer à l'aperçu web :
  `localStorage` → `volt_soldes_vus:<id du compte>` avec un solde plus bas.
  Sur téléphone : attendre un vrai gain (commande remise).
- **La vidéo `kling_…mp4` à la racine et `breakeat_avatars_claude_code.zip`**
  ne sont pas suivies par Git : ne jamais les commiter ; les écarter le temps
  d'une mise à jour à distance (EAS refuse un dossier non propre), ou publier
  avec `EAS_NO_VCS=1` si le code suivi est propre et poussé (15/12, 1.7.167).

- **Vocabulaire de la console (16/11)** : « point de retrait » = la **buvette**
  (`Supplier`) ; « comptoir de retrait » = le **`PickupPoint`** où l'on
  récupère. Un point de retrait se crée **seulement** dans Configuration →
  Points de retrait, rejoint d'office les événements à venir, et se
  **désactive à la main, événement par événement** (ADR-0009).
- **Un lieu BreakEat s'ouvre et se ferme tout seul** (chaque minute) : un
  événement en **brouillon** passe Actif à l'heure où la commande ouvre ; un
  club qui veut garder un événement fermé le laisse… en **pause** ou
  **annulé**, pas en brouillon. Le statut d'un point de retrait est
  **global** : l'ouvrir pour un événement l'ouvre partout.
- **« Au plus vite » = aucun créneau** (ADR-0011). Le comptoir reçoit des
  commandes sans heure : il les sert dans l'ordre. Un créneau terminé n'est
  plus proposé ni accepté — le créneau « Mi-temps » de Moto Cross X a une fin
  au 31/12, c'est pour cela qu'il reste visible.
- **Paiement en mode test en production** jusqu'à la sortie des stores :
  ne rien publier avant le passage de Stripe en production (ADR-0012, point 1
  ci-dessus).
- **Stores** : Google Play a la **publication gérée** — ce qui est validé
  attend le clic de Rémi. App Store : les captures se déposent dans l'onglet
  « iPhone avec Dynamic Island (écran moyen) » en **1206 × 2622** (les
  1320 × 2868 y sont refusées) ; des images **grisées** sont héritées d'une
  autre taille et ne se suppriment pas là.
- **Créer un lieu = back-office → Organisations → « + Nouveau lieu »** (lieu + accès du
  responsable en un écran). **Toute la programmation** (événements, liens Flaix, adversaires,
  photo, fidélité…) se fait dans le **tableau de bord du lieu** ; le super admin y entre par
  « Programmer ce lieu → ». La page « Liens de commande » du back-office n'existe plus.
- **Un stade se règle « Par événement »** : en « Ouvert en continu », les champs par match
  (lien, adversaire, blason, affiche) n'existent pas.
- **Panier : le créneau ne change plus après le début du paiement**, et deux
  « Payer » simultanés ne retiennent qu'une fois (audit Codex du 10/11,
  `brain/audits/AUDIT_2026-11-10_codex-multi-lieux-charge.md`). Capacité non
  certifiée : pilote sur un lieu, banc de préproduction avant d'annoncer
  des milliers de commandes BreakEat.
- **La découverte des lieux est en cache 15 s** (`CACHE_LIEUX_MS`, `0` l'éteint) : un lien Flaix
  corrigé ou un club suspendu se voit dans l'app après au plus 15 s. La commande, elle,
  n'est jamais en cache. Audit : `brain/audits/AUDIT_2026-11-09_chirurgical-charge-flaix.md`.
- **Mises à jour à distance (EAS Update)** depuis la build 41 : **se publient depuis GitHub**
  (Actions → « Mise a jour a distance » → Run workflow), PAS depuis le poste : la préparation
  du paquet iOS demande 2 à 3 Go, et l'ancien poste n'en avait que 0,6 de libre (« out of
  memory » le 09/11). Le nouveau poste (16 Go) pourrait sans doute le faire, mais ce n'est pas
  essayé : le workflow reste le seul chemin.
  Prérequis : le secret `EXPO_TOKEN` dans le dépôt. Les réglages (serveur, Google) sont repris
  du profil `beta` d'`eas.json`, jamais retapés. **Tout changement natif** (icône, écran
  d'ouverture, permission, module natif, Live Activity) → **monter `version`** dans
  `app.config.js` avant la build, sinon la mise à jour partirait vers des builds qui n'ont
  pas le code natif attendu.
- **La page Flaix intégrée accepte le HTTPS hors de Flaix et l'annonce** (bandeau « Paiement
  sur <domaine> » avec cadenas, `apps/mobile/src/lib/navigation-flaix.ts`, audit du 09/11,
  constat 1). **Pas encore constaté sur un vrai paiement**, d'après la documentation (point F
  de l'audit, confié à Rémi ; échéance d'origine : le 22/11). À faire sur l'iPhone (build 46) :
  ouvrir un lieu Flaix, aller jusqu'au paiement, payer (c'est Flaix qui encaisse, en vrai : un
  petit montant). Si un bandeau « Paiement sur … » apparaît, Flaix redirige vers son
  prestataire, et le paiement doit aboutir. Sans bandeau, Flaix encaisse chez lui. Si le
  paiement est bloqué ou que la page reste blanche, envoyer une capture et l'heure exacte.
- **Lire la CI après CHAQUE poussée.** Elle a été rouge trois jours sans que
  personne ne la regarde. Sans connexion GitHub, l'API publique répond
  (60 lectures par heure).
- **Un test de date se construit à l'heure LOCALE** (`new Date(a, m, j, h)`)
  et se vérifie en `TZ=UTC` : la CI tourne en UTC, le poste à Paris.
- **Traduire un message d'erreur = chercher qui l'attend**, y compris dans
  `backend/test/integration/` (base réelle, lancés par la CI seulement).
- **La CI Linux reste la référence pour l'export web** : sur l'ancien poste,
  OneDrive et le magasin pnpm local (`UNKNOWN: stat`, `unable to open
  database file`) faisaient échouer des choses qui passaient sur la CI. Le
  nouveau poste est hors de OneDrive (`C:\dev\breakeat-admin`) ; l'export web
  n'y a pas encore été essayé.
- **Une route Nest littérale se déclare AVANT `:id`** (`a-venir` avant
  `:eventId`).
- **`eas submit` se lance à la main** après chaque build iOS
  (`eas submit --platform ios --profile beta --id <build>`).
- **Mémoire du poste** : le nouveau poste a 16 Go (21/11), la suite Jest
  complète peut tourner. Si la mémoire manque malgré tout : `tsc`, `eslint` et
  `jest` séparément, `-i` et `NODE_OPTIONS=--max-old-space-size=1000`
  (CLAUDE.md § 7).
- **La fiche d'un événement lit `venue.flaixEnabled`** : sur un lieu Flaix,
  ses réglages Break Eat sont masqués exprès.
- **`liens-commande-flaix.tsx` n'existe plus que dans l'admin** (la copie du
  back-office est supprimée le 10/11 : toute la programmation se fait dans le
  tableau de bord du lieu).
- **La pastille du bandeau orange (écran Saison) change selon le lieu, et
  c'est voulu** — sauf un défaut (constaté par Rémi le 10/11, pas corrigé) :
  commande ouverte → rien ; lien Flaix collé mais pas encore ouvert → « La
  commande ouvre à 08:00 » ; pas de lien collé → « Prochain match … » ; rien
  → « Aucun match programmé ». ✅ Le jour est dit depuis la 1.7.11
  (`quandLaCommandeOuvre`) : « aujourd'hui / demain / ven. 13 nov. à 08:00 ».
- **« Ta commande est prête » SONNE depuis la 1.7.14 (11/11)** — la SEULE
  étape qui sonne. `LiveActivityService.annoncerCommandePrete` : la Live
  Activity est mise à jour AVEC alerte (écran allumé, son) ; si aucune
  activité n'est atteinte (Android, refusée), UNE notification classique
  (`data.type = 'order_ready'`, l'app ouvre « Mes commandes »). Les autres
  étapes restent silencieuses (push par étape retiré le 07/09, il doublait la
  Live Activity). Flaix qui dit « prête » avant le comptoir ne sonne pas
  (`statutAffiche`). Pour les commandes Flaix : dès que E1 arrive.
  **Durable depuis la 1.7.16** (audit Codex) : promesse écrite dans la
  transaction (`orders.ready_announce_due_at`), bail de 2 min, rattrapage
  `@Cron` chaque minute, 5 essais, `ready_announced_at` empêche la double
  sonnerie. Toucher la notification : traité une fois, puis effacé.
- **L'icône iOS — NE PAS REVENIR EN ARRIÈRE (validée par Rémi le 11/11, build
  44).** iOS 26 habille toute icône PNG ordinaire de reflets, d'ombre et d'un
  dégradé : sur l'aplat orange, le B paraissait flou (builds 42 et 43) alors
  que le fichier était net. La seule parade est le format **Icon Composer** :
  `apps/mobile/assets/breakeat.icon/` (`icon.json` : fond blanc plein, calque
  `b.png` — le B à 66 % sur fond transparent —, `specular: false`,
  `shadow.kind: none`, `translucency.enabled: false`, `glass: false`), branché
  par `ios.icon` dans `app.config.js`. L'`icon` racine (`icone-app.png`) ne sert
  plus qu'à Android et au web ; Android garde son premier plan à 44 %
  (`icone-android-premier-plan.png`). **Pour changer l'icône :** refaire
  `Assets/b.png` (même cadre 1024, fond transparent), garder `icon.json`, et
  c'est un changement NATIF → monter `version` + nouvelle build.
- **Test instable `temps-reel-multi-instances` › « SANS canal commun »** : a
  échoué une fois en CI le 10/11 (commit `871d5ff`, documentation seule) puis
  est repassé au vert sur `6d90cfa` sans changement de code. Si ça revient,
  regarder les ports fixes 45021/45022 et les `close()` non attendus dans
  `afterEach`.
- **`@bacons/apple-targets` utilise des paquets qu'il ne déclare pas**
  (`@expo/plist`, `@expo/image-utils`) : ils sont déclarés pour lui dans
  `pnpm-workspace.yaml` (`packageExtensions`). Après toute mise à jour Expo,
  `npx expo config --type prebuild` doit réussir.

---

## 🗄️ ÉTAT AU 06/09/2026 — historique, dépassé (voir « État au 09/11 » au-dessus)

**Le parcours de commande fonctionne de bout en bout**, vérifié en réel sur le
web : panier → paiement Stripe → commande créée → visible dans « Mes commandes »
ET sur le poste opérateur de la bonne buvette.

Ce que ça a demandé, et qui explique l'état actuel :

| Ce qui bloquait | Où c'était | Corrigé |
|---|---|---|
| Le stock refusait des commandes DÉJÀ PAYÉES | `orders.service` | 06/09 |
| La clé Stripe appartenait au compte encaisseur | configuration | 06/09 |
| Le retour de paiement atterrissait sur l'accueil | liens de l'app | 06/09 |
| Le panier restait plein après paiement | app web | 06/09 |
| Le poste filtrait sur une buvette périmée | poste opérateur | 06/09 |

**Stripe est en mode TEST** (`sk_test_…`). Aucun paiement réel n'est encaissé.
Le serveur l'annonce au démarrage, avec l'identifiant du compte plateforme :

```
Stripe en mode TEST — aucun paiement réel ne sera encaissé.
Stripe — compte PLATEFORME : acct_XXXX
```

Cette seconde ligne compte : le compte du club, affiché dans **Encaissement**,
doit être DIFFÉRENT. Stripe refuse un virement d'un compte vers lui-même, et son
refus ne dit pas lequel des deux est mal renseigné. La page Encaissement affiche
les deux côte à côte.

**Un compte Stripe par CLUB**, créé dans Encaissement. Le compte par buvette a
existé (cas d'un exploitant tiers) : il est retiré, les colonnes restent en base
annotées INERTES.

**Chaque opérateur tient UNE buvette**, rattachée dans le back-office → Équipe.
Le poste ne permet plus d'en changer, et un compte non rattaché ne voit rien.

**La build TestFlight est la 15** (17/09/2026) : produits manquants dans
« Mes commandes » et dans le widget, ouverture de « Mes commandes » au toucher
de la notification, correction de la déconnexion au retour de Stripe. La 14
avait apporté la cloche de notifications et l'inscription par Apple ; la 13 a
été refusée par Xcode (capability Sign in with Apple absente du profil).

**Les notifications ont un destinataire, enfin.** `expo-notifications` n'était
pas installé et `apiRegisterPushToken` n'avait aucun appelant : les campagnes
partaient vers zéro appareil (`envoyé à 0 appareil(s)` dans les journaux). Le
jeton s'enregistre désormais après connexion, chaque envoi archive le message
pour ses destinataires, et la cloche lit ce compte au serveur.

**« Continuer avec Apple » est branché.** Google attend ses identifiants
clients ; **Facebook ne le sera pas** — son jeton ne certifie pas l'adresse, et
rattacher une inscription rapide à un compte existant sur une adresse non
certifiée donnerait le compte d'un client à qui saurait en déclarer l'adresse.

## ⛔ UNE MIGRATION ÉCRITE À LA MAIN SUIT LA BASE, PAS PRISMA — 25/10/2026

**La production est restée à l'arrêt du 23 au 25 octobre** à cause d'un seul
fichier : `20261023_note_de_commande`. À retenir avant d'écrire la prochaine
migration SQL à la main.

```
ERROR:  foreign key constraint "order_ratings_order_id_fkey" cannot be implemented
DETAIL: Key columns "order_id" and "id" are of incompatible types: text and uuid.
```

**Prisma rend `String @default(uuid())` en TEXT. Cette base déclare ses clés
en UUID** — `orders`, `users`, `suppliers`, `organizations`, `venues`, toutes,
depuis `20260527_phase5_stripe_connect`. Le schéma Prisma dit le type du
LANGAGE ; le SQL doit dire celui de la COLONNE. Écrire la migration en
suivant le défaut de l'outil, c'est écrire contre la base.

Ce n'est pas qu'une contrainte qui saute : **Postgres refuse de comparer
`uuid` et `text`**, donc des colonnes TEXT cassent toute jointure vers les
tables existantes — souvent bien plus tard, dans un écran de lecture.

**Ce qu'on a appris sur la panne elle-même :**

- `P3009` au démarrage = une migration antérieure est marquée en échec et
  bloque toutes les suivantes. L'API ne se met jamais à écouter, le
  healthcheck échoue, et **Railway laisse l'ancienne version servir** — d'où
  une API qui répond parfaitement tout en ignorant le code récent.
- **Prisma exécute chaque migration dans une transaction** : un échec en
  cours de fichier annule tout. Il n'y a pas de table à demi créée à
  nettoyer. (`applied_steps_count = 0` le confirme dans `_prisma_migrations`.)
- La réparation tient en deux gestes : marquer la migration annulée
  (`UPDATE "_prisma_migrations" SET rolled_back_at = now() WHERE
  migration_name = '…' AND finished_at IS NULL`, ou
  `prisma migrate resolve --rolled-back …`), puis **reconstruire** — un
  « Redeploy » rejoue la MÊME image, donc la même migration cassée.
- Des déploiements marqués **SKIPPED** ne sont pas une panne : les
  `watchPatterns` de `railway.json` ne surveillent que `/backend/**`, et un
  commit qui ne touche que `apps/` est ignoré à juste titre.

**La parade, désormais systématique** : avant de pousser une migration écrite
à la main, la rejouer sur un Postgres vierge —

```bash
docker run -d --name mig -e POSTGRES_PASSWORD=test -e POSTGRES_DB=breakeat -p 55432:5432 postgres:16-alpine
cd backend && DATABASE_URL="postgresql://postgres:test@localhost:55432/breakeat?schema=public" npx prisma migrate deploy
```

Toute l'histoire des migrations s'applique en quelques secondes. Ça aurait
coûté une minute et évité deux jours d'arrêt.

`migrer.sh` n'a PAS été modifié : il échoue toujours fort sur une migration
fautive. Une reprise automatique aurait caché ce défaut au lieu de le dire.

## 🚀 DÉPLOIEMENT DES FRONTENDS — un seul chemin depuis le 26/10/2026

**`deploy-frontends.yml` a été supprimé.** Il déployait `admin` et `operator`
sur Vercel via la CLI, en parallèle de l'intégration Git de Vercel qui fait
déjà exactement la même chose.

Deux chemins pour la même mise en ligne, dont un cassé : il échouait sur
`Project not found` — des identifiants de projet périmés — pendant que
l'intégration Git déployait normalement. C'est ainsi qu'on l'a vu : le
workflow était rouge au moment même où le panneau Deployments affichait
`breakeat-admin` et `breakeat-operator` déployés avec succès.

**Qui déploie quoi, désormais :**

| Application | Chemin |
|---|---|
| admin, back-office, operator, mobile (web) | intégration Git de Vercel, automatique |
| backend | Railway, sur `watchPatterns: /backend/**` |
| app native iOS | EAS, à la demande |

**Trois secrets GitHub ne servent plus** et peuvent être retirés :
`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_ADMIN`,
`VERCEL_PROJECT_ID_OPERATOR`. Les laisser ne casse rien, mais un secret qui ne
sert plus finit par faire croire qu'il sert.

> Un second chemin de déploiement ne double pas la fiabilité : il double les
> endroits où chercher quand ça casse, et personne ne sait lequel a fait quoi.

## 🔎 L'AUDIT CODEX — état au 30/10/2026

Deux documents dans `brain/audits/` (à la racine jusqu'au 11/11) :
`AUDIT_CHIRURGICAL_REPRISE_2026-10-26.md` (le
constat) et `REVERIFICATION_AUDIT_2026-10-27.md` (Codex a revérifié son
propre audit sur le code corrigé). **Le second remplace le premier** pour
tout ce qu'il revérifie.

### Corrigés — 14

| | |
|---|---|
| P1-1 | test d'intégration obsolète — + garde-fou : `test/` était hors du typecheck |
| P1-3 | une panne Redis coupait les routes protégées |
| P1-5 | **l'outbox** — plus rien ne se perd pour l'opérateur |
| P1 (rev.) | le dépôt n'était pas dans la transaction — il l'est |
| P1 (rev.) | deux instances rejouaient la même ligne — `FOR UPDATE SKIP LOCKED` |
| P1 (rev.) | **600 req/min par IP cassait les stades** — coupe-circuit réglable |
| P1 (rev.) | un accès retiré ne coupait qu'à la reconnexion — une minute désormais |
| P2-1 | l'ardoise ne se coupait que pour tout le monde |
| P2-2 | une socket pouvait marteler la base sans limite |
| P2-3 | un super-admin ne pouvait pas écouter une buvette |
| P2-5 | `/health` ne vérifiait rien — `/ready` le fait |
| P2-6 | une build Vercel sans adresse d'API partait quand même |
| P2-7 | Postgres 16 en local, 18 en production |
| P2 (rev.) | la borne des 30 salons ne tenait pas sous la rafale |
| P3-3 | `sentAt` posé même sur un échec total |

### Écarté après vérification — 1

**P1-2** : le build de l'app opérateur n'est pas cassé. `turbo build` rend
5 succès sur 5, et le fichier prétendu introuvable existe. On ne fabrique pas
un correctif pour un défaut qu'on n'arrive pas à voir.

### Décidé, et assumé — 2

- **`/ready` n'est surveillé par personne, et c'est voulu.** Railway continue
  d'interroger `/health` : un hoquet de base ne doit pas faire tuer un
  conteneur qui vend très bien. `/ready` se consulte quand on doute.
- **« Livré » veut dire « émis », pas « reçu ».** L'outbox garantit que
  l'émission part ; elle ne prouve pas qu'un navigateur l'a reçue. La
  relecture REST du tableau de bord reste le filet de ce dernier mètre.

### Toujours ouverts

| | Pourquoi ça attend |
|---|---|
| ⛔ **« Mot de passe oublié » attend une clé de courriel** | Le parcours est écrit, testé et déployable — **mais il ne part aucun courriel tant que trois lignes manquent** : `MAIL_PROVIDER` (`resend` ou `brevo`), `MAIL_API_KEY`, `MAIL_FROM`. Sans elles, `/auth/password-reset/available` répond `false` et l'app n'affiche pas le lien : c'est volontaire, promettre « vérifie tes courriels » sans pouvoir en envoyer est pire que l'ancien message d'attente. **Le domaine de `MAIL_FROM` doit être VÉRIFIÉ chez le fournisseur** (SPF/DKIM), sinon le message part en indésirable — c'est la première chose à regarder si le parcours ne marche pas. Compter une demi-heure, dont l'essentiel en DNS |
| **P2** inscription par SMS/OTP | **à décider** : ce n'est pas un défaut, c'est une fonction que personne n'a spécifiée. Si elle est voulue : envoi, codes hachés, limites par numéro, et vérification du téléphone — qui permettrait alors de le rendre unique, ce qu'on refuse tant qu'il n'est pas vérifié |
| **P2** panier mobile non persisté | un seul état Zustand pour tous les lieux, remis à zéro au chargement d'un événement. Naviguer vers un autre lieu pendant la composition efface le panier. **Décision à prendre** : un panier par événement et par stand, ou un avertissement avant de le jeter |
| **P2-4** lectures non bornées | l'export CSV appelle la même fonction que l'écran : plafonner tronquerait le fichier client **en silence**. Vraie pagination, backend + interface : une demi-journée propre |
| **P2** rattrapage à 200/min | 10 000 événements en attente mettraient ~50 min. À mesurer en situation avant de dimensionner |
| **P2** intégration de l'outbox | les tests sont unitaires. Manquent : rollback métier + outbox ensemble, deux ouvriers concurrents, crash après commit |
| **P2** charge réelle | 25 000 destinataires validés en écriture ≠ 10 000 clients connectés qui commandent. Aucune affirmation de capacité tant que ce n'est pas mesuré |
| **P3-1 / P3-2** | dépendances et plugin ESLint Next — cosmétique |

## 🔓 SUJETS OUVERTS — à reprendre (liste tenue au 17/11/2026, ligne Rewards au 07/12)

Ce qui a été décidé mais pas fait, ou fait mais pas encore éprouvé. **Tenir
cette liste à jour : elle est le premier endroit à relire en reprenant.**

| Sujet | Où on en est | Ce qui manque |
|---|---|---|
| **Rewards — programme de fidélité « Éclairs »** (05/12) | Cahier de Rémi rangé dans `brain/rewards/` ; audit de phase 0 écrit (`AUDIT_PHASE_0.md`) ; décision ADR-0021 (après deux corrections de Rémi) : **gain = total TTC de la commande Flaix × barème du lieu**, à la « remise », une fois par jeton, annulé si la remise est défaite (pas de remboursement en V1) ; **plan et portefeuille par lieu** ; éclair à côté de l'avatar ; récompenses = **un chemin** (comme un jeu vidéo) : des étapes à totaux d'Éclairs, chacune débloque un produit, on avance sans dépenser ; à la buvette le client touche « Utiliser », un QR code apparaît (15 min), l'opératrice le scanne (page dans `apps/operator`) et **remet** ; le client ne valide rien. Demandes à Flaix prêtes pour la V2 (`MESSAGE_FLAIX.md`) : **ne pas envoyer** | Au bout du chemin : un nouveau tour (Rémi). Tout personnalisable par le lieu (nom, étapes, seuils, produits, images, couleurs). Rémi : le design de l'écran (il y travaille), les étapes de chaque lieu ; trancher l'économie (1 % rendu au barème proposé : une boisson ≈ 42 matchs) et les arbitrages (audit § 9). Limite levée le 07/12 : le Dôme ne gagnait rien parce que la clé Flaix n'y avait pas accès (BUG-2026-085, résolu chez Flaix). **Étape 1 construite le 05/12 (1.7.143)** : total TTC sur le suivi, portefeuille par lieu et saison, crédit à la remise (balayage chaque minute), console « Rewards », écran du lieu, éclair — serveur en ligne (`13850cd`), **mise à jour à distance publiée le 05/12**. Pour essayer : ouvrir le programme d'un lieu dans la console, commander depuis l'app, faire marquer « remise ». Ensuite : étape 2 — **révisée le 06/12 : des paliers où l'on dépense ses Éclairs quand on veut**, frise, produits au choix, « Utiliser » (mise de côté 15 min), « Remettre » (débit). **Fait depuis** : étape 2 (1.7.145), avatars par exploits (1.7.151, ADR-0022), **VOLT** (1.7.152, ADR-0023 : nom, carte membre lue en lecture seule au comptoir, blasons par palier), **fête des Éclairs** et mot VOLT de Rémi (1.7.153, ADR-0024), tout publié ; **téléphone du comptoir** (1.7.171, ADR-0030 : la carte scannée par un téléphone autorisé décompte, sans compte BreakEat). **Reste** : voir la fête et la carte sur téléphone ; un vrai scan de la carte au comptoir avec un téléphone autorisé ; la mise à jour à distance de la 1.7.171 ; Apple et Google Wallet (Pass Type ID, compte émetteur, à fournir par Rémi) ; réconciliation au-delà de 14 jours et échéance de saison à l'écran (audit Codex du 06/12) ; un signal temps réel si la relecture chaque minute pèse |
| **CA et commandes Flaix au back-office** (08/12, ADR-0026) | 🟢 **Rallumé le 14/12 (1.7.164)** : remises depuis le 01/12/2026, même règle que les écrans du club (`flaix/ventes-flaix.ts`) ; les chiffres officiels Flaix (`HISTORIQUE_FLAIX_*` + `VENTES_FLAIX_DEPUIS`) restent possibles. Avant : ⏸️ **Mis de côté par Rémi le 08/12** : le code est en ligne mais ÉTEINT (aucune commande Flaix comptée tant que `VENTES_FLAIX_DEPUIS` n'est pas posée sur Railway) ; la 1.7.157 avait compté des commandes d'essai (le Mans) | Les KPI officiels Flaix de Rémi : CA TTC, CA HT (ou TVA par taux), nombre de commandes, date et heure d'arrêt, lieux couverts → `HISTORIQUE_FLAIX_*` + `VENTES_FLAIX_DEPUIS`. Avant d'allumer : comment exclure les commandes d'essai passées après la date (comptes d'essai ?). Panier moyen recalculé, pas saisi |
| **Photo de profil perso** (05/12) | Avatar aux initiales livré en 1.7.142 (choix de Rémi) | Pour la build 1.1.7, décidé par Rémi : `expo-image-picker` (natif → monter `version`), usage `avatar` au dépôt R2, colonne `users.avatar_url` (migration ; une colonne texte, sans clé étrangère), « Changer ma photo » au profil, photo dans `AvatarClient`. Sur le web, le dépôt marcherait sans build. |
| **`breakeatapp.com` en attente chez Cloudflare** (04/12) | Le domaine a été AJOUTÉ au compte Cloudflare (sans doute en cherchant un domaine pour les images, le 01/12), jamais déplacé : il reste chez Wix (`ns12`/`ns13.wixdns.net`), e-mails chez Google (`aspmx.l.google.com`, dont `contact@breakeatapp.com`, qui envoie les codes de connexion). Cloudflare envoie des rappels « not benefiting from our network ». Les images passent par `breakeat-media.com`, pas par ce domaine | **Ne PAS changer les serveurs de noms** (site Wix et e-mails coupés au moindre enregistrement oublié, pour aucun gain). À faire par Rémi, plus tard : tableau de bord Cloudflare (adresse tapée, pas les liens du mail) → `breakeatapp.com` → bas de l'aperçu → « Remove site from Cloudflare ». Sans effet sur le domaine ni sur `breakeat-media.com` |
| **Sauvegarde nocturne** | ✅ Automatisée le 25/10 (GitHub Actions, chiffrée) ; **restauration réelle réussie le 11/11** depuis un artefact de nuit (BUG-2026-015), essai relancé le 1er de chaque mois | Un stockage SÉPARÉ de Railway et de GitHub reste conseillé |
| **Apple Pay** | Retiré proprement de l'app (phase 40) | Créer un identifiant marchand `merchant.com.breakeat.app` À PART, son certificat Stripe, puis reposer `APPLE_MERCHANT_ID`. ⚠️ Ne JAMAIS activer le certificat de `merchant.com.shapper.breakeat` : ça révoquerait celui de l'app publiée |
| **Sécurité, points 4 et 5** | Les trois premiers verrous sont posés (phase 42) | Verrouillage temporaire après plusieurs échecs de connexion, et confirmation d'adresse e-mail |
| **Remboursements** | ✅ **Bouclés le 01/10 (phase 55).** `charge.refunded` est traité : la commande passe en `REFUNDED` ou `PARTIALLY_REFUNDED`, recalculé depuis TOUTES ses lignes de paiement (une addition partagée en compte une par convive). 7 tests unitaires + 7 sur base réelle. L'ardoise, elle, rembourse depuis le 30/09 | À éprouver sur la cible : un remboursement réel en mode test Stripe. La mécanique, elle, est en place et testée |
| **Parrainage** | Partage de lien et QR en place (phase 44) | Trancher l'économie : points de fidélité, remise portée par le club, ou rien. La récompense sortirait de ta poche — les produits appartiennent aux buvettes |
| **Notifications** | Cloche corrigée (phase 52), build 21 envoyé | À ÉPROUVER en vrai : envoyer une campagne, app en arrière-plan, puis relire les journaux Railway (`Push token enregistré…`, `Expo push: N envoyés…`) |
| **Lien calendrier Flaix (option A)** | ⏸️ En attente du point de Rémi avec son développeur (10/11). A maintenant, B aussi, C en option | ⛔ Écran Saison sans bouton « Commander » pour un lieu en continu : à corriger AVANT de basculer un lieu. Plus la case « Message d'information ». Détail dans « Ce qui reste », point 5 |
| **Campagnes des lieux Flaix** | ⚠️ N'atteignent personne (aucune `Order` BreakEat sur un lieu Flaix, favoris gardés sur le téléphone) | ✅ Favoris au serveur + cible « a commandé OU favori » **serveur en ligne le 21/11 (1.7.42, `108b02a`, ADR-0013) ; mise à jour à distance de l'app à lancer** ; puis E1 côté Flaix. L'envoi immédiat du back-office suit (BUG-2026-038, 1.7.43, serveur en ligne le 21/11, `95310f1`) |
| **Gouvernance technique** (document `BRAT_EAT_MASTER_ENGINEERING_GOVERNANCE.md`, 11/11) | ✅ **Intégrée le 11/11, en 5 commits** : `CLAUDE.md` (racine) ; `brain/BUGS_ET_INCIDENTS.md` ; `brain/DECISIONS/` (ADR 0001 à 0008) ; `brain/ARCHITECTURE.md` et `brain/AGENTS.md` réécrits depuis le code ; `brain/taches/` (modèle + premier compte rendu) ; `brain/SECURITE.md` ; `brain/DEPLOIEMENT.md` ; audits de la racine → `brain/audits/`, documents dépassés → `brain/archives/`. Tout reste dans `brain/` (ADR-0008) | Hors documentation, conseillé : dépôt privé (reporté), préproduction, Railway qui attend la CI, Dependabot. ✅ Restauration depuis une sauvegarde de nuit réussie le 11/11 (essai mensuel automatique) |
| **Passerelle d'accès Flaix** | ⏸️ **Gelée le 10/11 par Rémi** — spécifiée seulement (cahier des charges Flaix, section D) | Feu vert de Rémi, choix D1 seul ou D1 puis D2, route et clé de test côté Flaix. Rien à coder d'ici là |
| **Liens Flaix** | Saisis depuis la liste des événements (toute la saison d'un coup) **ou** depuis la fiche d'un match, même terminé (06/11) | Les coller à la main, un par match, tant que Flaix ne les pousse pas |
| **Envoi EAS** | L'envoi automatique restait en file depuis les builds 19-21 | Toujours `eas submit --platform ios --profile beta --id <build>` à la main — c'est ainsi que la build 37 est partie le 06/11 |
| **Sortie 1.1.3 (iOS build 46, Android code 7)** | En examen chez Apple et Google depuis le 17/11, publication manuelle (ADR-0012) | ✅ « Burger King » supprimée, ✅ mise à jour à distance du 17/11 publiée ; reste : validations, puis Stripe en production, puis Rémi publie. Détail : « Ce qui reste », point 1 |
| **Stripe en production** | ⚠️ Production en **mode test** | Clés live + webhook live sur Railway (Rémi), « Encaissement » refait en live par chaque club, Apple Pay live, un vrai paiement vérifié. AVANT toute publication sur les stores |
| **Ouverture automatique (ADR-0009)** | En ligne depuis le 16/11 (`7ce410e`) | À observer sur un vrai événement d'un lieu BreakEat : journaux Railway « Ouverture automatique : … » à l'heure d'ouverture, « Fermeture automatique : … » à la fin |
| **Capacité** (audit Codex du 17/11) | **Non certifiée** : aucun test au-delà de 500 utilisateurs / 20 tableaux. Les défauts de code relevés sont corrigés (1.7.41) | Pilote sur un lieu BreakEat, journaux sous les yeux ; puis banc de charge progressif sur une préproduction (BUG-2026-014). Tableau opérateur sans pagination (BUG-2026-037). **N'annoncer aucun chiffre de capacité au lancement**. Commandes Flaix (30/11, 1.7.99) : ~300 suivies en préparation par instance sans retard ; au-delà, voir avec Flaix (lecture groupée, webhook ou débit convenu) |
| **Connexion par SMS** | Le téléphone est facultatif et **non vérifié** ; la connexion se fait par e-mail, Apple ou Google | Question produit pour Rémi : la connexion par SMS est-elle exigée ? (audit Codex, pas un défaut) |
| **Interrupteurs de la console** | Seul « Partager l'addition » est réellement branché | Ne pas s'en servir comme coupe-circuit ; brancher module par module si besoin |
| **Messages partagés personnel / client** | Le client est tutoyé dans l'app (1.7.39) ; certains messages du serveur servent aussi les consoles (compte archivé, code de réinitialisation, courriels) et restent vouvoyés | Trancher avec Rémi : un message par public, ou tutoiement partout |
| **Audit — les 5 P1** | ✅ Corrigés le 30/09 (phase 53) et migrations passées sur la base cible le 01/10 | — |
| **Audit — second passage (phase 55)** | ✅ Corrigés le 01/10 : l'envoi d'ardoise interrompu ne reste plus bloqué en SENDING (lien écrit dans la transaction + ronde de rattrapage qui rembourse), `charge.refunded` est enfin traité (le bandeau bleu de l'app pouvait s'afficher, rien n'écrivait jamais `REFUNDED`), et le contenant dormant disparaît aussi des LECTURES publiques | — |
| **CI — premier passage** | Poussé le 06/10 avec l'accord du propriétaire. Les builds ont été vérifiés AVANT le push : backend (`nest build`), app client web (`expo export`), admin, operator et back-office (`next build`) — tous verts | **Lire le résultat de la CI** dans l'onglet Actions (job `integration` : sa première exécution réelle). Je n'ai pas pu le lire depuis la session : la lecture de l'état GitHub a été refusée par le garde-fou. Il faut autoriser `gh` dans les permissions pour que je le fasse |
| **Tests d'intégration** | ✅ **12 suites / 117 tests** verts sur base réelle le 05/10 — trois passages consécutifs — et **lancés par la CI** (job `integration` : Postgres 16 + migrations de production). Quatre fichiers ajoutés : ardoise (index unique, revendication, reprise après interruption), invariant du registre de fidélité, lecture publique du contenant dormant, et remboursements | Pour les relancer à la main : démarrer `breakeat_audit`, puis depuis `backend/` → `DATABASE_URL_TEST=postgresql://audit:audit@localhost:15432/audit pnpm test:integration` (port 15432 depuis le 05/10, voir plus bas) |
| **À éprouver sur la CIBLE** | Les scénarios sensibles sont couverts sur PostgreSQL réel, **pas** sur Railway | Après déploiement : un remboursement en mode test Stripe, et une interruption d'envoi d'ardoise provoquée |
| **Flaix Ops — 3 décisions à prendre** | Un développeur côté client prépare une API Flaix Ops. La frontière est analysée dans `brain/FRONTIERE_FLAIX_OPS.md` : très peu est à jeter, mais **trois décisions** conditionnent tout — 1) **pull ou push** (recommandation : rester en push, le webhook signé existe et ne met pas le parcours client en dépendance), 2) **le comptoir travaille-t-il dans Flaix Ops ou dans Break Eat** (pour les lieux Flaix : dans Flaix, confirmé le 11/11) (c'est elle qui décide du sort d'`apps/operator`), 3) **qui dit « prête »** (✅ tranché le 11/11 : l'opérateur Flaix, à la main — voir le plan des API) | La 3ᵉ est la seule incohérence réelle AUJOURD'HUI : le comptoir écrit `order.status`, mais la Live Activity affiche déjà « prête » sur annonce de Flaix. Un client peut donc se présenter devant un comptoir qui ne l'attend pas. À trancher avant d'écrire l'API |
| **Flaix — le cœur décisionnel** | STUB assumé : `requestSlotDecision`, `assessRush` et `requestRecommendations` rendent `null` et **n'ont aucun appelant**. Ce qui marche avec Flaix vit ailleurs : le webhook signé (Live Activity) et le lien vers le rapport d'événement | Rien à faire tant que l'API Flaix n'existe pas. Le jour venu : un appelant doit traiter `null` comme « pas d'avis » et poursuivre — un parcours de commande qui ATTEND Flaix s'arrêterait le jour où Flaix tombe |
| **Audit — les 9 P2** | ✅ Corrigés le 01/10 (phase 54) : portée buvette du stock et des créneaux, journée locale contre UTC, modèles récurrents bornés au conteneur permanent, périmètre du chiffre d'affaires unifié, session du back-office renouvelable, invitation transactionnelle, journal webhook réclamé en une instruction, identifiants Flaix bornés à la commande | — (tests d'intégration lancés le 05/10, voir la ligne « Tests d'intégration »). Le détail des neuf défauts est dans `brain/audits/AUDIT_2026-09-30_par-phase.md` |
| **Audit — les P3** | ✅ **Soldés.** Les CINQ paquets ont des tests : back-office (12), admin (10), operator (12) — session, renouvellement, numéro crié au comptoir, transitions. Et la CI construit enfin l'**export web** de l'app client, avec contrôle du fichier produit (phases 56 et 57) | — |
| **Audit chirurgical du 10/10** | ✅ Traité le 11/10 (phase 57) : « Mes commandes » qui ne faisait rien, Flaix activable sans parcours, `flaixTakeover` qui éteignait le lieu, Flaix qui dépassait le comptoir, port du script local, lint propre, contradictions de ce fichier | — |
| **⚖️ Mentions légales et confidentialité** | ✅ Écran « Informations légales » dans l'app, textes dans `documents-legaux/` | **Ajouter Brevo** à la politique de confidentialité §5 le jour où les courriels sont activés |
| **Dette : `visites`** | L'API calcule encore les passages | Plus aucun écran ne les affiche. À retirer si rien ne les reprend |
| **Dette : PDF en base** | Contrats en `BYTEA`, 10 Mo max | Tenable à ce volume. À déplacer vers un stockage objet si les clubs en déposent beaucoup |
| **Courriels (Brevo)** | Code prêt, fonction masquée : `MAIL_*` absents de Railway | Compte Brevo + DNS de `breakeatapp.com` + trois variables, par Rémi. Voir « Ce qui reste », point 6 |
| **Android — Play Store** | ✅ Clé d'importation acceptée, 1.1.3 (code 7) en examen (17/11) | Essai sur un vrai téléphone Android (connexion Google, paiement, « prête ») |
| **Favoris entre appareils** | Gardés sur le téléphone depuis le 06/11 ; **copiés au serveur** depuis la 1.7.42 (client connecté, une fois l'app mise à jour) | Relire la copie du serveur sur un autre appareil (le serveur ne la renvoie pas encore) |

---


## 📅 LE CALENDRIER DE LA SAISON — ÉCRIT le 26/10/2026, à éprouver en vrai

**Spec : `brain/CALENDRIER_SAISON.md`. Code : phase 70 du CHANGELOG.**

Toucher un lieu ne va plus DIRECTEMENT chez Flaix : il ouvre la **saison du
lieu** — un ruban de blasons, un par match à domicile, groupés par mois. Le
match touché s'écrit en entier dans la carte du bas, avec le bouton.

Vérifié en faisant tourner l'app (bundle web + fausse API locale) : le ruban,
le repli en initiales, le choix d'un match, « Commande ouverte », « La commande
ouvre à 08:00 le jour du match », et le lieu dont la suite n'est pas programmée.

### Ce qui reste à faire, dans l'ordre

1. **Relancer Railway.** L'API répond 404 depuis l'expiration de l'essai : sans
   elle, rien de tout ça n'est testable sur un vrai téléphone.
2. **Passer la migration** `20261026_adversaire_du_match` (deux colonnes
   nullables sur `events`, rien à réécrire).
3. **Saisir un adversaire** dans le back-office, sur l'écran des événements :
   le nom et le blason sont sur la même ligne que le lien Flaix.
4. **Build EAS** et retour d'usage.

### Le point à savoir avant de saisir

**Il n'y a pas de téléversement d'image dans Break Eat** — ni ici ni ailleurs :
tous les logos du produit se saisissent en ADRESSE (`https://…/logo.png`). Les
blasons adverses doivent donc être hébergés quelque part avant d'être collés.
L'adresse doit être en **https** : iOS refuse le http simple, et un blason en
http ne s'afficherait sur aucun iPhone — le back-office le refuse à la saisie
plutôt que de laisser un trou le jour du match.

### Les règles posées, à ne pas défaire

- **Domicile uniquement.** Les événements appartiennent au LIEU : les
  déplacements n'y sont pas, et ne doivent pas y entrer. Un match affiché sans
  commande possible est une promesse en l'air.
- **Une seule vue.** Pas de bascule grille/liste : les deux menaient au même
  objet (le nom ne tient pas dans une case de 60 px).
- **La commande part d'UN SEUL endroit**, le bouton de la carte. Toucher un
  blason ne fait que choisir.
- **Ce qui ouvre, c'est LA COMMANDE** (`Venue.ordersOpenAt`, réglé une fois par
  LIEU) — jamais les buvettes, jamais les créneaux de retrait, qui vivent chez
  Flaix et peuvent y changer sans que Break Eat l'apprenne.

---


## 🔐 SÉCURITÉ — fait le 18/09, et ce qui reste

**Fait et vérifié en production** : limitation de débit (deux compteurs — large
par IP, serré par ADRESSE E-MAIL sur l'authentification, parce qu'un stade
partage une IP), en-têtes `helmet`, `trust proxy`, Next.js 15.5.25 (deux failles
critiques corrigées). Détail : `ENGINEERING_MANUAL.md`, phase 42.

**Déjà en place avant cet audit**, et qui n'a pas eu besoin d'être touché :
argon2, jetons de renouvellement hachés en base avec rotation, validation
stricte des entrées, erreurs muettes en production avec référence, CORS fermé,
webhooks signés, aucun secret dans le code, aucun téléversement de fichier.

**À FAIRE, demandé et mis de côté le 18/09 :**

1. **Verrouillage temporaire après plusieurs échecs de connexion.** La
   limitation de débit freine déjà (8 essais par quart d'heure et par adresse) ;
   un verrouillage explicite, avec un message qui le dit au client, va plus loin.
2. **Confirmation d'adresse e-mail.** Aujourd'hui, n'importe qui peut créer un
   compte avec l'adresse de quelqu'un d'autre. Ça compte particulièrement ici :
   la règle de réinscription après archivage repose sur l'adresse. C'est le plus
   gros des deux — il touche le parcours d'inscription.

### ⛔ SAUVEGARDES — constaté le 18/09/2026 : il n'y en a AUCUNE d'automatique

Railway → Postgres → Backups affiche **« No backup schedule »**, et la mention
« Backups and point-in-time recovery are only available for customers on the Pro
plan ». La seule copie existante, « Pre-Security-Patch Backup », datait de
**27 jours** — prise par Railway pour SA maintenance, pas pour nous, et rien ne
garantit qu'elle reste.

**Traduit en clair : si la base est perdue aujourd'hui, c'est un mois de
commandes, de comptes et de comptabilité qui disparaît.** Tout le reste de la
sécurité protège d'une intrusion ; ceci protège d'une perte, qui est
irréversible.

### ✅ AUTOMATISÉ LE 25/10/2026 — reste DEUX secrets à poser

`.github/workflows/sauvegarde.yml` tourne chaque nuit à 03h00 UTC, et à la
demande (Actions → Sauvegarde de la base → Run workflow) **avant un événement
ou une migration délicate**. Il appelle le script du dépôt, chiffre le résultat
en AES-256, efface le clair, vérifie que le fichier pèse quelque chose, et le
dépose en artefact GitHub pour 90 jours.

**Chez GitHub, pas chez Railway, et c'est le point** : une copie rangée chez
l'hébergeur de la base partage son sort — incident de facturation, suspension,
fausse manœuvre sur le projet.

**Le workflow est INERTE tant que ces deux secrets ne sont pas posés**
(Settings → Secrets and variables → Actions) :

| Secret | Contenu |
|---|---|
| `DATABASE_URL_SAUVEGARDE` | Railway → Postgres → Variables → `DATABASE_URL` |
| `SAUVEGARDE_PASSPHRASE` | une phrase longue, gardée AILLEURS que dans GitHub |

Sans la phrase, les sauvegardes sont illisibles — **y compris par nous**.

**Répété en entier le 25/10 sur une base Docker** : sauvegarde → chiffrement →
déchiffrement → restauration dans une base vide. 45 tables, 47 migrations, les
données, les types `uuid` et la contrainte `1..5` sont revenus à l'identique.
La répétition a d'ailleurs révélé que le script n'avait **jamais tourné** :
`pg_dump` refusait le `?schema=public` que Prisma ajoute à l'adresse
(« invalid URI query parameter »). Corrigé le même jour.

**Le filet posé en attendant :** `backend/scripts/sauvegarde.js`. Il exporte la
base entière dans un fichier, passe par Docker quand `pg_dump` n'est pas
installé, refuse un fichier vide, et rappelle où ranger le résultat.

```
$env:DATABASE_URL = "postgresql://..."   # Railway → Postgres → Variables
node scripts/sauvegarde.js
```

**Vérifié le 18/09, cycle complet** : 146 commandes sauvegardées, restaurées
dans une base vide, 146 commandes retrouvées. Une sauvegarde jamais restaurée
n'est pas une sauvegarde.

**Les deux vraies sorties**, à décider :

1. **Railway Pro** — sauvegardes programmées ET récupération à un instant
   précis (PITR), c'est-à-dire revenir à la minute d'avant une fausse
   manœuvre. C'est ce que je recommande pour des données qui portent de
   l'argent : un export nocturne perd jusqu'à 24 heures, PITR n'en perd aucune.
2. **Un export automatique nocturne** que j'écris, vers un stockage séparé. Moins
   cher, mais c'est nous qui le tenons — et il faut l'essayer régulièrement.

⚠️ Un fichier `.dump` contient TOUT : comptes, commandes, comptabilité. Il ne va
ni dans le dépôt (le `.gitignore` le refuse désormais) ni dans un envoi. Il se
range ailleurs que sur la machine qu'il protège.

## 📮 SERVICE CLIENT ET PARRAINAGE — 19/09/2026

**Aide & contact** (profil de l'app) remplace l'ancien « Disponible
prochainement ». Quatre motifs — commande, paiement, compte, autre — qui
ouvrent la messagerie avec un message DÉJÀ PRÉPARÉ : l'amorce rappelle ce
qu'on aura besoin de savoir, et le pied porte le compte, l'appareil et la
version. Sans ça, chaque échange commence par « quel compte ? quelle
version ? », et une réponse qui tenait en un message en demande trois.

L'adresse est **`contact@breakeatapp.com`**, confirmée le 19/09/2026 et posée
dans `apps/mobile/src/screens/aide.screen.tsx` (constante `ADRESSE_SUPPORT`, une
seule ligne à changer). À ne jamais modifier à la légère : une adresse fausse
est pire que pas de bouton du tout — le client croit avoir écrit, personne ne
reçoit rien, et il attend une réponse qui ne viendra jamais.

**Inviter un ami** ouvre la feuille de partage du système — WhatsApp, iMessage,
mail, tout ce que la personne a déjà. Rien à intégrer.

### Le parrainage : ce qu'il faut savoir AVANT d'en décider l'économie

Ce partage ne dit pas QUI a invité QUI, et ce n'est pas un oubli : **un lien
vers l'App Store perd tout paramètre en chemin**. Apple ne transmet rien à
l'application après l'installation. Attribuer automatiquement une installation
à un parrain demande un service tiers de lien différé — payant, et qui piste
l'appareil.

La façon fiable, gratuite et honnête reste le **code que le filleul saisit**
dans l'application après son inscription.

Reste la question que tu as posée toi-même, et qui est la vraie : **une
récompense de parrainage sort de ta poche**, puisque les produits appartiennent
aux buvettes. Trois pistes, à trancher avant d'écrire une ligne :
offrir des POINTS de fidélité (le programme existe déjà, et c'est le club qui
les honore) ; faire porter la remise par le club volontaire, en échange des
nouveaux clients qu'elle lui amène ; ou ne rien offrir du tout et garder le
partage tel quel, qui ne coûte rien et fonctionne déjà.

## 📱 BARRE DU BAS — refonte du 19/09/2026

Cinq places : **Lieux · Panier — la PASTILLE — Alertes · Profil**. À gauche le
parcours d'achat, à droite ce qui appartient au client, au milieu ses commandes.

- **La cloche et le menu ont QUITTÉ le bandeau orange de l'accueil.** Ils n'y
  vivaient que sur l'écran Lieux : depuis le panier ou une commande, le client
  ne pouvait atteindre ni ses notifications ni son profil. Deux cloches sur le
  même écran n'avaient pas de sens — le bandeau ne porte plus que le lockup.
- **Deux compteurs** : les notifications non lues (« 99+ » au-delà) et le nombre
  d'articles au panier. Lus par sélecteur SCALAIRE sur les stores zustand —
  rendre un objet re-rendrait la barre à chaque changement de panier, sur tous
  les écrans.
- **La pastille porte l'éclair de la marque en VECTEUR, sur fond blanc**, et il
  prend la couleur de l'étape (orange au repos, puis jaune, orange, vert ;
  bleu si remboursé). L'éclair néon d'avant était une image : couleurs figées.
  Le tracé vient du fichier Canva du 21/09 — que Canva avait exporté en SVG
  mais avec une IMAGE dedans, donc impossible à recolorer : son contour a été
  retracé (31 sommets) et vérifié par superposition. Copie propre, réutilisable
  dans Canva : `logo/eclair-vectorise.svg`.
- **Les transitions de l'anneau et de la couleur ne passent PAS par `Animated`**
  sur le dessin SVG : sur le web, ces valeurs animées ne se mettent pas à jour
  (l'anneau restait au tiers, l'éclair restait jaune — vu dans l'aperçu web).
  `useGlissement` fait avancer de simples valeurs d'état, image par image.
  Le flottement et l'onde, eux, restent sur `Animated` : ce sont des vues.
- **Deux vues imbriquées pour la pastille**, et ce n'est pas du zèle : sur iOS,
  une ombre posée sur la même vue qu'un `overflow: hidden` est rognée avec le
  contenu. L'extérieure porte l'ombre, l'intérieure découpe l'image en rond.
- **`BOTTOM_BAR_SPACE` est passé de 123 à 120** (la pastille a maigri de 72 à
  64). Les trois constantes en tête du fichier sont la seule source du calcul :
  les changer dans `styles` sans les reporter remettrait un bouton sous la barre.

### L'anneau de suivi autour de la pastille — 21/09/2026

La pastille dit où en est la commande, depuis TOUS les écrans :
**jaune au tiers** (reçue) → **orange aux deux tiers** (préparation) → **vert
plein** (prête, avec une onde verte : le seul moment où le client doit bouger)
→ **vert plein + ✓** (récupérée) → **bleu + flèche** (remboursée en totalité).
L'éclair flotte en permanence dans son disque.

- **Paliers réels, jamais de pourcentage inventé** : on ne sait pas si une
  préparation en est à 30 ou à 50 %.
- **Deux commandes en cours** (deux buvettes) : l'anneau suit la plus AVANCÉE —
  celle qui va demander au client de se déplacer en premier.
- **Le ✓ et le bleu s'effacent dix minutes** après la dernière mise à jour de
  la commande (`DUREE_FIN_MS`).
- **Un remboursement PARTIEL ne passe pas au bleu** : la commande continue
  d'être servie. ⚠️ Aujourd'hui aucun code n'écrit `REFUNDED` — le bleu ne
  s'allumera que lorsque les remboursements seront enregistrés (Flaix ou
  webhook Stripe).
- **Le réseau ne travaille que pendant une commande en cours** : un chargement
  à l'ouverture, au retour au premier plan et après paiement ; sondage toutes
  les 10 s seulement tant qu'une commande est en cours. L'écran « Mes
  commandes » publie ce qu'il charge dans `suivi.store` : pas de double appel.
- **« Réduire les animations »** est respecté (plus de flottement ni d'onde).
- La règle vit dans `lib/suivi-commande.ts`, fonction PURE, couverte par
  `lib/__tests__/suivi-commande.test.ts` (12 essais).
- **La carte de commande a pris les mêmes couleurs** : « Reçue » en jaune au
  lieu de l'anthracite. Deux jaunes : `JAUNE` pour les traits, `JAUNE_TEXTE`
  (plus sourd) pour les libellés — le jaune vif ne se lit pas en texte.
- **Nouvelle dépendance native : `react-native-svg`** — la pastille ne
  s'affichera qu'à partir du build suivant.
- **Jest mobile réparé** : le préréglage React Native ne tournait pas avec pnpm
  (aucun test mobile n'existait). `transformIgnorePatterns` laisse désormais
  Babel transformer les modules de `.pnpm`.

## 🔢 MES CLIENTS — DES CHIFFRES QUI NE SE RECOUPENT PAS — 23/09/2026

Les cartes se chevauchaient : « Visiteurs uniques » contenait les connectés, qui
contenaient les nouveaux, qui contenaient ceux qui avaient commandé. Une même
personne pouvait apparaître quatre fois. Désormais :

- **Visiteurs anonymes** = téléphones venus SANS qu'aucun compte ne s'y connecte.
- **Clients connectés** = comptes différents vus, comptés UNE fois sur la période.
- Les deux **s'additionnent** et ne se recoupent jamais. Un téléphone qui se
  connecte en cours de route bascule du côté des connectés (test dédié).
- **Nouveaux visiteurs** et **Ont commandé** sont des détails de ces deux
  chiffres, pas des personnes en plus — l'intitulé le dit. On ne peut pas
  commander sans être connecté : « Ont commandé » ne contient jamais d'anonyme,
  et additionner les cartes compterait deux fois la même personne.
- **« Dont X nouveaux clients »** sous « Ont commandé » : ceux dont c'est la
  PREMIÈRE commande chez ce club (et non la découverte de l'app). Donnée sûre —
  les commandes existent depuis toujours, la fréquentation depuis le 18/09
  seulement. Le tableau jour par jour le montre aussi, par jour.
- **« Passages » a disparu de l'écran** : un seul chiffre par carte. La fenêtre
  de 30 min reste interne (elle dédoublonne les visites), elle n'est plus
  affichée nulle part.
- Le taux de conversion reste calculé sur les CONNECTÉS : un anonyme ne peut pas
  commander sans se connecter, l'inclure ferait baisser le taux artificiellement.
- Le tableau par lieu et le tableau jour par jour suivent les mêmes colonnes.

## 🧾 MES COMMANDES — EN COURS / TERMINÉES — 23/09/2026

Les cartes se ressemblaient toutes : une commande récupérée affichait encore les
trois étapes (Reçue · Préparation · Prête), pleines, comme une commande en
cours. Deux changements :

- **Le résumé des étapes n'apparaît plus que sur une commande EN COURS.**
  Terminée, il n'apprend plus rien et brouille la lecture.
- **La liste est coupée en deux** (`SectionList`) : « En cours », puis
  « Terminées ». Les titres n'apparaissent que s'il y a les deux — sans commande
  en cours, la liste n'est qu'un historique.

Avant, tout arrivait mélangé, la plus récente en tête : une commande récupérée
hier pouvait passer devant celle qu'on attend au comptoir.

⚠️ Changement d'app : demande une build.

## 🔔 LA CLOCHE ET LE ✓ — 23/09/2026

**La cloche restait muette.** Le compte des non-lues n'était relu qu'à la
connexion, à l'arrivée d'un push APPLICATION OUVERTE, et en revenant sur
l'accueil. Un push reçu app fermée ne déclenche aucun écouteur : le client
voyait la bannière, puis une cloche éteinte. Trois relectures ajoutées
(`App.expo.tsx`) :

- au **retour au premier plan** ;
- **toutes les 5 min** application ouverte — indispensable pour qui a REFUSÉ
  les notifications système : aucun push ne lui parviendra jamais ;
- à l'**ouverture d'une notification touchée**, quel qu'en soit le type.

La cloche elle-même s'allume (pleine + orange) dès qu'il y a du nouveau, en plus
de la pastille chiffrée : un chiffre seul se rate d'un coup d'œil.

**Le ✓ apparaît dès « prête »**, et non plus seulement à « récupérée » : c'est
le moment où le client doit savoir que sa commande l'attend. L'onde verte
distingue les deux — elle s'arrête une fois la commande retirée.

⚠️ Les deux demandent une build : ce sont des changements natifs.

## 📅 MES CLIENTS — JOUR PAR JOUR — 21/09/2026

Sous « Fréquentation par lieu », le tableau **Jour par jour** de la période
choisie : date, match(s) du jour, visiteurs (avec une barre pour repérer le pic),
nouveaux, visites, commandes, CA TTC — et le **meilleur jour** en tête (le plus de
visiteurs ; à égalité, le plus de commandes).

- **Le jour est le JOUR DE SERVICE du lieu** (bascule à 4h, heure du lieu — même
  helper que la numérotation des commandes). Découper à minuit UTC rangeait la fin
  d'un match du soir sur le lendemain.
- Commandes et CA : même périmètre que la comptabilité (payé, non annulé).
- Un match sans une visite ni une commande ne crée pas de ligne.
- **On garde « passages »** : essayé « visites », trop proche de « visiteurs » à
  la lecture. « 1 visiteur unique, 2 passages » = une personne venue deux fois
  (un passage = un téléphone dans une demi-heure).
- **Les colonnes du jour sont celles des cartes du haut** : visiteurs uniques,
  connectés à leur compte, nouveaux, ont commandé, taux de conversion — puis
  commandes et CA TTC. « Ont commandé » compte des CLIENTS, « Commandes » leur
  nombre total.
- **Avant le 18/09/2026, « Fréquentation non mesurée à cette date »** au lieu de
  zéros (`DEBUT_MESURE_FREQUENTATION`) : ces jours-là, personne ne comptait.
- La colonne « Match » n'apparaît que si au moins un jour en a un.
- **« Dont connectés » est devenu « Connectés à leur compte »** : la question a
  été posée, l'intitulé ne suffisait pas.
- **Départage des premiers lieux** : deux lieux ouverts dans la même demi-heure
  ont la même `window_start` ; PostgreSQL tirait au hasard. `created_at` tranche
  désormais — un essai passait ou échouait selon le tirage.

## 📊 RAPPORTS FLAIX — 21/09/2026

Les rapports d'événements vivent chez Flaix, derrière les identifiants Flaix du
directeur, et chaque rapport a sa propre adresse. Deux accès depuis le dashboard :

- **Menu → Pilotage → « Rapports Flaix »** : ouvre `ops.flaixlabs.com/login` dans
  un nouvel onglet.
- **Fiche d'un événement → carte « Rapport Flaix »** : on colle l'adresse du
  rapport de CE match ; un bouton « Voir le rapport Flaix » apparaît, et le match
  porte l'étiquette « 📊 Rapport Flaix » dans la liste.

À savoir :
- **Route à part** (`PATCH …/events/:id/rapport-flaix`) : la modification
  ordinaire refuse un événement terminé, or le rapport arrive APRÈS le match.
  Refusée seulement sur le contenant invisible d'un lieu ouvert en continu.
- **Seuls les liens `https://*.flaixlabs.com` passent** (`events/lien-flaix.ts`) :
  le bouton mène à une page où le directeur tape son mot de passe — un faux
  domaine qui imite Flaix (`flaixlabs.com.pirate.fr`) en ferait un piège.
  Identifiants dans l'adresse refusés aussi. La base exige https en plus.
- **Break Eat ne stocke jamais les identifiants Flaix.**
- Les routes publiques de l'app client construisent leurs réponses champ par
  champ : le lien ne sort pas vers les clients.
- Quand Flaix sera branché, le lien pourra se remplir tout seul depuis
  l'identifiant d'événement Flaix.

## 📄 DOCUMENTATION DU CLUB — 19/09/2026

Dashboard manager → **Mon lieu → Documentation**. Le club dépose son contrat
signé en PDF, le relit **dans la page** (aucun téléchargement), en garde
plusieurs, et peut en supprimer.

Ce qu'il faut savoir avant d'y toucher :

- **Le contenu vit dans la base** (`documents.content`, `BYTEA`), pas dans un
  stockage objet. Choix assumé : un contrat par club, quelques méga-octets, et
  surtout **aucune adresse publique** — la lecture passe par la même
  authentification que le reste, sans lien signé à faire expirer. Le jour où le
  volume l'exigera, seul `documents.service.ts` bougera.
- **Le type est vérifié sur le CONTENU**, pas sur ce que le navigateur annonce :
  un vrai PDF commence par `%PDF-`. Renommer un `.php` en `.pdf` ne passe pas.
- **Borne à 10 Mo posée deux fois** : dans l'intercepteur (le téléversement
  s'arrête avant de traverser le réseau) et **dans la base**
  (`documents_taille_raisonnable`), pour le jour où une route oublierait.
- **L'aperçu ne peut pas être un simple `<iframe src="…/fichier">`** : le jeton
  voyage dans un EN-TÊTE, qu'un iframe ne sait pas poser. On lit le fichier, on
  le remet au navigateur comme objet local, et on **révoque** l'adresse à la
  fermeture — sinon le PDF reste en mémoire tant que l'onglet est ouvert.
- **Réservé aux rôles de direction** (`MANAGE_ROLES`) : un contrat ne regarde ni
  le comptoir ni l'équipe marketing.

**La migration `20260919_documents` part toute seule** : Railway lance
`prisma migrate deploy` au démarrage (`railway.json`). Rien à faire à la main —
mais tant que le backend n'a pas redémarré, la page répond en erreur, la table
n'existant pas encore.

Couvert par `backend/test/integration/documents.int-spec.ts` (8 essais sur base
réelle) : contenu rendu **octet pour octet**, faux PDF refusé, et un club qui
n'atteint jamais le document d'un autre même en connaissant son identifiant.

## 🚀 QUI DÉPLOIE QUOI — vérifié le 18/09/2026

Trois chemins différents, et le confondre fait chercher une panne là où il n'y
en a pas. Un déploiement « manquant » est le plus souvent un déploiement qui
passe par un autre tuyau, ou qui n'est pas encore arrivé.

| Surface | Chemin | Déclencheur |
|---|---|---|
| API | Railway | `watchPatterns` : `backend/**` et les dépendances |
| Tableau de bord manager | GitHub Actions `deploy-frontends.yml` | `apps/admin/**` |
| Poste opérateur | GitHub Actions, second job du même fichier | `apps/operator/**` |
| **Back-office** | **intégration Git de Vercel** — PAS de workflow | tout commit sur `main` |
| App iPhone | rien d'automatique | une build EAS, à lancer à la main |

Compter en minutes, pas en secondes : le 18/09, la page « Mes clients » a mis
plusieurs minutes à apparaître après le push, et la couleur est arrivée sur les
quatre surfaces à des instants différents. **Avant de conclure à une panne, on
vérifie ce qui est SERVI** : `/health` donne le commit de l'API, et pour un
dashboard on cherche une chaîne distinctive dans le `.js` servi — c'est ainsi
qu'on a su que la page était déployée mais pas encore la couleur.

## 📊 DONNÉES CLUB — « Mes clients » (18/09/2026)

Le tableau de bord manager porte une page **Mes clients** : le club y lit son
audience et son fichier, filtre par lieu et par période, et **télécharge son
CSV lui-même**. Plus besoin que quelqu'un se connecte pour le lui envoyer.

| Ce qu'il voit | D'où ça vient |
|---|---|
| Visiteurs uniques, passages, dont connectés | table `frequentation` |
| Ont commandé, taux de conversion | commandes payées non annulées |
| Fréquentation par lieu | `frequentation` + noms des lieux |
| Fichier client (nom, e-mail, téléphone, commandes, total, panier moyen, première/dernière, lieux, produit préféré) | commandes + comptes |

**La fréquentation compte des APPAREILS, pas des personnes.** Une
réinstallation compte double, et rien n'empêcherait de fabriquer de fausses
visites : ce sont des ordres de grandeur d'audience, pas des chiffres certifiés
comme le chiffre d'affaires. La page le dit sous les compteurs — un chiffre dont
on tait les limites finit cité comme une preuve.

**Le taux de conversion ne porte que sur les visiteurs IDENTIFIÉS** (corrigé le
18/09) : parmi ceux qui étaient connectés en regardant, combien ont commandé.
Des comptes au numérateur ET au dénominateur. Le rapport « acheteurs ÷ visiteurs
uniques » divisait des comptes par des appareils — un nombre qu'on ne savait pas
lire, et qui paraissait plus faible qu'il n'était.

**Le réseau n'entre pas dans la mesure.** La clé d'installation vit sur le
téléphone : wifi du stade, 4G ou 5G ne changent rien au comptage des visiteurs.
L'adresse IP ne sert qu'à la limitation de débit, jamais à l'audience.

**Chaque lieu compte à part.** La visite comme la commande portent leur lieu,
déduit par le serveur. Un client qui commande au Vélodrome puis dans une autre
arène est compté une fois dans chacun ; il apparaît dans le fichier du club avec
les deux lieux dans sa colonne « lieux fréquentés » — et si les deux arènes sont
deux clubs distincts, chacun ne voit que la sienne.

**Le téléphone est vide pour presque tout le monde** : le champ existe en base,
mais aucun écran de l'application ne le demande. La colonne se remplira si l'on
décide un jour de le réclamer au profil.

**L'envoi de campagnes à partir de ces segments n'est PAS fait**, volontairement.
La prospection par e-mail vers des particuliers demande un accord préalable, et
commander à un stand n'en est pas un. Il faudra une case d'accord horodatée, un
export qui la respecte, et un lien de désinscription dans chaque message.

**À surveiller :** la table `frequentation` grandit avec le trafic. Une purge
au-delà de 24 mois sera à prévoir — la mesure n'a aucun intérêt rétroactif
au-delà, et c'est aussi une donnée à ne pas garder indéfiniment.

## 🔎 MÉTHODE — À LIRE AVANT DE CHERCHER UN BUG

**Devant un bug, on lit les journaux. On ne devine pas.**

Le 06/09/2026, une panne « je paie et il ne se passe rien » a occupé la journée.
Cinq hypothèses ont été poursuivies et corrigées à l'aveugle ; quatre étaient
justes et utiles, **aucune ne réglait le problème signalé**. La cause tenait en
une ligne dans Railway : `Stock row missing for product … during order creation`.

| Symptôme | Où regarder |
|---|---|
| L'app affiche une erreur, ou rien ne se passe | **Railway** → Deployments → Logs |
| Un paiement se comporte mal | **Stripe** → Développeurs → Webhooks → *Tentatives récentes* |
| Un dashboard ne charge pas | **Vercel** → Logs du déploiement |
| Un bouton ne réagit pas | **console du navigateur** (F12) |

Deux pièges à connaître :

- un **« 200 vert »** chez Stripe dit seulement que le serveur n'a pas planté,
  pas qu'une commande existe. Le bloc « Événements reçus » de la page
  Encaissement dit ce que NOUS avons reçu, et combien de paiements n'ont produit
  aucune commande ;
- une erreur affichée dans l'app porte une **`réf. xxxxxxxx`** : c'est la clé
  pour retrouver la trace complète dans Railway.

**Et vérifier le DÉPLOIEMENT avant d'annoncer « à tester ».** Un changement dans
le dépôt n'est pas un changement chez le client. Le bundle web se contrôle en
cherchant une chaîne distinctive dans le `.js` servi ; une route serveur en
l'appelant — 401 prouve qu'elle existe, 404 qu'elle manque.

## ⏭️ REPRISE IMMÉDIATE

00000000. **Les deux points du contrat Flaix, à trancher avec le développeur.**
     Sans eux, le relais marche mais l'app reste MUETTE après la commande :
     (1) l'authentification unique — un jeton court signé par Break Eat, pour
     que le client ne se reconnecte pas chez Flaix ; (2) le retour de la
     commande par webhook — sans lui, ni « Mes commandes », ni notification,
     ni Live Activity, ni décompte. Le webhook signé existe déjà côté
     Break Eat (HMAC, anti-rejeu, idempotence) : il attend un identifiant.

0000000. ✅ **RIEN À FAIRE — les migrations sont AUTOMATIQUES.**
     `backend/railway.json` lance `pnpm db:migrate:prod` avant `node dist/main`
     à chaque déploiement. Vérifié le 16/10 : la production renvoie déjà
     `flaixOrderUrl`, `commandeOuvreA` et `prochainEvenement`, en 200 — donc
     les trois migrations du jour sont passées. Les consignes précédentes
     « passer la migration à la main » étaient erronées.

000. **Purger la démonstration** — back-office → **Vue d'ensemble**. Un encart
     rouge liste les commandes `DEMO-…` par organisation (elles sont comptées
     comme payées alors qu'aucun paiement n'a eu lieu : chiffre d'affaires et
     TVA faussés). Recopier `PURGER LA DEMO`, puis purger. L'encart disparaît
     une fois fait. Remplace l'ancien point « Supprimer la commande
     `DEMO-MTBUTM82` ».

0000. **Le compte `78837af2…`** (celui qu'Apple retrouvait, archivé). Pour le
      GARDER, le réactiver dans back-office → Utilisateurs → Comptes archivés
      AVANT de retenter « Continuer avec Apple ». Sinon, la prochaine connexion
      Apple crée un compte neuf et l'ancien rend son adresse — le réactiver
      ensuite demandera de supprimer d'abord le compte neuf.

00000. ✅ **FAIT le 18/09/2026** — le statut d'organisation est désormais
       respecté : un club suspendu disparaît de la recherche, son événement
       devient introuvable, et ni panier ni paiement ne passent. Ses écrans
       d'équipe restent ouverts (les commandes payées doivent être servies),
       avec un bandeau qui l'explique. Voir `ENGINEERING_MANUAL.md`, phase 37.

00. **`APPLE_CLIENT_IDS` sur Railway** —
    `com.shapper.breakeat,com.shapper.breakeat.preview`.
    Ce n'est pas un secret : c'est le destinataire attendu dans le jeton d'Apple
    (`aud`). Sans elle, `/auth/providers` répond une liste vide et le bouton
    « Continuer avec Apple » **ne s'affiche pas** dans l'application — c'est
    voulu : un bouton visible est un bouton qui marche. Les deux identifiants
    car la build `preview` porte le suffixe `.preview` et se présente donc sous
    ce destinataire-là ; n'en mettre qu'un ferait échouer les essais TestFlight
    pendant que la production marche.

0. **`PUBLIC_API_URL` sur Railway** — `https://breakeat-admin-production.up.railway.app/api/v1`.
   Deux usages, tous deux invisibles tant qu'on teste sur le web :
   le **retour de paiement de l'app installée** (Stripe n'accepte que du http(s),
   un pont sur notre API rebondit vers `breakeat://`) et **le lien du reçu**.
   Sur le web, le retour vise le site directement et ne dépend pas d'elle — d'où
   un test web qui passe et une app native qui reste bloquée sur la page de
   Stripe. Le démarrage la réclame dans ses journaux.

1. ✅ **VÉRIFIÉ le 16/09/2026** (journal de démarrage : `bundle com.shapper.breakeat`) — **`APNS_BUNDLE_ID = com.shapper.breakeat`** sur Railway. La build TestFlight porte l'identifiant réel ; avec une autre valeur, le topic APNs ne correspond pas et **aucune Live Activity ne démarrera**.
2. ~~**La CLÉ APNs (`.p8`) doit couvrir la PRODUCTION.**~~ ✅ **FAIT le 07/09/2026** — clé recréée valable Sandbox ET Production, `APNS_KEY_ID` et `APNS_PRIVATE_KEY` remplacées. Reste à confirmer par une vraie transition de commande : plus de `BadEnvironmentKeyInToken` dans les journaux. Historique conservé ci-dessous, le symptôme étant trompeur.

   Journal Railway au moment d'une transition de commande :

   ```
   Échec d'envoi APNs (403 BadEnvironmentKeyInToken) pour l'activité …
   ```

   Ce message ne désigne PAS `APNS_ENV`, qui peut être parfaitement réglé. Il
   dit : *cette clé d'API n'est pas valable pour cet hôte*. Apple permet de
   créer une clé APNs limitée au **Sandbox** ; utilisée contre l'hôte de
   production — celui qu'exige une build TestFlight — elle est refusée à chaque
   envoi. L'activité s'affiche quand même (iOS la crée localement) mais reste
   **figée sur son premier état**.

   Le remède n'est pas une variable : recréer une clé dans le portail Apple
   (Certificates, Identifiers & Profiles → Keys) en cochant **APNs**, valable
   Sandbox ET Production, puis remplacer `APNS_KEY_ID` et `APNS_PRIVATE_KEY`.
   Le serveur nomme désormais la clé refusée dans son avertissement.

   Le `.p8` ne doit JAMAIS être collé dans une conversation ni commité.

3. ✅ **VÉRIFIÉ le 16/09/2026** (journal de démarrage : `APNs — hote PRODUCTION`) — **`APNS_ENV = production`** sur Railway. Sans cette valeur, le serveur pousse
   vers l'hôte *sandbox* alors que la build TestFlight porte un jeton de
   production : Apple rejette chaque mise à jour (`BadDeviceToken`). La Live
   Activity s'affiche quand même — iOS la crée localement — mais reste **figée
   sur son premier état**, et rien ne la termine. C'est la cause des trois
   symptômes observés le 27/08. Le serveur trace maintenant l'hôte visé au
   démarrage : la ligne `APNs — hôte …` dit lequel est utilisé.
4. **TestFlight** — App Store Connect → onglet TestFlight → remplir les *informations de test* (obligatoire), puis s'ajouter en testeur interne.
5. **Renseigner les coordonnées GPS des lieux** — sans elles, un lieu n'apparaît jamais par proximité. Il reste trouvable par la recherche.
6. **Activer l'ardoise pour la tester** : `GROUP_SPLIT_ENABLED=true` et
   `PUBLIC_WEB_URL=https://breakeat-admin-mobile-rho.vercel.app` sur Railway.
   Exige aussi des clés Stripe valides et une buvette avec un compte Connect
   actif — sans compte, la page de paiement ne peut pas s'ouvrir. À `false`,
   le bouton disparaît et le parcours normal ne change pas.
7. **Décider du sort des tables `operator_screen_templates` et
   `event_operator_screens`.** Le board opérateur est passé à trois colonnes
   fixes : l'interface et l'API de configuration ont été retirées, mais les
   TABLES restent. Les supprimer effacerait les écrans déjà enregistrés par les
   clubs — ça se décide, ça ne se fait pas en passant. Tant qu'elles existent,
   elles ne coûtent rien.
8. **Nettoyer les données de test** du wizard et de « Démo Spartiates » : événements d'abord, puis points de retrait, puis comptes.
9. **Régler la TVA des produits déjà en ligne** — toujours à faire. Toute carte saisie avant le
   01/09/2026 est à **10 %**, bières comprises : c'était le seul taux que
   l'application connaissait. Les taux de la restauration sont trois — 5,5 %
   (à emporter, produit emballé), 10 % (consommation immédiate), 20 % (alcools
   et non-alimentaire). Dashboard → **Buvettes** → une buvette : chaque produit
   porte une **pastille de taux cliquable**. Tant qu'une bière reste à 10 %, la
   page Comptabilité surévalue le CA HT et sous-évalue la TVA collectée. Les
   commandes DÉJÀ passées gardent leur taux d'origine — c'est voulu : on ne
   réécrit pas une déclaration déposée.

10. **Rattacher chaque compte opérateur à SA buvette** — back-office → **Équipe**.
   C'est désormais la seule chose qui détermine ce qu'un poste affiche : le
   sélecteur a été retiré (il permettait d'afficher un comptoir et d'en recevoir
   un autre, le serveur imposant de toute façon celui du compte). Un compte non
   rattaché ne voit rien, et l'écran le dit. **À faire avant d'ouvrir un lieu à
   plusieurs buvettes.**

11. ~~Supprimer la commande `DEMO-MTBUTM82`~~ → remplacé par la purge (point 000).

12. **Nettoyer les comptes Stripe connectés inutiles.** Il en subsiste plusieurs
    portant le même nom (« Buvette Nord » en double), créés lors d'inscriptions
    reprises. Un seul reçoit l'argent, celui affiché dans **Encaissement** ;
    chercher un paiement dans un autre fait conclure à tort qu'il n'a pas été
    encaissé. Les renommer suffit.

## 🧱 Montée Expo SDK 53 → 57 (25/08)

**React Native 0.79.6 → 0.86.2.** Apple a rejeté la soumission (ITMS-90725) :
le SDK iOS 26 est obligatoire. Or Xcode 26 ne compile pas le `fmt` embarqué
par RN 0.79. Aucun contournement — monter le SDK était la seule voie.

Trois ruptures, **toutes silencieuses** (rien n'échouait à la compilation) :

1. `@bacons/apple-targets` fait `require('@expo/plist')` **sans le déclarer**.
   Le SDK 57 ne le fournit plus par transitivité ; pnpm n'expose que le
   déclaré. Le plugin échouait *sans casser la build* → **plus de cible Xcode
   pour l'extension Live Activity**. Réparé par `packageExtensions` dans
   `pnpm-workspace.yaml`. **NE PAS RETIRER.**
2. `splash` a été retiré de la racine du schéma Expo → clé ignorée en silence,
   écran de démarrage blanc. Passe désormais par le plugin
   `expo-splash-screen`.
3. `@react-native/typescript-config` 0.86 masque le chemin profond
   `/tsconfig.json` derrière une carte `exports` → l'`extends` échouait sans
   bruit et `tsc` repartait sur ses défauts.

Une quatrième rupture n'est apparue qu'à la compilation Xcode : le podspec du
module Live Activity référençait le contrat Swift partagé par un chemin
**sortant de la racine du pod**. CocoaPods ne garantit pas les sources hors
racine — cela marchait en SDK 53, plus en 57. Le podspec matérialise désormais
lui-même la copie (voir « Pièges connus »).

✅ **SDK 57 validé de bout en bout** (25/08). React Native 0.86 compile avec
Xcode 26 — le blocage `fmt`/consteval est levé, et le rejet ITMS-90725 ne
reviendra pas. Builds 5 et 6 livrées sur TestFlight, **1.1.0 (6) installée et
testée sur iPhone**.

✅ **Géolocalisation native confirmée sur appareil réel.** Elle n'avait JAMAIS
été montée : `navigator.geolocation` n'existe pas sur natif, donc la découverte
par proximité — le parcours d'entrée du produit — était morte sur téléphone,
sans erreur pour l'expliquer. Invisible en test web, où le navigateur fournit
l'API. Pont posé via `@react-native-community/geolocation`, bridé sur
`whenInUse`.

⚠️ **Avertissements ITMS-90683 restants** (non bloquants pour les tests
internes, bloquants pour une mise en ligne publique) : Apple ne révèle ses
exigences de purpose string **qu'une par envoi**. Les clés `Always` sont
ajoutées depuis `d573bc6` — une build 7 les soldera.

Vérifié : typecheck, export web, 3 apps Next.js, 449 tests backend,
`expo-doctor` 20/21. ⚠️ **La compilation native ne se vérifie que sur EAS** :
Windows refuse de générer un projet iOS.

## 🚀 Livraison (24/08 au soir)

**Version 1.1.0 soumise à App Store Connect**, en attente de traitement Apple.
La version publiée reste la **1.0.10** (20/05/2026) : TestFlight est un canal
séparé, seuls les testeurs invités reçoivent la 1.1.0.

**L'extension Live Activity a été compilée et signée pour la première fois.**
Écrite en phase 21, elle n'avait jamais été construite. Un seul défaut à
corriger : `accentColor` masquait un modificateur SwiftUI du même nom.

Les deux cibles sont signées : `com.shapper.breakeat` et
`com.shapper.breakeat.LiveActivity`.

**Une nouvelle version ne demande plus que deux commandes** — certificats, clé
API et profils sont enregistrés chez EAS :

```
eas build  --profile beta --platform ios
eas submit --profile beta --platform ios
```

Le numéro de build s'incrémente seul (`appVersionSource: remote`). `version`
dans `app.config.js` ne bouge que pour une sortie publique.

✅ **ANDROID COMPILE** depuis le 03/11/2026 — build `b2337b52`, profil
`preview`, APK livré. C'était la 9ᵉ tentative après huit échecs.

```
eas build --platform android --profile preview   # APK, installable a la main
```

**La cause, après deux semaines de fausse piste** : `expo-store-review` était
en **58.0.2** quand tout le projet est en SDK **57**. Son
`expo-module.config.json` déclarait une publication Maven au format du SDK 58,
sans le champ `version` que le greffon Gradle de SDK 57 exige. Gradle le disait
en toutes lettres — « Field 'version' is required … missing at path:
$.modules[18] » — et le module 18 de la liste d'autolinking était bien celui-là.

**Ce que ce document affirmait jusqu'ici était faux** : « l'autolinking génère
un import vers `expo.core.ExpoModulesPackage`, cause non expliquée ». Cette
classe n'apparaît NULLE PART, vérifié en rejouant l'autolinking hors ligne. La
note a fait chercher au mauvais endroit pendant deux semaines, et surtout elle
décourageait de réessayer.

iOS ne pouvait pas révéler le défaut : une publication Maven est une notion
Android. D'où onze builds iOS réussies pendant que huit Android tombaient, avec
le même arbre de dépendances.

⚠️ **Ce qui manque encore à Android** — et aucun de ces points n'est un
blocage de compilation : `google-services.json` (donc pas de notifications
push), `google-play-service-account.json` (donc `eas submit` impossible), et
deux clients OAuth Android pour la connexion Google (paquet
`com.shapper.breakeat`, un par empreinte SHA-1, voir plus haut).

⚠️ **Et une contrainte de méthode** : cette machine n'a ni JDK ni SDK Android.
Chaque essai coûte donc une heure sur les serveurs EAS, et les logs ne se
lisent que sur le site — `eas` n'a aucune commande pour les récupérer. Les
installer ramènerait la boucle à quelques minutes.

⚠️ Dans PowerShell, **`&&` n'existe pas** : utiliser `;` ou deux commandes séparées.

## 🌐 Environnements

| | Adresse | État |
|---|---|---|
| Backend | `breakeat-admin-production.up.railway.app/api/v1` | ✅ en ligne |
| App mobile (web) | `breakeat-admin-mobile-rho.vercel.app` | ✅ |
| Dashboard manager | `breakeat-admin-admin.vercel.app` | ✅ |
| Back-office | `breakeat-admin-backoffice.vercel.app` | ✅ |
| Poste opérateur | `breakeat-operator-git-main-…vercel.app` | ✅ |
| **Staging** | — | ❌ **n'existe pas** — voir `GUIDE_DEVELOPPEMENT/ENVIRONNEMENT_BETA.md` |

`DEMO_MODE=true` en production : les commandes se créent **sans paiement**. À retirer avant tout encaissement réel.

✅ **`https://breakeat-operator.vercel.app` est autorisée** (re-vérifié le 28/08, requête preflight). Le blocage du 25/08 est levé : c'était bien un rejet CORS, jamais un mot de passe. `https://breakeat-admin-admin.vercel.app` répond également.

**Toute nouvelle adresse doit rejoindre `CORS_ORIGINS`** (Railway → Variables), séparée par des virgules, **sans slash final**. Une entrée malformée bloque silencieusement toute l'app — c'est arrivé le 24/08.

## 📱 Identifiants de build

L'app publiée sur les deux stores porte **`com.shapper.breakeat`** (« Break Eat : Click&Collect », en production depuis le 23/01/2026, ~365 installations). Le dépôt est aligné dessus depuis `bda52d2`.

- Identifiant Apple (soumission) : `6496204412`
- Extension Live Activity : `com.shapper.breakeat.LiveActivity`
- `version` = **1.1.0**, au-dessus de la 1.0.10 publiée. Apple refuse toute soumission dont la version n'est pas supérieure à celle en ligne.
- Le **numéro de build** est tenu par EAS (`appVersionSource: remote`) et s'incrémente seul. Ne pas le remettre dans `app.config.js` : il y serait ignoré, tout en laissant croire qu'il se pilote là.
- ⚠️ **Clé de signature Android non vérifiée** : Play Console → Intégrité de l'app. Si « Signature d'application Play » n'est pas activée, la clé d'origine est probablement chez Shapper — sans elle, mettre à jour l'app publiée est impossible.

## 🧱 Entrées de build — À SAVOIR ABSOLUMENT

- **Tous les builds livrés (web Vercel ET natif EAS) bundlent `apps/mobile/index.expo.js` → `App.expo.tsx`** (champ `package.json` `"main"`).
- **`App.tsx` / `root-navigator.tsx` ne sont JAMAIS livrés** (code mort). Toute modif UI/nav doit se faire dans `App.expo.tsx`.
- `EventHome` **n'est plus un stub** (`3115e05`) — le parcours de commande est enfin atteignable dans les versions livrées. `QRScanner` reste stubbé (caméra indisponible sur web).
- Garde-fou : `src/components/crash-guard.tsx` intercepte erreur au require, au rendu, ou JS fatale.

## ✅ Livré (phases 16 → 22)

- **16** — Découverte des lieux : `GET /public/venues` (Haversine), lieux privés masqués côté serveur.
- **17** — Back-office SUPER_ADMIN : clubs, lieux, utilisateurs, groupes, notifications push.
- **18** — Plan des buvettes par lieu, viewer plein écran.
- **19** — État live des commandes + « Je suis arrivé » (événement realtime dédié `customer_arrived`).
- **20** — Fidélité : activation par lieu, solde par organisation, registre immuable, gain à la récupération.
- **21** — Live Activity iOS : *backend vérifié* (APNs HTTP/2, JWT ES256, webhook Flaix signé HMAC). *Natif compilé et signé le 24/08* — reste à valider sur un appareil réel.
- **22** — **Lieux ouverts en continu** (`Venue.operatingMode`) : un restaurant ou une cantine n'a aucun événement à créer. Break Eat pose un contenant unique et invisible (`isPermanentContainer`), protégé contre toute modification. Le wizard saute alors « Événement » et « Créneaux ».
- **Environnement Beta** : profils EAS séparés, `.env.example`, mode d'emploi Railway.
- **Statistiques par période** : jour / semaine / mois, tranches vides conservées. La vue par défaut suit le rythme du lieu.
- **Gestion** : archiver ou supprimer un événement, supprimer un point de retrait, archiver un compte — chaque suppression **refusée** si des commandes existent.

## 🎯 Direction

L'app Break Eat = **porte d'entrée du click-and-collect Flaix**. Flaix gèrera événements, produits et paiement ; Break Eat garde la **relation client** — découverte des lieux, fidélité, présence, suivi live, Live Activity.

⚠️ **Point d'architecture non résolu** : le webhook Flaix exige une commande Break Eat existante (`LiveActivity.orderId` est une clé étrangère obligatoire). Sans **commande miroir**, la fidélité, « Je suis arrivé » et la Live Activity resteront éteintes sur les lieux Flaix. C'est le prochain vrai chantier.

## ⏳ Reste à faire

1. **Wizard idempotent** — mettre à jour au lieu d'empiler. Faire l'inventaire des doublons déjà créés avant de corriger.
2. **Wizard et demo-setup idempotents** — ils recréent événement, buvettes et comptoirs à chaque passage. Seule chose qui fera revenir les doublons après une remise à zéro.
3. **Commande miroir Flaix** — conditionne toute la valeur ajoutée sur les lieux Flaix.
4. **PaymentSheet mobile** — `@stripe/stripe-react-native` n'est pas installé. Le serveur est prêt : Connect en destination charges, webhook signé, idempotence par panier.
5. **`charge.refunded`** — un remboursement Stripe ne redescend pas dans Break Eat.
6. **Environnement staging** — service et base Railway séparés.
7. **Persistance des favoris** — ✅ gardés sur l'appareil depuis le 06/11 ; reste la synchronisation entre appareils.
8. **Section « À venir »** — ✅ devenue « À ne pas manquer » le 06/11, alimentée par les favoris (`GET /public/events/a-venir`).
9. **Restyler `order-tracking.screen.tsx`** — ✅ fait (thème clair, numéro de commande en grand, 4 étapes).
10. **Connexions Apple / Google / Facebook** — ✅ Apple et Google branchés et vérifiés ; Facebook écarté (son jeton ne certifie pas l'adresse).
11. **Comptoirs (`PickupPoint`)** — supprimables uniquement depuis la fiche d'un événement, donc inatteignables sur un lieu permanent.

## 🧃 Produits manquants — ce qui demande une build

Le poste (bouton « Manquant », bandeau « Hors carte »), le dashboard manager
(bouton « En vente / HS ») et le serveur sont en ligne dès le déploiement.

Côté client :
- **Live Activity** : le libellé « Produit manquant · passez au comptoir » et
  l'alerte qui allume l'écran fonctionnent AVEC la build actuelle ;
- **build 15 (livrée le 17/09)** pour : le détail rouge dans le widget et l'îlot, le
  bandeau dans « Mes commandes », l'ouverture de « Mes commandes » au toucher
  de la notification — et, déjà en attente, la correction de la déconnexion au
  retour de Stripe (phase 33).

Le remboursement d'un produit manquant se fait au comptoir : rien d'automatique.
Détail : `brain/ENGINEERING_MANUAL.md`, phase 35.

**Build 16 nécessaire** pour la Live Activity réordonnée (plus de débordement ni
de bouton vert coupé, numéro de commande à la place de l'heure) et le bandeau
dans l'écran « Suivi » (phase 36). La suppression du « Retrait prévu à 00:00 »
et le libellé court sont côté serveur : effectifs dès le déploiement.

Elle emporte aussi la phase 38 : le retour automatique dans l'app après le
paiement (l'app referme elle-même la feuille Safari dès que la commande existe),
« N° 5 » à la place de « BE-00000005 » sur l'écran de confirmation et au
démarrage de la Live Activity, et le nouveau libellé du bouton d'arrivée.
Côté serveur — donc actifs dès le déploiement, sans build : le numéro du jour
rendu à l'app et le reçu (numéro du jour + référence + adresse du client).

Et surtout la **phase 39** : le paiement ne passe plus par une page web du tout.
La feuille de paiement de Stripe s'ouvre DANS l'application. C'est la build 16
qui l'apporte — le serveur, lui, sait déjà ouvrir les deux chemins.

### ⚠️ Avant la build 16 : une variable à poser sur Railway

**`STRIPE_PUBLISHABLE_KEY`** — la clé PUBLIABLE (`pk_test_…` en test,
`pk_live_…` en production), à prendre dans le tableau de bord Stripe, à côté de
la clé secrète. Elle est publique par construction : elle ne peut qu'ouvrir un
paiement, jamais le lire ni le modifier.

Sans elle, l'app retombe sur la page hébergée — donc sort de l'application au
moment de payer. Deux façons de le voir : le journal de démarrage liste la
variable dans « Variables absentes », et chaque paiement écrit
« STRIPE_PUBLISHABLE_KEY absente ».

Vérification en une commande, une fois la variable posée :

```
curl -s https://breakeat-admin-production.up.railway.app/health
```

`"paiementNatif":true` ⇒ l'app paiera dans sa propre feuille. `false` ⇒ elle
retombera sur la page hébergée. Le champ ne montre jamais la clé, seulement si
elle est là.

### Apple Pay — les trois démarches, dans cet ordre

Le code est prêt : il s'allume dès que `APPLE_MERCHANT_ID` existe, et reste
silencieux sans lui. Ce qui manque ne peut se faire que depuis les comptes
Apple et Stripe.

**1. ✅ FAIT** — `merchant.com.shapper.breakeat` existe, créé du temps de
l'application précédente. Il porte maintenant **deux** certificats *Apple Pay
Payment Processing* :

| Certificat | Émis | Expire | Pour |
|---|---|---|---|
| ancien (Synertic) | — | 02/10/2027 | l'application précédente |
| nouveau (Notta LLC) | 18/09/2026 | **17/10/2028** | Break Eat + Stripe |

⚠️ **Deux est le maximum** qu'Apple autorise par identifiant marchand. Si un
troisième devenait nécessaire — par exemple un certificat distinct pour le mode
production de Stripe — il faudrait en révoquer un. **Ne pas révoquer l'ancien
sans vérifier** : l'application publiée sur le store (1.0.10) peut encore s'en
servir, et Apple Pay y tomberait en panne sans le moindre message.

Un certificat expiré n'affiche aucune erreur non plus : Apple Pay disparaît
simplement de la feuille. D'où les dates ci-dessus.

`APPLE_MERCHANT_ID` est posé dans `eas.json`, profils `beta` et `production`
(tous deux sur le bundle `com.shapper.breakeat`). PAS sur `preview`, qui porte
un autre App ID (`…breakeat.preview`) : la capacité devrait y être activée
séparément.

**2. Autoriser l'app à s'en servir** (Identifiers → App IDs →
`com.shapper.breakeat` → capacité **Apple Pay Payment Processing** → cocher
l'identifiant marchand → Save). EAS sait aussi le faire tout seul pendant une
build **interactive** : il lit les droits demandés et synchronise la capacité.

⚠️ Comme pour « Sign In with Apple » en septembre : cocher une capacité rend le
profil de provisionnement périmé. La build suivante doit être lancée **sans
`--non-interactive`**, sinon EAS ne peut pas en régénérer un et la build est
refusée par Xcode.

**3. Le certificat de traitement — à VÉRIFIER, pas à refaire aveuglément.**

Le certificat existant date de l'application précédente. Ce qui compte n'est pas
qu'il existe, mais **qui détient sa clé privée** : elle appartient à celui qui a
produit la demande de certificat. Si ce n'était pas ce compte Stripe, Stripe ne
peut pas déchiffrer les jetons Apple Pay, et le paiement échoue au dernier
instant — après que le client a posé son doigt.

La vérification : Stripe → Paramètres → Moyens de paiement → **Apple Pay**.
`merchant.com.shapper.breakeat` doit y figurer comme application iOS.

- **S'il y figure** : rien à faire.
- **Sinon** : ajouter l'application iOS. Stripe fournit une demande de
  certificat (`.certSigningRequest`), on la téléverse dans Apple sur ce Merchant
  ID (*Apple Pay Payment Processing Certificate* → Create Certificate), Apple
  rend un `.cer` qu'on redonne à Stripe.

**Fait le 18/09/2026** : le certificat a été produit sous l'équipe `2A5L298Q4C`
(Notta LLC), au nom de `merchant.com.shapper.breakeat` — les deux correspondent
à `eas.json`. Il ne reste qu'à le **remettre à Stripe**, sur l'écran même qui a
fourni la demande : un certificat qui reste dans le dossier Téléchargements ne
sert à rien, et Apple Pay échouerait après que le client a posé son doigt.

À vérifier **dans chaque mode** : test et production sont deux comptes distincts
aux yeux de Stripe.

**4. ⏸️ EN ATTENTE — `APPLE_MERCHANT_ID` a été RETIRÉ de `eas.json`.**

Le certificat est déposé chez Stripe mais **pas activé** : Stripe prévient que
l'activer révoquerait les certificats déjà créés sur cet identifiant marchand —
donc potentiellement celui dont se sert l'application publiée.

Tant que Stripe ne peut pas déchiffrer les jetons Apple Pay, l'app ne doit pas
le proposer : le paiement échouerait APRÈS que le client a posé son doigt. La
build 16 part donc **sans Apple Pay** — le paiement par carte, dans l'app,
fonctionne sans lui. Remettre la ligne est une manipulation d'une seconde.

### La sortie propre : un identifiant marchand SÉPARÉ

`merchant.com.shapper.breakeat` est partagé avec l'application précédente. Rien
n'oblige à le partager : un identifiant marchand par application est le cas
normal.

En créer un neuf (par exemple `merchant.com.breakeat.app`) règle tout d'un coup :
l'ancien certificat n'est jamais touché, donc l'app publiée ne risque rien ; le
nouvel identifiant part vierge, donc aucune révocation ; et la limite de deux
certificats se compte par identifiant, donc elle cesse de serrer. Côté code,
c'est une ligne dans `eas.json`.

### La marche à suivre, dans l'ordre

1. **Apple** → Identifiers → *Merchant IDs* → « + » → `merchant.com.breakeat.app`.
2. **Stripe, en mode TEST** → Paramètres → Moyens de paiement → Apple Pay →
   ajouter une application iOS, en donnant CE nouvel identifiant. Stripe rend une
   demande de certificat (`.certSigningRequest`).
3. **Apple** → le nouvel identifiant → *Apple Pay Payment Processing Certificate*
   → Create Certificate → téléverser la demande → récupérer le `.cer`.
4. **Stripe** → téléverser le `.cer` → **activer**. Cette fois l'avertissement de
   révocation ne porte sur rien : ce nouvel identifiant n'a aucun autre
   certificat.
5. **Apple** → App IDs → `com.shapper.breakeat` → capacité *Apple Pay Payment
   Processing* → cocher le NOUVEL identifiant (garder l'ancien coché ne gêne pas).
6. Reposer `APPLE_MERCHANT_ID` dans `eas.json` (une ligne), puis lancer la build
   **sans `--non-interactive`** pour qu'EAS régénère le profil.
7. Refaire 2→4 en mode **production** le jour du passage en réel.

### ⛔ Ne PAS supprimer `merchant.com.shapper.breakeat`

L'identifiant marchand n'a PAS été créé le 18/09 : il existait déjà, créé du
temps de l'application précédente. Ce qui a été créé ce jour-là, c'est un
CERTIFICAT de plus, posé dessus.

Supprimer l'identifiant reviendrait donc à supprimer celui dont se sert
l'application publiée, en emportant ses deux certificats. Révoquer un certificat
se rattrape en en recréant un ; supprimer l'identifiant, non.

| | Action | Effet |
|---|---|---|
| ❌ | Supprimer `merchant.com.shapper.breakeat` | Casse Apple Pay dans l'app publiée |
| ✅ | Révoquer le certificat du 18/09 | Retour à l'état d'avant, rien ne l'utilise |
| ✅ | Créer `merchant.com.breakeat.app` | Repart de zéro pour la nouvelle app |

### Et le certificat créé le 18/09 sur l'identifiant partagé ?

Il ne sert à rien : il n'est pas activé chez Stripe, donc aucun paiement ne s'y
réfère. Le révoquer **remet l'identifiant partagé exactement dans son état
d'avant**, et lève la seule incertitude restante (voir ci-dessous). À faire une
fois le nouvel identifiant en place, pas avant — rien ne presse.

**Incertitude levée le 18/09 par le portail Apple lui-même.** La page du
certificat porte trois boutons : *Activate*, *Revoke*, *Download*. L'activation
est donc un **acte explicite**, et Apple prévient qu'activer révoque le ou les
certificats précédents.

Deux conséquences, et elles règlent la question posée plus haut :

- le certificat du 18/09 **n'est pas activé** : c'est toujours l'ancien
  (Bruno Doucende, exp. 02/10/2027) qui chiffre les paiements de cet identifiant.
  **L'application publiée n'a donc rien subi.** Le seul fait de créer un
  certificat ne change rien — c'est l'activation qui bascule ;
- et c'est bien l'activation qui casserait l'ancienne application, puisqu'elle
  révoquerait son certificat. D'où l'identifiant marchand séparé : sur un
  identifiant neuf, activer ne révoque rien.

⛔ **Ne pas appuyer sur *Activate*** sur `merchant.com.shapper.breakeat`.

La chaîne technique, elle, est vérifiée : `expo config` confirme que le plugin
reçoit l'identifiant, que le droit iOS `com.apple.developer.in-app-payments` le
porte (c'est lui que le profil de provisionnement doit couvrir), et que `extra`
le rend lisible à l'exécution. Les trois répondent à la variable, et disparaissent
tous les trois sans elle.

## 🗃️ Archivés et supprimés — la règle

**Archiver n'est pas bannir.** Un compte archivé ne se connecte plus, mais la
personne peut se réinscrire avec la même adresse (e-mail, Apple, Google) : elle
repart d'un compte NEUF, sans l'historique ni les accès de l'ancien. L'ancien
garde ses commandes (comptabilité) et rend son adresse — le back-office
l'affiche avec « Adresse rendue ». Même chose pour le slug d'une organisation
suspendue. Détail et raisons : `brain/ENGINEERING_MANUAL.md`, phase 34.

Suite d'intégration sur vraie base — **depuis `backend/`**, le script n'existe
pas à la racine du dépôt :

```
cd backend
pnpm test:integration
```

Elle a besoin de `DATABASE_URL_TEST` et d'une base Postgres joignable (le
conteneur `breakeat_audit`, **port 15432**) — voir la phase 34 pour la monter.

⚠️ **Si les douze fichiers échouent d'un coup** avec
`PrismaClientInitializationError`, ce n'est pas le code : c'est le conteneur qui
n'a pas pu prendre son port. Windows réserve des plages dynamiques pour WSL, et
l'ancien port (55432) est tombé dans l'une d'elles le 05/10. Les plages se
voient avec `netsh interface ipv4 show excludedportrange protocol=tcp` et
**changent au redémarrage** — en cas de récidive, recréer le conteneur sur un
port hors de ces plages.

## 🍏 Ajouter une capability iOS — l'ordre compte

Ajouter `usesAppleSignIn` (ou toute autre capability) dans `app.config.js` ne
suffit pas : le **profil de provisionnement** ne la porte pas, et Xcode refuse
la build en fin de course, après l'upload et vingt minutes d'attente.

```
Provisioning profile "[expo] com.shapper.breakeat AppStore …"
doesn't include the Sign In with Apple capability.
```

L'ordre qui marche :

1. **Portail Apple** — [Identifiers](https://developer.apple.com/account/resources/identifiers/list)
   → `com.shapper.breakeat` → cocher la capability → **Save**.
2. **Relancer la build SANS `--non-interactive`.** C'est le point clé : en
   non-interactif, EAS réutilise le profil existant sans le valider. En
   interactif, il détecte « Provisioning profile is no longer valid », le
   régénère et repart tout seul — avec la clé App Store Connect déjà stockée,
   donc **sans demander le mot de passe Apple**.

Et `autoIncrement` ne recycle pas le numéro d'une build refusée : une tentative
ratée consomme son numéro pour de bon.

## 🧨 Migrations — la convention qui a coûté vingt minutes

**Les identifiants sont des `UUID`, jamais du `TEXT`.** Toutes les tables du
projet suivent `"id" UUID NOT NULL DEFAULT gen_random_uuid()`. Une clé étrangère
`TEXT` vers un `UUID` est refusée par Postgres, et l'échec ne se voit qu'en
production.

**Une migration en échec bloque toutes les suivantes** (`P3009`). Prisma
l'inscrit dans `_prisma_migrations` et refuse tout déploiement ultérieur : le
conteneur redémarre en boucle et **l'ancienne version continue de répondre**.
Symptôme trompeur : une route fraîchement poussée reste en 404 alors que le
build passe en local.

Réflexe : sonder une route livrée à la version PRÉCÉDENTE. Si elle répond, c'est
l'ancienne version qui est en ligne — la question n'est pas « où est ma route »
mais « pourquoi le démarrage échoue-t-il ». Puis lire le journal Railway.

Corriger le SQL ne suffit pas : il faut marquer la ligne annulée
(`prisma migrate resolve --rolled-back <nom>`).

## ⚠️ Dette technique et pièges connus

- **Mot de passe d'un membre** : `inviteByEmail` ne le pose qu'à la CRÉATION du compte. Pour un compte existant, passer par `POST /organizations/:id/members/:memberId/reset-password` (bouton « Mot de passe » sur la page Équipe). Réinviter un membre existant échoue sur « déjà membre » — ce n'est pas un chemin de secours.
- **Ne jamais avaler une erreur dans un `catch` vide.** L'accueil opérateur faisait `catch { setEvents([]); }` : jeton expiré, organisation inaccessible et serveur muet produisaient le même écran « aucun événement ». Le diagnostic a coûté une session entière.
- **Wizard NON idempotent** : il réutilise le lieu mais **recrée** événement, buvettes, points de retrait, catégories et produits à chaque passage. Le relancer empile des doublons et donne l'illusion que « rien ne s'enregistre » — les données le sont, dans un ensemble neuf, pendant que l'app pointe vers l'ancien.
- **Aucun repli silencieux vers `localhost`.** `NEXT_PUBLIC_API_URL` est gravée dans les trois `vercel.json` ; un filet console se déclenche dès qu'une app servie en ligne vise la machine locale. Sans lui, l'app appelle le poste du visiteur et le formulaire présente cet échec réseau comme « identifiant incorrect » — c'est arrivé, et le diagnostic a coûté une journée.
- **Jamais de `catch` vide.** L'accueil opérateur faisait `catch { setEvents([]) }` : jeton expiré, organisation inaccessible et serveur muet produisaient le même écran « aucun événement ». Distinguer « rien à afficher » de « ça a échoué ».
- **Valider AVANT d'écrire.** La création d'organisation validait les coordonnées après avoir créé le club : un échec partiel laissait un club orphelin, et la tentative suivante butait sur « ce slug existe déjà ». Une séquence multi-écritures sans transaction doit être **reprenable**.
- **Chercher les jumeaux d'un bug corrigé.** Le repli localhost avait déjà été réglé côté mobile en août ; ne pas l'avoir reporté sur les apps Next.js a coûté le même diagnostic une seconde fois.
- **`coords.ts` existe en DOUBLE** (`apps/admin` et `apps/backoffice`) — pas de paquet d'utilitaires partagé dans le monorepo. Toute correction vaut pour les deux ; chaque fichier signale son jumeau.
- **Double React (pnpm)** : singletons forcés dans `apps/mobile/metro.config.js`. **NE PAS RETIRER.**
- **Cache Metro** : `EXPO_PUBLIC_*` est inliné **et mis en cache**. `build:web` porte désormais `--clear` (`74ace4a`) — sans lui, changer une variable ne change rien au bundle, et le déploiement semble réussir tout en servant l'ancienne adresse.
- **Adresse d'API** : gravée dans `apps/mobile/vercel.json` (`05afc62`), publique par nature. `env.ts` **refuse de démarrer** une build empaquetée sans adresse explicite plutôt que de viser une IP locale.
- **Sentry** : conditionné au **jeton** (`SENTRY_AUTH_TOKEN`), pas à `APP_ENV` (`a75b1cf`). Se fier à l'environnement faisait échouer toute build « production » sans jeton.
- **Versions Expo** : toujours `npx expo install <paquet>`, jamais `pnpm add` — pnpm résout la dernière publiée, incompatible avec le SDK en place. A déjà cassé le build deux fois.
- **`packageExtensions` (pnpm-workspace.yaml)** : ajoute `@expo/plist` au manifeste de `@bacons/apple-targets`, qui l'utilise sans le déclarer. **NE PAS RETIRER** — sans lui le plugin est ignoré *en silence* et l'extension Live Activity disparaît de la build.
- **`splash`** ne vit plus à la racine d'`app.config.js` (retiré du schéma en SDK 57) mais dans le plugin `expo-splash-screen`. L'y remettre serait ignoré sans avertissement.
- **`expo-modules-core` / `@expo/config-plugins`** ne doivent PAS être des dépendances directes : le SDK les réexporte (`expo`, `expo/config-plugins`). Une copie à part diverge du SDK au premier décalage.
- **TypeScript 5.8.3 volontairement conservé** face aux 6.0.3 recommandés par Expo : les 7 paquets du monorepo la partagent. Acté dans `expo.install.exclude`.
- **Contrat Swift Live Activity** : `BreakEatOrderAttributes.swift` doit exister dans DEUX cibles. La source de vérité est `targets/live-activity/` (ramassée automatiquement par apple-targets, qui ne lit QUE son propre dossier). Le podspec en **matérialise une copie** dans `modules/live-activity/ios/` à chaque `pod install` — copie ignorée par git. Ne pas la commiter, et ne pas revenir à un chemin `../../../` : CocoaPods l'ignore silencieusement, et la build échoue sur « cannot find type … in scope ».
- **`expo prebuild -p ios` échoue sur Windows** : la validation des plugins natifs passe obligatoirement par une build EAS.
- **`Alert.alert` = no-op sur react-native-web** → utiliser `src/lib/alert.ts`. Corrigé partout dans les écrans (`320e72d`), mais le piège reste pour tout nouveau code.
- **Découverte des lieux** : deux chemins, deux seulement — proximité dans 10 km, ou recherche par mot-clé configuré sur le dashboard. Ni position ni recherche ⇒ **liste vide** (`0b67ff7`). Ne pas rouvrir un troisième chemin.
- **Catégories** : elles appartiennent à une **buvette**, pas à l'organisation (`/organizations/:orgId/suppliers/:supplierId/categories`).
- **Validation NestJS** : le pipe global tourne en `whitelist` + `forbidNonWhitelisted`. Un champ volontairement libre a besoin de `@Allow()`, sinon il est supprimé puis rejeté.
- **Contrôle défensif Stripe** : `createFromPaymentIntent` compare au **total remisé**. Le repasser sur le sous-total ferait refuser toute commande utilisant des points.
- **Fidélité** : `balance` est un cache du registre. Les mouvements passent par `increment` / `decrement` côté base — jamais par une lecture suivie d'une écriture absolue, qui perdrait un mouvement sous concurrence.
- **Montant minimum** : une remise laisse toujours `MIN_PAYABLE_CENTS` (0,50 €) à payer, seuil sous lequel le paiement refuse.
- **Migrations SQL manuelles** : les clés primaires existantes sont des `uuid`. Une nouvelle table doit utiliser `UUID … DEFAULT gen_random_uuid()`.
- **Realtime « client arrivé »** : événement **dédié**, surtout pas `order_updated`.
- Après tout changement de schéma Prisma : **arrêter le backend** (DLL Windows verrouillé) → `prisma generate` → relancer.

## 🚀 Lancer l'environnement (Windows)

```
corepack pnpm --filter @break-eat/backend start:dev    # port 3000
corepack pnpm --filter @break-eat/admin dev            # port 3001
corepack pnpm --filter @break-eat/operator dev         # port 3002
corepack pnpm --filter @break-eat/backoffice dev       # port 3003
```

Docker (Postgres/Redis) doit tourner. Base = `breakeat_dev`.

**Sur un poste neuf** : après `pnpm install`, lancer `pnpm db:generate` dans
`backend/`. Sinon le client Prisma n'existe pas et 60 suites de tests sur 81
ne compilent pas (constaté le 21/11). La liste complète d'une remise en état :
`brain/taches/2026-11-21-remise-en-etat-nouveau-poste.md`.

**Tester sur téléphone** : `eas build --profile preview --platform android` (APK, vise la production). Expo Go ne peut PAS ouvrir l'app — `react-native-vision-camera` est un module natif ; il faut un client de développement (`--profile development`).

## 🧹 Remise à zéro et suppressions

- **Vider une organisation** : back-office → Organisations → le club → section rouge en bas. Efface événements, buvettes, comptoirs, commandes et fidélité. **Conserve** le lieu (GPS, mots-clés), les accès et les groupes — sans eux, plus personne ne pourrait se reconnecter pour reconfigurer. Le nom doit être recopié à l'identique.
- **Supprimer un compte** : back-office → Utilisateurs → « Supprimer ». Refusé sur soi-même, sur le dernier SUPER_ADMIN actif, et sur tout compte portant des commandes (`Order.user` n'a pas de cascade — la base refuserait, et le CA disparaîtrait de la comptabilité). Archiver est la réponse dans ce cas.
- **Buvettes, événements, comptoirs, organisations** ont déjà leur suppression, interface comprise. Chaque suppression est refusée si des commandes existent.

## 🔑 Connexion

- **Production** : compte SUPER_ADMIN créé par amorçage (`reminotta@breakeatapp.com`). ⚠️ Retirer `ADMIN_BOOTSTRAP_SECRET` de Railway s'il y est encore.
- **Local** : `admin@breakeat.test` / `BreakEat2026!`
- **Mot de passe oublié d'un membre** : l'invitation ne pose un mot de passe qu'à la CRÉATION du compte, et réinviter un membre existant échoue sur « déjà membre ». Passer par le bouton **« Mot de passe »** de la page Équipe (dashboard manager) — il le régénère et l'affiche une seule fois.

---

## 🗄️ Historique des mises à jour

Ces notes étaient écrites en tête du fichier, une par session, et y formaient un seul paragraphe de 34 000 caractères. Gardées ici telles quelles ; l'état courant est en tête du fichier.

_Mise à jour du 2026-11-03 (**Android compile pour la première fois, et deux « corrections » d’avant-hier n’en étaient pas**. **ANDROID PASSE — 9ᵉ TENTATIVE.** `expo-store-review` était en 58.0.2 quand tout le projet est en SDK 57 : sa publication Maven, au format du SDK 58, n’avait pas le champ `version` que le greffon Gradle de SDK 57 exige, et la compilation mourait à l’évaluation des réglages, avant la première ligne compilée. Gradle le disait en toutes lettres ; on cherchait une classe fantôme. Corrigé en une ligne, et VÉRIFIÉ SANS CONSTRUIRE — relire la sortie de `expo-modules-autolinking resolve -p android` coûte dix secondes contre une heure d’essai sur EAS. APK livré (build `b2337b52`). `expo install --check` signale onze autres paquets en retard de quelques CORRECTIFS, dont `expo` lui-même (57.0.16 contre 57.0.31) : aucun n’est à un SDK d’écart, aucun n’empêche rien, et les aligner le soir où une build iOS part sur TestFlight aurait été un pari — ce rattrapage mérite sa propre session. **L’ICÔNE N’ÉTAIT PAS CORRIGÉE** : le 31/10 j’ai écrit « le même dessin, à la bonne résolution » en remplaçant un 480 par un 1024. Le fichier fourni était LUI-MÊME un agrandissement — mesuré : un aller-retour 1024→480→1024 ne le changeait que de 0,42 sur 255, donc les pixels étaient vides d’information et iOS affichait du flou. La vraie source dormait dans le dépôt : `logo/…(4).svg` porte un PNG de 1254×1254 incrusté en base64, ORANGE SUR NOIR et avec le mot « BREAKEAT » sous la marque. Masque par le canal ROUGE (la luminosité, essayée d’abord, donnait un orange délavé à 70 % d’opacité), découpe de la marque seule par la bande vide qui la sépare du texte, et réduction à 1024 — RÉDUIRE préserve la netteté. Cadrage inchangé à 0,83 : on ne change qu’une chose à la fois. **LES BLASONS NON PLUS** : passer de 0,72 à 0,94 du cercle le 01/11 n’avait presque rien changé, parce que LE DÉFAUT N’ÉTAIT PAS DANS NOTRE CODE. Mesuré sur les adresses réellement en production : le logo du PSG occupe 54 % de son fichier, Beşiktaş 53 %, dans des images de 3840×2160 ; Monaco 85 %. `contain` respectait fidèlement cette marge. `cover` rogne ce qui dépasse — et ici, ce qui dépasse EST la marge : recalculé sur les trois, aucun n’est entamé et tous passent de ~55 % à plus de 85 % du rond. Le risque est nommé dans le code : un blason collé au bord de son fichier se ferait rogner. **LEÇON COMMUNE AUX DEUX** : une retouche qui ne change rien à l’écran dit que la cause est ailleurs. Deux fois, j’ai réglé un paramètre au lieu de MESURER la donnée qui entrait. **« PAYÉ » ET « ACCEPTÉE » N’EN FONT PLUS QU’UNE** : du point de vue du client c’est le même moment, et la distinction occupait une étape sur quatre sans appeler le moindre geste. Repli par une TABLE et non par une suppression — sans elle `STEPS.indexOf(‘ACCEPTED’)` rendrait -1, et la barre de progression reviendrait en arrière au moment où le stand accepte. **LE NUMÉRO DE COMMANDE DIT SON NOM, ET EN GRAND** — suivi (encadré à 44 pt au-DESSUS de l’état), historique (« Commande n° 5 » et non « N° 5 » nu), reçu (encadré orange à 38 px, absent quand la commande n’a pas de numéro du jour). C’est le seul chiffre que le client aura à donner, au comptoir, à voix haute. **CE QUI N’A PAS ÉTÉ VÉRIFIÉ À L’ÉCRAN** : l’écran de suivi et le ruban de la saison — la machine n’a pas tenu le montage complet (base semée, API locale, export web), Docker a cessé de répondre. Le reçu, lui, a été rendu dans un navigateur, et l’icône comparée à l’œil avant/après. Avant : 2026-11-02 (**la connexion Google existe de bout en bout, et Android est enfin DIAGNOSTIQUE au lieu d’être supposé**. **GOOGLE EST COMPLET**, du jeton à la build. Le serveur savait déjà vérifier un jeton Google exactement comme un jeton Apple ; il manquait TOUT le côté app. Posé ce soir : le SDK natif (@react-native-google-signin 17), un bouton au « G » officiel dessiné en SVG, et le garde-fou habituel — un bouton visible est un bouton qui marche, ici garanti par TROIS verrous (le serveur annonce « google », les identifiants sont dans la build, et ils ont la FORME d’un identifiant Google ; ce dernier parce qu’Expo sérialise `null` en `{}`, qui est VRAI en JavaScript — le défaut qui avait déjà fait naître `identifiantMarchand`). PAS `expo-auth-session` : il repasserait par un navigateur et un rebond `breakeat://`, exactement le parcours qu’on a QUITTÉ pour Stripe. Le coût est réel et assumé — c’est un module NATIF, donc aucune build antérieure ne le porte. RIEN SUR LE WEB, et ce n’est pas un oubli : le SDK natif n’a pas d’implémentation navigateur, et le web demanderait Google Identity Services, un second chantier. VÉRIFIÉ que le paquet web construit ne contient AUCUNE trace du module natif. CONSOLE GOOGLE CLOUD : projet `breakeat-connexion` (n° 482274786646), client Web (`…-e7vefqek…`) et client iOS (`…-gocqpvlj…`), application PUBLIÉE et validée. Le client WEB est celui qui fait rendre un jeton d’IDENTITÉ, même sur iPhone — son nom trompe. Le schéma d’URL iOS est ce même client écrit à l’envers, et il va dans le GREFFON (il se pose dans la build) quand les deux autres vont dans `extra` (elles se lisent à l’exécution). `GOOGLE_CLIENT_IDS` est posé sur Railway avec les DEUX identifiants ; `/auth/providers` répond désormais `["apple","google"]`. Les trois variables de build sont dans `eas.json`, en clair et versionnées — un identifiant client OAuth N’EST PAS un secret, il est embarqué dans le binaire — et SEULEMENT sur les profils `beta` et `production` : `preview` et `development` construisent avec `.preview` et `.dev`, or un client OAuth iOS est lié à UN SEUL identifiant de paquet. Sans ces variables le bouton ne s’affiche pas du tout sur ces builds — ce qui vaut mieux qu’un bouton qui échoue. VÉRIFIÉ PAR INTROSPECTION (`expo config --type introspect`) : le schéma Google figure bien dans le CFBundleURLTypes natif. **iOS 1.1.0 BUILD 36 EST SUR TESTFLIGHT** — la première qui porte BreakEat, l’icône 1024, les affiches de concert, le calendrier retouché et le bouton Google. La PREMIÈRE tentative a échoué sans toucher au code : Apple avait publié un nouveau contrat de licence et GELAIT le compte (403, « your team’s Account Holder must agree to the latest Program License Agreement »). Impossible d’enregistrer un identifiant de paquet tant qu’il n’est pas signé — à connaître, ça reviendra. **ANDROID : LA QUESTION QUI COMMANDAIT TOUT EST TRANCHÉE.** Le titulaire du compte Play est Rémi Notta, et la **Signature d’application Play est ACTIVÉE** : Google détient la clé, mettre à jour l’app publiée est donc possible sans rien récupérer chez Shapper/Synertic. (Synertic garde un accès utilisateur au compte, `syn_android@synertic.fr`.) LES DEUX EMPREINTES, à ne plus aller chercher : clé de SIGNATURE `C6:53:D7:9C:95:B9:60:B7:68:87:8B:74:2B:D9:75:AB:B5:47:79:7C`, clé d’IMPORTATION `B4:0E:5D:E3:7C:18:C6:18:B3:89:24:33:F2:55:19:2C:E2:F6:32:4A`. Compte développeur n° 6530365775718822841. ⚠️ **LE DIAGNOSTIC ANDROID NOTÉ LE 19/10 EST FAUX** : « l’autolinking génère un import vers `expo.core.ExpoModulesPackage` » ne se reproduit PLUS. Vérifié localement et gratuitement : `expo prebuild --platform android` réussit, `expo-modules-autolinking resolve -p android` lie 21 modules et ne mentionne `expo.core` NULLE PART, et il n’existe qu’UNE copie de `expo`, `expo-modules-autolinking` et `expo-modules-core` — la piste des copies multiples ne tient pas. La 8ᵉ tentative (profil `preview`, commit 13019af) a échoué après **35 MINUTES**, donc tard dans Gradle : une build qui meurt sur la configuration meurt en deux minutes. C’est une AUTRE cause, et elle reste à lire dans les logs EAS. **ET UNE CONTRAINTE DE MÉTHODE** : cette machine n’a ni JDK ni SDK Android, donc chaque essai coûte 35 minutes sur les serveurs EAS et les logs ne se lisent que sur le site — `eas` n’a pas de commande pour les récupérer. Installer le JDK et le SDK ramènerait la boucle à quelques minutes ; c’est le premier geste de la prochaine session Android. **RESTE SUR GOOGLE/ANDROID** : deux clients OAuth Android à créer (paquet `com.shapper.breakeat`, un par empreinte) — ils ne se recopient NULLE PART, le jeton garde le client Web pour destinataire ; vérifier que le keystore EAS (`Build Credentials 3ROr_Gcg8d`) porte bien la clé d’importation ci-dessus, sinon demander une réinitialisation dans Play Console ; `google-services.json` et une clé FCM V1 pour les notifications push Android (Firebase ne sert QU’À ça ici) ; et `google-play-service-account.json` pour qu’`eas submit` fonctionne. Avant : 2026-11-01 (**le calendrier prend forme, l’affiche d’un concert existe, et le nom entre dans l’app**. QUATRE RETOUCHES DU CALENDRIER : le blason passe de 0,72 à 0,94 du cercle — 0,72 était 1/√2, le plus grand CARRÉ qui tienne dans un rond, mathématiquement prudent et visuellement timide ; « Commande ouverte » quitte le bandeau orange, parce que répéter l’état NORMAL occupait la ligne la plus lue pour une information que personne ne cherche ; le mois passe en noir avec sa majuscule, posée DANS la donnée et non par `textTransform` ; et l’heure s’écrit `08:00` et non « 8 h » — on hésite une demi-seconde entre le matin et le soir. **UN CONCERT N’A PAS DE BLASON, IL A UN FLYER** : le calendrier ne savait dessiner qu’un rond de 48 pixels, et une affiche est un portrait 2:3 dont tout le propos vit dans la hauteur — glissée dans le rond, il n’en reste que le centre. `Event.posterUrl` rejoint `opponentLogoUrl` : UN TROISIÈME CHAMP, pas un réemploi, parce que le code doit SAVOIR laquelle des deux images il tient et non la deviner à l’extension du fichier ou aux proportions, deux indices qui se trompent. Quand les deux sont remplis, L’AFFICHE GAGNE — elle a été posée pour CET événement, un blason ne désigne que le camp d’en face ; le serveur, lui, ne tranche pas et rend les deux. Dans le ruban l’affiche prend EXACTEMENT la hauteur du blason (chaque case pose sa date sous son image, une rangée désalignée se voit tout de suite) ; dans la carte elle passe à 88×132 en `contain`, rien n’est rogné — rogner couperait le titre, qui est en haut de tous les flyers du monde. Une affiche PLEINE LARGEUR a été essayée et écartée : dans une carte de 343 pixels, un 2:3 fait 514 de haut et pousse le bouton « Commander » sous le bord de l’écran. LA VALIDATION DES DEUX ADRESSES NE VIT PLUS QU’À UN ENDROIT (`events/image-distante.ts`) : https obligatoire — iOS refuse le http simple et l’image ne s’afficherait sur AUCUN iPhone — et pas d’identifiants dans l’adresse, qui partiraient dans la réponse PUBLIQUE. Le test qui compte envoie les mêmes mauvaises adresses dans les deux portes et exige le même refus. Vérifié À L’ÉCRAN avec les QUATRE cas côte à côte — blason seul, affiche seule, ni l’un ni l’autre, les deux — et le refus du http nomme l’événement ET l’affiche, pas « le logo ». **LE NOM** : « BREAK EAT » devient BreakEat, et l’icône passe de 480×480 à 1024 — elle était AGRANDIE à la construction, donc floue sur la fiche App Store et sur tous les iPhone récents. **Le renommage s’était arrêté à la porte** : huit endroits restaient, dont l’écran de connexion, la feuille de paiement Stripe (`merchantDisplayName`, lu au moment où le client donne sa carte) et surtout « Ouvre Réglages › Break Eat › Notifications » — une ligne qui N’EXISTE PLUS dans iOS depuis le renommage : on envoyait chercher un nom introuvable, l’impasse exacte déjà corrigée dans les phrases d’autorisation. Au passage, la version du pied de message au support était ÉCRITE À LA MAIN (« 1.1.0 »), donc fausse dès la version suivante : elle est lue. PAS TOUCHÉ : le nom LÉGAL — « BREAK EAT APP » est la dénomination de la SAS, la changer est une décision d’entreprise. **LA DÉCLARATION DE CONFIDENTIALITÉ APP STORE EST FAITE** (01/11) : la version 1.1.0 est créée dans App Store Connect, les dix types de données sont déclarés et publiés, et l’URL pointe sur `https://www.breakeatapp.com/rgpd`. Les deux corrections qui ont coûté le plus de temps à trouver : la localisation est une POSITION PRÉCISE et non approximative (`apiSearchVenues` envoie le GPS brut), et le CONTENU UTILISATEUR est bien collecté (`OrderReview.comment`). Flaix étant un logiciel de la MÊME société (même SIREN) et affiché DANS l’app, Apple compte ses données comme collectées par BreakEat — la politique le nomme désormais. **RESTE SUR CE CHANTIER** : un compte de test qui FONCTIONNE pour le relecteur Apple (`compte.test@test.com` n’existe nulle part dans le dépôt — c’est le premier motif de rejet), le contact de revue qui est encore celui de Shapper, et une build EAS 1.1.0 avec le nouveau nom et la nouvelle icône. **PROCHAIN CHANTIER : L’INSCRIPTION PAR GOOGLE.** Le serveur sait déjà le faire — `social-identity.service.ts` vérifie un jeton Google exactement comme un jeton Apple (JWKS, émetteur, audience) ; il manque `GOOGLE_CLIENT_IDS` côté serveur, et SURTOUT le bouton et la dépendance côté app, où rien n’existe. **ANDROID RESTE BLOQUÉ**, et le premier obstacle n’est pas du code : la CLÉ DE SIGNATURE est probablement chez Shapper — à vérifier dans Play Console › Intégrité de l’app avant d’investir quoi que ce soit, car sans elle mettre à jour l’app publiée est impossible. Viennent ensuite `google-services.json` absent (donc pas de notifications push), `google-play-service-account.json` absent (donc `eas submit` impossible) et l’échec d’autolinking non expliqué (7 échecs Android contre 4 réussites iOS). Avant, le même jour : **l'audit de mise en production, et l'écran d'interrupteurs qui manquait**. **LE MÉCANISME DES FLAGS N'AVAIT AUCUNE POIGNÉE** : `apiSetFeatureFlag` était dans le client d'API avec ZÉRO appelant. Pour couper « Partager l'addition » sur un club un samedi soir — la fonction qui REMBOURSE de l'argent encaissé — il fallait appeler l'API en ligne de commande ou écrire du SQL. Écran livré sous Système → Interrupteurs, et il est conçu à l'envers d'un formulaire : les clés viennent d'une LISTE (`lib/interrupteurs.ts`), jamais du clavier, parce qu'une faute de frappe crée une ligne que personne ne lira ; une section à part montre les lignes POSÉES EN BASE QUE PERSONNE NE LIT (l'audit le demandait explicitement) ; et l'écran NE RECALCULE RIEN — il demande l'état à l'adresse que l'application interroge elle-même. **Surtout pas `/feature-flags/resolve`** : il rend `false` quand aucune ligne n'existe, alors que sans ligne c'est la variable d'environnement qui décide — l'écran aurait affiché « inactif » pour une fonction qui marche. D'où le bandeau permanent « aucun réglage posé n'est pas éteint », et la distinction Retirer / Couper répétée jusque dans la confirmation. Vérifié dans un vrai navigateur, base semée et session réelle, en comparant chaque état à `GET /public/order-splits/enabled` : club allumé → le match hérite (Actif) ; coupé sur le match → le club reste allumé, le match Inactif ; retiré → le match réhérite. Le tableau DÉBORDAIT de la fenêtre à 1024 et à 1440, la colonne des actions hors écran : largeurs fixes et boutons qui passent à la ligne. **MESURES DE CAPACITÉ, prises sur le code du jour** (`scripts/banc-de-charge/cout-inscription.js` et `cout-commande.js`, qui n'existaient pas) : l'inscription coûte 107 ms par hachage et SATURE À 16,5/s par instance quelle que soit la concurrence — 4 fils libuv, 296 Mo de pointe, et 2 s de latence à 32 clients simultanés ; la commande tient **134/s répartie sur 30 lieux** contre 44/s sur un seul comptoir, soit **3,08× — les lieux ne se gênent PAS**, le verrou est bien par produit et par point de retrait. **CE QUE LA PRODUCTION DIT D'ELLE-MÊME** : 500 connexions de plafond dont 12 prises (48 instances possibles), Redis CONFIGURÉ ET RÉPONDANT donc plusieurs instances permises — `/ready` le dit désormais, il ne le disait nulle part et ça ne s'apprenait qu'au journal de démarrage. **L'ENCAISSEMENT PASSE PAR FLAIX** : chaque lieu a son compte Flaix et son compte Stripe. Le panier Break Eat, lui, utilise des destination charges (la clé de la PLATEFORME encaisse puis reverse au compte connecté) — donc le mode TEST/RÉEL de la clé Break Eat ne décide du revenu que pour un lieu qui ne passe PAS par Flaix. Il n'y en a aucun aujourd'hui : la production ne montre QU'UN SEUL LIEU, et il est en Flaix. **RESTE AVANT LES STORES** : ~~la déclaration de confidentialité App Store~~ — FAITE le 01/11, voir en tête ; le lien Flaix de CHAQUE match à vérifier avant le coup d'envoi (un événement sans lien rend un 409 et l'app dit « la commande de ce lieu n'est pas ouverte », ce qui est honnête mais silencieux) ; et les 30 lieux annoncés restent à CRÉER — c'est de la saisie, pas du code. Les sauvegardes, elles, sont confirmées en place. Avant : 2026-10-31 (**l'audit chirurgical V3 de Codex, et cinq défauts qui faisaient perdre de l'argent, une commande ou un horaire**. **L'INTERRUPTEUR GLOBAL NE POUVAIT PAS ÊTRE POSÉ DU TOUT** — pire que ce que l'audit signalait. Les services écrivaient par `upsert` sur une clé composée avec `(scopeId ?? null) as string` : le cast fait taire TypeScript, Prisma valide au runtime et refuse (« Argument scopeId must not be null »). `app.split.enabled`, l'interrupteur qui coupe l'ardoise — celle qui REMBOURSE de l'argent, et qu'on a tenu à pouvoir arrêter en secondes — rendait un 500. Aucun test ne pouvait le voir : les deux suites doublent `upsert` par un `jest.fn()` qui accepte tout. Et l'unicité n'était garantie par rien, deux NULL étant DISTINCTS dans un index unique PostgreSQL : index partiel ajouté, pas substitué. **DEUX BIÈRES DEVENAIENT QUATRE** si le paiement échouait une fois : l'écran synchronisait le panier par des ajouts, et `POST /carts` réutilise le panier déjà ouvert. `PUT /carts/:id/items` pose désormais le contenu VOULU, en quantités absolues. **DEUX CLIENTS PAYAIENT LA MÊME DERNIÈRE BIÈRE** : le stock était contrôlé avant Stripe, jamais retenu. Disponible = `quantity - reserved`, retenu au paiement. **Mon premier correctif était faux et le test l'a attrapé** — je comparais `reserved` LU avant, donc cinq clients retenaient sur un stock de trois ; il faut comparer la colonne à elle-même, en SQL brut. **UN CRÉNEAU CHOISI DISPARAISSAIT APRÈS L'ENCAISSEMENT** : la place était prise en créant la commande, et un créneau rempli entre-temps laissait la commande sans heure — le client l'apprenait au comptoir. Prise avant Stripe désormais. **UN VISITEUR PARTAIT CHEZ FLAIX AVEC LES ÉTIQUETTES EN CLAIR** (`phone=[#Votre portable]`) : la substitution ne se faisait que pour un client connecté, et le `#` d'une étiquette ouvre un FRAGMENT d'URL, donc tout ce qui suit n'arrivait jamais chez Flaix. La règle commune aux trois retenues (stock, créneau, points) : on retient AVANT Stripe, où refuser ne coûte qu'un message ; et on REND sur tous les chemins d'échec — paiement refusé, panier périmé, contenu modifié — sinon une étagère annoncée vide serait pleine en fin de soirée. 1 034 tests unitaires sur 72 suites, 204 d'intégration sur 25 suites, 95 côté mobile ; chaque correctif prouvé par retour en arrière. **PUIS LES CINQ P2 DU MÊME AUDIT**, le même jour. **« MOT DE PASSE OUBLIÉ » EXISTE** : le lien affichait « à venir », donc un client qui perdait son mot de passe perdait son compte. Un code à SIX CHIFFRES par courriel, pas un lien — un lien devrait rouvrir l'app depuis une messagerie, donc des liens universels chez Apple et Google ou une page web à héberger. Code HACHÉ en base, quinze minutes, usage unique, cinq essais, et toutes les sessions tombent à la reprise (on reprend un compte souvent parce qu'un autre l'avait pris). AUCUNE DÉPENDANCE AJOUTÉE : Resend et Brevo s'appellent par un seul POST. **IL MANQUE LA CLÉ D'API ET UN DOMAINE D'EXPÉDITION VÉRIFIÉ** — tant qu'ils manquent, `/auth/password-reset/available` répond `false` et l'app n'affiche pas le lien, plutôt que de promettre un courriel qui ne partira pas. Trois lignes dans `.env` (`MAIL_PROVIDER`, `MAIL_API_KEY`, `MAIL_FROM`), **à faire**. **LE TÉLÉPHONE EST NORMALISÉ EN E.164** : l'ancienne règle acceptait la PONCTUATION SEULE — neuf tirets étaient un numéro valide, des deux côtés — et l'écran exigeait 9 caractères quand le serveur en demandait 7. « 06 12 34 56 78 », « +33 6 12 34 56 78 » et « 0033612345678 » donnaient trois valeurs en base : le comptoir ne pouvait pas rapprocher un client de lui-même. Une seule fonction, écrite DEUX FOIS (serveur et app) parce qu'un paquet partagé ajouterait un lien que Metro doit résoudre — avec un test qui compare le CODE des deux copies, et qui tombe à la première divergence. **PAS D'UNICITÉ sur le numéro, et c'est un choix écrit** : un foyer partage un fixe, et un champ non vérifié rendu unique se retourne en arme (s'inscrire avec le numéro d'un autre l'empêcherait, lui, de s'inscrire). **L'ACCEPTATION DES CGU EST CONSERVÉE** : la case cochée ne quittait pas le téléphone, alors que les CGU affirment la recueillir à l'inscription. On enregistre la VERSION LUE et la date — celle du serveur, une horloge de téléphone se règle à la main — et une contrainte de la base interdit l'une sans l'autre. Nullable pour les comptes antérieurs et pour Apple/Google : une preuve fabriquée serait pire qu'une preuve absente. **L'INSCRIPTION CONCURRENTE REND UN CONFLIT** : `create` lit, calcule Argon2 — plusieurs dizaines de millisecondes — puis insère ; deux requêtes franchissaient la lecture ensemble et le `P2002` du perdant remontait en 500. Le client lisait « Erreur inconnue » pour une adresse déjà prise. Et l'app reconnaissait le conflit AU TEXTE (« already exists », « conflict ») quand le serveur répond « Email already in use » : elle lit le CODE HTTP désormais. **LE FLAG PAR ÉVÉNEMENT EST RÉSOLU AVEC LE CONTEXTE** : le serveur savait résoudre événement > club > global, l'affichage ne lui passait rien. Un club dont l'ardoise venait d'être ACTIVÉE voyait le serveur accepter pendant que le bouton restait caché ; coupée, le bouton restait visible et le refus n'arrivait qu'au clic. **RESTE OUVERT** : l'inscription par SMS/OTP n'existe pas — ce n'est pas un défaut mais une fonction absente, **à décider** ; le panier mobile est unique en mémoire et s'efface au changement d'événement ; `ClientsService.lister` et l'export CSV restent sans pagination (P2-4, reporté sciemment) ; `assertEncoreSurBreakEat` recharge les événements du lieu à chaque panier ; 85 alertes de dépendances à vérifier chemin par chemin ; le banc de charge ne mesure ni Stripe ni les sockets. Avant : 2026-10-30 (**la journée de la mise en charge, et trois défauts qui perdaient de l'argent ou des commandes**. LE CALENDRIER DE LA SAISON est livré — matchs À DOMICILE uniquement, un seul ruban, pas de décompte de buvettes, et le vocabulaire arrêté : c'est LA COMMANDE QUI OUVRE (`Venue.ordersOpenAt`), pas les buvettes ; Flaix tient les créneaux de retrait. Le lien Flaix part TOUJOURS de « Commander ». **LE FILET DE L'OPÉRATEUR** : chaque annonce temps réel est déposée dans `realtime_outbox` et rejouée — avec un BAIL de 120 s (deux répliques rejouaient la même, le comptoir sonnait deux fois) et une colonne `sequence`, parce que `created_at` s'égalise dans une transaction ET que `UPDATE … RETURNING` ignore l'`ORDER BY` du sous-select. Trouvé par le test, pas par la lecture. **MESURÉ, PAS ESTIMÉ** — 50 lieux, 1 950 événements sur un PostgreSQL jetable : le passage vers Flaix tient 427 req/s (le chemin le MOINS cher de l'application, les 20 000 commandes relayées sur dix minutes occupent 8 % d'une instance) ; l'inscription plafonne à 14,5/s et la concurrence n'y change RIEN — c'est `argon2`, coûteux par conception, donc 3 instances pour 20 000 inscriptions en dix minutes. La découverte chargeait TOUS les événements de CHAQUE lieu à chaque requête : bornée à une saison, +78 % de débit. Détail dans `backend/scripts/banc-de-charge/LISEZ-MOI.md`. **LE DRAPEAU FLAIX NE VIVAIT QUE DANS L'ÉCRAN DE DÉCOUVERTE** : le serveur ne refusait RIEN. Une vieille version de l'app ouvrait un panier Break Eat sur un lieu dont le club ne tient plus la carte. Une seule règle désormais (`modeDeCommande`), appliquée à l'ouverture du panier ET au paiement — avec le repli qui sauve un club en pleine bascule : basculé sans lien utilisable, il garde sa vente. **TROIS DÉFAUTS D'ARGENT ET DE COMMANDES**, corrigés le 30 : le `checkout` ne vérifiait PAS le stock (le commentaire affirmait le contraire) — un client payait pour un article qu'un autre venait de prendre, et `decrementerStock` ne faisait que CONSTATER ; le panier ouvert expire à 5 min d'INACTIVITÉ, jamais pendant un paiement engagé (l'expirer là encaisserait sans créer la commande) ; et l'annonce `new_order` était déposée APRÈS le commit — un arrêt dans cette fenêtre donnait une commande PAYÉE que le comptoir n'apprendrait JAMAIS, et le perdant de la course Stripe annonçait une SECONDE fois la commande du gagnant. **LE TABLEAU OPÉRATEUR relisait TOUT à chaque commande**, sans attendre la lecture précédente : un serveur qui ralentit recevait donc PLUS de requêtes. Plafonné à UNE en vol par écran. Le groupement à 300 ms, lui, ne change rien en dessous de 3 arrivées/s — mesuré, et écrit dans le code, parce que mon premier commentaire prétendait le contraire. 966 tests backend sur 70 suites, 27 sur le poste opérateur. **LES SEPT P2 SONT TRAITÉS**, et quatre l'ont été par la MESURE plutôt que par l'opinion. L'outbox rejouait 200 annonces/min, soit cinquante minutes pour dix mille : **deux secondes désormais**, 4 938/s mesurées sur une vraie base — ce qui coûtait n'était pas l'émission mais le marquage, une écriture par ligne. `events` n'avait **aucun index** sur `venue_id` (une clé étrangère n'en crée pas) : ajouté, une recherche de cinq lieux passe de 17,1 ms et 134 pages à 0,78 ms et 13 — **mais 8 % seulement de bout en bout**, le coût de l'écran d'accueil vivant dans le Node, pas dans la base. Le **semeur du banc n'avait aucun garde** et pouvait verser quatre-vingts faux clubs chez de vrais clients : il refuse désormais toute base portant une commande ou un paiement, et le tireur autorise au lieu d'interdire — sa liste de noms interdits laissait passer un domaine de production personnalisé. Quand Redis tombe, **huit essais de mot de passe en devenaient vingt-quatre** (compteurs locaux × répliques) : resserrés à trois, tandis que le coupe-circuit par IP ne bouge PAS — resserrer coûterait la vente d'un stade entier. Le **plafond de connexions** ne figurait nulle part : on le demande à PostgreSQL au démarrage et sur `/ready` (« 6/100 prises, de quoi tenir 9 instances »). Et l'**ordre de l'outbox entre ouvriers** n'est pas promis — c'est une décision écrite, pas un oubli : les annonces d'une même commande partagent leur transaction donc leur lot, et les séparer demanderait quarante millisecondes de retard entre deux gestes d'une équipière. **RESTE OUVERT** : P2-4 (lectures client non bornées, l'export CSV partage la fonction), P3-1 (dépendances) et P3-2 (greffon ESLint de Next). **ET UNE CONTRAINTE DE MACHINE** : 5,86 Go de RAM dont 0,3 à 0,6 libres — les échecs jest `UNKNOWN` sous OneDrive, les manques de mémoire de Metro et de tsc et les arrêts de Docker viennent de là, pas du code. Avant : 2026-10-26 (**l'audit Codex traité de bout en bout** — 4 bloquants et 9 risques élevés. Les plus graves : le TEMPS RÉEL laissait un compte authentifié écouter le flux d'un AUTRE club dès qu'il connaissait un UUID ; deux paiements simultanés RÉSERVAIENT LES POINTS DEUX FOIS, dont la moitié perdue pour toujours ; et `next` 15.5.25 portait une EXÉCUTION DE CODE À DISTANCE non authentifiée — classée P1-9, noyée dans une liste de 108. Socket.IO gardait ses salons en mémoire et les compteurs de limitation étaient par instance : les deux lâchent le jour où l'on ajoute un replica pour encaisser un gros match. `NODE_ENV` valait « staging » EN PRODUCTION, donc la production renvoyait au client le message d'erreur brut de PostgreSQL. **L'AUDIT SE TROMPAIT SUR P1-3, et moi avec** : la limite de paramètres PostgreSQL n'est jamais atteinte, Prisma découpant lui-même — vérifié en neutralisant le correctif pour voir l'échec, qui n'est pas venu. La documentation porte la correction. 0 vulnérabilité critique (contre 4), 840 tests backend, 130 d'intégration sur Postgres 18 + Redis. **À FAIRE AVANT TOUT : les deux secrets de sauvegarde** — sans eux il n'existe AUCUNE sauvegarde automatique. Puis `NODE_ENV=production` et la confidentialité App Store, dont la déclaration « aucune donnée collectée » est fausse et publique. **AUDIT CLOS** : 4 bloquants, 9 risques élevés et 3 P2 traités. Les derniers : l'ardoise se coupe désormais SANS REDÉPLOYER (elle rembourse de l'argent encaissé, il faut pouvoir l'arrêter en secondes) ; un compte DÉSACTIVÉ gardait son temps réel jusqu'à expiration de son jeton ; et HTTP et WebSocket ne lisaient pas la même liste d'origines CORS — un espace après une virgule rendait le temps réel muet pour le second club, sans erreur côté serveur. 857 tests backend. P2-4 (lectures non bornées) reste OUVERT sciemment : il gênera avec le volume, pas aujourd'hui. **PROCHAIN CHANTIER : le calendrier de la saison** — spec dans `brain/CALENDRIER_SAISON.md`. Phases 68 à 70 du manuel. Avant : 2026-10-25 (**semaine des notes clients, et deux jours d'arrêt**. Livré : les informations légales dans l'app et leur export Word (phase 63) ; LA NOTE D'UNE COMMANDE de bout en bout — question au client, lecture du club, lecture de la plateforme, plus la demande d'avis App Store à partir de 4 étoiles (phase 64) ; un CALENDRIER dans « Mes clients » et chaque carte comparée à la période précédente, sans inventer de norme (phase 65). **La production est restée du 23 au 25 sans recevoir une seule mise à jour** : ma migration déclarait ses identifiants en TEXT là où cette base attend UUID, `P3009` a bloqué la file, et Railway a laissé l'ancienne version servir — les clients n'ont rien vu, c'était un silence, pas une panne. Trois parades livrées : `pnpm db:verifier` (rejoue les migrations sur un Postgres jetable en 20 s), les SAUVEGARDES nocturnes chiffrées, et « Wait for CI » documenté. **À faire avant toute chose : poser les deux secrets de sauvegarde** — sans eux il n'existe AUCUNE sauvegarde automatique. **LA CI PASSE AU VERT POUR LA PREMIÈRE FOIS** depuis la création du dépôt : `ci.yml` ne lançait pas `prisma generate`, donc trois de ses six jobs n'avaient JAMAIS pu réussir — 43 suites backend sur 58 ne démarraient même pas, et le job `Build` n'avait jamais démarré. Le filet n'était pas mal réglé, il n'existait pas. Une fois réparée, elle a révélé une COURSE sur le code d'ardoise qu'aucune machine de développement ne déclenche (trouvée par Codex). 1 012 tests verts (894 unitaires + 118 d'intégration). **« Wait for CI » est désormais activable** — l'activer plus tôt aurait gelé tous les déploiements ; le propriétaire le REPORTE (25/10). **STAGING est resté bloqué sur P3009 toute la journée** : la base de production avait été débloquée, pas la sienne — une réparation de base se fait sur CHAQUE environnement. Et il ne protège de rien tant qu'il reçoit la même branche `main` au même instant que la production : la branche `develop`, que la CI attend déjà, N'EXISTE PAS. Audit complet : `brain/audits/AUDIT_CHIRURGICAL_2026-10-25.md`. Avant : 2026-10-19 (**mise en ligne imminente** : backend déployé, build iOS envoyée sur TestFlight. Ajoutés ce jour — la SUPPRESSION DE COMPTE depuis l'app, qu'Apple exige (5.1.1(v)) et qui manquait : c'était un motif de rejet ; le logo officiel v2 décliné partout ; le reçu qui porte le nom du client ; les favoris cliquables (`GET /public/venues/:id`) ; l'état des notifications qui venait de l'API du NAVIGATEUR et annonçait « indisponibles » sur tous les iPhone ; la visibilité d'un lieu et une garde sur la suppression d'un club. 790 tests backend, 34 mobile. **Reste avant la mise en ligne : les deux adresses légales** — « Mentions légales » et « Confidentialité » affichent encore « Disponible prochainement », et Apple regarde ce point de près sur une app qui crée des comptes). Avant : 2026-10-16 (les étiquettes d'identité du lien Flaix — `[#firstname]` etc. — sont remplacées par le serveur : le client ne se reconnecte pas. Avant : audit d'une saison entière : 20 lieux, 400 événements, 15 380 vérifications, aucun écart — un défaut de PERFORMANCE corrigé au passage, l'API passe de 117–210 ms à 27 ms. Voir `brain/audits/AUDIT_SAISON_FLAIX_2026-10-16.md`. Avant : phase 59 : le relais Flaix — un lien de commande par événement, la date choisit, et la page s'affiche dans l'app. 790 tests. Migration `20261016_lien_commande_flaix` à passer, et une build EAS obligatoire : la WebView est une dépendance native). Avant : 2026-10-12 (phase 58 : la carte d'un lieu — barre du bas à encoche, recherche dans le bandeau, grandes cartes, et le champ `Venue.photoUrl` qui manquait. 755 tests. Reste : les deux adresses légales, et la migration `20261012_photo_du_lieu` à passer AVANT de déployer l'API))))))_
