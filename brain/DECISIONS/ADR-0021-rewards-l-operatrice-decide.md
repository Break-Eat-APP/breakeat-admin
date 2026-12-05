# ADR-0021 — Rewards : l'opératrice valide seule chaque remise ; le scan pour commencer

- **Date :** 05/12/2026
- **Statut :** ACCEPTÉE — rien n'est encore construit
- **Décidée par :** Rémi, le 05/12/2026, en réponse à l'analyse de son cahier
  des charges Rewards
- **Liée à :** `brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md`,
  `brain/rewards/AUDIT_PHASE_0.md`, `brain/rewards/MESSAGE_FLAIX.md`,
  ADR-0014 (Flaix encaisse), la règle 4 de CLAUDE.md (l'opérateur Flaix dit « prête »)

## Contexte
Le programme de fidélité (« Éclairs ») doit faire remettre un produit offert à
la buvette. Toutes les commandes passent par Flaix, que BreakEat ne pilote pas.
Plusieurs façons de remettre la récompense ont été discutées : le client glisse
un bouton « récupérer » devant l'opératrice ; l'opératrice scanne un QR code ;
le produit est ajouté à 0 € dans la commande Flaix ; une commande à 0 € est
créée chez Flaix.

Rémi a écarté tout geste du client : « il ne faut pas faire confiance au client
et les laisser faire trop de choses ; il faut que ce soit l'opératrice qui ait
100 % des décisions ».

## Décision
1. **Aucun geste du client ne consomme un bon ni ne déclenche un gain.** Le
   client choisit sa récompense, rien de plus. Les Éclairs se gagnent quand
   l'opérateur Flaix marque la commande « remise » ; une récompense est
   consommée quand l'opératrice la valide.
2. **Pour commencer : le scan par l'opératrice.** Elle vise le QR code du
   client avec l'appareil photo de son téléphone (aucune application à
   installer) ; une page BreakEat s'ouvre dans la console opérateur
   (`apps/operator`), où elle est connectée avec un compte rattaché à SA buvette
   (`OrganizationMember.supplierId`). Le serveur dit quoi remettre, ou « déjà
   utilisé », ou « pas pour cette buvette » ; elle touche « Valider ». Le bon
   passe « utilisé » une seule fois (transaction, verrou) ; c'est journalisé
   avec son nom. Aucune validation hors ligne. (Rémi : « actuellement, c'est
   la meilleure chose pour commencer ».)
3. **La cible : la récompense dans la commande Flaix**, à 0 €, préparée et
   marquée « remise » dans Flaix Ops comme le reste. Elle demande à Flaix une
   API qui ajoute un produit à une commande (ou crée une commande à 0 €) et un
   webhook qui dit « bon utilisé » (Rémi : « il faut développer une API qui
   envoie la création d'un produit dans une commande »). Demande envoyée par
   Rémi : `brain/rewards/MESSAGE_FLAIX.md`.

## Conséquences
- Le catalogue commence par ce qui se remet sans préparation (canette,
  bouteille, paquet), tant que la récompense n'est pas dans la commande Flaix.
- Chaque buvette participante a besoin d'au moins un compte `OPERATOR`
  rattaché à elle.
- Les Éclairs d'un échange sont réservés (`HOLD`) à la naissance du bon,
  dépensés (`REDEEM`) à la validation, rendus (`RELEASE`) à l'expiration ou
  quand l'opératrice annule.
- Le programme ne s'ouvre pas aux clients sans le webhook signé de Flaix
  (remises et remboursements) : sinon des commandes ne seraient jamais
  créditées, et aucun remboursement ne serait corrigé.

## Écarté
- **Le client glisse « récupérer » lui-même** : le bon dépend de sa bonne foi
  et de l'attention de l'opératrice ; refusé par Rémi.
- **Une application de scan dédiée** : l'appareil photo du téléphone suffit,
  puisque le QR code contient une adresse web.
