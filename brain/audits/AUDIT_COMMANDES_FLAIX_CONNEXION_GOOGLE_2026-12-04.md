# Audit Codex — commandes Flaix absentes après connexion Google

> **Statut :** réauditée et corrigée. La conclusion précédente sur l’absence de branchements d’inscription push et d’écouteur était erronée : elle manquait `apps/mobile/App.expo.tsx`. Voir [le réaudit 1.7.123](C:/dev/breakeat-admin/brain/audits/REAUDIT_NOTIFICATIONS_REMONTEE_FLAIX_1_7_123_2026-12-04.md), qui corrige ce point et les tests les plus récents.

**Date :** 04/12/2026  
**Dépôt relu :** `C:\dev\breakeat-admin`  
**Périmètre :** connexion sociale Apple/Google, identité envoyée à Flaix, lecture « Mes commandes », enregistrement du suivi et journaux fournis par Rémi. Lecture seule : aucun code applicatif modifié, aucun appel effectué à Flaix ou à la production.

## Verdict

**Je ne trouve pas de branche de code « commandes Flaix Apple » différente de « commandes Flaix Google ».** Une connexion Google réussie aboutit au même endpoint que la connexion Apple. Pour « Mes commandes », le serveur prend l’adresse e-mail du compte BreakEat en base, la normalise en minuscules et la demande à Flaix.

La capture montre des demandes de suivi, mais **ne prouve pas à elle seule que la recherche brute Flaix a retourné zéro commande** : ce compteur correspond aux commandes retenues après conversion par BreakEat. Sans commande retenue, le suivi en base ne se crée pas et les étapes/notifications ne peuvent pas démarrer. Le symptôme de notification est en aval de la commande non reconnue; il ne prouve pas un problème FCM ou Google Sign-In.

Rémi confirme que l’adresse sur la commande Flaix est identique à celle utilisée lors de son inscription Google. Cela rend une simple différence d’adresse peu probable pour cet essai. Les pistes restantes incluent un parcours où le mobile a perdu l’identité avant d’ouvrir le paiement, une réponse Flaix vide ou indisponible, ou des champs de réponse rejetés par l’adaptateur. Le journal fourni ne tranche pas entre elles.

## Chemin vérifié dans le code

1. `apps/mobile/src/screens/login.screen.tsx` envoie le jeton Apple ou Google au même endpoint social. La différence visible concerne surtout les noms : Google les fournit dans son jeton; Apple peut les remettre une seule fois à l’application.
2. `backend/src/modules/auth/social-identity.service.ts:141-159` lit le claim e-mail vérifié et le met en minuscules, quel que soit le fournisseur. `auth.service.ts:187-296` retrouve ensuite le compte par identité fournisseur/sujet ou rattache l’identité à un compte portant cette adresse.
3. `backend/src/modules/flaix/flaix.controller.ts:51-56` lit `user.email` en base à partir de l’utilisateur authentifié; le client ne choisit pas lui-même l’adresse interrogée.
4. `backend/src/modules/flaix/commandes-client-flaix.service.ts:280-321` fait `trim().toLowerCase()`, puis envoie `{ email: cleCache }` à `POST /api/public/clients/commandes` chez Flaix.
5. `surveillance-commandes-flaix.service.ts:280-296` ne peut rattacher le jeton de commande que s’il apparaît dans cette liste. À défaut, le code journalise le « 0 commande(s) lue(s) » et renvoie « introuvable pour le moment ». La surveillance qui déclenche les étapes/notifications n’a alors pas de commande à surveiller.

Les identifiants sociaux ne sont donc pas utilisés par le module Flaix. Le champ déterminant pour cette fonctionnalité est l’e-mail du compte BreakEat, comparé à l’e-mail que Flaix a enregistré sur la commande.

## Point à corriger dans le diagnostic de `PROGRESS.md`

