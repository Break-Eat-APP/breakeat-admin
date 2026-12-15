# ADR-0028 — « Ta commande est prête, 8 min en avance » : on dit l'avance, jamais le retard

- **Date :** 15/12/2026
- **Statut :** ACCEPTÉE
- **Décidée par :** Rémi (maquette validée le 15/12 : « on va rester comme ça… mettre la buvette en avant et l'équipe, c'est bien »), instruite par l'agent
- **Liée à :** 1.7.167 ; ADR-0002 (l'opérateur Flaix dit « prête ») ; `CLAUDE.md` § 4 (créneaux de retrait)

## Contexte
Flaix annonce au client une heure de retrait. Souvent, l'opérateur va plus vite
et la commande est prête avant. Rémi : mettre en avant la solution et faire
plaisir au client par un message du type « ta commande est prête avant l'heure ».

## Options étudiées
1. Ne rien dire (avant).
2. Dire l'écart dans les deux sens (avance ET retard).
3. Dire l'avance seulement, au-delà d'un seuil, avec une heure de référence prudente.

## Décision
Option 3.
- **Notification** « Ta commande est prête, N min en avance ⚡ » — corps :
  « La buvette a été plus rapide que prévu. » puis le texte habituel (numéro,
  point de retrait). **Ticket** « Mes commandes » : « Prête à 20:37 · ~~20:45~~ »
  et la pastille verte « ⚡ N min d'avance », tant que la commande est prête.
- **Seuil 3 min** ; au-delà de 3 h, heure jugée incohérente : rien.
- **Référence = la plus tôt** entre l'heure promise à la commande
  (`retraitPrevu`, liste Flaix) et la dernière heure affichée par Flaix
  **avant** « prête » (`pickup_str`). Arrondi à la minute **inférieure** ;
  l'heure « prête » est celle où notre serveur voit le changement.
- **Jamais de mot sur le retard** ; sans heure annoncée, pas d'avance.
- Précision de `CLAUDE.md` § 4 : on n'affiche jamais un créneau **inventé
  par BreakEat** ; l'heure que **Flaix annonce lui-même** au client se montre
  (le ticket le faisait déjà depuis novembre).

## Pourquoi
Un message positif, vrai, et qui ne peut pas mentir : chaque approximation joue
contre l'avance annoncée (heure la plus tôt, arrondi en dessous, détection après
le clic). Le retard, lui, serait reproché à la buvette sans qu'elle le sache.

## Ce que ça coûte
- Le format réel des heures Flaix n'est pas documenté : une heure illisible
  donne « pas d'avance », jamais une fausse.
- Si Flaix remplace l'heure affichée par l'heure du moment à « prête », seule
  la dernière heure vue AVANT compte : une commande déjà prête à son premier
  suivi n'a pas d'avance.
- Le badge du ticket demande une mise à jour à distance de l'app.

## Ce qui la remettrait en cause
Des plaintes de clients sur une avance fausse ; un contrat Flaix qui donne une
heure « prête » officielle (on la prendrait à la place de la nôtre).

## Où elle vit dans le code
`backend/src/modules/flaix/avance-commande-flaix.ts` (règles et texte, testé),
`surveillance-commandes-flaix.service.ts` (`verifier`, `annoncer`),
`flaix.controller.ts` (`avecAvance`) ; colonnes `retrait_prevu`,
`retrait_affiche`, `prete_le`, `avance_minutes` ; app :
`apps/mobile/src/lib/etat-commande-flaix.ts` (`avanceAMontrer`) et le ticket de
`order-history.screen.tsx` (`PastilleAvance`).
