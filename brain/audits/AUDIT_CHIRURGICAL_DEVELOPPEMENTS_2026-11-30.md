# Audit chirurgical — développements récents BreakEat

**Date :** 30 novembre 2026  
**Dépôt :** `C:\dev\breakeat-admin`  
**Révision :** `d2949068` — application 1.7.96  
**Changements examinés :** de `b5bb2d1` (1.7.90) à `d294906`, avec attention particulière aux versions 1.7.91–1.7.96.  
**Intervention :** revue du code et exécution des tests. Aucun code applicatif modifié.

## Conclusion exécutive

Les changements répondent bien aux demandes : le ticket a été refait en composant commun aux commandes BreakEat et Flaix ; la bibliothèque de blasons reconnaît davantage de noms réels ; les compétitions sont séparées du nom d’affiche ; la liste Flaix permet de reprendre un suivi annulé/récupéré remis en cours ; les exceptions de surveillance ne bloquent plus systématiquement le rappel de note ; la dernière recherche mobile l’emporte sur les anciennes.

Les contrôles exécutés dans cette revue passent :

- `pnpm test` : réussi (code de sortie 0) ;
- `pnpm typecheck` : réussi sur les projets du workspace ;
- `pnpm lint` : réussi ;
- intégration backend : **30 suites, 242 tests réussis** ;
- les **72 migrations** ont été appliquées sur une base PostgreSQL 18 jetable ; PostgreSQL et Redis de test ont été supprimés après usage.

Je ne vois pas de blocage général qui empêcherait ces changements de fonctionner. Trois réserves méritent cependant une correction ou une décision explicite avant de considérer les notifications et le retour arrière comme complètement garantis :

1. le scénario précis « prêt par erreur → préparation → réellement prêt » n’a pas de test d’intégration dédié ; après un premier signalement « prête », le poll passe à une cadence d’une minute et le drapeau d’annonce reste consommé ;
2. le rappel « Note ta commande » est marqué comme traité **avant** son envoi : une erreur temporaire d’Expo ou l’absence de jeton fait perdre définitivement ce rappel ;
3. la compétition extraite d’un nom peut absorber tout le suffixe après le nom connu, y compris un adversaire si le nom est formé avec plusieurs tirets.

Le rendu réel des tickets, des encoches, des liens imbriqués et des logos sur iOS/Android reste à vérifier sur appareils : les vérifications visuelles consignées sont faites sur le web.

## Changements examinés et appréciation

### Recherche mobile et reprise réseau — 1.7.91

La correction de requêtes obsolètes est bien construite : chaque recherche annule la précédente et utilise aussi un numéro de séquence. Même si un transport ignore l’annulation, une réponse qui n’est plus courante ne peut plus remplacer les résultats. La fermeture de l’écran annule la recherche. Le délai de 15 secondes et le signal d’annulation sont combinés, et la pause avant une reprise réseau est elle-même interruptible.

La reprise reste limitée aux GET, erreurs réseau de type `TypeError` et réponses 502/503/504. Le corps d’une réponse abandonnée est libéré. Les écritures ne sont pas rejouées. C’est une bonne séparation entre lectures et commandes/paiements.

**Avis : corrigé proprement.** Tests unitaires ajoutés pour l’ordre des réponses, les annulations, les délais et les reprises. La combinaison réelle avec le fetch natif d’iOS et Android n’a pas été testée sur téléphone dans cette revue.

### « Mes commandes » et nouveau ticket — 1.7.92

La refonte utilise le même composant `Ticket` pour les commandes BreakEat et Flaix ; cela limite les divergences graphiques. Les états sont regroupés, la commande ouvre sur « En cours », et les commandes annulées/restituées restent accessibles dans « Récupérées ». Les commandes Flaix gardent leurs actions spécifiques (note et reçu Flaix), tandis que les commandes BreakEat gardent leur reçu et leurs bandeaux de produit manquant/remboursement. La refonte du fichier est large (plus de 1 500 lignes touchées), mais ces comportements restent explicitement présents dans le nouveau composant.

**Avis : le modèle est cohérent et la parité fonctionnelle principale est visible dans le code.** Le changelog rapporte une vérification web avec jeux de données simulés (en cours, récupérée, notée, annulée, liste vide).

