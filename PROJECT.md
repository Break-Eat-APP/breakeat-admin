# PROJECT — BreakEat en une page

> Point d'entrée court pour reprendre le projet (créé le 04/12/2026 à la
> demande de Rémi). Il ne remplace rien : il dit **ce qu'est le projet** et
> **où lire la suite**. L'avancement est dans [`PROGRESS.md`](PROGRESS.md),
> l'état détaillé et les pièges dans [`REPRISE.md`](REPRISE.md), les règles
> qui ne se discutent pas dans [`CLAUDE.md`](CLAUDE.md).

## Ce que c'est

**BreakEat** (SAS BREAK EAT APP) : l'app qui permet aux spectateurs d'un
stade ou d'une salle de **commander à la buvette depuis leur place** et de
retirer à un comptoir. Les clubs (Le Mans FC, Spartiates de Marseille,
Rapaces de Gap, Dôme de Marseille…) y publient leur calendrier.

Beaucoup de lieux passent par **Flaix** (caisse, encaissement, créneaux) :
BreakEat montre le calendrier, ouvre la commande chez Flaix avec l'identité
du client, puis suit la commande (étapes, notifications, Live Activity).
**Flaix décide** des créneaux et dit « prête » à la main (CLAUDE.md § 2).

Le programme de fidélité s'appelle **VOLT** (depuis le 06/12/2026) : des
**Éclairs** gagnés sur chaque commande Flaix remise, par lieu et par saison,
dépensés aux paliers du club (« Utiliser » + QR tournant, l'opératrice
remet), une carte membre à montrer au comptoir, des blasons, des avatars à
débloquer, et une animation à chaque gain (ADR-0021 à ADR-0024).

## Les morceaux

| Partie | Techno | Où | Déploiement |
|---|---|---|---|
| Serveur (API) | NestJS + Prisma + PostgreSQL, Redis | `backend/` | Railway, automatique sur `main` ; `/health` → `commit` |
| App client | Expo / React Native (iOS, Android, web) | `apps/mobile/` — **l'app réelle est `App.expo.tsx`** | Builds EAS ; **mises à jour à distance** sur accord de Rémi |
| Console super admin | Next.js | `apps/backoffice/` | Vercel |
| Console des clubs | Next.js | `apps/admin/` | Vercel |
| Comptoir | Next.js | `apps/operator/` | Vercel |
| Images | Cloudflare R2, domaine `breakeat-media.com` | `backend/src/modules/images/` | — |

Carte détaillée : [`GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md`](GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md).
Architecture : [`brain/ARCHITECTURE.md`](brain/ARCHITECTURE.md).

## Comment on travaille

- **Lire avant d'agir** : `CLAUDE.md`, puis `REPRISE.md` (« ÉTAT AU … »), puis `PROGRESS.md`.
- **Diagnostiquer par les journaux** (Railway Deploy, Stripe, Vercel), jamais par hypothèse.
- **Pousser sur `main` est autorisé** après tests, typage et lint réellement lancés ; puis CI verte et `/health` = `origin/main`.
- **Une mise à jour à distance de l'app, une build, Stripe live : toujours l'accord de Rémi.** **Quatre** publications par mise à jour depuis la 1.1.6 (1.1.6, 1.1.5, `1.1.4 · ios`, `1.1.3 · android` ; `REPRISE.md`).
- **Pas de push pendant un match** (vérifier `currentEventId` sur `/public/venues`).
- **Aucun secret** dans le dépôt (il est public) ni dans une conversation.
- **Mettre les documents à jour = TOUS** (CLAUDE.md § 3), y compris ce fichier si le projet change de forme.
- **Codex audite** ce que Claude Code livre ; chaque audit reçoit une réponse dans `brain/audits/`.
- Rémi travaille sous **PowerShell** : jamais `&&`, jamais F12 (Ctrl + Maj + I).

## Tous les documents

Classés dans [`SOMMAIRE.md`](SOMMAIRE.md).
