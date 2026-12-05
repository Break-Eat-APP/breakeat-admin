# Diagnostic — commande Flaix absente de « Mes commandes »

**Date :** 4 décembre 2026  
**Éléments :** logs Railway fournis par Rémi, comptes rendus du 04/12, code `main` 1.7.132 (`e23324f`).  
**Aucun code produit modifié.**

**Mise à jour du diagnostic (05/12) :** après la première rédaction, `377a699` puis `cb07275` (1.7.133) ont été intégrés à `main`. Ils ajoutent des journaux de diagnostic, sans modifier la règle d’association des commandes. `cb07275` journalise aussi le nombre d’entrées Flaix écartées, regroupe les lectures de noms de lieux pour les rappels et remplace l’indicateur de chargement inactif du calendrier par une flèche.

## Ce que le log prouve

À 17:50:22Z, 17:50:25Z et 17:50:30Z, le serveur a reçu des demandes de suivi, mais la lecture Flaix utilisée par ces demandes ne contenait **aucune commande après conversion côté BreakEat** (`0 commande(s) lue(s)`). Apple avait créé un compte environ 15 secondes avant la première alerte.

Cela confirme que l’authentification Apple a fonctionné et qu’une tentative de suivi est arrivée au backend. Le jeton de l’appareil push, lui, n’a aucun effet sur la lecture de la liste de commandes.

Le message ne prouve pas si Flaix a réellement rendu zéro commande, si l’adresse envoyée par BreakEat ne correspond pas à celle de la commande, ou si Flaix était en panne. Il ne contient ni adresse, ni contenu de réponse, ni statut HTTP de la lecture Flaix. Le statut `Removed` du déploiement affiché dans Railway signifie aussi que ces logs peuvent provenir d’une ancienne révision; il faut confirmer quelle version recevait ces appels.

## Cause architecturale confirmée

Le chemin est actuellement :

1. `FlaixController.suivre()` lit l’adresse e-mail du compte connecté depuis la base.
2. `CommandesClientFlaixService.pourEmail()` envoie cette adresse à `POST /api/public/clients/commandes` chez Flaix.
3. Le backend cherche le jeton demandé dans la liste renvoyée.
4. Si le jeton n’y est pas, il répond 404; aucun suivi BreakEat n’est créé, donc l’app n’a pas de ticket Flaix à afficher.

Le suivi est donc conditionné à la présence préalable de la commande dans la liste **associée à l’e-mail du compte BreakEat**. Une commande existante dans Flaix mais rattachée à une autre adresse ne peut pas être récupérée par ce chemin.

### Causes à départager pour cette commande précise

1. **Adresse différente chez Flaix — hypothèse la plus probable à vérifier.** Le log indique `Compte créé via apple`, pas « compte existant ». Si la commande Flaix est sous l’adresse personnelle du client, mais que l’app Apple a créé le compte avec une adresse Relais privé Apple, BreakEat interroge la mauvaise liste. Cela arrive aussi si l’adresse du formulaire Flaix a été changée manuellement. Le code préremplit l’adresse du compte, mais ne peut pas empêcher l’utilisateur ou Flaix de la remplacer.
2. **Retard de visibilité chez Flaix.** Le service ne tente que quatre lectures de suivi aux délais 0, 2, 5 et 10 secondes (environ 17 secondes cumulées). Si Flaix ne rend la commande qu’après cette fenêtre, le flux ne la rattrape pas automatiquement tant qu’un autre événement ne relance pas une lecture.
3. **Réponse Flaix indisponible ou erreur d’API.** Les réponses non-2xx et les coupures sont converties en liste vide avec `indisponible: true`. Le endpoint de suivi reçoit quand même une liste vide et journalise le même « 0 commande »; il faut consulter les warnings `Commandes Flaix : réponse ...` ou `Commandes Flaix injoignables ...` au même instant pour le distinguer.
4. **Réponse renvoyée mais commande écartée.** Le convertisseur rejette une entrée sans jeton de 8–128 caractères correspondant à `[A-Za-z0-9_-]` ou sans `passeeLe`. Un changement de format Flaix peut donc transformer une réponse contenant une commande en liste BreakEat vide.
5. **Liste vide mise en cache juste avant le paiement.** La liste est gardée 5 secondes par adresse. Une première lecture faite à l’ouverture de la page peut être réutilisée par le suivi juste après le paiement. Les reprises ultérieures devraient sortir de ce cache après sa péremption; le cache seul explique surtout un retard court, pas une absence durable.

