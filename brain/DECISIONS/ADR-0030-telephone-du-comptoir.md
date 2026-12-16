# ADR-0030 — Le téléphone du comptoir : la carte VOLT scannée décompte les Éclairs

- **Date :** 16/12/2026
- **Statut :** ACCEPTÉE
- **Décidée par :** Rémi (« Oui, code-la avec le scan de la carte », 16/12 ; captures validées par « Oui, pousse »), instruite par l'agent
- **Liée à :** 1.7.171 ; ADR-0021 (Rewards : l'opératrice décide) ; ADR-0023 (la carte membre en lecture seule — **révisée ici**)

## Contexte
Rémi, le 16/12 : le QR de la carte ou de la récompense ouvrait l'app
opérateur BreakEat, qui demande une connexion. Or les équipes des buvettes
travaillent dans **Flaix**, sans compte BreakEat. Il voulait « un lien qui
ouvre une fenêtre pour valider les points du client », « juste une touche »,
« beaucoup plus simple qu'une reconnexion à un dashboard ».

## Options étudiées
1. Des comptes opérateur BreakEat pour chaque buvette — refusé : un mot de
   passe de plus, partagé entre bénévoles.
2. Un lien public qui décompte sans contrôle — refusé : n'importe qui avec
   une photo de la carte dépenserait les Éclairs du client.
3. **Le téléphone du comptoir** — retenu : le club autorise une fois un
   téléphone de sa buvette depuis sa console, sans mot de passe ; ce
   téléphone seul peut ensuite décompter.
4. Garder « Utiliser » obligatoire (la carte ne fait que montrer) — écarté à
   la demande de Rémi : le scan de la carte suffit.

## Décision
- **Autoriser un téléphone** : la console (VOLT CLUB · Rewards → « Les
  téléphones du comptoir ») affiche un QR valable **30 minutes**
  (`/comptoir?c=…`, un code neuf à chaque fois, seule son empreinte SHA-256
  est gardée). Le téléphone le scanne, se nomme, reçoit un jeton gardé dans
  son navigateur (le serveur n'en garde que l'empreinte). Le club voit chaque
  téléphone (nom, date, dernier usage) et peut le **retirer** ; masquer le QR
  l'annule.
- **La carte scannée décompte** (changement de règle : ADR-0023 disait « la
  carte ne dépense pas ») : un téléphone autorisé qui scanne la carte voit
  les produits accessibles et touche « Remettre » sous celui qu'il donne ;
  les Éclairs du palier sont décomptés aussitôt (utilisation `REMISE`,
  `remiseParComptoirId`, mouvement `DEPENSE`). C'est toujours la buvette qui
  décide, jamais le client (ADR-0021).
- **Le QR de la carte tourne** toutes les 30 s (`&t=&s=`, preuve HMAC avec un
  secret propre au client, `users.carte_secret`) ; une preuve vaut 5 minutes
  au plus pour décompter. Une capture ou une carte prêtée ne sert pas.
- **Un code tapé à la main** (sans preuve) montre les Éclairs mais ne
  décompte rien.
- **Un double toucher** ne décompte qu'une fois (clé `cle_comptoir` unique,
  vérifiée sous verrou du portefeuille).
- **Un téléphone ne sert qu'au lieu qui l'a autorisé** (produit, récompense
  et carte relus pour ce lieu).
- Un téléphone **non autorisé** qui scanne voit « Montre ce code à la
  buvette », sans bouton. Le chemin « Utiliser » (récompense mise de côté
  15 min) reste, et le même téléphone le remet ou le refuse.

## Conséquences
- Migration additive `20261216_comptoirs_volt` : table `rewards_comptoirs`,
  deux colonnes sur `rewards_programmes`, deux sur `rewards_utilisations`,
  `users.carte_secret` (effacé à la suppression du compte).
- Routes publiques `rewards/comptoir/*` protégées par l'en-tête `X-Comptoir`
  (pas de session) ; routes console sous `…/rewards/comptoirs`.
- Les anciennes versions de l'app montrent un QR fixe : lisible au comptoir,
  sans décompte, jusqu'à la mise à jour à distance.
- Un téléphone perdu garde l'accès jusqu'à ce que le club le retire.
