# BreakEat Rewards — audit de phase 0 (05/12/2026)

> Réponse au cahier des charges `brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md`
> (v2 du 30/11/2026, déposé par Rémi le 05/12), § 19.1, § 24 « Phase 0 » et
> § 28.7. Écrit avant toute ligne de code ; **l'étape 1 est construite depuis le 05/12 (1.7.143, § 8)**. Ce document dit ce qui
> existe, ce qui manque, et comment construire la V1.
>
> **Cadre fixé par Rémi le 05/12 :**
> - **Aucun développement à demander à Flaix pour la V1.** Elle se sert de ce
>   que Flaix fait DÉJÀ remonter : l'état de la commande et son **prix total
>   TTC**. Les Éclairs se calculent sur ce total.
> - **Un plan Rewards par lieu**, pas un programme général de l'app : il
>   s'affiche quand le client ouvre le lieu. À côté du profil, un éclair ouvre
>   la liste des lieux où il a des Éclairs.
> - **L'opératrice décide** de chaque remise de récompense, au scan du QR code
>   du client ; le client ne valide jamais rien.
> - Une intégration plus poussée avec Flaix (webhook, récompense dans la
>   commande) : la V2.
>
> Décision liée : [ADR-0021](../DECISIONS/ADR-0021-rewards-l-operatrice-decide.md).
> Demandes à Flaix pour la V2, **à ne pas envoyer pour l'instant** :
> [`MESSAGE_FLAIX.md`](MESSAGE_FLAIX.md).

---

## 1. En une page

- **Faisable avec ce que Flaix envoie déjà.** BreakEat suit les commandes Flaix
  passées depuis l'app (`SuiviCommandeFlaix`) : il voit leur état, le moment où
  l'opérateur Flaix les marque « remise », et leur **total TTC**. C'est assez
  pour créditer les Éclairs.
- **Le moteur existe en partie** (fidélité « phase 20 ») : portefeuille, journal
  des mouvements immuable, idempotence, réservation de points.
- **Gain** : quand l'opérateur Flaix marque la commande « remise », BreakEat
  crédite `total TTC × barème du lieu` sur le portefeuille du client **pour ce
  lieu**. Une seule fois par commande. Pas de remboursement en V1 : le client
  commande et paie normalement.
- **Par lieu** : chaque lieu a son plan (nom, barème, chemin), et le
  client un portefeuille par lieu. Dans l'app : un onglet / une carte
  « Rewards » sur l'écran du lieu, et un éclair à côté de l'avatar du profil.
- **Récompenses : un chemin**, comme dans un jeu vidéo : chaque étape, à un total
  d'Éclairs, débloque un produit offert ; on avance sans dépenser (§ 4.4).
- **Retrait** : à la buvette, le client active sa récompense ; un QR code
  apparaît ; l'opératrice le scanne avec l'appareil photo de son téléphone
  (page BreakEat de sa buvette) et touche « Remettre ».
- **Limite connue** : seules les commandes que BreakEat voit sont créditées.
  Au Dôme, l'API Flaix ne rend pas les commandes (BUG-2026-085) : tant que ce
  n'est pas corrigé chez Flaix, les clients du Dôme risquent de ne rien gagner.
- **Point économique à trancher avant tout** (§ 6) : au barème proposé, le
  client récupère 1 % de ce qu'il dépense — une boisson se gagne en ~42 matchs.

---

## 2. Corrections au cahier des charges

