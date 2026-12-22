# Audit chirurgical des développements récents — 22/12/2026

## Synthèse

**Les versions livrées 1.7.180 à 1.7.183 passent les vérifications relancées et leurs parcours principaux sont cohérents dans le code.** Le partage d’un bon ne révèle pas de fuite de données personnelles dans les réponses publiques testées; les avis sont rattachés avec la même règle que les ventes Flaix; le calcul des moyennes est indépendant de la limite d’affichage; et l’aperçu WhatsApp a été vérifié en production.

Je ne peux toutefois pas certifier « aucun bug » ni garantir l’encaissement et la remise d’une commande réelle à partir de tests locaux. Je n’ai pas réalisé de paiement de production, de commande Flaix réelle, de test sur téléphone ou de test de charge en réseau de stade.

**Point bloquant avant de considérer tout le travail local comme fini :** un lot de modifications non commitées pour rendre les lieux d’essai configurables est apparu pendant l’audit. Il n’est pas déployé. Le code ajoute des colonnes et une migration, mais je n’ai trouvé ni endpoint ni interface back-office pour que le super-admin gère ces paramètres. La fonctionnalité n’est donc pas complète côté produit.

## Ce qui a été vérifié

### Partage d’une commande à un proche (1.7.180–1.7.181)

- La création du bon vérifie que la commande appartient au client; le code secret est créé côté serveur et la page publique n’expose pas le nom, l’e-mail, le téléphone, les prix ou le reçu.
- Le bon concerne une seule commande; le lien expire au plus tard 12 heures après la commande et reste consultable deux heures après la remise.
- Si Flaix ne répond pas ou si la file est saturée, la création renvoie une erreur réessayable au lieu de présenter à tort une commande introuvable. Un bon déjà créé peut être renvoyé sans relire toute la liste Flaix.
- La réponse publique est marquée `private, no-store`; les chemins contenant les codes secrets sont masqués dans les erreurs serveur examinées.
- Les tests unitaires et d’intégration couvrent les droits, l’expiration, l’unicité, le contenu public et les erreurs Flaix. Le changement de schéma a été appliqué à une base PostgreSQL temporaire avec les 89 migrations présentes; celle-ci a été arrêtée et supprimée.

**Réserves :** la page du proche relit l’état toutes les 15 secondes et ne suspend pas ses lectures lorsque l’onglet est caché; après une panne, elle ne met pas en place de temporisation progressive. Des liens partagés en masse peuvent donc maintenir une charge inutile. De plus, l’état `RECOVERED` est présenté comme « Commande envoyée » : le libellé et le comportement attendus restent à décider explicitement.

### Avis et chiffres d’affaires (1.7.182)

- Un avis Flaix est affecté à un lieu avec le même mécanisme de rattachement que les ventes; un repère externe ambigu entre plusieurs lieux n’est pas attribué arbitrairement.
- La moyenne et la répartition des notes sont calculées sur l’ensemble des avis du lieu, indépendamment de la quantité de commentaires affichée.
- La page Comptabilité précise que ses montants sont ceux encaissés par BreakEat et que les encaissements Flaix sont à consulter dans les écrans Flaix prévus.
- L’intégration PostgreSQL a validé le rattachement, le cas de collision et l’agrégation des notes.

**Réserve :** les interfaces ne paginent pas les avis. Elles demandent par défaut 100 avis pour un lieu et 500 dans la vue globale, où le filtre par lieu se fait ensuite côté navigateur. Les moyennes sont complètes, mais l’affirmation « tous les commentaires sont visibles » n’est pas garantie pour l’historique. Une pagination est nécessaire pour une couverture exhaustive.

### Aperçu WhatsApp d’un bon (1.7.183)

- La route servie aux robots d’aperçu génère les balises Open Graph; un navigateur normal continue de recevoir l’application.
- Vérification sur l’adresse web de production : requête avec un user-agent de robot d’aperçu reçue en HTTP 200 avec les métadonnées; l’image `apercu-lien.png` reçue en HTTP 200, PNG 200 × 200. Un user-agent navigateur reçoit la SPA normale.
- Le code d’un bon invalide a servi à la vérification; aucun bon réel ni donnée client n’a été consulté.

### Parcours de commande et réception

