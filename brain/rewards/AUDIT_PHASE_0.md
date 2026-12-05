# BreakEat Rewards — audit de phase 0 (05/12/2026)

> Réponse au cahier des charges `brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md`
> (v2 du 30/11/2026, déposé par Rémi le 05/12), § 19.1, § 24 « Phase 0 » et
> § 28.7. **Aucune ligne de code Rewards n'est écrite.** Ce document dit ce qui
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
  l'opérateur Flaix les marque « remise », leur **total TTC**, et l'état
  « remboursée ». C'est assez pour créditer les Éclairs.
- **Le moteur existe en partie** (fidélité « phase 20 ») : portefeuille, journal
  des mouvements immuable, idempotence, réservation de points.
- **Gain** : quand l'opérateur Flaix marque la commande « remise », BreakEat
  crédite `total TTC × barème du lieu` sur le portefeuille du client **pour ce
  lieu**. Une seule fois par commande. Remise annulée dans Flaix, ou commande
  remboursée : l'écriture est annulée par une écriture inverse.
- **Par lieu** : chaque lieu a son plan (nom, barème, niveaux, catalogue), et le
  client un portefeuille par lieu. Dans l'app : un onglet / une carte
  « Rewards » sur l'écran du lieu, et un éclair à côté de l'avatar du profil.
- **Retrait d'une récompense** : l'opératrice scanne le QR code du client avec
  l'appareil photo de son téléphone (page BreakEat de sa buvette) et touche
  « Remettre ».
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
progression, niveaux, catalogue, bons de retrait, carte QR, corrections.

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
| État « remboursée » / « annulée » | Oui, dans la liste (`remboursee`, `annulee`) | Annule le gain s'il avait été crédité |
| Le lieu | Oui, indirectement : l'événement Flaix (`Event.flaixEventId`) ou le lieu Flaix (`Venue.flaixVenueId`) mènent à notre `Venue` (`lieu-commande-flaix.ts`, déjà utilisé pour « Note ta commande ») | Choisit le portefeuille. Si le lieu est ambigu ou inconnu : pas de crédit, journalisé |
| Le client | Oui : le suivi appartient au compte BreakEat qui a vu la commande | Le portefeuille de ce compte |
| Buvette, produits | Texte libre, noms de produits sans identifiant | Pas utilisé en V1 (gain sur le total) |

**Limites, sans rien demander à Flaix :**
- Une commande que BreakEat ne voit pas n'est pas créditée (client non
  connecté au moment de commander, autre adresse e-mail, et le Dôme — BUG-2026-085).
- Un remboursement n'est vu que si la commande repasse dans la liste du client
  avec l'état « remboursée » ; un remboursement partiel n'est pas connu.
- Le total TTC est celui de la commande entière : pas de produit exclu, pas de
  catégorie (une V2 avec identifiants de produits le permettrait).

---

## 4. La V1

**Règle (ADR-0021)** : l'opérateur Flaix déclenche le gain (« remise ») ;
l'opératrice déclenche la remise d'une récompense (scan). Le client consulte et
choisit ; aucun de ses gestes ne crédite des Éclairs ni ne consomme un bon.

### 4.1 Un plan par lieu

- Le plan appartient au **lieu** (`Venue`) : nom du programme, barème
  (Éclairs par euro), cinq niveaux, catalogue, buvettes participantes.
  Aujourd'hui, chaque club a un seul lieu : « les rewards du club » et « les
  rewards du lieu » sont la même chose. Si un club ouvrait un second lieu, il
  aurait son propre plan.
- Le client a **un portefeuille par lieu** (solde, progression, historique).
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
5. Remise annulée dans Flaix, ou commande vue « remboursée » / « annulée » après
   un gain : écriture inverse (`ADJUST`, liée au gain), une seule fois. Si le
   solde devient négatif, il se comble avec les gains suivants (arbitrage 7).
6. Les commandes remises avant l'ouverture du plan ne sont pas créditées.

### 4.3 Dans l'app

