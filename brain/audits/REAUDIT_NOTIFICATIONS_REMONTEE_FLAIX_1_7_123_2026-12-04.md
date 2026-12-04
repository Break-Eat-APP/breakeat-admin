# Réaudit notifications et remontée des commandes Flaix — 1.7.123

**Date :** 04/12/2026  
**Dépôt :** `C:\dev\breakeat-admin`  
**Commit fonctionnel relu :** `293bd72` (1.7.123), après `76d82d7` (1.7.122)  
**Portée :** inscription push et changement de compte, entrée réelle de l’application, lien de commande, détection/suivi Flaix, rappel « Note ta commande ».

## Verdict

**Claude avait raison sur mes deux réserves précédentes.** J’avais limité ma recherche à `apps/mobile/src` et manqué les branchements dans `apps/mobile/App.expo.tsx`. C’était une erreur de périmètre, et ma conclusion « pas d’appel après connexion/réouverture » était fausse.

Le dépôt déclare `index.expo.js` comme entrée (`apps/mobile/package.json`, `main`). Cet index charge `App.expo.tsx`; ce fichier est donc bien l’entrée de l’application configurée par le dépôt. Son effet dépend de `[token]` : après connexion, réhydratation d’une session existante ou changement de jeton/compte, il programme `enregistrerPush()`; il monte aussi `ecouterRenouvellementJeton()`. La correction 1.7.123 déplace le changement de génération après l’écriture du nouveau jeton, ce qui résout la course décrite dans le changelog.

Les corrections passent les tests complets disponibles. **Je ne peux pas certifier la réception d’un push réel ni l’indexation d’une commande réelle par Flaix depuis le dépôt seul.** Un point de comportement reste à surveiller : l’effet `[token]` se rejoue aussi à chaque renouvellement du jeton d’accès, pas uniquement à un changement de compte.

## 1. Entrée et cycle de vie des notifications

- `package.json` indique `main: index.expo.js`; `index.expo.js` requiert `App.expo` et enregistre le composant racine. Le commentaire de `App.expo.tsx` confirme que les builds et mises à jour Expo partent de cette entrée.
- Quand `token` est absent, `App.expo.tsx` rejoue les retraits push restés en attente.
- Quand `token` est présent, l’effet planifie `enregistrerPush()` après un délai décalé de 3 à 6 s, installe le listener Expo, et nettoie écouteurs/minuteurs à son démontage.
- À la réhydratation, le jeton passe de `null` à sa valeur sauvegardée : le même effet s’exécute. Après connexion ou changement de compte, le nouveau jeton fait également repartir l’effet.
- La permission est demandée par `enregistrerPush()` si elle n’est pas déjà accordée. Si elle reste refusée, aucun jeton ne peut être enregistré : aucune notification système ne peut alors être livrée.

### Correction de changement de compte

Dans 1.7.123, `setAuth()` enregistre d’abord le nouveau jeton et le nouvel utilisateur, puis appelle `changerDeComptePush()` si le compte a changé. L’effet `[token]` d’`App.expo.tsx` déclenche ensuite l’inscription pour le nouveau compte. Une inscription déjà partie avec l’ancien jeton reste de l’ancienne génération et est retirée si elle arrive tardivement. Cet ordre est cohérent avec le risque de course constaté.

### Réserve de charge/effets secondaires

`App.expo.tsx` utilise `[token]`, pas seulement l’état connecté ou l’identifiant du compte, comme dépendance de tout son effet. `mobile-api.ts` remplace le jeton d’accès après un 401 réussi; chaque remplacement nettoie puis relance donc l’effet complet : nouvelle visite `LOGIN`, synchronisation différée des favoris et de la cloche, réinscription push (qui vérifie ensuite si le jeton Expo a changé), et recréation de plusieurs écouteurs/minuteurs. Cela ne devrait pas réenvoyer de `POST /push-tokens` si le jeton Expo est identique grâce au garde `jetonActuel`, mais cela crée du travail inutile et peut compter des renouvellements de session comme des connexions. Recommandation P2 : séparer le cycle de vie des écouteurs du changement du jeton d’accès et déclencher la logique de compte selon `user.id`/connexion; garder l’API client responsable du renouvellement d’accès.

### Incohérence documentaire