Le document propose comme piste un lien du Dôme « sans étiquettes d’identité » et indique qu’une correction serveur reste à écrire. **La correction annoncée est déjà présente dans le code relu :** `public-venues.controller.ts:823-860` appelle `completerLienFlaix()` avant de personnaliser l’adresse remise à l’application. Le helper est aussi appliqué aux liens de la liste et aux événements importés. Un lien sans paramètre `mail` reçoit donc `mail=[#mail]` à la remise à l’app; aucune migration de base n’est nécessaire pour ce cas.

Il reste un cas précis que cette complétion ne corrige pas : dans `completer-lien-flaix.ts:35-45`, la présence du nom de paramètre `mail` suffit. Le helper ne contrôle pas sa valeur. Ainsi `mail=` ou `mail=adresse-fixe@…` est conservé au lieu d’être remplacé par `mail=[#mail]`. `personnaliser-lien.ts:140-189` ne remplace que les valeurs contenant une étiquette reconnue. **Si le lien enregistré a déjà un `mail` vide ou fixe, l’adresse de la commande peut différer du profil même si le serveur « complète » le lien.**

Je recommande donc de vérifier la valeur résolue du paramètre `mail`, pas seulement de vérifier la présence de l’étiquette dans le lien brut. Le test doit porter sur le lien final renvoyé par `GET /public/venues/:id/evenements/:eventId/commande` pour le compte concerné.

## Ce que montre la capture et ce qu’elle ne montre pas

La capture affiche plusieurs tentatives de suivi, avec « 0 commande(s) lue(s) ». Elle démontre que le chemin app → API → recherche de commande est exécuté, mais ne montre ni l’e-mail envoyé à Flaix ni l’e-mail conservé par Flaix. Elle n’indique pas non plus un refus de connexion Google.

**Écart de chronologie à clarifier dans les documents :** les lignes visibles de la capture portent le 02/12/2026 vers 18:53–19:20 (heure locale UTC+1), tandis que `PROGRESS.md` décrit les journaux de l’incident du 03/12 vers 20:27. Ce peuvent être plusieurs essais du même incident; le rapport ne doit pas les traiter comme le même créneau sans vérification.

## Vérifications discriminantes

À faire pour une commande concernée, sans communiquer de jeton, de clé API ou d’URL de reçu :

1. Dans le profil BreakEat du compte Google concerné, relever l’adresse exacte du compte. Dans la commande Flaix correspondante, relever l’adresse client enregistrée. Comparer les deux valeurs caractère par caractère (ignorer seulement la casse et les espaces extérieurs). Une différence confirme le défaut de rapprochement.
2. Pour l’événement Dôme correspondant à la commande, contrôler le lien final remis à l’app : `mail` doit contenir l’adresse de ce compte, et ne doit être ni vide, ni une adresse fixe, ni une étiquette `[#mail]` littérale.
3. Faire un achat de test avec un compte Google de test et vérifier l’adresse affichée dans le formulaire Flaix avant paiement, puis l’adresse stockée sur la commande après paiement. Le formulaire prérempli ne suffit pas : vérifier la commande créée.
4. Si les adresses concordent et que Flaix renvoie encore zéro, demander à Melogs de rechercher cette commande par son jeton/référence et confirmer les règles de recherche de `POST /api/public/clients/commandes` (adresse exacte, commandes payées seulement, délai d’indexation éventuel). Le journal actuel masque volontairement l’e-mail, donc il ne permet pas de trancher ce point seul.

Ne pas changer la configuration FCM/APNs sur la base de cette capture : aucun ordre n’est d’abord trouvé pour déclencher son suivi. Une fois la commande visible dans « Mes commandes », si seule la notification manque, ce sera alors un diagnostic séparé du push.

## Robustesse à moyen terme

Le rapprochement par e-mail est explicitement provisoire dans `commandes-client-flaix.service.ts` et `BUG-2026-039`. La solution durable est l’identifiant BreakEat stable (`[#breakeatId]`) conservé par Flaix et utilisé par son API de lecture. Elle évite qu’un e-mail modifié, aliasé ou différent entre fournisseurs fasse disparaître une commande; elle demande cependant un changement côté Flaix et ne remplace pas la vérification immédiate du champ `mail` pour le Dôme.

## Tests ciblés lancés

