# PROGRESS — où en est BreakEat

> Avancement en une page (créé le 04/12/2026 à la demande de Rémi). Le détail
> de chaque version est dans [`CHANGELOG.md`](CHANGELOG.md), l'état complet et
> les pièges dans [`REPRISE.md`](REPRISE.md). Ce fichier se met à jour à
> chaque livraison notable.

**23/12/2026** : nouveaux avis signalés dans la console de chaque club, menu et tableau de bord (1.7.187).
**22/12/2026** : « Clients » du back-office = vrais clients actifs depuis les stores (1.7.186) ; calendrier Flaix synchronisé pour les 5 lieux réels ; pastille « nouveaux avis » au back-office (1.7.185) ; premier match comparé au relevé Flaix (41 / 42 commandes) ; lieux d'essai réglables au back-office avec une date de passage en réel (les Tigres sortent du CA, 1.7.184), mise à jour des téléphones groupée ; « Envoyer à un proche » validé en vrai (WhatsApp, commande 1003), aperçu du lien avec le numéro et le lieu (1.7.183) ; avis Flaix jamais chez deux clubs, moyenne sur toutes les notes, Comptabilité qui dit ne compter que BreakEat (1.7.182, audit Codex) ; « Envoyer à un proche » (1.7.180, ADR-0032), revu par un audit le jour même (1.7.181 : « réessaie » quand Flaix ne répond pas, rien en cache ni dans le journal) — le client envoie son bon par WhatsApp ou Messages ; le lien ouvre une page publique qui suit la commande en direct, sans nom, e-mail ni prix, fermée 2 h après la remise.

**21/12/2026** : le temps réel est protégé de trois failles de déni de service (`engine.io`, `ws` — 1.7.176, audit Codex), et l'alerte des dépendances, toujours verte à tort, est réparée (1.7.178) ; un événement Flaix non enregistré se voit dans la console (1.7.177) et un match mal rempli chez Flaix ne ferme plus la commande (1.7.179) ; la charge « grands groupes » reste à mesurer sur une recette.

**18/12/2026** : plus de commande Flaix sans compte — chaque commande passée depuis l'app porte l'e-mail du compte et remonte dans « Mes commandes » (1.7.175, ADR-0031, après un triple paiement le 16/12).

**18/12/2026** : « Fermé dans Flaix » en rouge ; la console dit quand Flaix a été lu et sa dernière erreur (1.7.174, audit Codex) — app publiée à distance le 18/12.

**17/12/2026** : une heure de fin avancée dans Flaix ferme la commande à l'heure, même déjà passée — flux lu avec les terminés, relu chaque minute le jour du match (1.7.173, BUG-2026-094). — Audit Codex du parcours client VOLT : aucun bug.

**16/12/2026** : audit Codex VOLT / Rewards vérifié — une remise défaite après une dépense laisse une dette, désormais dite en clair, jamais un solde négatif à l'écran (1.7.172, BUG-2026-093). — Le téléphone du comptoir — la buvette, autorisée une fois depuis la console sans compte BreakEat, scanne la carte VOLT et décompte les Éclairs d'un toucher ; QR de la carte tournant (1.7.171, ADR-0030) — en ligne ; app publiée à distance ×4 le 17/12 avec la 1.7.172. — « Mon VOLT » en trois onglets — Ma carte (récompenses sous les Éclairs), Collection, Défis ; éclair du calendrier contre le bord droit (1.7.170) — app publiée à distance ×4.

**15/12/2026** : « Mon VOLT » à un seul bloc orange, « Les défis » en section à part (1.7.169) — app publiée à distance ×4. — Rewards revu — blasons sur la frise, fond de collection et défis en blocs d'image choisis par le club (1.7.168, ADR-0029) — en ligne, app publiée à distance ×4. — « Ta commande est prête, N min en avance » (1.7.167, ADR-0028) — serveur en ligne, app publiée à distance ×4 le 15/12. — **14/12/2026** : chiffres Flaix par lieu mis de côté dans REPRISE (seule l'Arena d'Aix remonte ; toutes les commandes passent par BreakEat ; Rémi apportera ses chiffres de l'ancien back-office et de Flaix) ; commandes BreakEat des lieux d'essai écartées aussi (1.7.166). — Lieux d'essai (Stade Marie-Marvingt, Le Mans FC, Stade Marcel-Michelin) écartés de tous les comptes Flaix (1.7.165). — Les commandes Flaix remises depuis le 01/12/2026 comptent dans « Mes clients », le tableau de bord du club, la page d'un match et le CA du back-office (1.7.164 ; avant : tout à 0 au Dôme, à l'Arena d'Aix, chez les Spartiates).