| Le cahier dit | Le projet est | Conséquence |
|---|---|---|
| Supabase, politiques RLS (§ 18.1, 19) | NestJS + Prisma + PostgreSQL (Railway) ; les droits se vérifient dans le serveur, à chaque ressource (CLAUDE.md, règle 5) | Même exigence, autre outil : gardes et vérifications de service, tests d'isolation entre clubs |
| « Flex » (§ 28) | **Flaix** | — |
| Filtres « Toutes / En cours / Récupérées » (§ 3.3) | Deux onglets depuis le 30/11 : « En cours », « Récupérées » (un seul fil par date depuis 1.7.140) | — |
| Orange `#FF4D00` (§ 3.4) | `#FD4000` (`THEME.orange`) ; texte orange en `#DA3702` | — |
| « Break Eat » partout | **BreakEat** (l'app, en un mot) ; « Break Eat » = la société, textes légaux | Vocabulaire de l'interface |
| La récupération confirmée « dans le système existant » (§ 6.3) | Pour une commande Flaix, c'est **l'opérateur Flaix** qui la marque « remise » ; BreakEat le LIT déjà | Les Éclairs suivent son geste, jamais celui du client (§ 4.2) |

---

## 3. Ce qui existe (audit § 19.1 et § 28.7)

### 3.1 Clubs, lieux, buvettes, comptes

| Notion du cahier | Dans le code |
|---|---|
| Club | `Organization` |
| Lieu | `Venue` (rattaché à un club) |
| Buvette / exploitant | `Supplier` (« point de retrait » dans la console) ; comptoir = `PickupPoint` |
| Supporter | `User` (`globalRole = CUSTOMER`) |
| Staff de buvette | `OrganizationMember` avec `orgRole = OPERATOR` **et `supplierId`** : un compte opérateur est déjà rattaché à UNE buvette — c'est ce qu'il faut pour « une buvette ne valide que ses retraits » |
| Admin club | `OrganizationMember` `ORG_ADMIN` / `MANAGER` |
| Admin Break Eat | `globalRole = SUPER_ADMIN`, relu en base |
| Consoles | `apps/admin` (club), `apps/backoffice` (super admin), `apps/operator` (buvette, Next.js, Vercel) — la page de scan ira dans `apps/operator` |

### 3.2 Le moteur de fidélité existant (`backend/src/modules/loyalty/`)

- `LoyaltyAccount` : **un solde par client et par club** (`@@unique([userId, organizationId])`) — le portefeuille isolé par club du cahier (§ 5.2).
- `LoyaltyTransaction` : **registre immuable** ; `balance` est un cache écrit dans la même transaction ; `balanceAfter` sur chaque ligne.
- Types : `EARN` (gain à la récupération), `REDEEM` (dépense), `ADJUST` (correction), `HOLD` / `RELEASE` (réservation et restitution) — la base de la « réservation atomique » du § 8.6.
- **Idempotence** : `@@unique([orderId, kind])` — une commande ne crédite qu'une fois.
- Configuration par lieu (`Venue.loyaltyEnabled`, `loyaltyPointsPerEuro`, `loyaltyPointValueCents`) ; crédit à la transition `PICKED_UP` / `COMPLETED` dans `orders.service.ts`.
- **Modèle actuel = remise en euros** sur la commande suivante (points convertis en réduction au paiement Stripe). Le cahier veut un **catalogue de produits** : le moteur se garde, l'usage change.

**À réutiliser** : le compte, le registre, la réservation, l'idempotence.
**À changer** : le portefeuille passe **par lieu** (aujourd'hui par club, voir § 4.1).
**À ajouter** : gain sur une commande Flaix (idempotent par jeton), compteur de
progression, le chemin (étapes), récompenses débloquées, QR code d'activation, corrections.

### 3.3 Les commandes BreakEat (Stripe) — complètes, mais plus utilisées

- `Order` / `OrderItem` : lignes avec produit, prix unitaire figé, quantité, total (centimes), TVA par taux.
- Statuts `PAID → ACCEPTED → PREPARING → READY → PICKED_UP → COMPLETED`, `CANCELLED`, `RECOVERED` ; chaque transition dans `orderAuditTrail` (même transaction).
- Paiement : `REFUNDED` / `PARTIALLY_REFUNDED`.
- **Tout ce que le cahier demande y est.** Mais le paiement BreakEat est en attente (ADR-0014) : aucune commande de ce type en production.

### 3.4 Les commandes Flaix — ce que BreakEat voit déjà, et ce que la V1 en fait

BreakEat lit les commandes Flaix du client (liste par e-mail,
`POST /api/public/clients/commandes`, et statut par jeton,
`/api/public/orders/<jeton>/status`), et les suit dans `SuiviCommandeFlaix`.

| Donnée Flaix | Disponible aujourd'hui | Usage en V1 |
|---|---|---|
| Jeton de la commande | Oui (identifiant stable) | Clé d'idempotence : une commande ne crédite qu'une fois |
| Total TTC | Oui, dans la liste (`total.ttc`) — **pas encore gardé** sur le suivi | Base du calcul des Éclairs ; à enregistrer sur le suivi (nouvelle colonne) |
| État « remise » | Oui : `remiseLe` sur le suivi, posé quand le statut ou la liste dit « remise » | Déclenche le gain — c'est le geste de l'opérateur Flaix |
| Remise annulée dans Flaix | Oui : le suivi le voit et efface `remiseLe` (« remise en arrière dans Flaix ») | Annule le gain |
| État « annulée » | Oui, dans la liste (`annulee`) | Une commande annulée n'est jamais « remise » : rien n'est crédité |
| Le lieu | Oui, indirectement : l'événement Flaix (`Event.flaixEventId`) ou le lieu Flaix (`Venue.flaixVenueId`) mènent à notre `Venue` (`lieu-commande-flaix.ts`, déjà utilisé pour « Note ta commande ») | Choisit le portefeuille. Si le lieu est ambigu ou inconnu : pas de crédit, journalisé |
| Le client | Oui : le suivi appartient au compte BreakEat qui a vu la commande | Le portefeuille de ce compte |
| Buvette, produits | Texte libre, noms de produits sans identifiant | Pas utilisé en V1 (gain sur le total) |

**Limites, sans rien demander à Flaix :**
- Une commande que BreakEat ne voit pas n'est pas créditée (client non
  connecté au moment de commander, autre adresse e-mail, et le Dôme — BUG-2026-085).
- Pas de remboursement en V1 (Rémi, 05/12 : le client commande et paie
  normalement). Si un cas arrivait, le super admin corrige à la main.
- Le total TTC est celui de la commande entière : pas de produit exclu, pas de
  catégorie (une V2 avec identifiants de produits le permettrait).

---

## 4. La V1

**Règle (ADR-0021)** : l'opérateur Flaix déclenche le gain (« remise ») ;
l'opératrice déclenche la remise d'une récompense (scan). Le client consulte et
choisit ; aucun de ses gestes ne crédite des Éclairs ni ne consomme un bon.

### 4.1 Un plan par lieu

- Le plan appartient au **lieu** (`Venue`) : nom du programme, barème
  (Éclairs par euro), chemin (étapes, produits), buvettes participantes.
  Aujourd'hui, chaque club a un seul lieu : « les rewards du club » et « les
  rewards du lieu » sont la même chose. Si un club ouvrait un second lieu, il
  aurait son propre plan.
- Le client a **un portefeuille par lieu** (total d'Éclairs, position sur le
  chemin, récompenses débloquées, historique).
  Le portefeuille existant est par club (`LoyaltyAccount`, `userId` +
  `organizationId`) : il passe par lieu (`userId` + `venueId`). Il n'a jamais
  servi en production (paiement BreakEat en attente), donc rien à reprendre.
- Un lieu sans plan publié n'affiche rien.

### 4.2 Gagner des Éclairs — sur le total TTC remonté par Flaix

1. Le client commande depuis l'app ; Flaix encaisse. BreakEat suit la commande
   comme aujourd'hui, et garde maintenant son total TTC.
2. L'opérateur Flaix marque la commande « remise » dans Flaix Ops ; BreakEat le
   voit (`remiseLe`).
3. Dans la même transaction : `Éclairs = arrondi inférieur (total TTC en
   centimes × barème / 100)`, crédités au portefeuille du client pour ce lieu
   (`EARN`, clé unique `jeton` + type). Le compteur de progression avance.
4. L'app montre la notification / l'animation « +120 Éclairs » **après** la
   confirmation du serveur, jamais avant.
5. Remise défaite dans Flaix (erreur de l'opérateur Flaix, que le suivi voit
   déjà) : écriture inverse (`ADJUST`, liée au gain), une seule fois.
6. Les commandes remises avant l'ouverture du plan ne sont pas créditées.

### 4.3 Dans l'app

- **L'écran du lieu** : une carte ou un onglet « Rewards » quand le lieu a un
  plan : le chemin (§ 4.4) avec la position du client et ce qu'il manque pour
  l'étape suivante, « Mes récompenses » débloquées, historique (« +120 —
  commande n° 1004 »), et le bouton « Utiliser » sur chaque récompense
  disponible (§ 4.5).
