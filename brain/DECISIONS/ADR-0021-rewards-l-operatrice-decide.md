# ADR-0021 — Rewards V1 : Éclairs sur le total TTC remonté par Flaix, des paliers par lieu où l'on dépense ses Éclairs, l'opératrice remet au scan

- **Date :** 05/12/2026
- **Statut :** ACCEPTÉE — rien n'est encore construit
- **Décidée par :** Rémi, le 05/12/2026, en réponse à l'analyse de son cahier
  des charges Rewards
- **Liée à :** `brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md`,
  `brain/rewards/AUDIT_PHASE_0.md`, `brain/rewards/MESSAGE_FLAIX.md` (V2),
  ADR-0014 (Flaix encaisse), la règle 4 de CLAUDE.md (l'opérateur Flaix dit « prête »)

## Contexte
Le programme de fidélité (« Éclairs ») fait gagner des points sur les achats et
remettre un produit offert à la buvette. Toutes les commandes passent par Flaix.
BreakEat suit déjà les commandes Flaix passées depuis l'app : leur état, le
moment où l'opérateur Flaix les marque « remise », leur total TTC.

Les messages de Rémi, le 05/12, fixent la V1 :
- sur la remise : « il ne faut pas faire confiance au client et les laisser
  faire trop de choses ; il faut que ce soit l'opératrice qui ait 100 % des
  décisions » ;
- sur Flaix : « pour le moment, on ne dépend pas de Flaix […] Flaix, on verra
  pour une V2 » — compris d'abord, à tort, comme « la V1 ne lit rien de Flaix » ;
- puis, pour corriger : « lorsque le client fait une commande qui passe par
  Flaix, Flaix fait remonter l'état de commande avec un prix total de la
  commande en TTC. L'application doit se baser sur ça pour donner les éclairs.
  […] un plan rewards n'est pas généraliste à l'application, mais plutôt à un
  lieu […] on peut mettre à côté du profil un éclair […] qui affiche les clubs
  où il a des points » ;
- enfin, sur les récompenses : « il n'y a pas de remboursement, car il fait sa
  commande classique, il la paye » ; à la buvette, « il montre le QR code qui
  s'active lorsqu'il veut activer ses rewards pour un produit » ; et, pour
  choisir entre paliers et catalogue : « un chemin qui débloque à chaque total
  d'Éclairs […] un peu comme un jeu vidéo avec un chemin qui te fait arriver à
  un produit ».

## Décision
1. **Aucun développement à demander à Flaix pour la V1.** Elle se sert de ce
   que Flaix fait déjà remonter. Rien n'est envoyé à Flaix pour l'instant.
2. **Le gain** : quand l'opérateur Flaix marque une commande « remise »,
   BreakEat crédite `total TTC × barème du lieu` (arrondi inférieur) au
   portefeuille du client pour ce lieu, une seule fois par commande (clé : le
   jeton Flaix). Remise défaite dans Flaix : écriture inverse. Pas de
   remboursement en V1 : le client commande et paie normalement.
3. **Un plan par lieu** (`Venue`) : nom, barème, niveaux, catalogue, buvettes.
   Le client a un portefeuille par lieu. Le plan s'affiche sur l'écran du lieu ;
   un éclair à côté de l'avatar du profil ouvre la liste des lieux où le client
   a des Éclairs.
4. **REMPLACÉ le 06/12/2026 par le point 4 bis.** ~~Les récompenses : un chemin~~, « un peu comme un jeu vidéo » (Rémi) :
   chaque lieu dessine une suite d'étapes, chacune à un total d'Éclairs, chacune
   avec un produit offert. On avance, on ne dépense pas : le total ne fait que
   monter, franchir une étape débloque son produit. Pas de catalogue en V1.
   Au bout du chemin : un nouveau tour (Rémi) ; nouvelle saison : retour au
   début. Tout est personnalisable par le lieu (nom, étapes, seuils, produits,
   images, couleurs) : rien d'écrit en dur dans l'app (audit § 4.4).
4 bis. **Les récompenses : des paliers, on dépense ses Éclairs quand on veut**
   (Rémi, 06/12/2026, après l'étude du programme Kingdom de Burger King,
   `brain/rewards/ETUDE_ECONOMIQUE_KINGDOM.md`) : « on part sur la dépense avec
   la frise, quand il veut ». Chaque lieu fixe des **paliers** (un total
   d'Éclairs, 2 ou 3 produits au choix chacun). Dès qu'il a assez d'Éclairs pour
   un palier, le client peut prendre un de ses produits : **les Éclairs du palier
   sont dépensés** (retirés du solde) ; ou il attend pour un palier plus haut.
   À l'écran, la **frise** des paliers (éclairs franchis, cadenas pour les
   suivants, « plus que 240 Éclairs ») garde le côté jeu. Les paliers du haut
   rendent un peu plus que ceux du bas, pour récompenser l'attente. Plus de
   « nouveau tour » : après une dépense, le solde redescend. Nouvelle saison :
   les Éclairs repartent de zéro (c'est leur expiration). Tout reste
   personnalisable par le lieu.
   **Dépense et remise** : « Utiliser » MET DE CÔTÉ les Éclairs du palier pendant
   15 minutes (le solde affiché les retire, rien n'est encore débité) ; ils ne
   sont **débités que quand l'opératrice touche « Remettre »** ; refus ou
   QR code expiré → ils reviennent au solde. Le client ne débite rien seul.
5. **La remise d'une récompense** : à la buvette, le client touche « Utiliser » ;
   un QR code apparaît pour cette récompense seulement (actif 15 minutes,
   renouvelé à l'écran). L'opératrice le scanne avec l'appareil photo de son
   téléphone (aucune application à installer) ;
   une page s'ouvre dans la console opérateur (`apps/operator`), connectée avec
   un compte rattaché à SA buvette (`OrganizationMember.supplierId`) ; elle
   touche « Remettre ». Le bon passe « utilisé » une seule fois (transaction et
   verrou), journalisé avec son nom. Aucune validation hors ligne.
6. **Aucun geste du client ne crédite des Éclairs ni ne consomme un bon.**
   Activer n'est pas valider : le client montre qu'il veut sa récompense,
   l'opératrice la remet ou la refuse.
7. **La V2 avec Flaix** (plus tard) : webhook signé (rien de manqué), identifiants de produits, récompense à 0 € dans la
   commande Flaix. Brouillon dans `brain/rewards/MESSAGE_FLAIX.md`, à ne pas
   envoyer avant la V2.

## Conséquences
- Le total TTC est gardé sur le suivi de commande Flaix (nouvelle colonne) ; le
  portefeuille existant passe de « par club » à « par lieu » (il n'a jamais
  servi en production).
- Seules les commandes que BreakEat voit sont créditées. Au Dôme, l'API Flaix
  ne rend pas les commandes (BUG-2026-085) : sans correction chez Flaix, ses
  clients risquent de ne rien gagner. *(07/12 : cause trouvée — la clé
  Flaix n'avait pas accès au Dôme ni au Palais des sports ; accès ouvert
  chez Flaix.)*
- Chaque buvette participante a besoin d'un compte `OPERATOR` rattaché à elle
  et d'un téléphone avec réseau au comptoir.
- Aucune réservation ni dépense d'Éclairs : une récompense débloquée est un
  bon (une par étape, par tour, par client) ; activée, elle dure 15 minutes ;
  sans scan ou refusée, elle redevient disponible.

## Mise en œuvre — étape 1 (05/12/2026, 1.7.143)
- Construite : total TTC sur le suivi, portefeuille par client × lieu × saison,
  crédit par un balayage chaque minute (une fois par jeton, repris si la remise
  est défaite), plan réglé dans la console du club, écran du lieu, éclair.
- **Écart avec la conséquence ci-dessus** : le portefeuille de la phase 20
  (`LoyaltyAccount`) n'est PAS passé « par lieu » ; les Rewards ont leurs propres
  tables (`rewards_*`). Ce compte sert à la réservation de points avant le
  paiement Stripe : le toucher engageait un chemin de paiement pour rien.
  Compte rendu : `brain/taches/2026-12-05-rewards-etape-1-eclairs.md`.

## Écarté
- **Le chemin où l'on ne dépense jamais** (décidé le 05/12, remplacé le 06/12) :
  le premier cadeau arrivait trop tard (4ᵉ match), le bout du chemin dépassait
  une saison, et son coût dépendait des étapes dessinées par chaque club. Avec
  la dépense, chaque Éclair vaut toujours la même quantité de produit : le
  coût est prévisible (≈ 10 % au prix public, ≈ 3 % au prix coûtant).
- **Le client glisse « récupérer » lui-même** : refusé par Rémi.
- **L'opératrice tape le montant de chaque commande au comptoir** : proposé dans
  une version intermédiaire de l'audit, écarté — le total TTC vient de Flaix.
- **Un programme général à l'app** : le plan appartient au lieu.
- **Une application de scan dédiée** : l'appareil photo du téléphone suffit.
- **Un catalogue où l'on dépense ses Éclairs** (et l'hybride) : remplacé par le
  chemin ; pourra s'ajouter plus tard.

## Révision du 16/12/2026 — une remise défaite après une dépense laisse une dette (audit Codex, 1.7.172)
Une remise défaite dans Flaix reprend ses Éclairs **même déjà dépensés** :
le solde peut passer sous zéro. C'est une **dette** : les gains suivants la
compensent d'abord, et rien ne se dépense tant qu'elle court (le disponible
n'est jamais négatif). Écarté : un plancher à 0, qui rendrait gratuite une
remise faite par erreur ou défaite exprès (le produit, lui, a été remis).
Le client la voit dite en clair (« tes 200 prochains Éclairs la
compensent »), jamais comme un solde ordinaire ; « Plus que … » la compte.
Le comportement du serveur n'a pas changé : il est écrit, testé et montré.
