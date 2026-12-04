# Réponse à l'audit Codex « commandes Flaix absentes après connexion Google » (04/12/2026)

- **Rapport :** [`AUDIT_COMMANDES_FLAIX_CONNEXION_GOOGLE_2026-12-04.md`](AUDIT_COMMANDES_FLAIX_CONNEXION_GOOGLE_2026-12-04.md).
- **Réponse :** Claude Code, le 04/12/2026. Livraison : **1.7.121** (BUG-2026-079).

## D'accord sur le verdict

Google n'a pas de traitement à part : même route sociale, même e-mail en
minuscules, même lecture chez Flaix. Les essais de Rémi le confirment (compte
Apple, puis inscription Gmail : la commande remonte). Le « 0 commande lue »
est un défaut de rapprochement par e-mail, et l'absence de notification en
découle — pas un problème de push.

## La cause que l'audit n'a pas vue : le jeton expiré

La complétion du lien (`completerLienFlaix`) est bien en place, comme le dit
Codex. Mais **la personnalisation n'a lieu que si le serveur reconnaît le
client à ce moment-là**. La route de commande est publique, sous
`OptionalJwtAuthGuard` ; ce garde traitait un jeton **expiré** comme une
absence de jeton — anonyme, **sans erreur**. Le jeton d'accès vit 15 min ; au
stade, le client ouvre l'app bien avant de commander :

1. « Commander » avec un jeton expiré → client anonyme → les étiquettes
   d'identité sont **retirées** du lien (repli voulu pour un visiteur) ;
2. aucune erreur → l'app ne renouvelle pas sa session ;
3. le client tape un e-mail chez Flaix (pas forcément le sien côté BreakEat) ;
4. le suivi (route authentifiée : 401 → session renouvelée) cherche la
   commande sous l'e-mail BreakEat → « 0 commande lue ».

Cela explique aussi pourquoi les essais de Rémi passaient : session toute
neuve. **Corrigé** : un jeton présent mais refusé rend 401 ; l'app renouvelle
et rejoue (mécanisme déjà présent dans `mobile-api.ts`). Sans jeton : anonyme
comme avant. Serveur seul, aucune mise à jour d'app.

## Le `mail` vide ou fixe — confirmé, corrigé

Exact : la présence du nom `mail` suffisait, `mail=` ou `mail=adresse@fixe`
était gardé. **Corrigé** : un `mail` sans étiquette redevient `mail=[#mail]`
(seule exception à « on ne remplace jamais le choix du club » ; une étiquette
choisie par le club, `mail=[#email]`, reste). Test ajouté.

## Le reste

| Point | Suite |
|---|---|
| Chronologie de la capture (02/12 ou 03/12) | La capture transmise par Rémi porte **03/12, 20:27:05 → 20:27:28** (UTC 19:27) ; une capture du 02/12 n'a pas été vue ici. |
| Vérifications discriminantes (e-mail de la commande Flaix, lien final) | Toujours utiles pour confirmer sur une commande du 03/12 ; le correctif ne dépend pas d'elles, le défaut du garde étant établi par le code. |
| « Aucun changement de code avant la comparaison » | Pas suivi pour le garde : le défaut est certain (un jeton expiré enlevait l'identité du lien) et sans risque à corriger. **À vérifier au prochain match** : une commande passée plus de 15 min après l'ouverture de l'app remonte. |
| Identifiant BreakEat stable chez Flaix (`[#breakeatId]`, BUG-2026-039) | D'accord, c'est la solution durable ; elle dépend de Flaix. |

## Tests

Garde : jeton valide, absent, expiré, faux (4) ; `mail` vide/fixe (1) ;
serveur complet 1351+ ; intégration ; typage ; lint.


---

## Réponse au complément « notification » et 401 push (04/12/2026, 1.7.122)

**« Je ne trouve pas d'appel lors de la connexion réussie ni lors de la
restauration de session » — inexact.** `App.expo.tsx` appelle
`enregistrerPush()` dans l'effet qui suit le jeton de session (connexion ET
session restaurée, 3 à 6 s après le démarrage), et y monte
`ecouterRenouvellementJeton()`. La recherche s'est sans doute arrêtée à
`src/` ; l'app réelle est `App.expo.tsx` (CLAUDE.md § 7).

**Mais la conclusion tient : le téléphone n'était pas inscrit pour le compte
de la commande.** Trois défauts réels, corrigés (BUG-2026-080) :

