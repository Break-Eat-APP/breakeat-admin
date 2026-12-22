# BREAK EAT Engineering Manual

Version: living developer handbook

## Dernière mise à jour

- **29/11/2026 — 1.7.85 — Claude Code (pour Rémi)** : ajout de « Les blocs
  livrés du 27 au 29/11/2026 » (état réel des matchs dans la console, affiches,
  avis Flaix et plateforme, avis des stores, liens complétés, création en une
  fois, fermeture Flaix, Click & Collect indisponible, blasons automatiques).
- **26/11/2026 — 1.7.71 — Claude Code (pour Rémi)** : ajout de « Les blocs
  livrés du 21 au 26/11/2026 », en fin de document. Il couvre les commandes
  Flaix dans « Mes commandes », le suivi durable, la Live Activity et
  « prête » Flaix, l'import du flux des matchs, « Note ta commande », la
  flamme, les notifications (enregistrement, état, reprise, catégorie
  Android), iOS 27 et les builds 1.1.4 et 1.1.5, les corrections Android et
  le tri de « Mes commandes ». Raison : passation (gouvernance § 7).
  Références : CHANGELOG 1.7.42 → 1.7.71, ADR-0013, 0015, 0018, BUG-2026-049
  → 058.

## Purpose

This document is the technical notice for BREAK EAT.

It must explain the application as if the team had built a complex machine and a future developer needed to understand every assembled block.

The goal is not marketing documentation. The goal is operational understanding.

If a new developer joins tomorrow, this manual must let them understand:

- what was built;
- why it was built that way;
- how each block works;
- where the code lives;
- which exact files and lines matter;
- how modules connect;
- what must not be changed casually;
- how to test or debug the block.

## Mandatory Rule

Every implementation task must update this manual.

No task is complete until `ENGINEERING_MANUAL.md` references the important code that was created or modified.

## Required Entry Format

Each task must add a section using this structure:

```text
## [YYYY-MM-DD] [Module or Block Name]

### What Was Built

Explain the concrete block that was created or modified.

### Why It Was Built

Explain the product, architecture or reliability reason.

### How It Works

Explain the runtime behavior step by step.

### Code References

- path/to/file.ts:line - what this line/function/class is responsible for
- path/to/other-file.ts:line - why this matters

### Data Flow

Explain how data enters the block, how it changes, and where it exits.

### Dependencies

List internal modules and external packages used by this block.

### Tests and Verification

List tests added and manual checks performed.

### Risks and Safe Change Rules

Explain what future developers must be careful with.

### Debugging Notes

Explain how to inspect logs, reproduce issues or validate behavior.
```

## Code Reference Rules

- References must point to real files.
- References must include line numbers once code exists.
- Do not reference generated files vaguely.
- Do not write "see module" without pointing to the exact file.
- For critical flows, reference the entry point and the persistence point.
- For realtime flows, reference the persistence point and the event emission point.
- For order flows, reference the state transition validation and audit trail write.

## Critical Blocks That Must Be Documented

The following blocks require detailed manual entries:

- project foundation;
- authentication;
- organizations and permissions;
- events and venues;
- suppliers and pickup points;
- products, categories and stock;
- cart;
- Stripe payment;
- order creation;
- order state machine;
- order audit trail;
- realtime outbox;
- dashboard snapshot;
- WebSocket reconnect behavior;
- slot allocation;
- Flaix decision application;
- feature flags;
- operator dashboard;
- public ready screen;
- deployment and monitoring.

## Documentation Quality Bar

A manual entry is acceptable only if another developer can answer:

- what changed?
- why was this decision made?
- where is the code?
- what line starts the flow?
- where is data persisted?
- where are events emitted?
- what tests protect it?
- what can break if it is changed?

If these questions cannot be answered, the implementation task is not finished.

---

## Sommaire des phases — où trouver quoi

Ce manuel a connu **deux formats de titre** : les premières entrées s'écrivent
`## [2026-05-25] Phase 1 — …`, les récentes `## Phase 46 — …`. Une phase peut
aussi être couverte par une entrée qui ne porte pas son numéro (« Phase mobile
16→18 », « Phases 24-25 »), ou n'avoir qu'un audit. Chercher « Phase 16 » ne
suffit donc pas : d'où ce sommaire.

Il est **généré depuis les titres réels** du fichier — le réécrire à la main le
rendrait faux dès la phase suivante. À regénérer quand des phases sont ajoutées.

| Phase | Entrée(s) du manuel |
|---|---|
| **1** | Phase 1 — Project Foundation _(audit : Codex Audit Corrections — Phase 1 & 2 · Audit Global — Phases 1→10)_ |
| **2** | Phase 2 — Auth + Organizations _(audit : Codex Audit Corrections — Phase 2 & 3 · Audit Global — Phases 1→10)_ |
| **3** | Phase 3 — Events, Venues, Suppliers, Pickup Points _(audit : Audit Global — Phases 1→10)_ |
| **4** | Phase 4 — Products, Categories, Stock _(audit : Codex Audit Phase 4 — UUID Fix + Stock/Product validations + Categories tests · Audit Global — Phases 1→10)_ |
| **5** | Phase 5 — Cart, Checkout, Stripe Connect, Orders _(audit : Codex Audit P1/P2/P3 — Phase 5 Hardening · Codex Audit Phase 5 (2e passe) — SOURCE DE VÉRITÉ pipeline + checkout · Audit Global — Phases 1→10)_ |
| **6** | — _(audit : Audit Phase 6 — Findings & Corrections · Audit Global — Phases 1→10)_ |
| **7** | Phase 7 — Slots + Flaix Foundation _(audit : Audit Global — Phases 1→10)_ |
| **8** | Phase 8 — Dashboards + Public Screens _(audit : Audit Global — Phases 1→10)_ |
| **9** | Phase 9 — CMS basique + Feature Flags _(audit : Audit Global — Phases 1→10)_ |
| **10** | Phase 10 — QA, Rush Tests, Déploiement _(audit : Audit Global — Phases 1→10)_ |
| **11** | Phase 11 — Admin Panel (Next.js 15) · Phase 11 — Écrans opérateur configurables (fondation backend : schéma + module) _(audit : Audit Phase 11 & 12 — P1 Security Fix + P2 Branding Fix)_ |
| **11.3** | Phase 11.3 — UI admin : écrans opérateur configurables (templates + application par événement) |
| **11.4** | Phase 11.4 — Board opérateur : rendu des écrans configurables (onglets + filtrage + Récap produits) |
| **11.4c** | Phase 11.4c — Board opérateur : regroupement visuel « X commandes similaires » |
| **12** | Phase 12 — Blocs 12.7 · 12.8 · 12.9 — Admin Panel complet · Phase 12 — Admin Panel V1 Complet + Operator Home V2 |
| **13** | Phase 13 — Mobile V1 — Parcours Client Complet |
| **14** | Phase 14 — Groupes, accès privé aux événements & Back Office (SUPER_ADMIN) |
| **15** | Phase 15 — Dashboard Manager (analytics org/événement, lecture seule) |
| **16** | Phase mobile 16→18 — Découverte lieux, Backoffice, Vercel, EAS, Plan buvettes |
| **17** | Phase mobile 16→18 — Découverte lieux, Backoffice, Vercel, EAS, Plan buvettes |
| **18** | Fondation push Expo (Phase 18) · Phase mobile 16→18 — Découverte lieux, Backoffice, Vercel, EAS, Plan buvettes |
| **19** | Phase 19 — État live des commandes + « Je suis arrivé » |
| **20** | Phase 20 — Programme de fidélité (gain + utilisation) |
| **21** | Phase 21 — Live Activity iOS (socle backend + extension native) |
| **22** | Phase 22 — Lieux ouverts en continu (`Venue.operatingMode`) |
| **24** | Phases 24-25 — Le plan de la bonne buvette, l'ardoise partagée, et le passage au paiement réel |
| **25** | Phases 24-25 — Le plan de la bonne buvette, l'ardoise partagée, et le passage au paiement réel |
| **26** | Phase 26 — La TVA par produit (2026-09-01) |
| **27** | Phase 27 — Le retour de paiement (2026-09-02) |
| **28** | Phase 28 — Un seul compte Stripe, celui du club (2026-09-02) |
| **29** | Phase 29 — La journée où une commande payée n'arrivait nulle part (06/09/2026) |
| **30** | Phase 30 — Un poste, une buvette (06/09/2026) |
| **31** | Phase 31 — Le reçu (06/09/2026) |
| **32** | Phase 32 — La cloche, et l'inscription par Apple (07/09/2026) |
| **33** | Phase 33 — Le dashboard qui « sautait » au clic (16/09/2026) |
| **34** | Phase 34 — Archivés, supprimés, démonstration : plus rien ne bloque (17/09/2026) |
| **35** | Phase 35 — Produits manquants (17/09/2026) |
| **36** | Phase 36 — L'alerte « produit manquant », lisible (17/09/2026) |
| **37** | Phase 37 — Suspendre un club suspend vraiment (18/09/2026) |
| **38** | Phase 38 — Revenir dans l'app après avoir payé (18/09/2026) |
| **39** | Phase 39 — Payer dans l'app, pour de bon (18/09/2026) |
| **40** | Phase 40 — Apple Pay : ne pas le proposer tant qu'il ne marche pas (18/09/2026) |
| **41** | Phase 41 — Les clubs lisent leurs données eux-mêmes (18/09/2026) |
| **42** | Phase 42 — Trois verrous de sécurité (18/09/2026) |
| **43** | Phase 43 — Ce qu'un club sait de ses clients (19/09/2026) |
| **44** | Phase 44 — Dire au client qu'il a été remboursé (19/09/2026) |
| **45** | Phase 45 — La carte, entre les mains du comptoir (19/09/2026) |
| **46** | Phase 46 — Le contrat signé, lisible sans le télécharger (19/09/2026) |
| **47** | Phase 47 — Une barre du bas à cinq places (19/09/2026) |
| **48** | Phase 48 — L'anneau de suivi, et l'éclair qui change de couleur (21/09/2026) |
| **49** | Phase 49 — Deux compteurs qui mentaient (21/09/2026) |
| **50** | Phase 50 — Les rapports Flaix, à un clic (21/09/2026) |
| **51** | Phase 51 — Des chiffres qui ne se recoupent pas (21–23/09/2026) |
| **52** | Phase 52 — La cloche, le ✓ et les commandes terminées (23/09/2026) |
| **53** | Phase 53 — Les cinq défauts de l'audit, corrigés (30/09/2026) |
| **54** | Phase 54 — Les neuf défauts P2 de l'audit (30/09–01/10/2026) |
| **55** | Phase 55 — Second passage d'audit : ce que la correction précédente avait ouvert (01/10/2026) |
| **56** | Phase 56 — Les premiers tests des apps web (09/10/2026) |
| **57** | Phase 57 — Les réglages qui promettaient ce qui n'existe pas (10–11/10/2026) |
| **58** | Phase 58 — La carte d'un lieu, et la photo qui n'existait pas (11–12/10/2026) |
| **59** | Phase 59 — Le relais Flaix : un lien par match, et la date qui choisit (16/10/2026) |

**Deux cas particuliers, à connaître :**

- **Phase 6 — commandes en temps réel et outbox.** Elle a été construite avant
  que ce manuel ne prenne le relais : seul son **audit** du 01/06/2026 y figure.
  Ce qu'elle a produit se lit dans `brain/ORDER_STATE_MACHINE.md`, le module
  `backend/src/modules/realtime/`, et le document d'origine
  `phases de DEV/PHASE_6_ORDERS_REALTIME_OUTBOX.docx`.
- **Phase 23 — n'existe pas.** La numérotation passe de 22 à 24 : un numéro
  sauté, rien de perdu. Ne pas le réattribuer, il rendrait l'historique illisible.

**Les phases 1 à 14 ont aussi un document Word d'origine** dans `phases de DEV/`
(le cahier des charges écrit avant construction). Cette méthode s'est arrêtée le
07/06/2026 : depuis, ce manuel est le seul récit tenu à jour.

---

## [2026-05-25] Phase 1 — Project Foundation

### What Was Built

Monorepo Turborepo + pnpm avec 4 packages : `backend` (NestJS), `apps/admin` (Next.js), `apps/operator` (Next.js), `apps/mobile` (React Native CLI). Infrastructure Docker locale (PostgreSQL 16 + Redis 7). CI GitHub Actions. Fichiers de config racine (ESLint, Prettier, gitignore, env.example).

### Why It Was Built

Aucune logique métier ne peut être développée sans une base technique stable. Cette phase garantit que TypeScript strict est actif partout, que tous les packages démarrent, que le CI est opérationnel, et que les conventions (formatage, lint, paths d'import) sont fixées une fois pour toutes.

### How It Works

**Démarrage local (ordre) :**
1. `docker-compose up -d` → PostgreSQL sur :5432, Redis sur :6379
2. `cp .env.example .env` → remplir les valeurs
3. `pnpm install` à la racine → installe tous les packages via workspaces
4. `cd backend && pnpm start:dev` → NestJS démarre sur :3000
5. `GET http://localhost:3000/health` → `{ status: "ok", timestamp: "...", environment: "development", version: "0.1.0" }`
6. `cd apps/admin && pnpm dev` → Next.js admin sur :3001
7. `cd apps/operator && pnpm dev` → Next.js operator sur :3002
8. `cd apps/mobile && pnpm start` → Metro bundler (Android/iOS setup requis séparément)

**Pipeline Turborepo :**
- `pnpm turbo lint` → ESLint sur tous les packages en parallèle
- `pnpm turbo typecheck` → tsc --noEmit sur tous les packages
- `pnpm turbo build` → build séquencé (dépendances d'abord via `dependsOn: ["^build"]`)
- Cache Turborepo dans `.turbo/` — un package non modifié n'est pas recompilé

**NestJS bootstrap :**
- `backend/src/main.ts:1` → `import './instrument'` — Sentry chargé en premier absolu
- `backend/src/main.ts:9` → `NestFactory.create(AppModule)` — création de l'application
- `backend/src/main.ts:18` → `ValidationPipe` global — actif pour toutes les routes dès Phase 2
- `backend/src/main.ts:25` → CORS configuré via `CORS_ORIGINS` env
- `backend/src/main.ts:29` → prefix global `/api/v1`

**Health check :**
- `backend/src/health/health.controller.ts:26` → méthode `check()` — retourne `HealthResponse`
- Route : `GET /health` (sans prefix `/api/v1` car configuré sur le controller directement)
- Doit répondre sans authentification — jamais ajouter de guard sur ce controller

**Configuration centralisée :**
- `backend/src/config/app.config.ts` → `registerAs('app', () => ({ ... }))` — toutes les env vars
- Pour lire une config dans un service : `constructor(private config: ConfigService) {}` puis `this.config.get('app.stripe.secretKey')`
- Jamais utiliser `process.env` directement dans un module métier

**WebSocket stub :**
- `apps/operator/src/lib/realtime/socket-client.ts:1` → définit les types `SocketStatus`, `RealtimeEvent`, la classe `SocketClient`
- Implémentation réelle en Phase 6
- Le chemin d'import est stable dès maintenant — les composants Phase 6 importeront depuis ce fichier

**Zustand store mobile :**
- `apps/mobile/src/store/app.store.ts` → `useAppStore` — état global minimal (`isReady`)
- Pattern pour les stores suivants : `create<InterfaceState>((set) => ({ ... }))` — pas de logique métier

**API client mobile :**
- `apps/mobile/src/lib/api/api-client.ts:1` → wrapper fetch typé avec `ApiError`
- `BASE_URL` = `process.env.API_URL ?? 'http://localhost:3000/api/v1'`
- Phase 2 ajoutera l'injection du JWT token dans les headers

### Code References

- `backend/src/main.ts:1` — import Sentry (doit rester en première ligne)
- `backend/src/main.ts:26` — port d'écoute depuis `process.env.PORT`
- `backend/src/health/health.controller.ts:26` — méthode `check()`, entrée du health check
- `backend/src/config/app.config.ts:1` — source de vérité de toutes les variables d'environnement
- `backend/src/app.module.ts:7` — imports du module racine (ajouter les nouveaux modules ici)
- `apps/operator/src/lib/realtime/socket-client.ts:42` — classe `SocketClient` stub
- `apps/mobile/src/store/app.store.ts:1` — premier store Zustand, modèle pour les suivants
- `apps/mobile/src/lib/api/api-client.ts:15` — classe `ApiError` avec status HTTP
- `apps/mobile/src/lib/query/query-client.ts:1` — QueryClient mobile avec retry exponentiel
- `apps/mobile/App.tsx:1` — import Sentry en premier, point d'entrée React Native

### Data Flow

Requête HTTP entrante → `main.ts` (bootstrap, middleware) → `AppModule` → `HealthModule` → `HealthController.check()` → retourne `HealthResponse` JSON.

Variables d'environnement → `.env` → `ConfigModule.forRoot({ load: [appConfig] })` → `ConfigService` injecté dans n'importe quel service.

### Dependencies

Externes : `@nestjs/*`, `@sentry/nestjs`, `@tanstack/react-query`, `zustand`, `@react-navigation/*`, `react-native`
Internes : aucune dépendance inter-packages en Phase 1

### Tests and Verification

Tests automatiques :
- `backend/src/health/health.controller.spec.ts` — 3 tests : status='ok', timestamp ISO valide, environment défini
- Lancer : `cd backend && pnpm test`

Vérification manuelle :
- `docker-compose up -d` → healthchecks passent (`docker ps` → status healthy)
- `pnpm start:dev` → `GET http://localhost:3000/health` → 200 OK
- `pnpm turbo typecheck` → 0 erreur TypeScript
- `pnpm turbo lint` → 0 erreur ESLint

### Risks and Safe Change Rules

**Ne pas modifier :**
- L'ordre des imports dans `main.ts` — Sentry doit rester en premier
- Le path `/health` dans `HealthController` — utilisé par Docker healthcheck et monitoring
- `ConfigModule.forRoot({ isGlobal: true })` dans `AppModule` — le retirer casserait tous les services qui injectent `ConfigService`

**Attention :**
- `apps/mobile/android/` et `ios/` sont vides — ne pas tenter de lancer l'app mobile sans avoir exécuté `npx react-native init` ou configuré les SDK natifs localement
- pnpm workspaces : toujours installer les dépendances depuis la racine (`pnpm add <pkg> --filter @break-eat/backend`)

### Debugging Notes

**Backend ne démarre pas :**
- Vérifier que `.env` existe et contient `DATABASE_URL` et `REDIS_URL`
- Vérifier que Docker est lancé : `docker-compose ps`

**Health check échoue :**
- `curl http://localhost:3000/health` — vérifier le port
- Vérifier que le prefix `/api/v1` n'est pas appliqué au health controller

**TypeScript error :**
- `cd backend && npx tsc --noEmit` pour voir les erreurs détaillées
- Vérifier que `emitDecoratorMetadata: true` est dans `tsconfig.json`

**Turbo cache stale :**
- `pnpm turbo clean` puis relancer

---

## [2026-05-25] Phase 2 — Auth + Organizations

### What Was Built

Système d'authentification JWT complet (register, login, refresh, logout, me) + module Organizations avec rôles. Prisma ORM avec 4 tables : `users`, `organizations`, `organization_members`, `refresh_tokens`. Guards et décorateurs réutilisables pour toutes les phases suivantes.

### Why It Was Built

Aucune fonctionnalité n'est accessible sans auth. Les guards créés ici (`JwtAuthGuard`, `RolesGuard`) protègent toutes les routes des phases 3 à 10. Les organisations sont la racine du modèle multi-tenant.

### How It Works

**Flux register :**
1. `POST /api/v1/auth/register` → `AuthController.register()` → `AuthService.register()`
2. `UsersService.create()` → vérifie email unique → hash argon2 → `prisma.user.create()`
3. `AuthService.generateTokens()` → signe JWT (15min) + génère refresh token aléatoire (64 bytes hex)
4. Refresh token haché SHA-256 → `prisma.refreshToken.create()`
5. Retourne `{ user, accessToken, refreshToken }`

**Flux login :**
1. `POST /api/v1/auth/login` → `AuthService.login()`
2. `UsersService.findByEmailWithPassword()` → null si inexistant (pas d'exception)
3. `argon2.verify(hash, plainPassword)` → false si mauvais mot de passe
4. Même erreur "Invalid credentials" dans les deux cas (sécurité : no email enumeration)
5. Génère tokens identiquement à register

**Flux refresh :**
1. `POST /api/v1/auth/refresh` → `AuthService.refresh(rawToken)`
2. SHA-256 du token reçu → cherche en DB → vérifie expiration
3. Rotation : l'ancien token expire 60 s plus tard (délai de grâce, ADR-0020, 04/12/2026 — avant : supprimé sur-le-champ) → génère nouveaux tokens. Côté app, une panne du renouvellement (réseau, 10 s, 5xx) garde la session ; seul un refus 400/401/403 déconnecte
4. Si token expiré : supprime + 401

**Flux logout :**
1. `POST /api/v1/auth/logout` → `prisma.refreshToken.deleteMany({ where: { tokenHash } })`
2. Idempotent — pas d'erreur si token inexistant

**Flux GET /auth/me :**
1. Bearer token extrait → `JwtStrategy.validate()` → payload attaché à `request.user`
2. `AuthService.me(userId)` → `UsersService.findById()` → retourne `SafeUser`

**Flux createOrganization :**
1. `POST /api/v1/organizations` (JWT requis) → `OrganizationsService.create()`
2. Vérifie slug unique → `prisma.$transaction()` : crée org + crée OrganizationMember (ORG_ADMIN)
3. Transaction garantit atomicité — impossibilité d'avoir une org sans admin

**Guards en action :**
```typescript
@UseGuards(JwtAuthGuard)           // vérifie et décode le JWT
@UseGuards(JwtAuthGuard, RolesGuard) // + vérifie GlobalRole
@Roles(GlobalRole.SUPER_ADMIN)      // route accessible uniquement aux super admins
```

### Code References

- `backend/src/modules/auth/auth.service.ts:130` — méthode `login()` entrée principale
- `backend/src/modules/auth/auth.service.ts:490` — méthode `generateTokens()` — génère access + refresh
- `backend/src/modules/auth/auth.service.ts:519` — hashage SHA-256 du refresh token
- `backend/src/modules/auth/auth.service.ts:318` — méthode `refresh()` — rotation avec grâce de 60 s (`GRACE_ROTATION_MS`, ADR-0020)
- `backend/src/modules/auth/strategies/jwt.strategy.ts:22` — `PassportStrategy` config (secret, extraction)
- `backend/src/modules/users/users.service.ts:52` — méthode `toSafeUser()` — exclut passwordHash
- `backend/src/modules/users/users.service.ts:36` — méthode `create()` — hash argon2 + persistence
- `backend/src/database/prisma.service.ts:14` — `onModuleInit` — connexion DB
- `backend/src/common/guards/roles.guard.ts:30` — lecture du metadata @Roles()
- `backend/src/modules/organizations/organizations.service.ts:48` — transaction création org + membership
- `backend/prisma/schema.prisma:1` — source de vérité du schéma DB

### Data Flow

**Auth tokens :**
Client → `POST /auth/login` → `AuthService` → `UsersService` (validation) → `JwtService.sign()` → access token → `prisma.refreshToken.create()` → response `{ user, accessToken, refreshToken }`

**Route protégée :**
Client `Authorization: Bearer <token>` → `JwtAuthGuard` → `JwtStrategy.validate()` → payload dans `request.user` → `@CurrentUser()` décore le paramètre → controller reçoit `JwtPayload`

### Dependencies

Externes : `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `argon2`, `@prisma/client`, `class-validator`, `class-transformer`
Internes : `PrismaService` (global), `UsersService` (exporté par UsersModule, importé par AuthModule)

### Tests and Verification

Tests automatiques :
- `backend/src/modules/auth/auth.service.spec.ts` — 8 tests couvrant register, login, logout
- Lancer : `cd backend && pnpm test`

Vérification manuelle (requiert Docker + DB) :
```bash
docker-compose up -d
cd backend && pnpm db:migrate    # applique migration Phase 2
pnpm start:dev

# Register
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","displayName":"Test User"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Me (remplacer TOKEN)
curl http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer TOKEN"
```

### Risks and Safe Change Rules

**Ne pas modifier :**
- `auth.service.ts:generateTokens()` — toute modification du hashage des refresh tokens invalide les sessions actives
- `prisma.service.ts` — ne pas supprimer `onModuleDestroy` (risque de connexions non fermées)
- `toSafeUser()` dans UsersService — garantit que passwordHash ne fuite jamais

**Attention :**
- `pnpm db:migrate` doit être exécuté après le premier `docker-compose up`
- class-validator nécessite `useGlobalPipes(new ValidationPipe({ transform: true }))` dans main.ts — déjà configuré Phase 1

### Debugging Notes

**JWT invalide :**
- Vérifier que `JWT_SECRET` dans `.env` correspond à celui utilisé pour signer
- `jwt.io` pour décoder et inspecter le payload

**Migration échoue :**
- Vérifier que PostgreSQL est démarré : `docker-compose ps`
- Vérifier `DATABASE_URL` dans `.env`
- Si schéma déjà partiellement appliqué : `pnpm db:studio` pour inspecter l'état

**argon2 build error sur Windows :**
- argon2 compile du code natif — nécessite Visual Studio Build Tools
- Alternative : `pnpm approve-builds` puis `pnpm install`

---

## [2026-05-25] Phase 3 — Events, Venues, Suppliers, Pickup Points

### What Was Built

4 nouveaux modules NestJS + schéma Prisma Phase 3 : `Venue`, `Event`, `EventSupplier`, `Supplier`, `PickupPoint`. Helper commun `requireOrgAccess` partagé par tous les services. 9 endpoints de management d'event (dont transitions de statut et attach/detach supplier). 20 tests au total (dont 9 nouveaux sur EventsService).

### Why It Was Built

Les Events sont le contexte d'activation de toute la logique métier de BREAK EAT. Sans Venue + Event + Supplier + PickupPoint, Phase 4 (produits) et Phase 5 (checkout) n'ont pas de contexte pour fonctionner. Le statut machine de l'event protège les transitions et interdit les modifications sur ENDED/CANCELLED.

### How It Works

**Flux création event :**
1. `POST /api/v1/organizations/:orgId/events` → `EventsController.create()`
2. `requireOrgAccess(prisma, userId, orgId, MANAGE_ROLES)` — vérifie ORG_ADMIN ou MANAGER
3. Vérifie que `venueId` appartient à l'org
4. Valide que `endAt > startAt`
5. `prisma.event.create()` → status DRAFT par défaut

**Flux activation event :**
1. `PATCH /api/v1/organizations/:orgId/events/:id/status` → `{ status: "ACTIVE" }`
2. `guardFinalized()` — rejette si ENDED ou CANCELLED
3. `validateTransition()` — vérifie la matrice des transitions autorisées
4. `prisma.event.update({ status })` → log structuré

**Transitions autorisées :**
```
DRAFT  → ACTIVE | CANCELLED
ACTIVE → PAUSED | ENDED | CANCELLED
PAUSED → ACTIVE | ENDED | CANCELLED
ENDED  → (terminal — aucune modification possible)
CANCELLED → (terminal — aucune modification possible)
```

**Attach/Detach supplier :**
1. `POST /api/v1/organizations/:orgId/events/:id/suppliers` → `{ supplierId }`
2. Vérifie event + supplier appartiennent au même org
3. `@@unique([eventId, supplierId])` → ConflictException si déjà attaché
4. `DELETE /api/v1/organizations/:orgId/events/:id/suppliers/:supplierId` → supprime EventSupplier row

**Helper commun `requireOrgAccess` :**
- `backend/src/common/helpers/require-org-access.ts:1`
- Signature : `requireOrgAccess(prisma, userId, organizationId, allowedRoles?)`
- Constantes exportées : `MANAGE_ROLES` = [ORG_ADMIN, MANAGER], `ALL_ORG_ROLES` = tous
- Utilisé par VenuesService, SuppliersService, EventsService, PickupPointsService

### Code References

- `backend/src/common/helpers/require-org-access.ts:1` — helper partagé, toujours utiliser pour vérifier l'accès org
- `backend/src/modules/events/events.service.ts:1` — service principal Phase 3, logique de transition
- `backend/src/modules/events/events.service.ts:247` — `guardFinalized()` — bloque les modifications sur ENDED/CANCELLED
- `backend/src/modules/events/events.service.ts:257` — `validateTransition()` — matrice des transitions d'état
- `backend/src/modules/events/events.service.ts:163` — `attachSupplier()` — point d'entrée assignment supplier↔event
- `backend/src/modules/venues/venues.service.ts:1` — CRUD venues
- `backend/src/modules/suppliers/suppliers.service.ts:1` — CRUD suppliers + changement status
- `backend/src/modules/pickup-points/pickup-points.service.ts:1` — CRUD pickup points avec filtres query
- `backend/prisma/schema.prisma:1` — Venue, Event, EventSupplier, Supplier, PickupPoint ajoutés
- `backend/prisma/migrations/20260525_phase3_events_venues_suppliers/migration.sql` — migration Phase 3

### Data Flow

**Création d'un event complet :**
```
Org créée (Phase 2)
  → Venue créée (POST /venues) — lie org + adresse physique
  → Supplier créé (POST /suppliers) — opérateur de restauration
  → Event créé (POST /events, status=DRAFT) — lie org + venue + dates
  → Supplier attaché (POST /events/:id/suppliers)
  → PickupPoints créés (POST /pickup-points, venueId + eventId + supplierId)
  → Event activé (PATCH /events/:id/status, status=ACTIVE)
→ Phase 4 peut créer des produits pour ce supplier
→ Phase 5 peut ouvrir le checkout sur cet event
```

### Dependencies

Externes : `@prisma/client` (Venue, Event, Supplier, EventSupplier, PickupPoint, nouveaux enums)
Internes : `PrismaService` (global), `requireOrgAccess` helper (commun), `JwtAuthGuard`, `CurrentUser`

### Tests and Verification

Tests automatiques :
- `backend/src/modules/events/events.service.spec.ts` — 9 tests
  - create: succès, ForbiddenException, venue introuvable, endAt <= startAt
  - updateStatus: DRAFT→ACTIVE, transition invalide, event CANCELLED
  - attachSupplier: succès, ConflictException si déjà attaché
- Total backend : `pnpm test` → 20 tests ✅

Vérification manuelle (après `pnpm db:migrate`) :
```bash
# Après docker-compose up et migration Phase 2 déjà appliquée :
cd backend && pnpm db:migrate   # applique migration Phase 3
pnpm start:dev

# Créer une venue
curl -X POST http://localhost:3000/api/v1/organizations/:orgId/venues \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Stade de France","address":"ZAC du Cornillon Nord, 93216 Saint-Denis","timezone":"Europe/Paris"}'

# Créer un event
curl -X POST http://localhost:3000/api/v1/organizations/:orgId/events \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"venueId":"...","name":"Match PSG","startAt":"2026-09-15T19:00:00Z","endAt":"2026-09-15T23:00:00Z"}'

# Activer l'event
curl -X PATCH http://localhost:3000/api/v1/organizations/:orgId/events/:eventId/status \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"ACTIVE"}'
```

### Risks and Safe Change Rules

**Ne pas modifier :**
- `validateTransition()` dans `events.service.ts` — la matrice des transitions est la source de vérité du cycle de vie d'un event. Tout changement doit être discuté avec le product owner.
- `guardFinalized()` — les events ENDED/CANCELLED ne doivent jamais être modifiables (intégrité des audits Phase 6)
- `requireOrgAccess` dans `require-org-access.ts` — utilisé par 4 services. Un changement casse la sécurité partout.

**Attention :**
- `pnpm db:migrate` doit être exécuté après `docker-compose up` (2 migrations : Phase 2 + Phase 3)
- `pnpm db:generate` est nécessaire après tout changement de `schema.prisma` avant `pnpm typecheck`
- `stripeAccountId` sur Supplier est nullable — sera rempli en Phase 5 (Stripe Connect)

### Debugging Notes

**Event bloqué en DRAFT :**
- Vérifier que le caller a le rôle MANAGE_ROLES (ORG_ADMIN ou MANAGER)
- La transition DRAFT → ACTIVE est la seule façon d'activer un event

**ForbiddenException sur toutes les routes Phase 3 :**
- Vérifier que le JWT est valide et que l'utilisateur est membre de l'org avec le bon rôle
- `requireOrgAccess` log le userId et organizationId via PrismaService

**Supplier non trouvé lors de l'attach :**
- Le supplier DOIT appartenir à la même organisation que l'event
- Vérifier avec `GET /organizations/:orgId/suppliers` que le supplier existe bien

---

## [2026-05-26] Phase 4 — Products, Categories, Stock

### What Was Built

3 modules NestJS complets : `categories`, `products`, `stock`. Ces modules couvrent le catalogue complet d'un supplier — de la définition du menu (Category/Product) à la gestion de l'inventaire temps réel (Stock).

### Why It Was Built

Phase 6 (Cart/Orders) a besoin des entités Product et Stock pour :
- Construire un panier avec des items référençant des produits réels
- Bloquer les produits indisponibles à la commande
- Faire un snapshot de prix au moment de la commande (jamais depuis le produit mutable)

### How It Works

**Category** : appartient à un supplier. Ordonnée par `sortOrder` (drag-and-drop UX). Suppression bloquée si des produits la référencent (RESTRICT FK). Routes imbriquées sous `/suppliers/:supplierId/categories`.

**Product** : appartient à un supplier ET une category. Prix en centimes (Int) — jamais Float pour l'argent. `availableFrom`/`availableUntil` sont des fenêtres de disponibilité horaire (ex: menu petit-déjeuner). Routes imbriquées sous `/suppliers/:supplierId/products`.

**Stock** : deux types d'entrées :
1. Stock global (pas de pickupPointId) — une seule entrée par produit (index partiel DB)
2. Stock par pickup point — une entrée par (produit, pickup point) (index partiel DB)

Règle `isAvailable` :
- Quantity → 0 : service force `isAvailable = false` automatiquement
- OPERATOR peut basculer `isAvailable` (route `/availability`) mais ne peut pas forcer `true` si qty = 0
- MANAGER/ORG_ADMIN peuvent modifier la quantité (route principale PATCH)

### Code References

- `backend/src/modules/products/products.service.ts:requireCategoryForSupplier` — vérifie que categoryId appartient bien au supplier demandé (BadRequestException sinon)
- `backend/src/modules/stock/stock.service.ts:create` — gestion unicité stock global (ConflictException si doublon), auto-isAvailable=false si qty=0
- `backend/src/modules/stock/stock.service.ts:update` — force isAvailable=false si newQuantity=0
- `backend/src/modules/stock/stock.service.ts:updateAvailability` — OPERATOR allowed, guard qty=0
- `backend/prisma/migrations/20260526_phase4_products_categories_stock/migration.sql` — index partiels stock, CHECK price>=0, CHECK qty>=0

### Data Flow

**Création d'un produit :**
1. `POST /organizations/:orgId/suppliers/:supplierId/products`
2. Vérifie org membership (requireOrgAccess)
3. Vérifie supplier ∈ org
4. Vérifie category.supplierId === supplierId (BadRequestException sinon)
5. `prisma.product.create()`

**Mise à jour stock (OPERATOR, 86 un article) :**
1. `PATCH /organizations/:orgId/stock/:stockId/availability`
2. Vérifie org membership (OPERATOR autorisé)
3. Vérifie stock ∈ org via `supplier.organizationId`
4. Si `stock.quantity === 0` → force `isAvailable = false` quelle que soit la valeur du DTO
5. `prisma.stock.update({ isAvailable })`

### Dependencies

- `@prisma/client` — CategoryStatus, ProductStatus, Category, Product, Stock types
- `require-org-access.ts` — helper partagé pour les vérifications d'appartenance org
- `OrgRole.OPERATOR` — rôle autorisé pour `updateAvailability` uniquement

### Tests and Verification

```bash
cd backend && pnpm test
# 57 tests, 8 suites — tous passent
# products.service.spec.ts — 8 tests
# stock.service.spec.ts — 9 tests

pnpm typecheck  # 0 erreur
pnpm lint       # 0 erreur
```

### Risks and Safe Change Rules

**Prix :**
- TOUJOURS stocker le prix en centimes (Int). Un produit à €4.50 = 450 en base.
- Ne jamais utiliser `Float` ou `Decimal` pour les prix dans ce projet.
- Le prix affiché côté client se calcule avec `price / 100`.

**Stock décrémentation :**
- `StockService.update()` est la méthode manuelle (admin/manager)
- La décrémentation automatique sur prise de commande est en **Phase 6** — ne pas implémenter ici
- Si `quantity` atteint 0, le produit est automatiquement marqué indisponible

**Suppression de Category :**
- ON DELETE RESTRICT — la suppression échoue si des produits référencent la category
- Le service intercepte l'erreur Prisma P2003 et retourne ConflictException 409 propre

### Debugging Notes

**`pnpm db:migrate` après Phase 4 :**
```bash
docker-compose up -d
cd backend && pnpm db:migrate
```

**Stock disponibilité incohérente :**
- Vérifier que `quantity > 0` ET `isAvailable = true` en base
- Si `quantity = 0` et `isAvailable = true` : c'est un état legacy à corriger via PATCH `/availability`

**availableFrom/availableUntil non appliqués :**
- Ces champs sont stockés mais non vérifiés par l'API Phase 4
- Le gate sera appliqué en Phase 6 (Cart) lors de l'ajout au panier

---

## [2026-05-25] Codex Audit Corrections — Phase 1 & 2

### What Was Built

Corrections de 6 problèmes identifiés par l'audit Codex sur les phases 1 et 2. Ces corrections garantissent que typecheck, lint, et builds passent à zéro erreur sur tous les packages.

### Why It Was Built

Avant de démarrer la Phase 3, l'audit avait détecté des régressions silencieuses (process.env non typé, health route mal documentée, lint cassé). Ces corrections protègent la base technique.

### How It Works

**Fix 1 — Mobile config typée :**
- `apps/mobile/src/lib/config/env.ts` — module centralisé pour toutes les env vars React Native
- `apps/mobile/src/types/globals.d.ts` — déclaration ambiante de `process.env` (sans @types/node)
- `apps/mobile/src/instrument.ts` — utilise `ENV.SENTRY_DSN`, `ENV.NODE_ENV`, `ENV.IS_PRODUCTION`
- `apps/mobile/src/lib/api/api-client.ts` — utilise `ENV.API_URL` au lieu de `process.env.API_URL`

**Fix 2 — Health route correctement exclue :**
- `backend/src/main.ts:27` — `app.setGlobalPrefix('api/v1', { exclude: ['health'] })`
- Route `/health` est réellement hors du prefix `/api/v1`

**Fix 3 — Turbo depuis la racine :**
- `package.json` contient `"packageManager": "pnpm@11.3.0"` — corepack le reconnaît automatiquement
- Commande de setup: `corepack enable` (une seule fois sur la machine) puis `pnpm install` depuis la racine
- `pnpm turbo lint/typecheck/build` fonctionne depuis la racine (vérifié — 4 packages, 0 erreur)

**Fix 4 — Lint compatible ESLint 9 flat config :**
- `apps/admin/package.json:9` — `"lint": "eslint src/"` (remplace `next lint`)
- `apps/operator/package.json:9` — `"lint": "eslint src/"` (remplace `next lint`)
- Pas de per-app `eslint.config.mjs` nécessaire — ESLint 9 remonte jusqu'au fichier racine

**Fix 5 — Builds vérifiés :**
- Backend : `pnpm build` → `nest build` ✓ | `pnpm test` → 11 tests ✓
- Admin : `pnpm build` → Next.js static ✓
- Operator : `pnpm build` → Next.js static ✓
- Mobile : `pnpm typecheck` → 0 erreur ✓
- Racine : `pnpm typecheck` → 4 packages, 0 erreur ✓
- Racine : `pnpm lint` → 4 packages, 0 erreur ✓

**Fix supplémentaire — Lint backend :**
- `backend/src/modules/auth/auth.service.ts:8` — import `argon2` supprimé (non utilisé — délégué à UsersService)
- `backend/src/modules/organizations/dto/add-member.dto.ts:1` — import `IsString` supprimé (non utilisé)

### Code References

- `apps/mobile/src/lib/config/env.ts:1` — source de vérité des env vars mobile, toujours importer depuis ici
- `apps/mobile/src/types/globals.d.ts:1` — déclaration `process.env` sans @types/node
- `apps/mobile/src/instrument.ts:1` — Sentry mobile, maintenant via `ENV`
- `apps/mobile/src/lib/api/api-client.ts:1` — API client, `BASE_URL` depuis `ENV.API_URL`
- `backend/src/main.ts:27` — `exclude: ['health']` — critique pour Docker healthcheck
- `apps/admin/package.json:9` — `eslint src/` compatible ESLint 9
- `apps/operator/package.json:9` — `eslint src/` compatible ESLint 9

### Data Flow

Aucun flux de données modifié. Corrections purement structurelles et de configuration.

### Dependencies

Aucune nouvelle dépendance ajoutée.

### Tests and Verification

```bash
# Vérification complète depuis la racine
pnpm typecheck   # 4 packages, 0 erreur
pnpm lint        # 4 packages, 0 erreur

# Backend
cd backend && pnpm test    # 11 tests passent
cd backend && pnpm build   # nest build OK

# Apps
cd apps/admin && pnpm build      # Next.js static OK
cd apps/operator && pnpm build   # Next.js static OK
cd apps/mobile && pnpm typecheck # 0 erreur TypeScript
```

### Risks and Safe Change Rules

**Mobile env vars :**
- Toujours ajouter une nouvelle variable d'environnement dans `apps/mobile/src/lib/config/env.ts`
- Ne jamais utiliser `process.env` directement dans le code métier mobile
- La déclaration dans `globals.d.ts` est intentionnellement minimale — ne pas ajouter d'autres types Node.js

**ESLint lint :**
- `apps/admin` et `apps/operator` utilisent la config ESLint racine via traversée de répertoire
- Si un package nécessite des règles spécifiques (ex: Next.js plugin), créer un `eslint.config.mjs` local dans ce package

### Debugging Notes

**corepack / pnpm non reconnu :**
```bash
corepack enable     # Une seule fois, active pnpm via corepack
pnpm install        # Depuis la racine du monorepo
```

**`next lint` échoue :**
- `next lint` utilise sa propre config ESLint, incompatible avec ESLint 9 flat config
- Utiliser `eslint src/` à la place (déjà corrigé dans admin et operator)

**Mobile typecheck échoue sur `process` :**
- Vérifier que `apps/mobile/src/types/globals.d.ts` existe
- Vérifier que `tsconfig.json` inclut `src/**/*` (c'est le cas)

---

## [2026-05-25] Codex Audit Corrections — Phase 2 & 3

### What Was Built

Corrections de 6 problèmes de sécurité et de robustesse identifiés par l'audit Codex sur les phases 2 et 3.

### Why It Was Built

L'audit Phase 2/3 a détecté : pipeline Turbo cassé depuis la racine (mobile `--ext` incompatible ESLint 9), absence de vérification base de données dans JwtStrategy (un compte désactivé gardait l'accès pendant 15 min), SUPER_ADMIN non implémenté dans requireOrgAccess, `addMember` ne vérifiant pas l'existence de l'utilisateur cible, incohérence de venue sur PickupPoint et un cast string dirty dans SuppliersService.

### How It Works

**Fix 1 — Turbo pipeline racine :**
- `apps/mobile/package.json` — script `lint` corrigé (`eslint src/`, suppression de `--ext` incompatible ESLint 9) + script `build` ajouté (`tsc --noEmit`)
- `turbo.json` — `test.dependsOn` : `["^build"]` → `[]` (tests indépendants du build, plus rapides et non bloqués par un échec de compilation)

**Fix 2 — SUPER_ADMIN dans requireOrgAccess :**
- `backend/src/common/helpers/require-org-access.ts` — récupère `user.globalRole` en base (pas depuis le JWT) au début du helper. Si `SUPER_ADMIN`, retour immédiat sans vérifier l'appartenance org. La vérification en base (pas JWT) garantit qu'une révocation de rôle est effective immédiatement.

**Fix 3 — SUPER_ADMIN dans OrganizationsService :**
- `organizations.service.ts:findById` — accepte `callerGlobalRole: string`, bypass le check membership si SUPER_ADMIN
- `organizations.service.ts:addMember` — accepte `callerGlobalRole: string`, bypass le check ORG_ADMIN si SUPER_ADMIN + vérifie que `targetUser` existe (NotFoundException si non)
- `organizations.controller.ts` — passe `user.globalRole` aux deux méthodes

**Fix 4 — JwtStrategy : vérification base de données (isActive) :**
- `jwt.strategy.ts` — injecte `PrismaService`, `validate()` devient `async`, requête `user.findUnique` sur `payload.sub`, lève 401 si user inexistant ou `isActive = false`. Protège contre : compte supprimé avec JWT encore valide, compte désactivé post-émission du token.
- ⚠️ À ce stade, `globalRole` n'était PAS encore rechargé depuis la base — voir section P1 ci-dessous.

**Fix 5 — PickupPoint cohérence venue :**
- `pickup-points.service.ts:create` — après avoir trouvé l'event, vérifie `event.venueId === dto.venueId`. Lève `BadRequestException` si incohérent. Garantit qu'un point de retrait ne peut pas être dans un venue différent de celui de l'event.

**Fix 6 — Cast OrgRole propre :**
- `suppliers.service.ts:updateStatus` — remplace `'OPERATOR' as const` par `OrgRole.OPERATOR`. Import `OrgRole` ajouté.

### Code References

- `backend/src/common/helpers/require-org-access.ts:36` — query `user.globalRole` + bypass SUPER_ADMIN
- `backend/src/modules/auth/strategies/jwt.strategy.ts:43` — `async validate()` avec check isActive
- `backend/src/modules/organizations/organizations.service.ts:findById` — SUPER_ADMIN bypass membership
- `backend/src/modules/organizations/organizations.service.ts:addMember` — SUPER_ADMIN + NotFoundException targetUser
- `backend/src/modules/pickup-points/pickup-points.service.ts:create` — check `event.venueId !== dto.venueId`
- `backend/src/modules/suppliers/suppliers.service.ts:105` — `OrgRole.OPERATOR` (plus de cast string)

### Data Flow

**requireOrgAccess (nouveau flux) :**
1. Query `prisma.user.findUnique(userId, select: globalRole)`
2. Si `globalRole === SUPER_ADMIN` → return (bypass)
3. Query `prisma.organizationMember.findUnique(userId, orgId)`
4. Vérification membership + role → ForbiddenException ou return

**JwtStrategy.validate (nouveau flux — voir aussi P1 ci-dessous) :**
1. Vérifie `payload.sub` présent
2. Query `prisma.user.findUnique(payload.sub, select: id, isActive)` — à ce stade, sans globalRole
3. Si null ou `isActive = false` → UnauthorizedException
4. Retourne le payload (attaché à `request.user` par Passport)

### Dependencies

Aucune nouvelle dépendance. `PrismaService` (global) injecté dans `JwtStrategy`.

### Tests and Verification

Nouveaux fichiers de test :
- `backend/src/modules/auth/strategies/jwt.strategy.spec.ts` — 4 tests : payload valide, user inexistant, user inactif, sub manquant
- `backend/src/modules/organizations/organizations.service.spec.ts` — 9 tests : findById (member, non-member, SUPER_ADMIN, 404), addMember (ORG_ADMIN, non-admin, 404 target, doublon, SUPER_ADMIN)
- `backend/src/modules/pickup-points/pickup-points.service.spec.ts` — 5 tests : create success, sans event, venue mismatch, venue 404, event 404

Fichier mis à jour :
- `backend/src/modules/events/events.service.spec.ts` — mock `user: { findUnique: jest.fn() }` ajouté (requis par requireOrgAccess)

```bash
cd backend && pnpm test    # 36 tests attendus (20 + 16 nouveaux)
pnpm lint                  # 0 erreur
pnpm typecheck             # 0 erreur
```

### Risks and Safe Change Rules

**requireOrgAccess :**
- La query `user.globalRole` est intentionnellement en base (pas depuis le JWT) — ne pas optimiser vers le JWT sans réfléchir aux implications de révocation
- Si `user` est null dans `requireOrgAccess` (userId inconnu), `user?.globalRole` est undefined ≠ SUPER_ADMIN : le check membership s'exécute normalement et échoue sur ForbiddenException

**JwtStrategy :**
- `validate()` fait maintenant 1 query DB par requête authentifiée. Pour de très hauts volumes, envisager un cache Redis court (< TTL du token) en Phase 10
- Ne jamais retourner le `passwordHash` depuis `validate()`

### Debugging Notes

**SUPER_ADMIN non bypassé :**
- Vérifier que le user a `globalRole = SUPER_ADMIN` en base (pas seulement dans le JWT)
- Rappel : requireOrgAccess lit le globalRole en base, pas depuis le payload JWT

**401 après désactivation d'un compte :**
- Comportement attendu — le token reste syntaxiquement valide mais JwtStrategy rejette à cause de `isActive = false`
- Le token doit être révoqué côté client lors de la désactivation

---

## [2026-05-26] Codex Audit P1 — JwtStrategy globalRole + Pipeline corepack

### What Was Built

Deux correctifs P1 bloquant le passage en Phase 5 :
1. `JwtStrategy.validate()` retournait le `globalRole` embarqué dans le JWT (valeur figée à l'émission du token) au lieu de la valeur live en base.
2. Le pipeline Turbo via `corepack pnpm typecheck/lint` échouait avec "Unable to find package manager binary" sur Windows selon la méthode d'installation de pnpm.

### Why It Was Built

**P1 globalRole stale :** `organizations.controller.ts` et `roles.guard.ts` lisent `request.user.globalRole`. Si un admin révoque le rôle SUPER_ADMIN d'un utilisateur, ce dernier conservait les droits élevés jusqu'à l'expiration du JWT (15 min). Ce n'est pas acceptable pour un bypass de sécurité critique.

**P1 pipeline corepack :** Turbo v2 résout le binaire `pnpm` via PATH. Quand pnpm est installé exclusivement via les shims corepack sur Windows, Turbo ne trouve pas le binaire lors de l'exécution des tâches par-package, ce qui bloque `pnpm typecheck/lint/build` depuis la racine du monorepo.

### How It Works

**Fix 1 — globalRole rechargé depuis la base :**
- `jwt.strategy.ts:validate()` — le select DB passe de `{ id, isActive }` à `{ id, isActive, globalRole }`
- La méthode retourne `{ ...payload, globalRole: user.globalRole }` au lieu de `payload` brut
- Résultat : `request.user.globalRole` reflète **toujours** l'état actuel de la base, pas le JWT émis
- La DB est déjà interrogée à chaque requête (pour le check isActive), donc le coût additionnel est nul

**Fix 2 — `.npmrc` + setup documenté :**
- `.npmrc` ajouté à la racine avec `package-manager-strict=false` — désactive l'enforcement strict de version corepack qui peut interférer avec la résolution du binaire par Turbo
- Invocation correcte : `pnpm typecheck` (pas `corepack pnpm typecheck`)
- Setup one-time requis une seule fois sur chaque machine développeur :
  ```bash
  corepack enable                             # active les shims pnpm/yarn dans PATH
  corepack prepare pnpm@11.3.0 --activate    # active la version exacte
  # OU méthode alternative (Windows recommandé si corepack pose problème) :
  npm install -g pnpm@11.3.0
  ```

### Code References

- `backend/src/modules/auth/strategies/jwt.strategy.ts:44` — `select: { id, isActive, globalRole }` — DB query complète
- `backend/src/modules/auth/strategies/jwt.strategy.ts:52` — `return { ...payload, globalRole: user.globalRole }` — globalRole frais
- `backend/src/modules/auth/strategies/jwt.strategy.spec.ts:41` — test "returns payload with globalRole refreshed from DB" — prouve que le DB globalRole écrase le JWT globalRole
- `.npmrc:6` — `package-manager-strict=false` — permet à Turbo de trouver pnpm sans corepack strict

### Data Flow

**JwtStrategy.validate() — flux corrigé :**
1. Vérifie `payload.sub` présent → sinon UnauthorizedException
2. `prisma.user.findUnique(payload.sub, select: { id, isActive, globalRole })`
3. Si null ou `isActive = false` → UnauthorizedException
4. Retourne `{ ...payload, globalRole: user.globalRole }` — `globalRole` DB, reste du payload JWT
5. Passport attache ce résultat à `request.user`
6. `@CurrentUser()` donne accès à `request.user.globalRole` **toujours à jour**

### Dependencies

Aucune nouvelle dépendance. Changement interne à `PrismaService` (sélection d'un champ supplémentaire).

### Tests and Verification

```bash
cd backend && pnpm test
# jwt.strategy.spec.ts — test "returns payload with globalRole refreshed from DB" ✅
# Scénario testé : JWT a globalRole='CUSTOMER', DB a globalRole='SUPER_ADMIN'
# → le résultat retourné doit avoir globalRole='SUPER_ADMIN'

pnpm typecheck  # 0 erreur
pnpm lint       # 0 erreur
```

**Pipeline racine :**
```bash
# Une seule fois (Windows) :
corepack enable && corepack prepare pnpm@11.3.0 --activate
# OU : npm install -g pnpm@11.3.0

# Puis depuis la racine du monorepo :
pnpm typecheck   # → turbo typecheck → tous les packages
pnpm lint        # → turbo lint → tous les packages
```

### Risks and Safe Change Rules

**Ne jamais retourner `payload` brut depuis `validate()` :**
- Si un développeur "optimise" en supprimant le spread `{ ...payload, globalRole: user.globalRole }` pour retourner `payload`, le `globalRole` JWT figé réapparaît. Le test `jwt.strategy.spec.ts` protège contre cela.

**La DB query est intentionnelle à chaque requête :**
- `validate()` fait 1 query DB par requête authentifiée (déjà le cas avant ce fix pour `isActive`)
- Ne pas déplacer vers un cache JWT sans mesurer l'impact sécurité (révocation de rôle)

### Debugging Notes

**globalRole stale malgré le fix :**
- Vérifier que `jwt.strategy.ts` retourne bien `{ ...payload, globalRole: user.globalRole }` et non `payload` seul
- Décoder le JWT sur jwt.io pour vérifier la valeur embarquée — elle doit être différente du résultat de `GET /auth/me`

**Pipeline "Unable to find package manager binary" :**
- Vérifier que `pnpm --version` fonctionne dans le terminal courant
- Si non : exécuter `corepack enable` (ou `npm i -g pnpm@11.3.0`) puis relancer
- Utiliser `pnpm typecheck` (pas `corepack pnpm typecheck`) — la double indirection cause parfois le problème
- Depuis v0.8.0 : `pnpm typecheck/lint` utilisent `pnpm -r run` directement, sans passer par Turbo → fonctionne sans configuration corepack

---

## [2026-05-26] Codex Audit Phase 4 — UUID Fix + Stock/Product validations + Categories tests

### What Was Built

Corrections de 4 problèmes (2 P1 + 2 P2 + 1 P3) détectés après Phase 4 :
1. Migration Phase 4 avait des colonnes `TEXT` au lieu de `UUID` — FK vers `suppliers.id UUID` et `pickup_points.id UUID` échouaient au `db:migrate`
2. Pipeline `pnpm typecheck/lint` depuis la racine toujours cassé — remplacé `turbo` par `pnpm -r run` dans les scripts racine
3. Stock : pickup point pouvait appartenir à un supplier différent de celui du stock
4. Products : `availableUntil` pouvait être antérieur à `availableFrom`
5. Categories : aucun test — 8 tests créés

### Why It Was Built

- P1 UUID : PostgreSQL interdit les FK entre types incompatibles. `TEXT → UUID` lève `ERROR: foreign key constraint violates type`. La migration aurait échoué sur toute vraie instance PostgreSQL.
- P1 pipeline : Turbo v2 résout le binaire pnpm via PATH ; quand pnpm n'est accessible que via corepack et que corepack enable n'a pas été exécuté, la commande échoue. `pnpm -r run` utilise directement le processus pnpm courant — aucune résolution externe.
- P2 stock supplier : un opérateur mal intentionné ou une erreur de code pourrait associer du stock du supplier A à un point de retrait réservé au supplier B — cela corrompt l'inventaire affiché aux clients.
- P2 date window : `availableUntil = 10h00, availableFrom = 12h00` crée une fenêtre impossible. Phase 6 (Cart) dépend de ces valeurs pour bloquer des produits.
- P3 categories : la logique de suppression avec détection P2003 n'était pas couverte.

### How It Works

**UUID fix :**
- Toutes les colonnes id Phase 4 : `UUID NOT NULL DEFAULT gen_random_uuid()`
- Toutes les FK vers tables Phase 3 : `UUID NOT NULL` (ou `UUID` si nullable)
- Convention du projet : `String @id @default(uuid())` dans le schéma Prisma (sans `@db.Uuid`), `UUID` dans le SQL manuel — Prisma envoie les valeurs comme strings, PostgreSQL cast implicitement.

**Pipeline fix :**
- `package.json scripts.typecheck` = `pnpm -r run typecheck` (pnpm workspace recursion)
- `package.json scripts.lint` = `pnpm -r run lint`
- `build` et `test` restent sous Turbo (bénéfice du cache)

**Stock pickup point check :**
- `requirePickupPointInOrg(pickupPointId, organizationId, stockSupplierId)`
- Si `pickupPoint.supplierId !== null && pickupPoint.supplierId !== stockSupplierId` → BadRequestException
- `supplierId = null` = point partagé → tout supplier de l'org peut y créer du stock

**Product date window :**
- Méthode `validateDateWindow(from?, until?)` — appelée dans `create()` et `update()`
- Dans `update()` : résolution des valeurs effectives avant validation (merge dto + existing) pour détecter les incohérences même si un seul des deux champs est mis à jour
- Lève BadRequestException si `until <= from`

### Code References

- `backend/prisma/migrations/20260526_phase4_products_categories_stock/migration.sql` — toutes les colonnes en UUID
- `backend/src/modules/stock/stock.service.ts:requirePickupPointInOrg` — check supplier après check org
- `backend/src/modules/products/products.service.ts:validateDateWindow` — guard temporel
- `backend/src/modules/products/products.service.ts:update` — résolution effective window avant appel validateDateWindow
- `backend/src/modules/categories/categories.service.spec.ts` — 8 tests categories
- `package.json:9-10` — `pnpm -r run typecheck/lint`

### Data Flow

**db:migrate Phase 4 :**
```
PostgreSQL reçoit CREATE TABLE categories (id UUID, supplier_id UUID, ...)
                  ADD FK categories.supplier_id → suppliers.id  (UUID → UUID ✓)
PostgreSQL reçoit CREATE TABLE products (id UUID, supplier_id UUID, category_id UUID, ...)
                  ADD FK products.supplier_id → suppliers.id    (UUID → UUID ✓)
                  ADD FK products.category_id → categories.id   (UUID → UUID ✓)
PostgreSQL reçoit CREATE TABLE stock (id UUID, product_id UUID, supplier_id UUID, pickup_point_id UUID, ...)
                  ADD FK stock.product_id → products.id         (UUID → UUID ✓)
                  ADD FK stock.supplier_id → suppliers.id       (UUID → UUID ✓)
                  ADD FK stock.pickup_point_id → pickup_points.id (UUID → UUID ✓)
```

### Dependencies

Aucune nouvelle dépendance.

### Tests and Verification

```bash
cd backend && pnpm test
# categories.service.spec.ts — 8 tests ✅
# stock.service.spec.ts — 10 tests (9 + 1 nouveau) ✅
# products.service.spec.ts — 10 tests (8 + 2 nouveaux, dont date window) ✅
# Total : 67 tests attendus

pnpm typecheck  # pnpm -r run → 0 erreur ✅ (sans dépendance Turbo)
pnpm lint       # pnpm -r run → 0 erreur ✅
```

**Vérification migration après correction :**
```bash
docker-compose up -d
cd backend && pnpm db:migrate   # doit passer sans FK type error
# Si une migration partielle a été appliquée, rollback + relance
```

### Risks and Safe Change Rules

**Migration UUID :**
- Si la migration avait été appliquée partiellement avant le fix, les tables incohérentes doivent être supprimées et la migration réappliquée
- Toutes les futures migrations Phase 5+ doivent utiliser `UUID NOT NULL DEFAULT gen_random_uuid()` pour les nouvelles tables

**Pipeline pnpm -r run :**
- `pnpm -r run typecheck` et `pnpm -r run lint` n'ont pas de cache Turbo — acceptable pour le workflow dev
- Pour CI : utiliser `pnpm -r run typecheck` ou `turbo typecheck` selon l'environnement CI (turbo fonctionne si pnpm est dans PATH)

**Date window dans update() :**
- La résolution "effective from/until" fusionne `dto` + `existing` — si un test mocke `existing.availableFrom` comme `null`, `effectiveFrom` sera undefined, et la validation ne bloque pas si seul `availableUntil` est fourni (fenêtre ouverte à gauche = valide)

### Debugging Notes

**FK type error lors de db:migrate :**
- Message PostgreSQL : `ERROR: foreign key constraint X violates type constraint`
- Cause : colonne `TEXT` référence colonne `UUID`
- Fix : vérifier que toutes les colonnes FK vers Phase 3 sont `UUID` dans la migration

**Stock BadRequestException sur pickupPointId :**
- Message : "Pickup point is scoped to a different supplier"
- Vérifier que le pickup point a `supplierId = null` (partagé) ou `supplierId = votre supplierId`

---

## [2026-05-27] Phase 5 — Cart, Checkout, Stripe Connect, Orders

### What Was Built

Pipeline complet d'achat customer V1 : Cart (server-side) → Checkout (Stripe PaymentIntent) → Webhook handler → Order creation transactionnelle. Plus l'onboarding Stripe Connect des Suppliers (compte Standard, mirror status).

7 nouveaux fichiers de service, 4 nouveaux modules NestJS, 1 migration Prisma majeure (5 enums + 6 modèles), 21 nouveaux tests.

### Why It Was Built

Sans paiement, l'application n'a pas de revenu. Sans Order, pas d'audit, pas de dashboard, pas d'historique. Sans Stripe Connect, le marketplace n'est pas légal (les fonds ne peuvent pas être encaissés par BREAK EAT puis redistribués sans agrément financier). Connect transfère directement aux suppliers, BREAK EAT prélève une commission via `application_fee_amount`.

### How It Works

**Flux complet customer →  Order :**
```
1. Customer crée un Cart (POST /carts) → CartStatus.OPEN
2. Customer ajoute des items (POST /carts/:id/items)
   → Validation : product status ACTIVE, fenêtre horaire, stock dispo
3. Customer définit pickup point (PATCH /carts/:id)
4. Customer lance checkout (POST /carts/:id/checkout)
   → Re-validation totale des items
   → Stripe.paymentIntents.create avec idempotencyKey = "cart_${cartId}"
   → Cart transitionne CHECKOUT_PENDING + paymentIntentId stocké
   → Réponse: { paymentIntentId, clientSecret, amountCents }
5. Client confirme paiement avec Stripe Elements (clientSecret)
6. Stripe envoie webhook POST /webhooks/stripe → payment_intent.succeeded
7. StripeWebhooksService.handleEvent :
   → Vérifie signature
   → Insère WebhookEvent (idempotency UNIQUE)
   → Dispatch → OrdersService.createFromPaymentIntent
8. OrdersService.createFromPaymentIntent transaction :
   → Cart→CONVERTED
   → Order créé (status PAID, public_order_number BE-XXXXXXXX via sequence)
   → OrderItems créés avec SNAPSHOT (productNameSnapshot + unitPriceCentsSnapshot)
   → Payment créé (stripePaymentIntentId UNIQUE)
   → OrderAuditTrail première entrée : null → PAID, actor=SYSTEM
   → Stock décrémenté atomiquement (per-pickup-point first, fallback global)
```

**Stripe Connect onboarding supplier :**
```
1. ORG_ADMIN/MANAGER appelle POST /organizations/:orgId/suppliers/:id/stripe/onboarding-link
2. SuppliersService.createOnboardingLink :
   → Crée Stripe Account type=standard si stripeAccountId absent
   → Sauvegarde stripeAccountId + status=PENDING
   → Génère AccountLink (URL one-shot)
3. Supplier suit l'URL → onboarding Stripe (KYC, banque, etc.)
4. Stripe envoie webhook account.updated quand statut change
5. StripeWebhooksService met à jour Supplier.stripeAccountStatus + mirrors
   → ACTIVE = charges_enabled && payouts_enabled
   → RESTRICTED = details_submitted mais capabilities manquantes
   → PENDING = onboarding incomplet
```

**Idempotency à 3 niveaux :**
1. **Checkout** : Stripe `idempotencyKey = cart_${cartId}` — Stripe lui-même garantit pas de doublon PaymentIntent
2. **Webhook reception** : `webhook_events.stripeEventId` UNIQUE → duplicate delivery → skip
3. **Order creation** : `payments.stripePaymentIntentId` UNIQUE → si Payment existe avec Order lié, on retourne l'Order existant

### Code References

- `backend/src/modules/payments/stripe.service.ts:60` — `createConnectAccount` — création compte Connect Standard
- `backend/src/modules/payments/stripe.service.ts:108` — `createPaymentIntent` — calcul application_fee_amount = amount × bps / 10000
- `backend/src/modules/payments/stripe.service.ts:135` — `constructWebhookEvent` — vérification signature Stripe
- `backend/src/modules/cart/cart.service.ts:262` — `checkout` — point d'entrée Checkout
- `backend/src/modules/cart/cart.service.ts:312` — Idempotency : retourne le PaymentIntent existant si CHECKOUT_PENDING
- `backend/src/modules/orders/orders.service.ts:36` — `createFromPaymentIntent` — point d'entrée Order creation
- `backend/src/modules/orders/orders.service.ts:99` — `prisma.$transaction` — bloc transactionnel critique
- `backend/src/modules/orders/orders.service.ts:140` — Decrement stock atomique dans la transaction
- `backend/src/modules/webhooks/stripe-webhooks.service.ts:36` — `handleEvent` — dispatch + idempotency
- `backend/src/modules/suppliers/suppliers.service.ts:128` — `createOnboardingLink` — onboarding entry
- `backend/src/main.ts:18` — `app.use('/webhooks/stripe', raw(...))` — middleware raw body AVANT json parser
- `backend/prisma/migrations/20260527_phase5_stripe_connect/migration.sql` — sequence order_public_seq + toutes tables Phase 5

### Data Flow

**Argent (multi-supplier marketplace flow) :**
```
Customer paye 16.00 € (1600 cents) avec sa CB
→ Stripe charge 16.00 €
→ application_fee_amount = 1600 × 500bps / 10000 = 80 cents (5%)
→ Transfer destination = supplier.stripeAccountId
→ Supplier reçoit 15.20 € sur son compte Stripe Connect
→ BREAK EAT (plateforme) reçoit 0.80 € comme application fee
```

**Order audit (trail append-only) :**
```
Phase 5 (création) :
  audit_trail : { previous: null, next: PAID, actor: SYSTEM }
Phase 6 (operator workflow) :
  audit_trail : { previous: PAID, next: ACCEPTED, actor: OPERATOR, actorId: userId }
  audit_trail : { previous: ACCEPTED, next: PREPARING, actor: OPERATOR }
  audit_trail : { previous: PREPARING, next: READY, actor: OPERATOR }
  audit_trail : { previous: READY, next: PICKED_UP, actor: OPERATOR }
  audit_trail : { previous: PICKED_UP, next: COMPLETED, actor: SYSTEM, reason: "auto-close" }
```

### Dependencies

Nouvelles externes :
- `stripe@17.7.0` — SDK officiel Stripe

Internes :
- `PrismaService` injecté dans tous les nouveaux services
- `StripeService` exporté par `PaymentsModule` (@Global) → injectable depuis Cart, Suppliers, Webhooks
- `OrdersService` exporté par `OrdersModule` → utilisé par WebhooksModule

### Tests and Verification

```bash
cd backend && pnpm test --runInBand
# 89 tests, 12 suites — tous passent
# cart.service.spec.ts             — 12 tests
# orders.service.spec.ts           — 5 tests
# stripe-webhooks.service.spec.ts  — 4 tests

pnpm typecheck    # 4 packages, 0 erreur
pnpm lint         # 4 packages, 0 erreur
```

**Vérification manuelle (requires Docker + Stripe CLI) :**
```bash
docker-compose up -d
cd backend && pnpm db:migrate

# Terminal A : backend
pnpm start:dev

# Terminal B : Stripe CLI (forward webhooks vers localhost)
stripe listen --forward-to localhost:3000/webhooks/stripe
# Copie le whsec_ printed → ajoute dans .env STRIPE_WEBHOOK_SECRET

# Terminal C : test flow
# 1. Onboard un supplier
curl -X POST http://localhost:3000/api/v1/organizations/$ORG/suppliers/$SUP/stripe/onboarding-link \
  -H "Authorization: Bearer $TOKEN" -d '{}'
# Suivre l'URL retournée, compléter avec données test Stripe

# 2. Créer un cart + ajouter items + checkout
curl -X POST http://localhost:3000/api/v1/carts \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"eventId":"...","supplierId":"...","pickupPointId":"..."}'
curl -X POST http://localhost:3000/api/v1/carts/$CART/items \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"productId":"...","quantity":2}'
curl -X POST http://localhost:3000/api/v1/carts/$CART/checkout \
  -H "Authorization: Bearer $TOKEN"
# Récupère clientSecret + amountCents

# 3. Trigger un paiement test avec Stripe CLI
stripe trigger payment_intent.succeeded
# → webhook reçu → Order créé
```

### Risks and Safe Change Rules

**Ne JAMAIS toucher sans réfléchir :**
- `cart.service.ts:checkout` idempotency block — si on supprime la check `paymentIntentId && CHECKOUT_PENDING`, un double-call crée 2 PaymentIntents
- `orders.service.ts:createFromPaymentIntent` transaction — toute opération ajoutée doit rester DANS le `$transaction` ou être idempotente
- `stripe.service.ts:platformFeeBps` — changement de fee modifie tous les futurs paiements ; coordonner avec finance
- `main.ts:app.use('/webhooks/stripe', raw(...))` — DOIT être avant `json()` sinon signature verification échoue silencieusement
- `webhook_events` table — DROP/TRUNCATE = perte de l'idempotency log → potentiel doublon d'Orders sur replay

**Attention :**
- Order JAMAIS créé avant `payment_intent.succeeded` (règle ORDER_STATE_MACHINE)
- OrderItem stocke des SNAPSHOTS — si le produit change après commande, l'Order continue à montrer les anciennes valeurs
- Cart reste en CHECKOUT_PENDING jusqu'au webhook → si Stripe webhook ne vient jamais (rare), Cart bloque ; sweeper Phase 9 ré-ouvre
- Stock decrement = pas atomique entre transactions Phase 5 et autres futures actions — pour très haute concurrence, ajouter SELECT FOR UPDATE en Phase 10

### Debugging Notes

**Order pas créé après paiement :**
1. Stripe Dashboard → webhook events : statut delivery ?
2. Backend logs : "Webhook handler error" ?
3. Table `webhook_events` : entry présente ? processedAt set ?
4. Si processedAt null → handler a thrown → check le message
5. Si processedAt set mais pas d'Order → bug logique, vérifier les conditions de retour précoce

**Double Order créé :**
- Vérifier `payments.stripePaymentIntentId` UNIQUE constraint en DB
- Vérifier `webhook_events.stripeEventId` UNIQUE
- Si les contraintes existent et qu'il y a quand même 2 Orders → race condition dans `prisma.$transaction` (rare)

**Webhook signature invalid :**
- `STRIPE_WEBHOOK_SECRET` ne correspond pas à celui du dashboard
- Body parser JSON a parsé le body avant la signature verification (vérifier ordre middleware dans main.ts)
- Reverse proxy / CDN modifie le body en transit

**Supplier reste PENDING après onboarding complet :**
- Stripe webhook `account.updated` non reçu → trigger manuel `GET /stripe/status`
- Capabilities Stripe pas encore actives (peut prendre quelques minutes)
- KYC supplémentaire requis (Stripe le signale dans `account.requirements`)

---

## [2026-06-01] Codex Audit P1/P2/P3 — Phase 5 Hardening

### What Was Built

5 corrections critiques sur le pipeline Cart → Order suite à l'audit Codex :
1. Décrémentation de stock atomique (anti-oversell)
2. Snapshots de prix figés au checkout (cohérence Payment ↔ Order)
3. Payment upsert au lieu de create (retry après FAILED)
4. Pipeline racine `pnpm build/typecheck/lint` compatible corepack
5. Documentation Stripe corrigée
6. Bonus : DOCX Phase 4 + Phase 5 livrés

### Why It Was Built

L'audit a identifié 4 P1 critiques :
- **Stock oversell** : pendant un rush, 2 commandes concurrentes pouvaient consommer la même dernière unité. Risque commercial : vendre du stock inexistant.
- **Amount divergence** : si le prix d'un produit change entre `POST /checkout` et la réception du webhook Stripe, `Payment.amountCents` (montant Stripe) et `Order.totalCents` (recalculé) divergeaient. Risque financier : comptabilité fausse.
- **Failed → Succeeded crash** : Stripe permet de reconfirmer un PaymentIntent failed. Le webhook succeeded planatait sur P2002 UNIQUE car la row Payment FAILED existait déjà. Risque opérationnel : orders perdus.
- **Pipeline cassé** : `corepack pnpm build` échouait car le script appelait Turbo qui ne trouvait pas pnpm en PATH. Bloquait l'audit automatisé.

### How It Works

**Fix #1 — Atomic stock decrement (`orders.service.ts:170+`) :**
```typescript
const decremented = await tx.stock.updateMany({
  where: { id: target.id, quantity: { gte: item.quantity } },
  data: { quantity: { decrement: item.quantity } },
});
if (decremented.count === 0) throw new ConflictException('Insufficient stock');
```
La clause `WHERE quantity >= item.quantity` rend l'opération atomique au niveau DB : deux transactions concurrentes ne peuvent pas toutes deux décrémenter en passant sous zéro. Si la condition échoue, `count = 0` et on throw → rollback complet (Order non créé, Cart non converted).

**Fix #2 — Price snapshot at checkout (`cart.service.ts:330+`) :**
```typescript
// In checkout, freeze prices on every CartItem BEFORE creating PaymentIntent
await this.prisma.$transaction(
  view.items.map((it) =>
    this.prisma.cartItem.update({
      where: { id: it.id },
      data: { priceSnapshotCents: it.unitPriceCents },
    }),
  ),
);
```
Schéma : `CartItem.priceSnapshotCents Int?` ajouté (nullable, défini au checkout). `computeView()` lit `priceSnapshotCents ?? product.price` — donc une fois checkout effectué, le prix est figé pour toujours, même si Product.price change.

Au moment du webhook, `OrdersService.createFromPaymentIntent` :
1. Lit les snapshots depuis CartItem
2. Calcule `subtotalCents` à partir des snapshots
3. **Vérification défensive** : `if (subtotalCents !== intent.amount) throw ConflictException`. Si pour une raison quelconque les montants divergent, l'Order n'est pas créé → équipe ops alertée par log Sentry.

**Fix #3 — Payment upsert (`orders.service.ts:140+`) :**
```typescript
await tx.payment.upsert({
  where: { stripePaymentIntentId: paymentIntentId },
  create: { ...orderData, status: SUCCEEDED },
  update: { orderId, status: SUCCEEDED, failureReason: null, rawStripeEvent },
});
```
Si `recordFailedPayment` a déjà créé une row Payment FAILED pour ce PaymentIntent (cas Stripe retry), l'upsert la met à jour proprement au lieu de raise P2002.

**Fix #4 — Pipeline (`package.json`) :**
```json
"build": "pnpm -r run build",
"build:turbo": "turbo build",
```
`pnpm -r run` est interprété par pnpm directement (pas de child process qui doit retrouver `pnpm` en PATH). Compatible avec `corepack pnpm <cmd>` sur tous environnements. Turbo reste disponible via `pnpm build:turbo` pour le caching local.

### Code References

- `backend/src/modules/orders/orders.service.ts:99` — defensive amount check (P1 #2)
- `backend/src/modules/orders/orders.service.ts:140` — Payment.upsert (P1 #3)
- `backend/src/modules/orders/orders.service.ts:175` — atomic stock decrement (P1 #1)
- `backend/src/modules/cart/cart.service.ts:330` — price freeze transaction (P1 #2)
- `backend/src/modules/cart/cart.service.ts:220` — computeView uses snapshot ?? live
- `backend/prisma/migrations/20260601_phase5_codex_audit/migration.sql` — schema addition
- `package.json:7` — `build: pnpm -r run build` (P1 #4)
- `backend/src/modules/payments/stripe.service.ts:14` — corrected comment (P3 #7)

### Tests and Verification

```bash
cd backend && pnpm test --runInBand
# 94 tests / 12 suites ✅
# 5 nouveaux tests audit-guards :
#   orders.service.spec.ts:
#     - refuses when CartItem has no price snapshot
#     - refuses when computed total diverges from PaymentIntent amount (P1 #2)
#     - throws ConflictException when stock is insufficient (P1 #1)
#     - upserts Payment when a FAILED row already exists (P1 #3)
#   cart.service.spec.ts:
#     - freezes prices on every CartItem before creating PaymentIntent (P1 #2)

# Pipeline root (codex perspective)
pnpm typecheck   # 4 packages ✅
pnpm lint        # 4 packages ✅
pnpm build       # 4 packages ✅
```

### Risks and Safe Change Rules

**Carts in flight (CHECKOUT_PENDING) lors du déploiement de cette fix :**
- Les carts créés avant le fix n'ont pas `priceSnapshotCents` → le guard "no price snapshot" les rejette
- Mitigation : abandonner ces carts manuellement OU script de migration qui set `priceSnapshotCents = product.price` une fois pour ces carts
- En staging actuellement (aucun cart prod) → impact nul

**Race condition lors du decrement :**
- Le fix est correct au niveau DB (PostgreSQL atomic UPDATE)
- MAIS un test de charge sera fait Phase 10 (rush testing) pour valider sous 1000+ orders/min
- Si le throughput est limité par les conflicts, on ajoutera `SELECT FOR UPDATE` explicite

**Defensive amount check :**
- Bloque la création d'Order si subtotal != intent.amount, même pour 1 cent d'écart
- Si Stripe garantit des montants exacts (ce qu'il fait — tout en intégers), aucun faux positif attendu
- Tout faux positif = bug grave → log Sentry critique

### Debugging Notes

**"CartItem has no price snapshot" en webhook :**
- Le cart a été créé/checkout avant le déploiement du fix
- Ou bug dans `cart.service.checkout` qui n'aurait pas exécuté le `$transaction` de freeze
- Vérifier en DB : `SELECT id, price_snapshot_cents FROM cart_items WHERE cart_id = ...`

**"Insufficient stock" alors qu'il y avait du stock :**
- Race condition récente — vérifier les logs Sentry pour les 2 transactions concurrentes
- Vérifier `stock.quantity` en DB après le throw — doit être < quantity demandée

**"Order total does not match PaymentIntent amount" :**
- Très grave — investigation manuelle obligatoire
- Comparer `Payment.amountCents` (Stripe), `Order.totalCents` (computed), et `CartItem.priceSnapshotCents` sum
- Probablement un bug de devise (cents vs entiers vs floats)
- En attendant le fix, l'Order n'est PAS créé → customer reçoit notification d'erreur

---

## [2026-06-01] Codex Audit Phase 5 (2e passe) — SOURCE DE VÉRITÉ pipeline + checkout

> ⚠️ **Cette section SUPERSÈDE toutes les décisions pipeline antérieures** (notamment le `pnpm -r run` de v0.8.0 / [0.10.2]). En cas de contradiction avec une section plus ancienne, c'est CELLE-CI qui fait foi.

### Pipeline racine — décision FINALE (2026-06-25) : `pnpm -r`

```json
"build":     "pnpm -r --if-present run build",
"dev":       "pnpm -r --parallel --if-present run dev",
"lint":      "pnpm -r --if-present run lint",
"typecheck": "pnpm -r --if-present run typecheck",
"test":      "pnpm -r --if-present run test",
"clean":     "pnpm -r --if-present run clean && rimraf node_modules"
```

**Pourquoi `pnpm -r` et PAS `turbo run` (tranché après l'audit Codex round 3) :**
- `turbo run X` doit **spawner le package manager** par paquet ; dans un environnement où pnpm n'est accessible que via les shims corepack (sandbox Codex, CI minimale), Turbo renvoie **« Unable to find package manager binary »** → la commande racine demandée échoue.
- `pnpm -r run X` n'a **aucune résolution de binaire externe** : c'est le processus pnpm courant qui exécute les scripts de chaque package, en ordre topologique (deps d'abord). `--if-present` ignore les packages sans le script.
- **Vérifié (2026-06-25)** : `corepack pnpm typecheck` (tous packages verts), `corepack pnpm test` (backend 336 ✓, mobile `--passWithNoTests`), `corepack pnpm lint` (0 erreur) — exactement les commandes que l'audit disait cassées.
- Compromis assumé : on perd le cache Turbo (`turbo.json` conservé pour usage ponctuel `corepack pnpm exec turbo …` si besoin), au profit d'une **robustesse d'environnement** totale.

**Invocation (dev, CI, audit Codex) :**
```bash
corepack pnpm install          # une fois
corepack pnpm typecheck        # → pnpm -r run typecheck
corepack pnpm lint             # → pnpm -r run lint
corepack pnpm test             # → pnpm -r run test (mobile : --passWithNoTests)
corepack pnpm build            # → pnpm -r run build (ordre topologique)
```

### Tests déterministes (fin du flaky parallèle)

`backend/package.json` → `jest.maxWorkers: 1`. Les suites s'exécutent en série (~16s pour 95 tests), ce qui élimine la race de workers ts-jest observée en parallèle. **Plus besoin de `--runInBand`** — c'est le défaut maintenant.

### Checkout — invariant de timing du snapshot prix (P1 #1)

Règle absolue dans `cart.service.ts::checkout` :
1. Calculer la vue (prix live), capturer `frozenPrices` en mémoire.
2. **Appeler Stripe AVANT toute écriture DB.** Si Stripe jette → on s'arrête, le cart reste `OPEN`, aucun snapshot écrit.
3. **UNE seule transaction** écrit les `priceSnapshotCents` ET bascule `status → CHECKOUT_PENDING` + `paymentIntentId`. Atomique → un cart n'est JAMAIS `OPEN`-avec-snapshot.

Garde défensive dans `computeView()` : tant que `status === OPEN`, on lit **toujours** `product.price` (jamais le snapshot). Un snapshot résiduel (ancienne donnée, migration) ne peut donc pas produire un total obsolète sur un retry. Le snapshot ne devient autoritatif qu'à partir de `CHECKOUT_PENDING`/`CONVERTED`.

> Ceci corrige/remplace la note antérieure "computeView lit `priceSnapshotCents ?? product.price`" : désormais c'est `status === OPEN ? product.price : (priceSnapshotCents ?? product.price)`.

### Sécurité `.gitignore` (P1 #3) — politique

- On ignore **nominativement** les secrets, JAMAIS `*.json` en bloc (sinon package.json/tsconfig.json/vercel.json disparaîtraient) :
  `firebase-app-distribution-key.json`, `firebase-adminsdk-*.json`, `**/google-services.json`, `**/GoogleService-Info.plist`, `service-account*.json`, `gcp-*.json`, `*.p8`, `*.p12`, `*.mobileprovision`, `*.cer`, `*.certSigningRequest`, `*.keystore`, `*.jks`, `.claude/settings.local.json`.
- **Vérification obligatoire avant tout commit/push :** `git status` ne doit montrer AUCUN de ces fichiers. Contrôle ciblé : `git check-ignore <chemin-clé>` doit renvoyer le chemin.
- Seul `.env.example` (placeholders uniquement) est suivi ; tous les vrais `.env*` sont ignorés.

### Git & fins de ligne

- Repo initialisé en local (branche `main`), commit initial `fbf6147`. Remote GitHub : `Break-Eat-APP/breakeat-admin`.
- `.gitattributes` force `eol=lf` pour le texte (les builds tournent sur Linux Railway/Vercel) et marque `binary` les `.docx/.pdf/.png/.p8/.p12/.keystore`. Les copies de travail Windows peuvent rester en CRLF.

---

## [2026-06-01] Bloc 6.0 — Infrastructure Staging SOURCE DE VÉRITÉ

### URLs staging

| Service | URL |
|---|---|
| Admin (Vercel) | https://breakeat-admin-admin.vercel.app |
| Operator (Vercel) | https://breakeat-operator-git-main-breakeatapp-1555s-projects.vercel.app |
| Backend (Railway) | https://breakeat-admin-production.up.railway.app |
| Health | https://breakeat-admin-production.up.railway.app/health |
| API base | https://breakeat-admin-production.up.railway.app/api/v1 |

### Vercel — configuration correcte (monorepo)

Chaque app a son propre projet Vercel avec **Root Directory** pointant sur son dossier :
- `breakeat-admin-admin` → Root Directory = `apps/admin`
- `breakeat-operator` → Root Directory = `apps/operator`

Le `vercel.json` dans chaque app définit :
```json
{
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile",
  "buildCommand": "pnpm build",
  "framework": "nextjs",
  "outputDirectory": ".next",
  "regions": ["cdg1"]
}
```
**Règle :** les champs Build/Install/Output dans le dashboard Vercel restent **vides** — `vercel.json` est la source de vérité.

### Railway — configuration correcte (monorepo pnpm)

**Root Directory = vide** (obligatoire) — `pnpm-lock.yaml` et `pnpm-workspace.yaml` sont à la racine ; si Root Directory = `backend`, pnpm ne les trouve pas et échoue.

Build Command (Railway Settings) :
```
COREPACK_INTEGRITY_KEYS='' corepack enable && COREPACK_INTEGRITY_KEYS='' corepack prepare pnpm@11.3.0 --activate && pnpm install --frozen-lockfile && pnpm --filter @break-eat/backend build
```

Start Command (Railway Settings) :
```
COREPACK_INTEGRITY_KEYS='' corepack enable && pnpm --filter @break-eat/backend db:migrate:prod && node backend/dist/main
```

`railway.json` à la racine force le builder NIXPACKS et définit healthcheckPath `/health`.

### Pourquoi COREPACK_INTEGRITY_KEYS=''

Node.js 22.11.0 livre une version de corepack avec des clés de signature obsolètes incompatibles avec pnpm@11.3.0 (clés rotées). `COREPACK_INTEGRITY_KEYS=''` désactive la vérification des signatures — workaround documenté et sans impact sécurité en CI.

### Pourquoi express est une dépendance directe de backend

`main.ts` importe `json` et `raw` directement depuis `express` :
```typescript
import { json, raw } from 'express';
```
pnpm strict mode ne crée de symlink que pour les dépendances **directes** du package. `express` étant seulement une dep transitive de `@nestjs/platform-express`, il n'était pas accessible au runtime → `Cannot find module 'express'`. Fix : `express@^5.0.0` ajouté en dep directe dans `backend/package.json`.

### Variables d'environnement Railway (backend)

| Variable | Source |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (référence Railway) |
| `REDIS_URL` | `${{Redis.REDIS_URL}}` (référence Railway) |
| `NODE_ENV` | `staging` |
| `JWT_SECRET` | secret 128 chars généré |
| `JWT_EXPIRES_IN` | `7d` |
| `STRIPE_SECRET_KEY` | `sk_test_...` depuis Stripe dashboard |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` depuis Stripe webhook |
| `STRIPE_API_VERSION` | `2024-12-18.acacia` |
| `STRIPE_PLATFORM_FEE_BPS` | `500` |
| `CORS_ORIGINS` | URLs Vercel admin + operator séparées par virgule |
| `STRIPE_CONNECT_RETURN_URL` | `https://[admin-url]/suppliers/onboarding/complete` |
| `STRIPE_CONNECT_REFRESH_URL` | `https://[admin-url]/suppliers/onboarding/refresh` |

### GitHub Secrets configurés

`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_ADMIN`, `VERCEL_PROJECT_ID_OPERATOR`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`

---

## Bloc 6.1 — Order State Machine

### Transitions autorisées (15 au total)

| From | To (allowed) |
|---|---|
| `PAID` | `ACCEPTED`, `CANCELLED`, `RECOVERED` |
| `ACCEPTED` | `PREPARING`, `CANCELLED`, `RECOVERED` |
| `PREPARING` | `READY`, `CANCELLED`, `RECOVERED` |
| `READY` | `PICKED_UP`, `RECOVERED` |
| `PICKED_UP` | `COMPLETED` |
| `RECOVERED` | `ACCEPTED`, `PREPARING`, `READY` |
| `COMPLETED` | *(terminal — aucune sortie)* |
| `CANCELLED` | *(terminal — aucune sortie)* |

**Règle READY :** une commande en état `READY` ne peut plus être annulée directement. Elle doit passer par `RECOVERED` d'abord (le délai d'annulation est dépassé).

### Garantie d'atomicité

```typescript
// Guard AVANT toute transaction — pas d'écriture si transition illégale
this.stateMachine.assertTransition(order.status, to);   // throw BadRequestException si invalide

// Un seul $transaction pour les 2 opérations
const [updated] = await this.prisma.$transaction([
  this.prisma.order.update({ where: { id: orderId }, data: { status: to } }),
  this.prisma.orderAuditTrail.create({ data: { orderId, actorType, actorId, previousState, nextState, reason } }),
]);
```

### Outbox pattern — implémenté (Bloc 6.2)

Après le commit de la transaction, `RealtimeService` est injecté dans `OrdersService` et appelé **après** le commit :
```typescript
// ✅ orders.service.ts — emit systématique après transition()
this.realtimeService.emitOrderUpdated({
  orderId, organizationId, eventId, previousStatus: order.status, nextStatus: to, actorType, reason,
});

// ✅ emit supplémentaire uniquement quand la commande passe en READY
if (to === OrderStatus.READY) {
  this.realtimeService.emitOrderReady({
    orderId, publicOrderNumber, organizationId, eventId, pickupPointId,
  });
}
```
Règle invariante : `assertTransition()` lève une exception **avant** `$transaction` ; les emits se font **après** le commit — ne jamais inverser l'ordre. Voir section **Bloc 6.2** ci-dessous pour l'architecture complète du gateway.

### Endpoints opérateur

Tous protégés par `JwtAuthGuard` + vérification `assertOrgMember` (membre de l'organisation propriétaire de la commande) :

```
PATCH /api/v1/orders/:id/accept
PATCH /api/v1/orders/:id/start-preparing
PATCH /api/v1/orders/:id/mark-ready
PATCH /api/v1/orders/:id/mark-picked-up
PATCH /api/v1/orders/:id/recover
PATCH /api/v1/orders/:id/cancel
GET   /api/v1/orders/event/:eventId/active
```

Body (tous les PATCH) : `{ "reason": "string optionnel, max 500 chars" }`

---

## Bloc 6.3 — Storybook + Mobile Pipeline + DEMO_MODE

### Storybook

| App | Port | Script |
|---|---|---|
| admin | 6006 | `pnpm --filter @break-eat/admin storybook` |
| operator | 6007 | `pnpm --filter @break-eat/operator storybook` |

Config files: `apps/<app>/.storybook/main.ts` + `preview.ts`.
Framework: `@storybook/nextjs` + `addon-essentials`.

**Phase 8 stories à créer :** DashboardCard, NotificationPopup, OrderTimeline, PublicScreenCard, StatusBadge (full), OrderCard (full with swipe actions).

### EAS Build (mobile preview)

Fichiers clés : `apps/mobile/eas.json` + `apps/mobile/app.config.js`.

Activation :
```bash
cd apps/mobile
eas init                     # génère projectId → remplacer FILL_IN_EAS_PROJECT_ID
# puis ajouter EXPO_TOKEN dans GitHub Secrets
```

Le workflow `.github/workflows/mobile-preview.yml` se déclenche automatiquement sur push vers `main` quand `apps/mobile/**` change.

### DEMO_MODE

```
DEMO_MODE=true   → endpoints /internal/simulator/* accessibles
DEMO_MODE=false  → 403 Forbidden (DemoGuard)
DEMO_MODE=true + NODE_ENV=production → backend exits(1) au démarrage
```

**Endpoints simulateur :**
```
POST   /internal/simulator/events/:eventId/seed?count=20   — seed réaliste
POST   /internal/simulator/events/:eventId/rush?count=10   — rush N commandes PAID
DELETE /internal/simulator/events/:eventId                  — purge DEMO-* orders
```

Les commandes synthétiques ont le préfixe `DEMO-` dans `publicOrderNumber`.

### Champ orderBy dans OrderAuditTrail

Le modèle Prisma `OrderAuditTrail` expose `createdAt` (mapped `created_at`), **pas** `occurredAt`. Toujours utiliser `orderBy: { createdAt: 'asc' }` pour les requêtes d'audit trail.

---

## Bloc 6.2 — Realtime Gateway (Socket.IO)

### Architecture

```
RealtimeModule
  ├── RealtimeGateway  — WebSocket entry point, JWT auth, room management
  └── RealtimeService  — business-level emit helper (inject dans OrdersService)
```

### Auth sur connect

Le JWT est lu dans l'ordre de priorité :
1. `socket.handshake.auth.token`
2. `socket.handshake.headers.authorization` → strip `Bearer `

Si absent ou invalide → `client.disconnect(true)` immédiat. Aucun message n'est traité pour un socket non authentifié.

### Rooms

Format : `<type>:<uuid>` — types autorisés : `organization`, `event`, `supplier`, `pickup-point`, `order`, `dashboard`.

Les clients envoient `join_room` / `leave_room` avec `{ room: "organization:uuid" }`. Validation via `JoinRoomDto` (regex UUID v4).

### Outbox rule — ne jamais inverser

```typescript
// ✅ CORRECT — guard avant TX, emit après commit
this.stateMachine.assertTransition(from, to);     // 1. guard (throw si illégal)
const [updated] = await $transaction([...]);       // 2. DB commit
this.realtimeService.emitOrderUpdated({...});      // 3. emit APRÈS commit

// ❌ INCORRECT
await $transaction([...]);
this.stateMachine.assertTransition(from, to);      // trop tard
```

### Conflit de nommage `eventId`

Le champ `eventId` dans le payload realtime (REALTIME_CONTRACTS.md) est l'**UUID de déduplication du message realtime**, pas l'identifiant du concert.

L'identifiant du concert (champ `eventId` de l'ordre Prisma) n'est **jamais** inclus dans le payload — les clients savent déjà via la room `event:{id}` à laquelle ils sont abonnés.

### Événements émis

| Événement | Quand | Rooms ciblées |
|---|---|---|
| `new_order` | après `createFromPaymentIntent` | `organization:`, `event:`, `supplier:` |
| `order_updated` | après chaque `transition()` | `order:`, `organization:`, `event:` |
| `order_ready` | quand `transition()` → READY | `order:`, `pickup-point:`, `organization:`, `event:` |

---

## [2026-06-01] Phase 7 — Slots + Flaix Foundation

### What Was Built

Deux modules complémentaires :

1. **SlotsModule** — gestion des créneaux de retrait d'une commande. Un `Slot` est un créneau temporel (startAt–endAt) avec une capacité max, scopé optionnellement à un supplier ou un pickup point. Endpoints admin complets pour créer, lister, modifier et supprimer des slots. La méthode `assignOrderToSlot()` est transactionnelle et race-safe.

2. **FlaixModule** — frontière d'intégration entre BREAK EAT et le moteur AI Flaix. V1 = stub HTTP pur (retourne null si FLAIX_API_URL non configuré). Toutes les décisions appliquées sont persistées dans `flaix_decisions` avec leur payload brut.

### Why It Was Built

- **Slots** : permettent au client de choisir un créneau avant paiement (panier → `selectedSlotId`). L'opérateur voit combien de commandes arrivent dans chaque fenêtre de temps → fluidification de la préparation.
- **Flaix** : per `FLAIX_CONTRACT.md`, toutes les décisions Flaix doivent passer par un seul module. Implémenter le stub maintenant permet d'intégrer la vraie API sans toucher à OrdersService ou SlotsService.

### How It Works

**Slot capacity (race-safe) :**
```typescript
// Dans SlotsService.assignOrderToSlot(orderId, slotId, tx)
const updated = await tx.slot.updateMany({
  where: { id: slotId, currentLoad: { lt: slot.capacity }, status: { not: CLOSED } },
  data:  { currentLoad: { increment: 1 } },
});
if (updated.count === 0) throw new ConflictException('Slot full or closed concurrently');
await tx.order.update({ where: { id: orderId }, data: { slotId } });
// Auto-flip FULL quand currentLoad atteint capacity
await tx.slot.updateMany({ where: { id: slotId, currentLoad: slot.capacity }, data: { status: FULL } });
```

**Flaix decision audit (idempotent) :**
```typescript
// Dans FlaixService.recordDecision(payload, applied, affectedIds, slotId?)
await this.prisma.flaixDecision.create({ data: { decisionId, type, ... } });
// Si P2002 (UNIQUE sur decisionId) → silencieux (déjà enregistré)
```

### Code References

- `backend/src/modules/slots/slots.service.ts` — CRUD + `assignOrderToSlot()` (race-safe capacity)
- `backend/src/modules/slots/slots.controller.ts` — endpoints `POST|GET|PATCH|DELETE /events/:id/slots`
- `backend/src/modules/flaix/flaix.service.ts` — stub HTTP + `recordDecision()` + query helpers
- `backend/src/modules/flaix/flaix.module.ts` — frontière d'intégration (exports FlaixService uniquement)
- `backend/prisma/migrations/20260601_phase7_slots_flaix/migration.sql` — tables slots + flaix_decisions, FK carts.selected_slot_id, contrainte FK orders.slot_id

### Data Flow

```
Customer         SlotsController    SlotsService      DB
   |──GET slots──────────────────────────────────────→ SELECT WHERE eventId
   |←──[slot list]─────────────────────────────────────

   |──POST /checkout (cartId, selectedSlotId)
                              OrdersService
                                 ↓ assignOrderToSlot(orderId, slotId, tx)
                                 ↓ updateMany WHERE currentLoad < capacity → increment
                                 ↓ order.update → slotId
                                 ↓ updateMany WHERE currentLoad = capacity → FULL
```

### Dependencies

- Interne : `PrismaService` (@Global), `ConfigService` (FLAIX_API_URL/FLAIX_API_KEY)
- Externe Flaix : aucune en V1 — stub. URL : `FLAIX_API_URL`. Clé : `FLAIX_API_KEY`.

### Tests and Verification

- `slots.service.spec.ts` — 21 tests
- `flaix.service.spec.ts` — 12 tests
- **203 tests au total**, 17 suites, 0 failure

### Risks and Safe Change Rules

- Ne jamais appeler `assignOrderToSlot` HORS d'une `$transaction` Prisma si d'autres writes (order create, stock decrement) doivent être atomiques
- Ne pas réduire `Slot.capacity` en dessous de `currentLoad` — guard à ajouter en Phase 8
- La contrainte `CHECK (current_load <= capacity)` en DB bloquera tout incrément aberrant au niveau PostgreSQL
- Flaix doit rester dans `FlaixModule` uniquement — FLAIX_CONTRACT.md interdit les appels directs depuis d'autres modules

### Debugging Notes

- Pour voir les décisions Flaix appliquées : `SELECT * FROM flaix_decisions WHERE event_id = '...' ORDER BY created_at DESC`
- Pour voir la charge d'un slot : `SELECT id, label, current_load, capacity, status FROM slots WHERE event_id = '...'`
- Pour forcer la réouverture d'un slot FULL : `PATCH /events/:eid/slots/:id` avec `{ "status": "OPEN" }`

---

## [2026-06-01] Audit Phase 6 — Findings & Corrections

### P1 — Bugs critiques corrigés

#### SimulatorService — mauvais champs User (`firstName`/`lastName`)

**Problème :** `getOrCreateDemoUser()` utilisait `firstName: 'Demo', lastName: 'Simulator'` alors que le modèle Prisma `User` expose uniquement `displayName: String` (champ mappé `display_name`). L'appel `prisma.user.create` aurait provoqué une erreur TypeScript TS2353 à la compilation et un crash à l'exécution.

**Fix :** `firstName`/`lastName` → `displayName: 'Demo Simulator'`

Fichier : `backend/src/modules/simulator/simulator.service.ts:202`

#### SimulatorService — mauvaise relation Event→Supplier (`event.suppliers`)

**Problème :** `seedEvent()` et `simulateRush()` incluaient `suppliers: { include: { products } }` dans la requête Prisma. Le modèle `Event` n'a PAS de relation directe `suppliers Supplier[]` — il expose `eventSuppliers EventSupplier[]` via la table de jonction `event_suppliers`. L'appel provoquait une erreur TS2353 et un crash Prisma à l'exécution.

**Fix (les deux méthodes) :**
```typescript
// ❌ Avant
include: { suppliers: { include: { products: { where: { status: 'ACTIVE' } } } } }
const suppliers = event.suppliers;

// ✅ Après
include: {
  eventSuppliers: {
    include: { supplier: { include: { products: { where: { status: 'ACTIVE' } } } } },
  },
}
const suppliers = event.eventSuppliers.map((es) => es.supplier);
```

Fichier : `backend/src/modules/simulator/simulator.service.ts:36-52` (seedEvent), `116-132` (simulateRush)

### P2 — Écarts documentés (non bloquants Phase 7)

| # | Écart | Action |
|---|---|---|
| 2.1 | Gateway CORS `origin: '*'` | À restreindre via `CORS_ORIGINS` env en Phase 7 (staging) |
| 2.2 | Aucune autorisation de room (n'importe quel user auth peut rejoindre n'importe quelle room) | Limitation V1 documentée — Phase 8 ajoutera des ACL par rôle/organisation |
| 2.3 | Pas de tests pour `SimulatorService` | À ajouter en Phase 8 avec `progressOrders()` / `randomFailures()` |
| 2.4 | Endpoint de resync dashboard `GET /dashboards/:id/snapshot` non implémenté | Prévu Phase 8 pour recovery après reconnexion client |
| 2.5 | Storybook mobile (React Native) non scaffoldé | Reporté Phase 8 (ROADMAP mentionne "web + RN") |

### P3 — Reporté (phases futures)

| # | Sujet | Phase cible |
|---|---|---|
| 3.1 | Événements realtime `supplier_status_changed`, `rush_detected`, `queue_updated` non implémentés | Phase 7 (Flaix integration) |
| 3.2 | Auth `STAGING_ONLY_TOKEN` non utilisée sur les endpoints simulateur | Phase 8 (durcissement sécurité staging) |
| 3.3 | `progressOrders()` / `randomFailures()` dans SimulatorService | Phase 8 |

### Critères d'acceptance Phase 6 — statut

| Critère | Statut |
|---|---|
| Chaque transition persistée et auditée | ✅ Bloc 6.1 |
| Aucun emit avant le commit DB | ✅ Outbox rule enforced (Bloc 6.2) |
| Gateway Socket.IO opérationnel avec JWT auth | ✅ Bloc 6.2 |
| Storybook admin + operator scaffoldés | ✅ Bloc 6.3 |
| Pipeline EAS Build configuré | ✅ Bloc 6.3 (nécessite `eas init` + EXPO_TOKEN pour activer) |
| DEMO_MODE toggle opérationnel | ✅ Bloc 6.3 |
| SimulatorService seed/rush/clear | ✅ Bloc 6.3 (bugs P1 corrigés dans cet audit) |
| 170 tests passants, 0 failures | ✅ Vérifié post-correction |
| Backend staging accessible | ✅ Railway (GET /health → 200) |
| Mobile preview installable via QR | ⏳ Nécessite `eas init` + EXPO_TOKEN côté product owner |

---

## [2026-06-01] Phase 8 — Dashboards + Public Screens

### What Was Built

Deux surfaces utilisateur temps réel pour l'application Break Eat :

1. **Dashboard opérateur** (`/dashboard/[eventId]`) — tableau kanban avec 5 colonnes (PAID, ACCEPTED, PREPARING, READY, RECOVERED), mis à jour en temps réel via Socket.IO. Inclut un formulaire de connexion, des alertes sonores (Web Audio API) et un mode plein écran.

2. **Écran public** (`/public/[eventId]`) — liste des commandes prêtes à récupérer, sans authentification, sans PII. Affiché sur un écran dans le lieu.

Côté backend : endpoint de snapshot dashboard, assignation atomique de slot, endpoints Flaix, et trois nouvelles méthodes simulateur (`progressOrders`, `randomFailures`, `getStats`).

### Why It Was Built

- Le dashboard opérateur est le coeur de l'interface de production — sans lui, les opérateurs ne peuvent pas gérer les commandes en temps réel.
- L'écran public remplace les systèmes d'affichage dédiés dans les stades : les clients voient leur numéro de commande quand elle est prête, sans avoir à demander.
- Les méthodes simulateur permettent de tester des scénarios de rush et de récupération sans données réelles.

### How It Works

#### Backend — Dashboard API

```typescript
// GET /orders/event/:eventId/dashboard → OrdersService.findDashboardByEvent()
const DASHBOARD_STATUSES = [PAID, ACCEPTED, PREPARING, READY, RECOVERED];
const orders = await this.prisma.order.findMany({
  where: { eventId, status: { in: DASHBOARD_STATUSES } },
  include: { items: true },
  orderBy: { createdAt: 'asc' },
});
// Groupement en mémoire → { eventId, counts: { PAID: n, ... }, orders: { PAID: [...], ... } }
```

#### Backend — Simulator étendu

```typescript
// progressOrders() — avance chaque commande DEMO- d'un état
const NEXT_STATUS = { PAID→ACCEPTED, ACCEPTED→PREPARING, PREPARING→READY, RECOVERED→ACCEPTED };
for (const order of demoOrders) {
  const next = NEXT_STATUS[order.status];
  if (!next) continue;  // COMPLETED/CANCELLED/READY/PICKED_UP skippés
  await prisma.$transaction([order.update({ status: next }), auditTrail.create(...)]);
}

// randomFailures(failRate) — annule ou récupère des commandes actives
// 60% des affectés → CANCELLED, 40% → RECOVERED
```

#### Frontend — Socket client

```typescript
// apps/operator/src/lib/realtime/socket-client.ts
const { io } = await import('socket.io-client');  // Dynamic import (pas de SSR)
const socket = io(SOCKET_URL, { auth: { token } });
socket.on('connect', () => {
  socket.emit('join_room', { room: `event:${eventId}` });
  if (isReconnect) this.options.onResync?.();  // Déclenche resync REST
});
// Déduplication : Set<string>(1000) de eventIds de payload
```

#### Frontend — useDashboard hook

```typescript
// Reducer : 11 types d'actions
type Action =
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; payload: DashboardData }
  | { type: 'NEW_ORDER' }           // → déclenche fetchSnapshot() (payload socket sans items)
  | { type: 'ORDER_UPDATED'; payload: Order }   // → déplace la commande entre colonnes
  | { type: 'ORDER_READY'; payload: {...} }      // → notification + son
  | { type: 'SET_NOTIFICATION'; payload: ... }
  | { type: 'ORDER_LOADING'; orderId: string }
  | { type: 'ORDER_LOADED'; orderId: string }
  | { type: 'SOCKET_STATUS'; status: 'connected'|'disconnected' }
  ...

// Polling fallback
const interval = setInterval(loadSnapshot, pollInterval ?? 10_000);
// Actif seulement si socketStatus === 'disconnected'
```

#### Frontend — écran public

```typescript
// apps/operator/src/app/public/[eventId]/page.tsx
// Pas de JWT → socket.io refusé → uniquement polling REST
// useReducer:
//   ADD_ORDERS (snapshot REST) → ADD_ORDER (event socket order_ready)
//   CLEAR_NEW (après 3s — retire l'animation highlight)
//   PRUNE (toutes les 30s — retire les commandes de plus de 5 min)
```

### Code References

**Backend :**
- `backend/src/modules/orders/orders.service.ts:findDashboardByEvent` — requête Prisma + groupement mémoire
- `backend/src/modules/orders/orders.service.ts:assignOrderToSlot` — `$transaction` → SlotsService.assignOrderToSlot
- `backend/src/modules/orders/orders.controller.ts` — `GET /event/:eventId/dashboard` + `PATCH /:id/assign-slot`
- `backend/src/modules/flaix/flaix.controller.ts` — `GET /flaix/event/:eid/rush-status` + `GET decisions`
- `backend/src/modules/simulator/simulator.service.ts:progressOrders` — NEXT_STATUS map + $transaction par order
- `backend/src/modules/simulator/simulator.service.ts:randomFailures` — shuffle + failRate + $transaction

**Frontend :**
- `apps/operator/src/lib/realtime/socket-client.ts` — connexion socket.io dynamique (toute la couche WS)
- `apps/operator/src/lib/api/orders-client.ts` — REST API client (fetchDashboard + toutes les mutations)
- `apps/operator/src/hooks/useDashboard.ts` — hook principal du dashboard (reducer + socket + polling)
- `apps/operator/src/hooks/useSound.ts` — beeps Web Audio (OscillatorNode + GainNode, zéro dépendance)
- `apps/operator/src/components/OrderCard.tsx` — carte commande avec boutons d'action contextuels
- `apps/operator/src/components/DashboardColumn.tsx` — colonne kanban avec indicateur `hasNew`
- `apps/operator/src/components/NotificationPopup.tsx` — overlay notification avec auto-dismiss
- `apps/operator/src/components/PublicScreenRow.tsx` — ligne écran public (ZÉRO PII)
- `apps/operator/src/app/dashboard/[eventId]/page.tsx` — page dashboard (JWT localStorage, kanban, fullscreen)
- `apps/operator/src/app/public/[eventId]/page.tsx` — page écran public (sans auth)

### Data Flow

#### Flux temps réel — nouvelle commande

```
Stripe webhook
  → OrdersService.createFromPaymentIntent()
  → $transaction commit
  → RealtimeService.emitNewOrder()  (outbox — APRÈS commit)
        rooms: [organization:X, event:Y, supplier:Z]

Client dashboard (event:Y abonné)
  → socket event 'new_order' reçu
  → useDashboard dispatch NEW_ORDER
  → fetchSnapshot() → GET /orders/event/:eid/dashboard
  → reducer FETCH_SUCCESS → colonnes mises à jour
  → useSound.playNewOrder() (si notification active)
  → NotificationPopup 'nouvelle commande' visible 4s
```

#### Flux temps réel — commande prête

```
Operator PATCH /orders/:id/mark-ready
  → OrdersService.transition(PREPARING → READY)
  → $transaction [order.update, auditTrail.create]
  → RealtimeService.emitOrderReady()  (outbox)
        rooms: [order:X, pickup-point:Y, organization:Z, event:W]

Client dashboard (event:W abonné)
  → socket 'order_ready' → ORDER_READY action
  → NotificationPopup verte visible 4s + son

Écran public (event:W polling ou socket)
  → ADD_ORDER reducer → ligne PublicScreenRow isNew=true
  → après 3s : CLEAR_NEW (retire animation)
  → après 5min : PRUNE automatique
```

### Dependencies

- **Interne** : `RealtimeModule`, `SlotsModule`, `FlaixModule`, `PrismaService`
- **Frontend externe** : `socket.io-client ^4.8.1` (à installer via `pnpm install` dans `apps/operator`)
- **Web Audio API** : API navigateur native, zéro dépendance externe
- **Next.js App Router** : `[eventId]` dynamic segments, `'use client'` pour toutes les pages réactives

### Tests and Verification

- `simulator.service.spec.ts` — 15 tests (seed, rush, clear, progressOrders, randomFailures, getStats)
- `orders.service.spec.ts` — 5 tests ajoutés (findDashboardByEvent × 3, assignOrderToSlot × 2)
- **Total backend (Phase 8) : 221 tests passants, 18 suites, 0 failure**
- 4 fichiers Storybook stories avec 19 stories au total pour le package operator

### Audit Phase 8 — Corrections P1 / P2

**P1 — Écran public vide (401 silencieux)**
- `GET /orders/event/:eid/dashboard` est protégé par `@UseGuards(JwtAuthGuard)` au niveau du contrôleur. L'écran public `/public/[eventId]` appelait cet endpoint sans token — réponse 401 ignorée silencieusement dans le `catch {}` → liste vide affichée.
- Fix : nouveau `PublicOrdersController` (`@Controller('public/orders')`) sans guard. Nouvel endpoint `GET /public/orders/event/:eventId/ready` retourne `{id, publicOrderNumber, pickupPointId, updatedAt}` uniquement. `findReadyByEvent()` ajouté dans `OrdersService` avec `select` explicite (zéro PII). Frontend mis à jour pour appeler ce endpoint.

**P2 — failRate non borné**
- `randomFailures(eventId, failRate)` acceptait n'importe quelle valeur, y compris > 1. Un failRate > 1 aurait rendu `roll < rate * 0.6` toujours vrai → 100% des commandes annulées. Fix : `const rate = Math.max(0, Math.min(1, failRate))`.

**P2 — FlaixController sans contrôle org**
- Les endpoints `GET /flaix/event/:id/rush-status` et `GET /flaix/event/:id/decisions` vérifiaient uniquement que le token JWT était valide, pas que l'utilisateur appartient à l'organisation de l'event. Fix : injection `PrismaService` dans `FlaixController` + méthode privée `assertOrgMemberForEvent(eventId, userId)` appelée au début de chaque handler.

**P2 — isFullscreen désynchronisé**
- Le toggle fullscreen appelait `setIsFullscreen(!isFullscreen)` directement, sans écouter le navigateur. Appui sur Échap ne mettait pas à jour le state React. Fix : `useEffect` avec `document.addEventListener('fullscreenchange', () => setIsFullscreen(!!document.fullscreenElement))`. Toggle ne modifie plus le state directement.

**Tests ajoutés :** +3 dans `orders.service.spec.ts` pour `findReadyByEvent` (champs minimaux READY, tableau vide, select projection sans PII).
**Total backend après audit : 224 tests passants, 18 suites, 0 failure**

### Risks and Safe Change Rules

- **Dynamic import socket.io-client** : ne jamais importer `socket.io-client` directement au niveau module (import statique) — le SSR Next.js échouera avec `window is not defined`
- **JWT dans localStorage** : la page dashboard ne peut pas être rendue côté serveur (SSR). C'est intentionnel — ajouter `'use client'` si d'autres pages parent en avaient besoin.
- **Polling fallback** : si le socket est déconnecté pendant plus de 10s sans reconnexion, les données peuvent être décalées jusqu'à 10s. Acceptable en V1 ; à réduire à 3s si criticité augmente.
- **CORS `origin: '*'` sur le gateway** — P2 ouvert depuis Phase 6. À restreindre via `CORS_ORIGINS` env en Phase 9.
- **Écran public sans auth** : le socket.io gateway rejette la connexion sans token. L'écran public ne reçoit donc les mises à jour en temps réel que via polling REST. Une future V2 pourrait exposer une room publique sans auth pour les écrans d'affichage.

### Debugging Notes

**Dashboard ne charge pas les commandes :**
1. Vérifier `localStorage.getItem('operator_token')` dans la console navigateur
2. Vérifier que le backend répond : `GET /api/v1/orders/event/:eventId/dashboard` avec `Authorization: Bearer <token>`
3. Vérifier l'état socket dans le ConnectionBadge (rouge = déconnecté → polling actif)

**Notifications sonores silencieuses :**
- `AudioContext` est suspendu par défaut par les navigateurs tant qu'il n'y a pas eu de geste utilisateur
- `useSound` gère `context.state === 'suspended'` → `context.resume()` avant chaque beep
- Sur mobile, un premier tap sur la page est nécessaire pour déverrouiller l'audio

**Écran public ne se met pas à jour :**
1. Vérifier la console pour les erreurs de polling : `GET /api/v1/orders/event/:eventId/active`
2. L'auto-prune retire les commandes de plus de 5 min — si les commandes ont plus de 5 min, elles n'apparaissent pas
3. Le socket n'est PAS actif sur l'écran public (pas de token) — uniquement polling REST

---

## [2026-06-01] Phase 9 — CMS basique + Feature Flags

### What Was Built

1. **FeatureFlag** — activer/désactiver des fonctionnalités par scope sans redéploiement
2. **AppSetting** — stockage JSON de configuration / CMS simple par scope
3. **FlagScope** — enum partagé `GLOBAL | ORGANIZATION | EVENT`
4. **CORS hardening** — gateway Socket.IO aligné sur `CORS_ORIGINS` env
5. **useFeatureFlag** — hook React pour la résolution de flags depuis le frontend

### Why

- Permettre aux opérateurs de modifier le comportement de l'application sans redéployer (feature flags)
- Stocker des textes et configurations personnalisés par event ou organisation (CMS/AppSettings)
- Fermer le P2 CORS ouvert depuis Phase 6 : le gateway acceptait `origin: '*'`

### How It Works

#### Résolution de flag (EVENT > ORG > GLOBAL)

```
resolve(key, { orgId?, eventId? })
  1. Si eventId fourni → findUnique(key, EVENT, eventId)  → hit? retourner
  2. Si orgId fourni  → findUnique(key, ORG,   orgId)     → hit? retourner
  3.                    findFirst(key, GLOBAL)             → hit? retourner
  4. Aucun résultat   → false (désactivé par défaut)
```

La même logique s'applique à `AppSettingsService.get()`, qui retourne `null` au lieu de `false` si non trouvé.

#### Upsert (idempotent)

```sql
UNIQUE(key, scope, scope_id)
```
Un seul `upsert()` Prisma gère create et update. Pas de concurrence sur le même flag/setting.

#### CORS gateway

```typescript
// Avant (Phase 6–8) :
@WebSocketGateway({ cors: { origin: '*' } })

// Phase 9 :
@WebSocketGateway({
  cors: { origin: process.env['CORS_ORIGINS']?.split(',') ?? ['http://localhost:3001'] }
})
```

#### useFeatureFlag (frontend)

```typescript
const { enabled, loading } = useFeatureFlag('rush_mode', { eventId, token });
if (!enabled) return null; // gate the feature
```

- Fetch vers `GET /api/v1/feature-flags/resolve?key=&orgId=&eventId=`
- `enabled = false` pendant le chargement et en cas d'erreur (fail-closed)
- Cleanup via `cancelled` flag sur démontage React

### Code References

| File | Description |
|------|-------------|
| `backend/src/modules/feature-flags/feature-flags.service.ts` | Service principal — resolve(), list(), set(), remove() |
| `backend/src/modules/feature-flags/feature-flags.controller.ts` | 4 endpoints REST |
| `backend/src/modules/app-settings/app-settings.service.ts` | get(), list(), set(), remove() avec résolution scope |
| `backend/src/modules/app-settings/app-settings.controller.ts` | 4 endpoints REST |
| `backend/prisma/schema.prisma` | enum FlagScope, model FeatureFlag, model AppSetting |
| `apps/operator/src/hooks/useFeatureFlag.ts` | Hook React |

### API Endpoints

```
GET    /api/v1/feature-flags                              → liste tous les flags
GET    /api/v1/feature-flags/resolve?key=&orgId=&eventId= → {key, enabled, resolvedAt}
POST   /api/v1/feature-flags                              → upsert flag
DELETE /api/v1/feature-flags/:id                          → supprimer flag

GET    /api/v1/app-settings                               → liste tous les settings
GET    /api/v1/app-settings/get?key=&orgId=&eventId=      → {key, value, resolvedAt}
POST   /api/v1/app-settings                               → upsert setting
DELETE /api/v1/app-settings/:id                           → supprimer setting
```

### Dependencies

- **Prisma 6** : `FlagScope` enum, `FeatureFlag` + `AppSetting` models, client régénéré via `pnpm db:generate`
- **class-validator** : DTOs existants (déjà installé)

### Tests and Verification

- `feature-flags.service.spec.ts` — 10 tests (Phase 9) + 3 tests (audit) = 13 tests
- `app-settings.service.spec.ts` — 11 tests (Phase 9) + 2 tests (audit) = 13 tests
- **Total backend (Phase 9) : 245 tests passants, 20 suites, 0 failure**

### Audit Phase 9 — Corrections P2

**P2 — ?scope= non validé dans les contrôleurs (→ Prisma 500)**
- `GET /feature-flags?scope=INVALID` et `GET /app-settings?scope=INVALID` passaient la chaîne invalide directement à Prisma → `PrismaClientValidationError` → HTTP 500.
- Fix : guard inline dans `list()` de chaque contrôleur : `Object.values(FlagScope).includes(scope)` → sinon `BadRequestException` avec message clair.

**P2 — Validation cross-champ manquante dans set()**
- `scope=GLOBAL + scopeId fourni` → flag GLOBAL avec `scopeId≠null` stocké. `resolve()` ne le retrouverait pas (filtre `scopeId: null`). État incohérent silencieux.
- `scope=ORG/EVENT + scopeId absent` → flag stocké avec `scopeId=null`, mais `resolve()` le chercherait dans la bucket GLOBAL, jamais dans ORG/EVENT. Feature flag définitivement perdu.
- Fix dans `set()` des deux services :
  ```typescript
  if (scope === FlagScope.GLOBAL && scopeId) throw BadRequestException(...)
  if (scope !== FlagScope.GLOBAL && !scopeId) throw BadRequestException(...)
  ```

**P2 — findFirst(GLOBAL) sans scopeId: null**
- `findFirst({ key, scope: GLOBAL })` sans `scopeId: null` aurait pu retourner un enregistrement GLOBAL avec `scopeId≠null` (si la garde cross-champ était contournée).
- Fix : `where: { key, scope: FlagScope.GLOBAL, scopeId: null }` dans les deux services.

**P2 — FeatureFlagsService.remove() → Prisma P2025 non intercepté**
- `prisma.featureFlag.delete()` direct sans vérification préalable → `PrismaKnownRequestError P2025` non attrapée → HTTP 500.
- `AppSettingsService.remove()` avait le pattern correct (findUnique + NotFoundException). FeatureFlagsService en était dépourvu.
- Fix : miroir du pattern AppSettings.

**Tests après audit : 250 passants, 20 suites, 0 failure** (+5 tests d'audit)

### Risks and Safe Change Rules

- **Pas de contrôle de rôle en V1** : tout utilisateur JWT peut lire/écrire les flags et settings. Restreindre à SUPER_ADMIN/ORG_ADMIN en V2.
- **Pas de cache** : `resolve()` fait 1-3 requêtes DB par appel. Si appelé à haute fréquence, ajouter un cache mémoire (TTL 60s) ou Redis.
- **scopeId null** : dans Prisma, deux lignes avec `scopeId=null` et la même clé+scope n'entrent PAS en conflit de contrainte unique (PostgreSQL considère les nulls comme inégaux). Cela est intentionnel — il ne peut y avoir qu'un seul flag GLOBAL par clé (on utilise `findFirst` au lieu de `findUnique` pour GLOBAL).

### Debugging Notes

**Flag resolve() retourne toujours false :**
1. Vérifier que le flag existe : `GET /api/v1/feature-flags?scope=GLOBAL`
2. Vérifier que `enabled = true` sur le flag
3. Vérifier que `scopeId` correspond exactement à l'orgId ou eventId passé

**useFeatureFlag retourne toujours loading=false, enabled=false :**
1. Vérifier que `token` est bien passé dans les options
2. Vérifier la console réseau — l'endpoint requiert un JWT valide (401 si absent)

---

## [2026-06-02] Phase 10 — QA, Rush Tests, Déploiement

### What Was Built

Phase 10 livre la couche de validation sous charge et l'infrastructure de déploiement en production :
- **Rush tests** (BLOC 10.1) : validation que 50 / 100 commandes peuvent être créées et progressées sans perte.
- **Order-loss tests** (BLOC 10.2) : validation que les états terminaux sont protégés et que `findReadyByEvent` est cohérent après reconnexion WebSocket.
- **Sentry frontend** (BLOC 10.3) : `@sentry/nextjs` sur l'opérateur Next.js, init multi-runtime (browser / Node / Edge).
- **Logging JSON structuré** (BLOC 10.4) : `JsonLogger` sous-classe de `ConsoleLogger`, JSON one-line par ligne en production.
- **Docker Compose production** (BLOC 10.5) : Dockerfile multi-stage + `docker-compose.prod.yml` (PostgreSQL 16 + Redis 7 + backend, réseau interne).
- **Vercel config** (BLOC 10.6) : headers sécurité + tunnel Sentry dans `vercel.json`.
- **Deployment checklist** (BLOC 10.7) : `DEPLOYMENT_CHECKLIST.md` — 7 sections, 40+ items.

### Why It Was Built

- Les tests de charge sont requis avant la beta pour valider que le `SimulatorService` ne perd pas de commandes sous rush (50–100 ordres simultanés).
- Les tests d'intégrité valident le comportement des états terminaux (COMPLETED, CANCELLED) — aucune régression possible.
- Sentry est requis pour tracer les erreurs navigateur en production sans exposer le DSN via les logs.
- Le logging JSON est requis par Railway et les plateformes de log centralisées (Datadog, Papertrail).
- Docker Compose prod permet un déploiement self-hosted ou staging isolé.
- La checklist de déploiement évite les oublis critiques (secrets non réglés, DEMO_MODE activé accidentellement en prod).

### How It Works

#### BLOC 10.1 — Rush tests (rush.spec.ts)

Mock stateful en mémoire : un tableau `store: MockOrder[]` est mis à jour par les implémentations jest.fn() de Prisma :
- `order.create` → pousse dans `store`
- `order.findMany` → filtre `store` selon `where`
- `order.update` → modifie `store[].status` in-place
- `order.deleteMany` → filtre `store` pour enlever les correspondances

Invariant vérifié à chaque étape : `store.length === N` (aucune création ou suppression parasite).

Séquence de test "no loss" :
1. `simulateRush(eventId, 50)` → store = 50 ordres PAID
2. `progressOrders(eventId)` → chaque ordre avance d'un état via `NEXT_STATUS[current]`
3. Après 6 cycles (PAID→ACCEPTED→PREPARING→READY→PICKED_UP→COMPLETED) : store = 50 ordres COMPLETED

#### BLOC 10.2 — Order loss tests (order-loss.spec.ts)

Utilise la vraie `OrderStateMachineService` (logique pure, aucune dépendance) avec les mocks Prisma + RealtimeService + SlotsService.

Test "terminal state" :
- `transition('o-completed', ACCEPTED, ...)` → `stateMachine.assertTransition(COMPLETED, ACCEPTED)` → `ALLOWED_TRANSITIONS[COMPLETED] = []` → `BadRequestException`

Test "reconnect" :
- `findReadyByEvent(eventId)` appelle `prisma.order.findMany({ where: { eventId, status: READY }, select: {...} })`
- Le mock retourne uniquement les ordres READY filtrés depuis `orderStore`
- Projection vérifiée : `userId`, `totalCents`, `items` absents du résultat

#### BLOC 10.3 — Sentry frontend

Flux d'initialisation :
1. `next.config.ts` wrappé avec `withSentryConfig()` → injecte `sentry.client.config.ts` dans le bundle navigateur
2. `instrumentation.ts` chargé par Next.js 15 au démarrage du runtime :
   - `NEXT_RUNTIME === 'nodejs'` → importe `sentry.server.config.ts`
   - `NEXT_RUNTIME === 'edge'` → importe `sentry.edge.config.ts`
3. Chaque config : `enabled: Boolean(process.env.DSN)` → no-op si DSN absent

Variables d'env :
- `NEXT_PUBLIC_SENTRY_DSN_OPERATOR` — DSN public (navigateur)
- `SENTRY_DSN_OPERATOR` — DSN serveur (non exposé au client)
- `SENTRY_AUTH_TOKEN` — upload source maps (CI/Vercel uniquement)

#### BLOC 10.4 — JsonLogger

```typescript
// backend/src/logger/json-logger.ts
class JsonLogger extends ConsoleLogger {
  private isProduction = process.env.NODE_ENV === 'production';
  // En production : process.stdout.write(JSON.stringify(entry) + '\n')
  // Sinon : super.log() (format NestJS coloré)
}
```

Utilisé dans `main.ts` :
```typescript
const appLogger = new JsonLogger('Bootstrap');
const app = await NestFactory.create(AppModule, { logger: appLogger });
```

Format JSON ligne :
```json
{"level":"log","timestamp":"2026-06-02T14:00:00.000Z","context":"Bootstrap","message":"Server running on port 3000"}
```

#### BLOC 10.5 — Docker Compose production

```
docker compose -f docker-compose.prod.yml up -d
```

Réseau :
- `backend` (internal: true) : postgres + redis + service backend, inaccessible depuis l'extérieur
- `public` (bridge) : expose uniquement le backend sur `${BACKEND_PORT:-3000}:3000`

Variables obligatoires (fail-loud si absentes) :
- `POSTGRES_PASSWORD` — `${POSTGRES_PASSWORD:?...}` → Docker Compose refuse de démarrer si absent
- `REDIS_PASSWORD` — idem

Dockerfile multi-stage :
- Stage `deps` : `pnpm install --frozen-lockfile` (tous deps)
- Stage `builder` : `pnpm db:generate && pnpm build`
- Stage `runner` : `pnpm install --prod` + copie des artefacts uniquement

### Code References

- `backend/src/modules/simulator/rush.spec.ts` — tests de charge 50/100 ordres, invariant de count
- `backend/src/modules/orders/order-loss.spec.ts` — protection états terminaux, reconnect, projection
- `apps/operator/sentry.client.config.ts` — init Sentry navigateur (DSN, replays, beforeSend)
- `apps/operator/sentry.server.config.ts` — init Sentry Node.js
- `apps/operator/sentry.edge.config.ts` — init Sentry Edge
- `apps/operator/instrumentation.ts` — hook Next.js 15 (charge le bon config selon NEXT_RUNTIME)
- `apps/operator/next.config.ts` — withSentryConfig (tunnelRoute, hideSourceMaps)
- `backend/src/logger/json-logger.ts` — JsonLogger : JSON en prod, couleurs en dev
- `backend/src/main.ts:12` — `new JsonLogger('Bootstrap')` comme logger global NestJS
- `backend/Dockerfile` — multi-stage build (deps → builder → runner)
- `docker-compose.prod.yml` — stack production complète
- `apps/operator/vercel.json` — headers sécurité + rewrite Sentry tunnel
- `DEPLOYMENT_CHECKLIST.md` — 40+ items pré-déploiement

### Data Flow

**Rush load path :**
```
POST /internal/simulator/rush?count=100
  → SimulatorService.simulateRush(eventId, 100)
  → boucle 100× : nextDemoSeq() + order.create()
  → [store] 100 ordres PAID
POST /internal/simulator/progress
  → SimulatorService.progressOrders(eventId)
  → order.findMany(DEMO-, status not COMPLETED/CANCELLED)
  → pour chaque ordre : $transaction([order.update(nextStatus), orderAuditTrail.create()])
  → [store] 100 ordres ACCEPTED
```

**Log JSON path (production) :**
```
NestJS appel logger.log('msg', 'Context')
  → JsonLogger.log()
  → isProduction=true → emit('log', msg, params)
  → shouldLog('log') → true
  → JSON.stringify({level:'log', timestamp, context, message})
  → process.stdout.write(line + '\n')
  → Railway/Docker capture stdout → log aggregator
```

**Sentry error path (operator app) :**
```
Browser JS error
  → Sentry SDK intercepte (auto-instrumentation Next.js)
  → beforeSend() filtre les faux positifs
  → tunnelRoute: '/monitoring' → requête via /monitoring/* (pas bloquée par ad-blockers)
  → Sentry.io dashboard
```

### Dependencies

- `@sentry/nextjs ^9.0.0` — ajouté à `apps/operator/package.json`
- `node:22-alpine` — image Docker base
- `postgres:16-alpine` — PostgreSQL prod
- `redis:7-alpine` — Redis prod
- Aucune dépendance backend nouvelle (JsonLogger utilise uniquement `@nestjs/common`)

### Tests and Verification

**rush.spec.ts — 18 tests :**
- Suite "50-order rush" : 4 tests (created=50, prefix DEMO-, status PAID, IDs uniques)
- Suite "100-order rush" : 2 tests (created=100, numéros uniques)
- Suite "progressOrders — no loss" : 3 tests (50 PAID→ACCEPTED, 50 orders → 6 cycles → 50 COMPLETED, count invariant)
- Suite "combined rush+failures+progress" : 2 tests (total invariant, clearEvent)
- Suite "getStats consistency" : 2 tests (sum=store.length, split après failures)

**order-loss.spec.ts — 14 tests :**
- Suite "terminal state protection" : 3 tests (COMPLETED→any, CANCELLED→any, COMPLETED→CANCELLED)
- Suite "findReadyByEvent reconnect" : 3 tests (5 orders→3 READY, post-transition, empty)
- Suite "count conservation" : 3 tests (transition invariant, 25 rapides, séquence lifecycle)
- Suite "minimal projection" : 1 test (pas de PII)

**Total backend Phase 10 : 273 tests passants, 22 suites, 0 failure**

### Risks and Safe Change Rules

- **DEMO_MODE en production** : `main.ts` fait `process.exit(1)` si `DEMO_MODE=true && NODE_ENV=production`. Ne jamais contourner ce guard. Docker Compose prod force `DEMO_MODE=false`.
- **JsonLogger synchrone** : chaque appel log fait un `process.stdout.write`. Pour un volume > 10k logs/s, envisager un stream buffèrisé.
- **Sentry replays** : `replaysSessionSampleRate: 0.05` en prod capture 5% des sessions. Implique des données utilisateur dans Sentry. Désactiver si contrainte RGPD.
- **POSTGRES_PASSWORD et REDIS_PASSWORD** : Docker Compose échoue au démarrage si absents (`:?` syntax). Ne jamais les mettre dans docker-compose.prod.yml directement.
- **Source maps Sentry** : uploadés seulement si `SENTRY_AUTH_TOKEN` présent. Sans token, les stack traces Sentry ne sont pas lisibles.

### Debugging Notes

**rush.spec.ts échoue :**
- Vérifier que `prisma.$queryRaw` retourne `[{ nextval: BigInt(n) }]` — sans cela `nextDemoSeq()` retourne `BigInt(0)` et tous les ordres ont le même publicOrderNumber → conflit unique.
- Si `store.length !== N` après un cycle : vérifier que `order.findMany` mock filtre bien sur `eventId` ET `publicOrderNumber.startsWith('DEMO-')`.

**order-loss.spec.ts : "Nest can't resolve RealtimeService" :**
- Utiliser le token de classe, pas une string : `{ provide: RealtimeService, useValue: {...} }` (non `{ provide: 'RealtimeService', ... }`).

**JsonLogger ne sort pas de JSON en prod :**
- Vérifier `NODE_ENV=production` dans les variables d'environnement.
- `LOG_LEVEL` doit être `log` ou plus bas pour que les messages `log()` soient émis.

**Sentry ne reçoit pas d'erreurs :**
1. Vérifier que `NEXT_PUBLIC_SENTRY_DSN_OPERATOR` est défini (browser) et `SENTRY_DSN_OPERATOR` (server).
2. Vérifier que le tunnel `/monitoring` est bien configuré dans `vercel.json` (rewrite) et dans `next.config.ts` (`tunnelRoute`).
3. Tester avec `Sentry.captureException(new Error('test'))` dans un composant.

---

## [2026-06-02] Audit Phase 11 & 12 — P1 Security Fix + P2 Branding Fix

### What Was Built

A post-implementation audit of Phase 11 (Admin Panel Next.js 15) and Phase 12 (Admin V1 complet, blocs 12.1–12.9).
Two code fixes were applied and a P3 UX improvement.

### Audit Findings Summary

| Priority | Area | Description | Status |
|---|---|---|---|
| P1 | Security | Dashboard `supplierId` query param not enforced — operator could bypass supplier filter | FIXED |
| P2 | Branding DTO | `@IsUrl()` rejected empty string, making it impossible to clear a logo once set | FIXED |
| P3 | Admin Dashboard | Quick-nav cards missing Équipe + Lieux sections added in Phase 12 | FIXED |
| P2 | Team management | No PATCH endpoint to change a member's role or supplier assignment (remove+re-invite required) | Backlog |
| P3 | Operator app | `window.location.href` used instead of `router.push()` — causes full page reload | Backlog |

### Fix 1 — Dashboard Supplier Enforcement (P1 Security)

**File:** `backend/src/modules/orders/orders.controller.ts` — `findDashboard()`

**Before:** Only checked org membership (`assertOperatorAccess`). A malicious operator could remove `?supplierId=` from the URL to see ALL suppliers' orders.

**After:** The handler now fetches `membership.supplierId` from DB. If the membership has a supplierId, it is **always applied** (the query param is ignored). Operators without a pin can still use the query param for convenience filtering.

```typescript
const effectiveSupplierId: string | undefined =
  membership.supplierId ?? supplierId ?? undefined;
```

**Why this matters:** Phase 12.9 intended supplier-level isolation. The UI enforced this via localStorage, but the API endpoint did not — any operator could hit the API directly without the filter.

### Fix 2 — Branding DTO: Clear logoUrl / primaryColor (P2)

**Files:**
- `backend/src/modules/organizations/dto/update-org-branding.dto.ts`
- `backend/src/modules/events/dto/update-event.dto.ts`

**Before:** `@IsUrl()` rejects empty strings. Sending `logoUrl: ''` to clear a logo returned a 400 validation error.

**After:** Added `@Transform(({ value }) => (value === '' ? null : value))` before `@IsUrl()`. Empty string is converted to `null`, which `@IsOptional()` then accepts (it skips all validators for null/undefined). The DB field is set to NULL. Field types updated to `string | null`.

### Code References

- `backend/src/modules/orders/orders.controller.ts:99` — `findDashboard()` — reads membership.supplierId, applies effectiveSupplierId
- `backend/src/modules/organizations/dto/update-org-branding.dto.ts` — Transform decorator on all 3 branding fields
- `backend/src/modules/events/dto/update-event.dto.ts` — same Transform pattern
- `apps/admin/src/app/(admin)/dashboard/page.tsx` — CARDS array now includes Équipe + Lieux

### Tests and Verification

273/273 backend tests pass after fixes. TypeScript: 0 errors (`npx tsc --noEmit`).

### Risks and Safe Change Rules

- The `effectiveSupplierId` logic: if `membership.supplierId` is **null** (no pin), the query param is used as-is. Only a non-null membership supplierId overrides. Never change this precedence order.
- The `@Transform` runs before `@IsUrl` — this depends on class-transformer's decorator execution order. Do not reorder them.

---

## [2026-06-02] Phase 12 — Blocs 12.7 · 12.8 · 12.9 — Admin Panel complet

### What Was Built

Three blocs completing Phase 12 so the Super Admin can run the full demo flow without touching code.

**BLOC 12.7 — Operator invitation & team management**
- Schema: `OrganizationMember.supplierId` — optional FK to Supplier, set when `orgRole = OPERATOR`
- `OrganizationsService.inviteByEmail()` — lookup by email; clear NotFoundException if email not registered
- `OrganizationsService.getMembers()` — returns members enriched with `user.email/displayName` and `supplier.name`
- `OrganizationsService.removeMember()` — self-removal guard
- Admin panel `/team` page — full CRUD: member table with supplier badge, invite form (email + role + supplier picker)
- `UsersService.findByIdWithMemberships()` — now includes `supplier` in each membership → powers BLOC 12.9

**BLOC 12.8 — Branding**
- Schema: `Organization` + `Event` each get `logoUrl`, `primaryColor`, `description`
- `PATCH /organizations/:id/branding` — isolated endpoint for org branding
- `PATCH /organizations/:orgId/events/:id` — extended to accept branding fields
- Admin panel: org detail and event detail pages each have a Branding section (logo preview, native color picker + hex input, description textarea)

**BLOC 12.9 — Filtered operator dashboard**
- `GET /orders/event/:id/dashboard?supplierId=uuid` — optional supplierId param filters orders at DB level
- Operator app: after login, calls `/auth/me/memberships`, reads `memberships[0].supplierId`, stores to localStorage
- `useDashboard({ supplierId })` passes filter through to `fetchDashboard()`
- Dashboard and EventSelector both show a "🏪 Buvette Nord" badge when the operator has a supplier assignment

### Why It Was Built

The Phase 12 admin panel was ~40% complete. Super Admin could create orgs/events/suppliers but could not:
1. Invite operators by email and assign them to a specific supplier
2. Set branding (logo, colour, description) on orgs or events
3. Give operators a filtered view showing only their supplier's orders

These three blocs bring the admin to full self-service for the demo flow.

### How It Works

**Invite flow:**
1. Admin opens `/team`, types an email address, picks role=OPERATOR, picks supplier "Buvette Nord"
2. `POST /organizations/:id/invite` → `inviteByEmail()` → finds user by email → creates `OrganizationMember { orgRole: OPERATOR, supplierId: <buvetteNordId> }`
3. Member appears in the table with the supplier badge

**Branding flow:**
1. Admin opens `/organizations/:id`, fills logo URL + hex color + description
2. `PATCH /organizations/:id/branding` → `updateBranding()` → updates Organization row
3. Same for events via `PATCH /organizations/:orgId/events/:id`

**Filtered dashboard flow:**
1. Operator logs in to `apps/operator/`
2. `fetchMeWithMemberships()` returns `memberships[0].supplierId = "buvette-nord-id"`
3. localStorage stores `operator_supplier_id = "buvette-nord-id"`
4. `useDashboard({ supplierId: "buvette-nord-id" })` → `fetchDashboard(eventId, token, supplierId)` → `GET /orders/event/:id/dashboard?supplierId=buvette-nord-id`
5. Backend: `prisma.order.findMany({ where: { eventId, supplierId } })` → only Buvette Nord orders

### Code References

- `backend/prisma/schema.prisma` — `OrganizationMember.supplierId` field + `Supplier.assignedOperators` back-ref
- `backend/src/modules/organizations/organizations.service.ts` — `inviteByEmail()`, `getMembers()`, `removeMember()`, `updateBranding()`
- `backend/src/modules/organizations/organizations.controller.ts` — `GET /:id/members`, `POST /:id/invite`, `DELETE /:id/members/:memberId`, `PATCH /:id/branding`
- `backend/src/modules/orders/orders.service.ts` — `findDashboardByEvent(eventId, supplierId?)`
- `backend/src/modules/orders/orders.controller.ts` — `?supplierId` query param
- `apps/admin/src/app/(admin)/team/page.tsx` — team management UI
- `apps/operator/src/lib/api/orders-client.ts` — `fetchMeWithMemberships()`, `fetchDashboard(supplierId?)`
- `apps/operator/src/hooks/useDashboard.ts` — `supplierId` option
- `apps/operator/src/app/page.tsx` — supplier badge in EventSelector
- `apps/operator/src/app/dashboard/[eventId]/page.tsx` — supplier badge in header

### Data Flow

```
Admin invites operator by email
  → POST /organizations/:id/invite { email, role: OPERATOR, supplierId }
  → OrganizationMember { supplierId: "buvette-nord-id" }

Operator logs in
  → GET /auth/me/memberships
  → memberships[0].supplierId = "buvette-nord-id"
  → localStorage: operator_supplier_id = "buvette-nord-id"

Operator opens dashboard
  → GET /orders/event/:id/dashboard?supplierId=buvette-nord-id
  → OrdersService: WHERE supplierId = "buvette-nord-id"
  → Only Buvette Nord orders shown
```

### Dependencies

- Prisma 6 — schema migration, client regeneration required after schema change
- `class-validator` — `@IsEmail`, `@IsUrl`, `@Matches` on new DTOs
- No new npm packages

### Tests and Verification

- 273/273 backend tests passing
- 0 TypeScript errors across backend, admin, operator
- 0 ESLint warnings

### Risks and Safe Change Rules

- `OrganizationMember.supplierId` is nullable — only OPERATOR members need it; ORG_ADMIN/MANAGER leave it null
- If the supplier is deleted, `onDelete: SetNull` nullifies the assignment — operator will see all orders until reassigned
- `fetchMeWithMemberships` only reads `memberships[0]` — if an operator is in multiple orgs, only the first is used in V1

### Debugging Notes

```bash
# Check a member's supplier assignment
SELECT id, user_id, org_role, supplier_id FROM organization_members WHERE organization_id = '<orgId>';

# Verify filtered dashboard
curl -H "Authorization: Bearer <token>" \
  http://localhost:3000/api/v1/orders/event/<eventId>/dashboard?supplierId=<supplierId>
```

---

## [2026-06-02] Phase 13 — Mobile V1 — Parcours Client Complet

### What Was Built

Application mobile React Native : 9 screens, 2 stores Zustand, 1 API client dédié, navigation avec deep links. Backend : 3 endpoints publics (no auth) + endpoint demo-checkout (DemoGuard).

**Parcours complet** : QR Scan → Event Home → Catalogue → Panier → Créneau → Checkout Demo → Confirmation → Suivi temps réel.

### Why It Was Built

L'objectif Axe 1 est de pouvoir commander dans un faux événement depuis son téléphone en scannant un QR code. Phase 13 implémente ce parcours de A à Z.

### How It Works

1. L'admin génère un QR code `breakeat://event/<uuid>` dans le panel (Phase 12).
2. L'utilisateur scanne le QR avec l'app mobile → deep link → `EventHomeScreen`.
3. L'app charge l'événement via `/api/v1/public/events/:id` (pas d'auth).
4. L'utilisateur choisit un stand → `SupplierCatalogScreen` → charge les produits via `/public/events/:id/suppliers/:supplierId/products`.
5. L'utilisateur ajoute des articles au panier (state local Zustand).
6. L'utilisateur sélectionne un créneau via `/public/events/:id/slots`.
7. L'utilisateur va en checkout → l'app crée un panier backend, ajoute les articles, appelle `POST /carts/:id/demo-checkout`.
8. Le backend crée un Order avec status PAID sans Stripe (DemoGuard bloque en prod).
9. L'app navigue vers `OrderTrackingScreen` qui poll `GET /orders/:id` toutes les 5s.
10. L'opérateur accepte la commande → l'app voit le statut changer.

### Code References

Backend:
- `backend/src/modules/events/public-events.controller.ts` — 3 routes publiques sans auth
- `backend/src/modules/cart/cart.service.ts:demoCheckout()` — crée Order PAID sans Stripe, nécessite au moins 1 pickup point dans l'event
- `backend/src/modules/cart/cart.controller.ts:POST /carts/:id/demo-checkout` — DemoGuard + JwtAuthGuard

Mobile:
- `apps/mobile/src/store/auth.store.ts` — token JWT + rehydrate depuis AsyncStorage
- `apps/mobile/src/store/cart.store.ts` — state local du panier (items, slot, totals)
- `apps/mobile/src/lib/api/mobile-api.ts` — injection Bearer token auto depuis auth.store.getState()
- `apps/mobile/src/navigation/root-navigator.tsx` — deep link `breakeat://event/:eventId` → EventHomeScreen
- `apps/mobile/src/screens/qr-scanner.screen.tsx` — VisionCamera v4 useCodeScanner, parse breakeat://
- `apps/mobile/src/screens/checkout.screen.tsx` — flux en 3 étapes : createCart → addItems × N → demoCheckout

### Data Flow

```
QR Code (breakeat://event/abc) 
  → deep link → EventHomeScreen(eventId=abc)
  → GET /public/events/abc → { event, suppliers }
  → SupplierCatalogScreen(supplierId)
  → GET /public/events/abc/suppliers/xyz/products → groups[]
  → CartStore.addItem() (local)
  → SlotSelectorScreen
  → GET /public/events/abc/slots → slots[]
  → CartStore.setSlot()
  → CheckoutScreen
  → POST /carts → { id: cartId }
  → POST /carts/:cartId/items × N
  → POST /carts/:cartId/demo-checkout → { orderId, publicOrderNumber, totalCents }
  → OrderConfirmationScreen → OrderTrackingScreen
  → GET /orders/:orderId (every 5s) → order.status
```

### Dependencies

- `react-native-vision-camera@^4.7.3` — scanner QR natif
- `@react-native-async-storage/async-storage@^3.1.1` — persistance token

### Setup natif requis (à faire après `pnpm install`)

```bash
# iOS (depuis un Mac, une seule fois)
cd apps/mobile/ios && pod install

# Backend (mode démo pour demo-checkout)
# DEMO_MODE=true dans le .env ou via variable d'env
```

### Debug Commands

```bash
# Tester les endpoints publics
curl http://localhost:3000/api/v1/public/events/<eventId>
curl http://localhost:3000/api/v1/public/events/<eventId>/suppliers/<supplierId>/products
curl http://localhost:3000/api/v1/public/events/<eventId>/slots

# Tester le demo checkout (DEMO_MODE=true requis)
# 1. Login → obtenir token
# 2. POST /carts → {eventId, supplierId} → cartId
# 3. POST /carts/:cartId/items → {productId, quantity}
# 4. POST /carts/:cartId/demo-checkout → {orderId}
# 5. GET /orders/:orderId
```

---

## [2026-06-02] Phase 12 — Admin Panel V1 Complet + Operator Home V2

### What Was Built

Complétion du panel d'administration pour permettre le parcours démo end-to-end complet : gestion des lieux, catégories, produits par fournisseur, points de retrait, créneaux horaires, QR codes événement. Wizard automatisé "Spartiates Hockey" en 1 clic. Refonte de l'accueil opérateur avec sélecteur d'événements dynamique.

### Why It Was Built

Phase 11 avait créé la structure du panel admin mais laissait des lacunes critiques pour l'autonomie complète : impossible de créer un lieu, des produits, des pickup points ou des créneaux depuis l'interface. Phase 12 comble ces lacunes pour permettre à un admin de configurer un événement de A à Z sans toucher directement à la DB.

### Key Files

| Fichier | Rôle |
|---------|------|
| `apps/admin/src/lib/api/admin-client.ts` | +12 fonctions : Venue, Category, Product, PickupPoint, Slot |
| `apps/admin/src/app/(admin)/venues/page.tsx` | CRUD lieux |
| `apps/admin/src/app/(admin)/suppliers/[id]/page.tsx` | Catégories + produits par fournisseur |
| `apps/admin/src/app/(admin)/events/[id]/page.tsx` | Venue info + Pickup Points + Slots + QR Code |
| `apps/admin/src/app/(admin)/demo-setup/page.tsx` | Wizard "Spartiates Hockey" 9 étapes |
| `apps/operator/src/app/page.tsx` | Login dark + sélecteur d'événements |

### Important: QR Code

Le QR code pointe vers `breakeat://event/[id]`. Ce deep link sera géré par le mobile app (Phase 13). Pour la génération, on utilise l'API publique `api.qrserver.com` sans installation supplémentaire.

### Important: Demo Wizard Flow

Le wizard `/demo-setup` crée dans l'ordre :
1. Venue "Patinoire des Spartiates"
2. Event "Match Spartiates Hockey" (DRAFT → ACTIVE à la fin)
3. Supplier "Buvette Nord"
4. Attach supplier to event
5. Categories "Boissons" + "Snacks"
6. Products: Coca 2.50€, Bière 4€, Eau 2€, Hot-Dog 5€, Nachos 4.50€
7. Pickup points: "Comptoir Nord" + "Comptoir Est"
8. Slots: 20:00-20:20, 20:20-20:40, 20:40-21:00 (capacity 30)
9. Activate event

### How to Test

```bash
# 1. Lancer l'admin
cd apps/admin && pnpm dev   # http://localhost:3001

# 2. Aller sur /demo-setup
# Cliquer "Créer la démo Spartiates Hockey"
# Observer les 9 étapes

# 3. Scanner le QR code affiché avec le mobile
# (Phase 13 à venir)

# 4. Lancer l'opérateur
cd apps/operator && pnpm dev   # http://localhost:3002
# Login → sélectionner "Match Spartiates Hockey"
# → Dashboard en temps réel
```

---

## [2026-06-02] Phase 11 — Admin Panel (Next.js 15)

### What Was Built

Panel d'administration complet pour Break Eat, accessible uniquement aux utilisateurs ayant un rôle d'admin dans une organisation. Construit avec Next.js 15 App Router (port 3001), il couvre : authentification JWT, gestion des organisations et de leurs membres, gestion des événements et de leurs fournisseurs, feature flags, paramètres application et simulateur de données de démo.

### Why It Was Built

Les phases 1 à 10 ont construit le backend et l'app opérateur. Il manquait un outil pour : configurer les organisations avant le démarrage, gérer les feature flags en runtime, surveiller l'état des commandes et injecter des données de test. L'admin panel remplit ce rôle sans toucher directement à la base de données.

### Architecture

#### App Next.js 15 (port 3001)

```
apps/admin/
├── next.config.ts                   — NEXT_PUBLIC_API_URL env block
├── src/
│   ├── lib/api/admin-client.ts      — client API centralisé (300 lignes)
│   └── app/
│       ├── page.tsx                 — redirect root (token → /dashboard sinon /login)
│       ├── login/page.tsx           — formulaire d'authentification
│       └── (admin)/                 — route group Next.js (layout partagé, path invisible)
│           ├── layout.tsx           — layout protégé + sidebar
│           ├── dashboard/page.tsx
│           ├── organizations/[id]/page.tsx
│           ├── events/page.tsx
│           ├── events/[id]/page.tsx
│           ├── feature-flags/page.tsx
│           ├── settings/page.tsx
│           └── simulator/page.tsx
```

#### Gestion de session (localStorage)

| Clé | Valeur | Durée de vie |
|-----|--------|--------------|
| `admin_token` | JWT Bearer | Jusqu'à logout |
| `admin_user` | JSON SafeUser | Jusqu'à logout |
| `admin_org_id` | UUID organisation | Jusqu'à logout |
| `admin_org_name` | string | Jusqu'à logout |

`clearSession()` vide les 4 clés. La fonction `req<T>()` détecte automatiquement un 401 et appelle `clearSession()` + `router.replace('/login')`.

#### Endpoint backend ajouté

```
GET /auth/me/memberships   (JwtAuthGuard)
```

Retourne l'utilisateur + ses `memberships` incluant le détail de chaque organisation (`id`, `name`, `slug`, `status`). Utilisé exclusivement par le login admin pour identifier l'org à gérer.

Implémentation :
- `UsersService.findByIdWithMemberships(id)` — Prisma include imbriqué
- `AuthService.meWithMemberships(userId)` — délègue
- `AuthController` — route `GET /me/memberships`

### Key Files

| Fichier | Rôle |
|---------|------|
| `apps/admin/src/lib/api/admin-client.ts` | Toutes les fonctions API, helpers localStorage, gestion 401 |
| `apps/admin/src/app/(admin)/layout.tsx` | Protection auth, sidebar, logout |
| `apps/admin/src/app/login/page.tsx` | Flow login : JWT → memberships → localStorage → redirect |
| `apps/admin/src/app/(admin)/simulator/page.tsx` | Interface simulateur (DEMO_MODE uniquement) |
| `backend/src/modules/users/users.service.ts` | `findByIdWithMemberships` |
| `backend/src/modules/auth/auth.controller.ts` | Route `GET /me/memberships` |

### Important Constraints

- **Route group `(admin)`** — le dossier `(admin)` n'ajoute pas de segment de path. Les routes restent `/dashboard`, `/events`, etc. Il sert uniquement à partager `layout.tsx`.
- **Relation Prisma** — `User.memberships` (PAS `orgMemberships`). `OrganizationMember.orgRole` (PAS `role`).
- **Simulateur** — route backend `/api/v1/internal/simulator/events/:id/...` (préfixe global `/api/v1` appliqué). Accessible seulement si `DEMO_MODE=true`.
- **Ports** — admin: 3001, operator: 3002, backend: 3000.

### How to Test / Debug

```bash
# Lancer l'admin en dev
cd apps/admin && pnpm dev   # http://localhost:3001

# Typecheck
cd apps/admin && pnpm typecheck

# Lint
cd apps/admin && pnpm lint

# Vérifier l'endpoint memberships (backend doit tourner)
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/v1/auth/me/memberships
```

---

## [2026-06-02] Audit Global — Phases 1→10

### What Was Built

Audit de cohérence complet de toutes les phases (1 à 10). L'objectif était une application parfaitement fonctionnelle avec zéro erreur TS, zéro erreur ESLint et 100% des tests verts.

### Why It Was Built

Après 10 phases d'implémentation accumulant chacune de la dette technique mineure (erreurs de type découvertes plus tard, imports inutilisés, noms de symboles incorrects), un audit global consolide la qualité avant la phase suivante.

### How It Works

L'audit a procédé en 3 passes :
1. **TypeScript** (`pnpm typecheck`) — 4 erreurs trouvées et corrigées
2. **ESLint** (`pnpm lint`) — 8 erreurs trouvées et corrigées
3. **Structure** — vérification manuelle de `app.module.ts` (20 modules), guards, migrations, config

### Code References

**Corrections TypeScript :**
- `backend/src/logger/json-logger.ts:132` — méthode `serializeMessage` (anciennement `formatMessage` : conflit avec `ConsoleLogger` public API)
- `backend/src/modules/flaix/flaix.controller.ts:73` — `userId_organizationId` (clé composée Prisma, ordre champs `@@unique([userId, organizationId])`)
- `backend/src/modules/orders/orders.controller.ts:227` — même clé composée
- `apps/operator/next.config.ts` — `sourcemaps: { deleteSourcemapsAfterUpload: true }` (@sentry/nextjs v9 : `hideSourceMaps` supprimé)

**Corrections ESLint :**
- `backend/src/modules/flaix/flaix.service.ts` — `_context`, `_userId` (paramètres stub non utilisés)
- `apps/operator/src/hooks/useDashboard.ts` — directive `eslint-disable react-hooks/exhaustive-deps` supprimée (plugin `eslint-plugin-react-hooks` absent)

**Améliorations config :**
- `backend/src/config/app.config.ts` — `appEnv` + `logLevel` enregistrés dans `registerAs('app', ...)` pour accès via `ConfigService`

### Data Flow

Pas de nouveau flux de données. L'audit corrige uniquement des erreurs statiques (compilation, lint) et améliore la cohérence du registre de config.

### Dependencies

Aucune dépendance ajoutée. Corrections purement internes.

### Tests and Verification

```bash
pnpm typecheck    # backend  → exit 0 — 0 erreur
pnpm typecheck    # operator → exit 0 — 0 erreur
pnpm lint         # backend  → exit 0 — 0 erreur
pnpm lint         # operator → exit 0 — 0 erreur
pnpm test         # backend  → 273/273 — 22 suites — 0 failure — 21.5s
```

### Risks and Safe Change Rules

**Clé composée Prisma :**
- `@@unique([fieldA, fieldB])` génère toujours `fieldA_fieldB` (ordre exact des champs, pas alphabétique)
- Tout `where: { fieldB_fieldA: ... }` sera une erreur TypeScript → toujours vérifier le schéma

**ConsoleLogger API NestJS :**
- `ConsoleLogger` a plusieurs méthodes publiques (`formatMessage`, `colorize`, etc.)
- Les sous-classes ne peuvent pas déclarer une méthode `private` avec le même nom qu'une méthode `public` parente
- Nommer les méthodes privées avec un préfixe distinct (ex: `serializeMessage`, `emitJson`)

**ESLint plugins manquants :**
- Un `eslint-disable-next-line plugin/rule` dans un fichier est une erreur ESLint si le plugin n'est pas configuré
- Toujours vérifier que le plugin est dans `eslint.config.mjs` avant d'utiliser ses règles en commentaire

### Debugging Notes

**Identifier toutes les erreurs d'un coup :**
```bash
cd backend && pnpm typecheck 2>&1 | grep "error TS"
cd backend && pnpm lint 2>&1 | grep "error"
```

**Vérifier une clé composée Prisma :**
```bash
# Dans schema.prisma, chercher @@unique pour l'entité concernée
grep -A2 "@@unique" backend/prisma/schema.prisma
# L'ordre des champs dans l'array → ordre dans le nom de la clé
```

---

## [2026-06-03] Refonte design — Package @break-eat/brand (white-label)

### What Was Built

Un **package partagé** `@break-eat/brand` qui centralise tous les tokens de design (couleurs, ombres, police) et le composant logo, consommé par les surfaces web (admin + operator). Toutes les surfaces ont été rebrandées vers l'identité Break Eat : fond blanc, orange `#FC4002`, police Fredoka, wordmark « BREAKEAT » (PNG) et logo « B éclair ». Objectif : **une seule source de vérité** pour le design, réutilisable et configurable (white-label).

### Why It Was Built This Way

- **Un package, pas une copie par app** : avant la refonte, chaque app dupliquait ses couleurs en dur (palette bleu/gris générique Tailwind). Pour un produit white-label multi-tenant, la palette de marque doit être unique et importable. Un workspace package `@break-eat/brand` garantit qu'un changement de token se propage partout.
- **Inline styles + objet `BRAND`** : le projet utilise des styles inline (pas de Tailwind sur ces écrans). Exposer un objet typé `BRAND` (avec `type Brand = typeof BRAND`) donne l'autocomplétion + la sécurité de type sans build CSS.
- **Shims de re-export** : les pages admin importaient déjà `@/lib/brand` et `@/components/brand/BreakEatLogo`. Plutôt que réécrire tous les imports, ces deux chemins re-exportent simplement le package → migration sans rupture.
- **`transpilePackages`** : Next.js 15 doit transpiler un package workspace TS non pré-buildé → déclaré dans `next.config.ts` des deux apps.

### Where The Code Lives

```
packages/brand/package.json          — @break-eat/brand (workspace:*)
packages/brand/src/brand.ts          — objet BRAND + type Brand (SOURCE DE VÉRITÉ)
packages/brand/src/BreakEatLogo.tsx  — logo (lockup complet login / mark seul dashboard)
packages/brand/src/index.ts          — barrel export
apps/admin/src/lib/brand.ts                       — shim re-export
apps/admin/src/components/brand/BreakEatLogo.tsx  — shim re-export
apps/admin/next.config.ts / apps/operator/next.config.ts — transpilePackages
```

**Tokens (`packages/brand/src/brand.ts`) :**
```
orange #FC4002 · orangeDark #DA3702 · orangeSoft #FDB9A3 · orangeTint rgba(252,64,2,0.08)
ink #1c1917 · inkSoft #44403c · grey #a8a29e · border #ece3dd
bg #ffffff · bgSubtle #faf7f5
shadowSoft 0 12px 44px rgba(252,64,2,0.10) · shadowButton 0 8px 20px rgba(252,64,2,0.28)
font var(--font-fredoka), system-ui, -apple-system, sans-serif
```

### How Each Block Works

**10 pages internes admin** rebrandées via une convention de mapping stricte (séparer le *chrome* de marque de la *sémantique fonctionnelle*) :

| Rôle | Ancien | Nouveau |
|------|--------|---------|
| Primaire / lien actif | `#2563eb` `#3b82f6` | `BRAND.orange` (hover `orangeDark`) |
| CTA création « + Nouveau… » | sombre | `orange` + handlers hover |
| Navigation sombre (raccourcis dashboard/simulateur) | `#111827` `#1f2937` | `BRAND.ink` |
| Titres | `#111827` | `ink` |
| Labels / corps | `#374151` `#1f2937` | `inkSoft` |
| Texte atténué | `#6b7280` `#9ca3af` | `grey` |
| Bordures | `#d1d5db` `#e5e7eb` | `border` |
| Fonds clairs / lignes | `#f9fafb` `#f3f4f6` | `bgSubtle` |
| Cartes | `#fff` | `bg` **+ `1px solid border`** |
| color-picker white-label (org + event) | default `#2563eb` | default `BRAND.orange` |

Sur chaque CTA orange : `onMouseEnter`/`onMouseLeave` bascule `orange ↔ orangeDark` + `transition: 'background 0.15s ease'` (gardé inactif quand le bouton est `disabled`). `fontFamily: BRAND.font` sur le conteneur de page ; `fontFamily: 'inherit'` sur inputs/selects/buttons/textarea.

### What Must NOT Be Changed Casually

**Les couleurs sémantiques NE sont PAS de la palette de marque** — ne pas les passer en orange :
- Erreur rouge (`#fee2e2`/`#fca5a5`/`#dc2626`/`#991b1b`), succès vert, warning ambre, money `#059669`
- Badges catégoriels rôle/scope (ORG_ADMIN ambre, MANAGER violet, MARKETING vert ; scope GLOBAL indigo / ORGANIZATION vert / EVENT jaune)
- **Légende `STATUS_COLOR` du cycle de vie commande** (PAID `#3b82f6`, ACCEPTED `#8b5cf6`, PREPARING `#f59e0b`, READY `#10b981`, PICKED_UP `#06b6d4`, COMPLETED `#6b7280`, RECOVERED `#f97316`, CANCELLED `#ef4444`) — **partagée avec les écrans opérateur**, c'est un code couleur fonctionnel, pas du branding.
- `#7c3aed` rush simulateur.

Ces couleurs subsistent volontairement après le grep de contrôle.

### How To Test / Debug

```bash
# Typecheck admin (doit être vert)
pnpm --filter @break-eat/admin typecheck      # exit 0

# Aucune couleur de chrome bleu/gris ne doit subsister dans les pages admin
#   (sauf les couleurs lifecycle sémantiques du simulateur, attendues)
grep -rnE "#2563eb|#3b82f6|#111827|#1f2937" apps/admin/src/app/\(admin\)
```

## [2026-06-03] Phase 14 — Groupes, accès privé aux événements & Back Office (SUPER_ADMIN)

### What Was Built

Trois blocs livrés ensemble :

1. **Modèle Groupes + accès privé évènement** (Prisma). Nouvelle entité `Group` rattachée à une organisation (`organizationId` FK), table de jointure `GroupMember` (membre = `userId`, avec `source` MANUAL ou DOMAIN), table de jointure `EventGroup` (PK composite `[eventId, groupId]`), enum `EventVisibility` (PUBLIC/PRIVATE) ajouté sur `Event`, enum `GroupMemberSource`.
2. **Backend Groupes & enforcement** : module `GroupsService` (CRUD groupes, membres manuels par email, auto-rattachement par domaine email, et **garde d'accès** `canAccessEvent`), plus extension de `EventsService.update()` pour piloter `visibility` + remplacer atomiquement l'ensemble des groupes liés à un évènement.
3. **Back Office V1 (SUPER_ADMIN)** : module `BackofficeService` exposant les **KPIs globaux** de l'app (CA TTC + CA HT, nombre de commandes, panier moyen HT/TTC, comptes, organisations) et la gestion des organisations ; app Next.js `apps/backoffice` (port 3003) avec overview KPIs, liste/détail organisations et écran groupes. Front admin : pages `/groups` + `/groups/[id]` (dashboard CLUB) et carte « 🔒 Accès & visibilité » sur la fiche évènement.

### Why It Was Built

- **Accès privé** : certaines organisations veulent réserver un évènement à une population précise (membres d'un club, salariés d'une entreprise via leur domaine email). Le besoin immédiat (« Usage #1 ») est le **gating d'accès au niveau évènement** ; l'usage #2 (codes promo ciblés par groupe) est conçu dans le modèle mais **pas encore construit**.
- **Auto-rattachement par domaine** : éviter la gestion manuelle membre par membre quand la cible est « tous les @entreprise.com ».
- **Back Office** : l'opérateur de la plateforme (SUPER_ADMIN) a besoin d'une vue de pilotage transverse à toutes les organisations (CA consolidé, volumétrie commandes, panier moyen) et d'un point unique pour créer/superviser les organisations et les groupes — séparé des dashboards tenant (CLUB / OPÉRATEUR).

### How It Works

**Visibilité & gating (runtime) :**
1. Un évènement porte `visibility` (défaut PUBLIC). En PUBLIC il est servi à tous ; en PRIVATE l'accès est filtré par appartenance à au moins un des groupes liés via `EventGroup`.
2. La lecture publique d'un évènement passe par `PublicEventsController`, qui appelle `GroupsService.canAccessEvent(eventId, userId|null)`. Si l'évènement est PRIVATE et que le visiteur (anonyme ⇒ `userId = null`) n'est membre d'aucun groupe lié, la garde renvoie `false` ⇒ le contrôleur lève un **404** (on ne divulgue pas l'existence d'un évènement privé).
3. Côté admin (CLUB), la carte « Accès & visibilité » bascule PUBLIC/PRIVATE et, en PRIVATE, coche les groupes autorisés. La sauvegarde envoie `{ visibility, groupIds }` à `PATCH events/:id`.

**Remplacement atomique de l'ensemble des groupes (`EventsService.update`) :**
1. Si `groupIds` est fourni et non vide, on vérifie d'abord que **tous** les groupes appartiennent à l'organisation (`group.count` filtré par `organizationId`). Si le compte ne correspond pas ⇒ `BadRequestException` (400) **avant toute écriture** (anti cross-tenant).
2. Si `groupIds` est défini, l'update évènement + `eventGroup.deleteMany({ eventId })` + `eventGroup.createMany(... skipDuplicates)` sont exécutés dans un seul `$transaction` (remplacement de l'ensemble, pas de delta).
3. En sauvegarde PUBLIC, le front envoie `groupIds: []` pour purger les liaisons (pas de restriction « zombie » si l'évènement est re-privatisé plus tard).

**Auto-rattachement par domaine (`applyDomainMembershipsForUser`) :** à la connexion/onboarding d'un utilisateur, on cherche les groupes dont `emailDomain` matche le domaine de l'email et on crée les `GroupMember` manquants avec `source = DOMAIN`. Les membres ajoutés à la main portent `source = MANUAL`. Le front distingue les deux par un badge (Manuel / Domaine) et n'autorise le retrait manuel que de façon cohérente.

**KPIs globaux (`BackofficeService.getGlobalKpis`) :** `Order.totalCents` est **TTC**. Le CA HT est dérivé : `caHtCents = round(caTtcCents / (1 + vatRate))` avec `vatRate = app.reporting.vatRate` (défaut **0.10** — resto sur place). Panier moyen calculé séparément HT et TTC (`round(ca / ordersCount)`, 0 si aucune commande). Le payload `revenue` renvoie `{ caTtcCents, caHtCents, vatRate }`.

### Code References

- `backend/prisma/schema.prisma:267` — `model Event` (+ champ `visibility EventVisibility`).
- `backend/prisma/schema.prisma:765` — `enum EventVisibility { PUBLIC PRIVATE }`.
- `backend/prisma/schema.prisma:777` / `:799` / `:816` — `model Group` / `model GroupMember` / `model EventGroup` (PK composite `[eventId, groupId]`).
- `backend/prisma/schema.prisma:756` — `enum GroupMemberSource { MANUAL DOMAIN }`.
- `backend/prisma/migrations/20260603_phase14_groups_event_visibility/` — migration (appliquée via `migrate deploy`, non destructif).
- `backend/src/modules/events/events.service.ts:106` — `update()` : garde d'appartenance org (400) + remplacement transactionnel des `EventGroup`.
- `backend/src/modules/events/events.service.ts:87` — `findOne()` : include `groups: { select: { groupId: true } }` pour préremplir la carte d'accès.
- `backend/src/modules/groups/groups.service.ts:249` — `canAccessEvent(eventId, userId)` : décision d'accès PUBLIC/PRIVATE.
- `backend/src/modules/groups/groups.service.ts:197` — `applyDomainMembershipsForUser(userId, email)` : auto-rattachement par domaine.
- `backend/src/modules/events/public-events.controller.ts:46` — point d'enforcement (404 si non-membre).
- `backend/src/modules/events/dto/update-event.dto.ts` — `visibility?` (`@IsEnum`) + `groupIds?` (`@IsArray @IsUUID('all', { each: true })`).
- `backend/src/modules/backoffice/backoffice.service.ts:69` — `getGlobalKpis()` ; `:82` calcul `caHtCents` ; `:88` shape `revenue` ; `:228` `toHtCents = round(ttc / (1 + vatRate))`.
- `apps/admin/src/lib/api/admin-client.ts` — types `EventVisibility`, `Group`, `GroupMember`, `GroupMemberSource` + 8 fonctions `apiGetGroups`/`apiCreateGroup`/… et extension `apiUpdateEvent`.
- `apps/admin/src/app/(admin)/groups/page.tsx` / `groups/[id]/page.tsx` — liste/création + détail (édition méta, membres, zone de danger).
- `apps/admin/src/app/(admin)/events/[id]/page.tsx` — carte « 🔒 Accès & visibilité » (radio PUBLIC/PRIVATE + cases groupes + `handleSaveAccess`).
- `apps/backoffice/` — app Next.js port 3003 : `(backoffice)/overview` (KPIs), `organizations` + `organizations/[id]`, `groups`.

### Data Flow

- **Admin → backend** : la fiche évènement envoie `PATCH /api/v1/organizations/:orgId/events/:eventId` avec `{ visibility, groupIds }`. Le service valide l'appartenance org puis applique le remplacement transactionnel ; `findOne` renvoie `groups: [{ groupId }]` pour réhydrater l'UI.
- **Visiteur → évènement** : `GET` évènement public ⇒ `PublicEventsController` ⇒ `canAccessEvent` ⇒ 200 (autorisé) ou 404 (privé + non-membre / anonyme).
- **Connexion utilisateur** ⇒ `applyDomainMembershipsForUser` crée les `GroupMember` source=DOMAIN ⇒ ces appartenances entrent ensuite dans la décision `canAccessEvent`.
- **Back Office** : `GET /api/v1/backoffice/kpis` ⇒ agrégation Prisma (somme `Order.totalCents`, counts) ⇒ dérivation HT ⇒ JSON `{ revenue, ordersCount, averageBasket, accountsCount, organizationsCount }` consommé par l'overview.

### Dependencies

- Internes : `PrismaService`, `EventsModule`, `GroupsModule`, `BackofficeModule`, gardes `JwtAuthGuard`/`RolesGuard` + `@Roles(GlobalRole.SUPER_ADMIN)` sur `/backoffice/*`, helper `requireOrgAccess` pour les routes groupes tenant, `ConfigService` (`app.reporting.vatRate`).
- Externes : Prisma 6.19.3 (`$transaction`, `createMany skipDuplicates`), `class-validator` (`@IsEnum`/`@IsArray`/`@IsUUID`), Next.js 15 (admin + backoffice), `@break-eat/brand`.

### Tests and Verification

- `backend pnpm typecheck` : exit 0.
- `events.service.spec.ts` : suite verte (incl. 4 tests `update` — set PRIVATE sans `$transaction`, remplacement de l'ensemble avec `$transaction` + `deleteMany`/`createMany skipDuplicates`, purge `groupIds: []` sans `group.count`, rejet cross-org ⇒ `BadRequestException` sans écriture).
- Suite backend complète : **291/291** sur 23 suites.
- `admin pnpm typecheck` : exit 0 ; `admin build` : 14 routes (nouvelles `/groups` ~4.23 kB static, `/groups/[id]` ~4.5 kB dynamic).

### Risks and Safe Change Rules

- **Ne jamais transformer le remplacement de l'ensemble en delta** : `EventsService.update` supprime puis recrée tous les `EventGroup` dans un `$transaction`. Un envoi partiel de `groupIds` purge les autres — c'est voulu (l'UI envoie toujours l'état complet).
- **La garde d'appartenance org doit rester AVANT toute écriture** : le `group.count` filtré par `organizationId` empêche un tenant de lier des groupes d'un autre tenant. Ne pas déplacer après l'update.
- **404 ≠ 403 pour un évènement privé** : on renvoie volontairement 404 pour ne pas révéler l'existence d'un évènement privé. Conserver ce comportement dans `PublicEventsController`.
- **`vatRate` = config, pas en dur** : le CA HT dépend de `app.reporting.vatRate` (défaut 0.10). Changer la TVA = changer la config, pas le calcul. `Order.totalCents` reste la source TTC de vérité.
- **`source` MANUAL vs DOMAIN** : ne pas écraser un membre MANUAL par un rattachement DOMAIN (et inversement) sans règle explicite ; le retrait manuel d'un membre DOMAIN peut être recréé à la prochaine connexion si le domaine matche toujours.
- **SUPER_ADMIN uniquement** sur `/backoffice/*` : ne pas relâcher la garde de rôle.

### Debugging Notes

- Évènement privé qui « disparaît » côté visiteur : c'est le 404 attendu si non-membre. Vérifier `EventGroup` (liaisons) et `GroupMember` (appartenance, `source`) pour l'utilisateur visé.
- Membre attendu absent : vérifier que `emailDomain` du groupe matche bien le domaine (normalisé sans `@`, en minuscules) et que `applyDomainMembershipsForUser` a tourné à la dernière connexion.
- CA HT incohérent : confirmer `app.reporting.vatRate` chargé (défaut 0.10) et que `Order.totalCents` est bien TTC ; recalcul = `round(TTC / (1 + vatRate))`.
- Sauvegarde d'accès en erreur 400 : un `groupId` n'appartient pas à l'organisation (cross-tenant) — vérifier l'`orgId` courant et les groupes cochés.

## [2026-06-06] App opérateur — Refonte design du board + centralisation des couleurs de statut + LoginForm partagé

### What Was Built

Finition de la refonte white-label sur la surface OPÉRATEUR (`apps/operator`), côté **board** (qui avait été oublié par la passe `0.23.0`, laquelle n'avait traité que le login et le shell) :

1. **Source de vérité unique des statuts** : `components/StatusBadge.tsx` exporte désormais deux maps publiques — `STATUS_COLORS` (couleur par `StatusVariant`) et `STATUS_LABELS` (libellé FR par statut), pour les 8 statuts de `OrderStatus` (PAID, ACCEPTED, PREPARING, READY, PICKED_UP, COMPLETED, CANCELLED, RECOVERED).
2. **Déduplication** : les copies locales de la table couleur dans `OrderCard.tsx`, `DashboardColumn.tsx` et `NotificationPopup.tsx` (3 duplications) sont supprimées ; ces composants importent maintenant `STATUS_COLORS` depuis `StatusBadge`.
3. **Alignement BRAND** : les 3 composants kanban + la page dashboard passent aux tokens `@break-eat/brand` (fond blanc/`bgSubtle`, bordures `border`, encres `ink`/`inkSoft`/`grey`, accent `orange`, police Fredoka).
4. **`LoginForm` partagé** : nouveau `components/LoginForm.tsx`, login opérateur unique consommé par la home (`app/page.tsx`) ET le dashboard (`app/dashboard/[eventId]/page.tsx`). Les deux LoginForm inline (dont l'ancien sombre du dashboard) sont supprimés.
5. **Header dashboard white-label** : header blanc avec `BreakEatLogo` + wordmark « BREAKEAT », chip fournisseur orange, compteur « commandes actives », et helper local `HeaderButton` (blanc, hover orange) pour les actions ↺ / plein écran / Déconnexion.

### Why It Was Built

- **Cohérence de marque** : un opérateur passe du login (déjà rebrandé blanc/orange) au board (encore sombre `#1f2937` + « 🍔 BREAK EAT ») — la rupture visuelle trahissait une refonte inachevée. Le board est l'écran que l'opérateur fixe toute la journée ; il doit porter l'identité Break Eat.
- **Une seule source de vérité** : trois copies de la même table couleur dérivaient déjà (teintes différentes par fichier). Centraliser dans `StatusBadge` garantit que badge, bordure de carte, bandeau de colonne et popup partagent exactement la même couleur par statut.
- **Anti-divergence du login** : extraire `LoginForm` empêche la home et le dashboard de re-développer deux écrans de connexion qui dérivent (le problème exact qui a produit l'ancien LoginForm sombre).

### How It Works

1. **Couleur/Libellé par statut** : tout composant qui doit colorer ou nommer un statut importe `STATUS_COLORS[status]` / `STATUS_LABELS[status]` depuis `./StatusBadge`. `DashboardColumn` en dérive sa bordure haute (`borderTop 3px solid headerColor`), `OrderCard` sa bordure gauche (`borderLeft 4px solid color`) et la couleur de ses boutons d'action, `NotificationPopup` son fond (`READY` → vert, sinon orange de marque).
2. **Login** : `LoginForm` appelle `login(email, password)` (orders-client), stocke le JWT sous `operator_token`, puis remonte le token via `onLogin(token)`. La home et le dashboard rendent `<LoginForm onLogin={setToken} />` tant que `token` est nul.
3. **Header** : `HeaderButton` est un bouton blanc bordé `BRAND.border` dont le hover bascule bordure + texte en `BRAND.orange` (transition CSS inline). Le compteur « N commandes actives » somme `data.counts`. `ConnectionBadge` (sémantique connecté/connexion/déconnecté/erreur) est volontairement conservé tel quel.

### Code References

- `apps/operator/src/components/StatusBadge.tsx` — `export const STATUS_COLORS` + `export const STATUS_LABELS` (source de vérité unique des couleurs/libellés de statut) ; `type StatusVariant`.
- `apps/operator/src/components/OrderCard.tsx` — `import { BRAND }` + `import { StatusBadge, STATUS_COLORS, type StatusVariant } from './StatusBadge'` ; carte = `border BRAND.border` + `borderLeft 4px solid color` ; `ActionButton`/`SmallButton` couleur = `STATUS_COLORS[...]`, disabled = `BRAND.bgSubtle`/`BRAND.grey`.
- `apps/operator/src/components/DashboardColumn.tsx` — `const headerColor = STATUS_COLORS[status] ?? BRAND.inkSoft` ; conteneur `background BRAND.bgSubtle` + `borderTop 3px solid headerColor` ; maps `COLUMN_BG`/`HEADER_COLOR` supprimées ; `COLUMN_HEADERS` (emojis) conservés.
- `apps/operator/src/components/NotificationPopup.tsx` — `const bg = isReady ? STATUS_COLORS.READY : BRAND.orange`.
- `apps/operator/src/components/LoginForm.tsx` (nouveau) — `export function LoginForm({ onLogin })` ; `login()` + `localStorage.setItem('operator_token', accessToken)` ; `BreakEatLogo size={54} showWordmark`.
- `apps/operator/src/app/page.tsx` — `import { LoginForm }` ; `if (!token) return <LoginForm onLogin={setToken} />` ; LoginForm inline supprimé.
- `apps/operator/src/app/dashboard/[eventId]/page.tsx` — `function HeaderButton(...)` (helper) ; `<header>` blanc (`BreakEatLogo size={26}` + « BREAKEAT » + chip fournisseur `orangeTint`/`orangeSoft`/`orangeDark`) ; `<main>` `background BRAND.bgSubtle` + `fontFamily BRAND.font` ; LoginForm sombre inline supprimé.

### Data Flow

- **Statut → couleur** : `useDashboard` fournit `data.orders[status]` ; la page mappe chaque ordre en `OrderCardProps` (avec `status: StatusVariant`) ; `OrderCard`/`DashboardColumn`/`NotificationPopup` lisent `STATUS_COLORS[status]` — aucune table couleur locale n'intervient plus.
- **Auth** : `LoginForm` → `operator_token` (localStorage) → la home lit ce token au montage et bascule sur `EventSelector` ; le dashboard lit ce token et bascule sur le board. Aucun changement de contrat API.

### Dependencies

- Internes : `@break-eat/brand` (`BRAND`, `BreakEatLogo`), `StatusBadge` (maps statut), `orders-client` (`login`), `useDashboard`/`useSound` (inchangés).
- Externes : React 19 / Next.js 15 (App Router, `'use client'`). Aucune nouvelle dépendance.

### Tests and Verification

- `pnpm --filter @break-eat/operator typecheck` → **exit 0** (le `BreakEatLogo` désormais utilisé dans le header lève l'avertissement import-inutilisé).
- `pnpm --filter @break-eat/operator lint` → **exit 0**.
- `pnpm --filter @break-eat/operator build` → **✓ compilé, 4 routes** (`/dashboard/[eventId]` 7.56 kB, `/` 3.9 kB).
- Vérification manuelle attendue (non bloquante) : login → sélection d'événement → board ; le board doit être blanc, les badges/cartes/colonnes/popup partageant la même couleur par statut.

### Risks and Safe Change Rules

- **Ne pas réintroduire de table couleur locale** : toute couleur de statut doit venir de `STATUS_COLORS` (`StatusBadge.tsx`). Ajouter un statut = l'ajouter dans `STATUS_COLORS` **et** `STATUS_LABELS` (sinon `Record<StatusVariant, …>` casse au typecheck — c'est voulu).
- **`PAID` = orange de marque** est intentionnel (nouvelle commande = action à traiter). Ne pas le repasser en gris.
- **`ConnectionBadge` reste sémantique** (vert/ambre/rouge) — ne pas le « rebrander » en orange, il signale l'état réseau.
- **`LoginForm` est partagé** : toute évolution du login opérateur se fait ici, pas en réinscrivant un formulaire inline dans une page (c'est ce qui avait causé la divergence sombre).
- **Périmètre** : ceci n'est **pas** la restructuration par créneau (#17). Le board groupe toujours par STATUT. Ne pas confondre cette finition visuelle avec le rebuild par créneau, qui attend la démonstration du workflow par le product owner.

### Debugging Notes

- Couleur de statut incohérente entre badge et carte : chercher une table couleur locale résiduelle ; tout doit pointer vers `STATUS_COLORS`.
- Erreur de typecheck « Property 'X' is missing in type Record<StatusVariant,…> » : un statut a été ajouté à `StatusVariant` sans entrée dans `STATUS_COLORS`/`STATUS_LABELS`.
- Login qui diverge entre home et dashboard : vérifier que les deux rendent bien `components/LoginForm.tsx` (pas un formulaire inline).

## [2026-06-07] Phase 11 — Écrans opérateur configurables (fondation backend : schéma + module)

> ⛔ **CADUC depuis le 28/08/2026.** Le board opérateur est repassé à trois
> colonnes FIXES : l'API `operator-screens` du serveur, l'UI de configuration et
> la consommation côté opérateur ont été retirées. Les tables restent en base,
> sans lecteur. Entrée conservée telle quelle — on annote le journal, on ne le
> réécrit pas.


### What Was Built

Fondation backend du board opérateur **paramétrable**. Deux blocs :

1. **Modèle de données (11.1)** — deux nouveaux enums et deux nouveaux modèles, plus un champ sur `Slot` :
   - `enum SlotKind { IMMEDIATE | PAUSE_1 | PAUSE_2 | GENERAL | CUSTOM }` + `Slot.kind` (@default IMMEDIATE).
   - `enum OperatorScreenKind { ORDERS_QUEUE | READY | RECOVERED | GENERAL }`.
   - `OperatorScreenTemplate` (org-scoped, **réutilisable**) : `name`, `kind`, `icon?`, `sortOrder`, `enabled`, `slotKinds[]`, `statuses[]` (`OrderStatus`), `supplierIds[]`, `filters Json`, timestamps.
   - `EventOperatorScreen` (jonction) : `eventId`+`templateId`, `sortOrder?`/`enabled` en override par événement, `@@unique([eventId,templateId])`.
2. **OperatorScreensModule (11.2)** — `OperatorScreensService` + 2 contrôleurs (templates nichés sous l'org ; jonction nichée sous l'événement) + 4 DTO + spec (10 tests). Enregistré dans `app.module.ts`.

Périmètre : **backend seul**. L'UI admin (11.3), le rendu opérateur depuis `/resolved` (11.4) et le contrat FlaixPrepPlan (11.5) restent à faire.

### Why It Was Built

- **Paramétrabilité demandée** : « chaque dashboard doit être paramétrable, ajouter des écrans seulement pour certains créneaux, condition d'affichage ». Un board codé en dur (kanban PAID→RECOVERED) ne peut pas exprimer « écran Buvette pour le créneau mi-temps avec récap produits ».
- **Templates réutilisables (décision de co-conception)** : un club rejoue la même configuration d'écrans à chaque match. Définir au niveau **organisation** puis **appliquer** par événement évite de re-saisir la config à chaque fois ; l'override `sortOrder`/`enabled` par événement permet un ajustement ponctuel sans dupliquer le template.
- **`SlotKind` plutôt que `slotId`** : les slots sont des UUID **par événement**. Un template qui stockerait des `slotId` ne serait pas portable d'un événement à l'autre. Un **kind stable** (moment de récupération) rend le ciblage par créneau réutilisable. Les commandes sans slot sont assimilées à `IMMEDIATE`.

### How It Works

1. **Accès** : `requireOrgAccess(prisma, userId, orgId, roles)` — écriture template = `MANAGE_ROLES` (ORG_ADMIN/MANAGER), lecture = `ALL_ORG_ROLES`, SUPER_ADMIN bypass (via `globalRole` en DB). Les routes jonction résolvent d'abord `event→organizationId` puis appliquent la même garde.
2. **Statuts par défaut** : si `template.statuses` est vide, `resolveForEvent` les déduit du `kind` via `DEFAULT_STATUSES` (`ORDERS_QUEUE`→PAID/ACCEPTED/PREPARING, `READY`→READY, `RECOVERED`→PICKED_UP/RECOVERED, `GENERAL`→PAID/ACCEPTED/PREPARING/READY).
3. **Ordre effectif** : `sortOrder` effectif d'un écran appliqué = `lien.sortOrder ?? template.sortOrder` ; tri final par `sortOrder` puis `name`.
4. **Épinglage fournisseur** : `effectiveSupplierId = membership.supplierId ?? supplierIdParam ?? null`. L'épingle de l'opérateur (sa `OrganizationMember.supplierId`) **l'emporte** sur le `?supplierId` du query. Quand épinglé, les écrans dont `supplierIds` cible un **autre** fournisseur sont masqués (un écran `supplierIds: []` est visible par tous).
5. **`filters` opaque + sanitize serveur** : le `ValidationPipe` global (`whitelist`+`forbidNonWhitelisted`) **ne récurse pas** dans une propriété `@IsObject()` — donc les clés internes de `filters` survivent à la validation. On les nettoie côté service avec `sanitizeFilters` (whitelist des clés connues, dédup des tableaux de strings, coercition booléenne de `showRecap`).
6. **Erreurs** : `mapKnownError` mappe Prisma `P2002` (double application d'un template au même événement) → `ConflictException` ; un template d'une autre org → `NotFoundException` (pas de fuite d'existence).

### Code References

- `backend/prisma/schema.prisma` — `enum SlotKind`, `Slot.kind`, `enum OperatorScreenKind`, `model OperatorScreenTemplate`, `model EventOperatorScreen`, relations `Organization.operatorScreenTemplates` / `Event.operatorScreens`.
- `backend/prisma/migrations/20260606_phase11_operator_screens/migration.sql` — `CREATE TYPE` (×2), `ALTER TABLE slots ADD COLUMN kind`, `CREATE TABLE operator_screen_templates` / `event_operator_screens`, FK `ON DELETE CASCADE`, unique `(event_id, template_id)`, index.
- `backend/src/modules/operator-screens/operator-screens.service.ts` — `DEFAULT_STATUSES` (Record `OperatorScreenKind`→`OrderStatus[]`) ; `createTemplate`/`listTemplates`/`getTemplate`/`updateTemplate`/`deleteTemplate` ; `applyToEvent`/`listEventScreens`/`updateEventScreen`/`removeEventScreen` ; `resolveForEvent(eventId, userId, supplierIdParam?)` ; privés `requireTemplateInOrg`/`requireLinkInEvent`/`requireEventAccess` ; statiques `normalizeScreen`/`sanitizeFilters`/`mapKnownError` ; interfaces exportées `ScreenFilters`/`ResolvedOperatorScreen`.
- `backend/src/modules/operator-screens/operator-screen-templates.controller.ts` — `@Controller('organizations/:orgId/operator-screens')`, `@UseGuards(JwtAuthGuard)`.
- `backend/src/modules/operator-screens/event-operator-screens.controller.ts` — `@Controller('events/:eventId/operator-screens')`, route `GET 'resolved'` avec `@Query('supplierId')`.
- `backend/src/modules/operator-screens/dto/*.ts` — `create`/`update`-operator-screen, `apply`/`update`-event-screen.
- `backend/src/app.module.ts` — `OperatorScreensModule` (section « Phase 11 »).

### Data Flow

- **Config (admin, à venir 11.3)** : `POST organizations/:orgId/operator-screens` crée un template → `POST events/:eventId/operator-screens {templateId}` l'applique → `PATCH :linkId` ajuste `sortOrder`/`enabled` pour cet événement.
- **Consommation (opérateur, à venir 11.4)** : `GET events/:eventId/operator-screens/resolved` → `resolveForEvent` lit les `EventOperatorScreen` activés (avec template activé), normalise (statuts/ordre), applique l'épinglage fournisseur, renvoie `{ supplierId, screens: ResolvedOperatorScreen[] }`. Le board filtrera les commandes côté client par `statuses`/`slotKinds`/`filters` de chaque écran.

### Dependencies

- Internes : `PrismaService`, `requireOrgAccess` (common), `JwtAuthGuard` + `@CurrentUser()` (`JwtPayload.sub`).
- Externes : Prisma 6.19.3, `class-validator`/`class-transformer` (DTO). Aucune dépendance nouvelle.
- Enums Prisma consommés : `OrderStatus`, `OperatorScreenKind`, `SlotKind`.

### Tests and Verification

- `pnpm --filter @break-eat/backend typecheck` → **exit 0**.
- `pnpm --filter @break-eat/backend lint` → **0 erreur**.
- `operator-screens.service.spec.ts` → **10/10** : `sanitizeFilters` (garde clés connues / drop inconnues / dédup ; `{}` pour non-objet ; omet tableaux vides + `showRecap` non booléen), `createTemplate` (persiste défauts + trim du nom ; non-membre→403), `resolveForEvent` (statuts par défaut depuis kind + tri par ordre effectif ; pin fournisseur masque les autres ; event inconnu→404), `applyToEvent` (P2002→Conflict ; template cross-org→404).
- Migration appliquée via `prisma migrate deploy` ; `prisma generate` OK.

### Risks and Safe Change Rules

- **`SlotKind`, pas `slotId`, dans un template** : ne jamais stocker d'`slotId` dans `OperatorScreenTemplate` — ce serait non portable entre événements. Le ciblage par créneau passe par `slotKinds[]`.
- **L'épingle fournisseur l'emporte** : dans `resolveForEvent`, `membership.supplierId` prime sur le query `?supplierId`. Un opérateur épinglé ne doit pas pouvoir voir les écrans d'un autre fournisseur via le param — ne pas inverser cette priorité.
- **`statuses` vide = défaut par kind** : un template avec `statuses: []` n'est pas « aucun statut » mais « défaut du kind ». Ne pas confondre tableau vide et absence de filtre dans le rendu.
- **`@@unique([eventId,templateId])`** : un template ne s'applique qu'une fois par événement ; la double application remonte `P2002`→`Conflict`. Ne pas transformer `applyToEvent` en upsert silencieux sans intention explicite.
- **`filters` reste opaque côté DTO** : ne pas le passer en classe validée champ-par-champ sans vérifier l'interaction avec `forbidNonWhitelisted` ; aujourd'hui les clés internes survivent **parce que** `@IsObject` ne récurse pas, et c'est `sanitizeFilters` qui fait foi. Toute clé de filtre nouvelle doit être ajoutée à `sanitizeFilters` **et** à `ScreenFilters`.
- **`onDelete: Cascade`** : supprimer un template purge ses `EventOperatorScreen` ; supprimer un événement purge ses liens. Voulu — ne pas relâcher en `Restrict` sans repenser l'UX de suppression.

### Debugging Notes

- Un écran appliqué n'apparaît pas dans `/resolved` : vérifier que **le lien ET le template** sont `enabled`, et que `supplierIds` ne l'exclut pas pour l'opérateur épinglé.
- Mauvais ordre des écrans : c'est l'ordre effectif `lien.sortOrder ?? template.sortOrder` puis `name` — un `sortOrder` de lien à `null` retombe sur celui du template.
- Statuts inattendus sur un écran : si `template.statuses` est vide, ils viennent de `DEFAULT_STATUSES[kind]`. Changer le `kind` change les statuts par défaut.
- `409 Conflict` à l'application : le template est déjà appliqué à cet événement (`@@unique`). Lister via `GET events/:eventId/operator-screens` avant de réappliquer.
- Clé de `filters` qui « disparaît » : elle n'est pas dans la whitelist de `sanitizeFilters` — l'ajouter là (et dans `ScreenFilters`).

---

## [2026-06-07] Phase 11.3 — UI admin : écrans opérateur configurables (templates + application par événement)

> ⛔ **CADUC depuis le 28/08/2026.** Le board opérateur est repassé à trois
> colonnes FIXES : l'API `operator-screens` du serveur, l'UI de configuration et
> la consommation côté opérateur ont été retirées. Les tables restent en base,
> sans lecteur. Entrée conservée telle quelle — on annote le journal, on ne le
> réécrit pas.


### What Was Built

L'**interface admin** (Next.js 15, app `@break-eat/admin`) pilotant les deux surfaces backend de la Phase 11 : (1) CRUD des **modèles d'écran réutilisables** au niveau organisation, (2) **application/réordonnancement/activation par événement**. Trois fichiers créés (un builder partagé + deux pages de route) et trois modifiés (client API, nav, page détail événement).

### Why

Le board opérateur doit être **paramétrable sans toucher au code** : un manager configure quels écrans existent (« File de commandes », « Prêtes », « Récupérées »…), pour quels créneaux et fournisseurs, puis choisit lesquels appliquer à chaque match. La fondation backend exposait déjà tout (templates org-scoped + jonction par événement + `resolveForEvent`) ; il manquait l'UI. On modélise l'admin en **deux surfaces** qui calquent exactement les deux surfaces de routes — c'est cohérent avec le pattern déjà établi pour les Groupes (page top-level) et l'accès privé par événement (carte sur le détail).

### How It Works

- **Builder de conditions partagé** : `ScreenConditionsForm` est rendu à l'identique par la page de création et la page d'édition. Le state vit dans une forme **plate** (`ScreenDraft` : `name`/`kind`/`icon`/`sortOrder`/`enabled`/`slotKinds[]`/`statuses[]`/`supplierIds[]`/`categoryIds[]`/`showRecap`). `draftToInput()` reconstruit le `CreateOperatorScreenInput` attendu par l'API (n'inclut `filters.categoryIds` que s'il est non vide, `filters.showRecap` que s'il est `true`) ; `templateToDraft()` fait l'inverse au chargement de l'édition.
- **Application par événement** : la carte sur `events/[id]` charge en parallèle les écrans appliqués (`apiGetEventScreens`) et le catalogue complet de templates (`apiGetOperatorScreens`). Le sélecteur n'affiche que les templates **non encore appliqués** (`availableTemplates`). La liste appliquée est triée par **ordre effectif** = `lien.sortOrder ?? template.sortOrder` puis `name`.
- **Réordonnancement** : `moveScreen()` permute deux lignes adjacentes en mémoire puis `persistScreenOrder()` PATCHe un `sortOrder` explicite `0..n-1` **uniquement** sur les lignes dont le `sortOrder` (override de lien) diffère déjà de leur nouvel index — évite les écritures inutiles et rend l'ordre déterministe même quand tous les liens retombaient initialement sur le défaut du template (`sortOrder` de lien `null`).

### Code References

- `apps/admin/src/components/operator-screens/screen-form.tsx` — `ScreenConditionsForm`, `ScreenDraft`/`EMPTY_DRAFT`, `templateToDraft`/`draftToInput`, libellés `KIND_LABELS`/`SLOT_KIND_LABELS`/`STATUS_LABELS` (source unique).
- `apps/admin/src/app/(admin)/operator-screens/page.tsx` — liste + création (`summarize()` pour la ligne de conditions).
- `apps/admin/src/app/(admin)/operator-screens/[id]/page.tsx` — édition + suppression (`useParams()` → `screenId`).
- `apps/admin/src/app/(admin)/events/[id]/page.tsx` — carte « 🖥️ Écrans opérateur » : state `eventScreens`/`orgTemplates`/`applyTemplateId` ; handlers `handleApplyScreen`/`handleToggleScreen`/`handleRemoveScreen` ; `persistScreenOrder`/`moveScreen` ; dérivés `sortedScreens`/`availableTemplates`.
- `apps/admin/src/lib/api/admin-client.ts` — section « Operator Screens (Phase 11) » : types + 9 fonctions ; `kind?: SlotKind` sur `Slot`.
- `apps/admin/src/app/(admin)/layout.tsx` — `NAV_ITEMS` : « 🖥️ Écrans opérateur ».

### Data Flow

- **Créer un modèle** : `/operator-screens` (form) → `draftToInput` → `apiCreateOperatorScreen(orgId, input)` → `POST organizations/:orgId/operator-screens`.
- **Éditer / supprimer** : `/operator-screens/:id` → `apiUpdateOperatorScreen`/`apiDeleteOperatorScreen`.
- **Appliquer à un événement** : `events/:id` (carte) → `apiApplyEventScreen(eventId, {templateId})` → `POST events/:eventId/operator-screens`. Réordonner/activer → `apiUpdateEventScreen(eventId, linkId, {sortOrder?|enabled?})`. Retirer → `apiRemoveEventScreen`.
- **Consommation opérateur** (à venir 11.4) : `GET events/:eventId/operator-screens/resolved` (déjà servi par le backend).

### Dependencies

- Internes : `admin-client.ts` (`req<T>` + `getOrgId()`), tokens `@/lib/brand`, `screen-form.tsx`.
- Conventions admin : pages `'use client'`, données via `useState`/`useEffect`/`useCallback` (pas de TanStack Query dans les pages de feature), styles inline avec tokens BRAND.
- Aucune dépendance npm nouvelle.

### Tests and Verification

- `pnpm --filter @break-eat/admin typecheck` → **exit 0**.
- `pnpm --filter @break-eat/admin lint` → **0 erreur**.
- `pnpm --filter @break-eat/admin build` → **✓ 15 routes** ; nouvelles routes `/operator-screens` (2.41 kB), `/operator-screens/[id]` (2.17 kB) ; `/events/[id]` passe à 7.45 kB.
- Pas de test unitaire frontend (l'app admin n'a pas de suite Jest) — vérification par typecheck + lint + build, conforme aux autres pages admin.

### Risks and Safe Change Rules

- **Surface UI ⊂ surface serveur** : l'UI n'expose volontairement que `categoryIds` (inclusion) + `showRecap`. `productIds`/`excludeProductIds`/`excludeCategoryIds` existent dans `ScreenFilters` et sont sanitizés serveur — si on les expose, étendre `ScreenDraft` + `draftToInput`/`templateToDraft`, **pas** seulement le formulaire.
- **Ordre effectif** : toujours trier/raisonner avec `lien.sortOrder ?? template.sortOrder`. Ne pas supposer que `lien.sortOrder` est renseigné (il est `null` tant qu'on n'a pas réordonné).
- **Réordonnancement déterministe** : `persistScreenOrder` n'écrit que les lignes modifiées ; ne pas le « simplifier » en swap de deux `sortOrder` quand les deux valent `null` (le swap serait un no-op).
- **Suppression d'un template** = cascade serveur sur tous les `EventOperatorScreen`. Le `confirm()` de la page détail prévient ; ne pas retirer ce garde-fou.
- **`draftToInput` omet les filtres vides** : ne pas envoyer `filters: { categoryIds: [] }` (bruit) — n'inclure une clé que si elle porte de l'information.

### Debugging Notes

- Un modèle n'apparaît pas dans le sélecteur « Appliquer » : il est **déjà appliqué** à cet événement (filtré par `appliedTemplateIds`) — il est alors dans la liste du dessous.
- Réordonnancement sans effet visible : vérifier que `apiUpdateEventScreen` renvoie 200 et que `load()` est rappelé ; l'ordre n'est recalculé qu'après rechargement (`sortedScreens` dérive de `eventScreens`).
- « 409 Conflict » à l'application : doublon `@@unique([eventId,templateId])` — la liste devrait déjà l'avoir masqué ; rafraîchir la page si l'état local est désynchronisé.
- Libellé de kind/statut manquant : ajouter la clé dans `KIND_LABELS`/`STATUS_LABELS` de `screen-form.tsx` (source unique, pas de map locale dans les pages).

---

## [2026-06-07] Phase 11.4 — Board opérateur : rendu des écrans configurables (onglets + filtrage + Récap produits)

> ⛔ **CADUC depuis le 28/08/2026 — voir « Phase 24 » plus bas.** Le board est
> repassé à trois colonnes FIXES (nouvelle → en préparation → prête à remettre) ;
> les onglets d'écrans, `lib/screens/filter.ts`, l'UI de configuration et l'API
> `operator-screens` ont été retirés. Le Récap produits, lui, a survécu — et
> s'affiche désormais toujours, alors qu'il dépendait d'un écran configuré.
>
> Cette entrée reste telle quelle : elle décrit ce qui a été construit ce jour-là.
> On ne réécrit pas le journal, on l'annote.

### What Was Built

Le dashboard opérateur (`@break-eat/operator`, `/dashboard/[eventId]`) **rend** désormais les écrans configurés en 11.3 : une barre d'**onglets** (un par écran résolu), chacun filtrant le flux de commandes temps réel par **statut + créneau + catégorie/produit**, plus un panneau **Récap produits** (agrégation par catégorie) et un outil **Accès rapide** (recherche). Côté backend, le payload du dashboard est **enrichi** pour porter les champs dont les écrans ont besoin. Deux fichiers opérateur créés (`lib/screens/filter.ts`, `components/RecapPanel.tsx`), un service backend + son spec modifiés, le client opérateur et la page board modifiés.

### Why

La fondation (11.1/11.2) et l'UI admin (11.3) permettaient de **définir** les écrans, mais le board affichait encore un Kanban fixe à 5 colonnes ignorant la config. Le verrou : le payload `GET /orders/event/:eventId/dashboard` exposait `slotId` (un UUID **par événement**) et `productId`, alors que les écrans filtrent par `slotKinds` (moment de récupération **portable**) et `filters.categoryIds`. **Conséquence** : deux écrans ne différant que par le créneau (« Immédiat » / « 1ère mi-temps » / « 2ème mi-temps », mêmes statuts) auraient rendu un contenu **identique**. Il fallait donc aplatir côté serveur `slotKind` (par commande) et `categoryId`/`categoryName` (par ligne). On ajoute `customerName` (= `user.displayName` seulement) car l'opérateur appelle les clients au retrait et la recherche se fait par nom — c'est une donnée métier nécessaire, exposée derrière l'auth opérateur, jamais l'email/téléphone.

### How It Works

- **Enrichissement backend** (`findDashboardByEvent`) : la requête inclut `slot.kind` + `user.displayName`. Comme `OrderItem` n'a **pas** de relation `product` (le `productId` est un snapshot figé), les catégories sont résolues par **un seul** `product.findMany` batché sur les `productId` **distincts** de toutes les commandes (Map `productId → {categoryId, categoryName}`), puis appliquées en mémoire. `slotKind` retombe sur `IMMEDIATE` quand la commande n'a pas de slot. La forme de réponse `{ eventId, counts, orders }` est **inchangée** ; on n'ajoute que des champs.
- **`PICKED_UP` ajouté à `DASHBOARD_STATUSES`** : l'écran `RECOVERED` a pour statuts par défaut `[PICKED_UP, RECOVERED]` (cf. `DEFAULT_STATUSES`) ; sans `PICKED_UP` dans le payload, sa colonne « récupérées » serait toujours vide. `COMPLETED`/`CANCELLED` restent exclus (terminaux, hors board).
- **Filtrage client** (`lib/screens/filter.ts`, helpers **purs**) : `orderMatchesScreen` applique le gate créneau (`slotKinds` vide = tous) puis exige ≥1 ligne passant `itemMatchesFilters` (include/exclude catégorie + produit). `buildScreenColumns(dashboard, screen)` produit, pour l'écran actif, un mini-Kanban scoppé à ses `statuses` (un statut absent du payload → colonne vide, sans planter). `countScreenOrders` alimente le badge d'onglet.
- **Rendu** : la page fetch `fetchResolvedScreens` **une fois** (config statique), garde la liste des écrans `enabled`, et choisit `activeScreen`. Si des écrans existent → `ScreenTabBar` + colonnes de l'écran actif ; sinon → **fallback** sur le Kanban fixe historique (`FALLBACK_COLUMNS`), garantissant la rétrocompat des événements sans config. Les commandes temps réel continuent d'arriver via `useDashboard` (Socket.IO + polling) — le filtrage est purement dérivé, donc les compteurs d'onglets et le Récap se mettent à jour live.
- **RecapPanel** : `aggregate()` parcourt les commandes **visibles de l'écran actif** (`boardColumns.flatMap`), regroupe `catégorie → produit → quantité`, trie par quantité. L'Accès rapide filtre ces mêmes commandes par `publicOrderNumber` **ou** `customerName` (max 8 résultats). Le toggle « 📊 Récap » s'initialise depuis `activeScreen.filters.showRecap`.

### Code References

- `backend/src/modules/orders/orders.service.ts` — `findDashboardByEvent` : include `slot.kind`/`user.displayName`, lookup batché `product.findMany`, map d'enrichissement (`slotKind`/`customerName`/`categoryId`/`categoryName`), `DASHBOARD_STATUSES` (+`PICKED_UP`).
- `backend/src/modules/orders/orders.service.spec.ts` — mock `prisma.product.findMany` ; tests « enriches each order… » et « skips the product lookup… ».
- `apps/operator/src/lib/api/orders-client.ts` — `Order`/`OrderItem` enrichis ; `ResolvedOperatorScreen`/`ScreenFilters`/`SlotKind`/`OperatorScreenKind` ; `fetchResolvedScreens`.
- `apps/operator/src/lib/screens/filter.ts` — `orderMatchesScreen`, `itemMatchesFilters`, `buildScreenColumns`, `countScreenOrders`, `hasActiveFilters`.
- `apps/operator/src/components/RecapPanel.tsx` — `aggregate()`, Accès rapide + Récap produits.
- `apps/operator/src/app/dashboard/[eventId]/page.tsx` — `loadScreens`/`activeScreen`, `ScreenTabBar`, `toCardProps`, `boardColumns`, `useScreens`, toggle `recapOpen`.

### Data Flow

1. `useDashboard` → `GET /orders/event/:eventId/dashboard?supplierId=` → `{ counts, orders }` enrichis (slotKind/customerName/categoryId/categoryName).
2. Page mount → `fetchResolvedScreens` → `GET /events/:eventId/operator-screens/resolved?supplierId=` → écrans résolus (fournisseur épinglé appliqué serveur).
3. `activeScreen` + `data.orders` → `buildScreenColumns` → colonnes (`DashboardColumn` → `OrderCard`). `countScreenOrders` → badges d'onglets.
4. `boardColumns.flatMap` → `RecapPanel` (agrégation + recherche).

### Dependencies

- Backend : Prisma (relations `Order.slot`/`Order.user`/`Product.category` déjà présentes — **aucune migration**). `SlotKind` importé de `@prisma/client`.
- Opérateur : helpers purs (aucune dépendance npm) ; `RecapPanel` réutilise `StatusBadge` + tokens `@break-eat/brand`. `DashboardColumn`/`OrderCard` inchangés.

### Tests and Verification

- Backend : `typecheck` exit 0 · `lint` 0 · `jest orders` → **88/88** (3 suites ; 2 tests d'enrichissement ajoutés).
- Opérateur : `typecheck` exit 0 · `lint` 0 · `build` ✓ (`/dashboard/[eventId]` 9.37 kB). Pas de runner Jest dans l'app opérateur → les helpers `filter.ts` sont purs et couverts par typecheck ; la logique de données côté serveur est testée par jest.

### Risks and Safe Change Rules

- **Ne pas casser la forme `{ eventId, counts, orders }`** : les clients (opérateur board) en dépendent. On **ajoute** des champs, on ne renomme/retire jamais.
- **`OrderItem` n'a pas de relation `product`** : ne pas tenter `include: { items: { include: { product } } }` (échoue au typecheck). Toujours passer par le lookup batché `product.findMany` sur les `productId` distincts.
- **`customerName` = `displayName` uniquement** : ne **jamais** ajouter email/téléphone au payload du board (donnée partagée à l'écran). Respecte la contrainte privacy.
- **Fallback obligatoire** : si `screens.length === 0`, garder le Kanban fixe. Ne pas supposer qu'un événement a forcément des écrans configurés.
- **Filtrage = dérivé, pas de fetch par onglet** : tout l'état vient d'un seul snapshot `data.orders` ; changer d'onglet ne doit pas déclencher d'appel réseau (sinon on perd le temps réel et on multiplie la charge).
- **`buildScreenColumns` tolère les statuts absents** : un écran peut lister un statut que le dashboard ne sert pas → colonne vide, pas d'erreur. Si on ajoute un statut aux écrans, vérifier qu'il est dans `DASHBOARD_STATUSES` pour qu'il s'affiche.
- **Hors périmètre** : regroupement « commandes similaires » (11.4c) et plan de préparation Flaix (11.5) — ne pas les improviser ici ; 11.5 attend le code Flaix (frontière Flaix décide / Break affiche).

### Debugging Notes

- Onglets vides alors que des commandes existent : vérifier que l'écran a les bons `slotKinds` (un écran « 1ère mi-temps » ne montre que les commandes dont `slotKind === 'PAUSE_1'`) et que les commandes portent bien un `slotId` mappé à ce kind (sinon elles tombent en `IMMEDIATE`).
- Colonne « récupérées » vide : confirmer que `PICKED_UP` est dans `DASHBOARD_STATUSES` (sinon le payload ne les sert pas).
- Récap vide / catégorie « Autres » : `categoryName` est `null` (produit sans catégorie résolue) → tombe dans le groupe « Autres ». Vérifier que le `product.findMany` retourne bien `category.name`.
- Aucun onglet ne s'affiche : `fetchResolvedScreens` a échoué (catch → `screens=[]`) **ou** aucun écran `enabled` → fallback Kanban. Vérifier le réseau et que des écrans sont appliqués + activés pour l'événement.
- Recherche Accès rapide sans résultat : elle ne porte que sur les commandes **de l'écran actif** (volontaire) ; une commande d'un autre écran n'apparaît pas — changer d'onglet.

---

## [2026-06-07] Phase 11.4c — Board opérateur : regroupement visuel « X commandes similaires »

### What Was Built

Le board opérateur peut désormais **empiler les commandes au panier identique** d'une même colonne en une seule **carte de groupe**. Un toggle header « 🧩 Grouper » (désactivé par défaut) bascule chaque colonne entre cartes plates et cartes groupées. Une carte de groupe affiche la composition partagée **une fois**, le total d'articles, l'âge de la plus ancienne, les **badges de n°** de chaque commande, un bouton **batch** (avance tout le lot au statut suivant) et un dépliage « Voir les N » révélant les `OrderCard` individuelles. Deux fichiers opérateur créés (`lib/screens/grouping.ts`, `components/OrderGroupCard.tsx`), `DashboardColumn`/`OrderCard`/page board/stories modifiés. **Aucun changement backend.**

### Why

Réponse au workflow décrit par l'utilisateur : « les groupes de commande se préparent ensemble, et non une par une ». En rush, un même panier (« Burger + Frites ») est commandé en boucle ; les traiter carte par carte multiplie les gestes. Empiler les paniers identiques donne à l'équipe prep une vue « lot » et un bouton pour avancer tout le lot d'un coup. **Frontière respectée** : c'est de l'**affichage owned by Break**, pas de la décision. Le regroupement par **difficulté** (facile/moyen/difficile) est un axe **différent** que **Flaix** décidera (11.5) ; ici on ne regroupe que par **composition exacte**, ce qui ne dépend d'aucune IA et ne pré-empte pas le plan Flaix.

### How It Works

- **`groupSimilarOrders(orders)`** (`lib/screens/grouping.ts`, pur) : construit pour chaque commande une **signature** = ses lignes `productId:quantity` **triées** puis jointes (l'ordre des lignes n'affecte pas l'identité). Les commandes de même signature sont clusterisées dans l'ordre d'arrivée (FIFO-préservé, le snapshot étant trié `createdAt asc`). Une commande au panier unique forme un **groupe de 1** → le board groupé est un **sur-ensemble strict** du board plat : rien n'est caché, rien n'est fusionné au niveau données.
- **`OrderGroupCard`** : si `group.size === 1`, rend simplement `<OrderCard>` (zéro bruit visuel pour les commandes uniques). Sinon, la carte empilée. Le bouton batch est contextuel au statut (`BATCH_LABEL`) : `PAID→Accepter`, `ACCEPTED→Préparer`, `PREPARING→Marquer prêtes`, `READY→Récupérées`, `RECOVERED→Ré-accepter` ; un statut hors map n'affiche pas de bouton batch. Le dépliage rend chaque `OrderCard` avec ses actions par commande (récupérer/annuler), donc le contrôle individuel reste toujours possible.
- **`DashboardColumn`** : son API passe de `orders: OrderCardProps[]` à `orders: Order[]` + `toCardProps(order)` (mapping paresseux, nécessaire car le regroupement a besoin du `productId` brut, absent de `OrderCardProps`). Props ajoutées : `grouped?` et `onBatchAdvance?`. En mode groupé, la colonne appelle `groupSimilarOrders` puis rend des `OrderGroupCard` ; sinon des `OrderCard` plates. **Le compteur d'en-tête reste `orders.length`** (nombre de commandes, pas de groupes).
- **Page board** : état `grouped` (toggle header, **off par défaut**). `batchAdvance(orders)` lit le statut du premier ordre du groupe (tous partagent le statut, le regroupement étant intra-colonne), choisit la transition correspondante et la déclenche pour **toutes** les commandes en parallèle (`Promise.all`) puis `loadSnapshot()`. Le temps réel met ensuite à jour le board.

### Code References

- `apps/operator/src/lib/screens/grouping.ts` — `groupSimilarOrders`, `compositionSignature`, types `OrderGroup`/`GroupedLine`.
- `apps/operator/src/components/OrderGroupCard.tsx` — carte empilée, `BATCH_LABEL`, dépliage, `runBatch` (busy state).
- `apps/operator/src/components/DashboardColumn.tsx` — nouvelle API (`orders: Order[]` + `toCardProps` + `grouped` + `onBatchAdvance`), branche groupée/plate.
- `apps/operator/src/components/OrderCard.tsx` — `elapsed` désormais **exporté**.
- `apps/operator/src/app/dashboard/[eventId]/page.tsx` — `grouped` state, toggle « 🧩 Grouper », `batchAdvance`, appel `DashboardColumn` mis à jour.
- `apps/operator/src/stories/DashboardColumn.stories.tsx` — stories migrées + story « groupées ».

### Data Flow

1. `data.orders` (snapshot enrichi 11.4a) → `buildScreenColumns`/fallback → `boardColumns: { status, orders: Order[] }[]`.
2. `DashboardColumn` reçoit `orders: Order[]` + `grouped`. Si `grouped` → `groupSimilarOrders(orders)` → `OrderGroup[]` → `OrderGroupCard`.
3. Clic batch → `onBatchAdvance(group.orders)` → `Promise.all(transition par commande)` → `loadSnapshot()` → refetch → re-render.
4. Dépliage → `group.orders.map(toCardProps)` → `OrderCard` individuelles (actions par commande inchangées).

### Dependencies

- 100 % client opérateur, **aucune dépendance npm ajoutée**, **aucune migration**, **aucun changement backend** (le payload 11.4a fournit déjà `productId` par ligne, seule donnée nécessaire à la signature).
- Réutilise `OrderCard`/`StatusBadge` + tokens `@break-eat/brand`.

### Tests and Verification

- Opérateur : `typecheck` exit 0 · `lint` 0 · `build` ✓ (`/dashboard/[eventId]` **10.3 kB**, +~0.9 kB vs 11.4). Backend inchangé → `jest orders` reste **88/88**.
- Pas de runner Jest dans l'app opérateur → `groupSimilarOrders` est pur et déterministe (couvert par typecheck + revue) ; la story Storybook « 6 commandes identiques (groupées) » sert de vérification visuelle.

### Risks and Safe Change Rules

- **Le regroupement ne fusionne jamais les commandes** : chaque `Order` reste une entité indépendante avec son cycle de vie. Ne pas « optimiser » en fusionnant des entités côté données — c'est un pur regroupement d'affichage.
- **Signature = `productId:quantity` triés** : si on ajoute des options/variantes par ligne au modèle, **les inclure dans la signature** (sinon des paniers réellement différents seraient empilés). Aujourd'hui `OrderItem` n'a pas d'options → safe.
- **Compteur de colonne = nombre de commandes** : ne pas le remplacer par le nombre de groupes (masquerait le volume réel à préparer).
- **Toggle off par défaut** : préserver ce défaut tant qu'on n'a pas validé en service réel ; le mode groupé est additif et réversible.
- **Batch borné aux statuts avançables** : `batchAdvance` ne mappe que `PAID/ACCEPTED/PREPARING/READY/RECOVERED`. Si on étend la state machine, mettre à jour **à la fois** `BATCH_LABEL` (UI) et `advance` (page) — sinon le bouton apparaît sans action, ou inversement.
- **Distinct de Flaix (11.5)** : ne pas détourner ce regroupement pour simuler la difficulté Flaix. Quand le plan Flaix arrivera, il s'affichera comme un **axe séparé** posé par-dessus, sans remplacer le regroupement « similaires ».

### Debugging Notes

- Le toggle « 🧩 Grouper » n'apparaît pas : il est gardé par `{data && …}` dans le header — il ne s'affiche qu'une fois le premier snapshot chargé.
- Activer « Grouper » ne change rien visuellement : normal si aucune colonne n'a deux commandes au **panier strictement identique** (même produits **et** mêmes quantités). Les singletons rendent une `OrderCard` normale.
- Bouton batch absent sur une carte de groupe : le statut de la colonne n'est pas dans `BATCH_LABEL` (ex. `PICKED_UP`) — volontaire (rien à avancer).
- Le batch laisse des commandes en arrière : depuis l'audit Codex, `batchAdvance` utilise `Promise.allSettled` + `loadSnapshot()` **inconditionnel** + bannière `batchError`. Si N/total échouent, le board est tout de même rafraîchi et la bannière ambre l'indique — réessayer sur celles encore en attente (le board temps réel peut avoir bougé entre l'affichage et le clic).
- Cartes empilées qui débordent la colonne : le faux « stack » est décalé de 6px et la carte a `marginRight/Bottom: 6` — si une refonte change la largeur de colonne, garder cette marge pour éviter le rognage.

---

## [2026-06-07] Audit Codex — corrections sécurité & robustesse (post-11.4c)

### What Was Built

Trois correctifs issus de l'audit Codex (frontière d'audit : 2026-06-02) :
1. **Fuite d'événements privés via l'écran public READY** (P1, sécurité). `GET /public/orders/event/:eventId/ready` n'avait **aucun garde** : connaître l'UUID d'un événement privé suffisait à lire les numéros publics de ses commandes prêtes.
2. **Fichiers `*.tsbuildinfo` suivis par Git** (P2, hygiène). `apps/admin` et `apps/operator` traçaient leur cache de build incrémental TS → diff pollué à chaque build.
3. **Batch opérateur non atomique** (P2, robustesse UX). L'avance groupée (11.4c) utilisait `Promise.all` : un échec en milieu de lot laissait un état mixte **et** sautait le refresh (le `.then` ne se déclenchait jamais).

### Why

- **Parité de sécurité.** `PublicEventsController` gatait déjà les événements privés (Phase 14.4) ; `PublicOrdersController` était la seule route publique restée ouverte. Un écran public ne doit jamais exposer les commandes d'un événement privé à un anonyme qui devine l'UUID.
- **Propreté du dépôt / CI.** Un `.tsbuildinfo` versionné crée des conflits et du bruit de diff sans valeur (artefact machine-local).
- **Confiance opérateur en rush.** En plein coup de feu, un batch partiellement appliqué sans message ni refresh = confusion (l'opérateur ne sait pas quelles commandes ont bougé).

### How It Works

- **Garde READY** : `@UseGuards(OptionalJwtAuthGuard)` + `groupsService.canAccessEvent(eventId, user?.sub ?? null)`. PUBLIC → tout le monde (écran anonyme OK) ; PRIVATE → seulement un membre authentifié d'un groupe lié ; inconnu/refusé → `404` identique (jamais de fuite d'existence). `OrdersModule` importe désormais `GroupsModule`. Le service `findReadyByEvent` est **inchangé** (le gate vit dans le contrôleur, comme pour les events).
- **`.tsbuildinfo`** : `git rm --cached` des deux fichiers + `*.tsbuildinfo` ajouté à la section « Build outputs » du `.gitignore` racine. Les fichiers restent sur disque, simplement plus suivis.
- **Batch résilient** : `batchAdvance` passe à `Promise.allSettled`, **toujours** `await loadSnapshot()` (le board reflète l'état réel quoi qu'il arrive), puis si `rejected > 0` affiche une bannière ambre dismissible (`batchError`).

### Code References

- `backend/src/modules/orders/public-orders.controller.ts` — garde + `canAccessEvent`.
- `backend/src/modules/orders/orders.module.ts` — `imports: [..., GroupsModule]`.
- `backend/src/modules/orders/public-orders.controller.spec.ts` (créé) — 3 cas : accès anonyme autorisé, propagation du `sub`, **404 + service jamais appelé** quand refusé.
- `apps/operator/src/app/dashboard/[eventId]/page.tsx` — `batchAdvance` (allSettled), état `batchError`, bannière.
- `.gitignore` — `*.tsbuildinfo`.

### Data Flow

Écran public TV → `GET /public/orders/event/:id/ready` (sans token) → `OptionalJwtAuthGuard` (user undefined) → `canAccessEvent(id, null)` → PUBLIC `true` (liste servie) / PRIVATE `false` (`404`). Le client public (`/public/[eventId]`) fait `if (!res.ok) return` → board vide, pas de crash.

### Dependencies

- `OptionalJwtAuthGuard`, `CurrentUser`, `JwtPayload`, `GroupsService.canAccessEvent` (tous préexistants, Phase 14.4).
- Aucune nouvelle dépendance npm.

### Tests

- Backend : **25 suites / 306 tests** (303 → +3 du nouveau spec contrôleur). `typecheck` exit 0.
- Opérateur : `typecheck` exit 0 · `lint` 0 · `build` ✓ (`/dashboard/[eventId]` 10.5 kB).

### Root pipeline — RÉSOLU (audit round 3, 2026-06-25) : passage à `pnpm -r`

> ⚠️ Section historique. La **décision qui fait foi** est désormais « Pipeline racine — décision FINALE (2026-06-25) : `pnpm -r` » (plus haut).

Historique : on avait soutenu que `turbo run` était « sain » et que l'échec Codex (« Unable to find package manager binary ») était purement un manque d'environnement. **Round 3 a tranché** : la commande racine demandée doit passer telle quelle, sans pré-requis corepack. Les scripts racine sont donc repassés à `pnpm -r --if-present run …` (pas de spawn de binaire externe). Vérifié : `corepack pnpm typecheck/lint/test` verts. `turbo.json` est conservé pour un usage ponctuel optionnel (`corepack pnpm exec turbo …`).

### Risks and Safe Change Rules

- **Ne jamais rouvrir une route publique sans `canAccessEvent`.** Toute nouvelle route `public/*` lisant des données d'événement doit gater PRIVATE via le même garde, sinon régression de la fuite.
- **`findReadyByEvent` reste sans gate** : le contrôle d'accès vit dans le **contrôleur**. Ne pas dupliquer (ni retirer) le gate.
- **Écran public = PUBLIC events.** Pour afficher un écran READY d'un événement **privé**, il faudra un vrai **token d'écran public** (non implémenté) — pas un retrait du garde.
- **Batch** : garder `allSettled` + reload **inconditionnel**. Un futur endpoint backend batch **transactionnel** serait l'idéal (atomicité réelle) mais reste hors périmètre V1.

### Debugging Notes

- Écran public vide pour un événement : normal si l'événement est **PRIVATE** (404 anonyme) → utiliser un événement PUBLIC ou prévoir un token d'écran. Vérifier `event.visibility`.
- `OrdersModule` ne démarre pas (DI) : vérifier que `GroupsModule` exporte bien `GroupsService` (il le fait) — pas de cycle car `GroupsModule` n'importe rien.
- Bannière batch qui persiste : cliquable pour masquer (`setBatchError(null)`) ; elle se réinitialise à chaque nouveau batch.

---

## [2026-06-07] Phase 15 — Dashboard Manager (analytics org/événement, lecture seule)

### What Was Built

Première brique d'**analytics manager**, entièrement **lecture seule** (aucune migration, aucune écriture) :
1. **Module backend `stats`** — deux endpoints JWT : `GET /api/v1/organizations/:orgId/stats` (vue org + rollup par événement) et `GET /api/v1/events/:eventId/stats` (analytics d'un événement).
2. **Dashboard admin réécrit** — de simple lanceur de navigation à **tableau de bord opérationnel** de l'organisation (KPIs CA + performance par événement).
3. **Bloc stats par événement** — carte 📊 sur la fiche `events/[id]` (KPIs, répartition par statut, top produits).

### Why

- **Le manager était aveugle.** Le board opérateur (Phase 11.4) est riche en temps réel, le back office (Phase 14.5) sert le SUPER_ADMIN — mais le **gérant de club** (le client payant) n'avait **aucune** vue chiffrée. C'est le plus gros trou fonctionnel visible.
- **Réconciliation des chiffres.** En réutilisant **exactement** la règle de CA de `BackofficeService`, le CA vu par le manager et le CA vu par le SUPER_ADMIN sont **les mêmes** — pas deux vérités divergentes.
- **Zéro risque sur l'existant.** Pure agrégation : pas de schéma, pas de write, pas de dépendance. Le risque est confiné à la lecture.

### How It Works

**Règle de revenu (source unique).** Une commande compte au CA **uniquement** si `paymentStatus = SUCCEEDED`. `Order.totalCents` est **TTC**. `CA HT = round(CA TTC / (1 + vatRate))`, où `vatRate` vient de la config `app.reporting.vatRate` (garde NaN/négatif → fallback **0.1**). Le constructeur du service fige `this.vatRate` une fois.

**Org overview (`getOrgOverview`).** `requireOrgAccess(MANAGE_ROLES)` d'abord, puis **un seul** `Promise.all` de trois requêtes :
- `order.aggregate` (`organizationId` + `SUCCEEDED`) → `_sum.totalCents` (CA TTC) + `_count._all` (nb commandes) ;
- `event.findMany` (events de l'org, `orderBy startAt desc`) ;
- `order.groupBy by eventId` (mêmes filtres) → revenu par événement, rangé dans une `Map`.

`activeEventsCount` = events avec `startAt ≤ now ≤ endAt` (calculé en mémoire, pas une requête de plus). Le panier moyen est dérivé du CA et du nb commandes (garde division-par-zéro → 0).

**Event stats (`getEventStats`).** `event.findUnique` d'abord → **404 si inconnu** (avant tout check d'accès, pour ne pas révéler l'appartenance org), puis `requireOrgAccess(MANAGE_ROLES)` sur `event.organizationId`. Ensuite `Promise.all` de :
- `order.aggregate` (CA + count) ;
- `order.groupBy by status` → fusionné dans un objet **zéro-seedé** sur `Object.values(OrderStatus)` (les 8 statuts présents même à 0) ;
- `orderItem.groupBy by [productId, productNameSnapshot]`, filtré via la relation `order: { eventId, paymentStatus: SUCCEEDED }`, `orderBy _sum.quantity desc`, `take 10` → top produits (`name` = `productNameSnapshot`, `revenueCents` = `_sum.lineTotalCents`).

**Gating.** Les deux méthodes passent par `requireOrgAccess(prisma, userId, orgId, MANAGE_ROLES)` (= `[ORG_ADMIN, MANAGER]`). Le CA est sensible → OPERATOR/MARKETING reçoivent **403** (message « Access denied… »). SUPER_ADMIN bypass (globalRole vérifié en DB).

**Front admin — dégradation propre.** Le `/dashboard` est la landing de **tous** les admins, y compris OPERATOR/MARKETING. Les deux surfaces testent `/access denied/i` sur le message d'erreur : si refusé → carte « Statistiques réservées aux managers » (jamais une page cassée). Sur `events/[id]`, le fetch stats est **isolé** du `Promise.all` principal (`load()`) avec ses propres états (`statsLoading`/`statsDenied`/`statsError`) → un 403 manager-only n'altère pas le reste de la fiche (déjà fonctionnelle).

### Code References

- `backend/src/modules/stats/stats.service.ts` — `getOrgOverview`, `getEventStats`, `toHtCents`, `averageBasket` ; interfaces `RevenueBlock`/`BasketBlock`/`OrgEventStat`/`OrgStatsOverview`/`TopProduct`/`EventStats`.
- `backend/src/modules/stats/stats.controller.ts` — base path vide, `GET organizations/:orgId/stats` + `GET events/:eventId/stats` (`ParseUUIDPipe`, `@CurrentUser().sub`).
- `backend/src/modules/stats/stats.module.ts` — wiring provider/controller.
- `backend/src/modules/stats/stats.service.spec.ts` — 7 cas (math CA, merge rollup + « en cours », org vide, refus OPERATOR sans requête revenu, breakdown + top produits, 404 avant accès, non-membre 403).
- `backend/src/app.module.ts` — `StatsModule` enregistré.
- `apps/admin/src/lib/api/admin-client.ts` — types stats + `apiGetOrgStats` / `apiGetEventStats` (statut typé via l'union `OperatorOrderStatus`).
- `apps/admin/src/app/(admin)/dashboard/page.tsx` — réécriture (KPIs org, `EventRow`/`Metric`, `isActive`, `InfoCard` denied).
- `apps/admin/src/app/(admin)/events/[id]/page.tsx` — carte stats (`StatTile`, `STATUS_ORDER`, `ORDER_STATUS_LABEL`/`STYLE`), effet isolé.

### Data Flow

1. Dashboard admin monte → `apiGetOrgStats(getOrgId())` → `GET /organizations/:orgId/stats` → `requireOrgAccess(MANAGE_ROLES)` → 3 requêtes Prisma agrégées → `OrgStatsOverview` → KPIs + liste événements (badge « ● En cours » recalculé client via `isActive(ev, now)`).
2. Fiche événement monte → effet **séparé** `apiGetEventStats(eventId)` → `GET /events/:eventId/stats` → `findUnique` (404) → `requireOrgAccess` (403) → 3 requêtes agrégées → `EventStats` → carte 📊 (KPIs + chips statut zéro-seedés + top produits).
3. Erreur 403 sur l'une ou l'autre → `/access denied/i` → état `denied` → carte « réservé aux managers » (pas de crash).

### Dependencies

- `requireOrgAccess` + `MANAGE_ROLES` (`common/helpers/require-org-access`), `PrismaService`, `ConfigService` (clé `app.reporting.vatRate`), `JwtAuthGuard`, `CurrentUser`/`JwtPayload`, enums `OrderStatus`/`PaymentStatus` — **tous préexistants**.
- Front : `OperatorOrderStatus` (union déjà dans `admin-client.ts`) réutilisée pour `ordersByStatus` → pas de nouvel import d'enum. Styles `BRAND` inline (pas de KpiCard partagé). `Intl.NumberFormat('fr-FR', { style:'currency', currency:'EUR' })` pour l'argent.
- **Aucune** dépendance npm ajoutée, **aucune** migration.

### Tests and Verification

- Backend : **26 suites / 313 tests** (306 → +7) · `typecheck` exit 0 · `lint` 0. Le spec mocke Prisma (`user`/`organizationMember`/`order.{aggregate,groupBy}`/`orderItem.groupBy`/`event.{findMany,findUnique}`) + `ConfigService.get → 0.1`.
- Admin : `typecheck` exit 0 · `lint` 0 · `build` ✓ (15 routes · `/dashboard` **4.97 kB** · `/events/[id]` **8.71 kB**).
- Opérateur (régression, non touché) : `typecheck` exit 0 · `lint` 0.

### Risks and Safe Change Rules

- **Ne jamais compter une commande non `SUCCEEDED` dans le CA.** Tout nouveau calcul de revenu doit filtrer `paymentStatus = SUCCEEDED` — sinon les chiffres manager divergent du back office. C'est **la** règle invariante.
- **HT toujours dérivé de TTC** : `round(TTC / (1 + vatRate))`. Ne pas stocker un HT séparé ni changer l'arrondi sans aligner `BackofficeService` **en même temps** (les deux doivent réconcilier au centime).
- **Garder le gating MANAGE_ROLES.** Le CA est sensible ; n'élargis pas à OPERATOR/MARKETING. Si une vue non-sensible (ex. nb commandes seul) doit s'ouvrir, créer un endpoint **distinct** plutôt que d'affaiblir celui-ci.
- **404 avant 403** sur `getEventStats` : conserver cet ordre (ne pas révéler l'existence/appartenance d'un événement à un non-membre).
- **Zéro-seed des statuts** : si la state machine gagne un statut, `Object.values(OrderStatus)` le couvre automatiquement côté backend — mais penser à ajouter son **label/style** dans `events/[id]` (`ORDER_STATUS_LABEL`/`STYLE`) et l'ordre `STATUS_ORDER`, sinon il s'affiche brut/sans style.
- **Fetch stats isolé** sur la fiche événement : garder l'effet **séparé** du `Promise.all` de `load()`. Le fusionner ferait qu'un 403 manager-only casserait toute la fiche.
- **Lecture seule** : ne jamais introduire d'écriture dans ce module. Toute mutation appartient aux modules métier (orders, events…).

### Debugging Notes

- Dashboard manager affiche « réservé aux managers » alors qu'on est ORG_ADMIN/MANAGER : vérifier que `admin_org_id` (localStorage) pointe bien sur une org où l'utilisateur est membre avec ce rôle — le 403 vient de `requireOrgAccess`, pas de l'UI.
- Tous les chiffres à 0 : org sans commande **`SUCCEEDED`** (les commandes `PENDING`/`FAILED` ne comptent pas, par design). Vérifier `paymentStatus` en base, pas seulement l'existence de commandes.
- CA HT qui ne « tombe pas rond » : normal, `round(TTC/1.10)` ; comparer au back office, pas à un calcul TVA manuel.
- Top produits vide alors qu'il y a des ventes : `orderItem.groupBy` filtre par `order: { eventId, paymentStatus: SUCCEEDED }` — si les commandes ne sont pas `SUCCEEDED`, aucune ligne ne remonte.
- `activeEventsCount` à 0 avec un événement « en cours » : la fenêtre est `startAt ≤ now ≤ endAt` en UTC ; vérifier les fuseaux/`startAt`/`endAt` de l'événement.
- 404 sur `/events/:id/stats` : l'UUID est validé par `ParseUUIDPipe` (400 si malformé) puis `findUnique` (404 si absent) — distinguer les deux selon le code HTTP.

## [2026-06-07] Admin — Allègement Fredoka + Wizard multi-buvettes

### What Was Built
Deux ajustements du panel manager livrés dans la même session.

**1. Allègement typographique.** Retour utilisateur : le dashboard manager paraissait « trop noir / gras ». Décision (choix explicite) : **garder Fredoka**, baisser les poids et adoucir le near-black.
- `packages/brand/src/brand.ts` : token `ink` `#1c1917` → `#2d2926` (anthracite chaud). **Source unique** → propagation automatique aux 3 apps (admin/operator/backoffice) via `BRAND.ink`.
- 16 pages admin : tout `fontWeight: 800` inline → `600`. Fredoka est chargée via `next/font/google` en poids `['400','500','600','700']` uniquement ; un `800` inline clampait déjà à 700, donc le rendu réel passe de 700 → 600 (titres sensiblement moins lourds).

**2. Wizard multi-buvettes.** Le wizard `/wizard` (parcours guidé « Configurer mon club ») ne créait qu'**un** fournisseur. Or un lieu/stade peut exploiter **plusieurs buvettes/stands**. L'étape « Produits & prix » devient **« Buvettes & produits »** et gère N buvettes.
- Nouveau type `Buvette { id, name, prepZone, pickupPoint, categories: string[], products: ProductDraft[] }`. `WizardData` porte `buvettes: Buvette[]` (remplace les anciens champs à plat `supplierName`/`prepZone`/`categories`/`products`/`pickupPoints`).
- Étape 2 : liste de cartes `BuvetteCard` (ajout/retrait, min. 1). Chaque carte = nom, zone de prépa (opt.), point de retrait, chips catégories (≥1), table produits (nom / prix € / catégorie). Le `<select>` catégorie d'un produit ne propose que les catégories **de sa buvette**.
- Étape 3 « Créneaux » : le point de retrait étant désormais porté par chaque buvette, l'étape ne contient plus que le **générateur de créneaux** (partagés par l'événement) + un encart **lecture seule** récapitulant « buvette → point de retrait ».
- Récap : carte « 🍔 Buvettes & menu » (noms des buvettes, nb catégories uniques, total produits) + carte « ⏰ Retrait » (points de retrait agrégés, créneaux).

### How It Works (exécution)
`runConfiguration()` construit une liste de tâches **ordonnée par dépendances**, exécutées **séquentiellement** avec log de progression live (le pattern « collecter tous les inputs puis tout créer en une passe » évite les doublons sur Back/Next) :
1. Branding (couleur / logo / description).
2. Lieu (`apiCreateVenue`) → `venueId`.
3. Événement (`apiCreateEvent`) → `eventId`.
4. **Catégories dédupliquées** : `Array.from(new Set(buvettes.flatMap(b => b.categories)))` créées une seule fois (`apiCreateCategory`) → `catMap[name] = id`. Une catégorie homonyme dans 2 buvettes = **une** ligne org.
5. **Une tâche par buvette** : `apiCreateSupplier` → `apiAttachSupplier(eventId)` → `apiCreatePickupPoint({ supplierId })` si renseigné → `apiCreateProduct` (en parallèle, `categoryId: catMap[p.category]`).
6. Créneaux (`apiCreateSlot`, niveau événement), préférences notifications (`apiSetAppSetting`), campagne push optionnelle, activation (`apiUpdateEventStatus ACTIVE`).

### Why (zéro backend)
Le modèle supportait **déjà** le multi-fournisseur : `Org → Supplier` (N), `Event ↔ Supplier` M:N (attach/detach), `PickupPoint` rattachable à un `supplierId`. Le wizard ne fait qu'**orchestrer l'existant** — aucune migration, aucun nouvel endpoint.

### Code References
- `packages/brand/src/brand.ts` — `ink: '#2d2926'` (était `#1c1917`).
- `apps/admin/src/app/(admin)/wizard/page.tsx` — types `Buvette`/`WizardData`/`DoneResult` ; `TEMPLATES` (buvettes pré-remplies) ; `validate()` (étapes 2/3) ; `runConfiguration()` (tâches multi-buvettes) ; composants `StepBuvettes` + `BuvetteCard` ; `StepSlots` (générateur seul) ; `Recap` (cartes Buvettes/Retrait).
- 16 pages `apps/admin/src/app/(admin)/**` — `fontWeight 800 → 600`.

### Dependencies
- Client API admin **préexistant** : `apiCreateVenue` / `Event` / `Supplier` / `AttachSupplier` / `CreateCategory` / `CreateProduct` / `CreatePickupPoint` / `CreateSlot` / `UpdateEventStatus` / `UpdateOrgBranding` / `SetAppSetting`. Aucun ajout.
- Police : `next/font/google` Fredoka (poids 400–700) via `--font-fredoka` → `BRAND.font`. `transpilePackages: ['@break-eat/brand']` permet le hot-reload des tokens.

### Tests and Verification
- Admin : `typecheck` exit 0 · `lint` 0. (Le wizard est un composant client sans test unitaire dédié ; les garde-fous sont dans `validate()` par étape.)
- Aucune migration, aucune dépendance npm, aucun fichier backend touché → pas de régression backend possible.

### Risks and Safe Change Rules
- **Catégories org-scoped** : ne jamais créer une catégorie par buvette sans dédup — sinon doublons « Boissons » en base. Toujours passer par le `Set` + `catMap`.
- **Ordre des tâches invariant** : venue → event avant tout supplier/attach/pickup/slot ; catégories avant produits. Insérer une étape au mauvais endroit casse les FKs.
- **Point de retrait par buvette** : si on réintroduit des points de retrait « événement » (sans supplier), garder les deux notions distinctes — un pickup peut viser un `supplierId` précis.
- **Poids Fredoka** : ne pas réintroduire `fontWeight: 800` (clamp à 700, incohérent avec l'allègement). Max 700.
- **`ink` est partagé** : modifier `brand.ts` impacte operator + backoffice. Tester les 3 surfaces avant de retoucher.

### Debugging Notes
- Produit créé sans catégorie / erreur FK : `catMap[p.category]` `undefined` → la catégorie n'était pas dans `buvette.categories` à l'exécution (vérifier que `removeCategory` réaffecte bien les produits orphelins vers une catégorie restante).
- Une seule buvette créée alors que plusieurs saisies : vérifier que chaque `Buvette.id` est unique (`uid()`), sinon la `key` React fusionne les cartes.
- Couleur de texte inchangée après édition de `brand.ts` : le hot-reload du package brand dépend de `transpilePackages` + `exports` pointant le `.ts` source ; redémarrer le dev server si besoin.

## [2026-06-07] Refonte v3 « chaleureux premium » — Inter + Lucide (bloc 1)

### What Was Built
Pivot de direction artistique demandé par le client (« je ne veux pas que mes dash ressemblent à tous les autres dash créés par IA »). Trois décisions, prises via choix explicite :
1. **Police → Inter** (Fredoka abandonnée, jugée « trop enfant » pour des outils pro).
2. **Icônes → Lucide** (ligne fines, monochromes) en remplacement des emojis de navigation.
3. **Direction → « chaleureux premium »** : canevas blanc cassé chaud, cartes blanches qui ressortent, profondeur **douce et neutre** (fini les ombres orangées génériques), orange maîtrisé, arrondis cohérents.

Le logo « B éclair » (SVG `BreakEatLogo`) est **laissé tel quel** — révision ultérieure. Ce bloc 1 couvre les **fondations** (tokens + police, propagées aux 3 apps) + la **sidebar admin** + le **dashboard manager**. Les ~14 autres pages admin et le contenu operator/backoffice suivront (même recette).

### How It Works
**Tokens (source unique `packages/brand/src/brand.ts`).** Un seul fichier pilote les 3 surfaces :
- `font` → `var(--font-sans), <stack système>` (chaque app câble `--font-sans` via `next/font/google` `Inter` dans son `layout.tsx`, variable font → toute la plage de graisses, aucun clamp).
- `bg` `#fcfaf8` (canevas crème) ; `surface` `#ffffff` (**nouveau** — cartes) ; `bgSubtle` `#f5efe9` (insets/chips) ; `inkSoft` adouci `#57514c`.
- Ombres **neutres en couches** : `shadowCard` (carte au repos) + `shadowSoft` (élévation/hover), sans teinte orange (la teinte orange est gardée seulement sur `shadowButton`, signature CTA).
- `radius {card:16, control:12, pill:999}` (**nouveau** — le nouveau code s'y réfère).

**Recette « premium » d'une carte** : `background: BRAND.surface` + `border 1px BRAND.border` + `boxShadow: BRAND.shadowCard` ; au survol (éléments cliquables) → `shadowSoft` + `translateY(-1px)`. Le canevas crème (`bg`) fait ressortir les cartes blanches.

**Sidebar admin** (`(admin)/layout.tsx`) : `NAV_GROUPS` (Pilotage / Configuration / Organisation / Système / Outils) — chaque item porte un composant **`LucideIcon`** (plus de string emoji). Rendu : titre de groupe gris capitales, items en `<Link>` avec **pastille active arrondie** (`orangeTint` + `radius 10`, fini le filet gauche 3px). Rail en `surface` (blanc) sur canevas crème.

### Code References
- `packages/brand/src/brand.ts` — tokens v3 (`font` Inter, `bg`/`surface`/`bgSubtle`, `shadowCard`/`shadowSoft`/`shadowButton`, `radius`).
- `apps/{admin,operator,backoffice}/src/app/layout.tsx` — `Inter({ variable: '--font-sans' })`.
- `apps/{admin,operator,backoffice}/src/app/globals.css` — body font/canevas/couleur.
- `apps/admin/src/app/(admin)/layout.tsx` — `NAV_GROUPS`, icônes Lucide, pastille active.
- `apps/admin/src/app/(admin)/events/page.tsx` — titre « Événements & configuration » + description grise.
- `apps/admin/src/app/(admin)/dashboard/page.tsx` — Lucide (`RefreshCw`/`ChevronRight`/`Building2`/`Lock`/`CalendarDays`), `KpiCard`/`EventRow`/`InfoCard` en `surface`+`shadowCard`.

### Dependencies
- `lucide-react@^1.x` (3 apps). **Vérifié authentique** : `require.resolve` → registry npm officiel, `repository: lucide-icons/lucide`, `homepage: lucide.dev`, licence ISC. Par mi-2026 lucide-react est en 1.x (cadence de release élevée), d'où le `^1.17.0` qui peut surprendre.
- Inter via `next/font/google` (déjà présent, comme Fredoka avant). Aucune autre dépendance.

### Tests and Verification
- Admin / Operator / Backoffice : `typecheck` exit 0 · `lint` 0.
- Aucune migration, aucun fichier backend touché.

### Risks and Safe Change Rules
- **Plus de `var(--font-fredoka)`** : tout passe par `--font-sans`. Ne pas réintroduire Fredoka sur les dashboards.
- **Ombres neutres** : ne pas recréer des `boxShadow` orangés sur les cartes (effet « IA générique »). L'orange reste sur le CTA (`shadowButton`) uniquement.
- **`surface` vs `bg`** : cartes = `surface` (blanc) ; page = `bg` (crème). Ne pas mettre une carte en `bg` (elle disparaît sur le canevas).
- **Icônes = composants** : `NAV_GROUPS[].icon` est un `LucideIcon` (PascalCase), pas une string. Pour ajouter un item, importer l'icône depuis `lucide-react`.
- **`ink`/`surface`/tokens partagés** : un changement dans `brand.ts` touche les 3 apps — vérifier admin + operator + backoffice.

### Debugging Notes
- Icône de menu absente / erreur de build : le nom n'existe pas dans `lucide-react` (vérifier la casse exacte, ex. `MonitorSmartphone`, `CalendarDays`).
- Cartes « plates » (sans relief) : `boxShadow: BRAND.shadowCard` manquant, ou carte posée sur `surface` au lieu de `bg` (pas de contraste).
- Police encore Fredoka après bascule : `--font-fredoka` résiduel dans un `globals.css` ou un composant ; tout doit pointer `--font-sans`. Redémarrer le dev server (hot-reload de `next/font`).

### Lieu — modèle « 1 club = 1 lieu » (IA)
Décision produit : un club gère **un seul lieu** (stade/patinoire), mais **plusieurs buvettes/stands** dedans (cf. wizard multi-buvettes). Conséquence dans le panel manager :
- La section **« Lieux »** est **retirée du menu** ; le lieu vit dans **« Organisation »** (`organizations/[id]`) comme une carte (nom + adresse + fuseau). Create si absent, sinon `apiUpdateVenue` (`PATCH /organizations/:orgId/venues/:id`, endpoint backend préexistant).
- Le **formulaire d'événement** n'a plus de champ « Venue ID (UUID) » : il **résout le lieu automatiquement** via `apiGetVenues` — 0 lieu → invite vers Organisation + submit désactivé ; 1 lieu → affichage lecture seule + `venueId` auto ; >1 → `<select>` (cas multi-sites résiduel).
- `/venues` ne fait plus que **rediriger** vers Organisation.
- **Le data model n'a PAS changé** : `Event.venueId` reste requis, `Org → N Venues` reste possible (white-label multi-sites) ; seule la **présentation** change pour coller au cas mono-lieu.
- **Doublons de lieux (résolu)** : la base démo avait accumulé 4 « Patinoire des Spartiates ». Cause réelle = `demo-setup/page.tsx` (et le wizard) créaient un venue à chaque run. **Corrigé** : les deux réutilisent maintenant le venue existant de l'org (`apiGetVenues` → `apiUpdateVenue`, sinon `apiCreateVenue`). Données consolidées en 1 lieu via transaction SQL (events repointés, doublons supprimés). **Piège ops** : `docker exec` veut `-i` pour lire un heredoc sur stdin (sinon psql ne reçoit rien et la transaction ne s'exécute pas).

## [2026-06-08] Section « Buvettes » (config club-level + rattachement événement)

### What Was Built
Une **section menu « Buvettes »** dans l'admin. Modèle déjà en place (`Supplier` = niveau organisation ; `Event ↔ Supplier` M:N via `eventSupplier`) ; il manquait juste l'IA : les buvettes ne se créaient que dans le wizard ou la fiche événement, sans vue d'ensemble. Désormais : config **une fois** au niveau club, puis **rattachement** à chaque événement.

- **Liste** (`suppliers/page.tsx`, nouveau) : `apiGetSuppliers` + `apiCreateSupplier` ; cartes premium (`surface`/`shadowCard`, icône `Store`, badge de statut). 
- **Détail** (`suppliers/[id]`, enrichi) : carte **Réglages** (nom/zone → `apiUpdateSupplier` ; statut OPEN/PAUSED/CLOSED/OFFLINE → `apiUpdateSupplierStatus`) + carte **Rattacher à un événement** (`apiGetEvents` dropdown → `apiAttachSupplier`). La gestion produits/catégories/prix était déjà là.
- Nav : item « Buvettes » (`Store`) dans le groupe Configuration.

### Code References
- `apps/admin/src/lib/api/admin-client.ts` — `apiUpdateSupplier` (`PATCH /organizations/:orgId/suppliers/:id`), `apiUpdateSupplierStatus` (`PATCH /…/:id/status`, body `{status}`). Endpoints backend **préexistants**.
- `apps/admin/src/app/(admin)/suppliers/page.tsx` (liste) · `suppliers/[id]/page.tsx` (détail) · `(admin)/layout.tsx` (nav).

### Risks and Safe Change Rules
- **Buvette = Supplier (org-level)**, pas par événement. Ne pas dupliquer une buvette par événement — on la **rattache** (eventSupplier). Le wizard/démo-setup doivent **réutiliser** une buvette existante plutôt que d'en créer une (sinon doublons, cf. « Buvette Nord » ×4 en base démo).
- `SupplierStatus` : `OPEN | PAUSED | CLOSED | OFFLINE`. Toute nouvelle valeur doit être ajoutée au mapping `STATUS_STYLE`/`STATUS_OPTIONS` (liste + détail).
- **Zéro backend** : le CRUD fournisseur (+ statut + Stripe onboarding) existait déjà. Ne pas réimplémenter.

### Debugging Notes
- « Rattacher » échoue : la buvette est probablement **déjà rattachée** à cet événement (l'attache est idempotente côté contrat mais l'API renvoie une erreur si doublon) — message affiché à l'utilisateur.
- Liste de buvettes avec doublons : dette de données démo (runs répétés). La consolidation se fait en SQL (repointer `eventSupplier`/`product` puis supprimer), pas dans l'UI.

## [2026-06-15] Fondation push Expo (Phase 18)

- `backend/src/modules/notifications/` : `ExpoPushService` (envoi via `https://exp.host/--/api/v2/push/send`, batches 100, renvoie `{sent,failed,invalidTokens}` — purge les `DeviceNotRegistered`), `PushTokensService` (upsert par jeton unique, `tokensForUsers`, `purgeInvalid`), `PushTokensController` (`POST`/`DELETE /push-tokens`, auth JWT). `NotificationsModule` **exporte** `ExpoPushService` + `PushTokensService` pour C1/C2/C3.
- Modèle `PushToken` (table `push_tokens`, FK user cascade). Appliqué d'abord en SQL direct (drift PK) ; **rattrapé** par la migration versionnée `20260607_phase15_notifications_referral` (créée 2026-06-24) — une base neuve la crée via `prisma migrate deploy`.
- ⚠️ **Mobile = bare RN** : pas d'`expo` installé. Pour activer : installer les modules Expo + `expo-notifications`, config FCM/APNs, rebuild natif, puis appeler `apiRegisterPushToken` après login. Les méthodes API mobile existent déjà.
### C1/C2/C3 (livrés sur la fondation)
- **C1** `OrderNotificationsService` : lit `app.notifications` (app-settings org), envoie un push par transition. Hook **fire-and-forget** dans `OrdersService.transition` (jamais bloquant). Config éditée via page admin `/notifications` (API app-settings). Specs orders : ajouter un mock provider `OrderNotificationsService` dans les `TestingModule`.
- **C2** `ScheduledPush` (table `scheduled_pushes`) + `ScheduledPushService` avec `@Cron(EVERY_MINUTE)` (via `ScheduleModule.forRoot()` dans AppModule). Audience = jetons des users ayant commandé dans l'org/event. Page admin `/campaigns`.
- **C3** `kind=DISCOUNT_CAMPAIGN` + `discountPercent` : push d'annonce auto à l'heure. ⚠️ **La remise n'est PAS encore appliquée au prix** — le pricing est figé au checkout (`cartItem.priceSnapshotCents` == montant Stripe) ; toute remise doit se brancher dans `cart.service` au moment du checkout/PaymentIntent, sinon l'invariant `order.total == intent.amount` casse (refus de création de commande). Suivi dédié.
- ⚠️ Après tout changement de schéma : backend arrêté → `prisma generate` → relancer (DLL Windows).

---

## [2026-06-15] Bloc B + C4 — pages app, points de retrait, créneaux, parrainage exploitant

### Pages multiples (B1)
- Modèle : `HomeAppearance.pages: AppPage[]` (`{id,name,cards}`), action carte `'page'` (`pageId`). Les liens externes utilisent `'url'`.
- Admin `appearance/page.tsx` : `CardEditor` extrait et réutilisé (accueil + pages) ; helpers `updateCards(pageId|null, fn)`. Le `null` cible la home, sinon une page.
- Mobile `event-home.screen.tsx` : `AppearanceHome` a un état `currentPageId` ; une carte `'page'` navigue en interne, les autres délèguent à `handleCardAction`.

### Points de retrait 1–4 (B2)
- `PickupPointsService.create` plafonne à 4 par `supplierId` (scopé `eventId` si fourni). `remove()` refuse si des `order.pickupPointId` pointent dessus. DELETE `/organizations/:orgId/pickup-points/:id`.

### Créneaux (B3)
- Aucune limite backend (`SlotsService.create` ne cap pas). Le générateur en lot est **côté admin** (boucle de POST), pas un endpoint dédié.

### Parrainage exploitant (C4)
- `Supplier.isExternal` + `referralCode @unique`. Code `BE-XXXXXX` (alphabet sans I/O/0/1). Endpoints : `POST /suppliers/:id/referral` (régénère, marque externe), `GET /suppliers/referral/:code` (lookup, exige membership de l'org propriétaire).
- ⚠️ **Migration** : appliquée d'abord en `ALTER TABLE` SQL direct (drift PK pré-existant rend `prisma migrate dev` dangereux), puis **rattrapée** par la migration versionnée `20260607_phase15_notifications_referral` (`suppliers.is_external` + `referral_code`). Une base neuve les crée via `migrate deploy`. Après tout changement de schéma : arrêter le backend (DLL Windows verrouillé) → `prisma generate` → relancer.

---

## [2026-06-08] « Apparence de l'app » v2 — Flaix, Jost, réordonnancement, wording optionnel

### What Was Added
Spec client complète pour le configurateur d'écran d'accueil.

**Nouveaux champs / comportements :**
- `flaixTakeover: boolean` (défaut `false`) — si `true`, l'app masque l'interface standard et affiche un écran « Plan du lieu » (intégration Flaix Phase 11.5). Côté admin : carte **Intégration Flaix** avec toggle pill animé.
- **Réordonnancement** : `moveCard(id, dir: -1|1)` swap par index immutable ; boutons ▲/▼ sur chaque ligne.
- **Wording optionnel** : `title` peut être vide (icône ou image seule) ; `PhonePreview` masque le div texte si vide.
- **Police Jost** : `apps/admin/src/app/layout.tsx` charge Jost via `next/font/google` (variable `--font-jost`) ; utilisée dans `PhonePreview` pour le sous-titre.
- **Normalisation** : `flaixTakeover ?? false` dans le bloc chargement de la config.

**Mobile :**
- `HomeAppearance.flaixTakeover?: boolean` dans `mobile-api.ts`.
- `event-home.screen.tsx` : early return placeholder si `flaixTakeover === true`.

---

## [2026-06-08] « Apparence de l'app » — configurateur d'écran d'accueil white-label (boucle fermée)

### What Was Built
Un **constructeur d'écran d'accueil** pour l'app cliente, piloté depuis le dashboard (cahier des charges client : logo centré → titre MAJUSCULE → sous-titre minuscule → grille de cartes ; cartes texte/icône/image ; presets par type de lieu).

**Modèle (config JSON, app-settings clé `app.appearance.home`, scope ORGANIZATION) :**
- `header { showLogo, title, subtitle, titleColor, subtitleColor }`
- `theme { primaryColor, textColor, iconColor, background, columns: 1|2, cardSize: sm|md|lg }`
- `cards[] { id, title, icon (clé Lucide ou '' = texte seul), iconColor?, imageUrl?, textColor?, action }`
- `action { type: none|supplier|orders|scan|url, supplierId?, url? }`
- `flaixTakeover: boolean` (ajouté v2 — voir entrée ci-dessus)

**Chaîne complète (dashboard → backend → app) :**
1. **Admin** `(admin)/appearance/page.tsx` — éditeur + **aperçu live** (maquette téléphone) ; presets Stade/Entreprise/Festival ; charge les buvettes (`apiGetSuppliers`) pour le sélecteur d'action.
2. **Backend** `public-events.controller.ts` — `GET /public/events/:id` joint `branding` (event→org primaryColor/logoUrl) + `appearance` (app-setting de l'org).
3. **Mobile** `event-home.screen.tsx` — `AppearanceHome` rend le gabarit si `event.appearance` existe (sinon repli sélection de stand) ; `handleCardAction` mappe l'action → navigation (`supplier`→SupplierCatalog, `scan`→QRScanner, `url`→Linking).

### Code References
- `apps/admin/src/app/(admin)/appearance/page.tsx` (éditeur), `(admin)/layout.tsx` (nav Palette).
- `backend/src/modules/events/public-events.controller.ts` (`findEvent` : `branding` + `appearance`).
- `apps/mobile/src/lib/api/mobile-api.ts` (types), `apps/mobile/src/screens/event-home.screen.tsx` (`AppearanceHome`, `handleCardAction`).

### Risks and Safe Change Rules
- **Backward-compat de la config** : l'éditeur **normalise** au chargement (header/theme/cards par défaut si absents). Toute évolution du modèle doit rester tolérante aux configs anciennes (Stripe-like : ne pas casser un JSON existant).
- **Cartes icône côté app** : pas encore rendues en RN (pas de lib d'icônes). Le **Stade** (texte) marche ; corporate/festival (icônes) → v2 avec `lucide-react-native` + `react-native-svg` (natif, rebuild requis).
- **`@next/next/no-img-element`** n'est pas dans la config eslint admin → ne pas mettre de directive `eslint-disable` pour cette règle.

### Debugging Notes
- L'app affiche la sélection de stand au lieu du gabarit : `event.appearance` est `null` (le club n'a rien sauvegardé) ou le backend sert l'ancien code (relancer `start:dev`).
- Endpoint public sans `branding`/`appearance` : backend pas relancé (NestJS doit recompiler) — vérifier `curl /public/events/:id`.
- Backend DOWN après arrêt de Docker : le process Node crashe (perte connexion Postgres) ; relancer `pnpm --filter @break-eat/backend start:dev` (les conteneurs Docker et le process Node sont distincts).

---

## [2026-07-25] Phase mobile 16→18 — Découverte lieux, Backoffice, Vercel, EAS, Plan buvettes

### What Was Built
Le pivot app mobile, en trois blocs :
1. **Découverte des lieux géolocalisée** (Phase 16) : écran `venue-discovery` branché sur `GET /public/venues` (recherche texte + tri par proximité, rayon 10 km, lieux privés masqués côté serveur).
2. **Build livrable** (Vercel web + iOS EAS interne) : migration Netlify→Vercel, typographie Raleway, et surtout la résolution d'une série de crashs iOS au démarrage.
3. **Plan des buvettes par lieu** (Phase 18) : champ `Venue.buvettePlanUrl` (validé URL http(s)), exposé à l'app, affiché via un viewer plein écran zoomable, sur la carte du lieu et sur la confirmation de commande.

### Why It Was Built
- L'app devient la **porte d'entrée du click-and-collect** : il fallait de vraies données de lieux (pas des placeholders) et un chemin de navigation réel (Flaix ou événement).
- Le **plan des buvettes** répond à un besoin terrain : le client doit localiser où récupérer sa commande dans un stade.
- Les **crashs iOS** venaient de contraintes de packaging (double React via le hoist pnpm, modules natifs eager) qui devaient être neutralisées sans quoi l'app se fermait après le splash.

### How It Works
1. **Écran Lieux** : au montage, `requestLocation({ silent: true })` demande la position ; un `useEffect` débouncé (300 ms) sur `[query, coords]` appelle `apiSearchVenues({ q, lat, lng, radiusKm: 10 })`. États `loading`/`error`/`vide` gérés. Chaque lieu → `openVenue` : `flaixEnabled` ⇒ `FlaixOrder`, sinon `currentEventId` ⇒ `EventHome`, sinon alerte « Bientôt ».
2. **Backend `/public/venues`** : filtre `status=ACTIVE` + recherche `q` (nom/adresse/searchTerms), calcule la distance Haversine si `lat`/`lng`, écarte hors rayon, masque les lieux dont aucun événement n'est accessible, renvoie `buvettePlanUrl`.
3. **Plan des buvettes** : `BuvettePlanViewer` ouvre l'image dans un `Modal` plein écran ; le zoom natif iOS passe par une `ScrollView` (`maximumZoomScale`+`pinchGestureEnabled`).
4. **Packaging** : l'entrée livrée est `index.expo.js` → `App.expo.tsx` ; `metro.config.js` force une copie unique de React ; le `crash-guard` transforme toute erreur de démarrage en écran lisible.

### Code References
- apps/mobile/src/screens/venue-discovery.screen.tsx:76 — `loadVenues` (appel `apiSearchVenues`, gestion loading/error).
- apps/mobile/src/screens/venue-discovery.screen.tsx:97 — `useEffect` débouncé (recherche + rechargement quand la position arrive).
- apps/mobile/src/screens/venue-discovery.screen.tsx:104 — `openVenue` (routage Flaix > événement > « Bientôt »).
- apps/mobile/src/screens/venue-discovery.screen.tsx:167 — rendu de la section « Lieux près de toi » (loading/erreur/vide/liste).
- apps/mobile/src/lib/api/mobile-api.ts:220 — interface `PublicVenue` (dont `buvettePlanUrl`, `currentEventId`, `distanceKm`).
- apps/mobile/src/lib/api/mobile-api.ts:240 — `apiSearchVenues` (construction de la query).
- apps/mobile/src/lib/api/mobile-api.ts:119 — `PublicEvent.venue.buvettePlanUrl` (chemin « après commande »).
- apps/mobile/src/components/buvette-plan-viewer.tsx:27 — composant `BuvettePlanViewer`.
- apps/mobile/src/components/buvette-plan-viewer.tsx:49 — `maximumZoomScale` (pinch-zoom iOS).
- backend/src/modules/venues/public-venues.controller.ts:71 — `buvettePlanUrl: true` dans le `select`.
- backend/src/modules/venues/public-venues.controller.ts:125 — `buvettePlanUrl` dans la sortie API.
- backend/src/modules/venues/public-venues.controller.ts:159 — `haversineKm` (distance).
- backend/src/modules/venues/dto/create-venue.dto.ts:63 — `@IsUrl({ protocols: ['http','https'], require_protocol: true })` ; ligne 68 le champ `buvettePlanUrl?`.
- backend/src/modules/venues/dto/update-venue.dto.ts:59 — même validation URL (update).
- backend/prisma/schema.prisma:314 — `buvettePlanUrl String? @map("buvette_plan_url")`.
- backend/prisma/migrations/20260725_phase18_venue_buvette_plan/migration.sql:1 — `ALTER TABLE venues ADD COLUMN buvette_plan_url`.
- backend/src/modules/backoffice/backoffice.controller.ts:35 — `@Roles(GlobalRole.SUPER_ADMIN)` (garde du back office).
- apps/mobile/index.expo.js:25 — `registerRootComponent(Root)` (module « main » attendu par l'AppDelegate).
- apps/mobile/App.expo.tsx:87 — `useFonts` (les 2 copies de React faisaient planter ici : `useState of null`).
- apps/mobile/App.expo.tsx:141 — `EventHomeStub` (les écrans caméra/live sont stubbés dans l'entrée livrée).
- apps/mobile/metro.config.js:17 — `FORCED_SINGLETONS` ; ligne 26 le `resolveRequest` qui force react/react-dom/react-native depuis apps/mobile.
- apps/mobile/vercel.json:7 — `rewrites` SPA (fallback index.html).
- apps/mobile/scripts/fix-web-assets.cjs:62 — déplacement des assets `.pnpm` → `/vendor` (hôte statique).

### Data Flow
`venue-discovery` (query + coords) → `apiSearchVenues` → `GET /public/venues?q=&lat=&lng=&radiusKm=` → `PublicVenuesController.search` (Prisma `venue.findMany` + filtrage accès + Haversine) → `PublicVenue[]` (dont `buvettePlanUrl`) → rendu des cartes. Tap carte → `FlaixOrder`/`EventHome`. Tap « Plan des buvettes » → `BuvettePlanViewer` (image `buvettePlanUrl`). Parcours de commande : `event.venue.buvettePlanUrl` → `initCart` → `cart.store.venueBuvettePlanUrl` → params `OrderConfirmation` → bouton plan.

### Dependencies
- Interne : `@lib/api/mobile-api`, `@lib/hooks/use-user-location`, `@lib/alert`, `@components/buvette-plan-viewer`, module backend `venues`, `backoffice`, `notifications`.
- Externe : `@react-navigation/*`, `react-native` (Modal/ScrollView/ActivityIndicator), `class-validator`/`class-transformer` (`IsUrl`/`Transform`), Prisma.

### Tests and Verification
- `backend` : `jest public-venues backoffice --runInBand` → **16/16** (backoffice spec corrigé : mocks `ExpoPushService`/`PushTokensService`/`ScheduledPushService`).
- `pnpm typecheck` backend/admin/mobile → **0**. `pnpm lint` mobile + fichiers admin ciblés → **0 warning** (non-null assertions + eslint-disable inutile retirés).
- `npx prisma validate` → OK. `pnpm --filter @break-eat/mobile build:web` → OK.
- Vérif preview web : l'écran Lieux affiche loading → état d'erreur propre quand le backend est hors ligne (pas de crash, favoris OK).

### Risks and Safe Change Rules
- **NE PAS retirer** `metro.config.js` `resolveRequest` (singletons React) : réintroduit le crash `useState of null`.
- Modifier l'UI/nav **dans `App.expo.tsx`** (c'est l'entrée livrée) ; `App.tsx`/`root-navigator.tsx` ne sont pas packagés.
- `buvettePlanUrl` accepte uniquement http(s) : une image locale/`data:` sera rejetée (400). Vide → `null` (via `@Transform`), nécessite `transform: true` sur le `ValidationPipe` (actif dans `main.ts`).
- « À venir » (`UPCOMING`) reste un placeholder : pas d'endpoint « événements à venir ». Les favoris sont locaux (pas de persistance backend).

### Debugging Notes
- Écran Lieux vide alors que des lieux existent : géoloc active mais lieux **sans coordonnées** → masqués quand la position est connue (filtre rayon). Vérifier `latitude`/`longitude` en base.
- « Impossible de charger les lieux » : backend hors ligne (cf. Railway en pause) — détail réel dans `console.warn('apiSearchVenues a échoué', …)`.
- Crash après splash en natif : suspecter une 2ᵉ copie de React (grep de la version parasite dans le bundle `expo export:embed`) ou un module natif eager ; le `crash-guard` affiche la stack à l'écran.

---

## [2026-08-10] Phase 19 — État live des commandes + « Je suis arrivé »

### What Was Built
Deux blocs côté parcours client :
1. **État live** dans « Mes commandes » : le statut de chaque commande est résumé en 3 étapes visibles (Reçue → Préparation → Prête), coloré (orange en préparation, vert quand prête), avec le **créneau de retrait** affiché à côté et un rafraîchissement automatique.
2. **« Je suis arrivé »** : le client signale sa présence au point de retrait depuis l'app ; la carte de sa commande se met à pulser sur le board de la buvette.

### Why It Was Built
- Le client ne savait pas où en était sa commande sans ouvrir un écran de suivi séparé (lui-même stubbé dans le build livré).
- En rush, la buvette ne sait pas qui est physiquement devant le comptoir : préparer en priorité une commande dont le client attend évite les plats qui refroidissent et la file qui s'allonge.

### How It Works
1. `OrderHistoryScreen` charge `GET /orders`, mappe chaque statut backend sur une des 3 phases client, et **ne sonde toutes les 10 s que s'il reste au moins une commande en cours** (une liste 100 % terminée est figée — batterie/réseau).
2. Le backend expose le créneau de la commande avec **uniquement les champs utiles au client** ; il reflète une éventuelle réassignation de créneau.
3. « Je suis arrivé » appelle `POST /orders/:id/arrived`. Le serveur horodate `customerArrivedAt`, **ne touche pas au statut** (le cycle de vie reste piloté par la buvette) et émet un événement realtime dédié.
4. Le board opérateur reçoit `customer_arrived`, met à jour la commande en place (quelle que soit sa colonne) et la carte pulse.

### Code References
- backend/prisma/schema.prisma:626 — `Order.customerArrivedAt` (horodatage, pas booléen : permet de trier par ancienneté d'attente).
- backend/src/modules/orders/orders.service.ts:476 — `markCustomerArrived` : propriété, statuts autorisés, idempotence, émission.
- backend/src/modules/orders/orders.controller.ts:95 — route `POST /orders/:id/arrived`.
- backend/src/modules/orders/orders.controller.ts:46 — `CUSTOMER_SLOT_SELECT` : champs de créneau exposés au client (`capacity`/`currentLoad` restent internes).
- backend/src/modules/realtime/realtime.service.ts:117 — `emitCustomerArrived` (événement dédié + ciblage organisation/event/supplier).
- backend/prisma/migrations/20260728_phase19_order_customer_arrived/migration.sql:1 — ajout de `customer_arrived_at`.
- apps/mobile/src/screens/order-history.screen.tsx:26 — `LIVE_POLL_MS` (cadence du suivi live).
- apps/mobile/src/screens/order-history.screen.tsx:48 — `STATUS_UI` : mapping statut backend → phase/couleur/libellé.
- apps/mobile/src/screens/order-history.screen.tsx:109 — `markArrived` : maj optimiste + rollback si l'appel échoue.
- apps/mobile/src/screens/order-history.screen.tsx:290 — `pickupLabel` : créneau, label du club, ou « dès que prête ».
- apps/operator/src/hooks/useDashboard.ts:105 — réducteur `CUSTOMER_ARRIVED` (horodate la commande où qu'elle soit dans le board).
- apps/operator/src/components/OrderCard.tsx:67 — bascule visuelle `arrived` (bordure + classe de pulsation).
- apps/operator/src/app/globals.css:23 — keyframes `breakeat-arrived-pulse` + neutralisation sous `prefers-reduced-motion`.

### Data Flow
`OrderHistoryScreen` → `GET /orders` (avec `slot`) → cartes colorées. Bouton → `POST /orders/:id/arrived` → `orders.service` écrit `customerArrivedAt` → `realtime.service` émet `customer_arrived` → socket opérateur → `useDashboard` réducteur → `OrderCard` pulse. Le statut de la commande ne circule pas dans ce flux : il n'est pas modifié.

### Dependencies
Interne : `orders`, `realtime`, store `cart`, `lib/alert`, `lib/api/mobile-api`. Externe : `socket.io` (opérateur), `react-native` (Animated, Switch), Prisma.

### Tests and Verification
- `jest orders realtime` → **107/107**.
- Bout en bout (backend local + preview web) : PAID → PREPARING → READY **sans action utilisateur** (poll 10 s) ; couleurs mesurées dans le DOM `rgb(252,64,2)` (orange) et `rgb(22,163,74)` (vert) ; créneau « Retrait 16:34 – 16:54 » ; clic → badge + `customer_arrived_at` persisté en base ; 2ᵉ POST → même horodatage ; commande `PICKED_UP` → **400**.

### Risks and Safe Change Rules
- **Ne pas remplacer `customer_arrived` par `order_updated`** : le board applique une maj optimiste sur `nextStatus` et ignorerait un événement sans changement de statut.
- « Je suis arrivé » **ne doit jamais changer le statut** : le cycle de vie appartient à la buvette (state machine).
- Ajouter un champ au créneau exposé au client passe par `CUSTOMER_SLOT_SELECT` — ne pas renvoyer l'objet `slot` entier (`capacity`/`currentLoad` sont des données d'exploitation).
- Le poll s'arrête quand toutes les commandes sont terminées : si l'on ajoute un statut « en cours », l'ajouter aussi à `isLive`, sinon le suivi se fige.

### Debugging Notes
- Carte qui ne pulse pas : vérifier que `customer_arrived` est bien dans la liste d'écoute du socket-client, puis que `customerArrivedAt` remonte dans le payload dashboard (il transite via le spread des champs scalaires de `Order`).
- « Signalement impossible » côté app : le détail réel est dans `console.warn('apiMarkArrived a échoué', …)` ; l'UI est volontairement revenue à l'état précédent (rollback).

---

## [2026-08-11] Phase 20 — Programme de fidélité (gain + utilisation)

### What Was Built
Un programme de points **activable par le club** : le client cumule des points sur ses commandes et peut les convertir en réduction au paiement. Configuration et taux réglés depuis le back-office, solde et registre côté backend, affichage et utilisation dans l'app.

### Why It Was Built
Demande client : fidéliser sans dépendre d'un prestataire tiers, chaque club restant libre d'activer ou non le programme et de fixer sa générosité. Implémentation **réelle** (le branchement Stripe viendra ensuite) pour que la logique d'argent soit correcte dès maintenant plutôt que rétrofitée.

### How It Works
1. **Configuration** — le club active le programme sur son **lieu** et fixe deux taux : points gagnés par euro, valeur d'un point en centimes.
2. **Gain** — à la **récupération** de la commande (`PICKED_UP`), les points sont calculés sur le montant **réellement payé** (remise déduite) et crédités. Une commande annulée avant retrait ne rapporte rien.
3. **Utilisation** — le client choisit des points sur son panier ; le serveur enregistre une **intention** (nombre de points) et recalcule la remise à chaque lecture, plafonnée au montant du panier.
4. **Commande** — la remise et les points sont **figés** au moment de la création de la commande, et le débit est écrit **dans la même transaction**.

### Code References
- backend/prisma/schema.prisma:320 — `Venue.loyaltyEnabled` + taux (configuration **par lieu**).
- backend/prisma/schema.prisma:1071 — `LoyaltyAccount` (solde **par organisation** ; `balance` = cache du registre).
- backend/prisma/schema.prisma:1094 — `LoyaltyTransaction` + `@@unique([orderId, kind])` (garde-fou d'idempotence).
- backend/prisma/migrations/20260728_phase20_loyalty/migration.sql:1 — types `UUID`/`gen_random_uuid()` (convention des tables existantes).
- backend/src/modules/loyalty/loyalty.service.ts:117 — `pointsForAmount` (arrondi **inférieur** : jamais un point non entièrement gagné).
- backend/src/modules/loyalty/loyalty.service.ts:128 — `discountForPoints` (plafonnement au panier + ne consomme que les points nécessaires).
- backend/src/modules/loyalty/loyalty.service.ts:153 — `earnForOrder` (crédit idempotent, absorbe P2002).
- backend/src/modules/loyalty/loyalty.service.ts:205 — `redeemForOrderTx` (débit **dans** la transaction appelante + vérification du solde).
- backend/src/modules/orders/orders.service.ts:445 — `awardLoyaltyPoints` (déclenché à `PICKED_UP`, non bloquant).
- backend/src/modules/orders/orders.service.ts:155 — **contrôle défensif Stripe recalculé sur le total remisé** (point sensible, voir Risks).
- backend/src/modules/cart/cart.service.ts:593 — `setRedeemedPoints` (intention + validations).
- backend/src/modules/cart/dto/redeem-points.dto.ts:1 — bornes d'entrée (entier ≥ 0).
- apps/mobile/src/screens/checkout.screen.tsx:53 — `maxUsablePoints` (borné par le solde ET par la note).
- apps/admin/src/app/(admin)/organizations/[id]/page.tsx — bloc d'activation + taux (bornes ≥ 1).

### Data Flow
Admin → `PATCH /organizations/:orgId/venues/:venueId` (config sur le lieu). App → `GET /loyalty/venues/:venueId/me` (programme + solde en un appel ; l'app ne manipule jamais d'`organizationId`). Paiement → `PATCH /carts/:id/loyalty-points` (intention) → `computeView` recalcule remise et total → `demoCheckout` / `createFromPaymentIntent` figent `discountCents`/`pointsRedeemed`, créent la commande **et** débitent les points dans la même transaction. Récupération → `transition(PICKED_UP)` → `earnForOrder` crédite et renseigne `Order.pointsEarned`.

### Dependencies
Interne : `cart`, `orders`, `venues`, `realtime` (indirect). Externe : Prisma (transactions, contrainte d'unicité), `class-validator`. Aucune dépendance ajoutée.

### Tests and Verification
- `jest` complet → **336/336** (3 specs reçoivent `loyaltyDisabledProvider` : leurs assertions financières restent inchangées).
- Bout en bout sur backend local : activation via l'API admin (2 pts/€, 1 c/point) ; commande 250 c récupérée → **+5 pts** et `Order.pointsEarned = 5` ; panier 500 c avec 5 pts → remise 5 c → **payé 495 c**, solde 5 → 0 ; 9999 pts avec solde 0 → **400** ; points négatifs → **400** ; registre = 1 EARN + 1 REDEEM et **`balance` == somme du registre**.
- ⚠️ **Non vérifié visuellement** : la section « Mes points » de l'écran de paiement — `EventHome` est stubbé dans `App.expo.tsx`, le parcours d'achat n'est pas atteignable en preview web.

### Risks and Safe Change Rules
- **Contrôle défensif Stripe** : `createFromPaymentIntent` compare le total de la commande au montant encaissé. Ce contrôle porte sur le **total remisé** — le repasser sur le sous-total ferait **refuser toute commande utilisant des points**. Si la config du club change entre le checkout et le webhook, l'écart est détecté et la commande refusée : c'est **volontaire** (échec sûr plutôt qu'écart financier).
- **Le débit doit rester dans la transaction** de création de commande : sinon points perdus sans commande, ou remise accordée sans débit.
- **Ne jamais écrire `balance` sans écrire le registre** (et inversement) : le registre est la source de vérité, `balance` n'est qu'un cache.
- **Ne pas retirer `@@unique([orderId, kind])`** : c'est le seul garde-fou contre un double crédit lors d'un rejeu de transition.
- Créditer au paiement plutôt qu'à la récupération ferait gagner des points sur des commandes annulées avant retrait.
- Les taux sont bornés à ≥ 1 côté DTO et côté UI : un taux nul rendrait le programme silencieusement inopérant.

### Debugging Notes
- Solde qui semble faux : comparer `loyalty_accounts.balance` à `SUM(loyalty_transactions.points)` du compte — ils doivent être **égaux**. Un écart signale une écriture hors transaction.
- Commande refusée par le webhook avec « does not match PaymentIntent amount » : la config fidélité du lieu a probablement changé entre le checkout et le webhook (comportement attendu).
- Section « Mes points » invisible dans l'app : `GET /loyalty/venues/:venueId/me` renvoie `enabled: false` (programme non activé sur ce lieu) — ou `venueId` est absent du store panier (renseigné par `initCart` depuis `event.venue.id`).

## [2026-08-11] Phase 21 — Live Activity iOS (socle backend + extension native)

### What Was Built
Le suivi d'une commande sur l'**écran verrouillé** et dans la **Dynamic Island** d'un iPhone. Backend complet et vérifié contre les vrais serveurs Apple ; extension native écrite mais **jamais compilée**.

### Why It Was Built
Le client veut que le spectateur suive sa commande sans rouvrir l'application. Contrainte posée dès la spécification : **événementiel, pas de sondage** — l'état vient de transitions réelles, jamais d'une interrogation périodique.

### How It Works
1. **Démarrage** — l'application crée la Live Activity côté iOS et envoie son jeton au backend (`LiveActivity`).
2. **Mise à jour** — deux sources alimentent le **même pipeline** : les transitions Break Eat (actif) et les webhooks Flaix (prêt, en attente du contrat).
3. **Transport** — appel **direct** à APNs en HTTP/2. Expo Push ne peut pas le faire : Apple exige l'en-tête `apns-push-type: liveactivity` et le topic `<bundleId>.push-type.liveactivity`.
4. **Authentification** — JWT ES256 signé avec le module `crypto` de Node, sans dépendance.

### Code References
- backend/prisma/schema.prisma — `LiveActivity` (+ `LiveActivityStatus`), `FlaixWebhookEvent`.
- backend/src/modules/live-activity/apns.service.ts:114 — `dsaEncoding: 'ieee-p1363'` : **indispensable**, le DER par défaut de Node est rejeté par Apple.
- backend/src/modules/live-activity/apns.service.ts — `checkCredentials` : distingue `403 InvalidProviderToken` (clé fausse) de `400 BadDeviceToken` (clé bonne, jeton factice).
- backend/src/modules/live-activity/flaix-webhook.service.ts:3 — signature HMAC-SHA256 sur le **corps brut**, comparée en temps constant.
- backend/src/config/app.config.ts — bloc `apns` ; `privateKey` restaure les `\n` échappés.
- apps/mobile/plugins/withLiveActivity.js — `NSSupportsLiveActivities`, cible iOS 16.2, et `aps-environment` déduit d'`APP_ENV`.
- apps/mobile/targets/live-activity/ — extension WidgetKit SwiftUI (écran verrouillé + trois vues Dynamic Island).

### Data Flow
Transition de commande **ou** webhook Flaix → `LiveActivityService` → `ApnsService` (HTTP/2, JWT ES256) → APNs → extension WidgetKit. Le webhook est idempotent par `eventId` (contrainte unique, P2002 absorbé) et rejette tout envoi de plus de 5 minutes.

### Tests and Verification
- Client APNs éprouvé **contre les vrais serveurs Apple** via `GET /live-activities/apns-health`.
- Webhook : signature, anti-rejeu, idempotence couverts par `flaix-webhook.service.spec.ts`.
- ⚠️ **L'extension native n'a jamais été compilée.** `expo prebuild -p ios` ne tourne pas sous Windows, et aucun build iOS n'a été lancé. Une Live Activity ne fonctionne ni en simulateur ni dans Expo Go — seul un vrai iPhone la validera.

### Risks and Safe Change Rules
- **`dsaEncoding: 'ieee-p1363'` ne doit pas disparaître** : sans lui, Apple rejette chaque appel avec une erreur cryptographique opaque.
- **La clé `.p8` reste strictement serveur.** Jamais dans le dépôt, jamais dans l'application.
- **Le `.p8` doit tenir sur UNE ligne** dans la variable d'environnement, sauts de ligne échappés en `\n` : `dotenv` ne garde que la première ligne d'une valeur multi-lignes.
- **`APNS_ENV` doit correspondre au type de build.** Un décalage donne `BadDeviceToken` — TestFlight et Ad Hoc utilisent l'APNs de **production**, pas le sandbox.
- **`aps-environment` est déduit d'`APP_ENV`** : une build `preview` (Ad Hoc) doit valoir `production`, sinon la signature de code échoue.
- **Ne jamais accepter un webhook non signé** faute de configuration : `FLAIX_WEBHOOK_SECRET` vide ⇒ refus.

### Debugging Notes
- `apns-health` renvoie « Clé APNs illisible » : le `.p8` a été collé en multi-lignes.
- `403 InvalidProviderToken` : mauvaise clé, mauvais `keyId` ou mauvais `teamId`.
- `400 BadDeviceToken` sur un vrai appareil : décalage `APNS_ENV` / type de build.
- Webhook en 401 alors que le secret est posé : vérifier qu'il transite par `app.config.ts` — les webhooks sont **exclus** du préfixe global `api/v1`.

---

## [2026-08-12] Phase 22 — Lieux ouverts en continu (`Venue.operatingMode`)

### What Was Built
Un lieu porte désormais son **rythme d'exploitation**. En mode `PERMANENT`, Break Eat crée tout seul un **contenant** unique et sans fin qui porte les commandes — un événement au sens technique, invisible et immodifiable. Le wizard saute alors les étapes « Événement » et « Créneaux ». Les statistiques manager gagnent une lecture **par période** (jour / semaine / mois).

### Why It Was Built
Un stade vend par match ; un restaurant, une cantine d'entreprise ou un point de vente d'aéroport vendent tous les jours. Leur imposer un événement daté revenait à en créer un par jour — configuration absurde et source d'erreurs quotidiennes.

**Pourquoi ne pas supprimer `Event`** : `Order.eventId` et `Cart.eventId` sont obligatoires, et huit tables en dépendent (`Cart`, `Slot`, `PickupPoint`, `EventSupplier`, `EventGroup`, `EventOperatorScreen`, `ScheduledPush`, `FlaixDecision`). Le retirer signifiait réécrire le cœur du parcours de commande pour un gain visible nul, puisque personne ne verrait jamais ce contenant. On sépare donc les deux métiers que `Event` cumulait : le **concept commercial** (le match) et le **contenant technique** (là où vivent les commandes).

### How It Works
1. **Création ou bascule** — un lieu passé en `PERMANENT` reçoit son contenant dans la foulée, `ACTIVE` d'emblée : il n'y a personne pour « ouvrir » un restaurant chaque matin.
2. **Invisibilité** — le contenant est écarté des listes d'événements et des statistiques par événement, et refusé par toute mutation.
3. **Exception opérateur** — le poste de préparation le réclame explicitement (`?includePermanent=true`), sans quoi un restaurant n'offrirait aucun tableau de commandes.
4. **Retour arrière** — repasser en `EVENT_BASED` ne supprime jamais le contenant : des commandes y sont rattachées. Il devient dormant.

### Code References
- backend/prisma/schema.prisma:351 — `enum VenueOperatingMode` (EVENT_BASED | PERMANENT).
- backend/prisma/schema.prisma:374 — `Event.isPermanentContainer` (drapeau du contenant).
- backend/prisma/migrations/20260812_phase22_venue_operating_mode/migration.sql:1 — index unique **partiel** `events_permanent_container_per_venue` : un seul contenant par lieu, imposé par la base.
- backend/src/modules/venues/venues.service.ts:65 — `ensurePermanentContainer` (idempotent, absorbe P2002).
- backend/src/modules/venues/venues.service.ts:137 — `findPermanentContainer` (route dédiée pour les outils de configuration).
- backend/src/modules/events/events.service.ts:140 — `guardPermanentContainer` (refuse modification et suppression).
- backend/src/modules/events/events.controller.ts:43 — `?includePermanent=true`.
- backend/src/modules/stats/stats.service.ts:218 — `getPeriodStats` (agrège sur `Order.createdAt`, jamais sur l'événement).
- backend/src/modules/stats/stats.service.ts:323 — `bucketStart` (semaines commençant le **lundi**).
- apps/admin/src/app/(admin)/wizard/page.tsx — `stepsForMode` : le parcours n'est plus une suite de nombres consécutifs.

### Data Flow
Back-office ou dashboard → `PATCH /organizations/:orgId/venues/:venueId` avec `operatingMode` → `ensurePermanentContainer` sur le mode **résultant**. Wizard en mode continu → `GET /organizations/:orgId/venues/:venueId/container` pour récupérer l'`eventId` auquel rattacher buvettes et comptoirs. Statistiques → `GET /organizations/:orgId/stats/periods?granularity=day|week|month`.

### Tests and Verification
- 6 tests sur `ensurePermanentContainer` (création, bascule, mode résultant, P2002 absorbé, vraie panne remontée), 4 sur les gardes du contenant, 7 sur le découpage temporel.
- `jest` complet **445/445** au moment de la livraison.

### Risks and Safe Change Rules
- **Le découpage temporel se fait en mémoire, pas en SQL.** PostgreSQL grouperait en UTC : un service du soir tomberait dans la mauvaise journée. Ne pas « optimiser » en `groupBy` SQL sans gérer le fuseau du lieu.
- **Les tranches vides sont conservées** : un jour sans vente est une information. Les supprimer ferait relier deux dates éloignées sur un graphique comme si la journée n'avait pas existé.
- **Ne pas exposer le contenant dans les écrans de configuration** : un club tenterait de le renommer ou de le clore, et priverait son lieu de son seul point d'ancrage — plus aucune commande possible, sans explication.
- `endAt` du contenant vaut `2099-12-31` : sentinelle lisible, aucune logique ne compare à cette borne (l'ouverture se décide sur `status`).

### Debugging Notes
- « Ce lieu n'est pas ouvert en continu » sur `/container` : le lieu est en `EVENT_BASED`, ou la bascule n'a pas été enregistrée.
- Poste opérateur vide sur un restaurant : vérifier que l'appel porte bien `includePermanent=true`.
- Statistiques par événement vides sur un lieu permanent : **comportement attendu** — utiliser la vue par période.

---

## [2026-08-24] Fiabilité de livraison — le parcours était inatteignable

### What Was Built
Une série de correctifs sans lesquels aucun test en conditions réelles n'était possible. Aucune fonctionnalité nouvelle : uniquement la levée des obstacles qui rendaient l'application inutilisable une fois déployée.

### Why It Was Built
Le client tentait depuis plusieurs sessions de tester son application et n'y parvenait pas. Chaque cause en masquait une autre, avec toujours le même symptôme — un écran vide ou un `Failed to fetch` — ce qui donnait l'impression que rien n'avançait.

### How It Works
**1. Le parcours de commande était un placeholder.** `App.expo.tsx` — le fichier que **toutes** les builds embarquent, web comme natif — enregistrait un `EventHomeStub` à la place de `EventHomeScreen`. Cliquer sur un lieu ouvrait un écran vide. Le vrai écran existait depuis longtemps, jamais relié. C'est aussi ce qui donnait l'impression qu'aucune configuration ne s'enregistrait : le lieu **était** configuré, l'app n'avait aucun écran pour le montrer.

**2. L'application appelait l'IP du poste de développement.** Trois causes empilées : une entrée `CORS_ORIGINS` malformée (deux URL collées par un `/`) ; `expo export` sans `--clear`, Metro servant un bundle en cache où l'ancienne adresse était déjà inlinée ; et la variable absente du projet Vercel.

**3. Les alertes étaient muettes sur le web.** `Alert.alert` de React Native ne fait rien sur `react-native-web`. Sept appels en dépendaient, dont « Email ou mot de passe incorrect » et « Impossible de passer la commande ».

**4. La découverte des lieux avait un troisième chemin.** Sans position **et** sans recherche, aucun filtre ne s'appliquait : l'API renvoyait tout le catalogue.

### Code References
- apps/mobile/App.expo.tsx:50 — `EventHomeScreen` branché (le stub est supprimé).
- apps/mobile/src/lib/config/env.ts:26 — `resolveApiUrl` : **jette** sur une build empaquetée sans `EXPO_PUBLIC_API_URL`, au lieu de retomber sur une IP locale.
- apps/mobile/vercel.json — `build.env` : l'adresse de l'API est gravée, versionnée avec le code (publique par nature).
- apps/mobile/package.json — `build:web` porte `--clear`.
- apps/mobile/app.config.js:54 — Sentry conditionné à `SENTRY_AUTH_TOKEN`, pas à `APP_ENV`.
- backend/src/modules/venues/public-venues.controller.ts:143 — deux chemins de découverte, et un retour vide quand aucun n'est emprunté.
- backend/src/modules/suppliers/suppliers.service.ts:196 — suppression d'un point de retrait, **refusée** si des commandes existent.
- backend/src/modules/events/events.service.ts:332 — suppression d'un événement, même règle ; le message oriente vers l'archivage.
- backend/src/modules/backoffice/backoffice.service.ts — `setUserActive` : archivage réversible, avec deux verrous (pas soi-même, pas le dernier administrateur actif).

### Tests and Verification
- `jest` complet **449/449**.
- Reproduit dans le navigateur, sur l'application **déployée** : la requête d'inscription partait vers `http://192.168.1.133:3000` ; après correction, le bundle contient l'adresse Railway et plus aucune trace de l'IP.
- Chaque origine testée individuellement contre la production pour identifier celle qui manquait dans `CORS_ORIGINS`.

### Risks and Safe Change Rules
- **`--clear` sur `build:web` n'est pas optionnel.** Sans lui, changer une variable d'environnement ne change **rien** au bundle produit : le déploiement réussit tout en servant l'ancienne adresse. C'est le piège le plus coûteux rencontré sur ce projet.
- **Ne jamais remettre de repli silencieux** sur l'adresse d'API. Une panne bruyante au premier écran vaut mieux qu'un test « réussi » qui écrivait ailleurs.
- **Conditionner un plugin de build à un environnement plutôt qu'à sa vraie dépendance** est un piège : Sentry exigeait implicitement un jeton que rien ne rappelait de poser, et faisait échouer toute la compilation Gradle.
- **Toute suppression touchant de l'argent est refusée si des commandes existent.** Archiver conserve ; supprimer ne vaut que pour une erreur de saisie antérieure à la première vente.
- **`Alert.alert` reste un no-op sur le web** : tout nouvel écran doit passer par `src/lib/alert.ts`.

### Debugging Notes
- `Failed to fetch` depuis l'app : vérifier **dans cet ordre** l'adresse gravée dans le bundle (`grep` de l'URL attendue dans `dist/_expo/static/js/web/*.js`), puis l'en-tête `access-control-allow-origin` renvoyé par le backend pour cette origine exacte.
- Un bouton qui « ne fait rien » sur le web : chercher un `Alert.alert` non migré.
- Écran « Lieux » vide : c'est désormais le comportement attendu sans position **et** sans recherche.

## [2026-08-25] Montée Expo SDK 53 → 57 — quand un plugin échoue sans rien casser

### Le déclencheur
Apple a rejeté la soumission TestFlight (ITMS-90725) : le SDK iOS 26 est
obligatoire depuis 2026. Xcode 26 ne compile pas le `fmt` embarqué par React
Native 0.79 (`call to consteval function … is not a constant expression`).
Aucun contournement côté projet. React Native 0.79.6 → 0.86.2.

SDK 57 plutôt qu'un saut minimal en 54 : chaque étape intermédiaire aurait
coûté la même campagne de vérification, pour atterrir sur un socle déjà ancien.

### La leçon : trois ruptures, aucune erreur de compilation

Le danger d'une montée de SDK n'est pas ce qui casse bruyamment — c'est ce qui
continue de « marcher » en ayant cessé de faire son travail.

**1. Une dépendance non déclarée, et une extension qui disparaît.**
`@bacons/apple-targets` fait `require('@expo/plist')` sans le déclarer dans son
manifeste : il comptait sur le hoisting à plat de npm/yarn. Le SDK 53 le
fournissait par transitivité ; le 57 ne le fournit plus. pnpm, qui n'expose que
les dépendances déclarées, le fait échouer — et Expo **ignore un plugin qui
lève** en affichant un simple `Skipping config plugin check`. La build aurait
réussi, sans la cible Xcode de l'extension Live Activity.

Le correctif idiomatique est `packageExtensions` (pnpm-workspace.yaml) : il
ajoute la dépendance manquante au manifeste du tiers, donc dans SON dossier du
magasin. Un hoisting global (`nodeLinker: hoisted`) aurait « marché » aussi —
et c'est précisément ce qui avait cassé Vercel la veille en remontant React
19.0.0 à la racine. Réparer une résolution de module par un aplatissement
global déplace le problème ailleurs.

**2. Une clé de configuration retirée du schéma.**
`splash` n'existe plus à la racine de la config Expo. La clé n'est pas
rejetée : elle est ignorée. L'app aurait démarré sur l'écran blanc par défaut,
logo compris. La configuration ne vit plus que dans le plugin
`expo-splash-screen` — qui n'était même pas installé.

**3. Un `extends` qui ne résout plus.**
`@react-native/typescript-config` 0.86 publie une carte `exports` qui n'expose
plus le chemin profond `/tsconfig.json`. L'`extends` échoue **sans bruit** et
`tsc` repart sur ses défauts : ni `jsx`, ni `esModuleInterop`, ni `lib`. Le
symptôme est spectaculaire (`Cannot find global value 'Promise'`, `--jsx is not
set` partout) mais la cause n'a rien à voir avec le code. Le spécificateur nu
(`"extends": "@react-native/typescript-config"`) passe par `exports["."]`.

C'est `expo-doctor` — pas la compilation — qui a révélé les points 2 et 3.
**Sur une montée de SDK, le diagnostic vaut la suite de tests.**

### Décisions

- **Plancher iOS 16.4**, imposé par le SDK 57 qui refuse toute valeur en deçà.
  Il couvre ActivityKit (16.2) et reste sous le minimum 16.6 de l'app publiée :
  aucun utilisateur n'est exclu. Fixé dans `expo-build-properties`, qui
  l'applique AUSSI aux Pods — ce que la retouche du `.pbxproj` faite par
  `plugins/withLiveActivity.js` n'atteint pas.
- **TypeScript reste en 5.8.3** malgré la 6.0.3 recommandée : les 7 paquets du
  monorepo la partagent, et en faire diverger le seul mobile créerait deux
  versions concurrentes. Le typage passe sans erreur. Acté dans
  `expo.install.exclude` pour que ce soit lu comme un choix, pas un oubli.
- **`expo-modules-core` et `@expo/config-plugins` retirés des dépendances
  directes.** Le SDK réexporte les deux (`expo`, `expo/config-plugins`) ; une
  copie installée à part diverge du SDK au premier décalage de version.
  `requireOptionalNativeModule` vient d'`expo`, le type `EventSubscription` de
  `react-native`, qui l'expose depuis la 0.86.

### Limite de vérification
`expo prebuild -p ios` **refuse de s'exécuter sur Windows**. Typecheck, export
web, apps Next.js et tests backend se vérifient localement ; l'exécution réelle
des plugins natifs et la compilation Xcode ne se constatent que sur EAS.

## [2026-08-25] Le repli silencieux — une même faute sous quatre formes

Une journée entière de diagnostic pour des symptômes qui pointaient tous
ailleurs que leur cause. Le fil commun mérite d'être nommé, parce qu'il se
reproduira : **du code qui « se débrouille » face à une configuration absente
transforme une panne en comportement normal.**

### Forme 1 — le repli vers localhost

```ts
const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
```

Ce repli est raisonnable en développement et catastrophique en production :
`NEXT_PUBLIC_*` est inlinée **à la compilation**, donc absente ce jour-là, la
valeur locale part dans le bundle déployé. L'app tape alors sur la machine du
*visiteur*.

Le formulaire de connexion présentait cet échec réseau comme
**« identifiant incorrect »** — nous avons cherché du côté des comptes pendant
des heures. Le mot de passe n'était pas en cause une seconde.

Ce défaut avait **déjà été corrigé côté mobile** (`env.ts` refuse de démarrer
une build empaquetée sans adresse explicite, `05afc62`). La leçon n'avait pas
été reportée sur les trois apps Next.js. *Corriger un bug sans chercher ses
jumeaux, c'est se condamner à le recorriger.*

### Forme 2 — le `catch` vide

```ts
} catch { setEvents([]); }
```

Jeton expiré, organisation inaccessible, serveur muet : trois pannes
distinctes, un seul écran « aucun événement ». Indiscernable de la normalité.
L'utilisateur ne peut rien rapporter d'utile, et nous ne pouvons rien déduire.

### Forme 3 — la validation après l'écriture

La création d'organisation enchaînait deux écritures sans transaction, et
validait les coordonnées **après** la première. Une virgule mal placée créait le
club, faisait échouer le lieu — et la tentative suivante butait sur « ce slug
existe déjà ». Changer le slug produisait une **seconde** organisation.

Les doublons de clubs signalés par le client n'étaient pas un bug de création :
c'était **la trace d'échecs partiels jamais repris**.

Deux règles en découlent : **valider intégralement avant la moindre écriture**,
et **rendre une séquence multi-écritures reprenable** quand aucune transaction
ne peut les réunir.

### Forme 4 — la fonctionnalité jamais montée

`useUserLocation` lit `globalThis.navigator.geolocation` — présent dans un
navigateur, **absent sur natif**. Le hook se dégradait proprement, donc rien ne
signalait l'anomalie : sur téléphone, la découverte par proximité renvoyait une
liste vide, sans erreur. Invisible en test web, où le navigateur fournit l'API.

Une dégradation gracieuse est une bonne conception ; elle devient un piège
quand elle masque une brique **jamais installée**. Le commentaire du hook
documentait pourtant le montage comme « à faire » — personne ne l'avait lu.

### Ce qu'on en retient

- Un repli n'est acceptable que s'il **crie** hors développement. Les trois
  clients web portent désormais un filet console dès qu'une app servie en ligne
  vise localhost.
- Un `catch` doit distinguer **« rien à afficher »** de **« ça a échoué »**.
- Valider avant d'écrire ; rendre reprenable ce qui ne peut être transactionnel.
- Chercher les **jumeaux** d'un bug corrigé avant de refermer le sujet.

### Garde-fous d'une opération destructive

La remise à zéro (`resetOrgData`) et la suppression de compte (`deleteUser`)
suivent le même modèle, à conserver pour toute opération sans retour :

- **Confirmation par recopie** du nom exact. Un bouton seul se clique par
  accident, ou sur la mauvaise ligne ; recopier oblige à regarder ce qu'on vise.
- **Une seule transaction.** Un échec à mi-parcours laisserait un état à moitié
  vidé — pire que le départ, et bien plus difficile à diagnostiquer.
- **Refus explicite plutôt qu'erreur de contrainte.** `Order.user` et
  `Order.supplier` n'ont pas de cascade : la base refuserait de toute façon.
  Mieux vaut une phrase qui explique — et qui oriente vers l'archivage.
- **Conserver ce qui permet de revenir.** Le lieu (GPS, mots-clés) et les accès
  survivent à la remise à zéro : sans eux, plus personne ne pourrait se
  reconnecter pour reconfigurer.

---

## [2026-08-29] Phases 24-25 — Le plan de la bonne buvette, l'ardoise partagée, et le passage au paiement réel

### Ce qui a été construit

**Un plan d'accès par buvette** (`suppliers.plan_url`). Le plan était rangé sur
le LIEU : un stade à quatre comptoirs affichait la même image à tous les
clients. `withPickupGuidance()` (OrdersService) attache désormais à chaque
commande le nom de sa buvette et le plan à montrer — celui de la buvette, à
défaut celui du lieu. Deux lectures groupées, quelle que soit la longueur de la
liste ; `Order` ne porte que des identifiants bruts, sans relation Prisma.

**« L'ardoise »** (`modules/order-splits/`). Un groupe arrive au stade et **une
seule personne installe l'app**. Elle compose la tournée, partage un lien, et
chaque convive ouvre une PAGE WEB pour cocher SES articles et les payer par
carte. C'est le seul montage qui corresponde à la réalité du comptoir.

**Le paiement réel**, par page hébergée Stripe (`createHostedCheckout`), pour la
commande seule comme pour les parts d'ardoise. Le mode démo a été supprimé.

### Pourquoi ces choix-là

**Pourquoi une page hébergée par Stripe et non des champs de carte dans l'app.**
Aucun numéro ne traverse notre code, il n'y a pas de bibliothèque native à
embarquer — donc pas de build de plus, pas de dépendance de plus dans un
monorepo qui a déjà payé cher ses doublons — et la même page sert les convives
qui n'ont rien installé. Apple Pay reste disponible : c'est une carte.

**Pourquoi l'autorisation puis la capture, et non un paiement immédiat.** Une
part d'ardoise BLOQUE la carte sans la débiter (`capture_method: 'manual'`).
L'encaissement n'a lieu qu'au départ de la commande, en une fois, pour toutes
les parts — `envoyer()` refuse tant qu'un seul article n'est pas réglé.

La conséquence est le cœur du dispositif : **une tournée qui capote ne laisse
aucun remboursement à faire.** Les autorisations non capturées se libèrent
seules (7 jours pour une carte en ligne). Un remboursement, ce sont des jours et
des frais des deux côtés ; une réserve abandonnée, ce n'est rien.

**Pourquoi le découpage à l'unité.** « 3 bières » donne trois cases à cocher.
Une ligne indivisible empêcherait deux convives d'en prendre une chacun — le
principe casserait dès la première tournée.

**Pourquoi la division par article et non en parts égales.** Quand quelqu'un se
retire, le montant des autres ne change pas : leurs autorisations restent
valables telles quelles. En parts égales, il aurait fallu annuler et redemander
l'autorisation de TOUT LE MONDE, donc renvoyer chacun sur une nouvelle page de
paiement, au stade, pendant le match.

**Pourquoi le board opérateur est passé à trois colonnes fixes.** « Acceptée »
n'était pas un geste réel : accepter une commande et s'y mettre sont le même
mouvement au comptoir, et la colonne imposait deux clics pour un seul. Deux
transitions ont rejoint la machine à états (`PAID → PREPARING`,
`ACCEPTED → READY`) : ce sont les transitions NORMALES de ce board, pas des
exceptions. Chaque colonne regroupe plusieurs statuts, à dessein — **un statut
sans colonne est une commande invisible**.

### Les pièges rencontrés, et ce qu'ils enseignent

**Deux chemins de création de commande, un seul câblé.** Le rattachement au
groupe avait été posé sur `createFromPaymentIntent` mais pas sur `demoCheckout`
— or l'app empruntait le second. La fonction n'aurait rien groupé là où elle
servait. Relevé par un audit externe, pas par les tests.

> Quand une donnée doit suivre une commande, la poser sur **tous** les points
> d'entrée de création, ou n'en avoir qu'un. Ils vivent désormais côte à côte
> dans `OrdersService` pour qu'on les voie ensemble.

**Une règle appliquée en lecture et pas en écriture ne protège rien.** Le board
appliquait l'épinglage à la buvette depuis la phase 12.9 ; les transitions, non.
N'importe quel membre pouvait faire avancer, par appel direct, la commande d'un
autre comptoir.

**L'encaissement d'une part réveille les webhooks de paiement classiques.**
Capturer une part émet `payment_intent.succeeded` comme n'importe quel paiement.
Sans filtre, le gestionnaire cherchait un panier inexistant à chaque tournée ;
et sur un refus, il aurait créé une ligne de paiement orpheline qui aurait fait
échouer la création de la commande sur la contrainte d'unicité. Les parts
d'ardoise sont donc écartées explicitement (`metadata.orderSplitShareId`).

**Une API sans porte d'entrée n'existe pas.** Les routes d'inscription Stripe
Connect dormaient depuis la phase 5 sans qu'aucune interface ne les appelle :
aucune buvette ne pouvait donc encaisser. Le mode démo masquait ce blocage
total.

> Une fonctionnalité livrée sans son bouton n'est pas livrée. Chercher les
> routes que personne n'appelle.

**Un repli de développement échoue en silence en production.** `CORS_ORIGINS`
absent ⇒ seuls les localhost sont autorisés et tous les dashboards affichent
« identifiants incorrects ». `PUBLIC_WEB_URL` absent ⇒ le client paie et est
renvoyé vers `localhost`. `verifierConfigurationProduction()` (main.ts) énumère
désormais ces variables au démarrage.

**Un `void` sans `.catch` peut arrêter le serveur.** Depuis Node 15, une
promesse rejetée sans gestionnaire coupe le processus. Un incident APNs au
moment d'un « Je suis arrivé » aurait suffi à faire tomber l'API en plein
service.

### Le schéma et les migrations doivent être VÉRIFIÉS l'un contre l'autre

Le 01/09, commander et partager l'addition échouaient toutes deux en
« Internal server error ». Cause :

```
P2022 — meta: { modelName: 'Cart', column: 'carts.order_group_id' }
```

Le champ `orderGroupId` était **resté dans `schema.prisma`** alors que la
migration du même commit avait supprimé la colonne. Toute lecture de panier
émettait donc une requête réclamant une colonne absente.

Rien ne l'avait signalé, et c'est ce qui rend le cas instructif :

- `prisma validate` **passe** — un champ orphelin est un schéma valide ;
- `prisma generate` **passe** — il génère ce qu'on lui donne ;
- `tsc` **passe** — plus aucun code ne lisait ce champ ;
- les **471 tests passent** — ils travaillent sur des mocks, jamais sur la base.

Aucun garde-fou de la chaîne ne compare le schéma aux migrations. La
vérification tient pourtant en une ligne, et vaut d'être refaite après toute
suppression de colonne :

```bash
# Toute colonne ajoutée/supprimée par une migration, confrontée au schéma
grep -oE '(ADD|DROP) COLUMN IF (NOT )?EXISTS "[a-z_]+"' prisma/migrations/*/migration.sql
```

> Une suppression par remplacement de texte qui ne trouve pas son motif ne
> supprime rien, et ne le dit pas. C'est ce qui s'est produit : `prisma format`
> avait réaligné les colonnes entre-temps. **Toute édition automatisée doit
> échouer bruyamment quand son motif est introuvable.**

### Ce qui a été supprimé, et pourquoi

- **Le mode démo** (`demo-checkout`, `DEMO_MODE`, `DemoGuard`, le simulateur) :
  il créait de vraies commandes sans qu'un centime ne bouge.
- **Le configurateur d'écrans opérateur** : le board est fixe, il n'avait plus
  d'objet. Les tables restent, annotées dans le schéma — les supprimer
  effacerait les écrans enregistrés par les clubs.
- **« Inviter un ami à commander »** : il supposait que TOUS les convives
  installent l'app. Personne ne fait ça au comptoir. Ses tables n'ayant jamais
  été déployées, elles ont été supprimées plutôt que laissées en vestige.
- **Le chemin PaymentIntent + Stripe Elements** : jamais appelé.

### Ce qui tient la charge, et ce qui reste à surveiller

Le board opérateur ne charge plus que ce qui reste **à faire**. `PICKED_UP` en
faisait partie pour un écran disparu : une commande remise y restait pour
toujours, et sur une soirée à 5 000 commandes le board finissait par les
transporter toutes, à chaque rafraîchissement et pour chaque poste.

Restent connus et **non traités** :

- **Aucune limitation de débit** sur les routes publiques (`/public/**`), qui
  sont ouvertes sans authentification.
- **Socket.io en mémoire, sans adaptateur Redis** : ne pas passer le serveur à
  plusieurs instances sans en ajouter un, sinon un poste ne recevra que les
  événements de l'instance qui le sert.
- **Taille du pool Prisma** non réglée : à ajuster via `connection_limit` dans
  l'URL de base si le coup de feu sature les connexions.


## Phase 26 — La TVA par produit (2026-09-01)

**Le problème.** `StatsService` et `BackofficeService` dérivaient tous deux le CA
HT d'un taux unique figé au démarrage depuis `app.reporting.vatRate` (défaut
0.10). C'est juste tant qu'une buvette ne vend que des sandwichs. Dès qu'elle
sert une bière — c'est-à-dire toujours — le chiffre est faux, et une déclaration
de TVA ne se remplit de toute façon pas avec une moyenne : elle se remplit
**ligne par taux**.

**Le choix : points de base entiers, pas de décimaux.** `vatRateBps` vaut 550,
1000 ou 2000. Additionner des `0.055` sur cinq mille commandes par soir fait
dériver le total de quelques centimes ; une comptabilité qui ne tombe pas juste
n'a aucune valeur. Tout le calcul reste en entiers jusqu'à l'affichage.

**Le choix : le taux est figé sur la ligne de commande.** `OrderItem.vatRateBps`
duplique `Product.vatRateBps` au moment de la commande, exactement comme
`unitPriceCentsSnapshot` duplique le prix. Sans cette copie, corriger le taux
d'une bière en octobre réécrirait la TVA déclarée en septembre — et une
déclaration déjà déposée deviendrait introuvable dans l'application.

**Le choix : `DEFAULT 1000` dans la migration.** Toutes les lignes existantes
reprennent le taux qui servait effectivement à les déclarer. La migration ne
change donc AUCUN chiffre affiché : elle rend seulement les suivants justes.
Une migration comptable qui réécrit le passé est une migration qu'on ne peut pas
déployer.

**Le choix : la remise au prorata.** `ventilerTva(lignes, remise)` répartit la
remise fidélité proportionnellement au poids de chaque taux. C'est la règle
d'une remise commerciale non affectée. L'imputer entièrement sur le taux le plus
élevé arrangerait le club et minorerait la TVA due — donc non. Le reste
d'arrondi va à la tranche la plus lourde : **la somme des tranches redonne
toujours le total exact**, invariant vérifié par un test qui balaie plusieurs
remises.

**Le choix : `ventilerSurTotal(lignes, ttcRéel)`.** Le montant encaissé
(`Order.totalCents`, agrégé) fait foi ; les lignes ne servent qu'à le
*répartir*. On passe donc l'écart (`somme des lignes − encaissé`) comme remise.
Cela absorbe la remise fidélité **et** toute dérive éventuelle, et garantit que
le pied du tableau égale le total encaissé. Si les lignes sont introuvables
alors que de l'argent est entré (commande ancienne, produit supprimé), tout est
porté au taux par défaut plutôt que disparaître : **un CA sous-déclaré est pire
qu'un CA mal ventilé.**

**Le choix : du SQL direct pour la ventilation par événement.** Prisma ne sait
pas grouper sur un champ de la relation parente (`order.eventId`), et
`StatsService.lignesParEvenement()` a besoin de (événement × taux) en une passe.
L'alternative — une requête `groupBy` par événement — multiplierait les
allers-retours par le nombre de matchs de la saison. `SUM(...)::bigint` puis
`Number()` : la somme d'une saison dépasse un entier 32 bits bien avant
d'approcher la limite d'un nombre JavaScript.

**La limite assumée.** Les colonnes « CA HT » des tableaux *par journée* et *par
tranche* sont réparties au prorata du taux moyen de la période, pas ventilées
exactement. Descendre la ventilation jusqu'à chaque journée demanderait de
ramener les lignes de trente jours de service — des centaines de milliers de
rangs — pour une colonne indicative. Le détail exact vit dans
`revenue.vatBreakdown`, et l'interface dit lequel des deux sert à déclarer.

**Réglage supprimé.** `REPORTING_VAT_RATE` / `app.reporting.vatRate` n'existe
plus. Un taux global n'a plus de sens et l'oublier en production redonnerait un
faux chiffre silencieux. Rien à retirer côté Railway : la variable n'y était pas
définie.

**Où se trouve la vérité.** `backend/src/common/helpers/tva.ts` côté serveur,
`apps/admin/src/lib/tva.ts` côté interface. Les deux listes de taux doivent
rester synchronisées ; toute modification de l'une se reporte à l'autre.

---


## Phase 27 — Le retour de paiement (2026-09-02)

**Le bug le plus coûteux du projet, et sa forme.** Le passage des PaymentIntents
créés par nous aux **Checkout Sessions hébergées** a changé une hypothèse sans
que rien ne le signale : nous ne connaissons plus l'identifiant du PaymentIntent
au moment d'ouvrir la page. `session.payment_intent` est vide — Stripe le crée
quand le client engage le règlement. Le garde-fou
`cart.paymentIntentId !== paymentIntentId` du webhook, écrit à l'époque où nous
créions l'intent nous-mêmes, est alors devenu un refus systématique.

Aucun test ne couvrait ce chemin avec un panier sans intent : le seul test
existant vérifiait le REFUS d'un intent différent (`pi_OTHER`), et il passait.
Les 484 tests étaient verts pendant que 100 % des paiements par carte
échouaient. **La leçon : quand une dépendance externe change QUI produit un
identifiant, chaque garde-fou qui le compare doit être relu.** Le test ajouté a
été validé en réintroduisant le bug — un test qui n'échoue pas sur le bug qu'il
prétend couvrir ne protège rien.

**Pourquoi un pont HTTP, et pas `breakeat://` directement.** Stripe n'accepte
que du http(s) en `success_url`. `GET /paiement/retour` sert donc une page qui
rebondit. Deux exigences s'y croisent :

- elle affiche un **bouton visible** en plus de la redirection automatique. Si
  iOS bloque le rebond, la personne vient de payer : c'est le pire moment pour
  un écran blanc.
- la destination est un **choix fermé** (`cible=app|web`), jamais une URL de
  l'appelant. Accepter une adresse libre ferait de cette route une redirection
  ouverte, utilisable pour maquiller un lien de phishing derrière notre domaine.

**Pourquoi `openBrowserAsync` et non `openAuthSessionAsync`.** Les deux
reviennent automatiquement. Mais `openAuthSessionAsync` déclenche l'alerte iOS
« Break Eat souhaite utiliser stripe.com pour se connecter » — un dialogue de
CONNEXION affiché au moment de payer. `openBrowserAsync` ouvre la même feuille
Safari sans cette invite ; le retour est assuré par le lien `breakeat://` que le
gestionnaire de liens intercepte pour appeler `dismissBrowser()`.

**Pourquoi `Order.cartId` plutôt que « la commande la plus récente ».** L'app ne
connaît que l'id du panier. Le code de reprise cherchait auparavant la dernière
commande du client sur cette buvette — ce qui, un soir à 5 000 commandes, peut
désigner la commande précédente du même client. Le lien explicite est exact, et
son `UNIQUE` transforme un webhook livré deux fois en erreur plutôt qu'en
deuxième tournée en cuisine.

**Pourquoi attendre côté app plutôt que faire confiance.** La commande naît du
webhook, pas de l'app : c'est ce qui garantit qu'aucune commande ne part en
cuisine sans paiement. Mais cela introduit un délai — court, jamais nul. L'app
interroge donc `GET /carts/:id/commande` pendant 20 secondes. Au-delà, elle le
DIT et conserve le panier : au bout de 20 secondes, ce n'est plus un délai de
traitement, et un panier vidé à tort est irrécupérable.

**Aucun repli calculé pour `PUBLIC_API_URL`.** Deviner l'adresse de l'API depuis
celle du site produirait une URL fausse (Vercel ≠ Railway) dont l'erreur ne se
verrait qu'après un vrai paiement. Mieux vaut une variable manquante, signalée
au démarrage, qu'un repli plausible et faux.

---


## Phase 28 — Un seul compte Stripe, celui du club (2026-09-02)

**Le defaut n'etait pas technique, il etait de lisibilite.** Deux ecrans
proposaient de relier un compte Stripe — la fiche buvette et la page
Encaissement — et tous deux affichaient ensuite « compte relie » avec un
identifiant. Aucun ne disait lequel encaissait. La regle vivait dans
`resoudreCompteEncaisseur()` : la buvette prime, sinon le club. Correcte, mais
invisible depuis l'interface.

Une interface qui presente deux reglages sans dire lequel gagne finit toujours
par etre mal reglee. Ici la sanction etait silencieuse : un club cochait
« Encaissement » en vert et croyait tout couvert, alors que ses comptoirs
versaient ailleurs.

**Le choix : supprimer la branche, pas la documenter.** Le compte par buvette
servait un cas absent (exploitant tiers encaissant lui-meme). Le maintenir
« au cas ou » aurait garde deux sources de verite pour zero usage. Il reviendra
si un food-truck se presente, et il reviendra AU MEME ENDROIT — le helper est
la seule fonction autorisee a decider a qui va l'argent.

**Le choix : garder les colonnes, annotees.** Precedent applique : les tables
`operator_screen_templates` ont ete conservees pour la meme raison. Supprimer
des donnees efface l'historique de clubs qui s'etaient reellement inscrits ;
c'est une decision a prendre en connaissance de cause, pas un effet de bord
d'un nettoyage d'interface. Le schema porte un bandeau `INERTES — NE PLUS LIRE`
avec le pourquoi : sans lui, un futur developpeur retablirait la branche en
croyant reparer un oubli.

**La lacune revelee par le nettoyage.** En deplacant `account.updated` du
fournisseur vers l'organisation, on a decouvert que l'etat Stripe du CLUB
n'avait jamais ete suivi par webhook — seul celui des buvettes l'etait. Tant que
le compte du club n'encaissait rien, cela ne se voyait pas. Il devient le seul
compte : sans ce suivi, une restriction Stripe se serait manifestee par des
paiements refuses, sans explication nulle part.

---


## Phase 29 — La journée où une commande payée n'arrivait nulle part (06/09/2026)

Une seule panne, signalée en une phrase — « je paie et il ne se passe rien » —
et une journée entière pour l'atteindre. Elle mérite d'être racontée en entier,
parce que **ce qui a coûté cher n'est pas le défaut, c'est la méthode**.

### Le défaut, en une ligne

```
Webhook handler error for payment_intent.succeeded
Stock row missing for product 7c22cdb2-… during order creation
```

Un produit sans ligne de stock faisait échouer la création de commande. Or ce
code s'exécute **après le débit** : le webhook arrive une fois l'argent pris.
Lever une exception ne rend pas l'argent — elle supprime seulement la commande.
Le client payait, rien n'arrivait en cuisine, aucune trace de son attente. Et
Stripe rejouait le webhook toutes les minutes, échouant à l'identique.

Un produit sans ligne de stock n'est même pas une anomalie : c'est l'état normal
d'un club qui ne compte pas ses articles.

**La règle qui en sort, et qui vaut au-delà du stock :** *rien, après
l'encaissement, ne peut refuser la commande.* Le refus a sa place AVANT le
règlement — il y est déjà, à l'ajout au panier et au départ du paiement. Passé
le débit, un contrôle ne refuse plus : il constate. Le stock manquant est ignoré,
le stock dépassé met l'étagère à zéro et sort de la carte, et la commande arrive.

### Ce qui a coûté la journée

Avant d'atteindre cette ligne de log, cinq hypothèses ont été poursuivies et
corrigées **à l'aveugle**, sur la seule foi des symptômes :

| Hypothèse | Verdict |
|---|---|
| Mauvais compte Stripe relié | vraie, mais pas la cause |
| Événement webhook non coché | fausse — il était livré |
| Panier non vidé après paiement | vraie, mais pas la cause |
| Retour web atterrissant sur l'accueil | vraie, mais pas la cause |
| Garde-fou du PaymentIntent | vraie, et corrigée la veille |

Quatre de ces cinq corrections étaient justes et utiles. **Aucune ne réglait le
problème signalé.** Dix secondes de journal valaient mieux que six heures de
déduction.

**La règle posée par le client, et à tenir :** devant un bug, demander le journal
AVANT d'ouvrir un fichier. Railway pour les exceptions serveur, Stripe →
Webhooks → *Tentatives récentes* pour les paiements, Vercel pour les
déploiements, la console du navigateur pour le client. Voir la mémoire
`debug-par-les-logs`.

**Corollaire appris le même jour :** vérifier le DÉPLOIEMENT avant d'annoncer
« à tester ». Un bouton livré dans le dépôt n'est pas un bouton livré au client.
Le bundle web se contrôle sans rien demander (`curl` la page, chercher une
chaîne distinctive dans le `.js`, lire son `Last-Modified`) ; une route serveur
se contrôle en l'appelant — 401 prouve qu'elle existe, 404 qu'elle manque.

### Le piège de fond : « vert » ne veut pas dire « fait »

Le tableau de bord Stripe affichait des livraisons **vertes, en 200**, alors
qu'aucune commande n'était créée. C'est logique : notre serveur répond 200 dès
qu'il a *traité* l'événement, y compris quand il l'ignore légitimement. Deux
tableaux disaient des choses différentes, et il fallait basculer de l'un à
l'autre en se fiant à sa mémoire.

**La réponse a été d'instrumenter l'application plutôt que de mieux deviner.**
La page Encaissement porte désormais deux blocs :

- **les deux comptes en présence** — celui qui appelle Stripe et celui qui
  encaisse, côte à côte, avec le mode de la clé. Ils doivent différer ; Stripe
  refuse un virement d'un compte vers lui-même, et son refus ne dit pas lequel
  des deux est mal renseigné ;
- **les événements réellement REÇUS** par le serveur, et le nombre de paiements
  n'ayant produit aucune commande. Un chiffre non nul est une anomalie visible.

Le poste opérateur dit de même, quand son tableau est vide, **sur quoi il
filtre** : « Aucune commande » est indiscernable de « mauvaise buvette » ou
« mauvais événement ».

Règle générale : **quand un diagnostic manque dans le produit, l'ajouter est
plus rentable que de deviner.** Ces écrans coûtent une heure et suppriment la
navette pour toujours.

---

## Phase 30 — Un poste, une buvette (06/09/2026)

En vue de quatre comptoirs dans un même lieu. Trois chemins mènent une commande
à un poste ; ils doivent répondre la même chose, et qu'un seul s'écarte, le
cloisonnement ne tient plus.

**Ce qui était déjà juste.** La liste REST a toujours été filtrée côté serveur
par buvette : un comptoir n'a jamais reçu la liste d'un autre. Le client choisit
son stand, `cart.supplierId` devient `order.supplierId`, et le tableau interroge
`where { eventId, supplierId }`.

**Le vrai trou : le temps réel.** Rejoindre un salon ne vérifiait rien. Le
commentaire d'origine s'en expliquait — « les noms de salon sont des UUID et ne
sont jamais publiés ». C'est **faux** : la route publique d'un événement liste
ses buvettes AVEC leur identifiant, puisque le client doit choisir son stand.
N'importe quel équipier connecté pouvait donc écouter le flux du comptoir voisin
et voir ses commandes arriver. Avec un seul comptoir, invisible ; avec quatre,
une confusion quotidienne autant qu'une fuite.

L'accès suit désormais la règle du tableau : membre du club, et son comptoir si
le compte y est rattaché. Un responsable non épinglé garde la vue sur les
quatre. Sinon le temps réel resterait une porte dérobée vers ce que l'API refuse.

**Le sélecteur de buvette, retiré.** Il ne pouvait pas fonctionner : le serveur
impose de toute façon la buvette du COMPTE (`membership.supplierId` l'emporte
sur la demande). Le poste pouvait donc afficher un comptoir et en recevoir un
autre — deux vérités à l'écran, dont une fausse. C'est ce qui a fait chercher
pendant des heures une commande qui arrivait ailleurs.

La buvette vient du compte, rattaché dans le back-office. Le souvenir du
navigateur est supprimé, et effacé au montage : il survivait aux changements
d'événement et aux buvettes recréées, et faisait interroger un comptoir disparu.

**Le serveur dit ce qu'il applique.** La réponse du tableau porte la buvette
réellement retenue, et l'écran s'aligne dessus. Un écran qui annonce un comptoir
et en affiche un autre est pire qu'un écran vide.

`isolation-buvettes.spec.ts` fige les quatre cas : le bon comptoir passe, le
voisin est refusé, le responsable non épinglé voit tout, une buvette d'un autre
club est refusée.

---

## Phase 31 — Le reçu (06/09/2026)

Un justificatif téléchargeable sur chaque commande, disponible à tout moment —
y compris longtemps après le service, quand la commande a quitté les écrans de
suivi.

**HTML, pas PDF.** Une page s'imprime et s'enregistre en PDF depuis n'importe
quel navigateur, sur téléphone comme sur ordinateur, sans embarquer de moteur de
rendu côté serveur ni de dépendance native côté application — donc sans nouvelle
build pour en profiter. Le client obtient le même document partout.

**L'accès, et pourquoi il ne réutilise pas le jeton de session.** Le reçu s'ouvre
dans un navigateur, qui ne porte pas notre jeton : l'accès doit voyager dans
l'adresse. Un jeton de session y ouvrirait TOUT le compte, et resterait dans
l'historique du navigateur et les journaux du serveur. La route de fabrication
(authentifiée, réservée au propriétaire) rend donc un jeton **signé, valable
quinze minutes, portant `usage: 'recu'` et l'identifiant de la commande**.

Le contrôleur vérifie les deux : l'usage — un jeton de session ne vaut pas
laissez-passer même valide par ailleurs — et l'identifiant, qui doit être celui
de l'adresse, sinon il suffirait d'échanger un numéro pour lire le ticket d'un
autre client. Cinq tests gardent cette porte.

Le contenu est celui d'un justificatif : buvette, club, lignes, remise fidélité,
**TVA taux par taux**, total, date. Rien de plus — ni adresse du client, ni
moyen de paiement.

---

---

## Phase 32 — La cloche, et l'inscription par Apple (07/09/2026)

### Les notifications n'avaient pas de destinataire

Le journal le disait depuis des jours, en toutes lettres :

```
ScheduledPush … envoyé à 0 appareil(s)
```

Le mécanisme d'envoi fonctionnait. Ce qui manquait était en amont :
`expo-notifications` n'était pas installé, et `apiRegisterPushToken` — la
fonction qui enregistre le jeton d'un téléphone — **n'avait aucun appelant**
dans tout le dépôt. Aucun appareil ne s'était jamais annoncé.

C'est le genre de panne qu'aucun test ne rattrape : chaque moitié est correcte,
il n'y a simplement rien entre les deux. Un `grep` du nom de la fonction
d'enregistrement aurait suffi, et c'est ce qui a fini par la trouver.

Le jeton se demande **après connexion**, jamais avant : il se rattache à un
compte, et réclamer la permission de notifier à un visiteur anonyme — avant
d'avoir quoi que ce soit à lui annoncer — est la façon la plus sûre de se la
faire refuser définitivement.

### Un push est éphémère ; la cloche ne peut pas l'être

Balayée de l'écran verrouillé, une notification n'existe plus. Le compteur de la
cloche ne pouvait donc pas être tenu dans l'application : il n'aurait survécu ni
à une réinstallation, ni au second téléphone du même client, et n'aurait rien su
des annonces arrivées appareil éteint.

Chaque envoi **archive** donc le message pour ses destinataires, et la cloche lit
ce compte au serveur. La pastille s'éteint à **l'ouverture** de l'écran, pas à sa
fermeture : le geste du client est de venir regarder, pas d'accuser réception
ligne par ligne — la laisser allumée derrière lui serait faux.

### Le rattachement d'une identité extérieure

Une inscription rapide pose une question qu'un mot de passe ne pose pas : *à quel
compte cette personne correspond-elle ?* L'ordre retenu, et pourquoi :

1. **Le sujet du fournisseur d'abord** (`sub`). Il est stable ; l'adresse ne
   l'est pas — Apple délivre une adresse relais qui peut changer.
2. **L'adresse ensuite, et seulement si le fournisseur la CERTIFIE.** Elle sert à
   rattacher l'inscription rapide au compte déjà ouvert par mot de passe, pour
   que le client n'en découvre pas un second, vide de ses commandes et de ses
   points.
3. **La création enfin.**

Rattacher sur une adresse non certifiée reviendrait à donner le compte d'un
client à qui saurait en déclarer l'adresse. C'est précisément pour cela que
**Facebook n'est pas branché** : son jeton ne certifie pas l'adresse. Ce n'est
pas un manque de temps, c'est un refus.

La vérification du jeton contrôle la signature, l'émetteur, **le destinataire**
et la date. Omettre le destinataire laisserait passer un jeton parfaitement
valide émis pour une AUTRE application : quiconque possède un compte Apple
pourrait alors se présenter avec le jeton d'un tiers. Elle passe par `jose` et
non par un décodage maison : la confusion d'algorithme (`alg: none`, ou HS256
signé avec la clé publique) est la faute classique du JWT écrit à la main, et
elle ne se voit pas aux tests.

`jose` **version 5**, et non 6 : la 6 est distribuée en ESM seul, que le build
CommonJS de Nest ne peut pas charger. Les tests l'ont dit avant la production —
mais de justesse.

### Une migration en échec bloque toutes les suivantes

`users.id` est un `UUID` dans cette base. La migration des identités déclarait
`user_id` en `TEXT` : Postgres refuse une clé étrangère entre deux types
incompatibles.

Ce qui compte n'est pas l'erreur — c'est ce qu'elle provoque :

```
P3009 migrate found failed migrations in the target database,
new migrations will not be applied.
```

Prisma inscrit l'échec dans `_prisma_migrations` et refuse **tout** déploiement
suivant. Le conteneur redémarrait en boucle, et l'ancienne version continuait
de répondre : de l'extérieur, une route fraîchement poussée restait en 404
pendant que tout semblait normal. Vingt minutes passées à guetter un
déploiement qui ne pouvait pas arriver.

**Corriger le SQL ne suffit pas.** La ligne en échec reste, et continue de
bloquer. Il faut la marquer annulée (`prisma migrate resolve --rolled-back`).
Fait ici depuis la commande de démarrage — ligne temporaire, retirée dès le
déploiement passé — pour ne pas avoir à ouvrir la base de production.

**La leçon opérationnelle** : une route poussée qui répond 404 alors que le build
passe en local n'est pas un problème de route. C'est le serveur qui n'a jamais
démarré. Le premier réflexe est de sonder une route déployée à la livraison
PRÉCÉDENTE — si elle répond, la version en ligne est l'ancienne, et la question
devient « pourquoi le démarrage échoue-t-il ? ».

---

## Phase 33 — Le dashboard qui « sautait » au clic (16/09/2026)

### Le symptôme

Un manager ouvre la page **Campagnes & marketing** : le dashboard perd son
organisation et renvoie vers la connexion, alors que tout fonctionnait une
seconde plus tôt. Rien dans les journaux du serveur ne ressemble à une panne.

### La cause : deux renouvellements pour un seul jeton

Le serveur fait **tourner** le jeton de renouvellement : son premier usage le
consomme, un second usage est refusé (401). Ce refus a été rendu propre à la
phase 29 — il produisait auparavant une erreur 500. Les clients, eux, n'avaient
jamais été protégés contre la course.

La page Campagnes lance **deux requêtes à la fois**. Jeton d'accès expiré (il vit
15 minutes), chacune reçoit son 401 et lance SON renouvellement avec le même
jeton. Le premier réussit ; le second est refusé ; le client prend ce refus pour
une session morte et **efface tout** — organisation choisie comprise.

Les pages qui n'envoient qu'une requête survivaient. D'où l'impression qu'une
page précise « cassait » le dashboard.

Le même défaut existait à deux autres endroits, plus graves :

- le **poste opérateur**, qui lance plusieurs requêtes au montage : l'opératrice
  revenait au formulaire de connexion en plein service ;
- l'**application mobile**, qui lance plusieurs requêtes au retour de Stripe :
  le client était **déconnecté en revenant du paiement**.

### Le correctif, identique dans les trois clients

1. **Un seul renouvellement à la fois.** La promesse en cours est partagée ; les
   requêtes qui arrivent pendant ce temps en attendent le résultat.
2. **Le jeton a déjà changé** depuis l'envoi de la requête → on rejoue avec le
   neuf, sans en consommer un autre.
3. **Le serveur refuse, mais le jeton stocké a changé** → un autre onglet vient de
   renouveler : la session est vivante, on ne l'efface pas.

### La preuve

Les clients web n'importent rien : ils ont été exécutés tels quels dans Node,
face à un faux serveur qui fait tourner les jetons exactement comme le vrai. Le
mobile, avec ses trois imports remplacés par des doublures. Chaque essai a été
passé sur l'ANCIENNE version d'abord, pour prouver qu'il reproduisait la panne :

| Client | Avant | Après |
|---|---|---|
| Manager (2 requêtes) | 2 renouvellements `R1, R1`, organisation EFFACÉE, `/login` | 1 renouvellement, organisation conservée |
| Opérateur (3 requêtes) | 3 renouvellements, session EFFACÉE | 1 renouvellement, 3/3 |
| Mobile (3 requêtes) | 3 renouvellements, client DÉCONNECTÉ | 1 renouvellement, 3/3 |
| Deux onglets | requête échouée, organisation EFFACÉE | requête réussie |

### La leçon

Rendre un refus « propre » côté serveur ne suffit pas : un 401 est interprété
par chaque client. Toute rotation de jeton appelle, côté client, une file
d'attente unique pour le renouvellement.

Le préréglage Jest du mobile (`@react-native/jest-preset`) ne fonctionne pas :
il n'a jamais exécuté un seul test, d'où `--passWithNoTests`. À réparer avant de
compter sur lui.


---

## Phase 34 — Archivés, supprimés, démonstration : plus rien ne bloque (17/09/2026)

### La demande

« Tous les comptes et organisations archivés ou supprimés ne doivent causer
aucun problème ; la personne doit pouvoir se réinscrire ; les démos non plus. »

### La méthode : une vraie base, et un état des lieux AVANT de corriger

Les règles qui décident de tout — `ON DELETE CASCADE / RESTRICT / SET NULL`,
index uniques, contraintes `CHECK` — vivent dans le SQL des migrations. Et ce
SQL **diverge** par endroits de `schema.prisma` (un `Restrict` annoncé au
schéma est un `SET NULL` en base). Des tests à doublures ne voient ni l'un ni
l'autre.

D'où `test/integration/` : les vrais services, sur un Postgres construit par
`prisma migrate deploy` — la structure exacte de la production. Onze scénarios
joués sur le code d'alors ont donné l'état des lieux :

| Scénario | Avant |
|---|---|
| Réinscription e-mail après archivage | **bloqué** (« Email already in use ») |
| Apple, identité liée à un compte archivé | **bloqué** (« compte désactivé ») |
| Apple, même adresse qu'un compte archivé | **bloqué** |
| Compte avec commandes : archivage puis réinscription | **bloqué** |
| Recréer une organisation au slug d'une organisation suspendue | **bloqué** |
| Connexion d'un compte archivé | refus sans dire quoi faire |
| Suppression d'un compte chargé, puis réinscription | OK |
| Suppression d'organisation avec commandes | OK (commandes orphelines lisibles) |
| Slug d'une organisation supprimée | OK |
| Remise à zéro avec commandes | OK |
| Membre d'une organisation supprimée | OK |

La suite finale (26 tests) échoue sur **16** d'entre eux avec l'ancien
comportement — vérifié en remettant l'ancien code — et passe entièrement avec
le nouveau.

### La règle : archiver n'est pas bannir, et se réinscrire crée un compte NEUF

Un compte archivé garde son historique (ses commandes restent dans la
comptabilité) mais **rend** son adresse et ses identités Apple/Google au moment
où la même personne revient : son adresse devient un témoin
(`archive+<id>@archive.invalid`, domaine réservé RFC 2606), l'original est
gardé dans `users.archived_email`. Même logique pour le slug d'une organisation
inactive (`organizations.archived_slug`). Voir
`src/common/helpers/liberation-archives.ts`.

**Pourquoi un compte neuf, et pas la réactivation de l'ancien.** L'app ne
vérifie pas les adresses. Réactiver sur simple inscription donnerait
l'historique, les points et les reçus d'un client à quiconque tape son adresse ;
et un opérateur archivé retrouverait le poste de son ancien club rien qu'en se
réinscrivant. Le compte neuf ne voit rien de l'ancien, n'a aucune appartenance.

La libération emporte aussi les sessions et les jetons push de l'ancien compte :
l'appareil ne reçoit plus les annonces d'un compte fermé, et peut s'enregistrer
pour le neuf.

**Réactiver depuis le back-office** rend l'adresse si personne ne l'a reprise ;
sinon c'est refusé, avec la raison — deux comptes ne partagent pas une adresse.
Une organisation réactivée reprend son slug s'il est libre, et revient quand
même s'il a été repris (le slug est un identifiant interne, il se renomme).

### Les messages

Les trois pages de connexion trahissaient le serveur : le manager et le
back-office affichaient « Session expirée » pour tout refus de connexion (un
401 sur une route SANS session était traité comme une expiration), le poste
opérateur « mot de passe incorrect » pour tout. Un compte archivé n'apprenait
donc jamais qu'il pouvait se réinscrire. Le message du serveur passe désormais ;
seul « Invalid credentials » est traduit.

### Les organisations suspendues d'abord, à l'ouverture

Les tableaux de bord ouvrent la PREMIÈRE appartenance, et la base ne garantit
aucun ordre : un manager pouvait atterrir sur son ancienne organisation
suspendue. Le serveur trie maintenant : actives d'abord, plus récentes en tête.

### La démonstration

Jusqu'au 31/08/2026, `demo-checkout` créait de vraies commandes **marquées
payées** sans aucun paiement (`DEMO-…`). Elles faussaient le chiffre d'affaires
et la TVA, restaient en attente sur les postes, occupaient des créneaux et
empêchaient de supprimer les comptes de test.

La **purge** (back-office → Vue d'ensemble, encart visible seulement s'il en
reste) montre d'abord le détail par organisation, exige la phrase
`PURGER LA DEMO`, puis efface dans une seule transaction :

- les commandes (lignes, historique, Live Activity en cascade) ;
- leurs **paiements** — leur lien est `SET NULL`, ils auraient survécu ;
- leurs **mouvements de points**, sans clé étrangère — le solde est rétabli en
  annulant chaque mouvement, sans jamais passer sous zéro (des points de démo
  ont pu être dépensés depuis sur une vraie commande) ;
- la **charge des créneaux** (`current_load`), une place par commande.

Vérifié dans l'interface sur la base d'essai : chiffre d'affaires 153,50 € →
133,00 €, soit exactement les 20,50 € de démonstration.

### Au passage

- L'erreur `duplicate key … events_permanent_container_per_venue` des journaux
  Postgres était inoffensive (absorbée par le serveur) mais passait pour une
  panne : le contenant est désormais cherché avant d'être créé.
- Le back-office ne renouvelle pas sa session : il déconnecte au bout de
  15 minutes. À corriger comme le dashboard manager (phase 33).

### Relancer la suite d'intégration

```
docker run -d --name breakeat_audit -e POSTGRES_USER=audit -e POSTGRES_PASSWORD=audit -e POSTGRES_DB=audit -p 15432:5432 postgres:16-alpine
DATABASE_URL=postgresql://audit:audit@localhost:15432/audit npx prisma migrate deploy
DATABASE_URL_TEST=postgresql://audit:audit@localhost:15432/audit pnpm test:integration
```

Sans `DATABASE_URL_TEST`, la suite est ignorée : elle ne touche jamais une base
qu'on ne lui a pas désignée.

> **Le port a changé le 05/10/2026 : 55432 → 15432.** Windows réserve des plages
> de ports dynamiques pour Hyper-V et WSL, et 55432 est tombé dans l'une d'elles
> (`55397-55496`). Le conteneur refusait alors de démarrer — ou, pire, perdait sa
> liaison en cours de route : la suite échouait d'un coup sur les douze fichiers
> avec un `PrismaClientInitializationError`, ce qui ressemble à une panne de
> code et n'en est pas. Le message à reconnaître :
>
> ```
> bind: An attempt was made to access a socket in a way forbidden by its access permissions
> ```
>
> Les plages se voient avec
> `netsh interface ipv4 show excludedportrange protocol=tcp`, et **elles changent
> au redémarrage**. En cas de récidive, choisir un port hors de ces plages plutôt
> que de libérer celui-ci : c'est l'affaire d'une ligne, et la CI n'est pas
> concernée — elle tourne sous Linux. `scripts/api-essai-local.js` lance l'API compilée
sur cette même base, services extérieurs neutralisés, pour voir les tableaux de
bord réagir.


---

## Phase 35 — Produits manquants (17/09/2026)

### Le besoin

Un produit affiché disponible peut ne plus l'être au comptoir : erreur de
gestion, fût vide. Le client le découvrait en arrivant, après avoir attendu.

### Le geste du comptoir

Sur chaque commande en cours (payée, en préparation, prête), un bouton
**« Manquant »** ouvre un panneau : une touche par ligne pour la déclarer
manquante en entier, un compteur quand le client en a pris plusieurs (une bière
sur deux). « Retirer ces produits de la carte (HS) » est coché d'emblée : si le
produit manque pour ce client, il manquera pour le suivant.

Le manque est porté par la **ligne** (`order_items.missing_quantity`, borné par
une contrainte CHECK en base : jamais plus que commandé), la commande garde la
date du dernier signalement (`orders.missing_reported_at`). Remettre une ligne à
zéro retire le signalement — une erreur de saisie se corrige.

Le statut de la commande ne change pas. D'où deux ajustements côté poste :
l'événement temps réel ne portait que le statut, le poste recharge donc la
commande quand le motif est `missing_items` ; et les cartes identiques ne sont
plus regroupées si l'une d'elles a un manque.

Route : `PATCH /orders/:id/produits-manquants`, mêmes droits qu'une transition
(un poste ne touche que SA buvette — test dédié dans `orders.controller.spec`).

### Ce que voit le client

- **Live Activity** : le libellé devient « Produit manquant · passez au
  comptoir », et la mise à jour porte une **alerte** APNs qui allume l'écran —
  une mise à jour ordinaire change l'affichage en silence, ce qui ne suffit pas
  pour une nouvelle qui demande un geste. Le libellé suffit aux anciennes
  versions de l'app ; la build 15 affiche en plus le détail (« Manquant : 1×
  Bière ») en rouge, et l'îlot dynamique aussi.
- **Sans Live Activity active** (Android, web, activité balayée), une
  notification prend le relais — jamais les deux. La toucher ouvre « Mes
  commandes ».
- **« Mes commandes »** (build 15) : un bandeau « Produit manquant — Il manque
  1× Bière. Rendez-vous au point de retrait Buvette Nord. »

La charge utile APNs est désormais construite par une fonction pure
(`construirePayloadLiveActivity`), testée : Apple accepte une clé mal nommée et
l'ignore, et l'activité resterait figée sans rien dire.

Au passage, la Live Activity envoie le **numéro court** (`18`) — elle envoyait
encore le numéro long (`BE-000023`), le widget ajoutant « N° » devant.

### HS : retirer un produit de la carte

HS = statut `OUT_OF_STOCK` : le menu public ne montre que les produits
`ACTIVE`. Aucun écran ne permettait de le poser. Désormais :

- dans le **dashboard manager**, fiche de la buvette, un bouton « En vente / HS »
  par produit (la ligne s'estompe quand il est HS) ;
- au **poste**, un bandeau « Hors carte » liste les produits HS de la buvette,
  chacun avec « Remettre en vente » — c'est le comptoir qui sait quand un fût
  est changé. Route `PATCH …/products/:productId/disponibilite`, ouverte à
  l'opérateur mais limitée à SA buvette et à ces deux états : un produit masqué
  ou archivé par un manager ne se remet pas en vente depuis le comptoir.

### Ce qui n'est PAS fait

Le **remboursement** : il se règle au comptoir (remplacement ou geste
commercial), là où le client est invité à se présenter. Un remboursement
partiel automatique via Stripe est possible, mais il déplace de l'argent —
c'est une décision à part.

### Vérifications

- 11 tests d'intégration sur base réelle (`produits-manquants.int-spec.ts`) :
  signalement, carte, historique, alerte, relais par notification, annulation,
  refus (quantité, ligne d'une autre commande, commande terminée), contrainte
  CHECK, produit masqué intouché, remise en vente et ses refus.
- Tests unitaires : charge utile APNs, isolation des buvettes sur la nouvelle
  route. 539 au total.
- Vérifié à l'écran, en local : poste (signalement, bandeau Hors carte,
  annulation, remise en vente) et « Mes commandes » (bandeau client).
- Le widget Swift ne se compile pas sous Windows : il le sera par la build EAS.


---

## Phase 36 — L'alerte « produit manquant », lisible (17/09/2026)

Premier essai sur iPhone (build 15), trois défauts :

1. **L'écran verrouillé débordait.** iOS limite la hauteur d'une Live Activity
   et ROGNE ce qui dépasse, en haut comme en bas. Marque, étape, détail du
   manque, progression et bouton « Je suis arrivé » ne tenaient pas : la marque
   disparaissait, le bouton vert était coupé à moitié. En cas de manque, le
   widget s'en tient désormais à l'essentiel : un en-tête dédié (« Produit
   manquant », « Rendez-vous au point de retrait », le numéro de commande à
   droite), la ligne « Manquant : … », la progression. Plus de bouton
   d'arrivée : la consigne est déjà d'y aller. L'îlot dynamique suit la même
   logique (numéro à droite, consigne au centre, manque en bas, numéro en rouge
   dans la pilule).

2. **« Retrait prévu à 00:00 ».** Un lieu permanent génère chaque jour ses
   créneaux à partir des modèles du club ; un modèle « immédiat » couvre la
   journée et commence donc à minuit. Le widget en affichait le début comme une
   heure de rendez-vous. Le serveur n'envoie plus d'heure pour un créneau
   immédiat ni pour un créneau de 12 h ou plus (`creneauAffichable`, testé).
   Corrigé côté serveur : effectif sans nouvelle build.

3. **Le suivi de commande ne disait rien du manque.** L'écran « Suivi N° … »
   affiche maintenant le même bandeau que « Mes commandes » (composant partagé
   `MissingItemsBanner`, pour que le client lise la même phrase partout), et la
   ligne concernée en rouge — barrée seulement si elle manque en entier.

Le libellé serveur passe de « Produit manquant · passez au comptoir » (tronqué
sur une ligne) à « Produit manquant » ; la consigne a sa propre ligne.


---

## Phase 37 — Suspendre un club suspend vraiment (18/09/2026)

`OrgStatus` existait depuis les origines, et le back-office savait le changer.
Mais **aucune ligne de code ne le lisait** : un club « suspendu » restait visible
dans l'application, sa carte s'ouvrait, ses commandes partaient. Le bouton
« Désactiver » ne changeait qu'une étiquette.

### Ce que la suspension ferme

Quatre portes, côté client :

1. la **découverte** — le lieu disparaît de la recherche et de la proximité
   (filtre `CLUB_EN_SERVICE` dans la requête de `public-venues`) ;
2. l'**événement et sa carte** — 404, le même que pour un événement privé
   auquel on n'est pas invité. Pas 403 : l'état du compte d'un club ne regarde
   pas le public ;
3. la **création de panier** ;
4. le **paiement** — vérifié une seconde fois : un panier ouvert avant la
   suspension ne doit pas pouvoir être réglé après.

Le message rendu au client ne parle jamais de suspension : « Ce lieu ne prend pas
de commande pour le moment. »

### Ce qu'elle ne ferme PAS, volontairement

Les écrans de l'équipe. Une suspension ne doit pas laisser en plan les commandes
**déjà payées** : le comptoir les prépare et les remet, le club garde sa
comptabilité. Fermer les postes ferait perdre de l'argent à des clients qui n'y
sont pour rien. Les deux tableaux affichent en revanche un bandeau — sans lui,
une équipe constaterait un silence sans le comprendre, et chercherait la panne
du mauvais côté.

### Vérification

`test/integration/statut-organisation.int-spec.ts`, sur base réelle, passe par
les **vrais contrôleurs** : rejouer le filtre à la main aurait prouvé qu'il
fonctionne, pas qu'il est branché — c'est exactement ce qui manquait ici. Sur le
code d'avant, 4 de ces 7 tests échouent ; les 3 autres décrivent ce qui ne devait
pas changer (club actif, réactivation, commandes payées toujours servables).

Déployé après vérification qu'aucune organisation n'était suspendue en
production : faire respecter ce statut aurait sinon fait disparaître un club en
service.

---

## Phase 38 — Revenir dans l'app après avoir payé (18/09/2026)

### Le sentiment de sortir de l'application

Le paiement s'ouvre dans une feuille Safari INTÉGRÉE (`openBrowserAsync`) :
techniquement, le client n'a jamais quitté Break Eat. Ce qui le faisait sortir,
c'est la suite. L'app attendait que la feuille se referme pour aller chercher
la commande, et cette fermeture dépendait d'un rebond `breakeat://` lancé en
JavaScript depuis la page de retour — qu'iOS ignore quand il n'est pas
déclenché par un appui. Le client payait, se retrouvait devant une page web
« Paiement accepté », et devait revenir à la main.

Le renversement : la commande ne naît pas du retour du navigateur, elle naît du
webhook Stripe. L'app n'a donc aucune raison d'attendre la feuille. Le sondage
démarre maintenant EN MÊME TEMPS que l'ouverture de la page, et c'est lui qui
referme la feuille dès que la commande existe. Le rebond `breakeat://` reste en
place, mais il n'est plus le seul chemin de retour — il n'en est plus qu'un
raccourci.

Deux échéances plutôt qu'une : cinq minutes tant que la page est ouverte (le
client saisit sa carte), vingt secondes après sa fermeture (le webhook a pris
du retard). Et une ouverture qui échoue — `openBrowserAsync` refuse une seconde
feuille quand une première est déjà là — interrompt l'attente au lieu de la
laisser courir : sans page de paiement, aucune commande ne peut naître.

Le mode test de Stripe n'entre pour rien dans tout cela : il change les cartes
acceptées, pas le chemin de retour.

### « BE-00000005 » là où le comptoir annonce « 5 »

`dailyNumber` était lu en base par `commandeDuPanier`… puis jeté au moment de
construire la réponse. L'écran de confirmation et la Live Activity n'avaient
donc que la référence longue à afficher, et la Live Activity la gardait jusqu'à
la première poussée du serveur.

Le numéro court part nu (« 5 ») vers la Live Activity : c'est la carte qui écrit
« N° » devant, et c'est aussi ce que le serveur enverra ensuite. Deux formats
différents feraient changer le libellé sous les yeux du client.

La référence longue ne disparaît pas — elle reste sous le numéro, en petit. Elle
est unique à vie, là où le numéro du jour recommence à 1 chaque matin : c'est
elle que le support retrouvera dans six mois.

### Le reçu porte à qui il est délivré

Un ticket anonyme ne se fait pas rembourser. Une note de frais, une comptabilité
de club ou une réclamation demandent toutes de savoir qui a payé : l'adresse du
client figure désormais sur le reçu, sous les deux numéros. Elle seule — le reçu
ne porte toujours ni domicile ni moyen de paiement.

Un compte supprimé ne bloque pas le document : la ligne disparaît, le reçu reste
lisible. Le justificatif d'un achat déjà payé survit à son acheteur.

---

## Phase 39 — Payer dans l'app, pour de bon (18/09/2026)

La phase 38 avait rendu le retour automatique. Elle n'avait pas retiré la page
web : le client voyait toujours une adresse `checkout.stripe.com` s'ouvrir, et
disait — à juste titre — qu'il sortait de l'application. Une page hébergée dans
une feuille Safari reste une page hébergée.

### Ce qui remplace la page

La feuille de paiement du SDK Stripe, qui s'ouvre PAR-DESSUS l'écran comme un
sélecteur de photos. Pas de navigateur, pas d'adresse, pas de retour à
négocier : le client voit Break Eat derrière, et l'app reprend la main à la
seconde où il a payé. Aucun numéro de carte ne traverse notre code — pas
davantage qu'avant : la feuille appartient au SDK, et ne rend qu'un oui ou un
non.

Côté serveur, c'est une simple `PaymentIntent` au lieu d'une `Checkout Session`.
**Le webhook ne change pas d'une ligne** : il écoutait déjà
`payment_intent.succeeded` et lisait `metadata.cartId`. C'est ce qui a rendu
cette bascule sûre — les deux chemins font naître la commande exactement de la
même façon, et `figerEtEngager` leur fait laisser le panier dans le même état.

### Ce qui reste de l'ancien chemin, et pourquoi

Le navigateur n'a pas de feuille native : l'app web garde donc la page hébergée.
Metro choisit tout seul, par `paiement.ts` (web) et `paiement.native.ts`
(téléphone) — le bundle web ne contient aucune trace du SDK natif, ce qui a été
vérifié sur l'export.

Le téléphone garde le même repli dans UN cas : quand le serveur n'a pas de clé
publiable. Un paiement impossible serait pire qu'un paiement qui sort de l'app.
Le serveur le dit dans ses journaux, et le contrôle de démarrage réclame
désormais `STRIPE_PUBLISHABLE_KEY` comme les autres.

### La clé publiable vient du SERVEUR

Elle est publique par construction — elle ne peut qu'ouvrir un paiement, jamais
le lire ni le modifier. La servir par l'API plutôt que la geler dans la build a
une conséquence pratique : passer du mode test au mode production ne demande pas
de relivrer l'application.

### Reprendre une intention plutôt qu'en ouvrir une seconde

La clé d'idempotence ne suffisait pas : le montant peut changer entre deux
passages sur l'écran de paiement (points de fidélité), et Stripe refuse alors
une clé déjà vue avec des paramètres différents. `reprendreIntention` relit
l'intention du panier, la remet au bon montant si elle est encore réglable, et
ne rend `null` que si elle est payée, annulée ou en cours — auquel cas une
neuve s'ouvre.

### Apple Pay

Il passait par la page hébergée, qui le proposait d'elle-même. La feuille
native le demande explicitement : un identifiant marchand Apple, qui se crée
dans le portail développeur et ne peut pas être inventé ici — en déclarer un qui
n'existe pas ferait échouer la signature de la build. Le code est écrit pour
s'allumer dès que `APPLE_MERCHANT_ID` est posé, et reste silencieux sans lui.
En attendant, la carte fonctionne, dans l'app.

---

## Phase 40 — Apple Pay : ne pas le proposer tant qu'il ne marche pas (18/09/2026)

Le certificat Apple Pay a été produit et déposé chez Stripe, mais **pas activé** :
Stripe prévient que l'activer révoquerait les certificats déjà créés sur cet
identifiant marchand — `merchant.com.shapper.breakeat` étant partagé avec
l'application précédente, encore publiée.

`APPLE_MERCHANT_ID` a donc été RETIRÉ de `eas.json`. Le raisonnement tient en
une phrase : tant que Stripe ne peut pas déchiffrer les jetons Apple Pay, l'app
ne doit pas le proposer, car l'échec arriverait APRÈS que le client a posé son
doigt — c'est-à-dire au moment où il croit avoir payé. Un moyen de paiement
absent se remarque à peine ; un moyen de paiement qui échoue au dernier instant
fait perdre la commande et la confiance.

La sortie propre est un identifiant marchand SÉPARÉ pour cette application. Un
par app est le cas normal : l'ancien certificat n'est jamais touché, le nouvel
identifiant part vierge, et la limite de deux certificats — qui se compte par
identifiant — cesse de serrer.

### Le piège trouvé en vérifiant : `null` devient `{}`

En contrôlant que le retrait avait bien pris effet, `expo config` a répondu
`applePayMerchantId: {}` là où le code écrivait `?? null`. Expo sérialise le
`null` de la configuration en objet vide — **qui est vrai en JavaScript**.

Le test d'existence côté app (`|| undefined`) laissait donc passer `{}` : la
feuille se serait ouverte en réclamant Apple Pay avec un identifiant
inutilisable, et le paiement serait devenu impossible **pour tout le monde**,
pas seulement pour Apple Pay. Une variable retirée aurait cassé plus qu'une
variable posée.

Corrigé des deux côtés, parce qu'un seul n'aurait tenu que jusqu'au prochain
détour : la clé est maintenant ABSENTE de `extra` quand la variable n'existe pas,
et le code n'accepte qu'une chaîne commençant par `merchant.` — la seule forme
qu'un identifiant marchand Apple puisse avoir. Les deux cas ont été vérifiés
avec et sans la variable.

La leçon générale : une valeur de configuration qui traverse une sérialisation
ne revient pas forcément telle qu'elle est partie. Ce qu'on vérifie n'est pas ce
qu'on a écrit, c'est ce qui arrive de l'autre côté.

---

## Phase 41 — Les clubs lisent leurs données eux-mêmes (18/09/2026)

Un club demandait « quel est le trafic de connexion sur l'application chez
nous ? » et personne ne pouvait répondre : rien ne l'enregistrait. Il demandait
la liste de ses clients, et il fallait que quelqu'un se connecte pour la lui
envoyer. Deux manques différents, une même conséquence : le club dépendait de
nous pour connaître son propre public.

### Le fichier client : déduit, jamais collecté

Tout vient des commandes déjà enregistrées. Un club voit qui a commandé CHEZ
LUI, combien de fois, pour quel montant, depuis quand, dans quels lieux, et quel
produit revient le plus. Rien de nouveau n'est demandé au client.

Deux décisions structurantes :

- **Le périmètre financier est celui de la comptabilité** — paiement réussi,
  commande non annulée. Deux conventions différentes donneraient deux totaux
  pour le même client, et c'est la page affichant le plus petit qu'on croirait
  cassée.
- **L'export passe par la même fonction que l'écran.** Un fichier qui diverge de
  ce qui est affiché fait douter des deux.

L'OPÉRATEUR n'y a pas accès : il tient un comptoir, il n'a rien à faire avec les
adresses de la clientèle. Le rôle MARKETING, lui, existe pour ce travail.

### Le CSV : trois détails qui décident si le fichier s'ouvre

Point-virgule (Excel français lit la virgule comme séparateur décimal et
rangerait tout dans une colonne), marque d'ordre UTF-8 (sans elle les accents
deviennent illisibles — sur un fichier de noms, c'est rédhibitoire), et fins de
ligne CRLF.

Un quatrième, moins visible : une cellule commençant par `=`, `+`, `-` ou `@`
est EXÉCUTÉE à l'ouverture par Excel. Comme ces fichiers portent des noms
choisis par les clients eux-mêmes, la valeur est préfixée d'une apostrophe.
C'est une injection à part entière — elle ne traverse pas notre code, elle
s'exécute chez celui qui ouvre le fichier.

### La fréquentation : ce que les commandes ne voient pas

Une commande ne connaît que la seconde moitié de l'histoire. Le visiteur qui
regarde la carte et repart sans rien prendre n'existe nulle part — or c'est
précisément lui qui intéresse un club.

Une ligne par VISITEUR, par TYPE de visite, par PÉRIMÈTRE et par fenêtre de
trente minutes. Dix allers-retours entre la carte et le panier sont UNE visite,
pas dix : c'est ce qui rend le chiffre comparable d'un match à l'autre, et ce
qui empêche la table d'enfler. Le mécanisme n'est pas dans le code mais dans un
index unique PostgreSQL — vérifié sur base réelle, dix appels donnent une ligne
à dix passages.

Trois garde-fous, parce que la route d'écriture est ouverte aux visiteurs NON
connectés (c'est tout son intérêt) :

1. le club est **déduit** du lieu ou de l'événement, relus en base — l'app ne
   peut pas attribuer des visites à qui elle veut ;
2. un lieu inconnu n'écrit **rien** ;
3. l'échec est **silencieux** : une mesure d'audience ne doit jamais empêcher un
   client de commander.

Côté application, l'appel ne passe pas par le client HTTP habituel : une
statistique ne doit JAMAIS déclencher un renouvellement de session. Le jeton de
renouvellement est à usage unique, et le dépenser pour une mesure risquerait la
session d'un client en train de payer. Jeton expiré ⇒ visite comptée comme
anonyme, et c'est très bien.

### La limite, écrite à l'écran

La mesure repose sur un identifiant d'INSTALLATION que l'application fournit
elle-même. Elle compte donc des appareils, pas des personnes ; une
réinstallation compte double ; et rien n'empêcherait de fabriquer de fausses
visites. Ce sont des ordres de grandeur d'audience, pas des chiffres certifiés
comme l'est le chiffre d'affaires. La page le dit, sous les compteurs — un
chiffre dont on tait les limites finit toujours par être cité comme une preuve.

### Ce qui n'a PAS été fait, et pourquoi

L'envoi de campagnes publicitaires à partir de ces segments. La prospection par
e-mail vers des particuliers demande un accord préalable, et commander à un
stand n'est pas un accord. Le jour où ce sujet reviendra, il faudra une case
d'accord horodatée, un export qui la respecte, et un moyen de se désinscrire
dans chaque message.

---

## Phase 42 — Trois verrous de sécurité (18/09/2026)

Audit du code contre une liste de contrôle courante, puis correction des trois
manques les plus rentables. Le reste était déjà en place : argon2, jetons de
renouvellement HACHÉS en base avec rotation, validation stricte des entrées
(tout champ non déclaré est rejeté), erreurs muettes en production avec
référence de corrélation, CORS fermé, webhooks signés, aucun secret dans le
code, aucun téléversement de fichier — donc pas de surface d'attaque associée.

### 1. La limitation de débit, et pourquoi elle ne peut PAS compter par IP

Nos clients commandent depuis un stade : des centaines de téléphones derrière le
même wifi, donc la même adresse IP publique. Une limite serrée par IP aurait
bloqué une buvette entière au coup d'envoi — la protection serait devenue la
panne.

Deux compteurs, donc : un LARGE par IP (600/minute, qui n'attrape qu'un script)
et un SERRÉ par ADRESSE E-MAIL (8 par quart d'heure), qui ne s'applique qu'aux
routes d'authentification portant une adresse. Un attaquant qui change d'IP à
chaque essai reste bloqué ; un stade entier qui se connecte ne l'est jamais.

**Deux pièges rencontrés, tous deux trouvés par l'essai et non par la lecture :**

- une première version posait la limite serrée par décorateur. Le garde GLOBAL
  lisait le même décorateur et l'appliquait PAR IP : l'essai a montré un
  « voisin » de la même adresse bloqué du premier coup. C'est exactement la
  panne qu'on voulait éviter, et elle serait passée en production sans cet
  essai ;
- `@SkipThrottle()` sans argument ne vise qu'un compteur nommé `default`. Nos
  compteurs s'appellent `ip` et `adresse` : les routes qu'on croyait exemptées —
  les webhooks Stripe, le contrôle de santé — ne l'auraient pas été. Les deux
  noms sont désormais écrits explicitement, dans une constante partagée.

Le ciblage vit dans la CONFIGURATION du compteur, pas dans des décorateurs
posés route par route : une nouvelle route d'authentification sera protégée sans
que personne ait à y penser.

### 2. Les en-têtes de sécurité

`helmet`, avec une politique de contenu écrite à la main. Le défaut aurait
bloqué les deux pages HTML servies par l'API — le reçu et le retour de paiement
— qui portent leurs styles et leur script EN LIGNE. La seconde est sur le chemin
de l'argent : un client qui vient de payer y passe.

La politique n'autorise rien par défaut et ne s'ouvre que sur ces deux points,
commentés. Elle est tenue par des tests qui exécutent le vrai `helmet` et
vérifient l'en-tête RÉELLEMENT posé — pas l'objet de configuration. Ces tests
gardent les deux côtés : qu'on ne la relâche pas, et qu'on ne la resserre pas
par réflexe en cassant le paiement.

### 3. `trust proxy`

Railway place l'API derrière son routeur. Sans ce réglage, Express voit
l'adresse du proxy pour tout le monde : les deux compteurs auraient partagé un
seul seau, et le premier client actif aurait bloqué tous les autres. C'est la
faute classique de la limitation de débit, et elle ne se voit qu'en production.

### 4. Next.js

15.5.18 → 15.5.25. Deux avis CRITIQUES corrigés en 15.5.24 ; montée corrective
dans la même version mineure. Il ne reste aucun avis critique dans l'arbre de
production, ni aucun avis sur Next.

---

## Phase 43 — Ce qu'un club sait de ses clients (19/09/2026)

### Nouveaux visiteurs, à la place des « téléchargements par lieu »

Le club demandait combien de personnes avaient téléchargé l'app chez lui. C'est
**impossible**, et pas par faiblesse de notre code : un téléchargement se passe
sur l'App Store, avant la première ouverture, et Apple ne donne que des totaux
par pays.

Ce qu'on mesure à la place vaut mieux : l'appareil dont la toute PREMIÈRE
ouverture de l'application a eu lieu chez ce club. Quelqu'un qui télécharge sans
jamais ouvrir n'apporte rien à personne.

`DISTINCT ON` — une particularité PostgreSQL — rend la chose en une requête :
pour chaque appareil, sa ligne la plus ancienne, avec le lieu. Vérifié sur base
réelle : un visiteur venu d'un autre stade n'est pas une découverte, et une
découverte d'il y a un an n'entre pas dans une période d'une semaine.

### Prénom et nom, séparés

`display_name` portait tout : « Jo », « Jo Bricole », ou ce qu'Apple voulait
bien donner. Lisible à l'écran, inutilisable dans un fichier remis à un club.

Découper un champ unique n'est jamais fiable — « Jean-Pierre De La Tour »
n'obéit à aucune règle — donc on demande les deux. Les colonnes restent
NULLABLES et le resteront : les comptes antérieurs n'en ont pas, et Apple ne
transmet le nom qu'à la toute première autorisation, pas toujours. Les rendre
obligatoires bloquerait ces inscriptions-là.

`nomAffiche()` décide à UN seul endroit de ce qu'on montre : prénom + nom si on
les a, sinon la saisie, sinon le début de l'adresse — plutôt qu'une carte de
commande signée « undefined ».

Le téléphone est vérifié dans sa FORME seulement. Le comptoir s'en sert pour
joindre un client qui ne vient pas chercher sa commande ; prétendre l'avoir
vérifié demanderait un code par SMS.

### La fiche d'un client, et l'isolation entre clubs

Ses commandes, leurs articles, ses totaux. Strictement dans le périmètre du
club : il voit ce qui a été commandé CHEZ LUI, jamais ailleurs. Un fichier
client ne doit pas devenir une fenêtre sur la concurrence — vérifié par un test
d'intégration où le même client commande dans deux clubs.

Les agrégats de la fiche viennent de `lister()`, la même fonction que le
tableau. Une fiche qui afficherait un autre total ferait douter des deux.

### Un piège évité de justesse : l'ordre des routes

`GET /clients/:clientId` déclarée AVANT `GET /clients/export` aurait fait
prendre « export » pour un identifiant de client — le téléchargement aurait
répondu 400. NestJS résout dans l'ordre de déclaration. Mon propre commentaire
disait « déclarée après », le code disait l'inverse : c'est le commentaire qui a
trahi l'erreur.

### Les campagnes, segmentées par lieu

Un club qui tient plusieurs adresses n'a aucune raison d'annoncer une soirée au
Vélodrome aux clients de son annexe. Le message arriverait à des gens qu'il ne
concerne pas — et c'est ainsi qu'on se fait couper les notifications,
définitivement, par les clients eux-mêmes.

`venueId` est vérifié comme appartenant au club : sans cela, un club pourrait
s'adresser aux clients d'un autre en devinant un identifiant. Nul = tous les
clients du club, le comportement existant ne change pas. Et la diffusion
PLATEFORME — tous clubs confondus — reste au back-office, réservée au
super-admin.

---

## Phase 44 — Dire au client qu'il a été remboursé (19/09/2026)

### Le constat

La base savait déjà l'enregistrer : `PaymentStatus` porte `REFUNDED` et
`PARTIALLY_REFUNDED` depuis les origines. L'API le renvoyait même déjà, les
routes de commande utilisant `include` et non `select`.

**Personne ne le lisait.** Une commande remboursée s'affichait « Récupérée »,
comme si de rien n'était. Le client voyait l'argent revenir sur son compte sans
que l'application lui en dise un mot — ou, pire, ne le voyait pas revenir et
n'avait aucune trace de la décision.

### Pourquoi c'était à faire MAINTENANT, et pas « quand Flaix arrivera »

L'EXÉCUTION d'un remboursement dépend de qui encaisse : seule la clé qui a créé
le paiement peut le rembourser. Le jour où un partenaire encaissera à notre
place, c'est lui qui déclenchera.

Son AFFICHAGE, non. Quel que soit celui qui rend l'argent, c'est dans CETTE
application que le client vient voir où en est sa commande. Ce bandeau vaut donc
dans tous les scénarios — il n'y a rien de spéculatif à l'écrire.

### Deux décisions d'affichage

**Bleu, et non rouge.** Le rouge dit « problème », et il est déjà pris par
l'annulation et le produit manquant. Un remboursement est une information :
l'argent revient. Le teinter en rouge inquiéterait un client à qui il n'arrive,
au fond, rien de grave.

**Le délai est écrit noir sur blanc.** « Comptez quelques jours ouvrés, selon
votre banque. » Ce n'est pas du remplissage : l'argent ne revient pas à la
seconde, et un client qui ne voit rien sur son compte le lendemain croit qu'on
ne l'a pas remboursé. C'est le message que reçoit un service client juste après
chaque remboursement.

**Et il n'est JAMAIS masqué par l'état de la commande.** Un remboursement
arrive presque toujours APRÈS que tout est terminé : le limiter aux commandes en
cours reviendrait à ne l'afficher quasiment jamais. La première version le
faisait — c'est l'erreur à ne pas refaire.

### Ce qui manque encore

Le MONTANT remboursé n'est pas stocké : `Payment` porte le montant d'origine et
un statut, rien d'autre. Le bandeau reste donc factuel — « remboursement
partiel », sans dire combien. Afficher une somme demanderait une colonne, et
donc une décision : elle n'a de sens que le jour où le remboursement sera
déclenché depuis nos écrans.

---

## Phase 45 — La carte, entre les mains du comptoir (19/09/2026)

### Le geste qui manquait

Un produit ne pouvait passer « en rupture » qu'en RÉACTION : le comptoir
signalait un manquant sur une commande déjà passée, et le produit disparaissait
de la carte au passage. Autrement dit, **il fallait qu'un client ait commandé le
Coca pour qu'on puisse dire qu'il n'y en a plus.**

Or le comptoir sait avant. Le fût est vide, le carton est parti. Le panneau « La
carte » du poste opérateur liste les produits de SA buvette et permet de retirer
ou de remettre en vente, sans attendre une commande ni un manager qui n'est pas
derrière le comptoir.

Deux détails qui comptent en service :
- un filtre, parce qu'une carte de quarante produits ne se parcourt pas à la
  main un soir de match ;
- les produits masqués par un manager (`INACTIVE`, `ARCHIVED`) sont affichés
  **sans bouton**, avec la raison. Le serveur refuse de les basculer : offrir un
  bouton qui échoue serait pire que n'en offrir aucun.

Rien de tout cela ne touche les autres buvettes : les produits leur
appartiennent déjà, et le serveur refuse tout produit d'une autre buvette. La
règle était donc déjà tenue — il manquait seulement le geste.

### Dupliquer une buvette avec sa carte

Quatre points de retrait qui vendent la même chose, c'est quatre fois la même
carte à ressaisir, et autant d'occasions de se tromper sur un prix ou un taux
de TVA.

Ce qui est copié : catégories, produits, prix, TVA, descriptions, images. La
copie est ensuite **parfaitement indépendante** — c'est la propriété qui compte,
et elle est vérifiée sur base réelle : mettre un produit en rupture sur la copie
laisse l'original en vente.

Ce qui ne l'est PAS, et pourquoi :

- **le stock** : les quantités décrivent un comptoir physique. Les recopier
  annoncerait des bouteilles qui n'existent pas. Sans ligne de stock, un produit
  est « non suivi », donc commandable — la règle déjà en place ;
- **le rattachement aux événements** : une buvette dupliquée pendant un match
  apparaîtrait aussitôt chez les clients, sans point de retrait ni équipe
  derrière. Le club la rattache quand elle est prête ;
- **le code de parrainage**, unique par définition ;
- **l'état** : la copie naît FERMÉE. Une buvette qui s'ouvrirait seule prendrait
  des commandes que personne n'attend.

Un produit en rupture chez l'original repart **en vente** sur la copie : la
rupture décrit le stock d'un comptoir, pas le produit.

Tout se fait en UNE transaction. Une carte à moitié copiée serait pire qu'un
échec franc : le club croirait avoir tout, et découvrirait les manques un soir
de service.

## Phase 46 — Le contrat signé, lisible sans le télécharger (19/09/2026)

### Une section « Documentation » dans le tableau de bord

Le contrat entre Break Eat et le club vivait dans une boîte mail. Le dashboard
manager porte désormais une section **Documentation** : on y dépose des PDF, on
les relit **dans la page**, on en garde plusieurs, on en supprime.

Lire sans télécharger n'est pas un détail : un document qu'il faut d'abord
enregistrer sur un bureau pour le relire finit par ne plus être relu.

### Le contenu vit dans la base, et c'est assumé

`documents.content` est un `BYTEA`. L'alternative — un stockage objet —
demanderait des identifiants que personne n'a posés, et bloquerait la
fonctionnalité sur une inscription chez un hébergeur. Ces documents sont peu
nombreux (un contrat par club), petits, et lus rarement.

Ce que ça simplifie, et qui compte pour un CONTRAT : **aucune adresse
publique**. La lecture passe par la même authentification que le reste, sans
lien signé à faire expirer, rien à deviner. Le jour où le volume l'exigera,
déplacer le contenu vers un stockage objet ne touchera qu'un service.

### Trois garde-fous

- **Le type est vérifié sur le CONTENU**, pas sur ce que le navigateur annonce :
  un vrai PDF commence par `%PDF-`. L'en-tête de type se change en une ligne,
  pas les premiers octets d'un fichier.
- **La borne de 10 Mo est posée deux fois** : dans l'intercepteur, qui arrête le
  téléversement avant qu'il ne traverse le réseau, et dans la base
  (`documents_taille_raisonnable`), pour le jour où une route oublierait.
- **Le filtre porte sur le document ET sur le club.** `findFirst` avec
  l'organisation, jamais `findUnique` sur l'identifiant seul : sinon, connaître
  un identifiant suffirait à lire le contrat d'un autre club.

Réservé aux rôles de DIRECTION (`MANAGE_ROLES`) : un contrat ne regarde ni le
comptoir ni l'équipe marketing.

### Un iframe ne sait pas poser un en-tête

L'aperçu ne peut pas être un simple `<iframe src="…/fichier">` : le jeton voyage
dans un EN-TÊTE, et un iframe n'en pose pas. L'app lit donc le fichier
elle-même, le remet au navigateur comme objet local, et **révoque** l'adresse à
la fermeture — sinon le PDF reste en mémoire tant que l'onglet est ouvert.

Huit essais sur base réelle, dont le contenu rendu **octet pour octet** : un
contrat qui revient abîmé ne vaut rien.

---

## Phase 47 — Une barre du bas à cinq places (19/09/2026)

### Ce qui n'était atteignable que depuis l'accueil

La barre portait trois destinations : Lieux, la pastille centrale, Panier. Les
**alertes** et le **profil** étaient deux icônes dans le bandeau orange de
l'accueil — donc introuvables depuis le panier, une commande, ou n'importe quel
autre écran.

Cinq places désormais : **Lieux · Panier — la PASTILLE — Alertes · Profil**. À
gauche le parcours d'achat, à droite ce qui appartient au client, au milieu ce
pour quoi il rouvre l'application. Les deux icônes du bandeau ont été retirées :
deux cloches sur le même écran n'ont pas de sens.

### Deux compteurs qui suivent le client

Le panier porte le nombre d'articles, les alertes le nombre de non-lues, « 99+ »
au-delà — trois chiffres ne tiennent pas dans une pastille de 18 px.

Les deux sont lus par **sélecteur scalaire** sur les stores Zustand. Rendre un
objet re-rendrait la barre à chaque changement de panier, sur tous les écrans.

### La géométrie est une source unique

Trois constantes en tête de `app-bottom-bar.tsx` — écart bas, hauteur de barre,
débord de la pastille — et `BOTTOM_BAR_SPACE` en dérive. Les modifier dans
`styles` sans les reporter remettrait un bouton sous la barre : c'est ce qui
était arrivé au bouton « Choisir un créneau », dont la moitié basse
disparaissait. La borne est arrondie vers le HAUT : trop d'espace réservé ne se
voit pas, trop peu cache un bouton.

---

## Phase 48 — L'anneau de suivi, et l'éclair qui change de couleur (21/09/2026)

### Savoir où en est sa commande sans ouvrir l'écran

La pastille centrale porte un anneau qui dit l'avancement, depuis n'importe quel
écran : **jaune au tiers** (reçue) → **orange aux deux tiers** (préparation) →
**vert plein** (prête) → **vert plein + ✓** (récupérée) → **bleu + flèche**
(remboursée). L'éclair prend la même couleur, en fondu.

**Des paliers RÉELS, jamais un pourcentage inventé** : on ne sait pas si une
préparation en est à 30 ou à 50 %. Une maquette proposait 0–20 %, 20–55 % : ce
serait afficher 80 % quand personne n'a commencé.

### Trois règles qui décident de ce qu'on voit

`lib/suivi-commande.ts`, fonction PURE, couverte par 12 essais :

1. une commande **en cours** l'emporte toujours ; s'il y en a plusieurs (deux
   buvettes), on suit **la plus avancée** — c'est elle qui va faire bouger le
   client ;
2. sinon la dernière commande terminée, si elle l'a été il y a moins de dix
   minutes (`DUREE_FIN_MS`) ;
3. un remboursement **partiel** ne passe pas au bleu : la commande continue
   d'être servie.

⚠️ Aucun code n'écrit `REFUNDED` aujourd'hui : le bleu ne s'allumera qu'une fois
les remboursements enregistrés (Flaix ou webhook Stripe).

### Le réseau ne travaille que pendant une commande

Chargement à l'ouverture, au retour au premier plan, après un paiement ; puis
sondage toutes les dix secondes **tant qu'une commande est en cours**, et rien
sinon. L'écran « Mes commandes » publie ce qu'il charge dans `suivi.store` : la
barre s'en sert au lieu de refaire l'appel.

### L'éclair est un VECTEUR, et pourquoi

Le premier éclair était une image (néon sur fond orange) : couleurs figées,
impossible à recolorer. Le fichier Canva fourni ensuite était un SVG… qui
enveloppait une IMAGE — Canva fait cela quand l'élément d'origine est une image.
Son contour a donc été **retracé** (31 sommets, angles arrondis compris) et
vérifié par superposition à l'original. Copie propre :
`logo/eclair-vectorise.svg`.

Un contour plus sombre accompagne chaque couleur : sur fond blanc, un éclair
jaune sans contour ne se lit pas.

### Le piège : `Animated` ne met pas à jour un dessin SVG sur le web

Vérifié dans l'aperçu web : l'anneau passait bien au vert mais **restait au
tiers**, et l'éclair restait jaune. Les valeurs animées passées à un tracé SVG
ne se propagent pas côté navigateur. `useGlissement` fait donc avancer de
simples valeurs d'état, image par image — ça marche partout, et ça ne tourne
qu'au changement d'étape, rare. Le flottement et l'onde restent sur `Animated` :
ce sont des vues, pas des tracés.

« Réduire les animations » (réglage système) est respecté.

### Au passage

Le bouton « Clique ici pour nous avertir… » débordait de sa pilule : aucune
marge latérale, et l'icône de main prenait la largeur dont le texte avait
besoin. Deux lignes forcées de longueur voisine, icône retirée, marge ajoutée.

---

## Phase 49 — Deux compteurs qui mentaient (21/09/2026)

Découverts en lisant les chiffres d'un vrai club : la carte du haut annonçait
**1 nouveau visiteur**, la ligne du même lieu **0**. Un seul lieu.

### « Nouveaux visiteurs » : la première ouverture n'est jamais dans un lieu

À chaque lancement, l'application signale d'abord un `APP_OPEN` **sans lieu**
(l'écran d'accueil), avant que le client ne choisisse un stade. Le calcul
prenait la toute première ligne de chaque appareil :

- la colonne « Nouveaux » d'un lieu restait donc **toujours à zéro** ;
- la carte du haut, elle, ne vérifiait pas OÙ la découverte avait eu lieu : elle
  comptait tout appareil ouvert pour la première fois dans la période, y compris
  chez un autre club.

La règle est maintenant la même partout : **le premier LIEU jamais ouvert** est
chez ce club (et dans ce lieu si on en a choisi un). Un essai vérifie que la
carte du haut et la somme des lieux ne peuvent plus se contredire.

⚠️ Ce chiffre ne dit RIEN des téléchargements : ni Apple ni Google ne disent où
une app a été téléchargée. Il dit « le premier lieu que ce téléphone a ouvert ».

### « Passages » comptait des écrans

La fenêtre de trente minutes existe pour que dix allers-retours entre la carte
et le panier comptent pour UN passage. Le tableau de bord, lui, additionnait les
`hits` — c'est-à-dire chaque écran vu. Un test le vérifiait même sous le titre
« dix passages… font UNE visite » en attendant `10`.

Un passage est désormais **un appareil dans une demi-heure** : total, par jour
et par lieu.

### Un départage au hasard

Deux lieux ouverts dans la même demi-heure ont la même `window_start`, et
PostgreSQL choisissait alors lequel était « le premier » au hasard : un essai
d'intégration passait ou échouait selon le tirage. `created_at` tranche
désormais, en second critère du `DISTINCT ON`.

---

## Phase 50 — Les rapports Flaix, à un clic (21/09/2026)

Les rapports d'événements vivent chez Flaix, derrière les identifiants du
directeur, et **chaque rapport a sa propre adresse**. Deux accès depuis le
dashboard : une entrée de menu vers `ops.flaixlabs.com/login`, et sur la fiche
d'un événement une carte où l'on colle l'adresse du rapport de CE match.

### Une route à part, et c'est voulu

`PATCH /organizations/:orgId/events/:id/rapport-flaix`. La modification
ordinaire d'un événement **refuse un événement terminé** — or le rapport arrive
justement APRÈS le match. Ce lien accompagne l'événement, il n'en change pas la
configuration. Refusé, en revanche, sur le contenant invisible d'un lieu ouvert
en continu : ce n'est pas un match.

### Pourquoi le domaine est vérifié

Le bouton mène à une page où le directeur **tape son mot de passe**. Si
n'importe quelle adresse était acceptée, un lien vers un site imitant Flaix
récolterait ses identifiants. `lien-flaix.ts` n'accepte que `https` et
`flaixlabs.com` ou un de ses sous-domaines — le nom d'hôte EXACT, jamais un
simple « contient » : `flaixlabs.com.pirate.fr` et `faux-flaixlabs.com`
contiennent le mot sans être Flaix. Les identifiants glissés dans l'adresse
(`https://moi:secret@…`) sont refusés aussi. La base exige `https` de son côté.

Break Eat ne stocke jamais les identifiants Flaix, et le lien ne sort pas vers
l'app cliente : les routes publiques construisent leurs réponses champ par
champ.

Quand Flaix sera branché, ce lien pourra se remplir tout seul depuis
l'identifiant d'événement Flaix.

---

## Phase 51 — Des chiffres qui ne se recoupent pas (21–23/09/2026)

### Le détail jour par jour

« Quel jour avons-nous eu le plus de monde ? » — une somme sur 30 jours noie la
réponse. Chaque jour de la période a sa ligne : matchs du jour, visiteurs (avec
une barre pour repérer le pic), nouveaux, ont commandé, commandes, CA TTC. Le
**jour le plus fréquenté** est annoncé en tête.

Le jour est le **JOUR DE SERVICE du lieu** (bascule à 4 h, heure du lieu), le
même que la numérotation des commandes. Découper à minuit UTC rangeait la fin
d'un match du soir sur le lendemain.

Un match sans une visite ni une commande ne crée pas de ligne. Avant la mise en
service de la mesure (`DEBUT_MESURE_FREQUENTATION`, 18/09/2026), le tableau
écrit **« Fréquentation non mesurée à cette date »** : trois zéros diraient que
personne n'est venu, alors que personne ne comptait.

### Les cartes se chevauchaient

« Visiteurs uniques » contenait les connectés, qui contenaient les nouveaux, qui
contenaient ceux qui avaient commandé : **une même personne pouvait être comptée
quatre fois**. Deux chiffres seulement s'additionnent désormais, et ne se
recoupent jamais :

- **Visiteurs anonymes** : téléphones venus sans qu'aucun compte ne s'y connecte ;
- **Clients connectés** : comptes différents, comptés UNE fois sur la période.

Un téléphone qui se connecte en cours de route bascule du côté des connectés —
on le connaît, il n'a plus rien d'anonyme. Un essai le vérifie.

« Nouveaux visiteurs » et « Ont commandé » restent des **parts** de ces deux
chiffres, et l'intitulé le dit. On ne peut pas commander sans être connecté :
« Ont commandé » ne contient jamais d'anonyme, et additionner les cartes
compterait deux fois la même personne. Le taux de conversion se calcule sur les
connectés — un anonyme ne peut pas entrer au numérateur.

Sous « Ont commandé », **« dont X nouveaux clients »** : ceux dont c'est la
PREMIÈRE commande chez ce club. Calculé sur les commandes, et non sur la
découverte de l'app : les commandes existent depuis toujours, la fréquentation
depuis le 18/09 seulement.

### Le vocabulaire aussi a été corrigé

« Visites » a été essayé, puis abandonné : à la lecture, le mot se confondait
avec « visiteurs ». « Passages » est revenu, et n'apparaît plus que dans le
texte d'aide — une carte, un chiffre. « Dont connectés » est devenu « Connectés
à leur compte » puis « Clients connectés » : la question avait été posée, donc
l'intitulé ne suffisait pas.

---

## Phase 52 — La cloche, le ✓ et les commandes terminées (23/09/2026)

### La cloche restait muette

Le compte des non-lues n'était relu qu'à la connexion, à l'arrivée d'un push
**application ouverte**, et en repassant par l'accueil. Or un push reçu
application fermée ne déclenche aucun écouteur : le client voyait la bannière,
puis une cloche éteinte, et devait ouvrir « Alertes » pour savoir.

Trois relectures ajoutées : au **retour au premier plan**, **toutes les cinq
minutes** application ouverte, et à l'**ouverture d'une notification touchée**.
La cadence de cinq minutes compte surtout pour qui a REFUSÉ les notifications
système : aucun push ne lui parviendra jamais, la cloche est son seul signal.

La cloche s'allume elle-même — pleine et orange — en plus de la pastille
chiffrée : un petit nombre seul se rate d'un coup d'œil.

### Le ✓ dès que la commande est prête

Il n'apparaissait qu'une fois la commande récupérée. C'est pourtant au moment où
elle est PRÊTE que le client doit savoir qu'elle l'attend. L'onde verte autour
de la pastille distingue les deux : elle tourne tant que la commande n'est pas
retirée.

### En cours / Terminées

Une commande récupérée affichait encore les trois étapes pleines — Reçue,
Préparation, Prête — exactement comme une commande en cours. Empilées, les
cartes devenaient impossibles à distinguer.

Le résumé des étapes ne s'affiche plus que pendant l'attente, et la liste est
coupée en deux (`SectionList`) : « En cours », puis « Terminées ». Les titres
n'apparaissent que s'il y a les deux — sans commande en cours, la liste n'est
qu'un historique. Avant, tout arrivait mélangé, la plus récente en tête : une
commande récupérée hier pouvait passer devant celle qu'on attend au comptoir.

---

## Phase 53 — Les cinq défauts de l'audit, corrigés (30/09/2026)

Un audit technique du dépôt — commit par commit, dossier par dossier — a classé
cinq défauts en **P1 : à corriger avant production**. Ils sont corrigés ici, dans
l'ordre recommandé par l'audit. Tous les cinq touchent une frontière : entre deux
clubs, entre deux états d'un lieu, entre l'argent pris et la commande servie.

Chaque correction porte ses tests, et chacun de ces tests a d'abord été vu
ÉCHOUER sur le code d'avant — sans quoi il ne prouve rien.

### 1. Les créneaux d'un autre club se lisaient (cloisonnement)

`GET /events/:eventId/slots` et `/slots/:id` étaient authentifiés, mais ne
vérifiaient ni l'appartenance au club, ni la cohérence entre l'événement de
l'URL et le créneau demandé : `findOne` cherchait par identifiant SEUL.

Deux conséquences. N'importe quel compte connecté pouvait lire les créneaux —
donc le rythme de service — d'un autre club, en devinant un UUID. Et
`/events/A/slots/B` rendait le créneau B même s'il appartenait à l'événement X.

L'événement de l'URL devient **contraignant** : le contrôleur passe `eventId` et
l'appelant au service, la recherche porte sur `{ id, eventId }`, et
`requireOrgAccess(..., ALL_ORG_ROLES)` garde la lecture. Une méthode privée
`parId(eventId, id)` sert les écritures, qui ont déjà leur contrôle de rôle.

### 2. Le conteneur d'un lieu permanent restait commandable

Un lieu ouvert en continu porte un événement invisible qui reçoit ses commandes.
Quand il repassait en mode événementiel, ce conteneur était CONSERVÉ — les
commandes déjà passées y sont rattachées — mais **rien ne changeait son état**.
Il disparaissait de toutes les listes, et restait ACTIVE : un ancien lien profond
suffisait à ouvrir un panier et à payer dans un lieu qui n'ouvrait plus.

Il est maintenant **ENDORMI** (`PAUSED`) à la sortie du mode permanent, et
**RÉVEILLÉ** au retour. Le panier exige déjà un événement ACTIVE : c'est ce seul
statut qui referme la porte, sur tous les chemins à la fois — panier, paiement,
lien profond — au lieu d'un contrôle à répéter partout.

Le réveil n'est pas un détail : sans lui, un aller-retour
`EVENT_BASED → PERMANENT` laissait un lieu « ouvert en continu » incapable de
prendre la moindre commande, sans rien afficher d'anormal.

### 3. L'ardoise : de l'argent pris sans commande, et deux commandes pour une tournée

`envoyer` encaissait les cartes des convives, créait la commande, puis passait
l'ardoise à `SENT`. Dans cet ordre, deux défauts :

- si la création échouait — un invariant, une base indisponible — **l'argent
  était pris et il n'y avait pas de commande**. L'ardoise restait « ouverte »,
  puisque son changement d'état venait après ;
- deux appuis simultanés sur le bouton lisaient tous les deux `OPEN`,
  encaissaient les mêmes parts et créaient **deux commandes** pour une seule
  tournée, la seconde écrasant le lien de la première.

L'envoi devient une **revendication** : un état `SENDING`, obtenu par une
transition atomique `OPEN → SENDING` que Postgres n'accorde qu'une fois. Les
autres appels sont refusés, et tant que l'ardoise est `SENDING` aucun convive ne
peut plus y payer. `OrderSplit.orderId` devient UNIQUE : une seconde tournée
serait refusée par la base avant d'exister.

Et si la commande ne peut pas naître, **tout le monde est remboursé** —
`refundPaymentIntent`, qui n'existait nulle part, avec `reverse_transfer` (en
destination charge, les fonds sont déjà partis vers le club) et une clé
d'idempotence par part. L'ardoise passe alors à `FAILED` : ni ouverte, ni annulée
par l'hôte. Un remboursement qui échoue n'est pas masqué : la part reste
`CAPTURED` sur une ardoise `FAILED`, et le journal nomme le paiement à rendre à
la main. Mentir en la marquant `REFUNDED` serait pire que l'incident.

Une carte refusée au milieu de l'encaissement, en revanche, **rouvre** l'ardoise
et rend au pot commun les articles de ce seul convive : les parts déjà encaissées
le restent et serviront au prochain envoi, qui ne cherche que des parts
autorisées. Personne n'est prié de repayer parce que la carte d'un autre a
expiré. Et `annuler` rembourse désormais ces parts encaissées — sans quoi
l'argent resterait pris pour une tournée que personne ne sert.

### 4. L'ardoise ne décrémentait aucun stock

`createFromSplit` créait la commande, les lignes, les paiements et l'audit. Pas
le stock. Une tournée de dix bières laissait l'étagère intacte, et le comptoir
continuait d'en vendre qu'il n'avait plus.

Le décrément du chemin Stripe est devenu une méthode partagée,
`decrementerStock`, appelée par les deux chemins. Elle garde sa règle : passé le
débit, **elle ne refuse jamais rien**, elle constate. Le refus a sa place avant
le règlement, et il y est déjà.

### 5. La fidélité : un paiement confirmé, une commande refusée

Les points étaient débités DANS la transaction de création de commande, donc
après la confirmation de Stripe. Si le client les avait dépensés entre-temps sur
une autre commande, cette transaction était annulée : **carte débitée, aucune
commande**, et un solde qui ne redevenait pas disponible tout seul. Le webhook
rejouait, et échouait de la même façon.

Les points se **réservent** maintenant au départ du paiement (`HOLD`) : le solde
est débité tout de suite, avant qu'aucun montant ne soit annoncé à Stripe. Le
refus pour solde insuffisant arrive alors là où il ne coûte qu'un message. À la
création de la commande, la réservation est **convertie** en dépense
(`HOLD → REDEEM`) sans retoucher au solde — une étape qui ne peut pas manquer de
points, donc qui ne peut plus faire perdre une commande payée.

Convertir plutôt qu'ajouter une seconde ligne garde la somme du registre égale au
solde. Deux paniers du même client ne peuvent plus dépenser les mêmes points,
puisque le premier les a déjà retirés.

Le retour des points est assuré par une ronde toutes les cinq minutes sur les
paniers expirés sans paiement (`RELEASE`). Un paiement qui ÉCHOUE, lui, ne rend
rien : le client peut reprendre la même page de paiement, la réservation lui sert
encore. L'expiration du panier, elle, est définitive.

Un chemin de secours reste en place pour les paniers engagés avant cette phase :
l'ancien débit, mais dont l'échec ne détruit plus la commande — il est journalisé
comme tel, l'argent étant déjà encaissé.

### Ce que l'audit laisse ouvert

Les neuf sujets **P2** sont notés dans `REPRISE.md` → « SUJETS OUVERTS » :
portée fournisseur du stock et des créneaux côté opérateur, date de créneau
locale contre UTC, créneaux récurrents injectés dans tout événement du lieu,
KPI back-office contre stats d'organisation sur les commandes annulées, absence
de renouvellement de session au back-office, invitation non transactionnelle,
course dans l'idempotence des webhooks Stripe, et identifiants Flaix non bornés
à l'événement de la commande.

---

## Phase 54 — Les neuf défauts P2 de l'audit (30/09–01/10/2026)

Après les cinq P1 (phase 53), les neuf sujets classés **P2 : à corriger avant
exploitation réelle**. Trois familles : du cloisonnement entre équipes, des
règles écrites deux fois qui avaient divergé, et des écritures qui laissaient
des traces derrière elles en cas de refus.

Un fil conducteur : **chaque règle devient une fonction partagée**. Les quatre
défauts de divergence venaient tous de la même cause — la même règle écrite à
deux endroits, corrigée à un seul.

### 1 et 2. Un poste épinglé agissait sur les autres buvettes

`requireOrgAccess` vérifie le club et le rôle. Il ne regarde pas
`OrganizationMember.supplierId` — le comptoir auquel un opérateur est rattaché.
L'opératrice du Nord pouvait donc retirer de la carte un produit du Sud
(`stock.updateAvailability`) ou fermer ses créneaux (`slots.updateStatus`) : elle
est bien membre du club, et son rôle l'autorise.

Ce n'est pas une faille d'intrusion — il faut déjà un compte du club — mais un
défaut de cloisonnement qui **coupe le service d'une autre équipe en pleine
mi-temps**, sans que personne comprenne pourquoi.

La règle existait déjà pour le TEMPS RÉEL (salons `supplier:*`, phase 42) et,
écrite à la main, dans `products.changerDisponibilite`. Elle devient
`requirePorteeBuvette` : le stock, les créneaux et les produits l'appellent.

Un créneau **PARTAGÉ** (`supplierId` nul, valable pour toutes les buvettes de
l'événement) échappe aussi à un poste épinglé : le fermer depuis un seul
comptoir couperait le retrait de tout le lieu. Un manager, lui, le peut.

### 3. La journée des créneaux se calculait de deux façons

La matérialisation posait `serviceDate` sur le **jour local du lieu** ; les deux
lectures filtraient sur le **jour UTC**. Entre minuit et 2h — deux heures en été
— les créneaux qui venaient d'être créés étaient invisibles, et ceux de la veille
remontaient.

`jourCalendaireLocal` rejoint `jourDeService` dans les aides partagées, mais
surtout : **`ensureTodaySlots` RENVOIE la journée qu'elle a employée**, et les
lectures filtrent sur celle-là. Deux formules ne peuvent plus diverger, parce
qu'il n'y en a plus qu'une.

> Le jour de service (bascule à 4h) reste distinct : un créneau porte l'heure
> murale de son libellé (« 01:30 »), donc la date de cette heure-là.

### 4. Les modèles récurrents étaient matérialisés partout

Ils décrivent le rythme quotidien d'un lieu ouvert en continu — « 17h45 »,
« 18h15 ». `ensureTodaySlots` était appelée pour N'IMPORTE QUEL événement du
lieu : le soir d'un match, la liste du club se garnissait d'heures qu'il n'avait
pas saisies, et qu'il ne pouvait pas faire disparaître — elles revenaient à la
lecture suivante.

Seul le **conteneur permanent** du lieu est désormais servi. La journée est
rendue dans tous les cas : c'est le filtre de date, un événement ponctuel en a
besoin comme les autres.

### 5. Deux chiffres d'affaires pour le même mois

Les statistiques du club, le fichier client et la fréquentation excluaient les
commandes ANNULÉES. Le back-office les comptait. Le même périmètre affichait donc
deux chiffres selon la page ouverte, et l'écart grandissait avec le nombre
d'annulations — sans que rien, à l'écran, dise lequel croire.

`perimetreCa()` porte la règle, et sa signature **interdit** à l'appelant de
passer `status` ou `paymentStatus` (`Omit<…>`) : un commentaire se contourne par
distraction, une signature non. La formulation SQL équivalente
(`PERIMETRE_CA_SQL`) vit dans le même fichier, pour qu'on corrige les deux
ensemble.

Pourquoi exclure les annulées : une commande annulée a bien été payée, mais elle
n'a rien vendu. La compter ferait payer au club une commission sur une vente qui
n'a pas eu lieu.

### 6. Le back-office perdait la session au bout de quinze minutes

Le serveur renvoyait un jeton de renouvellement depuis toujours ; **personne ne
le gardait**. Le jeton d'accès vivant quinze minutes, il suffisait de quitter
l'écran le temps d'aller voir Stripe pour être renvoyé au login.

Le mécanisme du panneau d'admin est repris tel quel, y compris ses deux
corrections déjà payées : **un seul renouvellement** part même si plusieurs
requêtes reçoivent un 401 en même temps (le serveur fait tourner le jeton — un
second usage est refusé, et ce refus passait pour une session morte), et un
onglet voisin qui a déjà renouvelé ne déconnecte pas les autres.

### 7. L'invitation laissait un compte orphelin

Le compte était créé en premier, les contrôles venaient ensuite. Un refus au
contrôle suivant — déjà membre, buvette d'un autre club — laissait donc en base
un compte avec **un mot de passe provisoire choisi par quelqu'un d'autre**, sans
appartenance, que rien ne rattachait à personne. L'invitation affichait une
erreur, et l'invité pouvait s'y connecter.

Tout ce qui peut refuser passe maintenant AVANT toute écriture, et le compte et
l'appartenance naissent dans la **même transaction**. L'empreinte argon2 est
calculée hors transaction : elle prend volontairement du temps, et un verrou
ouvert pendant ce calcul ne servirait à rien. Deux invitations simultanées pour
la même adresse se résolvent par la contrainte d'unicité, absorbée en conflit.

### 8. La course du journal des webhooks Stripe

C'était « chercher, puis créer ». Stripe livre le même encaissement sous deux
événements à quelques millisecondes d'intervalle
(`checkout.session.completed` et `payment_intent.succeeded`) : les deux
constataient l'absence de ligne, puis tentaient tous les deux de l'écrire. Le
second recevait une violation d'unicité, et le webhook répondait **500 à Stripe
pour un doublon EMPÊCHÉ** — qui n'est pas une panne.

`createMany` + `skipDuplicates` laisse la base trancher
(`INSERT … ON CONFLICT DO NOTHING`) : un seul gagne, personne n'échoue. Au
passage, le chemin normal ne fait plus qu'une requête au lieu de deux.

Un événement déjà inscrit mais **non traité** continue d'être rejoué : perdre un
événement de paiement coûte infiniment plus cher que de le traiter deux fois, et
les gestionnaires en aval sont idempotents pour cela.

### 9. Le webhook Flaix écrivait des identifiants non vérifiés

La signature HMAC prouve que le message vient de Flaix ; **elle ne dit rien de la
cohérence de son contenu**. `slotId` et `pickupPointId` étaient écrits tels quels
sur la commande : un créneau ou un comptoir d'un autre événement — une erreur de
configuration suffit — déplaçait silencieusement le retrait d'un client vers un
stand qui ne l'attendait pas.

Le panier vérifiait déjà tout cela pour les choix du CLIENT. Les deux contrôles
deviennent `assertCreneauCompatible` et `assertPointDeRetraitCompatible`
(`retrait-compatible.ts`), partagés. Une nuance conservée : le créneau doit être
OUVERT pour un choix du client, pas pour un rattachement décidé au comptoir — qui
a le droit de poser une commande sur un créneau qu'il vient de fermer.

### Ce qui reste

> **Mise à jour du 01/10/2026.** Cette section disait que les tests
> d'intégration n'avaient pas pu tourner et que les migrations restaient à
> passer : les deux sont faits. Le moteur Docker a été relancé, la suite passe
> sur une vraie base, les migrations ont été appliquées sur la base cible, et la
> **CI lance désormais la suite** (voir la fin de la phase 55). La phrase est
> gardée ici plutôt que réécrite : elle décrit l'état du jour où la phase a été
> livrée, et un manuel qui se corrige en silence ne se relit plus avec confiance.

Au moment de la livraison, les tests d'intégration des phases 53 et 54 n'avaient
pas pu tourner — le moteur Docker ne répondait plus sur cette machine — et les
deux migrations de la phase 53 restaient à passer sur la base cible.

Ce qui reste VRAIMENT ouvert : le back-office, le panneau d'admin et le poste
opérateur n'ont toujours aucun test automatisé. C'est le P3 le plus rentable.

---

## Phase 55 — Second passage d'audit : ce que la correction précédente avait ouvert (01/10/2026)

Un second passage d'audit, après les phases 53 et 54. Trois défauts réels, dont
**un ouvert par la correction précédente** — c'est le cas le plus instructif.

### 1. L'envoi d'ardoise pouvait rester bloqué « en cours »

La phase 53 a fait de l'envoi une revendication : `OPEN → SENDING`, atomique, un
seul gagnant. Elle a donc créé un état dont personne ne sortait. Si le serveur
tombe entre l'encaissement des cartes et la création de la commande —
redéploiement, coupure, processus tué — l'ardoise reste en `SENDING` avec de
l'argent déjà pris et aucune commande. L'hôte lit « la tournée part déjà »
indéfiniment, et ses amis sont débités pour rien.

**Deux corrections, pas une.**

D'abord, le lien vers la commande est écrit **DANS la transaction de la
commande** (`createFromSplit`), et non plus après par le service de l'ardoise.
Sans cela, une panne entre les deux écritures laissait une commande bien réelle
et une ardoise qui l'ignorait : la ronde de rattrapage ci-dessous aurait
remboursé des convives **déjà servis**. Désormais, soit la commande et le lien
existent, soit ni l'un ni l'autre.

Ensuite, une ronde toutes les cinq minutes reprend les ardoises `SENDING` depuis
plus de **dix minutes** et **sans commande** : elle rembourse les parts
encaissées et marque l'ardoise `FAILED`, ce qui rend à l'hôte le droit d'en
ouvrir une nouvelle. Dix minutes, parce qu'un envoi normal dure quelques
secondes : rembourser une tournée en train de partir serait bien pire que
l'incident réparé.

### 2. Les remboursements n'étaient jamais enregistrés

L'application savait **afficher** un remboursement depuis la phase 44 — bandeau
bleu, anneau bleu de la pastille — et l'API renvoyait déjà `paymentStatus`. Mais
**aucun code n'écrivait jamais `REFUNDED`**. Un remboursement fait depuis le
tableau de bord Stripe, ou par notre propre compensation d'ardoise (phase 53), ne
se voyait donc nulle part : le client lisait « Récupérée », comme si de rien
n'était, et nous écrivait pour savoir où était son argent.

`charge.refunded` est maintenant traité. Deux choix de fond :

- l'état de la **COMMANDE** est recalculé depuis TOUTES ses lignes de paiement,
  pas depuis le remboursement reçu : une tournée partagée en compte une par
  convive, et rendre la part d'un seul ne rembourse pas la commande ;
- le **STATUT** de la commande ne bouge pas. Une commande remboursée a bien été
  servie, ou annulée — c'est une autre information. Le mouvement d'argent est
  tracé à côté, au journal d'audit.

Un paiement inconnu (une autorisation d'ardoise jamais devenue commande) est
journalisé sans lever : lever ferait rejouer Stripe indéfiniment sur un cas
normal.

### 3. Le contenant dormant restait LISIBLE publiquement

La phase 53 l'endort (`PAUSED`), ce qui ferme le panier et le paiement — le
panier exige un événement `ACTIVE`. Mais la lecture publique ne regardait pas le
statut : un ancien lien affichait encore le lieu, ses buvettes et ses produits,
avec un bouton qui échouait au moment de commander. Le pire des deux mondes :
visible mais inutilisable, sans explication.

La règle est posée dans `GroupsService.canAccessEvent` — déjà le passage obligé
des lectures publiques ET du panier : un événement `isPermanentContainer` dont le
lieu n'est plus `PERMANENT` devient introuvable, comme un événement privé auquel
on n'est pas invité. Un match dans un stade événementiel, lui, n'est pas touché :
la règle ne vise que les contenants.

Ce service n'avait aucun test ; il en a sept, dont les deux frontières du
contenant.

### 4. Flaix : un stub assumé, et dit comme tel

L'audit relève que le cœur décisionnel de Flaix rend toujours `null`. C'est
exact, et ce n'est pas un défaut : ces trois fonctions **n'ont aucun appelant**.
Elles décrivent un contrat (`FLAIX_CONTRACT.md`) dont l'API n'existe pas encore —
les écrire sans contrat réel, c'est écrire du code qu'il faudra réécrire.

Ce qui marche avec Flaix est ailleurs, et bien vivant : le **webhook signé** qui
met à jour la Live Activity du client (phase 21), et le **lien vers le rapport**
d'un événement (phase 50). L'en-tête du service le dit maintenant noir sur
blanc, avec l'avertissement qui compte pour la suite : un appelant devra traiter
`null` comme « pas d'avis » et poursuivre, sans quoi un parcours de commande
s'arrêterait le jour où Flaix tombe.

### Les tests d'intégration, enfin lancés — et mis en CI

Le moteur Docker de la machine a d'abord refusé de démarrer (CLI vivant, canal
du démon absent, aucune machine WSL en route). Une fois relancé, la suite passe
sur une vraie base, et les deux migrations de la phase 53 ont été appliquées sur
la base cible.

**Trois nouveaux fichiers d'intégration** sont venus avec, sur les propriétés
que des doublures ne peuvent pas démontrer — celles que PostgreSQL tient :

- `ardoise-envoi.int-spec.ts` : l'index unique refuse une seconde commande sur
  la même ardoise, les ardoises OUVERTES ne se gênent pas (les `order_id` nuls
  sont distincts), la revendication `OPEN → SENDING` n'est gagnée **qu'une
  fois** sur deux appels simultanés réels, et la ronde rattrape un envoi
  interrompu sans jamais toucher une tournée en train de partir ni une ardoise
  qui porte déjà sa commande ;
- `fidelite-reservation.int-spec.ts` : l'invariant du registre — **la somme des
  mouvements égale toujours le solde** — vérifié après chaque opération
  (réserver, refuser, rendre, convertir), et deux paniers du même client qui ne
  peuvent pas dépenser les mêmes points ;
- deux cas ajoutés à `contenant-dormant.int-spec.ts` pour la lecture publique.

Et surtout : **la CI les lance**. Elle ne lançait que `turbo test`, donc les
tests d'intégration ne tournaient que quand quelqu'un y pensait — c'était le P3
le plus rentable de l'audit. Le nouveau job monte un Postgres 16, applique les
**migrations de production** (et non `db push` : c'est leur SQL qu'on veut
éprouver) puis lance la suite. Détail qui compte : sans `DATABASE_URL_TEST`, la
suite s'IGNORE au lieu d'échouer — elle ne touche jamais une base qu'on ne lui a
pas désignée. Cette variable est donc ce qui fait exister le job.

**11 suites d'intégration / 110 tests** sur base réelle, 684 unitaires,
12 mobile.

---

## Phase 56 — Les premiers tests des apps web (09/10/2026)

Le dossier de clôture nommait ce P3 en premier : **admin, operator et
back-office n'avaient aucun test automatisé**. On commence par les deux endroits
où le risque est concentré — la session et son renouvellement.

### Pourquoi là, et pas ailleurs

Une session qui casse ne produit pas d'erreur visible : elle renvoie au login. Ça
ressemble à un problème d'identifiants, et on cherche du côté des comptes. Les
deux défauts déjà payés sur ce terrain en témoignent :

- **le back-office ne gardait pas son jeton de renouvellement** (corrigé phase
  54). Le serveur en renvoyait un depuis toujours ; quitter l'écran un quart
  d'heure suffisait à perdre sa session ;
- **le panneau d'admin renouvelait en parallèle.** Le serveur fait tourner le
  jeton — le premier usage le consomme. La page Campagnes lançant deux requêtes
  à la fois, la seconde recevait un refus qui passait pour une session morte :
  tout était effacé, organisation choisie comprise, et « le dashboard sautait au
  clic ».

Les deux correctifs tenaient. **Rien ne les gardait.**

### Ce que couvrent les 22 tests

Dans l'ordre des priorités demandées par l'audit — connexion, renouvellement,
permissions :

| Propriété | Back-office | Admin |
|---|---|---|
| Le jeton de renouvellement est conservé | ✅ | ✅ |
| `clearSession` emporte TOUTES les clés | ✅ (3) | ✅ (5, dont l'organisation choisie) |
| Un compte stocké illisible ne fait rien tomber | ✅ | ✅ |
| Un 401 renouvelle puis rejoue, avec le jeton NEUF | ✅ | ✅ |
| **UN SEUL** renouvellement pour plusieurs 401 simultanés | ✅ | ✅ |
| Un 401 persistant = refus d'ACTION, pas expiration | ✅ | ✅ |
| Un onglet voisin ne déconnecte pas celui-ci | ✅ | ✅ |
| Une connexion refusée n'est pas une session expirée | ✅ | ✅ |
| `isSuperAdmin` refuse un administrateur de club | ✅ | — |

**Preuve du filet, pas confiance :** en retirant la conservation du jeton de
renouvellement, **six** des douze tests du back-office tombent. En retirant le
partage du renouvellement de l'admin, le test des 401 simultanés tombe — et lui
seul. C'est exactement ce qu'on attend d'un test de non-régression : il désigne
le défaut, pas tout le fichier.

### Deux choix de harnais

**`jsdom` et non `node`**, parce que c'est `localStorage` qu'on éprouve. Et
**aucune bibliothèque de rendu** : la logique testée est celle du client d'API,
qui n'en a pas besoin — les histoires Storybook couvrent déjà les composants de
l'admin. Ajouter `@testing-library` serait du poids pour rien à ce stade.

**La même configuration dans les deux apps**, volontairement. Deux harnais qui
divergent, c'est une suite qu'on finit par ne plus lancer.

### Ce qui les lance

Rien à changer dans la CI : `turbo test` prend tout paquet qui déclare un script
`test`. Elle en lançait deux (backend, mobile), elle en lance **quatre** — 684 +
12 + 12 + 10 = **718 tests**.

C'est aussi ce qui explique le trou : le back-office et l'admin n'avaient pas de
script `test`, donc `turbo test` les **sautait en silence**. Une suite absente ne
fait pas rougir la CI.

### Un test qui ne prouvait rien

Écrit en chemin, et attrapé par son voisin : le test du « conflit d'onglets »
passait pour la mauvaise raison — sa doublure répondait 200 au premier appel,
donc aucun 401 et aucun renouvellement. Seule l'assertion sur le jeton l'a
révélé. Il compte maintenant les appels métier pour que le rejeu soit visible.

**À retenir** : un test qui passe du premier coup sur un chemin d'erreur mérite
qu'on vérifie qu'il emprunte bien ce chemin.

### Ce qui reste

Le **poste opérateur** n'a toujours aucun test. Son risque est ailleurs — le
temps réel et la portée buvette — et demande un harnais différent (un faux
serveur Socket.IO). C'est le prochain morceau de ce P3.

---

## Phase 57 — Les réglages qui promettaient ce qui n'existe pas (10–11/10/2026)

Un audit chirurgical du 10/10, sur la révision `22e02a4`, attaque un angle que
les précédents n'avaient pas vu. Il ne cherche pas des erreurs de logique : il
cherche **des réglages activables dont le parcours n'est pas livré**.

> Un bouton qui promet ce qui n'existe pas est un défaut, même si aucune ligne
> de code n'est « cassée ».

C'est la bonne lecture, et elle a trouvé quatre choses.

### 1. « Mes commandes » ne faisait rien

L'accueil configurable (white-label) propose une action `orders`, libellée
« Mes commandes ». Dans l'app, elle était un **no-op**, avec ce commentaire :

```ts
// 'orders' : pas encore d'écran liste de commandes côté app → no-op pour l'instant.
```

Or l'écran EXISTE — route `Commandes`, `order-history.screen.tsx`. Le
commentaire disait le contraire du code, et un club pouvait poser dans son
interface un bouton mort sans que rien ne le lui signale. **Une ligne.**

### 2. Flaix activable, parcours non livré

`flaixEnabled` sans `flaixVenueId` envoyait le client sur un écran
« l'intégration arrive bientôt », **sans retour** vers la commande normale du
lieu. Deux corrections : un réglage à moitié rempli ne change plus le parcours
(on retombe sur l'événement du lieu), et l'écran d'attente dit la vérité avec un
bouton de retour. *Un écran sans issue est un écran cassé.*

### 3. `flaixTakeover` — le plus dangereux des deux

Ce **second** interrupteur, dans la page d'apparence de l'admin, REMPLAÇAIT tout
l'accueil du lieu par « Intégration Flaix — à venir (Phase 11.5) ». Un club qui
cochait la case **éteignait son propre parcours de commande** : ses clients
n'avaient plus ni carte, ni buvette, ni panier.

L'app l'ignore désormais, et l'interrupteur est **DÉSARMÉ** dans l'admin —
visible, pour annoncer ce qui arrive ; impossible à armer. Le composant `Toggle`
a gagné un état désactivé pour cela. Désarmer plutôt que masquer : le club sait
ce qui se prépare, et ne peut pas l'allumer dans le vide.

### 4. Flaix ne DÉPASSE plus le comptoir

Le défaut le plus coûteux pour un client. `buildContentState` prenait le statut
de Flaix tel quel :

```ts
const status = overrideStatus ?? this.mapWidgetStatus(order.status);
```

Si Flaix annonçait `READY` avant que l'équipier n'ait appuyé, la Live Activity
affichait **« prête »** et le client se présentait devant un comptoir qui ne
l'attendait pas. Deux écrans, deux vérités, et c'est le client qui payait.

La décision « qui dit prête » appartient au produit (voir
`brain/FRONTIERE_FLAIX_OPS.md`). En attendant, on retient la réponse la moins
coûteuse : **ne jamais annoncer au client un état plus avancé que celui du
service**. Flaix reste libre d'annoncer un RETARD ou une ANNULATION — elle seule
les connaît — et de rester en arrière, auquel cas elle affine le libellé.

Six tests. En remettant le défaut, **un seul tombe** : exactement celui qui garde
la règle.

> Le jour où la décision tombe à « Flaix fait foi », il n'y a qu'une ligne à
> supprimer. Mais ce jour-là, Flaix devra écrire le VRAI statut de la commande —
> `OrderActorType.FLAIX` et la transition `PREPARING → READY` existent déjà pour
> ça — et pas seulement l'affichage, sinon le comptoir resterait dans le noir.

### Le poste opérateur a enfin des tests

C'était le dernier des cinq paquets sans aucun test, et son risque n'est pas
celui des autres : c'est l'écran qu'une équipière tient pendant trois heures de
service, les mains occupées. **12 tests**, dont les deux défauts déjà payés en
production :

- **la boucle de déconnexion** : un `window.location.reload()` sur 401. Le
  tableau lance plusieurs appels au montage ; le premier 401 rechargeait la
  page, qui relançait les mêmes appels, qui rechargeaient encore. L'écran « se
  connectait puis sautait » ;
- **la course au renouvellement**, comme sur l'admin et le back-office.

Plus ce qui lui est propre : le **numéro crié au comptoir** (« 18 » et non
« BE-00000023 », avec son repli — et le cas du numéro **zéro**, qu'un `||`
aurait écarté), et les **transitions**, chacune sur sa route (une inversion
changerait l'état du comptoir sans rien dire).

`turbo test` lance maintenant **cinq** tâches : 690 + 12 + 12 + 12 + 10 =
**736 tests**.

### L'export web entre en CI

Le `build` du paquet mobile n'est qu'un `tsc --noEmit` : la CI ne construisait
donc **jamais** le livrable web, alors que c'est lui que Vercel publie pour les
clients sans application installée. Un export cassé ne se voyait qu'au
déploiement — trop tard, et sur la branche principale.

Un job à part (l'export prend des minutes ; le mettre dans `turbo build`
finirait par faire désactiver le tout), avec les **mêmes variables que
`vercel.json`** pour éprouver l'export tel qu'il est publié. Et un contrôle qui
compte : `test -f dist/index.html`. L'audit avait justement observé un export
qui s'interrompt à 84,6 % **sans rien écrire** — un code de sortie ne suffit
donc pas, on exige le fichier. L'artefact est conservé sept jours.

### Lint entièrement propre

Les 12 avertissements restants sont traités, `src` **et** `test`, dans les cinq
paquets : cinq désactivations ESLint devenues inutiles, et les assertions
non-nulles remplacées par des gardes explicites ou des lectures qui lèvent
(`findFirstOrThrow`). Un test qui échoue sur « introuvable » se diagnostique ;
un test qui plante sur `undefined.id` fait perdre dix minutes.

### Deux erreurs de ma part, en chemin

Dignes d'être écrites, parce qu'elles se reproduiront :

- **`eslint --fix` laisse des lignes blanches à espaces.** En voulant les
  nettoyer, un script lisant les fichiers avec `newline=''` a `rstrip()`-é des
  lignes dont le `\r` faisait partie : **201 lignes converties de CRLF en LF**
  dans un seul fichier. Restauré par `git checkout`, puis refait ligne par
  ligne. Sur ce dépôt, les fins de ligne sont mélangées d'un fichier à
  l'autre — un traitement global les abîme ;
- **un accent perdu dans le shell.** Une recherche contenant « Bière » passée
  par un heredoc bash n'a rien trouvé, le caractère étant mangé en route. Les
  scripts de modification s'écrivent dans un fichier, pas dans la ligne de
  commande.

### Ce qui reste, et qui n'est pas de mon ressort

**Les mentions légales et la confidentialité** affichent encore « Disponible
prochainement » dans le profil, alors que les CGU, elles, pointent sur
`breakeat.fr/conditions-generales`. C'est un **manque de conformité au moment de
publier** : Apple attend une politique de confidentialité atteignable. Le
mécanisme est prêt (même chemin que les CGU) ; il manque les deux adresses, et
elles ne s'inventent pas.

---

## Phase 58 — La carte d'un lieu, et la photo qui n'existait pas (11–12/10/2026)

Une demande d'interface, qui a buté sur un manque de modèle.

### Le bouton central, décroché de la barre

La barre du bas était un rectangle blanc arrondi avec la pastille POSÉE dessus :
elle avait l'air collée. La référence montrait un **creux** — le fond s'écarte
autour du bouton, et on voit passer l'écran entre les deux.

Une encoche **concave** ne s'obtient pas avec des bordures arrondies, quel que
soit l'empilement de vues : il a fallu dessiner le contour de la barre en
vecteur (`react-native-svg`, déjà embarqué pour l'anneau de suivi). Deux
tracés : l'ombre d'abord, peinte DANS la forme (un contour décalé de 3 px, très
pâle), le fond blanc par-dessus.

> L'ombre est peinte, pas posée. Une ombre de plateforme (`shadowColor`,
> `elevation`) a besoin d'un fond opaque — or ce fond-ci est une forme trouée.
> Peinte, elle rend pareil sur iOS, Android **et** web, et c'est le web qui sert
> l'app aux clients sans installation.

La largeur se **mesure** (`useWindowDimensions`) : codée en dur, le tracé se
décalerait du contenu sur un petit écran.

### La recherche est montée dans le bandeau

Le bandeau orange ne portait que le logo, la recherche flottait en dessous sur
le fond clair. Elle est maintenant DANS le bandeau, avec l'avatar : l'en-tête
devient un bloc plein, et la liste commence plus haut.

### Les cartes, et ce qu'elles montraient vraiment

Les cartes passent de 158 × 210 (photo de 92 px) à **272 de large, photo de
168**, badges de distance et cœur posés SUR l'image, nom et adresse en pied.
C'est en les agrandissant que le vrai défaut est apparu.

**Le modèle n'a pas de photo de lieu.** Ce que la carte affichait venait de
`organization.logoUrl` — le **logo du club**. Tant que l'image faisait 92 px,
personne ne s'en apercevait. Agrandi et recadré en `cover` pour remplir une
carte, un écusson perd son contour : exactement ce qui le rend reconnaissable.
La maquette était donc **irréalisable** sans un champ de plus.

`Venue.photoUrl` (migration `20261012_photo_du_lieu`). Nullable, sans contrainte
de forme : comme le logo du club et les photos de produits, le club colle un
lien — le projet n'a pas de dépôt de fichiers.

### Une photo se remplit, un logo se centre

La règle de repli vivait dans le JSX, réduite à
`imageUrl ? <Image/> : <Text/>`. Elle est désormais une fonction pure,
`lib/visuel-lieu.ts`, employée par la carte ET par la tuile de favori :

| | Grande carte | Petite tuile (favori) |
|---|---|---|
| 1er choix | la photo, en `cover` | le logo, en `contain` |
| 2e choix | le logo, en `contain` | la photo, en `cover` |
| sinon | l'initiale du nom | l'initiale du nom |

L'ordre s'inverse volontairement : dans 56 px, un écusson se reconnaît, un bout
de pelouse recadré non.

**10 tests**, dont deux qui ne sautent pas aux yeux : une URL **vide** (`''`)
passe un simple test de présence et affiche un carré cassé — c'est la même
famille d'écart que l'identifiant Flaix vide de la phase 57 ; et un **nom vide**
donnerait une pastille vide, qu'on prendrait pour un chargement qui n'aboutit
pas (on affiche `?`).

### Le champ se saisit, sinon il est mort

Un champ qu'aucun écran ne remplit est un réglage qui promet ce qui n'existe
pas — le défaut même de la phase 57. La photo est donc ouverte **aux deux
consoles** (admin du club et back-office), avec la validation du plan des
buvettes mot pour mot : URL `http(s)` obligatoire, vide → `null`. Une URL
relative s'afficherait en carré gris sur le téléphone du client, loin de celui
qui l'a saisie.

Deux tests de contrat sur l'API publique : la photo et le logo sont deux champs
**distincts**, et un lieu sans photo renvoie `null` — à l'app de retomber.

### À faire avant de déployer

`20261012_photo_du_lieu` doit passer sur la base **avant** la mise en ligne de
l'API : le `select` demande `photo_url`, et une colonne absente fait échouer la
recherche de lieux — c'est-à-dire l'écran d'accueil.

755 tests (692 + 29 + 12 + 12 + 10).

---

## Phase 59 — Le relais Flaix : un lien par match, et la date qui choisit (16/10/2026)

Jusqu'ici, le club collait **UN** lien Flaix sur son lieu et devait le
remplacer avant chaque match. Un oubli, et le public du samedi arrivait sur la
billetterie du mardi. Flaix, lui, sait créer une adresse par événement des mois
à l'avance.

### Ce qu'on n'a pas fait, et pourquoi

Deux pistes ont été écartées avant d'écrire une ligne :

- **le deep linking** répond à l'inverse du problème : c'est le monde extérieur
  qui ouvre l'app. Ici c'est l'app qui ouvre une page ;
- **le routage dynamique** — deviner l'adresse à partir d'un motif
  (`…/event/<id>`) — tomberait **en silence** le jour où Flaix change son
  format d'URL. Un samedi soir, sur tous les lieux à la fois.

> Un lien saisi est un lien vrai. Un lien deviné est une panne à retardement.

### Le modèle : le lien appartient à l'ÉVÉNEMENT

`Event.flaixOrderUrl`. C'est l'événement qui porte la date, le nom et le lieu —
il portera aussi son adresse de commande. Le club colle sa saison en une fois,
et plus personne ne touche à rien le jour du match.

Deux liens à ne pas confondre, désormais, sur le même objet :

| Champ | Pour qui | Quand |
|---|---|---|
| `flaixReportUrl` | le directeur | **après** le match — le rapport |
| `flaixOrderUrl` | le client | **pendant** — la commande |

Tous deux passent la même garde (`events/lien-flaix.ts`) : `https://` et
`*.flaixlabs.com`, rien d'autre. Ces pages demandent un mot de passe ou une
carte bancaire — accepter n'importe quel domaine, ce serait offrir un
hameçonnage parfait, signé Break Eat.

### La fenêtre : une HEURE, le jour du match

`Venue.ordersOpenAt` (« 08:00 »), dans le fuseau du lieu.

Première version : « trois heures avant le début ». Corrigée le jour même sur
retour du client, et sa formulation est meilleure — **le lien ouvre à 8 h le
matin du match**. Une heure fixe se dit en une phrase à une équipe, et surtout
elle **ne bouge pas quand l'horaire du match change**. L'ouverture des
*créneaux de retrait* se règle, elle, dans Flaix : ce champ ne décide que de
l'accès au lien, qui vient des heures avant.

Deux pièges traités, et testés :

- **le fuseau.** « 8 h » n'a de sens que quelque part. Le jour du match se lit
  dans le fuseau du LIEU — à Auckland, un match du 18 à 9 h est le 17 en UTC,
  et lire la date en UTC ouvrirait la vente vingt-quatre heures trop tôt. Le
  calcul passe par `Intl`, seul outil du runtime qui connaisse les changements
  d'heure : coder « +2 h » serait faux la moitié de l'année, et personne ne le
  verrait avant le premier match de novembre ;
- **le match de nuit.** Un coup d'envoi à 00:30 tombe *avant* l'heure réglée du
  même jour local. Sans garde-fou, la vente n'ouvrirait qu'une fois le match
  fini. On ouvre donc au plus tard au coup d'envoi.

Réglé sur le **lieu** : c'est une habitude de club, pas une décision par
match.

La règle est une fonction pure, `common/helpers/fenetre-commande.ts`, et elle
vit au **serveur** pour trois raisons :

1. une seule horloge — le téléphone d'un client peut être à l'heure de Tokyo ;
2. elle se corrige sans refaire une build, et une build native passe par Apple ;
3. **le jour où l'API Flaix remplira `flaixOrderUrl` toute seule, rien ne
   change.** L'app ne saura jamais que le lien était collé à la main.

C'est ce troisième point qui fait que le travail d'aujourd'hui n'est pas jeté
demain : le champ est le contrat, le collage n'est que sa version manuelle.

**22 tests**, dont les cas qui coûtent cher : un lien sur un **brouillon**
n'ouvre rien (il y vivra des mois), un événement **suspendu** ferme la vente
(c'est le geste du club quand la buvette est débordée), deux événements qui se
chevauchent servent celui qui a commencé le premier, et un lieu **permanent**
(restaurant) n'a pas de coup d'envoi — la fenêtre ne s'y applique pas.

### Un lieu Flaix n'a pas deux portes

Défaut **vu à l'écran** pendant la vérification, pas dans un test : un lieu
basculé en Flaix dont le match n'ouvrait que trois heures plus tard s'affichait
**« Ouvert »** et envoyait le client dans le parcours Break Eat — des produits
et des prix que le club ne tient plus, puisque c'est Flaix qui vend.

La règle dit maintenant : commande Flaix ouverte → Flaix ; commande Flaix
**prévue plus tard** → fermé, avec l'heure (« Ouvre à 13:57 ») ; lieu basculé
**sans aucun lien** → le parcours Break Eat continue, le temps que le club
finisse sa configuration.

> « Ouvre à 18 h » fait revenir un client. « Bientôt » ne dit rien.

### La saisie : toute la saison d'un coup

Une section sur la page des événements, et non un champ dans chaque fiche :
c'est justement d'ouvrir dix fiches qu'on veut dispenser le club. Un
enregistrement, **tout ou rien** — à dix lignes, un enregistrement partiel
laisserait croire que tout est passé, et le message du serveur **nomme**
l'événement fautif.

### La WebView, et le piège de l'export web

`react-native-webview` est installé (13.16.1). La page Flaix s'affiche DANS
l'app : pas de barre d'adresse (Flaix fait partie de Break Eat), et pas
d'éjection vers Safari — une app qui éjecte pour sa fonction principale
s'expose à la règle 4.2 d'Apple.

Mais cette bibliothèque **ne rend pas sur le web**, et l'export web est ce qui
sert les clients qui n'installent rien. Le composant est donc scindé par
plateforme, selon la convention déjà présente dans le dépôt
(`paiement.ts` / `paiement.native.ts`) :

- `relais-flaix.tsx` → **web**, une `iframe` ;
- `relais-flaix.native.tsx` → **iOS/Android**, la WebView.

Vérifié, et pas supposé : le bundle web exporté ne contient **aucune**
occurrence de `react-native-webview`, et contient bien l'`iframe`.

La WebView ne suit que `*.flaixlabs.com` (`onShouldStartLoadWithRequest`).
Sans barre d'adresse, un client n'a aucun moyen de voir qu'une page l'a emmené
ailleurs — et cette page prend un paiement.

Et la barre du bas se masque sur cet écran : elle flottait **par-dessus** le
bas de la page Flaix, c'est-à-dire là où se trouve le bouton « Payer ».

### Les vrais liens ne sont pas sur le domaine qu'on croyait

Découverte en cours de route, et elle aurait coûté une livraison : le lien
officiel d'un événement est

```
https://commande.flaix.bo.synertic.net/o/n-n
```

— **`synertic.net`**, pas `flaixlabs.com`. La garde anti-hameçonnage, écrite
pour le lien de rapport, aurait donc refusé les vrais liens de commande en
affirmant qu'ils *ne sont pas Flaix* : le pire des refus, exact dans la forme
et faux sur le fond.

La liste porte maintenant les **deux** domaines, et elle est dupliquée à deux
endroits sans dépendance commune — le serveur (ce qui est enregistrable) et la
WebView (où la page a le droit d'emmener le client). Si elles divergent, un
lien accepté par l'un se bloque chez l'autre, écran blanc sans explication.
C'est écrit en tête des deux fichiers.

Vérifié aussi avant d'écrire la WebView : la page Flaix répond `200` **sans
`X-Frame-Options` ni `frame-ancestors`**. Elle accepte donc d'être intégrée —
ce qui n'allait pas de soi, et aurait condamné tout le dispositif.

### Vérifié de bout en bout, avec le vrai lien

La page de réservation Flaix (« test breakeat · Stade Marie-Marvingt ·
LEMANS ») s'affiche **dans** l'application : en-tête Break Eat au-dessus, pas
de barre d'adresse, pas de barre du bas.

### Ce qui reste à trancher

Deux points du contrat, inchangés et bloquants pour la suite :

1. **l'authentification unique** — le client est connecté à Break Eat et ne
   doit pas se reconnecter chez Flaix. Un jeton court signé par Break Eat,
   plutôt que le JWT de session ;
2. **le retour de la commande** — sans webhook, l'app ne sait pas qu'une
   commande existe : ni « Mes commandes », ni notification, ni Live Activity,
   ni **décompte**. La vitrine devient muette.

Le décompte sur l'écran verrouillé (demandé le 16/10) dépend entièrement du
point 2 : techniquement il tient en une ligne SwiftUI qui se met à jour seule,
sans APNs — mais il lui faut une heure cible, et donc une commande connue.

**797 tests** : 729 backend, 34 mobile, 12 back-office, 12 opérateur, 10 admin.

---

## Phase 60 — Le gabarit FlaiX Expert dans les deux consoles (17/10/2026)

Chaque écran réinventait son titre, ses cartes et ses boutons en style en
ligne. Six pages qui se ressemblaient vaguement — et une correction de design à
faire six fois.

### Le gabarit vit à UN endroit

`src/components/ui.tsx`, dans chaque console : `Page`, `PageHeader`, `Carte`,
`Grille`, `CarreIcone`, `CarteLien`, `Kpi`, `Chip`, `Bouton`. Changer un rayon
ou une ombre se fait là, et nulle part ailleurs.

Quatre partis pris, et la raison de chacun :

- **un canevas teinté** (`BRAND.canvas`), pour que les cartes blanches se
  détachent. Du blanc sur du blanc donne une page plate, qu'on lit comme un
  document et non comme un outil ;
- **un carré d'icône teinté** par destination : sur une grille de douze, on
  retrouve un écran à sa forme avant d'avoir lu son titre ;
- **une ligne d'état** en bas de chaque carte de navigation — « 3 clubs ·
  12 comptes » répond à la question avant qu'on ait cliqué ;
- **des pilules** partout où l'on clique. Jamais d'angle droit sur un élément
  cliquable.

### Le menu ne liste que des SECTIONS

Cliquer une section ouvre la page de ses modules, chacun avec une phrase qui
dit ce qu'on y fait. Un libellé de menu dit **où** l'on va, jamais ce qu'on y
trouve : « Encaissement » ne répond pas à « c'est là que je mets mon RIB ? ».

Les entrées directes ont été retirées du menu : deux chemins vers le même
écran, c'est une duplication à tenir à jour — et un menu qui s'allonge sans
rien expliquer.

Une **seule** route pour toutes les sections (`/section/[slug]`), alimentée par
les mêmes données que le menu (`admin/src/lib/nav.ts`). Six pages écrites à la
main finiraient par diverger du menu, et c'est précisément ce qu'on évite.

> Qui connaît son chemin clique dans le menu. Qui cherche atterrit sur une page
> qui explique. Les deux publics sont servis, sans se gêner.

### Deux pièges rencontrés

**« Mon lieu » ouvrait un 404.** L'entrée pointait sur `/organizations`, qui
n'existait pas — seule `/organizations/[id]` était écrite. Un relais lit
désormais le club de la session et redirige
(`admin/src/app/(admin)/organizations/page.tsx`).

**La section active se perdait.** Le menu ne listant plus les modules, ouvrir
un module n'allumait plus rien. `actif(slug)` couvre donc la page de section
**et** chacun de ses écrans enfants.

### La barre du bas passe à trois places

Le panier n'a plus d'onglet : c'est Flaix qui tient le panier et les produits.
Le profil non plus — il se rejoint par l'avatar du bandeau. Restent **Lieux**,
**Mes commandes** (la pastille surélevée) et les alertes.

Les épaules du creux sont raccordées par des **congés tangents**, calculés
(`dx = √(e² + 2·e·f)`) plutôt que devinés : un raccord approché se voit à
l'œil comme une bosse, à toutes les largeurs d'écran.

---

## Phase 61 — Le logo v2, l'épingle, les favoris (17–19/10/2026)

### Une source, toutes les déclinaisons

`outils/decliner-logo.py` fabrique tout depuis le PNG officiel : lockup orange
sur transparent pour les consoles, marque seule, lockup blanc pour le bandeau
de l'app, marques carrées pour l'icône iOS, l'`adaptiveIcon` Android et l'écran
de démarrage.

Trois pièges, rencontrés dans cet ordre, et chacun invisible à la compilation :

1. **Le détourage délavait la couleur.** L'opacité se déduisait de la clarté
   moyenne du pixel — or l'orange de la marque est clair (253, 64, 0 :
   moyenne 105) et se retrouvait à moitié transparent. Le logo sortait saumon.
   On regarde désormais le **canal le plus sombre** : il vaut 255 sur du blanc
   pur et s'effondre dès qu'il y a de la couleur, donc un pixel coloré est
   pleinement opaque quelle que soit sa clarté.

2. **La marque seule emportait le « B » de BREAKEAT.** Aucune colonne vide ne
   les sépare : le lobe inférieur du B déborde **sous** la première lettre.
   Couper « au premier trou » plaçait donc la coupe après elle. On isole par la
   **hauteur des formes** — les lettres font 10 % du lockup, les trois morceaux
   du B (l'éclair le coupe en trois) font 48, 51 et 74 %. Et l'on efface les
   pixels écartés au lieu de recadrer un rectangle : un rectangle laissait une
   écharde orange, le flanc de la lettre voisine.

3. **Deux ratios étaient codés en dur** sur les anciennes dimensions. La v2
   étant plus compacte, ils l'auraient étirée. Ils se déduisent du fichier.

Les marques mobiles restent **carrées** : `app.config.js` les donne comme
icône, `adaptiveIcon` et image de démarrage, et les trois l'exigent.

### L'épingle plutôt que le stade

L'onglet des lieux portait un stade. Il promettait un stade, alors que l'écran
liste des **lieux** — un bar, une salle, une buvette de club. Une épingle ne
promet rien d'autre qu'un endroit.

Dessinée (`IconeLieu`, react-native-svg) plutôt que prise dans une police
d'icônes : les épingles toutes faites sont des gouttes pleines où la boule ne
se distingue pas de la pointe. Ici la boule est une forme à part — c'est elle
qui porte l'orange quand l'onglet est actif.

### Un favori ne menait nulle part

La tuile d'un favori ne garde qu'un nom et une image. Ce qui décide de ce qui
s'ouvre — le lien Flaix du jour, l'heure d'ouverture, l'événement en cours —
change d'une heure à l'autre et ne peut venir que du serveur.

D'où **`GET /public/venues/:id`**, qui sert le cas que la liste ne peut pas :
un favori hors du rayon, ou masqué par une recherche en cours.

Cette route a imposé d'**extraire la projection** dans
`PublicVenuesController.projeter()` : masquage des lieux privés, lien Flaix du
moment, identité glissée dans ce lien. Trois règles délicates que deux routes
auraient fini par écrire différemment — et la première oubliée aurait été la
confidentialité.

> 404 et non 403 sur un lieu privé : répondre « interdit » confirmerait son
> existence à qui essaie des identifiants.

### La fiche d'informations

Le profil montre prénom, nom et téléphone, et les rend modifiables. Une faute
de frappe à l'inscription repartait sur chaque commande sans aucun écran pour y
revenir.

C'est la **même feuille** qu'avant une commande (`demande-coordonnees.tsx`),
en mode édition. Deux formulaires auraient divergé à la première correction.
Un détail qui a mordu : `useState` ne lit sa valeur initiale qu'une fois, et la
feuille n'est pas démontée entre deux ouvertures — sans un effet de
re-remplissage à l'ouverture, elle rouvrait vide et l'on écrivait par-dessus
ses propres informations sans les voir.

---

## Phase 62 — Ce qu'Apple exige, et les gardes qui manquaient (19/10/2026)

### La suppression de compte — un motif de rejet

Apple l'exige depuis le 30/06/2022 (règle **5.1.1(v)**) : une app qui permet de
créer un compte doit permettre de le supprimer **dans l'app**, et les données
personnelles doivent réellement partir — une désactivation ne suffit pas. Il
n'existait aucun moyen de le faire, ni dans l'app ni sur le serveur.

**On anonymise, on n'efface pas la ligne.** Deux raisons, et la seconde suffit :

- la base **refuse** d'effacer un compte porteur de commandes (`Order.user`
  n'a pas de cascade, délibérément) ;
- les effacer retirerait leur montant de la comptabilité du club, de ses
  déclarations de TVA et des reçus déjà remis.

> Le client a le droit de disparaître, pas de réécrire les comptes d'un tiers.

`AuthService.supprimerMonCompte()` efface nom, prénom, téléphone, adresse, mot
de passe, identités Apple/Google, sessions, jetons push, paniers, notifications
reçues et appartenances. Les commandes restent, rattachées à une ligne qui ne
désigne plus personne.

L'adresse est **libérée** (`adresseSupprimee()`), et `archivedEmail` reste
**nul** : c'est toute la différence avec un archivage, qui la conserve pour
pouvoir revenir dessus. Se réinscrire crée un compte neuf — l'app ne vérifie
pas les adresses, rendre un historique à qui sait taper une adresse reviendrait
à le donner.

Deux refus, qui ne rencontrent jamais un client ordinaire (ni l'examinateur
Apple, qui crée un compte ordinaire) : dernier administrateur de la plateforme,
ou dernier administrateur d'un club — le message le nomme, sans quoi un manager
de trois clubs ne saurait pas lequel débloquer.

### L'état des notifications venait de l'API du NAVIGATEUR

Le menu du profil annonçait « Notifications indisponibles » sur **tous** les
iPhone. Il lisait `globalThis.Notification`, l'API du navigateur : elle
n'existe pas dans React Native, l'objet était donc toujours absent, et l'écran
en concluait que l'appareil ne savait pas notifier.

Pendant ce temps les push fonctionnaient — elles passent par
`expo-notifications`, que ce menu ne consultait jamais. Deux mécanismes côte à
côte qui s'ignoraient.

`lib/permission-notifs.ts` interroge désormais la bonne source selon la
plateforme, et **activer enregistre le jeton** dans la foulée : une permission
accordée sans jeton donnait un client persuadé d'être abonné, qui ne recevait
rien.

### Le reçu porte le nom

Il disait « Délivré à remi@exemple.fr ». Une comptabilité classe par **nom**, et
une adresse ne vaut pas identité sur un justificatif.

Prénom + nom, l'un des deux sinon, le nom d'affichage en dernier recours — tout
ce qu'une inscription Apple laisse parfois. Et « Délivré à » introduit la
**ligne**, pas le nom : une première version donnait l'étiquette au nom, si
bien qu'un client sans nom se retrouvait avec une adresse posée nue. Le test
existant l'a vu.

### Deux gardes qui manquaient dans les consoles

**Supprimer un club** n'avait aucune protection — ni confirmation recopiée, ni
vérification — là où la remise à zéro, bien moins destructrice, en exige une.
Et sa phrase mentait : les commandes ne portent **pas** de clé étrangère vers
l'organisation (`Order.organizationId` est une colonne nue) et lui
**survivaient**. Orphelines, hors de tout écran, et toujours comptées dans les
totaux de la plateforme.

Deux barrières, reprises de ce qui existait ailleurs : recopier le nom (comme
la remise à zéro) et refuser tant qu'il reste des commandes (comme la
suppression d'un compte), en renvoyant vers les deux gestes propres.

**Vider le champ logo d'un club** ne faisait rien du tout : `if (valeur.trim())`
empêchait la requête d'en parler, le serveur gardait l'ancienne valeur, et
l'écran annonçait quand même « Branding sauvegardé ». Le back-office, lui,
envoyait déjà `null` — et il écrit sur la **même route**.

> Deux consoles qui ne se comportent pas pareil sur un même bouton sont un
> piège, pas une variante.

### Retirer un lieu de l'app

Le serveur sait depuis toujours passer un lieu en `INACTIVE`, et la recherche
publique l'écarte. Mais aucune console n'exposait ce réglage : un lieu créé par
erreur restait visible sans aucun moyen de le retirer.

Pas de suppression, et c'est délibéré : un lieu porte des commandes payées.
Masquer est le seul geste réversible, et c'est le bon.


## Phase 63 — Les informations légales, et leur export (23/10/2026)

### Les textes vivent dans le code, pas derrière un navigateur

`apps/mobile/src/lib/textes-legaux.ts` porte les quatre textes — mentions
légales, confidentialité, CGU, CGV — et `informations-legales.screen.tsx` les
affiche. Aucune WebView, aucune dépendance réseau : un client sans réseau doit
pouvoir lire les conditions qu'il accepte.

Apple regarde ce point de près sur une app qui crée des comptes, et les deux
adresses affichaient encore « Disponible prochainement ».

### Une seule adresse, et une explication sur le nom

`contact@breakeatapp.com`, partout. Plusieurs adresses sur un document légal,
c'est une question de client qui arrive là où personne ne la lit.

Le texte explique aussi **pourquoi l'App Store affiche « Notta LLC »** : le
compte développeur porte le nom de la société. Un client qui ne retrouve pas
« Break Eat » sur la fiche a le droit de comprendre pourquoi, et l'apprendre
dans l'app vaut mieux que de le deviner sur le Store.

### L'export : une seule source, deux formats

`outils/exporter-textes-legaux.js` génère le Markdown et le Word **depuis
`textes-legaux.ts`**. Des textes recopiés à la main divergent, et un texte
légal qui diverge de sa version affichée est pire qu'absent : il crée deux
engagements contradictoires.

Un `.docx` ouvert dans Word verrouille son fichier. L'outil le signale et
**continue avec les autres** au lieu de s'arrêter net — sinon un document
ouvert par distraction empêche de régénérer les trois autres.

---

## Phase 64 — La note d'une commande, et ce que le club en lit (23/10/2026)

### La note porte sur la BUVETTE, pas sur le lieu

Un stade compte six comptoirs. Une moyenne de stade ne dit à aucun d'eux ce
qu'il doit corriger — c'est un chiffre qu'on regarde sans pouvoir agir dessus.

`OrderRating` (`backend/prisma/schema.prisma:1747`) copie `supplier_id`,
`organization_id` et `venue_id` **sur la ligne au moment de la note**, plutôt
que de les relire par jointure. Une buvette qui change de main, un lieu
renommé, une organisation transférée : rien de tout cela ne doit réécrire
l'histoire des notes déjà laissées.

### Trois gardes, qui protègent d'un chiffre FAUX

`OrdersService.noterCommande()` — `backend/src/modules/orders/orders.service.ts:975`.

C'est la raison d'être de ces gardes, et elle mérite d'être dite : **une note
mal gardée ne produit pas une erreur, elle produit un chiffre faux.** Le club
le lit, en tire une conclusion sur sa buvette, et personne ne saura jamais que
la mesure était biaisée.

| Garde | Réponse | Pourquoi |
|---|---|---|
| Commande pas encore récupérée | `400` | on ne juge pas un service qu'on n'a pas reçu |
| Seconde note sur la même commande | `409` | une moyenne se fausse en votant deux fois |
| Commande d'un autre client | `404` | un `403` confirmerait que la commande existe |

Une commande **clôturée** est acceptée, pas seulement « récupérée » : le statut
avance après le retrait, et refuser la note à ce moment-là la rendrait
impossible pour les commandes les plus anciennes — justement celles sur
lesquelles un avis est le plus réfléchi.

### Deux contraintes posées en BASE, pas dans le code

```sql
CONSTRAINT "order_ratings_stars_range" CHECK ("stars" >= 1 AND "stars" <= 5)
CREATE UNIQUE INDEX "order_ratings_order_id_key" ON "order_ratings"("order_id");
```

L'unicité est en base parce qu'une vérification applicative se contourne par
**deux requêtes simultanées** : le club se retrouverait avec deux notes pour un
même retrait. La borne 1..5 y est pour la même raison — une moyenne calculée
sur un `0` ou un `7` serait fausse sans que rien ne le signale.

### Une bonne note ouvre la demande d'avis Apple — pas l'inverse

`apps/mobile/src/lib/note-app-store.ts`, appelé depuis
`noter-commande.tsx:75` **uniquement à partir de 4 étoiles**.

Aller chercher une note publique auprès de quelqu'un qui vient de mettre deux
étoiles, c'est demander un mauvais avis. Ce que le système impose, et qui
explique la forme du fichier :

- on **demande**, on n'ouvre pas. Le système décide s'il affiche quoi que ce
  soit, et ne dit jamais ce que la personne a répondu ;
- trois fois par an au maximum, par appareil — les appels au-delà ne font rien,
  silencieusement ;
- interdit de la déclencher depuis un bouton « Notez-nous ». C'est pourquoi
  elle part après un retour positif, jamais sur un appui direct.

La fonction ne lève jamais : une fiche App Store est un confort, pas une étape
du parcours. Simulateur, appareil sans App Store, module natif absent — rien de
cela ne doit remonter à l'écran.

### La lecture du club : la répartition vaut la moyenne

`StatsService.getOrgRatings()` — `backend/src/modules/stats/stats.service.ts:155`,
exposé par `stats.controller.ts:38` sur `GET /organizations/:orgId/avis`.

L'écran (`apps/admin/src/app/(admin)/avis/page.tsx`) donne **autant de place à
la répartition qu'à la moyenne**, et c'est le parti pris de la page. Un 3 de
moyenne recouvre deux situations opposées : « tout le monde trouve ça moyen »
et « la moitié adore, la moitié déteste ». La seconde se corrige — on sait quoi
chercher ; la première se repense.

Les barres se lisent **de 5 vers 1** : on voit d'abord ce qui va bien, et l'œil
descend vers ce qui coince. L'inverse ouvrirait sur une mauvaise nouvelle à
chaque chargement.

Sans aucune note, l'écran **explique** au lieu d'afficher un zéro sec : la
première question d'un club devant une page vide est « est-ce que ça marche ? ».

### Le back-office lit le MÊME endpoint

`apps/backoffice/src/app/(backoffice)/avis/page.tsx` appelle
`GET /organizations/:id/avis` — la route du club. Un `SUPER_ADMIN` franchit la
garde d'organisation, il n'y a donc qu'une route et **une seule façon de
calculer**. Deux routes donneraient deux moyennes pour la même buvette, et
personne ne saurait laquelle croire.

Il fait **choisir un club** plutôt que d'agréger la plateforme : une moyenne
tous clubs confondus mélange un stade de 60 000 places et une salle de
quartier, et aucun des deux n'y reconnaît sa situation. L'écran le dit, plutôt
que d'afficher un chiffre que personne ne pourrait utiliser.

### Le commentaire part avec le compte, la note reste

`AuthService.supprimerMonCompte()` — `backend/src/modules/auth/auth.service.ts:586` :

```ts
this.prisma.orderRating.updateMany({ where: { userId }, data: { comment: null } }),
```

La moyenne d'une buvette ne doit pas bouger parce qu'un client s'en va — ce
serait réécrire la mesure d'un tiers. Mais un texte libre peut contenir
n'importe quoi, y compris de quoi reconnaître son auteur. La note survit,
anonyme ; le commentaire disparaît.

---

## Phase 65 — Choisir ses dates, lire contre le passé (24/10/2026)

### Le calendrier : une fenêtre glissante ne décrit pas un match

`apps/admin/src/components/calendrier.tsx`, posé dans la page « Mes clients ».

« 30 jours » recouvre deux matchs et trois semaines creuses, et le club ne sait
pas lesquels. Or un club vit au rythme de ses rencontres : il doit pouvoir
demander « la soirée du 18 » ou « tout septembre ». Les raccourcis restent à
côté, parce qu'ils répondent à une autre question — « comment va le mois » se
lit d'un clic.

Premier clic = début, second = fin. **Un clic avant le début recommence** au
lieu d'inverser en silence : quelqu'un qui remonte dans le mois corrige son
point de départ, il ne demande pas une plage à l'envers. Une plage d'un seul
jour est déjà une réponse valable — cliquer « 18 octobre » affiche la soirée
sans exiger un second clic.

Les jours à venir sont éteints : il n'y a pas de fréquentation demain.

### Comparer, sans inventer de norme

Un chiffre seul ne dit pas s'il est bon. « 12 % de conversion » ne se juge que
CONTRE quelque chose — et la seule référence honnête que nous possédions est le
**passé du club lui-même**.

> Il n'existe aucune norme publiée du « bon taux de conversion d'une buvette ».
> En inventer une transformerait un chiffre vrai en verdict faux.

Trois précautions font la différence entre une mesure et une illusion :

- **sous dix, l'écart brut.** Passer de 2 à 3 visiteurs n'est pas « +50 % » :
  c'est un visiteur de plus, et le pourcentage donnerait à du bruit l'allure
  d'une tendance ;
- **un taux se compare en POINTS.** « +3 pts » se comprend ; « +25 % » sur un
  pourcentage ne veut rien dire ;
- **les deux fenêtres dérivent d'une seule lecture de l'heure.** `fenetre()`
  donne la période courante, et `fenetrePrecedente()` **en dérive** — deux
  `new Date()` séparés laissaient quelques millisecondes de recouvrement, donc
  des visites comptées des deux côtés.

« Tout » n'a pas d'avant : `fenetrePrecedente()` renvoie `null` et la
comparaison disparaît, plutôt que d'inventer une référence. Et la seconde
lecture est en `.catch(() => null)` : on ne fait pas tomber des chiffres justes
parce qu'une référence manque.

Le vert vaut pour la hausse sur les cinq cartes — plus de monde, plus de
commandes, plus de conversion : aucune ne s'améliore en baissant.

**Aucun changement serveur** : `au` existait déjà dans `FiltreDonnees`.

---

## Phase 66 — La panne du 23, et les trois filets (25/10/2026)

### Ce qui s'est passé

La migration `20261023_note_de_commande` déclarait ses identifiants en `TEXT`.
Cette base les déclare en `UUID` depuis `20260527_phase5_stripe_connect` —
`orders`, `users`, `suppliers`, `organizations`, `venues`, toutes.

```
ERROR:  foreign key constraint "order_ratings_order_id_fkey" cannot be implemented
DETAIL: Key columns "order_id" and "id" are of incompatible types: text and uuid.
```

> Prisma rend `String @default(uuid())` en TEXT. **Le schéma Prisma dit le type
> du LANGAGE ; le SQL doit dire celui de la COLONNE.** Une migration écrite à
> la main qui suit le défaut de l'outil écrit contre la base.

Ce n'était pas qu'une contrainte qui saute : **Postgres refuse de comparer
`uuid` et `text`**. Des colonnes TEXT auraient cassé toute jointure vers
`orders`, `venues` ou `organizations` — probablement plus tard, dans un écran
de lecture, loin de la cause.

### Pourquoi personne ne l'a vu pendant deux jours

`P3009` : une migration marquée en échec bloque **toutes** les suivantes.
L'API ne se met jamais à écouter, le healthcheck échoue — et **Railway laisse
l'ancienne version servir**. D'où une API qui répond parfaitement, en 6 ms, tout
en ignorant trois jours de travail.

**Les clients n'ont rien vu.** Ce n'était pas une panne, c'était un silence :
les nouveautés ne sont jamais arrivées, et rien ne l'a dit.

Deux constats utiles pour la prochaine fois :

- **Prisma exécute chaque migration dans une transaction.** L'échec a tout
  annulé : pas de table à demi créée. `applied_steps_count = 0` le confirme
  dans `_prisma_migrations` ;
- un **« Redeploy » rejoue la MÊME image** — donc la même migration cassée. Il
  faut une construction neuve.

La réparation, vérifiée en reproduisant la panne sur une base jetable :

```sql
UPDATE "_prisma_migrations" SET rolled_back_at = now()
 WHERE migration_name = '20261023_note_de_commande' AND finished_at IS NULL;
```
— ou `prisma migrate resolve --rolled-back …`, qui écrit la même chose — puis
reconstruire.

### Filet 1 — `pnpm db:verifier`

`backend/scripts/verifier-migrations.js`. Monte un Postgres 16 jetable, rejoue
**toutes** les migrations, supprime la base. Vingt secondes.

Rien d'autre ne pouvait voir ce défaut : le schéma Prisma était valide, la
compilation passait, et les tests doublent la base — ils ne touchent pas une
colonne réelle. **Seul un vrai Postgres le dit.**

Deux pièges rencontrés en l'écrivant, et la leçon vaut d'être gardée :

- `shell: true` pour lancer `npx` — Node le signale désormais, les arguments
  n'y sont pas échappés ;
- puis le lanceur `node_modules/.bin/prisma.cmd`, que Node **refuse** depuis la
  CVE-2024-27980 en rendant `EINVAL`. Le script a alors échoué sur un dépôt
  **sain**.

> Un garde qui crie au loup ne sert à rien — pire, il apprend à être ignoré.

D'où la distinction désormais explicite dans le code : **un lancement raté
n'est pas une migration fautive.** Les confondre fait chercher l'erreur dans le
SQL alors qu'elle est dans l'outillage.

### Filet 2 — les sauvegardes, enfin automatiques

`.github/workflows/sauvegarde.yml` — nocturne à 03h00 UTC, et **à la demande**
avant un événement ou une migration délicate.

`backend/scripts/sauvegarde.js` existait depuis le 18/09 et n'avait jamais
tourné sans qu'on y pense. En l'éprouvant, on a découvert qu'il **n'avait
jamais tourné du tout** :

```
pg_dump: error: invalid URI query parameter: "schema"
```

`pg_dump` ne connaît pas les paramètres que Prisma ajoute, et il **refuse
l'adresse entière** au lieu de les ignorer. On ne garde donc que ceux que libpq
accepte, et on **traduit** `schema=X` en `--schema=X` : le laisser tomber en
silence aurait sauvegardé le schéma par défaut au lieu de celui demandé — une
sauvegarde qui rassure sans contenir ce qu'on croit.

**Chez GitHub, pas chez Railway**, délibérément : une copie rangée chez
l'hébergeur de la base partage son sort — incident de facturation, suspension,
fausse manœuvre sur le projet.

**Chiffrée AES-256 avant d'être téléversée.** Le fichier contient noms,
adresses, téléphones et commandes de vrais clients ; un artefact GitHub est
privé, mais « privé » n'est pas « chiffré ». La phrase passe par un fichier et
jamais en argument : les arguments d'un processus se lisent depuis un autre
processus.

Le workflow reste **inerte** tant que `DATABASE_URL_SAUVEGARDE` et
`SAUVEGARDE_PASSPHRASE` ne sont pas posés dans les secrets du dépôt.

**Répété en entier, restauration comprise** : 45 tables, 47 migrations, les
données, les types `uuid` et la contrainte `1..5` sont revenus à l'identique
dans une base vide. Une sauvegarde jamais restaurée n'est pas une sauvegarde,
c'est un fichier.

### Filet 3 — « Wait for CI », côté Railway

La CI avait **déjà** le job qui attrape ce défaut : `Tests d'intégration (base
réelle)` monte un Postgres et applique les migrations de production. Il a viré
au rouge le 23. Le trou n'était pas là.

**Railway déploie indépendamment de GitHub.** Il n'existe aucune porte entre
les deux. Le réglage « Wait for CI » (service → Settings → Source) la pose : un
déploiement attend en `WAITING` que tous les workflows du commit soient
terminés, et un échec l'annule.

Deux conditions pour que le toggle apparaisse — la première est remplie
(`ci.yml` se déclenche sur `push` vers `main` sans filtre de chemins), la
seconde demande d'accepter les permissions GitHub mises à jour sur
`github.com/settings/installations`.

**Conséquence à accepter** : Railway attend *tous* les workflows du commit. Un
échec de `deploy-frontends.yml` pourra retenir un déploiement backend. C'est le
sens même d'« attendre la CI », mais autant le savoir avant de chercher
pourquoi un déploiement reste en `WAITING`.

### Un import inutilisé tenait la CI rouge

`PrismaService`, importé sans servir dans `noter-commande.spec.ts` depuis le
23/10. C'est lui qui envoyait les courriels d'échec que personne ne lisait.

Le lint du backend ne couvre que `{src,test}/**/*.ts` : les scripts ajoutés
depuis (`sauvegarde.js`, `verifier-migrations.js`) passent à côté de ce
contrôle, et ce défaut-là restait seul en cause.

### Ce qui n'a PAS été fait, et pourquoi

Restreindre les `watchPatterns` de `railway.json` avait été proposé pour
économiser des constructions inutiles. **C'est le mauvais sens** : une
construction de trop coûte des minutes, une construction manquée coûte des
jours — on vient de le vivre. `scripts/migrer.sh` est d'ailleurs lu au
démarrage ; un filtre trop zélé l'aurait exclu, et le serveur n'aurait plus
démarré.

`migrer.sh` n'a pas été modifié non plus : il échoue toujours fort sur une
migration fautive. Une reprise automatique aurait caché ce défaut au lieu de le
dire.

---

## Phase 67 — La CI qui n'avait jamais tourné (25/10/2026)

### Le constat, et il dépasse la semaine

Le dépôt existe depuis le 01/06/2026. Jusqu'au 25/10/2026, **trois de ses six
jobs d'intégration continue n'ont jamais pu réussir une seule fois.**

```
error TS2305: Module '"@prisma/client"' has no exported member 'OrderStatus'.
error TS2694: Namespace '…Prisma' has no exported member 'OrderWhereInput'.
```

Les types de Prisma sont **générés**. `pnpm install` ne les produit pas, et
aucune étape de `ci.yml` ne lançait `prisma generate` — vérifié sur tout
l'historique du fichier, zéro occurrence. Les jobs `TypeScript`, `Tests` et
`Tests d'intégration` échouaient donc systématiquement, et le job `Build`, qui
attend `typecheck`, n'a jamais démarré.

**43 suites backend sur 58** ne démarraient pas.

> Le filet n'était pas mal réglé. Il n'existait pas. Les deux incidents du
> 23/10 — la migration `TEXT`/`UUID` et l'import inutilisé — ont traversé une
> chaîne incapable de les voir.

### Pourquoi personne ne l'a su pendant cinq mois

Parce que personne ne lisait la CI. Les audits précédents relevaient
« typecheck réussi sur les 5 packages » : mesuré **en local**, où le client
Prisma est généré par le dernier `build`. L'écart entre le poste de travail et
le runner n'était jamais regardé.

### Pourquoi une étape explicite plutôt qu'un hook

Un `postinstall` dans `backend/package.json` aurait tenu en un seul endroit, et
aurait aussi servi un nouveau venu qui clone le dépôt. Il a été écrit, essayé,
puis **retiré** : pnpm 11 ne le déclenche pas.

> Un réglage qui ne fait rien est pire qu'un réglage absent : il donne une
> fausse confiance.

C'est le même reproche que l'audit adresse à `backend/railway.json`, dont
Railway ne lit jamais rien.

L'étape est donc explicite, dans les trois jobs, et appelle le script du
dépôt — `pnpm db:generate` — plutôt que `npx prisma generate` : si la commande
change un jour, elle change à un endroit.

### La course sur le code d'ardoise

Une fois la CI capable d'exécuter la suite d'intégration, elle a révélé un
défaut qu'aucune machine de développement ne déclenche.

`ouvrirArdoise()` fabriquait le code depuis les **dix premiers** caractères :

```
AB-<horodatage36>-<aléa6>-<compteur>
^^^^^^^^^^   les 10 premiers s'arrêtent dans l'horodatage
```

L'aléa était tranché avant d'être utilisé. `OrderSplit.code` étant `@unique`,
deux appels dans la même milliseconde produisaient le même code — le second
échouait en `P2002`, et cinq des sept tests tombaient ensemble.

**C'est une course, pas une erreur de logique.** Une machine de développement
est trop lente pour que deux appels partagent leur milliseconde ; un runner
GitHub y arrive. Le correctif retire les tirets puis prend les dix
**derniers** caractères, aléa et compteur compris.

Trouvé par Codex, vérifié sur base réelle avant d'être poussé.

### Une leçon de méthode

Trois hypothèses ont été formulées puis **infirmées par l'expérience** avant
de trouver : fuseau horaire du runner, parallélisme à deux workers, client
Prisma manquant dans ce job-là. À chaque fois l'essai a tranché, pas le
raisonnement — et c'est ainsi qu'il faut procéder.

La vraie cause est pourtant restée invisible une heure, pour une raison bête :
le correctif existait **déjà dans le dossier de travail**, sans être commité.
Les essais locaux passaient donc, pendant que la CI tournait sur la version du
dépôt.

> Devant un échec qu'on ne reproduit pas, `git status` sur le fichier
> incriminé vient avant toute hypothèse.

### Ce que ça débloque

« Wait for CI » côté Railway n'était **pas activable** tant que la CI échouait
en permanence : l'activer aurait gelé tous les déploiements. C'est désormais
possible, et c'est la dernière porte qui manque entre un commit fautif et la
production.

---

## Phase 68 — Les quatre bloquants de l'audit Codex (25–26/10/2026)

Un audit extérieur a relevé quatre bloquants avant toute montée en charge.
Tous confirmés dans le code avant d'être corrigés — un audit se contrôle, même
excellent, et celui-ci s'est trompé une fois (voir phase 69, P1-3).

### P0-1 — Le temps réel autorisait tout salon qui n'était pas une buvette

`peutRejoindre` n'examinait que `supplier:` :

```ts
const prefixe = 'supplier:';
if (!salon.startsWith(prefixe)) return true;   // ← tout le reste passait
```

Or `organization:`, `event:`, `order:` et `pickup-point:` portent des
commandes, des montants et des noms de clients. **Un compte authentifié qui
connaissait un UUID écoutait le flux d'un autre club**, en direct, sans jamais
toucher l'API REST — qui le lui aurait refusé.

Ce n'est pas une fuite abstraite : c'est le carnet de commandes d'un
concurrent et les allées et venues de ses clients.

L'en-tête du fichier assumait ce pari — *« No per-room authorization: room
names are UUID-keyed and never published to clients »*. **Un UUID circule** :
dans une URL, un journal, une capture d'écran, un rapport. Il identifie, il
n'autorise pas.

Une règle par type désormais, et **le défaut est le refus** :

| Salon | Qui peut l'écouter |
|---|---|
| `organization:` / `dashboard:` | membre du club |
| `event:` | membre du club qui porte l'événement |
| `pickup-point:` | membre du club qui porte le point |
| `supplier:` | membre, et son comptoir s'il est épinglé |
| `order:` | **son** client, ou le personnel du club |
| *(préfixe inconnu)* | **refus** |

Les règles appellent `requireOrgAccess`, celle du REST, enveloppée en booléen :
le contournement SUPER_ADMIN et la lecture du rôle en base restent à **un**
endroit. Deux écritures auraient fini par diverger, et le temps réel serait
redevenu une porte dérobée.

**Vérifié que la correction ne casse pas le produit** avant de la poser : seule
l'app opérateur rejoint des salons, toujours authentifiée. La page publique
`/public/[eventId]` se connecte avec un jeton **vide** — la passerelle la
rejetait déjà, son socket n'a jamais fonctionné, et elle vit sur son repli
REST.

### P0-2 — Socket.IO gardait ses salons en mémoire

Avec une seule instance, cela suffit et personne ne voit le problème. Dès la
seconde, chaque instance ne connaît que les sockets qui lui sont connectés.

**Le soir où ça compte, c'est-à-dire le soir où l'on ajoute des instances** :
le client paie sur l'instance A, le comptoir est branché sur la B, et la
commande n'apparaît qu'au prochain rafraîchissement REST. Personne ne comprend
pourquoi « ça marche une fois sur deux » — cela dépend de l'instance sur
laquelle le proxy a posé chaque partie.

`REDIS_URL` existait dans `app.config.ts` **depuis toujours sans qu'aucune
ligne ne la lise**. Du réglage mort, comme `backend/railway.json`.

La preuve, avec deux vrais serveurs et un client branché sur **un seul** des
deux — aucune doublure ne répond à cette question :

```
SANS adaptateur (mémoire) : RIEN REÇU
AVEC adaptateur Redis     : reçu -> {"numero":"BE-42"}
```

**On ne tombe pas si Redis manque** : on garde l'adaptateur mémoire et on le
dit, en `error` quand on est en ligne. Une API qui sert une seule instance vaut
mieux qu'une API qui refuse de démarrer.

### P0-3 — `NODE_ENV` valait « staging » EN PRODUCTION

Trouvaille que l'audit n'avait pas faite — il supposait `NODE_ENV=production`.
`/health` disait le contraire, sur les **deux** services Railway.

Tout ce qui en dépendait était donc inactif en ligne :

- `all-exceptions.filter.ts` renvoyait au client **le message d'erreur brut** —
  messages PostgreSQL, noms de colonnes, chemins de fichiers ;
- le rapport de configuration journalisait en `warn` au lieu de `error` ;
- le niveau de journalisation restait `debug` ;
- Sentry échantillonnait à 100 % au lieu de 20 %.

Aucun de ces comportements ne se signale : ils se contentent d'être trop
bavards. C'est pourquoi personne ne l'a vu.

**On ne se fie plus à une variable que quelqu'un doit penser à régler.**
`estEnLigne()` lit ce que Railway pose lui-même (`RAILWAY_*`), et accepte
encore `NODE_ENV=production` pour les hébergeurs qui le renseignent. En local,
rien de cela n'existe : le développeur garde ses messages complets.

**Et le démarrage est refusé sur un secret JWT faible** — absent, égal au repli
`insecure-dev-secret` (écrit en clair dans ce dépôt), ou sous 32 caractères.

Le commentaire du fichier plaidait contre tout arrêt : *« une API debout mais
mal configurée sert encore l'app mobile »*. L'argument tient pour Stripe ou
CORS — une clé absente empêche d'encaisser, elle n'ouvre rien. Il ne tient pas
ici : avec ce secret, **n'importe qui forge un jeton de SUPER_ADMIN**. L'API ne
servirait pas « mal », elle servirait l'attaquant aussi bien que le client.

**Rien d'autre n'est rendu fatal**, délibérément : staging n'a pas de
`STRIPE_PUBLISHABLE_KEY`, en faire un motif de refus l'empêcherait de démarrer.
Un correctif de sécurité qui coupe un environnement sain n'en est pas un.

### P0-4 — Deux paiements simultanés réservaient les points DEUX FOIS

`cart.loyaltyHoldId` était lu **avant** la transaction. Deux requêtes
concurrentes le voyaient toutes deux à `null`, débitaient toutes deux le solde,
créaient deux HOLD, et la seconde écrasait le pointeur de la première.

**Pour un client : 100 points débités au lieu de 50, et 50 points perdus pour
toujours** — plus rien ne désignait la première réservation, donc
`releaseHoldForCart` ne la rendrait jamais.

L'index unique sur `loyaltyHoldId` n'y pouvait rien : deux réservations portent
deux identifiants différents, les deux écritures étaient valides. **Une
contrainte d'unicité protège d'un doublon, pas d'une course.**

Le panier se **réserve** désormais : `updateMany` avec `loyaltyHoldId: null`
fait du contrôle et de l'écriture une seule instruction, que PostgreSQL
sérialise. Le perdant fait tout annuler, débit compris — **et rend la
réservation du gagnant, pas une erreur**. Deux clics sur « Payer » ne doivent
ni débiter deux fois, ni afficher une erreur pour un geste de bonne foi.

Vérifié dans les deux sens sur un vrai PostgreSQL 18 : sans la condition,
2 tests échouent avec « Expected: 1, Received: 2 ».

### Et la production tournait sur Postgres 18, pas 16

`pg_dump` a refusé la première sauvegarde :

```
server version: 18.6 ; pg_dump version: 16.15
```

J'avais supposé 16 **partout** sans le vérifier, et le décalage dépassait la
sauvegarde : le vérificateur de migrations et la base des tests d'intégration
éprouvaient sur 16 ce qui tourne sur 18. **Un filet réglé sur la mauvaise
version est un filet qui ment.** Quatre endroits alignés.

---

## Phase 69 — Les neuf P1, et ce que l'audit se trompait (26/10/2026)

### P1-9 — La plus grave n'était pas dans les bloquants

`next` 15.5.25 porte une **exécution de code à distance non authentifiée** via
l'optimisation d'images. Les trois consoles tournent dessus en production.
Corrigée en 15.5.28 — un saut de patch.

C'est la seule faille de tout l'audit qui permet à un inconnu d'exécuter du
code. Elle était classée P1-9, noyée dans une liste de 108.

**Le backend est propre** de toute critique et de toute élevée : `proxy-addr`
(usurpation d'IP, qui fausse la limitation de débit), `ws`, `engine.io`,
`socket.io-parser` (trois dénis de service sur la couche WebSocket),
`body-parser`, `multer`, `brace-expansion`, `deepmerge-ts`.

Toutes **transitives** : les corriger directement imposerait de faire monter
NestJS, Prisma et Sentry. D'où des `overrides` **bornées par plage**, pour ne
pas déplacer les arbres voisins — `ws@7`, `brace-expansion@1` et `@5`
cohabitent ici.

**Elles vivent dans `pnpm-workspace.yaml`, pas dans `package.json`** : pnpm 11
ne lit plus le champ `pnpm` du manifeste. Il le dit en clair, et c'est ainsi
que la première tentative a échoué en silence — overrides écrites, lockfile
intact, versions inchangées.

De **4 critiques et 71 élevées** à **0 et 55**. Les 55 restantes sont dans
l'outillage de build des frontends, jamais exposées à une requête.

### P1-1 — Les compteurs de limitation étaient par instance

Le fichier `limitation.ts` l'annonçait lui-même : *« le jour où l'API se
dédouble, il faudra les déporter dans Redis »*. C'était ce jour-là.

Deux conséquences opposées, toutes deux fâcheuses : la limite est
**multipliée** par le nombre d'instances — les 8 tentatives de mot de passe par
quart d'heure deviennent 16 avec deux replicas, et **il suffit de changer
d'instance pour repartir à zéro** ; et un redéploiement efface les blocages au
moment précis où ils servaient.

Tout se joue dans **un script Lua**, que Redis exécute d'un seul tenant. Lire
puis écrire en deux allers-retours laisserait deux instances compter le même
coup une seule fois.

**Le piège, ce sont les unités** : `ttl` et `blockDuration` arrivent en
millisecondes, `timeToExpire` se rend en secondes. Les confondre fausserait les
limites d'un facteur mille. Vérifié dans le code d'origine avant d'écrire une
ligne, et un test le verrouille.

### P1-3 — L'audit se trompait, et moi avec

Il annonçait qu'à 100 000 destinataires on dépasserait la limite de
**65 535 paramètres** du protocole PostgreSQL et que la requête échouerait net.
J'ai écrit le correctif et les tests sur cette base, puis je les ai éprouvés en
neutralisant le découpage pour voir l'échec.

**Il n'y a pas eu d'échec :**

```
findMany IN avec 100 000 valeurs        passe
createMany 50 000 lignes × 4 colonnes   passe
```

Prisma découpe lui-même ce qu'il envoie.

**Ce qui reste vrai**, et qui justifie le découpage : un `createMany` géant
tient **une seule transaction**, donc ses verrous, du début à la fin. Or un
club annonce un match quand les buvettes servent — c'est le pire moment pour
immobiliser la base.

> C'est une question de **disponibilité**, pas de capacité. Sans cette nuance,
> on croirait avoir réparé une panne alors qu'on a lissé une contention.

L'audit porte la correction à l'endroit même de son constat. Un commentaire
confortable qui ment coûte plus cher que pas de commentaire : il arrête la
réflexion de celui qui le lit.

### P1-4 — Le pool de connexions était deviné par la machine hôte

`new PrismaClient()` sans option laisse Prisma choisir `cœurs × 2 + 1`. **Le
défaut n'est pas que la valeur soit mauvaise, c'est qu'elle soit
imprévisible** : dans un conteneur, le nombre de cœurs rapporté est souvent
celui de l'hôte. La même image ouvre 9 connexions ici et 33 ailleurs.

Dix par instance désormais, et **l'exploitant garde le dernier mot** : poser
`?connection_limit=25` dans Railway l'emporte sur le code. Un correctif qui
écrase un réglage délibéré se retourne contre celui qui l'a posé.

**Ce qui n'est pas vérifié** : que Prisma honore réellement `connection_limit`
à l'exécution. C'est son comportement documenté, mais trois tentatives de
mesure sont restées inexploitables — le montage ne produisait pas assez de
concurrence pour saturer un pool. Dit plutôt qu'habillé.

### P1-6 — Un refus de stock modifiait quand même le panier

Le code écrivait la quantité demandée, la ramenait au stock, **puis levait une
erreur**. Le client voyait un échec — et son panier avait changé.

Le commentaire portait l'hésitation en toutes lettres :

```ts
// Roll back the over-quantity by capping at stock OR removing? Cap is friendlier.
```

La question n'avait jamais été tranchée, alors le code faisait **les deux** :
la mutation du plafonnement, le signal du refus.

**Elle est tranchée : on refuse sans rien changer.** Quelqu'un qui commande dix
bières pour son rang et repart avec trois sans l'avoir vu ne l'apprend qu'au
comptoir. Ce n'est pas « plus aimable » — c'est une commande à laquelle il n'a
pas consenti.

Le message dit ce qui reste : *« Il n'en reste que 3. Ton panier n'a pas été
modifié. »* Et la vérification porte sur le **cumul** : trois fois deux bute au
même endroit que six d'un coup.

**Du code mort retiré au passage** : j'avais écrit une branche pour le stock à
zéro ; elle ne s'exécute jamais, `assertProductOrderable` refusant plus haut.
Le test l'a montré.

### P1-7 — Quatre commandes de démarrage disaient des choses différentes

| Fichier | Ce qu'il disait |
|---|---|
| `railway.json` *(racine)* | `db:generate && sh scripts/migrer.sh && node dist/main` — **la seule active** |
| `backend/railway.json` | `db:migrate:prod && …` — supprimé |
| `nixpacks.toml [start]` | encore une autre — retiré |
| `backend/Dockerfile` | `pnpm@latest` là où le dépôt verrouille 11.3.0 |

**Les trois mortes contournaient toutes `scripts/migrer.sh`** — donc ses douze
tentatives sur base injoignable. Le défaut qu'il répare serait revenu intact.

Le danger n'était pas qu'elles tournent, c'est **qu'elles auraient pu** : il
suffisait que quelqu'un touche à `railway.json` pour que le déploiement reparte
silencieusement sur une autre commande.

Sans aucun `[start]` ni script `start` à la racine, un `railway.json` amputé
**fait échouer** le déploiement au lieu d'en inventer un autre. C'est le bon
mode de panne : bruyant.

### P1-2 — « Envoyée » se disait même quand rien n'était parti

`ExpoPushService.send()` ne lève **jamais** : il absorbe les erreurs réseau et
rend un résumé. Une campagne dont tous les lots avaient échoué était donc
enregistrée `SENT` avec `sentCount: 0`.

Le club lisait « envoyé » pour une annonce que personne n'avait reçue. Il ne
s'en apercevait **qu'au silence du stade**.

Désormais : des appareils visés et rien de parti → **échoué**. Un seul reçu →
envoyé. Et **zéro destinataire n'est pas un échec** : il n'y avait rien à
envoyer, et l'annonce vit sur la cloche. Sans cette distinction, un club dont
aucun client n'a autorisé les notifications verrait *toutes* ses campagnes en
échec et cesserait d'y croire.

**Et une campagne restée « en cours » n'avait plus personne pour la finir.** Si
le processus meurt entre le passage en `PROCESSING` et la fin, le cron ne la
reprend jamais. On ne la rejoue pas — l'archivage précède l'envoi, la rejouer
dupliquerait la cloche — on la **marque échouée et on le journalise**.

### P1-5 — Un événement perdu n'était JAMAIS rattrapé

Le commentaire annonçait une « outbox rule » et il n'y avait pas d'outbox.
**J'ai mesuré l'exposition avant de construire**, et elle était pire
qu'annoncée : le tableau de bord ne sondait le REST que socket **déconnecté**.

```js
if (status === 'connected') stopPolling();
```

Un socket « connecté » était pris pour la preuve que rien ne manquait. Or un
événement se perd sans que la connexion tombe. La commande existait, elle était
payée, et elle n'apparaissait **jamais** au comptoir.

Deux corrections, qui visent la **conséquence** plutôt que la seule cause : la
réconciliation ne s'arrête plus (10 s déconnecté, 60 s connecté, en filet), et
diffuser ne peut plus casser l'opération — `server.to(...)` pouvait lever, et
cette erreur remontait jusqu'au webhook Stripe, **qui rejouait sur une commande
déjà créée**.

**L'outbox durable n'est pas faite**, et c'est dit plutôt que coché. Son apport
au-delà de ce qui précède est étroit : la réconciliation rattrape un événement
perdu quelle qu'en soit la cause, y compris celles qu'une outbox ne couvrirait
pas.

### Ce que la CI a révélé en chemin

Trois défauts de chaîne, tous invisibles jusqu'à ce qu'on la regarde :

- le **job Build** lançait cinq compilations à la fois sur deux cœurs. Il
  n'avait jamais tourné avant le 25/10 : son instabilité n'était pas une
  régression, c'était sa première exécution ;
- `deploy-frontends.yml` tournait sur **Node 20**, que le dépôt déclare non
  supporté, puis échouait sur `Project not found`. Il déployait `admin` et
  `operator` **en parallèle de l'intégration Git de Vercel**, qui fait déjà le
  travail. Supprimé : un second chemin de déploiement ne double pas la
  fiabilité, il double les endroits où chercher ;
- il ne figurait pas dans ses **propres** `paths` : ses corrections ne
  s'éprouvaient jamais.

### Une leçon de méthode, qui a coûté une heure

Sur le défaut de concurrence des ardoises, trois hypothèses ont été formulées
puis **infirmées par l'expérience** — fuseau horaire, parallélisme, client
Prisma. À chaque fois l'essai a tranché, pas le raisonnement.

La vraie cause est pourtant restée invisible pour une raison bête : le
correctif existait **déjà dans le dossier de travail**, sans être commité. Les
essais locaux passaient pendant que la CI tournait sur la version du dépôt.

> Devant un échec qu'on ne reproduit pas, `git status` sur le fichier incriminé
> vient avant toute hypothèse.

---

## Phase 70 — Les P2 retenus, et l'audit clos (26/10/2026)

### Un interrupteur qui ne coupait rien

`FeatureFlagsService` savait résoudre des flags globaux, par club et par
événement. Il n'était utilisé par **aucun** module métier : `OrderSplitsService`
lisait une variable d'environnement.

L'ardoise touche à de l'argent déjà encaissé — elle rembourse quand un envoi
échoue. Si elle se comporte mal un soir de match, il faut pouvoir la couper en
**secondes**, pas en cinq minutes de redéploiement et un risque de plus au pire
moment.

**« Aucun flag » n'est pas « flag à faux ».** `resolve()` rend `false` dans les
deux cas. Y brancher l'ardoise l'aurait désactivée **partout** tant que
personne n'avait créé la ligne : une panne immédiate, le jour de la mise en
service. D'où `resolveOuRien`, qui rend `null` — l'environnement garde alors le
dernier mot, et un flag ne supplante que s'il existe vraiment.

### La régression que j'ai failli livrer

En rendant `assertActive()` asynchrone, **trois appels sont restés sans
`await`**. La promesse flottait, l'exécution continuait, et l'ardoise serait
restée **ouverte même coupée**.

Le typecheck ne l'a pas vu : une promesse flottante est du TypeScript valide.
Et en production, ce serait passé inaperçu — le filet `unhandledRejection` de
`main.ts` aurait journalisé le rejet et laissé l'API debout, ardoise ouverte,
pendant que l'exploitant la croyait fermée.

> Rendre une garde asynchrone, c'est changer le contrat de tous ses appelants.
> Le compilateur ne le dira pas.

Les tests, eux, le voient : sans les `await`, le processus meurt et la suite ne
rend aucun résultat.

### Flaix n'était pas concerné

Vérifié avant de toucher quoi que ce soit : `flaixEnabled` n'est **pas un
flag** mais une colonne sur `Venue`, lue en base à chaque requête. Le basculer
depuis le back-office agit déjà immédiatement.

### Le jeton ne suffisait pas

La connexion WebSocket vérifiait la signature et l'expiration, mais pas l'état
du compte en base — là où `JwtStrategy` le relit à **chaque** requête REST.

Un compte désactivé gardait donc sa connexion temps réel jusqu'à l'expiration
de son jeton : quelqu'un qu'on venait d'écarter continuait de voir arriver les
commandes, leurs montants et les noms des clients. Pendant des heures.

### Deux lectures d'une même variable

`main.ts` nettoyait les origines CORS ; la passerelle faisait un `split(',')`.

```
CORS_ORIGINS="https://a.fr, https://b.fr"
```

Écrit ainsi — naturellement, avec l'espace — les deux origines passaient en
HTTP et **seule la première** en WebSocket. La console du second club chargeait
ses données par REST et son temps réel restait muet, **sans erreur côté
serveur** : le navigateur refuse en silence. On cherche ce genre de panne du
côté du réseau pendant une heure.

Une seule lecture désormais, dans `common/helpers/origines-cors.ts`.

### Ce qui reste ouvert, et pourquoi c'est un choix

**P2-4 — lectures back-office non bornées.** `ClientsService.lister` agrège
tout l'historique. Cela gênera quand le volume montera ; aujourd'hui, avec un
club et quelques centaines de commandes, non. Repoussé sciemment plutôt
qu'oublié.

Les autres P2 — healthcheck purement *liveness*, historique du dépôt trop
lourd — relèvent du confort d'exploitation.

---

## Ce que les phases 71 à 73 ont laissé ici (30/10/2026)

Ce manuel saute de la phase 70 à ce qui suit. Les phases 71 à 73 — l'outbox
temps réel, la revérification Codex, le coupe-circuit de limitation — sont
décrites en détail dans `CHANGELOG.md`, entrée `[1.2.0]`. Elles n'ont pas été
recopiées ici : le CHANGELOG les porte mieux, et deux récits du même travail
divergent au premier correctif.

---

## Six règles tirées des journées du 31/10 au 03/11/2026

Ces journées ont produit peu de code neuf et beaucoup de leçons. Les voici
séparées de leur contexte, parce que c'est sous cette forme qu'elles
resserviront.

### 1. Une retouche qui ne change rien à l'écran dit que la cause est ailleurs

Deux fois en trois jours, un réglage a été modifié au lieu de **mesurer la
donnée qui entrait**.

**L'icône.** Remplacer un PNG de 480 par un PNG de 1024 n'a pas supprimé le
flou, parce que le fichier de 1024 était lui-même un agrandissement. La mesure
qui le prouve tient en trois lignes : réduire l'image de moitié, la ragrandir,
comparer. Une image portant du vrai détail perd beaucoup à ce jeu ; celle-ci
perdait 0,42 sur 255. Les pixels étaient vides d'information.

**Les blasons.** Passer le cadre de 0,72 à 0,94 du cercle n'a presque rien
changé, parce que les images elles-mêmes portaient 45 % de marge. Mesuré sur
les adresses réellement en production, pas sur un échantillon choisi : PSG
54 %, Beşiktaş 53 %, Monaco 85 %.

> **La règle.** Avant de régler un paramètre d'affichage, mesurer ce qui entre.
> Un cadre ne peut pas corriger une marge incluse dans le fichier.

### 2. Une note de diagnostic périmée coûte plus cher qu'une absence de note

`REPRISE.md` affirmait depuis deux semaines qu'Android échouait sur un import
vers `expo.core.ExpoModulesPackage`, « cause non expliquée ». Cette classe
n'apparaissait nulle part. Tant que la note existait, personne ne lisait le
message que Gradle écrivait en toutes lettres — et surtout, elle décourageait
de réessayer.

> **La règle.** Une note qui a cessé d'être vraie se corrige **avec ce qui l'a
> remplacée**, pas en la supprimant. Savoir qu'une piste a été fausse vaut
> mieux que de la voir disparaître — sinon quelqu'un la reprendra.

### 3. Un défaut Android peut survivre à onze builds iOS réussies

`expo-store-review` était en 58.0.2 dans un projet SDK 57. Sa publication
**Maven** — une notion exclusivement Android — n'avait pas le champ que le
greffon Gradle exigeait. iOS ne pouvait pas le voir.

> **La règle.** Quand une seule plateforme échoue, `expo install --check`
> avant toute théorie : un paquet à un SDK d'écart ne se voit nulle part
> ailleurs.

Et le corollaire de méthode : l'autolinking se rejoue **hors ligne**.

```
npx expo-modules-autolinking resolve -p android --json
```

Dix secondes, contre une heure d'essai sur les serveurs EAS. La sortie contient
exactement ce que Gradle lira, champ par champ.

### 4. Un bouton visible est un bouton qui marche — et ça se garde à trois verrous

Pour la connexion Google, le bouton ne s'affiche que si **le serveur annonce le
fournisseur**, **les identifiants sont dans la build**, et **ils ont la forme
d'un identifiant Google**.

Le troisième n'est pas de la prudence gratuite. **Expo sérialise une valeur
`null` de la configuration en `{}`**, qui est *vrai* en JavaScript. Un simple
test de vérité laisse passer un objet vide : le bouton s'affiche, la feuille
s'ouvre, et elle échoue. C'est le défaut qui avait déjà fait naître
`identifiantMarchand` dans `paiement.native.ts` ; la parade est la même —
vérifier la **forme**, jamais la seule présence.

### 5. Replier un état vaut mieux que le supprimer

En fusionnant « Payé » et « Acceptée » dans le parcours client, retirer
`ACCEPTED` de la liste des étapes aurait suffi — et `STEPS.indexOf('ACCEPTED')`
aurait rendu `-1`. Aucune étape cochée, et une barre de progression qui
**revient en arrière** au moment où le stand accepte. Invisible en relisant la
liste, spectaculaire à l'écran.

> **La règle.** Un état retiré d'une séquence doit être **replié** sur celui
> qui le remplace, par une table explicite. Une liste raccourcie ne dit rien
> de ce qu'il advient des valeurs qu'elle ne contient plus.

### 6. Un identifiant client OAuth n'est pas un secret

Les trois valeurs Google vivent dans `eas.json`, en clair et versionnées. Un
identifiant client est **embarqué dans le binaire** de l'app, donc lisible par
quiconque la télécharge. Le cacher n'aurait protégé personne, et aurait rendu
invisible la raison d'une panne.

Ce qui est secret chez Google, c'est le *client secret* du client web — et on
ne s'en sert pas : le serveur **vérifie** un jeton signé, il n'échange rien.

---

## Ce que les journées du 05 au 09/11/2026 ont laissé ici

Le détail est dans le CHANGELOG (1.6.0 et 1.6.1). Ici, seulement ce qui doit
guider la prochaine décision.

### 1. Une règle d'affichage qui peut changer vit sur le serveur

« À ne pas manquer » répartit les événements entre les lieux favoris
(`max(1, 4 − lieux qui ont un événement)`, tri par date, 6 au plus). Cette
règle est dans `common/helpers/a-ne-pas-manquer.ts`, derrière **une seule**
route, et non dans l'app. Dans l'app, la changer demanderait une version et
une revue Apple ; sur le serveur, un déploiement. Et une requête au lieu d'une
par favori, dans un stade où le réseau est saturé.

Deux choix assumés : **pas de remplissage** (deux lieux, l'un riche, l'autre
avec un seul match → trois lignes, pas quatre — compléter avec le plus fourni
recréerait le déséquilibre que la règle évite) et **tri par date, lieux
mélangés** (grouper ferait passer un match dans trois semaines avant celui de
samedi).

### 2. Une route littérale se déclare avant la route paramétrée

`@Get('a-venir')` après `@Get(':eventId')` serait capturée par la seconde, et
le `ParseUUIDPipe` répondrait 400. Le compilateur ne dit rien ; seule
l'exécution le montre.

### 3. Une donnée dont dépend un écran doit survivre au redémarrage

Les favoris vivaient dans un `useState` : invisibles tant que rien ne les
lisait. Le jour où « À ne pas manquer » en a dépendu, la section aurait été
vide à chaque lancement. Ils sont gardés **sur l'appareil** et pas sur le
serveur : parcourir les lieux ne demande pas de compte, et un favori qui
impose de s'inscrire n'est plus un raccourci. Le drapeau `favorisLus` existe
parce que l'effet d'écriture partirait avant la lecture et effacerait tout.

### 4. C'est le lieu qui choisit son parcours de commande

La fiche d'un événement lit `venue.flaixEnabled`. Sur un lieu Flaix, elle ne
propose aucun réglage Break Eat (créneaux, buvettes, produits, statistiques…) :
ils s'enregistraient sans qu'aucun client ne s'en serve jamais, et un club se
demandait ce qui ne marchait pas. Tant que le lieu n'est pas chargé, la fiche
reste complète : montrer trop un instant vaut mieux que masquer les réglages
d'un lieu Break Eat.

### 5. Un seul formulaire par jeu de champs

Le lien Flaix, l'adversaire, le blason et l'affiche se saisissent depuis la
liste (toute la saison) ou depuis la fiche (un match). C'est le **même**
composant, `LiensCommandeFlaix`, avec une prop `portee`. Deux formulaires pour
les mêmes champs finissent par valider différemment, et c'est toujours celui
qu'on teste le moins qui accepte l'erreur.

### 6. Ce que le serveur refuse remonte mot pour mot : il le refuse en français

« endAt must be after startAt » et « Cannot modify an event with status
ENDED » s'affichaient tels quels dans l'admin. Toute `BadRequestException` et
tout message de validation d'un DTO lu par une console s'écrivent en français,
pour la personne qui les lira. Le nettoyage d'un champ (`trim`) se fait dans le
DTO, avant la mesure de longueur, et se teste derrière le **vrai** pipe de
validation (`update-event.dto.spec.ts`) : appelé directement, le service ne le
voit pas.

### 7. Une fonction indisponible se grise, elle ne disparaît pas

Le bouton « Renommer » d'un match terminé reste visible, grisé, avec la raison
au survol. Un bouton qui disparaît laisse croire que la fonction n'existe pas,
et l'on vient demander qu'on l'ajoute.

### 8. Un document de reprise se relit en entier, pas seulement en tête

Le 09/11, `REPRISE.md` avait une note de tête de 34 000 caractères, une
section « Lire d'abord » datée du 06/09 (build 15, Google « en attente »), et
son tableau des sujets ouverts séparé de son titre par une section insérée le
26/10. Chaque mise à jour avait ajouté sans relire. Désormais : l'état courant
en tête, daté ; l'ancien déplacé en historique, jamais effacé ; et, à chaque
session, vérifier que les points « à faire » ne sont pas déjà faits.

---

## Ce que la soirée du 09/11/2026 a laissé ici

### 1. Une CI qu'on ne lit pas n'existe pas

Elle a été rouge du 06/11 au 09/11 pendant que les tests passaient sur le
poste. Personne ne l'a vu : on poussait, on lisait le résultat local, on
passait à la suite. Désormais, après chaque poussée, on lit les jobs GitHub
— l'API est publique : `GET /repos/Break-Eat-APP/breakeat-admin/commits/<sha>/check-runs`.

### 2. Une date de test se construit à l'heure locale

`new Date('2026-11-14T07:30:00Z')` vaut 08:30 à Paris et 07:30 sur la CI.
Un test qui vérifie l'heure AFFICHÉE au client construit sa date avec
`new Date(2026, 10, 14, 8, 30)` et se vérifie en `TZ=UTC`.

### 3. Traduire un message, c'est chercher qui l'attend

Un message d'erreur est un contrat : un test, un écran, un script peuvent le
lire. Avant de le changer : `grep` dans `src/` ET `test/integration/`, ces
derniers ne tournant que sur la CI (base réelle).

### 4. Une dépendance qu'un greffon ne déclare pas se déclare pour lui

`@bacons/apple-targets` utilise `@expo/plist` et `@expo/image-utils` sans
les déclarer. Il les trouvait par chance, tant que pnpm les remontait. On les
déclare dans `pnpm-workspace.yaml` (`packageExtensions`), et après toute
mise à jour Expo, `npx expo config --type prebuild` doit réussir : c'est lui
qui charge les greffons, et un greffon ignoré fait disparaître l'extension
Live Activity SANS erreur de build.

### 5. Une mise à jour de dépendances voyage seule

Sur une branche, avec sa propre build. La build 38 portait le nouveau Swift,
la 39 la mise à jour Expo : si l'une avait échoué, on aurait su laquelle.

### 6. Le poste n'est pas la référence

Le dossier OneDrive et le magasin pnpm local produisent des échecs que la CI
Linux ne connaît pas (`@react-navigation/native` « introuvable », `UNKNOWN:
stat`). Quand le poste et la CI divergent, c'est la CI qui fait foi.

### 7. Android : vérifier la clé d'importation AVANT la première build

Comparer le SHA-1 du keystore EAS à celui que la Play Console attend
(Intégrité de l'application → Signature). S'ils diffèrent, la build sera
refusée à l'envoi. Le certificat public s'extrait sans le mot de passe du
keystore (`keytool -exportcert -rfc`) ; les copies du keystore et de ses mots
de passe se suppriment aussitôt après.

### 8. Les événements en brouillon sont publics, et c'est une décision

Le calendrier de saison et « À ne pas manquer » montrent tout sauf
l'annulé : un match créé reste `DRAFT` par défaut, et les lieux Flaix ne
l'activent pas. Exclure `DRAFT` à un seul endroit ferait diverger les deux
écrans ; si on l'exclut, c'est partout à la fois.

---

## Ce que l'audit charge / lien Flaix du 09/11 a laissé ici

### 1. Un cache ne garde que ce qui est identique pour tous

La découverte est personnalisée (identité dans le lien Flaix, événements
privés, distance). On ne met donc en cache que la LECTURE BRUTE, et la
projection est refaite à chaque requête, sur une copie. Le test qui le tient
fait passer trois clients sur un cache chaud et vérifie que chacun reçoit son
identité.

### 2. Une foule ne déclenche qu'une lecture

Le gain n'est pas seulement la durée : les requêtes SIMULTANÉES attendent la
même lecture (`cache-court.ts`). Sans cela, mille requêtes arrivées dans la
même seconde partiraient toutes en base avant que la première n'ait rempli le
cache.

### 3. Un refus silencieux est pire qu'une autorisation annoncée

La page Flaix refusait tout ce qui sortait de Flaix. On ne savait pas quel
prestataire de paiement Flaix emploie : le jour où il redirige, le client
touche « Payer » et rien ne se passe. La règle accepte désormais le HTTPS et
AFFICHE l'adresse — la protection qui manquait était la barre d'adresse, pas
le refus.

### 4. Un décompte de requêtes vieillit avec chaque fonctionnalité

Le plafond par IP reposait sur « une requête à l'ouverture ». Trois
fonctionnalités plus tard (pastille, cloche, « À ne pas manquer »), c'était
trois ou quatre. Tout chiffre de capacité écrit en commentaire se relit
quand on ajoute un appel au lancement.

### 5. Délai sur les lectures, jamais sur les écritures

Couper une lecture lente coûte un « réessayer ». Couper une écriture coûte
une commande en double.

---

## Ce que les journées du 11 au 17/11/2026 ont laissé ici

Le détail est dans `CHANGELOG.md` (1.7.14 → 1.7.40), les décisions dans
`brain/DECISIONS/` (ADR-0009 à 0012), les comptes rendus dans `brain/taches/`.
Ce qui suit est ce qu'il faut retenir pour ne pas refaire les mêmes erreurs.

### 1. Un automatisme ne joue qu'à la naissance

Le rattachement d'office des points de retrait (ADR-0009) se fait quand
l'événement ou le point de retrait **naît**, jamais ensuite. Un automatisme
qui repasserait chaque minute défairait la désactivation manuelle d'un club,
et le club croirait que sa console ne marche pas. Règle : un geste humain
n'est jamais écrasé par une tâche planifiée.

### 2. Une bascule planifiée est conditionnelle

`updateMany({ where: { id, status: <attendu> } })`, puis on ne continue que si
`count > 0`. C'est ce qui rend l'ouverture automatique sûre à plusieurs
instances, et ce qui respecte un club qui a changé le statut entre la lecture
et l'écriture. Un `update` sur l'identifiant seul écraserait son choix.

### 3. Le « rien » doit voyager aussi

« Au plus vite » est l'absence de créneau. L'app n'envoyait le créneau au
serveur **que s'il existait** : le serveur, qui réutilise le panier ouvert,
gardait l'ancien (BUG-2026-021, trouvé à la relecture du 17/11). Quand un
état serveur persiste d'un passage à l'autre, l'absence de choix est un choix
qu'il faut transmettre (`null`), pas un appel qu'on saute.

### 4. Ce que l'écran cache, le serveur le refuse

La liste des créneaux du client a cessé de montrer les créneaux passés le
16/11 ; le serveur les acceptait encore le 17/11 (BUG-2026-020). Une liste
restée ouverte, une ancienne version de l'app ou un appel direct suffisent.
Même règle que les droits : masquer n'est pas protéger (`CLAUDE.md` § 2,
règle 5).

### 5. Le consentement est le seul contrôle qui ne dépend pas du club

Un club pouvait faire entrer chez lui n'importe quel compte existant, puis
en redéfinir le mot de passe (BUG-2026-017, SEV-1). Le contrôle de rôle était
juste — dans CE club ; la faille était entre deux clubs. D'où l'invitation à
accepter (ADR-0010) : un test croisé « le club A agit sur le club B » se fait
route par route, pas seulement rôle par rôle.

### 6. Une marge dans une rangée qui passe à la ligne

Sur iPhone, la marge posée sur un enfant d'une rangée `flexWrap` n'était pas
appliquée : la pastille touchait l'image (deux livraisons pour la décoller,
BUG-2026-029). L'écart se porte par le **conteneur** (`marginTop`, `gap`).

### 7. Un store juge aussi la version d'avant

Les « problèmes de règles » de Google Play (Billing 8, pages de 16 ko) et la
Sécurité des données venaient de la version publiée par l'éditeur précédent
(code 4). Avant d'envoyer une build : **contrôler l'`.aab`** (manifeste,
bibliothèques natives, dex) plutôt que supposer ; déclarer ce que le code
collecte **après l'avoir lu**, pas de mémoire.

### 8. Rien ne sort tant qu'on ne peut pas payer pour de vrai

La production encaisse en mode test pendant la vérification des stores :
publication manuelle des deux côtés (ADR-0012), Stripe en production avant
le clic.

---

## Les blocs livrés du 21 au 26/11/2026 (1.7.42 → 1.7.71)

Cette partie suit le format obligatoire de ce manuel, bloc par bloc. Elle
s'adresse à un développeur qui reprend le code : ce qui existe, pourquoi,
comment ça tourne, où regarder, comment le casser sans le vouloir et comment
le déboguer. Le détail livraison par livraison est dans `CHANGELOG.md`
(1.7.42 → 1.7.71). Les décisions sont dans `brain/DECISIONS/` (ADR-0013,
0015, 0018), les bugs dans `brain/BUGS_ET_INCIDENTS.md` (BUG-2026-049 à 058)
et les comptes rendus dans `brain/taches/` (21 au 26/11).

Les numéros de ligne sont ceux de `a3fe555`. Si un numéro a bougé, cherchez le
nom de la fonction.

### Vue d'ensemble : une commande Flaix, de bout en bout

```
 Client (app BreakEat)              Serveur BreakEat (Railway)                 Flaix
 ──────────────────────             ──────────────────────────                 ─────
 Page de commande Flaix  ─────────────────────────────────────────────────▶  commande + paiement
 (WebView, relais-flaix)
   │ à l'ouverture : liste des commandes du client (GET /flaix/mes-commandes) ◀── liste par e-mail
   │ après paiement : relit la liste → nouvelle commande repérée
   ├─ POST /flaix/commandes/:jeton/suivi ──▶ SuiviCommandeFlaix (en base)
   ├─ démarre la Live Activity (iOS, app à l'écran)
   └─ POST /flaix/live-activities ─────────▶ LiveActivityFlaix (jeton APNs)
                                            │ toutes les 15 s : /orders/<jeton>/status ──▶ état
                                            ├─ état changé → mise à jour APNs de la Live Activity
                                            ├─ « ready » → push Expo « Ta commande est prête » (son)
                                            ├─ « delivered » → fin d'activité, remiseLe
                                            └─ +10 min → push « Note ta commande »
 « Mes commandes », flamme  ◀── GET /flaix/mes-suivis (lu dans NOTRE base, zéro appel Flaix)
```

Trois règles tiennent tout l'ensemble :
- **Flaix est la source de vérité** de l'état. BreakEat lit, ne décide jamais
  (CLAUDE.md § 2, règle 4).
- **Ce qui compte est en base**, pas en mémoire. Un redémarrage du serveur ne
  perd aucun suivi (ADR-0015, réécrit le 24/11).
- **Pas de webhook** (décision de Rémi du 24/11) : on interroge, à un rythme
  borné.

---

### [2026-11-21] Favoris au serveur, campagnes vers ceux qui suivent le lieu (1.7.42 → 1.7.43)

**Ce qui a été construit.** La table `venue_favorites` et la route
`PUT /api/v1/favorite-venues`. Le ciblage des campagnes devient « a commandé
OU suit le lieu ».

**Pourquoi.** Les commandes Flaix ne créent pas d'`Order` BreakEat. Une
campagne d'un lieu Flaix visait donc zéro appareil (BUG-2026-011, ADR-0013).

**Comment ça marche.** L'app envoie la liste entière de ses favoris à chaque
enregistrement et à chaque connexion. Le serveur remplace la liste, écarte
les lieux inconnus et en garde 200 au plus. L'utilisateur vient toujours du
jeton, jamais de la requête.

**Références de code.**
- `backend/src/modules/favorites/favorites.service.ts` : le remplacement de la
  liste.
- `backend/src/modules/notifications/scheduled-push.service.ts`
  (`destinataires`) : le ciblage.

**Tests.** `favorites.service.spec.ts` et
`test/integration/favoris-campagne.int-spec.ts`. Compte rendu complet :
`brain/taches/2026-11-21-favoris-serveur-campagnes.md`.

---

### [2026-11-21 → 23] Les commandes Flaix dans « Mes commandes » (1.7.44 → 1.7.50)

**Ce qui a été construit.** L'écran « Mes commandes » montre aussi les
commandes passées chez Flaix, avec le même ticket que les commandes BreakEat.

**Pourquoi.** Dans un lieu piloté par Flaix, le client paie chez Flaix. Sans
ce bloc, l'app ne savait rien de ses commandes (ADR-0015).

**Comment ça marche.**
1. `GET /flaix/mes-commandes` (client connecté) demande à Flaix les commandes
   de l'e-mail du compte (`FLAIX_COMMANDES_URL`, clé `FLAIX_COMMANDES_API_KEY`).
2. Chaque commande brute est convertie en `CommandeFlaix` : numéro, point de
   retrait, `passeeLe`, état, phrase d'état au tutoiement et jeton.
3. Pour une commande en cours, l'état est complété par le suivi
   `/api/public/orders/<jeton>/status`. On garde l'étape **la plus avancée**
   (`rangEtat`). Une fin (récupérée, annulée) l'emporte toujours.
4. La réponse est complétée par l'image du lieu BreakEat et le logo du club
   (`avecImagesDuLieu`). On les retrouve par l'événement importé, sinon par le
   nom court du lieu.
5. L'app dessine `TicketFlaix` : mêmes styles que le ticket BreakEat, état
   traduit par `uiFlaix`.

**Références de code.**
- `backend/src/modules/flaix/commandes-client-flaix.service.ts:251`
  (`pourEmail`) : l'appel à Flaix, éteint sans les variables.
- `…:301` (`convertir`) : la forme d'une commande. Un champ inattendu est
  ignoré, jamais une erreur.
- `…:196` (`phraseEtat`), `…:223` (`rangEtat`) : la phrase client et l'ordre
  des étapes (`queued` < `assigned`/`preparing` < `ready` < `delivered`).
- `…:360` (`lireEtat`) : le suivi par jeton.
- `backend/src/modules/flaix/flaix.controller.ts:50` : la route.
- `apps/mobile/src/screens/order-history.screen.tsx:962` (`uiFlaix`) et
  `TicketFlaix` : l'affichage.

**Flux de données.** E-mail du compte → Flaix → conversion → app. **Rien en
base** pour la liste : elle est relue à chaque ouverture de l'écran.

**Risques et règles.**
- **Ne jamais interroger la liste en boucle** : le contrat Flaix l'interdit.
  Le direct passe par `/flaix/mes-suivis`, voir le bloc suivant.
- Le jeton est un **droit d'accès** : jamais dans un journal, jamais renvoyé à
  un autre client.
- Le vocabulaire de Flaix n'est pas tout documenté. `assigned` = « en
  préparation » a été découvert en vrai le 25/11. Un état inconnu est
  journalisé une fois (« État de suivi Flaix inconnu »).
- « remise » (mot de l'opératrice) se lit « Récupérée » pour le client.

**Débogage.**
- Liste vide : vérifier les deux variables dans Railway, puis l'e-mail du
  compte (un compte Apple masqué n'a pas le même e-mail chez Flaix).
- Étape figée : chercher le numéro de commande dans le journal Railway.

---

### [2026-11-24 → 26] Suivi durable, « prête » et Live Activity des commandes Flaix (1.7.53, 1.7.56, 1.7.60 → 1.7.62, 1.7.65)

**Ce qui a été construit.**
- Le suivi des commandes Flaix **en base** (`SuiviCommandeFlaix`).
- La notification « Ta commande est prête ».
- La Live Activity iOS d'une commande Flaix (`LiveActivityFlaix`).
- L'état en direct pour l'app (`/flaix/mes-suivis`).
- La détection, par l'app, de la commande qui vient d'être payée.

**Pourquoi.** Avant le 24/11, la surveillance vivait en mémoire. Un
redémarrage l'effaçait, et le serveur n'apprenait une commande qu'en lisant
« Mes commandes ». Le client qui rangeait son téléphone après avoir payé ne
recevait rien.

**Comment ça marche, côté app.**
1. La page de commande Flaix (`relais-flaix.native.tsx`) note les commandes
   du client à l'ouverture.
2. Quand une page se pose, quand on la quitte et au retour dans l'app, elle
   relit la liste. `nouvellesCommandes` en extrait toute commande en cours
   apparue depuis : c'est la sienne. C'est nécessaire parce qu'après le
   paiement, Flaix reste sur l'adresse du match (`/o/<match>`) : **il n'y a pas
   de jeton dans l'adresse** (BUG-2026-054).
3. Pour chaque nouvelle commande, `suivreCommandeFlaixDansLApp` :
   - demande au serveur de la suivre ;
   - démarre la Live Activity `flaix-<jeton>`, seulement si l'app est à
     l'écran (exigence d'iOS) ;
   - envoie son jeton APNs.
4. Une commande n'est retenue comme suivie (`suivies`) qu'une fois l'activité
   réellement démarrée, ou si l'appareil n'a pas de Live Activity. Un échec se
   retente à la détection suivante. `enCours` empêche deux démarrages
   simultanés.
5. La page Flaix peut aussi envoyer elle-même `flaix_commande` (avec le jeton)
   ou `flaix_fermer` par `postMessage`. `window.close()` est remplacé, avant
   le chargement, par `flaix_fermer`, qui ouvre « Mes commandes »
   (`INTERCEPTION_FERMETURE`).

**Comment ça marche, côté serveur.**
1. `POST /flaix/commandes/:jeton/suivi` n'accepte qu'une commande **présente
   dans la liste du client**. Le serveur crée le suivi, et ignore une commande
   déjà suivie.
2. `tourner()` passe toutes les 15 s, 300 suivis au plus par tour, par paquets
   de 10.
3. Chaque suivi est **réservé** avant traitement par une mise à jour
   conditionnelle (`reserverPuisVerifier`). Deux instances du serveur ne
   traitent donc jamais la même commande.
4. `verifier` lit l'état chez Flaix :
   - le rythme est de 15 s jusqu'à « prête », puis 60 s jusqu'à la remise ;
   - après 12 h, le suivi est abandonné ;
   - « prête » est annoncée **une fois** : push Expo avec son, 3 essais
     au plus ; un résultat `sent: 0` compte comme un échec ;
   - à la remise, `remiseLe` est posé et les activités sont fermées.
5. `rattraperActivites` repousse l'état à chaque Live Activity dont
   `etatEnvoye` diffère de l'état courant. Cela couvre deux cas : la reprise
   après une erreur APNs, et une activité enregistrée après un changement
   d'état. Ce rattrapage s'arrête une heure après la fin.
6. `GET /flaix/mes-suivis` rend l'état de ces suivis, lu dans **notre** base,
   dans le vocabulaire d'une commande BreakEat. Aucun appel à Flaix.

**Références de code.**
- `backend/src/modules/flaix/surveillance-commandes-flaix.service.ts` :
  - `:50-76` : tous les rythmes et toutes les limites, en constantes nommées ;
  - `:142` (`suivreDepuisLApp`), `:109` (`surveiller`) : l'entrée d'un suivi ;
  - `:172` (`mesSuivis`) : l'état pour l'app ;
  - `:295` (`enregistrerActivite`) : le jeton APNs d'une activité ;
  - `:327` (`tourner`), `:354` (`reserverPuisVerifier`), `:363` (`verifier`) :
    la boucle ;
  - `:438` (`rattraperActivites`) : la reprise des Live Activities ;
  - `:498` (`annoncer`) : le push « prête », avec la catégorie Android pour les
    appareils qui l'ont.
- `backend/src/modules/flaix/etat-widget-flaix.ts:32` (`statutWidget`) :
  - traduit l'état Flaix en état du widget (CREATED, PREPARING, READY,
    COLLECTED, CANCELLED) ;
  - `assigned`, `processing` et `started` donnent PREPARING.
- `backend/src/modules/flaix/flaix.controller.ts` :
  - `:100` `mes-suivis` ;
  - `:113` `commandes/:jeton/suivi` ;
  - `:137` `live-activities` (renvoie `{ ok: true }`, jamais un 204 vide).
- `apps/mobile/src/components/relais-flaix.native.tsx:94-137` : `suivies`,
  `enCours`, les messages et la détection.
- `apps/mobile/src/lib/suivi-commande-flaix.ts` : fonctions pures et testées :
  - `jetonDeLAdresse`, `jetonDuMessage`, `estMessageFermer` ;
  - `nouvellesCommandes:89`, avec une marge de 2 min sur l'heure.
- `apps/mobile/src/lib/live-activity-tracking.ts:167`
  (`suivreCommandeFlaixDansLApp`) : rend une `IssueSuivi` (`suivie`,
  `sans_activite`, `a_retenter`).
- Widget natif : `apps/mobile/targets/live-activity/BreakEatLiveActivity.swift`.
  Il est commun aux commandes BreakEat et Flaix. Une commande Flaix n'a pas
  « Je suis arrivé » (`:463`, `:632` : `hasPrefix("flaix-")`).

**Données.**
- `suivis_commandes_flaix` (clé = le jeton) ;
- `live_activities_flaix` (un jeton APNs par activité, `etat_envoye`) ;
- migrations `20261124b_suivi_commandes_flaix` et
  `20261126b_etat_envoye_live_activity_flaix`.

La table des Live Activities BreakEat n'est **pas** touchée : c'est une table à
part, pour ne rien casser du parcours BreakEat.

**Dépendances.**
- `ApnsService` (exporté par `LiveActivityModule`) ;
- `ExpoPushService` ;
- `PushTokensService` ;
- `CommandesClientFlaixService` (lecture chez Flaix).

**Tests.**
- `backend/test/integration/suivi-commandes-flaix.int-spec.ts`, sur une base
  réelle : reprise APNs, enregistrement tardif, deux instances, état en direct
  cloisonné par client ;
- `apps/mobile/src/lib/__tests__/suivi-commande-flaix.test.ts`,
  `signal-commande-flaix.test.ts`.

Vérifié en vrai le 25/11 sur la commande n° 1006 au Mans : reçue → en
préparation → prête → récupérée.

**Risques et règles.**
- Ne **jamais** remettre le suivi en mémoire.
- Ne pas raccourcir les rythmes. Flaix a validé 15 s ; plus vite, on le
  surchargerait.
- Une Live Activity ne démarre que l'app à l'écran : en arrière-plan, seule la
  surveillance serveur part. C'est voulu.
- Le widget Swift ne change **qu'avec une build**. Une mise à jour à distance
  n'y touche pas.

**Débogage.** Journal Railway, en cherchant le numéro de commande. Chaque
étape y est écrite (numéro seulement, jamais le jeton) :
- « Flaix suivie » ;
- « demandée par l'app » ;
- `queued → assigned` ;
- « Live Activity enregistrée / poussée ».

Pas de « Flaix suivie » = l'app n'a pas repéré la commande. Regarder alors la
détection dans `relais-flaix`.

---

### [2026-11-24 → 25] Le flux des matchs Flaix : import, réglage par lieu, ouverture par match (1.7.54, 1.7.57, 1.7.58)

**Ce qui a été construit.**
- Les matchs d'un lieu piloté par Flaix arrivent tout seuls dans BreakEat,
  toutes les 10 minutes, depuis
  `https://flaix.bo.synertic.net/api/public/lieux/<nom-court>/evenements`.
- Dans l'admin, le bloc « Calendrier Flaix » d'« Événements & configuration »
  permet de coller le lien, de **voir** ce qui serait importé, puis d'activer
  lieu par lieu.
- L'heure d'ouverture de la commande vient de Flaix, match par match.

**Pourquoi.** Chaque match était saisi deux fois, avec son lien collé à la
main. Décision de Rémi : ADR-0018 et CLAUDE.md § 4 (« 08:30, on s'adapte à
lui »).

**Comment ça marche.**
1. `tourner()` (`@Interval`, 10 min) importe chaque lieu dont `flaixFluxActif`
   est vrai.
2. `lire()` respecte l'ETag de Flaix : sans changement, rien n'est relu.
   Depuis la 1.7.177, `synchroniserLieu` oublie l'ETag après TOUT échec (sinon
   une réponse lue mais jamais importée passerait pour « inchangée ») et note
   la fraîcheur APRÈS l'écriture, pas après la lecture (BUG-2026-098).
3. `lireFluxMatchs` valide le JSON. Un événement mal formé est écarté, sans
   faire tomber le flux.
4. `deciderImport` compare chaque événement du flux à ceux du lieu et décide :
   - **créer**, avec les points de retrait du club ;
   - **adopter** un événement saisi à la main au même moment : il est relié,
     pas doublé ;
   - **modifier** : nom, heures, lien, adversaire, affiche, ouverture ;
   - **annuler** ;
   - **ignorer**.
5. Le lien de commande garde ses étiquettes d'identité
   (`ETIQUETTES_IDENTITE`, `lienAvecEtiquettes`).
6. `Event.ordersOpenAt` (`commande.ouvreLe` de Flaix) l'emporte dans
   `heureDOuverture`. Nulle, c'est l'heure du lieu (`Venue.ordersOpenAt`) qui
   reprend.
7. `apercu()` rend ce qui se passerait, **sans rien écrire** (Nouveau, Déjà
   présent, sera relié, Sera mis à jour, À jour, Ignoré).
8. Côté serveur, `events.service.ts` refuse de modifier le nom, les horaires
   ou le lien d'un événement importé (`GERE_DANS_FLAIX`), avec la raison.

**Références de code.**
- `backend/src/modules/flaix/flux-matchs-flaix.ts` :
  - `:92` (`lireFluxMatchs`) ;
  - `:203` (`deciderImport`, fonction pure) ;
  - `:306` (`nomCourtDuLieu`, qui accepte le lien collé, l'adresse du flux ou
    le nom court, chez Flaix en https seulement) ;
  - `:322` (`actionApercu`).
- `backend/src/modules/flaix/import-matchs-flaix.service.ts` :
  - `:94` (`tourner`), `:107` (`importerTout`), `:183` (`importerLieu`) ;
  - `:254` (`apercu`), `:299` (`regler`) ;
  - `:227` (`lieuDuClub`) : le cloisonnement entre clubs.
- `backend/src/modules/flaix/flux-matchs-flaix.controller.ts:16` :
  - `GET`/`PUT /organizations/:orgId/venues/:venueId/flux-flaix` ;
  - `POST …/apercu` ;
  - rôle de gestion du club exigé.
- `backend/src/common/helpers/fenetre-commande.ts:199` (`heureDOuverture`) :
  l'heure de l'événement l'emporte.
- `backend/src/modules/events/events.service.ts:71` : `GERE_DANS_FLAIX`.
- `apps/admin/src/components/calendrier-flaix.tsx:34` : le bloc de l'admin.
- App : `apps/mobile/src/screens/saison.screen.tsx` et
  `lib/ouverture-lieu.ts` affichent « La commande ouvre demain à 08:30 ».

**Données.** Migrations :
- `events.flaix_event_id`, unique par lieu : `20261124_evenement_flaix` ;
- `events.orders_open_at` : `20261125_ouverture_par_evenement` ;
- `venues.flaix_flux_actif` : `20261125b_flux_flaix_par_lieu`.

**Mise en service.**
- `FLAIX_FLUX_IMPORT` est un **interrupteur général de secours** :
  - vide : chaque lieu suit son réglage ;
  - `journal` : rien n'est écrit, les journaux disent ce qui serait fait ;
  - `arret` : tout est coupé.
- Noms courts des lieux connus au 26/11 : voir `REPRISE.md`.

**Tests.**
- `flux-matchs-flaix.spec.ts` : 22 règles, dont le lien collé ;
- `test/integration/import-matchs-flaix.int-spec.ts` : aperçu sans écriture,
  activation, cloisonnement, verrou.

**Risques et règles.**
- Ne jamais afficher les créneaux de retrait de Flaix : ils changent sans
  qu'on l'apprenne.
- Le verrou est **côté serveur**. Masquer un champ dans l'admin ne suffirait
  pas (CLAUDE.md § 2, règle 5).
- Un événement saisi à la main est adopté, jamais doublé. Ne pas retirer
  l'étape « adopter ».

**Débogage.**
- Journal Railway : chercher le nom court du lieu (« créé », « mis à jour »,
  « adopté »).
- L'aperçu de l'admin dit ce que l'import ferait, sans rien toucher.

---

### [2026-11-26] « Note ta commande » pour une commande Flaix (1.7.64)

**Ce qui a été construit.**
- La note d'une commande Flaix : 1 à 5 étoiles et un commentaire.
- La relance « Note ta commande » 10 min après la remise.

**Comment ça marche.**
- `relancerNotes()` tourne à chaque tour de la surveillance. Il envoie un
  push 10 min après `remiseLe` :
  - une seule fois (`relanceNoteLe`) ;
  - jamais pour une commande déjà notée ;
  - plus au-delà de 24 h.
- `POST /flaix/commandes/:jeton/note` (`noter`) n'accepte que **sa**
  commande, récupérée, et une seule fois.
- `/flaix/mes-suivis` dit si la commande est encore notable (48 h après la
  remise).
- Côté app, toucher la notification ouvre « Mes commandes » et la feuille de
  note (`demanderNote`, `jetonANoter` dans `store/suivi.store.ts`).

**Références de code.**
- `surveillance-commandes-flaix.service.ts:207` (`noter`) ;
- `…:245` (`relancerNotes`) ;
- `flaix.controller.ts:126` ;
- `apps/mobile/src/components/noter-commande.tsx` (prop `envoyer`) ;
- `App.expo.tsx:230` (`noter_commande`).

**Données.** `notes_commandes_flaix`, migration
`20261126_note_commandes_flaix`. Le lieu et l'événement Flaix y sont figés,
pour que le club lise ses notes.

**Reste à faire.** Les statistiques du club pour les notes Flaix ne sont pas
encore construites.

---

### [2026-11-25 → 26] La flamme suit la dernière commande passée (1.7.62 → 1.7.63)

**Ce qui a été construit.** Le contour de la flamme (onglet du bas) s'allume
aussi pour une commande Flaix. Il suit la **dernière commande passée**, pas la
plus avancée.

**Pourquoi.** Règle de Rémi du 26/11 : « si je recommande, le contour doit se
remettre à zéro et repartir ». Une ancienne commande restée « prête » gardait
le contour vert par-dessus une nouvelle commande « reçue ».

**Règle métier changée.** Avec deux commandes en cours, la plus ancienne prête
ne colore plus la flamme. Sa notification et sa Live Activity préviennent
toujours.

**Références de code.**
- `apps/mobile/src/lib/suivi-commande.ts:87` (`etatPastille`) :
  - jaune `JAUNE` `:32` pour reçue ou en préparation, vert pour prête ;
  - « récupérée » reste une minute (`DUREE_FIN_MS` `:43`).
- `apps/mobile/src/lib/use-etat-pastille.ts:51` : relit
  `/flaix/mes-suivis` toutes les 10 s pendant une commande en cours.

---

### [2026-11-26] Notifications : enregistrement, état affiché, reprise, catégorie Android (1.7.65, 1.7.67, 1.7.69, 1.7.70)

**Ce qui a été construit.** Quatre corrections sur le même parcours.

1. **Aucun téléphone ne s'enregistrait** (BUG-2026-056, SEV-1).
   `Constants.isDevice` n'existe plus au SDK 57 : l'app se croyait sur un
   simulateur partout. `lib/vrai-telephone.ts:20` (`estUnVraiTelephone`) ne
   refuse plus que lorsqu'on **sait** être sur un simulateur
   (`isDevice === false`). Un vrai simulateur échoue de lui-même, sans bruit.
2. **L'état affiché dit la vérité** (1.7.67) :
   - `enregistrerPush()` (`push-notifications.ts:61`) rend un booléen ;
   - le profil n'affiche « activées » que si le téléphone est inscrit, sinon
     « non relié — Réessayer » ;
   - le badge relit le compte du serveur au lieu d'ajouter 1 ;
   - la cloche n'est marquée lue qu'après un chargement réussi ;
   - une campagne (`type: 'campagne'`) ouvre la cloche.
3. **Une panne Expo silencieuse est reprise** (BUG-2026-057).
   `ExpoPushService.send` **ne lève jamais** : une panne revient en `sent: 0`.
   Dans `live-activity.service.ts:595`, si des appareils existent et
   qu'aucun n'est atteint, l'annonce « prête » n'est pas marquée faite. Le
   rattrapage de chaque minute la reprend, 5 essais au plus.
4. **Catégorie Android « Commandes »** (1.7.70) :
   - `lib/canal-commandes.ts:22` (`creerCanalCommandes`) crée la catégorie
     `commandes` en importance haute : son, vibration, bannière, visible écran
     verrouillé ;
   - l'app le déclare à l'enregistrement du jeton (`canalCommandes: true`) ;
   - `push-tokens.service.ts:85` (`canauxCommandes`) rend les jetons qui
     l'ont ;
   - les envois **de commande** posent `channelId: CANAL_COMMANDES`
     (`expo-push.service.ts:32`) **pour ces jetons seulement** : « prête »
     BreakEat et Flaix, « Note ta commande », produit manquant.

**Pourquoi ce « seulement ».** Un `channelId` inconnu du téléphone fait
**disparaître** la notification sur Android. Une ancienne app qui se
réenregistre sans le champ n'efface pas la déclaration (`register` ne touche
`canalCommandes` que s'il est fourni).

**Données.** `push_tokens.canal_commandes` (booléen, faux par défaut),
migration `20261126c_canal_commandes`.

**Tests.**
- Serveur : `push-tokens.service.spec.ts`, `live-activity.service.spec.ts`
  (cas `sent: 0`) ;
- App : `vrai-telephone.test.ts`, `permission-notifs.test.ts`,
  `canal-commandes.test.ts`.

**Risques et règles.**
- Ne jamais poser un `channelId` sans savoir que le téléphone l'a.
- Ne jamais considérer un `send()` réussi sans lire `sent`.
- Le son réel dépend du téléphone (silencieux, Concentration, réglages de la
  catégorie) : seul un essai sur appareil le prouve.

**Débogage.**
- Page Notifications du profil : « non relié » = pas de jeton au serveur.
- Journal Railway : `envoyé à N appareil(s)`.
- Côté Android : Réglages → Applications → BreakEat → Notifications → la
  catégorie « Commandes » doit exister.

---

### [2026-11-24 → 26] iOS 27, builds 1.1.4 et 1.1.5, widget revu (1.7.52, 1.7.66, 1.7.68)

**Ce qui a été construit.**
- **Build 1.1.4** (iOS) : la 1.1.3, compilée avec le SDK iOS 27, était tuée au
  lancement par iOS 27 (BUG-2026-049, journal `.ips` :
  `UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`). Correctif :
  `enableSceneSupport: true` dans `expo-build-properties`
  (`apps/mobile/app.config.js:225`). **Ne jamais le retirer.**
- **Build 1.1.5** (iOS 49, Android code 9) : le widget revu :
  - nouveau logo qui remplit son disque (`IconeEtat`, `echelleLogo`) ;
  - numéro et « récupérée » en vert ;
  - **étape** à droite de la Dynamic Island (`etapeCourte`, `:37`) ;
  - pas de « Je suis arrivé » pour Flaix.

**Mises à jour à distance sur plusieurs versions.**
- `runtimeVersion` = version de l'app (ADR-0005). Une mise à jour ne
  s'installe que sur la version visée.
- Tant que des téléphones restent sur une build plus ancienne, on publie
  **trois fois** :
  - par défaut (1.1.5) ;
  - `ios` avec `VERSION_VISEE=1.1.4` ;
  - `android` avec `VERSION_VISEE=1.1.3`.
- `app.config.js:81` lit `VERSION_VISEE`. Le workflow refuse « all » avec une
  version visée.
- Procédure détaillée : `brain/DEPLOIEMENT.md`.

**Risques et règles.**
- Tout changement natif (widget, permission, module, configuration Expo) :
  monter `version` **avant** la build (CLAUDE.md § 6).
- **15 builds EAS par mois** (forfait de Rémi) : aucune build sans son accord
  explicite.
- Grouper les changements natifs. Exemple en attente : « Reçue » en jaune dans
  le widget.

---

### [2026-11-24] Android : la feuille des coordonnées et la boucle (1.7.55)

**Deux causes.**
1. La feuille passait sous la barre de navigation et sous le clavier
   (BUG-2026-050). Correctif dans `components/feuille-clavier.tsx` :
   - marge du bas ;
   - `KeyboardAvoidingView` en `padding` sur les deux plateformes.
2. **La vraie panne** (BUG-2026-051) : une boucle.
   - Un compte Google ou Apple n'a pas de téléphone. Au retour de la feuille,
     l'écran Saison revérifiait le profil et rouvrait la feuille.
   - Correctif dans `saison.screen.tsx:233` : `apresDemande` ouvre la
     commande au retour, et `demandePosee` (`:100`) ne propose la feuille
     qu'une fois par visite.

**Règle.** Une demande facultative ne doit jamais bloquer le parcours qu'elle
précède.

---

### [2026-11-25] Un match terminé n'est plus « ouvert » (1.7.59)

`public-venues.controller.ts:381` : l'événement actif d'un lieu doit aussi
être **non terminé**, sauf le contenant d'un lieu permanent (BUG-2026-053,
Spartiates).

Les tests du contrôleur avaient des dates figées en juin et reposaient sur ce
défaut. Ils sont passés en dates **relatives à l'horloge**. Voir
`brain/TESTING_STRATEGY.md`.

---

### [2026-11-26] « Mes commandes » dans l'ordre (1.7.71)

`apps/mobile/src/lib/ordre-commandes.ts:12` (`plusRecentesDabord`) trie
ensemble les commandes BreakEat (`createdAt`) et Flaix (`passeeLe`), la plus
récente en tête :
- tri stable ;
- une date illisible passe en dernier ;
- la liste reçue n'est pas modifiée.

Employé dans `order-history.screen.tsx` pour « En cours » et « Terminées ».
Cause du bug (BUG-2026-058) : les deux listes étaient mises bout à bout.

---

### [2026-11-27] Une commande Flaix s'ouvre dans BreakEat (1.7.73)

**Ce qui a été construit.** L'écran `SuiviFlaix`. C'est le même écran que le
suivi d'une commande BreakEat :
- le numéro, l'état et les étapes ;
- le point de retrait, les lignes et le total ;
- « Signaler un problème », « Voir le reçu » (chez Flaix), « Noter ma
  commande ».

**Pourquoi.** Toucher le ticket ouvrait la page de suivi de Flaix, hors de
BreakEat, et sans le signalement que le client connaît (demande de Rémi,
26/11).

**Comment ça marche.**
1. Le ticket passe la `CommandeFlaix` déjà lue par « Mes commandes »
   (paramètre de navigation, JSON simple).
2. L'écran relit `/flaix/mes-suivis` toutes les 10 s tant que la commande
   n'est pas terminée, et au retour au premier plan.
3. Il publie la réponse dans `useSuiviStore`, que la flamme et « Mes
   commandes » lisent aussi.
4. `avecEtatEnDirect` pose l'état tenu par notre serveur sur la commande.
   `statutCommandeFlaix` en fait une étape BreakEat.

**Références de code.**
- `apps/mobile/src/screens/suivi-flaix.screen.tsx` : l'écran.
- `apps/mobile/src/lib/etat-commande-flaix.ts` : `statutCommandeFlaix`,
  `avecEtatEnDirect`. C'est la table unique des mots de Flaix ; le ticket
  (`uiFlaix`) l'emploie aussi.
- `apps/mobile/src/screens/order-tracking.screen.tsx` : `STATUS_MAP`,
  `STEPS`, `retourEnArriere` et `stylesSuivi` sont exportés. **Modifier un
  style change les deux écrans**, c'est voulu.
- `order-history.screen.tsx` (`TicketFlaix`, prop `onOuvrir`) ;
  `App.expo.tsx` (route `SuiviFlaix`).

**Risques et règles.**
- Le jeton Flaix **ne va jamais** dans l'e-mail de signalement : c'est un
  droit d'accès.
- Pas d'appel chez Flaix depuis cet écran : le contrat interdit de lire la
  liste en boucle.
- Un mot de Flaix inconnu, pour une commande en cours, s'affiche « Payé ». Le
  serveur le journalise.

**Débogage.** Si l'étape reste figée, regarder `/flaix/mes-suivis` : la
commande est-elle suivie ? Chercher « Flaix suivie » et son numéro dans le
journal Railway.

---

### [2026-11-27] Les notes Flaix dans « Avis » (1.7.77)

`StatsService.getOrgRatings` (`backend/src/modules/stats/stats.service.ts`)
fusionne deux sources :
- `OrderRating` : les commandes BreakEat ;
- `NoteCommandeFlaix` : les commandes Flaix. C'est la méthode privée
  `notesFlaixDuClub` qui les lit.

Le rattachement d'une note Flaix à un club suit la même règle que l'image du
lieu sur le ticket (`flaix.controller.ts`, `avecImagesDuLieu`) :
1. le match importé (`Event.flaixEventId`) ;
2. sinon le lieu (`Venue.flaixVenueId`), sauf si le match de la note est
   connu chez un autre club.

Le jeton n'est jamais renvoyé (l'identifiant de la ligne est une empreinte
SHA-256 tronquée).

Test : `test/integration/avis-flaix.int-spec.ts`.

**Risque** : si `flaixVenueId` d'un lieu ne correspond pas à l'identifiant de
lieu que Flaix met dans ses commandes, seules les notes rattachées par le
match remontent.

---

### Ce que ces journées ont appris

1. **Une liste mêlée se trie après le mélange.** Deux listes triées mises bout
   à bout ne font pas une liste triée (BUG-2026-058).
2. **Un envoi qui ne lève jamais doit être lu.** `send()` rend un bilan : un
   `sent: 0` est un échec (BUG-2026-057).
3. **Une API qui disparaît ne prévient pas.** `Constants.isDevice` est devenu
   `undefined`, donc « faux ». Pour un test de sécurité, distinguer « je sais
   que non » de « je ne sais pas » (BUG-2026-056).
4. **Un identifiant que le téléphone ignore fait perdre le message.** Un
   `channelId` Android ne se pose que pour un appareil qui l'a déclaré.
5. **Ce qui doit survivre va en base.** La surveillance Flaix en mémoire
   perdait tout au redémarrage (ADR-0015).
6. **Une date figée dans un test finit par mentir.** Toujours relatif à
   l'horloge (BUG-2026-052, BUG-2026-053).
7. **Le vocabulaire d'un tiers se découvre en vrai.** `assigned` n'était
   nulle part. Journaliser un état inconnu une fois, et le traiter comme
   l'étape la plus proche.
8. **Le natif ne voyage pas à distance.** Widget, permissions, scenes iOS :
   une build, une version montée, et la limite de 15 builds par mois.

---

## Les blocs livrés du 27 au 29/11/2026 (1.7.72 → 1.7.85)

Même format que la partie précédente. Les numéros de ligne sont ceux de
`71e18d8` : si l'un a bougé, cherchez le nom de la fonction.

Le fil de ces trois jours, c'est **aller plus vite**. Tout se saisit en une fois
(club, événement), tout ce que Flaix sait arrive tout seul (horaires,
fermeture, liens), et la console dit la vérité sur l'état réel d'un match.

---

### [2026-11-27] Une commande Flaix s'ouvre dans BreakEat (1.7.73)

Bloc déjà décrit plus haut (« Une commande Flaix s'ouvre dans BreakEat ») :
- écran `apps/mobile/src/screens/suivi-flaix.screen.tsx` ;
- table des mots Flaix dans `lib/etat-commande-flaix.ts`.

---

### [2026-11-27] La console dit l'état réel d'un match Flaix (1.7.74)

**Ce qui a été construit.** Sur la fiche d'un match Flaix, dans la liste et
dans le tableau de bord de la console :
- l'état réel du match : « Ouvert à la commande », « Bientôt ouvert »,
  « Terminé », « Suspendu », « Annulé », « Lien Flaix manquant », « Click &
  Collect indisponible » ou « Fermé dans Flaix » ;
- les statuts en français partout.

**Pourquoi.** Un match importé de Flaix reste « DRAFT » toute sa vie, et c'est
normal : pour un lieu Flaix, la commande ouvre à l'heure quel que soit le
statut (ADR-0009). Rémi lisait « DRAFT » sur un match ouvert.

**Références de code.**
- `apps/admin/src/lib/statut-evenement.ts` :
  - `etatCommandeFlaix` : les mêmes règles que le serveur ;
  - `ouvertureDeLaCommande` : l'heure Flaix, sinon celle du lieu ;
  - `libelleStatut` : les statuts en français.
- Ses tests : `statut-evenement.spec.ts`.

**Risque.** Ce fichier recopie les règles de
`backend/src/common/helpers/fenetre-commande.ts` : **une règle changée là se
change ici**. L'heure du lieu y est lue à l'heure du navigateur (les clubs sont
en France).

---

### [2026-11-27] Les affiches à leur vraie forme (1.7.75), le blason d'abord pour le sport (1.7.85)

**Ce qui a été construit.**
- La carte du match montre l'affiche **pleine largeur, à la forme du fichier**
  (`Image.getSize`), avec une hauteur bornée à 340 points.
- La tuile du calendrier montre l'affiche **entière**.
- Depuis la 1.7.85, **un match qui a un blason montre le blason** : l'affiche
  ne sert plus qu'à un concert ou un spectacle.

**Pourquoi.**
- L'image de couverture Flaix est en paysage (1200 × 630), et le cadre portrait
  d'origine n'en gardait que le centre.
- L'import pose cette couverture sur **chaque** événement. Elle cachait le
  blason de l'adversaire.

**Références de code.**
- `apps/mobile/src/lib/cadre-affiche.ts` (`cadreAffiche`) : la forme par défaut
  est celle de Flaix.
- `apps/mobile/src/lib/visuel-match.ts` (`afficheAMontrer`) : le blason
  d'abord.
- `components/vignette-evenement.tsx` (`AfficheEnGrand`) et
  `screens/saison.screen.tsx`.

---

### [2026-11-27] Les avis : notes Flaix, vue de toute la plateforme, avis sur les stores (1.7.77 → 1.7.79)

**Ce qui a été construit.**
1. La page « Avis » d'un club lit aussi les **notes des commandes Flaix**
   (BUG-2026-059).
2. Le back-office montre **tous les avis de la plateforme** : filtres (club,
   étoiles, « 1-2 ★ à traiter », avec commentaire) et repère « Nouveau » depuis
   la dernière visite. Une carte du tableau de bord donne le nombre de
   nouveaux avis.
3. La demande d'avis des stores part **une seconde après** la fermeture de la
   feuille de note. Le profil a un bouton « Noter BreakEat ».

**Références de code.**
- `backend/src/modules/stats/stats.service.ts` :
  - `getOrgRatings` fusionne `OrderRating` et `NoteCommandeFlaix` ;
  - `:361` `notesFlaixDuClub` : la note est rattachée par le match importé,
    sinon par le lieu, sauf si son match appartient à un autre club ;
  - `:241` `getToutesLesNotes` : la liste de la plateforme ;
  - route `GET /backoffice/avis` (SUPER_ADMIN, `stats.controller.ts` + spec).
- `apps/backoffice/src/lib/avis.ts` : filtres et souvenir de la visite
  (`localStorage`) ; `components/tous-les-avis.tsx`.
- `apps/mobile/src/lib/note-app-store.ts` (`demanderNoteAppStoreApresFeuille`,
  `ouvrirFicheStore`) et `lib/fiche-store.ts` (adresses App Store et Play).

**Risques.**
- Le jeton Flaix n'est **jamais** renvoyé : la ligne porte une empreinte
  SHA-256.
- La fenêtre d'avis des stores ne s'affiche jamais sur TestFlight, et Apple et
  Google la rationnent. Le bouton du profil est le seul chemin fiable.

---

### [2026-11-28] Les liens Flaix complétés (1.7.80)

**Ce qui a été construit.** Chaque lien de commande d'un match reçoit
`topbar=0` et les étiquettes d'identité qui manquent
(`firstname`, `lastname`, `mail`, `phone`).

**Comment ça marche.** `completerLienFlaix`
(`backend/src/common/helpers/completer-lien-flaix.ts:35`) :
- ajoute ce qui manque, ne remplace jamais ce que le club a mis ;
- travaille sur le texte, parce que le « # » de `[#mail]` serait pris pour un
  fragment d'URL.

Il est appliqué à trois endroits :
- l'import du flux ;
- l'enregistrement dans la console ;
- la **remise du lien à l'app** (`public-venues.controller.ts`). Les liens déjà
  en base sont ainsi couverts sans migration.

**Conséquence.** Tout lien attend maintenant une identité : un compte sans
téléphone voit « Pour commander plus vite » une fois par visite.

---

### [2026-11-28] Tout en une fois : créer un événement, créer un club (1.7.81, 1.7.82)

**Ce qui a été construit.**
- **« Créer un événement »** prend aussi le lien Flaix, l'adversaire, le blason,
  l'affiche et « Click & Collect indisponible ».
- **La création d'un club** (back-office) prend aussi :
  - le logo, la photo, l'heure d'ouverture et les mots-clés ;
  - le lien de la page événements Flaix, qui active le calendrier et importe
    les matchs tout de suite.

**Références de code.**
- `backend/src/modules/events/events.service.ts:500` `champsAffichage` : un
  seul contrôle pour la création et pour la fiche (lien, adversaire, blason,
  affiche), extrait de `definirLiensCommandeFlaix`. Tout est validé **avant**
  d'écrire.
- `dto/create-event.dto.ts`.
- `backend/src/modules/backoffice/dto/create-backoffice-org.dto.ts`
  (`logoUrl`).
- Back-office `organizations/page.tsx`. Il enchaîne les écritures : club,
  lieu, accès, puis le calendrier par `PUT …/flux-flaix`. Un échec du
  calendrier ne défait pas le club : le récapitulatif le dit.

---

### [2026-11-29] La commande fermée dans Flaix, et « Click & Collect indisponible » (1.7.83)

**Ce qui a été construit.**
- L'import lit `commande.ouverte` **toutes les 5 minutes** (au lieu de 10).
- Un match peut être déclaré **« Click & Collect indisponible »** par le club.
- Dans les deux cas, la commande est fermée, et l'app le dit à la place de
  l'heure d'ouverture.

**Règle métier** (ADR-0018, complément du 29/11) :
- `ouverte: false` **après** l'heure d'ouverture ferme la commande ;
- `false` **avant** l'heure d'ouverture est l'attente normale : on ne ferme
  rien ;
- `true` rouvre ;
- un champ absent ne change rien.

**Références de code.**
- `backend/src/modules/flaix/flux-matchs-flaix.ts:230` `fermetureFlaix` (pure,
  testée) ; appliquée dans `deciderImport` (`:252`).
- `backend/src/common/helpers/fenetre-commande.ts` :
  - `ouvrable` exclut `clickCollectIndisponible` et `flaixCommandeFermeeLe` ;
  - `:109` `motifIndisponible` rend `click-collect`, `fermee` ou rien.
- `public-venues.controller.ts` : la saison rend `indisponible` par match.
  Les trois lectures qui nourrissent la fenêtre (liste, destination, panier)
  sélectionnent les deux champs.
- `import-matchs-flaix.service.ts` : `INTERVALLE_MS = 5 * 60_000`.
- Console :
  - la coche sur la fiche (`basculerClickCollect`) et à la création ;
  - les textes « 5 minutes ».
- App : `saison.screen.tsx` (`phraseAttente`, sous-titre de la tuile).

**Données.**
- `events.click_collect_indisponible` (faux par défaut) ;
- `events.flaix_commande_fermee_le` (nullable) ;
- migration `20261128_click_collect_et_fermeture_flaix`.

**Non vérifié en vrai** : que Flaix passe bien `ouverte` à `false` quand on
ferme dans ses réglages. Les flux n'avaient aucun match à venir le 28/11.

**Débogage.** Le flux public d'un lieu se lit sans clé :
`https://flaix.bo.synertic.net/api/public/lieux/<nom-court>/evenements`.
Regarder `commande.ouverte` du match.

---

### [2026-11-29] Les blasons automatiques (1.7.84)

**Ce qui a été construit.**
1. **L'adversaire lu dans le nom** : « Gap vs Rouen » donne « Rouen ». L'hôte
   est reconnu par `equipeDomicile` (Flaix), le nom du lieu ou du club.
2. **La bibliothèque des blasons** (back-office, « Blasons des clubs ») : un
   club adverse, saisi une fois, complète tous ses matchs.

**Comment ça marche.**
- Un enregistrement applique aussitôt le blason aux matchs **à venir** sans
  blason (`BlasonsService.appliquer`).
- Ensuite, l'import (`optionsBlasons`) et la création d'un événement posent
  adversaire et blason tout seuls.
- **On complète, on ne remplace jamais** une saisie manuelle.

**Références de code.**
- `backend/src/modules/events/blasons.ts` (pur, testé) : `cleBlason` `:21`,
  `adversaireDuNom` `:45`, `trouverBlason` `:73`.
- `backend/src/modules/blasons/` :
  - service : `creer` `:27`, `appliquer` `:64` ;
  - routes `/backoffice/blasons` (SUPER_ADMIN) ;
  - `bibliotheque.ts` est une **fonction**, pas un service injecté, pour ne
    pas changer les constructeurs (banc d'essai d'intégration).
- `flux-matchs-flaix.ts` (`OptionsBlasons`, `deciderImport`) ;
  `import-matchs-flaix.service.ts:173` ; `events.service.ts` (`create`).
- Back-office : `blasons/page.tsx`.

**Données.** `blasons_clubs` (nom unique, variantes en `TEXT[]`, logo),
migration `20261129_blasons_clubs`.

**Tests.** `test/integration/blasons.int-spec.ts` : seulement les matchs à
venir sans blason ; un blason à la main reste intact ; un doublon est refusé.

**Risques.**
- La recherche se fait par égalité sur la forme normalisée : une variante non
  saisie ne trouve rien.
- Un nom de match sans séparateur (« U2 ») n'a pas d'adversaire, et c'est
  voulu.

---

### [2026-11-29] Blasons : les ligues et l'import d'une liste (1.7.87)

**Le piège.** « Angers », « Nice » et « Marseille » existent en Ligue 1 **et**
en Ligue Magnus. Une recherche par nom seule aurait mis le blason d'Angers SCO
sur « Gap vs Angers ».

**La règle.** `trouverBlason(adversaire, bibliotheque, hote)`
(`backend/src/modules/events/blasons.ts`) :
- un seul candidat : c'est lui ;
- plusieurs : on garde celui de la **ligue de l'hôte**. Cette ligue est la
  première piste (l'hôte lu dans le nom par `equipesDuNom`, puis le club, puis
  le lieu) qui désigne un seul club de la bibliothèque ;
- sinon : rien. On ne devine pas.

**L'import d'une liste.**
- `BlasonsService.importer` crée ou met à jour (par nom) ; une ligne refusée
  n'arrête pas les autres ; `appliquer` tourne une fois à la fin.
- Format de collage : `apps/backoffice/src/lib/blasons-import.ts`.
- La liste livrée est dans `outils/blasons/`. Un test du back-office vérifie
  qu'elle se lit en 30 clubs sans erreur.

**Les logos Wikimedia.**
- Un SVG ne s'affiche pas dans l'app (composant `Image`) : on prend son rendu
  PNG, de la forme `/thumb/…/<fichier>.svg/330px-<fichier>.svg.png`.
- Wikimedia n'accepte que des **largeurs standard** : 250 et 330 passent,
  400 rend 400, 500 rend 429.

**Tests.**
- `blasons.spec.ts` (ligues).
- `test/integration/blasons.int-spec.ts` : « Angers » départagé sur une vraie
  base ; une liste recollée est mise à jour.

---

### Ce que ces trois jours ont appris

1. **Un statut technique n'est pas un état.** « DRAFT » était vrai en base et
   faux pour l'humain : afficher ce que vit le client.
2. **Ce que le partenaire sait déjà, on le lit.** `commande.ouverte` était dans
   le flux depuis le 24/11 ; on ne le lisait pas.
3. **Une règle, un endroit.** `champsAffichage`, `etat-commande-flaix.ts` et
   `completerLienFlaix` sont nés d'une même logique recopiée deux ou trois
   fois.
4. **Compléter, jamais remplacer.** Liens, adversaires et blasons
   automatiques n'écrasent jamais une saisie du club.
5. **Le shell mange les backticks.** Une commande `node -e` ou un heredoc
   contenant des backticks a vidé des chaînes de code deux fois. Écrire le
   script dans un fichier, ou passer par l'éditeur.

---

## Les blocs livrés du 29/11 au soir au 01/12/2026 (1.7.88 → 1.7.106)

Détail, vérifications et limites : `brain/audits/AUTO_AUDIT_CLAUDE_DEVELOPPEMENTS_2026-11-29_30.md`.
Réponses aux deux audits Codex du 29/11 : `brain/audits/REPONSE_AUDIT_CODEX_CHARGE_CONNECTIVITE_SECURITE_2026-11-29.md`
et `brain/audits/REPONSE_AUDIT_SUIVI_CORRECTIONS_CLAUDE_PERFORMANCE_2026-11-29.md`.

### Ce que ces deux jours ont appris

1. **Un démarrage raté doit tuer le processus.** Un filet `unhandledRejection`
   qui garde le serveur debout avale aussi l'échec de `listen` : processus
   vivant, aucun port, Railway ne relance pas (`common/helpers/demarrage.ts`).
2. **Metro ne trie pas les imports.** `import { X } from '@expo-google-fonts/inter'`
   embarque toutes les graisses ; idem `@expo/vector-icons`. Importer par
   chemin (`…/inter/400Regular`, `…/vector-icons/Ionicons`) : 10 Mo de moins.
3. **Filtrer avant de projeter.** `/public/venues` copiait et projetait les 50
   lieux pour en garder 5 : le rayon s'applique maintenant à la lecture en
   cache (banc `proche` : 22 → 112 req/s).
4. **Seule la dernière recherche compte** (`lib/derniere-requete.ts`), et une
   lecture reprise ne doit jamais être une écriture (`lib/api/reprise-lecture.ts`).
5. **Un suivi clos doit pouvoir rouvrir.** Flaix permet de revenir en arrière
   après « récupérée » ; la liste lue chez Flaix fait foi pour reprendre le
   suivi. Une remise vue seulement dans la liste ouvre aussi la note.
6. **Un tour en plusieurs étapes = un `try` par étape** : une erreur des Live
   Activities annulait les rappels « Note ta commande ».
7. **Comparer des noms = ignorer l'article de tête** (« Les Rapaces de Gap »)
   et **lire la compétition à part** (« … - Coupe de France » coupait le nom
   en trois et perdait le blason) : `events/blasons.ts`, `events/competition.ts`.
8. **Un blason serré se montre en `contain`, avec une marge** ; `cover` ne
   convenait qu'aux logos entourés de leur propre marge.
9. **Une phrase avec une valeur facultative** ne se dit pas sans elle
   (« ouvre à null »).

### L'audit chirurgical Codex du 30/11 (1.7.97)

Réponse point par point : `brain/audits/REPONSE_AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md`.

10. **Un drapeau « déjà fait » doit pouvoir se défaire quand l'état recule.**
    `preteAnnoncee` restait vrai après un faux « prête » : plus de
    notification au vrai passage. Un retour à une étape CONNUE d'avant le
    rouvre ; un mot inconnu, non.
11. **Réserver avant d'envoyer, oui ; marquer « envoyé » avant d'envoyer,
    non.** La réservation évite le double envoi ; un échec doit la relâcher,
    avec un nombre d'essais borné et une pause (`essaisRelanceNote`,
    `relanceNoteApres`). Le ménage qui suit un envoi réussi ne doit pas le
    faire passer pour raté.
12. **Un motif « mot connu + n'importe quoi » avale la suite.** Un complément
    libre doit s'arrêter au premier séparateur (`events/competition.ts`).
13. **Un bouton qui contient des boutons est un seul élément pour VoiceOver.**
    Offrir les gestes intérieurs comme `accessibilityActions` du conteneur.

### Un logo mis dans la photo du lieu (1.7.98)

14. **Ce qu'un club dépose dans un champ n'est pas toujours ce que le champ
    attend.** La « photo du lieu » recevait des logos, cadrés en `cover` et
    rognés. Les PROPORTIONS de l'image disent ce qu'elle est le plus souvent
    (`cadrageDeLaPhoto`) ; le cas qu'elles ne disent pas (un logo serré au
    format photo) se règle par un conseil à l'endroit où l'on saisit.

### L'audit Codex « capacité de polling » (1.7.99)

Réponse : `brain/audits/REPONSE_AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md`.

15. **Un `take: N` sans ordre ni curseur sur des lignes qui restent est une
    famine en attente.** Les N premières, à jour, gardent leur place pour
    toujours. Paginer de façon stable, et ne borner que le TRAVAIL (les
    envois), pas la lecture.
16. **Un délai par appel ne borne pas le nombre d'appels.** Pour une API
    tierce : un plafond d'appels simultanés (`Limiteur`), une seule lecture en
    vol par clé, un cache qui évince au lieu de se vider.
17. **Une capacité se dit en chiffres, et se règle sans code.** Le suivi Flaix
    tient ~300 commandes en préparation par instance ; au-delà, il le dit au
    journal, et le débit se règle par variable — après accord du fournisseur.

### Sport, ligue et dépôt d'images (1.7.100, 1.7.101)

18. **Départager par la donnée saisie, pas seulement devinée.** La ligue d'un
    club se devinait par son nom dans la bibliothèque ; saisie, elle passe
    avant. Et c'est le SPORT qui écarte un faux blason, pas la ligue : une
    coupe met face à face deux ligues du même sport.
19. **Une image venue de l'extérieur ne passe jamais par une bibliothèque à
    failles connues.** La console prépare (recadre, compresse, ôte le GPS) ;
    le serveur lit seulement l'en-tête pour vérifier, puis range. Le nom du
    fichier est l'empreinte de son contenu : une adresse ne ment jamais, le
    cache peut durer un an.
20. **Une fonction prête mais éteinte vaut mieux qu'une fonction à moitié
    branchée.** Sans compartiment, `GET /images/disponible` dit non et les
    boutons n'apparaissent pas.

### Revue Codex de 1.7.99, logos sans fond (1.7.102, 1.7.103)

21. **Une file d'attente a TROIS bornes : le nombre d'appels en cours, sa
    longueur, et la durée d'attente.** Sans les deux dernières, un plafond
    déplace la surcharge en mémoire au lieu de la refuser. Refuser vite
    (« indisponible pour le moment ») vaut mieux que répondre trop tard.
22. **Un « tour plein » n'est pas un retard** : compter avant d'alerter.
23. **Un envoi qui échoue toujours doit céder sa place** : pause croissante
    par élément, sinon les mêmes échecs occupent chaque tour.
24. **Retirer un fond, c'est partir des bords.** Effacer toute couleur
    « blanche » trouerait l'écusson ; effacer ce qui est RELIÉ au bord ne
    touche que le fond.

### Audit Codex 1.7.99 → 1.7.105 (1.7.106)

25. **Dans Nest, les gardes passent avant les intercepteurs** : un droit
    vérifié dans le service arrive APRÈS que `FileInterceptor` a lu le
    fichier. Un téléversement se protège par un garde.
26. **Lire un en-tête ne prouve pas un fichier.** Vérifier la structure : les
    longueurs dans les bornes, les sommes de contrôle, la marque de fin.
27. **Deux champs liés se valident ensemble, sur leurs valeurs APRÈS
    l'écriture** (sport et ligue), et le plus sûr des deux l'emporte quand
    l'ancien état les laisse se contredire.
28. **Compléter sans écraser = écrire sous condition** (`updateMany` avec
    l'état attendu dans le `where`).

### Affluence et premier affichage (1.7.111 → 1.7.113, 1.7.116 ; 01/12/2026)

29. **Une donnée retirée d'une liste se paie ailleurs** : sortir le calendrier
    de la liste de l'accueil (1.7.111) l'a rendue ×4 plus légère, mais a
    déplacé l'attente au toucher du lieu. Retirer, puis PRÉPARER au bon moment
    (au toucher, pour le lieu où l'on est) et garder ce qu'on a lu.
30. **Une réponse partagée par tout un stade ne contient rien de personnel** ;
    la personnalisation se fait au dernier moment, sur une route à part
    (le lien de commande).
31. **Mesurer le poids des images, pas seulement des réponses** : 1,2 Ko de
    fiche, puis 1,5 Mo pour UN blason. Un lien d'image saisi à la main peut
    pointer vers un original énorme.
32. **Une requête lancée sans son paramètre clé (la position) n'est pas
    neutre** : sa réponse vide efface ce qu'on montrait. Attendre le
    paramètre, ou ne pas écraser avec du vide.
34. **Une route oubliée garde l'ancien coût** : la liste partagée (1.7.112)
    a déplacé la charge sur la fiche du lieu, restée calculée pour chacun —
    le banc de Codex l'a montré (60-70 % servis à 1 000). Partager une
    réponse, c'est chercher toutes les routes du même parcours.
35. **Un script de banc vieillit avec l'API** : le scénario « calendrier »
    mesurait la liste, et « flaix » cherchait la saison là où elle n'est
    plus. Relire le banc à chaque changement de route.

### Stockage, calendrier, back-office (1.7.107 → 1.7.110, 1.7.114, 1.7.115 ; 01/12/2026)

36. **Éprouver une configuration au démarrage, comme un client** : écrire un
    fichier, le relire par l'adresse publique ; dire les NOMS des variables
    manquantes, jamais leurs valeurs (1.7.107, 1.7.108).
37. **Un contrôle raté au démarrage doit se refaire** : un domaine qu'on
    vient de relier attend quelques minutes son certificat (1.7.110).
38. **L'adresse publique est celle que le domaine sert, sans rien inventer** :
    un sous-domaine imaginé (`images.…`) a cassé la lecture (BUG-2026-076).
39. **Une action se pose près de ce qu'on a touché** : la carte « Commander »
    sous la fin du mois faisait croire à un autre match (1.7.109).
40. **Un filtre se déduit d'une donnée qui existe** (le sport depuis la
    ligue) plutôt que d'un champ de plus à remplir (1.7.114).
41. **Un chiffre de l'entreprise ne va pas dans un dépôt public** : variable
    d'environnement, sans valeur dans `.env.example` (1.7.115).
42. **Une base de test se partage mal** : deux agents sur les mêmes
    conteneurs, et des tests échouent sans raison de code. Base neuve avant
    de conclure à une régression.
43. **Le critère d'une optimisation** (Codex, retenu par Rémi, 01/12) : elle
    n'est réussie que si elle tient mieux l'affluence SANS ralentir le
    parcours habituel. Alléger une réponse puis faire attendre le toucher
    n'est qu'un déplacement (1.7.111 → 1.7.117).
44. **Une copie locale se montre, elle ne décide pas** : la fiche gardée sur
    le téléphone s'affiche, mais la commande redemande toujours au serveur.
45. **« Rien de personnel dedans » se prouve, ne se suppose pas** : une
    réponse qui dépend des droits du compte (groupes privés) est
    personnelle. Toute copie locale se range par compte et part à la
    déconnexion (1.7.118, audit Codex).
33. **Un banc se tire en alternance avant/après** : sur un poste Windows, le
    bruit d'une série à l'autre dépasse l'effet mesuré.
46. **Cloisonner le stockage ne cloisonne pas l'écran** : un écran resté
    monté garde son état, et une réponse réseau n'a pas d'adresse. Le
    changement de compte est une nouvelle session : vider avant l'affichage,
    capturer le compte au départ de chaque lecture, le revérifier avant
    chaque `setState` et chaque écriture (1.7.119, `useGardeCompte`).
47. **Un effacement n'est pas atomique face à une écriture en cours** : une
    génération par effacement, revérifiée après l'écriture (1.7.119).
48. **Un test de sécurité se vérifie en le cassant** : retirer la garde doit
    le faire échouer — sinon il ne teste rien.

### Incident du Dôme (1.7.121, 04/12/2026)

49. **Un échec silencieux de session est pire qu'une erreur** : un jeton
    expiré traité en anonyme ne déclenche aucun renouvellement, et le
    parcours continue avec une identité manquante. Jeton présent mais
    refusé = 401 ; seul l'absence de jeton vaut anonyme.
50. **Un essai qui marche juste après la connexion ne prouve rien** sur un
    jeton de 15 min : au stade, le client ouvre l'app bien avant de
    commander. Tester aussi « app ouverte depuis 20 min ».
51. **Le journal a donné la cause en une ligne** (« 0 commande lue ») : le
    lire avant toute hypothèse (CLAUDE.md § 3) — la piste Google était
    fausse.

### Les commandes du Dôme absentes de l'API Flaix (1.7.133 → 1.7.139, 05/12/2026)

Compte rendu : `brain/taches/2026-12-05-incident-commandes-flaix-dome.md`.

52. **Un essai réussi dans une boutique Flaix ne prouve rien pour une
    autre.** Aix (`/o/saez`) remontait en 5 s ; le Dôme (`/o/plk`), jamais.
    Tester chaque lieu, dans ce lieu.
53. **Journaliser ce que le partenaire REND, à la source**, pas seulement ce
    qu'on en déduit : tant que le journal disait « 0 commande lue » ou « pas
    dans la liste », trois pistes plausibles (paiement, retour de Stripe,
    date mal lue) ont tenu. « Liste Flaix lue », avec la date brute, les a
    toutes fermées en une ligne.
54. **Un journal de diagnostic se construit sans donnée personnelle** :
    empreinte de l'e-mail (8 caractères d'un hachage + domaine), noms des
    champs remplis, forme du jeton — jamais les valeurs. Le dépôt est public,
    les journaux partent dans des captures.
55. **Rien à corriger chez soi est une conclusion valable** : la preuve
    (back-office du partenaire sous le même e-mail, API qui ne rend pas la
    commande) vaut mieux qu'un contournement écrit à l'aveugle.

### « Récupérées » en un seul fil (1.7.140, 05/12/2026)

56. **Ne pas ranger à la place du client** : mettre les annulées à part, en
    bas, obligeait Rémi à chercher ce qui s'était passé. Un seul fil par date
    de commande ; le ticket dit lui-même son état.

### L'affiche de la tuile rendue (1.7.141, 05/12/2026)

57. **Une demande sur UNE image ne touche qu'à cette image** : « rétrécir
    l'image de l'onglet pour commander » avait aussi réduit la tuile qui
    présente l'événement (1.7.124). Nommer à Rémi chaque endroit changé, et
    voir le rendu avec de vraies données (ici, les affiches portrait du
    Dôme) avant de publier.

### L'avatar aux initiales (1.7.142, 05/12/2026)

58. **Une silhouette vide dit « pas connecté »** : la montrer à un client
    connecté le trompe. L'état de connexion se lit dans l'avatar.
59. **Un choix qui demande une build se pose à Rémi avant d'écrire** : la photo
    perso exige un module natif (sélecteur de photos) ; les initiales partent
    en mise à jour à distance. Il a choisi les initiales maintenant, la photo
    avec la build 1.1.7.


### Rewards, étape 1 : les Éclairs d'un lieu (1.7.143, 05/12/2026)

**Quoi** : un programme de fidélité par lieu. Le client gagne des Éclairs sur le
total TTC de ses commandes Flaix, quand l'opérateur Flaix marque la commande
« remise » ; il les voit sur l'écran du lieu et sous l'éclair de l'accueil.
**Pourquoi** : ADR-0021 (Rémi, 05/12) — V1 sans rien demander à Flaix,
l'opératrice décide, un plan par lieu. **Comment** : la surveillance Flaix garde
le total (`SuiviCommandeFlaix.totalTtcCentimes`, `completerLesTotaux`) ; un
balayage chaque minute (`rewards.service.ts` → `balayer`) crédite en une
transaction (portefeuille, ligne de crédit dont la clé est le jeton, mouvement
`GAIN`), reprend une remise défaite (`ANNULATION`), rend une remise refaite.
**Références** : `backend/src/modules/rewards/` (`regles-rewards.ts`,
`rewards.service.ts`, `rewards.controller.ts`), migration
`20261205_rewards_eclairs`, `apps/admin/src/app/(admin)/rewards/page.tsx`,
`apps/mobile/src/screens/rewards-lieu.screen.tsx`, `mes-rewards.screen.tsx`.
**Données** : voir `brain/DOMAIN_MODEL.md` (Rewards). **Tests** :
`regles-rewards.spec.ts`, `rewards-eclairs.int-spec.ts` (base réelle),
`apps/mobile/src/lib/__tests__/rewards.test.ts`. **Risques** : le Dôme (BUG-2026-085) ;
fenêtre de 14 jours. **Débogage** : Railway, « Rewards : commande n° … » (crédit,
annulation) ; une ligne `rewards_credits_commandes` `IGNOREE` dit pourquoi une
commande n'a rien rapporté.

60. **Un signal posé à plusieurs endroits se rattrape par un balayage
    idempotent**, pas par un crochet à chacun : la remise est écrite à quatre
    endroits de la surveillance Flaix ; une clé primaire sur le jeton et des
    écritures conditionnelles suffisent à créditer une fois, même sous deux
    balayages simultanés (testé en base).
61. **Ne pas plier une table de paiement à un nouveau besoin** : l'audit
    proposait de faire passer `LoyaltyAccount` « par lieu » ; il sert à la
    réservation de points avant Stripe. Des tables à part coûtent moins qu'un
    risque sur le paiement.
62. **Livrer éteint** : rien n'apparaît dans l'app tant qu'un club n'a pas ouvert
    son programme — on pousse sans changer ce que voient les clients, et le
    club décide du jour.


### Deux réglages du même nom (1.7.144, 06/12/2026)

63. **Un nouveau réglage remplace l'ancien à l'écran, le même jour** : la
    case « Activer le programme de fidélité » (phase 20) est restée dans
    « Mon lieu » à côté de la nouvelle page Rewards ; Rémi a coché la mauvaise
    et rien ne s'est ouvert. Avant de dire « ça ne marche pas », lire la
    production (ici : `GET /rewards/venues/:id` de chaque lieu, tous fermés)
    tranchait en une minute.

### Rewards, étape 2 : dépenser ses Éclairs (1.7.145, 06/12/2026)

**Quoi** : paliers et produits par lieu (console), frise et « Utiliser » (app),
QR code tournant, « Remettre » / « Refuser » (app opérateur). **Comment** :
`rewards_utilisations` porte l'état ; « Utiliser » prend un verrou
`FOR UPDATE` sur le portefeuille et crée une récompense ACTIVE (index unique
partiel : une seule en cours) ; « Remettre » fait, dans une transaction, un
`updateMany` conditionnel ACTIVE → REMISE, un débit conditionnel
(`eclairs >= coût`) et le mouvement `DEPENSE` (`utilisation_id` unique). Le
QR code porte `/r?u=&t=&s=` (HMAC du secret de la récompense sur la fenêtre de
30 s). **Tests** : `regles-recompenses.spec.ts`, `rewards-paliers.int-spec.ts`,
`apps/mobile/src/lib/__tests__/qr.test.ts`, `rewards.test.ts`,
`apps/operator/src/lib/api/orders-client.spec.ts`. **Débogage** : Railway,
« Rewards : récompense demandée / remise / refusée (produit), lieu … ».

64. **Mettre de côté, puis débiter à la remise** : le client ne débite jamais
    rien seul ; le débit n'arrive qu'à l'action de l'opératrice, sous
    condition. Un écran fermé, un réseau coupé ou une capture d'écran ne
    coûtent rien au client.
65. **Un QR code qui tourne vaut mieux qu'un QR code secret** : signer
    l'identifiant par fenêtres de 30 s rend une capture inutile au bout de
    2 minutes, sans rien stocker de plus que le secret.
66. **Une bibliothèque en JavaScript pur évite une build** : `react-native-svg`
    était déjà dans les builds ; avec un encodeur QR sans module natif, la
    fonction part par mise à jour à distance.

### Un événement terminé dans Flaix sort du flux (1.7.146, 06/12/2026)

**Quoi** : « PLK » au Dôme, terminé dans Flaix, restait ouvert dans l'app
(BUG-2026-087). **Comment** : le flux ne liste que ce qui n'est pas fini ;
`deciderDisparus` (`flaix/flux-matchs-flaix.ts`, pure) ramène à maintenant la
fin d'un événement importé, commencé, absent du flux ; le service
l'applique à chaque passage et, sur un 304, avec la liste du dernier flux lu
(`clesLues`). Le statut ne change pas : remis dans le flux, l'événement
retrouve sa fin. **Attention** (1.7.179, BUG-2026-099) : un événement écarté
de l'import parce qu'il est mal rempli est toujours CITÉ par Flaix ; ses
identifiants (`malRemplis`) comptent parmi les présents, sinon la commande se
ferme en plein match. **Tests** : `flux-matchs-flaix.spec.ts` (5 cas),
`import-matchs-flaix.int-spec.ts` (304 compris). **Débogage** : Railway,
« Flux Flaix « <lieu> » : mise à jour de <événement> (<clé>) — endAt » ; et le
flux lui-même, public : `https://flaix.bo.synertic.net/api/public/lieux/<lieu>/evenements`.

67. **Lire la source avant de supposer son vocabulaire** : la règle « un
    absent n'est pas touché » partait du cahier des charges (`actif` /
    `annule`) ; le flux réel dit `a_venir` et retire ce qui est fini. Une
    lecture du flux public a donné la cause en une minute.
68. **Un verrou « se modifie ailleurs » suppose que l'ailleurs parle encore** :
    les horaires d'un événement importé sont verrouillés parce que Flaix les
    réécrit ; une fois l'événement sorti du flux, plus personne ne pouvait le
    fermer, sauf par le statut. Chaque verrou dit maintenant la sortie.

### Avatars et profil facultatif (1.7.148, 06/12/2026)

**Quoi** : avatars au choix, genre et année de naissance demandés une fois.
**Comment** : un identifiant stable (`avatarId`) en base, l'image dans l'app
(une mise à jour à distance suffit) ; la liste existe deux fois, `apps/mobile/src/lib/avatars.ts`
et `backend/src/modules/auth/avatars.ts` — un avatar ajouté va dans les
deux. `profilCompleteLe` dit que la feuille de bienvenue a été vue (réponse
ou « Plus tard »). **Tests** : `avatars.spec.ts`, `profil-avatar.int-spec.ts`,
`lib/__tests__/avatars.test.ts`.

69. **Un cadenas dans l'app se vérifie au serveur** : un avatar « à
    débloquer » grisé ne protège rien si l'API l'accepte ; le serveur le
    refuse aussi (règle n° 5 de CLAUDE.md).
70. **Un dépôt qui « réussit » doit avoir fini le travail** (1.7.149) : « Image
    déposée » laissait croire la photo en place, alors qu'il fallait encore un
    second bouton loin plus bas. Quand la fiche existe, le geste enregistre.
71. **Une raison « ignorée » doit dire si elle est provisoire** (1.7.151,
    audit Codex) : `TOTAL_INCONNU` et « montant trop faible » partageaient
    la même étiquette, et la ligne écrite fermait la porte pour toujours. Une
    attente se réexamine ; seule une raison définitive s'écrit comme telle.
72. **Ce qui se photographie n'ouvre pas le portefeuille** (1.7.152, ADR-0023) :
    la carte VOLT est permanente, donc copiable ; elle identifie et ne débite
    rien. Tout ce qui dépense passe par un jeton court (QR tournant, 2 min).
73. **Une récompense gagnée se copie** (1.7.152) : les paliers sont remplacés
    en bloc à chaque enregistrement de la console ; un blason qui ne
    pointerait que vers l'identifiant du palier disparaîtrait au premier
    réglage. On l'attache au seuil, avec une copie du nom et de l'image.
74. **Une vidéo générée est un modèle, pas un fichier à livrer** (1.7.153) :
    celle de la fête des Éclairs portait un faux écran de téléphone, un
    filigrane et un chiffre figé, et l'afficher demandait un module natif.
    Redessinée dans l'app, elle montre le vrai chiffre et part par mise à
    jour à distance. Regarder chaque image d'un média avant de l'intégrer.
75. **Un QR code « inversé » garde une sortie noir sur blanc** (1.7.154) :
    Rémi voulait le QR de la carte VOLT en blanc, sans fond. Tous les
    appareils photo ne lisent pas un QR clair sur fond sombre ; on le pose sur
    un voile plus sombre (contraste) et le toucher l'ouvre en grand, noir sur
    blanc. Le style ne doit jamais coûter le scan au comptoir.
76. **Une mise à jour à distance téléchargée n'est pas une mise à jour appliquée**
    (1.7.155, ADR-0025) : `expo-updates` télécharge au lancement et applique
    au lancement suivant ; un client qui ne ferme jamais l'app reste en
    arrière. On relance au retour après une absence, jamais pendant une
    commande. Et une garde de version n'atteint une build que par mise à
    jour à distance : la poser AVANT d'en avoir besoin.
77. **Ne rien écrire dans le dépôt pendant `eas update`** (07/12) : chaque
    publication vérifie que le dossier est propre ; un fichier créé entre deux
    publications fait refuser les suivantes. Lire « Published! » ×4.
78. **Un HT ne se devine pas** (1.7.157, ADR-0026) : pour mettre les ventes
    Flaix dans le CA, le HT est calculé ligne par ligne avec le taux de chaque
    ligne ; une ligne sans taux laisse la commande sans HT, et le tableau le
    dit. Un taux unique « moyen » aurait faussé la comptabilité sans bruit.
    Et une règle de chiffre d'affaires est une règle métier : elle se décide
    avec Rémi et s'écrit (ADR), même quand le code ne fait qu'additionner.
79. **Demander s'il y a des données d'essai avant de les compter** (1.7.158) :
    la 1.7.157 a mis des commandes Flaix fictives (essais, le Mans) dans le CA
    du back-office ; Rémi voulait des chiffres officiels. Un compteur nouveau
    part éteint (`VENTES_FLAIX_DEPUIS` absente) et ne s'allume que sur une
    date et des chiffres donnés par Rémi.
80. **Une clé `RESTRICT` sous une cascade bloque la cascade** (1.7.159) :
    VOLT CLUB voulait protéger une carte gagnée par `ON DELETE RESTRICT`.
    Or la carte part en cascade avec son lieu, lui-même en cascade avec le
    club : la suppression d'un club aurait échoué sur une erreur brute de
    la base. La protection est dans le service (une carte gagnée s'archive),
    la base suit en cascade. Avant de poser `RESTRICT`, remonter la chaîne
    des `CASCADE` au-dessus.
81. **`in` sur un objet accepte ses clés héritées** (1.7.160) : pour
    accepter un nouveau format d'image, `usage in REGLES_IMAGES` remplaçait
    une liste de `!==`. Or `'constructor' in {}` est vrai : un appel direct
    avec `?usage=constructor` passait le contrôle et lisait une règle
    absente. Une liste fermée (`Object.keys(...).includes`) ou `hasOwn` ;
    et un test avec une clé héritée.
82. **Un champ ajouté à un écran doit l'être aussi à l'envoi** (BUG-2026-091) :
    le blason d'un palier avait son champ, son aperçu et sa colonne en base,
    mais pas sa place dans le corps de la requête — et le serveur remplace
    tout. Isoler le corps dans une fonction testée (`corpsPaliers`).
83. **Metro lancé avec `CI=1` ne recharge rien** (1.7.161) : pour un aperçu
    web sans questions, `CI=1` coupe AUSSI la surveillance des fichiers
    (« reloads are disabled »). Les écrans vus restaient ceux du premier
    paquet, et une erreur de syntaxe passait inaperçue. Lancer `expo start
    --web` sans `CI`, et relire le journal (« Bundled ») après chaque
    modification avant de croire une capture.
84. **Un état que le serveur ne dit qu'une fois se garde côté client**
    (1.7.161) : `nouvelle: true` n'existe qu'à la lecture qui donne la
    carte. Deux écrans lisent la même route : le premier « consomme » la
    nouveauté. On la garde en mémoire et sur le téléphone jusqu'à l'avoir
    montrée (audit Codex du 08/12).
85. **Un changement visible se montre avant de partir** (1.7.162) : le push
    sur `main` met l'app WEB en ligne (Vercel) ; l'arrondi de « Mes
    commandes » y est parti sans que Rémi l'ait vu. Captures d'abord (une
    planche de variantes si on hésite), son accord ensuite, le push après.
86. **L'aperçu local du serveur tourne sur `dist/`** (1.7.162) : une
    correction dans `src/` n'y apparaît qu'après `nest build` (la
    capture affichait encore « 1 matchs »). Recompiler, relancer, puis
    capturer ; `prisma generate` échoue tant que le serveur tient la DLL :
    `npx nest build` seul suffit.
87. **Une fonction cachée tant qu'elle est vide, on la cherche** (1.7.163) :
    l'entrée VOLT CLUB de « Mon VOLT » ne se montrait que si le club avait
    des cartes ; Rémi a demandé « où se trouvent mes cartes ? ». Une section
    a sa place et son titre, toujours ; vide, elle dit pourquoi et ce qui
    viendra.
88. **Un écran déplacé garde son ancienne adresse** (1.7.163) : `/volt-club`
    est devenue un onglet de `/rewards` ; la page reste, réduite à un
    `redirect`, pour les liens gardés. L'onglet ouvert vit dans l'adresse
    (`?section=`, lu et écrit par des fonctions pures testées).
89. **Un chiffre à 0 n'est pas forcément une panne** (1.7.164) : « tout est
    à 0 » chez les clubs Flaix venait d'un écran qui ne lisait qu'une des
    deux sources de commandes (`Order` BreakEat, pas `suivis_commandes_flaix`).
    Avant d'accuser les journaux, vérifier QUELLE table l'écran lit. Et une
    règle de comptage partagée par plusieurs écrans s'écrit une fois
    (`flaix/ventes-flaix.ts`, comme `perimetreCa`) ; les chiffres d'une autre
    source restent à part dans la réponse du serveur, l'écran additionne —
    la comptabilité, elle, ne doit pas changer en silence.
90. **Demander s'il y a des données d'essai AVANT de compter** (1.7.165-166) :
    la 1.7.164 a compté des commandes de test pendant un quart d'heure. La
    leçon d'ADR-0026 (« demander d'abord s'il y a des commandes d'essai »)
    valait aussi pour les écrans du club. Les lieux d'essai vivent dans UNE
    règle (`lieux-d-essai.ts`), lue par les deux sources de commandes.
91. **Un message qui ne peut pas mentir** (1.7.167, ADR-0028) : « prête N min
    en avance » se calcule pour que chaque approximation joue CONTRE l'avance
    (heure de référence la plus tôt, arrondi en dessous, détection après le
    clic). Une donnée illisible donne « rien à dire », jamais un faux chiffre.
92. **Ne pas déplacer les fichiers de quelqu'un pour passer une garde** (15/12) :
    `requireCommit` refusait la publication à cause des fichiers personnels de
    Rémi. La garde veut « le code publié = un commit » : vérifié (`git status`
    sans modification suivie, HEAD poussé), on la lève pour UNE commande
    (`EAS_NO_VCS=1`) plutôt que de toucher à ses fichiers.
93. **Une section qui ne sert à rien se retire, elle ne se décore pas**
    (1.7.168, ADR-0029) : « Mes blasons » répétait la frise sans rien
    permettre. L'information va là où l'on voit sa progression. Côté
    technique : un fond d'image sur un bloc ombré porte l'arrondi LUI-MÊME —
    `overflow: hidden` sur le parent couperait l'ombre sur iOS.
94. **Un accès sans compte se donne par un QR court et se reprend d'un clic**
    (1.7.171, ADR-0030) : les buvettes Flaix n'ont pas de compte BreakEat.
    Le club autorise un téléphone par un QR de 30 min ; le serveur ne garde
    que des empreintes (code du QR, jeton du téléphone). Ce qui dépense
    exige une preuve qui change (QR de la carte toutes les 30 s) : une photo
    ne suffit pas. Un double toucher se règle par une clé unique vérifiée
    SOUS le verrou du portefeuille — vérifiée avant, deux appels simultanés
    passaient tous les deux (vu au test d'intégration).
95. **Un nombre qui peut devenir négatif se lit partout où il s'affiche**
    (1.7.172, audit Codex) : la dette après une remise défaite était voulue
    au serveur, mais cinq écrans lisaient le solde brut ou supposaient
    « solde − disponible = mis de côté ». Avant d'afficher un solde,
    chercher tous ses lecteurs (`grep`), et dire la dette en mots.

96. **Un flux qui retire ce qui est fini cache aussi la dernière correction**
    (1.7.173) : Flaix sort un événement de sa liste dès sa fin passée ; une
    fin avancée à une heure déjà passée n'arrivait donc jamais. Avant de
    suivre un flux tiers, lire SES filtres (ici `inclureTermines`) et
    comparer ses données réelles aux nôtres, lieu par lieu.

97. **Une alerte qu'on n'a jamais vue rouge n'est pas une alerte** (1.7.178) :
    l'audit des dépendances est resté vert plus d'un mois, parce qu'une option
    de `pnpm audit` (`--ignore`) change la commande en « enregistrer une
    exception », code 0. En posant un contrôle, le voir échouer une fois.
98. **Ce qui se partage se lit comme public** (1.7.180, ADR-0032) : un lien
    envoyé par WhatsApp finit dans un groupe. La page du bon ne reçoit du
    serveur QUE ce qu'il faut au comptoir (numéro, lieu, point de retrait,
    articles sans prix, état) — un test le vérifie champ par champ — et se
    ferme seule (2 h après la remise, 12 h après la commande). Le reçu Flaix,
    lui, montre l'identité : c'est pourquoi on ne partage pas son lien.
99. **Un droit d'accès dans une adresse se cache partout où l'adresse passe**
    (1.7.181) : le cache (`no-store`) et le journal (`cheminSansSecret`).
    Et une liste vide venue d'un service muet ne prouve pas l'absence : dire
    « réessaie », jamais « introuvable » (`indisponible` de `pourEmail`).
100. **Une seule règle pour ranger une donnée Flaix chez un club** (1.7.182) :
    ventes, avis — `chargerRattachement`. Deux règles « presque pareilles »
    divergent (l'avis passait chez deux clubs, la vente non). Et une moyenne
    se compte en base, jamais sur la liste affichée.
101. **Un aperçu de lien est une photo, pas une vidéo** (1.7.183) : WhatsApp
    garde le cadre en mémoire. N'y mettre que ce qui ne change pas (numéro,
    lieu) ; l'état vit sur la page. Et une réponse d'audit se relit contre
    ce que l'ÉCRAN demande, pas contre le plafond de la route (ré-audit du
    22/12 : 100 et 500, pas 500 et 1 000).
102. **Un état métier ne s'écrit pas dans le code par un NOM** (1.7.184,
    ADR-0033) : la liste de noms des lieux d'essai a raté un lieu, et ne
    savait pas dire « essai jusqu'au 27/12 ». Un réglage en base, avec sa
    date, se pose par celui qui sait (le super admin) et se défait. Et un
    repère partagé tranche toujours dans le même sens (le plus prudent).

---
