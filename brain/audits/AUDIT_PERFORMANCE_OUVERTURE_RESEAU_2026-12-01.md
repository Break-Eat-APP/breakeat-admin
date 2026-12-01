# Audit performance — ouverture, découverte et réseau

**Date :** 1 décembre 2026  
**Version en production vérifiée :** `818398a` (`1.7.114`)  
**Périmètre :** changements `1.7.111` à `1.7.114`, découverte des lieux, calendrier au clic, caches, images, ouverture en vague et réseau.  
**Production :** deux vérifications légères en lecture (`/health`, `/ready`) ; aucune charge ni écriture envoyée à la production.

## Avis général

Les améliorations de `1.7.111` à `1.7.113` répondent bien au problème principal de la découverte : la liste d’accueil n’embarque plus le calendrier complet, les réponses identiques d’un stade sont préparées une fois par instance, et quatre tâches secondaires de démarrage sont réparties sur une fenêtre de 3 à 6 secondes. La copie locale de six heures évite aussi de laisser l’accueil vide pendant le rafraîchissement.

Sur la base locale, la découverte géolocalisée a répondu à 2 000 requêtes simultanées sans erreur HTTP. Le préchargement du calendrier, réparti sur 3 à 6 secondes comme le fait l’application, a également répondu 2 000 fois sur 2 000. **C’est encourageant pour le parcours prévu, mais ce n’est pas une certification de capacité Railway ni de réseau de stade.**

La version `1.7.114` ajoute les filtres de blasons par sport et niveau dans les consoles ; elle ne change pas le parcours de découverte ou de calendrier de l’application mobile.

## Tests effectués

### Vérifications du déploiement

- Les appels `/health` et `/ready` ont indiqué le même commit `818398a` lors de quatre lectures chacun.
- `/ready` indique la base et les migrations prêtes, Redis partagé opérationnel, et R2 configuré avec écriture et lecture publique réussies.
- Ce contrôle R2 confirme le fichier de diagnostic, **pas** le cache HTTP d’une vraie photo ou d’un blason. `CF-Cache-Status`, `Content-Type` et `Cache-Control` d’un objet image restent à mesurer.

### Tests automatisés

- Backend : **98 suites, 1 343 tests réussis**.
- Application mobile : **31 suites, 250 tests réussis**.
- Filtres de blasons : **3 tests dans `apps/admin` et 6 dans `apps/backoffice`**, réussis.
- Typage backend, mobile, admin et backoffice : réussis.
- Migrations : **75 migrations** appliquées à la base PostgreSQL jetable ; semis de **50 lieux et 1 950 événements**.

### Banc local isolé

Le backend Nest a été lancé sur le port local `3100`, avec un PostgreSQL et un Redis créés uniquement pour ce banc. Les 50 lieux et 1 950 événements ont été semés dans cette base jetable. Le poste exécutait à la fois le serveur et le générateur ; ces résultats décrivent ce poste et ce montage, pas la production.

| Parcours testé | Résultat local |
|---|---|
| Première découverte géolocalisée, cache serveur froid | `200`, 5 lieux, **2 916 octets**, 83 ms ; aucun calendrier dans la liste |
| Fiche d’un lieu | `200`, 15 événements, **5 537 octets**, 27 ms ; réponse `no-store` |
| 2 000 découvertes géolocalisées simultanées | **2 000/2 000 en 200** ; p50 2,43 s, p95 2,48 s, p99 2,48 s ; corps moyen 2 916 octets, soit 5,56 Mio au total |
| 2 000 signaux `APP_OPEN`, délais répartis entre 3 et 6 s | **2 000/2 000 en 204** ; p50 13 ms, p95 82 ms, maximum 159 ms |
| 500 ouvertures simultanées du calendrier | **500/500 en 200** ; p50 805 ms, p95 831 ms |
| 1 000 ouvertures immédiates du calendrier | Deux essais instables : 697/1 000 puis 601/1 000 en 200 ; le reste a échoué au niveau connexion/délai, sans réponse HTTP. L’API répondait encore à `/health` après le test. |
| 2 000 préchargements du calendrier répartis sur 3 à 6 s | **2 000/2 000 en 200** ; p50 232 ms, p95 406 ms, p99 494 ms |
| 2 000 recherches texte `q=Stade`, limitées à 20 résultats | **2 000/2 000 en 200** ; p50 2,02 s, p95 2,09 s, p99 2,10 s |

L’ancienne mesure locale de découverte avait un corps moyen d’environ 27,8 Ko, avec le calendrier inclus. La réponse actuelle de 2 916 octets est environ **90 % plus petite** dans ce scénario. Ce rapprochement est indicatif, pas une mesure contrôlée sur réseau mobile : les versions, le client et le matériel ne sont pas strictement identiques.

## Points bien corrigés

1. **Le calendrier ne gonfle plus la réponse d’accueil.** La liste renvoie les cartes de lieux ; la fiche et ses événements sont demandés séparément au clic.
2. **La recherche large est plafonnée.** Elle ne renvoie plus tout le catalogue et ne projette plus le calendrier de 50 lieux pour une rangée d’accueil.
3. **La liste partagée est protégée des données personnalisées.** Le lien Flaix de la liste reste nu ; l’identité est ajoutée au moment de demander la destination de commande.
4. **La vague secondaire est mieux répartie.** Le test local de 2 000 signaux d’ouverture décalés a réussi intégralement.
5. **Le cache local est utilisé comme secours, pas comme vérité de commande.** La liste récente reste visible pendant le rafraîchissement ; le serveur reste la référence pour commander.
6. **Les nouveaux formats d’image limitent mieux les fichiers déposés.** La disponibilité de R2 est actuellement verte ; le gain de cache d’un vrai objet reste à mesurer.