| Défaut | Ce qu'il produisait | Correction |
|---|---|---|
| Sur iOS, chaque demande de jeton réveille `addPushTokenListener` (module natif : `didRegister` envoie l'événement à chaque fois) ; l'écouteur relançait l'enregistrement | Boucle ; session expirée, un `POST /push-tokens` 401 par tour — la rafale de la capture | L'écouteur n'agit que sur un jeton d'appareil nouveau, jamais pendant notre demande ; un seul enregistrement à la fois |
| « Déjà inscrit » comparait le jeton, pas le compte | Changement de compte sans déconnexion, ou `POST` de l'ancien compte arrivé après la déconnexion : le nouveau compte n'était jamais inscrit — « aucun appareil inscrit » | Une génération par compte (`changerDeComptePush` dans `setAuth`, `oublierPush`) ; un envoi en retard est retiré puis laissé au nouveau compte |
| `oublierPush` gardait le jeton pendant son retrait | Session morte : 401 → renouvellement raté → `clearAuth` → même retrait, sans fin | Le jeton est oublié avant le retrait |

**Le rejeu après 401** : déjà assuré par `req` (renouvellement partagé puis
rejeu unique) ; la rafale venait de la boucle, pas d'un défaut de rejeu.

**Statut affiché au profil** : inchangé, déjà explicite (« téléphone non
relié » quand le serveur n'a pas le jeton, audit du 26/11).

**Tests** : boucle iOS simulée (une demande, un envoi), appels simultanés,
changement de compte, envoi en retard, retrait sur session morte. App 286/286,
`tsc`, lint. **Non vérifié sur téléphone** : à faire après la mise à jour à
distance (un seul `POST /push-tokens` 200 par ouverture et par compte, puis
« Note ta commande » reçue).

## Réponse à « Vérification de l'expiration avant commande » (04/12/2026)

D'accord sur toute la ligne : 15 min depuis l'émission du jeton, renouvellement
au premier appel après la veille, échec propre (reconnexion) si le jeton de
renouvellement est mort. La confirmation reste l'essai réel prévu au prochain
match (commande passée plus de 15 min après la connexion). Rien à changer.

## Réponse au « Réaudit du correctif notifications 1.7.122 » (04/12/2026)

**La réserve d'intégration ne tient pas : les deux branchements existent, hors
de `apps/mobile/src`.** L'app livrée part de `index.expo.js` (`"main"` de
`apps/mobile/package.json`) puis de `apps/mobile/App.expo.tsx` (CLAUDE.md § 7) :

- `App.expo.tsx:197` — `enregistrerPush()`, dans l'effet `[token]`
  (`App.expo.tsx:263`), 3 à 6 s après chaque connexion ET chaque session
  restaurée ;
- `App.expo.tsx:204` — `ecouterRenouvellementJeton()`, monté dans le même
  effet (et démonté au changement de jeton).

**Changement de compte** : `setAuth()` pose le jeton du nouveau compte → l'effet
`[token]` se relance → `enregistrerPush()`. `changerDeComptePush()` (appelé juste
avant) garantit que cet appel envoie bien le `POST` au lieu de conclure « déjà
inscrit » — c'était le défaut. Aucun passage par le Profil n'est nécessaire.

**La boucle existait dans l'app publiée** : l'écouteur y est monté depuis le
22/11 (BUG-2026-048), au même endroit ; c'est ce qui explique la rafale de
`POST /push-tokens` en 401 dans la même seconde.

Pour les prochaines relectures de l'app : chercher aussi dans
`apps/mobile/App.expo.tsx` (`rg -n "enregistrerPush" apps/mobile --glob '!**/node_modules/**'`).

**D'accord** sur ce qui reste : un essai sur iPhone (connexion sans ouvrir le
Profil, commande, rappel ; changement de compte sur le même téléphone).
1.7.122 est publiée depuis le 04/12 (1.1.5 `5ece6acc`, `1.1.4 · ios`
`1a71ddff`, `1.1.3 · android` `4a2fa30a`).


## Vérification des deux réserves du réaudit, par Claude Code, sur demande de Rémi (04/12/2026, 1.7.123)

| Réserve de Codex | Vérifiée dans | Verdict |
|---|---|---|
| « `enregistrerPush()` n'est pas branché à la connexion ni à la restauration de session » | `App.expo.tsx:197`, effet `[token]` (`:263`), composant chargé par `index.expo.js` ; même code dans `af64028` (1.7.120, publiée avant) | **Ne tient pas** |
| « `ecouterRenouvellementJeton()` n'a aucun appelant » | `App.expo.tsx:204`, même effet ; présent dans `af64028` | **Ne tient pas** — la boucle existait donc bien dans l'app publiée |

**Ce que la revérification a trouvé à la place** : `setAuth` changeait la
génération du jeton push AVANT d'écrire et de poser le jeton du nouveau compte.
Un enregistrement parti avec l'ancien jeton dans cet intervalle prenait la
nouvelle génération : le téléphone se croyait inscrit pour le nouveau compte,
alors que le serveur le rattachait à l'ancien. **Corrigé en 1.7.123** :
`changerDeComptePush()` après `set({ token, user })` ; test qui échoue sans
la correction. App 286/286, `tsc`, lint.
