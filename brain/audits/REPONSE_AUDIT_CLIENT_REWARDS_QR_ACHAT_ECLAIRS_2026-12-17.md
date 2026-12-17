# Réponse à l'audit du parcours client VOLT du 17/12/2026 (Codex)

- **Audit :** [`AUDIT_CLIENT_REWARDS_QR_ACHAT_ECLAIRS_2026-12-17.md`](AUDIT_CLIENT_REWARDS_QR_ACHAT_ECLAIRS_2026-12-17.md), commit audité `a186e8e` (1.7.171 et 1.7.172, publiées à distance le 17/12)
- **Réponse :** Claude Code, 17/12/2026, à la demande de Rémi (« dis-moi ce qu'il en pense et corrige s'il y a des bugs »)
- **Livré en :** rien — aucun bug signalé, aucun trouvé en vérifiant

## Ce que dit l'audit

Codex a rejoué, sur une base jetable, le parcours complet d'un client :
deux commandes Flaix remises (+259, +200), deux produits à 200 Éclairs remis
au comptoir par un téléphone autorisé (−200, −200), solde final 59. Quatre
mouvements exactement, un crédit par commande, un double toucher ne décompte
qu'une fois, le lieu voisin reste à part. Son verdict : **le calcul et le
débit des Éclairs sont cohérents**.

## Constat par constat

| # | Ce que l'audit affirme | Vérifié dans le code | Réponse |
|---|---|---|---|
| 1 | Éclairs cloisonnés par client + lieu + saison ; un crédit par commande ; scan rejoué sans second débit | Confirmé (tests `rewards-eclairs`, `rewards-paliers`, `rewards-comptoir`) | Rien à faire |
| 2 | Gain = `floor(centimes × taux / 100)` sur le total TTC Flaix | Confirmé : `regles-rewards.ts:18` | Voulu (ADR-0021) |
| 3 | Seules les commandes remises depuis moins de 14 jours, avec un total connu, sont créditées | Confirmé : `FENETRE_REMISE_MS`, `rewards.service.ts:11` | Voulu. Une commande dont Flaix ne donne le total qu'après 14 jours ne rapporterait rien — jamais vu, à surveiller |
| 4 | Le crédit est balayé toutes les minutes : léger délai après la remise | Confirmé : `@Interval(60_000)` | Voulu. Le client ne voit pas ses Éclairs à la seconde de la remise |
| 5 | Le QR de la carte vaut 5 min au plus pour décompter | Confirmé : `FENETRES_DEBIT_CARTE = 10` fenêtres de 30 s | Voulu (ADR-0030) : au-delà, rescanner |
| 6 | Une remise défaite après une dépense laisse une dette, compensée par les gains suivants | Confirmé, testé | Voulu (1.7.172, ADR-0021 révisée) |
| 7 | Le jeton du téléphone du comptoir reste dans le navigateur jusqu'au retrait dans la console | Confirmé : `localStorage`, `comptoir-client.ts` | Voulu (ADR-0030). **Procédure à donner aux buvettes** : téléphone perdu ou prêté → le club le retire dans la console (VOLT CLUB · Rewards → « Les téléphones du comptoir ») |

## Ce qui reste à faire (hors code)

L'audit le dit comme nous : aucun test ne remplace **un essai supervisé dans
un vrai lieu** — une commande de test remise dans Flaix, le délai de crédit
mesuré, un produit remis par un téléphone autorisé, le solde vérifié dans
l'app du client, sur iPhone et sur Android. C'est déjà le « À faire » de la
1.7.171 dans `REPRISE.md`.

## Tests

Aucun code changé, donc rien relancé pour cette réponse. Les suites citées
par l'audit (intégration Rewards / paliers / comptoir / VOLT CLUB, typage du
serveur, opérateur 36 / 3) étaient vertes à la livraison de la 1.7.172
(intégration 285 / 37).