- **L'écran du lieu** : une carte ou un onglet « Rewards » quand le lieu a un
  plan : solde, niveau, barre de progression vers le niveau suivant, catalogue
  des récompenses (avec ce qu'il manque pour chacune), historique (« +120 —
  commande n° 1004 »), et l'accès à « Ma carte » quand une récompense est
  échangée.
- **À côté de l'avatar du profil** (en-tête de l'accueil) : un éclair. Il ouvre
  la liste des lieux où le client a des Éclairs (logo, nom, solde, niveau) ; un
  appui ouvre les Rewards de ce lieu. Sans Éclairs nulle part : l'éclair mène à
  un mot d'explication, ou ne s'affiche pas (à choisir au moment de le dessiner).
- Visiteur non connecté : le plan se lit, mais pas de portefeuille (« Connecte-toi
  pour gagner des Éclairs »).

### 4.4 Échanger et récupérer une récompense — l'opératrice remet

1. Sur l'écran Rewards du lieu, le client échange ses Éclairs contre un produit
   du catalogue, dans une buvette qui le propose : le coût est **réservé**
   (`HOLD`), un bon naît, jusqu'à une date limite.
2. L'app affiche « Ma carte » : un QR code renouvelé toutes les 30 secondes (une
   capture partagée ne sert à rien), qui contient une adresse web, et un code
   court de secours.
3. L'opératrice le vise avec **l'appareil photo de son téléphone** (aucune
   application à installer). La page s'ouvre dans la console opérateur
   (`apps/operator`), où elle est connectée avec un compte `OPERATOR` rattaché
   à sa buvette (`OrganizationMember.supplierId`). Elle voit les récompenses en
   attente **pour sa buvette**, ou « rien pour cette buvette ».
4. Elle remet le produit et touche « Remettre ». Le bon passe « utilisé » une
   seule fois (transaction, verrou) ; la réservation devient une dépense
   (`REDEEM`), journalisée avec son nom. Un second scan affiche « déjà remis le
   … à …, buvette … ».
5. Bon expiré, ou annulé par l'opératrice (produit indisponible) → les Éclairs
   reviennent (`RELEASE`), motif journalisé.

Pas de validation hors ligne. Le catalogue commence par ce qui se remet sans
préparation (canette, bouteille, paquet, café).

### 4.5 Les consoles

- **Console opérateur** : la page de scan (remettre, annuler un bon) et la liste
  des remises de la journée, pour sa buvette seulement.
