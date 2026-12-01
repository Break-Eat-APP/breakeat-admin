# Audit Codex — cache des calendriers et préchargement (1.7.116–1.7.117)

**Date :** 01/12/2026  
**Dépôt relu :** `C:\dev\breakeat-admin`  
**Portée :** commits `bb5f759` (fiche serveur partagée, 1.7.116), `10a3eae` (cache téléphone et préchargement anticipé, 1.7.117), documentation associée. Aucun code applicatif modifié.

## Avis

Les optimisations sont cohérentes et ciblent bien le coût mesuré : la liste d’accueil n’embarque plus les saisons, la fiche d’un lieu est partagée côté serveur par lieu et niveau d’accès, et le téléphone peut afficher un calendrier récemment consulté avant le retour du réseau. Le préchargement d’images est borné à la première vue et à huit adversaires.

**Réserve importante avant de valider le cache téléphone : les fiches locales ne sont pas isolées par compte et ne sont pas supprimées à la déconnexion.** Le serveur filtre les événements privés par accès, mais la copie locale peut donc réafficher un calendrier obtenu par le compte précédent. La copie reste disponible jusqu’à 12 heures, et l’écran l’affiche avant la réponse du serveur. L’impact est local à l’appareil, mais c’est un contournement de la séparation des accès sur un téléphone partagé ou après changement de compte. Le cache en mémoire a le même défaut de portée.

## Constat confirmé — données de calendrier conservées entre comptes

- `apps/mobile/src/lib/fiches-sur-telephone.ts:19-23,44-61` : une seule clé AsyncStorage, `break_eat_fiches_lieux`, stocke des objets `PublicVenue` complets pour 12 h, sans identifiant de compte.
- `apps/mobile/src/screens/saison.screen.tsx:128-149` : l’écran lit et affiche cette fiche locale avant l’actualisation serveur. Si l’appareil est hors ligne, l’ancienne fiche reste visible.
- `apps/mobile/src/store/auth.store.ts:81-91` : `clearAuth()` enlève les jetons et l’utilisateur, mais ne supprime pas cette clé et ne vide pas non plus `lieu-en-memoire.ts`.
- `backend/src/modules/venues/public-venues.controller.ts:464-466,522,635-647` : le serveur filtre bien les événements selon les droits de l’appelant et ne construit la saison qu’à partir des événements accessibles. Un compte autorisé peut donc légitimement recevoir dans sa fiche un événement privé que l’autre compte n’a pas le droit de voir.

La remarque dans le commentaire du cache téléphone (« Rien de personnel dedans ») n’est donc pas garantie par le code : la fiche est différente selon l’ensemble des événements privés accessibles au compte. Le cache serveur est mieux cloisonné : sa clé inclut l’identifiant du lieu et l’ensemble des accès (`public-venues.controller.ts:891-899`). Cette isolation n’est pas reproduite dans les caches du mobile.

**Priorité : élevée, correction recommandée avant de promouvoir le cache téléphone comme sûr sur les appareils partagés.** Options correctes : ne persister que les champs et événements strictement publics; ou cloisonner mémoire et stockage par identifiant stable de compte, puis vider les caches à la déconnexion et au changement de compte. Les entrées d’un compte ne doivent pas être montrées avant d’avoir établi que le compte courant correspond. Ajouter un test de régression : compte A autorisé → cache écrit → déconnexion → compte B/non connecté, hors ligne et en ligne → aucun événement privé de A affiché.

## Gains et changements positifs

- **Moins de données sur l’accueil :** la liste publique ne porte plus le calendrier complet. Le calendrier complet n’est demandé que lorsqu’on ouvre la fiche du lieu.
- **Moins de travail redondant au serveur :** `cacheFiches` partage la projection par lieu et niveau d’accès pendant la durée configurée (15 s par défaut); `CacheCourt` fait attendre les requêtes simultanées sur la même lecture.
- **Préchargement raisonnable :** photos/logos et images des huit prochains événements, au lieu de toute la saison; les images ne bloquent pas la réponse de la fiche.
- **Démarrage étagé :** le lieu proche part après un délai aléatoire de 300 à 1 500 ms, et les tâches secondaires après 3 à 6 s. Cela répartit les rafales et préserve la requête utile à l’écran.
- **Commande protégée par le serveur :** la destination Flaix de la commande reste demandée au moment du toucher; le calendrier mis en cache ne doit pas décider si une commande est encore disponible.

## Mesures que j’ai refaites

Banc exclusivement local, avec PostgreSQL et Redis jetables créés pour cet audit, 50 lieux et 1 950 événements synthétiques. Aucun trafic envoyé à la production.

| Scénario | Résultat observé | Ce que cela établit |
|---|---|---|
| 2 000 lectures de la même fiche, départ réparti aléatoirement entre 300 et 1 500 ms | 2 000/2 000 réponses HTTP 200; durée totale 1,516 s; p50 5 ms, p95 44 ms, p99 53 ms, max 59 ms | La route et le cache serveur encaissent cette vague dans ce banc local avec un processus et une fiche commune. |
| Banc fourni, scénario `calendrier`, 50 clients pendant 5 s | 14 806 réponses HTTP 200; 2 956,5 req/s; p50 16 ms, p95 23 ms, p99 28 ms, max 50 ms | Bonne capacité locale sur la lecture répétée d’une fiche déjà préparée. |

**Limites :** ces mesures n’incluent ni Cloudflare/domaine public, ni TLS et réseau mobile, ni appareil réel, ni téléchargement des images, ni plusieurs lieux à forte diversité de droits, ni plusieurs instances/backend ou base de production. Elles ne prouvent donc pas une capacité de 2 000 clients en conditions réelles de stade. Le banc de 2 000 appels réutilise la même fiche; il teste surtout le cas de foule concentrée sur le même lieu.

## Tests ciblés lancés

- Backend : `public-venues.controller.spec.ts` et `cache-court.spec.ts` — **57 tests passés**.
- Mobile : `fiches-sur-telephone.test.ts`, `lieu-en-memoire.test.ts`, `demarrage-decale.test.ts` — **12 tests passés**.
- Ils couvrent les caches, expirations, bornes et délais. Ils ne couvrent pas encore le changement de compte avec présence d’un événement privé dans la fiche locale.
- Contrôle de `/health` après la vague locale : HTTP 200.
- Pas de test sur téléphone physique ni de test réseau dégradé dans cette passe.

## Conclusion

Les améliorations de charge et de préchargement sont pertinentes; mes mesures locales confirment un très bon résultat pour 2 000 accès rapprochés à une seule fiche. La validation globale reste conditionnée à la correction du cloisonnement des caches locaux par compte, puis à un test sur téléphone et réseau dégradé. À noter : l’API de production répondait au commit backend `bb5f759` lors du précédent contrôle; `10a3eae` concerne le mobile. Je n’ai pas vérifié quel build mobile est installé sur un appareil réel pendant cette passe.