**08/12/2026** : console — Rewards et VOLT CLUB réunis en un module « VOLT CLUB · Rewards » à trois onglets ; app — section « Mes cartes de collection » dans Mon VOLT (1.7.163, publiée à distance) ; **1.7.161 et 1.7.162 publiées à distance** ; bouton « Mes commandes » en couleur (rond à la couleur de l'étape, sac blanc), intitulé autour du rond, éclair de l'en-tête blanc (1.7.162, choisis par Rémi sur captures) ; VOLT CLUB, étape 3 — l'album dans l'app, et « Mes commandes » écrit en arc sous le rond (1.7.161, mise à jour à distance à demander) ; étape 2 — la console du club (1.7.160 ; 5 missions et 6 cartes par défi) ; étape 1 — le serveur des cartes de joueurs et des défis des clubs (1.7.159, ADR-0027) ; les ventes Flaix dans le CA du back-office (1.7.157, ADR-0026), **suspendues en 1.7.158** jusqu'aux chiffres officiels de Rémi (des commandes d'essai étaient comptées). — **07/12/2026** : retouches VOLT demandées par Rémi — éclair immobile, burger-soda-hot-dog plus petits, carte sans « BreakEat », « VOLT, comment ça marche » dans le profil (1.7.156, mise à jour à distance publiée) ; version minimale de l'app pilotée depuis le back-office et mises à jour à distance appliquées au retour après 10 min (1.7.155, ADR-0025 ; rien de réglé ; serveur en ligne, mise à jour à distance publiée) ; 1.7.154 publiée. L'incident du Dôme est **résolu** chez Flaix (la clé API n'avait pas accès au Dôme ni au Palais des sports) ; carte VOLT restylée et écran vide de « Mes commandes » redessiné (1.7.154, mise à jour à distance publiée). — **05/12/2026 (après-midi)** : l'incident du Dôme est établi — l'API Flaix ne rend pas les commandes du Dôme ; rien à corriger dans BreakEat, réponse du développeur Flaix attendue ([compte rendu](brain/taches/2026-12-05-incident-commandes-flaix-dome.md)). Serveur en ligne : **1.7.143** (`13850cd`, Rewards étape 1). Dernière mise à jour à distance publiée : **1.7.143** (05/12, quatre canaux : Rewards étape 1) ; avant elle **1.7.142** (avatar aux initiales) ; avant elle **1.7.141** (avec 1.7.140 : « Récupérées » en un seul fil, affiche de la tuile).

**Dernière mise à jour précédente : 04/12/2026 (fin de journée).** Serveur : **1.7.126** en ligne (`b1050fe` : grâce de 60 s du renouvellement ; 1.7.121 : correctif de l'incident du Dôme). Compte rendu de la journée : [`brain/taches/2026-12-04-notifications-session-reseau-stade.md`](brain/taches/2026-12-04-notifications-session-reseau-stade.md). App publiée à distance : **1.7.130** sur les trois canaux (« Commande envoyée » dans la Live Activity : 1.1.5 `bd45dcbb`, `1.1.4 · ios` `0cf69496`, `1.1.3 · android` `93c9f06c`) ; avant elle **1.7.129** (fil des étapes du ticket : 1.1.5 `d1d2877a`, `1.1.4 · ios` `2631d007`, `1.1.3 · android` `6fd71a56`) ; avant elle **1.7.128** (reçu Flaix et « Fermer » → « Mes commandes » : 1.1.5 `9d190562`, `1.1.4 · ios` `932df221`, `1.1.3 · android` `9d7c7c6e`) ; avant elle **1.7.127** ( 1.1.5 `67c19e41`, `1.1.4 · ios` `d2fe7349`, `1.1.3 · android` `e6c338bc`) ; avant elle **1.7.126** (réseau de stade : 1.1.5 `98450561`, `1.1.4 · ios` `3f99b27a`, `1.1.3 · android` `ad1f815b`) ; avant elle, **1.7.125** (04/12 : jeton push, numéro du talon, changement de compte, écran du lieu allégé, renouvellement de session plus compté comme connexion — 1.1.5 `d776c906`, `1.1.4 · ios` `a19cb429`, `1.1.3 · android` `a8e3d704`).

## 🟠 Priorité 1 — incident du 03/12 au Dôme : CORRIGÉ en 1.7.121 (04/12), à vérifier au prochain match

**Cause trouvée** : le jeton d'accès de l'app vit 15 minutes. Au toucher de
« Commander », il était expiré ; le serveur traitait alors le client en
**anonyme, sans erreur** : l'app ne renouvelait pas sa session, et le lien
Flaix partait **sans l'e-mail**. Le client tapait le sien chez Flaix ; le
suivi cherchait ensuite la commande sous l'e-mail BreakEat : 0 commande.
Les essais de Rémi (Apple, puis Gmail) marchaient parce que le jeton était
tout neuf — **ce n'était pas Google**.

**Corrigé (serveur seul, pas de mise à jour d'app)** : un jeton présent mais
expiré rend « session expirée » ; l'app renouvelle sa session et relance, et
le lien part avec l'e-mail. **À vérifier** : au prochain match, une commande
passée plus de 15 min après l'ouverture de l'app doit remonter.

**État du correctif (04/12, fin de session)** : écrit et testé en local (garde
`OptionalJwtAuthGuard` → 401 sur jeton expiré ; `mail` vide ou fixe remplacé ;
serveur 1351/1351, intégration 248/248 sur base neuve, typage, lint).
**Poussé le 04/12** (voir le CHANGELOG, 1.7.121, et `/health`).

### Second problème vu le 04/12 (11:27-11:33) : les notifications — CORRIGÉ et PUBLIÉ en 1.7.122 (04/12), à vérifier sur iPhone

Journaux Railway pendant les essais de Rémi : une **rafale de ~15
`POST /push-tokens` en 401 dans la même seconde** (iPhone, build 49), un seul
« Push token enregistré » pour un compte, une connexion Apple sur un AUTRE
compte 6 s après, puis « Commande Flaix n° 1003 : « Note ta commande » non
envoyée (**aucun appareil inscrit**) ».

**Causes trouvées dans l'app** (BUG-2026-080) :
1. **Boucle iOS** : chaque demande de jeton réveille l'écouteur de
   renouvellement, qui relançait l'enregistrement → la rafale de 401.
2. **« Déjà inscrit » sans regarder le compte** : après un changement de
   compte (ou un envoi de l'ancien compte arrivé après la déconnexion), le
   téléphone restait rattaché à l'ancien compte → « aucun appareil inscrit »
   pour le nouveau.
3. Retrait du jeton sans fin sur une session morte.

**Corrigé (app seule, JavaScript)** — `lib/push-notifications.ts`. **Publié
le 04/12** (1.1.5 `5ece6acc`, `1.1.4 · ios` `1a71ddff`, `1.1.3 · android` `4a2fa30a`). À vérifier sur iPhone
(fermer et rouvrir l'app, parfois deux fois) : un seul `POST /push-tokens` 200 à l'ouverture, pour le compte
connecté ; après changement de compte, un nouveau 200 pour le nouveau compte ;
une commande Flaix marquée remise → « Note ta commande » arrive.

Complément **1.7.123** (publié le 04/12 : 1.1.5 `5bd9fa00`, `1.1.4 · ios` `494b121b`, `1.1.3 · android` `eff7f057`) : au changement de
compte, la génération du jeton push change après la pose du nouveau jeton
(une fenêtre de quelques millisecondes où l'ancien compte pouvait reprendre le
téléphone).

Dans la même version : **le numéro du talon** (« 1003 ») redevient lisible
(BUG-2026-081, iOS le réduisait à ~8 points).

### Historique du diagnostic (pour mémoire)

**Symptôme** (Rémi) : quand un client commandait, **rien ne remontait dans
l'app** (ni la commande, ni ses étapes) **et aucune notification**.

**Ce que disent les journaux Railway** (03/12, 20:27) : l'app demande bien le
suivi de la commande payée, mais Flaix répond **0 commande** pour l'e-mail du
client (`SurveillanceCommandesFlaixService`, « commande pas (encore) dans la
liste Flaix du client (0 commande(s) lue(s)) »). La commande existe chez
Flaix, mais pas sous l'e-mail BreakEat du client. Sans commande trouvée :
pas d'étapes, pas de notification.

**Déjà écarté** : le serveur (sain, inchangé depuis le 01/12) ; les mises à
jour 1.7.117 → 1.7.120 (app seulement, sans lien avec le suivi) ; le lien
Flaix « nu » de la liste et de la fiche (jamais ouvert par l'app : la
commande passe par la route personnalisée).

**Pistes, par ordre de vraisemblance :**
1. **Comptes Google** (piste de Rémi) : avec son compte **Apple** le suivi
   marche ; les clients du Dôme se connectaient avec **Gmail**. Dans le code,
   Google et Apple enregistrent l'e-mail de la même façon (minuscules) — la
   différence est donc probablement côté Flaix ou dans le parcours du client.
2. **Le lien de commande du Dôme sans étiquettes d'identité** (`mail=[#mail]`…) :
   un lien collé à la main dans la console est gardé tel quel ; sans
   étiquette, Flaix ne reçoit pas l'e-mail et le client tape le sien.
3. Le client modifie l'e-mail pré-rempli dans le formulaire Flaix.

**Les deux vérifications à faire (Rémi) :**
- Console → le match du Dôme → lien de commande Flaix : contient-il `[#mail]` ?
  Comparer avec un match des Spartiates.
- Back-office Flaix → une commande du 03/12 vers 20:27 : **quel e-mail** porte-t-elle ?
- Et un essai : commander avec un **compte Google** de test, puis regarder
  l'e-mail de la commande chez Flaix.

**Correction prête à écrire** (serveur seul, sans mise à jour d'app) : ajouter
d'office les étiquettes d'identité à tout lien de commande Flaix qui n'en a
pas, pour que l'e-mail du client parte toujours chez Flaix.

## 🟢 Les commandes du Dôme ne remontent pas — RÉSOLU CHEZ FLAIX (07/12)

**07/12** : la clé API Flaix de BreakEat n'avait pas accès aux boutiques du **Dôme** et du **Palais des sports** ; Rémi a coché les lieux externes dans son back-office admin Flaix, rien changé dans BreakEat ; la clé exposée le 05/12 n'est pas remplacée (INC-2026-005 ouvert). À confirmer par une commande au Dôme. Historique :

L'API Flaix (`POST /api/public/clients/commandes`) ne rend pas les commandes de la boutique du Dôme (`/o/plk`), alors qu'elles sont dans le back-office Flaix sous le même e-mail ; Aix remonte en quelques secondes. Le lien BreakEat est complet (prénom, nom, e-mail, téléphone). Message envoyé au développeur Flaix par Rémi. Chronologie et pistes écartées : [`brain/taches/2026-12-05-incident-commandes-flaix-dome.md`](brain/taches/2026-12-05-incident-commandes-flaix-dome.md). À sa correction : vérifier avec « Liste Flaix lue » (Railway), puis alléger ce journal.

## Un module « VOLT CLUB · Rewards » ; « Mes cartes de collection » — 1.7.163 (08/12)

Dans la console, Configuration n'a plus qu'une entrée pour la fidélité : « VOLT CLUB · Rewards », avec trois onglets — Rewards (programme, barème, paliers), Collection des cartes, Configuration VOLT CLUB (défis, revente). Dans l'app, « Mon VOLT » d'un lieu a sa section « Mes cartes de collection ». Vu à l'aperçu local ; en ligne et publiée à distance le 08/12.

## VOLT CLUB, étape 3 : l'app — 1.7.161 (08/12)

Dans « Mon VOLT » d'un lieu, l'entrée « VOLT CLUB » ouvre l'album : les défis du club avec la jauge de la mission en cours, les cartes gagnées et à gagner, chaque carte en grand, la revente contre des Éclairs, et la révélation animée des cartes gagnées. Sous le rond de la barre du bas, « Mes commandes » suit maintenant la courbe, en Raleway extra-gras. Vu à l'aperçu web ; la mise à jour à distance attend l'accord de Rémi, puis un coup d'œil sur iPhone et Android.

## VOLT CLUB, étape 2 : la console — 1.7.160 (08/12)

Dans la console, Configuration → « VOLT CLUB » (depuis 1.7.163 : les onglets Collection des cartes et Configuration VOLT CLUB du module « VOLT CLUB · Rewards ») : le club crée ses cartes de joueurs (photo, nom, numéro, poste, rareté), compose ses défis (1 à 5 missions, 6 cartes au plus) et fixe la revente par rareté. Vu à l'aperçu local. Reste l'app (étape 3). Corrigé au passage : le blason d'un palier s'effaçait quand le club enregistrait ses paliers.

## VOLT CLUB, étape 1 : le serveur — 1.7.159 (08/12)

Des cartes de joueurs par lieu et par saison, gagnées par des défis que chaque club compose (1 à 5 missions et 6 cartes au plus depuis la 1.7.160), revendables contre des Éclairs au prix fixé par le club pour chaque rareté. Le serveur est prêt et testé ; rien n'est visible avant la console (étape 2) et l'app (étape 3).

## Ventes Flaix dans le CA — 1.7.157 (08/12)

« Vue d'ensemble » compte les commandes Flaix passées depuis l'app dans le CA TTC, le CA HT (taux par taux) et les commandes, avec la part Flaix sous chaque chiffre (Rémi : « ce sont la même société »). La console du club ne les compte pas encore.

## Retouches VOLT — 1.7.156 (07/12)

L'éclair ne bouge plus (seul le sac « Mes commandes » bouge) ; le burger, le soda et le hot-dog de « Mes commandes » vide sont plus petits et immobiles ; la carte VOLT perd « BreakEat » ; la page du programme montre le mot VOLT dessiné ; « VOLT, comment ça marche » passe de l'écran d'un lieu au profil. Testé, vu à l'aperçu web ; mise à jour à distance publiée le 07/12.

## Version minimale de l'app — 1.7.155 (07/12)

Dans le back-office (« Application » → « Version de l'app »), une version minimale (l'app se bloque sur « Mets à jour BreakEat », sauf « J'ai une commande en cours ») et une version conseillée (proposée tous les 3 jours), pour iPhone et Android. Les mises à jour à distance s'appliquent désormais quand le client revient après 10 minutes, hors commande et paiement. Rien n'est réglé ; ne régler une minimale qu'une fois la build en ligne sur le store (ADR-0025).

## Carte VOLT restylée, burger-soda-hot-dog — 1.7.154 (07/12)

La carte VOLT en dégradé avec un grand éclair en filigrane, le QR code blanc sans fond (le toucher l'ouvre en grand, noir sur blanc, pour le scan) ; le relief du mot VOLT raccourci ; dans « Mes commandes » vide, un burger, un soda et un hot-dog au trait à la place du sac (doublon avec la barre du bas). Testé, vu à l'aperçu web ; mise à jour à distance publiée le 07/12 ; scan réel du QR blanc à essayer.

## La fête des Éclairs — 1.7.153 (07/12)

Une animation à chaque gain d'Éclairs (redessinée d'après la vidéo de Rémi, le vrai nombre qui défile), le mot VOLT de Rémi sur la carte, un sac orange dans « Mes commandes », retouches de l'écran du lieu. App seule ; mise à jour à distance publiée le 07/12 (1.1.6 `5b452b5c`, 1.1.5 `6885fb88`, `1.1.4 · ios` `405cf271`, `1.1.3 · android` `49786001`).

## VOLT — 1.7.152 (06/12)

Le programme de fidélité s'appelle VOLT : carte membre (QR + code « JCW DZU T4N ») en tête de « Mon VOLT », lue en lecture seule au comptoir (`/c` de l'app opérateur) ; un blason par palier, déposé par le club, gagné pour toujours (ADR-0023) ; l'éclair 3D partout ; page « VOLT, comment ça marche » ; icônes du profil. Serveur et consoles par `main`. Mise à jour à distance 1.7.151 + 1.7.152 publiée le 07/12 (1.1.6 `1917f578`, 1.1.5 `990b6bf2`, `1.1.4 · ios` `5b2a6bc5`, `1.1.3 · android` `01123f52`) ; build Android 1.1.6 code 11 FINIE le 07/12, à la demande de Rémi (EAS `512ec006`, profil `beta` ; `.aab` sur la page de la build dans expo.dev, à déposer à la main dans la Play Console). Ensuite : le modèle de carte de Rémi, les animations quand on gagne des Éclairs, puis Apple et Google Wallet.

## Avatars par exploits, audit Codex Rewards — 1.7.150 et 1.7.151 (06/12)

1.7.150 : l'avatar se change aussi dans « Mes informations » (publiée le 06/12 : 1.1.6 `edde4912`, 1.1.5 `67b3fe1b`, `1.1.4 · ios` `ef99ffe6`, `1.1.3 · android` `12e86b0d`). 1.7.151 : les 6 avatars à cadenas se gagnent par exploits (ADR-0022) ; un total Flaix arrivé après la remise crédite encore (BUG-2026-089, audit Codex). Publiée le 07/12 avec la 1.7.152. Ensuite : carte membre Rewards (QR et numéro), puis Apple et Google Wallet.

## Avatars, genre et âge — 1.7.148 (06/12)

12 avatars au choix et 6 à débloquer (règle à décider) ; genre et année de naissance facultatifs, demandés une fois à la première connexion (feuille « Bienvenue »), modifiables dans « Mes informations ». Serveur en ligne (`cba4b82`) ; mise à jour à distance publiée le 06/12 (1.1.6 `1ab59348`, 1.1.5 `0cbcd545`, `1.1.4 · ios` `8cc5212e`, `1.1.3 · android` `64c92e0f`). Texte de confidentialité à valider.

## Flaix — calendrier importé (06/12, 1.7.146)

Un événement terminé dans Flaix sort de son flux : BreakEat le ferme désormais (fin ramenée à maintenant) s'il a déjà commencé. À vérifier avant le 18/12 : que Flaix garde un événement en cours dans son flux (BUG-2026-087, ADR-0018).

## Rewards (fidélité en Éclairs) — étapes 1 et 2 construites (05/12 et 06/12, 1.7.143 et 1.7.145)

06/12 (1.7.145) : **étape 2** — les Éclairs se dépensent aux paliers (décision du 06/12) : paliers et produits réglés dans la console, frise et « Utiliser » dans l'app, QR code tournant scanné par l'opératrice qui touche « Remettre » (débit) ou « Refuser » (rendu) dans l'app opérateur. Serveur en ligne (`a11abf6`) ; mise à jour à distance publiée le 06/12 (1.1.6 `a4e112f9`, 1.1.5 `038b5ec4`, `1.1.4 · ios` `69160f2c`, `1.1.3 · android` `2e352ded`).

06/12 (1.7.144) : « Rewards » en tête de Configuration ; l'ancienne case « fidélité » de « Mon lieu » (phase 20, qui trompait) et la carte Branding sont retirées de la console du club.

Cahier de Rémi, audit de phase 0 et demandes à Flaix (V2) dans [`brain/rewards/`](brain/rewards/) ; décision [ADR-0021](brain/DECISIONS/ADR-0021-rewards-l-operatrice-decide.md) : **V1 : Éclairs sur le total TTC que Flaix remonte déjà** (à la « remise »), **un plan par lieu** (écran du lieu, éclair à côté du profil), récompenses en **chemin** (étapes à totaux d'Éclairs, chacune débloque un produit), QR code activé par le client à la buvette et scanné par l'opératrice qui remet ; rien à demander à Flaix (V2, demandes prêtes, pas envoyées). Au bout du chemin, un nouveau tour ; tout personnalisable par le lieu. **Étape 1 construite (1.7.143)** : Éclairs crédités à la remise Flaix, plan réglé dans la console du club (« Rewards »), écran Rewards du lieu et éclair à côté du profil ; rien de visible tant qu'aucun club n'a ouvert son programme ; serveur en ligne, mise à jour à distance publiée le 05/12 (1.1.6 `82bbdad0`, 1.1.5 `cee5dfef`, `1.1.4 · ios` `ae655536`, `1.1.3 · android` `7e067275`). Étape 2 (le chemin, le QR code, « Remettre ») après le design de Rémi.

## Avatar aux initiales — 1.7.142 (05/12)

Un client connecté voit ses initiales (accueil, profil), plus une silhouette vide. La photo perso viendra avec la build 1.1.7 (choix de Rémi). Publiée le 05/12 (1.1.6 `082792ca`, 1.1.5 `5a0618d6`, `1.1.4 · ios` `8ff0135f`, `1.1.3 · android` `c14f474c`).

## L'affiche reprend toute la tuile du calendrier — 1.7.141 (05/12)

Seule l'image de la carte « Commander » reste petite (44 points) ; la tuile qui présente l'événement retrouve ses 120 points (1.7.124 avait réduit les deux). Vu à l'aperçu web ; publiée le 05/12 avec 1.7.140.

## « Récupérées » en un seul fil par date — 1.7.140 (05/12)

Récupérées, annulées et restituées se suivent dans l'ordre de la commande, la plus récente en tête (demande de Rémi). Testé, vu à l'aperçu web ; publiée le 05/12 avec 1.7.141.

## Lieu dans « Note ta commande » et les avis, calendrier par deux mois, sac kraft — 1.7.132 (04/12)

Serveur (notification, avis) en ligne au déploiement ; app par mise à jour à
distance. Vu à l'aperçu web, pas sur iPhone.

## Build 1.1.6 — lancée le 04/12 : iOS 50 envoyée à TestFlight ; Android 10 finie (l'`.aab` à déposer à la main)

## Écran verrouillé : le fil des étapes — 1.7.131 (04/12) : dans la build 1.1.6

Fil reçu → flamme → coche sur la Live Activity, logo sans fond, « 12:30 min ».
Natif : visible à la build 1.1.6 (accord de Rémi). Swift non compilé ici.
Commande Flaix : pas de décompte (Flaix ne donne pas d'heure vivante).

## « Reçue » → « Commande envoyée » dans la Live Activity — 1.7.130 (04/12) : PUBLIÉE (1.1.5 `bd45dcbb`, `1.1.4 · ios` `0cf69496`, `1.1.3 · android` `93c9f06c`)

Serveur : en ligne (`d3ee3fe`, phrase longue, toutes builds). App : publiée,
vue par Rémi sur iPhone. Dynamic Island « Envoyée » et accent
jaune : build 1.1.6.

## Ticket : les trois étapes — 1.7.129 (04/12) : PUBLIÉE (1.1.5 `d1d2877a`, `1.1.4 · ios` `2631d007`, `1.1.3 · android` `6fd71a56`)

Proposition D (« le fil dit tout ») : reçu → flamme qui ondule → coche, avec
le mot à droite ; « Reçue » devient « Envoyée » ; moins de blanc jusqu'à
« Voir le détail ». Vu à l'aperçu web (375 pt) ; **à voir sur iPhone**.
« Reçue » dans la Live Activity : 1.7.130.

## Reçu Flaix → « Mes commandes » — 1.7.128 (04/12) : PUBLIÉE (1.1.5 `9d190562`, `1.1.4 · ios` `932df221`, `1.1.3 · android` `9d7c7c6e`)

La 1.7.127 n'a pas marché sur iPhone : la page Flaix envoie ses signaux
(reçu, « Fermer ») à une page parente qui n'existe pas dans l'app. L'app les
relaie maintenant. **À voir sur iPhone** : après le paiement, le reçu reste
4 s puis « Mes commandes » s'ouvre ; « Fermer » y mène tout de suite.

## Commande Flaix → « Mes commandes » — 1.7.127 (04/12) : PUBLIÉE (1.1.5 `67c19e41`, `1.1.4 · ios` `d2fe7349`, `1.1.3 · android` `e6c338bc`)

Demande de Rémi : après le paiement sur la page Flaix, le client arrive tout
seul sur « Mes commandes » (ticket et suivi), sans chercher « Fermer ».
Testé (8 tests, rendu réel du relais) ; **à voir sur iPhone** après la mise à
jour à distance : payer une commande de test, l'app doit basculer sur « Mes
commandes » quelques secondes après la confirmation.

## Réseau de stade — 1.7.126 (04/12) : serveur en ligne (`b1050fe`), app PUBLIÉE (1.1.5 `98450561`, `1.1.4 · ios` `3f99b27a`, `1.1.3 · android` `ad1f815b`)

Audit Codex : une panne pendant le renouvellement de session (toutes les 15 min)
déconnectait le client en plein match. Corrigé : l'app distingue panne et refus,
le serveur garde 60 s de grâce au jeton de renouvellement (ADR-0020).

## Écran du lieu allégé — 1.7.124, PUBLIÉ le 04/12 (1.1.5 `e8465676`, `1.1.4 · ios` `c81f9e25`, `1.1.3 · android` `18f99698`)

Demande de Rémi : les mois passés ne s'affichent plus (le mois en cours et la
suite seulement) ; l'affiche d'un concert est à la taille d'un blason (88 dans
une tuile, en petit à côté du titre dans la carte). Rendu à regarder sur
téléphone.

## Ce qui est fait (29/11 → 01/12)

| Domaine | Versions | En bref |
|---|---|---|
| Images | 1.7.101 → 1.7.110, 1.7.113 | Dépôt d'images sur R2 (`breakeat-media.com`), contrôle au démarrage, blasons Wikimedia en miniature |
| Clubs et blasons | 1.7.100, 1.7.103 → 1.7.109, 1.7.114 | Sport et ligue par club, logos sans fond, calendrier sans rond, bibliothèque filtrée par sport et niveau |
| Affluence (stade) | 1.7.111 → 1.7.117 | Liste et fiche préparées une fois pour tout un stade (×6 à ×10 au banc local), copie locale, démarrage décalé, préchargement borné |
| Confidentialité | 1.7.118 → 1.7.120 | Copies du téléphone, écrans et favoris rangés par compte, effacés à la déconnexion |
| Back-office | 1.7.115 | Tableau de bord avec les ventes de l'ancienne plateforme (variables Railway `HISTORIQUE_*`) |
| Flaix | 1.7.97 → 1.7.102 | Suivi des commandes tenu à 1 000-5 000 commandes, file d'appels bornée |

## En attente de Rémi

- Les vérifications de l'incident ci-dessus.
- **Ancien développeur** : fournir, avec les 5 741 comptes de l'ancienne
  plateforme, l'empreinte de chaque mot de passe et son algorithme (bcrypt,
  argon2…) — sinon lien par e-mail à la première connexion.
- Redéposer par la console les blasons de Chamonix (413 Ko) et Bordeaux (250 Ko).
- Tester sur téléphone : ouverture d'un lieu, réouverture après fermeture,
  changement de compte.
- Décider d'une préproduction pour un vrai banc de charge (coût Railway).

## Pas encore fait (à décider)

- Petit chronomètre « texte / images » sur l'écran du lieu, réservé au super admin.
- Polices au démarrage, copie de la fiche sur disque au-delà de 12 h : à mesurer sur téléphone d'abord.
- Basculer les anciennes adresses d'images `r2.dev` vers `breakeat-media.com`.
