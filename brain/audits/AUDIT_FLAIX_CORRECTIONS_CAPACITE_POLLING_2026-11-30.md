# Audit suivi — corrections Flaix et capacité de polling

**Date :** 30 novembre 2026  
**Dépôt :** `C:\dev\breakeat-admin`  
**Révision examinée :** `23c3291e` — application 1.7.97  
**Corrections nouvelles :** commit `46f015f`, après l’audit Codex du 30/11.  
**Périmètre :** rappels, transitions d’état Flaix, retour arrière, lecture des commandes et capacité à 1 000–5 000 commandes.  
**Intervention :** revue de code, tests automatisés et intégration locale. Aucun appel de charge vers Flaix/production ; aucun code applicatif modifié.

## Réponse courte

**Les corrections fonctionnelles demandées sont maintenant présentes et les nouveaux tests passent. Mais le système actuel ne garantit pas un suivi rapide de 1 000 à 5 000 commandes actives sur une seule instance.** La limite de traitement du poller est de 300 commandes par tour de 15 secondes, soit **20 lectures d’état par seconde au maximum théorique par instance**, avant de tenir compte du temps réseau, de PostgreSQL, des rappels et des Live Activities.

Pour des commandes encore en préparation, la cible de code est une lecture toutes les 15 secondes : 1 000 commandes demandent environ 67 lectures/s, 2 000 environ 133/s et 5 000 environ 333/s. Le poller d’une instance ne peut pas soutenir ces cadences. Les états « prête » sont lus toutes les 60 secondes ; le besoin est moindre, mais 5 000 commandes prêtes demanderaient encore environ 83 lectures/s.

**Conséquence :** sous une très forte concentration, le code ne devrait pas faire planter l’application par lui-même, mais la file de vérification peut prendre du retard. Les changements d’état, les Live Activities et les notifications « prête » peuvent alors arriver après le délai prévu. Ajouter des instances peut accroître le débit du poller, mais ne prouve pas que Flaix acceptera le débit, et les ouvertures simultanées de « Mes commandes » forment une autre charge indépendante.

Je déconseille donc de promettre aujourd’hui une expérience « état vérifié en 15 secondes » pour 1 000–5 000 commandes avant un essai de charge Flaix en recette et une limite de débit convenue avec leur équipe.

## Ce que Claude a corrigé depuis le dernier audit

### Faux « prête » puis retour en préparation

**Correction confirmée dans le code :** si la commande était annoncée prête puis revient à un état connu de préparation/attente, le code remet `preteAnnoncee` et les essais à zéro. Le prochain passage réellement à « ready » peut envoyer une nouvelle notification. Le rythme de lecture revient aussi à 15 secondes.

Le nouveau test d’intégration couvre `READY → PREPARING → READY`, vérifie le changement de statut, le prochain horaire de lecture et les deux envois. Il vérifie également qu’un état inconnu ne rouvre pas l’annonce. C’est le cas précis qui manquait au lot précédent.

### Rappel « Note ta commande »

Le nouveau mécanisme ajoute un compteur, une date de prochaine tentative et trois essais maximum. Après un premier échec, il attend 2 minutes ; après le second, 10 minutes ; le troisième échec est abandonné et journalisé. La réservation en base évite que deux tours/instances envoient simultanément le même rappel. Les essais ne font pas échouer tout le tour du poller.

**Avis : amélioration pertinente et testée.** La commande reste notable dans l’application après abandon. La décision est donc « trois tentatives puis le lien reste dans Mes commandes », pas une garantie de notification coûte que coûte.

### Fenêtre de 24 h et date future

Le code indique maintenant explicitement que Flaix expose `passeeLe`, et pas l’heure de remise. Les commandes de liste ne sont donc retenues que si elles ont été passées dans les dernières 24 heures ; un horodatage futur est accepté uniquement avec une tolérance de cinq minutes. Le test d’intégration vérifie commande ancienne, date future et petite avance d’horloge.

**Réserve métier maintenue :** cela reste une fenêtre basée sur l’heure de commande, pas l’heure de remise effective. Claude a rendu cette limite explicite ; elle ne peut pas être corrigée exactement sans horodatage de remise dans le contrat Flaix ou dans le suivi direct.

### Compétition et accessibilité des tickets

Le complément de compétition ne franchit plus un deuxième séparateur, ce qui évite de retirer Lens de « Le Mans FC - Coupe de France - Lens ». Les tests correspondants ont été ajoutés.

Le ticket expose désormais les actions note/reçu aux lecteurs d’écran, et cache ses décorations. C’est mieux structuré dans le code ; le changelog reconnaît que VoiceOver/TalkBack et les gestes imbriqués ne sont pas validés sur un vrai téléphone.

## Charge externe vers Flaix : deux flux distincts

