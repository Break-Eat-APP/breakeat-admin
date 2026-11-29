# Audit technique — charge, connectivité, sécurité et derniers développements

**Application :** BreakEat  
**Date :** 29 novembre 2026  
**Révision examinée :** `5d5f35d` (`main` / `origin/main`), version 1.7.87  
**Périmètre :** dépôt backend, applications mobile/admin/opérateur/backoffice, changements récents jusqu’à 1.7.87.  
**Type d’intervention :** audit et essais locaux. Aucun code applicatif n’a été modifié.

## Synthèse

Les tests automatisés locaux passent : tests du workspace, vérifications TypeScript et lint. L’audit confirme plusieurs protections solides côté API (validation globale stricte, Helmet, autorisations explicites sur les routes d’administration, bornes sur certains traitements et scripts de charge limités à localhost).

Les essais de charge montrent toutefois une saturation nette sur une seule machine de développement : les temps de réponse augmentent fortement dès 50 clients synthétiques, dépassent 11 secondes au p95 à 400 et 26 % des requêtes échouent par réinitialisation de connexion à 500. Ces chiffres ne donnent **pas** une capacité en utilisateurs de production : le générateur, l’API et PostgreSQL partageaient la même machine. Ils signalent surtout que les lectures ciblées et la taille de réponse méritent une optimisation et qu’un essai sur infrastructure représentative est nécessaire avant de promettre une capacité.

Sur réseau faible, un délai supplémentaire de 250–300 ms reste visible mais les réponses non perdues aboutissent. Les pertes simulées ne sont pas relancées automatiquement par le client réseau mobile observé. Le premier écran peut aussi effectuer deux recherches proches, et la réponse de découverte mesurée faisait environ 255 Ko sans compression HTTP constatée. Enfin, l’export Android Expo pèse environ 16,5 Mio dont 13,1 Mio de polices/ressources : c’est un poste d’optimisation pour téléchargement et mise à jour, tandis que le premier rendu attend le chargement des polices et l’hydratation de session.

## Vérifications automatisées

| Vérification | Résultat |
|---|---|
| `pnpm test` | Réussi, code de sortie 0. Mobile : 25 suites / 213 tests ; admin : 3 / 33 ; opérateur : 3 / 34. Les autres projets du workspace ont également passé la commande. |
| `pnpm typecheck` | Réussi pour les projets du workspace, y compris le backend et ses types de tests. |
| `pnpm lint` | Réussi, sans erreur. 12 avertissements `no-non-null-assertion` dans le nouveau test `backend/src/modules/flaix/flux-matchs-flaix.spec.ts`. |
| `pnpm audit --prod` | Signale 23 avis : 5 high, 17 moderate et 1 low. Quatre avis high sont déjà ignorés dans la configuration d’audit du workspace ; un avis high reste non ignoré (détail ci-dessous). |

Les scénarios d’échec injecté affichent certains messages `console.warn/error` attendus ; ils n’ont pas fait échouer les tests.

## Charge API locale

### Méthode et limites

J’ai utilisé les scripts de banc de charge présents dans `backend/scripts/banc-de-charge`, avec une base PostgreSQL 18 jetable sur localhost. Les 71 migrations ont été appliquées et les données de test ont créé 50 lieux, 3 saisons et 1 950 événements. L’API, PostgreSQL et le générateur de requêtes tournaient sur le même ordinateur Windows ; il s’agit d’un scénario fermé en boucle, essentiellement des lectures, avec cache local de l’API. La base jetable a été supprimée après les essais.

### Résultats du scénario de lecture

| Clients synthétiques | Débit mesuré | p50 | p95 | p99 | Erreurs |
|---:|---:|---:|---:|---:|---:|
| 10 | 32,2 req/s | 305 ms | 339 ms | 343 ms | 0 % |
| 50 | 32,7 req/s | 1,52 s | 1,73 s | 1,86 s | 0 % |
| 100 | 35,7 req/s | 2,15 s | 5,18 s | 5,63 s | 0 % |
| 200 | 39,4 req/s | 4,02 s | 8,85 s | 9,49 s | 0 % |
| 300 | 34,6 req/s | 8,35 s | 9,48 s | 9,50 s | 0 % |
| 400 | 38,1 req/s | 11,30 s | 11,35 s | 11,35 s | 0 % |
| 500 | 52,7 req/s parmi les réponses terminées | 6,97 s | 14,52 s | 15,97 s | 26,2 % `ECONNRESET` |

Le résultat à 500 comporte 648 réponses 200 et 230 resets (878 requêtes terminées/observées). Le débit affiché est celui des requêtes ayant abouti, pas un débit soutenable garanti. L’API répondait toujours à ses sondes santé/préparation après le pic.

