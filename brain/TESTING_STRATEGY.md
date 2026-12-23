# BREAK EAT Testing Strategy

Version: V1 source of truth

## Priority

Testing must protect the primary KPI: zero lost orders during rush periods.

Tests are mandatory for:

- payment idempotency;
- order creation;
- order state transitions;
- stock decrement;
- slot allocation;
- realtime event emission;
- dashboard reconnect;
- Flaix fallback behavior.

## Unit Tests

Required for:

- order state machine;
- totals calculation;
- permission checks;
- feature flag resolution;
- slot capacity rules;
- slot choice rules (open, not over, same event, same supplier — `cart.service.spec.ts`);
- automatic opening / closing of events and pickup points
  (`ouverture-automatique.service.spec.ts`, 8 tests) and automatic attachment
  with default pickup point (`rattachement-buvettes.spec.ts`, 4 tests);
- organization isolation and invitations (`organizations.service.spec.ts`);
- Flaix decision mapping.

- venue picture framing (`lib/__tests__/visuel-lieu.test.ts`, 30/11): a
  logo-shaped photo is shown whole, a stadium photo fills the card, a photo
  always fills a favourite's round.

- crests by sport and league (`events/blasons.spec.ts`, 30/11): the league
  entered for the club wins, a club of another sport is never picked, a cup
  match between two leagues of the same sport keeps its crest.
- image upload (`images/*.spec.ts`, consoles' `preparer-image.spec.ts`, 30/11):
  an image is recognised by its header (never by its name), the shape and
  rights are checked before anything is stored, the crop maths. **Not run**:
  a real upload to a bucket, the canvas drawing in a real browser.

- Flaix call queue (`limiteur.spec.ts`, 30/11): a full queue refuses at once,
  an expired wait is removed and refused, a request served in time is never
  refused afterwards. Live Activities failing for good (integration): 205
  failing ones do not keep a later one waiting beyond one round.
- logo background removal (`preparer-image.spec.ts`): the edge background is
  removed, the white INSIDE the crest stays, a photo-like edge or an already
  transparent logo is left untouched.

- upload hardening (01/12): the audit's 12-byte fake JPEG, truncated files,
  a wrong PNG CRC, a lying RIFF size are all refused; the rights guard
  refuses before the file is read; 30 uploads per 10 min per account. Second
  pass (1.7.108): the 22-byte JPEG with an empty scan header and the WebP
  with an empty VP8 chunk are refused; an explicit sport beats a guessed
  league; a refused club creation leaves an archived slug untouched.
  Contradictory sport/league refused; crest completion never overwrites a
  crest set meanwhile (`bibliotheque.spec.ts`).

- shared venue list (01/12): the list link is bare for everyone (anonymous,
  Alice, Bruno); the ORDER route fills in each customer's own identity; the
  phone's local venue copy is used only when recent; non-urgent startup calls
  wait 3–6 s and are cancelled on logout.

- venue screen without waiting (1.7.113): the venue sheet is kept 10 min,
  one request per venue in flight, its pictures prefetched, a failure keeps
  nothing (`lieu-en-memoire.test.ts`); a Wikimedia original becomes its
  250 px thumbnail ONLY once checked, a refused or failed check keeps the
  original link, other hosts are never checked (`image-legere.spec.ts`).

- crest library filters (1.7.114, `sport-ligue.spec.ts`): sports in order,
  leagues by level, « ligue 1 » merged with « Ligue 1 », unknown or empty
  leagues under « Autres »; filter by sport, level, name or alias.

- back-office totals (1.7.115): the former platform's totals (env variables,
  cents) are added to revenue, orders and average basket; missing, negative,
  decimal or oversized values count as zero.

- shared venue sheet (1.7.116): two customers get the same bare link, the
  identity is never read, each gets its own distance, the season is prepared
  once; the app prefetches only the first view (8 next matches, no past
  match). Bench: `tirer.js --scenario calendrier` now targets the venue
  sheet (`GET /public/venues/:id`).

- storage check (1.7.107, `etat-stockage.spec.ts`): not configured, all
  green, key refused, public access closed; missing variable NAMES listed
  (1.7.108); a failed check is retried (1.7.110).
