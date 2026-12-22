# BREAK EAT Domain Model

Version: V1 source of truth — updated 04/12/2026 (refresh token grace, push registration per account); 17/11/2026 (automatic opening, default
pickup points, invitations, « Au plus vite »). In case of doubt, `backend/prisma/schema.prisma` wins.

## Core Entities

### User

Represents a customer, operator or admin.

Required fields:

- id
- email
- phone optional
- displayName
- role
- organizationId optional
- createdAt
- updatedAt

Optional profile (06/12/2026, 1.7.148): `avatarId` (a stable id of an avatar
bundled in the app; the locked ones are refused by the server), `genre`
(`GenreClient`: FEMME, HOMME, AUTRE, NON_DIT), `anneeNaissance` (the year
only), `profilCompleteLe` (the welcome sheet was answered or put off: it is
not shown again), `avatarsDebloques` (06/12, 1.7.151: locked avatars won by
exploits, ADR-0022 — written once and kept). All erased when the account is
deleted.

### Organization

Represents a company, venue operator or event owner.

Required fields:

- id
- name
- slug
- status
- settings
- createdAt
- updatedAt

Optional, since 30/11/2026 (consistent since 01/12: a known league of
another sport is refused): `sport` (« Football », « Hockey sur glace »…) and
`ligue` (« Ligue 1 », « Ligue Magnus »…). They pick the crest of an opponent
with an ambiguous name and rule out clubs of another sport
(`events/blasons.ts`, `LIGUES_CONNUES` maps a league to its sport).
`logoUrl` (and `Venue.photoUrl`) may now point to an image uploaded to the
bucket (ADR-0019): same field, the app does not tell the difference. An
uploaded logo has its plain background removed and its empty margins
trimmed by the console (1.7.103): only the crest itself remains.

### Venue

Represents a physical location.

Required fields:

- id
- organizationId
- name
- address
- timezone
- status

**Flaix fields on Venue.**

- `flaixEnabled`: Flaix sells and decides for this venue.
- `flaixFluxActif` (25/11/2026, false by default): the match feed is
  imported for this venue. It is switched on in the admin, venue by venue.
- `flaixFluxLuLe`, `flaixFluxErreur`, `flaixFluxErreurLe` (18/12/2026,
  1.7.174): the last time the feed was read (200 or 304) AND fully saved
  (since 1.7.177), the last error — reading or saving, in French, no
  technical detail — and its time. Shown to the
  club under its Flaix calendar.
- The Flaix short name of the venue (its id on the Flaix side) is what the
  feed URL is built from.

**Public shapes of a venue (01/12/2026).** The home LIST
(`GET /public/venues`, 1.7.111) carries no season and a bare Flaix link; the
venue SHEET (`GET /public/venues/:id`) carries the season (1.7.111). Both are
prepared once per set of venues / venue and access level, then shared for
15 s (1.7.112, 1.7.116); only the distance is per request. The customer's
identity is added only on the ORDER route
(`GET /public/venues/:id/evenements/:eventId/commande`).

