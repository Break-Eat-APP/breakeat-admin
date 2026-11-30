# Revue Codex — corrections Claude Code, version 1.7.99

**Date :** 30 novembre 2026  
**Dépôt :** `C:\dev\breakeat-admin`  
**Révision examinée :** `1d36a9b` — 1.7.99  
**Révision précédente :** `f6ed21a` — 1.7.98  
**Périmètre :** capacité des appels Flaix, poller de commandes, rattrapage des Live Activities, tests ajoutés.  
**Intervention :** revue en lecture seule et vérifications locales. Aucun fichier applicatif modifié. Aucun appel de charge envoyé à Flaix.

## Verdict

Les corrections apportent de vrais progrès : les appels de commandes sont plafonnés, les ouvertures simultanées d’un même compte partagent une lecture, le cache ne se vide plus d’un coup, et le rattrapage passe au-delà des 200 premières Live Activities. Les tests ajoutés couvrent ces principaux cas et passent.

La capacité annoncée reste cependant théorique. Le plafond de 50 limite les appels **en cours**, mais sa file d’attente n’a ni taille maximale, ni durée maximale, ni annulation. Sous un pic, les requêtes peuvent rester en mémoire et attendre bien plus longtemps que les cinq secondes affichées dans le code. Deux risques résiduels concernent aussi la détection du retard et l’équité entre Live Activities en échec.

## Résultats positifs confirmés

- `Limiteur` empêche plus que le plafond configuré de partir simultanément.
- Deux lectures concurrentes du même e-mail partagent désormais une promesse unique. Le cache conserve au plus 5 000 entrées et évince la plus ancienne.
- Le suivi traite ses commandes avec une concurrence dynamique plutôt que par paquets qui attendent tous le plus lent.
- Les activités sont parcourues par pages d’identifiants. Le test ajouté place cinq activités à rattraper parmi 250 et confirme qu’elles reçoivent toutes leur mise à jour.
- Le timeout HTTP de cinq secondes protège bien chaque appel Flaix une fois qu’il a commencé.

## Points à corriger ou à garder sous surveillance

### P1 — La file d’appels Flaix est sans borne et le timeout ne couvre pas l’attente

Dans [`limiteur.ts`](../../backend/src/modules/flaix/limiteur.ts), les appels au-delà du plafond sont ajoutés à `file`, un tableau sans taille limite. `AbortSignal.timeout(5000)` est créé dans le callback réseau, donc **après** l’attente du créneau. Le contrôleur ne passe pas de signal d’annulation du client à cette file.

À 50 appels actifs et une API qui répond près de cinq secondes, 5 000 demandes distinctes représentent théoriquement jusqu’à environ 500 secondes d’attente en vagues, avant même les lectures de statut qui suivent chaque lecture de liste. Ce chiffre illustre le risque, ce n’est pas une mesure de charge. Le client mobile peut avoir abandonné depuis longtemps alors que la requête serveur attend toujours.

**Recommandation :** borner la longueur de la file, donner un délai total couvrant attente et réseau, retirer les demandes annulées/expirées, et rendre une réponse de surcharge contrôlée quand la file est pleine. Ajouter des tests d’attente, expiration, annulation et libération de place. Ne relever aucune limite sans accord de débit Flaix.

### P2 — Le message « EN RETARD » peut être faux, et ne mesure pas toute saturation

Le poller appelle `direLeRetard` dès que `dus.length === PAR_TOUR`. Or la requête utilise `take: PAR_TOUR` : ce résultat indique que le lot est **plein**, pas qu’il y a nécessairement plus de commandes dues que le lot. Exactement 300 commandes dues avec une limite de 300 déclenchent donc un avertissement qui dit pourtant « 300 commande(s) dues pour 300 lectures ».

À l’inverse, la surveillance s’appuie sur cette même sélection à chaque tour et ne mesure pas directement l’âge global du backlog ni le débit effectivement terminé. La valeur de 20 lectures/s (`300 / 15`) est un maximum arithmétique qui suppose que le lot finit en 15 secondes et que les autres appels ne consomment pas la limite.

**Recommandation :** ne journaliser l’état en retard qu’après un `count > PAR_TOUR` (ou mesurer l’âge réel de la plus ancienne commande due), et distinguer un lot plein d’un retard constaté.

### P2 — Une panne APNs persistante sur les 200 premières peut retarder les suivantes

La pagination s’arrête dès que 200 activités nécessitant une mise à jour sont collectées. Si l’envoi APNs échoue de façon répétée pour ces mêmes 200 premières lignes, leur `etatEnvoye` ne change pas ; au tour suivant, elles sont sélectionnées à nouveau et les activités suivantes peuvent rester derrière elles.