- **À côté de l'avatar du profil** (en-tête de l'accueil) : un éclair. Il ouvre
  la liste des lieux où le client a des Éclairs (logo, nom, total, prochaine
  étape) ; un
  appui ouvre les Rewards de ce lieu. Sans Éclairs nulle part : l'éclair mène à
  un mot d'explication, ou ne s'affiche pas (à choisir au moment de le dessiner).
- Visiteur non connecté : le plan se lit, mais pas de portefeuille (« Connecte-toi
  pour gagner des Éclairs »).

### 4.4 Les récompenses : le chemin (décision de Rémi, 05/12) — REMPLACÉ le 06/12

> **06/12/2026 — Rémi : « on part sur la dépense avec la frise, quand il veut ».**
> Après l'étude du programme Kingdom de Burger King (`ETUDE_ECONOMIQUE_KINGDOM.md`), les Éclairs **se
> dépensent** : des paliers (2 ou 3 produits au choix chacun) ; le client prend
> un produit dès qu'il a assez d'Éclairs, ou attend un palier plus haut. La
> frise des paliers garde le côté jeu. « Utiliser » met les Éclairs de côté
> 15 minutes ; ils ne sont débités qu'à « Remettre » par l'opératrice ; refus ou
> expiration → ils reviennent. Plus de nouveau tour ; remise à zéro chaque
> saison. Paliers proposés (10 Éclairs par euro, ≈ 10–12 % rendu) : 200 café
> ou eau, 300 soda, 400 frites ou gaufre, 500 hot-dog ou bière, 1 000 menu.
> Voir ADR-0021 (point 4 bis). Le texte ci-dessous reste pour l'historique.

