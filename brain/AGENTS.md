# Les agents sur BreakEat — qui fait quoi, et comment

> **Mis à jour le 04/12/2026** (audits Codex du jour : où chercher l'app, preuve par le test qui échoue, base d'intégration à soi). **Le 26/11/2026** (limites de l'agent : builds, envoi aux stores, manuel). **Réécrit le 11/11/2026** (gouvernance, étape 3). La version du 01/06/2026
> est dans l'historique Git. Les **règles** communes à tous les agents sont
> dans [`CLAUDE.md`](../CLAUDE.md) à la racine — ce fichier-ci dit les
> **rôles**, la **coordination** et le **compte rendu**.

## La règle de base

Tout agent, avant de coder : lit `CLAUDE.md`, puis `REPRISE.md`, puis les
documents de `brain/` utiles à la tâche ; regarde `git status`. Aucun agent
n'invente une règle métier qui contredit `brain/` ou `brain/DECISIONS/` :
s'il pense qu'elle est fausse, il le **dit** à Rémi au lieu de la changer.

## Les rôles, tels qu'ils sont pratiqués

| Qui | Rôle réel | Limites |
|---|---|---|
| **Rémi** | Décide du produit et des règles métier ; valide les déploiements, les mises à jour à distance, les builds ; détient tous les accès (Railway, Stripe, Vercel, Apple, Google, Expo, GitHub) | — |
| **Claude Code** | Agent principal : diagnostic, conception, implémentation, tests, documentation, builds et envois TestFlight à la demande ; **guide** Rémi dans App Store Connect et la Play Console (textes, visuels, déclarations vérifiées dans le code, contrôle des `.aab`) | Ne voit aucun tableau de bord (Railway, Stripe, Vercel, stores) : **demande les journaux ou une capture** ; ne saisit jamais d'identifiant ; n'accepte aucun contrat à la place de Rémi ; ne publie rien sans son accord |
| **Claude Code — ce qui demande Rémi (26/11/2026)** | — | **15 builds EAS par mois** : aucune build sans son accord. Les mises à jour à distance se demandent à chaque fois (« Oui, publie-les »), puis partent sur **chaque version installée** (voir `brain/DEPLOIEMENT.md`). L'envoi d'une build à Apple (`eas submit`) a été **bloqué par le mode automatique** de Claude Code le 26/11 : Rémi le lance lui-même. La clé Play n'est pas sur le poste : l'`.aab` se dépose à la main |
| **Codex** | **Audits** : relecture du code et des changements récents, rapports datés (`AUDIT_*.md`) | Ne modifie pas le code ; ses rapports se rangent dans `brain/audits/` avec la réponse de Claude (corrigé / écarté / assumé, et pourquoi) |
| **Cursor** | Pas utilisé à ce jour | S'il l'est : mêmes règles, et jamais sur les mêmes fichiers qu'un autre agent en même temps |
| **Développeur Flaix** | Construit côté Flaix ce que décrit `brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md` (dossier PDF : `brain/livrables/`) | N'a pas accès à ce dépôt à ce jour |

## Coordination

- **Un modèle fourni par Rémi (capture, image, vidéo générée par IA) se
  regarde image par image avant d'être intégré** (07/12/2026) : la vidéo de
  la fête des Éclairs portait un faux écran de téléphone, un filigrane et un
  chiffre figé ; elle a servi de modèle, l'animation a été redessinée dans
  l'app (ADR-0024). Les choix de design se proposent en maquettes (plusieurs
  options, une recommandée), Rémi tranche.
- **Un seul agent par tâche et par fichier.** Un autre peut relire et
  commenter, pas écraser.
- Un audit reçu est **vérifié dans le code** avant d'être corrigé : un
  constat peut être faux, déjà corrigé, ou un choix assumé.
- Tout ce qui est décidé en conversation et qui doit durer va dans le dépôt
  (REPRISE, `brain/DECISIONS/`, `brain/BUGS_ET_INCIDENTS.md`, `CLAUDE.md`) —
  jamais seulement dans la mémoire d'un agent.

## Le compte rendu de fin de tâche

