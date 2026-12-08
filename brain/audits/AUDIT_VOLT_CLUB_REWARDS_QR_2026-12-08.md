# Audit chirurgicale — VOLT CLUB, Éclairs, défis et QR

- **Date :** 8 décembre 2026
- **Dépôt audité :** `C:\dev\breakeat-admin`
- **Périmètre :** serveur Rewards/VOLT CLUB, migrations PostgreSQL, console club, nouvelles modifications mobiles non commitées, lien entre commandes Flaix, Éclairs, progression et cartes, QR membre et QR de remise.
- **Interventions :** audit et tests locaux uniquement. Aucune commande réelle, aucun paiement, aucune donnée de production modifiée.

## Conclusion

Le cœur serveur est cohérent et les tests locaux confirment les règles essentielles : une commande Flaix suivie et créditée alimente les Éclairs ; les défis comptent les crédits éligibles ; les cartes gagnées sont persistées une fois par compte et par carte ; la revente est atomique et ne peut pas être payée deux fois. Les essais des règles, de PostgreSQL, des migrations, des QR et de l’application passent.

**Avis : prêt pour une validation fonctionnelle sur un environnement de test, avec deux réserves mobiles à traiter avant de considérer le parcours complètement fini.** L’écran mobile affiche « Tire vers le bas pour réessayer » alors que l’état d’erreur n’est pas dans un `ScrollView` : ce geste ne peut donc pas fonctionner dans cette vue. La révélation visuelle d’une carte nouvellement gagnée est gardée uniquement en mémoire et peut disparaître si l’application est fermée avant son affichage. La carte et les Éclairs restent toutefois enregistrés côté serveur.

## Parcours des Éclairs et des cartes

1. Le service Rewards examine les suivis Flaix dont la remise est enregistrée, et crée un crédit identifié par le jeton du suivi. Le jeton unique et la transaction protègent le crédit contre un double balayage.
2. Seuls les crédits dont l’état est `CREDITEE` entrent dans les calculs des défis VOLT CLUB. Le montant provient du total TTC de la commande et du taux du programme du lieu.
3. La progression et l’attribution des cartes sont calculées par le serveur lorsque le client lit l’album VOLT CLUB. La lecture crée les cartes atteintes dans `volt_cartes_gagnees`, avec une unicité par utilisateur et carte ; l’application rafraîchit cette lecture en ouvrant l’écran Rewards du lieu et l’album VOLT CLUB.
4. Une revente réussie marque la carte comme revendue, crédite le portefeuille Rewards du même lieu, et écrit le mouvement `REVENTE_CARTE` dans une transaction. Une seconde tentative est refusée.

Cela signifie que le mécanisme est automatique **à la prochaine lecture/actualisation de l’album**. Il n’y a pas de traitement qui pousse une carte à l’écran en temps réel au moment exact de la commande. Si l’utilisateur commande puis ne retourne jamais à Rewards/VOLT CLUB, l’attribution persistée peut attendre cette prochaine lecture.

## Identité du compte

Les Éclairs, les cartes et les commandes liées sont attachés à l’identifiant interne `userId` issu du jeton de connexion, pas à une chaîne d’adresse e-mail. Pour le même compte BreakEat, les cumuls sont donc cohérents, y compris si l’adresse d’affichage change.

Une adresse Apple Private Relay et une adresse Gmail personnelle ne sont pas automatiquement le même compte. Si l’authentification Apple crée un utilisateur BreakEat avec une adresse `@privaterelay.appleid.com`, les commandes et les récompenses de cet utilisateur ne fusionnent pas avec un compte Gmail séparé. Il faut que le fournisseur d’identité rattache les connexions au même compte BreakEat ; le nom affiché ou le fait que les deux adresses redirigent vers la même personne ne suffit pas.

La collection est volontairement distincte **par lieu et par saison**, conformément à ADR-0027. Elle n’est pas un portefeuille unique commun à tous les clubs.

## Ce que signifie le QR

- Le QR membre `/c` identifie une carte Rewards du client. L’endpoint de lecture vérifie les droits de l’opérateur et ne dépense pas les Éclairs.
- Le QR d’une récompense à remettre est distinct (`/r`, jeton temporaire). C’est l’action opérateur « Remettre » qui consomme les Éclairs.
- Les cartes joueurs VOLT CLUB ne se gagnent pas en scannant leur image ou le QR membre : elles sont débloquées à partir des commandes créditées et des missions. Aucun test caméra sur un téléphone physique n’a été effectué dans cet audit.

Les tests d’intégration locaux couvrent la lecture autorisée du QR membre et les contrôles d’accès. Ils ne constituent pas une démonstration de scan physique sur appareil.

