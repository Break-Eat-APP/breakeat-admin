# BreakEat Rewards — audit de phase 0 (05/12/2026)

> Réponse au cahier des charges `brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md`
> (v2 du 30/11/2026, déposé par Rémi le 05/12), § 19.1, § 24 « Phase 0 » et
> § 28.7. **Aucune ligne de code Rewards n'est écrite.** Ce document dit ce qui
> existe, ce qui manque, ce qui dépend de Flaix, et comment commencer.
>
> Décision liée : [ADR-0021](../DECISIONS/ADR-0021-rewards-l-operatrice-decide.md)
> (l'opératrice valide seule chaque remise ; le scan pour commencer). Message au
> développeur Flaix : [`MESSAGE_FLAIX.md`](MESSAGE_FLAIX.md).

---

## 1. En une page

- **Faisable**, et une partie du moteur existe déjà (fidélité « phase 20 ») :
  portefeuille par client et par club, journal des mouvements, crédit à la
  récupération, idempotence, réservation de points.
- **Mais ce moteur ne sert à rien aujourd'hui** : il ne voit que les commandes
  payées dans BreakEat (Stripe), et **les six lieux en ligne passent par Flaix**
  (Le Mans, Gap, Aix, le Dôme, les Spartiates, le Palais des Sports). Rewards,
  ce sont donc des Éclairs gagnés **sur des commandes Flaix**.
- **Ce que Flaix nous donne ne suffit pas** pour un programme juste : client
  relié par l'e-mail seulement (l'API ne rend pas les commandes du Dôme,
  BUG-2026-085), pas de remboursements, pas d'identifiant de buvette ni de
  produit. Il faut un **flux poussé et signé** (§ 4).
- **Retrait d'une récompense** (décidé avec Rémi le 05/12) : pour commencer,
  **l'opératrice scanne le QR code du client** avec l'appareil photo de son
  téléphone, sur une page BreakEat de sa buvette, et c'est elle qui valide. La
  cible : la récompense **dans la commande Flaix**, à 0 €, préparée dans Flaix
  Ops — il faut pour cela une API Flaix qui ajoute un produit à une commande.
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
| La récupération confirmée « dans le système existant » (§ 6.3) | Pour une commande Flaix, c'est **l'opérateur Flaix** qui la marque (« remise ») ; BreakEat la LIT | Les Éclairs suivent son geste, jamais celui du client |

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
**À ajouter** : clé d'idempotence pour une commande Flaix (le jeton, pas
`orderId`), compteur de progression, niveaux, catalogue, bons de retrait,
corrections de remboursement.

### 3.3 Les commandes BreakEat (Stripe) — complètes, mais plus utilisées

- `Order` / `OrderItem` : lignes avec produit, prix unitaire figé, quantité, total (centimes), TVA par taux.
- Statuts `PAID → ACCEPTED → PREPARING → READY → PICKED_UP → COMPLETED`, `CANCELLED`, `RECOVERED` ; chaque transition dans `orderAuditTrail` (même transaction).
- Paiement : `REFUNDED` / `PARTIALLY_REFUNDED`.
- **Tout ce que le cahier demande y est.** Mais le paiement BreakEat est en attente (ADR-0014) : aucune commande de ce type en production.

### 3.4 Les commandes Flaix — ce que BreakEat sait réellement

| Donnée (§ 28.4) | Aujourd'hui | Manque |
|---|---|---|
| Identifiant de commande | **Jeton** Flaix (stable, public) ; `numero` affiché (non unique) | — |
| Identifiant du supporter | **Seulement l'e-mail**, mis dans le lien de commande ; la liste se lit par e-mail (`POST /api/public/clients/commandes`) | Un identifiant BreakEat transmis et rendu par Flaix. L'e-mail a échoué au Dôme (BUG-2026-085) |
| Club / lieu | Nom court du lieu et de l'événement chez Flaix (`lieuFlaix`, `evenementFlaix`) | Un identifiant stable relié à `Organization` / `Venue` |
| Buvette | `pointDeRetrait` en **texte libre** | Un identifiant de buvette, relié à `Supplier` |
| Lignes | Nom du produit, quantité, total TTC, taux de TVA | Identifiant et catégorie du produit ; remises par ligne |
| Montant payé | Total TTC de la commande | Répartition si un bon/récompense couvre une partie |
| Statut « récupérée » | Lu par le serveur sur les commandes **suivies** (`SuiviCommandeFlaix.remiseLe`, lecture de `/api/public/orders/<jeton>/status` toutes les 15 à 60 s) | Une commande que l'app n'a pas repérée n'est jamais suivie → jamais créditée. Un flux poussé règle ça |
| Remboursements | **Rien** | Événement de remboursement, avec identifiant et détail |
| Authentification | Clé d'API BreakEat → Flaix (à remplacer, INC-2026-005) | Webhook signé Flaix → BreakEat |