Dans `backend` : `pnpm exec jest --runInBand` sur `social-login.spec.ts`, `commandes-client-flaix.service.spec.ts`, `flaix.controller.spec.ts`, `public-venues.controller.spec.ts`, `completer-lien-flaix.spec.ts` et `personnaliser-lien.spec.ts`.

**Résultat : 6 suites, 119 tests passés.** Ces tests confirment les chemins du code et les transformations des liens, mais aucun ne contacte Flaix ni ne reproduit une commande réelle de client Google. Aucun test de production n’a été effectué.

## Conclusion

À ce stade, **la piste « Google a un traitement différent dans BreakEat » n’est pas soutenue par le code**. L’adresse identique rend une simple différence d’adresse peu probable. Les pièces récentes montrent aussi un problème distinct : plusieurs enregistrements push ont reçu 401, et le journal d’envoi de « Note ta commande » constate qu’aucun appareil n’était associé à l’utilisateur de la commande. Le lien entre ces événements et le même compte/appareil doit être confirmé par les identifiants de compte et les heures exactes.

## RECTIFICATIF — confirmation d’adresse et sens du journal (04/12/2026)

Rémi confirme que l’adresse affichée sur la commande Flaix est exactement celle utilisée lors de son inscription Google. Cela rend l’hypothèse d’une simple différence d’adresse peu probable pour cet essai, sous réserve que l’adresse du profil BreakEat n’ait pas été modifiée depuis.

**Précision importante sur le journal :** « 0 commande(s) lue(s) » est le nombre de commandes retenues par l’adaptateur BreakEat, pas nécessairement le nombre de lignes brutes reçues de Flaix. Le log est produit après `lireChezFlaix()` et `convertir()`. Une ligne est écartée si `jeton` manque/ne respecte pas la forme attendue ou si `passeeLe` manque. Une erreur HTTP Flaix rend également une liste vide, avec normalement un avertissement de statut à examiner juste avant le message de suivi. La capture seule ne permet donc pas de conclure que la route Flaix a renvoyé un tableau vide.

Le symptôme de notification reste en aval : sans commande retenue, le suivi n’est pas créé et il n’y a pas d’état « prête » à notifier. Rien ne pointe, à ce stade, vers FCM ou le bouton Google Sign-In.

### Vérification suivante, sans partager de donnée sensible

Demander à Melogs/Ralloway si `POST /api/public/clients/commandes` renvoie cette commande pour cette adresse, avec son statut HTTP et le nombre de lignes brutes. Côté BreakEat, comparer ce nombre au nombre converti et vérifier seulement la présence/forme des champs `jeton` et `passeeLe` — sans journaliser l’e-mail, le jeton de commande, ni le reçu. Cela tranchera entre une liste vide côté Flaix, une réponse temporairement indisponible, et une incompatibilité de forme dans l’adaptateur.

Cette confirmation remplace, pour cette commande, l’hypothèse initiale de l’audit selon laquelle l’adresse BreakEat et l’adresse Flaix seraient différentes.

## Relecture des corrections locales visibles le 04/12/2026

Après la confirmation de Rémi, des modifications locales non validées sont apparues dans le dépôt. Je les ai relues sans les modifier. Elles portent notamment sur `OptionalJwtAuthGuard` et `completerLienFlaix`.

### Garde d’authentification facultative : cause plausible, pas encore prouvée

Le changement fait désormais passer une requête sans jeton comme anonyme, mais renvoie 401 si un jeton Bearer est présent et invalide/expiré. C’est cohérent avec le client mobile : `apps/mobile/src/lib/api/mobile-api.ts` renouvelle la session après un 401, puis rejoue la requête une seule fois. Comme le jeton d’accès dure 15 minutes, cela peut éviter qu’un client resté longtemps dans l’application ouvre le lien Flaix sans son identité.

Cette piste reste une **hypothèse** pour la commande de Rémi. La capture n’indique ni l’âge du jeton lors de l’ouverture du lien, ni l’adresse effectivement transmise au formulaire Flaix. Le fait que la commande porte l’adresse d’inscription Google n’exclut pas un parcours anonyme puis une saisie manuelle de la même adresse; il ne le démontre pas non plus. Le statut HTTP de la route Flaix et les nombres brut/converti restent les vérifications déterminantes.

