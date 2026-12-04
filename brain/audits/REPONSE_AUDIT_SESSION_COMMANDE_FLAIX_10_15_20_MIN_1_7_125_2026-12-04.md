# Réponse à l'audit Codex — parcours de commande Flaix après 10, 15 et 20 minutes (1.7.125)

**Date :** 04/12/2026 · **Réponse :** Claude Code, à la demande de Rémi.

## « Risque restant sur réseau médiocre » — exact, et plus large : corrigé en 1.7.126

| Constat | Corrigé |
|---|---|
| `renouveler()` sans délai ni reprise ; une panne (réseau, 5xx, pas de réponse) rendait `null`, et `req()` effaçait la session | Trois issues : `ok`, `refuse` (400/401/403, seule cause de déconnexion), `panne`. Délai de 10 s par essai, deux essais à 1,5 s d'écart. Sur panne, la session est gardée et l'appel lève une erreur 503 réessayable (« Connexion instable : réessaie dans un instant. »). Le paiement n'est jamais rejoué : seule la requête d'origine l'est, une fois, après un renouvellement réussi. |
| **Ajouté** : la rotation côté serveur supprimait l'ancien jeton avant la réponse. Une réponse perdue laissait l'app avec un jeton mort — son essai suivant recevait 401, même déconnexion | Délai de grâce de 60 s (`GRACE_ROTATION_MS`, ADR-0020) : le même jeton se rejoue pendant 60 s, puis est refusé. Révocations inchangées. |

## Le reste

| Point | Suite |
|---|---|
| Pas de test sur `req()` avec 401 / rotation / second essai | Ajouté : `apps/mobile/src/lib/__tests__/renouvellement-session.test.ts` (succès, panne, 502 puis succès, refus). |
| Pas de test monté de `App.expo.tsx`, ni du planificateur `SurveillanceCommandesFlaixService` | Toujours vrai ; noté. |
| « Le changelog marque 1.7.125 pas encore publié » | Écrit avant la publication : 1.7.125 est publiée depuis le 04/12 (1.1.5 `d776c906`, `1.1.4 · ios` `a19cb429`, `1.1.3 · android` `a8e3d704`). |
| Essais à 10, 15 et 20 minutes sur l'app installée | D'accord, c'est le test qui reste (après publication de 1.7.126). |

## Tests

App 293/293 (36 suites) ; serveur 1355/1355 (100 suites) ; intégration 248/248 sur une base neuve créée pour l'occasion puis supprimée ; `tsc` (dont `tsconfig.tests.json`), ESLint.
