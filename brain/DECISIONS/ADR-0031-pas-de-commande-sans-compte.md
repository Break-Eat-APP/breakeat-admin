# ADR-0031 — Pas de commande Flaix sans compte BreakEat

- **Date :** 18/12/2026
- **Statut :** ACCEPTÉE
- **Décidée par :** Rémi (« il me faut l'adresse mail obligatoire […] Ça ne doit plus arriver », puis « Oui, fais-le » et « Oui, pousse et publie », 18/12), instruite par l'agent
- **Liée à :** 1.7.175 ; BUG-2026-095 ; ADR-0003 (le lien de commande par événement) ; ADR-0005 (Flaix encaisse)

## Contexte
Le 16/12 au Palais des Sports, une cliente a payé trois fois la même
commande chez Flaix (n° 1111, 1112, 1115). Les journaux montrent deux
ouvertures du lien de commande **sans session** (20:51 et 20:54), juste
avant 1111 et 1112 : le serveur rendait alors le lien Flaix **sans
l'e-mail** du client. Ces deux commandes, payées, n'ont jamais été vues par
l'app : BreakEat ne retrouve une commande Flaix que par la page de
confirmation (dans l'app) ou par l'e-mail du compte, lu chez Flaix. Sans
confirmation, la cliente a recommencé.

L'e-mail est déjà obligatoire pour créer un compte (inscription, Apple,
Google). Le trou était ailleurs : on pouvait commander sans être connecté.

## Options étudiées
1. Laisser commander sans compte, Flaix demandant l'e-mail — écarté : il y
   est facultatif, et rien ne relie la commande à l'app.
2. Retrouver les commandes par le téléphone — écarté pour l'instant : le
   téléphone du profil n'est pas vérifié, on risquerait de montrer les
   commandes d'un autre.
3. **Exiger la connexion avant « Commander »** — retenu.

## Décision
- **App** : sans session, « Commander » dit « Connecte-toi pour commander —
  Ta commande s'affichera dans l'app et tu la suivras jusqu'au retrait »
  (« Me connecter » / « Plus tard »). Un 401 du serveur (session perdue
  entre-temps) mène au même message.
- **Serveur** (fait foi) : `GET /public/venues/:id/evenements/:eventId/commande`
  rend **401** sans session, et 401 aussi si l'e-mail du compte n'a pas pu
  être mis dans le lien (`mailDansLeLien`). Un jeton expiré rendait déjà 401
  et l'app renouvelle la session (04/12).

## Conséquences
- Toute commande Flaix passée depuis l'app porte l'e-mail du compte : elle
  remonte dans « Mes commandes » avec la Live Activity, même sans page de
  confirmation.
- Une app qui n'a pas la mise à jour, sans session, lit « La commande de ce
  match n'est pas ouverte » : message inexact, mais aucune commande ne part
  sans e-mail.
- **Hors de portée de BreakEat** : une commande passée directement sur le
  site Flaix (QR au stade…), ou un e-mail effacé à la main dans le formulaire
  Flaix. À traiter chez Flaix : verrouiller l'e-mail reçu par le lien, et
  prévenir d'une commande identique déjà payée quelques minutes plus tôt.