## Retours à traiter

### P1 — Limiter le préchargement d’images d’un calendrier

`imagesDeLaFiche()` ajoute les photos, les blasons et les affiches de **toute** la saison, puis `chargerFiche()` appelle `Image.prefetch` pour chaque URL sans plafond. La donnée de test n’avait pas d’images : les tests de charge ci-dessus ne mesurent donc pas cette rafale.

À l’ouverture d’un lieu, je limiterais le préchargement à l’image du lieu et aux visuels réellement visibles au premier écran. Les autres images peuvent se charger quand leurs cartes approchent de l’écran. Cela évitera que chaque téléphone télécharge toute la saison sur un réseau mobile déjà chargé.

### P2 — Le cache de la liste n’enlève pas encore l’attente du tout premier rendu

`App.expo.tsx` retourne encore `null` tant que les 11 polices et la réhydratation de l’authentification ne sont pas terminées. La copie locale est lue ensuite, au montage de l’écran de découverte. Elle accélère donc l’arrivée de la liste, mais pas le rendu React initial. Sans appareil Android disponible (`adb` absent), le temps du splash et le délai jusqu’à la première carte n’ont pas pu être mesurés. Je garderais l’interface et mesurerais ce point sur téléphone avant de modifier le rendu.

### P2 — Une première ouverture de lieu quelconque n’est pas toujours instantanée

Après la réponse de découverte, l’application précharge le lieu le plus proche (à 2 km ou moins), après un délai aléatoire. Les autres lieux ne sont préchargés qu’au toucher. La fiche est gardée dix minutes en mémoire du processus mobile, mais pas sur disque. Un premier clic sur un lieu non préparé ou après fermeture complète de l’application doit donc encore attendre son endpoint. Le test local des 500 clics donne un p95 de 831 ms ; le comportement visible doit être mesuré sur téléphone.

### P2 — Le banc « calendrier » actuel ne teste pas le calendrier

Dans `backend/scripts/banc-de-charge/tirer.js`, le scénario `calendrier` appelle encore `/public/venues?lat=…`, c’est-à-dire la découverte. Il n’appelle pas `GET /public/venues/:id`, route réellement chargée au clic. Les résultats étiquetés « calendrier » par ce script ne doivent pas être interprétés comme une mesure de la saison. Le présent audit a mesuré cette route séparément.

### P2 — Cache de droits privés à durée courte

`cacheAcces` garde les événements privés accessibles à un utilisateur pendant 15 secondes. C’est utile pour éviter de relire ses appartenances à chaque requête, mais une révocation de groupe peut rester visible jusqu’à l’expiration de cette entrée. Si le produit exige une révocation immédiate, il faut invalider le cache au changement d’appartenance ; sinon, documenter explicitement cette fenêtre de 15 secondes.

### P2 — Les caches serveur sont par instance

Les caches de 15 secondes et la fusion de requêtes identiques vivent dans la mémoire d’une instance. Avec plusieurs répliques Railway, chacune chauffe son propre cache ; l’efficacité mesurée sur une instance ne doit pas être multipliée directement par le nombre de répliques. Redis partagé n’est à envisager que si la mesure en préproduction montre que les lectures SQL restent le goulot.

## Limites des mesures

- Pendant l’audit, des changements de travail non validés sont apparus dans `backend/.env.example` et dans le module back-office (`backoffice.service.ts` et `historique-ventes.ts`, avec leurs tests). Ils sont hors périmètre et sont restés intacts ; ce rapport ne les valide pas.
- Aucun téléphone iOS/Android ni simulateur Android n’était disponible ; pas de mesure d’ouverture visuelle, de décodage des images ou de première carte affichée.
- Le générateur et l’API étaient sur le même poste Windows et la plupart des appels venaient d’un seul processus. Les erreurs observées à 1 000 détails immédiats ne permettent pas de séparer la limite du serveur de celle du client/générateur.
- Les scénarios n’incluent pas les comptes authentifiés, les favoris, le jeton push, la cloche de notifications ou le suivi de commandes.
- Le réseau 4G/5G d’un stade, la perte radio et le trajet Cloudflare → Railway n’ont pas été reproduits dans cette passe.
- Les données de charge n’avaient pas de photos ni de blasons ; pas de mesure d’images froides/chaudes ni de hit Cloudflare.
- Les endpoints `/public/venues` restent en `Cache-Control: no-store`. Le partage testé est le cache interne du backend, pas une mise en cache CDN de la réponse API.

## Conclusion et suite recommandée

**Mon avis :** l’accueil a été fortement allégé et la stratégie de décalage évite de concentrer les préchargements du calendrier dans la même seconde. Le test local de 2 000 parcours décalés est positif. Je ne dirais pas encore « 2 000 spectateurs simultanés garantis » : la rafale directe sur les fiches a été instable à 1 000 dans ce montage, et aucune vraie enceinte ou recette Railway n’a été testée.

Ordre de suite conseillé :

1. borner les images préchargées à la première vue du calendrier ;
2. corriger le scénario `calendrier` du banc pour viser `GET /public/venues/:id` ;
3. rejouer la vague 2 000 sur une recette aux ressources de production, avec un générateur réparti sur plusieurs machines et des connexions clientes distinctes ;
4. mesurer le splash et le premier calendrier sur de vrais iPhone/Android ;
5. faire un dépôt d’image de club de test, puis mesurer ses en-têtes HTTP et le `CF-Cache-Status` après deux lectures.
