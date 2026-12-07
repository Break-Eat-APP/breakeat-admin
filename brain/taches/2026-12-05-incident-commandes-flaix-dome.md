# Compte rendu — Les commandes du Dôme ne remontent pas dans « Mes commandes »

- **Date :** 04/12/2026 (soir) → 05/12/2026 (13:29, preuve établie)
- **Agent / développeur :** Claude Code (Opus 5.5) ; essais réels par Rémi ; relecture par Codex
- **Commit(s) :** journaux de diagnostic 1.7.133 `377a699` `cb07275` `5952705`, 1.7.134 `c37388e`, 1.7.135 `613ddaa`, 1.7.136 `2b86b16`, 1.7.137 `8a32c06`, 1.7.138 `4c19d30`, 1.7.139 `2aa360a` ; documents `387be22` `d9f6e0a` `90374a4` `8093077`
- **Bug / décision liés :** BUG-2026-085 ; INC-2026-005 (clé API Flaix exposée pendant l'enquête) ; diagnostic écrit `brain/audits/DIAGNOSTIC_COMMANDE_FLAIX_ABSENTE_2026-12-04.md`
- **Statut :** **RÉSOLU le 07/12** — chez Flaix : la clé API Flaix de BreakEat n'avait pas accès aux boutiques du **Dôme** et du **Palais des sports**. Accès ouvert par Flaix ; rien changé dans BreakEat. À confirmer par une commande au Dôme lue dans Railway. (Le 05/12 : cause établie chez Flaix, message envoyé par Rémi.)

## Objectif
Rémi, le 04/12 au soir : « encore le problème des commandes qui remontent pas
sur BreakEat, rien dans la section Mes commandes ». Trouver la cause **par les
journaux**, sans corriger à partir des symptômes.

## Avant
- Un client passe commande chez Flaix depuis l'app (lien du match), paie,
  Flaix lui confirme la commande… et **rien n'apparaît dans « Mes
  commandes »** : ni ticket, ni suivi, ni Live Activity, ni « prête », ni
  « Note ta commande ».
- Le journal Railway disait seulement « Suivi demandé par l'app : commande pas
  (encore) dans la liste Flaix du client (0 commande(s) lue(s)) ».
- Le même problème avait déjà été vu le 03/12 ; 1.7.121 (session gardée sur
  réseau de stade) en avait corrigé UNE cause, pas toutes.

## Chronologie (heures de Paris ; les journaux Railway sont en UTC, une heure de moins)

| Quand | Ce qui s'est passé | Ce qu'on en a tiré |
|---|---|---|
| 04/12, 18:50 → 20:09 | « 0 commande lue » en boucle, rien dans « Mes commandes ». | La session expirée (1.7.121) n'est pas la seule cause. Aucun journal ne disait si l'e-mail partait dans le lien. |
| 04/12, soir | **1.7.133** : le lien de commande écrit « client connecté / SANS SESSION, e-mail transmis (empreinte) / ABSENT du lien » ; le suivi refusé écrit l'empreinte de l'e-mail cherché. Codex relit : l'e-mail peut aussi s'appeler `email` ou `courriel` dans le lien → corrigé. | On saura si l'adresse part, et si c'est la même que celle qu'on cherche ensuite. Jamais l'adresse en clair : 8 caractères d'un hachage et le domaine. |
| 05/12, nuit | **Piste de Rémi** : ses essais passaient par un lieu Flaix sans paiement réel ; la liste Flaix ne rendrait que les commandes payées. | À vérifier par un essai. |
| 05/12, 02:42 | Essai de Rémi à **l'Aréna d'Aix** (`/o/saez`), **sans paiement** : commande **n° 1011 suivie en 5 s**, puis **1012** en 1 s. | **Piste du paiement ÉCARTÉE** : Flaix liste les commandes non payées. Au passage : « 11 sur 78 écartée(s) » par notre lecture. |
| 05/12, nuit | **1.7.134** : les écartées disent pourquoi. Réponse : « 11 sans jeton, la plus récente du 29/06 ». **1.7.135** : ces vieilles écartées passent en `debug` ; `/webhooks/*` exclu du préfixe sans l'avertissement « Unsupported route path ». | Les 11 sont des commandes d'avant les jetons Flaix : sans rapport. |
| 05/12, 03:00 | Rémi : **à Aix ça remonte, au Dôme (`/o/plk`) jamais.** | Le problème est propre au Dôme. Même instance Flaix pour les deux boutiques. |
| 05/12, 12:34 | Commande **réelle payée par Stripe au Dôme**, compte hotmail : e-mail transmis dans le lien, **même empreinte** au suivi, Flaix rend **50 commandes… sans celle-ci**. | Ce n'est ni l'e-mail, ni une panne Flaix (la liste est lue). **1.7.136** : le suivi refusé dit ce que contient la liste (commandes de moins de 30 min, jeton demandé). |
| 05/12, midi | **Ma piste** : après le paiement Stripe, l'app lirait un autre jeton que celui de la liste. Rémi : **Aix marche aussi avec Stripe et un paiement réel.** | **Piste du retour de Stripe ÉCARTÉE.** Nouvelle piste : la clé d'API de BreakEat ne couvrirait pas le compte Flaix du Dôme. **1.7.137** : « lieux de la liste » et « champs remplis » du lien. |
| 05/12, 13:08 | Rémi, **compte Gmail neuf**, commande au Dôme, paiement confirmé par Flaix. Journal du lien : « **champs remplis : prénom, nom, e-mail, téléphone** ». Puis rien : l'app n'a même pas demandé le suivi (elle n'a pas trouvé la commande). | **Le lien BreakEat est complet.** **1.7.138** : « Liste Flaix lue » écrit, à chaque ouverture de « Mes commandes », ce que Flaix a rendu. |
| 05/12, 13:17 | « Liste Flaix lue » : **1 commande**, lieu « Stade Marie-Marvingt », **aucune de moins de 30 min**. Rémi vérifie dans le back-office Flaix : la commande du Dôme y est **sous le même e-mail** (« c'est bien la bonne »). Le développeur Flaix : « l'API couvre toutes les commandes passées sur Flaix sans exception ». | **Ma piste suivante** : la date de la commande du Dôme serait mal lue (fuseau, format) et la sortirait des « en cours ». **1.7.139** : la date BRUTE des trois premières. |
| 05/12, 13:29 | « Liste Flaix lue » : **n° 1004, « 2026-12-05T11:26:00+01:00 », Annulée, Le Mans FC vs Strasbourg**. Rien d'autre. Rémi : la commande du Dôme n'est pas dans l'historique. | **Piste de la date ÉCARTÉE** (date ISO avec fuseau, bien lue). La 1004 est une commande du Mans (Stade Marie-Marvingt), pas celle du Dôme mal rangée. **PREUVE : l'API Flaix ne rend pas la commande du Dôme.** |
| 05/12, après-midi | Rémi envoie au développeur Flaix le message rédigé avec lui (voir plus bas). | En attente de sa réponse. |

## Cause
**Confirmée, chez Flaix.** `POST /api/public/clients/commandes` (la liste des
commandes d'un client, par e-mail, que BreakEat lit avec sa clé d'API) **ne
rend pas les commandes passées dans la boutique Flaix du Dôme (`/o/plk`)**,
alors que :
- la commande existe dans le back-office Flaix, sous le même e-mail ;
- le lien envoyé par BreakEat porte prénom, nom, e-mail et téléphone ;
- la même API rend les commandes d'Aix (`/o/saez`) en quelques secondes,
  payées ou non ;
- la date que Flaix rend est bien formée.

D'où vient la certitude : les journaux 1.7.133 → 1.7.139 en production, lus
ligne à ligne pendant trois essais réels de Rémi (hotmail 12:34, Gmail 13:08,
relecture 13:29), et la vérification du back-office Flaix par Rémi.

### Les pistes écartées, et par quoi
| Piste | Écartée par |
|---|---|
| La session de l'app expire au stade (1.7.121) | Le problème revient avec une session valide (« client connecté » au lien). |
| L'e-mail ne part pas dans le lien, ou une autre adresse | « e-mail transmis », même empreinte au lien et au suivi, « champs remplis : prénom, nom, e-mail, téléphone », même e-mail dans le back-office Flaix. |
| La liste Flaix ne rend que les commandes payées (Rémi) | 1011 et 1012, sans paiement, suivies en 1 à 5 s. |
| Après Stripe, l'app lit un autre jeton (moi) | Aix marche avec Stripe ; et la commande du Dôme n'est même pas dans la liste. |
| Notre lecture jette la commande (jeton ou date) | Les 11 écartées sont de juin, sans jeton ; la commande du Dôme n'est pas parmi les rendues. |
| La date est mal lue et la commande paraît ancienne (moi) | Date brute ISO avec fuseau, lue correctement. |
| Flaix injoignable, clé refusée | La liste est lue (1 à 50 commandes rendues selon le compte). |

## Ce qui a été fait
- **Aucune règle changée.** Seulement des journaux, sans donnée personnelle en
  clair (empreinte d'e-mail, noms des champs remplis, jamais leurs valeurs ;
  forme du jeton, jamais le jeton) :
  - « Lien de commande Flaix (match) : client connecté | SANS SESSION, e-mail
    transmis (empreinte) | ABSENT du lien ; champs remplis : … » ;
  - « Suivi demandé par l'app … » avec l'empreinte, le nombre rendu par Flaix,
    « Flaix INJOIGNABLE », la forme du jeton demandé, les commandes de moins de
    30 min et les lieux de la liste ;
  - « Commandes Flaix : N sur M écartée(s) : X sans jeton, Y jeton hors
    format, Z sans date, la plus récente passée le … » (`warn` si récente,
    `debug` sinon) ;
  - « Liste Flaix lue (empreinte) : N rendue(s), M gardée(s) ; moins de 30
    min ; lieux ; premières : n° … « date brute » état, en cours » à chaque
    lecture fraîche de « Mes commandes ».
- 1.7.135 : `/webhooks/*` exclu du préfixe `api/v1` par un joker nommé
  (Express 5), avec un test qui prouve que Stripe et Flaix restent à la racine.
- Le message pour le développeur Flaix, rédigé avec Rémi : la commande du Dôme
  du 05/12 vers 13:08, visible dans le back-office sous l'e-mail du client,
  n'est pas rendue par `POST /api/public/clients/commandes`, qui ne rend pour
  cet e-mail que la n° 1004 (Le Mans) ; les commandes d'Aix (1011, 1012) sont
  rendues. Questions : la boutique `/o/plk` dépend-elle d'un autre
  organisateur ou compte que celui de notre clé ? l'API filtre-t-elle par
  statut, mode de paiement ou boutique ? l'e-mail du Dôme est-il rangé dans un
  autre champ ?

## Fichiers
- Créés : `backend/src/common/helpers/empreinte-email.ts` (+ spec),
  `backend/src/common/helpers/routes-hors-prefixe.ts` (+ spec),
  `backend/src/modules/flaix/diagnostic-suivi-flaix.ts` (+ spec),
  `backend/src/modules/flaix/commandes-ecartees.spec.ts`,
  `brain/audits/DIAGNOSTIC_COMMANDE_FLAIX_ABSENTE_2026-12-04.md`.
- Modifiés : `backend/src/main.ts`,
  `backend/src/modules/venues/public-venues.controller.ts`,
  `backend/src/modules/flaix/flaix.controller.ts`,
  `backend/src/modules/flaix/commandes-client-flaix.service.ts`,
  `backend/src/modules/flaix/surveillance-commandes-flaix.service.ts`.

## Base de données
Aucune migration.

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Serveur, unitaires (à 1.7.139) | `pnpm test` dans `backend/` | vert (1393 tests, 106 suites) |
| Serveur, typage | `pnpm run typecheck` | vert |
| Intégration | `pnpm test:integration` (Docker) | vert (248 tests, 30 suites) |
| CI sur `main` | GitHub Actions | verte pour chaque commit à partir de `377a699` |
| En production | trois essais réels de Rémi (Aix, Dôme hotmail, Dôme Gmail) | journaux lus, cause établie |

## Documentation mise à jour
`REPRISE.md` (bloc « Incident du Dôme »), `CHANGELOG.md` (1.7.133 → 1.7.139),
`brain/ROADMAP.md`, `brain/BUGS_ET_INCIDENTS.md` (BUG-2026-085,
INC-2026-005), `brain/SECURITE.md`, `brain/TESTING_STRATEGY.md`,
`GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md`.

## Risques restants
- **Tant que Flaix n'a pas corrigé**, les clients du Dôme ne voient pas leur
  commande dans BreakEat : pas de suivi, pas de « prête », pas de Live
  Activity, pas de note. **La commande n'est pas perdue** : elle est chez
  Flaix, payée, confirmée au client par Flaix, et servie au comptoir.
- « Liste Flaix lue » écrit une ligne à chaque lecture fraîche de « Mes
  commandes » : à alléger (`debug`) une fois la correction vérifiée.
- La clé d'API Flaix a été exposée à Codex pendant l'enquête (INC-2026-005) :
  à remplacer.

## Déploiement
Chaque version de journaux est partie sur `main` (Railway), vérifiée par
`/health` (`commit` = `origin/main`) avant de demander un essai à Rémi.

## Retour arrière
Les journaux se retirent sans effet sur les données (aucune écriture en base).

## Suite
1. **Développeur Flaix** : dire pourquoi la boutique du Dôme manque à l'API, et
   corriger.
2. **Vérifier sa correction** : Rémi commande au Dôme, ouvre « Mes
   commandes » ; dans Railway (Deploy), « Liste Flaix lue » doit citer le Dôme
   dans « lieux » et la commande en tête des « premières », puis « Commande
   Flaix suivie : n° … ».
3. Passer « Liste Flaix lue » en `debug`.
4. Trancher avec Rémi les trois correctifs de Codex restés en attente (dire
   « Flaix indisponible » au lieu de « Aucune commande » ; contourner le cache
   au premier suivi ; reprise différée au-delà des 17 s de l'app).
5. Remplacer la clé d'API Flaix (INC-2026-005, Rémi).

**Leçon** : un essai qui réussit dans une boutique Flaix ne prouve rien pour
une autre — la liste de l'API peut différer d'une boutique à l'autre. Au
prochain lieu Flaix branché, faire un essai **dans ce lieu**, et lire « Liste
Flaix lue ».

## Résolution (07/12/2026)
Rémi, le 07/12 : « la clé API n'avait pas accès au Dôme et au Palais des sports. Le problème est réglé. » La clé que BreakEat utilise pour lire les commandes Flaix n'était autorisée que pour certaines boutiques : l'API ne pouvait pas rendre les commandes de ces deux lieux, d'où « 50 commandes rendues, pas celle-ci ». Aucun code BreakEat n'a changé. À vérifier : une commande au Dôme qui apparaît dans « Mes commandes », et dans Railway « Liste Flaix lue » qui cite le Dôme. **Leçon** : quand un seul lieu Flaix ne remonte pas, demander d'abord à quelles boutiques la clé donne accès. Précision de Rémi le 07/12 : il a coché les lieux externes dans son back-office admin Flaix ; la clé, elle, n’a pas été remplacée (INC-2026-005 ouvert).