**P2 — liens pressables dans une carte déjà pressable.** `TicketEntier` et `TicketArrache` enveloppent toute la carte dans un `Pressable` qui ouvre le détail ; « Note ta commande » et « Voir le reçu » sont d’autres `Pressable` à l’intérieur. Ce montage demande une vérification native : selon la plateforme et le lecteur d’écran, l’action du lien peut aussi déclencher l’ouverture de la carte, ou l’étiquette d’accessibilité externe peut rendre les actions internes moins découvrables. Je ne constate pas d’échec prouvé dans le code, mais le test web ne tranche pas le comportement VoiceOver/TalkBack ni le routage du geste natif. Une structure avec carte non pressable et zones d’action distinctes est la solution la plus prévisible si le test révèle ce problème.

**P3 — éléments décoratifs et accessibilité.** La ligne pointillée et le talon sont dessinés par de nombreux éléments visuels. Ils doivent rester exclus de l’arbre d’accessibilité pour ne pas faire parcourir des décorations inutiles. Vérifier au minimum VoiceOver et TalkBack sur la nouvelle carte, avec focus, ordre des liens et annonce du numéro/état.

Référence : [order-history.screen.tsx](C:/dev/breakeat-admin/apps/mobile/src/screens/order-history.screen.tsx).

### Blasons — 1.7.93 et 1.7.96

La normalisation retire accents, casse, ponctuation et l’article initial sans retirer « la » à l’intérieur d’un nom. Les cas « Les Rapaces de Gap » / « Rapaces de Gap » et « Les Spartiates de Marseille » sont couverts par des tests. Les noms ambigus comme « Angers » sont départagés par la ligue de l’hôte ; si la ligue ne permet pas de choisir, le code n’invente pas de résultat. C’est le bon comportement pour éviter un blason de football sur un match de hockey.

La vignette est passée de `cover` à `contain` avec 14 % de marge dans le cercle. Cela évite de couper les logos serrés et hauts nouvellement importés. La marge uniforme implique qu’un logo déjà entouré de blanc paraîtra plus petit, mais le commentaire identifie explicitement ce compromis.

**Avis : bonnes protections contre les faux positifs.** Les tests couvrent les cas Spartiates/Rapaces, Marseille/Angers et les ligues. L’import des fichiers logo et l’aperçu web sont rapportés par Claude ; je n’ai pas appelé les URL d’images à nouveau. Le rendu natif de la marge n’est pas validé par un appareil.

Références : [blasons.ts](C:/dev/breakeat-admin/backend/src/modules/events/blasons.ts), [vignette-evenement.tsx](C:/dev/breakeat-admin/apps/mobile/src/components/vignette-evenement.tsx), [liste des logos préparés](C:/dev/breakeat-admin/outils/blasons/ligue1-2026-2027-et-ligue-magnus-2025-2026.txt).

### Compétition — 1.7.94

La migration ajoute un champ nullable, sans réécrire les événements. La compétition peut être saisie, lue à la fin ou au début des noms connus et ajoutée par l’import Flaix seulement quand le champ est vide. L’extraction est isolée en fonction pure et couverte par des tests. Le nom nettoyé est également réutilisé pour reconnaître adversaire et blason.

**P2 — suffixe trop permissif dans le motif d’extraction.** Dans `competition.ts`, le motif commence par une compétition connue, puis autorise une séquence `[^()]*?` jusqu’à la fin. Il peut donc avaler davantage que le nom de la compétition. Exemple à ajouter à la suite : `Le Mans FC - Coupe de France - Lens`. Le séparateur entre équipes est bien reconnu par le code des blasons, mais le motif peut classer `Coupe de France - Lens` comme compétition et retirer `Lens` du nom restant. Les noms de Flaix qui n’emploient que `vs` avant la compétition ne sont pas touchés ; le risque concerne les conventions de nommage utilisant plusieurs tirets. Il faut borner le complément autorisé (ex. « 8e de finale ») ou extraire uniquement le libellé connu sans consommer le reste.

Référence : [competition.ts](C:/dev/breakeat-admin/backend/src/modules/events/competition.ts).

### Retour arrière et rappels Flaix — 1.7.95 et 1.7.96

Le nouveau chemin de retour arrière est raisonnablement borné :

