# BREAK EAT Roadmap

Version: V1 source of truth

> **Phases 1 à 10** — le plan initial, écrit d'avance et intégralement livré.
> C'est le corps de ce document.
>
> **Phases 11 à 22** — reconstituées **après coup**, en fin de document. Elles
> ont émergé des besoins du client, une à une, sans plan préalable : board
> opérateur configurable, dashboard manager, back-office, pivot mobile, plan des
> buvettes, état live des commandes, fidélité, Live Activity iOS, lieux ouverts
> en continu.
>
> **Après les phases** — les chantiers de mise en service d'août 2026 (montée
> SDK 57, accès, remise à zéro) figurent aussi en fin de document.
>
> Pour l'état réel et ce qui reste : `../REPRISE.md`. Pour le détail daté :
> `../CHANGELOG.md` et `ENGINEERING_MANUAL.md`.

## Roadmap Rule

Never skip phases.

Never ask an AI coding tool to generate the full application in one request.

Each phase must produce:

- working code;
- tests where relevant;
- updated documentation;
- `TASK_SUMMARY.md`;
- updated `ENGINEERING_MANUAL.md` with code references;
- known risks and next steps.

### Visual Validation Rule (from Phase 6 onward)

Per `brain/PRODUCT_VALIDATION.md` (v1.0.0, 28/05/2026), starting with **Phase 6** every frontend deliverable must additionally produce:

- screenshots (iOS + Android);
- mobile preview build (QR-code installable on iPhone / Android);
- loading, empty and error state previews;
- live staging URL for any dashboard or public screen;
- Storybook isolated component preview (from Phase 8);
- approval from the product owner before the bloc is closed.

Phases 1–5 are exempt (backend-only) but Phase 6 must include the infrastructure setup
(staging deployment, mobile build pipeline, Storybook scaffolding) as part of its scope.

## Sprint Duration Recommendation

Solo development with Claude Code and Codex can move fast, but not infinitely fast. The realistic V1 planning target is approximately 14 weeks, or about 3.5 months.

These estimates assume:

- strict V1 scope control;
- no full-app generation request;
- no major redesign during implementation;
- module-by-module delivery;
- documentation updated after each block;
- tests added for critical order, payment and realtime flows.

| Phase | Content | Estimated Duration |
| --- | --- | --- |
| 1 | Foundation: monorepo and setup | 3-4 days |
| 2 | Auth and organizations | 1 week |
| 3 | Events, venues and suppliers | 1 week |
| 4 | Products, categories and stock | 1 week |
| 5 | Cart, checkout and Stripe Connect | 1.5 weeks |
| 6 | Orders, realtime and outbox | 2 weeks |
| 7 | Slots and Flaix foundation | 1.5 weeks |
| 8 | Dashboards and public screens | 1.5 weeks |
| 9 | Basic CMS and feature flags | 1 week |
| 10 | QA, rush tests and deploy | 1.5 weeks |
| Total | V1 realistic build target | ~14 weeks / ~3.5 months |

### Planning Risks

The highest-risk schedule areas are:

- Stripe Connect, because marketplace payment flows can add compliance and edge cases;
- realtime outbox, because order reliability depends on correct persistence and retry behavior;
- Flaix foundation, because the integration boundary must stay clear and traceable;
- dashboards, because operator UX must remain stable under rush and reconnect scenarios;
- CMS, because it must remain basic in V1 and not become a full page builder.

If scope expands during one of these phases, update this roadmap before asking Claude Code to continue.

## Phase 0: Source of Truth

Goal: create and validate the project brain before code generation.

Deliverables:

- `/brain` folder;
- product vision;
- architecture;
- domain model;
- order state machine;
- realtime contracts;
- Flaix contract;
- testing strategy;
- agent instructions;
- engineering manual template.

Acceptance criteria:

- Claude Code can read `/brain` and explain the architecture before coding.
- No implementation starts before the order lifecycle and realtime contracts exist.
- Claude Code understands that every task must update `ENGINEERING_MANUAL.md`.

## Phase 1: Foundation

Goal: create the technical base.

Deliverables:

- monorepo;
- NestJS backend;
- mobile app shell;
- admin/operator app shell;
- Docker setup;
- environment config;
- linting and formatting;
- TypeScript strict mode;
- base CI;
- health endpoint.

Acceptance criteria:

- all apps start locally;
- backend health check works;
- strict TypeScript enabled;
- no business logic implemented yet.
- `ENGINEERING_MANUAL.md` documents the monorepo structure and app startup flow.

## Phase 2: Auth and Organizations

Deliverables:

- user model;
- authentication;
- organizations;
- roles;
- permissions foundation;
- protected routes.

Acceptance criteria:

- admin can create organization;
- user can authenticate;
- role checks are enforced server-side.
- `ENGINEERING_MANUAL.md` references auth, organization and permission entry points.

## Phase 3: Events, Venues and Suppliers

Deliverables:

- venues;
- events;
- suppliers;
- pickup points;
- event activation;
- supplier status.

Acceptance criteria:

- an organization can configure a venue and event;
- event can contain suppliers and pickup points.
- `ENGINEERING_MANUAL.md` documents entity relationships and module boundaries.

## Phase 4: Products, Categories and Stock

Deliverables:

- categories;
- products;
- product availability;
- stock by supplier and pickup point;
- product image support.

Acceptance criteria:

- unavailable products cannot be ordered;
- stock changes are reflected in API responses.
- `ENGINEERING_MANUAL.md` documents catalog and stock flow.

## Phase 5: Cart, Checkout and Payment

Deliverables:

- cart;
- totals calculation;
- Stripe PaymentIntent;
- payment retry;
- order creation from successful payment;
- idempotency.

Acceptance criteria:

- failed payment creates no final order;
- successful payment creates exactly one order;
- duplicate webhook does not create duplicate orders.
- `ENGINEERING_MANUAL.md` documents Stripe idempotency and order creation references.

## Phase 6: Orders, Realtime and Validation Infrastructure

Deliverables (technical):

- order state machine;
- audit trail;
- realtime events;
- dashboard snapshot API;
- reconnect handling;
- polling fallback.

Deliverables (validation infrastructure — added 28/05/2026):

- staging deployment pipeline (backend + admin + operator);
- mobile preview build pipeline (EAS Build or App Center or equivalent);
- Storybook scaffolding (web + RN);
- fake event simulator skeleton (rush, fake orders);
- demo mode env toggle (DEMO_MODE);
- QR-code generator for mobile previews;
- staging dashboards URLs published.

Acceptance criteria:

