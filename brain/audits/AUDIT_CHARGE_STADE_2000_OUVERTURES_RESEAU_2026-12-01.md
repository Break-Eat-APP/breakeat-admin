# Banc de charge et réseau — 2000 ouvertures dans un stade

**Date :** 1 décembre 2026  
**Code backend testé :** version du dépôt `1.7.108` (production vérifiée précédemment : `ac0910f`)  
**Cible :** clone local isolé, jamais la production.  
**Données :** PostgreSQL jetable, 50 lieux, 3 saisons et 1950 événements; Redis jetable.  
**Nettoyage :** backend de test et conteneurs jetables arrêtés; le conteneur PostgreSQL préexistant `flaix-expert-postgres-1` n’a pas été touché. Aucun code applicatif modifié.

## Résumé des résultats

Le scénario qui ressemble le mieux à **2000 personnes qui ouvrent l’app dans un même stade**, avec géolocalisation et une seule visite d’accueil par téléphone, a servi toutes les requêtes. Le serveur local a cependant mis **environ 11 secondes au p95** pour rendre la liste de lieux. Sous un modèle de réseau dégradé (150 ms de trajet ajouté, 2 % de pertes de requêtes), presque toutes les lectures ont fini par réussir grâce aux reprises, mais le délai restait de plusieurs secondes.

La recherche large qui rend **50 lieux** a, elle, très mal tenu 2000 ouvertures simultanées : 1981 sur 2000 requêtes ont dépassé le délai de 30 secondes du banc. Ce n’est pas le parcours normal à l’intérieur du stade quand la localisation fonctionne, mais c’est un cas à surveiller si les utilisateurs cherchent un terme générique qui retourne tout le catalogue.

Cela ne certifie pas une capacité de 2000 utilisateurs sur Railway ni une expérience « fluide » en vraie enceinte. Le banc tourne sur un poste Windows qui exécute aussi le backend, le générateur et les bases; aucun téléphone/émulateur Android n’était disponible. Les mesures d’ouverture de l’interface et de téléchargement de vraies images n’ont donc pas été faites.

## Parcours reproduit

Le code livré (`App.expo.tsx`, entrée effective Expo) lance sans attendre le signalement anonyme `APP_OPEN`. L’écran d’accueil demande ensuite les lieux après la localisation et un délai de recherche de 300 ms. Pour chaque visiteur simulé, le scénario reproduit donc :

1. `POST /api/v1/frequentation` avec un `APP_OPEN` unique;
2. 300 ms plus tard, `GET /api/v1/public/venues?lat=43&lng=1&radiusKm=10`.

Les coordonnées du banc représentent un supporter dans le stade; tous les clients partagent l’adresse IP locale, comme des appareils qui sortiraient derrière un même NAT. Les POST sont écrits et contrôlés dans la base jetable.

## Mesures

| Essai | Concurrence et périmètre | Résultat |
|---|---|---|
| Recherche large | 100 clients, réponse d’environ 263 Ko/client | 100/100 en 200; p95 **2,63 s** |
| Recherche large | 500 clients | 500/500 en 200; p95 **12,72 s** |
| Recherche large | 2000 clients, délai client de 30 s | **19** réponses 200; **1981** délais dépassés; p95 > **30 s**; mémoire backend observée après la rafale : environ **2,08 Gio** |
| Proximité 10 km | 2000 GET simultanés, un lieu à portée | 2000/2000 en 200; p50 **10,00 s**, p95 **10,18 s**, p99 **10,20 s**; corps moyen **27,8 Ko**; débit global **194 requêtes/s** |
| Ouverture anonyme complète | 2000 POST `APP_OPEN` + 2000 recherches, démarrées en rafale, recherche retardée de 300 ms | 2000 POST 204 et 2000 GET 200; p95 POST **3,31 s**, p95 GET **11,17 s**; **2000 lignes** de visite vérifiées en base; fin de la vague en **12,33 s** |
| Réseau simulé | 2000 lectures; 150 ms ajoutés par requête; perte aléatoire de 2 %; deux reprises GET avec temporisation | **1998/2000** GET en 200, 2 erreurs de connexion finales; p95 **9,35 s** dans cette passe; POST `APP_OPEN` : **1952/2000** réussis et 48 pertes simulées, sans reprise |