## Résultats des tests

Tous les tests ont été exécutés localement. Les tests d’intégration PostgreSQL ont utilisé une base jetable Docker, avec les migrations appliquées ; aucune base distante n’a été utilisée.

| Contrôle | Résultat |
|---|---:|
| Règles Rewards et VOLT CLUB — tests unitaires serveur | 3 suites, 29 tests réussis |
| Console admin — règles VOLT CLUB | 8 tests réussis |
| Application mobile — suite complète | 49 suites, 376 tests réussis |
| Intégration PostgreSQL — Éclairs, paliers et cartes VOLT CLUB | 3 suites, 16 tests réussis |
| Intégration PostgreSQL — QR Rewards | 1 suite, 3 tests réussis |
| TypeScript — serveur, admin, opérateur et mobile | Réussi |
| Migrations Prisma | 83 migrations appliquées sur la base de test jetable |

Les tests d’intégration sont synthétiques : ils utilisent des comptes, commandes/suivis et paiements de test. Ils vérifient le crédit d’Éclairs, les conditions d’éligibilité des défis, la création/idempotence des cartes, le refus inter-club et la revente unique. Ils ne passent pas une vraie commande chez Flaix et ne débitent pas un vrai moyen de paiement. Les scénarios « Éclairs » et « attribution VOLT » sont couverts par des tests d’intégration complémentaires ; ce n’est pas une transaction réelle bout-en-bout en production.

## Points à corriger ou confirmer

### P2 — Le rafraîchissement par geste ne marche pas dans l’état d’erreur

Dans `apps/mobile/src/screens/volt-club.screen.tsx`, lorsque l’appel API échoue, l’écran affiche une consigne de tirer vers le bas, mais rend un `View` simple. Le `RefreshControl` se trouve uniquement dans le `ScrollView` du rendu réussi. Le client ne peut donc pas déclencher le nouvel appel par le geste annoncé. Prévoir un bouton « Réessayer » ou placer l’état vide/erreur dans une zone défilable avec `RefreshControl`.

### P2 — La révélation visuelle n’est pas persistée après fermeture de l’app

Les identifiants de cartes à révéler sont stockés dans une `Map` en mémoire dans `apps/mobile/src/lib/volt-club.ts`. Si l’application est tuée après le crédit et avant l’ouverture de l’animation, la carte demeure bien dans l’album côté serveur, mais l’animation de révélation ne sera plus rejouée. À décider selon le besoin produit : conserver le comportement actuel (perte de l’animation seulement) ou persister l’état « à révéler » localement.

### À garder à l’esprit — l’attribution des cartes est déclenchée par lecture

Le calcul des missions et l’écriture des nouvelles cartes ont lieu dans l’endpoint de lecture de la collection, pas dans le balayeur de commandes. Les écrans mobile actuels appellent cet endpoint, donc l’utilisateur les voit après ouverture/actualisation de Rewards ou de VOLT CLUB. Si le besoin signifie « pousser immédiatement la carte dès la livraison de la commande, même sans retourner sur l’écran », il reste à ajouter un déclenchement serveur ou une actualisation après le suivi de commande.

### À confirmer côté exploitation

Le flux dépend de la présence du suivi Flaix, d’une remise prise en compte et d’un programme Rewards ouvert pour le lieu. Une commande payée mais sans suivi BreakEat ou non encore marquée remise ne peut pas attribuer d’Éclairs selon les règles actuelles. Les commandes d’essai comptent aussi, conformément à ADR-0027.

## État des modifications auditées

Au moment du contrôle, l’écran mobile VOLT CLUB, son API, les composants de cartes et plusieurs modifications connexes sont encore des changements locaux non commités. Les fichiers d’avatar et la vidéo présents dans le dépôt sont également non suivis et hors périmètre. Le typage et les tests couvrent l’état local observé ; cela ne prouve pas que ces fichiers sont déjà intégrés au build distribué ou déployés.

## Avis final

La logique de calcul et de persistance des Éclairs/cartes est bien centralisée côté serveur, et les garanties d’idempotence, de séparation par compte/lieu et de revente unique sont bonnes. Les QR membre et QR de remise ont des rôles séparés. Avant de conclure « tout est fluide côté client », corriger le geste de réessai dans l’état d’erreur et décider si la révélation doit survivre à la fermeture de l’app. Pour valider la chaîne réelle, la prochaine étape est un achat de test Flaix dans un lieu de test, suivi d’une remise, puis vérifier le même compte BreakEat, son solde et l’album — sans confondre cela avec les tests synthétiques réalisés ici.