**Conclusion de l'audit** : sans flux poussé, Rewards serait **injuste**
(un lieu entier sans Éclairs, des commandes non repérées jamais créditées) et
**incorrigible** (aucun remboursement connu). La version de base peut se
construire, mais ne doit pas s'ouvrir aux clients avant ce flux.

---

## 4. Ce qu'il faut à Flaix

Détail et formulation pour le développeur : [`MESSAGE_FLAIX.md`](MESSAGE_FLAIX.md).

1. **Un webhook signé**, de serveur à serveur, à chaque changement d'état
   (créée, payée, prête, **remise**, annulée) et **à chaque remboursement**,
   avec un identifiant unique par événement (rejeu sans doublon — la table
   `FlaixWebhookEvent` existe déjà pour ça).
2. **L'identifiant BreakEat du client** repris dans la commande (passé dans le
   lien, comme l'e-mail aujourd'hui) et renvoyé dans chaque événement.
3. **Des identifiants stables** de lieu, d'événement, de buvette et de produit
   (avec catégorie), et le détail des lignes et des remises.
4. **Pour la cible du retrait** : une API qui **ajoute un produit offert (0 €)
   à une commande** — ou crée une commande à 0 € — à partir d'un bon émis par
   BreakEat, et l'information « bon utilisé dans la commande n° X ».
5. Corriger l'absence des commandes du Dôme dans `/api/public/clients/commandes`.

---

## 5. Le retrait d'une récompense (décision du 05/12, ADR-0021)

**Règle** : l'opératrice décide à 100 %. Le client choisit sa récompense ;
aucun geste du client ne consomme un bon.

**Version de base — le scan par l'opératrice :**
1. Le client échange ses Éclairs dans l'app : le coût est **réservé**
   (`HOLD`), un **bon** naît, valable dans **une** buvette, jusqu'à une date limite.
2. L'app montre un QR code qui contient une adresse web (`…/bon/<code>`),
   renouvelé régulièrement à l'écran (une capture partagée est vite périmée).
3. L'opératrice le vise avec **l'appareil photo de son téléphone** (aucune
   application à installer). La page s'ouvre dans `apps/operator`, où elle est
   connectée avec son compte de buvette.
4. Le serveur dit ce qu'il faut remettre, ou « déjà utilisé le … à …, buvette … »,
   ou « pas pour cette buvette ». **Elle touche « Valider »** : le bon passe
   « utilisé » une seule fois (transaction, verrou), la réservation devient une
   dépense (`REDEEM`), la remise est journalisée avec son nom.
5. Bon expiré sans retrait → les Éclairs reviennent (`RELEASE`).
6. Pas de validation hors ligne : un code court de 6 caractères se tape quand
   le réseau revient, ou l'opératrice refuse.

Limite connue : ce n'est confortable que pour ce qui se remet sans préparation
(canette, bouteille, paquet) — c'est par là qu'il faut commencer le catalogue.

**Cible — la récompense dans la commande Flaix :** le bon part avec le lien de
commande ; le produit arrive à 0 € dans la commande ; l'opératrice le prépare
dans Flaix Ops avec le reste et marque « remise » ; le webhook dit « bon utilisé
dans la commande n° X, remise » → `REDEEM`. Dépend du point 4 du § 4.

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

| Table | Rôle |
|---|---|
| `LoyaltyTransaction.flaixJeton` (+ unicité `(flaixJeton, kind)`) | Idempotence d'un gain sur commande Flaix |
| `rewards_progress` (ou colonnes sur le compte) | Compteur de progression, **séparé du solde**, par saison |
| `rewards_programs` | Programme par club : nom, couleurs, 5 niveaux (noms, seuils), version publiée |
| `rewards_catalog_items` + `rewards_availability` | Catalogue du club ; disponibilité, stock et coût de compensation **par buvette** (validés par la buvette) |
| `rewards_vouchers` | Bon de retrait : code non prédictible, buvette, état (réservé, utilisé, expiré, annulé), date limite, opérateur qui a validé |
| `rewards_vendor_participation` | Adhésion horodatée d'une buvette (acceptation des conditions) |
| `rewards_vendor_monthly` (plus tard) | Contribution due, compensations dues, par buvette et par mois — rapport, pas de transfert d'argent |