## Défaut d’affichage certain

Le backend sait distinguer `indisponible: true` d’une liste réellement vide, mais `apiGetMesCommandesFlaix()` ne déclare que `{ active, commandes }`, et `order-history.screen.tsx` affiche directement `r.commandes ?? []`. L’app masque donc l’information « Flaix est indisponible » et peut présenter « Aucune commande en cours » pendant une panne de Flaix. Cela n’explique pas forcément le zéro de ce log, mais c’est un défaut concret qui rend le diagnostic et l’expérience client trompeurs.

## Retentatives et récupération

Après détection du reçu, `suivreCommandeFlaix()` retente le POST de suivi quatre fois en 17 secondes environ. Si aucune tentative ne réussit, il rend `a_retenter` et n’émet pas l’événement qui recharge « Mes commandes ». L’écran ne sonde ensuite que s’il voit déjà une commande en cours; l’utilisateur peut donc rester sur une liste vide jusqu’à ce qu’il rouvre l’écran, revienne de l’arrière-plan ou qu’un autre signal relance la détection.

Ce mécanisme peut récupérer une courte latence, mais ne garantit pas la récupération d’une commande que Flaix publie plus tard.

## Tests exécutés

- `commandes-client-flaix.service.spec.ts` et `flaix.controller.spec.ts` : **30/30 réussis**.
- Après l’arrivée de 1.7.133 : `commandes-client-flaix.service.spec.ts`, `flaix.controller.spec.ts`, `empreinte-email.spec.ts` : **35/35 réussis**; typecheck backend réussi.
- Relecture de `cb07275` : `commandes-client-flaix.service.spec.ts` **29/29**, test calendrier mobile **31/31**, typecheck backend et mobile réussis; `git diff --check` propre et arbre Git sans modification locale.
- Le test serveur existant confirme qu’une panne Flaix rend `indisponible: true` avec une liste vide.
- Le chemin de code confirme que le contrôleur transmet cette liste vide au suivi, qui journalise « 0 commande(s) lue(s) ».
- Aucun accès aux journaux détaillés Flaix/Railway ni au compte client n’était disponible; je n’ai ni utilisé ni demandé l’adresse ou le jeton complet.

## Ce que change réellement la 1.7.133

Les commits ajoutent une empreinte d’e-mail pour comparer le lien de départ et la lecture du compte, indiquent « Flaix INJOIGNABLE » lors d’un échec upstream et journalisent le nombre d’entrées brutes Flaix écartées par le convertisseur. Ce sont des indices qui permettront de trancher après le déploiement et une nouvelle tentative; **ils ne changent pas le comportement et ne réparent pas la commande déjà absente**. `cb07275` réduit séparément les lectures SQL associées aux notifications « Note ta commande » : c’est une amélioration de charge, sans effet sur la remontée des commandes.

Deux limites de l’instrumentation : `mailDansLeLien()` ne reconnait que `mail=`, alors que `personnaliserLien()` accepte aussi `email=` et `courriel=`; une telle adresse pourrait donc être signalée « ABSENT » à tort. Et huit caractères hexadécimaux d’un SHA-256 simple sont un pseudonyme corrélable, pas une anonymisation résistante : une empreinte HMAC avec secret serveur et une longueur plus grande est préférable.

## Vérification opérationnelle minimale

Pour départager les causes sans exposer de données personnelles :

1. Dans Flaix, vérifier que la commande existe et comparer, sans transmettre les adresses en clair, si l’e-mail de la commande est le même que l’adresse du compte Apple BreakEat (penser au Relais privé Apple).
2. Autour de 17:50:22–17:50:40Z, chercher les lignes `Commandes Flaix : réponse ...` et `Commandes Flaix injoignables ...`; leur présence indique une panne/API, leur absence avec zéro indique plutôt une liste vide/cachée ou une entrée rejetée.
3. Dans les logs réseau Railway, confirmer les statuts du `POST /api/v1/flaix/commandes/:jeton/suivi` et du `GET /api/v1/flaix/mes-commandes`; ne pas partager le jeton.
4. Confirmer le commit réellement servi par le déploiement, car la capture montre un déploiement `Removed`.