**Toujours**, à Rémi, en fin de tâche : ce qui a été fait, les fichiers
touchés, les **tests réellement lancés** et leurs résultats (et ce qui n'a
pas pu l'être), les risques, la suite.

**Dans le dépôt :**

| La tâche | Où l'écrire |
|---|---|
| Toute livraison notable | `CHANGELOG.md` (le pourquoi) + la ligne de version dans `brain/ROADMAP.md` |
| L'état change (ce qui tourne, ce qui reste, un piège découvert) | `REPRISE.md` |
| Un bug ou un incident | `brain/BUGS_ET_INCIDENTS.md` |
| Une décision qui engage | `brain/DECISIONS/` |
| **Tâche importante** : migration, paiement, intégration Flaix, sécurité, incident `SEV-0`/`SEV-1` | Un compte rendu daté dans `brain/taches/`, au [modèle](taches/MODELE.md) |
| **Tout bloc de code livré** (nouvelle fonction, nouveau service, nouvelle table) | `brain/ENGINEERING_MANUAL.md`, au format du manuel : quoi, pourquoi, comment, **références de code**, données, tests, risques, débogage. Plus la ligne dans `GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md` ; et `brain/DOMAIN_MODEL.md` si le schéma change |

`brain/TASK_SUMMARY.md` (jusqu'au 09/11/2026) est l'ancien journal des
tâches, gardé pour l'historique ; les nouveaux comptes rendus vont dans
`brain/taches/`.

## Les audits croisés (depuis le 29/11/2026)

- **Codex audite** ce que Claude Code livre ; ses rapports se rangent dans
  `brain/audits/`, et **chaque rapport reçoit une réponse** point par point
  (« Corrigé », « Réfuté, avec la mesure », « Retenu, pas maintenant »), dans
  le même dossier.
- **Avant un audit Codex, Claude Code fait son auto-audit**
  (`brain/audits/AUTO_AUDIT_CLAUDE_…`) : livraisons, tests réellement
  lancés, limites connues, et les points où un second regard a le plus de
  valeur.
- **Exemple** : l'audit « chirurgical » du 30/11 (1.7.90 → 1.7.96) a relevé
  quatre défauts confirmés dans le code (faux « prête », rappel de note perdu
  sur échec, compétition trop gourmande, ticket muet pour VoiceOver) ;
  réponse et corrections en 1.7.97, le jour même.
- **Mettre les documents à jour, c'est TOUS les documents** (CLAUDE.md § 3) :
  y compris ARCHITECTURE, TESTING_STRATEGY, ce fichier, DEPLOIEMENT, SECURITE,
  DESIGN_SYSTEM, le Word des phases et `SOMMAIRE.md`.
- **Exemple** (01/12) : deux rapports Codex (R2 en réel, charge à 2 000
  ouvertures) → 1.7.110 à 1.7.113 ; réponse :
  `brain/audits/REPONSE_AUDITS_R2_ET_CHARGE_STADE_2026-12-01.md`. Un retour
  de Rémi sur téléphone (« ce n'est pas direct ») a montré l'effet de bord
  d'une optimisation : la vérifier À L'ÉCRAN, pas seulement au banc.
- **Exemple** (01/12, 1.7.116) : l'audit « ouverture et réseau » a mesuré ce
  que ses retours ne disaient pas — la fiche d'un lieu instable à 1 000.
  Lire les TABLEAUX d'un audit, pas seulement sa liste de retours.
- **Deux agents, une base de test** (01/12) : Codex a tiré son banc sur les
  conteneurs d'intégration de Claude Code ; 5 tests Flaix ont échoué sur des
  lignes restantes. Chacun ses conteneurs, ou une base neuve avant de
  conclure.
- **Exemple** (01/12, 1.7.118) : un commentaire « rien de personnel dedans »
  était faux ; Codex l'a vérifié contre le code (droits des groupes). Un
  commentaire qui promet une propriété de sécurité se vérifie comme du code.
- **Auto-audit avant Codex, aussi pour un correctif de sécurité** (01/12,
  relecture de 1.7.118) : le correctif était bon dans le stockage, pas à
  l'écran. Pour 1.7.119, la réponse à l'audit sert d'auto-audit (testé / pas
  testé / où regarder).

- **Exemple** (04/12, 1.7.122 → 1.7.126) : six rapports Codex en une
  journée (notifications, compte, session à 10/15/20 min, réseau de stade).
  Deux leçons :
  - **l'app réelle est `apps/mobile/App.expo.tsx`** : un audit qui ne
    cherche que dans `src/` conclut à tort qu'un effet n'existe pas, et un
    document faux (`PREVIEW.md` disait l'inverse) induit l'auditeur en
    erreur — corrigé en 1.7.125 ;
  - **un audit sans défaut reçoit aussi une réponse**, qui dit ce qu'il a
    vérifié et ce qui reste à faire sur un vrai téléphone (le test en stade,
    le webhook de création de commande Flaix).
- **La preuve d'un correctif, c'est un test qui échoue sans lui.** Chaque
  correctif du 04/12 a son test vu rouge sur l'ancien code, puis vert.
- **Pendant une publication `eas update`, ne rien modifier dans le dépôt** (07/12/2026) : préparer le travail suivant hors du dépôt (dossier temporaire), ou mettre de côté (`git stash -u`) avant de publier ; vérifier « Published! » sur les quatre canaux.
- **Codex partage les conteneurs Docker** : les tests d'intégration de Claude
  Code tournent sur une base créée pour l'occasion, puis supprimée
  (`brain/TESTING_STRATEGY.md`).

## La relecture

Avant de pousser : relire le diff (`git show --stat`, puis le détail), rien
hors périmètre, aucun secret, tests et typage sur ce qui a changé. Après :
lire la CI, puis vérifier le déploiement (`/health` → `commit`) avant de
dire « en ligne ».
