# Audit du bon de commande partagé — 22/12/2026

## Périmètre et verdict

Relecture du développement « Envoyer à un proche » dans le dépôt BreakEat, code `fca477f` (1.7.180), avec la documentation ADR-0032. Le code est bien présent dans le commit; les documents locaux indiquent un déploiement Railway, mais je n’ai pas vérifié `/health` ni les journaux de production.

**Verdict : la base de sécurité et le parcours sont bien construits.** La création du lien est protégée par l’identité du client, le code est aléatoire et les données publiques sont limitées. Les tests de règles, de partage mobile et d’intégration sur PostgreSQL jetable passent. Je relève cependant deux points à corriger ou trancher avant de considérer le parcours robuste sous forte charge : l’absence de politique explicite `no-store` sur la lecture publique et la saturation possible de la vérification Flaix au moment de créer des liens. La charge n’a pas été mesurée.

## Ce qui est bien fait

- **Contrôle propriétaire côté serveur.** Le lien BreakEat est créé après une recherche `orderId + userId`. Pour Flaix, le contrôleur exige un compte authentifié, relit la liste associée à l’adresse du compte et ne partage que le jeton présent dans cette liste (`BonsService.pourCommande`, `FlaixController.bon`). Le client ne choisit pas lui-même le propriétaire.
- **Lien secret difficile à deviner.** 12 caractères tirés avec `node:crypto.randomInt`, alphabet sans caractères ambigus, soit environ 70 bits d’entropie. Le code est la clé primaire; l’unicité par commande et les contraintes SQL empêchent deux liens pour une commande. Les collisions de code sont retentées.
- **Réponse publique minimale.** La vue n’expose que numéro, lieu, point de retrait, articles/quantités, état et horaires. Aucun nom, e-mail, téléphone, total, prix ou reçu n’est renvoyé. Les tests vérifient les clés de la réponse et la recherche d’informations personnelles.
- **Durée bornée côté serveur.** Le lien expire au plus tard 12 heures après la commande et 2 heures après la remise si celle-ci survient avant. La lecture renvoie 410 après expiration; elle ne dépend donc pas uniquement d’une minuterie du téléphone.
- **Idempotence et intégrité des données.** Renvois du même bon réutilisent le même code; deux créations concurrentes sont arbitrées par les contraintes uniques. Les FK en cascade suppriment le partage si la commande ou son suivi disparaît, et le `CHECK` impose une seule source de commande.
- **Lecture du suivi sans appels Flaix par page.** Le destinataire lit l’état conservé dans BreakEat; il ne déclenche pas une requête Flaix toutes les 15 secondes.
- **Parcours mobile raisonnable.** Le texte partagé donne le numéro, le lieu, les produits et le lien, sans identité ni prix. Le message est résumé à cinq articles, avec repli presse-papiers sur le web. La page s’arrête quand la commande est remise/annulée ou quand le lien est expiré.

## Points à corriger ou à décider

### P2 — ajouter une politique de cache à la route publique

`GET /api/v1/public/bons/:code` n’a pas d’en-tête `Cache-Control` explicite (`backend/src/modules/bons/bons.controller.ts`, méthode `lire`). Le code dans l’URL est un jeton porteur : quiconque le détient voit le numéro, le lieu, les produits et le statut. Je recommande `Cache-Control: private, no-store` sur la réponse publique pour éviter qu’un navigateur ou un intermédiaire garde un statut périmé, voire conserve une réponse après l’expiration serveur. Ajouter un test de contrôleur vérifiant cet en-tête.

Le code n’est pas écrit par le logger du module. Il reste toutefois dans le chemin HTTP, qui peut être conservé par l’hébergeur ou le proxy. Vérifier la rétention et la rédaction des chemins de cette route dans les logs d’accès; ne pas journaliser l’URL complète côté application.

### P2 — charge de partage Flaix : l’échec de Flaix est transformé en « introuvable »