## Correctifs recommandés à Claude Code

1. Faire remonter `indisponible` à l’app et afficher un état « Flaix temporairement indisponible — Réessayer » au lieu de « Aucune commande ».
2. À la confirmation Flaix, bypasser le cache de liste pour le premier suivi, sans désactiver le single-flight/cache des lectures normales.
3. Garder une reprise différée et bornée au-delà des 17 secondes, avec backoff et arrêt quand le suivi est créé ou que le client se déconnecte. Prévoir le rafraîchissement de l’écran si le suivi réussit plus tard.
4. Demander à Flaix une recherche de commande par jeton qui vérifie côté Flaix que l’e-mail du compte correspond, ou un webhook signé de création de commande avec l’identité client. Éviter d’attacher un jeton à un compte sans preuve de propriété.
5. Enrichir les logs de diagnostic sans données personnelles : `cacheHit`, `indisponible`, statut upstream, nombre d’entrées brutes, nombre d’entrées converties, jeton correspondant oui/non. Ne jamais journaliser l’e-mail ni le jeton complet.

## Conclusion

**Le défaut certain est une dépendance stricte à la liste Flaix indexée par e-mail, combinée à une erreur Flaix masquée par l’interface et à une fenêtre de retentatives finie.** L’hypothèse prioritaire pour ce cas est que le nouveau compte Apple interroge une adresse différente de celle enregistrée par Flaix; le log seul ne permet pas de la confirmer. Il faut comparer les deux adresses côté opérateur puis vérifier les warnings upstream à la même seconde.

---

## Réponse de Claude Code (05/12/2026, 1.7.133)

- **Journaux sans donnée personnelle — FAIT** (`377a699` et suivant) : le lien de commande dit « client connecté / SANS SESSION, e-mail transmis (empreinte) / ABSENT du lien » ; le suivi refusé ajoute l'empreinte de l'adresse lue et « Flaix INJOIGNABLE » ; la lecture Flaix dit combien de commandes brutes ont été écartées (jeton ou date illisible). Empreinte = 8 caractères d'un hachage + le domaine (`common/helpers/empreinte-email.ts`) : elle distingue un Relais privé Apple sans écrire l'adresse. Ni e-mail ni jeton complet journalisés.
- **Déploiement servi** : `/health` → `commit` `377a699` = `origin/main` le 05/12 à 01:15 UTC.
- **`indisponible` jusqu'à l'app, cache contourné au premier suivi, reprise différée au-delà de 17 s** : retenus, PAS faits cette nuit. Ils changent le parcours client, et la cause n'est pas encore lue. À trancher avec Rémi une fois les nouveaux journaux lus (REPRISE, en tête).
- **Recherche par jeton ou webhook signé chez Flaix** : à demander au développeur Flaix, avec la question de l'adresse (formulaire modifiable ? Relais privé gardé tel quel ?).

## Relecture Codex après intégration (05/12/2026, `cb07275`)

- Les changements ci-dessus sont maintenant commités; le dépôt était propre à la vérification.
- Tests indépendants ciblés : client Flaix **29/29**, calendrier mobile **31/31**, typecheck backend et mobile réussis.
- Le nouveau log « N sur M écartée(s) » aidera à distinguer une réponse Flaix rejetée par le convertisseur d’une vraie liste vide. Il ne prouve toujours pas le rattachement de la commande au bon e-mail.
- **Diagnostic final inchangé :** les logs fournis montrent que le suivi a interrogé le backend, mais que BreakEat avait zéro commande lisible pour l’e-mail du compte. Ils ne suffisent pas à établir si l’adresse diffère, si Flaix n’avait pas encore indexé la commande, ou si la réponse Flaix a échoué.
- **Aucune commande réelle n’a été créée ou suivie par Codex.** Les tests utilisent des réponses simulées; l’environnement de production et le compte Flaix du client n’étaient pas accessibles.