- season calendar (1.7.109, `calendrier-saison.test.ts`): `enRangees`
  puts the chosen match's card under its own row.
- light home list (1.7.111): no season in the list, season in the sheet; a
  one-letter search reads nothing; 20 results at most.
- integration database: start from FRESH containers (`be-int-pg`,
  `be-int-redis`) when another agent may have used them — leftover rows
  break the Flaix tracking suite (01/12/2026).

- venue sheets kept on the phone (1.7.117, `fiches-sur-telephone.test.ts`):
  written then read back, too old forgotten, 8 at most, malformed or
  mismatched entries dropped; the short preparation delay is bounded
  (0.3–1.5 s). Seen in the web preview with a 5 s server: calendar shown
  0.8 s after the tap when a copy exists, spinner without it.

- local copies per account (1.7.118, audit Codex): account A (group member)
  → copy written → logout → account B or anonymous: no private match of A,
  in memory, on the phone and for the home list; logout and account switch
  clear all three (`auth-store-copies.test.ts`); the old unscoped keys are
  never read.

- account boundary on screens (1.7.119, `garde-compte.test.tsx`, real
  React render with `react-test-renderer`): A shows a private match, B logs
  in → screen emptied before any answer, A's late answer neither shown nor
  written under B; logout with B failing → nothing of A on screen. A write
  still in progress during logout does not recreate the copy. Each test was
  checked to FAIL with the guard removed.

- favourites per account (1.7.120, `favoris.test.ts`): A's favourites read
  neither by B nor anonymously, and back for A; the visitor's hearts follow
  the account that logs in, once; the old unscoped list goes to the first
  account, then is removed; never sent to the server with another account's
  token.

- optional auth guard (1.7.121, `optional-jwt-auth.guard.spec.ts`): valid
  token → customer; no token → anonymous; present but expired or wrong
  token → 401 (Dôme incident). Field check still to do: an order placed
  more than 15 min after opening the app must show in the app.

- push registration (1.7.122–1.7.123, `jeton-push.test.ts`): the iOS
  token listener fired by our own `getDevicePushTokenAsync` call no longer
  loops (one `POST /push-tokens` per account, not a burst); concurrent calls
  share one registration; a POST that finishes after an account change is
  withdrawn, not left on the new account; logout with a dead session keeps
  the token to withdraw later. `auth-store-copies.test.ts` checks that the
  account change is announced AFTER the new token is set (Codex re-audit).

- ticket number size (1.7.122, `taille-numero-talon.test.ts`): the font is
  computed from the stub width and the number of digits (floor 14 pt), not
  left to `adjustsFontSizeToFit`, which shrank it to a few points on iOS.

- venue calendar (1.7.124, `calendrier-saison.test.ts`,
  `aPartirDuMoisCourant`): past months are dropped; an event still open
  (`ouvert`) stays even if it started last month; an unreadable date stays.

- session renewal on a stadium network (1.7.126):
  `renouvellement-session.test.ts` (app) — expired token then successful
  renewal → request replayed; network cut during the renewal → session KEPT,
  retryable 503, two attempts; 502 then success → saved; explicit 401 → session
  cleared after one attempt. `auth.service.spec.ts` (server) — the old refresh
  token is accepted again within the 60 s grace (lost answer), refused after
  it, and the grace is not extended by replays (ADR-0020).

## Integration Tests

Required for:

- cart to payment flow;
- Stripe webhook idempotency;
- order creation transaction;
- order status transitions;
- realtime outbox behavior;
- dashboard snapshot endpoint;
- supplier duplication joins upcoming events, closed (`duplication-buvette.int-spec.ts`).
- Flaix order tracking (`suivi-commandes-flaix.int-spec.ts`, 24-26/11/2026):
  - each followed order is reserved before it is processed, so two server
    instances never handle the same order;
  - Live Activity updates are retried after an APNs error and pushed to a
    late-registered activity;
  - "Note ta commande" goes out once, 10 min after hand-over;
  - a failed reminder is retried after its pause, then sent; after 3 failed
    tries it is given up and never sent again (30/11);
  - "ready" by mistake → preparation → ready again: announced twice, fast
    polling restored; an unknown word after "ready" reopens nothing (30/11);
  - a hand-over read in the list counts only for an order placed in the last
    24 h, and not in the future (5 min clock tolerance) (30/11);
  - more than 200 active Live Activities: every late one is caught up in one
    tour, wherever it sits; nothing is pushed again once up to date (30/11);
  - the live state is scoped to its own customer.