Les temps du parcours de proximité et de la simulation réseau ont varié d’une passe à l’autre (cache de lecture de 15 s, pression CPU et mémoire). La comparaison du p95 réseau n’est donc pas un test contrôlé de l’effet exact des 150 ms. La simulation a ajouté délai et pertes au niveau applicatif; elle ne reproduit pas l’ordonnanceur radio, le partage de capacité 4G/5G d’un stade, les interférences ni le basculement des antennes.

## Interprétation pour 60 000 spectateurs et 2000 ouvertures

Avec les **2000** ouvertures demandées, le chemin anonyme testé produit environ 4000 appels API : un signalement d’audience et une lecture de découverte par personne. Le plafond configuré du limiteur par IP est 60 000 appels par minute par défaut; ces deux appels par visiteur restent sous ce plafond, même si les personnes partagent une IP de stade.

Le test ne représente pas les 60 000 téléphones connectés au réseau cellulaire : seuls 2000 clients virtuels font des requêtes. Il ne couvre pas non plus le démarrage authentifié, qui peut ajouter le rafraîchissement des notifications, les commandes suivies, les jetons push, le profil et les favoris. La capacité de la cellule réseau dépend de l’enceinte et de l’opérateur; elle ne peut pas être déduite d’un banc sur localhost.

Le p95 local proche de 11 s est **préoccupant pour la perception d’instantanéité** même si toutes les requêtes aboutissent. L’application interrompt les lectures au bout de 15 s et ne rejoue pas un GET dont le délai a expiré (pour éviter d’ajouter du travail à un serveur saturé). Sur ce banc, le scénario géolocalisé est resté sous 15 s; la marge est néanmoins faible. Le scénario de recherche large dépasse le délai du client et fait apparaître un échec utilisateur.

## Images et gain de poids

Ces requêtes mesurent le JSON de découverte, **pas des photos ou logos R2**. Le jeu semé ne contenait pas d’images et aucun POST d’image authentifié n’a été réalisé. Je ne peux donc pas présenter une mesure avant/après de poids d’image, de cache hit ou de délai d’affichage de photo.

La préparation image validée dans le dépôt continue de plafonner les nouvelles photos à 1600 px et les logos à 512 px; R2 était joignable en production selon le test réel `/ready` du rapport précédent. Cela devrait réduire la charge des images déposées, mais les chiffres de ce banc ne mesurent pas ce bénéfice. Les anciennes URLs n’en profitent pas automatiquement.

## Limites de validité

- Backend, générateur et bases partagent le même poste Windows. Le CPU local devient le goulot et les latences ne prédisent pas celles d’une instance Railway.
- Le scénario fait 2000 requêtes simultanées, une fois chacune; il ne simule pas 60 000 connexions persistantes, WebSockets ou les équipements réseau d’un stade.
- La vague principale représente des visiteurs anonymes. Le trafic d’utilisateurs connectés et les appels vers les notifications/commandes n’ont pas été inclus.
- Le modèle « réseau médiocre » est artificiel. Un essai terrain nécessiterait des téléphones, du throttling réseau contrôlé et une vraie couverture d’enceinte.
- Aucun téléphone/émulateur Android n’était disponible (`adb` absent); le temps froid du splash natif et le temps jusqu’à la première image visible ne sont pas mesurés.
- La première simulation via proxy local a saturé le proxy lui-même et a été écartée. Les chiffres réseau ci-dessus viennent de la simulation applicative directe, pas de cette tentative.

## Avis et suites prioritaires

**Avis :** le backend absorbe la vague attendue de 2000 ouvertures géolocalisées dans ce test isolé sans erreur HTTP ni perte de visites. Cela ne veut pas dire que l’écran sera immédiat : environ 11 s au p95 est trop élevé pour considérer le démarrage confortable. Et le chemin de recherche large s’effondre nettement à 2000 clients.

Je recommande avant de conclure à une capacité stade : refaire le même banc sur une recette avec les ressources Railway prévues pour la production, puis comparer 500/1000/2000 avec statistiques CPU, RSS, pool PostgreSQL, p95/p99 et erreurs. Ajouter au scénario authentifié les vraies requêtes d’accueil, et mesurer séparément l’affichage d’une image R2 en cache froid/chaud. Enfin, tester au stade ou sur appareils avec réseau dégradé contrôlé; le test localhost ne peut pas qualifier les antennes.