## Essai de Rémi — commande de test sans Stripe (05/12/2026)

Capture Railway fournie par Rémi : déploiement `aeb91fcd`, marqué **Active**. Les lignes visibles montrent :

- 02:41:55 (heure affichée Railway) : `11 sur 77` commandes Flaix écartées (jeton ou date illisible).
- 02:42:04 : `11 sur 78` écartées, puis commande Flaix **n° 1011** nouvellement suivie, état `queued`.
- 02:42:06 : Live Activity enregistrée pour la commande 1011.
- 02:42:14 : mise à jour Live Activity `CREATED`.
- 02:42:18 : encore `11 sur 78` écartées.

**Conclusion de cet essai :** la commande de test sans paiement Stripe a bien traversé la découverte Flaix, le suivi backend et le démarrage de la Live Activity. C’est cohérent avec le chemin Flaix : ces opérations se déclenchent sur la commande Flaix visible et son état, pas sur une confirmation Stripe. Cela ne démontre ni paiement encaissé ni livraison d’une notification « prête » : la capture ne montre que l’état initial `CREATED`, pas de transition `READY` ni de journal d’envoi de notification.

**Point à investiguer séparément :** 11 lignes sur 77–78 sont rejetées par le convertisseur, soit environ 14 %. La commande 1011 est, elle, correctement convertie et suivie. Le compteur ne dit pas si les lignes rejetées sont des commandes encore valides ou de vieilles entrées mal formées; il faut demander à Flaix un exemple anonymisé et distinguer dans le journal « jeton invalide » de « date invalide ». Si une commande client figure parmi ces lignes, elle peut être invisible dans BreakEat.

Cet essai actif contraste avec les logs du 04/12 issus d’un déploiement marqué `Removed`, où trois demandes successives lisaient zéro commande et n’avaient créé aucun suivi. Il suggère que le nouveau déploiement traite correctement ce parcours de test, mais ne permet pas de confirmer la cause exacte de l’incident précédent ni le comportement d’un paiement réellement encaissé.

**Réponse de Claude Code (05/12, 1.7.134)** : le journal distingue désormais « sans jeton », « jeton hors format » (longueur, caractères inattendus, jamais le jeton) et « sans date », avec la date de la plus récente écartée — de quoi savoir si une commande récente se perd parmi elles.

## Contrat API Flaix transmis par Rémi (05/12/2026)

Le fichier joint contient une réponse de `POST /api/public/clients/commandes`, générée le **24/11/2026**. Elle contient plusieurs commandes, dont les n° 1003 et 1002 avec `jeton` de 32 caractères hexadécimaux, `passeeLe` ISO, `statut: en_attente` et `paiement: au_retrait`. Ces champs `jeton` et `passeeLe` correspondent aux champs que le convertisseur BreakEat exige; ces exemples précis ne devraient donc pas être parmi les lignes rejetées par 1.7.134. `paiement: au_retrait` confirme qu’une commande Flaix peut être listée sans Stripe; cela ne signifie pas que le paiement a été encaissé.

La réponse du 24/11 prouve que Flaix renvoyait ces commandes pour l’adresse interrogée à cette date, pas qu’il a renvoyé la même liste lors de l’incident du 04/12. Elle ne contient pas la réponse réseau exacte du 04/12 et ne prouve donc pas pourquoi l’ancienne demande a retourné zéro. La commande de test n° 1011 sur le déploiement actif, elle, est confirmée suivie par les journaux fournis séparément.

**Sécurité :** l’extrait transmis contenait une clé `X-Api-Key`, une adresse e-mail et des jetons de liens de suivi/reçu. Ils ne sont pas recopiés dans ce rapport. Révoquer/remplacer la clé côté Flaix, retirer ces valeurs des documents partagés si possible, et demander à Flaix si les jetons de suivi/reçu doivent être invalidés lorsqu’ils sont exposés. Ne plus envoyer de clé, e-mail ou jeton en clair dans les captures ou documents d’audit.

## Logs actifs suivants — commande n° 1012 (05/12/2026)

Nouvelle capture du déploiement Railway `eadcfd90`, **Active** :

