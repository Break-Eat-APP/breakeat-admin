# Réponse à la revue Codex de 1.7.99 (Flaix, capacité) — 30/11/2026

- **Revue :** [`REVUE_CODEX_CLAUDE_1_7_99_FLAIX_2026-11-30.md`](REVUE_CODEX_CLAUDE_1_7_99_FLAIX_2026-11-30.md)
  (révision `1d36a9b`).
- **Réponse :** Claude Code, le 30/11/2026, à la demande de Rémi (« analyse et corrige »).
- **Livraison :** 1.7.102.

Chaque point a été relu dans le code : les cinq sont **confirmés**.

| # | Point | Verdict | Ce qui est fait |
|---|---|---|---|
| P1 | La file d'appels Flaix est sans borne ; le délai de 5 s ne couvre pas l'attente | **Confirmé.** | La file du `Limiteur` est **bornée** : 500 demandes au plus (`FLAIX_FILE_MAX`), 5 s d'attente au plus (`FLAIX_ATTENTE_MAX_MS`). Au-delà, refus immédiat (`FileSaturee`) : « Mes commandes » répond « Flaix indisponible pour le moment » (réponse que l'app connaît déjà), le suivi réessaie au tour suivant. Délai total d'un appel : 5 s d'attente + 5 s de réseau au plus. Le journal dit « Appels Flaix SATURÉS » une fois toutes les 10 s, avec les compteurs. 3 tests (file pleine, attente expirée retirée de la file, servie à temps jamais refusée après coup). |
| P2 | « EN RETARD » dit dès qu'un tour est plein, même à 300 dues pour 300 lectures | **Confirmé.** | Dit seulement quand les commandes dues **dépassent** les lectures d'un tour. |
| P2 | 200 Live Activities en échec permanent reprennent toutes les places | **Confirmé.** | Une activité dont l'envoi APNs échoue est mise en **pause** (15 s, doublée à chaque échec, 5 min au plus) et ne prend plus de place pendant ce temps. Test d'intégration : 205 activités en échec avant une bonne ; la bonne passe au tour suivant. |
| P2 | Le plafond ne couvre pas l'import des matchs, et il vaut par instance | **Confirmé, accepté.** | Écrit dans DEPLOIEMENT, ARCHITECTURE et SECURITE : le plafond est **par instance** ; l'import des matchs (une lecture par lieu toutes les 10 min) reste hors plafond, sa charge est négligeable. Un limiteur partagé entre instances n'a de sens qu'avec une limite écrite de Flaix. |
| P2 | Lecture paginée sans index dédié | **Confirmé.** | Index `(status, id)` sur `live_activities_flaix` (migration `20261130d_index_live_activities_flaix`). |

## Ce qui n'est pas fait

- **Annuler côté serveur une demande abandonnée par le téléphone** : la
  requête HTTP n'est pas suivie jusqu'au limiteur. La borne de 5 s d'attente
  en limite l'effet.
- **Un test de charge** : toujours aucun (ni Flaix, ni recette). Les chiffres
  de capacité restent théoriques, comme la revue le dit.

## Vérifications réellement lancées (30/11)

- Serveur : typage, lint, Jest **1303/1303** (puis 1304 avec le dépôt d'images).
- Intégration (PostgreSQL 18 + Redis 7) : **30 suites, 248/248** (1 nouveau test).
- `pnpm db:verifier` : toutes les migrations rejouées, dont l'index.
