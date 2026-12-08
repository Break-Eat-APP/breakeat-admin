# VOLT CLUB — cahier des charges (08/12/2026)

> **Nom : VOLT CLUB** (Rémi, 08/12 : « un programme spécialisé pour les clubs ») — la collection de cartes et les défis d'un club, à côté des Éclairs et des blasons de VOLT.
>
> Demande de Rémi, le 08/12/2026 : « des cartes à collectionner des joueurs de
> chaque équipe, façon Pokémon ; chaque carte se débloque en fonction d'un
> défi (ex. le défi du gardien : commander 3 fois dans le match) ; chaque défi
> remporté en entier débloque 5 cartes ; on peut les revendre contre des
> bonus Éclairs ». Références montrées : écrans Winamax (jauge par niveaux,
> cartes de joueurs, statuts). **On reprend les idées, pas l'habillage** :
> ni nom, ni dessin, ni statut de Winamax.
>
> Décision : [ADR-0027](../DECISIONS/ADR-0027-volt-club.md).

## Les choix de Rémi (08/12/2026)

| Question | Choix |
|---|---|
| Cartes données par un défi | **Fixées d'avance** (pas de tirage au hasard, pas de doublon) |
| Qui crée les défis | **Chaque club, librement**, dans la console, à partir de briques |
| Les blasons | **Restent** ; les cartes s'ajoutent à côté |
| Valeur de revente | **Le club, par rareté** (0 = pas de revente) |

## Le modèle

- **La collection** : par lieu (le programme VOLT est par lieu) et par
  saison (« 2026-2027 »). Une **carte** = un joueur : photo (https, déposée
  par la console), nom, numéro (facultatif), poste (texte libre : gardien,
  ailier…), **rareté** (commune, rare, légendaire), ordre d'affichage. Une
  carte gagnée par quelqu'un ne se supprime plus : elle s'archive.
- **Un défi** : un nom (« Le défi du gardien »), de **1 à 5 missions** (Rémi,
  08/12 : « mission » devant le club et le client ; « niveau » dans le code). Une
  mission = **une brique + un seuil + les cartes qu'elle donne**.
  **Au plus 6 cartes par défi au total** (Rémi, 08/12 ; une mission seule peut
  toutes les donner). Une carte n'est donnée que par **un seul** niveau.
- **Les niveaux se font dans l'ordre** : le niveau 2 ne se gagne qu'une fois
  le 1 gagné (s'ils sont atteints ensemble, les deux tombent ensemble).
- **Les briques** (ce que les commandes Flaix permettent de mesurer) :

| Brique | Ce que le client lit |
|---|---|
| `COMMANDES_DANS_UN_MATCH` | Commande N fois pendant un même match |
| `MATCHS_AVEC_COMMANDE` | Commande à N matchs de la saison |
| `SERIE_DE_MATCHS` | Commande à N matchs d'affilée |
| `COMMANDES_AVANT_COUP_ENVOI` | Commande N fois avant le coup d'envoi |
| `COMMANDES_PENDANT_MATCH` | Commande N fois pendant le match |
| `COMMANDES_SAISON` | Commande N fois dans la saison |
| `MONTANT_DANS_UN_MATCH` | Dépense N € pendant un même match |
| `MONTANT_SAISON` | Dépense N € dans la saison |

  Impossible aujourd'hui : un produit précis (les lignes de commande ne sont
  pas gardées), le score du match.
- **Les commandes qui comptent** : celles qui rapportent des Éclairs dans ce
  lieu pour la saison (`RewardsCreditCommande` CREDITEE) — commandes Flaix
  **remises** par l'opératrice Flaix. Le match d'une commande : son
  `evenementFlaix` = `Event.flaixEventId` du lieu ; avant / pendant le match :
  `passeeLe` comparée à `Event.startAt` / `endAt`.
- **Le calcul se fait au serveur**, à la lecture de l'écran VOLT du lieu
  (comme les blasons) ; une carte gagnée l'est une fois pour toutes (unique
  client × carte), et l'écran rend les **nouvelles** cartes pour l'animation.
- **La revente** : une carte gagnée se revend contre le nombre d'Éclairs que
  le club a fixé pour sa rareté ; elle quitte l'album, ne se regagne pas, et
  les Éclairs entrent dans le portefeuille du lieu (mouvement `REVENTE_CARTE`,
  dans la même transaction ; l'API la rend `gagnee: false, revendue: true`). **La revente ne compte pas pour les blasons**
  (eux comptent les Éclairs GAGNÉS par les commandes).

## Les écrans

- **Console du club** (Rewards → « VOLT CLUB ») : la collection (ajouter
  une carte : photo, nom, numéro, poste, rareté) ; les défis (nom, niveaux :
  brique, seuil, cartes) ; la revente (Éclairs par rareté). Rappel : le club
  doit avoir les droits sur les photos de ses joueurs.
- **App, écran VOLT du lieu** : « Ma collection » (cartes gagnées en couleur,
  les autres en gris avec un cadenas, « 7 / 24 ») ; les défis avec leur jauge
  par niveau (« Niveau 2/3 », « 2 / 3 commandes ») ; une carte en grand, avec
  « Revendre contre 50 Éclairs » (confirmation) ; une animation de révélation
  à chaque carte gagnée.
- **Le dessin des cartes** : format carte à collectionner, photo plein cadre,
  nom et numéro en bas ; cadre selon la rareté (commune : argent ; rare : or ;
  légendaire : reflet irisé) ; propre à BreakEat.

## Les étapes

1. **Serveur** — **livré en 1.7.159 (08/12)** : tables (migration
   `20261208b_volt_club`, clés UUID), règles pures des briques
   (`regles-volt-club.ts`), `volt-club.service.ts`, API du club
   (`…/rewards/volt-club` : lire, cartes, défis, revente) et du client
   (`GET /rewards/venues/:venueId/volt-club` — l'album, à part de l'écran
   VOLT du lieu ; `POST /rewards/volt-club/cartes/:carteId/revendre`), tests
   unitaires et d'intégration. Compte rendu :
   `brain/taches/2026-12-08-volt-club-serveur.md`.
2. **Console du club** — **livrée en 1.7.160 (08/12)** : Configuration →
   « VOLT CLUB » (collection, défis et missions, revente) ; photo au format
   `joueur-volt` (portrait 3:4). **Depuis 1.7.163** (Rémi) : un seul module
   « VOLT CLUB · Rewards », onglets Rewards · Collection des cartes ·
   Configuration VOLT CLUB.
3. **App** — **écrite en 1.7.161 (08/12)** : « Mon VOLT » d'un lieu →
   entrée « VOLT CLUB » → album, défis (jauge de la mission en cours,
   suivantes sous cadenas), carte en grand (revente avec confirmation, ou la
   mission qui la débloque), révélation animée des cartes nouvelles (gardées
   sur le téléphone jusqu'à être montrées). **Publiée à distance le 08/12.**
   Depuis 1.7.163 : la section « Mes cartes de collection » de « Mon VOLT »
   porte l'entrée, même quand le club n'a pas encore de cartes.

## Points ouverts

- Les commandes d'essai comptent comme les autres (même limite que les Éclairs).
- Les photos des joueurs : droits à confirmer par chaque club.
