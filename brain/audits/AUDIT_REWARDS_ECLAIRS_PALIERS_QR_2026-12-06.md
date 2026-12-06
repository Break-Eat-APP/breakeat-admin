# Audit Rewards — Éclairs, paliers et QR codes

- **Date :** 6 décembre 2026
- **Périmètre du code :** étapes Rewards des commits `13850cd` (Éclairs, 5 décembre) et `a11abf6` (paliers et échange, 6 décembre), plus leur raccordement Flaix/opérateur/mobile.
- **Nature :** audit en lecture seule du dépôt local. Aucun code produit n’a été modifié.
- **Limite :** pas de connexion à Railway/Flaix ni de scan avec un téléphone réel pendant cet audit.

## Avis général

La base technique est sérieuse pour une V1 : les mouvements de points sont journalisés, les crédits et débits sont protégés contre les traitements en double, l’échange réserve les Éclairs puis ne les dépense qu’au geste de l’opérateur, et le QR est signé et temporaire.

Je ne validerais toutefois pas encore la promesse « chaque commande donne les bons Éclairs et chaque récompense sera remise » sans deux décisions/corrections :

1. **Le portefeuille et le programme sont par lieu `Venue`, pas par club/organisation.** Deux buvettes du même club ne partagent donc pas leurs Éclairs. C’est explicitement le choix de l’ADR-0021, mais cela contredit le cahier Rewards v2 qui décrit un portefeuille commun aux buvettes d’un club. À confirmer avec le besoin métier.
2. **Un suivi dont le total est inconnu peut être marqué définitivement `IGNOREE`.** Si Flaix ne fournit pas le total lors du premier passage, et que le balayage Rewards intervient avant qu’une lecture ultérieure complète ce total, la commande ne donnera jamais d’Éclairs automatiquement. Le code sait compléter les totaux lors d’une lecture de la liste Flaix, mais ne réessaie pas les lignes déjà ignorées.

Enfin, le crédit dépend du suivi Flaix : si la commande n’apparaît pas dans la liste client / n’a pas de suivi avec sa remise, aucun Éclair ne peut être attribué. C’est particulièrement important pour le problème déjà observé au Dôme.

## Parcours vérifié dans le code

### Gagner des Éclairs

1. BreakEat crée un suivi Flaix rattaché à l’utilisateur connecté, au jeton de commande, au lieu/événement et au total TTC disponible.
2. Le service Flaix enregistre la remise lorsqu’il la voit.
3. Un balayage Rewards, exécuté chaque minute, examine jusqu’à 200 remises récentes (fenêtre de 14 jours).
4. Le lieu est déterminé par l’événement Flaix importé, sinon par l’identifiant du lieu Flaix. Une correspondance ambiguë n’est pas devinée.
5. Si le programme du lieu était ouvert à la date de remise et que le total est connu, les Éclairs sont calculés par `floor(total TTC en centimes × taux / 100)`.
6. Le solde, le crédit de commande et le mouvement d’historique sont écrits dans une transaction. Une remise annulée dans Flaix crée un mouvement inverse ; une remise rétablie recrédite.

**Conséquence utilisateur :** le paiement seul, la commande en préparation ou « prête » ne créditent rien. Le crédit arrive après la remise Flaix, puis le balayage peut ajouter jusqu’à environ une minute de délai. Une commande non remontée depuis Flaix ne génère ni crédit ni récompense.

### Dépenser des Éclairs et remettre une récompense

1. Le client choisit un produit dans un palier. Le serveur vérifie que le produit appartient bien au lieu, que le programme est ouvert et que le solde suffit.
2. Les points sont réservés pendant 15 minutes ; ils ne sont pas encore débités.
3. L’écran client présente un QR tournant signé, renouvelé en fenêtres de 30 secondes, et un code de secours à 6 caractères.
4. Le téléphone de l’opérateur ouvre la page Web `/r`. L’opérateur doit être connecté et appartenir au club du lieu.
5. Seul le bouton **Remettre** débite les points et écrit le mouvement de dépense, dans une transaction. Refus, annulation et expiration libèrent la réservation.
6. La contrainte en base limite à une récompense active par portefeuille ; une dépense ne peut être inscrite qu’une fois par récompense.

Le QR n’est **pas** un QR permanent par club : le code créé est spécifique à chaque récompense demandée par un client. S’il voulait dire un QR individuel permanent pour chaque client/club, ce n’est pas ce que fait la version auditée.

## Points de vigilance

### P1 — Portefeuille par lieu au lieu du club

Le schéma porte l’unicité sur `userId + venueId + saison`. Le programme, les paliers, le solde et l’échange sont associés à un `Venue`. Ainsi, un client qui gagne ses Éclairs dans la buvette A ne peut pas les utiliser dans la buvette B d’un même club si ce sont deux lieux BreakEat distincts.

- L’ADR-0021 confirme que cette implémentation est volontaire.
- Le cahier des charges Rewards v2 indique au contraire un portefeuille commun au club et partagé entre buvettes participantes.
- Si l’offre commerciale est « fidélité du club », il faut trancher cette divergence avant l’ouverture à plusieurs buvettes. La correction implique un changement de modèle, d’autorisation des récompenses et probablement de comptabilité des coûts, pas seulement un libellé d’écran.

### P1 — Total TTC absent : perte silencieuse définitive possible

Le balayage écrit une ligne `IGNOREE:TOTAL_INCONNU` quand le total manque ou produit zéro Éclair. Les commandes déjà associées à une ligne de crédit ne sont ensuite plus reprises comme nouvelles. Or la complétion des totaux se fait à l’occasion d’une lecture de commandes Flaix, pas dans le balayage Rewards.

