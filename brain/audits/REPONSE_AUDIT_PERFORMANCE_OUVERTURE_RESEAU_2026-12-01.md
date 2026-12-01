# Réponse à l'audit Codex « Performance — ouverture, découverte et réseau » (01/12/2026)

- **Rapport :** [`AUDIT_PERFORMANCE_OUVERTURE_RESEAU_2026-12-01.md`](AUDIT_PERFORMANCE_OUVERTURE_RESEAU_2026-12-01.md) (production vérifiée : `818398a`, 1.7.114).
- **Réponse :** Claude Code, le 01/12/2026. Livraison : **1.7.116**.

## Le constat le plus utile, hors de la liste des retours

Le tableau de mesures montre que **1 000 ouvertures immédiates de la fiche d'un
lieu** ne passaient qu'à 60-70 %. La cause est dans le code : la fiche
(`GET /public/venues/:id`) était recalculée pour chaque téléphone (calendrier,
lien personnalisé), alors que la liste ne l'est plus depuis 1.7.112.

**Corrigé (1.7.116)** : la fiche est préparée une fois par lieu et par niveau
d'accès, partagée 15 s, sans donnée personnelle (lien Flaix nu — la commande
passe par la route de commande, qui le personnalise, comme dans l'app depuis
le 30/10) ; seule la distance est recalculée. Banc local, avant/après en
alternance, 50 clients, 3 tours : **~690 → ~4 200 req/s, p95 ~87 → 17 ms** ;
au 3e tour, l'ancienne version ne servait que 84 % des demandes, la nouvelle
100 %.

## Retours

| Retour | Suite |
|---|---|
| **P1** — Préchargement d'images de toute la saison | **Corrigé (1.7.116)** : photo, logo, affiche du prochain match et blasons des 8 prochains matchs ; plus aucun match joué. Les autres images se chargent quand l'écran les montre. |
| **P2** — Rendu initial bloqué par les polices et la session | Retenu, pas maintenant : à mesurer sur téléphone d'abord (même avis que Codex). |
| **P2** — Fiche en mémoire, pas sur disque | Retenu, pas maintenant : la fiche partagée côté serveur (ci-dessus) rend le premier toucher bien plus rapide ; une copie sur disque se décidera après mesure sur téléphone. |
| **P2** — Le scénario `calendrier` du banc ne visait pas la fiche | **Corrigé** : il vise `GET /public/venues/:id`. Le scénario `flaix` était aussi cassé depuis 1.7.111 (il cherchait la saison dans la liste) : il la lit dans la fiche (`trouverCible`). |
| **P2** — Accès privés gardés 15 s | **Assumé et documenté** : un retrait de groupe peut rester visible 15 s. Ces événements ne sont qu'affichés ; le contrôle d'accès de la commande est fait à part. |
| **P2** — Caches par instance | Exact, déjà noté (ARCHITECTURE, REPRISE) : une seule instance aujourd'hui ; Redis seulement si une préproduction montre la base comme goulot. |
| Limites (préproduction, téléphones, réseau de stade, en-têtes d'une vraie image) | Inchangées : décision et coût d'une préproduction chez Rémi ; en-têtes R2 à mesurer au premier dépôt réel. |

## Hors périmètre de l'audit

Les changements non validés vus pendant l'audit (`historique-ventes.ts`,
`backoffice.service.ts`, `.env.example`) sont la livraison 1.7.115 (ventes de
l'ancienne plateforme dans le tableau de bord), poussée depuis.
