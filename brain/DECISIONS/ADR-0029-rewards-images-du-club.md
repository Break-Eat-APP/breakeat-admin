# ADR-0029 — Rewards : les blasons sur la frise, les images du club sur la collection et les défis

- **Date :** 15/12/2026
- **Statut :** ACCEPTÉE
- **Décidée par :** Rémi (demande du 15/12, captures de l'app et de la console validées par « Oui, code-la »), instruite par l'agent
- **Liée à :** 1.7.168 ; ADR-0027 (VOLT CLUB) ; ADR-0023 (VOLT : carte et blasons) ; ADR-0019 (dépôt d'images)

## Contexte
Rémi, le 15/12, sur « Mon VOLT » et VOLT CLUB :
- « Mes blasons » : « à quoi servent-ils concrètement si on ne peut pas les
  utiliser ? Pourquoi afficher cette section puisqu'ils vont venir s'afficher
  sur la barre d'étape de points qui débloque les blasons » ;
- la carte de collection : « que le club puisse personnaliser le fond au lieu
  de mettre un background noir » ; le même fond sur le résumé (nombre de cartes) ;
- les défis « comme Winamax » : un bloc arrondi à l'image choisie par le club,
  les blocs les uns après les autres, un toucher pour voir les missions ;
- l'éclair des paliers de « Tes récompenses » en jaune « comme partout » ;
- sur le calendrier du lieu, plus de carré blanc derrière l'éclair et le nombre.

## Options étudiées
1. Garder « Mes blasons » en plus de la frise (doublon, rien à en faire).
2. Blasons sur la frise seulement — **retenu**.
3. Images : un nouvel usage d'image par emplacement, ou réutiliser le dépôt
   « photo du lieu » (paysage, 1 600 px, recadrée en largeur) — **réutilisé** :
   les blocs sont en largeur, l'app couvre (`cover`), aucune nouvelle règle de
   taille côté serveur.
4. Défis ouverts dans une page à part, ou dépliés sous leur image — **dépliés**
   (pas de fenêtre au-dessus d'une autre : la carte en grand s'ouvre déjà en
   fenêtre depuis une mission). À revoir sur la capture Winamax de Rémi.

## Décision
- La section « Mes blasons » disparaît ; chaque cran de la frise porte son
  blason (gagné : en couleur, pour toujours ; à gagner : pointillés et cadenas).
  Rien ne change dans le calcul des blasons.
- `RewardsProgramme.fondCollectionUrl` (par lieu) : l'image derrière
  « VOLT CLUB » — entrée de « Mon VOLT » et en-tête de l'écran VOLT CLUB —
  sous un voile sombre ; absente : fond noir. Route `PUT …/rewards/volt-club/fond`.
- `VoltDefi.imageUrl` : l'image du bloc du défi, envoyée avec la liste des défis
  (`PUT …/volt-club/defis`) ; absente : dégradé orange et éclair.
- Adresses **https seulement** (DTO, règle serveur, console). Droits : ceux de
  la console VOLT CLUB (`lieuDuClub`, l'organisation relue avec le lieu).
- L'éclair est jaune partout dans Rewards ; la pastille des Éclairs du
  calendrier n'a plus de fond (chiffres blancs, éclair jaune, décalée de l'intitulé).

## Conséquences
- Une migration additive (deux colonnes `TEXT` nullables, aucune clé).
- Les anciennes versions de l'app ignorent les deux champs (fond noir, défis
  comme avant) ; la nouvelle mise en page demande une mise à jour à distance.
- Pas de nouvel usage d'image : si un club veut un format plus étroit (bandeau),
  il faudra un usage dédié.