**Risque secondaire à tester :** ce garde est appliqué à plusieurs routes publiques optionnellement authentifiées (`public-events`, `public-venues`, `public-orders`, `frequentation`). Si le jeton d’accès est expiré et le jeton de renouvellement absent/expiré, le client mobile reçoit un 401, efface sa session et lève une erreur au lieu de retenter anonymement la route publique. Avec un jeton de renouvellement encore valide, le parcours est transparent. Il faut donc vérifier le comportement après expiration complète de la session sur l’écran de découverte et le calendrier. Une solution possible est de limiter le comportement strict au point de passage qui exige l’identité, ou de permettre au client de réessayer anonymement les routes réellement publiques après échec du renouvellement, sans jamais dégrader les routes privées.

### Complément du lien Flaix

Le helper local remplace maintenant tout paramètre `mail` vide ou fixe par `mail=[#mail]`. Cela peut empêcher un lien de club avec adresse codée en dur de faire enregistrer les commandes sous une adresse générique. Ce changement est distinct de la piste d’expiration du jeton et ne démontre pas la cause de la commande observée. Le lien final résolu et l’adresse enregistrée sur la commande doivent être vérifiés. Les cas de paramètres `mail` répétés et de valeurs encodées méritent également un test ciblé.

### Vérifications exécutées sur ces changements locaux

- Tests ciblés : **3 suites, 58 tests passés** (`optional-jwt-auth.guard`, `completer-lien-flaix`, `public-venues.controller`).
- TypeScript backend : `tsc --noEmit`, réussi.
- ESLint des deux fichiers modifiés et de leurs tests, réussi.

Ces résultats valident compilation, règles locales et quelques chemins unitaires. Ils ne constituent pas un test mobile intégré avec access token expiré, renouvellement réussi/échoué, ouverture du lien Flaix, puis apparition réelle de la commande. Ils ne prouvent pas non plus la réponse de production de Flaix. Les modifications consultées sont encore locales/non validées au moment de cet audit; aucun changement applicatif n’a été effectué par Codex.

### Conclusion mise à jour

L’adresse identique réduit fortement la probabilité d’une simple faute d’e-mail pour cet essai. Le correctif de renouvellement à la demande est techniquement cohérent et mérite un test réel au-delà de 15 minutes, mais la cause n’est pas encore confirmée. Pour conclure, il faut faire un achat de test avec compte Google, laisser l’app inactive plus de 15 minutes avant « Commander », vérifier que le formulaire Flaix reçoit l’adresse du profil, puis confirmer l’apparition dans « Mes commandes » et le déclenchement de l’étape « prête ». En parallèle, Melogs/Ralloway doit confirmer le statut HTTP et le nombre de lignes brutes renvoyées pour la commande de Rémi.

## Complément — notification « Note ta commande » et 401 push (04/12/2026)

La nouvelle capture des Deploy Logs confirme qu’à 11:31 puis 11:33, l’envoi de « Note ta commande » pour la commande Flaix n° 1003 échoue avec **« aucun appareil inscrit »**. Le système prévoit trois essais au plus : premier nouvel essai après 2 minutes, puis après 10 minutes; après le troisième échec, il abandonne la notification push. La commande demeure toutefois not able dans l’application, selon le code de surveillance.

La capture Network Logs montre plusieurs `POST /api/v1/push-tokens` en **401** vers 11:32, puis des appels privés en 401 vers 11:33 et un `POST /api/v1/auth/refresh` réussi à 11:33:48. Cela indique que ces requêtes de jeton push n’ont pas été authentifiées à ce moment-là. Un 401 sur cette route protégée empêche l’enregistrement du téléphone. Le succès ultérieur du renouvellement montre qu’une session a pu être rétablie, mais les captures ne montrent pas que le mobile a ensuite rejoué `POST /push-tokens` avec succès pour le compte de la commande.

