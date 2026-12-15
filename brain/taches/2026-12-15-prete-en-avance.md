# 15/12/2026 — « Ta commande est prête, 8 min en avance » (1.7.167)

## Demande
Rémi : quand Flaix annonce une heure de retrait et que l'opérateur va plus vite,
un message qui met la solution en avant et fait plaisir au client. Maquette
locale validée (notification + ticket, 4 cas), puis « Oui, code-la », puis
« Oui, pousse » après les captures du vrai rendu.

## Ce qui a été fait
- Règles et texte : `flaix/avance-commande-flaix.ts` (ADR-0028).
- Suivi : l'heure promise gardée à la création du suivi, la dernière heure
  affichée avant « prête » à chaque lecture, l'heure « prête » et l'avance
  calculées une fois au passage à « prête » (remises à zéro si « prête » est
  retirée). Migration additive `20261215_avance_commande_flaix`.
- Notification : titre et corps avec l'avance ; journal Railway « Commande Flaix
  N prête : … — lieu …, point de retrait « … », N min d'avance (prévu HH:MM,
  affiché HH:MM) ».
- `GET /flaix/mes-commandes` et `GET /flaix/mes-suivis` rendent `preteLe` et
  `avanceMinutes` (les suivis du client seulement).
- App : « Prête à HH:MM · ~~HH:MM~~ » et pastille « ⚡ N min d'avance ».

## Tests lancés
Serveur 1486 / 118 suites ; intégration 279 / 37 sur PostgreSQL 18 (trois lieux,
chacun son point de retrait et son avance ; une heure repoussée ne gonfle pas
l'avance) ; app 380 / 49 ; typage et lint. Vrai rendu de l'app en local (build
web, faux serveur, trois commandes : Dôme en avance, Arena à l'heure, Palais des
sports en préparation).

## Pas vérifié
- La notification elle-même (pas d'affichage web d'un push) : texte prouvé par
  les tests.
- Le format réel des heures Flaix en production.
- Le vrai essai : une commande au Stade Marcel-Michelin (lieu d'essai), passée
  « prête » en avance par l'opérateur, et la notification sur le téléphone.

## Déploiement
- Serveur : Railway sert `efd86ba` (`/health`), migration appliquée, CI verte.
- App : publiée à distance le 15/12 sur accord de Rémi, « Published! » ×4 —
  1.1.6 `4bd5bb57`, 1.1.5 `1e7d927f`, `1.1.4 · ios` `482e99aa`, `1.1.3 · android` `e386a5bc`. Premier essai refusé : `requireCommit` et les fichiers personnels
  non suivis de Rémi à la racine ; republiée avec `EAS_NO_VCS=1`, le code
  suivi étant celui du commit poussé.

## Suite
- Lire le journal Railway au premier match pour voir les heures réelles.