- Load caps on Flaix calls (`limiteur.spec.ts`, `commandes-client-flaix.service.spec.ts`,
  30/11): never more than N calls at once, one list read in flight per
  account, the cache drops its oldest reads instead of emptying. These are
  logic tests: **no real load test** has been run (no Flaix staging).
- **The integration base is shared between tests of a file.** A test that
  leaves a reminder due (or failed and pending) changes the counts of the
  next ones: each reminder test ends with nothing pending (30/11).
- Flaix match feed import (`import-matchs-flaix.int-spec.ts`):
  - the preview writes nothing;
  - activation is venue by venue;
  - one club cannot touch another club's venue;
  - imported fields are locked;
  - an imported event that has started and left the feed (ended in Flaix)
    gets its end brought to now, also on a 304, and gets it back if it
    returns to the feed (06/12, 1.7.146);
  - an end moved earlier in Flaix, already past when read, is taken (the
    feed is read with `inclureTermines=1`), and a venue with a match that
    day is read every minute, the others every 5 minutes (17/12, 1.7.173);
  - each read notes its success or its error on the venue, returned to the
    club (18/12, 1.7.174); an event that could not be saved, or an unreadable
    answer, is not noted as a success and is read again in full (21/12,
    1.7.177);
  - a running match Flaix still lists without a name, a start or an id is
    never closed, and the club is told until it is fixed (21/12, 1.7.179).
- Console review badge (23/12, 1.7.187, `apps/admin/src/lib/avis-nouveaux.spec.ts`):
  never visited → all new; only after the last visit; badge text; banner phrase.
- Real customers count (22/12, 1.7.186, `clients-reels.spec.ts`): customer
  role, active, not archived, no club membership, signed up OR ordered
  (BreakEat or Flaix) since 21/11/2026; `backoffice.service.spec.ts` checks
  the count uses it. Old-platform totals in that spec are fictitious.
- Back-office review badge (22/12, 1.7.185, `lib/avis.spec.ts`):
  `texteDePastille` (nothing at 0, « 99+ »).
- Test venues with a go-live date (22/12, 1.7.184, ADR-0033):
  `lieux-d-essai.spec.ts`, `perimetre-ca.spec.ts`, `ventes-flaix.spec.ts`
  (date per marker, shared marker → most cautious date in any order),
  `backoffice.service.spec.ts`; integration `frequentation.int-spec.ts`:
  the same order is out then in when the date moves (overview, VAT SQL,
  customers). Back-office `lib/lieu-d-essai.spec.ts` (Paris time).
- Link preview of a voucher (22/12, 1.7.183, `apercu-bon.test.ts`, app):
  number, venue and pickup point, never the state; HTML-escaped tags; the
  page's own scripts kept.
- Reviews across clubs (22/12, 1.7.182, `avis-flaix.int-spec.ts`, real
  database): a Flaix match or venue id held by two clubs puts the review in
  neither (failed on the old code); a club's average counts all its Flaix
  ratings, not only the listed ones.
- « Send to someone » (22/12, 1.7.180, `bons-partages.int-spec.ts`, real
  database): the link is given to the order's customer only, the same link
  each time; the public page follows BreakEat and Flaix states, returns no
  personal field nor price (checked key by key), closes 2 h after pickup;
  the database refuses a link without an order. Rules: `bon-partage.spec.ts`;
  message text: `envoyer-bon.test.ts` (app). Since 1.7.181: the public page
  is `no-store` (`bons.controller.spec.ts`); Flaix silent gives 503, not
  404, and a link already given costs no Flaix call
  (`flaix.controller.spec.ts`); secret path segments are masked in the error
  log (`chemin-sans-secret.spec.ts`).
- The Flaix order link is refused without a session or without the account
  e-mail (unit tests of `public-venues.controller.spec.ts`, 18/12, 1.7.175).
