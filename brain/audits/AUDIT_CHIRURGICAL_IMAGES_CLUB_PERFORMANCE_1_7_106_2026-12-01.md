# Audit chirurgical — images, configuration des clubs et performances

**Date :** 1 décembre 2026  
**Version examinée :** `1.7.106` — commit `4d42e76` (HEAD `113d9e8`, qui ne contient que la publication documentaire)  
**Périmètre :** dépôt/traitement d’images, paramètres sport-ligue et blasons, parcours clubs, affichage mobile, portée des gains réseau.  
**Méthode :** lecture ciblée du code, tests automatisés du dépôt, vérifications adversariales ponctuelles. Aucun fichier applicatif n’a été modifié.

## Conclusion

Les changements apportent de vraies améliorations : les images préparées dans la console sont recadrées et redimensionnées avant envoi, le serveur vérifie leur format et leurs dimensions, les droits sont vérifiés avant le traitement multipart, et les logos manuels sont protégés contre l’écrasement par l’automatisation. Les règles sport/ligue sont également appliquées à plusieurs parcours.

Je ne validerais toutefois pas « tout est OK » sans réserves. J’ai reproduit trois défauts résiduels : deux contrôles de structure d’image acceptent encore des fichiers malformés, un sport explicitement choisi peut recevoir le blason d’une autre discipline à cause de la ligue déduite de l’hôte, et une demande invalide de création de club peut modifier le slug d’une organisation archivée avant d’être rejetée.

Sur la performance, mon avis est nuancé : **les images nouvellement préparées seront probablement beaucoup moins lourdes à transférer et à décoder** que des originaux de téléphone. **Le code examiné ne prouve pas que l’application entière s’ouvre plus vite ni qu’elle tiendra une forte affluence.** Le stockage réel n’est pas configuré dans cet environnement; les essais de dépôt sont donc des simulations avec stockage factice, pas des envois réels vers S3/R2. Aucun test de charge ou mesure de lancement sur appareil et réseau dégradé n’a été effectué.

## Correctifs confirmés

- La préparation navigateur limite les photos de lieu à 1600 px en JPEG et les logos à 512 px en PNG, retire les métadonnées via redessin et propose le détourage du fond pour les logos. La suppression d’un fond uniforme est un choix heuristique; l’aperçu reste important pour repérer les contours abîmés.
- Le contrôleur d’images impose l’authentification; le garde gestionnaire vérifie l’accès avant l’intercepteur multipart. Le service revérifie l’accès, la disponibilité, l’usage, la taille, le format, le ratio et les dimensions.
- Les noms de fichiers sont dérivés d’une empreinte du contenu, ce qui facilite la mise en cache immuable et évite de créer une nouvelle clé pour un contenu identique.
- La complétion des blasons conditionne l’écriture au fait que le logo du match est toujours vide : un logo posé manuellement n’est pas remplacé.
- Les favoris ont un fallback textuel pendant la mesure ou en cas d’échec de chargement.
- La validation des couples sport/ligue est présente dans les parcours de configuration observés. Les tests existants couvrent plusieurs ambiguïtés de clubs homonymes et de ligues.

## Constats à corriger

### P2 — Le parseur JPEG accepte un SOS sans en-tête de scan valide

Dans [`lire-image.ts`](C:/dev/breakeat-admin/backend/src/modules/images/lire-image.ts), le parseur accepte un segment SOS de longueur 2, qui ne contient aucun en-tête de scan. J’ai construit un faux JPEG de 22 octets contenant une trame SOF plausible, un SOS de longueur 2, un octet de données et EOI. Le parseur lui attribue des dimensions et `ImagesService` l’accepte jusqu’au stockage simulé.

**Impact :** des fichiers non décodables peuvent être déposés et distribués comme images. Le contrôle actuel établit certaines cohérences de marqueurs, pas que le fichier soit effectivement décodable.

**À faire :** valider la longueur minimale du SOS et son contenu (nombre de composantes, sélection des composantes et paramètres de scan), puis ajouter ce cas à `lire-image.spec.ts`. Évaluer un décodeur maintenu et isolé si l’application doit garantir qu’une image est décodable; le commentaire actuel reconnaît explicitement l’absence de décodage complet.

