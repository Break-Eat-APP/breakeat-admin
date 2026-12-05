# BreakEat Rewards — audit de phase 0 (05/12/2026)

> Réponse au cahier des charges `brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md`
> (v2 du 30/11/2026, déposé par Rémi le 05/12), § 19.1, § 24 « Phase 0 » et
> § 28.7. **Aucune ligne de code Rewards n'est écrite.** Ce document dit ce qui
> existe, ce qui manque, et comment construire la V1.
>
> **Cadre fixé par Rémi le 05/12 : la V1 ne dépend pas de Flaix.** Rewards V1 =
> l'application BreakEat et le QR code, rien d'autre. Flaix, ce sera la V2.
>
> Décision liée : [ADR-0021](../DECISIONS/ADR-0021-rewards-l-operatrice-decide.md)
> (V1 sans Flaix ; l'opératrice décide de tout, au scan du QR code). Demandes à
> Flaix pour la V2, **à ne pas envoyer pour l'instant** : [`MESSAGE_FLAIX.md`](MESSAGE_FLAIX.md).

---

## 1. En une page

- **Faisable sans Flaix.** Une partie du moteur existe déjà (fidélité
  « phase 20 ») : portefeuille par client et par club, journal des mouvements
  immuable, idempotence, réservation de points.
- **V1 = l'app + le QR code, l'opératrice décide de tout.** Le client a, dans
  l'app, sa carte Rewards : un QR code personnel. Au comptoir, l'opératrice le
  scanne avec l'appareil photo de son téléphone ; une page BreakEat s'ouvre,
  connectée à SA buvette. Elle y fait les deux gestes du programme :
  **créditer** les Éclairs d'un achat, et **remettre** une récompense que le
  client a échangée. Le client, lui, consulte et choisit ; il ne valide jamais.
- **Ce que la V1 ne voit pas** : les commandes Flaix. Elle ne sait donc pas
  seule ce que le client a acheté — c'est l'opératrice qui le dit au scan
  (§ 4.2). Le Dôme n'est plus un problème : rien ne passe par l'e-mail ni par
  l'API Flaix.
- **V2 avec Flaix** (plus tard) : gain automatique à la remise d'une commande,
  remboursements, récompense dans la commande Flaix (§ 5).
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
| La récupération confirmée « dans le système existant » (§ 6.3) | Les commandes passent par Flaix, que la V1 ne lit pas | En V1, c'est **l'opératrice** qui confirme, au scan de la carte du client (§ 4.2) ; jamais le client |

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
**À ajouter** : crédit par l'opératrice (sans commande BreakEat), carte QR,
compteur de progression, niveaux, catalogue, bons de retrait, annulations.

### 3.3 Les commandes BreakEat (Stripe) — complètes, mais plus utilisées

- `Order` / `OrderItem` : lignes avec produit, prix unitaire figé, quantité, total (centimes), TVA par taux.
- Statuts `PAID → ACCEPTED → PREPARING → READY → PICKED_UP → COMPLETED`, `CANCELLED`, `RECOVERED` ; chaque transition dans `orderAuditTrail` (même transaction).
- Paiement : `REFUNDED` / `PARTIALLY_REFUNDED`.
- **Tout ce que le cahier demande y est.** Mais le paiement BreakEat est en attente (ADR-0014) : aucune commande de ce type en production.

### 3.4 Les commandes Flaix — hors du périmètre de la V1

BreakEat lit aujourd'hui des commandes Flaix (statut par jeton, liste par
e-mail), mais ces données sont incomplètes : client relié par l'e-mail seul (le
Dôme ne remonte pas, BUG-2026-085), buvette en texte libre, pas d'identifiant de
produit, **aucun remboursement**. La V1 ne s'en sert pas. Le détail de ce qui
manque et de ce qu'il faudra demander à Flaix est au § 5 (V2).

---

## 4. La V1 : l'app et le QR code

**Règle (ADR-0021)** : l'opératrice décide à 100 %. Le client consulte son
solde, son niveau, le catalogue, et choisit une récompense ; aucun geste du
client ne crédite des Éclairs ni ne consomme un bon.

### 4.1 La carte du client

- Dans l'app, un écran « Ma carte » : un QR code personnel, **renouvelé toutes
  les 30 secondes** à l'écran (une capture partagée ne sert à rien), avec un
  code court de secours (6 caractères) si l'appareil photo n'arrive pas à lire.
- Le QR code contient une adresse web (`…/carte/<code>`) : l'opératrice n'a
  **aucune application à installer**, l'appareil photo de son téléphone suffit.
- Il faut être connecté pour avoir une carte (un compte = un portefeuille par club).

### 4.2 Gagner des Éclairs — l'opératrice crédite

