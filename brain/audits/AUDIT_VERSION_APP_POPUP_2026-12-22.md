# Audit du contrôle de version et de la fenêtre de mise à jour — 22/12/2026

## Verdict pour ce soir

Le réglage actuellement renvoyé par le endpoint public de production ne bloque ni iOS ni Android : pour la build 1.1.6, les deux plateformes répondent `a_jour`, avec `versionMinimale: null` et `versionConseillee: 1.1.6`. Les versions 1.1.5 et 1.1.3 sont `conseillee` sur iOS et Android, jamais `obligatoire`.

Donc **cette fenêtre ne doit pas empêcher les clients utilisant ces versions de commander ce soir**. Les anciennes versions peuvent voir une proposition de mise à jour, mais elles peuvent la fermer avec « Plus tard ». Cela ne certifie pas le parcours de commande en général, seulement l’absence de blocage par ce réglage de version au moment de la vérification.

## Fonctionnement vérifié dans le code

- La décision est séparée par plateforme et compare la version native de la build, pas le numéro JavaScript d’EAS Update (`backend/src/modules/version-app/regles-version-app.ts`, `apps/mobile/src/lib/version-app.ts`).
- Une version « conseillée » affiche « Mettre à jour » et « Plus tard ». « Plus tard » masque la fenêtre et enregistre le choix pour ne pas la reproposer pendant trois jours pour cette version.
- Une version « obligatoire » n’a pas de croix ni de « Plus tard ». Sur Android, le bouton Retour ne ferme pas non plus la fenêtre. L’unique échappatoire est « J’ai une commande en cours » : elle masque la fenêtre 30 minutes et ouvre « Mes commandes ».
- Si l’API de version ne répond pas ou si le réseau est indisponible au démarrage, l’application garde une décision nulle et ne bloque pas. Sur le web, le contrôle ne s’affiche pas.
- L’administrateur peut régler la version minimale dans le back-office; la validation refuse une version mal formée ou une minimale supérieure à la conseillée. La configuration doit rester minimale vide tant qu’une build n’est pas effectivement disponible dans le store.

## Limites à garder en tête

- Le contrôle est côté application, pas côté API de commande. Il informe et peut bloquer l’interface des builds qui contiennent cette garde; ce n’est pas un verrou serveur universel.
- Une build très ancienne qui ne reçoit pas cette mise à jour JavaScript ne peut pas afficher la fenêtre. Le dépôt le note dans l’ADR-0025.
- Sans réglage minimal en production, tous les clients déjà capables d’utiliser le parcours restent libres de continuer; ce mécanisme ne garantit pas que toutes les commandes réussiront pour d’autres raisons (réseau, paiement, lieu fermé, etc.).
- Une version conseillée n’assure pas à elle seule que la version est déjà disponible pour chaque région ou compte de store. Comme le mode est non bloquant, ce cas ne devrait pas empêcher une commande.

## Tests réellement lancés

- Règles backend (`regles-version-app.spec.ts`, `version-app.service.spec.ts`) : **9/9 tests passés**.
- Règles mobile et composant de fenêtre (`version-app.test.ts`, `mise-a-jour-app.test.tsx`) : **7/7 tests passés**.
- Les tests vérifient le mode obligatoire/conseillé, l’absence de blocage sans décision, le report de trois jours, le lien store et l’action « J’ai une commande en cours ».

J’ai interrogé en lecture seule le endpoint public de production pour iOS/Android en 1.1.6, 1.1.5 et 1.1.3. Aucun réglage n’a été modifié. Je n’ai pas vérifié la disponibilité de la build 1.1.6 dans les stores et n’ai pas lancé de commande.
