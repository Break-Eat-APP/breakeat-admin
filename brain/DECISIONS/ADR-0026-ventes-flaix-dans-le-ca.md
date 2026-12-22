# ADR-0026 — Les ventes Flaix comptent dans le chiffre d'affaires et les commandes du back-office

- **Date :** 08/12/2026
- **Statut :** ACCEPTÉE, CORRIGÉE le 08/12 (1.7.158), RÉVISÉE le 14/12 (1.7.164) — les commandes Flaix remises comptent depuis le 01/12/2026, au back-office ET dans les écrans du club
- **Décidée par :** Rémi (08/12/2026 : « ce sont la même société, pas de différence de CA, donc je veux que mes commandes et CA augmentent lorsque Flaix fait remonter des commandes »)
- **Liée à :** ADR-0017 (les lieux publics encaissent par Flaix), ADR-0021 (le total TTC Flaix, base des Éclairs)

## Contexte
Le tableau de bord du back-office (« Vue d'ensemble ») ne comptait que les
commandes payées par BreakEat (`Order`, Stripe, payé et non annulé) et les
ventes de l'ancienne plateforme (variables `HISTORIQUE_*`). Depuis ADR-0017,
tous les lieux publics encaissent par Flaix : une commande Flaix n'a pas
d'`Order`, et le CA ne bougeait plus. L'agent avait proposé de montrer les
ventes Flaix à part, au motif que Flaix encaisse ; Rémi a répondu que
BreakEat et Flaix sont la même société.

## Décision
1. **Le CA TTC, le CA HT et le nombre de commandes du back-office
   comprennent les commandes Flaix** suivies par BreakEat
   (`suivis_commandes_flaix`), sauf celles annulées, remboursées, échouées ou
   expirées (`ETATS_FLAIX_SANS_VENTE`).
2. **Le TTC** est celui que Flaix rend (`total.ttc`), gardé depuis le 05/12.
   **Le HT** est déduit des lignes Flaix, **taux par taux**
   (`centimesHtDepuisLignes`), gardé dans `total_ht_centimes` (migration
   `20261208_suivi_flaix_total_ht`). Une ligne sans taux de TVA lisible : pas
   de HT pour la commande — jamais un taux deviné. Son TTC compte quand même.
3. Le tableau **dit la part Flaix** sous chaque chiffre (« dont Flaix … »),
   et le nombre de commandes Flaix sans TVA détaillée.
4. Le panier moyen ne divise que par les commandes dont le montant est connu.
5. La ventilation par taux de TVA reste celle des commandes BreakEat.

## Correction du 08/12 (1.7.158)
Rémi, une heure après la mise en ligne : les commandes suivies comprenaient
des commandes **fictives** (essais, le Mans) — « tu aurais dû attendre que je
te donne les résultats officiels ». Désormais :
1. **Sans `VENTES_FLAIX_DEPUIS` (Railway), aucune commande Flaix ne compte** :
   le tableau revient aux chiffres d'avant le 08/12.
2. Rémi donne le **chiffre officiel Flaix** (CA TTC, CA HT, commandes) arrêté à
   une date : `HISTORIQUE_FLAIX_CA_TTC_CENTIMES`, `HISTORIQUE_FLAIX_CA_HT_CENTIMES`, `HISTORIQUE_FLAIX_COMMANDES`, `VENTES_FLAIX_DEPUIS`. Le chiffre officiel s'ajoute ; les commandes suivies
   ne comptent qu'à partir de la date (celles d'avant sont dans le chiffre
   officiel — pas de doublon).
3. Le panier moyen se recalcule (CA ÷ commandes au montant connu) : on ne le
   saisit pas.
Leçon : une règle de CA ne se met pas en ligne sur des données qu'on n'a pas
fait valider — demander d'abord s'il y a des commandes d'essai.

## Révision du 14/12 (1.7.164)
Rémi voyait « tout à 0 » dans « Mes clients » et le tableau de bord de ses
clubs Flaix (Dôme de Marseille, Arena d'Aix, Spartiates). Ses réponses :
1. Les commandes Flaix comptent **à partir du 01/12/2026** — les essais
   d'avant restent de côté.
2. **Remises seulement** (`remiseLe` posé, état ni annulé ni remboursé) : la
   vente réellement servie, comme pour les Éclairs.
3. **Une seule date** : la même règle vaut pour le CA du back-office.
`VENTES_FLAIX_DEPUIS`, si elle est posée, remplace le 01/12 (le jour d'un
chiffre officiel Flaix, pour ne rien compter deux fois).
4. **Les lieux d'essai ne comptent jamais** (1.7.165) : Stade Marie-Marvingt,
   Le Mans FC, Stade Marcel-Michelin — Rémi y a passé une cinquantaine de
   commandes de test depuis plusieurs comptes. Reconnus par leur nom
   (`LIEUX_D_ESSAI`) ; une commande est écartée si son match, son lieu Flaix
   ou son lieu BreakEat en est un.
   Depuis la 1.7.166, les commandes BreakEat (`Order`) de ces lieux sont aussi
   écartées (`perimetreCa`, `common/helpers/lieux-d-essai.ts`).
La règle vit à un seul endroit : `backend/src/modules/flaix/ventes-flaix.ts`
(`debutVentesFlaix`, `perimetreVentesFlaix`, `ventesFlaixDuClub` qui rattache
chaque commande à son club par le match importé, sinon par le lieu Flaix).
Dans les statistiques du club, les ventes Flaix sont un bloc **à part** : la
comptabilité du club reste ce que BreakEat a encaissé ; le tableau de bord et
la page d'un match additionnent.

## Conséquences
- **Depuis la 1.7.182 (22/12)**, la page Comptabilité le dit quand le club a des
  ventes Flaix (nombre, montant TTC, lien vers le tableau de bord) ; les avis
  Flaix se rangent par la même règle que les ventes.
- **Seules les commandes Flaix passées depuis l'app BreakEat** (client
  connecté, vues par le suivi) comptent, pas tout ce que vend un lieu chez
  Flaix. Un suivi d'avant le 05/12 n'a pas de total tant que la liste Flaix
  du client n'est pas relue.
- ~~Les statistiques de la console du club ne comptent que les commandes
  BreakEat.~~ Fait le 14/12 (1.7.164), voir la révision ci-dessus.
- Retour arrière : retirer l'agrégat `suiviCommandeFlaix` de
  `BackofficeService.getGlobalKpis` ; la colonne peut rester.