`apps/mobile/PREVIEW.md` dit encore que `index.expo.js`/`App.expo.tsx` sont uniquement le preview et que la production native utilise `index.js`/`App.tsx`, tandis que `package.json`, `index.expo.js` et l’en-tête d’`App.expo.tsx` disent que c’est l’entrée EAS/build. Cette documentation peut faire corriger le mauvais fichier lors d’un prochain audit; elle devrait être alignée sur la configuration effective.

## 2. Parcours de remontée Flaix

1. Au toucher de « Commander », `apiDestinationDeCommande()` appelle la route personnalisée du match via `req()`.
2. `OptionalJwtAuthGuard` laisse passer une requête sans jeton comme visiteur anonyme, mais renvoie 401 pour un jeton Bearer expiré/invalide. Le client mobile tente alors `/auth/refresh`, remplace le jeton et rejoue la requête une seule fois. Avec un refresh token valide et du réseau, l’identité doit donc rester attachée après une veille de plus de 15 minutes.
3. Le serveur personnalise le lien Flaix à partir de l’utilisateur authentifié et de son e-mail en base; la liste Flaix est aussi interrogée avec cet e-mail normalisé.
4. Après le paiement, le relais natif essaie de reconnaître le jeton via l’URL ou le message WebView. `suivreCommandeFlaix()` retente le suivi après 0, 2, 5 et 10 s (total maximal environ 17 s), car Flaix peut tarder à publier la commande. Si l’app n’a pas de jeton explicite, le relais relit « Mes commandes » à la pose de la page, à sa fermeture et au retour au premier plan; l’endpoint de liste ajoute les commandes à la surveillance.
5. Si la commande n’est pas encore visible dans la liste du client, le serveur répond 404 sans créer le suivi; l’app laisse alors la possibilité de retenter lors d’un signal ultérieur. Une commande qui n’apparaît jamais dans la réponse Flaix, ou dont les champs requis sont rejetés par l’adaptateur, ne peut pas remonter.
6. La surveillance serveur consulte les états Flaix, met à jour le suivi et envoie « prête » au passage à l’état correspondant. Pour « Note ta commande », il faut d’abord que la remise soit constatée; le rappel part 10 min après, vers les jetons associés au `userId` du suivi. Sans jeton actif, il retente au plus trois fois (premier nouvel essai +2 min, puis +10 min) avant abandon. La commande reste notable depuis l’app.

La confirmation de Rémi que l’e-mail sur la commande est celui de son inscription Google rend la simple différence d’adresse peu probable pour son exemple. Le log « 0 commande(s) lue(s) » est le nombre après conversion BreakEat, pas nécessairement le nombre brut reçu de Flaix; l’adaptateur peut aussi rejeter une ligne si `jeton` ou `passeeLe` est invalide/absent. Il faut comparer les compteurs bruts et convertis, sans enregistrer l’e-mail ou les jetons dans les logs.

## 3. Vérifications exécutées

- Mobile complet : **35 suites, 289 tests passés**.
- TypeScript mobile (`tsc --noEmit`) : réussi.
- ESLint mobile (`src/` et `App.expo.tsx`) : réussi.
- Backend complet : **100 suites, 1 352 tests passés**.
- TypeScript backend (`tsc --noEmit`) : réussi.

Les tests ciblés couvrent le garde JWT, la destination d’un lieu, l’authentification sociale, le convertisseur de commandes, le contrôleur Flaix, les courses d’inscription push et le changement de compte. Ils n’incluent pas de test dédié à `SurveillanceCommandesFlaixService.relancerNotes()` et ne contactent ni le compte Flaix de production ni Expo/APNs. Le dépôt ne contient pas non plus de test d’intégration qui monte `App.expo.tsx` et vérifie que l’effet `[token]` enregistre le jeton pour le bon compte.

## Conclusion et essai réel à faire

La correction 1.7.123 est cohérente et les suites automatisées passent. Mes deux réserves sur l’absence de branchement étaient erronées; je les retire. Pour valider le problème initial, il faut encore un essai sur iPhone avec la version installée : connexion Google, vérifier `POST /push-tokens` en 200 et le même compte que le suivi, passer une commande Flaix, vérifier son apparition dans « Mes commandes », la transition « prête », puis la remise et le rappel « Note ta commande ». Si le push échoue, les logs doivent distinguer « aucun appareil inscrit », « aucun appareil joint » et rejet par Expo.

Les documents de version indiquent la publication de 1.7.123; les tests exécutés ici confirment le checkout, pas l’installation effective sur un appareil précis.