Le code vérifié couvre l’affichage du suivi et le partage d’un bon existant, mais il ne constitue pas un essai d’achat complet. Les suites passent; néanmoins, paiement, création de commande Flaix, webhook, notification push et remise réelle n’ont pas été exercés ensemble sur un compte/lieu de production. Il faut donc considérer le chemin de commande comme **couvert par tests logiciels, non validé de bout en bout en conditions réelles dans cet audit**.

## Changements locaux non publiés détectés

Pendant les vérifications, l’arbre de travail contenait des modifications sur le périmètre des lieux d’essai (`lieuDEssai`, `essaiJusquAu`), les calculs CA, ventes Flaix, fréquentation et statistiques, ainsi qu’une nouvelle migration `20261222_lieux_d_essai`. Ces changements n’appartiennent pas au commit audité et ne sont pas annoncés dans le journal de versions. Je n’ai pas touché à ces fichiers.

Constats à traiter avant livraison :

1. **Configuration administrable manquante :** aucun endpoint, DTO ou écran correspondant n’a été trouvé sous `apps/admin/src`. La migration seule ne permet pas au super-admin de configurer les lieux et dates depuis le back-office.
2. **Ambiguïté d’identifiants :** le code local construit des index par identifiant Flaix; si deux repères partagent un même identifiant externe et que les valeurs de fin diffèrent, une insertion dans la map peut écraser l’autre valeur. La règle en cas de doublon doit être déterministe et couverte par un test.
3. **Déploiement :** ces modifications non commitées n’apparaissent pas en production et n’ont pas d’interface d’administration livrée. Ne pas les présenter aux opérateurs comme actives.

Les suites unitaires et d’intégration ont été relancées après l’apparition de ces changements et sont passées; cela ne remplace pas la vérification de leur comportement métier ou de leur disponibilité en production.

## État de publication observé

- `main` / `origin/main` : commit `47ab615`, version app web 1.7.183.
- API Railway `/health` : `status: ok`, commit `150415b` (1.7.182).
- L’aperçu web de la 1.7.183 répond en production.
- La note de déploiement indique que la modification mobile « En préparation » de la 1.7.182 attend une publication groupée de mise à jour à distance. Le serveur et le back-office sont en ligne; la mise à jour JavaScript des téléphones reste donc à publier pour que les appareils installés reçoivent ce libellé.

## Tests réellement lancés

- Backend : **122 suites, 1 515 tests passés** (relance complète après les changements concurrents observés).
- Application mobile : **51 suites, 386 tests passés**; `typecheck` et construction web réussis.
- Console admin : **10 suites, 77 tests passés**; `typecheck` réussi.
- Back-office : **6 suites, 44 tests passés**.
- Intégration sur PostgreSQL temporaire : **23 tests passés** (bons partagés, avis Flaix, fréquentation); base créée pour l’audit, migrations appliquées puis base supprimée.
- Lint backend : réussi, avec **14 avertissements préexistants** dans des spécifications d’intégration Rewards.
- Vérification de production : `/health` Railway et routes web / image d’aperçu.

## Suite recommandée

1. Publier la mise à jour mobile groupée annoncée pour 1.7.182, puis confirmer les quatre canaux/appareils pris en charge.
2. Finaliser l’interface et l’API du paramétrage des lieux d’essai, définir le comportement des identifiants Flaix en doublon, puis refaire une revue du diff complet avant migration et déploiement.
3. Ajouter pause à l’arrière-plan et temporisation progressive à la page de bon; décider le libellé du statut `RECOVERED`.
4. Ajouter pagination (ou chargement continu) des avis afin que l’historique complet soit accessible.
5. Pour conclure sur « commander et recevoir », effectuer un essai supervisé sur un lieu de test avec paiement contrôlé, puis rapprocher l’identifiant commande, le suivi Flaix, la notification et la remise. Ne pas utiliser un test de charge de production sans environnement et données dédiés.

## Périmètre et fichiers principaux

Audit du code local et des déploiements accessibles, sans modification de source ni opération d’écriture en production. Principaux fichiers relus : `backend/src/modules/bons/`, `backend/src/modules/flaix/`, `backend/src/modules/stats/`, `apps/mobile/src/screens/order-history.screen.tsx`, `apps/mobile/src/screens/bon.screen.tsx`, `apps/mobile/api/apercu-bon.js`, `apps/mobile/vercel.json`, ainsi que les tests unitaires/intégration et les notes de déploiement.