1. Le client récupère sa commande et montre sa carte.
2. L'opératrice la scanne. La page s'ouvre dans la console opérateur
   (`apps/operator`), où elle est connectée avec un compte `OPERATOR` rattaché
   à sa buvette. Elle voit le prénom du client et son niveau.
3. Elle tape le **montant de la commande** (celui du ticket) et touche
   « Créditer ». Le serveur calcule les Éclairs au barème du club et les inscrit
   (`EARN`), avec son nom, sa buvette, l'événement et l'heure.
4. Garde-fous : un plafond par crédit (par exemple 60 €), un seul crédit par
   client, par buvette, toutes les quelques minutes, sauf confirmation ; chaque
   crédit est annulable par l'opératrice pendant l'événement (erreur de frappe,
   commande remboursée) — l'annulation est une écriture inverse (`ADJUST`), jamais
   un effacement.

> **Autre possibilité, à trancher par Rémi** : créditer automatiquement les
> commandes Flaix que l'app suit déjà (lecture existante, rien de nouveau à
> demander à Flaix). Plus aucun geste au comptoir — mais cela redépend de Flaix
> (le Dôme ne remonte pas, les remboursements ne sont pas connus). Proposition :
> le crédit par l'opératrice en V1, l'automatique en V2 avec le webhook.

### 4.3 Échanger et récupérer une récompense — l'opératrice remet

1. Dans l'app, le client échange ses Éclairs contre un produit du catalogue,
   dans une buvette qui le propose : le coût est **réservé** (`HOLD`), un bon
   naît, jusqu'à une date limite.
2. Au comptoir, il montre **la même carte**. Au scan, la page de l'opératrice
   liste les récompenses en attente **pour sa buvette** (« 1 canette offerte »),
   ou « rien pour cette buvette ».
3. Elle remet le produit et touche « Remettre ». Le bon passe « utilisé » une
   seule fois (transaction, verrou) : la réservation devient une dépense
   (`REDEEM`), journalisée avec son nom. Un second scan affiche « déjà remis le …
   à …, buvette … ».
4. Bon expiré, ou annulé par l'opératrice (produit indisponible) → les Éclairs
   reviennent (`RELEASE`), motif journalisé.

Pas de validation hors ligne : sans réseau, l'opératrice tape le code court
quand il revient, ou refuse. Le catalogue commence par ce qui se remet sans
préparation (canette, bouteille, paquet, café).

### 4.4 Les consoles

- **Console opérateur** : la page de scan (créditer, remettre, annuler) et la
  liste des crédits et remises de la journée, pour sa buvette seulement.
- **Console du club** : activer le programme, le barème, les niveaux, le
  catalogue et les buvettes qui participent ; voir les chiffres.
- **Back-office** : corrections (seul le super admin), chiffres de tous les clubs.

---

## 5. La V2 avec Flaix (plus tard — rien à demander maintenant)

Ce que la V2 apporterait, et ce qu'il faudra alors à Flaix
([`MESSAGE_FLAIX.md`](MESSAGE_FLAIX.md), prêt mais **pas à envoyer**) :

| Apport | Il faudra à Flaix |
|---|---|
| Gain automatique quand l'opérateur Flaix marque la commande « remise » ; plus de montant tapé | Un webhook signé (états, remises), l'identifiant BreakEat du client dans la commande |
| Correction automatique des remboursements | Le remboursement dans ce webhook |
| Catégories, produits exclus, buvette exacte | Des identifiants stables de buvette et de produit |
| La récompense préparée dans Flaix Ops, à 0 €, dans la commande | Une API qui ajoute un produit offert à une commande (ou crée une commande à 0 €), « bon utilisé » dans le webhook |

La V1 est construite pour que la V2 s'y ajoute sans rien casser : un gain
garde son origine (`opératrice` ou, plus tard, `commande Flaix <jeton>`).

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

