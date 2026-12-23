# BREAK EAT Design System

Version: V1 source of truth

## UX Direction

The product must feel:

- premium;
- instant;
- fluid;
- operationally reliable;
- modern without visual noise.

Reference feel:

- Uber Eats for ordering clarity;
- Burger King for mobile simplicity;
- Apple for smoothness and polish;
- operations dashboards for density and speed.

## Mobile UX Principles

- Mobile-first.
- Fast checkout.
- Sticky cart.
- Skeleton loading.
- Smooth navigation.
- Clear pickup timing.
- Strong order status feedback.
- Smart event switching.
- Favorites and reorder when enabled.

## Operator UX Principles

Operator dashboards are work tools, not marketing pages.

During rush, the UI must:

- reduce distractions;
- use large interaction targets;
- make order status obvious;
- support fullscreen kiosk mode;
- keep realtime status visible;
- surface recovered orders clearly;
- avoid decorative complexity.

## Mandatory Components

- Button
- ProductCard
- DashboardOrderCard
- Modal
- BottomSheet
- NotificationBanner
- SlotSelector
- Timeline
- SkeletonLoader
- StatusBadge
- RealtimeIndicator
- StickyCart
- EmptyState
- ErrorState

## Visual Rules

- Prefer clarity over decoration.
- Use restrained color.
- Avoid heavy animation during rush.
- Do not hide critical actions behind complex gestures.
- Loading states must be immediate.
- Critical states need strong contrast.
- Public screens must be readable from distance.

## Dashboard Status Language

