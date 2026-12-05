# ADR-0021 — Rewards V1 : Éclairs sur le total TTC remonté par Flaix, un plan par lieu, l'opératrice remet au scan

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

Trois messages de Rémi, le 05/12, fixent la V1 :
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
  où il a des points ».

## Décision
1. **Aucun développement à demander à Flaix pour la V1.** Elle se sert de ce
   que Flaix fait déjà remonter. Rien n'est envoyé à Flaix pour l'instant.
2. **Le gain** : quand l'opérateur Flaix marque une commande « remise »,
   BreakEat crédite `total TTC × barème du lieu` (arrondi inférieur) au
   portefeuille du client pour ce lieu, une seule fois par commande (clé : le
   jeton Flaix). Remise annulée dans Flaix, ou commande vue « remboursée » /
   « annulée » : écriture inverse.
3. **Un plan par lieu** (`Venue`) : nom, barème, niveaux, catalogue, buvettes.
   Le client a un portefeuille par lieu. Le plan s'affiche sur l'écran du lieu ;
   un éclair à côté de l'avatar du profil ouvre la liste des lieux où le client
   a des Éclairs.
4. **La remise d'une récompense** : l'opératrice scanne le QR code du client
   avec l'appareil photo de son téléphone (aucune application à installer) ;
   une page s'ouvre dans la console opérateur (`apps/operator`), connectée avec
   un compte rattaché à SA buvette (`OrganizationMember.supplierId`) ; elle
   touche « Remettre ». Le bon passe « utilisé » une seule fois (transaction et
   verrou), journalisé avec son nom. Aucune validation hors ligne.
5. **Aucun geste du client ne crédite des Éclairs ni ne consomme un bon.** Le
   client consulte et choisit sa récompense, rien de plus.
6. **La V2 avec Flaix** (plus tard) : webhook signé (rien de manqué,
   remboursements partiels), identifiants de produits, récompense à 0 € dans la
   commande Flaix. Brouillon dans `brain/rewards/MESSAGE_FLAIX.md`, à ne pas
   envoyer avant la V2.

## Conséquences
- Le total TTC est gardé sur le suivi de commande Flaix (nouvelle colonne) ; le
  portefeuille existant passe de « par club » à « par lieu » (il n'a jamais
  servi en production).
- Seules les commandes que BreakEat voit sont créditées. Au Dôme, l'API Flaix
  ne rend pas les commandes (BUG-2026-085) : sans correction chez Flaix, ses
  clients risquent de ne rien gagner.
- Un remboursement partiel n'est pas connu en V1 ; correction par le super admin.
- Chaque buvette participante a besoin d'un compte `OPERATOR` rattaché à elle
  et d'un téléphone avec réseau au comptoir.
- Les Éclairs d'un échange sont réservés (`HOLD`), dépensés (`REDEEM`) à la
  remise, rendus (`RELEASE`) à l'expiration ou quand l'opératrice annule.

## Écarté
- **Le client glisse « récupérer » lui-même** : refusé par Rémi.
- **L'opératrice tape le montant de chaque commande au comptoir** : proposé dans
  une version intermédiaire de l'audit, écarté — le total TTC vient de Flaix.
- **Un programme général à l'app** : le plan appartient au lieu.
- **Une application de scan dédiée** : l'appareil photo du téléphone suffit.
