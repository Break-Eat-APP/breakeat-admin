# Compte rendu — Les blasons automatiques

- **Date :** 29/11/2026
- **Agent / développeur :** Claude Code (session locale), à la demande de Rémi
- **Commit(s) :** `63541de` (1.7.84), `71e18d8` (1.7.85, le blason devant
  l'affiche)
- **Bug / décision liés :** —
- **Statut :** TERMINÉ dans le code et en ligne. **La bibliothèque est vide** :
  les clubs (Ligue Magnus, Ligue 1…) restent à saisir.

## Objectif
« Une automatisation des logos pour chaque club » : ne plus poser le blason de
l'adversaire match par match.

## Avant
Le flux Flaix donne `adversaire: null` et aucun logo. Chaque blason se posait à
la main sur la fiche du match. Et l'affiche importée de Flaix passait devant le
blason dans l'app.

## Ce qui a été fait
- `adversaireDuNom` : l'adversaire lu dans le nom du match.
- La table `blasons_clubs` et la page back-office « Blasons des clubs ».
- Un enregistrement complète aussitôt les matchs à venir sans blason.
- L'import et la création d'un événement posent adversaire et blason tout
  seuls, sans jamais remplacer une saisie manuelle.
- App : le blason passe devant l'affiche (`afficheAMontrer`).

## Fichiers
- Créés :
  - `backend/src/modules/blasons/` ;
  - `modules/events/blasons.ts` (+ spec) ;
  - `test/integration/blasons.int-spec.ts` ;
  - back-office `blasons/page.tsx` ;
  - app `lib/visuel-match.ts` (+ test).
- Modifiés : `flux-matchs-flaix.ts`, `import-matchs-flaix.service.ts`,
  `events.service.ts`, `schema.prisma`, `app.module.ts`, back-office
  `layout.tsx` et `backoffice-client.ts`, app `vignette-evenement.tsx` et
  `saison.screen.tsx`.

## Base de données
Migration `20261129_blasons_clubs` :
- table neuve, clé UUID, nom unique, variantes en `TEXT[]` ;
- rejouée sur une base vierge, appliquée en production (`/health` =
  `63541de`).

## Tests
| Quoi | Résultat |
|---|---|
| Serveur | 1255/1255 |
| Intégration | 239/239 |
| Back-office | 21/21 et `next build` |
| App | 213/213 |

## Risques restants
- Recherche par égalité normalisée : une variante non saisie ne trouve rien.
- Les logos sont des adresses d'images : leur disponibilité et leurs droits
  dépendent de la source choisie.

## Suite
Remplir la bibliothèque. Choisir la source des logos avec Rémi.
