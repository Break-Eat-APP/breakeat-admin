# Audit de suivi — corrections Claude Code, rapidité et points restants

**Date :** 29 novembre 2026  
**Dépôt :** `C:\dev\breakeat-admin`  
**État examiné :** `b5bb2d13` (branche `main`), application 1.7.90  
**Comparaison :** changements depuis `5d5f35d` (version 1.7.87, base de l’audit précédent).  
**Méthode :** revue du code et des tests ajoutés, lecture des rapports/changelogs et des résultats de build/mesure consignés par Claude Code. Les tests et exports n’ont pas été relancés dans cette revue. Aucun fichier applicatif n’a été modifié.

## Verdict

Claude a traité les principaux constats de l’audit précédent de façon cohérente. Les trois gains les plus tangibles sont :

1. l’échec du démarrage de l’API devient fatal au processus au lieu de laisser une instance vivante sans serveur ;
2. les GET mobiles peuvent reprendre deux fois après une coupure réseau ou un 502/503/504, en excluant les écritures, les 429 et les délais dépassés ;
3. l’écran de proximité ne projette plus tous les lieux et leurs événements avant de garder ceux du rayon.

Les mesures publiées sont encourageantes : export Android annoncé à 7,3 Mo au lieu de 17,3 Mo, et scénario local « proche » annoncé à 112 req/s au lieu de 22, avec p50 de 0,38 s au lieu de 2,35 s. Ce sont des résultats importants, mais spécifiques au build, aux données semées et à la machine du banc ; je ne les présente pas comme des mesures indépendamment reproduites ici.

Les corrections de sécurité de dépendances et d’amorçage sont justifiées. La reprise réseau est bien bornée et ne rejoue pas les commandes. Elle gagnerait toutefois à libérer explicitement les corps de réponses qu’elle abandonne, et à respecter l’annulation pendant le délai entre deux essais. Enfin, l’optimisation de proximité réduit fortement le calcul par requête, mais la lecture initiale reste fondée sur tout le catalogue actif en cache : ce n’est pas encore une recherche géospatiale indexée qui évolue à coût constant.

**Appréciation générale :** bonnes corrections, avec des garde-fous réfléchis. Il reste de la marge pour rendre l’application plus rapide, surtout en empêchant les requêtes obsolètes côté mobile, en réduisant le travail côté base sur les grands catalogues et en mesurant le démarrage réel sur appareil.

## Corrections de l’audit précédent

### 1. Démarrage API : correction correcte et prioritaire

**Avant :** le filet global `unhandledRejection` consignait les rejets et permettait au processus de continuer. Si `bootstrap()` rejetait pendant `listen`, le processus pouvait rester vivant sans accepter de trafic ; un superviseur ne le redémarrait pas nécessairement.

**Maintenant :** `main.ts` appelle `demarrerOuQuitter(bootstrap)`. Le helper attend le démarrage, journalise un échec et appelle `process.exit(1)`. Le filet global reste en place pour les rejets accessoires qui surviennent après le démarrage.

**Verdict : corrigé.** Le chemin d’erreur est petit, explicite, et un test unitaire couvre succès et rejet. Le changelog de Claude rapporte aussi un essai de serveur compilé avec base injoignable et code de sortie 1. La séparation « échec initial fatal / rejet post-démarrage journalisé » répond directement au problème signalé.

**À garder à l’œil :** le gestionnaire global qui continue après un rejet reste une décision de résilience à risque. Il évite les coupures intempestives, mais un rejet inattendu peut laisser un composant dans un état incohérent. Chaque événement ainsi journalisé doit être corrélé aux alertes et à la readiness. Le correctif du démarrage ne traite pas ces incidents post-démarrage, ce qui est normal mais mérite une surveillance.

Référence : [demarrage.ts](C:/dev/breakeat-admin/backend/src/common/helpers/demarrage.ts), [main.ts](C:/dev/breakeat-admin/backend/src/main.ts), [demarrage.spec.ts](C:/dev/breakeat-admin/backend/src/common/helpers/demarrage.spec.ts).

### 2. Dépendances : versions corrigées

- Les trois applications Next passent de 15.5.28 à 15.5.29.
- L’override pnpm porte `effect` à `^3.22.1`, la version corrective minimale annoncée pour l’avis high relevé via Prisma.
- Le lockfile a été modifié en même temps.

