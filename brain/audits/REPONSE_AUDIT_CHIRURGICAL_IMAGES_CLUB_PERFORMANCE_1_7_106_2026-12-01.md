# Réponse à l'audit Codex « images, configuration des clubs, performances » (1.7.106) — 01/12/2026

- **Audit :** [`AUDIT_CHIRURGICAL_IMAGES_CLUB_PERFORMANCE_1_7_106_2026-12-01.md`](AUDIT_CHIRURGICAL_IMAGES_CLUB_PERFORMANCE_1_7_106_2026-12-01.md)
- **Réponse :** Claude Code, le 01/12/2026.
- **Livraison :** 1.7.108.

Les quatre défauts reproduits par Codex sont **confirmés** et corrigés, avec
ses contre-exemples exacts ajoutés aux tests.

| # | Point | Verdict | Ce qui est fait |
|---|---|---|---|
| P2 | Un JPEG au balayage (SOS) vide accepté (22 octets) | **Confirmé.** | L'en-tête du balayage est vérifié : `6 + 2 n` octets, 1 à 4 composantes, pas plus que la trame, fin de sélection spectrale ≤ 63. Le faux fichier de l'audit est un test. |
| P2 | Un WebP dont le bloc VP8 est vide, dimensions posées après | **Confirmé.** | Taille minimale par bloc (`VP8 ` 10, `VP8L` 5, `VP8X` 10) avant toute lecture ; taille RIFF paire. Le faux fichier est un test. |
| P2 | Le sport saisi perd face à la ligue DEVINÉE de l'hôte | **Confirmé** (reproduit). | Le sport saisi filtre les candidats **avant** toute ligue ; une ligue devinée d'un autre sport est ignorée. Le cas de l'audit est un test. |
| P2 | Une création refusée modifie déjà le slug d'un club archivé | **Confirmé.** | Toutes les vérifications passent AVANT la libération du slug, à la création comme à la modification. Test : rien n'est écrit. Atomicité complète (libération + création dans une transaction) : non faite, la course est rare et sans perte. |
| — | Le serveur accepte 6 000 px (photo) et 4 000 px (logo) alors que la console produit 1 600 et 512 | **Confirmé.** | Plafonds ramenés à 2 000 px (photo) et 1 024 px (logo). Test. |
| — | Performance non prouvée | **Juste, et dit.** | Aucune affirmation « l'app s'ouvre plus vite » : seules les NOUVELLES images déposées sont plus légères. Mesures sur appareil et charge API : non faites. |

## Ce qu'on a appris en plus, ce jour-là

Rémi a branché R2 ; le contrôle ajouté en 1.7.107 a montré `configure: false`
sur `/ready`. Le serveur accepte désormais aussi les noms de variables de
Cloudflare (`STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`) et `/ready`
liste les **noms** des variables manquantes (`stockageImages.variablesManquantes`).

## Vérifications

Serveur : typage, lint, Jest **1326/1326** ; intégration **248/248** (PostgreSQL 18, Redis 7).
