# ADR-0020 — Le jeton de renouvellement garde 60 secondes de grâce après sa rotation

- **Date :** 04/12/2026
- **Statut :** ACCEPTÉE — serveur 1.7.126
- **Décidée par :** l'agent, sur l'audit Codex du 04/12/2026
  (`brain/audits/AUDIT_SESSION_COMMANDE_FLAIX_10_15_20_MIN_1_7_125_2026-12-04.md`,
  « réseau de stade »), Rémi informé (« je te laisse regarder »)
- **Liée à :** BUG-2026-083, la rotation des jetons (phase 29, ENGINEERING_MANUAL)

## Contexte
Le jeton d'accès vit 15 minutes ; l'app le renouvelle avec un jeton de
renouvellement (7 jours), que le serveur fait tourner à chaque usage. Jusqu'ici
l'ancien était **supprimé sur-le-champ**. Dans un stade plein, le réseau perd
des réponses : le serveur a fait la rotation, la réponse ne revient pas, l'app
garde un jeton déjà supprimé. Son essai suivant recevait 401 et le client était
déconnecté en plein match — alors qu'il n'avait rien fait de mal.

## Décision
1. À la rotation, l'ancien jeton n'est plus supprimé : son expiration est
   ramenée à **maintenant + 60 s** (`GRACE_ROTATION_MS`). Pendant ce délai, le
   même jeton rend une nouvelle paire ; ensuite il est refusé (et sa ligne
   supprimée à la première tentative).
2. Seule la première rotation raccourcit la vie du jeton ; un usage dans la
   grâce ne la prolonge pas. Un jeton révoqué entre-temps (déconnexion, mot de
   passe changé, compte supprimé : `deleteMany` par compte) est refusé.
3. Côté app (même version), un renouvellement qui n'obtient pas de réponse
   (réseau, délai de 10 s, 5xx) est une **panne** : la session est gardée et
   l'erreur se réessaie. Seul un refus explicite (400, 401, 403) déconnecte.
   Deux essais, 1,5 s d'écart, avec le même jeton — d'où le besoin de la grâce.

## Conséquences
- Un jeton volé reste utilisable au plus 60 s après un usage légitime. C'est la
  pratique courante (« reuse interval » d'Auth0, « grace period » d'Okta) ; la
  détection de réutilisation au-delà n'existe pas ici et n'est pas ajoutée.
- Deux renouvellements simultanés passent tous les deux (plus de 401 pour le
  second) ; deux paires valides coexistent, la seconde inutilisée expire à 7 jours.
- Aucune migration : seule la date d'expiration de la ligne change.
