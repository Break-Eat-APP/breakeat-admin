# ADR-0021 — Rewards V1 : l'app et le QR code, sans Flaix ; l'opératrice décide de tout

- **Date :** 05/12/2026
- **Statut :** ACCEPTÉE — rien n'est encore construit
- **Décidée par :** Rémi, le 05/12/2026, en réponse à l'analyse de son cahier
  des charges Rewards
- **Liée à :** `brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md`,
  `brain/rewards/AUDIT_PHASE_0.md`, `brain/rewards/MESSAGE_FLAIX.md` (V2),
  ADR-0014 (Flaix encaisse), la règle 4 de CLAUDE.md (l'opérateur Flaix dit « prête »)

## Contexte
Le programme de fidélité (« Éclairs ») fait gagner des points sur les achats et
remettre un produit offert à la buvette. Toutes les commandes passent par Flaix,
que BreakEat ne pilote pas, et ce que Flaix nous transmet est incomplet (client
relié par l'e-mail seul, le Dôme ne remonte pas, aucun remboursement).

Plusieurs façons de remettre la récompense ont été discutées : le client glisse
un bouton « récupérer » devant l'opératrice ; l'opératrice scanne un QR code ;
le produit est ajouté à 0 € dans la commande Flaix ; une commande à 0 € est
créée chez Flaix. Rémi a écarté tout geste du client : « il ne faut pas faire
confiance au client et les laisser faire trop de choses ; il faut que ce soit
l'opératrice qui ait 100 % des décisions ».

Puis il a fixé le périmètre : « pour le moment, on ne dépend pas de Flaix. Pour
l'instant, c'est que BreakEat qui fait le système des rewards. Flaix, on verra
pour une V2. […] une V1 qui est consacrée qu'à l'application et le QR code ».

## Décision
1. **La V1 ne dépend pas de Flaix.** Elle n'utilise ni l'API Flaix, ni ses
   commandes, ni aucun développement à demander à Flaix. Rien n'est envoyé à
   Flaix pour l'instant.
2. **Aucun geste du client ne crédite des Éclairs ni ne consomme un bon.** Le
   client consulte et choisit sa récompense, rien de plus.
3. **Le QR code** : le client a dans l'app une carte personnelle (QR code
   renouvelé à l'écran, code court de secours). L'opératrice la vise avec
   l'appareil photo de son téléphone (aucune application à installer) ; une
   page BreakEat s'ouvre dans la console opérateur (`apps/operator`), où elle
   est connectée avec un compte rattaché à SA buvette
   (`OrganizationMember.supplierId`). Elle y **remet** les récompenses en
   attente pour sa buvette (« Remettre » : le bon passe « utilisé » une seule
   fois, transaction et verrou, journalisé avec son nom). Aucune validation
   hors ligne.
4. **Le gain d'Éclairs en V1** — proposé dans l'audit (§ 4.2), à confirmer par
   Rémi : au même scan, l'opératrice tape le montant de la commande et
   « Crédite ». Autre possibilité : créditer automatiquement les commandes Flaix
   que l'app suit déjà, ce qui redépend de Flaix.
5. **La V2 avec Flaix** (plus tard) : gain automatique à la remise, remboursements,
   récompense à 0 € dans la commande Flaix. Les demandes sont prêtes dans
   `brain/rewards/MESSAGE_FLAIX.md`, à ne pas envoyer avant la V2.

## Conséquences
- Chaque buvette participante a besoin d'au moins un compte `OPERATOR`
  rattaché à elle, et d'un téléphone avec réseau au comptoir.
- Le catalogue commence par ce qui se remet sans préparation (canette,
  bouteille, paquet, café).
- Les Éclairs d'un échange sont réservés (`HOLD`) à la naissance du bon,
  dépensés (`REDEEM`) à la remise, rendus (`RELEASE`) à l'expiration ou
  quand l'opératrice annule. Une erreur se corrige par une écriture inverse,
  jamais par un effacement.
- Le Dôme et les remboursements Flaix ne bloquent plus le programme : la V1 ne
  passe ni par l'e-mail ni par l'API Flaix.
- Un client qui ne montre pas sa carte ne gagne rien : pas de rattrapage
  automatique en V1.

## Écarté
- **Le client glisse « récupérer » lui-même** : le bon dépend de sa bonne foi
  et de l'attention de l'opératrice ; refusé par Rémi.
- **Une application de scan dédiée** : l'appareil photo du téléphone suffit,
  puisque le QR code contient une adresse web.
- **Attendre Flaix pour ouvrir le programme** : remplacé par la V1 sans Flaix.
