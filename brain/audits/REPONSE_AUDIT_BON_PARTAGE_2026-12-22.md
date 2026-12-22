# Réponse à l'audit du bon partagé du 22/12/2026 (Claude)

- **Audit :** `AUDIT_BON_PARTAGE_2026-12-22.md`, code audité `fca477f` (1.7.180). Il porte sur notre code seulement : rangé dans Git avec cette réponse.
- **Réponse :** Claude Code, 22/12/2026, à la demande de Rémi (« Je te laisse regarder et corriger »)
- **Livré en :** 1.7.181 (BUG-2026-100) — serveur seulement, aucune mise à jour de l'app

## Verdict

Audit juste, et honnête sur ce qu'il n'a pas mesuré (la charge). Les deux
points P2 sont confirmés à la lecture du code et corrigés ; un troisième, voisin
du premier, est corrigé avec eux.

## Constat par constat

| # | Constat | Vérifié | Réponse |
|---|---|---|---|
| P2 | Pas de `Cache-Control` sur `GET /public/bons/:code` | **Confirmé** | **Corrigé** : `private, no-store`, tenu par un test du contrôleur |
| P2 (suite) | Le code est dans le chemin, qui peut être journalisé | **Confirmé, et plus large** : sur une erreur 500 imprévue, le filtre d'exceptions écrivait l'adresse complète — le code du bon, mais aussi le **jeton d'une commande Flaix** (`/flaix/commandes/<jeton>/…`), le code d'une addition partagée, d'une carte VOLT, d'un parrainage | **Corrigé** : `cheminSansSecret` masque ces segments et retire la chaîne de requête (testé). Le journal d'accès de Railway (hors de notre code) garde, lui, les chemins : à Rémi d'en vérifier la durée de rétention s'il le souhaite |
| P2 | Flaix muet ou file pleine → « Commande introuvable » | **Confirmé** : `pourEmail` rend `indisponible: true` et une liste vide, que la route du bon ne lisait pas | **Corrigé** : 503 « Impossible de préparer le lien pour le moment. Réessaie dans un instant. » (l'app affiche la phrase du serveur) ; 404 seulement quand Flaix a répondu sans cette commande |
| P2 (étude) | Éviter l'appel à Flaix pour réémettre un lien | D'accord | **Fait** : un lien déjà donné à ce client se rend sans lire la liste Flaix. La PREMIÈRE création la lit toujours : le suivi en base ne garde ni le nom du lieu ni les articles, et c'est elle qui prouve que la commande est au client |
| — | Charge de la page publique (4 lectures/min/page), reprise après panne | D'accord, non mesuré | **Proposé à Rémi, pas fait** : pause quand l'onglet est caché, 15 → 30 → 60 s après une erreur. Changement de la page web (et du code de l'app) |
| P3 | `RECOVERED` lu « Commande envoyée » | Confirmé | **À trancher par Rémi** (règle métier) : état d'incident d'où la commande repart. Rien changé |

## Tests

Serveur **1516 / 122** (8 nouveaux : en-tête de cache, chemin masqué, lien
déjà donné sans appel à Flaix, 503 quand Flaix est muet, 404 quand il a
répondu sans la commande), `pnpm run typecheck`, lint des fichiers touchés.
L'intégration n'a pas été relancée en local : ni le schéma ni un constructeur
n'a changé ; la CI la rejoue sur `main`.