- `suivi-commandes-flaix.int-spec.ts` fails on a REUSED test database
  (fixed push tokens): recreate the database before concluding (18/12).
- Local integration URLs must say `127.0.0.1`, not `localhost`, when the
  container only listens on `127.0.0.1`: the IPv6 attempt eats the 2 s Prisma
  allows to start a transaction, and two concurrent-payment tests fail
  (`fidelite-reservation`, 21/12).

## Rules learnt in November 2026

- **No fixed dates in tests.** Build them from the clock (`Date.now()` ±
  offsets). Two suites broke because a fixed date slipped into the past
  (BUG-2026-052, CI red on `main`). Another suite kept a production bug alive
  with June dates (BUG-2026-053, a finished match still shown "open").
- **Simulate the production failure, not the convenient one.**
  `ExpoPushService.send()` never throws: an outage comes back as
  `{ sent: 0, failed: n }`. A test that only made `send` reject missed
  BUG-2026-057.
- **Mobile Jest does not resolve the `@lib` alias.**
  - Import relatively in a module under test, or mock it with
    `{ virtual: true }`.
  - Variables used inside a `jest.mock` factory must start with `mock`; read
    them through a getter if the factory runs before they exist.
  - Use `require`, not a dynamic `import()`: Jest runs without
    `--experimental-vm-modules`.
- **A mock keeps its implementation between tests.** `mockImplementation` set in one test leaks into the next (two controller tests read a user mocked earlier, 28/11). Set what a test relies on in that test (`mockResolvedValue(null)`).
- **Never put backticks in a shell one-liner that writes code.** Bash executes them and empties the string (twice on 28-29/11). Write the script to a file, or use the editor.
- **Server type-check is `pnpm run typecheck`**: it also checks
  `tsconfig.tests.json` (integration tests).
- **Integration tests on the workstation.** Use Docker:
  - `postgres:18-alpine` on port 15432 and `redis:7-alpine` on port 16379
    (ports 55432 and up are reserved by Windows);
  - then `prisma migrate deploy`;
  - then `pnpm test:integration`, with `DATABASE_URL_TEST` and
    `REDIS_URL_TEST` set.

