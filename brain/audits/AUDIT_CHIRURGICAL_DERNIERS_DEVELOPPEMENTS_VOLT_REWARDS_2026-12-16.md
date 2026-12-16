# Audit chirurgicale — développements du 2 au 16 décembre 2026

- **Dépôt :** `C:\dev\breakeat-admin`
- **Commit audité :** `43af5ed` — branche `main`, alignée avec `origin/main`
- **Périmètre principal :** Rewards/Éclairs, VOLT CLUB, commandes Flaix, QR et poste opérateur ; évolutions de chiffre d’affaires Flaix, exclusion des lieux d’essai, notification « prête en avance », images et navigation Mon VOLT.
- **Production :** aucune commande réelle, aucun paiement réel, aucune base distante utilisée.

## Verdict

Le parcours nominal est bien cloisonné et passe l’essai d’intégration : une commande suivie et remise crédite le bon client dans le bon lieu ; les missions VOLT s’appuient sur ces crédits ; le QR de récompense permet à l’opérateur du club de voir la demande ; la remise débite une seule fois. Un second client, un autre lieu et un opérateur d’un autre club ne récupèrent pas ce solde ni cette récompense.

**Je ne qualifierais toutefois pas encore la gestion des annulations après dépense de complètement solide.** Mon scénario a mis en évidence qu’une remise Flaix annulée après utilisation des Éclairs peut faire passer le solde en négatif. La carte VOLT débloquée auparavant reste acquise. Ce comportement doit être confirmé comme règle commerciale ou corrigé explicitement.

## Changements examinés

- **1.7.163 à 1.7.170 :** Rewards et VOLT CLUB regroupés, album et missions dans l’app, personnalisation du fond et des images de défis, puis navigation de Mon VOLT en trois onglets.
- **1.7.164 à 1.7.166 :** chiffres de ventes Flaix dans les écrans du club et le back-office ; exclusion des lieux d’essai des chiffres de CA et des commandes BreakEat comptabilisées dans ces indicateurs.
- **1.7.167 :** notification et pastille indiquant l’avance quand Flaix marque une commande prête avant l’heure promise, selon le seuil prévu.
- **Rewards :** crédits liés aux suivis Flaix, portefeuilles par utilisateur, lieu et saison, historique de mouvements, réservation temporaire d’une récompense, QR signé et débit par remise opérateur.

Les migrations des 85 versions présentes au commit ont été appliquées avec succès sur une base PostgreSQL 18 jetable. Les ajouts récents de colonnes pour les heures de retrait et les images sont additifs ; aucun échec de migration n’a été observé.

## Simulation complète de commande et de QR

Sur la base locale isolée, j’ai simulé un suivi Flaix remis de **25,99 €** dans un programme réglé à **10 Éclairs/€** :

1. Deux balayages Rewards concurrents ont créé un seul crédit de **259 Éclairs**.
2. Le client A a gagné la carte de la mission configurée pour ce lieu. Le client B ne l’a pas gagnée.
3. Le compte A n’a reçu aucun solde dans le lieu B ; le compte B n’a reçu aucun solde dans le lieu A.
4. Le client A a réservé un produit à 200 Éclairs : son solde est resté à 259 pendant la réservation.
5. J’ai soumis au serveur le contenu du QR tournant `/r` comme le ferait la page opérateur. L’opérateur du lieu A a pu lire la récompense ; l’opérateur du lieu B a été refusé.
6. Deux validations simultanées par le bon opérateur ont créé un seul mouvement de débit. Le solde final était **59 Éclairs**.

Cette simulation a ensuite annulé la remise Flaix après le débit : le solde est passé à **−200 Éclairs**. La carte déjà gagnée est restée dans l’album, tandis que la progression du défi est retombée. J’ai vérifié ce résultat dans le code et dans une base de test ; le test temporaire a été supprimé après l’essai.

## Séparation des comptes, clubs et QR

