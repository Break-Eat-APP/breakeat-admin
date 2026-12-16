# ADR-0027 — VOLT CLUB : des cartes de joueurs, gagnées par des défis que le club compose

- **Date :** 08/12/2026
- **Statut :** ACCEPTÉE — serveur livré en 1.7.159, console en 1.7.160, app en 1.7.161 (08/12/2026, publiée à distance le 08/12) ; console regroupée avec Rewards en un module à onglets et section « Mes cartes de collection » dans l'app en 1.7.163 ; limites revues par Rémi le 08/12 (5 missions, 6 cartes) ; cahier `brain/rewards/VOLT_CLUB.md`
- **Décidée par :** Rémi (08/12/2026 : cartes fixées, défis libres par club, blasons gardés, revente fixée par le club par rareté), sur proposition de l'agent
- **Liée à :** ADR-0021 (Rewards, l'opératrice décide), ADR-0023 (VOLT, blasons)

## Contexte
Rémi veut des cartes à collectionner des joueurs de chaque équipe, gagnées
en relevant des défis liés aux commandes (« commander 3 fois dans le
match »), revendables contre des Éclairs. Il a montré des écrans Winamax
comme référence : on en reprend les idées, pas l'habillage.

## Décision
1. **Une collection par lieu et par saison**, créée par le club : une carte
   par joueur (photo, nom, numéro, poste, rareté commune / rare / légendaire).
2. **Pas de hasard** : chaque niveau d'un défi donne des cartes connues
   d'avance. Pas de paquet surprise, pas de doublon — et pas de mécanique de
   loterie (achat + hasard + gain convertible en produits).
3. **Le club compose ses défis** (1 à 5 missions, faites dans l'ordre — 1 à 3
   niveaux au départ, porté à 5 par Rémi le 08/12) à partir
   de briques que BreakEat sait mesurer sur les commandes Flaix remises du
   lieu (nombre de commandes dans un match, matchs, série, avant / pendant le
   match, saison, montants). Au plus 6 cartes par défi (5 au départ, 6 par Rémi le 08/12) ; une carte n'est
   donnée que par un niveau.
4. **Le calcul est fait au serveur**, sur les commandes qui créditent des
   Éclairs (CREDITEE) ; rien dans l'app ne suffit à gagner une carte.
5. **La revente** : contre les Éclairs que le club fixe par rareté (0 = pas
   de revente) ; la carte quitte l'album et ne se regagne pas ; les Éclairs
   entrent dans le portefeuille du lieu (mouvement `REVENTE_CARTE`, même
   transaction). La revente ne compte pas pour les blasons.
6. **Les blasons restent** (paliers d'Éclairs) ; les cartes s'ajoutent.

## Conséquences
- Les Éclairs de revente sont un coût pour le club (ils se dépensent en
  produits offerts) : le club en fixe la valeur, et peut la mettre à 0.
- Les briques sont limitées à ce que Flaix donne : pas de produit précis
  (lignes non gardées), pas de score.
- Une carte gagnée ne se supprime plus (archivée) ; le club doit avoir les
  droits sur les photos.
- Les commandes d'essai comptent comme pour les Éclairs.

## Précision du 16/12/2026 — une carte gagnée le reste (audit Codex, 1.7.172)
Une commande défaite dans Flaix après coup fait retomber la mission (elle ne
compte plus), mais **une carte déjà gagnée reste dans l'album**, comme un
blason (ADR-0023) : on ne reprend rien de la collection. Testé
(`volt-club.int-spec.ts`).
