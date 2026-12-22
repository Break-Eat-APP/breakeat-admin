# ADR-0032 — « Envoyer à un proche » : un lien public, sans donnée personnelle, qui se ferme seul

- **Date :** 22/12/2026
- **Statut :** ACCEPTÉE
- **Décidée par :** Rémi (« transférer mon bon de commande pour récupération », maquettes validées, « Oui, les deux », puis « Oui, mets en ligne », 22/12), instruite par l'agent
- **Liée à :** 1.7.180 ; ADR-0005 (Flaix encaisse) ; ADR-0015 (le suivi des commandes Flaix en base) ; ADR-0031 (pas de commande sans compte)

## Contexte
Au stade, on commande souvent pour quelqu'un d'autre : le client faisait une
capture du ticket et l'envoyait par WhatsApp à celui qui allait chercher la
commande. Une capture ne dit pas si la commande est prête : le proche faisait
la queue pour rien, ou revenait trop tard.

Flaix a déjà une page de suivi publique par commande (`/api/public/orders/<jeton>`),
mais elle porte un bouton « Télécharger le reçu » dont le PDF montre le nom,
le téléphone, l'e-mail et le prix du client. Elle est aussi aux couleurs de
Flaix, en « vous ».

## Options étudiées
1. Message sans lien (numéro, point de retrait, contenu) — simple, mais le
   proche ne sait pas quand y aller.
2. Partager le lien de suivi Flaix — écarté : le reçu y expose l'identité du
   client à quiconque reçoit le message transféré.
3. **Une page BreakEat à nous, publique, par lien secret** — retenu.

## Décision
- **Le lien** : un code de 12 caractères tirés au hasard (~70 bits), un par
  commande ; envoyer deux fois donne le même lien. Seul le client de la
  commande l'obtient, pour une commande EN COURS (BreakEat : la commande est
  à lui ; Flaix : elle est dans SA liste, lue par l'e-mail de son compte).
- **La page** (`/bon/<code>` de l'app web, sans compte) montre le numéro, le
  lieu, le point de retrait, les articles (sans prix), l'heure de retrait
  annoncée et l'état en direct (envoyée, en préparation, prête, récupérée,
  annulée). **Jamais** le nom, l'e-mail, le téléphone, le prix ni un reçu —
  le serveur ne les envoie pas (tenu par un test sur une vraie base).
- **Sa durée de vie** : ouverte **2 h après la remise** (« Déjà récupérée »,
  pour que personne ne se déplace pour rien), puis fermée ; **12 h après la
  commande** au plus tard. Fermée, elle ne dit plus rien de la commande.
- **Aucun appel à Flaix** pour la page : l'état d'une commande Flaix est
  celui que la surveillance tient déjà en base (15 s avant « prête », 60 s
  après). Le code n'apparaît jamais dans un journal.

## Conséquences
- Le message peut circuler (groupe WhatsApp…) sans exposer le client.
- L'adresse du lien est celle de l'app web (`PUBLIC_WEB_URL`, aujourd'hui
  `breakeat-admin-mobile-rho.vercel.app`). Une adresse plus courte demande de
  relier un domaine dans Vercel et de changer cette variable — les anciens
  liens cesseraient alors de répondre.
- Le bouton n'apparaît sur les téléphones qu'après une mise à jour à distance
  (JavaScript seul : le partage est celui de React Native, déjà dans les builds).
- Pas de révocation à la main dans cette version : le lien se ferme seul.
- **Audit du 22/12 (1.7.181)** : la page n'est jamais gardée en cache
  (`private, no-store`) ; Flaix muet au moment de créer le lien = « réessaie »
  (503), pas « introuvable » ; un lien déjà donné se rend sans appeler Flaix.
- **Aperçu dans la messagerie (1.7.183)** : numéro, lieu, point de retrait et
  icône ; jamais l'état (l'aperçu est gardé en mémoire et resterait figé).
- Validé en vrai par Rémi le 22/12 (commande 1003, WhatsApp).