### 1. Le poller commun des commandes suivies

Constantes relevées dans `surveillance-commandes-flaix.service.ts` :

- tour programmé toutes les 15 secondes ;
- au plus 300 suivis dus par tour et par instance ;
- lots séquentiels de 10 appels simultanés ;
- une commande avant « prête » relue à 15 secondes ;
- une commande après « prête » relue à 60 secondes ;
- délai maximal d’un appel Flaix : 5 secondes.

Le plafond dû au lot est `300 / 15 = 20` commandes par seconde par instance, **si chaque tour finit dans son créneau**. Ce n’est pas un débit mesuré. Les groupes de dix sont attendus les uns après les autres : si les appels prennent plusieurs secondes, un tour peut dépasser 15 secondes, le verrou local fait sauter le tick suivant, et le débit réel devient plus faible. Une panne lente chez Flaix peut donc transformer la limite théorique en retard de file.

| Commandes actives à vérifier | Toutes « en préparation » (15 s) | Toutes « prêtes » (60 s) | Instances minimales théoriques à 20 lectures/s pour le seul poller |
|---:|---:|---:|---:|
| 1 000 | 67 lectures/s | 17 lectures/s | 4 / 1 |
| 2 000 | 133 lectures/s | 33 lectures/s | 7 / 2 |
| 5 000 | 333 lectures/s | 83 lectures/s | 17 / 5 |

Ces nombres sont un **calcul des cadences demandées par le code**, pas un dimensionnement de production. Ils supposent des commandes réparties régulièrement, des tours terminés à temps et aucune autre charge. Les étapes prêtes/préparation peuvent coexister ; dans ce cas, le besoin se calcule par `N_prete/60 + N_avant_prete/15` lectures/seconde. Il faut ajouter de la marge, les lectures de liste des clients, les tentatives de rappels et la latence de l’API externe.

### 2. Les clients qui ouvrent « Mes commandes »

Chaque ouverture appelle notre route `GET /flaix/mes-commandes`, qui relit la liste du client chez Flaix. Le cache est local au processus et dure 5 secondes, indexé par adresse e-mail. Pour une adresse différente, il ne réduit pas le trafic. Une requête de liste peut en plus lire jusqu’à cinq statuts de commandes en cours.

Ainsi, pour **5 000 clients qui ouvrent leur écran dans la même courte fenêtre**, la borne de code est :

- environ 5 000 lectures de listes Flaix ;
- jusqu’à 25 000 lectures `/status` supplémentaires si chaque liste a cinq commandes actives parmi les cinq premières lues ;
- donc jusqu’à environ **30 000 appels sortants** sur la rafale, avant même le poller de fond.

Le cas moyen d’une seule commande active par client serait plutôt de l’ordre de 10 000 appels. Ce sont des bornes logiques à partir du code, pas une mesure de trafic observé. Les requêtes simultanées d’une même adresse ne sont pas coalescées en une promesse partagée avant que la réponse soit mise en cache ; plusieurs ouvertures concurrentes d’un même compte peuvent donc aussi répéter la lecture.

À plus de 5 000 entrées, le cache actuel fait `clear()` de toute la map. Cela borne la mémoire, mais peut provoquer un effet de vague : les requêtes suivantes rechargent les mêmes clients sans cache. Un cache LRU avec expiration individuelle et coalescence des requêtes en cours serait plus régulier.

### 3. Live Activities et rappels

Deux autres quotas comptent lorsque l’événement grandit :

- les rappels de note cherchent au plus 100 lignes dues par tour de 15 secondes ; le plafond logique est d’environ 6,7 rappels/s par instance, si l’envoi et le tour finissent à temps ;
- le rattrapage des Live Activities lit au plus 200 lignes actives par tour. La requête n’a ni pagination/cursor ni filtre pour ne rendre que les lignes en retard. Une fois les 200 premières activités à jour et toujours actives, elles peuvent rester les mêmes au début de la requête ; les lignes suivantes risquent alors de ne jamais être examinées. À partir de plus de 200 activités actives, c’est un risque de famine concret à corriger (pagination stable ou requête limitée aux états à envoyer).

Le rattrapage APNs est séquentiel : chaque envoi est attendu avant le suivant. Une grande vague d’activités à mettre à jour peut donc prendre plusieurs tours et retarder la notification de note, exécutée ensuite dans le même tour du scheduler.

## Risques principaux à l’échelle évoquée

### P1 — Retard de suivi et des notifications prêtes

La cadence requise à 1 000–5 000 commandes avant « prête » est supérieure au plafond d’une instance. Le service traite un nombre borné de demandes ; les suivantes restent dues. Comme le push « prête » dépend de la lecture du statut, la notification sera retardée avec le poller. La sécurité des écritures n’est pas en cause, mais la promesse de fraîcheur l’est.