**Verdict : correction alignée sur les avis de l’audit.** Le rapport de Claude indique `pnpm audit --prod` à 19 avis et zéro high non ignoré après mise à jour. L’override reste dans la majeure 3, ce qui réduit le risque de rupture avec Prisma 6.

**Réserve :** les quatre avis high ignorés dans la configuration n’ont pas été réévalués dans ce changement. Une liste d’exclusions ne doit pas devenir une liste permanente ; consigner pour chaque GHSA pourquoi il est ignoré, son propriétaire, et une date de réexamen. Je n’ai pas relancé `pnpm audit` dans cette revue.

Références : [pnpm-workspace.yaml](C:/dev/breakeat-admin/pnpm-workspace.yaml), manifestes de [admin](C:/dev/breakeat-admin/apps/admin/package.json), [backoffice](C:/dev/breakeat-admin/apps/backoffice/package.json) et [opérateur](C:/dev/breakeat-admin/apps/operator/package.json).

### 3. Reprise des GET mobiles : conception saine, deux finitions à prévoir

Le nouveau wrapper :

- ne reprend que les méthodes GET ;
- tente au plus deux reprises, avec pauses croissantes et jitter ;
- reprend les erreurs réseau et les statuts 502/503/504 ;
- laisse passer 429 et les autres réponses ;
- exclut les erreurs d’annulation et `DelaiDepasse` ;
- ne rejoue donc pas une commande ou un paiement POST dont le résultat pourrait être ambigu.

Les sept tests ajoutés couvrent ces règles, y compris l’absence de répétition des POST et les erreurs de timeout/annulation.

**Verdict : le garde-fou contre les doubles écritures est bon.** C’est nettement plus sûr que d’appliquer une politique globale à toutes les requêtes. Le jitter évite aussi de réaligner les clients après une panne courte.

**P2 — corps de réponse 502/503/504 non annulé avant la reprise.** Lorsque `fetch` renvoie une réponse passagère, le code attend puis lance une nouvelle requête sans consommer ni annuler `res.body`. Suivant le moteur et le transport, la connexion abandonnée peut rester occupée jusqu’à nettoyage. Sur un pic de clients, libérer le corps avant de réessayer est plus sûr. À vérifier dans le comportement React Native du fetch utilisé.

**P2 — délai de reprise non annulable.** Le signal d’écran est transmis au fetch, mais pas à `attendre()`. Si l’écran quitte pendant la pause, l’appel dort encore jusqu’à 1,875 s au maximum, puis tente un fetch avec le signal déjà annulé. Il ne devrait pas émettre une requête réseau effective, mais il garde un travail et une promesse en vie inutilement. Rendre l’attente interruptible par le signal est une finition propre.

**P2 — toute erreur `Error` non nommée AbortError/DelaiDepasse est considérée réseau.** C’est raisonnable pour les erreurs natives courantes, mais le contrat est large : une erreur de programmation remontée depuis un adaptateur de fetch serait également rejouée. Garder le wrapper au plus près de `fetch`, et documenter les types d’erreurs attendus, limite ce risque.

Référence : [reprise-lecture.ts](C:/dev/breakeat-admin/apps/mobile/src/lib/api/reprise-lecture.ts), [tests de reprises](C:/dev/breakeat-admin/apps/mobile/src/lib/__tests__/reprise-lecture.test.ts).

### 4. Polices et icônes : bonne réduction, mesure à préciser

Les imports par index de famille ont été remplacés par des imports de styles de polices et de familles d’icônes précises. C’est exactement le type de correction qui réduit les assets Metro sans changer le dessin des écrans. Le commentaire d’entrée a aussi été corrigé pour identifier `App.expo.tsx` comme l’entrée réellement publiée.

Claude consigne : **17,3 Mo → 7,3 Mo** sur export Android et **61 polices → 13**, puis vérification visuelle sur export web.

**Verdict : réduction substantielle et approche convaincante.** Le gain de 10 Mo est utile au téléchargement et aux mises à jour. Il ne faut pas en déduire que le premier lancement sur téléphone est forcément 10 Mo plus rapide : les ressources d’un build natif sont embarquées, tandis que le chargement local des polices et la rehydratation d’authentification sont les deux barrières avant le premier rendu.

**À améliorer ensuite :** conserver le rapport d’analyse du bundle/export comme artefact de build et comparer le poids à chaque version. Le nombre « 13 polices » paraît cohérent avec les imports actuels. Ne retirer des polices ou icônes supplémentaires qu’après comparaison de couverture des glyphes et rendu sur les écrans natifs.

