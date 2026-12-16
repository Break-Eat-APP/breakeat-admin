# Réponse à l'audit chirurgical VOLT / Rewards du 16/12/2026 (Codex)

- **Audit :** [`AUDIT_CHIRURGICAL_DERNIERS_DEVELOPPEMENTS_VOLT_REWARDS_2026-12-16.md`](AUDIT_CHIRURGICAL_DERNIERS_DEVELOPPEMENTS_VOLT_REWARDS_2026-12-16.md), commit audité `43af5ed`
- **Réponse :** Claude Code, 16/12/2026, à la demande de Rémi (« vérifie ce qu'il dit, corrige les bugs et fais des tests »)
- **Livré en :** 1.7.172 (BUG-2026-093)

> L'audit porte sur le commit **d'avant** le téléphone du comptoir (1.7.171,
> ADR-0030). Deux de ses constats ont changé depuis : la carte `/c` n'est plus
> en lecture seule pour un **téléphone du comptoir autorisé** (elle décompte),
> et son QR tourne toutes les 30 s.

## Constat par constat

| # | Constat de l'audit | Vérifié | Réponse |
|---|---|---|---|
| 1 | Parcours nominal cloisonné (un crédit même balayé deux fois, client et lieu séparés, opérateur d'un autre club refusé, un seul débit pour deux validations) | **Confirmé** par nos tests d'intégration (`rewards-eclairs`, `rewards-paliers`, `rewards-comptoir`) | Rien à faire |
| 2 | Une remise défaite dans Flaix **après** une dépense fait passer le solde à **−200** | **Confirmé** (reproduit en base, test ajouté) | **Règle gardée, rendue explicite** — voir ci-dessous |
| 3 | « laisser le solde négatif apparaître comme un solde ordinaire » | **Confirmé, et plus large** : la pastille du calendrier du lieu affichait « -200 » ; « Mon VOLT » affichait un 0 muet ; « Plus que … » et « encore … » oubliaient la dette ; la carte du comptoir (1.7.171) aurait affiché « -200 mis de côté » ; la revente d'une carte annonçait « Ton solde : -150 » | **Corrigé** (BUG-2026-093) |
| 4 | Une carte VOLT gagnée reste dans l'album après l'annulation de la commande source | **Confirmé** | **Règle gardée** : une carte gagnée l'est pour toujours, comme un blason (ADR-0023, ADR-0027). Test ajouté |
| 5 | Les lieux d'essai crédits des Éclairs si leur programme est ouvert | **Confirmé** | **Voulu** : c'est là qu'on essaie VOLT. Ces Éclairs restent dans le lieu d'essai, ils ne comptent dans aucun chiffre d'affaires (1.7.165–166). Ne pas valider de points réels dans ces lieux |
| 6 | Lieux d'essai reconnus par le nom, plus fragile qu'une liste d'identifiants | **Juste** | Gardé pour l'instant : les trois noms sont ceux donnés par Rémi, et aucun vrai lieu ne leur ressemble aujourd'hui. À remplacer par une liste d'identifiants si un vrai lieu prenait un nom proche ; noté dans REPRISE |

## La dette après une remise défaite (constats 2 et 3)

**Règle (existante, désormais écrite — ADR-0021, révision du 16/12)** : une
remise défaite dans Flaix reprend ses Éclairs, même déjà dépensés. Le solde
peut passer sous zéro : c'est une **dette**, que les gains suivants
compensent d'abord. Pourquoi pas un plancher à 0 : le produit a été remis ;
remettre le solde à 0 rendrait les Éclairs d'une commande qui n'a pas eu
lieu (une remise faite par erreur, ou défaite exprès, deviendrait gratuite).

**Ce qui change à l'écran** :
- serveur : `GET /rewards/venues/:id` rend `aRattraper` (la dette) ;
  « Plus que … » (`prochain.manque`) la compte ;
- app « Mon VOLT » : 0 disponible, et « Une commande a été annulée dans
  Flaix après que tu as utilisé ses Éclairs : tes 200 prochains Éclairs la
  compensent. » ; « encore … » sous chaque palier la compte ;
- calendrier du lieu et message de revente : jamais sous zéro ;
- téléphone du comptoir : « Une commande annulée dans Flaix : 200 Éclairs à
  rattraper avant de pouvoir en utiliser » ; la ligne « mis de côté » ne
  s'appuie plus que sur la récompense en cours.

Rien ne se dépense tant que la dette court (« Utiliser » et le comptoir
calculent sur le disponible, jamais négatif).

## Tests ajoutés (exécutés)

- `rewards-paliers.int-spec.ts` : 25,99 € → 259 Éclairs (deux balayages
  simultanés, un crédit) ; 200 dépensés au comptoir → 59 ; remise défaite →
  −200 ; le client lit `disponible 0`, `aRattraper 200`, « Plus que 400 » ;
  l'historique porte « Remise annulée dans Flaix » ; « Utiliser » refusé ;
  deux commandes suivantes → −50 puis 50.
- `volt-club.int-spec.ts` : une commande du niveau 1 défaite → la mission
  retombe, les 5 cartes gagnées restent.
- Intégration complète **285 / 37** ; serveur **1490 / 118** ; app **380 / 49** ;
  opérateur **36 / 3** ; typage et lint. Rendu vérifié en local (aperçu web,
  faux serveur) : capture « Mon VOLT » avec une dette de 200.

## Non fait

- Une ligne d'historique « dette » à part : l'historique montre déjà
  « Remise annulée dans Flaix −259 », et la phrase sous le solde explique.
- Rendu sur iPhone et Android.