### P1 — Live Activities au-delà de 200 actives

Le `take: 200` sans ordre ni pagination ne garantit pas que toutes les activités reçoivent leurs changements. Le cas unitaire/actuel peut marcher avec moins de 200 activités et masquer le défaut. Ajouter un test d’intégration avec au moins 201 entrées : les 201e et suivantes doivent être rattrapées dans un nombre borné de tours, sans répéter indéfiniment les 200 premières.

### P2 — Pic quand les utilisateurs ouvrent l’historique

Le cache par e-mail ne mutualise pas les clients différents et la liste d’historique est relue de Flaix à l’ouverture. Un pic de milliers d’utilisateurs au même moment peut produire des milliers de POST liste synchrones, puis jusqu’à cinq lectures de statut par utilisateur. Le timeout à 5 s protège chaque appel individuellement, mais il ne limite pas le nombre de requêtes simultanées.

### P2 — Dépendance à la capacité/quotas Flaix

Le dépôt ne montre pas de limite de débit Flaix contractuelle, de réponse `429/Retry-After` testée en charge, ni de quota convenu. Ajouter des réplicas augmente la concurrence sortante et peut simplement déplacer la saturation vers Flaix, son quota ou le pool de connexions PostgreSQL. Il faut connaître la limite acceptable côté fournisseur avant de multiplier les instances.

## Recommandations de capacité

1. **Ne pas lancer un stress-test contre le Flaix réel.** Obtenir une cible de recette autorisée et une limite de débit écrite ; mesurer avec Flaix ou un simulateur local qui reproduit latence, 429, 5xx et timeout.
2. **Ajouter une file de travail globale**, partagée entre instances, avec débit cible configurable et concurrence plafonnée. Le polling par commande peut être étalé avec jitter pour éviter que 1 000 commandes créées au même moment soient toutes dues au même instant.
3. **Remplacer `take: 200` des Live Activities par une pagination/réservation stable** qui avance à travers toutes les activités en attente ; indexer les critères de travail et éviter de relire chaque activité déjà à jour.
4. **Coalescer la lecture de liste par compte** (single-flight) et remplacer le `clear()` de la map par une éviction LRU/TTL. Ajouter une limite de concurrence aux requêtes de liste et des métriques.
5. **Demander à Flaix un endpoint groupé d’états ou des webhooks.** Le coût de 1 appel par commande par période est le principal facteur de croissance. Un webhook retire l’essentiel du polling périodique ; un endpoint batch réduit la connexion et les coûts par commande.
6. **Instrumenter** : commandes actives/dûes, âge de la plus vieille lecture due, appels/s vers chaque endpoint Flaix, latence p50/p95/p99, 429/5xx/timeouts, taille du backlog Live Activity et des rappels, notifications envoyées/abandonnées.
7. **Valider les délais métier après mesure** : définir si « prête sous 15 s » est obligatoire. Si oui, la capacité de poller (ou un webhook Flaix) doit être dimensionnée pour respecter ce SLO avec marge, pas simplement pour que l’API reste debout.

## Tests exécutés

- `pnpm test` : réussi ; backend **1 274 tests**, admin 36, backoffice 27, opérateur 34, et suites mobile du workspace passées.
- `pnpm typecheck` : réussi sur tous les projets.
- `pnpm lint` : réussi sur tous les projets.
- Intégration backend : **30 suites / 246 tests réussis**, base PostgreSQL 18 et Redis jetables.
- Les 73 migrations actuelles, dont celle des tentatives de rappel, se sont appliquées sur la base de test.
- Les conteneurs temporaires ont été supprimés ; le conteneur PostgreSQL préexistant n’a pas été modifié.

Ces tests prouvent la logique de transition, de reprise et de réservation sur services simulés/base locale. **Ils ne mesurent pas la limite du serveur Flaix, le débit réel de l’hébergement, ni 5 000 appels simultanés.** Aucun appel de charge n’a été envoyé à Flaix.

## Conclusion

Les correctifs du 30/11 sont bons et leurs scénarios nouveaux passent. Le faux « prêt », les nouvelles tentatives de rappel, la fenêtre de date et le parseur ont maintenant des tests dédiés.

Pour 1 000, 2 000 ou 5 000 commandes actives, le point de risque n’est pas un bug aléatoire : c’est la capacité bornée du poller et la croissance linéaire des appels sortants. **Une instance est sous-dimensionnée pour tenir la cadence de 15 s sur ces volumes.** Et le rattrapage Live Activity à 200 lignes présente un risque séparé de famine. Avant un grand soir de match, il faut un endpoint batch/webhook ou une file globale avec un débit convenu avec Flaix, plus une mesure sur recette représentative.