Toutes les clés en `UUID` (CLAUDE.md § 5), montants en centimes, Éclairs en
entiers, migrations rejouées (`pnpm db:verifier`).

---

## 8. Découpage proposé

| Étape | Contenu | Dépend de Flaix |
|---|---|---|
| **0** | Ce rapport ; décisions de Rémi (§ 6, § 9) ; message à Flaix | — |
| **1. Moteur** | Gain à la remise d'une commande Flaix suivie (`remiseLe`), idempotent par jeton ; progression séparée ; 5 niveaux ; portefeuille et historique dans l'app ; animation après confirmation serveur. **Pas ouvert aux clients** tant que le flux du § 4 manque | Pour l'équité, oui |
| **2. Retrait** | Catalogue simple (console du club) ; disponibilité par buvette ; bon + QR ; page de scan dans `apps/operator` ; validation par l'opératrice ; expiration | Non |
| **3. Flux Flaix** | Webhook signé : remise, remboursement (correction `ADJUST` liée), identifiants ; plus de dépendance à l'e-mail | Oui |
| **4. Argent** | Rapport mensuel par buvette (contribution, compensations), export | Non |
| **5. Récompense dans la commande Flaix** | Bon transmis à Flaix, produit à 0 €, « bon utilisé » dans le webhook | Oui (API) |
| **6. Plus tard** | Studio du club (noms, badges, couleurs), campagnes « double Éclairs », tableaux de bord des buvettes | Non |

---

## 9. Arbitrages — mes propositions (le cahier, § 25.3)

| # | Sujet | Proposition |
|---|---|---|
| 1-2 | Noms et seuils des niveaux | Noms par club (Bronze → Légendaire par défaut) ; seuils simulés sur les paniers réels |
| 3 | Base de progression | Euros éligibles cumulés |
| 4 | Période | Saison sportive (1er juillet → 30 juin), le niveau atteint gardé jusqu'à la fin de la saison suivante |
| 5 | Arrondi | À l'Éclair inférieur, calculé en centimes |
| 6 | Validité des Éclairs | 12 mois après le dernier gain (aucune expiration sans affichage préalable) |
| 7 | Remboursement après dépense | Solde négatif autorisé, comblé par les gains suivants ; jamais de blocage du compte |
| 8 | Retrait partiel | Pas de gain avant la remise complète (Flaix ne dit pas les lignes remises) |
| 9 | Durée d'un bon | Jusqu'à la fin de l'événement choisi, sinon 7 jours |
| 10 | Buvette qui ne peut pas remettre | L'opératrice annule le bon depuis sa page → Éclairs rendus, motif journalisé |
| 11-13 | Assiette du 1 %, règlement, compensation | Ventes Flaix remises, corrigées des remboursements ; rapport mensuel ; facturation hors app (avis du comptable) |
| 14 | Campagnes | Plus tard, toujours avec financeur et plafond |
| 15 | Prix en Éclairs | Fixé par Break Eat à partir du coût de compensation ; le club choisit dans une fourchette |
| 16 | Sortie d'une buvette | Préavis ; bons déjà émis honorés ou rendus |
| 17 | Rôles | Remise : `OPERATOR` de la buvette ; corrections : `SUPER_ADMIN` seulement |

Tant qu'un point n'est pas tranché par Rémi, la règle correspondante n'est pas
activée (cahier § 26.2).

---

## 10. Risques

- **Équité** : sans flux poussé, un lieu entier peut ne rien gagner (Dôme).
- **Fraude** : bon rejoué (verrou + usage unique), capture partagée (QR
  renouvelé), opératrice qui remet sans valider (tableau des bons ouverts).
- **Réseau de stade** : pas de validation hors ligne.
- **Juridique et comptable** : valeur des Éclairs, TVA des produits offerts,
  contrat des buvettes — à valider par les professionnels (§ 25.3, fin).
- **Charge** : un crédit par remise, déjà lue par la surveillance Flaix — pas
  de nouvelle interrogation de Flaix en boucle (son contrat l'interdit).