**Red = the order is stopped before the event ends** (Rémi, 18/12/2026):
cancelled, suspended, link missing, « Click & Collect indisponible », and
since 1.7.174 « Commande fermée » (console and app — Flaix is not named,
Rémi 18/12; app
`danger` #c2251f on #fdecea). **Grey = the normal end** (« Terminé »).
Orange stays « something is coming » (« La commande ouvre à 08:00 »).

Use consistent labels:

- New
- Accepted
- Preparing
- Ready
- Picked up
- Recovered
- Cancelled

## Public Screen Privacy

Public screens may show:

- public order number;
- preparation status;
- ready status;
- pickup point;
- grouped product summaries when needed.

Public screens must not show:

- customer full name;
- phone;
- email;
- payment details;
- private notes.


## The order ticket — « Mes commandes » (validated by Rémi, 30/11/2026)

Reference board: the private canvas « Mes commandes — design final »
(`Design final` and `Les liens du ticket, cas par cas`). Code:
`apps/mobile/src/screens/order-history.screen.tsx` (one `Ticket` component for
BreakEat and Flaix orders).

- **Page**: cream background `#F5EEE4`, white tickets, 28 px between tickets.
  Two tabs only — **En cours** (opened by default) and **Récupérées**.
  Since 05/12/2026 (1.7.140, Rémi), « Récupérées » is **one thread by order
  date**, most recent first: picked-up, cancelled and returned orders follow
  each other, with no section title — each ticket says what it is
  (« Annulée » in red, grey stub, struck number). Nothing in progress: « Aucune commande en cours », « Trouver un lieu »,
  « Voir mes commandes récupérées ».
- **Ticket body**: « Lieu · date » (always the date), the counter name, then:
  - **in progress — « le fil dit tout »** (proposal D, chosen by Rémi on
    04/12/2026, `components/suivi-etapes.tsx`): « Retrait à 15:41 » and the
    price on one line, then the step rail — receipt, bar, flame, bar, check
    (20 pt rounds, 3 pt bars) — with the step word on the right:
    « Envoyée » (`JAUNE_TEXTE`), « En préparation » (`orangeDark`), « Prête ! »
    (`#15803D`). Done steps are filled in their colour (yellow, orange,
    green), the next ones are white with a beige outline. Motion only where it
    means something: the flame sways while preparing, green dashes move
    towards the check, the check pops in once; nothing moves under « reduce
    motion ». The rail is hidden from screen readers. « En préparation » (Rémi,
    04/12, restored on 22/12 after a spell as « Préparation »): the rail keeps
    104 pt at least; at 375 pt the word goes under the rail, at 393 pt it fits
    on the line;
  - **finished**: the state (icon + label in its colour) and the price on
    one line.
- **Stub (talon)** on the right carries the number. While in progress:
  « AU COMPTOIR · 1015 · Montre ce numéro », coloured by state — yellow
  `#FACC15` with dark text (received), orange `#FD4000` (preparing), green
  `#16A34A` (ready). The number is 40 pt in progress, 30 pt once finished,
  shrinking only when it is longer than four characters (computed in
  `lib/taille-numero-talon.ts`, never `adjustsFontSizeToFit`: iOS shrank
  « 1003 » to ~8 pt, 04/12/2026).
- **Cut line**: dashes drawn one by one (`#CDB89E`), passing through the
  CENTRE of the top and bottom notches (22 px, page colour).
- **Collected**: the stub is TORN OFF along the cut line — two pieces 7 px
  apart, jagged edges (page-coloured rotated squares), the stub tilted
  (3° or −2°, fixed per order), white with the number in black.
- **Cancelled**: grey stub `#F1ECE6`, price and number struck through, no link.
- **Links, never bands**: an icon + an orange label (`orangeDark`) inside the
  ticket. In progress: « Voir le détail » (26 pt high, 44 pt to the finger through `hitSlop` — less white under the rail, 04/12). Collected: « Note ta commande »
  (empty star) and « Voir le reçu »; once rated, the given stars replace
  « Note ta commande ». « Je suis arrivé » and « Y aller » are not in the list
  (the plan stays in the order detail).
- **Screen readers** (Codex audit, 30/11): the whole ticket is one button
  (it opens the detail), so iOS reads it as ONE element. The links inside a
  collected ticket are therefore also offered as **accessibility actions**
  (« Note ta commande », « Voir le reçu »), and the given rating is in the
  label. Dashes, notches and teeth are hidden from screen readers. To check on
  a phone with VoiceOver and TalkBack.
- **« Reçue » became « Envoyée »** on the ticket (04/12/2026, 1.7.129) and « Commande envoyée » in the Live Activity text (1.7.130). The Dynamic Island word « Envoyée » and the **yellow** accent (#CA8A04) of a sent order are native: build 1.1.6.
- **Lock-screen Live Activity (1.7.131, build 1.1.6)**: the ticket's step rail replaces the gauge — 22 pt rounds (receipt #FACC15 with ink icon, flame #FD4000, check #16A34A, white icons), 3 pt bars (#EEE5D9 to come, green dashes while preparing), word on the right (« Envoyée » #CA8A04, « En préparation » #DA3702, « Prête ! » #15803D). Static: Live Activities cannot loop animations. The logo sits on the white card with **no tinted disk**. The countdown reads « 12:30 min » over « avant retrait » (it is minutes:seconds, not a clock time). No countdown at all for a Flaix order (no live estimate from Flaix).

- **Empty « En cours » tab, since 1.7.154 (07/12/2026)**: a **burger, a soda and a hot-dog drawn in line** (`trio-snack.tsx`): anthracite stroke (`THEME.ink`, 2.4, round caps, white fills to hide what passes behind), orange touches only (cheddar, lid and straw, mustard, the brand éclair on the cup's band), solid patty; with a soft ground shadow; **since 1.7.156 at 70 % (`ECHELLE_TRIO`) and still** (they used to float — Rémi: « trop gros »); hidden from the screen reader. Rémi: classic, not 3D emoji, not childish — the kraft bag below doubled the bag of the tab bar. *Before (1.7.132 → 1.7.153)*: a drawn **kraft paper bag** (#C8955C body, #B07D45 fold, #8A5A2B handles, the brand's orange lightning on it) floats gently on the white card (5 pt up and down, 1.4 s each way) over a soft ground shadow. No tinted disc behind it (Rémi: « sans le contour rond orange pastel »). Still if the phone asks to reduce motion; hidden from screen readers. `components/sac-kraft.tsx`.
- **Ratings in the consoles (1.7.132)**: each rating reads « Lieu · Buvette » (« Le Dôme de Marseille · Buvette J »), in the club console and the back-office.

## Sending the voucher to someone (22/12/2026, 1.7.180, ADR-0032)

- **On the ticket**: « Envoyer à un proche » (paper-plane outline, `orangeDark`)
  under « Voir le détail », on every order still to collect. When the order
  is **ready**, a pill under the ticket — `#FFF1E8` background, `#FFD3BD`
  border, `orangeDark` text — says « Quelqu'un d'autre la récupère ?
  Envoie-lui le bon. ». The phone's own share sheet opens; no custom one.
- **The public page** (`screens/bon.screen.tsx`, `/bon/<code>` on the web,
  no account): cream `#FAF6F2`, column 480 max; the orange B (`logo-mark.png`
  tinted, never on a white square) and « BreakEat »; a state card in the
  ticket's colours (yellow « Commande envoyée », orange « En préparation »,
  green « Prête ! », grey `#8A817B` « Déjà récupérée » / « Commande annulée »);
  the ticket with its stub and number; « Où la récupérer »; « Dans le sac »
  (quantities in `orangeDark`, never a price); the app invitation. Closed:
  « Ce lien n'est plus valable », with nothing about the order.
- **Console « Avis clients »** (1.7.187): the only direct menu entry,
  under « Pilotage », same pill style as a section; red count pill (red on
  white when active). Dashboard banner: orange tint, orange border, star
  square, « N nouveaux avis clients » + « Voir les avis → ». Shown only
  when there is something new.
- **Menu badge « Avis clients »** (back-office, 1.7.185): a red pill
  (white on orange when the item is active) with the count of reviews
  since the last visit; nothing at zero, « 99+ » above.
- **« Lieu réel ou lieu d'essai »** (back-office, club page, 1.7.184):
  a pill per venue — orange « Lieu d'essai — aucune de ses commandes ne
  compte », green « Passé en réel le … — les commandes d'avant ne comptent
  pas » ; primary « Passer en réel maintenant », secondary « … à une date »,
  a discreet underlined link for the rare « Ce n'était pas un lieu d'essai »
  (with a confirmation). Dates in Paris time, « 27/12/2026 à 18:00 ».
- **The link preview** (WhatsApp, iMessage, 1.7.183): « Commande n° X à
  récupérer », venue — pickup point, and the app icon as a **200 × 200
  thumbnail** (`assets/apercu-lien.png`): from 300 px up, WhatsApp shows it
  full width, too big (Rémi, 22/12).

## A venue's picture (30/11/2026)

- The venue PHOTO fills the « près de toi » card (`cover`) — unless its real
  proportions say it is a logo (between 4:5 and 5:4) or are far from the card
  (`cadrageDeLaPhoto`, `lib/visuel-lieu.ts`): then it is shown whole,
  centred, 72 % of the frame, on WHITE (most logos have a white background).
- A favourite tile: a logo (or a logo-shaped photo) sits free; a photo keeps
  ITS shape — a 40 px high frame at its proportions (3:4 to 16:10), rounded
  corners — never cut into a circle (01/12/2026, 1.7.105). While the picture is measured,
  or if it fails to load, the venue's initial in its round (1.7.106).
- A tight logo with a photo's proportions cannot be told from a photo: the
  club puts it in « URL du logo » and leaves the photo empty.
- **Logos stand alone** (1.7.103): an uploaded logo loses its plain
  background and empty margins — no white square, no frame, only the crest
  (like a crest library PNG). « À ne pas manquer » (1.7.104, proposal A chosen by
  Rémi on the private board « Accueil — logos sans fond et lieu lisible »):
  crests float with no ring (`VignetteEvenement sansRond`), the venue line is
  `orangeDark`, semi-bold, with a filled pin; a crest that fails to load shows
  the opponent's initials. The season calendar now drops it too (1.7.109): the chosen
  match is shown by the tile's outline, and its card (order, opening time)
  sits right under the ROW of the chosen tile, never at the end of the month. Orange text must be `orangeDark` (#DA3702, 4.6:1) or darker:
  the bright #FD4000 is only 3.6:1 on white.
- **The customer's avatar** (05/12/2026, 1.7.142, Rémi chose initials):
  `components/avatar-client.tsx`. A signed-in customer never sees an empty
  silhouette (it read as « not signed in »): their initials (first name +
  last name, else the display name's first and last words, else the e-mail's
  first letter) on a round — **white with orange letters** on the orange home
  band (38 pt), **orange with white letters** on the profile card (72 pt).
  The grey silhouette stays only when nothing is readable. A personal photo
  comes with build 1.1.7 (native photo picker).
- **Chosen avatars** (06/12/2026, 1.7.148): `lib/avatars.ts`, images in
  `assets/avatars/`. A chosen avatar replaces the initials on the same round
  (the picture is cropped at 116 % so the drawing fills the round). The grid
  (`components/choix-profil.tsx`): 4 per row, the chosen one ringed in orange
  with a check; the locked ones faded with a dark lock badge. Genre as pills
  (orange when chosen; touching it again removes it). The welcome sheet
  (`bienvenue-profil.tsx`) is a bottom sheet: avatar, genre, year, a privacy
  note, « C'est parti » and « Plus tard ».
- **Rewards** (05/12/2026, 1.7.143, step 1 — Rémi is designing the final
  screen): on the venue screen, a pill « ⚡ 1 660 Éclairs » (« Rewards » for a
  visitor) in the band's pills; next to the home avatar, a **white round
  button (38 pt) with an orange `flash` icon** → « Mes Éclairs », shown only
  when at least one venue has opened its programme. The venue's Rewards
  screen: an **orange hero card** (white round with the éclair, total in
  44 pt extrabold white, « Éclairs », venue · season), then white cards
  (« Comment gagner », history: gains in `orangeDark`, reversals in
  `inkSoft`). Thousands with a narrow no-break space (« 1 660 »).
- **Rewards, step 2** (06/12/2026, 1.7.145 — inspired by Kingdom's structure,
  Rémi: « l'icône flotte dans le vide »): **icons have no round background**;
  they float with a soft drop shadow (`textShadow` on the Ionicons glyph). The
  home éclair is now a white floating `flash` (26 pt) on the orange band (the
  avatar keeps its round). Venue Rewards screen: orange hero (golden `#FFD84D`
  floating éclair + available total 48 pt extrabold, « + 300 mis de côté »),
  the **frise** (white rail, white progress, tiers evenly spaced: golden éclair
  when reached, small white padlock otherwise, threshold under each), « Plus que
  40 Éclairs pour « … » ». A white card with an orange border for the reward in
  progress. Tiers: header (éclair in the tier colour or grey padlock, threshold
  extrabold, name, « encore 140 »), then horizontal **product cards** (148 pt,
  radius 20, tier colour, product image or white floating icon, white pill
  button « Utiliser » in the tier colour; locked = 50 % opacity). « Ta
  récompense »: product name 28 pt extrabold, QR code on a white shadowed card,
  the code in 26 pt with letter spacing (« K7M Q2P »), countdown, « Annuler » as
  an underlined link. Operator page `/r`: one white card, big orange
  « Remettre » and an outlined « Refuser ».
- **Update screen** (07/12/2026, 1.7.155, `mise-a-jour-app.tsx`): a white sheet (radius 26, max 380 wide) with the yellow éclair (still since 1.7.156), « Mets à jour BreakEat » (Raleway extrabold 22), one sentence naming the store, the optional message, a full-width orange pill « Mettre à jour » and a text link. Mandatory: the veil is full orange and the link is « J'ai une commande en cours »; recommended: a dark veil and « Plus tard ».
- **VOLT card, restyled** (07/12/2026, 1.7.154, `carte-volt.tsx`): radius 24; diagonal gradient `#FF7A1F` → `THEME.orange` → `#D42E00`, a yellow radial glow (`#FFD233`, 55 % → 0) behind the éclair, a white top sheen (16 % → 0), a 190 pt éclair watermark (white 7 %, rotated 14°). The QR code is **white with no background** on a darker veil (`rgba(90,16,0,0.32)`, radius 16) inside four white viewfinder corners; tapping it opens the **scan mode**: a white sheet, black-on-white QR at 230 pt and the code (inverted QR codes are not read by every camera). The VOLT word's yellow relief is now 0.09 of the size (was 0.22).
- **Motion rule, since 1.7.156 (07/12/2026, Rémi)**: **the éclair never moves** — `eclair.tsx` has no float any more (card, « Mon VOLT », venue screen, programme page, update screen). **Only the « Mes commandes » bag of the tab bar moves.** The Éclairs celebration keeps its entrance (it is the animation Rémi asked for on each gain). **VOLT card**: no « BreakEat » under the word VOLT. **Programme page** (« VOLT, comment ça marche »): the hero shows the yellow éclair (64) over the drawn word VOLT (`MotVolt`, 44) instead of a text title; it is reached from the profile (« VOLT, comment ça marche », flash outline icon, before « Aide & contact ») and from « Plus d'infos › » above the card — the « Comment ça marche » card is gone from a venue's VOLT screen.
- **Éclairs celebration** (07/12/2026, 1.7.153, `fete-eclairs.tsx`): full
  screen over a dark veil (`rgba(14,10,24,0.92)`); the yellow 3D éclair
  (170 pt) springs in, a yellow flash and 16 rays burst (yellow and orange,
  alternating lengths), a purple ring (`#A855F7` + `#D8B4FE`) orbits (a
  flattened circle rotating), sparks fly out (yellow, orange, lilac); then
  « +32 » in 68 pt extrabold `#FFE45C` with a hard orange shadow, « Éclairs
  gagnés », « chez … », a white « Super ! » pill. Closes by itself after 6.5 s.
  **The word VOLT** (`mot-volt.tsx`, Rémi's drawing): Anton, white, a yellow
  `#FFC400` extrusion made of offset copies (down-left), under the
  éclair on the card. **« Mes commandes » button**: a bag in the step colour
  (yellow / orange / green / blue) with the yellow éclair on it (white on the
  yellow bag) — **inverted since 1.7.162**, see below. Venue band: the VOLT pill is a yellow éclair + the number only;
  the event state (« Prochain événement… ») is plain white text, no pill.
- **VOLT** (06/12/2026, 1.7.152): the programme's name in the app (« Mon
  VOLT »). **The 3D éclair** (`components/eclair.tsx`) replaces every `flash`
  icon: the « Mes commandes » vector path with a gradient, a dark contour and
  an offset dark « tranche » for depth; `orange` on white, `jaune` on orange,
  `gris` for a closed programme; optional slow float (off with reduce
  motion). **VOLT card** (`carte-volt.tsx`): orange, radius 20, floating
  yellow éclair + « VOLT » + « BreakEat » on the left, white QR tile and the
  code (« JCW DZU T4N ») on the right; « Plus d'infos › » in `orangeDark`
  above it. **Badges** (`blason.tsx`): the club's image, else a pennant in
  the tier colour with a yellow éclair; to earn: dashed grey pennant with a
  padlock; shown on their step of the frise (the « Mes blasons » row was
  removed on 15/12/2026, 1.7.168: 34 px badge per step). Since 1.7.169 the
  balance and the frise sit on the page with no block (Rémi: one big orange
  block only, the VOLT card): figures in `THEME.ink` (48 ExtraBold), yellow
  éclair, rail `THEME.border` with an orange fill, step labels `ink` /
  `grey`; the orange block remains only for « Connecte-toi ». A debt (a Flaix remise undone after spending, 1.7.172) never shows as a negative figure: the balance reads 0 and one centred `inkSoft` line under it explains « tes 200 prochains Éclairs la compensent ». The counter phone pages (`apps/operator` `/comptoir`, `/c`, 16/12/2026, 1.7.171) use the same language: white rounded cards, one orange primary button, product tiles in their tier colour with a white « Remettre » pill, a green check for « remis », a pale red notice with a padlock for a read-only card. Since 1.7.170
  (16/12/2026) « Mon VOLT » has three fixed tabs under the header (pill
  segmented control: white surface, 1 px border, active tab orange with
  white text; count badge `grey`, « new cards » badge `ink`): « Ma carte »
  (card, balance, frise, rewards right below), « Collection », « Défis ».
  Calendar header: the éclair pill sits against the right edge
  (`marginLeft: 'auto'`), éclair 26, figures 19 ExtraBold white. Info page: orange hero,
  then white shadowed sections with an orange outline icon. Profile menu
  entries all carry an outline icon.
- **VOLT CLUB in the app** (08/12/2026, 1.7.161, `apps/mobile/src/components/volt-club/`): the same player card as the console (3:4, gradient frame per rarity drawn with `react-native-svg`); **locked** = photo faded to 16 % in the dark, a padlock in the middle, card at 78 % opacity; **sold** = 45 %; under 50 px wide (the entry's fan) the name band is dropped. The VOLT CLUB screen and entry are **dark** (`THEME.ink`) so the card colours stand out; missions: a numbered circle (orange = current, green check = done, grey padlock = later), an orange 8 px gauge with « 2 / 3 matchs ». **Reveal**: near-black veil, the card turns from edge-on to face (`rotateY` −90° → 0, overshoot), 14 rays in the rarity colours turn slowly behind it; still if « Reduce motion ».
- **« Mes commandes » label** (bottom bar, 08/12/2026, 1.7.161, Rémi): written on an arc under the raised button, like a smile, Raleway ExtraBold 11, letter-spacing 0.6, orange when active, `inkSoft` otherwise. Since 1.7.162 (Rémi, from a sheet of four curves) the arc is **concentric** to the button: radius 51, lowest point 51 px below the centre, so the word wraps around the round at an even distance and stays clear of the tracking ring (outer edge 38). (1.7.161 used radius 82: a mere smile.)
- **« Mes commandes » button, inverted** (08/12/2026, 1.7.162, Rémi: « le rond passe orange, le sac devient blanc et l'éclair dessus est orange de l'arrière-plan »): the **disc** takes the step colour (orange at rest and in preparation, yellow received, green ready/collected, blue refunded), the **bag is white** (white handle, no outline), the éclair on it is the disc colour, as if cut out of the bag (darker outline on yellow only). Ring, green wave, ✓ / ↶ badge and colour fades unchanged.
- **« Ready early » on the Flaix ticket** (15/12/2026, 1.7.167, ADR-0028): « Prête à **20:37** · ~~20:45~~ » (the announced time struck through in the stub grey `#8A817B`) and, under the step line, a green pill (`rgba(22,163,74,0.10)`, text `#15803D` Raleway Bold 12.5, orange `flash` icon 13) « 8 min d'avance ». Only while ready; never anything for a late order.
- **Club images in VOLT CLUB** (15/12/2026, 1.7.168, ADR-0029): the club's background covers the collection entry (radius 20) and the album header (radius 24) under a `rgba(20,16,14,0.5)` veil, white text kept; no image = `THEME.ink`. **Challenges** are 168 px rounded image blocks (radius 20) stacked with a 12 px gap: bottom darkened by an SVG gradient (0 → 72 % black), name Raleway ExtraBold 21 white, « Voir les missions ⌄ » / « Masquer ⌃ », the « 1 / 3 missions » pill top right (white 92 %; green with a check when done); no image = `THEME.orange` with a yellow éclair (110 px, −8°). A tap unfolds the missions under the image. Since 1.7.169 the blocks live in their own « Les défis » section of « Mon VOLT » (under « Mes cartes de collection »); the VOLT CLUB screen is the album only. **Éclairs** are yellow everywhere in Rewards; the calendar pill has no background (white figures, yellow éclair, 10 px left margin).
- **Header éclair, white and flat** (home band, 08/12/2026, 1.7.162, Rémi: next to an avatar, a yellow 3D éclair « peut vite faire dessin animé »): `eclair.tsx` teinte `blanc` — white, no gradient, no tranche — matching the white logo and avatar. Tapping it opens « Mes Éclairs », where the éclair stays **yellow and 3D**, as on every VOLT screen.
- **Console module with pill tabs** (08/12/2026, 1.7.163, `(admin)/rewards/page.tsx`, Rémi): « VOLT CLUB · Rewards » is ONE Configuration entry; under the page header, a row of pill tabs (selected: orange fill, white text; others: white with a border, `inkSoft`), then one grey sentence saying what the tab holds. Tabs: Rewards · Collection des cartes · Configuration VOLT CLUB. The selected tab lives in the URL (`?section=`).
- **« Mes cartes de collection »** (app, « Mon VOLT », 08/12/2026, 1.7.163): a section titled like « Ma carte » and « Mes blasons » (Raleway ExtraBold 19), under the balance; it holds the dark VOLT CLUB entry, or — no cards yet — a white shadowed card with an `albums-outline` icon and a sentence in `inkSoft` (never an empty gap).
- **VOLT CLUB player card** (club console, 08/12/2026, 1.7.160, `components/volt-club/carte-joueur.tsx`): trading-card format 3:4, photo full bleed (else the number, large and faint, on a dark slate gradient), number top-left, name and position on a dark gradient at the bottom, rarity in yellow. The 4 px frame says the rarity: silver gradient (common), gold (rare), iridescent pink-blue-green-gold (legendary). Archived cards are greyed. Our own design — nothing taken from Winamax. In the challenge editor, chosen cards are chips filled with their rarity gradient.
- **Highlighted section entry** (club console, 06/12/2026, 1.7.144): an entry
  marked `enAvant` in `lib/nav.ts` (Rewards) is the first card of its section
  page, full width, `orangeTint` background, orange border, « Nouveau » chip.
  One per section at most, or nothing stands out.
- **Filter chips** (back-office, 1.7.114): rounded chips, orange when active, with the count (« Football · 34 »); a second, smaller row for the level. Crests in the consoles are shown whole, never cropped into a circle.
- **No waiting on a venue** (1.7.113): touching a venue starts loading its
  sheet and crests; a venue seen in the last 10 min opens at once. Crests
  must stay light (a 44 pt tile): a Wikimedia original is served as a 250 px
  thumbnail; a heavy crest from another site is re-uploaded through the
  console, which shrinks it.
- **The home never waits empty** (1.7.112, 1.7.113): the last venues seen
  (6 h at most) show at once, then the server's list replaces them; the list
  waits for the position instead of flashing empty. A venue sheet preloads
  only its FIRST VIEW (photo, logo, next match's poster, 8 next crests —
  1.7.116); the rest loads as the screen shows it.
- **Favourites belong to the account** (1.7.120): switching account swaps the « Tes lieux favoris » row; a heart set while logged out joins the account that logs in.
- **A venue already opened never waits** (1.7.117): its calendar is kept on
  the phone and shows at once, even after the app was closed; the server's
  answer then replaces it silently. No spinner when a copy exists.
- **Uploaded pictures** (1.7.101): the console crops the venue photo to 16:10
  (the card's shape, a slider picks the kept part) and keeps the logo whole
  (512 px PNG); the preview shows exactly what the card will show.

## Crests and the season calendar (30/11/2026)

- A crest is shown **whole** in its circle (`contain`, 14 % padding, white
  background) — library crests are tight images, often taller than wide;
  `cover` cropped them. A sport match shows its crest before any poster.
- Under the opponent's name: the **competition** (« Coupe de France »…) in
  `orangeDark`; when one tile of the month has one, every tile of that month
  keeps the line, so tiles stay aligned.
- No opening hour known: say « La commande n'est pas encore ouverte », never a
  sentence with a missing value.

## The venue calendar — what it shows (Rémi, 04/12/2026)

- **Two months at a time (1.7.132)**: the screen builds only the first two months that have events; two more arrive as the finger nears the bottom (400 px before it), or at once if the screen isn't full. A « Voir les mois suivants » link (with a small spinner) stays below for screen readers.

- Only the **current month** (whole) and the months after it; past months are
  not shown (`aPartirDuMoisCourant`), except an event still open to orders.
- A concert poster **fills its calendar tile** (at most 120 pt high, the
  tile's image slot — restored on 05/12/2026, 1.7.141: the tile presents the
  event), and is shown **small** next to the title in the event card with the
  « Commander » button (44 pt high, in the crest's slot) — never full width
  there. A team crest stays 88 pt in its tile.