Rémi : « un chemin qui débloque à chaque total d'Éclairs […] un peu comme un
jeu vidéo avec un chemin qui te fait arriver à un produit ».

- **Chaque lieu dessine son chemin** : une suite d'étapes, chacune à un total
  d'Éclairs, chacune avec un produit offert. Exemple (au barème de 10 Éclairs
  par euro, panier moyen 12 € → ~120 Éclairs par match) :

  | Étape | Total d'Éclairs | Produit | ≈ matchs |
  |---|---|---|---|
  | 1 | 500 | Café | 4 |
  | 2 | 1 200 | Canette | 10 |
  | 3 | 2 000 | Bière | 17 |
  | 4 | 3 000 | Hot-dog | 25 |
  | 5 | 4 500 | Menu complet | 38 |

  Les seuils et produits sont des exemples : le club les fixe, Break Eat
  valide (économie, § 6).
- **Tout est personnalisable par le lieu** (Rémi : « tout doit rester
  personnalisable ») : nom du programme et du chemin, nombre d'étapes, seuils,
  produits, images et noms des étapes, barème, couleurs et habillage. Rien de
  tout cela n'est écrit en dur dans l'app : tout vient du plan publié par la
  console du club. Le design de l'écran, Rémi le travaille (05/12) ; le code
  attendra sa maquette pour l'habillage.
- **On avance, on ne dépense pas** : le total d'Éclairs ne fait que monter.
  Franchir une étape **débloque** son produit ; le client garde ses Éclairs et
  continue vers l'étape suivante. Pas de solde à dépenser, pas de réservation.