Favourites (1.7.120) are kept per account on the phone and survive logout (they are the person's own choice, not private group data); the server copy is only sent for the logged-in account. Since 1.7.118 every app copy (home list, venue sheets) is stored per account and cleared on logout or account switch: a sheet may hold private group events. The app keeps the last 8 venue sheets on the phone for 12 h (1.7.117): shown at once, replaced by the server's answer, never used to decide an order.

### Venue operating mode

Phase 22. A Venue carries `operatingMode`:

- `EVENT_BASED` — stadium, arena, concert hall. Sales happen per match, each with
  its own schedule and catalogue. Flaix drives these.
- `PERMANENT` — restaurant, corporate catering, airport, theme park. Open every
  day, the menu barely moves, there is no "event" to speak of.

**Why the mode exists.** `Order.eventId` and `Cart.eventId` are required, and
eight tables hang off Event. A permanent venue still needs somewhere for its
orders to live — but asking an operator to create one event per day would be
absurd. So Break Eat creates, on its own, a single open-ended Event flagged
`isPermanentContainer`, ACTIVE from birth.

That container is invisible on purpose: excluded from event listings and from
org statistics, and rejected by every event mutation. Renaming or closing it
would strip the venue of its only anchor — no order could be placed, and the
failure would be unintelligible to the club.

Switching a venue to PERMANENT creates the container if missing. Switching back
to EVENT_BASED never deletes it: past orders are attached to it. It simply goes
dormant.

A partial unique index enforces one container per venue at the database level,
so two concurrent mode switches cannot silently produce two containers with
orders scattered between them.

### Event

Represents a time-bound ordering context.

Required fields:

- id
- organizationId
- venueId
- name
- startAt
- endAt
- status
- activeFeatureFlags

Status: `DRAFT` → `ACTIVE` ⇄ `PAUSED` → `ENDED`, or `CANCELLED`. On a BreakEat
venue (not Flaix, not the permanent container), **the server moves it
automatically** every minute: `DRAFT` (with at least one attached supplier) →
`ACTIVE` when ordering opens (`Venue.ordersOpenAt` on the event day, or its
start if earlier); `ACTIVE`/`PAUSED` → `ENDED` at `endAt` (ADR-0009). `ENDED`
only stops NEW orders; paid orders stay at the counter.

**Competition (30/11/2026).** `competition` (TEXT, nullable): « Coupe de
France », « Ligue Europa »…, shown under the opponent in the app. Typed by
the club, or read from the match name (`events/competition.ts`: known
competitions only, at the end or the start of the name); the Flaix import
fills it when empty and never overwrites it.

**Flaix-imported events (24-25/11/2026, ADR-0018).**

- `flaixEventId` (TEXT, the external Flaix id; unique per venue): set when
  the event came from the Flaix match feed.
  - Since 06/12/2026 (1.7.146): once such an event has started, leaving the
    feed means it was ended in Flaix; its `endAt` is brought to now (status
    unchanged; back in the feed, it gets Flaix's end again).
- `ordersOpenAt` (nullable timestamp): the opening time Flaix gives for this
  match (`commande.ouvreLe`).
  - When set, it overrides `Venue.ordersOpenAt` everywhere ordering opens
    (`common/helpers/fenetre-commande.ts`, `heureDOuverture`).
  - When null, the venue's time applies.
- `clickCollectIndisponible` (29/11/2026, false by default): the club ticked "Click & Collect indisponible" for this event (not enough attendance to run the service). No ordering; the app shows that message instead of an opening time.
- `flaixCommandeFermeeLe` (nullable): Flaix reported ordering **closed** (`commande.ouverte = false`) after its opening time. The import sets it, and clears it when Flaix reopens. While set, ordering is closed.
- On an imported event, name, times and ordering link are **owned by Flaix**:
  the server refuses to change them (`events.service.ts`, `GERE_DANS_FLAIX`).
- Visibility, pickup points, opponent and poster stay editable.

### Supplier

Represents a food, drink or merchandise operator.

Required fields:

- id
- organizationId
- eventId optional
- name
- status
- preparationZone

Called **« point de retrait »** in the venue console since 16/11/2026. Status:
`OPEN`, `CLOSED`, `PAUSED`, `OFFLINE` — **global**, not per event. Linked to
events through `EventSupplier`: attached **automatically** when either the
event or the supplier is created (OFFLINE excluded); detached (« désactivé »)
by hand, per event, and never re-attached by automation. Opened with its
event (only if `CLOSED`), closed at the event's end unless still used by
another running event or a permanent container (ADR-0009).

### PickupPoint

Represents a pickup location inside a venue or event.

Required fields:

- id
- organizationId
- venueId
- eventId optional
- supplierId optional
- name
- status

Called **« comptoir de retrait »** in the console. Required to pay. Each
event × supplier pair gets **one default pickup point named after the
supplier** when it has no active one (permanent container excluded); the
console only adds more (up to 4) for a large stand.

### OrganizationInvitation (16/11/2026)

A pending invitation for an **existing account** to join an organization
(ADR-0010). Fields: id, userId, organizationId, orgRole, supplierId optional,
invitedById, expiresAt (14 days), createdAt. Unique on
`userId + organizationId` (re-inviting replaces it). Accepting creates the
`OrganizationMember` and deletes the invitation in one transaction; refusing
or expiry deletes it. UUID keys.

### Category

Required fields:

- id
- supplierId
- name
- sortOrder
- status

### Product

Required fields:

- id
- supplierId
- categoryId
- name
- description
- price
- imageUrl optional
- status
- availableFrom optional
- availableUntil optional

### Stock

Stock is scoped by supplier and pickup point when applicable.

Required fields:

- id
- productId
- supplierId
- pickupPointId optional
- quantity
- isAvailable
- updatedAt

### Cart

Cart is temporary and belongs to a user or guest session.

Required fields:

- id
- userId optional
- guestSessionId optional
- eventId
- items
- selectedSlotId optional
- totals
- expiresAt

`selectedSlotId = null` means **« Au plus vite »**: prepared as soon as
possible (ADR-0011). The app always sends the choice before paying or
sharing the bill, `null` included, so an earlier slot is cleared and its
place released. The slot cannot change once checkout has started.

Every cart edit is written under a conditional lock (`status = OPEN`); at
freeze time the cart is re-read and compared with what the amount was
computed on (17/11/2026). A cart left in `CHECKOUT_PENDING` for **30 minutes**
is checked with Stripe: if the payment can no longer succeed it is cancelled,
the cart becomes `ABANDONED`, and its loyalty points, slot place and stock
are released.

### Order

Order is the critical business entity.

Required fields:

- id
- publicOrderNumber
- userId
- organizationId
- venueId
- eventId
- supplierIds
- pickupPointId
- slotId optional
- status
- paymentStatus
- itemsSnapshot
- totalsSnapshot
- auditTrail
- createdAt
- updatedAt

Phase 19/20 fields:

- estimatedReadyAt optional — expected pickup time, drives the live status in "Mes commandes"
- customerArrivedAt optional — set once when the customer announces their presence
- discountCents — loyalty discount applied, always `subtotal - discount = total`
- pointsRedeemed / pointsEarned — mirrors of the ledger, for reading an order without joining LoyaltyTransaction

Orders must use snapshots for items and totals. Never depend on mutable product data to render historical orders.

`customerArrivedAt` records a fact, not a state: it never changes `status`. The
stand alone drives the lifecycle — a customer standing at the counter does not
make an order ready. Setting it is idempotent; a second announcement is a no-op.

### Payment

Required fields:

- id
- orderId optional
- stripePaymentIntentId
- status
- amount
- currency
- failureReason optional
- createdAt
- updatedAt

### Slot

Required fields:

- id
- eventId
- supplierId optional
- pickupPointId optional
- startAt
- endAt
- capacity
- currentLoad
- status
- source

`source` must indicate whether the slot came from manual config, default rules or Flaix.

A **customer** can only choose a slot that is `OPEN`, **not over**
(`endAt > now`), of the same event, and of the same supplier when it has one
(`assertCreneauCompatible`). The public list hides finished slots. A counter
or Flaix may still attach an order to a slot it has just closed. Slots are
**never shown** for a Flaix venue (Flaix owns them).

### LoyaltyAccount

A customer's point balance **with one club**. Phase 20.

Required fields:

- id
- userId
- organizationId
- balance

Since 06/12/2026 (1.7.144) the club console no longer shows these Venue
settings (they misled: the per-venue Rewards programme is `RewardsProgramme`);
the columns stay and only the BreakEat Stripe checkout reads them.

Scope is deliberately split from configuration: the programme is **configured on
the Venue** (`loyaltyEnabled`, `loyaltyPointsPerEuro`, `loyaltyPointValueCents`)
because the club decides its own rates, but the **balance lives on the
Organization** so points follow the club rather than a building — a customer
keeps them from one event to the next.

`balance` is a cache. The truth is the sum of the ledger below; the two are
always written in the same transaction, never one without the other.

### LoyaltyTransaction

Append-only ledger of point movements. Phase 20.

Required fields:

- id
- accountId
- orderId
- kind — EARN or REDEEM
- points — positive on EARN, negative on REDEEM
- balanceAfter — the account balance once this movement was applied
- createdAt

Rules:

- Unique on `(orderId, kind)`. An order credits at most once and debits at most
  once, so a replayed transition has no effect.
- Entries are never updated or deleted. A correction is a new movement.
- `balance` must always equal the sum of `points` for the account. Any code
  touching the balance uses a database-side `increment` / `decrement`, never a
  read-then-write of an absolute value — concurrent orders would otherwise lose
  a movement or spend the same points twice.
- A redemption always leaves a payable minimum on the order (see
  `MIN_PAYABLE_CENTS`): points reduce a bill, they never settle it entirely,
  because the payment provider rejects amounts below its floor.

### Flaix order tracking (24-26/11/2026)

A Flaix order is **not** an `Order`. Flaix sells it; BreakEat only follows
it (ADR-0015).

**SuiviCommandeFlaix** (`suivis_commandes_flaix`): one row per Flaix order a
customer's app asked to follow.

- Key: `jeton`, the Flaix public token. It is an access right: never logged,
  never returned to another customer.
- « Ready early » (15/12/2026, 1.7.167, ADR-0028): `retraitPrevu` (pickup
  time promised at order, Flaix list), `retraitAffiche` (last time shown by
  Flaix BEFORE ready), `preteLe` (when our server saw ready), `avanceMinutes`
  (lead computed once at ready; null = nothing to say, under 3 min, late or
  no time). All nullable.
- Fields:
  - `userId`, `numero` (shown at the counter), `pointDeRetrait`,
    `passeeLe` ;
  - `etat` (normalised Flaix state: `queued`, `assigned`, `preparing`,
    `ready`, `delivered`, `cancelled`) ;
  - `preteAnnoncee` and `essaisAnnonce` (the "ready" push, 3 tries max) ;
  - `remiseLe` (when we saw it handed over) ;
  - `termine`, `prochaineLecture` (next poll) ;
  - `lieuFlaix`, `evenementFlaix`, `relanceNoteLe` ("Note ta commande"
    sent once, 10 min after hand-over; also the claim that stops a second
    send) ;
  - `essaisRelanceNote`, `relanceNoteApres` (30/11/2026, migration
    `20261130b_relance_note_reprises`): a failed reminder releases its claim
    and is retried at most 3 times (+2 min, +10 min), then given up.
- `preteAnnoncee` goes back to `false` when Flaix moves a "ready" order back
  to a known earlier step (queue or preparation): the real "ready" is
  announced again (30/11/2026).
- Index `(termine, prochaineLecture)` drives the 15-second loop.

**LiveActivityFlaix** (`live_activities_flaix`): one iOS Live Activity of a
followed Flaix order.

- Fields: `jeton` → SuiviCommandeFlaix, `userId`, `activityId`
  (`flaix-<jeton>`), `pushToken` (APNs, unique), `status`.
- `etatEnvoye`: the last widget state the iPhone really received. While it
  differs from the current state, the server pushes again. This covers an
  APNs error, and an activity registered after a state change.
- It is kept **apart** from the BreakEat `LiveActivity` table on purpose.

**BonPartage** (`bons_partages`, 22/12/2026, 1.7.180, ADR-0032): the link a
customer sends so someone else collects the order.

- Key: `code`, 12 random characters — an access right, never logged.
- Exactly one of `orderId` (BreakEat `Order`, UUID) or `jetonFlaix`
  (`SuiviCommandeFlaix`), checked by the database; one link per order.
  Deleted with the order, the Flaix follow-up or the user.
- Frozen at creation: `numero`, `lieu`, `pointDeRetrait`, `articles`
  (`[{ nom, quantite }]`, no price), `passeeLe`.
- The public page reads the live state from `Order.status` or
  `SuiviCommandeFlaix.etat`; it answers until 2 h after pickup, 12 h after
  the order at most (410 after).

**NoteCommandeFlaix** (`notes_commandes_flaix`): the customer's rating of a
Flaix order.

- Key: `jeton`. One rating per order.
- Fields: `stars` (1-5) and `comment` (1000 characters, both bounded by the
  database).
- `numero`, `pointDeRetrait`, `lieuFlaix` and `evenementFlaix` are frozen
  at rating time, so the club can read its ratings.
- Which club it belongs to (22/12/2026, 1.7.182): the same rule as a Flaix
  sale (`chargerRattachement`) — by the imported match, else by the venue;
  a match or venue id held by two of our venues gives no club.

All three tables use UUID foreign keys to `users` and cascade on account
deletion.

### Rewards — Éclairs per venue (05/12/2026, 1.7.143, ADR-0021)

- `SuiviCommandeFlaix.totalTtcCentimes`: the order's TTC total as Flaix
  returns it (`total.ttc`, euros → cents), kept when the tracking is created and
  filled in later if it was missing.
- `SuiviCommandeFlaix.totalHtCentimes` (08/12/2026, 1.7.157, ADR-0026): the
  order's total before tax, computed from the Flaix lines rate by rate
  (`montants-commande-flaix.ts`); null when a line has no readable VAT rate.
  The back-office revenue (TTC, HT, order count) adds every tracked Flaix
  order not cancelled, refunded, failed or expired (`ETATS_FLAIX_SANS_VENTE`).
- **A counted Flaix sale** (14/12/2026, 1.7.164, `flaix/ventes-flaix.ts`): a
  `SuiviCommandeFlaix` DELIVERED (`remiseLe` set), not in
  `ETATS_FLAIX_SANS_VENTE`, placed since 01/12/2026 (or `VENTES_FLAIX_DEPUIS`).
  It belongs to a club through `Event.flaixEventId` (imported match), else
  `Venue.flaixVenueId` when only one venue carries it; ambiguous → no club.
  Never from a TEST venue: since 1.7.184 (ADR-0033) `Venue.lieuDEssai`,
  set by the super admin; with `Venue.essaiJusquAu`, only orders placed
  BEFORE that date are excluded (the venue "went live" then). Applies to
  BreakEat `Order`s (`perimetreCa`) and Flaix sales alike —
  `common/helpers/lieux-d-essai.ts`. (1.7.165–1.7.183: a list of names.)
  Counted in the back-office revenue, the club's customers and audience, and
  a separate `flaix` block of the club and match statistics.
- `RewardsProgramme` (`rewards_programmes`): one per venue (`venueId` unique) —
  `nom` (1-40 characters), `eclairsParEuro` (1-1000, default 10), `ouvertLe`
  (null = closed). Re-opening keeps the opening date.
- `RewardsPortefeuille` (`rewards_portefeuilles`): one per customer × venue ×
  season (`saison` « 2026-2027 », July → June, Paris time); `eclairs` = balance.
  It CAN be negative (16/12/2026, ADR-0021 revised): a remise undone in Flaix
  after the Éclairs were spent is taken back anyway — a debt that later gains
  pay first. Available is never negative; the customer reads it as
  `aRattraper`, never as « -200 ».
- `RewardsMouvement` (`rewards_mouvements`): immutable ledger — `GAIN`,
  `ANNULATION`, `CORRECTION` (signed Éclairs, balance after, order number,
  TTC amount, reason).
- `RewardsCreditCommande` (`rewards_credits_commandes`): primary key = the
  tracking's `jeton` (cascade with it), so an order credits **once**. `etat`:
  `CREDITEE`, `ANNULEE` (remise undone; re-credited if it comes back),
  `IGNOREE` with `raison` (`LIEU_INCONNU`, `PROGRAMME_FERME`, `AVANT_OUVERTURE`,
  `TOTAL_INCONNU` — noted once, never credited later).
- Rule: Éclairs = `floor(cents × eclairsParEuro / 100)`, credited when the Flaix
  operator marks the order « remise », to the venue found by the imported
  event (`Event.flaixEventId`), else by `Venue.flaixVenueId`; ambiguous → none.
  The customer never credits anything. Separate from `LoyaltyAccount` (phase 20).
- **Step 2 (06/12/2026, 1.7.145, ADR-0021 point 4 bis) — Éclairs are SPENT.**
  `RewardsPalier` (`rewards_paliers`): a total of Éclairs (unique per
  programme, 1-1 000 000), `nom` (1-40), `couleur` (#RRGGBB or null), up to
  12 per venue. `RewardsProduit` (`rewards_produits`): 1-6 products to choose
  per tier (`nom` 1-60, optional https `imageUrl`). The console replaces all
  tiers at once.
- **VOLT (06/12/2026, 1.7.152, ADR-0023).** `RewardsPalier.blasonUrl` (https,
  optional): the badge the club uploads for the tier. `RewardsBlason`
  (`rewards_blasons`): a badge EARNED by a customer at a venue, unique per
  (user, venue, threshold `eclairs`), with copies of `nom`, `couleur`,
  `blasonUrl` and the `saison` it was earned in; written when the venue
  screen is read and the season's EARNED Éclairs (credits `CREDITEE`) reach
  the threshold; never removed (spending, tier changes). `User.codeMembre`
  (`users.code_membre`, unique, 9 chars): the VOLT card code, created on
  first read, cleared on account deletion. The card only identifies.
  The « fête des Éclairs » (07/12, 1.7.153, ADR-0024) adds nothing to the
  model: the app compares the balances of `GET /rewards/me` with the last
  ones it showed (kept on the phone) and celebrates a rise.
  The app's minimum version (07/12, 1.7.155, ADR-0025) adds no table: one
  `AppSetting` row, key `version_app`, scope GLOBAL, value
  `{ ios: { minimale, conseillee }, android: { minimale, conseillee }, message }`
  (native build versions such as « 1.1.6 », or null).
- **VOLT CLUB (08/12/2026, 1.7.159, ADR-0027).** Player cards per venue and
  season. `VoltCarte` (`volt_cartes`): `nom`, optional `numero`, `poste`,
  https `imageUrl`, `rarete` (`COMMUNE` | `RARE` | `LEGENDAIRE`), `ordre`,
  `archivee` (a card someone earned is archived, never deleted by the club),
  `niveauId` (the one level that gives it, or null). `VoltDefi`
  (`volt_defis`): a club challenge (`nom`, `ordre`) with 1-5 `VoltDefiNiveau`
  (`volt_defi_niveaux`: `rang` 1-5, `brique`, `seuil` — euros in cents),
  done in order — called « missions » for the club and the customer (Rémi,
  08/12, 1.7.160); at most 6 cards per challenge. `VoltCarteGagnee`
  (`volt_cartes_gagnees`): unique per (user, card), with `venueId`,
  (the app keeps, per venue, the ids of cards still to reveal on the phone —
  `volt_club_a_reveler:<venue>` — 1.7.161; a display state, not data),
  `saison`, `gagneeLe`, and `revendueLe` / `eclairsRevente` once sold back.
  Written when the customer reads the album, from the season's credited
  Flaix orders at that venue (match = `evenementFlaix` → `Event.flaixEventId`).
  `RewardsProgramme.reventeCommune` / `reventeRare` / `reventeLegendaire`:
  Éclairs paid per rarity (0 = not bought back); a sale writes a
  `RewardsMouvement` of type `REVENTE_CARTE`, not counted for badges.
  Club images (15/12/2026, 1.7.168, ADR-0029): `RewardsProgramme.fondCollectionUrl`
  (the background behind « VOLT CLUB » in the app; null = black) and
  `VoltDefi.imageUrl` (the challenge block; null = orange gradient), https only.
- `RewardsUtilisation` (`rewards_utilisations`): a reward the customer asked
  for. `ACTIVE` = its Éclairs are SET ASIDE for 15 minutes (available =
  balance − set aside; nothing debited); `REMISE` = the operator handed it
  over → the balance is debited and a `DEPENSE` movement written
  (`utilisationId` unique: one per reward); `REFUSEE`, `EXPIREE`, `ANNULEE`
  (by the customer) → nothing debited. Product and tier names and cost are
  copied (the club may change its tiers). One `ACTIVE` per wallet (partial
  unique index). Holds the QR `secret` (never leaves the server) and a 6-char
  `codeCourt`. A `DEPENSE` can be blocked if the balance fell since (an
  `ANNULATION`): the operator then refuses.
  Since 16/12/2026 (1.7.171, ADR-0030) a counter phone that scans the VOLT
  card writes a `REMISE` directly (no `ACTIVE` step): `remiseParComptoirId`
  (the phone) instead of `remiseParId`, and `cleComptoir` (unique: one
  deduction per tap, even tapped twice).
- `RewardsComptoir` (`rewards_comptoirs`, 16/12/2026, ADR-0030): a counter
  phone of a venue, authorised from the console without an account. `nom`,
  `jetonHash` (SHA-256 of the token kept in the phone's browser; the token
  itself is never stored), `dernierUsageLe`, `retireLe` (removed by the club).
  The pairing QR lives on `RewardsProgramme.appairageHash` /
  `appairageExpireLe` (30 min). `User.carteSecret`: the per-customer secret
  of the rotating card QR (30 s windows), erased with the account.

### RefreshToken — rotation with a 60 s grace (04/12/2026, ADR-0020)

Table `refresh_tokens`: `tokenHash` (SHA-256 of the token, never the token
itself), `userId`, `expiresAt` (7 days at creation).

- Each `POST /auth/refresh` issues a new pair. The old row is no longer
  deleted: its `expiresAt` is brought down to **now + 60 s**, once (a replay
  inside the grace does not push it further). A lost answer on a stadium
  network can thus be replayed; after 60 s, the old token is refused.
- Logout and account deletion still delete the rows.
- Access tokens (JWT, 15 min) are not stored.

### PushToken — one registration per account (04/12/2026)

The app registers its token once per account (`POST /push-tokens`). A token
registered by a previous account after an account change is withdrawn
(`DELETE`), and a withdrawal that fails on logout is retried later from the
phone. The server row is unchanged; only the app's lifecycle changed
(1.7.122-1.7.123).

### PushToken — Android "Commandes" channel (26/11/2026)

`canalCommandes` (boolean, false by default): this device created the
Android notification channel `commandes` (high importance, sound, banner).

- Order notifications set `channelId: 'commandes'` **only** for such tokens.
  An unknown channel id makes Android drop the notification.
- An older app that registers without the field leaves the value untouched.

### BlasonClub (29/11/2026)

The crest library of opposing clubs, kept by the SUPER_ADMIN.

- Table `blasons_clubs`.
- Fields: `id` (UUID), `nom` (unique), `alias` (TEXT[], other spellings), `logoUrl`, `ligue` (nullable).
- `ligue` resolves a name present in two leagues (Angers, Nice and Marseille exist in Ligue 1 and Ligue Magnus). The lookup uses the host's league; if it is still ambiguous, no crest is set.

How it is used:

- Matched by normalised name (accents, case and punctuation ignored) against an event's opponent.
- The opponent is read from the event name when Flaix gives none ("Gap vs Rouen").
- It only fills an EMPTY opponent or crest, never one a club set by hand.
- Known leagues (1.7.114): football Ligue 1, Ligue 2, Ligue 3, National, Arkema Première Ligue; ice hockey Ligue Magnus, Division 1, Division 2 (plus basket, rugby, handball, volley). The back-office library is filtered by sport (deduced from the league) then by level.
- Served light (1.7.113): a crest that is a Wikimedia ORIGINAL is sent to the app as its 250 px thumbnail once that thumbnail answered; the stored link is unchanged.

## Relationship Rules

- One organization has many venues.
- One organization has many events.
- One event belongs to one venue.
- One event can have many suppliers.
- One supplier can have many products.
- One supplier can have many pickup points.
- One order belongs to one event.
- One order can contain products from multiple suppliers only if the multi-vendor flag is enabled.
- One order must have one customer-facing pickup point.
- One supplier belongs to one organization (one club) and is attached to its
  events through `EventSupplier`.
- One account has at most one pending invitation per organization.
- One customer has at most one loyalty account per organization.
- One loyalty account has many loyalty transactions.
- One order produces at most one EARN and one REDEEM transaction.

## Audit Trail Rules

Every order must store an append-only audit trail:

- actor type: system, user, operator, admin, flaix;
- actor id optional;
- previous state;
- next state;
- reason optional;
- timestamp;
- metadata optional.

Never overwrite the audit trail.

