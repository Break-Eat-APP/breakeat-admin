# Audit Codex — isolement des copies au changement de compte (1.7.118)

**Date :** 01/12/2026  
**Dépôt :** `C:\dev\breakeat-admin`  
**Révision :** `731a7a6` (correction) et `dda2687` (documentation de publication).  
**Portée :** correction du défaut de confidentialité BUG-2026-078, caches mobile, cycle d’authentification, écrans d’accueil et de saison, tests et documents. Audit en lecture seule du code applicatif.

## Verdict

La correction du stockage est bien conçue : la liste, la fiche persistée et la fiche en mémoire utilisent une clé par identifiant de compte; la déconnexion et le changement de compte appellent les nettoyages. Les tests ajoutés reproduisent les caches A/B et la lecture en vol du cache mémoire. Les 265 tests mobiles, le typage et le lint passent sur cette révision.

**Le cloisonnement n’est toutefois pas complet dans l’état affiché par les écrans.** Les composants React gardent leur ancien état quand `compte` change. L’accueil ne relance pas sa recherche en fonction du compte et peut même enregistrer une réponse tardive de A sous la clé de B. L’écran de saison garde la fiche précédente pendant la nouvelle requête, et peut encore accepter une réponse lancée sous l’ancien compte. Le patch sécurise les copies, mais pas toutes les réponses et données déjà en mémoire dans les écrans.

## Point P2 — état d’écran et réponses réseau non cloisonnés par compte

### Accueil des lieux

Dans `apps/mobile/src/screens/venue-discovery.screen.tsx` :

- `compte` est suivi par `compteRef` (lignes 109–111), mais `loadVenues` n’est pas recréée au changement de compte : ses dépendances sont `requetes` et `preparerFiche` (vers les lignes 207–208 et plus bas dans son `useCallback`). L’effet qui déclenche la recherche dépend de `loadVenues`, de la requête et de la position, pas de `compte`.
- `serveurAReponduRef` passe à `true` après la première réponse et n’est pas remis à zéro au changement de compte. Le lecteur de la copie de B ne remplacera donc pas les lieux déjà affichés de A (`116–120`).
- Une réponse lancée avec le jeton de A est acceptée si sa requête est toujours « courante » (`213–216`). Elle met à jour `venues`, puis l’écriture utilise `compteRef.current` au moment de la réponse (`219`). Si B s’est connecté entre-temps, la réponse contenant les lieux accessibles à A peut être affichée et écrite dans la copie de B.

### Calendrier du lieu

Dans `apps/mobile/src/screens/saison.screen.tsx` :

- `lieu`, `ficheAffichee` et `serveurARepondu` sont des états/refs conservés au changement de `compte` (`99–100`, `117–120`).
- `useFocusEffect` lance bien une nouvelle lecture quand le compte change (`147–170`), mais l’ancienne fiche reste rendue pendant l’attente; en cas d’échec, le code choisit précisément de conserver toute fiche déjà affichée (`155–160`).
- `chargerFiche` incrémente sa génération lors du nettoyage mémoire et empêche le résultat ancien d’être conservé dans ce cache. Il rend quand même la fiche au demandeur; le callback de l’écran appelle ensuite `setLieu(frais)` sans vérifier que le compte courant correspond encore au compte qui a démarré la requête (`150–154`).

Un changement de compte dans un flux où les écrans restent montés peut donc encore laisser voir les informations de A à B, surtout hors ligne ou si la requête de B échoue. Le navigateur mobile prévoit une connexion empilée depuis un écran et `proceed()` peut revenir à l’écran précédent (`login.screen.tsx:121–129`), ce qui rend utile de traiter explicitement cette transition, même si les copies AsyncStorage sont maintenant séparées.

**Correction recommandée :** faire du changement d’identifiant de compte une nouvelle génération de session pour l’interface et le réseau. Annuler/invalider les lectures de liste et de fiche en cours; capturer le compte au départ de chaque lecture; avant chaque `setState` ou écriture de cache, vérifier que ce compte est toujours celui du magasin. À la transition, vider synchroniquement les données privées visibles, réinitialiser les indicateurs (`serveurAReponduRef`, `ficheAffichee`) et relancer explicitement l’accueil pour le nouveau compte. Pour une fiche déjà affichée, montrer un état neutre plutôt que conserver les données de l’ancien compte en cas d’échec de la nouvelle lecture.

