# Réponse à l'audit Codex du 29/11/2026 — charge, connectivité, sécurité

- **Audit :** `AUDIT_CODEX_CHARGE_CONNECTIVITE_SECURITE_2026-11-29.md` (base
  `5d5f35d`, 1.7.87).
- **Répondu par :** Claude Code, le 29/11/2026. Corrections livrées en 1.7.88.

Chaque constat a été relu dans le code et, quand c'était possible, mesuré sur
la production, en lecture seule (`/ready`, `GET /api/v1/public/venues`).

## Corrigé en 1.7.88

| Constat | Verdict | Fait |
|---|---|---|
| Démarrage raté absorbé par le filet `unhandledRejection` (P2) | **Confirmé, et plus grave que P2.** La base se connecte dans `onModuleInit`, donc pendant `listen`, hors de la zone où Nest arrête le processus. Base injoignable au redémarrage ⇒ un processus vivant qui n'écoute rien, que Railway ne relance pas. | `demarrerOuQuitter` (`common/helpers/demarrage.ts`) : journalise et sort en code 1. Test unitaire, plus un essai réel : serveur compilé lancé sur une base injoignable → « Démarrage impossible… P1001 », **code de sortie 1** (BUG-2026-060) |
| Next.js 15.5.28 : trois avis modérés (P1) | Confirmé | admin, back-office, opérateur en **15.5.29** ; les trois `next build` passent |
| `effect@3.21.0` via `@prisma/config`, avis high GHSA-7589-6fvf-x4pw (P1) | Confirmé. Danger réel faible : outils de migration, pas le chemin d'une commande | Forcé en `^3.22.1` (3.22.5) dans `pnpm-workspace.yaml`, en restant en 3.x. `pnpm audit --prod` : 23 → **19 avis, 0 high non ignoré** |
| 12 `no-non-null-assertion` dans `flux-matchs-flaix.spec.ts` (P3) | Confirmé | Remplacées par une aide `lu()` qui fait échouer le test si le flux est illisible |
| Commentaire contradictoire en tête de `App.expo.tsx` (P3) | Confirmé — il disait l'inverse de CLAUDE.md § 7 | Réécrit : `App.expo.tsx` est l'app réelle sur toutes les plateformes |

## Réfuté ou déjà réglé en production

| Constat | Mesure |
|---|---|
| Pas de compression HTTP ; découverte à 255 Ko | En production, Railway compresse déjà : `Content-Encoding: gzip`, 1 388 → 686 octets. Les 255 Ko venaient de la base d'essai (50 lieux, 1 950 événements) ; la réponse réelle fait 1,4 Ko |
| Limiteur en mémoire si Redis absent | `/ready` en production : `redis.configure: true`, `compteursPartages: true`, `plusieursInstances: true`. Fermé |
| `trust proxy = 1` à confirmer | Railway place un seul relais devant le service : correct |

## Fait ensuite, en 1.7.90 (même jour)

| Constat | Fait | Mesure |
|---|---|---|
| Aucune reprise des lectures | `reprise-lecture.ts` : GET seulement, 2 reprises (~0,5 s puis ~1,5 s, ±25 %), sur erreur réseau et 502/503/504 ; jamais une écriture, un délai dépassé, un 429 | 7 tests |
| 13 Mo de polices | Imports graisse par graisse et famille par famille | Export Android **17,3 → 7,3 Mo**, 61 → 13 polices ; rendu vérifié sur l'export web |
| Débit plat de la recherche des lieux | Le rayon filtre AVANT la projection ; sans position ni recherche, rien n'est lu | Banc, scénario `proche` : **22 → 112 req/s, p50 2,35 s → 0,38 s** |

L'app attend sa mise à jour à distance (accord de Rémi).

## Retenu, pas encore fait (état d'origine, voir ci-dessus pour les trois premiers)

- **Aucune reprise des lectures sur coupure (P2 dans l'audit, P1 pour nous).**
  Confirmé : `query-client.ts` règle des reprises TanStack Query, mais aucun
  écran n'utilise `useQuery`/`useMutation` ; le client `fetch` maison ne
  reprend rien. La 4G d'un stade à la mi-temps est exactement ce cas. À faire :
  2 reprises espacées pour les GET seulement, jamais pour une commande ni un
  paiement. Demande une mise à jour à distance (accord de Rémi).
- **13 Mo de polices exportées.** Cause probable : imports de paquets entiers
  (`@expo/vector-icons`, `@expo-google-fonts/inter`…), qui embarquent toutes
  les graisses. Importer seulement les 11 styles utilisés ; Bebas Neue et
  Fredoka semblent inutilisées.
- **Débit plat vers 35 req/s quel que soit le nombre de clients** : une limite
  fixe d'environ 30 ms par recherche de lieux (calcul de l'événement en cours
  de chaque lieu). Vaut un profilage ciblé de `/public/venues`. Mais le vrai
  pic, c'est la commande à la mi-temps (paiement, temps réel, opérateur), que
  l'audit n'a pas testé : un banc ciblé sur ce parcours est plus utile qu'une
  préproduction complète pour l'instant.
- **Deux recherches à l'ouverture** : confirmé, mais la première (sans
  position) renvoie `[]`, 2 octets. Surtout un clignotement : faible.
- **Écran vide pendant le chargement des polices et de la session** : à
  mesurer sur un vrai téléphone.

## Tests lancés avant le push

- Serveur : `pnpm run typecheck`, lint des fichiers touchés, `jest`
  **1259/1259**.
- Essai réel du démarrage raté (ci-dessus). Comparaison avec l'ancien
  comportement non rejouée : le blocage d'avant se déduit de la lecture du
  code (Nest et `onModuleInit`).
- admin 33/33, back-office 24/24, opérateur 34/34 ; `next build` des trois en
  15.5.29.
- App : changement de commentaire seulement, ni test ni mise à jour à distance.