Pour chaque premier partage Flaix, `FlaixController.bon` relit l’ensemble de la liste client chez Flaix avant de créer le lien. Le client HTTP a un cache local de 5 secondes, 50 appels simultanés, une file de 500 et 5 secondes d’attente au plus (`commandes-client-flaix.service.ts`, `pourEmail`). C’est une protection utile, mais elle est **par instance** et ne rend pas un afflux de milliers de comptes simultanés entièrement disponible.

Quand Flaix est indisponible ou que la file est saturée, `pourEmail` rend `indisponible: true` avec une liste vide. Le contrôleur ne regarde pas ce drapeau : il répond alors 404 « Commande introuvable ». Côté client, une saturation ou une panne distante ressemble donc à une commande absente. Il faut préserver l’erreur temporaire (par exemple 503/retryable) et permettre de réessayer, sans masquer une vraie commande étrangère.

À étudier avant un pic : autoriser le partage à partir du suivi Flaix déjà associé au compte (`jeton + userId`) lorsque cette association prouve bien la propriété, afin d’éviter un appel à la liste Flaix juste pour réémettre un lien. À valider avec les règles d’identité Flaix existantes avant modification.

### Charge de la page publique

La page appelle l’API immédiatement puis toutes les 15 secondes tant que le bon est actif. Cela fait **4 lectures par minute et par page ouverte** :

| Pages ouvertes simultanément | Lectures estimées |
|---:|---:|
| 2 000 | 8 000/minute, environ 133/s |
| 10 000 | 40 000/minute, environ 667/s |
| 15 000 | 60 000/minute, environ 1 000/s |

Le coupe-circuit global par adresse IP est configuré par défaut à 60 000 requêtes/minute. Les lectures du bon partagent ce budget avec les autres routes et le trafic d’un même Wi-Fi de stade. Ces calculs sont des estimations de requêtes, **pas une mesure de capacité**. Le endpoint fait une lecture Prisma indexée par code, et une lecture supplémentaire de l’historique quand l’état est déjà remis; la capacité réelle dépend du pool PostgreSQL, de Redis, du nombre de replicas et de la configuration du proxy.

La page continue aussi de réessayer toutes les 15 secondes après une erreur réseau/serveur, et ne suspend pas explicitement les lectures quand l’onglet est en arrière-plan. Prévoir pause en arrière-plan et temporisation progressive après erreurs transitoires (15 s, puis 30/60 s) pour limiter les vagues lors d’une panne.

### P3 — état `RECOVERED` incohérent à clarifier

La traduction `etatBonDepuisCommande` transforme `RECOVERED` en `envoyee` (et le test le fige), tandis que l’historique mobile affiche « Restituée » et l’écran de suivi parle d’une commande clôturée après incident. Comme `RECOVERED` peut reprendre vers `ACCEPTED`, `PREPARING` ou `READY`, l’intention métier n’est pas évidente. Clarifier ce que doit lire le proche pendant cette phase; ajouter un cas de test sur la page publique.

## Tests réellement lancés

- Backend : `backend/src/modules/bons/bon-partage.spec.ts` — **8/8 passés**.
- Mobile : `apps/mobile/src/lib/__tests__/envoyer-bon.test.ts` — **3/3 passés**.
- Intégration : `backend/test/integration/bons-partages.int-spec.ts` — **5/5 passés** sur PostgreSQL 18 jetable, après replay des 88 migrations; conteneur arrêté et supprimé après le test.
- Typage backend (code + tests d’intégration) et mobile : **passés**.
- Lint backend : **0 erreur**, 14 avertissements dans trois tests Rewards sans rapport avec ce module.
- Aucun paiement Flaix réel, notification, test sur appareil ni test de charge/plusieurs milliers de pages n’a été exécuté.

## Conclusion

Le partage est correctement isolé par propriétaire et le contenu du ticket public est volontairement réduit. Les tests prouvent les règles locales et le schéma avec une vraie base, pas le débit en production. Avant une promesse de tenue sous affluence, je traiterais le 404 qui masque la saturation Flaix et l’en-tête `no-store`, puis je mesurerais des paliers de pages publiques et de créations de liens sur un environnement jetable avec plusieurs instances.