**Scénario :** suivi créé sans total → commande marquée remise → balayage Rewards avant une nouvelle lecture de la liste → ligne ignorée → total complété plus tard, mais aucun crédit n’est recalculé.

À traiter en séparant les raisons temporaires des raisons réellement définitives : laisser les totaux absents en attente et les réexaminer, ou créer une procédure de réconciliation pour les lignes ignorées quand le total ou le rattachement devient disponible.

### P1 — Flaix est le point de dépendance opérationnel

Le moteur récompense les suivis, pas les paiements directement. Il faut donc que la commande soit associée au bon compte BreakEat, lue depuis l’API Flaix, suivie, puis observée comme remise.

Les incidents précédents au Dôme montrent la limite : paiement confirmé chez Flaix sans commande accessible dans la liste client → pas de suivi côté BreakEat → pas de remise observée → aucun Éclair. Les commandes d’Aix qui remontent et sont remises peuvent, elles, être créditées. C’est compatible avec un problème de remontée/rattachement propre au lieu et non avec Apple Pay en soi.

### P2 — Points saisonniers

Le portefeuille est séparé par saison sportive (1er juillet–30 juin). À la nouvelle saison, l’application lit le portefeuille de la saison courante : les Éclairs de la saison passée ne sont plus disponibles. L’ADR dit que c’est une expiration voulue. Il faut que cette échéance soit clairement visible et acceptée par les clubs et leurs clients.

### P2 — Fenêtre de rattrapage limitée

Le balayage ne prend que les commandes remises dans les 14 derniers jours. Une indisponibilité prolongée du service ou une commande rattrapée après cette fenêtre peut empêcher l’attribution ou l’annulation du gain. Prévoir une réconciliation manuelle/administrative pour les incidents Flaix et les retards longs.

### P2 — Relecture QR toutes les 5 secondes sans arrêt sur l’écran final

L’écran mobile relit le statut de la récompense toutes les 5 secondes tant qu’il reste affiché. La minuterie continue aussi après remise, refus, annulation ou expiration. Cela n’empêche pas l’usage, mais crée des requêtes répétées sans valeur après l’état terminal. Arrêter la minuterie dès que l’état n’est plus actif et envisager une fréquence moins agressive pour les longues attentes.

### P2 — Le vrai scan opérateur n’a pas été validé

Le parcours web prévoit la connexion opérateur puis la lecture des paramètres du QR, et le code de secours est testé dans l’intégration. Mais aucun scan caméra réel ni parcours complet sur appareil de buvette n’a été effectué pendant cet audit. Vérifier sur les modèles de téléphone utilisés au comptoir, y compris avec une session expirée, un réseau faible et le QR proche de sa limite temporelle.

### P2 — Économie et remboursements

Le gain est calculé sur le total TTC Flaix, sans vérifier un statut de règlement distinct et sans réconcilier un remboursement Flaix après remise. Le document de décision indique explicitement l’absence de gestion des remboursements en V1. Cela doit rester une règle commerciale assumée : si Flaix autorise des annulations/remboursements après livraison, il faut faire remonter l’événement et passer une correction comptable.

## Structure et sécurité

Points solides :

- modules distincts pour le crédit `rewards.service.ts` et les paliers/QR `recompenses.service.ts` ;
- règles pures (arrondi, saison, signatures, validation des paliers) couvertes par des tests unitaires ;
- identification client par JWT, vérification que l’opérateur appartient à l’organisation du lieu, et vérification côté service des produits/lieux ;
- QR HMAC lié à une utilisation, expiration courte, comparaison de signature à temps constant ; secret gardé côté serveur ;
- transaction pour le crédit et le débit, garde anti-double utilisation au niveau base et journal de mouvements ;
- le code de secours est limité aux récompenses actives des clubs de l’opérateur.

À améliorer ensuite : ajouter un écran/rapport de réconciliation pour les `IGNOREE` et les suivis Flaix orphelins, exposer des métriques de crédits en attente/échoués, et documenter dans l’interface les règles de saison, lieu/club et montant éligible.

## Tests exécutés pour cet audit

- Backend — suites unitaires Rewards ciblées : **16 tests réussis**.
- Application mobile — tests Rewards et QR : **10 tests réussis**.
- TypeScript backend, application mobile, console club et opérateur : **tous réussis**.
- Intégration Rewards contre PostgreSQL : **11 tests ignorés**, car `DATABASE_URL_TEST` n’est pas configurée dans cet environnement. Les tests d’intégration existent et couvrent crédits idempotents, remise annulée/refaite, droits opérateur, double action, réservation et dépense.
- Aucun test de production, de paiement réel, de remontée Flaix en direct ou de scan caméra n’a été réalisé.

Le dépôt contient par ailleurs des modifications locales non liées à Rewards (avatars/profil). Elles n’ont pas été modifiées et ne font pas partie de cette évaluation.

## Conclusion

**La structure transactionnelle et le cycle d’échange sont bien conçus pour une V1.** Sous réserve que la commande soit bien suivie chez Flaix, remise, associée au bon compte, au bon lieu et à un programme ouvert, les Éclairs doivent être crédités, puis le client peut demander une récompense et le débit est protégé contre les doubles validations.

Je recommande de traiter d’abord le cas `TOTAL_INCONNU` pour éviter de perdre des crédits récupérables, puis de décider formellement si le programme est par lieu ou par club. Après cela, il faut valider un vrai scan opérateur en conditions de buvette et vérifier sur un club configuré que le produit remis correspond bien au stock et aux règles du club.
 

