# Compte rendu — Affluence : l'accueil allégé, partagé, affiché tout de suite ; images sur R2

- **Date :** 01/12/2026
- **Agent / développeur :** Claude Code (Opus 5.5)
- **Commit(s) :** 1.7.107 à 1.7.116 (`585d6ae` … `bb5f759`)
- **Bug / décision liés :** ADR-0019 (dépôt d'images), audits Codex du 01/12 (R2 réel, charge à 2 000 ouvertures)
- **Statut :** TERMINÉ côté code ; mesures sur une préproduction NON faites (pas de préproduction).

## Objectif
Rémi : « alléger l'application, la connexion et la lecture dans un lieu à forte
affluence », sans changer l'expérience et sans risque pour le lien de commande
Flaix.

## Avant
Banc Codex : ~11 s au p95 pour afficher les lieux à 2 000 ouvertures ; la
recherche large tombait. Le dépôt d'images était branché sur `r2.dev`
(limité, sans cache Cloudflare).

## Cause
Confirmée par mesure : la liste de l'accueil calculait et envoyait le
calendrier de chaque lieu (75 % du poids), et la refaisait pour chaque
téléphone.

## Ce qui a été fait
- 1.7.107-1.7.110 : stockage éprouvé au démarrage (`/ready`), noms Cloudflare acceptés, reprises du contrôle ; domaine d'images `breakeat-media.com` relié à R2.
- 1.7.111 : liste sans calendrier, recherche bornée.
- 1.7.112 : la même liste pour tout un stade (sans lien personnalisé ; le lien de COMMANDE reste personnalisé au moment de commander) ; copie locale des lieux ; démarrage décalé.
- 1.7.113 : l'accueil attend la position au lieu de demander une liste vide (elle effaçait la copie) ; premier chargement sans délai. Puis (« ce n'est pas direct lorsque j'appuie sur le lieu ») : la fiche du lieu se prépare au toucher et se garde 10 min (`lib/lieu-en-memoire.ts`) ; les blasons Wikimedia originaux partent en miniature vérifiée (`common/helpers/image-legere.ts`, Nice 1,5 Mo → 73 Ko).
- 1.7.116 (audit Codex « ouverture et réseau ») : la fiche d'un lieu préparée une fois pour tous (banc ~690 → ~4 200 req/s) ; préchargement d'images borné à la première vue ; banc `calendrier`/`flaix` corrigé. App publiée le 01/12 : 1.1.5 `e8b1a4b2`, `1.1.4 · ios` `3cb7cba0`, `1.1.3 · android` `18098024`.

## Fichiers
- Créés : `apps/mobile/src/lib/lieu-en-memoire.ts`, `backend/src/common/helpers/image-legere.ts` (+ tests), `apps/mobile/src/lib/lieux-recents.ts`, `apps/mobile/src/lib/demarrage-decale.ts` (+ tests), `backend/src/modules/images/etat-stockage.ts` (+ test).
- Modifiés : `backend/src/modules/venues/public-venues.controller.ts` (+ tests), `backend/src/modules/images/images.service.ts`, `apps/mobile/App.expo.tsx`, `apps/mobile/src/screens/venue-discovery.screen.tsx`.

## Base de données
Aucune migration.

## Tests
| Quoi | Commande | Résultat |
|---|---|---|
| Serveur | Jest | 1347/1347 |
| Intégration | `pnpm test:integration` | 248/248 |
| App | Jest, `tsc`, lint | 251/251 |
| Banc local | `banc-de-charge/tirer.js`, avant/après en alternance | ×2 (1.7.111) puis ×10 (1.7.112) |

**Pas lancé** : banc sur une préproduction ; essais sur téléphone et réseau de stade réel.

## Documentation mise à jour
CHANGELOG, ROADMAP, REPRISE, manuel, carte du code, architecture, sécurité, déploiement, tests, design system, agents, réponses aux audits, Word, SOMMAIRE.

## Risques restants
Blasons lourds pris sur d'autres sites (Chamonix 413 Ko, Bordeaux 250 Ko) : à redéposer par la console. La liste partagée a 15 s de retard au plus sur l'ouverture de la commande (affichage seulement ; la commande est tranchée par le serveur au moment de commander). La copie locale peut montrer un « Ouvert » vieux de quelques secondes, le temps que le serveur réponde.