Le journal d’application mentionne aussi un jeton push enregistré pour un UUID, une connexion Apple réussie sous un autre UUID, puis un renouvellement de session pour un troisième UUID. Ces lignes peuvent provenir de comptes ou requêtes concurrents; les captures ne permettent pas d’établir qu’elles correspondent au compte qui a passé la commande n° 1003. Le log « aucun appareil inscrit » est donc la donnée décisive pour l’envoi : le service n’a trouvé aucun jeton relié au `userId` conservé pour ce suivi.

### Cause de code à traiter

Dans l’état du dépôt relu, `enregistrerPush()` n’est appelé en production que par `lireEtatNotifs()` et `demanderNotifs()` dans `permission-notifs.ts`, présentés par le menu Notifications du profil. Je ne trouve pas d’appel lors de la connexion réussie ni lors de la restauration de session. Ainsi, un utilisateur peut être connecté et commander sans avoir encore ouvert ce menu et relié son téléphone au backend. Le listener de rotation Expo `ecouterRenouvellementJeton()` existe, mais je ne trouve pas non plus de site de montage qui l’active. Cette absence est une faiblesse structurelle qui peut laisser le backend sans jeton ou avec un jeton obsolète; elle concorde avec le log, sans prouver à elle seule le parcours précis de Rémi.

Les tests mobiles ciblés existants passent (**2 suites, 11 tests** sur inscription/retrait du jeton et lecture d’état de permission). Ils vérifient les fonctions unitaires, mais pas le déclenchement après connexion/réhydratation, ni le rejeu de l’enregistrement après 401/renouvellement, ni l’arrivée effective de « Note ta commande » sur un appareil. Aucun changement applicatif n’a été fait par Codex.

### Vérification fonctionnelle indispensable

Après connexion du compte concerné, l’écran Profil doit afficher soit « Notifications activées », soit une erreur « téléphone non relié ». Vérifier ensuite dans les logs qu’un `POST /push-tokens` reçoit 200 pour le même compte que le suivi Flaix, puis effectuer une commande de test, marquer la remise, et attendre le délai de rappel. Pour le diagnostic des 401, inspecter uniquement si le jeton Authorization est présent/expiré et si l’app rejoue effectivement l’enregistrement après renouvellement; ne pas exporter ni partager les jetons eux-mêmes.

**Conclusion pour la notification :** elle ne « part jamais » dans le cas montré, car le backend n’a pas de destinataire enregistré pour la commande et les tentatives sont bornées. Le prochain correctif recommandé est d’inscrire ou de réinscrire automatiquement le jeton après connexion réussie et après restauration d’une session existante, tout en respectant le choix de permission du système; ensuite vérifier la rotation du jeton Expo et le rejeu après 401. Le statut visuel de l’appareil doit rester explicite pour éviter qu’un compte se croie joignable alors que son téléphone n’est pas relié.

## Vérification de l'expiration avant commande (04/12/2026)

La durée de **15 minutes est calculée depuis l'émission du jeton**, pas depuis l'ouverture de l'écran. Si l'utilisateur s'est connecté à l'instant T, une commande à T+5 ou T+10 doit utiliser un jeton encore valide. À T+15 et au-delà, le garde facultatif des routes publiques renvoie maintenant un 401 quand un Bearer expiré est présenté. La destination Flaix (`apiDestinationDeCommande`) passe par `req()` dans `apps/mobile/src/lib/api/mobile-api.ts` : ce client tente alors un renouvellement, enregistre le nouveau jeton, puis rejoue une fois la demande. Le jeton de renouvellement a une durée de 7 jours côté serveur.

La mise en veille ne change pas cette logique : si iOS suspend l'app sans requêtes réseau, aucun rafraîchissement ne peut se faire pendant la veille, mais le premier appel après reprise devrait déclencher le même renouvellement. **Cela reste une conclusion issue du code, pas un achat réellement exécuté sur appareil.** Les tests lancés ne font pas avancer une horloge jusqu'à T+5/T+10/T+15 et ne réalisent pas de paiement Flaix; ils couvrent les fonctions du garde et du renouvellement séparément.

