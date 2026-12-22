# Réponse à l'audit chirurgical des développements du 22/12/2026

Audit : `AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-12-22.md`. Mené pendant que les
lieux d'essai réglables (1.7.184) étaient en cours d'écriture : ses constats
« locaux » décrivent un travail inachevé à cet instant.

| # | Constat | Réponse |
|---|---|---|
| 1 | Aucun endpoint ni écran pour régler les lieux d'essai | **Fait** avant livraison : `GET /backoffice/organizations/:id/lieux-essai`, `PATCH /backoffice/venues/:id/essai` (super admin), carte « Lieu réel ou lieu d'essai » dans le **back-office** (`apps/backoffice`, page d'un club — l'audit cherchait sous `apps/admin`, la console des clubs, qui ne doit pas l'avoir) |
| 2 | Un repère Flaix partagé par deux lieux aux dates différentes : la dernière lecture écrase l'autre | **Juste, corrigé** : `noterRepere` — « encore à l'essai » l'emporte, sinon la date la plus tardive, quel que soit l'ordre ; test unitaire dans les deux ordres |
| 3 | Non déployé, ne pas l'annoncer actif | Vrai à l'instant de l'audit. Livré en 1.7.184 ; la mise en ligne est vérifiée (CI, `/health`) avant d'être annoncée |
| — | Mise à jour des téléphones (« En préparation ») à publier | Publiée le 22/12 avec l'accord de Rémi (voir CHANGELOG 1.7.184) |
| — | Page du proche : pas de pause en arrière-plan ni de temporisation ; libellé de `RECOVERED` | Déjà noté, à trancher par Rémi (REPRISE) |
| — | Avis sans pagination | Déjà noté (REPRISE, réponse à l'audit CA/avis) : « Voir plus » proposé |
| — | Pas d'essai de bout en bout réel | Juste : un essai supervisé sur un lieu d'essai reste à faire avec Rémi |