**Interprétation prudente :** la dégradation de latence commence bien avant les erreurs. À 400 clients synthétiques, une lecture sur deux dépasse 11 secondes. À 500, plus d’un quart des requêtes échouent. Le client mobile fixe un délai de lecture de 15 secondes : en situation très encombrée, il est donc proche de son seuil d’abandon. Les « clients » de cette table ne sont ni des utilisateurs actifs ni une capacité de production.

### Connectivité dégradée simulée

Un proxy local a ajouté un délai variable de 250–300 ms et supprimé environ une requête sur 50 :

| Clients synthétiques | p50 | p95 | p99 | Réponses 200 | Pertes provoquées |
|---:|---:|---:|---:|---:|---:|
| 20 | 492 ms | 802 ms | 821 ms | 98,0 % | 2,0 % |
| 50 | 1,24 s | 2,23 s | 2,62 s | 98,1 % | 1,9 % |

Ce test vérifie uniquement l’API via proxy local, pas un téléphone sur réseau cellulaire. Les pertes du proxy sont remontées comme erreurs socket et ne sont pas relancées automatiquement par la couche réseau mobile examinée.

## Ouverture, poids et expérience réseau

- **Export Android :** environ 16,46 Mio au total, dont bundle Hermes de 3,26 Mio et 13,19 Mio de ressources. Les polices TTF représentent environ 13,12 Mio (61 fichiers exportés). L’application ne déclare que 11 styles personnalisés (Inter, Raleway, Oswald) dans `useFonts`. Une réduction des variantes exportées et des polices d’icônes inutilisées est à étudier.
- **Écran d’ouverture :** `App.expo.tsx` renvoie `null` jusqu’au chargement des polices et à la fin de l’hydratation d’authentification. Une connexion lente peut prolonger un écran vide si l’hydratation dépend d’une opération réseau. Je n’ai pas chronométré le démarrage sur appareil réel.
- **Découverte des lieux :** `venue-discovery.screen.tsx` déclenche la recherche après 300 ms même quand les coordonnées sont encore nulles. Le hook demande la position de manière asynchrone ; son arrivée modifie ensuite les dépendances et relance la recherche. Cela peut causer deux lectures au démarrage.
- **Réponse mesurée :** la recherche par défaut renvoie 50 lieux et faisait 255 180 octets, sans en-tête `Content-Encoding` de compression observé. C’est un coût sensible sur réseau lent. Cette mesure est sur la route de découverte avec jeu de données local ; le volume réel dépend des données et paramètres.
- **Reprises :** `apps/mobile/src/lib/query/query-client.ts` configure TanStack Query (retry/refetch), mais aucune utilisation de `useQuery`/`useMutation` n’a été trouvée dans `apps/mobile/src`. Le client API est un wrapper `fetch` maison. Les options configurées ne protègent donc pas les appels actuels contre une perte transitoire. Certains écrans ont leurs propres boutons de réessai, mais la découverte ne présente qu’un état d’erreur générique.
- **Cache :** des lectures serveur utilisent un cache mémoire de 15 secondes par processus ; cela ne partage pas le cache entre réplicas et ne survit pas à un redémarrage. La route publique de lieux est explicitement `no-store`, choix compréhensible si les URL Flaix contiennent des données personnalisées ; il faut mesurer le coût avant de modifier cette politique.

## Sécurité et structure

### Points positifs observés

- L’API applique Helmet, une limite de corps JSON à 1 Mio, un `ValidationPipe` global avec whitelist et rejet des champs inconnus, ainsi que CORS défini par configuration.
- Les contrôleurs d’administration inspectés exigent authentification JWT et rôle `SUPER_ADMIN`. L’import des blasons borne les entrées à 200 et valide les URL de logos.
- La création d’événement vérifie les droits d’organisation et l’appartenance du lieu, et regroupe l’écriture et les données associées dans une transaction.
- Les scripts de charge et d’ensemencement inspectés refusent les cibles non locales et contrôlent certaines données sensibles avant seed.
- Le limiteur de débit peut partager son état dans Redis lorsqu’il est disponible. Sans Redis, ou en cas d’indisponibilité, la protection devient locale à chaque instance ; les limites devront donc être vérifiées en configuration réelle de production.

### Vulnérabilités de dépendances à traiter