- **Console du club** : le plan de son lieu (nom, barème, niveaux, catalogue,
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

| Table / colonne | Rôle |
|---|---|
| `suivis_commandes_flaix.total_ttc_centimes` | Le total TTC remonté par Flaix, gardé à la création du suivi (et mis à jour s'il change avant la remise) |
| `LoyaltyAccount` : `venueId` au lieu d'`organizationId` (unicité `userId` + `venueId`) | Un portefeuille par lieu ; la table n'a jamais servi en production |
| `LoyaltyTransaction` : `flaixJeton` (unicité `flaixJeton` + type), lien vers l'écriture annulée, motif, auteur d'une correction | Idempotence d'un gain Flaix ; annulation par écriture inverse ; corrections tracées |
| `rewards_progress` (ou colonnes sur le compte) | Compteur de progression, **séparé du solde**, par saison |
| `rewards_programs` | Le plan d'un lieu : nom, barème, 5 niveaux (noms, seuils), version publiée, date d'ouverture |
| `rewards_catalog_items` + `rewards_availability` | Catalogue du lieu ; disponibilité, stock et coût de compensation **par buvette** (validés par la buvette) |
| `rewards_vouchers` | Bon : produit, buvette, état (réservé, remis, expiré, annulé), date limite, opérateur qui a remis |
| `rewards_cards` (ou colonne sur l'utilisateur) | Secret de la carte du client (QR renouvelé, code court) |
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
| **1. Gain** | Total TTC sur le suivi ; portefeuille par lieu ; plan du lieu (console du club) ; crédit à la remise, annulation à la remise annulée ou au remboursement ; solde, niveau et historique sur l'écran du lieu ; l'éclair à côté du profil |
| **2. Récompenses** | Catalogue et disponibilité par buvette ; échange dans l'app (réservation) ; « Ma carte » ; page de scan « Remettre » dans `apps/operator` ; expiration et restitution |
| **3. Chiffres** | Tableaux du club et du back-office ; rapport mensuel par buvette (contribution, compensations), export |
| **Plus tard** | Studio du club (noms, badges, couleurs), campagnes « double Éclairs » |
| **V2** | Avec Flaix (§ 5) |

L'app : écran Rewards, éclair et carte sont du JavaScript (le QR code se
dessine en SVG, aucun module natif nouveau) → mise à jour à distance possible,
à vérifier au moment de construire.

---

## 9. Arbitrages — mes propositions (le cahier, § 25.3)

| # | Sujet | Proposition |
|---|---|---|
| 1-2 | Noms et seuils des niveaux | Noms par lieu (Bronze → Légendaire par défaut) ; seuils simulés sur les paniers réels |
| 3 | Base de progression | Euros TTC remis cumulés |
| 4 | Période | Saison sportive (1er juillet → 30 juin), le niveau atteint gardé jusqu'à la fin de la saison suivante |
| 5 | Arrondi | À l'Éclair inférieur, calculé en centimes |
| 6 | Validité des Éclairs | 12 mois après le dernier gain (aucune expiration sans affichage préalable) |
| 7 | Remboursement après dépense | Solde négatif autorisé, comblé par les gains suivants ; jamais de blocage du compte |
| 8 | Retrait partiel | Pas de gain avant « remise » ; gain sur le total TTC entier (Flaix ne dit pas les lignes remises) |
| 9 | Durée d'un bon | Jusqu'à la fin de l'événement choisi, sinon 7 jours |
| 10 | Buvette qui ne peut pas remettre | L'opératrice annule le bon depuis sa page → Éclairs rendus, motif journalisé |
| 11-13 | Assiette du 1 %, règlement, compensation | Totaux TTC remis vus par BreakEat, moins les remboursements vus ; rapport mensuel ; facturation hors app (avis du comptable) |
| 14 | Campagnes | Plus tard, toujours avec financeur et plafond |
| 15 | Prix en Éclairs | Fixé par Break Eat à partir du coût de compensation ; le club choisit dans une fourchette |
| 16 | Sortie d'une buvette | Préavis ; bons déjà émis honorés ou rendus |
| 17 | Rôles | Remise : `OPERATOR` de la buvette ; plan : admin du club ; corrections : `SUPER_ADMIN` seulement |

Tant qu'un point n'est pas tranché par Rémi, la règle correspondante n'est pas
activée (cahier § 26.2).

---

## 10. Risques

- **Commandes non vues** : pas de crédit (Dôme tant que BUG-2026-085 n'est pas
  corrigé chez Flaix ; client non connecté ; autre e-mail). À dire dans l'app
  (« commande depuis BreakEat, connecté, pour gagner tes Éclairs »).
- **Remboursement non vu** : un remboursement partiel, ou une commande qui ne
  repasse jamais dans la liste, laisse les Éclairs crédités. Correction par le
  super admin ; à suivre dans les chiffres.
- **Lieu ambigu** : si une commande ne mène pas à un seul de nos lieux, pas de
  crédit — journalisé, rattrapable à la main.
- **Fraude au retrait** : bon rejoué (verrou + usage unique), capture partagée
  (QR renouvelé), mauvaise buvette (refus).
- **Réseau de stade** : pas de validation hors ligne.
- **Charge** : le gain se calcule sur des lectures que la surveillance Flaix
  fait déjà — aucune nouvelle interrogation de Flaix.
- **Juridique et comptable** : valeur des Éclairs, TVA des produits offerts,
  contrat des buvettes — à valider par les professionnels (§ 25.3, fin).
