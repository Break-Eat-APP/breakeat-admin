# Audit — synchronisation des événements et fermetures Flaix

**Date :** 17 décembre 2026  
**Révision examinée :** `317ed81` (1.7.173, correction de fin d’événement avancée) et `42c41c2` (documentation de vérification).  
**Périmètre :** import du calendrier Flaix, état de commande fermé/ouvert, propagation vers console et application, cadence, contrôles au clic.

## Verdict

Le système de synchronisation des événements est bien construit pour son périmètre actuel : il importe et met à jour les événements par identifiant Flaix, détecte les commandes fermées ou rouvertes, évite les doublons en base, et empêche le client de partir vers Flaix si l’état synchronisé indique déjà une fermeture.

**Point de périmètre à confirmer :** le code synchronise l’état de commande de l’événement (`commande.ouverte` dans le flux public Flaix). Il ne lit ni ne synchronise les créneaux de retrait individuels ou leur capacité. Si « fermer un créneau » signifie fermer une plage de retrait particulière dans Flaix, ce comportement n’est pas couvert par l’implémentation examinée.

## Fonctionnement constaté

1. Le gérant colle le calendrier du lieu, affiche un aperçu, puis active la synchronisation dans le dashboard. L’activation déclenche une première lecture immédiate.
2. Le service planifié interroge chaque lieu Flaix activé. Il relit les lieux avec un match en cours de fenêtre toutes les minutes ; les autres sont relus toutes les cinq minutes. Un ETag évite de retraiter le flux inchangé.
3. Les événements sont créés/mis à jour par identifiant stable Flaix. Une contrainte unique `(venue_id, flaix_event_id)` protège contre les doublons, même si deux instances importent le même événement.
4. `commande.ouverte=false` ferme la commande seulement après l’heure d’ouverture prévue (ou si Flaix ne donne pas cette heure). `true` rouvre ; un champ absent laisse l’état tel quel. Annulation et disparition d’un événement commencé ont des traitements séparés.
5. L’app reçoit l’état `indisponible` et affiche « Commande fermée ». Lors du clic sur « Commander », elle demande une destination fraîche au serveur. Cette route est sans cache et refuse une commande fermée en base, même si l’écran du client est ancien.

## Résultats des tests

Sur une base PostgreSQL locale jetable, après application des **86 migrations** :

- backend : **3 suites, 74 tests réussis** (règles d’import, fermeture, fenêtre de commande et mode de commande) ;
- intégration PostgreSQL de l’import Flaix : **1 suite, 11 tests réussis** (création, adoption sans doublon, mise à jour, annulation, événement terminé, fin avancée et cadence) ;
- dashboard : **1 suite, 8 tests réussis** sur le statut affiché ;
- application mobile : **2 suites, 49 tests réussis** sur calendrier et ouverture.

**Total ciblé : 7 suites et 142 tests réussis.** Les tests d’intégration simulent la réponse du flux Flaix ; ils ne sollicitent pas votre instance de production.

## Constats et risques

### 1. Fermeture par créneau versus fermeture de commande événementielle — à clarifier

Le parseur ne lit que les événements Flaix et le champ `commande.ouverte`. Aucun objet de créneau individuel n’est récupéré, et aucun créneau BreakEat n’est mis à jour à partir de Flaix dans ce service. La règle ne peut donc pas fermer « la buvette Nord de 19 h à 19 h 30 » indépendamment du reste de l’événement. Elle ferme l’accès à la commande de l’événement entier.

Si c’est bien la fermeture globale de commande attendue, le périmètre correspond. Si l’objectif porte sur un créneau de retrait par comptoir, il manque une API Flaix dédiée, son identifiant de correspondance et sa synchronisation.

### 2. Le rouge demandé n’est pas le rendu actuel d’une fermeture simple

La console rend « Fermé dans Flaix » avec le ton `ferme` (gris). Dans l’application, le libellé est « Commande fermée », avec le style d’indisponibilité orange. Le rouge est réservé au ton `arrete` (par exemple événement annulé ou suspendu). La fermeture est donc visible, mais **pas rouge** comme décrit dans la demande.

### 3. La fréquence est une cible, pas une garantie stricte

En période d’événement, la cadence visée est une minute ; en période calme, cinq minutes. La vraie propagation comprend aussi la durée des appels séquentiels, le traitement, puis le cache de lecture publique (15 s par défaut). Le délai nominal est donc jusqu’à environ **1 min 15 s** le jour du match et **5 min 15 s** hors période, auquel s’ajoute l’attente si d’autres lieux sont interrogés avant celui-ci.

Les appels sont séquentiels et chaque réponse peut prendre jusqu’à 10 s avant timeout. Avec beaucoup de lieux lents ou en erreur, un tour peut dépasser son intervalle et retarder la détection. Le service empêche les tours qui se chevauchent sur une instance, mais pas leur répétition entre plusieurs instances du backend.

### 4. Synchronisation en panne : l’état précédent reste servi

Si un lieu Flaix ne répond pas, les événements déjà stockés sont conservés. Le client et le dashboard continuent donc à voir le dernier état connu. La route de destination relit bien la base, mais ne consulte pas Flaix en direct : si la dernière valeur en base était « ouvert », elle peut encore fournir le lien pendant une panne de synchronisation. Flaix demeure alors le dernier garde-fou du parcours externe.

La console expose le réglage activé, mais pas de date de dernière lecture réussie ni d’état de fraîcheur pour le gérant. L’erreur apparaît dans les journaux backend plutôt que comme alerte de synchronisation.

### 5. Événement absent avant son début

Un événement importé qui disparaît du flux avant son début n’est pas automatiquement annulé : le code ne peut pas savoir s’il a été oublié ou supprimé. Un événement explicitement marqué annulé dans le flux est, lui, annulé chez BreakEat. Il faut vérifier que Flex/Flaix envoie un statut d’annulation plutôt que de simplement retirer l’événement.

## Recommandations

1. Confirmer le vocabulaire et la cible : état global de commande de l’événement, ou fermeture de créneaux de retrait individuels.
2. Si le rouge est une exigence produit, attribuer un style rouge à « Fermé dans Flaix » côté dashboard et à « Commande fermée » côté app, sans confondre fermeture et annulation.
3. Ajouter à la console « dernière synchronisation réussie » et dernière erreur, avec une alerte si la fraîcheur dépasse le seuil convenu.
4. Mesurer les appels et durées par lieu. Pour plusieurs réplicas, envisager un verrou de planification distribué ou un worker unique ; sinon chaque instance relance son propre import.
5. Tester en préproduction une fermeture puis réouverture depuis Flaix, en contrôlant l’horodatage d’import, l’état en dashboard, le rendu app et le refus au clic.

## Ce qui n’a pas été vérifié

Pas d’appel réseau à l’API de production, pas de test sur un événement réel, ni de mesure des quotas/limites du service Flaix. Le comportement constaté est celui du code et des réponses simulées dans les tests. Les délais réels et la disponibilité du flux doivent être mesurés en préproduction.
