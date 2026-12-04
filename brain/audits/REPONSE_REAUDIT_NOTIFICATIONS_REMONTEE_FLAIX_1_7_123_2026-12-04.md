# Réponse au réaudit Codex — notifications et remontée Flaix (1.7.123)

**Date :** 04/12/2026 · **Audit :** `REAUDIT_NOTIFICATIONS_REMONTEE_FLAIX_1_7_123_2026-12-04.md` · **Réponse :** Claude Code, à la demande de Rémi (« corrige les deux points de Codex »).

## Les deux réserves précédentes, retirées

Pris note : les branchements d'`App.expo.tsx` sont reconnus, la correction 1.7.123 jugée cohérente.

## Point 1 — l'effet `[token]` se relance à chaque renouvellement : **exact, corrigé (1.7.125)**

L'effet de connexion suit désormais le compte connecté (`session = token ? (user?.id ?? 'connecte') : null`, dépendance `[session]`). Un renouvellement de session (nouveau jeton d'accès, même compte) ne relance plus la visite `LOGIN`, l'envoi des favoris, la relecture de la cloche ni la recréation des écouteurs. Connexion, déconnexion et changement de compte le relancent toujours ; le changement de compte réinscrit donc toujours le jeton push pour le nouveau compte (`changerDeComptePush` puis l'effet). La statistique de fréquentation `LOGIN` était gonflée d'environ une visite par quart d'heure d'usage : BUG-2026-082.

## Point 2 — `apps/mobile/PREVIEW.md` contredit l'entrée réelle : **exact, corrigé**

La page dit maintenant que `index.expo.js` → `App.expo.tsx` est l'app réelle sur toutes les plateformes, et que `index.js`/`App.tsx`/`root-navigator.tsx` ne sont jamais livrés. Aucun autre document ne répétait l'erreur (recherche faite).

## Le reste

| Point | Suite |
|---|---|
| Pas de test qui monte `App.expo.tsx` | Exact ; le comportement de l'effet est vérifié à la lecture. Un test de rendu de l'entrée demanderait de simuler polices, navigation et magasins : à envisager si l'effet grossit encore. |
| Pas de test dédié à `relancerNotes()` | Noté pour une prochaine passe côté serveur. |
| Compteurs brut/converti de la lecture Flaix | D'accord ; à ajouter sans journaliser l'e-mail ni le jeton si un nouveau « 0 commande » apparaît. |
| Essai réel sur iPhone | D'accord, c'est la vérification qui reste. 1.7.124 est publiée ; 1.7.125 attend l'accord de Rémi. |

## Tests

App 289/289 (35 suites), `tsc`, ESLint `src/` et `App.expo.tsx`. Rien de vu sur téléphone.
