# Réponse à l'audit de suivi Codex du 29/11/2026 — corrections et rapidité

- **Audit :** `AUDIT_SUIVI_CORRECTIONS_CLAUDE_PERFORMANCE_2026-11-29.md` (base
  `b5bb2d13`, 1.7.90).
- **Répondu par :** Claude Code, le 30/11/2026. Corrections livrées en 1.7.91.

L'audit ne relève aucune régression. Chaque constat a été relu dans le code.

## Corrigé en 1.7.91

| Constat | Verdict | Fait |
|---|---|---|
| P1 — recherches obsolètes de l'écran des lieux | **Confirmé** : ni annulation ni numéro ; la réponse de « ga » arrivée après celle de « gap » l'écrasait | `lib/derniere-requete.ts` : lancer une recherche annule la précédente et lui donne un numéro ; une réponse qui n'est plus la dernière est ignorée ; l'écran quitté annule tout. Branché dans `venue-discovery.screen.tsx`, `apiSearchVenues` accepte un signal. 3 tests (dont les réponses inversées A/B) |
| P2 — corps 502/503/504 non libéré avant reprise | Confirmé | `liberer()` annule le flux quand le moteur en a un. Test |
| P2 — pause de reprise non annulable | Confirmé | La pause écoute le signal de l'écran : elle s'arrête net, rien ne repart. Test |
| P2 — toute `Error` traitée comme coupure réseau | Confirmé | Seule `TypeError` (l'erreur réseau de `fetch`) est reprise. Test |
| Exclusions `ignoreGhsas` sans raison ni date | **À moitié** : les raisons existaient depuis le 12/11 (workflow `audit-dependances.yml`, BUG-2026-016), mais rien ne les signalait à côté de la liste | Raisons, décideur et date de réexamen (au plus tard le 01/03/2027) écrits dans `pnpm-workspace.yaml` |

**Trouvé en corrigeant** : `fetchAvecDelai` abandonnait le délai de 15 s
dès qu'une lecture portait son propre signal. Inoffensif jusqu'ici (aucun
appelant n'en passait), mais la recherche annulable l'aurait perdu. Les deux
coupent maintenant la même requête ; une annulation reste une annulation, pas
un « délai dépassé ». 2 tests.

## Retenu, pas maintenant

| Constat | Raison |
|---|---|
| Filtre de proximité en SQL (boîte géographique, index) | 4 lieux en production ; 0,38 s au banc à 50 lieux. À reprendre avec un banc à 500 lieux quand le catalogue approchera quelques centaines |
| Recherche par nom non paginée | Décision produit : ne pas cacher un club cherché par son nom. Sans objet à 4 lieux |
| Temps d'ouverture réel (polices, session, premier écran) | Demande un vrai téléphone et une instrumentation : à la prochaine build |
| Pages « mot de passe oublié » dupliquées | Sans risque ; à mettre en commun si l'une doit changer |
| Recette complète du mot de passe oublié | À faire par Rémi avec sa vraie adresse (code reçu, cinq erreurs, sessions fermées) |
| Rapport de poids de l'export à chaque version | Utile ; à brancher sur le workflow de build quand on y touchera |

## Tests lancés

App : `tsc` propre, lint des fichiers touchés, Jest **228/228** (27 suites ;
8 nouveaux sur les reprises, le délai et la dernière recherche).
