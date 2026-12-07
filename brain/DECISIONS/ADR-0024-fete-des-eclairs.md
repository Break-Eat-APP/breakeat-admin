# ADR-0024 — La fête des Éclairs : dessinée dans l'app, déclenchée par une hausse du solde

- **Date :** 07/12/2026
- **Statut :** ACCEPTÉE — app 1.7.153
- **Décidée par :** Rémi (« Recrée-la dans l'app », 07/12/2026), sur proposition de l'agent
- **Liée à :** ADR-0021 (Rewards), ADR-0023 (VOLT)

## Contexte
Rémi veut une animation « à chaque fois que le client fait un achat et gagne
des Éclairs », et a déposé une vidéo d'exemple (Kling, 5 s, 720 × 1280). Les
Éclairs sont crédités par le serveur à la minute où l'opérateur Flaix marque
la commande « remise » : l'app ne l'apprend pas sur le moment.

## Décision
1. **Pas de vidéo dans l'app.** Celle de Rémi porte un faux écran de
   téléphone, le filigrane Kling, un « +8 » figé et un fond noir ; la lire
   demanderait `expo-video` (module natif → build 1.1.7, revues des stores).
   L'animation est **redessinée** d'après elle (`components/fete-eclairs.tsx`) :
   vrai nombre, fond transparent, mise à jour à distance suffisante.
2. **Un gain = une hausse du solde d'un lieu** depuis la dernière lecture que
   l'app a montrée au client (mémoire par compte sur le téléphone,
   `lib/gains-eclairs.ts`). Rien à la toute première lecture (pas de fête de
   l'historique) ; une baisse est notée sans fête ; chaque gain une seule fois.
3. **Relecture de `GET /rewards/me`** au lancement, au retour au premier plan
   et **chaque minute tant que l'app est ouverte** ; arrêtée en arrière-plan.
   Jamais par-dessus une commande, un paiement ou une récompense.
4. « Réduire les animations » : tout s'affiche d'un coup ; le gain est annoncé
   au lecteur d'écran.

## Conséquences
- Aucun changement du serveur ni du modèle.
- Un gain et une dépense dans la même minute peuvent s'annuler (solde
  inchangé ou en baisse) : pas de fête. Accepté.
- Charge : une requête légère par minute et par app ouverte. Si le nombre de
  clients grimpe, la suite est un signal temps réel « Éclairs crédités »
  (file `RealtimeOutbox`) à la place de la relecture.
- Sur un nouveau téléphone, ou après réinstallation, le premier gain suivant
  est fêté normalement (la première lecture mémorise seulement).