Référence : [App.expo.tsx](C:/dev/breakeat-admin/apps/mobile/App.expo.tsx).

### 5. Recherche proche des lieux : gain local réel, limite d’échelle restante

Le code fait maintenant trois choses pertinentes :

- sans position ni texte de recherche, la route répond vide avant lecture ;
- avec une position et sans terme, elle élimine les lieux clairement hors rayon avant `structuredClone` et projection des événements ;
- elle garde un filtre exact final à `distanceKm <= radius`, après le préfiltre avec petite marge `radius + 0.05`.

La marge du préfiltre est donc un filet de sécurité de calcul ; elle ne fait pas apparaître des lieux hors rayon dans le résultat final. Le cache brut reste partagé, et chaque requête obtient une copie avant projection, ce qui évite de muter les données mises en cache.

Claude indique avoir ajouté des tests pour la réponse vide, les lieux proches seuls et la conservation du bord de rayon. La mesure consignée sur 50 lieux/1 950 événements passe de 22 à 112 req/s sur `proche`, p50 de 2,35 s à 0,38 s. Pour `stade`, qui renvoie réellement 50 lieux, le chiffre reste au niveau du bruit : c’est logique, car tout le catalogue doit encore être projeté.

**Verdict : correctif local bien ciblé et gain net sur le cas d’usage normal.** Il n’altère pas la règle exacte du rayon ni le masquage métier tel qu’il apparaît dans le diff.

**P2 — le filtre de proximité n’est pas poussé dans la requête SQL.** `lire(where)` récupère en cache tous les lieux actifs correspondant au statut, puis le prédicat Haversine s’exécute en JavaScript. Les événements des lieux viennent également avec la lecture mise en cache. Le travail de projection/copie est réduit, mais la première lecture et le parcours O(nombre de lieux) demeurent. Sur un catalogue de 50 lieux, c’est suffisant ; avec plusieurs milliers, le CPU, le volume mémoire et la durée de remplissage du cache grandissent encore.

**P2 — recherche textuelle non paginée à contrôler.** Une recherche assez générale peut toujours projeter tous les résultats correspondants. Le jeu de test annonçait 50 résultats. Les mesures de production consignées par Claude (réponse de 1,4 Ko gzip) rassurent pour la requête mesurée, mais ne garantissent pas le comportement d’un terme qui matche un grand catalogue.

Référence : [public-venues.controller.ts](C:/dev/breakeat-admin/backend/src/modules/venues/public-venues.controller.ts) et [tests du contrôleur](C:/dev/breakeat-admin/backend/src/modules/venues/public-venues.controller.spec.ts).

## Autres changements récents

### Mot de passe oublié dans les consoles

La 1.7.89 ajoute le parcours au dashboard admin et au backoffice. Le client vérifie le format du code, la longueur du mot de passe et la confirmation avant l’appel. Les pages utilisent les endpoints reset déjà présents côté serveur ; le service génère un code à six chiffres avec le générateur cryptographique, ne stocke qu’un hash, expire en 15 minutes, limite à cinq essais et répond de façon neutre pour les adresses inconnues. Le contrôleur annonce une limite de débit par adresse.

**Verdict :** la page complète un mécanisme serveur existant ; rien dans les deux pages consultées ne révèle une exposition directe du code ou du mot de passe dans une URL. Les deux pages de 245 lignes sont quasi identiques : à moyen terme, extraire un composant partagé réduirait les risques de divergence (copie des validations, corrections UI ou accessibilité). Cela ne constitue pas un blocage sécurité et n’affecte pas sensiblement la vitesse.

**À tester en recette avant de considérer le parcours terminé :** envoi mail réussi et en échec, adresse inconnue, compte fédéré sans mot de passe, code expiré, cinq erreurs puis blocage, plusieurs demandes successives, révocation des autres sessions, fonctionnement sur mobile et clavier. Le changelog rapporte des tests d’interface avec API simulée ; ce n’est pas un essai de bout en bout avec le fournisseur mail.

## Peut-on encore alléger et accélérer ?

Oui, mais les meilleurs gains restants ne sont probablement plus dans les polices. Je classerais le travail ainsi :

### Priorité 1 — maîtriser les recherches obsolètes du mobile