- **Un produit débloqué** attend dans « Mes récompenses » jusqu'à ce que le
  client l'active à la buvette (§ 4.5), dans la limite de sa validité.
- **À l'écran** : le chemin dessiné comme une carte de jeu — étapes franchies en
  orange avec le produit, l'avatar du client sur le chemin, la prochaine étape
  avec « encore 340 Éclairs », les suivantes grisées. Le passage d'une étape
  se fête (animation, notification « Tu as débloqué une canette ») après la
  confirmation du serveur.
- **Au bout du chemin** (décidé par Rémi le 05/12) : le chemin **recommence** (un
  nouveau tour, le compteur du tour repart de 0, le total de la saison continue)
  — un supporter fidèle ne se retrouve jamais sans but. Et **à chaque nouvelle
  saison**, tout le monde repart du début ; les récompenses débloquées et non
  utilisées restent valables jusqu'à leur date limite.
- **Les niveaux du cahier** (Bronze → Légendaire) peuvent devenir des étapes
  repères du chemin (« Tu entres en Argent ») plutôt qu'un système à part.
- Un catalogue où l'on dépense des Éclairs : pas en V1 ; il pourrait s'ajouter
  plus tard sans défaire le chemin.

### 4.5 Activer et récupérer une récompense — l'opératrice remet

1. **Le client active sa récompense quand il est à la buvette** : sur l'écran
   Rewards du lieu, il touche « Utiliser » sur une récompense débloquée.
2. **Le QR code n'apparaît qu'à ce moment-là**, pour cette récompense : renouvelé
   toutes les 30 secondes (une capture partagée ne sert à rien), avec un code
   court de secours. Il reste actif un temps court (proposition : 15 minutes) ;
   passé ce délai sans scan, la récompense redevient simplement disponible.
3. **L'opératrice le scanne** avec l'appareil photo de son téléphone (aucune
   application à installer). La page s'ouvre dans la console opérateur
   (`apps/operator`), où elle est connectée avec un compte `OPERATOR` rattaché
   à sa buvette (`OrganizationMember.supplierId`). Elle voit le produit à
   remettre, ou « pas proposé dans cette buvette », « déjà remis le … à … ».
4. **Elle remet le produit et touche « Remettre ».** Le bon passe « utilisé » une
   seule fois (transaction, verrou), journalisé avec son nom. L'écran du client passe à « Remis ✓ ».
5. Elle peut aussi **refuser** (produit épuisé) : la récompense redevient
   disponible, motif journalisé.

Activer n'est pas valider : le client montre qu'il veut sa récompense, c'est
l'opératrice qui la remet (ADR-0021). Pas de validation hors ligne. Le
chemin commence par ce qui se remet sans préparation (canette, bouteille,
paquet, café).

### 4.6 Les consoles

- **Console opérateur** : la page de scan (remettre, annuler un bon) et la liste
  des remises de la journée, pour sa buvette seulement.
- **Console du club** : le plan de son lieu (nom, barème, étapes du chemin,
  buvettes participantes, publication) ; les chiffres.
- **Back-office** : corrections manuelles (seul le super admin, motif
  obligatoire), chiffres de tous les lieux.

---

## 5. La V2 avec Flaix (plus tard — rien à demander maintenant)

| Apport | Il faudra à Flaix |
|---|---|
| Plus aucune commande manquée (Dôme, client non repéré), remboursements partiels | Un webhook signé (états, remises, remboursements), l'identifiant BreakEat du client dans la commande |
| Catégories, produits exclus, buvette exacte | Des identifiants stables de buvette et de produit |
| La récompense préparée dans Flaix Ops, à 0 €, dans la commande | Une API qui ajoute un produit offert à une commande (ou crée une commande à 0 €), « bon utilisé » dans le webhook |

