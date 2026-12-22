# Audit du CA par événement et des avis clients — 22/12/2026

## Périmètre et méthode

Relecture du code local de `backend` et des interfaces `apps/admin` et `apps/backoffice` : calcul CA BreakEat/Flaix, rattachement aux clubs et événements, enregistrement/lecture des notes et commentaires, droits, plafonds de résultats. Aucun changement de code applicatif et aucune écriture en production.

## Conclusion

**Les parcours principaux sont raccordés et les tests unitaires ciblés passent.** Le tableau de bord d’un club additionne le CA BreakEat et les commandes Flaix admissibles. Les cartes d’événements additionnent aussi les commandes Flaix portant un identifiant d’événement correctement rattaché. Les notes BreakEat et Flaix sont servies à la console du club; un écran super-admin regroupe les deux sources.

Je ne peux pas certifier que les chiffres réels de chaque lieu sont justes sans une lecture contrôlée des données de production et une comparaison aux relevés Flaix. Trois limites de code restent à traiter avant de promettre « tous les avis » et des chiffres Flaix homogènes dans tous les rapports.

## Constatations

### 1. CA total et CA par événement — fonction principale présente

- `StatsService.getOrgOverview` agrège les commandes BreakEat payées et non annulées, puis appelle `ventesFlaixDuClub`. La règle Flaix ne compte que les commandes remises, non annulées/remboursées/échouées/expirées, après le 01/12/2026 (ou `VENTES_FLAIX_DEPUIS`) et hors lieux de test.
- Le serveur renvoie la part Flaix distinctement. `apps/admin` l’ajoute au CA TTC, HT et au nombre de commandes affichés, au tableau de bord comme sur la fiche d’événement. Les tests de `avecFlaix` confirment l’addition et le calcul du panier moyen en excluant les montants inconnus.
- Une vente Flaix reliée seulement au lieu, sans identifiant d’événement, contribue au total du club, **pas** à une carte événement. C’est explicitement prévu par l’ADR-0026 et le code; une association au match ne doit pas être devinée.
- Les ventes Flaix ne sont pas incluses dans `getPeriodStats` : les courbes et totaux de l’écran Comptabilité par jour/semaine/mois ne lisent que les commandes `Order` BreakEat. Le total de la vue club peut donc être supérieur à la somme des périodes affichées pour un lieu Flaix. À corriger ou à libeller clairement.

### 2. Avis et commentaires — parcours fonctionnel présent, couverture bornée

- BreakEat accepte une note après retrait de la commande et protège l’unicité par commande (`OrderRating.orderId`). Flaix exige une commande appartenant au client et déjà remise; la note est unique par jeton. Les commentaires sont facultatifs.
- `GET /organizations/:orgId/avis` vérifie l’accès de gestion au club et mêle notes BreakEat et Flaix, avec moyenne, répartition, commentaire, lieu, buvette et numéro de commande. Le jeton Flaix n’est pas renvoyé.
- `GET /backoffice/avis` est réservé au `SUPER_ADMIN` et mêle aussi les deux sources pour la page Avis clients.
- **Limite “tous les avis” :** l’écran global demande une seule page sans pagination. Le service ne lit que les 1 000 plus récents par source puis renvoie au plus 1 000 avis fusionnés. La console d’un club plafonne BreakEat à 500 et ne lit que les 5 000 notes Flaix les plus récentes. Au-delà, des commentaires anciens disparaissent des listes; au-delà de 5 000 notes Flaix, le total/moyenne du club peut aussi être incomplet, car la répartition ne couvre que cet échantillon Flaix.

### 3. Rattachement des avis Flaix — cas ambigu à sécuriser

Le rattachement des ventes Flaix refuse déjà les identifiants externes d’événement ambigus entre plusieurs matchs. Le rattachement des avis est moins strict : `notesFlaixDuClub` peut sélectionner un avis par `evenementFlaix` sans vérifier que cet identifiant appartient exclusivement à un seul club. Si Flaix réutilise ou si l’import duplique un identifiant de match dans deux clubs, la même note peut apparaître dans les deux consoles de club. Le regroupement global utilise également une `Map` qui écrase une association dupliquée.

Ce cas n’est pas démontré en production et dépend de l’unicité effective des IDs Flaix. Pour rendre l’isolation robuste, appliquer ici la même règle que `construireRattachement` des ventes : si plusieurs clubs correspondent à l’identifiant externe, ne pas attribuer automatiquement l’avis; ajouter un test d’intégration de collision.

## Vérifications exécutées

- `backend/src/modules/stats/stats.service.spec.ts` : **15 tests passés**.
- `backend/src/modules/stats/stats.controller.spec.ts` : **2 tests passés**, dont la restriction de la liste globale au super-admin.
- `apps/admin/src/lib/ventes-flaix.spec.ts` : **5 tests passés**.
- `apps/backoffice/src/lib/avis.spec.ts` : **9 tests passés**.
- `backend/test/integration/avis-flaix.int-spec.ts` : **3 tests ignorés**, car `DATABASE_URL_TEST` n’était pas configurée. L’isolation inter-clubs Flaix n’a donc pas été vérifiée contre une vraie base pendant cet audit.

## Suite recommandée

1. Ajouter une attribution stricte et un test de collision d’identifiants Flaix pour les avis.
2. Paginer les avis globalement et par club; calculer les moyennes sur l’ensemble des notes, par agrégation DB.
3. Décider si les périodes de comptabilité doivent inclure Flaix. Si oui, ajouter l’agrégation Flaix aux buckets et un test; sinon afficher explicitement que ces graphes couvrent uniquement BreakEat.
4. Pour valider les valeurs réelles, comparer pour un événement récent le CA et le nombre de commandes affichés avec le relevé Flaix correspondant et les commandes BreakEat, sans créer de commande de test en production.

## Fichiers principaux relus

- `backend/src/modules/stats/stats.service.ts`
- `backend/src/modules/stats/stats.controller.ts`
- `backend/src/modules/flaix/ventes-flaix.ts`
- `backend/src/modules/backoffice/backoffice.service.ts`
- `backend/src/modules/flaix/surveillance-commandes-flaix.service.ts`
- `backend/src/modules/orders/orders.service.ts`
- `apps/admin/src/app/(admin)/dashboard/page.tsx`
- `apps/admin/src/app/(admin)/events/[id]/page.tsx`
- `apps/backoffice/src/components/tous-les-avis.tsx`
- `brain/DECISIONS/ADR-0026-ventes-flaix-dans-le-ca.md`