They run in CI on a real PostgreSQL after replaying every migration
(`.github/workflows/ci.yml`, job « Tests d'integration (base reelle) »).

## Rules learnt on 29-30/11/2026

- **The integration database is shared between tests.** A job that scans the
  whole table (the Flaix "rate your order" reminder) also picks up rows left by
  earlier tests: assert on THE row under test, not on a global count.
- **Test the real-world input, not a tidy one.** Crest matching only failed
  with the production venue names (« Les Rapaces de Gap ») — the spec now
  builds each case from those names (`blasons.spec.ts`).
- **A start-up failure is tested for real.** `demarrage.spec.ts` covers the
  helper; the compiled server was also started against an unreachable
  database and checked to exit with code 1.
- **UI changes are checked in a rendered preview.** Export the web app
  (`npx expo export --platform web`) and serve it with server answers simulated
  IN THE PAGE (replace `fetch` before the app loads): nothing reaches
  production, and logged-in screens become reachable. Three layout bugs
  (empty gap, « Retrait à dès que prête », « ouvre à null ») were only seen
  this way. Native rendering still needs a phone.
- **Measure, then claim.** Bundle weight (`expo export`, before/after) and
  API throughput (`scripts/banc-de-charge`, before/after on the same seed)
  are measured on both sides of a change; see the bench README.

## Test inventory added on 29-30/11/2026

| Area | Tests |
|---|---|
| Server start-up | `common/helpers/demarrage.spec.ts` |
| Venue search radius | `public-venues.controller.spec.ts` (nothing read without position, only in-radius venues counted, radius edge) |
| Crests | `events/blasons.spec.ts` (article ignored, Spartiates / Rapaces / Le Mans real cases) |
| Competition | `events/competition.spec.ts`, `events.service.spec.ts`, `flux-matchs-flaix.spec.ts` |
| Flaix tracking | `test/integration/suivi-commandes-flaix.int-spec.ts` (back-step after "collected", hand-over seen in the list → rateable + reminder) |
| App network | `reprise-lecture.test.ts`, `delai-lecture.test.ts`, `derniere-requete.test.ts` |
| Customer avatar initials (1.7.142) | `initiales-client.test.ts`; both avatars checked in a local web export with a simulated signed-in customer |
| App "My orders" tabs | `onglets-commandes.test.ts` (since 1.7.140: one thread by order date in « Récupérées », a recent cancelled order ahead of older picked-up ones, nothing lost; checked in a local web export with five simulated orders) |
| Consoles | `mot-de-passe-oublie.spec.ts` (admin, back-office) |

## Rules learnt on 04/12/2026 (1.7.122 → 1.7.128)

- **Check that the test FAILS without the fix.** Each new test of the day
  (push loop, late POST, account-change ordering, renewal outage) was run
  against the code before the fix and seen red, then green with it.
- **Integration tests run on a database of their own.** Codex runs its
  checks in the same Docker containers: create a fresh database inside the
  PostgreSQL container (`CREATE DATABASE claude_int_<timestamp>`), run
  `prisma migrate deploy` on it, then `pnpm test:integration`, then `DROP` it.
  Never truncate a database another agent may be using.
- **The local web preview cannot reach production** (CORS, and the app needs
  a login): a screen behind the login is checked with server answers
  simulated in the page, or on a phone. Say so when it was not seen.
- **A test built on an assumed third-party behaviour proves nothing about it.** 1.7.127 was green but did nothing on the iPhone: the tests sent the message the app EXPECTED from the Flaix page; the page sends another one, to `window.parent`. Read the third-party page (or its traffic) first, then test against what it really sends (1.7.128).
- **Simulate time by its effect.** The 10/15/20-minute order scenario is
  tested by answering 401 (expired token), not by waiting; field checks on
  the installed app remain to be done (`REPRISE.md`).

Mobile Jest timeout (08/12/2026, BUG-2026-090): `testTimeout: 20000` in `apps/mobile/package.json`. The CI runs the five packages' tests at once on a 2-core runner with no Jest cache; the FIRST render of a file loads React Native cold and went past the default 5 s (`suivi-etapes.test.tsx`). A test that waits on real time must still use fake timers: the longer limit is for cold loading only.
Counts on 15/12/2026 (1.7.167): server **1486 / 118 suites** (`flaix/avance-commande-flaix.spec.ts`: Flaix dates with/without offset, « 20:45 » around midnight, summer time, 3-min threshold, earliest reference, rounding down, text for several pickup points), integration **279 / 37** (`suivi-commandes-flaix.int-spec.ts`: three venues, each its own pickup point and lead; a pushed-back time does not inflate the lead), app **380 / 49** (`etat-commande-flaix.test.ts`: `avanceAMontrer`, lead carried by the live state).

Counts on 16/12/2026 (1.7.172, Codex audit): integration **285 / 37** (`rewards-paliers.int-spec.ts`: a remise undone after spending → −200, `disponible 0`, `aRattraper 200`, « Utiliser » refused, repaid by the next orders; `volt-club.int-spec.ts`: a won card stays when its order is undone), server **1490 / 118**, app **380 / 49**, operator **36 / 3**. Rendered locally: « Mon VOLT » with a debt, the calendar at 0.
Counts on 16/12/2026 (1.7.171, ADR-0030): server **1490 / 118 suites** (`regles-recompenses.spec.ts`: rotating card proof, token and hash, pairing address, phone name), integration **284 / 37** (`rewards-comptoir.int-spec.ts`: 30-min pairing and hashes only, rights, removal; a concurrent double tap deducts once, a typed card is read-only, « Il manque 40 », a proof older than 5 min is refused; another venue refused; reward handed over and refused from the phone), `pnpm db:verifier`; app **380 / 49**; console **70 / 9**; operator **36 / 3**. Rendered locally (fake server): the console block and the phone pages. Not seen: a real scan with a phone camera.
Counts on 16/12/2026 (1.7.170): app **380 / 49** (layout only: tabs, calendar pill). Rendered locally (web build, fake server): the three tabs, rewards under the frise, the calendar éclair against the right edge.
Counts on 15/12/2026 (1.7.169): app **380 / 49** (no new pure logic: layout only). Rendered locally (web build, fake server): « Mon VOLT » without the orange block, the « Les défis » section, a card opened in VOLT CLUB from a mission.
Counts on 15/12/2026 (1.7.168): server **1487 / 118 suites** (`regles-volt-club.spec.ts`: a challenge image is https or nothing), integration **280 / 36** (`volt-club.int-spec.ts`: background and challenge images read by the customer and the console, another venue gets none, a non-https address is refused without replacing anything, another club's manager is refused, background removed), app **380 / 49**, console **70 / 9** (`lib/volt-club.spec.ts`: the challenge image in the form). Rendered locally: app (web build, fake server) and console (`next dev`, fake server).
Counts on 14/12/2026 (1.7.166): server **1473 / 117 suites** (`common/helpers/lieux-d-essai.spec.ts`: names, broad DB search then exact rule; `perimetre-ca.spec.ts`: test venues under `AND`, the filtered venue kept), integration **277 / 37** (a club with a « Le Mans FC » venue: neither the customer file, the dashboard nor the audience counts its order).
Counts on 14/12/2026 (1.7.165): server **1470 / 116 suites** (`ventes-flaix.spec.ts`: the three test venues recognised whatever the accents, hyphens or case, real venues — « Le Mans Sarthe Basket » included — never taken; the Prisma filter keeps orders without ids; a test-venue order dropped by its match or its Flaix venue), integration **276 / 36**.
Counts on 14/12/2026 (1.7.164): server **1466 / 116 suites** (`flaix/ventes-flaix.spec.ts`: start date 01/12/2026 or `VENTES_FLAIX_DEPUIS`, delivered-only scope, an older period never reopens test orders, attachment by imported match then Flaix venue, ambiguous → nothing, a match imported by another club wins, a club without Flaix ids reads nothing, totals; one Flaix case each in `clients`, `frequentation`, `stats` specs; `backoffice` adapted), integration **276 / 36** (the back-office test no longer counts a never-delivered order), club console **69 / 9 suites** (`lib/ventes-flaix.spec.ts`: sums, basket over known amounts, unchanged without Flaix or with an older server, French start date).
Counts on 08/12/2026 (1.7.163): club console **64 / 8 suites** (`lib/module-rewards.spec.ts`: default tab, tab from the URL, unknown value and an inherited key such as « constructor » refused, URL written then read back); app **377 / 49** (no new test: the « Mes cartes de collection » section is layout only, seen in the local preview).
Counts on 08/12/2026 (1.7.161): app **377 / 49 suites** (`lib/__tests__/volt-club.test.ts`: mission gauges and counts in each unit, singular and plural, resale offered or not, cards to reveal kept from one screen to the next AND across an app restart — `jest.isolateModules` with an in-memory AsyncStorage; `rewards.test.ts`: the `REVENTE_CARTE` line); server `regles-volt-club.spec.ts` + the singular phrases; console `volt-club.spec.ts` 8. Seen in a local web preview with a demo club; not on a device.
Counts on 08/12/2026 (1.7.160): server **1453 / 115 suites** (5 missions and 6 cards per challenge; `images.service.spec.ts`: the `joueur-volt` portrait format, and « constructor » refused as a usage); integration **276 / 36** (7 cards refused, 5 missions accepted); console **59 / 7 suites** (`lib/volt-club.spec.ts`: euro targets to cents, challenge input checks, the tier badge sent with the tiers — BUG-2026-091; `preparer-image.spec.ts`: 3:4 crop). Console screen seen in a local preview against the compiled server and a throwaway Docker database.
Counts on 08/12/2026 (1.7.159): server **1452 / 115 suites** (`rewards/regles-volt-club.spec.ts`: each brick measured, levels won in order, the club's input checked — 5 cards per challenge, one level per card, card of the collection, bounded targets — resale value per rarity); integration **276 / 36** (`volt-club.int-spec.ts`: cards earned in level order and once, an undone hand-over not counted, kept when the club changes its challenges; input refused; another club refused; resale once, badges untouched; earned card archived, shown only to its owner). `pnpm db:verifier` replays `20261208b_volt_club`.
Counts on 08/12/2026 (1.7.158): server **1441 / 114 suites** (no `VENTES_FLAIX_DEPUIS` → no Flaix sale counted; official Flaix figures + tracked orders since the cut-off date; `historique-ventes.spec.ts` reads the date and figures), integration **272 / 35** (an order before the cut-off is not counted twice).
Counts on 08/12/2026 (1.7.157): server **1437 / 114 suites** (`flaix/montants-commande-flaix.spec.ts`: VAT rate read as Flaix writes it, HT line by line and rate by rate, never guessed; `backoffice.service.spec.ts`: Flaix sales added to revenue and orders, average basket over known amounts), integration **272 / 35** (`suivi-commandes-flaix.int-spec.ts`: Flaix sales in the back-office revenue, cancelled excluded, HT completed without overwriting); back-office 44; app unchanged.
Counts on 07/12/2026 (1.7.156): app **367 / 48 suites** (`components/__tests__/eclair-immobile.test.tsx`: neither the éclair nor the food trio starts an `Animated.loop` or `Animated.timing` — Rémi wants them still); server unchanged.
Counts on 07/12/2026 (1.7.155): server **1432 / 113 suites** (`version-app/regles-version-app.spec.ts`, `version-app.service.spec.ts`, `version-app.dto.spec.ts` — the real validation pipe), integration **271 / 35** on a real PostgreSQL 18 (`version-app.int-spec.ts`: written once in GLOBAL scope, rewritten without duplicate, decision reread), app **366 / 47 suites** (`lib/__tests__/version-app.test.ts`: when to block, to propose, to reload; `components/__tests__/mise-a-jour-app.test.tsx`: no « Plus tard » when mandatory, « J'ai une commande en cours » always). The automatic reload only shows on a real build.
Counts on 07/12/2026 (1.7.154): app **359 / 45 suites** (`components/__tests__/trio-snack.test.tsx`: three drawings, anthracite line with orange touches and no kraft, hidden from the screen reader — replaces `sac-kraft.test.tsx`; `components/__tests__/qr-code.test.tsx`: black on white by default, white with no background for the VOLT card); server unchanged.
Counts on 07/12/2026 (1.7.153): app **357 / 44 suites**
(`lib/__tests__/gains-eclairs.test.ts`: no celebration on the first read,
a rise celebrated once, a new venue's first Éclairs, a drop remembered without
celebration); server unchanged. Counts on 06/12/2026 (1.7.152): server **1421 / 110 suites**, integration
**268 / 34 suites** (`rewards-volt.int-spec.ts`: badges earned once and kept
after spending and after the tiers are replaced; card code stable, read by an
operator of the club, not by another club, invalid codes refused; deleted
account frees the code), app **349 / 43 suites**, club console 50, operator 36.
Counts on 06/12/2026 (1.7.151): server **1419 / 110 suites**, integration
**265 / 33 suites** (`rewards-eclairs.int-spec.ts`: a total that arrives after
the delivery still credits, once; `profil-avatar.int-spec.ts`: ten delivered
orders win « Chef », kept after the deliveries are undone), app **349 / 43
suites**. Counts on 06/12/2026 (1.7.148): server **1416 / 109 suites**, integration
**263 / 33 suites** (`profil-avatar.int-spec.ts`: save and clear, locked
avatar refused, welcome sheet marked done), app **348 / 43 suites**
(`lib/__tests__/avatars.test.ts`). Counts on 06/12/2026 (1.7.146): server **1414 / 108 suites**, integration
**260 / 32 suites** (`deciderDisparus`: an event ended in Flaix leaves the
feed). Counts on 06/12/2026 (1.7.145): app **345 / 42 suites**; server **1409 / 108
suites**; integration **259 / 32 suites** (`rewards-paliers.int-spec.ts`: set
aside without debit, double « Remettre » debits once, one active reward under
two simultaneous taps, refusal / cancellation / expiry give back, balance fallen
since, operator of another club refused); club console 50, operator 36
(Rewards routes and the server's French refusal); console and operator builds.

Counts on 05/12/2026 (1.7.143): app **339 tests / 41 suites**; server
**1401 / 107 suites**; integration **253 / 31 suites** (fresh database, run for 1.7.143 —
`rewards-eclairs.int-spec.ts`: one credit under two simultaneous sweeps, undo/redo, ignored cases, rights);
mobile and server type-checks and lint green.

| Area | Tests (04/12/2026) |
|---|---|
| Push registration | `apps/mobile/src/lib/__tests__/jeton-push.test.ts`, `src/store/__tests__/auth-store-copies.test.ts` |
| Ticket number | `apps/mobile/src/lib/__tests__/taille-numero-talon.test.ts` |
| Venue calendar | `apps/mobile/src/lib/__tests__/calendrier-saison.test.ts` |
| Session renewal | `apps/mobile/src/lib/__tests__/renouvellement-session.test.ts`, `backend/src/modules/auth/auth.service.spec.ts` |
| Ticket step rail (1.7.129) | `apps/mobile/src/components/__tests__/suivi-etapes.test.tsx`; layout checked in a local web export with three simulated orders at 375 pt |
| Flaix order → « Mes commandes » (1.7.127-1.7.128) | `apps/mobile/src/lib/__tests__/suivi-commande-flaix.test.ts` (the injected script run on a fake page), `apps/mobile/src/components/__tests__/relais-flaix-renvoi.test.tsx` — real render of the relay, WebView replaced by a host element; guards checked by removing each one |

## Capacity — not certified (Codex audit, 17/11/2026)

No load test has been run beyond the first target below (500 users, 20
dashboards). 10 000 concurrent users, 5 000 orders in an evening or 50 live
venues are **not** demonstrated. Next: a pilot on one BreakEat venue, then a
progressive load bench (500 → 2 000 → 5 000) on a pre-production copy
(BUG-2026-014), measuring p95/p99, error rate, DB connections, Redis,
socket delivery to dashboards and Stripe reconciliation.

## How tests are run on the development machine (21/11/2026)

Since 21/11/2026 the workstation has 16 GB: the full Jest suites can run
locally. If memory runs short anyway, fall back to the old routine (Jest file
by file, `-i`, `NODE_OPTIONS=--max-old-space-size=1000`; server type-check with
`node node_modules/typescript/bin/tsc --noEmit`). Docker runs there, so
`pnpm db:verifier` works locally. The full suites, the mobile type-check and the integration tests run in CI —
**read the CI before saying anything is green** (`CLAUDE.md` § 2, rule 8).

## Realtime Tests

Required scenarios:

- dashboard receives `new_order`;
- dashboard receives `order_updated`;
- dashboard reconnects and resyncs;
- duplicate event id is ignored;
- socket disconnect triggers polling fallback;
- polling stops after socket recovery.

## Rush Tests

Rush tests must simulate:

- many orders created in a short period;
- multiple dashboards connected;
- supplier overload;
- slot capacity pressure;
- reconnect during active order flow;
- Flaix unavailable during rush.

## Payment Tests

Mandatory assertions:

- failed payment creates no final order;
- successful payment creates exactly one order;
- duplicate Stripe webhook creates no duplicate order;
- payment success without realtime emission is recoverable;
- order snapshots preserve historical item prices.

## Manual QA Checklist

Before beta:

- create event;
- create supplier;
- create products;
- place order;
- retry failed payment;
- receive order on dashboard;
- mark order preparing;
- mark order ready;
- see order on public screen;
- simulate socket disconnect;
- verify dashboard resync;
- simulate Flaix unavailable;
- verify safe degraded behavior;
- BreakEat venue: a DRAFT event opens by itself at the venue's opening time
  and closes at its end (Railway logs « Ouverture automatique » /
  « Fermeture automatique »);
- choose a slot, go back, choose « Au plus vite », pay: the order has **no**
  slot;
- Android build on a real phone: Google sign-in, payment, « prête »
  notification.

## Load Testing Targets

Initial V1 targets must be realistic and measured.

Recommended first target:

- 500 concurrent users;
- 20 connected dashboards;
- 100 orders in 10 minutes;
- no lost orders;
- dashboard recovery after disconnect.

Scale targets can increase after the base system proves stable.

