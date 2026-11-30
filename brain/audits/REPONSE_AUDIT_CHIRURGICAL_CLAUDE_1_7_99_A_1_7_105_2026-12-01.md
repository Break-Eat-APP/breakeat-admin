# Réponse à l'audit chirurgical Codex 1.7.99 → 1.7.105 — 01/12/2026

- **Audit :** [`AUDIT_CHIRURGICAL_CLAUDE_1_7_99_A_1_7_105_2026-12-01.md`](AUDIT_CHIRURGICAL_CLAUDE_1_7_99_A_1_7_105_2026-12-01.md)
  (révision `5019d28`).
- **Réponse :** Claude Code, le 01/12/2026, à la demande de Rémi.
- **Livraison :** 1.7.106.

Codex confirme les cinq correctifs Flaix de 1.7.102. Chaque nouveau point a
été relu dans le code ; tous sont **confirmés**, et corrigés sauf deux
(dits plus bas).

| # | Point | Verdict | Ce qui est fait |
|---|---|---|---|
| P1 | Les droits du club vérifiés APRÈS la lecture du fichier (5 Mo en mémoire pour n'importe quel compte) | **Confirmé.** | Un garde (`GestionnaireDuClubGuard`) vérifie le rôle, relu en base, **avant** l'intercepteur qui lit le fichier — Nest exécute les gardes d'abord. Le service le revérifie. Et **30 dépôts par 10 minutes par compte** (la limite par IP est très haute à cause des stades). 4 tests. |
| P2 | Un faux JPEG de 12 octets accepté | **Confirmé** (reproduit en test). | Le serveur vérifie la **structure entière** sans décoder : JPEG (chaque segment dans les bornes, trame complète `8 + 3n`, des données après SOS, `FF D9` final) ; PNG (chaque bloc dans les bornes, **CRC de chaque bloc**, IHDR premier, un IDAT, IEND exactement à la fin) ; WebP (taille RIFF = taille du fichier, signature du bloc). 6 tests de fichiers malformés, dont celui de l'audit. **Pas de décodage complet** : il réintroduirait une bibliothèque d'images au serveur (`sharp`, failles connues) ; l'image n'est jamais ouverte par le serveur, seulement servie aux téléphones. |
| P2 | Stockage réel et accès public non validés | **Confirmé, hors de portée sans compartiment.** | Essai complet dès que Rémi a créé R2 : dépôt, lecture anonyme de l'adresse, `Content-Type`, cache, rotation des clés. Liste dans DEPLOIEMENT. |
| P2 | Sport et ligue peuvent se contredire, et la ligue gagne | **Confirmé.** | Le serveur **refuse** une ligue connue d'un autre sport (« La ligue « Ligue 1 » est une ligue de football, pas de hockey sur glace »), à la création comme à la modification (valeurs d'après l'écriture). Si la paire existe déjà, `trouverBlason` **ignore la ligue** : le sport gagne. Les consoles vident la ligue quand le sport change pour un autre. Tests serveur et consoles. |
| P2 | Complétion des blasons : écriture non conditionnelle | **Confirmé.** | `updateMany` avec `opponentLogoUrl: null` dans la condition ; seules les lignes réellement écrites sont comptées. 2 tests. |
| — | Détourage : un logo vide après retrait du fond | **Confirmé.** | Erreur claire dans la console (« Il ne reste rien du logo… décoche « Retirer le fond » »), plus d'image vide déposée. Un logo dont la forme touche le fond reste un risque : l'aperçu le montre, la case se décoche. |
| P3 | Le repli en initiales garde son rond en mode « sans rond » | **Confirmé, gardé exprès.** | Une lettre seule, sans fond, se perd dans la liste ; le disque gris dit « pas de blason ». Le commentaire est précisé. |
| P3 | Favori vide pendant la mesure, ou si l'image ne charge pas | **Confirmé.** | L'initiale du lieu dans son rond pendant la mesure, et si l'image échoue (`onError`). |

## Ce qui n'est pas fait

- **Le décodage complet** des images (voir P2) : choix assumé.
- **L'essai réel sur R2** : attend le compartiment.
- **La pause des Live Activities en mémoire** repart à zéro au redémarrage :
  accepté (au pire, quelques essais APNs de plus après un déploiement).

## Vérifications réellement lancées (01/12)

- Serveur : typage, lint, Jest **1316/1316** (dont 22 nouveaux).
- Intégration (PostgreSQL 18 + Redis 7) : **30 suites, 248/248**.
- Dashboard 50/50, back-office 41/41, app 238/238 ; `tsc` et lint partout.