- every transition is persisted and audited;
- dashboards recover after socket disconnect;
- no event is emitted before database commit;
- staging is reachable from a public URL;
- a first mobile preview build is installable via QR code;
- `ENGINEERING_MANUAL.md` documents transition validation, persistence and event emission lines.

## Phase 7: Slots and Flaix Foundation

Deliverables:

- slot model;
- slot assignment;
- Flaix integration boundary;
- safe fallback when Flaix is unavailable;
- decision audit.

Acceptance criteria:

- slot assignment is traceable;
- Flaix decisions are stored when applied;
- system degrades safely if Flaix is unavailable.
- `ENGINEERING_MANUAL.md` documents slot assignment and Flaix decision flow.

## Phase 8: Dashboards and Public Screens

Deliverables (technical):

- operator dashboard;
- new orders view;
- preparing view;
- ready view;
- recovered orders view;
- public ready screen;
- sound alerts;
- fullscreen support.

Deliverables (validation — mandatory per `PRODUCT_VALIDATION.md`):

- Storybook stories for every reusable component (DashboardCard, NotificationPopup, Timeline, PublicScreenCard, …);
- iPhone + Android previews of every screen;
- loading / empty / error states for every screen;
- light + dark mode visual proofs;
- live URLs published for all 4 dashboards in staging;
- 4 demo environments seeded (Stadium, Hockey, Corporate, Festival);
- product owner approval recorded.

Acceptance criteria:

- operator can move orders through allowed states;
- public screen shows no private customer info;
- recovered orders are visible;
- every component has a Storybook story with all states;
- staging dashboards are accessible at stable URLs;
- product owner has installed and approved the mobile preview build;
- `ENGINEERING_MANUAL.md` documents dashboard state flow and public privacy boundaries.

## Phase 9: CMS, Feature Flags and Polishing

Deliverables:

- basic feature flag service;
- simple CMS configuration;
- event-level toggles;
- organization-level toggles;
- controlled personalization.

Acceptance criteria:

- features can be enabled without redeploy;
- flags are enforced on backend and frontend.
- `ENGINEERING_MANUAL.md` documents feature flag resolution.

## Phase 10: QA and Deployment

Deliverables:

- rush testing;
- load testing;
- Sentry;
- production logs;
- beta deployment;
- deployment checklist.

Acceptance criteria:

- rush test completed;
- order loss test completed;
- dashboards tested under reconnect scenarios.
- `ENGINEERING_MANUAL.md` documents deployment, monitoring and incident debugging flow.

---

# Phases 11 à 22 — reconstituées après coup

> Ces phases n'ont pas été planifiées d'avance : elles ont émergé des besoins du
> client, une à une. Cette section les remet en ordre **a posteriori**, pour
> qu'un développeur qui reprend le dossier voie l'arc du produit et pas
> seulement une suite de correctifs datés.
>
> Source : `../CHANGELOG.md`, `ENGINEERING_MANUAL.md`, `TASK_SUMMARY.md`.
> En cas de désaccord, **le changelog fait foi** — il est écrit au moment du
> travail, celle-ci a été reconstituée.

## Le fil directeur

Les phases 1 à 10 ont bâti une plateforme de commande complète. Les suivantes
répondent à trois questions que le plan initial n'avait pas posées :

1. **Comment un client trouve-t-il un lieu ?** (16, 18, 22)
2. **Comment un club se pilote-t-il seul ?** (11, 15, 17)
3. **Que se passe-t-il après la commande ?** (19, 20, 21)

## Phase 11 — Admin panel et board opérateur configurable

Le panneau d'administration Next.js, puis sa pièce maîtresse : des **écrans
opérateur configurables** (11.3), leur rendu en board avec onglets et filtres
(11.4), et la préparation de l'intégration Flaix (11.5, restée en attente côté
Flaix).

*Pourquoi* : chaque buvette travaille différemment. Un board figé ne convient ni
à un stade ni à une cantine.

## Phase 12 — Blocs de consolidation

Reprises transversales sur les modules livrés en 1-10.

## Phase 13 — Mobile V1, parcours client complet

Premier parcours de bout en bout sur React Native : catalogue, panier, créneau,
commande, suivi.

## Phase 14 — Groupes

Événements **privés** réservés aux membres d'un groupe. Fonde la règle de
confidentialité : un lieu dont aucun événement n'est accessible reste masqué,
sans révéler son existence.

## Phase 15 — Dashboard manager

Analytique par organisation et par événement, en lecture seule. Le club voit son
activité sans pouvoir la fausser.

## Phase 16 — Découverte des lieux

`GET /public/venues` avec distance de Haversine. **Deux chemins, deux
seulement** : proximité dans 10 km, ou recherche par mot-clé configuré par le
club. Ni position ni recherche ⇒ liste vide, délibérément.

## Phase 17 — Back-office SUPER_ADMIN

Création de clubs, gestion des utilisateurs, groupes, notifications. Pose le
**modèle de délégation** : seule la plateforme délivre un accès responsable ; un
responsable ne peut créer que des accès opérateur.

## Phase 18 — Plan des buvettes

Image du plan portée par le lieu, affichée dans l'app et après la commande.
Indépendante du catalogue : elle vient du lieu, pas de Flaix.

## Phase 19 — État live et « Je suis arrivé »

Suivi temps réel de la commande, et signal d'arrivée du client — événement
**dédié**, jamais confondu avec une mise à jour de statut.

## Phase 20 — Programme de fidélité

Activation par lieu, solde par organisation, registre immuable. Les points
appartiennent au **club**, pas à Break Eat. Le solde est un cache du registre :
les mouvements passent par `increment` / `decrement`, jamais par une lecture
suivie d'une écriture absolue.

## Phase 21 — Live Activity iOS

Socle backend (APNs HTTP/2, JWT ES256, webhook Flaix signé) et extension
WidgetKit native. Compilée et signée pour la première fois le 24/08/2026.

## Phase 22 — Lieux ouverts en continu

`Venue.operatingMode`. Un restaurant ou une cantine n'a aucun événement à créer :
Break Eat pose un contenant unique et invisible, protégé contre toute
modification. Le wizard saute alors « Événement » et « Créneaux ».

---

# Après les phases — chantiers de mise en service (août 2026)

Ces travaux ne portent pas de numéro de phase : ils rendent livrable ce qui
existait déjà.

## Fiabilité de livraison (24/08)

Le parcours de commande était **inatteignable** dans toutes les versions
livrées : `App.expo.tsx` enregistrait un stub à la place de l'écran d'accueil
d'événement. Corrigé, avec l'adresse d'API gravée et les alertes rendues
visibles sur le web.

