# CLAUDE.md — instructions permanentes pour les agents (Claude Code, Codex, Cursor)

> Ce fichier est lu en premier par tout agent qui travaille sur ce dépôt. Il ne
> remplace aucun document : il dit **quoi lire**, **les règles qui ne se
> discutent pas** et **les pièges déjà payés**. Il est la version publique des
> règles qui ne vivaient jusqu'ici que dans la mémoire d'un agent (11/11/2026).
>
> Il applique la gouvernance `BRAT_EAT_MASTER_ENGINEERING_GOVERNANCE.md`
> (v1.1, 22/11/2026 ; v1.0 du 11/11), **adaptée au dépôt** : la documentation vit dans `brain/`,
> `REPRISE.md` et `CHANGELOG.md` — on ne crée pas de `docs/` parallèle.
>
> ⚠️ **Le dépôt est public** (au 11/11/2026, décision en attente). Rien ici, ni
> nulle part dans le dépôt : aucun mot de passe, aucun jeton, aucune clé.

---

## 1. À lire avant de toucher à quoi que ce soit

Tous les documents, classés : [`SOMMAIRE.md`](SOMMAIRE.md).

| Ordre | Lire | Pour |
|---|---|---|
| 0 | [`PROJECT.md`](PROJECT.md) puis [`PROGRESS.md`](PROGRESS.md) | Le projet et l'avancement en une page chacun (04/12/2026) |
| 1 | [`REPRISE.md`](REPRISE.md) — d'abord « ÉTAT AU … — LIRE D'ABORD », puis « SUJETS OUVERTS » et « Pièges du moment » | L'état réel : ce qui tourne, ce qui reste, ce qui a cassé |
| 2 | [`GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md`](GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md) | Où se trouve quoi |
| 3 | [`brain/ARCHITECTURE.md`](brain/ARCHITECTURE.md) et [`brain/AGENTS.md`](brain/AGENTS.md) | Comment c'est construit ; qui fait quoi |
| 4 | [`brain/BUGS_ET_INCIDENTS.md`](brain/BUGS_ET_INCIDENTS.md) et [`brain/DECISIONS/`](brain/DECISIONS/README.md) | Les bugs connus ; ce qui a été tranché, et pourquoi — ne pas défaire une décision sans la relire |
| 5 | Selon le sujet, dans [`brain/`](brain/) | `ORDER_STATE_MACHINE.md` (commandes), `REALTIME_CONTRACTS.md` (temps réel), `FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md` et `FRONTIERE_FLAIX_OPS.md` (Flaix), `CALENDRIER_SAISON.md` (saison), `DESIGN_SYSTEM.md` |
| 6 | Les derniers éléments de [`CHANGELOG.md`](CHANGELOG.md) | Ce qui vient d'être livré, et pourquoi |
| 7 | `git status` et `git log --oneline -10` | Ne jamais écraser un travail en cours |

En cas de doute entre un document et le code, **le code fait foi** — et le
document se corrige.

---

## 2. Règles absolues

1. **Ne jamais perdre une commande.** Une commande validée ne disparaît pas ;
   l'état serveur persistant est la référence, le temps réel n'est qu'un
   signal.
2. **Chaque transition de commande est tracée** (`orderAuditTrail`, écrit dans
   la même transaction que le statut — `orders.service.ts`, `transition`).
3. **Ce qui doit partir après un changement d'état est promis DANS la
   transaction**, puis rattrapé : la file `RealtimeOutbox` pour le temps réel,
   `orders.ready_announce_due_at` pour l'annonce « prête ». Jamais de
   « fire-and-forget » seul pour un signal qui compte.
4. **Flaix décide** des créneaux de retrait et du rythme quand il pilote un
   lieu. **Pour une commande Flaix, c'est l'opérateur Flaix qui dit « prête »,
   à la main** (tranché par Rémi le 11/11/2026). BreakEat n'écrase pas ses
   décisions.
5. **Les droits se vérifient côté serveur**, à chaque ressource. Masquer un
   bouton n'est pas une protection. Aucun accès d'une organisation à une
   autre ; le super admin est l'exception voulue (rôle relu en base).
6. **Aucun secret** dans le code, Git, l'app, les journaux ou une conversation.
   Variables d'environnement seulement, documentées dans les `.env.example`
   sans valeur.
7. **Aucune migration destructive non testée** (voir § 5).
8. **Ne jamais affirmer qu'un test passe sans l'avoir exécuté.** Dire ce qui
   n'a pas pu être lancé, et pourquoi.
