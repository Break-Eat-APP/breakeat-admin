# Audit chirurgical — parcours client VOLT : gain, scan et dépense des Éclairs

**Date :** 17 décembre 2026  
**Périmètre :** code au commit `a186e8e`, notamment `1.7.171` (téléphone du comptoir) et `1.7.172` (dette après annulation Flaix).  
**Environnement :** base PostgreSQL locale jetable, migrations de production appliquées, comptes et commandes artificiels. Aucun paiement, compte ou service de production touché.

## Verdict

Le calcul et le débit des Éclairs sont cohérents dans les scénarios testés. Les Éclairs sont isolés par **client + lieu + saison** ; une commande Flaix créditée deux fois ne rapporte qu’une fois ; le scan autorisé débite le coût du produit en transaction, et le solde/mouvement restent cohérents. Les scénarios de double toucher, de code invalide, de QR expiré, de solde insuffisant et de mauvais lieu sont couverts par les tests d’intégration.

Une précision sur le parcours : une commande payée ne débite pas des Éclairs. Elle en **fait gagner** après que Flaix l’a signalée comme remise au client et que le montant TTC est connu. Les Éclairs sont ensuite **dépensés** pour obtenir un produit au comptoir. Le crédit est balayé toutes les minutes ; il peut donc apparaître avec un léger délai, pas à l’instant exact du paiement.

## Séquence client simulée

Sur la base isolée, j’ai créé un compte client, deux lieux/club, un programme à 10 Éclairs par euro, un téléphone de comptoir autorisé et des commandes Flaix artificielles marquées remises :

| Étape | Mouvement | Solde |
|---|---:|---:|
| Solde de départ | — | 0 |
| Commande Flaix A-1001, 25,99 € TTC | +259 | 259 |
| Scan de carte et remise d’un produit à 200 Éclairs | −200 | 59 |
| Commande Flaix A-1002, 20,00 € TTC | +200 | 259 |
| Nouveau produit à 200 Éclairs remis au comptoir | −200 | 59 |

La base contient exactement quatre mouvements ordonnés : `GAIN +259`, `DEPENSE −200`, `GAIN +200`, `DEPENSE −200`. Chaque commande a une ligne de crédit unique. Le rejeu d’une même clé de scan renvoie le résultat initial sans second débit. Le solde au lieu voisin demeure indépendant.

## Vérifications exécutées

- Migrations PostgreSQL : **86 appliquées avec succès** sur une base Docker temporaire.
- Suites backend intégration Rewards, paliers, comptoir et Volt Club : **4 suites, 19 tests réussis**.
- Séquence combinée commandes → gains → QR carte → deux dépenses → rejeu idempotent : **1 test réussi**.
- Backend : `typecheck` réussi.
- Operator : `typecheck` réussi ; **3 suites, 36 tests réussis**.
- Aucune modification du code produit ; le test temporaire de séquence a été supprimé après exécution. Le rapport est le seul nouveau fichier livré.

## Règles observées et limites

- Le gain vient du **total TTC Flaix** : `floor(centimes × taux / 100)`. Les centimes restants sont arrondis à l’Éclair inférieur.
- Seules les commandes avec `remiseLe` récente (fenêtre de 14 jours), montant connu, programme ouvert et lieu résolu sont créditées. Une commande payée mais pas encore remise, ou dont le total est encore absent, n’est pas créditée immédiatement.
- Le téléphone de comptoir est limité au lieu appairé. Le QR carte prouve un scan récent, le débit exige le programme ouvert et le solde suffisant ; les écritures utilisation, débit et mouvement sont atomiques.
- Le QR carte est valable au débit pendant cinq minutes au plus. Si le réseau ou la file retarde davantage, il faut rescanner le QR actualisé.
- Si Flaix annule une remise après que les Éclairs ont déjà été dépensés, le solde peut devenir négatif : le client voit la dette et ses prochains gains la compensent avant de rendre un solde utilisable. Ce comportement est intentionnel dans `1.7.172`, et couvert par un test.
- Le jeton du comptoir reste dans le stockage local du navigateur jusqu’au retrait du téléphone dans la console. Téléphone perdu ou partagé : le club doit le retirer ; prévoir une procédure opérationnelle à la buvette.

## Ce que ce test ne prouve pas

La séquence utilise les services backend avec des lignes Flaix artificielles déjà marquées remises. Elle ne déclenche ni paiement bancaire réel, ni réseau Flaix réel, ni notification push, ni caméra d’un téléphone physique. Je ne peux donc pas conclure ici sur la confirmation de paiement Flaix en production, la rapidité de synchronisation réelle, ou le comportement de la caméra selon le navigateur. Le scan est un lien QR ouvert par l’appareil photo du téléphone, puis traité dans la page web du comptoir.

## Conclusion opérationnelle

Sur le chemin logiciel testé, le client gagne puis dépense ses Éclairs correctement, et les répétitions de requête ne créent pas de double débit. Avant une ouverture au public, le dernier contrôle utile est un test supervisé dans un lieu réel, avec une commande de test confirmée/remise dans Flaix, vérification du délai de crédit, puis remise d’un produit par un téléphone appairé et confirmation du solde côté client. Ce contrôle doit utiliser le mécanisme de commande prévu par Flaix ; aucun paiement réel n’a été nécessaire pour cet audit.
