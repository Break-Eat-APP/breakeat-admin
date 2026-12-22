# Décisions d'architecture et de produit (ADR)

> Une décision prise ici n'est pas défaite par hasard. Chaque fiche dit ce qui
> a été tranché, **pourquoi**, ce que ça coûte, et ce qui la remettrait en
> cause. Ouvert le 11/11/2026 (gouvernance, étape 2) ; les fiches 0001 à 0008
> sont écrites **après coup**, à partir de décisions déjà en vigueur dans le
> code et dans `REPRISE.md`.

## Quand écrire une fiche

- Un choix qui engage l'architecture, un contrat avec Flaix, un format de
  données, ou une règle métier que quelqu'un pourrait « corriger » de bonne
  foi.
- **Pas** pour un détail d'implémentation : le CHANGELOG suffit.

Copier [`ADR-0000-modele.md`](ADR-0000-modele.md), numéroter à la suite,
ne jamais réutiliser un numéro. Une décision remplacée passe en
`REMPLACÉE par ADR-NNNN` : on ne l'efface pas.

## Index

| N° | Décision | Date | Statut |
|---|---|---|---|
| [0001](ADR-0001-flaix-encaisse-breakeat-vitrine.md) | Flaix encaisse et pilote ; BreakEat est la vitrine | 09/10/2026 | ACCEPTÉE |
| [0002](ADR-0002-operateur-flaix-dit-prete.md) | Pour une commande Flaix, l'opérateur Flaix dit « prête », à la main | 11/11/2026 | ACCEPTÉE |
| [0003](ADR-0003-lien-de-commande-par-evenement.md) | Un lien de commande Flaix par événement, choisi par la date | 10/2026 | ACCEPTÉE |
| [0004](ADR-0004-promesse-dans-la-transaction.md) | Ce qui doit partir après un changement d'état est promis dans la transaction | 27/10/2026 | ACCEPTÉE |
| [0005](ADR-0005-runtime-version-version-de-l-app.md) | Mises à jour à distance : `runtimeVersion` = version de l'app | 11/2026 | ACCEPTÉE |
| [0006](ADR-0006-programmation-dans-le-tableau-de-bord-du-lieu.md) | Le super admin crée les lieux ; toute la programmation se fait dans le tableau de bord du lieu | 10/11/2026 | ACCEPTÉE |
| [0007](ADR-0007-icone-ios-icon-composer.md) | L'icône iOS est au format Icon Composer | 11/11/2026 | ACCEPTÉE |
| [0008](ADR-0008-documentation-dans-brain.md) | La documentation vit dans `brain/`, pas dans un `docs/` parallèle | 11/11/2026 | ACCEPTÉE |
| [0009](ADR-0009-points-de-retrait-rattaches-et-ouverture-automatique.md) | Points de retrait rattachés d'office ; ouverture et fermeture automatiques | 16/11/2026 | ACCEPTÉE |
| [0010](ADR-0010-invitation-a-accepter.md) | Un compte existant rejoint un club seulement s'il accepte l'invitation | 16/11/2026 | ACCEPTÉE |
| [0011](ADR-0011-au-plus-vite.md) | « Au plus vite » toujours proposé ; un créneau n'est jamais obligatoire | 16/11/2026 | ACCEPTÉE |
| [0012](ADR-0012-publication-manuelle-des-stores.md) | Les stores publient à la main, et pas avant le passage de Stripe en production | 17/11/2026 | **REMPLACÉE par ADR-0017** pour la condition de sortie (la publication reste manuelle) |
| [0013](ADR-0013-campagnes-vers-ceux-qui-suivent-le-lieu.md) | Une campagne atteint ceux qui ont commandé OU qui suivent le lieu ; les favoris sont copiés au serveur | 21/11/2026 | ACCEPTÉE |
| [0014](ADR-0014-paiement-via-flaix-stripe-en-attente.md) | Le paiement passe par Flaix ; le paiement BreakEat (Stripe) est mis en attente | 21/11/2026 | ACCEPTÉE |
| [0015](ADR-0015-commandes-flaix-lues-par-email.md) | Les commandes Flaix sont lues chez Flaix par l'e-mail du client, en attendant E1 | 21/11/2026 | ACCEPTÉE (provisoire) |
| [0016](ADR-0016-l-agent-pousse-sur-main.md) | L'agent pousse directement sur `main`, sans clic de validation | 21/11/2026 | ACCEPTÉE |
| [0017](ADR-0017-sortie-des-stores-avec-paiement-flaix.md) | Les stores peuvent publier : tous les lieux publics encaissent par Flaix | 23/11/2026 | ACCEPTÉE |
| [0018](ADR-0018-import-du-flux-des-matchs-flaix.md) | Les matchs viennent du flux Flaix, importé toutes les 10 minutes | 24/11/2026 | ACCEPTÉE |
| [0019](ADR-0019-depot-d-images.md) | Les images se déposent dans un compartiment S3, préparées par la console | 30/11/2026 | ACCEPTÉE — en service (01/12) |
| [0020](ADR-0020-jeton-de-renouvellement-delai-de-grace.md) | Le jeton de renouvellement garde 60 s de grâce après sa rotation ; une panne réseau ne déconnecte plus | 04/12/2026 | ACCEPTÉE |
| [0027](ADR-0027-volt-club.md) | VOLT CLUB : des cartes de joueurs par lieu et saison, gagnées par des défis que le club compose (1 à 5 missions, 6 cartes au plus, cartes fixées, pas de hasard) ; revente contre des Éclairs fixée par le club par rareté ; blasons gardés | 08/12/2026 | ACCEPTÉE — à construire |
| [0028](ADR-0028-prete-en-avance.md) | « Ta commande est prête, N min en avance » : l'avance seulement (3 min au moins, heure de référence la plus tôt, arrondi en dessous), jamais le retard ; la buvette mise en avant | 15/12/2026 | ACCEPTÉE |
| [0033](ADR-0033-lieux-d-essai-reglage-date.md) | Les lieux d'essai : un réglage par lieu au back-office (super admin), avec une date de « passage en réel » — les tests d'avant restent hors des chiffres ; remplace la liste de noms (22/12) |
| [0032](ADR-0032-envoyer-le-bon-a-un-proche.md) | « Envoyer à un proche » : un lien secret par commande en cours, vers une page BreakEat publique (état en direct, numéro, point de retrait, articles) sans nom, e-mail, téléphone, prix ni reçu ; ouverte 2 h après la remise, 12 h après la commande au plus | 22/12/2026 | ACCEPTÉE — 1.7.180 |
| [0031](ADR-0031-pas-de-commande-sans-compte.md) | Pas de commande Flaix sans compte : le lien de commande exige une session et l'e-mail du compte (401 sinon) ; l'app propose « Connecte-toi pour commander » — après un triple paiement le 16/12 | 18/12/2026 | ACCEPTÉE — 1.7.175 |
| [0030](ADR-0030-telephone-du-comptoir.md) | Le téléphone du comptoir : autorisé depuis la console par un QR de 30 min (sans compte, révocable), il scanne la carte VOLT et décompte d'un toucher ; QR de la carte tournant (30 s, 5 min au plus), code tapé en lecture seule — révise ADR-0023 | 16/12/2026 | ACCEPTÉE — 1.7.171 |
| [0029](ADR-0029-rewards-images-du-club.md) | Rewards : les blasons sur la frise (plus de « Mes blasons »), le fond de la collection et l'image de chaque défi choisis par le club, https seulement | 15/12/2026 | ACCEPTÉE |
| [0026](ADR-0026-ventes-flaix-dans-le-ca.md) | Les ventes Flaix passées depuis l'app comptent dans le CA TTC/HT et les commandes du back-office (même société) ; HT taux par taux, jamais deviné | 08/12/2026 | ACCEPTÉE — 1.7.157 |
| [0025](ADR-0025-version-minimale-et-mises-a-jour.md) | La version de l'app : une version minimale et une conseillée par plateforme, réglées dans le back-office (« J'ai une commande en cours » toujours possible) ; mises à jour à distance appliquées au retour après 10 min d'absence | 07/12/2026 | ACCEPTÉE — 1.7.155 |
| [0024](ADR-0024-fete-des-eclairs.md) | La fête des Éclairs : redessinée dans l'app (pas de vidéo), jouée à une hausse du solde depuis la dernière lecture, une fois par gain ; relecture chaque minute, app ouverte | 07/12/2026 | ACCEPTÉE — 1.7.153 |
| [0023](ADR-0023-volt-carte-et-blasons.md) | VOLT : la carte membre identifie sans dépenser (lecture seule, lieux des clubs de l'opératrice ; **révisée par ADR-0030** : un téléphone du comptoir autorisé décompte en la scannant) ; un blason par palier, gagné avec les Éclairs gagnés de la saison, gardé pour toujours | 06/12/2026 | ACCEPTÉE — 1.7.152 |
| [0022](ADR-0022-avatars-par-exploits.md) | Les 6 avatars à cadenas se gagnent par exploits (1re récompense, 5 matchs, 10 commandes, 1 000 / 2 500 / 5 000 Éclairs gagnés), écrits et gardés, vérifiés au serveur | 06/12/2026 | ACCEPTÉE — 1.7.151 |
| [0021](ADR-0021-rewards-l-operatrice-decide.md) | Rewards V1 (révisée le 16/12 : une remise défaite après une dépense laisse une dette, compensée par les gains suivants) : Éclairs sur le total TTC que Flaix remonte déjà, des paliers par lieu où le client dépense ses Éclairs quand il veut (frise ; remplace le chemin le 06/12), l'opératrice remet au scan du QR code ; rien à demander à Flaix (V2) | 05/12/2026, révisée le 06/12 | ACCEPTÉE — étapes 1 et 2 construites (1.7.143, 1.7.145) |
