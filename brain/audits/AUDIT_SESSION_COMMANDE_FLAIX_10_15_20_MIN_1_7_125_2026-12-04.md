# Audit du parcours de commande Flaix après 10, 15 et 20 minutes — 1.7.125

**Date :** 04/12/2026  
**Dépôt :** `C:\dev\breakeat-admin`  
**HEAD :** `ed9664c` (1.7.125)  
**Périmètre :** expiration JWT, renouvellement mobile, destination de commande, suivi Flaix, push de « Note ta commande ».

## Verdict

Le code prévoit bien la reprise d’une commande si le jeton d’accès expire pendant que l’app reste ouverte ou en veille : la requête reçoit 401, l’app renouvelle le jeton, puis réessaie la requête. Le jeton d’accès dure 15 minutes; le jeton de renouvellement dure 7 jours. Dans le parcours normal, avec réseau disponible et refresh token valide, une commande à T+10 doit passer directement; à T+15/T+20, elle doit passer après un renouvellement transparent.

**Je ne peux pas certifier un achat réel à ces trois délais avec le dépôt seul.** Les tests existants ne font pas avancer une horloge à 10/15/20 minutes et ne passent pas de commande en production chez Flaix. Ils valident séparément les fonctions du garde, de l’authentification, des liens et du suivi.

## Chemin suivi

1. `apiDestinationDeCommande(venueId, eventId)` utilise `req()` pour lire la destination personnalisée de l’événement. Ce chemin fournit le lien Flaix avec l’identité du compte authentifié.
2. À T+10 min depuis l’émission du jeton, celui-ci est normalement encore valide. Le temps écoulé depuis l’ouverture de l’écran ne détermine pas à lui seul l’âge du jeton.
3. Vers T+15 min et à T+20 min, un Bearer expiré est refusé par `OptionalJwtAuthGuard` (401). `req()` réutilise un renouvellement en cours s’il y en a un; sinon il appelle `/auth/refresh`, conserve les nouveaux jetons et rejoue la destination une seule fois.
4. Après le paiement, `apiSuivreCommandeFlaix()` passe lui aussi par `req()`. La réponse 401 de l’authentification est donc censée renouveler et rejouer le suivi. L’app retente le suivi Flaix après 0, 2, 5 et 10 s si la commande n’est pas encore publiée dans la liste du client.
5. La liste Flaix est cherchée avec l’adresse du compte BreakEat. Les commandes et leurs états ne remonteront que si Flaix renvoie la commande et que BreakEat accepte ses champs (`jeton`, `passeeLe`, etc.).

## Risque restant sur réseau médiocre

`renouveler()` emploie `fetch()` directement, sans délai explicite ni reprise. Si le réseau coupe, si le renouvellement renvoie une erreur 5xx, ou si la réponse n’arrive pas, il rend `null`. Ensuite `req()` appelle `clearAuth()` dès que la requête initiale était 401. Une panne temporaire pendant le renouvellement peut donc supprimer une session pourtant encore renouvelable; l’utilisateur doit alors se reconnecter. L’appel peut aussi attendre la limite native de `fetch`, faute de timeout applicatif.

Ce risque ne signifie pas que les parcours à 15 ou 20 minutes échouent sur un réseau fonctionnel; il empêche de promettre une reprise sans accroc dans une zone où le réseau ne permet pas de joindre `/auth/refresh`. Recommandation : distinguer une réponse explicite 401/403 du refresh (session réellement invalide) d’une panne réseau/5xx, préserver la session dans ce dernier cas, borner l’attente et afficher une erreur réessayable. Ne pas rejouer le paiement lui-même.

## Notifications et remise

L’entrée de l’app est `index.expo.js` → `App.expo.tsx`. Depuis 1.7.125, l’effet global suit l’identité de session (pas le jeton d’accès qui tourne toutes les 15 min); il inscrit le jeton push après connexion/restauration/changement de compte et monte l’écouteur de renouvellement Expo. Le changement de génération en 1.7.123 est fait après la pose du nouveau compte afin qu’une inscription tardive de l’ancien compte ne prenne pas la nouvelle génération.

« Note ta commande » est un événement séparé de l’expiration JWT : le backend l’essaie 10 min après la remise confirmée. Il envoie au jeton push rattaché au `userId` du suivi et retente au plus trois fois en l’absence d’appareil ou si Expo ne joint aucun appareil. Sans permission système ou après échec d’inscription push, la commande peut remonter dans l’app sans notification système; elle reste évaluable dans l’historique.

## Tests exécutés sur le checkout actuel

- Mobile complet : **35 suites, 289 tests passés**.
- TypeScript mobile : réussi.
- ESLint mobile (`src/` et `App.expo.tsx`) : réussi.
- Backend ciblé (JWT facultatif, AuthService, destination venue, conversion et controller Flaix) : **5 suites, 91 tests passés**.
- TypeScript backend : réussi.

Limites de couverture : aucun test mobile ne cible directement `req()`/`apiDestinationDeCommande()` avec un 401, une rotation refresh et un second essai; aucun test ne monte le `App.expo.tsx` complet; aucun test dédié au scheduler `SurveillanceCommandesFlaixService` n’est présent. Ces tests n’appellent pas les services de production Flaix/Expo.

## Essai à effectuer sur l’app installée

Pour confirmer le scénario d’usage, utiliser un compte de test et un événement Flaix de test :

1. Se connecter, attendre 10 minutes, toucher « Commander » et vérifier que le lien porte l’identité du profil.
2. Recommencer à 15 minutes puis à 20 minutes depuis l’émission du jeton. Pour ces deux essais, confirmer dans les logs l’ordre `401 destination` → `POST /auth/refresh` en 200 → nouvelle requête destination en 200, puis faire un paiement test et vérifier l’apparition dans « Mes commandes ».
3. Mettre l’app en veille avant l’expiration et reprendre à T+20 : le premier appel après reprise doit suivre le même chemin.
4. Vérifier ensuite « prête », remise et rappel de note séparément; confirmer qu’un `POST /push-tokens` a été accepté pour le même compte que le suivi.

Le changelog marque 1.7.125 « pas encore publié ». La correction centrale du jeton expiré est côté backend 1.7.121 et le client mobile avait déjà le renouvellement; néanmoins, l’essai sur le binaire/OTA réellement installé reste requis. Je n’ai modifié aucun code applicatif et n’ai pas effectué d’achat en production.