- Les clés de portefeuille sont `(userId, venueId, saison)` et les crédits pointent vers le portefeuille concerné. Dans le parcours testé, aucun transfert vers un autre client ou un autre lieu n’a eu lieu.
- La fidélité est **par lieu**, pas mutualisée par organisation. Deux lieux du même club gardent donc des soldes séparés.
- Le QR de la **carte membre** `/c` est une consultation en lecture seule. Il affiche les points disponibles aux opérateurs autorisés ; il ne débite rien.
- Pour dépenser, le client doit choisir « Utiliser » et montrer le QR de récompense `/r`, qui expire et se renouvelle. L’opérateur lit ce QR puis touche « Remettre » ; c’est cette étape qui débite les Éclairs. Les tests ont validé le service et la page opérateur par requêtes simulées, pas la caméra d’un téléphone physique.
- Les connexions Apple et Gmail ne sont pas fusionnées par leur propriétaire humain : le portefeuille suit l’ID interne BreakEat. Deux comptes BreakEat distincts gardent des soldes distincts.

## Point à arbitrer — annulation après dépense ou gain de carte

Le balayeur Rewards inverse le crédit quand Flaix retire la remise. Il soustrait alors le montant d’origine du portefeuille, sans empêcher un solde négatif. Si le client a déjà utilisé ces Éclairs, le bon physique remis ne peut pas être récupéré automatiquement ; la carte VOLT, elle, reste persistante même si le crédit qui avait permis de l’obtenir devient `ANNULEE`.

La logique est atomique et ne crée pas de double débit, mais la règle produit n’est pas complète pour cette séquence. Il faut décider si le solde négatif constitue une dette admise et si une carte reste acquise après l’annulation de la commande source. Je recommande d’ajouter des tests pour ces deux cas et d’afficher une décision explicite dans l’historique plutôt que de laisser le solde négatif apparaître comme un solde ordinaire.

## Lieux d’essai : attention au périmètre

Les développements 1.7.165–166 excluent Stade Marie-Marvingt, Le Mans FC et Stade Marcel-Michelin des **indicateurs de chiffre d’affaires**. Le moteur Rewards ne réutilise pas cette exclusion ; le cahier VOLT indique que les commandes d’essai comptent. Si un programme Rewards y est ouvert, une commande d’essai suivie et remise peut donc encore créer des Éclairs et faire progresser une collection. Les points restent dans le portefeuille du compte et du lieu d’essai ; ils ne sont pas déplacés vers un autre club.

La détection des lieux exclus pour les statistiques s’appuie sur des fragments de noms normalisés. Cela fonctionne pour les trois noms documentés, mais reste plus fragile qu’une liste d’identifiants explicite si d’autres lieux réels portent des noms ressemblants.

## Tests exécutés

| Contrôle | Résultat |
|---|---:|
| Tests serveur ciblés : Rewards, règles VOLT, ventes Flaix, exclusions, clients et statistiques | 9 suites, 133 tests réussis |
| Intégration PostgreSQL : Éclairs, dépenses/QR, carte membre, VOLT CLUB, suivi Flaix, fréquentation | 6 suites, 56 tests réussis |
| Simulation personnalisée commande → Éclairs → carte → QR opérateur → débit → annulation | Réussie ; a exposé le solde négatif et la carte conservée |
| Application mobile — suite complète | 49 suites, 380 tests réussis |
| Console admin — VOLT CLUB, module Rewards, ventes Flaix | 3 suites, 19 tests réussis |
| Poste opérateur — routes QR/remise et renouvellement de session | 1 suite, 14 tests réussis |
| TypeScript — serveur, mobile, admin et opérateur | Réussi |
| Migrations PostgreSQL | 85 appliquées sur la base de test neuve |

## Limites de validation

Les suivis Flaix, comptes, clubs et commandes de ce test étaient synthétiques. Le parcours confirme les services et écritures PostgreSQL, mais ne confirme pas une vraie transaction chez Flaix, un vrai paiement, la caméra d’un appareil ou les données en production. La suite mobile et le typage passent ; aucun rendu visuel sur iPhone/Android n’a été inspecté pour les nouveaux onglets Mon VOLT.

Les notes de mise à jour mentionnent une publication à distance jusqu’à 1.7.170. Cet audit porte sur le commit local `43af5ed` ; il ne vérifie pas l’installation effective de cette version sur un appareil précis.

## Conclusion pratique

Pour une commande valide sans annulation ultérieure, la chaîne testée est cohérente : points et récompense sont attachés au même compte et au même lieu ; le QR membre ne consomme rien ; le QR de récompense débite une fois après confirmation opérateur. Avant de considérer l’ensemble sans réserve, clarifier et couvrir le scénario de remise annulée après dépense, ainsi que l’attribution d’une carte déjà révélée. Ne pas utiliser les lieux d’essai pour valider des points réels si leurs programmes Rewards sont ouverts.