Brouillon prêt : [`MESSAGE_FLAIX.md`](MESSAGE_FLAIX.md), **pas à envoyer**.
La V1 est construite pour que la V2 s'y ajoute : un gain garde son origine (la
commande Flaix, son jeton).

---

## 6. L'économie — à trancher par Rémi avant tout

Barème proposé (§ 6.1) : 10 Éclairs par euro, 1 000 Éclairs = 1 € de valeur
interne → **le client récupère 1 % de ce qu'il dépense**.

| Hypothèse | Panier moyen | Éclairs / match | Une boisson (5 € prix public) | La même au prix coûtant (1,50 €) |
|---|---|---|---|---|
| Barème proposé | 12 € | 120 | 5 000 Éclairs ≈ **42 matchs** | 1 500 Éclairs ≈ **13 matchs** |

Une saison de hockey compte environ 25 matchs à domicile : au prix public, une
boisson par saison et demie. **Options** : valoriser les récompenses au prix
coûtant de la buvette (compensation au coût), une contribution supérieure à
1 %, ou des avantages de niveau. À simuler sur de vrais paniers avant de fixer
les seuils (§ 9.3).

---

## 7. Schéma cible (proposition, à valider avant toute migration)

> **Étape 1 construite le 05/12 (1.7.143) avec un écart** : au lieu de modifier
> `LoyaltyAccount` / `LoyaltyTransaction` (qui servent à la réservation de points
> avant le paiement Stripe de la phase 20), quatre tables à part :
> `rewards_programmes`, `rewards_portefeuilles` (client × lieu × saison),
> `rewards_mouvements`, `rewards_credits_commandes` (clé = le jeton du suivi).
> Le reste du tableau reste une proposition pour l'étape 2.

| Table / colonne | Rôle |
|---|---|
| `suivis_commandes_flaix.total_ttc_centimes` | Le total TTC remonté par Flaix, gardé à la création du suivi (et mis à jour s'il change avant la remise) |
| `LoyaltyAccount` : `venueId` au lieu d'`organizationId` (unicité `userId` + `venueId`) | Un portefeuille par lieu ; la table n'a jamais servi en production |
| `LoyaltyTransaction` : `flaixJeton` (unicité `flaixJeton` + type), lien vers l'écriture annulée, motif, auteur d'une correction | Idempotence d'un gain Flaix ; annulation si la remise est défaite ; corrections tracées |
| `rewards_progress` (ou colonnes sur le compte) | Total d'Éclairs de la saison, tour en cours, dernière étape franchie |
| `rewards_programs` | Le plan d'un lieu : nom, barème, 5 niveaux (noms, seuils), version publiée, date d'ouverture |
| `rewards_path_steps` + `rewards_availability` | Les étapes du chemin d'un lieu (ordre, total d'Éclairs, produit, image) ; disponibilité et coût de compensation **par buvette** (validés par la buvette) |
| `rewards_vouchers` | Récompense débloquée : étape, saison et tour (unicité : une par étape, par tour, par client), état (disponible, activée, remise, expirée), fin d'activation, buvette et opératrice qui ont remis |
| `rewards_vendor_participation` | Adhésion horodatée d'une buvette (acceptation des conditions) |
| `rewards_vendor_monthly` (plus tard) | Contribution due, compensations dues, par buvette et par mois — rapport, pas de transfert d'argent |

Toutes les clés en `UUID` (CLAUDE.md § 5), montants en centimes, Éclairs en
entiers, migrations rejouées (`pnpm db:verifier`). La remise en euros de la
phase 20 (paiement BreakEat, en attente) suit le portefeuille par lieu.

---

## 8. Découpage proposé (V1)