Dans `venue-discovery.screen.tsx`, chaque modification de recherche après le debounce appelle `loadVenues`. Le chargement n’a ni `AbortController` ni numéro de séquence visible : si une recherche lente A se termine après une recherche B, sa réponse peut remplacer les résultats les plus récents. Les reprises augmentent le risque qu’une vieille lecture vive plus longtemps.

- annuler la requête précédente quand le terme ou l’écran change ;
- ignorer les réponses dont le numéro de séquence n’est plus courant ;
- éviter la recherche sans coordonnées si une localisation va arriver imminemment, ou conserver le premier chargement si une réponse vide rapide est préférable ;
- ajouter un test de réponses inversées A/B et de changement d’écran pendant une reprise.

C’est à la fois une amélioration de fraîcheur, une réduction de trafic et une protection contre le clignotement.

### Priorité 2 — filtrage de proximité côté base, si le catalogue doit grandir

Commencer par mesurer le nombre de lieux et d’événements lus en cache, le temps SQL, le temps de projection et le nombre de résultats. Si le catalogue croît, ajouter un préfiltre de boîte géographique en SQL avant de charger les relations d’événements, puis appliquer Haversine comme filtre final. Un index adapté aux coordonnées ou une extension géospatiale peut être envisagé, après vérification de l’infrastructure PostgreSQL.

La pagination ou une limite de résultats est à définir avec le produit : ne pas tronquer silencieusement les lieux trouvables par nom. Garder la recherche textuelle et la proximité comme deux intentions de recherche séparées.

### Priorité 3 — mesurer le vrai temps d’ouverture

La racine attend `fontsLoaded` puis `isLoading` avant de rendre l’application. Ajouter de la mesure par étape (démarrage JS, polices, hydratation, premier écran) sur appareils Android/iOS modestes et sur restauration avec réseau coupé. Afficher un état de démarrage explicite si une étape traîne. Ne pas couper l’attente d’auth avant de vérifier qu’aucune route privée ne peut apparaître brièvement.

### Priorité 4 — optimiser seulement après profilage

- Conserver le gzip Railway, confirmé par la réponse d’audit Claude pour le cas mesuré. Pas de double compression à ajouter sans vérification.
- Laisser `no-store` sur la réponse personnalisée tant que la confidentialité des liens Flaix n’est pas garantie pour un cache partagé.
- Examiner les écrans/image distants : tailles servies, dimensions, redimensionnement, placeholders et cache local. Cela peut peser davantage que les 7,3 Mo d’export à l’usage récurrent, mais aucun inventaire des images n’a été mesuré ici.
- Garder les animations, librairies et dépendances déjà présentes tant qu’un profil CPU/mémoire ne montre pas leur coût.
- Mesurer d’abord sur téléphone moyen et réseau simulé (latence, gigue, pertes), puis revalider en préproduction ; ne pas conclure à partir de la seule machine de développement.

## Contrôles à refaire au prochain build

Les chiffres présentés comme résultats Claude viennent de CHANGELOG et de la réponse d’audit : je ne les ai pas rejoués dans cette session. Pour une validation indépendante, le prochain contrôle utile est :

1. refaire l’export Android et archiver taille totale, poids par type d’asset, nombre de polices et taille HBC ;
2. relancer le même scénario de banc avec mêmes données, cache et paramètres, puis comparer p50/p95, débit, erreurs et santé API ;
3. ajouter au banc un gros catalogue (par exemple 500/2 000 lieux) pour révéler la limite O(n) du préfiltre JavaScript ;
4. tester interruption réseau, retour réseau et navigation hors écran avec le wrapper de reprises sur appareil ou émulateur ;
5. réaliser un parcours reset complet en environnement de recette, avec email réel contrôlé et sessions révoquées.

## Conclusion

Les corrections annoncées ne sont pas de simples retouches : le démarrage, les dépendances à risque, les ressources mobile et surtout la route de proximité ont été traités à la bonne couche. Les mesures documentées montrent une amélioration forte, en particulier sur le parcours proche.

Je ne vois pas de régression critique évidente dans les changements examinés. Les deux suites les plus utiles maintenant sont : **fiabiliser l’annulation et l’ordre des requêtes mobiles**, puis **pousser le filtre géographique vers la base si le catalogue continue de croître**. Pour accélérer l’ouverture, il faut d’abord mesurer séparément polices, hydratation et premier rendu sur téléphone ; le poids exporté a déjà été sensiblement réduit.
 

