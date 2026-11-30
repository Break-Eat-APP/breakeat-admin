# Auto-audit Claude Code — développements du 29/11 au soir au 30/11/2026

- **Périmètre :** `5d5f35d` (1.7.87, base de l'audit Codex « charge,
  connectivité, sécurité ») → `main` du 30/11/2026 (1.7.96).
- **Auteur :** Claude Code, à la demande de Rémi, avant un audit Codex.
- **Méthode :** relecture des diffs de chaque livraison, tests réellement
  lancés (chiffres ci-dessous), rendu vérifié dans un aperçu web avec des
  données simulées dans la page. **Pas de téléphone réel** dans la boucle ;
  les journaux Railway de l'essai de Rémi n'étaient plus consultables.
- **Pour Codex :** les « Points à examiner » en fin de document sont ceux où
  un second regard a le plus de valeur.

## Les livraisons

| Version | Commit | Quoi | Où |
|---|---|---|---|
| 1.7.88 | `11a6f6f` | Un démarrage raté arrête le processus (`demarrerOuQuitter`) ; Next.js 15.5.29 ; `effect` forcé ≥ 3.22.1 | serveur, consoles |
| 1.7.89 | `d8d4070` | « Mot de passe oublié » dans le dashboard et le back-office (le parcours serveur existait) | consoles |
| 1.7.90 | `203835b` | Lectures GET reprises 2 fois sur coupure ; polices et icônes importées une par une (export Android 17,3 → 7,3 Mo) ; le rayon filtre avant la projection de `/public/venues` (`proche` ×5 au banc) | app, serveur |
| 1.7.91 | `2a92d72` | Seule la dernière recherche des lieux s'affiche (`derniere-requete.ts`) ; reprises affinées (corps libéré, pause annulable, `TypeError` seulement) ; le délai de 15 s gardé avec le signal de l'écran ; raisons des failles ignorées | app, dépôt |
| 1.7.92 | `170b140` | « Mes commandes » : nouveau ticket (talon, ligne de découpe, talon arraché), deux onglets, « En cours » par défaut ; « Je suis arrivé » et « Y aller » retirés de la liste | app |
| 1.7.93 | `ecc0b0d` | Blasons : l'article de tête ignoré (« Les Rapaces de Gap » reconnu) ; variantes Spartiates, Rapaces | serveur, liste |
| 1.7.94 | `8993c49` | `Event.competition` (migration `20261130_competition_evenements`) : saisie, lue dans le nom, complétée par l'import Flaix ; affichée sous l'adversaire | serveur, dashboard, app |
| 1.7.95 | `00f595f` | Flaix : retour en arrière suivi ; remise lue dans la liste retenue ; rappel abandonné tracé | serveur, app |
| 1.7.96 | (ce lot) | Blasons montrés entiers ; « Note ta commande » relancé même si une autre étape du tour échoue ; « ouvre à null » corrigé ; correctif d'audit sur la remise retenue | app, serveur |

## Vérifications réellement lancées (30/11, sur `main` + ce lot)

- Serveur : `pnpm run typecheck`, lint des fichiers touchés, Jest **1273/1273**.
- Intégration (PostgreSQL 18 + Redis 7 dans Docker) : **242/242**.
- Migration : `pnpm db:verifier` (toutes rejouées sur base vierge) — appliquée
  en production (`/health` a servi `8993c49`).
- App : `tsc`, lint, Jest **233/233**.
- Dashboard : Jest 36/36, `next build` ; back-office : Jest 27/27, `next build` (1.7.89).
- Rendu : « Mes commandes » (en cours, récupérée, notée, annulée, rien en
  cours) et calendrier de la saison (blasons, compétition), export web avec
  réponses serveur simulées dans la page.

## Ce que cet audit a trouvé — et corrigé

1. **Remise retenue sur un suivi encore actif** (1.7.95) : clore un suivi
   actif d'après la liste laissait sa Live Activity sur « prête ». Limité aux
   suivis déjà clos ; un suivi actif voit la remise lui-même.
2. **Un tour de surveillance Flaix en erreur annulait « Note ta commande »** :
   la lecture, les Live Activities et les rappels étaient dans un même
   `try`. Chaque étape a désormais le sien.
3. **« La commande ouvre à null le jour de l'événement »** : un lieu Flaix sans
   heure réglée, un match sans heure Flaix. La phrase n'est plus dite sans heure.
4. **Blasons trop gros, coupés** : `cover` agrandissait les blasons serrés de
   la bibliothèque. `contain` + marge de 14 %.

## Limites connues, assumées

- **« Note ta commande » dépend de Flaix** : le rappel part 10 min après la
  REMISE ; si l'opérateur Flaix ne marque jamais la commande remise
  (`delivered`), BreakEat ne le sait pas et rien ne part. **Décidé par Rémi
  (30/11) : pas de repli** — pendant un événement, la remise est toujours
  marquée dans Flaix.
- **Pas de rappel de note pour une commande BreakEat** (hors Flaix) : jamais
  prévu.
- **Le mot « Reçue »** (ticket, Live Activity) peut se lire « j'ai reçu ma
  commande » : sujet ouvert (REPRISE). Le mot court de la Dynamic Island est
  natif : il ne change qu'avec une build.
- **Compétition** : une compétition effacée à la main sur un match Flaix dont
  le NOM la porte est reposée par l'import suivant (il complète un champ vide).
  Et un nom comme « Concert : Finale de la tournée » donne la compétition
  « Finale de la tournée » (faux positif rare, sans effet sur le blason).
- **Lien de saison direct** (`/Saison?venueId=…`) non déclaré dans les liens
  web : on revient sur « Lieux ». Sans effet sur iOS/Android.
- **Rendu natif non vu** : talon arraché (dents en carrés tournés), blasons,
  onglets — vérifiés sur le web seulement.

## Points à examiner (pour Codex)

1. `surveillance-commandes-flaix.service.ts` : `reprendreLesRetoursEnArriere`,
   `retenirLesRemisesVuesDansLaListe` et le découpage de `tourner` — courses
   entre deux instances, et interaction avec `rattraperActivites`.
2. `order-history.screen.tsx` réécrit (1591 lignes modifiées) : parité des
   gestes avec l'ancien écran (reçu, note BreakEat et Flaix, bandeaux produit
   manquant et remboursement), accessibilité des liens dans un ticket
   lui-même pressable.
3. `events/competition.ts` : la liste des compétitions reconnues et les
   motifs (début, fin, parenthèses) — faux positifs.
4. `blasons.ts` : l'article ignoré par `cleBlason` change aussi la
   déduplication des variantes dans `BlasonsService`.
5. `reprise-lecture.ts` + `delai-lecture.ts` : la combinaison signal de
   l'écran + délai + reprises sur un `fetch` React Native réel.
6. `demarrage.ts` : le comportement sous Railway (redémarrage effectif après
   `exit(1)`).