Le correctif supprime bien la famine causée par 200 activités déjà à jour. Il ne garantit pas encore l’équité en cas d’échec persistant des envois.

**Recommandation :** suivre les échecs avec une prochaine date de tentative et un backoff, et faire progresser le traitement au-delà des activités temporairement en échec. Ajouter un test où plus de 200 premières activités échouent et où une activité ultérieure réussit.

### P2 — Le plafond ne couvre pas tous les échanges externes appelés « Flaix »

Le `Limiteur` est partagé par les appels liste et `/status` du `CommandesClientFlaixService`, donc il couvre bien le poller de commandes et l’écran « Mes commandes ». Il ne couvre pas automatiquement les autres clients HTTP du module, notamment l’import des matchs. Le plafond est également **par processus serveur**, pas global : plusieurs réplicas multiplient la limite totale.

**Recommandation :** conserver cette portée explicite dans le dimensionnement. Si Flaix fixe une limite globale par clé API, utiliser un limiteur distribué ou répartir un budget total convenu entre les réplicas, et intégrer les autres appels concernés dans ce budget.

### P2 — Lecture paginée des Live Activities à coût croissant

Le rattrapage parcourt les lignes actives par `id` jusqu’à trouver 200 mises à jour à envoyer ou atteindre la fin. Les activités déjà à jour ne sont pas renvoyées à APNs, ce qui corrige le défaut fonctionnel, mais elles sont tout de même relues à chaque tour. Le schéma a un index `[jeton, status]`, mais pas d’index dédié à `status` avec `id` pour cette requête.

**Recommandation :** surveiller le coût PostgreSQL lorsque le nombre d’activités actives augmente ; si nécessaire, indexer le parcours ou isoler les activités à renvoyer via un état/une date de prochaine tentative.

## Ce que signifient les chiffres de capacité

Le poller sélectionne 300 suivis dus au maximum toutes les 15 secondes, soit 20 lectures/s **par instance en théorie**. Les commandes avant « prête » sont relues à 15 secondes ; après « prête », à 60 secondes. Pour 1 000, 2 000 et 5 000 commandes toutes en préparation, il faudrait respectivement environ 67, 133 et 333 lectures/s. Les valeurs 4, 7 et 17 instances sont des minima arithmétiques au plafond théorique ; elles ne constituent pas un dimensionnement de production et ignorent l’ouverture des listes, les états directs, les latences, les rappels, PostgreSQL, les pointes et les quotas Flaix.

Une rafale de clients ouvrant « Mes commandes » reste distincte du suivi périodique. Une liste peut déclencher jusqu’à cinq lectures de statut additionnelles. Le single-flight réduit les doublons pour un même compte et le limiteur freine les appels sortants d’un processus, mais il transforme une rafale en attente serveur plutôt qu’en débit garanti.

## Vérifications effectuées

- Jest ciblé : 2 suites, 35 tests réussis (`limiteur.spec.ts` et `commandes-client-flaix.service.spec.ts`).
- Intégration ciblée `suivi-commandes-flaix.int-spec.ts` : 20 tests réussis sur PostgreSQL 18 temporaire ; les 73 migrations se sont appliquées. Le scénario de 250 Live Activities est passé. Le conteneur temporaire a été supprimé ; le PostgreSQL préexistant `flaix-expert-postgres-1` n’a pas été modifié.
- `pnpm --filter backend typecheck` et ESLint des fichiers Flaix touchés : réussis.
- Aucun test de charge n’a été exécuté. Les tests locaux ne mesurent ni Railway, ni les quotas/latences Flaix, ni le comportement de la file à plusieurs milliers de requêtes.
- L’arbre de travail est resté sans modification applicative pendant la revue.

## Conclusion

**Les corrections de Claude sont globalement bonnes et les scénarios fonctionnels ajoutés passent.** Elles corrigent le trou de pagination des Live Activities et réduisent les doublons de lecture, sans démontrer que 1 000 à 5 000 commandes peuvent respecter leur fréquence de vérification. La première suite technique à donner est de rendre la file de requêtes bornée, annulable et couverte par un délai de bout en bout ; puis de corriger les deux cas de diagnostic/équité ci-dessus.

Avant un soir de forte affluence, il faut obtenir de Flaix un débit accepté, puis mesurer sur une recette avec latence, 429, 5xx et pannes prolongées. Aucun chiffre de production ne peut être confirmé par les tests présents.