9. **Ne jamais déclarer « en ligne » ce qui n'est que poussé** : vérifier le
   déploiement (§ 6) avant de dire « à tester ».
10. **Aucun changement de règle métier sans le dire et le noter** (REPRISE,
    puis CHANGELOG).

---

## 3. Méthode de travail

**Diagnostiquer par les journaux, pas par hypothèses.** Devant un bug signalé,
la première action est de demander l'extrait pertinent — jamais de corriger à
partir des symptômes. (Le 06/09/2026, six heures d'hypothèses ; la cause tenait
en une ligne de journal Railway.)

- **Railway** → Deployments → Logs (journal *Deploy*, pas *Build*) : exceptions
  serveur ; une erreur dans l'app porte une `réf. xxxxxxxx` qui s'y retrouve.
- **Stripe** → Développeurs → Webhooks → « Tentatives récentes ». Un 200 vert
  dit seulement que le serveur n'a pas planté.
- **Vercel** → Logs du déploiement (tableaux de bord web).
- **Console du navigateur** : proposer **Ctrl + Maj + I** ou clic droit →
  Inspecter. **Jamais F12** (sur le poste de Rémi, F12 ouvre la calculatrice).

**Petit périmètre.** Une tâche se relit, se teste et s'annule seule. Pas de
refactor hors sujet, pas de dépendance sans justification.

**Vérifier.** Selon le risque : tests unitaires, intégration, lint, typage,
build — puis le rendu réel quand c'est visible (aperçu local, captures).

**Documenter en fin de tâche :**
- `CHANGELOG.md` : une entrée par livraison notable (le *pourquoi*, pas
  seulement le *quoi*), et la ligne de version dans `brain/ROADMAP.md` ;
- `REPRISE.md` : l'état, les sujets ouverts, les pièges découverts ;
- un bug ou un incident : une ligne dans `brain/BUGS_ET_INCIDENTS.md` ;
- une décision qui engage : une fiche dans `brain/DECISIONS/` ;
- un audit reçu (Codex…) se range dans `brain/audits/` avec la réponse ;
- un compte rendu daté pour les tâches importantes (migration, paiement,
  intégration Flaix, sécurité, incident) : `brain/taches/`, au modèle
  `brain/taches/MODELE.md`.

**« Mettre les documents à jour » = TOUS, À CHAQUE FOIS** (Rémi, 30/11/2026 :
un repreneur, un acheteur ou une IA doit pouvoir reprendre le dossier). En plus
de la liste ci-dessus, passer à chaque livraison notable :
`brain/ENGINEERING_MANUAL.md`, `GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md`,
`brain/DOMAIN_MODEL.md`, `brain/ARCHITECTURE.md`, `brain/TESTING_STRATEGY.md`,
`brain/AGENTS.md`, `brain/DEPLOIEMENT.md`, `brain/SECURITE.md`,
`brain/DESIGN_SYSTEM.md`, le Word des phases
(`NODE_PATH="$(npm root -g)" node GUIDE_DEVELOPPEMENT/generer-phases-docx.js`) et **`SOMMAIRE.md`** (le
classement de tous les documents). Un document sans rien à ajouter se laisse —
mais on l'a vérifié.

---

## 4. Vocabulaire devant le client