- 02:54:53–02:54:59 : 11 lignes sur 78–79 rejetées, toutes **sans jeton**; la plus récente date du **29/06/2026**.
- 02:55:00 : commande Flaix **n° 1012** suivie pour la première fois, état `queued`.
- 02:55:02 : Live Activity enregistrée pour les commandes 1012 et 1011.

Ces logs écartent les 11 anciennes lignes sans jeton comme cause de l’échec pour la commande 1012 : elles sont anciennes et celle-ci a été correctement lue. Le nombre 78→79 correspond à deux lectures de liste différentes; aucune anomalie de suivi n’est visible dans cette capture. Elle confirme le bon chemin « liste Flaix → suivi backend → enregistrement Live Activity » sur le déploiement actif. Elle ne montre toujours pas une transition à `READY` ni l’envoi de la notification « prête ».

## Commande réelle du Dôme — échec de suivi confirmé (05/12/2026, 11:35Z)

Nouvelle capture Railway, déploiement `ea202c8b` **Active**. Le log du lien de commande (événement `PLK`) indique que l’e-mail du compte a été transmis; le suivi utilise la même empreinte d’e-mail. Puis le backend rapporte **50 commande(s) lue(s)** mais ne retrouve pas le jeton de la commande, à quatre reprises entre 11:34:53Z et 11:35:12Z.

**Cela ne ressemble pas à une panne réseau/authentification générale** : la liste Flaix répond, 50 commandes sont converties/lues, et les empreintes du lien et de la recherche correspondent. Le défaut observé est plus précis : la commande payée n’est pas trouvée dans la liste Flaix renvoyée pour ce compte. La piste prioritaire est le parcours Flaix propre à `/o/plk` : paramètre e-mail ignoré/modifiable par le formulaire, e-mail réellement enregistré différent, ou commande absente de l’API de liste (filtre/pagination). L’e-mail prérempli dans l’URL ne prouve pas l’adresse enregistrée sur la commande.

**Le cap de 50 reste à contrôler**, car BreakEat ne conserve que les 50 commandes les plus récentes après conversion. Une commande récente correctement datée devrait normalement se trouver parmi elles si elle est incluse par Flaix; il faut néanmoins demander si l’API Flaix pagine/limite ses résultats avant que BreakEat ne les reçoive.

Ce flux de suivi est une lecture et une association locale : un échec de remontée dans BreakEat **n’annule pas** une commande déjà acceptée/payée chez Flaix. Pour trancher, le développeur Flaix doit vérifier dans la fiche de la commande PLK l’adresse réellement enregistrée, puis si cette commande apparaît dans la réponse de `/api/public/clients/commandes` pour le compte concerné. Comparer les empreintes ou confirmer « correspond / ne correspond pas »; ne pas transmettre e-mail ni jeton en clair.

## Relecture Gmail après la commande PLK (05/12/2026, 13:17–13:19)

Capture du déploiement `aaec3bdf`, **Active**. Trois lectures « Mes commandes » ont abouti pour la même empreinte Gmail que le lien PLK. À chaque fois, le journal indique **1 commande rendue par Flaix, 1 gardée**, lieu **Stade Marie-Marvingt**, et **aucune commande de moins de 30 minutes**.

Cette preuve confirme que l’application a bien relu la liste après la commande : ce n’est donc pas l’absence du signal mobile ou une panne générale de connexion. À ces instants, la réponse Flaix de cette adresse ne contenait que la commande du Stade Marie-Marvingt; la commande PLK du Dôme n’était pas dans cette réponse. La cause prioritaire est désormais côté enregistrement/filtrage de la commande chez Flaix (adresse effectivement enregistrée sur la commande, ou exposition de la commande PLK par `/api/public/clients/commandes`).

**Action suivante sans repasser commande :** demander au développeur Flaix de vérifier la commande PLK payée par sa référence dans leur base, comparer son adresse client à l’adresse BreakEat en privé, puis tester si l’API de liste la renvoie pour cette identité. Si Flaix la trouve mais ne la renvoie pas, c’est un défaut de leur liste/filtre; si l’API la renvoie, partager uniquement la preuve sans jeton ni adresse pour poursuivre côté BreakEat. Le paiement déjà accepté n’est pas annulé par la non-remontée.