## Montée Expo SDK 53 → 57 (25/08)

Imposée par Apple : le SDK iOS 26 est obligatoire, et Xcode 26 ne compile pas
React Native 0.79. Quatre ruptures silencieuses corrigées — dont l'extension
Live Activity qui aurait disparu de la build sans erreur.

**Validée sur appareil réel**, y compris la géolocalisation native, qui n'avait
jamais été montée.

## Accès et remise à zéro (25/08)

Réinitialisation de mot de passe (inexistante jusque-là), suppression de compte,
remise à zéro des données d'une organisation, libellés métier des rôles.

## Ce que ces chantiers ont appris

Une leçon transverse, développée dans `ENGINEERING_MANUAL.md` :
**du code qui « se débrouille » face à une configuration absente transforme une
panne en comportement normal.** Repli silencieux vers localhost, `catch` vide,
validation après écriture, message d'erreur qui réécrit toutes les causes en
une seule — chaque symptôme rapporté par le client pointait ailleurs que sa
cause, et chacun a coûté des heures.

---

# Phases 24 → 73, puis les versions — index

Les phases 1 à 22 sont décrites plus haut. **La suite n'est pas racontée ici** :
chaque phase a sa section dans `ENGINEERING_MANUAL.md` (le pourquoi) et son
entrée dans `CHANGELOG.md` (le quoi). Cet index ne sert qu'à retrouver une
phase par son numéro ; il est généré à partir des titres du manuel, pour qu'il
ne puisse pas les contredire.

- **Phase 23 : n'existe pas** (voir le manuel, début de fichier).
- **Phases 71 à 73** (outbox temps réel, revérification Codex, coupe-circuit
  de limitation) : dans le CHANGELOG seulement, entrée `[1.2.0]`.

| Phase | Date | Sujet (titre de la section du manuel) |
|---|---|---|
| 24-25 | 2026-08-29 | Le plan de la bonne buvette, l'ardoise partagée, et le passage au paiement réel |
| 26 | 2026-09-01 | La TVA par produit |
| 27 | 2026-09-02 | Le retour de paiement |
| 28 | 2026-09-02 | Un seul compte Stripe, celui du club |
| 29 | 06/09/2026 | La journée où une commande payée n'arrivait nulle part |
| 30 | 06/09/2026 | Un poste, une buvette |
| 31 | 06/09/2026 | Le reçu |
| 32 | 07/09/2026 | La cloche, et l'inscription par Apple |
| 33 | 16/09/2026 | Le dashboard qui « sautait » au clic |
| 34 | 17/09/2026 | Archivés, supprimés, démonstration : plus rien ne bloque |
| 35 | 17/09/2026 | Produits manquants |
| 36 | 17/09/2026 | L'alerte « produit manquant », lisible |
| 37 | 18/09/2026 | Suspendre un club suspend vraiment |
| 38 | 18/09/2026 | Revenir dans l'app après avoir payé |
| 39 | 18/09/2026 | Payer dans l'app, pour de bon |
| 40 | 18/09/2026 | Apple Pay : ne pas le proposer tant qu'il ne marche pas |
| 41 | 18/09/2026 | Les clubs lisent leurs données eux-mêmes |
| 42 | 18/09/2026 | Trois verrous de sécurité |
| 43 | 19/09/2026 | Ce qu'un club sait de ses clients |
| 44 | 19/09/2026 | Dire au client qu'il a été remboursé |
| 45 | 19/09/2026 | La carte, entre les mains du comptoir |
| 46 | 19/09/2026 | Le contrat signé, lisible sans le télécharger |
| 47 | 19/09/2026 | Une barre du bas à cinq places |
| 48 | 21/09/2026 | L'anneau de suivi, et l'éclair qui change de couleur |
| 49 | 21/09/2026 | Deux compteurs qui mentaient |
| 50 | 21/09/2026 | Les rapports Flaix, à un clic |
| 51 | 21–23/09/2026 | Des chiffres qui ne se recoupent pas |
| 52 | 23/09/2026 | La cloche, le ✓ et les commandes terminées |
| 53 | 30/09/2026 | Les cinq défauts de l'audit, corrigés |
| 54 | 30/09–01/10/2026 | Les neuf défauts P2 de l'audit |
| 55 | 01/10/2026 | Second passage d'audit : ce que la correction précédente avait ouvert |
| 56 | 09/10/2026 | Les premiers tests des apps web |
| 57 | 10–11/10/2026 | Les réglages qui promettaient ce qui n'existe pas |
| 58 | 11–12/10/2026 | La carte d'un lieu, et la photo qui n'existait pas |
| 59 | 16/10/2026 | Le relais Flaix : un lien par match, et la date qui choisit |
| 60 | 17/10/2026 | Le gabarit FlaiX Expert dans les deux consoles |
| 61 | 17–19/10/2026 | Le logo v2, l'épingle, les favoris |
| 62 | 19/10/2026 | Ce qu'Apple exige, et les gardes qui manquaient |
| 63 | 23/10/2026 | Les informations légales, et leur export |
| 64 | 23/10/2026 | La note d'une commande, et ce que le club en lit |
| 65 | 24/10/2026 | Choisir ses dates, lire contre le passé |
| 66 | 25/10/2026 | La panne du 23, et les trois filets |
| 67 | 25/10/2026 | La CI qui n'avait jamais tourné |
| 68 | 25–26/10/2026 | Les quatre bloquants de l'audit Codex |
| 69 | 26/10/2026 | Les neuf P1, et ce que l'audit se trompait |
| 70 | 26/10/2026 | Les P2 retenus, et l'audit clos |
| 71-73 | 30/10/2026 | Outbox temps réel, revérification Codex, coupe-circuit — CHANGELOG `[1.2.0]` |

## Depuis le 31/10/2026 : des versions, plus des phases

Le travail se compte désormais en **versions** du CHANGELOG. Les leçons de
chaque période sont regroupées dans le manuel (« Six règles… du 31/10 au
03/11 », « Ce que les journées du 05 au 09/11 ont laissé ici », « … du 11 au
17/11 », et **« Les blocs livrés du 21 au 26/11/2026 »**, écrit bloc par bloc
avec les références de code).

**Le chantier du 27 au 29/11 (1.7.72 → 1.7.85)** : aller plus vite.
- Tout se saisit en une fois (événement, club).
- Ce que Flaix sait arrive tout seul : liens complétés, commande fermée, import toutes les 5 min.
- Blasons automatiques, Click & Collect indisponible.
- Avis : notes Flaix, vue de la plateforme, avis des stores.
- La console dit l'état réel d'un match.

