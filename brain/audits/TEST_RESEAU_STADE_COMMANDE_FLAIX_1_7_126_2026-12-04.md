# Test du parcours de commande en réseau de stade — version 1.7.126

**Date :** 4 décembre 2026  
**Révision examinée :** `3f2bb21` — documentation de la version 1.7.126, basée sur `b1050fe`  
**Périmètre :** expiration de session, renouvellement réseau, accès à la commande Flaix et début du suivi de commande.  
**Modifications du produit :** aucune. Un test mobile temporaire a été créé pour cette vérification puis supprimé.

## Conclusion

Le parcours est mieux protégé contre une coupure brève au moment où le jeton d’accès expire. Un 401 déclenche un renouvellement; si ce renouvellement échoue par panne réseau ou réponse temporairement indisponible, l’application garde la session et affiche une erreur réessayable. Après retour du réseau, une nouvelle tentative peut renouveler la session, obtenir le lien Flaix et lancer le suivi.

**Ce n’est pas une garantie qu’une commande ou un paiement aboutira hors réseau.** L’application doit joindre BreakEat pour obtenir la destination; le paiement se déroule ensuite dans la page Flaix, qui dépend elle aussi du réseau et de son service. Lors d’une coupure durable, le client doit attendre le rétablissement du réseau puis réessayer. Le dépôt ne permet pas de confirmer le comportement réel d’un opérateur mobile dans un stade.

## Vérifications faites

| Scénario simulé | Résultat |
|---|---|
| À 10 minutes, le jeton est accepté | Le lien de commande est rendu sans renouvellement. |
| À 15 minutes, le serveur répond 401 et le premier renouvellement subit une coupure | Le second essai obtient de nouveaux jetons; l’application reprend la demande de destination, puis accepte un suivi Flaix. |
| À 20 minutes, même séquence simulée | Même résultat. Le temps écoulé n’a pas été attendu en temps réel : l’expiration a été représentée par un 401. |
| Réseau indisponible pendant les deux essais de renouvellement, puis retour du réseau | Première demande en erreur 503, mais jetons conservés; après reconnexion, renouvellement, destination et suivi réussissent. |
| Réponse de renouvellement perdue après rotation côté serveur | Le test serveur vérifie qu’un rejeu pendant la grâce de 60 secondes retourne une nouvelle paire de jetons. |
| Révocation explicite ou jeton de renouvellement refusé | Le serveur refuse le renouvellement; le client efface alors la session, ce qui est le comportement attendu pour une session réellement invalide. |

**Résultats des tests :** test temporaire du parcours mobile 4/4; tests mobiles permanents du renouvellement 4/4; tests `AuthService` du serveur 12/12. Le test temporaire a été supprimé après exécution. Le dépôt est resté sans modification de code produit.

## Ce que fait le code

- Les jetons d’accès durent 15 minutes; le jeton de renouvellement dure normalement 7 jours.
- Les requêtes GET retentent certaines erreurs réseau ou réponses 502/503/504 deux fois. Une lecture qui dépasse son délai de 15 secondes n’est pas relancée automatiquement.
- Après un 401 sur une requête authentifiée, un seul renouvellement partagé est lancé. Il a deux essais, chacun limité à 10 secondes, séparés par 1,5 seconde. Une panne temporaire donne une erreur réessayable sans effacer la session; un refus explicite efface l’authentification.
- Après un renouvellement réussi, l’appel d’origine est rejoué une fois avec le nouveau jeton.
- Le serveur garde l’ancien jeton de renouvellement valable au plus 60 secondes après sa première rotation, pour absorber une réponse perdue. Cette fenêtre n’est pas prolongée par les rejeux.
- L’écran de commande désactive le bouton pendant l’obtention du lien. En cas d’échec, il montre une alerte et invite à réessayer.
- La page Flaix possède un bouton de rechargement si sa WebView échoue à charger.
- Le suivi après paiement utilise le jeton de commande quand la page Flaix le fournit; sinon l’app relit la liste des commandes au chargement, à la fermeture ou au retour au premier plan.

## Points restant sensibles en stade

1. **Délai perçu.** À l’expiration du jeton, une coupure peut faire attendre jusqu’à environ 21,5 secondes (2 × 10 s et 1,5 s de pause) avant l’erreur réessayable. Le client n’est pas déconnecté, mais il peut croire que le bouton ne répond pas.
2. **Pas de réseau = pas de commande.** Si le lien Flaix n’a pas encore été obtenu, l’app ne peut pas ouvrir le parcours de paiement. Le bouton doit être réessayé après reconnexion.
3. **La page de paiement dépend de Flaix.** Le code BreakEat ne peut ni garantir le chargement du site tiers ni confirmer le résultat d’un paiement interrompu. Il faut vérifier dans Flaix que la commande existe avant de payer à nouveau.
4. **Suivi après paiement.** Sans webhook Flaix côté serveur, la détection d’une nouvelle commande dépend encore d’une lecture effectuée par l’app. Si le réseau coupe juste après le paiement, l’application doit revenir au premier plan ou relire la liste pour rattraper le suivi. Une notification « prête » ne peut pas être garantie tant que le serveur BreakEat n’a pas appris l’existence de la commande.
5. **Grace de renouvellement limitée.** Si le serveur a fait tourner l’ancien jeton mais que l’app ne reçoit pas les nouveaux jetons et ne peut pas réessayer avant l’expiration de la grâce de 60 secondes, ce jeton peut devenir inutilisable. Il faudra alors se reconnecter. Si les nouveaux jetons ont bien été enregistrés avant la coupure, le jeton de renouvellement conserve sa durée normale de 7 jours.

## Avis

La correction va dans le bon sens pour les cas courants : écran laissé ouvert, jeton d’accès expiré, courte perte de réseau, puis reconnexion. Dans les tests du code, ces cas n’effacent plus la session à tort et l’utilisateur peut reprendre la demande de commande.

Je qualifierais toutefois la commande de **récupérable après reconnexion**, pas de « toujours transparente » : le parcours peut demander un nouvel appui et l’écran Flaix dépend du réseau. Le risque fonctionnel le plus important après paiement reste l’annonce tardive au serveur si l’application est hors ligne; un webhook de création de commande Flaix supprimerait cette dépendance au téléphone.

## Test réel recommandé avant forte affluence

Sur un appareil de test et un compte Flaix de test, sans repayer une commande existante : laisser l’app au premier plan 20 minutes, couper les données mobiles avant l’appui sur « Commander », vérifier le message réessayable et la conservation de la session, rétablir les données, réappuyer et confirmer que la bonne page Flaix s’ouvre. Faire une seconde passe avec une commande de test, couper le réseau juste après confirmation, le rétablir, revenir dans l’app et vérifier que « Mes commandes », le suivi et la notification se mettent à jour. Consigner le modèle de téléphone, la version de l’app, l’opérateur, les durées et les identifiants de requête côté serveur.