### P2 — Le parseur WebP lit des dimensions au-delà de la taille déclarée du bloc

Dans le même fichier, la branche `VP8 ` vérifie que le bloc reste dans le fichier, mais ne vérifie pas qu’il contient au moins les octets nécessaires à la signature et aux dimensions. J’ai fabriqué un WebP de 30 octets avec taille RIFF cohérente, taille de bloc VP8 nulle, et signature/dimensions placées après le bloc déclaré. `lireImage` renvoie une image de 512 × 512 et le service accepte le dépôt simulé.

**À faire :** vérifier la taille minimale déclarée propre à chaque bloc (`VP8 `, `VP8L`, `VP8X`) avant toute lecture, ainsi que l’alignement/padding RIFF requis. Ajouter des tests ciblant ces cas et vérifier que le service n’appelle pas le stockage en cas de rejet.

### P2 — Le blason de la ligue de l’hôte peut contredire le sport explicitement choisi

Dans [`blasons.ts`](C:/dev/breakeat-admin/backend/src/modules/events/blasons.ts), la recherche essaie d’abord la ligue déduite du nom de l’hôte, puis filtre par sport. Si l’utilisateur choisit « Hockey sur glace » sans ligue, mais que l’hôte correspond à un club de Ligue 1, une recherche d’adversaire homonyme peut retourner le candidat de football directement depuis cette ligue, avant le contrôle du sport.

**Reproduction :** la bibliothèque contient un hôte « Host » en Ligue 1 et deux candidats « Lens », l’un en Ligue 1 et l’autre en Ligue Magnus. `trouverBlason("Lens", bibliothèque, ["Host"], { sport: "Hockey sur glace" })` retourne `"football"`.

**Impact :** blason incorrect affiché sur un match; cela annule la règle annoncée selon laquelle le sport saisi prévaut.

**À faire :** filtrer les candidats selon le sport explicite avant de retourner un résultat de ligue déduite, ou ne retenir la ligue de l’hôte que si elle est compatible avec le sport explicite. Ajouter le cas de reproduction comme test unitaire.

### P2 — Échec de création invalide avec mutation préalable d’un slug archivé

Dans [`backoffice.service.ts`](C:/dev/breakeat-admin/backend/src/modules/backoffice/backoffice.service.ts), `createOrganization` appelle `libererSlugInactif` avant de valider la cohérence sport/ligue. Cette libération modifie l’organisation archivée pour rendre son slug disponible. Si le couple fourni est invalide (par exemple Hockey + Ligue 1), la création est ensuite rejetée, mais la mutation du slug archivé a déjà eu lieu. Le même ordre mérite d’être corrigé dans `updateOrganization`, où la libération de slug précède aussi la validation du couple final.

**Impact :** effet de bord persistant d’une requête rejetée; référence historique/URL du club archivé changée inutilement.

**À faire :** réaliser toutes les validations de DTO et d’état final avant `libererSlugInactif`; idéalement réunir libération et création dans une transaction si cette opération doit rester atomique face aux courses concurrentes.

## Simulation des parcours demandés

### Dépôt d’image

Le contrôle de service est exercé avec un double de stockage dans les tests automatisés : image reconnue, contrôle des ratios/dimensions, génération de clé, et refus des usages ou fichiers invalides. Mes deux faux fichiers ci-dessus ont aussi été transmis au chemin de validation du service avec un stockage factice et ont atteint l’appel de stockage.

**Limite importante :** `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID` et `STORAGE_SECRET_ACCESS_KEY` sont absents/non renseignés dans `backend/.env`; le code indique que le dépôt est volontairement désactivé tant que le compartiment n’est pas branché. Je n’ai donc pas pu faire un vrai dépôt, contrôler les en-têtes HTTP du fournisseur ou vérifier un téléchargement sur téléphone.

### Configuration d’un club

Les règles sport/ligue et les parcours de création/mise à jour sont testés par les suites présentes. La simulation adversariale révèle néanmoins l’effet de bord du slug archivé lors d’un refus et le cas de sélection de blason sport/ligue décrit plus haut. Une création de club réellement visible n’a pas été faite dans la base de production.

