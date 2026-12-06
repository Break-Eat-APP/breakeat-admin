# ADR-0023 — VOLT : la carte membre identifie sans dépenser ; un blason par palier, gagné pour toujours

- **Date :** 06/12/2026
- **Statut :** ACCEPTÉE — serveur, console, opérateur et app 1.7.152
- **Décidée par :** Rémi (06/12/2026 : nom « Programme VOLT », carte « en tête des Rewards du lieu », scan « elle voit le client », blasons « en atteignant le palier », déposés par le club « de la même façon que les produits »), sur proposition de l'agent
- **Liée à :** ADR-0021 (Rewards, l'opératrice décide), ADR-0022 (avatars)

## Contexte
Rémi veut une carte membre « comme Burger King » (QR code et code lisible),
des blasons à chaque palier, et un nom pour le programme. La dépense existe
déjà (1.7.145) : « Utiliser » met de côté, l'opératrice remet en scannant un
QR code tournant qui ne vaut que 2 minutes.

## Décision
1. **Le programme s'appelle VOLT** dans l'app (écran « Mon VOLT », page
   « VOLT, comment ça marche »). Les Éclairs gardent leur nom.
2. **La carte VOLT** : un code de 9 caractères par client (alphabet sans
   0/O/1/I/L, affiché « JCW DZU T4N », ≈ 2,6 × 10¹³ combinaisons), créé à la
   première lecture (`users.code_membre`, unique), et un QR code vers
   `OPERATOR_WEB_URL/c?code=…`.
3. **La carte ne fait QUE identifier.** L'opératrice qui la scanne voit le
   prénom, le solde, la récompense en cours et ce que le client peut prendre,
   **dans les lieux de SES clubs seulement** (super admin : tous). Elle ne
   peut rien débiter : une carte se photographie et se prête ; la dépense
   reste « Utiliser » + QR tournant (ADR-0021).
4. **Un blason par palier**, image déposée par le club dans la console
   (comme une image de produit, https, facultative ; sans image, un fanion à
   la couleur du palier).
5. **Gagné en atteignant le palier avec les Éclairs GAGNÉS dans la saison**
   (crédits `CREDITEE`), pas avec le solde : dépenser ne fait pas perdre un
   blason, et un client qui dépense tôt les gagne quand même.
6. **Gardé pour toujours** (`rewards_blasons`, unique client × lieu × seuil),
   avec une copie du nom, de la couleur et de l'image : la console remplace
   tous les paliers à chaque enregistrement (nouveaux identifiants), le
   blason doit survivre. Tant que le seuil existe, l'image et le nom actuels
   du palier sont montrés.
7. Le calcul se fait **au serveur**, à la lecture de l'écran du lieu
   (`GET /rewards/venues/:id`) : rien dans l'app ne suffit à gagner un blason.

## Conséquences
- Un code de carte se libère à la suppression du compte (mis à `null`).
- Un palier supprimé après coup : le blason gagné reste, avec sa copie.
- Pas encore d'animation à l'obtention d'un blason (`nouveau` est rendu par
  le serveur pour la suivante) ; Apple et Google Wallet suivront la carte
  (Pass Type ID Apple et compte émetteur Google à fournir par Rémi).
- La page opératrice `/c` est en lecture seule : aucune route d'écriture.
