# Message au développeur Flaix — programme de fidélité BreakEat, V2 (05/12/2026)

> ⏸️ **À NE PAS ENVOYER POUR L'INSTANT.** Rémi, le 05/12 : « pour le moment, on
> ne dépend pas de Flaix […] Flaix, on verra pour une V2 ». La V1 de Rewards se
> sert de ce que Flaix remonte déjà (état et total TTC) et ne lui demande rien
> (ADR-0021). Ce brouillon garde les demandes
> prêtes pour la V2 ; le relire avant de l'envoyer.
>
> Rédigé pour Rémi, qui l'enverra lui-même. Contexte et justification :
> [`AUDIT_PHASE_0.md`](AUDIT_PHASE_0.md), § 3.4 et § 4 ;
> [ADR-0021](../DECISIONS/ADR-0021-rewards-l-operatrice-decide.md).
> Aucun secret, aucune adresse e-mail réelle dans ce message. La clé d'API et
> le secret du webhook s'échangent hors de ce document, jamais par écrit en clair.

---

**Objet : BreakEat — fidélité des supporters : ce qu'il nous faudrait côté Flaix**

Bonjour,

Nous préparons un programme de fidélité dans BreakEat : le supporter gagne des
points (les « Éclairs ») sur ses commandes, et les échange contre un produit
offert à la buvette. Les commandes passant toutes par Flaix, voici ce dont nous
aurions besoin. Les points 1 à 3 sont la base ; le point 4 est la cible pour la
remise du produit offert.

**Un principe de notre côté : c'est toujours l'opérateur de la buvette qui
décide.** Les points ne sont crédités que lorsqu'une commande est marquée
« remise » dans Flaix Ops, et un produit offert n'est consommé que lorsque
l'opérateur le remet. Le client ne valide jamais rien lui-même.

**1. Un webhook signé, de serveur à serveur**
- Un appel vers notre serveur à chaque changement d'état d'une commande :
  payée, prête, **remise**, annulée ; et à chaque **remboursement**, total ou
  partiel (montant, lignes concernées).
- Signé (par exemple HMAC-SHA256 du corps avec un secret partagé, et un
  horodatage pour refuser les rejeux), avec **un identifiant unique par
  événement** : nous ignorons les doublons, vous pouvez donc renvoyer sans
  risque en cas d'échec.
- Aujourd'hui, nous lisons l'état commande par commande, et seulement pour les
  commandes que l'app a vues passer. Une commande qui nous échappe ne serait
  jamais créditée, et un remboursement ne nous parvient jamais.

**2. Notre identifiant client dans la commande**
- Nous ajouterions au lien de commande un identifiant BreakEat du client
  (opaque, par exemple `?bk_user=<id>`), en plus de l'e-mail que nous passons
  déjà. Pourriez-vous le conserver sur la commande et le renvoyer dans chaque
  événement du webhook ?
- Relier un client par son e-mail seul ne suffit pas : c'est ce qui manque
  aujourd'hui au Dôme de Marseille (voir le point 5).

**3. Des identifiants stables dans chaque commande**
- Identifiant du lieu et de l'événement (pas seulement leur nom).
- Identifiant de la buvette / du point de retrait (aujourd'hui, nous ne
  recevons qu'un texte).
- Pour chaque ligne : identifiant du produit, sa catégorie, quantité, prix
  unitaire, remise éventuelle, total et taux de TVA.

**4. Le produit offert dans la commande (la cible)**
L'idéal pour les buvettes : le produit offert apparaît dans une commande Flaix
comme un produit normal à 0 €, et l'opérateur le prépare et le remet dans Flaix
Ops avec le reste. Deux façons possibles, à vous de nous dire laquelle est la
plus simple chez vous :
- **a.** une API par laquelle BreakEat **ajoute un produit offert (0 €) à une
  commande**, à partir d'un bon émis par BreakEat (identifiant du bon, produit,
  buvette) ; ou BreakEat vous **transmet le bon dans le lien de commande** et
  Flaix l'applique au paiement ;
- **b.** une API par laquelle BreakEat **crée une commande à 0 €** pour le
  produit offert, au nom du client, dans la buvette choisie.

Dans les deux cas, il nous faut dans le webhook l'information « bon X utilisé
dans la commande n° Y », puis « remise ». Un même bon ne doit pouvoir servir
qu'une seule fois : si Flaix le reçoit deux fois, la seconde est refusée.
Aujourd'hui (V1), les points se calculent sur le total TTC que vous nous
remontez déjà, à la remise ; le produit offert est remis par l'opérateur, qui
scanne le QR code du client sur une page BreakEat.

**5. Rappel : les commandes du Dôme de Marseille** (si ce n'est pas déjà réglé)
`POST /api/public/clients/commandes` ne rend toujours pas les commandes passées
au Dôme, alors qu'elles existent bien (statut lisible par leur jeton). C'est le
problème que nous vous avons signalé le 05/12 ; il bloque aussi la fidélité
pour ce lieu.

Ce que nous ne demandons pas : aucun flux d'argent ne passe par BreakEat. La
contribution des buvettes au programme sera calculée chez nous, à partir des
commandes remises que vous nous transmettez.

Pouvez-vous nous dire ce qui est faisable, et dans quel ordre ? Nous pouvons
caler un appel pour le format du webhook.

Merci,
Rémi — BreakEat
