# Compte rendu — La commande fermée dans Flaix ; « Click & Collect indisponible »

- **Date :** 28-29/11/2026
- **Agent / développeur :** Claude Code (session locale), à la demande de Rémi
- **Commit(s) :** `4d81cd4` (1.7.83) ; mises à jour à distance `c21d9bf`
- **Bug / décision liés :** ADR-0018 (complément du 29/11), ADR-0009
- **Statut :** TERMINÉ dans le code et publié. **La fermeture par Flaix reste à
  vérifier en vrai.**

## Objectif
- Quand Rémi ferme la commande dans les réglages de Flaix, l'app doit l'afficher
  fermée.
- Un événement sans assez d'affluence doit pouvoir être déclaré « Click &
  Collect indisponible ».

## Avant
L'app fermait la commande seulement à la fin du match (`fin` du flux). Le flux
donnait déjà `commande.ouverte`, mais BreakEat ne le lisait pas. L'import
tournait toutes les 10 minutes.

## Cause
Confirmée par lecture du code (`lireFluxMatchs` ignorait `ouverte`) et par le
flux réel collé le 24/11 (`"commande":{"ouverte":false,…}`).

## Ce qui a été fait
- Import toutes les **5 minutes**.
- `fermetureFlaix` : `false` après l'heure d'ouverture → fermé ; `true` →
  rouvert ; `false` avant l'heure d'ouverture → rien.
- `Event.clickCollectIndisponible` : une coche à la création et sur la fiche.
- La fenêtre de commande exclut ces deux cas.
- La saison rend `indisponible` par match.
- L'app affiche « Click & Collect indisponible pour cet événement » ou
  « Commande fermée ».

## Fichiers
Voir CHANGELOG 1.7.83. Fichiers principaux :
- `flux-matchs-flaix.ts`, `import-matchs-flaix.service.ts` ;
- `fenetre-commande.ts`, `public-venues.controller.ts`, `cart.service.ts` ;
- `events.service.ts` et ses DTO ;
- console : `events/[id]/page.tsx`, `events/page.tsx`, `statut-evenement.ts` ;
- app : `saison.screen.tsx`.

## Base de données
Migration `20261128_click_collect_et_fermeture_flaix` : une colonne booléenne
(faux par défaut) et une colonne de date nullable. Aucune ligne n'est
réécrite. Rejouée sur une base vierge (`pnpm db:verifier`), appliquée en
production (`/health` = `4d81cd4`).

## Tests
| Quoi | Résultat |
|---|---|
| Serveur (dont `fermetureFlaix`, la fenêtre et l'import) | 1245/1245 |
| Intégration (Docker) | 237/237 |
| Admin, app | 33/33, 210/210 |

Non lancé : une vraie fermeture dans Flaix. Les flux n'avaient aucun match à
venir.

## Risques restants
- Si Flaix ne met pas `ouverte` à jour à la fermeture, rien ne remonte : il
  faudra le demander à son développeur.
- Délai de 5 minutes au plus.

## Retour arrière
- Revenir au commit précédent : les colonnes restent, inertes.
- Décocher « Click & Collect indisponible » rouvre la commande.
