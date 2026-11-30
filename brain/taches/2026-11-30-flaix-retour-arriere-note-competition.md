# Compte rendu — Flaix : retour en arrière, « Note ta commande », compétition

- **Date :** 30/11/2026
- **Agent / développeur :** Claude Code (Opus 5.5)
- **Commit(s) :** `8993c49` (1.7.94), `00f595f` (1.7.95), lot 1.7.96
- **Bug / décision liés :** BUG-2026-061, BUG-2026-062
- **Statut :** PARTIEL — serveur et app publiés jusqu’à 1.7.96 ; 1.7.97 (audit Codex) : serveur et app publiés le 30/11 ; rendu natif à vérifier sur téléphone.

## Objectif
Qu'une commande Flaix remise en préparation après « récupérée » soit suivie ;
que « Note ta commande » (lien et rappel 10 min après la remise) ne se perde
plus ; afficher la compétition d'un match sous l'adversaire.

## Avant
Rémi : la commande restait « récupérée » dans l'app après un retour en arrière
dans Flaix ; le lien « Note ta commande » manquait ; le rappel n'arrivait plus.

## Cause
- Retour en arrière : **confirmée par le code** — un suivi clos n'était plus relu.
- Note : **probable** — le lien et le rappel exigeaient que le suivi ait VU la
  remise ; un rappel sans appareil inscrit était abandonné sans trace ; une
  erreur d'une autre étape du tour annulait les rappels. Journaux de l'essai
  non consultables (déploiement remplacé).
- Hors code : si l'opérateur Flaix ne marque jamais la remise, aucun rappel.

## Ce qui a été fait
Voir CHANGELOG 1.7.94 à 1.7.96 et l'auto-audit du 30/11.

## Fichiers
- Créés : `backend/src/modules/events/competition.ts` (+ spec), migration
  `20261130_competition_evenements`.
- Modifiés : `surveillance-commandes-flaix.service.ts`, `flux-matchs-flaix.ts`,
  `events.service.ts`, `blasons.ts`, consoles (fiche, création), app
  (`saison.screen.tsx`, `order-history.screen.tsx`).

## Base de données
`ALTER TABLE "events" ADD COLUMN "competition" TEXT` : nullable, aucune ligne
réécrite. Rejouée sur base vierge (`db:verifier`) et en CI ; appliquée en
production (`/health` = `8993c49`).

## Tests
Intégration 242/242 (dont retour en arrière et remise lue dans la liste),
serveur 1273/1273, app 233/233.

## Suite
Publier l'app (1.7.95 + 1.7.96) ; décider du repli du rappel ; rappel de note
pour les commandes BreakEat ; vérifier sur téléphone.

## Suite du 30/11 au soir — audit chirurgical Codex (1.7.97)

- **Bugs :** BUG-2026-063 (faux « prête »), BUG-2026-064 (rappel perdu sur
  échec), BUG-2026-065 (compétition trop gourmande). Réponse :
  `brain/audits/REPONSE_AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md`.
- **Base :** migration `20261130b_relance_note_reprises` — deux colonnes sur
  `suivis_commandes_flaix` (`essais_relance_note INTEGER NOT NULL DEFAULT 0`,
  `relance_note_apres TIMESTAMP(3)`), défaut constant, aucune ligne réécrite.
  Rejouée sur base vierge (`db:verifier`).
- **Règle nouvelle (dite à Rémi) :** après un faux « prête » corrigé dans
  Flaix, le client reçoit de nouveau « prête » au vrai passage.
- **Tests :** intégration 246/246 (4 nouveaux), serveur 1274/1274, app 233/233.
- **Décidé (Rémi, 30/11) :** pas de repli du rappel de note — la remise est
  toujours marquée pendant un événement.
- **Publié le 30/11** (accord de Rémi) : 1.1.5 `dd3ff8fd`, 1.1.4 ios `1ea38deb`, 1.1.3 android `689f040b`.
- **Suite :** VoiceOver,
  TalkBack et marges des blasons à voir sur un téléphone.