Détail : manuel, « Les blocs livrés du 27 au 29/11/2026 ».

**Le chantier du 21 au 26/11 (1.7.42 → 1.7.71)** : les lieux Flaix rejoignent
l'app.
- Les commandes Flaix remontent dans « Mes commandes », avec un suivi en base,
  « prête », la Live Activity et la note.
- Les matchs sont importés depuis Flaix, avec l'heure d'ouverture par match.
- Les notifications réparées : enregistrement, état affiché, reprise,
  catégorie Android.
- Correctif iOS 27 (build 1.1.4) ; widget revu (build 1.1.5).

| Version | Date | Sujet |
|---|---|---|
| 1.2.0 | 2026-10-30 | L'outbox, et la revérification Codex (phases 71-73) |
| 1.3.0 | 2026-10-31 | L'audit V3, et cinq défauts d'argent (puis cinq P2) |
| 1.4.0 | 2026-11-01 | Le calendrier prend forme, et le nom entre dans l'app |
| 1.5.0 | 2026-11-03 | Google de bout en bout, et Android qui compile enfin |
| 1.6.0 | 2026-11-06 | Le ticket, « À ne pas manquer », et la fiche d'un match Flaix |
| 1.6.1 | 2026-11-09 | Un événement se renomme |
| 1.6.2 | 2026-11-09 | Les notifications rangées par date |
| 1.7.0 | 2026-11-09 | Un décompte dans la Live Activity, et un aperçu pour la voir |
| 1.7.1 | 2026-11-09 | Build 38, la mise à jour Expo sur une branche, Android préparé |
| 1.7.2 | 2026-11-09 | La CI remise au vert, Android débloqué côté clé, et un audit |
| 1.7.3 | 2026-11-09 | Le ticket d'après la maquette, et une icône enfin nette |
| 1.7.4 | 2026-11-09 | Mises à jour à distance, et l'audit charge / lien Flaix |
| 1.7.5 | 2026-11-10 | Les deux courses du panier relevées par Codex |
| 1.7.6 | 2026-11-10 | Le super admin crée, le tableau de bord du lieu programme |
| 1.7.7 | 2026-11-10 | Tableau de bord : une liste, une fiche, et le super admin partout |
| 1.7.8 | 2026-11-10 | App : « Mes commandes » lisible, et le reçu s'enregistre en PDF |
| 1.7.9 | 2026-11-10 | Les polices des tableaux de bord servies par le projet |
| 1.7.10 | 2026-11-10 | Le tableau de bord ouvre les chiffres d'un match, pas ses réglages |
| 1.7.11 | 2026-11-10 | App : le jour de l'ouverture, les favoris sans cadre, un ticket qui se lit comme tel |
| 1.7.12 | 2026-11-10 | App 1.1.1 : une icône qui respire (build 43) |
| 1.7.13 | 2026-11-11 | App : clavier, bouton du bas, encoches ; le dossier Flaix en PDF |
| 1.7.14 | 2026-11-11 | « Ta commande est prête » sonne enfin |
| 1.7.15 | 2026-11-11 | App 1.1.2 : l'icône iOS sans effet « verre » (build 44) |
| 1.7.16 | 2026-11-11 | « Prête » durable et sans doublon ; toucher de notification non rejoué |
| 1.7.17 | 2026-11-11 | La gouvernance technique intégrée au dépôt (documentation seule) |
| 1.7.18 | 2026-11-11 | La sauvegarde de nuit, restaurée pour de vrai (essai mensuel) |
| 1.7.19 | 2026-11-11 | CI économe, audit des dépendances, test du temps réel stabilisé |
| 1.7.20 | 2026-11-12 | Failles des dépendances : 62 → 4, et les 4 assumées |
| 1.7.21 | 2026-11-12 | Le ticket dit le lieu ; le détail de commande dit la TVA |
| 1.7.22 | 2026-11-12 | L'image du lieu sur le ticket garde sa forme |
| 1.7.23 | 2026-11-13 | L'image du lieu à sa forme partout ; le plan des buvettes depuis la commande |
| 1.7.24 | 2026-11-13 | L'image du lieu, sans fond |
| 1.7.25 | 2026-11-16 | Le calendrier de la saison en 2 colonnes, grands blasons |
| 1.7.26 | 2026-11-16 | Test croisé entre organisations : deux failles corrigées |
| 1.7.27 | 2026-11-16 | L'invitation d'un club s'accepte |
| 1.7.28 | 2026-11-16 | L'en-tête du lieu : « Prochain événement dans 6 jours » |
| 1.7.29 | 2026-11-16 | Les écrans de commande tutoient le client |
| 1.7.30 | 2026-11-16 | Les créneaux disent leur moment ; poste opérateur sans erreur sur les créneaux communs |
| 1.7.31 | 2026-11-16 | Partager l'addition : un vrai lien, plus de détour par le paiement |
| 1.7.32 | 2026-11-16 | Suivi remis à zéro une minute après le retrait ; Live Activity resserrée (version 1.1.3) |
| 1.7.33 | 2026-11-16 | Console : « point de retrait » au lieu de « fournisseur » |
| 1.7.34 | 2026-11-16 | L'adversaire se corrige aussi sur un lieu BreakEat |
| 1.7.35 | 2026-11-16 | Points de retrait rattachés d'office ; ouverture et fermeture automatiques ; menu « Configuration » |
| 1.7.36 | 2026-11-16 | Un comptoir par défaut pour chaque point de retrait ; plus de créneau passé proposé |
| 1.7.37 | 2026-11-16 | La pastille de l'en-tête du lieu, vraiment décollée |
| 1.7.38 | 2026-11-16 | « Au plus vite » toujours proposé ; la pastille du lieu enfin décollée |
| 1.7.39 | 2026-11-17 | « Au plus vite » efface l'ancien créneau ; créneau passé refusé par le serveur ; client tutoyé partout |
| 1.7.40 | 2026-11-17 | Versions 1.1.3 soumises à Apple et Google ; documentation de gouvernance à jour |
| 1.7.41 | 2026-11-17 | Corrections des audits Codex : paiements abandonnés libérés, panier figé tel que chiffré |
| 1.7.42 | 2026-11-21 | Les campagnes atteignent ceux qui suivent le lieu : favoris copiés au serveur |
| 1.7.43 | 2026-11-21 | « Envoyer aux clients du club » : l'envoi immédiat du back-office vise les clients, plus l'équipe |
| 1.7.44 | 2026-11-21 | Les commandes passées dans Flaix apparaissent dans « Mes commandes » (lecture par e-mail) |
| 1.7.45 | 2026-11-21 | « Ta commande est prête » pour les commandes Flaix (surveillance en mémoire) ; réponse à l'audit Codex |
| 1.7.46 | 2026-11-22 | Réponse à l'audit Codex des notifications (reprise « prête » Flaix, cloche, jeton push) |
| 1.7.47 | 2026-11-22 | Vérification Codex : course du retrait de jeton, public « à tous » unifié |
| 1.7.48 | 2026-11-22 | Commandes Flaix : la phrase d'état est écrite par BreakEat, au tutoiement |
| 1.7.49 | 2026-11-22 | Les commandes Flaix ont le même ticket que les commandes BreakEat |
| 1.7.50 | 2026-11-23 | Commande Flaix « remise » : le client lit « Récupérée » |
| 1.7.51 | 2026-11-23 | Mot de passe oublié : rappel des indésirables, e-mails au tutoiement |
| 1.7.52 | 2026-11-24 | iOS 27 : cycle de vie par scenes, build 1.1.4 (la 1.1.3 plantait au lancement) |
| 1.7.53 | 2026-11-24 | Commande Flaix : la page de commande met la commande sous surveillance (« prête » sans ouvrir « Mes commandes ») |
| 1.7.54 | 2026-11-24 | Import automatique du flux des matchs Flaix (ADR-0018) |
| 1.7.56 | 2026-11-24 | Commande Flaix : Live Activity, suivi en base (15 s / 60 s) |
| 1.7.57 | 2026-11-25 | La commande ouvre à l’heure de Flaix, match par match |
| 1.7.58 | 2026-11-25 | Calendrier Flaix réglé dans « Événements & configuration » : aperçu, activation par lieu, verrou |
| 1.7.59 | 2026-11-25 | Un match terminé n’est plus « ouvert » au calendrier (BUG-2026-053) |
| 1.7.60 | 2026-11-25 | Live Activity Flaix sans jeton dans l’adresse ; « en préparation » s’affiche |
| 1.7.61 | 2026-11-25 | « Fermer » dans la page Flaix ramène à « Mes commandes » ; journal du suivi Flaix |
| 1.7.62 | 2026-11-25 | Commande Flaix : flamme et « en préparation » en direct |
| 1.7.63 | 2026-11-26 | La flamme suit la dernière commande passée |
| 1.7.64 | 2026-11-26 | « Note ta commande » pour les commandes Flaix (relance à 10 min) |
| 1.7.65 | 2026-11-26 | Notifications réenregistrées (BUG-2026-056) ; Live Activity Flaix rattrapée (audit Codex) |
| 1.7.66 | 2026-11-26 | Ticket Flaix : image du lieu, numéro en vert ; widget Live Activity revu (prochaine build) |
| 1.7.67 | 2026-11-26 | Notifications : état affiché vrai, badge et cloche cohérents (audit Codex) |
| 1.7.68 | 2026-11-26 | Build 1.1.5 iOS et Android (widget Live Activity, textes au tutoiement) |
| 1.7.139 | 2026-12-05 | Journal « Liste Flaix lue » : date brute, état, en cours, lieu / événement des trois premières commandes |
| 1.7.140 | 2026-12-05 | « Mes commandes » : l'onglet « Récupérées » devient un seul fil par date de commande, annulées comprises |
| 1.7.141 | 2026-12-05 | Écran du lieu : l'affiche reprend toute la tuile du calendrier (120 pt) ; la carte « Commander » garde la petite (44 pt) |
| 1.7.142 | 2026-12-05 | Avatar : un client connecté voit ses initiales (accueil, profil), plus une silhouette vide ; photo perso pour la build 1.1.7 |
| 1.7.144 | 2026-12-06 | Console : Rewards en tête de Configuration (mis en avant) ; « Mon lieu » perd l'ancienne case fidélité et la carte Branding |
| 1.7.145 | 2026-12-06 | Rewards étape 2 : paliers et produits (console), frise et « Utiliser » (app), QR code tournant, « Remettre » / « Refuser » (app opérateur) ; mouvement DÉPENSE |
| 1.7.146 | 2026-12-06 | Un événement terminé dans Flaix (sorti du flux après son début) se ferme dans BreakEat ; la fiche importée renvoie à « Terminer » (BUG-2026-087) |
| 1.7.167 | 2026-12-15 | « Ta commande est prête, N min en avance » : notification (serveur) et pastille du ticket (app, publiée à distance le 15/12), ADR-0028 |
| 1.7.168 | 2026-12-15 | Rewards : blasons sur la frise, fond de collection et images des défis choisis par le club, éclairs jaunes, ADR-0029 |
| 1.7.169 | 2026-12-15 | « Mon VOLT » : le solde et la frise sans bloc orange (un seul : la carte) ; « Les défis » dans leur propre section ; VOLT CLUB = l'album |
| 1.7.170 | 2026-12-16 | « Mon VOLT » en trois onglets (Ma carte, Collection, Défis), récompenses sous les Éclairs ; éclair du calendrier contre le bord droit, plus gros |
| 1.7.175 | 2026-12-18 | Pas de commande Flaix sans compte : le lien de commande exige une session et l'e-mail du compte (triple paiement du 16/12, ADR-0031) |
| 1.7.176 | 2026-12-21 | Temps réel : `engine.io` 6.6.13 et `ws` 8.23.4, trois dénis de service fermés (audit Codex, BUG-2026-096) |
| 1.7.177 | 2026-12-21 | Synchronisation Flaix : un événement non enregistré se voit dans la console, et une réponse jamais importée est relue (audit Codex, BUG-2026-098) |
| 1.7.178 | 2026-12-21 | Alerte des dépendances réparée (elle restait toujours verte, BUG-2026-097) ; `cross-spawn`, `minimatch` 11 et `ws` 7 de l'outillage Expo corrigés |
| 1.7.179 | 2026-12-21 | Synchronisation Flaix : un match en cours mal rempli chez Flaix ne ferme plus la commande, et la console le dit (BUG-2026-099) |
| 1.7.180 | 2026-12-22 | « Envoyer à un proche » : un lien secret par commande en cours, vers une page publique qui suit la commande en direct, sans nom, e-mail ni prix ; fermée 2 h après la remise (ADR-0032) |
| 1.7.181 | 2026-12-22 | Bon partagé (audit) : « réessaie » quand Flaix est muet, lien déjà donné rendu sans appel à Flaix, page publique jamais en cache, codes et jetons masqués dans le journal (BUG-2026-100) |
| 1.7.182 | 2026-12-22 | Avis Flaix rangés par la règle des ventes (jamais chez deux clubs), moyenne sur toutes les notes, Comptabilité qui dit ne compter que BreakEat, ticket « En préparation » (BUG-2026-101) |
| 1.7.183 | 2026-12-22 | Aperçu WhatsApp/iMessage du lien d'un bon : « Commande n° X à récupérer », le lieu et le point de retrait (fonction Vercel pour les robots d'aperçu) |
| 1.7.184 | 2026-12-22 | Lieux d'essai : réglage par lieu au back-office, avec une date de passage en réel (ADR-0033) ; les Tigres de Miami sortent du CA ; mise à jour des téléphones groupée publiée |
| 1.7.187 | 2026-12-23 | Console : « Avis clients » dans le menu avec pastille, bandeau des nouveaux avis sur le tableau de bord, par lieu |
| 1.7.186 | 2026-12-22 | Back-office : « Clients » = vrais clients actifs, inscrits ou ayant commandé depuis les stores (21/11) |
| 1.7.185 | 2026-12-22 | Back-office : pastille « nouveaux avis » sur « Avis clients » dans le menu |
| 1.7.174 | 2026-12-18 | « Fermé dans Flaix » en rouge (console et app) ; la fraîcheur de la synchronisation Flaix — dernière lecture, dernière erreur — dite au club (audit Codex) |
| 1.7.173 | 2026-12-17 | Une heure de fin avancée dans Flaix (même déjà passée) ferme la commande à l'heure : flux lu avec les terminés, relu chaque minute le jour du match (BUG-2026-094) |
| 1.7.172 | 2026-12-16 | Audit Codex VOLT / Rewards : dette après une remise défaite dite en clair (app, comptoir), jamais de solde négatif à l'écran ; carte gagnée gardée (BUG-2026-093) |
| 1.7.171 | 2026-12-16 | Le téléphone du comptoir : autorisé depuis la console (QR de 30 min, sans compte), il scanne la carte VOLT et décompte d'un toucher ; QR de la carte tournant (30 s), code tapé en lecture seule, ADR-0030 |
| 1.7.166 | 2026-12-14 | Les commandes BreakEat (`Order`) des lieux d'essai ne comptent plus non plus : `perimetreCa` + `common/helpers/lieux-d-essai.ts` |
| 1.7.165 | 2026-12-14 | Lieux d'essai écartés de tous les comptes Flaix : Stade Marie-Marvingt, Le Mans FC, Stade Marcel-Michelin (`LIEUX_D_ESSAI`) |
| 1.7.164 | 2026-12-14 | Les commandes Flaix remises depuis le 01/12/2026 comptent dans « Mes clients », le tableau de bord du club, la page d'un match et le CA du back-office (une seule règle, `flaix/ventes-flaix.ts` ; BUG-2026-092, ADR-0026 révisée) |
| 1.7.163 | 2026-12-08 | Console : un seul module « VOLT CLUB · Rewards » (onglets Rewards, Collection des cartes, Configuration VOLT CLUB ; `/volt-club` y renvoie) ; app : section « Mes cartes de collection » dans Mon VOLT (publiée à distance le 08/12) |
| 1.7.162 | 2026-12-08 | Bouton « Mes commandes » : rond à la couleur de l'étape, sac blanc, éclair de la couleur du rond ; intitulé en arc concentrique au rond ; éclair de l'en-tête blanc et à plat (publiée à distance le 08/12) |
| 1.7.161 | 2026-12-08 | VOLT CLUB, étape 3 : l'app — album, défis et jauges des missions, carte en grand, revente contre des Éclairs, révélation animée des cartes gagnées ; « Mes commandes » écrit en arc sous le rond, Raleway ExtraBold (publiée à distance le 08/12) |
| 1.7.160 | 2026-12-08 | VOLT CLUB, étape 2 : console du club (collection, défis et missions, revente), 5 missions et 6 cartes par défi, photo de joueur en portrait ; le blason d'un palier ne s'efface plus à l'enregistrement (BUG-2026-091) |
| 1.7.159 | 2026-12-08 | VOLT CLUB, étape 1 : serveur — cartes de joueurs par lieu et saison, défis composés par le club (8 briques, 1 à 3 niveaux, passés à 5 missions en 1.7.160), album calculé à la lecture, revente par rareté contre des Éclairs (ADR-0027) |
| 1.7.158 | 2026-12-08 | Correction : les ventes Flaix ne comptent qu'à partir du chiffre officiel de Rémi, arrêté à une date (`VENTES_FLAIX_DEPUIS`) ; sans lui, rien de Flaix (commandes d'essai) |
| 1.7.157 | 2026-12-08 | Les ventes Flaix (passées depuis l'app) comptent dans le CA TTC/HT et les commandes du back-office, HT taux par taux, part Flaix dite sous chaque chiffre (ADR-0026) |
| 1.7.156 | 2026-12-07 | L'éclair immobile partout (seul le sac « Mes commandes » bouge), burger-soda-hot-dog à 70 % et immobiles, carte VOLT sans « BreakEat », le mot VOLT sur la page du programme, « VOLT, comment ça marche » déplacé dans le profil |
| 1.7.155 | 2026-12-07 | Version minimale de l'app pilotée par le serveur (back-office « Version de l'app », écran « Mets à jour BreakEat », « J'ai une commande en cours ») ; mises à jour à distance appliquées au retour après 10 min d'absence (ADR-0025) |
| 1.7.154 | 2026-12-07 | Carte VOLT plus stylée (dégradé, filigrane, QR blanc sans fond, « mode scan » noir sur blanc au toucher), relief du mot VOLT raccourci, burger-soda-hot-dog au trait dans « Mes commandes » vide |
| 1.7.153 | 2026-12-07 | La fête des Éclairs (ADR-0024 : animation à chaque gain, redessinée d'après la vidéo de Rémi), le mot VOLT de Rémi sur la carte, un sac dans « Mes commandes », retouches de l'écran du lieu |
| 1.7.152 | 2026-12-06 | VOLT : nom du programme, carte membre (QR + code, lecture seule au comptoir), blasons par palier gardés pour toujours (ADR-0023), éclair 3D, page « comment ça marche », icônes du profil |
| 1.7.151 | 2026-12-06 | Avatars gagnés par exploits (ADR-0022) ; audit Codex Rewards : un total arrivé tard crédite encore (BUG-2026-089), le QR cesse de relire après la remise |
| 1.7.150 | 2026-12-06 | « Mes informations » : toucher son avatar pour le changer |
| 1.7.149 | 2026-12-06 | Console : la photo d'un lieu s'enregistre dès son dépôt (BUG-2026-088) |
| 1.7.148 | 2026-12-06 | Avatars au choix (12, et 6 à débloquer) ; à la première connexion, genre et année de naissance facultatifs |
| 1.7.147 | 2026-12-06 | Flaix seul maître de la date, de l'heure et de l'ouverture (décision de Rémi) ; la fiche d'un événement importé affiche ce que Flaix dit |
| 1.7.143 | 2026-12-05 | Rewards, étape 1 : Éclairs d'un lieu sur le total TTC Flaix, crédités à la remise ; plan réglé dans la console ; écran Rewards du lieu, éclair à côté du profil (ADR-0021) |
| 1.7.138 | 2026-12-05 | Journal « Liste Flaix lue » : ce que Flaix rend pour « Mes commandes » (récentes, lieux) |
| 1.7.137 | 2026-12-05 | Journal : lieux présents dans la liste Flaix du client, champs d'identité remplis dans le lien |
| 1.7.136 | 2026-12-05 | Dôme, paiement réel : le suivi refusé dit les commandes récentes de la liste, la forme du jeton, le nombre rendu par Flaix |
| 1.7.135 | 2026-12-05 | Webhooks : joker nommé (`webhooks/*path`, Express 5) ; vieilles commandes Flaix écartées en `debug` |
| 1.7.134 | 2026-12-05 | Les commandes Flaix écartées disent pourquoi (raison, longueur du jeton, date de la plus récente) |
| 1.7.133 | 2026-12-04 | « 0 commande lue » chez Flaix : journaux du lien et du suivi (empreinte de l'e-mail) ; CI réparée (test du sac kraft) |
| 1.7.132 | 2026-12-04 | « Note ta commande » dit le lieu ; avis : lieu et buvette ; calendrier du lieu par deux mois ; sac kraft quand rien n'est en cours |
| 1.7.131 | 2026-12-04 | Écran verrouillé : fil des étapes du ticket, logo sans fond, « min » après le décompte (natif : build 1.1.6) |
| 1.7.130 | 2026-12-04 | « Reçue » devient « Commande envoyée » dans la Live Activity (serveur ; app à distance ; Dynamic Island et accent jaune à la build 1.1.6) |
| 1.7.129 | 2026-12-04 | Le ticket montre les trois étapes (« le fil dit tout ») ; « Reçue » devient « Envoyée » |
| 1.7.128 | 2026-12-04 | Le reçu Flaix et son « Fermer » mènent vraiment à « Mes commandes » (messages de la page relayés) |
| 1.7.127 | 2026-12-04 | Commande Flaix passée : le client arrive sur « Mes commandes » |
| 1.7.126 | 2026-12-04 | Réseau de stade : panne de renouvellement sans déconnexion ; 60 s de grâce pour le jeton de renouvellement (ADR-0020) |
| 1.7.125 | 2026-12-04 | Renouvellement de session plus compté comme connexion (effet sur le compte) ; PREVIEW.md corrigé |
| 1.7.124 | 2026-12-04 | Écran du lieu : mois passés masqués, affiche à la taille d'un blason |
| 1.7.123 | 2026-12-04 | Changement de compte : génération du jeton push changée après la pose du nouveau jeton |
| 1.7.122 | 2026-12-04 | Jeton push : fin de la boucle iOS, inscription pour le bon compte ; numéro du talon lisible |
| 1.7.121 | 2026-12-04 | Incident du Dôme : jeton expiré → 401 et renouvellement au lieu d'un passage en anonyme ; le lien Flaix garde l'e-mail du client |
| 1.7.120 | 2026-12-01 | Favoris rangés par compte (décision de Rémi) ; l'ancienne liste rattachée au compte du téléphone |
| 1.7.119 | 2026-12-01 | Relecture Codex : changer de compte vide l'écran, réponses tardives de l'ancien compte ignorées, effacement des copies fiable |
| 1.7.118 | 2026-12-01 | Audit Codex : copies du téléphone (lieux, calendriers) rangées par compte, effacées à la déconnexion et au changement de compte |
| 1.7.117 | 2026-12-01 | Calendriers consultés gardés sur le téléphone (affichés aussitôt) ; lieu proche préparé en 0,3-1,5 s |
| 1.7.116 | 2026-12-01 | Audit Codex ouverture/réseau : fiche du lieu partagée (×6 au banc), préchargement d'images borné, banc « calendrier » corrigé |
| 1.7.115 | 2026-12-01 | Tableau de bord du back-office : ventes de l'ancienne plateforme incluses (variables Railway) |
| 1.7.114 | 2026-12-01 | Bibliothèque des blasons filtrée par sport et par niveau ; Ligue 3, Division 1 et 2 de hockey reconnues |
| 1.7.113 | 2026-12-01 | Écran du lieu immédiat : fiche préparée au toucher et gardée ; blasons Wikimedia en miniature (1,5 Mo → 73 Ko) ; l'accueil attend la position |
| 1.7.112 | 2026-12-01 | Même liste pour tout un stade (×10 au banc) ; accueil affiché depuis la copie locale ; requêtes non urgentes décalées au démarrage |
| 1.7.111 | 2026-12-01 | Accueil plus léger : liste des lieux sans calendrier, recherche bornée (débit ×2 au banc) |
| 1.7.110 | 2026-12-01 | Le contrôle du stockage d'images se refait après un échec (2, 5, 10, 30 min) |
| 1.7.109 | 2026-12-01 | Calendrier de la saison : blasons sans rond, carte du match juste sous sa rangée |
| 1.7.108 | 2026-12-01 | 2e audit Codex : JPEG/WebP malformés refusés, plafonds 2 000/1 024 px, sport avant ligue devinée, slug archivé intact ; variables R2 diagnostiquées sur /ready |
| 1.7.107 | 2026-12-01 | Stockage d'images éprouvé au démarrage (écriture + lecture publique), lisible sur /ready |
| 1.7.106 | 2026-12-01 | Audit Codex : droits avant le fichier et limite par compte au dépôt d'images, images malformées refusées, sport/ligue cohérents, blason manuel protégé |
| 1.7.105 | 2026-12-01 | Favoris : la photo garde sa forme (cadre à ses proportions), plus coupée en rond |
| 1.7.104 | 2026-11-30 | « À ne pas manquer » : blasons sans rond, lieu en orange foncé (proposition A choisie par Rémi) ; blason cassé → initiales |
| 1.7.103 | 2026-11-30 | Logo déposé : fond uni retiré, marges rognées — seul le logo reste |
| 1.7.102 | 2026-11-30 | Revue Codex : file d'appels Flaix bornée (500, 5 s), « EN RETARD » juste, Live Activities en échec en pause, index |
| 1.7.101 | 2026-11-30 | Dépôt d'images (photo du lieu, logo du club) : recadrées dans la console, rangées dans un compartiment S3/R2 — éteint jusqu'au compartiment (ADR-0019) |
| 1.7.100 | 2026-11-30 | Sport et ligue de chaque club : ils choisissent les blasons ; jamais un blason d'un autre sport |
| 1.7.99 | 2026-11-30 | Audit capacité Codex : Live Activities toutes rattrapées (> 200), lecture partagée et plafond d'appels vers Flaix, suivi en file et « EN RETARD » au journal |
| 1.7.98 | 2026-11-30 | Un logo mis dans la photo du lieu : entier, centré, sur fond blanc (proportions lues) ; conseil dans le dashboard |
| 1.7.97 | 2026-11-30 | Audit chirurgical Codex : faux « prête » rouvert, « Note ta commande » retenté (3 essais), compétition bornée, ticket accessible |
| 1.7.96 | 2026-11-30 | Blasons entiers dans leur rond, rappel de note consolidé, « ouvre à null » corrigé, auto-audit du 29-30/11 |
| 1.7.95 | 2026-11-30 | Commandes Flaix : retour en arrière suivi, remise manquée retenue (note et rappel), rappel abandonné tracé |
| 1.7.94 | 2026-11-30 | La compétition d'un match (Coupe de France, Ligue Europa…) sous l'adversaire ; lue dans le nom, le tiret ne casse plus le blason |
| 1.7.93 | 2026-11-30 | Blasons : l'article « Les » ignoré (hôte reconnu), variantes Spartiates et Rapaces, tests sur les vrais cas |
| 1.7.92 | 2026-11-30 | « Mes commandes » : nouveau ticket (talon, ligne de découpe, talon arraché), deux onglets, « En cours » par défaut |
| 1.7.91 | 2026-11-30 | Audit de suivi Codex : seule la dernière recherche des lieux s'affiche, reprises affinées, raisons des failles ignorées |
| 1.7.90 | 2026-11-29 | Audit Codex, suite : lectures reprises dans l'app, export Android 17,3 → 7,3 Mo, recherche des lieux proches ×5 |
| 1.7.89 | 2026-11-29 | « Mot de passe oublié » dans le dashboard et le back-office (parcours serveur de l'app, déjà en place) |
| 1.7.88 | 2026-11-29 | Audit Codex : un démarrage raté arrête le processus, Next.js 15.5.29, `effect` corrigé |
| 1.7.87 | 2026-11-29 | Blasons : ligues (départage Ligue 1 / Magnus), import d'une liste, Ligue 1 et Ligue Magnus prêtes à coller |
| 1.7.86 | 2026-11-29 | Documentation des blocs du 27 au 29/11 |
| 1.7.85 | 2026-11-29 | Le blason passe devant l'affiche pour un match de sport |
| 1.7.84 | 2026-11-29 | Blasons automatiques : adversaire lu dans le nom, bibliothèque des clubs (back-office) |
| 1.7.83 | 2026-11-29 | Commande fermée dans Flaix suivie (import toutes les 5 min) ; « Click & Collect indisponible » par événement |
| 1.7.82 | 2026-11-28 | Créer un club en une fois (logo, photo, ouverture, mots-clés, calendrier Flaix) |
| 1.7.81 | 2026-11-28 | Créer un événement en une fois (lien Flaix, adversaire, blason, affiche) |
| 1.7.80 | 2026-11-28 | Chaque lien de match Flaix reçoit topbar=0 et les étiquettes d'identité (import, console, remise à l'app) |
| 1.7.79 | 2026-11-27 | Avis sur les stores : demande après la feuille, « Noter BreakEat » dans le profil |
| 1.7.78 | 2026-11-27 | Back-office : tous les avis, filtrables, nouveaux signalés (et sur le tableau de bord) |
| 1.7.77 | 2026-11-27 | Les notes des commandes Flaix arrivent dans « Avis » (admin, back-office) |
| 1.7.76 | 2026-11-27 | Lien coordonnees-gps.fr sous les champs GPS (admin, back-office) |
| 1.7.75 | 2026-11-27 | Affiches du calendrier en grand, à leur vraie forme (paysage Flaix) |
| 1.7.74 | 2026-11-27 | Console : un match Flaix affiche son état réel (ouvert, bientôt, terminé), statuts en français |
| 1.7.73 | 2026-11-27 | Une commande Flaix s'ouvre dans BreakEat (suivi, détail, « Signaler un problème ») |
| 1.7.72 | 2026-11-26 | Documentation de passation : manuel bloc par bloc (21 → 26/11), carte, architecture, modèle, déploiement, comptes rendus |
| 1.7.71 | 2026-11-26 | « Mes commandes » triées par date, BreakEat et Flaix mêlées (BUG-2026-058) |
| 1.7.70 | 2026-11-26 | Android : catégorie « Commandes » (son, bannière) pour les notifications de commande |
| 1.7.69 | 2026-11-26 | « Prête » BreakEat : panne Expo silencieuse reprise (BUG-2026-057) |
| 1.7.55 | 2026-11-24 | Android : feuille des coordonnées sous la barre de navigation et le clavier (BUG-2026-050) |

---

# Ce qui reste

Voir `../REPRISE.md`, section **« ÉTAT AU 09/11/2026 — LIRE D'ABORD »** — tenue
à jour, contrairement à cette section qui fige un état.

Le chantier structurant, décidé le 09/11/2026 : **faire remonter les commandes
de Flaix vers BreakEat par API** — porté par le développeur Flaix ; côté BreakEat,
la Live Activity et la note du bon de commande s'y brancheront. Une commande passée dans Flaix ne crée rien
chez BreakEat ; or la Live Activity (et son décompte), la note d'une commande,
la fidélité et « Je suis arrivé » partent tous d'une commande enregistrée
chez nous. Les trois lieux en production sont en Flaix : tant que ce flux
n'existe pas, ces fonctions y restent éteintes. Les décisions qui le
conditionnent sont dans `FRONTIERE_FLAIX_OPS.md`.

Autre chantier ouvert : **wizard et demo-setup idempotents** — ils recréent
tout à chaque passage.