- seuls les suivis fermés avec état widget « récupéré » ou « annulé » peuvent être rouverts ;
- une commande qui réapparaît en cours remet à zéro la remise et la relance, reprend le statut et redevient due à la prochaine lecture ;
- les suivis fermés pour expiration ne sont pas réouverts ;
- une remise présente dans la liste Flaix peut désormais créer un suivi et rendre la commande notable ;
- une remise dans la liste ne clôt pas un suivi encore actif : la Live Activity peut ainsi recevoir son état terminal depuis la surveillance ;
- le rappel de note est isolé des étapes de lecture Flaix et de rattrapage des Live Activities. Une erreur dans ces traitements ne bloque donc plus automatiquement le rappel.

Les tests d’intégration existants couvrent une commande lue déjà remise, l’échéance de rappel à dix minutes et le retour « récupérée → préparation → prête → remise ». Le pipeline teste aussi la coordination multi-instance du suivi via la suite temps réel.

**Avis : le correctif du retour d’état fermé est cohérent avec le modèle des données et il est couvert en intégration.** La route client lit la liste Flaix, attend la mise à jour du suivi, puis l’application relit les suivis. L’état affiché ne dépend donc pas seulement d’un changement local dans l’écran.

**P2 — le scénario « prête par erreur → en préparation » n’est pas couvert par ce test.** La surveillance active peut bien remplacer l’état stocké par l’état reçu de `lireEtat` ; le ticket peut ensuite afficher le retour en préparation. Mais après une commande annoncée prête, `preteAnnoncee` reste vrai lorsque l’état redescend. Le rythme de lecture reste alors celui d’après-prêt (60 s), et une nouvelle transition vers « ready » ne déclenche pas une seconde notification. C’est peut-être voulu pour éviter les doublons, mais ce choix n’est pas documenté/testé pour un faux « prêt ». Ajouter un scénario d’intégration explicite READY → PREPARING → READY, et décider si le client doit recevoir un nouvel avertissement quand elle est réellement prête. Même si le push initial ne peut pas être retiré du téléphone, l’état du ticket/Live Activity doit revenir à la réalité après la prochaine lecture Flaix.

**P2 — rappel de note à livraison non garantie.** `relancerNotes` pose `relanceNoteLe` avant d’appeler Expo Push. Une panne temporaire d’Expo, une erreur de jeton ou un résultat `sent: 0` laisse la relance marquée et empêche tout nouvel essai. L’erreur est maintenant visible dans les journaux, ce qui facilite le diagnostic, mais le rappel est perdu. Le correctif 1.7.96 garantit qu’une erreur dans une étape antérieure du tour ne bloque plus l’étape des rappels ; il ne garantit pas la livraison en cas d’échec de l’envoi lui-même. Pour une notification que l’utilisateur attend, un état à part (`pending / sent / failed`) et quelques reprises bornées avec clé/idempotence seraient plus solides. À défaut, garder l’at-most-once, mais exposer une métrique/alerte sur les abandons et afficher un lien dans l’app tant que la commande est notable.

**P2 — fenêtre de 24 h basée sur la date de commande, pas la date de remise.** Le filtre de `retenirLesRemisesVuesDansLaListe` compare `maintenant` à `c.passeeLe`. Dans le contrat client, `passeeLe` est la date à laquelle la commande a été passée. Si une commande préparée à l’avance est remise plus de 24 h après sa création, elle ne sera pas rendue notable, même si elle vient d’être remise. À l’inverse, un horodatage futur passerait aussi le test « inférieur à 24 h » (sans borne inférieure). Si ce filtre est volontaire, le libellé/contrat devrait parler de date de commande ; sinon, utiliser un vrai horodatage de remise venant de Flaix, ou limiter à l’heure de première observation en vérifiant `0 <= âge < 24 h`. Les tests actuels utilisent une commande créée et remise au même instant et ne distinguent pas ces cas.

**P3 — la perte de rappel reste silencieuse pour le client.** Les journaux consignent maintenant absence de jeton et échec, mais ne créent pas de trace à relancer automatiquement. Sur un événement, une seule absence de push au bout de 10 minutes peut passer inaperçue. Un compteur opérationnel par issue est recommandé même si l’équipe garde la politique « un seul rappel ».