- **High non ignoré :** `effect@3.21.0`, avis GHSA-7589-6fvf-x4pw (ReDoS dans la compilation de regex `Schema.TemplateLiteral`), version corrigée annoncée à partir de 3.22.1. Chemin observé : Prisma et sa configuration. L’audit ne démontre pas que des données utilisateur atteignent ce chemin à l’exécution ; la dépendance reste à mettre à jour via une version compatible de Prisma.
- **Next.js 15.5.28, modéré :** trois avis corrigés à partir de 15.5.29, présents dans admin, backoffice et opérateur. Mettre à niveau le patch Next.js et refaire le build.
- D’autres avis modérés/faibles figurent dans `pnpm audit --prod` (notamment `uuid`, `qs`, `glob/minimatch` et des paquets OpenTelemetry). Revoir leur présence effective dans le chemin de production et appliquer les mises à jour compatibles. Quatre GHSA high sont masqués par les exclusions existantes : réexaminer ces exclusions périodiquement.

### Robustesse d’amorçage

`backend/src/main.ts` installe un gestionnaire global `unhandledRejection` qui journalise puis laisse le processus vivant, et lance `void bootstrap()`. Le commentaire précise que le but est d’éviter qu’un rejet accessoire coupe l’API. Cependant, si `bootstrap()` échoue avant d’ouvrir le serveur (configuration invalide, par exemple), le rejet peut être absorbé par le gestionnaire global et le processus peut rester vivant sans accepter de trafic. Il faut distinguer un échec fatal de démarrage des rejets non fatals : traiter explicitement `bootstrap().catch(...)` et terminer avec un code non nul en cas d’échec d’initialisation. Vérifier également que la supervision considère la sonde readiness comme autorité.

### Risques opérationnels à valider

- `trust proxy = 1` est correct seulement si le déploiement conserve exactement une frontière proxy de confiance. Confirmer le nombre réel de sauts et que l’origine n’est pas directement exposée, car IP client, cookies sécurisés et limiteur peuvent dépendre de cette configuration.
- Les protections de taux en mémoire ne sont pas globales lorsque Redis est absent. Confirmer que Redis est bien configuré/obligatoire en production multi-réplicas.
- Les essais locaux n’ont pas exercé les webhooks Stripe, Flaix, APNs/FCM, Socket.IO, les transactions de commande, ni les limites de l’infrastructure hébergée.

## Priorités recommandées

1. **P1 — dépendances :** corriger la version transitive `effect` via Prisma et passer les applications Next.js à au moins 15.5.29 (ou versions correctives compatibles plus récentes). Refaire `pnpm audit --prod`, build et tests.
2. **P1 — capacité :** exécuter le banc sur un environnement de préproduction dimensionné comme la production, avec générateur séparé, Redis et observabilité DB/API ; inclure le parcours commande, les pics d’écriture, les connexions Socket.IO et les erreurs 429/5xx. Définir des seuils p95 et taux d’erreur convenus.
3. **P1 — réseau :** instrumenter taille et durée par endpoint ; réduire la réponse de découverte (pagination/champs nécessaires) et évaluer compression HTTP. Ne pas retirer `no-store` des données potentiellement personnalisées sans analyse de confidentialité.
4. **P2 — mobile :** éviter la première recherche sans position si la géolocalisation est en cours (ou la fusionner), ajouter une reprise explicite aux écrans essentiels, et relancer de façon bornée les GET idempotents sur erreurs transitoires. Garder les écritures de commande/paiement sans retry aveugle.
5. **P2 — ouverture :** mesurer sur appareil réel le temps splash → premier écran et hydratation hors réseau ; réduire le sous-ensemble de polices embarquées. Prévoir un écran de chargement limité dans le temps plutôt qu’un rendu vide si une étape de démarrage se bloque.
6. **P2 — amorçage :** faire échouer explicitement le processus quand `bootstrap()` ne démarre pas le serveur ; ajouter une vérification couvrant ce comportement.
7. **P3 — lint/docs :** enlever les 12 assertions non nulles du nouveau test Flaix si elles ne sont pas nécessaires et corriger le commentaire contradictoire dans `App.expo.tsx` sur l’entrée réellement utilisée. `apps/mobile/package.json` pointe vers `index.expo.js`, qui charge `App.expo`.

## Ce qui n’est pas établi par cet audit

- Aucune extrapolation fiable en « nombre d’utilisateurs supportés » ne peut être déduite du test sur une seule machine.
- Aucun essai réel sur téléphone, Wi-Fi congestionné, 3G/4G faible, Android/iOS ou reprise après suspension n’a été fait.
- Aucun test de charge de production, test de paiement réel, envoi réel de push ni accès à la configuration ou aux métriques du fournisseur d’hébergement n’a été réalisé.
- Le test de charge porte surtout sur la lecture de lieux ; il ne couvre pas l’intégralité des flux métier.
 
