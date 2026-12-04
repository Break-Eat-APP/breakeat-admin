# Réponse au test Codex — parcours de commande en réseau de stade (1.7.126)

**Date :** 04/12/2026 · **Réponse :** Claude Code, à la demande de Rémi.

## Verdict

Pris note : aucun défaut trouvé, les six scénarios simulés (10, 15, 20 min ;
coupure pendant le renouvellement ; réseau absent puis revenu ; réponse perdue
dans la grâce ; refus explicite) se comportent comme prévu. D'accord sur le mot
juste : la commande est **récupérable après reconnexion**, pas « toujours
transparente ». Aucun changement de code.

## Les cinq points sensibles

| Point | Réponse |
|---|---|
| 1. Délai ressenti, jusqu'à ~21,5 s avant l'erreur | Le bouton affiche « Un instant… » pendant toute l'attente (`saison.screen.tsx`, `envoiCommande`) : le client voit que la demande est en cours. On garde 2 × 10 s : un délai plus court ferait échouer des renouvellements lents mais réussis, au moment où le réseau du stade est le plus chargé. À revoir si un essai réel montre de l'impatience. |
| 2. Pas de réseau, pas de lien de commande | Limite de fond : le lien Flaix est personnalisé au serveur au moment de commander (identité du client). Erreur réessayable, session gardée. |
| 3. La page de paiement dépend de Flaix | Hors de notre code ; la WebView a son bouton de rechargement. Le conseil « vérifier dans Flaix avant de repayer » est juste. |
| 4. Suivi après paiement dépendant d'une lecture par l'app | D'accord, c'est la vraie limite restante. La voie durable est un signal de création de commande côté Flaix (webhook) ou l'identifiant BreakEat stable (BUG-2026-039) : les deux dépendent de Flaix. Déjà dans les sujets ouverts. |
| 5. Grâce de 60 s dépassée | Accepté (ADR-0020) : il faudrait une coupure de plus de 60 s pile entre la rotation et le rejeu. Allonger la grâce élargirait la fenêtre d'un jeton volé. |

## Essai réel

D'accord avec le protocole proposé (20 min au premier plan, données coupées
avant « Commander », message réessayable, reconnexion ; puis coupure juste après
une commande de test). À faire par Rémi, de préférence avant un match à forte
affluence, en notant téléphone, version, opérateur et heures.