| Dire | Jamais |
|---|---|
| **« partager l'addition »** | « ardoise », « tournée » (vocabulaire interne du module `order-splits` — y compris dans les messages d'erreur du backend, qui remontent tels quels) |
| **« la commande ouvre à 08:00 »**, avec le jour s'il n'est pas aujourd'hui | « les buvettes ouvrent », « précommander », « réserver » |
| **BreakEat** (l'app, en un mot) | — ; **Break Eat** (deux mots) reste la société (SAS BREAK EAT APP) dans les textes légaux : ne pas « harmoniser » |
| Le client est **tutoyé** dans l'app (« Ta commande est prête ») | — |

Dans la **console** (depuis le 16/11/2026) : « **point de retrait** » = la
buvette (`Supplier`) ; « **comptoir de retrait** » = le `PickupPoint` où l'on
récupère. Jamais « fournisseur » devant un club.

Trois moments distincts : le lien du match (le club), **l'ouverture de la
commande** (donnée par **Flaix**, match par match, `Event.ordersOpenAt` importé du
flux — décision de Rémi du 25/11/2026 ; à défaut, l'heure du lieu
`Venue.ordersOpenAt`), les créneaux de retrait
(**Flaix** — ne jamais en inventer ni en afficher un de BreakEat, ils changent
sans qu'on l'apprenne ; l'heure que Flaix annonce lui-même au client se montre
telle quelle, et une commande prête AVANT cette heure le dit — ADR-0028).

---

## 5. Base de données et migrations

- Toute modification de schéma = une migration versionnée dans
  `backend/prisma/migrations/`.
- **Les clés de cette base sont en `UUID`, pas en `TEXT`** : Prisma écrit
  `TEXT` par défaut pour `String @default(uuid())`. Une clé étrangère `TEXT`
  vers une colonne `UUID` a arrêté la production du 23 au 25/10/2026. Le SQL
  dit le type de la **colonne**, pas celui du langage.
- Avant de pousser une migration écrite à la main : `pnpm db:verifier` dans
  `backend/` (Docker requis). Sans Docker, la CI la rejoue sur un PostgreSQL
  réel avant les tests d'intégration — **attendre la CI verte**.
- Une migration en échec en production (`P3009`) bloque toutes les suivantes
  et Railway **continue de servir l'ancienne version** : voir la procédure
  dans `REPRISE.md` (« UNE MIGRATION ÉCRITE À LA MAIN SUIT LA BASE »).

---

## 6. Déploiement — qui déploie quoi

| Quoi | Comment | Vérifier |
|---|---|---|
| **backend** | Railway, automatique sur `main` (`watchPatterns: /backend/**`) | `curl -s https://breakeat-admin-production.up.railway.app/health` → le champ `commit` doit égaler `origin/main` |
| admin, back-office, operator, mobile web | Intégration Git de Vercel, automatique | Panneau Deployments de Vercel |
| **app iOS / Android** (natif) | EAS : `npx eas-cli build --platform ios --profile beta`, puis `npx eas-cli submit --platform ios --profile beta --id <build>` | TestFlight |
| **mise à jour à distance** (JavaScript de l'app) | Workflow GitHub « Mise a jour a distance » (lancé à la main), ou `eas update` depuis le poste (16 Go, 21/11/2026 ; voie suivie depuis décembre). **Quatre publications** depuis la 1.1.6 : 1.1.6, 1.1.5, `1.1.4 · ios`, `1.1.3 · android` (`REPRISE.md`) | Run vert sur GitHub, ou « Published! » ×4 — **ne rien modifier dans le dépôt pendant la publication** (EAS refuse un dossier modifié ; des fichiers personnels NON SUIVIS à la racine la bloquent aussi — code suivi propre et poussé : `EAS_NO_VCS=1` pour la commande, 15/12) |
| **version minimale de l'app** (ADR-0025) | Back-office → « Version de l'app » (SUPER_ADMIN) | Seulement une fois la build **en ligne** sur le store de la plateforme |

**Règle de version (`runtimeVersion` = version de l'app) :** tout changement
**natif** (icône, permission, module natif, Live Activity, config Expo) →
**monter `version` dans `apps/mobile/app.config.js`** avant la build. Sinon une
mise à jour à distance écrite pour la nouvelle build serait envoyée aux
anciennes. Conséquence : les builds d'une version plus ancienne ne reçoivent
plus les mises à jour à distance.

Ne jamais déployer en production ni publier une mise à jour à distance sans
l'accord de Rémi.

**Pousser sur `main` — autorisé (décision de Rémi, 21/11/2026).** L'agent,
en session locale comme dans le cloud, pousse **directement sur `main`**,
sans pull request à fusionner par Rémi. Ce push met en production (Railway,
Vercel) et la CI ne vérifie **qu'après** ; donc, à chaque fois :
1. **avant** : tests, typage et lint des parties touchées, réellement lancés
   en local ; une migration écrite à la main passe par `pnpm db:verifier`
   (Docker) — sans Docker, passer par une pull request pour que la CI la
   rejoue AVANT `main` ;
2. **après** : CI verte sur `main`, puis `/health` → `commit` = `origin/main`
   (si la session ne joint pas Railway, demander la valeur à Rémi) ;
3. ce n'est **pas** un accord pour la mise à jour à distance de l'app, une
   build, une soumission aux stores ou le passage de Stripe en mode live :
   ceux-là se demandent à chaque fois.

---

## 7. Pièges techniques déjà payés

- **L'app réelle est `apps/mobile/App.expo.tsx`** (`"main": "index.expo.js"`),
  sur TOUTES les plateformes (web, iOS, Android). `App.tsx` et
  `root-navigator.tsx` ne sont jamais livrés : y corriger un bug ne change rien.
- **Deux copies de React** = crash iOS « useState of null ». Les singletons
  forcés dans `apps/mobile/metro.config.js` l'empêchent : **ne pas retirer ce
  bloc**.
- **`Alert.alert` ne fait rien sur le web** : utiliser `showAlert` /
  `confirmAction` de `apps/mobile/src/lib/alert.ts`.
- **Tests mobiles** : Jest ne résout pas l'alias `@lib` ; un module importé par
  alias se moque avec `{ virtual: true }`, et les variables utilisées dans
  `jest.mock` doivent commencer par `mock`.
- **L'icône iOS est au format Icon Composer** (`apps/mobile/assets/breakeat.icon`,
  branché par `ios.icon`) — **validée nette sur iPhone le 11/11 (build 44), ne
  pas revenir à un PNG** : iOS 26 habille toute icône PNG de reflets, d'ombre et
  d'un dégradé, et le B paraissait flou. Pour la changer : refaire
  `Assets/b.png` (1024, fond transparent), garder `icon.json`, monter `version`,
  nouvelle build. Détail dans `REPRISE.md` (« L'icône iOS »).
- **Les lieux BreakEat s'ouvrent et se ferment seuls** (chaque minute,
  `events/ouverture-automatique.service.ts`, ADR-0009) et les points de
  retrait se rattachent **à la naissance** seulement : ne jamais ajouter
  d'automatisme qui repasse sur une désactivation manuelle.
- **« Au plus vite » = créneau `null`, et `null` s'envoie** au serveur
  (`apiChoisirCreneau(cart.id, selectedSlotId)`, toujours) : sinon le panier
  réutilisé garde l'ancien créneau (BUG-2026-021, ADR-0011).
- **Le poste de développement** : depuis le 21/11/2026, un nouveau PC
  (16 Go, Ryzen 7 ; l'ancien, à 6 Go, est hors service). La suite Jest
  complète peut tourner en local ; si la mémoire manque malgré tout, revenir
  à `-i` et `NODE_OPTIONS=--max-old-space-size=1000`. Le projet est cloné dans
  `C:\dev\breakeat-admin`, **hors de OneDrive** (OneDrive abîme le dossier
  `.git`).
- **Le typage du serveur, c'est `pnpm run typecheck`**, pas `tsc --noEmit`
  seul : le script vérifie AUSSI `tsconfig.tests.json`, donc
  `test/integration/` (le banc d'essai construit les services à la main).
  Le 22/11/2026, un argument ajouté au constructeur de `BackofficeService` a
  passé `tsc -p tsconfig.json` en local et cassé la CI sur `main`. Avant de
  pousser un changement de constructeur ou de service partagé, lancer aussi
  les tests d'intégration : Docker, `postgres:18-alpine` sur le port 15432 et
  `redis:7-alpine` sur le port 16379 (les ports 55432 et suivants sont réservés
  par Windows), `prisma migrate deploy`, puis `pnpm test:integration` avec
  `DATABASE_URL_TEST` et `REDIS_URL_TEST`.
- `pnpm` : sur le nouveau poste, `pnpm` 11.3.0 (la version de
  `packageManager`) est dans le PATH ; `corepack pnpm …` marche aussi. Docker
  Desktop y tourne : `pnpm db:verifier` est possible en local. `gh` n'y est
  pas installé (21/11/2026).

---

## 8. Shell et Git

- **Messages de commit : toujours `git commit -F <fichier>`**, jamais `-m`. Les
  messages citent des chemins entre backticks, que bash *exécute* et efface du
  message.
- Le terminal de Rémi est **PowerShell** : une commande à lui donner ne
  contient **jamais `&&`** — une commande par bloc, sans `cd` en préfixe.
- Pas de `git add .` aveugle : ajouter les fichiers concernés, relire
  `git show --stat` avant de pousser.
- Pas de force-push sur `main`, pas de réécriture d'historique partagé.
- Fin de commit : `Co-Authored-By:` de l'agent qui a écrit le code.

---

## 9. Fin de tâche — la liste

- [ ] Périmètre respecté, diff relu, rien hors sujet.
- [ ] Tests ajoutés ou adaptés, **réellement exécutés** ; ce qui n'a pas pu
      l'être est dit.
- [ ] Lint et typage sur les fichiers touchés.
- [ ] Migration rejouée (local ou CI) si le schéma a changé.
- [ ] Aucun secret ajouté.
- [ ] `CHANGELOG.md` (+ ligne `brain/ROADMAP.md`), `REPRISE.md` à jour.
- [ ] Déploiement vérifié (§ 6) avant de dire « en ligne ».
- [ ] Compte rendu à Rémi : fait, fichiers, tests lancés et résultats, risques,
      suite.