| Étape | Contenu |
|---|---|
| **0** | Ce rapport ; décisions de Rémi (§ 6, § 9) |
| **1. Gain** — **construite le 05/12 (1.7.143)** | Total TTC sur le suivi ; portefeuille par lieu ; plan du lieu (console du club) ; crédit à la remise, annulation si la remise est défaite ; solde et historique sur l'écran du lieu (pas de niveau : le chemin de l'étape 2 les remplace) ; l'éclair à côté du profil |
| **2. Les paliers** (révisé le 06/12 ; **construit le 06/12, 1.7.145**) | Paliers et produits au choix (console du club) ; frise et paliers dans l'app (design inspiré de Kingdom, icônes sans fond rond) ; « Utiliser » : Éclairs mis de côté, QR code actif 15 min ; page de scan « Remettre » (débit) / « Refuser » (rendus) dans `apps/operator` ; mouvement `DEPENSE` au registre |
| **3. Chiffres** | Tableaux du club et du back-office ; rapport mensuel par buvette (contribution, compensations), export |
| **Plus tard** | Campagnes « double Éclairs », badges (la personnalisation du chemin, elle, est dans l'étape 2) |
| **V2** | Avec Flaix (§ 5) |

L'app : écran Rewards, éclair et carte sont du JavaScript (le QR code se
dessine en SVG, aucun module natif nouveau) → mise à jour à distance possible,
à vérifier au moment de construire.

---

## 9. Arbitrages — mes propositions (le cahier, § 25.3)

| # | Sujet | Proposition |
|---|---|---|
| 1-2 | Étapes du chemin | Fixées par le club, validées par Break Eat ; seuils simulés sur les paniers réels ; niveaux du cahier = étapes repères |
| 3 | Base du chemin | Éclairs gagnés (total TTC remis × barème), jamais dépensés |
| 4 | Période et fin du chemin | Saison sportive (1er juillet → 30 juin) ; au bout du chemin, un nouveau tour ; nouvelle saison = retour au début |
| 5 | Arrondi | À l'Éclair inférieur, calculé en centimes |
| 6 | Validité d'une récompense débloquée | Jusqu'à la fin de la saison suivante (affichée) |
| 7 | Remboursement | Aucun en V1 (Rémi) ; un cas isolé se corrige à la main par le super admin |
| 8 | Retrait partiel | Pas de gain avant « remise » ; gain sur le total TTC entier (Flaix ne dit pas les lignes remises) |
| 9 | Durée d'une activation | 15 minutes, puis la récompense redevient disponible |
| 10 | Buvette qui ne peut pas remettre | L'opératrice annule le bon depuis sa page → Éclairs rendus, motif journalisé |
| 11-13 | Assiette du 1 %, règlement, compensation | Totaux TTC remis vus par BreakEat ; rapport mensuel ; facturation hors app (avis du comptable) |
| 14 | Campagnes | Plus tard, toujours avec financeur et plafond |
| 15 | Seuil d'une étape | Proposé par le club, encadré par Break Eat à partir du coût de compensation du produit |
| 16 | Sortie d'une buvette | Préavis ; bons déjà émis honorés ou rendus |
| 17 | Rôles | Remise : `OPERATOR` de la buvette ; plan : admin du club ; corrections : `SUPER_ADMIN` seulement |

Tant qu'un point n'est pas tranché par Rémi, la règle correspondante n'est pas
activée (cahier § 26.2).

---

## 10. Risques

- **Commandes non vues** : pas de crédit (Dôme tant que BUG-2026-085 n'est pas
  corrigé chez Flaix ; client non connecté ; autre e-mail). À dire dans l'app
  (« commande depuis BreakEat, connecté, pour gagner tes Éclairs »).
- **Lieu ambigu** : si une commande ne mène pas à un seul de nos lieux, pas de
  crédit — journalisé, rattrapable à la main.
- **Fraude au retrait** : bon rejoué (verrou + usage unique), capture partagée
  (QR renouvelé, actif 15 minutes), produit non proposé dans la buvette (refus).
- **Réseau de stade** : pas de validation hors ligne.
- **Charge** : le gain se calcule sur des lectures que la surveillance Flaix
  fait déjà — aucune nouvelle interrogation de Flaix.
- **Juridique et comptable** : valeur des Éclairs, TVA des produits offerts,
  contrat des buvettes — à valider par les professionnels (§ 25.3, fin).