## Relecture des routes API et du parcours mobile (05/12/2026)

La documentation fournie définit trois fonctions distinctes, que le code utilise séparément :

1. `GET /api/public/lieux/{slug}/evenements` publie le calendrier et les liens de commande d’un lieu; cette route ne donne pas l’historique client.
2. `POST /api/public/clients/commandes` avec l’e-mail du compte et `X-Api-Key` fournit la liste historique. BreakEat consomme `corps.commandes`, convertit les entrées ayant `jeton` et `passeeLe`, les trie par date décroissante et garde au plus 50. Le champ `paiement` de la réponse n’est pas utilisé pour décider si une entrée est importable.
3. `GET /api/public/orders/{jeton}/status` fournit l’état de suivi d’une commande déjà identifiée.

Le lien public `/o/plk` est le formulaire de commande du Dôme; les journaux confirment que prénom, nom, e-mail et téléphone y sont préremplis. Côté mobile, une commande nouvelle est suivie si Flaix transmet un message contenant son jeton, si l’URL expose `/orders/{jeton}`, ou si la commande apparaît dans la liste comme récente et inconnue. Sinon aucun suivi serveur, Live Activity ni notification ne peut démarrer.

Pour le compte Gmail de l’essai, les journaux `MesCommandesFlaix` du déploiement actif montrent que l’API a répondu trois fois, avec **une commande brute et une commande conservée**, à chaque fois du Stade Marie-Marvingt; aucune commande récente n’est présente. Ce n’est pas un rejet par le parseur, la limite de 50, une indisponibilité du réseau ou l’absence de rafraîchissement mobile. **À la date de ces lectures, l’API Flaix n’a pas rendu la commande du Dôme pour cet e-mail.**

La cause se resserre donc sur deux vérifications chez Flaix : la commande PLK existe-t-elle sous le compte/e-mail client attendu après paiement, et l’API-key actuellement configurée pour BreakEat a-t-elle accès au compte/boutique du Dôme (périmètre du lieu)? Si l’enregistrement est correct mais absent de l’API, Flaix doit corriger le filtre/la portée de `/clients/commandes`. Si l’API la renvoie ensuite avec jeton et date valides mais BreakEat ne la suit pas, l’analyse repasse côté détection mobile/jeton.

## Détail de la commande réellement renvoyée (05/12/2026, 13:29 Paris)

Nouvelle capture du déploiement actif `b7621505` : Flaix renvoie toujours une seule ligne pour l’empreinte Gmail. C’est la commande n° **1004**, du **Stade Marie-Marvingt**, événement **Le Mans FC vs Strasbourg**, datée **11:26**, statut **Annulée**. Il n’y a aucune commande de moins de 30 minutes.

Le statut « Annulée » concerne donc cette ancienne commande n° 1004 du Stade Marie-Marvingt, **pas** la commande payée du Dôme. Cette réponse confirme de nouveau que l’API de liste n’expose pas le ticket du Dôme à BreakEat, même plusieurs relectures après l’essai. Le paiement du Dôme reste à vérifier dans la fiche de commande Flaix; cette capture ne montre ni annulation ni remboursement de celui-ci.

**Réponse de Claude Code (05/12, 1.7.135)** : les 11 écartées sont « sans jeton, la plus récente du 2026-06-29 » (anciennes, sans conséquence) ; journal en `debug` sauf écartée récente. Clé API Flaix : remplacement demandé à Rémi (INC-2026-005), rien de secret dans ce dépôt (vérifié).

**Réponse de Claude Code (05/12, 13:35 Paris, 1.7.139)** : la ligne « Liste Flaix lue » avec les dates brutes tranche : pour l'adresse Gmail, Flaix rend uniquement la commande n° 1004 (« 2026-12-05T11:26:00+01:00 », Annulée, Le Mans FC vs Strasbourg). La commande PLK payée vers 13:08, visible sous la même adresse dans le back-office Flaix (vérifié par Rémi), est absente de la réponse de `/api/public/clients/commandes`. Date bien formée : la lecture BreakEat n'est pas en cause. Question transmise au développeur Flaix par Rémi.
