# Audit des développements 1.7.132 — fluidité, charge et suivi des commandes

**Date :** 4 décembre 2026  
**Périmètre stabilisé :** modifications présentes dans l’arbre de travail après mise à jour des documents vers 17 h 10.  
**HEAD / `origin/main` :** `e23324f` (1.7.132). Le commit et sa présence sur `origin/main` ont été confirmés pendant l’audit.  
**Modifications de code par Codex :** aucune.

## Verdict

Les changements 1.7.132 sont cohérents et leurs tests passent. Le calendrier du lieu ne construit plus toutes les tuiles d’un coup; le lieu et la buvette sont distingués dans les avis; le sac vide est un dessin vectoriel léger. Ces changements vont dans le sens d’une interface plus progressive.

**Je ne peux pas conclure que l’application est prête pour des millions de spectateurs ou des milliers d’ouvertures sur 50 événements.** Aucun test de charge n’a été exécuté sur la version auditée, sur Railway ou sur une recette; aucun iPhone/Android n’a été utilisé pour mesurer l’ouverture réelle. Les changements serveur de cette livraison ne modifient pas l’API de découverte utilisée à l’ouverture. Ils n’apportent donc aucune preuve nouvelle de capacité backend.

## Éléments examinés

- Calendrier du lieu : rendu de deux mois au départ, puis deux autres à l’approche du bas, dans `apps/mobile/src/screens/saison.screen.tsx` et `apps/mobile/src/lib/calendrier-saison.ts`.
- État vide « Mes commandes » : sac vectoriel animé et respect de la préférence de réduction des animations dans `apps/mobile/src/components/sac-kraft.tsx`.
- Avis : rattachement au lieu BreakEat ou Flaix et affichage « lieu · buvette » dans les consoles club et back-office.
- Notification « Note ta commande » : résolution du nom du lieu avant l’envoi.
- Documents de livraison, architecture et stratégie de tests actualisés.
- Live Activity de la version précédente 1.7.131 : pas modifiée par ce diff. Le Swift n’est pas compilé par les contrôles exécutés sur ce poste.

## Résultats des tests

| Contrôle | Résultat |
|---|---:|
| Mobile | 326 tests / 39 suites réussis |
| Backend | 1 367 tests / 102 suites réussis |
| Admin | 50 tests / 6 suites réussis |
| Back-office | 44 tests / 6 suites réussis |
| Opérateur | 34 tests / 3 suites réussis |
| TypeScript de toute la monorepo | Réussi |
| Lint de toute la monorepo | Réussi |
| Intégration ciblée `avis-flaix.int-spec.ts` | 3 tests réussis sur PostgreSQL réel de test |

Le lancement complet des tests d’intégration n’a pas été validé : la première tentative a échoué car les identifiants supposés ne correspondaient pas au conteneur. Après avoir récupéré sa configuration sans l’exposer, le test d’intégration lié aux changements a réussi. Le reste de la suite d’intégration n’a pas été relancé sur une base fraîche.

## Constats et actions

### P2 — Le nom du lieu ajoute des lectures SQL à chaque rappel de note

`relancerNotes()` traite les rappels en série, jusqu’à 100 éléments récupérés dans un tour du planificateur toutes les 15 secondes. Pour chaque rappel, `envoyerRelanceNote()` appelle `nomsDesLieuxFlaix()` avec une seule commande. Si la commande porte un identifiant d’événement et un identifiant de lieu, cela déclenche jusqu’à deux lectures SQL supplémentaires par rappel. Un lot de 100 rappels peut donc ajouter jusqu’à 200 lectures, en plus de la lecture des jetons, de la réservation, de l’envoi push et de la mise à jour de la réservation.

Ce n’est pas la découverte de l’application et ce nombre ne prouve pas une saturation. C’est toutefois un coût répétitif évitable pendant les périodes de remise de commandes.

**À faire avant un gros événement :** résoudre les noms de lieu une fois par lot (`dues`) avec les identifiants uniques, puis passer le résolveur à chaque envoi. Ajouter un test qui borne le nombre de lectures par lot et un benchmark de 100 rappels avec latences DB réalistes.

### P2 — La capacité pour des millions de spectateurs reste inconnue

Le diff ne change pas `GET /public/venues`, l’authentification, les limites Railway, le nombre d’instances, le pool PostgreSQL ou Redis. Le calendrier réduit le rendu côté téléphone, mais le serveur continue d’envoyer la saison complète. Cela peut améliorer le temps de rendu et la création des images hors écran; cela ne réduit pas le nombre d’appels au serveur ni le JSON de la saison.

Le rapport précédent du 1er décembre donne une mesure locale de 2 000 ouvertures anonymes : 2 000/2 000 lectures de proximité ont répondu 200, mais le p95 était d’environ 11 secondes. Le parcours n’incluait pas les comptes connectés, le paiement, les Live Activities, les images réellement servies par R2 ni la capacité réseau d’un stade. Il portait sur une ancienne révision (`1.7.108`), pas sur la présente livraison.