**Test de régression manquant :** afficher une fiche/liste privée de A, garder la réponse de B en attente, changer de compte, puis faire arriver la réponse de A après celle de B; vérifier que l’écran et les écritures restent exclusivement B. Répéter avec une lecture de cache AsyncStorage retardée, une requête B en erreur/hors ligne et un retour de Login vers l’écran resté monté.

## Vérification de la correction 1.7.118

- **Correct dans les helpers :** `fiches-sur-telephone.ts`, `lieu-en-memoire.ts`, `lieux-recents.ts` prennent un identifiant de compte. Les anciennes clés sans compte ne sont plus relues. La mémoire invalide ses lectures en vol à l’effacement.
- **Correct dans le magasin d’auth :** `setAuth` efface les copies lorsque l’identifiant change; `clearAuth` les efface à la déconnexion. Une reconnexion du même compte ne détruit pas les copies (comportement attendu).
- **Tests unitaires bien ciblés :** données de A non lues par B/anonyme, effacement à la déconnexion, séparation des requêtes en vol de la fiche en mémoire et branchements du magasin d’auth.
- **Limite :** `auth-store-copies.test.ts` remplace les trois nettoyeurs par des mocks et vérifie leur appel; il ne teste pas le comportement React des écrans après le changement de session. Les tests des helpers ne vérifient pas non plus qu’une réponse réseau de A qui arrive tard ne soit pas appliquée à B.
- **Risque d’effacement asynchrone :** les écritures AsyncStorage sont « fire-and-forget » depuis les écrans. Une écriture déjà en cours peut terminer après `multiRemove` à la déconnexion et recréer une ancienne clé `…:A`. Cette clé n’est pas lisible par B grâce au namespace, donc ce n’est pas le même défaut d’affichage, mais la promesse « tout effacé » n’est pas atomique. Ajouter un jeton de génération aux écritures persistantes ou sérialiser l’effacement et les écritures; tester une écriture retardée qui termine après le logout.

## Tests exécutés

- `pnpm exec jest --runInBand` dans `apps/mobile` : **33 suites, 265 tests passés**.
- `pnpm typecheck` : **réussi** (`tsc --noEmit`).
- `pnpm lint` : **réussi** (`eslint src/`).
- Les avertissements `console.warn` observés viennent des tests de panne réseau du jeton push; ces tests passent.
- Pas de test sur téléphone physique ni de test d’interface reproduisant A → B pendant une requête. Pas de nouvelle mesure de charge : cette révision ne change ni l’API ni le serveur.

## Documents et état de livraison

Le changelog, la reprise, la feuille de route, l’architecture, la sécurité, la stratégie de tests et la carte du code mentionnent 1.7.118/BUG-2026-078. Le registre classe BUG-2026-078 comme corrigé dans la section des bugs récents; l’audit ci-dessus montre qu’il faut le garder ouvert/en cours ou créer un suivi jusqu’au test de l’état UI. `REPRISE.md` et `CHANGELOG.md` indiquent une publication le 01/12 sur les trois canaux; je n’ai pas vérifié un appareil réel ni l’installation effective de cette mise à jour.

La procédure de `brain/AGENTS.md` demande un auto-audit Claude avant l’audit Codex. Aucun `AUTO_AUDIT_CLAUDE` dédié à 1.7.118 n’apparaît dans `brain/audits`; c’est une petite lacune de processus, sans incidence directe sur la qualité du code.

## Conclusion

C’est une bonne correction du défaut initial : les helpers de cache sont nettement mieux isolés et la couverture de tests a progressé. **Je ne considérerais pas encore BUG-2026-078 entièrement fermé**, car l’état React et les réponses tardives ne suivent pas la même frontière de compte que les copies persistées. Je recommande de corriger cette transition d’écran et d’ajouter le test A → B avec réponse retardée; après cela, retester sur téléphone le changement de compte et le parcours hors ligne.