Réutiliser `LoyaltyAccount` / `LoyaltyTransaction` (renommage visible seulement
dans l'interface : « Éclairs »). Ajouter :

| Table / colonne | Rôle |
|---|---|
| `LoyaltyTransaction` : buvette, opérateur, événement, montant déclaré, origine (`OPERATEUR` en V1 ; `FLAIX` en V2), lien vers l'écriture annulée | Savoir qui a crédité quoi, où, et pourquoi ; annuler par écriture inverse |
| `rewards_cards` (ou colonnes sur le compte) | Secret de la carte du client, qui fait tourner le QR code et le code court |
| `rewards_progress` (ou colonnes sur le compte) | Compteur de progression, **séparé du solde**, par saison |
| `rewards_programs` | Programme par club : nom, barème, 5 niveaux (noms, seuils), plafonds, version publiée |
| `rewards_catalog_items` + `rewards_availability` | Catalogue du club ; disponibilité, stock et coût de compensation **par buvette** (validés par la buvette) |
| `rewards_vouchers` | Bon : produit, buvette, état (réservé, remis, expiré, annulé), date limite, opérateur qui a remis |
| `rewards_vendor_participation` | Adhésion horodatée d'une buvette (acceptation des conditions) |
| `rewards_vendor_monthly` (plus tard) | Contribution due, compensations dues, par buvette et par mois — rapport, pas de transfert d'argent |

Toutes les clés en `UUID` (CLAUDE.md § 5), montants en centimes, Éclairs en
entiers, migrations rejouées (`pnpm db:verifier`). La remise en euros de la
phase 20 (paiement BreakEat, en attente) n'est pas touchée.

---

## 8. Découpage proposé (V1)

| Étape | Contenu |
|---|---|
| **0** | Ce rapport ; décisions de Rémi (§ 6, § 9, et le mode de gain du § 4.2) |
| **1. Moteur et carte** | Migrations ; programme par club (console du club) ; carte QR dans l'app ; page de scan « Créditer » dans `apps/operator` ; solde, niveau et historique dans l'app ; annulation par l'opératrice |
| **2. Récompenses** | Catalogue et disponibilité par buvette ; échange dans l'app (réservation) ; « Remettre » au scan ; expiration et restitution |
| **3. Chiffres** | Tableaux du club et du back-office ; rapport mensuel par buvette (contribution, compensations), export |
| **Plus tard** | Studio du club (noms, badges, couleurs), campagnes « double Éclairs » |
| **V2** | Avec Flaix : gain automatique, remboursements, récompense dans la commande (§ 5) |

L'app : la carte et le portefeuille sont du JavaScript (aucun module natif
nouveau, le QR code se dessine en SVG) → mise à jour à distance possible, à
vérifier au moment de construire.

---

## 9. Arbitrages — mes propositions (le cahier, § 25.3)

| # | Sujet | Proposition |
|---|---|---|
| 1-2 | Noms et seuils des niveaux | Noms par club (Bronze → Légendaire par défaut) ; seuils simulés sur les paniers réels |
| 3 | Base de progression | Euros crédités cumulés |
| 4 | Période | Saison sportive (1er juillet → 30 juin), le niveau atteint gardé jusqu'à la fin de la saison suivante |
| 5 | Arrondi | À l'Éclair inférieur, calculé en centimes |
| 6 | Validité des Éclairs | 12 mois après le dernier gain (aucune expiration sans affichage préalable) |
| 7 | Annulation après dépense | Solde négatif autorisé, comblé par les gains suivants ; jamais de blocage du compte |
| 8 | Commande remboursée | L'opératrice annule le crédit pendant l'événement ; ensuite, le super admin |
| 9 | Durée d'un bon | Jusqu'à la fin de l'événement choisi, sinon 7 jours |
| 10 | Buvette qui ne peut pas remettre | L'opératrice annule le bon depuis sa page → Éclairs rendus, motif journalisé |
| 11-13 | Assiette du 1 %, règlement, compensation | Montants crédités par les buvettes, moins les annulations ; rapport mensuel ; facturation hors app (avis du comptable) |
| 14 | Campagnes | Plus tard, toujours avec financeur et plafond |
| 15 | Prix en Éclairs | Fixé par Break Eat à partir du coût de compensation ; le club choisit dans une fourchette |
| 16 | Sortie d'une buvette | Préavis ; bons déjà émis honorés ou rendus |
| 17 | Rôles | Crédit et remise : `OPERATOR` de la buvette ; programme : admin du club ; corrections : `SUPER_ADMIN` seulement |

Tant qu'un point n'est pas tranché par Rémi, la règle correspondante n'est pas
activée (cahier § 26.2).

---

## 10. Risques

- **Montant tapé par l'opératrice** : erreur de frappe ou complaisance envers
  un proche. Plafond par crédit, délai entre deux crédits, journal nominatif,
  chiffres par opératrice visibles du club, annulation possible.
- **Oubli** : un client qui ne montre pas sa carte ne gagne rien (pas de
  rattrapage automatique en V1). À dire clairement dans l'app.
- **Temps au comptoir** : un scan et un montant par client, en pleine
  affluence. À essayer avec une buvette avant d'ouvrir.
- **Fraude au retrait** : bon rejoué (verrou + usage unique), capture partagée
  (QR renouvelé), buvette qui n'est pas la bonne (refus).
- **Réseau de stade** : pas de validation hors ligne.
- **Juridique et comptable** : valeur des Éclairs, TVA des produits offerts,
  contrat des buvettes — à valider par les professionnels (§ 25.3, fin).