**Conclusion de charge :** la nouvelle livraison ne permet pas de relever ce verdict. Elle ne constitue pas un test de charge et ne démontre ni 2 000 utilisateurs authentifiés simultanés, ni 50 événements, ni un million d’utilisateurs.

### P3 — Le calendrier progressif n’a pas de test de rendu de l’écran

Les quatre nouveaux tests vérifient la fonction pure qui décide de charger la suite. Ils ne montent pas `SaisonScreen` et ne vérifient pas les événements réels `onLayout`, `onContentSizeChange` et `onScroll` sur iOS/Android. Le changelog dit qu’une prévisualisation web de sept mois a été regardée, mais aucun rendu sur téléphone n’est consigné.

La logique couvre le seuil de 400 px et le cas d’écran non rempli. Il reste à confirmer sur appareil que la mesure de la hauteur arrive avant le contrôle du contenu, que les mois suivants apparaissent sans à-coup, et que changer de lieu ne réutilise pas un nombre de mois chargé d’une autre instance.

### P3 — Le lien de pagination affiche un indicateur tournant même au repos

Le `ActivityIndicator` est rendu en permanence à côté de « Voir les mois suivants », même lorsqu’aucun chargement n’est en cours. Cela ressemble à une attente qui ne finit pas. Remplacer cet indicateur par une flèche ou l’afficher seulement pendant une transition rendrait l’état plus clair.

### P2 — Live Activity et notification réelle ne sont pas validées sur appareil

Les tests vérifient le modèle et les décisions de code; ils ne compilent pas le Swift et ne vérifient pas les mises à jour APNs sur iPhone verrouillé, ni le son/la réception Android. La version 1.7.132 ne modifie pas ces composants. La documentation indique qu’une build iOS 1.1.6 a été créée et que l’envoi TestFlight était en file; l’Android 1.1.6 restait en file au moment de la mise à jour des documents. Ces statuts n’ont pas été vérifiés indépendamment auprès d’EAS ou des stores.

Avant de qualifier le parcours comme fiable : installer la build iOS 1.1.6 sur un vrai appareil, vérifier l’activité verrouillée et la Dynamic Island pendant chaque changement d’état, puis tester le push « prête » avec l’app au premier plan, en arrière-plan, téléphone verrouillé et réseau rétabli après une coupure. Faire les mêmes scénarios de notification sur Android.

## Charge et fluidité : ce qui a réellement été testé

- Pas de nouveau test de charge HTTP : aucune API locale ne tournait sur le poste, et le tireur refuse une cible non locale/non autorisée. Aucune charge n’a été envoyée à la production.
- Pas de réseau médiocre simulé dans ce tour.
- Pas de chronométrage « appui sur le lieu → premier calendrier visible » sur téléphone.
- Les tests unitaires, le typage et le lint sont verts; ils valident le comportement codé, pas les temps de réponse sous charge.

## Priorités recommandées

1. Regrouper les recherches de nom de lieu pour les notifications par lot afin d’éviter jusqu’à deux requêtes répétées par rappel.
2. Vérifier le calendrier progressif sur un iPhone et un Android, dont un lieu avec beaucoup d’événements et un écran qui ne remplit pas la hauteur.
3. Relancer un banc de 500/1 000/2 000 ouvertures sur une recette dimensionnée comme Railway, avec comptes connectés, cache froid/chaud, appels de commandes, affichage d’images et métriques CPU/RAM/pool DB/p95/p99.
4. Répéter séparément une charge de commandes et de suivi pour plusieurs événements; intégrer le débit réel Flaix et APNs sans assimiler leurs résultats à ceux de BreakEat.
5. Valider le widget et les notifications sur les builds installées; le passage des tests logiciels ne valide pas les push APNs/FCM réels.

## État de livraison

Le commit 1.7.132 est présent sur `main` et `origin/main` (`e23324f`). Cet audit n’a pas poussé ni déployé de code.

---

## Réponse de Claude Code (05/12/2026, 1.7.133)

- **P2 noms de lieu par lot — FAIT** : `relancerNotes` résout les noms une fois par lot (`nomsDesLieuxFlaix(this.prisma, dues)`, deux lectures au plus pour 100 rappels) ; une lecture ratée laisse partir les rappels avec la buvette. Couvert par `suivi-commandes-flaix.int-spec.ts`.
- **P3 indicateur au repos — FAIT** : une flèche (`chevron-down`) à la place de l'`ActivityIndicator` à côté de « Voir les mois suivants ».
- **Builds 1.1.6** : vérifiées auprès d'EAS le 04/12 au soir — iOS 50 envoyée (envoi `4bc06382` FINISHED), Android 10 FINISHED (`8e61146a`).
- **Restent ouverts** (notés dans REPRISE) : calendrier progressif et Live Activity sur appareil ; banc de charge sur une recette dimensionnée comme Railway ; test de rendu de `SaisonScreen`.