## Performances et réseau de stade

### Ce qui devrait s’alléger

Le traitement navigateur plafonne les dimensions des images déposées et compresse les photos en JPEG. Pour les nouveaux médias effectivement préparés par cet écran, cela devrait généralement réduire les octets téléchargés et le coût mémoire/décodage sur les appareils. Les clés immuables par contenu se prêtent à une longue mise en cache. Ces bénéfices dépendent cependant du branchement réel du stockage public et de ses en-têtes/cache/CDN.

### Ce qui n’est pas établi

- Le serveur permet encore jusqu’à 6000 px par côté pour une photo et 4000 px pour un logo. Un appel API direct peut contourner la limite de 1600/512 px de l’outil navigateur. Une photo 6000 × 2500 peut nécessiter environ 57 Mio pour un seul tampon RGBA décodé, malgré une taille compressée inférieure à 5 Mo. Il faut appliquer côté serveur les plafonds de sortie réellement visés ou réencoder/redimensionner côté serveur.
- Les médias déjà référencés par URL externe ne sont pas migrés ni optimisés par ce pipeline.
- Dans les composants mobiles, `Image.getSize` est appelé avant de fixer certaines formes d’images; la carte peut rester vide pendant cette mesure. Le fallback initiale concerne le favori et ne prouve pas que toutes les images critiques apparaissent immédiatement sur un réseau lent.
- Le stockage/CDN n’étant pas configuré, le cache HTTP, la latence, les reprises et la disponibilité ne sont pas vérifiés.
- Le dépôt d’images ne mesure ni ne règle la concurrence des appels API, les listes de données, l’authentification, les connexions base de données, les notifications ou le démarrage du bundle mobile. Aucun résultat de test n’autorise à annoncer une capacité de 1000/2000/5000 utilisateurs simultanés.

### Mon avis

Oui, la chaîne d’images est une bonne base et peut alléger le poids des nouveaux médias. En revanche, je ne confirmerais pas à ce stade que **l’application s’ouvre plus vite** ou qu’elle **buguera moins en stade** : il manque des mesures avant/après de lancement à froid, poids réseau, TTFI/affichage des premières images et taux d’échec, sur appareil réel et réseau contraint. Il manque aussi un essai de charge API séparé. Pour obtenir un gain fiable, je prioriserais les plafonds serveur cohérents avec la sortie navigateur, un stockage objet derrière CDN avec cache vérifié, l’affichage immédiat avec dimensions/ratio connus, puis un benchmark mobile et une charge progressive de l’API.

## Vérifications exécutées

- Backend : 96 suites, 1316 tests réussis.
- Admin : 6 suites, 50 tests réussis.
- Back-office : 6 suites, 41 tests réussis.
- Mobile : 28 suites, 238 tests réussis.
- Intégration ciblée PostgreSQL temporaire : 2 suites, 30 tests réussis.
- `pnpm typecheck` et `pnpm lint` : réussis sur les workspaces.
- Vérification manuelle adversariale : parseur + service mock pour JPEG/WebP malformés; reproduction du mauvais blason par le finder.
- Ces tests unitaires/intégration ne couvrent pas les contre-exemples exacts ci-dessus; il faut les ajouter.
- Pas de test E2E UI dans navigateur/appareil, pas de test réel du compartiment, pas de test de charge ou de réseau dégradé.

## Priorités recommandées

1. Corriger le filtrage sport/ligue avant toute sélection de blason et le verrouiller par un test de non-régression.
2. Valider les structures JPEG SOS et les tailles de blocs WebP; ajouter les faux fichiers de cette revue aux tests et confirmer qu’aucun upload n’est lancé.
3. Déplacer toutes les validations club avant la libération de slug; rendre l’opération atomique si possible.
4. Réduire les plafonds de dimensions côté serveur (ou réencoder), alignés sur les 1600/512 px réellement produits par la console.
5. Après configuration du stockage, vérifier URL, MIME, cache immuable, cache hit, affichage sur iOS/Android et réseau lent; mesurer ensuite lancement/TTFI et charge API séparément.