Tests ciblés dans cet audit : **backend, 3 suites/61 tests réussis** (garde JWT facultatif, route venue, renouvellement auth); **mobile, 3 suites/21 tests réussis** (inscription push, permission, store de compte); `tsc --noEmit` mobile réussi. Ces tests ne prouvent pas que la version mobile installée sur le téléphone contient exactement le code local, ni que le serveur de production et le parcours de paiement bout en bout sont sains.

Si le jeton de renouvellement est lui aussi expiré/révoqué, ou si le réseau ne permet pas l'appel `/auth/refresh`, la demande échoue et l'app efface la session; il faudra se reconnecter. Donc le scénario normal « application restée en veille 15 minutes » devrait fonctionner si la session a moins de 7 jours et que le réseau répond. La recommandation est de valider ce scénario sur un appareil avec une commande de test avant de considérer le correctif confirmé en production.

## Réaudit du correctif notifications 1.7.122 (04/12/2026)

Commit relu : `76d82d7 fix(app): jeton push inscrit pour le bon compte, fin de la boucle iOS`. Le dépôt est propre au moment du contrôle; les corrections sont commitées dans le checkout. Aucun push réel à Expo/APNs/FCM ni test sur téléphone n'a été exécuté.

### Ce qui est amélioré

- Les appels concurrents à `enregistrerPush()` sont regroupés en une seule promesse, ce qui évite plusieurs `POST /push-tokens` simultanés depuis les appels qui se chevauchent.
- Le jeton est invalidé quand le compte change; une réponse d'inscription tardive pour l'ancien compte est retirée avant l'inscription suivante.
- `oublierPush()` vide désormais son état local avant le retrait serveur, pour éviter une récursion si le retrait reçoit un 401 et déclenche `clearAuth()`.
- Le listener, s'il est monté, ignore le jeton d'appareil identique et les demandes déclenchées par l'inscription elle-même.

### Réserve d'intégration importante

Le commit ne branche pas `enregistrerPush()` à la connexion ni à la restauration de session. Dans le code recherché, ses seuls appelants applicatifs restent `lireEtatNotifs()` et `demanderNotifs()` de `permission-notifs.ts`, utilisées dans le menu du profil. `setAuth()` appelle `changerDeComptePush()` au changement de compte, mais ne déclenche pas l'inscription derrière. Ainsi, pour un nouveau compte, le jeton ne sera associé à ce compte qu'au prochain passage par le menu Notifications du profil. Sans ce passage, le serveur peut encore journaliser « aucun appareil inscrit ».

De même, `ecouterRenouvellementJeton()` est défini, mais aucun appelant applicatif n'est présent dans `apps/mobile/src` hors des tests. La protection de rotation du jeton ne s'exécute donc pas en production tant que ce listener n'est pas monté. Le test de boucle l'installe explicitement dans le test lui-même; il valide le helper mais ne démontre ni que la boucle existait dans l'app publiée, ni que le listener est actif dans l'app actuelle.

### Tests du checkout après 1.7.122

- Tests mobiles complets : **35 suites, 286 tests passés**.
- TypeScript mobile (`tsc --noEmit`) : réussi.
- ESLint ciblé sur `push-notifications.ts`, son test, le store d'authentification et son test : réussi.

Ces tests donnent un bon signal pour les courses, les changements de compte et les erreurs simulées. Ils n'exercent pas l'inscription automatique après connexion/réhydratation, ne vérifient pas que le jeton du bon `userId` est inscrit après un changement de compte sans ouvrir Profil et ne confirment pas la réception d'un push réel.

### Verdict actualisé

Le correctif améliore la sûreté des fonctions d'inscription, de changement de compte et de déconnexion; les tests automatisés passent. **Je ne peux pas confirmer que la notification fonctionne désormais pour tous les clients.** Le lien entre changement de compte et réinscription, ainsi que le montage du listener de renouvellement, reste absent du branchement applicatif observé. Pour conclure, il faut brancher ces événements avec respect de la permission système, puis tester sur iPhone : connexion d'un compte sans ouvrir Profil, une commande et son rappel; changement de compte sur le même téléphone; enfin rotation du jeton push.
