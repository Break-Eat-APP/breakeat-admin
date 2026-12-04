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