Références : [surveillance-commandes-flaix.service.ts](C:/dev/breakeat-admin/backend/src/modules/flaix/surveillance-commandes-flaix.service.ts), [commandes-client-flaix.service.ts](C:/dev/breakeat-admin/backend/src/modules/flaix/commandes-client-flaix.service.ts), [test d’intégration Flaix](C:/dev/breakeat-admin/backend/test/integration/suivi-commandes-flaix.int-spec.ts), [état Flaix mobile](C:/dev/breakeat-admin/apps/mobile/src/lib/etat-commande-flaix.ts).

### Points positifs transverses

- Les jetons Flaix restent exclus des journaux ; les logs utilisent les numéros de commande.
- Les changements d’état sont gardés en base, pas seulement en mémoire.
- Les mises à jour de suivi entre plusieurs instances sont protégées par réservation conditionnelle ; la prévention de double envoi du rappel utilise aussi un claim en base.
- Les événements manuels et les champs renseignés à la main ne sont pas remplacés par l’import quand les règles disent de compléter seulement.
- Le logo ambigu n’est pas deviné, ce qui réduit les erreurs visuelles et les collisions inter-sports.

## Tests exécutés pour cette revue

| Commande/contrôle | Résultat |
|---|---|
| `pnpm test` | Réussi, code de sortie 0 sur les projets du workspace. |
| `pnpm typecheck` | Réussi pour mobile, backend, admin, backoffice et opérateur. |
| `pnpm lint` | Réussi pour les applications et le backend. |
| `pnpm --filter backend test:integration -- --runInBand` | **30 suites, 242 tests réussis** avec PostgreSQL 18 et Redis locaux jetables. |
| `prisma migrate deploy` | Les 72 migrations ont réussi sur la base jetable, dont `20261130_competition_evenements`. |

Les scénarios push, Flaix et APNs des tests utilisent des doubles/mocks : aucune notification réelle n’a été envoyée et l’API Flaix de production n’a pas été sollicitée. Les logs `ERROR/WARN` affichés dans les tests du workspace correspondent aux cas d’échec simulés ; les suites sont passées.

## Vérifications hors portée de cette exécution

- Pas de téléphone iOS/Android ni de test VoiceOver/TalkBack.
- Pas d’envoi réel Expo Push/APNs, ni test avec le réseau de production Flaix.
- Pas de test de charge du mécanisme de suivi multi-instance au-delà des suites d’intégration.
- Le rendu graphique et l’export Android/web rapportés par Claude ne sont pas reconstruits indépendamment ici.
- Aucun code applicatif n’a été modifié ; seul ce rapport est ajouté.

## Priorités recommandées

1. **P2 fonctionnel — test READY → PREPARING → READY** : fixer le délai maximal acceptable de correction et décider de la notification au vrai passage prêt après un faux prêt.
2. **P2 fiabilité push — reprise du rappel** : éviter de marquer l’envoi terminé avant confirmation Expo ; ajouter des tentatives bornées et idempotentes, ou une alerte opérateur mesurable.
3. **P2 données — date de remise** : confirmer si la fenêtre de 24 h doit se baser sur la date de commande ou la remise effective ; ajouter les cas >24 h et date future dans les tests.
4. **P2 parser — compétition** : ajouter des cas avec deux séparateurs et ne pas consommer l’adversaire dans le texte compétition.
5. **P2 interface native — tickets** : tester les gestes imbriqués et l’ordre d’accessibilité sur iOS/Android avant validation définitive.
6. **P3 présentation — blasons** : vérifier la marge de 14 % sur logos serrés, horizontaux et déjà entourés de marge sur des téléphones représentatifs.

## Avis final

Le lot est globalement bien conçu et les corrections essentielles passent les suites complètes, y compris les tests d’intégration sur une vraie base PostgreSQL. Le retour d’une commande Flaix fermée en préparation est implémenté et testé. Les tests démontrent le comportement simulé, pas la livraison réelle de push par le fournisseur.

Les sujets les plus importants à fermer sont la couverture du faux statut « prête », la politique de réessai du rappel de note et la date de remise utilisée pour rendre la commande notable. Le reste est surtout une validation native de présentation et un resserrement du parseur de compétition.


